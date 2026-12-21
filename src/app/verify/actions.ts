"use server";

import { auth } from "@/auth";
import { apiFetch } from "@/lib/api";
import { headers } from "next/headers";

type Result = {
  error?: string;
  attempt?: number;
  total?: number;
  minimum?: number;
  status?: "verified" | "waiting";
  channel?: string;
};

async function submit(path: string, fields: object): Promise<Result> {
  const user = (await auth())?.user;
  if (!user?.id || !user.inStabilityDiscord)
    return { error: "Please sign in again with the account that joined Stability." };
  try {
    const response = await apiFetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...fields, discord_id: user.id }),
    });
    const result = await response.json();
    if (response.ok || result.error) return result;
  } catch {
    // Keep internal transport and API details off the page.
  }
  return { error: "Verification is unavailable. Please try again later." };
}

export async function check(rsn: string, token: string) {
  const ip = process.env.VERCEL
    ? (await headers()).get("x-vercel-forwarded-for")?.split(",")[0].trim()
    : undefined;
  return submit("/verification", { rsn, token, ip });
}

export async function finish(attempt: number, source: string, referrer: string) {
  return submit("/verification/finish", { attempt, source, referrer });
}
