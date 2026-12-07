# CHESSIUM — Complete Project Documentation

**CHESSIUM** (originally initialized as *Chess Book Studio*) is a bilingual (**English LTR & Arabic RTL**) chess learning, authoring, analysis, and training web application built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **`chess.js`**, and **Supabase** (Auth, PostgreSQL, and Storage).

---

## 1. Tech Stack & Dependencies

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Framework** | Next.js `16.5.0` (App Router + Turbopack) | Application shell, API routes, cookie session proxy (`src/proxy.ts`) |
| **UI & State** | React `19.3.1`, TypeScript `5`, Tailwind CSS `v4.3.3` | Modular components, CSS-variable theming, responsive & print UI |
| **Auth, DB & Storage** | `@supabase/ssr` `^0.12.7`, `@supabase/supabase-js` `^2.120.0` | Email/password & Google OAuth, TOTP MFA, RLS PostgreSQL, `avatars` & `personal-assets` buckets |
| **Chess Rules** | `chess.js` `^1.4.0` | Legal move validation, FEN/PGN parsing, game state |
| **Icons** | `lucide-react` `^1.88.0` | Editorial and UI iconography |
| **Database Schema** | `supabase/migrations/` (`0001`–`0004`) + `prisma/schema.prisma` | Manually managed SQL migrations & RLS (Prisma is a blueprint only, not installed) |
| **Testing** | Node.js built-in test runner (`tests/chessium.test.ts`) | Unit tests for bots, Elo, game review, AI gateway, FEN/SVG, templates, directory |
| **PWA** | `public/manifest.webmanifest`, `public/icons/chessium-icon.svg` | Installable web app metadata & icon |

---

## 2. Project Directory Structure

```text
/home/flyingfox/CHESSIUM/
├── .env.example                      # Environment variable template (Supabase, Gmail SMTP, AI keys)
├── CHESSIUM_EXTERNAL_SETUP_GUIDE.md  # External services, env vars & pre-deployment checklist
├── CHESSIUM_REMAINING_WORK.md        # Current repository status & remaining manual actions
├── docs/
│   └── CHESSIUM_PROGRESS.md          # Technical audit, phase status & owner action items
├── prisma/
│   └── schema.prisma                 # PostgreSQL + Prisma multi-user schema blueprint
├── public/
│   ├── assets/
│   │   ├── brand/chessium/           # Brand SVG/PNG logos, app-icons, symbols & variations
│   │   └── founder/omar-abdelaziz.jpg
│   ├── icons/chessium-icon.svg       # App icon SVG
│   └── manifest.webmanifest          # PWA manifest
├── src/
│   ├── proxy.ts                      # Next.js 16 session refresh proxy via @supabase/ssr
│   ├── app/
│   │   ├── api/
│   │   │   ├── account-id/route.ts   # Server-only AccountID email delivery (30-day cooldown + Gmail SMTP)
│   │   │   ├── ai/chat/route.ts      # Personal AI Gateway (Cloudflare Workers AI + Gemini API)
│   │   │   ├── audio/route.ts        # Private `personal-assets` audio upload, signed URLs & deletion
│   │   │   └── avatar/route.ts       # Public `avatars` JPEG upload & previous-file cleanup
│   │   ├── auth/callback/route.ts    # PKCE OAuth & email confirmation callback
│   │   ├── login/page.tsx            # Sign-in, signup & Google OAuth page
│   │   ├── update-password/page.tsx  # Password recovery update page
│   │   ├── globals.css               # Theme CSS variables, input theming & @media print A4 rules
│   │   ├── layout.tsx                # RootLayout with AuthProvider, OverlayProvider & PWA manifest
│   │   └── page.tsx                  # Entry route rendering ChessBookStudioApp
│   ├── components/
│   │   ├── auth/                     # AuthProvider, LoginRequiredDialog
│   │   ├── chess/                    # Chessboard, Chess Lab, Play A Match, 7 Bots & Personal AI
│   │   ├── editor/                   # A4 Book Editor, Canvas, Inspector, Print PDF
│   │   ├── studio/                   # Homepage, Library, Learning, Resources, Community, Profile, Mailbox, Admin, Security
│   │   └── ui/                       # OverlayProvider, Skeleton
│   ├── lib/
│   │   ├── auth/redirect.ts          # Safe internal redirect helpers
│   │   ├── supabase/                 # browser.ts, server.ts, admin.ts, require-user.ts
│   │   ├── aiGateway.ts              # AI model registry (5 Cloudflare chat models, embeddinggemma-2 768d, Gemini)
│   │   ├── chessAi.ts                # 7 preserved Elo bots, Minimax/Alpha-Beta & Game Review
│   │   ├── chessChannels.ts          # 100 curated chess channels directory
│   │   ├── chessLibraryData.ts       # Openings, Middlegames, Endgames & Master Games data
│   │   ├── chessThemes.ts            # Board themes, FEN/PGN helpers & SVG diagram generator
│   │   ├── documentExchange.ts       # Document export/import helpers
│   │   ├── i18n.ts                   # English (LTR) & Arabic (RTL) UI dictionary
│   │   ├── learningCourses.ts        # Structured learning courses & book links
│   │   ├── seedData.ts               # Example book & starter book templates
│   │   ├── storage.ts                # localStorage persistence, recovery drafts & JSON backup
│   │   ├── templatesCatalog.ts       # 14 A4 page templates builder
│   │   └── themes.ts                 # 5 built-in theme presets & CSS variable applier
│   └── types/
│       └── studio.ts                 # Core TypeScript interfaces (Book, Page, PageElement, etc.)
├── supabase/
│   ├── migrations/                   # 0001_initial_prisma_schema.sql .. 0004_profile_avatars.sql
│   ├── templates/                    # 6 bilingual HTML Auth email templates + README.md
│   └── README.md                     # Migration order, RLS/MFA security notes & Dashboard checklist
├── tests/
│   └── chessium.test.ts              # 7 unit tests covering core chess, AI, template & directory logic
└── package.json
```

