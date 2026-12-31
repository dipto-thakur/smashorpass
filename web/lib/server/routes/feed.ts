//web\lib\server\routes\feed.ts
import { PUB, type Ctx } from "../lib";

const DAY = 86400;
const PRIOR = 20;     // Bayesian confidence
const MIN_VOTES = 10; // "top" + "rated" eligibility

export async function feed(c: Ctx) {
  const { results } = await c.db.prepare(
    `SELECT ${PUB} FROM subjects s WHERE status='published' AND NOT EXISTS(SELECT 1 FROM votes v WHERE v.subject_id=s.id AND v.voter_hash=?1) ORDER BY created_at DESC LIMIT 10`
  ).bind(await c.voter()).all();
  return c.json(results);
}

// same for every visitor → cache at Vercel's edge
const shared = (data: unknown) =>
  Response.json(data, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" } });

// SmashScale only: never reads votes
function rated(c: Ctx, week: boolean) {
  const source = week
    ? "SELECT subject_id id,COUNT(*) n,SUM(rating) t FROM smashscale_ratings WHERE created_at>=?1 GROUP BY subject_id"
    : "SELECT id,rating_count n,rating_sum t FROM subjects WHERE rating_count>0";
  const query = c.db.prepare(
    `WITH r AS(${source}),g AS(SELECT COALESCE(SUM(t)*1.0/SUM(n),5.5) m FROM r) SELECT s.id,s.image_url,s.total_votes,r.n rating_count,ROUND(r.t*1.0/r.n,1) rating_avg FROM r JOIN subjects s ON s.id=r.id,g WHERE s.status='published' AND r.n>=${MIN_VOTES} ORDER BY (r.t+${PRIOR}*g.m)/(r.n+${PRIOR}.0) DESC LIMIT 20`
  );
  return week ? query.bind(Math.floor(Date.now() / 1000) - 7 * DAY) : query;
}

export async function rankings(c: Ctx) {
  const params = c.url.searchParams;
  const type = params.get("type") ?? "top";
  const week = params.get("range") === "week";
  if (type === "rated") return shared((await rated(c, week).all()).results);

  const top = type === "top";
  const min = top ? MIN_VOTES : 1;
  const age = type === "trending" ? DAY : week ? 7 * DAY : 0;
  const order = (smash: string, n: string) => (top ? `(${smash}+${PRIOR}*g.p)/(${n}+${PRIOR}.0)` : n);

  const query = age
    ? c.db.prepare(
        `WITH v AS(SELECT subject_id,SUM(vote_type='smash') s,COUNT(*) n FROM votes JOIN subjects x ON x.id=subject_id AND x.status='published' WHERE votes.created_at>=?1 GROUP BY subject_id),g AS(SELECT COALESCE(SUM(s)*1.0/SUM(n),0.5) p FROM v) SELECT ${PUB} FROM subjects JOIN v ON v.subject_id=subjects.id,g WHERE v.n>=CAST(?2 AS INTEGER) ORDER BY ${order("v.s", "v.n")} DESC LIMIT 20`
      ).bind(Math.floor(Date.now() / 1000) - age, min)
    : c.db.prepare(
        `WITH g AS(SELECT COALESCE(SUM(smash_count)*1.0/NULLIF(SUM(total_votes),0),0.5) p FROM subjects WHERE status='published') SELECT ${PUB} FROM subjects,g WHERE status='published' AND total_votes>=?1 ORDER BY ${order("smash_count", "total_votes")} DESC LIMIT 20`
      ).bind(min);

  return shared((await query.all()).results);
}