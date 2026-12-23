import { DIFFICULTY_LIST } from '../types/xiangqi';
import type { Difficulty, Move, PieceType, Side } from '../types/xiangqi';
import {
  COLS,
  ROWS,
  applyMoveMut,
  generateLegalMoves,
  isInCheck,
  oppositeSide,
  undoMoveMut,
} from './rules';
import type { Board } from './rules';

const PIECE_VALUE: Record<PieceType, number> = {
  K: 100000,
  R: 900,
  C: 450,
  H: 400,
  E: 200,
  A: 200,
  P: 100,
};

// Piece-square tables oriented for RED (row 0 = top/enemy, row 9 = bottom/red home)
const PST_PAWN: number[][] = [
  [9, 9, 9, 11, 13, 11, 9, 9, 9],
  [19, 24, 34, 42, 44, 42, 34, 24, 19],
  [19, 24, 32, 37, 37, 37, 32, 24, 19],
  [19, 23, 27, 29, 30, 29, 27, 23, 19],
  [14, 18, 20, 27, 29, 27, 20, 18, 14],
  [7, 0, 13, 0, 16, 0, 13, 0, 7],
  [7, 0, 7, 0, 15, 0, 7, 0, 7],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
];

const PST_HORSE: number[][] = [
  [4, 8, 16, 12, 4, 12, 16, 8, 4],
  [4, 10, 28, 16, 8, 16, 28, 10, 4],
  [12, 14, 16, 20, 18, 20, 16, 14, 12],
  [8, 24, 18, 24, 20, 24, 18, 24, 8],
  [6, 16, 14, 18, 16, 18, 14, 16, 6],
  [4, 12, 16, 14, 12, 14, 16, 12, 4],
  [2, 6, 8, 6, 10, 6, 8, 6, 2],
  [4, 2, 8, 8, 4, 8, 8, 2, 4],
  [0, 2, 4, 4, -2, 4, 4, 2, 0],
  [0, -4, 0, 0, 0, 0, 0, -4, 0],
];

const PST_CANNON: number[][] = [
  [6, 4, 0, -10, -12, -10, 0, 4, 6],
  [2, 2, 0, -4, -14, -4, 0, 2, 2],
  [2, 2, 0, -10, -8, -10, 0, 2, 2],
  [0, 0, -2, 4, 10, 4, -2, 0, 0],
  [0, 0, 0, 2, 8, 2, 0, 0, 0],
  [-2, 0, 4, 2, 6, 2, 4, 0, -2],
  [0, 0, 0, 2, 4, 2, 0, 0, 0],
  [4, 0, 8, 6, 10, 6, 8, 0, 4],
  [0, 2, 4, 6, 6, 6, 4, 2, 0],
  [0, 0, 2, 6, 6, 6, 2, 0, 0],
];

const PST_ROOK: number[][] = [
  [14, 14, 12, 18, 16, 18, 12, 14, 14],
  [16, 20, 18, 24, 26, 24, 18, 20, 16],
  [12, 12, 12, 18, 18, 18, 12, 12, 12],
  [12, 18, 16, 22, 22, 22, 16, 18, 12],
  [12, 14, 12, 18, 18, 18, 12, 14, 12],
  [12, 16, 14, 20, 20, 20, 14, 16, 12],
  [6, 10, 8, 14, 14, 14, 8, 10, 6],
  [4, 8, 6, 14, 12, 14, 6, 8, 4],
  [8, 4, 8, 16, 8, 16, 8, 4, 8],
  [-2, 10, 6, 14, 12, 14, 6, 10, -2],
];

function positionalBonus(type: PieceType, side: Side, r: number, c: number): number {
  const row = side === 'red' ? r : 9 - r;
  switch (type) {
    case 'P':
      return PST_PAWN[row][c] * 1.4;
    case 'H':
      return PST_HORSE[row][c];
    case 'C':
      return PST_CANNON[row][c];
    case 'R':
      return PST_ROOK[row][c];
    case 'A':
      return row === 8 && c === 4 ? 12 : 4;
    case 'E':
      return row === 7 && (c === 0 || c === 4 || c === 8) ? 10 : 4;
    case 'K':
      return row === 9 && c === 4 ? 10 : 0;
  }
}

export function evaluateBoard(board: Board, perspective: Side): number {
  let score = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) continue;
      const val = PIECE_VALUE[p.type] + positionalBonus(p.type, p.side, r, c);
      score += p.side === perspective ? val : -val;
    }
  }
  return Math.round(score);
}

