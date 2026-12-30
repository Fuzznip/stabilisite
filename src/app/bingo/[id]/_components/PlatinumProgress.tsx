import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { PlatinumChallenge, PlatinumTeamState } from "@/lib/types/v2";

type Progress = PlatinumTeamState["progress"];

/** Longer lists (every pet in the game) only show what the team has so far. */
const LONG_LIST = 12;

function names(challenge: PlatinumChallenge): string {
  return challenge.trigger
    ? challenge.trigger.name
    : challenge.children.map(names).join(" or ");
}

export function PlatinumProgress({
  challenge,
  progress,
}: {
  challenge: PlatinumChallenge;
  progress: Progress;
}): React.ReactElement {
  const { children } = challenge;
  const required = challenge.quantity ?? 1;
  // Every part is needed exactly when the target equals what the parts add up to.
  const needsAll =
    children.length > 1 &&
    children.every((c) => c.quantity !== null) &&
    children.reduce((sum, c) => sum + c.value, 0) === required;

  if (needsAll) {
    return (
      <ul className="flex flex-col gap-3">
        {children.map((child) => (
          <li key={child.id}>
            <Bar challenge={child} progress={progress} />
          </li>
        ))}
      </ul>
    );
  }

  const counted = children.filter((c) => progress[c.id]?.quantity);
  const shown = children.length > LONG_LIST ? counted : children;
  return (
    <div className="flex flex-col gap-3">
      <Bar
        challenge={challenge}
        progress={progress}
        label={children.length ? "Team total" : undefined}
      />
      {shown.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
          {shown.map((child) => (
            <li key={child.id} className="flex justify-between gap-4">
              <span>{names(child)}</span>
              <span className="tabular-nums">
                {(progress[child.id]?.quantity ?? 0).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Bar({
  challenge,
  progress,
  label = names(challenge),
}: {
  challenge: PlatinumChallenge;
  progress: Progress;
  label?: string;
}): React.ReactElement {
  const { quantity = 0, completed = false } = progress[challenge.id] ?? {};
  const required = challenge.quantity ?? 1;
  return (
    <div className="flex flex-col gap-1 text-sm">
      <div className="flex justify-between gap-4">
        <span>{label}</span>
        <span className="flex shrink-0 items-center gap-1 tabular-nums">
          {completed && (
            <Check aria-label="Done" className="size-4 text-emerald-500" />
          )}
          {quantity.toLocaleString()} / {required.toLocaleString()}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
        <div
          className={cn(
            "h-full rounded-full",
            completed ? "bg-emerald-500" : "bg-foreground/40",
          )}
          style={{ width: `${Math.min((quantity / required) * 100, 100)}%` }}
        />
      </div>
    </div>
  );
}
