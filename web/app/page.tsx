// web/app/page.tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Card from "./Card";
import CardSkeleton from "./CardSkeleton";
import { api, type Subject } from "@/lib/api";

const REFILL_AT = 2;

export default function Home() {
  const [queue, setQueue] = useState<Subject[]>([]);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState("");
  const seen = useRef(new Set<string>());
  const fetching = useRef(false);

  // Appends in the background, so the feed never flashes a loader mid-session.
  const load = useCallback(async () => {
    if (fetching.current) return;
    fetching.current = true;
    setPending(true);
    setError("");
    try {
      const list = await api<Subject[]>("/api/feed");
      setQueue((q) => {
        const have = new Set(q.map((s) => s.id));
        return [...q, ...list.filter((s) => !have.has(s.id) && !seen.current.has(s.id))];
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      fetching.current = false;
      setPending(false);
    }
  }, []);

  useEffect(() => {
    if (queue.length <= REFILL_AT) load();
  }, [queue.length, load]);

  // Preload the next two photos.
  useEffect(() => {
    queue.slice(1, 3).forEach((s) => { new Image().src = `${s.image_url}?tr=w-800`; });
  }, [queue]);

  function next(id: string) {
    seen.current.add(id);
    if (queue.length <= 1) setPending(true);
    setQueue((q) => q.filter((s) => s.id !== id));
  }

  const current = queue[0];

  if (current) {
    return (
      <>
        <h1 className="sr-only">Vote</h1>
        <Card key={current.id} initial={current} onDone={() => next(current.id)} />
      </>
    );
  }

  if (pending) return <CardSkeleton />;

  return (
    <div className="grid justify-items-center gap-3 py-24 text-center">
      <h1>{error ? "Something went wrong" : "All caught up"}</h1>
      <p role={error ? "alert" : undefined} className="text-label text-muted">
        {error || "You’ve voted on everything here."}
      </p>
      {!error && <Link href="/add" className="btn smash">Add a photo</Link>}
      <button type="button" className="btn" onClick={load}>{error ? "Try again" : "Check again"}</button>
    </div>
  );
}