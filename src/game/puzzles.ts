import type { PuzzleDef } from '../types/xiangqi';

/**
 * Curated collection of classic Xiangqi endgame puzzles (Cờ Thế).
 * Every mate-in-1 and forced mate-in-2 puzzle is verified by src/game/modes.test.ts.
 */
export const XIANGQI_PUZZLES: PuzzleDef[] = [
  {
    id: 'song-xa-1',
    title: 'Song Xa Tỏa Cung',
    category: 'Tàn cục Xe',
    difficulty: 'Dễ',
    mateIn: 1,
    fen: '4k4/R3R4/9/9/9/9/9/9/9/3K5 w',
    objective: 'Đỏ đi trước · Chiếu bí trong 1 nước',
    hintText: 'Tiến Xe trung lộ lên đáy (hàng 10) bắt Sĩ/Tướng, phối hợp cùng Xe cánh trái tạo thế chiếu bí Song Xa.',
    firstBestMoveUci: 'e8e9',
  },
  {
    id: 'phao-ma-1',
    title: 'Mã Hậu Pháo',
    category: 'Sát pháp Mã Pháo',
    difficulty: 'Dễ',
    mateIn: 1,
    fen: '3ak4/9/4N4/9/4C4/9/9/9/9/3K5 w',
    objective: 'Đỏ đi trước · Chiếu bí trong 1 nước',
    hintText: 'Dùng Pháo trung lộ lao thẳng lên hàng đáy qua ngòi Mã để chiếu bí Tướng Đen ngay tức khắc.',
    firstBestMoveUci: 'e5e9',
  },
  {
    id: 'thiet-mon-1',
    title: 'Thiết Môn Thuyên',
    category: 'Sát pháp Pháo Xe',
    difficulty: 'Trung bình',
    mateIn: 1,
    fen: '3k1a3/4a4/9/9/9/9/9/3R5/3C5/4K4 w',
    objective: 'Đỏ đi trước · Chiếu bí trong 1 nước',
    hintText: 'Đưa Xe tiến thẳng lên hàng đáy khóa chặt mặt Tướng với Pháo bảo vệ từ phía sau.',
    firstBestMoveUci: 'd2d9',
  },
  {
    id: 'song-phao-1',
    title: 'Song Pháo Điệp Sát',
    category: 'Sát pháp Pháo',
    difficulty: 'Trung bình',
    mateIn: 1,
    fen: '3ak4/4a4/4C4/9/9/4C4/9/9/9/4K4 w',
    objective: 'Đỏ đi trước · Chiếu bí trong 1 nước',
    hintText: 'Tiến Pháo trên lên đáy cung (e9) để khóa Tướng bằng đòn lồng Pháo và mặt Tướng Đỏ.',
    firstBestMoveUci: 'e7e9',
  },
  {
    id: 'song-xa-2',
    title: 'Song Xa Vây Hãm',
    category: 'Sát pháp Xe',
    difficulty: 'Khó',
    mateIn: 2,
    fen: '3k1a3/4a4/9/9/9/9/9/2R1R4/9/4K4 w',
    objective: 'Đỏ đi trước · Chiếu bí bắt buộc trong 2 nước',
    hintText: 'Đưa Xe cánh trái tiến sát lên hàng 9 (c8) tạo thế Song Xa bao vây, buộc Đen không còn đường đỡ ở nước sau.',
    firstBestMoveUci: 'c2c8',
  },
  {
    id: 'ngoan-ma-2',
    title: 'Ngọa Mã Phối Xe',
    category: 'Sát pháp Mã Xe',
    difficulty: 'Khó',
    mateIn: 2,
    fen: '3ak4/4N4/9/9/9/9/9/5R3/9/3K5 w',
    objective: 'Đỏ đi trước · Chiếu bí bắt buộc trong 2 nước',
    hintText: 'Lùi Mã về điểm d6 (hoặc f6) khống chế đường thoát của Tướng Đen trước khi Xe cánh phải kết liễu.',
    firstBestMoveUci: 'e8d6',
  },
];
