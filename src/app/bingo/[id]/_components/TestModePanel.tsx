"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  endEventTest,
  startEventTest,
  type EventTestResult,
} from "@/app/_actions/eventTest";
import { TestingBadge } from "@/components/events/TestingBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CLAN_TZ } from "@/lib/calendar/time";
import type { TestPlayers } from "@/lib/types/v2";

const PLAYERS: { value: TestPlayers; label: string; hint: string }[] = [
  {
    value: "existing",
    label: "The event's own teams",
    hint: "Test with the teams already set up.",
  },
  {
    value: "clan",
    label: "The whole clan, at random",
    hint: "Temporary teams, removed when the test ends.",
  },
  {
    value: "admins",
    label: "Only admins, at random",
    hint: "Temporary teams, removed when the test ends.",
  },
];

type Props = {
  eventId: string;
  testing: boolean;
  /** When the board opens to members, which also ends a test. */
  opensAt: string;
  hasTeams: boolean;
  hasThread: boolean;
};

/** Only rendered for admins, before the board opens. */
export function TestModePanel({
  eventId,
  testing,
  opensAt,
  hasTeams,
  hasThread,
}: Props): React.ReactElement {
  const opens = new Date(opensAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: CLAN_TZ,
  });

  return (
    <section
      aria-label="Test mode"
      className="mx-auto mb-6 flex w-full max-w-[90vw] flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 lg:max-w-4xl"
    >
      <div className="min-w-0 flex-1 basis-64 text-sm">
        {testing ? <TestingBadge /> : <h2 className="font-semibold">Test mode</h2>}
        <p className="mt-1 text-muted-foreground">
          {testing
            ? `Drops are scoring now and only admins can see it. ${hasThread ? "Discord posts go to your test thread." : "Discord posts are off."} It ends by itself on ${opens} ET.`
            : `Score drops now to check the board. Members can't see it until ${opens} ET.`}
        </p>
      </div>
      {testing ? (
        <EndTest eventId={eventId} />
      ) : (
        <StartTest eventId={eventId} hasTeams={hasTeams} />
      )}
    </section>
  );
}

/** Runs the action and closes the dialog once it worked. */
function useTestAction(done: string) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<EventTestResult>) {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (!result.success) return setError(result.error);
      setOpen(false);
      if (result.dinkReloaded === false)
        toast.warning(
          `${done} But the Dink item list didn't reload, so reload it by hand.`,
          { duration: 15_000 },
        );
      else toast.success(done);
    });
  }

  function onOpenChange(next: boolean) {
    if (pending) return;
    setError(undefined);
    setOpen(next);
  }

  return { open, onOpenChange, error, pending, run };
}

function StartTest({
  eventId,
  hasTeams,
}: {
  eventId: string;
  hasTeams: boolean;
}) {
  const { open, onOpenChange, error, pending, run } =
    useTestAction("Test started.");
  const [players, setPlayers] = useState<TestPlayers>(
    hasTeams ? "existing" : "clan",
  );

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(() =>
      startEventTest(eventId, {
        players,
        teamCount: Number(form.get("teamCount") ?? 1),
        threadId: String(form.get("threadId") ?? "").trim(),
      }),
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>Start test</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Start a test</DialogTitle>
          <DialogDescription>
            Real drops start counting right away. Everything is wiped when the
            test ends, and the event&apos;s dates don&apos;t change.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">Who plays</legend>
            {PLAYERS.map(({ value, label, hint }) => (
              <label
                key={value}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 text-sm has-[:checked]:border-foreground/50 has-[:checked]:bg-accent/50 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
              >
                <input
                  type="radio"
                  name="players"
                  value={value}
                  checked={players === value}
                  onChange={() => setPlayers(value)}
                  disabled={value === "existing" && !hasTeams}
                  className="mt-0.5"
                />
                <span>
                  <span className="block font-medium">{label}</span>
                  <span className="text-muted-foreground">{hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {players !== "existing" && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="test-team-count">Number of teams</Label>
              <Input
                key={players}
                id="test-team-count"
                name="teamCount"
                type="number"
                min={1}
                max={8}
                defaultValue={players === "clan" ? 4 : 2}
                required
              />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="test-thread">Discord thread ID (optional)</Label>
            <Input
              id="test-thread"
              name="threadId"
              inputMode="numeric"
              pattern="\s*[0-9]+\s*"
              title="Only digits"
              autoComplete="off"
              aria-describedby="test-thread-hint"
            />
            <p
              id="test-thread-hint"
              className="text-xs text-muted-foreground"
            >
              A staff-only thread for test posts. Leave empty to post nothing.
            </p>
          </div>
          {error && <ActionError message={error} />}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Starting…" : "Start test"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EndTest({ eventId }: { eventId: string }) {
  const { open, onOpenChange, error, pending, run } =
    useTestAction("Test ended.");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">End test</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>End the test?</DialogTitle>
          <DialogDescription>
            This wipes all test points, progress and drops from the board, and
            removes any temporary teams. It can&apos;t be undone. Tiles,
            platinums and the event&apos;s own teams stay.
          </DialogDescription>
        </DialogHeader>
        {error && <ActionError message={error} />}
        <DialogFooter>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Keep testing
          </Button>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => run(() => endEventTest(eventId))}
          >
            {pending ? "Ending…" : "End test and wipe"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ActionError({ message }: { message: string }) {
  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}
