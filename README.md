# Company & Case Registry Portal

Bilingual (**English / Svenska**) Company, Person, and Case Search Portal built with **Next.js (App Router)**, **Tailwind CSS**, and **Supabase**, ready for **Vercel** deployment.

## Features

- **Public Search Portal (`/`, `/search`, `/person`, `/cases`, `/company/[id]`, `/case/[id]`):**
  - Two-tier navy/yellow design system (`Open Sans`, `#092B52` primary navy, `#FFCC00` yellow accent).
  - Live **English / Svenska** language switcher in the header.
  - Search companies by name or organization number, search board members/shareholders by name, and search ongoing/completed cases.
  - Full company detail profiles showing registration details, business activity, signatory power, board members, shareholders, and related cases.
  - Informational pages: `/contact`, `/about`, `/accessibility`, `/privacy`, `/terms`, `/operational-problems`.
- **Protected Admin Portal (`/login`, `/admin`):**
  - Supabase Auth + `admin_users` whitelist & Row Level Security (RLS).
  - Full CRUD for **Companies**, **Board Members**, **Shareholders**, **Cases**, and **Operational Notices**.
  - **Branding & Logos** tab to upload or set URLs for **Header Logo**, **Footer Logo**, Brand Name, EN/SV Subtitles, and Footer Contact info.

## Supabase Setup

1. Create a Supabase project and open **SQL Editor**.
2. Run `supabase/schema.sql`, then optionally run `supabase/seed.sql`.
3. Create an admin user in **Authentication → Users**, and add them to `public.admin_users`:
   ```sql
   INSERT INTO public.admin_users (user_id, email, role)
   SELECT id, email, 'super_admin'
   FROM auth.users
   WHERE email = 'admin@example.com'
   ON CONFLICT (user_id) DO NOTHING;
   ```

## Local Development & Vercel Deployment

1. Copy `.env.example` to `.env.local` and fill in your Supabase keys (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAILS`).
2. Run `npm run dev` for local testing.
3. Push to GitHub, import into Vercel, add the same environment variables under **Project → Settings → Environment Variables**, and deploy.
