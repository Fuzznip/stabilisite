"use client";

import { User } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  Home,
  User as UserIcon,
  Trophy,
  FileText,
  CalendarDays,
  Swords,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const iconMap: Record<string, React.ElementType> = {
  Home: Home,
  Profile: UserIcon,
  Leaderboards: Trophy,
  Applications: FileText,
  Events: CalendarDays,
  Trials: Swords,
  Clan: Users,
};

/** Event pages live under their own type-specific route, so the Events tab has
 *  to stay highlighted while the user is on any of them. */
const EVENT_ROUTES = ["/events", "/conquest", "/bingo", "/botw"];

export default function NavBarLinks({
  user,
  showTrials = false,
}: {
  user: User | null;
  /** True for trial board members and staff. */
  showTrials?: boolean;
}): React.ReactElement {
  const pathname = usePathname();
  const tabs = [
    { href: "/", title: "Home" },
    // Signed-out visitors have no profile; send them to sign in instead of /profile/undefined.
    { href: user?.discordId ? `/profile/${user.discordId}` : "/login", title: "Profile" },
    { href: "/leaderboards", title: "Leaderboards" },
    { href: "/events", title: "Events" },
  ];

  // These pages are admin-only, and each page itself enforces it — hiding the
  // tab just keeps a non-admin from clicking through to a "Page not found".
  if (user?.isAdmin) {
    tabs.push({ href: "/applications", title: "Applications" });
    tabs.push({ href: "/clan", title: "Clan" });
  }
  // The page enforces this itself; trialists follow their trial on their profile.
  if (showTrials) {
    tabs.push({ href: "/trials", title: "Trials" });
  }

  // Bottom-bar labels are never truncated: below the width where every full
  // label fits, the bar shows icons only and keeps each label for screen
  // readers. Seven admin tabs need more room than four or five.
  const mobileLabel =
    tabs.length > 5 ? "sr-only sm:not-sr-only" : "sr-only min-[440px]:not-sr-only";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/events") {
      return EVENT_ROUTES.some((route) => pathname.startsWith(route));
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Desktop: Horizontal links */}
      <nav aria-label="Main" className="items-center ml-4 lg:ml-8 gap-1 lg:gap-4 hidden md:flex">
        {tabs.map((tab) => {
          const active = isActive(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "p-2 pb-1 rounded-sm text-muted-foreground hover:text-foreground font-bold relative",
                active && "text-stability-accent hover:text-stability-accent",
              )}
            >
              {tab.title}
              {active && (
                <span
                  aria-hidden
                  className="absolute bottom-0 left-2 right-2 h-1 bg-stability rounded-full"
                  style={{ boxShadow: "0 0 8px rgba(165, 45, 42, 0.6)" }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Mobile: Bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-background/95 backdrop-blur-lg border-t border-border pb-[env(safe-area-inset-bottom)]"
        style={{ minHeight: "4rem" }}
      >
        <div className="flex justify-around items-center h-full px-1">
          {tabs.map((tab) => {
            const Icon = iconMap[tab.title] || Home;
            const active = isActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex-1 min-w-0 min-h-11 max-w-[100px] flex flex-col items-center justify-center gap-1",
                  "px-1 py-2 rounded-md relative",
                  "transition-all duration-200 ease-out",
                  "active:scale-95",
                  active
                    ? "text-stability-accent"
                    : "text-muted-foreground active:bg-accent/50",
                )}
              >
                <Icon aria-hidden className="size-5 shrink-0" />
                <span
                  className={cn(
                    "whitespace-nowrap text-[10px] font-semibold uppercase",
                    mobileLabel,
                  )}
                >
                  {tab.title}
                </span>
                {active && (
                  <span
                    aria-hidden
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-stability rounded-full animate-in slide-in-from-bottom-2 duration-200"
                    style={{ boxShadow: "0 0 8px rgba(165, 45, 42, 0.6)" }}
                  />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
