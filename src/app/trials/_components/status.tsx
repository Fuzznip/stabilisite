import { Badge } from "@/components/ui/badge";
import type { People, Trial } from "@/lib/types/trials";

export function personName(people: People, id: string): string {
  return people[id]?.name ?? "Unknown member";
}

export function names(people: People, ids: string[]): string {
  return ids.map((id) => personName(people, id)).join(", ");
}

/** "5 days left", "ends today" or "overdue". */
export function daysLeft(deadline: number, now: number): string {
  const days = Math.ceil((deadline - now) / 86400);
  if (days < 0) return "Overdue";
  if (days === 0) return "Ends today";
  return days === 1 ? "1 day left" : `${days} days left`;
}

/** How long the trial's Discord channel has been silent, in whole days. */
export function quietDays(trial: Trial, now: number): number {
  return Math.floor((now - (trial.last_activity ?? trial.created)) / 86400);
}

const OUTCOMES = { accepted: "Approved", declined: "Failed", withdrawn: "Withdrawn" };

/** A finished trial's verdict in a word. */
export function outcomeLabel(trial: Trial): string {
  return trial.outcome ? OUTCOMES[trial.outcome] : "Closed";
}

/** The one thing a board member or staff should know about a trial at a glance. */
export function StatusBadge({ trial, now, quietAfter }: { trial: Trial; now: number; quietAfter: number }) {
  if (trial.status !== "open") {
    return <Badge variant="outline">{outcomeLabel(trial)}</Badge>;
  }
  if (trial.vouches.length > 0) {
    return (
      <Badge>
        {trial.vouches.length} {trial.vouches.length === 1 ? "vouch" : "vouches"}
      </Badge>
    );
  }
  if (trial.volunteers.length === 0) {
    return <Badge variant="destructive">Not picked up</Badge>;
  }
  if (quietDays(trial, now) >= quietAfter) {
    return <Badge variant="secondary">Quiet for {quietDays(trial, now)} days</Badge>;
  }
  return <Badge variant="secondary">In progress</Badge>;
}
