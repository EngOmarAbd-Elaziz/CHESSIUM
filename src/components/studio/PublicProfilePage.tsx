'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Eye,
  Lock,
  Swords,
  Trophy,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ChessboardView } from '@/components/chess/ChessboardView';
import { ChessPieceSvg } from '@/components/chess/ChessPieceSvg';
import { useOverlayLock } from '@/components/ui/OverlayProvider';
import { EloRecord } from '@/lib/chessAi';
import { A4_DIMENSIONS, Book, Locale, UserProfile } from '@/types/studio';

interface PublicProfilePageProps {
  locale: Locale;
  viewedProfile: UserProfile | null;
  currentUser: UserProfile;
  eloRecord: EloRecord;
  books: Book[];
  onBackToCommunity: () => void;
  onUpdateCurrentUser: (next: UserProfile) => void;
}

export function PublicProfilePage({
  locale,
  viewedProfile,
  currentUser,
  eloRecord,
  books,
  onBackToCommunity,
  onUpdateCurrentUser,
}: PublicProfilePageProps) {
  const isAr = locale === 'ar';
  const [requestSent, setRequestSent] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [visitorPreview, setVisitorPreview] = useState(false);
  const [showAllBooks, setShowAllBooks] = useState(false);
  const [openedBook, setOpenedBook] = useState<Book | null>(null);
  const readerViewportRef = useRef<HTMLDivElement>(null);
  const [readerWidth, setReaderWidth] = useState(600);

  useOverlayLock(
    'public-book-reader',
    Boolean(openedBook),
    () => setOpenedBook(null)
  );

  useEffect(() => {
    if (!openedBook || !readerViewportRef.current) return;
    const viewport = readerViewportRef.current;
    const measure = () => setReaderWidth(Math.max(220, viewport.clientWidth - 24));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [openedBook]);

  if (!viewedProfile) {
    return (
      <main className="mx-auto max-w-4xl px-4 sm:px-6 py-14 text-center space-y-4">
        <Users className="mx-auto h-10 w-10 studio-text-muted" />
        <h1 className="font-serif text-2xl font-semibold">
          {isAr ? 'المستخدم غير موجود' : 'Profile Not Found'}
        </h1>
        <p className="text-xs studio-text-muted">
          {isAr
            ? 'لم يتم العثور على حساب بهذا المعرّف.'
            : 'No registered CHESSIUM account matched this username or public UserID.'}
        </p>
        <button
          type="button"
          onClick={onBackToCommunity}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C221E] px-4 py-2 text-xs font-semibold text-[#FAF7F0]"
        >
          <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
          <span>{isAr ? 'العودة للمجتمع' : 'Back to Community'}</span>
        </button>
      </main>
    );
  }

  const isOwnProfile =
    viewedProfile.publicUserId === currentUser.publicUserId;
  const showAddFriendButton = !isOwnProfile || visitorPreview;
  const isFriend = currentUser.friends.includes(viewedProfile.publicUserId);
  const totalGames = eloRecord.wins + eloRecord.losses + eloRecord.draws;

  const ownerBooks = books.filter(
    (b) => !b.archived && (b.ownerId === viewedProfile.publicUserId || isOwnProfile)
  );
  const featuredIds = viewedProfile.featuredBookIds ?? [];
  const featuredBooks =
    featuredIds.length > 0
      ? ownerBooks.filter((b) => featuredIds.includes(b.id)).slice(0, 2)
      : ownerBooks.slice(0, 2);
  const displayedBooks = showAllBooks ? ownerBooks : featuredBooks;

  const handleToggleFriend = () => {
    if (isOwnProfile && visitorPreview) {
      setRequestSent((v) => !v);
      return;
    }
    if (isFriend) {
      onUpdateCurrentUser({
        ...currentUser,
        friends: currentUser.friends.filter(
          (id) => id !== viewedProfile.publicUserId
        ),
      });
      setRequestSent(false);
    } else {
      setRequestSent((v) => !v);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToCommunity}
          className="inline-flex items-center gap-1.5 rounded-lg border studio-border studio-surface px-3 py-1.5 text-xs font-medium hover:border-[#C59B43]"
        >
          <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
          <span>{isAr ? 'العودة إلى المجتمع' : 'Back to Community'}</span>
        </button>

        {isOwnProfile && (
          <button
            type="button"
            onClick={() => setVisitorPreview((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              visitorPreview
                ? 'border-[#C59B43] bg-[#C59B43]/15 text-[#C59B43]'
                : 'studio-border studio-surface hover:border-[#C59B43]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>
              {visitorPreview
                ? isAr
                  ? 'معاينة الزائر مفعّلة'
                  : 'Visitor View Active'
                : isAr
                  ? 'معاينة كما يراك الآخرون'
                  : 'Preview as Visitor'}
            </span>
          </button>
        )}
      </div>

      {/* Public Profile Header Card */}
      <section className="rounded-2xl border studio-border studio-surface p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[#C59B43]/60 bg-[#1C221E]">
              {viewedProfile.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={viewedProfile.avatarUrl}
                  alt={viewedProfile.displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-serif text-2xl font-bold text-[#D4AF61]">
                  {viewedProfile.displayName.slice(0, 1)}
                </div>
              )}
            </div>

            <div>
              <h1 className="font-serif text-2xl font-semibold">
                {viewedProfile.displayName}
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs studio-text-muted">
                <span>@{viewedProfile.username}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <span>{viewedProfile.publicUserId}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(viewedProfile.publicUserId);
                      setCopiedId(true);
                      setTimeout(() => setCopiedId(false), 1500);
                    }}
                    title={isAr ? 'نسخ المعرف العام' : 'Copy Public UserID'}
                    className="rounded p-0.5 hover:bg-black/10"
                  >
                    {copiedId ? (
                      <Check className="h-3.5 w-3.5 text-[#355E4B]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </span>
              </div>
              <p className="mt-2 max-w-xl text-xs leading-relaxed studio-text-muted">
                {viewedProfile.bio}
              </p>
            </div>
          </div>

          {showAddFriendButton && (
            <button
              type="button"
              onClick={handleToggleFriend}
              className={`inline-flex items-center gap-1.5 self-start rounded-xl px-4 py-2.5 text-xs font-semibold ${
                isFriend && !isOwnProfile
                  ? 'border studio-border text-red-600 hover:bg-red-500/10'
                  : requestSent
                    ? 'border border-[#C59B43] bg-[#C59B43]/15 text-[#C59B43]'
                    : 'bg-[#355E4B] text-white hover:opacity-95'
              }`}
            >
              {isFriend && !isOwnProfile ? (
                <>
                  <UserMinus className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إزالة صديق' : 'Remove Friend'}</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>
                    {requestSent
                      ? isAr
                        ? 'تم إرسال طلب الصداقة'
                        : 'Friend Request Sent'
                      : isAr
                        ? 'إضافة صديق'
                        : 'Add Friend'}
                  </span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Public User Details: Elo, Friends, Games, Publications */}
        <div className="mt-6 grid gap-3 border-t studio-border pt-5 sm:grid-cols-4 text-xs">
          <div className="rounded-xl studio-surface-muted border studio-border p-3.5">
            <div className="flex items-center justify-between studio-text-muted">
              <span>{isAr ? 'تقييم البوتات (Elo)' : 'Chess Elo'}</span>
              <Trophy className="h-3.5 w-3.5 text-[#C59B43]" />
            </div>
            <div className="mt-1 font-serif text-xl font-bold">
              {isOwnProfile ? eloRecord.rating : '—'}
            </div>
          </div>

          <div className="rounded-xl studio-surface-muted border studio-border p-3.5">
            <div className="flex items-center justify-between studio-text-muted">
              <span>{isAr ? 'عدد الأصدقاء' : 'Friends'}</span>
              <Users className="h-3.5 w-3.5 text-[#355E4B]" />
            </div>
            <div className="mt-1 font-serif text-xl font-bold">
              {viewedProfile.friends.length}
            </div>
          </div>

          <div className="rounded-xl studio-surface-muted border studio-border p-3.5">
            <div className="flex items-center justify-between studio-text-muted">
              <span>{isAr ? 'المباريات' : 'Matches'}</span>
              <Swords className="h-3.5 w-3.5 text-[#C59B43]" />
            </div>
            <div className="mt-1 font-serif text-xl font-bold">
              {isOwnProfile ? totalGames : '—'}
            </div>
            {isOwnProfile && (
              <div className="text-[10px] studio-text-muted">
                {eloRecord.wins}W · {eloRecord.draws}D · {eloRecord.losses}L
              </div>
            )}
          </div>

          <div className="rounded-xl studio-surface-muted border studio-border p-3.5">
            <div className="flex items-center justify-between studio-text-muted">
              <span>{isAr ? 'الكتب' : 'Books'}</span>
              <BookOpen className="h-3.5 w-3.5 text-[#355E4B]" />
            </div>
            <div className="mt-1 font-serif text-xl font-bold">
              {ownerBooks.length}
            </div>
          </div>
        </div>
      </section>

      {/* Public Personal Books Showcase (Read-Only for Visitors, up to 2 featured + Full Collection) */}
      <section className="rounded-2xl border studio-border studio-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-serif text-lg font-semibold">
            <BookOpen className="h-4 w-4 text-[#C59B43]" />
            <span>
              {showAllBooks
                ? isAr
                  ? 'مجموعة الكتب الكاملة'
                  : 'Full Public Book Collection'
                : isAr
                  ? 'الكتب المختارة'
                  : 'Featured Personal Books'}{' '}
              ({displayedBooks.length}/{ownerBooks.length})
            </span>
          </div>
          {ownerBooks.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAllBooks((v) => !v)}
              className="rounded-xl border studio-border px-3.5 py-1.5 text-xs font-medium hover:border-[#C59B43]"
            >
              {showAllBooks
                ? isAr
                  ? 'عرض الكتب المختارة فقط'
                  : 'Show Featured Only (2)'
                : isAr
                  ? `عرض كل الكتب (${ownerBooks.length})`
                  : `Open Full Book Collection (${ownerBooks.length})`}
            </button>
          )}
        </div>

        {displayedBooks.length === 0 ? (
          <p className="text-xs studio-text-muted">
            {isAr
              ? 'لم يقم هذا المستخدم بمشاركة أي كتب بعد.'
              : 'No personal books shared on this profile yet.'}
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {displayedBooks.map((book) => (
              <article
                key={book.id}
                className="flex flex-col justify-between rounded-xl studio-surface-muted border studio-border p-4 text-xs space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: book.coverColor,
                        color: book.coverAccent,
                      }}
                    >
                      {book.pages.length} {isAr ? 'صفحة' : 'pages'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] studio-text-muted">
                      <Lock className="h-3 w-3" />
                      <span>{isAr ? 'للقراءة فقط' : 'Read-Only'}</span>
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-base font-semibold">
                    {book.title}
                  </h3>
                  {book.subtitle && (
                    <p className="text-[11px] studio-text-muted">{book.subtitle}</p>
                  )}
                  <p className="mt-1 studio-text-muted line-clamp-2">
                    {book.description}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t studio-border pt-2.5">
                  <span className="text-[11px] studio-text-muted">
                    {book.author || viewedProfile.displayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenedBook(book);
                    }}
                    className="rounded-lg bg-[#1C221E] px-3 py-1.5 text-[11px] font-semibold text-[#FAF7F0] hover:opacity-90"
                  >
                    {isAr ? 'قراءة الكتاب' : 'Read Book'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Read-Only Book Reader Modal (Fixed Header & Close Button) */}
      {openedBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2 sm:p-4 backdrop-blur-xs">
          <div role="dialog" aria-modal="true" aria-label={openedBook.title} className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border studio-border studio-surface shadow-2xl">
            {/* Fixed Non-Scrolling Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b studio-border px-5 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-[#C59B43] font-semibold">
                  <Lock className="h-3 w-3" />
                  <span>
                    {isAr ? 'وضع القراءة فقط — كتاب شخصي' : 'Read-Only Public Preview'}
                  </span>
                </div>
                <h2 className="font-serif text-lg font-semibold truncate">
                  {openedBook.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenedBook(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 studio-text-muted hover:bg-[#C59B43]/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Continuous vertical reader. The editor keeps its own page navigation. */}
            <div ref={readerViewportRef} className="min-h-0 flex-1 overflow-y-auto bg-[#1B1F1D]/10 p-3 sm:p-5">
              <div className="mx-auto flex w-full flex-col items-center gap-5">
                {openedBook.pages.map((page, pageIndex) => {
                  const dims = A4_DIMENSIONS[page.orientation];
                  const scale = Math.min(1, readerWidth / dims.width);
                  return (
                    <article key={page.id} className="shrink-0">
                      <div className="relative overflow-hidden rounded-lg border studio-border shadow-xl" style={{ width: dims.width * scale, height: dims.height * scale }}>
                       <div
                        style={{
                          width: dims.width,
                          height: dims.height,
                          backgroundColor: page.backgroundColor,
                          transform: `scale(${scale})`,
                          transformOrigin: 'top left',
                        }}
                        className="relative"
                       >
                      {page.elements.map((el) => (
                        <div
                          key={el.id}
                          style={{
                            position: 'absolute',
                            left: el.x,
                            top: el.y,
                            width: el.width,
                            height: el.height,
                            zIndex: el.zIndex,
                            opacity: el.opacity,
                            transform: el.rotation
                              ? `rotate(${el.rotation}deg)`
                              : undefined,
                          }}
                        >
                          {el.type === 'text' && (
                            <div
                              dir={el.style.direction}
                              style={{
                                fontFamily: el.style.fontFamily,
                                fontSize: el.style.fontSize,
                                fontWeight: el.style.fontWeight,
                                fontStyle: el.style.fontStyle,
                                textAlign: el.style.textAlign,
                                color: el.style.color,
                                backgroundColor: el.style.backgroundColor,
                                lineHeight: el.style.lineHeight,
                                padding: el.style.padding,
                                width: '100%',
                                height: '100%',
                                whiteSpace: 'pre-wrap',
                              }}
                            >
                              {el.content}
                            </div>
                          )}
                          {el.type === 'chessboard' && (
                            <div className="w-full h-full flex flex-col items-center">
                              <div
                                style={{
                                  width: Math.min(el.width, el.height - (el.caption ? 24 : 0)),
                                }}
                              >
                                <ChessboardView
                                  fen={el.fen}
                                  orientation={el.orientation}
                                  boardTheme={el.boardTheme}
                                  pieceSet={el.pieceSet}
                                  showCoordinates={el.showCoordinates}
                                  arrows={el.arrows}
                                  annotations={el.annotations}
                                />
                              </div>
                              {el.caption && (
                                <div className="mt-1 text-xs text-center text-[#5D6660]">
                                  {el.caption}
                                </div>
                              )}
                            </div>
                          )}
                          {el.type === 'image' && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={el.src}
                              alt={el.alt}
                              className="w-full h-full"
                              style={{
                                objectFit: el.objectFit,
                                objectPosition: `${el.crop.x}% ${el.crop.y}%`,
                                transform: `scale(${el.crop.scale})`,
                                borderRadius: el.borderRadius,
                                border: el.borderWidth ? `${el.borderWidth}px solid ${el.borderColor ?? '#D8D0C0'}` : undefined,
                              }}
                            />
                          )}
                          {el.type === 'shape' && (
                            <div
                              className="w-full h-full"
                              style={{
                                backgroundColor: el.fill,
                                border: `${el.strokeWidth}px solid ${el.stroke}`,
                                borderRadius:
                                  el.shapeKind === 'circle' ? '9999px' : el.borderRadius,
                              }}
                            />
                          )}
                          {el.type === 'table' && (
                            <table className="h-full w-full table-fixed border-collapse" style={{ fontSize: el.fontSize }}>
                              <tbody>
                                {el.cells.map((row, rowIndex) => {
                                  const header = el.hasHeaderRow && rowIndex === 0;
                                  const background = header ? el.headerBg : rowIndex % 2 ? el.altRowBg : el.cellBg;
                                  return <tr key={rowIndex} style={{ backgroundColor: background, color: header ? el.headerColor : el.textColor }}>
                                    {row.map((cell, cellIndex) => <td key={cellIndex} className="overflow-hidden border px-2 py-1 align-middle" style={{ borderColor: el.borderColor, fontWeight: header ? 700 : 400 }}>{cell}</td>)}
                                  </tr>;
                                })}
                              </tbody>
                            </table>
                          )}
                          {el.type === 'piece' && (
                            <div className="flex h-full w-full items-center justify-center">
                              <ChessPieceSvg piece={el.piece} pieceSet={el.pieceSet} className="h-full w-full" />
                            </div>
                          )}
                        </div>
                      ))}
                       </div>
                      </div>
                      <p className="mt-1 text-center text-[10px] text-[#5A635D]">{isAr ? `صفحة ${pageIndex + 1} من ${openedBook.pages.length}` : `Page ${pageIndex + 1} of ${openedBook.pages.length}`}</p>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
