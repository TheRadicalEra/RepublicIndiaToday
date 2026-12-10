"use client";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { saveAdBanners, saveIdCardTemplate, saveCategory, savePaymentQr, saveFeaturedSlots, saveStaticPage, type AdminState } from "@/lib/actions/admin";
import type { Category } from "@/lib/types";
import { imageUrl } from "@/lib/format";
import { ImagePicker } from "./ImageUpload";
import { RichEditor } from "./RichEditor";
import { Field, Notice, SubmitButton, inputCls } from "./ui";

function Status({ s }: { s: AdminState }) {
  const t = useTranslations("admin");
  if (s?.ok) return <Notice tone="ok">{t("saved")}</Notice>;
  if (s?.error) return <Notice tone="error">{s.error}</Notice>;
  return null;
}

export function CategoryForm({ c }: { c?: Category }) {
  const t = useTranslations("admin");
  const [s, action] = useActionState<AdminState, FormData>(saveCategory, undefined);
  return (
    <form action={action} className="grid gap-2 sm:grid-cols-[4rem_1fr_1fr_1fr_5rem_auto] sm:items-end">
      {c && <input type="hidden" name="id" value={c.id} />}
      <Field label={t("icon")}><input name="icon" defaultValue={c?.icon} className={inputCls} /></Field>
      <Field label={t("nameGu")}><input name="name_gu" required defaultValue={c?.name_gu} className={inputCls} /></Field>
      <Field label={t("nameEn")}><input name="name_en" required defaultValue={c?.name_en} className={inputCls} /></Field>
      <Field label={t("slug")}><input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={c?.slug} className={inputCls} /></Field>
      <Field label={t("sortOrder")}><input name="sort_order" type="number" defaultValue={c?.sort_order ?? 0} className={inputCls} /></Field>
      <SubmitButton>{c ? t("save") : t("newCategory")}</SubmitButton>
      <div className="sm:col-span-6"><Status s={s} /></div>
    </form>
  );
}

type Qr = { path: string | null; amount?: string; upi_id?: string; note_gu?: string; note_en?: string };
export function QrForm({ qr }: { qr: Qr | null }) {
  const t = useTranslations();
  const [s, action] = useActionState<AdminState, FormData>(savePaymentQr, undefined);
  const [path, setPath] = useState(qr?.path ?? "");
  const [preview, setPreview] = useState(imageUrl(qr?.path));
  return (
    <form action={action} className="space-y-3">
      <Status s={s} />
      <input type="hidden" name="path" value={path} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview && <img src={preview} alt="QR" className="h-48 w-48 rounded-xl border border-line bg-white object-contain p-2" />}
      <ImagePicker target="site" onUploaded={(p, u) => { setPath(p); setPreview(u); }}
        labels={{ choose: t("admin.qrUpload"), uploading: t("account.uploading"), tooBig: t("account.fileTooBig"), badType: t("account.fileType") }} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("admin.amount")}><input name="amount" defaultValue={qr?.amount} className={inputCls} /></Field>
        <Field label={t("admin.upiId")}><input name="upi_id" defaultValue={qr?.upi_id} className={inputCls} /></Field>
        <Field label="Note (GU)"><input name="note_gu" defaultValue={qr?.note_gu} className={inputCls} /></Field>
        <Field label="Note (EN)"><input name="note_en" defaultValue={qr?.note_en} className={inputCls} /></Field>
      </div>
      <SubmitButton>{t("admin.save")}</SubmitButton>
    </form>
  );
}

