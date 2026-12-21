import { auth } from "@/auth";
import { apiFetch } from "@/lib/api";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { notFound } from "next/navigation";

type Attempt = Record<"created" | "discord" | "rsn" | "status" | "source" | "referrer", string | null>;

export default async function Attempts() {
  const user = await getAuthUser();
  if (!user?.isAdmin || !user.discordId || user.discordId !== (await auth())?.user?.id) notFound();
  const res = await apiFetch(`/verification/attempts?viewer=${encodeURIComponent(user.discordId)}`, { cache: "no-store" });
  if (!res.ok) return <p>Couldn’t load verification attempts.</p>;
  const rows: Attempt[] = await res.json();
  return <section className="overflow-auto rounded-lg border bg-card p-4">
    <h1 className="mb-4 text-xl font-bold">Last 100 Discord verification attempts</h1>
    <table className="w-full text-left text-sm">
      <thead><tr>{["Time (UTC)", "Discord ID", "RSN", "Status", "Source", "Referrer ID"].map(title =>
        <th className="p-2" key={title}>{title}</th>)}</tr></thead>
      <tbody>{rows.map((row, i) => <tr className="border-t" key={i}>
        {[new Date(row.created!).toISOString(), row.discord, row.rsn, row.status, row.source, row.referrer]
          .map((value, j) => <td className="p-2" key={j}>{value ?? "—"}</td>)}
      </tr>)}</tbody>
    </table>
  </section>;
}
