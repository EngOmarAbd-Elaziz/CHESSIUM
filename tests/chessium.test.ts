import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import {
  AI_BOTS,
  analyzePlayedGame,
  analyzePlayedGameAsync,
  calculateNewElo,
  pickAiMove,
} from '../src/lib/chessAi.ts';
import {
  getEmbeddingModelConfig,
  getServerModelRegistry,
} from '../src/lib/aiGateway.ts';
import { validateSmtpConfig } from '../src/lib/email/smtp.ts';
import { sendChessiumEmail } from '../src/lib/email/send-email.ts';
import { buildAccountIdEmail } from '../src/lib/email/templates/account-id.ts';
import { buildWelcomeEmail } from '../src/lib/email/templates/welcome.ts';
import { buildAccountCompletionEmail } from '../src/lib/email/templates/onboarding.ts';
import { buildEmailChangeOtpEmail } from '../src/lib/email/templates/email-change-otp.ts';
import { buildPasswordResetOtpEmail } from '../src/lib/email/templates/password-reset-otp.ts';
import { buildSecurityNotificationEmail } from '../src/lib/email/templates/security-notification.ts';
import { buildSubscriptionNotificationEmail } from '../src/lib/email/templates/subscription-notification.ts';
import {
  buildFenFromPlacement,
  generateBoardSvgString,
  parseFenPlacement,
} from '../src/lib/chessThemes.ts';
import {
  ALL_PAGE_TEMPLATES,
  buildTemplatePage,
} from '../src/lib/templatesCatalog.ts';
import { DEFAULT_CHESS_CHANNELS } from '../src/lib/chessChannels.ts';
import {
  DEFAULT_FAMOUS_CHESS_BOOKS,
  DEFAULT_INTERACTIVE_COURSES,
} from '../src/lib/learningCourses.ts';
import {
  canViewFriendsList,
  sanitizeFriendsResponse,
} from '../src/lib/friendsPrivacy.ts';
import {
  createHistoryStack,
  pushHistoryState,
  redoHistoryState,
  undoHistoryState,
} from '../src/lib/boardHistory.ts';
import {
  computeHeroBoardTiltTarget,
  computeTiltFromPointer,
  HERO_TILT_REST,
  stepHeroTiltLerp,
} from '../src/lib/tiltMath.ts';
import {
  syncProvisionedUserProfile,
  type ProvisionedUserRow,
  type UserSyncAdapter,
} from '../src/lib/supabase/sync-user.ts';
import {
  clearEmailIdempotencyForTests,
  withEmailIdempotency,
} from '../src/lib/email/idempotency.ts';
import {
  classifyMfaState,
  unenrollUnverifiedTotpFactors,
} from '../src/lib/supabase/mfa-lifecycle.ts';
import {
  createFloatingPieces,
  detectPieceCapture,
  stepFloatingPieces,
} from '../src/lib/floatingChessBg.ts';
import { renderPrimaryButton } from '../src/lib/email/templates/shared/layout.ts';
import fs from 'node:fs';

test('Preserves all 7 Elo-calibrated chess bots (400–2400)', () => {
  assert.equal(AI_BOTS.length, 7);
  const expected = [
    ['Mariam (Novice)', 400],
    ['Nijar (Casual)', 800],
    ['Ahmed (Club Player)', 1200],
    ['Omar (Intermediate)', 1500],
    ['Ali (Advanced)', 1800],
    ['Alaa (Master)', 2100],
    ['Layla (Grandmaster)', 2400],
  ];
  AI_BOTS.forEach((bot, idx) => {
    assert.equal(bot.nameEn, expected[idx][0]);
    assert.equal(bot.elo, expected[idx][1]);
  });
});

test('pickAiMove returns a legal move and calculateNewElo updates rating', () => {
  const chess = new Chess();
  const move = pickAiMove(chess, AI_BOTS[2]);
  assert.ok(move, 'Expected a legal move for Ahmed (1200)');
  const applied = chess.move(move);
  assert.ok(applied, 'Move must be legal in chess.js');

  const win = calculateNewElo(1200, 1200, 1);
  assert.equal(win.delta, 16);
  assert.equal(win.newElo, 1216);
});

