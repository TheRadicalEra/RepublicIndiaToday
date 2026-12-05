"use client";
import { Link, usePathname } from "@/i18n/navigation";

export function AdminNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav className="no-scrollbar -mx-3 mb-5 flex gap-1 overflow-x-auto border-b border-line px-3 sm:mx-0 sm:px-0">
      {items.map((it) => {
        const active = it.href === "/admin" ? pathname === "/admin" : pathname.startsWith(it.href);
        return (
          <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined}
            className={`shrink-0 border-b-2 px-3 py-2.5 text-sm font-bold whitespace-nowrap transition ${
              active ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"}`}>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
