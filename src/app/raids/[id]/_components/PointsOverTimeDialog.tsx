"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { RaidsActivityEntry, RaidsActivityPage, RaidsStanding } from "@/lib/types/v2";
import { RAIDS_REFETCH_MS } from "./raids";

/** Used when a team has no colour of its own. */
const FALLBACK = ["#60a5fa", "#f87171", "#34d399", "#fbbf24", "#a78bfa", "#f472b6"];

const axisTime = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  hour: "numeric",
});
const tooltipTime = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  hour: "numeric",
  minute: "2-digit",
});

/** Points an activity entry earned its team, before roster scaling. */
function rawPoints(entry: RaidsActivityEntry): number {
  return entry.kind === "clear"
    ? entry.points_each * entry.players.length
    : entry.points + entry.bounty_points;
}

/** Every scored clear and drop, oldest first. Only fetched while open. */
function useAllActivity(eventId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["raids-activity-all", eventId],
    enabled,
    queryFn: async (): Promise<RaidsActivityEntry[]> => {
      const items: RaidsActivityEntry[] = [];
      for (let p = 1; p <= 100; p++) {
        const query = new URLSearchParams({ page: String(p), per_page: "100" });
        const res = await fetch(`/api/raids/${eventId}/recent?${query}`);
        if (!res.ok) break;
        const body = (await res.json()) as RaidsActivityPage;
        items.push(...body.items);
        if (!body.has_next) break;
      }
      return items.sort((a, b) => a.created_at.localeCompare(b.created_at));
    },
    staleTime: 10_000,
    refetchInterval: enabled ? RAIDS_REFETCH_MS : false,
  });
}

/** Each team's running total, roster-scaled so the end matches the leaderboard. */
export function PointsOverTimeDialog({
  eventId,
  open,
  onOpenChange,
  teams,
  startsAt,
}: {
  eventId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teams: RaidsStanding[];
  /** Event start, so every line begins at zero. */
  startsAt: string | null;
}): React.ReactElement {
  // When the data was fetched: stands in for "now" without reading the clock in render.
  const { data: activity, isPending, dataUpdatedAt } = useAllActivity(eventId, open);

  const config: ChartConfig = useMemo(
    () =>
      Object.fromEntries(
        teams.map((t, i) => [
          `t${t.team_id}`,
          { label: t.name, color: t.color ?? FALLBACK[i % FALLBACK.length] },
        ]),
      ),
    [teams],
  );

  const data = useMemo(() => {
    if (!activity) return [];
    const scale = Object.fromEntries(teams.map((t) => [t.team_id, t.scale]));
    const running: Record<string, number> = Object.fromEntries(
      teams.map((t) => [`t${t.team_id}`, 0]),
    );
    const rows: Record<string, number>[] = [];
    const first = startsAt ? Date.parse(startsAt) : activity[0] ? Date.parse(activity[0].created_at) : dataUpdatedAt;
    rows.push({ time: first, ...running });
    for (const entry of activity) {
      const key = `t${entry.team_id}`;
      if (!(key in running)) continue;
      running[key] += rawPoints(entry) * (scale[entry.team_id] ?? 1);
      rows.push({
        time: Date.parse(entry.created_at),
        ...Object.fromEntries(Object.entries(running).map(([k, v]) => [k, Math.round(v)])),
      });
    }
    // Carry the lines on to the last fetch, so a quiet stretch still reads as flat.
    rows.push({ ...rows[rows.length - 1], time: Math.max(dataUpdatedAt, rows[rows.length - 1].time) });
    return rows;
  }, [activity, teams, startsAt, dataUpdatedAt]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[90vh] flex-col sm:max-w-[95vw]">
        <DialogHeader>
          <DialogTitle>Points over time</DialogTitle>
          <DialogDescription>
            Each team&apos;s total as clears, drops and bounties came in, scaled the same
            way as the leaderboard.
          </DialogDescription>
        </DialogHeader>

        {isPending ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : data.length <= 2 ? (
          <p className="text-sm text-muted-foreground">No points scored yet.</p>
        ) : (
          <ChartContainer config={config} className="aspect-auto min-h-0 w-full flex-1">
            <LineChart data={data} margin={{ left: 8, right: 16, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="time"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(t: number) => axisTime.format(new Date(t))}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={40}
              />
              <YAxis tickLine={false} axisLine={false} tickMargin={8} width={48} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => {
                      const t = payload?.[0]?.payload?.time as number | undefined;
                      return t ? tooltipTime.format(new Date(t)) : "";
                    }}
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />
              {teams.map((t) => (
                <Line
                  key={t.team_id}
                  dataKey={`t${t.team_id}`}
                  type="stepAfter"
                  stroke={`var(--color-t${t.team_id})`}
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ChartContainer>
        )}
      </DialogContent>
    </Dialog>
  );
}
