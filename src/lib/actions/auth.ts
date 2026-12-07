"use server";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/env";

export type AuthState = { error?: string; fields?: Record<string, string>; info?: string } | undefined;

const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "invalidCredentials", fields: { email } };
  redirect({ href: "/account", locale: await getLocale() });
}

export async function register(_: AuthState, form: FormData): Promise<AuthState> {
  const fields = {
    name: str(form, "name", 120),
    mobile: str(form, "mobile", 20).replace(/[\s-]/g, ""),
    email: str(form, "email").toLowerCase(),
    city: str(form, "city", 80),
  };
  const password = String(form.get("password") ?? "");
  const bad =
    fields.name.length < 2 ||
    !/^(\+?91)?[6-9]\d{9}$/.test(fields.mobile) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email) ||
    fields.city.length < 2 ||
    password.length < 8;
  if (bad) return { error: "invalidInput", fields };

  const locale = await getLocale();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: fields.email,
    password,
    options: {
      data: { name: fields.name, mobile: fields.mobile, city: fields.city },
      emailRedirectTo: `${SITE_URL}/auth/confirm?next=${locale === "en" ? "/en/account" : "/account"}`,
    },
  });
  if (error) {
    return { error: /already|registered|exists/i.test(error.message) ? "emailTaken" : "genericError", fields };
  }
  if (data.user && data.user.identities?.length === 0) return { error: "emailTaken", fields };
  if (!data.session) return { info: "checkEmail" };
  redirect({ href: "/account", locale });
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect({ href: "/", locale: await getLocale() });
}

export async function requestPasswordReset(_: AuthState, form: FormData): Promise<AuthState> {
  const email = str(form, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "invalidInput", fields: { email } };
  const locale = await getLocale();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${SITE_URL}/auth/confirm?next=${locale === "en" ? "/en/reset-password" : "/reset-password"}`,
  });
  if (error && /rate|seconds/i.test(error.message)) return { error: "tooManyRequests", fields: { email } };
  return { info: "resetSent" };
}

export async function updatePassword(_: AuthState, form: FormData): Promise<AuthState> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8 || password !== String(form.get("confirm") ?? "")) return { error: "passwordMismatch" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "resetExpired" };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: /different|same/i.test(error.message) ? "samePassword" : "genericError" };
  redirect({ href: "/account", locale: await getLocale() });
}
