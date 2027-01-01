"use client";
//web\app\card\ScaleSlider.tsx — 1–10 heat slider with magnetic detents
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { m, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";

// ScoreBar heat ramp, one colour per step
const HEAT = ["#b6f23a", "#cfe22f", "#e5d025", "#f5c518", "#fbab19", "#ff931a", "#ff7a1a", "#f65a20", "#ee3f26", "#e5252a"];

type Props = {
  value: number | null;
  pos: MotionValue<number>; // 0–9, continuous
  disabled: boolean;
  onChange: (v: number) => void;
  onGrab: () => void;
  onRelease: (v: number) => void;
  onCancel: () => void;
};

export default function ScaleSlider({ value, pos, disabled, onChange, onGrab, onRelease, onCancel }: Props) {
  const reduce = useReducedMotion();
  const [held, setHeld] = useState(false);
  const drag = useRef<{ left: number; width: number; v: number } | null>(null);

  // the spring adds weight: the thumb trails the finger slightly
  const spring = useSpring(pos, { stiffness: 600, damping: 42, mass: 0.9 });
  const shown = reduce ? pos : spring;
  const left = useTransform(shown, (p) => `${(p + 0.5) * 10}%`);

  function set(v: number) {
    if (v !== value) navigator.vibrate?.(8);
    onChange(v);
  }

  function move(clientX: number) {
    const d = drag.current;
    if (!d) return;
    let c = ((clientX - d.left) / d.width) * 10 - 0.5;
    if (c < 0) c *= 0.2; // rubber band at the ends
    if (c > 9) c = 9 + (c - 9) * 0.2;
    const i = Math.min(9, Math.max(0, Math.round(c)));
    const off = c - i;
    // cubic curve: sticks near a number, then slips to the next
    pos.set(Math.abs(off) <= 0.5 ? i + 4 * off ** 3 : c);
    d.v = i + 1;
    set(d.v);
  }

  function down(e: PointerEvent<HTMLDivElement>) {
    if (disabled || drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = { left: r.left, width: r.width, v: value ?? 1 };
    setHeld(true);
    onGrab();
    move(e.clientX);
  }

  function end(commit: boolean) {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setHeld(false);
    pos.set(d.v - 1); // settle on the notch
    if (commit) onRelease(d.v);
    else onCancel();
  }

  function key(e: KeyboardEvent) {
    if (disabled) return;
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (step) {
      e.preventDefault();
      const v = Math.min(10, Math.max(1, (value ?? (step > 0 ? 0 : 2)) + step));
      onGrab();
      pos.set(v - 1);
      set(v);
    } else if (e.key === "Enter" && value) onRelease(value);
  }

  return (
    <div
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label="Rate from 1 to 10. Arrows to choose, Enter to send"
      aria-valuemin={1}
      aria-valuemax={10}
      aria-valuenow={value ?? 1}
      aria-valuetext={value ? `${value} of 10` : "Not rated"}
      aria-disabled={disabled}
      onPointerDown={down}
      onPointerMove={(e) => move(e.clientX)}
      onPointerUp={() => end(true)}
      onPointerCancel={() => end(false)}
      onKeyDown={key}
      className={`relative h-24 w-full cursor-pointer touch-none select-none rounded-2xl ${disabled && value === null ? "opacity-50" : ""}`}
    >
      {/* number rides above the finger, so it is never covered */}
      {value !== null && (
        <m.span
          aria-hidden
          style={{ left, x: "-50%" }}
          animate={{ scale: held ? 1.2 : 1, y: held ? -8 : 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 28 }}
          className="pointer-events-none absolute top-0 grid size-11 place-items-center rounded-full text-title font-black tabular-nums text-black shadow-lg"
        >
          <span className="absolute inset-0 rounded-full" style={{ background: HEAT[value - 1] }} />
          <span className="relative">{value}</span>
        </m.span>
      )}

      {/* rising bars: higher score, taller and hotter */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 grid grid-cols-10 items-end">
        {HEAT.map((color, i) => {
          const lit = value !== null && i < value;
          return (
            <span key={color} className="flex flex-col items-center gap-1.5">
              <m.span
                className="w-[62%] origin-bottom rounded-full transition-colors duration-150"
                style={{ height: 16 + i * 2.5, background: lit ? color : "rgb(255 255 255 / .28)" }}
                // idle wave invites a slide
                animate={value === null && !disabled && !reduce ? { scaleY: [1, 1.25, 1] } : { scaleY: lit && i === value - 1 ? 1.15 : 1 }}
                transition={value === null ? { duration: 0.5, delay: i * 0.06, repeat: Infinity, repeatDelay: 2 } : { type: "spring", stiffness: 500, damping: 24 }}
              />
              <span className={`text-caption font-bold tabular-nums ${value === i + 1 ? "text-white" : "text-white/60"}`}>{i + 1}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}