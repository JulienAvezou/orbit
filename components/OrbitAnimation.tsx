export function OrbitAnimation({ compact = false }: { compact?: boolean }) {
  const size = compact ? "h-36 w-36" : "h-72 w-72";

  return (
    <div className={`relative ${size}`} aria-label="Small dots orbiting a writing goal">
      <div className="absolute inset-5 rounded-full border border-zinc-200" />
      <div className="absolute inset-12 rounded-full border border-zinc-200" />
      <div className="absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-300 bg-white text-sm font-medium text-zinc-800 shadow-sm">
        Goal
      </div>
      <div className="orbit-dot absolute inset-5">
        <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 rounded-full bg-zinc-900" />
      </div>
      <div className="orbit-dot absolute inset-8">
        <span className="absolute bottom-2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[var(--accent)]" />
      </div>
      <div className="orbit-dot absolute inset-12">
        <span className="absolute right-0 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-zinc-500" />
      </div>
      <div className="orbit-dot absolute inset-16">
        <span className="absolute left-0 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-zinc-400" />
      </div>
    </div>
  );
}
