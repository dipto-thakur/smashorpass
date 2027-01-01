"use client";
//web\app\Card.tsx
import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { api, meter, type Subject } from "@/lib/api";
import { sendVote, setNotice, useNotice, type Vote } from "@/lib/votes";
import ScoreBar from "@/components/ScoreBar";
import Reel from "./card/Reel";
import Behind from "./card/Behind";
import SwipePhoto from "./card/SwipePhoto";
import SwipeHint from "./card/SwipeHint";
import ShareRow from "./card/ShareRow";

const HOLD = 700; // ms the score stays up
let learned = false; // stop nudging once they've voted this visit

export default function Card({ initial, nextSrc, onDone }: { initial: Subject; nextSrc?: string; onDone?: () => void }) {
  const [s, setS] = useState(initial);
  const [choice, setChoice] = useState<Vote | null>(null);
  const [msg, setMsg] = useState("");
  const notice = useNotice();
  const votedAt = useRef(0);
  const leaving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const nudge = useRef<ReturnType<typeof animate>>(undefined);
  const x = useMotionValue(0);
  const reduce = useReducedMotion();

  const counted = s.smash_count !== undefined;
  const voted = !onDone && counted;
  const revealed = choice !== null || voted; // feed has counts, hidden until you vote

  useEffect(() => {
    if (!onDone) api<Subject>(`/api/s/${initial.id}`).then(setS).catch(() => {});
    return () => clearTimeout(timer.current);
  }, []);

  // The card rocks both ways, flashing each stamp: "swipe me".
  useEffect(() => {
    if (learned || reduce || voted) return;
    nudge.current = animate(x, [0, -64, 64, 0], { duration: 1.3, delay: 0.6, ease: "easeInOut", repeat: 2, repeatDelay: 3 });
    return () => nudge.current?.stop();
  }, [voted, reduce]);

  async function leave(type: Vote) {
    if (leaving.current || !onDone) return;
    leaving.current = true;
    clearTimeout(timer.current);
    await animate(x, type === "smash" ? 500 : -500, { duration: reduce ? 0 : 0.16, ease: "easeIn" });
    onDone();
  }

  async function vote(type: Vote) {
    nudge.current?.stop();
    if (votedAt.current || voted) return void animate(x, 0);
    learned = true;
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

  const note = msg || (onDone ? notice : "");

  return (
    <Reel
      media={
        <div className="absolute inset-0" onPointerDownCapture={() => nudge.current?.stop()}>
          <Behind x={x} next={nextSrc} current={s.image_url} />
          <SwipePhoto src={s.image_url} x={x} choice={choice} disabled={revealed} onVote={vote} onSkip={skip} />
        </div>
      }
      rail={<ShareRow id={s.id} onMessage={setMsg} />}
    >
      <div role="status">
        {note && <p className="mb-2 text-center text-label">{note}</p>}
        {revealed && (
          <div className="rounded-2xl bg-black/60 px-4 py-3">
            <p className="mb-2 flex items-end justify-between">
              <b className="text-display tabular-nums">{counted ? `${meter(s)}% smash` : "…"}</b>
              <span className="text-label tabular-nums opacity-80">{choice && `You: ${choice} · `}{s.total_votes} {s.total_votes === 1 ? "vote" : "votes"}</span>
            </p>
            {counted && <ScoreBar value={meter(s)} />}
          </div>
        )}
      </div>
      <SwipeHint x={x} disabled={revealed} onVote={vote} />
    </Reel>
  );
}