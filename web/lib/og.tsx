// web/lib/og.tsx — one template for every social preview
import { ImageResponse } from "next/og";
import sharp from "sharp";

export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

// mirrors light tokens in globals.css (OG renderer can't read CSS vars)
const c = { bg: "#f6f6f4", ink: "#171715", muted: "#62625c", smash: "#b6f23a", onSmash: "#14210a", surface2: "#ecece8" };

type Props = { title: string; subtitle: string; cta: string; photo?: string; eyebrow?: string };

// Fetch as JPEG data URI: the renderer can't decode WebP/AVIF.
async function load(src?: string) {
  if (!src) return;
  try {
    const r = await fetch(src, { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return;
    const jpg = await sharp(Buffer.from(await r.arrayBuffer()))
      .resize(520, 630, { fit: "cover", position: "attention" })
      .jpeg({ quality: 85 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return; // text-only card is better than a broken preview
  }
}

export async function ogImage({ title, subtitle, cta, photo, eyebrow = "Smash or Pass" }: Props) {
  const image = await load(photo);

  const png = await new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: c.bg, color: c.ink }}>
        {image && <img src={image} width={520} height={630} alt="" />}
        <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "space-between", padding: 64 }}>
          <div style={{ display: "flex", fontSize: 30, color: c.muted }}>{eyebrow}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: image ? 100 : 120, lineHeight: 1.05, letterSpacing: -3 }}>{title}</div>
            <div style={{ display: "flex", fontSize: 40, color: c.muted, marginTop: 16 }}>{subtitle}</div>
          </div>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", background: c.smash, color: c.onSmash, borderRadius: 999, padding: "20px 44px", fontSize: 36 }}>{cta}</div>
          </div>
        </div>
      </div>
    ),
    size
  ).arrayBuffer();

  // JPEG keeps previews small enough for chat apps.
  const jpg = await sharp(Buffer.from(png)).jpeg({ quality: 82, mozjpeg: true }).toBuffer();

  return new Response(new Uint8Array(jpg), {
    headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=300, s-maxage=300" },
  });
}