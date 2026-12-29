// web/app/rankings/Rankings.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LuShare, LuTrophy } from "react-icons/lu";
import { api, meter, type Subject } from "@/lib/api";
import Skeleton from "./Skeleton";

const TYPES = [["top", "Top"], ["voted", "Most voted"], ["trending", "Trending"]];
const RANGES = [["all", "All-time"], ["week", "Weekly"]];
const compact = new Intl.NumberFormat("en", { notation: "compact" });

// Survives navigation: revisited tabs render instantly, then refresh.
const cache = new Map<string, Subject[]>();

function Tabs({ label, items, value, onChange }: {
  label: string;
  items: string[][];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="segmented">
      {items.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

export default function Rankings() {
  const [type, setType] = useState("top");
  const [range, setRange] = useState("all");
  const [result, setResult] = useState({ key: "", error: "" });
  const [attempt, setAttempt] = useState(0);
  const [toast, setToast] = useState("");

  const key = type === "trending" ? "type=trending" : `type=${type}&range=${range}`;
  const list = cache.get(key);
  const error = result.key === key ? result.error : "";

  useEffect(() => {
    let live = true;
    api<Subject[]>(`/api/rankings?${key}`)
      .then((l) => {
        cache.set(key, l);
        if (live) setResult({ key, error: "" });
      })
      .catch((e: Error) => live && setResult({ key, error: e.message }));
    return () => { live = false; };
  }, [key, attempt]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  async function share(id: string, rank: number) {
    const url = `${location.origin}/s/${id}`;
    try {
      if (navigator.share) await navigator.share({ title: `Rank #${rank}`, url });
      else {
        await navigator.clipboard.writeText(url);
        setToast("Link copied");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setToast("Couldn’t share");
    }
  }

  function retry() {
    setResult({ key: "", error: "" });
    setAttempt((n) => n + 1);
  }

  return (
    <div className="space-y-3">
      <h1>Rankings</h1>
      <Tabs label="Ranking type" items={TYPES} value={type} onChange={setType} />
      {type !== "trending" && (
        <Tabs label="Time range" items={RANGES} value={range} onChange={setRange} />
      )}

      {error && (
        <div role="alert" className="card flex items-center justify-between gap-3 p-3">
          <p className="text-label text-danger">{error}</p>
          <button type="button" className="btn" onClick={retry}>Retry</button>
        </div>
      )}

      {!list && !error && <Skeleton />}

      {list?.length === 0 && !error && (
        <div className="grid justify-items-center gap-2 py-16 text-center">
          <LuTrophy aria-hidden className="size-8 text-muted" />
          <p className="text-title">Not enough votes yet</p>
          <Link href="/" className="btn">Start voting</Link>
        </div>
      )}

      {!!list?.length && (
        <ol className="space-y-2">
          {list.map((s, i) => {
            const score = meter(s);
            return (
              <li key={s.id} className="card flex items-center gap-3 p-3">
                <b className={`w-7 shrink-0 text-center tabular-nums ${i < 3 ? "text-title text-ink" : "text-label text-muted"}`}>
                  {i + 1}
                </b>
                <Link href={`/s/${s.id}`} className="flex min-w-0 flex-1 items-center gap-3 active:opacity-70">
                  <img
                    src={`${s.image_url}?tr=w-168,h-168`}
                    alt={`Rank ${i + 1} photo`}
                    width={56}
                    height={56}
                    loading={i < 6 ? "eager" : "lazy"}
                    decoding="async"
                    className="size-14 shrink-0 rounded-xl bg-surface-2 object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <b className="block text-title tabular-nums">{score}%</b>
                    <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <span className="block h-full rounded-full bg-accent-ink" style={{ width: `${score}%` }} />
                    </span>
                    <span className="text-caption tabular-nums text-muted">
                      {compact.format(s.total_votes)} {s.total_votes === 1 ? "vote" : "votes"}
                    </span>
                  </span>
                </Link>
                <button type="button" className="icon-btn" aria-label={`Share rank ${i + 1}`} onClick={() => share(s.id, i + 1)}>
                  <LuShare aria-hidden className="size-5" />
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 flex justify-center">
        {toast && <span className="rounded-full bg-ink px-4 py-2 text-label text-bg">{toast}</span>}
      </div>
    </div>
  );
}