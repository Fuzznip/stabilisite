"use server";

import { apiFetch } from "@/lib/api";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import type { TrialAction, TrialSettings } from "@/lib/types/trials";
import { revalidatePath } from "next/cache";

export type TrialActionResult = { success: true } | { success: false; error: string };

/**
 * Runs one trial-board action as the signed-in user. The identity comes from
 * the session here, never from the browser; the backend then decides whether
 * that person (staff, board member or participant) may do it.
 */
export async function trialAction(
  action: TrialAction,
  data: Record<string, unknown> = {},
): Promise<TrialActionResult> {
  const user = await getAuthUser();
  if (!user?.discordId) return { success: false, error: "Sign in first." };
  try {
    const res = await apiFetch("/trial-board/site/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.discordId, action, data }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: json.error ?? `Request failed (${res.status})` };
    }
    revalidatePath("/trials", "layout");
    return { success: true };
  } catch (err) {
    console.error(`[trials] ${action} failed:`, err);
    return { success: false, error: "Couldn't reach the server. Please try again." };
  }
}

/** Saves the trial board settings as the signed-in user; the backend allows staff only. */
export async function saveTrialSettings(settings: TrialSettings): Promise<TrialActionResult> {
  const user = await getAuthUser();
  if (!user?.discordId) return { success: false, error: "Sign in first." };
  try {
    const res = await apiFetch("/trial-board/site/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.discordId, settings }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: json.error ?? `Request failed (${res.status})` };
    }
    revalidatePath("/trials", "layout");
    return { success: true };
  } catch (err) {
    console.error("[trials] saving settings failed:", err);
    return { success: false, error: "Couldn't reach the server. Please try again." };
  }
}
