import { deleteImage, hash, isHuman, uploadImage, type Ctx } from "../lib";

export async function upload(c: Ctx) {
  if (Number(c.req.headers.get("content-length")) > 6e6) return c.json({ error: "Max 5 MB" }, 413);
  const f = await c.req.formData().catch(() => null);
  const file = f?.get("photo") as unknown as File | string | null | undefined;
  if (!f || !file || typeof file === "string" || f.get("consent") !== "yes")
    return c.json({ error: "Photo and consent required" }, 400);
  const b = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  if (file.size > 5e6 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff)
    return c.json({ error: "Invalid image" }, 400);
  if (!(await isHuman(c.env, String(f.get("token")), c.ip))) return c.json({ error: "Bot check failed" }, 403);

  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  const key = crypto.randomUUID(); // owner secret, returned once
  const img = await uploadImage(c.env, file, id + ".jpg");
  if (!img) return c.json({ error: "Upload failed" }, 502);
  try {
    const who = await c.db.prepare(
      "INSERT INTO uploaders(anonymous_identifier) VALUES(?) ON CONFLICT(anonymous_identifier) DO UPDATE SET anonymous_identifier=excluded.anonymous_identifier RETURNING id"
    ).bind(await c.voter()).first<{ id: number }>();
    await c.db.prepare("INSERT INTO subjects(id,image_url,imagekit_file_id,uploader_id,status,owner_hash) VALUES(?,?,?,?,'published',?)")
      .bind(id, img.url, img.fileId, who!.id, await hash(key, c.env.HASH_SECRET)).run();
  } catch (e) {
    await deleteImage(c.env, img.fileId);
    throw e;
  }
  return c.json({ id, key }, 201);
}