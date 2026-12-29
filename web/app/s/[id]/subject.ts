// web/app/s/[id]/subject.ts
import { cache } from "react";
import { notFound } from "next/navigation";
import type { Subject } from "@/lib/api";

// cache: metadata + page share one request
export const getSubject = cache(async (id: string): Promise<Subject> => {
  const r = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/s/${encodeURIComponent(id)}`, { cache: "no-store" });
  if (r.status === 404) notFound();
  if (!r.ok) throw new Error("API unavailable");
  return r.json();
});