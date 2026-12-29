// web/app/rankings/opengraph-image.tsx
import { ogImage } from "@/lib/og";

export { size, contentType } from "@/lib/og";
export const alt = "Rankings";

export default function Image() {
  return ogImage({ title: "Top photos", subtitle: "Most voted and trending", cta: "See rankings" });
}