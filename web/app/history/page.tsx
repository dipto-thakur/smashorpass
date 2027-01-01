//web\app\history\page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import HistoryList from "./HistoryList";

export const metadata: Metadata = { title: "History", robots: { index: false } };

const TABS = [["vote", "Smash or Pass"], ["rate", "Rate Scale"]];

export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const active = (await searchParams).tab === "rate" ? "rate" : "vote";

  return (
    <div className="space-y-3">
      <h1>Your votes</h1>
      <nav aria-label="History type" className="segmented">
        {TABS.map(([tab, label]) => (
          <Link
            key={tab}
            href={`/history?tab=${tab}`}
            replace
            scroll={false}
            aria-current={tab === active ? "page" : undefined}
            className={`grid min-h-11 place-items-center rounded-full text-label font-semibold ${tab === active ? "bg-surface text-ink shadow-[var(--shadow)]" : "text-muted"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <HistoryList />
    </div>
  );
}