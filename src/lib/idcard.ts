import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { IdCardProfile } from "@/lib/types";

export const ID_CARD_COLUMNS =
  "id,role,status,name,mobile,city,photo_path,designation,show_in_team,gender,dob,father_name,blood_group,address,district,pincode,whatsapp,aadhaar_path,id_card_status,id_card_note,id_card_requested_at,id_card_path,member_no,card_issued_at";

export async function getIdCardProfile(id: string): Promise<IdCardProfile | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select(ID_CARD_COLUMNS).eq("id", id).maybeSingle();
  return (data as IdCardProfile | null) ?? null;
}

export function cardNumber(memberNo: number) {
  return `RIT-${String(memberNo).padStart(4, "0")}`;
}
