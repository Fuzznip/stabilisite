/** A drop that counted for a team, as the backend's bingo drop feed returns it. */
export type Drop = {
  id: string;
  date: string;
  player: string;
  team_id: string;
  name: string;
  source: string | null;
  quantity: number;
  type: string;
  img_path: string | null;
};

export type TeamDropsPage = {
  drops: Drop[];
  /** What to pass as `before` for more, or null at the end. */
  next: string | null;
};