---

## 3. Core Implemented Modules

### A. App Shell, Homepage, Navigation & Theming
- **Main Orchestrator**: `src/components/studio/ChessBookStudioApp.tsx` manages URL-synchronized sections (`?section=...` with `home` default and `popstate` support), book editing state, theme presets, locale switching (`en` / `ar`), and modals.
- **Homepage & Brand Identity**: `src/components/studio/Homepage.tsx` & `WelcomeScreen.tsx` present the CHESSIUM brand (assets in `public/assets/brand/chessium/`), capabilities overview, and founder section.
- **Sticky Bottom App Navigation**: `StudioBottomNav` in `src/components/studio/StudioHeader.tsx` provides persistent access to **My Library**, **Chess Lab**, **Play A Match**, **Resources**, **Learning**, and **Templates**, while top-nav actions open **Profile**, **Mailbox**, and **Admin**.
- **Theme System & Customizer**: `src/lib/themes.ts` + `src/components/studio/ThemeEditorModal.tsx` provide 5 built-in presets (*Warm Ivory Paper*, *Midnight Charcoal*, *Royal Parchment*, *Oxford Forest*, *Obsidian Slate*) plus a live color editor to save, update, and delete custom theme presets.
- **Global Overlay Lock**: `src/components/ui/OverlayProvider.tsx` locks background scrolling, preserves/restores scroll position, and handles `Escape` on the top-most blocking modal.

### B. Authentication, Security & Supabase Storage
- **Auth Flows**: `src/components/auth/AuthProvider.tsx`, `src/app/login/page.tsx`, `src/app/auth/callback/route.ts`, `src/app/update-password/page.tsx`, and `src/proxy.ts` implement email/password signup & sign-in, Google OAuth, PKCE/email confirmation callbacks, password recovery, email change, and TOTP MFA (`AAL2` enforcement for enrolled users).
- **Security Settings & AccountID**: `src/components/studio/SecuritySettings.tsx`, `SecuritySettingsDialogs.tsx`, and `src/app/api/account-id/route.ts` manage TOTP enrollment/removal and server-only AccountID email delivery (30-day cooldown via SQL RPC + Gmail SMTP).
- **Media Storage**:
  - `src/app/api/avatar/route.ts` & `ProfileImageEditorModal.tsx`: cropped JPEG upload to public `avatars` bucket with `User.avatarStoragePath` update before deleting the previous owned file.
  - `src/app/api/audio/route.ts` & `PersonalAudioPlayer.tsx`: private upload, signed playback URLs, replacement, and deletion in `personal-assets`.

