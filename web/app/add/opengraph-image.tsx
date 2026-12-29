// web/app/add/opengraph-image.tsx
import { ogImage } from "@/lib/og";

export { size, contentType } from "@/lib/og";
export const alt = "Add a photo";

export default function Image() {
  return ogImage({ title: "Your turn", subtitle: "Snap or upload a photo", cta: "Add yours" });
}