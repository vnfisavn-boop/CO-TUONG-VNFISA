import React, { useMemo } from 'react';
import { COLS, PIECE_HAN, PIECE_VI, ROWS, findKing, isInCheck } from '../game/rules';
import type { Board } from '../game/rules';
import type { BoardTheme, Coord, Move, Piece, PieceStyle, Side } from '../types/xiangqi';

interface XiangqiBoardProps {
  board: Board;
  turn: Side;
  playerSide?: Side;
  flipped?: boolean;
  interactive?: boolean;
  pieceStyle: PieceStyle;
  boardTheme: BoardTheme;
  showCoords: boolean;
  selected: Coord | null;
  legalMoves: Move[];
  lastMove: Move | null;
  hintMove?: Move | null;
  isCheckFn?: (board: Board, side: Side) => boolean;
  onCellClick?: (coord: Coord) => void;
}

const THEME_STYLES: Record<
  BoardTheme,
  {
    frame: string;
    surfaceBg: string;
    line: string;
    riverText: string;
    coordText: string;
    pieceRedFace: string;
    pieceBlackFace: string;
    pieceRedBack: string;
    pieceBlackBack: string;
    pieceRedInk: string;
    pieceBlackInk: string;
    pieceRim: string;
    lastMoveColor: string;
  }
> = {
  cedar: {
    frame: 'bg-[#4b2d1b] border-[#8b5d34]/50 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)]',
    surfaceBg: 'linear-gradient(160deg, #ecd0a4 0%, #e0ba82 48%, #d2a467 100%)',
    line: '#4a2b14',
    riverText: '#5e3618',
    coordText: '#e6cfa9',
    pieceRedFace: 'radial-gradient(circle at 36% 28%, #fffaf0 0%, #f1dec0 64%, #d3b283 100%)',
    pieceBlackFace: 'radial-gradient(circle at 36% 28%, #fffaf0 0%, #eee0c9 64%, #cbb28b 100%)',
    pieceRedBack: 'radial-gradient(circle at 34% 26%, #9b2c23 0%, #6d1914 68%, #470d0a 100%)',
    pieceBlackBack: 'radial-gradient(circle at 34% 26%, #3f3b38 0%, #24211f 68%, #12100f 100%)',
    pieceRedInk: '#a72219',
    pieceBlackInk: '#1f2421',
    pieceRim: '#8d6239',
    lastMoveColor: '#1d6b47',
  },
  ebony: {
    frame: 'bg-[#1c1614] border-[#c69d5c]/35 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)]',
    surfaceBg: 'linear-gradient(160deg, #3c2f27 0%, #2e231c 55%, #231a15 100%)',
    line: '#cfa96e',
    riverText: '#e0bf87',
    coordText: '#bfa278',
    pieceRedFace: 'radial-gradient(circle at 36% 28%, #fdf3e4 0%, #e7d1ae 68%, #c0a070 100%)',
    pieceBlackFace: 'radial-gradient(circle at 36% 28%, #3f4246 0%, #232528 68%, #121315 100%)',
    pieceRedBack: 'radial-gradient(circle at 34% 26%, #8f241c 0%, #60140f 68%, #3c0a07 100%)',
    pieceBlackBack: 'radial-gradient(circle at 34% 26%, #454a52 0%, #23262b 68%, #101215 100%)',
    pieceRedInk: '#a31f17',
    pieceBlackInk: '#e8decb',
    pieceRim: '#6e5232',
    lastMoveColor: '#e5b867',
  },
  jade: {
    frame: 'bg-[#1f332c] border-[#8bb3a0]/35 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)]',
    surfaceBg: 'linear-gradient(160deg, #dce6dc 0%, #c4d5c6 50%, #aac2ad 100%)',
    line: '#29453b',
    riverText: '#2c4d40',
    coordText: '#c8ddd0',
    pieceRedFace: 'radial-gradient(circle at 36% 28%, #fffaf2 0%, #f0e3d0 64%, #cfbaa0 100%)',
    pieceBlackFace: 'radial-gradient(circle at 36% 28%, #f8f9f6 0%, #dfe7df 64%, #b9c9bc 100%)',
    pieceRedBack: 'radial-gradient(circle at 34% 26%, #992e27 0%, #6b1c17 68%, #470e0b 100%)',
    pieceBlackBack: 'radial-gradient(circle at 34% 26%, #314b41 0%, #1c2f28 68%, #0e1915 100%)',
    pieceRedInk: '#a8241d',
    pieceBlackInk: '#172923',
    pieceRim: '#5c7568',
    lastMoveColor: '#9c6318',
  },
};

