import { getTranslations } from "next-intl/server";
import { cardNumber } from "@/lib/idcard";
import { formatDate } from "@/lib/format";
import { SITE_URL } from "@/lib/env";
import type { IdCardProfile } from "@/lib/types";
import { IdCardCanvas } from "./IdCardCanvas";

export async function IdCardView({ profile, locale }: { profile: IdCardProfile; locale: string }) {
  const t = await getTranslations({ locale, namespace: "idcard" });
  const card = await getTranslations({ locale: "en", namespace: "idcard" });
  const no = cardNumber(profile.member_no);
  const version = encodeURIComponent(profile.photo_path ?? "");
  const lines = [
    { label: card("idNo"), value: no },
    { label: card("bloodGroup"), value: profile.blood_group },
    { label: card("mobile"), value: profile.mobile },
    { label: card("district"), value: profile.district || profile.city },
    { label: card("dob"), value: profile.dob ? formatDate(`${profile.dob}T12:00:00Z`, "en", false) : "" },
  ].filter((l) => l.value);
  return (
    <IdCardCanvas
      frontSrc="/api/id-card/template/front"
      backSrc="/api/id-card/template/back"
      photoSrc={profile.photo_path ? `/api/id-card/photo/${profile.id}?v=${version}` : null}
      fileBase={`id-card-${no}`}
      text={{
        name: profile.name,
        designation: profile.designation || card("defaultDesignation"),
        lines,
        footer: new URL(SITE_URL).host,
      }}
      labels={{
        front: t("frontSide"), back: t("backSide"), downloadFront: t("downloadFront"), downloadBack: t("downloadBack"),
        print: t("print"), loading: t("loading"), failed: t("failed"), hint: t("downloadHint"),
      }}
    />
  );
}
