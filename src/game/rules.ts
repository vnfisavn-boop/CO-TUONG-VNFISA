import type { Coord, Move, Piece, PieceType, Side } from '../types/xiangqi';

export const ROWS = 10;
export const COLS = 9;

export const INITIAL_FEN = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w';

export type Board = (Piece | null)[][];

export interface Position {
  board: Board;
  turn: Side;
}

const CHAR_TO_TYPE: Record<string, PieceType> = {
  k: 'K',
  a: 'A',
  b: 'E', // Elephant (Bishop in standard Xiangqi FEN)
  e: 'E',
  n: 'H', // Horse (Knight in standard Xiangqi FEN)
  h: 'H',
  r: 'R',
  c: 'C',
  p: 'P',
};

const TYPE_TO_FEN: Record<PieceType, string> = {
  K: 'K',
  A: 'A',
  E: 'B',
  H: 'N',
  R: 'R',
  C: 'C',
  P: 'P',
};

export const PIECE_HAN: Record<Side, Record<PieceType, string>> = {
  red: {
    K: '帥',
    A: '仕',
    E: '相',
    R: '車',
    H: '馬',
    C: '炮',
    P: '兵',
  },
  black: {
    K: '將',
    A: '士',
    E: '象',
    R: '車',
    H: '馬',
    C: '砲',
    P: '卒',
  },
};

export const PIECE_VI: Record<Side, Record<PieceType, string>> = {
  red: {
    K: 'Tướng',
    A: 'Sĩ',
    E: 'Tượng',
    R: 'Xe',
    H: 'Mã',
    C: 'Pháo',
    P: 'Tốt',
  },
  black: {
    K: 'Tướng',
    A: 'Sĩ',
    E: 'Tượng',
    R: 'Xe',
    H: 'Mã',
    C: 'Pháo',
    P: 'Tốt',
  },
};

export const PIECE_VI_SHORT: Record<PieceType, string> = {
  K: 'Tg',
  A: 'Sĩ',
  E: 'Tư',
  R: 'Xe',
  H: 'Mã',
  C: 'Ph',
  P: 'Tt',
};

export function oppositeSide(side: Side): Side {
  return side === 'red' ? 'black' : 'red';
}

export function createEmptyBoard(): Board {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null));
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((p) => (p ? { side: p.side, type: p.type } : null)));
}

export function parseFen(fen: string): Position {
  const parts = fen.trim().split(/\s+/);
  const rowsStr = parts[0].split('/');
  if (rowsStr.length !== ROWS) {
    throw new Error(`Invalid Xiangqi FEN rows: ${rowsStr.length}`);
  }
  const board = createEmptyBoard();
  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    for (const ch of rowsStr[r]) {
      if (ch >= '1' && ch <= '9') {
        c += Number(ch);
      } else {
        const lower = ch.toLowerCase();
        const type = CHAR_TO_TYPE[lower];
        if (!type || c >= COLS) {
          throw new Error(`Invalid Xiangqi FEN char '${ch}' at row ${r}`);
        }
        const side: Side = ch === ch.toUpperCase() ? 'red' : 'black';
        board[r][c] = { side, type };
        c++;
      }
    }
    if (c !== COLS) {
      throw new Error(`Invalid Xiangqi FEN col count ${c} at row ${r}`);
    }
  }
  const turnToken = (parts[1] || 'w').toLowerCase();
  const turn: Side = turnToken === 'b' || turnToken === 'black' ? 'black' : 'red';
  return { board, turn };
}

export function toFen(pos: Position): string {
  const lines: string[] = [];
  for (let r = 0; r < ROWS; r++) {
    let empty = 0;
    let line = '';
    for (let c = 0; c < COLS; c++) {
      const p = pos.board[r][c];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          line += String(empty);
          empty = 0;
        }
        const ch = TYPE_TO_FEN[p.type];
        line += p.side === 'red' ? ch : ch.toLowerCase();
      }
    }
    if (empty > 0) {
      line += String(empty);
    }
    lines.push(line);
  }
  return `${lines.join('/')} ${pos.turn === 'red' ? 'w' : 'b'}`;
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < ROWS && c >= 0 && c < COLS;
}

