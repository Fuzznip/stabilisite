"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ChartLine, ScrollText, Users } from "lucide-react";
import {
  EventLeaderboard,
  type LeaderboardTeam,
} from "@/components/event-leaderboard/EventLeaderboard";
import { Button } from "@/components/ui/button";
import type {
  RaidConfigRaid,
  RaidKey,
  RaidsConfig,
  RaidsStandings,
} from "@/lib/types/v2";
import { FeaturedBounty } from "./FeaturedBounty";
import { PointsBar, PointsLegend } from "./PointsBar";
import { RaidPanel } from "./RaidPanel";
import { RaidsActivity } from "./RaidsActivity";
import { RaidsTeamDetail } from "./RaidsTeamDetail";
import { RULES_IMAGES, RulesDialog } from "./RulesDialog";
import { TopPlayersDialog } from "./TopPlayersDialog";
import { RAID_ORDER, useRaidsBounties, useRaidsStandings } from "./raids";

// recharts is heavy and only needed once someone opens the graph.
const PointsOverTimeDialog = dynamic(
  () => import("./PointsOverTimeDialog").then((m) => m.PointsOverTimeDialog),
  { ssr: false },
);

// One client per page module, as every other event page does.
const queryClient = new QueryClient();

export function RaidsBoard(props: {
  eventId: string;
  config: RaidsConfig;
  standings: RaidsStandings;
}): React.ReactElement {
  return (
    <QueryClientProvider client={queryClient}>
      <RaidsBoardInner {...props} />
    </QueryClientProvider>
  );
}

function RaidsBoardInner({
  eventId,
  config,
  standings: initialStandings,
}: {
  eventId: string;
  config: RaidsConfig;
  standings: RaidsStandings;
}): React.ReactElement {
  const { data: standings } = useRaidsStandings(eventId, initialStandings);
  const { data: bounties } = useRaidsBounties(eventId, config.windows);

  // Same split as the clog board: picking a team opens its detail pane and
  // highlights its row in the raid table; closing the pane clears both.
  const [teamId, setTeamId] = useState<string | null>(null);
  const [raid, setRaid] = useState<RaidKey>("cox");
  const [playersOpen, setPlayersOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [graphOpen, setGraphOpen] = useState(false);
  // Mount the graph on first open, then keep it so it can animate closed.
  const [graphMounted, setGraphMounted] = useState(false);
  if (graphOpen && !graphMounted) setGraphMounted(true);

  const teams: LeaderboardTeam[] = useMemo(
    () =>
      standings.standings.map((team) => ({
        id: team.team_id,
        name: team.name,
        points: team.points,
        color: team.color,
        imageUrl: team.image_url,
        imageFit: "contain" as const,
        subtitle: (
          <span className="mt-1 block">
            <PointsBar totals={team.totals} />
          </span>
        ),
      })),
    [standings.standings],
  );

  const logos = Object.fromEntries(standings.standings.map((t) => [t.team_id, t.image_url]));
  const selected = standings.standings.find((t) => t.team_id === teamId) ?? null;
  const raids = RAID_ORDER.map(
    (key) => config.raids.find((r) => r.key === key) ?? null,
  ).filter((r): r is RaidConfigRaid => r !== null);
  const current = raids.find((r) => r.key === raid) ?? raids[0];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <FeaturedBounty
          className="min-w-0 flex-1"
          windows={bounties.windows}
          teams={standings.standings}
          bountyPoints={config.bounty.points}
          minTeammates={config.bounty.min_teammates}
        />
        <Button variant="outline" onClick={() => setPlayersOpen(true)}>
          <Users className="size-4" />
          Top players
        </Button>
        {RULES_IMAGES[eventId] ? (
          <Button variant="outline" onClick={() => setRulesOpen(true)}>
            <ScrollText className="size-4" />
            Rules
          </Button>
        ) : null}
      </div>

      {/* On desktop the scoreboard takes the main panel's height and scrolls
          inside it: it's absolutely placed, so only the panel sets the row. */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
        <div className="relative w-full shrink-0 lg:w-[24rem]">
          <EventLeaderboard
            className="lg:absolute lg:inset-0"
            teams={teams}
            selectedTeamId={teamId}
            onSelectTeam={setTeamId}
            bodyHeight="h-[34rem] lg:h-auto lg:min-h-0 lg:flex-1"
            hint="Click a team for details"
            headerAction={
              <Button
                variant="outline"
                size="sm"
                onClick={() => setGraphOpen(true)}
                aria-label="Points over time"
              >
                <ChartLine className="size-4" />
                Graph
              </Button>
            }
            footer={<PointsLegend />}
            renderDetail={() =>
              selected ? (
                <RaidsTeamDetail eventId={eventId} team={selected} />
              ) : null
            }
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {current ? (
            <RaidPanel
              raids={raids}
              raid={current}
              onRaidChange={setRaid}
              standings={standings}
              highlightTeamId={teamId}
            />
          ) : (
            <p className="text-muted-foreground">
              This event has no raids set up yet.
            </p>
          )}
        </div>
      </div>

      {/* Keyed on the team so switching remounts the feed back to page 1. */}
      <RaidsActivity
        key={teamId ?? "all"}
        eventId={eventId}
        teamId={teamId}
        teamName={selected?.name}
        logos={logos}
      />

      <TopPlayersDialog
        eventId={eventId}
        open={playersOpen}
        onOpenChange={setPlayersOpen}
        logos={logos}
      />

      <RulesDialog eventId={eventId} open={rulesOpen} onOpenChange={setRulesOpen} />

      {graphMounted && (
        <PointsOverTimeDialog
          eventId={eventId}
          open={graphOpen}
          onOpenChange={setGraphOpen}
          teams={standings.standings}
          startsAt={config.windows[0]?.starts_at ?? null}
        />
      )}
    </div>
  );
}
