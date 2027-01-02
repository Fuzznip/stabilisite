"use client";

import * as React from "react";
import { useSyncExternalStore } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const HOVER_QUERY = "(hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(HOVER_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/** True on devices that can hover (mouse/trackpad). Assumes hover on the server. */
export function useCanHover(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(HOVER_QUERY).matches,
    () => true,
  );
}

/**
 * Extra detail for a small element such as an item icon. Shows as a tooltip on
 * hover/focus where the device can hover, and as a tap-to-open popover on
 * touch screens, where tooltips never open. `children` must be one element;
 * it becomes the focusable trigger.
 */
export function InfoTip({
  content,
  children,
  className,
  side,
}: {
  content: React.ReactNode;
  children: React.ReactElement;
  className?: string;
  side?: "top" | "right" | "bottom" | "left";
}): React.ReactElement {
  const canHover = useCanHover();
  const contentClass = cn(
    "w-fit max-w-[min(20rem,calc(100vw-2rem))] border bg-background px-3 py-1.5 text-xs text-foreground",
    className,
  );

  if (canHover) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent side={side} showArrow={false} className={contentClass}>
          {content}
        </TooltipContent>
      </Tooltip>
    );
  }
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side={side}
        className={cn(contentClass, "z-50 shadow-md")}
      >
        {content}
      </PopoverContent>
    </Popover>
  );
}
