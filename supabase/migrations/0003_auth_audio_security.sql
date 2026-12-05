-- Add the Supabase Auth identity bridge, trusted roles, account-ID delivery
-- cooldown state, audio metadata, and fail-closed owner policies.
-- Run only after 0001 and 0002. No existing user data is dropped.

ALTER TABLE public."User"
  ADD COLUMN IF NOT EXISTS "authUserId" uuid,
  ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'user',
  ADD COLUMN IF NOT EXISTS "privateAccountId" text,
  ADD COLUMN IF NOT EXISTS "accountIdLastSentAt" timestamptz,
  ADD COLUMN IF NOT EXISTS "accountIdRequestPendingUntil" timestamptz;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='User_role_check' AND conrelid='public."User"'::regclass) THEN
    ALTER TABLE public."User" ADD CONSTRAINT "User_role_check" CHECK ("role" IN ('user', 'owner'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='User_authUserId_fkey' AND conrelid='public."User"'::regclass) THEN
    ALTER TABLE public."User" ADD CONSTRAINT "User_authUserId_fkey"
      FOREIGN KEY ("authUserId") REFERENCES auth.users(id) ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END;
$$;

-- Account IDs must never be selectable through the client API. Profile
-- ownership is row-level; this column grant limits which fields are readable.
REVOKE SELECT ON TABLE public."User" FROM anon, authenticated;
GRANT SELECT ("id", "authUserId", "role", "accountIdLastSentAt") ON TABLE public."User" TO authenticated;

CREATE UNIQUE INDEX IF NOT EXISTS "User_authUserId_key" ON public."User"("authUserId");
CREATE UNIQUE INDEX IF NOT EXISTS "User_privateAccountId_key" ON public."User"("privateAccountId") WHERE "privateAccountId" IS NOT NULL;

-- The auth trigger is the only public account bootstrap path. app_metadata and
-- user_metadata are never consulted for the trusted role.
CREATE OR REPLACE FUNCTION public.chessium_sync_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.email IS NOT DISTINCT FROM OLD.email THEN
    RETURN NEW;
  END IF;

  INSERT INTO public."User" ("id", "authUserId", "email", "name", "privateAccountId", "createdAt", "updatedAt")
  VALUES (
    'auth_' || NEW.id::text,
    NEW.id,
    NEW.email,
    NULLIF(NEW.raw_user_meta_data ->> 'name', ''),
    'acc_' || replace(gen_random_uuid()::text, '-', ''),
    COALESCE(NEW.created_at, now()),
    now()
  )
  ON CONFLICT ("authUserId") DO UPDATE
    SET "email" = EXCLUDED."email", "updatedAt" = now();
  RETURN NEW;
END;
$$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='chessium_sync_auth_user_trigger' AND tgrelid='auth.users'::regclass AND NOT tgisinternal) THEN
    CREATE TRIGGER chessium_sync_auth_user_trigger
      AFTER INSERT OR UPDATE ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.chessium_sync_auth_user();
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.chessium_sync_auth_user() FROM PUBLIC, anon, authenticated;

-- Backfill links for Auth accounts that existed before this migration.
INSERT INTO public."User" ("id", "authUserId", "email", "name", "privateAccountId", "createdAt", "updatedAt")
SELECT 'auth_' || au.id::text, au.id, au.email,
       NULLIF(au.raw_user_meta_data ->> 'name', ''),
       'acc_' || replace(gen_random_uuid()::text, '-', ''),
       COALESCE(au.created_at, now()), now()
FROM auth.users au
WHERE NOT EXISTS (SELECT 1 FROM public."User" u WHERE u."authUserId" = au.id)
  AND NOT EXISTS (SELECT 1 FROM public."User" u WHERE u."email" = au.email);

CREATE TABLE IF NOT EXISTS public."AudioAsset" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "ownerId" text NOT NULL,
  "storagePath" text NOT NULL UNIQUE,
  "filename" text NOT NULL,
  "mimeType" text NOT NULL,
  "sizeBytes" integer NOT NULL CHECK ("sizeBytes" > 0 AND "sizeBytes" <= 20971520),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "AudioAsset_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "AudioAsset_ownerId_key" ON public."AudioAsset"("ownerId");
ALTER TABLE public."AudioAsset" ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.chessium_current_profile_id()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT u."id" FROM public."User" u WHERE u."authUserId" = (SELECT auth.uid()) LIMIT 1 $$;

CREATE OR REPLACE FUNCTION public.chessium_is_owner()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public."User" u WHERE u."authUserId" = (SELECT auth.uid()) AND u."role" = 'owner') $$;

