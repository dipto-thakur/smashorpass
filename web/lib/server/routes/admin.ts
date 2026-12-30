import { deleteImage, hash, purgeImage, type Ctx } from "../lib";
import { Act } from "../schemas";

const STATUS = {
  approve: "status='published'",
  remove: "status='removed'",
  flag: "status='review'",
  dismiss: "status=CASE status WHEN 'review' THEN 'published' ELSE status END",
};

export async function admin(c: Ctx) {
  const token = c.env.ADMIN_TOKEN;
  if (!token || (await hash(c.auth, "a")) !== (await hash("Bearer " + token, "a")))
    return c.json({ error: "Unauthorized" }, 401);
  return c.post ? act(c) : list(c);
}

async function act(c: Ctx) {
  const { id, action, reason = "" } = Act.parse(await c.req.json());
  const log = c.db.prepare("INSERT INTO admin_audit_logs(subject_id,action,reason) SELECT id,?2,?3 FROM subjects WHERE id=?1").bind(id, action, reason);
  const notFound = () => c.json({ error: "Not found" }, 404);

  if (action === "delete") {
    const s = await c.db.prepare("SELECT imagekit_file_id f,image_url u FROM subjects WHERE id=?").bind(id).first<{ f: string; u: string }>();
    if (!s) return notFound();
    if (!(await deleteImage(c.env, s.f))) return c.json({ error: "ImageKit delete failed" }, 502);
    await c.db.batch([log, c.db.prepare("DELETE FROM subjects WHERE id=?").bind(id)]);
    await purgeImage(c.env, s.u);
    return c.json({ ok: true });
  }

  const statements = [c.db.prepare(`UPDATE subjects SET ${STATUS[action]},updated_at=unixepoch() WHERE id=?`).bind(id), log];
  if (action !== "flag") statements.push(
    c.db.prepare("UPDATE reports SET status=?,reviewed_at=unixepoch() WHERE subject_id=? AND status='open'")
      .bind(action === "remove" ? "reviewed" : "dismissed", id));
  const [updated] = await c.db.batch(statements);
  return updated.meta.changes ? c.json({ ok: true }) : notFound();
}

async function list(c: Ctx) {
  // accepts an ID, share link or result link
  const find = c.url.searchParams.get("q")?.trim().split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() ?? "";
  const [stats, subjects, reports] = await c.db.batch([
    c.db.prepare("SELECT COUNT(*) subjects,SUM(total_votes) votes,SUM(smash_count) smash,SUM(pass_count) pass,SUM(status='review') hidden,SUM(status='removed') removed FROM subjects"),
    c.db.prepare("SELECT s.id,s.image_url,s.status,s.total_votes,s.created_at,u.anonymous_identifier uploader FROM subjects s LEFT JOIN uploaders u ON u.id=s.uploader_id WHERE ?1='' OR s.id=?1 ORDER BY (s.status='review' OR s.id IN(SELECT subject_id FROM reports WHERE status='open')) DESC,s.status='removed' DESC,s.created_at DESC LIMIT 100").bind(find),
    c.db.prepare("SELECT subject_id,reason,description,created_at FROM reports WHERE status='open' ORDER BY created_at DESC LIMIT 500"),
  ]);
  return c.json({ stats: stats.results[0], subjects: subjects.results, reports: reports.results });
}