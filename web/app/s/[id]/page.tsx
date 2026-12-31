// web/app/s/[id]/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { LuImages, LuPlus } from "react-icons/lu";
import { meter } from "@/lib/api";
import { getSubject } from "./subject";
import Modes from "./Modes";

type P = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
};

export async function generateMetadata({ params }: Pick<P, "params">): Promise<Metadata> {
  const { id } = await params;
  const s = await getSubject(id);
  const title = s.total_votes ? `${meter(s)}% smash · ${s.total_votes} ${s.total_votes === 1 ? "vote" : "votes"}` : "Be the first to vote";
  const description = "Think you can beat this score?";
  const url = `/s/${encodeURIComponent(id)}`;

  // images come from opengraph-image.tsx
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL!),
    title,
    description,
    alternates: { canonical: url },
    robots: { index: false },
    openGraph: { title, description, url, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function Page({ params, searchParams }: P) {
  const { mode } = await searchParams;
  const s = await getSubject((await params).id);
  // never send counts to the browser before a vote
  const { id, image_url, total_votes } = s;

  return (
    <>
      <h1 className="sr-only">Vote on this photo</h1>
      <Modes key={id} rateFirst={mode === "rate"} initial={{ id, image_url, total_votes }} />
      <nav aria-label="Next steps" className="mt-4 grid grid-cols-2 gap-3">
        <Link href="/" className="btn">
          <LuImages aria-hidden className="size-5" /> More photos
        </Link>
        <Link href="/add" className="btn">
          <LuPlus aria-hidden className="size-5" /> Upload yours
        </Link>
      </nav>
    </>
  );
}