// web/app/add/loading.tsx
export default function Loading() {
    const bone = "animate-pulse bg-line/50 motion-reduce:animate-none";
    return (
      <div className="space-y-4" role="status" aria-label="Loading">
        <div className="space-y-2">
          <div className={`${bone} h-8 w-40 rounded-lg`} />
          <div className={`${bone} h-4 w-56 rounded-md`} />
        </div>
        <div className={`${bone} aspect-[3/4] max-h-[58dvh] w-full rounded-3xl`} />
        <div className={`${bone} h-20 rounded-2xl`} />
        <div className={`${bone} h-[65px] rounded-xl`} />
        <div className={`${bone} h-12 rounded-full`} />
      </div>
    );
  }