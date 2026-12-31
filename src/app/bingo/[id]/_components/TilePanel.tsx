"use client";

import { useState } from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { Check, Eye } from "lucide-react";
import { PlayerBreakdownDialog } from "@/components/PlayerBreakdownDialog";
import { ProofImageDialog } from "@/components/ProofImageDialog";
import { Button } from "@/components/ui/button";
import { InfoTip, useCanHover } from "@/components/ui/info-tip";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  Task,
  TeamProgress,
  TeamWithMembers,
  Tile,
  TileProgressResponse,
} from "@/lib/types/v2";
import {
  completions,
  formatAmount,
  Goal,
  goalsFromTile,
  needsEveryPart,
  taskProgress,
} from "../_lib/taskProgress";
import { BackButton, SidePanel } from "./SidePanel";

/** Longer lists show this many until they're expanded. */
const ITEMS_SHOWN = 14;

export default function TilePanel({
  tile,
  teams,
  selectedTeamId,
  onTeamSelect,
  onClose,
}: {
  tile: Tile;
  teams: TeamWithMembers[];
  selectedTeamId?: string;
  onTeamSelect: (teamId: string) => void;
  onClose: () => void;
}): React.ReactElement {
  const { data, isError } = useQuery({
    queryKey: ["tile-progress", tile.id],
    queryFn: async () => {
      const res = await fetch(`/api/bingo/tile/${tile.id}/progress`);
      if (!res.ok) throw new Error("Failed to fetch tile progress");
      return (await res.json()) as TileProgressResponse;
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const selectedTeam = teams.find((team) => team.id === selectedTeamId);

  return (
    <SidePanel title="Tile details">
      <div className="border-b p-4">
        <div className="mb-4">
          <BackButton onClick={onClose}>
            Back to {selectedTeam?.name ?? "leaderboard"}
          </BackButton>
        </div>
        <div className="flex items-center gap-4">
          {tile.img_src && (
            <Image
              src={tile.img_src}
              alt=""
              width={64}
              height={64}
              unoptimized
              className="size-16 shrink-0 object-contain"
            />
          )}
          <h3 className="min-w-0 text-2xl font-bold break-words">
            {tile.name}
          </h3>
        </div>
      </div>
      {data ? (
        <ol className="divide-y divide-border">
          {data.tile.tasks.map((task, index) => (
            <TaskSection
              key={task.id}
              task={task}
              number={index + 1}
              teams={data.teams}
              selectedTeamId={selectedTeamId}
              onTeamSelect={onTeamSelect}
            />
          ))}
        </ol>
      ) : isError ? (
        <p className="px-4 py-12 text-center text-lg text-muted-foreground">
          Couldn&apos;t load this tile. Try again in a moment.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex flex-col gap-3 p-4">
              <Skeleton className="h-11 w-48" />
              <Skeleton className="h-12 w-36" />
              <Skeleton className="h-14 w-full" />
            </div>
          ))}
        </div>
      )}
    </SidePanel>
  );
}

/** An item's proof pictures, newest first. */
function proofImages(item: Goal) {
  const images = (item.proofs ?? []).flatMap((proof) =>
    proof.img_path
      ? [
          {
            src: proof.img_path,
            timestamp: new Date(proof.created_at),
            playerName: proof.action?.player?.runescape_name,
          },
        ]
      : [],
  );
  return [...new Map(images.map((image) => [image.src, image])).values()].sort(
    (a, b) => b.timestamp.getTime() - a.timestamp.getTime(),
  );
}

/** Who did how much of an item. */
function playerCounts(item: Goal) {
  const counts = (item.proofs ?? []).flatMap(({ action, created_at }) =>
    action
      ? [
          {
            id: action.id,
            playerName: action.player?.runescape_name ?? null,
            quantity: action.quantity,
            created_at,
          },
        ]
      : [],
  );
  return [...new Map(counts.map((count) => [count.id, count])).values()];
}

/** An item's name, saying what's counted if it isn't a drop. */
function countName({ trigger }: Goal): string {
  const name = trigger?.name ?? "Unknown";
  const unit = { KC: " KC", SKILL: " XP" }[trigger?.type as string] ?? "";
  return name.endsWith(unit) ? name : name + unit;
}

