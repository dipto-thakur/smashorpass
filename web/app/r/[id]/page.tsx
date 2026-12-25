"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import StoryCard from "../../StoryCard";
import { api, meter, Subject } from "@/lib/api";

export default function Result() {
  const { id } = useParams<{ id: string }>();
  const [s, setS] = useState<(Subject & { status: string }) | null>(null);
  const [msg, setMsg] = useState("");
  const [showScore, setShowScore] = useState(true);
  const [sure, setSure] = useState(false);
  const auth = () => ({ authorization: "Bearer " + location.hash.slice(3) });

  const load = useCallback(() => {
    api<Subject & { status: string }>(`/api/mine/${id}`, { headers: auth() }).then(setS).catch(e => setMsg(e.message));
  }, [id]);
  useEffect(() => {
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  async function remove() {
    if (!sure) return setSure(true);
    try { await api(`/api/mine/${id}`, { method: "POST", headers: auth() }); location.replace("/"); }
    catch (e) { setMsg((e as Error).message); }
  }

  if (!s) return <p role="status" className="py-24 text-center">{msg || "Loading…"}</p>;
  const url = `${location.origin}/s/${id}`;
  const score = showScore && s.total_votes ? `${meter(s)}% smash` : "Your call?";

  return (
    <div className="space-y-3 text-center">
      <img src={s.image_url + "?tr=w-600"} alt="Your photo" className="media mx-auto max-h-[45dvh]" />
      <p><b className="text-5xl tabular-nums">{meter(s)}%</b><span className="block text-muted">{s.total_votes} votes</span></p>
      {s.status !== "published" && <p className="text-danger">Your photo is hidden.</p>}
      {s.status === "published" && <>
        <label className="flex items-center justify-center gap-2 text-sm">
          <input type="checkbox" checked={showScore} onChange={e => setShowScore(e.target.checked)} /> Show score on card
        </label>
        <StoryCard image={s.image_url} url={url} score={score} />
      </>}
      <button className="btn w-full" onClick={() => navigator.clipboard.writeText(location.href).then(() => setMsg("Saved to clipboard. Keep it private."))}>Copy private result link</button>
      <button className="btn pass w-full" onClick={remove}>{sure ? "Tap again to delete forever" : "Delete my photo"}</button>
      <p role="status" className="text-sm">{msg}</p>
    </div>
  );
}