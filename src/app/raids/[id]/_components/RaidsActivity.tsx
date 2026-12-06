"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { RaidsActivityEntry, RaidsActivityPage } from "@/lib/types/v2";
import { cn } from "@/lib/utils";
import { RAID_NAME, RAIDS_REFETCH_MS, raidItemImage } from "./raids";

const PER_PAGE = 15;

const EMPTY: RaidsActivityPage = {
  items: [],
  page: 1,
  per_page: PER_PAGE,
  total: 0,
  pages: 1,
  has_next: false,
  has_prev: false,
};

function ago(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : `${formatDistanceToNow(date)} ago`;
}

export function RaidsActivity({
  eventId,
  teamId,
  teamName,
}: {
  eventId: string;
  teamId: string | null;
  teamName?: string;
}): React.ReactElement {
  const [page, setPage] = useState(1);

  const { data = EMPTY, isFetching } = useQuery({
    queryKey: ["raids-recent", eventId, teamId, page],
    queryFn: async (): Promise<RaidsActivityPage> => {
      const query = new URLSearchParams({ page: String(page), per_page: String(PER_PAGE) });
      if (teamId) query.set("team_id", teamId);
      const res = await fetch(`/api/raids/${eventId}/recent?${query}`);
      if (!res.ok) return EMPTY;
      return (await res.json()) as RaidsActivityPage;
    },
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    refetchInterval: RAIDS_REFETCH_MS,
  });

  return (
    <Card className="py-0">
      <CardHeader className="px-4 pt-4">
        <CardTitle className="text-xl">
          {teamName ? `Recent activity — ${teamName}` : "Recent activity"}
        </CardTitle>
      </CardHeader>
      <CardContent className={cn("flex flex-col px-4 pb-4", isFetching && "opacity-60")}>
        {data.items.length ? (
          <ul className="flex flex-col divide-y divide-border">
            {data.items.map((entry) => (
              <ActivityRow key={entry.id} entry={entry} />
            ))}
          </ul>
        ) : (
          <p className="py-6 text-sm text-muted-foreground">
            {teamName ? `${teamName} has no raids yet.` : "No raids yet."}
          </p>
        )}

        <div className="flex items-center justify-center gap-3 pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={!data.has_prev || isFetching}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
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
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function TeamDot({ color }: { color: string | null }): React.ReactElement {
  return (
    <span
      aria-hidden
      className="size-2.5 shrink-0 rounded-sm"
      style={{ background: color ?? "var(--muted)" }}
    />
  );
}

function ActivityRow({ entry }: { entry: RaidsActivityEntry }): React.ReactElement {
  if (entry.kind === "clear") {
    return (
      <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
        <TeamDot color={entry.team_color} />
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
      <TeamDot color={entry.team_color} />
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
