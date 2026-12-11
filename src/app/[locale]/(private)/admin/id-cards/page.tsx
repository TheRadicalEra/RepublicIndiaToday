import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { rejectIdCard } from "@/lib/actions/admin";
import { CardUpload } from "@/components/CardUpload";
import { ID_CARD_COLUMNS, cardNumber } from "@/lib/idcard";
import { formatDate, imageUrl } from "@/lib/format";
import type { IdCardProfile } from "@/lib/types";
import { FilterTabs } from "@/components/FilterTabs";
import { SubmitButton, inputCls } from "@/components/ui";
import { UserIcon } from "@/components/Icons";

const STATUSES = ["requested", "approved", "rejected"] as const;

export default async function AdminIdCards({ params, searchParams }: PageProps<"/[locale]/admin/id-cards">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status) ?? "requested";
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select(ID_CARD_COLUMNS)
    .eq("id_card_status", status).order("id_card_requested_at", { ascending: true, nullsFirst: false }).limit(200);
  const rows = (data ?? []) as IdCardProfile[];
  const paths = rows.map((r) => r.aadhaar_path).filter((p): p is string => !!p);
  const { data: signed } = paths.length
    ? await supabase.storage.from("id-documents").createSignedUrls(paths, 600)
    : { data: [] };
  const urlFor = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  const reject = (p: IdCardProfile) => (
    <form action={rejectIdCard} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={p.id} />
      <input name="note" maxLength={300} placeholder={t("admin.reason")} aria-label={t("admin.reason")}
        className={`${inputCls} !w-56 !py-1.5 !text-sm`} />
      <SubmitButton variant="danger" className="!rounded-lg !px-3 !py-1.5 !text-xs">{t("admin.reject")}</SubmitButton>
    </form>
  );

  return (
    <div>
      <FilterTabs base="/admin/id-cards" current={status === "requested" ? "" : status}
        options={[
          { value: "", label: t("idcard.st_requested") },
          { value: "approved", label: t("idcard.st_approved") },
          { value: "rejected", label: t("idcard.st_rejected") },
        ]} />
      {rows.length === 0 && <p className="rounded-2xl border border-line bg-surface p-8 text-center text-muted">{t("idcard.noRequests")}</p>}
      <ul className="space-y-3">
        {rows.map((p) => {
          const photo = imageUrl(p.photo_path);
          const aadhaar = p.aadhaar_path ? urlFor.get(p.aadhaar_path) : null;
          const facts: [string, string][] = [
            [t("idcard.idNo"), cardNumber(p.member_no)],
            [t("auth.mobile"), p.mobile],
            [t("idcard.whatsapp"), p.whatsapp],
            [t("idcard.gender"), p.gender ? t(`idcard.${p.gender}`) : ""],
            [t("idcard.dob"), p.dob ? formatDate(`${p.dob}T12:00:00Z`, locale, false) : ""],
            [t("idcard.bloodGroup"), p.blood_group],
            [t("idcard.fatherName"), p.father_name],
            [t("idcard.district"), p.district],
            [t("idcard.address"), [p.address, p.pincode].filter(Boolean).join(" - ")],
          ];
          return (
            <li key={p.id} className="grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:grid-cols-[112px_1fr]">
              <div className="relative h-36 w-28 overflow-hidden rounded-xl border border-line bg-surface-2">
                {photo ? <Image src={photo} alt={p.name} fill sizes="112px" className="object-cover" />
                  : <UserIcon className="absolute inset-0 m-auto h-10 w-10 text-muted" />}
              </div>
              <div className="min-w-0 space-y-3">
                <div>
                  <p className="font-head text-lg font-bold text-ink">{p.name}</p>
                  <p className="text-sm font-semibold text-accent">{p.designation || t("idcard.defaultDesignation")}</p>
                  {p.id_card_requested_at && <p className="text-xs text-muted">{t("idcard.requestedOn", { date: formatDate(p.id_card_requested_at, locale) })}</p>}
                </div>
                <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                  {facts.filter(([, v]) => v).map(([k, v]) => (
                    <div key={k} className="flex gap-2"><dt className="shrink-0 text-muted">{k}:</dt><dd className="font-semibold break-words text-ink">{v}</dd></div>
                  ))}
                </dl>
                {p.id_card_note && <p className="text-sm text-danger">{t("account.rejectedReason", { reason: p.id_card_note })}</p>}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {aadhaar ? (
                    <a href={aadhaar} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-brand hover:underline">{t("idcard.viewAadhaar")} ↗</a>
                  ) : <span className="text-sm text-danger">{t("idcard.noAadhaar")}</span>}
                  {photo && <a href={photo} target="_blank" rel="noopener noreferrer" download className="text-sm font-bold text-brand hover:underline">{t("idcard.downloadPhoto")} ↗</a>}
                  {p.id_card_path && <a href={`/api/id-card/file/${p.id}`} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-ok hover:underline">{t("idcard.viewUploadedCard")} ↗</a>}
                </div>
                <div className="flex flex-wrap items-start gap-4 border-t border-line pt-3">
                  <CardUpload reporterId={p.id} hasCard={!!p.id_card_path} labels={{
                    choose: t("idcard.uploadCard"), replace: t("idcard.replaceCard"), uploading: t("account.uploading"),
                    doneEmailed: t("idcard.issuedEmailed"), doneNoEmail: t("idcard.issuedNoEmail"),
                    tooBig: t("idcard.cardTooBig"), badType: t("idcard.cardType"),
                  }} />
                  {reject(p)}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
