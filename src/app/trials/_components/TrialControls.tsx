"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import type { TrialAction } from "@/lib/types/trials";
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
  className,
}: {
  action: TrialAction;
  data?: Record<string, unknown>;
  done: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: "default" | "sm";
  className?: string;
}) {
  const { pending, run } = useTrialAction();
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      disabled={pending}
      onClick={() => run(action, data, done)}
    >
      {children}
    </Button>
  );
}

/** A UTC timestamp shown in the viewer's own timezone. */
export function LocalTime({ at, style = "full" }: { at: number; style?: "full" | "date" }) {
  const date = new Date(at * 1000);
  const text =
    style === "date"
      ? date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })
      : date.toLocaleString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        });
  // The server renders in its own timezone; the browser's value wins.
  return (
    <time dateTime={date.toISOString()} suppressHydrationWarning>
      {text}
    </time>
  );
}

/** A board member's note on how the trial went, for staff and the board. With `existing`, edits it. */
export function VouchForm({
  trialId,
  existing,
  onDone,
}: {
  trialId: number;
  existing?: { recommendation: string; notes: string };
  onDone?: () => void;
}) {
  const { pending, run } = useTrialAction();
  const [recommendation, setRecommendation] = useState(existing?.recommendation ?? "recommend");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const changed =
    !existing || recommendation !== existing.recommendation || notes.trim() !== existing.notes;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <Label>Your call</Label>
        <Select value={recommendation} onValueChange={setRecommendation}>
          <SelectTrigger className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recommend">Vouch</SelectItem>
            <SelectItem value="more_time">Needs more time</SelectItem>
            <SelectItem value="concern">Concern</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="vouch-notes">Communication, effort, participation and fit</Label>
        <Textarea
          id="vouch-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={1800}
          rows={5}
        />
        <span className="text-sm text-muted-foreground">
          Staff and the Trial Board can read this; the trialist can&apos;t.
        </span>
      </div>
      <div className="flex gap-2">
        <Button
          className="w-fit"
          disabled={pending || notes.trim().length < 5 || !changed}
          onClick={() =>
            run(
              existing ? "edit_vouch" : "vouch",
              { number: trialId, recommendation, notes },
              existing ? "Vouch updated. Staff have the new version." : "Sent to staff.",
              onDone,
            )
          }
        >
          {existing ? "Save changes" : "Send to staff"}
        </Button>
        {existing && onDone && (
          <Button variant="ghost" disabled={pending} onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}

/** The board member's own vouch, with a way to change it while the trial is open. */
export function MyVouch({
  trialId,
  vouch,
  labels,
}: {
  trialId: number;
  vouch: { recommendation: string; notes: string };
  labels: Record<string, string>;
}) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return <VouchForm trialId={trialId} existing={vouch} onDone={() => setEditing(false)} />;
  }
  return (
    <>
      <div>
        <Badge variant={vouch.recommendation === "recommend" ? "default" : "secondary"}>
          {labels[vouch.recommendation]}
        </Badge>
      </div>
      <p className="whitespace-pre-wrap">{vouch.notes}</p>
      <Button variant="outline" className="w-fit" onClick={() => setEditing(true)}>
        Edit vouch
      </Button>
    </>
  );
}

const DAY = 86400;
/** The backend's limit, both on one extension and on how far away the new end date may be. */
const EXTEND_MAX = 60;

/** Staff give an open trial more time. `now` is the server's clock, as the backend counts from it. */
export function ExtendForm({
  trialId,
  deadline,
  now,
}: {
  trialId: number;
  deadline: number;
  now: number;
}) {
  const { pending, run } = useTrialAction();
  const [value, setValue] = useState("7");
  const days = Number(value);
  // Days count from the end date, or from now once that has passed.
  const end = Math.max(deadline, now) + days * DAY;
  const whole = Number.isInteger(days) && days >= 1 && days <= EXTEND_MAX;
  const valid = whole && end <= now + EXTEND_MAX * DAY;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <Label htmlFor="extend-days">Extra days</Label>
        <Input
          id="extend-days"
          type="number"
          min={1}
          max={EXTEND_MAX}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-describedby="extend-hint"
          className="w-24"
        />
        <span id="extend-hint" className="text-sm text-muted-foreground">
          {valid ? (
            <>
              New end date: <LocalTime at={end} style="date" />
            </>
          ) : whole ? (
            `A trial can't end more than ${EXTEND_MAX} days from now.`
          ) : (
            `Choose 1 to ${EXTEND_MAX} days.`
          )}
        </span>
      </div>
      <Button
        className="w-fit"
        variant="outline"
        disabled={pending || !valid}
        onClick={() => run("extend", { number: trialId, days }, "Trial extended.")}
      >
        Extend trial
      </Button>
    </div>
  );
}

type Outcome = "accepted" | "declined" | "withdrawn";

/** What giving each verdict sets in motion, so staff know before they press the button. */
const VERDICTS: Record<Outcome, { label: string; effect: string; done: string }> = {
  accepted: {
    label: "Approved",
    effect:
      "They're welcomed in their Discord channel and told they become a Quester when the trial period ends. At that point they're promoted on the site and in Discord, and staff are pinged to set the in-game rank. The channel stays open for 24 hours after that, then it's saved to transcripts and deleted.",
    done: "Trial approved.",
  },
  declined: {
    label: "Failed",
    effect:
      "They're told why in their Discord channel and removed from the clan on the site and in Discord straight away; remove them in game yourself. The channel stays open for 24 hours for closing words, then it's saved to transcripts and deleted.",
    done: "Trial failed. They've been told why.",
  },
  withdrawn: {
    label: "Withdrawn",
    effect: "Only records the outcome. Nobody is messaged and no ranks, roles or channels change.",
    done: "Outcome recorded.",
  },
};

const REASON_MIN = 5;
const REASON_MAX = 1000;

/** Staff's verdict. It ends the trial at once and carries itself out from there. */
export function CloseForm({ trialId, trialist }: { trialId: number; trialist: string }) {
  const { pending, run } = useTrialAction();
  const [outcome, setOutcome] = useState<Outcome>("accepted");
  const [reason, setReason] = useState("");
  const failing = outcome === "declined";
  const verdict = VERDICTS[outcome];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <Label>Verdict</Label>
        <Select value={outcome} onValueChange={(value) => setOutcome(value as Outcome)}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(VERDICTS) as Outcome[]).map((value) => (
              <SelectItem key={value} value={value}>
                {VERDICTS[value].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{verdict.effect}</span>
      </div>
      {failing && (
        <div className="flex flex-col gap-1">
          <Label htmlFor="verdict-reason">Reason</Label>
          <Textarea
            id="verdict-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={REASON_MAX}
            rows={4}
          />
          <span className="text-sm text-muted-foreground">
            {trialist} is shown this, word for word.
          </span>
        </div>
      )}
      <Button
        className="w-fit"
        variant={failing ? "destructive" : "default"}
        disabled={pending || (failing && reason.trim().length < REASON_MIN)}
        onClick={() =>
          run(
            "close",
            { number: trialId, outcome, ...(failing ? { reason: reason.trim() } : {}) },
            verdict.done,
          )
        }
      >
        {failing ? "Fail trial" : outcome === "accepted" ? "Approve trial" : "Close trial"}
      </Button>
    </div>
  );
}
