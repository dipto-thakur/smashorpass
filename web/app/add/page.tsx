// web/app/add/page.tsx
import type { Metadata, Viewport } from "next";
import AddForm from "./AddForm";

const title = "Add a photo";
const description = "Snap or upload a photo. Reviewed before it goes public.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", url: "/add" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function Page() {
  return <AddForm />;
}