test('analyzePlayedGame computes accuracy and move classifications', () => {
  const result = analyzePlayedGame('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6');
  assert.equal(result.moves.length, 6);
  assert.ok(result.whiteAccuracy >= 0 && result.whiteAccuracy <= 100);
  assert.ok(result.blackAccuracy >= 0 && result.blackAccuracy <= 100);
});

test('AI Gateway registry exposes exact 5 approved Cloudflare chat models + Gemini + 768d embeddinggemma-2, and no Groq/OpenRouter', () => {
  const models = getServerModelRegistry();
  const cfModels = models.filter((m) => m.provider === 'cloudflare');
  const geminiModels = models.filter((m) => m.provider === 'gemini');
  assert.deepEqual(
    cfModels.map((m) => m.id),
    [
      '@cf/openai/gpt-oss-20b',
      '@cf/zai-org/glm-4.7-flash',
      '@cf/ibm-granite/granite-4.0-h-micro',
      '@cf/meta/llama-4-scout-17b-16e-instruct',
      '@cf/mistralai/mistral-small-3.1-24b-instruct',
    ]
  );
  assert.deepEqual(
    geminiModels.map((m) => m.id),
    ['gemini-3.5-flash-lite']
  );
  assert.equal(models.length, 6);
  for (const m of models) {
    assert.equal(m.tier, 'free');
    assert.equal('apiKey' in m, false);
    assert.ok(m.provider === 'cloudflare' || m.provider === 'gemini');
    assert.ok(!JSON.stringify(m).toLowerCase().includes('groq'));
    assert.ok(!JSON.stringify(m).toLowerCase().includes('openrouter'));
  }

  const emb = getEmbeddingModelConfig();
  assert.equal(emb.id, '@cf/google/embeddinggemma-2');
  assert.equal(emb.provider, 'cloudflare');
  assert.equal(emb.dimensions, 768);
});

test('Chess analysis handles checkmate, explanations, invalid PGN, and async cancellation', async () => {
  const mateRes = analyzePlayedGame('1. f3 e5 2. g4 Qh4#');
  assert.equal(mateRes.moves.length, 4);
  const lastMove = mateRes.moves[3];
  assert.equal(lastMove.isCheckmate, true);
  assert.equal(lastMove.classification, 'best');
  assert.ok(lastMove.explanationEn.toLowerCase().includes('checkmate'));
  assert.ok(lastMove.explanationAr.length > 0);

  assert.throws(() => analyzePlayedGame(''), /Empty PGN/);
  assert.throws(() => analyzePlayedGame('not-a-valid-pgn-999'), /Invalid PGN/);

  const ac = new AbortController();
  ac.abort();
  await assert.rejects(
    () => analyzePlayedGameAsync('1. e4 e5 2. Nf3 Nc6', { signal: ac.signal }),
    (err: unknown) => (err as Error)?.name === 'AbortError'
  );
});

test('FEN placement round-trip and SVG diagram generation', () => {
  const startFen = new Chess().fen();
  const map = parseFenPlacement(startFen);
  assert.equal(map.e1, 'wK');
  assert.equal(map.e8, 'bK');
  const rebuilt = buildFenFromPlacement(map, 'w');
  assert.equal(rebuilt.split(' ')[0], startFen.split(' ')[0]);

  const svg = generateBoardSvgString({
    fen: startFen,
    orientation: 'white',
    boardTheme: 'sage',
    pieceSet: 'classic',
    showCoordinates: true,
    arrows: [{ from: 'e2', to: 'e4', color: '#C59B43' }],
    annotations: [{ square: 'e4', type: 'highlight', color: '#355E4B' }],
  });
  assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
});

test('All 14 A4 templates build valid pages', () => {
  assert.equal(ALL_PAGE_TEMPLATES.length, 14);
  for (const tpl of ALL_PAGE_TEMPLATES) {
    const page = buildTemplatePage('book_test', 0, tpl.id, 'en', 'portrait');
    assert.ok(page.elements.length > 0, `Template ${tpl.id} should have elements`);
  }
});

