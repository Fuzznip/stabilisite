import Image from "next/image";
import { Check, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { MEDALS } from "@/lib/bingo";
import {
  Platinum,
  TaskProgress,
  TeamProgressResponse,
  TeamWithMembers,
  Tile,
} from "@/lib/types/v2";
import {
  formatAmount,
  goalsFromTeam,
  sortedTasks,
  taskProgress,
  taskTriggers,
} from "../_lib/taskProgress";
import {
  lineLabel,
  PlatinumPopover,
  PlatinumProps,
  STATUS,
  statusOf,
} from "./PlatinumPopover";
import { TileLink } from "./TileLink";

/** A tile or the platinums: a bar that stays in view, above what's in it. */
const BAR =
  "sticky top-0 z-10 flex min-h-10 items-center gap-2 bg-[color-mix(in_oklab,var(--color-muted)_60%,var(--color-card))] px-3 py-1.5 transition-colors";

/** Drawn over the bar, which would hide an outline on the row itself. */
const FRAME =
  "relative outline-none after:pointer-events-none after:absolute after:inset-0 after:z-20 focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-ring";

/** How many fit on one line beside "+12", stacked and in columns. */
const IMAGES_STACKED = 8;
const IMAGES_IN_COLUMN = 5;

const TASK =
  "grid gap-y-1.5 @min-[600px]:row-span-2 @min-[600px]:grid-rows-subgrid @min-[600px]:px-3";

const PLATINUM_ORDER: Platinum["kind"][] = ["row", "column", "board"];

/** Every tile and its tasks at once, in the space the board takes up. */
export default function BingoList({
  tiles,
  teams,
  progressByTeam,
  isLoading,
  selectedTeamId,
  levels,
  platinums,
  openTileId,
  onTileClick,
  onPlan,
  isWhatIf,
  ref,
}: {
  tiles: Tile[];
  teams: TeamWithMembers[];
  /** What has loaded so far, by team id. */
  progressByTeam: Map<string, TeamProgressResponse>;
  isLoading: boolean;
  selectedTeamId?: string;
  /** Tasks done on each tile by the selected team, by tile index. */
  levels?: number[];
  platinums: Platinum[];
  openTileId?: string;
  onTileClick: (tile: Tile) => void;
  onPlan?: PlatinumProps["onPlan"];
  isWhatIf: boolean;
  /** The part that scrolls. */
  ref: React.Ref<HTMLDivElement>;
}): React.ReactElement {
  const selected = selectedTeamId
    ? progressByTeam.get(selectedTeamId)
    : undefined;
  // Every team has the same tasks, so any one can name them.
  const [anyTeam] = progressByTeam.values();
  const named = selected ?? anyTeam;

  /** How many teams have finished a task, once they have all loaded. */
  const teamsDone = (task: TaskProgress) =>
    progressByTeam.size < teams.length
      ? 0
      : [...progressByTeam.values()].filter((progress) =>
          progress
            .flatMap((tile) => tile.tasks)
            .some((t) => t.id === task.id && t.status.completed),
        ).length;

  return (
    <Card
      ref={ref}
      className="@container aspect-square w-full overflow-y-auto rounded-lg max-lg:max-h-[75svh] max-sm:aspect-auto max-sm:h-[70svh]"
    >
      {!named && !isLoading && (
        <p className="border-b px-4 py-3 text-muted-foreground">
          {teams.length
            ? "Couldn\u2019t load the tasks. Try again in a moment."
            : "Tasks will show here once there are teams."}
        </p>
      )}
      <ul className="divide-y divide-border">
        {[...tiles]
          .sort((a, b) => a.index - b.index)
          .map((tile) => {
            const progress = named?.find((p) => p.index === tile.index);
            const level = levels?.[tile.index];
            const isOpen = tile.id === openTileId;
            const isPlanned =
              isWhatIf &&
              level !== undefined &&
              level !== (progress?.status.tasks_completed ?? 0);
            return (
              <li key={tile.id}>
                <TileLink
                  tile={tile}
                  isOpen={isOpen}
                  isWhatIf={isWhatIf}
                  onClick={() => onTileClick(tile)}
                  className={cn(
                    FRAME,
                    "group block w-full transition-colors hover:bg-muted/40 active:bg-muted/70",
                    isOpen && "bg-muted/40 after:border-2 after:border-foreground",
                    isPlanned &&
                      "after:border-3 after:border-dashed after:border-[#ffd54a]",
                  )}
                >
                  <TileBar tile={tile} level={level} isPlanned={isPlanned} />
                  {/* In columns, the pictures line up under the longest name. */}
                  <span className="grid gap-y-3 px-3 py-2.5 text-sm @min-[600px]:grid-cols-3 @min-[600px]:grid-rows-[1fr_auto] @min-[600px]:gap-y-0 @min-[600px]:divide-x @min-[600px]:divide-border @min-[600px]:px-0">
                    {progress
                      ? sortedTasks(progress).map((task) => (
                          <span key={task.id} className={TASK}>
                            <span className="flex items-start justify-between gap-2">
                              <span className="min-w-0 break-words">
                                {task.name}
                              </span>
                              {selected ? (
                                // A planned medal doesn't say which tasks.
                                !isPlanned && <TaskStatus task={task} />
                              ) : (
                                <TeamsDone
                                  done={teamsDone(task)}
                                  total={teams.length}
                                />
                              )}
                            </span>
                            <TaskImages
                              task={task}
                              showProgress={Boolean(selected) && !isPlanned}
                            />
                          </span>
                        ))
                      : isLoading &&
                        ["w-3/5", "w-2/5", "w-1/2"].map((width) => (
                          <span key={width} className={TASK}>
                            <Skeleton className={cn("h-5", width)} />
                            <Skeleton className="h-7 w-24" />
                          </span>
                        ))}
                  </span>
                </TileLink>
              </li>
            );
          })}
      </ul>
      {platinums.length > 0 && (
        <section>
          <h2 className={cn(BAR, "border-t font-semibold")}>
            <Image
              src="/platinum_medal.svg"
              alt=""
              width={28}
              height={28}
              unoptimized
              className="size-7 p-0.5"
            />
            Platinum challenges
          </h2>
          <ul className="divide-y divide-border">
            {[...platinums]
              .sort(
                (a, b) =>
                  PLATINUM_ORDER.indexOf(a.kind) -
                    PLATINUM_ORDER.indexOf(b.kind) ||
                  a.line_index - b.line_index,
              )
              .map((platinum) => (
                <li key={platinum.id}>
                  <PlatinumRow
                    platinum={platinum}
                    teams={teams}
                    selectedTeamId={selectedTeamId}
                    onPlan={onPlan}
                  />
                </li>
              ))}
          </ul>
        </section>
      )}
    </Card>
  );
}

function TileBar({
  tile,
  level,
  isPlanned,
}: {
  tile: Tile;
  level?: number;
  isPlanned: boolean;
}): React.ReactElement {
  const medal = level ? MEDALS[level] : undefined;
  return (
    <span
      className={cn(
        BAR,
        "group-hover:bg-[color-mix(in_oklab,var(--color-foreground)_8%,var(--color-muted))]",
      )}
    >
      <span className="relative size-7 shrink-0">
        {tile.img_src && (
          <Image
            src={tile.img_src}
            alt=""
            fill
            sizes="28px"
            className="object-contain"
          />
        )}
      </span>
      <span className="min-w-0 flex-1 leading-tight font-semibold break-words">
        {tile.name}
      </span>
      {medal && (
        <Image
          src={`/${medal}_medal.png`}
          alt={medal}
          width={18}
          height={24}
          className="h-6 w-auto shrink-0"
        />
      )}
      {isPlanned && <span className="sr-only">changed in What if</span>}
    </span>
  );
}

/** What counts towards a task, on one line. */
function TaskImages({
  task,
  showProgress,
}: {
  task: TaskProgress;
  showProgress: boolean;
}): React.ReactElement | null {
  const goals = goalsFromTeam(
    showProgress
      ? task.challenges
      : task.challenges.map((challenge) => ({
          ...challenge,
          status: { quantity: 0, completed: false },
        })),
  );
  const images = taskTriggers(goals).filter(({ trigger }) => trigger.img_path);
  if (!images.length) return null;
  const more = (shown: number, className: string) =>
    images.length > shown && (
      <span
        className={cn(
          "ml-0.5 text-xs text-muted-foreground tabular-nums",
          className,
        )}
      >
        +{images.length - shown}
      </span>
    );
  return (
    <span className="flex items-center gap-1">
      {images.slice(0, IMAGES_STACKED).map(({ trigger, state }, index) => (
        <span
          key={trigger.id}
          title={trigger.name}
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded border",
            state === "none" && "border-foreground/15",
            state === "started" && "border-foreground/70",
            state === "done" && "border-emerald-500",
            index >= IMAGES_IN_COLUMN && "@min-[600px]:hidden",
          )}
        >
          <Image
            src={trigger.img_path!}
            alt=""
            width={22}
            height={22}
            unoptimized
            className="size-5.5 object-contain"
          />
        </span>
      ))}
      {more(IMAGES_STACKED, "@min-[600px]:hidden")}
      {more(IMAGES_IN_COLUMN, "hidden @min-[600px]:inline")}
    </span>
  );
}

