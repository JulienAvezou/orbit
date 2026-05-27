"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChatFeed, type ChatMessage } from "@/components/ChatFeed";
import { CountdownTimer } from "@/components/CountdownTimer";
import { DraftCard } from "@/components/DraftCard";
import { DraftEditor } from "@/components/DraftEditor";
import { OrbitAnimation } from "@/components/OrbitAnimation";
import { OrbitLogo } from "@/components/OrbitLogo";
import { ParticipantsList, type ParticipantListItem } from "@/components/ParticipantsList";
import { expirePod } from "@/lib/actions";
import type { ReactionType } from "@/lib/constants";
import { loadIdentity, type LocalIdentity } from "@/lib/identity";
import {
  addMockMessage,
  addMockReaction,
  expireMockPod,
  hasSupabaseEnv,
  isMockPodId,
  loadMockOrbit,
  updateMockDraft
} from "@/lib/mockOrbit";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

type Pod = {
  id: string;
  status: "waiting" | "active" | "completed" | "expired";
  target_audience: string;
  post_goal: string;
  tone: string;
  starts_at: string;
  expires_at: string;
  completed_at?: string | null;
};

type Draft = {
  id: string;
  pod_id: string;
  participant_id: string;
  content: string;
  status: "drafting" | "shared" | "final";
  updated_at: string;
};

type Reaction = {
  id: string;
  draft_id: string;
  participant_id: string;
  reaction_type: ReactionType;
};

function firstRelated<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] || null;
  return value || null;
}

