# CineVault

A personal movie and TV memory journal. Next.js (App Router), TypeScript, Tailwind CSS v3, Framer Motion, Swiper, Supabase, and the TMDB API.

## Requirements

- Node.js 18.18 or newer (20+ recommended)
- A free TMDB account and API key: https://www.themoviedb.org/settings/api
- A free Supabase project: https://supabase.com

## Setup

1. Install dependencies

   ```bash
   npm install
   ```

2. Create `.env.local` from the example and fill in your keys

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Where to find it |
   | --- | --- |
   | `NEXT_PUBLIC_TMDB_API_KEY` | TMDB, Settings, API (v3 key or v4 read access token) |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase, Project Settings, API, Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase, Project Settings, API, anon or publishable key |

3. Create the database table and storage bucket

   Open Supabase, go to SQL Editor, New query, paste the whole of `supabase/schema.sql`, and run it.
   This creates the `media_entries` table, its access policies, and the public `memory-photos` bucket.

4. Start the dev server

   ```bash
   npm run dev
   ```

   Open http://localhost:3000

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check without emitting files |

## Install on your phone (PWA)

The service worker only registers in a production build, and phones need HTTPS.

1. Deploy to Vercel (or run a tunnel such as ngrok against `npm start`).
2. Android Chrome: menu, Install app.
3. iPhone Safari: Share, Add to Home Screen.

## Security note

The Supabase policies in `supabase/schema.sql` allow anyone who has the anon key to read, write, and delete.
That is fine for local use. Before publishing the app, add Supabase Auth, a `user_id` column, and `auth.uid()` policies.