const STAR_POINTS: [number, number][] = [
  [2, 1], [2, 7],
  [3, 0], [3, 2], [3, 4], [3, 6], [3, 8],
  [6, 0], [6, 2], [6, 4], [6, 6], [6, 8],
  [7, 1], [7, 7],
];

// Tightened outer margin makes the grid and every piece significantly larger in the viewport
const PAD_X = 48;
const PAD_Y = 48;
const CELL = 76;
const BOARD_W = PAD_X * 2 + (COLS - 1) * CELL; // 96 + 608 = 704
const BOARD_H = PAD_Y * 2 + (ROWS - 1) * CELL; // 96 + 684 = 780

function drawStarMarker(r: number, c: number, stroke: string) {
  const x = PAD_X + c * CELL;
  const y = PAD_Y + r * CELL;
  const d = 5;
  const len = 13;
  const segs: string[] = [];

  if (c > 0) {
    segs.push(`M${x - d - len} ${y - d} H${x - d} V${y - d - len}`);
    segs.push(`M${x - d - len} ${y + d} H${x - d} V${y + d + len}`);
  }
  if (c < COLS - 1) {
    segs.push(`M${x + d + len} ${y - d} H${x + d} V${y - d - len}`);
    segs.push(`M${x + d + len} ${y + d} H${x + d} V${y + d + len}`);
  }
  return <path key={`star-${r}-${c}`} d={segs.join(' ')} fill="none" stroke={stroke} strokeWidth={1.7} strokeOpacity={0.8} />;
}

