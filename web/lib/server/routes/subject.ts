import { hash, PUB, type Ctx } from "../lib";
import { Report, URGENT, Vote } from "../schemas";

export async function subject(c: Ctx, id: string, sub?: string) {
  if (c.post !== Boolean(sub)) return c.json({ error: "Method not allowed" }, 405);
  const me = await c.voter();
  const get = async () => {
    const row = await c.db.prepare(
      `SELECT ${PUB},EXISTS(SELECT 1 FROM votes WHERE subject_id=subjects.id AND voter_hash=?1) voted FROM subjects WHERE id=?2 AND status='published'`
    ).bind(me, id).first<Record<string, unknown>>();
    if (!row) return null;
    const { smash_count, pass_count, voted, ...base } = row;
    return voted ? { ...base, smash_count, pass_count } : base;
  };
  const current = await get();
  if (!current) return c.json({ error: "Unavailable" }, 404);

  if (sub === "/vote") {
    const { type } = Vote.parse(await c.req.json());
    const r = await c.db.prepare(
      "INSERT OR IGNORE INTO votes(subject_id,voter_hash,vote_type) SELECT id,?,? FROM subjects WHERE id=? AND status='published'"
    ).bind(me, type, id).run();
    return c.json({ ...(await get()), duplicate: r.meta.changes === 0 });
  }
  if (sub === "/report") {
    const d = Report.parse(await c.req.json());
    const r = await c.db.prepare("INSERT OR IGNORE INTO reports(subject_id,reason,description,reporter_hash) VALUES(?,?,?,?)")
      .bind(id, d.reason, d.description ?? "", await hash(c.ip, c.env.HASH_SECRET)).run();
    if (r.meta.changes) await c.db.prepare(
      "UPDATE subjects SET status='review',updated_at=unixepoch() WHERE id=?1 AND status='published' AND (?2 OR (SELECT COUNT(*) FROM reports WHERE subject_id=?1 AND status='open')>=3)"
    ).bind(id, URGENT.includes(d.reason) ? 1 : 0).run();
    return c.json({ ok: true });
  }
  return c.json(current);
}