import { RetroAudio } from './audio';
import {
  BITE_MAX_Z,
  BITE_MIN_Z,
  CAMERA_VIEWS,
  CANVAS_H,
  CANVAS_W,
  DEFAULT_STATS,
  DIFFICULTIES,
  HORIZON_Y,
  HUSKY_Z,
  PHYSICS,
  PROJ,
  STORAGE_KEY,
  buildStagesForMap,
} from './constants';
import {
  GACHA_PRICE,
  computeBoneReward,
  getMapDef,
  rollRandomItem,
} from './shop';
import type { GachaReward, ShopCategory } from './shop';
import {
  drawBenchScaled,
  drawBirdFrontScaled,
  drawBiteSlash,
  drawBoneScaled,
  drawCatFrontScaled,
  drawCloud,
  drawConeScaled,
  drawCozyHomeFrontScaled,
  drawCrateScaled,
  drawFishScaled,
  drawHeartScaled,
  drawHedgehogFrontScaled,
  drawHuskyBack,
  drawHuskyFirstPerson,
  drawHuskySide,
  drawHuskyTopDown,
  drawPixelHeartSmall,
  drawPuddleScaled,
  drawRoadsideProp,
  drawScarfScaled,
  drawSnowmanScaled,
  drawTopDownHome,
  drawTopDownObstacle,
  drawTopDownSideProp,
} from './sprites';
import type {
  BarkWave,
  BiomeConfig,
  BiteSlash,
  CameraViewId,
  DifficultyId,
  DogBreedId,
  FloatingText,
  GameState,
  HudSnapshot,
  Lane,
  MapId,
  OutfitId,
  Particle,
  RoadCollectible,
  RoadObstacle,
  SavedStats,
  WeatherMote,
} from './types';

