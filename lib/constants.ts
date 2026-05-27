export const POD_DURATION_MINUTES = 45;
export const MAX_PARTICIPANTS = 8;

export const CONTENT_TYPES = ["LinkedIn post"] as const;

export const TARGET_AUDIENCES = [
  "Software engineers",
  "Founders",
  "Indie hackers",
  "AI builders",
  "Hiring managers",
  "Toronto builders"
] as const;

export const POST_GOALS = [
  "Share a lesson",
  "Announce a project",
  "Reflect on an event",
  "Build in public",
  "Share a technical insight",
  "Ask for feedback"
] as const;

export const TONES = ["Thoughtful", "Practical", "Bold", "Personal", "Educational"] as const;

export const REACTIONS = [
  { type: "strong_hook", label: "Strong hook", icon: "🔥" },
  { type: "clear_insight", label: "Clear insight", icon: "💡" },
  { type: "good_takeaway", label: "Good takeaway", icon: "🎯" },
  { type: "tighten_this", label: "Tighten this", icon: "✂️" },
  { type: "relatable", label: "Relatable", icon: "🤝" }
] as const;

export type ReactionType = (typeof REACTIONS)[number]["type"];
