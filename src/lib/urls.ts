import { getPathname } from "@/i18n/navigation";
import { SITE_URL } from "@/lib/env";

export function absoluteUrl(href: string, locale: string) {
  return SITE_URL + getPathname({ href, locale });
}

export function whatsappHref(title: string, url: string) {
  return `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;
}
