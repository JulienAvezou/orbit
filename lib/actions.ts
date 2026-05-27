"use server";

import { revalidatePath } from "next/cache";
import { MAX_PARTICIPANTS, POD_DURATION_MINUTES } from "./constants";
import { isPodComplete } from "./completion";
import { isPodEligibleForMatch, type MatchablePod } from "./podMatching";
import { createServerSupabaseClient } from "./supabase/server";
import { draftMutationSchema, identitySchema, messageSchema, onboardingSchema, reactionSchema } from "./validation";

type ActionResult<T = unknown> = { ok: true; data: T } | { ok: false; error: string };

function normalizeError(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

async function getActiveCount(supabase: ReturnType<typeof createServerSupabaseClient>, podId: string) {
  const { count, error } = await supabase
    .from("pod_participants")
    .select("id", { count: "exact", head: true })
    .eq("pod_id", podId)
    .eq("status", "active");

  if (error) throw error;
  return count || 0;
}

export async function joinOrCreatePod(input: unknown): Promise<ActionResult<{ podId: string }>> {
  try {
    const parsed = onboardingSchema.parse(input);
    const supabase = createServerSupabaseClient();

    const { error: participantError } = await supabase.from("participants").upsert(
      {
        id: parsed.participantId,
        display_name: parsed.displayName,
        linkedin_url: parsed.linkedinUrl,
        title: parsed.title || null
      },
      { onConflict: "id" }
    );
    if (participantError) throw participantError;

    const now = new Date();
    const { data: pods, error: podsError } = await supabase
      .from("pods")
      .select("id, post_goal, status, max_participants, expires_at")
      .eq("content_type", "linkedin_post")
      .eq("post_goal", parsed.postGoal)
      .in("status", ["waiting", "active"])
      .gt("expires_at", now.toISOString())
      .order("created_at", { ascending: true })
      .limit(12);
    if (podsError) throw podsError;

    let podId: string | null = null;

    for (const pod of pods || []) {
      const activeCount = await getActiveCount(supabase, pod.id);
      const candidate: MatchablePod = { ...pod, active_count: activeCount };
      if (isPodEligibleForMatch(candidate, parsed.postGoal, now)) {
        podId = pod.id;
        break;
      }
    }

    if (!podId) {
      const expiresAt = new Date(now.getTime() + POD_DURATION_MINUTES * 60_000).toISOString();
      const { data: createdPod, error: createError } = await supabase
        .from("pods")
        .insert({
          content_type: "linkedin_post",
          target_audience: parsed.targetAudience,
          post_goal: parsed.postGoal,
          tone: parsed.tone,
          status: "waiting",
          max_participants: MAX_PARTICIPANTS,
          starts_at: now.toISOString(),
          expires_at: expiresAt
        })
        .select("id")
        .single();
      if (createError) throw createError;
      podId = createdPod.id;
    }

    if (!podId) {
      return { ok: false, error: "Unable to create an Orbit. Try again." };
    }

    const selectedPodId = podId;
    const activeCount = await getActiveCount(supabase, selectedPodId);
    if (activeCount >= MAX_PARTICIPANTS) {
      return { ok: false, error: "That Orbit is full. Try joining again." };
    }

    const { error: joinError } = await supabase.from("pod_participants").upsert(
      {
        pod_id: selectedPodId,
        participant_id: parsed.participantId,
        status: "active"
      },
      { onConflict: "pod_id,participant_id" }
    );
    if (joinError) throw joinError;

    const { error: draftError } = await supabase.from("drafts").upsert(
      {
        pod_id: selectedPodId,
        participant_id: parsed.participantId,
        content: "",
        status: "drafting",
        updated_at: new Date().toISOString()
      },
      { onConflict: "pod_id,participant_id" }
    );
    if (draftError) throw draftError;

    const nextCount = await getActiveCount(supabase, selectedPodId);
    if (nextCount >= 2) {
      await supabase.from("pods").update({ status: "active" }).eq("id", selectedPodId).eq("status", "waiting");
    }

    revalidatePath(`/pod/${selectedPodId}`);
    return { ok: true, data: { podId: selectedPodId } };
  } catch (error) {
    return { ok: false, error: normalizeError(error) };
  }
}

export async function updateDraft(input: unknown): Promise<ActionResult<null>> {
  try {
    const parsed = draftMutationSchema.parse(input);
    if ((parsed.status === "shared" || parsed.status === "final") && parsed.content.trim().length === 0) {
      return { ok: false, error: "Write something before sharing your draft." };
    }

    const supabase = createServerSupabaseClient();
    const { data: pod, error: podError } = await supabase
      .from("pods")
      .select("status, expires_at")
      .eq("id", parsed.podId)
      .single();
    if (podError) throw podError;
    if (pod.status === "completed" || pod.status === "expired" || new Date(pod.expires_at) <= new Date()) {
      return { ok: false, error: "This Orbit has already ended." };
    }

    const { error } = await supabase.from("drafts").upsert(
      {
        pod_id: parsed.podId,
        participant_id: parsed.participantId,
        content: parsed.content,
        status: parsed.status,
        updated_at: new Date().toISOString()
      },
      { onConflict: "pod_id,participant_id" }
    );
    if (error) throw error;

    await evaluatePodCompletion(parsed.podId);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: normalizeError(error) };
  }
}

