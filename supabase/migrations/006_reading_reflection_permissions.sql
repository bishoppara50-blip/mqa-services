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

alter table public."LiturgicalReading"
  add column if not exists "reflection" text;

alter table public."LiturgicalReading" enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'LiturgicalReading'
      and policyname = 'Published readings'
  ) then
    create policy "Published readings"
      on public."LiturgicalReading"
      for select
      using ("published" = true);
  end if;
end
$$;

grant select on table public."LiturgicalReading" to anon, authenticated;
grant select, insert, update on table public."LiturgicalReading" to service_role;

notify pgrst, 'reload schema';