function TaskSection({
  task,
  number,
  teams,
  selectedTeamId,
  onTeamSelect,
}: {
  task: Task;
  number: number;
  teams: TeamProgress[];
  selectedTeamId?: string;
  onTeamSelect: (teamId: string) => void;
}): React.ReactElement {
  const statusesFor = (team: TeamProgress) =>
    team.challenge_statuses.filter((status) => status.task_id === task.id);
  const selected = teams.find((team) => team.id === selectedTeamId);
  // Every team has the same goals, so any one describes the task.
  const shown = selected ?? teams[0];
  const goals = shown ? goalsFromTile(statusesFor(shown)) : [];

  return (
    <li className="@container p-4">
      <p className="text-sm text-muted-foreground">Task {number}</p>
      <h4 className="mb-2 text-lg leading-snug font-bold">{task.name}</h4>
      {/* Keyed so another team's proofs start from the first picture. */}
      <div key={selectedTeamId} className="flex flex-col gap-2">
        {goals.map((goal, index) => (
          <div key={goal.id} className="flex flex-col gap-2">
            {index > 0 && (
              <span className="text-sm text-muted-foreground">
                {task.require_all ? "and" : "or"}
              </span>
            )}
            <GoalItems goal={goal} showProgress={Boolean(selected)} />
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 @sm:grid-cols-[repeat(auto-fit,minmax(6rem,1fr))]">
        {teams.map((team) => (
          <TeamChip
            key={team.id}
            team={team}
            task={task}
            goals={goalsFromTile(statusesFor(team))}
            isSelected={team.id === selectedTeamId}
            onClick={() => onTeamSelect(team.id)}
          />
        ))}
      </div>
    </li>
  );
}

function TeamChip({
  team,
  task,
  goals,
  isSelected,
  onClick,
}: {
  team: TeamProgress;
  task: Task;
  goals: Goal[];
  isSelected: boolean;
  onClick: () => void;
}): React.ReactElement {
  const done = team.task_statuses.some(
    (status) => status.task_id === task.id && status.completed,
  );
  const { have, need } = taskProgress(goals, task.require_all);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      className={cn(
        "relative flex min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-lg border-2 px-2 pt-1.5 pb-2.5 text-left transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        done
          ? "border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20"
          : "bg-muted/40 hover:bg-muted",
        isSelected && "border-foreground",
      )}
    >
      <span className="line-clamp-2 text-[0.8125rem] leading-tight break-words text-muted-foreground">
        {team.name}
      </span>
      <span className="mt-0.5 flex items-center gap-1 font-bold whitespace-nowrap tabular-nums">
        {done ? (
          <>
            <Check aria-hidden className="size-4 stroke-3 text-emerald-500" />
            Done
          </>
        ) : (
          `${formatAmount(have)} / ${formatAmount(need)}`
        )}
      </span>
      <span
        aria-hidden
        className={cn(
          "absolute bottom-0 left-0 h-1",
          done ? "bg-emerald-500" : "bg-muted-foreground",
        )}
        style={{ width: done ? "100%" : `${(have / need) * 100}%` }}
      />
    </button>
  );
}

function amountLabel(goal: Goal): string {
  const required = goal.required ?? 1;
  if (!goal.children.length) return `Need ${formatAmount(required)}`;
  if (needsEveryPart(goal)) return "One of each";
  if (required === 1) return "Any one";
  // Items can be worth more than one, so "any 12" would be wrong.
  if (goal.children.some((child) => child.value > 1))
    return `${required} points from`;
  if (goal.children.length === 1) return `Need ${formatAmount(required)}`;
  return `Any ${formatAmount(required)}`;
}

/** The items (or bosses) that count towards a goal. */
function GoalItems({
  goal,
  label = amountLabel(goal),
  showProgress,
}: {
  goal: Goal;
  label?: string;
  showProgress: boolean;
}): React.ReactElement {
  // A choice between goals reads as "this, or that"; otherwise say how many.
  const isChoice = (goal.required ?? 1) === 1;
  const isGroup = (part: Goal) =>
    part !== goal && (part.children.length > 0 || (part.required ?? 1) > 1);
  const parts = (goal.children.length ? goal.children : [goal]).flatMap(
    (part) =>
      // "Any one of these, or any one of those" is just any one of them all.
      isChoice &&
      isGroup(part) &&
      part.required === 1 &&
      !part.children.some(isGroup)
        ? part.children
        : [part],
  );
  const groups = parts.filter(isGroup);
  const items = parts.filter((part) => !isGroup(part));

  if (!groups.length) {
    // With one item, the goal's amount is how many of it to get.
    const isOnlyItem = items.length === 1 && items[0].value === 1;
    return (
      <ItemRow
        label={label}
        items={items}
        needed={isOnlyItem ? goal.required : null}
        showProgress={showProgress}
      />
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {!isChoice && (
        <span className="text-sm text-muted-foreground">
          {needsEveryPart(goal)
            ? "All of these"
            : `Any ${goal.required} of these`}
        </span>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {groups.map((group, index) => (
          <GoalItems
            key={group.id}
            goal={group}
            label={
              isChoice
                ? `${index > 0 ? "or " : ""}${amountLabel(group).toLowerCase()}`
                : group.children.length
                  ? "One of"
                  : undefined
            }
            showProgress={showProgress}
          />
        ))}
        {items.length > 0 && (
          <ItemRow
            label={isChoice ? "or just 1 of" : ""}
            items={items}
            showProgress={showProgress}
          />
        )}
      </div>
    </div>
  );
}

function ItemRow({
  label,
  items,
  needed,
  showProgress,
}: {
  label: string;
  items: Goal[];
  needed?: number | null;
  showProgress: boolean;
}): React.ReactElement {
  const [expanded, setExpanded] = useState(false);
  // What the team already has comes first, so a long list never hides it.
  const sorted = [...items].sort(
    (a, b) => Number(b.quantity > 0) - Number(a.quantity > 0),
  );
  const isLong = items.length > ITEMS_SHOWN + 1;
  const shown = isLong && !expanded ? sorted.slice(0, ITEMS_SHOWN) : sorted;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {label && (
        <span className="text-sm text-muted-foreground first-letter:uppercase">
          {label}
        </span>
      )}
      {shown.map((item) => (
        <Item
          key={item.id}
          item={item}
          needed={needed}
          showProgress={showProgress}
        />
      ))}
      {isLong && (
        <Button
          variant="outline"
          size="sm"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show fewer" : `${items.length - ITEMS_SHOWN} more`}
        </Button>
      )}
    </div>
  );
}

function Item({
  item,
  needed,
  showProgress,
}: {
  item: Goal;
  /** How many the team has to get, if only this item counts. */
  needed?: number | null;
  showProgress: boolean;
}): React.ReactElement {
  const name = item.trigger?.name ?? "Unknown";
  const got = showProgress && item.quantity > 0;
  const times = showProgress ? completions(item) : 0;
  const canHover = useCanHover();
  const isDrop = !["KC", "SKILL", "CHAT"].includes(item.trigger?.type ?? "");
  const images = got && isDrop ? proofImages(item) : [];
  const counts = got && !images.length ? playerCounts(item) : [];
  const isClickable = images.length + counts.length > 0;
  const box = (
    <button
      type="button"
      aria-label={
        images.length
          ? `Proof for ${name}`
          : counts.length
            ? `Counts for ${countName(item)}`
            : undefined
      }
      className={cn(
        "group relative grid h-11.5 min-w-11.5 shrink-0 place-items-center rounded-lg border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        got
          ? "border-emerald-500 shadow-md shadow-emerald-500/20"
          : "border-foreground/20",
        isClickable
          ? "cursor-pointer transition-colors hover:border-emerald-300"
          : "cursor-default",
      )}
    >
      {item.trigger?.img_path ? (
        <Image
          src={item.trigger.img_path}
          alt={name}
          width={36}
          height={36}
          unoptimized
          className="size-9 object-contain"
        />
      ) : (
        <span className="px-2 text-sm">{name}</span>
      )}
      {isClickable && (
        <span
          aria-hidden
          className="absolute inset-0 grid place-items-center rounded-md bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Eye className="size-5" />
        </span>
      )}
      {times > 0 && (
        <span className="absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-emerald-700 px-1 text-xs font-bold text-white tabular-nums">
          {times > 1 ? (
            `×${formatAmount(times)}`
          ) : (
            <Check aria-label="Got it" className="size-3.5 stroke-3" />
          )}
        </span>
      )}
    </button>
  );

  if (!isClickable) {
    return (
      <InfoTip className="text-sm" content={name}>
        {box}
      </InfoTip>
    );
  }
  const dialog = (trigger: React.ReactElement) =>
    images.length ? (
      <ProofImageDialog images={images} title={name} trigger={trigger} />
    ) : (
      <PlayerBreakdownDialog
        proofs={counts}
        title={countName(item)}
        total={needed && needed > 1 ? needed : undefined}
        trigger={trigger}
      />
    );
  // No tip on a touch screen: it would get in the way of the tap.
  if (!canHover) return dialog(box);
  return (
    <Tooltip>
      {dialog(<TooltipTrigger asChild>{box}</TooltipTrigger>)}
      <TooltipContent
        showArrow={false}
        className="w-fit max-w-80 border bg-background px-3 py-1.5 text-sm text-foreground"
      >
        {name}. Click for {images.length ? "proof" : "counts"}.
      </TooltipContent>
    </Tooltip>
  );
}
