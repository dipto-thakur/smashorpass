// web/app/CardSkeleton.tsx
import Reel from "./card/Reel";

const bone = "animate-pulse bg-white/15 motion-reduce:animate-none";

export default function CardSkeleton() {
  return (
    <Reel
      rail={
        <div className="flex flex-col gap-2">
          {[0, 1, 2, 3].map((i) => <div key={i} className={`${bone} size-11 rounded-full`} />)}
        </div>
      }
    >
      <div role="status" aria-label="Loading photo" className={`${bone} h-12 rounded-full`} />
    </Reel>
  );
}