import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, isAdmin } from "@/lib/auth";
import { imageUrl } from "@/lib/format";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/id-card/photo/[id]">) {
  const { id } = await ctx.params;
  const me = await getCurrentProfile();
  if (!me || (me.id !== id && !isAdmin(me))) return new Response("forbidden", { status: 403 });

  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("photo_path").eq("id", id).maybeSingle();
  const src = imageUrl(data?.photo_path);
  if (!src) return new Response("not found", { status: 404 });

  const upstream = await fetch(src, { cache: "no-store" });
  if (!upstream.ok) return new Response("upstream error", { status: 502 });
  return new Response(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "private, no-store",
    },
  });
}
