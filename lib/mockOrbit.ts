"use client";

import { REACTIONS, type ReactionType } from "./constants";
import type { LocalIdentity } from "./identity";

export type MockPod = {
  id: string;
  status: "waiting" | "active" | "completed" | "expired";
  target_audience: string;
  post_goal: string;
  tone: string;
  starts_at: string;
  expires_at: string;
  completed_at: string | null;
};

export type MockParticipant = {
  participant_id: string;
  status: "active" | "completed" | "left";
  completed_at?: string | null;
  participants: {
    display_name: string;
    linkedin_url: string;
    title?: string | null;
  };
};

export type MockDraft = {
  id: string;
  pod_id: string;
  participant_id: string;
  content: string;
  status: "drafting" | "shared" | "final";
  updated_at: string;
};

export type MockReaction = {
  id: string;
  draft_id: string;
  participant_id: string;
  reaction_type: ReactionType;
};

export type MockMessage = {
  id: string;
  participant_id: string;
  body: string;
  created_at: string;
  participants?: {
    display_name: string;
  };
};

export type MockOrbitState = {
  pod: MockPod;
  participants: MockParticipant[];
  drafts: MockDraft[];
  reactions: MockReaction[];
  messages: MockMessage[];
};

const INDEX_KEY = "orbit.mock.currentPodId";
const DEMO_PARTICIPANT_ID = "00000000-0000-4000-8000-000000000001";

function storageKey(podId: string) {
  return `orbit.mock.pod.${podId}`;
}

function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60_000);
}

function demoDraft(podId: string): MockDraft {
  return {
    id: `${podId}-demo-draft`,
    pod_id: podId,
    participant_id: DEMO_PARTICIPANT_ID,
    status: "shared",
    updated_at: new Date().toISOString(),
    content:
      "I used to think a launch post needed a polished story.\n\nThe useful version was simpler: what changed, what I learned, and what I would do differently next time.\n\nFor builders, momentum usually comes from making the lesson visible before it feels complete.\n\nWhat are you learning in public this week?"
  };
}

export function isMockPodId(podId: string) {
  return podId.startsWith("mock-");
}

export function hasSupabaseEnv() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function createMockOrbit(input: {
  identity: LocalIdentity;
  targetAudience: string;
  postGoal: string;
  tone: string;
}) {
  const now = new Date();
  const podId = `mock-${crypto.randomUUID()}`;
  const state: MockOrbitState = {
    pod: {
      id: podId,
      status: "active",
      target_audience: input.targetAudience,
      post_goal: input.postGoal,
      tone: input.tone,
      starts_at: now.toISOString(),
      expires_at: addMinutes(now, 45).toISOString(),
      completed_at: null
    },
    participants: [
      {
        participant_id: input.identity.participantId,
        status: "active",
        participants: {
          display_name: input.identity.displayName,
          linkedin_url: input.identity.linkedinUrl,
          title: input.identity.title || null
        }
      },
      {
        participant_id: DEMO_PARTICIPANT_ID,
        status: "completed",
        participants: {
          display_name: "Demo Collaborator",
          linkedin_url: "https://www.linkedin.com/in/orbit-demo-collaborator",
          title: "Founder"
        }
      }
    ],
    drafts: [
      demoDraft(podId),
      {
        id: `${podId}-${input.identity.participantId}-draft`,
        pod_id: podId,
        participant_id: input.identity.participantId,
        content: "",
        status: "drafting",
        updated_at: now.toISOString()
      }
    ],
    reactions: [
      {
        id: `${podId}-demo-reaction`,
        draft_id: `${podId}-${input.identity.participantId}-draft`,
        participant_id: DEMO_PARTICIPANT_ID,
        reaction_type: REACTIONS[1].type
      }
    ],
    messages: [
      {
        id: `${podId}-message`,
        participant_id: DEMO_PARTICIPANT_ID,
        body: "I shared a rough draft. React when yours has a hook or takeaway ready.",
        created_at: now.toISOString(),
        participants: { display_name: "Demo Collaborator" }
      }
    ]
  };

  saveMockOrbit(state);
  localStorage.setItem(INDEX_KEY, podId);
  return podId;
}

export function loadMockOrbit(podId: string): MockOrbitState | null {
  const raw = localStorage.getItem(storageKey(podId));
  if (!raw) return null;

  try {
    return JSON.parse(raw) as MockOrbitState;
  } catch {
    return null;
  }
}

export function saveMockOrbit(state: MockOrbitState) {
  localStorage.setItem(storageKey(state.pod.id), JSON.stringify(state));
}

function evaluateMockCompletion(state: MockOrbitState, participantId: string) {
  const ownDraft = state.drafts.find((draft) => draft.participant_id === participantId);
  const reactedToOther = state.reactions.some((reaction) => {
    const draft = state.drafts.find((item) => item.id === reaction.draft_id);
    return reaction.participant_id === participantId && draft?.participant_id !== participantId;
  });
  const hasSubmitted = ownDraft && ownDraft.content.trim() && (ownDraft.status === "shared" || ownDraft.status === "final");

  if (hasSubmitted && reactedToOther) {
    state.participants = state.participants.map((participant) =>
      participant.participant_id === participantId
        ? { ...participant, status: "completed", completed_at: new Date().toISOString() }
        : participant
    ) as MockParticipant[];
  }

  if (state.participants.filter((participant) => participant.status !== "left").every((participant) => participant.status === "completed")) {
    state.pod.status = "completed";
    state.pod.completed_at = new Date().toISOString();
  }
}

export function updateMockDraft(podId: string, participantId: string, content: string, status: MockDraft["status"]) {
  const state = loadMockOrbit(podId);
  if (!state) return null;

  state.drafts = state.drafts.map((draft) =>
    draft.participant_id === participantId
      ? { ...draft, content, status, updated_at: new Date().toISOString() }
      : draft
  );
  evaluateMockCompletion(state, participantId);
  saveMockOrbit(state);
  return state;
}

export function addMockReaction(podId: string, draftId: string, participantId: string, reactionType: ReactionType) {
  const state = loadMockOrbit(podId);
  if (!state) return null;

  const draft = state.drafts.find((item) => item.id === draftId);
  if (!draft || draft.participant_id === participantId) return state;

  const exists = state.reactions.some(
    (reaction) =>
      reaction.draft_id === draftId &&
      reaction.participant_id === participantId &&
      reaction.reaction_type === reactionType
  );

  if (!exists) {
    state.reactions.push({
      id: crypto.randomUUID(),
      draft_id: draftId,
      participant_id: participantId,
      reaction_type: reactionType
    });
  }

  evaluateMockCompletion(state, participantId);
  saveMockOrbit(state);
  return state;
}

export function addMockMessage(podId: string, participantId: string, displayName: string, body: string) {
  const state = loadMockOrbit(podId);
  if (!state || !body.trim()) return null;

  state.messages.push({
    id: crypto.randomUUID(),
    participant_id: participantId,
    body: body.trim(),
    created_at: new Date().toISOString(),
    participants: { display_name: displayName }
  });
  saveMockOrbit(state);
  return state;
}

export function expireMockPod(podId: string) {
  const state = loadMockOrbit(podId);
  if (!state) return null;

  if (state.pod.status !== "completed") {
    state.pod.status = "expired";
    state.pod.completed_at = new Date().toISOString();
    saveMockOrbit(state);
  }

  return state;
}
