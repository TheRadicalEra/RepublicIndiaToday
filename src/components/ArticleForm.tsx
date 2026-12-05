"use client";
import { useActionState, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { saveArticle, type SaveState } from "@/lib/actions/articles";
import { imageUrl } from "@/lib/format";
import type { Article, Category } from "@/lib/types";
import { RichEditor } from "./RichEditor";
import { ImagePicker } from "./ImageUpload";
import { Field, Notice, SubmitButton, inputCls } from "./ui";

type Props = {
  article?: Article | null;
  categories: Category[];
  admin: boolean;
};

export function ArticleForm({ article, categories, admin }: Props) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [state, action] = useActionState<SaveState, FormData>(saveArticle, undefined);
  const [cover, setCover] = useState<string | null>(article?.cover_image_path ?? null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [bodyUploading, setBodyUploading] = useState(false);
  const uploading = coverUploading || bodyUploading; // block saving until every upload finishes
  const [preview, setPreview] = useState<string | null>(imageUrl(article?.cover_image_path));

  useEffect(() => {
    if (state?.ok && state.id && !article) router.replace(`/dashboard/${state.id}/edit?saved=1`);
  }, [state, article, router]);

  const errorText = state?.error && ({
    title: t("dashboard.fieldTitle") + ": " + t("dashboard.required"),
    category: t("dashboard.fieldCategory") + ": " + t("dashboard.required"),
    notApproved: t("dashboard.notApproved"),
    forbidden: t("dashboard.notApproved"),
  }[state.error] ?? state.error);
  const published = (state?.status ?? article?.status) === "published";

  return (
    <form action={action} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      {article && <input type="hidden" name="id" value={article.id} />}
      <input type="hidden" name="cover_image_path" value={cover ?? ""} />

      <div className="min-w-0 space-y-4">
        {errorText && <Notice tone="error">{errorText}</Notice>}
        {state?.ok && <Notice tone="ok">{t("dashboard.saved")}</Notice>}
        <Field label={t("dashboard.fieldTitle")}>
          <textarea name="title" required minLength={3} maxLength={300} rows={2} defaultValue={article?.title}
            className={`${inputCls} font-head text-lg font-bold`} />
        </Field>
        <Field label={t("dashboard.fieldSummary")}>
          <textarea name="summary" maxLength={600} rows={2} defaultValue={article?.summary} className={inputCls} />
        </Field>
        <div className="space-y-1.5">
          <span className="text-sm font-semibold text-ink">{t("dashboard.fieldBody")}</span>
          <RichEditor name="body" initialHtml={article?.body ?? ""} allowImages onBusyChange={setBodyUploading} />
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-4 shadow-sm">
          <Field label={t("dashboard.fieldCategory")}>
            <select name="category_id" required defaultValue={article?.category_id ?? ""} className={inputCls}>
              <option value="" disabled>{t("dashboard.selectCategory")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.icon} {locale === "en" ? c.name_en : c.name_gu}</option>
              ))}
            </select>
          </Field>
          <div className="space-y-2">
            <span className="text-sm font-semibold text-ink">{t("dashboard.fieldCover")}</span>
            {preview && (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="" className="aspect-[16/9] w-full rounded-xl object-cover" />
                <button type="button" onClick={() => { setCover(null); setPreview(null); }}
                  className="absolute top-2 right-2 rounded-lg bg-black/60 px-2 py-1 text-xs font-bold text-white">
                  {t("dashboard.removeImage")}
                </button>
              </div>
            )}
            <ImagePicker target="article"
              labels={{
                choose: preview ? t("dashboard.changeImage") : t("dashboard.chooseImage"),
                uploading: t("account.uploading"), tooBig: t("account.fileTooBig"), badType: t("account.fileType"),
              }}
              onBusyChange={setCoverUploading}
              onUploaded={(path, url) => { setCover(path); setPreview(url); }} />
          </div>
          <label className="flex items-start gap-2 text-sm text-ink">
            <input type="checkbox" name="featured_requested" defaultChecked={article?.featured_requested} className="mt-1 h-4 w-4 accent-[var(--brand)]" />
            {t("dashboard.fieldFeaturedRequest")}
          </label>
          {admin && (
            <div className="space-y-2 rounded-xl bg-surface-2 p-3">
              <label className="flex items-center gap-2 text-sm font-semibold text-ink">
                <input type="checkbox" name="is_featured" defaultChecked={article?.is_featured} className="h-4 w-4" />
                {t("admin.markFeatured")}
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-ink">
                <input type="checkbox" name="is_breaking" defaultChecked={article?.is_breaking} className="h-4 w-4" />
                {t("admin.markBreaking")}
              </label>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {published ? (
            <>
              <SubmitButton disabled={uploading} name="intent" value="save" className="flex-1">{t("dashboard.update")}</SubmitButton>
              <SubmitButton disabled={uploading} name="intent" value="unpublish" variant="secondary">{t("dashboard.unpublish")}</SubmitButton>
            </>
          ) : (
            <>
              <SubmitButton disabled={uploading} name="intent" value="publish" className="flex-1">{t("dashboard.publish")}</SubmitButton>
              <SubmitButton disabled={uploading} name="intent" value="draft" variant="secondary">{t("dashboard.saveDraft")}</SubmitButton>
            </>
          )}
        </div>
      </aside>
    </form>
  );
}
