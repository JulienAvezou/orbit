import { describe, expect, it } from "vitest";
import { calculateNextStreak, emptyStreak } from "@/lib/streaks";

describe("calculateNextStreak", () => {
  it("starts a streak on first completion", () => {
    expect(calculateNextStreak(emptyStreak, new Date("2026-05-27T12:00:00Z"))).toEqual({
      totalOrbitsCompleted: 1,
      lastCompletedDate: "2026-05-27",
      currentStreak: 1,
      longestStreak: 1
    });
  });

  it("does not increment twice on the same day", () => {
    const state = calculateNextStreak(emptyStreak, new Date("2026-05-27T12:00:00Z"));
    expect(calculateNextStreak(state, new Date("2026-05-27T20:00:00Z"))).toEqual(state);
  });

  it("increments on consecutive calendar days", () => {
    const state = calculateNextStreak(emptyStreak, new Date("2026-05-27T12:00:00Z"));
    expect(calculateNextStreak(state, new Date("2026-05-28T12:00:00Z")).currentStreak).toBe(2);
  });

  it("resets after a missed day", () => {
    const state = calculateNextStreak(
      {
        totalOrbitsCompleted: 3,
        lastCompletedDate: "2026-05-24",
        currentStreak: 3,
        longestStreak: 3
      },
      new Date("2026-05-27T12:00:00Z")
    );

    expect(state.currentStreak).toBe(1);
    expect(state.longestStreak).toBe(3);
  });
});
