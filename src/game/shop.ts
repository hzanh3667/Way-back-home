import type { BiomeId, CameraViewId, DifficultyId, DogBreedId, MapId, OutfitId, SavedStats } from './types';

export type ShopCategory = 'outfit' | 'breed' | 'map';
export type RarityTier = 'common' | 'rare' | 'epic';

export interface BreedDef {
  id: DogBreedId;
  name: string;
  price: number;
  rarity: RarityTier;
  desc: string;
  furDark: string;
  furSlate: string;
  furBackSheen: string;
  furLight: string;
  furShade: string;
  pawPad: string;
  earInner: string;
  tailTip: string;
  isFluffy?: boolean;
  isShort?: boolean;
}

export interface OutfitDef {
  id: OutfitId;
  name: string;
  price: number;
  rarity: RarityTier;
  desc: string;
  swatch: string;
}

export interface MapDef {
  id: MapId;
  name: string;
  price: number;
  rarity: RarityTier;
  desc: string;
  biomeIds: BiomeId[];
  defaultCamera: CameraViewId;
  swatchTop: string;
  swatchBottom: string;
}

export const GACHA_PRICE = 200;

export const RARITY_LABELS: Record<RarityTier, string> = {
  common: 'Phổ thông',
  rare: 'Khá hiếm',
  epic: 'Cực hiếm',
};

export const RARITY_WEIGHTS: Record<RarityTier, number> = {
  common: 60,
  rare: 28,
  epic: 12,
};

export const DOG_BREEDS: BreedDef[] = [
  {
    id: 'husky',
    name: 'Husky Xám',
    price: 0,
    rarity: 'common',
    desc: 'Chú chó mặc định lanh lợi, đuôi cuộn tròn.',
    furDark: '#344054',
    furSlate: '#566780',
    furBackSheen: '#687b96',
    furLight: '#f4f7fc',
    furShade: '#ccd6e6',
    pawPad: '#4f4652',
    earInner: '#e8a2ad',
    tailTip: '#ffffff',
  },
  {
    id: 'shiba',
    name: 'Shiba Vàng',
    price: 190,
    rarity: 'common',
    desc: 'Bộ lông vàng mật ong, má trắng cực đáng yêu.',
    furDark: '#b36b28',
    furSlate: '#de8f3f',
    furBackSheen: '#edaa5c',
    furLight: '#fff3db',
    furShade: '#e8cfa4',
    pawPad: '#594235',
    earInner: '#f0b6a6',
    tailTip: '#fff7e6',
  },
  {
    id: 'corgi',
    name: 'Corgi Chân Ngắn',
    price: 260,
    rarity: 'rare',
    desc: 'Thân tròn mũm mĩm, dáng chạy lắc lư vui mắt.',
    furDark: '#a65d28',
    furSlate: '#d6853c',
    furBackSheen: '#eb9f57',
    furLight: '#fff8ec',
    furShade: '#ebd8bd',
    pawPad: '#5e453b',
    earInner: '#f0a8b0',
    tailTip: '#fff5e0',
    isShort: true,
  },
  {
    id: 'samoyed',
    name: 'Samoyed Bông',
    price: 320,
    rarity: 'epic',
    desc: 'Trắng muốt bồng bềnh như đám mây tuyết.',
    furDark: '#b8c6db',
    furSlate: '#dde6f2',
    furBackSheen: '#eef4fa',
    furLight: '#ffffff',
    furShade: '#d4dfed',
    pawPad: '#5e5663',
    earInner: '#f2b8c4',
    tailTip: '#ffffff',
    isFluffy: true,
  },
  {
    id: 'alaska',
    name: 'Alaska Nâu',
    price: 360,
    rarity: 'epic',
    desc: 'Bộ lông nâu sô-cô-la dày ấm sang trọng.',
    furDark: '#4d3020',
    furSlate: '#784e36',
    furBackSheen: '#8f6045',
    furLight: '#f7ece1',
    furShade: '#d9c5b2',
    pawPad: '#3d2a22',
    earInner: '#d99891',
    tailTip: '#fff7ed',
    isFluffy: true,
  },
  {
    id: 'ice_husky',
    name: 'Husky Băng Lam',
    price: 400,
    rarity: 'epic',
    desc: 'Lông ánh xanh băng hiếm có, nổi bật trên mọi chặng.',
    furDark: '#23426e',
    furSlate: '#3e6fa8',
    furBackSheen: '#5f94cc',
    furLight: '#eaf7ff',
    furShade: '#bad9f0',
    pawPad: '#2c3d59',
    earInner: '#a3dcff',
    tailTip: '#ffffff',
    isFluffy: true,
  },
];

export const OUTFITS: OutfitDef[] = [
  {
    id: 'red_scarf',
    name: 'Khăn Đỏ Cổ Điển',
    price: 0,
    rarity: 'common',
    desc: 'Chiếc khăn đỏ ấm áp theo Husky từ đầu.',
    swatch: '#e04f4f',
  },
  {
    id: 'ocean_scarf',
    name: 'Khăn Xanh Biển',
    price: 150,
    rarity: 'common',
    desc: 'Màu xanh biển dịu mát, bay phấp phới.',
    swatch: '#3b9be0',
  },
  {
    id: 'gold_bow',
    name: 'Nơ Vàng Hoàng Gia',
    price: 200,
    rarity: 'common',
    desc: 'Chiếc nơ vàng xinh xắn nổi bật sau cổ.',
    swatch: '#f2bd41',
  },
  {
    id: 'hero_cape',
    name: 'Áo Choàng Anh Hùng',
    price: 270,
    rarity: 'rare',
    desc: 'Áo choàng đỏ viền vàng bay tung gió.',
    swatch: '#c9384a',
  },
  {
    id: 'winter_beanie',
    name: 'Mũ Len Mùa Đông',
    price: 310,
    rarity: 'rare',
    desc: 'Mũ len xanh đỏ kèm quả bông trắng siêu cute.',
    swatch: '#46b083',
  },
  {
    id: 'royal_crown',
    name: 'Vương Miện Ánh Sao',
    price: 380,
    rarity: 'epic',
    desc: 'Vương miện vàng lấp lánh đính ngọc đỏ.',
    swatch: '#ffd452',
  },
  {
    id: 'wizard_hat',
    name: 'Mũ Phù Thủy Sao',
    price: 400,
    rarity: 'epic',
    desc: 'Mũ chóp tím huyền bí điểm sao vàng.',
    swatch: '#7d52c7',
  },
];

