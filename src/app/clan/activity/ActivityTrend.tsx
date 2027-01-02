"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ActivityTrendPoint } from "@/lib/fetch/getClanActivity";

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function label(date: string) {
  return dateFormat.format(new Date(date));
}

export function ActivityTrend({ history, today }: { history: ActivityTrendPoint[]; today: string }) {
  const byDate = new Map(history.map((point) => [point.date, point]));
  const points: ActivityTrendPoint[] = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - 29 + index);
    const key = date.toISOString().slice(0, 10);
    return byDate.get(key) ?? { date: key, active_7: null, active_30: null };
  });

  const available = points.filter((p) => p.active_7 !== null || p.active_30 !== null);
  const latest = available.at(-1);
  const estimated = available.some((p) => p.estimated_7 || p.estimated_30);
  if (!latest) {
    return (
      <div role="status" className="rounded-lg border border-dashed p-5 text-sm">
        <p className="font-medium">Waiting for the first daily counts</p>
        <p className="mt-1 text-muted-foreground">
          The activity job needs two comparable observations per linked member.
          The first refresh also checks Wise Old Man for historical gains. No count is available yet.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2" role="status">
        <div className="text-sm text-muted-foreground">
          Latest report · {label(latest.date)} UTC
          <div>{available.length} of 30 days available</div>
        </div>
        {[7, 30].map((days) => (
          <div key={days} className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">
              {(days === 7 ? latest.active_7 : latest.active_30) ?? "Pending"}
            </span>
            <span className="text-sm text-muted-foreground">{days}-day active</span>
          </div>
        ))}
      </div>
      {estimated && (
        <p className="text-sm text-muted-foreground">
          Early counts use Wise Old Man gains through the previous UTC day and links available at collection.
          Estimates are marked * in the table. Gaps mean missing observations.
        </p>
      )}
      {available.length === 1 ? (
        <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
          One report is available. The trend will appear as earlier counts are imported or new reports arrive.
        </p>
      ) : (
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 12, right: 12 }} accessibilityLayer>
              <CartesianGrid vertical={false} stroke="currentColor" opacity={0.15} />
              <XAxis dataKey="date" tickFormatter={label} tick={{ fill: "currentColor", fontSize: 11 }} minTickGap={25} />
              <YAxis allowDecimals={false} width={36} tick={{ fill: "currentColor", fontSize: 11 }} />
              <Tooltip
                labelFormatter={label}
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  borderColor: "hsl(var(--border))",
                  color: "hsl(var(--popover-foreground))",
                }}
                itemStyle={{ color: "hsl(var(--popover-foreground))" }}
              />
              <Legend />
              <Line dataKey="active_7" name="7 days" stroke="var(--color-chart-1)" strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false} />
              <Line dataKey="active_30" name="30 days" stroke="var(--color-chart-2)" strokeWidth={2} strokeDasharray="5 3" dot={{ r: 2 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground">Daily counts by report date</summary>
        <table className="mt-2 w-full text-left">
          <thead className="border-b">
            <tr>
              <th scope="col" className="py-1">UTC date</th>
              <th scope="col">7 days</th>
              <th scope="col">30 days</th>
            </tr>
          </thead>
          <tbody>
            {[...points].reverse().map((point) => (
              <tr key={point.date} className="border-b last:border-0">
                <th scope="row" className="py-1 font-normal">{label(point.date)}</th>
                <td>{point.active_7 ?? "—"}{point.estimated_7 && "*"}</td>
                <td>{point.active_30 ?? "—"}{point.estimated_30 && "*"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
