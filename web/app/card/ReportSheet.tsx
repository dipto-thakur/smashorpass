"use client";
//web\app\card\ReportSheet.tsx
import { useState, type FormEvent, type RefObject } from "react";
import { LuCheck, LuLoaderCircle, LuX } from "react-icons/lu";
import { Tap } from "@/components/motion/Tap";
import { api } from "@/lib/api";

const REASONS = [["non_consensual", "Posted without consent"], ["minor", "Shows a minor"], ["harassment", "Harassment or bullying"], ["sexual", "Sexual or intimate"], ["impersonation", "Impersonation"], ["inappropriate", "Inappropriate"], ["other", "Other"]];

type Props = { ref: RefObject<HTMLDialogElement | null>; id: string; onMessage: (m: string) => void };

export default function ReportSheet({ ref, id, onMessage }: Props) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!reason || busy) return;
    const form = e.currentTarget;
    const description = new FormData(form).get("description");
    setBusy(true);
    setError("");
    try {
      await api(`/api/s/${id}/report`, { method: "POST", body: JSON.stringify({ reason, description }) });
      form.reset();
      setReason("");
      ref.current?.close();
      onMessage("Report sent");
    } catch (x) {
      setError((x as Error).message); // stays open so nothing is lost
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={ref}
      aria-label="Report photo"
      onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) e.currentTarget.close(); }}
      className="mx-auto mb-0 mt-auto max-h-[88dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-surface p-0 text-left text-ink backdrop:bg-black/60 transition-transform duration-300 ease-out starting:open:translate-y-full motion-reduce:transition-none"
    >
      <form onSubmit={submit} className="px-4">
        <div className="sticky top-0 z-10 bg-surface pb-2 pt-3">
          <div aria-hidden className="mx-auto h-1 w-10 rounded-full bg-line" />
          <div className="mt-2 flex items-center justify-between">
            <h2>Report photo</h2>
            <Tap className="grid size-11 place-items-center rounded-full bg-surface-2" aria-label="Close" onClick={() => ref.current?.close()}>
              <LuX aria-hidden className="size-5" />
            </Tap>
          </div>
        </div>

        <fieldset className="divide-y divide-line overflow-hidden rounded-2xl bg-surface-2">
          <legend className="sr-only">Reason</legend>
          {REASONS.map(([v, l]) => (
            <label key={v} className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 text-body active:bg-line has-[:focus-visible]:bg-line">
              {l}
              <input type="radio" name="reason" value={v} checked={reason === v} onChange={() => setReason(v)} className="sr-only" />
              {reason === v && <LuCheck aria-hidden className="size-5 text-accent-ink" />}
            </label>
          ))}
        </fieldset>

        <textarea name="description" aria-label="Details" maxLength={500} rows={2} placeholder="Add details (optional)" className="field mt-3 py-3" />

        <div className="sticky bottom-0 bg-surface pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
          {error && <p role="alert" className="mb-2 text-center text-label text-danger">{error}</p>}
          <Tap type="submit" className="btn pass w-full" disabled={!reason || busy}>
            {busy && <LuLoaderCircle aria-hidden className="size-5 animate-spin" />}
            {busy ? "Sending…" : "Send report"}
          </Tap>
        </div>
      </form>
    </dialog>
  );
}