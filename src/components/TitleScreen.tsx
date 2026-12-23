import React from 'react';
import { EyeOff, History, LogIn, LogOut, Puzzle, Settings, Smartphone, Swords, Trophy, Users } from 'lucide-react';
import type { User } from 'firebase/auth';
import { DIFFICULTY_LIST } from '../types/xiangqi';
import type { Difficulty } from '../types/xiangqi';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  selectedDifficulty: Difficulty;
  onSelectDifficulty: (d: Difficulty) => void;
  onStartAI: () => void;
  onStartCoup: () => void;
  onOpenPuzzles: () => void;
  onOpenOnline: () => void;
  onOpenHistory: () => void;
  onOpenLeaderboard: () => void;
  onOpenStoreGuide: () => void;
  onOpenSettings: () => void;
  user: User | null;
  playerElo: number;
  onSignIn: () => void;
  onSignOut: () => void;
  authBusy: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedDifficulty,
  onSelectDifficulty,
  onStartAI,
  onStartCoup,
  onOpenPuzzles,
  onOpenOnline,
  onOpenHistory,
  onOpenLeaderboard,
  onOpenStoreGuide,
  onOpenSettings,
  user,
  playerElo,
  onSignIn,
  onSignOut,
  authBusy,
}) => {
  return (
    <main className="relative min-h-[100svh] w-full overflow-hidden flex flex-col justify-between bg-[#140d09]">
      {/* Full-bleed Tea Room Hero Photography */}
      <div className="absolute inset-0">
        <img
          src="/src/assets/images/title_hero_bg_1798001629177.jpg"
          alt="Bàn cờ tướng gỗ hương trong phòng trà"
          className="w-full h-full object-cover object-[70%_center] sm:object-right opacity-90"
          referrerPolicy="no-referrer"
        />
        {/* Measured warm-dark left scrim ensuring crisp >= 4.5:1 contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(96deg, rgba(18,11,7,0.94) 0%, rgba(18,11,7,0.82) 42%, rgba(18,11,7,0.34) 76%, rgba(18,11,7,0.42) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-44"
          style={{
            background: 'linear-gradient(to top, rgba(18,11,7,0.92), transparent)',
          }}
        />
      </div>

      {/* Subtle Top Controls Row (PWA + Auth + Settings) */}
      <div className="relative z-20 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-safe pt-5 flex items-center justify-end gap-2.5">
        <PWAInstallButton variant="compact" />
        {user ? (
          <div className="flex items-center gap-2 bg-[#261811]/85 border border-[#d4a96a]/25 rounded-lg px-2.5 py-1.5">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Người chơi'}
                className="w-6 h-6 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="w-6 h-6 rounded-full bg-[#b52d24] text-[#fff8f0] text-xs font-bold flex items-center justify-center">
                {(user.displayName || 'K').slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="hidden sm:inline text-xs font-medium text-[#f5ece0] max-w-[120px] truncate">
              {user.displayName || 'Kỳ thủ'}
            </span>
            <span className="text-xs font-mono-nums text-[#d4a96a]">{playerElo}</span>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Đăng xuất"
              className="p-1 text-[#b9a48d] hover:text-[#f5ece0] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            disabled={authBusy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#f5ece0] bg-[#261811]/85 hover:bg-[#382318] border border-[#d4a96a]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <LogIn className="w-3.5 h-3.5 text-[#d4a96a]" />
            <span>{authBusy ? 'Đang kết nối...' : 'Đăng nhập Google'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Cài đặt âm thanh và giao diện"
          className="p-2 rounded-lg text-[#e6d5be] hover:text-[#fff7eb] bg-[#261811]/85 hover:bg-[#382318] border border-[#d4a96a]/25 transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Main Left-Third Title Lockup */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col items-start">
        {/* Custom Inline SVG Lacquer Seal Emblem */}
        <div className="flex items-center gap-4 mb-5">
          <svg
            viewBox="0 0 64 64"
            className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
            aria-hidden="true"
          >
            <rect x="4" y="4" width="56" height="56" rx="10" fill="#a8241d" stroke="#e4c287" strokeWidth="1.5" strokeOpacity="0.65" />
            <rect x="9" y="9" width="46" height="46" rx="6" fill="none" stroke="#f8e8d0" strokeWidth="1" strokeOpacity="0.4" />
            <text
              x="32"
              y="44"
              textAnchor="middle"
              fontFamily="'Noto Serif TC', serif"
              fontSize="34"
              fontWeight="900"
              fill="#fff5e4"
            >
              帥
            </text>
          </svg>
          <div>
            <p className="text-xs font-medium text-[#d4a96a] tracking-wide">
              Truyền thống · Chiến thuật · Trực tuyến
            </p>
            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-[#fff5e6] leading-[1.02] text-balance">
              Cờ Tướng Lạc Việt
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-[#d5c3ac] max-w-md leading-relaxed mb-7">
          Đấu trí với máy từ Tập sự đến Đại kiện tướng, mở phòng so tài cùng bạn bè qua mạng, lưu và xem lại từng nước đi với âm thanh gỗ thật.
        </p>

        {/* Difficulty Selector */}
        <div className="w-full max-w-md mb-6">
          <div className="text-xs font-medium text-[#b9a48d] mb-2">
            Chọn cấp độ máy
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Chọn cấp độ máy">
            {DIFFICULTY_LIST.map((diff) => {
              const active = selectedDifficulty === diff.id;
              return (
                <button
                  key={diff.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectDifficulty(diff.id)}
                  className={`px-3 py-2.5 rounded-xl text-left border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#3b2216] border-[#d4a96a] text-[#fff6e9]'
                      : 'bg-[#21140e]/80 border-[#d4a96a]/18 text-[#cbb8a1] hover:border-[#d4a96a]/45 hover:text-[#f5ece0]'
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap truncate">{diff.label === 'Đại kiện tướng' ? 'Cao nhất' : diff.label}</div>
                  <div className="text-[11px] font-mono-nums text-[#d4a96a]/90 mt-0.5">Elo {diff.elo}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary CTA + Symmetric 3-Column Mode Actions */}
        <div className="flex flex-col gap-2.5 w-full max-w-md">
          <button
            type="button"
            data-start="true"
            onClick={onStartAI}
            className="w-full inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-base font-semibold shadow-[0_12px_28px_-6px_rgba(181,45,36,0.55)] transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer"
          >
            <Swords className="w-5 h-5" />
            <span>Bắt đầu chơi</span>
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onStartCoup}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#2a1b13]/90 hover:bg-[#3a251a] text-[#f5ece0] border border-[#d4a96a]/30 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <EyeOff className="w-4 h-4 text-[#d4a96a] shrink-0" />
              <span>Cờ Úp</span>
            </button>

            <button
              type="button"
              onClick={onOpenPuzzles}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#2a1b13]/90 hover:bg-[#3a251a] text-[#f5ece0] border border-[#d4a96a]/30 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Puzzle className="w-4 h-4 text-[#d4a96a] shrink-0" />
              <span>Cờ Thế</span>
            </button>

            <button
              type="button"
              onClick={onOpenOnline}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#2a1b13]/90 hover:bg-[#3a251a] text-[#f5ece0] border border-[#d4a96a]/30 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Users className="w-4 h-4 text-[#d4a96a] shrink-0" />
              <span>Chơi Online</span>
            </button>
          </div>
        </div>

        {/* Tertiary Quiet Links */}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-1.5 text-[#d5c3ac] hover:text-[#fff6e9] transition-colors cursor-pointer whitespace-nowrap"
          >
            <History className="w-4 h-4 text-[#d4a96a]" />
            <span>Lịch sử đấu</span>
          </button>
          <span className="text-[#d4a96a]/30" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="inline-flex items-center gap-1.5 text-[#d5c3ac] hover:text-[#fff6e9] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 text-[#d4a96a]" />
            <span>Bảng xếp hạng</span>
          </button>
          <span className="text-[#d4a96a]/30" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenStoreGuide}
            className="inline-flex items-center gap-1.5 text-[#d5c3ac] hover:text-[#fff6e9] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="w-4 h-4 text-[#d4a96a]" />
            <span>Xuất App</span>
          </button>
        </div>
      </div>

      {/* Bottom Safe Hint Line */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pb-safe pb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#b9a48d]/85">
        <span>Chạm quân để xem nước đi hợp lệ · Enter để bắt đầu · Hỗ trợ cài đặt Android &amp; iOS</span>
        <span className="font-mono-nums">Elo cá nhân: {playerElo}</span>
      </footer>
    </main>
  );
};
