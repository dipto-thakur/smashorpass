export type Env = {
    DB: D1Database;
    RL: { limit(o: { key: string }): Promise<{ success: boolean }> };
    ALLOWED_ORIGIN: string; HASH_SECRET: string; ADMIN_TOKEN: string;
    TURNSTILE_SECRET: string; IMAGEKIT_PRIVATE_KEY: string;
  };
  
  export const PUB = "id,image_url,smash_count,pass_count,total_votes";
  export const HIDDEN = "id,image_url,total_votes"; // score hidden until voted
  
  export async function hash(value: string, key: string) {
    const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key + "|" + value));
    return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  
  export function context(req: Request, env: Env) {
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
      "Access-Control-Allow-Headers": "content-type,x-voter,authorization",
      "Access-Control-Allow-Methods": "GET,POST",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    };
    const ip = req.headers.get("CF-Connecting-IP") ?? "local";
    return {
      req, env, cors, ip,
      db: env.DB,
      url: new URL(req.url),
      post: req.method === "POST",
      auth: req.headers.get("authorization") ?? "",
      voter: () => hash(req.headers.get("x-voter") ?? ip, env.HASH_SECRET),
      json: (d: unknown, status = 200) => Response.json(d, { status, headers: cors }),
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
      method: "POST",
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),
    });
    return ((await r.json()) as { success: boolean }).success;
  }