import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import {
  buildMoveNotationList,
  reconstructPositionFromMoves,
  uciToMove,
} from '../game/rules';
import type { AppSettings, MatchRecord } from '../types/xiangqi';
import { soundEngine } from '../utils/sound';
import { XiangqiBoard } from './XiangqiBoard';

interface ReplayViewProps {
  match: MatchRecord;
  settings: AppSettings;
  onBack: () => void;
}

export const ReplayView: React.FC<ReplayViewProps> = ({ match, settings, onBack }) => {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const total = match.movesUci.length;

  const notations = useMemo(
    () => buildMoveNotationList(match.initialFen, match.movesUci),
    [match.initialFen, match.movesUci],
  );

  const position = useMemo(
    () => reconstructPositionFromMoves(match.initialFen, match.movesUci, step),
    [match.initialFen, match.movesUci, step],
  );

  const lastMove = useMemo(() => {
    if (step <= 0 || step > total) return null;
    return uciToMove(match.movesUci[step - 1]);
  }, [match.movesUci, step, total]);

  useEffect(() => {
    if (!playing) return;
    if (step >= total) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStep((s) => Math.min(total, s + 1));
      soundEngine.playMove();
    }, 950);
    return () => window.clearTimeout(timer);
  }, [playing, step, total]);

  const movePairs = useMemo(() => {
    const out: { num: number; redIdx: number; red: string; blackIdx?: number; black?: string }[] = [];
    for (let i = 0; i < notations.length; i += 2) {
      out.push({
        num: Math.floor(i / 2) + 1,
        redIdx: i + 1,
        red: notations[i],
        blackIdx: notations[i + 1] ? i + 2 : undefined,
        black: notations[i + 1],
      });
    }
    return out;
  }, [notations]);

  return (
    <main className="min-h-[100svh] bg-[#1a110c] text-[#f5ece0] pb-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-safe pt-5">
        <div className="flex items-center justify-between gap-4 mb-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#e6d5be] hover:text-[#fff7eb] bg-[#261811] hover:bg-[#382318] border border-[#d4a96a]/22 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </button>
          <span className="text-xs font-mono-nums text-[#d4a96a]">
            Nước {step} / {total}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          <section>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5e6]">
                {match.redName} <span className="text-[#b9a48d] text-lg">vs</span> {match.blackName}
              </h1>
              <span className="text-xs text-[#cbb8a1]">
                {match.winner === 'draw' ? 'Hòa cờ' : match.winner === 'red' ? 'Đỏ thắng' : match.winner === 'black' ? 'Đen thắng' : 'Chưa kết thúc'}
              </span>
            </div>

            <XiangqiBoard
              board={position.board}
              turn={position.turn}
              interactive={false}
              pieceStyle={settings.pieceStyle}
              boardTheme={settings.boardTheme}
              showCoords={settings.showCoords}
              selected={null}
              legalMoves={[]}
              lastMove={lastMove}
            />

            {/* Transport Controls */}
            <div className="mt-4 max-w-[560px] mx-auto bg-[#241610] border border-[#d4a96a]/22 rounded-2xl p-3">
              <input
                type="range"
                min={0}
                max={total}
                value={step}
                aria-label="Chọn nước đi để xem lại"
                onChange={(e) => {
                  setPlaying(false);
                  setStep(Number(e.target.value));
                }}
                className="w-full accent-[#b52d24] mb-3 cursor-pointer"
              />
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStep(0);
                  }}
                  disabled={step === 0}
                  aria-label="Về đầu ván"
                  className="p-2.5 rounded-xl bg-[#342117] hover:bg-[#432b1e] disabled:opacity-40 text-[#f5ece0] cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStep((s) => Math.max(0, s - 1));
                  }}
                  disabled={step === 0}
                  aria-label="Lùi 1 nước"
                  className="p-2.5 rounded-xl bg-[#342117] hover:bg-[#432b1e] disabled:opacity-40 text-[#f5ece0] cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (step >= total) setStep(0);
                    setPlaying((p) => !p);
                  }}
                  disabled={total === 0}
                  aria-label={playing ? 'Tạm dừng' : 'Tự động phát'}
                  className="px-5 py-2.5 rounded-xl bg-[#b52d24] hover:bg-[#c9372d] disabled:opacity-40 text-[#fff8f0] inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer"
                >
                  {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{playing ? 'Tạm dừng' : 'Tự động'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStep((s) => Math.min(total, s + 1));
                    soundEngine.playSelect();
                  }}
                  disabled={step >= total}
                  aria-label="Tiến 1 nước"
                  className="p-2.5 rounded-xl bg-[#342117] hover:bg-[#432b1e] disabled:opacity-40 text-[#f5ece0] cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStep(total);
                  }}
                  disabled={step >= total}
                  aria-label="Tới cuối ván"
                  className="p-2.5 rounded-xl bg-[#342117] hover:bg-[#432b1e] disabled:opacity-40 text-[#f5ece0] cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>

          <aside className="bg-[#241610] border border-[#d4a96a]/20 rounded-2xl p-4">
            <h2 className="font-display text-xl font-bold text-[#f5ece0] mb-3">Danh sách nước đi</h2>
            <div className="max-h-[420px] overflow-y-auto space-y-1 pr-1">
              {movePairs.length === 0 ? (
                <p className="text-xs text-[#9e8973] italic py-4">Ván đấu chưa có nước đi.</p>
              ) : (
                movePairs.map((pair) => (
                  <div key={pair.num} className="grid grid-cols-[28px_1fr_1fr] items-center gap-1 text-xs">
                    <span className="font-mono-nums text-[#9e8973]">{pair.num}.</span>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setStep(pair.redIdx);
                      }}
                      className={`text-left px-2 py-1.5 rounded-lg truncate cursor-pointer ${
                        step === pair.redIdx ? 'bg-[#b52d24] text-white font-semibold' : 'text-[#f5b6b0] hover:bg-[#342117]'
                      }`}
                    >
                      {pair.red}
                    </button>
                    {pair.black && pair.blackIdx ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPlaying(false);
                          setStep(pair.blackIdx!);
                        }}
                        className={`text-left px-2 py-1.5 rounded-lg truncate cursor-pointer ${
                          step === pair.blackIdx ? 'bg-[#b52d24] text-white font-semibold' : 'text-[#e6d5be] hover:bg-[#342117]'
                        }`}
                      >
                        {pair.black}
                      </button>
                    ) : (
                      <span />
                    )}
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
