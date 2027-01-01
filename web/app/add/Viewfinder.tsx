//web\app\add\Viewfinder.tsx — full-screen capture, gallery and preview
import { useRef, type ChangeEvent, type ReactNode } from "react";
import { LuCamera, LuImage, LuLoaderCircle, LuRotateCcw, LuShare, LuSwitchCamera, LuX } from "react-icons/lu";
import { Tap } from "@/components/motion/Tap";
import Reel from "../card/Reel";
import type { Camera } from "./useCamera";

const glass = "grid size-12 place-items-center rounded-full bg-black/55 text-white disabled:opacity-40";
const fill = "absolute inset-0 h-full w-full";

type Props = {
  camera: Camera; src: string; reading: boolean; busy: boolean; error: string;
  onPick: (f?: File) => void; onSnap: () => void; onShare: () => void;
  children: ReactNode; // publish panel, shown with a photo
};

export default function Viewfinder({ camera, src, reading, busy, error, onPick, onSnap, onShare, children }: Props) {
  const gallery = useRef<HTMLInputElement>(null);
  const { stream, active, live, starting, facing } = camera;
  const preview = !!src && !active;
  const locked = busy || reading;
  const change = (e: ChangeEvent<HTMLInputElement>) => { onPick(e.target.files?.[0]); e.target.value = ""; };
  const pickGallery = () => gallery.current?.click();

  const media = (
    <>
      {stream && (
        <video ref={camera.video} autoPlay muted playsInline onPlaying={camera.onLive}
          className={`${fill} object-cover ${facing === "user" ? "-scale-x-100" : ""}`} />
      )}
      {preview && (
        <>
          <img aria-hidden alt="" src={src} className={`${fill} scale-125 object-cover opacity-50 blur-2xl`} />
          <img src={src} alt="Preview of your photo" className={`${fill} object-contain`} />
        </>
      )}
      {!src && !active && !reading && (
        <Tap onClick={() => camera.open()} disabled={busy} className={`${fill} grid place-content-center justify-items-center gap-3`}>
          <span className="grid size-20 place-items-center rounded-full bg-white/10"><LuCamera aria-hidden className="size-9" /></span>
          <b className="text-display">Add a photo</b>
          <span className="text-label text-white/70">Reviewed before it goes public</span>
        </Tap>
      )}
      {(reading || (active && !live)) && (
        <div role="status" aria-label="Loading" className={`${fill} grid place-items-center`}>
          <LuLoaderCircle aria-hidden className="size-8 animate-spin" />
        </div>
      )}
    </>
  );

  const top = (
    <>
      {active ? (
        <Tap onClick={camera.close} aria-label="Close camera" className={glass}><LuX aria-hidden className="size-6" /></Tap>
      ) : preview ? (
        <Tap onClick={() => camera.open()} disabled={locked} aria-label="Retake" className={glass}><LuRotateCcw aria-hidden className="size-6" /></Tap>
      ) : <span />}
      <Tap onClick={onShare} aria-label="Share this page" className={glass}><LuShare aria-hidden className="size-5" /></Tap>
    </>
  );

  return (
    <Reel
      media={media}
      top={top}
      rail={preview && (
        <Tap onClick={pickGallery} disabled={locked} aria-label="Choose another photo" className={glass}><LuImage aria-hidden className="size-5" /></Tap>
      )}
    >
      {error && <p role="alert" className="rounded-2xl bg-black/75 px-4 py-3 text-center text-label">{error}</p>}

      {!preview && (
        <div className="grid grid-cols-3 items-center justify-items-center pb-2">
          <Tap onClick={pickGallery} disabled={locked} aria-label="Choose from gallery" className={glass}><LuImage aria-hidden className="size-6" /></Tap>
          <Tap
            onClick={() => (stream ? onSnap() : camera.open())}
            disabled={locked || starting || (!!stream && !live)}
            aria-label={stream ? "Take photo" : "Open camera"}
            className="grid size-20 place-items-center rounded-full border-4 border-white disabled:opacity-50"
          >
            <span className="size-16 rounded-full bg-white" />
          </Tap>
          {stream ? (
            <Tap onClick={camera.flip} aria-label="Switch camera" className={glass}><LuSwitchCamera aria-hidden className="size-6" /></Tap>
          ) : <span />}
        </div>
      )}

      {/* stays mounted so the bot check can run early */}
      <div className={preview ? "space-y-3" : "h-0 overflow-hidden"}>{children}</div>

      <input ref={gallery} type="file" accept="image/*" hidden onChange={change} />
      <input ref={camera.native} type="file" accept="image/*" capture="environment" hidden onChange={change} />
    </Reel>
  );
}