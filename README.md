# Republic India Today News — news portal (republicindiatoday.co)

Gujarati news portal (articles in Gujarati; site menus in Gujarati at `/` or English at `/en`) with a paid
reporter-registration workflow, built as an installable PWA.

Stack: Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Supabase (Postgres, Auth,
RLS, private storage) · Cloudflare R2 (public images) · next-intl · Tiptap · Vercel.

## Where files are stored

| Files | Store | Who can upload | Who can view |
|---|---|---|---|
| Article covers + images inside articles | **Cloudflare R2** (`articles/<uid>/…`) | Approved reporters, admins | Public |
| Payment QR code | **Cloudflare R2** (`site/<uid>/…`) | Admins | Public |
| Payment screenshots | **Supabase Storage** (private bucket) | The reporter, into their own folder | Admins only |

R2 is used for public images because it has no egress (download) fees. Payment screenshots stay
in Supabase so their access rules remain enforced by the database. R2 credentials live only on the
server: browsers upload through `POST /api/upload`, which checks the user's Supabase session and
status, identifies the image from its bytes (JPEG/PNG/WebP only — HTML/SVG disguised as images are
rejected), enforces 4 MB, and writes a key scoped to the uploader. The browser first shrinks
photos to max 1920px WebP, so normal phone photos (5–12 MB) upload fine.

## Local development

Requires Node 20.9+ and Docker (OrbStack/Docker Desktop).

```bash
npm install
npx supabase start          # runs migrations + supabase/seed.sql
npx supabase status -o env  # copy API_URL / ANON_KEY into .env.local (see .env.example)
npm run dev
```

Local R2: there's no local Cloudflare emulator, so development uses local Supabase's
S3-compatible endpoint as a stand-in (same signed S3 requests R2 uses). Create the bucket once:

```bash
node -e "require('@supabase/supabase-js').createClient('http://127.0.0.1:54321', process.env.SERVICE_ROLE_KEY).storage.createBucket('r2-local',{public:true}).then(console.log)"
```

and set the `R2_*` variables in `.env.local` (see `.env.example`):
`R2_ENDPOINT=http://127.0.0.1:54321/storage/v1/s3`, `R2_BUCKET=r2-local`, `R2_REGION=local`,
the `S3_PROTOCOL_*` keys from `npx supabase status -o env`, and
`NEXT_PUBLIC_R2_PUBLIC_URL=http://127.0.0.1:54321/storage/v1/object/public/r2-local`.

Optional demo content (local only — it refuses non-local URLs):

```bash
# .env.test holds SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (never commit it)
npm run seed:demo   # admin@example.com / reporter@example.com, password Password123!
```

## Security tests

`scripts/security-test.mjs` talks to Supabase directly (no UI), so it tests the
database policies themselves. It creates throwaway users and deletes them afterwards.

```bash
npm run test:security
```

Upload endpoint tests (needs the app running; 13 checks):

```bash
npm run test:upload
```

They cover: anonymous/pending/suspended/forged-token uploads rejected; approved reporters can
upload article images but not site assets; admins can; HTML or SVG disguised as images rejected;
over-size rejected; uploaded images publicly readable.

The database suite covers (39 checks, all passing locally):

- Reporter A ↔ B: B cannot read A's drafts, or edit/delete A's drafts or published
  articles, or create articles as A; A cannot reassign authorship or set featured/breaking.
- Pending reporter cannot create articles or upload article images, and cannot change
  their own role/status; sign-up metadata cannot grant admin/approval.
- Profiles (mobile/email) are invisible to the public and to other reporters.
- Payment screenshots: owner-folder uploads only, images ≤ 5 MB only, **not reachable by
  public URL**, unreadable by other reporters, readable by admins only; a rejected
  reporter's re-upload resets them to pending.
- Admin powers; admins cannot suspend themselves.
- Gujarati slugs and search (including matras/conjuncts), language filter, drafts never searchable.

## Going live (Supabase cloud + Vercel)

1. Create a Supabase project (region: Mumbai `ap-south-1`).
2. `npx supabase link --project-ref <ref>` then `npx supabase db push` (applies the
   migration: tables, RLS, triggers, storage buckets and policies). Run
   `supabase/seed.sql` once in the SQL editor for the categories and default settings.
3. **Auth → URL configuration:** Site URL `https://republicindiatoday.co`, add it to the
   redirect URLs.
