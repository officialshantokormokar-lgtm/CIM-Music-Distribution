# CIM Music Distribution

Production-oriented starter for a real music distribution platform. No demo users, releases, payments, or seeded sample data are included.

## Stack
- Next.js App Router + TypeScript
- Supabase Auth, Postgres, Storage, Row Level Security
- Tailwind CSS
- Manual payment verification by admin

## Setup
1. Install Node.js 20+.
2. `npm install`
3. Copy `.env.example` to `.env.local` and add your Supabase project URL and anon key.
4. Run the SQL in `supabase/schema.sql` in the Supabase SQL editor.
5. In Supabase Auth, enable email confirmations and configure your production SMTP provider + site URL/redirect URLs.
6. Create your first admin account through the normal signup flow, then set its `profiles.role` to `admin` from the Supabase SQL editor.
7. `npm run dev`

## Important production checklist
- Configure Supabase Storage buckets and policies in `supabase/schema.sql`.
- Set `NEXT_PUBLIC_SITE_URL` to your production domain.
- Configure Supabase email templates and SMTP.
- Add server-side validation, malware scanning, audio metadata/duration checks, artwork dimension checks, and file-size limits before launch.
- Obtain distribution agreements and verify that each DSP accepts your delivery workflow. This application tracks submissions; it does not itself deliver music to DSPs.
- Payment numbers and bank accounts are editable constants in `src/lib/config.ts`. Verify account ownership before accepting payments.
- Never expose the Supabase service-role key in the browser. Admin mutations requiring elevated privileges should be implemented in server actions/API routes with role checks.
- For production, enable MFA for admins, audit logs, backups, rate limits, and legal/privacy pages.

## Current implemented foundation
- Email/password signup and login through Supabase; email confirmation is controlled by Supabase.
- Artist profile editing.
- Subscription plan activation workflow; free plan activates immediately, paid plans create pending payment records.
- Manual transaction ID submission for bKash, Nagad, Rocket, and bank transfer.
- Artist dashboard, release submission structure for single/EP, distribution platform selection.
- OAC request, payout profile/request, monthly earnings view.
- Admin queue and status/payment review foundation.
- RLS policies and relational schema.

Some advanced operational functions (DSP delivery integrations, automatic royalty ingestion, payout execution, advanced audio validation, complete audit UI) require provider credentials and business integrations and are intentionally not faked.

## Release form upgrade

The upgraded release form supports multiple artists per track, 40 main genres with mapped sub-genres, platform selection, upload validation, and EPs with up to 15 individually-described tracks and one shared artwork.

For an existing Supabase project, run `supabase/release-upgrade.sql` once in SQL Editor before submitting new releases. Fresh database setup also includes the `tracks` JSONB column in `supabase/schema.sql`.

Upload validation: MP3/WAV/FLAC audio up to 100 MB per track; JPG/PNG/WebP artwork up to 10 MB, square, 1500–3000 px on each side. The platform marks are text initials rather than official brand artwork.

## CIM Music feature upgrade

A starter upgrade adds the English public landing page, legal information pages, a cleaner artist dashboard with release review feedback, an admin overview with artist detail pages and release/payment/OAC/payout sections.

### Supabase migration

Before using the updated app, run `supabase/cim-upgrade.sql` in Supabase SQL Editor. This adds site settings, dashboard notifications storage, review metadata and a trigger protecting admin-only release review fields. Keep a database backup before applying migrations.

### Email notifications

Dashboard notification storage is prepared, but outbound email notifications are not activated in this ZIP. Configure an email provider (SMTP/Resend/etc.) and secure server-side credentials before enabling email delivery. Do not put provider secret keys in `NEXT_PUBLIC_` variables.

### Legal content

Privacy Policy and Terms of Service pages contain starter templates only. Have them reviewed and replace them with CIM Music's final legal wording before accepting customers.


## CIM feature upgrade
1. Run `supabase/cim-feature-upgrade.sql` in Supabase SQL Editor.
2. Promote the intended administrator account manually: `update public.profiles set role = 'admin' where email = 'YOUR_ADMIN_EMAIL';`
3. Install dependencies with `npm install`, then run `npm run build`.
4. Keep `.env.local` private; it is not included in the distribution ZIP.

Paid plan approval starts a 30-day subscription automatically when an admin changes the payment request status to `received`. The artist dashboard shows the expiry countdown during the final five days.


## Premium brand and manual DSP operations
The public landing page and shared artist/admin navigation use the updated CIM Music premium interface. The artist catalog displays store-by-store delivery statuses and public store links. Admins can add or update one delivery record per release and DSP from the DSP Delivery Management section.

For an existing Supabase project, run these migrations in order after the earlier setup migrations:
1. `supabase/cim-feature-upgrade.sql` (if not already applied).
2. `supabase/cim-distributor-suite.sql`.

The DSP workflow is intentionally manual: an administrator sends approved audio to an external distributor, then records the DSP, status, DSP release ID, live date, store URL and artist-visible note in CIM. This app does not claim to upload directly to Spotify, Apple Music or other DSPs. Store acceptance and live dates remain subject to the external distributor and each platform.
