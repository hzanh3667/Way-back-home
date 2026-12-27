import {
  Bone,
  Heart,
  Home,
  Music,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BIOMES } from '../game/constants';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onTogglePause: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
}

export function GameHud({
  hud,
  onTogglePause,
  onToggleMusic,
  onToggleSfx,
}: GameHudProps) {
  const showActiveStats = hud.gameState !== 'TITLE_MENU';

  return (
    <header className="w-full max-w-[1040px] mx-auto px-3 sm:px-4 pt-3 pb-2 flex items-center justify-between gap-3 sm:gap-5">
      {/* Left: Brand or Live Hearts + Bark meter */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        {!showActiveStats ? (
          <span
            className="text-lg sm:text-xl font-bold tracking-tight text-[#ffe5a3] whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Husky Về Nhà
          </span>
        ) : (
          <div className="flex items-center gap-3">
            {/* Hearts */}
            <div
              className="flex items-center gap-1"
              aria-label={`Máu: ${hud.hearts}/${hud.maxHearts}`}
            >
              {Array.from({ length: hud.maxHearts }).map((_, i) => {
                const filled = i < hud.hearts;
                return (
                  <Heart
                    key={i}
                    className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-150 ${
                      filled
                        ? 'fill-[#ef5369] text-[#ef5369]'
                        : 'fill-transparent text-[#4b547a]'
                    }`}
                  />
                );
              })}
            </div>

            {/* Subtle Bark & Bite cooldown bars */}
            <div className="hidden sm:flex items-center gap-3 text-xs text-[#c7cde0]">
              <div className="flex items-center gap-1.5">
                <span
                  className={`font-mono text-[11px] uppercase tracking-wider transition-colors ${
                    hud.isDucking
                      ? 'text-[#5b6487]'
                      : hud.canBiteTarget
                        ? 'text-[#ffe066] font-bold'
                        : 'text-[#9aa5c7]'
                  }`}
                >
                  Cắn
                </span>
                <div className="w-9 h-2 bg-[#1e2440] border border-[#3a4269] overflow-hidden">
                  <div
                    className="h-full transition-[width] duration-75"
                    style={{
                      width: `${hud.isDucking ? 0 : Math.round(hud.biteReadyRatio * 100)}%`,
                      backgroundColor: hud.canBiteTarget
                        ? '#ffcb47'
                        : hud.biteReadyRatio >= 0.99
                          ? '#f0945d'
                          : '#6f7ca8',
                    }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#9aa5c7]">
                  Gâu
                </span>
                <div className="w-9 h-2 bg-[#1e2440] border border-[#3a4269] overflow-hidden">
                  <div
                    className="h-full transition-[width] duration-75"
                    style={{
                      width: `${Math.round(hud.barkReadyRatio * 100)}%`,
                      backgroundColor:
                        hud.barkReadyRatio >= 0.99 ? '#8cf0ff' : '#6f7ca8',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Center: Journey Home Progress Bar (during play/pause/end) */}
      {showActiveStats && (
        <div className="flex-1 max-w-[360px] hidden md:flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] text-[#cfd6ea]">
            <span className="truncate font-medium">{hud.stageShortName}</span>
            <span className="font-mono tabular-nums text-[#ffe5a3]">
              {hud.distanceMeters}/{hud.totalDistanceMeters}m
            </span>
          </div>
          <div className="relative h-2.5 bg-[#1b213d] border border-[#394269]">
            <div
              className="h-full bg-[#f0b956] transition-[width] duration-150"
              style={{ width: `${Math.round(hud.progress * 100)}%` }}
            />
            {BIOMES.slice(1).map((b, i) => {
              const prevSum = BIOMES.slice(0, i + 1).reduce(
                (s, x) => s + x.distanceMeters,
                0
              );
              const pct = (prevSum / hud.totalDistanceMeters) * 100;
              return (
                <div
                  key={b.id}
                  className="absolute top-0 bottom-0 w-px bg-[#0d1124]/80"
                  style={{ left: `${pct}%` }}
                />
              );
            })}
            <Home className="w-3.5 h-3.5 text-[#ffe5a3] absolute -right-2 -top-0.5 fill-[#121629]" />
          </div>
        </div>
      )}

      {/* Right: Score, Bones, Audio & Pause controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {!showActiveStats && (
          <div
            className="flex items-center gap-1.5 text-xs sm:text-sm font-mono font-bold tabular-nums text-[#ffe9a8] pr-1"
            title="Khúc xương đang có"
          >
            <Bone className="w-4 h-4" />
            <span>{hud.boneCurrency.toLocaleString('vi-VN')}</span>
          </div>
        )}
        {showActiveStats && (
          <div className="flex items-center gap-2.5 sm:gap-3.5 text-xs sm:text-sm font-mono tabular-nums">
            <span className="flex items-center gap-1 text-[#ffe9a8]" title="Xương nhặt trong lượt">
              <Bone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {hud.bones}
            </span>
            <span className="text-[#f4ede1] font-bold">
              {hud.score.toLocaleString('vi-VN')}
            </span>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={hud.musicEnabled ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
            title={hud.musicEnabled ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
            className={`h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center border border-[#323a61] bg-[#1b213d] hover:bg-[#252d52] transition-colors cursor-pointer ${
              hud.musicEnabled ? 'text-[#ffe5a3]' : 'text-[#667094]'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleSfx}
            aria-label={hud.sfxEnabled ? 'Tắt hiệu ứng âm thanh' : 'Bật hiệu ứng âm thanh'}
            title={hud.sfxEnabled ? 'Tắt hiệu ứng âm thanh' : 'Bật hiệu ứng âm thanh'}
            className={`h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center border border-[#323a61] bg-[#1b213d] hover:bg-[#252d52] transition-colors cursor-pointer ${
              hud.sfxEnabled ? 'text-[#a3e0ff]' : 'text-[#667094]'
            }`}
          >
            {hud.sfxEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          {(hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED') && (
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={hud.gameState === 'PAUSED' ? 'Tiếp tục' : 'Tạm dừng'}
              title={hud.gameState === 'PAUSED' ? 'Tiếp tục (P)' : 'Tạm dừng (P)'}
              className="h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center border border-[#323a61] bg-[#1b213d] hover:bg-[#252d52] text-[#f4ede1] transition-colors cursor-pointer"
            >
              {hud.gameState === 'PAUSED' ? (
                <Play className="w-4 h-4" />
              ) : (
                <Pause className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
