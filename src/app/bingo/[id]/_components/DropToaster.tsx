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
import { revalidateBingoProgress } from "../actions";
import { revalidateBingo } from "../_actions/revalidateBingo";
import { Button } from "@/components/ui/button";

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
          <div className="relative flex w-full items-center gap-4 rounded-md border bg-background p-4 shadow-lg">
            <button
              onClick={() => toast.dismiss(id)}
              aria-label="Dismiss"
              className="absolute top-4 right-2 touch-target text-muted-foreground hover:text-foreground"
            >
              <X aria-hidden className="size-6" />
            </button>

            <div className="flex flex-col w-full gap-6">
              <div className="flex gap-4">
                {team?.image_url && (
                  <div className="relative h-20 w-20">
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

                <div className="flex flex-col">
                  <span className="text-xl text-foreground capitalize">
                    {drop.player}
                  </span>
                  <span className="text-lg text-muted-foreground capitalize">
                    {team?.name}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <div className="flex flex-col text-2xl text-foreground">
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
                <div className="flex gap-2">
                  <RefreshButton toastId={id} />
                  <ClearAllButton toastId={id} />
                </div>
              </div>
            </div>
          </div>
        ),
        {
          duration: Infinity,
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
    <div className="text-muted-foreground text text-base">{relativeTime}</div>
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
    await Promise.all([revalidateBingo(), revalidateBingoProgress()]);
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
      className="flex items-center gap-1 text-sm text-card-foreground hover:text-foreground w-fit bg-card"
    >
      Clear All
    </Button>
  );
}
