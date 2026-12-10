import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { IdCardProfile } from "@/lib/types";

export const ID_CARD_COLUMNS =
  "id,role,status,name,mobile,city,photo_path,designation,show_in_team,gender,dob,father_name,blood_group,address,district,pincode,whatsapp,aadhaar_path,id_card_status,id_card_note,id_card_requested_at,member_no,card_issued_at";

export type CardField = "photo" | "aadhaar" | "gender" | "dob" | "blood_group" | "address" | "district";

export async function getIdCardProfile(id: string): Promise<IdCardProfile | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select(ID_CARD_COLUMNS).eq("id", id).maybeSingle();
  return (data as IdCardProfile | null) ?? null;
}

export function missingCardFields(p: IdCardProfile): CardField[] {
  const missing: CardField[] = [];
  if (!p.photo_path) missing.push("photo");
  if (!p.aadhaar_path) missing.push("aadhaar");
  if (!p.gender) missing.push("gender");
  if (!p.dob) missing.push("dob");
  if (!p.blood_group) missing.push("blood_group");
  if (!p.address) missing.push("address");
  if (!p.district) missing.push("district");
  return missing;
}

export function cardNumber(memberNo: number) {
  return `RIT-${String(memberNo).padStart(4, "0")}`;
}

export const TEMPLATE_SIDES = ["front", "back"] as const;
export type TemplateSide = (typeof TEMPLATE_SIDES)[number];
export type IdCardTemplate = Partial<Record<TemplateSide, string>>;
