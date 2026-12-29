import "server-only";
import { apiFetch } from "@/lib/api";

export type ActivityCategory = "skills" | "raids" | "bosses" | "activities";
export type ActivityGain = { metric: string; gain: number };
type ActivityWindow = {
  active_accounts: number | null;
  observed_accounts: number;
  covered_accounts: number;
  activity: Record<ActivityCategory, (ActivityGain & { accounts: number })[]>;
  members: { rsn: string; gains: Record<ActivityCategory, ActivityGain[]> }[];
};

export type ActivityTrendPoint = {
  date: string;
  active_7: number | null;
  active_30: number | null;
};

type ClanActivity = {
  latest: {
    date: string;
    collected_at: string;
    roster_count: number;
    fresh_snapshots: number;
    windows: Record<"7" | "30", ActivityWindow>;
  } | null;
  history: ActivityTrendPoint[];
};

export async function getClanActivity(discordId: string): Promise<ClanActivity | null> {
  const secret = process.env.CLAN_ACTIVITY_API_KEY;
  if (!secret) return null;
  try {
    const response = await apiFetch("/clan/activity", {
      cache: "no-store",
      headers: { "X-Clan-Activity-Key": secret, "X-Staff-Discord-Id": discordId },
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}
