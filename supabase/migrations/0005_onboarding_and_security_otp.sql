-- Add onboarding state, initial Account ID delivery tracking, and server-only
-- SecurityOtp storage for change-email and forgot-password OTP flows.
-- Run after 0004. Preserves all existing user records.

ALTER TABLE public."User"
  ADD COLUMN IF NOT EXISTS "onboardingCompleted" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "accountIdInitialSentAt" timestamptz,
  ADD COLUMN IF NOT EXISTS "displayName" text,
  ADD COLUMN IF NOT EXISTS "username" text,
  ADD COLUMN IF NOT EXISTS "bio" text,
  ADD COLUMN IF NOT EXISTS "passwordSet" boolean NOT NULL DEFAULT false;

-- Existing users who were created before this migration are marked completed
-- so they are not forced through new-user onboarding.
UPDATE public."User"
SET "onboardingCompleted" = true
WHERE "onboardingCompleted" = false
  AND ("accountIdLastSentAt" IS NOT NULL OR "createdAt" < now() - interval '1 minute');

GRANT SELECT (
  "onboardingCompleted",
  "accountIdInitialSentAt",
  "displayName",
  "username",
  "bio",
  "passwordSet"
) ON TABLE public."User" TO authenticated;

CREATE TABLE IF NOT EXISTS public."SecurityOtp" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "authUserId" uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  "purpose" text NOT NULL CHECK ("purpose" IN ('change-email', 'forgot-password')),
  "targetEmail" text NOT NULL,
  "codeHash" text NOT NULL,
  "attempts" integer NOT NULL DEFAULT 0,
  "maxAttempts" integer NOT NULL DEFAULT 5,
  "expiresAt" timestamptz NOT NULL,
  "consumedAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "SecurityOtp_authUserId_purpose_idx"
  ON public."SecurityOtp"("authUserId", "purpose", "createdAt" DESC);

ALTER TABLE public."SecurityOtp" ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies on SecurityOtp: accessed strictly server-side.
