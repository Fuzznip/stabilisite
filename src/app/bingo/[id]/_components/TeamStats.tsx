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
    <div className="border-b px-4 py-3">
      <table className="w-full table-fixed text-center">
        <thead>
          <tr>
            <td />
            {MEDALS.map((medal) => (
              <th key={medal} scope="col" className="pb-1 text-sm font-medium">
                <Image
                  src={`/${medal.toLowerCase()}_medal.png`}
                  alt=""
                  width={24}
                  height={32}
                  className="mx-auto mb-0.5 h-8 w-6 object-contain"
                />
                {medal}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, total, count }) => (
            <tr key={label} className="border-t">
              <th scope="row" className="py-1.5 text-left font-medium">
                {label}{" "}
                <span className="block text-xs font-normal text-muted-foreground">
                  out of {total}
                </span>
              </th>
              {MEDALS.map((medal, index) => (
                <td
                  key={medal}
                  className="text-xl font-semibold tabular-nums"
                >
                  {count(index + 1)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {platinums.length > 0 && (
        <p className="flex items-center gap-2 border-t pt-2.5 font-medium">
          <Image
            src="/platinum_medal.svg"
            alt=""
            width={24}
            height={32}
            unoptimized
            className="h-8 w-6"
          />
          Platinums
          <span className="ml-auto text-xl font-semibold tabular-nums">
            {platinums.filter((p) => p.teams[teamId]?.awarded).length}/
            {platinums.length}
          </span>
        </p>
      )}
    </div>
  );
}
