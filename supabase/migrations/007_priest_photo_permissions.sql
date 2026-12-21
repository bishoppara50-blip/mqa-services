create table if not exists public."Priest" (
  "id" text primary key,
  "fullName" text not null,
  "title" text,
  "position" text not null,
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

alter table public."Priest"
  add column if not exists "photoUrl" text;

alter table public."Priest" enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'Priest'
      and policyname = 'Public active priests'
  ) then
    create policy "Public active priests"
      on public."Priest"
      for select
      using ("active" = true);
  end if;
end
$$;

grant select on table public."Priest" to anon, authenticated;
grant select, insert, update on table public."Priest" to service_role;

notify pgrst, 'reload schema';
