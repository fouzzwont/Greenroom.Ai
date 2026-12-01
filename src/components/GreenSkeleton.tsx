interface GreenSkeletonProps {
  variant?: "table" | "cards" | "studio";
  rows?: number;
}

export function GreenSkeleton({
  variant = "table",
  rows = 5,
}: GreenSkeletonProps) {
  if (variant === "cards") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl bg-white border border-[#0A5C3A]/10 p-4 space-y-3"
          >
            <div className="h-4 w-1/3 rounded skeleton-green" />
            <div className="h-6 w-3/4 rounded skeleton-green" />
            <div className="h-3 w-full rounded skeleton-green" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "studio") {
    return (
      <div className="space-y-4">
        <div className="rounded-xl bg-white border border-[#0A5C3A]/10 p-5 space-y-3">
          <div className="h-4 w-44 rounded skeleton-green" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="h-16 rounded-lg skeleton-green" />
            <div className="h-16 rounded-lg skeleton-green" />
            <div className="h-16 rounded-lg skeleton-green" />
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#0A5C3A]/10 p-5 space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="h-14 rounded-lg skeleton-green" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 py-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="h-8 w-20 rounded-md skeleton-green shrink-0" />
          <div className="h-8 flex-1 rounded-md skeleton-green" />
          <div className="h-8 w-28 rounded-md skeleton-green shrink-0" />
        </div>
      ))}
    </div>
  );
}
