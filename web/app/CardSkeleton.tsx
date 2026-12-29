// web/app/CardSkeleton.tsx
export default function CardSkeleton() {
    return (
      <div className="space-y-3" role="status" aria-label="Loading photo">
        <div className="skeleton h-[clamp(18rem,calc(100dvh-23rem),34rem)] !rounded-3xl" />
        <div className="skeleton h-14" />
        <div className="grid grid-cols-2 gap-3">
          <div className="skeleton h-12 !rounded-full" />
          <div className="skeleton h-12 !rounded-full" />
        </div>
      </div>
    );
  }