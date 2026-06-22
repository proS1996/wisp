# AcePrep AI — Launch Checklist

## Stack
- **Web app:** Next.js 15 (App Router) in `/web`
- **Auth:** Clerk
- **Payments:** Stripe (subscriptions)
- **Database:** Supabase (Postgres)
- **Hosting:** Vercel

---

## Step 1: Supabase (10 min)

1. Create project at https://supabase.com
2. Go to SQL Editor → run the full contents of `web/supabase/migrations/001_init.sql`
3. Copy from **Project Settings → API**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (secret tab)

---

## Step 2: Clerk (5 min)

1. Create app at https://clerk.com (choose Email + Google sign-in)
2. Copy from **API Keys**:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
3. In **Clerk Dashboard → Paths**, set:
   - Sign-in URL: `/sign-in`
   - Sign-up URL: `/sign-up`
   - After sign-in: `/dashboard`
   - After sign-up: `/dashboard`

---

## Step 3: Stripe (15 min)

1. Create account at https://stripe.com
2. **Create two products:**

   **Pro Monthly**
   - Name: "AcePrep AI Pro"
   - Price: $9.00 / month recurring
   - Copy the Price ID → `STRIPE_PRO_MONTHLY_PRICE_ID`

   **Pro Annual**
   - Name: "AcePrep AI Pro (Annual)"
   - Price: $79.00 / year recurring
   - Copy the Price ID → `STRIPE_PRO_ANNUAL_PRICE_ID`

3. **Enable customer portal:**
   - Go to https://dashboard.stripe.com/test/settings/billing/portal
   - Turn on "Allow customers to cancel subscriptions"
   - Save

4. **Webhook** (after deploying to Vercel):
   - Add endpoint: `https://yourdomain.com/api/stripe/webhook`
   - Select events:
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_failed`
   - Copy webhook signing secret → `STRIPE_WEBHOOK_SECRET`

---

## Step 4: Vercel (5 min)

1. Go to https://vercel.com → New Project → Import from GitHub
2. **Root Directory:** `web`
3. **Framework:** Next.js (auto-detected)
4. Add all env vars from `web/.env.example` with real values
5. Deploy

6. After first deploy, add your domain to:
   - Clerk → Domains
   - Stripe → Webhook endpoint (use the real URL)
   - Supabase → Auth → URL Configuration (add site URL)
   - Update `NEXT_PUBLIC_APP_URL` in Vercel env vars

---

## Step 5: Go Live

- [ ] Switch Stripe from Test → Live mode (re-create products + webhook)
- [ ] Switch Clerk from Development → Production
- [ ] Set `NEXT_PUBLIC_APP_URL` to production domain
- [ ] Test full flow: sign up → analyze 5 times → hit limit → upgrade → unlimited
- [ ] Add custom domain in Vercel

---

## Pricing
| Plan | Price | MRR per user |
|------|-------|--------------|
| Free | $0 | $0 |
| Pro Monthly | $9/mo | $9 |
| Pro Annual | $79/yr | ~$6.58 |

**MRR targets:**
- 100 pro users (monthly) = $900 MRR / $10,800 ARR
- 200 pro users = $1,800 MRR / $21,600 ARR
- 500 pro users = $4,500 MRR / $54,000 ARR

---

## Growth channels (quick wins)
1. Post on r/cscareerquestions, r/leetcode, r/csMajors
2. HackerNews Show HN post
3. Product Hunt launch
4. TikTok/YouTube demo (30s — show it working invisibly)
5. Discord servers: Blind, Levels.fyi communities
