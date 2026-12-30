// web/app/CardSkeleton.tsx
export default function CardSkeleton() {
  return (
    <div role="status" aria-label="Loading photo">
      <div className="skeleton h-[clamp(18rem,calc(100dvh-19rem),36rem)] !rounded-3xl" />

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="skeleton h-12 !rounded-full" />
        <div className="skeleton h-12 !rounded-full" />
      </div>

      <div className="h-7" />

      <div className="flex justify-between">
        {["w-20", "w-28", "w-20"].map((w, i) => (
          <div key={i} className={`skeleton h-11 !rounded-full ${w}`} />
        ))}
      </div>
    </div>
  );
}