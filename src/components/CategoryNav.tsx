"use client";
import { useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import type { Category } from "@/lib/types";

type Item = { href: string; label: string; icon: string };

function useItems(categories: Category[], labels: { home: string; latest: string }): Item[] {
  const locale = useLocale();
  return [
    { href: "/", label: labels.home, icon: "🏠" },
    { href: "/latest", label: labels.latest, icon: "⚡" },
    ...categories.map((c) => ({
      href: `/category/${c.slug}`,
      label: locale === "en" ? c.name_en : c.name_gu,
      icon: c.icon,
    })),
  ];
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

export function CategoryBar({ categories, labels }: { categories: Category[]; labels: { home: string; latest: string } }) {
  const items = useItems(categories, labels);
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [pathname]);
  return (
    <nav aria-label="Categories" className="border-b border-line bg-surface lg:hidden">
      <div ref={ref} className="no-scrollbar flex gap-1 overflow-x-auto px-2">
        {items.map((it) => {
          const active = isActive(pathname, it.href);
          return (
            <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined}
              className={`relative flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-[0.9rem] font-semibold whitespace-nowrap transition-colors ${
                active ? "text-brand" : "text-muted hover:text-ink"}`}>
              <span aria-hidden className="text-base leading-none">{it.icon}</span>
              {it.label}
              <span className={`absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-brand transition-opacity ${active ? "opacity-100" : "opacity-0"}`} />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function CategorySidebar({ categories, labels }: { categories: Category[]; labels: { home: string; latest: string } }) {
  const items = useItems(categories, labels);
  const pathname = usePathname();
  return (
    <nav aria-label="Categories" className="sticky top-20 hidden max-h-[calc(100vh-6rem)] overflow-y-auto pb-6 lg:block">
      <ul className="space-y-0.5">
        {items.map((it) => {
          const active = isActive(pathname, it.href);
          return (
            <li key={it.href}>
              <Link href={it.href} aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] font-semibold transition-colors ${
                  active ? "bg-brand-soft text-brand" : "text-ink hover:bg-surface-2"}`}>
                <span aria-hidden className="grid h-7 w-7 place-items-center text-lg">{it.icon}</span>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