test('Chess Directory has 100 curated channels and Learning has 6 valid courses & books', () => {
  assert.equal(DEFAULT_CHESS_CHANNELS.length, 100);
  assert.equal(DEFAULT_INTERACTIVE_COURSES.length, 6);
  assert.ok(DEFAULT_FAMOUS_CHESS_BOOKS.length >= 5);

  for (const course of DEFAULT_INTERACTIVE_COURSES) {
    for (const level of course.levels) {
      for (const lesson of level.lessons) {
        for (const step of lesson.steps) {
          const g = new Chess(step.fen);
          if (step.requiredMove) {
            const move = g.move({
              from: step.requiredMove.from,
              to: step.requiredMove.to,
              promotion: 'q',
            });
            assert.ok(
              move,
              `Lesson ${lesson.id} step ${step.id} requiredMove ${step.requiredMove.from}->${step.requiredMove.to} must be legal`
            );
          }
        }
      }
    }
  }
});

test('analyzePlayedGameAsync produces identical analysis without blocking', async () => {
  const samplePgn = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5';
  const syncRes = analyzePlayedGame(samplePgn);
  const asyncRes = await analyzePlayedGameAsync(samplePgn);
  assert.equal(asyncRes.moves.length, syncRes.moves.length);
  assert.equal(asyncRes.whiteAccuracy, syncRes.whiteAccuracy);
  assert.equal(asyncRes.blackAccuracy, syncRes.blackAccuracy);
});

test('All 7 CHESSIUM email templates render English-only HTML & text and escape dynamic HTML', () => {
  const xssName = '<script>alert("xss")</script>';
  const templates = [
    buildAccountIdEmail({ accountId: 'acc_test123', recipientName: xssName }),
    buildWelcomeEmail({ recipientName: xssName }),
    buildAccountCompletionEmail({ recipientName: xssName }),
    buildEmailChangeOtpEmail({ otp: '654321', expiresMinutes: 10 }),
    buildPasswordResetOtpEmail({ otp: '123456', expiresMinutes: 10 }),
    buildSecurityNotificationEmail({ event: 'password-changed' }),
    buildSubscriptionNotificationEmail({ recipientName: xssName, status: 'planned', currentQuotaMb: 25 }),
  ];

  const arabicRe = /[\u0600-\u06FF]/;
  for (const tpl of templates) {
    assert.ok(tpl.subject.length > 5);
    assert.ok(tpl.html.includes('<!DOCTYPE html>') && tpl.html.includes('CHESSIUM'));
    assert.ok(tpl.text.length > 20);
    assert.ok(!tpl.html.includes('<script>alert'), 'HTML must escape dynamic script tags');
    assert.ok(!arabicRe.test(tpl.subject) && !arabicRe.test(tpl.html) && !arabicRe.test(tpl.text), 'Emails must be English-only');
  }
});

test('SMTP config validation and sendChessiumEmail handle missing config & invalid email safely', async () => {
  const prevUser = process.env.SMTP_USER;
  const prevPass = process.env.SMTP_PASS;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;

  const check = validateSmtpConfig();
  assert.equal(check.ok, false);

  const badEmailRes = await sendChessiumEmail({
    to: 'not-an-email',
    subject: 'Test',
    html: '<p>Test</p>',
    text: 'Test',
  });
  assert.equal(badEmailRes.ok, false);

  const unconfiguredRes = await sendChessiumEmail({
    to: 'player@example.com',
    subject: 'Test',
    html: '<p>Test</p>',
    text: 'Test',
  });
  assert.equal(unconfiguredRes.ok, false);
  assert.equal(unconfiguredRes.unconfigured, true);

  if (prevUser !== undefined) process.env.SMTP_USER = prevUser;
  if (prevPass !== undefined) process.env.SMTP_PASS = prevPass;
});

