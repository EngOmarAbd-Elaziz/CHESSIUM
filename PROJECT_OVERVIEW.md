# CHESSIUM — Complete Project Documentation

**CHESSIUM** (originally initialized as *Chess Book Studio*) is a bilingual (**English LTR & Arabic RTL**) chess learning, authoring, analysis, and training web application built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **`chess.js`**.

---

## 1. Tech Stack & Dependencies

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Framework** | Next.js `16.5.0` (App Router + Turbopack) | Application shell, routing, static optimization |
| **UI & State** | React `19.3.1`, TypeScript `5`, Tailwind CSS `v4.3.3` | Modular components, CSS-variable theming, responsive UI |
| **Chess Rules** | `chess.js` `^1.4.0` | Legal move validation, FEN/PGN parsing, game state |
| **Icons** | `lucide-react` `^1.88.0` | Editorial and UI iconography |
| **Database Blueprint** | Prisma (`prisma/schema.prisma`) | Multi-user PostgreSQL schema blueprint |
| **PWA** | `public/manifest.webmanifest`, `public/icons/chessium-icon.svg` | Installable web app metadata & icon |

---

## 2. Project Directory Structure

```text
/home/flyingfox/ChessLib/
├── CHESSIUM-BRAND/
│   └── 01-Concept-Exploration/       # 12 abstract SVG logo concepts (01–12)
├── docs/
│   └── CHESSIUM_PROGRESS.md          # Technical audit, milestone tracker & open decisions
├── prisma/
│   └── schema.prisma                 # PostgreSQL + Prisma multi-user schema blueprint
├── public/
│   ├── manifest.webmanifest          # PWA manifest
│   └── icons/chessium-icon.svg       # App icon SVG
├── src/
│   ├── app/
│   │   ├── globals.css               # Theme CSS variables, input theming & @media print A4 rules
│   │   ├── layout.tsx                # RootLayout with OverlayProvider & PWA manifest
│   │   └── page.tsx                  # Entry route rendering ChessBookStudioApp
│   ├── components/
│   │   ├── chess/                    # Chessboard, Chess Lab, Play A Match & Play vs Bots
│   │   ├── editor/                   # A4 Book Editor, Canvas, Inspector, Print PDF
│   │   ├── studio/                   # Library, Learning, Resources, Templates, Themes, Backups
│   │   └── ui/OverlayProvider.tsx    # Centralized modal scroll-lock & Escape stack manager
│   ├── lib/
│   │   ├── chessAi.ts                # 7 preserved Elo bots, Minimax/Alpha-Beta & Game Review
│   │   ├── chessLibraryData.ts       # Openings, Middlegames, Endgames & Master Games data
│   │   ├── chessThemes.ts            # Board themes, FEN/PGN helpers & SVG diagram generator
│   │   ├── i18n.ts                   # English (LTR) & Arabic (RTL) UI dictionary
│   │   ├── seedData.ts               # Example book & starter book templates
│   │   ├── storage.ts                # localStorage persistence, recovery drafts & JSON backup
│   │   ├── templatesCatalog.ts       # 14 A4 page templates builder
│   │   └── themes.ts                 # 5 built-in theme presets & CSS variable applier
│   └── types/
│       └── studio.ts                 # Core TypeScript interfaces (Book, Page, PageElement, etc.)
└── package.json
```

---

## 3. Core Implemented Modules

### A. App Shell, Navigation & Theming
- **Main Orchestrator**: `src/components/studio/ChessBookStudioApp.tsx` manages active sections, book editing state, theme presets, locale switching (`en` / `ar`), and modals.
- **Sticky Bottom App Navigation**: `StudioBottomNav` in `src/components/studio/StudioHeader.tsx` provides persistent access to **My Library**, **Chess Lab**, **Play A Match**, **Resources**, **Learning**, and **Templates**.
- **Theme System & Customizer**: `src/lib/themes.ts` + `src/components/studio/ThemeEditorModal.tsx` provide 5 built-in presets (*Warm Ivory Paper*, *Midnight Charcoal*, *Royal Parchment*, *Oxford Forest*, *Obsidian Slate*) plus a live color editor to save, update, and delete custom theme presets.
- **Global Overlay Lock**: `src/components/ui/OverlayProvider.tsx` locks background scrolling, preserves/restores scroll position, and handles `Escape` on the top-most blocking modal.