export const MAPS: MapDef[] = [
  {
    id: 'classic_journey',
    name: 'Hành Trình Cổ Điển',
    price: 0,
    rarity: 'common',
    desc: '4 chặng: Công viên, Khu phố, Rừng tuyết & Về nhà.',
    biomeIds: ['park', 'town', 'snow', 'home'],
    defaultCamera: 'behind',
    swatchTop: '#4c8ac2',
    swatchBottom: '#f2ca8a',
  },
  {
    id: 'suburbs_map',
    name: 'Ngoại Ô Yên Bình',
    price: 160,
    rarity: 'common',
    desc: 'Cánh đồng nắng vàng, hàng rào gỗ và gió mát.',
    biomeIds: ['suburbs', 'park', 'suburbs', 'home'],
    defaultCamera: 'side_right',
    swatchTop: '#60a8c9',
    swatchBottom: '#d9ebb2',
  },
  {
    id: 'city_map',
    name: 'Thành Phố Rực Rỡ',
    price: 250,
    rarity: 'rare',
    desc: 'Đại lộ đêm ánh đèn, nhà cao tầng và đom đóm.',
    biomeIds: ['town', 'city', 'city', 'home'],
    defaultCamera: 'top_down',
    swatchTop: '#241e4d',
    swatchBottom: '#e07a6c',
  },
  {
    id: 'desert_map',
    name: 'Sa Mạc Hoàng Hôn',
    price: 330,
    rarity: 'epic',
    desc: 'Cồn cát vàng rực, xương rồng và trời cam rực rỡ.',
    biomeIds: ['desert', 'desert', 'park', 'home'],
    defaultCamera: 'side_left',
    swatchTop: '#c45b3e',
    swatchBottom: '#ffd382',
  },
  {
    id: 'arctic_map',
    name: 'Thị Trấn Băng Tuyết',
    price: 400,
    rarity: 'epic',
    desc: 'Đường băng xanh biếc, cực quang và tuyết rơi dày.',
    biomeIds: ['snow', 'arctic', 'arctic', 'home'],
    defaultCamera: 'first_person',
    swatchTop: '#10244a',
    swatchBottom: '#6ce3cc',
  },
];

export function getBreedDef(id: DogBreedId): BreedDef {
  return DOG_BREEDS.find((b) => b.id === id) || DOG_BREEDS[0];
}

export function getOutfitDef(id: OutfitId): OutfitDef {
  return OUTFITS.find((o) => o.id === id) || OUTFITS[0];
}

export function getMapDef(id: MapId): MapDef {
  return MAPS.find((m) => m.id === id) || MAPS[0];
}

export function computeBoneReward(score: number, difficulty: DifficultyId): number {
  // Maps score cleanly into [10..30] bones based on run performance!
  const bonusBase = difficulty === 'swift' ? 4 : difficulty === 'classic' ? 2 : 0;
  const scaled = Math.floor(score / 420);
  return Math.max(10, Math.min(30, 10 + bonusBase + scaled));
}

export interface GachaReward {
  category: ShopCategory;
  id: string;
  name: string;
  price: number;
  rarity: RarityTier;
}

export function getUnownedShopItems(stats: SavedStats): GachaReward[] {
  const pool: GachaReward[] = [];
  for (const o of OUTFITS) {
    if (o.price > 0 && !stats.ownedOutfits.includes(o.id)) {
      pool.push({ category: 'outfit', id: o.id, name: o.name, price: o.price, rarity: o.rarity });
    }
  }
  for (const b of DOG_BREEDS) {
    if (b.price > 0 && !stats.ownedBreeds.includes(b.id)) {
      pool.push({ category: 'breed', id: b.id, name: b.name, price: b.price, rarity: b.rarity });
    }
  }
  for (const m of MAPS) {
    if (m.price > 0 && !stats.ownedMaps.includes(m.id)) {
      pool.push({ category: 'map', id: m.id, name: m.name, price: m.price, rarity: m.rarity });
    }
  }
  return pool;
}

export function rollRandomItem(stats: SavedStats): GachaReward | null {
  const pool = getUnownedShopItems(stats);
  if (pool.length === 0) return null;

  // Lower-priced items appear noticeably more frequently than expensive ones!
  const weighted = pool.map((item) => {
    const base = RARITY_WEIGHTS[item.rarity];
    const priceFactor = 460 - item.price; // 150 -> 310, 400 -> 60
    return { item, weight: base + priceFactor * 0.16 };
  });

  const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);
  let r = Math.random() * totalWeight;
  for (const entry of weighted) {
    r -= entry.weight;
    if (r <= 0) return entry.item;
  }
  return weighted[0].item;
}
