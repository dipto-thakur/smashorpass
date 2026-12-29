// web/app/Card.tsx
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { FaWhatsapp } from "react-icons/fa6";
import { LuFlag, LuFlame, LuImageOff, LuShare, LuX } from "react-icons/lu";
import { api, meter, type Subject } from "@/lib/api";

const REASONS = [["non_consensual", "Posted without consent"], ["minor", "Shows a minor"], ["harassment", "Harassment or bullying"], ["sexual", "Sexual or intimate"], ["impersonation", "Impersonation"], ["inappropriate", "Inappropriate"], ["other", "Other"]];
const spring = { type: "spring", bounce: 0.2, duration: 0.4 } as const;
const SWIPE = 110;
const action = "flex min-h-11 items-center gap-2 rounded-full px-3 text-label font-semibold text-muted active:bg-surface-2";

type Vote = "smash" | "pass";

export default function Card({ initial, onDone }: { initial: Subject; onDone?: () => void }) {
  const [s, setS] = useState(initial);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [choice, setChoice] = useState<Vote | null>(null);
  const [image, setImage] = useState<"loading" | "ready" | "error">("loading");

  const lock = useRef(false);
  const alive = useRef(true);
  const advanced = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const img = useRef<HTMLImageElement>(null);

  const shown = s.smash_count !== undefined;
  const voted = !onDone && shown;
  const disabled = busy || voted;
  const pct = meter(s);

  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], reduce ? [0, 0] : [-10, 10]);
  const yes = useTransform(x, [30, SWIPE], [0, 1]);
  const no = useTransform(x, [-SWIPE, -30], [1, 0]);

  useEffect(() => {
    alive.current = true;
    // cached images can finish before React attaches onLoad
    if (img.current?.complete && img.current.naturalWidth) setImage("ready");
    if (!onDone) api<Subject>(`/api/s/${initial.id}`).then(setS).catch(() => {});
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  // Advances the feed exactly once.
  function advance(delay: number) {
    if (!onDone || advanced.current || !alive.current) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      advanced.current = true;
      onDone();
    }, delay);
  }

  const back = () => animate(x, 0, spring);

  async function vote(type: Vote) {
    if (lock.current || voted) return void back();
    lock.current = true;
    setBusy(true);
    setChoice(type);
    setMsg("");
    back();
    navigator.vibrate?.(15);
    advance(1400); // don't hold the feed on a slow network

    try {
      const r = await api<Subject & { duplicate: boolean }>(`/api/s/${s.id}/vote`, {
        method: "POST",
        body: JSON.stringify({ type }),
      });
      setS(r);
      setMsg(r.duplicate ? "Already voted" : "Vote counted");
      advance(700);
    } catch (e) {
      const text = (e as Error).message;
      if (text === "Unavailable" && onDone) return advance(0);
      clearTimeout(timer.current);
      setMsg(text);
      setChoice(null);
      setBusy(false);
      lock.current = false;
    }
  }

  const url = () => `${location.origin}/s/${s.id}`;

  async function share() {
    try {
      if (navigator.share) await navigator.share({ text: "Think you can beat this score?", url: url() });
      else {
        await navigator.clipboard.writeText(url());
        setMsg("Link copied");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setMsg("Couldn’t share");
    }
  }

  async function report(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    dialog.current?.close();
    try {
      await api(`/api/s/${s.id}/report`, {
        method: "POST",
        body: JSON.stringify({ reason: f.get("reason"), description: f.get("description") }),
      });
      form.reset();
      setMsg("Report sent");
    } catch (x) {
      setMsg((x as Error).message);
    }
  }

  return (
    <>
      <div
        tabIndex={0}
        aria-label="Left arrow to pass, right arrow to smash"
        className="rounded-3xl"
        onKeyDown={(e) => {
          if (e.repeat) return;
          if (e.key === "ArrowLeft") vote("pass");
          if (e.key === "ArrowRight") vote("smash");
        }}
      >
        <motion.div
          drag={disabled ? false : "x"}
          dragMomentum={false}
          style={{ x, rotate }}
          onDragEnd={(_, i) => {
            const d = i.offset.x + i.velocity.x * 0.2;
            if (d > SWIPE) vote("smash");
            else if (d < -SWIPE) vote("pass");
            else back();
          }}
          className="media relative h-[clamp(18rem,calc(100dvh-23rem),34rem)] w-full touch-pan-y select-none [-webkit-touch-callout:none]"
        >
          {image === "loading" && <div aria-hidden className="skeleton absolute inset-0" />}
          {image === "error" ? (
            <div className="grid h-full place-content-center justify-items-center gap-2 text-muted">
              <LuImageOff aria-hidden className="size-8" />
              <p className="text-label">Photo didn’t load</p>
            </div>
          ) : (
            <img
              ref={img}
              src={`${s.image_url}?tr=w-800`}
              alt="Photo to vote on"
              draggable={false}
              fetchPriority="high"
              onLoad={() => setImage("ready")}
              onError={() => setImage("error")}
              className={`relative h-full w-full object-cover transition-opacity duration-200 ${image === "ready" ? "opacity-100" : "opacity-0"}`}
            />
          )}
          <motion.b style={{ opacity: yes }} className="smash absolute left-4 top-4 -rotate-6 rounded-xl px-4 py-1 text-display">Smash</motion.b>
          <motion.b style={{ opacity: no }} className="pass absolute right-4 top-4 rotate-6 rounded-xl px-4 py-1 text-display">Pass</motion.b>
          {choice && (
            <b className={`${choice} absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full px-5 py-2 text-title capitalize`}>
              {choice}
            </b>
          )}
        </motion.div>
      </div>

      <div className="my-3 min-h-14">
        <p className="flex items-end justify-between text-label text-muted">
          {shown ? (
            <span><b className="text-display tabular-nums text-ink">{pct}%</b> smash</span>
          ) : (
            <span>{busy ? "Counting…" : "Vote to see the score"}</span>
          )}
          <span className="tabular-nums">{s.total_votes} {s.total_votes === 1 ? "vote" : "votes"}</span>
        </p>
        <div aria-hidden className={`mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2 ${busy && !shown ? "animate-pulse" : ""}`}>
          <div className="h-full rounded-full bg-accent-ink transition-[width] duration-500" style={{ width: shown ? `${pct}%` : 0 }} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn" disabled={disabled} onClick={() => vote("pass")}>
          <LuX aria-hidden className="size-5 text-pass" /> Pass
        </button>
        <button type="button" className="btn smash" disabled={disabled} onClick={() => vote("smash")}>
          <LuFlame aria-hidden className="size-5" /> Smash
        </button>
      </div>

      <p role="status" className="min-h-7 pt-2 text-center text-label text-muted">{msg}</p>

      <div className="flex justify-between">
        <button type="button" className={action} onClick={share}>
          <LuShare aria-hidden className="size-5" /> Share
        </button>
        <button
          type="button"
          className={action}
          onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(url())}`, "_blank", "noopener,noreferrer")}
        >
          <FaWhatsapp aria-hidden className="size-5" /> WhatsApp
        </button>
        <button type="button" className={action} onClick={() => dialog.current?.showModal()}>
          <LuFlag aria-hidden className="size-5" /> Report
        </button>
      </div>

      <dialog
        ref={dialog}
        aria-label="Report photo"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="card mx-auto mb-0 mt-auto w-full max-w-md !rounded-b-none !rounded-t-3xl p-0 text-ink backdrop:bg-black/40"
      >
        <form onSubmit={report} className="space-y-3 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div aria-hidden className="mx-auto h-1 w-10 rounded-full bg-line" />
          <h2>Report photo</h2>
          <select name="reason" aria-label="Reason" required defaultValue="" className="field">
            <option value="" disabled>Choose a reason</option>
            {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <textarea name="description" aria-label="Details" maxLength={500} rows={3} placeholder="Details (optional)" className="field py-3" />
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="submit" className="btn pass">Send report</button>
          </div>
        </form>
      </dialog>
    </>
  );
}