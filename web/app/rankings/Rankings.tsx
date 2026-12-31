//web\app\rankings\Rankings.tsx
"use client";
import { useCallback, useEffect, useState } from "react";
import { LuTrophy } from "react-icons/lu";
import Segmented from "@/components/Segmented";
import { Tap, TapLink } from "@/components/motion/Tap";
import RankRow from "./RankRow";
import Skeleton from "./Skeleton";
import { useRankings } from "./useRankings";

const TYPES = [["top", "Top"], ["voted", "Voted"], ["trending", "Trending"], ["rated", "Rated"]] as const;
const RANGES = [["all", "All-time"], ["week", "Weekly"]] as const;
const HINT: Record<string, string> = {
  top: "Highest smash score, 10+ votes",
  voted: "Most votes",
  trending: "Busiest in the last 24 hours",
  rated: "Best Rate Scale average, 10+ ratings",
};

export default function Rankings() {
  const [type, setType] = useState("top");
  const [range, setRange] = useState("all");
  const [toast, setToast] = useState("");
  const key = type === "trending" ? "type=trending" : `type=${type}&range=${range}`;
  const { list, error, retry } = useRankings(key);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  const share = useCallback(async (id: string, rank: number) => {
    const url = `${location.origin}/s/${id}`;
    try {
      if (navigator.share) await navigator.share({ title: `Rank #${rank}`, url });
      else { await navigator.clipboard.writeText(url); setToast("Link copied"); }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setToast("Couldn’t share");
    }
  }, []);

  return (
    <div className="space-y-3">
      <h1>Rankings</h1>
      <Segmented label="Ranking type" items={TYPES} value={type} onChange={setType} />
      {type !== "trending" && <Segmented label="Time range" items={RANGES} value={range} onChange={setRange} />}
      <p className="text-center text-caption text-muted">{HINT[type]}</p>

      {error && (
        <div role="alert" className="card flex items-center justify-between gap-3 p-3">
          <p className="text-label text-danger">{error}</p>
          <Tap className="btn" onClick={retry}>Retry</Tap>
        </div>
      )}

      {!list && !error && <Skeleton />}

      {list?.length === 0 && (
        <div className="grid justify-items-center gap-2 py-16 text-center">
          <LuTrophy aria-hidden className="size-8 text-muted" />
          <p className="text-title">{type === "rated" ? "Not enough ratings yet" : "Not enough votes yet"}</p>
          <TapLink href="/" className="btn">Start voting</TapLink>
        </div>
      )}

      {!!list?.length && (
        <ol key={key} className="space-y-2">
          {list.map((s, i) => <RankRow key={s.id} s={s} rank={i + 1} onShare={share} />)}
        </ol>
      )}

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 flex justify-center">
        {toast && <span className="rounded-full bg-ink px-4 py-2 text-label text-bg">{toast}</span>}
      </div>
    </div>
  );
}