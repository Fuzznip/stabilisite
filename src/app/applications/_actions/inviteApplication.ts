"use server";

import { apiFetch } from "@/lib/api";
import { revalidatePath } from "next/cache";
import { ActionResult } from "@/app/_actions/submitRank";

/**
 * Accepts a pending clan application: the backend adds the applicant to their
 * Discord application channel and sends them the invitation. The trial itself
 * starts later, with acceptApplication.
 */
export default async function inviteApplication(
  id: string
): Promise<ActionResult> {
  const response = await apiFetch(`/applications/${id}/invite`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
  });
  revalidatePath("/applications");
  if (!response.ok) {
    const body = await response.text();
    console.error(`[inviteApplication] Failed [${response.status}]: ${body}`);
    return {
      success: false,
      error: body || "Couldn't accept the application. Please try again.",
    };
  }
  return { success: true };
}
