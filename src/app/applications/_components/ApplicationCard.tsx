import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { CheckCircle, XCircle } from "lucide-react";
import Image from "next/image";
import RejectModal from "./RejectModal";
import AcceptButton from "./AcceptButton";

/** One application in the grid: name and age, a scrollable body, and a footer. */
export function ApplicationCard({
  name,
  date,
  children,
  footer,
}: {
  name?: string | null;
  date?: Date;
  children: React.ReactNode;
  footer?: React.ReactNode;
}): React.ReactElement {
  return (
    <li className="w-full sm:w-96 min-w-0">
      <Card className="px-4 pt-2 pb-4 flex flex-col h-fit">
        <div className="flex items-baseline justify-between gap-4 mb-8 min-w-0">
          <span className="font-bold text-lg truncate">{name}</span>
          <span className="text-base sm:text-lg text-muted-foreground shrink-0">
            {formatDistanceToNow(date || new Date(), { addSuffix: true })}
          </span>
        </div>
        <div className="overflow-y-auto flex flex-col gap-4 h-96">
          {children}
        </div>
        {footer}
      </Card>
    </li>
  );
}

export function ApplicationGrid({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return <ul className="flex items-start flex-wrap gap-4 sm:gap-8">{children}</ul>;
}

/** A question/label and its answer. */
export function Field({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="flex flex-col min-w-0">
      <span className="text-muted-foreground mb-1">{label}</span>
      <div className="text-foreground break-words">{children}</div>
    </div>
  );
}

export function EmptyApplications(): React.ReactElement {
  return (
    <Card className="w-fit text-xl sm:text-2xl px-8 py-6">
      No current applications
    </Card>
  );
}

/** A proof screenshot that opens full size in a dialog. */
export function ProofImage({
  src,
  alt,
  title,
}: {
  src: string;
  alt: string;
  title: string;
}): React.ReactElement {
  return (
    <Dialog>
      <DialogTrigger
        className="border rounded-lg relative w-full h-48 cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Open ${alt}`}
      >
        <Image src={src} alt={alt} fill sizes="352px" className="object-contain" />
      </DialogTrigger>
      <DialogContent className="w-fit h-fit max-w-[95vw] sm:max-w-[90vw]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="relative h-[600px] max-h-[80dvh] w-[900px] max-w-[85vw]">
          <Image src={src} alt={alt} fill sizes="85vw" className="object-contain" />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Proof URLs come back as the literal "string" when none was uploaded. */
export function validProof(proof?: string | null): proof is string {
  return Boolean(proof) && proof !== "string";
}

/** Reject + Accept for an application that is still pending. */
export function PendingActions({
  applicationId,
  rejectAction,
  acceptAction,
}: {
  applicationId: string;
  rejectAction: React.ComponentProps<typeof RejectModal>["rejectAction"];
  acceptAction: (id: string) => Promise<void>;
}): React.ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 mt-2 min-h-10">
      <RejectModal applicationId={applicationId} rejectAction={rejectAction} />
      <form action={acceptAction.bind(null, applicationId)}>
        <AcceptButton />
      </form>
    </div>
  );
}

/** Accepted/rejected footer with the verdict date and reason. */
export function Verdict({
  status,
  date,
  reason,
}: {
  status?: string;
  date?: Date | null;
  reason?: string | null;
}): React.ReactElement | null {
  if (status === "Accepted") {
    return (
      <div className="ml-auto text-green-500/80 flex items-center gap-1 mt-2 text-sm min-h-10">
        <CheckCircle aria-hidden className="size-4" />
        {date ? <span>Accepted on {formatDateTime(date)}</span> : <span>Accepted</span>}
      </div>
    );
  }
  if (status === "Rejected") {
    return (
      <div className="ml-auto text-red-500/80 flex flex-col items-end gap-1 mt-2 text-sm">
        <div className="flex items-center gap-1 min-h-10">
          <XCircle aria-hidden className="size-4" />
          {date ? <span>Rejected on {formatDateTime(date)}</span> : <span>Rejected</span>}
        </div>
        {reason && (
          <span className="text-muted-foreground italic break-words max-w-full">
            &ldquo;{reason}&rdquo;
          </span>
        )}
      </div>
    );
  }
  return null;
}
