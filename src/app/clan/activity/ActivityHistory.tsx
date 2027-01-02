"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ActivityMonth, ActivityTrendPoint } from "@/lib/fetch/getClanActivity";
import { number } from "./activityLabels";
import { ActivityTrend } from "./ActivityTrend";

const monthName = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const monthYear = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const through = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const ranges = [[12, "12 months"], [24, "24 months"], [0, "All time"]] as const;
const membersColor = "text-amber-800 dark:text-amber-200";
const skilling = "bg-teal-600 dark:bg-teal-400";
const bossing = "bg-blue-600 dark:bg-blue-400";

function format(value: number | null) {
  return value === null ? "—" : number.format(value);
}

function change(value: number | null, prior: number | null, count = false) {
  if (value === null || prior === null || (!count && !prior)) return null;
  const delta = count ? value - prior : 100 * (value - prior) / prior;
  return (
    <span className={delta > 0 ? "text-emerald-700 dark:text-emerald-300" : delta < 0 ? "text-rose-700 dark:text-rose-300" : ""}>
      {delta > 0 ? "+" : ""}{delta.toFixed(count ? 0 : 1)}{!count && "%"}
    </span>
  );
}

function description(row: ActivityMonth) {
  return [monthYear.format(new Date(row.month)), row.partial && "partial",
    format(row.active_members) + " active members", format(row.ehp) + " EHP",
    format(row.ehb) + " EHB", format(row.total) + " combined",
    format(row.average) + " three-month average"].filter(Boolean).join(", ");
}

