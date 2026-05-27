"use client";

import { addReaction } from "@/lib/actions";
import type { ReactionType } from "@/lib/constants";
import { Card } from "./Card";
import { ReactionBar } from "./ReactionBar";

type DraftCardProps = {
  draft: {
    id: string;
    participant_id: string;
    content: string;
    status: "drafting" | "shared" | "final";
  };
  author?: {
    display_name: string;
    linkedin_url: string;
    title?: string | null;
  };
  reactions: {
    participant_id: string;
    reaction_type: ReactionType;
  }[];
  currentParticipantId: string;
  onChanged: () => void;
  onReact?: (draftId: string, reactionType: ReactionType) => Promise<{ ok: true } | { ok: false; error: string }>;
};

export function DraftCard({ draft, author, reactions, currentParticipantId, onChanged, onReact }: DraftCardProps) {
  const isOwnDraft = draft.participant_id === currentParticipantId;
  const isVisible = draft.status === "shared" || draft.status === "final";

  if (!isVisible && !isOwnDraft) {
    return null;
  }

  async function handleReact(reactionType: ReactionType) {
    const result = onReact
      ? await onReact(draft.id, reactionType)
      : await addReaction({
          draftId: draft.id,
          participantId: currentParticipantId,
          reactionType
        });
    if (result.ok) onChanged();
  }

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">{author?.display_name || "Orbit member"}</p>
          {author?.title ? <p className="text-xs text-zinc-500">{author.title}</p> : null}
        </div>
        {author?.linkedin_url ? (
          <a
            href={author.linkedin_url}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700 hover:border-zinc-400"
          >
            LinkedIn
          </a>
        ) : null}
      </div>
      <div className="mt-4 whitespace-pre-wrap rounded-md bg-zinc-50 p-3 text-sm leading-6 text-zinc-800">
        {draft.content.trim() || "Draft saved privately."}
      </div>
      {isVisible ? (
        <div className="mt-4">
          <ReactionBar
            reactions={reactions}
            disabled={isOwnDraft}
            currentParticipantId={currentParticipantId}
            onReact={handleReact}
          />
        </div>
      ) : (
        <p className="mt-3 text-xs text-zinc-500">Only you can see this until you share it.</p>
      )}
    </Card>
  );
}
