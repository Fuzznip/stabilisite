// ===========================================
// BASE MODELS - Direct database representations
// ===========================================

export type EventType = "bingo" | "conquest" | "botw" | "clog" | "raids";

export type Event = {
  id: string;
  name: string;
  type: EventType;
  start_date: string; // ISO 8601 datetime
  end_date: string; // ISO 8601 datetime
  release_date: string; // ISO 8601 datetime
  thread_id: string | null;
  /** Set while admins are testing the event before it starts. */
  test_started_at?: string | null;
  test_thread_id?: string | null;
  created_at: string;
  updated_at: string;
};

/** Who a test's drops count for: the event's teams, or random temporary ones. */
export type TestPlayers = "existing" | "clan" | "admins";

export type Team = {
  id: string;
  event_id: string;
  name: string;
  color: string;
  image_url: string | null;
  points: number;
  created_at: string;
  updated_at: string;
  members: string[]; // Array of RuneScape usernames (bingo events)
  unique_tasks?: number; // Conquest: distinct territory challenges completed (from scoreboard endpoint)
};

// ===========================================
// CONQUEST EVENT TYPES
// ===========================================

export type ConquestRegion = {
  id: string;
  event_id: string;
  name: string;
  controlling_team_id: string | null;
  green_logged_teams: string[];
  image_url: string | null;
  offset_x: number | null;
  offset_y: number | null;
  points: number;
  created_at: string;
};

export type ConquestTerritory = {
  id: string;
  region_id: string;
  name: string;
  tier: string | null;
  challenge_id: string | null;
  controlling_team_id: string | null;
  display_order: number | null;
  offset_x: number | null;
  offset_y: number | null;
  polygon_points: unknown | null;
  points: number;
  created_at: string;
};

export type EventLogType =
  | "CHALLENGE_COMPLETED"
  | "TERRITORY_CONTROL"
  | "REGION_CONTROL";

export type EventLogEntityType = "challenge" | "territory" | "region" | null;

export type EventLogMeta = {
  previousTeamId?: string | null; // TERRITORY_CONTROL, REGION_CONTROL
  completionCount?: number; // CHALLENGE_COMPLETED
  challengeName?: string; // CHALLENGE_COMPLETED
  unique?: boolean; // CHALLENGE_COMPLETED: true = first ever completion by this team
  playerName?: string; // all log types
};

export type EventLog = {
  id: string;
  event_id: string;
  team_id: string;
  type: EventLogType;
  entity_type: EventLogEntityType;
  entity_id: string | null;
  meta: EventLogMeta;
  created_at: string;
};

export type TeamMember = {
  id: string;
  team_id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
};

export type Action = {
  id: string;
  player_id: string;
  type: string; // 'KC' | 'DROP' | 'QUEST' | 'ACHIEVEMENT' | 'DIARY' | 'SKILL'
  name: string;
  source: string | null;
  quantity: number;
  value: number | null;
  date: string; // ISO 8601 datetime
  created_at: string;
};

export type Trigger = {
  id: string;
  name: string;
  source: string | null;
  type: string; // 'DROP' | 'KC' | etc.
  img_path: string | null;
  wiki_id: number | null;
  created_at: string;
  updated_at: string;
};

export type Tile = {
  id: string;
  event_id: string;
  name: string;
  img_src: string | null;
  index: number; // 0-24 for 5x5 bingo board
  created_at: string;
  updated_at: string;
};

export type Task = {
  id: string;
  tile_id: string;
  name: string;
  require_all: boolean; // true = AND logic, false = OR logic
  created_at: string;
  updated_at: string;
};

export type Challenge = {
  id: string;
  task_id: string;
  parent_challenge_id: string | null;
  trigger_id: string | null; // null for parent challenges
  require_all: boolean;
  quantity: number | null; // null = repeatable challenge
  value: number;
  count_per_action: number | null;
  // If set, a single action only counts when its quantity >= this value
  // (sub-threshold submissions are ignored and never recorded as proofs).
  min_quantity_per_action: number | null;
  created_at: string;
  updated_at: string;
};

export type TileStatus = {
  id: string;
  team_id: string;
  tile_id: string;
  tasks_completed: number; // 0=none, 1=bronze, 2=silver, 3=gold
  created_at: string;
  updated_at: string;
};

export type TaskStatus = {
  id: string;
  team_id: string;
  task_id: string;
  completed: boolean;
  created_at: string;
  updated_at: string;
};

export type ChallengeProof = {
  id: string;
  challenge_status_id: string;
  action_id: string;
  img_path: string | null;
  created_at: string;
};

// ===========================================
// PLAYER TYPE - For action attribution
// ===========================================

export type Player = {
  id: string;
  runescape_name: string;
};

// ===========================================
// API RESPONSE TYPES - Includes relational data
// ===========================================

