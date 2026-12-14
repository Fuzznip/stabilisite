import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import type { TrialBoardOverview } from "@/lib/types/trials";
import { ActionButton } from "./_components/TrialControls";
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
  // For the trial board and staff only. Trialists see their trial on their profile.
  if (!board.is_staff && !board.is_volunteer) notFound();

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

      <Queue board={board} />
      {board.staff && <StaffPanel board={board} />}
    </div>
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
            Reminders: a ping here in the board&apos;s Discord channel if nobody picks a trial up
            within {board.days.unclaimed} days; in the trial channel, a nudge after{" "}
            {board.days.quiet} quiet days, another if there are no vouches {board.days.vouch} days
            in, and a last call {board.days.closing} days before the trial ends.{" "}{staff.queued_messages} Discord{" "}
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
