"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { LayoutGrid, List, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { boardArt } from "@/lib/bingo";
import { cn } from "@/lib/utils";
import { BingoQueryProvider } from "./BingoQueryProvider";
import PlatinumFrame from "./PlatinumFrame";
import BingoBoard from "./BingoBoard";
import BingoList from "./BingoList";
import Leaderboard from "./Leaderboard";
import DropToaster from "./DropToaster";
import RecentDrops from "./RecentDrops";
import TeamStats from "./TeamStats";
import TilePanel from "./TilePanel";
import WhatIfPanel, { WhatIfScore } from "./WhatIfPanel";
import WinnerBanner from "./WinnerBanner";
import {
  EMPTY_PLAN,
  Plan,
  plannedLevels,
  plannedPlatinum,
  pointsChange,
  tileLevels,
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

/** Tailwind's lg, where the panel moves from under the board to beside it. */
const BESIDE_BOARD = "(min-width: 64rem)";

const isBesideBoard = () => window.matchMedia(BESIDE_BOARD).matches;

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";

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
  const [view, setView] = useState<View>("board");
  // Picking teams in What if leaves the real board's pick alone.
  const selectedTeamId = isWhatIf ? planTeamId : realTeamId;
  // Kept when What if closes, so looking at the real board doesn't lose a plan.
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelMinHeight, setPanelMinHeight] = useState(0);
  const boardRef = useRef<HTMLDivElement>(null);
  /** Where the page was when a tile was picked. */
  const pickedAt = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const listScroll = useRef(0);
  const whatIfButtonRef = useRef<HTMLButtonElement>(null);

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
  const progressByTeam = new Map(
    teams.flatMap((team, index) => {
      const progress = progressQueries[index].data;
      return progress ? [[team.id, progress] as const] : [];
    }),
  );
  const levelsByTeam = new Map(
    [...progressByTeam].map(([id, progress]) => [id, tileLevels(progress)]),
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

  // Under the board, a change to the panel is easy to miss, so bring its title
  // into view. What if is played on the board, so that comes into view instead.
  // Side by side, both are already there.
  const openTileId = openTile?.id;
  useEffect(() => {
    if (!openTileId && !isWhatIf) return;
    if (isBesideBoard()) return;
    const target = isWhatIf
      ? boardRef.current
      : panelRef.current?.querySelector("h2");
    target?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [openTileId, isWhatIf]);

  // Going back to the list picks up where it was left.
  useLayoutEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listScroll.current;
  }, [view]);

  function changeView(next: View) {
    if (listRef.current) listScroll.current = listRef.current.scrollTop;
    setView(next);
  }

  /** Stops a shorter panel from shortening the page and moving the board. */
  function keepPageHeight() {
    if (!panelRef.current) return;
    const { top, bottom } = panelRef.current.getBoundingClientRect();
    const below =
      document.documentElement.scrollHeight - window.scrollY - bottom;
    // Just enough for the page to still reach the bottom of the window.
    setPanelMinHeight(Math.max(0, window.innerHeight - top - below));
  }

  function showTile(tile?: Tile) {
    keepPageHeight();
    setOpenTile(tile);
  }

  function handleTileClick(tile: Tile) {
    if (!isWhatIf) {
      pickedAt.current = window.scrollY;
      showTile(tile.id === openTile?.id ? undefined : tile);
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

  function closeTile() {
    showTile(undefined);
    // Back to the tile, rather than to whatever is now where the button was.
    if (!isBesideBoard()) {
      window.scrollTo({ top: pickedAt.current, behavior: scrollBehavior() });
    }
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
    showTile(undefined);
    setPlanTeamId(realTeamId ?? planTeamId ?? teams[0].id);
    setIsWhatIf(true);
  }

  function exitWhatIf() {
    // Rendered right away, so the focus can go back to the button there.
    flushSync(() => {
      keepPageHeight();
      setIsWhatIf(false);
    });
    whatIfButtonRef.current?.focus({ preventScroll: true });
  }

  const projected = teams.map((team) => ({
    team,
    change: pointsChange(
      levelsByTeam.get(team.id) ?? [],
      platinums,
      team.id,
      planFor(team.id),
    ),
  }));
  const shownProjection =
    isWhatIf && levels
      ? projected.find(({ team }) => team.id === selectedTeamId)
      : undefined;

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
            <div className="flex items-end justify-between gap-4">
              <TimeRemaining endDate={endDate} />
              <ViewToggle view={view} onChange={changeView} />
            </div>
          </div>
          <div
            ref={boardRef}
            className={cn(
              "scroll-my-4",
              // On a phone on its side, the whole board still fits.
              view === "board" &&
                "max-lg:landscape:mx-auto max-lg:landscape:max-w-[calc(100svh-1rem)]",
            )}
          >
            {view === "list" ? (
              <BingoList
                ref={listRef}
                tiles={tiles}
                teams={teams}
                progressByTeam={progressByTeam}
                isLoading={progressQueries.some((query) => query.isLoading)}
                selectedTeamId={selectedTeamId}
                levels={levels}
                platinums={shownPlatinums}
                openTileId={openTileId}
                onTileClick={handleTileClick}
                onPlan={isWhatIf ? handlePlatinumPlan : undefined}
                isWhatIf={isWhatIf}
              />
            ) : (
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
            )}
          </div>
          {shownProjection && <WhatIfScore {...shownProjection} />}
        </div>
        <div
          ref={panelRef}
          className="mt-6 min-w-0 lg:row-span-2 lg:mt-2 lg:min-h-(--panel-min-height)"
          style={
            {
              "--panel-min-height": `${panelMinHeight}px`,
            } as React.CSSProperties
          }
        >
          {isWhatIf ? (
            <WhatIfPanel
              projected={projected}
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
              onExit={exitWhatIf}
            />
          ) : openTile ? (
            <TilePanel
              tile={openTile}
              teams={teams}
              selectedTeamId={selectedTeamId}
              onTeamSelect={setRealTeamId}
              onClose={closeTile}
            />
          ) : (
            <>
              <Leaderboard
                teams={teams}
                selectedTeamId={selectedTeamId}
                stats={
                  selectedTeam && selectedQuery?.data ? (
                    <TeamStats
                      progress={selectedQuery.data}
                      platinums={platinums}
                      teamId={selectedTeam.id}
                    />
                  ) : undefined
                }
                activePlayers={
                  playerActions?.find((t) => t.team_id === selectedTeamId)
                    ?.players ?? []
                }
                onTeamSelect={setRealTeamId}
              />
              {teams.length > 0 && (
                <Button
                  ref={whatIfButtonRef}
                  variant="outline"
                  size="lg"
                  className="mt-4 w-full text-base pointer-coarse:h-11"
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

const VIEWS = [
  { id: "board", label: "Board view", Icon: LayoutGrid },
  { id: "list", label: "List view", Icon: List },
] as const;

type View = (typeof VIEWS)[number]["id"];

function ViewToggle({
  view,
  onChange,
}: {
  view: View;
  onChange: (view: View) => void;
}): React.ReactElement {
  return (
    // Taller than the line it's on, so it reaches up beside the title, which
    // has no room for it on a phone.
    <div className="flex sm:-mt-2 shrink-0 rounded-lg border bg-card p-0.5">
      {VIEWS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-label={label}
          aria-pressed={view === id}
          title={label}
          onClick={() => onChange(id)}
          className={cn(
            // The hidden edge makes it 44px to tap.
            "relative grid h-7.5 w-10 cursor-pointer place-items-center rounded-md transition-colors before:absolute before:-inset-x-0.5 before:-inset-y-2",
            "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring",
            view === id
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <Icon aria-hidden className="size-4.5" />
        </button>
      ))}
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
