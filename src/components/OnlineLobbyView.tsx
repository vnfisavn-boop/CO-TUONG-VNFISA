import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowLeft, Globe, Lock, LogIn, Plus, Users } from 'lucide-react';
import type { OnlineRoomRecord } from '../types/xiangqi';
import { createOnlineRoom, joinOnlineRoom, subscribePublicWaitingRooms } from '../utils/firebase';

interface OnlineLobbyViewProps {
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  onEnterRoom: (room: OnlineRoomRecord) => void;
  onBack: () => void;
}

export const OnlineLobbyView: React.FC<OnlineLobbyViewProps> = ({
  user,
  authBusy,
  onSignIn,
  onEnterRoom,
  onBack,
}) => {
  const [rooms, setRooms] = useState<OnlineRoomRecord[]>([]);
  const [codeInput, setCodeInput] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setRooms([]);
      return;
    }
    const unsub = subscribePublicWaitingRooms(
      (list) => setRooms(list),
      () => setErrorMsg('Không thể tải danh sách phòng chờ. Vui lòng thử lại.'),
    );
    return unsub;
  }, [user]);

  const handleCreate = async () => {
    if (!user) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const room = await createOnlineRoom(user, isPublic);
      onEnterRoom(room);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo phòng lúc này.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (code: string) => {
    if (!user) return;
    if (!code.trim()) {
      setErrorMsg('Vui lòng nhập mã phòng 6 ký tự.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const room = await joinOnlineRoom(code, user);
      onEnterRoom(room);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể vào phòng này.');
    } finally {
      setBusy(false);
    }
  };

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
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#fff5e6]">
          Chơi Online cùng bạn bè
        </h1>
        <p className="text-sm text-[#cbb8a1] mt-1 mb-6">
          Tạo phòng riêng để gửi mã cho bạn bè hoặc tham gia các bàn công khai theo thời gian thực.
        </p>

        {!user ? (
          <div className="rounded-2xl bg-[#241610] border border-[#d4a96a]/25 p-8 text-center max-w-lg mx-auto mt-8">
            <Users className="w-10 h-10 text-[#d4a96a] mx-auto mb-3" />
            <h2 className="font-display text-2xl font-bold text-[#fff5e6] mb-2">
              Đăng nhập để so tài trực tuyến
            </h2>
            <p className="text-sm text-[#cbb8a1] mb-6 leading-relaxed">
              Dùng tài khoản Google để tạo phòng, đồng bộ nước đi thời gian thực, lưu lịch sử trên đám mây và ghi danh lên bảng xếp hạng Elo.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{authBusy ? 'Đang đăng nhập...' : 'Đăng nhập với Google'}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Create Room Card */}
            <section className="rounded-2xl bg-[#241610] border border-[#d4a96a]/22 p-5 flex flex-col gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#fff5e6]">Tạo phòng mới</h2>
                <p className="text-xs text-[#b9a48d] mt-1">Bạn cầm quân Đỏ và đi trước.</p>
              </div>

              <div className="flex items-center gap-2" role="radiogroup" aria-label="Chế độ phòng">
                <button
                  type="button"
                  role="radio"
                  aria-checked={isPublic}
                  onClick={() => setIsPublic(true)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                    isPublic
                      ? 'bg-[#3b2216] border-[#d4a96a] text-[#fff6e9]'
                      : 'bg-[#1a110c] border-[#d4a96a]/18 text-[#b9a48d]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Công khai</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!isPublic}
                  onClick={() => setIsPublic(false)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                    !isPublic
                      ? 'bg-[#3b2216] border-[#d4a96a] text-[#fff6e9]'
                      : 'bg-[#1a110c] border-[#d4a96a]/18 text-[#b9a48d]'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Riêng tư</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCreate}
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{busy ? 'Đang tạo...' : 'Tạo phòng đấu'}</span>
              </button>
            </section>

            {/* Join by Code Card */}
            <section className="rounded-2xl bg-[#241610] border border-[#d4a96a]/22 p-5 flex flex-col gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#fff5e6]">Vào bằng mã phòng</h2>
                <p className="text-xs text-[#b9a48d] mt-1">Nhập mã 6 ký tự bạn bè gửi cho bạn.</p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleJoin(codeInput);
                }}
                className="flex flex-col gap-3"
              >
                <label htmlFor="room-code-input" className="sr-only">
                  Mã phòng
                </label>
                <input
                  id="room-code-input"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase().slice(0, 12))}
                  placeholder="Ví dụ: AB12CD"
                  className="w-full px-4 py-3 rounded-xl bg-[#1a110c] border border-[#d4a96a]/30 text-[#fff5e6] font-mono-nums text-center tracking-widest uppercase placeholder:normal-case placeholder:tracking-normal placeholder:text-[#7c6956] focus:outline-none focus:border-[#d4a96a]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl bg-[#382318] hover:bg-[#4a2e20] border border-[#d4a96a]/35 text-[#f5ece0] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  Tham gia bàn đấu
                </button>
              </form>
            </section>

            {/* Public Waiting Rooms */}
            <section className="md:col-span-2 rounded-2xl bg-[#241610] border border-[#d4a96a]/22 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-2xl font-bold text-[#fff5e6]">Phòng công khai đang chờ</h2>
                <span className="text-xs font-mono-nums text-[#b9a48d]">{rooms.length} phòng</span>
              </div>

              {errorMsg && (
                <div role="alert" className="mb-4 px-4 py-2.5 rounded-lg bg-[#4a1c19] border border-[#b52d24]/60 text-xs text-[#fecaca]">
                  {errorMsg}
                </div>
              )}

              {rooms.length === 0 ? (
                <p className="text-sm text-[#9e8973] text-center py-8">
                  Hiện chưa có phòng công khai nào đang chờ. Bạn hãy tạo phòng mới để mời bạn bè.
                </p>
              ) : (
                <div className="divide-y divide-[#d4a96a]/15">
                  {rooms.map((room) => (
                    <div key={room.roomId} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#f5ece0] truncate">
                          Chủ phòng: {room.hostName}
                        </div>
                        <div className="text-xs text-[#b9a48d] font-mono-nums mt-0.5">
                          Mã phòng: {room.roomId} · Đang chờ người cầm Đen
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleJoin(room.roomId)}
                        disabled={busy}
                        className="px-4 py-2 rounded-lg bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {room.redUid === user.uid ? 'Vào lại' : 'Thách đấu'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
};
