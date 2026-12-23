import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { GameOverModal } from './components/GameOverModal';
import { GameView } from './components/GameView';
import { HistoryView } from './components/HistoryView';
import { LeaderboardView } from './components/LeaderboardView';
import { OnlineLobbyView } from './components/OnlineLobbyView';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PuzzlesView } from './components/PuzzlesView';
import { ReplayView } from './components/ReplayView';
import { RewardedAdModal } from './components/RewardedAdModal';
import { SettingsModal } from './components/SettingsModal';
import { StoreGuideView } from './components/StoreGuideView';
import { TitleScreen } from './components/TitleScreen';
import { chooseBestMove } from './game/ai';
import {
  applyCoupMove,
  chooseCoupAIMove,
  createInitialCoupPosition,
  evaluateCoupStatus,
  generateCoupLegalMovesFrom,
  isCoupKingInCheck,
} from './game/coup';
import { XIANGQI_PUZZLES } from './game/puzzles';
import {
  INITIAL_FEN,
  PIECE_VI,
  applyMove,
  evaluateGameStatus,
  formatMoveVietnamese,
  generateLegalMovesFrom,
  isInCheck,
  moveToUci,
  oppositeSide,
  parseFen,
  toFen,
  uciToMove,
} from './game/rules';
import type { Position } from './game/rules';
import { DIFFICULTY_LIST } from './types/xiangqi';
import type {
  AppScreen,
  AppSettings,
  Coord,
  Difficulty,
  LeaderboardRecord,
  LocalStats,
  MatchRecord,
  Move,
  OnlineRoomRecord,
  PuzzleDef,
  Side,
} from './types/xiangqi';
import { calculateEloDelta } from './utils/elo';
import {
  abandonWaitingRoom,
  acceptOnlineDraw,
  auth,
  deleteCloudMatch,
  ensureUserAndLeaderboardDocs,
  fetchLeaderboardTop,
  fetchUserCloudMatches,
  getUserLeaderboardEntry,
  joinOnlineRoom,
  offerOrClearDraw,
  recordGameResultToLeaderboard,
  resignOnlineRoom,
  saveMatchToCloud,
  signInWithGoogle,
  signOutUser,
  submitOnlineMove,
  subscribeRoom,
  syncUserPreferences,
} from './utils/firebase';
import { soundEngine } from './utils/sound';
import {
  deleteLocalMatch,
  loadHintCredits,
  loadLocalMatches,
  loadLocalStats,
  loadSettings,
  loadSolvedPuzzles,
  markPuzzleSolved,
  saveHintCredits,
  saveLocalMatch,
  saveLocalStats,
  saveSettings,
} from './utils/storage';

interface GameOutcome {
  winner: Side | 'draw';
  reason: string;
  eloChange: number;
  match: MatchRecord;
}

