import { NextRequest, NextResponse } from "next/server";
import { canOpenEvent } from "@/lib/events";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getBingoDrops, getEvent, getTeamDrops } from "@/lib/fetch/getBingo";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const { eventId } = await params;
    const event = await getEvent(eventId);
    const isPublic = Boolean(event.id) && canOpenEvent(event, false);
    if (
      !event.id ||
      (!isPublic && !canOpenEvent(event, (await getAuthUser())?.isAdmin))
    ) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const { searchParams } = request.nextUrl;
    const types = searchParams.get("type") ?? "";
    const before = searchParams.get("before");
    const teamId = searchParams.get("team_id");
    if (teamId && !event.teams.some((team) => team.id === teamId)) {
      return NextResponse.json({ error: "Unknown team" }, { status: 400 });
    }
    const drops = teamId
      ? await getTeamDrops(eventId, teamId, types, before)
      : await getBingoDrops(eventId, types, before);
    // Every open board polls this, so the CDN shares each answer briefly. Not
    // Next's data cache: it answers with an old copy first, which would pop up
    // old drops as new.
    return NextResponse.json(drops, {
      headers: {
        "Cache-Control": isPublic
          ? "public, max-age=0, s-maxage=5"
          : "private, no-store",
      },
    });
  } catch (error) {
    console.error("Failed to fetch drops:", error);
    return NextResponse.json(
      { error: "Failed to fetch drops" },
      { status: 500 },
    );
  }
}
