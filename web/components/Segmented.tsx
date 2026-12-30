import { Tap } from "@/components/motion/Tap";

type Props = { label: string; items: readonly (readonly [string, string])[]; value: string; onChange: (v: string) => void };

export default function Segmented({ label, items, value, onChange }: Props) {
  return (
    <div role="group" aria-label={label} className="segmented">
      {items.map(([v, text]) => (
        <Tap key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{text}</Tap>
      ))}
    </div>
  );
}