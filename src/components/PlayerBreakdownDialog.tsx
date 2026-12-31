"use client";

import { useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

/** Literal class names so Tailwind generates them. */
const ICON_SIZES: Record<number, string> = { 4: "size-4", 5: "size-5", 6: "size-6" };

const PAGE_SIZE = 10;

const PAGE_BUTTON = "cursor-pointer pointer-coarse:h-11 pointer-coarse:min-w-11";

type ProofData = {
  playerName: string | null;
  quantity: number;
  created_at: string;
};

type PlayerBreakdownDialogProps = {
  proofs: ProofData[];
  title: string;
  total?: number;
  iconSize?: number;
  /** What opens it, instead of the eye icon. */
  trigger?: React.ReactElement;
  /** Goes under the table. */
  footer?: React.ReactNode;
};

type PlayerStats = {
  playerName: string;
  count: number;
  lastContribution: Date;
};

export function PlayerBreakdownDialog({
  proofs,
  title,
  total,
  iconSize = 6,
  trigger,
  footer,
}: PlayerBreakdownDialogProps) {
  const [page, setPage] = useState(0);

  const playerBreakdown = useMemo(() => {
    const breakdown = new Map<string, PlayerStats>();

    for (const proof of proofs) {
      const name = proof.playerName || "Unknown";
      const existing = breakdown.get(name);
      const proofDate = new Date(proof.created_at);

      if (existing) {
        existing.count += proof.quantity;
        if (proofDate > existing.lastContribution) {
          existing.lastContribution = proofDate;
        }
      } else {
        breakdown.set(name, {
          playerName: name,
          count: proof.quantity,
          lastContribution: proofDate,
        });
      }
    }

    return Array.from(breakdown.values()).sort((a, b) => b.count - a.count);
  }, [proofs]);

  const totalCount = useMemo(
    () => playerBreakdown.reduce((sum, p) => sum + p.count, 0),
    [playerBreakdown],
  );

  const totalPages = Math.ceil(playerBreakdown.length / PAGE_SIZE);
  const paginatedBreakdown = playerBreakdown.slice(
    page * PAGE_SIZE,
    (page + 1) * PAGE_SIZE,
  );

  if (proofs.length === 0) return null;

  const formatDate = (d: Date) => {
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <Dialog onOpenChange={(open) => { if (!open) setPage(0); }}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="ghost" size="icon" aria-label="View player breakdown">
            <Eye aria-hidden className={ICON_SIZES[iconSize] ?? "size-5"} />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100svh-2rem)] max-w-md flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
        </DialogHeader>

        <div className="min-h-0 overflow-y-auto">
          <Table label={title}>
            <TableHeader>
              <TableRow>
                <TableHead className="text-base text-muted-foreground text-left">
                  Player
                </TableHead>
                <TableHead className="text-base text-muted-foreground text-right pr-8">
                  Count
                </TableHead>
                <TableHead className="text-base text-muted-foreground text-left">
                  Last
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedBreakdown.map((player) => (
                <TableRow key={player.playerName}>
                  <TableCell className="text-lg font-bold">
                    <div className="flex items-center gap-2">
                      {player.playerName}
                    </div>
                  </TableCell>
                  <TableCell className="text-lg tabular-nums text-right pr-8">
                    {player.count.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-base">
                    {formatDate(player.lastContribution)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell className="text-base font-bold">Total</TableCell>
                <TableCell className="text-base font-bold tabular-nums text-right pr-6">
                  {totalCount.toLocaleString()}
                  {total && ` / ${total.toLocaleString()}`}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        </div>

        {totalPages > 1 && (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={(e) => { e.preventDefault(); setPage((p) => p - 1); }}
                  className={cn(PAGE_BUTTON, page === 0 && "pointer-events-none opacity-50")}
                />
              </PaginationItem>
              <PaginationItem>
                <span className="text-sm text-muted-foreground px-2">
                  {page + 1} / {totalPages}
                </span>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  onClick={(e) => { e.preventDefault(); setPage((p) => p + 1); }}
                  className={cn(PAGE_BUTTON, page === totalPages - 1 && "pointer-events-none opacity-50")}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
        {footer}
      </DialogContent>
    </Dialog>
  );
}
