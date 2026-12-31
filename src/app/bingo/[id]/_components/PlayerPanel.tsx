import { useRelativeTime } from "../_hooks/useRelativeTime";
import { BingoPlayer } from "@/lib/types/v2";
import { formatAmount } from "../_lib/taskProgress";
import { BackButton, SidePanel } from "./SidePanel";

const UNITS: Record<string, string> = { KC: " KC", SKILL: " XP" };
const isDrop = (type: string) => !["KC", "SKILL", "CHAT"].includes(type);

/** What one player has done for their team. */
export default function PlayerPanel({
  name,
  player,
  teamName,
  backTo,
  onClose,
}: {
  name: string;
  /** Undefined for someone with nothing that counted yet. */
  player?: BingoPlayer;
  teamName: string;
  backTo: string;
  onClose: () => void;
}): React.ReactElement {
  const items = player?.items ?? [];
  const total = (matches: (type: string) => boolean) =>
    items.reduce((sum, i) => sum + (matches(i.type) ? i.quantity : 0), 0);
  const stats = [
    { label: "points", value: String(player?.points ?? 0) },
    { label: "drops", value: formatAmount(total(isDrop)) },
    { label: "KC", value: formatAmount(total((type) => type === "KC")) },
    { label: "XP", value: formatAmount(total((type) => type === "SKILL")) },
  ];

  return (
    <SidePanel title={name} subtitle={teamName}>
      <div className="border-b p-4">
        <BackButton onClick={onClose}>Back to {backTo}</BackButton>
        <dl className="mt-4 grid grid-cols-4 gap-2">
          {stats.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-muted-foreground">
          Points are their share of the tasks the team has finished.
        </p>
      </div>
      {items.length ? (
        <ul
          tabIndex={0}
          aria-label={`Everything ${name} got`}
          className="max-h-[60vh] divide-y divide-border overflow-y-auto px-4"
        >
          {items.map((item) => (
            <li
              key={`${item.type}-${item.name}`}
              className="flex items-baseline justify-between gap-4 py-2.5"
            >
              <div className="min-w-0">
                <p className="font-bold break-words first-letter:uppercase">
                  {(!isDrop(item.type) || item.quantity > 1) &&
                    `${formatAmount(item.quantity)} `}
                  {item.name}
                  {UNITS[item.type]}
                </p>
                <p className="text-sm text-muted-foreground">
                  {item.counts_for.join(", ")}
                </p>
              </div>
              <Time date={item.date} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-12 text-center text-lg text-muted-foreground">
          Nothing that counted yet
        </p>
      )}
    </SidePanel>
  );
}

function Time({ date }: { date: string }): React.ReactElement {
  return (
    <span className="shrink-0 text-sm text-muted-foreground">
      {useRelativeTime(date)}
    </span>
  );
}
