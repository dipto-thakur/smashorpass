//web\lib\server\routes\scale.ts
import type { Ctx } from "../lib";
import { Rate } from "../schemas";

type Summary = { count: number; total: number; mine: number | null };
type Bucket = { rating: number; n: number };

// GET = my state + stats, POST = rate once. Results stay hidden until rated.
export async function scale(c: Ctx, id: string) {
  const me = await c.voter();
  const rating = c.post ? Rate.parse(await c.req.json()).rating : null;

  const read = [
    c.db.prepare(
      "SELECT rating_count count,rating_sum total,(SELECT rating FROM smashscale_ratings WHERE subject_id=s.id AND voter_hash=?1) mine FROM subjects s WHERE id=?2 AND status='published'"
    ).bind(me, id),
    c.db.prepare("SELECT rating,n FROM smashscale_buckets WHERE subject_id=?").bind(id),
  ];
  const write = rating === null ? [] : [
    c.db.prepare(
      "INSERT OR IGNORE INTO smashscale_ratings(subject_id,voter_hash,rating) SELECT id,?,? FROM subjects WHERE id=? AND status='published'"
    ).bind(me, rating, id),
  ];

  const res = await c.db.batch([...write, ...read]);
  const [summary, buckets] = res.slice(write.length);
  const s = summary.results[0] as Summary | undefined;
  if (!s) return c.json({ error: "Unavailable" }, 404);

  const duplicate = write.length > 0 && res[0].meta.changes === 0;
  if (s.mine === null) return c.json({ count: s.count, mine: null, duplicate });

  const distribution = Array<number>(10).fill(0);
  for (const b of buckets.results as Bucket[]) distribution[b.rating - 1] = b.n;

  return c.json({
    count: s.count,
    mine: s.mine,
    average: s.count ? Math.round((s.total / s.count) * 10) / 10 : 0,
    distribution,
    duplicate,
  });
}