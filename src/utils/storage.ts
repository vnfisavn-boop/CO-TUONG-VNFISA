import type { AppSettings, LocalStats, MatchRecord } from '../types/xiangqi';

const SETTINGS_KEY = 'cotuong_settings_v1';
const MATCHES_KEY = 'cotuong_matches_v1';
const STATS_KEY = 'cotuong_local_stats_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  soundVolume: 0.85,
  pieceStyle: 'han',
  boardTheme: 'cedar',
  showCoords: true,
  showHints: true,
};

export const DEFAULT_LOCAL_STATS: LocalStats = {
  elo: 1200,
  wins: 0,
  losses: 0,
  draws: 0,
  streak: 0,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function loadLocalMatches(): MatchRecord[] {
  try {
    const raw = localStorage.getItem(MATCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalMatch(match: MatchRecord): MatchRecord[] {
  const existing = loadLocalMatches().filter((m) => m.matchId !== match.matchId);
  const next = [match, ...existing].slice(0, 100);
  try {
    localStorage.setItem(MATCHES_KEY, JSON.stringify(next));
  } catch {
    // ignore quota error
  }
  return next;
}

export function deleteLocalMatch(matchId: string): MatchRecord[] {
  const next = loadLocalMatches().filter((m) => m.matchId !== matchId);
  try {
    localStorage.setItem(MATCHES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadLocalStats(): LocalStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_LOCAL_STATS;
    return { ...DEFAULT_LOCAL_STATS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_LOCAL_STATS;
  }
}

export function saveLocalStats(stats: LocalStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

const HINTS_KEY = 'cotuong_hint_credits_v1';
const PUZZLES_KEY = 'cotuong_solved_puzzles_v1';
export const DEFAULT_HINT_CREDITS = 3;

export function loadHintCredits(): number {
  try {
    const raw = localStorage.getItem(HINTS_KEY);
    if (raw === null) return DEFAULT_HINT_CREDITS;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) return DEFAULT_HINT_CREDITS;
    return Math.min(99, Math.floor(parsed));
  } catch {
    return DEFAULT_HINT_CREDITS;
  }
}

export function saveHintCredits(credits: number): number {
  const safe = Math.max(0, Math.min(99, Math.floor(credits)));
  try {
    localStorage.setItem(HINTS_KEY, String(safe));
  } catch {
    // ignore
  }
  return safe;
}

export function loadSolvedPuzzles(): string[] {
  try {
    const raw = localStorage.getItem(PUZZLES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markPuzzleSolved(puzzleId: string): string[] {
  const existing = loadSolvedPuzzles();
  if (existing.includes(puzzleId)) return existing;
  const next = [...existing, puzzleId];
  try {
    localStorage.setItem(PUZZLES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

