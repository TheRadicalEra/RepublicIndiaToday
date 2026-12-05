import { Link } from "@/i18n/navigation";

export function Pager({ base, page, hasMore, labels }:
  { base: string; page: number; hasMore: boolean; labels: { newer: string; older: string; page: string } }) {
  if (page <= 1 && !hasMore) return null;
  const href = (p: number) => (p <= 1 ? base : `${base}/${p}`);
  const cls = "rounded-full border border-line bg-surface px-5 py-2 text-sm font-semibold text-ink hover:border-brand hover:text-brand";
  return (
    <nav className="mt-6 flex items-center justify-between gap-3" aria-label="Pagination">
      {page > 1 ? <Link rel="prev" className={cls} href={href(page - 1)}>← {labels.newer}</Link> : <span />}
      <span className="text-sm text-muted">{labels.page}</span>
      {hasMore ? <Link rel="next" className={cls} href={href(page + 1)}>{labels.older} →</Link> : <span />}
    </nav>
  );
}

export function parsePage(seg: string[] | undefined): number | null {
  if (!seg || seg.length === 0) return 1;
  if (seg.length !== 1 || !/^\d{1,4}$/.test(seg[0])) return null;
  const n = Number(seg[0]);
  return n >= 2 ? n : null;
}
