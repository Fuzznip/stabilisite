import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { getTrialSettings } from "@/lib/fetch/getTrialBoard";
import { SettingsForm } from "./_components/SettingsForm";

/** Staff choose the trial board's Discord channels, roles and reminder timings. */
export default async function TrialSettingsPage(): Promise<React.ReactElement> {
  const user = await getAuthUser();
  if (!user?.discordId) redirect("/login");

  const result = await getTrialSettings(user.discordId);
  // 409 is the backend saying this person is not staff.
  if (!result.ok && result.status === 409) notFound();

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <Link
        href="/trials"
        className="flex items-center gap-1 text-muted-foreground hover:text-foreground w-fit"
      >
        <ArrowLeft className="size-4" /> All trials
      </Link>
      <h1 className="text-3xl font-bold">Trial board settings</h1>

      {!result.ok ? (
        <Alert className="bg-muted">
          <TriangleAlert className="size-4" />
          <AlertTitle>Settings aren&apos;t available right now</AlertTitle>
          <AlertDescription>{result.error}</AlertDescription>
        </Alert>
      ) : (
        <>
          {!result.data.configured && (
            <Alert className="bg-muted">
              <TriangleAlert className="size-4" />
              <AlertTitle>The trial board hasn&apos;t been set up yet</AlertTitle>
              <AlertDescription>
                Choose its channels and roles below and save. Trials start working as soon as you
                do.
              </AlertDescription>
            </Alert>
          )}
          <SettingsForm page={result.data} />
        </>
      )}
    </div>
  );
}
