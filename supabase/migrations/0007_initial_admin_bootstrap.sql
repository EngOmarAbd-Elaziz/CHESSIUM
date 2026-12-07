-- Bootstrap initial platform owner role for the verified admin email.
-- Safe & idempotent: only updates an existing confirmed auth.users record
-- without inventing any UUID or weakening RLS/server-side role checks.

UPDATE public."User" AS u
SET "role" = 'owner'
FROM auth.users AS a
WHERE u."authUserId" = a.id
  AND LOWER(a.email) = 'omar.abdelaziz.gamedev@gmail.com'
  AND a.email_confirmed_at IS NOT NULL
  AND u."role" <> 'owner';
