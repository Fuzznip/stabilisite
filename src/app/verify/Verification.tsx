"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { check, finish } from "./actions";

declare global {
  interface Window {
    turnstile?: {
      render(node: HTMLElement, options: object): string;
      remove(id: string): void;
      reset(id: string): void;
    };
  }
}

type Props = { uid: string; siteKey: string; guild: string };

export default function Verification({ uid, siteKey, guild }: Props) {
  const node = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Awaited<ReturnType<typeof check>>>({});
  const [guest, setGuest] = useState(false);
  const checked = !!result.attempt;

  useEffect(() => {
    if (!ready || !node.current || checked || !window.turnstile) return;
    const id = window.turnstile.render(node.current, {
      sitekey: siteKey, action: "verify", cData: uid, size: "flexible",
      callback: (value: string) => { setToken(value); setError(""); },
      "expired-callback": () => setToken(""),
      "error-callback": () => {
        setToken("");
        setError("Security check failed. Refresh this page to try again.");
      },
    });
    widget.current = id;
    return () => window.turnstile?.remove(id);
  }, [ready, checked, siteKey, uid]);

  if (result.status) {
    const waiting = result.status === "waiting";
    return <>
      <p role="status">{waiting
        ? "Your friend has been pinged in a private Discord channel. You’ll get Guest access once they accept."
        : "You’re verified! You now have Applicant access."}</p>
      {!waiting && result.total && result.minimum && result.total < result.minimum &&
        <p>The clan requires {result.minimum} total level to join. Your total is {result.total}.</p>}
      <Button asChild className="w-full">
        <a href={`https://discord.com/channels/${guild}/${result.channel ?? ""}`}>Return to Discord</a>
      </Button>
    </>;
  }

  return <form className="space-y-5" onSubmit={async event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = result.attempt
        ? await finish(result.attempt, guest ? "Friend" : String(data.get("source")), String(data.get("friend") ?? ""))
        : await check(String(data.get("rsn")), token);
      if (response.error) setError(response.error);
      else setResult({ ...result, ...response });
    } catch {
      setError("Connection lost. Check Discord before retrying.");
    } finally {
      if (!checked && widget.current !== null) {
        setToken("");
        window.turnstile?.reset(widget.current);
      }
      setBusy(false);
    }
  }}>
    {!checked ? <>
      <label className="block">RuneScape name
        <Input className="mt-2" name="rsn" autoComplete="off" required maxLength={12} />
      </label>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
        onError={() => setError("Couldn’t load the security check. Allow challenges.cloudflare.com and refresh.")} />
      <div ref={node} />
    </> : <>
      <fieldset className="space-y-3" disabled={busy}>
        <legend className="mb-3 font-bold">How would you like to join?</legend>
        <label className="block"><input type="radio" name="path" checked={!guest} onChange={() => setGuest(false)} /> I’m looking for a clan</label>
        <label className="block"><input type="radio" name="path" checked={guest} onChange={() => setGuest(true)} /> A friend invited me as a guest</label>
      </fieldset>
      {guest ? <label className="block">Your friend’s current RuneScape name
        <Input className="my-2" name="friend" required maxLength={12} />
        <span className="text-sm text-muted-foreground">We’ll ping this clan member in a private Discord channel. They must accept before you get Guest access.</span>
      </label> : <label className="block">How did you hear about us?
        <select className="mt-2 block w-full rounded-md border bg-background p-2" name="source" required defaultValue="">
          <option value="" disabled>Choose one</option>
          {["Discord", "Reddit", "In game", "Other"].map(item => <option key={item}>{item}</option>)}
        </select>
      </label>}
    </>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <Button className="w-full" disabled={busy || (!checked && !token)}>
      {busy ? "Please wait…" : !checked ? "Verify and continue" : guest ? "Request referral" : "Join as Applicant"}
    </Button>
  </form>;
}
