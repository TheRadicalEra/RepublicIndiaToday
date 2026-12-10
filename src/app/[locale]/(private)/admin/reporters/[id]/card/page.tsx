import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/lib/auth";
import { getIdCardProfile, missingCardFields } from "@/lib/idcard";
import { IdCardView } from "@/components/IdCardView";
import { Notice } from "@/components/ui";

export default async function AdminIdCard({ params }: PageProps<"/[locale]/admin/reporters/[id]/card">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const card = await getIdCardProfile(id);
  if (!card) notFound();
  const t = await getTranslations("idcard");
  const missing = missingCardFields(card);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h2 className="font-head text-lg font-bold text-ink">{t("title")}: {card.name}</h2>
        <Link href="/admin/reporters" className="text-sm font-semibold text-brand hover:underline">← {t("back")}</Link>
      </div>
      {missing.length > 0 && (
        <div className="print:hidden">
          <Notice tone="warn">{t("missing", { fields: missing.map((m) => t(`f_${m}`)).join(", ") })}</Notice>
        </div>
      )}
      <IdCardView profile={card} locale={locale} />
    </div>
  );
}
