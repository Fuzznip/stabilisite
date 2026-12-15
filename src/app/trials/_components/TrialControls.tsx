"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
  const run = (action: TrialAction, data: Record<string, unknown>, done: string) =>
    start(async () => {
      const result = await trialAction(action, data);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(done);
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

/** A board member's private note to staff about how the trial went. */
export function VouchForm({ trialId }: { trialId: number }) {
  const { pending, run } = useTrialAction();
  const [recommendation, setRecommendation] = useState("recommend");
  const [notes, setNotes] = useState("");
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
        <span className="text-sm text-muted-foreground">Only staff and you can read this.</span>
      </div>
      <Button
        className="w-fit"
        disabled={pending || notes.trim().length < 5}
        onClick={() => run("vouch", { number: trialId, recommendation, notes }, "Sent to staff.")}
      >
        Send to staff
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
