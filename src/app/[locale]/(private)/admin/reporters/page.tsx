import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { setReporterStatus, makeAdmin } from "@/lib/actions/admin";
import { formatDate } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { FilterTabs } from "@/components/FilterTabs";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmitButton } from "@/components/ui";

const STATUSES = ["pending", "approved", "rejected", "suspended"];

export default async function Reporters({ params, searchParams }: PageProps<"/[locale]/admin/reporters">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const sp = await searchParams;
  const status = STATUSES.includes(String(sp.status)) ? String(sp.status) : "";
  const supabase = await createClient();
  let q = supabase.from("profiles").select("id,role,name,mobile,email,city,status,created_at").order("created_at", { ascending: false }).limit(500);
  if (status) q = q.eq("status", status);
  const { data } = await q;
  const rows = (data ?? []) as Profile[];

  const action = (p: Profile, next: string, label: string, variant: "primary" | "secondary" | "danger" = "secondary") => (
    <form action={setReporterStatus}>
      <input type="hidden" name="id" value={p.id} />
      <input type="hidden" name="status" value={next} />
      <SubmitButton variant={variant} className="!rounded-lg !px-3 !py-1.5 !text-xs">{label}</SubmitButton>
    </form>
  );

  return (
    <div>
      <FilterTabs base="/admin/reporters" current={status}
        options={[{ value: "", label: t("admin.filterAll") }, ...STATUSES.map((s) => ({ value: s, label: t(`account.${s}`) }))]} />
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line bg-surface-2 text-xs text-muted uppercase">
            <tr><th className="p-3">{t("auth.name")}</th><th className="p-3">{t("auth.mobile")} / {t("auth.email")}</th><th className="p-3">{t("auth.city")}</th><th className="p-3">{t("account.status")}</th><th className="p-3" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((p) => (
              <tr key={p.id} className="align-top">
                <td className="p-3 font-semibold text-ink">{p.name}<div className="text-xs font-normal text-muted">{formatDate(p.created_at, locale, false)}</div></td>
                <td className="p-3"><div>{p.mobile}</div><div className="text-xs break-all text-muted">{p.email}</div></td>
                <td className="p-3">{p.city}</td>
                <td className="p-3">
                  <StatusBadge tone={p.status}>{t(`account.${p.status}`)}</StatusBadge>
                  {p.role === "admin" && <span className="ml-1"><StatusBadge tone="featured">Admin</StatusBadge></span>}
                </td>
                <td className="p-3">
                  {p.role !== "admin" && (
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {p.status !== "approved" && action(p, "approved", t("admin.approve"), "primary")}
                      {p.status === "pending" && action(p, "rejected", t("admin.reject"), "danger")}
                      {p.status === "approved" && action(p, "suspended", t("admin.suspend"), "danger")}
                      {p.status === "approved" && (
                        <form action={makeAdmin}>
                          <input type="hidden" name="id" value={p.id} />
                          <SubmitButton variant="ghost" confirm={`${t("admin.makeAdmin")}: ${p.name}?`} className="!rounded-lg !px-3 !py-1.5 !text-xs">{t("admin.makeAdmin")}</SubmitButton>
                        </form>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
