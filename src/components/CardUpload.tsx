"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { issueIdCard } from "@/lib/actions/admin";

const TYPES: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
const MAX = 10 * 1024 * 1024;

type Labels = { choose: string; replace: string; uploading: string; doneEmailed: string; doneNoEmail: string; tooBig: string; badType: string };

export function CardUpload({ reporterId, hasCard, labels }: { reporterId: string; hasCard: boolean; labels: Labels }) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMsg(null);
    const ext = TYPES[file.type];
    if (!ext) return setMsg({ ok: false, text: labels.badType });
    if (file.size > MAX) return setMsg({ ok: false, text: labels.tooBig });
    setBusy(true);
    const path = `${reporterId}/card-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error } = await createClient().storage.from("id-documents").upload(path, file, { contentType: file.type, upsert: false });
    if (error) {
      setBusy(false);
      return setMsg({ ok: false, text: error.message });
    }
    const res = await issueIdCard(reporterId, path);
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: res.error ?? "Error" });
    setMsg({ ok: true, text: res.emailed ? labels.doneEmailed : labels.doneNoEmail });
    router.refresh();
  }

  return (
    <div className="space-y-1.5">
      <input ref={input} type="file" accept={Object.keys(TYPES).join(",")} className="sr-only" onChange={onChange} tabIndex={-1} />
      <button type="button" disabled={busy} onClick={() => input.current?.click()}
        className="inline-flex items-center gap-2 rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-on-fill hover:bg-brand-strong disabled:opacity-60">
        {busy && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
        {busy ? labels.uploading : hasCard ? labels.replace : labels.choose}
      </button>
      {msg && <p role="status" className={`text-xs font-semibold ${msg.ok ? "text-ok" : "text-danger"}`}>{msg.text}</p>}
    </div>
  );
}
