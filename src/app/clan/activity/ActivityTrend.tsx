"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ActivityTrendPoint } from "@/lib/fetch/getClanActivity";

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function label(date: string) {
  return dateFormat.format(new Date(date));
}

export function ActivityTrend({ history, today }: { history: ActivityTrendPoint[]; today: string }) {
  const byDate = new Map(history.map((point) => [point.date, point]));
  const points = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - 29 + index);
    const key = date.toISOString().slice(0, 10);
    return byDate.get(key) ?? { date: key, active_7: null, active_30: null };
  });

  if (history.every(({ active_7, active_30 }) => active_7 === null && active_30 === null)) {
    return <p className="text-sm text-muted-foreground">The trend will appear after comparable snapshots are collected.</p>;
  }

  return (
    <>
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
            <Line dataKey="active_7" name="7 days" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false} />
            <Line dataKey="active_30" name="30 days" stroke="hsl(var(--chart-2))" strokeWidth={2} strokeDasharray="5 3" dot={{ r: 2 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground">View daily counts</summary>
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
                <td>{point.active_7 ?? "—"}</td>
                <td>{point.active_30 ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
