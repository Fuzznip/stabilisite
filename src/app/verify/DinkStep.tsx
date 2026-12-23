"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cancelDink, verificationStatus, type DinkCheck } from "./actions";
import CloseMessage from "./CloseMessage";

const POLL_MS = 5000;

function Code({ children }: { children: string }) {
  return <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">{children}</code>;
}

export default function DinkStep({ check }: { check: DinkCheck }) {
  const [state, setState] = useState<"waiting" | "verified" | "expired">("waiting");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (state !== "waiting") return;
    const timer = setInterval(async () => {
      try {
        const { status } = await verificationStatus();
        if (status === "verified") setState("verified");
        else if (status && status !== "dink") setState("expired");
      } catch {
        // Keep polling through brief connection drops.
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [state]);

  if (state === "verified") return <>
    <h1 className="text-2xl font-bold">You’re verified!</h1>
    <p role="status">You now have Applicant access.</p>
    <CloseMessage />
  </>;

  if (state === "expired") return <>
    <h1 className="text-2xl font-bold">Code expired</h1>
    <p>Your code wasn’t received in time. Start again to get a new one.</p>
    <Button className="w-full" onClick={() => window.location.assign("/verify")}>Start again</Button>
  </>;

  const expires = new Date(check.expires).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return <>
    <h1 className="text-2xl font-bold">Confirm your RSN in game</h1>
    <p>To confirm you own <strong>{check.rsn}</strong>, send a code from RuneLite with the Dink plugin.</p>
    <ol className="list-decimal space-y-3 pl-5">
      <li>Install <strong>Dink</strong> from the RuneLite Plugin Hub.</li>
      <li>
        <Button size="sm" variant="outline" onClick={async () => {
          await navigator.clipboard.writeText(JSON.stringify(check.config));
          setCopied(true);
        }}>{copied ? "Copied!" : "Copy Dink settings"}</Button>
        <span className="mt-2 block">Log in as <strong>{check.rsn}</strong> and type <Code>::dinkimport</Code> in
          the chat box. This replaces your Dink chat notification settings.</span>
      </li>
      <li>Type <Code>{check.command}</Code> in the chat box. Only your client sees it.</li>
    </ol>
    <p role="status" className="text-sm text-muted-foreground">
      Waiting for your code… It expires at {expires}. This page updates on its own.
    </p>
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
