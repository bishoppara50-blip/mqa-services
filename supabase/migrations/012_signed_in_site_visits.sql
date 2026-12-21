create table if not exists public."SiteVisit" (
  "id" uuid primary key default gen_random_uuid(),
  "userId" uuid not null references auth.users(id) on delete cascade,
  "email" text not null,
  "pagePath" text not null,
  "visitedAt" timestamptz not null default now()
);

create index if not exists "SiteVisit_visitedAt_idx"
  on public."SiteVisit" ("visitedAt" desc);

create index if not exists "SiteVisit_userId_visitedAt_idx"
  on public."SiteVisit" ("userId", "visitedAt" desc);

alter table public."SiteVisit" enable row level security;

grant select, insert on table public."SiteVisit" to service_role;

notify pgrst, 'reload schema';
