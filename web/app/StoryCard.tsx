"use client";
import { useEffect, useState } from "react";

export default function StoryCard({ image, url, score }: { image: string; url: string; score: string }) {
  const [file, setFile] = useState<File | null>(null);
  useEffect(() => {
    let live = true;
    setFile(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 1080; c.height = 1920;
      const g = c.getContext("2d")!;
      g.fillStyle = "#0c0c0b"; g.fillRect(0, 0, 1080, 1920);
      const k = Math.max(960 / img.width, 1280 / img.height), w = 960 / k, h = 1280 / k;
      g.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 60, 120, 960, 1280);
      g.textAlign = "center";
      g.fillStyle = "#b6f23a"; g.font = "900 120px system-ui"; g.fillText(score, 540, 1580, 960);
      g.fillStyle = "#fff"; g.font = "700 60px system-ui"; g.fillText("Rate me", 540, 1700);
      g.font = "40px system-ui"; g.fillText(url.replace(/^https?:\/\//, ""), 540, 1790, 960);
      c.toBlob(b => live && b && setFile(new File([b], "rate-me.jpg", { type: "image/jpeg" })), "image/jpeg", 0.9);
    };
    img.src = image + "?tr=w-1080";
    return () => { live = false; };
  }, [image, url, score]);

  async function share() {
    if (!file) return;
    if (navigator.canShare?.({ files: [file] })) return void navigator.share({ files: [file], text: url }).catch(() => {});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return <button className="btn smash w-full" disabled={!file} onClick={share}>Share story card</button>;
}