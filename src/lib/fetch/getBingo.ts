import { apiFetch } from "@/lib/api";
import { DROPS_PAGE_SIZE } from "@/lib/bingo";
import { opensAt } from "@/lib/events";
import { Drop, TeamDropsPage } from "@/lib/types/drop";
import {
  Event,
  EventWithDetails,
  Platinum,
  TeamPlayerBreakdown,
  Tile,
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

/** One page of the drops that counted for any team, newest first. */
export async function getBingoDrops(
  eventId: string,
  types: string,
  before: string | null,
  limit = DROPS_PAGE_SIZE,
): Promise<Drop[]> {
  const params = new URLSearchParams({
    type: types,
    limit: String(limit),
  });
  if (before) params.set("before", before);
  const res = await apiFetch(`/v2/events/${eventId}/drops?${params}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Drops responded ${res.status}`);
  return (await res.json()).data;
}

/** The most the backend returns at once. */
const DROPS_READ_SIZE = 50;
/** Keeps one request short when a team has few drops. */
const MAX_READS = 6;

/**
 * One page of a single team's drops. The backend's feed is for all the teams,
 * so this reads through it, and may stop before filling the page.
 */
export async function getTeamDrops(
  eventId: string,
  teamId: string,
  types: string,
  before: string | null,
): Promise<TeamDropsPage> {
  const drops: Drop[] = [];
  let cursor = before;
  for (let read = 0; read < MAX_READS; read++) {
    const batch = await getBingoDrops(eventId, types, cursor, DROPS_READ_SIZE);
    for (const drop of batch) {
      if (drop.team_id !== teamId) continue;
      // One more than fits, so there is a next page and it starts here.
      if (drops.length === DROPS_PAGE_SIZE) {
        return { drops, next: drops[drops.length - 1].id };
      }
      drops.push(drop);
    }
    if (batch.length < DROPS_READ_SIZE) return { drops, next: null };
    cursor = batch[batch.length - 1].id;
  }
  return { drops, next: cursor };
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

/** What each player has done towards the board's tiles, by team. The backend
 *  only has this per tile, so it's added up from all of them. */
export async function getBingoPlayerActions(
  tiles: Tile[],
): Promise<Pick<TeamPlayerBreakdown, "team_id" | "players">[]> {
  const progress: TileProgressResponse[] = [];
  // A few at a time, to go easy on the backend.
  for (let i = 0; i < tiles.length; i += 5) {
    const batch = tiles.slice(i, i + 5).map((tile) => getTileProgress(tile.id));
    progress.push(...(await Promise.all(batch)));
  }

  const teams = new Map<
    string,
    Map<string, Map<string, TeamPlayerBreakdown["players"][0]["actions"][0]>>
  >();
  const seen = new Set<string>();
  for (const team of progress.flatMap((tile) => tile.teams)) {
    const players = teams.get(team.id) ?? new Map();
    teams.set(team.id, players);
    for (const { proofs, trigger } of team.challenge_statuses) {
      for (const { action } of proofs ?? []) {
        // One drop can count towards several tasks, but was only one drop.
        if (!action?.player || seen.has(action.id)) continue;
        seen.add(action.id);
        const name = action.player.runescape_name;
        const actions = players.get(name) ?? new Map();
        players.set(name, actions);
        const key = `${action.type}-${action.name.toLowerCase()}`;
        const entry = actions.get(key) ?? {
          name: action.name,
          source: null,
          type: action.type,
          img_path: trigger?.img_path ?? null,
          quantity: 0,
        };
        entry.quantity += action.quantity;
        actions.set(key, entry);
      }
    }
  }
  return [...teams].map(([team_id, players]) => ({
    team_id,
    players: [...players].map(([player_name, actions]) => ({
      player_name,
      actions: [...actions.values()].sort((a, b) => b.quantity - a.quantity),
    })),
  }));
}