/**
 * Response from GET /v2/events/active and GET /v2/events/:id
 * Includes related teams and tiles
 */
// ===========================================
// BOSS OF THE WEEK EVENT TYPES
// ===========================================

export type BotwTrigger = {
  id: string;
  name: string;
  source: string | null;
  type: "KC" | "DROP";
  img_path: string | null;
  wiki_id: number | null;
};

/** A scoring challenge under a boss: its KC, or one of its drops. */
export type BotwChallenge = {
  id: string;
  parent_challenge_id: string | null;
  trigger_id: string;
  /** Points awarded each time the trigger fires. */
  value: number;
  quantity: number | null;
  count_per_action: number | null;
  trigger: BotwTrigger;
};

export type BotwBoss = {
  id: string;
  event_id: string;
  name: string;
  image_url: string | null;
  display_order: number | null;
  challenge_id: string | null;
  created_at: string;
  challenges: BotwChallenge[];
};

/** One drop a player has banked, with how many they've had. */
export type BotwLeaderboardDrop = {
  trigger_id: string;
  /** Owns this drop's proof screenshots. Absent on a backend predating it. */
  status_id?: string;
  name: string;
  img_path: string | null;
  quantity: number;
  points: number;
};

/** One screenshot banked against a challenge status. */
export type BotwProof = {
  id: string;
  img_path: string | null;
  created_at: string;
};

export type BotwLeaderboardBoss = {
  boss_id: string;
  boss_name: string;
  image_url: string | null;
  points: number;
  /** Kills recorded against this boss. */
  kills: number;
  drops: BotwLeaderboardDrop[];
};

export type BotwLeaderboardEntry = {
  rank: number;
  player_id: string;
  rsn: string;
  points: number;
  bosses: BotwLeaderboardBoss[];
};

export type EventWithDetails = Event & {
  teams: TeamWithMembers[];
  tiles: Tile[];
};

/**
 * Response from GET /v2/events
 */
export type EventsListResponse = {
  data: Event[];
  total: number;
  page: number;
  per_page: number;
};

/**
 * Tile with nested tasks, challenges, and trigger information
 */
export type TileWithTasks = Tile & {
  tasks: TaskWithChallenges[];
};

/**
 * Task with nested challenges
 */
export type TaskWithChallenges = Task & {
  challenges: ChallengeWithTrigger[];
};

/**
 * Challenge with trigger information
 */
export type ChallengeWithTrigger = Challenge & {
  trigger?: Trigger; // Optional - only present if challenge has a trigger_id
  children?: ChallengeWithTrigger[]; // For parent challenges
};

/**
 * Team with member information
 */
export type TeamWithMembers = Team & {
  members: TeamMember[];
};

/**
 * Tile status with medal level helper
 */
export type TileStatusWithMedal = TileStatus & {
  medal_level: MedalLevel;
};

export type EventProgress = {
  team: Team;
  tiles: TileStatusWithMedal[];
};

/**
 * Challenge status with proofs
 */
export type ChallengeStatusWithProofs = ChallengeStatus & {
  proofs: ChallengeStatusProof[];
};

/**
 * Complete bingo board state for a team
 */
export type BingoBoardState = {
  event: Event;
  team: Team;
  tiles: Array<{
    tile: Tile;
    status: TileStatus | null;
    tasks: Array<{
      task: Task;
      status: TaskStatus | null;
      challenges: Array<{
        challenge: Challenge;
        trigger?: Trigger;
        status: ChallengeStatus | null;
        children?: Array<{
          challenge: Challenge;
          trigger?: Trigger;
          status: ChallengeStatus | null;
        }>;
      }>;
    }>;
  }>;
};

// ===========================================
// TILE PROGRESS ENDPOINT TYPES
// ===========================================

// Action details included in proof (subset of full Action)
export type ProofAction = {
  id: string;
  name: string;
  source: string | null;
  type: string;
  quantity: number;
  value: number | null;
  date: string | null; // ISO 8601
  player?: Player; // Player who performed the action
};

// Proof attached to a challenge status - UPDATED with action details
export type ChallengeStatusProof = {
  id: string;
  img_path: string | null;
  created_at: string; // ISO 8601
  action?: ProofAction; // Action details with player info
};

// Challenge status (team progress on a challenge) - ENRICHED VERSION
export type ChallengeStatus = {
  challenge_id: string; // UUID
  task_id: string; // UUID - which task this belongs to
  parent_challenge_id: string | null; // UUID - for hierarchical challenges
  quantity: number; // Current progress
  required: number | null; // Required quantity to complete (null = repeatable)
  value: number;
  completed: boolean;
  require_all: boolean; // If true, this is an AND challenge with children
  trigger?: Trigger; // Full trigger details - only present if challenge has a trigger
  status_id?: string; // UUID - only present if ChallengeStatus exists in DB
  created_at?: string; // ISO 8601 - only present if ChallengeStatus exists
  updated_at?: string; // ISO 8601 - only present if ChallengeStatus exists
  proofs?: ChallengeStatusProof[]; // Proofs with action details - only present if status exists
};

