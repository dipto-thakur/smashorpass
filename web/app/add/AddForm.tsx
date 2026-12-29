// web/app/add/AddForm.tsx
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import {
  LuCamera, LuImage, LuLoaderCircle, LuRefreshCw,
  LuShare, LuSwitchCamera, LuX,
} from "react-icons/lu";
import { api } from "@/lib/api";

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
type Facing = "user" | "environment";

const turnstile = () => (window as unknown as { turnstile: Turnstile }).turnstile;

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const MAX_SIDE = 1600;

const press =
  "touch-manipulation select-none transition-transform duration-100 active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink";
const glass = `grid h-11 w-11 place-items-center rounded-full bg-black/45 text-white backdrop-blur-xl ${press}`;
const bone = "animate-pulse bg-line/50 motion-reduce:animate-none";

// Re-encode: strips EXIF/GPS metadata, resizes, optionally crops and mirrors.
function encode(
  source: CanvasImageSource,
  sx: number, sy: number, sw: number, sh: number,
  mirror = false
): Promise<Blob> {
  const k = Math.min(1, MAX_SIDE / Math.max(sw, sh));
  const c = document.createElement("canvas");
  c.width = Math.round(sw * k);
  c.height = Math.round(sh * k);

  const ctx = c.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Canvas unavailable"));

  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  if (mirror) {
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, c.width, c.height);

  return new Promise((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Image encoding failed"))),
      "image/jpeg",
      0.85
    )
  );
}

