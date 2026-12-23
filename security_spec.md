# Security Specification — Cờ Tướng Lạc Việt

## 1. Data Invariants
1. **PII Isolation**: User email addresses live strictly inside `/users/{userId}` and are readable/writable only by `request.auth.uid == userId`. `/leaderboard/{userId}` contains zero PII.
2. **Ownership Integrity**: Saved matches (`/matches/{matchId}`) require `ownerId == request.auth.uid` on creation and immutable `ownerId` and `createdAt` on updates.
3. **Room Turn & State Integrity**: Online rooms (`/rooms/{roomId}`) start strictly in `status: 'waiting'` with `blackUid: ''` and `redUid == request.auth.uid`. Only a different signed-in user can join as Black. Only the active turn owner can submit a move. Once `status` reaches `'finished'` or `'abandoned'`, no further updates are permitted.
4. **Leaderboard Anti-Cheat Bounds**: New leaderboard entries start strictly at `elo: 1200`, `wins: 0`, `losses: 0`, `draws: 0`. Each update can shift `elo` by at most ±60 and increment `wins`/`losses`/`draws` by at most 1.
5. **Timestamp Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. **Verified Accounts**: All write operations require `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Payloads
1. **Shadow Field Injection on User Profile**: `{ uid, displayName, isAdmin: true, createdAt: NOW, updatedAt: NOW }` -> DENIED by `hasOnly`.
2. **PII Cross-User Read**: User B attempting `get /users/userA` -> DENIED by `request.auth.uid == userId`.
3. **Spoofed Match Owner**: User B creating `/matches/m1` with `ownerId: 'userA'` -> DENIED by `incoming().ownerId == request.auth.uid`.
4. **Oversized Document ID**: Writing `/matches/` + `'a'.repeat(200)` -> DENIED by `isValidId`.
5. **Unbounded Moves Array**: Creating a match with `movesUci` of length 600 -> DENIED by `movesUci.size() <= 500`.
6. **Starting Elo Manipulation**: Creating `/leaderboard/userA` with `elo: 3000` -> DENIED by `incoming().elo == 1200`.
7. **Massive Elo Jump Update**: Updating `/leaderboard/userA` from `elo: 1200` to `elo: 2500` -> DENIED by `<= existing().elo + 60`.
8. **Self-Join Room**: Host joining their own waiting room as `blackUid == hostUid` -> DENIED by `incoming().blackUid != existing().redUid`.
9. **Out-of-Turn Move**: Black player submitting a move when `existing().turn == 'red'` -> DENIED by turn owner gate.
10. **Terminal State Mutation**: Modifying a room after `status == 'finished'` -> DENIED by terminal state lock.
11. **Client Timestamp Forgery**: Creating a room with `createdAt` set to a past epoch timestamp -> DENIED by `incoming().createdAt == request.time`.
12. **Unverified Email Write**: Creating a room or match with `request.auth.token.email_verified == false` -> DENIED by `isVerifiedUser()`.

## 3. Red Team Audit Checklist
- Identity spoofing: blocked on every collection via `uid == request.auth.uid` / `ownerId == request.auth.uid` / `hostUid == request.auth.uid`.
- State shortcutting: rooms cannot jump directly from `'waiting'` to `'finished'` without playing (except host `'abandoned'`).
- Resource poisoning: all IDs validated by `isValidId()`, all strings have `.size()` caps, all arrays bounded by `<= 500`.
- Value poisoning: `isValid[Entity](incoming())` runs at the very start of every `allow create` and `allow update`.
- Query trust: `/matches` `allow list` enforces `resource.data.ownerId == request.auth.uid`; `/rooms` `allow list` enforces `(resource.data.status == 'waiting' && resource.data.isPublic == true) || resource.data.redUid == request.auth.uid || resource.data.blackUid == request.auth.uid`.
