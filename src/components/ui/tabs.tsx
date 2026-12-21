"use client";

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

import { cn } from "@/lib/utils/index";

const Tabs = TabsPrimitive.Root;

/**
 * Tabs stay on one row, left-aligned. When they don't fit, the list scrolls
 * sideways (scrollbar hidden) instead of wrapping into a stack, and the
 * selected tab is scrolled into view.
 */
const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      "flex h-auto min-h-9 w-fit max-w-full flex-nowrap items-center justify-start gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-lg bg-muted p-1 text-muted-foreground [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
      className
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

/** Scroll the tab list (only the list, never the page) so `tab` is visible. */
function revealTab(tab: HTMLElement) {
  const list = tab.parentElement;
  if (!list || list.scrollWidth <= list.clientWidth) return;
  const left = tab.offsetLeft - list.offsetLeft;
  const right = left + tab.offsetWidth;
  if (left < list.scrollLeft) list.scrollLeft = left - 8;
  else if (right > list.scrollLeft + list.clientWidth)
    list.scrollLeft = right - list.clientWidth + 8;
}

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, onFocus, ...props }, forwardedRef) => {
  const innerRef = React.useRef<HTMLButtonElement | null>(null);
  const setRef = (node: HTMLButtonElement | null) => {
    innerRef.current = node;
    if (typeof forwardedRef === "function") forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  };
  // A tab selected on load (e.g. from ?tab=) may start out of view.
  React.useEffect(() => {
    const node = innerRef.current;
    if (node?.dataset.state === "active") revealTab(node);
  }, []);
  return (
    <TabsPrimitive.Trigger
      ref={setRef}
      onFocus={(e) => {
        revealTab(e.currentTarget);
        onFocus?.(e);
      }}
      className={cn(
        // The ring is inset so the scrolling list can't clip it. The selected
        // tab gets an underline as well as a colour change.
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-[0_1px_2px_rgb(0_0_0/0.1),inset_0_-2px_0_currentColor]",
        className
      )}
      {...props}
    />
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-2 ring-offset-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
