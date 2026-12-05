"use client";
import { Link, usePathname } from "@/i18n/navigation";
import { GridIcon, HomeIcon, SearchIcon, UserIcon } from "./Icons";

type Labels = { home: string; categories: string; search: string; account: string };

export function BottomTabs({ labels }: { labels: Labels }) {
  const pathname = usePathname();
  const tabs = [
    { href: "/", label: labels.home, Icon: HomeIcon, active: pathname === "/" || pathname === "/latest" },
    { href: "/categories", label: labels.categories, Icon: GridIcon, active: pathname.startsWith("/categor") },
    { href: "/search", label: labels.search, Icon: SearchIcon, active: pathname.startsWith("/search") },
    {
      href: "/account", label: labels.account, Icon: UserIcon,
      active: ["/account", "/dashboard", "/admin", "/login", "/register"].some((p) => pathname.startsWith(p)),
    },
  ];
  return (
    <nav aria-label="Primary"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {tabs.map(({ href, label, Icon, active }) => (
          <li key={href}>
            <Link href={href} aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[0.7rem] font-semibold transition-colors ${
                active ? "text-brand" : "text-muted"}`}>
              <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${active ? "bg-brand-soft" : ""}`}>
                <Icon className="h-[1.3rem] w-[1.3rem]" />
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
