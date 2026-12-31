import { apiFetch } from "@/lib/api";
import { DROPS_PAGE_SIZE } from "@/lib/bingo";
import { opensAt } from "@/lib/events";
import { Drop } from "@/lib/types/drop";
import {
  BingoPlayer,
  Event,
  EventWithDetails,
  Platinum,
  TileProgressResponse,
  TileWithTasks,
} from "../types/v2";

export async function getEvents(): Promise<Event[]> {
  // Revalidates on its own too: event dates can move (e.g. a test start),
  // and nothing outside bingo actions invalidates this tag.
  const res = await apiFetch(`/v2/events`, {
    next: { tags: ["bingo-event"], revalidate: 60 },
  });
  const json = await res.json();
  return json.data;
}

export async function getActiveEvent(): Promise<EventWithDetails | undefined> {
  const res = await apiFetch(`/v2/events/active`, {
    next: { tags: ["bingo-event"] },
  });
  const json = res.json();
  return res.status === 200 ? json : undefined;
}

export async function getReleasedEvent(): Promise<Event | undefined> {
  const events = await getEvents();
  const now = new Date();
  return events.find(
    (e) => now >= new Date(e.release_date) && now < new Date(e.end_date),
  );
}

export async function getEvent(id: string): Promise<EventWithDetails> {
  const res = await apiFetch(`/v2/events/${id}`, {
    next: { tags: ["bingo-event"], revalidate: 60 },
  });
  const event: EventWithDetails = await res.json();
  // A copy cached during a test must not outlive it, or members would see its
  // points. Reading the event again is also what makes the backend end it.
  if (event.test_started_at && new Date() >= new Date(opensAt(event))) {
    const fresh = await apiFetch(`/v2/events/${id}`, { cache: "no-store" });
    return fresh.json();
  }
  return event;
}

/** Empty for bingos without platinums, and while the backend predates them. */
export async function getPlatinums(eventId: string): Promise<Platinum[]> {
  const res = await apiFetch(`/v2/events/${eventId}/platinums`, {
    cache: "no-store",
  });
  if (!res.ok) return [];
  return (await res.json()).data;
}

/** One page of the drops that counted for a team, newest first. */
export async function getBingoDrops(
  eventId: string,
  types: string,
  before: string | null,
  teamId: string | null,
): Promise<Drop[]> {
  const params = new URLSearchParams({
    type: types,
    limit: String(DROPS_PAGE_SIZE),
  });
  if (before) params.set("before", before);
  if (teamId) params.set("team_id", teamId);
  const res = await apiFetch(`/v2/events/${eventId}/drops?${params}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Drops responded ${res.status}`);
  return (await res.json()).data;
}

/** Every player with something that counted, most points first. */
export async function getBingoPlayers(eventId: string): Promise<BingoPlayer[]> {
  const res = await apiFetch(`/v2/events/${eventId}/bingo-players`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Bingo players responded ${res.status}`);
  return (await res.json()).data;
}

export async function getTile(tileId: string): Promise<TileWithTasks> {
  const res = await apiFetch(`/v2/tiles/${tileId}`, {
    next: { tags: [`tile-${tileId}`] },
  });
  return res.json();
}

export async function getTileProgress(
  tileId: string,
): Promise<TileProgressResponse> {
  // Not cached: the board beside it isn't, and the two have to agree.
  const res = await apiFetch(`/v2/tiles/${tileId}/progress`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Tile progress responded ${res.status}`);
  return res.json();
}
