// Pure Vietnamese Cờ Úp (Face-Down Xiangqi) rules & AI engine
import type { Move, Piece, PieceType, Side } from '../types/xiangqi';
import {
  COLS,
  ROWS,
  cloneBoard,
  createEmptyBoard,
  findKing,
  inBounds,
  inPalace,
  kingsFacing,
  oppositeSide,
} from './rules';
import type { Board, Position } from './rules';

const HIDDEN_POOL: PieceType[] = [
  'R', 'R',
  'C', 'C',
  'H', 'H',
  'E', 'E',
  'A', 'A',
  'P', 'P', 'P', 'P', 'P',
];

const PIECE_SCORE: Record<PieceType, number> = {
  K: 100000,
  R: 900,
  C: 480,
  H: 430,
  E: 260,
  A: 260,
  P: 130,
};

function shuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const RED_SLOTS: { r: number; c: number; slotType: PieceType }[] = [
  { r: 9, c: 0, slotType: 'R' },
  { r: 9, c: 1, slotType: 'H' },
  { r: 9, c: 2, slotType: 'E' },
  { r: 9, c: 3, slotType: 'A' },
  { r: 9, c: 5, slotType: 'A' },
  { r: 9, c: 6, slotType: 'E' },
  { r: 9, c: 7, slotType: 'H' },
  { r: 9, c: 8, slotType: 'R' },
  { r: 7, c: 1, slotType: 'C' },
  { r: 7, c: 7, slotType: 'C' },
  { r: 6, c: 0, slotType: 'P' },
  { r: 6, c: 2, slotType: 'P' },
  { r: 6, c: 4, slotType: 'P' },
  { r: 6, c: 6, slotType: 'P' },
  { r: 6, c: 8, slotType: 'P' },
];

export function createInitialCoupPosition(rng: () => number = Math.random): Position {
  const board = createEmptyBoard();
  // Kings are always face-up in their palaces
  board[9][4] = { side: 'red', type: 'K', faceDown: false };
  board[0][4] = { side: 'black', type: 'K', faceDown: false };

  const redPool = shuffle(HIDDEN_POOL, rng);
  RED_SLOTS.forEach((slot, idx) => {
    board[slot.r][slot.c] = {
      side: 'red',
      type: redPool[idx],
      faceDown: true,
      slotType: slot.slotType,
    };
  });

  const blackPool = shuffle(HIDDEN_POOL, rng);
  RED_SLOTS.forEach((slot, idx) => {
    const br = ROWS - 1 - slot.r;
    const bc = COLS - 1 - slot.c;
    board[br][bc] = {
      side: 'black',
      type: blackPool[idx],
      faceDown: true,
      slotType: slot.slotType,
    };
  });

  return { board, turn: 'red' };
}

function effectiveMoveType(piece: Piece): PieceType {
  return piece.faceDown && piece.slotType ? piece.slotType : piece.type;
}

function generateCoupPseudoMoves(board: Board, r: number, c: number, piece: Piece): Move[] {
  const moves: Move[] = [];
  const { side } = piece;
  const moveType = effectiveMoveType(piece);
  const isRevealed = !piece.faceDown;

  const pushIfValid = (nr: number, nc: number) => {
    if (!inBounds(nr, nc)) return;
    const target = board[nr][nc];
    if (target && target.side === side) return;
    moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
  };

  switch (moveType) {
    case 'K': {
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (inPalace(nr, nc, side)) pushIfValid(nr, nc);
      }
      break;
    }
    case 'A': {
      // In authentic Cờ Úp: face-down Advisor stays in palace; once revealed, Advisor can leave palace & cross river!
      for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        if (!isRevealed && !inPalace(nr, nc, side)) continue;
        pushIfValid(nr, nc);
      }
      break;
    }
    case 'E': {
      // In authentic Cờ Úp: revealed Elephant can cross the river! Eye blocking still applies.
      for (const [dr, dc] of [[-2, -2], [-2, 2], [2, -2], [2, 2]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        if (!isRevealed) {
          if (side === 'red' && nr < 5) continue;
          if (side === 'black' && nr > 4) continue;
        }
        if (board[r + dr / 2][c + dc / 2] !== null) continue;
        pushIfValid(nr, nc);
      }
      break;
    }
    case 'H': {
      const steps: [number, number, number, number][] = [
        [-2, -1, -1, 0], [-2, 1, -1, 0],
        [2, -1, 1, 0], [2, 1, 1, 0],
        [-1, -2, 0, -1], [1, -2, 0, -1],
        [-1, 2, 0, 1], [1, 2, 0, 1],
      ];
      for (const [dr, dc, lr, lc] of steps) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        if (board[r + lr][c + lc] !== null) continue;
        pushIfValid(nr, nc);
      }
      break;
    }
    case 'R': {
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        let nr = r + dr;
        let nc = c + dc;
        while (inBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!target) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: null });
          } else {
            if (target.side !== side) {
              moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
      break;
    }
    case 'C': {
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        let nr = r + dr;
        let nc = c + dc;
        let jumped = false;
        while (inBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!jumped) {
            if (!target) {
              moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: null });
            } else {
              jumped = true;
            }
          } else if (target) {
            if (target.side !== side) {
              moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
      break;
    }
    case 'P': {
      const forward = side === 'red' ? -1 : 1;
      pushIfValid(r + forward, c);
      const crossedRiver = side === 'red' ? r <= 4 : r >= 5;
      if (crossedRiver) {
        pushIfValid(r, c - 1);
        pushIfValid(r, c + 1);
      }
      break;
    }
  }
  return moves;
}

