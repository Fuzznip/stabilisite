import { Check, Gem, Lock, LockOpen } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  Platinum,
  PlatinumTeamState,
  TeamWithMembers,
} from "@/lib/types/v2";
import { PlatinumProgress } from "./PlatinumProgress";

type Status = "locked" | "unlocked" | "awarded";

const STATUS = {
  locked: { label: "Locked", Icon: Lock },
  unlocked: { label: "Unlocked", Icon: LockOpen },
  awarded: { label: "Achieved", Icon: Gem },
} as const;

function statusOf(state?: PlatinumTeamState): Status {
  if (state?.awarded) return "awarded";
  return state?.unlocked ? "unlocked" : "locked";
}

function lineLabel(platinum: Platinum): string {
  if (platinum.kind === "board") return "Blackout";
  return `${platinum.kind === "row" ? "Row" : "Column"} ${platinum.line_index + 1}`;
}

/** The board with a badge at the end of each line, and a glow on every line
 *  the selected team has a platinum for. */
export default function PlatinumFrame({
  platinums,
  teams,
  selectedTeamId,
  children,
}: {
  platinums: Platinum[];
  teams: TeamWithMembers[];
  selectedTeamId?: string;
  children: React.ReactNode;
}): React.ReactElement {
  if (!platinums.length) return <>{children}</>;

  const awarded = selectedTeamId
    ? platinums.filter((p) => p.teams[selectedTeamId]?.awarded)
    : [];

  const badge = (platinum: Platinum) => (
    <PlatinumBadge
      key={platinum.id}
      platinum={platinum}
      teams={teams}
      selectedTeamId={selectedTeamId}
    />
  );
  const badges = (kind: Platinum["kind"]) =>
    platinums.filter((p) => p.kind === kind);

  return (
    <div className="grid w-full max-w-[90vw] grid-cols-[minmax(0,1fr)_2.75rem] gap-1 sm:max-w-[80vw] lg:max-w-[min(calc(100vh-8rem),800px)]">
      <div className="relative">
        {children}
        {awarded.map((p) => (
          <LineGlow key={p.id} platinum={p} />
        ))}
      </div>
      <div className="grid grid-rows-5">
        {badges("row").map((p) => (
          <div
            key={p.id}
            className="place-self-center"
            style={{ gridRow: p.line_index + 1 }}
          >
            {badge(p)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-5">
        {badges("column").map((p) => (
          <div
            key={p.id}
            className="place-self-center"
            style={{ gridColumn: p.line_index + 1 }}
          >
            {badge(p)}
          </div>
        ))}
      </div>
      <div className="place-self-center">{badges("board").map(badge)}</div>
    </div>
  );
}

function LineGlow({ platinum }: { platinum: Platinum }): React.ReactElement {
  const start = `${platinum.line_index * 20}%`;
  const box =
    platinum.kind === "row"
      ? { left: 0, right: 0, top: start, height: "20%" }
      : platinum.kind === "column"
        ? { top: 0, bottom: 0, left: start, width: "20%" }
        : { inset: 0 };
  return (
    <div
      aria-hidden
      style={box}
      className={cn(
        "pointer-events-none absolute z-20 overflow-hidden rounded-md border-platinum shadow-[0_0_18px_4px_var(--color-platinum-glow),inset_0_0_16px_2px_var(--color-platinum-glow)]",
        platinum.kind === "board" ? "border-[6px]" : "border-4",
      )}
    >
      <div className="absolute inset-0 hidden bg-[linear-gradient(100deg,transparent_40%,rgb(255_255_255/0.25)_50%,transparent_60%)] motion-safe:block motion-safe:animate-platinum-shimmer" />
    </div>
  );
}

function PlatinumBadge({
  platinum,
  teams,
  selectedTeamId,
}: {
  platinum: Platinum;
  teams: TeamWithMembers[];
  selectedTeamId?: string;
}): React.ReactElement {
  const state = selectedTeamId ? platinum.teams[selectedTeamId] : undefined;
  const team = teams.find((t) => t.id === selectedTeamId);
  const status = statusOf(state);
  const { Icon, label } = STATUS[status];
  const needed = platinum.tile_indices.length;
  const silver = state?.silver_tiles ?? 0;

  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${lineLabel(platinum)} platinum${team ? `, ${label.toLowerCase()} for ${team.name}` : ""}`}
        className="grid size-11 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          className={cn(
            "grid size-9 place-items-center rounded-full p-[3px]",
            status === "unlocked" && "bg-platinum",
            status === "awarded" &&
              "bg-[linear-gradient(135deg,#fff,#c3cdf0_45%,#eef6ff_60%,#a9b4de)] shadow-[0_0_12px_3px_var(--color-platinum-glow)]",
          )}
          style={
            status === "locked"
              ? {
                  background: `conic-gradient(var(--color-muted-foreground) ${(silver / needed) * 100}%, var(--color-border) 0)`,
                }
              : undefined
          }
        >
          <span
            className={cn(
              "grid size-full place-items-center rounded-full",
              status === "awarded"
                ? "text-[#1c2340]"
                : "bg-background text-muted-foreground",
              status === "unlocked" && "text-platinum",
            )}
          >
            <Icon aria-hidden className="size-4" />
          </span>
        </span>
      </PopoverTrigger>
      <PopoverContent
        collisionPadding={12}
        className="max-h-[70vh] w-80 max-w-[calc(100vw-1.5rem)] overflow-y-auto"
      >
        <p className="text-sm text-muted-foreground">
          {platinum.kind === "board"
            ? "Blackout challenge"
            : `${lineLabel(platinum)} platinum`}
          , {platinum.points} points
        </p>
        <h3 className="mb-2 text-lg font-bold leading-tight">
          {platinum.name}
        </h3>
        {team ? (
          <>
            <p className="mb-3 text-sm">
              {status === "awarded" && `${team.name} achieved this.`}
              {status === "unlocked" && `Unlocked for ${team.name}.`}
              {status === "locked" &&
                `Locked for ${team.name}: ${silver} of ${needed} tiles are silver. Progress still counts.`}
            </p>
            <PlatinumProgress
              challenge={platinum.challenge}
              progress={state?.progress ?? {}}
            />
          </>
        ) : (
          <>
            <ul className="mb-3 flex flex-col gap-1 text-sm">
              {teams.map((t) => {
                const teamStatus = statusOf(platinum.teams[t.id]);
                const TeamIcon =
                  teamStatus === "awarded" ? Check : STATUS[teamStatus].Icon;
                return (
                  <li key={t.id} className="flex items-center gap-2">
                    <TeamIcon
                      aria-hidden
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                    <span className="min-w-0 flex-1 truncate">{t.name}</span>
                    <span className="text-muted-foreground">
                      {STATUS[teamStatus].label}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="text-sm text-muted-foreground">
              Pick a team on the leaderboard to see its progress.
            </p>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