export function PodRoom({ podId }: { podId: string }) {
  const router = useRouter();
  const [identity, setIdentity] = useState<LocalIdentity | null>(null);
  const [pod, setPod] = useState<Pod | null>(null);
  const [participants, setParticipants] = useState<ParticipantListItem[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const supabase = useMemo(() => createBrowserSupabaseClient(), []);
  const mockMode = isMockPodId(podId) || !hasSupabaseEnv();

  const loadState = useCallback(async () => {
    if (mockMode) {
      const state = loadMockOrbit(podId);
      if (!state) {
        setError("This demo Orbit could not be found. Start a new one from onboarding.");
        setLoading(false);
        return;
      }

      setPod(state.pod);
      setParticipants(state.participants);
      setDrafts(state.drafts);
      setReactions(state.reactions);
      setMessages(state.messages);
      setLoading(false);
      return;
    }

    if (!supabase) {
      setError("Supabase is not configured. Add the required environment variables and restart the app.");
      setLoading(false);
      return;
    }

    const [podResult, participantsResult, draftsResult, messagesResult] = await Promise.all([
      supabase.from("pods").select("*").eq("id", podId).single(),
      supabase
        .from("pod_participants")
        .select("participant_id, status, participants(display_name, title, linkedin_url)")
        .eq("pod_id", podId)
        .neq("status", "left"),
      supabase.from("drafts").select("*").eq("pod_id", podId).order("updated_at", { ascending: false }),
      supabase
        .from("messages")
        .select("id, participant_id, body, created_at, participants(display_name)")
        .eq("pod_id", podId)
        .order("created_at", { ascending: true })
        .limit(80)
    ]);

    if (podResult.error) {
      setError(podResult.error.message);
      setLoading(false);
      return;
    }

    const draftRows = (draftsResult.data || []) as Draft[];
    const draftIds = draftRows.map((draft) => draft.id);
    const reactionsResult = draftIds.length
      ? await supabase.from("reactions").select("*").in("draft_id", draftIds)
      : { data: [], error: null };

    if (participantsResult.error || draftsResult.error || messagesResult.error || reactionsResult.error) {
      setError(
        participantsResult.error?.message ||
          draftsResult.error?.message ||
          messagesResult.error?.message ||
          reactionsResult.error?.message ||
          "Unable to load this Orbit."
      );
      setLoading(false);
      return;
    }

    setPod(podResult.data as Pod);
    setParticipants(
      ((participantsResult.data || []) as unknown as Array<ParticipantListItem & { participants?: unknown }>).map((item) => ({
        ...item,
        participants: firstRelated(item.participants as ParticipantListItem["participants"] | ParticipantListItem["participants"][])
      }))
    );
    setDrafts(draftRows);
    setReactions((reactionsResult.data || []) as Reaction[]);
    setMessages(
      ((messagesResult.data || []) as unknown as Array<ChatMessage & { participants?: unknown }>).map((item) => ({
        ...item,
        participants: firstRelated(item.participants as ChatMessage["participants"] | ChatMessage["participants"][])
      }))
    );
    setLoading(false);
  }, [mockMode, podId, supabase]);

  useEffect(() => {
    const localIdentity = loadIdentity();
    setIdentity(localIdentity);
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  useEffect(() => {
    if (!supabase || mockMode) return;

    const channel = supabase
      .channel(`orbit-pod-${podId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "pods", filter: `id=eq.${podId}` }, loadState)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pod_participants", filter: `pod_id=eq.${podId}` },
        loadState
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "drafts", filter: `pod_id=eq.${podId}` }, loadState)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `pod_id=eq.${podId}` }, loadState)
      .on("postgres_changes", { event: "*", schema: "public", table: "reactions" }, loadState)
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadState, mockMode, podId, supabase]);

  useEffect(() => {
    if (pod?.status === "completed" || pod?.status === "expired") {
      router.push(`/complete/${podId}`);
    }
  }, [pod?.status, podId, router]);

  const userDraft = drafts.find((draft) => draft.participant_id === identity?.participantId);
  const completedCount = participants.filter((participant) => participant.status === "completed").length;
  const visibleDrafts = drafts.filter(
    (draft) => draft.status === "shared" || draft.status === "final" || draft.participant_id === identity?.participantId
  );

  async function handleExpire() {
    if (mockMode) {
      expireMockPod(podId);
      router.push(`/complete/${podId}`);
      return;
    }

    const result = await expirePod(podId);
    if (result.ok) {
      router.push(`/complete/${podId}`);
    }
  }

  async function handleMockDraftChange(content: string, status: "drafting" | "shared" | "final") {
    if (!identity) return { ok: false as const, error: "Missing demo identity." };
    if ((status === "shared" || status === "final") && !content.trim()) {
      return { ok: false as const, error: "Write something before sharing your draft." };
    }

    updateMockDraft(podId, identity.participantId, content, status);
    await loadState();
    return { ok: true as const };
  }

  async function handleMockReaction(draftId: string, reactionType: ReactionType) {
    if (!identity) return { ok: false as const, error: "Missing demo identity." };
    addMockReaction(podId, draftId, identity.participantId, reactionType);
    await loadState();
    return { ok: true as const };
  }

  async function handleMockSend(body: string) {
    if (!identity) return { ok: false as const, error: "Missing demo identity." };
    addMockMessage(podId, identity.participantId, identity.displayName, body);
    await loadState();
    return { ok: true as const };
  }

  if (!identity) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-12">
        <OrbitLogo />
        <div className="mt-12 rounded-lg border border-zinc-200 bg-white p-6">
          <h1 className="text-2xl font-semibold">Enter through onboarding</h1>
          <p className="mt-3 text-zinc-600">Orbit uses a local lightweight identity for this MVP.</p>
          <a href="/onboarding" className="mt-5 inline-flex rounded-md bg-black px-4 py-2 text-sm font-medium text-white">
            Start a writing Orbit
          </a>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <OrbitAnimation compact />
          <p className="mt-5 text-sm text-zinc-500">Your Orbit is forming. You can start drafting while others join.</p>
        </div>
      </main>
    );
  }

  if (error || !pod) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-12">
        <OrbitLogo />
        <div className="mt-12 rounded-lg border border-zinc-200 bg-white p-6">
          <h1 className="text-2xl font-semibold">Orbit unavailable</h1>
          <p className="mt-3 text-zinc-600">{error || "This pod could not be loaded."}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-[rgba(251,251,250,0.92)] backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <OrbitLogo />
          <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-600">
            <span className="rounded-full border border-zinc-200 bg-white px-3 py-1">{pod.post_goal}</span>
            <span>
              <CountdownTimer expiresAt={pod.expires_at} onExpire={handleExpire} />
            </span>
            <span>
              {participants.length}/{8} members
            </span>
            <span>
              {completedCount}/{participants.length} complete
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-5 px-5 py-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section className="space-y-5">
          <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
            <span className="font-medium text-zinc-950">Orbit brief:</span> write for {pod.target_audience.toLowerCase()} in a{" "}
            {pod.tone.toLowerCase()} tone. Share a draft, react to someone else, then leave with momentum.
          </div>
          <DraftEditor
            key={userDraft?.id || identity.participantId}
            podId={podId}
            participantId={identity.participantId}
            initialContent={userDraft?.content || ""}
            onChanged={loadState}
            onDraftChange={mockMode ? handleMockDraftChange : undefined}
          />
          <ChatFeed
            podId={podId}
            participantId={identity.participantId}
            messages={messages}
            onChanged={loadState}
            onSend={mockMode ? handleMockSend : undefined}
          />
        </section>

        <aside className="space-y-5">
          <ParticipantsList participants={participants} />
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Shared drafts</h2>
            {visibleDrafts.length === 0 ? (
              <div className="rounded-lg border border-zinc-200 bg-white p-5 text-sm text-zinc-500">
                No shared drafts yet. Start rough, then share when there is enough for light feedback.
              </div>
            ) : (
              visibleDrafts.map((draft) => {
                const participant = participants.find((item) => item.participant_id === draft.participant_id);
                return (
                  <DraftCard
                    key={draft.id}
                    draft={draft}
                    author={
                      participant?.participants
                        ? {
                            display_name: participant.participants.display_name,
                            linkedin_url: participant.participants.linkedin_url || "",
                            title: participant.participants.title
                          }
                        : undefined
                    }
                    reactions={reactions.filter((reaction) => reaction.draft_id === draft.id)}
                    currentParticipantId={identity.participantId}
                    onChanged={loadState}
                    onReact={mockMode ? handleMockReaction : undefined}
                  />
                );
              })
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
