import Link from "next/link";

export function OrbitLogo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold tracking-normal">
      <span className="relative flex h-6 w-6 items-center justify-center rounded-full border border-zinc-900">
        <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
        <span className="absolute -right-1 top-1 h-1.5 w-1.5 rounded-full bg-zinc-900" />
      </span>
      Orbit
    </Link>
  );
}
