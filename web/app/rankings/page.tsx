// web/app/rankings/page.tsx
import type { Metadata } from "next";
import Rankings from "./Rankings";

const title = "Rankings";
const description = "Top, most voted and trending photos.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", url: "/rankings" },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return <Rankings />;
}