import { getTranslations } from "next-intl/server";
import { getSetting } from "@/lib/queries";
import { imageUrl } from "@/lib/format";
import { AdCarousel, type AdSlide } from "./AdCarousel";

type StoredBanner = { path?: string; link?: string };

export async function AdBanners({ locale, className = "" }: { locale: string; className?: string }) {
  const stored = (await getSetting<StoredBanner[]>("ad_banners")) ?? [];
  const slides: AdSlide[] = stored.flatMap((b) => {
    const src = imageUrl(b.path);
    return src ? [{ src, link: b.link ?? "" }] : [];
  });
  if (!slides.length) return null;
  const t = await getTranslations({ locale, namespace: "ads" });
  return (
    <div className={className}>
      <AdCarousel slides={slides} label={t("label")} />
    </div>
  );
}
