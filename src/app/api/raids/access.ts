import { canViewEvent } from "@/lib/events";
import { getAuthUser } from "@/lib/fetch/getAuthUser";

/** The proxy routes follow the page: hidden from whoever can't view it. */
export async function canViewRaids(eventId: string): Promise<boolean> {
  const user = await getAuthUser();
  return canViewEvent({ id: eventId, type: "raids" }, user?.isAdmin);
}
