"use client";

import { Fragment, useState } from "react";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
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
import { TeamMark } from "./TeamMark";

/**
 * One raid at a time: tabs head the card, then each team's points there and
 * an icon strip of its uniques. Party sizes sit behind each row's expand;
 * item names, points and holders sit in tooltips.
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

  const found = raid.drops.filter((d) => Object.keys(standings.items[d.id] ?? {}).length).length;
  const kcHint = raid.modes.map((m) => `${m.mode} ${m.points}`).join(" · ") + " per player";

  return (
    <Card className="gap-0 py-0">
      <Tabs value={raid.key} onValueChange={(v) => onRaidChange(v as RaidKey)}>
        <TabsList className="h-auto w-full flex-wrap justify-start rounded-b-none border-b bg-transparent p-1">
          {raids.map((r) => (
            <TabsTrigger key={r.key} value={r.key} className="flex-none px-4 py-2">
              {RAID_NAME[r.key]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <CardContent className="flex flex-col gap-5 p-4">
        <RaidTeamTable
          raidKey={raid.key}
          teams={teams}
          highlightTeamId={highlightTeamId}
          kcHint={kcHint}
        />

        <section className="flex flex-col gap-2">
          <h3 className="flex items-baseline gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Drops
            <span className="font-normal normal-case tracking-normal tabular-nums">
              {found} of {raid.drops.length} found
            </span>
          </h3>
          {/* Every raid's grid sits in the same cell and only the current one
              is visible, so the cell is always as tall as the biggest raid's
              grid (CoX wraps first) and switching tabs never shifts the page. */}
          <div className="grid">
            {raids.map((r) => (
              <DropGrid
                key={r.key}
                raid={r}
                standings={standings}
                hidden={r.key !== raid.key}
              />
            ))}
          </div>
        </section>
      </CardContent>
    </Card>
  );
}

function DropGrid({
  raid,
  standings,
  hidden,
}: {
  raid: RaidConfigRaid;
  standings: RaidsStandings;
  hidden: boolean;
}): React.ReactElement {
  return (
    <ul
      aria-hidden={hidden || undefined}
      className={cn(
        "col-start-1 row-start-1 flex flex-wrap content-start gap-2.5 pt-1.5",
        hidden && "invisible",
      )}
    >
      {raid.drops.map((drop) => {
        const byTeam = standings.items[drop.id] ?? {};
        const holders = standings.standings.filter((t) => byTeam[t.team_id]);
        const who = holders.map((t) => `${t.name} ×${byTeam[t.team_id]}`).join(", ");
        return (
          <li
            key={drop.id}
            title={`${drop.name} · ${drop.points} pts${who ? ` · ${who}` : ""}`}
            className={cn(
              "relative flex size-16 items-center justify-center rounded-md border",
              holders.length ? "border-event-botw/50 bg-event-botw/10" : "border-border/60",
            )}
          >
            <Image
              src={drop.img_path ?? raidItemImage(drop.name)}
              alt={drop.name}
              width={44}
              height={44}
              unoptimized
              className={cn("size-11 object-contain", !holders.length && "opacity-30 grayscale")}
            />
            {holders.length > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex gap-0.5">
                {holders.map((t) => (
                  <TeamMark key={t.team_id} color={t.color} imageUrl={t.image_url} size={18} />
                ))}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const NUM = "text-right tabular-nums";

/** Clear pts | Party bonus | Purples | Total per team; a row expands to show clears
 *  by party size and how its purple points split. */
function RaidTeamTable({
  raidKey,
  teams,
  highlightTeamId,
  kcHint,
}: {
  raidKey: RaidKey;
  teams: RaidsStanding[];
  highlightTeamId: string | null;
  kcHint: string;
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
            <TableHead className="text-right" title={kcHint}>Clear pts</TableHead>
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
                      <TeamMark color={team.color} imageUrl={team.image_url} size={20} />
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
