-- Add show_friends_list privacy setting on User and server-enforced Friendship RLS.
-- Run after 0005. Preserves all existing user records (default true).

ALTER TABLE public."User"
  ADD COLUMN IF NOT EXISTS "showFriendsList" boolean NOT NULL DEFAULT true;

GRANT SELECT ("showFriendsList") ON TABLE public."User" TO authenticated;

CREATE TABLE IF NOT EXISTS public."Friendship" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" text NOT NULL REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "friendUserId" text NOT NULL REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "Friendship_user_friend_unique" UNIQUE ("userId", "friendUserId"),
  CONSTRAINT "Friendship_not_self" CHECK ("userId" <> "friendUserId")
);

CREATE INDEX IF NOT EXISTS "Friendship_userId_idx" ON public."Friendship"("userId");
CREATE INDEX IF NOT EXISTS "Friendship_friendUserId_idx" ON public."Friendship"("friendUserId");

ALTER TABLE public."Friendship" ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'Friendship' AND policyname = 'Friendship_select_privacy'
  ) THEN
    CREATE POLICY "Friendship_select_privacy" ON public."Friendship"
      FOR SELECT TO authenticated
      USING (
        public.chessium_mfa_satisfied()
        AND (
          "userId" = public.chessium_current_profile_id()
          OR public.chessium_is_owner()
          OR EXISTS (
            SELECT 1 FROM public."User" owner
            WHERE owner."id" = "Friendship"."userId"
              AND owner."showFriendsList" = true
          )
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'Friendship' AND policyname = 'Friendship_insert_owner'
  ) THEN
    CREATE POLICY "Friendship_insert_owner" ON public."Friendship"
      FOR INSERT TO authenticated
      WITH CHECK (
        public.chessium_mfa_satisfied()
        AND "userId" = public.chessium_current_profile_id()
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'Friendship' AND policyname = 'Friendship_delete_owner'
  ) THEN
    CREATE POLICY "Friendship_delete_owner" ON public."Friendship"
      FOR DELETE TO authenticated
      USING (
        public.chessium_mfa_satisfied()
        AND "userId" = public.chessium_current_profile_id()
      );
  END IF;
END;
$$;
