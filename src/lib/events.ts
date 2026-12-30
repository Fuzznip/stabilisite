import { formatDistanceToNowStrict } from "date-fns";
import type { Event, EventType } from "@/lib/types/v2";

/** Where an event's own page lives. Bingo is the fallback for older events
 *  created before `type` was set on every row. */
export function eventHref(event: Pick<Event, "id" | "type">): string {
  switch (event.type) {
    case "conquest":
      return `/conquest/${event.id}`;
    case "botw":
      return `/botw/${event.id}`;
    case "clog":
      return `/clog/${event.id}`;
    case "raids":
      return `/raids/${event.id}`;
    default:
      return `/bingo/${event.id}`;
  }
}

/** Event types not yet public. Both the events listing and the event's own
 *  page consult this, so a type is hidden in both places or neither. Empty
 *  while every type is live — add a type here to hide it again. */
const ADMIN_ONLY_TYPES: readonly EventType[] = [];

/** Events that exist only so the bot posts drops to Discord, never shown on the
 *  site — not even to admins. */
const HIDDEN_EVENT_IDS: readonly string[] = [
  "92d66804-7636-43c5-912b-0b680c8369e8", // The Fractured Archive drop feed
];

export function isHiddenEvent(event: Pick<Event, "id">): boolean {
  return HIDDEN_EVENT_IDS.includes(event.id);
}

export function canViewEvent(
  event: Pick<Event, "id" | "type">,
  isAdmin: boolean | null | undefined,
): boolean {
  if (isHiddenEvent(event)) return false;
  if (isAdmin) return true;
  return !event.type || !ADMIN_ONLY_TYPES.includes(event.type);
}

export function eventTypeLabel(type: EventType | undefined): string {
  switch (type) {
    case "conquest":
      return "Conquest";
    case "botw":
      return "Boss of the Week";
    case "clog":
      return "Collection Log Race";
    case "raids":
      return "Raids";
    default:
      return "Bingo";
  }
}

export type EventPhase = "active" | "upcoming" | "past";

export function eventPhase(
  event: Pick<Event, "start_date" | "end_date">,
  now: Date = new Date(),
): EventPhase {
  if (now >= new Date(event.end_date)) return "past";
  if (now < new Date(event.start_date)) return "upcoming";
  return "active";
}

/** An event is only linkable once its release date has passed — that is what
 *  gates a not-yet-announced event from being browsable. */
export function isReleased(
  event: Pick<Event, "release_date">,
  now: Date = new Date(),
): boolean {
  return !event.release_date || now >= new Date(event.release_date);
}

/** Whether an event appears in listings. One that is running before its release
 *  date is being tested, so only admins see it. */
export function isListed(
  event: Pick<Event, "id" | "type" | "release_date" | "start_date" | "end_date">,
  isAdmin: boolean | null | undefined,
  now: Date = new Date(),
): boolean {
  return (
    canViewEvent(event, isAdmin) &&
    (Boolean(isAdmin) ||
      isReleased(event, now) ||
      eventPhase(event, now) === "upcoming")
  );
}

/** Whether to serve an event's own content (its board, tiles and challenges).
 *  Admins can look before release; everyone else gets a 404 until then. */
export function canOpenEvent(
  event: Pick<Event, "id" | "type" | "release_date">,
  isAdmin: boolean | null | undefined,
): boolean {
  return canViewEvent(event, isAdmin) && (Boolean(isAdmin) || isReleased(event));
}

export function eventAccent(type: EventType | undefined): string {
  switch (type) {
    case "conquest":
      return "bg-event-conquest";
    case "botw":
      return "bg-event-botw";
    case "clog":
      return "bg-event-clog";
    case "raids":
      return "bg-event-raids";
    default:
      return "bg-event-bingo";
  }
}

export function countdownLabel(
  event: Pick<Event, "start_date" | "end_date">,
  now: Date = new Date(),
): string {
  const opts = { addSuffix: false } as const;
  switch (eventPhase(event, now)) {
    case "active":
      return `Ends in ${formatDistanceToNowStrict(new Date(event.end_date), opts)}`;
    case "upcoming":
      return `Starts in ${formatDistanceToNowStrict(new Date(event.start_date), opts)}`;
    case "past":
      return `Ended ${formatDistanceToNowStrict(new Date(event.end_date), opts)} ago`;
  }
}

export function elapsedPercent(
  event: Pick<Event, "start_date" | "end_date">,
  now: Date = new Date(),
): number {
  const start = new Date(event.start_date).getTime();
  const end = new Date(event.end_date).getTime();
  if (!(end > start)) return 100;
  return Math.min(
    100,
    Math.max(0, ((now.getTime() - start) / (end - start)) * 100),
  );
}
