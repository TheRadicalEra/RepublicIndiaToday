"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { deleteObject } from "@/lib/r2";
import { revalidateArticle, revalidateListings, revalidateTeam } from "@/lib/revalidate";

type Db = Awaited<ReturnType<typeof createClient>>;

async function refreshAuthorPages(supabase: Db, userId: string) {
  const { data } = await supabase.from("articles").select("id")
    .eq("author_id", userId).eq("status", "published").limit(1000);
  if (!data?.length) return;
  for (const a of data) revalidateArticle(a.id);
  revalidateListings();
}

export type Result = { ok?: boolean; error?: string } | undefined;

export async function submitPaymentScreenshot(path: string): Promise<Result> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "auth" };
  if (typeof path !== "string" || !path.startsWith(`${user.id}/`) || path.length > 200) return { error: "path" };
  const { error } = await supabase.from("profiles").update({ payment_screenshot_path: path }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/[locale]/account", "page");
  return { ok: true };
}

export async function updateOwnProfile(_: Result, form: FormData): Promise<Result> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "auth" };
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const mobile = String(form.get("mobile") ?? "").replace(/[\s-]/g, "").slice(0, 20);
  const city = String(form.get("city") ?? "").trim().slice(0, 80);
  if (name.length < 2 || !/^(\+?91)?[6-9]\d{9}$/.test(mobile) || city.length < 2) return { error: "invalid" };
  const { error } = await supabase.from("profiles").update({ name, mobile, city }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/[locale]/account", "page");
  revalidateTeam();
  await refreshAuthorPages(supabase, user.id);
  return { ok: true };
}

export async function setOwnPhoto(path: string | null): Promise<Result> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "auth" };
  if (path !== null && (typeof path !== "string" || !path.startsWith(`avatars/${user.id}/`) || path.length > 200)) return { error: "path" };
  const { data: before } = await supabase.from("profiles").select("photo_path").eq("id", user.id).maybeSingle();
  const { error } = await supabase.from("profiles").update({ photo_path: path }).eq("id", user.id);
  if (error) return { error: error.message };
  const old = before?.photo_path;
  if (old && old !== path && old.startsWith(`avatars/${user.id}/`)) await deleteObject(old).catch(() => {});
  revalidatePath("/[locale]/account", "page");
  revalidateTeam();
  await refreshAuthorPages(supabase, user.id);
  return { ok: true };
}

const GENDERS = ["male", "female", "other"];
const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const text = (form: FormData, key: string, max: number) => String(form.get(key) ?? "").trim().replace(/\s+/g, " ").slice(0, max);

export async function requestIdCard(_: Result, form: FormData): Promise<Result> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "auth" };

  const gender = String(form.get("gender") ?? "");
  const blood_group = String(form.get("blood_group") ?? "");
  const dob = String(form.get("dob") ?? "");
  const pincode = String(form.get("pincode") ?? "").replace(/\s/g, "");
  const whatsapp = String(form.get("whatsapp") ?? "").replace(/[\s-]/g, "").slice(0, 20);
  const aadhaar_path = String(form.get("aadhaar_path") ?? "");
  const age = dob ? (Date.now() - Date.parse(dob)) / (365.25 * 24 * 3600 * 1000) : NaN;

  if (!GENDERS.includes(gender)) return { error: "gender" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || !(age >= 14 && age <= 100)) return { error: "dob" };
  if (!BLOOD.includes(blood_group)) return { error: "blood_group" };
  if (pincode && !/^\d{6}$/.test(pincode)) return { error: "pincode" };
  if (whatsapp && !/^(\+?91)?[6-9]\d{9}$/.test(whatsapp)) return { error: "whatsapp" };
  if (!aadhaar_path.startsWith(`${user.id}/`) || aadhaar_path.length > 200) return { error: "aadhaar" };

  const row = {
    gender, blood_group, dob, pincode, whatsapp, aadhaar_path,
    father_name: text(form, "father_name", 120),
    address: text(form, "address", 300),
    district: text(form, "district", 80),
    id_card_status: "requested",
  };
  if (row.address.length < 5) return { error: "address" };
  if (row.district.length < 2) return { error: "district" };

  const { data: before } = await supabase.from("profiles").select("aadhaar_path,photo_path").eq("id", user.id).maybeSingle();
  if (!before?.photo_path) return { error: "photo" };

  const { error } = await supabase.from("profiles").update(row).eq("id", user.id);
  if (error) return { error: error.message.includes("incomplete") ? "incomplete" : error.code === "42501" ? "notAllowed" : error.message };

  const old = before.aadhaar_path;
  if (old && old !== aadhaar_path) await supabase.storage.from("id-documents").remove([old]);
  revalidatePath("/[locale]/account", "layout");
  revalidatePath("/[locale]/admin/id-cards", "page");
  return { ok: true };
}
