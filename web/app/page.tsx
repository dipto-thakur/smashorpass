"use client";
//web\app\page.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { TapLink, Tap } from "@/components/motion/Tap";
import Card from "./Card";
import RateScale from "./card/RateScale";
import { api, type Subject } from "@/lib/api";
import { preload } from "./card/image";
import { flushVotes } from "@/lib/votes";
import CardSkeleton from "./CardSkeleton";

export default function Home() {
  const [q, setQ] = useState<Subject[]>([]);
  const [state, setState] = useState<"loading" | "idle" | "error">("loading");
  const seen = useRef(new Set<string>());
  const fetching = useRef(false);

  const more = useCallback(async () => {
    if (fetching.current) return;
    fetching.current = true;
    setState("loading");
    try {
      await flushVotes();
      const list = await api<Subject[]>("/api/feed");
      const fresh = list.filter(s => !seen.current.has(s.id));
      fresh.forEach(s => seen.current.add(s.id));
      setQ(cur => [...cur, ...fresh]);
      setState("idle");
    } catch {
      setState("error");
    } finally {
      fetching.current = false;
    }
  }, []);

  useEffect(() => { more(); }, [more]);
  useEffect(() => { q.slice(1, 3).forEach(s => preload(s.image_url)); }, [q]);

  const next = () => {
    setQ(cur => cur.slice(1));
    if (q.length <= 3) more();
  };

  const top = q[0];
  if (top?.mode === "rate") return <RateScale key={`rate-${top.id}`} id={top.id} src={top.image_url} onDone={next} />;
  if (top) return <Card key={top.id} initial={top} nextSrc={q[1]?.image_url} onDone={next} />;
  if (state === "loading") return <CardSkeleton />;
  if (state === "error") return <div role="alert" className="space-y-4 py-24 text-center"><p>Couldn’t load photos.</p><Tap className="btn" onClick={more}>Try again</Tap></div>;
  return <div className="space-y-4 py-24 text-center"><p className="text-muted">You’ve voted on everything here.</p><TapLink href="/add" className="btn smash">Add a photo</TapLink></div>;
}