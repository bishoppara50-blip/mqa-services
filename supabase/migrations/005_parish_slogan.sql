alter table public."ParishSettings"
  add column if not exists "slogan" text;

update public."ParishSettings"
set "slogan" = 'Mary Queen, Where we pray, We love, and We care'
where "id" = 'parish'
  and coalesce("slogan", '') = '';
