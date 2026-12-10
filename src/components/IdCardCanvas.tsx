"use client";
import { useEffect, useRef, useState } from "react";

export type CardText = {
  name: string;
  designation: string;
  lines: { label: string; value: string }[];
  footer: string;
};

const PHOTO = { x: 0.2534, y: 0.2333, w: 0.484, h: 0.3891 };
const NAME_Y = 0.682;
const DESIGNATION_Y = 0.722;
const FIRST_LINE_Y = 0.77;
const LINE_STEP = 0.04;
const FOOTER_Y = 0.988;
const RED = "#c8102e";
const INK = "#111827";

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });
}

function fontStack() {
  const css = getComputedStyle(document.documentElement);
  const families = ["--font-inter", "--font-gujarati-head", "--font-gujarati"]
    .map((v) => css.getPropertyValue(v).trim())
    .filter(Boolean);
  return [...families, "sans-serif"].join(", ");
}

function fitText(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, maxWidth: number, family: string) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (ctx.measureText(text).width > maxWidth && s > size * 0.55) {
    s -= 1;
    ctx.font = `${weight} ${s}px ${family}`;
  }
}

async function drawFront(canvas: HTMLCanvasElement, templateSrc: string, photoSrc: string | null, text: CardText) {
  const family = fontStack();
  const allText = [text.name, text.designation, ...text.lines.map((l) => l.label + l.value), text.footer].join(" ");
  await Promise.all([400, 700, 800].map((w) => document.fonts.load(`${w} 40px ${family}`, allText).catch(() => [])));

  const [tpl, photo] = await Promise.all([loadImage(templateSrc), photoSrc ? loadImage(photoSrc) : Promise.resolve(null)]);
  const W = tpl.naturalWidth;
  const H = tpl.naturalHeight;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(tpl, 0, 0, W, H);

  if (photo) {
    const inset = W * 0.006;
    const bx = PHOTO.x * W + inset, by = PHOTO.y * H + inset;
    const bw = PHOTO.w * W - inset * 2, bh = PHOTO.h * H - inset * 2;
    const scale = Math.max(bw / photo.naturalWidth, bh / photo.naturalHeight);
    const sw = bw / scale, sh = bh / scale;
    const sx = (photo.naturalWidth - sw) / 2, sy = (photo.naturalHeight - sh) / 2;
    ctx.fillStyle = "#fff";
    ctx.fillRect(bx, by, bw, bh);
    ctx.drawImage(photo, sx, sy, sw, sh, bx, by, bw, bh);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const cx = W / 2;
  const maxW = W * 0.88;

  ctx.fillStyle = INK;
  fitText(ctx, text.name.toUpperCase(), 800, W * 0.062, maxW, family);
  ctx.fillText(text.name.toUpperCase(), cx, NAME_Y * H);

  ctx.fillStyle = RED;
  fitText(ctx, text.designation, 700, W * 0.046, maxW, family);
  ctx.fillText(text.designation, cx, DESIGNATION_Y * H);

  const size = W * 0.036;
  text.lines.forEach((line, i) => {
    const y = (FIRST_LINE_Y + i * LINE_STEP) * H;
    const label = `${line.label} : `;
    ctx.font = `500 ${size}px ${family}`;
    const lw = ctx.measureText(label).width;
    fitText(ctx, line.value, 700, size, maxW - lw, family);
    const vw = ctx.measureText(line.value).width;
    const start = cx - (lw + vw) / 2;
    ctx.textAlign = "left";
    ctx.font = `500 ${size}px ${family}`;
    ctx.fillStyle = "#374151";
    ctx.fillText(label, start, y);
    fitText(ctx, line.value, 700, size, maxW - lw, family);
    ctx.fillStyle = INK;
    ctx.fillText(line.value, start + lw, y);
    ctx.textAlign = "center";
  });

  ctx.fillStyle = "#fff";
  fitText(ctx, text.footer, 700, W * 0.03, maxW, family);
  ctx.fillText(text.footer, cx, FOOTER_Y * H - W * 0.006);
}

async function drawBack(canvas: HTMLCanvasElement, templateSrc: string) {
  const tpl = await loadImage(templateSrc);
  canvas.width = tpl.naturalWidth;
  canvas.height = tpl.naturalHeight;
  canvas.getContext("2d")!.drawImage(tpl, 0, 0);
}

function download(canvas: HTMLCanvasElement | null, fileName: string) {
  canvas?.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, "image/png");
}

type Labels = { front: string; back: string; downloadFront: string; downloadBack: string; print: string; loading: string; failed: string; hint: string };

export function IdCardCanvas({ frontSrc, backSrc, photoSrc, text, fileBase, labels }:
  { frontSrc: string; backSrc: string; photoSrc: string | null; text: CardText; fileBase: string; labels: Labels }) {
  const front = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const textKey = JSON.stringify(text);

  useEffect(() => {
    let alive = true;
    const t = JSON.parse(textKey) as CardText;
    Promise.all([drawFront(front.current!, frontSrc, photoSrc, t), drawBack(back.current!, backSrc)])
      .then(() => alive && setState("ready"))
      .catch(() => alive && setState("error"));
    return () => { alive = false; };
  }, [frontSrc, backSrc, photoSrc, textKey]);

  const btn = "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:opacity-50";
  return (
    <div className="space-y-5">
      {state === "loading" && <p className="text-center text-sm text-muted print:hidden">{labels.loading}</p>}
      {state === "error" && <p role="alert" className="text-center text-sm font-semibold text-danger print:hidden">{labels.failed}</p>}
      <div className="id-card-print flex flex-wrap justify-center gap-5">
        <figure className="space-y-1.5 text-center">
          <canvas ref={front} aria-label={labels.front} className="id-card-side w-[300px] max-w-full rounded-lg shadow-md" />
          <figcaption className="text-xs font-semibold text-muted print:hidden">{labels.front}</figcaption>
        </figure>
        <figure className="space-y-1.5 text-center">
          <canvas ref={back} aria-label={labels.back} className="id-card-side w-[300px] max-w-full rounded-lg shadow-md" />
          <figcaption className="text-xs font-semibold text-muted print:hidden">{labels.back}</figcaption>
        </figure>
      </div>
      <div className="flex flex-wrap justify-center gap-2 print:hidden">
        <button type="button" disabled={state !== "ready"} onClick={() => download(front.current, `${fileBase}-front.png`)}
          className={`${btn} bg-brand text-on-fill hover:bg-brand-strong`}>{labels.downloadFront}</button>
        <button type="button" disabled={state !== "ready"} onClick={() => download(back.current, `${fileBase}-back.png`)}
          className={`${btn} bg-brand text-on-fill hover:bg-brand-strong`}>{labels.downloadBack}</button>
        <button type="button" disabled={state !== "ready"} onClick={() => window.print()}
          className={`${btn} border border-line bg-surface text-ink hover:border-brand hover:text-brand`}>{labels.print}</button>
      </div>
      <p className="mx-auto max-w-md text-center text-xs text-muted print:hidden">{labels.hint}</p>
    </div>
  );
}
