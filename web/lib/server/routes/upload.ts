//web\lib\server\routes\upload.ts
import { deleteImage, hash, isHuman, uploadImage, type Ctx } from "../lib";

const MAX = 2e6; // client output is far smaller

async function extension(file: File) {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  const text = String.fromCharCode(...b);
  return text.startsWith("RIFF") && text.slice(8) === "WEBP" ? "webp" : null;
}

export async function upload(c: Ctx) {
  if (Number(c.req.headers.get("content-length")) > MAX + 1e5) return c.json({ error: "Image too large" }, 413);
  const f = await c.req.formData().catch(() => null);
  const file = f?.get("photo") as unknown as File | string | null | undefined;
  if (!f || !file || typeof file === "string" || f.get("consent") !== "yes")
    return c.json({ error: "Photo and consent required" }, 400);
  const ext = file.size <= MAX ? await extension(file) : null;
  if (!ext) return c.json({ error: "Invalid image" }, 400);
  if (!(await isHuman(c.env, String(f.get("token")), c.ip))) return c.json({ error: "Bot check failed" }, 403);

  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  const key = crypto.randomUUID();
  const img = await uploadImage(c.env, file, `${id}.${ext}`);
  if (!img) return c.json({ error: "Upload failed" }, 502);
  try {
    const voter = await c.voter();
    await c.db.batch([
      c.db.prepare("INSERT OR IGNORE INTO uploaders(anonymous_identifier) VALUES(?)").bind(voter),
      c.db.prepare("INSERT INTO subjects(id,image_url,imagekit_file_id,uploader_id,status,owner_hash) SELECT ?,?,?,id,'published',? FROM uploaders WHERE anonymous_identifier=?")
        .bind(id, img.url, img.fileId, await hash(key, c.env.HASH_SECRET), voter),
    ]);
  } catch (e) {
    await deleteImage(c.env, img.fileId);
    throw e;
  }
  return c.json({ id, key }, 201);
}