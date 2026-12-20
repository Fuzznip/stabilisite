import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDiaryApplications } from "@/lib/db/diary";
import { getApplications } from "@/lib/fetch/getApplications";
import {
  Application,
  DiaryApplication,
  RaidTierApplication,
  RankApplication,
} from "@/lib/types";
import { differenceInCalendarDays } from "date-fns";
import acceptApplication from "./_actions/acceptApplication";
import inviteApplication from "./_actions/inviteApplication";
import rejectApplication from "./_actions/rejectApplication";
import ClanActionButton from "./_components/ClanActionButton";
import RejectModal from "./_components/RejectModal";
import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react";
import { getCAForShorthand, getScaleDisplay } from "@/lib/utils";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import rejectDiaryApplication from "./_actions/rejectDiaryApplication";
import acceptDiaryApplication from "./_actions/acceptDiaryApplication";
import { getRaidTierApplications } from "@/lib/db/raidTier";
import { getRaids } from "@/lib/fetch/getRaids";
import rejectRaidTierApplication from "./_actions/rejectRaidTierApplication";
import acceptRaidTierApplication from "./_actions/acceptRaidTierApplication";
import RankDisplay from "@/components/RankDisplay";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from "@/components/ui/carousel";
import rejectRankApplication from "./_actions/rejectRankApplication";
import acceptRankApplication from "./_actions/acceptRankApplication";
import { getRankApplications } from "@/lib/db/rank";
import { getRanks } from "@/lib/fetch/getRanks";
import getUser from "@/lib/fetch/getUser";
import {
  ApplicationCard,
  ApplicationGrid,
  EmptyApplications,
  Field,
  PendingActions,
  ProofImage,
  Verdict,
  validProof,
} from "./_components/ApplicationCard";

const TABS = ["clan", "diary", "raids", "ranks"];

