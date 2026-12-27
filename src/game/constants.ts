import type { BiomeConfig, BiomeId, CameraViewId, DifficultyConfig, DifficultyId, SavedStats } from './types';

export const CANVAS_W = 480;
export const CANVAS_H = 270;
export const HORIZON_Y = 108;

export const HUSKY_Z = 0.085;
export const BITE_MIN_Z = 0.055;
export const BITE_MAX_Z = 0.255;

export const PROJ = {
  camK: 7.4,
  roadHalfBottom: 158,
  roadHalfTop: 14,
  laneSpacingFactor: 0.62,
};

export const PHYSICS = {
  gravity: 860,
  jumpVelocity: -305,
  doubleJumpVelocity: -265,
  maxFallSpeed: 420,
  duckDuration: 0.42,
  maxDuckDuration: 3.5,
  laneLerpSpeed: 13.5,
  biteDuration: 0.26,
  biteCooldown: 0.36,
  barkCooldown: 2.2,
  invincibleDuration: 1.35,
  turboDuration: 5.5,
};

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  cozy: {
    id: 'cozy',
    label: 'Thư giãn',
    subtitle: '4 tim · Tốc độ dịu nhẹ',
    maxHearts: 4,
    speedMultiplier: 0.85,
    scoreMultiplier: 1.0,
    spawnGapMultiplier: 1.24,
  },
  classic: {
    id: 'classic',
    label: 'Cổ điển',
    subtitle: '3 tim · Nhịp độ cân bằng',
    maxHearts: 3,
    speedMultiplier: 1.0,
    scoreMultiplier: 1.25,
    spawnGapMultiplier: 1.0,
  },
  swift: {
    id: 'swift',
    label: 'Nhanh nhẹn',
    subtitle: '3 tim · Thử thách cao hơn',
    maxHearts: 3,
    speedMultiplier: 1.18,
    scoreMultiplier: 1.6,
    spawnGapMultiplier: 0.86,
  },
};

export const BIOME_CATALOG: Record<BiomeId, BiomeConfig> = {
  park: {
    id: 'park',
    index: 0,
    name: 'Công Viên Lá Vàng',
    shortName: 'Công viên',
    distanceMeters: 220,
    skyTop: '#4c8ac2',
    skyMid: '#7cb8db',
    skyBottom: '#f2ca8a',
    sunOrMoonColor: '#ffe99e',
    farHillColor: '#588a6d',
    shoulderLight: '#6eab54',
    shoulderDark: '#5b9644',
    roadLight: '#c9a679',
    roadDark: '#b89467',
    curbLight: '#e8d7bc',
    curbDark: '#a87d4f',
    laneStripeColor: '#ebd7b5',
    weather: 'leaves',
    baseSpeed: 0.42,
  },
  town: {
    id: 'town',
    index: 1,
    name: 'Khu Phố Đèn Vàng',
    shortName: 'Khu phố',
    distanceMeters: 240,
    skyTop: '#3c2a63',
    skyMid: '#8f4d6d',
    skyBottom: '#f0945d',
    sunOrMoonColor: '#ffd485',
    farHillColor: '#3f325c',
    shoulderLight: '#4e4863',
    shoulderDark: '#3f3952',
    roadLight: '#636075',
    roadDark: '#545166',
    curbLight: '#f0b849',
    curbDark: '#393647',
    laneStripeColor: '#ffe099',
    weather: 'fireflies',
    baseSpeed: 0.47,
  },
  snow: {
    id: 'snow',
    index: 2,
    name: 'Rừng Thông Tuyết Rơi',
    shortName: 'Rừng tuyết',
    distanceMeters: 250,
    skyTop: '#162344',
    skyMid: '#233b67',
    skyBottom: '#5a7ea8',
    sunOrMoonColor: '#f7f1d0',
    farHillColor: '#344f73',
    shoulderLight: '#edf5fc',
    shoulderDark: '#d8e8f5',
    roadLight: '#a9c3de',
    roadDark: '#94b0cf',
    curbLight: '#ffffff',
    curbDark: '#7596ba',
    laneStripeColor: '#eef6fc',
    weather: 'snow',
    baseSpeed: 0.51,
  },
  home: {
    id: 'home',
    index: 3,
    name: 'Con Đường Về Nhà',
    shortName: 'Về nhà',
    distanceMeters: 230,
    skyTop: '#101836',
    skyMid: '#1f2e5e',
    skyBottom: '#425285',
    sunOrMoonColor: '#fff0b3',
    farHillColor: '#253159',
    shoulderLight: '#4b7d50',
    shoulderDark: '#3c6941',
    roadLight: '#9c8671',
    roadDark: '#87725e',
    curbLight: '#f2e0be',
    curbDark: '#5c4b3c',
    laneStripeColor: '#ffe3a8',
    weather: 'stars',
    baseSpeed: 0.54,
  },
  suburbs: {
    id: 'suburbs',
    index: 0,
    name: 'Ngoại Ô Yên Bình',
    shortName: 'Ngoại ô',
    distanceMeters: 230,
    skyTop: '#5ca3cc',
    skyMid: '#93cde3',
    skyBottom: '#f2e3b6',
    sunOrMoonColor: '#fff0a8',
    farHillColor: '#6b9c6e',
    shoulderLight: '#82bd55',
    shoulderDark: '#70ab46',
    roadLight: '#d1b78e',
    roadDark: '#bfa47a',
    curbLight: '#f7f1e1',
    curbDark: '#b3956f',
    laneStripeColor: '#fff4db',
    weather: 'leaves',
    baseSpeed: 0.44,
  },
  city: {
    id: 'city',
    index: 1,
    name: 'Thành Phố Rực Rỡ',
    shortName: 'Thành phố',
    distanceMeters: 245,
    skyTop: '#191942',
    skyMid: '#4c326e',
    skyBottom: '#e07a6c',
    sunOrMoonColor: '#ffe19c',
    farHillColor: '#26234f',
    shoulderLight: '#3c3b54',
    shoulderDark: '#2f2e45',
    roadLight: '#4d4c63',
    roadDark: '#414057',
    curbLight: '#f5b84c',
    curbDark: '#2c2c3d',
    laneStripeColor: '#ffe89c',
    weather: 'fireflies',
    baseSpeed: 0.5,
  },
  desert: {
    id: 'desert',
    index: 2,
    name: 'Sa Mạc Hoàng Hôn',
    shortName: 'Sa mạc',
    distanceMeters: 240,
    skyTop: '#b54c38',
    skyMid: '#e08448',
    skyBottom: '#ffcf7d',
    sunOrMoonColor: '#fff3ba',
    farHillColor: '#c97b42',
    shoulderLight: '#ebba71',
    shoulderDark: '#dba558',
    roadLight: '#d99e5f',
    roadDark: '#c78c4e',
    curbLight: '#f7dbb0',
    curbDark: '#a66d37',
    laneStripeColor: '#ffedc9',
    weather: 'sand',
    baseSpeed: 0.48,
  },
  arctic: {
    id: 'arctic',
    index: 2,
    name: 'Thị Trấn Băng Tuyết',
    shortName: 'Băng tuyết',
    distanceMeters: 250,
    skyTop: '#0c2042',
    skyMid: '#184266',
    skyBottom: '#57b8ad',
    sunOrMoonColor: '#e8fffb',
    farHillColor: '#2b5f7a',
    shoulderLight: '#e3f5fc',
    shoulderDark: '#c9e6f5',
    roadLight: '#7dbbd6',
    roadDark: '#69a8c4',
    curbLight: '#ffffff',
    curbDark: '#4f88a6',
    laneStripeColor: '#e6faff',
    weather: 'snow',
    baseSpeed: 0.53,
  },
};

