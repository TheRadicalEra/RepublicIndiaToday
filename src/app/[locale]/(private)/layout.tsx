import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-5xl px-3 py-5 sm:px-4 lg:py-8">{children}</main>;
}
