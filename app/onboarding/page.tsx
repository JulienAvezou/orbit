"use client";

import { FormEvent, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { OrbitLogo } from "@/components/OrbitLogo";
import { joinOrCreatePod } from "@/lib/actions";
import { POST_GOALS, TARGET_AUDIENCES, TONES } from "@/lib/constants";
import { createParticipantId, loadIdentity, saveIdentity } from "@/lib/identity";
import { createMockOrbit, hasSupabaseEnv } from "@/lib/mockOrbit";
import { onboardingSchema } from "@/lib/validation";

type FormState = {
  participantId: string;
  displayName: string;
  linkedinUrl: string;
  title: string;
  currentGoal: string;
  contentType: "LinkedIn post";
  targetAudience: (typeof TARGET_AUDIENCES)[number];
  postGoal: (typeof POST_GOALS)[number];
  tone: (typeof TONES)[number];
};

export default function OnboardingPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [form, setForm] = useState<FormState>({
    participantId: "",
    displayName: "",
    linkedinUrl: "",
    title: "",
    currentGoal: "",
    contentType: "LinkedIn post",
    targetAudience: TARGET_AUDIENCES[0],
    postGoal: POST_GOALS[0],
    tone: TONES[0]
  });

  useEffect(() => {
    const identity = loadIdentity();
    setForm((current) => ({
      ...current,
      participantId: identity?.participantId || createParticipantId(),
      displayName: identity?.displayName || "",
      linkedinUrl: identity?.linkedinUrl || "",
      title: identity?.title || "",
      currentGoal: identity?.currentGoal || ""
    }));
  }, []);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const parsed = onboardingSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Check the form and try again.");
      return;
    }

    saveIdentity({
      participantId: parsed.data.participantId,
      displayName: parsed.data.displayName,
      linkedinUrl: parsed.data.linkedinUrl,
      title: parsed.data.title || undefined,
      currentGoal: parsed.data.currentGoal || undefined
    });

    if (!hasSupabaseEnv()) {
      const podId = createMockOrbit({
        identity: {
          participantId: parsed.data.participantId,
          displayName: parsed.data.displayName,
          linkedinUrl: parsed.data.linkedinUrl,
          title: parsed.data.title || undefined,
          currentGoal: parsed.data.currentGoal || undefined
        },
        targetAudience: parsed.data.targetAudience,
        postGoal: parsed.data.postGoal,
        tone: parsed.data.tone
      });
      router.push(`/pod/${podId}`);
      return;
    }

    startTransition(async () => {
      const result = await joinOrCreatePod(parsed.data);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.push(`/pod/${result.data.podId}`);
    });
  }

  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-6">
        <OrbitLogo />
      </header>

      <section className="mx-auto max-w-5xl px-5 pb-16 pt-6">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-semibold tracking-normal">Start a writing Orbit</h1>
          <p className="mt-3 text-zinc-600">
            Orbit does not access your LinkedIn account. We only use the profile link you provide.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <Card className="p-5">
            <h2 className="text-sm font-semibold">Identity</h2>
            <div className="mt-5 space-y-4">
              <label className="block text-sm">
                <span className="font-medium">Display name</span>
                <input
                  value={form.displayName}
                  onChange={(event) => update("displayName", event.target.value)}
                  className="mt-2 min-h-11 w-full rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900"
                  required
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium">LinkedIn profile URL</span>
                <input
                  value={form.linkedinUrl}
                  onChange={(event) => update("linkedinUrl", event.target.value)}
                  className="mt-2 min-h-11 w-full rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900"
                  placeholder="https://www.linkedin.com/in/name"
                  required
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium">Role or title</span>
                <input
                  value={form.title}
                  onChange={(event) => update("title", event.target.value)}
                  className="mt-2 min-h-11 w-full rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900"
                  placeholder="Founder, engineer, designer"
                />
              </label>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold">Post setup</h2>
            <div className="mt-5 space-y-4">
              <Select
                label="Target audience"
                value={form.targetAudience}
                options={TARGET_AUDIENCES}
                onChange={(value) => update("targetAudience", value)}
              />
              <Select
                label="Post goal"
                value={form.postGoal}
                options={POST_GOALS}
                onChange={(value) => update("postGoal", value)}
              />
              <Select label="Tone" value={form.tone} options={TONES} onChange={(value) => update("tone", value)} />
              <label className="block text-sm">
                <span className="font-medium">Current goal</span>
                <input
                  value={form.currentGoal}
                  onChange={(event) => update("currentGoal", event.target.value)}
                  className="mt-2 min-h-11 w-full rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900"
                  placeholder="Optional context for yourself"
                />
              </label>
            </div>
          </Card>

          <div className="lg:col-span-2">
            {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
            <Button type="submit" disabled={isPending || !form.participantId}>
              {isPending ? "Finding an Orbit..." : "Join or create Orbit"}
            </Button>
          </div>
        </form>
      </section>
    </main>
  );
}

function Select<T extends string>({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="mt-2 min-h-11 w-full rounded-md border border-zinc-300 bg-white px-3 outline-none focus:border-zinc-900"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
