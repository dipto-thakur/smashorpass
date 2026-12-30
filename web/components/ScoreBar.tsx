"use client";
import { useRef } from "react";
import { m, useInView, useReducedMotion } from "framer-motion";

const HEAT = "linear-gradient(90deg, var(--smash) 0%, #f5c518 40%, #ff7a1a 70%, #e5252a 100%)";
const SIZE = { sm: "h-1.5", md: "h-2.5", lg: "h-4" };

type Props = {
  value: number;               // smash %, 0–100
  size?: keyof typeof SIZE;
  delay?: number;              // stagger in lists
  className?: string;
};

export default function ScoreBar({ value, size = "md", delay = 0, className = "" }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();

  const v = Math.min(100, Math.max(0, Math.round(value) || 0));
  const to = seen ? v : 0;
  const hot = v >= 75;

  // hotter score = faster, bouncier fill
  const fill = reduce
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 60 + v * 1.4, damping: 18, delay };

  return (
    <span
      ref={ref}
      role="meter"
      aria-label="Smash rate"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      className={`relative block w-full ${SIZE[size]} ${className}`}
    >
      <span className="absolute inset-0 rounded-full bg-surface-2" />

      {/* gradient spans the whole track: higher score reveals hotter colors */}
      <m.span
        className="absolute inset-0"
        style={{ background: HEAT }}
        initial={{ clipPath: "inset(0 100% 0 0 round 999px)" }}
        animate={{ clipPath: `inset(0 ${100 - to}% 0 0 round 999px)` }}
        transition={fill}
      />

      {/* glow at the tip, strength follows the score */}
      {v > 0 && (
  // clip box: stops the moving layer from widening the page
  <span aria-hidden className="pointer-events-none absolute -inset-x-2 -inset-y-3 overflow-hidden">
    <m.span className="absolute inset-x-2 inset-y-3" initial={{ x: "0%" }} animate={{ x: `${to}%` }} transition={fill}>
      <m.span
        className="absolute left-0 top-1/2 aspect-square h-[220%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[5px]"
        style={{ background: hot ? "#ff3b1f" : "#ffb01f" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: !seen ? 0 : hot && !reduce ? [0.4, 0.9, 0.4] : v / 140 }}
        transition={hot && !reduce ? { duration: 0.9, repeat: 3, delay } : { duration: 0.3, delay }}
      />
    </m.span>
  </span>
)}
    </span>
  );
}