export function isCoupKingInCheck(board: Board, side: Side): boolean {
  const king = findKing(board, side);
  if (!king) return true;
  const enemy = oppositeSide(side);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p || p.side !== enemy) continue;
      const pseudo = generateCoupPseudoMoves(board, r, c, p);
      if (pseudo.some((m) => m.to.r === king.r && m.to.c === king.c)) {
        return true;
      }
    }
  }
  return false;
}

export function applyCoupMove(pos: Position, move: Move): { position: Position; revealedPiece: Piece | null } {
  const board = cloneBoard(pos.board);
  const moving = board[move.from.r][move.from.c];
  let revealedPiece: Piece | null = null;
  if (moving) {
    if (moving.faceDown) {
      revealedPiece = { side: moving.side, type: moving.type, faceDown: false };
      board[move.to.r][move.to.c] = revealedPiece;
    } else {
      board[move.to.r][move.to.c] = { ...moving };
    }
    board[move.from.r][move.from.c] = null;
  }
  return {
    position: { board, turn: oppositeSide(pos.turn) },
    revealedPiece,
  };
}

export function generateCoupLegalMoves(board: Board, side: Side): Move[] {
  const legal: Move[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p || p.side !== side) continue;
      const pseudo = generateCoupPseudoMoves(board, r, c, p);
      for (const mv of pseudo) {
        const nextBoard = cloneBoard(board);
        const moving = nextBoard[mv.from.r][mv.from.c];
        if (!moving) continue;
        nextBoard[mv.to.r][mv.to.c] = { ...moving, faceDown: false };
        nextBoard[mv.from.r][mv.from.c] = null;
        if (!kingsFacing(nextBoard) && !isCoupKingInCheck(nextBoard, side)) {
          legal.push(mv);
        }
      }
    }
  }
  return legal;
}

export function generateCoupLegalMovesFrom(board: Board, side: Side, r: number, c: number): Move[] {
  const p = board[r][c];
  if (!p || p.side !== side) return [];
  const pseudo = generateCoupPseudoMoves(board, r, c, p);
  const legal: Move[] = [];
  for (const mv of pseudo) {
    const nextBoard = cloneBoard(board);
    const moving = nextBoard[mv.from.r][mv.from.c];
    if (!moving) continue;
    nextBoard[mv.to.r][mv.to.c] = { ...moving, faceDown: false };
    nextBoard[mv.from.r][mv.from.c] = null;
    if (!kingsFacing(nextBoard) && !isCoupKingInCheck(nextBoard, side)) {
      legal.push(mv);
    }
  }
  return legal;
}

export function evaluateCoupStatus(pos: Position):
  | { state: 'playing'; inCheck: boolean }
  | { state: 'checkmate' | 'stalemate'; winner: Side } {
  const legal = generateCoupLegalMoves(pos.board, pos.turn);
  const check = isCoupKingInCheck(pos.board, pos.turn);
  if (legal.length === 0) {
    return check
      ? { state: 'checkmate', winner: oppositeSide(pos.turn) }
      : { state: 'stalemate', winner: oppositeSide(pos.turn) };
  }
  return { state: 'playing', inCheck: check };
}

/** Fair AI that NEVER peeks at face-down piece identities! */
export function chooseCoupAIMove(board: Board, side: Side, rng: () => number = Math.random): Move | null {
  const moves = generateCoupLegalMoves(board, side);
  if (moves.length === 0) return null;

  const scored = moves.map((mv) => {
    const piece = board[mv.from.r][mv.from.c];
    let score = (rng() - 0.5) * 45;
    // Value capturing enemy pieces (face-down pieces get average expected value ~360)
    if (mv.captured) {
      if (mv.captured.faceDown) {
        score += 360;
      } else {
        score += PIECE_SCORE[mv.captured.type];
      }
    }
    // Slight bonus for flipping own hidden pieces to discover assets
    if (piece?.faceDown) {
      score += 55;
      // Moving forward from back rank is usually good
      const advance = side === 'black' ? mv.to.r - mv.from.r : mv.from.r - mv.to.r;
      score += advance * 14;
    } else if (piece) {
      const advance = side === 'black' ? mv.to.r - mv.from.r : mv.from.r - mv.to.r;
      score += advance * 8;
    }
    // Bonus for checking enemy king
    const { position: nextPos } = applyCoupMove({ board, turn: side }, mv);
    if (isCoupKingInCheck(nextPos.board, oppositeSide(side))) {
      score += 220;
    }
    if (generateCoupLegalMoves(nextPos.board, oppositeSide(side)).length === 0) {
      score += 50000;
    }
    return { mv, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].mv;
}
