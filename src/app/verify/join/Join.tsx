"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { finish, searchInviters, type Inviter } from "../actions";
import CloseMessage from "../CloseMessage";
import DinkStep from "../DinkStep";

function InviterPicker({ onSelect }: { onSelect: (member: Inviter) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Inviter[]>([]);
  const [message, setMessage] = useState("");
  const term = query.trim().replace(/^@/, "");

  useEffect(() => {
    if (term.length < 2) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const { members, error } = await searchInviters(term);
        if (!active) return;
        setResults(members ?? []);
        setMessage(error ?? (members?.length ? "" : "No matches. Try their Discord username."));
      } catch {
        if (active) setMessage("Search failed. Please try again.");
      }
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [term]);

  return <>
    <label className="block">Discord username or display name
      <Input className="mt-2" autoComplete="off" placeholder="Type at least two characters" maxLength={33}
        value={query} onChange={event => {
          const next = event.target.value;
          if (next.trim().replace(/^@/, "") !== term) {
            setResults([]);
            setMessage("Searching…");
          }
          setQuery(next);
        }} />
    </label>
    {term.length >= 2 && message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    {results.length > 0 && <ul className="divide-y rounded-md border">
      {results.map(member => <li key={member.id}>
        <button type="button" className="w-full cursor-pointer break-words p-3 text-left hover:bg-accent"
          onClick={() => onSelect(member)}>
          <strong>{member.display}</strong> <span className="text-muted-foreground">@{member.name}</span>
        </button>
      </li>)}
    </ul>}
  </>;
}

export default function Join() {
  const [path, setPath] = useState<"applicant" | "guest" | null>(null);
  const [friend, setFriend] = useState<Inviter | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof finish>>>({});

  if (result.status === "dink" && result.rsn && result.command && result.config && result.expires)
    return <DinkStep check={{ rsn: result.rsn, command: result.command, config: result.config, expires: result.expires }} />;

  if (result.status === "waiting" || result.status === "verified") {
    const waiting = result.status === "waiting";
    return <>
      <h1 className="text-2xl font-bold">{waiting ? "Referral sent" : "You’re verified!"}</h1>
      <p role="status">{waiting
        ? "Your friend has been pinged in a private Discord channel. You’ll get Guest access once they accept."
        : "You now have Applicant access."}</p>
      {!waiting && result.total && result.minimum && result.total < result.minimum &&
        <p>The clan requires {result.minimum} total level to join. Your total is {result.total}.</p>}
      <CloseMessage />
    </>;
  }

  if (!path) return <>
    <h1 className="text-2xl font-bold">How would you like to join?</h1>
    <Button className="w-full" onClick={() => setPath("applicant")}>I’m looking for a clan</Button>
    <Button className="w-full" variant="outline" onClick={() => setPath("guest")}>A friend invited me</Button>
  </>;

  const guest = path === "guest";
  return <form className="space-y-5" onSubmit={async event => {
    event.preventDefault();
    if (busy || (guest && !friend)) return;
    const value = guest ? friend!.id : String(new FormData(event.currentTarget).get("rsn"));
    setBusy(true);
    try {
      setResult(await finish(path, value));
    } catch {
      setResult({ error: "Connection lost. Check Discord before retrying." });
    } finally {
      setBusy(false);
    }
  }}>
    <h1 className="text-2xl font-bold">{guest ? "Who invited you?" : "What’s your RuneScape name?"}</h1>
    {guest ? friend ? <>
      <p>We’ll ping <strong>{friend.display} (@{friend.name})</strong> in a private Discord channel.
        They must accept before you get Guest access.</p>
      <Button type="button" variant="outline" disabled={busy}
        onClick={() => { setFriend(null); setResult({}); }}>Choose someone else</Button>
    </> : <InviterPicker onSelect={setFriend} /> : (
      <Input aria-label="RuneScape name" name="rsn" placeholder="Your RSN" required maxLength={12} autoComplete="off" />
    )}
    {result.error && <p role="alert" className="text-destructive">{result.error}</p>}
    {(!guest || friend) && <Button className="w-full" type="submit" disabled={busy}>
      {busy ? "Please wait…" : guest ? "Request referral" : "Join as Applicant"}
    </Button>}
    <Button className="w-full" variant="ghost" type="button" disabled={busy}
      onClick={() => { setPath(null); setFriend(null); setResult({}); }}>Back</Button>
  </form>;
}
