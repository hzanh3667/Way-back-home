export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type DifficultyId = 'cozy' | 'classic' | 'swift';

export type BiomeId =
  | 'park'
  | 'town'
  | 'snow'
  | 'home'
  | 'suburbs'
  | 'city'
  | 'desert'
  | 'arctic';

export type DogBreedId =
  | 'husky'
  | 'shiba'
  | 'corgi'
  | 'samoyed'
  | 'alaska'
  | 'ice_husky';

export type OutfitId =
  | 'red_scarf'
  | 'ocean_scarf'
  | 'gold_bow'
  | 'hero_cape'
  | 'winter_beanie'
  | 'royal_crown'
  | 'wizard_hat';

export type MapId =
  | 'classic_journey'
  | 'suburbs_map'
  | 'city_map'
  | 'desert_map'
  | 'arctic_map';

export type CameraViewId =
  | 'behind'
  | 'side_right'
  | 'side_left'
  | 'top_down'
  | 'first_person';

export type Lane = -1 | 0 | 1;

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  subtitle: string;
  maxHearts: number;
  speedMultiplier: number;
  scoreMultiplier: number;
  spawnGapMultiplier: number;
}

export interface BiomeConfig {
  id: BiomeId;
  index: number;
  name: string;
  shortName: string;
  distanceMeters: number;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunOrMoonColor: string;
  farHillColor: string;
  shoulderLight: string;
  shoulderDark: string;
  roadLight: string;
  roadDark: string;
  curbLight: string;
  curbDark: string;
  laneStripeColor: string;
  weather: 'leaves' | 'fireflies' | 'snow' | 'stars' | 'sand';
  baseSpeed: number;
}

export type ObstacleKind =
  | 'crate'
  | 'cone'
  | 'bench'
  | 'puddle'
  | 'hedgehog'
  | 'cat'
  | 'crow'
  | 'owl'
  | 'snowman';

export type CollectibleKind = 'bone' | 'fish' | 'heart' | 'scarf';

export interface RoadObstacle {
  id: number;
  kind: ObstacleKind;
  lane: Lane;
  z: number;
  heightOffset: number;
  phase: number;
  biteable: boolean;
  scared: boolean;
  bitten: boolean;
  flySide: number;
  flyOffset: number;
  flyY: number;
  flyVy: number;
  hit: boolean;
  speedExtra: number;
}

export interface RoadCollectible {
  id: number;
  kind: CollectibleKind;
  lane: Lane;
  z: number;
  heightOffset: number;
  phase: number;
  collected: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  shape?: 'square' | 'heart' | 'feather';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface WeatherMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  color: string;
}

export interface BarkWave {
  z: number;
  life: number;
  maxLife: number;
}

export interface BiteSlash {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  hitSuccess: boolean;
}

export interface SavedStats {
  bestScore: number;
  bestTimeSec: number | null;
  totalBones: number;
  boneCurrency: number;
  timesHome: number;
  furthestPercent: number;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  difficulty: DifficultyId;
  hasSeenGuide: boolean;
  ownedBreeds: DogBreedId[];
  ownedOutfits: OutfitId[];
  ownedMaps: MapId[];
  equippedBreed: DogBreedId;
  equippedOutfit: OutfitId;
  equippedMap: MapId;
  preferredCamera: CameraViewId | 'auto';
}

export interface HudSnapshot {
  gameState: GameState;
  score: number;
  bestScore: number;
  bones: number;
  boneCurrency: number;
  earnedBonesLastRun: number;
  fish: number;
  hearts: number;
  maxHearts: number;
  distanceMeters: number;
  totalDistanceMeters: number;
  progress: number;
  stageIndex: number;
  stageName: string;
  stageShortName: string;
  barkReadyRatio: number;
  biteReadyRatio: number;
  turboRemaining: number;
  combo: number;
  elapsedSec: number;
  bittenCount: number;
  scaredCount: number;
  difficulty: DifficultyId;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  isNewRecord: boolean;
  stageBannerText: string | null;
  homeReached: boolean;
  canBiteTarget: boolean;
  isDucking: boolean;
  duckRemainingSec: number;
  cameraView: CameraViewId;
  preferredCamera: CameraViewId | 'auto';
}
