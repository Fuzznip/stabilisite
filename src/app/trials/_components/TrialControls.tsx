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
