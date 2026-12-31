import { Suspense } from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { BingoClientWrapper } from "./_components/BingoClientWrapper";
import { TestModePanel } from "./_components/TestModePanel";
import Loading from "./loading";
import { canOpenEvent, opensAt } from "@/lib/events";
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
      {user?.isAdmin && new Date() < new Date(opensAt(event)) && (
        <TestModePanel
          eventId={event.id}
          testing={Boolean(event.test_started_at)}
          opensAt={opensAt(event)}
          hasTeams={event.teams.length > 0}
          hasThread={Boolean(event.test_thread_id)}
        />
      )}
      {/* Remounted when a test starts or ends, so no old progress lingers. */}
      <EventContent key={event.test_started_at} event={event} />
    </Suspense>
  );
}

async function EventContent({ event }: { event: EventWithDetails }) {
  const platinums = await getPlatinums(event.id);

  return (
    <BingoClientWrapper
      name={event.name}
      startDate={event.start_date}
      endDate={event.end_date}
      platinums={platinums}
      teams={event.teams}
      tiles={event.tiles}
      eventId={event.id}
    />
  );
}
