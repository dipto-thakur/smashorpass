// web/app/s/[id]/subject.ts
import { cache } from "react";
import { notFound } from "next/navigation";
import type { Subject } from "@/lib/api";
import { db } from "@/lib/server/db";
import { PUB } from "@/lib/server/lib";

// Reads the DB directly (no HTTP hop). Includes counts: server use only.
export const getSubject = cache(async (id: string): Promise<Subject> => {
  const row = await db
    .prepare(`SELECT ${PUB} FROM subjects WHERE id=? AND status='published'`)
    .bind(id)
    .first<Subject>();
  if (!row) notFound();
  return row;
});