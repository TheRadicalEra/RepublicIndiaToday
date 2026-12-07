"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { setOwnPhoto } from "@/lib/actions/profile";
import { ImagePicker } from "./ImageUpload";
import { Notice } from "./ui";

export function PhotoUpload({ current }: { current: string | null }) {
  const t = useTranslations("account");
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(current);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [removing, startRemove] = useTransition();

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-line bg-surface-2">
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-full w-full object-cover" />
        )}
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <ImagePicker target="avatar"
            labels={{ choose: preview ? t("photoChange") : t("photoUpload"), uploading: t("uploading"), tooBig: t("fileTooBig"), badType: t("fileType") }}
            onUploaded={async (path, url) => {
              const res = await setOwnPhoto(path);
              if (res?.ok) {
                setPreview(url);
                setMsg({ tone: "ok", text: t("photoSaved") });
                router.refresh();
              } else {
                setMsg({ tone: "error", text: res?.error ?? "Error" });
              }
            }} />
          {preview && (
            <button type="button" disabled={removing}
              onClick={() => startRemove(async () => {
                const res = await setOwnPhoto(null);
                if (res?.ok) {
                  setPreview(null);
                  setMsg(null);
                  router.refresh();
                } else {
                  setMsg({ tone: "error", text: res?.error ?? "Error" });
                }
              })}
              className="rounded-xl px-3 py-2.5 text-sm font-bold text-danger hover:bg-danger/10 disabled:opacity-60">
              {t("photoRemove")}
            </button>
          )}
        </div>
        <p className="text-xs text-muted">{t("photoHint")}</p>
        {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      </div>
    </div>
  );
}
