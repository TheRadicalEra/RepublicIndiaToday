import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { AwsClient } from "aws4fetch";

const URL_ = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
if (!/127\.0\.0\.1|localhost/.test(URL_)) throw new Error("seed-demo is for local Supabase only");
const db = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const r2 = new AwsClient({
  accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  service: "s3", region: process.env.R2_REGION || "auto",
});
async function putR2(key, body, contentType) {
  const res = await r2.fetch(`${process.env.R2_ENDPOINT.replace(/\/$/, "")}/${process.env.R2_BUCKET}/${key}`, {
    method: "PUT", body, headers: { "Content-Type": contentType },
  });
  if (!res.ok) throw new Error(`R2 upload failed ${res.status}: ${await res.text()}`);
}

async function ensureUser(email, name, role) {
  const { data: list } = await db.auth.admin.listUsers();
  let u = list.users.find((x) => x.email === email);
  if (!u) {
    const { data, error } = await db.auth.admin.createUser({
      email, password: "Password123!", email_confirm: true,
      user_metadata: { name, mobile: "9876543210", city: "Ahmedabad" },
    });
    if (error) throw error;
    u = data.user;
  }
  await db.from("profiles").update({ role, status: "approved" }).eq("id", u.id);
  return u.id;
}

const palette = ["#0b3d91", "#e8590c", "#1b873f", "#7b2cbf", "#c62828", "#00838f", "#5d4037", "#283593"];
async function cover(i, label) {
  const [a, b] = [palette[i % palette.length], palette[(i + 3) % palette.length]];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    <rect width="1200" height="675" fill="url(#g)"/>
    <circle cx="${200 + (i * 137) % 800}" cy="${150 + (i * 89) % 400}" r="220" fill="#fff" opacity="0.08"/>
    <text x="60" y="610" font-family="Helvetica" font-weight="700" font-size="54" fill="#fff" opacity="0.9">${label}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer();
}

const GU = [
  ["gujarat", "રાજકોટમાં ભારે વરસાદ: શહેરના અનેક વિસ્તારોમાં પાણી ભરાયાં, તંત્ર એલર્ટ પર"],
  ["gujarat", "અમદાવાદ મેટ્રોના બીજા તબક્કાનું કામ ઝડપથી આગળ વધ્યું, ગાંધીનગર સુધી ટ્રાયલ રન શરૂ"],
  ["national", "સંસદના શિયાળુ સત્રમાં મહત્વના બિલ રજૂ થશે, વિપક્ષે ચર્ચાની માંગ કરી"],
  ["sports", "ભારતીય ટીમે રોમાંચક મેચમાં ઓસ્ટ્રેલિયાને 5 વિકેટે હરાવ્યું, શ્રેણીમાં 2-1ની લીડ"],
  ["business", "સેન્સેક્સમાં 600 પોઈન્ટનો ઉછાળો, બેંકિંગ અને IT શેરોમાં તેજી"],
  ["technology", "ગુજરાતમાં નવું સેમિકન્ડક્ટર યુનિટ શરૂ થશે, હજારો યુવાનોને રોજગારી મળશે"],
  ["entertainment", "ગુજરાતી ફિલ્મ 'સપનાનું ઘર' બોક્સ ઓફિસ પર સુપરહિટ, પહેલા અઠવાડિયે રેકોર્ડ કમાણી"],
  ["international", "વૈશ્વિક જળવાયુ સંમેલનમાં ભારતે નવા લક્ષ્યો જાહેર કર્યા"],
  ["lifestyle", "શિયાળામાં સ્વસ્થ રહેવા માટે આ 5 દેશી ખોરાક જરૂર ખાઓ"],
  ["gujarat", "સુરતમાં હીરા ઉદ્યોગને નવી ગતિ, નિકાસમાં 12 ટકાનો વધારો નોંધાયો"],
  ["gk", "જાણો ગુજરાતના સૌથી ઊંચા પર્વત ગિરનાર વિશેની રસપ્રદ વાતો"],
  ["national", "દેશભરમાં નવી રેલ સેવાઓ શરૂ, ગુજરાતને ત્રણ નવી વંદે ભારત ટ્રેન મળી"],
  ["sports", "ગુજરાત જાયન્ટ્સે કબડ્ડી લીગમાં સતત ત્રીજી જીત મેળવી"],
  ["gujarat", "વડોદરામાં નવરાત્રિ જેવો માહોલ: ઉત્તરાયણની તૈયારીઓ પૂરજોશમાં"],
  ["business", "સોના-ચાંદીના ભાવમાં ઘટાડો, લગ્નસરાની ખરીદી માટે સારો મોકો"],
  ["technology", "UPI પેમેન્ટમાં નવો રેકોર્ડ: એક મહિનામાં 20 અબજથી વધુ વ્યવહાર"],
];
const EN = [
  ["gujarat", "Heavy rain lashes Rajkot, several areas waterlogged as administration stays alert"],
  ["national", "Winter session of Parliament to take up key bills this week"],
  ["sports", "India beat Australia by five wickets to take 2-1 series lead"],
  ["business", "Sensex jumps 600 points as banking and IT stocks rally"],
  ["technology", "New semiconductor unit in Gujarat set to create thousands of jobs"],
  ["entertainment", "Gujarati film becomes surprise box-office hit in opening week"],
];

