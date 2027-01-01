//web\app\card\Reel.tsx — full-height stage above the tab bar; controls float on the photo
import type { ReactNode } from "react";

type Props = { media?: ReactNode; top?: ReactNode; rail?: ReactNode; children?: ReactNode };

export default function Reel({ media, top, rail, children }: Props) {
  return (
    <div className="fixed inset-x-0 top-0 bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-[25] mx-auto max-w-md overflow-hidden bg-black text-white">
      {media}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/80 to-transparent" />
      <div className="pointer-events-none absolute inset-x-4 top-[calc(0.75rem+env(safe-area-inset-top))] flex items-center justify-between *:pointer-events-auto">{top}</div>
      {/* one column, so the rail can never cover the panel below it */}
      <div className="pointer-events-none absolute inset-x-4 bottom-3 flex flex-col gap-3 *:pointer-events-auto">
        <div className="-mr-2 self-end">{rail}</div>
        {children}
      </div>
    </div>
  );
}