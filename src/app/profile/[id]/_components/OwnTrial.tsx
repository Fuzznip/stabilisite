import { Swords } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getTrialSelf } from "@/lib/fetch/getTrialBoard";

/**
 * A trialist's own trial, shown only to them on their own profile. Trials run
 * in Discord, so this is all the site needs to tell them: how long is left and
 * who is helping.
 */
export async function OwnTrial({
  profileDiscordId,
}: {
  profileDiscordId?: string;
}): Promise<React.ReactElement | null> {
  const viewer = await getAuthUser();
  if (!viewer?.discordId || viewer.discordId !== profileDiscordId) return null;

  const self = await getTrialSelf(viewer.discordId);
  if (!self?.trial) return null;
  const { trial, people, now } = self;

  const days = Math.ceil((trial.deadline - now) / 86400);
  const left = days < 0 ? "Past its end date" : days === 0 ? "Ends today" : days === 1 ? "1 day left" : `${days} days left`;
  // Formatted on the server, so name the date in the clan's timezone.
  const ends = new Date(trial.deadline * 1000).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "America/New_York",
  });
  const volunteers = trial.volunteers.map((id) => people[id]?.name ?? "a board member");
  const helping =
    volunteers.length === 0
      ? "A trial board volunteer will introduce themselves in your Discord channel soon."
      : `${new Intl.ListFormat("en", { type: "conjunction" }).format(volunteers)} ${volunteers.length === 1 ? "is" : "are"} your trial board ${volunteers.length === 1 ? "volunteer" : "volunteers"}. Sort out a time to play with them in your Discord channel.`;

  return (
    <Card className="border-stability">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-3">
          <Swords className="size-5" />
          You&apos;re on trial
          <Badge variant="outline">{left}</Badge>
        </CardTitle>
        <CardDescription>
          {helping} Your trial ends {ends}. Only you can see this.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
