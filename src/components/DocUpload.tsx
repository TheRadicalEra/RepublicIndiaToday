"use client";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const TYPES: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX = 5 * 1024 * 1024;

type Labels = { choose: string; change: string; uploading: string; uploaded: string; tooBig: string; badType: string };

export function DocUpload({ userId, name, initialPath, labels }:
  { userId: string; name: string; initialPath: string | null; labels: Labels }) {
  const input = useRef<HTMLInputElement>(null);
  const [path, setPath] = useState(initialPath ?? "");
  const [fileName, setFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    const ext = TYPES[file.type];
    if (!ext) return setError(labels.badType);
    if (file.size > MAX) return setError(labels.tooBig);
    setBusy(true);
    const key = `${userId}/aadhaar-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error: err } = await createClient().storage.from("id-documents").upload(key, file, { contentType: file.type, upsert: false });
    setBusy(false);
    if (err) return setError(err.message);
    setPath(key);
    setFileName(file.name);
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={path} />
      <input ref={input} type="file" accept={Object.keys(TYPES).join(",")} className="sr-only" onChange={onChange} tabIndex={-1} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => input.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl border border-dashed border-brand/50 bg-brand-soft px-4 py-2.5 text-sm font-bold text-brand transition hover:border-brand disabled:opacity-60">
          {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
          {busy ? labels.uploading : path ? labels.change : labels.choose}
        </button>
        {path && !busy && <span className="text-sm font-semibold text-ok">✓ {fileName ?? labels.uploaded}</span>}
      </div>
      {error && <p role="alert" className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
