import { Suspense } from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { BingoClientWrapper } from "./_components/BingoClientWrapper";
import Loading from "./loading";
import { canOpenEvent } from "@/lib/events";
import { getEvent, getPlatinums } from "@/lib/fetch/getBingo";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { EventWithDetails } from "@/lib/types/v2";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const [event, user] = await Promise.all([getEvent(id), getAuthUser()]);
  if (!canOpenEvent(event, user?.isAdmin)) return {};
  return {
    title: event.name,
    description: `Stability clan event from ${new Date(event.start_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} to ${new Date(event.end_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`,
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  // Checked before any board data is sent, so nothing about it leaks early.
  const [event, user] = await Promise.all([getEvent(id), getAuthUser()]);
  if (!canOpenEvent(event, user?.isAdmin)) notFound();

  return (
    <Suspense fallback={<Loading />}>
      <EventContent event={event} />
    </Suspense>
  );
}

async function EventContent({ event }: { event: EventWithDetails }) {
  const platinums = await getPlatinums(event.id);

  return (
    <BingoClientWrapper
      name={event.name}
      endDate={event.end_date}
      platinums={platinums}
      teams={event.teams}
      tiles={event.tiles}
      eventId={event.id}
    />
  );
}
