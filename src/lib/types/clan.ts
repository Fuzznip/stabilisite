/** The site user an in-game account belongs to. */
export type ClanOwner = { discord_id: string; runescape_name: string };

/** One account on the in-game clan roster, as mirrored from Wise Old Man. */
export type ClanAccount = {
  id: string;
  rsn: string;
  /** In-game rank, e.g. "miner" or "deputy_owner". */
  role: string;
  /** Holds the Miner rank, which marks an alt. */
  is_alt: boolean;
  in_clan: boolean;
  owner: ClanOwner | null;
};

export type ClanRosterEventType =
  | "joined"
  | "left"
  | "name_changed"
  | "became_alt"
  | "no_longer_alt";

export type ClanRosterEvent = {
  id: string;
  type: ClanRosterEventType;
  /** The account's name after the event. */
  rsn: string;
  old_rsn: string | null;
  is_alt: boolean;
  /** Why a name change couldn't be carried over to the site account, if it couldn't. */
  note: string | null;
  created_at: string;
  /** The account's owner when it happened. */
  owner: ClanOwner | null;
};

export type ClanSummary = {
  accounts: number;
  mains: number;
  alts: number;
  unlinked_mains: string[];
  unlinked_alts: string[];
  /** Members on the site with no main in the clan in game. */
  members_not_in_clan: ClanOwner[];
};

export type ClanDashboard = {
  accounts: ClanAccount[];
  events: ClanRosterEvent[];
  summary: ClanSummary;
};
