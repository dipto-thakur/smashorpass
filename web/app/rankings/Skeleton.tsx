// web/app/rankings/Skeleton.tsx
export default function Skeleton() {
  return (
    <div role="status" aria-label="Loading rankings" className="space-y-2">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} aria-hidden className="card flex items-center gap-3 p-3">
          <div className="flex w-7 shrink-0 justify-center">
            <div className="skeleton size-5" />
          </div>
          <div className="skeleton size-14 shrink-0 !rounded-xl" />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex h-[1.625rem] items-center justify-between">
              <div className="skeleton h-5 w-14" />
              <div className="skeleton h-3 w-16" />
            </div>
            <div className="skeleton h-1.5 !rounded-full" />
          </div>
          <div className="skeleton size-11 shrink-0 !rounded-full" />
        </div>
      ))}
    </div>
  );
}