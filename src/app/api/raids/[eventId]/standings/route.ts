import { apiFetch } from "@/lib/api";
import { canViewRaids } from "../../access";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  if (!(await canViewRaids(eventId))) {
    return new Response("Not found", { status: 404 });
  }
  const search = new URL(request.url).search;

  // Polled on a timer by the raids page, so never served from a cache.
  const res = await apiFetch(`/v2/events/${eventId}/raids/standings${search}`, {
    cache: "no-store",
  });

  if (!res.ok) {
    return new Response("Failed to fetch raids standings", { status: 502 });
  }

  return Response.json(await res.json());
}
