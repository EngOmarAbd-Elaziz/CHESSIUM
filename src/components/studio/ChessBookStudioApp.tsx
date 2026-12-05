'use client';

import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { ChessboardState } from '@/components/chess/ChessboardStudio';
import { ChessLabWorkspace } from '@/components/chess/ChessLabWorkspace';
import { PersonalAiWorkspace } from '@/components/chess/PersonalAiWorkspace';
import { PlayAMatchWorkspace } from '@/components/chess/PlayAMatchWorkspace';
import { PlayAiWorkspace } from '@/components/chess/PlayAiWorkspace';
import { BookEditor } from '@/components/editor/BookEditor';
import { AdminWorkspace } from '@/components/studio/AdminWorkspace';
import { CommunityWorkspace } from '@/components/studio/CommunityWorkspace';
import { CreateBookModal } from '@/components/studio/CreateBookModal';
import { Homepage } from '@/components/studio/Homepage';
import { LearningProgress } from '@/components/studio/LearningProgress';
import { LibraryDashboard } from '@/components/studio/LibraryDashboard';
import { MailboxWorkspace } from '@/components/studio/MailboxWorkspace';
import { ProfileWorkspace } from '@/components/studio/ProfileWorkspace';
import { PublicProfilePage } from '@/components/studio/PublicProfilePage';
import { ResourcesLibrary } from '@/components/studio/ResourcesLibrary';
import {
  StudioBottomNav,
  StudioHeader,
  StudioSection,
} from '@/components/studio/StudioHeader';
import {
  TemplateCustomization,
} from '@/components/studio/TemplatesGallery';
import { ThemeEditorModal } from '@/components/studio/ThemeEditorModal';
import { SkeletonStudioShell } from '@/components/ui/Skeleton';
import { LoginRequiredDialog } from '@/components/auth/LoginRequiredDialog';
import { useAuth } from '@/components/auth/AuthProvider';
import { AiTrainingState, EloRecord } from '@/lib/chessAi';
import { getDirection } from '@/lib/i18n';
import { createBookFromTemplate, createExampleBook } from '@/lib/seedData';
import {
  appendAuditLog,
  computeStorageBreakdown,
  deleteBookById,
  deleteCustomThemeById,
  deletePositionById,
  duplicateBookById,
  loadAiConversations,
  loadAiTrainingState,
  loadAuditLogs,
  loadBooks,
  loadChessChannels,
  loadCompletedLessonIds,
  loadCustomThemes,
  loadEloRecord,
  loadFamousChessBooks,
  loadInteractiveCourses,
  loadLearningSections,
  loadMaxPersonalBooks,
  loadNotifications,
  loadPositions,
  loadPreferences,
  loadResources,
  loadSavedMatches,
  loadStorageQuotaMb,
  loadUserProfile,
  saveAiConversations,
  saveAiTrainingState,
  saveChessChannels,
  saveChessMatchWithRetention,
  saveCompletedLessonIds,
  saveEloRecord,
  saveFamousChessBooks,
  saveInteractiveCourses,
  saveMaxPersonalBooks,
  saveNotifications,
  savePreferences,
  saveStorageQuotaMb,
  saveUserProfile,
  clearPrivateUserCache,
  upsertBook,
  upsertCustomTheme,
  upsertPosition,
  updateLocalAvatarUrl,
} from '@/lib/storage';
import { buildTemplatePage } from '@/lib/templatesCatalog';
import { applyThemeToDocument, BUILTIN_THEME_PRESETS } from '@/lib/themes';
import {
  AuditLogEntry,
  Book,
  BookTemplateId,
  ChessboardElement,
  ChessChannelItem,
  ChessPosition,
  FamousChessBook,
  InteractiveCourse,
  LearningSection,
  PersonalAiConversation,
  ResourceItem,
  SavedChessMatch,
  StudioPreferences,
  StudioThemePreset,
  UserProfile,
} from '@/types/studio';

