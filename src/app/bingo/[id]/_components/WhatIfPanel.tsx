import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TeamWithMembers } from "@/lib/types/v2";
import { BackButton, SidePanel } from "./SidePanel";
import { TeamImage } from "./TeamImage";

export type ProjectedTeam = { team: TeamWithMembers; change: number };

/** Keeps the score in view under the board, where the panel is off the screen. */
export function WhatIfScore({
  team,
  change,
}: ProjectedTeam): React.ReactElement {
  return (
    <div
      role="status"
      className="sticky bottom-[calc(var(--tab-bar)+0.5rem)] z-30 mt-3 flex items-center gap-3 rounded-lg border bg-card px-3 py-2 shadow-[0_4px_16px_#0006] lg:hidden"
    >
      <TeamImage team={team} className="size-9" />
      <span className="min-w-0 flex-1 truncate text-lg font-semibold">
        {team.name}
      </span>
      <Change change={change} />
      <span className="text-2xl font-bold tabular-nums">
        {team.points + change}
      </span>
    </div>
  );
}

function Change({ change }: { change: number }): React.ReactElement {
  return (
    <span
      className={cn(
        "text-sm tabular-nums",
        change ? "font-bold" : "text-muted-foreground",
        change > 0 && "text-emerald-700 dark:text-emerald-400",
        change < 0 && "text-stability-accent",
      )}
    >
      {change > 0 && "+"}
      {change || "no change"}
    </span>
  );
}

/** The leaderboard as it would be with every team's planned board. */
export default function WhatIfPanel({
  projected,
  selectedTeamId,
  hasChanges,
  isReady,
  onTeamSelect,
  onReset,
  onExit,
}: {
  projected: ProjectedTeam[];
  selectedTeamId?: string;
  hasChanges: boolean;
  isReady: boolean;
  onTeamSelect: (teamId: string) => void;
  onReset: () => void;
  onExit: () => void;
}): React.ReactElement {
  const selectedRef = useRef<HTMLButtonElement>(null);
  const ranked = projected
    .map(({ team, change }) => ({ team, change, points: team.points + change }))
    .sort((a, b) => b.points - a.points);

  return (
    <SidePanel title="What if">
      <div className="border-b p-4">
        <BackButton onClick={onExit}>Back to real scores</BackButton>
        <p className="mt-3 text-sm text-muted-foreground">
          Select a team and click on tiles to plan ahead and project potential
          scores.
        </p>
      </div>
      {isReady ? (
        <div className="divide-y divide-border">
          {ranked.map(({ team, change, points }, index) => {
            const isSelected = team.id === selectedTeamId;
            return (
              <button
                key={team.id}
                ref={isSelected ? selectedRef : undefined}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onTeamSelect(team.id)}
                className={cn(
                  "group flex w-full cursor-pointer items-center gap-2 p-4 text-left sm:gap-3 transition-colors hover:bg-muted/50",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  isSelected &&
                    "bg-muted/60 shadow-[inset_4px_0_0_var(--color-stability-accent)]",
                )}
              >
                <span className="w-6 shrink-0 text-center text-lg font-bold text-muted-foreground tabular-nums">
                  {index + 1}
                </span>
                <TeamImage team={team} className="size-12 sm:size-14" />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold break-words sm:text-xl">
                    {team.name}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {team.points} now{isSelected && ", shown on the board"}
                  </span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <span className="block text-2xl font-bold">{points}</span>
                  <Change change={change} />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="px-4 py-12 text-center text-lg text-muted-foreground">
          Loading every team&apos;s board...
        </p>
      )}
      <div className="border-t p-4">
        <Button
          className="w-full pointer-coarse:h-11"
          disabled={!hasChanges}
          onClick={() => {
            onReset();
            // The button is about to be disabled, which would drop the focus.
            selectedRef.current?.focus({ preventScroll: true });
          }}
        >
          Clear changes
        </Button>
        <p className="mt-2 text-sm text-muted-foreground">
          Only you can see this. It never changes the real scores.
        </p>
      </div>
    </SidePanel>
  );
}
