import "server-only";
import { apiFetch } from "@/lib/api";

export type ActivityCategory = "skills" | "raids" | "bosses" | "activities";
export type ActivityGain = { metric: string; gain: number };
export type MemberGains = Record<ActivityCategory, ActivityGain[]>;
export type ComparisonMode = "month" | "quarter" | "year" | "annual" | "ytd";
type ActivityWindow = {
  reconstructed_through?: string;
  active_members: number | null;
  observed_members: number;
  covered_members: number;
  activity: Record<ActivityCategory, (ActivityGain & { members: number })[]>;
  members: { member_id: string; rsn: string; gains: MemberGains }[];
};

export type ActivityTrendPoint = {
  date: string;
  active_7: number | null;
  active_30: number | null;
  estimated_7?: boolean;
  estimated_30?: boolean;
};

export type CalendarPeriod = {
  label: string;
  start: string;
  end: string;
  complete: boolean;
  linked_members: number;
  observed_members: number;
  active_members: number | null;
  retention: { retained: number; eligible: number } | null;
  unlinked_accounts: number | null;
  categories: Record<ActivityCategory, number | null>;
};

export type MemberStatus = "stayed" | "joined" | "returned" | "other" | "cooled_off" | "quiet" | "limited";
export type ActivityComparison = {
  source?: "daily" | "wom";
  current: CalendarPeriod;
  prior: CalendarPeriod;
  history_started: string | null;
  movement_available?: boolean;
  movement: Record<Exclude<MemberStatus, "quiet" | "limited">, number>;
  active_months: [number, number, number] | null;
  new_member_activation: { activated: number; eligible: number } | null;
  members: {
    member_id: string;
    rsn: string;
    status: MemberStatus;
    weeks: number | null;
    last_gain_at: string | null;
    gains: MemberGains;
  }[];
};

export type ActivityMonth = {
  month: string;
  end_exclusive: string;
  partial: boolean;
  active_members: number | null;
  comparable_accounts: number;
  eligible_accounts: number;
  ehp: number | null;
  ehb: number | null;
  total: number | null;
  average: number | null;
};

export type RankingPeriod = 30 | 60 | 90;
export type RankingMetric = "total" | "ehp" | "ehb";
type RankingValues = Record<RankingMetric, number>;
export type RankedMember = RankingValues & {
  name: string;
  gains: Pick<MemberGains, "skills" | "bosses" | "activities">;
  rank: RankingValues;
  previous: Record<RankingPeriod, RankingValues | null>;
};

export type MemberRankings = {
  through: string;
  windows: Record<RankingPeriod, {
    start: string;
    unlinked: number;
    top_ten_share: Record<RankingMetric, number | null>;
    rows: RankedMember[];
  }>;
};

type ClanActivity = {
  rankings?: MemberRankings | null;
  monthly?: ActivityMonth[];
  latest: {
    date: string;
    collected_at: string;
    roster_count: number;
    linked_members: number;
    unlinked_accounts: number;
    fresh_snapshots: number;
    windows: Record<"7" | "30", ActivityWindow>;
  } | null;
  history: ActivityTrendPoint[];
  comparison: ActivityComparison;
};

export async function getClanActivity(discordId: string, mode: ComparisonMode): Promise<ClanActivity | null> {
  const secret = process.env.CLAN_ACTIVITY_API_KEY;
  if (!secret) return null;
  try {
    const response = await apiFetch(`/clan/activity?compare=${mode}`, {
      cache: "no-store",
      headers: { "X-Clan-Activity-Key": secret, "X-Staff-Discord-Id": discordId },
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}
