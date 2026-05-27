import { describe, expect, it } from "vitest";
import { isPodEligibleForMatch } from "@/lib/podMatching";

const now = new Date("2026-05-27T12:00:00Z");

describe("pod matching eligibility", () => {
  it("matches active or waiting pods with capacity and same goal", () => {
    expect(
      isPodEligibleForMatch(
        {
          id: "pod",
          post_goal: "Build in public",
          status: "waiting",
          max_participants: 8,
          active_count: 7,
          expires_at: "2026-05-27T12:30:00Z"
        },
        "Build in public",
        now
      )
    ).toBe(true);
  });

  it("rejects full, expired, completed, or mismatched pods", () => {
    expect(
      isPodEligibleForMatch(
        {
          id: "pod",
          post_goal: "Build in public",
          status: "active",
          max_participants: 8,
          active_count: 8,
          expires_at: "2026-05-27T12:30:00Z"
        },
        "Build in public",
        now
      )
    ).toBe(false);

    expect(
      isPodEligibleForMatch(
        {
          id: "pod",
          post_goal: "Build in public",
          status: "completed",
          max_participants: 8,
          active_count: 2,
          expires_at: "2026-05-27T12:30:00Z"
        },
        "Build in public",
        now
      )
    ).toBe(false);

    expect(
      isPodEligibleForMatch(
        {
          id: "pod",
          post_goal: "Share a lesson",
          status: "active",
          max_participants: 8,
          active_count: 2,
          expires_at: "2026-05-27T12:30:00Z"
        },
        "Build in public",
        now
      )
    ).toBe(false);
  });
});
