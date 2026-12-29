// D1 over HTTP, same surface as the Worker binding used by the routes
type Result<T = Record<string, unknown>> = { results: T[]; meta: { changes: number } };

async function query(body: unknown): Promise<Result[]> {
  const { CF_ACCOUNT_ID: a, D1_DATABASE_ID: d, CF_D1_TOKEN: t } = process.env;
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${a}/d1/database/${d}/query`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(10_000),
    headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = (await r.json().catch(() => null)) as { success?: boolean; errors?: unknown; result?: Result[] } | null;
  if (!r.ok || !j?.success || !j.result) throw new Error(`D1 ${r.status} ${JSON.stringify(j?.errors)}`);
  return j.result;
}

export class Stmt {
  sql: string; params: unknown[];
  constructor(sql: string, params: unknown[] = []) { this.sql = sql; this.params = params; }
  bind(...p: unknown[]) { return new Stmt(this.sql, p); }
  async all<T = Record<string, unknown>>() { return (await query({ sql: this.sql, params: this.params }))[0] as unknown as Result<T>; }
  async first<T = Record<string, unknown>>() { return (await this.all<T>()).results[0] ?? null; }
  run() { return this.all(); }
}

export const db = {
  prepare: (sql: string) => new Stmt(sql),
  batch: (s: Stmt[]) => query({ batch: s.map(({ sql, params }) => ({ sql, params })) }),
};
