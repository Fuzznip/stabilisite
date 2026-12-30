import { apiFetch } from "@/lib/api";
import { NextResponse } from "next/server";
import { canOpenEvent } from "@/lib/events";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getEvent } from "@/lib/fetch/getBingo";
import { TeamProgressResponse } from "@/lib/types/v2";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ teamId: string }> }
) {
  try {
    const { teamId } = await params;
    const response = await apiFetch(
      `/v2/teams/${teamId}/progress`
    );
    const progress: TeamProgressResponse = await response.json();
    // The progress lists every tile, so it stays closed until the event is released.
    const eventId = progress[0]?.event_id;
    if (eventId) {
      const [event, user] = await Promise.all([getEvent(eventId), getAuthUser()]);
      if (!canOpenEvent(event, user?.isAdmin)) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
    }
    return NextResponse.json(progress);
  } catch (error) {
    console.error("Failed to fetch team progress:", error);
    return NextResponse.json(
      { error: "Failed to fetch team progress" },
      { status: 500 }
    );
  }
}
