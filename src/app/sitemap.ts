import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { SITE_URL } from "@/lib/env";
import { publicDb } from "@/lib/supabase/public";
import { articleHref } from "@/lib/format";

export const revalidate = 21600;

const url = (href: string, locale: string) => SITE_URL + getPathname({ href, locale });
const both = (href: string) => ({ languages: { gu: url(href, "gu"), en: url(href, "en") } });

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ data: categories }, { data: articles }] = await Promise.all([
    publicDb.from("categories").select("slug"),
    publicDb.from("articles").select("id,slug,language,updated_at")
      .eq("status", "published").order("published_at", { ascending: false }).limit(5000),
  ]);

  const sections = ["/", "/latest", ...(categories ?? []).map((c) => `/category/${c.slug}`), "/p/about", "/p/contact", "/team"];
  return [
    ...sections.flatMap((href) =>
      ["gu", "en"].map((locale) => ({
        url: url(href, locale),
        changeFrequency: href === "/" || href === "/latest" ? ("hourly" as const) : ("daily" as const),
        priority: href === "/" ? 1 : 0.7,
        alternates: both(href),
      })),
    ),
    ...(articles ?? []).map((a) => ({
      url: url(articleHref(a), a.language),
      lastModified: a.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
