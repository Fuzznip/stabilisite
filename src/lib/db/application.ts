import { apiFetch } from "@/lib/api";
import { Application, ApplicationCreatedResponse, User } from "../types";

export async function createApplication(
  user: User,
  application: Application
): Promise<ApplicationCreatedResponse> {
  const clanApplication = {
    user_id: user.discordId,
    runescape_name: application.runescapeName,
    referral: application.referral,
    reason: application.reason,
    goals: application.goals,
  };
  const response = await apiFetch(`/applications`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(clanApplication),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(`Clan application failed [${response.status}]: ${body}`);
    throw new Error(body || `Clan application failed (${response.status})`);
  }

  return response.json();
}
