"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TimeWindow, TrialAction } from "@/lib/types/trials";
import { trialAction } from "../_actions/trials";

/** Runs an action, then refreshes the page so every panel shows the new state. */
function useTrialAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (
    action: TrialAction,
    data: Record<string, unknown>,
    done: string,
    after?: () => void,
  ) =>
    start(async () => {
      const result = await trialAction(action, data);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(done);
      after?.();
      router.refresh();
    });
  return { pending, run };
}

type ButtonVariant = "default" | "destructive" | "outline" | "secondary" | "ghost";

export function ActionButton({
  action,
  data = {},
  done,
  children,
  variant = "default",
  size = "default",
}: {
  action: TrialAction;
  data?: Record<string, unknown>;
  done: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: "default" | "sm";
}) {
  const { pending, run } = useTrialAction();
  return (
    <Button variant={variant} size={size} disabled={pending} onClick={() => run(action, data, done)}>
      {children}
    </Button>
  );
}

/** A UTC timestamp shown in the viewer's own timezone. */
export function LocalTime({ at, style = "full" }: { at: number; style?: "full" | "time" | "date" }) {
  const date = new Date(at * 1000);
  const text =
    style === "time"
      ? date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
      : style === "date"
        ? date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })
        : date.toLocaleString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          });
  // The server renders in its own timezone; the browser's value wins.
  return <time dateTime={date.toISOString()} suppressHydrationWarning>{text}</time>;
}

/** datetime-local wants local wall-clock time without a zone. */
function toInputValue(seconds: number): string {
  const d = new Date(seconds * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type Row = { start: string; end: string };

/**
 * Up to five dated windows, entered in the browser's timezone and sent as UTC.
 * Board members use it for their own availability; applicants for one trial.
 */
export function AvailabilityForm({
  trial,
  initial,
  submitLabel,
}: {
  trial?: { id: number; revision: number };
  initial: TimeWindow[];
  submitLabel: string;
}) {
  const { pending, run } = useTrialAction();
  const [rows, setRows] = useState<Row[]>(
    initial.length
      ? initial.map(([start, end]) => ({ start: toInputValue(start), end: toInputValue(end) }))
      : [{ start: "", end: "" }],
  );
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const update = (index: number, patch: Partial<Row>) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const submit = () => {
    const filled = rows.filter((row) => row.start || row.end);
    if (!filled.length || filled.some((row) => !row.start || !row.end)) {
      toast.error("Give each window a start and an end.");
      return;
    }
    const windows = filled.map((row) => [
      Math.floor(new Date(row.start).getTime() / 1000),
      Math.floor(new Date(row.end).getTime() / 1000),
    ]);
    if (trial) {
      run(
        "applicant_availability",
        { number: trial.id, revision: trial.revision, windows, zone },
        "Availability saved. We'll look for a board member who matches.",
      );
    } else {
      run("availability", { windows, zone }, "Availability saved. You're on the board for new trials.");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {rows.map((row, index) => (
        <div key={index} className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1">
            <Label htmlFor={`window-start-${index}`}>From</Label>
            <Input
              id={`window-start-${index}`}
              type="datetime-local"
              value={row.start}
              onChange={(e) => update(index, { start: e.target.value })}
              className="w-56"
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`window-end-${index}`}>Until</Label>
            <Input
              id={`window-end-${index}`}
              type="datetime-local"
              value={row.end}
              onChange={(e) => update(index, { end: e.target.value })}
              className="w-56"
            />
          </div>
          {rows.length > 1 && (
            <Button
              variant="ghost"
              size="sm"
              aria-label="Remove window"
              onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
      ))}
      <p className="text-sm text-muted-foreground">
        Times are in your timezone ({zone}). Add 2–3 windows of up to 12 hours each, within the next
        three weeks.
      </p>
      <div className="flex gap-2">
        {rows.length < 5 && (
          <Button variant="outline" onClick={() => setRows((current) => [...current, { start: "", end: "" }])}>
            <Plus className="size-4" /> Add window
          </Button>
        )}
        <Button disabled={pending} onClick={submit}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}

/** Start times a board member can offer, grouped by day. */
export function SlotPicker({
  trial,
  slots,
}: {
  trial: { id: number; revision: number };
  slots: TimeWindow[];
}) {
  const { pending, run } = useTrialAction();
  const days = new Map<string, TimeWindow[]>();
  for (const slot of slots) {
    const day = new Date(slot[0] * 1000).toDateString();
    days.set(day, [...(days.get(day) ?? []), slot]);
  }
  return (
    <div className="flex flex-col gap-3">
      {[...days.entries()].map(([day, daySlots]) => (
        <div key={day} className="flex flex-col gap-2">
          <span className="text-sm font-semibold">
            <LocalTime at={daySlots[0][0]} style="date" />
          </span>
          <div className="flex flex-wrap gap-2">
            {daySlots.map(([start]) => (
              <Button
                key={start}
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() =>
                  run(
                    "propose",
                    { number: trial.id, start, revision: trial.revision },
                    "Time offered. It's booked once the applicant confirms.",
                  )
                }
              >
                <LocalTime at={start} style="time" />
              </Button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** `log` records a session that already happened; `feedback` follows a booked one. */
export function FeedbackForm({
  trialId,
  action = "feedback",
}: {
  trialId: number;
  action?: "feedback" | "log";
}) {
  const { pending, run } = useTrialAction();
  const [recommendation, setRecommendation] = useState("recommend");
  const [notes, setNotes] = useState("");
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <Label>Recommendation</Label>
        <Select value={recommendation} onValueChange={setRecommendation}>
          <SelectTrigger className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recommend">Recommend</SelectItem>
            <SelectItem value="more_time">Needs more time</SelectItem>
            <SelectItem value="concern">Concern</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="feedback-notes">Communication, effort, participation and fit</Label>
        <Textarea
          id="feedback-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={1800}
          rows={5}
        />
        <span className="text-sm text-muted-foreground">Only staff can read this.</span>
      </div>
      <Button
        className="w-fit"
        disabled={pending || notes.trim().length < 5}
        onClick={() =>
          run(action, { number: trialId, recommendation, notes }, "Feedback sent to staff.")
        }
      >
        {action === "log" ? "Log session and send feedback" : "Send feedback"}
      </Button>
    </div>
  );
}

export function CloseForm({ trialId }: { trialId: number }) {
  const { pending, run } = useTrialAction();
  const [outcome, setOutcome] = useState("accepted");
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex flex-col gap-1">
        <Label>Outcome</Label>
        <Select value={outcome} onValueChange={setOutcome}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="declined">Declined</SelectItem>
            <SelectItem value="withdrawn">Withdrawn</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button
        disabled={pending}
        onClick={() => run("close", { number: trialId, outcome }, "Outcome recorded.")}
      >
        Close trial
      </Button>
    </div>
  );
}

export function CapacitySelect({ user, capacity }: { user: string; capacity: number }) {
  const { pending, run } = useTrialAction();
  return (
    <Select
      value={String(capacity)}
      disabled={pending}
      onValueChange={(value) =>
        run("capacity", { user, capacity: Number(value) }, "Capacity updated.")
      }
    >
      <SelectTrigger className="w-20" aria-label="Trials at once">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {[1, 2, 3, 4, 5].map((n) => (
          <SelectItem key={n} value={String(n)}>
            {n}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
