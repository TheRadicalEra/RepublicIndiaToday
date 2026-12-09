"use server";
import { revalidateArticle, revalidateListings } from "@/lib/revalidate";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, isAdmin, canWrite } from "@/lib/auth";
import { sanitizeArticleHtml } from "@/lib/sanitize";

export type SaveState = { error?: string; ok?: boolean; id?: number; status?: string } | undefined;

const PATH_RE = /^(articles\/)?[0-9a-f-]{36}\/[\w.-]{1,80}$/i;

function refreshPublic(id: number) {
  revalidateArticle(id);
  revalidateListings();
}

export async function saveArticle(_: SaveState, form: FormData): Promise<SaveState> {
  const profile = await getCurrentProfile();
  if (!profile || !canWrite(profile)) return { error: "notApproved" };
  const admin = isAdmin(profile);

  const id = Number(form.get("id")) || null;
  const intent = String(form.get("intent") ?? "save");
  const title = String(form.get("title") ?? "").trim().slice(0, 300);
  const summary = String(form.get("summary") ?? "").trim().slice(0, 600);
  const body = sanitizeArticleHtml(String(form.get("body") ?? "")).slice(0, 200_000);
  const category_id = Number(form.get("category_id")) || null;
  const coverRaw = String(form.get("cover_image_path") ?? "").trim();
  const cover_image_path = coverRaw && PATH_RE.test(coverRaw) ? coverRaw : null;
  const featured_requested = form.get("featured_requested") === "on";

  if (title.length < 3) return { error: "title" };
  if (!category_id) return { error: "category" };

  const row: Record<string, unknown> = {
    title, summary, body, category_id, cover_image_path, featured_requested,
  };
  if (intent === "publish") row.status = "published";
  if (intent === "draft" || intent === "unpublish") row.status = "draft";
  if (admin) {
    row.is_featured = form.get("is_featured") === "on";
    row.is_breaking = form.get("is_breaking") === "on";
  }

  const supabase = await createClient();
  const wasPublished = id
    ? (await supabase.from("articles").select("status").eq("id", id).maybeSingle()).data?.status === "published"
    : false;
  const query = id
    ? supabase.from("articles").update(row).eq("id", id)
    : supabase.from("articles").insert({ ...row, language: "gu", author_id: profile.id, status: row.status ?? "draft" });
  const { data, error } = await query.select("id,status").maybeSingle();

  if (error) return { error: error.code === "42501" ? "forbidden" : error.message };
  if (!data) return { error: "forbidden" }; // RLS filtered the row: not yours, or not approved

  if (wasPublished || data.status === "published") refreshPublic(data.id);
  return { ok: true, id: data.id, status: data.status };
}

export async function setArticleStatus(form: FormData) {
  const id = Number(form.get("id"));
  const status = form.get("status") === "published" ? "published" : "draft";
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("articles").update({ status }).eq("id", id);
  refreshPublic(id);
}

export async function deleteArticle(form: FormData) {
  const id = Number(form.get("id"));
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("articles").delete().eq("id", id);
  refreshPublic(id);
}

export async function setArticleFlag(form: FormData) {
  const profile = await getCurrentProfile();
  if (!isAdmin(profile)) return;
  const id = Number(form.get("id"));
  const flag = form.get("flag");
  if (!id || (flag !== "is_featured" && flag !== "is_breaking")) return;
  const supabase = await createClient();
  await supabase.from("articles").update({ [flag]: form.get("value") === "true" }).eq("id", id);
  revalidateListings();
}
