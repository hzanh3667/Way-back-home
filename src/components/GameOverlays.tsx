import { CAMERA_VIEWS, CAMERA_VIEW_ORDER, DIFFICULTIES } from '../game/constants';
import type { CameraViewId, DifficultyId, HudSnapshot, SavedStats } from '../game/types';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface TitleOverlayProps {
  difficulty: DifficultyId;
  activeCamera: CameraViewId;
  preferredCamera: CameraViewId | 'auto';
  stats: SavedStats;
  onSelectDifficulty: (d: DifficultyId) => void;
  onSelectCamera: (cam: CameraViewId | 'auto') => void;
  onStart: () => void;
  onOpenGuide: () => void;
  onOpenShop: () => void;
}

export function TitleOverlay({
  difficulty,
  activeCamera,
  preferredCamera,
  stats,
  onSelectDifficulty,
  onSelectCamera,
  onStart,
  onOpenGuide,
  onOpenShop,
}: TitleOverlayProps) {
  const difficulties: DifficultyId[] = ['cozy', 'classic', 'swift'];

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-start pt-3 sm:pt-6 md:pt-8 px-3 sm:px-4 bg-gradient-to-b from-[#121830]/65 via-[#121830]/22 to-transparent">
      <div className="flex flex-col items-center text-center max-w-lg w-full">
        <p className="text-[11px] sm:text-xs font-medium text-[#fff0c7] drop-shadow-[0_2px_0_rgba(12,15,29,0.9)] mb-0.5">
          Góc nhìn: {CAMERA_VIEWS[activeCamera].label}
        </p>

        <h1
          className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[#ffe59e] drop-shadow-[0_4px_0_#1a1426] animate-float-slow leading-tight"
          style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
        >
          Husky Về Nhà
        </h1>

        <p className="mt-1.5 sm:mt-2 text-[11px] sm:text-sm text-[#f7f2e8] max-w-xs sm:max-w-md leading-snug drop-shadow-[0_2px_2px_rgba(12,15,29,0.95)]">
          {CAMERA_VIEWS[activeCamera].desc}
        </p>

        {/* Interactive difficulty selector */}
        <div
          className="mt-3 inline-flex items-center p-0.5 sm:p-1 bg-[#141a33]/85 border border-[#3a4269]"
          role="group"
          aria-label="Chọn độ khó"
        >
          {difficulties.map((id) => {
            const active = difficulty === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectDifficulty(id)}
                className={`px-3 py-1 sm:py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#e8a848] text-[#1a1524]'
                    : 'text-[#cfd6ea] hover:text-white'
                }`}
              >
                {DIFFICULTIES[id].label}
              </button>
            );
          })}
        </div>

        {/* Camera perspective selector (defaults to map's own signature view) */}
        <div
          className="mt-2 inline-flex items-center flex-wrap justify-center gap-0.5 p-0.5 bg-[#141a33]/85 border border-[#323a61] max-w-full"
          role="group"
          aria-label="Chọn góc nhìn"
        >
          <button
            type="button"
            onClick={() => onSelectCamera('auto')}
            className={`px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              preferredCamera === 'auto'
                ? 'bg-[#4f7ab8] text-white'
                : 'text-[#aeb7d6] hover:text-white'
            }`}
          >
            Theo map
          </button>
          {CAMERA_VIEW_ORDER.map((camId) => {
            const active = preferredCamera === camId;
            return (
              <button
                key={camId}
                type="button"
                onClick={() => onSelectCamera(camId)}
                className={`px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#4f7ab8] text-white'
                    : 'text-[#aeb7d6] hover:text-white'
                }`}
              >
                {CAMERA_VIEWS[camId].shortLabel}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-center flex-wrap gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onStart}
            className="pixel-btn px-6 sm:px-7 py-2.5 bg-[#e86348] hover:bg-[#f07358] text-[#fff8ee] text-sm sm:text-base font-bold tracking-wide cursor-pointer whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Bắt đầu hành trình
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="pixel-btn px-4 py-2.5 bg-[#e8a848] text-[#1a1524] text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            Cửa hàng
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            className="px-2.5 py-2 text-xs sm:text-sm font-semibold text-[#ffe8b3] hover:text-white underline underline-offset-4 decoration-[#ffe8b3]/60 hover:decoration-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Hướng dẫn
          </button>
        </div>

        {stats.bestScore > 0 && (
          <div className="mt-3 text-[11px] sm:text-xs text-[#ffe8b3] font-mono tabular-nums drop-shadow-[0_1px_2px_rgba(12,15,29,0.95)]">
            Kỷ lục: {stats.bestScore.toLocaleString('vi-VN')} điểm
            <span aria-hidden="true" className="mx-1.5 opacity-70">
              ·
            </span>
            Đã về nhà: {stats.timesHome} lần
          </div>
        )}
      </div>
    </div>
  );
}

interface PauseOverlayProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onSelectCamera: (cam: CameraViewId | 'auto') => void;
}

export function PauseOverlay({
  hud,
  onResume,
  onRestart,
  onHome,
  onSelectCamera,
}: PauseOverlayProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#0d1124]/68 px-4">
      <div className="pixel-panel bg-[#19203d] border border-[#3e4873] px-6 py-5 sm:px-7 sm:py-6 w-full max-w-[330px] text-center">
        <h2
          className="text-2xl font-bold text-[#ffe59e]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Tạm dừng
        </h2>
        <p className="mt-1.5 text-xs text-[#c7cde0]">
          {hud.stageName}
          <span aria-hidden="true" className="mx-1.5">
            ·
          </span>
          {Math.round(hud.progress * 100)}%
        </p>

        <div className="mt-3.5 text-left">
          <div className="text-[11px] text-[#9aa5c7] mb-1">Góc nhìn: {CAMERA_VIEWS[hud.cameraView].label}</div>
          <div className="grid grid-cols-3 gap-1">
            {CAMERA_VIEW_ORDER.map((camId) => (
              <button
                key={camId}
                type="button"
                onClick={() => onSelectCamera(camId)}
                className={`py-1 px-1.5 text-[11px] font-medium border cursor-pointer whitespace-nowrap ${
                  hud.cameraView === camId
                    ? 'bg-[#4f7ab8] text-white border-[#82b0f0]'
                    : 'bg-[#141a33] text-[#aeb7d6] border-[#323a61] hover:text-white'
                }`}
              >
                {CAMERA_VIEWS[camId].shortLabel}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onSelectCamera('auto')}
              className={`py-1 px-1.5 text-[11px] font-medium border cursor-pointer whitespace-nowrap ${
                hud.preferredCamera === 'auto'
                  ? 'bg-[#e8a848] text-[#1a1524] border-[#ffd47a]'
                  : 'bg-[#141a33] text-[#aeb7d6] border-[#323a61] hover:text-white'
              }`}
            >
              Theo map
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="pixel-btn w-full py-2.5 bg-[#e8a848] text-[#1a1524] text-sm font-bold cursor-pointer"
          >
            Tiếp tục
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="pixel-btn w-full py-2 bg-[#2b345c] text-[#f4ede1] text-sm font-semibold cursor-pointer"
          >
            Chơi lại
          </button>
          <button
            type="button"
            onClick={onHome}
            className="py-2 text-xs font-medium text-[#aeb7d6] hover:text-white transition-colors cursor-pointer"
          >
            Về màn hình chính
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverOverlayProps {
  hud: HudSnapshot;
  onRestart: () => void;
  onHome: () => void;
}

export function GameOverOverlay({
  hud,
  onRestart,
  onHome,
}: GameOverOverlayProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#0d1124]/72 px-4">
      <div className="pixel-panel bg-[#19203d] border border-[#4a5078] px-6 py-5 sm:px-8 sm:py-6 w-full max-w-[360px] text-center">
        <p className="text-xs font-medium text-[#f0939f]">
          Husky hơi mệt rồi
        </p>
        <h2
          className="mt-1 text-2xl sm:text-3xl font-bold text-[#ffe59e]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Thử lại nhé!
        </h2>
        <p className="mt-1.5 text-xs text-[#cfd6ea]">
          Đã đi được {Math.round(hud.progress * 100)}% chặng đường về nhà
          {hud.isNewRecord ? ' · Kỷ lục mới' : ''}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 py-3 border-y border-[#2f375e] text-center">
          <div>
            <div className="text-[11px] text-[#9aa5c7]">Điểm số</div>
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#f4ede1]">
              {hud.score.toLocaleString('vi-VN')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#9aa5c7]">Xương</div>
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#ffe9a8]">
              {hud.bones}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#9aa5c7]">Đã cắn</div>
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#9ce6ff]">
              {hud.bittenCount}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onHome}
            className="pixel-btn flex-1 py-2.5 bg-[#2b345c] text-[#f4ede1] text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            Trang đầu
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="pixel-btn flex-1 py-2.5 bg-[#e86348] text-[#fff8ee] text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            Chơi lại
          </button>
        </div>
      </div>
    </div>
  );
}

interface VictoryOverlayProps {
  hud: HudSnapshot;
  stats: SavedStats;
  onRestart: () => void;
  onHome: () => void;
}

export function VictoryOverlay({
  hud,
  stats,
  onRestart,
  onHome,
}: VictoryOverlayProps) {
  return (
    <div className="absolute inset-0 flex items-start justify-start p-3 sm:p-5 pointer-events-none">
      <div className="pixel-panel pointer-events-auto bg-[#171e3a]/90 border border-[#e8b95c]/65 px-4 py-3.5 sm:px-5 sm:py-4 w-full max-w-[270px] sm:max-w-[300px]">
        <p className="text-xs font-medium text-[#ffe59e]">
          Hoàn thành 4 chặng đường
        </p>
        <h2
          className="mt-1 text-2xl sm:text-3xl font-bold text-[#fff5d6]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Đã về tới nhà!
        </h2>
        <p className="mt-1 text-xs text-[#cfd6ea] leading-relaxed">
          Husky đã đoàn tụ an toàn bên mái ấm và chủ nhân đang vẫy tay đón chào.
        </p>

        <div className="mt-3.5 grid grid-cols-2 gap-y-2.5 gap-x-4 py-3 border-y border-[#323a63] text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#9aa5c7]">Điểm số</span>
            <span className="font-mono font-bold tabular-nums text-[#ffe9a8]">
              {hud.score.toLocaleString('vi-VN')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#9aa5c7]">Thời gian</span>
            <span className="font-mono font-bold tabular-nums text-[#f4ede1]">
              {formatTime(hud.elapsedSec)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#9aa5c7]">Xương / Cắn</span>
            <span className="font-mono font-bold tabular-nums text-[#9ce6ff]">
              {hud.bones} / {hud.bittenCount}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#9aa5c7]">Về nhà</span>
            <span className="font-mono font-bold tabular-nums text-[#ff9db0]">
              {stats.timesHome} lần
            </span>
          </div>
          <div className="col-span-2 pt-1.5 border-t border-[#2b3357] flex items-center justify-between">
            <span className="text-[#ffe082] font-medium">Thưởng khúc xương</span>
            <span className="font-mono font-bold tabular-nums text-[#ffe894]">
              +{hud.earnedBonesLastRun} (Tổng {hud.boneCurrency})
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onHome}
            className="pixel-btn flex-1 py-2 bg-[#2b345c] text-[#f4ede1] text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            Trang đầu
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="pixel-btn flex-1 py-2 bg-[#e8a848] text-[#1a1524] text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            Chơi lại
          </button>
        </div>
      </div>
    </div>
  );
}

interface GuideOverlayProps {
  isFirstVisit: boolean;
  onClose: () => void;
  onStartNow: () => void;
}

export function GuideOverlay({
  isFirstVisit,
  onClose,
  onStartNow,
}: GuideOverlayProps) {
  const controls = [
    { key: '← / →', alt: 'A / D', desc: 'Chuyển giữa 3 làn đường' },
    { key: 'Space / ↑', alt: 'W', desc: 'Nhảy qua thùng, ghế (nhấn 2 lần để nhảy đôi)' },
    { key: '↓ / S', alt: 'Vuốt xuống', desc: 'Trượt cúi thấp để né quạ & cú bay' },
    { key: 'F / Click', alt: 'Z / E', desc: 'Cắn mèo, quạ, cú & nhím khi hiện dấu ! vàng' },
    { key: 'X / Shift', alt: 'Nút Gâu', desc: 'Sủa dọa lùi tất cả chim & mèo trên cả 3 làn' },
  ];

  return (
    <div
      className="absolute inset-0 flex items-center justify-center bg-[#0d1124]/76 px-3 sm:px-6 py-3 z-20"
      onClick={onClose}
    >
      <div
        className="pixel-panel bg-[#19203d] border border-[#4a5582] px-4 py-3.5 sm:px-6 sm:py-5 w-full max-w-[460px] text-left max-h-[94%] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            {isFirstVisit && (
              <p className="text-[11px] font-medium text-[#ffe082]">
                Chào mừng bạn lần đầu!
              </p>
            )}
            <h2
              id="guide-title"
              className="text-xl sm:text-2xl font-bold text-[#ffe59e] leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Hướng dẫn chơi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hướng dẫn"
            className="text-xs font-medium text-[#9aa5c7] hover:text-white px-2 py-1 border border-[#323a61] bg-[#141a33] cursor-pointer whitespace-nowrap shrink-0"
          >
            Đóng
          </button>
        </div>

        <ul className="mt-3 divide-y divide-[#2a3357] border-y border-[#2a3357]">
          {controls.map((item) => (
            <li
              key={item.key}
              className="py-1.5 sm:py-2 flex items-center justify-between gap-3 text-xs"
            >
              <span className="font-mono font-semibold text-[#ffe8b3] bg-[#12172e] border border-[#38426b] px-1.5 py-0.5 whitespace-nowrap shrink-0">
                {item.key}
              </span>
              <span className="text-[#dce2f2] flex-1 text-right leading-snug">
                {item.desc}
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-2.5 text-[11px] sm:text-xs text-[#c7cde0] leading-relaxed">
          Mỗi bản đồ có <strong className="text-[#ffe59e]">góc nhìn riêng</strong> (Sau lưng, 2D Phải, 2D Trái, Trên xuống, Thứ nhất) và bạn có thể đổi nhanh ngoài menu hoặc khi tạm dừng. Ngồi tối đa <strong className="text-[#ffe59e]">3.5 giây</strong> và không thể cắn khi đang ngồi.
        </p>

        <div className="mt-3.5 flex items-center justify-end gap-2.5">
          {!isFirstVisit && (
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn px-4 py-2 bg-[#2b345c] text-[#f4ede1] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Đã hiểu
            </button>
          )}
          <button
            type="button"
            onClick={onStartNow}
            className="pixel-btn px-5 py-2 bg-[#e86348] text-[#fff8ee] text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            {isFirstVisit ? 'Đã hiểu, chơi ngay!' : 'Bắt đầu chơi'}
          </button>
        </div>
      </div>
    </div>
  );
}
