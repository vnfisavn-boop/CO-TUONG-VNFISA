export function calculateEloDelta(
  playerElo: number,
  opponentElo: number,
  result: 'win' | 'loss' | 'draw',
  kFactor = 32,
): number {
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  const actual = result === 'win' ? 1 : result === 'draw' ? 0.5 : 0;
  const delta = Math.round(kFactor * (actual - expected));
  // Clamp to match Firestore security rule bounds (±60)
  return Math.max(-55, Math.min(55, delta));
}

export interface RankTier {
  label: string;
  colorClass: string;
}

export function getRankTier(elo: number): RankTier {
  if (elo >= 1900) return { label: 'Đại kiện tướng', colorClass: 'text-[#f2c879]' };
  if (elo >= 1650) return { label: 'Kiện tướng', colorClass: 'text-[#e39b61]' };
  if (elo >= 1400) return { label: 'Cao thủ', colorClass: 'text-[#d4a96a]' };
  if (elo >= 1200) return { label: 'Kỳ hữu', colorClass: 'text-[#a3c4a8]' };
  return { label: 'Tập sự', colorClass: 'text-[#b9a48d]' };
}

export function getWinRate(wins: number, losses: number, draws: number): number {
  const total = wins + losses + draws;
  if (total === 0) return 0;
  return Math.round((wins / total) * 100);
}
