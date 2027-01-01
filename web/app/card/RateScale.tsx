"use client";
//web\app\card\RateScale.tsx — release to send. Same footprint as the vote card.
import { useEffect, useRef, useState } from "react";
import { m, useMotionValue } from "framer-motion";
import { LuStar } from "react-icons/lu";
import { Tap } from "@/components/motion/Tap";
import { api, type Scale } from "@/lib/api";
import { sendRating, setNotice, useNotice } from "@/lib/votes";
import Reel from "./Reel";
import Photo from "./Photo";
import ShareRow from "./ShareRow";
import ScaleSlider from "./ScaleSlider";

const GRACE = 600; // touch again within this to change your mind
const HOLD = 1800; // results stay up before the next card

export default function RateScale({ id, src, onDone }: { id: string; src: string; onDone?: () => void }) {
  // the feed only sends unrated posts, so it needs no lookup
  const [data, setData] = useState<Scale | null>(onDone ? { count: 0, mine: null } : null);
  const [value, setValue] = useState<number | null>(null);
  const [sent, setSent] = useState(false);
  const [msg, setMsg] = useState("");
  const notice = useNotice();

  const pos = useMotionValue(0);
  const pending = useRef<number | null>(null);
  const grace = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  const alive = useRef(true);
  const left = useRef(false);

  const rated = data?.mine != null;
  const locked = sent || rated || !data;

  useEffect(() => {
    if (onDone) return;
    api<Scale>(`/api/s/${id}/rate`)
      .then((d) => {
        setData(d);
        if (d.mine) { setValue(d.mine); pos.set(d.mine - 1); }
      })
      .catch((e: Error) => setMsg(e.message));
  }, [id]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(grace.current);
      clearTimeout(hold.current);
      // left during the grace window: still send it
      if (pending.current) sendRating(id, pending.current).catch(() => setNotice("Last rating didn’t save"));
    };
  }, []);

  function advance() {
    if (left.current || !onDone) return;
    left.current = true;
    onDone();
  }

  async function submit(v: number) {
    pending.current = null;
    setSent(true);
    setNotice("");
    try {
      const result = await sendRating(id, v);
      if (!alive.current) return;
      setData(result);
      if (result.mine) { setValue(result.mine); pos.set(result.mine - 1); }
      if (onDone) hold.current = setTimeout(advance, HOLD);
    } catch (e) {
      if (!alive.current) return setNotice("Last rating didn’t save");
      setSent(false);
      setValue(null);
      setMsg((e as Error).message);
    }
  }

  function cancel() {
    clearTimeout(grace.current);
    pending.current = null;
  }

  function release(v: number) {
    cancel();
    pending.current = v;
    grace.current = setTimeout(() => submit(v), GRACE);
  }

  const peak = Math.max(1, ...(data?.distribution ?? []));

  const note = msg || (onDone ? notice : "");
  const chip = "flex min-h-11 items-center gap-1.5 rounded-full bg-black/55 px-4 text-label font-semibold";

  return (
    <Reel
      media={
        <div onClick={() => rated && advance()} className="absolute inset-0 select-none [-webkit-touch-callout:none]">
          <Photo key={src} src={src} />
        </div>
      }
      top={onDone && (
        <>
          <span className={chip}><LuStar aria-hidden className="size-4" /> Rate Scale</span>
          {value === null && <Tap className={chip} onClick={advance}>Skip</Tap>}
        </>
      )}
      rail={<ShareRow id={id} onMessage={setMsg} />}
    >
      <div role="status">
        {note && <p className="mb-2 text-center text-label">{note}</p>}
        {rated ? (
          <m.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-black/60 px-4 py-3">
            <p className="flex items-end justify-between">
              <span><b className="text-display tabular-nums">{data.average?.toFixed(1)}</b> <span className="text-label opacity-80">average</span></span>
              <span className="text-label tabular-nums opacity-80">You {data.mine} · {data.count} {data.count === 1 ? "rating" : "ratings"}</span>
            </p>
            <div aria-hidden className="mt-2 flex h-10 items-end gap-1">
              {data.distribution?.map((n, i) => (
                <m.span key={i} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: i * 0.025 }} className={`flex-1 origin-bottom rounded-t ${data.mine === i + 1 ? "bg-smash" : "bg-white/35"}`} style={{ height: `${Math.max(6, (n / peak) * 100)}%` }} />
              ))}
            </div>
          </m.div>
        ) : (
          <p className="text-center text-label font-semibold">{!data ? "Loading…" : sent ? "Saving…" : value ? "Release to send" : "Slide to rate"}</p>
        )}
      </div>
      <ScaleSlider value={value} pos={pos} disabled={locked} onChange={setValue} onGrab={cancel} onRelease={release} onCancel={() => { cancel(); setValue(null); }} />
    </Reel>
  );
}