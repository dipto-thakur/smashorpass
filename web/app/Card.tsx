"use client";
//web\app\Card.tsx
import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { LuFlame, LuX } from "react-icons/lu";
import { Tap } from "@/components/motion/Tap";
import { api, meter, type Subject } from "@/lib/api";
import { sendVote, setNotice, useNotice, type Vote } from "@/lib/votes";
import SwipePhoto from "./card/SwipePhoto";
import ShareRow from "./card/ShareRow";

const HOLD = 700; // ms the score stays up

export default function Card({ initial, onDone }: { initial: Subject; onDone?: () => void }) {
  const [s, setS] = useState(initial);
  const [choice, setChoice] = useState<Vote | null>(null);
  const [msg, setMsg] = useState("");
  const notice = useNotice();
  const votedAt = useRef(0);
  const leaving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const x = useMotionValue(0);
  const reduce = useReducedMotion();

  const counted = s.smash_count !== undefined;
  const voted = !onDone && counted;
  const revealed = choice !== null || voted; // feed has counts, hidden until you vote

  useEffect(() => {
    if (!onDone) api<Subject>(`/api/s/${initial.id}`).then(setS).catch(() => {});
    return () => clearTimeout(timer.current);
  }, []);

  async function leave(type: Vote) {
    if (leaving.current || !onDone) return;
    leaving.current = true;
    clearTimeout(timer.current);
    await animate(x, type === "smash" ? 500 : -500, { duration: reduce ? 0 : 0.16, ease: "easeIn" });
    onDone();
  }

  async function vote(type: Vote) {
    if (votedAt.current || voted) return void animate(x, 0);
    votedAt.current = performance.now();
    setChoice(type);
    setMsg("");
    animate(x, 0);
    navigator.vibrate?.(10);
    const request = sendVote(s.id, type);

    if (onDone) {
      if (counted) setS({ ...s, total_votes: s.total_votes + 1, smash_count: s.smash_count! + (type === "smash" ? 1 : 0) });
      timer.current = setTimeout(() => leave(type), HOLD);
      request.then(
        r => { setNotice(""); if (!leaving.current) setS(r); },
        () => setNotice("Last vote didn’t save"),
      );
      return;
    }

    try {
      setS(await request);
    } catch (e) {
      setChoice(null);
      setMsg((e as Error).message);
      votedAt.current = 0;
    }
  }

  // 250 ms guard: the click that ends a swipe must not skip
  const skip = () => { if (choice && performance.now() - votedAt.current > 250) leave(choice); };

  return (
    <>
      <SwipePhoto
        src={s.image_url}
        x={x}
        choice={choice}
        disabled={revealed}
        score={revealed && counted ? meter(s) : null}
        total={s.total_votes}
        onVote={vote}
        onSkip={skip}
      />

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Tap className="btn" disabled={revealed} onClick={() => vote("pass")}>
          <LuX aria-hidden className="size-5 text-pass" /> Pass
        </Tap>
        <Tap className="btn smash" disabled={revealed} onClick={() => vote("smash")}>
          <LuFlame aria-hidden className="size-5" /> Smash
        </Tap>
      </div>

      <p role="status" className="min-h-7 pt-2 text-center text-label text-muted">{msg || (onDone ? notice : "")}</p>
      <ShareRow id={s.id} onMessage={setMsg} />
    </>
  );
}