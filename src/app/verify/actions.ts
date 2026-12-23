"use server";

import { auth } from "@/auth";
import { apiFetch } from "@/lib/api";
import { cookies, headers } from "next/headers";

export type Inviter = { id: string; name: string; display: string };
const cookieName = "discord-join-attempt";

// Flagged applicants confirm their RSN from RuneLite through Dink.
export type DinkCheck = {
  rsn: string;
  command: string;
  config: Record<string, unknown>;
  expires: string;
  // Last ::stabverify that didn't verify. match: the code was right but came from another RSN.
  tried?: { code: string; rsn: string; match: boolean };
};

type Result = {
  error?: string;
  attempt?: number;
  total?: number;
  minimum?: number;
  status?: "verified" | "waiting" | "unverified" | "ineligible" | "dink";
  checked?: boolean;
  members?: Inviter[];
} & Partial<DinkCheck>;

async function submit(path: string, fields: object): Promise<Result> {
  const user = (await auth())?.user;
  if (!user?.id)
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

async function currentAttempt() {
  return Number((await cookies()).get(cookieName)?.value) || undefined;
}

export async function verificationStatus() {
  return submit("/verification/status", { attempt: await currentAttempt() });
}

export async function check(token: string) {
  const ip = process.env.VERCEL
    ? (await headers()).get("x-vercel-forwarded-for")?.split(",")[0].trim()
    : undefined;
  const result = await submit("/verification", { token, ip });
  if (!result.attempt) return { error: result.error ?? "Verification failed. Please try again." };
  (await cookies()).set(cookieName, String(result.attempt), {
    path: "/verify", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 600,
  });
  return { error: null };
}

export async function searchInviters(query: string) {
  return submit("/verification/inviters", { attempt: await currentAttempt(), query });
}

export async function cancelDink() {
  return submit("/verification/dink/cancel", {});
}

export async function finish(path: "guest" | "applicant", value: string) {
  const fields = path === "guest" ? { source: "Friend", friend_id: value } : { source: "Applicant", rsn: value };
  return submit("/verification/finish", { attempt: await currentAttempt(), ...fields });
}
