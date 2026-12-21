create table if not exists public."Priest" (
  "id" text primary key,
  "fullName" text not null,
  "position" text not null,
  "title" text,
  "photoUrl" text,
  "biography" text,
  "ordination" text,
  "responsibilities" text,
  "publicEmail" text,
  "publicPhone" text,
  "available" boolean not null default true,
  "active" boolean not null default true,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."MassLocation" (
  "id" text primary key,
  "name" text not null,
  "address" text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."MassSchedule" (
  "id" text primary key default gen_random_uuid()::text,
  "date" timestamptz not null,
  "endDate" timestamptz,
  "startTime" text not null,
  "endTime" text not null,
  "category" text not null,
  "language" text not null default 'English',
  "description" text,
  "notes" text,
  "published" boolean not null default false,
  "locationId" text references public."MassLocation"("id"),
  "priestId" text references public."Priest"("id"),
  "recurrence" text,
  "createdById" text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."LiturgicalReading" (
  "id" text primary key default gen_random_uuid()::text,
  "date" timestamptz not null unique,
  "season" text not null,
  "liturgicalColor" text,
  "liturgicalYear" text,
  "celebration" text,
  "firstReading" text,
  "psalm" text,
  "secondReading" text,
  "acclamation" text,
  "gospel" text,
  "reflection" text,
  "saintOfTheDay" text,
  "source" text,
  "attribution" text,
  "published" boolean not null default false,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."Announcement" (
  "id" text primary key default gen_random_uuid()::text,
  "title" text not null,
  "description" text not null,
  "imageUrl" text,
  "category" text not null,
  "priority" text not null default 'NORMAL',
  "featured" boolean not null default false,
  "publishAt" timestamptz,
  "expiresAt" timestamptz,
  "status" text not null default 'DRAFT',
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."Event" (
  "id" text primary key default gen_random_uuid()::text,
  "title" text not null,
  "description" text not null,
  "startDate" timestamptz not null,
  "endDate" timestamptz,
  "startTime" text,
  "endTime" text,
  "venue" text,
  "posterUrl" text,
  "organizer" text,
  "contact" text,
  "registrationUrl" text,
  "featured" boolean not null default false,
  "status" text not null default 'DRAFT',
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."ContactMessage" (
  "id" text primary key default gen_random_uuid()::text,
  "name" text not null,
  "email" text not null,
  "phone" text,
  "subject" text,
  "message" text not null,
  "read" boolean not null default false,
  "createdAt" timestamptz not null default now()
);

create table if not exists public."Notification" (
  "id" text primary key default gen_random_uuid()::text,
  "type" text not null,
  "title" text not null,
  "message" text not null,
  "read" boolean not null default false,
  "userId" text,
  "createdAt" timestamptz not null default now()
);

create table if not exists public."ParishSettings" (
  "id" text primary key default 'parish',
  "name" text not null default 'Catholic Parish',
  "logoUrl" text,
  "address" text,
  "diocese" text,
  "deanery" text,
  "phone" text,
  "email" text,
  "description" text,
  "mission" text,
  "vision" text,
  "welcomeMessage" text,
  "history" text,
  "patronSaint" text,
  "feastDay" text,
  "mapsUrl" text,
  "socialLinks" jsonb,
  "officeHours" text,
  "footerText" text,
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."AuditLog" (
  "id" text primary key default gen_random_uuid()::text,
  "actorId" text,
  "action" text not null,
  "entity" text not null,
  "entityId" text,
  "metadata" jsonb,
  "createdAt" timestamptz not null default now()
);

create index if not exists "MassSchedule_date_published_idx" on public."MassSchedule" ("date", "published");
create index if not exists "MassSchedule_priest_date_idx" on public."MassSchedule" ("priestId", "date");
alter table public."MassSchedule" enable row level security;
alter table public."Priest" enable row level security;
alter table public."LiturgicalReading" enable row level security;
alter table public."Announcement" enable row level security;
alter table public."Event" enable row level security;
alter table public."ContactMessage" enable row level security;

create policy "Published public masses" on public."MassSchedule" for select using ("published" = true);
create policy "Public active priests" on public."Priest" for select using ("active" = true);
create policy "Published readings" on public."LiturgicalReading" for select using ("published" = true);
create policy "Published announcements" on public."Announcement" for select using ("status" = 'PUBLISHED');
create policy "Published events" on public."Event" for select using ("status" = 'PUBLISHED');
