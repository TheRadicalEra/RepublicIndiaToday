import { ArticleSkeleton } from "@/components/Skeletons";

export default function Loading() {
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-3 py-4 sm:px-4 lg:grid-cols-[210px_minmax(0,1fr)] lg:py-6 xl:grid-cols-[210px_minmax(0,1fr)_300px]">
      <div className="hidden lg:block" />
      <ArticleSkeleton />
    </div>
  );
}
