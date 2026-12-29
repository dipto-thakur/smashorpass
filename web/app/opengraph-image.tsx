// web/app/opengraph-image.tsx
import { ogImage } from "@/lib/og";

export { size, contentType } from "@/lib/og";
export const alt = "Smash or Pass";

export default function Image() {
  return ogImage({ title: "Smash or pass?", subtitle: "Vote and see the score", cta: "Start voting" });
}