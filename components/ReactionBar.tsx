"use client";

import { REACTIONS, type ReactionType } from "@/lib/constants";

type Reaction = {
  participant_id: string;
  reaction_type: ReactionType;
};

export function ReactionBar({
  reactions,
  disabled,
  currentParticipantId,
  onReact
}: {
  reactions: Reaction[];
  disabled: boolean;
  currentParticipantId: string;
  onReact: (reactionType: ReactionType) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {REACTIONS.map((reaction) => {
        const count = reactions.filter((item) => item.reaction_type === reaction.type).length;
        const reacted = reactions.some(
          (item) => item.reaction_type === reaction.type && item.participant_id === currentParticipantId
        );

        return (
          <button
            key={reaction.type}
            type="button"
            disabled={disabled || reacted}
            onClick={() => onReact(reaction.type)}
            title={reaction.label}
            className={`min-h-9 rounded-full border px-3 text-xs transition ${
              reacted
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-zinc-900"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <span aria-hidden="true">{reaction.icon}</span> {reaction.label}
            {count > 0 ? <span className="ml-1 text-zinc-500">{count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
