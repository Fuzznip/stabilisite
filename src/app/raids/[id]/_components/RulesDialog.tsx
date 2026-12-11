"use client";

import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Scoring guide images, by event id. Events without one show no Rules button. */
export const RULES_IMAGES: Record<string, { src: string; width: number; height: number }> = {
  // Raid Forever, Dec 11–13 2026
  "7527d04e-fdf9-4fac-b9cb-e7dde257ddad": {
    src: "/raids/raid-forever-rules.png",
    width: 1440,
    height: 2390,
  },
};

/** The event's scoring guide, shown as one tall image that scrolls in the dialog. */
export function RulesDialog({
  eventId,
  open,
  onOpenChange,
}: {
  eventId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): React.ReactElement | null {
  const rules = RULES_IMAGES[eventId];
  if (!rules) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Rules</DialogTitle>
          <DialogDescription>How points are scored in this event.</DialogDescription>
        </DialogHeader>
        <Image
          src={rules.src}
          alt="Scoring guide: base points per raid, party bonus, loot points, purple bounty and proof rules."
          width={rules.width}
          height={rules.height}
          sizes="(min-width: 640px) 48rem, 100vw"
          className="h-auto w-full rounded-md"
        />
      </DialogContent>
    </Dialog>
  );
}
