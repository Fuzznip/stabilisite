"use client";

import { Fragment, useState } from "react";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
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
import type {
  RaidConfigRaid,
  RaidKey,
  RaidsStanding,
  RaidsStandings,
} from "@/lib/types/v2";
import { cn } from "@/lib/utils";
import { RAID_NAME, TIERS, raidItemImage } from "./raids";

/**
 * One raid at a time: where each team's points there came from, and which of
 * its uniques each team has landed. Party sizes sit behind each row's expand.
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
          <RaidTeamTable raidKey={raid.key} teams={teams} highlightTeamId={highlightTeamId} />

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

const NUM = "text-right tabular-nums";

/** KC | Party bonus | Purples | Total per team; a row expands to show clears
 *  by party size and how its purple points split. */
function RaidTeamTable({
  raidKey,
  teams,
  highlightTeamId,
}: {
  raidKey: RaidKey;
  teams: RaidsStanding[];
  highlightTeamId: string | null;
}): React.ReactElement {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Team</TableHead>
            <TableHead className="text-right">KC</TableHead>
            <TableHead className="text-right">Party bonus</TableHead>
            <TableHead className="text-right">Purples</TableHead>
            <TableHead className="text-right">Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {teams.map((team) => {
            const stats = team.raids[raidKey];
            const expanded = open.has(team.team_id);
            const dimmed = highlightTeamId && highlightTeamId !== team.team_id;
            return (
              <Fragment key={team.team_id}>
                <TableRow
                  onClick={() => toggle(team.team_id)}
                  aria-expanded={expanded}
                  className={cn("cursor-pointer", dimmed && "opacity-40")}
                >
                  <TableCell>
                    <span className="inline-flex items-center gap-2 font-medium">
                      <ChevronRight
                        aria-hidden
                        className={cn(
                          "size-4 text-muted-foreground transition-transform",
                          expanded && "rotate-90",
                        )}
                      />
                      <span
                        aria-hidden
                        className="size-2.5 rounded-sm"
                        style={{ background: team.color ?? "var(--muted)" }}
                      />
                      {team.name}
                    </span>
                  </TableCell>
                  <TableCell className={NUM}>{stats.kc_points}</TableCell>
                  <TableCell className={NUM}>{stats.bonus_points}</TableCell>
                  <TableCell className={NUM}>{stats.drop_points + stats.bounty_points}</TableCell>
                  <TableCell className={cn(NUM, "font-bold")}>{stats.points}</TableCell>
                </TableRow>
                {expanded && (
                  <TableRow className={cn("hover:bg-transparent", dimmed && "opacity-40")}>
                    <TableCell colSpan={5} className="bg-muted/30 py-2 pl-12">
                      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs tabular-nums text-muted-foreground">
                        <div>
                          <dt className="inline">Player clears </dt>
                          <dd className="inline font-semibold text-foreground">{stats.clears}</dd>
                        </div>
                        {TIERS.map((t) => (
                          <div key={t.key}>
                            <dt className="inline">{t.label} teammates </dt>
                            <dd className="inline font-semibold text-foreground">
                              {stats.tiers[t.key]}
                            </dd>
                          </div>
                        ))}
                        <div>
                          <dt className="inline">Purples </dt>
                          <dd className="inline font-semibold text-foreground">
                            {stats.drops} ({stats.drop_points} pts)
                          </dd>
                        </div>
                        <div>
                          <dt className="inline">Bounty </dt>
                          <dd className="inline font-semibold text-foreground">
                            {stats.bounty_points} pts
                          </dd>
                        </div>
                      </dl>
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
