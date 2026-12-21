"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { check } from "./actions";

declare global {
  interface Window {
    turnstile?: {
      render(node: HTMLElement, options: object): string;
      remove(id: string): void;
    };
  }
}

export default function Turnstile({ uid, siteKey }: { uid: string; siteKey: string }) {
  const node = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!ready || !node.current || !window.turnstile) return;
    let active = true;
    let submitted = false;
    const id = window.turnstile.render(node.current, {
      sitekey: siteKey, action: "verify", cData: uid, size: "flexible",
      callback: async (token: string) => {
        if (!active || submitted) return;
        submitted = true;
        try {
          const result = await check(token);
          if (!active) return;
          if (result.error) setError(result.error);
          else window.location.replace("/verify/join");
        } catch {
          if (active) setError("Connection lost. Please try again.");
        }
      },
      "error-callback": () => setError("The security check failed. Please try again."),
    });
    return () => {
      active = false;
      window.turnstile?.remove(id);
    };
  }, [ready, siteKey, uid]);

  return <>
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      onReady={() => setReady(true)}
      onError={() => setError("Allow challenges.cloudflare.com to load the security check.")} />
    <div ref={node} />
    {error ? <p role="alert">{error} <a className="underline" href="/verify">Retry</a></p>
      : <p role="status">You’ll continue automatically once the security check passes.</p>}
  </>;
}
