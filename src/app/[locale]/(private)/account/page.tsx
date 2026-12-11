import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireProfile, isAdmin } from "@/lib/auth";
import { logout } from "@/lib/actions/auth";
import { getSetting } from "@/lib/queries";
import { imageUrl } from "@/lib/format";
import { PaymentUpload } from "@/components/PaymentUpload";
import { ProfileForm } from "@/components/ProfileForm";
import { PhotoUpload } from "@/components/PhotoUpload";
import { StatusBadge } from "@/components/StatusBadge";
import { IdCardForm } from "@/components/IdCardForm";
import { getIdCardProfile } from "@/lib/idcard";
import { Notice, SubmitButton } from "@/components/ui";

type Qr = { path: string | null; amount?: string; upi_id?: string; note_gu?: string; note_en?: string };

export default async function AccountPage({ params }: PageProps<"/[locale]/account">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const profile = await requireProfile();
  const t = await getTranslations();
  const admin = isAdmin(profile);
  const s = profile.status;
  const needsPayment = !admin && (s === "pending" || s === "rejected");
  const qr = needsPayment ? await getSetting<Qr>("payment_qr") : null;
  const qrUrl = imageUrl(qr?.path);
  const note = locale === "en" ? qr?.note_en : qr?.note_gu;
  const card = await getIdCardProfile(profile.id);
  const canRequest = admin || s === "approved";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-head text-2xl font-bold text-ink">{t("account.title")}</h1>
          <p className="text-sm text-muted">{profile.name} · {profile.email}</p>
        </div>
        <form action={logout}><SubmitButton variant="ghost">{t("auth.logout")}</SubmitButton></form>
      </div>

      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <span className="text-sm font-semibold text-muted">{t("account.status")}:</span>
          <StatusBadge tone={s}>{admin ? "Admin" : t(`account.${s}`)}</StatusBadge>
        </div>
        {admin ? (
          <div className="flex flex-wrap gap-2">
            <Link href="/admin" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-on-fill">{t("account.goAdmin")}</Link>
            <Link href="/dashboard" className="rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-ink">{t("account.goDashboard")}</Link>
          </div>
        ) : s === "approved" ? (
          <div className="space-y-3">
            <Notice tone="ok">{t("account.approvedBody")}</Notice>
            <Link href="/dashboard" className="inline-block rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-on-fill">{t("account.goDashboard")}</Link>
          </div>
        ) : s === "suspended" ? (
          <Notice tone="error">{t("account.suspendedBody")}</Notice>
        ) : s === "rejected" ? (
          <Notice tone="error">
            {t("account.rejectedBody")}
            {profile.rejection_reason && <span className="mt-1 block font-semibold">{t("account.rejectedReason", { reason: profile.rejection_reason })}</span>}
          </Notice>
        ) : profile.payment_screenshot_path ? (
          <Notice tone="info">{t("account.pendingWithScreenshot")}</Notice>
        ) : (
          <Notice tone="warn">{t("account.pendingNoScreenshot")}</Notice>
        )}
      </section>

      {needsPayment && (
        <section className="grid gap-5 rounded-2xl border border-line bg-surface p-5 shadow-sm md:grid-cols-2">
          <div>
            <h2 className="font-head mb-3 text-lg font-bold text-ink">{t("account.payTitle")}</h2>
            {qrUrl ? (
              <div className="space-y-2">
                <div className="relative mx-auto aspect-square w-full max-w-64 overflow-hidden rounded-xl border border-line bg-white">
                  <Image src={qrUrl} alt="Payment QR code" fill sizes="256px" className="object-contain p-2" />
                </div>
                {qr?.amount && <p className="text-center font-bold text-ink">{t("account.amount", { amount: qr.amount })}</p>}
                {qr?.upi_id && <p className="text-center text-sm text-muted">{t("account.upi", { upi: qr.upi_id })}</p>}
                {note && <p className="text-center text-sm text-muted">{note}</p>}
              </div>
            ) : (
              <Notice tone="warn">{t("account.qrMissing")}</Notice>
            )}
          </div>
          <div>
            <h2 className="font-head mb-3 text-lg font-bold text-ink">{t("account.uploadTitle")}</h2>
            <PaymentUpload userId={profile.id} hasExisting={!!profile.payment_screenshot_path} />
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
        <h2 className="font-head mb-3 text-lg font-bold text-ink">{t("account.profile")}</h2>
        <div className="mb-4">
          <p className="mb-2 text-sm font-semibold text-muted">{t("account.photo")}</p>
          <PhotoUpload current={imageUrl(profile.photo_path)} />
        </div>
        <ProfileForm name={profile.name} mobile={profile.mobile} city={profile.city} />
      </section>

      {card && (
        <section id="id-card" className="scroll-mt-24 rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <h2 className="font-head mb-1 text-lg font-bold text-ink">{t("idcard.title")}</h2>
          {!canRequest ? (
            <Notice tone="info">{t("idcard.afterApproval")}</Notice>
          ) : card.id_card_status === "approved" ? (
            <div className="flex flex-wrap items-center gap-3">
              <Notice tone="ok">{t("idcard.ready")}</Notice>
              {card.id_card_path && (
                <a href={`/api/id-card/file/${profile.id}?download`} className="rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-on-fill hover:bg-brand-strong">
                  {t("idcard.open")}
                </a>
              )}
            </div>
          ) : card.id_card_status === "requested" ? (
            <Notice tone="info">{t("idcard.requested")}</Notice>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted">{t("idcard.intro")}</p>
              {card.id_card_status === "rejected" && (
                <Notice tone="error">
                  {t("idcard.rejected")}
                  {card.id_card_note && <span className="mt-1 block font-semibold">{t("account.rejectedReason", { reason: card.id_card_note })}</span>}
                </Notice>
              )}
              {!card.photo_path && <Notice tone="warn">{t("idcard.needPhoto")}</Notice>}
              <IdCardForm d={card} userId={profile.id} />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
