import "server-only";
import { revalidatePath } from "next/cache";
import { routing } from "@/i18n/routing";

export function revalidateListings() {
  revalidatePath("/[locale]", "page");
  revalidatePath("/[locale]/latest/[[...page]]", "page");
  revalidatePath("/[locale]/category/[slug]/[[...page]]", "page");
}

export function revalidateArticle(id: number) {
  for (const locale of routing.locales) revalidatePath(`/${locale}/news/${id}`);
}

export function revalidateEverything() {
  revalidatePath("/", "layout");
}

export function revalidateTeam() {
  revalidatePath("/[locale]/team", "page");
}
