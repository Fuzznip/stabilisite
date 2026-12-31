import type {
  Platinum,
  PlatinumTeamState,
  TeamProgressResponse,
} from "@/lib/types/v2";

/** One team's pretend changes, on top of its real progress. */
export type Plan = {
  tiles: Record<number, number>; // tile index -> tasks done, 0 to 3
  platinums: Record<string, boolean>; // platinum id -> done
};

export const EMPTY_PLAN: Plan = { tiles: {}, platinums: {} };

// The backend's bingo scoring, which this has to match: event_handlers/bingo.
const TASK_POINTS = 3;
const LINE_POINTS = 15;
const SILVER = 2;

export const BOARD_SIZE = 5;
/** Every row and column. */
export const LINE_COUNT = BOARD_SIZE * 2;

/** Tasks done on each tile, by tile index. */
export function tileLevels(progress: TeamProgressResponse): number[] {
  const levels = Array<number>(BOARD_SIZE * BOARD_SIZE).fill(0);
  for (const tile of progress) levels[tile.index] = tile.status.tasks_completed;
  return levels;
}

/** The medal level of each row and column: that of its lowest tile. */
function lineLevels(levels: number[]): number[] {
  const range = Array.from({ length: BOARD_SIZE }, (_, i) => i);
  return range.flatMap((i) => [
    Math.min(...range.map((j) => levels[i * BOARD_SIZE + j] ?? 0)),
    Math.min(...range.map((j) => levels[j * BOARD_SIZE + i] ?? 0)),
  ]);
}

/** How many rows and columns are at a medal level or better. */
export function medalLines(levels: number[], medal: number): number {
  return lineLevels(levels).filter((level) => level >= medal).length;
}

/** Task and line points for a board. A line pays once for each medal level. */
export function boardPoints(levels: number[]): number {
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  return sum(levels) * TASK_POINTS + sum(lineLevels(levels)) * LINE_POINTS;
}

export function plannedLevels(levels: number[], plan: Plan): number[] {
  return levels.map((level, index) => plan.tiles[index] ?? level);
}

/** A platinum as it would stand for a team, given its planned board. */
export function plannedPlatinum(
  platinum: Platinum,
  teamId: string,
  levels: number[],
  plan: Plan,
): PlatinumTeamState {
  const state = platinum.teams[teamId];
  const silver = platinum.tile_indices.filter(
    (index) => (levels[index] ?? 0) >= SILVER,
  ).length;
  const unlocked = silver === platinum.tile_indices.length;
  return {
    awarded_at: state?.awarded_at ?? null,
    progress: state?.progress ?? {},
    silver_tiles: silver,
    unlocked,
    awarded:
      unlocked && (plan.platinums[platinum.id] ?? state?.awarded ?? false),
  };
}

/** How many points the plan adds to (or takes from) the team's real score. */
export function pointsChange(
  levels: number[],
  platinums: Platinum[],
  teamId: string,
  plan: Plan,
): number {
  const planned = plannedLevels(levels, plan);
  const platinumChange = platinums.reduce((sum, platinum) => {
    const was = platinum.teams[teamId]?.awarded ?? false;
    const would = plannedPlatinum(platinum, teamId, planned, plan).awarded;
    return sum + (Number(would) - Number(was)) * platinum.points;
  }, 0);
  return boardPoints(planned) - boardPoints(levels) + platinumChange;
}
