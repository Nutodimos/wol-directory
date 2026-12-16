# RCCG Well of Life Youth Church Service Directory

A mobile-first, zero-cost service directory and lead-generation platform built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, and **Supabase** (Postgres, Auth, Storage) for **RCCG Well of Life Youth Church** (Km 34 Lekki-Epe Expressway, Lagos, Nigeria).

---

## Architecture Overview

- **Public Directory & Onboarding:** Youth members submit profiles without creating accounts; adult church members browse approved profiles and connect directly via WhatsApp or phone.
- **Privacy-Hardened Recommendations:** `recommender_phone` is stored in `public.recommendations` and never exposed to `anon` (public reads go through `public.public_recommendations`).
- **Executive Admin Dashboard (`/admin`):** Protected by Supabase Auth + the `public.admin_users` allowlist, featuring:
  - Self-service **Team** onboarding & removal (`/admin -> Team`)
  - Password recovery & admin-triggered reset links
  - Audit trail (`reviewed_by_email` and `reviewed_at` recorded on reviewed profiles, recommendations, and requests)
  - Live search & CSV export
  - Magic self-edit links for members (with admin rotation)
  - Optional instant alerts on new submissions (email and/or webhook)
- **Client-Side Heavy Lifting:** Image compression (`browser-image-compression`) and tradesperson PDF CV generation (`jsPDF`) run in the browser to stay within Vercel Free tier limits.

---

## Database & Migrations Setup

1. Create a free-tier project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard and run [`supabase/schema.sql`](supabase/schema.sql) first to create the core tables (`profiles`, `recommendations`, `service_requests`), views, triggers, RLS policies, and storage buckets (`avatars`, `work-photos`, `cvs`).
3. Run the migration files in **chronological order**:
   1. [`supabase/migrations/20261207_cv_and_career_fields.sql`](supabase/migrations/20261207_cv_and_career_fields.sql)
   2. [`supabase/migrations/20261207_open_requests.sql`](supabase/migrations/20261207_open_requests.sql)
   3. [`supabase/migrations/20261207_profile_edit_tokens.sql`](supabase/migrations/20261207_profile_edit_tokens.sql)
   4. [`supabase/migrations/20261207_verified_members.sql`](supabase/migrations/20261207_verified_members.sql)
   5. [`supabase/migrations/20261210_security_hardening.sql`](supabase/migrations/20261210_security_hardening.sql)
   6. [`supabase/migrations/20261216_admin_handover.sql`](supabase/migrations/20261216_admin_handover.sql)

---

## First-Time Admin Bootstrap (Only Once)

1. **Disable Public Signups:** In Supabase Dashboard, go to **Authentication -> Sign In / Providers** (or *User Signups*) and turn **OFF** *"Allow new users to sign up"*.
2. **Create the First Lead Executive User:** Go to **Authentication -> Users -> Add user -> Create new user**, enter the lead executive's email and password, and check **Auto Confirm User** (any user already in `auth.users` before running `20261210_security_hardening.sql` is seeded automatically into `public.admin_users`).
3. **Allowlist the First User (if created after `20261210_security_hardening.sql`):** Run this 3-line SQL snippet in the Supabase **SQL Editor**:
   ```sql
   insert into public.admin_users (user_id, email)
   select id, email from auth.users where email = 'lead-exec@example.com'
   on conflict (user_id) do nothing;
   ```

4. **Promote First Super Admin:** Running [`supabase/migrations/20261216_admin_handover.sql`](supabase/migrations/20261216_admin_handover.sql) automatically promotes the existing admin to **Super Admin**.

> **Zero-Developer Handover & Roles:** After the first Super Admin is set up and `SUPABASE_SERVICE_ROLE_KEY` is added to Vercel, **no developer or Supabase Dashboard access is needed** to onboard or remove future Youth Executives. Only a **Super Admin** can invite or remove admins, generate password reset links, or promote a successor to Super Admin inside `/admin -> Team`; regular **Admins** handle daily moderation (businesses, vouches, service requests, CSV export, and member edit links).

---

## Environment Variables (Vercel / `.env.local`)

Copy `.env.example` to `.env.local` for local development, and configure the same variables in **Vercel -> Project Settings -> Environment Variables**:

### Required
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase Project URL (*Project Settings -> API*).
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Supabase Publishable / `anon` public key (`NEXT_PUBLIC_SUPABASE_ANON_KEY` is also accepted as a fallback).
- `NEXT_PUBLIC_SITE_URL` — Canonical URL (e.g. `http://localhost:3000` locally, or your `https://...` production domain on Vercel).
- `CRON_SECRET` — Secret token protecting scheduled cleanup/cron endpoints.

### Recommended for Handover
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only Supabase Service Role key. Enables `/admin -> Team` to invite executives, remove executives, and generate password reset links without opening the Supabase Dashboard. **Never prefix with `NEXT_PUBLIC_`.**

### Optional Alerts & Auth Emails
- `RESEND_API_KEY` — Resend API key for automated submission alerts and branded invite/password-reset emails.
- `RESEND_FROM_EMAIL` — Verified sender address for Resend (e.g. `WOL Directory <noreply@yourdomain.com>`).
- `ADMIN_ALERT_EMAILS` — Comma-separated executive email addresses to notify on new profiles, recommendations, or requests.
- `ADMIN_ALERT_WEBHOOK_URL` — Optional webhook URL (Discord, Slack, n8n, or Zapier) for instant submission alerts.

### Optional Media
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` — Cloudinary cloud name (if using Cloudinary media upload).
- `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` — Unsigned Cloudinary upload preset.

---

## Local Development & Deployment

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) locally, or push the repository to GitHub and deploy directly on Vercel's Free tier.

---

## Quick Executive Handover Guide

- **Review pending items:** Sign in at `/admin` to review pending profiles, recommendations, and service requests, then approve, verify, or reject submissions (each decision logs your email and timestamp in the audit trail). Regular **Admins** and **Super Admins** both have full access to daily moderation, CSV export, and member edit links.
- **Manage teammates & handover (Super Admin only):** Open `/admin -> Team` as a **Super Admin** to invite a new Youth Executive (who joins as a regular **Admin**) with a one-click copyable / WhatsApp setup link and optional email delivery, promote a successor to **Super Admin** (or demote one back to **Admin**), or remove a departing Admin.
- **Reset a forgotten password:** Use password recovery on `/admin/login`, or ask a **Super Admin** to generate a fresh recovery link from `/admin -> Team`.
- **Rotate a leaked edit link:** Locate the member's profile in `/admin` and rotate their magic edit link to invalidate the old URL and generate a new one.
- **Export CSV:** Use the search and status filters in `/admin` to narrow records, then export the filtered list as a CSV spreadsheet.
