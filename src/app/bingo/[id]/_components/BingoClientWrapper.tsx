"use client";

import { useEffect, useRef, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { boardArt } from "@/lib/bingo";
import { BingoQueryProvider } from "./BingoQueryProvider";
import PlatinumFrame from "./PlatinumFrame";
import BingoBoard from "./BingoBoard";
import Leaderboard from "./Leaderboard";
import DropToaster from "./DropToaster";
import RecentDrops from "./RecentDrops";
import TilePanel from "./TilePanel";
import WhatIfPanel from "./WhatIfPanel";
import WinnerBanner from "./WinnerBanner";
import {
  BOARD_SIZE,
  EMPTY_PLAN,
  Plan,
  plannedLevels,
  plannedPlatinum,
  pointsChange,
} from "../_lib/whatIf";
import {
  Platinum,
  TeamPlayerBreakdown,
  TeamProgressResponse,
  TeamWithMembers,
  Tile,
} from "@/lib/types/v2";

type BingoClientWrapperProps = {
  name: string;
  teams: TeamWithMembers[];
  tiles: Tile[];
  platinums: Platinum[];
  startDate: string;
  endDate: string;
  eventId: string;
};

function formatTimeRemaining(endDate: string): string {
  const now = new Date();
  const end = new Date(endDate);
  const diff = end.getTime() - now.getTime();

  if (diff <= 0) return "Event ended";

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m remaining`;
  } else if (hours > 0) {
    return `${hours}h ${minutes}m remaining`;
  } else {
    return `${minutes}m remaining`;
  }
}

export function BingoClientWrapper(props: BingoClientWrapperProps) {
  return (
    <BingoQueryProvider>
      <BingoContent {...props} />
    </BingoQueryProvider>
  );
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  return res.json();
}

/** Tasks done on each tile, by tile index. */
function tileLevels(progress: TeamProgressResponse): number[] {
  const levels = Array<number>(BOARD_SIZE * BOARD_SIZE).fill(0);
  for (const tile of progress) levels[tile.index] = tile.status.tasks_completed;
  return levels;
}

function BingoContent({
  name,
  teams,
  tiles,
  platinums: initialPlatinums,
  startDate,
  endDate,
  eventId,
}: BingoClientWrapperProps) {
  const [realTeamId, setRealTeamId] = useState<string>();
  const [planTeamId, setPlanTeamId] = useState<string>();
  const [openTile, setOpenTile] = useState<Tile>();
  const [isWhatIf, setIsWhatIf] = useState(false);
  // Picking teams in What if leaves the real board's pick alone.
  const selectedTeamId = isWhatIf ? planTeamId : realTeamId;
  // Kept when What if closes, so looking at the real board doesn't lose a plan.
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const panelRef = useRef<HTMLDivElement>(null);

  const progressQueries = useQueries({
    queries: teams.map((team) => ({
      queryKey: ["team-progress", team.id],
      queryFn: () =>
        fetchJson<TeamProgressResponse>(`/api/bingo/progress/${team.id}`),
      // Only the board on show has to keep up.
      refetchInterval: team.id === selectedTeamId ? 60_000 : (false as const),
    })),
  });

  const selectedTeam = teams.find((team) => team.id === selectedTeamId);
  const selectedQuery = selectedTeam
    ? progressQueries[teams.indexOf(selectedTeam)]
    : undefined;
  const levelsByTeam = new Map(
    teams.flatMap((team, index) => {
      const progress = progressQueries[index].data;
      return progress ? [[team.id, tileLevels(progress)] as const] : [];
    }),
  );

  const { data: platinums } = useQuery({
    queryKey: ["platinums", eventId],
    queryFn: () => fetchJson<Platinum[]>(`/api/bingo/platinums/${eventId}`),
    initialData: initialPlatinums,
    enabled: initialPlatinums.length > 0,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const { data: playerActions } = useQuery({
    queryKey: ["bingo-player-actions", eventId],
    queryFn: () =>
      fetchJson<Pick<TeamPlayerBreakdown, "team_id" | "players">[]>(
        `/api/bingo/player-actions/${eventId}`,
      ),
    enabled: Boolean(realTeamId),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const planFor = (teamId: string) => plans[teamId] ?? EMPTY_PLAN;
  const realLevels = selectedTeam && levelsByTeam.get(selectedTeam.id);
  const levels =
    isWhatIf && selectedTeam && realLevels
      ? plannedLevels(realLevels, planFor(selectedTeam.id))
      : realLevels;
  const shownPlatinums =
    isWhatIf && selectedTeam && levels
      ? platinums.map((platinum) => ({
          ...platinum,
          teams: {
            ...platinum.teams,
            [selectedTeam.id]: plannedPlatinum(
              platinum,
              selectedTeam.id,
              levels,
              planFor(selectedTeam.id),
            ),
          },
        }))
      : platinums;
  const platinumTiles = new Set(
    selectedTeam
      ? shownPlatinums
          .filter((p) => p.teams[selectedTeam.id]?.awarded)
          .flatMap((p) => p.tile_indices)
      : [],
  );

  // On a phone the panel sits under the board, so bring its title into view.
  const openTileId = openTile?.id;
  useEffect(() => {
    if (!openTileId && !isWhatIf) return;
    panelRef.current
      ?.querySelector("h2")
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [openTileId, isWhatIf]);

  function handleTileClick(tile: Tile) {
    if (!isWhatIf) {
      setOpenTile(tile.id === openTile?.id ? undefined : tile);
      return;
    }
    if (!selectedTeam || !levels) return;
    const plan = planFor(selectedTeam.id);
    const next = (levels[tile.index] + 1) % 4;
    const { [tile.index]: _, ...others } = plan.tiles;
    setPlans({
      ...plans,
      [selectedTeam.id]: {
        ...plan,
        // Back at the real medal, it isn't a change any more.
        tiles:
          next === realLevels?.[tile.index]
            ? others
            : { ...others, [tile.index]: next },
      },
    });
  }

  function handlePlatinumPlan(platinumId: string, done: boolean) {
    if (!selectedTeam) return;
    const plan = planFor(selectedTeam.id);
    setPlans({
      ...plans,
      [selectedTeam.id]: {
        ...plan,
        platinums: { ...plan.platinums, [platinumId]: done },
      },
    });
  }

  function startWhatIf() {
    setOpenTile(undefined);
    setPlanTeamId(realTeamId ?? planTeamId ?? teams[0].id);
    setIsWhatIf(true);
  }

  const isEventOver = new Date(endDate) <= new Date();
  const winner = isEventOver && teams.length > 0 ? teams[0] : null;

  return (
    <div className="mx-auto flex w-full max-w-[90vw] flex-col items-center sm:max-w-[80vw] lg:max-w-none">
      {winner && (
        <div className="w-full max-w-2xl">
          <WinnerBanner winner={winner} />
        </div>
      )}
      {/* The board, what's beside it (under it on a phone), then the drops. */}
      <div className="grid w-full grid-cols-[minmax(0,1fr)] justify-center gap-x-8 lg:grid-cols-[minmax(0,min(calc(100vh-8rem),800px))_24rem] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,min(calc(100vh-8rem),800px))_30rem]">
        <div className="min-w-0">
          <div className="mb-2">
            <h1 className="text-4xl font-bold">{name}</h1>
            <TimeRemaining endDate={endDate} />
          </div>
          <PlatinumFrame
            platinums={shownPlatinums}
            teams={teams}
            selectedTeamId={selectedTeamId}
            onPlan={isWhatIf ? handlePlatinumPlan : undefined}
          >
            <BingoBoard
              tiles={tiles}
              art={boardArt(startDate)}
              progress={selectedQuery?.data}
              levels={levels}
              isLoading={selectedQuery?.isLoading ?? false}
              openTileId={openTileId}
              platinumTiles={platinumTiles}
              onTileClick={handleTileClick}
              isWhatIf={isWhatIf}
            />
          </PlatinumFrame>
        </div>
        <div ref={panelRef} className="mt-6 min-w-0 lg:row-span-2 lg:mt-2">
          {isWhatIf ? (
            <WhatIfPanel
              projected={teams.map((team) => ({
                team,
                change: pointsChange(
                  levelsByTeam.get(team.id) ?? [],
                  platinums,
                  team.id,
                  planFor(team.id),
                ),
              }))}
              selectedTeamId={selectedTeamId}
              hasChanges={Object.values(plans).some(
                (plan) =>
                  Object.keys(plan.tiles).length +
                    Object.keys(plan.platinums).length >
                  0,
              )}
              isReady={levelsByTeam.size === teams.length}
              onTeamSelect={setPlanTeamId}
              onReset={() => setPlans({})}
              onExit={() => setIsWhatIf(false)}
            />
          ) : openTile ? (
            <TilePanel
              tile={openTile}
              teams={teams}
              selectedTeamId={selectedTeamId}
              onTeamSelect={setRealTeamId}
              onClose={() => setOpenTile(undefined)}
            />
          ) : (
            <>
              <Leaderboard
                teams={teams}
                selectedTeamId={selectedTeamId}
                stats={
                  levels && [
                    {
                      label: "Medals",
                      value: `${levels.filter(Boolean).length}/${levels.length}`,
                    },
                    {
                      label: "Tasks",
                      value: `${levels.reduce((sum, level) => sum + level, 0)}/${levels.length * 3}`,
                    },
                    ...(platinums.length
                      ? [
                          {
                            label: "Platinums",
                            value: `${platinums.filter((p) => p.teams[selectedTeamId ?? ""]?.awarded).length}/${platinums.length}`,
                          },
                        ]
                      : []),
                  ]
                }
                activePlayers={
                  playerActions?.find((t) => t.team_id === selectedTeamId)
                    ?.players ?? []
                }
                onTeamSelect={setRealTeamId}
              />
              {teams.length > 0 && (
                <Button
                  variant="outline"
                  size="lg"
                  className="mt-4 w-full text-base"
                  onClick={startWhatIf}
                >
                  <Shuffle aria-hidden />
                  What if
                </Button>
              )}
            </>
          )}
        </div>
        <div className="mt-12 min-w-0">
          <RecentDrops teams={teams} eventId={eventId} />
        </div>
      </div>
      <DropToaster teams={teams} eventId={eventId} />
    </div>
  );
}

function TimeRemaining({ endDate }: { endDate: string }): React.ReactElement {
  const [timeRemaining, setTimeRemaining] = useState(
    formatTimeRemaining(endDate),
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeRemaining(formatTimeRemaining(endDate));
    }, 60000);
    return () => clearInterval(interval);
  }, [endDate]);

  // The server may render just before a minute ticks over.
  return (
    <p suppressHydrationWarning className="text-lg text-muted-foreground">
      {timeRemaining}
    </p>
  );
}
