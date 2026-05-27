"use client";

import type { StreakState } from "@/lib/streaks";
import { Card } from "./Card";

export function StreakCard({ streak }: { streak: StreakState }) {
  return (
    <Card className="p-5">
      <p className="text-sm font-medium text-zinc-500">Activity</p>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div>
          <p className="text-2xl font-semibold">{streak.totalOrbitsCompleted}</p>
          <p className="mt-1 text-xs text-zinc-500">Orbits completed</p>
        </div>
        <div>
          <p className="text-2xl font-semibold">{streak.currentStreak}</p>
          <p className="mt-1 text-xs text-zinc-500">Current streak</p>
        </div>
        <div>
          <p className="text-2xl font-semibold">{streak.longestStreak}</p>
          <p className="mt-1 text-xs text-zinc-500">Longest streak</p>
        </div>
      </div>
    </Card>
  );
}
