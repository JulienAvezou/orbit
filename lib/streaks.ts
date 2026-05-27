export type StreakState = {
  totalOrbitsCompleted: number;
  lastCompletedDate: string | null;
  currentStreak: number;
  longestStreak: number;
};

export const emptyStreak: StreakState = {
  totalOrbitsCompleted: 0,
  lastCompletedDate: null,
  currentStreak: 0,
  longestStreak: 0
};

const STORAGE_KEY = "orbit.streaks";

function toDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function daysBetween(previousDateKey: string, nextDateKey: string) {
  const previous = new Date(`${previousDateKey}T00:00:00.000Z`);
  const next = new Date(`${nextDateKey}T00:00:00.000Z`);
  return Math.round((next.getTime() - previous.getTime()) / 86_400_000);
}

export function calculateNextStreak(state: StreakState, completedAt: Date): StreakState {
  const dateKey = toDateKey(completedAt);

  if (state.lastCompletedDate === dateKey) {
    return state;
  }

  const nextCurrent =
    state.lastCompletedDate && daysBetween(state.lastCompletedDate, dateKey) === 1
      ? state.currentStreak + 1
      : 1;

  return {
    totalOrbitsCompleted: state.totalOrbitsCompleted + 1,
    lastCompletedDate: dateKey,
    currentStreak: nextCurrent,
    longestStreak: Math.max(state.longestStreak, nextCurrent)
  };
}

export function loadStreakState(): StreakState {
  if (typeof window === "undefined") return emptyStreak;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStreak;
    return { ...emptyStreak, ...JSON.parse(raw) };
  } catch {
    return emptyStreak;
  }
}

export function saveStreakState(state: StreakState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function markOrbitCompletedOnce(podId: string, completedAt = new Date()) {
  const completionKey = `orbit.completed.${podId}`;
  if (localStorage.getItem(completionKey)) {
    return loadStreakState();
  }

  const next = calculateNextStreak(loadStreakState(), completedAt);
  saveStreakState(next);
  localStorage.setItem(completionKey, completedAt.toISOString());
  return next;
}
