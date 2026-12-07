-- Repair Auth-to-User trigger synchronization, backfill missing Google/OAuth
-- accounts into public."User", and idempotently bootstrap the owner role for
-- omar.abdelaziz.gamedev@gmail.com.
-- Safe to re-run multiple times; preserves all existing user rows and roles.

CREATE OR REPLACE FUNCTION public.chessium_sync_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email text;
  v_name text;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.email IS NOT DISTINCT FROM OLD.email THEN
    RETURN NEW;
  END IF;

  v_email := LOWER(TRIM(COALESCE(NEW.email, '')));
  IF v_email = '' THEN
    RETURN NEW;
  END IF;

  v_name := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'name', NEW.raw_user_meta_data ->> 'full_name', '')), '');

  -- If a legacy User row already exists for this email without authUserId, link it safely.
  UPDATE public."User"
  SET "authUserId" = NEW.id,
      "updatedAt" = now()
  WHERE LOWER("email") = v_email
    AND "authUserId" IS NULL;

  INSERT INTO public."User" ("id", "authUserId", "email", "name", "privateAccountId", "createdAt", "updatedAt")
  VALUES (
    'auth_' || NEW.id::text,
    NEW.id,
    v_email,
    v_name,
    'acc_' || replace(gen_random_uuid()::text, '-', ''),
    COALESCE(NEW.created_at, now()),
    now()
  )
  ON CONFLICT ("authUserId") DO UPDATE
    SET "email" = EXCLUDED."email",
        "updatedAt" = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS chessium_sync_auth_user_trigger ON auth.users;
CREATE TRIGGER chessium_sync_auth_user_trigger
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.chessium_sync_auth_user();

REVOKE ALL ON FUNCTION public.chessium_sync_auth_user() FROM PUBLIC, anon, authenticated;

-- Link any existing email-matching User rows that lack authUserId
UPDATE public."User" AS u
SET "authUserId" = au.id,
    "updatedAt" = now()
FROM auth.users AS au
WHERE LOWER(u."email") = LOWER(au.email)
  AND u."authUserId" IS NULL;

-- Backfill any Auth users still missing from public."User"
INSERT INTO public."User" ("id", "authUserId", "email", "name", "privateAccountId", "createdAt", "updatedAt")
SELECT
  'auth_' || au.id::text,
  au.id,
  LOWER(TRIM(au.email)),
  NULLIF(TRIM(COALESCE(au.raw_user_meta_data ->> 'name', au.raw_user_meta_data ->> 'full_name', '')), ''),
  'acc_' || replace(gen_random_uuid()::text, '-', ''),
  COALESCE(au.created_at, now()),
  now()
FROM auth.users AS au
WHERE au.email IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public."User" u WHERE u."authUserId" = au.id)
  AND NOT EXISTS (SELECT 1 FROM public."User" u WHERE LOWER(u."email") = LOWER(au.email));

-- Idempotent owner bootstrap for the verified initial admin account
UPDATE public."User" AS u
SET "role" = 'owner',
    "updatedAt" = now()
FROM auth.users AS au
WHERE u."authUserId" = au.id
  AND LOWER(au.email) = 'omar.abdelaziz.gamedev@gmail.com'
  AND au.email_confirmed_at IS NOT NULL
  AND u."role" <> 'owner';
