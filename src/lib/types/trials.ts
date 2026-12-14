/** Shapes returned by the backend's /trial-board/site endpoints. Times are UTC seconds. */

export type TrialStatus =
  | "availability"
  | "open"
  | "proposed"
  | "booked"
  | "review"
  | "closed"
  | "cancelled";

export type TimeWindow = [start: number, end: number];

export type Trial = {
  id: number;
  /** Discord IDs. */
  applicant: string;
  owner: string | null;
  status: TrialStatus;
  windows: TimeWindow[];
  zone: string;
  /** Session length in seconds. */
  duration: number;
  start: number | null;
  end: number | null;
  created: number;
  deadline: number;
  /** Changes whenever the trial does; sent back so stale pages are rejected. */
  revision: number;
  outcome: "accepted" | "declined" | "withdrawn" | null;
  proposal_expires: number | null;
  /** Queue only: the signed-in board member has a matching slot. */
  can_pick?: boolean;
};

export type BoardMember = {
  user: string;
  active: boolean;
  capacity: number;
  board: "normal" | "efficient";
  zone: string;
  windows: TimeWindow[];
  /** Trials they currently hold. */
  load: number;
};

export type People = Record<string, { name: string; rank: string }>;

export type TrialBoardOverview = {
  paused: boolean;
  is_staff: boolean;
  is_volunteer: boolean;
  volunteer: BoardMember | null;
  my_trials: Trial[];
  queue: Trial[];
  staff: {
    volunteers: BoardMember[];
    closed: Trial[];
    issues: { id: number; trial: number; kind: string; status: string }[];
    queued_messages: number;
  } | null;
  people: People;
  now: number;
  trial_days: number;
};

export type TrialFeedback = {
  author: string;
  recommendation: "recommend" | "more_time" | "concern";
  notes: string;
  created: number;
};

export type TrialDetail = {
  trial: Trial;
  slots: TimeWindow[];
  feedback: TrialFeedback[];
  people: People;
  paused: boolean;
  now: number;
  viewer: {
    is_staff: boolean;
    is_volunteer: boolean;
    is_applicant: boolean;
    is_owner: boolean;
  };
};

export type TrialAction =
  | "availability"
  | "away"
  | "applicant_availability"
  | "propose"
  | "confirm"
  | "reopen"
  | "feedback"
  | "log"
  | "close"
  | "pause"
  | "resume"
  | "capacity";
