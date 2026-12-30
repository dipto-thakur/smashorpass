import { memo } from "react";
import { LuShare } from "react-icons/lu";
import ScoreBar from "@/components/ScoreBar";
import { Tap, TapLink } from "@/components/motion/Tap";
import { meter, type Subject } from "@/lib/api";

const compact = new Intl.NumberFormat("en", { notation: "compact" });

type Props = { s: Subject; rank: number; onShare: (id: string, rank: number) => void };

function RankRow({ s, rank, onShare }: Props) {
  const score = meter(s);
  return (
    <li className="card flex items-center gap-3 p-3">
      <b className={`w-7 shrink-0 text-center tabular-nums ${rank <= 3 ? "text-title text-ink" : "text-label text-muted"}`}>{rank}</b>
      <TapLink href={`/s/${s.id}`} prefetch={false} className="flex min-w-0 flex-1 items-center gap-3">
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
            <b className="text-title tabular-nums">{score}%</b>
            <span className="text-caption tabular-nums text-muted">
              {compact.format(s.total_votes)} {s.total_votes === 1 ? "vote" : "votes"}
            </span>
          </span>
          <ScoreBar value={score} size="sm" delay={Math.min(rank - 1, 6) * 0.05} />
        </span>
      </TapLink>
      <Tap className="icon-btn" aria-label={`Share rank ${rank}`} onClick={() => onShare(s.id, rank)}>
        <LuShare aria-hidden className="size-5" />
      </Tap>
    </li>
  );
}

export default memo(RankRow);