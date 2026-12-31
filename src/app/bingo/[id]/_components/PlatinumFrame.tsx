import Image from "next/image";
import { Check, Lock, LockOpen } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { PlatinumProgress } from "./PlatinumProgress";

type Status = "locked" | "unlocked" | "awarded";

const STATUS = {
  locked: { label: "Locked", Icon: Lock },
  unlocked: { label: "Unlocked", Icon: LockOpen },
  awarded: { label: "Achieved", Icon: Check },
} as const;

function statusOf(state?: PlatinumTeamState): Status {
  if (state?.awarded) return "awarded";
  return state?.unlocked ? "unlocked" : "locked";
}

function lineLabel(platinum: Platinum): string {
  if (platinum.kind === "board") return "Blackout";
  return `${platinum.kind === "row" ? "Row" : "Column"} ${platinum.line_index + 1}`;
}

/** The board with a badge at the end of each line. */
export default function PlatinumFrame({
  platinums,
  teams,
  selectedTeamId,
  onPlan,
  children,
}: {
  platinums: Platinum[];
  teams: TeamWithMembers[];
  selectedTeamId?: string;
  /** In What if, marks a platinum as done or not. */
  onPlan?: (platinumId: string, done: boolean) => void;
  children: React.ReactNode;
}): React.ReactElement {
  if (!platinums.length) return <>{children}</>;

  const badge = (platinum: Platinum) => (
    <PlatinumBadge
      key={platinum.id}
      platinum={platinum}
      teams={teams}
      selectedTeamId={selectedTeamId}
      onPlan={onPlan}
    />
  );
  const badges = (kind: Platinum["kind"]) =>
    platinums.filter((p) => p.kind === kind);

  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)_2.75rem] gap-1">
      {children}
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

function PlatinumBadge({
  platinum,
  teams,
  selectedTeamId,
  onPlan,
}: {
  platinum: Platinum;
  teams: TeamWithMembers[];
  selectedTeamId?: string;
  onPlan?: (platinumId: string, done: boolean) => void;
}): React.ReactElement {
  const state = selectedTeamId ? platinum.teams[selectedTeamId] : undefined;
  const team = teams.find((t) => t.id === selectedTeamId);
  const status = statusOf(state);
  const { label, Icon } = STATUS[status];
  const needed = platinum.tile_indices.length;
  const silver = state?.silver_tiles ?? 0;

  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${lineLabel(platinum)} platinum${team ? `, ${label.toLowerCase()} for ${team.name}` : ""}`}
        title={platinum.name}
        className="group grid size-11 cursor-pointer place-items-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span
          className={cn(
            "grid size-10 place-items-center rounded-full p-[3px] shadow-[0_2px_6px_#0008] transition-[scale,box-shadow] duration-150 group-hover:scale-110 group-active:scale-95! motion-reduce:scale-100!",
            status === "unlocked" && "bg-platinum",
            status === "awarded" &&
              "bg-[linear-gradient(135deg,#fff,#c3cdf0_45%,#eef6ff_60%,#a9b4de)] shadow-[0_0_12px_3px_var(--color-platinum-glow)]",
            // Open, it stands out the way an open tile does.
            "group-data-[state=open]:scale-107 group-data-[state=open]:shadow-[0_0_0_3px_var(--color-foreground)]",
          )}
          style={
            status === "locked"
              ? {
                  background: `conic-gradient(var(--color-foreground) ${(silver / needed) * 100}%, color-mix(in oklab, var(--color-foreground) 35%, var(--color-muted)) 0)`,
                }
              : undefined
          }
        >
          <span
            className={cn(
              "grid size-full place-items-center rounded-full bg-muted text-foreground transition-colors group-hover:bg-[color-mix(in_oklab,var(--color-foreground)_25%,var(--color-muted))]",
              status === "unlocked" && "text-platinum",
            )}
          >
            {/* With no team picked, it just marks where the platinums are. */}
            {!team || status === "awarded" ? (
              <Image
                src="/platinum_medal.svg"
                alt=""
                width={24}
                height={24}
                unoptimized
                className="size-6"
              />
            ) : status === "locked" ? (
              <span className="text-xs font-bold tabular-nums">
                {silver}/{needed}
              </span>
            ) : (
              <Icon aria-hidden className="size-4" />
            )}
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
                `Locked for ${team.name}: ${silver} of ${needed} tiles are silver.${onPlan ? " Make them all silver to unlock it." : " Progress still counts."}`}
            </p>
            {onPlan ? (
              <Button
                variant={status === "awarded" ? "outline" : "default"}
                disabled={status === "locked"}
                onClick={() => onPlan(platinum.id, status !== "awarded")}
              >
                {status === "awarded"
                  ? "Mark as not done"
                  : `Mark as done, +${platinum.points}`}
              </Button>
            ) : (
              <PlatinumProgress
                challenge={platinum.challenge}
                progress={state?.progress ?? {}}
              />
            )}
          </>
        ) : (
          <>
            <ul className="mb-3 flex flex-col gap-1 text-sm">
              {teams.map((t) => {
                const teamStatus = statusOf(platinum.teams[t.id]);
                const TeamIcon = STATUS[teamStatus].Icon;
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
