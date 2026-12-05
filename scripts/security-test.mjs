import { createClient } from "@supabase/supabase-js";

const URL_ = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const ANON = process.env.SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!ANON || !SERVICE) throw new Error("Set SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY");

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(URL_, SERVICE, opts);
const anon = createClient(URL_, ANON, opts);
const run = Date.now().toString(36);
const created = [];
let passed = 0, failed = 0;

function check(name, ok, detail = "") {
  if (ok) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}${detail ? `  — ${detail}` : ""}`); }
}

async function user(tag, { status, role } = {}) {
  const email = `rit-test-${tag}-${run}@${process.env.TEST_EMAIL_DOMAIN ?? "example.com"}`;
  const password = "Test-password-123";
  const c = createClient(URL_, ANON, opts);
  const { data, error } = await service.auth.admin.createUser({
    email, password, email_confirm: true,
    user_metadata: { name: `Reporter ${tag}`, mobile: "9876543210", city: "Rajkot", role: "admin", status: "approved" },
  });
  if (error) throw error;
  created.push(data.user.id);
  const { error: signInError } = await c.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  if (status || role) {
    const { error: e } = await service.from("profiles").update({ ...(status && { status }), ...(role && { role }) }).eq("id", data.user.id);
    if (e) throw e;
  }
  return { c, id: data.user.id, email };
}

const png = (bytes = 200) => {
  const b = new Uint8Array(bytes);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return new Blob([b], { type: "image/png" });
};

try {
  console.log("\nSetting up users…");
  const A = await user("a", { status: "approved" });
  const B = await user("b", { status: "approved" });
  const P = await user("pending");
  const ADM = await user("admin", { status: "approved", role: "admin" });
  const { data: cat } = await service.from("categories").select("id").eq("slug", "gujarat").single();

  console.log("\nSign-up cannot self-grant privileges");
  const { data: pRow } = await P.c.from("profiles").select("role,status").eq("id", P.id).single();
  check("metadata role/status ignored → reporter/pending", pRow?.role === "reporter" && pRow?.status === "pending", JSON.stringify(pRow));

  console.log("\nReporter A vs reporter B");
  const { data: draft, error: dErr } = await A.c.from("articles")
    .insert({ author_id: A.id, category_id: cat.id, title: "A ની ખાનગી ડ્રાફ્ટ ખબર", body: "<p>secret</p>", language: "gu" })
    .select("id,status,slug").single();
  check("A can create a draft", !!draft && draft.status === "draft", dErr?.message);

  const { data: bRead } = await B.c.from("articles").select("id").eq("id", draft.id);
  check("B cannot read A's draft", bRead?.length === 0);
  const { data: anonRead } = await anon.from("articles").select("id").eq("id", draft.id);
  check("anonymous cannot read A's draft", anonRead?.length === 0);

  const { data: bUpd } = await B.c.from("articles").update({ title: "hijacked by B" }).eq("id", draft.id).select("id");
  const { data: bDel } = await B.c.from("articles").delete().eq("id", draft.id).select("id");
  const { data: still } = await service.from("articles").select("title").eq("id", draft.id).single();
  check("B cannot edit A's draft", bUpd?.length === 0 && still.title !== "hijacked by B");
  check("B cannot delete A's draft", bDel?.length === 0 && !!still);

  const { error: forgeErr } = await B.c.from("articles").insert({ author_id: A.id, category_id: cat.id, title: "forged as A", language: "gu" });
  check("B cannot create an article as A", !!forgeErr);

  await A.c.from("articles").update({ status: "published" }).eq("id", draft.id);
  const { data: pubRead } = await anon.from("articles").select("id").eq("id", draft.id);
  check("published article is public", pubRead?.length === 1);
  const { data: bUpd2 } = await B.c.from("articles").update({ title: "hijacked" }).eq("id", draft.id).select("id");
  const { data: bDel2 } = await B.c.from("articles").delete().eq("id", draft.id).select("id");
  check("B still cannot edit/delete A's published article", bUpd2?.length === 0 && bDel2?.length === 0);

  const { error: authorErr } = await A.c.from("articles").update({ author_id: B.id }).eq("id", draft.id);
  check("A cannot reassign authorship", !!authorErr);

  await A.c.from("articles").update({ is_featured: true, is_breaking: true }).eq("id", draft.id);
  const { data: flags } = await service.from("articles").select("is_featured,is_breaking").eq("id", draft.id).single();
  check("reporter cannot set featured/breaking", !flags.is_featured && !flags.is_breaking);

  console.log("\nPending reporter");
  const { error: pIns } = await P.c.from("articles").insert({ author_id: P.id, category_id: cat.id, title: "pending tries", language: "gu" });
  check("pending reporter cannot create an article", !!pIns);
  const { error: pStatus } = await P.c.from("profiles").update({ status: "approved" }).eq("id", P.id);
  const { error: pRole } = await P.c.from("profiles").update({ role: "admin" }).eq("id", P.id);
  const { data: pAfter } = await service.from("profiles").select("role,status").eq("id", P.id).single();
  check("cannot change own status", !!pStatus && pAfter.status === "pending");
  check("cannot change own role", !!pRole && pAfter.role === "reporter");
  const { error: pImg } = await P.c.storage.from("article-images").upload(`${P.id}/x.png`, png());
  check("pending reporter cannot upload article images", !!pImg);

  console.log("\nPrivate data");
  const { data: anonProfiles } = await anon.from("profiles").select("mobile,email");
  check("anonymous cannot read profiles (mobile/email)", (anonProfiles ?? []).length === 0);
  const { data: bProfiles } = await B.c.from("profiles").select("id,mobile");
  check("reporter sees only own profile", bProfiles?.length === 1 && bProfiles[0].id === B.id);
  const { data: admProfiles } = await ADM.c.from("profiles").select("id").in("id", [A.id, B.id, P.id]);
  check("admin can read all profiles", admProfiles?.length === 3);

  console.log("\nPayment screenshots (private bucket)");
  const shotPath = `${P.id}/pay-${run}.png`;
  const { error: upErr } = await P.c.storage.from("payment-screenshots").upload(shotPath, png());
  check("owner can upload own screenshot", !upErr, upErr?.message);
  const { error: otherFolder } = await P.c.storage.from("payment-screenshots").upload(`${A.id}/evil.png`, png());
  check("cannot upload into someone else's folder", !!otherFolder);
  const { error: typeErr } = await P.c.storage.from("payment-screenshots").upload(`${P.id}/x.html`, new Blob(["<script>"], { type: "text/html" }));
  check("non-image upload rejected", !!typeErr);
  const { error: bigErr } = await P.c.storage.from("payment-screenshots").upload(`${P.id}/big.png`, png(5 * 1024 * 1024 + 10));
  check("file over 5 MB rejected", !!bigErr);

  const publicUrl = `${URL_}/storage/v1/object/public/payment-screenshots/${shotPath}`;
  const pubRes = await fetch(publicUrl);
  check(`public URL not reachable (HTTP ${pubRes.status})`, !pubRes.ok);
  const authUrlRes = await fetch(`${URL_}/storage/v1/object/payment-screenshots/${shotPath}`, { headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } });
  check(`anon-key URL not reachable (HTTP ${authUrlRes.status})`, !authUrlRes.ok);
  const { error: ownerDl } = await P.c.storage.from("payment-screenshots").download(shotPath);
  const { error: otherDl } = await A.c.storage.from("payment-screenshots").download(shotPath);
  const { data: admDl } = await ADM.c.storage.from("payment-screenshots").download(shotPath);
  check("other reporter cannot read it", !!otherDl);
  check("owner cannot read it back (admins only)", !!ownerDl);
  check("admin can read it", !!admDl);

  const { error: setShot } = await P.c.from("profiles").update({ payment_screenshot_path: shotPath }).eq("id", P.id);
  check("owner can attach screenshot to profile", !setShot, setShot?.message);
  const { error: badShot } = await P.c.from("profiles").update({ payment_screenshot_path: `${A.id}/x.png` }).eq("id", P.id);
  check("cannot attach a path outside own folder", !!badShot);

  await ADM.c.from("profiles").update({ status: "rejected", rejection_reason: "amount mismatch" }).eq("id", P.id);
  await P.c.storage.from("payment-screenshots").upload(`${P.id}/pay2-${run}.png`, png());
  await P.c.from("profiles").update({ payment_screenshot_path: `${P.id}/pay2-${run}.png` }).eq("id", P.id);
  const { data: reapplied } = await service.from("profiles").select("status,rejection_reason").eq("id", P.id).single();
  check("rejected reporter re-upload → back to pending", reapplied.status === "pending" && !reapplied.rejection_reason);

  console.log("\nAdmin");
  const { data: admUpd } = await ADM.c.from("articles").update({ is_breaking: true }).eq("id", draft.id).select("is_breaking");
  check("admin can edit any article / set breaking", admUpd?.[0]?.is_breaking === true);
  const { error: admSelf } = await ADM.c.from("profiles").update({ status: "suspended" }).eq("id", ADM.id);
  check("admin cannot suspend themselves", !!admSelf);
  const { error: catErr } = await A.c.from("categories").insert({ slug: `x${run}`, name_gu: "x", name_en: "x" });
  check("reporter cannot create categories", !!catErr);
  const { error: setErr } = await A.c.from("site_settings").upsert({ key: "featured_slots", value: [1] });
  check("reporter cannot change site settings", !!setErr);

  console.log("\nGujarati slugs and search");
  check(`slug keeps Gujarati ("${draft.slug}")`, draft.slug === "a-ની-ખાનગી-ડ્રાફ્ટ-ખબર");
  const { data: s1 } = await anon.rpc("search_articles", { q: "ખાનગી", lang: "gu", lim: 10 });
  check("search finds a Gujarati word", (s1 ?? []).some((r) => r.id === draft.id));
  const { data: s2 } = await anon.rpc("search_articles", { q: "ડ્રાફ્ટ", lang: "gu", lim: 10 });
  check("search finds a word with matras/conjuncts", (s2 ?? []).some((r) => r.id === draft.id));
  const { data: s3 } = await anon.rpc("search_articles", { q: "ખાનગી", lang: "en", lim: 10 });
  check("search respects language", (s3 ?? []).length === 0);
  await A.c.from("articles").update({ status: "draft" }).eq("id", draft.id);
  const { data: s4 } = await anon.rpc("search_articles", { q: "ખાનગી", lang: "gu", lim: 10 });
  check("search never returns drafts", !(s4 ?? []).some((r) => r.id === draft.id));
} catch (e) {
  failed++;
  console.error("\nUnexpected error:", e);
} finally {
  for (const id of created) {
    const { data: files } = await service.storage.from("payment-screenshots").list(id);
    if (files?.length) await service.storage.from("payment-screenshots").remove(files.map((f) => `${id}/${f.name}`));
    await service.auth.admin.deleteUser(id);
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
