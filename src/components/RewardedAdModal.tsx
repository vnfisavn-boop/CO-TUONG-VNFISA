import React, { useEffect, useState } from 'react';
import { CheckCircle2, Gift, Play, X } from 'lucide-react';

interface RewardedAdModalProps {
  open: boolean;
  onClose: () => void;
  onReward: (bonus: number) => void;
}

const AD_DURATION_SEC = 5;
const REWARD_AMOUNT = 2;

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({
  open,
  onClose,
  onReward,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(AD_DURATION_SEC);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(AD_DURATION_SEC);
    setCompleted(false);
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setCompleted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  if (!open) return null;

  const progressPct = Math.round(((AD_DURATION_SEC - secondsLeft) / AD_DURATION_SEC) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Xem quảng cáo nhận thêm lượt gợi ý"
      data-testid="rewarded-ad-modal"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#22150e] border border-[#d4a96a]/40 shadow-[0_28px_80px_rgba(0,0,0,0.85)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#d4a96a]/15 bg-[#1b100b]">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#f5ece0]">
            <Gift className="w-4 h-4 text-[#d4a96a]" />
            <span>Quảng cáo nhận thưởng (+{REWARD_AMOUNT} gợi ý)</span>
          </div>
          {completed ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="p-1 text-[#b9a48d] hover:text-[#f5ece0] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <span className="font-mono-nums text-xs text-[#d4a96a] font-semibold">
              Còn {secondsLeft}s
            </span>
          )}
        </div>

        <div className="p-5 space-y-4">
          {/* Simulated Rewarded Video Slot */}
          <div className="relative rounded-xl border border-[#d4a96a]/25 overflow-hidden bg-gradient-to-br from-[#3c1e16] via-[#27150f] to-[#1a0f0a] aspect-video flex flex-col items-center justify-center text-center p-5">
            {completed ? (
              <>
                <CheckCircle2 className="w-12 h-12 text-[#4ade80] mb-2" />
                <div className="font-display text-2xl font-bold text-[#fff5e6]">
                  Hoàn tất!
                </div>
                <p className="text-xs text-[#cbb8a1] mt-1">
                  Nhấn nút bên dưới để nhận ngay +{REWARD_AMOUNT} lượt gợi ý nước đi.
                </p>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-full bg-[#d4a96a]/20 border border-[#d4a96a]/50 flex items-center justify-center mb-3">
                  <Play className="w-6 h-6 text-[#d4a96a] ml-0.5" />
                </div>
                <div className="font-display text-xl font-bold text-[#fff5e6]">
                  Kỳ Đài Lạc Việt · Bản Mẫu QC
                </div>
                <p className="text-xs text-[#cbb8a1] mt-1.5 max-w-xs leading-relaxed">
                  Khe quảng cáo có thưởng (Rewarded Ad) sẵn sàng gắn mã AdMob / AdSense khi đóng gói lên Google Play &amp; App Store.
                </p>
              </>
            )}

            {/* Progress Bar */}
            <div className="absolute bottom-0 inset-x-0 h-1.5 bg-black/45">
              <div
                className="h-full bg-[#d4a96a] transition-all duration-700 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <p className="text-[11px] text-[#9e8973] leading-relaxed text-center">
            Chế độ thử nghiệm tích hợp sẵn: chờ hết {AD_DURATION_SEC} giây để mở khóa lượt gợi ý. Không thu phí người dùng.
          </p>

          <div className="flex items-center justify-end gap-2">
            {completed ? (
              <button
                type="button"
                onClick={() => {
                  onReward(REWARD_AMOUNT);
                  onClose();
                }}
                data-testid="claim-ad-reward-btn"
                className="w-full py-2.5 px-4 rounded-xl bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-sm font-bold transition-colors cursor-pointer"
              >
                Nhận +{REWARD_AMOUNT} lượt gợi ý
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="w-full py-2.5 px-4 rounded-xl bg-[#352117] text-[#a6927d] text-sm font-semibold cursor-not-allowed"
              >
                Vui lòng chờ {secondsLeft} giây...
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
