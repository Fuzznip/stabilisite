"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { getAuthUser } from "@/lib/fetch/getAuthUser";

export type ClanActionResult =
  | { success: true; message: string }
  | { success: false; error: string };

/**
 * POSTs to a clan roster endpoint as staff. The backend has no auth of its
 * own, so the admin check here is the only gate.
 */
async function post(path: string, body?: unknown): Promise<{ ok: boolean; json: Record<string, unknown> }> {
  const viewer = await getAuthUser();
  if (!viewer?.isAdmin) return { ok: false, json: { error: "Not authorized" } };
  try {
    const res = await apiFetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, json: res.ok || json.error ? json : { error: `Request failed (${res.status})` } };
  } catch (err) {
    console.error(`[clan] POST ${path} failed:`, err);
    return { ok: false, json: { error: "Couldn't reach the server. Please try again." } };
  }
}

/** Makes a site user the owner of an in-game account. */
export async function linkAccount(rsn: string, discordId: string): Promise<ClanActionResult> {
  const { ok, json } = await post("/clan/roster/link", { rsn, discord_id: discordId });
  if (!ok) return { success: false, error: String(json.error) };
  revalidatePath("/clan");
  return { success: true, message: `${rsn} linked.` };
}

/** Clears an in-game account's owner. */
export async function unlinkAccount(rsn: string): Promise<ClanActionResult> {
  const { ok, json } = await post("/clan/roster/unlink", { rsn });
  if (!ok) return { success: false, error: String(json.error) };
  revalidatePath("/clan");
  return { success: true, message: `${rsn} unlinked.` };
}

/** Pulls the roster from Wise Old Man now, instead of waiting for the hourly check. */
export async function syncRoster(): Promise<ClanActionResult> {
  const { ok, json } = await post("/clan/roster/sync");
  if (!ok) return { success: false, error: String(json.error) };
  revalidatePath("/clan");
  switch (json.result) {
    case "synced": {
      const changes = Number(json.events ?? 0);
      return {
        success: true,
        message:
          changes === 0
            ? "No changes since the last check."
            : `${changes} ${changes === 1 ? "change" : "changes"} found.`,
      };
    }
    case "baseline":
      return { success: true, message: "Roster pulled for the first time." };
    case "busy":
      return { success: false, error: "A check is already running. Try again in a moment." };
    case "disabled":
      return {
        success: false,
        error: "The check is switched off: the server has no Wise Old Man group set.",
      };
    default:
      return { success: false, error: String(json.reason ?? "The check failed.") };
  }
}
