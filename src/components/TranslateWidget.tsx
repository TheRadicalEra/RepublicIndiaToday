"use client";
import { useState } from "react";

const SCRIPT_ID = "google-translate-script";
const CONTAINER_ID = "google_translate_element";
const LANGUAGES = "en,hi,mr,bn,pa,ta,te,kn,ml,ur,or"; // articles are Gujarati

type TranslateApi = {
  translate: {
    TranslateElement: (new (opts: object, id: string) => unknown) & { InlineLayout: { SIMPLE: unknown } };
  };
};
declare global {
  interface Window { google?: TranslateApi; googleTranslateElementInit?: () => void }
}

function patchDomForTranslate() {
  const proto = Node.prototype as Node & { __gtPatched?: boolean };
  if (proto.__gtPatched) return;
  proto.__gtPatched = true;
  const removeChild = proto.removeChild;
  proto.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) return child;
    return removeChild.call(this, child) as T;
  };
  const insertBefore = proto.insertBefore;
  proto.insertBefore = function <T extends Node>(this: Node, node: T, ref: Node | null): T {
    if (ref && ref.parentNode !== this) return node;
    return insertBefore.call(this, node, ref) as T;
  };
}

function init() {
  const el = document.getElementById(CONTAINER_ID);
  const api = window.google?.translate;
  if (!el || !api) return;
  el.innerHTML = "";
  new api.TranslateElement(
    { pageLanguage: "gu", includedLanguages: LANGUAGES, layout: api.TranslateElement.InlineLayout.SIMPLE, autoDisplay: false },
    CONTAINER_ID,
  );
}

export function TranslateWidget({ label }: { label: string }) {
  const [open, setOpen] = useState(false);

  function start() {
    setOpen(true);
    patchDomForTranslate();
    if (window.google?.translate) {
      requestAnimationFrame(init); // script already loaded (e.g. after visiting another article)
      return;
    }
    window.googleTranslateElementInit = init;
    if (!document.getElementById(SCRIPT_ID)) {
      const s = document.createElement("script");
      s.id = SCRIPT_ID;
      s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      s.async = true;
      document.body.appendChild(s);
    }
  }

  return (
    <div translate="no" className="notranslate inline-flex min-h-9 items-center">
      {!open && (
        <button type="button" onClick={start}
          className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand">
          <span aria-hidden>🌐</span> {label}
        </button>
      )}
      <div id={CONTAINER_ID} className={open ? "" : "hidden"} />
    </div>
  );
}
