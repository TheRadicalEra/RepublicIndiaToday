"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type Result = { ok?: boolean; error?: string } | undefined;

export async function submitPaymentScreenshot(path: string): Promise<Result> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "auth" };
  if (typeof path !== "string" || !path.startsWith(`${user.id}/`) || path.length > 200) return { error: "path" };
  const { error } = await supabase.from("profiles").update({ payment_screenshot_path: path }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/[locale]/account", "page");
  return { ok: true };
}

export async function updateOwnProfile(_: Result, form: FormData): Promise<Result> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "auth" };
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const mobile = String(form.get("mobile") ?? "").replace(/[\s-]/g, "").slice(0, 20);
  const city = String(form.get("city") ?? "").trim().slice(0, 80);
  if (name.length < 2 || !/^(\+?91)?[6-9]\d{9}$/.test(mobile) || city.length < 2) return { error: "invalid" };
  const { error } = await supabase.from("profiles").update({ name, mobile, city }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/[locale]/account", "page");
  return { ok: true };
}
