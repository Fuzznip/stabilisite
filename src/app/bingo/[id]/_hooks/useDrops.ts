import { useEffect, useRef } from "react";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Drop } from "@/lib/types/drop";
import { DROPS_PAGE_SIZE } from "@/lib/bingo";

const POLL_MS = 15_000;
// Everything but XP, which arrives for the whole clan at once.
const LIVE_TYPES = ["DROP", "LOOT", "PET", "KC", "CHAT"];

async function fetchDrops(
  eventId: string,
  types: string[],
  { before, teamId }: { before?: string; teamId?: string } = {},
): Promise<Drop[]> {
  const params = new URLSearchParams({ type: types.join(",") });
  if (before) params.set("before", before);
  if (teamId) params.set("team", teamId);
  const res = await fetch(`/api/bingo/drops/${eventId}?${params}`);
  if (!res.ok) throw new Error("Failed to fetch drops");
  return res.json();
}

/** Calls onDrop, oldest first, for each drop that arrives while the page is open. */
export function useLiveDrops(eventId: string, onDrop: (drop: Drop) => void) {
  const queryClient = useQueryClient();
  const seen = useRef<Set<string> | null>(null);
  const { data } = useQuery({
    queryKey: ["live-drops", eventId],
    queryFn: () => fetchDrops(eventId, LIVE_TYPES),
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

/** The event's drops of the given types, for one team or all of them, a page at a time, newest first. */
export function useDropHistory(
  eventId: string,
  types: string[],
  teamId: string | undefined,
  enabled: boolean,
) {
  return useInfiniteQuery({
    queryKey: ["drop-history", eventId, types, teamId],
    queryFn: ({ pageParam }) =>
      fetchDrops(eventId, types, { before: pageParam, teamId }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length < DROPS_PAGE_SIZE ? undefined : lastPage.at(-1)?.id,
    enabled,
  });
}
