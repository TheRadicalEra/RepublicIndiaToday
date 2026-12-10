"use client";
import { useState } from "react";
import Image from "next/image";
import { inputCls } from "./ui";
import { UserIcon } from "./Icons";

export type TeamCard = { key: number; name: string; designation: string; place: string; photo: string | null };

export function TeamGrid({ members, searchLabel, emptyLabel }: { members: TeamCard[]; searchLabel: string; emptyLabel: string }) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const shown = needle
    ? members.filter((m) => `${m.name} ${m.designation} ${m.place}`.toLowerCase().includes(needle))
    : members;
  return (
    <div className="space-y-4">
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchLabel}
        aria-label={searchLabel} className={`${inputCls} max-w-sm`} />
      {shown.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-8 text-center text-muted">{emptyLabel}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((m) => (
            <li key={m.key} className="overflow-hidden rounded-2xl border border-line bg-surface text-center shadow-sm">
              <div className="relative aspect-[4/5] bg-brand-soft">
                {m.photo ? (
                  <Image src={m.photo} alt={m.name} fill sizes="(min-width:1024px) 200px, 45vw" className="object-cover" />
                ) : (
                  <UserIcon className="absolute inset-0 m-auto h-14 w-14 text-brand/40" />
                )}
              </div>
              <div className="space-y-0.5 p-3">
                <p className="font-head leading-snug font-bold text-ink">{m.name}</p>
                <p className="text-sm font-semibold text-accent">{m.designation}</p>
                {m.place && <p className="text-xs text-muted">{m.place}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
