//web\app\rankings\useRankings.ts
import { useEffect, useReducer, useState } from "react";
import { api, type Subject } from "@/lib/api";

const FRESH = 30_000; // no refetch within 30 s
const cache = new Map<string, { list: Subject[]; at: number }>();

export function useRankings(key: string) {
  const [, render] = useReducer((n: number) => n + 1, 0);
  const [failed, setFailed] = useState({ key: "", text: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < FRESH) return;
    let live = true;
    api<Subject[]>(`/api/rankings?${key}`)
      .then(list => {
        cache.set(key, { list, at: Date.now() });
        if (live) { setFailed({ key: "", text: "" }); render(); }
      })
      .catch((e: Error) => { if (live) setFailed({ key, text: e.message }); });
    return () => { live = false; };
  }, [key, attempt]);

  return {
    list: cache.get(key)?.list,
    error: failed.key === key ? failed.text : "",
    retry: () => { setFailed({ key: "", text: "" }); setAttempt(n => n + 1); },
  };
}