export function inPalace(r: number, c: number, side: Side): boolean {
  if (c < 3 || c > 5) return false;
  return side === 'red' ? r >= 7 && r <= 9 : r >= 0 && r <= 2;
}

export function findKing(board: Board, side: Side): Coord | null {
  const rStart = side === 'red' ? 7 : 0;
  const rEnd = side === 'red' ? 9 : 2;
  for (let r = rStart; r <= rEnd; r++) {
    for (let c = 3; c <= 5; c++) {
      const p = board[r][c];
      if (p && p.side === side && p.type === 'K') {
        return { r, c };
      }
    }
  }
  return null;
}

export function kingsFacing(board: Board): boolean {
  const redK = findKing(board, 'red');
  const blackK = findKing(board, 'black');
  if (!redK || !blackK || redK.c !== blackK.c) return false;
  for (let r = blackK.r + 1; r < redK.r; r++) {
    if (board[r][redK.c] !== null) return false;
  }
  return true;
}

export function applyMoveMut(board: Board, move: Move): Piece | null {
  const piece = board[move.from.r][move.from.c];
  const captured = board[move.to.r][move.to.c];
  board[move.to.r][move.to.c] = piece;
  board[move.from.r][move.from.c] = null;
  return captured;
}

export function undoMoveMut(board: Board, move: Move, captured: Piece | null): void {
  board[move.from.r][move.from.c] = board[move.to.r][move.to.c];
  board[move.to.r][move.to.c] = captured;
}

export function applyMove(pos: Position, move: Move): Position {
  const board = cloneBoard(pos.board);
  applyMoveMut(board, move);
  return { board, turn: oppositeSide(pos.turn) };
}

function generatePseudoMovesForPiece(board: Board, r: number, c: number, piece: Piece): Move[] {
  const moves: Move[] = [];
  const { side, type } = piece;

  const pushIfValid = (nr: number, nc: number) => {
    if (!inBounds(nr, nc)) return;
    const target = board[nr][nc];
    if (target && target.side === side) return;
    moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
  };

  switch (type) {
    case 'K': {
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (inPalace(nr, nc, side)) pushIfValid(nr, nc);
      }
      break;
    }
    case 'A': {
      const dirs = [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (inPalace(nr, nc, side)) pushIfValid(nr, nc);
      }
      break;
    }
    case 'E': {
      const dirs = [
        [-2, -2],
        [-2, 2],
        [2, -2],
        [2, 2],
      ];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        // Elephant cannot cross the river
        if (side === 'red' && nr < 5) continue;
        if (side === 'black' && nr > 4) continue;
        // Blocked elephant eye
        const er = r + dr / 2;
        const ec = c + dc / 2;
        if (board[er][ec] !== null) continue;
        pushIfValid(nr, nc);
      }
      break;
    }
    case 'H': {
      const horseSteps: [number, number, number, number][] = [
        [-2, -1, -1, 0],
        [-2, 1, -1, 0],
        [2, -1, 1, 0],
        [2, 1, 1, 0],
        [-1, -2, 0, -1],
        [1, -2, 0, -1],
        [-1, 2, 0, 1],
        [1, 2, 0, 1],
      ];
      for (const [dr, dc, lr, lc] of horseSteps) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        if (board[r + lr][c + lc] !== null) continue; // Horse leg blocked
        pushIfValid(nr, nc);
      }
      break;
    }
    case 'R': {
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dr, dc] of dirs) {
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
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dr, dc] of dirs) {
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
          } else {
            if (target) {
              if (target.side !== side) {
                moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
              }
              break;
            }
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

export function isSquareAttacked(board: Board, targetR: number, targetC: number, bySide: Side): boolean {
  // Check rook & cannon & flying king orthogonal lines
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of dirs) {
    let nr = targetR + dr;
    let nc = targetC + dc;
    let screenFound = false;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (!screenFound) {
          if (p.side === bySide && p.type === 'R') return true;
          if (p.side === bySide && p.type === 'K' && dc === 0) return true;
          screenFound = true;
        } else {
          if (p.side === bySide && p.type === 'C') return true;
          break;
        }
      }
      nr += dr;
      nc += dc;
    }
  }

  // Check horse attacks
  const horseChecks: [number, number, number, number][] = [
    [-2, -1, -1, -1],
    [-2, 1, -1, 1],
    [2, -1, 1, -1],
    [2, 1, 1, 1],
    [-1, -2, -1, -1],
    [1, -2, 1, -1],
    [-1, 2, -1, 1],
    [1, 2, 1, 1],
  ];
  for (const [dr, dc, lr, lc] of horseChecks) {
    const hr = targetR + dr;
    const hc = targetC + dc;
    if (!inBounds(hr, hc)) continue;
    const p = board[hr][hc];
    if (p && p.side === bySide && p.type === 'H') {
      // Leg adjacent to the horse
      if (board[targetR + lr][targetC + lc] === null) return true;
    }
  }

  // Check pawn attacks
  const pawnFromR = bySide === 'red' ? targetR + 1 : targetR - 1;
  if (inBounds(pawnFromR, targetC)) {
    const p = board[pawnFromR][targetC];
    if (p && p.side === bySide && p.type === 'P') return true;
  }
  const sideCrossed = bySide === 'red' ? targetR <= 4 : targetR >= 5;
  if (sideCrossed) {
    for (const dc of [-1, 1]) {
      const nc = targetC + dc;
      if (!inBounds(targetR, nc)) continue;
      const p = board[targetR][nc];
      if (p && p.side === bySide && p.type === 'P') return true;
    }
  }

  // Check enemy king adjacent (not needed for palace check unless king steps in front, already covered)
  return false;
}

