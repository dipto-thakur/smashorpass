import { useCallback, useEffect, useRef, useState } from "react";
import { api, type Subject } from "@/lib/api";
import { flushVotes, type Vote } from "@/lib/votes";

export type Item = Subject & { vote: Vote; cursor: number };
type Page = { items: Item[]; next: number | null };

let cache: Page | null = null; // instant on revisit

// refresh the top without losing pages already loaded
function merge(old: Page | null, fresh: Page): Page {
  const last = fresh.items.at(-1)?.cursor;
  if (!old || fresh.next === null || !old.items.some(i => i.cursor === last)) return fresh;
  return { items: [...fresh.items, ...old.items.filter(i => i.cursor < last!)], next: old.next };
}

export function useHistory() {
  const [data, setData] = useState(cache);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const loading = useRef(false);

  const load = useCallback(async (before?: number) => {
    if (loading.current) return;
    loading.current = true;
    setBusy(true);
    setError("");
    try {
      await flushVotes();
      const page = await api<Page>(`/api/history${before ? `?before=${before}` : ""}`);
      cache = before && cache ? { items: [...cache.items, ...page.items], next: page.next } : merge(cache, page);
      setData(cache);
    } catch {
      setError("Couldn’t load history.");
    } finally {
      loading.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return { data, error, busy, load };
}