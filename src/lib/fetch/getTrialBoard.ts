import { apiFetch } from "@/lib/api";
import type {
  TrialBoardOverview,
  TrialDetail,
  TrialSelf,
  TrialSettingsPage,
} from "@/lib/types/trials";

export type TrialBoardResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

async function read<T>(path: string): Promise<TrialBoardResult<T>> {
  try {
    const res = await apiFetch(path, { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: json.error ?? "The trial board is unavailable." };
    }
    return { ok: true, data: json as T };
  } catch (err) {
    console.error(`[trials] GET ${path} failed:`, err);
    return { ok: false, status: 503, error: "Couldn't reach the server. Please try again." };
  }
}

/**
 * A member's own standing with the trial board, or null when the feature is
 * off or unreachable. Callers treat null as "nothing to show".
 */
export async function getTrialSelf(discordId: string): Promise<TrialSelf | null> {
  const result = await read<TrialSelf>(`/trial-board/site/me?user_id=${encodeURIComponent(discordId)}`);
  return result.ok ? result.data : null;
}

/**
 * Whether to show this person the Trials tab: the Trial Board and staff. An
 * admin also gets it while the board has not been set up (the backend answers
 * 409 then), because the tab is their way to its settings.
 */
export async function showTrialsTab(discordId: string, isAdmin: boolean): Promise<boolean> {
  const result = await read<TrialSelf>(`/trial-board/site/me?user_id=${encodeURIComponent(discordId)}`);
  if (result.ok) return result.data.is_staff || result.data.is_volunteer;
  return isAdmin && result.status === 409;
}

/** Staff's settings for the trial board, with the server's channels and roles to pick from. */
export function getTrialSettings(discordId: string) {
  return read<TrialSettingsPage>(`/trial-board/site/settings?user_id=${encodeURIComponent(discordId)}`);
}

/** The trials page, for trial board members and staff. */
export function getTrialBoard(discordId: string) {
  return read<TrialBoardOverview>(`/trial-board/site/overview?user_id=${encodeURIComponent(discordId)}`);
}

/** One trial; the backend refuses it unless this user is staff, a board member or a participant. */
export function getTrial(discordId: string, id: number) {
  return read<TrialDetail>(`/trial-board/site/trials/${id}?user_id=${encodeURIComponent(discordId)}`);
}
