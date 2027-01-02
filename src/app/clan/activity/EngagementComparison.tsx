import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { ActivityComparison, CalendarPeriod, ComparisonMode, MemberStatus } from "@/lib/fetch/getClanActivity";
import { categories, formatGain, metricLabel, number } from "./activityLabels";

const comparisons = [
  { id: "month", label: "Month over month" },
  { id: "quarter", label: "Quarter over quarter" },
  { id: "year", label: "Year over year" },
] as const;

const yearViews = [
  { id: "year", label: "Same quarter" },
  { id: "annual", label: "Full year" },
  { id: "ytd", label: "Year to date" },
] as const;

const statusLabels: Record<MemberStatus, string> = {
  stayed: "Stayed active",
  joined: "New joiner active",
  returned: "Returned to activity",
  other: "Active, prior status unclear",
  cooled_off: "Previously active, no gains",
  quiet: "No recorded gains",
  limited: "Limited data",
};

const dateLabel = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function formatDate(value: string) {
  return dateLabel.format(new Date(value));
}

function ratio(numerator: number | null, denominator: number) {
  return numerator === null || denominator === 0 ? null : (100 * numerator) / denominator;
}

function pct(value: number | null) {
  return value === null ? "—" : `${value.toFixed(1)}%`;
}

function delta(current: number | null, prior: number | null, points = false) {
  if (current === null || prior === null) return null;
  const difference = points ? Math.round((current - prior) * 10) / 10 : current - prior;
  const prefix = difference > 0 ? "+" : difference < 0 ? "−" : "";
  return `${prefix}${points ? Math.abs(difference).toFixed(1) : number.format(Math.abs(difference))}${points ? " pp" : ""}`;
}

function retentionRate(period: CalendarPeriod) {
  return period.retention ? ratio(period.retention.retained, period.retention.eligible) : null;
}

function Stat({ label, value, change, detail }: { label: string; value: string; change: string | null; detail: string }) {
  return (
    <Card className="gap-2 py-4">
      <CardHeader className="gap-1 px-4">
        <CardTitle className="text-sm">{label}</CardTitle>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        {change && (
          <p
            data-direction={change.startsWith("+") ? "up" : change.startsWith("−") ? "down" : "flat"}
            className="text-sm font-medium tabular-nums data-[direction=up]:text-emerald-700 data-[direction=down]:text-rose-700 dark:data-[direction=up]:text-emerald-300 dark:data-[direction=down]:text-rose-300"
          >
            {change} vs comparison
          </p>
        )}
        <CardDescription>{detail}</CardDescription>
      </CardHeader>
    </Card>
  );
}

export function parseComparisonMode(value: string | string[] | undefined): ComparisonMode {
  switch (value) {
    case "quarter":
    case "year":
    case "annual":
    case "ytd":
      return value;
    default:
      return "month";
  }
}

