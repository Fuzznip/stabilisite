"use client";

import { Fragment, useState } from "react";
import { ArrowDown, ArrowDownWideNarrow, ArrowUp, ChevronDown, ChevronUp, Minus, Search, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MemberRankings, RankedMember, RankingMetric, RankingPeriod } from "@/lib/fetch/getClanActivity";
import { metricLabel, number } from "./activityLabels";

const periods = [30, 60, 90] as const;
const columns = ["ehp", "ehb", "total"] as const;
const labels = { skills: "Highest XP gains", bosses: "Boss & raid counts", activities: "Other gains" };
const dates = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const medals = [
  "bg-amber-200 text-amber-900 dark:bg-amber-400/20 dark:text-amber-200",
  "bg-slate-200 text-slate-800 dark:bg-slate-500/35 dark:text-slate-200",
  "bg-orange-200 text-orange-950 dark:bg-orange-400/20 dark:text-orange-200",
];
const skillColor = "bg-teal-600 dark:bg-teal-400";
const bossColor = "bg-blue-600 dark:bg-blue-400";

function Movement({ previous, rank, days }: { previous?: number; rank: number; days: number }) {
  if (previous == null)
    return (
      <span className="text-xs text-muted-foreground" title="No prior rank">
        —
      </span>
    );
  const diff = previous - rank;
  const Icon = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Minus;
  const change = diff === 0 ? "Unchanged" : (diff > 0 ? "Up " : "Down ") + Math.abs(diff);
  const label = change + " from #" + previous + " " + days + " days ago";
  return (
    <span className="flex flex-col items-center justify-center sm:flex-row sm:gap-2" title={label}>
      <span className="sr-only">{label}</span>
      <span
        aria-hidden
        className={cn(
          "inline-flex items-center justify-center font-bold sm:min-w-9",
          diff > 0
            ? "text-emerald-700 dark:text-emerald-300"
            : diff < 0
              ? "text-rose-700 dark:text-rose-300"
              : "text-muted-foreground",
        )}
      >
        <Icon size={14} strokeWidth={2.5} />
        {diff !== 0 && Math.abs(diff)}
      </span>
      <span aria-hidden className="text-[11px] text-muted-foreground sm:min-w-6 sm:text-left sm:text-xs">
        #{previous}
      </span>
    </span>
  );
}

function Highlights({ member }: { member: RankedMember }) {
  return (
    <div className="grid gap-4 bg-muted/40 p-4 text-sm md:grid-cols-3 md:gap-8 md:pl-16">
      {(["skills", "bosses", "activities"] as const).map((key) => (
        <div key={key}>
          <h3 className="mb-1 font-semibold">{labels[key]}</h3>
          {member.gains[key].length ? (
            member.gains[key].map(({ metric, gain }) => (
              <div className="flex justify-between gap-2 py-0.5" key={metric}>
                <span className="text-muted-foreground">{metricLabel(metric)}</span>
                <span>+{number.format(gain)}</span>
              </div>
            ))
          ) : (
            <p className="text-muted-foreground">No recorded gains</p>
          )}
        </div>
      ))}
    </div>
  );
}

