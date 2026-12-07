"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { login, register, requestPasswordReset, updatePassword, type AuthState } from "@/lib/actions/auth";
import { Field, Notice, SubmitButton, inputCls } from "./ui";

export function LoginForm() {
  const t = useTranslations("auth");
  const [state, action] = useActionState<AuthState, FormData>(login, undefined);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Notice tone="error">{t(state.error)}</Notice>}
      <Field label={t("email")}>
        <input name="email" type="email" required autoComplete="email" inputMode="email"
          defaultValue={state?.fields?.email} className={inputCls} />
      </Field>
      <Field label={t("password")}>
        <input name="password" type="password" required autoComplete="current-password" className={inputCls} />
      </Field>
      <div className="-mt-2 text-right">
        <Link href="/forgot-password" className="text-sm font-semibold text-brand hover:underline">{t("forgotPassword")}</Link>
      </div>
      <SubmitButton className="w-full">{t("login")}</SubmitButton>
      <p className="text-center text-sm text-muted">
        {t("noAccount")} <Link href="/register" className="font-semibold text-brand hover:underline">{t("register")}</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const t = useTranslations("auth");
  const [state, action] = useActionState<AuthState, FormData>(register, undefined);
  if (state?.info) return <Notice tone="ok">{t(state.info)}</Notice>;
  const f = state?.fields ?? {};
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Notice tone="error">{t(state.error)}</Notice>}
      <Field label={t("name")}>
        <input name="name" required minLength={2} maxLength={120} autoComplete="name" defaultValue={f.name} className={inputCls} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("mobile")} hint="10 digits">
          <input name="mobile" type="tel" required inputMode="numeric" pattern="(\+?91)?[6-9][0-9]{9}" autoComplete="tel"
            defaultValue={f.mobile} className={inputCls} />
        </Field>
        <Field label={t("city")}>
          <input name="city" required minLength={2} maxLength={80} autoComplete="address-level2" defaultValue={f.city} className={inputCls} />
        </Field>
      </div>
      <Field label={t("email")}>
        <input name="email" type="email" required autoComplete="email" inputMode="email" defaultValue={f.email} className={inputCls} />
      </Field>
      <Field label={t("password")} hint={t("passwordHint")}>
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={inputCls} />
      </Field>
      <SubmitButton className="w-full">{t("submit")}</SubmitButton>
      <p className="text-center text-sm text-muted">
        {t("haveAccount")} <Link href="/login" className="font-semibold text-brand hover:underline">{t("login")}</Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm({ expired }: { expired?: boolean }) {
  const t = useTranslations("auth");
  const [state, action] = useActionState<AuthState, FormData>(requestPasswordReset, undefined);
  if (state?.info) return <Notice tone="ok">{t(state.info)}</Notice>;
  return (
    <form action={action} className="space-y-4">
      {expired && !state?.error && <Notice tone="error">{t("resetExpired")}</Notice>}
      {state?.error && <Notice tone="error">{t(state.error)}</Notice>}
      <p className="text-sm text-muted">{t("forgotIntro")}</p>
      <Field label={t("email")}>
        <input name="email" type="email" required autoComplete="email" inputMode="email"
          defaultValue={state?.fields?.email} className={inputCls} />
      </Field>
      <SubmitButton className="w-full">{t("sendResetLink")}</SubmitButton>
      <p className="text-center text-sm text-muted">
        <Link href="/login" className="font-semibold text-brand hover:underline">{t("backToLogin")}</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const t = useTranslations("auth");
  const [state, action] = useActionState<AuthState, FormData>(updatePassword, undefined);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Notice tone="error">{t(state.error)}</Notice>}
      <Field label={t("newPassword")} hint={t("passwordHint")}>
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={inputCls} />
      </Field>
      <Field label={t("confirmPassword")}>
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={inputCls} />
      </Field>
      <SubmitButton className="w-full">{t("savePassword")}</SubmitButton>
    </form>
  );
}
