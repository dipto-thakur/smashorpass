//web\app\rankings\RankRow.tsx
import { memo } from "react";
import { LuShare, LuStar } from "react-icons/lu";
import ScoreBar from "@/components/ScoreBar";
import { Tap, TapLink } from "@/components/motion/Tap";
import { meter, type Subject } from "@/lib/api";

const compact = new Intl.NumberFormat("en", { notation: "compact" });
const MEDAL = ["bg-[#f5c518]", "bg-[#cfd3d9]", "bg-[#dd9a62]"]; // gold, silver, bronze

type Props = { s: Subject; rank: number; onShare: (id: string, rank: number) => void };

function RankRow({ s, rank, onShare }: Props) {
  const rated = s.rating_avg !== undefined;
  const score = rated ? s.rating_avg! * 10 : meter(s);
  const count = rated ? s.rating_count ?? 0 : s.total_votes;
  const unit = rated ? "rating" : "vote";

  return (
    <li className="card flex items-center gap-2 p-2">
      <TapLink href={`/s/${s.id}${rated ? "?mode=rate" : ""}`} prefetch={false} className="flex min-w-0 flex-1 items-center gap-3">
        <span className="relative shrink-0">
          <img src={`${s.image_url}?tr=w-192,h-256`} alt="" width={64} height={85} loading={rank <= 6 ? "eager" : "lazy"} decoding="async" className="h-[5.25rem] w-16 rounded-xl bg-surface-2 object-cover" />
          <b className={`absolute left-1 top-1 grid h-6 min-w-6 place-items-center rounded-full px-1 text-caption tabular-nums ${MEDAL[rank - 1] ? `${MEDAL[rank - 1]} text-black` : "bg-black/70 text-white"}`}>
            <span className="sr-only">Rank </span>{rank}
          </b>
        </span>
        <span className="min-w-0 flex-1 space-y-1.5">
          <span className="flex items-center gap-1 text-display tabular-nums">
            {rated && <LuStar aria-hidden className="size-5" />}
            {rated ? s.rating_avg!.toFixed(1) : `${score}%`}
            <span className="self-end pb-1 text-caption font-normal text-muted">{rated ? "/10" : "smash"}</span>
          </span>
          <ScoreBar value={score} size="sm" delay={Math.min(rank - 1, 6) * 0.05} />
          <span className="block text-caption tabular-nums text-muted">{compact.format(count)} {count === 1 ? unit : `${unit}s`}</span>
        </span>
      </TapLink>
      <Tap className="grid size-11 shrink-0 place-items-center rounded-full text-muted active:bg-surface-2" aria-label={`Share rank ${rank}`} onClick={() => onShare(s.id, rank)}>
        <LuShare aria-hidden className="size-5" />
      </Tap>
    </li>
  );
}

export default memo(RankRow);