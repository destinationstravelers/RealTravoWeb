# RealTravo Web

The Next.js website is the sole application in this repository. Run it from this
directory:

```powershell
npm ci
npm run dev
```

## Environment

Create `web/.env.local` from `.env.example` and set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL` (the canonical production URL, used for the sitemap)

The anon key is intended for browser use. Never put a Supabase service-role key
or payment secret in a `NEXT_PUBLIC_*` variable.

## Google sign-in

Google sign-in uses Supabase Auth. Enable the Google provider in the Supabase
dashboard and configure its Google client ID and secret. Add the website callback
to Supabase Auth's allowed redirect URLs:

```text
https://your-domain.example/auth/callback
```

Add your Vercel production URL, preview URLs, and local development URL
(`http://localhost:3000/auth/callback`) as appropriate.

## Deploy to Vercel

Import the repository and set **Root Directory** to `web`. Keep the detected
Next.js build settings, and add the two Supabase environment variables above
for both Preview and Production. Redeploy after changing environment variables.

## Supabase backend

Database schema, migrations, and Edge Functions are kept in `web/supabase/`.
Run `supabase/app-update-27.sql` in the Supabase SQL Editor to disable new
attraction listings and require events to belong to an approved hotel, resort,
or campsite. Run `supabase/app-update-28.sql` to enable host inquiries from
listing detail pages. Existing records are retained; the website no longer
lists attractions or standalone events.

Deploy Edge Functions and configure their secrets in Supabase, not in the
browser app.
