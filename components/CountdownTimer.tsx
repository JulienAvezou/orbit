"use client";

import { useEffect, useMemo, useState } from "react";

function formatRemaining(ms: number) {
  const safeMs = Math.max(0, ms);
  const minutes = Math.floor(safeMs / 60_000);
  const seconds = Math.floor((safeMs % 60_000) / 1000);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function CountdownTimer({ expiresAt, onExpire }: { expiresAt: string; onExpire?: () => void }) {
  const expires = useMemo(() => new Date(expiresAt).getTime(), [expiresAt]);
  const [remaining, setRemaining] = useState(() => expires - Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      const next = expires - Date.now();
      setRemaining(next);
      if (next <= 0) {
        onExpire?.();
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [expires, onExpire]);

  return <span className="font-mono text-sm tabular-nums">{formatRemaining(remaining)}</span>;
}