test('Pawn promotion supports Queen, Rook, Bishop, and Knight for White and Black with accurate SAN/PGN/FEN', () => {
  const pieces = ['q', 'r', 'b', 'n'] as const;
  const expectedSanSuffix: Record<(typeof pieces)[number], string> = {
    q: '=Q',
    r: '=R',
    b: '=B',
    n: '=N',
  };

  for (const piece of pieces) {
    // White pawn on a7 promoting on a8
    const whiteGame = new Chess('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    const wMove = whiteGame.move({ from: 'a7', to: 'a8', promotion: piece });
    assert.ok(wMove, `White promotion to ${piece} should be legal`);
    assert.equal(wMove.promotion, piece);
    assert.ok(wMove.san.includes(expectedSanSuffix[piece]), `White SAN ${wMove.san} should include ${expectedSanSuffix[piece]}`);
    assert.ok(whiteGame.pgn().includes(expectedSanSuffix[piece]), `White PGN should record ${expectedSanSuffix[piece]}`);
    assert.equal(whiteGame.get('a8')?.type, piece);
    assert.equal(whiteGame.get('a8')?.color, 'w');

    // Black pawn on a2 promoting on a1
    const blackGame = new Chess('4k3/8/8/8/8/8/p7/4K3 b - - 0 1');
    const bMove = blackGame.move({ from: 'a2', to: 'a1', promotion: piece });
    assert.ok(bMove, `Black promotion to ${piece} should be legal`);
    assert.equal(bMove.promotion, piece);
    assert.ok(bMove.san.includes(expectedSanSuffix[piece]), `Black SAN ${bMove.san} should include ${expectedSanSuffix[piece]}`);
    assert.ok(blackGame.pgn().includes(expectedSanSuffix[piece]), `Black PGN should record ${expectedSanSuffix[piece]}`);
    assert.equal(blackGame.get('a1')?.type, piece);
    assert.equal(blackGame.get('a1')?.color, 'b');
  }
});

test('Friends privacy enforces showFriendsList for visitors while preserving owner access, search, and pagination', () => {
  const sampleFriends = [
    { id: 'f1', displayName: 'Mariam Hassan', username: 'mariam' },
    { id: 'f2', displayName: 'Omar Ali', username: 'omar' },
    { id: 'f3', displayName: 'Layla Mansour', username: 'layla' },
  ];

  assert.equal(canViewFriendsList({ targetAuthId: 'u1', viewerAuthId: 'u2', showFriendsList: false }), false);
  assert.equal(canViewFriendsList({ targetAuthId: 'u1', viewerAuthId: null, showFriendsList: false }), false);
  assert.equal(canViewFriendsList({ targetAuthId: 'u1', viewerAuthId: 'u1', showFriendsList: false }), true);
  assert.equal(canViewFriendsList({ targetAuthId: 'u1', viewerAuthId: 'u2', showFriendsList: true }), true);

  const hiddenForVisitor = sanitizeFriendsResponse({
    targetAuthId: 'u1',
    viewerAuthId: 'u2',
    showFriendsList: false,
    friends: sampleFriends,
    page: 1,
    limit: 20,
  });
  assert.equal(hiddenForVisitor.visible, false);
  assert.equal(hiddenForVisitor.friends.length, 0);
  assert.equal(hiddenForVisitor.totalCount, null);

  const visibleForOwner = sanitizeFriendsResponse({
    targetAuthId: 'u1',
    viewerAuthId: 'u1',
    showFriendsList: false,
    friends: sampleFriends,
    page: 1,
    limit: 20,
  });
  assert.equal(visibleForOwner.visible, true);
  assert.equal(visibleForOwner.totalCount, 3);
  assert.equal(visibleForOwner.friends.length, 3);

  const searched = sanitizeFriendsResponse({
    targetAuthId: 'u1',
    viewerAuthId: 'u2',
    showFriendsList: true,
    friends: sampleFriends,
    page: 1,
    limit: 20,
    query: 'omar',
  });
  assert.equal(searched.visible, true);
  assert.equal(searched.totalCount, 1);
  assert.equal(searched.friends[0]?.id, 'f2');

  const paged = sanitizeFriendsResponse({
    targetAuthId: 'u1',
    viewerAuthId: 'u2',
    showFriendsList: true,
    friends: sampleFriends,
    page: 2,
    limit: 2,
  });
  assert.equal(paged.totalCount, 3);
  assert.equal(paged.friends.length, 1);
  assert.equal(paged.friends[0]?.id, 'f3');
  assert.equal(paged.hasMore, false);
});

test('Redesigned CHESSIUM email templates include brand palette, dark header/footer, and OTP contrast', () => {
  const otpEmail = buildPasswordResetOtpEmail({ otp: '789012', expiresMinutes: 10 });
  assert.ok(otpEmail.html.includes('#FFFDF8'), 'Email body should use Warm Ivory #FFFDF8');
  assert.ok(otpEmail.html.includes('#0B1626'), 'Email header/OTP box should use CHESSIUM dark #0B1626');
  assert.ok(otpEmail.html.includes('789012'));
  assert.ok(otpEmail.text.includes('789012'));

  const welcomeEmail = buildWelcomeEmail({ recipientName: 'Grandmaster' });
  assert.ok(welcomeEmail.html.includes('#FFFDF8'));
  assert.ok(welcomeEmail.html.includes('#0B1626'));
  assert.ok(welcomeEmail.html.includes('Grandmaster'));
});

test('En passant supports valid White & Black captures, expiration, king-safety pins, and FEN/PGN', () => {
  // 1. Valid White en passant capture: 1. e4 a6 2. e5 d5 3. exd6 e.p.
  const whiteEp = new Chess();
  whiteEp.move('e4');
  whiteEp.move('a6');
  whiteEp.move('e5');
  whiteEp.move('d5');
  assert.ok(whiteEp.fen().includes(' d6 '), 'FEN should record d6 en passant target square');
  const wCapture = whiteEp.move({ from: 'e5', to: 'd6' });
  assert.ok(wCapture, 'White en passant e5xd6 must be legal');
  assert.ok(wCapture.isEnPassant(), 'Move flag must mark en passant');
  assert.equal(whiteEp.get('d5'), undefined, 'Captured Black pawn on d5 must be removed');
  assert.equal(whiteEp.get('d6')?.type, 'p');
  assert.equal(whiteEp.get('d6')?.color, 'w');
  assert.ok(whiteEp.pgn().includes('exd6'), 'PGN must record exd6');

  // 2. Valid Black en passant capture: 1. a3 e5 2. h3 e4 3. d4 exd3 e.p.
  const blackEp = new Chess();
  blackEp.move('a3');
  blackEp.move('e5');
  blackEp.move('h3');
  blackEp.move('e4');
  blackEp.move('d4');
  assert.ok(blackEp.fen().includes(' d3 '), 'FEN should record d3 en passant target square');
  const bCapture = blackEp.move({ from: 'e4', to: 'd3' });
  assert.ok(bCapture && bCapture.isEnPassant(), 'Black en passant e4xd3 must be legal');
  assert.equal(blackEp.get('d4'), undefined, 'Captured White pawn on d4 must be removed');
  assert.equal(blackEp.get('d3')?.color, 'b');

  // 3. Expired en passant opportunity (1. e4 a6 2. e5 d5 3. Nf3 a5 -> exd6 no longer legal)
  const expiredEp = new Chess();
  expiredEp.move('e4');
  expiredEp.move('a6');
  expiredEp.move('e5');
  expiredEp.move('d5');
  expiredEp.move('Nf3');
  expiredEp.move('a5');
  assert.throws(() => expiredEp.move({ from: 'e5', to: 'd6' }), 'Expired en passant must be rejected');

  // 4. Invalid en passant when pawn moved only 1 square (d6 then d5)
  const oneSquare = new Chess();
  oneSquare.move('e4');
  oneSquare.move('d6');
  oneSquare.move('e5');
  oneSquare.move('d5');
  assert.throws(() => oneSquare.move({ from: 'e5', to: 'd6' }), 'En passant must not work on single-square advance');

  // 5. Horizontal king-safety pin: White Ke5, Pe5; Black Pd5, Ra5 (after ...d5, e5xd6 exposes Ke5 to Ra5!)
  const pinnedEp = new Chess('4k3/8/8/r2pPK2/8/8/8/8 w - d6 0 1');
  assert.throws(() => pinnedEp.move({ from: 'e5', to: 'd6' }), 'En passant exposing own king horizontally must be illegal');
});

test('Chess Lab history stack supports push, undo, redo, and branch reset', () => {
  let stack = createHistoryStack('fen_0');
  stack = pushHistoryState(stack, 'fen_1');
  stack = pushHistoryState(stack, 'fen_2');
  assert.equal(stack.present, 'fen_2');
  assert.equal(stack.past.length, 2);

  stack = undoHistoryState(stack);
  assert.equal(stack.present, 'fen_1');
  assert.deepEqual(stack.future, ['fen_2']);

  stack = redoHistoryState(stack);
  assert.equal(stack.present, 'fen_2');
  assert.equal(stack.future.length, 0);

  stack = undoHistoryState(stack);
  stack = pushHistoryState(stack, 'fen_branch');
  assert.equal(stack.present, 'fen_branch');
  assert.equal(stack.future.length, 0, 'New edit after undo must clear redo future');
});

test('3D card tilt math bounds angles and handles center/zero dimensions safely', () => {
  const rect = { left: 100, top: 200, width: 200, height: 100 };
  const center = computeTiltFromPointer(200, 250, rect, 5);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);

  const topRight = computeTiltFromPointer(300, 200, rect, 5);
  assert.equal(topRight.rotateX, 5);
  assert.equal(topRight.rotateY, 5);

  const zeroRect = computeTiltFromPointer(50, 50, { left: 0, top: 0, width: 0, height: 0 }, 5);
  assert.equal(zeroRect.rotateX, 0);
  assert.equal(zeroRect.rotateY, 0);
});

