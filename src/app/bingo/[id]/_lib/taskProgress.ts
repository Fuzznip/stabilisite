import type {
  ChallengeProgress,
  ChallengeStatus,
  ChallengeStatusProof,
  TaskProgress,
  TileProgress,
  Trigger,
} from "@/lib/types/v2";

/** A task's goal, or one part of it, with how far a team has got. */
export type Goal = {
  id: string;
  required: number | null; // null = counts every time
  quantity: number;
  value: number;
  completed: boolean;
  trigger?: Trigger;
  proofs?: ChallengeStatusProof[]; // only from the tile progress endpoint
  children: Goal[];
};

type FlatGoal = Omit<Goal, "children"> & { parentId: string | null };

function buildTree(flat: FlatGoal[], parentId: string | null = null): Goal[] {
  return flat
    .filter((goal) => goal.parentId === parentId)
    .map((goal) => ({ ...goal, children: buildTree(flat, goal.id) }))
    .sort((a, b) => sortName(a).localeCompare(sortName(b)));
}

/** A group goes by its items' names, so it's in the same place everywhere. */
function sortName({ trigger, children }: Goal): string {
  if (trigger) return `${trigger.name} ${trigger.source ?? ""}`;
  // The space puts groups first.
  return ` ${children.map(sortName).join(" ")}`;
}

/** A tile's tasks in the order they were made, as tile details lists them. */
export function sortedTasks(tile: TileProgress): TaskProgress[] {
  return [...tile.tasks].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
}

/** From the team progress endpoint. */
export function goalsFromTeam(challenges: ChallengeProgress[]): Goal[] {
  return buildTree(
    challenges.map((c) => ({
      id: c.id,
      parentId: c.parent_challenge_id,
      required: c.quantity,
      quantity: c.status.quantity,
      value: c.value,
      completed: c.status.completed,
      trigger: c.trigger,
    })),
  );
}

/** From the tile progress endpoint. */
export function goalsFromTile(statuses: ChallengeStatus[]): Goal[] {
  return buildTree(
    statuses.map((c) => ({
      id: c.challenge_id,
      parentId: c.parent_challenge_id,
      required: c.required,
      quantity: c.quantity,
      value: c.value,
      completed: c.completed,
      trigger: c.trigger,
      proofs: c.proofs,
    })),
  );
}

/**
 * Where a team is with an item of a goal. One that counts every time is done
 * when its goal is, and has a count; any other is done once it's completed.
 */
export function itemProgress(
  item: Goal,
  goal: Goal,
): { state: "none" | "started" | "done"; count?: number } {
  if (item.quantity <= 0) return { state: "none" };
  const repeats = item.required === null;
  return {
    state: (repeats ? goal : item).completed ? "done" : "started",
    count: repeats ? item.quantity : undefined,
  };
}

type ItemState = ReturnType<typeof itemProgress>["state"];

/** A goal's items with what they count towards, in tile details' order. */
function goalItems(goal: Goal): { item: Goal; goal: Goal }[] {
  if (!goal.children.length) return [{ item: goal, goal }];
  const isGroup = (part: Goal) =>
    part.children.length > 0 || (part.required ?? 1) > 1;
  const groups = goal.children.filter(isGroup);
  const items = goal.children.filter((child) => !isGroup(child));
  return [
    ...groups.flatMap(goalItems),
    ...items.map((item) => ({ item, goal })),
  ];
}

/** Each different trigger of a task once, those with progress first. */
export function taskTriggers(
  goals: Goal[],
): { trigger: Trigger; state: ItemState }[] {
  const order: ItemState[] = ["done", "started", "none"];
  const found = new Map<string, { trigger: Trigger; state: ItemState }>();
  for (const { item, goal } of goals.flatMap(goalItems)) {
    if (!item.trigger) continue;
    const { state } = itemProgress(item, goal);
    const seen = found.get(item.trigger.id);
    if (!seen) found.set(item.trigger.id, { trigger: item.trigger, state });
    else if (order.indexOf(state) < order.indexOf(seen.state))
      seen.state = state;
  }
  return [...found.values()].sort(
    (a, b) => Number(a.state === "none") - Number(b.state === "none"),
  );
}

export type Progress = { have: number; need: number };

const fraction = ({ have, need }: Progress) => have / need;

/** The option a team is closest to finishing, or the longest one from zero. */
function closest(options: Progress[]): Progress {
  return options.reduce((best, option) =>
    fraction(option) > fraction(best) ||
    (fraction(option) === fraction(best) && option.need > best.need)
      ? option
      : best,
  );
}

function goalProgress(goal: Goal): Progress {
  const need = goal.required ?? 1;
  // "5 shards or a pet" is one goal to finish, so count the shards.
  if (need === 1 && goal.children.length) {
    return closest(goal.children.map(goalProgress));
  }
  return { have: Math.min(goal.quantity, need), need };
}

/** How close a team is to finishing a task, as "have of need". */
export function taskProgress(goals: Goal[], requireAll: boolean): Progress {
  if (!goals.length) return { have: 0, need: 1 };
  if (requireAll && goals.length > 1) {
    return {
      have: goals.filter((goal) => goal.completed).length,
      need: goals.length,
    };
  }
  return closest(goals.map(goalProgress));
}

/** Whether every part of a goal is needed, rather than any few of them. */
export function needsEveryPart({ children, required }: Goal): boolean {
  return (
    children.length > 1 &&
    children.every((child) => child.required !== null) &&
    children.reduce((sum, child) => sum + child.value, 0) === required
  );
}

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatAmount(amount: number): string {
  return amount >= 10_000
    ? compact.format(amount)
    : amount.toLocaleString("en-US");
}
