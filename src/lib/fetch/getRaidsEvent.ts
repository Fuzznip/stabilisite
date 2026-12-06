import { apiFetch } from "@/lib/api";
import type { Event, RaidsConfig, RaidsStandings } from "@/lib/types/v2";

const EMPTY_CONFIG: RaidsConfig = {
  raids: [],
  party_bonus_tiers: [],
  bounty: { points: 0, min_teammates: 0, window_hours: 6 },
  windows: [],
};

/** Rules and the bounty schedule only change when an admin edits them. */
export async function getRaidsConfig(eventId: string): Promise<RaidsConfig> {
  const response = await apiFetch(`/v2/events/${eventId}/raids/config`, {
    next: { revalidate: 300, tags: ["raids-config"] },
  });
  if (!response.ok) return EMPTY_CONFIG;
  return (await response.json()) as RaidsConfig;
}

export async function getRaidsStandings(eventId: string): Promise<RaidsStandings> {
  const response = await apiFetch(`/v2/events/${eventId}/raids/standings`, {
    cache: "no-store",
  });
  if (!response.ok) return { smallest_roster: 0, standings: [], items: {} };
  return (await response.json()) as RaidsStandings;
}

/** The event row itself, kept fresh: its dates can move (e.g. an early test
 *  start), and the shared getEvent cache never revalidates on its own. */
export async function getRaidsEvent(eventId: string): Promise<Event> {
  const response = await apiFetch(`/v2/events/${eventId}`, {
    next: { revalidate: 60 },
  });
  return (await response.json()) as Event;
}
