"use client";
//web\app\card\ShareRow.tsx
import { useEffect, useRef, useState } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import { LuCheck, LuFlag, LuLink, LuShare } from "react-icons/lu";
import { Tap } from "@/components/motion/Tap";
import ReportSheet from "./ReportSheet";

const icon = "grid size-11 place-items-center rounded-full bg-black/45 text-white active:bg-black/70";
const TEXT = "Think you can beat this score?";

export default function ShareRow({ id, onMessage }: { id: string; onMessage: (m: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const url = () => `${location.origin}/s/${id}`;

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true); // icon turns into a tick
      navigator.vibrate?.(8);
    } catch {
      onMessage("Couldn’t copy");
    }
  }

  async function share() {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ text: TEXT, url: url() });
    } catch (e) {
      if ((e as Error).name !== "AbortError") onMessage("Couldn’t share");
    }
  }

  const whatsapp = () =>
    window.open(`https://wa.me/?text=${encodeURIComponent(`${TEXT} ${url()}`)}`, "_blank", "noopener,noreferrer");

  return (
    <div className="flex flex-col gap-2">
      <Tap className={icon} aria-label="Share" onClick={share}>
        <LuShare aria-hidden className="size-6" />
      </Tap>
      <Tap className={icon} aria-label="Share on WhatsApp" onClick={whatsapp}>
        <FaWhatsapp aria-hidden className="size-6" />
      </Tap>
      <Tap className={icon} aria-label={copied ? "Link copied" : "Copy link"} onClick={copy}>
        {copied ? <LuCheck aria-hidden className="size-6 text-smash" /> : <LuLink aria-hidden className="size-6" />}
      </Tap>

      {/* apart and muted: harder to hit by accident */}
      <Tap className={`${icon} mt-3 !text-white/70`} aria-label="Report photo" onClick={() => dialog.current?.showModal()}>
        <LuFlag aria-hidden className="size-5" />
      </Tap>

      <span role="status" className="sr-only">{copied ? "Link copied" : ""}</span>
      <ReportSheet ref={dialog} id={id} onMessage={onMessage} />
    </div>
  );
}