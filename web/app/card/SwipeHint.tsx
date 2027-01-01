"use client";
//web\app\card\SwipeHint.tsx — direction guide; ends stay tappable for those who can't swipe
import { m, useTransform, type MotionValue } from "framer-motion";
import { LuChevronLeft, LuChevronRight, LuFlame, LuX } from "react-icons/lu";
import { Tap } from "@/components/motion/Tap";
import type { Vote } from "@/lib/votes";

function Arrows({ right }: { right?: boolean }) {
  const Icon = right ? LuChevronRight : LuChevronLeft;
  return (
    <span aria-hidden className="flex text-white/80">
      {[0, 1, 2].map((i) => (
        <m.span
          key={i}
          className="-mx-1 motion-reduce:!opacity-50"
          animate={{ opacity: [0.15, 0.9, 0.15] }}
          // wave travels outward from the centre
          transition={{ duration: 1.4, repeat: Infinity, delay: (right ? i : 2 - i) * 0.18 }}
        >
          <Icon className="size-5" />
        </m.span>
      ))}
    </span>
  );
}

type Props = { x: MotionValue<number>; disabled: boolean; onVote: (v: Vote) => void };

export default function SwipeHint({ x, disabled, onVote }: Props) {
  const passScale = useTransform(x, [-110, 0], [1.3, 1]);
  const smashScale = useTransform(x, [0, 110], [1, 1.3]);

  return (
    <div className={`flex h-12 items-center justify-between transition-opacity ${disabled ? "opacity-40" : ""}`}>
      <m.span style={{ scale: passScale }}>
        <Tap className="grid size-12 place-items-center rounded-full bg-white text-pass shadow-lg" aria-label="Pass" disabled={disabled} onClick={() => onVote("pass")}>
          <LuX aria-hidden className="size-6" />
        </Tap>
      </m.span>
      <Arrows />
      <span aria-hidden className="text-caption font-semibold uppercase tracking-widest text-white/80">Swipe</span>
      <Arrows right />
      <m.span style={{ scale: smashScale }}>
        <Tap className="smash grid size-12 place-items-center rounded-full shadow-lg" aria-label="Smash" disabled={disabled} onClick={() => onVote("smash")}>
          <LuFlame aria-hidden className="size-6" />
        </Tap>
      </m.span>
    </div>
  );
}