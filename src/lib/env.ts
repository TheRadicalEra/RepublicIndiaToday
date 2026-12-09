export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "Republic India Today News";
export const TWITTER_HANDLE = "@Republicitoday";
export const DEFAULT_SHARE_IMAGE = { url: "/brand/og-default.jpg", width: 1200, height: 630, alt: SITE_NAME };

const adsense = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "").trim();
export const ADSENSE_CLIENT = /^ca-pub-\d{10,20}$/.test(adsense) ? adsense : null;
