import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { ReviewCard } from "@/components/ReviewCard";

const COLS = "id,role,name,mobile,email,city,status,rejection_reason,payment_screenshot_path,payment_submitted_at,created_at";

export default async function AdminHome({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const supabase = await createClient();

  const count = (q: PromiseLike<{ count: number | null }>) => q.then((r) => r.count ?? 0);
  const [pending, published, drafts, reporters, queue] = await Promise.all([
    count(supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "pending").eq("role", "reporter")),
    count(supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", "published")),
    count(supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", "draft")),
    count(supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "approved").eq("role", "reporter")),
    supabase.from("profiles").select(COLS).eq("status", "pending").eq("role", "reporter")
      .order("payment_submitted_at", { ascending: true, nullsFirst: false }).limit(100),
  ]);

  const rows = (queue.data ?? []) as Profile[];
  const paths = rows.map((r) => r.payment_screenshot_path).filter((p): p is string => !!p);
  const { data: signed } = paths.length
    ? await supabase.storage.from("payment-screenshots").createSignedUrls(paths, 600)
    : { data: [] };
  const urlFor = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  const stats = [
    [t("pendingCount"), pending], [t("reporterCount"), reporters],
    [t("publishedCount"), published], [t("draftCount"), drafts],
  ] as const;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([label, n]) => (
          <div key={label} className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
            <p className="text-xs font-semibold text-muted">{label}</p>
            <p className="mt-1 text-3xl font-extrabold text-ink tabular-nums">{n}</p>
          </div>
        ))}
      </div>
      <section>
        <h2 className="font-head mb-3 text-lg font-bold text-ink">{t("registrations")}</h2>
        {rows.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-muted">{t("noPending")}</p>
        ) : (
          <ul className="space-y-3">
            {rows.map((p) => (
              <ReviewCard key={p.id} p={p} locale={locale}
                screenshotUrl={p.payment_screenshot_path ? urlFor.get(p.payment_screenshot_path) ?? null : null} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
