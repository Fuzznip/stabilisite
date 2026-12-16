"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import removeFromClan from "../_actions/removeFromClan";

/** Staff-only: the profile page renders this for staff viewing a member. */
export default function RemoveFromClanButton({
  discordId,
  runescapeName,
}: {
  discordId: string;
  runescapeName: string;
}): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await removeFromClan(discordId);
      if (!result.success) {
        toast.error(result.error, { duration: 10000 });
        return;
      }
      setOpen(false);
      toast.success(`${runescapeName} was removed from the clan`);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="text-red-500 border-red-500" variant="outline">
          Remove from clan
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Remove {runescapeName} from the clan?</DialogTitle>
          <DialogDescription>
            They drop to Guest and lose their time points. They can apply to
            join again afterwards.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={isPending}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={isPending}
            onClick={handleConfirm}
          >
            {isPending ? "Removing..." : "Remove from clan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
