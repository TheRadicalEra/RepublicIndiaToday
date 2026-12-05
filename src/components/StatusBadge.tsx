const tones: Record<string, string> = {
  pending: "bg-warn/15 text-warn",
  approved: "bg-ok/15 text-ok",
  published: "bg-ok/15 text-ok",
  rejected: "bg-danger/15 text-danger",
  suspended: "bg-danger/15 text-danger",
  draft: "bg-surface-2 text-muted",
  featured: "bg-brand-soft text-brand",
  breaking: "bg-accent-soft text-accent",
};
export function StatusBadge({ tone, children }: { tone: string; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${tones[tone] ?? tones.draft}`}>{children}</span>;
}
