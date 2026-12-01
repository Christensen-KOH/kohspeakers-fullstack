# KOH Speakers — full-stack (Next.js 16 + PocketBase)

Server-rendered rewrite of `kohspeakers-website`. The original Vite + Supabase site stays live on Netlify; this repo targets a Beget VPS.

## Local setup

1. `npm install`
2. Download PocketBase (v0.29+) for your OS into `pocketbase/` (git-ignored) and run it from the repo root so it picks up the migrations and hooks:
   ```
   KOH_ADMIN_EMAILS=you@example.com,mariyas20092014@gmail.com ./pocketbase/pocketbase serve --migrationsDir=pb_migrations --hooksDir=pb_hooks --dir=pb_data
   ```
   Create the superuser at http://127.0.0.1:8090/_/ when prompted.
3. Create the admin accounts in the dashboard (**users → New record, tick "Verified"**). Verified accounts listed in `KOH_ADMIN_EMAILS` get `role = "admin"`; everyone else is a `student`.
4. `.env.local` (see `.env.example`) → `npm run dev` → http://localhost:3000

## Layout

| Path | What |
| --- | --- |
| `src/app/(site)/` | SSR pages with `generateMetadata`: `/`, `/games`, `/resources`, `/book`, `/about`, `/contact`, `/account`, `/dashboard`, `/admin` |
| `src/app/player/[id]` | Full-screen sandboxed player (+ "Progress" control in the top bar) |
| `src/app/api/bookings` | Validates booking requests → PocketBase → Telegram |
| `src/app/api/payments/webhook` | Stripe (signature) / YooKassa (API re-fetch) → `course_access` |
| `src/app/api/bundles/[id]/[...path]` | Serves multi-file projects with their folder structure (via `bundle_manifest`) |
| `src/views/` | Client page components (kept from the Vite app) |
| `pb_migrations/`, `pb_hooks/` | Schema, API rules, role hooks |

Games can report scores to the progress control with `parent.postMessage({ type: 'koh:score', score: 42 }, '*')`.

Checkout code must put `user_id` and `content_item_id` in the payment metadata for the webhook to grant access.

## Deploy (standalone)

`npm run build`, then copy `public/` → `.next/standalone/public` and `.next/static` → `.next/standalone/.next/static`, and run `node .next/standalone/server.js` (PORT/HOSTNAME env). `NEXT_PUBLIC_*` values are inlined at build time.