// Task status for tile progress endpoint (simplified)
export type TaskStatusProgress = {
  task_id: string; // UUID
  completed: boolean;
  status_id?: string; // UUID - only present if TaskStatus exists in DB
};

// Team progress on a specific tile
export type TeamProgress = {
  id: string; // UUID
  event_id: string; // UUID
  name: string;
  image_url: string | null;
  points: number;
  created_at: string; // ISO 8601 datetime
  updated_at: string; // ISO 8601 datetime
  tile_status:
    | TileStatusWithMedal
    | {
        tasks_completed: 0;
        medal_level: "none";
      };
  task_statuses: TaskStatusProgress[];
  challenge_statuses: ChallengeStatus[];
};

// Main response type for GET /v2/tiles/<tile_id>/progress
export type TileProgressResponse = {
  tile: TileWithTasks;
  teams: TeamProgress[];
};

// ===========================================
// TEAM PROGRESS ENDPOINT TYPES
// ===========================================

export type TileProgress = Tile & {
  status: {
    id?: string;
    team_id?: string;
    tile_id?: string;
    tasks_completed: number;
    medal_level: MedalLevel;
    created_at?: string;
    updated_at?: string;
  };
  tasks: TaskProgress[];
};

export type TaskProgress = Task & {
  status: {
    id?: string;
    team_id?: string;
    task_id?: string;
    completed: boolean;
    created_at?: string;
    updated_at?: string;
  };
  challenges: ChallengeProgress[];
};

export type ChallengeProgress = Challenge & {
  trigger?: Trigger;
  status: {
    id?: string;
    team_id?: string;
    challenge_id?: string;
    quantity: number;
    completed: boolean;
    created_at?: string;
    updated_at?: string;
  };
};

// The return type of GET /v2/teams/<team_id>/progress
export type TeamProgressResponse = TileProgress[];

// ===========================================
// BINGO PLATINUM TYPES
// ===========================================

export type PlatinumChallenge = {
  id: string;
  quantity: number | null; // null = counts every time
  value: number;
  trigger?: Pick<Trigger, "name" | "source" | "type" | "img_path">;
  children: PlatinumChallenge[];
};

export type PlatinumTeamState = {
  unlocked: boolean;
  silver_tiles: number;
  awarded: boolean;
  awarded_at: string | null;
  progress: Record<string, { quantity: number; completed: boolean }>; // by challenge id
};

/** One entry from GET /v2/events/<id>/platinums */
export type Platinum = {
  id: string;
  kind: "row" | "column" | "board";
  line_index: number;
  name: string;
  points: number;
  tile_indices: number[];
  challenge: PlatinumChallenge;
  teams: Record<string, PlatinumTeamState>;
};

/** One entry from GET /v2/events/<id>/bingo-players */
export type BingoPlayer = {
  team_id: string;
  player: string;
  points: number; // their share of the team's finished tasks
  items: {
    name: string;
    type: string;
    quantity: number;
    counts_for: string[]; // tile and platinum names
    date: string; // the latest one
  }[];
};

// ===========================================
// CONQUEST TERRITORY PROGRESS TYPES
// ===========================================

export type TerritoryProgressEntry = {
  team_id: string;
  team_name: string;
  quantity: number; // current progress toward the challenge
  required: number | null; // quantity needed; null = repeatable
  completions: number; // total times completed
};

export type PlayerActionEntry = {
  name: string;
  source: string | null;
  img_path: string | null;
  quantity: number;
};

export type TeamPlayerBreakdown = {
  team_id: string;
  team_name: string;
  team_color: string | null;
  team_image_url: string | null;
  players: {
    player_name: string;
    actions: PlayerActionEntry[];
  }[];
};

export type TerritoryProofEntry = {
  id: string;
  img_path: string | null;
  created_at: string;
  team_id: string;
  action?: {
    id: string;
    name: string;
    source: string | null;
    type: string;
    quantity: number;
    value: number | null;
    date: string | null;
    player?: { id: string; runescape_name: string };
  };
};

/** One page a slot is drawn on. A shared drop has several. */
export type ClogSlotPlacement = {
  category: string;
  page: string;
  page_order: number;
  sequence: number;
};

export type ClogSlot = {
  id: string;
  event_id: string;
  item_id: number;
  name: string;
  category: string;
  /** The scoring home — what the activity feed and Discord notification print.
   *  For where the slot is *drawn*, use `placements`, which always includes it. */
  page: string;
  page_order: number;
  sequence: number;
  image_url: string | null;
  points: number;
  placements: ClogSlotPlacement[];
};

