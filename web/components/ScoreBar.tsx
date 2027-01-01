"use client";
//web\components\ScoreBar.tsx
import { useRef } from "react";
import { m, useInView, useReducedMotion } from "framer-motion";

const HEAT = "linear-gradient(90deg, var(--smash) 0%, #f5c518 40%, #ff7a1a 70%, #e5252a 100%)";
const SIZE = { sm: "h-1.5", md: "h-2.5", lg: "h-4" };

type Props = {
  value: number; // 0–100
  size?: keyof typeof SIZE;
  delay?: number; // stagger in lists
  className?: string;
  label?: string;
};

export default function ScoreBar({ value, size = "md", delay = 0, className = "", label = "Score" }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();

  const v = Math.min(100, Math.max(0, Math.round(value) || 0));
  const to = seen ? v : 0;
  const move = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 60 + v * 1.4, damping: 20, delay };

  return (
    <span ref={ref} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} className={`relative block w-full rounded-full bg-surface-2 ${SIZE[size]} ${className}`}>
      {/* gradient spans the whole track: higher score reveals hotter colors */}
      <m.span
        className="absolute inset-0"
        style={{ background: HEAT }}
        initial={{ clipPath: "inset(0 100% 0 0 round 999px)" }}
        animate={{ clipPath: `inset(0 ${100 - to}% 0 0 round 999px)` }}
        transition={move}
      />
      {/* knob on the tip; glows when hot */}
      {v > 0 && size !== "sm" && (
        <m.span aria-hidden className="absolute inset-0" initial={{ x: "0%" }} animate={{ x: `${to - 100}%` }} transition={move}>
          <span className={`absolute right-0 top-1/2 aspect-square h-[150%] -translate-y-1/2 translate-x-1/2 rounded-full border border-black/10 bg-white ${v >= 75 ? "shadow-[0_0_12px_3px_#ff3b1f]" : "shadow-md"}`} />
        </m.span>
      )}
    </span>
  );
}