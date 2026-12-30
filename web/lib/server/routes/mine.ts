//web\lib\server\routes\mine.ts
import { deleteImage, hash, PUB, type Ctx } from "../lib";

export async function mine(c: Ctx, id: string) {
  const key = c.auth.replace("Bearer ", "");
  const row = await c.db.prepare(`SELECT ${PUB},status,imagekit_file_id f FROM subjects WHERE id=? AND owner_hash=?`)
    .bind(id, await hash(key, c.env.HASH_SECRET)).first<Record<string, unknown>>();
  if (!row) return c.json({ error: "Not found" }, 404);
  const { f, ...data } = row;
  if (!c.post) return c.json(data);

  if (!(await deleteImage(c.env, f as string))) return c.json({ error: "Delete failed" }, 502);
  await c.db.batch([
    c.db.prepare("DELETE FROM subjects WHERE id=?").bind(id),
    c.db.prepare("INSERT INTO admin_audit_logs(subject_id,action,reason) VALUES(?,'owner_delete','')").bind(id),
  ]);
  return c.json({ ok: true });
}