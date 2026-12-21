import Image from "next/image";
import SplitChart from "./_components/SplitChart";
import RankPointPieChart from "./_components/RankPointPieChart";
import { Card } from "@/components/ui/card";
import getPlayerDetails from "./_actions/getPlayerDetails";
import { AlertCircleIcon, IdCard, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  cn,
  formatDate,
  getCAForShorthand,
  getMaxRaidTiers,
  rank_colors,
} from "@/lib/utils";
import { DiaryApplication, RaidName, User } from "@/lib/types";
import ProfileDiaries from "../../../components/diary/ProfileDiaries";
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { getSplits } from "@/lib/fetch/getSplits";
import getUser from "@/lib/fetch/getUser";
import { ProfileSearch } from "./_components/ProfileSearch";
import getUsers from "@/lib/fetch/getUsers";
import { getDiaries } from "@/lib/fetch/getDiaries";
import { getDiaryEntries } from "@/lib/fetch/getDiaryEntries";
import { getRaidTierApplications } from "@/lib/db/raidTier";
import { getRaids } from "@/lib/fetch/getRaids";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { OwnTrial } from "./_components/OwnTrial";
import RemoveFromClanButton from "./_components/RemoveFromClanButton";
import { getAuthUser } from "@/lib/fetch/getAuthUser";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  const { id } = await params;
  const [user, users, viewer] = await Promise.all([
    getUser(id),
    getUsers(),
    getAuthUser(),
  ]);
  return user?.runescapeName ? (
    <>
      <ProfileSearch users={users || []} />
      <ProfileHeader user={user} canRemove={Boolean(viewer?.isAdmin)} />
      <OwnTrial profileDiscordId={user.discordId} />
      <ProfileStats user={user} />
    </>
  ) : (
    <NoProfileMessage user={user} />
  );
}

async function ProfileHeader({
  user,
  canRemove,
}: {
  user?: User;
  /** The viewer is staff, so may take this member out of the clan. */
  canRemove: boolean;
}): Promise<React.ReactElement> {
  return (
    <div className="flex flex-wrap gap-4 sm:gap-8 items-center">
      <div className="size-16 sm:size-20 shrink-0 rounded-full relative overflow-hidden bg-accent">
        {user?.discordImg && (
          <Image
            src={user.discordImg}
            alt=""
            loading="eager"
            className="object-contain"
            sizes="80px"
            fill
          />
        )}
      </div>
      <div className="flex flex-col min-w-0 flex-1">
        <div className="flex flex-col items-start w-full">
          <h1 className="text-3xl sm:text-4xl font-extrabold flex items-center gap-3 min-w-0 max-w-full">
            <span className="break-words min-w-0">{user?.runescapeName}</span>
            {/* A popover, not a tooltip: this is information people want,
                and tooltips never open on touch screens. */}
            <Popover>
              <PopoverTrigger
                className="relative touch-target shrink-0 rounded-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Membership details"
              >
                <IdCard aria-hidden className="size-6" />
              </PopoverTrigger>
              <PopoverContent
                className="bg-background p-4 text-sm font-normal rounded-xl flex gap-2 flex-col w-fit max-w-[min(20rem,calc(100vw-2rem))]"
                side="bottom"
                align="start"
                sideOffset={8}
              >
                <span>
                  Member since {formatDate(new Date(user?.joinDate || ""))}
                </span>
                {user?.previousNames?.length ? (
                  <p className="text-muted-foreground">
                    Previously known as: {user.previousNames.join(", ")}
                  </p>
                ) : undefined}
              </PopoverContent>
            </Popover>
          </h1>
          {user?.altNames && (
            <div className="text-foreground/60 text-base sm:text-lg break-words max-w-full">
              {user.altNames.join(", ")}
            </div>
          )}
        </div>
      </div>
      {canRemove && user?.isMember && user.discordId && user.runescapeName && (
        <div className="sm:ml-auto">
          <RemoveFromClanButton
            discordId={user.discordId}
            runescapeName={user.runescapeName}
          />
        </div>
      )}
    </div>
  );
}

async function ProfileStats({
  user,
}: {
  user?: User;
}): Promise<React.ReactElement> {
  const splits = await getSplits(user);
  return (
    <div className="flex flex-col gap-12">
      <div className="flex justify-between flex-col xl:flex-row gap-8">
        <UserRankAndStats user={user} />
        <UserRaidTiers user={user} />
      </div>
      <div className="flex justify-between flex-col xl:flex-row gap-8">
        <UserAchievements user={user} />
        <div className="xl:min-h-80 xl:max-h-160 w-full xl:w-1/2">
          <ProfileDiaries user={user} />
        </div>
      </div>

      <Suspense fallback={<Skeleton className="w-full h-72" />}>
        <SplitChart user={user} splits={splits} />
      </Suspense>
    </div>
  );
}