export default async function ApplicationPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}): Promise<React.ReactElement> {
  // Discord notifications link straight to a tab with ?tab=<name>.
  const { tab } = await searchParams;
  const initialTab = typeof tab === "string" && TABS.includes(tab) ? tab : "clan";

  const user = await getAuthUser();
  if (!user?.isAdmin) {
    return (
      <Alert className="w-full max-w-xl mx-auto bg-muted">
        <TriangleAlert className="size-4" />
        <AlertTitle>Page not found</AlertTitle>
        <AlertDescription>What are you trying to do?</AlertDescription>
      </Alert>
    );
  }

  const [applications, diaryApplications, raidTierApplications, rankApplications] =
    await Promise.all([
      getApplications(),
      getDiaryApplications(),
      getRaidTierApplications(),
      getRankApplications(),
    ]);

  const tabs = [
    {
      value: "clan",
      label: "Clan",
      open: applications.filter((a) => isOpen(a.status)).length,
      content: applications.length ? (
        <ClanApplications applications={sortApplications(applications)} />
      ) : null,
    },
    {
      value: "diary",
      label: "Diary",
      open: countPending(diaryApplications),
      content: diaryApplications.length ? (
        <DiaryApplications diaryApplications={sortApplications(diaryApplications)} />
      ) : null,
    },
    {
      value: "raids",
      label: "Raid Tier",
      open: countPending(raidTierApplications),
      content: raidTierApplications.length ? (
        <RaidTierApplications applications={sortApplications(raidTierApplications)} />
      ) : null,
    },
    {
      value: "ranks",
      label: "Rank",
      open: countPending(rankApplications),
      content: rankApplications.length ? (
        <RankApplications applications={sortApplications(rankApplications)} />
      ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-8 min-w-0">
      <h1 className="text-3xl font-bold">Applications</h1>
      <Tabs defaultValue={initialTab} className="min-w-0">
        <div className="overflow-x-auto -mx-1 px-1 pb-1 mb-4">
          <TabsList className="py-1 h-auto flex items-center gap-2 sm:gap-4 w-fit">
            {tabs.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="flex items-center text-base sm:text-lg"
              >
                <span>{t.label}</span>
                <Badge className="ml-2 bg-foreground text-background">{t.open}</Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {tabs.map((t) => (
          <TabsContent key={t.value} value={t.value}>
            {t.content ?? <EmptyApplications />}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function ClanApplications({
  applications,
}: {
  applications: Application[];
}): React.ReactElement {
  return (
    <ApplicationGrid>
      {applications.map((application) => {
        const id = application.id || "";
        return (
          <ApplicationCard
            key={application.id}
            name={application.runescapeName}
            date={application.date}
            footer={
              <>
                {/* Below the minimum requirements, the only option is to reject. */}
                {application.status === "Pending" && (
                  <div className="flex flex-wrap items-center justify-end gap-2 mt-2 min-h-10">
                    <RejectModal applicationId={id} rejectAction={rejectApplication} />
                    {application.meetsRequirements !== false && (
                      <ClanActionButton
                        applicationId={id}
                        action={inviteApplication}
                        label="Accept"
                        pendingLabel="Sending invitation..."
                      />
                    )}
                  </div>
                )}

                {/* Accepted and sent the invitation; waiting on the in-game invite. */}
                {application.status === "Invited" && (
                  <div className="flex flex-col items-end gap-1 mt-2">
                    <span className="text-sm text-muted-foreground">
                      Invitation sent in Discord
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-2 min-h-10">
                      <RejectModal
                        applicationId={id}
                        rejectAction={rejectApplication}
                        triggerLabel="Cancel application"
                        title="Cancel Application"
                        reasonLabel="Reason for cancelling"
                        confirmLabel="Confirm Cancellation"
                        pendingLabel="Cancelling..."
                      />
                      <ClanActionButton
                        applicationId={id}
                        action={acceptApplication}
                        label="Start trial"
                        pendingLabel="Starting trial..."
                      />
                    </div>
                  </div>
                )}

                <Verdict
                  status={application.status}
                  date={application.verdictDate}
                  reason={application.verdictReason}
                />
              </>
            }
          >
            <Field label="What is your OSRS Username?">{application.runescapeName}</Field>
            <Field label="How did you hear about us?">{application.referral}</Field>
            <Field label="Why do you want to join?">{application.reason}</Field>
            <Field label="What are your in-game goals?">{application.goals}</Field>
            <Field label="Minimum requirements">
              <ClanRequirementsCheck application={application} />
            </Field>
          </ApplicationCard>
        );
      })}
    </ApplicationGrid>
  );
}

function ClanRequirementsCheck({
  application,
}: {
  application: Application;
}): React.ReactElement {
  const levels =
    application.totalLevel != null && application.combatLevel != null
      ? `${application.totalLevel} total level, ${application.combatLevel} combat`
      : null;

  if (application.meetsRequirements === false) {
    return (
      <span className="text-red-500/80 flex items-center gap-1">
        <CircleX aria-hidden className="size-4 shrink-0" />
        Not met{levels && `: ${levels}`}
      </span>
    );
  }
  if (application.meetsRequirements === true) {
    return (
      <span className="text-green-500/80 flex items-center gap-1">
        <CircleCheck aria-hidden className="size-4 shrink-0" />
        Met{levels && `: ${levels}`}
      </span>
    );
  }
  return (
    <span className="text-muted-foreground flex items-center gap-1">
      <Info aria-hidden className="size-4 shrink-0" />
      Not checked: look the account up on the hiscores
    </span>
  );
}

function DiaryApplications({
  diaryApplications,
}: {
  diaryApplications: DiaryApplication[];
}): React.ReactElement {
  return (
    <ApplicationGrid>
      {diaryApplications.map((application) => {
        const scale = application.shorthand?.replace(/\D/g, "");
        return (
          <ApplicationCard
            key={application.id}
            name={application.runescapeName}
            date={application.date}
            footer={
              <>
                {application.status === "Pending" && (
                  <PendingActions
                    applicationId={application.id || ""}
                    rejectAction={rejectDiaryApplication}
                    acceptAction={acceptDiaryApplication}
                  />
                )}
                <Verdict
                  status={application.status}
                  date={
                    application.verdictTimestamp
                      ? new Date(application.verdictTimestamp)
                      : null
                  }
                  reason={application.verdictReason}
                />
              </>
            }
          >
            <div className="flex flex-wrap items-center gap-4">
              <Field label="Diary">
                {application.name} {getDiaryNameApplicationDetail(application)}
              </Field>
              {scale && application.time && (
                <Field label="Scale">{getScaleDisplay(scale)}</Field>
              )}
            </div>
            {application.time && <Field label="Duration">{application.time}</Field>}
            {application.party && application.party.length > 1 && (
              <Field label="Party">
                <ul className="flex flex-col">
                  {application.party.map((member, index) => (
                    <li key={`${application.id}-${index}`} className="capitalize">
                      {member}
                    </li>
                  ))}
                </ul>
              </Field>
            )}
            {validProof(application.proof) && (
              <Field label="Proof">
                <ProofImage
                  src={application.proof}
                  alt={`${application.shorthand} proof`}
                  title="Diary Proof"
                />
              </Field>
            )}
          </ApplicationCard>
        );
      })}
    </ApplicationGrid>
  );
}

async function RaidTierApplications({
  applications,
}: {
  applications: RaidTierApplication[];
}): Promise<React.ReactElement> {
  const raids = await getRaids();
  return (
    <ApplicationGrid>
      {applications.map((application) => {
        const raid = raids.find((raid) =>
          raid?.tiers.some((tier) => tier.id === application.targetRaidTierId),
        );
        const tier = raid?.tiers.find(
          (tier) => tier.id === application.targetRaidTierId,
        );
        return (
          <ApplicationCard
            key={application.id}
            name={application.runescapeName}
            date={application.date}
            footer={
              <>
                {application.status === "Pending" && (
                  <PendingActions
                    applicationId={application.id || ""}
                    rejectAction={rejectRaidTierApplication}
                    acceptAction={acceptRaidTierApplication}
                  />
                )}
                <Verdict
                  status={application.status}
                  date={application.verdictDate}
                  reason={application.verdictReason}
                />
              </>
            }
          >
            <div className="flex flex-wrap items-center gap-8">
              <Field label="Raid">{raid?.raidName}</Field>
              <Field label="Tier">{tier?.order}</Field>
            </div>
            {validProof(application.proof) && (
              <Field label="Proof">
                <ProofImage
                  src={application.proof}
                  alt={`${raid?.raidName} Tier ${tier?.order} proof for ${application.runescapeName}`}
                  title="Raid Tier Proof"
                />
              </Field>
            )}
          </ApplicationCard>
        );
      })}
    </ApplicationGrid>
  );
}

async function RankApplications({
  applications,
}: {
  applications: RankApplication[];
}): Promise<React.ReactElement> {
  const [ranks, users] = await Promise.all([
    getRanks(),
    Promise.all(applications.map((a) => getUser(a.userId!))),
  ]);
  return (
    <ApplicationGrid>
      {applications.map((application, i) => {
        const newRank = ranks.find((rank) => rank.rankName === application.rank);
        const user = users[i];
        const daysInClan = differenceInCalendarDays(
          new Date(),
          user?.joinDate || new Date(),
        );
        const clanPoints = Math.floor(user?.rankPoints || 0);
        const proofs = application.proof?.filter(validProof) ?? [];
        return (
          <ApplicationCard
            key={application.id}
            name={application.runescapeName}
            date={application.date}
            footer={
              <>
                {application.status === "Pending" && (
                  <PendingActions
                    applicationId={application.id || ""}
                    rejectAction={rejectRankApplication}
                    acceptAction={acceptRankApplication}
                  />
                )}
                <Verdict
                  status={application.status}
                  date={application.verdictDate}
                  reason={application.verdictReason}
                />
              </>
            }
          >
            <Field label="New Rank">
              <RankDisplay rank={application.rank} />
            </Field>
            <div className="flex flex-col gap-2">
              <div>
                <span className="text-sm">Requirements</span>
                <p className="text-sm text-muted-foreground">
                  All requirements for previous ranks must be met as well
                </p>
              </div>
              {newRank && newRank.rankMinimumDays > 0 && (
                <RequirementAlert
                  title="Time in Clan"
                  required={`${newRank.rankMinimumDays} days`}
                  actual={`${daysInClan} days`}
                  met={daysInClan >= newRank.rankMinimumDays}
                />
              )}
              {newRank && newRank.rankMinimumPoints > 0 && (
                <RequirementAlert
                  title="Clan Points"
                  required={`${newRank.rankMinimumPoints.toLocaleString()} points`}
                  actual={`${clanPoints.toLocaleString()} points`}
                  met={clanPoints >= newRank.rankMinimumPoints}
                />
              )}
              {newRank && newRank.rankRequirements.length > 0 && (
                <Alert>
                  <Info />
                  <AlertTitle>Account</AlertTitle>
                  <AlertDescription className="text-foreground font-semibold text-base">
                    <ul className="list-inside list-['-_']">
                      {newRank.rankRequirements.map((requirement) => (
                        <li key={requirement}>{requirement}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
            </div>
            {proofs.length > 0 && (
              <Field label="Proof">
                <Carousel className="relative w-full max-w-72 mx-auto px-1 mb-4">
                  <CarouselContent>
                    {proofs.map((src, index) => (
                      <CarouselItem key={index}>
                        <ProofImage
                          src={src}
                          alt={`Proof image ${index + 1} for ${application.runescapeName}'s ${application.rank} application`}
                          title="Rank Proof"
                        />
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  <CarouselPrevious type="button" />
                  <CarouselNext type="button" />
                </Carousel>
              </Field>
            )}
          </ApplicationCard>
        );
      })}
    </ApplicationGrid>
  );
}

function RequirementAlert({
  title,
  required,
  actual,
  met,
}: {
  title: string;
  required: string;
  actual: string;
  met: boolean;
}): React.ReactElement {
  const Icon = met ? CircleCheck : CircleX;
  return (
    <Alert role="note">
      <Info />
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0">
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription className="text-foreground font-semibold text-base">
            {required}
          </AlertDescription>
        </div>
        <div className="flex items-center gap-2 text-base font-semibold shrink-0">
          {actual}
          <Icon
            aria-label={met ? "Met" : "Not met"}
            className={met ? "text-green-500 size-8" : "text-red-500 size-8"}
          />
        </div>
      </div>
    </Alert>
  );
}

/** Still needs something from staff. "Invited" only applies to clan applications. */
function isOpen(status?: string): boolean {
  return status === "Pending" || status === "Invited";
}

function countPending(applications: { status?: string }[]): number {
  return applications.filter((a) => a.status === "Pending").length;
}

type Sortable = { status?: string; date?: Date; verdictDate?: Date | null };

/** Open applications first (oldest first), then decided ones (newest first). */
function sortApplications<T extends Sortable>(applications: T[]): T[] {
  const verdict = (a: Sortable) => a.verdictDate?.getTime() ?? 0;
  return [...applications].sort((a, b) => {
    const aOpen = isOpen(a.status);
    const bOpen = isOpen(b.status);
    if (aOpen !== bOpen) return aOpen ? -1 : 1;

    const aDate = a.date?.getTime() ?? 0;
    const bDate = b.date?.getTime() ?? 0;
    if (aDate !== bDate) return aOpen ? aDate - bDate : bDate - aDate;
    return verdict(b) - verdict(a);
  });
}

function getDiaryNameApplicationDetail(application: DiaryApplication): string {
  return application.name === "Combat Achievements"
    ? `(${getCAForShorthand(application.shorthand || "")})`
    : "";
}