export function SlotsForm({ slots, options }: { slots: number[]; options: { id: number; title: string; language: string }[] }) {
  const t = useTranslations("admin");
  const [s, action] = useActionState<AdminState, FormData>(saveFeaturedSlots, undefined);
  return (
    <form action={action} className="space-y-3">
      <Status s={s} />
      <p className="text-sm text-muted">{t("featuredSlotsHint")}</p>
      {[0, 1, 2, 3].map((i) => (
        <Field key={i} label={t("slot", { n: i + 1 })}>
          <select name="slot" defaultValue={slots[i] ?? ""} className={inputCls}>
            <option value="">{t("none")}</option>
            {options.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
          </select>
        </Field>
      ))}
      <SubmitButton>{t("save")}</SubmitButton>
    </form>
  );
}

type Page = { title_gu: string; title_en: string; body_gu: string; body_en: string };
export function StaticPageForm({ pageKey, page }: { pageKey: string; page: Page | null }) {
  const t = useTranslations("admin");
  const [s, action] = useActionState<AdminState, FormData>(saveStaticPage, undefined);
  return (
    <form action={action} className="space-y-3">
      <Status s={s} />
      <input type="hidden" name="key" value={pageKey} />
      <Field label={t("titleGu")}><input name="title_gu" defaultValue={page?.title_gu} className={inputCls} /></Field>
      <div className="space-y-1"><span className="text-sm font-semibold">{t("bodyGu")}</span><RichEditor name="body_gu" initialHtml={page?.body_gu ?? ""} minHeight="8rem" /></div>
      <Field label={t("titleEn")}><input name="title_en" defaultValue={page?.title_en} className={inputCls} /></Field>
      <div className="space-y-1"><span className="text-sm font-semibold">{t("bodyEn")}</span><RichEditor name="body_en" initialHtml={page?.body_en ?? ""} minHeight="8rem" /></div>
      <SubmitButton>{t("save")}</SubmitButton>
    </form>
  );
}

type Banner = { path: string; link: string };
export function AdBannersForm({ banners }: { banners: Banner[] }) {
  const t = useTranslations();
  const [s, action] = useActionState<AdminState, FormData>(saveAdBanners, undefined);
  const [rows, setRows] = useState(() =>
    [0, 1, 2].map((i) => ({ path: banners[i]?.path ?? "", preview: imageUrl(banners[i]?.path) })));
  const update = (i: number, row: { path: string; preview: string | null }) =>
    setRows((r) => r.map((x, j) => (j === i ? row : x)));
  return (
    <form action={action} className="space-y-4">
      <Status s={s} />
      <p className="text-sm text-muted">{t("admin.adBannersHint")}</p>
      {rows.map((row, i) => (
        <fieldset key={i} className="space-y-3 rounded-xl border border-line p-3">
          <legend className="px-1 text-sm font-bold">{t("admin.slot", { n: i + 1 })}</legend>
          <input type="hidden" name={`path_${i}`} value={row.path} />
          {row.preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.preview} alt="" className="aspect-[3/1] w-full rounded-lg border border-line bg-surface-2 object-contain" />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <ImagePicker target="site" onUploaded={(p, u) => update(i, { path: p, preview: u })}
              labels={{ choose: t("admin.adUpload"), uploading: t("account.uploading"), tooBig: t("account.fileTooBig"), badType: t("account.fileType") }} />
            {row.path && (
              <button type="button" onClick={() => update(i, { path: "", preview: null })}
                className="rounded-xl px-3 py-2.5 text-sm font-bold text-danger hover:bg-surface-2">
                {t("admin.adRemove")}
              </button>
            )}
          </div>
          <Field label={t("admin.adLink")}>
            <input name={`link_${i}`} type="text" inputMode="url" placeholder="https://"
              defaultValue={banners[i]?.link} className={inputCls} />
          </Field>
        </fieldset>
      ))}
      <SubmitButton>{t("admin.save")}</SubmitButton>
    </form>
  );
}

type Template = { front?: string; back?: string };
export function IdCardTemplateForm({ template }: { template: Template | null }) {
  const t = useTranslations();
  const [s, action] = useActionState<AdminState, FormData>(saveIdCardTemplate, undefined);
  const [sides, setSides] = useState({
    front: { path: template?.front ?? "", preview: imageUrl(template?.front) ?? "/id-card/front.jpg" },
    back: { path: template?.back ?? "", preview: imageUrl(template?.back) ?? "/id-card/back.jpg" },
  });
  return (
    <form action={action} className="space-y-4">
      <Status s={s} />
      <p className="text-sm text-muted">{t("admin.idTemplateHint")}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {(["front", "back"] as const).map((side) => (
          <div key={side} className="space-y-2">
            <p className="text-sm font-bold">{t(side === "front" ? "idcard.frontSide" : "idcard.backSide")}</p>
            <input type="hidden" name={side} value={sides[side].path} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={sides[side].preview} alt="" className="w-40 rounded-lg border border-line" />
            <ImagePicker target="site" onUploaded={(p, u) => setSides((x) => ({ ...x, [side]: { path: p, preview: u } }))}
              labels={{ choose: t("admin.idTemplateUpload"), uploading: t("account.uploading"), tooBig: t("account.fileTooBig"), badType: t("account.fileType") }} />
          </div>
        ))}
      </div>
      <SubmitButton>{t("admin.save")}</SubmitButton>
    </form>
  );
}