async function UserRankAndStats({
  user,
}: {
  user?: User;
}): Promise<React.ReactElement> {
  const rank = rank_colors.find(
    (rank) => rank.name === (user?.rank || "Guest")
  );

  return (
    <section className="flex flex-col w-full xl:w-1/2">
      <h2 className="text-2xl mb-2">Rank & Stats</h2>
      <Card className="p-4 sm:pl-8  bg-card w-full sm:h-72 h-auto flex flex-col sm:flex-row items-center gap-2">
        <div className="flex flex-col items-start sm:w-1/2 xl:w-full h-full justify-center sm:gap-12">
          <div className="flex flex-col w-fit">
            <h3 className="text-xl font-semibold mb-2">Rank</h3>
            <div className="flex items-center mb-4 lg:mb-0">
              <div className="relative size-10 mr-2">
                <Image
                  src={`/${rank?.name.toLowerCase()}.png`}
                  alt={`${rank?.name.toLowerCase()} rank`}
                  className="absolute object-contain"
                  sizes="40px"
                  fill
                />
              </div>
              <div
                className={`capitalize text-3xl sm:text-4xl ${rank?.textColor} dark:brightness-150 brightness-90`}
              >
                {rank?.name}
              </div>
            </div>
          </div>
          <div className="flex flex-col w-fit">
            <h3 className="text-xl font-semibold mb-2">Stats</h3>
            <Suspense fallback={<UserStatsLoading />}>
              <UserStats user={user} />
            </Suspense>
          </div>
        </div>
        <div className="flex flex-col sm:w-1/2 xl:w-[250px] items-start xl:items-center">
          <RankPointPieChart user={user} />
        </div>
      </Card>
    </section>
  );
}

async function UserRaidTiers({
  user,
}: {
  user?: User;
}): Promise<React.ReactElement> {
  const [raidTierApplications, raids] = await Promise.all([
    getRaidTierApplications(user),
    getRaids(),
  ]);

  const maxRaidTiers = getMaxRaidTiers(raidTierApplications, raids);

  return (
    <section className="flex flex-col w-full xl:w-1/2">
      <h2 className="text-2xl mb-2">Raid Tiers</h2>
      <div className="flex w-full items-start justify-between h-72 flex-col">
        {Object.keys(maxRaidTiers).map((raidKey) => (
          <Card
            key={raidKey}
            className="w-full h-21 flex relative rounded-lg overflow-hidden"
          >
            <>
              <div className="absolute inset-0">
                <Image
                  src={`/${raidKey}.png`}
                  alt=""
                  className="object-cover"
                  fill
                  sizes="(min-width: 1280px) 40vw, 100vw"
                />
              </div>
              <div className="bg-gradient-to-r from-black to-transparent to-80% z-20 w-full h-full flex gap-1 flex-col text-2xl py-2 px-4 my-auto">
                <div className="flex flex-col my-auto">
                  <span className="text-muted-foreground text-xl">
                    {raidKey}
                  </span>
                  <span className="font-bold">
                    Tier {maxRaidTiers[raidKey as RaidName]}
                  </span>
                </div>
              </div>
            </>
          </Card>
        ))}
      </div>
    </section>
  );
}

