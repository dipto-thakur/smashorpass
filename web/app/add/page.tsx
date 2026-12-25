
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Script from "next/script";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

const turnstile = () =>
  (window as unknown as { turnstile: Turnstile }).turnstile;

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const MAX_SIDE = 1600;

// Re-encode: strips EXIF/GPS metadata and reduces image dimensions.
async function compress(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);

  try {
    const k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const c = document.createElement("canvas");

    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);

    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");

    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);

    return await new Promise((resolve, reject) =>
      c.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Image encoding failed"))),
        "image/jpeg",
        0.85
      )
    );
  } finally {
    img.close();
  }
}

export default function Add() {
  const router = useRouter();

  const [photo, setPhoto] = useState<Blob | null>(null);
  const [src, setSrc] = useState("");
  const [ok, setOk] = useState(false);
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  const box = useRef<HTMLDivElement>(null);
  const widget = useRef("");

  useEffect(() => {
    return () => {
      if (src) URL.revokeObjectURL(src);
    };
  }, [src]);

  useEffect(() => {
    if (!ready || !box.current || !SITE_KEY) return;

    const id = turnstile().render(box.current, {
      sitekey: SITE_KEY,
      theme:
        document.documentElement.dataset.theme === "dark"
          ? "dark"
          : "light",
      size: "flexible",
      callback: (t: string) => setToken(t),
      "expired-callback": () => setToken(""),
      "error-callback": () => {
        setToken("");
        setError("Bot check failed to load. Reload the page.");
      },
    });

    widget.current = id;

    return () => {
      turnstile().remove(id);
      widget.current = "";
      setToken("");
    };
  }, [ready]);

  async function pick(file?: File) {
    if (!file || busy || reading) return;

    setError("");

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }

    setReading(true);

    try {
      const blob = await compress(file);

      setPhoto(blob);
      setSrc(URL.createObjectURL(blob));
      setOk(false);
    } catch {
      setError("Can’t read that image. Try a JPG or PNG.");
    } finally {
      setReading(false);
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
      const r = await api<{ id: string; key: string }>(
        "/api/subjects",
        {
          method: "POST",
          body: f,
        }
      );

      router.replace(`/r/${r.id}#k=${encodeURIComponent(r.key)}`);
    } catch (x) {
      setError((x as Error).message);
      setToken("");

      // Turnstile tokens are single-use.
      if (widget.current) {
        turnstile().reset(widget.current);
      }
    } finally {
      setBusy(false);
    }
  }

  const disabled =
    !photo || !ok || !token || busy || reading;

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
      />

      <form onSubmit={send} className="space-y-4">
        <header>
          <h1 className="text-2xl font-black">Add a photo</h1>
          <p className="text-sm text-muted">
            Reviewed before it goes public.
          </p>
        </header>

        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pick(e.dataTransfer.files[0]);
          }}
          className="media relative grid aspect-[3/4] max-h-[55dvh] w-full cursor-pointer place-items-center border-2 border-dashed border-line focus-within:border-accent-ink"
        >
          {src ? (
            <>
              <img
                src={src}
                alt="Preview of your photo"
                className="absolute inset-0 h-full w-full object-contain"
              />
              <span className="btn absolute bottom-3 text-sm">
                {reading ? "Reading…" : "Change photo"}
              </span>
            </>
          ) : (
            <span className="px-6 text-center">
              <b className="block text-lg">
                {reading ? "Reading…" : "Choose a photo"}
              </b>
              <span className="text-sm text-muted">
                Tap or drop an image here
              </span>
            </span>
          )}

          <input
            type="file"
            accept="image/*"
            disabled={busy || reading}
            className="sr-only"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>

        <label className="card flex cursor-pointer gap-3 p-4 text-sm">
          <input
            type="checkbox"
            checked={ok}
            disabled={busy}
            onChange={(e) => setOk(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-accent-ink"
          />
          I’m 18+. The photo shows an adult: me, or someone who explicitly
          agreed. No intimate content.
        </label>

        <div ref={box} className="min-h-[65px]" />

        {!SITE_KEY && (
          <p role="alert" className="text-sm text-danger">
            Turnstile site key is missing.
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="btn smash w-full"
          disabled={disabled}
        >
          {label}
        </button>
      </form>
    </>
  );
}
