import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Settings, TriangleAlert } from "lucide-react";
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
import type { TrialBoardOverview, TrialIssue } from "@/lib/types/trials";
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
        <AlertDescription className="flex flex-col gap-3">
          {result.error}
          {/* 409: not set up yet, which staff fix on the settings page. */}
          {user.isAdmin && result.status === 409 && (
            <Button asChild size="sm" className="w-fit">
              <Link href="/trials/settings">Open settings</Link>
            </Button>
          )}
        </AlertDescription>
      </Alert>
    );
  }
  const board = result.data;
  // For the trial board and staff only. Trialists see their trial on their profile.
  if (!board.is_staff && !board.is_volunteer) notFound();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Trials</h1>
        {board.is_staff && (
          <Button asChild variant="outline" size="sm">
            <Link href="/trials/settings">
              <Settings className="size-4" /> Settings
            </Link>
          </Button>
        )}
      </div>

      {board.paused && (
        <Alert className="bg-muted">
          <TriangleAlert className="size-4" />
          <AlertTitle>The trial board is paused</AlertTitle>
          <AlertDescription>
            Staff have paused it. You can still look, but changes and Discord messages are on hold
            until staff resume it.
          </AlertDescription>
        </Alert>
      )}

      {board.staff?.bot_problem && (
        <Alert className="bg-muted">
          <TriangleAlert className="size-4" />
          <AlertTitle>The bot is holding trial messages</AlertTitle>
          <AlertDescription>
            {board.staff.bot_problem} Nothing is lost: once that is fixed in Discord, messages go
            out again by themselves within a minute.
          </AlertDescription>
        </Alert>
      )}

      {board.staff && board.staff.issues.length > 0 && <Issues board={board} />}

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
            ? "Pick one up and the trialist is told in their Discord channel, where you can then write. Arrange a time there, play, and leave a vouch."
            : "The Trial Board picks these up. You give the verdict once vouches are in."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {board.queue.length === 0 ? (
          <p className="text-muted-foreground">No open trials.</p>
        ) : (
          <Table label="Open trials">
            <TableHeader>
              <TableRow>
                <TableHead>Trialist</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Trial Board</TableHead>
                <TableHead>Time left</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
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
                            Pick up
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

const MESSAGE_KINDS: Record<string, string> = {
  card: "Card in the board's channel",
  welcome: "Welcome message",
  assigned: "Trial Board member joining announcement",
  left: "Trial Board member stepping back announcement",
  vouch: "Vouch for the staff channel",
  staff: "Notice for the staff channel",
  nudge: "Reminder",
  extended: "New end date for the trialist",
  verdict: "Verdict for the trialist",
  promoted: "Promotion announcement",
  archive: "Saving the transcript and deleting the trial channel",
};

/** Staff only: Discord messages that did not send, which hold up that trial's later messages. */
function Issues({ board }: { board: TrialBoardOverview }) {
  const issues = board.staff!.issues;
  const describe = (issue: TrialIssue) =>
    issue.status === "uncertain"
      ? `The bot can't tell whether this sent. Look in Discord for a message with the footer "Trial ${issue.trial} · delivery ${issue.id}": if it's there, drop this; if not, send it again.`
      : "This didn't send.";
  return (
    <Card>
      <CardHeader>
        <CardTitle>Messages that didn&apos;t send</CardTitle>
        <CardDescription>
          A trial&apos;s later Discord messages wait until each of these is sent again or dropped.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table label="Messages that didn't send">
          <TableBody>
            {issues.map((issue) => (
              <TableRow key={issue.id}>
                <TableCell className="font-semibold">
                  <Link href={`/trials/${issue.trial}`} className="hover:underline">
                    {issue.applicant ? personName(board.people, issue.applicant) : `Trial ${issue.trial}`}
                  </Link>
                </TableCell>
                <TableCell className="whitespace-normal">
                  <div>{MESSAGE_KINDS[issue.kind] ?? "Message"}</div>
                  <div className="text-sm text-muted-foreground">{describe(issue)}</div>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <ActionButton
                      action="recover"
                      data={{ delivery: issue.id, status: "pending" }}
                      done="Queued to send again."
                      size="sm"
                    >
                      Send again
                    </ActionButton>
                    <ActionButton
                      action="recover"
                      data={{ delivery: issue.id, status: "cancelled" }}
                      done="Dropped."
                      size="sm"
                      variant="outline"
                    >
                      Drop it
                    </ActionButton>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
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
            <Table label="Recently closed trials">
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
            within {board.days.unclaimed} days, or if there are no vouches {board.days.vouch} days in; in
            the trial channel, a nudge after {board.days.quiet} quiet days and a last call {board.days.closing} days before the trial ends.{" "}{staff.queued_messages} Discord{" "}
            {staff.queued_messages === 1 ? "message is" : "messages are"} waiting to be sent.
          </p>
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">
              {board.paused
                ? "The board is paused: nobody can join, vouch or close a trial, and no Discord messages go out."
                : "The board runs by itself, including after the bot restarts. Pausing is an emergency stop: no changes and no Discord messages until you resume."}
            </p>
            {board.paused ? (
              <ActionButton action="resume" done="Trial board resumed." className="w-fit">
                Resume the board
              </ActionButton>
            ) : (
              <ActionButton action="pause" done="Trial board paused." variant="outline" className="w-fit">
                Pause the board
              </ActionButton>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
