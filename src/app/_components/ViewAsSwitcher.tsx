"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setViewAs } from "../_actions/viewAs";

/** Local development only: pick which seeded member the site treats you as. */
export function ViewAsSwitcher({
  choices,
  current,
}: {
  choices: { id: string; label: string }[];
  current: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="fixed bottom-20 md:bottom-4 right-4 z-50 flex items-center gap-2 rounded-md border border-yellow-500 bg-background px-3 py-2 text-sm shadow-lg">
      <span className="font-semibold text-yellow-500">DEV · viewing as</span>
      <select
        className="bg-background border rounded px-2 py-1"
        value={current ?? ""}
        disabled={pending}
        onChange={(e) =>
          start(async () => {
            await setViewAs(e.target.value);
            router.refresh();
          })
        }
      >
        {choices.map((choice) => (
          <option key={choice.id} value={choice.id}>
            {choice.label}
          </option>
        ))}
      </select>
    </label>
  );
}
