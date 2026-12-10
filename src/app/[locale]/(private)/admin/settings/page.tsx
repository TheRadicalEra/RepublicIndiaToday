import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AdBannersForm, IdCardTemplateForm, QrForm, SlotsForm, StaticPageForm } from "@/components/AdminForms";

const box = "rounded-2xl border border-line bg-surface p-5 shadow-sm";

export default async function AdminSettings({ params }: PageProps<"/[locale]/admin/settings">) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireAdmin();
  const t = await getTranslations("admin");
  const supabase = await createClient();
  const [{ data: settings }, { data: recent }] = await Promise.all([
    supabase.from("site_settings").select("key,value"),
    supabase.from("articles").select("id,title,language").eq("status", "published").order("published_at", { ascending: false }).limit(60),
  ]);
  const get = (k: string) => settings?.find((s) => s.key === k)?.value ?? null;
  return (
    <div className="space-y-5">
      <section className={box}><h2 className="font-head mb-3 text-lg font-bold">{t("paymentQr")}</h2><QrForm qr={get("payment_qr")} /></section>
      <section className={box}><h2 className="font-head mb-3 text-lg font-bold">{t("featuredSlots")}</h2><SlotsForm slots={(get("featured_slots") as number[]) ?? []} options={recent ?? []} /></section>
      <section className={box}><h2 className="font-head mb-3 text-lg font-bold">{t("adBanners")}</h2><AdBannersForm banners={(get("ad_banners") as { path: string; link: string }[]) ?? []} /></section>
      <section className={box}><h2 className="font-head mb-3 text-lg font-bold">{t("idTemplate")}</h2><IdCardTemplateForm template={get("id_card_template") as { front?: string; back?: string } | null} /></section>
      <section className={box}><h2 className="font-head mb-3 text-lg font-bold">{t("pageAbout")}</h2><StaticPageForm pageKey="about" page={get("page_about")} /></section>
      <section className={box}><h2 className="font-head mb-3 text-lg font-bold">{t("pageContact")}</h2><StaticPageForm pageKey="contact" page={get("page_contact")} /></section>
    </div>
  );
}
