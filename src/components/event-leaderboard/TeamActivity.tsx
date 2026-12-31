import Image from "next/image";
import type { PlayerActionEntry } from "@/lib/types/v2";

/** A row of a team's headline numbers. */
export function TeamStats({
  stats,
  color,
}: {
  stats: { label: string; value: React.ReactNode }[];
  color?: string;
}): React.ReactElement {
  return (
    <div className="grid auto-cols-fr grid-flow-col divide-x divide-foreground/[0.06] border-b border-foreground/[0.06]">
      {stats.map(({ label, value }) => (
        <div key={label} className="flex flex-col items-center gap-0.5 py-3">
          <div
            className="text-xl leading-none font-semibold tabular-nums"
            style={{ color }}
          >
            {value}
          </div>
          <div className="font-mono text-[0.6rem] text-muted-foreground uppercase">
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}

function amountLabel({ quantity, type }: PlayerActionEntry): string {
  const amount = quantity.toLocaleString();
  if (type === "KC") return `${amount} KC`;
  if (type === "SKILL") return `${amount} XP`;
  return `${amount}×`;
}

/** Every player on a team, and what each of them has done for it. */
export function PlayerActions({
  players,
  color,
}: {
  players: { player_name: string; actions: PlayerActionEntry[] }[];
  color?: string;
}): React.ReactElement {
  return (
    <div className="divide-y divide-foreground/[0.04]">
      {players.map((player) => (
        <div key={player.player_name} className="pt-2.5 pb-1.5">
          <div className="mb-1.5 flex items-center gap-1.5 px-4">
            <span
              className="size-1.5 shrink-0 rounded-full bg-muted-foreground"
              style={{ background: color }}
            />
            <span className="text-base font-semibold">
              {player.player_name}
            </span>
          </div>
          {player.actions.map((action) => (
            <div
              key={`${action.type}-${action.name}-${action.source}`}
              className="flex items-center gap-2 px-4 py-1 pl-8"
            >
              <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded border border-foreground/[0.08] bg-foreground/[0.04]">
                {action.img_path ? (
                  <Image
                    src={action.img_path}
                    alt=""
                    width={40}
                    height={40}
                    unoptimized
                    className="size-full object-contain p-0.5"
                  />
                ) : (
                  <div className="size-1.5 rounded-full bg-foreground/20" />
                )}
              </div>
              <span className="flex-1 truncate text-sm text-muted-foreground first-letter:uppercase">
                {action.name}
              </span>
              <span
                className="shrink-0 font-mono text-sm tabular-nums"
                style={{ color }}
              >
                {amountLabel(action)}
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
