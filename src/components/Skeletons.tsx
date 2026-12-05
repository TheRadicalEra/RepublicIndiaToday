export function HeroSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="skeleton aspect-[16/9]" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-3 w-1/3 rounded" />
        <div className="skeleton h-6 w-11/12 rounded" />
        <div className="skeleton h-6 w-2/3 rounded" />
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex gap-3 rounded-2xl border border-line bg-surface p-3">
          <div className="skeleton aspect-[4/3] w-[38%] shrink-0 rounded-xl sm:w-52" />
          <div className="flex-1 space-y-2.5 py-1">
            <div className="skeleton h-4 w-full rounded" />
            <div className="skeleton h-4 w-4/5 rounded" />
            <div className="skeleton mt-6 h-3 w-1/3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ArticleSkeleton() {
  return (
    <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
      <div className="skeleton h-3 w-40 rounded" />
      <div className="skeleton h-8 w-full rounded" />
      <div className="skeleton h-8 w-3/4 rounded" />
      <div className="skeleton aspect-[16/9] rounded-xl" />
      {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-4 rounded" />)}
    </div>
  );
}
