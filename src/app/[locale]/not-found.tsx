import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations();
  return (
    <main className="mx-auto grid min-h-[50vh] max-w-md place-items-center px-6 text-center">
      <div>
        <p className="font-head text-6xl font-extrabold text-brand/30">404</p>
        <p className="mt-2 text-muted">{t("news.noArticles")}</p>
        <Link href="/" className="mt-5 inline-block rounded-full bg-brand px-6 py-2.5 font-semibold text-on-fill">{t("nav.home")}</Link>
      </div>
    </main>
  );
}
