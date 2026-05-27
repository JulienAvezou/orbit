import Link from "next/link";
import { Button } from "@/components/Button";
import { OrbitAnimation } from "@/components/OrbitAnimation";
import { OrbitLogo } from "@/components/OrbitLogo";

export default function LandingPage() {
  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <OrbitLogo />
        <Link href="/onboarding" className="text-sm text-zinc-600 hover:text-zinc-950">
          Start
        </Link>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-10 md:grid-cols-[1fr_380px] md:pb-24 md:pt-20">
        <div>
          <p className="mb-5 inline-flex rounded-full border border-zinc-200 bg-white px-3 py-1 text-sm text-zinc-600">
            Temporary writing pods for focused builders
          </p>
          <h1 className="max-w-3xl text-5xl font-semibold leading-tight tracking-normal text-zinc-950 md:text-7xl">
            Accountability without another community.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
            Orbit creates temporary writing pods where builders draft LinkedIn posts together, exchange light
            feedback, and leave with momentum.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/onboarding">
              <Button className="w-full sm:w-auto">Start a writing Orbit</Button>
            </Link>
            <p className="text-sm text-zinc-500">
              No LinkedIn login. No permanent group. No feed.
            </p>
          </div>
        </div>
        <div className="flex justify-center md:justify-end">
          <OrbitAnimation />
        </div>
      </section>

      <section className="border-t border-zinc-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 md:grid-cols-3">
          {[
            ["Join", "Enter with a display name and LinkedIn profile link. Orbit never accesses your account."],
            ["Draft", "Write alongside a small pod for one focused LinkedIn post."],
            ["Leave", "Finish with your post, lightweight feedback, and optional profile links."]
          ].map(([title, body]) => (
            <div key={title} className="rounded-lg border border-zinc-200 p-5">
              <h2 className="text-sm font-semibold">{title}</h2>
              <p className="mt-3 text-sm leading-6 text-zinc-600">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
