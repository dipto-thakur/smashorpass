// web/app/rankings/loading.tsx
import Skeleton from "./Skeleton";

export default function Loading() {
  return (
    <div className="space-y-3">
      <h1>Rankings</h1>
      <div className="skeleton h-[3.25rem] !rounded-full" />
      <div className="skeleton h-[3.25rem] !rounded-full" />
      <Skeleton />
    </div>
  );
}