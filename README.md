# Catholic Parish Connect

Next.js, Tailwind CSS, Netlify Database, Supabase and Cloudinary application for parish operations.

The parish logo can be uploaded from **Admin → Website Settings**. JPG, PNG, and WebP files up to 5 MB are uploaded to Cloudinary; the resulting URL is saved in `ParishSettings.logoUrl` and shown in the public header.

The large homepage hero image can also be replaced from **Admin → Website Settings → Homepage church image**. Apply `supabase/migrations/004_homepage_hero_image.sql` in the Supabase SQL Editor before using this setting; the uploaded image is saved in `ParishSettings.heroImageUrl`.

The public homepage and footer share the parish tagline.

The public name is **Mary Queen of Angels' Parish, Akure**. Church and Harvest bank details are displayed in the footer and are editable under **Admin → Website Settings → Public bank accounts**. Run `supabase/migrations/013_parish_branding_and_accounts.sql` to save the requested name and account details and create their settings columns.

The saved parish email, phone, and address appear in the public footer and Contact page. A theme toggle switches the public site and admin dashboard between light and dark modes and remembers the choice in the browser; the back-to-top button appears after scrolling down.

Daily Mass readings are fetched from the [Universalis Africa–Nigeria calendar](https://universalis.com/africa.nigeria/mass.htm). The date picker starts on the current date in Africa/Lagos. Some dates fall outside the Universalis website preview, and some psalm texts are withheld by the source. Published parish reflections are displayed alongside the Universalis readings.

Run `supabase/migrations/006_reading_reflection_permissions.sql` for the readings table and `supabase/migrations/014_daily_readings_api.sql` to add source tracking, source links, and reference/text formatting. Existing readings are preserved and marked manual by the new migration.

Priest profiles and photographs can be added or edited from **Admin → Priests & Clergy** and are displayed on the public clergy page. Run `supabase/migrations/007_priest_photo_permissions.sql` in the Supabase SQL Editor to ensure the table, photo field, and access grants are available.

Netlify Database stores announcements and Mass schedules. Deploy migrations seed the regular Mass times, and the first request imports existing Supabase announcements and schedules in a single transaction. The public pages and admin tools use those same records.

The admin overview loads live counts from Mass schedules, priests, events, announcements, readings, and contact messages. Run `supabase/migrations/009_dashboard_read_permissions.sql` to grant the server read access needed for dashboard totals.

Edit the public **About Us** page from **Admin → Website Settings → About Us page**. The introduction, history, mission, vision, welcome message, patron saint, feast day, diocese, and deanery are saved in parish settings. Run `supabase/migrations/010_about_page_content.sql` in the Supabase SQL Editor to add/ensure the required fields.

Contact form messages are saved to Supabase and shown to administrators. Run `supabase/migrations/011_contact_message_permissions.sql` to grant the server-only insert/read privileges needed for message storage and in-app notification creation.

The **Admin → Site Visitors** page records page visits only for authenticated Supabase accounts. It stores account email, page path, and visit time; anonymous visits, IP addresses, and device identifiers are not collected. Run `supabase/migrations/012_signed_in_site_visits.sql` to create the private visit log.

## Configure

1. Create a Supabase project and obtain its URL and keys.
2. Copy `.env.example` to `.env.local` and provide the real values.
3. Run the SQL files in `supabase/migrations` in numeric order in the Supabase SQL Editor.
4. Configure Cloudinary with a cloud name and API credentials.
5. Create administrators in Supabase Authentication. For announcement and Mass schedule management, grant a trusted account role such as `CONTENT_ADMIN` through Supabase app metadata. The existing parish administrator is granted access by the data migration.
6. Never expose service-role or Cloudinary secret credentials in browser code.

## Run locally

Run `npm install`, then start the site with `netlify dev --port 8889`. Apply the Netlify Database migrations to the local database with `netlify db migrations apply` while the server is running. Leave any preview database URL unset locally so the CLI uses the development database.

Open `http://localhost:8889` or sign in at `http://localhost:8889/login`. The Supabase environment variables support administrator authentication and access to existing parish records.

## Deploy

Netlify builds the Next.js app and applies migrations from `netlify/database/migrations` to the database for the deploy. Keep Supabase authentication and Cloudinary settings configured for the deploy hostname.
