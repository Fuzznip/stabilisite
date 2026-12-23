import { auth, signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import { redirect } from "next/navigation";
import { verificationStatus } from "./actions";
import CloseMessage from "./CloseMessage";
import DinkStep from "./DinkStep";
import Turnstile from "./Turnstile";

export default async function VerifyPage() {
  const user = (await auth())?.user;
  // The widget key is public. Preview and staging use their own widgets.
  const siteKey = process.env.TURNSTILE_SITE_KEY?.trim() ||
    (process.env.VERCEL_ENV === "production" ? "0x4AAAAAAG69sG2zGnjswbMs" : undefined);
  const guild = process.env.STABILITY_GUILD_ID;
  const state = user?.id ? await verificationStatus() : null;
  if (state?.checked) redirect("/verify/join");
  if (state?.status === "dink" && state.rsn && state.command && state.config && state.expires) return (
    <section className="mx-auto mt-8 w-full max-w-md space-y-5 rounded-xl border bg-card p-5 shadow-lg sm:p-8">
      <DinkStep check={{ rsn: state.rsn, command: state.command, config: state.config, expires: state.expires, tried: state.tried }} />
    </section>
  );
  const verified = state?.status === "verified";
  const waiting = state?.status === "waiting";
  return (
    <section className="mx-auto mt-8 w-full max-w-md space-y-5 rounded-xl border bg-card p-5 shadow-lg sm:p-8">
      <h1 className="text-2xl font-bold">{verified ? "You’re already verified!" :
        waiting ? "Waiting for your friend" : "Join the Stability Discord"}</h1>
      {user?.id && <p className="text-muted-foreground">Signed in as {user.name}</p>}
      {verified || waiting ? (
        <>
          {waiting && <p>Your referral is pending. You’ll get Guest access once your friend accepts.</p>}
          <CloseMessage />
        </>
      ) : !user?.id || state?.status === "ineligible" ? (
        <form className="space-y-4" action={async () => {
          "use server";
          await signIn("discord", { redirectTo: "/verify" });
        }}>
          <p>{user ? "Join the Stability server first, then sign in again to refresh your membership." :
            "Sign in with the Discord account you used to join the server."}</p>
          <Button className="w-full">Sign in with Discord</Button>
        </form>
      ) : !siteKey || !guild || state?.status !== "unverified" ? (
        <p role="alert">{state?.error ?? "Verification is temporarily unavailable. Please try again later."}</p>
      ) : (
        <Turnstile uid={user.id} siteKey={siteKey} />
      )}
    </section>
  );
}