export default function AddForm() {
  const router = useRouter();

  const [photo, setPhoto] = useState<Blob | null>(null);
  const [src, setSrc] = useState("");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facing, setFacing] = useState<Facing>("environment");
  const [starting, setStarting] = useState(false);
  const [live, setLive] = useState(false);
  const [ok, setOk] = useState(false);
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  const box = useRef<HTMLDivElement>(null);
  const widget = useRef("");
  const video = useRef<HTMLVideoElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const native = useRef<HTMLInputElement>(null);
  const request = useRef(0); // ignores stale camera requests

  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);

  // Attach the stream; stop its tracks when replaced or unmounted.
  useEffect(() => {
    if (!stream) return;
    if (video.current) video.current.srcObject = stream;
    return () => stream.getTracks().forEach((t) => t.stop());
  }, [stream]);

  useEffect(() => {
    const onHide = () => { if (document.hidden) closeCamera(); };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      request.current++;
    };
  }, []);

  useEffect(() => {
    if (!ready || !box.current || !SITE_KEY) return;

    const id = turnstile().render(box.current, {
      sitekey: SITE_KEY,
      theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
      size: "flexible",
      callback: (t: string) => setToken(t),
      "expired-callback": () => setToken(""),
      "error-callback": () => {
        setToken("");
        setError("Bot check failed. Reload the page.");
      },
    });
    widget.current = id;

    return () => {
      turnstile().remove(id);
      widget.current = "";
      setToken("");
    };
  }, [ready]);

  function closeCamera() {
    request.current++;
    setStream(null);
    setLive(false);
    setStarting(false);
  }

  async function openCamera(mode: Facing = facing) {
    closeCamera();
    setError("");

    if (!navigator.mediaDevices?.getUserMedia) {
      native.current?.click();
      return;
    }

    const id = request.current;
    setStarting(true);

    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1920 }, height: { ideal: 1440 } },
        audio: false,
      });
      if (id !== request.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      setFacing(mode);
      setStream(s);
    } catch {
      if (id !== request.current) return;
      setError("Camera blocked. Allow access or choose from gallery.");
    } finally {
      if (id === request.current) setStarting(false);
    }
  }

  function use(blob: Blob) {
    setPhoto(blob);
    setSrc(URL.createObjectURL(blob));
    setOk(false);
    navigator.vibrate?.(10);
  }

  // Crop to exactly what the viewfinder shows.
  async function snap() {
    const v = video.current;
    if (!v || !live || reading) return;

    const ratio = v.clientWidth / v.clientHeight;
    const sw = Math.min(v.videoWidth, v.videoHeight * ratio);
    const sh = sw / ratio;

    setReading(true);
    try {
      const blob = await encode(
        v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh,
        facing === "user"
      );
      use(blob);
      closeCamera();
    } catch {
      setError("Capture failed. Try again.");
    } finally {
      setReading(false);
    }
  }

  async function pick(file?: File) {
    if (!file || busy || reading) return;
    setError("");

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }

    closeCamera();
    setReading(true);
    try {
      const img = await createImageBitmap(file);
      try {
        use(await encode(img, 0, 0, img.width, img.height));
      } finally {
        img.close();
      }
    } catch {
      setError("Can’t read that image. Try a JPG or PNG.");
    } finally {
      setReading(false);
    }
  }

  function retake() {
    setPhoto(null);
    setSrc("");
    setOk(false);
    openCamera();
  }

  async function share() {
    const url = `${location.origin}/add`;
    try {
      if (navigator.share) await navigator.share({ title: "Add a photo", url });
      else await navigator.clipboard.writeText(url);
    } catch {
      // user dismissed the share sheet
    }
  }

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!photo || !ok || !token || busy || reading) return;

    setBusy(true);
    setError("");

    const f = new FormData();
    f.set("photo", photo, "p.jpg");
    f.set("consent", "yes");
    f.set("token", token);

    try {
      const r = await api<{ id: string; key: string }>("/api/subjects", {
        method: "POST",
        body: f,
      });
      router.replace(`/r/${r.id}#k=${encodeURIComponent(r.key)}`);
      // stay busy until navigation unmounts the form
    } catch (x) {
      setError((x as Error).message);
      setToken("");
      // Turnstile tokens are single-use.
      if (widget.current) turnstile().reset(widget.current);
      setBusy(false);
    }
  }

  const camera = starting || !!stream;
  const steps = [!!photo, ok, !!token];
  const label = busy
    ? "Uploading…"
    : !photo
      ? "Add a photo"
      : !ok
        ? "Confirm consent"
        : !token
          ? "Checking you’re human…"
          : "Submit photo";

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
        onError={() => setError("Bot check failed. Reload the page.")}
      />

      <form onSubmit={send} className="space-y-4 pb-[env(safe-area-inset-bottom)]">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-display">Add a photo</h1>
            <p className="text-sm text-muted">Reviewed before it goes public.</p>
          </div>
          <button
            type="button"
            onClick={share}
            aria-label="Share this page"
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line ${press}`}
          >
            <LuShare aria-hidden className="size-5" />
          </button>
        </header>

        <div className="flex gap-1.5" aria-hidden>
          {steps.map((done, i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${done ? "bg-accent-ink" : "bg-line"}`}
            />
          ))}
        </div>

        <div className="relative aspect-[3/4] max-h-[58dvh] w-full overflow-hidden rounded-3xl bg-black text-white">
          {stream && (
            <video
              ref={video}
              autoPlay
              muted
              playsInline
              onPlaying={() => setLive(true)}
              className={`absolute inset-0 h-full w-full object-cover ${facing === "user" ? "-scale-x-100" : ""}`}
            />
          )}

          {src && !camera && (
            <img src={src} alt="Preview of your photo" className="absolute inset-0 h-full w-full object-contain" />
          )}

          {!src && !camera && !reading && (
            <button
              type="button"
              onClick={() => openCamera()}
              className={`absolute inset-0 grid place-content-center justify-items-center gap-3 ${press}`}
            >
              <span className="grid size-16 place-items-center rounded-full bg-white/10">
                <LuCamera aria-hidden className="size-7" />
              </span>
              <b className="text-lg">Tap to open camera</b>
              <span className="text-sm text-white/60">or pick from gallery below</span>
            </button>
          )}

          {(reading || (camera && !live)) && (
            <div role="status" className="absolute inset-0 grid place-items-center">
              <div className="absolute inset-0 animate-pulse bg-white/10 motion-reduce:animate-none" />
              <LuLoaderCircle aria-hidden className="size-8 animate-spin" />
              <span className="sr-only">Loading</span>
            </div>
          )}

          {camera && (
            <button type="button" onClick={closeCamera} aria-label="Close camera" className={`absolute left-3 top-3 ${glass}`}>
              <LuX aria-hidden className="size-5" />
            </button>
          )}

          <div className="absolute inset-x-0 bottom-0 grid grid-cols-3 items-center justify-items-center bg-gradient-to-t from-black/60 to-transparent p-4">
            <button type="button" onClick={() => gallery.current?.click()} disabled={busy || reading} aria-label="Choose from gallery" className={glass}>
              <LuImage aria-hidden className="size-5" />
            </button>

            <button
              type="button"
              onClick={() => (stream ? snap() : src ? retake() : openCamera())}
              disabled={busy || reading || starting || (!!stream && !live)}
              aria-label={stream ? "Take photo" : src ? "Retake photo" : "Open camera"}
              className={`grid size-[72px] place-items-center rounded-full border-4 border-white ${press}`}
            >
              <span className="grid size-14 place-items-center rounded-full bg-white text-black">
                {!stream && (src
                  ? <LuRefreshCw aria-hidden className="size-6" />
                  : <LuCamera aria-hidden className="size-6" />)}
              </span>
            </button>

            {stream ? (
              <button
                type="button"
                onClick={() => openCamera(facing === "user" ? "environment" : "user")}
                aria-label="Switch camera"
                className={glass}
              >
                <LuSwitchCamera aria-hidden className="size-5" />
              </button>
            ) : <span />}
          </div>

          <input
            ref={gallery}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }}
          />
          <input
            ref={native}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }}
          />
        </div>

        <label className="card flex cursor-pointer items-center gap-3 rounded-2xl p-4 text-sm">
  <span className="flex-1">
    I’m 18+. The photo shows an adult: me, or someone who explicitly agreed. No intimate content.
  </span>

  <input
    type="checkbox"
    role="switch"
    checked={ok}
    disabled={busy || !photo}
    onChange={(e) => setOk(e.target.checked)}
    className="relative h-8 w-[52px] shrink-0 appearance-none rounded-full bg-line transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-7 after:rounded-full after:bg-white after:shadow after:transition-transform checked:bg-accent-ink checked:after:translate-x-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
  />
</label>

        <div className="relative min-h-[65px]">
          {!token && SITE_KEY && <div aria-hidden className={`absolute inset-0 rounded-xl ${bone}`} />}
          <div ref={box} className="relative" />
        </div>

        {!SITE_KEY && <p role="alert" className="text-sm text-danger">Turnstile site key is missing.</p>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}

        <button
          type="submit"
          className="btn smash w-full"
          disabled={!photo || !ok || !token || busy || reading}
        >
          {busy && <LuLoaderCircle aria-hidden className="size-5 animate-spin" />}
          {label}
        </button>
      </form>
    </>
  );
}