"use client";

import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { RaidConfigRaid, RaidKey, RaidsStandings } from "@/lib/types/v2";
import { cn } from "@/lib/utils";
import { RAID_NAME, TIERS, raidItemImage } from "./raids";

/**
 * One raid at a time: how each team is doing there, split by party size, and
 * which of its uniques each team has landed.
 */
export function RaidPanel({
  raids,
  raid,
  onRaidChange,
  standings,
  highlightTeamId,
}: {
  raids: RaidConfigRaid[];
  raid: RaidConfigRaid;
  onRaidChange: (raid: RaidKey) => void;
  standings: RaidsStandings;
  highlightTeamId: string | null;
}): React.ReactElement {
  const teams = [...standings.standings].sort(
    (a, b) => b.raids[raid.key].points - a.raids[raid.key].points || a.name.localeCompare(b.name),
  );

  return (
    <div className="flex flex-col gap-4">
      <Tabs value={raid.key} onValueChange={(v) => onRaidChange(v as RaidKey)}>
        <TabsList className="h-auto flex-wrap">
          {raids.map((r) => (
            <TabsTrigger key={r.key} value={r.key} className="px-4 py-2">
              {RAID_NAME[r.key]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card className="py-0">
        <CardHeader className="flex flex-row flex-wrap items-baseline justify-between gap-2 px-4 pt-4">
          <CardTitle className="text-xl">{RAID_NAME[raid.key]}</CardTitle>
          <span className="text-sm text-muted-foreground">
            {raid.modes.map((m) => `${m.mode} ${m.points}`).join(" · ")} per player
          </span>
        </CardHeader>
        <CardContent className="flex flex-col gap-6 px-4 pb-4">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Team</TableHead>
                  <TableHead className="text-right">Player clears</TableHead>
                  {TIERS.map((t) => (
                    <TableHead key={t.key} className="text-right">
                      {t.label} teammates
                    </TableHead>
                  ))}
                  <TableHead className="text-right">Purples</TableHead>
                  <TableHead className="text-right">Points</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teams.map((team) => {
                  const stats = team.raids[raid.key];
                  return (
                    <TableRow
                      key={team.team_id}
                      className={cn(
                        "tabular-nums",
                        highlightTeamId && highlightTeamId !== team.team_id && "opacity-40",
                      )}
                    >
                      <TableCell>
                        <span className="inline-flex items-center gap-2 font-medium">
                          <span
                            aria-hidden
                            className="size-2.5 rounded-sm"
                            style={{ background: team.color ?? "var(--muted)" }}
                          />
                          {team.name}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-semibold">{stats.clears}</TableCell>
                      {TIERS.map((t) => (
                        <TableCell key={t.key} className="text-right text-muted-foreground">
                          {stats.tiers[t.key]}
                        </TableCell>
                      ))}
                      <TableCell className="text-right">{stats.drops}</TableCell>
                      <TableCell className="text-right font-bold">{stats.points}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <section className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Drops
            </h3>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-2">
              {raid.drops.map((drop) => {
                const byTeam = standings.items[drop.id] ?? {};
                const holders = standings.standings.filter((t) => byTeam[t.team_id]);
                return (
                  <li
                    key={drop.id}
                    className={cn(
                      "flex flex-col gap-2 rounded-md border p-2.5",
                      holders.length ? "border-event-botw/50 bg-event-botw/5" : "border-border",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex size-9 shrink-0 items-center justify-center">
                        <Image
                          src={drop.img_path ?? raidItemImage(drop.name)}
                          alt=""
                          width={32}
                          height={32}
                          unoptimized
                          className={cn("object-contain", !holders.length && "opacity-40")}
                        />
                      </span>
                      <span
                        className={cn(
                          "text-sm leading-tight",
                          !holders.length && "text-muted-foreground",
                        )}
                      >
                        {drop.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex flex-wrap gap-1">
                        {holders.map((t) => (
                          <span
                            key={t.team_id}
                            title={`${t.name}: ${byTeam[t.team_id]}`}
                            className="rounded-full px-1.5 text-xs font-semibold text-black"
                            style={{ background: t.color ?? "var(--muted)" }}
                          >
                            ×{byTeam[t.team_id]}
                          </span>
                        ))}
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                        {drop.points} pts
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