export type ClogStanding = {
  team_id: string;
  name: string;
  color: string | null;
  image_url: string | null;
  points: number;
  slots_completed: number;
  rank: number;
};

export type ClogPlayerDrop = {
  item_name: string;
  item_id: number;
  page: string;
  points: number;
  img_path: string | null;
  created_at: string | null;
};

/** One team's roster with what each player personally claimed.
 *  Players with nothing yet are present with an empty `drops`. */
export type ClogTeamPlayers = {
  team_id: string;
  team_name: string;
  team_color: string | null;
  team_image_url: string | null;
  players: {
    player_id: string;
    player_name: string;
    points: number;
    drops: ClogPlayerDrop[];
  }[];
};

/** One slot a team claimed, as the activity feed shows it. */
export type ClogActivityEntry = {
  id: string;
  status_id: string;
  item_id: number;
  item_name: string;
  page: string;
  points: number;
  player_name: string;
  team_id: string;
  team_name: string;
  team_color: string | null;
  img_path: string | null;
  created_at: string | null;
};

export type ClogProgress = {
  standings: ClogStanding[];
  completed: Record<string, Record<string, { status_id: string; points: number }>>;
};

// ===========================================
// UTILITY TYPES
// ===========================================

export type MedalLevel = "none" | "bronze" | "silver" | "gold";

export type ActionType =
  | "KC"
  | "DROP"
  | "QUEST"
  | "ACHIEVEMENT"
  | "DIARY"
  | "SKILL";

// ===========================================
// RAIDS EVENT (Raid Forever)
// ===========================================

export type RaidKey = "cox" | "tob" | "toa" | "tfa";

export type RaidPartyTier = "1-2" | "3-4" | "5+";

export type RaidMode = { id: string; mode: string; trigger: string; points: number };

export type RaidDropRule = {
  id: string;
  name: string;
  points: number;
  wiki_id: number | null;
  img_path: string | null;
};

export type RaidConfigRaid = {
  key: RaidKey;
  name: string;
  modes: RaidMode[];
  drops: RaidDropRule[];
};

export type RaidBountyClaim = {
  team_id: string;
  player_name: string;
  item_name: string;
  claimed_at: string;
};

export type RaidBountyWindow = {
  id: string;
  sequence: number;
  raid: RaidKey;
  starts_at: string;
  ends_at: string;
  claims: RaidBountyClaim[];
};

export type RaidsConfig = {
  raids: RaidConfigRaid[];
  party_bonus_tiers: { min_teammates: number; bonus: number }[];
  bounty: { points: number; min_teammates: number; window_hours: number };
  windows: RaidBountyWindow[];
};

export type RaidTeamRaidStats = {
  clears: number;
  kc_points: number;
  bonus_points: number;
  drops: number;
  drop_points: number;
  bounty_points: number;
  points: number;
  tiers: Record<RaidPartyTier, number>;
};

export type RaidsStanding = {
  team_id: string;
  name: string;
  color: string | null;
  image_url: string | null;
  roster_size: number;
  scale: number;
  raw_points: number;
  points: number;
  rank: number;
  totals: Omit<RaidTeamRaidStats, "tiers">;
  tiers: Record<RaidPartyTier, number>;
  raids: Record<RaidKey, RaidTeamRaidStats>;
};

export type RaidsStandings = {
  smallest_roster: number;
  standings: RaidsStanding[];
  /** drop rule id → team id → count */
  items: Record<string, Record<string, number>>;
};

export type RaidsPlayerDrop = {
  item_name: string;
  raid: RaidKey;
  points: number;
  bounty_points: number;
  img_path: string | null;
  created_at: string;
};

export type RaidsPlayer = {
  player_id: string;
  player_name: string;
  team_id: string;
  team_name: string;
  team_color: string | null;
  points: number;
  clears: number;
  avg_teammates: number | null;
  rank: number;
  raids: Record<RaidKey, { clears: number; points: number }>;
  drops: RaidsPlayerDrop[];
};

export type RaidsActivityEntry =
  | {
      kind: "clear";
      id: string;
      raid: RaidKey;
      mode: string;
      team_id: string;
      team_name: string | null;
      team_color: string | null;
      teammates: number;
      players: string[];
      points_each: number;
      bonus_each: number;
      created_at: string;
    }
  | {
      kind: "drop";
      id: string;
      raid: RaidKey;
      item_name: string;
      team_id: string;
      team_name: string | null;
      team_color: string | null;
      player_name: string | null;
      teammates: number;
      points: number;
      bounty_points: number;
      img_path: string | null;
      created_at: string;
    };

export type RaidsActivityPage = {
  items: RaidsActivityEntry[];
  page: number;
  per_page: number;
  total: number;
  pages: number;
  has_next: boolean;
  has_prev: boolean;
};
