import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import {
  AI_BOTS,
  analyzePlayedGame,
  calculateNewElo,
  pickAiMove,
} from '../src/lib/chessAi.ts';
import { getServerModelRegistry } from '../src/lib/aiGateway.ts';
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

test('AI Gateway registry exposes only free-tier models and no secrets', () => {
  const models = getServerModelRegistry();
  assert.ok(models.length >= 4);
  for (const m of models) {
    assert.equal(m.tier, 'free');
    assert.equal('apiKey' in m, false);
  }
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

test('Chess Directory has 100 curated channels and Learning has courses & books', () => {
  assert.equal(DEFAULT_CHESS_CHANNELS.length, 100);
  assert.ok(DEFAULT_INTERACTIVE_COURSES.length >= 2);
  assert.ok(DEFAULT_FAMOUS_CHESS_BOOKS.length >= 5);
});