test('Obsolete AI Provider Keys Needed warning is removed from notifications storage', () => {
  const storageSrc = fs.readFileSync(new URL('../src/lib/storage.ts', import.meta.url), 'utf8');
  assert.ok(
    !storageSrc.includes('AI Provider Keys Needed for Live LLM Chat'),
    'Obsolete AI provider key warning must not appear in storage.ts'
  );
});

test('Auth-to-User provisioning is idempotent, links legacy email rows, ignores client role metadata, and prevents duplicates', async () => {
  const store = new Map<string, ProvisionedUserRow>();
  let insertCount = 0;

  const adapter: UserSyncAdapter = {
    findByAuthId: async (authUserId) => {
      for (const row of store.values()) {
        if (row.authUserId === authUserId) return row;
      }
      return null;
    },
    findByEmail: async (email) => {
      for (const row of store.values()) {
        if (row.email.toLowerCase() === email.toLowerCase()) return row;
      }
      return null;
    },
    linkAuthUserId: async (id, authUserId) => {
      const existing = store.get(id);
      if (!existing || existing.authUserId) return null;
      const updated = { ...existing, authUserId };
      store.set(id, updated);
      return updated;
    },
    insertNewUser: async (row) => {
      insertCount += 1;
      if (store.has(row.id)) throw new Error('duplicate');
      const created: ProvisionedUserRow = {
        id: row.id,
        authUserId: row.authUserId,
        email: row.email,
        role: 'user',
        accountIdLastSentAt: null,
        accountIdInitialSentAt: null,
        onboardingCompleted: false,
        displayName: row.name,
        username: null,
        bio: null,
        passwordSet: false,
      };
      store.set(row.id, created);
      return created;
    },
  };

  // 1. Auth user without profile -> creates 'user' even if user_metadata tries to forge role: 'owner'
  const first = await syncProvisionedUserProfile(
    {
      id: 'uuid-google-1',
      email: 'member@example.com',
      user_metadata: { name: 'Player One', role: 'owner' },
    },
    adapter
  );
  assert.ok(first);
  assert.equal(first.role, 'user', 'Client user_metadata must NEVER grant owner role');
  assert.equal(insertCount, 1);

  // 2. Repeated Google login -> returns existing record without duplicate insert
  const second = await syncProvisionedUserProfile(
    {
      id: 'uuid-google-1',
      email: 'member@example.com',
      user_metadata: { name: 'Changed Name', role: 'owner' },
    },
    adapter
  );
  assert.equal(second?.id, first.id);
  assert.equal(insertCount, 1, 'Repeated login must not create duplicate profile');

  // 3. Existing legacy owner row (without authUserId) -> links authUserId and preserves 'owner' role & onboarding data
  store.set('legacy_owner', {
    id: 'legacy_owner',
    authUserId: null,
    email: 'omar.abdelaziz.gamedev@gmail.com',
    role: 'owner',
    accountIdLastSentAt: null,
    accountIdInitialSentAt: null,
    onboardingCompleted: true,
    displayName: 'Omar',
    username: 'omar',
    bio: 'Founder',
    passwordSet: true,
  });

  const linkedOwner = await syncProvisionedUserProfile(
    {
      id: 'uuid-omar-google',
      email: 'Omar.Abdelaziz.GameDev@gmail.com',
      user_metadata: { name: 'Omar' },
    },
    adapter
  );
  assert.ok(linkedOwner);
  assert.equal(linkedOwner.id, 'legacy_owner');
  assert.equal(linkedOwner.authUserId, 'uuid-omar-google');
  assert.equal(linkedOwner.role, 'owner', 'Existing owner role must be preserved');
  assert.equal(linkedOwner.onboardingCompleted, true, 'Existing user data must be preserved');
  assert.equal(insertCount, 1, 'Linking existing email row must not insert duplicate');
});

