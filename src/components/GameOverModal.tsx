import React from 'react';
import { Award, Home, Play, RotateCcw } from 'lucide-react';
import type { Side } from '../types/xiangqi';

interface GameOverModalProps {
  winner: Side | 'draw';
  playerSide: Side;
  reason: string;
  moveCount: number;
  durationSec: number;
  eloChange: number;
  onPlayAgain: () => void;
  onReplay: () => void;
  onHome: () => void;
  isOnline?: boolean;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function reasonText(reason: string): string {
  switch (reason) {
    case 'checkmate':
      return 'Chiếu bí';
    case 'stalemate':
      return 'Hết nước đi hợp lệ';
    case 'resign':
      return 'Đối thủ đầu hàng';
    case 'draw':
    case 'insufficient':
      return 'Hòa cờ';
    default:
      return reason || 'Kết thúc ván';
  }
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  winner,
  playerSide,
  reason,
  moveCount,
  durationSec,
  eloChange,
  onPlayAgain,
  onReplay,
  onHome,
  isOnline = false,
}) => {
  const isDraw = winner === 'draw';
  const isWin = winner === playerSide;

  const title = isDraw ? 'Hòa cờ' : isWin ? 'Chiến thắng!' : 'Thất bại';
  const subtitle = isDraw
    ? 'Hai bên bất phân thắng bại.'
    : isWin
      ? `${reasonText(reason)} · Ván cờ đã được lưu vào lịch sử.`
      : `${reason === 'resign' ? 'Bạn đã xin thua' : reasonText(reason)} · Xem lại nước đi để rút kinh nghiệm.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md rounded-2xl bg-[#261811] border border-[#d4a96a]/35 p-6 text-center shadow-2xl">
        <div
          className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center mb-4 border ${
            isDraw
              ? 'bg-[#3b2c1e] border-[#d4a96a]/40 text-[#d4a96a]'
              : isWin
                ? 'bg-[#3f2c17] border-[#f2c879]/60 text-[#f2c879]'
                : 'bg-[#3b1b18] border-[#c9372d]/50 text-[#e07a72]'
          }`}
        >
          <Award className="w-7 h-7" />
        </div>

        <h2 className="font-display text-4xl font-bold text-[#fff5e6] mb-1.5">{title}</h2>
        <p className="text-sm text-[#cbb8a1] mb-6">{subtitle}</p>

        <div className="grid grid-cols-3 gap-2 mb-6 py-3 px-2 rounded-xl bg-[#1a110c]/75 border border-[#d4a96a]/15">
          <div>
            <div className="text-[11px] text-[#b9a48d]">Số nước</div>
            <div className="text-lg font-mono-nums font-semibold text-[#f5ece0] mt-0.5">{moveCount}</div>
          </div>
          <div className="border-x border-[#d4a96a]/15">
            <div className="text-[11px] text-[#b9a48d]">Thời gian</div>
            <div className="text-lg font-mono-nums font-semibold text-[#f5ece0] mt-0.5">
              {formatDuration(durationSec)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#b9a48d]">Elo</div>
            <div
              className={`text-lg font-mono-nums font-semibold mt-0.5 ${
                eloChange > 0 ? 'text-[#86efac]' : eloChange < 0 ? 'text-[#fca5a5]' : 'text-[#d4a96a]'
              }`}
            >
              {eloChange > 0 ? `+${eloChange}` : eloChange}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-sm font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isOnline ? 'Về phòng chờ Online' : 'Chơi lại ván mới'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#342117] hover:bg-[#422a1e] border border-[#d4a96a]/25 text-[#f5ece0] text-sm font-medium transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 text-[#d4a96a]" />
              <span>Xem lại</span>
            </button>
            <button
              type="button"
              onClick={onHome}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#342117] hover:bg-[#422a1e] border border-[#d4a96a]/25 text-[#f5ece0] text-sm font-medium transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4 text-[#d4a96a]" />
              <span>Trang chủ</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
