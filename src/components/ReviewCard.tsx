import { getTranslations } from "next-intl/server";
import { setReporterStatus } from "@/lib/actions/admin";
import { formatDate } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";
import { SubmitButton, inputCls } from "./ui";

export async function ReviewCard({ p, screenshotUrl, locale }: { p: Profile; screenshotUrl: string | null; locale: string }) {
  const t = await getTranslations();
  return (
    <li className="grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:grid-cols-[180px_minmax(0,1fr)]">
      <div>
        {screenshotUrl ? (
          <a href={screenshotUrl} target="_blank" rel="noopener noreferrer" className="block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={screenshotUrl} alt={`Payment screenshot – ${p.name}`} className="max-h-72 w-full rounded-xl border border-line object-contain bg-surface-2" />
          </a>
        ) : (
          <div className="grid h-40 place-items-center rounded-xl border border-dashed border-line p-3 text-center text-xs text-muted">{t("admin.noScreenshot")}</div>
        )}
      </div>
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-bold text-ink">{p.name || "—"}</p>
          <StatusBadge tone={p.status}>{t(`account.${p.status}`)}</StatusBadge>
        </div>
        <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
          <div><dt className="inline text-muted">{t("auth.mobile")}: </dt><dd className="inline font-medium"><a href={`tel:${p.mobile}`}>{p.mobile}</a></dd></div>
          <div><dt className="inline text-muted">{t("auth.email")}: </dt><dd className="inline font-medium break-all">{p.email}</dd></div>
          <div><dt className="inline text-muted">{t("auth.city")}: </dt><dd className="inline font-medium">{p.city}</dd></div>
          {p.payment_submitted_at && <div className="text-muted">{t("admin.submittedAt", { date: formatDate(p.payment_submitted_at, locale) })}</div>}
        </dl>
        {p.rejection_reason && <p className="text-sm text-danger">{t("account.rejectedReason", { reason: p.rejection_reason })}</p>}
        <div className="flex flex-wrap items-end gap-2">
          {p.status !== "approved" && (
            <form action={setReporterStatus}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="status" value="approved" />
              <SubmitButton>✓ {t("admin.approve")}</SubmitButton>
            </form>
          )}
          {(p.status === "pending" || p.status === "approved") && (
            <form action={setReporterStatus} className="flex flex-1 flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="status" value={p.status === "pending" ? "rejected" : "suspended"} />
              <input name="reason" placeholder={t("admin.reason")} maxLength={500} className={`${inputCls} !w-auto min-w-0 flex-1 !py-2`} />
              <SubmitButton variant="danger">{p.status === "pending" ? t("admin.reject") : t("admin.suspend")}</SubmitButton>
            </form>
          )}
        </div>
      </div>
    </li>
  );
}
