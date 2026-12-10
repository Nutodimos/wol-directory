# RCCG Well of Life Youth Church Service Directory

A mobile-first, zero-cost service directory and lead-generation platform built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, and **Supabase** (Postgres, Auth, Storage) for **RCCG Well of Life Youth Church** (Km 34 Lekki-Epe Expressway, Lagos, Nigeria).

## Architecture Overview
- **Public Directory & Onboarding:** Youth members submit profiles without accounts; adult church members browse approved profiles and connect directly via WhatsApp or phone.
- **Privacy-Hardened Recommendations:** `recommender_phone` is stored in `public.recommendations` and never exposed to `anon` (public reads go through `public.public_recommendations`).
- **Admin-Only Auth:** Only Youth Executives sign in via Supabase Auth to access `/admin`.
- **Client-Side Heavy Lifting:** Image compression (`browser-image-compression`) and tradesperson PDF CV generation (`jsPDF`) run in the browser to stay within Vercel Free limits.

---

## Supabase Setup (Free Tier)

1. **Create a Supabase Project**
   - Go to [supabase.com](https://supabase.com), create a new project, and note your **Project URL** and **Publishable key** (or legacy `anon` public key, under *Project Settings -> API*).

2. **Run the Database & Storage Schema**
   - Open the **SQL Editor** in your Supabase dashboard.
   - Copy the contents of [`supabase/schema.sql`](supabase/schema.sql) and run it.
   - This creates the `profiles`, `recommendations`, and `service_requests` tables, the `public_recommendations` view, the `recommendation_count` trigger, RLS policies, and the `avatars`, `work-photos`, and `cvs` storage buckets.

3. **Lock Down Auth & Create the First Youth Executive Admin**
   - In Supabase Dashboard, go to **Authentication -> Sign In / Providers** (or *User Signups*) and turn **OFF** *"Allow new users to sign up"*.
   - Go to **Authentication -> Users -> Add user -> Create new user**, enter the Youth Executive email + password, and check **Auto Confirm User**.

---

## Local Development

1. Copy the environment template:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in `.env.local` with your `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`NEXT_PUBLIC_SUPABASE_ANON_KEY` is also accepted as a fallback).
3. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

---

## Deploying to Vercel (Free Tier)

1. Push this repository to GitHub and import it into Vercel.
2. Add the environment variables from `.env.example` in Vercel Project Settings (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL` set to your production domain, and `CRON_SECRET`).
3. Deploy.
