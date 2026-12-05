export default function Loading() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="skeleton h-8 w-48 rounded-lg" />
      <div className="skeleton h-28 rounded-2xl" />
      <div className="skeleton h-64 rounded-2xl" />
    </div>
  );
}
