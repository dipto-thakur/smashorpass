"use client";
import { useRef, useState, type FormEvent } from "react";
import { api } from "@/lib/api";

type Status = "pending" | "review" | "published" | "removed";
type Row = { id: string; image_url: string; status: Status; total_votes: number; uploader: string | null; created_at: number };
type Report = { subject_id: string; reason: string; description: string };
type Data = { stats: Record<string, number | null>; subjects: Row[]; reports: Report[] };
type Action = "approve" | "remove" | "dismiss" | "delete" | "flag";

const TABS = ["queue", "all", "removed"] as const;
const LABEL: Record<Action, string> = { approve: "Restore", dismiss: "Keep", flag: "Flag and hide", remove: "Remove", delete: "Delete" };
const TONE: Partial<Record<Action, string>> = { approve: "smash", delete: "pass" };

export default function Admin() {
  const [token, setToken] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("queue");
  const [q, setQ] = useState("");
  const [found, setFound] = useState(""); // submitted search
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{ id: string; action: Action } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const headers = { authorization: "Bearer " + token };

  async function run(task?: () => Promise<unknown>, find = found) {
    setBusy(true); setMsg("");
    try {
      await task?.();
      setData(await api<Data>(`/api/admin?q=${encodeURIComponent(find)}`, { headers }));
      setFound(find);
    } catch (e) { setMsg((e as Error).message); }
    finally { setBusy(false); }
  }

  function ask(id: string, action: Action) {
    setPending({ id, action });
    dialog.current?.showModal();
  }

  function confirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!pending) return;
    const reason = String(new FormData(e.currentTarget).get("reason")).trim();
    dialog.current?.close();
    setPending(null);
    run(() => api("/api/admin", { method: "POST", headers, body: JSON.stringify({ ...pending, reason }) }));
  }

  function signOut() {
    setData(null); setToken(""); setQ(""); setFound(""); setMsg("");
  }

  if (!data) return (
    <form onSubmit={e => { e.preventDefault(); run(); }} className="card space-y-3 p-5">
      <h1 className="text-2xl font-black">Admin</h1>
      <input type="password" required autoComplete="current-password" aria-label="Admin token" placeholder="Admin token" value={token} onChange={e => setToken(e.target.value)} className="field" />
      <button className="btn smash w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <p role="alert" className="text-sm text-danger">{msg}</p>
    </form>
  );

  const reports = new Map<string, Report[]>();
  for (const r of data.reports) {
    const list = reports.get(r.subject_id);
    if (list) list.push(r);
    else reports.set(r.subject_id, [r]);
  }
  const rows = data.subjects.filter(s =>
    found || tab === "all" ||
    (tab === "removed" ? s.status === "removed" : s.status === "review" || reports.has(s.id)));

  return (
    <div className="space-y-3">
      <header className="flex items-center gap-2">
        <h1 className="mr-auto text-2xl font-black">Moderation</h1>
        <button className="btn text-sm" disabled={busy} onClick={() => run()}>Refresh</button>
        <button className="btn text-sm" onClick={signOut}>Sign out</button>
      </header>

      <dl className="grid grid-cols-3 gap-2">
        {Object.entries({ ...data.stats, reports: data.reports.length }).map(([k, v]) => (
          <div key={k} className="card p-3">
            <dt className="text-xs capitalize text-muted">{k}</dt>
            <dd className="text-xl font-bold tabular-nums">{v ?? 0}</dd>
          </div>
        ))}
      </dl>

      <form onSubmit={e => { e.preventDefault(); run(undefined, q.trim()); }} className="flex gap-2">
        <input aria-label="Find photo" placeholder="Paste share link or ID" value={q} onChange={e => setQ(e.target.value)} className="field" />
        <button className="btn" disabled={busy}>Find</button>
      </form>

      {found ? (
        <button className="btn w-full text-sm" disabled={busy} onClick={() => { setQ(""); run(undefined, ""); }}>Clear search</button>
      ) : (
        <div className="segmented">
          {TABS.map(t => <button key={t} aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>)}
        </div>
      )}

      <p role="status" className="text-center text-sm text-muted">
        {busy ? "Working…" : msg || (rows.length ? "" : "Nothing here")}
      </p>

      <ul className="space-y-3">
        {rows.map(s => {
          const r = reports.get(s.id) ?? [];
          const actions: Action[] = [
            ...(s.status !== "published" ? ["approve" as const] : r.length ? ["dismiss" as const] : []),
            ...(s.status === "published" ? ["flag" as const] : []),
            ...(s.status !== "removed" ? ["remove" as const] : []),
            "delete",
          ];
          return (
            <li key={s.id} className="card space-y-3 p-3">
              <div className="flex gap-3">
                <a href={s.image_url} target="_blank" rel="noreferrer" className="shrink-0">
                  <img loading="lazy" src={s.image_url + "?tr=w-200,h-260"} alt={`Subject ${s.id}`} className="h-32 w-24 rounded-xl object-cover" />
                </a>
                <div className="min-w-0 text-sm">
                  <p className="font-bold capitalize">{s.status === "review" ? "hidden" : s.status}</p>
                  <p className="text-muted">{s.total_votes} votes, {new Date(s.created_at * 1000).toLocaleDateString()}</p>
                  <p className="select-all text-xs">{s.id}</p>
                  <p className="text-xs text-muted">Uploader: {s.uploader?.slice(0, 12) ?? "unknown"}</p>
                  {r.map((x, i) => (
                    <p key={i} className="break-words text-xs text-danger">
                      {x.reason.replaceAll("_", " ")}{x.description && `: ${x.description}`}
                    </p>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {actions.map(a => (
                  <button key={a} disabled={busy} onClick={() => ask(s.id, a)} className={`btn flex-1 text-sm ${TONE[a] ?? ""}`}>{LABEL[a]}</button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>

      <dialog ref={dialog} onClose={() => setPending(null)} aria-label="Confirm action" className="card m-auto w-[min(92vw,26rem)] p-5 text-ink backdrop:bg-black/40">
        {pending && (
          <form onSubmit={confirm} className="space-y-3">
            <h2 className="text-lg font-bold">{LABEL[pending.action]}?</h2>
            {pending.action === "delete" && <p className="text-sm text-danger">Permanently deletes the photo and votes. No undo.</p>}
            <input name="reason" maxLength={300} required={pending.action === "delete"} placeholder="Reason" className="field" />
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="btn" onClick={() => dialog.current?.close()}>Cancel</button>
              <button className={`btn ${pending.action === "delete" ? "pass" : "smash"}`}>Confirm</button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}