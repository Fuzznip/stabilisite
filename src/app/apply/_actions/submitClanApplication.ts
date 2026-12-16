"use server";

import { createApplication } from "@/lib/db/application";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { Application } from "@/lib/types";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { ActionResult } from "@/app/_actions/submitRank";

// The backend rejects duplicate/ineligible applications with plain-text reasons.
// Translate the ones a user can actually act on into readable copy.
const BACKEND_ERROR_MESSAGES: [RegExp, string][] = [
  [/already exists and is pending/i, "Your application has already been submitted"],
  [/already a member/i, "You're already a member of the clan"],
  [
    /rejected less than 30 days ago/i,
    "Your last application was rejected less than 30 days ago. Please wait before reapplying.",
  ],
  [
    /could not check discord server membership/i,
    "We couldn't check whether you're in our Discord server. Please try again in a minute.",
  ],
];

const NOT_IN_DISCORD = /not in the discord server/i;

function friendlyError(message: string): string | null {
  const match = BACKEND_ERROR_MESSAGES.find(([pattern]) => pattern.test(message));
  return match ? match[1] : null;
}

/** The applicant's account is below the clan's minimum requirements. */
export type BelowRequirements = {
  runescapeName: string;
  totalLevel: number | null;
  combatLevel: number | null;
  minimumTotalLevel: number;
  minimumCombatLevel: number;
};

export type ClanApplicationResult =
  | { success: true; belowRequirements?: BelowRequirements }
  | { success: false; notInDiscord: true }
  | Extract<ActionResult, { success: false }>;

export async function submitClanApplication(
  application: Application
): Promise<ClanApplicationResult> {
  const user = await getAuthUser();
  if (!user?.discordId) {
    return { success: false, error: "You must be logged in to apply" };
  }
  try {
    const created = await createApplication(user, application);
    if (created.meets_requirements === false) {
      return {
        success: true,
        belowRequirements: {
          runescapeName: created.runescape_name,
          totalLevel: created.total_level,
          combatLevel: created.combat_level,
          minimumTotalLevel: created.minimum_total_level,
          minimumCombatLevel: created.minimum_combat_level,
        },
      };
    }
    return { success: true };
  } catch (err) {
    if (isRedirectError(err)) throw err;
    console.error("[submitClanApplication] Failed:", err);
    const message = err instanceof Error ? err.message : "";
    if (NOT_IN_DISCORD.test(message)) {
      return { success: false, notInDiscord: true };
    }
    return {
      success: false,
      error:
        friendlyError(message) ??
        "Something went wrong submitting your application. Please try again.",
    };
  }
}
