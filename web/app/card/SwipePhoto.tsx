
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { animate, m, useTransform, type MotionValue } from "framer-motion";
import { LuImageOff } from "react-icons/lu";
import { cardImage, thumb } from "@/lib/image";
import type { Vote } from "@/lib/votes";

const SWIPE = 110;

type Props = {
  src: string;
  x: MotionValue<number>;
  disabled: boolean;
  choice: Vote | null;
  score: number | null;
  total: number;
  onVote: (v: Vote) => void;
  onSkip: () => void;
};

export default function SwipePhoto({
  src,
  x,
  disabled,
  choice,
  score,
  total,
  onVote,
  onSkip,
}: Props) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [fit, setFit] = useState<"cover" | "contain">("cover");

  const img = useRef<HTMLImageElement>(null);

  const rotate = useTransform(x, [-200, 200], [-10, 10]);
  const yes = useTransform(x, [30, SWIPE], [0, 1]);
  const no = useTransform(x, [-SWIPE, -30], [1, 0]);

  const ready = useCallback(() => {
    const el = img.current;
    if (!el || !el.naturalWidth) return;

    const { width, height } = el.getBoundingClientRect();
    const boxRatio = width / height;
    const imageRatio = el.naturalWidth / el.naturalHeight;

    setFit(
      boxRatio > 0 && Math.abs(imageRatio / boxRatio - 1) > 0.25
        ? "contain"
        : "cover"
    );

    setState("ready");
  }, []);

  // Reset when the photo changes; also handle cached images.
  useEffect(() => {
    setState("loading");
    setFit("cover");

    const el = img.current;
    if (el?.complete && el.naturalWidth) ready();
  }, [src, ready]);

  return (
    <div
      tabIndex={0}
      role="group"
      aria-label="Left arrow to pass, right arrow to smash, Enter for next"
      className="rounded-3xl"
      onClick={onSkip}
      onKeyDown={(e) => {
        if (e.repeat) return;

        if (choice && e.key === "Enter") {
          e.preventDefault();
          onSkip();
          return;
        }

        if (disabled) return;

        if (e.key === "ArrowLeft") {
          e.preventDefault();
          onVote("pass");
        }

        if (e.key === "ArrowRight") {
          e.preventDefault();
          onVote("smash");
        }
      }}
    >
      <m.div
        drag={disabled ? false : "x"}
        dragMomentum={false}
        style={{ x, rotate }}
        initial={{ scale: 0.96 }}
        animate={{ scale: 1 }}
        onDragEnd={(_, i) => {
          const d = i.offset.x + i.velocity.x * 0.2;

          if (d > SWIPE) onVote("smash");
          else if (d < -SWIPE) onVote("pass");
          else animate(x, 0, { type: "spring", bounce: 0.25, duration: 0.35 });
        }}
        className="media relative h-[clamp(18rem,calc(100dvh-19rem),36rem)] w-full touch-pan-y select-none"
      >
        {state === "loading" && (
          <div aria-hidden className="skeleton absolute inset-0" />
        )}

        {state === "error" ? (
          <div className="grid h-full place-content-center justify-items-center gap-2 text-muted">
            <LuImageOff aria-hidden className="size-8" />
            <p className="text-label">Photo didn’t load</p>
          </div>
        ) : (
          <>
            {fit === "contain" && state === "ready" && (
              <img
                aria-hidden
                alt=""
                src={thumb(src, 48)}
                className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-2xl"
              />
            )}

            <img
              {...cardImage(src)}
              ref={img}
              alt="Photo to vote on"
              fetchPriority="high"
              decoding="async"
              onLoad={ready}
              onError={() => setState("error")}
              className={`relative h-full w-full ${
                fit === "cover" ? "object-cover" : "object-contain"
              } ${state === "ready" ? "opacity-100" : "opacity-0"}`}
            />
          </>
        )}

        <m.b
          style={{ opacity: yes }}
          className="smash absolute left-4 top-4 -rotate-6 rounded-xl px-4 py-1 text-display"
        >
          Smash
        </m.b>

        <m.b
          style={{ opacity: no }}
          className="pass absolute right-4 top-4 rotate-6 rounded-xl px-4 py-1 text-display"
        >
          Pass
        </m.b>

        <div role="status" className="absolute inset-x-3 bottom-3">
          {(choice || score !== null) && (
            <m.div
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className="flex items-center justify-between gap-3 rounded-2xl bg-black/70 px-4 py-3 text-white"
            >
              <span>
                <b className="block text-display tabular-nums">
                  {score === null ? "…" : `${score}% smash`}
                </b>

                {score !== null && (
                  <span className="text-label opacity-80">
                    {total} {total === 1 ? "vote" : "votes"}
                  </span>
                )}
              </span>

              {choice && (
                <b className={`${choice} rounded-full px-3 py-1 text-label capitalize`}>
                  You: {choice}
                </b>
              )}
            </m.div>
          )}
        </div>
      </m.div>
    </div>
  );
}