function loadStats(): SavedStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as Partial<SavedStats>;
    const ownedBreeds: DogBreedId[] = Array.isArray(parsed.ownedBreeds) && parsed.ownedBreeds.length > 0
      ? parsed.ownedBreeds
      : ['husky'];
    const ownedOutfits: OutfitId[] = Array.isArray(parsed.ownedOutfits) && parsed.ownedOutfits.length > 0
      ? parsed.ownedOutfits
      : ['red_scarf'];
    const ownedMaps: MapId[] = Array.isArray(parsed.ownedMaps) && parsed.ownedMaps.length > 0
      ? parsed.ownedMaps
      : ['classic_journey'];
    if (!ownedBreeds.includes('husky')) ownedBreeds.unshift('husky');
    if (!ownedOutfits.includes('red_scarf')) ownedOutfits.unshift('red_scarf');
    if (!ownedMaps.includes('classic_journey')) ownedMaps.unshift('classic_journey');

    return {
      ...DEFAULT_STATS,
      ...parsed,
      difficulty:
        parsed.difficulty && parsed.difficulty in DIFFICULTIES
          ? parsed.difficulty
          : 'classic',
      boneCurrency:
        typeof parsed.boneCurrency === 'number' && Number.isFinite(parsed.boneCurrency)
          ? Math.max(0, Math.floor(parsed.boneCurrency))
          : 0,
      ownedBreeds,
      ownedOutfits,
      ownedMaps,
      equippedBreed:
        parsed.equippedBreed && ownedBreeds.includes(parsed.equippedBreed)
          ? parsed.equippedBreed
          : 'husky',
      equippedOutfit:
        parsed.equippedOutfit && ownedOutfits.includes(parsed.equippedOutfit)
          ? parsed.equippedOutfit
          : 'red_scarf',
      equippedMap:
        parsed.equippedMap && ownedMaps.includes(parsed.equippedMap)
          ? parsed.equippedMap
          : 'classic_journey',
      preferredCamera:
        parsed.preferredCamera &&
        (parsed.preferredCamera === 'auto' || parsed.preferredCamera in CAMERA_VIEWS)
          ? parsed.preferredCamera
          : 'auto',
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

function saveStats(stats: SavedStats): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const bl = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r},${g},${bl})`;
}

interface ProjectedPoint {
  x: number;
  y: number;
  centerX: number;
  roadHalf: number;
  scale: number;
  depth: number;
}

export class HuskyGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio = new RetroAudio();
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private stats: SavedStats;
  private gameState: GameState = 'TITLE_MENU';

  private rafId: number | null = null;
  private lastTs = 0;
  private globalTime = 0;
  private hudEmitAccum = 0;

  // World & progression
  private roadScroll = 0;
  private roadCurve = 0;
  private targetCurve = 0;
  private curveTimer = 4;
  private distanceMeters = 0;
  private stageIndex = 0;
  private prevBiomeIndex = 0;
  private biomeBlend = 1;
  private stageBannerText: string | null = null;
  private stageBannerTimer = 0;
  private activeStages: BiomeConfig[] = [];
  private totalDistanceMeters = 940;

  // Run stats
  private score = 0;
  private bones = 0;
  private earnedBonesLastRun = 0;
  private fish = 0;
  private hearts = 3;
  private maxHearts = 3;
  private combo = 0;
  private comboTimer = 0;
  private bittenCount = 0;
  private scaredCount = 0;
  private elapsedSec = 0;
  private isNewRecord = false;
  private canBiteTarget = false;

  // Husky 3rd-person state
  private targetLane: Lane = 0;
  private lanePos = 0; // smoothly lerps toward targetLane (-1..1)
  private lean = 0;
  private jumpHeight = 0;
  private jumpVy = 0;
  private jumpsRemaining = 2;
  private duckTimer = 0;
  private duckHeld = false;
  private duckElapsed = 0;
  private duckLockUntilRelease = false;
  private runPhase = 0;
  private biteTimer = 0;
  private biteCooldown = 0;
  private barkTimer = 0;
  private barkCooldown = 0;
  private invincibleTimer = 0;
  private turboTimer = 0;
  private hitStopTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private dustAccum = 0;

  // Home finale cutscene
  private homeApproaching = false;
  private homeZ = 1.0;
  private homeReached = false;
  private victoryDelayTimer = 0;
  private victoryHeartTimer = 0;

  // Entities
  private nextId = 1;
  private obstacles: RoadObstacle[] = [];
  private collectibles: RoadCollectible[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private barkWaves: BarkWave[] = [];
  private biteSlashes: BiteSlash[] = [];
  private weather: WeatherMote[] = [];
  private stars: Array<{ x: number; y: number; size: number; phase: number }> = [];
  private props: Array<{ side: -1 | 1; z: number; variant: number }> = [];

  private spawnTimer = 1.0;
  private collectTimer = 0.65;
  private heartSpawnCooldown = 14;
  private scarfSpawnCooldown = 22;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void
  ) {
    this.canvas = canvas;
    this.canvas.width = CANVAS_W;
    this.canvas.height = CANVAS_H;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D context');
    }
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;
    this.onHudUpdate = onHudUpdate;

    this.stats = loadStats();
    this.syncMapStages();
    this.maxHearts = DIFFICULTIES[this.stats.difficulty].maxHearts;
    this.hearts = this.maxHearts;
    this.audio.setMusicEnabled(this.stats.musicEnabled);
    this.audio.setSfxEnabled(this.stats.sfxEnabled);

    this.initStars();
    this.initProps();
    this.initWeather(this.activeStages[0].weather);
    this.emitHud(true);
  }

  private syncMapStages(): void {
    const mapDef = getMapDef(this.stats.equippedMap);
    this.activeStages = buildStagesForMap(mapDef.biomeIds);
    this.totalDistanceMeters = this.activeStages.reduce((sum, s) => sum + s.distanceMeters, 0);
  }

  public getActiveCamera(): CameraViewId {
    if (this.stats.preferredCamera && this.stats.preferredCamera !== 'auto') {
      return this.stats.preferredCamera;
    }
    return getMapDef(this.stats.equippedMap).defaultCamera;
  }

  private isSideView(): boolean {
    const cam = this.getActiveCamera();
    return cam === 'side_left' || cam === 'side_right';
  }

  private initStars(): void {
    this.stars = [];
    for (let i = 0; i < 46; i++) {
      this.stars.push({
        x: Math.floor((i * 97 + 19) % CANVAS_W),
        y: Math.floor((i * 41 + 9) % (HORIZON_Y - 12)),
        size: i % 5 === 0 ? 2 : 1,
        phase: i * 0.7,
      });
    }
  }

  private initProps(): void {
    this.props = [];
    for (let i = 0; i < 12; i++) {
      const z = i / 12 + 0.04;
      this.props.push({ side: -1, z, variant: i % 3 });
      this.props.push({ side: 1, z, variant: (i + 1) % 3 });
    }
  }

  private initWeather(mode: BiomeConfig['weather']): void {
    this.weather = [];
    const count = mode === 'snow' ? 48 : mode === 'leaves' ? 18 : mode === 'fireflies' ? 20 : 12;
    for (let i = 0; i < count; i++) {
      this.weather.push(
        this.createWeatherMote(
          mode,
          Math.random() * CANVAS_W,
          Math.random() * (CANVAS_H - 30)
        )
      );
    }
  }

  private createWeatherMote(mode: BiomeConfig['weather'], x: number, y: number): WeatherMote {
    if (mode === 'leaves') {
      const palette = ['#e87d35', '#f2b84b', '#cc4a35', '#d99838'];
      return {
        x,
        y,
        vx: -18 - Math.random() * 20,
        vy: 18 + Math.random() * 20,
        size: Math.random() > 0.5 ? 3 : 2,
        phase: Math.random() * Math.PI * 2,
        color: palette[Math.floor(Math.random() * palette.length)],
      };
    }
    if (mode === 'fireflies') {
      return {
        x,
        y: HORIZON_Y - 10 + Math.random() * 140,
        vx: (Math.random() - 0.5) * 16,
        vy: (Math.random() - 0.5) * 14,
        size: 2,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() > 0.35 ? '#ffe88a' : '#ffbf69',
      };
    }
    if (mode === 'snow') {
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 24,
        vy: 28 + Math.random() * 28,
        size: Math.random() > 0.65 ? 2 : 1,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() > 0.25 ? '#ffffff' : '#d2e6f7',
      };
    }
    if (mode === 'sand') {
      return {
        x,
        y: HORIZON_Y + Math.random() * 140,
        vx: -48 - Math.random() * 34,
        vy: 8 + Math.random() * 14,
        size: 2,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() > 0.4 ? '#ffe099' : '#e0a963',
      };
    }
    return {
      x,
      y: HORIZON_Y - 12 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 10,
      vy: (Math.random() - 0.5) * 8,
      size: 1,
      phase: Math.random() * Math.PI * 2,
      color: '#ffeaa1',
    };
  }

  private project(lanePos: number, z: number): ProjectedPoint {
    const cam = this.getActiveCamera();
    if (cam === 'side_right' || cam === 'side_left') {
      const dir = cam === 'side_right' ? 1 : -1;
      const anchorX = cam === 'side_right' ? 116 : 364;
      const groundY = 224;
      const t = (z - HUSKY_Z) / 0.85;
      const x = anchorX + dir * t * 380;
      return { x, y: groundY, centerX: CANVAS_W / 2, roadHalf: 180, scale: 1.0, depth: 1 - Math.max(0, Math.min(1, z)) };
    }
    if (cam === 'top_down') {
      const groundY = 216;
      const t = (z - HUSKY_Z) / (0.98 - HUSKY_Z);
      const y = groundY - t * 224;
      const x = CANVAS_W / 2 + lanePos * 74;
      return { x, y, centerX: CANVAS_W / 2, roadHalf: 118, scale: 1.0, depth: 1 - Math.max(0, Math.min(1, z)) };
    }

    const safeZ = Math.max(-0.08, z);
    const isFP = cam === 'first_person';
    const camK = isFP ? 6.1 : PROJ.camK;
    const roadBottom = isFP ? 210 : PROJ.roadHalfBottom;
    const roadTop = isFP ? 16 : PROJ.roadHalfTop;
    const horizon = isFP ? HORIZON_Y - 12 : HORIZON_Y;

    const depth = 1 / (1 + safeZ * camK);
    const y = horizon + (CANVAS_H - horizon) * depth;
    const roadHalf = roadTop + (roadBottom - roadTop) * depth;
    const curveOffset = this.roadCurve * safeZ * safeZ * 92;
    const centerX = CANVAS_W / 2 + curveOffset;
    const x = centerX + lanePos * roadHalf * PROJ.laneSpacingFactor;
    const scale = Math.max(0.14, depth * (isFP ? 1.42 : 1.18));
    return { x, y, centerX, roadHalf, scale, depth };
  }

  private getHuskyPoint(): ProjectedPoint {
    const cam = this.getActiveCamera();
    if (cam === 'side_right' || cam === 'side_left') {
      const anchorX = cam === 'side_right' ? 116 : 364;
      return { x: anchorX, y: 224, centerX: CANVAS_W / 2, roadHalf: 180, scale: 1, depth: 1 };
    }
    return this.project(this.lanePos, HUSKY_Z);
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(rawDt, 0.05);
      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.dispose();
  }

  public getStats(): SavedStats {
    return { ...this.stats };
  }

  public setDifficulty(diff: DifficultyId): void {
    this.stats.difficulty = diff;
    saveStats(this.stats);
    this.audio.playUiClick();
    if (this.gameState === 'TITLE_MENU') {
      this.maxHearts = DIFFICULTIES[diff].maxHearts;
      this.hearts = this.maxHearts;
    }
    this.emitHud(true);
  }

  public setPreferredCamera(cam: CameraViewId | 'auto'): void {
    this.stats.preferredCamera = cam;
    saveStats(this.stats);
    this.audio.unlock();
    this.audio.playUiClick();
    if (this.isSideView()) {
      this.targetLane = 0;
      this.lanePos = 0;
      for (const o of this.obstacles) o.lane = 0;
      for (const c of this.collectibles) c.lane = 0;
    }
    this.emitHud(true);
  }

  public markGuideSeen(): void {
    if (this.stats.hasSeenGuide) return;
    this.stats.hasSeenGuide = true;
    saveStats(this.stats);
  }

  public buyAndEquipItem(category: ShopCategory, id: string, price: number): boolean {
    if (this.stats.boneCurrency < price) return false;
    let alreadyOwned = false;
    if (category === 'breed') {
      alreadyOwned = this.stats.ownedBreeds.includes(id as DogBreedId);
      if (!alreadyOwned) {
        this.stats.boneCurrency -= price;
        this.stats.ownedBreeds = [...this.stats.ownedBreeds, id as DogBreedId];
      }
      this.stats.equippedBreed = id as DogBreedId;
    } else if (category === 'outfit') {
      alreadyOwned = this.stats.ownedOutfits.includes(id as OutfitId);
      if (!alreadyOwned) {
        this.stats.boneCurrency -= price;
        this.stats.ownedOutfits = [...this.stats.ownedOutfits, id as OutfitId];
      }
      this.stats.equippedOutfit = id as OutfitId;
    } else {
      alreadyOwned = this.stats.ownedMaps.includes(id as MapId);
      if (!alreadyOwned) {
        this.stats.boneCurrency -= price;
        this.stats.ownedMaps = [...this.stats.ownedMaps, id as MapId];
      }
      this.stats.equippedMap = id as MapId;
      this.syncMapStages();
      if (this.gameState === 'TITLE_MENU') {
        this.stageIndex = 0;
        this.prevBiomeIndex = 0;
        this.biomeBlend = 1;
        this.initWeather(this.activeStages[0].weather);
      }
    }
    saveStats(this.stats);
    this.audio.unlock();
    if (alreadyOwned) this.audio.playUiClick();
    else this.audio.playBuy();
    this.emitHud(true);
    return true;
  }

  public equipItem(category: ShopCategory, id: string): void {
    if (category === 'breed' && this.stats.ownedBreeds.includes(id as DogBreedId)) {
      this.stats.equippedBreed = id as DogBreedId;
    } else if (category === 'outfit' && this.stats.ownedOutfits.includes(id as OutfitId)) {
      this.stats.equippedOutfit = id as OutfitId;
    } else if (category === 'map' && this.stats.ownedMaps.includes(id as MapId)) {
      this.stats.equippedMap = id as MapId;
      this.syncMapStages();
      if (this.gameState === 'TITLE_MENU') {
        this.stageIndex = 0;
        this.prevBiomeIndex = 0;
        this.biomeBlend = 1;
        this.initWeather(this.activeStages[0].weather);
      }
    }
    saveStats(this.stats);
    this.audio.unlock();
    this.audio.playUiClick();
    this.emitHud(true);
  }

  public rollGacha(): { ok: boolean; reason?: 'no_bones' | 'all_owned'; reward?: GachaReward } {
    if (this.stats.boneCurrency < GACHA_PRICE) {
      return { ok: false, reason: 'no_bones' };
    }
    const reward = rollRandomItem(this.stats);
    if (!reward) {
      return { ok: false, reason: 'all_owned' };
    }

    this.stats.boneCurrency -= GACHA_PRICE;
    if (reward.category === 'breed') {
      this.stats.ownedBreeds = [...this.stats.ownedBreeds, reward.id as DogBreedId];
      this.stats.equippedBreed = reward.id as DogBreedId;
    } else if (reward.category === 'outfit') {
      this.stats.ownedOutfits = [...this.stats.ownedOutfits, reward.id as OutfitId];
      this.stats.equippedOutfit = reward.id as OutfitId;
    } else {
      this.stats.ownedMaps = [...this.stats.ownedMaps, reward.id as MapId];
      this.stats.equippedMap = reward.id as MapId;
      this.syncMapStages();
      if (this.gameState === 'TITLE_MENU') {
        this.stageIndex = 0;
        this.prevBiomeIndex = 0;
        this.biomeBlend = 1;
        this.initWeather(this.activeStages[0].weather);
      }
    }

    saveStats(this.stats);
    this.audio.unlock();
    this.audio.playGachaReveal(reward.rarity !== 'common');
    this.emitHud(true);
    return { ok: true, reward };
  }

  public toggleMusic(): void {
    this.stats.musicEnabled = !this.stats.musicEnabled;
    saveStats(this.stats);
    this.audio.unlock();
    this.audio.setMusicEnabled(this.stats.musicEnabled);
    this.audio.playUiClick();
    this.emitHud(true);
  }

  public toggleSfx(): void {
    this.stats.sfxEnabled = !this.stats.sfxEnabled;
    saveStats(this.stats);
    this.audio.unlock();
    this.audio.setSfxEnabled(this.stats.sfxEnabled);
    if (this.stats.sfxEnabled) {
      this.audio.playUiClick();
    }
    this.emitHud(true);
  }

  public startGame(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    const diff = DIFFICULTIES[this.stats.difficulty];

    this.syncMapStages();
    this.gameState = 'PLAYING';
    this.score = 0;
    this.bones = 0;
    this.earnedBonesLastRun = 0;
    this.fish = 0;
    this.maxHearts = diff.maxHearts;
    this.hearts = this.maxHearts;
    this.combo = 0;
    this.comboTimer = 0;
    this.bittenCount = 0;
    this.scaredCount = 0;
    this.elapsedSec = 0;
    this.isNewRecord = false;
    this.canBiteTarget = false;

    this.distanceMeters = 0;
    this.stageIndex = 0;
    this.prevBiomeIndex = 0;
    this.biomeBlend = 1;
    this.stageBannerText = `${this.activeStages[0].name} · ${CAMERA_VIEWS[this.getActiveCamera()].shortLabel}`;
    this.stageBannerTimer = 2.8;
    this.roadCurve = 0;
    this.targetCurve = 0;
    this.curveTimer = 4;

    this.targetLane = 0;
    this.lanePos = 0;
    this.lean = 0;
    this.jumpHeight = 0;
    this.jumpVy = 0;
    this.jumpsRemaining = 2;
    this.duckTimer = 0;
    this.duckHeld = false;
    this.duckElapsed = 0;
    this.duckLockUntilRelease = false;
    this.biteTimer = 0;
    this.biteCooldown = 0;
    this.barkTimer = 0;
    this.barkCooldown = 0;
    this.invincibleTimer = 0;
    this.turboTimer = 0;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;

    this.homeApproaching = false;
    this.homeZ = 1.0;
    this.homeReached = false;
    this.victoryDelayTimer = 0;
    this.victoryHeartTimer = 0;

    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.barkWaves = [];
    this.biteSlashes = [];
    this.spawnTimer = 0.85;
    this.collectTimer = 0.5;
    this.heartSpawnCooldown = 14;
    this.scarfSpawnCooldown = 20;

    // Give player an immediate friendly stray cat / crow to experience biting!
    this.obstacles.push(this.makeObstacle('cat', 0, 0.92));

    this.initWeather(this.activeStages[0].weather);
    this.audio.setBiome(this.activeStages[0].id);
    this.audio.startMusic();
    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      this.audio.setMusicEnabled(false);
      this.audio.playUiClick();
      this.emitHud(true);
    } else if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      this.audio.setMusicEnabled(this.stats.musicEnabled);
      this.audio.playUiClick();
      this.emitHud(true);
    }
  }

  public returnToTitle(): void {
    this.audio.playUiClick();
    this.gameState = 'TITLE_MENU';
    this.stageIndex = 0;
    this.prevBiomeIndex = 0;
    this.biomeBlend = 1;
    this.roadCurve = 0;
    this.targetCurve = 0;
    this.obstacles = [];
    this.collectibles = [];
    this.barkWaves = [];
    this.biteSlashes = [];
    this.floatingTexts = [];
    this.homeApproaching = false;
    this.homeReached = false;
    this.targetLane = 0;
    this.lanePos = 0;
    this.lean = 0;
    this.jumpHeight = 0;
    this.jumpVy = 0;
    this.duckTimer = 0;
    this.duckHeld = false;
    this.duckElapsed = 0;
    this.duckLockUntilRelease = false;
    this.turboTimer = 0;
    this.invincibleTimer = 0;
    this.canBiteTarget = false;
    this.initWeather('leaves');
    this.audio.stopMusic();
    this.audio.setMusicEnabled(this.stats.musicEnabled);
    this.emitHud(true);
  }

  // ==================== PLAYER INPUTS ====================

  public moveLeft(): void {
    if (this.gameState !== 'PLAYING' || this.homeReached) return;
    if (this.targetLane > -1) {
      this.audio.unlock();
      this.targetLane = (this.targetLane - 1) as Lane;
      this.audio.playLaneSwitch();
    }
  }

  public moveRight(): void {
    if (this.gameState !== 'PLAYING' || this.homeReached) return;
    if (this.targetLane < 1) {
      this.audio.unlock();
      this.targetLane = (this.targetLane + 1) as Lane;
      this.audio.playLaneSwitch();
    }
  }

  public pressJump(): void {
    if (this.gameState !== 'PLAYING' || this.homeReached) return;
    this.audio.unlock();
    if (this.jumpHeight <= 2) {
      this.jumpVy = -PHYSICS.jumpVelocity;
      this.jumpsRemaining = 1;
      this.duckHeld = false;
      this.duckTimer = 0;
      this.audio.playJump();
      const hp = this.project(this.lanePos, HUSKY_Z);
      this.burstParticles(hp.x, hp.y - 2, '#f0e7d8', 5, 65);
    } else if (this.jumpsRemaining > 0) {
      this.jumpVy = -PHYSICS.doubleJumpVelocity;
      this.jumpsRemaining -= 1;
      this.audio.playDoubleJump();
      const hp = this.project(this.lanePos, HUSKY_Z);
      this.burstParticles(hp.x, hp.y - this.jumpHeight, '#ffffff', 7, 85);
    }
  }

  private isDuckingNow(): boolean {
    return (
      this.gameState === 'PLAYING' &&
      !this.homeReached &&
      (this.duckHeld || this.duckTimer > 0) &&
      !this.duckLockUntilRelease
    );
  }

  public setDuck(active: boolean): void {
    if (this.gameState !== 'PLAYING') {
      this.duckHeld = false;
      this.duckTimer = 0;
      this.duckElapsed = 0;
      this.duckLockUntilRelease = false;
      return;
    }
    if (!active) {
      this.duckHeld = false;
      this.duckLockUntilRelease = false;
      return;
    }
    if (this.duckLockUntilRelease) {
      return;
    }
    if (!this.duckHeld && this.duckTimer <= 0) {
      this.duckElapsed = 0;
    }
    this.duckHeld = true;
    this.duckTimer = PHYSICS.duckDuration;
    if (this.jumpHeight > 0) {
      this.jumpVy = Math.min(this.jumpVy, -360); // quick drop
    }
  }

  public triggerBite(): void {
    if (this.gameState !== 'PLAYING' || this.homeApproaching) return;
    if (this.isDuckingNow()) return; // Không thể cắn khi đang ngồi
    if (this.biteCooldown > 0) return;

    this.audio.unlock();
    this.audio.playBite();
    this.biteTimer = PHYSICS.biteDuration;
    this.biteCooldown = PHYSICS.biteCooldown;

    const cam = this.getActiveCamera();
    const isSide = this.isSideView();
    const hp = this.getHuskyPoint();
    const biteX =
      cam === 'side_right'
        ? hp.x + 36
        : cam === 'side_left'
          ? hp.x - 36
          : hp.x;
    const biteY =
      cam === 'top_down'
        ? hp.y - 34
        : cam === 'first_person'
          ? CANVAS_H / 2 + 16
          : isSide
            ? hp.y - 24 - this.jumpHeight * 0.85
            : hp.y - 28 - this.jumpHeight * 0.72;
    let chompedAny = 0;
    const mult = DIFFICULTIES[this.stats.difficulty].scoreMultiplier;

    for (const obs of this.obstacles) {
      if (!obs.biteable || obs.bitten || obs.scared) continue;
      const inDepth = obs.z >= BITE_MIN_Z - 0.035 && obs.z <= BITE_MAX_Z + (isSide ? 0.04 : 0.02);
      const inLane = isSide || Math.abs(obs.lane - this.lanePos) <= 0.85;
      if (!inDepth || !inLane) continue;

      obs.bitten = true;
      obs.flySide = obs.lane === 0 ? (Math.random() > 0.5 ? 1 : -1) : obs.lane;
      obs.flyVy = -195 - Math.random() * 65;
      chompedAny++;
      this.bittenCount++;
      this.combo += 1;
      this.comboTimer = 3.0;

      const basePts =
        obs.kind === 'owl' ? 200 : obs.kind === 'crow' ? 180 : obs.kind === 'cat' ? 160 : 120;
      const pts = Math.round((basePts + Math.min(this.combo - 1, 5) * 20) * mult);
      this.score += pts;

      const op = this.project(obs.lane, obs.z);
      const oy = op.y - obs.heightOffset * op.scale;
      const label =
        obs.kind === 'cat'
          ? `NGOẠM! +${pts}`
          : obs.kind === 'crow' || obs.kind === 'owl'
            ? `CÚP! +${pts}`
            : `BỐP! +${pts}`;

      this.addFloatingText(op.x, oy - 34 * op.scale, label, '#ffe88a');

      const burstColor =
        obs.kind === 'crow'
          ? '#4b5575'
          : obs.kind === 'owl'
            ? '#eef4fa'
            : obs.kind === 'cat'
              ? '#f59c42'
              : '#d9b58f';

      this.burstParticles(
        op.x,
        oy - 14 * op.scale,
        burstColor,
        12,
        125,
        obs.kind === 'crow' || obs.kind === 'owl' ? 'feather' : 'square'
      );

      this.audio.playCritterFlip(
        obs.kind === 'cat'
          ? 'cat'
          : obs.kind === 'crow' || obs.kind === 'owl'
            ? 'bird'
            : 'hedgehog'
      );
    }

    this.biteSlashes.push({
      x: biteX,
      y: biteY,
      life: 0.24,
      maxLife: 0.24,
      hitSuccess: chompedAny > 0,
    });

    if (chompedAny > 0) {
      this.hitStopTimer = 0.045;
      this.shakeTimer = 0.16;
      this.shakeIntensity = 3.5;
    } else {
      this.addFloatingText(hp.x, biteY - 18, 'TÁP!', '#e8eef7');
    }

    this.emitHud(true);
  }

  public triggerBark(): void {
    if (this.gameState !== 'PLAYING' || this.homeApproaching) return;
    if (this.barkCooldown > 0) return;

    this.audio.unlock();
    this.audio.playBark();
    this.barkCooldown = PHYSICS.barkCooldown;
    this.barkTimer = 0.3;
    this.shakeTimer = 0.12;
    this.shakeIntensity = 2.5;

    this.barkWaves.push({
      z: HUSKY_Z + 0.02,
      life: 0.55,
      maxLife: 0.55,
    });

    const hp = this.project(this.lanePos, HUSKY_Z);
    this.addFloatingText(hp.x, hp.y - 52 - this.jumpHeight, 'GÂU!', '#ffe38c');

    let scaredAny = 0;
    const mult = DIFFICULTIES[this.stats.difficulty].scoreMultiplier;
    for (const obs of this.obstacles) {
      if (!obs.biteable || obs.scared || obs.bitten) continue;
      if (obs.z >= HUSKY_Z && obs.z <= 0.65) {
        obs.scared = true;
        obs.flySide = obs.lane === 0 ? (Math.random() > 0.5 ? 1 : -1) : obs.lane;
        obs.flyVy = -140 - Math.random() * 55;
        scaredAny++;
        this.scaredCount++;
        const pts = Math.round(90 * mult);
        this.score += pts;
        const op = this.project(obs.lane, obs.z);
        this.addFloatingText(op.x, op.y - 26 * op.scale, `+${pts}`, '#8cf0ff');
        this.burstParticles(op.x, op.y - 12 * op.scale, '#ffffff', 6, 95);
      }
    }
    if (scaredAny > 0) {
      this.audio.playScare();
    }
  }

  private getCurrentBiome(): BiomeConfig {
    return this.activeStages[this.stageIndex] || this.activeStages[0];
  }

  private getStageFromDistance(dist: number): number {
    let acc = 0;
    for (let i = 0; i < this.activeStages.length; i++) {
      acc += this.activeStages[i].distanceMeters;
      if (dist < acc) return i;
    }
    return this.activeStages.length - 1;
  }

  // ==================== UPDATE LOOP ====================

  private update(dt: number): void {
    this.globalTime += dt;

    if (this.gameState === 'PAUSED') return;

    if (this.gameState === 'TITLE_MENU') {
      const titleSpeed = 0.24;
      this.roadScroll += titleSpeed * dt * 6;
      this.runPhase += dt * 1.15;
      this.roadCurve = Math.sin(this.globalTime * 0.35) * 0.25;
      this.updateProps(dt, titleSpeed);
      this.updateWeather(dt, this.activeStages[0].weather);
      return;
    }

    if (this.gameState === 'GAME_OVER' || this.gameState === 'VICTORY') {
      this.updateWeather(dt, this.getCurrentBiome().weather);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      if (this.gameState === 'VICTORY') {
        this.runPhase += dt;
        this.victoryHeartTimer -= dt;
        if (this.victoryHeartTimer <= 0) {
          this.victoryHeartTimer = 0.35;
          this.particles.push({
            x: CANVAS_W / 2 + (Math.random() - 0.5) * 86,
            y: CANVAS_H - 96,
            vx: (Math.random() - 0.5) * 18,
            vy: -36 - Math.random() * 18,
            size: 5,
            color: Math.random() > 0.35 ? '#f05e76' : '#ffe38c',
            life: 1.8,
            maxLife: 1.8,
            gravity: -6,
            shape: 'heart',
          });
        }
      }
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      return;
    }

    const diff = DIFFICULTIES[this.stats.difficulty];
    const biome = this.getCurrentBiome();
    const speedFactor = this.turboTimer > 0 ? 1.28 : 1.0;
    const zSpeed = this.homeReached ? 0 : biome.baseSpeed * diff.speedMultiplier * speedFactor;

    this.elapsedSec += dt;
    this.roadScroll += zSpeed * dt * 6;
    this.runPhase += dt * (this.turboTimer > 0 ? 1.8 : 1.32) * (this.homeReached ? 0.5 : 1);

    // Gentle scenic road curve sway
    if (this.homeApproaching) {
      this.targetCurve = 0;
    } else {
      this.curveTimer -= dt;
      if (this.curveTimer <= 0) {
        this.curveTimer = 4 + Math.random() * 3.5;
        this.targetCurve = (Math.random() - 0.5) * 0.85;
      }
    }
    this.roadCurve += (this.targetCurve - this.roadCurve) * Math.min(1, dt * 0.9);

    if (this.biomeBlend < 1) {
      this.biomeBlend = Math.min(1, this.biomeBlend + dt * 0.55);
    }

    if (this.stageBannerTimer > 0) {
      this.stageBannerTimer -= dt;
      if (this.stageBannerTimer <= 0) this.stageBannerText = null;
    }

    // Cooldowns
    this.biteTimer = Math.max(0, this.biteTimer - dt);
    this.biteCooldown = Math.max(0, this.biteCooldown - dt);
    this.barkTimer = Math.max(0, this.barkTimer - dt);
    this.barkCooldown = Math.max(0, this.barkCooldown - dt);
    this.invincibleTimer = Math.max(0, this.invincibleTimer - dt);
    this.turboTimer = Math.max(0, this.turboTimer - dt);
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (!this.duckHeld && this.duckTimer > 0) {
      this.duckTimer = Math.max(0, this.duckTimer - dt);
    }

    // Giới hạn trạng thái ngồi/cúi tối đa 3.5 giây
    if (this.isDuckingNow()) {
      this.duckElapsed += dt;
      if (this.duckElapsed >= PHYSICS.maxDuckDuration) {
        this.duckHeld = false;
        this.duckTimer = 0;
        this.duckElapsed = 0;
        this.duckLockUntilRelease = true;
        const hp = this.project(this.lanePos, HUSKY_Z);
        this.addFloatingText(hp.x, hp.y - 52, 'Đứng dậy!', '#ffe8b3');
      }
    } else if (!this.duckHeld && this.duckTimer <= 0) {
      this.duckElapsed = 0;
    }

    // Distance & biome transitions
    if (!this.homeApproaching) {
      this.distanceMeters += zSpeed * dt * 26;
      this.score += zSpeed * dt * 16 * diff.scoreMultiplier;

      const nextStage = this.getStageFromDistance(this.distanceMeters);
      if (nextStage !== this.stageIndex) {
        this.prevBiomeIndex = this.stageIndex;
        this.stageIndex = nextStage;
        this.biomeBlend = 0;
        const nb = this.activeStages[this.stageIndex];
        this.stageBannerText = nb.name;
        this.stageBannerTimer = 2.8;
        this.audio.setBiome(nb.id);
        this.audio.playStageClear();
        this.initWeather(nb.weather);

        if (this.hearts < this.maxHearts) {
          this.hearts += 1;
          const hp = this.project(this.lanePos, HUSKY_Z);
          this.addFloatingText(hp.x, hp.y - 54, '+1 TIM!', '#ff8fa3');
        }
      }

      if (this.distanceMeters >= this.totalDistanceMeters) {
        this.distanceMeters = this.totalDistanceMeters;
        this.homeApproaching = true;
        this.homeZ = 1.0;
        this.targetLane = 0;
        this.stageBannerText = 'Nhà ấm áp ở phía trước!';
        this.stageBannerTimer = 3.0;
        this.audio.playStageClear();
      }
    }

    // Smooth lane movement & lean
    const prevLanePos = this.lanePos;
    this.lanePos += (this.targetLane - this.lanePos) * Math.min(1, dt * PHYSICS.laneLerpSpeed);
    const laneVel = (this.lanePos - prevLanePos) / Math.max(0.001, dt);
    this.lean += (Math.max(-1, Math.min(1, laneVel * 0.22)) - this.lean) * Math.min(1, dt * 14);

    // Jump physics
    if (this.jumpHeight > 0 || this.jumpVy > 0) {
      this.jumpHeight += this.jumpVy * dt;
      this.jumpVy -= PHYSICS.gravity * dt;
      if (this.jumpHeight <= 0) {
        this.jumpHeight = 0;
        this.jumpVy = 0;
        this.jumpsRemaining = 2;
        const hp = this.project(this.lanePos, HUSKY_Z);
        this.burstParticles(hp.x, hp.y - 2, '#e8dcc8', 4, 52);
      }
    }

    // Dust / sparkle trail behind paws
    if (!this.homeReached && (this.jumpHeight <= 1 || this.turboTimer > 0)) {
      this.dustAccum += dt;
      if (this.dustAccum >= (this.turboTimer > 0 ? 0.05 : 0.14)) {
        this.dustAccum = 0;
        const hp = this.project(this.lanePos, HUSKY_Z);
        const col =
          this.turboTimer > 0
            ? '#ffe07a'
            : biome.id === 'snow'
              ? '#ffffff'
              : '#e3d5bd';
        this.particles.push({
          x: hp.x + (Math.random() - 0.5) * 18,
          y: hp.y - 3,
          vx: (Math.random() - 0.5) * 32,
          vy: 14 + Math.random() * 18,
          size: this.turboTimer > 0 ? 3 : 2,
          color: col,
          life: 0.34,
          maxLife: 0.34,
          gravity: 20,
        });
      }
    }

    // Home arrival cutscene
    if (this.homeApproaching) {
      if (!this.homeReached) {
        this.homeZ -= zSpeed * dt * 0.72;
        if (this.homeZ <= 0.17) {
          this.homeZ = 0.17;
          this.homeReached = true;
          this.jumpHeight = 0;
          this.jumpVy = 0;
          this.victoryDelayTimer = 2.1;
          this.audio.stopMusic();
          this.audio.playVictory();
          this.addFloatingText(CANVAS_W / 2, CANVAS_H - 120, 'ĐÃ VỀ NHÀ!', '#ffe894');
          this.burstParticles(CANVAS_W / 2, CANVAS_H - 96, '#ffe38c', 16, 130);
        }
      } else {
        this.victoryHeartTimer -= dt;
        if (this.victoryHeartTimer <= 0) {
          this.victoryHeartTimer = 0.28;
          this.particles.push({
            x: CANVAS_W / 2 + (Math.random() - 0.5) * 70,
            y: CANVAS_H - 92,
            vx: (Math.random() - 0.5) * 24,
            vy: -40 - Math.random() * 18,
            size: 5,
            color: Math.random() > 0.3 ? '#f05e76' : '#ffe38c',
            life: 1.5,
            maxLife: 1.5,
            gravity: -10,
            shape: 'heart',
          });
        }
        this.victoryDelayTimer -= dt;
        if (this.victoryDelayTimer <= 0) {
          this.finishVictory();
        }
      }
    } else {
      // Spawning road obstacles & collectibles
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnRoadWave(biome);
        const minGap = (0.98 - this.stageIndex * 0.06) * diff.spawnGapMultiplier;
        this.spawnTimer = minGap + Math.random() * 0.62 * diff.spawnGapMultiplier;
      }

      this.collectTimer -= dt;
      if (this.collectTimer <= 0) {
        this.spawnCollectibleRow();
        this.collectTimer = 1.65 + Math.random() * 0.9;
      }
      this.heartSpawnCooldown -= dt;
      this.scarfSpawnCooldown -= dt;
    }

    this.updateProps(dt, zSpeed);
    this.updateObstacles(dt, zSpeed);
    this.updateCollectibles(dt, zSpeed);
    this.updateBarkWaves(dt, zSpeed);
    this.updateBiteSlashes(dt);
    this.updateWeather(dt, biome.weather);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Check if any biteable target is currently right ahead for UI highlight (hidden while sitting)
    const isSideCheck = this.isSideView();
    this.canBiteTarget =
      !this.isDuckingNow() &&
      this.obstacles.some(
        (o) =>
          o.biteable &&
          !o.bitten &&
          !o.scared &&
          o.z >= BITE_MIN_Z - 0.025 &&
          o.z <= BITE_MAX_Z + (isSideCheck ? 0.035 : 0.015) &&
          (isSideCheck || Math.abs(o.lane - this.lanePos) <= 0.85)
      );

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.07) {
      this.hudEmitAccum = 0;
      this.emitHud(false);
    }
  }

  private updateProps(dt: number, zSpeed: number): void {
    for (const p of this.props) {
      p.z -= zSpeed * dt;
      if (p.z <= 0) {
        p.z += 1.0;
        p.variant = Math.floor(Math.random() * 3);
      }
    }
  }

  private makeObstacle(kind: RoadObstacle['kind'], lane: Lane, z: number): RoadObstacle {
    const isBird = kind === 'crow' || kind === 'owl';
    const biteable = kind === 'cat' || kind === 'crow' || kind === 'owl' || kind === 'hedgehog';
    return {
      id: this.nextId++,
      kind,
      lane,
      z,
      heightOffset: isBird ? 28 : 0,
      phase: Math.random() * Math.PI * 2,
      biteable,
      scared: false,
      bitten: false,
      flySide: 1,
      flyOffset: 0,
      flyY: 0,
      flyVy: 0,
      hit: false,
      speedExtra: isBird ? 0.08 : kind === 'cat' ? 0.03 : kind === 'hedgehog' ? 0.02 : 0,
    };
  }

  private spawnRoadWave(biome: BiomeConfig): void {
    const lanes: Lane[] = [-1, 0, 1];
    const shuffled = [...lanes].sort(() => Math.random() - 0.5);

    const pickKind = (preferCritter: boolean): RoadObstacle['kind'] => {
      const r = Math.random();
      if (preferCritter) {
        if (biome.id === 'park') return r < 0.42 ? 'crow' : r < 0.78 ? 'cat' : 'hedgehog';
        if (biome.id === 'town') return r < 0.55 ? 'cat' : 'crow';
        if (biome.id === 'snow') return r < 0.58 ? 'owl' : r < 0.85 ? 'cat' : 'hedgehog';
        return r < 0.5 ? 'cat' : 'owl';
      }
      if (biome.id === 'park') {
        return r < 0.3 ? 'crate' : r < 0.52 ? 'bench' : r < 0.68 ? 'puddle' : r < 0.86 ? 'crow' : 'cat';
      }
      if (biome.id === 'town') {
        return r < 0.28 ? 'cone' : r < 0.55 ? 'cat' : r < 0.72 ? 'crate' : r < 0.88 ? 'crow' : 'puddle';
      }
      if (biome.id === 'snow') {
        return r < 0.3 ? 'snowman' : r < 0.6 ? 'owl' : r < 0.8 ? 'crate' : 'hedgehog';
      }
      return r < 0.38 ? 'cat' : r < 0.68 ? 'owl' : r < 0.84 ? 'bench' : 'cone';
    };

    // High chance of fun biteable critters (birds & cats!)
    if (this.isSideView()) {
      const spawnCritter = Math.random() < 0.62;
      this.obstacles.push(this.makeObstacle(pickKind(spawnCritter), 0, 1.0));
      return;
    }

    const primaryLane = shuffled[0];
    const spawnCritter = Math.random() < 0.62;
    this.obstacles.push(this.makeObstacle(pickKind(spawnCritter), primaryLane, 1.0));

    // Occasionally spawn a second obstacle in another lane (always leaves ≥ 1 open lane!)
    if (Math.random() < 0.42 + this.stageIndex * 0.06) {
      const secondLane = shuffled[1];
      this.obstacles.push(this.makeObstacle(pickKind(Math.random() < 0.48), secondLane, 1.02));
    }
  }

  private spawnCollectibleRow(): void {
    const lane = this.isSideView()
      ? 0
      : ([-1, 0, 1][Math.floor(Math.random() * 3)] as Lane);

    if (this.hearts < this.maxHearts && this.heartSpawnCooldown <= 0) {
      this.heartSpawnCooldown = 18;
      this.collectibles.push({
        id: this.nextId++,
        kind: 'heart',
        lane,
        z: 1.0,
        heightOffset: 0,
        phase: Math.random() * 6,
        collected: false,
      });
      return;
    }

    if (this.scarfSpawnCooldown <= 0) {
      this.scarfSpawnCooldown = 28 + Math.random() * 10;
      this.collectibles.push({
        id: this.nextId++,
        kind: 'scarf',
        lane,
        z: 1.0,
        heightOffset: 0,
        phase: Math.random() * 6,
        collected: false,
      });
      return;
    }

    const count = 3;
    const isFishTrail = Math.random() < 0.25;
    for (let i = 0; i < count; i++) {
      this.collectibles.push({
        id: this.nextId++,
        kind: isFishTrail && i === 1 ? 'fish' : 'bone',
        lane,
        z: 1.0 + i * 0.085,
        heightOffset: 0,
        phase: i * 0.6,
        collected: false,
      });
    }
  }

  private updateObstacles(dt: number, zSpeed: number): void {
    const isDucking = this.isDuckingNow();
    const mult = DIFFICULTIES[this.stats.difficulty].scoreMultiplier;

    for (const obs of this.obstacles) {
      if (obs.bitten || obs.scared) {
        obs.flyOffset += obs.flySide * 220 * dt;
        obs.flyY += obs.flyVy * dt;
        obs.flyVy += 480 * dt;
        obs.z -= zSpeed * dt * 0.2;
        continue;
      }

      obs.z -= (zSpeed + obs.speedExtra) * dt;

      if (obs.kind === 'crow' || obs.kind === 'owl') {
        obs.heightOffset = 26 + Math.sin(this.globalTime * 5 + obs.phase) * 7;
      }

      if (obs.hit) continue;

      // Collision check right at Husky depth
      const zClose = Math.abs(obs.z - HUSKY_Z) < 0.038;
      const laneClose = this.isSideView() || Math.abs(obs.lane - this.lanePos) < 0.44;
      if (!zClose || !laneClose) continue;

      if (obs.kind === 'puddle') {
        if (this.jumpHeight < 8) {
          obs.hit = true;
          this.audio.playSplash();
          const hp = this.project(this.lanePos, HUSKY_Z);
          this.burstParticles(hp.x, hp.y - 4, '#8fd3ff', 9, 100);
          this.addFloatingText(hp.x, hp.y - 44, 'TÉ NƯỚC!', '#a3dcff');
        }
        continue;
      }

      // Check vertical dodge (jump over low obstacles, duck under birds)
      if (obs.kind === 'crow' || obs.kind === 'owl') {
        if (isDucking && this.jumpHeight < 8) continue;
      } else {
        const clearHeight = obs.kind === 'snowman' ? 32 : obs.kind === 'crate' || obs.kind === 'cone' ? 22 : 18;
        if (this.jumpHeight >= clearHeight) continue;
      }

      // If turbo active, smash away safely!
      if (this.turboTimer > 0) {
        obs.scared = true;
        obs.flySide = obs.lane === 0 ? 1 : obs.lane;
        obs.flyVy = -200;
        const pts = Math.round(60 * mult);
        this.score += pts;
        this.audio.playScare();
        const op = this.project(obs.lane, obs.z);
        this.burstParticles(op.x, op.y - 16, '#ffe07a', 9, 120);
        this.addFloatingText(op.x, op.y - 36, `+${pts}`, '#ffe07a');
        continue;
      }

      if (this.invincibleTimer <= 0) {
        obs.hit = true;
        this.onHuskyHurt();
      }
    }

    this.obstacles = this.obstacles.filter(
      (o) => o.z > -0.05 && Math.abs(o.flyOffset) < 280 && o.flyY < 260
    );
  }

  private onHuskyHurt(): void {
    this.hearts -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.invincibleTimer = PHYSICS.invincibleDuration;
    this.hitStopTimer = 0.08;
    this.shakeTimer = 0.24;
    this.shakeIntensity = 4;
    this.audio.playHurt();

    const hp = this.project(this.lanePos, HUSKY_Z);
    this.burstParticles(hp.x, hp.y - 22, '#ff7b89', 10, 110);

    if (this.hearts <= 0) {
      this.hearts = 0;
      this.finishGameOver();
    } else {
      this.addFloatingText(hp.x, hp.y - 52, 'ÁI!', '#ff8c9a');
    }
    this.emitHud(true);
  }

  private updateCollectibles(dt: number, zSpeed: number): void {
    const mult = DIFFICULTIES[this.stats.difficulty].scoreMultiplier;

    for (const c of this.collectibles) {
      if (c.collected) continue;
      c.z -= zSpeed * dt;

      if (Math.abs(c.z - HUSKY_Z) < 0.055 && (this.isSideView() || Math.abs(c.lane - this.lanePos) < 0.56)) {
        c.collected = true;
        const p = this.project(c.lane, HUSKY_Z);

        if (c.kind === 'bone') {
          this.bones += 1;
          this.combo += 1;
          this.comboTimer = 2.6;
          const pts = Math.round((100 + Math.min(this.combo - 1, 6) * 20) * mult);
          this.score += pts;
          this.audio.playBone(this.combo);
          this.burstParticles(p.x, p.y - 18, '#ffe9a8', 6, 75);
          this.addFloatingText(p.x, p.y - 44, `+${pts}`, '#ffe9a8');
        } else if (c.kind === 'fish') {
          this.fish += 1;
          const pts = Math.round(250 * mult);
          this.score += pts;
          this.audio.playFish();
          this.burstParticles(p.x, p.y - 18, '#8ce0ff', 10, 95);
          this.addFloatingText(p.x, p.y - 44, `+${pts}`, '#9ce6ff');
        } else if (c.kind === 'heart') {
          if (this.hearts < this.maxHearts) {
            this.hearts += 1;
            this.addFloatingText(p.x, p.y - 48, '+1 TIM', '#ff94a6');
          } else {
            this.score += Math.round(200 * mult);
            this.addFloatingText(p.x, p.y - 48, '+200', '#ff94a6');
          }
          this.audio.playHeart();
          this.burstParticles(p.x, p.y - 18, '#ff8599', 10, 90);
        } else if (c.kind === 'scarf') {
          this.turboTimer = PHYSICS.turboDuration;
          this.audio.playScarf();
          this.burstParticles(p.x, p.y - 20, '#ffd85e', 14, 120);
          this.addFloatingText(p.x, p.y - 50, 'SIÊU TỐC!', '#ffe484');
        }
      }
    }

    this.collectibles = this.collectibles.filter((c) => !c.collected && c.z > -0.02);
  }

  private updateBarkWaves(dt: number, zSpeed: number): void {
    for (const w of this.barkWaves) {
      w.life -= dt;
      w.z += (0.8 + zSpeed) * dt;
    }
    this.barkWaves = this.barkWaves.filter((w) => w.life > 0 && w.z < 1.0);
  }

  private updateBiteSlashes(dt: number): void {
    for (const s of this.biteSlashes) {
      s.life -= dt;
    }
    this.biteSlashes = this.biteSlashes.filter((s) => s.life > 0);
  }

  private updateWeather(dt: number, mode: BiomeConfig['weather']): void {
    for (const m of this.weather) {
      m.phase += dt * 3;
      m.x += (m.vx + Math.sin(m.phase) * 14) * dt;
      m.y += m.vy * dt;

      if (m.x < -10 || m.x > CANVAS_W + 10 || m.y > CANVAS_H + 10 || m.y < -16) {
        Object.assign(
          m,
          this.createWeatherMote(
            mode,
            Math.random() * CANVAS_W,
            mode === 'fireflies' || mode === 'stars' ? HORIZON_Y + Math.random() * 110 : -8
          )
        );
      }
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  private updateFloatingTexts(dt: number): void {
    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      ft.y -= 28 * dt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  private burstParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    speed: number,
    shape: Particle['shape'] = 'square'
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.7);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 28,
        size: shape === 'feather' ? 4 : Math.random() > 0.4 ? 3 : 2,
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        gravity: shape === 'feather' ? 75 : 210,
        shape,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.82,
      maxLife: 0.82,
    });
  }

  private finishGameOver(): void {
    this.gameState = 'GAME_OVER';
    this.audio.stopMusic();
    this.audio.playGameOver();

    const finalScore = Math.round(this.score);
    const pct = Math.min(99, Math.round((this.distanceMeters / this.totalDistanceMeters) * 100));
    this.isNewRecord = finalScore > this.stats.bestScore;
    if (this.isNewRecord) this.stats.bestScore = finalScore;
    this.stats.totalBones += this.bones;
    if (pct > this.stats.furthestPercent) this.stats.furthestPercent = pct;
    saveStats(this.stats);
    this.emitHud(true);
  }

  private finishVictory(): void {
    this.gameState = 'VICTORY';
    const homeBonus = Math.round(1000 * DIFFICULTIES[this.stats.difficulty].scoreMultiplier);
    this.score += homeBonus;
    const finalScore = Math.round(this.score);

    // Reward 10-30 bone currency based on score & difficulty!
    this.earnedBonesLastRun = computeBoneReward(finalScore, this.stats.difficulty);
    this.stats.boneCurrency += this.earnedBonesLastRun;

    this.isNewRecord = finalScore > this.stats.bestScore;
    if (this.isNewRecord) this.stats.bestScore = finalScore;
    if (this.stats.bestTimeSec === null || this.elapsedSec < this.stats.bestTimeSec) {
      this.stats.bestTimeSec = this.elapsedSec;
    }
    this.stats.totalBones += this.bones;
    this.stats.timesHome += 1;
    this.stats.furthestPercent = 100;
    saveStats(this.stats);
    this.emitHud(true);
  }

  private emitHud(force: boolean): void {
    if (!force && !this.onHudUpdate) return;
    const biome = this.getCurrentBiome();
    const progress = Math.min(1, this.distanceMeters / Math.max(1, this.totalDistanceMeters));
    this.onHudUpdate({
      gameState: this.gameState,
      score: Math.round(this.score),
      bestScore: Math.max(this.stats.bestScore, Math.round(this.score)),
      bones: this.bones,
      boneCurrency: this.stats.boneCurrency,
      earnedBonesLastRun: this.earnedBonesLastRun,
      fish: this.fish,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      distanceMeters: Math.round(this.distanceMeters),
      totalDistanceMeters: this.totalDistanceMeters,
      progress,
      stageIndex: this.stageIndex,
      stageName: biome.name,
      stageShortName: biome.shortName,
      barkReadyRatio: 1 - Math.min(1, this.barkCooldown / PHYSICS.barkCooldown),
      biteReadyRatio: 1 - Math.min(1, this.biteCooldown / PHYSICS.biteCooldown),
      turboRemaining: this.turboTimer,
      combo: this.combo,
      elapsedSec: this.elapsedSec,
      bittenCount: this.bittenCount,
      scaredCount: this.scaredCount,
      difficulty: this.stats.difficulty,
      musicEnabled: this.stats.musicEnabled,
      sfxEnabled: this.stats.sfxEnabled,
      isNewRecord: this.isNewRecord,
      stageBannerText: this.stageBannerText,
      homeReached: this.homeReached,
      canBiteTarget: this.canBiteTarget,
      isDucking: this.isDuckingNow(),
      duckRemainingSec: this.isDuckingNow()
        ? Math.max(0, PHYSICS.maxDuckDuration - this.duckElapsed)
        : PHYSICS.maxDuckDuration,
      cameraView: this.getActiveCamera(),
      preferredCamera: this.stats.preferredCamera,
    });
  }

  // ==================== 3RD-PERSON RENDERING ====================

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeTimer > 0) {
      const mag = this.shakeIntensity * (this.shakeTimer / 0.24);
      ctx.translate(
        Math.round((Math.random() - 0.5) * 2 * mag),
        Math.round((Math.random() - 0.5) * 2 * mag)
      );
    }

    const prevB = this.activeStages[this.prevBiomeIndex] || this.activeStages[0];
    const currB = this.getCurrentBiome();
    const blend = this.biomeBlend;
    const cam = this.getActiveCamera();

    if (cam === 'side_right' || cam === 'side_left') {
      this.renderSideView(ctx, prevB, currB, blend, cam === 'side_right' ? 1 : -1);
    } else if (cam === 'top_down') {
      this.renderTopDown(ctx, prevB, currB, blend);
    } else {
      const isFP = cam === 'first_person';
      if (isFP) {
        // Subtle head-bob & lean tilt for immersive dog's-eye view!
        const fpBob = this.homeReached
          ? Math.sin(this.runPhase * 4) * 1.2
          : this.isDuckingNow()
            ? 8
            : -Math.min(10, this.jumpHeight * 0.22) + Math.abs(Math.sin(this.runPhase * 9)) * 2.5;
        ctx.save();
        ctx.translate(CANVAS_W / 2, CANVAS_H / 2 + fpBob);
        ctx.rotate(-this.lean * 0.035);
        ctx.translate(-CANVAS_W / 2, -CANVAS_H / 2);
      }

      // 1. Stepped retro sky
      this.drawSky(ctx, prevB, currB, blend);

      // 2. Stars / Aurora / Sun or Moon / Clouds
      this.drawCelestials(ctx, currB);

      // 3. Distant horizon mountains / city silhouette
      this.drawHorizonHills(ctx, prevB, currB, blend);

      // 4. Pseudo-3D perspective road bands with curbs & lane dividers!
      this.drawRoad(ctx, prevB, currB, blend, isFP);

      // 5. Collectibles + Obstacles + Roadside Props + Home House (sorted far -> near!)
      this.drawDepthSortedWorld(ctx, currB, isFP);

      // 6. Bark waves shooting forward down the road
      for (const w of this.barkWaves) {
        const p = this.project(this.lanePos, w.z);
        const alpha = Math.max(0, w.life / w.maxLife);
        ctx.strokeStyle = `rgba(255, 232, 148, ${alpha})`;
        ctx.lineWidth = Math.max(1, Math.round(3 * p.scale));
        ctx.beginPath();
        ctx.ellipse(p.centerX, p.y - 16 * p.scale, p.roadHalf * 0.92, 12 * p.scale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (isFP) {
        ctx.restore();
        // First-person ears, paws, snout & jaws!
        drawHuskyFirstPerson(ctx, CANVAS_W, CANVAS_H, {
          runPhase: this.runPhase,
          lean: this.lean,
          ducking: this.isDuckingNow(),
          biting: this.biteTimer > 0,
          barking: this.barkTimer > 0,
          turbo: this.turboTimer > 0,
          jumpHeight: this.jumpHeight,
          breedId: this.stats.equippedBreed,
          outfitId: this.stats.equippedOutfit,
          homeReached: this.homeReached,
        });
      }
    }

    // Shared foreground effects: Bite slashes, particles, weather, floating text & banner
    for (const s of this.biteSlashes) {
      const prog = 1 - s.life / s.maxLife;
      drawBiteSlash(ctx, s.x, s.y, prog, s.hitSuccess);
    }

    this.drawParticles(ctx);
    this.drawWeather(ctx, currB.weather);

    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0d1020';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;

    if (this.stageBannerText && this.gameState === 'PLAYING') {
      const alpha = Math.min(1, this.stageBannerTimer * 1.4);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(14, 18, 36, 0.78)';
      const bw = 276;
      const bx = (CANVAS_W - bw) / 2;
      ctx.fillRect(bx, 14, bw, 22);
      ctx.strokeStyle = 'rgba(255, 225, 140, 0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, 14.5, bw - 1, 21);

      ctx.font = 'bold 10px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffeab0';
      ctx.fillText(this.stageBannerText, CANVAS_W / 2, 29);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private renderSideView(
    ctx: CanvasRenderingContext2D,
    prevB: BiomeConfig,
    currB: BiomeConfig,
    blend: number,
    dir: 1 | -1 // 1 = running left->right, -1 = running right->left
  ): void {
    const groundY = 224;
    const roadTop = 196;

    // 1. Sky gradient spanning down to horizon behind the road
    const top = lerpColor(prevB.skyTop, currB.skyTop, blend);
    const mid = lerpColor(prevB.skyMid, currB.skyMid, blend);
    const bot = lerpColor(prevB.skyBottom, currB.skyBottom, blend);
    const bands = 10;
    const bandH = Math.ceil(roadTop / bands);
    for (let i = 0; i < bands; i++) {
      const p = i / (bands - 1);
      ctx.fillStyle = p < 0.5 ? lerpColor(top, mid, p * 2) : lerpColor(mid, bot, (p - 0.5) * 2);
      ctx.fillRect(0, i * bandH, CANVAS_W, bandH + 1);
    }

    // 2. Celestials & parallax distant hills
    this.drawCelestials(ctx, currB);

    const hillCol = lerpColor(prevB.farHillColor, currB.farHillColor, blend);
    const hillShift = dir * this.roadScroll * 18;
    if (currB.id === 'town' || currB.id === 'city') {
      for (let i = -2; i < 16; i++) {
        const bx = ((i * 38 - hillShift) % (CANVAS_W + 76) + (CANVAS_W + 76)) % (CANVAS_W + 76) - 38;
        const h = (currB.id === 'city' ? 42 : 28) + ((Math.abs(i * 17) % 4) * 14);
        ctx.fillStyle = hillCol;
        ctx.fillRect(Math.round(bx), roadTop - h, 34, h + 4);
        ctx.fillStyle = currB.id === 'city' && Math.abs(i) % 2 === 0 ? '#7ae4ff' : '#ffd97d';
        ctx.fillRect(Math.round(bx) + 6, roadTop - h + 8, 4, 4);
        ctx.fillRect(Math.round(bx) + 20, roadTop - h + 16, 4, 4);
      }
    } else {
      for (let x = 0; x < CANVAS_W; x += 6) {
        const wx = x + hillShift;
        const h =
          currB.id === 'snow' || currB.id === 'arctic'
            ? 24 + Math.abs(Math.sin(wx * 0.015)) * 34
            : currB.id === 'desert'
              ? 18 + Math.sin(wx * 0.011) * 14
              : 18 + Math.sin(wx * 0.014) * 12 + Math.cos(wx * 0.03) * 6;
        ctx.fillStyle = hillCol;
        ctx.fillRect(x, Math.round(roadTop - h), 6, Math.round(h + 2));
      }
    }

    // 3. Grass/sand/snow shoulder strip behind the road
    const shL = lerpColor(prevB.shoulderLight, currB.shoulderLight, blend);
    const shD = lerpColor(prevB.shoulderDark, currB.shoulderDark, blend);
    const rdL = lerpColor(prevB.roadLight, currB.roadLight, blend);
    const rdD = lerpColor(prevB.roadDark, currB.roadDark, blend);
    const cbL = lerpColor(prevB.curbLight, currB.curbLight, blend);
    const cbD = lerpColor(prevB.curbDark, currB.curbDark, blend);
    const stripeCol = lerpColor(prevB.laneStripeColor, currB.laneStripeColor, blend);

    ctx.fillStyle = shL;
    ctx.fillRect(0, roadTop - 16, CANVAS_W, 20);
    ctx.fillStyle = shD;
    ctx.fillRect(0, roadTop - 4, CANVAS_W, 8);

    // 4. Scrolling roadside props behind the runner
    for (const p of this.props) {
      if (p.side !== 1 || p.z < 0.0 || p.z > 1.0) continue;
      const pxPos = dir === 1 ? p.z * (CANVAS_W + 80) - 40 : (1 - p.z) * (CANVAS_W + 80) - 40;
      drawRoadsideProp(ctx, currB.id, pxPos, roadTop - 2, 0.92, p.variant);
    }

    // 5. Horizontal 2D scrolling ground road with curbs & lane dashes
    ctx.fillStyle = cbD;
    ctx.fillRect(0, roadTop, CANVAS_W, 6);
    ctx.fillStyle = rdL;
    ctx.fillRect(0, roadTop + 6, CANVAS_W, 40);
    ctx.fillStyle = rdD;
    ctx.fillRect(0, roadTop + 46, CANVAS_W, CANVAS_H - (roadTop + 46));
    ctx.fillStyle = cbL;
    ctx.fillRect(0, roadTop + 42, CANVAS_W, 4);

    // Scrolling curb blocks & center road dashes
    const scrollPx = Math.floor(dir * this.roadScroll * 64);
    for (let i = -2; i < 16; i++) {
      const sx = ((i * 42 - scrollPx) % (CANVAS_W + 84) + (CANVAS_W + 84)) % (CANVAS_W + 84) - 42;
      ctx.fillStyle = i % 2 === 0 ? cbL : cbD;
      ctx.fillRect(Math.round(sx), roadTop, 21, 5);
      ctx.fillStyle = stripeCol;
      ctx.fillRect(Math.round(sx), roadTop + 22, 22, 3);
    }

    // 6. Home cabin approaching from ahead
    if (this.homeApproaching) {
      const pt = this.project(0, this.homeZ);
      drawCozyHomeFrontScaled(ctx, pt.x, groundY + 4, 1.15, this.globalTime);
    }

    // 7. Collectibles on track
    for (const c of this.collectibles) {
      if (c.collected || c.z < -0.05 || c.z > 1.05) continue;
      const pt = this.project(0, c.z);
      const cy = groundY - 12 - c.heightOffset;
      if (c.kind === 'bone') drawBoneScaled(ctx, pt.x, cy, 1.08, this.globalTime + c.phase);
      else if (c.kind === 'fish') drawFishScaled(ctx, pt.x, cy, 1.08, this.globalTime + c.phase);
      else if (c.kind === 'heart') drawHeartScaled(ctx, pt.x, cy, 1.08, this.globalTime + c.phase);
      else drawScarfScaled(ctx, pt.x, cy, 1.08, this.globalTime + c.phase);
    }

    // 8. Obstacles & critters facing the running dog!
    for (const obs of this.obstacles) {
      if (obs.z < -0.08 || obs.z > 1.05) continue;
      const pt = this.project(0, obs.z);
      const ox = pt.x + obs.flyOffset;
      const oy = groundY - obs.heightOffset + obs.flyY;
      const inBiteRange =
        obs.biteable &&
        !obs.bitten &&
        !obs.scared &&
        obs.z >= BITE_MIN_Z - 0.025 &&
        obs.z <= BITE_MAX_Z + 0.035;
      const shocked = obs.bitten || obs.scared;

      ctx.save();
      ctx.translate(Math.round(ox), Math.round(oy));
      if (dir === 1 && obs.biteable) {
        // Flip slightly so birds/cats face left toward the runner
        ctx.scale(-1, 1);
      }
      switch (obs.kind) {
        case 'cat':
          drawCatFrontScaled(ctx, 0, 0, 1.05, this.globalTime + obs.phase, shocked, inBiteRange);
          break;
        case 'crow':
          drawBirdFrontScaled(ctx, 0, 0, 1.05, this.globalTime + obs.phase, false, shocked, inBiteRange);
          break;
        case 'owl':
          drawBirdFrontScaled(ctx, 0, 0, 1.05, this.globalTime + obs.phase, true, shocked, inBiteRange);
          break;
        case 'hedgehog':
          drawHedgehogFrontScaled(ctx, 0, 0, 1.05, this.globalTime + obs.phase, shocked, inBiteRange);
          break;
        case 'crate':
          drawCrateScaled(ctx, 0, 0, 1.05);
          break;
        case 'bench':
          drawBenchScaled(ctx, 0, 0, 1.0);
          break;
        case 'cone':
          drawConeScaled(ctx, 0, 0, 1.05);
          break;
        case 'snowman':
          drawSnowmanScaled(ctx, 0, 0, 1.0);
          break;
        case 'puddle':
          drawPuddleScaled(ctx, 0, 0, 1.1, this.globalTime);
          break;
      }
      ctx.restore();
    }

    // 9. Husky side-profile runner
    const hurtFlash =
      this.invincibleTimer > 0 && Math.floor(this.invincibleTimer * 18) % 2 === 0;
    if (!hurtFlash) {
      const hp = this.getHuskyPoint();
      drawHuskySide(ctx, {
        cx: hp.x,
        groundY: hp.y,
        jumpHeight: this.jumpHeight,
        runPhase: this.runPhase,
        lean: 0,
        ducking: this.isDuckingNow(),
        biting: this.biteTimer > 0,
        barking: this.barkTimer > 0,
        turbo: this.turboTimer > 0,
        victoryWag: this.homeReached ? this.globalTime : 0,
        idle: this.homeReached,
        hurtBlink: this.invincibleTimer > 0.8,
        breedId: this.stats.equippedBreed,
        outfitId: this.stats.equippedOutfit,
        facing: dir,
      });
    }

    // 10. Forward horizontal bark shockwave
    for (const w of this.barkWaves) {
      const p = this.project(0, w.z);
      const alpha = Math.max(0, w.life / w.maxLife);
      ctx.strokeStyle = `rgba(255, 232, 148, ${alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, groundY - 22, 18, dir === 1 ? -Math.PI * 0.4 : Math.PI * 0.6, dir === 1 ? Math.PI * 0.4 : Math.PI * 1.4);
      ctx.stroke();
    }
  }

  private renderTopDown(
    ctx: CanvasRenderingContext2D,
    prevB: BiomeConfig,
    currB: BiomeConfig,
    blend: number
  ): void {
    const shL = lerpColor(prevB.shoulderLight, currB.shoulderLight, blend);
    const shD = lerpColor(prevB.shoulderDark, currB.shoulderDark, blend);
    const rdL = lerpColor(prevB.roadLight, currB.roadLight, blend);
    const rdD = lerpColor(prevB.roadDark, currB.roadDark, blend);
    const cbL = lerpColor(prevB.curbLight, currB.curbLight, blend);
    const cbD = lerpColor(prevB.curbDark, currB.curbDark, blend);
    const stripeCol = lerpColor(prevB.laneStripeColor, currB.laneStripeColor, blend);

    const roadLeft = CANVAS_W / 2 - 118;
    const roadW = 236;

    // 1. Alternating grass / sidewalk background
    ctx.fillStyle = shL;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const scrollPx = Math.floor(this.roadScroll * 62);
    for (let y = -32; y < CANVAS_H + 32; y += 32) {
      const sy = ((y + scrollPx) % (CANVAS_H + 64) + (CANVAS_H + 64)) % (CANVAS_H + 64) - 32;
      ctx.fillStyle = shD;
      ctx.fillRect(0, Math.round(sy), CANVAS_W, 16);
    }

    // 2. Main vertical 3-lane avenue
    ctx.fillStyle = rdL;
    ctx.fillRect(roadLeft, 0, roadW, CANVAS_H);
    for (let y = -48; y < CANVAS_H + 48; y += 48) {
      const sy = ((y + scrollPx) % (CANVAS_H + 96) + (CANVAS_H + 96)) % (CANVAS_H + 96) - 48;
      ctx.fillStyle = rdD;
      ctx.fillRect(roadLeft, Math.round(sy), roadW, 24);
      // Glowing dashed lane dividers
      ctx.fillStyle = stripeCol;
      ctx.fillRect(CANVAS_W / 2 - 38, Math.round(sy), 4, 24);
      ctx.fillRect(CANVAS_W / 2 + 34, Math.round(sy), 4, 24);
    }

    // 3. Curbs along left & right edges of avenue
    for (let y = -36; y < CANVAS_H + 36; y += 36) {
      const sy = ((y + scrollPx) % (CANVAS_H + 72) + (CANVAS_H + 72)) % (CANVAS_H + 72) - 36;
      ctx.fillStyle = cbL;
      ctx.fillRect(roadLeft - 8, Math.round(sy), 8, 18);
      ctx.fillRect(roadLeft + roadW, Math.round(sy), 8, 18);
      ctx.fillStyle = cbD;
      ctx.fillRect(roadLeft - 8, Math.round(sy + 18), 8, 18);
      ctx.fillRect(roadLeft + roadW, Math.round(sy + 18), 8, 18);
    }

    // 4. Rooftops / trees / cacti along left & right shoulders
    for (const p of this.props) {
      if (p.z < -0.1 || p.z > 1.15) continue;
      const py = (1 - p.z) * (CANVAS_H + 80) - 40;
      const pxLeft = 18;
      const pxRight = roadLeft + roadW + 16;
      const propW = 86;
      if (p.side === -1) {
        drawTopDownSideProp(ctx, currB.id, pxLeft, py, propW, p.variant);
      } else {
        drawTopDownSideProp(ctx, currB.id, pxRight, py, propW, p.variant);
      }
    }

    // 5. Home approaching from top of avenue
    if (this.homeApproaching) {
      const pt = this.project(0, this.homeZ);
      drawTopDownHome(ctx, CANVAS_W / 2, pt.y, this.globalTime);
    }

    // 6. Collectibles
    for (const c of this.collectibles) {
      if (c.collected || c.z < -0.05 || c.z > 1.05) continue;
      const pt = this.project(c.lane, c.z);
      if (c.kind === 'bone') drawBoneScaled(ctx, pt.x, pt.y, 1.05, this.globalTime + c.phase);
      else if (c.kind === 'fish') drawFishScaled(ctx, pt.x, pt.y, 1.05, this.globalTime + c.phase);
      else if (c.kind === 'heart') drawHeartScaled(ctx, pt.x, pt.y, 1.05, this.globalTime + c.phase);
      else drawScarfScaled(ctx, pt.x, pt.y, 1.05, this.globalTime + c.phase);
    }

    // 7. Obstacles & critters from top-down
    for (const obs of this.obstacles) {
      if (obs.z < -0.05 || obs.z > 1.05) continue;
      const pt = this.project(obs.lane, obs.z);
      const inBiteRange =
        obs.biteable &&
        !obs.bitten &&
        !obs.scared &&
        obs.z >= BITE_MIN_Z - 0.025 &&
        obs.z <= BITE_MAX_Z + 0.015 &&
        Math.abs(obs.lane - this.lanePos) <= 0.85;
      drawTopDownObstacle(
        ctx,
        obs.kind,
        pt.x + obs.flyOffset,
        pt.y + obs.flyY * 0.4,
        this.globalTime + obs.phase,
        obs.bitten || obs.scared,
        inBiteRange
      );
    }

    // 8. Top-down Husky runner
    const hurtFlash =
      this.invincibleTimer > 0 && Math.floor(this.invincibleTimer * 18) % 2 === 0;
    if (!hurtFlash) {
      const hp = this.project(this.lanePos, HUSKY_Z);
      drawHuskyTopDown(ctx, {
        cx: hp.x,
        groundY: hp.y,
        jumpHeight: this.jumpHeight,
        runPhase: this.runPhase,
        lean: this.lean,
        ducking: this.isDuckingNow(),
        biting: this.biteTimer > 0,
        barking: this.barkTimer > 0,
        turbo: this.turboTimer > 0,
        victoryWag: this.homeReached ? this.globalTime : 0,
        idle: this.homeReached,
        hurtBlink: this.invincibleTimer > 0.8,
        breedId: this.stats.equippedBreed,
        outfitId: this.stats.equippedOutfit,
      });
    }

    // 9. Expanding upward bark arcs
    for (const w of this.barkWaves) {
      const p = this.project(this.lanePos, w.z);
      const alpha = Math.max(0, w.life / w.maxLife);
      ctx.strokeStyle = `rgba(255, 232, 148, ${alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(CANVAS_W / 2, p.y, 112, 18, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawSky(
    ctx: CanvasRenderingContext2D,
    prevB: BiomeConfig,
    currB: BiomeConfig,
    blend: number
  ): void {
    const top = lerpColor(prevB.skyTop, currB.skyTop, blend);
    const mid = lerpColor(prevB.skyMid, currB.skyMid, blend);
    const bot = lerpColor(prevB.skyBottom, currB.skyBottom, blend);

    const bands = 8;
    const bandH = Math.ceil(HORIZON_Y / bands);
    for (let i = 0; i < bands; i++) {
      const p = i / (bands - 1);
      ctx.fillStyle = p < 0.5 ? lerpColor(top, mid, p * 2) : lerpColor(mid, bot, (p - 0.5) * 2);
      ctx.fillRect(0, i * bandH, CANVAS_W, bandH + 1);
    }
  }

  private drawCelestials(ctx: CanvasRenderingContext2D, biome: BiomeConfig): void {
    if (biome.id === 'snow' || biome.id === 'arctic' || biome.id === 'home' || biome.id === 'town' || biome.id === 'city') {
      for (const s of this.stars) {
        const twinkle = Math.sin(this.globalTime * 2.5 + s.phase);
        const alpha = biome.id === 'town' ? (s.y < 52 ? 0.45 : 0) : 0.45 + twinkle * 0.45;
        if (alpha <= 0.05) continue;
        ctx.globalAlpha = Math.max(0.15, alpha);
        ctx.fillStyle = '#fff8dc';
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }
      ctx.globalAlpha = 1;
    }

    if (biome.id === 'snow' || biome.id === 'arctic') {
      ctx.globalAlpha = biome.id === 'arctic' ? 0.34 : 0.22;
      for (let x = 0; x < CANVAS_W; x += 6) {
        const wave = Math.sin(x * 0.025 + this.globalTime * 0.9) * 10;
        const h = 16 + Math.sin(x * 0.04 - this.globalTime * 0.6) * 6;
        ctx.fillStyle = x % 12 === 0 ? '#69f0ae' : '#56d1e8';
        ctx.fillRect(x, Math.round(22 + wave), 6, Math.round(h));
      }
      ctx.globalAlpha = 1;
    }

    // Sun / Crescent moon above horizon
    const cx = Math.round(350 - this.roadCurve * 36);
    const cy = 28;
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = biome.sunOrMoonColor;
    ctx.fillRect(cx - 5, cy - 5, 30, 30);
    ctx.globalAlpha = 1;
    ctx.fillStyle = biome.sunOrMoonColor;
    ctx.fillRect(cx, cy, 20, 20);
    ctx.fillRect(cx + 2, cy - 2, 16, 24);
    ctx.fillRect(cx - 2, cy + 2, 24, 16);

    if (biome.id === 'snow' || biome.id === 'arctic' || biome.id === 'home') {
      ctx.fillStyle = biome.skyTop;
      ctx.fillRect(cx + 6, cy - 2, 15, 16);
    }

    // Clouds drifting slowly with road curve parallax
    const cloudCol =
      biome.id === 'park' || biome.id === 'suburbs'
        ? '#fff7e6'
        : biome.id === 'desert'
          ? '#ffd8a8'
          : biome.id === 'town' || biome.id === 'city'
            ? '#f2b8a0'
            : biome.id === 'snow' || biome.id === 'arctic'
              ? '#8ca8cc'
              : '#3a4a78';
    const cloudShade =
      biome.id === 'park' || biome.id === 'suburbs'
        ? '#e8d7bc'
        : biome.id === 'desert'
          ? '#e0a270'
          : biome.id === 'town' || biome.id === 'city'
            ? '#b8767d'
            : biome.id === 'snow' || biome.id === 'arctic'
              ? '#58759c'
              : '#26335c';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 145 + this.globalTime * 6 - this.roadCurve * 55) % (CANVAS_W + 90) + (CANVAS_W + 90)) % (CANVAS_W + 90) - 50;
      const y = 18 + (i % 2) * 20;
      drawCloud(ctx, x, y, i % 2 === 0 ? 1 : 2, cloudCol, cloudShade);
    }
  }

  private drawHorizonHills(
    ctx: CanvasRenderingContext2D,
    prevB: BiomeConfig,
    currB: BiomeConfig,
    blend: number
  ): void {
    const col = lerpColor(prevB.farHillColor, currB.farHillColor, blend);
    const shift = this.roadCurve * 44;

    if (currB.id === 'town' || currB.id === 'city') {
      for (let x = -40; x < CANVAS_W + 40; x += 36) {
        const h = (currB.id === 'city' ? 28 : 18) + ((Math.abs(x * 13) % 4) * 10);
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(x - shift), HORIZON_Y - h, 32, h + 2);
        ctx.fillStyle = currB.id === 'city' && Math.abs(x) % 72 === 0 ? '#7ae4ff' : '#ffd97d';
        ctx.fillRect(Math.round(x - shift) + 8, HORIZON_Y - h + 6, 4, 4);
        ctx.fillRect(Math.round(x - shift) + 20, HORIZON_Y - h + 12, 4, 4);
      }
      return;
    }

    for (let x = 0; x < CANVAS_W; x += 4) {
      const wx = x + shift;
      const h =
        currB.id === 'snow' || currB.id === 'arctic'
          ? 20 + Math.abs(Math.sin(wx * 0.016)) * 26
          : currB.id === 'desert'
            ? 14 + Math.sin(wx * 0.011) * 10
            : 12 + Math.sin(wx * 0.015) * 9 + Math.cos(wx * 0.03) * 5;
      ctx.fillStyle = col;
      ctx.fillRect(x, Math.round(HORIZON_Y - h), 4, Math.round(h + 2));
      if ((currB.id === 'snow' || currB.id === 'arctic') && h > 34) {
        ctx.fillStyle = '#dcebfa';
        ctx.fillRect(x, Math.round(HORIZON_Y - h), 4, 6);
      }
    }
  }

  private drawRoad(
    ctx: CanvasRenderingContext2D,
    prevB: BiomeConfig,
    currB: BiomeConfig,
    blend: number,
    isFP = false
  ): void {
    const shL = lerpColor(prevB.shoulderLight, currB.shoulderLight, blend);
    const shD = lerpColor(prevB.shoulderDark, currB.shoulderDark, blend);
    const rdL = lerpColor(prevB.roadLight, currB.roadLight, blend);
    const rdD = lerpColor(prevB.roadDark, currB.roadDark, blend);
    const cbL = lerpColor(prevB.curbLight, currB.curbLight, blend);
    const cbD = lerpColor(prevB.curbDark, currB.curbDark, blend);
    const stripeCol = lerpColor(prevB.laneStripeColor, currB.laneStripeColor, blend);

    const horizon = isFP ? HORIZON_Y - 12 : HORIZON_Y;
    const camK = isFP ? 6.1 : PROJ.camK;
    const roadBottom = isFP ? 210 : PROJ.roadHalfBottom;
    const roadTop = isFP ? 16 : PROJ.roadHalfTop;

    // Draw horizontal scanline strips from bottom to horizon for classic retro road bands!
    for (let y = horizon; y < CANVAS_H; y += 2) {
      const depth = (y - horizon) / (CANVAS_H - horizon);
      const z = (1 / Math.max(0.08, depth) - 1) / camK;
      const curveOffset = this.roadCurve * z * z * 92;
      const centerX = CANVAS_W / 2 + curveOffset;
      const roadHalf = roadTop + (roadBottom - roadTop) * depth;
      const curbW = Math.max(2, Math.round(roadHalf * 0.085));

      const bandPhase = Math.floor(z * 14 + this.roadScroll * 1.45);
      const alt = Math.abs(bandPhase) % 2 === 0;

      // Ground shoulders
      ctx.fillStyle = alt ? shL : shD;
      ctx.fillRect(0, y, CANVAS_W, 2);

      // Curb edges
      ctx.fillStyle = alt ? cbL : cbD;
      ctx.fillRect(Math.round(centerX - roadHalf - curbW), y, Math.round((roadHalf + curbW) * 2), 2);

      // Main road surface
      ctx.fillStyle = alt ? rdL : rdD;
      ctx.fillRect(Math.round(centerX - roadHalf), y, Math.round(roadHalf * 2), 2);

      // Dashed 3-lane dividers!
      if (alt) {
        const divW = Math.max(1, Math.round(depth * 3));
        ctx.fillStyle = stripeCol;
        const leftDivX = Math.round(centerX - roadHalf * 0.33);
        const rightDivX = Math.round(centerX + roadHalf * 0.33);
        ctx.fillRect(leftDivX - Math.floor(divW / 2), y, divW, 2);
        ctx.fillRect(rightDivX - Math.floor(divW / 2), y, divW, 2);
      }
    }
  }

  private drawDepthSortedWorld(
    ctx: CanvasRenderingContext2D,
    biome: BiomeConfig,
    hideHuskyBack = false
  ): void {
    type DrawItem = { z: number; draw: () => void };
    const queue: DrawItem[] = [];

    // Roadside trees / lamps / houses
    for (const p of this.props) {
      if (p.z < 0.02 || p.z > 0.98) continue;
      queue.push({
        z: p.z,
        draw: () => {
          const pt = this.project(p.side * 2.18, p.z);
          drawRoadsideProp(ctx, biome.id, pt.x, pt.y, pt.scale, p.variant);
        },
      });
    }

    // Home cabin right at the end of the road
    if (this.homeApproaching) {
      queue.push({
        z: this.homeZ,
        draw: () => {
          const pt = this.project(0, this.homeZ);
          drawCozyHomeFrontScaled(ctx, pt.centerX, pt.y, Math.min(1.55, pt.scale * 1.15), this.globalTime);
        },
      });
    }

    // Collectibles
    for (const c of this.collectibles) {
      if (c.collected || c.z < 0.02 || c.z > 0.98) continue;
      queue.push({
        z: c.z,
        draw: () => {
          const pt = this.project(c.lane, c.z);
          const cy = pt.y - c.heightOffset * pt.scale;
          if (c.kind === 'bone') drawBoneScaled(ctx, pt.x, cy, pt.scale, this.globalTime + c.phase);
          else if (c.kind === 'fish') drawFishScaled(ctx, pt.x, cy, pt.scale, this.globalTime + c.phase);
          else if (c.kind === 'heart') drawHeartScaled(ctx, pt.x, cy, pt.scale, this.globalTime + c.phase);
          else drawScarfScaled(ctx, pt.x, cy, pt.scale, this.globalTime + c.phase);
        },
      });
    }

    // Obstacles & biteable critters
    for (const obs of this.obstacles) {
      if (obs.z < 0.01 || obs.z > 0.98) continue;
      queue.push({
        z: obs.z,
        draw: () => {
          const pt = this.project(obs.lane, obs.z);
          const ox = pt.x + obs.flyOffset;
          const oy = pt.y - obs.heightOffset * pt.scale + obs.flyY;
          const inBiteRange =
            obs.biteable &&
            !obs.bitten &&
            !obs.scared &&
            obs.z >= BITE_MIN_Z - 0.025 &&
            obs.z <= BITE_MAX_Z + 0.015 &&
            Math.abs(obs.lane - this.lanePos) <= 0.85;

          const shocked = obs.bitten || obs.scared;

          switch (obs.kind) {
            case 'cat':
              drawCatFrontScaled(ctx, ox, oy, pt.scale, this.globalTime + obs.phase, shocked, inBiteRange);
              break;
            case 'crow':
              drawBirdFrontScaled(ctx, ox, oy, pt.scale, this.globalTime + obs.phase, false, shocked, inBiteRange);
              break;
            case 'owl':
              drawBirdFrontScaled(ctx, ox, oy, pt.scale, this.globalTime + obs.phase, true, shocked, inBiteRange);
              break;
            case 'hedgehog':
              drawHedgehogFrontScaled(ctx, ox, oy, pt.scale, this.globalTime + obs.phase, shocked, inBiteRange);
              break;
            case 'crate':
              drawCrateScaled(ctx, ox, oy, pt.scale);
              break;
            case 'bench':
              drawBenchScaled(ctx, ox, oy, pt.scale);
              break;
            case 'cone':
              drawConeScaled(ctx, ox, oy, pt.scale);
              break;
            case 'snowman':
              drawSnowmanScaled(ctx, ox, oy, pt.scale);
              break;
            case 'puddle':
              drawPuddleScaled(ctx, ox, oy, pt.scale, this.globalTime);
              break;
          }
        },
      });
    }

    // Husky at HUSKY_Z (hidden in first-person where ears/paws/snout frame the view)
    if (!hideHuskyBack) {
      queue.push({
        z: HUSKY_Z,
        draw: () => {
          const hurtFlash =
            this.invincibleTimer > 0 && Math.floor(this.invincibleTimer * 18) % 2 === 0;
          if (hurtFlash) return;
          const hp = this.project(this.lanePos, HUSKY_Z);
          drawHuskyBack(ctx, {
            cx: hp.x,
            groundY: hp.y,
            jumpHeight: this.jumpHeight,
            runPhase: this.runPhase,
            lean: this.lean,
            ducking: this.isDuckingNow(),
            biting: this.biteTimer > 0,
            barking: this.barkTimer > 0,
            turbo: this.turboTimer > 0,
            victoryWag: this.homeReached ? this.globalTime : 0,
            idle: this.homeReached,
            hurtBlink: this.invincibleTimer > 0.8,
            breedId: this.stats.equippedBreed,
            outfitId: this.stats.equippedOutfit,
          });
        },
      });
    }

    // Sort strictly back-to-front (largest z drawn first)
    queue.sort((a, b) => b.z - a.z);
    for (const item of queue) {
      item.draw();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      if (p.shape === 'heart') {
        drawPixelHeartSmall(ctx, p.x, p.y, p.color);
      } else if (p.shape === 'feather') {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 5, 2);
        ctx.fillRect(Math.round(p.x) + 1, Math.round(p.y) - 1, 2, 1);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawWeather(ctx: CanvasRenderingContext2D, mode: BiomeConfig['weather']): void {
    for (const m of this.weather) {
      if (mode === 'fireflies' || mode === 'stars') {
        ctx.globalAlpha = 0.35 + Math.abs(Math.sin(m.phase)) * 0.65;
      } else {
        ctx.globalAlpha = 0.85;
      }
      ctx.fillStyle = m.color;
      ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
    }
    ctx.globalAlpha = 1;
  }
}
