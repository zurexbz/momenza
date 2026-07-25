# Momenza

**SNAP IT. PLAY IT. KEEP IT.** Momenza is a standard Next.js App Router application for Vercel with two privacy modes:

- **Solo Mode:** your photos stay on this device. Capture, gesture tracking, puzzles, editing, IndexedDB saves, and exports run in the browser.
- **Momenza Together:** accepted photos are temporarily uploaded to private Supabase Storage and shared only with authenticated participants in the room. Rooms, media, and remix data expire after 24 hours.

## Product highlights

- Fixed responsive neo-brutalist header and accessible mobile navigation
- Shared MediaPipe hand-readiness pipeline for Vibe Check and Momenza Cam
- Portrait Strip (3 photos), Portrait Grid Strip (6 photos), and Square Grid (4 photos)
- Solvable 2×2, 3×3, and 4×4 sliding puzzles; new sessions default to 2×2
- Six-photo drag, touch, and keyboard reordering through capture, editor, preview, and export
- Non-destructive Vibe Lab filters, decorations, drawings, local saves, and high-resolution Canvas exports
- Supabase anonymous auth, Realtime room refreshes, private storage, RLS, rate-limited room RPCs, turn ownership, server-timed leaderboards, and isolated remixes

## Requirements

- Node.js 22.13 or newer
- A Supabase project for Momenza Together
- A Vercel project for production hosting
- A Cloudflare Turnstile widget for production abuse protection

Solo Mode works without Supabase.

## Local development

```bash
npm install
copy .env.example .env.local
npm run dev
```

Fill `.env.local` with development project values. Never add a real service-role key to a `NEXT_PUBLIC_` variable or commit `.env.local`.

## Supabase setup

1. Create a Supabase project.
2. In **Authentication → Providers → Anonymous Sign-Ins**, enable anonymous users.
3. In **Authentication → Attack Protection → CAPTCHA**, configure the same Turnstile site and secret keys used by the app.
4. Apply `supabase/migrations/202607250001_momenza_together.sql` with the Supabase CLI:

   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push
   ```

   The migration creates the tables, indexes, constraints, private `room-photos` and `remix-exports` buckets, Row Level Security policies, authoritative room RPCs, Realtime publication entries, rate limits, and hourly expired-room cleanup.

5. Deploy the cleanup function and set its server-only secret:

   ```bash
   supabase functions deploy cleanup-expired --no-verify-jwt
   supabase secrets set CLEANUP_SECRET=YOUR_RANDOM_SECRET
   ```

   In **Integrations → Cron → Jobs**, create an hourly HTTP job that sends `POST` to `https://YOUR_PROJECT_REF.supabase.co/functions/v1/cleanup-expired` with an `x-momenza-cleanup-secret` header containing that same secret. The function removes stale anonymous Auth users after database and storage cleanup. The SQL migration also schedules database/storage cleanup when `pg_cron` is available.
6. Copy the project URL and publishable key from **Project Settings → API**. The service-role key belongs only in server/Edge Function configuration.

## Environment variables

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
CLEANUP_SECRET=
```

`SUPABASE_SERVICE_ROLE_KEY` and `TURNSTILE_SECRET_KEY` are server-only Vercel secrets. `CLEANUP_SECRET` belongs in Supabase Edge Function secrets, not browser code. Turnstile tokens are single-use, so the Together entry screen obtains independent managed-challenge tokens for anonymous authentication and for the create/join action.

## Vercel deployment

1. Import this repository into Vercel as a Next.js project.
2. In **Project Settings → Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, and `TURNSTILE_SECRET_KEY` for Production and Preview as appropriate. Do not add `CLEANUP_SECRET` to Vercel unless a separate server integration needs it.
3. Set `NEXT_PUBLIC_SITE_URL` to the canonical production URL.
4. Deploy. Vercel uses the standard `next build` output; no Vinext, Cloudflare Worker, or Sites packaging runtime remains.
5. Add the Vercel domain to the Supabase Auth allowed redirect/site URL list and to the Turnstile widget hostname list.

The retired Sites project identifier is retained only as inert historical reference in `docs/legacy-sites-hosting.json`.

## Verification

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration
npm run test:e2e
npm run build
```

The two-context multiplayer E2E is opt-in because it writes to a Supabase test project. Set `MOMENZA_MULTIPLAYER_E2E=1` plus the public Supabase variables before running it. Never point that test at production.
