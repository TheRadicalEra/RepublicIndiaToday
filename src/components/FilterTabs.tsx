import { Link } from "@/i18n/navigation";

export function FilterTabs({ base, current, options }: { base: string; current: string; options: { value: string; label: string }[] }) {
  return (
    <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto">
      {options.map((o) => (
        <Link key={o.value} href={o.value ? `${base}?status=${o.value}` : base}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold ${current === o.value ? "bg-brand text-on-fill" : "border border-line bg-surface text-ink"}`}>
          {o.label}
        </Link>
      ))}
    </div>
  );
}
