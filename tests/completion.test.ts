import { describe, expect, it } from "vitest";
import { isParticipantComplete, isPodComplete } from "@/lib/completion";

const drafts = [
  { participant_id: "a", status: "shared" as const, content: "Post A" },
  { participant_id: "b", status: "final" as const, content: "Post B" }
];

const reactions = [
  { participant_id: "a", draft_participant_id: "b" },
  { participant_id: "b", draft_participant_id: "a" }
];

describe("completion rules", () => {
  it("requires a shared or final draft and a reaction to someone else", () => {
    expect(isParticipantComplete("a", drafts, reactions)).toBe(true);
    expect(isParticipantComplete("a", [{ participant_id: "a", status: "drafting", content: "Post A" }], reactions)).toBe(false);
    expect(isParticipantComplete("a", drafts, [{ participant_id: "a", draft_participant_id: "a" }])).toBe(false);
  });

  it("completes a pod when every active member is complete", () => {
    expect(
      isPodComplete(
        [
          { participant_id: "a", status: "active" },
          { participant_id: "b", status: "active" }
        ],
        drafts,
        reactions
      )
    ).toBe(true);
  });

  it("does not require participants who left", () => {
    expect(
      isPodComplete(
        [
          { participant_id: "a", status: "active" },
          { participant_id: "c", status: "left" }
        ],
        drafts,
        reactions
      )
    ).toBe(true);
  });
});