export function isInCheck(board: Board, side: Side): boolean {
  const king = findKing(board, side);
  if (!king) return true;
  return isSquareAttacked(board, king.r, king.c, oppositeSide(side));
}

export function generateLegalMoves(board: Board, side: Side): Move[] {
  const legal: Move[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const piece = board[r][c];
      if (!piece || piece.side !== side) continue;
      const candidates = generatePseudoMovesForPiece(board, r, c, piece);
      for (const mv of candidates) {
        const cap = applyMoveMut(board, mv);
        const invalid = kingsFacing(board) || isInCheck(board, side);
        undoMoveMut(board, mv, cap);
        if (!invalid) {
          legal.push(mv);
        }
      }
    }
  }
  return legal;
}

export function generateLegalMovesFrom(board: Board, side: Side, r: number, c: number): Move[] {
  const piece = board[r][c];
  if (!piece || piece.side !== side) return [];
  const candidates = generatePseudoMovesForPiece(board, r, c, piece);
  const legal: Move[] = [];
  for (const mv of candidates) {
    const cap = applyMoveMut(board, mv);
    const invalid = kingsFacing(board) || isInCheck(board, side);
    undoMoveMut(board, mv, cap);
    if (!invalid) {
      legal.push(mv);
    }
  }
  return legal;
}

export type GameStatus =
  | { state: 'playing'; inCheck: boolean }
  | { state: 'checkmate'; winner: Side }
  | { state: 'stalemate'; winner: Side } // In Xiangqi, stalemate is a loss for the side with no legal moves!
  | { state: 'draw'; reason: string };

export function evaluateGameStatus(pos: Position): GameStatus {
  const legal = generateLegalMoves(pos.board, pos.turn);
  const check = isInCheck(pos.board, pos.turn);
  if (legal.length === 0) {
    return check
      ? { state: 'checkmate', winner: oppositeSide(pos.turn) }
      : { state: 'stalemate', winner: oppositeSide(pos.turn) };
  }
  // Bare kings / insufficient material draw check (only K, A, E left on both sides)
  let hasAttackPiece = false;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = pos.board[r][c];
      if (p && (p.type === 'R' || p.type === 'C' || p.type === 'H' || p.type === 'P')) {
        hasAttackPiece = true;
        break;
      }
    }
    if (hasAttackPiece) break;
  }
  if (!hasAttackPiece) {
    return { state: 'draw', reason: 'insufficient' };
  }
  return { state: 'playing', inCheck: check };
}

// UCI notation: file a-i, rank 0-9 (0 = Red back rank row 9, 9 = Black back rank row 0)
const FILES = 'abcdefghi';

export function moveToUci(move: Move): string {
  const fFile = FILES[move.from.c];
  const fRank = 9 - move.from.r;
  const tFile = FILES[move.to.c];
  const tRank = 9 - move.to.r;
  return `${fFile}${fRank}${tFile}${tRank}`;
}

