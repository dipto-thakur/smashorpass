//web\app\history\useHistory.ts
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api, type Subject } from "@/lib/api";
import { flushVotes, type Vote } from "@/lib/votes";

export type Item = Subject & { cursor: number; vote?: Vote; rating?: number };
type Page = { items: Item[]; next: number | null };
type Kind = "vote" | "rate";

const cache: Record<Kind, Page | null> = { vote: null, rate: null }; // instant on revisit

// refresh the top without losing pages already loaded
function merge(old: Page | null, fresh: Page): Page {
  const last = fresh.items.at(-1)?.cursor;
  if (!old || fresh.next === null || !old.items.some(i => i.cursor === last)) return fresh;
  return { items: [...fresh.items, ...old.items.filter(i => i.cursor < last!)], next: old.next };
}

export function useHistory() {
  const kind: Kind = useSearchParams().get("tab") === "rate" ? "rate" : "vote";
  const [, render] = useReducer((n: number) => n + 1, 0);
  const [failed, setFailed] = useState({ kind: "", text: "" });
  const loading = useRef(new Set<Kind>());

  const load = useCallback(async (before?: number) => {
    if (loading.current.has(kind)) return;
    loading.current.add(kind);
    setFailed({ kind: "", text: "" });
    render();
    try {
      await flushVotes();
      const query = new URLSearchParams({ kind });
      if (before) query.set("before", String(before));
      const page = await api<Page>(`/api/history?${query}`);
      const old = cache[kind];
      cache[kind] = before && old ? { items: [...old.items, ...page.items], next: page.next } : merge(old, page);
    } catch {
      setFailed({ kind, text: "Couldn’t load history." });
    } finally {
      loading.current.delete(kind);
      render();
    }
  }, [kind]);

  useEffect(() => { load(); }, [load]);

  return { data: cache[kind], error: failed.kind === kind ? failed.text : "", busy: loading.current.has(kind), load };
}