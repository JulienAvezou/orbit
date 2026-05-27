"use client";

import { identitySchema } from "./validation";

export type LocalIdentity = {
  participantId: string;
  displayName: string;
  linkedinUrl: string;
  title?: string;
  currentGoal?: string;
};

const STORAGE_KEY = "orbit.identity";

export function createParticipantId() {
  return crypto.randomUUID();
}

export function loadIdentity(): LocalIdentity | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = identitySchema.parse(JSON.parse(raw));
    return {
      participantId: parsed.participantId,
      displayName: parsed.displayName,
      linkedinUrl: parsed.linkedinUrl,
      title: parsed.title || undefined,
      currentGoal: parsed.currentGoal || undefined
    };
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function saveIdentity(identity: LocalIdentity) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
}
