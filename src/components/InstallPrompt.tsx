"use client";
import { useEffect, useState } from "react";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type Labels = { title: string; body: string; action: string; dismiss: string };

const DISMISS_KEY = "install-dismissed-at";

export function InstallPrompt({ labels }: { labels: Labels }) {
  const [evt, setEvt] = useState<BIPEvent | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      const last = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
      if (Date.now() - last > 1000 * 60 * 60 * 24 * 7) setEvt(e as BIPEvent);
    };
    const onInstalled = () => setEvt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!evt) return null;

  return (
    <div role="dialog" aria-label={labels.title}
      className="fixed inset-x-3 bottom-[4.75rem] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-xl lg:bottom-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={44} height={44} className="rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-ink">{labels.title}</p>
        <p className="text-xs text-muted">{labels.body}</p>
      </div>
      <button type="button" className="rounded-lg px-2 py-1.5 text-xs font-semibold text-muted hover:text-ink"
        onClick={() => { localStorage.setItem(DISMISS_KEY, String(Date.now())); setEvt(null); }}>
        {labels.dismiss}
      </button>
      <button type="button" className="rounded-lg bg-brand px-3 py-1.5 text-sm font-bold text-on-fill hover:bg-brand-strong"
        onClick={async () => { await evt.prompt(); await evt.userChoice; setEvt(null); }}>
        {labels.action}
      </button>
    </div>
  );
}
