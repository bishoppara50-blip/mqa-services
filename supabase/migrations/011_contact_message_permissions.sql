grant select, insert, update on table public."ContactMessage" to service_role;
grant insert on table public."Notification" to service_role;

notify pgrst, 'reload schema';