### C. Personal Chess Book (A4 Editor)
- **Library Dashboard**: `src/components/studio/LibraryDashboard.tsx` & `CreateBookModal.tsx` support creating, searching, sorting, renaming, duplicating, archiving, and deleting books. Seeded with *"The Complete Journey Through Chess"* (6 pages).
- **A4 Page Canvas**: `src/components/editor/BookEditor.tsx` & `A4Canvas.tsx` render exact A4 portrait (`794 × 1123 px`) and landscape (`1123 × 794 px`) pages with drag-and-drop, 8-handle resize, rotation, snap guides, grid, margins, undo/redo, debounced autosave, and crash recovery drafts.
- **Editable Elements**: Text Blocks & Headings, Images (upload, crop zoom/pan, borders), Shapes (Rectangle, Circle, Line, Arrow, Gold Divider), Tables, Interactive Chessboards (`ChessboardElement`), and Standalone Chess Pieces (`ChessPieceElement`).
- **Inspector, Templates & PDF Export**: `InspectorPanel.tsx`, 14 A4 templates (`src/lib/templatesCatalog.ts`), and `PrintExportModal.tsx` (`@media print`, `@page { size: A4; margin: 0; }`).

### D. Interactive Chessboard, Chess Lab & Personal AI
- **Reusable Board & Chess Lab**: `ChessboardView.tsx`, `ChessboardStudio.tsx`, `ChessPieceSvg.tsx`, and `ChessLabWorkspace.tsx` provide `dir="ltr"` board locking, arrows/circles/highlights, FEN/PGN import/export, SVG/PNG download, and categorized Openings, Middlegames, Endgames, Master Games, and 12 Saved Positions.
- **Play A Match & 7 Preserved Bots (`src/lib/chessAi.ts`)**:
  - **Mariam** (`400`), **Nijar / نيجار** (`800`), **Ahmed** (`1200`), **Omar** (`1500`), **Ali** (`1800`), **Alaa / الاء** (`2100`), **Layla** (`2400`) Elo bots with Minimax + Alpha-Beta pruning, time controls (`3–60` min), live Elo (`K=32`), and post-game move classification (`!!`, `★`, `!`, `✓`, `?!`, `?`, `??`).
- **Personal Chess AI (`PersonalAiWorkspace.tsx`, `src/lib/aiGateway.ts`, `src/app/api/ai/chat/route.ts`)**: Chat, Coach, Analyst, and Play modes with server-side Cloudflare Workers AI + Gemini orchestration and opt-in post-game analysis.

### E. Learning Hub, Resources, Community, Profile, Mailbox & Admin
- **Learning & Resources**: `LearningProgress.tsx`, `learningCourses.ts`, `ResourcesLibrary.tsx`, and `chessChannels.ts` (100 curated chess channels) manage courses, citations, and local backups (`BackupSettingsModal.tsx`).
- **Profile, Community, Mailbox & Admin (Local-State)**: `ProfileWorkspace.tsx`, `PublicProfilePage.tsx`, `CommunityWorkspace.tsx`, `MailboxWorkspace.tsx`, and `AdminWorkspace.tsx` implement profile editing, visitor preview, moderation queue, quota UI, and notifications in browser `localStorage` (not yet synced to PostgreSQL).

---

## 4. Remaining Work & Roadmap

Detailed status is tracked in [docs/CHESSIUM_PROGRESS.md](file:///home/flyingfox/CHESSIUM/docs/CHESSIUM_PROGRESS.md), [CHESSIUM_EXTERNAL_SETUP_GUIDE.md](file:///home/flyingfox/CHESSIUM/CHESSIUM_EXTERNAL_SETUP_GUIDE.md), and [CHESSIUM_REMAINING_WORK.md](file:///home/flyingfox/CHESSIUM/CHESSIUM_REMAINING_WORK.md):

1. **Supabase Dashboard & Live Verification**: Apply `supabase/migrations/0004_profile_avatars.sql`, paste the 6 templates from `supabase/templates/`, configure Auth Redirect URLs & Site URL, confirm SMTP sender details, and manually test all live Auth/MFA/Storage flows.
2. **Optional / Postponed Integrations**: Add `SMTP_*` + `EMAIL_FROM` for Gmail SMTP transactional emails; add AI provider keys (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN`, `GEMINI_API_KEY`) when enabling live Personal AI; configure Vercel deployment.
3. **Cloud Persistence**: Migrate books, lessons, community, profile, mailbox, and admin state from browser `localStorage` to PostgreSQL.

---

## 5. Running Locally

```bash
cp .env.example .env.local   # Fill in Supabase (and optional Gmail SMTP / AI) keys
npm install
npm run dev                  # Start development server at http://localhost:3000
npm test                     # Run unit tests (7 tests in tests/chessium.test.ts)
npm run lint                 # Run ESLint
npm run build                # Run TypeScript type-check & Next.js production build
```
