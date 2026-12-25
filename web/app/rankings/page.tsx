//web\app\rankings\page.tsx
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, meter, Subject } from "@/lib/api";

const TYPES = [["top", "Top"], ["voted", "Most voted"], ["trending", "Trending"]];
const RANGES = [["all", "All-time"], ["week", "Weekly"]];

function Tabs({ items, value, onChange }: { items: string[][]; value: string; onChange: (v: string) => void }) {
  return <div className="segmented">{items.map(([v, l]) => <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{l}</button>)}</div>;
}

export default function Rankings() {
  const [type, setType] = useState("top");
  const [range, setRange] = useState("all");
  const [data, setData] = useState({ key: "", list: [] as Subject[], error: "" });
  const [msg, setMsg] = useState("");
  const key = type === "trending" ? "type=trending" : `type=${type}&range=${range}`;
  const loading = data.key !== key;

  useEffect(() => {
    let live = true;
    api<Subject[]>(`/api/rankings?${key}`)
      .then(list => live && setData({ key, list, error: "" }))
      .catch(e => live && setData({ key, list: [], error: e.message }));
    return () => { live = false; };
  }, [key]);

  async function share(id: string) {
    const url = `${location.origin}/s/${id}`;
    try {
      if (navigator.share) await navigator.share({ url });
      else { await navigator.clipboard.writeText(url); setMsg("Link copied"); }
    } catch {}
  }

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-black">Rankings</h1>
      <Tabs items={TYPES} value={type} onChange={setType} />
      {type !== "trending" && <Tabs items={RANGES} value={range} onChange={setRange} />}
      <p role="status" className="text-center text-sm text-muted">
        {loading ? "Loading…" : data.error || (data.list.length ? msg : "Not enough votes yet")}
      </p>
      {!loading && (
        <ol className="space-y-2">
          {data.list.map((s, i) => (
            <li key={s.id} className="card flex items-center gap-3 p-2 pl-3">
              <b className="w-6 text-center tabular-nums">{i + 1}</b>
              <Link href={`/s/${s.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <img loading="lazy" src={s.image_url + "?tr=w-120,h-120"} alt="" width={56} height={56} className="h-14 w-14 rounded-xl object-cover" />
                <span><b className="block tabular-nums">{meter(s)}%</b><span className="text-sm text-muted">{s.total_votes} votes</span></span>
              </Link>
              <button className="btn text-sm" aria-label={`Share rank ${i + 1}`} onClick={() => share(s.id)}>Share</button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}