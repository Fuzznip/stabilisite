import { NextResponse } from "next/server";
import { canOpenEvent } from "@/lib/events";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getEvent, getTile, getTileProgress } from "@/lib/fetch/getBingo";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ tileId: string }> },
) {
  try {
    const { tileId } = await params;
    // The progress names the tile's tasks, so it stays closed until release.
    const { event_id } = await getTile(tileId);
    if (event_id) {
      const [event, user] = await Promise.all([
        getEvent(event_id),
        getAuthUser(),
      ]);
      if (!canOpenEvent(event, user?.isAdmin)) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
    }
    const progress = await getTileProgress(tileId);
    return NextResponse.json(progress);
  } catch (error) {
    console.error("Failed to fetch tile progress:", error);
    return NextResponse.json(
      { error: "Failed to fetch tile progress" },
      { status: 500 },
    );
  }
}
