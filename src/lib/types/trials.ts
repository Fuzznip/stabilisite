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
  /** Discord IDs of board members who have vouched; notes are for staff and their author. */
  vouches: string[];
};

export type People = Record<string, { name: string; rank: string }>;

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
    issues: { id: number; trial: number; kind: string; status: string }[];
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
  /** Every vouch for staff; a board member gets only their own; empty for anyone else. */
  vouches: Vouch[];
  people: People;
  paused: boolean;
  now: number;
  me: string;
  viewer: { is_staff: boolean; is_volunteer: boolean; is_applicant: boolean };
};

export type TrialAction = "join" | "leave" | "vouch" | "close" | "pause" | "resume";
