"use client";
//web\app\Nav.tsx
import { usePathname } from "next/navigation";
import { m } from "framer-motion";
import { LuChevronLeft, LuCirclePlus, LuFlame, LuHistory, LuTrophy } from "react-icons/lu";
import { TapLink } from "@/components/motion/Tap";

const TABS = [
  { href: "/", label: "Vote", Icon: LuFlame },
  { href: "/add", label: "Add", Icon: LuCirclePlus },
  { href: "/rankings", label: "Rankings", Icon: LuTrophy },
  { href: "/history", label: "History", Icon: LuHistory }, // the reel covers the header
];

export default function Nav() {
  const path = usePathname();

  return (
    <>
      <header className="bar !grid grid-cols-[2.75rem_1fr_2.75rem]">
        {path.startsWith("/s/") ? (
          <TapLink href="/" aria-label="Back to voting" className="icon-btn"><LuChevronLeft aria-hidden className="size-6" /></TapLink>
        ) : <span />}
        <TapLink href="/" aria-label="Pass or Smash, home" className="justify-self-center py-2 text-title font-black uppercase">
          <span className="text-pass">Pass</span> <span className="text-caption lowercase text-muted">or</span> <span className="text-accent-ink">Smash</span>
        </TapLink>
      </header>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map(({ href, label, Icon }) => {
            const active = path === href;
            return (
              <li key={href}>
                <TapLink href={href} aria-current={active ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-caption font-semibold ${active ? "text-ink" : "text-muted"}`}>
                  <span className="relative grid h-8 w-14 place-items-center">
                    {active && <m.span layoutId="tab" className="absolute inset-0 rounded-full bg-surface-2" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                    <Icon aria-hidden className="relative size-6" />
                  </span>
                  {label}
                </TapLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}