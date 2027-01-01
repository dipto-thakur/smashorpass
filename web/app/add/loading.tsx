// web/app/add/loading.tsx
import Reel from "../card/Reel";

export default function Loading() {
  return (
    <Reel>
      <div role="status" aria-label="Loading" className="mx-auto size-20 animate-pulse rounded-full bg-white/15 motion-reduce:animate-none" />
    </Reel>
  );
}