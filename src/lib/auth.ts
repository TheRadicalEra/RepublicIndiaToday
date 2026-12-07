import "server-only";
import { cache } from "react";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("profiles")
    .select(
      "id,role,name,mobile,email,city,status,rejection_reason,payment_screenshot_path,photo_path,payment_submitted_at,created_at",
    )
    .eq("id", user.id)
    .maybeSingle();
  return (data as Profile) ?? null;
});

export async function requireProfile(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) {
    const locale = await getLocale();
    return redirect({ href: "/login", locale });
  }
  return profile;
}

export function isAdmin(p: Profile | null) {
  return !!p && p.role === "admin" && p.status !== "suspended";
}

export function canWrite(p: Profile | null) {
  return !!p && (isAdmin(p) || p.status === "approved");
}

export async function requireWriter(): Promise<Profile> {
  const profile = await requireProfile();
  if (!canWrite(profile)) {
    const locale = await getLocale();
    return redirect({ href: "/account", locale });
  }
  return profile;
}

export async function requireAdmin(): Promise<Profile> {
  const profile = await requireProfile();
  if (!isAdmin(profile)) {
    const locale = await getLocale();
    return redirect({ href: "/account", locale });
  }
  return profile;
}
