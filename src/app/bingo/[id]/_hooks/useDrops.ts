import { useEffect, useRef } from "react";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Drop, TeamDropsPage } from "@/lib/types/drop";
import { DROPS_PAGE_SIZE } from "@/lib/bingo";

const POLL_MS = 15_000;
// Everything but XP, which arrives for the whole clan at once.
const LIVE_TYPES = ["DROP", "LOOT", "PET", "KC", "CHAT"];

async function fetchFeed<T>(
  eventId: string,
  types: string[],
  extra: Record<string, string> = {},
): Promise<T> {
  const params = new URLSearchParams({ type: types.join(","), ...extra });
  const res = await fetch(`/api/bingo/drops/${eventId}?${params}`);
  if (!res.ok) throw new Error("Failed to fetch drops");
  return res.json();
}

/** A page of every team's drops, or of one team's. */
async function fetchHistory(
  eventId: string,
  types: string[],
  teamId: string | undefined,
  before: string | undefined,
): Promise<TeamDropsPage> {
  if (!teamId) {
    const drops = await fetchFeed<Drop[]>(
      eventId,
      types,
      before ? { before } : {},
    );
    const isLast = drops.length < DROPS_PAGE_SIZE;
    return { drops, next: isLast ? null : drops[drops.length - 1].id };
  }
  // One answer may only get partway to the team's next drop.
  let next = before;
  for (;;) {
    const page = await fetchFeed<TeamDropsPage>(eventId, types, {
      team_id: teamId,
      ...(next ? { before: next } : {}),
    });
    if (page.drops.length > 0 || !page.next) return page;
    next = page.next;
  }
}

/** Calls onDrop, oldest first, for each drop that arrives while the page is open. */
export function useLiveDrops(eventId: string, onDrop: (drop: Drop) => void) {
  const queryClient = useQueryClient();
  const seen = useRef<Set<string> | null>(null);
  const { data } = useQuery({
    queryKey: ["live-drops", eventId],
    queryFn: () => fetchFeed<Drop[]>(eventId, LIVE_TYPES),
    refetchInterval: POLL_MS,
  });

  useEffect(() => {
    if (!data) return;
    if (!seen.current) {
      seen.current = new Set(data.map((drop) => drop.id));
      return;
    }
    const known = seen.current;
    const fresh = data.filter((drop) => !known.has(drop.id));
    if (fresh.length === 0) return;
    fresh.forEach((drop) => known.add(drop.id));
    fresh.reverse().forEach(onDrop);
    queryClient.invalidateQueries({ queryKey: ["drop-history", eventId] });
  }, [data, eventId, onDrop, queryClient]);
}

/** The event's drops of the given types, for every team or just one, a page at
 *  a time, newest first. */
export function useDropHistory(
  eventId: string,
  types: string[],
  teamId: string | undefined,
  enabled: boolean,
) {
  return useInfiniteQuery({
    queryKey: ["drop-history", eventId, types, teamId],
    queryFn: ({ pageParam }) => fetchHistory(eventId, types, teamId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.next ?? undefined,
    enabled,
  });
}
