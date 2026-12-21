import { Suspense } from "react";
import Image from "next/image";
import { ThemeToggle } from "./theme-toggle";
import Link from "next/link";
import NavBarLinks from "./NavBarLinks";
import { SignOut } from "./SignOut";
import { Popover } from "@/components/ui/popover";
import { PopoverContent, PopoverTrigger } from "@radix-ui/react-popover";
import { Button } from "@/components/ui/button";
import { getAuthUser } from "../../lib/fetch/getAuthUser";
import { showTrialsTab } from "@/lib/fetch/getTrialBoard";
import { ChevronDown } from "lucide-react";
import { getDiaries } from "../../lib/fetch/getDiaries";
import { getDiaryEntries } from "@/lib/fetch/getDiaryEntries";
import { getRaids } from "@/lib/fetch/getRaids";
import { getRanks } from "@/lib/fetch/getRanks";
import { SubmitPopoverClient } from "./SubmitPopoverClient";
import { getRaidTierApplications } from "@/lib/db/raidTier";
import { getMaxRaidTiers } from "@/lib/utils";
import type { RaidName } from "@/lib/types";

export default async function NavBar(): Promise<React.ReactElement> {
  const user = await getAuthUser();
  // The Trials tab is for the trial board and staff. Trialists see their own
  // trial on their profile instead.
  const showTrials = user?.discordId
    ? await showTrialsTab(user.discordId, Boolean(user.isAdmin))
    : false;
  return (
    <header className="flex w-full h-16 px-2 sm:px-4 gap-2 justify-between items-center mt-2">
      <div className="flex items-center h-full min-w-0 flex-1">
        <Link
          className="flex w-28 sm:w-36 shrink-0 relative h-full bg-background rounded-lg"
          href="/"
        >
          <Image
            src="/banner.png"
            alt="Stability home"
            fill
            loading="eager"
            sizes="(min-width: 640px) 144px, 112px"
            className="object-contain"
          />
        </Link>
        <NavBarLinks user={user} showTrials={showTrials} />
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {user && !user.isMember && (
          <Button className="px-4 bg-stability text-white sm:mr-4" asChild>
            <Link href="/apply">Apply</Link>
          </Button>
        )}
        {user && user.isMember && (
          <Suspense
            fallback={
              <Button
                disabled
                className="flex items-center gap-1 bg-stability hover:bg-stability/90 text-white sm:mr-4 opacity-50"
              >
                Submit
                <ChevronDown className="w-4 h-4 hidden sm:flex" />
              </Button>
            }
          >
            <SubmitPopover />
          </Suspense>
        )}
        {user ? (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                aria-label="Account menu"
                className="size-10 pointer-coarse:size-11 aspect-square rounded-full relative overflow-hidden bg-accent"
              >
                {user.image && (
                  <Image
                    src={user.image}
                    alt=""
                    className="object-cover"
                    sizes="40px"
                    fill
                  />
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="flex flex-col gap-2 bg-background border p-4 items-center mt-2 rounded-md"
            >
              <ThemeToggle />
              <SignOut />
            </PopoverContent>
          </Popover>
        ) : (
          <Button className="px-4 bg-stability text-white" asChild>
            <Link href="/login">Login</Link>
          </Button>
        )}
      </div>
    </header>
  );
}

async function SubmitPopover(): Promise<React.ReactElement> {
  const [diaries, user, raids, ranks] = await Promise.all([
    getDiaries(),
    getAuthUser(),
    getRaids(),
    getRanks(),
  ]);
  const [entries, raidTierApplications] = await Promise.all([
    getDiaryEntries(user),
    getRaidTierApplications(user ?? undefined),
  ]);
  const userRankIndex = ranks.findIndex((rank) => rank.rankName === user?.rank);
  // slice, not splice: getRanks() may be memoised, so never mutate it.
  const filteredRanks = ranks.slice(userRankIndex + 1);

  // Hide raid tiers the user has already achieved, mirroring the rank filter
  // above so the submit dialog only offers tiers they can still progress to.
  const maxRaidTiers = getMaxRaidTiers(raidTierApplications, raids);
  const filteredRaids = raids
    .map((raid) => ({
      ...raid,
      tiers: raid.tiers.filter(
        (tier) => tier.order > (maxRaidTiers[raid.raidName as RaidName] ?? 0),
      ),
    }))
    .filter((raid) => raid.tiers.length > 0);

  return (
    <SubmitPopoverClient
      user={user}
      diaries={diaries}
      entries={entries}
      raids={filteredRaids}
      filteredRanks={filteredRanks}
    />
  );
}
