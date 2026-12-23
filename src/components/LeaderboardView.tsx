import React from 'react';
import type { User } from 'firebase/auth';
import { ArrowLeft, LogIn, Trophy } from 'lucide-react';
import type { LeaderboardRecord, LocalStats } from '../types/xiangqi';
import { getRankTier, getWinRate } from '../utils/elo';

interface LeaderboardViewProps {
  user: User | null;
  authBusy: boolean;
  entries: LeaderboardRecord[];
  localStats: LocalStats;
  loading: boolean;
  errorMsg: string | null;
  onSignIn: () => void;
  onBack: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  user,
  authBusy,
  entries,
  localStats,
  loading,
  errorMsg,
  onSignIn,
  onBack,
}) => {
  const userEntry = user ? entries.find((e) => e.uid === user.uid) : null;
  const displayElo = userEntry?.elo ?? localStats.elo;
  const tier = getRankTier(displayElo);

  return (
    <main className="min-h-[100svh] bg-[#1a110c] text-[#f5ece0] pb-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-safe pt-5">
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#e6d5be] hover:text-[#fff7eb] bg-[#261811] hover:bg-[#382318] border border-[#d4a96a]/22 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Trang chủ</span>
          </button>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#fff5e6]">
          Bảng xếp hạng kỳ thủ
        </h1>
        <p className="text-sm text-[#cbb8a1] mt-1 mb-6">
          Thứ hạng tính theo điểm Elo cập nhật sau mỗi ván đấu máy và đấu Online.
        </p>

        {/* Personal Summary Strip */}
        <section className="rounded-2xl bg-[#261811] border border-[#d4a96a]/25 p-5 mb-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-[#b9a48d]">Danh hiệu</div>
            <div className={`text-base font-semibold mt-0.5 ${tier.colorClass}`}>{tier.label}</div>
          </div>
          <div>
            <div className="text-xs text-[#b9a48d]">Điểm Elo</div>
            <div className="text-xl font-mono-nums font-semibold text-[#f5ece0] mt-0.5">{displayElo}</div>
          </div>
          <div>
            <div className="text-xs text-[#b9a48d]">Thắng / Hòa / Thua</div>
            <div className="text-base font-mono-nums text-[#f5ece0] mt-0.5">
              {userEntry
                ? `${userEntry.wins} / ${userEntry.draws} / ${userEntry.losses}`
                : `${localStats.wins} / ${localStats.draws} / ${localStats.losses}`}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#b9a48d]">Tỷ lệ thắng</div>
            <div className="text-xl font-mono-nums font-semibold text-[#d4a96a] mt-0.5">
              {userEntry
                ? `${getWinRate(userEntry.wins, userEntry.losses, userEntry.draws)}%`
                : `${getWinRate(localStats.wins, localStats.losses, localStats.draws)}%`}
            </div>
          </div>
        </section>

        {!user ? (
          <div className="rounded-2xl bg-[#241610] border border-[#d4a96a]/20 p-8 text-center">
            <Trophy className="w-10 h-10 text-[#d4a96a] mx-auto mb-3" />
            <h2 className="font-display text-2xl font-bold text-[#fff5e6] mb-2">
              Đăng nhập để xem bảng xếp hạng toàn cầu
            </h2>
            <p className="text-sm text-[#cbb8a1] max-w-md mx-auto mb-5">
              Hiện tại điểm Elo của bạn đang lưu cục bộ trên thiết bị. Đăng nhập Google để đồng bộ và so tài cùng cộng đồng.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{authBusy ? 'Đang đăng nhập...' : 'Đăng nhập với Google'}</span>
            </button>
          </div>
        ) : loading ? (
          <div className="py-12 text-center text-sm text-[#b9a48d]">Đang tải bảng xếp hạng...</div>
        ) : errorMsg ? (
          <div className="rounded-xl bg-[#4a1c19] border border-[#b52d24]/50 p-4 text-sm text-[#fecaca]">
            {errorMsg}
          </div>
        ) : entries.length === 0 ? (
          <div className="rounded-2xl bg-[#241610] border border-[#d4a96a]/20 p-10 text-center text-sm text-[#cbb8a1]">
            Chưa có kỳ thủ nào trên bảng xếp hạng. Hãy là người đầu tiên hoàn thành một ván đấu.
          </div>
        ) : (
          <div className="rounded-2xl bg-[#241610] border border-[#d4a96a]/20 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#d4a96a]/18 text-xs text-[#b9a48d]">
                    <th className="py-3 px-4 font-medium w-14">Hạng</th>
                    <th className="py-3 px-4 font-medium">Kỳ thủ</th>
                    <th className="py-3 px-4 font-medium text-right">Elo</th>
                    <th className="py-3 px-4 font-medium text-right hidden sm:table-cell">T / H / B</th>
                    <th className="py-3 px-4 font-medium text-right">Tỷ lệ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d4a96a]/12 text-sm">
                  {entries.map((entry, idx) => {
                    const rank = idx + 1;
                    const entryTier = getRankTier(entry.elo);
                    const isSelf = entry.uid === user.uid;
                    return (
                      <tr key={entry.uid} className={isSelf ? 'bg-[#362015]' : 'hover:bg-[#2b1b13]'}>
                        <td className={`py-3 px-4 font-mono-nums font-semibold ${rank <= 3 ? 'text-[#f2c879]' : 'text-[#b9a48d]'}`}>
                          #{rank}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {entry.photoURL ? (
                              <img
                                src={entry.photoURL}
                                alt={entry.displayName}
                                className="w-7 h-7 rounded-full object-cover shrink-0"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <span className="w-7 h-7 rounded-full bg-[#3d2518] text-[#d4a96a] text-xs font-bold flex items-center justify-center shrink-0">
                                {entry.displayName.slice(0, 1).toUpperCase()}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="font-medium text-[#f5ece0] truncate">
                                {entry.displayName} {isSelf ? '(Bạn)' : ''}
                              </div>
                              <div className={`text-[11px] ${entryTier.colorClass}`}>{entryTier.label}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-nums font-semibold text-[#f5ece0]">
                          {entry.elo}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-nums text-[#cbb8a1] hidden sm:table-cell">
                          {entry.wins}/{entry.draws}/{entry.losses}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-nums text-[#d4a96a]">
                          {getWinRate(entry.wins, entry.losses, entry.draws)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
