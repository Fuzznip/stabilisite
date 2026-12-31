import Image from "next/image";
import type { Platinum, TeamProgressResponse } from "@/lib/types/v2";
import { LINE_COUNT, medalLines, tileLevels } from "../_lib/whatIf";

const MEDALS = ["Bronze", "Silver", "Gold"];

/** A team's tiles, bingos and platinums. Each medal counts the better ones too. */
export default function TeamStats({
  progress,
  platinums,
  teamId,
}: {
  progress: TeamProgressResponse;
  platinums: Platinum[];
  teamId: string;
}): React.ReactElement {
  const levels = tileLevels(progress);
  const rows = [
    {
      label: "Tiles",
      total: progress.length,
      count: (medal: number) => levels.filter((l) => l >= medal).length,
    },
    {
      label: "Bingos",
      total: LINE_COUNT,
      count: (medal: number) => medalLines(levels, medal),
    },
  ];

  return (
    <div className="border-b px-4 py-2">
      {platinums.length > 0 && (
        <p className="mb-2 flex items-center border-b pb-2 font-medium">
          <Image
            src="/platinum_medal.svg"
            alt=""
            width={20}
            height={20}
            unoptimized
            className="mr-2 size-5"
          />
          Platinums
          {/* As wide as a table column, to line up with the numbers below. */}
          <span className="ml-auto w-1/4 text-center text-lg leading-6 font-semibold tabular-nums">
            {platinums.filter((p) => p.teams[teamId]?.awarded).length}/
            {platinums.length}
          </span>
        </p>
      )}
      <table className="w-full table-fixed text-center">
        <thead>
          <tr>
            <td />
            {MEDALS.map((medal) => (
              <th key={medal} scope="col" className="pb-1 text-sm font-medium">
                <span className="flex items-center justify-center gap-1">
                  <Image
                    src={`/${medal.toLowerCase()}_medal.png`}
                    alt=""
                    width={15}
                    height={20}
                    className="h-5 w-auto"
                  />
                  {medal}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, total, count }) => (
            <tr key={label}>
              <th
                scope="row"
                className="py-0.5 text-left font-medium whitespace-nowrap"
              >
                {label}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  of {total}
                </span>
              </th>
              {MEDALS.map((medal, index) => (
                <td key={medal} className="text-lg font-semibold tabular-nums">
                  {count(index + 1)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