function MonthlyChart({ monthly }: { monthly: ActivityMonth[] }) {
  const [range, setRange] = useState(12);
  const [selection, select] = useState<string>();
  const scroll = useRef<HTMLDivElement>(null);
  const points = monthly.slice(-range);
  const dense = points.length > 24;
  const current = points.find(p => p.month === selection)
    ?? points.findLast(p => !p.partial && p.total !== null) ?? points[points.length - 1];
  const prior = monthly[monthly.indexOf(current) - 1];
  const compare = prior && !prior.partial && !current.partial && prior.end_exclusive === current.month;
  const last = points[points.length - 1];
  const maximum = Math.max(1, ...points.map(p => Math.max(p.total ?? 0, p.average ?? 0)));
  const unit = 10 ** Math.floor(Math.log10(maximum / 4));
  const step = Math.ceil(maximum / (4 * unit)) * unit;
  const top = 4 * step;
  const height = (value: number) => (100 * value / top) + "%";
  const ticks = [0, 1, 2, 3, 4];
  const metrics = [
    { key: "active_members", label: "Active members", icon: <UsersRound className={membersColor} size={16} /> },
    { key: "ehp", label: "Skilling · EHP", icon: <span className={"size-3 rounded-sm " + skilling} /> },
    { key: "ehb", label: "Bossing · EHB", icon: <span className={"size-3 rounded-sm " + bossing} /> },
    { key: "total", label: "Combined hours", icon: null },
  ] as const;

  useEffect(() => {
    const viewport = scroll.current;
    if (!viewport) return;
    const reveal = () => {
      const plot = viewport.firstElementChild as HTMLElement;
      const width = viewport.clientWidth;
      if (!width) return;
      // Show whole months on narrow screens, keeping the chosen month in view.
      const minimum = width < 720 ? 44 : dense ? 28 : 40;
      const columns = Math.max(1, Math.min(points.length, Math.floor(width / minimum)));
      plot.style.width = (width * points.length / columns) + "px";
      const index = Array.from(plot.querySelectorAll("button")).findIndex(
        button => button.getAttribute("aria-pressed") === "true"
      );
      viewport.scrollLeft = Math.max(0, index + 2 - columns) * width / columns;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [range, last.month, dense, points.length]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="font-bold">{monthYear.format(new Date(current.month))}</h3>
          <span className="text-sm text-muted-foreground">
            {compare ? "vs " + monthYear.format(new Date(prior.month)) : current.partial ? "Partial month" : ""}
          </span>
        </div>
        <div className="flex gap-1" role="group" aria-label="Monthly history range">
          {ranges.map(([id, name]) => (
            <Button key={id} size="sm" variant={range === id ? "secondary" : "ghost"} aria-pressed={range === id}
              onClick={() => { setRange(id); select(undefined); }}>{name}</Button>
          ))}
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-y-4 rounded-lg bg-muted/50 py-4 sm:grid-cols-4" aria-live="polite">
        {metrics.map(({ key, label, icon }) => (
          <div className="space-y-1 px-3 sm:border-l sm:px-5 sm:first:border-0" key={key}>
            <dt className="flex items-center gap-2 text-sm text-muted-foreground">{icon}{label}</dt>
            <dd className="flex flex-wrap items-baseline gap-x-2 text-sm tabular-nums">
              <strong className="text-xl sm:text-2xl">{format(current[key])}</strong>
              {compare && change(current[key], prior[key], key === "active_members")}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground sm:text-sm">
        <span>Efficient hours gained · {monthName.format(new Date(points[0].month))} {points[0].month.slice(0, 4)} – {monthName.format(new Date(last.month))} {last.month.slice(0, 4)}</span>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className={"flex items-center gap-1.5 " + membersColor}><UsersRound size={15} /> Active members above bars</span>
          <span className="flex items-center gap-2"><span className="w-6 border-t-2 border-dashed border-foreground" />3-month average of total</span>
        </div>
      </div>
      <div className="flex text-xs tabular-nums">
        <div className="relative mt-8 h-64 w-12 shrink-0 text-right text-muted-foreground" aria-hidden>
          {ticks.map(i => <span key={i} className="absolute right-2 translate-y-1/2" style={{ bottom: height(step * i) }}>{format(step * i)}</span>)}
        </div>
        <div ref={scroll} className="min-w-0 flex-1 overflow-x-auto pb-1">
          <div className="relative mt-8 mb-11 flex h-64" role="group" aria-label="Monthly gains and active members">
            {ticks.map(i => <span key={i} className="absolute inset-x-0 border-t" style={{ bottom: height(step * i) }} />)}
            {points.map((p, i) => (
              <button key={p.month} type="button" aria-label={description(p)} aria-pressed={current === p}
                onClick={() => select(p.month)}
                className="relative flex h-full flex-1 cursor-pointer items-end justify-center rounded-md hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] aria-pressed:bg-muted/60">
                <span className="relative flex w-[65%] max-w-16 flex-col justify-end" style={{ height: height(p.total ?? 0) }}>
                  <span className={"absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded bg-card px-1 font-bold " + membersColor + (dense ? " text-xs" : " text-sm")}>
                    {format(p.active_members)}
                  </span>
                  {p.total === null ? <span className="absolute -bottom-0.5 w-full">—</span> : (
                    <>
                      <span className={"rounded-t-sm " + bossing} style={{ height: (100 * (p.ehb ?? 0) / (p.total || 1)) + "%" }} />
                      <span className={skilling} style={{ height: (100 * (p.ehp ?? 0) / (p.total || 1)) + "%" }} />
                      {p.partial && <span className="absolute inset-0" style={{ background: "repeating-linear-gradient(135deg,transparent 0 5px,#11182766 5px 8px)" }} />}
                    </>
                  )}
                </span>
                <span className={"absolute top-full mt-2 flex flex-col " + (dense ? "text-[10px] " : "") + (current === p ? "font-bold text-foreground" : "text-muted-foreground")}>
                  {monthName.format(new Date(p.month))}{p.partial && "*"}
                  <span>{(i === 0 || p.month.slice(5, 7) === "01") && p.month.slice(0, 4)}</span>
                </span>
              </button>
            ))}
            <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
              {points.map((p, i) => {
                const prev = points[i - 1];
                if (p.average === null || !prev || prev.average === null || prev.end_exclusive !== p.month) return null;
                const position = {
                  x1: ((i - 0.5) * 100 / points.length) + "%", x2: ((i + 0.5) * 100 / points.length) + "%",
                  y1: height(top - prev.average), y2: height(top - p.average),
                };
                return <g key={p.month} strokeDasharray="6 4">
                  <line {...position} stroke="hsl(var(--card))" strokeWidth={4} />
                  <line {...position} stroke="currentColor" strokeWidth={2} />
                </g>;
              })}
            </svg>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-2 border-t pt-3 text-sm text-muted-foreground">
        <span><span className="lg:hidden">Swipe for more months. </span>Select a bar for details. {points.some(p => p.partial) && "* Stripes mark a partial month."}</span>
        <span>Through {through.format(new Date(Date.parse(last.end_exclusive) - 1))}, {last.month.slice(0, 4)} UTC</span>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">Monthly figures and coverage</summary>
        <p className="my-2 text-muted-foreground">
          Active members gained XP, kills or activity scores. Linked mains and alts count once.
          Hours include unlinked accounts. Historical months use the roster and links available at collection
          and exclude gains before each account’s latest join. Daily reports use membership recorded over time.
          The average uses three consecutive full months. Dashes indicate unavailable data.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-right tabular-nums">
            <thead><tr>{["Month", "Active members", "EHP", "EHB", "Combined", "3-month avg", "Comparable accounts"].map(name =>
              <th key={name} className="p-2 first:text-left" scope="col">{name}</th>)}</tr></thead>
            <tbody>{[...points].reverse().map(p => (
              <tr key={p.month} className="border-t">
                <th scope="row" className="p-2 text-left">{monthYear.format(new Date(p.month))}{p.partial && "*"}</th>
                {[p.active_members, p.ehp, p.ehb, p.total, p.average].map((value, i) => <td className="p-2" key={i}>{format(value)}</td>)}
                <td className="p-2">{p.comparable_accounts} / {p.eligible_accounts}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function ActivityHistory({ monthly, history, today }: {
  monthly: ActivityMonth[]; history: ActivityTrendPoint[]; today: string;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [daily, showDaily] = useState(false);
  const last = monthly[monthly.length - 1];
  return (
    <Card className="min-w-0 space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{daily ? "Rolling active members" : "Monthly activity"}</h2>
          <p className="text-sm text-muted-foreground">{daily
            ? "Each point counts unique linked members active in the previous 7 or 30 days. Mains and alts count once."
            : "EHP and EHB estimate skilling and bossing effort at efficient rates. Actual playtime varies."}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" aria-controls="activity-chart"
            onClick={() => {
              showDaily((previous) => !previous);
              setCollapsed(false);
            }}>
            {daily ? "View monthly activity" : "View daily counts"}
          </Button>
          <Button type="button" variant="ghost" size="sm" aria-controls="activity-chart" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <>Show chart <ChevronDown /></> : <>Collapse <ChevronUp /></>}
          </Button>
        </div>
      </div>
      <div id="activity-chart" className="min-w-0 space-y-4" hidden={collapsed}>
        {collapsed ? null : daily ? <ActivityTrend history={history} today={today} /> : !last ? (
          <p className="text-sm text-muted-foreground">Waiting for monthly gains from Wise Old Man.</p>
        ) : (
          <>
            {Date.parse(today) - Date.parse(last.end_exclusive) > 86_400_000 && <p className="text-sm text-amber-800 dark:text-amber-200">Monthly gains are awaiting a refresh.</p>}
            <MonthlyChart monthly={monthly} />
          </>
        )}
      </div>
    </Card>
  );
}
