import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Gujarati, Anek_Gujarati } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { ADSENSE_CLIENT, DEFAULT_SHARE_IMAGE, SITE_URL, TWITTER_HANDLE } from "@/lib/env";
import { getCategories } from "@/lib/queries";
import { Logo } from "@/components/Logo";
import { ThemeSync, ThemeToggle, themeInitScript } from "@/components/ThemeToggle";
import { LangToggle } from "@/components/LangToggle";
import { CategoryBar } from "@/components/CategoryNav";
import { BottomTabs } from "@/components/BottomTabs";
import { SiteFooter } from "@/components/SiteFooter";
import { InstallPrompt } from "@/components/InstallPrompt";
import { domGuardScript } from "@/lib/domGuard";
import { Analytics } from "@vercel/analytics/next";
import { SearchIcon, UserIcon } from "@/components/Icons";
import "../globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const gujarati = Noto_Sans_Gujarati({
  subsets: ["gujarati"], weight: "variable", variable: "--font-gujarati", display: "swap",
});
const gujaratiHead = Anek_Gujarati({
  subsets: ["gujarati"], weight: "variable", variable: "--font-gujarati-head", display: "swap", preload: false,
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#0b3d91",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "site" });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${t("name")} – ${t("tagline")}`, template: `%s | ${t("name")}` },
    description: t("description"),
    applicationName: t("name"),
    appleWebApp: { capable: true, title: "Republic India", statusBarStyle: "default" },
    formatDetection: { telephone: false },
    openGraph: { siteName: t("name"), locale: locale === "gu" ? "gu_IN" : "en_IN", type: "website", images: [DEFAULT_SHARE_IMAGE] },
    twitter: { card: "summary_large_image", site: TWITTER_HANDLE, images: [DEFAULT_SHARE_IMAGE.url] },
    icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
    other: ADSENSE_CLIENT ? { "google-adsense-account": ADSENSE_CLIENT } : undefined,
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, categories] = await Promise.all([getTranslations(), getCategories()]);
  const navLabels = { home: t("nav.home"), latest: t("nav.latest") };

  return (
    <html lang={locale} suppressHydrationWarning
      className={`${inter.variable} ${gujarati.variable} ${gujaratiHead.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: domGuardScript }} />
      </head>
      <body className="min-h-dvh pb-20 lg:pb-0">
        <NextIntlClientProvider>
          <ThemeSync />
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-brand focus:px-3 focus:py-2 focus:text-on-fill">
            {t("nav.skip")}
          </a>
          <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-3 sm:px-4">
              <Link href="/" className="shrink-0"><Logo /></Link>
              <form action={locale === "en" ? "/en/search" : "/search"} role="search"
                className="ml-auto hidden max-w-sm flex-1 md:block">
                <label className="flex items-center gap-2 rounded-full border border-line bg-surface-2 px-4 py-2 text-muted focus-within:border-brand">
                  <SearchIcon className="h-4 w-4" />
                  <span className="sr-only">{t("nav.search")}</span>
                  <input name="q" type="search" placeholder={t("search.placeholder")}
                    className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted" />
                </label>
              </form>
              <div className="ml-auto flex items-center gap-1 md:ml-2">
                <LangToggle label={t("nav.languageLabel")} text={t("nav.language")} />
                <ThemeToggle label={t("nav.theme")} />
                <Link href="/account" aria-label={t("nav.account")}
                  className="hidden h-10 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-on-fill hover:bg-brand-strong lg:inline-flex">
                  <UserIcon className="h-4 w-4" /> {t("nav.account")}
                </Link>
              </div>
            </div>
            <CategoryBar categories={categories} labels={navLabels} />
          </header>

          <div id="main">{children}</div>
          <SiteFooter labels={{
            followUs: t("nav.followUs"), about: t("nav.about"),
            contact: t("nav.contact"), becomeReporter: t("nav.becomeReporter"), team: t("nav.team"),
          }} />

          <BottomTabs labels={{
            home: t("nav.home"), categories: t("nav.categories"),
            search: t("nav.search"), account: t("nav.account"),
          }} />
          <InstallPrompt labels={{
            title: t("install.title"), body: t("install.body"),
            action: t("install.action"), dismiss: t("install.dismiss"),
          }} />
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
