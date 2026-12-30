import { memo } from "react";
import ScoreBar from "@/components/ScoreBar";
import { TapLink } from "@/components/motion/Tap";
import { meter } from "@/lib/api";
import type { Item } from "./useHistory";

function HistoryRow({ s, index }: { s: Item; index: number }) {
  const score = meter(s);
  return (
    <li className="[content-visibility:auto] [contain-intrinsic-size:auto_6rem]">
      <TapLink href={`/s/${s.id}`} prefetch={false} className="card flex items-center gap-3 p-3">
        <img src={`${s.image_url}?tr=w-128,h-128`} alt="" width={64} height={64} loading={index < 5 ? "eager" : "lazy"} decoding="async" className="size-16 shrink-0 rounded-xl bg-surface-2 object-cover" />
        <span className="min-w-0 flex-1 space-y-1">
          <span className="flex items-center justify-between gap-2">
            <b className="text-title tabular-nums">{score}%</b>
            <b className={`${s.vote} rounded-full px-3 py-1 text-caption capitalize`}>{s.vote}</b>
          </span>
          <ScoreBar value={score} size="sm" delay={Math.min(index % 20, 6) * 0.05} />
          <span className="block text-caption tabular-nums text-muted">{s.total_votes} {s.total_votes === 1 ? "vote" : "votes"}</span>
        </span>
      </TapLink>
    </li>
  );
}

export default memo(HistoryRow);