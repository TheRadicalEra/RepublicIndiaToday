import { Link } from "@/i18n/navigation";
import { articleHref } from "@/lib/format";
import type { ArticleCard } from "@/lib/types";
import { FlashIcon } from "./Icons";

export function Ticker({ items, label }: { items: ArticleCard[]; label: string }) {
  if (!items.length) return null;
  const loop = [...items, ...items]; // duplicated so the -50% animation loops seamlessly
  return (
    <section aria-label={label} className="ticker flex items-stretch overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
      <span className="z-10 flex shrink-0 items-center gap-1 bg-accent px-3 text-sm font-bold text-on-fill">
        <FlashIcon />
        {label}
      </span>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <ul className="ticker-track flex w-max items-center py-2"
          style={{ ["--ticker-duration" as string]: `${Math.max(20, items.length * 9)}s` }}>
          {loop.map((a, i) => (
            <li key={`${a.id}-${i}`} aria-hidden={i >= items.length || undefined} className="flex items-center">
              <Link href={articleHref(a)} tabIndex={i >= items.length ? -1 : undefined}
                className="px-4 text-[0.92rem] font-semibold whitespace-nowrap text-ink hover:text-brand">
                {a.title}
              </Link>
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
            </li>
          ))}
        </ul>
        <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-surface" />
      </div>
    </section>
  );
}
