import type { MedalLevel } from "@/lib/types/v2";

export const DROPS_PAGE_SIZE = 10;

/** The kinds of action that are an item dropping, not KC, XP or chat. */
export const DROP_TYPES = ["DROP", "LOOT", "PET"];

export const MEDALS: MedalLevel[] = ["none", "bronze", "silver", "gold"];

/** Art drawn for the new board, with the tile frames painted in. Newest first;
 *  a bingo uses the latest one from before it starts. Older bingos have none
 *  and keep the plain grid. */
const BOARD_ART = [{ from: "2027-01-01", src: "/bingo_bg_winter.webp" }];

export function boardArt(startDate: string): string | null {
  return (
    BOARD_ART.find(({ from }) => new Date(startDate) >= new Date(from))?.src ??
    null
  );
}
