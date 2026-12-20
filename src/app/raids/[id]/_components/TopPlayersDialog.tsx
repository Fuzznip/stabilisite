"use client";

import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { PlayerDrops } from "./PlayerDrops";
import { RAID_ORDER, RAID_SHORT, useRaidsPlayers } from "./raids";
import { TeamMark } from "./TeamMark";

/** Every player across all teams, each row expanding to raids and drops. */
export function TopPlayersDialog({
  eventId,
  open,
  onOpenChange,
  logos,
}: {
  eventId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** team id → logo URL */
  logos: Record<string, string | null>;
}): React.ReactElement {
  const { data: players, isPending } = useRaidsPlayers(eventId);
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Top players</DialogTitle>
          <DialogDescription>
            Every player across all teams. Expand a row for their raids and drops. Player points are
            unscaled.
          </DialogDescription>
        </DialogHeader>

        {isPending ? (
          <p className="text-sm text-muted-foreground">Loading players…</p>
        ) : !players?.length ? (
          <p className="text-sm text-muted-foreground">No players yet.</p>
        ) : (
          <div
            role="region"
            aria-label="Top players"
            tabIndex={0}
            className="overflow-x-auto rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <table className="w-full min-w-[32rem] text-sm tabular-nums">
              <thead>
                <tr className="text-right text-xs text-muted-foreground">
                  <th scope="col" className="w-10 py-2 text-left font-medium">#</th>
                  <th scope="col" className="py-2 text-left font-medium">Player</th>
                  <th scope="col" className="py-2 font-medium">Clears</th>
                  <th scope="col" className="py-2 font-medium">Avg teammates</th>
                  <th scope="col" className="py-2 font-medium">Purples</th>
                  <th scope="col" className="py-2 font-medium">Pts</th>
                  <th scope="col" className="w-11 py-2">
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {players.map((p) => {
                  const isOpen = expanded === p.player_id;
                  return (
                    <Fragment key={p.player_id}>
                      <tr className="border-t text-right">
                        <td className="py-1 text-left text-muted-foreground">{p.rank}</td>
                        <td className="py-1 text-left">
                          <span className="inline-flex items-center gap-2">
                            <TeamMark color={p.team_color} imageUrl={logos[p.team_id]} size={18} />
                            <span className="font-medium">{p.player_name}</span>
                            <span className="text-xs text-muted-foreground">{p.team_name}</span>
                          </span>
                        </td>
                        <td className="py-1">{p.clears}</td>
                        <td className="py-1">{p.avg_teammates ?? "–"}</td>
                        <td className="py-1">{p.drops.length}</td>
                        <td className="py-1 font-semibold">{p.points}</td>
                        <td className="py-1">
                          <button
                            type="button"
                            onClick={() => setExpanded(isOpen ? null : p.player_id)}
                            aria-expanded={isOpen}
                            aria-label={`${isOpen ? "Hide" : "Show"} ${p.player_name}'s raids and drops`}
                            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
                          >
                            <ChevronDown
                              className={cn("size-4 transition-transform", isOpen && "rotate-180")}
                            />
                          </button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td />
                          <td colSpan={6} className="pb-4">
                            <div className="flex flex-col gap-3">
                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {RAID_ORDER.map((k) => (
                                  <div key={k} className="rounded-md border p-2.5">
                                    <div className="text-xs text-muted-foreground">
                                      {RAID_SHORT[k]}
                                    </div>
                                    <div className="text-lg font-bold">
                                      {p.raids[k].clears}{" "}
                                      <span className="text-xs font-normal text-muted-foreground">
                                        clears
                                      </span>
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      {p.raids[k].points} pts
                                    </div>
                                  </div>
                                ))}
                              </div>
                              {p.drops.length > 0 ? (
                                <PlayerDrops drops={p.drops} />
                              ) : (
                                <p className="text-xs text-muted-foreground">No purples yet.</p>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
