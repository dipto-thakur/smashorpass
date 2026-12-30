import type { Metadata } from "next";
import HistoryList from "./HistoryList";

export const metadata: Metadata = { title: "History", robots: { index: false } };

export default function HistoryPage() {
  return (
    <div className="space-y-3">
      <h1>Your votes</h1>
      <HistoryList />
    </div>
  );
}