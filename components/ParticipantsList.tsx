import { Card } from "./Card";

export type ParticipantListItem = {
  participant_id: string;
  status: "active" | "completed" | "left";
  participants?: {
    display_name: string;
    linkedin_url?: string | null;
    title?: string | null;
  } | null;
};

export function ParticipantsList({ participants }: { participants: ParticipantListItem[] }) {
  return (
    <Card className="p-4">
      <h2 className="text-sm font-semibold">Pod members</h2>
      <div className="mt-3 space-y-2">
        {participants.map((participant) => (
          <div key={participant.participant_id} className="flex items-center justify-between gap-3 text-sm">
            <div>
              <p>{participant.participants?.display_name || "Orbit member"}</p>
              {participant.participants?.title ? (
                <p className="text-xs text-zinc-500">{participant.participants.title}</p>
              ) : null}
            </div>
            <span
              className={`rounded-full px-2 py-1 text-xs ${
                participant.status === "completed"
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "bg-zinc-100 text-zinc-500"
              }`}
            >
              {participant.status}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