test('Admin status route and repair migration enforce server-verified owner role', () => {
  const adminRouteSrc = fs.readFileSync(
    new URL('../src/app/api/admin/status/route.ts', import.meta.url),
    'utf8'
  );
  assert.ok(adminRouteSrc.includes('getAuthenticatedSupabase()'), 'Admin route must require server auth');
  assert.ok(adminRouteSrc.includes("userRow.role !== 'owner'"), 'Admin route must verify DB role === owner');
  assert.ok(adminRouteSrc.includes('403'), 'Admin route must return 403 for non-owners');

  const repairMigration = fs.readFileSync(
    new URL('../supabase/migrations/0008_repair_auth_user_sync_and_admin_bootstrap.sql', import.meta.url),
    'utf8'
  );
  assert.ok(
    repairMigration.includes("LOWER(au.email) = 'omar.abdelaziz.gamedev@gmail.com'"),
    'Migration 0008 must target only the verified initial admin email'
  );
  assert.ok(
    repairMigration.includes('au.email_confirmed_at IS NOT NULL'),
    'Migration 0008 must require confirmed email'
  );
});

test('Email idempotency coalesces concurrent duplicate requests and allows distinct operations', async () => {
  clearEmailIdempotencyForTests();
  let sendCount = 0;

  const work = async () => {
    sendCount += 1;
    await new Promise((r) => setTimeout(r, 20));
    return { sent: true, id: sendCount };
  };

  // Two simultaneous identical requests -> only 1 execution
  const [r1, r2] = await Promise.all([
    withEmailIdempotency('op-otp-user1', work, 5000),
    withEmailIdempotency('op-otp-user1', work, 5000),
  ]);
  assert.equal(sendCount, 1);
  assert.equal(r1.value.id, 1);
  assert.equal(r2.value.id, 1);
  assert.equal(r2.deduplicated, true);

  // Rapid retry of same key -> deduplicated
  const r3 = await withEmailIdempotency('op-otp-user1', work, 5000);
  assert.equal(sendCount, 1);
  assert.equal(r3.deduplicated, true);

  // Legitimate new operation with distinct key -> executes normally
  const r4 = await withEmailIdempotency('op-otp-user1-next', work, 5000);
  assert.equal(sendCount, 2);
  assert.equal(r4.deduplicated, false);
});

