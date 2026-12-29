// run from project root (folder holding web/ and worker/)
import fs from "node:fs";
const need = ["worker/src/index.ts", "worker/src/schemas.ts", "worker/src/routes/feed.ts", "worker/schema.sql", "web/lib/api.ts", "web/app/s/[id]/page.tsx"];
const gone = need.filter(f => !fs.existsSync(f));
if (gone.length) throw new Error("Missing: " + gone.join(", "));
const edits = [
  ["web/lib/api.ts", "process.env.NEXT_PUBLIC_API_URL!", '""'],
  ["web/app/s/[id]/page.tsx", "${API}/api/s/", "${process.env.NEXT_PUBLIC_SITE_URL}/api/s/"],
  ["web/app/s/[id]/page.tsx", /import \{ API, /, "import { "],
  ["worker/src/routes/feed.ts", "v.n>=?2", "v.n>=CAST(?2 AS INTEGER)"],
];
const out = {};
for (const [f, from, to] of edits) {
  const s = out[f] ?? fs.readFileSync(f, "utf8"), n = s.replace(from, () => to);
  if (n === s) throw new Error(`Pattern not found in ${f}: ${from}. Nothing changed.`);
  out[f] = n;
}
fs.mkdirSync("web/lib/server/routes", { recursive: true });
for (const [f, s] of Object.entries(out)) fs.writeFileSync(f.replace("worker/src/", "web/lib/server/").replace("routes/feed.ts", "routes/.feed"), s);
for (const f of ["index.ts", "schemas.ts", "routes"]) fs.cpSync("worker/src/" + f, "web/lib/server/" + f, { recursive: true });
fs.renameSync("web/lib/server/routes/.feed", "web/lib/server/routes/feed.ts");
fs.cpSync("worker/schema.sql", "web/db/001_schema.sql");
if (fs.existsSync("worker/migrations")) fs.cpSync("worker/migrations", "web/db", { recursive: true });
const pkg = JSON.parse(fs.readFileSync("web/package.json"));
pkg.dependencies.zod ??= "^3";
fs.writeFileSync("web/package.json", JSON.stringify(pkg, null, 2));
console.log("Done. Verify, then delete worker/.");
