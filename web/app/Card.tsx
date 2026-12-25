//web\app\Card.tsx
"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { api, meter, Subject } from "@/lib/api";

const REASONS = [["non_consensual", "Posted without consent"], ["minor", "Shows a minor"], ["harassment", "Harassment or bullying"], ["sexual", "Sexual or intimate"], ["impersonation", "Impersonation"], ["inappropriate", "Inappropriate"], ["other", "Other"]];
const spring = { type: "spring", bounce: 0.2, duration: 0.4 } as const;

export default function Card({ initial, onDone }: { initial: Subject; onDone?: () => void }) {
  const [s, setS] = useState(initial);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = s.smash_count !== undefined;
  useEffect(() => { if (!onDone) api<Subject>(`/api/s/${initial.id}`).then(setS).catch(() => {}); }, []);
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-10, 10]);
  const yes = useTransform(x, [30, 120], [0, 1]);
  const no = useTransform(x, [-120, -30], [1, 0]);

  useEffect(() => () => clearTimeout(timer.current), []);
  const back = () => animate(x, 0, spring);

  async function vote(type: "smash" | "pass") {
    if (lock.current) return void back();
    lock.current = true; setBusy(true); setMsg("");
    const fly = back();
if (onDone) timer.current = setTimeout(onDone, 1400);
    try {
      const [r] = await Promise.all([
        api<Subject & { duplicate: boolean }>(`/api/s/${s.id}/vote`, { method: "POST", body: JSON.stringify({ type }) }),
        fly,
      ]);
      setS(r); setMsg(r.duplicate ? "Already voted" : "Vote counted");
      navigator.vibrate?.(20);
      if (onDone) timer.current = setTimeout(onDone, 600);
    } catch (e) {
      const text = (e as Error).message;
      if (text === "Unavailable" && onDone) return onDone();
      setMsg(text); back(); lock.current = false; setBusy(false);
    }
  }

  async function share() {
    const url = `${location.origin}/s/${s.id}`;
    try {
      if (navigator.share) await navigator.share({ text: "Think you can beat this score?", url });
      else { await navigator.clipboard.writeText(url); setMsg("Link copied"); }
    } catch {}
  }

  async function report(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    dialog.current?.close();
    try {
      await api(`/api/s/${s.id}/report`, { method: "POST", body: JSON.stringify({ reason: f.get("reason"), description: f.get("description") }) });
      setMsg("Report sent");
    } catch (x) { setMsg((x as Error).message); }
  }

  const pct = meter(s);
  const link = "min-h-11 px-3 inline-flex items-center text-sm font-semibold text-muted cursor-pointer";

  return (
    <>
      <div tabIndex={0} aria-label="Left arrow to pass, right arrow to smash"
        onKeyDown={e => { if (e.repeat) return; if (e.key === "ArrowLeft") vote("pass"); if (e.key === "ArrowRight") vote("smash"); }}>
        <motion.div drag={busy ? false : "x"} dragMomentum={false} style={{ x, rotate }}
          onDragEnd={(_, i) => { const d = i.offset.x + i.velocity.x * 0.2; if (d > 120) vote("smash"); else if (d < -120) vote("pass"); else back(); }}
          className="media relative h-[min(60dvh,34rem)] w-full touch-pan-y cursor-grab active:cursor-grabbing">
          <img src={s.image_url + "?tr=w-800"} alt="Subject" draggable={false} className="h-full w-full object-cover" />
          <motion.b style={{ opacity: yes }} className="smash absolute left-4 top-4 rounded-xl px-4 py-1 text-3xl">Smash</motion.b>
          <motion.b style={{ opacity: no }} className="pass absolute right-4 top-4 rounded-xl px-4 py-1 text-3xl">Pass</motion.b>
        </motion.div>
      </div>

      <div className="my-4 min-h-14">
  <p className="flex items-baseline justify-between text-sm text-muted">
    <span>{shown ? <><b className="text-3xl tabular-nums text-ink">{pct}%</b> smash</> : "Vote to see the score"}</span>
    <span className="tabular-nums">{s.total_votes} votes</span>
  </p>
  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
    <div className="h-full bg-smash transition-[width] duration-500" style={{ width: shown ? `${pct}%` : 0 }} />
  </div>
</div>

      <div className="grid grid-cols-2 gap-3">
        <button className="btn pass" disabled={busy || (!onDone && shown)} onClick={() => vote("pass")}>Pass</button>
        <button className="btn smash" disabled={busy || (!onDone && shown)} onClick={() => vote("smash")}>Smash</button>
      </div>
      <p role="status" className="min-h-6 pt-2 text-center text-sm">{msg}</p>
      <div className="flex justify-between">
        <button className={link} onClick={share}>Share</button>
        <a className={link} target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${process.env.NEXT_PUBLIC_SITE_URL}/s/${s.id}`)}`}>WhatsApp</a>
        <button className={link} onClick={() => dialog.current?.showModal()}>Report</button>
      </div>

      <dialog ref={dialog} aria-label="Report photo" className="card m-auto w-[min(92vw,26rem)] p-5 text-ink backdrop:bg-black/40">
        <form onSubmit={report} className="space-y-3">
          <h2 className="text-lg font-bold">Report photo</h2>
          <select name="reason" required defaultValue="" className="field">
            <option value="" disabled>Choose a reason</option>
            {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <textarea name="description" maxLength={500} rows={3} placeholder="Details (optional)" className="field py-3" />
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>Cancel</button>
            <button className="btn pass">Send report</button>
          </div>
        </form>
      </dialog>
    </>
  );
}