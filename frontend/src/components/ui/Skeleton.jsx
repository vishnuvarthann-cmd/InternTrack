export function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <div className="h-6 w-48 bg-slate-200 rounded" />
          <div className="h-4 w-72 bg-slate-100 rounded" />
        </div>
        <div className="h-9 w-32 bg-slate-200 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-24 bg-white border border-[#E2E8F0] rounded-[12px] p-4">
            <div className="h-3 w-20 bg-slate-100 rounded" />
            <div className="h-7 w-14 bg-slate-200 rounded mt-4" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="h-72 bg-white border border-[#E2E8F0] rounded-[12px]" />
        <div className="h-72 bg-white border border-[#E2E8F0] rounded-[12px]" />
      </div>
    </div>
  );
}
