"use client";
import { useFormStatus } from "react-dom";

export const inputCls =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[0.95rem] text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 aria-[invalid=true]:border-danger";

export function Field({ label, hint, error, children }:
  { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {children}
      {error ? <span className="block text-xs font-medium text-danger">{error}</span>
        : hint ? <span className="block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function SubmitButton({ children, variant = "primary", name, value, className = "", confirm, disabled = false }:
  { children: React.ReactNode; variant?: "primary" | "secondary" | "danger" | "ghost"; name?: string; value?: string; className?: string; confirm?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "bg-brand text-on-fill hover:bg-brand-strong",
    secondary: "border border-line bg-surface text-ink hover:border-brand hover:text-brand",
    danger: "bg-danger text-on-fill hover:brightness-110",
    ghost: "text-muted hover:bg-surface-2 hover:text-ink",
  }[variant];
  return (
    <button type="submit" name={name} value={value} disabled={pending || disabled}
      onClick={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:cursor-wait disabled:opacity-60 ${styles} ${className}`}>
      {pending && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
      {children}
    </button>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "ok" | "warn" | "error"; children: React.ReactNode }) {
  const cls = {
    info: "border-brand/30 bg-brand-soft text-ink",
    ok: "border-ok/30 bg-ok/10 text-ink",
    warn: "border-warn/30 bg-warn/10 text-ink",
    error: "border-danger/30 bg-danger/10 text-danger",
  }[tone];
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${cls}`}>{children}</div>;
}
