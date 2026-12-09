import { ADSENSE_CLIENT } from "@/lib/env";

export const dynamic = "force-static";

export function GET() {
  if (!ADSENSE_CLIENT) return new Response("", { status: 404 });
  const publisher = ADSENSE_CLIENT.replace(/^ca-/, "");
  return new Response(`google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
