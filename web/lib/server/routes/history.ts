//web\lib\server\routes\history.ts
import type { Ctx } from "../lib";

const SIZE = 20;

export async function history(c: Ctx) {
  const before = Number(c.url.searchParams.get("before")) || Number.MAX_SAFE_INTEGER;
  const { results } = await c.db.prepare(
    `SELECT v.id cursor,v.vote_type vote,s.id,s.image_url,s.smash_count,s.pass_count,s.total_votes FROM votes v JOIN subjects s ON s.id=v.subject_id AND s.status='published' WHERE v.voter_hash=?1 AND v.id<?2 ORDER BY v.id DESC LIMIT ${SIZE + 1}`
  ).bind(await c.voter(), before).all<{ cursor: number }>();
  const items = results.slice(0, SIZE);
  return c.json({ items, next: results.length > SIZE ? items[SIZE - 1].cursor : null });
}