test('2FA lifecycle distinguishes unverified vs verified factors and never deletes verified factors on cancel', async () => {
  assert.equal(classifyMfaState([], false), 'not-configured');
  assert.equal(classifyMfaState([], true), 'pending-verification');
  assert.equal(
    classifyMfaState([{ id: 'f_unverified', status: 'unverified' }], false),
    'pending-verification'
  );
  assert.equal(
    classifyMfaState([{ id: 'f_verified', status: 'verified' }], false),
    'enabled'
  );

  const unenrolled: string[] = [];
  await unenrollUnverifiedTotpFactors(
    [
      { id: 'f_old_unverified', status: 'unverified' },
      { id: 'f_active_verified', status: 'verified' },
    ],
    async (id) => {
      unenrolled.push(id);
    }
  );
  assert.deepEqual(unenrolled, ['f_old_unverified']);
});

test('Interactive floating chess background captures opposing pieces and skips same-color pieces', () => {
  const pieces = createFloatingPieces(6, 800, 600);
  const whitePiece = pieces.find((p) => p.color === 'w')!;
  const blackPiece = pieces.find((p) => p.color === 'b')!;
  const otherWhite = pieces.find((p) => p.color === 'w' && p.id !== whitePiece.id)!;

  whitePiece.x = 200;
  whitePiece.y = 200;
  otherWhite.x = 205;
  otherWhite.y = 205;
  blackPiece.x = 500;
  blackPiece.y = 500;

  assert.equal(detectPieceCapture(whitePiece, pieces, 28), null, 'Same-color piece must not be captured');

  blackPiece.x = 210;
  blackPiece.y = 208;
  const captured = detectPieceCapture(whitePiece, pieces, 28);
  assert.equal(captured?.id, blackPiece.id);
  assert.equal(blackPiece.captured, true);

  stepFloatingPieces(pieces, 800, 600, whitePiece.id);
  assert.equal(whitePiece.x, 200, 'Dragged piece must not drift autonomously');
});