export async function sendMessage(input: unknown): Promise<ActionResult<null>> {
  try {
    const parsed = messageSchema.parse(input);
    const supabase = createServerSupabaseClient();
    const { data: pod, error: podError } = await supabase
      .from("pods")
      .select("status, expires_at")
      .eq("id", parsed.podId)
      .single();
    if (podError) throw podError;
    if (pod.status === "completed" || pod.status === "expired" || new Date(pod.expires_at) <= new Date()) {
      return { ok: false, error: "This Orbit has already ended." };
    }

    const { error } = await supabase.from("messages").insert({
      pod_id: parsed.podId,
      participant_id: parsed.participantId,
      body: parsed.body
    });
    if (error) throw error;
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: normalizeError(error) };
  }
}

export async function addReaction(input: unknown): Promise<ActionResult<null>> {
  try {
    const parsed = reactionSchema.parse(input);
    const supabase = createServerSupabaseClient();

    const { data: draft, error: draftError } = await supabase
      .from("drafts")
      .select("id, pod_id, participant_id")
      .eq("id", parsed.draftId)
      .single();
    if (draftError) throw draftError;
    if (draft.participant_id === parsed.participantId) {
      return { ok: false, error: "You cannot react to your own draft." };
    }

    const { data: pod, error: podError } = await supabase
      .from("pods")
      .select("status, expires_at")
      .eq("id", draft.pod_id)
      .single();
    if (podError) throw podError;
    if (pod.status === "completed" || pod.status === "expired" || new Date(pod.expires_at) <= new Date()) {
      return { ok: false, error: "This Orbit has already ended." };
    }

    const { error } = await supabase.from("reactions").upsert(
      {
        draft_id: parsed.draftId,
        participant_id: parsed.participantId,
        reaction_type: parsed.reactionType
      },
      { onConflict: "draft_id,participant_id,reaction_type" }
    );
    if (error) throw error;

    await evaluatePodCompletion(draft.pod_id);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: normalizeError(error) };
  }
}

export async function expirePod(podId: string): Promise<ActionResult<null>> {
  try {
    const supabase = createServerSupabaseClient();
    const { data: pod, error } = await supabase.from("pods").select("expires_at, status").eq("id", podId).single();
    if (error) throw error;

    if (pod.status !== "completed" && new Date(pod.expires_at) <= new Date()) {
      await supabase
        .from("pods")
        .update({ status: "expired", completed_at: new Date().toISOString() })
        .eq("id", podId);
    }

    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: normalizeError(error) };
  }
}

export async function evaluatePodCompletion(podId: string): Promise<ActionResult<null>> {
  try {
    const supabase = createServerSupabaseClient();

    const { data: pod, error: podError } = await supabase.from("pods").select("status, expires_at").eq("id", podId).single();
    if (podError) throw podError;
    if (pod.status === "completed" || pod.status === "expired") return { ok: true, data: null };
    if (new Date(pod.expires_at) <= new Date()) return expirePod(podId);

    const { data: participants, error: participantsError } = await supabase
      .from("pod_participants")
      .select("participant_id, status")
      .eq("pod_id", podId);
    if (participantsError) throw participantsError;

    const { data: drafts, error: draftsError } = await supabase
      .from("drafts")
      .select("id, participant_id, status, content")
      .eq("pod_id", podId);
    if (draftsError) throw draftsError;

    const draftIds = (drafts || []).map((draft) => draft.id);
    const { data: reactions, error: reactionsError } = draftIds.length
      ? await supabase.from("reactions").select("participant_id, draft_id").in("draft_id", draftIds)
      : { data: [], error: null };
    if (reactionsError) throw reactionsError;

    const draftAuthorById = new Map((drafts || []).map((draft) => [draft.id, draft.participant_id]));
    const completionReactions = (reactions || []).map((reaction) => ({
      participant_id: reaction.participant_id,
      draft_participant_id: draftAuthorById.get(reaction.draft_id) || ""
    }));

    const completeParticipantIds = new Set<string>();
    for (const participant of participants || []) {
      if (
        participant.status === "active" &&
        isPodComplete([participant], drafts || [], completionReactions)
      ) {
        completeParticipantIds.add(participant.participant_id);
      }
    }

    for (const participantId of completeParticipantIds) {
      await supabase
        .from("pod_participants")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("pod_id", podId)
        .eq("participant_id", participantId)
        .eq("status", "active");
    }

    const updatedParticipants = (participants || []).map((participant) =>
      completeParticipantIds.has(participant.participant_id)
        ? { ...participant, status: "completed" as const }
        : participant
    );

    if (isPodComplete(updatedParticipants, drafts || [], completionReactions)) {
      await supabase
        .from("pods")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", podId);
    }

    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: normalizeError(error) };
  }
}

export async function updateParticipant(input: unknown): Promise<ActionResult<null>> {
  try {
    const parsed = identitySchema.parse(input);
    const supabase = createServerSupabaseClient();
    const { error } = await supabase.from("participants").upsert(
      {
        id: parsed.participantId,
        display_name: parsed.displayName,
        linkedin_url: parsed.linkedinUrl,
        title: parsed.title || null
      },
      { onConflict: "id" }
    );
    if (error) throw error;
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: normalizeError(error) };
  }
}
