const MAX_SIDE = 1280;
const MAX_RATIO = 2; // trim only extreme panoramas / tall screenshots

const toBlob = (c: HTMLCanvasElement, type: string, q: number) =>
  new Promise<Blob | null>(r => c.toBlob(r, type, q));

// crop → resize → re-encode (strips EXIF/GPS)
export async function encode(
  source: CanvasImageSource,
  sx: number, sy: number, sw: number, sh: number,
  mirror = false,
): Promise<Blob> {
  const w = Math.min(sw, sh * MAX_RATIO);
  const h = Math.min(sh, sw * MAX_RATIO);
  const k = Math.min(1, MAX_SIDE / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);

  const g = c.getContext("2d");
  if (!g) throw new Error("Canvas unavailable");
  g.fillStyle = "#fff"; // transparency would turn black in JPEG
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = "high";
  if (mirror) {
    g.translate(c.width, 0);
    g.scale(-1, 1);
  }
  g.drawImage(source, sx + (sw - w) / 2, sy + (sh - h) / 2, w, h, 0, 0, c.width, c.height);

  try {
    let out = await toBlob(c, "image/webp", 0.82);
    if (out?.type !== "image/webp") out = await toBlob(c, "image/jpeg", 0.85); // Safari
    if (!out) throw new Error("Image encoding failed");
    return out;
  } finally {
    c.width = c.height = 0; // free canvas memory early (iOS)
  }
}

export async function compress(file: File) {
  const img = await createImageBitmap(file);
  try {
    return await encode(img, 0, 0, img.width, img.height);
  } finally {
    img.close();
  }
}

const tr = (src: string, t: string) => `${src}?tr=${t},q-80,f-auto`;

export const thumb = (src: string, size: number) => tr(src, `w-${size},h-${size},fo-auto`);

export const cardImage = (src: string) => ({
  sizes: "(max-width: 448px) 100vw, 416px",
  srcSet: [480, 800, 1080].map(w => `${tr(src, `w-${w},c-at_max`)} ${w}w`).join(", "),
  src: tr(src, "w-800,c-at_max"),
});