4. **Auth → Email templates → Confirm signup:** point the link at the app's confirm route:
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/account`
5. Configure custom SMTP (Supabase's built-in sender is rate-limited heavily).
6. **Cloudflare R2:**
   - R2 → Create bucket (e.g. `rit-images`, location hint Asia-Pacific).
   - Bucket → Settings → **Custom domain**: connect `images.republicindiatoday.co` (the domain's
     DNS must be on Cloudflare). Don't use the `r2.dev` URL in production: it's rate-limited.
   - R2 → Manage API tokens → create a token with **Object Read & Write**, scoped to that bucket.
   - No CORS setup is needed: browsers never talk to R2 directly.
7. Vercel: import the repo and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `NEXT_PUBLIC_SITE_URL=https://republicindiatoday.co`, and
   `R2_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com`, `R2_BUCKET`, `R2_REGION=auto`,
   `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `NEXT_PUBLIC_R2_PUBLIC_URL=https://images.republicindiatoday.co`.
   No Supabase service-role key is needed by the app.
8. **First admin:** register normally on the site, then in the SQL editor:
   `update profiles set role = 'admin', status = 'approved' where email = 'you@example.com';`
   After that, admins can promote others from *Admin → Reporters*.
9. Admin → Site content: upload the payment QR, amount and UPI ID; edit About/Contact.

## How permissions work

All rules live in `supabase/migrations/20261129000000_init.sql`. UI and route checks only
decide what to show; the database is the gatekeeper.

- `is_admin()` / `is_approved_reporter()` are `security definer` helpers used by policies.
- Articles: public reads `published` only; approved reporters insert/update/delete only
  `author_id = auth.uid()`; admins everything. A trigger strips `is_featured`/`is_breaking`
  and authorship changes from non-admins, and sets `slug`, `author_name`, `published_at`.
- Profiles: no public access; a trigger blocks users from changing their role, status,
  rejection reason or email. Rows are created only by the sign-up trigger.
- Column-level grants stop the API from writing internal columns at all.
- Storage: `payment-screenshots` (private, image-only, 5 MB). The `article-images` and
  `site-assets` Supabase buckets are kept (with their policies) only for older paths; new public
  images go to R2 through `/api/upload`, which applies the same rules (approved reporters/admins).
- Article and static-page HTML is sanitized on save **and** on render (`src/lib/sanitize.ts`).

## Design notes / decisions

- **UI** follows atthistime.in's structure: icon category sidebar + feed + right rail on
  desktop; scrolling category tabs, stacked cards with WhatsApp share and a bottom tab bar on
  mobile. Added: breaking ticker, skeleton loaders, dark mode, consistent 16:9 / 4:3 images.
- **Fonts:** Inter for Latin; Noto Sans Gujarati (body) and Anek Gujarati (headlines).
- **Languages:** all articles are written in Gujarati (client decision). English (`/en`) only
  switches the menus and buttons; it lists the same Gujarati articles, and the language button
  stays on the current page. Article URLs are `/news/<id>/<slug>`; a wrong slug redirects to the
  right one, and the `/en` copy of an article sets the Gujarati URL as canonical for Google.
  The `language` column is kept (always `gu`) in case English articles are wanted later.
- **Caching:** public pages are ISR (60 s) and read no cookies; every article/settings change
  calls `revalidatePath`, so edits appear immediately. Cache Components is turned off.
- **PWA:** hand-written `public/sw.js` instead of `@serwist/next`, because Serwist's plugin
  needs webpack and Next 16 builds with Turbopack. Network-first pages with an offline
  fallback, cache-first static assets, stale-while-revalidate images. Private pages are never cached.
- **Search:** Postgres full-text (`simple` config, which tokenizes Gujarati correctly) plus a
  title substring fallback so words with suffixes (e.g. રાજકોટમાં) still match.

## Known gaps

- Deleting an article doesn't delete its images from R2 (cheap to keep; can be cleaned up later
  with a script listing keys not referenced by any article).

## Placeholders to replace

- Logo (`src/components/Logo.tsx`) and app icons (`npm run icons` regenerates from the SVG in
  `scripts/make-icons.mjs`).
- Brand colours (`:root` / `.dark` in `src/app/globals.css`).
- Category list and emoji icons (editable in Admin → Categories).
