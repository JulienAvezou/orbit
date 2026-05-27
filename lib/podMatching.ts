export type MatchablePod = {
  id: string;
  post_goal: string;
  status: "waiting" | "active" | "completed" | "expired";
  max_participants: number;
  active_count: number;
  expires_at: string;
};

export function isPodEligibleForMatch(pod: MatchablePod, postGoal: string, now = new Date()) {
  return (
    pod.post_goal === postGoal &&
    (pod.status === "waiting" || pod.status === "active") &&
    new Date(pod.expires_at).getTime() > now.getTime() &&
    pod.active_count < pod.max_participants
  );
}
