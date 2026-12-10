import { getTranslations } from "next-intl/server";
import { getSetting } from "@/lib/queries";
import { imageUrl } from "@/lib/format";
import { AdCarousel, type AdSlide } from "./AdCarousel";

type StoredBanner = { path?: string; link?: string };

const MAX_BANNERS = 3;

export async function AdBanners({ locale, className = "" }: { locale: string; className?: string }) {
  const stored = (await getSetting<StoredBanner[]>("ad_banners")) ?? [];
  const slides: AdSlide[] = stored.flatMap((b) => {
    const src = imageUrl(b.path);
    return src ? [{ src, link: b.link ?? "" }] : [];
  });
  if (slides.length < MAX_BANNERS) slides.push({ promo: true });
  const t = await getTranslations({ locale, namespace: "ads" });
  return (
    <div className={className}>
      <AdCarousel slides={slides} label={t("label")}
        promo={{ title: t("promoTitle"), body: t("promoBody"), cta: t("promoCta") }} />
    </div>
  );
}
