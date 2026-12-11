import type { RaidsStanding } from "@/lib/types/v2";
import { SEGMENT } from "./raids";

const PARTS = [
  {
    key: "kc_points",
    label: "Clear pts",
    color: SEGMENT.kc,
    help: "Base points per player for each raid clear",
  },
  {
    key: "bonus_points",
    label: "Party bonus",
    color: SEGMENT.bonus,
    help: "Extra per player for raiding with 3+ teammates",
  },
  {
    key: "drop_points",
    label: "Drops",
    color: SEGMENT.drops,
    help: "Purples, megarares and pets",
  },
  {
    key: "bounty_points",
    label: "Bounty",
    color: SEGMENT.bounty,
    help: "+100 for the first purple in the featured raid",
  },
] as const;

/** What each colour in the points bar means, for under the leaderboard. */
export function PointsLegend(): React.ReactElement {
  return (
    <ul className="grid gap-1 text-xs text-muted-foreground">
      {PARTS.map((p) => (
        <li key={p.key} className="flex items-baseline gap-1.5">
          <span
            aria-hidden
            className="size-2 shrink-0 translate-y-px rounded-sm"
            style={{ background: p.color }}
          />
          <span>
            <span className="font-medium text-foreground">{p.label}</span> ·{" "}
            {p.help}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Where a team's points came from, as one stacked bar. */
export function PointsBar({
  totals,
  showLegend = false,
}: {
  totals: RaidsStanding["totals"];
  showLegend?: boolean;
}): React.ReactElement {
  const sum = PARTS.reduce((acc, p) => acc + totals[p.key], 0);
  return (
    <span className="flex flex-col gap-1.5">
      <span
        className="flex h-1.5 w-full overflow-hidden rounded-full bg-foreground/10"
        role="img"
        aria-label={PARTS.map((p) => `${p.label} ${totals[p.key]}`).join(", ")}
      >
        {sum > 0 &&
          PARTS.map((p) => (
            <span
              key={p.key}
              style={{
                width: `${(totals[p.key] / sum) * 100}%`,
                background: p.color,
              }}
            />
          ))}
      </span>
      {showLegend && (
        <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {PARTS.map((p) => (
            <span key={p.key} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2 rounded-sm"
                style={{ background: p.color }}
              />
              {p.label} {totals[p.key]}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}
