# KOH Speakers — full-stack (Next.js 16 + PocketBase)

Server-rendered rewrite of `kohspeakers-website`. The original Vite + Supabase site stays live on Netlify; this repo targets a Beget VPS.

## Local setup

1. `npm install`
2. Download PocketBase (tested with v0.40.6) for your OS from https://github.com/pocketbase/pocketbase/releases into `pocketbase/` (git-ignored). `pb_data/` (the database) is created on first start and is git-ignored too.
3. **Set `KOH_ADMIN_EMAILS` *before* starting PocketBase**, then run it from the repo root so it picks up the migrations and hooks. The variable is read by PocketBase (not Next.js) and lists who becomes an admin:

   PowerShell (Windows):
   ```powershell
   $env:KOH_ADMIN_EMAILS = 'you@example.com,mariyas20092014@gmail.com'
   .\pocketbase\pocketbase.exe serve --migrationsDir=pb_migrations --hooksDir=pb_hooks --dir=pb_data
   ```
   bash (Linux VPS / macOS):
   ```bash
   KOH_ADMIN_EMAILS='you@example.com,mariyas20092014@gmail.com' ./pocketbase/pocketbase serve --migrationsDir=pb_migrations --hooksDir=pb_hooks --dir=pb_data
   ```
   On first start, open http://127.0.0.1:8090/_/ and create the **superuser** (dashboard owner). Put the same email/password in `.env.local` as `POCKETBASE_SUPERUSER_EMAIL` / `POCKETBASE_SUPERUSER_PASSWORD` — the payment webhook uses it.
4. **Create each admin account in the PocketBase dashboard and tick "Verified".** Go to *Collections → users → New record*, enter the email (one listed in `KOH_ADMIN_EMAILS`) and a password, switch **Verified** on, and save. The account gets `role = "admin"` automatically.
   - Admin promotion **only** applies to verified accounts. This stops anyone from claiming an admin email by registering it on the site first — such an account stays a `student`.
   - If an admin account was created without "Verified", edit it, switch **Verified** on, and sign in again: it is promoted on that sign-in.
   - Everyone who registers on `/account` is a `student` and cannot change their own role.
5. Copy `.env.example` → `.env.local`, fill it in, then `npm run dev` → http://localhost:3000 (Teacher Studio at `/admin`).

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
