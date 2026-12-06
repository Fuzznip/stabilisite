"use client";

import { useQuery } from "@tanstack/react-query";
import type {
  RaidBountyWindow,
  RaidKey,
  RaidPartyTier,
  RaidsPlayer,
  RaidsStandings,
} from "@/lib/types/v2";

/** How often the board, roster, bounty and feed re-poll. */
export const RAIDS_REFETCH_MS = 30_000;

export const RAID_ORDER: RaidKey[] = ["cox", "tob", "toa", "tfa"];

export const RAID_SHORT: Record<RaidKey, string> = {
  cox: "CoX",
  tob: "ToB",
  toa: "ToA",
  tfa: "TFA",
};

export const RAID_NAME: Record<RaidKey, string> = {
  cox: "Chambers of Xeric",
  tob: "Theatre of Blood",
  toa: "Tombs of Amascut",
  tfa: "The Fractured Archive",
};

export const TIERS: { key: RaidPartyTier; label: string }[] = [
  { key: "1-2", label: "1–2" },
  { key: "3-4", label: "3–4" },
  { key: "5+", label: "5+" },
];

/** Stacked-bar segment colours: KC, party bonus, drops, bounty. */
export const SEGMENT = {
  kc: "hsl(var(--event-bingo))",
  bonus: "hsl(var(--event-clog))",
  drops: "hsl(var(--event-botw))",
  bounty: "hsl(var(--event-conquest))",
} as const;

/**
 * Drop rules carry no item id, so icons come from the wiki by name — the same
 * file names the wiki uses for its own infoboxes ("Twisted_bow.png").
 */
export function raidItemImage(name: string): string {
  const file = name.replace(/ /g, "_");
  return `https://oldschool.runescape.wiki/images/${encodeURIComponent(file)}.png`;
}

async function getJson<T>(url: string, fallback: T): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) return fallback;
  return (await res.json()) as T;
}

export function useRaidsStandings(eventId: string, initialData: RaidsStandings) {
  return useQuery({
    queryKey: ["raids-standings", eventId],
    queryFn: () =>
      getJson<RaidsStandings>(`/api/raids/${eventId}/standings`, initialData),
    initialData,
    refetchInterval: RAIDS_REFETCH_MS,
  });
}

export function useRaidsPlayers(eventId: string) {
  return useQuery({
    queryKey: ["raids-players", eventId],
    queryFn: async () =>
      (
        await getJson<{ data: RaidsPlayer[] }>(`/api/raids/${eventId}/players`, {
          data: [],
        })
      ).data,
    staleTime: 10_000,
    refetchInterval: RAIDS_REFETCH_MS,
  });
}

export type RaidsBounties = {
  current_window_id: string | null;
  windows: RaidBountyWindow[];
};

export function useRaidsBounties(eventId: string, initialWindows: RaidBountyWindow[]) {
  return useQuery({
    queryKey: ["raids-bounties", eventId],
    queryFn: () =>
      getJson<RaidsBounties>(`/api/raids/${eventId}/bounties`, {
        current_window_id: null,
        windows: initialWindows,
      }),
    initialData: { current_window_id: null, windows: initialWindows },
    refetchInterval: RAIDS_REFETCH_MS,
  });
}
