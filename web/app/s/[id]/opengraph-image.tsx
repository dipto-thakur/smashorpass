// web/app/s/[id]/opengraph-image.tsx
import { meter } from "@/lib/api";
import { ogImage } from "@/lib/og";
import { getSubject } from "./subject";

export { size, contentType } from "@/lib/og";
export const alt = "Photo score card";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const s = await getSubject((await params).id);
  const voted = s.total_votes > 0;

  return ogImage({
    photo: `${s.image_url}?tr=w-800,f-jpg`,
    title: voted ? `${meter(s)}%` : "New",
    subtitle: voted ? `smash · ${s.total_votes} ${s.total_votes === 1 ? "vote" : "votes"}` : "Be the first to vote",
    cta: "Cast your vote",
  });
}