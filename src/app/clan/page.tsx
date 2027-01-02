import Link from "next/link";
import { Activity, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { NotAuthorized } from "@/components/NotAuthorized";
import { getClanDashboard } from "@/lib/fetch/getClanRoster";
import getUsers from "@/lib/fetch/getUsers";
import { RosterDashboard, SyncButton, type MemberOption } from "./_components/RosterDashboard";

/**
 * Staff's view of who is in the clan in game, mirrored from Wise Old Man:
 * what needs linking, where the site and the game disagree, and what changed.
 */
export default async function ClanPage(): Promise<React.ReactElement> {
  const user = await getAuthUser();
  if (!user?.isAdmin) {
    return <NotAuthorized />;
  }

  const [dashboard, users] = await Promise.all([getClanDashboard(), getUsers()]);
  const members: MemberOption[] = (users ?? [])
    .filter((member) => member.discordId && member.runescapeName)
    .map((member) => ({ discordId: member.discordId!, name: member.runescapeName! }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold">Clan roster</h1>
          <p className="text-muted-foreground max-w-2xl">
            Who is in the clan in game, read from Wise Old Man every hour. Wise Old Man only knows
            what was last synced from the RuneLite plugin, so sync the clan in game first if this
            looks out of date.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/clan/activity"><Activity aria-hidden="true" /> Clan activity</Link>
          </Button>
          <SyncButton />
        </div>
      </div>

      {!dashboard ? (
        <Alert className="bg-muted">
          <TriangleAlert className="size-4" />
          <AlertTitle>The roster isn&apos;t available right now</AlertTitle>
          <AlertDescription>Couldn&apos;t reach the server. Please try again.</AlertDescription>
        </Alert>
      ) : dashboard.accounts.length === 0 ? (
        <Alert className="bg-muted">
          <TriangleAlert className="size-4" />
          <AlertTitle>The roster hasn&apos;t been pulled yet</AlertTitle>
          <AlertDescription>
            Use &quot;Check now&quot; to read the clan from Wise Old Man for the first time.
          </AlertDescription>
        </Alert>
      ) : (
        <RosterDashboard dashboard={dashboard} members={members} />
      )}
    </div>
  );
}
