# Catholic Parish Connect

Next.js, Tailwind CSS, Supabase, Prisma and Cloudinary application for parish operations.

The parish logo can be uploaded from **Admin → Website Settings**. JPG, PNG, and WebP files up to 5 MB are uploaded to Cloudinary; the resulting URL is saved in `ParishSettings.logoUrl` and shown in the public header.

The large homepage hero image can also be replaced from **Admin → Website Settings → Homepage church image**. Apply `supabase/migrations/004_homepage_hero_image.sql` in the Supabase SQL Editor before using this setting; the uploaded image is saved in `ParishSettings.heroImageUrl`.

The parish slogan is managed from **Admin → Website Settings → Parish slogan** and appears on the homepage. Apply `supabase/migrations/005_parish_slogan.sql` in the Supabase SQL Editor before using this setting.

The public name is **Mary Queen of Angels' Parish, Akure**. Church and Harvest bank details are displayed in the footer and are editable under **Admin → Website Settings → Public bank accounts**. Run `supabase/migrations/013_parish_branding_and_accounts.sql` to save the requested name and account details and create their settings columns.

The saved parish email, phone, and address appear in the public footer and Contact page. A theme toggle switches the public site and admin dashboard between light and dark modes and remembers the choice in the browser; the back-to-top button appears after scrolling down.

Daily readings are fetched for the current date in the `Africa/Lagos` timezone from the [Catholic Readings API](https://cpbjr.github.io/catholic-readings-api/). The app calculates the Sunday lectionary year (A/B/C) from the selected date and the weekday cycle (I/II) from its calendar year; it does not trust stale year labels stored with older entries. The API requires no key and returns Scripture references, season, and a USCCB verification link; it does not provide complete Bible passages, a Gospel acclamation, or a Nigeria-specific calendar selector. The public page falls back to this source when no published parish entry exists and supports browsing available dates. Administrators can preview and publish API references or enter manual readings under **Admin → Daily Readings**. A manual entry or correction is marked as manual and is never overwritten by an API refresh.

Run `supabase/migrations/006_reading_reflection_permissions.sql` for the readings table and `supabase/migrations/014_daily_readings_api.sql` to add source tracking, source links, and reference/text formatting. Existing readings are preserved and marked manual by the new migration. Confirm local feast and solemnity choices with the parish or diocese before publication; the API content must not be treated as an authoritative Nigeria-specific liturgical calendar.

Priest profiles and photographs can be added or edited from **Admin → Priests & Clergy** and are displayed on the public clergy page. Run `supabase/migrations/007_priest_photo_permissions.sql` in the Supabase SQL Editor to ensure the table, photo field, and access grants are available.

Announcements created from **Admin → Announcements** are published to Supabase and displayed on the public announcements page. Run `supabase/migrations/008_announcements_permissions.sql` in the Supabase SQL Editor to create the table if needed and grant public reads and authenticated inserts. Run `supabase/migrations/015_announcement_edit_permissions.sql` to grant the server access needed to edit announcements.

The admin overview loads live counts from Mass schedules, priests, events, announcements, readings, and contact messages. Run `supabase/migrations/009_dashboard_read_permissions.sql` to grant the server read access needed for dashboard totals.

Edit the public **About Us** page from **Admin → Website Settings → About Us page**. The introduction, history, mission, vision, welcome message, patron saint, feast day, diocese, and deanery are saved in parish settings. Run `supabase/migrations/010_about_page_content.sql` in the Supabase SQL Editor to add/ensure the required fields.

Contact form messages are saved to Supabase and shown to administrators. Run `supabase/migrations/011_contact_message_permissions.sql` to grant the server-only insert/read privileges needed for message storage and in-app notification creation.

The **Admin → Site Visitors** page records page visits only for authenticated Supabase accounts. It stores account email, page path, and visit time; anonymous visits, IP addresses, and device identifiers are not collected. Run `supabase/migrations/012_signed_in_site_visits.sql` to create the private visit log.

## Configure

1. Create a Supabase project and obtain its URL and keys.
2. Copy `.env.example` to `.env.local` and provide the real values.
3. Run the SQL files in `supabase/migrations` in numeric order in the Supabase SQL Editor.
4. Configure Cloudinary with a cloud name and API credentials.
5. Create the initial authenticated administrator in Supabase Authentication.
6. Never expose service-role or Cloudinary secret credentials in browser code.

## Run locally

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`. Public routes are available immediately; data-backed and authentication features require Supabase environment variables.
Create an administrator in **Supabase → Authentication → Users**, then sign in at `http://localhost:3000/login`. Admin routes redirect signed-out visitors to the login page.

## Database

```powershell
npx prisma generate
npx prisma migrate deploy
npm run build
npm start
```

The Prisma schema is in `prisma/schema.prisma`. The Supabase SQL migration creates the initial public tables and row-level security policies.

## Deploy

- Import the project into Vercel.
- Add all environment variables from `.env.example`.
- Configure Supabase auth redirect URLs for the Vercel/custom domain.
- Add a custom domain and enable HTTPS.
- Enable Supabase backups or Point-in-Time Recovery before production use.
