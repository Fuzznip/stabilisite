import Link from "next/link";
import { redirect } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getTrialBoard } from "@/lib/fetch/getTrialBoard";
import type { People, Trial, TrialBoardOverview } from "@/lib/types/trials";
import {
  ActionButton,
  AvailabilityForm,
  CapacitySelect,
  LocalTime,
} from "./_components/TrialControls";
import { NEXT_STEP, StatusBadge, daysLeft, personName } from "./_components/status";

export default async function TrialsPage(): Promise<React.ReactElement> {
  const user = await getAuthUser();
  if (!user?.discordId) redirect("/login");

  const result = await getTrialBoard(user.discordId);
  if (!result.ok) {
    return (
      <Alert className="w-full sm:w-1/2 mx-auto bg-muted">
        <TriangleAlert className="size-4" />
        <AlertTitle>Trials aren&apos;t available right now</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    );
  }
  const board = result.data;
  const onBoard = board.is_staff || board.is_volunteer;
  const current = board.my_trials.find((t) => t.status !== "closed" && t.status !== "cancelled");
  const past = board.my_trials.filter((t) => t !== current);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-bold">Trials</h1>

      {board.paused && (
        <Alert className="bg-muted">
          <TriangleAlert className="size-4" />
          <AlertTitle>The trial board is paused</AlertTitle>
          <AlertDescription>
            Staff have paused scheduling. You can still look, but changes are on hold.
          </AlertDescription>
        </Alert>
      )}

      {current && <MyTrial trial={current} board={board} />}
      {board.is_volunteer && board.volunteer && <MyAvailability board={board} />}
      {onBoard && <Queue board={board} me={user.discordId} />}
      {board.staff && <StaffPanel board={board} />}

      {past.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Your earlier trials</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {past.map((trial) => (
              <Link key={trial.id} href={`/trials/${trial.id}`} className="flex items-center gap-3">
                <span>Trial #{trial.id}</span>
                <StatusBadge trial={trial} />
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {!current && !onBoard && past.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>No trial yet</CardTitle>
            <CardDescription>
              Your trial starts when staff accept your clan application. It will show up here,
              and you&apos;ll have {board.trial_days} days to complete it.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}

function MyTrial({ trial, board }: { trial: Trial; board: TrialBoardOverview }) {
  return (
    <Card className="border-stability">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-3">
          Your trial <StatusBadge trial={trial} />
          <Badge variant="outline">{daysLeft(trial.deadline, board.now)}</Badge>
        </CardTitle>
        <CardDescription>
          {trial.status === "availability" && "Tell us when you can play so a board member can join you."}
          {trial.status === "open" && "We're matching your times with a board member. Nothing to do yet."}
          {trial.status === "proposed" && "A board member offered a time. Confirm it to book your session."}
          {trial.status === "booked" && "Your session is booked. See you there."}
          {trial.status === "review" && "Your session is done. Staff are reviewing the feedback."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-4">
        {trial.start && (
          <span>
            {trial.status === "proposed" ? "Offered: " : "Session: "}
            <strong>
              <LocalTime at={trial.start} />
            </strong>{" "}
            with {personName(board.people, trial.owner)}
          </span>
        )}
        <Button asChild>
          <Link href={`/trials/${trial.id}`}>
            {trial.status === "availability"
              ? "Set your availability"
              : trial.status === "proposed"
                ? "Review the offered time"
                : "Open your trial"}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function MyAvailability({ board }: { board: TrialBoardOverview }) {
  const me = board.volunteer!;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-3">
          Your board availability
          <Badge variant={me.active ? "default" : "secondary"}>
            {me.active ? "Taking trials" : "Not taking trials"}
          </Badge>
          <Badge variant="outline">
            {me.load} of {me.capacity} trials
          </Badge>
        </CardTitle>
        <CardDescription>
          {me.active
            ? "You'll be offered trials that match these windows. Saving replaces them."
            : "Save your availability to start being offered trials."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <AvailabilityForm
          initial={me.windows.filter(([, end]) => end > board.now)}
          submitLabel={me.active ? "Save availability" : "Save and start taking trials"}
        />
        {me.active && (
          <div>
            <ActionButton action="away" done="You won't be offered new trials." variant="outline">
              Stop taking new trials
            </ActionButton>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Queue({ board, me }: { board: TrialBoardOverview; me: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Trial queue</CardTitle>
        <CardDescription>
          Open trials, soonest deadline first. Staff decide every outcome.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {board.queue.length === 0 ? (
          <p className="text-muted-foreground">No open trials.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Trialist</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Board member</TableHead>
                <TableHead>Session</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {board.queue.map((trial) => (
                <TableRow key={trial.id}>
                  <TableCell className="font-semibold">
                    {personName(board.people, trial.applicant)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge trial={trial} />
                  </TableCell>
                  <TableCell>
                    {personName(board.people, trial.owner)}
                    {trial.owner === me && " (you)"}
                  </TableCell>
                  <TableCell>{trial.start ? <LocalTime at={trial.start} /> : "—"}</TableCell>
                  <TableCell>{daysLeft(trial.deadline, board.now)}</TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant={trial.can_pick ? "default" : "outline"}>
                      <Link href={`/trials/${trial.id}`}>{trial.can_pick ? "Pick a time" : "Open"}</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function StaffPanel({ board }: { board: TrialBoardOverview }) {
  const staff = board.staff!;
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Board members</CardTitle>
          <CardDescription>
            Anyone with the Trial Board role in Discord. Add or remove people by changing that
            role; it shows up here on its own.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {staff.volunteers.length === 0 ? (
            <p className="text-muted-foreground">Nobody holds the Trial Board role yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Taking trials</TableHead>
                  <TableHead>Holding</TableHead>
                  <TableHead>At once</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.volunteers.map((member) => (
                  <TableRow key={member.user}>
                    <TableCell className="font-semibold">
                      {personName(board.people, member.user)}
                    </TableCell>
                    <TableCell>
                      {member.active ? "Yes" : "No, has not set availability"}
                    </TableCell>
                    <TableCell>{member.load}</TableCell>
                    <TableCell>
                      <CapacitySelect user={member.user} capacity={member.capacity} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Board controls</CardTitle>
          <CardDescription>
            {staff.queued_messages} Discord{" "}
            {staff.queued_messages === 1 ? "message is" : "messages are"} waiting to be sent
            {staff.issues.length > 0 &&
              `, and ${staff.issues.length} failed. Use /board status in Discord to sort those out`}
            .
          </CardDescription>
        </CardHeader>
        <CardContent>
          {board.paused ? (
            <ActionButton action="resume" done="Trial board resumed.">
              Resume the board
            </ActionButton>
          ) : (
            <ActionButton action="pause" done="Trial board paused." variant="outline">
              Pause the board
            </ActionButton>
          )}
        </CardContent>
      </Card>

      {staff.closed.length > 0 && <ClosedTrials trials={staff.closed} people={board.people} />}
    </>
  );
}

function ClosedTrials({ trials, people }: { trials: Trial[]; people: People }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recently closed</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableBody>
            {trials.map((trial) => (
              <TableRow key={trial.id}>
                <TableCell className="font-semibold">{personName(people, trial.applicant)}</TableCell>
                <TableCell>
                  <StatusBadge trial={trial} />
                </TableCell>
                <TableCell className="text-muted-foreground">{NEXT_STEP[trial.status]}</TableCell>
                <TableCell className="text-right">
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/trials/${trial.id}`}>Open</Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
