import React from 'react';
import { ArrowLeft, CheckCircle2, Play, Sparkles } from 'lucide-react';
import { XIANGQI_PUZZLES } from '../game/puzzles';
import type { PuzzleDef } from '../types/xiangqi';

interface PuzzlesViewProps {
  solvedIds: string[];
  onSelectPuzzle: (puzzle: PuzzleDef) => void;
  onBack: () => void;
}

export const PuzzlesView: React.FC<PuzzlesViewProps> = ({
  solvedIds,
  onSelectPuzzle,
  onBack,
}) => {
  const solvedCount = XIANGQI_PUZZLES.filter((p) => solvedIds.includes(p.id)).length;

  return (
    <div
      className="min-h-[100svh] w-full flex flex-col"
      style={{
        backgroundImage: `linear-gradient(rgba(20,12,8,0.88), rgba(20,12,8,0.94)), url('/src/assets/images/table_rosewood_surface_1798001630196.jpg')`,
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

        <div className="text-right">
          <div className="text-xs text-[#cbb8a1]">Tiến độ giải thế</div>
          <div className="text-sm font-mono-nums font-bold text-[#d4a96a]">
            {solvedCount} / {XIANGQI_PUZZLES.length} thế cờ
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 pb-10">
        <div className="mb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#fff5e6]">
            Cờ Thế Tuyển Chọn
          </h1>
          <p className="text-sm text-[#cbb8a1] mt-1">
            Luyện sát pháp cổ điển từ chiếu bí 1 nước đến chiếu bí bắt buộc 2 nước. Dùng gợi ý bất cứ lúc nào nếu bí nước.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {XIANGQI_PUZZLES.map((puzzle, idx) => {
            const solved = solvedIds.includes(puzzle.id);
            const diffColor =
              puzzle.difficulty === 'Dễ'
                ? 'text-[#86efac]'
                : puzzle.difficulty === 'Trung bình'
                  ? 'text-[#fde68a]'
                  : 'text-[#fca5a5]';
            return (
              <div
                key={puzzle.id}
                className={`rounded-2xl p-4 border flex flex-col justify-between gap-4 transition-colors ${
                  solved
                    ? 'bg-[#1a241b]/90 border-[#4ade80]/35'
                    : 'bg-[#24160f]/92 border-[#d4a96a]/22 hover:border-[#d4a96a]/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-2">
                    <span className="font-mono-nums text-[#b9a48d]">Thế #{idx + 1}</span>
                    {solved ? (
                      <span className="inline-flex items-center gap-1 text-[#86efac] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Đã giải
                      </span>
                    ) : (
                      <span className={`font-semibold ${diffColor}`}>{puzzle.difficulty}</span>
                    )}
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#fff5e6]">
                    {puzzle.title}
                  </h2>
                  <p className="text-xs text-[#d4a96a] mt-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{puzzle.objective}</span>
                  </p>
                  <p className="text-xs text-[#b9a48d] mt-1">{puzzle.category}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPuzzle(puzzle)}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    solved
                      ? 'bg-[#2b3b2c] hover:bg-[#344836] text-[#dcfce7]'
                      : 'bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0]'
                  }`}
                >
                  <Play className="w-4 h-4" />
                  <span>{solved ? 'Giải lại' : 'Bắt đầu giải'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
