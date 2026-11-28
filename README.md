# Giglet — Small Gigs. Big Opportunities.

A student-first one-day gig platform for South Cotabato, Philippines, built with **GitHub**, **Cloudflare Pages** (static frontend + `/functions/api/*` + **Workers AI**), and **Supabase** (Auth, Postgres + RLS, Storage).

## How to Import to GitHub, Supabase & Cloudflare Pages

### 1. GitHub (`gigletph/Giglet`)
1. Download **`giglet-github-deploy.zip`** from the project root and unzip it.
2. Open your repository on GitHub (**`gigletph/Giglet`**) → **Add file → Upload files** (or push via Git CLI), making sure to upload **all** extracted files & folders cleanly (`index.html`, `css/`, `js/`, `functions/`, `docs/`, `supabase/`, `sw.js`, `manifest.webmanifest`, `favicon.svg`, `icon-192.png`, `icon-512.png`).
3. Commit to `main`.

### 2. Supabase (Database, Auth & Storage)
1. Open **Supabase Dashboard → SQL Editor → New query**.
2. Paste **`supabase/giglet-supabase-complete.sql`** and click **Run** (safe & idempotent on existing databases).
3. In **Authentication → URL Configuration**, add your live Cloudflare URL (e.g. `https://giglet.site/**` and `https://*.pages.dev/**`) to **Redirect URLs**.
4. In **Authentication → Providers → Email**, toggle **Confirm email** OFF if you want instant sign-in without email inbox delays.

### 3. Cloudflare Pages + Workers AI (For Gigi AI!)
1. Go to **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git** and select `gigletph/Giglet`.
2. **Build settings**:
   - **Framework preset:** `None`
   - **Build command:** *(leave blank)*
   - **Build output directory:** `/`
3. **Turn on Cloudflare AI for Gigi (CRITICAL):**
   - Go to your Pages project → **Settings → Functions → Bindings → Add → Workers AI**.
   - Set **Variable name** to **`AI`** (exact uppercase `AI`) and save!
   - *(Optional fallback: if you prefer API credentials instead of a binding, add `CF_ACCOUNT_ID` and `CF_API_TOKEN` in **Settings → Environment variables**.)*
4. Trigger **Retry deployment** (or push a new commit) so the `AI` binding activates immediately.

See `docs/SETUP-AND-DOMAIN.md` for custom domain setup (`giglet.site`), Brevo email notifications, and branded Supabase email templates.
