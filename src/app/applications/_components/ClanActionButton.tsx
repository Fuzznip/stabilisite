"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ActionResult } from "@/app/_actions/submitRank";

/** Runs a clan application step and reports a failure instead of hiding it. */
export default function ClanActionButton({
  applicationId,
  action,
  label,
  pendingLabel,
}: {
  applicationId: string;
  action: (id: string) => Promise<ActionResult>;
  label: string;
  pendingLabel: string;
}): React.ReactElement {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const result = await action(applicationId);
      if (!result.success) toast.error(result.error, { duration: 10000 });
    });
  }

  return (
    <Button
      className="text-green-500 border-green-500 hover:cursor-pointer"
      variant="outline"
      disabled={isPending}
      onClick={handleClick}
    >
      {isPending ? pendingLabel : label}
    </Button>
  );
}
