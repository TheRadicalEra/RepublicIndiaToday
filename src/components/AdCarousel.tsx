"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";

export type AdSlide = { src: string; link: string } | { promo: true };
type PromoText = { title: string; body: string; cta: string };

const INTERVAL_MS = 4000;
const IDLE_AFTER_TOUCH_MS = 6000;

export function AdCarousel({ slides, label, promo }: { slides: AdSlide[]; label: string; promo: PromoText }) {
  const track = useRef<HTMLDivElement>(null);
  const hovering = useRef(false);
  const lastTouch = useRef(0);
  const [active, setActive] = useState(0);

  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  useEffect(() => {
    if (slides.length < 2) return;
    const id = setInterval(() => {
      const el = track.current;
      if (!el || hovering.current || document.hidden) return;
      if (Date.now() - lastTouch.current < IDLE_AFTER_TOUCH_MS) return;
      const current = Math.round(el.scrollLeft / el.clientWidth);
      el.scrollTo({ left: ((current + 1) % slides.length) * el.clientWidth, behavior: "smooth" });
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, [slides.length]);

  return (
    <aside aria-label={label} className="relative">
      <p className="mb-1 text-[0.7rem] font-semibold tracking-wide text-muted uppercase">{label}</p>
      <div ref={track}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") hovering.current = true; }}
        onPointerLeave={() => { hovering.current = false; }}
        onTouchStart={() => { lastTouch.current = Date.now(); }}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xl border border-line bg-surface-2">
        {slides.map((s, i) => {
          if ("promo" in s) {
            return (
              <Link key="promo" href="/p/contact"
                className="relative flex aspect-[3/1] w-full shrink-0 snap-center flex-col items-center justify-center gap-1 bg-gradient-to-br from-brand to-brand-strong px-4 text-center text-on-fill sm:gap-2">
                <span className="font-head text-lg leading-tight font-bold sm:text-2xl">{promo.title}</span>
                <span className="text-xs text-on-fill/85 sm:text-sm">{promo.body}</span>
                <span className="mt-1 rounded-full bg-surface px-4 py-1.5 text-xs font-bold text-brand sm:text-sm">{promo.cta}</span>
              </Link>
            );
          }
          const img = (
            <Image src={s.src} alt="" fill sizes="(min-width:1280px) 700px, (min-width:1024px) 60vw, 100vw"
              className="object-contain" loading={i === 0 ? "eager" : "lazy"} />
          );
          return (
            <div key={s.src} className="relative aspect-[3/1] w-full shrink-0 snap-center">
              {s.link ? (
                <a href={s.link} target={s.link.startsWith("/") ? undefined : "_blank"}
                  rel="sponsored noopener" aria-label={`${label} ${i + 1}`} className="absolute inset-0">
                  {img}
                </a>
              ) : img}
            </div>
          );
        })}
      </div>
      {slides.length > 1 && (
        <div className="mt-2 flex justify-center gap-1.5">
          {slides.map((s, i) => (
            <button key={"promo" in s ? "promo" : s.src} type="button" onClick={() => { lastTouch.current = Date.now(); go(i); }}
              aria-label={`${i + 1} / ${slides.length}`} aria-current={i === active ? "true" : undefined}
              className={`h-2 rounded-full transition-all ${i === active ? "w-5 bg-brand" : "w-2 bg-line"}`} />
          ))}
        </div>
      )}
    </aside>
  );
}
