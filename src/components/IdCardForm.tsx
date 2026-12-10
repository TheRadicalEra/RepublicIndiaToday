"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { requestIdCard, type Result } from "@/lib/actions/profile";
import { DocUpload } from "./DocUpload";
import { Field, Notice, SubmitButton, inputCls } from "./ui";

type Details = {
  gender: string; dob: string | null; father_name: string; blood_group: string;
  address: string; district: string; pincode: string; whatsapp: string; aadhaar_path: string | null;
};

const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const KNOWN = ["gender", "dob", "blood_group", "address", "district", "pincode", "whatsapp", "aadhaar", "photo", "incomplete", "notAllowed"];

export function IdCardForm({ d, userId }: { d: Details; userId: string }) {
  const t = useTranslations("idcard");
  const ta = useTranslations("account");
  const [state, action] = useActionState<Result, FormData>(requestIdCard, undefined);
  const err = state?.error;
  const errText = err ? (KNOWN.includes(err) ? t(`err_${err}`) : t("errGeneric")) : null;
  return (
    <form action={action} className="space-y-3">
      {errText && <Notice tone="error">{errText}</Notice>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={`${t("gender")} *`}>
          <select name="gender" required defaultValue={d.gender} className={inputCls}>
            <option value="">{t("select")}</option>
            <option value="male">{t("male")}</option>
            <option value="female">{t("female")}</option>
            <option value="other">{t("other")}</option>
          </select>
        </Field>
        <Field label={`${t("dob")} *`}>
          <input name="dob" type="date" required defaultValue={d.dob ?? ""} className={inputCls} />
        </Field>
        <Field label={`${t("bloodGroup")} *`}>
          <select name="blood_group" required defaultValue={d.blood_group} className={inputCls}>
            <option value="">{t("select")}</option>
            {BLOOD.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </Field>
        <Field label={t("fatherName")}>
          <input name="father_name" defaultValue={d.father_name} maxLength={120} className={inputCls} />
        </Field>
        <Field label={`${t("district")} *`}>
          <input name="district" required defaultValue={d.district} maxLength={80} className={inputCls} />
        </Field>
        <Field label={t("pincode")}>
          <input name="pincode" inputMode="numeric" pattern="\d{6}" defaultValue={d.pincode} maxLength={6} className={inputCls} />
        </Field>
        <Field label={t("whatsapp")}>
          <input name="whatsapp" type="tel" defaultValue={d.whatsapp} maxLength={14} className={inputCls} />
        </Field>
      </div>
      <Field label={`${t("address")} *`}>
        <textarea name="address" required rows={2} defaultValue={d.address} maxLength={300} className={inputCls} />
      </Field>
      <div className="space-y-1.5">
        <span className="text-sm font-semibold text-ink">{t("aadhaar")} *</span>
        <DocUpload userId={userId} name="aadhaar_path" initialPath={d.aadhaar_path}
          labels={{ choose: t("aadhaarUpload"), change: t("aadhaarChange"), uploading: ta("uploading"), uploaded: t("aadhaarUploaded"), tooBig: ta("fileTooBig"), badType: t("aadhaarType") }} />
        <p className="text-xs text-muted">{t("aadhaarHint")}</p>
      </div>
      <SubmitButton>{t("request")}</SubmitButton>
    </form>
  );
}
