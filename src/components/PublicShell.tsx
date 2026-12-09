import { getTranslations } from "next-intl/server";
import { getCategories } from "@/lib/queries";
import type { Lang } from "@/lib/types";
import { ADSENSE_CLIENT } from "@/lib/env";
import { CategorySidebar } from "./CategoryNav";
import { RightRail } from "./RightRail";

export async function PublicShell({ locale, children, railExclude }:
  { locale: Lang; children: React.ReactNode; railExclude?: number[] }) {
  const [t, categories] = await Promise.all([getTranslations({ locale, namespace: "nav" }), getCategories()]);
  return (
    <div className="mx-auto grid max-w-7xl gap-5 px-3 py-4 sm:px-4 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-6 lg:py-6 xl:grid-cols-[210px_minmax(0,1fr)_300px]">
      <CategorySidebar categories={categories} labels={{ home: t("home"), latest: t("latest") }} />
      <main className="min-w-0">{children}</main>
      <RightRail locale={locale} excludeIds={railExclude} />
      {ADSENSE_CLIENT && (
        <script async crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`} />
      )}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="font-head flex items-center gap-2 text-lg font-bold text-ink sm:text-xl">
        <span className="h-5 w-1.5 rounded-full bg-accent" aria-hidden />
        {children}
      </h2>
      {action}
    </div>
  );
}
