import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Event } from "@/lib/types/v2";
import {
  getRaidsConfig,
  getRaidsEvent,
  getRaidsStandings,
} from "@/lib/fetch/getRaidsEvent";
import { canViewEvent } from "@/lib/events";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { EventCountdown } from "@/components/event-countdown/EventCountdown";
import { RaidsBoard } from "./_components/RaidsBoard";
import Loading from "./loading";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const [event, user] = await Promise.all([getRaidsEvent(id), getAuthUser()]);
  if (!canViewEvent(event, user?.isAdmin)) return {};
  const range = (date: string) =>
    new Date(date).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  return {
    title: event.name,
    description: `Stability raids event — ${range(event.start_date)} to ${range(event.end_date)}`,
  };
}

export default async function RaidsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  // Checked before the Suspense boundary so non-admins get a real 404 status,
  // not a 200 that streams the not-found page. Admin-only until launch.
  const [event, user] = await Promise.all([getRaidsEvent(id), getAuthUser()]);
  if (!canViewEvent(event, user?.isAdmin)) notFound();

  return (
    <Suspense fallback={<Loading />}>
      <RaidsContent id={id} event={event} />
    </Suspense>
  );
}

async function RaidsContent({ id, event }: { id: string; event: Event }) {
  const [config, standings] = await Promise.all([
    getRaidsConfig(id),
    getRaidsStandings(id),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pb-20">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold uppercase leading-none sm:text-4xl">
          {event.name}
        </h1>
        <EventCountdown startDate={event.start_date} endDate={event.end_date} />
      </header>

      <RaidsBoard eventId={id} config={config} standings={standings} />
    </div>
  );
}
