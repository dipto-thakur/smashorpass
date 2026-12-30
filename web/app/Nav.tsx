"use client";
import { usePathname } from "next/navigation";
import { LuCirclePlus, LuFlame, LuHistory, LuTrophy } from "react-icons/lu";
import { TapLink } from "@/components/motion/Tap";

const TABS = [
  { href: "/", label: "Vote", Icon: LuFlame },
  { href: "/add", label: "Add", Icon: LuCirclePlus },
  { href: "/rankings", label: "Rankings", Icon: LuTrophy },
];

export default function Nav() {
  const path = usePathname();
  const current = (href: string) => (path === href ? "page" : undefined);

  return (
    <>
      <header className="bar">
        <TapLink href="/" className="mr-auto py-2 text-title font-black">Pass or Smash ?</TapLink>
        <TapLink href="/history" aria-current={current("/history")} className="navlink gap-2">
          <LuHistory aria-hidden className="size-5" /> History
        </TapLink>
      </header>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-[var(--bar)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl [@media(prefers-reduced-transparency:reduce)]:bg-bg">
        <ul className="mx-auto grid max-w-md grid-cols-3">
          {TABS.map(({ href, label, Icon }) => (
            <li key={href}>
              <TapLink href={href} aria-current={current(href)} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-caption font-semibold ${path === href ? "text-accent-ink" : "text-muted"}`}>
                <Icon aria-hidden className="size-6" />
                {label}
              </TapLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}