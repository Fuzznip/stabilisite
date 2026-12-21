import { redirect } from "next/navigation";
import { verificationStatus } from "../actions";
import Join from "./Join";

export default async function JoinPage() {
  const guild = process.env.STABILITY_GUILD_ID;
  if (!guild || !(await verificationStatus()).checked) redirect("/verify");
  return (
    <section className="mx-auto mt-8 w-full max-w-md space-y-5 rounded-xl border bg-card p-5 shadow-lg sm:p-8">
      <Join guild={guild} />
    </section>
  );
}
