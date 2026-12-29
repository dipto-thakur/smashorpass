// web/app/rankings/Skeleton.tsx
export default function Skeleton() {
    return (
      <ol className="space-y-2" role="status" aria-label="Loading rankings">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="card flex items-center gap-3 p-3">
            <div className="skeleton h-5 w-7" />
            <div className="skeleton size-14" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-5 w-16" />
              <div className="skeleton h-1.5 w-full" />
              <div className="skeleton h-3 w-20" />
            </div>
            <div className="skeleton size-11 !rounded-full" />
          </li>
        ))}
      </ol>
    );
  }