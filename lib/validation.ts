import { z } from "zod";
import { POST_GOALS, REACTIONS, TARGET_AUDIENCES, TONES } from "./constants";

export const linkedinUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid LinkedIn profile URL.")
  .refine((value) => {
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase().replace(/^www\./, "");
      return host === "linkedin.com" && /^\/in\/[A-Za-z0-9_-]+\/?$/.test(url.pathname);
    } catch {
      return false;
    }
  }, "Use a public LinkedIn profile URL like https://www.linkedin.com/in/name.");

export const identitySchema = z.object({
  participantId: z.string().uuid(),
  displayName: z.string().trim().min(2).max(60),
  linkedinUrl: linkedinUrlSchema,
  title: z.string().trim().max(80).optional().or(z.literal("")),
  currentGoal: z.string().trim().max(140).optional().or(z.literal(""))
});

export const onboardingSchema = identitySchema.extend({
  contentType: z.literal("LinkedIn post"),
  targetAudience: z.enum(TARGET_AUDIENCES),
  postGoal: z.enum(POST_GOALS),
  tone: z.enum(TONES)
});

export const draftMutationSchema = z.object({
  podId: z.string().uuid(),
  participantId: z.string().uuid(),
  content: z.string().max(3000),
  status: z.enum(["drafting", "shared", "final"])
});

export const messageSchema = z.object({
  podId: z.string().uuid(),
  participantId: z.string().uuid(),
  body: z.string().trim().min(1).max(500)
});

export const reactionSchema = z.object({
  draftId: z.string().uuid(),
  participantId: z.string().uuid(),
  reactionType: z.enum(REACTIONS.map((reaction) => reaction.type) as [string, ...string[]])
});
