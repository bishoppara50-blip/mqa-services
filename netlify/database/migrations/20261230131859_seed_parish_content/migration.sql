-- Preserve the regular Mass times previously listed on the public Mass page.
INSERT INTO "mass_schedules"
  ("id", "days", "start_time", "end_time", "category", "language", "notes", "published")
VALUES
  ('regular-sunday-early', ARRAY[0]::smallint[], '06:00', '07:30', 'Sunday Mass', 'English', NULL, true),
  ('regular-sunday-second', ARRAY[0]::smallint[], '07:30', '10:00', 'Sunday Mass', 'English', NULL, true),
  ('regular-sunday-yoruba', ARRAY[0]::smallint[], '10:00', '12:30', 'Sunday Mass', 'Yorùbá', NULL, true),
  ('regular-weekday-morning', ARRAY[1,2,3,4,5,6]::smallint[], '06:00', '06:45', 'Weekday Morning Mass', '', NULL, true),
  ('regular-weekday-midday', ARRAY[1,2,3,4,5]::smallint[], '12:15', '12:50', 'Weekday Midday Mass', '',
   'Only Morning Mass will be celebrated every last Wednesday of the Month. There will be no Midday Mass on that day as the Priests will be unavoidably absent to attend Recollection.', true);

-- Keep the existing parish administrator eligible to manage this content.
INSERT INTO "content_administrators" ("user_id") VALUES ('aa53b2a0-2522-4636-9c3a-4be664aeccb8');
