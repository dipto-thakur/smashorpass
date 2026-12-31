"use client";
//web\app\card\RateScale.tsx — 1–10 mode. No swipe, so the slider never fights a drag.
import { useEffect, useState } from "react";
import { LuStar } from "react-icons/lu";
import { Tap } from "@/components/motion/Tap";
import { api, type Scale } from "@/lib/api";
import { sendRating } from "@/lib/votes";
import Photo from "./Photo";
import Gloss from "./Gloss";
import ShareRow from "./ShareRow";

const thumbStyle =
  "[&::-webkit-slider-thumb]:size-8 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-line [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:size-8 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white";

export default function RateScale({ id, src, onDone }: { id: string; src: string; onDone?: () => void }) {
  const [data, setData] = useState<Scale | null>(null);
  const [value, setValue] = useState<number | null>(null); // no preset: avoids anchoring
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let live = true;
    api<Scale>(`/api/s/${id}/rate`)
      .then((d) => live && setData(d))
      .catch((e: Error) => live && setMsg(e.message));
    return () => { live = false; };
  }, [id]);

  function pick(v: number) {
    if (v !== value) navigator.vibrate?.(5);
    setValue(v);
  }

  async function submit() {
    if (!value || busy) return;
    setBusy(true);
    setMsg("");
    try {
      setData(await sendRating(id, value));
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const rated = data?.mine != null;
  const shown = data?.mine ?? value;
  const peak = Math.max(1, ...(data?.distribution ?? []));
  const fill = value ? ((value - 1) / 9) * 100 : 0;

  return (
    <>
      <div className="media relative h-[clamp(16rem,calc(100dvh-25rem),34rem)] w-full">
        <Photo key={src} src={src} />
        <Gloss />
        <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-label font-semibold text-white">
          <LuStar aria-hidden className="size-4" /> Rate Scale
        </span>
        <output className="absolute bottom-3 right-3 rounded-2xl bg-black/70 px-4 py-2 text-white">
          <b className="text-display tabular-nums">{shown ?? "–"}</b>
          <span className="text-label opacity-70"> / 10</span>
        </output>
      </div>

      <div className="card mt-3 min-h-36 p-3">
        {rated ? (
          <>
            <p className="flex items-end justify-between text-label text-muted">
              <span><b className="text-title text-ink tabular-nums">{data.average}</b> average</span>
              <span className="tabular-nums">{data.count} {data.count === 1 ? "rating" : "ratings"}</span>
            </p>
            <ol aria-label="Rating distribution" className="mt-2 flex h-16 items-end gap-1">
              {data.distribution?.map((n, i) => (
                <li key={i} aria-label={`${i + 1}: ${n}`} className="flex h-full flex-1 flex-col justify-end text-center">
                  <span className={`rounded-t ${data.mine === i + 1 ? "bg-accent-ink" : "bg-line"}`} style={{ height: `${Math.max(4, (n / peak) * 75)}%` }} />
                  <span className="text-caption tabular-nums text-muted">{i + 1}</span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={value ?? 5}
              disabled={!data || busy}
              aria-label="Rate Scale, 1 to 10"
              aria-valuetext={value ? `${value} of 10` : "Not chosen"}
              onChange={(e) => pick(Number(e.target.value))}
              onPointerUp={(e) => pick(Number(e.currentTarget.value))}
              className={`h-3 w-full touch-none appearance-none rounded-full disabled:opacity-50 ${thumbStyle}`}
              style={{ background: `linear-gradient(to right, var(--accent-ink) ${fill}%, var(--surface-2) ${fill}%)` }}
            />
            <div aria-hidden className="mt-2 flex justify-between px-2 text-caption text-muted">
              <span>1 · low</span><span>10 · high</span>
            </div>
            <Tap className="btn smash mt-3 w-full" disabled={!value || !data || busy} onClick={submit}>
              {busy ? "Saving…" : value ? `Submit ${value}` : "Slide to rate"}
            </Tap>
          </>
        )}
      </div>

      {rated && onDone && <Tap className="btn mt-3 w-full" onClick={onDone}>Next photo</Tap>}
      <p role="status" className="min-h-7 pt-2 text-center text-label text-muted">{msg}</p>
      <ShareRow id={id} onMessage={setMsg} />
    </>
  );
}