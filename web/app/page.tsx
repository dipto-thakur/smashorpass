//web\app\page.tsx
"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Card from "./Card";
import { api, Subject } from "@/lib/api";

export default function Home() {
  const [q, setQ] = useState<Subject[] | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => {
    setErr(""); setQ(null);
    api<Subject[]>("/api/feed").then(setQ).catch(e => setErr(e.message));
  }, []);
  useEffect(load, [load]);
  useEffect(() => { if (q?.[1]) new Image().src = q[1].image_url + "?tr=w-800"; }, [q]);

  if (err) return <div role="alert" className="space-y-4 py-24 text-center"><p>{err}</p><button className="btn" onClick={load}>Try again</button></div>;
  if (!q) return <div aria-label="Loading" className="media h-[min(60dvh,34rem)] motion-safe:animate-pulse" />;
  if (!q.length) return <div className="space-y-4 py-24 text-center"><p className="text-muted">You’ve voted on everything here.</p><Link href="/add" className="btn smash">Add a photo</Link></div>;
  return <Card key={q[0].id} initial={q[0]} onDone={() => (q.length > 1 ? setQ(q.slice(1)) : load())} />;
}