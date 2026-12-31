import { NextResponse } from "next/server";
import { canOpenEvent } from "@/lib/events";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getBingoPlayers, getEvent } from "@/lib/fetch/getBingo";

export async function GET(
  request: Request,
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
    return NextResponse.json(await getBingoPlayers(eventId), {
      headers: {
        "Cache-Control": isPublic
          ? "public, max-age=0, s-maxage=30"
          : "private, no-store",
      },
    });
  } catch (error) {
    console.error("Failed to fetch bingo players:", error);
    return NextResponse.json(
      { error: "Failed to fetch bingo players" },
      { status: 500 },
    );
  }
}
