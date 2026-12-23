import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Flag,
  Handshake,
  Lightbulb,
  PlaySquare,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PIECE_HAN, PIECE_VI_SHORT, getCapturedPieces, isInCheck } from '../game/rules';
import type { Board, Position } from '../game/rules';
import type { AppSettings, Coord, Move, Piece, Side } from '../types/xiangqi';
import { XiangqiBoard } from './XiangqiBoard';

interface PlayerBadgeInfo {
  name: string;
  subtitle: string;
  avatar?: string;
  side: Side;
  elo?: number;
}

interface GameViewProps {
  mode: 'ai' | 'online' | 'coup' | 'puzzle';
  position: Position;
  playerSide: Side;
  topPlayer: PlayerBadgeInfo;
  bottomPlayer: PlayerBadgeInfo;
  selected: Coord | null;
  legalMoves: Move[];
  lastMove: Move | null;
  hintMove: Move | null;
  moveNotations: string[];
  settings: AppSettings;
  elapsedSec: number;
  aiThinking: boolean;
  canUndo: boolean;
  canHint: boolean;
  hintCredits?: number;
  flipped: boolean;
  roomCode?: string;
  roomWaiting?: boolean;
  drawOfferFromOpponent?: boolean;
  drawOfferSent?: boolean;
  savedToast?: string | null;
  puzzleTitle?: string;
  puzzleObjective?: string;
  puzzleHintText?: string | null;
  puzzleSolved?: boolean;
  onNextPuzzle?: () => void;
  onWatchAd?: () => void;
  isCheckFn?: (board: Board, side: Side) => boolean;
  onCellClick: (coord: Coord) => void;
  onUndo: () => void;
  onHint: () => void;
  onFlip: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onResign: () => void;
  onNewGame: () => void;
  onSaveMatch: () => void;
  onOfferDraw?: () => void;
  onAcceptDraw?: () => void;
  onDeclineDraw?: () => void;
  onBackHome: () => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const GameView: React.FC<GameViewProps> = ({
  mode,
  position,
  playerSide,
  topPlayer,
  bottomPlayer,
  selected,
  legalMoves,
  lastMove,
  hintMove,
  moveNotations,
  settings,
  elapsedSec,
  aiThinking,
  canUndo,
  canHint,
  hintCredits = 0,
  flipped,
  roomCode,
  roomWaiting = false,
  drawOfferFromOpponent = false,
  drawOfferSent = false,
  savedToast = null,
  puzzleTitle,
  puzzleObjective,
  puzzleHintText = null,
  puzzleSolved = false,
  onNextPuzzle,
  onWatchAd,
  isCheckFn = isInCheck,
  onCellClick,
  onUndo,
  onHint,
  onFlip,
  onToggleSound,
  onOpenSettings,
  onResign,
  onNewGame,
  onSaveMatch,
  onOfferDraw,
  onAcceptDraw,
  onDeclineDraw,
  onBackHome,
}) => {
  const [copied, setCopied] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);

  const captured = useMemo(() => getCapturedPieces(position.board), [position.board]);
  const topCaptured = topPlayer.side === 'red' ? captured.redCaptured : captured.blackCaptured;
  const bottomCaptured = bottomPlayer.side === 'red' ? captured.redCaptured : captured.blackCaptured;

  const activeCheck = isCheckFn(position.board, position.turn);
  const isMyTurn = !roomWaiting && !aiThinking && !puzzleSolved && position.turn === playerSide;
  const supportsHints = mode === 'ai' || mode === 'puzzle';
  const supportsUndo = mode === 'ai' || mode === 'puzzle';

