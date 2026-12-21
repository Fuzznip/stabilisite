"use client";

import type { RaidsStanding } from "@/lib/types/v2";
import { PlayerDrops } from "./PlayerDrops";
import { PointsBar } from "./PointsBar";
import { RAID_ORDER, RAID_SHORT, TIERS, useRaidsPlayers } from "./raids";

const HEADING = "text-xs font-semibold uppercase tracking-wide text-muted-foreground";

/**
 * A team up close: where its points came from raid by raid, how big its
 * parties run, and what each player on the roster has done.
 */
export function RaidsTeamDetail({
  eventId,
  team,
}: {
  eventId: string;
  team: RaidsStanding;
}): React.ReactElement {
  const { data: players, isPending } = useRaidsPlayers(eventId);
  const roster = (players ?? []).filter((p) => p.team_id === team.team_id);
  const tierTotal = TIERS.reduce((acc, t) => acc + team.tiers[t.key], 0);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h4 className={HEADING}>Points</h4>
        <PointsBar totals={team.totals} showLegend />
        {team.scale !== 1 && (
          <p className="text-xs text-muted-foreground">
            {team.raw_points} raw × {team.scale.toFixed(2)} roster scale ({team.roster_size} players)
          </p>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h4 className={HEADING}>Raid breakdown</h4>
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="text-right text-xs text-muted-foreground">
              <th scope="col" className="py-1 text-left font-medium">Raid</th>
              <th scope="col" className="py-1 font-medium">Clears</th>
              <th scope="col" className="py-1 font-medium">Purples</th>
              <th scope="col" className="py-1 font-medium">Bonus</th>
              <th scope="col" className="py-1 font-medium">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {RAID_ORDER.map((key) => {
              const r = team.raids[key];
              return (
                <tr key={key} className="text-right">
                  <td className="py-1.5 text-left">{RAID_SHORT[key]}</td>
                  <td className="py-1.5">{r.clears}</td>
                  <td className="py-1.5">{r.drops}</td>
                  <td className="py-1.5 text-muted-foreground">
                    +{r.bonus_points + r.bounty_points}
                  </td>
                  <td className="py-1.5 font-semibold">{r.points}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="flex flex-col gap-2">
        <h4 className={HEADING}>Teammates per clear</h4>
        {tierTotal ? (
          <>
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-foreground/10">
              {TIERS.map((t, i) => (
                <span
                  key={t.key}
                  style={{
                    width: `${(team.tiers[t.key] / tierTotal) * 100}%`,
                    background: team.color ?? "var(--foreground)",
                    opacity: 0.35 + i * 0.3,
                  }}
                />
              ))}
            </div>
            <div className="flex gap-3 text-xs text-muted-foreground">
              {TIERS.map((t) => (
                <span key={t.key}>
                  {t.label}: {team.tiers[t.key]}
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No clears yet.</p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h4 className={HEADING}>Roster</h4>
          {roster.length > 0 && (
            <span className="text-sm tabular-nums text-muted-foreground">
              {roster.length} members
            </span>
          )}
        </div>
        {isPending ? (
          <p className="text-sm text-muted-foreground">Loading roster…</p>
        ) : roster.length === 0 ? (
          <p className="text-sm text-muted-foreground">No players on this team yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border/60">
            {roster.map((player) => (
              <li key={player.player_id} className="flex flex-col gap-1.5 py-2 first:pt-0">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-medium">{player.player_name}</span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {player.points} pts
                  </span>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {RAID_ORDER.map((k) => `${RAID_SHORT[k]} ${player.raids[k].clears}`).join(" · ")}
                  {player.avg_teammates !== null && ` · avg ${player.avg_teammates} teammates`}
                </span>
                {player.drops.length > 0 && <PlayerDrops drops={player.drops} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
