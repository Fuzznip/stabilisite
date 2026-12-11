"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { RaidsActivityEntry, RaidsActivityPage } from "@/lib/types/v2";
import { cn } from "@/lib/utils";
import { RAID_NAME, RAIDS_REFETCH_MS, raidItemImage } from "./raids";
import { TeamMark } from "./TeamMark";

const PER_PAGE = 15;

type Kind = "drop" | "clear";

/** Newest entries pulled for the tabs to split; plenty for a 3-day event. */
const FEED_CAP = 1000;

function ago(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : `${formatDistanceToNow(date)} ago`;
}

export function RaidsActivity({
  eventId,
  teamId,
  teamName,
  logos,
}: {
  eventId: string;
  teamId: string | null;
  teamName?: string;
  /** team id → logo URL */
  logos: Record<string, string | null>;
}): React.ReactElement {
  // Drops are the headline; KC clears are one tab away.
  const [kind, setKind] = useState<Kind>("drop");
  const [page, setPage] = useState(1);

  // The whole feed is fetched once per poll and split by kind here, so the
  // tabs need nothing from the backend. Capped at FEED_CAP newest entries.
  const { data: feed = [], isFetching } = useQuery({
    queryKey: ["raids-recent", eventId, teamId],
    queryFn: async (): Promise<RaidsActivityEntry[]> => {
      const items: RaidsActivityEntry[] = [];
      for (let p = 1; items.length < FEED_CAP; p++) {
        const query = new URLSearchParams({ page: String(p), per_page: "100" });
        if (teamId) query.set("team_id", teamId);
        const res = await fetch(`/api/raids/${eventId}/recent?${query}`);
        if (!res.ok) break;
        const body = (await res.json()) as RaidsActivityPage;
        items.push(...body.items);
        if (!body.has_next) break;
      }
      return items;
    },
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    refetchInterval: RAIDS_REFETCH_MS,
  });

  const filtered = feed.filter((entry) => entry.kind === kind);
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pages);
  const data = {
    items: filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE),
    page: current,
    pages,
    has_prev: current > 1,
    has_next: current < pages,
  };

  return (
    <Card className="py-0">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 px-4 pt-4">
        <CardTitle className="text-xl">
          {teamName ? `Recent activity — ${teamName}` : "Recent activity"}
        </CardTitle>
        <Tabs
          value={kind}
          onValueChange={(v) => {
            setKind(v as Kind);
            setPage(1);
          }}
        >
          <TabsList>
            <TabsTrigger value="drop" className="px-4">
              Drops
            </TabsTrigger>
            <TabsTrigger value="clear" className="px-4">
              KC
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className={cn("flex flex-col px-4 pb-4", isFetching && "opacity-60")}>
        {data.items.length ? (
          <ul className="flex flex-col divide-y divide-border">
            {data.items.map((entry) => (
              <ActivityRow key={entry.id} entry={entry} logo={logos[entry.team_id]} />
            ))}
          </ul>
        ) : (
          <p className="py-6 text-sm text-muted-foreground">
            {kind === "drop"
              ? teamName
                ? `${teamName} has no drops yet.`
                : "No drops yet."
              : teamName
                ? `${teamName} has no clears yet.`
                : "No clears yet."}
          </p>
        )}

        <div className="flex items-center justify-center gap-3 pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={!data.has_prev || isFetching}
            onClick={() => setPage(Math.max(1, current - 1))}
          >
            Prev
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {data.page} / {Math.max(1, data.pages)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!data.has_next || isFetching}
            onClick={() => setPage(current + 1)}
          >
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ActivityRow({
  entry,
  logo,
}: {
  entry: RaidsActivityEntry;
  logo: string | null | undefined;
}): React.ReactElement {
  if (entry.kind === "clear") {
    return (
      <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
        <TeamMark color={entry.team_color} imageUrl={logo} size={20} />
        <span className="min-w-0 flex-1">
          <span className="font-semibold">{entry.team_name}</span>{" "}
          <span className="text-muted-foreground">cleared</span>{" "}
          {RAID_NAME[entry.raid]}
          {entry.mode !== "Normal" && entry.mode !== "Regular" && ` (${entry.mode})`}
          <span className="block truncate text-xs text-muted-foreground">
            {entry.players.join(", ")}
          </span>
        </span>
        <span className="rounded-full border px-2 py-0.5 text-xs">
          {entry.teammates} {entry.teammates === 1 ? "teammate" : "teammates"}
        </span>
        <span className="text-right font-semibold tabular-nums">
          +{entry.points_each} each
          {entry.bonus_each > 0 && (
            <span className="block text-xs font-normal text-event-clog">
              incl. +{entry.bonus_each} party bonus
            </span>
          )}
        </span>
        <span className="w-24 shrink-0 text-right text-xs text-muted-foreground">
          {ago(entry.created_at)}
        </span>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
      <TeamMark color={entry.team_color} imageUrl={logo} size={20} />
      <Image
        src={raidItemImage(entry.item_name)}
        alt=""
        width={28}
        height={28}
        unoptimized
        className="size-7 shrink-0 object-contain"
      />
      <span className="min-w-0 flex-1">
        {entry.player_name ? (
          <Link href={`/profile/${entry.player_name}`} className="font-semibold hover:underline">
            {entry.player_name}
          </Link>
        ) : (
          <span className="font-semibold">Unknown</span>
        )}{" "}
        <span className="text-muted-foreground">received</span> {entry.item_name}
        <span className="block text-xs text-muted-foreground">
          {RAID_NAME[entry.raid]} · {entry.team_name}
          {entry.img_path && (
            <>
              {" · "}
              <a href={entry.img_path} target="_blank" rel="noreferrer" className="underline">
                screenshot
              </a>
            </>
          )}
        </span>
      </span>
      <span className="text-right font-semibold tabular-nums">
        +{entry.points + entry.bounty_points}
        {entry.bounty_points > 0 && (
          <span className="block text-xs font-normal text-event-conquest">
            incl. +{entry.bounty_points} bounty
          </span>
        )}
      </span>
      <span className="w-24 shrink-0 text-right text-xs text-muted-foreground">
        {ago(entry.created_at)}
      </span>
    </li>
  );
}
