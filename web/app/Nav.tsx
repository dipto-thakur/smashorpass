"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Nav() {
  const path = usePathname();
  const item = (href: string, label: string) => (
    <Link href={href} className="navlink" aria-current={path === href ? "page" : undefined}>{label}</Link>
  );
  return (
    <nav className="bar">
      <Link href="/" className="mr-auto py-2 font-black tracking-tight">Smash / Pass</Link>
      {item("/rankings", "Rankings")}
      {item("/add", "Add photo")}
    </nav>
  );
}