"use client";

import { useMemo, useState } from "react";
import { sendMessage } from "@/lib/actions";
import { Button } from "./Button";
import { Card } from "./Card";

export type ChatMessage = {
  id: string;
  participant_id: string;
  body: string;
  created_at: string;
  participants?: {
    display_name: string;
  } | null;
};

export function ChatFeed({
  podId,
  participantId,
  messages,
  onChanged,
  onSend
}: {
  podId: string;
  participantId: string;
  messages: ChatMessage[];
  onChanged: () => void;
  onSend?: (body: string) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const [body, setBody] = useState("");
  const [lastSentAt, setLastSentAt] = useState(0);
  const [error, setError] = useState("");

  const sortedMessages = useMemo(
    () => [...messages].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
    [messages]
  );

  async function handleSend() {
    setError("");
    if (Date.now() - lastSentAt < 2500) {
      setError("Give the chat a moment before sending another note.");
      return;
    }

    const result = onSend ? await onSend(body) : await sendMessage({ podId, participantId, body });
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setBody("");
    setLastSentAt(Date.now());
    onChanged();
  }

  return (
    <Card className="flex min-h-72 flex-col p-4">
      <h2 className="text-sm font-semibold">Light chat</h2>
      <div className="mt-3 flex-1 space-y-3 overflow-y-auto rounded-md bg-zinc-50 p-3">
        {sortedMessages.length === 0 ? (
          <p className="text-sm text-zinc-500">Share context, ask for quick feedback, or keep drafting quietly.</p>
        ) : (
          sortedMessages.map((message) => (
            <div key={message.id} className="text-sm">
              <p className="font-medium">{message.participants?.display_name || "Orbit member"}</p>
              <p className="whitespace-pre-wrap text-zinc-700">{message.body}</p>
            </div>
          ))
        )}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className="min-h-11 flex-1 rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none focus:border-zinc-900"
          placeholder="Send a focused note"
          maxLength={500}
        />
        <Button type="button" variant="secondary" onClick={handleSend} disabled={!body.trim()}>
          Send
        </Button>
      </div>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </Card>
  );
}
