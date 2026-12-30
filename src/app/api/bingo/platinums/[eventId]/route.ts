import { NextResponse } from "next/server";
import { canOpenEvent } from "@/lib/events";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getEvent, getPlatinums } from "@/lib/fetch/getBingo";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const { eventId } = await params;
    const [event, user] = await Promise.all([getEvent(eventId), getAuthUser()]);
    if (!event.id || !canOpenEvent(event, user?.isAdmin)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(await getPlatinums(eventId));
  } catch (error) {
    console.error("Failed to fetch platinums:", error);
    return NextResponse.json(
      { error: "Failed to fetch platinums" },
      { status: 500 },
    );
  }
}
