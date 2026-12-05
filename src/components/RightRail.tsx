import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getLatest } from "@/lib/queries";
import type { Lang } from "@/lib/types";
import { MiniCard } from "./NewsCard";

export async function RightRail({ locale, excludeIds = [] }: { locale: Lang; excludeIds?: number[] }) {
  const [t, latest] = await Promise.all([
    getTranslations({ locale }),
    getLatest({ limit: 6, excludeIds }),
  ]);
  return (
    <aside className="sticky top-20 hidden space-y-4 xl:block">
      {latest.length > 0 && (
        <section className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
          <h2 className="font-head mb-1 flex items-center gap-2 text-base font-bold text-ink">
            <span className="h-4 w-1 rounded-full bg-accent" /> {t("news.latest")}
          </h2>
          <ol className="divide-y divide-line">
            {latest.map((a, i) => <MiniCard key={a.id} article={a} locale={locale} index={i + 1} />)}
          </ol>
        </section>
      )}
      <section className="rounded-2xl bg-gradient-to-br from-brand to-brand-strong p-5 text-on-fill shadow-sm">
        <p className="font-head text-lg font-bold">{t("nav.becomeReporter")}</p>
        <p className="mt-1 text-sm text-on-fill/80">{t("auth.registerIntro")}</p>
        <Link href="/register" className="mt-3 inline-block rounded-lg bg-surface px-4 py-2 text-sm font-bold text-brand hover:opacity-90">
          {t("auth.register")}
        </Link>
      </section>
    </aside>
  );
}

