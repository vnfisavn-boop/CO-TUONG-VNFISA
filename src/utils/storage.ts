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
