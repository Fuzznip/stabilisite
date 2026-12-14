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
import type { Trial, TrialBoardOverview } from "@/lib/types/trials";
import { ActionButton, LocalTime } from "./_components/TrialControls";
import { StatusBadge, daysLeft, names, personName } from "./_components/status";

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
  const mine = board.my_trials.find((t) => t.status === "open");

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-bold">Trials</h1>

      {board.paused && (
        <Alert className="bg-muted">
          <TriangleAlert className="size-4" />
          <AlertTitle>The trial board is paused</AlertTitle>
          <AlertDescription>
            Staff have paused it. You can still look, but changes are on hold.
          </AlertDescription>
        </Alert>
      )}

      {mine && <MyTrial trial={mine} board={board} />}
      {onBoard && <Queue board={board} />}
      {board.staff && <StaffPanel board={board} />}

      {!mine && !onBoard && (
        <Card>
          <CardHeader>
            <CardTitle>No trial yet</CardTitle>
            <CardDescription>
              Your trial starts when staff accept your clan application, and runs for{" "}
              {board.days.trial} days. Everything happens in your application channel in Discord.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}

/** Trialists do everything in Discord; this is just a reassuring summary. */
function MyTrial({ trial, board }: { trial: Trial; board: TrialBoardOverview }) {
  return (
    <Card className="border-stability">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-3">
          Your trial <Badge variant="outline">{daysLeft(trial.deadline, board.now)}</Badge>
        </CardTitle>
        <CardDescription>
          {trial.volunteers.length > 0
            ? `${names(board.people, trial.volunteers)} ${trial.volunteers.length === 1 ? "is" : "are"} helping with your trial. Sort out a time with them in your Discord channel.`
            : "A trial board volunteer will introduce themselves in your Discord channel soon."}{" "}
          It ends <LocalTime at={trial.deadline} style="date" />.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}

function Queue({ board }: { board: TrialBoardOverview }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Open trials</CardTitle>
        <CardDescription>
          {board.is_volunteer
            ? "Pick one up and the trialist is told in their Discord channel, which you are then added to. Arrange a time there, play, and leave a vouch."
            : "Trial board members pick these up. You record the outcome once vouches are in."}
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
                <TableHead>Volunteers</TableHead>
                <TableHead>Time left</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {board.queue.map((trial) => {
                const helping = trial.volunteers.includes(board.me);
                const own = trial.applicant === board.me;
                return (
                  <TableRow key={trial.id}>
                    <TableCell className="font-semibold">
                      {personName(board.people, trial.applicant)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge trial={trial} now={board.now} quietAfter={board.days.quiet} />
                    </TableCell>
                    <TableCell>
                      {trial.volunteers.length > 0 ? names(board.people, trial.volunteers) : "—"}
                    </TableCell>
                    <TableCell>{daysLeft(trial.deadline, board.now)}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        {board.is_volunteer && !helping && !own && (
                          <ActionButton
                            action="join"
                            data={{ number: trial.id }}
                            done={`You're on it. Say hello to ${personName(board.people, trial.applicant)} in their channel.`}
                            size="sm"
                          >
                            Volunteer
                          </ActionButton>
                        )}
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/trials/${trial.id}`}>
                            {helping && !trial.vouches.includes(board.me) ? "Vouch" : "Open"}
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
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
      {staff.closed.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recently closed</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableBody>
                {staff.closed.map((trial) => (
                  <TableRow key={trial.id}>
                    <TableCell className="font-semibold">
                      {personName(board.people, trial.applicant)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge trial={trial} now={board.now} quietAfter={board.days.quiet} />
                    </TableCell>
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
      )}

      <Card>
        <CardHeader>
          <CardTitle>Trial board</CardTitle>
          <CardDescription>
            Anyone with the Trial Board role in Discord. Add or remove people by changing that
            role; it shows up here on its own.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p>{staff.members.length > 0 ? names(board.people, staff.members) : "Nobody holds the role yet."}</p>
          <p className="text-sm text-muted-foreground">
            Reminders: a nudge after {board.days.quiet} quiet days in a trial channel, another if
            there are no vouches {board.days.vouch} days in, and a last call {board.days.closing}{" "}
            days before a trial ends. {staff.queued_messages} Discord{" "}
            {staff.queued_messages === 1 ? "message is" : "messages are"} waiting to be sent
            {staff.issues.length > 0 &&
              `, and ${staff.issues.length} failed (use /board status in Discord to sort those out)`}
            .
          </p>
          <div>
            {board.paused ? (
              <ActionButton action="resume" done="Trial board resumed.">
                Resume the board
              </ActionButton>
            ) : (
              <ActionButton action="pause" done="Trial board paused." variant="outline">
                Pause the board
              </ActionButton>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
