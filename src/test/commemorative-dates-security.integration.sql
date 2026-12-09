-- Run: psql -v ON_ERROR_STOP=1 -f src/test/commemorative-dates-security.integration.sql
-- Read-only catalog regression: the managed session cannot impersonate users.
BEGIN;
CREATE FUNCTION pg_temp.assert_dates_access(ok boolean, rule text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'Security regression: %', rule; END IF;
  RAISE NOTICE 'PASS: %', rule;
END $$;

SELECT pg_temp.assert_dates_access(
  count(*) = 1 AND bool_and(
    roles = ARRAY['authenticated']::name[]
    AND qual = 'has_project_access(auth.uid(), project_id)'
  ), 'Only authenticated project-authorized readers have a SELECT policy'
) FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'commemorative_dates' AND cmd IN ('SELECT', 'ALL');

ROLLBACK;