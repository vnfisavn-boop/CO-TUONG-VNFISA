import React from 'react';
import { PlaySquare, Smartphone, Volume2, X } from 'lucide-react';
import type { AppSettings, BoardTheme, PieceStyle } from '../types/xiangqi';
import { soundEngine } from '../utils/sound';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  settings: AppSettings;
  hintCredits?: number;
  onWatchAd?: () => void;
  onOpenStoreGuide?: () => void;
  onChange: (next: AppSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  hintCredits,
  onWatchAd,
  onOpenStoreGuide,
  onChange,
  onClose,
}) => {
  const update = (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    onChange(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt trò chơi"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[88svh] overflow-y-auto rounded-2xl bg-[#261811] border border-[#d4a96a]/30 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#fff5e6]">Cài đặt &amp; Hướng dẫn</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="p-2 rounded-lg text-[#b9a48d] hover:text-[#f5ece0] hover:bg-[#382319] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Piece Face Style */}
        <div>
          <div className="text-xs font-medium text-[#b9a48d] mb-2">Kiểu chữ trên quân cờ</div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'han' as PieceStyle, label: 'Chữ Hán (帥 / 將)' },
              { id: 'vi' as PieceStyle, label: 'Tiếng Việt (Tướng / Xe)' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => update({ pieceStyle: opt.id })}
                className={`py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                  settings.pieceStyle === opt.id
                    ? 'bg-[#3b2216] border-[#d4a96a] text-[#fff6e9]'
                    : 'bg-[#1a110c] border-[#d4a96a]/18 text-[#cbb8a1]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Board Theme */}
        <div>
          <div className="text-xs font-medium text-[#b9a48d] mb-2">Chất liệu bàn cờ</div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'cedar' as BoardTheme, label: 'Gỗ Sồi' },
              { id: 'ebony' as BoardTheme, label: 'Gỗ Mun' },
              { id: 'jade' as BoardTheme, label: 'Ngọc Bích' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => update({ boardTheme: t.id })}
                className={`py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                  settings.boardTheme === t.id
                    ? 'bg-[#3b2216] border-[#d4a96a] text-[#fff6e9]'
                    : 'bg-[#1a110c] border-[#d4a96a]/18 text-[#cbb8a1]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Audio */}
        <div className="space-y-3 pt-2 border-t border-[#d4a96a]/15">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#f5ece0] flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-[#d4a96a]" />
              <span>Âm thanh sống động</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={() => {
                const nextEnabled = !settings.soundEnabled;
                update({ soundEnabled: nextEnabled });
                if (nextEnabled) soundEngine.playMove();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                settings.soundEnabled
                  ? 'bg-[#15803d] text-white'
                  : 'bg-[#3a261c] text-[#b9a48d]'
              }`}
            >
              {settings.soundEnabled ? 'Bật' : 'Tắt'}
            </button>
          </div>
          <div>
            <div className="flex justify-between text-xs text-[#b9a48d] mb-1">
              <span>Âm lượng</span>
              <span className="font-mono-nums">{Math.round(settings.soundVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.soundVolume * 100)}
              onChange={(e) => {
                const vol = Number(e.target.value) / 100;
                update({ soundVolume: vol, soundEnabled: vol > 0 });
                soundEngine.configure(vol > 0, vol);
              }}
              className="w-full accent-[#b52d24] cursor-pointer"
            />
          </div>
          <label className="flex items-center justify-between text-sm text-[#f5ece0] cursor-pointer">
            <span>Hiển thị tọa độ bàn cờ</span>
            <input
              type="checkbox"
              checked={settings.showCoords}
              onChange={(e) => update({ showCoords: e.target.checked })}
              className="w-4 h-4 accent-[#b52d24]"
            />
          </label>
        </div>

        {/* Hint Credits + Rewarded Ad */}
        {typeof hintCredits === 'number' && onWatchAd && (
          <div className="pt-2 border-t border-[#d4a96a]/15 flex items-center justify-between gap-3">
            <div className="text-sm text-[#f5ece0]">
              Lượt gợi ý: <strong className="font-mono-nums text-[#d4a96a]">{hintCredits}</strong>
            </div>
            <button
              type="button"
              onClick={onWatchAd}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#d4a96a] hover:bg-[#e5bc82] text-[#1a110c] text-xs font-bold cursor-pointer"
            >
              <PlaySquare className="w-3.5 h-3.5" />
              <span>Xem QC +2</span>
            </button>
          </div>
        )}

        {/* PWA Install + Store Guide */}
        <div className="pt-2 border-t border-[#d4a96a]/15 space-y-2.5">
          <PWAInstallButton variant="card" />
          {onOpenStoreGuide && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStoreGuide();
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#342117] hover:bg-[#462c1e] border border-[#d4a96a]/28 text-xs font-semibold text-[#f5ece0] cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-[#d4a96a]" />
              <span>Xuất App lên Google Play &amp; App Store</span>
            </button>
          )}
        </div>

        {/* Concise Rules */}
        <div className="pt-2 border-t border-[#d4a96a]/15 text-xs text-[#cbb8a1] space-y-1 leading-relaxed">
          <div className="font-semibold text-[#d4a96a] mb-1">Luật cờ nhanh</div>
          <p>· Quân Đỏ đi trước. Chiếu bí hoặc khiến đối thủ hết nước đi hợp lệ (cờ bí) sẽ chiến thắng.</p>
          <p>· Hai Tướng không được nhìn thấy nhau trực tiếp trên cùng một cột (luật Lộ mặt tướng).</p>
          <p>· Pháo ăn quân phải nhảy qua đúng một quân cản. Mã bị cản chân không đi được. Tượng không qua sông.</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-sm font-semibold cursor-pointer"
        >
          Xong
        </button>
      </div>
    </div>
  );
};
