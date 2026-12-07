import { createClient } from "@supabase/supabase-js";
import { AwsClient } from "aws4fetch";

const APP = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const URL_ = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const PUBLIC = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "").replace(/\/$/, "");
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY, opts);
const run = Date.now().toString(36);
const created = [];
const uploadedKeys = []; // deleted from the bucket at the end, so real images are never touched
let passed = 0, failed = 0;

function check(name, ok, detail = "") {
  if (ok) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}${detail ? `  — ${detail}` : ""}`); }
}

async function token(tag, patch) {
  const email = `rit-up-${tag}-${run}@${process.env.TEST_EMAIL_DOMAIN ?? "example.com"}`;
  const { data, error } = await service.auth.admin.createUser({ email, password: "Test-password-123", email_confirm: true });
  if (error) throw error;
  created.push(data.user.id);
  if (patch) await service.from("profiles").update(patch).eq("id", data.user.id);
  const c = createClient(URL_, process.env.SUPABASE_ANON_KEY, opts);
  const { data: s } = await c.auth.signInWithPassword({ email, password: "Test-password-123" });
  return { token: s.session.access_token, id: data.user.id };
}

const jpeg = (size = 300) => { const b = new Uint8Array(size); b.set([0xff, 0xd8, 0xff, 0xe0]); return b; };

async function upload(tok, kind, bytes, type = "image/jpeg", name = "x.jpg") {
  const form = new FormData();
  if (kind) form.set("kind", kind);
  form.set("file", new File([bytes], name, { type }));
  const res = await fetch(`${APP}/api/upload`, {
    method: "POST", body: form, headers: tok ? { Authorization: `Bearer ${tok}` } : {},
  });
  const json = await res.json().catch(() => ({}));
  if (json.key) uploadedKeys.push(json.key);
  return { status: res.status, body: json };
}

try {
  const approved = await token("approved", { status: "approved" });
  const pending = await token("pending");
  const suspended = await token("suspended", { status: "suspended" });
  const admin = await token("admin", { role: "admin", status: "approved" });

  console.log("\nWho can upload");
  check("anonymous → 401", (await upload(null, "article", jpeg())).status === 401);
  check("pending reporter → 403", (await upload(pending.token, "article", jpeg())).status === 403);
  check("suspended reporter → 403", (await upload(suspended.token, "article", jpeg())).status === 403);
  const ok = await upload(approved.token, "article", jpeg());
  check("approved reporter → 200", ok.status === 200, JSON.stringify(ok));
  check("key is scoped to the uploader", ok.body.key?.startsWith(`articles/${approved.id}/`), ok.body.key);
  const big = await upload(approved.token, "article", jpeg(600 * 1024));
  check("realistic 600 KB photo → 200", big.status === 200, JSON.stringify(big));
  check("approved reporter cannot upload site assets → 403", (await upload(approved.token, "site", jpeg())).status === 403);
  const site = await upload(admin.token, "site", jpeg());
  check("admin can upload site assets", site.status === 200 && site.body.key?.startsWith(`site/${admin.id}/`));
  check("forged/expired token → 401", (await upload("not-a-real-token", "article", jpeg())).status === 401);

  console.log("\nWhat can be uploaded");
  const html = new TextEncoder().encode("<html><script>alert(1)</script></html>");
  check("HTML disguised as .png → 415", (await upload(approved.token, "article", html, "image/png", "evil.png")).status === 415);
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  check("SVG (script-capable) → 415", (await upload(approved.token, "article", svg, "image/svg+xml", "x.svg")).status === 415);
  check("file over 4 MB → 413", (await upload(approved.token, "article", jpeg(4 * 1024 * 1024 + 1))).status === 413);
  check("missing kind → 400", (await upload(approved.token, null, jpeg())).status === 400);
  const av = await upload(pending.token, "avatar", jpeg());
  check("pending reporter can upload own photo", av.status === 200 && av.body.key?.startsWith(`avatars/${pending.id}/`), JSON.stringify(av));
  check("suspended reporter cannot upload photo → 403", (await upload(suspended.token, "avatar", jpeg())).status === 403);

  console.log("\nServing");
  if (PUBLIC && ok.body.key) {
    const res = await fetch(`${PUBLIC}/${ok.body.key}`);
    check(`uploaded image is publicly readable (HTTP ${res.status}, ${res.headers.get("content-type")})`,
      res.ok && res.headers.get("content-type")?.startsWith("image/jpeg"));
  }
} catch (e) {
  failed++;
  console.error("\nUnexpected error:", e);
} finally {
  for (const id of created) await service.auth.admin.deleteUser(id);
  if (uploadedKeys.length && process.env.R2_ENDPOINT) {
    const r2 = new AwsClient({
      accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      service: "s3", region: process.env.R2_REGION || "auto",
    });
    const base = `${process.env.R2_ENDPOINT.replace(/\/$/, "")}/${process.env.R2_BUCKET}`;
    for (const key of uploadedKeys) await r2.fetch(`${base}/${key}`, { method: "DELETE" }).catch(() => {});
    console.log(`Removed ${uploadedKeys.length} test image(s).`);
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
