"use server";

import { apiFetch } from "@/lib/api";
import { revalidatePath } from "next/cache";
import { ActionResult } from "@/app/_actions/submitRank";
import { getAuthUser } from "@/lib/fetch/getAuthUser";

/**
 * Takes a member out of the clan: the backend clears their membership, drops
 * them to Guest and takes back their time points. They can apply again after.
 * The backend has no auth of its own, so the staff check here is the only gate.
 */
export default async function removeFromClan(
  discordId: string
): Promise<ActionResult> {
  const viewer = await getAuthUser();
  if (!viewer?.isAdmin) return { success: false, error: "Not authorized" };

  try {
    const response = await apiFetch(
      `/users/${encodeURIComponent(discordId)}/remove_from_clan`,
      { method: "PUT", headers: { "Content-Type": "application/json" } }
    );
    if (!response.ok) {
      const body = await response.text();
      console.error(`[removeFromClan] Failed [${response.status}]: ${body}`);
      return {
        success: false,
        error: body || "Couldn't remove them from the clan. Please try again.",
      };
    }
  } catch (err) {
    console.error("[removeFromClan] request failed:", err);
    return {
      success: false,
      error: "Couldn't reach the server. Please try again.",
    };
  }

  revalidatePath("/profile/[id]", "page");
  revalidatePath("/");
  return { success: true };
}