  const handleCopyCode = async () => {
    if (!roomCode) return;
    try {
      const url = `${window.location.origin}/?room=${roomCode}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      try {
        await navigator.clipboard.writeText(roomCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        // ignore clipboard denial
      }
    }
  };

  const renderCapturedStrip = (pieces: Piece[]) => {
    if (pieces.length === 0 || mode === 'coup') return null;
    return (
      <div className="flex flex-wrap items-center gap-0.5 mt-0.5" aria-label="Quân đã ăn">
        {pieces.map((p, idx) => (
          <span
            key={`${p.side}-${p.type}-${idx}`}
            className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold border ${
              p.side === 'red'
                ? 'bg-[#f4e2c6] text-[#a72219] border-[#a72219]/40'
                : 'bg-[#ebe0cd] text-[#1f2421] border-[#3d342d]/40'
            } ${settings.pieceStyle === 'han' ? 'font-han' : 'font-body text-[7px]'}`}
          >
            {settings.pieceStyle === 'han' ? PIECE_HAN[p.side][p.type] : PIECE_VI_SHORT[p.type]}
          </span>
        ))}
      </div>
    );
  };

  const renderPlayerBar = (info: PlayerBadgeInfo, capturedPieces: Piece[], isActiveTurn: boolean) => (
    <div
      className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border transition-colors ${
        isActiveTurn
          ? 'bg-[#352015]/95 border-[#d4a96a]/65'
          : 'bg-[#22150e]/85 border-[#d4a96a]/18'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {info.avatar ? (
          <img
            src={info.avatar}
            alt={info.name}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border border-[#d4a96a]/40 shrink-0"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center font-han text-base font-bold shrink-0 border ${
              info.side === 'red'
                ? 'bg-[#f1dec0] text-[#a72219] border-[#a72219]/50'
                : 'bg-[#2b2927] text-[#f0e6d2] border-[#d4a96a]/40'
            }`}
          >
            {info.side === 'red' ? '帥' : '將'}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-[#f5ece0] truncate">{info.name}</span>
            <span className="text-[10px] sm:text-[11px] text-[#b9a48d] shrink-0">
              {info.side === 'red' ? 'Đỏ' : 'Đen'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#cbb8a1]">
            <span className="truncate">{info.subtitle}</span>
            {typeof info.elo === 'number' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums text-[#d4a96a]">Elo {info.elo}</span>
              </>
            )}
          </div>
          {renderCapturedStrip(capturedPieces)}
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="text-[11px] sm:text-xs font-medium text-[#d4a96a]">
          {isActiveTurn
            ? aiThinking && info.side !== playerSide
              ? 'Đang nghĩ...'
              : 'Đến lượt'
            : ''}
        </div>
      </div>
    </div>
  );

  const movePairs = useMemo(() => {
    const pairs: { num: number; red: string; black?: string }[] = [];
    for (let i = 0; i < moveNotations.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        red: moveNotations[i],
        black: moveNotations[i + 1],
      });
    }
    return pairs;
  }, [moveNotations]);

  const hintLabel = hintCredits > 0 ? `Gợi ý (${hintCredits})` : 'Xem QC +2';

  const sideTitle =
    mode === 'online'
      ? 'Phòng đấu Online'
      : mode === 'coup'
        ? 'Cờ Úp Lạc Việt'
        : mode === 'puzzle'
          ? puzzleTitle || 'Cờ Thế'
          : 'Biên bản ván đấu';

  return (
    <div
      className="min-h-[100svh] w-full flex flex-col relative"
      style={{
        backgroundImage: `linear-gradient(rgba(20,12,8,0.82), rgba(20,12,8,0.88)), url('/src/assets/images/table_rosewood_surface_1798001630196.jpg')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Compact Top HUD Strip */}
      <header className="w-full max-w-[1360px] mx-auto px-3 sm:px-5 pt-safe pt-2 pb-1.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="Quay lại"
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium text-[#e6d5be] hover:text-[#fff7eb] bg-[#261811]/90 hover:bg-[#3a251a] border border-[#d4a96a]/22 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">{mode === 'puzzle' ? 'Danh sách' : 'Trang chủ'}</span>
        </button>

        <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm min-w-0">
          {mode === 'coup' && (
            <>
              <span className="font-semibold text-[#f5ece0] shrink-0">Cờ Úp</span>
              <span className="text-[#d4a96a]/35" aria-hidden="true">·</span>
            </>
          )}
          <span className="font-mono-nums font-semibold text-[#f5ece0]">
            {formatTimer(elapsedSec)}
          </span>
          <span className="text-[#d4a96a]/35" aria-hidden="true">·</span>
          <span className="text-[#d4a96a] font-medium truncate">
            {activeCheck
              ? `Chiếu (${position.turn === 'red' ? 'Đỏ' : 'Đen'})`
              : mode === 'puzzle' && puzzleObjective
                ? puzzleObjective
                : `Nước ${Math.floor(moveNotations.length / 2) + 1}`}
          </span>
          {roomCode && (
            <>
              <span className="text-[#d4a96a]/35 hidden sm:inline" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 text-xs font-mono-nums text-[#f5ece0] bg-[#362217] hover:bg-[#462c1e] px-2.5 py-1 rounded-md border border-[#d4a96a]/35 cursor-pointer"
                aria-label="Sao chép mã phòng và liên kết mời bạn bè"
              >
                <span>Phòng {roomCode}</span>
                {copied ? <Check className="w-3.5 h-3.5 text-[#86efac]" /> : <Copy className="w-3.5 h-3.5 text-[#d4a96a]" />}
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={settings.soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            className="p-1.5 sm:p-2 rounded-lg text-[#e6d5be] hover:text-[#fff7eb] bg-[#261811]/90 hover:bg-[#3a251a] border border-[#d4a96a]/22 cursor-pointer"
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4 text-[#d4a96a]" /> : <VolumeX className="w-4 h-4 text-[#9d8872]" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Mở cài đặt"
            className="p-1.5 sm:p-2 rounded-lg text-[#e6d5be] hover:text-[#fff7eb] bg-[#261811]/90 hover:bg-[#3a251a] border border-[#d4a96a]/22 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Arena Split Layout: maximizes board size on desktop & nearly edge-to-edge on mobile */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-1.5 sm:px-5 pb-20 lg:pb-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-3 lg:gap-6 items-start">
        {/* Board Column */}
        <section
          className="flex flex-col gap-1.5 w-full mx-auto"
          style={{ maxWidth: 'min(100%, max(340px, calc((100svh - 220px) * 0.86)))' }}
        >
          {renderPlayerBar(topPlayer, topCaptured, !roomWaiting && !puzzleSolved && position.turn === topPlayer.side)}

          {/* Waiting Room Banner */}
          {roomWaiting && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#342014] border border-[#d4a96a]/45 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs sm:text-sm font-semibold text-[#fff5e6]">
                  Đang chờ đối thủ vào phòng <span className="font-mono-nums text-[#d4a96a]">{roomCode}</span>
                </div>
                <div className="text-[11px] text-[#cbb8a1]">
                  Gửi mã phòng hoặc chờ ghép cặp theo hạng Elo.
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-xs font-semibold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Đã chép' : 'Mời bạn'}</span>
              </button>
            </div>
          )}

          {/* Incoming Draw Offer Banner */}
          {drawOfferFromOpponent && (
            <div className="px-3.5 py-2 rounded-xl bg-[#352314] border border-[#f2c879]/50 flex items-center justify-between gap-2">
              <span className="text-xs text-[#fff5e6]">Đối thủ đề nghị hòa cờ.</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onAcceptDraw}
                  className="px-2.5 py-1 rounded-lg bg-[#15803d] hover:bg-[#16a34a] text-white text-xs font-semibold cursor-pointer"
                >
                  Đồng ý
                </button>
                <button
                  type="button"
                  onClick={onDeclineDraw}
                  className="px-2.5 py-1 rounded-lg bg-[#3b251a] hover:bg-[#4a2f21] text-[#f5ece0] text-xs font-medium cursor-pointer"
                >
                  Từ chối
                </button>
              </div>
            </div>
          )}

          {/* Puzzle Solved Banner */}
          {mode === 'puzzle' && puzzleSolved && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#14532d]/85 border border-[#4ade80]/50 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-[#dcfce7]">
                Tuyệt vời! Bạn đã giải thành công thế cờ này.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onNewGame}
                  className="px-3 py-1.5 rounded-lg bg-[#22150e]/80 text-[#f5ece0] text-xs font-semibold cursor-pointer"
                >
                  Chơi lại
                </button>
                {onNextPuzzle && (
                  <button
                    type="button"
                    onClick={onNextPuzzle}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#d4a96a] hover:bg-[#e5bc82] text-[#1a110c] text-xs font-bold cursor-pointer"
                  >
                    <span>Thế tiếp theo</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Check Alert */}
          {activeCheck && !roomWaiting && !puzzleSolved && (
            <div
              role="status"
              className="text-center text-xs font-semibold text-[#fecaca] bg-[#7f1d1d]/80 border border-[#ef4444]/50 rounded-lg py-1"
            >
              Chiếu tướng! Bên {position.turn === 'red' ? 'Đỏ' : 'Đen'} cần bảo vệ Tướng ngay.
            </div>
          )}

          <XiangqiBoard
            board={position.board}
            turn={position.turn}
            playerSide={playerSide}
            flipped={flipped}
            interactive={isMyTurn}
            pieceStyle={settings.pieceStyle}
            boardTheme={settings.boardTheme}
            showCoords={settings.showCoords}
            selected={selected}
            legalMoves={legalMoves}
            lastMove={lastMove}
            hintMove={hintMove}
            isCheckFn={isCheckFn}
            onCellClick={onCellClick}
          />

          {renderPlayerBar(bottomPlayer, bottomCaptured, !roomWaiting && !puzzleSolved && position.turn === bottomPlayer.side)}
        </section>

        {/* Right Side Panel */}
        <aside className="w-full max-w-[680px] lg:max-w-none mx-auto bg-[#22150e]/92 border border-[#d4a96a]/22 rounded-2xl p-3.5 flex flex-col gap-3 lg:sticky lg:top-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#f5ece0] truncate">
              {sideTitle}
            </h2>
            <span className="text-xs font-mono-nums text-[#b9a48d] shrink-0">
              {moveNotations.length} nước
            </span>
          </div>

          {mode === 'coup' && (
            <p className="text-xs text-[#cbb8a1] bg-[#2f1d14] border border-[#d4a96a]/20 rounded-xl p-2.5 leading-relaxed">
              Quân úp đi theo vị trí xuất phát và tự lật mở sau nước đi đầu tiên. Sĩ và Tượng sau khi lật được phép qua sông.
            </p>
          )}

          {mode === 'puzzle' && puzzleHintText && (
            <div className="text-xs text-[#fde68a] bg-[#3b2814] border border-[#d4a96a]/35 rounded-xl p-2.5 leading-relaxed">
              <strong className="text-[#f5ece0]">Gợi ý: </strong>{puzzleHintText}
            </div>
          )}

          {/* Hint Quota Row */}
          {supportsHints && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#2a1a12] border border-[#d4a96a]/20">
              <div className="text-xs text-[#e6d5be]">
                Lượt gợi ý: <span className="font-mono-nums font-bold text-[#d4a96a]">{hintCredits}</span>
              </div>
              {onWatchAd && (
                <button
                  type="button"
                  onClick={onWatchAd}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1a110c] bg-[#d4a96a] hover:bg-[#e5bc82] px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  <PlaySquare className="w-3.5 h-3.5" />
                  <span>Xem QC +2</span>
                </button>
              )}
            </div>
          )}

          {/* Primary Action Controls (Desktop) */}
          <div className="hidden lg:grid grid-cols-2 gap-2">
            {supportsUndo && (
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#342117] hover:bg-[#432b1e] border border-[#d4a96a]/22 text-xs font-semibold text-[#f5ece0] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Undo2 className="w-4 h-4 text-[#d4a96a]" />
                <span>Đi lại</span>
              </button>
            )}

            {supportsHints && (
              <button
                type="button"
                onClick={onHint}
                disabled={!canHint && hintCredits > 0}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#342117] hover:bg-[#432b1e] border border-[#d4a96a]/22 text-xs font-semibold text-[#f5ece0] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Lightbulb className="w-4 h-4 text-[#d4a96a]" />
                <span>{hintLabel}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onFlip}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#342117] hover:bg-[#432b1e] border border-[#d4a96a]/22 text-xs font-semibold text-[#f5ece0] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-[#d4a96a]" />
              <span>Xoay bàn</span>
            </button>

            {(mode === 'ai' || mode === 'online') && (
              <button
                type="button"
                onClick={onSaveMatch}
                disabled={moveNotations.length === 0}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#342117] hover:bg-[#432b1e] border border-[#d4a96a]/22 text-xs font-semibold text-[#f5ece0] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Save className="w-4 h-4 text-[#d4a96a]" />
                <span>Lưu ván</span>
              </button>
            )}

            {mode === 'online' && !roomWaiting && (
              <button
                type="button"
                onClick={onOfferDraw}
                disabled={drawOfferSent}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#342117] hover:bg-[#432b1e] border border-[#d4a96a]/22 text-xs font-semibold text-[#f5ece0] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Handshake className="w-4 h-4 text-[#d4a96a]" />
                <span>{drawOfferSent ? 'Đã cầu hòa' : 'Cầu hòa'}</span>
              </button>
            )}

            {mode !== 'online' && (
              <button
                type="button"
                onClick={onNewGame}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#342117] hover:bg-[#432b1e] border border-[#d4a96a]/22 text-xs font-semibold text-[#f5ece0] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#d4a96a]" />
                <span>{mode === 'puzzle' ? 'Giải lại' : 'Ván mới'}</span>
              </button>
            )}

            {!roomWaiting && mode !== 'puzzle' && (
              confirmResign ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmResign(false);
                    onResign();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#b52d24] hover:bg-[#c9372d] text-xs font-semibold text-[#fff8f0] transition-colors cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                  <span>Xác nhận</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmResign(true);
                    setTimeout(() => setConfirmResign(false), 3500);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#2f1a16] hover:bg-[#47211c] border border-[#b52d24]/40 text-xs font-semibold text-[#fca5a5] transition-colors cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                  <span>Đầu hàng</span>
                </button>
              )
            )}
          </div>

          {savedToast && (
            <div role="status" className="text-xs text-[#86efac] bg-[#14532d]/45 border border-[#22c55e]/35 rounded-lg px-3 py-1.5 text-center">
              {savedToast}
            </div>
          )}

          {/* Move Notation History */}
          <div className="border-t border-[#d4a96a]/15 pt-2.5">
            <div className="text-xs font-medium text-[#b9a48d] mb-1.5 flex justify-between px-1">
              <span>Nước</span>
              <span>Đỏ / Đen</span>
            </div>
            <div className="max-h-[260px] overflow-y-auto space-y-1 pr-1" data-testid="move-list">
              {movePairs.length === 0 ? (
                <p className="text-xs text-[#9e8973] italic py-5 text-center">
                  Chọn một quân Đỏ để khai cuộc.
                </p>
              ) : (
                movePairs.map((pair) => (
                  <div
                    key={pair.num}
                    className="grid grid-cols-[26px_1fr_1fr] items-center gap-1 text-xs py-1 px-1.5 rounded-lg odd:bg-[#2a1a12]/60"
                  >
                    <span className="font-mono-nums text-[#9e8973]">{pair.num}.</span>
                    <span className="text-[#f5b6b0] truncate">{pair.red}</span>
                    <span className="text-[#e6d5be] truncate">{pair.black || '—'}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile Ergonomic Bottom Action Bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#1d120c]/95 border-t border-[#d4a96a]/20 px-1.5 pt-1.5 pb-safe flex items-center justify-around"
        aria-label="Điều khiển nhanh"
      >
        {supportsUndo ? (
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] text-[#e6d5be] disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-5 h-5 text-[#d4a96a]" />
            <span>Đi lại</span>
          </button>
        ) : mode === 'online' ? (
          <button
            type="button"
            onClick={onOfferDraw}
            disabled={drawOfferSent || roomWaiting}
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] text-[#e6d5be] disabled:opacity-40 cursor-pointer"
          >
            <Handshake className="w-5 h-5 text-[#d4a96a]" />
            <span>Cầu hòa</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onNewGame}
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] text-[#e6d5be] cursor-pointer"
          >
            <RotateCcw className="w-5 h-5 text-[#d4a96a]" />
            <span>Ván mới</span>
          </button>
        )}

        {supportsHints && (
          <button
            type="button"
            onClick={onHint}
            disabled={!canHint && hintCredits > 0}
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] text-[#e6d5be] disabled:opacity-40 cursor-pointer"
          >
            <Lightbulb className="w-5 h-5 text-[#d4a96a]" />
            <span>{hintCredits > 0 ? `Gợi ý (${hintCredits})` : '+2 QC'}</span>
          </button>
        )}

        {(mode === 'ai' || mode === 'online') && (
          <button
            type="button"
            onClick={onSaveMatch}
            disabled={moveNotations.length === 0}
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] text-[#e6d5be] disabled:opacity-40 cursor-pointer"
          >
            <Save className="w-5 h-5 text-[#d4a96a]" />
            <span>Lưu</span>
          </button>
        )}

        <button
          type="button"
          onClick={onFlip}
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] text-[#e6d5be] cursor-pointer"
        >
          <RefreshCw className="w-5 h-5 text-[#d4a96a]" />
          <span>Xoay</span>
        </button>

        {mode === 'puzzle' ? (
          <button
            type="button"
            onClick={onNewGame}
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] text-[#e6d5be] cursor-pointer"
          >
            <RotateCcw className="w-5 h-5 text-[#d4a96a]" />
            <span>Giải lại</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (confirmResign) {
                setConfirmResign(false);
                onResign();
              } else {
                setConfirmResign(true);
                setTimeout(() => setConfirmResign(false), 3500);
              }
            }}
            disabled={roomWaiting}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] disabled:opacity-40 cursor-pointer ${
              confirmResign ? 'text-[#fff8f0] font-semibold' : 'text-[#fca5a5]'
            }`}
          >
            <Flag className="w-5 h-5" />
            <span>{confirmResign ? 'Xác nhận' : 'Thua'}</span>
          </button>
        )}
      </nav>
    </div>
  );
};
