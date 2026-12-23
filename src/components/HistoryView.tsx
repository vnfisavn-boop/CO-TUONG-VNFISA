import React, { useMemo, useState } from 'react';
import { ArrowLeft, Cloud, HardDrive, Play, Trash2 } from 'lucide-react';
import { DIFFICULTY_LIST } from '../types/xiangqi';
import type { MatchRecord } from '../types/xiangqi';

interface HistoryViewProps {
  matches: MatchRecord[];
  loading: boolean;
  onReplay: (match: MatchRecord) => void;
  onDelete: (match: MatchRecord) => void;
  onBack: () => void;
}

function formatDate(ms: number): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

function winnerLabel(m: MatchRecord): { text: string; cls: string } {
  if (m.winner === 'draw') return { text: 'Hòa', cls: 'text-[#d4a96a]' };
  if (m.winner === 'ongoing') return { text: 'Đang lưu', cls: 'text-[#a3c4a8]' };
  if (m.winner === 'red') return { text: 'Đỏ thắng', cls: 'text-[#fca5a5]' };
  return { text: 'Đen thắng', cls: 'text-[#cbd5e1]' };
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  matches,
  loading,
  onReplay,
  onDelete,
  onBack,
}) => {
  const [filter, setFilter] = useState<'all' | 'ai' | 'online'>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return matches;
    return matches.filter((m) => m.mode === filter);
  }, [matches, filter]);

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
          <span className="text-xs font-mono-nums text-[#b9a48d]">{filtered.length} ván đấu</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#fff5e6]">
              Lịch sử đấu
            </h1>
            <p className="text-sm text-[#cbb8a1] mt-1">
              Mở lại biên bản và xem diễn biến từng nước đi của các ván đã lưu.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#261811] border border-[#d4a96a]/20" role="tablist">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'ai', label: 'Đấu máy' },
              { id: 'online', label: 'Online' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id as 'all' | 'ai' | 'online')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#b52d24] text-[#fff8f0]'
                    : 'text-[#cbb8a1] hover:text-[#f5ece0]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-[#b9a48d]">Đang tải lịch sử ván đấu...</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#241610] border border-[#d4a96a]/18 py-14 px-6 text-center">
            <p className="font-display text-2xl text-[#f5ece0] mb-2">Chưa có ván đấu nào được lưu</p>
            <p className="text-sm text-[#b9a48d] max-w-sm mx-auto">
              Hãy hoàn thành một ván cờ hoặc nhấn &ldquo;Lưu ván&rdquo; trong lúc chơi để xem lại tại đây.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#d4a96a]/15 rounded-2xl bg-[#241610] border border-[#d4a96a]/20 overflow-hidden">
            {filtered.map((m) => {
              const w = winnerLabel(m);
              const diffCfg = DIFFICULTY_LIST.find((d) => d.id === m.difficulty);
              return (
                <div
                  key={m.matchId}
                  className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#2d1c14] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#f5ece0]">
                      <span className="truncate">{m.redName}</span>
                      <span className="text-xs text-[#b9a48d]">vs</span>
                      <span className="truncate">{m.blackName}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#b9a48d] mt-1">
                      <span className={`font-semibold ${w.cls}`}>{w.text}</span>
                      <span aria-hidden="true">·</span>
                      <span>{m.mode === 'online' ? 'Online' : `Máy (${diffCfg?.label || m.difficulty})`}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-nums">{m.moveCount} nước</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(m.createdAtMs)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        {m.source === 'cloud' ? (
                          <>
                            <Cloud className="w-3 h-3 text-[#d4a96a]" />
                            <span>Đám mây</span>
                          </>
                        ) : (
                          <>
                            <HardDrive className="w-3 h-3" />
                            <span>Thiết bị</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onReplay(m)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Xem lại</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(m)}
                      aria-label={`Xóa ván ${m.redName} gặp ${m.blackName}`}
                      className="p-2 rounded-lg text-[#b9a48d] hover:text-[#fca5a5] hover:bg-[#3e1f1c] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};
