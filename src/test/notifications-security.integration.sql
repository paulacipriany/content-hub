-- Read-only notification access regression checks; no records are changed.
-- Run: psql -v ON_ERROR_STOP=1 -f src/test/notifications-security.integration.sql
BEGIN;
CREATE FUNCTION pg_temp.notification_assert(ok boolean, rule text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'Notification regression: %', rule; END IF;
  RAISE NOTICE 'PASS: %', rule;
END $$;

SELECT pg_temp.notification_assert(
  count(*) = 4 AND bool_and(roles = ARRAY['authenticated']::name[]),
  'notifications: four authenticated-only policies'
)
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'notifications';

SELECT pg_temp.notification_assert(
  count(*) = 3 AND bool_and(regexp_replace(qual, '\\s+', '', 'g') = '((selectauth.uid()asuid)=user_id)'),
  'notifications: read, update and delete are restricted to the recipient'
)
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'notifications' AND cmd IN ('SELECT', 'UPDATE', 'DELETE');

SELECT pg_temp.notification_assert(
  count(*) = 1
    AND bool_and(with_check LIKE '%has_project_access%')
    AND bool_and(with_check LIKE '%has_project_access(notifications.user_id%'),
  'notifications: sender and recipient must have access to the content project'
)
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'notifications' AND cmd = 'INSERT';

SELECT pg_temp.notification_assert(
  count(*) = 1 AND bool_and(regexp_replace(with_check, '\\s+', '', 'g') = '((selectauth.uid()asuid)=user_id)'),
  'notifications: updates cannot transfer ownership'
)
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'notifications' AND cmd = 'UPDATE';

SELECT pg_temp.notification_assert(
  count(*) = 1 AND bool_and(column_name = 'read' AND privilege_type = 'UPDATE'),
  'notifications: authenticated users can update only the read state'
)
FROM information_schema.column_privileges
WHERE table_schema = 'public' AND table_name = 'notifications' AND grantee = 'authenticated';

SELECT pg_temp.notification_assert(
  count(*) = 1,
  'notifications: realtime publication is enabled'
)
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notifications';

ROLLBACK;
