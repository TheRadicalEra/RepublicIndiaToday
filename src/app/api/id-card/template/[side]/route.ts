import { NextResponse, type NextRequest } from "next/server";
import { getSetting } from "@/lib/queries";
import { imageUrl } from "@/lib/format";
import { TEMPLATE_SIDES, type IdCardTemplate, type TemplateSide } from "@/lib/idcard";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/id-card/template/[side]">) {
  const { side } = await ctx.params;
  if (!TEMPLATE_SIDES.includes(side as TemplateSide)) return new Response("not found", { status: 404 });

  const custom = imageUrl((await getSetting<IdCardTemplate>("id_card_template"))?.[side as TemplateSide]);
  if (!custom) return NextResponse.redirect(new URL(`/id-card/${side}.jpg`, req.url));

  const upstream = await fetch(custom, { cache: "no-store" });
  if (!upstream.ok) return NextResponse.redirect(new URL(`/id-card/${side}.jpg`, req.url));
  return new Response(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "no-store",
    },
  });
}
