# CineVault

A personal movie and TV memory journal. Next.js (App Router), TypeScript, Tailwind CSS v3, Framer Motion, Swiper, Supabase (Auth, Postgres, Storage), and the TMDB API.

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

3. Run the SQL files in Supabase, SQL Editor, in this order

   1. `supabase/schema.sql` creates the `media_entries` table and the `memory-photos` bucket.
   2. `supabase/migration-auth.sql` adds `user_id`, turns on per-user Row Level Security, and locks photo uploads and deletes to each user's own folder.

4. Configure Supabase Auth, Authentication, URL Configuration

   - Site URL: `http://localhost:3000` (use your real domain in production)
   - Redirect URLs: add `http://localhost:3000/**` and your production URL with `/**`
   - For quick local testing you can turn off Authentication, Providers, Email, Confirm email.

5. Start the dev server

   ```bash
   npm run dev
   ```

   Open http://localhost:3000, create an account, and sign in.

## Existing data from before auth

Rows created before `migration-auth.sql` have no owner and stay hidden.
Create your account first, edit the email in `supabase/claim-existing-rows.sql`, and run it to claim them.
Old photos keep working because the bucket is public, but they sit outside your user folder, so the app cannot delete them.

## How access control works

- `middleware.ts` redirects every route except `/login` and `/auth/callback` to `/login` when there is no session.
  PWA files (`manifest.json`, `sw.js`, `offline.html`, `/icons`) stay public so the app remains installable.
- `media_entries` rows are only visible to and editable by their owner (`auth.uid() = user_id`).
- Photos upload to `memory-photos/{user_id}/...`. Anyone with a photo URL can view it (public read), but only the owner can list, replace, or delete it.

## Adding titles

The Navbar has two buttons, each with its own dialog:

- **Add Memory** is for things you have watched. It needs a watched date and also takes a star rating, personal notes, and memory photos.
  If the title is on your Watchlist, saving moves that entry to Watched instead of adding a copy.
- **Plan to Watch** is for things you want to watch later. It takes an optional note, and warns you if the title is already in Watched or on your Watchlist.

Both search TMDB and check your vault for duplicates. Entries are deleted from the memory detail dialog (Delete entry) or from the Watchlist page.
Deep links `/?new=memory` and `/?new=plan` open the dialogs, and the old `/add` URL redirects to `/?new=memory`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check without emitting files |

## Install on your phone (PWA)

The service worker only registers in a production build, and phones need HTTPS.

1. Deploy to Vercel (or run a tunnel such as ngrok against `npm start`). Add your deployed URL to the Supabase redirect URLs.
2. Android Chrome: menu, Install app.
3. iPhone Safari: Share, Add to Home Screen.
