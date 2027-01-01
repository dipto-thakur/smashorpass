"use client";
// web/app/s/[id]/Modes.tsx
import { useState } from "react";
import type { Subject } from "@/lib/api";
import Card from "../../Card";
import RateScale from "../../card/RateScale";

export default function Modes({ initial, rateFirst = false }: { initial: Subject; rateFirst?: boolean }) {
  const [rate, setRate] = useState(rateFirst);
  return (
    <>
      <div role="group" aria-label="Voting mode" className="segmented fixed inset-x-16 top-[calc(0.5rem+env(safe-area-inset-top))] z-30 mx-auto max-w-64">
        <button type="button" aria-pressed={!rate} onClick={() => setRate(false)}>Pass or Smash</button>
        <button type="button" aria-pressed={rate} onClick={() => setRate(true)}>Rate Scale</button>
      </div>
      {rate ? <RateScale id={initial.id} src={initial.image_url} /> : <Card initial={initial} />}
    </>
  );
}