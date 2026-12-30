"use client";
import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { LuFlame, LuX } from "react-icons/lu";
import { Tap } from "@/components/motion/Tap";
import { api, meter, type Subject } from "@/lib/api";
import { sendVote, setNotice, useNotice, type Vote } from "@/lib/votes";
import SwipePhoto from "./card/SwipePhoto";
import ShareRow from "./card/ShareRow";

export default function Card({ initial, onDone }: { initial: Subject; onDone?: () => void }) {
  const [s, setS] = useState(initial);
  const [choice, setChoice] = useState<Vote | null>(null);
  const [msg, setMsg] = useState("");
  const notice = useNotice();
  const lock = useRef(false);
  const x = useMotionValue(0);
  const reduce = useReducedMotion();

  const shown = s.smash_count !== undefined;
  const voted = !onDone && shown;
  const disabled = voted || choice !== null;
  const pct = meter(s);

  useEffect(() => {
    if (!onDone) api<Subject>(`/api/s/${initial.id}`).then(setS).catch(() => {});
  }, []);

  async function vote(type: Vote) {
    if (lock.current || voted) return void animate(x, 0);
    lock.current = true;
    setChoice(type);
    setMsg("");
    navigator.vibrate?.(10);
    const request = sendVote(s.id, type);

    if (onDone) {
      request.then(
        r => setNotice(`Last photo: ${meter(r)}% smash`),
        () => setNotice("Last vote didn’t save"),
      );
      await animate(x, type === "smash" ? 500 : -500, { duration: reduce ? 0 : 0.18, ease: "easeOut" });
      return onDone();
    }

    animate(x, 0);
    const before = s;
    setS({ ...s, total_votes: s.total_votes + 1 });
    try {
      setS(await request);
    } catch (e) {
      setS(before);
      setChoice(null);
      setMsg((e as Error).message);
      lock.current = false;
    }
  }

  return (
    <>
      <SwipePhoto src={s.image_url} x={x} disabled={disabled} choice={choice} onVote={vote} />

      <div className="my-3 min-h-14">
        <p className="flex items-end justify-between text-label text-muted">
          {shown
            ? <span><b className="text-display tabular-nums text-ink">{pct}%</b> smash</span>
            : <span>{choice ? "Counting…" : "Vote to see the score"}</span>}
          <span className="tabular-nums">{s.total_votes} {s.total_votes === 1 ? "vote" : "votes"}</span>
        </p>
        <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full origin-left bg-accent-ink transition-transform duration-500" style={{ transform: `scaleX(${shown ? pct / 100 : 0})` }} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Tap className="btn" disabled={disabled} onClick={() => vote("pass")}>
          <LuX aria-hidden className="size-5 text-pass" /> Pass
        </Tap>
        <Tap className="btn smash" disabled={disabled} onClick={() => vote("smash")}>
          <LuFlame aria-hidden className="size-5" /> Smash
        </Tap>
      </div>

      <p role="status" className="min-h-7 pt-2 text-center text-label text-muted">{msg || (onDone ? notice : "")}</p>
      <ShareRow id={s.id} onMessage={setMsg} />
    </>
  );
}