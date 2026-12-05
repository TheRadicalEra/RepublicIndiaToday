"use client";
import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export function LangToggle({ label, text }: { label: string; text: string }) {
  const locale = useLocale();
  const pathname = usePathname();
  const other = locale === "gu" ? "en" : "gu";
  return (
    <Link href={pathname} locale={other} aria-label={label} hrefLang={other}
      className="rounded-full border border-line px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand">
      {text}
    </Link>
  );
}
