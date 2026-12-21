import { Loader2 } from "lucide-react";

export function LoadingSpinner() {
  return (
    <div role="status" className="flex items-center justify-center">
      <Loader2 aria-hidden className="size-6 animate-spin" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
