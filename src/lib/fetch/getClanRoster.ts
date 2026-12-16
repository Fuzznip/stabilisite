import { apiFetch } from "@/lib/api";
import type { ClanAccount, ClanDashboard, ClanRosterEvent, ClanSummary } from "@/lib/types/clan";

async function read<T>(path: string): Promise<T> {
  const res = await apiFetch(path, { cache: "no-store" });
  if (!res.ok) throw new Error(`GET ${path} answered ${res.status}`);
  return (await res.json()).data as T;
}

/** Everything the clan roster page shows, or null when the backend can't be read. */
export async function getClanDashboard(): Promise<ClanDashboard | null> {
  try {
    const [accounts, events, summary] = await Promise.all([
      read<ClanAccount[]>("/clan/roster"),
      read<ClanRosterEvent[]>("/clan/roster/events?limit=100"),
      read<ClanSummary>("/clan/roster/summary"),
    ]);
    return { accounts, events, summary };
  } catch (err) {
    console.error("[clan] reading the roster failed:", err);
    return null;
  }
}
