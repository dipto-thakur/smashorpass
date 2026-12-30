// web/app/opengraph-image.tsx
import { ogImage } from "@/lib/og";

export { size, contentType } from "@/lib/og";
export const alt = "Pass or Smash";

export default function Image() {
  return ogImage({ title: "Pass or Smash?", subtitle: "Vote and see the score", cta: "Start voting" });
}