-- Users with a verified TOTP factor must have an AAL2 token before private
-- table or private Storage policies allow access. Users without MFA can sign
-- in at the provider's normal AAL1 level.
CREATE OR REPLACE FUNCTION public.chessium_mfa_satisfied()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT COALESCE((SELECT auth.jwt() ->> 'aal' = 'aal2'), false)
     OR NOT EXISTS (
       SELECT 1 FROM auth.mfa_factors f
       WHERE f.user_id = (SELECT auth.uid()) AND f.status = 'verified'
     )
$$;

CREATE OR REPLACE FUNCTION public.chessium_can_access_book(p_book_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public."Book" b WHERE b."id" = p_book_id AND (b."ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner())) $$;

CREATE OR REPLACE FUNCTION public.chessium_can_access_page(p_page_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public."Page" p WHERE p."id" = p_page_id AND public.chessium_can_access_book(p."bookId")) $$;

CREATE OR REPLACE FUNCTION public.chessium_can_access_section(p_section_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public."LearningSection" s WHERE s."id" = p_section_id AND (s."ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner())) $$;

REVOKE ALL ON FUNCTION public.chessium_current_profile_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.chessium_is_owner() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.chessium_mfa_satisfied() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.chessium_can_access_book(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.chessium_can_access_page(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.chessium_can_access_section(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chessium_current_profile_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.chessium_is_owner() TO authenticated;
GRANT EXECUTE ON FUNCTION public.chessium_mfa_satisfied() TO authenticated;
GRANT EXECUTE ON FUNCTION public.chessium_can_access_book(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.chessium_can_access_page(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.chessium_can_access_section(text) TO authenticated;

-- User profile writes and role changes remain server-controlled. Users can
-- read their own profile; owner-only administration is checked from the DB.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='User' AND policyname='chessium_user_read_own') THEN
    CREATE POLICY "chessium_user_read_own" ON public."User" FOR SELECT TO authenticated
      USING (public.chessium_mfa_satisfied() AND ("authUserId" = (SELECT auth.uid()) OR public.chessium_is_owner()));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='Template' AND policyname='chessium_template_read') THEN
    CREATE POLICY "chessium_template_read" ON public."Template" FOR SELECT TO authenticated, anon USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='Book' AND policyname='chessium_book_owner_all') THEN
    CREATE POLICY "chessium_book_owner_all" ON public."Book" FOR ALL TO authenticated
      USING (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()))
      WITH CHECK (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='Page' AND policyname='chessium_page_owner_all') THEN
    CREATE POLICY "chessium_page_owner_all" ON public."Page" FOR ALL TO authenticated
      USING (public.chessium_mfa_satisfied() AND public.chessium_can_access_book("bookId")) WITH CHECK (public.chessium_mfa_satisfied() AND public.chessium_can_access_book("bookId"));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='PageElement' AND policyname='chessium_page_element_owner_all') THEN
    CREATE POLICY "chessium_page_element_owner_all" ON public."PageElement" FOR ALL TO authenticated
      USING (public.chessium_mfa_satisfied() AND public.chessium_can_access_page("pageId")) WITH CHECK (public.chessium_mfa_satisfied() AND public.chessium_can_access_page("pageId"));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='ChessPosition' AND policyname='chessium_position_owner_all') THEN
    CREATE POLICY "chessium_position_owner_all" ON public."ChessPosition" FOR ALL TO authenticated
      USING (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()))
      WITH CHECK (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='ChessGame' AND policyname='chessium_game_owner_all') THEN
    CREATE POLICY "chessium_game_owner_all" ON public."ChessGame" FOR ALL TO authenticated
      USING (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()))
      WITH CHECK (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='Collection' AND policyname='chessium_collection_owner_all') THEN
    CREATE POLICY "chessium_collection_owner_all" ON public."Collection" FOR ALL TO authenticated
      USING (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()))
      WITH CHECK (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='Resource' AND policyname='chessium_resource_owner_all') THEN
    CREATE POLICY "chessium_resource_owner_all" ON public."Resource" FOR ALL TO authenticated
      USING (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()))
      WITH CHECK (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='LearningSection' AND policyname='chessium_learning_section_owner_all') THEN
    CREATE POLICY "chessium_learning_section_owner_all" ON public."LearningSection" FOR ALL TO authenticated
      USING (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()))
      WITH CHECK (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='LearningLesson' AND policyname='chessium_learning_lesson_owner_all') THEN
    CREATE POLICY "chessium_learning_lesson_owner_all" ON public."LearningLesson" FOR ALL TO authenticated
      USING (public.chessium_mfa_satisfied() AND public.chessium_can_access_section("sectionId")) WITH CHECK (public.chessium_mfa_satisfied() AND public.chessium_can_access_section("sectionId"));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='Asset' AND policyname='chessium_asset_owner_all') THEN
    CREATE POLICY "chessium_asset_owner_all" ON public."Asset" FOR ALL TO authenticated
      USING (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()))
      WITH CHECK (public.chessium_mfa_satisfied() AND ("ownerId" = public.chessium_current_profile_id() OR public.chessium_is_owner()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='AudioAsset' AND policyname='chessium_audio_owner_all') THEN
    CREATE POLICY "chessium_audio_owner_all" ON public."AudioAsset" FOR ALL TO authenticated
      USING (public.chessium_mfa_satisfied() AND "ownerId" = public.chessium_current_profile_id())
      WITH CHECK (public.chessium_mfa_satisfied() AND "ownerId" = public.chessium_current_profile_id());
  END IF;
END;
$$;

-- Tighten the named Storage policies created by 0002 as well. Public avatar
-- reads remain public; all authenticated writes and private bucket operations
-- require AAL2 when the account has an enrolled TOTP factor.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_avatars_insert_own') THEN
    ALTER POLICY "chessium_avatars_insert_own" ON storage.objects WITH CHECK (
      public.chessium_mfa_satisfied() AND bucket_id='avatars' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
    );
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_avatars_update_own') THEN
    ALTER POLICY "chessium_avatars_update_own" ON storage.objects USING (
      public.chessium_mfa_satisfied() AND bucket_id='avatars' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
    ) WITH CHECK (
      public.chessium_mfa_satisfied() AND bucket_id='avatars' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
    );
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_avatars_delete_own') THEN
    ALTER POLICY "chessium_avatars_delete_own" ON storage.objects USING (
      public.chessium_mfa_satisfied() AND bucket_id='avatars' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
    );
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_personal_assets_select_own') THEN
    ALTER POLICY "chessium_personal_assets_select_own" ON storage.objects USING (
      public.chessium_mfa_satisfied() AND bucket_id='personal-assets' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
    );
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_personal_assets_insert_own') THEN
    ALTER POLICY "chessium_personal_assets_insert_own" ON storage.objects WITH CHECK (
      public.chessium_mfa_satisfied() AND bucket_id='personal-assets' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
    );
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_personal_assets_update_own') THEN
    ALTER POLICY "chessium_personal_assets_update_own" ON storage.objects USING (
      public.chessium_mfa_satisfied() AND bucket_id='personal-assets' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
    ) WITH CHECK (
      public.chessium_mfa_satisfied() AND bucket_id='personal-assets' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
    );
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_personal_assets_delete_own') THEN
    ALTER POLICY "chessium_personal_assets_delete_own" ON storage.objects USING (
      public.chessium_mfa_satisfied() AND bucket_id='personal-assets' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
    );
  END IF;
END;
$$;

-- A short-lived pending lock prevents concurrent email sends from bypassing
-- the 30-day cooldown. The success timestamp is written only after delivery.
CREATE OR REPLACE FUNCTION public.chessium_begin_account_id_email(p_auth_user_id uuid)
RETURNS TABLE(account_email text, account_id text)
LANGUAGE sql SECURITY DEFINER SET search_path = ''
AS $$
  UPDATE public."User" u
  SET "accountIdRequestPendingUntil" = now() + interval '5 minutes'
  WHERE u."authUserId" = p_auth_user_id
    AND (u."accountIdLastSentAt" IS NULL OR u."accountIdLastSentAt" <= now() - interval '30 days')
    AND (u."accountIdRequestPendingUntil" IS NULL OR u."accountIdRequestPendingUntil" < now())
  RETURNING u."email", u."privateAccountId"
$$;

CREATE OR REPLACE FUNCTION public.chessium_finish_account_id_email(p_auth_user_id uuid, p_sent boolean)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE sent_at timestamptz;
BEGIN
  UPDATE public."User"
  SET "accountIdLastSentAt" = CASE WHEN p_sent THEN now() ELSE "accountIdLastSentAt" END,
      "accountIdRequestPendingUntil" = NULL
  WHERE "authUserId" = p_auth_user_id
  RETURNING "accountIdLastSentAt" INTO sent_at;
  RETURN sent_at;
END;
$$;
REVOKE ALL ON FUNCTION public.chessium_begin_account_id_email(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.chessium_finish_account_id_email(uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.chessium_begin_account_id_email(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.chessium_finish_account_id_email(uuid, boolean) TO service_role;
