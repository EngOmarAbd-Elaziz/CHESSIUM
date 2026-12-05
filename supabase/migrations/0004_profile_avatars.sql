-- Persist the current public avatar path so the app can safely replace it.
-- The path is writable only by the server route after an authenticated upload.
ALTER TABLE public."User"
  ADD COLUMN IF NOT EXISTS "avatarStoragePath" text;

GRANT SELECT ("avatarStoragePath") ON TABLE public."User" TO authenticated;