function mvvLvaScore(board: Board, mv: Move): number {
  if (!mv.captured) return 0;
  const attacker = board[mv.from.r][mv.from.c];
  const victimVal = PIECE_VALUE[mv.captured.type];
  const attackerVal = attacker ? PIECE_VALUE[attacker.type] : 100;
  return victimVal * 10 - attackerVal;
}

function orderMoves(board: Board, moves: Move[]): Move[] {
  return moves.sort((a, b) => mvvLvaScore(board, b) - mvvLvaScore(board, a));
}

interface SearchContext {
  deadline: number;
  nodes: number;
  aborted: boolean;
}

const MATE_SCORE = 50000;

function quiescence(board: Board, side: Side, alpha: number, beta: number, ctx: SearchContext, qDepth: number): number {
  ctx.nodes++;
  if ((ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) {
    ctx.aborted = true;
    return 0;
  }
  const standPat = evaluateBoard(board, side);
  if (qDepth <= 0) return standPat;
  if (standPat >= beta) return beta;
  let a = alpha;
  if (standPat > a) a = standPat;

  const captures = orderMoves(
    board,
    generateLegalMoves(board, side).filter((m) => m.captured !== null && m.captured !== undefined),
  );

  for (const mv of captures) {
    const cap = applyMoveMut(board, mv);
    const val = -quiescence(board, oppositeSide(side), -beta, -a, ctx, qDepth - 1);
    undoMoveMut(board, mv, cap);
    if (ctx.aborted) return 0;
    if (val >= beta) return beta;
    if (val > a) a = val;
  }
  return a;
}

function negamax(
  board: Board,
  side: Side,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  ctx: SearchContext,
): number {
  ctx.nodes++;
  if ((ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) {
    ctx.aborted = true;
    return 0;
  }

  const moves = generateLegalMoves(board, side);
  if (moves.length === 0) {
    return isInCheck(board, side) ? -MATE_SCORE + ply : -MATE_SCORE + 500 + ply;
  }

  if (depth <= 0) {
    return quiescence(board, side, alpha, beta, ctx, 2);
  }

  orderMoves(board, moves);
  let best = -Infinity;
  let a = alpha;

  for (const mv of moves) {
    const cap = applyMoveMut(board, mv);
    const score = -negamax(board, oppositeSide(side), depth - 1, -beta, -a, ply + 1, ctx);
    undoMoveMut(board, mv, cap);
    if (ctx.aborted) return 0;

    if (score > best) best = score;
    if (score > a) a = score;
    if (a >= beta) break;
  }
  return best;
}

export function chooseBestMove(
  board: Board,
  side: Side,
  difficulty: Difficulty,
  rng: () => number = Math.random,
): Move | null {
  const cfg = DIFFICULTY_LIST.find((d) => d.id === difficulty) || DIFFICULTY_LIST[1];
  const legal = generateLegalMoves(board, side);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  orderMoves(board, legal);

  // Clone board so search never mutates caller state
  const workBoard = board.map((row) => row.map((p) => (p ? { ...p } : null)));
  const ctx: SearchContext = {
    deadline: Date.now() + cfg.timeLimitMs,
    nodes: 0,
    aborted: false,
  };

  let bestScored: { move: Move; score: number }[] = [];

  for (let d = 1; d <= cfg.depth; d++) {
    const currentScored: { move: Move; score: number }[] = [];
    let aborted = false;

    for (const mv of legal) {
      const cap = applyMoveMut(workBoard, mv);
      const score = -negamax(workBoard, oppositeSide(side), d - 1, -Infinity, Infinity, 1, ctx);
      undoMoveMut(workBoard, mv, cap);
      if (ctx.aborted) {
        aborted = true;
        break;
      }
      currentScored.push({ move: mv, score });
    }

    if (!aborted && currentScored.length > 0) {
      currentScored.sort((a, b) => b.score - a.score);
      bestScored = currentScored;
      // If forced mate found, stop deepening immediately
      if (bestScored[0].score > MATE_SCORE - 100) {
        break;
      }
    } else {
      break;
    }
  }

  if (bestScored.length === 0) {
    return legal[0];
  }

  if (cfg.randomness <= 0) {
    return bestScored[0].move;
  }

  const topScore = bestScored[0].score;
  // Never blunder away a forced mate
  if (topScore > MATE_SCORE - 200) {
    return bestScored[0].move;
  }

  const pool = bestScored.filter((entry) => topScore - entry.score <= cfg.randomness);
  if (pool.length <= 1) return bestScored[0].move;

  const picked = pool[Math.floor(rng() * Math.min(pool.length, 4))];
  return picked.move;
}
