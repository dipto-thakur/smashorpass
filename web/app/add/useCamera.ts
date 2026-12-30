import { useCallback, useEffect, useRef, useState } from "react";
import { encode } from "@/lib/image";

export type Facing = "user" | "environment";

export function useCamera(onError: (text: string) => void) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facing, setFacing] = useState<Facing>("environment");
  const [starting, setStarting] = useState(false);
  const [live, setLive] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const native = useRef<HTMLInputElement>(null);
  const request = useRef(0); // ignores stale camera requests

  const close = useCallback(() => {
    request.current++;
    setStream(null);
    setLive(false);
    setStarting(false);
  }, []);

  async function open(mode: Facing = facing) {
    close();
    onError("");
    if (!navigator.mediaDevices?.getUserMedia) return native.current?.click();
    const id = request.current;
    setStarting(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1920 }, height: { ideal: 1440 } },
        audio: false,
      });
      if (id !== request.current) return s.getTracks().forEach(t => t.stop());
      setFacing(mode);
      setStream(s);
    } catch {
      if (id === request.current) onError("Camera blocked. Allow access or choose from gallery.");
    } finally {
      if (id === request.current) setStarting(false);
    }
  }

  // crop to what the viewfinder shows
  function capture() {
    const v = video.current!;
    const ratio = v.clientWidth / v.clientHeight;
    const sw = Math.min(v.videoWidth, v.videoHeight * ratio);
    const sh = sw / ratio;
    return encode(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, facing === "user");
  }

  useEffect(() => {
    if (!stream) return;
    if (video.current) video.current.srcObject = stream;
    return () => stream.getTracks().forEach(t => t.stop());
  }, [stream]);

  useEffect(() => {
    const onHide = () => { if (document.hidden) close(); };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      request.current++;
    };
  }, [close]);

  return {
    video, native, stream, facing, live, starting, open, close, capture,
    active: starting || !!stream,
    onLive: () => setLive(true),
    flip: () => open(facing === "user" ? "environment" : "user"),
  };
}
export type Camera = ReturnType<typeof useCamera>;