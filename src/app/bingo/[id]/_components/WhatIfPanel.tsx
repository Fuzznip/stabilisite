import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TeamWithMembers } from "@/lib/types/v2";
import { SidePanel } from "./SidePanel";

export type ProjectedTeam = { team: TeamWithMembers; change: number };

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
  const ranked = projected
    .map(({ team, change }) => ({ team, change, points: team.points + change }))
    .sort((a, b) => b.points - a.points);

  return (
    <SidePanel title="What if" subtitle="Plan ahead and see the scores">
      <ol className="list-decimal space-y-1 border-b py-4 pr-4 pl-9 text-sm marker:text-muted-foreground">
        <li>Pick a team below.</li>
        <li>
          Click a tile to move it from no medal to bronze, silver, gold and back
          to none.
        </li>
        <li>Click a circle by the board to mark its platinum done.</li>
      </ol>
      {isReady ? (
        <div className="divide-y divide-border">
          {ranked.map(({ team, change, points }, index) => {
            const isSelected = team.id === selectedTeamId;
            return (
              <button
                key={team.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onTeamSelect(team.id)}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-3 p-4 text-left transition-colors hover:bg-muted/50",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  isSelected &&
                    "bg-muted/60 shadow-[inset_4px_0_0_var(--color-stability-accent)]",
                )}
              >
                <span className="w-6 shrink-0 text-center text-lg font-bold text-muted-foreground tabular-nums">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xl font-semibold break-words">
                    {team.name}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {team.points} now{isSelected && ", shown on the board"}
                  </span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <span className="block text-2xl font-bold">{points}</span>
                  <span
                    className={cn(
                      "text-sm",
                      change ? "font-bold" : "text-muted-foreground",
                      change > 0 && "text-emerald-700 dark:text-emerald-400",
                      change < 0 && "text-stability-accent",
                    )}
                  >
                    {change > 0 && "+"}
                    {change || "no change"}
                  </span>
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
      <div className="flex flex-wrap items-center gap-2 border-t p-4">
        <Button onClick={onExit}>Back to real scores</Button>
        <Button variant="outline" onClick={onReset} disabled={!hasChanges}>
          Clear changes
        </Button>
        <p className="w-full text-sm text-muted-foreground">
          Only you can see this. It never changes the real scores.
        </p>
      </div>
    </SidePanel>
  );
}
