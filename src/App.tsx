import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { GameHud } from './components/GameHud';
import {
  GameOverOverlay,
  GuideOverlay,
  PauseOverlay,
  TitleOverlay,
  VictoryOverlay,
} from './components/GameOverlays';
import { ShopModal } from './components/ShopModal';
import {
  CAMERA_VIEWS,
  DEFAULT_STATS,
  DIFFICULTIES,
  TOTAL_DISTANCE_METERS,
} from './game/constants';
import { HuskyGameEngine } from './game/engine';
import type { ShopCategory } from './game/shop';
import type { CameraViewId, DifficultyId, HudSnapshot, SavedStats } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'TITLE_MENU',
  score: 0,
  bestScore: 0,
  bones: 0,
  boneCurrency: 0,
  earnedBonesLastRun: 0,
  fish: 0,
  hearts: 3,
  maxHearts: 3,
  distanceMeters: 0,
  totalDistanceMeters: TOTAL_DISTANCE_METERS,
  progress: 0,
  stageIndex: 0,
  stageName: 'Chặng 1 · Công Viên Lá Vàng',
  stageShortName: 'Công viên',
  barkReadyRatio: 1,
  biteReadyRatio: 1,
  turboRemaining: 0,
  combo: 0,
  elapsedSec: 0,
  bittenCount: 0,
  scaredCount: 0,
  difficulty: 'classic',
  musicEnabled: true,
  sfxEnabled: true,
  isNewRecord: false,
  stageBannerText: null,
  homeReached: false,
  canBiteTarget: false,
  isDucking: false,
  duckRemainingSec: 3.5,
  cameraView: 'behind',
  preferredCamera: 'auto',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<HuskyGameEngine | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [savedStats, setSavedStats] = useState<SavedStats>(DEFAULT_STATS);
  const [showGuide, setShowGuide] = useState(false);
  const [isFirstVisitGuide, setIsFirstVisitGuide] = useState(false);
  const [showShop, setShowShop] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new HuskyGameEngine(canvas, (snapshot) => {
      setHud(snapshot);
      if (
        snapshot.gameState === 'VICTORY' ||
        snapshot.gameState === 'GAME_OVER' ||
        snapshot.gameState === 'TITLE_MENU'
      ) {
        if (engineRef.current) {
          setSavedStats(engineRef.current.getStats());
        }
      }
    });
    engineRef.current = engine;
    const initialStats = engine.getStats();
    setSavedStats(initialStats);
    if (!initialStats.hasSeenGuide) {
      setIsFirstVisitGuide(true);
      setShowGuide(true);
    }
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Keyboard controls for 3rd-person lanes + Jump + Duck + Bite + Bark
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      if (e.repeat) return;

      if (showShop) {
        if (e.code === 'Escape') {
          setShowShop(false);
        }
        return;
      }

      if (showGuide) {
        if (e.code === 'Escape' || e.code === 'Enter') {
          engine.markGuideSeen();
          setShowGuide(false);
          setIsFirstVisitGuide(false);
        }
        return;
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        engine.moveLeft();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        engine.moveRight();
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (hud.gameState === 'TITLE_MENU') {
          engine.startGame();
        } else {
          engine.pressJump();
        }
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        engine.setDuck(true);
      } else if (
        e.code === 'KeyF' ||
        e.code === 'KeyZ' ||
        e.code === 'KeyE' ||
        e.code === 'KeyJ'
      ) {
        engine.triggerBite();
      } else if (
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.code === 'KeyX'
      ) {
        engine.triggerBark();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        engine.togglePause();
      } else if (e.code === 'Enter') {
        if (
          hud.gameState === 'TITLE_MENU' ||
          hud.gameState === 'GAME_OVER' ||
          hud.gameState === 'VICTORY'
        ) {
          engine.startGame();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        engine.setDuck(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [hud.gameState, showGuide, showShop]);

  const handleCloseGuide = () => {
    engineRef.current?.markGuideSeen();
    setSavedStats((prev) => ({ ...prev, hasSeenGuide: true }));
    setShowGuide(false);
    setIsFirstVisitGuide(false);
  };

  const handleOpenGuide = () => {
    setIsFirstVisitGuide(false);
    setShowGuide(true);
  };

  const handleOpenShop = () => {
    if (engineRef.current) setSavedStats(engineRef.current.getStats());
    setShowShop(true);
  };

  const handleBuyAndEquip = (category: ShopCategory, id: string, price: number): boolean => {
    const engine = engineRef.current;
    if (!engine) return false;
    const ok = engine.buyAndEquipItem(category, id, price);
    setSavedStats(engine.getStats());
    return ok;
  };

  const handleEquip = (category: ShopCategory, id: string): void => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.equipItem(category, id);
    setSavedStats(engine.getStats());
  };

  const handleRollGacha = () => {
    const engine = engineRef.current;
    if (!engine) return { ok: false as const, reason: 'no_bones' as const };
    const res = engine.rollGacha();
    setSavedStats(engine.getStats());
    return res;
  };

  const handleStart = () => {
    engineRef.current?.markGuideSeen();
    setShowGuide(false);
    setShowShop(false);
    setIsFirstVisitGuide(false);
    engineRef.current?.startGame();
  };
  const handleTogglePause = () => engineRef.current?.togglePause();
  const handleReturnTitle = () => engineRef.current?.returnToTitle();
  const handleSelectDifficulty = (diff: DifficultyId) => {
    engineRef.current?.setDifficulty(diff);
    setSavedStats((prev) => ({ ...prev, difficulty: diff }));
  };
  const handleSelectCamera = (cam: CameraViewId | 'auto') => {
    engineRef.current?.setPreferredCamera(cam);
    setSavedStats((prev) => ({ ...prev, preferredCamera: cam }));
  };
  const handleToggleMusic = () => engineRef.current?.toggleMusic();
  const handleToggleSfx = () => engineRef.current?.toggleSfx();

  // Swipe gestures on canvas for intuitive mobile steering
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || hud.gameState !== 'PLAYING') return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (Math.max(absX, absY) < 18) {
      // Quick tap bites!
      engineRef.current?.triggerBite();
      return;
    }
    if (absX > absY) {
      if (dx < 0) engineRef.current?.moveLeft();
      else engineRef.current?.moveRight();
    } else {
      if (dy < 0) engineRef.current?.pressJump();
      else engineRef.current?.setDuck(true);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#121629] text-[#f4ede1] flex flex-col justify-between overflow-hidden">
      <GameHud
        hud={hud}
        onTogglePause={handleTogglePause}
        onToggleMusic={handleToggleMusic}
        onToggleSfx={handleToggleSfx}
      />

      <main className="flex-1 flex flex-col items-center justify-center px-3 sm:px-6 py-1 sm:py-2 min-h-0">
        <div className="relative w-full max-w-[1024px] aspect-video pixel-frame bg-[#0c0f1d] overflow-hidden">
          <canvas
            ref={canvasRef}
            className="pixel-canvas block w-full h-full cursor-pointer"
            onPointerDown={(e) => {
              if (hud.gameState === 'PLAYING' && e.pointerType === 'mouse' && e.button === 0) {
                engineRef.current?.triggerBite();
              }
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          />

          {/* Compact mobile progress strip */}
          {hud.gameState === 'PLAYING' && (
            <div className="md:hidden absolute top-0 left-0 right-0 h-1 bg-[#10152a]/70 pointer-events-none">
              <div
                className="h-full bg-[#f0b956] transition-[width] duration-150"
                style={{ width: `${Math.round(hud.progress * 100)}%` }}
              />
            </div>
          )}

          {/* Subtle prompt when a cat/bird is right in bite range */}
          {hud.gameState === 'PLAYING' && hud.canBiteTarget && (
            <div className="absolute bottom-2.5 right-3 pointer-events-none text-xs font-mono font-bold text-[#ffe066] drop-shadow-[0_2px_0_#0c0f1d]">
              Cắn ngay! [F]
            </div>
          )}

          {/* Sitting timer indicator */}
          {hud.gameState === 'PLAYING' && hud.isDucking && (
            <div className="absolute bottom-2.5 right-3 pointer-events-none text-[11px] sm:text-xs font-mono font-bold text-[#ffd89c] drop-shadow-[0_2px_0_#0c0f1d]">
              Đang ngồi · {hud.duckRemainingSec.toFixed(1)}s
            </div>
          )}

          {/* Turbo Scarf indicator */}
          {hud.gameState === 'PLAYING' && hud.turboRemaining > 0 && (
            <div className="absolute bottom-2.5 left-3 pointer-events-none text-[11px] sm:text-xs font-mono font-bold text-[#ffe484] drop-shadow-[0_2px_0_#0c0f1d]">
              Siêu tốc · {hud.turboRemaining.toFixed(1)}s
            </div>
          )}

          {hud.gameState === 'TITLE_MENU' && !showGuide && !showShop && (
            <TitleOverlay
              difficulty={hud.difficulty}
              activeCamera={hud.cameraView}
              preferredCamera={hud.preferredCamera}
              stats={savedStats}
              onSelectDifficulty={handleSelectDifficulty}
              onSelectCamera={handleSelectCamera}
              onStart={handleStart}
              onOpenGuide={handleOpenGuide}
              onOpenShop={handleOpenShop}
            />
          )}

          {showGuide && (
            <GuideOverlay
              isFirstVisit={isFirstVisitGuide}
              onClose={handleCloseGuide}
              onStartNow={handleStart}
            />
          )}

          {hud.gameState === 'PAUSED' && (
            <PauseOverlay
              hud={hud}
              onResume={handleTogglePause}
              onRestart={handleStart}
              onHome={handleReturnTitle}
              onSelectCamera={handleSelectCamera}
            />
          )}

          {hud.gameState === 'GAME_OVER' && (
            <GameOverOverlay
              hud={hud}
              onRestart={handleStart}
              onHome={handleReturnTitle}
            />
          )}

          {hud.gameState === 'VICTORY' && (
            <VictoryOverlay
              hud={hud}
              stats={savedStats}
              onRestart={handleStart}
              onHome={handleReturnTitle}
            />
          )}
        </div>

        {/* Touch controls for mobile / tablet viewports */}
        {hud.gameState === 'PLAYING' && (
          <div className="flex md:hidden items-center justify-between gap-2 w-full max-w-[1024px] mt-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Sang trái"
                onPointerDown={() => engineRef.current?.moveLeft()}
                className="pixel-btn h-11 w-11 flex items-center justify-center bg-[#2a3357] text-[#f4ede1]"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Sang phải"
                onPointerDown={() => engineRef.current?.moveRight()}
                className="pixel-btn h-11 w-11 flex items-center justify-center bg-[#2a3357] text-[#f4ede1]"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onPointerDown={() => engineRef.current?.setDuck(true)}
                onPointerUp={() => engineRef.current?.setDuck(false)}
                className="pixel-btn h-11 px-3 bg-[#2a3357] text-[#f4ede1] text-xs font-bold whitespace-nowrap"
              >
                Trượt
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={hud.isDucking}
                onPointerDown={() => engineRef.current?.triggerBite()}
                className={`pixel-btn h-11 px-4 text-xs font-bold whitespace-nowrap ${
                  hud.isDucking
                    ? 'bg-[#2a314f] text-[#727ba0] opacity-70 cursor-not-allowed'
                    : hud.canBiteTarget
                      ? 'bg-[#ffcb47] text-[#1a1524]'
                      : 'bg-[#e8a848] text-[#1a1524]'
                }`}
              >
                Cắn!
              </button>
              <button
                type="button"
                onPointerDown={() => engineRef.current?.triggerBark()}
                className="pixel-btn h-11 px-3 bg-[#364f78] text-[#e8f5ff] text-xs font-bold whitespace-nowrap"
              >
                Gâu
              </button>
              <button
                type="button"
                onPointerDown={() => engineRef.current?.pressJump()}
                className="pixel-btn h-11 px-4 bg-[#e86348] text-[#fff8ee] text-xs font-bold whitespace-nowrap"
              >
                Nhảy
              </button>
            </div>
          </div>
        )}
      </main>

      {showShop && (
        <ShopModal
          stats={savedStats}
          onBuyAndEquip={handleBuyAndEquip}
          onEquip={handleEquip}
          onRollGacha={handleRollGacha}
          onClose={() => setShowShop(false)}
        />
      )}

      <footer className="hidden md:flex items-center justify-center gap-5 px-4 pb-3 pt-1 text-xs text-[#9aa5c7] flex-wrap">
        <span>
          <kbd className="font-mono text-[#e5e9f5] px-1.5 py-0.5 bg-[#1b213d] border border-[#323a61]">
            ← / →
          </kbd>{' '}
          Chuyển làn
        </span>
        <span>
          <kbd className="font-mono text-[#e5e9f5] px-1.5 py-0.5 bg-[#1b213d] border border-[#323a61]">
            Space / ↑
          </kbd>{' '}
          Nhảy
        </span>
        <span>
          <kbd className="font-mono text-[#e5e9f5] px-1.5 py-0.5 bg-[#1b213d] border border-[#323a61]">
            ↓ / S
          </kbd>{' '}
          Trượt
        </span>
        <span>
          <kbd className="font-mono text-[#ffe066] px-1.5 py-0.5 bg-[#1b213d] border border-[#5a4a2c]">
            F / Click
          </kbd>{' '}
          Cắn chim &amp; mèo
        </span>
        <span>
          <kbd className="font-mono text-[#e5e9f5] px-1.5 py-0.5 bg-[#1b213d] border border-[#323a61]">
            X / Shift
          </kbd>{' '}
          Sủa gâu
        </span>
        <span className="text-[#7882a6]">
          {CAMERA_VIEWS[hud.cameraView].shortLabel} · {DIFFICULTIES[hud.difficulty].label}
        </span>
      </footer>
    </div>
  );
}