function makeMatchId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('title');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [showSettings, setShowSettings] = useState(false);

  // Auth & User Profile
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Stats & History & Leaderboard
  const [localStats, setLocalStats] = useState<LocalStats>(() => loadLocalStats());
  const [cloudUserEntry, setCloudUserEntry] = useState<LeaderboardRecord | null>(null);
  const [localMatches, setLocalMatches] = useState<MatchRecord[]>(() => loadLocalMatches());
  const [cloudMatches, setCloudMatches] = useState<MatchRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRecord[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);

  // AI Game State
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [position, setPosition] = useState<Position>(() => parseFen(INITIAL_FEN));
  const [movesUci, setMovesUci] = useState<string[]>([]);
  const [moveNotations, setMoveNotations] = useState<string[]>([]);
  const [posHistory, setPosHistory] = useState<Position[]>([]);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [selected, setSelected] = useState<Coord | null>(null);
  const [hintMove, setHintMove] = useState<Move | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const [currentMatchId, setCurrentMatchId] = useState<string>(() => makeMatchId('ai'));

  // Hint Quota & Rewarded Ad
  const [hintCredits, setHintCredits] = useState<number>(() => loadHintCredits());
  const [showAdModal, setShowAdModal] = useState(false);

  // Puzzle State
  const [solvedPuzzles, setSolvedPuzzles] = useState<string[]>(() => loadSolvedPuzzles());
  const [activePuzzle, setActivePuzzle] = useState<PuzzleDef | null>(null);
  const [puzzleHintText, setPuzzleHintText] = useState<string | null>(null);
  const [puzzleSolved, setPuzzleSolved] = useState(false);

  // Online Room State
  const [activeRoom, setActiveRoom] = useState<OnlineRoomRecord | null>(null);
  const onlineMoveCountRef = useRef<number>(0);
  const onlineRecordedRef = useRef<string | null>(null);

  // Replay State
  const [replayMatch, setReplayMatch] = useState<MatchRecord | null>(null);
  const [replayBackScreen, setReplayBackScreen] = useState<AppScreen>('history');

  const aiTimerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const pendingRoomCodeRef = useRef<string | null>(null);

  const activeDiffCfg = useMemo(
    () => DIFFICULTY_LIST.find((d) => d.id === difficulty) || DIFFICULTY_LIST[1],
    [difficulty],
  );

  const currentElo = cloudUserEntry?.elo ?? localStats.elo;

  // Sync audio engine preferences
  useEffect(() => {
    soundEngine.configure(settings.soundEnabled, settings.soundVolume);
    saveSettings(settings);
  }, [settings]);

  // Mirror screen state to body dataset for accessibility/testing
  useEffect(() => {
    if (outcome) {
      document.body.dataset.state = 'gameover';
    } else if (
      screen === 'play_ai' ||
      screen === 'play_online' ||
      screen === 'play_coup' ||
      screen === 'play_puzzle'
    ) {
      document.body.dataset.state = 'playing';
    } else if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else {
      document.body.dataset.state = screen;
    }
  }, [screen, outcome]);

  // Firebase Auth subscription
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await ensureUserAndLeaderboardDocs(nextUser);
          const entry = await getUserLeaderboardEntry(nextUser.uid);
          setCloudUserEntry(entry);
        } catch (err) {
          console.warn('Could not sync user profile on login:', err);
        }
      } else {
        setCloudUserEntry(null);
        setCloudMatches([]);
      }
    });
    return unsub;
  }, []);

  // Load query parameters (?autostart=1 or ?room=CODE)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startAIGame(difficulty, false);
    }
    const roomParam = params.get('room');
    if (roomParam) {
      pendingRoomCodeRef.current = roomParam.toUpperCase();
      setScreen('online_lobby');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-join pending room link once signed in
  useEffect(() => {
    if (!authReady || !user || !pendingRoomCodeRef.current) return;
    const code = pendingRoomCodeRef.current;
    pendingRoomCodeRef.current = null;
    void (async () => {
      try {
        const room = await joinOnlineRoom(code, user, currentElo);
        setActiveRoom(room);
        onlineMoveCountRef.current = room.moveCount;
        onlineRecordedRef.current = null;
        setOutcome(null);
        setSelected(null);
        setHintMove(null);
        setElapsedSec(0);
        startTimeRef.current = Date.now();
        setFlipped(room.blackUid === user.uid);
        setScreen('play_online');
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Không thể vào phòng từ liên kết.');
      }
    })();
  }, [authReady, user, currentElo]);

  // Enter on Title starts AI game
  useEffect(() => {
    if (screen !== 'title' || showSettings || showAdModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') {
        startAIGame(difficulty);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, showSettings, showAdModal, difficulty]);

  // Match timer
  useEffect(() => {
    const isPlaying =
      screen === 'play_ai' ||
      screen === 'play_online' ||
      screen === 'play_coup' ||
      screen === 'play_puzzle';
    if (!isPlaying || outcome || puzzleSolved) return;
    if (screen === 'play_online' && activeRoom?.status !== 'playing') return;
    const interval = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [screen, outcome, puzzleSolved, activeRoom?.status]);

  // Cleanup AI timer on unmount
  useEffect(() => {
    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => {
      setSavedToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const finalizeMatchRecord = useCallback(
    async (params: {
      matchId: string;
      mode: 'ai' | 'online';
      difficulty: Difficulty | 'none';
      redName: string;
      blackName: string;
      redUid: string;
      blackUid: string;
      playerSide: Side;
      opponentElo: number;
      winner: Side | 'draw';
      reason: string;
      movesList: string[];
      finalFen: string;
      durationSec: number;
    }): Promise<GameOutcome> => {
      const resultForPlayer: 'win' | 'loss' | 'draw' =
        params.winner === 'draw' ? 'draw' : params.winner === params.playerSide ? 'win' : 'loss';
      const eloChange = calculateEloDelta(currentElo, params.opponentElo, resultForPlayer);

      // Play outcome sound
      if (resultForPlayer === 'win') soundEngine.playVictory();
      else if (resultForPlayer === 'loss') soundEngine.playDefeat();
      else soundEngine.playDraw();

      // Update local stats
      const nextLocal: LocalStats = {
        elo: Math.max(100, localStats.elo + eloChange),
        wins: localStats.wins + (resultForPlayer === 'win' ? 1 : 0),
        losses: localStats.losses + (resultForPlayer === 'loss' ? 1 : 0),
        draws: localStats.draws + (resultForPlayer === 'draw' ? 1 : 0),
        streak: resultForPlayer === 'win' ? localStats.streak + 1 : 0,
      };
      setLocalStats(nextLocal);
      saveLocalStats(nextLocal);

      const matchRecord: MatchRecord = {
        matchId: params.matchId,
        ownerId: user?.uid || 'local',
        mode: params.mode,
        difficulty: params.difficulty,
        redName: params.redName,
        blackName: params.blackName,
        redUid: params.redUid,
        blackUid: params.blackUid,
        winner: params.winner,
        reason: params.reason,
        moveCount: params.movesList.length,
        movesUci: params.movesList,
        initialFen: INITIAL_FEN,
        finalFen: params.finalFen,
        durationSec: Math.max(1, params.durationSec),
        eloChange,
        createdAtMs: Date.now(),
        source: user ? 'cloud' : 'local',
      };

      const nextLocalMatches = saveLocalMatch({ ...matchRecord, source: 'local' });
      setLocalMatches(nextLocalMatches);

      if (user) {
        try {
          await saveMatchToCloud(matchRecord, user);
          const updatedEntry = await recordGameResultToLeaderboard(user, resultForPlayer, eloChange);
          setCloudUserEntry(updatedEntry);
        } catch (err) {
          console.warn('Cloud sync failed, match kept locally:', err);
        }
      }

      return {
        winner: params.winner,
        reason: params.reason,
        eloChange,
        match: matchRecord,
      };
    },
    [currentElo, localStats, user],
  );

  // Start a fresh AI match
  const startAIGame = useCallback(
    (diff: Difficulty = difficulty, playSound = true) => {
      if (aiTimerRef.current) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
      if (playSound) soundEngine.playClick();
      setDifficulty(diff);
      setPosition(parseFen(INITIAL_FEN));
      setMovesUci([]);
      setMoveNotations([]);
      setPosHistory([]);
      setLastMove(null);
      setSelected(null);
      setHintMove(null);
      setPuzzleHintText(null);
      setPuzzleSolved(false);
      setAiThinking(false);
      setFlipped(false);
      setElapsedSec(0);
      setOutcome(null);
      setSavedToast(null);
      setCurrentMatchId(makeMatchId('ai'));
      startTimeRef.current = Date.now();
      setScreen('play_ai');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [difficulty],
  );

  // Start a fresh Cờ Úp (face-down Xiangqi) match
  const startCoupGame = useCallback(() => {
    if (aiTimerRef.current) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    soundEngine.playClick();
    setPosition(createInitialCoupPosition());
    setMovesUci([]);
    setMoveNotations([]);
    setPosHistory([]);
    setLastMove(null);
    setSelected(null);
    setHintMove(null);
    setPuzzleHintText(null);
    setPuzzleSolved(false);
    setAiThinking(false);
    setFlipped(false);
    setElapsedSec(0);
    setOutcome(null);
    setSavedToast(null);
    setCurrentMatchId(makeMatchId('coup'));
    startTimeRef.current = Date.now();
    setScreen('play_coup');
  }, []);

  // Start a Cờ Thế endgame puzzle
  const startPuzzle = useCallback((puzzle: PuzzleDef) => {
    if (aiTimerRef.current) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    soundEngine.playClick();
    setActivePuzzle(puzzle);
    setPosition(parseFen(puzzle.fen));
    setMovesUci([]);
    setMoveNotations([]);
    setPosHistory([]);
    setLastMove(null);
    setSelected(null);
    setHintMove(null);
    setPuzzleHintText(null);
    setPuzzleSolved(false);
    setAiThinking(false);
    setFlipped(false);
    setElapsedSec(0);
    setOutcome(null);
    setSavedToast(null);
    startTimeRef.current = Date.now();
    setScreen('play_puzzle');
  }, []);

  // Trigger AI response move when it's Black's turn
  useEffect(() => {
    if (screen !== 'play_ai' || outcome) return;
    if (position.turn !== 'black') return;

    setAiThinking(true);
    const delay = difficulty === 'easy' ? 420 : difficulty === 'medium' ? 520 : 620;
    aiTimerRef.current = window.setTimeout(() => {
      const mv = chooseBestMove(position.board, 'black', difficulty);
      if (!mv) {
        setAiThinking(false);
        const status = evaluateGameStatus(position);
        const winSide: Side | 'draw' = status.state === 'draw' ? 'draw' : 'red';
        void finalizeMatchRecord({
          matchId: currentMatchId,
          mode: 'ai',
          difficulty,
          redName: user?.displayName || 'Bạn',
          blackName: `Máy (${activeDiffCfg.label})`,
          redUid: user?.uid || 'local',
          blackUid: 'ai',
          playerSide: 'red',
          opponentElo: activeDiffCfg.elo,
          winner: winSide,
          reason: status.state === 'draw' ? 'insufficient' : status.state,
          movesList: movesUci,
          finalFen: toFen(position),
          durationSec: Math.floor((Date.now() - startTimeRef.current) / 1000),
        }).then((res) => setOutcome(res));
        return;
      }

      const notation = formatMoveVietnamese(position.board, mv);
      const uci = moveToUci(mv);
      const nextPos = applyMove(position, mv);
      const nextMoves = [...movesUci, uci];
      const nextNotations = [...moveNotations, notation];
      const status = evaluateGameStatus(nextPos);

      if (mv.captured) soundEngine.playCapture();
      else soundEngine.playMove();

      setPosHistory((prev) => [...prev, position]);
      setPosition(nextPos);
      setMovesUci(nextMoves);
      setMoveNotations(nextNotations);
      setLastMove(mv);
      setSelected(null);
      setHintMove(null);
      setAiThinking(false);

      if (status.state === 'playing') {
        if (status.inCheck) soundEngine.playCheck();
      } else {
        void finalizeMatchRecord({
          matchId: currentMatchId,
          mode: 'ai',
          difficulty,
          redName: user?.displayName || 'Bạn',
          blackName: `Máy (${activeDiffCfg.label})`,
          redUid: user?.uid || 'local',
          blackUid: 'ai',
          playerSide: 'red',
          opponentElo: activeDiffCfg.elo,
          winner: status.state === 'draw' ? 'draw' : status.winner,
          reason: status.state === 'draw' ? status.reason : status.state,
          movesList: nextMoves,
          finalFen: toFen(nextPos),
          durationSec: Math.floor((Date.now() - startTimeRef.current) / 1000),
        }).then((res) => setOutcome(res));
      }
    }, delay);

    return () => {
      if (aiTimerRef.current) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [
    screen,
    position,
    outcome,
    difficulty,
    movesUci,
    moveNotations,
    activeDiffCfg,
    user,
    currentMatchId,
    finalizeMatchRecord,
  ]);

  // Trigger Cờ Úp AI response (never peeks at hidden piece types)
  useEffect(() => {
    if (screen !== 'play_coup' || outcome) return;
    if (position.turn !== 'black') return;

    setAiThinking(true);
    aiTimerRef.current = window.setTimeout(() => {
      const mv = chooseCoupAIMove(position.board, 'black');
      if (!mv) {
        setAiThinking(false);
        const status = evaluateCoupStatus(position);
        const winSide: Side = status.state === 'playing' ? 'red' : status.winner;
        soundEngine.playVictory();
        setOutcome({
          winner: winSide,
          reason: status.state === 'playing' ? 'stalemate' : status.state,
          eloChange: 0,
          match: {
            matchId: currentMatchId,
            ownerId: user?.uid || 'local',
            mode: 'ai',
            difficulty: 'none',
            redName: user?.displayName || 'Bạn',
            blackName: 'Máy Cờ Úp',
            redUid: user?.uid || 'local',
            blackUid: 'ai',
            winner: winSide,
            reason: status.state === 'playing' ? 'stalemate' : status.state,
            moveCount: movesUci.length,
            movesUci,
            initialFen: INITIAL_FEN,
            finalFen: INITIAL_FEN,
            durationSec: Math.max(1, Math.floor((Date.now() - startTimeRef.current) / 1000)),
            eloChange: 0,
            createdAtMs: Date.now(),
            source: 'local',
          },
        });
        return;
      }

      const movingBefore = position.board[mv.from.r][mv.from.c];
      const uci = moveToUci(mv);
      const { position: nextPos, revealedPiece } = applyCoupMove(position, mv);
      const notation = revealedPiece
        ? `Lật ${PIECE_VI.black[revealedPiece.type]} (${uci})`
        : `${movingBefore ? PIECE_VI.black[movingBefore.type] : 'Quân'} (${uci})`;
      const status = evaluateCoupStatus(nextPos);

      if (mv.captured) soundEngine.playCapture();
      else soundEngine.playMove();
      if (revealedPiece) {
        showToast(`Đối thủ vừa lật: ${PIECE_VI.black[revealedPiece.type]}`);
      }

      setPosHistory((prev) => [...prev, position]);
      setPosition(nextPos);
      setMovesUci((prev) => [...prev, uci]);
      setMoveNotations((prev) => [...prev, notation]);
      setLastMove(mv);
      setSelected(null);
      setAiThinking(false);

      if (status.state === 'playing') {
        if (status.inCheck) soundEngine.playCheck();
      } else {
        if (status.winner === 'red') soundEngine.playVictory();
        else soundEngine.playDefeat();
        setOutcome({
          winner: status.winner,
          reason: status.state,
          eloChange: 0,
          match: {
            matchId: currentMatchId,
            ownerId: user?.uid || 'local',
            mode: 'ai',
            difficulty: 'none',
            redName: user?.displayName || 'Bạn',
            blackName: 'Máy Cờ Úp',
            redUid: user?.uid || 'local',
            blackUid: 'ai',
            winner: status.winner,
            reason: status.state,
            moveCount: movesUci.length + 1,
            movesUci: [...movesUci, uci],
            initialFen: INITIAL_FEN,
            finalFen: INITIAL_FEN,
            durationSec: Math.max(1, Math.floor((Date.now() - startTimeRef.current) / 1000)),
            eloChange: 0,
            createdAtMs: Date.now(),
            source: 'local',
          },
        });
      }
    }, 520);

    return () => {
      if (aiTimerRef.current) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [screen, position, outcome, movesUci, currentMatchId, user, showToast]);

  // Trigger opponent defense move in multi-move Cờ Thế puzzles
  useEffect(() => {
    if (screen !== 'play_puzzle' || puzzleSolved || outcome) return;
    if (position.turn !== 'black') return;

    setAiThinking(true);
    aiTimerRef.current = window.setTimeout(() => {
      const mv = chooseBestMove(position.board, 'black', 'hard');
      if (!mv) {
        setAiThinking(false);
        return;
      }
      const notation = formatMoveVietnamese(position.board, mv);
      const uci = moveToUci(mv);
      const nextPos = applyMove(position, mv);
      if (mv.captured) soundEngine.playCapture();
      else soundEngine.playMove();
      setPosHistory((prev) => [...prev, position]);
      setPosition(nextPos);
      setMovesUci((prev) => [...prev, uci]);
      setMoveNotations((prev) => [...prev, notation]);
      setLastMove(mv);
      setSelected(null);
      setHintMove(null);
      setAiThinking(false);
    }, 450);

    return () => {
      if (aiTimerRef.current) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [screen, position, puzzleSolved, outcome]);

  // Subscribe to active online room
  useEffect(() => {
    if (screen !== 'play_online' || !activeRoom?.roomId || !user) return;
    const roomId = activeRoom.roomId;

    const unsub = subscribeRoom(roomId, (room) => {
      if (!room) return;
      // Play sound when opponent makes a move
      if (room.moveCount > onlineMoveCountRef.current) {
        const lastUci = room.lastMove;
        if (lastUci) {
          const prevFen = activeRoom.fen;
          try {
            const parsedPrev = parseFen(prevFen);
            const mv = uciToMove(lastUci, parsedPrev.board);
            if (mv?.captured) soundEngine.playCapture();
            else soundEngine.playMove();
            const parsedNext = parseFen(room.fen);
            if (isInCheck(parsedNext.board, parsedNext.turn)) {
              soundEngine.playCheck();
            }
          } catch {
            soundEngine.playMove();
          }
        }
        onlineMoveCountRef.current = room.moveCount;
      }
      setActiveRoom(room);

      if (room.status === 'finished' && onlineRecordedRef.current !== room.roomId) {
        onlineRecordedRef.current = room.roomId;
        const mySide: Side = room.redUid === user.uid ? 'red' : 'black';
        const opponentElo = mySide === 'red' ? (room.blackElo || 1200) : (room.redElo || 1200);
        const winnerVal: Side | 'draw' = room.winner === 'red' || room.winner === 'black' ? room.winner : 'draw';
        void finalizeMatchRecord({
          matchId: `online_${room.roomId}`,
          mode: 'online',
          difficulty: 'none',
          redName: room.redName,
          blackName: room.blackName || 'Bạn bè',
          redUid: room.redUid,
          blackUid: room.blackUid || 'guest',
          playerSide: mySide,
          opponentElo,
          winner: winnerVal,
          reason: room.reason || 'checkmate',
          movesList: room.movesUci,
          finalFen: room.fen,
          durationSec: Math.max(1, Math.floor((Date.now() - startTimeRef.current) / 1000)),
        }).then((res) => setOutcome(res));
      }
    });

    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, activeRoom?.roomId, user]);

  // Derived online position & notations
  const onlinePosition = useMemo<Position>(() => {
    if (!activeRoom) return parseFen(INITIAL_FEN);
    try {
      return parseFen(activeRoom.fen);
    } catch {
      return parseFen(INITIAL_FEN);
    }
  }, [activeRoom]);

  const onlineNotations = useMemo(() => {
    if (!activeRoom) return [];
    let p = parseFen(INITIAL_FEN);
    const list: string[] = [];
    for (const uci of activeRoom.movesUci) {
      const mv = uciToMove(uci, p.board);
      if (!mv) break;
      list.push(formatMoveVietnamese(p.board, mv));
      p = applyMove(p, mv);
    }
    return list;
  }, [activeRoom]);

  const onlineLastMove = useMemo<Move | null>(() => {
    if (!activeRoom?.lastMove) return null;
    return uciToMove(activeRoom.lastMove);
  }, [activeRoom]);

  const displayPos = screen === 'play_online' ? onlinePosition : position;
  const playerSide: Side =
    screen === 'play_online' && activeRoom && user
      ? activeRoom.redUid === user.uid
        ? 'red'
        : 'black'
      : 'red';

  const legalMovesForSelected = useMemo(() => {
    if (!selected || outcome || puzzleSolved) return [];
    if (displayPos.turn !== playerSide) return [];
    if (screen === 'play_coup') {
      return generateCoupLegalMovesFrom(displayPos.board, displayPos.turn, selected.r, selected.c);
    }
    return generateLegalMovesFrom(displayPos.board, displayPos.turn, selected.r, selected.c);
  }, [selected, displayPos, playerSide, outcome, puzzleSolved, screen]);

  const handleCellClick = async (coord: Coord) => {
    if (outcome || puzzleSolved) return;
    if ((screen === 'play_ai' || screen === 'play_coup' || screen === 'play_puzzle') && aiThinking) return;
    if (screen === 'play_online' && (!activeRoom || activeRoom.status !== 'playing')) return;
    if (displayPos.turn !== playerSide) return;

    const clickedPiece = displayPos.board[coord.r][coord.c];

    if (selected) {
      const legalMv = legalMovesForSelected.find((m) => m.to.r === coord.r && m.to.c === coord.c);
      if (legalMv) {
        if (screen === 'play_coup') {
          const movingBefore = position.board[legalMv.from.r][legalMv.from.c];
          const uci = moveToUci(legalMv);
          const { position: nextPos, revealedPiece } = applyCoupMove(position, legalMv);
          const notation = revealedPiece
            ? `Lật ${PIECE_VI.red[revealedPiece.type]} (${uci})`
            : `${movingBefore ? PIECE_VI.red[movingBefore.type] : 'Quân'} (${uci})`;
          const status = evaluateCoupStatus(nextPos);
          if (legalMv.captured) soundEngine.playCapture();
          else soundEngine.playMove();
          if (revealedPiece) {
            showToast(`Bạn vừa lật: ${PIECE_VI.red[revealedPiece.type]}`);
          }
          if (status.state === 'playing' && status.inCheck) soundEngine.playCheck();

          setPosHistory((prev) => [...prev, position]);
          setPosition(nextPos);
          setMovesUci((prev) => [...prev, uci]);
          setMoveNotations((prev) => [...prev, notation]);
          setLastMove(legalMv);
          setSelected(null);

          if (status.state !== 'playing') {
            if (status.winner === 'red') soundEngine.playVictory();
            else soundEngine.playDefeat();
            setOutcome({
              winner: status.winner,
              reason: status.state,
              eloChange: 0,
              match: {
                matchId: currentMatchId,
                ownerId: user?.uid || 'local',
                mode: 'ai',
                difficulty: 'none',
                redName: user?.displayName || 'Bạn',
                blackName: 'Máy Cờ Úp',
                redUid: user?.uid || 'local',
                blackUid: 'ai',
                winner: status.winner,
                reason: status.state,
                moveCount: movesUci.length + 1,
                movesUci: [...movesUci, uci],
                initialFen: INITIAL_FEN,
                finalFen: INITIAL_FEN,
                durationSec: Math.max(1, Math.floor((Date.now() - startTimeRef.current) / 1000)),
                eloChange: 0,
                createdAtMs: Date.now(),
                source: 'local',
              },
            });
          }
          return;
        }

        const nextPos = applyMove(displayPos, legalMv);
        const uci = moveToUci(legalMv);
        const notation = formatMoveVietnamese(displayPos.board, legalMv);
        const status = evaluateGameStatus(nextPos);

        if (screen === 'play_puzzle' && activePuzzle) {
          if (legalMv.captured) soundEngine.playCapture();
          else soundEngine.playMove();
          setPosHistory((prev) => [...prev, position]);
          setPosition(nextPos);
          setMovesUci((prev) => [...prev, uci]);
          setMoveNotations((prev) => [...prev, notation]);
          setLastMove(legalMv);
          setSelected(null);
          setHintMove(null);

          if (status.state === 'checkmate' && status.winner === 'red') {
            soundEngine.playVictory();
            setPuzzleSolved(true);
            setPuzzleHintText(null);
            const updatedSolved = markPuzzleSolved(activePuzzle.id);
            setSolvedPuzzles(updatedSolved);
            showToast(`Chúc mừng! Đã giải thế "${activePuzzle.title}".`);
          } else if (status.state === 'playing' && status.inCheck) {
            soundEngine.playCheck();
          }
          return;
        }

        if (screen === 'play_ai') {
          if (legalMv.captured) soundEngine.playCapture();
          else soundEngine.playMove();
          if (status.state === 'playing' && status.inCheck) soundEngine.playCheck();

          const nextMoves = [...movesUci, uci];
          const nextNotations = [...moveNotations, notation];
          setPosHistory((prev) => [...prev, position]);
          setPosition(nextPos);
          setMovesUci(nextMoves);
          setMoveNotations(nextNotations);
          setLastMove(legalMv);
          setSelected(null);
          setHintMove(null);

          if (status.state !== 'playing') {
            const res = await finalizeMatchRecord({
              matchId: currentMatchId,
              mode: 'ai',
              difficulty,
              redName: user?.displayName || 'Bạn',
              blackName: `Máy (${activeDiffCfg.label})`,
              redUid: user?.uid || 'local',
              blackUid: 'ai',
              playerSide: 'red',
              opponentElo: activeDiffCfg.elo,
              winner: status.state === 'draw' ? 'draw' : status.winner,
              reason: status.state === 'draw' ? status.reason : status.state,
              movesList: nextMoves,
              finalFen: toFen(nextPos),
              durationSec: Math.floor((Date.now() - startTimeRef.current) / 1000),
            });
            setOutcome(res);
          }
        } else if (screen === 'play_online' && activeRoom) {
          setSelected(null);
          setHintMove(null);
          const nextMoves = [...activeRoom.movesUci, uci];
          onlineMoveCountRef.current = nextMoves.length;
          if (legalMv.captured) soundEngine.playCapture();
          else soundEngine.playMove();
          if (status.state === 'playing' && status.inCheck) soundEngine.playCheck();

          const finish =
            status.state === 'playing'
              ? undefined
              : {
                  winner: status.state === 'draw' ? ('draw' as const) : status.winner,
                  reason: status.state === 'draw' ? status.reason : status.state,
                };
          await submitOnlineMove(activeRoom.roomId, toFen(nextPos), nextPos.turn, uci, nextMoves, finish);
        }
        return;
      }
    }

    // Select own piece
    if (clickedPiece && clickedPiece.side === playerSide) {
      if (selected && selected.r === coord.r && selected.c === coord.c) {
        setSelected(null);
      } else {
        setSelected(coord);
        soundEngine.playSelect();
      }
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if ((screen !== 'play_ai' && screen !== 'play_puzzle') || aiThinking || posHistory.length === 0 || outcome || puzzleSolved) return;
    soundEngine.playClick();
    const steps = posHistory.length >= 2 && position.turn === 'red' ? 2 : 1;
    const targetIndex = Math.max(0, posHistory.length - steps);
    const prevPos = posHistory[targetIndex];
    setPosition(prevPos);
    setPosHistory((h) => h.slice(0, targetIndex));
    setMovesUci((m) => m.slice(0, targetIndex));
    setMoveNotations((n) => n.slice(0, targetIndex));
    setSelected(null);
    setHintMove(null);
    const lastUci = movesUci[targetIndex - 1];
    setLastMove(lastUci ? uciToMove(lastUci) : null);
  };

  const handleHint = () => {
    if ((screen !== 'play_ai' && screen !== 'play_puzzle') || aiThinking || position.turn !== 'red' || outcome || puzzleSolved) return;
    // Open rewarded ad modal if player is out of hint credits
    if (hintCredits <= 0) {
      setShowAdModal(true);
      return;
    }
    soundEngine.playClick();
    const nextCredits = saveHintCredits(hintCredits - 1);
    setHintCredits(nextCredits);

    if (screen === 'play_puzzle' && activePuzzle) {
      const targetMv = movesUci.length === 0 ? uciToMove(activePuzzle.firstBestMoveUci, position.board) : null;
      const suggested = targetMv || chooseBestMove(position.board, 'red', 'hard');
      if (suggested) {
        setHintMove(suggested);
        setSelected(suggested.from);
      }
      setPuzzleHintText(activePuzzle.hintText);
      showToast(`Đã dùng 1 gợi ý (còn ${nextCredits} lượt).`);
      return;
    }

    const suggested = chooseBestMove(position.board, 'red', 'hard');
    if (suggested) {
      setHintMove(suggested);
      setSelected(suggested.from);
      showToast(`Đã dùng 1 gợi ý (còn ${nextCredits} lượt).`);
    }
  };

  const handleClaimAdReward = (bonus: number) => {
    const nextCredits = saveHintCredits(hintCredits + bonus);
    setHintCredits(nextCredits);
    soundEngine.playVictory();
    showToast(`Đã nhận +${bonus} lượt gợi ý! Hiện có ${nextCredits} lượt.`);
  };

  const handleSaveManual = async () => {
    const activeMoves = screen === 'play_online' && activeRoom ? activeRoom.movesUci : movesUci;
    if (activeMoves.length === 0) return;
    soundEngine.playClick();
    const matchId = screen === 'play_online' && activeRoom ? `online_${activeRoom.roomId}` : currentMatchId;
    const record: MatchRecord = {
      matchId,
      ownerId: user?.uid || 'local',
      mode: screen === 'play_online' ? 'online' : 'ai',
      difficulty: screen === 'play_online' ? 'none' : difficulty,
      redName: screen === 'play_online' && activeRoom ? activeRoom.redName : user?.displayName || 'Bạn',
      blackName:
        screen === 'play_online' && activeRoom ? activeRoom.blackName || 'Bạn bè' : `Máy (${activeDiffCfg.label})`,
      redUid: screen === 'play_online' && activeRoom ? activeRoom.redUid : user?.uid || 'local',
      blackUid: screen === 'play_online' && activeRoom ? activeRoom.blackUid || 'guest' : 'ai',
      winner: 'ongoing',
      reason: 'saved',
      moveCount: activeMoves.length,
      movesUci: activeMoves,
      initialFen: INITIAL_FEN,
      finalFen: toFen(displayPos),
      durationSec: Math.max(1, elapsedSec),
      eloChange: 0,
      createdAtMs: Date.now(),
      source: user ? 'cloud' : 'local',
    };
    const updatedLocal = saveLocalMatch({ ...record, source: 'local' });
    setLocalMatches(updatedLocal);
    if (user) {
      try {
        await saveMatchToCloud(record, user);
        showToast('Đã lưu ván đấu lên đám mây và thiết bị.');
      } catch {
        showToast('Đã lưu ván đấu vào thiết bị.');
      }
    } else {
      showToast('Đã lưu ván đấu vào thiết bị.');
    }
  };

  const handleResign = async () => {
    if (outcome) return;
    if (screen === 'play_ai') {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
      setAiThinking(false);
      const res = await finalizeMatchRecord({
        matchId: currentMatchId,
        mode: 'ai',
        difficulty,
        redName: user?.displayName || 'Bạn',
        blackName: `Máy (${activeDiffCfg.label})`,
        redUid: user?.uid || 'local',
        blackUid: 'ai',
        playerSide: 'red',
        opponentElo: activeDiffCfg.elo,
        winner: 'black',
        reason: 'resign',
        movesList: movesUci,
        finalFen: toFen(position),
        durationSec: Math.max(1, Math.floor((Date.now() - startTimeRef.current) / 1000)),
      });
      setOutcome(res);
    } else if (screen === 'play_coup') {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
      setAiThinking(false);
      soundEngine.playDefeat();
      setOutcome({
        winner: 'black',
        reason: 'resign',
        eloChange: 0,
        match: {
          matchId: currentMatchId,
          ownerId: user?.uid || 'local',
          mode: 'ai',
          difficulty: 'none',
          redName: user?.displayName || 'Bạn',
          blackName: 'Máy Cờ Úp',
          redUid: user?.uid || 'local',
          blackUid: 'ai',
          winner: 'black',
          reason: 'resign',
          moveCount: movesUci.length,
          movesUci,
          initialFen: INITIAL_FEN,
          finalFen: INITIAL_FEN,
          durationSec: Math.max(1, Math.floor((Date.now() - startTimeRef.current) / 1000)),
          eloChange: 0,
          createdAtMs: Date.now(),
          source: 'local',
        },
      });
    } else if (screen === 'play_online' && activeRoom && user) {
      const winnerSide: Side = oppositeSide(playerSide);
      await resignOnlineRoom(activeRoom.roomId, winnerSide);
    }
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const signedInUser = await signInWithGoogle();
      setUser(signedInUser);
      const entry = await getUserLeaderboardEntry(signedInUser.uid);
      setCloudUserEntry(entry);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Đăng nhập không thành công.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setUser(null);
    setCloudUserEntry(null);
    if (screen === 'play_online') {
      setActiveRoom(null);
      setScreen('title');
    }
  };

  const openHistory = async () => {
    soundEngine.playClick();
    setLocalMatches(loadLocalMatches());
    setScreen('history');
    if (user) {
      setHistoryLoading(true);
      try {
        const list = await fetchUserCloudMatches(user.uid);
        setCloudMatches(list);
      } catch (err) {
        console.warn('Could not load cloud matches:', err);
      } finally {
        setHistoryLoading(false);
      }
    }
  };

  const openLeaderboard = async () => {
    soundEngine.playClick();
    setScreen('leaderboard');
    if (user) {
      setLeaderboardLoading(true);
      setLeaderboardError(null);
      try {
        const list = await fetchLeaderboardTop(50);
        setLeaderboard(list);
      } catch (err) {
        setLeaderboardError('Không thể tải bảng xếp hạng lúc này.');
        console.warn(err);
      } finally {
        setLeaderboardLoading(false);
      }
    }
  };

  const mergedMatches = useMemo(() => {
    const map = new Map<string, MatchRecord>();
    for (const m of cloudMatches) map.set(m.matchId, m);
    for (const m of localMatches) {
      if (!map.has(m.matchId)) map.set(m.matchId, m);
    }
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [cloudMatches, localMatches]);

  const handleDeleteMatch = async (match: MatchRecord) => {
    const updatedLocal = deleteLocalMatch(match.matchId);
    setLocalMatches(updatedLocal);
    setCloudMatches((prev) => prev.filter((m) => m.matchId !== match.matchId));
    if (user && match.source === 'cloud') {
      try {
        await deleteCloudMatch(match.matchId);
      } catch (err) {
        console.warn('Failed to delete cloud match:', err);
      }
    }
  };

  const handleSettingsChange = (next: AppSettings) => {
    setSettings(next);
    if (user) {
      void syncUserPreferences(user.uid, next.pieceStyle, next.boardTheme).catch(() => {});
    }
  };

  const handleBackFromOnline = async () => {
    if (activeRoom && activeRoom.status === 'waiting' && user && activeRoom.hostUid === user.uid) {
      try {
        await abandonWaitingRoom(activeRoom.roomId);
      } catch {
        // ignore cleanup error
      }
    }
    setActiveRoom(null);
    setOutcome(null);
    setScreen('title');
  };

  // Player badge descriptors for GameView
  const aiTopPlayer = {
    name: `Máy · ${activeDiffCfg.label}`,
    subtitle: activeDiffCfg.subtitle,
    avatar: activeDiffCfg.avatar,
    side: 'black' as Side,
    elo: activeDiffCfg.elo,
  };
  const aiBottomPlayer = {
    name: user?.displayName || 'Bạn',
    subtitle: 'Người chơi',
    avatar: user?.photoURL || undefined,
    side: 'red' as Side,
    elo: currentElo,
  };

  const onlineRedPlayer = {
    name: activeRoom?.redName || 'Kỳ thủ Đỏ',
    subtitle: 'Chủ phòng',
    avatar: activeRoom?.redPhotoURL || undefined,
    side: 'red' as Side,
    elo: activeRoom?.redElo || undefined,
  };
  const onlineBlackPlayer = {
    name: activeRoom?.blackName || 'Đang chờ đối thủ...',
    subtitle: activeRoom?.blackUid ? 'Khách mời' : 'Chưa có người vào',
    avatar: activeRoom?.blackPhotoURL || undefined,
    side: 'black' as Side,
    elo: activeRoom?.blackElo ? activeRoom.blackElo : undefined,
  };

  const onlineTopPlayer = flipped ? onlineRedPlayer : onlineBlackPlayer;
  const onlineBottomPlayer = flipped ? onlineBlackPlayer : onlineRedPlayer;

  const coupTopPlayer = {
    name: 'Máy Cờ Úp',
    subtitle: 'Chơi công bằng (không nhìn bài)',
    side: 'black' as Side,
  };
  const puzzleTopPlayer = {
    name: 'Thế Cờ Cổ',
    subtitle: activePuzzle ? activePuzzle.difficulty : 'Cờ Thế',
    side: 'black' as Side,
  };

  const nextPuzzle = useMemo(() => {
    if (!activePuzzle) return null;
    const idx = XIANGQI_PUZZLES.findIndex((p) => p.id === activePuzzle.id);
    if (idx === -1) return XIANGQI_PUZZLES[0] || null;
    return XIANGQI_PUZZLES[(idx + 1) % XIANGQI_PUZZLES.length] || null;
  }, [activePuzzle]);

  return (
    <>
      {authError && (
        <div
          role="alert"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#4a1c19] border border-[#b52d24]/70 text-xs text-[#fecaca] shadow-xl flex items-center gap-3"
        >
          <span>{authError}</span>
          <button
            type="button"
            onClick={() => setAuthError(null)}
            className="text-[#fff5e6] font-semibold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {screen === 'title' && (
        <TitleScreen
          selectedDifficulty={difficulty}
          onSelectDifficulty={(d) => {
            soundEngine.playClick();
            setDifficulty(d);
          }}
          onStartAI={() => startAIGame(difficulty)}
          onStartCoup={startCoupGame}
          onOpenPuzzles={() => {
            soundEngine.playClick();
            setScreen('puzzles');
          }}
          onOpenOnline={() => {
            soundEngine.playClick();
            setScreen('online_lobby');
          }}
          onOpenHistory={() => void openHistory()}
          onOpenLeaderboard={() => void openLeaderboard()}
          onOpenStoreGuide={() => {
            soundEngine.playClick();
            setScreen('store_guide');
          }}
          onOpenSettings={() => setShowSettings(true)}
          user={user}
          playerElo={currentElo}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          authBusy={authBusy}
        />
      )}

      {screen === 'play_ai' && (
        <GameView
          mode="ai"
          position={position}
          playerSide="red"
          topPlayer={flipped ? aiBottomPlayer : aiTopPlayer}
          bottomPlayer={flipped ? aiTopPlayer : aiBottomPlayer}
          selected={selected}
          legalMoves={legalMovesForSelected}
          lastMove={lastMove}
          hintMove={hintMove}
          moveNotations={moveNotations}
          settings={settings}
          elapsedSec={elapsedSec}
          aiThinking={aiThinking}
          canUndo={posHistory.length > 0 && !aiThinking && !outcome}
          canHint={!aiThinking && position.turn === 'red' && !outcome}
          hintCredits={hintCredits}
          onWatchAd={() => setShowAdModal(true)}
          flipped={flipped}
          savedToast={savedToast}
          onCellClick={(c) => void handleCellClick(c)}
          onUndo={handleUndo}
          onHint={handleHint}
          onFlip={() => {
            soundEngine.playClick();
            setFlipped((f) => !f);
          }}
          onToggleSound={() =>
            handleSettingsChange({ ...settings, soundEnabled: !settings.soundEnabled })
          }
          onOpenSettings={() => setShowSettings(true)}
          onResign={() => void handleResign()}
          onNewGame={() => startAIGame(difficulty)}
          onSaveMatch={() => void handleSaveManual()}
          onBackHome={() => {
            if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
            setOutcome(null);
            setScreen('title');
          }}
        />
      )}

      {screen === 'play_coup' && (
        <GameView
          mode="coup"
          position={position}
          playerSide="red"
          topPlayer={flipped ? aiBottomPlayer : coupTopPlayer}
          bottomPlayer={flipped ? coupTopPlayer : aiBottomPlayer}
          selected={selected}
          legalMoves={legalMovesForSelected}
          lastMove={lastMove}
          hintMove={null}
          moveNotations={moveNotations}
          settings={settings}
          elapsedSec={elapsedSec}
          aiThinking={aiThinking}
          canUndo={false}
          canHint={false}
          isCheckFn={isCoupKingInCheck}
          flipped={flipped}
          savedToast={savedToast}
          onCellClick={(c) => void handleCellClick(c)}
          onUndo={() => {}}
          onHint={() => {}}
          onFlip={() => {
            soundEngine.playClick();
            setFlipped((f) => !f);
          }}
          onToggleSound={() =>
            handleSettingsChange({ ...settings, soundEnabled: !settings.soundEnabled })
          }
          onOpenSettings={() => setShowSettings(true)}
          onResign={() => void handleResign()}
          onNewGame={startCoupGame}
          onSaveMatch={() => {}}
          onBackHome={() => {
            if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
            setOutcome(null);
            setScreen('title');
          }}
        />
      )}

      {screen === 'puzzles' && (
        <PuzzlesView
          solvedIds={solvedPuzzles}
          onSelectPuzzle={startPuzzle}
          onBack={() => setScreen('title')}
        />
      )}

      {screen === 'play_puzzle' && activePuzzle && (
        <GameView
          mode="puzzle"
          position={position}
          playerSide="red"
          topPlayer={flipped ? aiBottomPlayer : puzzleTopPlayer}
          bottomPlayer={flipped ? puzzleTopPlayer : aiBottomPlayer}
          selected={selected}
          legalMoves={legalMovesForSelected}
          lastMove={lastMove}
          hintMove={hintMove}
          moveNotations={moveNotations}
          settings={settings}
          elapsedSec={elapsedSec}
          aiThinking={aiThinking}
          canUndo={posHistory.length > 0 && !aiThinking && !puzzleSolved}
          canHint={!aiThinking && position.turn === 'red' && !puzzleSolved}
          hintCredits={hintCredits}
          onWatchAd={() => setShowAdModal(true)}
          puzzleTitle={activePuzzle.title}
          puzzleObjective={activePuzzle.objective}
          puzzleHintText={puzzleHintText}
          puzzleSolved={puzzleSolved}
          onNextPuzzle={nextPuzzle ? () => startPuzzle(nextPuzzle) : undefined}
          flipped={flipped}
          savedToast={savedToast}
          onCellClick={(c) => void handleCellClick(c)}
          onUndo={handleUndo}
          onHint={handleHint}
          onFlip={() => {
            soundEngine.playClick();
            setFlipped((f) => !f);
          }}
          onToggleSound={() =>
            handleSettingsChange({ ...settings, soundEnabled: !settings.soundEnabled })
          }
          onOpenSettings={() => setShowSettings(true)}
          onResign={() => {}}
          onNewGame={() => startPuzzle(activePuzzle)}
          onSaveMatch={() => {}}
          onBackHome={() => {
            if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
            setScreen('puzzles');
          }}
        />
      )}

      {screen === 'store_guide' && (
        <StoreGuideView onBack={() => setScreen('title')} />
      )}

      {screen === 'online_lobby' && (
        <OnlineLobbyView
          user={user}
          playerElo={currentElo}
          authBusy={authBusy}
          onSignIn={() => void handleSignIn()}
          onEnterRoom={(room) => {
            setActiveRoom(room);
            onlineMoveCountRef.current = room.moveCount;
            onlineRecordedRef.current = null;
            setOutcome(null);
            setSelected(null);
            setHintMove(null);
            setElapsedSec(0);
            startTimeRef.current = Date.now();
            setFlipped(Boolean(user && room.blackUid === user.uid));
            setScreen('play_online');
          }}
          onBack={() => setScreen('title')}
        />
      )}

      {screen === 'play_online' && activeRoom && (
        <GameView
          mode="online"
          position={onlinePosition}
          playerSide={playerSide}
          topPlayer={onlineTopPlayer}
          bottomPlayer={onlineBottomPlayer}
          selected={selected}
          legalMoves={legalMovesForSelected}
          lastMove={onlineLastMove}
          hintMove={null}
          moveNotations={onlineNotations}
          settings={settings}
          elapsedSec={elapsedSec}
          aiThinking={false}
          canUndo={false}
          canHint={false}
          flipped={flipped}
          roomCode={activeRoom.roomId}
          roomWaiting={activeRoom.status === 'waiting'}
          drawOfferFromOpponent={
            Boolean(activeRoom.drawOfferBy) && activeRoom.drawOfferBy !== playerSide && activeRoom.status === 'playing'
          }
          drawOfferSent={activeRoom.drawOfferBy === playerSide && activeRoom.status === 'playing'}
          savedToast={savedToast}
          onCellClick={(c) => void handleCellClick(c)}
          onUndo={() => {}}
          onHint={() => {}}
          onFlip={() => setFlipped((f) => !f)}
          onToggleSound={() =>
            handleSettingsChange({ ...settings, soundEnabled: !settings.soundEnabled })
          }
          onOpenSettings={() => setShowSettings(true)}
          onResign={() => void handleResign()}
          onNewGame={() => setScreen('online_lobby')}
          onSaveMatch={() => void handleSaveManual()}
          onOfferDraw={() => void offerOrClearDraw(activeRoom.roomId, playerSide)}
          onAcceptDraw={() => void acceptOnlineDraw(activeRoom.roomId)}
          onDeclineDraw={() => void offerOrClearDraw(activeRoom.roomId, '')}
          onBackHome={() => void handleBackFromOnline()}
        />
      )}

      {screen === 'history' && (
        <HistoryView
          matches={mergedMatches}
          loading={historyLoading}
          onReplay={(m) => {
            setReplayMatch(m);
            setReplayBackScreen('history');
            setScreen('replay');
          }}
          onDelete={(m) => void handleDeleteMatch(m)}
          onBack={() => setScreen('title')}
        />
      )}

      {screen === 'replay' && replayMatch && (
        <ReplayView
          match={replayMatch}
          settings={settings}
          onBack={() => setScreen(replayBackScreen)}
        />
      )}

      {screen === 'leaderboard' && (
        <LeaderboardView
          user={user}
          authBusy={authBusy}
          entries={leaderboard}
          localStats={localStats}
          loading={leaderboardLoading}
          errorMsg={leaderboardError}
          onSignIn={() => void handleSignIn()}
          onBack={() => setScreen('title')}
        />
      )}

      {outcome && (
        <GameOverModal
          winner={outcome.winner}
          playerSide={playerSide}
          reason={outcome.reason}
          moveCount={outcome.match.moveCount}
          durationSec={outcome.match.durationSec}
          eloChange={outcome.eloChange}
          isOnline={screen === 'play_online'}
          onPlayAgain={() => {
            if (screen === 'play_online') {
              setActiveRoom(null);
              setOutcome(null);
              setScreen('online_lobby');
            } else if (screen === 'play_coup') {
              startCoupGame();
            } else {
              startAIGame(difficulty);
            }
          }}
          onReplay={() => {
            const m = outcome.match;
            setOutcome(null);
            setReplayMatch(m);
            setReplayBackScreen('history');
            setScreen('replay');
          }}
          onHome={() => {
            setOutcome(null);
            setActiveRoom(null);
            setScreen('title');
          }}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          hintCredits={hintCredits}
          onWatchAd={() => {
            setShowSettings(false);
            setShowAdModal(true);
          }}
          onOpenStoreGuide={() => setScreen('store_guide')}
          onChange={handleSettingsChange}
          onClose={() => setShowSettings(false)}
        />
      )}

      <RewardedAdModal
        open={showAdModal}
        onClose={() => setShowAdModal(false)}
        onReward={handleClaimAdReward}
      />

      <OfflineIndicator />
    </>
  );
}
