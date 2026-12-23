import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Smartphone,
  Terminal,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface StoreGuideViewProps {
  onBack: () => void;
}

const ANDROID_COMMANDS = `npm install @capacitor/core @capacitor/cli
npm install @capacitor/android
npm run build
npx cap add android && npx cap sync android
npx cap open android`;

const IOS_COMMANDS = `npm install @capacitor/core @capacitor/cli
npm install @capacitor/ios
npm run build
npx cap add ios && npx cap sync ios
npx cap open ios`;

const CAPACITOR_CONFIG_SAMPLE = `import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'vn.lacviet.cotuong',
  appName: 'Cờ Tướng Lạc Việt',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;`;

export const StoreGuideView: React.FC<StoreGuideViewProps> = ({ onBack }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const downloadFile = (filename: string, content: string, type = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadStoreMetadata = () => {
    const meta = {
      appId: 'vn.lacviet.cotuong',
      name: 'Cờ Tướng Lạc Việt',
      shortDescription: 'Cờ tướng, cờ úp, cờ thế, đánh với máy AI & xếp hạng Elo online.',
      category: 'Board Games / Strategy',
      version: '1.0.0',
      icons: {
        pwa192: '/pwa-192x192.png',
        pwa512: '/pwa-512x512.png',
        maskable512: '/pwa-maskable-512x512.png',
        appleTouch180: '/apple-touch-icon.png',
      },
      platforms: ['Android Google Play (AAB via Capacitor/TWA)', 'iOS App Store (IPA via Capacitor/Xcode)'],
      notes: 'Cần ký chứng chỉ keystore (Android) hoặc Apple Developer Provisioning Profile (iOS) trên máy cá nhân trước khi tải lên chợ ứng dụng.',
    };
    downloadFile('store-metadata.json', JSON.stringify(meta, null, 2), 'application/json;charset=utf-8');
  };

  return (
    <div
      className="min-h-[100svh] w-full flex flex-col"
      style={{
        backgroundImage: `linear-gradient(rgba(20,12,8,0.9), rgba(20,12,8,0.96)), url('/src/assets/images/table_rosewood_surface_1798001630196.jpg')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <header className="w-full max-w-5xl mx-auto px-4 pt-safe pt-4 pb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#e6d5be] hover:text-[#fff7eb] bg-[#261811]/90 hover:bg-[#3a251a] border border-[#d4a96a]/22 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Trang chủ</span>
        </button>
        <div className="text-xs text-[#d4a96a] font-mono-nums">
          ID gói: vn.lacviet.cotuong
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 pb-12 space-y-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#fff5e6]">
            Xuất App Lên Chợ Ứng Dụng
          </h1>
          <p className="text-sm text-[#cbb8a1] mt-1.5 max-w-3xl leading-relaxed">
            Dự án đã sẵn sàng cấu hình PWA, biểu tượng chuẩn và tệp <span className="font-mono-nums text-[#f5ece0]">capacitor.config.ts</span> để đóng gói lên Google Play &amp; Apple App Store. Việc ký chứng chỉ phát hành (Keystore / Xcode Signing) thực hiện trên máy cá nhân của bạn.
          </p>
        </div>

        {/* Quick Downloads + PWA */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#24160f]/92 border border-[#d4a96a]/25 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#fff5e6]">
                <Smartphone className="w-4 h-4 text-[#d4a96a]" />
                <span>Cài nhanh PWA</span>
              </div>
              <p className="text-xs text-[#b9a48d] mt-1.5">
                Cài trực tiếp lên màn hình chính điện thoại Android / iPhone không cần chờ duyệt chợ.
              </p>
            </div>
            <PWAInstallButton />
          </div>

          <div className="rounded-2xl bg-[#24160f]/92 border border-[#d4a96a]/25 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#fff5e6]">Tệp capacitor.config.ts</div>
              <p className="text-xs text-[#b9a48d] mt-1.5">
                Cấu hình sẵn webDir <span className="font-mono-nums">dist</span> và App ID <span className="font-mono-nums">vn.lacviet.cotuong</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadFile('capacitor.config.ts', CAPACITOR_CONFIG_SAMPLE)}
              className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#342117] hover:bg-[#462c1e] border border-[#d4a96a]/30 text-xs font-semibold text-[#f5ece0] cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#d4a96a]" />
              <span>Tải capacitor.config.ts</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#24160f]/92 border border-[#d4a96a]/25 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#fff5e6]">Hồ sơ Metadata chợ</div>
              <p className="text-xs text-[#b9a48d] mt-1.5">
                Tên app, mô tả ngắn, danh mục Board Games và đường dẫn biểu tượng chuẩn.
              </p>
            </div>
            <button
              type="button"
              onClick={downloadStoreMetadata}
              className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#342117] hover:bg-[#462c1e] border border-[#d4a96a]/30 text-xs font-semibold text-[#f5ece0] cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#d4a96a]" />
              <span>Tải store-metadata.json</span>
            </button>
          </div>
        </section>

        {/* Android & iOS Steps */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-[#22150e]/92 border border-[#d4a96a]/22 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold text-[#fff5e6]">
                Google Play (Android · AAB)
              </h2>
              <button
                type="button"
                onClick={() => copyText('android', ANDROID_COMMANDS)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#342117] hover:bg-[#462c1e] border border-[#d4a96a]/25 text-xs text-[#f5ece0] cursor-pointer"
              >
                {copiedId === 'android' ? <Check className="w-3.5 h-3.5 text-[#86efac]" /> : <Copy className="w-3.5 h-3.5 text-[#d4a96a]" />}
                <span>{copiedId === 'android' ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-[#140c08] border border-[#d4a96a]/15 text-xs font-mono-nums text-[#e6d5be] overflow-x-auto leading-relaxed">
              <Terminal className="w-3.5 h-3.5 inline mr-1.5 text-[#d4a96a]" />
              {ANDROID_COMMANDS}
            </pre>
            <ul className="space-y-2 text-xs text-[#cbb8a1]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                <span>Trong Android Studio: chọn <strong>Build &gt; Generate Signed Bundle / APK &gt; Android App Bundle (AAB)</strong>.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                <span>Thay khe quảng cáo mẫu trong <span className="font-mono-nums text-[#f5ece0]">RewardedAdModal</span> bằng <strong>AdMob Rewarded Unit ID</strong> trước khi phát hành.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                <span>Tải tệp AAB, biểu tượng 512×512 (<span className="font-mono-nums">pwa-512x512.png</span>) và ảnh chụp màn hình lên Google Play Console.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl bg-[#22150e]/92 border border-[#d4a96a]/22 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold text-[#fff5e6]">
                App Store (iOS · Xcode)
              </h2>
              <button
                type="button"
                onClick={() => copyText('ios', IOS_COMMANDS)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#342117] hover:bg-[#462c1e] border border-[#d4a96a]/25 text-xs text-[#f5ece0] cursor-pointer"
              >
                {copiedId === 'ios' ? <Check className="w-3.5 h-3.5 text-[#86efac]" /> : <Copy className="w-3.5 h-3.5 text-[#d4a96a]" />}
                <span>{copiedId === 'ios' ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-[#140c08] border border-[#d4a96a]/15 text-xs font-mono-nums text-[#e6d5be] overflow-x-auto leading-relaxed">
              <Terminal className="w-3.5 h-3.5 inline mr-1.5 text-[#d4a96a]" />
              {IOS_COMMANDS}
            </pre>
            <ul className="space-y-2 text-xs text-[#cbb8a1]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                <span>Trên macOS/Xcode: cấu hình Signing Team với tài khoản <strong>Apple Developer Program</strong>.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                <span>Khai báo biểu tượng 180×180 (<span className="font-mono-nums">apple-touch-icon.png</span>) và ảnh nền AppIcon 1024×1024.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                <span>Chọn <strong>Product &gt; Archive &gt; Distribute App</strong> để đẩy lên TestFlight và gửi duyệt App Store Connect.</span>
              </li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
};
