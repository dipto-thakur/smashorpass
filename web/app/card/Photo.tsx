"use client";
//web\app\card\Photo.tsx — shared by both modes. Give it key={src}.
import { useCallback, useEffect, useRef, useState } from "react";
import { LuImageOff } from "react-icons/lu";
import { cardImage, thumb } from "@/lib/image";

export default function Photo({ src }: { src: string }) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [fit, setFit] = useState<"cover" | "contain">("cover");
  const img = useRef<HTMLImageElement>(null);

  const ready = useCallback(() => {
    const el = img.current;
    if (!el?.naturalWidth) return;
    const box = el.clientWidth / el.clientHeight;
    const own = el.naturalWidth / el.naturalHeight;
    setFit(box > 0 && Math.abs(own / box - 1) > 0.25 ? "contain" : "cover");
    setState("ready");
  }, []);

  // cached images can finish before onLoad is attached
  useEffect(() => { if (img.current?.complete) ready(); }, [ready]);

  if (state === "error")
    return (
      <div className="grid h-full place-content-center justify-items-center gap-2 text-muted">
        <LuImageOff aria-hidden className="size-8" />
        <p className="text-label">Photo didn’t load</p>
      </div>
    );

  return (
    <>
      {state === "loading" && <div aria-hidden className="skeleton absolute inset-0" />}
      {fit === "contain" && (
        <img aria-hidden alt="" src={thumb(src, 48)} className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-2xl" />
      )}
      <img
        {...cardImage(src)}
        ref={img}
        alt="Photo to vote on"
        draggable={false}
        fetchPriority="high"
        decoding="async"
        onLoad={ready}
        onError={() => setState("error")}
        className={`relative h-full w-full transition-opacity duration-200 ${fit === "cover" ? "object-cover" : "object-contain"} ${state === "ready" ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}