import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getTrial } from "@/lib/fetch/getTrialBoard";
import {
  ActionButton,
  AvailabilityForm,
  CloseForm,
  FeedbackForm,
  LocalTime,
  SlotPicker,
} from "../_components/TrialControls";
import { NEXT_STEP, StatusBadge, daysLeft, personName } from "../_components/status";

const RECOMMENDATIONS = {
  recommend: "Recommend",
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
  const { trial, slots, feedback, people, viewer, now } = result.data;

  const open = trial.status !== "closed" && trial.status !== "cancelled";
  const ref = { id: trial.id, revision: trial.revision };
  const canSetAvailability =
    viewer.is_applicant && (trial.status === "availability" || trial.status === "open");
  const canConfirm = viewer.is_applicant && trial.status === "proposed";
  const canPick = viewer.is_volunteer && !viewer.is_applicant && trial.status === "open";
  const canReschedule =
    open &&
    trial.status !== "availability" &&
    (viewer.is_staff || viewer.is_applicant || viewer.is_owner);
  const sessionStarted = trial.start !== null && now >= trial.start;
  const canGiveFeedback = viewer.is_owner && trial.status === "booked" && sessionStarted;
  // The quick path for trials that just happen: no availability, offer or booking.
  const canLogSession = open && viewer.is_volunteer && !viewer.is_applicant && !canGiveFeedback;

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <Link href="/trials" className="flex items-center gap-1 text-muted-foreground hover:text-foreground w-fit">
        <ArrowLeft className="size-4" /> All trials
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-3 text-2xl">
            {viewer.is_applicant ? "Your trial" : `${personName(people, trial.applicant)}'s trial`}
            <StatusBadge trial={trial} />
            {open && <Badge variant="outline">{daysLeft(trial.deadline, now)}</Badge>}
          </CardTitle>
          <CardDescription>{NEXT_STEP[trial.status]}</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
          <Fact label="Trialist">{personName(people, trial.applicant)}</Fact>
          <Fact label="Board member">{personName(people, trial.owner)}</Fact>
          <Fact label="Session length">{trial.duration / 60} minutes</Fact>
          <Fact label="Trial ends">
            <LocalTime at={trial.deadline} />
          </Fact>
          {trial.start && trial.end && (
            <Fact label={trial.status === "proposed" ? "Offered time" : "Session time"}>
              <LocalTime at={trial.start} /> – <LocalTime at={trial.end} style="time" />
            </Fact>
          )}
          {trial.windows.length > 0 && (
            <Fact label="Trialist can play">
              <ul>
                {trial.windows.map(([start, end]) => (
                  <li key={start}>
                    <LocalTime at={start} /> – <LocalTime at={end} style="time" />
                  </li>
                ))}
              </ul>
            </Fact>
          )}
        </CardContent>
      </Card>

      {canConfirm && trial.start && (
        <Panel
          title="Confirm your session"
          description={`${personName(people, trial.owner)} offered this time. It isn't booked until you confirm.`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <strong>
              <LocalTime at={trial.start} />
            </strong>
            <ActionButton action="confirm" data={{ number: trial.id, revision: trial.revision }} done="Booked. See you there.">
              Confirm this time
            </ActionButton>
          </div>
          {trial.proposal_expires && (
            <p className="text-sm text-muted-foreground">
              This offer expires <LocalTime at={trial.proposal_expires} />.
            </p>
          )}
        </Panel>
      )}

      {canSetAvailability && (
        <Panel
          title={trial.status === "open" ? "Change when you can play" : "When can you play?"}
          description={`Each window needs room for a ${trial.duration / 60} minute session and must end before your trial does.`}
        >
          <AvailabilityForm
            trial={ref}
            initial={trial.windows}
            submitLabel={trial.status === "open" ? "Update availability" : "Save availability"}
          />
        </Panel>
      )}

      {canPick && (
        <Panel
          title="Offer a time"
          description="These start times fit both your availability and the trialist's."
        >
          {slots.length > 0 ? (
            <SlotPicker trial={ref} slots={slots} />
          ) : (
            <p className="text-muted-foreground">
              Nothing lines up. Either your availability doesn&apos;t overlap, you&apos;re not
              taking trials, or you&apos;re already holding as many as you can.
            </p>
          )}
        </Panel>
      )}

      {canLogSession && (
        <Panel
          title="Already did the trial?"
          description="If you just played with them, log it here. No scheduling needed; it goes straight to staff. Everyone who took part can log their own notes."
        >
          <FeedbackForm trialId={trial.id} action="log" />
        </Panel>
      )}

      {canGiveFeedback && (
        <Panel title="How did it go?" description="Send your notes to staff once the session is over.">
          <FeedbackForm trialId={trial.id} />
        </Panel>
      )}

      {viewer.is_owner && trial.status === "booked" && !sessionStarted && (
        <Panel title="Feedback" description="You can send feedback here once the session has started." />
      )}

      {viewer.is_staff && (
        <Panel title="Board member feedback" description="Visible to staff only.">
          {feedback.length === 0 ? (
            <p className="text-muted-foreground">No feedback yet.</p>
          ) : (
            feedback.map((entry) => (
              <div key={entry.created} className="flex flex-col gap-1">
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
          title="Record the outcome"
          description="Closes the trial. Ranks and Discord roles are not changed for you."
        >
          <CloseForm trialId={trial.id} />
        </Panel>
      )}

      {canReschedule && (
        <Panel
          title="Reschedule"
          description="Releases the board member and the time, and asks the trialist for new availability."
        >
          <div>
            <ActionButton
              action="reopen"
              data={{ number: trial.id, revision: trial.revision }}
              done="Released. The trialist needs to set availability again."
              variant="outline"
            >
              Release and start over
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
