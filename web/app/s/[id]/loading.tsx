// web/app/s/[id]/loading.tsx
export default function Loading() {
    return (
      <div className="space-y-3" role="status" aria-label="Loading photo">
        <div className="skeleton h-[min(56dvh,34rem)] !rounded-3xl" />
        <div className="skeleton h-14" />
        <div className="grid grid-cols-2 gap-3">
          <div className="skeleton h-12 !rounded-full" />
          <div className="skeleton h-12 !rounded-full" />
        </div>
      </div>
    );
  }