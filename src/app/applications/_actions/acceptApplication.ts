"use server";

import { apiFetch } from "@/lib/api";
import { revalidatePath } from "next/cache";
import { ActionResult } from "@/app/_actions/submitRank";

/** Starts the trial of an applicant who has been sent the invitation. */
export default async function acceptApplication(
  id: string
): Promise<ActionResult> {
  const response = await apiFetch(`/applications/${id}/accept`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
  });
  revalidatePath("/applications");
  if (!response.ok) {
    const body = await response.text();
    console.error(`[acceptApplication] Failed [${response.status}]: ${body}`);
    return {
      success: false,
      error: body || "Couldn't start the trial. Please try again.",
    };
  }
  return { success: true };
}