### B. Personal Chess Book (A4 Editor)
- **Library Dashboard**: `src/components/studio/LibraryDashboard.tsx` & `CreateBookModal.tsx` support creating, searching, sorting, renaming, duplicating, archiving, and deleting books. Seeded with *"The Complete Journey Through Chess"* (6 pages).
- **A4 Page Canvas**: `src/components/editor/BookEditor.tsx` & `A4Canvas.tsx` render exact A4 portrait (`794 × 1123 px`) and landscape (`1123 × 794 px`) pages with drag-and-drop, 8-handle resize, rotation, snap guides, grid, margins, undo/redo, debounced autosave, and crash recovery drafts.
- **Editable Elements**:
  - **Text Blocks & Headings** (inline double-click editing, font, size, color, box fill, borders, LTR/RTL/Auto direction)
  - **Images** (local upload, object-fit, crop zoom & X/Y pan, radius, border)
  - **Shapes** (Rectangle, Circle, Line, Arrow, Gold Divider)
  - **Tables** (inline cell editing, add/remove rows & columns, header styling)
  - **Interactive Chessboards** (`ChessboardElement`, double-click to edit in `ChessboardEditorModal.tsx`, or drop pieces directly onto board cells)
  - **Standalone Chess Pieces** (`ChessPieceElement`, draggable from the toolbar's 12-piece palette onto any page location or board cell)
- **Inspector Panel**: `src/components/editor/InspectorPanel.tsx` provides full Element controls (layering, alignment, lock, typography, image crop, table colors, chessboard properties) and Page setup (orientation, paper color, margins, header, footer, page numbers).
- **14 A4 Page Templates**: `src/lib/templatesCatalog.ts` & `src/components/studio/TemplatesGallery.tsx` (*Chapter Cover*, *Historical Timeline*, *Chess History Article*, *Chess Piece Explanation*, *Opening Theory*, *Annotated Chess Game*, *Chessboard Exercise*, *Empty Worksheet*, *Notation Table*, *Comparison Table*, *Player Biography*, *Tournament Documentation*, *Notes Page*, *References*).
- **A4 PDF Export**: `src/components/editor/PrintExportModal.tsx` uses `@media print` (`@page { size: A4; margin: 0; }`) to print or save exact A4 pages, ranges, or entire books as vector PDFs.

### C. Interactive Chessboard & Chess Lab
- **Reusable Board**: `src/components/chess/ChessboardView.tsx` & `ChessPieceSvg.tsx` render Staunton-style SVG pieces with `dir="ltr"` grid locking (so `a–h` files never invert in Arabic RTL), legal move indicators, last-move highlights, full-cell square highlights, circles, and SVG arrows.
- **Unified Mouse & Keyboard Shortcuts**: `src/components/chess/ChessboardStudio.tsx` combines moving pieces, drawing arrows (`Right-drag` or `Shift + Drag`), highlighting squares (`Right-click`), circling (`Alt + Click`), and keyboard navigation (`◀`/`▶`, `Home`/`End`, `F` flip, `C` clear marks, `1–4` colors), plus FEN/PGN import/export and SVG/PNG diagram download.
- **Chess Lab**: `src/components/chess/ChessLabWorkspace.tsx` & `src/lib/chessLibraryData.ts` provide categorized **Openings**, **Middlegames**, **Endgames**, and **Master Games**, alongside 12 **Saved Chess Positions** that can be inserted directly into any book page.

### D. Play A Match & Preserved 7 Chess Bots
- **Play A Match Hub**: `src/components/chess/PlayAMatchWorkspace.tsx` separates:
  1. **With Bots** → opens `PlayAiWorkspace.tsx`
  2. **With Personal AI** → dedicated entry point for the upcoming Personal Chess AI (Milestones 7–8)
  3. **With a Friend** → external launcher for Chess.com and Lichess (no internal multiplayer)
- **7 Preserved Bots (`src/lib/chessAi.ts`)**:
  - **Mariam** (`400` Elo), **Nijar / نيجار** (`800` Elo), **Ahmed** (`1200` Elo), **Omar** (`1500` Elo), **Ali** (`1800` Elo), **Alaa / الاء** (`2100` Elo), **Layla** (`2400` Elo).
  - Powered by `chess.js`, Minimax + Alpha-Beta pruning, material + positional `CENTER_BONUS` evaluation, calibrated noise/blunder rates, and a pre-trained opening book.
- **Time Controls & Post-Game Review**: Supports `3, 5, 10, 15, 20, 30, 45, 60` minute clocks with timeout detection, live Elo updates (`K=32`), self-play/video opening-book training, and Chess.com-style post-game move classification (`!!`, `★`, `!`, `✓`, `?!`, `?`, `??`) with White/Black accuracy percentages.

### E. Learning Hub, Resources & Backup
- **Learning Progress**: `src/components/studio/LearningProgress.tsx` tracks curriculum mastery statistics across 5 sections and 15 lessons, with revision flags, personal notes, and visual cards for linked books, articles, and YouTube videos.
- **Resources Library**: `src/components/studio/ResourcesLibrary.tsx` manages books, videos, articles, and local files organized into 5 collections, with one-click citation insertion into books.
- **Backup & Restore**: `src/components/studio/BackupSettingsModal.tsx` & `src/lib/storage.ts` export and restore the entire studio state as a portable `.json` archive.

---

## 4. Planned Roadmap (CHESSIUM Expansion)

Detailed milestone tracking and open architectural decisions are maintained in [docs/CHESSIUM_PROGRESS.md](file:///home/flyingfox/ChessLib/docs/CHESSIUM_PROGRESS.md):
- **Milestone 2**: Finalize CHESSIUM brand logo & visual identity from the 12 concepts in `CHESSIUM-BRAND/01-Concept-Exploration/`.
- **Milestone 3**: PostgreSQL database setup, Argon2id authentication, Google OAuth, mandatory profile completion, Email verification, public `UserID` vs private `AccountID`, and TOTP 2FA.
- **Milestones 4–5**: Official Learning Center (Admin-only publish), Community Resource Moderation Queue, Public Profiles, Friends/Following, and Mailbox Notifications.
- **Milestones 7–8**: Server-side AI Gateway (free-tier LLM routing), Personal Chess AI modes (Chat, Play, Coach, Analyst, Research), and Python/PyTorch neural chess model training (RTX 3050 6 GB VRAM).
- **Milestones 9–10**: Personal Storage Quotas, Admin/Moderation console, Security & Integration test suite.

---

## 5. Running Locally

```bash
npm install
npm run dev      # Start development server at http://localhost:3000
npm run lint     # Run ESLint
npm run build    # Run TypeScript type-check & Next.js production build
```
