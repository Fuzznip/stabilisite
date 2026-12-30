import { FlaskConical } from "lucide-react";

export function TestingBadge(): React.ReactElement {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
      <FlaskConical aria-hidden className="size-3" />
      Testing
    </span>
  );
}
