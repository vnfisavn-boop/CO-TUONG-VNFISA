import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseBestMove } from './ai';
import {
  INITIAL_FEN,
  applyMove,
  evaluateGameStatus,
  formatMoveVietnamese,
  generateLegalMoves,
  generateLegalMovesFrom,
  isInCheck,
  kingsFacing,
  moveToUci,
  parseFen,
  reconstructPositionFromMoves,
  toFen,
  uciToMove,
} from './rules';
import { calculateEloDelta, getRankTier, getWinRate } from '../utils/elo';

test('INITIAL_FEN parses and round-trips cleanly', () => {
  const pos = parseFen(INITIAL_FEN);
  assert.equal(pos.turn, 'red');
  assert.equal(toFen(pos), INITIAL_FEN);
});

test('Opening position yields 44 legal moves for Red', () => {
  const pos = parseFen(INITIAL_FEN);
  const moves = generateLegalMoves(pos.board, 'red');
  assert.equal(moves.length, 44);
});

test('Flying generals rule forbids exposing kings on the same file', () => {
  // Red king at (9,4), Black king at (0,4), single red rook blocking at (5,4)
  const fen = '4k4/9/9/9/9/4R4/9/9/9/4K4 w';
  const pos = parseFen(fen);
  const rookMoves = generateLegalMovesFrom(pos.board, 'red', 5, 4);
  // Rook can only move along column 4, never horizontally leaving file open
  assert.ok(rookMoves.every((m) => m.to.c === 4));
  assert.equal(kingsFacing(pos.board), false);
});

test('Cannon moves orthogonally and captures only by jumping exactly one screen piece', () => {
  // Red cannon at (7,1), Black horse at (0,1), screen pawn at (3,1)
  const fen = '1n2k4/9/9/1p7/9/9/9/1C7/9/3K5 w';
  const pos = parseFen(fen);
  const moves = generateLegalMovesFrom(pos.board, 'red', 7, 1);
  // Can capture knight at (0,1) over screen pawn at (3,1), cannot capture screen pawn itself
  assert.ok(moves.some((m) => m.to.r === 0 && m.to.c === 1 && m.captured?.type === 'H'));
  assert.ok(!moves.some((m) => m.to.r === 3 && m.to.c === 1));
});

test('Horse is blocked by adjacent leg piece', () => {
  // Red horse at (7,4), blocking piece at (6,4) prevents jumping up-left/up-right
  const fen = '4k4/9/9/9/9/9/4P4/4N4/9/4K4 w';
  const pos = parseFen(fen);
  const moves = generateLegalMovesFrom(pos.board, 'red', 7, 4);
  assert.ok(!moves.some((m) => m.to.r === 5 && m.to.c === 3));
  assert.ok(!moves.some((m) => m.to.r === 5 && m.to.c === 5));
  assert.ok(moves.some((m) => m.to.r === 6 && m.to.c === 2));
});

test('Elephant cannot cross the river and is blocked by occupied eye', () => {
  // Red elephant at (5,2) cannot move north to row 3; eye at (6,3) blocked prevents (7,4)
  const fen = '4k4/9/9/9/9/2B6/3P5/9/9/3K5 w';
  const pos = parseFen(fen);
  const moves = generateLegalMovesFrom(pos.board, 'red', 5, 2);
  assert.ok(moves.every((m) => m.to.r >= 5));
  assert.ok(!moves.some((m) => m.to.r === 7 && m.to.c === 4));
  assert.ok(moves.some((m) => m.to.r === 7 && m.to.c === 0));
});

test('Checkmate is detected accurately', () => {
  // Black king at (0,4) mated by two Red rooks on row 0 and row 1
  const fen = 'R3k4/4R4/9/9/9/9/9/9/9/4K4 b';
  const pos = parseFen(fen);
  assert.equal(isInCheck(pos.board, 'black'), true);
  const status = evaluateGameStatus(pos);
  assert.deepEqual(status, { state: 'checkmate', winner: 'red' });
});

test('Move UCI conversion and reconstruction match final position', () => {
  const pos = parseFen(INITIAL_FEN);
  const mv = uciToMove('h2e2', pos.board);
  assert.ok(mv);
  assert.equal(moveToUci(mv), 'h2e2');
  const label = formatMoveVietnamese(pos.board, mv);
  assert.equal(label, 'Pháo 2 bình 5');

  const next = applyMove(pos, mv);
  const reconstructed = reconstructPositionFromMoves(INITIAL_FEN, ['h2e2'], 1);
  assert.equal(toFen(reconstructed), toFen(next));
});

test('AI finds forced checkmate in 1 on hard/master and always returns a legal move', () => {
  // Red rook at (1,0) can mate Black king at (0,4) by moving to (0,0), guarded by red rook at (1,4)
  const fen = '4k4/R3R4/9/9/9/9/9/9/9/3K5 w';
  const pos = parseFen(fen);
  const move = chooseBestMove(pos.board, 'red', 'master', () => 0.2);
  assert.ok(move);
  const after = applyMove(pos, move);
  const status = evaluateGameStatus(after);
  assert.deepEqual(status, { state: 'checkmate', winner: 'red' });

  const easyMove = chooseBestMove(parseFen(INITIAL_FEN).board, 'black', 'easy', () => 0.5);
  assert.ok(easyMove);
  const legal = generateLegalMoves(parseFen(INITIAL_FEN).board, 'black');
  assert.ok(legal.some((m) => moveToUci(m) === moveToUci(easyMove)));
});

test('Elo calculation stays bounded and tiers map accurately', () => {
  const winDelta = calculateEloDelta(1200, 1200, 'win');
  const lossDelta = calculateEloDelta(1200, 1200, 'loss');
  assert.equal(winDelta, 16);
  assert.equal(lossDelta, -16);
  assert.ok(Math.abs(calculateEloDelta(800, 2200, 'win')) <= 55);
  assert.equal(getRankTier(1950).label, 'Đại kiện tướng');
  assert.equal(getRankTier(1250).label, 'Kỳ hữu');
  assert.equal(getWinRate(3, 1, 1), 60);
});
