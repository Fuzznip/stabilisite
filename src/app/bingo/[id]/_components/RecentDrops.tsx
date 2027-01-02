"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { ProofImageDialog } from "@/components/ProofImageDialog";
import { DROP_TYPES } from "@/lib/bingo";
import { cn } from "@/lib/utils";
import { TeamImage } from "./TeamImage";
import { useDropHistory } from "../_hooks/useDrops";
import { useRelativeTime } from "../_hooks/useRelativeTime";
import { Drop } from "@/lib/types/drop";
import { TeamWithMembers } from "@/lib/types/v2";
import Image from "next/image";

const FILTERS = [
  { label: "Drop", types: DROP_TYPES },
  { label: "KC", types: ["KC"] },
  { label: "Skill", types: ["SKILL", "CHAT"] },
];

const ALL_TEAMS = "all";

type RecentDropsProps = {
  teams: TeamWithMembers[];
  eventId: string;
};

export default function RecentDrops({ teams, eventId }: RecentDropsProps) {
  const [expanded, setExpanded] = useState(false);
  const [filters, setFilters] = useState(["Drop"]);
  const [teamId, setTeamId] = useState<string>();
  const team = teams.find((t) => t.id === teamId);
  const types = FILTERS.filter((f) => filters.includes(f.label)).flatMap(
    (f) => f.types,
  );
  const {
    data,
    isLoading,
    isError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useDropHistory(eventId, types, teamId, expanded && types.length > 0);
  const drops = data?.pages.flatMap((page) => page.drops) ?? [];

  const toggleFilter = (label: string) =>
    setFilters((prev) =>
      prev.includes(label) ? prev.filter((f) => f !== label) : [...prev, label],
    );

  return (
    <div className="flex w-full flex-col items-start min-w-0">
      <div className="flex w-full flex-wrap items-end justify-between gap-2 mb-2">
        <div>
          <h2 className="text-2xl text-foreground">Recent Drops</h2>
          <p className="text-lg text-muted-foreground">
            Drops that counted for a team
          </p>
        </div>
        {/* On its own line on a phone, with the team taking the space left. */}
        <div className="flex min-w-0 gap-2 max-sm:w-full">
          {teams.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  aria-label={`Team: ${team?.name ?? "All teams"}`}
                  className="max-w-56 min-w-0 shrink justify-between gap-2 pointer-coarse:h-11 max-sm:max-w-none max-sm:flex-1"
                >
                  {team && <TeamImage team={team} className="size-6" />}
                  <span className="min-w-0 flex-1 truncate text-left">
                    {team?.name ?? "All teams"}
                  </span>
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="max-h-(--radix-dropdown-menu-content-available-height) max-w-[calc(100vw-1.5rem)] overflow-y-auto"
              >
                <DropdownMenuRadioGroup
                  value={teamId ?? ALL_TEAMS}
                  onValueChange={(id) =>
                    setTeamId(id === ALL_TEAMS ? undefined : id)
                  }
                >
                  <DropdownMenuRadioItem
                    value={ALL_TEAMS}
                    className="pointer-coarse:min-h-11"
                  >
                    All teams
                  </DropdownMenuRadioItem>
                  {teams.map((t) => (
                    <DropdownMenuRadioItem
                      key={t.id}
                      value={t.id}
                      className="gap-2 pointer-coarse:min-h-11"
                    >
                      <TeamImage team={t} className="size-6" />
                      <span className="min-w-0">{t.name}</span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2 pointer-coarse:h-11">
                Filter
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="flex flex-col gap-1">
              {FILTERS.map(({ label }) => (
                <DropdownMenuCheckboxItem
                  key={label}
                  checked={filters.includes(label)}
                  onCheckedChange={() => toggleFilter(label)}
                  onSelect={(e) => e.preventDefault()}
                  className={cn(
                    "pointer-coarse:min-h-11",
                    filters.includes(label) && "bg-muted",
                  )}
                >
                  {label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <Card className="w-full p-4 flex overflow-hidden ">
        {!expanded ? (
          <Button
            variant="outline"
            onClick={() => setExpanded(true)}
            className="w-fit px-6 py-2 mx-auto pointer-coarse:h-11"
          >
            Show Drops
          </Button>
        ) : (
          <div className="flex flex-col divide-y divide-border w-full space-y-4">
            {isLoading ? (
              <>
                <DropItemSkeleton />
                <DropItemSkeleton />
                <DropItemSkeleton />
                <DropItemSkeleton />
                <DropItemSkeleton />
              </>
            ) : drops.length === 0 ? (
              <div className="text-muted-foreground text-xl w-fit mx-auto my-12 text-center">
                {isError
                  ? "Couldn't load drops."
                  : team
                    ? `No drops yet for ${team.name}`
                    : "No drops yet!"}
              </div>
            ) : (
              <>
                {drops.map((drop) => (
                  <DropItem key={drop.id} drop={drop} teams={teams} />
                ))}
                {hasNextPage && (
                  <Button
                    variant="outline"
                    onClick={() => fetchNextPage()}
                    disabled={isFetchingNextPage}
                    className="w-fit px-4 py-2 mt-4 mx-auto pointer-coarse:h-11"
                  >
                    {isFetchingNextPage ? "Loading..." : "Load More"}
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

function DropItemSkeleton() {
  return (
    <div className="flex items-center gap-4 py-4">
      <Skeleton className="h-14 w-14 shrink-0 rounded-sm" />
      <div className="flex flex-col flex-1 gap-2">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-7 w-40" />
      </div>
      <Skeleton className="h-5 w-20" />
    </div>
  );
}

function DropItem({ drop, teams }: { drop: Drop; teams: TeamWithMembers[] }) {
  const team = teams.find((t) => t.id === drop.team_id);

  const formattedItemName = drop.name
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  const suffix =
    drop.type === "KC"
      ? " KC"
      : drop.type === "SKILL"
        ? " XP"
        : drop.type === "CHAT" && drop.quantity > 1
          ? "s"
          : "";

  const prefix =
    drop.type === "SKILL" || drop.type === "CHAT"
      ? `${drop.quantity} `
      : "";

  return (
    <div className="flex items-center gap-2 sm:gap-4 pb-4">
      {team?.image_url && (
        <div className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0">
          <Image
            src={team.image_url}
            alt={`${team.name} team image`}
            fill
            sizes="56px"
            unoptimized
            className="rounded-sm object-cover"
          />
        </div>
      )}
      <div className="flex flex-col flex-1 min-w-0">
        <span className="text-base text-muted-foreground capitalize truncate">
          {drop.player}
        </span>
        <span className="text-xl text-foreground truncate">
          {prefix}
          {formattedItemName}
          {suffix}
        </span>
        <span className="sm:hidden">
          <DropTime date={drop.date} />
        </span>
      </div>
      <span className="hidden sm:inline">
        <DropTime date={drop.date} />
      </span>
      {drop.img_path && (
        <ProofImageDialog
          images={[{ src: drop.img_path, timestamp: new Date(drop.date) }]}
          title={formattedItemName}
          subtitle={drop.player}
          date={new Date(drop.date)}
        />
      )}
    </div>
  );
}

function DropTime({ date }: { date: string }) {
  const relativeTime = useRelativeTime(date);
  return (
    <span className="text-base text-muted-foreground whitespace-nowrap shrink-0">
      {relativeTime}
    </span>
  );
}
