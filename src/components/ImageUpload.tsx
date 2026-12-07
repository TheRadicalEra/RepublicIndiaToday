"use client";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export const MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export type UploadTarget = "article" | "site" | "payment" | "avatar";

async function compress(file: File, maxSide = 1920): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 600 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d")!;
    const encode = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.82));
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let blob = await encode("image/webp");
    if (blob?.type !== "image/webp") {
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      blob = await encode("image/jpeg");
    }
    bitmap.close();
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

export async function uploadImage(target: UploadTarget, file: File, userId?: string): Promise<string> {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error("type");
  if (file.size > (target === "payment" ? MAX_BYTES : 20 * MAX_BYTES)) throw new Error("size");

  if (target === "payment") {
    const path = `${userId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${EXT[file.type]}`;
    const { error } = await createClient().storage.from("payment-screenshots").upload(path, file, {
      contentType: file.type, upsert: false,
    });
    if (error) throw new Error(error.message);
    return path;
  }

  const body = new FormData();
  body.set("kind", target);
  body.set("file", await compress(file, target === "avatar" ? 512 : 1920));
  const res = await fetch("/api/upload", { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error === "size" ? "size" : data.error === "type" ? "type" : data.error || "upload failed");
  return data.key as string;
}

type Labels = { choose: string; uploading: string; tooBig: string; badType: string };

export function ImagePicker({ target, userId, labels, onUploaded, onBusyChange, className = "" }:
  { target: UploadTarget; userId?: string; labels: Labels; onUploaded: (path: string, preview: string) => void | Promise<void>; onBusyChange?: (busy: boolean) => void; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusyState] = useState(false);
  const setBusy = (b: boolean) => { setBusyState(b); onBusyChange?.(b); };
  const [error, setError] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    if (!IMAGE_TYPES.includes(file.type)) return setError(labels.badType);
    if (target === "payment" && file.size > MAX_BYTES) return setError(labels.tooBig);
    setBusy(true);
    try {
      const path = await uploadImage(target, file, userId);
      await onUploaded(path, URL.createObjectURL(file));
    } catch (err) {
      const m = (err as Error).message;
      setError(m === "size" ? labels.tooBig : m === "type" ? labels.badType : m);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <input ref={input} type="file" accept={IMAGE_TYPES.join(",")} className="sr-only" onChange={onChange} tabIndex={-1} />
      <button type="button" disabled={busy} onClick={() => input.current?.click()}
        className="inline-flex items-center gap-2 rounded-xl border border-dashed border-brand/50 bg-brand-soft px-4 py-2.5 text-sm font-bold text-brand transition hover:border-brand disabled:opacity-60">
        {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
        {busy ? labels.uploading : labels.choose}
      </button>
      {error && <p role="alert" className="mt-2 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
