export type Side = 'red' | 'black';

export type PieceType = 'K' | 'A' | 'E' | 'R' | 'H' | 'C' | 'P';

export interface Piece {
  side: Side;
  type: PieceType;
  /** Used in Cờ Úp: when true, piece is hidden face-down and moves as slotType */
  faceDown?: boolean;
  /** Original board position role used while faceDown is true */
  slotType?: PieceType;
}

export interface Coord {
  r: number; // 0 (top / black back rank) .. 9 (bottom / red back rank)
  c: number; // 0 (left) .. 8 (right)
}

export interface Move {
  from: Coord;
  to: Coord;
  captured?: Piece | null;
}

export type Difficulty = 'easy' | 'medium' | 'hard' | 'master';

export type PieceStyle = 'han' | 'vi';

export type BoardTheme = 'cedar' | 'ebony' | 'jade';

export type AppScreen =
  | 'title'
  | 'play_ai'
  | 'play_coup'
  | 'puzzles'
  | 'play_puzzle'
  | 'play_online'
  | 'online_lobby'
  | 'history'
  | 'replay'
  | 'leaderboard'
  | 'store_guide';

export interface AppSettings {
  soundEnabled: boolean;
  soundVolume: number; // 0..1
  pieceStyle: PieceStyle;
  boardTheme: BoardTheme;
  showCoords: boolean;
  showHints: boolean;
}

export interface MatchRecord {
  matchId: string;
  ownerId: string;
  mode: 'ai' | 'online';
  difficulty: Difficulty | 'none';
  redName: string;
  blackName: string;
  redUid: string;
  blackUid: string;
  winner: Side | 'draw' | 'ongoing';
  reason: string;
  moveCount: number;
  movesUci: string[];
  initialFen: string;
  finalFen: string;
  durationSec: number;
  eloChange: number;
  createdAtMs: number;
  source: 'local' | 'cloud';
}

export interface LeaderboardRecord {
  uid: string;
  displayName: string;
  photoURL: string;
  elo: number;
  wins: number;
  losses: number;
  draws: number;
  updatedAtMs: number;
}

export interface OnlineRoomRecord {
  roomId: string;
  hostUid: string;
  hostName: string;
  redUid: string;
  redName: string;
  redPhotoURL: string;
  redElo: number;
  blackUid: string;
  blackName: string;
  blackPhotoURL: string;
  blackElo: number;
  isRanked: boolean;
  status: 'waiting' | 'playing' | 'finished' | 'abandoned';
  isPublic: boolean;
  fen: string;
  turn: Side;
  lastMove: string;
  movesUci: string[];
  moveCount: number;
  winner: '' | Side | 'draw';
  reason: string;
  drawOfferBy: '' | Side;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface LocalStats {
  elo: number;
  wins: number;
  losses: number;
  draws: number;
  streak: number;
}

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  subtitle: string;
  elo: number;
  depth: number;
  randomness: number; // centipawns noise / blunder margin
  timeLimitMs: number;
  avatar: string;
}

export interface PuzzleDef {
  id: string;
  title: string;
  category: string;
  difficulty: 'Dễ' | 'Trung bình' | 'Khó';
  mateIn: number;
  fen: string;
  objective: string;
  hintText: string;
  firstBestMoveUci: string;
}

export const DIFFICULTY_LIST: DifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Dễ',
    subtitle: 'Tập sự',
    elo: 950,
    depth: 1,
    randomness: 140,
    timeLimitMs: 350,
    avatar: '/src/assets/images/ai_apprentice_portrait_1798001632160.jpg',
  },
  {
    id: 'medium',
    label: 'Trung bình',
    subtitle: 'Kỳ hữu',
    elo: 1200,
    depth: 2,
    randomness: 38,
    timeLimitMs: 650,
    avatar: '/src/assets/images/ai_apprentice_portrait_1798001632160.jpg',
  },
  {
    id: 'hard',
    label: 'Khó',
    subtitle: 'Cao thủ',
    elo: 1500,
    depth: 3,
    randomness: 10,
    timeLimitMs: 1100,
    avatar: '/src/assets/images/ai_grandmaster_portrait_1798001630710.jpg',
  },
  {
    id: 'master',
    label: 'Đại kiện tướng',
    subtitle: 'Đỉnh cao',
    elo: 1850,
    depth: 4,
    randomness: 0,
    timeLimitMs: 1800,
    avatar: '/src/assets/images/ai_grandmaster_portrait_1798001630710.jpg',
  },
];
