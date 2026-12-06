"use client";

import { useEffect, useState } from "react";
import { Check, Crosshair } from "lucide-react";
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
 * One slim line: the featured raid for the current six-hour window, when the
 * next bounty starts (its raid stays a surprise), and a ring per team (filled once claimed). Rules sit in the tooltip. Owns a one-minute clock so the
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

  const strip = "flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-l-4 border-l-event-conquest bg-card px-3 py-2 text-sm";

  if (index < 0) {
    if (!upcoming) return null;
    return (
      <div className={cn(strip, className)}>
        <Crosshair aria-hidden className="size-4 text-event-conquest" />
        <span className="text-muted-foreground">
          First featured raid revealed in{" "}
          <strong className="text-foreground">
            {untilLabel(new Date(upcoming.starts_at), now)}
          </strong>
        </span>
      </div>
    );
  }

  const active = windows[index];
  const next = windows[index + 1];
  const claimed = new Map(active.claims.map((c) => [c.team_id, c]));
  const rules = `+${bountyPoints} to each team's first purple here, with ${minTeammates}+ teammates on the clear`;

  return (
    <div className={cn(strip, className)} title={rules}>
      <Crosshair aria-hidden className="size-4 text-event-conquest" />
      <span className="font-semibold text-event-conquest">+{bountyPoints}</span>
      <span className="font-semibold">{RAID_NAME[active.raid]}</span>
      <span className="text-muted-foreground">
        {next ? "Next bounty in " : "Ends in "}
        <span className="tabular-nums">{untilLabel(new Date(active.ends_at), now)}</span>
      </span>
      <ul className="ml-auto flex items-center gap-1.5" aria-label="Bounty claims">
        {teams.map((team) => {
          const claim = claimed.get(team.team_id);
          return (
            <li
              key={team.team_id}
              title={
                claim
                  ? `${team.name}: claimed by ${claim.player_name} (${claim.item_name})`
                  : `${team.name}: open`
              }
              className={cn(
                "flex size-5 items-center justify-center rounded-full border-2",
                !claim && "opacity-40",
              )}
              style={{ borderColor: team.color ?? "var(--muted)" }}
            >
              {claim && (
                <Check aria-hidden className="size-3" style={{ color: team.color ?? undefined }} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
