alter table public."ParishSettings"
  add column if not exists "aboutTitle" text not null default 'Our Parish',
  add column if not exists "description" text,
  add column if not exists "history" text,
  add column if not exists "mission" text,
  add column if not exists "vision" text,
  add column if not exists "patronSaint" text,
  add column if not exists "feastDay" text,
  add column if not exists "deanery" text;

notify pgrst, 'reload schema';
