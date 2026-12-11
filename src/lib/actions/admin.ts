"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, isAdmin } from "@/lib/auth";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { sendApprovedEmail, sendIdCardEmail } from "@/lib/mail";
import { revalidateEverything, revalidateTeam } from "@/lib/revalidate";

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
  revalidateTeam();
}

export async function makeAdmin(form: FormData) {
  const supabase = await adminClient();
  const id = String(form.get("id") ?? "");
  if (!id) return;
  await supabase.from("profiles").update({ role: "admin", status: "approved" }).eq("id", id);
  revalidatePath("/[locale]/admin", "layout");
  revalidateTeam();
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
  revalidateEverything();
  return { ok: true };
}

export async function deleteCategory(form: FormData) {
  const supabase = await adminClient();
  const id = Number(form.get("id"));
  if (!id) return;
  await supabase.from("categories").delete().eq("id", id);
  revalidateEverything();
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
  revalidatePath("/[locale]", "page");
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
  revalidatePath("/[locale]/p/[key]", "page");
  return { ok: true };
}

const MAX_AD_BANNERS = 3;

function safeAdLink(raw: string) {
  const s = raw.trim().slice(0, 500);
  if (!s) return "";
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export async function saveAdBanners(_: AdminState, form: FormData): Promise<AdminState> {
  const banners: { path: string; link: string }[] = [];
  for (let i = 0; i < MAX_AD_BANNERS; i++) {
    const path = String(form.get(`path_${i}`) ?? "").trim();
    if (!path) continue;
    if (!/^site\/[\w-]+\/[\w.-]+$/.test(path)) return { error: "invalid image" };
    const link = safeAdLink(String(form.get(`link_${i}`) ?? ""));
    if (link === null) return { error: `Banner ${i + 1}: link must start with https://` };
    banners.push({ path, link });
  }
  const error = await upsertSetting("ad_banners", banners);
  if (error) return { error: error.message };
  revalidatePath("/[locale]", "page");
  revalidatePath("/[locale]/news/[id]/[[...slug]]", "page");
  return { ok: true };
}

export async function saveTeamSettings(form: FormData) {
  const supabase = await adminClient();
  const id = String(form.get("id") ?? "");
  if (!id) return;
  const designation = String(form.get("designation") ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  await supabase.from("profiles")
    .update({ designation, show_in_team: form.get("show_in_team") === "on" })
    .eq("id", id);
  revalidatePath("/[locale]/admin", "layout");
  revalidateTeam();
}

export async function rejectIdCard(form: FormData) {
  const supabase = await adminClient();
  const id = String(form.get("id") ?? "");
  if (!id) return;
  const note = String(form.get("note") ?? "").trim().slice(0, 300);
  await supabase.from("profiles").update({ id_card_status: "rejected", id_card_note: note || null }).eq("id", id);
  revalidatePath("/[locale]/admin", "layout");
  revalidatePath("/[locale]/account", "layout");
}

export type CardUploadResult = { ok?: boolean; emailed?: boolean; error?: string };

export async function issueIdCard(id: string, path: string): Promise<CardUploadResult> {
  const supabase = await adminClient();
  if (!/^[0-9a-f-]{36}$/i.test(id) || !path.startsWith(`${id}/card-`) || path.length > 200) return { error: "invalid" };

  const { data: before } = await supabase.from("profiles").select("name,email,id_card_path").eq("id", id).maybeSingle();
  if (!before) return { error: "not found" };
  const { error } = await supabase.from("profiles")
    .update({ id_card_path: path, id_card_status: "approved", id_card_note: null })
    .eq("id", id);
  if (error) return { error: error.message };
  if (before.id_card_path && before.id_card_path !== path) {
    await supabase.storage.from("id-documents").remove([before.id_card_path]);
  }
  revalidatePath("/[locale]/admin", "layout");
  revalidatePath("/[locale]/account", "layout");

  let emailed = false;
  if (before.email) {
    const { data: file } = await supabase.storage.from("id-documents").download(path);
    if (file) {
      const ext = path.split(".").pop() ?? "pdf";
      emailed = await sendIdCardEmail(before.email, before.name, {
        filename: `press-id-card.${ext}`,
        content: Buffer.from(await file.arrayBuffer()),
        contentType: file.type || "application/pdf",
      }).catch((e) => { console.error("id card email failed:", e); return false; });
    }
  }
  return { ok: true, emailed };
}
