import { auth, signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import Verification from "./Verification";

export default async function VerifyPage() {
  const user = (await auth())?.user;
  // The widget key is public. Preview and staging use their own widgets.
  const siteKey = process.env.TURNSTILE_SITE_KEY?.trim() ||
    (process.env.VERCEL_ENV === "production" ? "0x4AAAAAAG69sG2zGnjswbMs" : undefined);
  const guild = process.env.STABILITY_GUILD_ID;
  return (
    <section className="mx-auto mt-8 w-full max-w-md space-y-5 rounded-xl border bg-card p-5 shadow-lg sm:p-8">
      <h1 className="text-2xl font-bold">Join the Stability Discord</h1>
      {!siteKey || !guild ? (
        <p>Verification is temporarily unavailable. Please try again later.</p>
      ) : !user?.id || !user.inStabilityDiscord ? (
        <form className="space-y-4" action={async () => {
          "use server";
          await signIn("discord", { redirectTo: "/verify" });
        }}>
          <p>{user ? "Join the Stability server first, then sign in again to refresh your membership." :
            "Sign in with the Discord account you used to join the server."}</p>
          <Button className="w-full">Sign in with Discord</Button>
        </form>
      ) : (
        <>
          <p className="text-muted-foreground">Signed in as {user.name}</p>
          <Verification uid={user.id} siteKey={siteKey} guild={guild} />
        </>
      )}
    </section>
  );
}
