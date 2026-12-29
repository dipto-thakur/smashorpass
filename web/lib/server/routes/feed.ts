import { HIDDEN, PUB, type Ctx } from "../lib";

export async function feed(c: Ctx) {
  const { results } = await c.db.prepare(
    `SELECT ${HIDDEN} FROM subjects s WHERE status='published' AND NOT EXISTS(SELECT 1 FROM votes v WHERE v.subject_id=s.id AND v.voter_hash=?) ORDER BY created_at DESC LIMIT 10`
  ).bind(await c.voter()).all();
  return c.json(results);
}

export async function rankings(c: Ctx) {
  const type = c.url.searchParams.get("type") ?? "top";
  const top = type === "top";
  const min = top ? 10 : 1;
  const age = type === "trending" ? 86400 : c.url.searchParams.get("range") === "week" ? 604800 : 0;
  const query = age
    ? c.db.prepare(
        `WITH v AS(SELECT subject_id,SUM(vote_type='smash') s,COUNT(*) n FROM votes JOIN subjects x ON x.id=subject_id AND x.status='published' WHERE votes.created_at>=?1 GROUP BY subject_id),g AS(SELECT COALESCE(SUM(s)*1.0/SUM(n),0.5) p FROM v) SELECT ${PUB} FROM subjects JOIN v ON v.subject_id=subjects.id,g WHERE v.n>=CAST(?2 AS INTEGER) ORDER BY ${top ? "(v.s+20*g.p)/(v.n+20.0)" : "v.n"} DESC LIMIT 20`
      ).bind(Math.floor(Date.now() / 1000) - age, min)
    : c.db.prepare(
        `WITH g AS(SELECT COALESCE(SUM(smash_count)*1.0/NULLIF(SUM(total_votes),0),0.5) p FROM subjects WHERE status='published') SELECT ${PUB} FROM subjects,g WHERE status='published' AND total_votes>=?1 ORDER BY ${top ? "(smash_count+20*g.p)/(total_votes+20.0)" : "total_votes"} DESC LIMIT 20`
      ).bind(min);
  return c.json((await query.all()).results);
}