test('Email primary CTA button includes explicit contrast colors and line-height', () => {
  const btnHtml = renderPrimaryButton('Open CHESSIUM Studio', 'https://chessium.app/?section=library');
  assert.ok(btnHtml.includes('line-height:20px'));
  assert.ok(btnHtml.includes('background-color:#0B1626'));
  assert.ok(btnHtml.includes('color:#D4AF61'));
});

test('Hero chessboard continuous tilt math tracks X/Y/diagonal cursor and settles smoothly to rest', () => {
  const rect = { left: 100, top: 100, width: 300, height: 300 };

  // Left-to-right movement tilts ry from -7 to +7 and shifts tx from -6 to +6
  const left = computeHeroBoardTiltTarget(100, 250, rect, 7, 6);
  const right = computeHeroBoardTiltTarget(400, 250, rect, 7, 6);
  assert.equal(left.ry, -7);
  assert.equal(right.ry, 7);
  assert.equal(left.tx, -6);
  assert.equal(right.tx, 6);

  // Diagonal top-left responds on both axes
  const diag = computeHeroBoardTiltTarget(100, 100, rect, 7, 6);
  assert.equal(diag.rx, 7);
  assert.equal(diag.ry, -7);

  // Lerp smoothly interpolates toward target and settles back to HERO_TILT_REST
  let curr = { ...HERO_TILT_REST };
  for (let i = 0; i < 60; i++) {
    curr = stepHeroTiltLerp(curr, diag, 0.14).next;
  }
  assert.ok(Math.abs(curr.rx - diag.rx) < 0.05);
  assert.ok(Math.abs(curr.ry - diag.ry) < 0.05);

  let settled = false;
  for (let i = 0; i < 80; i++) {
    const res = stepHeroTiltLerp(curr, HERO_TILT_REST, 0.14);
    curr = res.next;
    settled = res.settled;
    if (settled) break;
  }
  assert.equal(settled, true);
  assert.deepEqual(curr, HERO_TILT_REST);
});
