"use client";

import { useState } from "react";
import { updateDraft } from "@/lib/actions";
import { Button } from "./Button";
import { Card } from "./Card";
import { Textarea } from "./Textarea";

export function DraftEditor({
  podId,
  participantId,
  initialContent,
  onChanged,
  onDraftChange
}: {
  podId: string;
  participantId: string;
  initialContent: string;
  onChanged: () => void;
  onDraftChange?: (
    content: string,
    status: "drafting" | "shared" | "final"
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const [content, setContent] = useState(initialContent);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function mutate(status: "drafting" | "shared" | "final") {
    setPending(true);
    setError("");
    const result = onDraftChange
      ? await onDraftChange(content, status)
      : await updateDraft({ podId, participantId, content, status });
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    onChanged();
  }

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="flex-1">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-lg font-semibold">Your LinkedIn draft</h1>
            <span className="text-xs text-zinc-500">{content.length}/3000</span>
          </div>
          <Textarea
            className="mt-4 min-h-[360px]"
            value={content}
            maxLength={3000}
            onChange={(event) => setContent(event.target.value)}
            placeholder={"Write the post you want to leave with.\n\nStart rough. Share when there is enough for someone to react to."}
          />
          {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => mutate("drafting")} disabled={pending}>
              Save draft
            </Button>
            <Button type="button" onClick={() => mutate("shared")} disabled={pending || !content.trim()}>
              Share draft
            </Button>
            <Button type="button" variant="secondary" onClick={() => mutate("final")} disabled={pending || !content.trim()}>
              Mark final
            </Button>
          </div>
        </div>
        <aside className="w-full rounded-md border border-zinc-200 bg-zinc-50 p-4 lg:w-64">
          <h2 className="text-sm font-semibold">Scaffold</h2>
          <ol className="mt-3 space-y-3 text-sm text-zinc-600">
            <li>
              <span className="font-medium text-zinc-900">Hook</span>
              <br />
              What tension or change opens the post?
            </li>
            <li>
              <span className="font-medium text-zinc-900">Insight/story</span>
              <br />
              What happened, and what did you notice?
            </li>
            <li>
              <span className="font-medium text-zinc-900">Takeaway</span>
              <br />
              What can another builder use?
            </li>
            <li>
              <span className="font-medium text-zinc-900">Question or CTA</span>
              <br />
              Invite a small response.
            </li>
          </ol>
        </aside>
      </div>
    </Card>
  );
}