const emptySubscribe = () => () => {};

const VALID_SECTIONS: StudioSection[] = [
  'home',
  'library',
  'chess-lab',
  'play-match',
  'play-bots',
  'personal-ai',
  'resources',
  'learning',
  'community',
  'public-profile',
  'profile',
  'mailbox',
  'admin',
];

function requiresAuthentication(section: StudioSection): boolean {
  return section !== 'home' && section !== 'public-profile';
}

function sectionUrl(section: StudioSection, userParam?: string): string {
  if (section === 'home') return '/';
  const params = new URLSearchParams({ section });
  if (section === 'public-profile' && userParam) params.set('user', userParam);
  return `/?${params.toString()}`;
}

function getInitialUserParamFromUrl(): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get('user') ?? '';
}

function getInitialSectionFromUrl(): StudioSection {
  if (typeof window === 'undefined') return 'home';
  const param = new URLSearchParams(window.location.search).get('section');
  if (param && VALID_SECTIONS.includes(param as StudioSection)) {
    return param as StudioSection;
  }
  return 'home';
}

export function ChessBookStudioApp() {
  const { user: authUser, profile: authProfile, mfaRequired, loading: authLoading, signOut, refreshProfile } = useAuth();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [prefs, setPrefs] = useState<StudioPreferences>(() => loadPreferences());
  const [books, setBooks] = useState<Book[]>(() => loadBooks());
  const [positions, setPositions] = useState<ChessPosition[]>(() => loadPositions());
  const [customThemes, setCustomThemes] = useState<StudioThemePreset[]>(() =>
    loadCustomThemes()
  );
  const [resources] = useState<ResourceItem[]>(() => loadResources());
  const [learningSections] = useState<LearningSection[]>(
    () => loadLearningSections()
  );
  const [eloRecord, setEloRecord] = useState<EloRecord>(() => loadEloRecord());
  const [aiTraining, setAiTraining] = useState<AiTrainingState>(() =>
    loadAiTrainingState()
  );
  const [profile, setProfile] = useState<UserProfile>(() => loadUserProfile());
  const [aiConversations, setAiConversations] = useState<
    PersonalAiConversation[]
  >(() => loadAiConversations());
  const [notifications, setNotifications] = useState(() => loadNotifications());
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() =>
    loadAuditLogs()
  );
  const [storageQuotaMb, setStorageQuotaMb] = useState<number>(() =>
    loadStorageQuotaMb()
  );
  const [maxPersonalBooks, setMaxPersonalBooks] = useState<number>(() =>
    loadMaxPersonalBooks()
  );
  const [savedMatches, setSavedMatches] = useState<SavedChessMatch[]>(() =>
    loadSavedMatches()
  );
  const [channels, setChannels] = useState<ChessChannelItem[]>(() =>
    loadChessChannels()
  );
  const [courses, setCourses] = useState<InteractiveCourse[]>(() =>
    loadInteractiveCourses()
  );
  const [famousBooks, setFamousBooks] = useState<FamousChessBook[]>(() =>
    loadFamousChessBooks()
  );
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(() =>
    loadCompletedLessonIds()
  );
  const [activeSection, setActiveSection] = useState<StudioSection>(() =>
    getInitialSectionFromUrl()
  );
  const [viewedUserParam, setViewedUserParam] = useState<string>(() =>
    getInitialUserParamFromUrl()
  );
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showThemeEditor, setShowThemeEditor] = useState(false);
  const [initialTemplateId, setInitialTemplateId] =
    useState<BookTemplateId>('blank-a4');
  const [pendingTemplateCustom, setPendingTemplateCustom] =
    useState<TemplateCustomization | undefined>(undefined);
  const [accessPrompt, setAccessPrompt] = useState<{ next: string; ownerRequired: boolean } | null>(null);

  // Sync section changes to URL & support browser back/forward
  const navigateToSection = useCallback((sec: StudioSection, userParam?: string) => {
    if (authLoading) return;
    if (requiresAuthentication(sec) && (!authUser || mfaRequired)) {
      setAccessPrompt({ next: sectionUrl(sec, userParam), ownerRequired: false });
      return;
    }
    if (sec === 'admin' && authProfile?.role !== 'owner') {
      setAccessPrompt({ next: '/', ownerRequired: true });
      return;
    }
    setActiveSection(sec);
    if (userParam !== undefined) {
      setViewedUserParam(userParam);
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (sec === 'home') {
        url.searchParams.delete('section');
        url.searchParams.delete('user');
      } else {
        url.searchParams.set('section', sec);
        if (sec === 'public-profile' && userParam) {
          url.searchParams.set('user', userParam);
        } else {
          url.searchParams.delete('user');
        }
      }
      window.history.pushState({ section: sec, user: userParam }, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [authLoading, authUser, authProfile?.role, mfaRequired]);

  useEffect(() => {
    const onPopState = () => {
      setActiveSection(getInitialSectionFromUrl());
      setViewedUserParam(getInitialUserParamFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    const requested = getInitialSectionFromUrl();
    if (requiresAuthentication(requested) && (!authUser || mfaRequired)) {
      // Synchronize an unauthorized deep link with app state and browser history.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAccessPrompt({ next: sectionUrl(requested, getInitialUserParamFromUrl()), ownerRequired: false });
      setActiveSection('home');
      window.history.replaceState({}, '', '/');
    } else if (requested === 'admin' && authProfile?.role !== 'owner') {
      setAccessPrompt({ next: '/', ownerRequired: true });
      setActiveSection('home');
      window.history.replaceState({}, '', '/');
    }
  }, [activeSection, authLoading, authUser, authProfile?.role, mfaRequired]);

  useEffect(() => {
    const authenticatedUserId = authUser?.id;
    if (!authenticatedUserId) return;
    let active = true;
    void fetch('/api/avatar', { cache: 'no-store' }).then(async (response) => {
      if (!response.ok) return;
      const result = await response.json();
      if (!active || typeof result.publicUrl !== 'string' || result.publicUrl === profile.avatarUrl) return;
      setProfile(updateLocalAvatarUrl(result.publicUrl));
    }).catch(() => undefined);
    return () => { active = false; };
  // The request is per Auth identity; the storage helper reads the latest local profile on response.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser?.id]);

  useEffect(() => {
    if (!mounted) return;
    const dir = getDirection(prefs.locale);
    document.documentElement.dir = dir;
    document.documentElement.lang = prefs.locale;
    const allPresets = [...BUILTIN_THEME_PRESETS, ...customThemes];
    const activePreset =
      allPresets.find((t) => t.id === prefs.activeThemeId) ??
      BUILTIN_THEME_PRESETS[0];
    applyThemeToDocument(activePreset);
  }, [prefs.locale, prefs.activeThemeId, customThemes, mounted]);

  const updatePrefs = (patch: Partial<StudioPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  };

  const handleToggleLocale = () => {
    updatePrefs({ locale: prefs.locale === 'en' ? 'ar' : 'en' });
  };

  const handleSelectTheme = (preset: StudioThemePreset) => {
    applyThemeToDocument(preset);
    updatePrefs({
      activeThemeId: preset.id,
      theme: preset.isDark ? 'dark' : 'light',
    });
  };

  const handleOpenBook = (bookId: string) => {
    if (!authUser) {
      setAccessPrompt({ next: sectionUrl('library'), ownerRequired: false });
      return;
    }
    updatePrefs({ hasSeenWelcome: true, lastOpenedBookId: bookId });
    setActiveBookId(bookId);
  };

  const handleOpenExampleBook = () => {
    if (!authUser) {
      setAccessPrompt({ next: sectionUrl('library'), ownerRequired: false });
      return;
    }
    let example = books.find((b) => b.id === 'book_complete_journey_chess');
    if (!example) {
      example = createExampleBook();
      const next = upsertBook(example);
      setBooks(next);
    }
    handleOpenBook(example.id);
  };

  const applyTemplateCustomization = (
    page: ReturnType<typeof buildTemplatePage>,
    custom?: TemplateCustomization
  ) => {
    if (!custom) return page;
    let updatedFirstText = false;
    return {
      ...page,
      title: custom.title || page.title,
      headerText: custom.headerText || page.headerText,
      orientation: custom.orientation || page.orientation,
      elements: page.elements.map((el) => {
        if (el.type === 'text' && !updatedFirstText && custom.primaryText) {
          updatedFirstText = true;
          return { ...el, content: custom.primaryText };
        }
        if (el.type === 'chessboard' && custom.fen) {
          return { ...el, fen: custom.fen };
        }
        return el;
      }),
    };
  };

  const handleCreateBook = (data: Parameters<typeof createBookFromTemplate>[0]) => {
    if (
      books.length >= maxPersonalBooks ||
      storageBreakdown.totalUsedBytes >= storageBreakdown.quotaBytes
    ) {
      setShowCreateModal(false);
      return;
    }
    let newBook = createBookFromTemplate(data);
    if (pendingTemplateCustom && newBook.pages[0]) {
      newBook = {
        ...newBook,
        defaultOrientation: pendingTemplateCustom.orientation ?? newBook.defaultOrientation,
        pages: [
          applyTemplateCustomization(newBook.pages[0], pendingTemplateCustom),
          ...newBook.pages.slice(1),
        ],
      };
    }
    setPendingTemplateCustom(undefined);
    const nextBooks = upsertBook(newBook);
    setBooks(nextBooks);
    setShowCreateModal(false);
    handleOpenBook(newBook.id);
  };

  const handleInsertTemplateIntoBook = (
    bookId: string,
    templateId: BookTemplateId,
    customization?: TemplateCustomization
  ) => {
    const target = books.find((b) => b.id === bookId);
    if (!target) return;
    const rawPage = buildTemplatePage(
      bookId,
      target.pages.length,
      templateId,
      target.language,
      customization?.orientation ?? target.defaultOrientation
    );
    const newPage = applyTemplateCustomization(rawPage, customization);
    const updatedBook: Book = {
      ...target,
      pages: [...target.pages, newPage],
    };
    setBooks(upsertBook(updatedBook));
    handleOpenBook(bookId);
  };

  const handleRenameBook = (bookId: string, newTitle: string) => {
    const target = books.find((b) => b.id === bookId);
    if (!target) return;
    setBooks(upsertBook({ ...target, title: newTitle }));
  };

  const handleDuplicateBook = (bookId: string) => {
    setBooks(duplicateBookById(bookId));
  };

  const handleToggleArchiveBook = (bookId: string) => {
    const target = books.find((b) => b.id === bookId);
    if (!target) return;
    setBooks(upsertBook({ ...target, archived: !target.archived }));
  };

  const handleDeleteBook = (bookId: string) => {
    setBooks(deleteBookById(bookId));
  };

  const handleInsertIntoBookPage = (
    bookId: string,
    pageId: string,
    state: ChessboardState,
    caption?: string
  ) => {
    const target = books.find((b) => b.id === bookId);
    if (!target) return;

    const newElement: ChessboardElement = {
      id: `brd_${Math.random().toString(36).slice(2, 10)}`,
      type: 'chessboard',
      x: 110,
      y: 170,
      width: 300,
      height: caption ? 324 : 300,
      rotation: 0,
      zIndex: 5,
      opacity: 1,
      locked: false,
      fen: state.fen,
      pgn: state.pgn || undefined,
      orientation: state.orientation,
      boardTheme: state.boardTheme,
      pieceSet: state.pieceSet,
      showCoordinates: state.showCoordinates,
      caption,
      arrows: [...state.arrows],
      annotations: [...state.annotations],
    };

    const updatedBook: Book = {
      ...target,
      pages: target.pages.map((p) =>
        p.id === pageId ? { ...p, elements: [...p.elements, newElement] } : p
      ),
    };
    setBooks(upsertBook(updatedBook));
    handleOpenBook(bookId);
  };

  const activeBook = books.find((b) => b.id === activeBookId) ?? null;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const storageBreakdown = computeStorageBreakdown({
    profile,
    books,
    resources,
    aiConversations,
    savedMatches,
    quotaMb: storageQuotaMb,
    maxPersonalBooks,
  });

  const totalInteractiveLessons = courses.reduce(
    (sum, c) => sum + c.levels.reduce((ls, lvl) => ls + lvl.lessons.length, 0),
    0
  );

  const handleCompleteLesson = (lessonId: string) => {
    if (completedLessonIds.includes(lessonId)) return;
    const next = [...completedLessonIds, lessonId];
    setCompletedLessonIds(next);
    saveCompletedLessonIds(next);
  };

  if (!mounted || (authLoading && requiresAuthentication(getInitialSectionFromUrl()))) {
    return <SkeletonStudioShell />;
  }

  const hasAccessToActiveSection = !requiresAuthentication(activeSection) || Boolean(authUser && !mfaRequired);
  const hasOwnerAccess = activeSection !== 'admin' || authProfile?.role === 'owner';
  const renderedSection = hasAccessToActiveSection && hasOwnerAccess ? activeSection : 'home';

  const handleLogout = async () => {
    try {
      await signOut();
      clearPrivateUserCache();
      window.location.replace('/');
    } catch {
      setAccessPrompt({ next: '/', ownerRequired: false });
    }
  };

  return (
    <div dir={getDirection(prefs.locale)} className="min-h-screen flex flex-col studio-bg">
      {activeBook ? (
        <BookEditor
          key={activeBook.id}
          initialBook={activeBook}
          locale={prefs.locale}
          savedPositions={positions}
          onToggleLocale={handleToggleLocale}
          onOpenThemeEditor={() => setShowThemeEditor(true)}
          onBookPersisted={(savedBook) => {
            setBooks((prev) =>
              prev.map((b) => (b.id === savedBook.id ? savedBook : b))
            );
          }}
          onBackToLibrary={(latestBook) => {
            setBooks((prev) =>
              prev.map((b) => (b.id === latestBook.id ? latestBook : b))
            );
            setActiveBookId(null);
          }}
        />
      ) : (
        <>
          <StudioHeader
            locale={prefs.locale}
            theme={prefs.theme}
            activeSection={renderedSection}
            unreadNotifications={unreadCount}
            isAdminOwner={authProfile?.role === 'owner'}
            isAuthenticated={Boolean(authUser)}
            onLogout={() => void handleLogout()}
            onSelectSection={navigateToSection}
            onToggleLocale={handleToggleLocale}
            onOpenThemeEditor={() => setShowThemeEditor(true)}
            onShowWelcome={() => navigateToSection('home')}
          />

          <div key={renderedSection} className="flex-1 pb-24 chessium-fade-in">
            {renderedSection === 'home' ? (
              <Homepage
                locale={prefs.locale}
                onNavigate={navigateToSection}
                onOpenExampleBook={handleOpenExampleBook}
                onCreateBook={() => {
                  if (!authUser) {
                    setAccessPrompt({ next: sectionUrl('library'), ownerRequired: false });
                    return;
                  }
                  setInitialTemplateId('blank-a4');
                  setShowCreateModal(true);
                }}
              />
            ) : renderedSection === 'chess-lab' ? (
              <ChessLabWorkspace
                locale={prefs.locale}
                books={books}
                positions={positions}
                onSavePosition={(pos) => setPositions(upsertPosition(pos))}
                onDeletePosition={(id) => setPositions(deletePositionById(id))}
                onInsertIntoBookPage={handleInsertIntoBookPage}
              />
            ) : renderedSection === 'play-match' ? (
              <PlayAMatchWorkspace
                locale={prefs.locale}
                onPlayWithBots={() => navigateToSection('play-bots')}
                onPlayWithPersonalAi={() => navigateToSection('personal-ai')}
              />
            ) : renderedSection === 'play-bots' ? (
              <PlayAiWorkspace
                locale={prefs.locale}
                eloRecord={eloRecord}
                aiTraining={aiTraining}
                resources={resources}
                onUpdateElo={(next) => {
                  setEloRecord(next);
                  saveEloRecord(next);
                }}
                onUpdateAiTraining={(next) => {
                  setAiTraining(next);
                  saveAiTrainingState(next);
                }}
                onSaveMatch={(match) =>
                  setSavedMatches(saveChessMatchWithRetention(match))
                }
              />
            ) : renderedSection === 'personal-ai' ? (
              <PersonalAiWorkspace
                locale={prefs.locale}
                conversations={aiConversations}
                savedMatches={savedMatches}
                personalAiElo={profile.personalAiElo ?? 1350}
                onSaveConversations={(next) => {
                  setAiConversations(next);
                  saveAiConversations(next);
                }}
                onSaveMatch={(match) =>
                  setSavedMatches(saveChessMatchWithRetention(match))
                }
                onUpdatePersonalAiElo={(nextElo) => {
                  const nextProfile = { ...profile, personalAiElo: nextElo };
                  setProfile(nextProfile);
                  saveUserProfile(nextProfile);
                }}
              />
            ) : renderedSection === 'resources' ? (
              <ResourcesLibrary
                locale={prefs.locale}
                channels={channels}
              />
            ) : renderedSection === 'learning' ? (
              <LearningProgress
                locale={prefs.locale}
                courses={courses}
                famousBooks={famousBooks}
                completedLessonIds={completedLessonIds}
                onCompleteLesson={handleCompleteLesson}
              />
            ) : renderedSection === 'community' ? (
              <CommunityWorkspace
                locale={prefs.locale}
                profile={profile}
                registeredProfiles={[profile]}
                onOpenPublicProfile={(usernameOrId) =>
                  navigateToSection('public-profile', usernameOrId)
                }
                onUpdateProfile={(next) => {
                  setProfile(next);
                  saveUserProfile(next);
                }}
              />
            ) : renderedSection === 'public-profile' ? (
              <PublicProfilePage
                locale={prefs.locale}
                viewedProfile={
                  [profile].find(
                    (p) =>
                      p.username.toLowerCase() === viewedUserParam.toLowerCase() ||
                      p.publicUserId.toLowerCase() === viewedUserParam.toLowerCase()
                  ) ?? null
                }
                currentUser={profile}
                eloRecord={eloRecord}
                books={books}
                onBackToCommunity={() => navigateToSection('community')}
                onUpdateCurrentUser={(next) => {
                  setProfile(next);
                  saveUserProfile(next);
                }}
              />
            ) : renderedSection === 'profile' ? (
              <ProfileWorkspace
                locale={prefs.locale}
                profile={profile}
                authEmail={authUser?.email ?? ''}
                authEmailVerified={Boolean(authUser?.email_confirmed_at)}
                authProfile={authProfile}
                onRefreshAuthProfile={refreshProfile}
                eloRecord={eloRecord}
                books={books}
                completedLessonsCount={completedLessonIds.length}
                totalLessonsCount={totalInteractiveLessons}
                learningSections={learningSections}
                storageBreakdown={storageBreakdown}
                storageQuotaMb={storageQuotaMb}
                onSaveProfile={(next) => {
                  setProfile(next);
                  saveUserProfile(next);
                }}
                onOpenThemeEditor={() => setShowThemeEditor(true)}
              />
            ) : renderedSection === 'mailbox' ? (
              <MailboxWorkspace
                locale={prefs.locale}
                notifications={notifications}
                onUpdateNotifications={(next) => {
                  setNotifications(next);
                  saveNotifications(next);
                }}
              />
            ) : renderedSection === 'admin' ? (
              <AdminWorkspace
                locale={prefs.locale}
                isTrustedOwner={authProfile?.role === 'owner'}
                channels={channels}
                courses={courses}
                famousBooks={famousBooks}
                auditLogs={auditLogs}
                storageQuotaMb={storageQuotaMb}
                maxPersonalBooks={maxPersonalBooks}
                storageBreakdown={storageBreakdown}
                onUpdateChannels={(next) => {
                  setChannels(next);
                  saveChessChannels(next);
                }}
                onUpdateCourses={(next) => {
                  setCourses(next);
                  saveInteractiveCourses(next);
                }}
                onUpdateFamousBooks={(next) => {
                  setFamousBooks(next);
                  saveFamousChessBooks(next);
                }}
                onUpdateQuotaMb={(mb) => {
                  setStorageQuotaMb(mb);
                  saveStorageQuotaMb(mb);
                  setAuditLogs(
                    appendAuditLog({
                      actor: profile.username,
                      action: 'UPDATE_STORAGE_QUOTA',
                      target: `${mb} MB`,
                    })
                  );
                }}
                onUpdateMaxPersonalBooks={(max) => {
                  setMaxPersonalBooks(max);
                  saveMaxPersonalBooks(max);
                  setAuditLogs(
                    appendAuditLog({
                      actor: profile.username,
                      action: 'UPDATE_MAX_BOOKS',
                      target: `${max} books`,
                    })
                  );
                }}
                onAppendAudit={(action, target, details) => {
                  setAuditLogs(
                    appendAuditLog({
                      actor: profile.username,
                      action,
                      target,
                      details,
                    })
                  );
                }}
              />
            ) : (
              <LibraryDashboard
                locale={prefs.locale}
                books={books}
                storageBreakdown={storageBreakdown}
                onOpenBook={handleOpenBook}
                onCreateNew={() => {
                  setPendingTemplateCustom(undefined);
                  setInitialTemplateId('blank-a4');
                  setShowCreateModal(true);
                }}
                onCreateBookFromTemplate={(tplId, custom) => {
                  setPendingTemplateCustom(custom);
                  setInitialTemplateId(tplId);
                  setShowCreateModal(true);
                }}
                onInsertTemplateIntoBook={handleInsertTemplateIntoBook}
                onRenameBook={handleRenameBook}
                onDuplicateBook={handleDuplicateBook}
                onToggleArchiveBook={handleToggleArchiveBook}
                onDeleteBook={handleDeleteBook}
              />
            )}
          </div>

          <StudioBottomNav
            locale={prefs.locale}
            activeSection={renderedSection}
            onSelectSection={navigateToSection}
          />
        </>
      )}

      {showCreateModal && (
        <CreateBookModal
          locale={prefs.locale}
          initialTemplateId={initialTemplateId}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateBook}
        />
      )}

      {showThemeEditor && (
        <ThemeEditorModal
          locale={prefs.locale}
          activeThemeId={prefs.activeThemeId}
          customThemes={customThemes}
          onSelectTheme={handleSelectTheme}
          onSaveCustomTheme={(preset) =>
            setCustomThemes(upsertCustomTheme(preset))
          }
          onDeleteCustomTheme={(id) => {
            const next = deleteCustomThemeById(id);
            setCustomThemes(next);
            if (prefs.activeThemeId === id) {
              handleSelectTheme(BUILTIN_THEME_PRESETS[0]);
            }
          }}
          onClose={() => setShowThemeEditor(false)}
        />
      )}
      {accessPrompt && (
        <LoginRequiredDialog
          locale={prefs.locale}
          next={accessPrompt.next}
          ownerRequired={accessPrompt.ownerRequired}
          onClose={() => {
            setAccessPrompt(null);
            setActiveSection('home');
            window.history.replaceState({}, '', '/');
          }}
        />
      )}
    </div>
  );
}
