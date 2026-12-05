-- Baseline for prisma/schema.prisma. Prisma generates cuid() IDs and updates
-- @updatedAt fields, so IDs have no SQL default and updatedAt has no trigger.

CREATE TABLE IF NOT EXISTS public."User" (
  "id" text PRIMARY KEY, "email" text NOT NULL UNIQUE, "name" text,
  "locale" text NOT NULL DEFAULT 'en', "activeThemeId" text NOT NULL DEFAULT 'warm-ivory',
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" timestamptz(3) NOT NULL
);
CREATE TABLE IF NOT EXISTS public."Book" (
  "id" text PRIMARY KEY, "ownerId" text NOT NULL, "title" text NOT NULL, "subtitle" text,
  "description" text NOT NULL DEFAULT '', "author" text NOT NULL DEFAULT '',
  "coverColor" text NOT NULL DEFAULT '#1E2421', "coverAccent" text NOT NULL DEFAULT '#C59B43',
  "language" text NOT NULL DEFAULT 'en', "defaultOrientation" text NOT NULL DEFAULT 'portrait',
  "archived" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" timestamptz(3) NOT NULL,
  CONSTRAINT "Book_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS public."Page" (
  "id" text PRIMARY KEY, "bookId" text NOT NULL, "order" integer NOT NULL, "title" text NOT NULL,
  "orientation" text NOT NULL DEFAULT 'portrait', "backgroundColor" text NOT NULL DEFAULT '#FFFDF8',
  "showHeader" boolean NOT NULL DEFAULT true, "headerText" text NOT NULL DEFAULT '',
  "showFooter" boolean NOT NULL DEFAULT true, "footerText" text NOT NULL DEFAULT '',
  "showPageNumber" boolean NOT NULL DEFAULT true, "marginMm" integer NOT NULL DEFAULT 16,
  CONSTRAINT "Page_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES public."Book"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS public."PageElement" (
  "id" text PRIMARY KEY, "pageId" text NOT NULL, "type" text NOT NULL,
  "x" double precision NOT NULL, "y" double precision NOT NULL, "width" double precision NOT NULL,
  "height" double precision NOT NULL, "rotation" double precision NOT NULL DEFAULT 0,
  "zIndex" integer NOT NULL DEFAULT 1, "opacity" double precision NOT NULL DEFAULT 1,
  "locked" boolean NOT NULL DEFAULT false, "groupId" text, "payload" jsonb NOT NULL,
  CONSTRAINT "PageElement_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES public."Page"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS public."Template" (
  "id" text PRIMARY KEY, "slug" text NOT NULL UNIQUE, "titleEn" text NOT NULL, "titleAr" text NOT NULL,
  "category" text NOT NULL, "orientation" text NOT NULL DEFAULT 'portrait', "elements" jsonb NOT NULL,
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS public."ChessPosition" (
  "id" text PRIMARY KEY, "ownerId" text NOT NULL, "title" text NOT NULL, "description" text NOT NULL DEFAULT '',
  "fen" text NOT NULL, "pgn" text, "orientation" text NOT NULL DEFAULT 'white',
  "boardTheme" text NOT NULL DEFAULT 'sage', "pieceSet" text NOT NULL DEFAULT 'classic',
  "showCoordinates" boolean NOT NULL DEFAULT true, "arrows" jsonb NOT NULL, "annotations" jsonb NOT NULL,
  "tags" text[] NOT NULL, "isExercise" boolean NOT NULL DEFAULT false, "linkedBookId" text, "linkedPageId" text,
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" timestamptz(3) NOT NULL,
  CONSTRAINT "ChessPosition_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS public."ChessGame" (
  "id" text PRIMARY KEY, "ownerId" text NOT NULL, "title" text NOT NULL, "white" text, "black" text,
  "event" text, "year" integer, "pgn" text NOT NULL, "notes" text NOT NULL DEFAULT '',
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChessGame_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS public."Collection" (
  "id" text PRIMARY KEY, "ownerId" text NOT NULL, "name" text NOT NULL,
  "description" text NOT NULL DEFAULT '', "color" text NOT NULL DEFAULT '#C59B43',
  CONSTRAINT "Collection_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS public."Resource" (
  "id" text PRIMARY KEY, "ownerId" text NOT NULL, "type" text NOT NULL, "title" text NOT NULL,
  "url" text, "authorOrSource" text, "description" text NOT NULL DEFAULT '', "notes" text NOT NULL DEFAULT '',
  "tags" text[] NOT NULL, "collectionId" text, "linkedBookId" text, "linkedPageId" text,
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" timestamptz(3) NOT NULL,
  CONSTRAINT "Resource_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Resource_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES public."Collection"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS public."LearningSection" (
  "id" text PRIMARY KEY, "ownerId" text NOT NULL, "title" text NOT NULL,
  "description" text NOT NULL DEFAULT '', "order" integer NOT NULL DEFAULT 0,
  CONSTRAINT "LearningSection_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS public."LearningLesson" (
  "id" text PRIMARY KEY, "sectionId" text NOT NULL, "title" text NOT NULL,
  "summary" text NOT NULL DEFAULT '', "completed" boolean NOT NULL DEFAULT false,
  "needsRevision" boolean NOT NULL DEFAULT false, "notes" text NOT NULL DEFAULT '',
  "linkedBookId" text, "linkedPageId" text, "linkedResourceId" text,
  CONSTRAINT "LearningLesson_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES public."LearningSection"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS public."Asset" (
  "id" text PRIMARY KEY, "ownerId" text NOT NULL, "filename" text NOT NULL, "mimeType" text NOT NULL,
  "url" text NOT NULL, "sizeBytes" integer NOT NULL, "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Asset_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Foreign-key lookup indexes. Prisma does not create these automatically.
CREATE INDEX IF NOT EXISTS "Book_ownerId_idx" ON public."Book"("ownerId");
CREATE INDEX IF NOT EXISTS "Page_bookId_idx" ON public."Page"("bookId");
CREATE INDEX IF NOT EXISTS "PageElement_pageId_idx" ON public."PageElement"("pageId");
CREATE INDEX IF NOT EXISTS "ChessPosition_ownerId_idx" ON public."ChessPosition"("ownerId");
CREATE INDEX IF NOT EXISTS "ChessGame_ownerId_idx" ON public."ChessGame"("ownerId");
CREATE INDEX IF NOT EXISTS "Collection_ownerId_idx" ON public."Collection"("ownerId");
CREATE INDEX IF NOT EXISTS "Resource_ownerId_idx" ON public."Resource"("ownerId");
CREATE INDEX IF NOT EXISTS "Resource_collectionId_idx" ON public."Resource"("collectionId");
CREATE INDEX IF NOT EXISTS "LearningSection_ownerId_idx" ON public."LearningSection"("ownerId");
CREATE INDEX IF NOT EXISTS "LearningLesson_sectionId_idx" ON public."LearningLesson"("sectionId");
CREATE INDEX IF NOT EXISTS "Asset_ownerId_idx" ON public."Asset"("ownerId");

-- No user-data policies yet: Prisma IDs are cuid text and the app has no
-- Supabase Auth identity synchronization. RLS fails closed for API clients.
ALTER TABLE public."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Book" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Page" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PageElement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Template" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ChessPosition" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ChessGame" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Collection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Resource" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."LearningSection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."LearningLesson" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Asset" ENABLE ROW LEVEL SECURITY;