export function EngagementComparison({
  comparison, mode, days,
}: {
  comparison: ActivityComparison;
  mode: ComparisonMode;
  days: "7" | "30";
}) {
  const { current, prior, movement, members, active_months, history_started, new_member_activation } = comparison;
  const comparing = current.complete && prior.complete && current.active_members !== null && prior.active_members !== null;
  const reconstructed = comparison.source === "wom";
  const yearMode = mode === "year" || mode === "annual" || mode === "ytd";
  const participation = ratio(current.active_members, current.observed_members);
  const coverage = ratio(current.observed_members, current.linked_members);
  const compareHref = (id: ComparisonMode) => `/clan/activity?compare=${id}&days=${days}#engagement`;

  return (
    <section id="engagement" aria-labelledby="engagement-title" className="scroll-mt-24 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="engagement-title" className="text-xl font-semibold">Clan engagement</h2>
          <p className="text-sm text-muted-foreground">{current.label} compared with {prior.label}
            {mode === "ytd" && current.start !== current.end &&
              ` · Through ${formatDate(new Date(Date.parse(current.end) - 86400000).toISOString())} UTC`}
          </p>
        </div>
        <nav aria-label="Comparison period" className="flex flex-wrap gap-2">
          {comparisons.map(({ id, label }) => {
            const selected = mode === id || (id === "year" && yearMode);
            return (
              <Button key={id} asChild size="sm" variant={selected ? "default" : "outline"}>
                <Link href={compareHref(id)} aria-current={selected ? "page" : undefined}>{label}</Link>
              </Button>
            );
          })}
        </nav>
      </div>

      {yearMode && (
        <nav aria-label="Year-over-year comparison" className="flex flex-wrap gap-2">
          {yearViews.map(({ id, label }) => (
            <Button key={id} asChild size="sm" variant={mode === id ? "secondary" : "ghost"}>
              <Link href={compareHref(id)} aria-current={mode === id ? "page" : undefined}>{label}</Link>
            </Button>
          ))}
        </nav>
      )}

      {reconstructed && (
        <p className="rounded-md border bg-muted/40 px-4 py-3 text-sm">
          <strong>Reconstructed from Wise Old Man.</strong> Monthly gains use the roster and account links
          available at collection. Former members may be missing. Each linked person counts once per period.
          Retention uses prior active members with coverage near both ends of this period.
        </p>
      )}
      {current.active_members === null ? (
        <div className="rounded-md border border-dashed p-5 text-sm" role="status">
          <p className="font-medium">No comparable snapshots for {current.label} yet</p>
          <p className="mt-1 text-muted-foreground">
            {current.start === current.end
              ? "The first complete UTC day of the year has not ended yet."
              : "We need two ranked observations inside the period to measure gains. Missing history is excluded from counts."}
            {history_started && ` Daily member tracking began ${formatDate(history_started)}.`}
          </p>
        </div>
      ) : (
        <>
          {!comparing && (
            <p className="text-sm text-muted-foreground">
              {current.complete ? `No full comparison with ${prior.label} yet.` : "Partial coverage for this period."}
              {" "}Changes appear once both periods have comparable data.
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Active members" value={number.format(current.active_members)}
              change={comparing ? delta(current.active_members, prior.active_members) : null}
              detail="Linked mains and alts count once." />
            <Stat label="Participation" value={pct(participation)}
              change={comparing ? delta(participation, ratio(prior.active_members, prior.observed_members), true) : null}
              detail={`${current.active_members} of ${current.observed_members} comparable members`} />
            <Stat label="Activity retention" value={current.retention ? pct(retentionRate(current)) : "Pending"}
              change={comparing ? delta(retentionRate(current), retentionRate(prior), true) : null}
              detail={current.retention ? `${current.retention.retained} of ${current.retention.eligible} eligible prior active members` : "No eligible prior members with sufficient coverage yet."} />
            <Stat label="Tracking coverage" value={pct(coverage)}
              change={comparing ? delta(coverage, ratio(prior.observed_members, prior.linked_members), true) : null}
              detail={`${current.observed_members} of ${current.linked_members} linked members${current.unlinked_accounts === null ? "" : ` · ${current.unlinked_accounts} unlinked accounts`}`} />
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Who’s active</CardTitle>
                <CardDescription>Member changes from the preceding period</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {comparison.movement_available === false ? (
                  <p className="text-sm text-muted-foreground">Waiting for coverage of the preceding period.</p>
                ) : (
                  <dl className="text-sm">
                    {(Object.keys(movement) as (keyof typeof movement)[]).map((key) => (
                      <div key={key} className="flex justify-between gap-3 border-b py-1.5 last:border-0">
                        <dt>{statusLabels[key]}</dt>
                        <dd className="tabular-nums font-medium">{number.format(movement[key])}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {new_member_activation && (
                  <p className="text-sm text-muted-foreground">
                    {new_member_activation.activated} of {new_member_activation.eligible} comparable new members recorded gains in their first 30 days.
                  </p>
                )}
                {active_months && (
                  <p className="text-sm text-muted-foreground">
                    Active in 1 month <strong>{active_months[0]}</strong> · 2 months <strong>{active_months[1]}</strong> · all 3 months <strong>{active_months[2]}</strong>
                  </p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>What members did</CardTitle>
                <CardDescription>Unique members per category. Categories can overlap.</CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b text-muted-foreground">
                    <tr>
                      <th scope="col" className="py-1 text-left">Activity</th>
                      <th scope="col" className="pl-3 text-right">{current.label}</th>
                      <th scope="col" className="pl-3 text-right">{prior.label}</th>
                      <th scope="col" className="pl-3 text-right">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map(({ key, label }) => (
                      <tr key={key} className="border-b last:border-0">
                        <th scope="row" className="py-1.5 text-left font-medium">{label}</th>
                        <td className="pl-3 text-right tabular-nums">{current.categories[key] ?? "—"}</td>
                        <td className="pl-3 text-right tabular-nums">{prior.categories[key] ?? "—"}</td>
                        <td className="pl-3 text-right tabular-nums">{comparing ? delta(current.categories[key], prior.categories[key]) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>

          {members.length > 0 && (
            <Card className="py-4">
              <CardContent>
                <details>
                  <summary className="cursor-pointer font-semibold">Member activity ({members.length})</summary>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b text-muted-foreground">
                        <tr>
                          {["Member", "Status", ...(reconstructed ? [] : ["Weeks with gains", "Latest gain snapshot"]), "Top gains"].map((label) => (
                            <th key={label} scope="col" className="px-2 py-2">{label}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {members.map((member) => (
                          <tr key={member.member_id} className="border-b align-top last:border-0">
                            <th scope="row" className="px-2 py-2 font-medium">{member.rsn}</th>
                            <td className="px-2 py-2">{statusLabels[member.status]}</td>
                            {!reconstructed && <>
                              <td className="px-2 py-2 tabular-nums">{member.weeks ?? "—"}</td>
                              <td className="px-2 py-2 whitespace-nowrap">{member.last_gain_at ? formatDate(member.last_gain_at) : "—"}</td>
                            </>}
                            <td className="px-2 py-2">
                              {categories.flatMap(({ key, unit }) => member.gains[key].slice(0, 1).map((gain) => (
                                <div key={key}>{metricLabel(gain.metric)} {formatGain(gain, unit)}</div>
                              )))}
                              {!categories.some(({ key }) => member.gains[key].length) && "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </section>
  );
}