function RankingTable({
  rows,
  metric,
  onSort,
  max,
}: {
  rows: RankedMember[];
  metric: RankingMetric;
  onSort: (key: RankingMetric) => void;
  max: number;
}) {
  const [open, setOpen] = useState<RankedMember | null>(null);
  const numeric = (key: RankingMetric) =>
    cn(
      "px-1 text-right tabular-nums sm:px-3",
      metric === key ? "font-bold text-foreground" : "hidden text-muted-foreground sm:table-cell",
    );
  return (
    <div className="overflow-x-auto">
      <table aria-label="Member activity rankings" className="w-full text-left text-xs tabular-nums sm:text-sm">
        <thead className="border-b bg-muted/50 text-muted-foreground">
          <tr className="h-10">
            <th className="w-7 text-center font-medium sm:w-16">
              <span className="hidden sm:inline">Rank</span>
              <span className="sm:hidden">#</span>
            </th>
            <th className="px-1 font-medium lg:w-44">Member</th>
            <th className="hidden px-4 font-medium lg:table-cell">
              <span className="inline-flex items-center gap-2">
                <span className={cn("size-2.5 rounded-sm", skillColor)} />
                EHP
                <span className={cn("ml-2 size-2.5 rounded-sm", bossColor)} />
                EHB
              </span>
            </th>
            {columns.map((key) => (
              <th
                key={key}
                className={cn(numeric(key), "sm:w-[8%]")}
                aria-sort={key === metric ? "descending" : "none"}
              >
                <button
                  className="inline-flex cursor-pointer items-center gap-1 hover:underline"
                  onClick={() => onSort(key)}
                >
                  {key === metric && <ArrowDown size={13} />}
                  {key === "total" ? "Total" : key.toUpperCase()}
                </button>
              </th>
            ))}
            {periods.map((n) => (
              <th key={n} className="w-[13%] text-center text-[11px] font-medium sm:w-[10%] sm:text-xs">
                {n}d ago
              </th>
            ))}
            <th aria-label="Details" className="w-4 sm:w-8" />
          </tr>
        </thead>
        <tbody>
          {rows.map((member) => {
            const rank = member.rank[metric],
              selected = open === member;
            return (
              <Fragment key={member.name}>
                <tr
                  className={cn("h-12 cursor-pointer border-b hover:bg-muted/50", selected && "bg-muted/40")}
                  onClick={() => setOpen(selected ? null : member)}
                >
                  <td className="text-center">
                    <span
                      className={cn(
                        "inline-flex size-6 items-center justify-center rounded-md font-bold",
                        medals[rank - 1] ?? "text-muted-foreground",
                      )}
                    >
                      {rank}
                    </span>
                  </td>
                  <th scope="row" className="px-1">
                    <button
                      className="cursor-pointer text-left break-all"
                      aria-expanded={selected}
                      aria-label={"Activity for " + member.name}
                    >
                      {member.name}
                    </button>
                  </th>
                  <td className="hidden px-4 lg:table-cell">
                    <div aria-hidden className="flex h-2.5 min-w-32 overflow-hidden rounded-sm bg-muted">
                      <span className={skillColor} style={{ width: (member.ehp / max) * 100 + "%" }} />
                      <span className={bossColor} style={{ width: (member.ehb / max) * 100 + "%" }} />
                    </div>
                  </td>
                  {columns.map((key) => (
                    <td key={key} className={numeric(key)}>
                      {member[key].toFixed(2)}
                    </td>
                  ))}
                  {periods.map((n) => (
                    <td key={n} className="text-center">
                      <Movement previous={member.previous[n]?.[metric]} rank={rank} days={n} />
                    </td>
                  ))}
                  <td className="text-muted-foreground">
                    {selected ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </td>
                </tr>
                {selected && (
                  <tr className="border-b">
                    <td colSpan={10}>
                      <Highlights member={member} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function ActivityRankings({ data, reportDate }: { data?: MemberRankings | null; reportDate: string }) {
  const [days, setDays] = useState<RankingPeriod>(30);
  const [metric, setMetric] = useState<RankingMetric>("total");
  const [full, setFull] = useState(false);
  const [search, setSearch] = useState("");
  if (!data)
    return (
      <Card className="space-y-1 p-4 sm:p-6">
        <h2 className="text-xl font-bold">Most active members</h2>
        <p className="text-sm text-muted-foreground">Waiting for the first complete ranking refresh.</p>
      </Card>
    );
  const { rows, start, unlinked, top_ten_share } = data.windows[days];
  const sorted = [...rows].sort((a, b) => a.rank[metric] - b.rank[metric]);
  const show = full
    ? sorted.filter((r) => r.name.toLowerCase().includes(search.trim().toLowerCase()))
    : sorted.slice(0, 10);
  const max = Math.max(1, ...rows.map((row) => row.total));
  const share = top_ten_share[metric];
  const title = metric === "total" ? "EHP + EHB" : metric.toUpperCase();
  const stale = Date.parse(reportDate) - Date.parse(data.through) > 86_400_000;
  const range = dates.format(new Date(start)) + " – " + dates.format(new Date(data.through));
  return (
    <Card className="min-w-0 space-y-4 p-3 sm:p-6" id="leaders">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Most active members</h2>
          <p className="text-sm text-muted-foreground">
            {range} · {rows.length} ranked members · Linked mains and alts count once
          </p>
        </div>
        <div className="flex gap-1 rounded-lg bg-background p-1" role="group" aria-label="Ranking period">
          {periods.map((n) => (
            <Button
              key={n}
              aria-pressed={days === n}
              size="sm"
              variant={days === n ? "secondary" : "ghost"}
              onClick={() => {
                setDays(n);
                setSearch("");
              }}
            >
              {n} days
            </Button>
          ))}
        </div>
      </div>
      {stale && (
        <p className="text-sm text-amber-800 dark:text-amber-200">
          Showing the last complete leaderboard while rankings await a refresh.
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <div className="flex items-center gap-1" role="group" aria-label="Rank by">
          <ArrowDownWideNarrow size={16} /> Rank by
          {(["total", "ehp", "ehb"] as const).map((key) => (
            <Button
              key={key}
              size="sm"
              variant={metric === key ? "secondary" : "ghost"}
              aria-pressed={metric === key}
              className="px-2 sm:px-3"
              onClick={() => setMetric(key)}
            >
              {key === "total" ? "EHP + EHB" : key.toUpperCase()}
            </Button>
          ))}
        </div>
        {rows.length >= 10 && share != null && (
          <p className="flex items-center gap-1">
            <Trophy className="text-amber-700 dark:text-amber-200" size={16} /> Top 10 account for{" "}
            <strong className="text-amber-700 dark:text-amber-200">{share.toFixed(1)}%</strong> of ranked {title}
          </p>
        )}
      </div>
      {full && (
        <div className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
          <Search size={16} />
          <input
            type="search"
            placeholder="Find a member"
            aria-label="Find a member"
            className="min-w-0 flex-1"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span aria-live="polite">
            {show.length} of {rows.length}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setFull(false);
              setSearch("");
            }}
          >
            Top 10 <ChevronUp />
          </Button>
        </div>
      )}
      {show.length ? (
        <RankingTable rows={show} metric={metric} onSort={setMetric} max={max} key={days} />
      ) : (
        <p className="text-sm text-muted-foreground">
          {rows.length
            ? "No ranked member matches your search."
            : "No linked members with comparable gains in this window."}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <p>
          Arrows show places gained or lost. Gray numbers show the earlier rank. Each comparison uses a {days}-day
          window.
        </p>
        {rows.length > 10 && !full && (
          <Button variant="outline" size="sm" onClick={() => setFull(true)}>
            Show all {rows.length} members <ChevronDown />
          </Button>
        )}
      </div>
      <details className="space-y-2 text-sm text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">How rankings work</summary>
        <p>
          Members are ranked by {title} gained over {days} complete UTC days. EHP and EHB estimate efficient skilling
          and bossing hours. Select a member to see their largest gains.
        </p>
        <p>
          Each comparison shifts the same window back by 30, 60 or 90 days. Equal scores share a rank. A dash means the
          member had no earlier rank.
        </p>
        <p>
          All windows use the roster and links at refresh. Only gains between two Wise Old Man observations inside the
          window and after the account’s latest join count. Former members are excluded. {unlinked} comparable accounts
          lacked a confirmed link.
        </p>
      </details>
    </Card>
  );
}
