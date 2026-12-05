import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { deleteArticle, setArticleStatus } from "@/lib/actions/articles";
import { articleHref } from "@/lib/format";
import { SubmitButton } from "./ui";

export async function ArticleRowActions({ a }: { a: { id: number; slug: string; status: string; language: string } }) {
  const t = await getTranslations("dashboard");
  const published = a.status === "published";
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Link href={`/dashboard/${a.id}/edit`} className="rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-ink hover:border-brand hover:text-brand">✎ {t("edit")}</Link>
      {published && (
        <Link href={articleHref(a)} className="rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-ink hover:border-brand">{t("view")}</Link>
      )}
      <form action={setArticleStatus}>
        <input type="hidden" name="id" value={a.id} />
        <input type="hidden" name="status" value={published ? "draft" : "published"} />
        <SubmitButton variant={published ? "secondary" : "primary"} className="!rounded-lg !px-3 !py-1.5 !text-xs">
          {published ? t("unpublish") : t("publish")}
        </SubmitButton>
      </form>
      <form action={deleteArticle}>
        <input type="hidden" name="id" value={a.id} />
        <SubmitButton variant="ghost" confirm={t("confirmDelete")} className="!rounded-lg !px-3 !py-1.5 !text-xs !text-danger">
          {t("delete")}
        </SubmitButton>
      </form>
    </div>
  );
}
