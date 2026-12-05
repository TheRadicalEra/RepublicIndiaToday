import { getTranslations, setRequestLocale } from "next-intl/server";
import { RetryButton } from "./RetryButton";

export const dynamic = "force-static";

export default async function OfflinePage({ params }: PageProps<"/[locale]/offline">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("offline");
  return (
    <main className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-6 text-center">
      <div>
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-brand-soft text-3xl" aria-hidden>📡</div>
        <h1 className="font-head text-2xl font-bold text-ink">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("body")}</p>
        <RetryButton label={t("retry")} />
      </div>
    </main>
  );
}
