export type CompletionDraft = {
  participant_id: string;
  status: "drafting" | "shared" | "final";
  content: string;
};

export type CompletionReaction = {
  participant_id: string;
  draft_participant_id: string;
};

export type CompletionParticipant = {
  participant_id: string;
  status: "active" | "completed" | "left";
};

export function hasSubmittedDraft(participantId: string, drafts: CompletionDraft[]) {
  return drafts.some(
    (draft) =>
      draft.participant_id === participantId &&
      (draft.status === "shared" || draft.status === "final") &&
      draft.content.trim().length > 0
  );
}

export function hasReactedToOtherDraft(participantId: string, reactions: CompletionReaction[]) {
  return reactions.some(
    (reaction) =>
      reaction.participant_id === participantId &&
      reaction.draft_participant_id !== participantId
  );
}

export function isParticipantComplete(
  participantId: string,
  drafts: CompletionDraft[],
  reactions: CompletionReaction[]
) {
  return hasSubmittedDraft(participantId, drafts) && hasReactedToOtherDraft(participantId, reactions);
}

export function isPodComplete(
  participants: CompletionParticipant[],
  drafts: CompletionDraft[],
  reactions: CompletionReaction[]
) {
  const activeParticipants = participants.filter((participant) => participant.status !== "left");
  return (
    activeParticipants.length > 0 &&
    activeParticipants.every((participant) =>
      participant.status === "completed" ||
      isParticipantComplete(participant.participant_id, drafts, reactions)
    )
  );
}
