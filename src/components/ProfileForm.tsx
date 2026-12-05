"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { updateOwnProfile, type Result } from "@/lib/actions/profile";
import { Field, Notice, SubmitButton, inputCls } from "./ui";

export function ProfileForm({ name, mobile, city }: { name: string; mobile: string; city: string }) {
  const t = useTranslations();
  const [state, action] = useActionState<Result, FormData>(updateOwnProfile, undefined);
  return (
    <form action={action} className="space-y-3">
      {state?.ok && <Notice tone="ok">{t("account.saved")}</Notice>}
      {state?.error && <Notice tone="error">{t("auth.invalidInput")}</Notice>}
      <Field label={t("auth.name")}><input name="name" defaultValue={name} required className={inputCls} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("auth.mobile")}><input name="mobile" type="tel" defaultValue={mobile} required className={inputCls} /></Field>
        <Field label={t("auth.city")}><input name="city" defaultValue={city} required className={inputCls} /></Field>
      </div>
      <SubmitButton variant="secondary">{t("account.save")}</SubmitButton>
    </form>
  );
}
