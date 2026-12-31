//web\lib\votes.ts
import { useSyncExternalStore } from "react";
import { api, type Scale, type Subject } from "@/lib/api";

export type Vote = "smash" | "pass";
export type Voted = Subject & { duplicate: boolean };

const pending = new Set<Promise<unknown>>();

// one retry + tracking; safe because the server ignores duplicates
function send<T>(path: string, body: object) {
  const post = () => api<T>(path, { method: "POST", body: JSON.stringify(body), keepalive: true });
  const request = post().catch(async (e: Error) => {
    if (e.message === "Unavailable" || e.message === "Slow down") throw e;
    await new Promise(r => setTimeout(r, 1500));
    return post();
  });
  pending.add(request);
  const done = () => { pending.delete(request); };
  request.then(done, done);
  return request;
}
export const sendVote = (id: string, type: Vote) => send<Voted>(`/api/s/${id}/vote`, { type });
export const sendRating = (id: string, rating: number) => send<Scale>(`/api/s/${id}/rate`, { rating });
export const flushVotes = () => Promise.allSettled([...pending]);

// message that survives the card swap
let notice = "";
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function setNotice(text: string) { notice = text; listeners.forEach(l => l()); }
export const useNotice = () => useSyncExternalStore(subscribe, () => notice, () => "");