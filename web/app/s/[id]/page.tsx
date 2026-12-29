//web\app\s\[id]\page.tsx
import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Card from "../../Card";
import { meter, Subject } from "@/lib/api";

type P = { params: Promise<{ id: string }> };

// cache: metadata + page share one request
const get = cache(async (id: string): Promise<Subject> => {
  const r = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/s/${encodeURIComponent(id)}`, { cache: "no-store" });
  if (r.status === 404) notFound();
  if (!r.ok) throw new Error("API unavailable");
  return r.json();
});

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const s = await get((await params).id);
  const title = `${meter(s)}% smash · ${s.total_votes} votes`;
  const description = "Think you can beat this score?";
  const images = [s.image_url + "?tr=w-1200,h-630"];
  return { title, description, robots: { index: false }, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, images } };
}

export default async function Page({ params }: P) {
  const s = await get((await params).id);
  return (
    <>
      <Card key={s.id} initial={s} />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link href="/" className="btn">More photos</Link>
        <Link href="/add" className="btn">Upload yours</Link>
      </div>
    </>
  );
}