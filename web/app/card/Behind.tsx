"use client";
//web\app\card\Behind.tsx — what shows under the card while it moves
import { m, useTransform, type MotionValue } from "framer-motion";
import Photo from "./Photo";
import { blurUrl } from "./image";

export default function Behind({ x, next, current }: { x: MotionValue<number>; next?: string; current: string }) {
  const scale = useTransform(x, [-160, 0, 160], [1, 0.93, 1]);
  const dim = useTransform(x, [-160, 0, 160], [0, 0.5, 0]);

  // no next photo (share page, last card): soft copy of this one
  if (!next) return <img aria-hidden alt="" src={blurUrl(current)} className="absolute inset-0 h-full w-full object-cover opacity-60" />;

  return (
    <m.div aria-hidden inert style={{ scale }} className="absolute inset-0 overflow-hidden rounded-3xl bg-black">
      <Photo key={next} src={next} />
      <m.div style={{ opacity: dim }} className="absolute inset-0 bg-black" />
    </m.div>
  );
}