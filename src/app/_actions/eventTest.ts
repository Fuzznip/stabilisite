"use server";

import { updateTag } from "next/cache";
import { apiFetch } from "@/lib/api";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import type { TestPlayers } from "@/lib/types/v2";

export type EventTestResult =
  /** `dinkReloaded` is only reported when a test starts, where it matters. */
  | { success: true; dinkReloaded?: boolean }
  | { success: false; error: string };

/** Scores the event from now on, without changing its dates. */
export async function startEventTest(
  eventId: string,
  input: { players: TestPlayers; teamCount: number; threadId: string },
): Promise<EventTestResult> {
  return send(eventId, "POST", {
    players: input.players,
    team_count: input.teamCount,
    thread_id: input.threadId,
  });
}

/** Ends the test and wipes everything teams earned in it. */
export async function endEventTest(eventId: string): Promise<EventTestResult> {
  return send(eventId, "DELETE");
}

async function send(
  eventId: string,
  method: "POST" | "DELETE",
  body?: object,
): Promise<EventTestResult> {
  // The backend has no auth of its own, so this is the only gate.
  const user = await getAuthUser();
  if (!user?.isAdmin) return { success: false, error: "Not authorized" };
  try {
    const res = await apiFetch(
      `/v2/events/${encodeURIComponent(eventId)}/test`,
      {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      },
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        error: json.error ?? `Request failed (${res.status})`,
      };
    }
    updateTag("bingo-event");
    updateTag("bingo-progress");
    return { success: true, dinkReloaded: json.dink_reloaded };
  } catch (err) {
    console.error(`[event test] ${method} failed:`, err);
    return {
      success: false,
      error: "Couldn't reach the server. Please try again.",
    };
  }
}
