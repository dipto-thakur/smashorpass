"use client";
import { useEffect, useState, type FormEvent } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { LuLoaderCircle, LuShare } from "react-icons/lu";
import { Tap } from "@/components/motion/Tap";
import { api } from "@/lib/api";
import { compress } from "@/lib/image";
import ConsentSwitch from "./ConsentSwitch";
import Viewfinder from "./Viewfinder";
import { useCamera } from "./useCamera";
import { SITE_KEY, useTurnstile } from "./useTurnstile";

export default function AddForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [src, setSrc] = useState("");
  const [agreed, setAgreed] = useState<Blob | null>(null); // consent is per photo
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const camera = useCamera(setError);
  const bot = useTurnstile(setError);
  const ok = !!photo && agreed === photo;

  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);

  async function load(make: () => Promise<Blob>, fail: string) {
    setReading(true);
    setError("");
    try {
      const blob = await make();
      setPhoto(blob);
      setSrc(URL.createObjectURL(blob));
      navigator.vibrate?.(10);
      camera.close();
    } catch {
      setError(fail);
    } finally {
      setReading(false);
    }
  }

  function pick(file?: File) {
    if (!file || busy || reading) return;
    if (!file.type.startsWith("image/")) return setError("Choose an image file.");
    camera.close();
    load(() => compress(file), "Can’t read that image. Try a JPG or PNG.");
  }

  const snap = () => { if (camera.live && !reading) load(camera.capture, "Capture failed. Try again."); };

  async function share() {
    const url = `${location.origin}/add`;
    try {
      if (navigator.share) await navigator.share({ title: "Add a photo", url });
      else await navigator.clipboard.writeText(url);
    } catch {} // sheet dismissed
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!photo || !ok || !bot.token || busy || reading || camera.active) return;
    setBusy(true);
    setError("");
    const f = new FormData();
    f.set("photo", photo, photo.type === "image/webp" ? "p.webp" : "p.jpg");
    f.set("consent", "yes");
    f.set("token", bot.token);
    try {
      const r = await api<{ id: string; key: string }>("/api/subjects", { method: "POST", body: f });
      router.replace(`/r/${r.id}#k=${encodeURIComponent(r.key)}`); // stay busy until unmount
    } catch (x) {
      setError((x as Error).message);
      bot.reset();
      setBusy(false);
    }
  }

  const label = busy ? "Uploading…" : !photo ? "Add a photo" : !ok ? "Confirm consent" : !bot.token ? "Checking you’re human…" : "Submit photo";

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={bot.onReady} onError={() => setError("Bot check failed. Reload the page.")} />

      <form onSubmit={send} className="space-y-4">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1>Add a photo</h1>
            <p className="text-label text-muted">Goes live right away. Reported photos get hidden.</p>
          </div>
          <Tap onClick={share} aria-label="Share this page" className="icon-btn"><LuShare aria-hidden className="size-5" /></Tap>
        </header>

        <div aria-hidden className="flex gap-1.5">
          {[!!photo, ok, !!bot.token].map((done, i) => (
            <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${done ? "bg-accent-ink" : "bg-line"}`} />
          ))}
        </div>

        <Viewfinder camera={camera} src={src} reading={reading} busy={busy} onPick={pick} onSnap={snap} />

        <ConsentSwitch checked={ok} disabled={busy || !photo} onChange={v => setAgreed(v ? photo : null)} />

        <div className="relative min-h-[65px]">
          {!bot.token && SITE_KEY && <div aria-hidden className="skeleton absolute inset-0" />}
          <div ref={bot.box} className="relative" />
        </div>

        {!SITE_KEY && <p role="alert" className="text-label text-danger">Turnstile site key is missing.</p>}
        {error && <p role="alert" className="text-label text-danger">{error}</p>}

        <Tap type="submit" className="btn smash w-full" disabled={!photo || !ok || !bot.token || busy || reading || camera.active}>
          {busy && <LuLoaderCircle aria-hidden className="size-5 animate-spin" />}
          {label}
        </Tap>
      </form>
    </>
  );
}