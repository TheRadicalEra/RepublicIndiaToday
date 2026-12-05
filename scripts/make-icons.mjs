import sharp from "sharp";
import { mkdirSync } from "node:fs";

mkdirSync("public/brand", { recursive: true });
mkdirSync("public/icons", { recursive: true });

let wordmark; // full-resolution transparent wordmark, reused for the share image
{
  const { data, info } = await sharp("brand/logo-wordmark-source.jpg")
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const LO = 35, HI = 85; // brightness below LO = background, above HI = solid logo
  for (let i = 0; i < data.length; i += 4) {
    const m = Math.max(data[i], data[i + 1], data[i + 2]);
    const a = m <= LO ? 0 : m >= HI ? 1 : (m - LO) / (HI - LO);
    data[i + 3] = Math.round(a * 255);
  }
  const trimmed = wordmark = await sharp(data, { raw: info }).png().toBuffer().then((b) => sharp(b).trim().toBuffer());
  await sharp(trimmed).resize({ height: 160 }).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile("public/brand/logo.png");
}

const emblemSquare = await sharp("brand/logo-emblem-source.jpg").trim({ background: "#000000", threshold: 40 }).toBuffer();
const { width: ew, height: eh } = await sharp(emblemSquare).metadata();
const side = Math.min(ew, eh);
const circle = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}"><circle cx="${side / 2}" cy="${side / 2}" r="${side / 2 - 1}" fill="#fff"/></svg>`);
const emblem = await sharp(emblemSquare)
  .resize(side, side, { fit: "cover" })
  .composite([{ input: circle, blend: "dest-in" }])
  .png().toBuffer();

async function icon(size, scale, background, file) {
  const d = Math.round(size * scale);
  const inner = await sharp(emblem).resize(d, d).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: inner, gravity: "centre" }])
    .png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(file);
}

const clear = { r: 0, g: 0, b: 0, alpha: 0 };
const white = { r: 255, g: 255, b: 255, alpha: 1 };
await icon(192, 1, clear, "public/icons/icon-192.png");
await icon(512, 1, clear, "public/icons/icon-512.png");
await icon(512, 0.8, white, "public/icons/maskable-512.png"); // Android safe zone
await icon(180, 0.92, white, "public/icons/apple-touch-icon.png"); // iOS has no transparency
await icon(48, 1, clear, "src/app/icon.png"); // browser tab
{
  const W = 1200, H = 630;
  const mark = await sharp(wordmark).resize({ width: 820 }).toBuffer();
  const bar = (y, color) => ({ input: { create: { width: W, height: 14, channels: 4, background: color } }, top: y, left: 0 });
  await sharp({ create: { width: W, height: H, channels: 4, background: white } })
    .composite([bar(0, "#ff9933"), bar(H - 14, "#138808"), { input: mark, gravity: "centre" }])
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 88, mozjpeg: true }).toFile("public/brand/og-default.jpg");
}
console.log("logo, icons and share image written");
