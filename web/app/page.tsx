"use client";
//web\app\page.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { TapLink, Tap } from "@/components/motion/Tap";
import Card from "./Card";
import { api, type Subject } from "@/lib/api";
import { cardImage } from "@/lib/image";
import { flushVotes } from "@/lib/votes";
import CardSkeleton from "./CardSkeleton";

// Same URL the card will request, so the preload is actually reused.
function preload(url: string) {
  const a = cardImage(url) as { src?: string; srcSet?: string; sizes?: string };
  const img = new Image();
  if (a.sizes) img.sizes = a.sizes;
  if (a.srcSet) img.srcset = a.srcSet;
  if (a.src) img.src = a.src;
}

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

  if (q[0]) return <Card key={q[0].id} initial={q[0]} onDone={next} />;
  if (state === "loading") return <CardSkeleton />;
  if (state === "error") return <div role="alert" className="space-y-4 py-24 text-center"><p>Couldn’t load photos.</p><Tap className="btn" onClick={more}>Try again</Tap></div>;
  return <div className="space-y-4 py-24 text-center"><p className="text-muted">You’ve voted on everything here.</p><TapLink href="/add" className="btn smash">Add a photo</TapLink></div>;
}