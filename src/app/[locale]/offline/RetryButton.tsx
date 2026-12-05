"use client";
export function RetryButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => location.reload()}
      className="mt-5 rounded-full bg-brand px-6 py-2.5 font-semibold text-on-fill hover:bg-brand-strong">
      {label}
    </button>
  );
}
