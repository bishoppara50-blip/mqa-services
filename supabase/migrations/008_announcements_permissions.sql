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

alter table public."Announcement" enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'Announcement'
      and policyname = 'Published announcements'
  ) then
    create policy "Published announcements"
      on public."Announcement"
      for select
      using ("status" = 'PUBLISHED');
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'Announcement'
      and policyname = 'Authenticated users can create announcements'
  ) then
    create policy "Authenticated users can create announcements"
      on public."Announcement"
      for insert
      to authenticated
      with check (auth.uid() is not null);
  end if;
end
$$;

grant select on table public."Announcement" to anon, authenticated;
grant insert on table public."Announcement" to authenticated;

notify pgrst, 'reload schema';
