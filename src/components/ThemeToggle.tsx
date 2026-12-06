"use client";
import { useLayoutEffect } from "react";
import { useLocale } from "next-intl";

export const themeInitScript = `(()=>{try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}})()`;

function savedDark() {
  try {
    const t = localStorage.getItem("theme");
    return t === "dark" || (!t && matchMedia("(prefers-color-scheme: dark)").matches);
  } catch {
    return false;
  }
}

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0c1016" : "#0b3d91");
}

export function ThemeSync() {
  const locale = useLocale();
  useLayoutEffect(() => {
    applyTheme(savedDark());
  }, [locale]);
  return null;
}

export function ThemeToggle({ label }: { label: string }) {
  function toggle() {
    const dark = !document.documentElement.classList.contains("dark");
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
    applyTheme(dark);
  }
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label}
      className="grid h-10 w-10 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-ink">
      <svg viewBox="0 0 24 24" className="h-5 w-5 dark:hidden" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <svg viewBox="0 0 24 24" className="hidden h-5 w-5 dark:block" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
