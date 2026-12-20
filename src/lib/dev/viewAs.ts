import { cookies } from "next/headers";

/**
 * Local-only stand-in for Discord sign-in, so a developer can click through
 * the site as different members without OAuth credentials.
 *
 * It is off unless BOTH hold: the server is not a production build, and
 * DEV_VIEW_AS=true is set. Deployed builds run with NODE_ENV=production, so
 * the cookie is never read there.
 */
export const VIEW_AS_COOKIE = "dev-view-as";

export function viewAsEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.DEV_VIEW_AS === "true";
}

/** `DEV_VIEW_AS_USERS="<discordId>:<label>,<discordId>:<label>"` */
export function viewAsChoices(): { id: string; label: string }[] {
  return (process.env.DEV_VIEW_AS_USERS ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [id, ...label] = entry.split(":");
      return { id, label: label.join(":") || id };
    });
}

/** The Discord ID to act as, or null to use the real session. */
export async function viewAsUserId(): Promise<string | null> {
  if (!viewAsEnabled()) return null;
  const chosen = (await cookies()).get(VIEW_AS_COOKIE)?.value;
  const choices = viewAsChoices();
  return choices.find((choice) => choice.id === chosen)?.id ?? choices[0]?.id ?? null;
}
