import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getTeam } from "@/lib/queries";
import { imageUrl } from "@/lib/format";
import { alternates } from "@/lib/seo";
import type { Lang } from "@/lib/types";
import { PublicShell, SectionTitle } from "@/components/PublicShell";
import { TeamGrid } from "@/components/TeamGrid";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[locale]/team">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "team" });
  return { title: t("title"), description: t("intro"), alternates: alternates("/team", locale) };
}

export default async function TeamPage({ params }: PageProps<"/[locale]/team">) {
  const { locale: l } = await params;
  const locale = l as Lang;
  setRequestLocale(locale);
  const [t, team] = await Promise.all([getTranslations(), getTeam()]);
  const members = team.map((m) => ({
    key: m.member_no,
    name: m.name,
    designation: m.designation || t("idcard.defaultDesignation"),
    place: m.district || m.city,
    photo: imageUrl(m.photo_path),
  }));
  return (
    <PublicShell locale={locale}>
      <section className="space-y-4">
        <SectionTitle action={
          <Link href="/register" className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-on-fill hover:bg-brand-strong">
            {t("team.join")}
          </Link>
        }>
          {t("team.title")}
        </SectionTitle>
        <p className="text-muted">{t("team.intro")}</p>
        <TeamGrid members={members} searchLabel={t("team.search")} emptyLabel={t("team.empty")} />
      </section>
    </PublicShell>
  );
}
