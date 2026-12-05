import { SUPABASE_URL } from "@/lib/env";
import type { Category, Lang } from "@/lib/types";

const R2_PUBLIC_URL = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "").replace(/\/$/, "");
const encodePath = (p: string) => p.split("/").map(encodeURIComponent).join("/");

export function imageUrl(path: string | null | undefined, bucket = "article-images") {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  if (/^(articles|site)\//.test(path)) return `${R2_PUBLIC_URL}/${encodePath(path)}`;
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

export function categoryName(c: Pick<Category, "name_gu" | "name_en">, locale: string) {
  return locale === "en" ? c.name_en : c.name_gu;
}

export function articleHref(a: { id: number; slug: string }) {
  return `/news/${a.id}/${encodeURIComponent(a.slug)}`;
}

export function formatDate(iso: string | null | undefined, locale: Lang | string, withTime = true) {
  if (!iso) return "";
  return new Intl.DateTimeFormat(locale === "en" ? "en-IN" : "gu-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}
