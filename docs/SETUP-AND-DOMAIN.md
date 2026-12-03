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

## 3. Supabase Auth Settings (Fix Signup Friction & Refresh Logouts)

### Option A: Instant Sign-In (Recommended while testing / smooth onboarding)
By default, Supabase Auth requires clicking a confirmation email before returning a session:
- Go to **Supabase Dashboard → Authentication → Providers → Email**.
- Toggle **Confirm email** OFF if you want Giglers and employers to sign up and jump straight into their dashboard immediately without blocking on inbox verification.
- *(With Confirm email ON, Giglet still signs users in seamlessly whenever Supabase returns a session and shows a non-blocking top banner with a **Resend email** button.)*

### Option B: Branded Supabase Auth Email Templates
Go to **Supabase Dashboard → Authentication → Emails (Templates)** and replace the default plain text with Giglet's sprout-frog theme:

#### Confirm Signup Template (`Confirm your signup`)
```html
<div style="background:#F7F5EE;padding:24px 12px;font-family:Arial,sans-serif;color:#1f2b1d;">
  <div style="max-width:500px;margin:0 auto;background:#ffffff;border:2px solid #c7d3c1;border-radius:20px;overflow:hidden;">
    <div style="background:#456B50;color:#ffffff;padding:18px 22px;font-size:20px;font-weight:bold;">
      🐸 Giglet · Hop to your gig!
    </div>
    <div style="padding:22px;">
      <h2 style="margin:0 0 10px;color:#2f4f38;">Welcome to the Pond! 🌱</h2>
      <p style="font-size:15px;line-height:1.6;">Tap the button below to confirm your email and unlock your Giglet account in South Cotabato.</p>
      <p style="margin:20px 0;">
        <a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#F6C453;color:#1f2b1d;border:2px solid #1f2b1d;padding:12px 24px;border-radius:99px;text-decoration:none;font-weight:bold;">
          Confirm my email →
        </a>
      </p>
      <p style="font-size:12px;color:#586953;">If you didn't sign up for Giglet, you can safely ignore this email.</p>
    </div>
  </div>
</div>
```

#### Reset Password Template (`Reset Password`)
```html
<div style="background:#F7F5EE;padding:24px 12px;font-family:Arial,sans-serif;color:#1f2b1d;">
  <div style="max-width:500px;margin:0 auto;background:#ffffff;border:2px solid #c7d3c1;border-radius:20px;overflow:hidden;">
    <div style="background:#456B50;color:#ffffff;padding:18px 22px;font-size:20px;font-weight:bold;">
      🐸 Giglet · Password Reset
    </div>
    <div style="padding:22px;">
      <p style="font-size:15px;line-height:1.6;">We got a request to reset your Giglet password. Tap below to choose a new one:</p>
      <p style="margin:20px 0;">
        <a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#F6C453;color:#1f2b1d;border:2px solid #1f2b1d;padding:12px 24px;border-radius:99px;text-decoration:none;font-weight:bold;">
          Reset Password →
        </a>
      </p>
      <p style="font-size:12px;color:#586953;">If you didn't request this, no changes were made.</p>
    </div>
  </div>
</div>
```

---

## 4. Multi-Provider OAuth Sign-In (Google · Apple · Facebook · GitHub) & AI Safety Monitor

Giglet supports **Google**, **Apple**, **Facebook**, and **GitHub** login/signup via Supabase OAuth. All providers share the same Supabase callback URL:

```text
https://hqyasaqcvmziooegipap.supabase.co/auth/v1/callback
```

1. **Google**: In **Google Cloud Console → Credentials**, create an OAuth 2.0 Web Client with the callback URI above, then enable **Google** in **Supabase → Authentication → Providers**.
2. **Apple**: In **Apple Developer → Certificates, Identifiers & Profiles → Services IDs**, register a Sign In with Apple Service ID using domain `hqyasaqcvmziooegipap.supabase.co` and the Return URL above, then enable **Apple** in Supabase.
3. **Facebook**: In **Meta for Developers → Facebook Login → Settings**, add the callback URI above under **Valid OAuth Redirect URIs**, switch the app to Live mode, and paste the App ID & Secret into **Supabase → Authentication → Providers → Facebook**.
4. **GitHub**: In **GitHub → Settings → Developer settings → OAuth Apps**, set **Authorization callback URL** to the callback URI above, and paste the Client ID & Client Secret into **Supabase → Authentication → Providers → GitHub**.
5. **Workers AI Minor Safety Monitor (`/api/safety-monitor`)**: Ensure the Cloudflare Pages **Workers AI** binding named `AI` is attached (see Section 1 step 5). When `AI` is unavailable locally, Giglet automatically runs strict deterministic rules (`analyzeMinorSafetyText`) so minor safety screening never silently fails open.

