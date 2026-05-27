"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { OrbitLogo } from "@/components/OrbitLogo";
import { StreakCard } from "@/components/StreakCard";
import { loadIdentity, type LocalIdentity } from "@/lib/identity";
import { hasSupabaseEnv, isMockPodId, loadMockOrbit } from "@/lib/mockOrbit";
import { emptyStreak, loadStreakState, markOrbitCompletedOnce, type StreakState } from "@/lib/streaks";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

type Pod = {
  id: string;
  status: "waiting" | "active" | "completed" | "expired";
  starts_at: string;
  expires_at: string;
  completed_at: string | null;
};

type Participant = {
  participant_id: string;
  status: "active" | "completed" | "left";
  participants?: {
    display_name: string;
    linkedin_url: string;
    title?: string | null;
  } | null;
};

type Draft = {
  id: string;
  participant_id: string;
  content: string;
  status: "drafting" | "shared" | "final";
};

type Reaction = {
  id: string;
  draft_id: string;
};

function firstRelated<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] || null;
  return value || null;
}

function durationMinutes(pod: Pod | null) {
  if (!pod) return 0;
  const end = pod.completed_at || pod.expires_at;
  return Math.max(1, Math.round((new Date(end).getTime() - new Date(pod.starts_at).getTime()) / 60_000));
}

export function CompletionView({ podId }: { podId: string }) {
  const [identity, setIdentity] = useState<LocalIdentity | null>(null);
  const [pod, setPod] = useState<Pod | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [streak, setStreak] = useState<StreakState>(emptyStreak);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const supabase = useMemo(() => createBrowserSupabaseClient(), []);
  const mockMode = isMockPodId(podId) || !hasSupabaseEnv();

  const loadState = useCallback(async () => {
    if (mockMode) {
      const state = loadMockOrbit(podId);
      if (!state) {
        setError("This demo Orbit could not be found. Start a new one from onboarding.");
        return;
      }

      setPod(state.pod);
      setParticipants(state.participants);
      setDrafts(state.drafts);
      setReactions(state.reactions);
      return;
    }

    if (!supabase) {
      setError("Supabase is not configured. Add the required environment variables and restart the app.");
      return;
    }

    const [podResult, participantsResult, draftsResult] = await Promise.all([
      supabase.from("pods").select("*").eq("id", podId).single(),
      supabase
        .from("pod_participants")
        .select("participant_id, status, participants(display_name, linkedin_url, title)")
        .eq("pod_id", podId)
        .neq("status", "left"),
      supabase.from("drafts").select("*").eq("pod_id", podId)
    ]);

    if (podResult.error || participantsResult.error || draftsResult.error) {
      setError(podResult.error?.message || participantsResult.error?.message || draftsResult.error?.message || "Unable to load this Orbit.");
      return;
    }

    const draftRows = (draftsResult.data || []) as Draft[];
    const draftIds = draftRows.map((draft) => draft.id);
    const reactionResult = draftIds.length
      ? await supabase.from("reactions").select("id, draft_id").in("draft_id", draftIds)
      : { data: [], error: null };

    if (reactionResult.error) {
      setError(reactionResult.error.message);
      return;
    }

    setPod(podResult.data as Pod);
    setParticipants(
      ((participantsResult.data || []) as unknown as Array<Participant & { participants?: unknown }>).map((item) => ({
        ...item,
        participants: firstRelated(item.participants as Participant["participants"] | Participant["participants"][])
      }))
    );
    setDrafts(draftRows);
    setReactions((reactionResult.data || []) as Reaction[]);
  }, [mockMode, podId, supabase]);

  useEffect(() => {
    const localIdentity = loadIdentity();
    setIdentity(localIdentity);
    setStreak(loadStreakState());
    void loadState();
  }, [loadState]);

  const userParticipant = participants.find((participant) => participant.participant_id === identity?.participantId);
  const userDraft =
    drafts.find((draft) => draft.participant_id === identity?.participantId && draft.status === "final") ||
    drafts.find((draft) => draft.participant_id === identity?.participantId && draft.status === "shared") ||
    drafts.find((draft) => draft.participant_id === identity?.participantId);

  useEffect(() => {
    if (pod && userParticipant?.status === "completed") {
      setStreak(markOrbitCompletedOnce(podId, new Date(pod.completed_at || new Date())));
    }
  }, [pod, podId, userParticipant?.status]);

  async function handleCopy() {
    await navigator.clipboard.writeText(userDraft?.content || "");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-12">
        <OrbitLogo />
        <Card className="mt-12 p-6">
          <h1 className="text-2xl font-semibold">Completion unavailable</h1>
          <p className="mt-3 text-zinc-600">{error}</p>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-6">
        <OrbitLogo />
        <Link href="/onboarding" className="text-sm text-zinc-600 hover:text-zinc-950">
          Join another Orbit
        </Link>
      </header>

      <section className="mx-auto max-w-5xl px-5 pb-16 pt-6">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[var(--accent)]">Orbit completed</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-normal">
            You showed up, shipped a draft, and helped someone else improve theirs.
          </h1>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_340px]">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">Final post</h2>
              <Button type="button" variant="secondary" onClick={handleCopy} disabled={!userDraft?.content}>
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <div className="mt-4 min-h-64 whitespace-pre-wrap rounded-md bg-zinc-50 p-4 text-sm leading-6 text-zinc-800">
              {userDraft?.content?.trim() || "No final draft was saved in this Orbit."}
            </div>
          </Card>

          <div className="space-y-5">
            <Card className="p-5">
              <h2 className="text-sm font-semibold">Pod stats</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-500">Participants</dt>
                  <dd>{participants.length}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-500">Drafts completed</dt>
                  <dd>{drafts.filter((draft) => draft.status === "shared" || draft.status === "final").length}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-500">Reactions given</dt>
                  <dd>{reactions.length}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-500">Duration</dt>
                  <dd>{durationMinutes(pod)} min</dd>
                </div>
              </dl>
            </Card>

            <StreakCard streak={streak} />
          </div>
        </div>

        <Card className="mt-5 p-5">
          <h2 className="text-sm font-semibold">Pod LinkedIn links</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {participants.map((participant) => (
              <a
                key={participant.participant_id}
                href={participant.participants?.linkedin_url || "#"}
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-zinc-200 p-3 text-sm hover:border-zinc-400"
              >
                <span className="block font-medium">{participant.participants?.display_name || "Orbit member"}</span>
                {participant.participants?.title ? (
                  <span className="mt-1 block text-xs text-zinc-500">{participant.participants.title}</span>
                ) : null}
              </a>
            ))}
          </div>
        </Card>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/onboarding">
            <Button>Join another Orbit</Button>
          </Link>
          <Link href="/">
            <Button variant="secondary">Start a new Orbit tomorrow</Button>
          </Link>
        </div>
      </section>
    </main>
  );
}
