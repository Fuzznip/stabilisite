"use client";

import Image from "next/image";
import { CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Trophy, Award } from "lucide-react";
import {
  PlayerActions,
  TeamStats,
} from "@/components/event-leaderboard/TeamActivity";
import { TeamPlayerBreakdown, TeamWithMembers } from "@/lib/types/v2";
import { BackButton, SidePanel } from "./SidePanel";

type LeaderboardProps = {
  teams: TeamWithMembers[];
  selectedTeamId?: string;
  /** The selected team's headline numbers, once they're known. */
  stats?: { label: string; value: string }[];
  /** What the selected team's players have done, for those who did anything. */
  activePlayers: TeamPlayerBreakdown["players"];
  onTeamSelect: (teamId: string | undefined) => void;
};

// Medal styling for top 3 teams
const getRankBadge = (rank: number) => {
  if (rank === 1) {
    return {
      icon: Trophy,
      className:
        "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 border-yellow-500/30",
      label: "1st",
    };
  }
  if (rank === 2) {
    return {
      icon: Award,
      className:
        "bg-slate-400/20 text-slate-600 dark:text-slate-300 border-slate-400/30",
      label: "2nd",
    };
  }
  if (rank === 3) {
    return {
      icon: Award,
      className:
        "bg-amber-600/20 text-amber-700 dark:text-amber-500 border-amber-600/30",
      label: "3rd",
    };
  }
  return null;
};

export default function Leaderboard({
  teams,
  selectedTeamId,
  stats,
  activePlayers,
  onTeamSelect,
}: LeaderboardProps) {
  const selectedTeam = selectedTeamId
    ? teams.find((t) => t.id === selectedTeamId)
    : undefined;

  const selectedTeamRank = selectedTeam
    ? teams.findIndex((t) => t.id === selectedTeamId) + 1
    : 0;

  // Whoever has done something first, then the rest of the team.
  const byName = (a: { player_name: string }, b: { player_name: string }) =>
    a.player_name.localeCompare(b.player_name);
  const active = new Set(activePlayers.map((p) => p.player_name));
  const players = [
    ...[...activePlayers].sort(byName),
    ...(selectedTeam?.members ?? [])
      .filter((member) => !active.has(member))
      .map((member) => ({ player_name: member, actions: [] }))
      .sort(byName),
  ];

  return (
    <SidePanel
      title="Leaderboard"
      subtitle={selectedTeam ? "Team Details" : "Click a team to see members"}
    >
        {selectedTeam ? (
          // SELECTED TEAM VIEW
          <CardContent className="p-0 flex flex-col min-h-[466px] max-h-[80vh]">
            {/* Header with back button */}
            <div className="shrink-0 border-b p-4">
              <div className="mb-4">
                <BackButton onClick={() => onTeamSelect(undefined)}>
                  Back to leaderboard
                </BackButton>
              </div>

              {/* Team info header */}
              <div className="flex items-start gap-4">
                {selectedTeam.image_url && (
                  <div className="relative h-24 w-24 shrink-0 rounded-md overflow-hidden border-2 border-border">
                    <Image
                      src={selectedTeam.image_url}
                      alt={selectedTeam.name}
                      fill
                      sizes="96px"
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-2xl font-bold truncate">
                      {selectedTeam.name}
                    </h3>
                    {getRankBadge(selectedTeamRank) && (
                      <Badge
                        variant="outline"
                        className={cn(
                          "gap-1 font-semibold",
                          getRankBadge(selectedTeamRank)?.className,
                        )}
                      >
                        {(() => {
                          const badge = getRankBadge(selectedTeamRank);
                          const Icon = badge?.icon;
                          return Icon && <Icon className="h-3 w-3" />;
                        })()}
                        {getRankBadge(selectedTeamRank)?.label}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold tabular-nums">
                      {selectedTeam.points}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      points
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {stats && <TeamStats stats={stats} />}
            <div className="flex-1 overflow-y-auto" tabIndex={0}>
              <PlayerActions players={players} />
            </div>
          </CardContent>
        ) : (
          // TEAM LIST VIEW
          <CardContent className="p-0">
            {teams.length ? (
              <div className="divide-y divide-border max-h-[80vh] overflow-y-auto">
                {teams.map((team, index) => {
                  const rank = index + 1;
                  const rankBadge = getRankBadge(rank);

                  return (
                    <button
                      key={team.id}
                      onClick={() => onTeamSelect(team.id)}
                      className={cn(
                        "w-full flex items-center gap-2 p-4 text-left transition-all hover:bg-muted/50 active:bg-muted group",
                      )}
                    >
                      {/* Rank indicator */}
                      <div className="flex items-center justify-center shrink-0 w-8">
                        {rankBadge ? (
                          <Badge
                            variant="outline"
                            className={cn(
                              "size-8 p-0 justify-center font-bold border-2 text-lg",
                              rankBadge.className,
                            )}
                          >
                            {rank}
                          </Badge>
                        ) : (
                          <span className="text-lg font-bold text-muted-foreground tabular-nums">
                            {rank}
                          </span>
                        )}
                      </div>

                      {/* Team image */}
                      {team.image_url && (
                        <div className="relative h-20 w-20 shrink-0 rounded overflow-hidden border border-border group-hover:border-foreground/20 transition-colors">
                          <Image
                            src={team.image_url}
                            alt={team.name}
                            fill
                            sizes="80px"
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                      )}

                      {/* Team name */}
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-2xl lg:truncate group-hover:text-foreground transition-colors">
                          {team.name}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {team.members.length}{" "}
                          {team.members.length === 1 ? "member" : "members"}
                        </div>
                      </div>

                      {/* Points */}
                      <div className="text-right shrink-0">
                        <div className="text-xl font-bold tabular-nums">
                          {team.points}
                        </div>
                        <div className="text-sm text-muted-foreground">pts</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-24 px-4">
                <Trophy className="h-12 w-12 text-muted-foreground/40 mb-4" />
                <p className="text-lg text-muted-foreground">No teams yet</p>
                <p className="text-sm text-muted-foreground/60">
                  Teams will appear here when created
                </p>
              </div>
            )}
          </CardContent>
        )}
    </SidePanel>
  );
}
