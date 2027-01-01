//web\app\history\HistoryRow.tsx
import { memo } from "react";
import { LuStar } from "react-icons/lu";
import ScoreBar from "@/components/ScoreBar";
import { TapLink } from "@/components/motion/Tap";
import { meter } from "@/lib/api";
import type { Item } from "./useHistory";

function HistoryRow({ s, index }: { s: Item; index: number }) {
  const rated = s.rating !== undefined;
  const avg = s.rating_avg ?? 0;
  const count = rated ? s.rating_count ?? 0 : s.total_votes;
  const unit = rated ? "rating" : "vote";

  return (
    <li className="[content-visibility:auto] [contain-intrinsic-size:auto_6rem]">
      <TapLink href={`/s/${s.id}${rated ? "?mode=rate" : ""}`} prefetch={false} className="card flex items-center gap-3 p-3">
        <img src={`${s.image_url}?tr=w-128,h-128`} alt="" width={64} height={64} loading={index < 5 ? "eager" : "lazy"} decoding="async" className="size-16 shrink-0 rounded-xl bg-surface-2 object-cover" />
        <span className="min-w-0 flex-1 space-y-1">
          <span className="flex items-center justify-between gap-2">
            <b className="text-title tabular-nums">{rated ? `${avg.toFixed(1)} avg` : `${meter(s)}%`}</b>
            {rated ? (
              <b className="flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-caption text-bg">
                <LuStar aria-hidden className="size-3" /> You: {s.rating}
              </b>
            ) : (
              <b className={`${s.vote} rounded-full px-3 py-1 text-caption capitalize`}>{s.vote}</b>
            )}
          </span>
          <ScoreBar value={rated ? avg * 10 : meter(s)} size="sm" delay={Math.min(index % 20, 6) * 0.05} />
          <span className="block text-caption tabular-nums text-muted">{count} {count === 1 ? unit : `${unit}s`}</span>
        </span>
      </TapLink>
    </li>
  );
}

export default memo(HistoryRow);