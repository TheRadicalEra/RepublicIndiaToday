"use client";
import { useState } from "react";
import { WhatsAppIcon } from "./Icons";

type Labels = { shareOn: string; share: string; copyLink: string; copied: string };

export function ShareButtons({ url, title, labels }: { url: string; title: string; labels: Labels }) {
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  const btn = "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition";

  async function nativeShare() {
    if (navigator.share) {
      try { await navigator.share({ title, url }); } catch {}
    } else {
      await copy();
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href={`https://wa.me/?text=${enc(`${title}\n${url}`)}`} target="_blank" rel="noopener noreferrer"
        className={`${btn} bg-whatsapp text-on-fill hover:brightness-110`}>
        <WhatsAppIcon /> WhatsApp
      </a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noopener noreferrer"
        aria-label={`${labels.shareOn} Facebook`} className={`${btn} bg-[#1877f2] text-white hover:brightness-110`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M14 8V6.5c0-.8.2-1.3 1.4-1.3H17V2.1A22 22 0 0 0 14.6 2C12.2 2 10.6 3.4 10.6 6v2H8v3.4h2.6V22H14V11.4h2.7L17 8z" /></svg>
        <span className="hidden sm:inline">Facebook</span>
      </a>
      <a href={`https://twitter.com/intent/tweet?text=${enc(title)}&url=${enc(url)}`} target="_blank" rel="noopener noreferrer"
        aria-label={`${labels.shareOn} X`} className={`${btn} bg-ink text-surface hover:opacity-90`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z" /></svg>
      </a>
      <button type="button" onClick={nativeShare} className={`${btn} border border-line text-ink hover:border-brand hover:text-brand`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>
        {labels.share}
      </button>
      <button type="button" onClick={copy} className={`${btn} border border-line text-ink hover:border-brand hover:text-brand`} aria-live="polite">
        {copied ? labels.copied : labels.copyLink}
      </button>
    </div>
  );
}
