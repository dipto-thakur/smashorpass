import { db } from "./db";
//web\lib\server\lib.ts
export async function hash(value: string, key: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key + "|" + value));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}

// fixed window, 90 writes/min per IP, one atomic statement
const RL = {
  async limit({ key }: { key: string }) {
    const row = await db.prepare(
      "INSERT INTO rate_limits(k,win,n) VALUES(?1,?2,1) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN win=?2 THEN n+1 ELSE 1 END,win=?2 RETURNING n"
    ).bind(await hash(key, process.env.HASH_SECRET!), Math.floor(Date.now() / 60000)).first<{ n: number }>();
    return { success: row!.n <= 90 };
  },
};

const NAMES = ["CF_ACCOUNT_ID", "D1_DATABASE_ID", "CF_D1_TOKEN", "HASH_SECRET", "ADMIN_TOKEN", "TURNSTILE_SECRET", "IMAGEKIT_PRIVATE_KEY"] as const;

export function getEnv() {
  const missing = NAMES.filter(n => !process.env[n]);
  if (missing.length) throw new Error("Missing env: " + missing.join(", "));
  const e = process.env as unknown as Record<(typeof NAMES)[number], string>;
  return { DB: db, RL, HASH_SECRET: e.HASH_SECRET, ADMIN_TOKEN: e.ADMIN_TOKEN, TURNSTILE_SECRET: e.TURNSTILE_SECRET, IMAGEKIT_PRIVATE_KEY: e.IMAGEKIT_PRIVATE_KEY };
}
export type Env = ReturnType<typeof getEnv>;

export const PUB = "id,image_url,smash_count,pass_count,total_votes";
export const HIDDEN = "id,image_url,total_votes";

export function context(req: Request, env: Env) {
  // Vercel sets these headers itself
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const cors: Record<string, string> = {}; // same origin: no CORS
  return {
    req, env, cors, ip,
    db: env.DB,
    url: new URL(req.url),
    post: req.method === "POST",
    auth: req.headers.get("authorization") ?? "",
    voter: () => hash(req.headers.get("x-voter") ?? ip, env.HASH_SECRET),
    json: (d: unknown, status = 200) => Response.json(d, { status, headers: { "Cache-Control": "no-store" } }),
  };
}
export type Ctx = ReturnType<typeof context>;

const ik = (env: Env) => ({ Authorization: "Basic " + btoa(env.IMAGEKIT_PRIVATE_KEY + ":") });

export async function uploadImage(env: Env, file: File, name: string) {
  const body = new FormData();
  body.set("file", file);
  body.set("fileName", name);
  body.set("folder", "/smashorpass");
  const r = await fetch("https://upload.imagekit.io/api/v1/files/upload", { method: "POST", headers: ik(env), body });
  if (!r.ok) { console.error("ImageKit", r.status, await r.text()); return null; }
  return (await r.json()) as { url: string; fileId: string };
}
export async function deleteImage(env: Env, fileId: string) {
  const r = await fetch("https://api.imagekit.io/v1/files/" + fileId, { method: "DELETE", headers: ik(env) });
  return r.ok || r.status === 404;
}
export async function isHuman(env: Env, token: string, ip: string) {
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),
  });
  return ((await r.json()) as { success: boolean }).success;
}
export async function purgeImage(env: Env, url: string) {
  await fetch("https://api.imagekit.io/v1/files/purge", {
    method: "POST",
    headers: { ...ik(env), "Content-Type": "application/json" },
    body: JSON.stringify({ url: url + "*" }), // includes resized versions
  }).then(r => { if (!r.ok) console.error("Purge", r.status); }).catch(console.error);
}