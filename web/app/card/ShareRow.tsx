"use client";
import { useRef } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import { LuFlag, LuShare } from "react-icons/lu";
import { Tap } from "@/components/motion/Tap";
import ReportSheet from "./ReportSheet";

const action = "flex min-h-11 items-center gap-2 rounded-full px-3 text-label font-semibold text-muted active:bg-surface-2";

export default function ShareRow({ id, onMessage }: { id: string; onMessage: (m: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const url = () => `${location.origin}/s/${id}`;

  async function share() {
    try {
      if (navigator.share) await navigator.share({ text: "Think you can beat this score?", url: url() });
      else { await navigator.clipboard.writeText(url()); onMessage("Link copied"); }
    } catch (e) {
      if ((e as Error).name !== "AbortError") onMessage("Couldn’t share");
    }
  }

  return (
    <div className="flex justify-between">
      <Tap className={action} onClick={share}><LuShare aria-hidden className="size-5" /> Share</Tap>
      <Tap className={action} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(url())}`, "_blank", "noopener,noreferrer")}>
        <FaWhatsapp aria-hidden className="size-5" /> WhatsApp
      </Tap>
      <Tap className={action} onClick={() => dialog.current?.showModal()}><LuFlag aria-hidden className="size-5" /> Report</Tap>
      <ReportSheet ref={dialog} id={id} onMessage={onMessage} />
    </div>
  );
}