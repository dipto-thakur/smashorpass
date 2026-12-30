import { useSyncExternalStore } from "react";
import { api, type Subject } from "@/lib/api";

export type Vote = "smash" | "pass";
export type Voted = Subject & { duplicate: boolean };

const pending = new Set<Promise<unknown>>();

export function sendVote(id: string, type: Vote) {
  const post = () => api<Voted>(`/api/s/${id}/vote`, { method: "POST", body: JSON.stringify({ type }), keepalive: true });
  const request = post().catch(async (e: Error) => {
    if (e.message === "Unavailable" || e.message === "Slow down") throw e;
    await new Promise(r => setTimeout(r, 1500));
    return post(); // safe: server ignores duplicates
  });
  pending.add(request);
  const done = () => { pending.delete(request); };
  request.then(done, done);
  return request;
}
export const flushVotes = () => Promise.allSettled([...pending]);

// message that survives the card swap
let notice = "";
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function setNotice(text: string) { notice = text; listeners.forEach(l => l()); }
export const useNotice = () => useSyncExternalStore(subscribe, () => notice, () => "");