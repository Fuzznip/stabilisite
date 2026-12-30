import { apiFetch } from "@/lib/api";
import { NextResponse } from "next/server";
import { canOpenEvent } from "@/lib/events";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getEvent } from "@/lib/fetch/getBingo";
import { TileWithTasks } from "@/lib/types/v2";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ tileId: string }> }
) {
  try {
    const { tileId } = await params;
    const response = await apiFetch(`/v2/tiles/${tileId}`);
    const tile: TileWithTasks = await response.json();
    if (tile.event_id) {
      const [event, user] = await Promise.all([getEvent(tile.event_id), getAuthUser()]);
      if (!canOpenEvent(event, user?.isAdmin)) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
    }
    return NextResponse.json(tile);
  } catch (error) {
    console.error("Failed to fetch tile:", error);
    return NextResponse.json(
      { error: "Failed to fetch tile" },
      { status: 500 }
    );
  }
}
