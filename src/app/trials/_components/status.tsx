import { Badge } from "@/components/ui/badge";
import type { People, Trial, TrialStatus } from "@/lib/types/trials";

const LABELS: Record<TrialStatus, string> = {
  availability: "Waiting for availability",
  open: "Looking for a board member",
  proposed: "Time offered",
  booked: "Booked",
  review: "Staff review",
  closed: "Closed",
  cancelled: "Cancelled",
};

/** What the trialist should understand is happening at each stage. */
export const NEXT_STEP: Record<TrialStatus, string> = {
  availability: "The trialist needs to say when they can play.",
  open: "A board member needs to pick one of the matching times.",
  proposed: "The trialist needs to confirm the offered time.",
  booked: "The session is booked. Feedback follows afterwards.",
  review: "Feedback is in. Staff record the outcome.",
  closed: "This trial is finished.",
  cancelled: "This trial was cancelled.",
};

export function statusLabel(trial: Trial): string {
  if (trial.status === "closed" && trial.outcome) {
    return `Closed · ${trial.outcome}`;
  }
  return LABELS[trial.status];
}

export function StatusBadge({ trial }: { trial: Trial }) {
  const variant =
    trial.status === "closed" || trial.status === "cancelled"
      ? "outline"
      : trial.status === "booked"
        ? "default"
        : "secondary";
  return <Badge variant={variant}>{statusLabel(trial)}</Badge>;
}

export function personName(people: People, id: string | null): string {
  if (!id) return "Unassigned";
  return people[id]?.name ?? "Unknown member";
}

/** "5 days left", "ends today" or "overdue". */
export function daysLeft(deadline: number, now: number): string {
  const days = Math.ceil((deadline - now) / 86400);
  if (days < 0) return "Overdue";
  if (days === 0) return "Ends today";
  return days === 1 ? "1 day left" : `${days} days left`;
}