const body = (t, lang) => lang === "gu"
  ? `<p>${t}. આ અંગે મળતી માહિતી મુજબ સ્થાનિક તંત્ર દ્વારા જરૂરી પગલાં લેવામાં આવી રહ્યાં છે. નાગરિકોને સાવચેત રહેવા અપીલ કરવામાં આવી છે.</p><h2>શું કહ્યું અધિકારીઓએ?</h2><p>અધિકારીઓએ જણાવ્યું કે પરિસ્થિતિ પર સતત નજર રાખવામાં આવી રહી છે અને આગામી દિવસોમાં વધુ માહિતી આપવામાં આવશે.</p><blockquote>“લોકોની સુરક્ષા અમારી પ્રાથમિકતા છે.”</blockquote><ul><li>હેલ્પલાઇન નંબર જાહેર કરાયો</li><li>ટીમો તૈનાત કરાઈ</li></ul><p>વધુ અપડેટ માટે Republic India Today News સાથે જોડાયેલા રહો.</p>`
  : `<p>${t}. According to officials, the local administration is taking all necessary steps and citizens have been asked to stay cautious.</p><h2>What officials said</h2><p>The situation is being monitored closely and more details will be shared in the coming days.</p><blockquote>“People's safety is our priority.”</blockquote><p>Stay with Republic India Today News for updates.</p>`;

const adminId = await ensureUser("admin@example.com", "Site Admin", "admin");
const reporterId = await ensureUser("reporter@example.com", "રમેશ પટેલ", "reporter");
const { data: cats } = await db.from("categories").select("id,slug");
const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));

await db.from("articles").delete().in("author_id", [adminId, reporterId]);
const now = Date.now();
const all = [...GU.map((x) => [...x, "gu"]), ...EN.map((x) => [...x, "en"])];
const ids = [];
for (const [i, [slug, title, lang]] of all.entries()) {
  const path = `articles/${reporterId}/demo-${i}.webp`;
  await putR2(path, await cover(i, slug.toUpperCase()), "image/webp");
  const { data, error } = await db.from("articles").insert({
    author_id: i % 3 === 0 ? adminId : reporterId,
    category_id: catId[slug], language: lang, title,
    summary: lang === "gu" ? "આ સમાચારની મુખ્ય વિગતો ટૂંકમાં અહીં વાંચો." : "Read the key details of this story in brief.",
    body: body(title, lang), cover_image_path: i === 7 ? null : path, status: "published",
    is_breaking: [0, 2, 3, 16, 18].includes(i), is_featured: [1, 5, 17].includes(i),
    published_at: new Date(now - i * 47 * 60_000).toISOString(),
  }).select("id").single();
  if (error) throw error;
  ids.push(data.id);
}
await db.from("articles").insert({ author_id: reporterId, category_id: catId.gujarat, language: "gu", title: "ડ્રાફ્ટ: હજુ પ્રકાશિત નથી", body: "<p>draft</p>", status: "draft" });
await db.from("site_settings").upsert({ key: "featured_slots", value: [ids[0]] });

const qr = await sharp({ create: { width: 400, height: 400, channels: 3, background: "#fff" } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect x="40" y="40" width="320" height="320" fill="none" stroke="#000" stroke-width="16"/><text x="200" y="215" font-size="40" text-anchor="middle" font-family="Helvetica">DEMO QR</text></svg>`) }])
  .png().toBuffer();
await putR2(`site/${adminId}/qr.png`, qr, "image/png");
await db.from("site_settings").upsert({ key: "payment_qr", value: { path: `site/${adminId}/qr.png`, amount: "₹500", upi_id: "demo@upi", note_gu: "", note_en: "" } });

console.log(`Seeded ${ids.length} articles.\nLogins: admin@example.com / reporter@example.com — password Password123!`);
