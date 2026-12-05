import type { Metadata } from "next";
import { getPathname } from "@/i18n/navigation";
import { SITE_URL } from "@/lib/env";

export function alternates(href: string, locale: string): Metadata["alternates"] {
  const gu = SITE_URL + getPathname({ href, locale: "gu" });
  const en = SITE_URL + getPathname({ href, locale: "en" });
  return {
    canonical: locale === "en" ? en : gu,
    languages: { gu, en, "x-default": gu },
  };
}

export function singleLanguageAlternates(href: string, locale: string): Metadata["alternates"] {
  const url = SITE_URL + getPathname({ href, locale });
  return { canonical: url, languages: { [locale]: url } };
}

export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
