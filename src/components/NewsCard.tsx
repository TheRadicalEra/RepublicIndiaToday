import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { articleHref, categoryName, formatDate, imageUrl } from "@/lib/format";
import { absoluteUrl, whatsappHref } from "@/lib/urls";
import type { ArticleCard, Category } from "@/lib/types";
import { ClockIcon, FlashIcon, WhatsAppIcon } from "./Icons";

type Props = {
  article: ArticleCard;
  locale: string;
  category?: Category | null;
  priority?: boolean;
  shareLabel?: string;
};

function Cover({ article, sizes, priority, category, className = "" }:
  { article: ArticleCard; sizes: string; priority?: boolean; category?: Category | null; className?: string }) {
  const src = imageUrl(article.cover_image_path);
  return (
    <div className={`relative overflow-hidden bg-surface-2 ${className}`}>
      {src ? (
        <Image src={src} alt="" fill sizes={sizes} priority={priority}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-brand to-brand-strong text-4xl" aria-hidden>
          <span className="opacity-80">{category?.icon || "📰"}</span>
        </div>
      )}
    </div>
  );
}

function Meta({ article, locale, category }: { article: ArticleCard; locale: string; category?: Category | null }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
      {article.is_breaking && (
        <span className="inline-flex items-center gap-0.5 rounded bg-accent px-1.5 py-0.5 text-[0.65rem] font-bold uppercase text-on-fill">
          <FlashIcon className="h-3 w-3" />
        </span>
      )}
      {category && <span className="truncate font-semibold text-accent">{categoryName(category, locale)}</span>}
      {category && <span aria-hidden>•</span>}
      <span className="inline-flex shrink-0 items-center gap-1">
        <ClockIcon />
        <time dateTime={article.published_at ?? undefined}>{formatDate(article.published_at, locale)}</time>
      </span>
    </div>
  );
}

export function WhatsAppShare({ title, href, locale, label, compact = false }:
  { title: string; href: string; locale: string; label: string; compact?: boolean }) {
  return (
    <a href={whatsappHref(title, absoluteUrl(href, locale))} target="_blank" rel="noopener noreferrer"
      aria-label={`${label} WhatsApp`}
      className={compact
        ? "grid h-8 w-8 shrink-0 place-items-center rounded-full bg-whatsapp/10 text-whatsapp transition hover:bg-whatsapp hover:text-on-fill"
        : "inline-flex items-center gap-1.5 rounded-lg bg-whatsapp px-3 py-1.5 text-sm font-semibold text-on-fill shadow-sm transition hover:brightness-110"}>
      {!compact && label}
      <WhatsAppIcon className={compact ? "h-4 w-4" : "h-4 w-4"} />
    </a>
  );
}

export function HeroCard({ article, locale, category, priority, shareLabel = "Share" }: Props) {
  const href = articleHref(article);
  return (
    <article className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      <Link href={href} className="block" tabIndex={-1} aria-hidden>
        <Cover article={article} category={category} priority={priority}
          sizes="(min-width:1280px) 640px, (min-width:1024px) 55vw, 100vw" className="aspect-[16/9]" />
      </Link>
      <div className="space-y-2.5 p-4 sm:p-5">
        <Meta article={article} locale={locale} category={category} />
        <h2 className="font-head text-xl font-bold leading-snug text-brand sm:text-2xl">
          <Link href={href} className="line-clamp-3 hover:underline decoration-2 underline-offset-4">{article.title}</Link>
        </h2>
        {article.summary && <p className="line-clamp-2 text-[0.95rem] text-muted">{article.summary}</p>}
        <div className="flex justify-end pt-1">
          <WhatsAppShare title={article.title} href={href} locale={locale} label={shareLabel} />
        </div>
      </div>
    </article>
  );
}

export function ListCard({ article, locale, category, priority, shareLabel = "Share" }: Props) {
  const href = articleHref(article);
  return (
    <article className="group flex gap-3 rounded-2xl border border-line bg-surface p-2.5 shadow-sm transition hover:shadow-md sm:gap-4 sm:p-3">
      <Link href={href} className="block w-[38%] shrink-0 sm:w-52" tabIndex={-1} aria-hidden>
        <Cover article={article} category={category} priority={priority}
          sizes="(min-width:640px) 208px, 38vw" className="aspect-[4/3] rounded-xl" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="font-head text-[0.98rem] font-bold leading-snug text-ink sm:text-[1.08rem]">
          <Link href={href} className="line-clamp-3 hover:text-brand">{article.title}</Link>
        </h3>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <Meta article={article} locale={locale} category={category} />
          <WhatsAppShare title={article.title} href={href} locale={locale} label={shareLabel} compact />
        </div>
      </div>
    </article>
  );
}

export function GridCard({ article, locale, category }: Props) {
  const href = articleHref(article);
  return (
    <article className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition hover:shadow-md">
      <Link href={href} className="block">
        <Cover article={article} category={category} sizes="(min-width:1024px) 300px, (min-width:640px) 45vw, 90vw" className="aspect-[16/9]" />
        <div className="space-y-1.5 p-3">
          <h3 className="font-head line-clamp-3 text-[0.98rem] font-bold leading-snug text-ink group-hover:text-brand">{article.title}</h3>
          <Meta article={article} locale={locale} />
        </div>
      </Link>
    </article>
  );
}

export function MiniCard({ article, locale, index }: { article: ArticleCard; locale: string; index: number }) {
  return (
    <li>
      <Link href={articleHref(article)} className="group flex gap-3 py-3">
        <span className="font-head w-6 shrink-0 text-2xl font-extrabold leading-none text-brand/30">{index}</span>
        <span className="min-w-0">
          <span className="font-head line-clamp-3 text-[0.93rem] font-semibold leading-snug text-ink group-hover:text-brand">{article.title}</span>
          <span className="mt-1 block text-xs text-muted">{formatDate(article.published_at, locale)}</span>
        </span>
      </Link>
    </li>
  );
}
