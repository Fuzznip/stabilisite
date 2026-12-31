import { Check, Lock, LockOpen } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Platinum,
  PlatinumTeamState,
  TeamWithMembers,
} from "@/lib/types/v2";
import { Button } from "@/components/ui/button";
import { PlatinumProgress } from "./PlatinumProgress";

export type PlatinumProps = {
  platinum: Platinum;
  teams: TeamWithMembers[];
  selectedTeamId?: string;
  /** In What if, marks a platinum as done or not. */
  onPlan?: (platinumId: string, done: boolean) => void;
};

type Status = "locked" | "unlocked" | "awarded";

export const STATUS = {
  locked: { label: "Locked", Icon: Lock },
  unlocked: { label: "Unlocked", Icon: LockOpen },
  awarded: { label: "Achieved", Icon: Check },
} as const;

export function statusOf(state?: PlatinumTeamState): Status {
  if (state?.awarded) return "awarded";
  return state?.unlocked ? "unlocked" : "locked";
}

export function lineLabel(platinum: Platinum): string {
  if (platinum.kind === "board") return "Blackout";
  return `${platinum.kind === "row" ? "Row" : "Column"} ${platinum.line_index + 1}`;
}

/** What a platinum asks for and how it stands, opened from its trigger. */
export function PlatinumPopover({
  platinum,
  teams,
  selectedTeamId,
  onPlan,
  children,
}: PlatinumProps & {
  /** The button that opens it. */
  children: React.ReactElement;
}): React.ReactElement {
  const state = selectedTeamId ? platinum.teams[selectedTeamId] : undefined;
  const team = teams.find((t) => t.id === selectedTeamId);
  const status = statusOf(state);
  const needed = platinum.tile_indices.length;
  const silver = state?.silver_tiles ?? 0;

  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        collisionPadding={12}
        className="max-h-[min(70vh,var(--radix-popover-content-available-height))] w-80 max-w-[calc(100vw-1.5rem)] overflow-y-auto"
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
