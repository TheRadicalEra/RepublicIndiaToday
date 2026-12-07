import { NextResponse, type NextRequest } from "next/server";
import { createClient as createJsClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";
import { putObject, r2Configured } from "@/lib/r2";
import type { Profile } from "@/lib/types";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // under Vercel's 4.5 MB request limit

function sniff(b: Uint8Array): { type: string; ext: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { type: "image/png", ext: "png" };
  const ascii = (s: number, e: number) => String.fromCharCode(...b.slice(s, e));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { type: "image/webp", ext: "webp" };
  return null;
}

async function currentProfile(req: NextRequest) {
  const bearer = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const supabase = bearer
    ? createJsClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: `Bearer ${bearer}` } },
        auth: { persistSession: false },
      })
    : await createClient();
  const { data: { user } } = bearer ? await supabase.auth.getUser(bearer) : await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("id,role,status").eq("id", user.id).maybeSingle();
  return data as Pick<Profile, "id" | "role" | "status"> | null;
}

const json = (status: number, body: object) => NextResponse.json(body, { status });

export async function POST(req: NextRequest) {
  if (!r2Configured()) return json(503, { error: "storage not configured" });

  const profile = await currentProfile(req);
  if (!profile) return json(401, { error: "auth" });

  const form = await req.formData().catch(() => null);
  const kind = form?.get("kind");
  const file = form?.get("file");
  if (!(file instanceof File) || (kind !== "article" && kind !== "site" && kind !== "avatar")) return json(400, { error: "bad request" });

  const admin = profile.role === "admin" && profile.status !== "suspended";
  const allowed = kind === "site" ? admin : kind === "avatar" ? profile.status !== "suspended" : admin || profile.status === "approved";
  if (!allowed) return json(403, { error: "forbidden" });

  if (file.size > MAX_UPLOAD_BYTES) return json(413, { error: "size" });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = sniff(bytes);
  if (!detected) return json(415, { error: "type" });

  const folder = kind === "site" ? "site" : kind === "avatar" ? "avatars" : "articles";
  const key = `${folder}/${profile.id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${detected.ext}`;
  try {
    await putObject(key, bytes, detected.type);
  } catch (e) {
    console.error(e);
    return json(502, { error: "upload failed" });
  }
  return json(200, { key });
}
