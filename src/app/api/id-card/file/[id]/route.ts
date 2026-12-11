import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, isAdmin } from "@/lib/auth";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/id-card/file/[id]">) {
  const { id } = await ctx.params;
  const me = await getCurrentProfile();
  if (!me || (me.id !== id && !isAdmin(me))) return new Response("forbidden", { status: 403 });

  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id_card_path,id_card_status").eq("id", id).maybeSingle();
  if (!data?.id_card_path || (data.id_card_status !== "approved" && !isAdmin(me))) return new Response("not found", { status: 404 });

  const ext = data.id_card_path.split(".").pop() ?? "pdf";
  const download = new URL(req.url).searchParams.has("download") ? { download: `press-id-card.${ext}` } : undefined;
  const { data: signed } = await supabase.storage.from("id-documents").createSignedUrl(data.id_card_path, 60, download);
  if (!signed?.signedUrl) return new Response("not found", { status: 404 });
  return Response.redirect(signed.signedUrl, 302);
}
