//web\lib\server\routes\history.ts
import type { Ctx } from "../lib";

const SIZE = 20;
// ?kind=rate lists SmashScale ratings. It never selects smash counts.
const SQL = {
  vote: `SELECT v.id cursor,v.vote_type vote,s.id,s.image_url,s.smash_count,s.pass_count,s.total_votes FROM votes v`,
  rate: `SELECT v.id cursor,v.rating,s.id,s.image_url,s.total_votes,s.rating_count,ROUND(s.rating_sum*1.0/s.rating_count,1) rating_avg FROM smashscale_ratings v`,
};

export async function history(c: Ctx) {
  const before = Number(c.url.searchParams.get("before")) || Number.MAX_SAFE_INTEGER;
  const kind = c.url.searchParams.get("kind") === "rate" ? "rate" : "vote";
  const { results } = await c.db.prepare(
    `${SQL[kind]} JOIN subjects s ON s.id=v.subject_id AND s.status='published' WHERE v.voter_hash=?1 AND v.id<?2 ORDER BY v.id DESC LIMIT ${SIZE + 1}`
  ).bind(await c.voter(), before).all<{ cursor: number }>();
  const items = results.slice(0, SIZE);
  return c.json({ items, next: results.length > SIZE ? items[SIZE - 1].cursor : null });
}