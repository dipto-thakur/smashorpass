import { useRef, type ChangeEvent } from "react";
import { LuCamera, LuImage, LuLoaderCircle, LuRefreshCw, LuSwitchCamera, LuX } from "react-icons/lu";
import { Tap } from "@/components/motion/Tap";
import type { Camera } from "./useCamera";

const press = "touch-manipulation select-none disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink";
const glass = `grid size-11 place-items-center rounded-full bg-black/45 text-white backdrop-blur-xl ${press}`;

type Props = { camera: Camera; src: string; reading: boolean; busy: boolean; onPick: (f?: File) => void; onSnap: () => void };

export default function Viewfinder({ camera, src, reading, busy, onPick, onSnap }: Props) {
  const gallery = useRef<HTMLInputElement>(null);
  const { stream, active, live, starting, facing } = camera;
  const locked = busy || reading;
  const change = (e: ChangeEvent<HTMLInputElement>) => { onPick(e.target.files?.[0]); e.target.value = ""; };

  return (
    <div className="relative aspect-[3/4] max-h-[58dvh] w-full overflow-hidden rounded-3xl bg-black text-white">
      {stream && (
        <video ref={camera.video} autoPlay muted playsInline onPlaying={camera.onLive}
          className={`absolute inset-0 h-full w-full object-cover ${facing === "user" ? "-scale-x-100" : ""}`} />
      )}

      {src && !active && <img src={src} alt="Preview of your photo" className="absolute inset-0 h-full w-full object-contain" />}

      {!src && !active && !reading && (
        <Tap onClick={() => camera.open()} disabled={busy} className={`absolute inset-0 grid place-content-center justify-items-center gap-3 ${press}`}>
          <span className="grid size-16 place-items-center rounded-full bg-white/10"><LuCamera aria-hidden className="size-7" /></span>
          <b className="text-title">Tap to open camera</b>
          <span className="text-label text-white/60">or pick from gallery below</span>
        </Tap>
      )}

      {(reading || (active && !live)) && (
        <div role="status" aria-label="Loading" className="absolute inset-0 grid place-items-center">
          <LuLoaderCircle aria-hidden className="size-8 animate-spin" />
        </div>
      )}

      {active && (
        <Tap onClick={camera.close} aria-label="Close camera" className={`absolute left-3 top-3 ${glass}`}>
          <LuX aria-hidden className="size-5" />
        </Tap>
      )}

      <div className="absolute inset-x-0 bottom-0 grid grid-cols-3 items-center justify-items-center bg-gradient-to-t from-black/60 to-transparent p-4">
        <Tap onClick={() => gallery.current?.click()} disabled={locked} aria-label="Choose from gallery" className={glass}>
          <LuImage aria-hidden className="size-5" />
        </Tap>

        <Tap
          onClick={() => (stream ? onSnap() : camera.open())}
          disabled={locked || starting || (!!stream && !live)}
          aria-label={stream ? "Take photo" : src ? "Retake photo" : "Open camera"}
          className={`grid size-[72px] place-items-center rounded-full border-4 border-white ${press}`}
        >
          <span className="grid size-14 place-items-center rounded-full bg-white text-black">
            {!stream && (src ? <LuRefreshCw aria-hidden className="size-6" /> : <LuCamera aria-hidden className="size-6" />)}
          </span>
        </Tap>

        {stream && (
          <Tap onClick={camera.flip} aria-label="Switch camera" className={glass}>
            <LuSwitchCamera aria-hidden className="size-5" />
          </Tap>
        )}
      </div>

      <input ref={gallery} type="file" accept="image/*" hidden onChange={change} />
      <input ref={camera.native} type="file" accept="image/*" capture="environment" hidden onChange={change} />
    </div>
  );
}