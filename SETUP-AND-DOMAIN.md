# Giglet Deployment, Domain & Supabase Auth Setup Guide

This guide covers deploying **Giglet** to **Cloudflare Pages** directly from GitHub, connecting your custom domain (`giglet.site` via Spaceship or `.ph` options), and customizing **Supabase Authentication** emails and confirmation settings.

---

## 1. Hosting on Cloudflare Pages (from GitHub)

All static files (`index.html`, `/css/app.css`, `/js/*.js`, `/sw.js`, `/manifest.webmanifest`, `/favicon.svg`, `/icon-*.png`) and serverless workers (`/functions/api/*.js`) are ready for zero-build-step deployment on **Cloudflare Pages**:

1. Push the repository to GitHub (`gigletph/Giglet`).
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select your repo.
3. **Build settings**:
   - Framework preset: `None`
   - Build command: *(leave blank)*
   - Build output directory: `/`
4. **Environment Variables** (Pages → Settings → Environment variables):
   - `BREVO_API_KEY` — Your Brevo SMTP API key (for `/api/notify`)
   - `MAIL_FROM` — Verified sender email in Brevo (e.g. `hello@giglet.site`)
   - `NOTIFY_SECRET` — Shared secret sent by Supabase `pg_net` trigger
   - `SITE_URL` — `https://giglet.site`
   - `CF_ACCOUNT_ID` & `CF_API_TOKEN` — *(Optional)* Only needed if not using the Workers AI binding below
5. **Workers AI Binding (Required for Gigi Personal AI)** (Pages → Settings → Functions → Bindings):
   - Click **Add binding → Workers AI** and set **Variable name** to **`AI`**.
   - Re-deploy once after saving so `/api/gigi` and `/api/review` run live on Cloudflare AI models (`llama-3.1-8b-instruct-fast`, `llama-3.2-3b-instruct`, `llama-3.3-70b-instruct-fp8-fast`).

---

## 2. Custom Domain Setup (`giglet.site` on Spaceship → Cloudflare Pages)

Once `giglet.site` is purchased on **Spaceship**:

1. In **Cloudflare Pages → Custom domains → Set up a custom domain**, enter `giglet.site` (and optionally `www.giglet.site`).
2. If you add the zone to Cloudflare DNS (recommended, free):
   - Cloudflare gives you two **Nameservers** (e.g. `amy.ns.cloudflare.com`, `bob.ns.cloudflare.com`).
   - In **Spaceship → Domain Manager → giglet.site → Nameservers**, switch to **Custom Nameservers** and paste the two Cloudflare nameservers.
   - Cloudflare automatically provisions SSL (`Full (strict)`) and creates the `CNAME` record pointing `giglet.site` to `<your-project>.pages.dev`.
3. **What about `.ph` domains (`giglet.ph`)?**
   - Spaceship does not directly sell `.ph` ccTLDs. To get `giglet.ph`, register directly with **[dot.ph](https://www.dot.ph)** (or Philippine registrars like Web.com.ph / Z.com) and point its Nameservers to Cloudflare DNS just like above.
   - Until then, `giglet.site` works great globally and in the Philippines!
4. After DNS propagates, update `<link rel="canonical">` and `og:url` in `index.html` if you later switch between `giglet.site` and `giglet.ph`, and add `https://giglet.site/**` under **Supabase → Authentication → URL Configuration → Redirect URLs**.

---

## 3. Supabase Auth Custom SMTP & Branded Official Emails

By default, Supabase sends plain-text emails from `Supabase Auth <noreply@mail.app.supabase.io>`. Fix that completely so users receive official **Giglet Official** emails:

### Step A: Enable Custom SMTP via Brevo (Removes `Supabase Auth` Sender)
1. In **Supabase Dashboard → Authentication → Email (SMTP Settings)**, toggle **Enable Custom SMTP** ON.
2. Enter your **Brevo** credentials:
   - **Sender email**: `hello@giglet.site` *(verified domain sender in Brevo)*
   - **Sender name**: `Giglet Official`
   - **Host**: `smtp-relay.brevo.com`
   - **Port number**: `587`
   - **Username**: your Brevo SMTP login email
   - **Password**: your Brevo SMTP key (`BREVO_API_KEY` or SMTP password)
3. Enable **Confirm email** under **Supabase → Authentication → Providers → Email** so unverified emails cannot apply for or publish gigs. Add `https://giglet.site/**` under **Redirect URLs**.

### Step B: Paste Giglet Official HTML Templates (Available inside Admin Console!)
1. Log in as Admin (`usegiglet.ph+admin@gmail.com` or `admin@giglet.site`) and open **Admin → Email Branding & SMTP Studio**.
2. Click the **1-Click Copy** buttons for all 4 templates (**Confirm Signup**, **Reset Password**, **Magic Link**, **Email Change**) and paste each into **Supabase Dashboard → Authentication → Emails (Templates)**.
3. Each template includes the dark-forest **Giglet Official** letterhead, Gigi crest (`https://giglet.site/assets/gigi-logo.png`), `{{ .ConfirmationURL }}`, fallback link box, and RA 10173 security footer.

