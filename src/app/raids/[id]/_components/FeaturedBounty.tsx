"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { RaidBountyWindow, RaidsStanding } from "@/lib/types/v2";
import { cn } from "@/lib/utils";
import { RAID_NAME } from "./raids";

function untilLabel(target: Date, now: Date): string {
  const diff = Math.max(0, target.getTime() - now.getTime());
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/**
 * The featured raid for the current six-hour window, when it rotates, and
 * which teams have already claimed its bounty. Owns a one-minute clock so the
 * countdown and the window itself roll over without a refetch.
 */
export function FeaturedBounty({
  windows,
  teams,
  bountyPoints,
  minTeammates,
  className,
}: {
  windows: RaidBountyWindow[];
  teams: RaidsStanding[];
  bountyPoints: number;
  minTeammates: number;
  className?: string;
}): React.ReactElement | null {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const index = windows.findIndex(
    (w) => new Date(w.starts_at) <= now && now < new Date(w.ends_at),
  );
  const upcoming = windows.find((w) => new Date(w.starts_at) > now);

  if (index < 0) {
    if (!upcoming) return null;
    return (
      <Card className={cn("py-0", className)}>
        <CardContent className="flex flex-col gap-1 p-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Featured raid bounty
          </span>
          <span className="text-sm text-muted-foreground">
            The first featured raid is revealed in{" "}
            <strong className="text-foreground">
              {untilLabel(new Date(upcoming.starts_at), now)}
            </strong>
            .
          </span>
        </CardContent>
      </Card>
    );
  }

  const active = windows[index];
  const next = windows[index + 1];
  const claimed = new Map(active.claims.map((c) => [c.team_id, c]));

  return (
    <Card className={cn("border-event-conquest/50 py-0", className)}>
      <CardContent className="flex flex-wrap items-center gap-x-8 gap-y-3 p-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-event-conquest">
            Featured raid · +{bountyPoints} bounty
          </span>
          <span className="text-xl font-semibold">{RAID_NAME[active.raid]}</span>
          <span className="text-sm text-muted-foreground">
            {next ? (
              <>
                Rotates to {RAID_NAME[next.raid]} in{" "}
                <strong className="text-foreground">
                  {untilLabel(new Date(active.ends_at), now)}
                </strong>
              </>
            ) : (
              <>
                Final window, ends in{" "}
                <strong className="text-foreground">
                  {untilLabel(new Date(active.ends_at), now)}
                </strong>
              </>
            )}
            {" · "}first purple per team, {minTeammates}+ teammates on the clear
          </span>
        </div>

        <ul className="flex flex-wrap gap-2 sm:ml-auto">
          {teams.map((team) => {
            const claim = claimed.get(team.team_id);
            return (
              <li
                key={team.team_id}
                title={
                  claim
                    ? `${claim.player_name} — ${claim.item_name}`
                    : "Not claimed yet"
                }
                className={cn(
                  "inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm",
                  claim ? "border-event-conquest/60" : "border-border",
                )}
              >
                <span
                  aria-hidden
                  className="size-2.5 rounded-sm"
                  style={{ background: team.color ?? "var(--muted)" }}
                />
                {team.name}
                <span
                  className={cn(
                    "font-semibold",
                    claim ? "text-event-conquest" : "text-muted-foreground",
                  )}
                >
                  {claim ? "Claimed" : "Open"}
                </span>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
