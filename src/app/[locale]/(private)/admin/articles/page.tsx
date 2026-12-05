import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { setArticleFlag } from "@/lib/actions/articles";
import { formatDate } from "@/lib/format";
import { FilterTabs } from "@/components/FilterTabs";
import { StatusBadge } from "@/components/StatusBadge";
import { ArticleRowActions } from "@/components/ArticleRowActions";
import { SubmitButton } from "@/components/ui";

export default async function AdminArticles({ params, searchParams }: PageProps<"/[locale]/admin/articles">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const sp = await searchParams;
  const filter = ["published", "draft", "requested"].includes(String(sp.status)) ? String(sp.status) : "";
  const supabase = await createClient();
  let q = supabase.from("articles")
    .select("id,title,slug,status,language,author_name,is_featured,is_breaking,featured_requested,updated_at")
    .order("updated_at", { ascending: false }).limit(300);
  if (filter === "requested") q = q.eq("featured_requested", true).eq("is_featured", false);
  else if (filter) q = q.eq("status", filter);
  const { data: rows } = await q;

  const flag = (id: number, name: "is_featured" | "is_breaking", on: boolean, label: string) => (
    <form action={setArticleFlag}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="flag" value={name} />
      <input type="hidden" name="value" value={String(!on)} />
      <SubmitButton variant={on ? "primary" : "secondary"} className="!rounded-full !px-3 !py-1 !text-xs">{on ? "✓ " : ""}{label}</SubmitButton>
    </form>
  );

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3">
        <FilterTabs base="/admin/articles" current={filter} options={[
          { value: "", label: t("admin.filterAll") },
          { value: "published", label: t("dashboard.published") },
          { value: "draft", label: t("dashboard.draft") },
          { value: "requested", label: t("admin.featuredRequested") },
        ]} />
        <Link href="/dashboard/new" className="mb-4 shrink-0 rounded-xl bg-brand px-4 py-2 text-sm font-bold text-on-fill">+ {t("dashboard.new")}</Link>
      </div>
      <ul className="space-y-3">
        {(rows ?? []).map((a) => (
          <li key={a.id} className="space-y-2 rounded-2xl border border-line bg-surface p-4 shadow-sm">
            <p className="font-head font-bold text-ink">{a.title}</p>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
              <StatusBadge tone={a.status}>{t(`dashboard.${a.status}`)}</StatusBadge>
              {a.featured_requested && !a.is_featured && <StatusBadge tone="pending">{t("admin.featuredRequested")}</StatusBadge>}
              <span>{t("admin.author")}: {a.author_name} · {formatDate(a.updated_at, locale)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {flag(a.id, "is_featured", a.is_featured, t("admin.markFeatured"))}
              {flag(a.id, "is_breaking", a.is_breaking, t("admin.markBreaking"))}
              <span className="mx-1 h-5 w-px bg-line" />
              <ArticleRowActions a={a} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
