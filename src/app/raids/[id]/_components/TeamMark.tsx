import Image from "next/image";
import { cn } from "@/lib/utils";

/** A team's logo when it has one, else its colour chip. */
export function TeamMark({
  color,
  imageUrl,
  size = 16,
  className,
}: {
  color: string | null | undefined;
  imageUrl: string | null | undefined;
  size?: number;
  className?: string;
}): React.ReactElement {
  if (imageUrl) {
    return (
      <Image
        src={imageUrl}
        alt=""
        width={size}
        height={size}
        unoptimized
        className={cn("shrink-0 object-contain", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn("shrink-0 rounded-sm", className)}
      style={{ width: size * 0.65, height: size * 0.65, background: color ?? "var(--muted)" }}
    />
  );
}
