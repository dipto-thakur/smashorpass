export type Subject = { id: string; image_url: string; total_votes: number; smash_count?: number; pass_count?: number };

export const API = process.env.NEXT_PUBLIC_API_URL!;
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const h = new Headers(init.headers);
  if (typeof window !== "undefined") {
    let v = ""; try { v = localStorage.getItem("v") ?? crypto.randomUUID(); localStorage.setItem("v", v); } catch {}
    if (v) h.set("x-voter", v);
  }
  const r = await fetch(API + path, { ...init, headers: h, cache: "no-store" });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error);
  return d;
}
export const meter = (s: Subject) => s.total_votes ? Math.round((s.smash_count ?? 0) / s.total_votes * 100) : 0;
