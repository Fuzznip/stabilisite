"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cancelDink, verificationStatus, type DinkCheck } from "./actions";
import CloseMessage from "./CloseMessage";

const POLL_MS = 2000;
const DINK_SOURCE = "https://github.com/pajlads/DinkPlugin";
const DINK_HUB = "https://runelite.net/plugin-hub/show/dink";
const noSubscribe = () => () => {};

function Code({ children }: { children: ReactNode }) {
  return <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">{children}</code>;
}

function Problem({ check }: { check: DinkCheck }) {
  const tried = check.tried;
  if (!tried) return null;
  return <p role="alert" className="rounded-md border border-destructive/50 p-3 text-destructive">
    {tried.match ? <>
      We got your code from <strong>{tried.rsn}</strong>, but you’re verifying <strong>{check.rsn}</strong>.
      Log in as {check.rsn} and type it again.
    </> : <>
      We got <Code>{tried.code}</Code> from {tried.rsn}, but that isn’t your code. Check it and type it again.
    </>}
  </p>;
}

export default function DinkStep({ check: initial }: { check: DinkCheck }) {
  const [check, setCheck] = useState(initial);
  const [state, setState] = useState<"waiting" | "verified" | "expired">("waiting");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  // Format in the browser only: the server renders in UTC, not the applicant's time zone.
  const expires = useSyncExternalStore(noSubscribe,
    () => new Date(check.expires).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }), () => "");

  useEffect(() => {
    if (state !== "waiting") return;
    const timer = setInterval(async () => {
      try {
        const result = await verificationStatus();
        if (result.status === "verified") setState("verified");
        else if (result.status === "dink" && result.rsn && result.command && result.config && result.expires)
          setCheck({ rsn: result.rsn, command: result.command, config: result.config, expires: result.expires,
            tried: result.tried });
        else if (result.status) setState("expired");
      } catch {
        // Keep polling through brief connection drops.
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [state]);

  if (state === "verified") return <>
    <h1 className="text-2xl font-bold">You’re verified!</h1>
    <p role="status">You now have Applicant access. You can turn off Dink’s chat notifications or remove
      Dink if you like.</p>
    <CloseMessage />
  </>;

  if (state === "expired") return <>
    <h1 className="text-2xl font-bold">Code expired</h1>
    <p>Your code wasn’t received in time. Start again to get a new one.</p>
    <Button className="w-full" onClick={() => window.location.assign("/verify")}>Start again</Button>
  </>;

  return <>
    <h1 className="text-2xl font-bold">Confirm your RSN in game</h1>
    <p>To keep bots out, some new accounts confirm they own their RuneScape name. You’ll send a one-time code
      for <strong>{check.rsn}</strong> from RuneLite using the Dink plugin. It takes about two minutes.</p>

    <div className="space-y-2 rounded-md border p-3 text-sm">
      <p className="font-semibold">What is Dink?</p>
      <p>Dink is a free, open-source plugin on RuneLite’s official Plugin Hub. Clans use it to post drops,
        levels and achievements to Discord. Stability uses it for clan events too, so it’s worth keeping
        once you join.</p>
    </div>

    <ol className="list-decimal space-y-4 pl-5">
      <li>
        <strong>Install{" "}
          <a className="underline" href={DINK_HUB} target="_blank" rel="noreferrer">Dink for Discord</a>.</strong>{" "}
        In RuneLite, open the Configuration panel (the wrench icon in the sidebar) and click
        <strong> Plugin Hub</strong>. Search for <strong>Dink</strong> and click <strong>Install</strong>.
      </li>
      <li>
        <strong>Load our settings.</strong>
        <Button className="my-2 block" size="sm" variant="outline" onClick={async () => {
          await navigator.clipboard.writeText(JSON.stringify(check.config));
          setCopied(true);
        }}>{copied ? "Copied!" : "Copy Dink settings"}</Button>
        Log in as <strong>{check.rsn}</strong> and type <Code>::dinkimport</Code> in the chat box. Dink reads
        the settings from your clipboard.
      </li>
      <li>
        <strong>Send your code.</strong> Type <Code>{check.command}</Code> in the chat box and press Enter.
        Nothing shows up in chat. That’s normal: RuneLite keeps <Code>::</Code> commands to itself, and
        this page updates on its own.
      </li>
    </ol>

    <Problem check={check} />
    <p role="status" className="text-sm text-muted-foreground">
      Waiting for your code…{expires && ` It expires at ${expires}.`}
    </p>

    <details className="rounded-md border p-3 text-sm">
      <summary className="cursor-pointer font-semibold">Why is this safe?</summary>
      <ul className="mt-2 list-disc space-y-2 pl-5">
        <li>The RuneLite team reviews every Plugin Hub plugin before it’s listed, and Dink’s source code is{" "}
          <a className="underline" href={DINK_SOURCE} target="_blank" rel="noreferrer">public on GitHub</a>.</li>
        <li>Our settings only turn on Dink’s chat notification for the <Code>::stabverify</Code> command.
          Nothing else you type or do is sent to us.</li>
        <li>We receive your RSN and the command you typed. Never your password, bank PIN or anything else
          from your account, and we’ll never ask for them.</li>
        <li>Only Dink’s chat notification settings change. If you already use Dink, your other
          notifications keep working.</li>
        <li>Once you’re verified you can turn off Dink’s chat notifications or remove the plugin.</li>
      </ul>
    </details>

    <Button className="w-full" variant="ghost" disabled={busy} onClick={async () => {
      setBusy(true);
      try {
        await cancelDink();
      } finally {
        window.location.assign("/verify");
      }
    }}>Use a different name</Button>
  </>;
}
