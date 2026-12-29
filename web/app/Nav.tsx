// web/app/Nav.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LuCirclePlus, LuFlame, LuTrophy } from "react-icons/lu";

const TABS = [
  { href: "/", label: "Vote", Icon: LuFlame },
  { href: "/add", label: "Add", Icon: LuCirclePlus },
  { href: "/rankings", label: "Rankings", Icon: LuTrophy },
];

export default function Nav() {
  const path = usePathname();

  return (
    <>
      <header className="bar">
        <Link href="/" className="py-2 text-title font-black">Pass or Smash ?</Link>
      </header>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-[var(--bar)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl [@media(prefers-reduced-transparency:reduce)]:bg-bg"
      >
        <ul className="mx-auto grid max-w-md grid-cols-3">
          {TABS.map(({ href, label, Icon }) => {
            const active = path === href;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 text-caption font-semibold transition-transform active:scale-95 motion-reduce:transition-none ${active ? "text-accent-ink" : "text-muted"}`}
                >
                  <Icon aria-hidden className="size-6" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}