export const XiangqiBoard: React.FC<XiangqiBoardProps> = ({
  board,
  turn,
  flipped = false,
  interactive = true,
  pieceStyle,
  boardTheme,
  showCoords,
  selected,
  legalMoves,
  lastMove,
  hintMove = null,
  isCheckFn = isInCheck,
  onCellClick,
}) => {
  const theme = THEME_STYLES[boardTheme];

  const checkedSide: Side | null = useMemo(() => {
    if (isCheckFn(board, 'red')) return 'red';
    if (isCheckFn(board, 'black')) return 'black';
    return null;
  }, [board, isCheckFn]);

  const checkedKingCoord = useMemo(() => {
    if (!checkedSide) return null;
    return findKing(board, checkedSide);
  }, [board, checkedSide]);

  const legalMap = useMemo(() => {
    const map = new Map<string, Move>();
    for (const mv of legalMoves) {
      map.set(`${mv.to.r},${mv.to.c}`, mv);
    }
    return map;
  }, [legalMoves]);

  const toViewCoord = (r: number, c: number) => ({
    vr: flipped ? ROWS - 1 - r : r,
    vc: flipped ? COLS - 1 - c : c,
  });

  const getCellPercent = (r: number, c: number) => {
    const { vr, vc } = toViewCoord(r, c);
    return {
      left: `${((PAD_X + vc * CELL) / BOARD_W) * 100}%`,
      top: `${((PAD_Y + vr * CELL) / BOARD_H) * 100}%`,
    };
  };

  const renderPieceLabel = (piece: Piece) => {
    if (pieceStyle === 'han') {
      return PIECE_HAN[piece.side][piece.type];
    }
    return PIECE_VI[piece.side][piece.type];
  };

  const topFiles = flipped ? ['9', '8', '7', '6', '5', '4', '3', '2', '1'] : ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const bottomFiles = flipped ? ['1', '2', '3', '4', '5', '6', '7', '8', '9'] : ['9', '8', '7', '6', '5', '4', '3', '2', '1'];

  const hintCoords = useMemo(() => {
    if (!hintMove) return null;
    const f = toViewCoord(hintMove.from.r, hintMove.from.c);
    const t = toViewCoord(hintMove.to.r, hintMove.to.c);
    return {
      x1: PAD_X + f.vc * CELL,
      y1: PAD_Y + f.vr * CELL,
      x2: PAD_X + t.vc * CELL,
      y2: PAD_Y + t.vr * CELL,
    };
  }, [hintMove, flipped]);

  return (
    <div
      className={`relative w-full max-w-[680px] mx-auto rounded-xl sm:rounded-2xl border p-1 sm:p-2 select-none ${theme.frame}`}
      data-testid="xiangqi-board"
    >
      {/* Top coordinates */}
      {showCoords && (
        <div
          className="grid grid-cols-9 text-[10px] sm:text-xs font-mono-nums text-center mb-0.5 px-[2%]"
          style={{ color: theme.coordText }}
          aria-hidden="true"
        >
          {topFiles.map((n) => (
            <span key={`t-${n}`} className="opacity-80">
              {n}
            </span>
          ))}
        </div>
      )}

      {/* Main Board Aspect Container */}
      <div
        className="relative w-full rounded-md sm:rounded-lg overflow-hidden shadow-inner"
        style={{
          aspectRatio: `${BOARD_W} / ${BOARD_H}`,
          background: theme.surfaceBg,
        }}
      >
        {/* Subtle wood grain overlay lines */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(12deg, #000 0px, #000 1px, transparent 1px, transparent 9px)',
          }}
        />

        {/* Crisp SVG Grid */}
        <svg
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <rect
            x={PAD_X - 9}
            y={PAD_Y - 9}
            width={(COLS - 1) * CELL + 18}
            height={(ROWS - 1) * CELL + 18}
            fill="none"
            stroke={theme.line}
            strokeWidth={3.4}
          />
          <rect
            x={PAD_X}
            y={PAD_Y}
            width={(COLS - 1) * CELL}
            height={(ROWS - 1) * CELL}
            fill="none"
            stroke={theme.line}
            strokeWidth={1.7}
          />

          {Array.from({ length: ROWS }).map((_, r) => (
            <line
              key={`h-${r}`}
              x1={PAD_X}
              y1={PAD_Y + r * CELL}
              x2={PAD_X + (COLS - 1) * CELL}
              y2={PAD_Y + r * CELL}
              stroke={theme.line}
              strokeWidth={r === 0 || r === 9 ? 2.2 : 1.55}
            />
          ))}

          {Array.from({ length: COLS }).map((_, c) => {
            const x = PAD_X + c * CELL;
            if (c === 0 || c === COLS - 1) {
              return (
                <line
                  key={`v-${c}`}
                  x1={x}
                  y1={PAD_Y}
                  x2={x}
                  y2={PAD_Y + (ROWS - 1) * CELL}
                  stroke={theme.line}
                  strokeWidth={2.2}
                />
              );
            }
            return (
              <g key={`v-${c}`}>
                <line x1={x} y1={PAD_Y} x2={x} y2={PAD_Y + 4 * CELL} stroke={theme.line} strokeWidth={1.55} />
                <line x1={x} y1={PAD_Y + 5 * CELL} x2={x} y2={PAD_Y + 9 * CELL} stroke={theme.line} strokeWidth={1.55} />
              </g>
            );
          })}

          {/* Palaces diagonals */}
          <line x1={PAD_X + 3 * CELL} y1={PAD_Y} x2={PAD_X + 5 * CELL} y2={PAD_Y + 2 * CELL} stroke={theme.line} strokeWidth={1.6} />
          <line x1={PAD_X + 5 * CELL} y1={PAD_Y} x2={PAD_X + 3 * CELL} y2={PAD_Y + 2 * CELL} stroke={theme.line} strokeWidth={1.6} />
          <line x1={PAD_X + 3 * CELL} y1={PAD_Y + 7 * CELL} x2={PAD_X + 5 * CELL} y2={PAD_Y + 9 * CELL} stroke={theme.line} strokeWidth={1.6} />
          <line x1={PAD_X + 5 * CELL} y1={PAD_Y + 7 * CELL} x2={PAD_X + 3 * CELL} y2={PAD_Y + 9 * CELL} stroke={theme.line} strokeWidth={1.6} />

          {STAR_POINTS.map(([r, c]) => drawStarMarker(r, c, theme.line))}

          <text
            x={PAD_X + 2 * CELL}
            y={PAD_Y + 4.5 * CELL + 13}
            textAnchor="middle"
            fontFamily="'Noto Serif TC', 'Cormorant Garamond', serif"
            fontSize={pieceStyle === 'han' ? 38 : 27}
            fontWeight={700}
            fill={theme.riverText}
            fillOpacity={0.85}
            letterSpacing={pieceStyle === 'han' ? 14 : 6}
          >
            {pieceStyle === 'han' ? '楚河' : 'SỞ HÀ'}
          </text>
          <text
            x={PAD_X + 6 * CELL}
            y={PAD_Y + 4.5 * CELL + 13}
            textAnchor="middle"
            fontFamily="'Noto Serif TC', 'Cormorant Garamond', serif"
            fontSize={pieceStyle === 'han' ? 38 : 27}
            fontWeight={700}
            fill={theme.riverText}
            fillOpacity={0.85}
            letterSpacing={pieceStyle === 'han' ? 14 : 6}
          >
            {pieceStyle === 'han' ? '漢界' : 'HÁN GIỚI'}
          </text>

          {hintCoords && (
            <g>
              <defs>
                <marker id="hintArrow" markerWidth="10" markerHeight="10" refX="7" refY="5" orient="auto">
                  <path d="M0,1 L8,5 L0,9 z" fill="#15803d" />
                </marker>
              </defs>
              <line
                x1={hintCoords.x1}
                y1={hintCoords.y1}
                x2={hintCoords.x2}
                y2={hintCoords.y2}
                stroke="#15803d"
                strokeWidth={8}
                strokeLinecap="round"
                strokeOpacity={0.82}
                markerEnd="url(#hintArrow)"
              />
            </g>
          )}
        </svg>

        {/* Last Move Markers */}
        {lastMove && (
          <>
            <div
              className="absolute pointer-events-none rounded-full"
              style={{
                ...getCellPercent(lastMove.from.r, lastMove.from.c),
                width: '3.6%',
                aspectRatio: '1 / 1',
                transform: 'translate(-50%, -50%)',
                backgroundColor: theme.lastMoveColor,
                opacity: 0.78,
              }}
            />
            <div
              className="absolute pointer-events-none rounded-full border-[3px]"
              style={{
                ...getCellPercent(lastMove.to.r, lastMove.to.c),
                width: '11.2%',
                aspectRatio: '1 / 1',
                transform: 'translate(-50%, -50%)',
                borderColor: theme.lastMoveColor,
              }}
            />
          </>
        )}

        {/* Interactive Intersections + Pieces */}
        {Array.from({ length: ROWS }).map((_, r) =>
          Array.from({ length: COLS }).map((__, c) => {
            const piece = board[r][c];
            const isFaceDown = Boolean(piece?.faceDown);
            const isSelected = selected?.r === r && selected?.c === c;
            const legalTarget = legalMap.get(`${r},${c}`);
            const isKingChecked = checkedKingCoord?.r === r && checkedKingCoord?.c === c;
            const isLastTo = lastMove?.to.r === r && lastMove?.to.c === c;
            const fileNum = 9 - c;
            const rowLabel = `hàng ${10 - r} cột ${fileNum}`;
            const pieceLabel = piece
              ? isFaceDown
                ? `Quân úp ${piece.side === 'red' ? 'Đỏ' : 'Đen'}`
                : `${PIECE_VI[piece.side][piece.type]} ${piece.side === 'red' ? 'Đỏ' : 'Đen'}`
              : 'Ô trống';
            const ariaLabel = legalTarget
              ? piece
                ? `Ăn ${pieceLabel} tại ${rowLabel}`
                : `Đi tới ${rowLabel}`
              : `${pieceLabel} tại ${rowLabel}`;

            const posStyle = getCellPercent(r, c);
            const inkColor = piece
              ? piece.side === 'red'
                ? theme.pieceRedInk
                : theme.pieceBlackInk
              : undefined;
            const faceBg = piece
              ? isFaceDown
                ? piece.side === 'red'
                  ? theme.pieceRedBack
                  : theme.pieceBlackBack
                : piece.side === 'red'
                  ? theme.pieceRedFace
                  : theme.pieceBlackFace
              : undefined;

            return (
              <button
                key={`cell-${r}-${c}`}
                type="button"
                disabled={!interactive}
                onClick={() => onCellClick?.({ r, c })}
                aria-label={ariaLabel}
                style={{
                  left: posStyle.left,
                  top: posStyle.top,
                  width: '10.8%',
                  aspectRatio: '1 / 1',
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute rounded-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] ${
                  interactive ? 'cursor-pointer' : 'cursor-default'
                } ${isLastTo && piece ? 'animate-piece-drop z-20' : 'z-10'}`}
              >
                {/* Legal empty move dot */}
                {!piece && legalTarget && (
                  <span
                    className="block rounded-full bg-[#15803d] shadow-[0_0_0_3px_rgba(255,255,255,0.5)] transition-transform"
                    style={{ width: '34%', height: '34%' }}
                  />
                )}

                {/* Piece disc */}
                {piece && (
                  <span
                    className={`relative w-[95%] h-[95%] rounded-full flex items-center justify-center transition-transform duration-150 ${
                      isSelected ? 'scale-110 -translate-y-0.5' : interactive && piece.side === turn ? 'hover:scale-105' : ''
                    } ${isKingChecked ? 'animate-check-ring' : ''}`}
                    style={{
                      background: faceBg,
                      boxShadow: isSelected
                        ? `0 8px 18px rgba(0,0,0,0.48), 0 0 0 3px #f59e0b, inset 0 -3px 0 ${isFaceDown ? 'rgba(0,0,0,0.45)' : theme.pieceRim}`
                        : `0 4px 8px rgba(0,0,0,0.42), inset 0 -3px 0 ${isFaceDown ? 'rgba(0,0,0,0.4)' : theme.pieceRim}`,
                    }}
                  >
                    {isFaceDown ? (
                      <>
                        {/* Carved lacquer back for Cờ Úp */}
                        <span
                          className="absolute inset-[10%] rounded-full border-[1.8px]"
                          style={{ borderColor: '#d4a96a', opacity: 0.72 }}
                        />
                        <span
                          className="absolute inset-[21%] rounded-full border"
                          style={{ borderColor: '#e9c88f', opacity: 0.35 }}
                        />
                        <span
                          className="relative w-[24%] h-[24%] rotate-45 border-[1.8px]"
                          style={{ borderColor: '#e9c88f', opacity: 0.85 }}
                          aria-hidden="true"
                        />
                      </>
                    ) : (
                      <>
                        {/* Carved inner ring */}
                        <span
                          className="absolute inset-[9%] rounded-full border-[1.9px]"
                          style={{ borderColor: inkColor, opacity: 0.8 }}
                        />
                        <span
                          className="absolute inset-[15%] rounded-full border"
                          style={{ borderColor: inkColor, opacity: 0.35 }}
                        />
                        <span
                          className={`relative leading-none font-bold ${
                            pieceStyle === 'han'
                              ? 'font-han text-[clamp(17px,4.8vw,34px)]'
                              : 'font-body text-[clamp(9px,2.1vw,13px)] font-bold tracking-tight'
                          }`}
                          style={{ color: inkColor }}
                        >
                          {renderPieceLabel(piece)}
                        </span>
                      </>
                    )}

                    {/* Capture indicator ring */}
                    {legalTarget && (
                      <span className="absolute -inset-[4%] rounded-full border-[3.5px] border-[#dc2626] bg-[#dc2626]/10 pointer-events-none" />
                    )}
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>

      {/* Bottom coordinates */}
      {showCoords && (
        <div
          className="grid grid-cols-9 text-[10px] sm:text-xs font-mono-nums text-center mt-0.5 px-[2%]"
          style={{ color: theme.coordText }}
          aria-hidden="true"
        >
          {bottomFiles.map((n) => (
            <span key={`b-${n}`} className="opacity-80">
              {n}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
