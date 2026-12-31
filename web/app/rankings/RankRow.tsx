//web\app\rankings\RankRow.tsx
import { memo } from "react";
import { LuShare, LuStar } from "react-icons/lu";
import ScoreBar from "@/components/ScoreBar";
import { Tap, TapLink } from "@/components/motion/Tap";
import { meter, type Subject } from "@/lib/api";

const compact = new Intl.NumberFormat("en", { notation: "compact" });
const medal = ["bg-ink text-bg", "bg-surface-2 text-ink", "bg-surface-2 text-ink"];

type Props = { s: Subject; rank: number; onShare: (id: string, rank: number) => void };

function RankRow({ s, rank, onShare }: Props) {
  const rated = s.rating_avg !== undefined;
  const count = rated ? s.rating_count ?? 0 : s.total_votes;
  const unit = rated ? "rating" : "vote";

  return (
    <li className="card flex items-center gap-3 p-3">
      <b className={`grid size-7 shrink-0 place-items-center rounded-full text-label tabular-nums ${medal[rank - 1] ?? "text-muted"}`}>{rank}</b>
      <TapLink href={`/s/${s.id}${rated ? "?mode=rate" : ""}`} prefetch={false} className="flex min-w-0 flex-1 items-center gap-3">
        <img
          src={`${s.image_url}?tr=w-168,h-168`}
          alt={`Rank ${rank} photo`}
          width={56}
          height={56}
          loading={rank <= 6 ? "eager" : "lazy"}
          decoding="async"
          className="size-14 shrink-0 rounded-xl bg-surface-2 object-cover"
        />
        <span className="min-w-0 flex-1 space-y-1">
          <span className="flex items-baseline justify-between gap-2">
            {rated ? (
              <b className="flex items-center gap-1 text-title tabular-nums">
                <LuStar aria-hidden className="size-4" />
                {s.rating_avg!.toFixed(1)}
                <span className="text-caption text-muted">/10</span>
              </b>
            ) : (
              <b className="text-title tabular-nums">{meter(s)}%</b>
            )}
            <span className="text-caption tabular-nums text-muted">
              {compact.format(count)} {count === 1 ? unit : `${unit}s`}
            </span>
          </span>
          <ScoreBar value={rated ? s.rating_avg! * 10 : meter(s)} size="sm" delay={Math.min(rank - 1, 6) * 0.05} />
        </span>
      </TapLink>
      <Tap className="icon-btn" aria-label={`Share rank ${rank}`} onClick={() => onShare(s.id, rank)}>
        <LuShare aria-hidden className="size-5" />
      </Tap>
    </li>
  );
}

export default memo(RankRow);