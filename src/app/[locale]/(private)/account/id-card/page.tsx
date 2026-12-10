import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { isAdmin, requireProfile } from "@/lib/auth";
import { getIdCardProfile } from "@/lib/idcard";
import { IdCardView } from "@/components/IdCardView";

export default async function MyIdCard({ params }: PageProps<"/[locale]/account/id-card">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const profile = await requireProfile();
  const card = await getIdCardProfile(profile.id);
  const allowed = isAdmin(profile) || profile.status === "approved";
  if (!card || !allowed || card.id_card_status !== "approved") {
    return redirect({ href: "/account#id-card", locale });
  }
  const t = await getTranslations("idcard");
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="font-head text-2xl font-bold text-ink">{t("title")}</h1>
        <Link href="/account#id-card" className="text-sm font-semibold text-brand hover:underline">← {t("back")}</Link>
      </div>
      <IdCardView profile={card} locale={locale} />
    </div>
  );
}
