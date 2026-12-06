import Image from "next/image";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { RaidsPlayerDrop } from "@/lib/types/v2";
import { cn } from "@/lib/utils";
import { RAID_SHORT, raidItemImage } from "./raids";

/** A player's scoring drops as item icons, megarares and bounties marked. */
export function PlayerDrops({ drops }: { drops: RaidsPlayerDrop[] }): React.ReactElement {
  return (
    <div className="flex flex-wrap gap-1.5">
      {drops.map((drop) => (
        <Tooltip key={`${drop.item_name}-${drop.created_at}`}>
          <TooltipTrigger asChild>
            <span
              className={cn(
                "relative inline-flex size-11 items-center justify-center rounded border",
                drop.bounty_points
                  ? "border-event-conquest/60 bg-event-conquest/10"
                  : drop.points >= 600
                    ? "border-yellow-500/50 bg-yellow-500/10"
                    : "border-border bg-muted/40",
              )}
            >
              <Image
                src={raidItemImage(drop.item_name)}
                alt={drop.item_name}
                width={32}
                height={32}
                unoptimized
                className="size-8 object-contain"
              />
            </span>
          </TooltipTrigger>
          <TooltipContent showArrow={false} className="border bg-background text-foreground">
            <span className="block">{drop.item_name}</span>
            <span className="block text-muted-foreground">
              {RAID_SHORT[drop.raid]} · {drop.points} pts
              {drop.bounty_points ? ` + ${drop.bounty_points} bounty` : ""}
            </span>
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
