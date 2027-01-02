import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, TriangleAlert } from "lucide-react";
import { NotAuthorized } from "@/components/NotAuthorized";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getClanActivity } from "@/lib/fetch/getClanActivity";
import { categories, formatGain, metricLabel } from "./activityLabels";
import { EngagementComparison, parseComparisonMode } from "./EngagementComparison";
import { ActivityRankings } from "./ActivityRankings";
import { ActivityHistory } from "./ActivityHistory";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Clan activity",
  robots: { index: false, follow: false },
};

const dateTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export default async function ClanActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string | string[]; compare?: string | string[] }>;
}) {
  const user = await getAuthUser();
  if (!user?.isAdmin || !user.discordId) return <NotAuthorized />;

  const params = await searchParams;
  const days = params.days === "30" ? "30" : "7";
  const mode = parseComparisonMode(params.compare);
  const activity = await getClanActivity(user.discordId, mode);
  const latest = activity?.latest;
  const window = latest?.windows[days];
  const now = new Date();
  const stale = latest && now.getTime() - Date.parse(latest.collected_at) > 36 * 60 * 60 * 1000;

  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/clan"><ArrowLeft aria-hidden="true" /> Clan roster</Link>
        </Button>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-3xl font-bold">Clan activity</h1>
          <span className="text-sm text-muted-foreground">Staff only · Wise Old Man</span>
        </div>
      </header>

      {!activity ? (
        <Alert>
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>Clan activity is unavailable</AlertTitle>
          <AlertDescription>Try again later or check the activity service configuration.</AlertDescription>
        </Alert>
      ) : !latest || !window ? (
        <Alert>
          <AlertTitle>Waiting for the first daily refresh</AlertTitle>
          <AlertDescription>Trends will build as Wise Old Man snapshots are collected.</AlertDescription>
        </Alert>
      ) : (
        <>
          {stale && (
            <Alert>
              <TriangleAlert aria-hidden="true" />
              <AlertTitle>The daily refresh is overdue</AlertTitle>
              <AlertDescription>Showing the last published report.</AlertDescription>
            </Alert>
          )}

          <ActivityHistory monthly={activity.monthly ?? []} history={activity.history} today={now.toISOString().slice(0, 10)} />
          <ActivityRankings data={activity.rankings} reportDate={latest.date} />
          <EngagementComparison comparison={activity.comparison} mode={mode} days={days} />

          <section aria-label="Latest activity" className="grid gap-4 md:grid-cols-3">
            {(["7", "30"] as const).map((period) => {
              const summary = latest.windows[period];
              return (
                <Card key={period}>
                  <CardHeader>
                    <CardTitle>{period}-day active members</CardTitle>
                    <p className="text-3xl font-semibold tabular-nums">{summary.active_members ?? "Pending"}</p>
                    <CardDescription>
                      {summary.reconstructed_through && (
                        <span className="block font-medium">WOM history through {summary.reconstructed_through} UTC</span>
                      )}
                      {summary.active_members === null
                        ? "Waiting for two comparable observations for a linked member."
                        : `${summary.observed_members} of ${latest.linked_members} linked members had comparable snapshots. ${summary.covered_members} had data near both ends of the window.`}
                    </CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
            <Card>
              <CardHeader>
                <CardTitle>Fresh snapshots</CardTitle>
                <p className="text-3xl font-semibold tabular-nums">{latest.fresh_snapshots} / {latest.roster_count}</p>
                <CardDescription>
                  Updated by Wise Old Man in the 36 hours before the refresh.
                  {" "}Collected {dateTime.format(new Date(latest.collected_at))} UTC.
                  {" "}{latest.unlinked_accounts} roster accounts lack a member link.
                </CardDescription>
              </CardHeader>
            </Card>
          </section>

          <section aria-labelledby="activity-breakdown" className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="activity-breakdown" className="text-xl font-semibold">Recent activity</h2>
                <p className="text-sm text-muted-foreground">Ranked by members with gains in the selected period.
                  {window.reconstructed_through && ` Reconstructed from WOM through ${window.reconstructed_through} UTC.`}
                </p>
              </div>
              <nav aria-label="Activity period" className="flex gap-2">
                {(["7", "30"] as const).map((period) => (
                  <Button key={period} asChild variant={days === period ? "default" : "outline"} size="sm">
                    <Link href={`/clan/activity?compare=${mode}&days=${period}#activity-breakdown`} aria-current={days === period ? "page" : undefined}>
                      {period} days
                    </Link>
                  </Button>
                ))}
              </nav>
            </div>

            {!window.observed_members ? (
              <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                No comparable snapshots for the last {days} days yet. The next daily refresh will check for new gains.
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {categories.map(({ key, label, unit }) => {
                  const rows = window.activity[key];
                  return (
                    <Card key={key}>
                      <CardHeader><CardTitle>{label}</CardTitle></CardHeader>
                      <CardContent>
                        {rows.length ? (
                          <table className="w-full text-sm">
                            <thead className="border-b text-muted-foreground">
                              <tr>
                                <th scope="col" className="pb-2 text-left font-medium">Activity</th>
                                <th scope="col" className="pb-2 text-right font-medium">Members</th>
                                <th scope="col" className="pb-2 pl-3 text-right font-medium">Gain</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rows.slice(0, 8).map((row) => (
                                <tr key={row.metric} className="border-b last:border-0">
                                  <th scope="row" className="py-2 text-left font-medium">{metricLabel(row.metric)}</th>
                                  <td className="text-right tabular-nums">{row.members}</td>
                                  <td className="pl-3 text-right tabular-nums">{formatGain(row, unit)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            No recorded gains in this period.
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {window.members.length > 0 && (
              <Card>
                <CardContent>
                  <details>
                    <summary className="cursor-pointer font-semibold">Activity by member ({window.members.length})</summary>
                    <p className="my-2 text-sm text-muted-foreground">
                      Up to three gains per category for each member with recorded progress.
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b text-muted-foreground">
                          <tr>
                            <th scope="col" className="py-2">Member</th>
                            {categories.map(({ key, label }) => (
                              <th key={key} scope="col" className="py-2 pl-4">{label}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {window.members.map((member) => (
                            <tr key={member.member_id} className="border-b align-top last:border-0">
                              <th scope="row" className="py-2 font-medium">{member.rsn}</th>
                              {categories.map(({ key, unit }) => (
                                <td key={key} className="py-2 pl-4">
                                  {member.gains[key].length ? member.gains[key].map((gain) => (
                                    <div key={gain.metric}>{metricLabel(gain.metric)} {formatGain(gain, unit)}</div>
                                  )) : "—"}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                </CardContent>
              </Card>
            )}
          </section>
        </>
      )}
    </div>
  );
}
