"use client";

import Image from "next/image";
import React, { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLiveDrops } from "../_hooks/useDrops";
import { toast } from "sonner";
import { useRelativeTime } from "../_hooks/useRelativeTime";
import { X, RefreshCw } from "lucide-react";
import { Drop } from "@/lib/types/drop";
import { Team } from "@/lib/types/v2";
import { revalidateBingo } from "../_actions/revalidateBingo";
import { Button } from "@/components/ui/button";

const PHONE_DURATION_MS = 8_000;

export default function DropToaster({
  teams,
  eventId,
}: {
  teams: Team[];
  eventId: string;
}): React.ReactElement {
  const showDrop = useCallback(
    (drop: Drop) => {
      const team = teams.find((t) => t.id === drop.team_id);
      toast.custom(
        (id) => (
          <div className="relative flex w-full items-center gap-4 rounded-md border bg-background p-3 shadow-lg sm:p-4">
            <button
              onClick={() => toast.dismiss(id)}
              aria-label="Dismiss"
              className="absolute top-3 right-3 sm:top-4 sm:right-2 touch-target text-muted-foreground hover:text-foreground"
            >
              <X aria-hidden className="size-6" />
            </button>

            <div className="flex flex-col w-full min-w-0 gap-2 sm:gap-6">
              <div className="flex gap-3 pr-8 sm:gap-4">
                {team?.image_url && (
                  <div className="relative size-12 shrink-0 sm:size-20">
                    <Image
                      src={team.image_url}
                      alt={team.name + " team image"}
                      fill
                      sizes="80px"
                      unoptimized
                      className="rounded-sm object-cover"
                    />
                  </div>
                )}

                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-lg max-sm:leading-6 text-foreground capitalize sm:text-xl">
                    {drop.player}
                  </span>
                  <span className="truncate text-base text-muted-foreground capitalize sm:text-lg">
                    {team?.name}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-3">
                <div className="flex min-w-1/2 flex-1 flex-col text-lg max-sm:leading-6 text-foreground sm:text-2xl">
                  <div>
                    {drop.name
                      .toLowerCase()
                      .split(" ")
                      .map(
                        (word) => word.charAt(0).toUpperCase() + word.slice(1),
                      )
                      .join(" ")}

                    {drop.type === "KC" && " KC"}
                  </div>
                  <DropToasterDate drop={drop} />
                </div>
                <div className="flex shrink-0 gap-2">
                  <RefreshButton toastId={id} />
                  <ClearAllButton toastId={id} />
                </div>
              </div>
            </div>
          </div>
        ),
        {
          // On a phone it covers what's being read, so it doesn't stay.
          duration: window.matchMedia("(min-width: 48rem) and (min-height: 30rem)").matches
            ? Infinity
            : PHONE_DURATION_MS,
          className: "w-100 sm:w-100",
        },
      );
    },
    [teams],
  );
  useLiveDrops(eventId, showDrop);

  return <></>;
}

function DropToasterDate({ drop }: { drop: Drop }): React.ReactElement {
  const relativeTime = useRelativeTime(drop.date);
  return (
    <div className="text-sm text-muted-foreground sm:text-base">{relativeTime}</div>
  );
}

function RefreshButton({ toastId }: { toastId: string | number }) {
  const [status, setStatus] = useState<"idle" | "revalidating" | "refreshing" | "done">("idle");
  const [isNewestToast, setIsNewestToast] = useState(true);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    const check = () =>
      setIsNewestToast(toast.getToasts().at(-1)?.id === toastId);
    check();
    const interval = setInterval(check, 100);
    return () => clearInterval(interval);
  }, [toastId]);

  if (!isNewestToast) return null;

  const effectiveStatus = status === "refreshing" && !isPending ? "done" : status;

  async function handleRefresh() {
    setStatus("revalidating");
    await revalidateBingo();
    setStatus("refreshing");
    startTransition(() => router.refresh());
  }

  const isLoading = effectiveStatus === "revalidating" || effectiveStatus === "refreshing";

  if (effectiveStatus === "done") {
    return (
      <Button
        variant="outline"
        disabled
        className="text-sm text-card-foreground bg-card"
      >
        Updated!
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      onClick={handleRefresh}
      disabled={isLoading}
      className="text-card-foreground hover:text-foreground bg-card p-2"
      size="icon"
      aria-label="Refresh recent drops"
    >
      <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
    </Button>
  );
}

function ClearAllButton({ toastId }: { toastId: string | number }) {
  const [isTopToast, setIsTopToast] = useState(false);

  useEffect(() => {
    // Check immediately and on any toast changes
    const checkIfTop = () => {
      const toasts = toast.getToasts();
      // Show on the most recent (last) toast when there are multiple
      setIsTopToast(
        toasts[toasts.length - 1]?.id === toastId && toasts.length > 1,
      );
    };

    checkIfTop();

    // Re-check periodically since sonner doesn't expose a subscription
    const interval = setInterval(checkIfTop, 100);
    return () => clearInterval(interval);
  }, [toastId]);

  if (!isTopToast) return null;

  return (
    <Button
      variant="outline"
      onClick={() => {
        toast.getToasts().forEach((t) => toast.dismiss(t.id));
      }}
      className="flex items-center gap-1 text-sm text-card-foreground hover:text-foreground w-fit bg-card pointer-coarse:h-11"
    >
      Clear All
    </Button>
  );
}
