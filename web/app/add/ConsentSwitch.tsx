type Props = { checked: boolean; disabled: boolean; onChange: (v: boolean) => void };

export default function ConsentSwitch({ checked, disabled, onChange }: Props) {
  return (
    <label className="card flex cursor-pointer items-center gap-3 p-4 text-label">
      <span className="flex-1">I’m 18+. The photo shows an adult: me, or someone who explicitly agreed. No intimate content.</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={e => onChange(e.target.checked)}
        className="relative h-8 w-[52px] shrink-0 appearance-none rounded-full bg-line transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-7 after:rounded-full after:bg-white after:shadow after:transition-transform checked:bg-accent-ink checked:after:translate-x-5 disabled:opacity-50 motion-reduce:transition-none"
      />
    </label>
  );
}