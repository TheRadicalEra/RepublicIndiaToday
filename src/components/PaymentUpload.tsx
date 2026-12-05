"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { submitPaymentScreenshot } from "@/lib/actions/profile";
import { ImagePicker } from "./ImageUpload";
import { Notice } from "./ui";

export function PaymentUpload({ userId, hasExisting }: { userId: string; hasExisting: boolean }) {
  const t = useTranslations("account");
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  return (
    <div className="space-y-3">
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="max-h-64 rounded-xl border border-line" />
      )}
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <ImagePicker target="payment" userId={userId}
        labels={{ choose: hasExisting || preview ? t("reupload") : t("upload"), uploading: t("uploading"), tooBig: t("fileTooBig"), badType: t("fileType") }}
        onUploaded={async (path, url) => {
          const res = await submitPaymentScreenshot(path);
          if (res?.ok) {
            setPreview(url);
            setMsg({ tone: "ok", text: t("uploaded") });
            router.refresh();
          } else {
            setMsg({ tone: "error", text: res?.error ?? "Error" });
          }
        }} />
      <p className="text-xs text-muted">{t("uploadHint")}</p>
    </div>
  );
}
