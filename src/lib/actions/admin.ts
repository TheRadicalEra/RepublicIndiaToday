"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, isAdmin } from "@/lib/auth";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { sendApprovedEmail } from "@/lib/mail";

export type AdminState = { ok?: boolean; error?: string } | undefined;

async function adminClient() {
  const profile = await getCurrentProfile();
  if (!isAdmin(profile)) throw new Error("forbidden");
  return createClient();
}

const STATUSES = ["pending", "approved", "rejected", "suspended"] as const;

export async function setReporterStatus(form: FormData) {
  const supabase = await adminClient();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "") as (typeof STATUSES)[number];
  if (!id || !STATUSES.includes(status)) return;
  const reason = String(form.get("reason") ?? "").trim().slice(0, 500);
  const { data: before } = await supabase.from("profiles").select("status,email,name").eq("id", id).maybeSingle();
  const { error } = await supabase
    .from("profiles")
    .update({ status, rejection_reason: status === "rejected" || status === "suspended" ? reason || null : null })
    .eq("id", id);
  if (!error && status === "approved" && before && before.status !== "approved" && before.email) {
    await sendApprovedEmail(before.email, before.name).catch((e) => console.error("approval email failed:", e));
  }
  revalidatePath("/[locale]/admin", "layout");
}

export async function makeAdmin(form: FormData) {
  const supabase = await adminClient();
  const id = String(form.get("id") ?? "");
  if (!id) return;
  await supabase.from("profiles").update({ role: "admin", status: "approved" }).eq("id", id);
  revalidatePath("/[locale]/admin", "layout");
}

export async function saveCategory(_: AdminState, form: FormData): Promise<AdminState> {
  const supabase = await adminClient();
  const id = Number(form.get("id")) || null;
  const row = {
    slug: String(form.get("slug") ?? "").trim().toLowerCase(),
    name_gu: String(form.get("name_gu") ?? "").trim().slice(0, 80),
    name_en: String(form.get("name_en") ?? "").trim().slice(0, 80),
    icon: String(form.get("icon") ?? "").trim().slice(0, 8),
    sort_order: Number(form.get("sort_order")) || 0,
  };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.slug) || !row.name_gu || !row.name_en) return { error: "invalid" };
  const { error } = id
    ? await supabase.from("categories").update(row).eq("id", id)
    : await supabase.from("categories").insert(row);
  if (error) return { error: error.code === "23505" ? "slug exists" : error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteCategory(form: FormData) {
  const supabase = await adminClient();
  const id = Number(form.get("id"));
  if (!id) return;
  await supabase.from("categories").delete().eq("id", id);
  revalidatePath("/", "layout");
}

async function upsertSetting(key: string, value: unknown) {
  const supabase = await adminClient();
  const { error } = await supabase.from("site_settings").upsert({ key, value, updated_at: new Date().toISOString() });
  return error;
}

export async function savePaymentQr(_: AdminState, form: FormData): Promise<AdminState> {
  const path = String(form.get("path") ?? "").trim();
  const value = {
    path: /^(site\/)?[\w-]+\/[\w.-]+$/.test(path) ? path : null,
    amount: String(form.get("amount") ?? "").trim().slice(0, 40),
    upi_id: String(form.get("upi_id") ?? "").trim().slice(0, 80),
    note_gu: String(form.get("note_gu") ?? "").trim().slice(0, 300),
    note_en: String(form.get("note_en") ?? "").trim().slice(0, 300),
  };
  const error = await upsertSetting("payment_qr", value);
  if (error) return { error: error.message };
  revalidatePath("/[locale]/account", "page");
  return { ok: true };
}

export async function saveFeaturedSlots(_: AdminState, form: FormData): Promise<AdminState> {
  const ids = form.getAll("slot").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const error = await upsertSetting("featured_slots", [...new Set(ids)].slice(0, 4));
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveStaticPage(_: AdminState, form: FormData): Promise<AdminState> {
  const key = String(form.get("key"));
  if (key !== "about" && key !== "contact") return { error: "invalid" };
  const value = {
    title_gu: String(form.get("title_gu") ?? "").trim().slice(0, 120),
    title_en: String(form.get("title_en") ?? "").trim().slice(0, 120),
    body_gu: sanitizeArticleHtml(String(form.get("body_gu") ?? "")),
    body_en: sanitizeArticleHtml(String(form.get("body_en") ?? "")),
  };
  const error = await upsertSetting(`page_${key}`, value);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
