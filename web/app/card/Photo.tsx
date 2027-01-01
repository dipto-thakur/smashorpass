"use client";
//web\app\card\Photo.tsx — shared by both modes. Give it key={src}.
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { LuImageOff } from "react-icons/lu";
import { blurUrl, photoProps } from "./image";

const MAX_CROP = 0.15; // fill the screen only if at most 15% gets cut

export default function Photo({ src }: { src: string }) {
  const [fit, setFit] = useState<"cover" | "contain" | null>(null); // null = loading
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);

  const ready = useCallback(() => {
    const el = img.current;
    if (!el?.naturalWidth || !el.clientHeight) return;
    const box = el.clientWidth / el.clientHeight;
    const own = el.naturalWidth / el.naturalHeight;
    setFit(1 - Math.min(box, own) / Math.max(box, own) <= MAX_CROP ? "cover" : "contain");
  }, []);

  // cached images can finish before onLoad is attached
  useLayoutEffect(() => { if (img.current?.complete) ready(); }, [ready]);

  if (failed)
    return (
      <div className="grid h-full place-content-center justify-items-center gap-2 text-white/70">
        <LuImageOff aria-hidden className="size-8" />
        <p className="text-label">Photo didn’t load</p>
      </div>
    );

  return (
    <>
      {/* instant placeholder, then the fill behind letterboxed photos */}
      <img aria-hidden alt="" src={blurUrl(src)} draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-60" />
      <img
        {...photoProps(src)}
        ref={img}
        alt="Photo to vote on"
        draggable={false}
        fetchPriority="high"
        decoding="async"
        onLoad={ready}
        onError={() => setFailed(true)}
        className={`relative h-full w-full ${fit === "cover" ? "object-cover object-[50%_35%]" : "object-contain"} ${fit ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}