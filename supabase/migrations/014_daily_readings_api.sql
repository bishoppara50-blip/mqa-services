alter table public."LiturgicalReading"
  add column if not exists "sourceLink" text,
  add column if not exists "sourceType" text not null default 'manual',
  add column if not exists "contentType" text not null default 'text';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'LiturgicalReading_sourceType_check'
      and conrelid = 'public."LiturgicalReading"'::regclass
  ) then
    alter table public."LiturgicalReading"
      add constraint "LiturgicalReading_sourceType_check"
      check ("sourceType" in ('api', 'manual'));
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'LiturgicalReading_contentType_check'
      and conrelid = 'public."LiturgicalReading"'::regclass
  ) then
    alter table public."LiturgicalReading"
      add constraint "LiturgicalReading_contentType_check"
      check ("contentType" in ('references', 'text'));
  end if;
end
$$;

notify pgrst, 'reload schema';
