alter table public."ParishSettings"
  add column if not exists "churchBankName" text not null default 'Polaris Bank',
  add column if not exists "churchAccountNumber" text not null default '1770783871',
  add column if not exists "churchAccountName" text not null default 'Mary Queen of Angels church',
  add column if not exists "harvestBankName" text not null default 'Polaris Bank',
  add column if not exists "harvestAccountNumber" text not null default '1770783912',
  add column if not exists "harvestAccountName" text not null default 'Mary Queen of Angels Harvest Account';

insert into public."ParishSettings" (
  "id",
  "name",
  "churchBankName",
  "churchAccountNumber",
  "churchAccountName",
  "harvestBankName",
  "harvestAccountNumber",
  "harvestAccountName"
)
values (
  'parish',
  'Mary Queen of Angels'' Parish, Akure',
  'Polaris Bank',
  '1770783871',
  'Mary Queen of Angels church',
  'Polaris Bank',
  '1770783912',
  'Mary Queen of Angels Harvest Account'
)
on conflict ("id") do update
set
  "name" = excluded."name",
  "churchBankName" = excluded."churchBankName",
  "churchAccountNumber" = excluded."churchAccountNumber",
  "churchAccountName" = excluded."churchAccountName",
  "harvestBankName" = excluded."harvestBankName",
  "harvestAccountNumber" = excluded."harvestAccountNumber",
  "harvestAccountName" = excluded."harvestAccountName";

notify pgrst, 'reload schema';
