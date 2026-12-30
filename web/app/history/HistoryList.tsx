"use client";
import type { ReactNode } from "react";
import { Tap } from "@/components/motion/Tap";
import HistoryRow from "./HistoryRow";
import { useHistory } from "./useHistory";

export default function HistoryList({ empty }: { empty?: ReactNode }) {
  const { data, error, busy, load } = useHistory();

  const alert = error && (
    <div role="alert" className="card flex items-center justify-between gap-3 p-3">
      <p className="text-label text-danger">{error}</p>
      <Tap className="btn" disabled={busy} onClick={() => load()}>Retry</Tap>
    </div>
  );

  if (!data) return alert || (
    <div role="status" aria-label="Loading history" className="space-y-2">
      {[0, 1, 2, 3].map(i => <div key={i} className="skeleton h-24" />)}
    </div>
  );

  if (!data.items.length) return <>{alert}{empty ?? <p className="py-12 text-center text-muted">No votes yet.</p>}</>;

  return (
    <div className="space-y-3">
      {alert}
      <ul className="space-y-2">
        {data.items.map((s, i) => <HistoryRow key={s.cursor} s={s} index={i} />)}
      </ul>
      {data.next !== null && (
        <Tap className="btn w-full" disabled={busy} onClick={() => load(data.next!)}>
          {busy ? "Loading…" : "Show more"}
        </Tap>
      )}
    </div>
  );
}