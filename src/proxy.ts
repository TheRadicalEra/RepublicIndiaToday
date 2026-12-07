import createIntlMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intl = createIntlMiddleware(routing);

const PRIVATE = /^\/(?:en\/)?(?:account|dashboard|admin|login|register|forgot-password|reset-password)(?:\/|$)/;

export async function proxy(request: NextRequest) {
  const response = intl(request);

  if (PRIVATE.test(request.nextUrl.pathname)) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (toSet) => {
            toSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options),
            );
          },
        },
      },
    );
    await supabase.auth.getClaims();
    response.headers.set("Cache-Control", "private, no-store");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|auth|_next|_vercel|sw\\.js|manifest\\.webmanifest|sitemap\\.xml|robots\\.txt|icons|.*\\..*).*)",
  ],
};
