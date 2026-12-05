import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Republic India Today News – ગુજરાતી સમાચાર",
    short_name: "Republic India",
    description: "Breaking news from Gujarat and across India in Gujarati and English.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f4f5f7",
    theme_color: "#0b3d91",
    lang: "gu",
    categories: ["news"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "તાજા સમાચાર", url: "/latest", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "English", url: "/en", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
