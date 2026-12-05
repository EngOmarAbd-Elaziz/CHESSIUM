-- The avatars and personal-assets buckets should already exist. This adds
-- named policies only when absent; inspect existing policies before running,
-- since permissive PostgreSQL policies combine with OR.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_avatars_public_read') THEN
    CREATE POLICY "chessium_avatars_public_read" ON storage.objects FOR SELECT TO public USING (bucket_id='avatars');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_avatars_insert_own') THEN
    CREATE POLICY "chessium_avatars_insert_own" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='avatars' AND (storage.foldername(name))[1]=(select auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_avatars_update_own') THEN
    CREATE POLICY "chessium_avatars_update_own" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='avatars' AND (storage.foldername(name))[1]=(select auth.uid())::text) WITH CHECK (bucket_id='avatars' AND (storage.foldername(name))[1]=(select auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_avatars_delete_own') THEN
    CREATE POLICY "chessium_avatars_delete_own" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='avatars' AND (storage.foldername(name))[1]=(select auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_personal_assets_select_own') THEN
    CREATE POLICY "chessium_personal_assets_select_own" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='personal-assets' AND (storage.foldername(name))[1]=(select auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_personal_assets_insert_own') THEN
    CREATE POLICY "chessium_personal_assets_insert_own" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='personal-assets' AND (storage.foldername(name))[1]=(select auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_personal_assets_update_own') THEN
    CREATE POLICY "chessium_personal_assets_update_own" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='personal-assets' AND (storage.foldername(name))[1]=(select auth.uid())::text) WITH CHECK (bucket_id='personal-assets' AND (storage.foldername(name))[1]=(select auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='chessium_personal_assets_delete_own') THEN
    CREATE POLICY "chessium_personal_assets_delete_own" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='personal-assets' AND (storage.foldername(name))[1]=(select auth.uid())::text);
  END IF;
END;
$$;