function TaskStatus({
  task,
}: {
  task: TaskProgress;
}): React.ReactElement | null {
  if (task.status.completed) {
    return (
      <Check
        aria-label="Done"
        className="mt-0.5 size-4 shrink-0 stroke-3 text-emerald-500"
      />
    );
  }
  const { have, need } = taskProgress(
    goalsFromTeam(task.challenges),
    task.require_all,
  );
  if (!have) return null;
  return (
    <span className="shrink-0 text-muted-foreground tabular-nums">
      {formatAmount(have)} / {formatAmount(need)}
    </span>
  );
}

function TeamsDone({
  done,
  total,
}: {
  done: number;
  total: number;
}): React.ReactElement | null {
  if (!done) return null;
  return (
    <span className="shrink-0 text-muted-foreground tabular-nums">
      {done} of {total} teams
    </span>
  );
}

function PlatinumRow({
  platinum,
  teams,
  selectedTeamId,
  onPlan,
}: PlatinumProps): React.ReactElement {
  const state = selectedTeamId ? platinum.teams[selectedTeamId] : undefined;
  const status = statusOf(state);
  const { label, Icon } = STATUS[status];
  return (
    <PlatinumPopover
      platinum={platinum}
      teams={teams}
      selectedTeamId={selectedTeamId}
      onPlan={onPlan}
    >
      <button
        type="button"
        className={cn(
          FRAME,
          "flex min-h-11 w-full cursor-pointer items-center gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-muted/40 active:bg-muted/70 data-[state=open]:bg-muted/40 data-[state=open]:after:border-2 data-[state=open]:after:border-foreground",
        )}
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
          <span className="min-w-0 break-words">{platinum.name}</span>
          <span className="text-xs text-muted-foreground">
            {lineLabel(platinum)}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {!selectedTeamId ? (
            <TeamsDone
              done={teams.filter((t) => platinum.teams[t.id]?.awarded).length}
              total={teams.length}
            />
          ) : status === "locked" ? (
            <span className="text-muted-foreground tabular-nums">
              {state?.silver_tiles ?? 0} / {platinum.tile_indices.length} silver
            </span>
          ) : (
            <>
              <Icon
                aria-hidden
                className={cn(
                  "size-4",
                  status === "awarded" && "stroke-3 text-emerald-500",
                )}
              />
              {label}
            </>
          )}
        </span>
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground"
        />
      </button>
    </PlatinumPopover>
  );
}
