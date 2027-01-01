"use client";
//web\app\card\SwipePhoto.tsx
import { animate, m, useTransform, type MotionValue } from "framer-motion";
import type { Vote } from "@/lib/votes";
import Photo from "./Photo";

const SWIPE = 110;
type Props = { src: string; x: MotionValue<number>; disabled: boolean; choice: Vote | null; onVote: (v: Vote) => void; onSkip: () => void };

export default function SwipePhoto({ src, x, disabled, choice, onVote, onSkip }: Props) {
  const rotate = useTransform(x, [-200, 200], [-6, 6]);
  const yes = useTransform(x, [30, SWIPE], [0, 1]);
  const no = useTransform(x, [-SWIPE, -30], [1, 0]);
  const borderRadius = useTransform(x, [-40, 0, 40], [24, 0, 24]); // becomes a card once lifted

  return (
    <m.div
      tabIndex={0}
      role="group"
      aria-label="Left arrow to pass, right arrow to smash, Enter for next"
      drag={disabled ? false : "x"}
      dragMomentum={false}
      style={{ x, rotate, borderRadius }}
      onClick={onSkip}
      onKeyDown={(e) => {
        if (e.repeat) return;
        if (choice && e.key === "Enter") return onSkip();
        if (disabled) return;
        if (e.key === "ArrowLeft") onVote("pass");
        if (e.key === "ArrowRight") onVote("smash");
      }}
      onDragEnd={(_, i) => {
        const d = i.offset.x + i.velocity.x * 0.2;
        if (d > SWIPE) onVote("smash");
        else if (d < -SWIPE) onVote("pass");
        else animate(x, 0, { type: "spring", bounce: 0.25, duration: 0.35 });
      }}
      className="absolute inset-0 bg-black touch-none select-none overflow-hidden [-webkit-touch-callout:none]"
    >
      <Photo key={src} src={src} />
      <m.b style={{ opacity: yes }} className="smash absolute left-5 top-24 -rotate-12 rounded-xl px-4 py-1 text-display">Smash</m.b>
      <m.b style={{ opacity: no }} className="pass absolute right-5 top-24 rotate-12 rounded-xl px-4 py-1 text-display">Pass</m.b>
    </m.div>
  );
}