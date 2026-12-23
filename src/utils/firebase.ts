import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { INITIAL_FEN } from '../game/rules';
import type {
  BoardTheme,
  LeaderboardRecord,
  MatchRecord,
  OnlineRoomRecord,
  PieceStyle,
  Side,
} from '../types/xiangqi';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

const googleProvider = new GoogleAuthProvider();

function safeStr(val: string | null | undefined, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function toMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureUserAndLeaderboardDocs(result.user);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserAndLeaderboardDocs(user: User): Promise<void> {
  const uid = user.uid;
  const displayName = safeStr(user.displayName || user.email?.split('@')[0] || 'Kỳ thủ', 60) || 'Kỳ thủ';
  const photoURL = safeStr(user.photoURL, 500);
  const email = safeStr(user.email, 200);

  const userPath = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      await setDoc(doc(db, 'users', uid), {
        uid,
        displayName,
        email,
        photoURL,
        pieceStyle: 'han',
        boardTheme: 'cedar',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  const lbPath = `leaderboard/${uid}`;
  try {
    const lbSnap = await getDoc(doc(db, 'leaderboard', uid));
    if (!lbSnap.exists()) {
      await setDoc(doc(db, 'leaderboard', uid), {
        uid,
        displayName,
        photoURL,
        elo: 1200,
        wins: 0,
        losses: 0,
        draws: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lbPath);
  }
}

export async function syncUserPreferences(uid: string, pieceStyle: PieceStyle, boardTheme: BoardTheme): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      pieceStyle,
      boardTheme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getUserLeaderboardEntry(uid: string): Promise<LeaderboardRecord | null> {
  const path = `leaderboard/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'leaderboard', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid),
      displayName: String(d.displayName),
      photoURL: String(d.photoURL || ''),
      elo: Number(d.elo || 1200),
      wins: Number(d.wins || 0),
      losses: Number(d.losses || 0),
      draws: Number(d.draws || 0),
      updatedAtMs: toMs(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchLeaderboardTop(maxItems = 50): Promise<LeaderboardRecord[]> {
  if (!auth.currentUser) return [];
  const path = 'leaderboard';
  try {
    const q = query(collection(db, path), orderBy('elo', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        uid: String(d.uid),
        displayName: String(d.displayName),
        photoURL: String(d.photoURL || ''),
        elo: Number(d.elo || 1200),
        wins: Number(d.wins || 0),
        losses: Number(d.losses || 0),
        draws: Number(d.draws || 0),
        updatedAtMs: toMs(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordGameResultToLeaderboard(
  user: User,
  result: 'win' | 'loss' | 'draw',
  eloDelta: number,
): Promise<LeaderboardRecord> {
  const uid = user.uid;
  const path = `leaderboard/${uid}`;
  const clampedDelta = Math.max(-55, Math.min(55, Math.round(eloDelta)));
  await ensureUserAndLeaderboardDocs(user);

  const current = await getUserLeaderboardEntry(uid);
  const baseElo = current?.elo ?? 1200;
  const nextElo = Math.max(100, Math.min(3500, baseElo + clampedDelta));
  const nextWins = (current?.wins ?? 0) + (result === 'win' ? 1 : 0);
  const nextLosses = (current?.losses ?? 0) + (result === 'loss' ? 1 : 0);
  const nextDraws = (current?.draws ?? 0) + (result === 'draw' ? 1 : 0);
  const displayName = safeStr(user.displayName || user.email?.split('@')[0] || 'Kỳ thủ', 60) || 'Kỳ thủ';
  const photoURL = safeStr(user.photoURL, 500);

  try {
    await updateDoc(doc(db, 'leaderboard', uid), {
      displayName,
      photoURL,
      elo: nextElo,
      wins: nextWins,
      losses: nextLosses,
      draws: nextDraws,
      updatedAt: serverTimestamp(),
    });
    return {
      uid,
      displayName,
      photoURL,
      elo: nextElo,
      wins: nextWins,
      losses: nextLosses,
      draws: nextDraws,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveMatchToCloud(match: MatchRecord, user: User): Promise<void> {
  const path = `matches/${match.matchId}`;
  const safeMoves = match.movesUci.slice(0, 500).map((m) => m.slice(0, 12));
  try {
    await setDoc(doc(db, 'matches', match.matchId), {
      matchId: match.matchId.slice(0, 128),
      ownerId: user.uid,
      mode: match.mode,
      difficulty: match.difficulty,
      redName: safeStr(match.redName, 60) || 'Đỏ',
      blackName: safeStr(match.blackName, 60) || 'Đen',
      redUid: safeStr(match.redUid, 128) || 'ai',
      blackUid: safeStr(match.blackUid, 128) || 'ai',
      winner: match.winner,
      reason: safeStr(match.reason, 80),
      moveCount: Math.max(0, Math.min(500, safeMoves.length)),
      movesUci: safeMoves,
      initialFen: safeStr(match.initialFen, 120),
      finalFen: safeStr(match.finalFen, 120),
      durationSec: Math.max(0, Math.min(86400, Math.round(match.durationSec))),
      eloChange: Math.max(-200, Math.min(200, Math.round(match.eloChange))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserCloudMatches(uid: string): Promise<MatchRecord[]> {
  const path = 'matches';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          matchId: String(d.matchId),
          ownerId: String(d.ownerId),
          mode: (d.mode === 'online' ? 'online' : 'ai') as 'ai' | 'online',
          difficulty: d.difficulty as MatchRecord['difficulty'],
          redName: String(d.redName),
          blackName: String(d.blackName),
          redUid: String(d.redUid),
          blackUid: String(d.blackUid),
          winner: d.winner as MatchRecord['winner'],
          reason: String(d.reason || ''),
          moveCount: Number(d.moveCount || 0),
          movesUci: Array.isArray(d.movesUci) ? d.movesUci.map(String) : [],
          initialFen: String(d.initialFen || INITIAL_FEN),
          finalFen: String(d.finalFen || INITIAL_FEN),
          durationSec: Number(d.durationSec || 0),
          eloChange: Number(d.eloChange || 0),
          createdAtMs: toMs(d.createdAt),
          source: 'cloud' as const,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteCloudMatch(matchId: string): Promise<void> {
  const path = `matches/${matchId}`;
  try {
    await deleteDoc(doc(db, 'matches', matchId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Online Multiplayer Rooms ----

function mapRoomDoc(d: Record<string, unknown>): OnlineRoomRecord {
  return {
    roomId: String(d.roomId),
    hostUid: String(d.hostUid),
    hostName: String(d.hostName),
    redUid: String(d.redUid),
    redName: String(d.redName),
    redPhotoURL: String(d.redPhotoURL || ''),
    redElo: Math.max(100, Math.min(3500, Math.round(Number(d.redElo || 1200)))),
    blackUid: String(d.blackUid || ''),
    blackName: String(d.blackName || ''),
    blackPhotoURL: String(d.blackPhotoURL || ''),
    blackElo: Math.max(0, Math.min(3500, Math.round(Number(d.blackElo || 0)))),
    status: d.status as OnlineRoomRecord['status'],
    isPublic: Boolean(d.isPublic),
    isRanked: Boolean(d.isRanked),
    fen: String(d.fen || INITIAL_FEN),
    turn: d.turn === 'black' ? 'black' : 'red',
    lastMove: String(d.lastMove || ''),
    movesUci: Array.isArray(d.movesUci) ? d.movesUci.map(String) : [],
    moveCount: Number(d.moveCount || 0),
    winner: (d.winner as OnlineRoomRecord['winner']) || '',
    reason: String(d.reason || ''),
    drawOfferBy: (d.drawOfferBy as OnlineRoomRecord['drawOfferBy']) || '',
    createdAtMs: toMs(d.createdAt),
    updatedAtMs: toMs(d.updatedAt),
  };
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function clampElo(elo: number): number {
  return Math.max(100, Math.min(3500, Math.round(elo || 1200)));
}

export async function createOnlineRoom(
  user: User,
  isPublic: boolean,
  userElo = 1200,
  isRanked = false,
): Promise<OnlineRoomRecord> {
  const roomId = generateRoomCode();
  const path = `rooms/${roomId}`;
  const displayName = safeStr(user.displayName || user.email?.split('@')[0] || 'Kỳ thủ', 60) || 'Kỳ thủ';
  const photoURL = safeStr(user.photoURL, 500);
  const redElo = clampElo(userElo);

  const payload = {
    roomId,
    hostUid: user.uid,
    hostName: displayName,
    redUid: user.uid,
    redName: displayName,
    redPhotoURL: photoURL,
    redElo,
    blackUid: '',
    blackName: '',
    blackPhotoURL: '',
    blackElo: 0,
    status: 'waiting' as const,
    isPublic,
    isRanked,
    fen: INITIAL_FEN,
    turn: 'red' as const,
    lastMove: '',
    movesUci: [] as string[],
    moveCount: 0,
    winner: '' as const,
    reason: '',
    drawOfferBy: '' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'rooms', roomId), payload);
    return {
      ...payload,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinOnlineRoom(
  roomCode: string,
  user: User,
  userElo = 1200,
): Promise<OnlineRoomRecord> {
  const normalized = roomCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  if (!normalized) {
    throw new Error('Mã phòng không hợp lệ.');
  }
  const path = `rooms/${normalized}`;
  try {
    const ref = doc(db, 'rooms', normalized);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Không tìm thấy phòng này.');
    }
    const room = mapRoomDoc(snap.data());
    if (room.redUid === user.uid || room.blackUid === user.uid) {
      return room;
    }
    if (room.status !== 'waiting' || room.blackUid !== '') {
      throw new Error('Phòng này đã đủ người hoặc đã kết thúc.');
    }
    const displayName = safeStr(user.displayName || user.email?.split('@')[0] || 'Kỳ thủ', 60) || 'Kỳ thủ';
    const photoURL = safeStr(user.photoURL, 500);
    const blackElo = clampElo(userElo);
    await updateDoc(ref, {
      blackUid: user.uid,
      blackName: displayName,
      blackPhotoURL: photoURL,
      blackElo,
      status: 'playing',
      updatedAt: serverTimestamp(),
    });
    return {
      ...room,
      blackUid: user.uid,
      blackName: displayName,
      blackPhotoURL: photoURL,
      blackElo,
      status: 'playing',
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Không tìm thấy') || error.message.includes('đã đủ người') || error.message.includes('không hợp lệ'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function findOrCreateRankedMatch(
  user: User,
  userElo = 1200,
): Promise<{ room: OnlineRoomRecord; matched: boolean; eloDiff: number }> {
  const path = 'rooms';
  const myElo = clampElo(userElo);
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'waiting'),
      where('isPublic', '==', true),
      limit(20),
    );
    const snap = await getDocs(q);
    const candidates = snap.docs
      .map((docSnap) => mapRoomDoc(docSnap.data()))
      .filter((r) => r.redUid !== user.uid && r.blackUid === '');

    if (candidates.length > 0) {
      // Prioritize ranked rooms within ±250 Elo, then closest overall Elo
      const sorted = candidates.sort((a, b) => {
        const diffA = Math.abs(a.redElo - myElo);
        const diffB = Math.abs(b.redElo - myElo);
        const aInRange = diffA <= 250;
        const bInRange = diffB <= 250;
        if (a.isRanked !== b.isRanked && (aInRange || bInRange)) {
          return a.isRanked ? -1 : 1;
        }
        return diffA - diffB;
      });
      const best = sorted[0];
      const joined = await joinOnlineRoom(best.roomId, user, myElo);
      return {
        room: joined,
        matched: true,
        eloDiff: Math.abs(best.redElo - myElo),
      };
    }

    const created = await createOnlineRoom(user, true, myElo, true);
    return { room: created, matched: false, eloDiff: 0 };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribePublicWaitingRooms(
  onData: (rooms: OnlineRoomRecord[]) => void,
  onError?: (err: unknown) => void,
): () => void {
  const path = 'rooms';
  const q = query(
    collection(db, path),
    where('status', '==', 'waiting'),
    where('isPublic', '==', true),
    limit(20),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((docSnap) => mapRoomDoc(docSnap.data()))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeRoom(
  roomId: string,
  onData: (room: OnlineRoomRecord | null) => void,
  onError?: (err: unknown) => void,
): () => void {
  const path = `rooms/${roomId}`;
  return onSnapshot(
    doc(db, 'rooms', roomId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapRoomDoc(snap.data()));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

export async function submitOnlineMove(
  roomId: string,
  nextFen: string,
  nextTurn: Side,
  lastMoveUci: string,
  nextMovesUci: string[],
  finish?: { winner: Side | 'draw'; reason: string },
): Promise<void> {
  const path = `rooms/${roomId}`;
  const safeMoves = nextMovesUci.slice(0, 500).map((m) => m.slice(0, 12));
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      fen: safeStr(nextFen, 120),
      turn: nextTurn,
      lastMove: safeStr(lastMoveUci, 12),
      movesUci: safeMoves,
      moveCount: safeMoves.length,
      drawOfferBy: '',
      status: finish ? 'finished' : 'playing',
      winner: finish ? finish.winner : '',
      reason: finish ? safeStr(finish.reason, 60) : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function abandonWaitingRoom(roomId: string): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      status: 'abandoned',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resignOnlineRoom(roomId: string, winner: Side): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      status: 'finished',
      winner,
      reason: 'resign',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function offerOrClearDraw(roomId: string, bySide: '' | Side): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      drawOfferBy: bySide,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function acceptOnlineDraw(roomId: string): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      status: 'finished',
      winner: 'draw',
      reason: 'draw',
      drawOfferBy: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
