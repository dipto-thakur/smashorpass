"use client";
//web\app\card\Gloss.tsx
import { m, useMotionValue, useTransform, type MotionValue } from "framer-motion";

const layer = "absolute inset-0";
const band = "bg-[linear-gradient(115deg,transparent_40%,rgb(255_255_255/.22)_50%,transparent_60%)]";

// Transform/opacity only, so it costs next to nothing while dragging.
export default function Gloss({ x }: { x?: MotionValue<number> }) {
  const still = useMotionValue(0);
  const drag = x ?? still;
  const shift = useTransform(drag, [-200, 200], ["60%", "-60%"]);
  const glare = useTransform(drag, [-90, 0, 90], [1, 0, 1]);

  return (
    <div aria-hidden className={`pointer-events-none ${layer} overflow-hidden rounded-[inherit]`}>
      <div className={`${layer} bg-[linear-gradient(160deg,rgb(255_255_255/.3),transparent_40%)] [mask-image:linear-gradient(#000,transparent_55%)]`} />
      <m.div style={{ x: shift, opacity: glare }} className={`${layer} ${band}`} />
      <m.div
        initial={{ x: "-100%" }}
        animate={{ x: "100%" }}
        transition={{ duration: 0.9, delay: 0.15, ease: "easeInOut" }}
        className={`${layer} ${band} motion-reduce:hidden`}
      />
      {/* glass rim: gradient masked down to a 1px edge */}
      <div
        className={`${layer} rounded-[inherit] p-px`}
        style={{
          background: "linear-gradient(145deg,rgb(255 255 255/.75),rgb(255 255 255/.05) 42%,rgb(255 255 255/.4))",
          mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
        }}
      />
    </div>
  );
}