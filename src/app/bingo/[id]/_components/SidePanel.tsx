"use client";

import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** The card beside the board: a title above it, and whatever it's showing. */
export function SidePanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <section>
      <h2
        className={cn(
          // Clear of the phone's bottom bar, with a bit of the card showing.
          "scroll-mt-24 scroll-mb-72 text-2xl font-bold text-foreground",
          // Keeps the card level with the board, as if there were a subtitle.
          !subtitle && "mb-2 lg:mt-7",
        )}
      >
        {title}
      </h2>
      {subtitle && (
        <p className="mb-2 text-lg text-muted-foreground">{subtitle}</p>
      )}
      <Card className="overflow-hidden rounded-lg">{children}</Card>
    </section>
  );
}

export function BackButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <Button
      variant="outline"
      size="sm"
      className="relative max-w-full min-w-0 shrink touch-target text-muted-foreground hover:text-foreground"
      onClick={onClick}
    >
      <ArrowLeft aria-hidden />
      <span className="truncate">{children}</span>
    </Button>
  );
}
