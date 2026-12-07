'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  HardDrive,
  Plus,
  Shield,
  Trash2,
  Video,
} from 'lucide-react';
import {
  AuditLogEntry,
  ChessChannelItem,
  FamousChessBook,
  InteractiveCourse,
  Locale,
  StorageCategoryBreakdown,
} from '@/types/studio';

interface AdminWorkspaceProps {
  locale: Locale;
  isTrustedOwner: boolean;
  channels: ChessChannelItem[];
  courses: InteractiveCourse[];
  famousBooks: FamousChessBook[];
  auditLogs: AuditLogEntry[];
  storageQuotaMb: number;
  maxPersonalBooks: number;
  storageBreakdown: StorageCategoryBreakdown;
  onUpdateChannels: (next: ChessChannelItem[]) => void;
  onUpdateCourses: (next: InteractiveCourse[]) => void;
  onUpdateFamousBooks: (next: FamousChessBook[]) => void;
  onUpdateQuotaMb: (mb: number) => void;
  onUpdateMaxPersonalBooks: (max: number) => void;
  onAppendAudit: (action: string, target: string, details?: string) => void;
}

export function AdminWorkspace({
  locale,
  isTrustedOwner,
  channels,
  courses,
  famousBooks,
  auditLogs,
  storageQuotaMb,
  maxPersonalBooks,
  storageBreakdown,
  onUpdateChannels,
  onUpdateCourses,
  onUpdateFamousBooks,
  onUpdateQuotaMb,
  onUpdateMaxPersonalBooks,
  onAppendAudit,
}: AdminWorkspaceProps) {
  const isAr = locale === 'ar';
  const [tab, setTab] = useState<'channels' | 'learning' | 'storage' | 'audit'>('channels');

  // Channel quick add
  const [chName, setChName] = useState('');
  const [chHandle, setChHandle] = useState('');
  const [chUrl, setChUrl] = useState('');
  const [chImage, setChImage] = useState('');
  const [chCat, setChCat] = useState<ChessChannelItem['category']>('instruction');

  // Famous book quick add
  const [bkTitle, setBkTitle] = useState('');
  const [bkAuthor, setBkAuthor] = useState('');
  const [bkYear, setBkYear] = useState('1925');
  const [bkUrl, setBkUrl] = useState('');
  const [bkCopyright, setBkCopyright] = useState<'public-domain' | 'copyrighted'>('public-domain');

  // Course quick add
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');

  if (!isTrustedOwner) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-center">
        <Shield className="mx-auto h-10 w-10 text-[#B84A39]" />
        <h1 className="mt-3 font-serif text-2xl font-semibold">
          {isAr ? 'وصول مقيد للمالك فقط' : 'Owner Access Required'}
        </h1>
        <p className="mt-1 text-sm studio-text-muted">
          {isAr
            ? 'إدارة التعلم ودليل الشطرنج متاحة لمالك المنصة فقط.'
            : 'Learning, Chess Directory, and Platform Limits are restricted to the platform owner.'}
        </p>
      </main>
    );
  }

  const moveChannel = (id: string, dir: -1 | 1) => {
    const sorted = [...channels].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((c) => c.id === id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return;
    const temp = sorted[idx];
    sorted[idx] = sorted[targetIdx];
    sorted[targetIdx] = temp;
    const reordered = sorted.map((c, i) => ({ ...c, order: i + 1 }));
    onUpdateChannels(reordered);
    onAppendAudit('REORDER_CHANNEL', temp.name);
  };

  const handleAddChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chName.trim() || !chUrl.trim()) return;
    const next: ChessChannelItem = {
      id: `ch_${Date.now().toString(36)}`,
      name: chName.trim(),
      handle: chHandle.trim() || `@${chName.trim().replace(/\s+/g, '')}`,
      url: chUrl.trim(),
      imageUrl: chImage.trim() || undefined,
      category: chCat,
      order: channels.length + 1,
      visible: true,
    };
    onUpdateChannels([...channels, next]);
    onAppendAudit('ADD_CHANNEL', next.name);
    setChName('');
    setChHandle('');
    setChUrl('');
    setChImage('');
  };

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bkTitle.trim() || !bkAuthor.trim() || !bkUrl.trim()) return;
    const next: FamousChessBook = {
      id: `fcb_${Date.now().toString(36)}`,
      title: bkTitle.trim(),
      author: bkAuthor.trim(),
      publicationYear: Number(bkYear) || 1950,
      category: 'strategy',
      copyrightStatus: bkCopyright,
      sourceLabel:
        bkCopyright === 'public-domain'
          ? 'Open Access / Public Domain'
          : 'Official Publisher Reference',
      url: bkUrl.trim(),
      description: 'Added via CHESSIUM Admin.',
      coverColor: '#1C221E',
      coverAccent: '#D4AF61',
      order: famousBooks.length + 1,
      visible: true,
    };
    onUpdateFamousBooks([...famousBooks, next]);
    onAppendAudit('ADD_FAMOUS_BOOK', next.title);
    setBkTitle('');
    setBkAuthor('');
    setBkUrl('');
  };

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim()) return;
    const courseId = `course_${Date.now().toString(36)}`;
    const next: InteractiveCourse = {
      id: courseId,
      title: courseTitle.trim(),
      description: courseDesc.trim() || 'Interactive CHESSIUM course.',
      difficulty: 'beginner',
      order: courses.length + 1,
      levels: [
        {
          id: `lvl_${Date.now().toString(36)}`,
          courseId,
          title: 'Level 1: Foundations',
          description: 'Core interactive concepts.',
          order: 1,
          lessons: [],
        },
      ],
    };
    onUpdateCourses([...courses, next]);
    onAppendAudit('ADD_COURSE', next.title);
    setCourseTitle('');
    setCourseDesc('');
  };

  return (
    <main className="mx-auto w-full max-w-6xl overflow-x-hidden px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#355E4B]/15 px-3 py-1 text-[11px] font-semibold text-[#355E4B]">
            <Shield className="h-3.5 w-3.5" />
            <span>{isAr ? 'إدارة المالك' : 'Owner Platform Management'}</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
            {isAr ? 'لوحة إدارة CHESSIUM' : 'CHESSIUM Admin Console'}
          </h1>
          <p className="mt-1 text-sm studio-text-muted">
            {isAr
              ? 'تحكم كامل في دليل القنوات، الدورات التفاعلية، الكتب الشهيرة، وحدود التخزين.'
              : 'Manage Chess Directory channels, interactive Learning courses, Famous Chess Books, and storage limits.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'channels', label: isAr ? 'دليل القنوات' : 'Chess Directory', icon: Video },
            { id: 'learning', label: isAr ? 'التعلّم والكتب' : 'Learning & Books', icon: GraduationCap },
            { id: 'storage', label: isAr ? 'الحدود والتخزين' : 'Storage & Limits', icon: HardDrive },
            { id: 'audit', label: isAr ? 'السجل' : 'Audit Log', icon: BookOpen },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  tab === item.id
                    ? 'bg-[#1C221E] text-[#FAF7F0]'
                    : 'border studio-border studio-surface hover:border-[#C59B43]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#C59B43]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'channels' && (
        <section className="space-y-5">
          <form
            onSubmit={handleAddChannel}
            className="rounded-2xl border studio-border studio-surface p-5 grid gap-3 sm:grid-cols-5 items-end"
          >
            <label className="text-xs font-medium">
              {isAr ? 'اسم القناة' : 'Channel Name'}
              <input
                type="text"
                value={chName}
                onChange={(e) => setChName(e.target.value)}
                placeholder="GothamChess"
                className="mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium">
              {isAr ? 'المعرّف' : '@Handle'}
              <input
                type="text"
                value={chHandle}
                onChange={(e) => setChHandle(e.target.value)}
                placeholder="@GothamChess"
                className="mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium">
              {isAr ? 'رابط القناة' : 'Channel URL'}
              <input
                type="url"
                value={chUrl}
                onChange={(e) => setChUrl(e.target.value)}
                placeholder="https://www.youtube.com/@..."
                className="mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium">
              {isAr ? 'التصنيف والصورة' : 'Category'}
              <select
                value={chCat}
                onChange={(e) =>
                  setChCat(e.target.value as ChessChannelItem['category'])
                }
                className="mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs"
              >
                <option value="instruction">Instruction</option>
                <option value="grandmaster">Grandmaster</option>
                <option value="analysis">Analysis</option>
                <option value="news">News</option>
                <option value="entertainment">Entertainment</option>
              </select>
            </label>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#355E4B] px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isAr ? 'إضافة قناة' : 'Add Channel'}</span>
            </button>
          </form>

          <div className="rounded-2xl border studio-border studio-surface divide-y studio-border max-h-[460px] overflow-y-auto">
            {[...channels]
              .sort((a, b) => a.order - b.order)
              .map((ch) => (
                <div
                  key={ch.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <span className="font-mono text-[11px] text-[#C59B43] w-7">
                      #{ch.order}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{ch.name}</div>
                      <div className="text-[11px] studio-text-muted truncate">
                        {ch.handle} · {ch.url}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveChannel(ch.id, -1)}
                      className="rounded-lg border studio-border p-1.5 hover:border-[#C59B43]"
                      title="Move Up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveChannel(ch.id, 1)}
                      className="rounded-lg border studio-border p-1.5 hover:border-[#C59B43]"
                      title="Move Down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateChannels(
                          channels.map((item) =>
                            item.id === ch.id
                              ? { ...item, visible: !item.visible }
                              : item
                          )
                        );
                      }}
                      className="rounded-lg border studio-border p-1.5 hover:border-[#C59B43]"
                      title={ch.visible ? 'Hide' : 'Show'}
                    >
                      {ch.visible ? (
                        <Eye className="h-3.5 w-3.5 text-[#355E4B]" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 studio-text-muted" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateChannels(
                          channels.filter((item) => item.id !== ch.id)
                        );
                        onAppendAudit('DELETE_CHANNEL', ch.name);
                      }}
                      className="rounded-lg border border-[#B84A39]/30 p-1.5 text-[#B84A39]"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {tab === 'learning' && (
        <section className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border studio-border studio-surface p-5 space-y-4">
            <h2 className="font-serif text-lg font-semibold">
              {isAr ? 'الدورات التفاعلية' : 'Interactive Courses'} ({courses.length})
            </h2>
            <form onSubmit={handleAddCourse} className="space-y-2.5">
              <input
                type="text"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder={isAr ? 'عنوان الدورة' : 'Course title'}
                className="w-full rounded-lg border px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                value={courseDesc}
                onChange={(e) => setCourseDesc(e.target.value)}
                placeholder={isAr ? 'وصف مختصر' : 'Short description'}
                className="w-full rounded-lg border px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#355E4B] px-4 py-1.5 text-xs font-semibold text-white"
              >
                {isAr ? 'إضافة دورة' : 'Add Course'}
              </button>
            </form>
            <div className="space-y-2">
              {courses.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border studio-border p-3 text-xs"
                >
                  <div>
                    <div className="font-semibold">{c.title}</div>
                    <div className="text-[11px] studio-text-muted">
                      {c.levels.length} levels
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateCourses(courses.filter((x) => x.id !== c.id));
                      onAppendAudit('DELETE_COURSE', c.title);
                    }}
                    className="rounded-lg p-1.5 text-[#B84A39] hover:bg-[#B84A39]/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border studio-border studio-surface p-5 space-y-4">
            <h2 className="font-serif text-lg font-semibold">
              {isAr ? 'أشهر كتب الشطرنج' : 'Famous Chess Books'} ({famousBooks.length})
            </h2>
            <form onSubmit={handleAddBook} className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={bkTitle}
                onChange={(e) => setBkTitle(e.target.value)}
                placeholder={isAr ? 'عنوان الكتاب' : 'Book title'}
                className="rounded-lg border px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={bkAuthor}
                onChange={(e) => setBkAuthor(e.target.value)}
                placeholder={isAr ? 'المؤلف' : 'Author'}
                className="rounded-lg border px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                value={bkYear}
                onChange={(e) => setBkYear(e.target.value)}
                placeholder="Year"
                className="rounded-lg border px-2.5 py-1.5 text-xs"
              />
              <select
                value={bkCopyright}
                onChange={(e) =>
                  setBkCopyright(e.target.value as 'public-domain' | 'copyrighted')
                }
                className="rounded-lg border px-2.5 py-1.5 text-xs"
              >
                <option value="public-domain">Public Domain</option>
                <option value="copyrighted">Copyrighted (Official Link)</option>
              </select>
              <input
                type="url"
                value={bkUrl}
                onChange={(e) => setBkUrl(e.target.value)}
                placeholder="https://..."
                className="sm:col-span-2 rounded-lg border px-2.5 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="sm:col-span-2 rounded-xl bg-[#1C221E] px-4 py-1.5 text-xs font-semibold text-[#FAF7F0]"
              >
                {isAr ? 'إضافة كتاب' : 'Add Chess Book'}
              </button>
            </form>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {famousBooks.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl border studio-border p-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{b.title}</div>
                    <div className="text-[10px] studio-text-muted">
                      {b.author} ({b.publicationYear}) · {b.copyrightStatus}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateFamousBooks(famousBooks.filter((x) => x.id !== b.id));
                      onAppendAudit('DELETE_FAMOUS_BOOK', b.title);
                    }}
                    className="rounded-lg p-1.5 text-[#B84A39]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {tab === 'storage' && (
        <section className="rounded-2xl border studio-border studio-surface p-5 space-y-4">
          <h2 className="font-serif text-lg font-semibold">
            {isAr ? 'حدود التخزين والكتب الشخصية' : 'Configurable Storage & Book Limits'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-medium space-y-1">
              <span>{isAr ? 'حد التخزين لكل مستخدم (MB)' : 'Per-User Storage Quota (MB)'}</span>
              <input
                type="number"
                min={10}
                max={2000}
                value={storageQuotaMb}
                onChange={(e) => onUpdateQuotaMb(Number(e.target.value) || 250)}
                className="w-full rounded-lg border px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium space-y-1">
              <span>{isAr ? 'الحد الأقصى للكتب الشخصية' : 'Max Personal Books Per User'}</span>
              <input
                type="number"
                min={1}
                max={100}
                value={maxPersonalBooks}
                onChange={(e) =>
                  onUpdateMaxPersonalBooks(Number(e.target.value) || 12)
                }
                className="w-full rounded-lg border px-3 py-1.5 text-xs"
              />
            </label>
          </div>
          <div className="rounded-xl studio-surface-muted border studio-border p-4 text-xs space-y-1">
            <div className="font-semibold">
              {isAr ? 'الاستهلاك الفعلي الحالي:' : 'Current Actual Usage:'}{' '}
              {(storageBreakdown.totalUsedBytes / (1024 * 1024)).toFixed(2)} MB
            </div>
            <p className="studio-text-muted">
              {isAr
                ? 'المحتوى العام المملوك للمنصة (التعلّم ودليل القنوات) لا يُحتسب ضمن حصة المستخدم.'
                : 'Shared platform-owned Learning and Chess Directory content is excluded from user personal quotas.'}
            </p>
          </div>
        </section>
      )}

      {tab === 'audit' && (
        <section className="rounded-2xl border studio-border studio-surface p-5 space-y-3">
          <h2 className="font-serif text-lg font-semibold">
            {isAr ? 'سجل التدقيق الإداري' : 'Administrative Audit Log'}
          </h2>
          {auditLogs.length === 0 ? (
            <p className="text-xs studio-text-muted">
              {isAr ? 'لا توجد أحداث مسجلة بعد.' : 'No audit entries recorded yet.'}
            </p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between rounded-xl border studio-border px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-[#C59B43]">
                      {log.action}
                    </span>{' '}
                    · <span>{log.target}</span>
                  </div>
                  <span className="text-[10px] studio-text-muted">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
