import "server-only";
import { cache } from "react";
import { publicDb } from "@/lib/supabase/public";
import type { Article, ArticleCard, Category, TeamMember } from "@/lib/types";

export const CARD_COLUMNS =
  "id,title,slug,summary,cover_image_path,published_at,author_name,is_breaking,category_id,language";

function published() {
  return publicDb.from("articles").select(CARD_COLUMNS).eq("status", "published");
}

export const getCategories = cache(async (): Promise<Category[]> => {
  const { data } = await publicDb
    .from("categories")
    .select("id,slug,name_gu,name_en,icon,sort_order")
    .order("sort_order")
    .order("id");
  return data ?? [];
});

export const getCategoryBySlug = cache(async (slug: string) => {
  const all = await getCategories();
  return all.find((c) => c.slug === slug) ?? null;
});

export async function getLatest(
  { limit = 20, offset = 0, categoryId, excludeIds = [] }:
    { limit?: number; offset?: number; categoryId?: number; excludeIds?: number[] } = {},
): Promise<ArticleCard[]> {
  let q = published();
  if (categoryId) q = q.eq("category_id", categoryId);
  if (excludeIds.length) q = q.not("id", "in", `(${excludeIds.join(",")})`);
  const { data } = await q
    .order("published_at", { ascending: false })
    .range(offset, offset + limit - 1);
  return (data as ArticleCard[]) ?? [];
}

export async function getBreaking(): Promise<ArticleCard[]> {
  const { data } = await published()
    .eq("is_breaking", true)
    .order("published_at", { ascending: false })
    .limit(8);
  return (data as ArticleCard[]) ?? [];
}

export const getSetting = cache(async <T,>(key: string): Promise<T | null> => {
  const { data } = await publicDb.from("site_settings").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? null;
});

export async function getFeatured(count = 5): Promise<ArticleCard[]> {
  const slotIds = ((await getSetting<number[]>("featured_slots")) ?? [])
    .map(Number)
    .filter(Number.isFinite);
  const picked: ArticleCard[] = [];

  if (slotIds.length) {
    const { data } = await published().in("id", slotIds);
    const byId = new Map((data as ArticleCard[] | null)?.map((a) => [a.id, a]) ?? []);
    for (const id of slotIds) {
      const a = byId.get(id);
      if (a) picked.push(a);
    }
  }
  if (picked.length < count) {
    let q = published().eq("is_featured", true);
    if (picked.length) q = q.not("id", "in", `(${picked.map((a) => a.id).join(",")})`);
    const { data } = await q.order("published_at", { ascending: false }).limit(count - picked.length);
    picked.push(...((data as ArticleCard[]) ?? []));
  }
  if (picked.length < count) {
    picked.push(
      ...(await getLatest({ limit: count - picked.length, excludeIds: picked.map((a) => a.id) })),
    );
  }
  return picked.slice(0, count);
}

export const getArticle = cache(async (id: number): Promise<Article | null> => {
  const { data } = await publicDb
    .from("articles")
    .select(
      `${CARD_COLUMNS},author_photo_path,author_id,body,status,featured_requested,is_featured,created_at,updated_at`,
    )
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();
  return (data as Article) ?? null;
});

export async function getRelated(a: Pick<Article, "id" | "category_id">, limit = 6) {
  const related = a.category_id
    ? await getLatest({ limit, categoryId: a.category_id, excludeIds: [a.id] })
    : [];
  if (related.length < limit) {
    related.push(
      ...(await getLatest({
        limit: limit - related.length,
        excludeIds: [a.id, ...related.map((r) => r.id)],
      })),
    );
  }
  return related;
}

export async function searchArticles(q: string): Promise<ArticleCard[]> {
  const term = q.trim().slice(0, 100);
  if (!term) return [];
  const { data } = await publicDb
    .rpc("search_articles", { q: term, lang: null, lim: 40 })
    .select(CARD_COLUMNS);
  return (data as ArticleCard[]) ?? [];
}

export async function getTeam(): Promise<TeamMember[]> {
  const { data } = await publicDb.rpc("team_members");
  return (data as TeamMember[] | null) ?? [];
}
