//web\lib\server\index.ts
import { context, type Env } from "./lib";
import { feed, rankings } from "./routes/feed";
import { upload } from "./routes/upload";
import { subject } from "./routes/subject";
import { scale } from "./routes/scale";
import { mine } from "./routes/mine";
import { admin } from "./routes/admin";
import { history } from "./routes/history";

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const c = context(req, env);
    if (req.method === "OPTIONS") return new Response(null, { headers: c.cors });
    try {
      const p = c.url.pathname;
      if ((c.post || p === "/api/admin") && !(await env.RL.limit({ key: c.ip })).success)
        return c.json({ error: "Slow down" }, 429);

      if (p === "/api/feed" && !c.post) return await feed(c);
      if (p === "/api/history" && !c.post) return await history(c);
      if (p === "/api/rankings" && !c.post) return await rankings(c);
      if (p === "/api/subjects" && c.post) return await upload(c);
      if (p === "/api/admin") return await admin(c);

      const r = p.match(/^\/api\/s\/(\w+)\/rate$/);
      if (r) return await scale(c, r[1]);
      const s = p.match(/^\/api\/s\/(\w+)(\/vote|\/report)?$/);
      if (s) return await subject(c, s[1], s[2]);
      const own = p.match(/^\/api\/mine\/(\w+)$/);
      if (own) return await mine(c, own[1]);

      return c.json({ error: "Not found" }, 404);
    } catch (e) {
      if (e instanceof Error && (e.name === "ZodError" || e.name === "SyntaxError"))
        return c.json({ error: "Invalid input" }, 400);
      console.error(e);
      return c.json({ error: "Server error" }, 500);
    }
  },
};