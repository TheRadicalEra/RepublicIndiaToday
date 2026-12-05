import { HeroSkeleton, ListSkeleton } from "@/components/Skeletons";

export default function Loading() {
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-3 py-4 sm:px-4 lg:grid-cols-[210px_minmax(0,1fr)] lg:py-6 xl:grid-cols-[210px_minmax(0,1fr)_300px]">
      <div className="hidden space-y-2 lg:block">{Array.from({ length: 9 }).map((_, i) => <div key={i} className="skeleton h-10 rounded-xl" />)}</div>
      <div className="space-y-4"><HeroSkeleton /><ListSkeleton count={4} /></div>
      <div className="hidden xl:block"><div className="skeleton h-96 rounded-2xl" /></div>
    </div>
  );
}