async function UserAchievements({
  user,
}: {
  user?: User;
}): Promise<React.ReactElement> {
  const [diaries, entries] = await Promise.all([
    getDiaries(),
    getDiaryEntries(user),
  ]);
  const acceptedDiaries = entries.filter(
    (entry) => entry.status === "Accepted"
  );
  const combatAchievement = getMaxCombatAcheivement(acceptedDiaries);
  const achievementDiaries = diaries
    .filter((diary) => diary.scales.filter((scale) => !scale.diaryTime).length)
    .filter((diary) =>
      acceptedDiaries
        .map((acceptedDiary) => acceptedDiary.name)
        .includes(diary.name)
    )
    .filter((diary) => !!diary)
    .sort((diaryA, diaryB) => diaryA.name.localeCompare(diaryB.name));
  return (
    <section className="flex flex-col w-full xl:w-1/2 xl:h-80">
      <h2 className="text-2xl mb-2">Achievements</h2>
      <div className="flex flex-row items-center flex-wrap w-full gap-3">
        {achievementDiaries.map((diary) => {
          const caType = getCAForShorthand(combatAchievement?.shorthand || "");
          return (
            (diary.name !== "Combat Achievements" || combatAchievement) && (
              <Card
                key={diary.name}
                className={cn(
                  "w-full sm:w-48 h-16 flex relative rounded-lg overflow-hidden",
                  diary.name === "Combat Achievements" &&
                    combatAchievement &&
                    "pr-4"
                )}
              >
                <>
                  <div
                    className={cn(
                      "absolute inset-0",
                      diary.name === "Combat Achievements" && "right-4"
                    )}
                  >
                    <Image
                      src={`/${
                        diary.name === "Combat Achievements" &&
                        combatAchievement
                          ? getCAForShorthand(combatAchievement.shorthand || "")
                          : diary.name
                      }.png`}
                      alt=""
                      className={cn(
                        diary.name === "Combat Achievements"
                          ? "object-contain object-right"
                          : "object-cover"
                      )}
                      fill
                      sizes="(min-width: 1280px) 40vw, 100vw"
                    />
                  </div>
                  <div className="bg-background/40 z-20 w-full h-full flex">
                    <span className="my-auto ml-4 text-xl font-bold">
                      {diary.name === "Combat Achievements" && combatAchievement
                        ? `${caType} CA's`
                        : diary.name}
                    </span>
                  </div>
                </>
              </Card>
            )
          );
        })}
        {achievementDiaries.length === 0 && (
          <span className="text-2xl text-muted-foreground">
            No achievements yet...
          </span>
        )}
      </div>
    </section>
  );
}

async function UserStats({
  user,
}: {
  user?: User;
}): Promise<React.ReactElement> {
  let details;
  try {
    details = await getPlayerDetails(user?.runescapeName || "");
  } catch {
    return (
      <Alert
        variant="destructive"
        className="bg-destructive text-destructive-foreground"
      >
        <AlertCircleIcon />
        <AlertTitle>Error fetching user stats</AlertTitle>
      </Alert>
    );
  }

  const combatLevel = details?.combatLevel;
  const totalLevel = details?.latestSnapshot?.data.skills.overall.level;
  return (
    <div className="flex items-center w-full text-3xl sm:text-4xl tabular-nums">
      <div className="flex items-center w-1/2 justify-center border-r-2 border-border pr-4 mr-4">
        <div className="relative size-8 mr-2">
          <Image
            src="/combat.png"
            alt="Combat level"
            className="absolute object-contain"
            sizes="32px"
            fill
          />
        </div>
        {combatLevel}
      </div>
      <div className="flex items-center w-1/2 justify-center">
        <div className="relative size-8 mr-2">
          <Image
            src="/level.png"
            alt="Total level"
            className="absolute object-contain"
            sizes="32px"
            fill
          />
        </div>
        {totalLevel}
      </div>
    </div>
  );
}

function UserStatsLoading(): React.ReactElement {
  return (
    <div className="flex w-full max-w-[260px] h-10 items-center justify-between">
      <LoadingSpinner />
    </div>
  );
}

function NoProfileMessage({
  user,
}: {
  user: User | undefined;
}): React.ReactElement {
  return (
    <Card className="w-full max-w-xl mx-auto px-6 sm:px-8 py-6 mt-12 sm:mt-42 flex flex-col">
      <div className="flex items-center gap-4 sm:gap-6">
        <TriangleAlert aria-hidden className="size-12 sm:size-18 shrink-0 text-stability" />
        <div className="flex flex-col min-w-0">
          <h1 className="text-2xl sm:text-3xl">No Profile found</h1>
          <p className="text-muted-foreground text-lg sm:text-xl">
            Please come back after joining the clan and syncing your profile
          </p>
        </div>
      </div>
      <Button
        asChild
        className="bg-stability text-white hover:bg-stability/90 w-fit ml-auto mt-8 text-lg px-8"
      >
        <Link href={!user?.image ? "/login" : "/apply"}>
          {!user?.image ? "Login" : "Apply"}
        </Link>
      </Button>
    </Card>
  );
}

function getMaxCombatAcheivement(
  entries: DiaryApplication[]
): DiaryApplication | null {
  for (const shorthand of ["gm", "master", "elite"]) {
    const entry = entries.find(
      (e) => e.shorthand === shorthand && e.status === "Accepted"
    );
    if (entry) return entry;
  }
  return null;
}
