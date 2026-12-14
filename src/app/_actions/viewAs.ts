"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { VIEW_AS_COOKIE, viewAsChoices, viewAsEnabled } from "@/lib/dev/viewAs";

/** Local development only; a no-op anywhere viewAsEnabled() is false. */
export async function setViewAs(id: string): Promise<void> {
  if (!viewAsEnabled() || !viewAsChoices().some((choice) => choice.id === id)) return;
  (await cookies()).set(VIEW_AS_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/" });
  revalidatePath("/", "layout");
}
