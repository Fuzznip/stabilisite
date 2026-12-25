/** Shapes returned by the backend's /trial-board/site endpoints. Times are UTC seconds. */

export type Trial = {
  id: number;
  /** Discord ID of the trialist. */
  applicant: string;
  status: "open" | "closed" | "cancelled";
  created: number;
  deadline: number;
  revision: number;
  outcome: "accepted" | "declined" | "withdrawn" | null;
  /** Last time a person wrote in the trial's Discord channel, if ever. */
  last_activity: number | null;
  /** False when the trialist has no private channel and is messaged directly. */
  has_channel: boolean;
  /** Discord IDs of board members who said they will help. */
  volunteers: string[];
  /** Discord IDs of board members who have vouched. Always empty for the trialist, who is never told. */
  vouches: string[];
  /** Why staff failed the trial, as the trialist was told. */
  reason?: string | null;
  /** When staff gave the verdict. */
  closed_at?: number | null;
  /** When the Discord channel will be saved and deleted; null until that is known and once it is under way. */
  archive_at?: number | null;
  /** Approved, and waiting for the trial period to end before they become a Quester. */
  promotion_pending?: boolean;
  /** Staff can still take the verdict back: approved but not yet promoted, or withdrawn. */
  undoable?: boolean;
};

export type People = Record<string, { name: string; rank: string }>;

export type TrialIssue = {
  /** Delivery number. */
  id: number;
  trial: number;
  /** card, welcome, assigned, left, vouch, staff, nudge, extended, verdict, promoted or archive. */
  kind: string;
  /** failed: it did not send. uncertain: the bot cannot tell whether it sent. */
  status: "failed" | "uncertain";
  /** Discord ID of the trialist. */
  applicant?: string;
};

export type TrialBoardOverview = {
  paused: boolean;
  is_staff: boolean;
  is_volunteer: boolean;
  /** The signed-in user's Discord ID. */
  me: string;
  queue: Trial[];
  staff: {
    /** Everyone holding the Trial Board role in Discord. */
    members: string[];
    closed: Trial[];
    /** Discord messages that did not send and are waiting on staff. */
    issues: TrialIssue[];
    /** Why the bot is holding all trial messages, as it last reported; null when it is not. */
    bot_problem?: string | null;
    queued_messages: number;
  } | null;
  people: People;
  now: number;
  /** Trial length and the reminder thresholds, in days. */
  days: { trial: number; quiet: number; vouch: number; closing: number; unclaimed: number };
};

/** One member's own standing: shown on their profile, and decides who sees the Trials tab. */
export type TrialSelf = {
  is_staff: boolean;
  is_volunteer: boolean;
  /** Their own open trial, if they are on one. */
  trial: Trial | null;
  /** Names of that trial's volunteers. */
  people: People;
  now: number;
  trial_days: number;
};

export type Recommendation = "recommend" | "more_time" | "concern";

export type Vouch = {
  author: string;
  recommendation: Recommendation;
  notes: string;
  created: number;
};

export type TrialDetail = {
  trial: Trial;
  /** Every vouch, for staff and the board; empty for the trialist. */
  vouches: Vouch[];
  people: People;
  paused: boolean;
  now: number;
  me: string;
  viewer: { is_staff: boolean; is_volunteer: boolean; is_applicant: boolean };
};

export type TrialAction =
  | "join"
  | "leave"
  | "vouch"
  | "edit_vouch"
  | "extend"
  | "close"
  | "undo"
  | "pause"
  | "resume"
  | "recover";

/** What staff choose on the settings page. Discord IDs are strings; they do not fit in a number. */
export type TrialSettings = {
  /** Private channel for trial cards and Trial Board pings. */
  queue_channel_id: string;
  /** Private channel for vouches and trials needing a staff decision. */
  staff_channel_id: string;
  staff_role_ids: string[];
  /** Roles whose holders are on the Trial Board. */
  volunteer_role_ids: string[];
  trial_days: number;
  quiet_days: number;
  vouch_days: number;
  closing_days: number;
  unclaimed_days: number;
};

export type DiscordChannel = { id: string; name: string; category: string | null };
export type DiscordRole = { id: string; name: string };

export type TrialSettingsPage = {
  /** False until settings have been saved once. */
  configured: boolean;
  settings: TrialSettings;
  /** Text channels and roles to choose from; null when the bot could not be asked. */
  channels: DiscordChannel[] | null;
  roles: DiscordRole[] | null;
};
