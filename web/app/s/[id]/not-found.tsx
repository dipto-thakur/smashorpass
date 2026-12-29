// web/app/s/[id]/not-found.tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid justify-items-center gap-3 py-20 text-center">
      <h1>Photo unavailable</h1>
      <p className="text-label text-muted">It may have been removed.</p>
      <Link href="/" className="btn smash">See other photos</Link>
    </div>
  );
}