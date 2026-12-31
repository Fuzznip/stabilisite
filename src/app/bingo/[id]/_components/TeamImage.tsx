import Image from "next/image";
import { cn } from "@/lib/utils";
import { TeamWithMembers } from "@/lib/types/v2";

/** A team's picture in a scoreboard row, or nothing if it has none. */
export function TeamImage({
  team,
  className,
}: {
  team: TeamWithMembers;
  className: string;
}): React.ReactElement | null {
  if (!team.image_url) return null;
  return (
    <span
      className={cn(
        "relative shrink-0 overflow-hidden rounded border border-border transition-colors group-hover:border-foreground/20",
        className,
      )}
    >
      <Image
        src={team.image_url}
        alt=""
        fill
        sizes="80px"
        unoptimized
        className="object-cover"
      />
    </span>
  );
}
