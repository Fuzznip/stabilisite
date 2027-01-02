import Link from "next/link";
import { cn } from "@/lib/utils";
import { Tile } from "@/lib/types/v2";

/** A tile to click, on the board or in the list. */
export function TileLink({
  tile,
  isOpen,
  isWhatIf,
  onClick,
  className,
  ...props
}: {
  tile: Tile;
  isOpen: boolean;
  isWhatIf: boolean;
  onClick: () => void;
  title?: string;
  "aria-label"?: string;
  className?: string;
  children: React.ReactNode;
}): React.ReactElement {
  const classes = cn(
    "cursor-pointer text-left focus-visible:outline-3 focus-visible:outline-ring",
    className,
  );
  if (isWhatIf) {
    return (
      <button type="button" onClick={onClick} className={classes} {...props} />
    );
  }
  // A real link, so a tile can still be opened in a new tab or shared.
  return (
    <Link
      href={`/bingo/${tile.event_id}/tile/${tile.id}`}
      prefetch={false}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        onClick();
      }}
      aria-current={isOpen || undefined}
      className={classes}
      {...props}
    />
  );
}
