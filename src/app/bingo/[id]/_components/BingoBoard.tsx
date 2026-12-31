import Image from "next/image";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { MEDALS } from "@/lib/bingo";
import { TeamProgressResponse, Tile, TileProgress } from "@/lib/types/v2";
import { goalsFromTeam, taskProgress } from "../_lib/taskProgress";

const TASKS_PER_TILE = 3;

/** By tasks done: the color of a finished task's bar. */
const BAR_COLORS = ["", "bg-[#e0995c]", "bg-[#dde1e8]", "bg-[#f2c94c]"];

export default function BingoBoard({
  tiles,
  art,
  progress,
  levels,
  isLoading,
  openTileId,
  platinumTiles,
  onTileClick,
  isWhatIf,
}: {
  tiles: Tile[];
  /** Art with the tile frames painted in, or null for the plain grid. */
  art: string | null;
  progress?: TeamProgressResponse;
  /** Tasks done on each tile by the selected team, by tile index. */
  levels?: number[];
  isLoading: boolean;
  openTileId?: string;
  /** Tiles in a line the selected team has the platinum for. */
  platinumTiles: Set<number>;
  onTileClick: (tile: Tile) => void;
  isWhatIf: boolean;
}): React.ReactElement {
  return (
    <div
      className={cn(
        "@container relative aspect-square w-full rounded-lg",
        !art && "border-2 border-bingo-grid bg-background",
      )}
    >
      <Image
        src={art ?? "/bingo_bg.png"}
        alt=""
        fill
        preload
        sizes="(min-width: 1024px) 800px, 100vw"
        className={cn("rounded-lg", !art && "opacity-20")}
      />
      {/* The art's frames are 17.9% wide, 1.98% apart and 1.3% from the edge. */}
      <div
        className={cn(
          "relative grid h-full grid-cols-5 grid-rows-5",
          art && "gap-[1.98cqw] p-[1.3cqw]",
        )}
      >
        {[...tiles]
          .sort((a, b) => a.index - b.index)
          .map((tile) => (
            <BoardTile
              key={tile.id}
              tile={tile}
              hasArt={art !== null}
              progress={progress?.find((p) => p.index === tile.index)}
              level={levels?.[tile.index]}
              isLoading={isLoading}
              isOpen={tile.id === openTileId}
              isPlatinum={platinumTiles.has(tile.index)}
              onClick={() => onTileClick(tile)}
              isWhatIf={isWhatIf}
            />
          ))}
      </div>
    </div>
  );
}

function BoardTile({
  tile,
  hasArt,
  progress,
  level,
  isLoading,
  isOpen,
  isPlatinum,
  onClick,
  isWhatIf,
}: {
  tile: Tile;
  hasArt: boolean;
  progress?: TileProgress;
  level?: number;
  isLoading: boolean;
  isOpen: boolean;
  isPlatinum: boolean;
  onClick: () => void;
  isWhatIf: boolean;
}): React.ReactElement {
  const medal = level ? MEDALS[level] : undefined;
  // Without a team there is no progress to show, so the art gets the room.
  const showBars = hasArt && level !== undefined;
  const isPlanned =
    isWhatIf &&
    level !== undefined &&
    level !== (progress?.status.tasks_completed ?? 0);
  const label = [
    tile.name,
    level !== undefined && `${level} of ${TASKS_PER_TILE} tasks done`,
    isPlanned && "changed in What if",
  ]
    .filter(Boolean)
    .join(", ");

  const className = cn(
    "group relative block min-w-0 cursor-pointer overflow-hidden rounded-[1.1cqw] text-left transition-[scale,background-color] duration-150 hover:z-10 hover:bg-white/20",
    "focus-visible:z-20 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring",
    !hasArt && "rounded-none border-2 border-bingo-grid",
    isPlatinum &&
      "z-10 shadow-[0_0_0_3px_#fff,0_0_18px_6px_var(--color-platinum-glow)]",
    isPlanned && "outline-3 -outline-offset-3 outline-dashed outline-[#ffd54a]",
    isOpen &&
      "z-20 scale-107 bg-[#07303b]/80 shadow-[0_0_0_4px_#fff,0_10px_30px_#000a] hover:bg-[#07303b]/80 motion-reduce:scale-100",
  );

  const content = (
    <>
      <span
        className={cn(
          "absolute",
          !hasArt && "inset-0",
          hasArt &&
            "inset-x-[9%] top-[6%] bottom-[6%] transition-[bottom] duration-200 motion-reduce:transition-none",
          showBars && "bottom-[22%]",
        )}
      >
        {tile.img_src && (
          <Image
            src={tile.img_src}
            fill
            loading="eager"
            sizes="(min-width: 1024px) 130px, 20vw"
            className={cn(
              "object-contain",
              hasArt && "drop-shadow-[0_3px_4px_#0007]",
            )}
            alt=""
          />
        )}
      </span>
      {isLoading && (
        <Loader2 className="absolute top-[5%] left-[5%] size-1/4 animate-spin stroke-3 text-white motion-reduce:animate-none" />
      )}
      {medal && (
        <span className="absolute top-[4%] left-[4%] size-1/3">
          <Image
            src={`/${medal}_medal.png`}
            fill
            sizes="(min-width: 1024px) 45px, 7vw"
            className="object-contain drop-shadow-[0_2px_3px_#0008]"
            alt=""
          />
        </span>
      )}
      {showBars && (
        <span className="absolute inset-x-[3.4%] bottom-[3.4%] rounded-b-[0.7cqw] bg-[#062631]/92 p-1 @lg:p-1.5">
          <TaskBars progress={progress} level={level} isPlanned={isPlanned} />
        </span>
      )}
    </>
  );

  if (isWhatIf) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        title={tile.name}
        className={className}
      >
        {content}
      </button>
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
      aria-label={label}
      aria-current={isOpen || undefined}
      title={tile.name}
      className={className}
    >
      {content}
    </Link>
  );
}

/** One bar per task, filled by how far the selected team has got. */
function TaskBars({
  progress,
  level,
  isPlanned,
}: {
  progress?: TileProgress;
  level?: number;
  isPlanned: boolean;
}): React.ReactElement {
  const tasks = progress
    ? [...progress.tasks].sort((a, b) =>
        a.created_at.localeCompare(b.created_at),
      )
    : [];
  return (
    <span className="flex gap-0.5 @lg:gap-[3px]">
      {Array.from({ length: TASKS_PER_TILE }, (_, i) => {
        const task = tasks[i];
        const done = isPlanned
          ? i < (level ?? 0)
          : Boolean(task?.status.completed);
        const { have, need } =
          task && !isPlanned
            ? taskProgress(goalsFromTeam(task.challenges), task.require_all)
            : { have: 0, need: 1 };
        return (
          <span
            key={i}
            className="h-1 flex-1 overflow-hidden rounded-full bg-white/20 @lg:h-1.5"
          >
            <span
              className={cn(
                "block h-full rounded-full",
                done ? BAR_COLORS[level ?? 0] : "bg-[#8fb6c2]",
              )}
              style={{ width: done ? "100%" : `${(have / need) * 100}%` }}
            />
          </span>
        );
      })}
    </span>
  );
}
