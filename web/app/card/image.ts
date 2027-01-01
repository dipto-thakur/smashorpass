//web\app\card\image.ts — ImageKit URLs for full-screen photos
const WIDTHS = [480, 720, 960, 1200];
const url = (src: string, w: number) => `${src}?tr=w-${w},c-at_max,q-75,f-auto`; // never upscales

export const photoProps = (src: string) => ({
  src: url(src, 720),
  srcSet: WIDTHS.map((w) => `${url(src, w)} ${w}w`).join(", "),
  sizes: "(max-width: 448px) 100vw, 448px",
});

// ~1 KB, blurred by the CDN so the phone does no filter work
export const blurUrl = (src: string) => `${src}?tr=w-48,bl-6,q-40,f-auto`;

// identical attributes to the card, so the download is reused
export function preload(src: string) {
  const p = photoProps(src);
  const img = new Image();
  img.sizes = p.sizes;
  img.srcset = p.srcSet;
  img.src = p.src;
  new Image().src = blurUrl(src);
}