export const BIOMES: BiomeConfig[] = [
  BIOME_CATALOG.park,
  BIOME_CATALOG.town,
  BIOME_CATALOG.snow,
  BIOME_CATALOG.home,
];

export function buildStagesForMap(biomeIds: BiomeId[]): BiomeConfig[] {
  return biomeIds.map((id, index) => {
    const base = BIOME_CATALOG[id];
    const speedRamp = 0.42 + index * 0.04;
    return {
      ...base,
      index,
      name: `Chặng ${index + 1} · ${base.name}`,
      baseSpeed: Math.max(base.baseSpeed, speedRamp),
    };
  });
}

export const TOTAL_DISTANCE_METERS = BIOMES.reduce(
  (sum, b) => sum + b.distanceMeters,
  0
);

export const STORAGE_KEY = 'husky_ve_nha_save_v1';

export interface CameraViewMeta {
  id: CameraViewId;
  label: string;
  shortLabel: string;
  desc: string;
  isSideView: boolean;
}

export const CAMERA_VIEW_ORDER: CameraViewId[] = [
  'behind',
  'side_right',
  'side_left',
  'top_down',
  'first_person',
];

export const CAMERA_VIEWS: Record<CameraViewId, CameraViewMeta> = {
  behind: {
    id: 'behind',
    label: 'Đằng sau lưng',
    shortLabel: 'Sau lưng',
    desc: 'Góc nhìn thứ 3 kinh điển trên 3 làn đường.',
    isSideView: false,
  },
  side_right: {
    id: 'side_right',
    label: '2D bên phải',
    shortLabel: '2D Phải',
    desc: 'Chạy ngang từ trái sang phải kiểu cổ điển.',
    isSideView: true,
  },
  side_left: {
    id: 'side_left',
    label: '2D bên trái',
    shortLabel: '2D Trái',
    desc: 'Chạy ngang ngược từ phải sang trái.',
    isSideView: true,
  },
  top_down: {
    id: 'top_down',
    label: 'Từ trên xuống',
    shortLabel: 'Trên xuống',
    desc: 'Quan sát toàn cảnh 3 làn đường từ trên cao.',
    isSideView: false,
  },
  first_person: {
    id: 'first_person',
    label: 'Góc nhìn thứ nhất',
    shortLabel: 'Thứ nhất',
    desc: 'Hóa thân trực tiếp thành chú chó trên đường chạy.',
    isSideView: false,
  },
};

export const DEFAULT_STATS: SavedStats = {
  bestScore: 0,
  bestTimeSec: null,
  totalBones: 0,
  boneCurrency: 0,
  timesHome: 0,
  furthestPercent: 0,
  musicEnabled: true,
  sfxEnabled: true,
  difficulty: 'classic',
  hasSeenGuide: false,
  ownedBreeds: ['husky'],
  ownedOutfits: ['red_scarf'],
  ownedMaps: ['classic_journey'],
  equippedBreed: 'husky',
  equippedOutfit: 'red_scarf',
  equippedMap: 'classic_journey',
  preferredCamera: 'auto',
};
