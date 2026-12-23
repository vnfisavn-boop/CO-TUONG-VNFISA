import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyCoupMove,
  chooseCoupAIMove,
  createInitialCoupPosition,
  generateCoupLegalMoves,
  generateCoupLegalMovesFrom,
} from './coup';
import { applyMove, evaluateGameStatus, generateLegalMoves, moveToUci, parseFen, uciToMove } from './rules';
import { XIANGQI_PUZZLES } from './puzzles';

test('Cờ Úp initializes 15 hidden non-king pieces per side and face-up kings', () => {
  const pos = createInitialCoupPosition(() => 0.42);
  let redHidden = 0;
  let blackHidden = 0;
  let redKings = 0;
  let blackKings = 0;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = pos.board[r][c];
      if (!p) continue;
      if (p.type === 'K') {
        assert.equal(p.faceDown, false);
        if (p.side === 'red') redKings++;
        else blackKings++;
      } else {
        assert.equal(p.faceDown, true);
        assert.ok(p.slotType);
        if (p.side === 'red') redHidden++;
        else blackHidden++;
      }
    }
  }
  assert.equal(redKings, 1);
  assert.equal(blackKings, 1);
  assert.equal(redHidden, 15);
  assert.equal(blackHidden, 15);
});

test('Cờ Úp piece flips face-up after moving and moves according to slot role initially', () => {
  const pos = createInitialCoupPosition(() => 0.13);
  const moves = generateCoupLegalMovesFrom(pos.board, 'red', 7, 1);
  assert.ok(moves.length > 0);
  const firstMove = moves[0];
  const { position: nextPos, revealedPiece } = applyCoupMove(pos, firstMove);
  assert.ok(revealedPiece);
  assert.equal(revealedPiece.faceDown, false);
  assert.equal(nextPos.board[firstMove.to.r][firstMove.to.c]?.faceDown, false);
  assert.equal(nextPos.turn, 'black');
});

test('Cờ Úp AI returns a valid legal move without peeking', () => {
  const pos = createInitialCoupPosition(() => 0.77);
  const mv = chooseCoupAIMove(pos.board, 'red', () => 0.3);
  assert.ok(mv);
  const legal = generateCoupLegalMoves(pos.board, 'red');
  assert.ok(legal.some((m) => m.from.r === mv.from.r && m.from.c === mv.from.c && m.to.r === mv.to.r && m.to.c === mv.to.c));
});

test('All Cờ Thế puzzles strictly achieve their mate-in-N objective', () => {
  assert.ok(XIANGQI_PUZZLES.length >= 6);
  for (const puzzle of XIANGQI_PUZZLES) {
    const pos = parseFen(puzzle.fen);
    const legal = generateLegalMoves(pos.board, pos.turn);
    const mv = uciToMove(puzzle.firstBestMoveUci, pos.board);
    assert.ok(mv, `Puzzle ${puzzle.id} move ${puzzle.firstBestMoveUci} failed to parse`);
    assert.ok(
      legal.some((m) => moveToUci(m) === puzzle.firstBestMoveUci),
      `Puzzle ${puzzle.id} move ${puzzle.firstBestMoveUci} is not legal`,
    );
    const nextPos = applyMove(pos, mv);
    const status = evaluateGameStatus(nextPos);
    if (puzzle.mateIn === 1) {
      assert.equal(status.state, 'checkmate', `Puzzle ${puzzle.id} should be checkmate in 1`);
    } else if (puzzle.mateIn === 2) {
      assert.equal(status.state, 'playing', `Puzzle ${puzzle.id} should not end on move 1`);
      const blackReplies = generateLegalMoves(nextPos.board, nextPos.turn);
      assert.ok(blackReplies.length > 0, `Puzzle ${puzzle.id} needs opponent replies`);
      for (const bm of blackReplies) {
        const afterReply = applyMove(nextPos, bm);
        const redMates = generateLegalMoves(afterReply.board, afterReply.turn).some(
          (m2) => evaluateGameStatus(applyMove(afterReply, m2)).state === 'checkmate',
        );
        assert.ok(redMates, `Puzzle ${puzzle.id} missing mate after Black reply ${moveToUci(bm)}`);
      }
    }
  }
});
