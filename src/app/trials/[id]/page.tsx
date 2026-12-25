import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getTrial } from "@/lib/fetch/getTrialBoard";
import {
  ActionButton,
  CloseForm,
  ExtendForm,
  LocalTime,
  MyVouch,
  VouchForm,
} from "../_components/TrialControls";
import { daysLeft, names, outcomeLabel, personName, quietDays } from "../_components/status";

const RECOMMENDATIONS = {
  recommend: "Vouch",
  more_time: "Needs more time",
  concern: "Concern",
};

export default async function TrialPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  const user = await getAuthUser();
  if (!user?.discordId) redirect("/login");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const result = await getTrial(user.discordId, id);
  // Not yours to see and not existing look the same from outside.
  if (!result.ok) notFound();
  const { trial, vouches, people, viewer, now, me } = result.data;
  // For the trial board and staff only, like the list it belongs to.
  if (!viewer.is_staff && !viewer.is_volunteer) notFound();

  const open = trial.status === "open";
  const trialist = personName(people, trial.applicant);
  const helping = trial.volunteers.includes(me);
  const vouched = trial.vouches.includes(me);
  const onBoard = viewer.is_volunteer && !viewer.is_applicant;
  const mine = vouches.find((entry) => entry.author === me);

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <Link
        href="/trials"
        className="flex items-center gap-1 text-muted-foreground hover:text-foreground w-fit"
      >
        <ArrowLeft className="size-4" /> All trials
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-3 text-2xl">
            {viewer.is_applicant ? "Your trial" : `${trialist}'s trial`}
            {open ? (
              <Badge variant="outline">{daysLeft(trial.deadline, now)}</Badge>
            ) : (
              <Badge variant="outline">{outcomeLabel(trial)}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
          <Fact label="Started">
            <LocalTime at={trial.created} style="date" />
          </Fact>
          <Fact label="Ends">
            <LocalTime at={trial.deadline} style="date" />
          </Fact>
          <Fact label="Trial Board">
            {trial.volunteers.length > 0 ? names(people, trial.volunteers) : "Nobody yet"}
          </Fact>
          {!viewer.is_applicant && (
            <Fact label="Vouches">
              {trial.vouches.length > 0 ? names(people, trial.vouches) : "None yet"}
            </Fact>
          )}
          {!viewer.is_applicant && open && (
            <Fact label="Discord channel">
              {!trial.has_channel
                ? "None; the trialist is messaged directly"
                : trial.last_activity
                  ? `Last message ${quietDays(trial, now)} days ago`
                  : "Nobody has written yet"}
            </Fact>
          )}
        </CardContent>
      </Card>

      {!open && trial.outcome && trial.outcome !== "withdrawn" && (
        <Panel
          title={trial.outcome === "accepted" ? "Trial approved" : "Trial failed"}
          description={
            trial.outcome === "accepted"
              ? trial.promotion_pending
                ? `${trialist} becomes a Quester when the trial period ends. Staff are pinged in Discord then to set the in-game rank.`
                : `The trial period has ended and ${trialist} was promoted to Quester, unless they had already left the clan or changed rank. Staff were told in Discord either way.`
              : `${trialist} was told why and removed from the clan on the site and in Discord.`
          }
        >
          {trial.closed_at && (
            <Fact label="Verdict given">
              <LocalTime at={trial.closed_at} />
            </Fact>
          )}
          {trial.promotion_pending && (
            <Fact label="Becomes a Quester">
              <LocalTime at={trial.deadline} />
            </Fact>
          )}
          {trial.reason && (
            <Fact label="Reason given to the trialist">
              <span className="whitespace-pre-wrap">{trial.reason}</span>
            </Fact>
          )}
          {trial.has_channel && (
            <Fact label="Discord channel">
              {trial.archive_at ? (
                <>
                  Open for closing words until <LocalTime at={trial.archive_at} />, then saved to
                  transcripts and deleted
                </>
              ) : trial.promotion_pending ? (
                "Stays open until 24 hours after the promotion"
              ) : (
                "Saved to transcripts and deleted"
              )}
            </Fact>
          )}
        </Panel>
      )}

      {viewer.is_staff && trial.undoable && (
        <Panel
          title="Gave the wrong verdict?"
          description={
            trial.outcome === "accepted"
              ? `Until ${trialist} is promoted, you can take the approval back. The trial opens again as it was, and if they were already told they were approved, they're told it was a mistake.`
              : "Takes the withdrawal back. The trial opens again as it was."
          }
        >
          <div>
            <ActionButton
              action="undo"
              data={{ number: trial.id }}
              done="Verdict undone. The trial is open again."
              variant="outline"
            >
              Undo verdict
            </ActionButton>
          </div>
        </Panel>
      )}

      {open && onBoard && !helping && (
        <Panel
          title="Help with this trial"
          description={`${trialist} is told in their Discord channel that you'll be helping with their trial, and you can then write in it. Work out a time together there.`}
        >
          <div>
            <ActionButton
              action="join"
              data={{ number: trial.id }}
              done={`You're on it. Say hello to ${trialist} in their channel.`}
            >
              Pick up
            </ActionButton>
          </div>
        </Panel>
      )}

      {open && onBoard && !vouched && (
        <Panel
          title="How did it go?"
          description={
            helping
              ? "Once you've played together, tell staff what you saw."
              : "Already played with them? You can vouch without picking the trial up first; the trialist isn't told."
          }
        >
          <VouchForm trialId={trial.id} />
        </Panel>
      )}

      {open && onBoard && vouched && (
        <Panel
          title="You've vouched"
          description="Staff and the Trial Board can read your notes; the trialist can't. If you change them, staff are sent the new version."
        >
          {mine && <MyVouch trialId={trial.id} vouch={mine} labels={RECOMMENDATIONS} />}
        </Panel>
      )}

      {!viewer.is_applicant && (viewer.is_staff || onBoard) && (
        <Panel
          title="What the board said"
          description="Visible to staff and the Trial Board, never the trialist. Seen something different? Leave your own vouch."
        >
          {vouches.length === 0 ? (
            <p className="text-muted-foreground">No vouches yet.</p>
          ) : (
            vouches.map((entry) => (
              <div key={entry.author} className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong>{personName(people, entry.author)}</strong>
                  <Badge variant={entry.recommendation === "recommend" ? "default" : "secondary"}>
                    {RECOMMENDATIONS[entry.recommendation]}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    <LocalTime at={entry.created} />
                  </span>
                </div>
                <p className="whitespace-pre-wrap">{entry.notes}</p>
              </div>
            ))
          )}
        </Panel>
      )}

      {viewer.is_staff && open && (
        <Panel
          title="Give them more time"
          description={
            trial.deadline <= now
              ? `This trial has reached its end date. Extra days count from today, and ${trialist} is told the new date in Discord.`
              : `Extra days are added to the current end date, and ${trialist} is told the new date in Discord.`
          }
        >
          <ExtendForm trialId={trial.id} deadline={trial.deadline} now={now} />
        </Panel>
      )}

      {viewer.is_staff && open && (
        <Panel
          title="Give the verdict"
          description="Ends the trial now. The trialist is told in Discord, and their rank and channel follow from the verdict."
        >
          <CloseForm trialId={trial.id} trialist={trialist} />
        </Panel>
      )}

      {open && helping && !vouched && (
        <Panel
          title="Can't do it after all?"
          description="You can still read their channel but no longer write in it, and they're told you've stepped back."
        >
          <div>
            <ActionButton
              action="leave"
              data={{ number: trial.id }}
              done="You've stepped back from this trial."
              variant="outline"
            >
              Step back
            </ActionButton>
          </div>
        </Panel>
      )}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span>{children}</span>
    </div>
  );
}

function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {children && <CardContent className="flex flex-col gap-3">{children}</CardContent>}
    </Card>
  );
}
