"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { Check, Eye } from "lucide-react";
import { PlayerBreakdownDialog } from "@/components/PlayerBreakdownDialog";
import { ProofImageDialog } from "@/components/ProofImageDialog";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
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
  formatAmount,
  Goal,
  goalsFromTile,
  itemProgress,
  needsEveryPart,
  taskProgress,
} from "../_lib/taskProgress";
import { BackButton, SidePanel } from "./SidePanel";

/** Longer lists show this many until they're expanded. */
const ITEMS_SHOWN = 14;
/** Needing more than this of an item opens its counts first, as in conquest. */
const PROOF_FIRST_MAX = 5;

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
    return (
      <ItemRow
        label={label}
        goal={goal}
        items={items}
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
            goal={goal}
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
  goal,
  items,
  showProgress,
}: {
  label: string;
  /** What the items count towards. */
  goal: Goal;
  items: Goal[];
  showProgress: boolean;
}): React.ReactElement {
  const [expanded, setExpanded] = useState(false);
  // What the team already has comes first, so a long list never hides it.
  const sorted = [...items].sort(
    (a, b) =>
      Number(showProgress && b.quantity > 0) -
      Number(showProgress && a.quantity > 0),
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
          goal={goal}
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
  goal,
  showProgress,
}: {
  item: Goal;
  /** What the item counts towards. */
  goal: Goal;
  showProgress: boolean;
}): React.ReactElement {
  const name = item.trigger?.name ?? "Unknown";
  const { state, count } = showProgress
    ? itemProgress(item, goal)
    : { state: "none" as const };
  const got = state !== "none";
  const canHover = useCanHover();
  const isDrop = !["KC", "SKILL", "CHAT"].includes(item.trigger?.type ?? "");
  const images = got && isDrop ? proofImages(item) : [];
  const needed = goal.required ?? 1;
  // An item that only counts once isn't many of anything, whatever the goal.
  const isMany = needed > PROOF_FIRST_MAX && item.required !== 1;
  const counts =
    got && (!images.length || isMany)
      ? playerCounts(item)
      : [];
  const isClickable = images.length + counts.length > 0;
  // With only this item to get, the goal's amount is how many of it.
  const isOnlyItem = goal.children.length <= 1 && item.value === 1;
  const boxRef = useRef<HTMLButtonElement>(null);
  const [isProofOpen, setIsProofOpen] = useState(false);
  const box = (
    <button
      ref={boxRef}
      type="button"
      aria-label={
        counts.length
          ? `Counts for ${countName(item)}`
          : images.length
            ? `Proof for ${name}`
            : undefined
      }
      className={cn(
        "group relative grid h-11.5 min-w-11.5 shrink-0 place-items-center rounded-lg border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        state === "none" && "border-foreground/20",
        state === "started" && "border-foreground/60",
        state === "done" &&
          "border-emerald-500 shadow-md shadow-emerald-500/20",
        isClickable ? "cursor-pointer transition-colors" : "cursor-default",
        isClickable &&
          (state === "done"
            ? "hover:border-emerald-300"
            : "hover:border-foreground"),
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
      {(state === "done" || count) && (
        <span
          className={cn(
            "absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-bold tabular-nums",
            state === "done"
              ? "bg-emerald-700 text-white"
              : "bg-foreground text-background",
          )}
        >
          {count ? (
            `×${formatAmount(count)}`
          ) : (
            <Check aria-label="Done" className="size-3.5 stroke-3" />
          )}
        </span>
      )}
    </button>
  );

  // A chat trigger's source is the message to match, not where it's from.
  const source = item.trigger?.type === "CHAT" ? null : item.trigger?.source;
  const tip = (
    <>
      <span className="block">{name}</span>
      {source && source.toLowerCase() !== name.toLowerCase() && (
        <span className="block text-muted-foreground">{source}</span>
      )}
    </>
  );

  if (!isClickable) {
    return (
      <InfoTip className="text-sm" content={tip}>
        {box}
      </InfoTip>
    );
  }
  // No tip on a touch screen: it would get in the way of the tap.
  const trigger = canHover ? (
    <TooltipTrigger asChild>{box}</TooltipTrigger>
  ) : (
    box
  );
  const dialog = counts.length ? (
    <>
      <PlayerBreakdownDialog
        proofs={counts}
        title={countName(item)}
        total={isOnlyItem && needed > 1 ? needed : undefined}
        trigger={trigger}
        footer={
          images.length > 0 && (
            <DialogClose asChild>
              <Button
                variant="outline"
                size="sm"
                className="justify-self-start"
                onClick={() => setIsProofOpen(true)}
              >
                View proof
              </Button>
            </DialogClose>
          )
        }
      />
      {/* Beside the table, not in it: its full-screen view needs the page. */}
      <ProofImageDialog
        images={images}
        title={name}
        control={{
          open: isProofOpen,
          onOpenChange: setIsProofOpen,
          onClosed: () => boxRef.current?.focus(),
        }}
      />
    </>
  ) : (
    <ProofImageDialog images={images} title={name} trigger={trigger} />
  );
  if (!canHover) return dialog;
  return (
    <Tooltip>
      {dialog}
      <TooltipContent
        showArrow={false}
        className="w-fit max-w-80 border bg-background px-3 py-1.5 text-sm text-foreground"
      >
        {tip}
      </TooltipContent>
    </Tooltip>
  );
}
