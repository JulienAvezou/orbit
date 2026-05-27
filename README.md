# Orbit

Orbit is a lightweight MVP for temporary accountability pods. The first use case is writing a LinkedIn post with a small group, exchanging light feedback, and leaving when the pod completes.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase Postgres + Realtime
- LocalStorage identity and streaks for the MVP

## Environment Variables

Copy `.env.example` to `.env.local` and fill in Supabase values when you want realtime mode:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

`SUPABASE_SERVICE_ROLE_KEY` is used only by server actions. Never expose it in client code or Vercel public environment variables.

## Supabase Setup

1. Create a Supabase project.
2. Open the SQL editor.
3. Run `supabase/migrations/001_initial_schema.sql`.
4. Confirm Realtime is enabled for `pods`, `pod_participants`, `drafts`, `messages`, and `reactions`.
5. Copy the project URL, anon key, and service role key into `.env.local`.

The migration enables RLS with permissive MVP policies because this version intentionally avoids full authentication. Production should replace these policies with authenticated participant-scoped access.

## Local Dev

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

If Supabase environment variables are not set, Orbit automatically runs in local demo mode. Demo mode stores a mock pod in `localStorage`, seeds one sample participant, and lets you complete the flow without a database.

Useful checks:

```bash
pnpm typecheck
pnpm test
pnpm build
```

## Demo With Multiple Users

### No Supabase Demo

1. Leave Supabase env vars unset.
2. Start the app with `pnpm dev`.
3. Open `http://localhost:3000/onboarding`.
4. Enter a display name and a LinkedIn profile URL such as `https://www.linkedin.com/in/demo-user`.
5. Join the Orbit, write a draft, share it, and react to the seeded participant's draft.
6. Orbit will complete and show the local completion summary.

This mode is for demos only. It is local to the browser and does not provide true realtime sync across devices.

### Supabase Realtime Demo

1. Open the app in two browser windows, or one normal window and one private window.
2. Use different display names and LinkedIn profile URLs.
3. Choose the same post goal to be matched into the same active Orbit.
4. Share a draft from each window.
5. React to the other participant's draft.
6. The pod completes when all active members have shared or finalized a draft and reacted to at least one other draft.

## MVP Limitations

- No LinkedIn OAuth.
- No scraping, imported contacts, or LinkedIn permissions.
- No AI generation.
- No permanent community, social graph, DMs, notifications, payments, or admin dashboard.
- Identity and streaks are local to the browser.
- RLS is permissive for demo speed; harden before production use.
- Matching is intentionally simple: same post goal, active or waiting pod, under 8 active participants, not expired.
