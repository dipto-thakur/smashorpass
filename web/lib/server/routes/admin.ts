//web\lib\server\routes\admin.ts
import { deleteImage, hash, type Ctx } from "../lib";
import { Act } from "../schemas";

export async function admin(c: Ctx) {
  const token = c.env.ADMIN_TOKEN;
  if (!token || (await hash(c.auth, "a")) !== (await hash("Bearer " + token, "a")))
    return c.json({ error: "Unauthorized" }, 401);
  return c.post ? act(c) : list(c);
}

async function act(c: Ctx) {
  const a = Act.parse(await c.req.json());
  const s = await c.db.prepare("SELECT imagekit_file_id f FROM subjects WHERE id=?").bind(a.id).first<{ f: string }>();
  if (!s) return c.json({ error: "Not found" }, 404);
  const log = c.db.prepare("INSERT INTO admin_audit_logs(subject_id,action,reason) VALUES(?,?,?)").bind(a.id, a.action, a.reason ?? "");

  if (a.action === "delete") {
    if (!(await deleteImage(c.env, s.f))) return c.json({ error: "ImageKit delete failed" }, 502);
    await c.db.batch([c.db.prepare("DELETE FROM subjects WHERE id=?").bind(a.id), log]);
  } else {
    const set = {
      approve: "status='published'",
      remove: "status='removed'",
      flag: "status='review'",
      dismiss: "status=CASE status WHEN 'review' THEN 'published' ELSE status END",
    }[a.action];
    const statements = [c.db.prepare(`UPDATE subjects SET ${set},updated_at=unixepoch() WHERE id=?`).bind(a.id), log];
    if (a.action !== "flag") statements.push(
      c.db.prepare("UPDATE reports SET status=?,reviewed_at=unixepoch() WHERE subject_id=? AND status='open'")
        .bind(a.action === "remove" ? "reviewed" : "dismissed", a.id));
    await c.db.batch(statements);
  }
  return c.json({ ok: true });
}

async function list(c: Ctx) {
  const find = c.url.searchParams.get("q")?.trim().replace(/\/+$/, "").split("/").pop() ?? "";
  const [stats, subjects, reports] = await c.db.batch([
    c.db.prepare("SELECT COUNT(*) subjects,SUM(total_votes) votes,SUM(smash_count) smash,SUM(pass_count) pass,SUM(status='review') hidden,SUM(status='removed') removed FROM subjects"),
    c.db.prepare("SELECT s.id,s.image_url,s.status,s.total_votes,s.created_at,u.anonymous_identifier uploader FROM subjects s LEFT JOIN uploaders u ON u.id=s.uploader_id WHERE ?1='' OR s.id=?1 ORDER BY (s.status='review' OR s.id IN(SELECT subject_id FROM reports WHERE status='open')) DESC,s.created_at DESC LIMIT 100").bind(find),
    c.db.prepare("SELECT subject_id,reason,description,created_at FROM reports WHERE status='open' ORDER BY created_at DESC LIMIT 500"),
  ]);
  return c.json({ stats: stats.results[0], subjects: subjects.results, reports: reports.results });
}