export function uciToMove(uci: string, board?: Board): Move | null {
  if (!uci || uci.length < 4) return null;
  const fc = FILES.indexOf(uci[0]);
  const fr = 9 - Number(uci[1]);
  const tc = FILES.indexOf(uci[2]);
  const tr = 9 - Number(uci[3]);
  if (!inBounds(fr, fc) || !inBounds(tr, tc)) return null;
  return {
    from: { r: fr, c: fc },
    to: { r: tr, c: tc },
    captured: board ? board[tr][tc] : null,
  };
}

/** Traditional Vietnamese move notation, e.g. "Pháo 2 bình 5", "Mã 8 tấn 7" */
export function formatMoveVietnamese(board: Board, move: Move): string {
  const piece = board[move.from.r][move.from.c];
  if (!piece) return moveToUci(move);

  const name = PIECE_VI[piece.side][piece.type];
  const fromFile = piece.side === 'red' ? 9 - move.from.c : move.from.c + 1;
  const toFile = piece.side === 'red' ? 9 - move.to.c : move.to.c + 1;

  if (move.from.r === move.to.r) {
    return `${name} ${fromFile} bình ${toFile}`;
  }

  const advancing = piece.side === 'red' ? move.to.r < move.from.r : move.to.r > move.from.r;
  const verb = advancing ? 'tấn' : 'thoái';

  const isDiagonal = piece.type === 'H' || piece.type === 'E' || piece.type === 'A';
  if (isDiagonal) {
    return `${name} ${fromFile} ${verb} ${toFile}`;
  }
  const steps = Math.abs(move.to.r - move.from.r);
  return `${name} ${fromFile} ${verb} ${steps}`;
}

export function getCapturedPieces(board: Board): { redCaptured: Piece[]; blackCaptured: Piece[] } {
  const initialCounts: Record<PieceType, number> = {
    K: 1,
    A: 2,
    E: 2,
    R: 2,
    H: 2,
    C: 2,
    P: 5,
  };
  const redPresent: Record<PieceType, number> = { K: 0, A: 0, E: 0, R: 0, H: 0, C: 0, P: 0 };
  const blackPresent: Record<PieceType, number> = { K: 0, A: 0, E: 0, R: 0, H: 0, C: 0, P: 0 };

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (p.side === 'red') redPresent[p.type]++;
      else blackPresent[p.type]++;
    }
  }

  const order: PieceType[] = ['R', 'C', 'H', 'E', 'A', 'P'];
  const redCaptured: Piece[] = []; // Black pieces captured by Red
  const blackCaptured: Piece[] = []; // Red pieces captured by Black

  for (const t of order) {
    const missingBlack = Math.max(0, initialCounts[t] - blackPresent[t]);
    for (let i = 0; i < missingBlack; i++) {
      redCaptured.push({ side: 'black', type: t });
    }
    const missingRed = Math.max(0, initialCounts[t] - redPresent[t]);
    for (let i = 0; i < missingRed; i++) {
      blackCaptured.push({ side: 'red', type: t });
    }
  }

  return { redCaptured, blackCaptured };
}

export function reconstructPositionFromMoves(initialFen: string, movesUci: string[], stepCount: number): Position {
  let pos = parseFen(initialFen);
  const count = Math.max(0, Math.min(stepCount, movesUci.length));
  for (let i = 0; i < count; i++) {
    const mv = uciToMove(movesUci[i], pos.board);
    if (!mv) break;
    applyMoveMut(pos.board, mv);
    pos.turn = oppositeSide(pos.turn);
  }
  return pos;
}

export function buildMoveNotationList(initialFen: string, movesUci: string[]): string[] {
  const pos = parseFen(initialFen);
  const labels: string[] = [];
  for (const uci of movesUci) {
    const mv = uciToMove(uci, pos.board);
    if (!mv) break;
    labels.push(formatMoveVietnamese(pos.board, mv));
    applyMoveMut(pos.board, mv);
    pos.turn = oppositeSide(pos.turn);
  }
  return labels;
}

export function isMoveLegal(pos: Position, move: Move): boolean {
  const legal = generateLegalMovesFrom(pos.board, pos.turn, move.from.r, move.from.c);
  return legal.some((m) => m.to.r === move.to.r && m.to.c === move.to.c);
}
