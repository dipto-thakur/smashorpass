"use client";
import type { FormEvent, RefObject } from "react";
import { Tap } from "@/components/motion/Tap";
import { api } from "@/lib/api";

const REASONS = [["non_consensual", "Posted without consent"], ["minor", "Shows a minor"], ["harassment", "Harassment or bullying"], ["sexual", "Sexual or intimate"], ["impersonation", "Impersonation"], ["inappropriate", "Inappropriate"], ["other", "Other"]];

type Props = { ref: RefObject<HTMLDialogElement | null>; id: string; onMessage: (m: string) => void };

export default function ReportSheet({ ref, id, onMessage }: Props) {
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    ref.current?.close();
    try {
      await api(`/api/s/${id}/report`, { method: "POST", body: JSON.stringify({ reason: f.get("reason"), description: f.get("description") }) });
      form.reset();
      onMessage("Report sent");
    } catch (x) {
      onMessage((x as Error).message);
    }
  }

  return (
    <dialog
      ref={ref}
      aria-label="Report photo"
      onClick={e => e.target === e.currentTarget && e.currentTarget.close()}
      className="card mx-auto mb-0 mt-auto w-full max-w-md !rounded-b-none !rounded-t-3xl p-0 text-ink backdrop:bg-black/40"
    >
      <form onSubmit={submit} className="space-y-3 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div aria-hidden className="mx-auto h-1 w-10 rounded-full bg-line" />
        <h2>Report photo</h2>
        <select name="reason" aria-label="Reason" required defaultValue="" className="field">
          <option value="" disabled>Choose a reason</option>
          {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <textarea name="description" aria-label="Details" maxLength={500} rows={3} placeholder="Details (optional)" className="field py-3" />
        <div className="grid grid-cols-2 gap-3">
          <Tap className="btn" onClick={() => ref.current?.close()}>Cancel</Tap>
          <Tap type="submit" className="btn pass">Send report</Tap>
        </div>
      </form>
    </dialog>
  );
}