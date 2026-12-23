import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../utils/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled && variant === 'compact') {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={handleClick}
          disabled={isInstalled}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#342117] hover:bg-[#3f281c] border border-[#d4a96a]/25 text-left transition-colors cursor-pointer disabled:opacity-60"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Smartphone className="w-5 h-5 text-[#d4a96a] shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#f5ece0] truncate">
                {isInstalled ? 'Đã cài đặt ứng dụng' : 'Cài đặt trên Android & iOS'}
              </div>
              <div className="text-xs text-[#b9a48d] truncate">
                {isInstalled
                  ? 'Bạn đang dùng phiên bản ứng dụng màn hình chính'
                  : isIOS
                    ? 'Thêm vào màn hình chính từ Safari'
                    : 'Chơi toàn màn hình & hỗ trợ ngoại tuyến'}
              </div>
            </div>
          </div>
          {!isInstalled && (
            <span className="text-xs font-semibold text-[#d4a96a] shrink-0 whitespace-nowrap">
              {isInstallable ? 'Cài ngay' : 'Hướng dẫn'}
            </span>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#e6d5be] hover:text-[#fff7eb] bg-[#2a1b13]/85 hover:bg-[#3a251a] border border-[#d4a96a]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Cài đặt ứng dụng trên điện thoại"
        >
          <Download className="w-3.5 h-3.5 text-[#d4a96a]" />
          <span>Cài App</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn cài đặt ứng dụng"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#261811] border border-[#d4a96a]/30 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f5ece0]">
                  Cài đặt Cờ Tướng Lạc Việt
                </h2>
                <p className="text-xs text-[#b9a48d] mt-1">
                  Trải nghiệm mượt mà như ứng dụng gốc trên Android và iPhone / iPad.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Đóng hướng dẫn cài đặt"
                className="p-2 rounded-lg text-[#b9a48d] hover:text-[#f5ece0] hover:bg-[#382319] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-[#e6d5be]">
              <div className="pb-4 border-b border-[#d4a96a]/15">
                <div className="font-semibold text-[#d4a96a] mb-1.5 flex items-center gap-2">
                  <Share className="w-4 h-4" />
                  <span>Trên iPhone / iPad (Safari)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-xs text-[#cbb8a1] leading-relaxed">
                  <li>Mở ứng dụng bằng trình duyệt Safari.</li>
                  <li>Chạm vào biểu tượng Chia sẻ (Share) ở thanh dưới cùng.</li>
                  <li>Chọn &ldquo;Thêm vào màn hình chính&rdquo; (Add to Home Screen) rồi nhấn &ldquo;Thêm&rdquo;.</li>
                </ol>
              </div>

              <div>
                <div className="font-semibold text-[#d4a96a] mb-1.5 flex items-center gap-2">
                  <Smartphone className="w-4 h-4" />
                  <span>Trên Android (Chrome / Edge)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-xs text-[#cbb8a1] leading-relaxed">
                  <li>Chạm biểu tượng menu 3 chấm ở góc phải trình duyệt.</li>
                  <li>Chọn &ldquo;Cài đặt ứng dụng&rdquo; hoặc &ldquo;Thêm vào màn hình chính&rdquo;.</li>
                  <li>Xác nhận để mở toàn màn hình và chơi ngoại tuyến với máy mọi lúc.</li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full py-2.5 rounded-lg bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-sm font-semibold transition-colors cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-4 z-40 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#784314] text-[#fef3c7] border border-[#f59e0b]/40 text-xs font-medium shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Chế độ ngoại tuyến — Đấu với máy vẫn hoạt động bình thường</span>
    </div>
  );
};
