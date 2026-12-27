import { useEffect, useRef, useState } from 'react';
import { Bone, Check, Gift, X } from 'lucide-react';
import { CAMERA_VIEWS } from '../game/constants';
import {
  DOG_BREEDS,
  GACHA_PRICE,
  MAPS,
  OUTFITS,
  RARITY_LABELS,
  getUnownedShopItems,
} from '../game/shop';
import type { GachaReward, RarityTier, ShopCategory } from '../game/shop';
import { drawHuskyBack } from '../game/sprites';
import type { DogBreedId, OutfitId, SavedStats } from '../game/types';

type ShopTab = 'outfit' | 'breed' | 'map' | 'gacha';

const RARITY_COLOR: Record<RarityTier, string> = {
  common: 'text-[#cfd6ea]',
  rare: 'text-[#7fd4ff]',
  epic: 'text-[#ffe066]',
};

interface ShopModalProps {
  stats: SavedStats;
  onBuyAndEquip: (category: ShopCategory, id: string, price: number) => boolean;
  onEquip: (category: ShopCategory, id: string) => void;
  onRollGacha: () => { ok: boolean; reason?: 'no_bones' | 'all_owned'; reward?: GachaReward };
  onClose: () => void;
}

function DogPreviewCanvas({
  breedId,
  outfitId,
}: {
  breedId: DogBreedId;
  outfitId: OutfitId;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = 96;
    canvas.height = 86;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let raf = 0;
    const start = performance.now();
    const draw = (ts: number) => {
      const t = (ts - start) / 1000;
      ctx.clearRect(0, 0, 96, 86);
      // Soft ground disc
      ctx.fillStyle = '#252d52';
      ctx.fillRect(22, 68, 52, 8);
      ctx.fillStyle = '#343f6e';
      ctx.fillRect(28, 70, 40, 4);

      drawHuskyBack(ctx, {
        cx: 48,
        groundY: 71,
        jumpHeight: 0,
        runPhase: t * 1.15,
        lean: Math.sin(t * 2) * 0.14,
        ducking: false,
        biting: false,
        barking: false,
        turbo: false,
        victoryWag: t,
        idle: true,
        hurtBlink: false,
        breedId,
        outfitId,
      });
      raf = window.requestAnimationFrame(draw);
    };
    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [breedId, outfitId]);

  return (
    <canvas
      ref={ref}
      className="pixel-canvas w-[112px] h-[100px] sm:w-[132px] sm:h-[118px] bg-[#141a33] border border-[#343e66] shrink-0"
    />
  );
}

export function ShopModal({
  stats,
  onBuyAndEquip,
  onEquip,
  onRollGacha,
  onClose,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('outfit');
  const [previewBreed, setPreviewBreed] = useState<DogBreedId>(stats.equippedBreed);
  const [previewOutfit, setPreviewOutfit] = useState<OutfitId>(stats.equippedOutfit);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lastReward, setLastReward] = useState<GachaReward | null>(null);
  const [rolling, setRolling] = useState(false);

  const unownedPool = getUnownedShopItems(stats);
  const tabs: Array<{ id: ShopTab; label: string }> = [
    { id: 'outfit', label: 'Trang phục' },
    { id: 'breed', label: 'Giống chó' },
    { id: 'map', label: 'Bản đồ' },
    { id: 'gacha', label: 'Rương 200' },
  ];

  const handleBuy = (category: ShopCategory, id: string, price: number, name: string) => {
    setLastReward(null);
    if (stats.boneCurrency < price) {
      setFeedback(`Cần thêm ${price - stats.boneCurrency} khúc xương để mua.`);
      return;
    }
    const ok = onBuyAndEquip(category, id, price);
    if (ok) {
      setFeedback(`Đã sở hữu & trang bị ${name}!`);
      if (category === 'breed') setPreviewBreed(id as DogBreedId);
      if (category === 'outfit') setPreviewOutfit(id as OutfitId);
    }
  };

  const handleRoll = () => {
    if (rolling) return;
    setFeedback(null);
    if (unownedPool.length === 0) {
      setFeedback('Bạn đã sở hữu trọn bộ vật phẩm trong cửa hàng!');
      return;
    }
    if (stats.boneCurrency < GACHA_PRICE) {
      setFeedback(`Cần thêm ${GACHA_PRICE - stats.boneCurrency} khúc xương để mở rương.`);
      return;
    }
    setRolling(true);
    setLastReward(null);
    window.setTimeout(() => {
      const res = onRollGacha();
      setRolling(false);
      if (res.ok && res.reward) {
        setLastReward(res.reward);
        if (res.reward.category === 'breed') setPreviewBreed(res.reward.id as DogBreedId);
        if (res.reward.category === 'outfit') setPreviewOutfit(res.reward.id as OutfitId);
      } else if (res.reason === 'no_bones') {
        setFeedback('Chưa đủ 200 khúc xương.');
      } else {
        setFeedback('Bạn đã mở hết toàn bộ cửa hàng!');
      }
    }, 360);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0a0e1f]/80 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="pixel-panel bg-[#19203d] border border-[#4a5582] w-full max-w-[780px] max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shop-title"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3 border-b border-[#2e365c] flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <h2
              id="shop-title"
              className="text-xl sm:text-2xl font-bold text-[#ffe59e] whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Cửa hàng xương
            </h2>
            <div className="flex items-center gap-1.5 text-sm font-mono font-bold tabular-nums text-[#ffe9a8]">
              <Bone className="w-4 h-4" />
              <span>{stats.boneCurrency.toLocaleString('vi-VN')}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa hàng"
            className="h-8 w-8 flex items-center justify-center border border-[#363f6b] bg-[#141a33] hover:bg-[#242c52] text-[#cfd6ea] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-2 flex items-center gap-1.5 overflow-x-auto">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setFeedback(null);
                  setPreviewBreed(stats.equippedBreed);
                  setPreviewOutfit(stats.equippedOutfit);
                }}
                className={`px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#e8a848] text-[#1a1524] border-[#ffd47a]'
                    : 'bg-[#141a33] text-[#cfd6ea] border-[#323a61] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div className="mx-4 sm:mx-6 mt-1 px-3 py-1.5 text-xs bg-[#12172e] border border-[#4a5582] text-[#ffe8a8]">
            {feedback}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-3 flex flex-col md:flex-row gap-4 min-h-0">
          {/* Live animated dog preview sidebar */}
          {(tab === 'outfit' || tab === 'breed' || tab === 'gacha') && (
            <div className="flex md:flex-col items-center md:items-center gap-3 md:w-[156px] shrink-0 pb-2 md:pb-0 border-b md:border-b-0 md:border-r border-[#2b3357] md:pr-4">
              <DogPreviewCanvas breedId={previewBreed} outfitId={previewOutfit} />
              <div className="text-left md:text-center text-xs space-y-0.5">
                <div className="font-semibold text-[#ffe59e]">
                  {DOG_BREEDS.find((b) => b.id === previewBreed)?.name}
                </div>
                <div className="text-[#c7cde0]">
                  {OUTFITS.find((o) => o.id === previewOutfit)?.name}
                </div>
                <p className="text-[11px] text-[#8d97ba] pt-1">
                  Xem trước trực tiếp khi chạy
                </p>
              </div>
            </div>
          )}

          {/* Tab content */}
          <div className="flex-1 min-w-0">
            {tab === 'outfit' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {OUTFITS.map((item) => {
                  const owned = stats.ownedOutfits.includes(item.id);
                  const equipped = stats.equippedOutfit === item.id;
                  return (
                    <div
                      key={item.id}
                      onMouseEnter={() => setPreviewOutfit(item.id)}
                      onClick={() => setPreviewOutfit(item.id)}
                      className={`p-3 border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                        equipped
                          ? 'bg-[#232c52] border-[#f0b956]'
                          : 'bg-[#141a33] border-[#2e365c] hover:border-[#4c5787]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 shrink-0 border border-[#0c0f1d]"
                              style={{ backgroundColor: item.swatch }}
                            />
                            <span className="text-sm font-semibold text-[#f4ede1] truncate">
                              {item.name}
                            </span>
                          </div>
                          <div className={`text-[11px] mt-0.5 ${RARITY_COLOR[item.rarity]}`}>
                            {RARITY_LABELS[item.rarity]}
                          </div>
                        </div>
                        {!owned && (
                          <span className="flex items-center gap-1 text-xs font-mono font-bold tabular-nums text-[#ffe9a8] shrink-0">
                            <Bone className="w-3.5 h-3.5" />
                            {item.price}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#b8c0da] leading-snug">{item.desc}</p>
                      <div className="flex justify-end">
                        {equipped ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#ffe082]">
                            <Check className="w-3.5 h-3.5" /> Đang mặc
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEquip('outfit', item.id);
                              setPreviewOutfit(item.id);
                              setFeedback(`Đã mặc ${item.name}.`);
                            }}
                            className="pixel-btn px-3 py-1 bg-[#2e3a66] text-[#f4ede1] text-xs font-semibold cursor-pointer"
                          >
                            Mặc ngay
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleBuy('outfit', item.id, item.price, item.name);
                            }}
                            className={`pixel-btn px-3 py-1 text-xs font-bold cursor-pointer ${
                              stats.boneCurrency >= item.price
                                ? 'bg-[#e86348] text-[#fff8ee]'
                                : 'bg-[#2a314f] text-[#8d96b8]'
                            }`}
                          >
                            Mua · {item.price}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'breed' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DOG_BREEDS.map((item) => {
                  const owned = stats.ownedBreeds.includes(item.id);
                  const equipped = stats.equippedBreed === item.id;
                  return (
                    <div
                      key={item.id}
                      onMouseEnter={() => setPreviewBreed(item.id)}
                      onClick={() => setPreviewBreed(item.id)}
                      className={`p-3 border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                        equipped
                          ? 'bg-[#232c52] border-[#f0b956]'
                          : 'bg-[#141a33] border-[#2e365c] hover:border-[#4c5787]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 shrink-0 border border-[#0c0f1d]"
                              style={{ backgroundColor: item.furSlate }}
                            />
                            <span className="text-sm font-semibold text-[#f4ede1] truncate">
                              {item.name}
                            </span>
                          </div>
                          <div className={`text-[11px] mt-0.5 ${RARITY_COLOR[item.rarity]}`}>
                            {RARITY_LABELS[item.rarity]}
                          </div>
                        </div>
                        {!owned && (
                          <span className="flex items-center gap-1 text-xs font-mono font-bold tabular-nums text-[#ffe9a8] shrink-0">
                            <Bone className="w-3.5 h-3.5" />
                            {item.price}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#b8c0da] leading-snug">{item.desc}</p>
                      <div className="flex justify-end">
                        {equipped ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#ffe082]">
                            <Check className="w-3.5 h-3.5" /> Đang chọn
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEquip('breed', item.id);
                              setPreviewBreed(item.id);
                              setFeedback(`Đã đổi sang ${item.name}.`);
                            }}
                            className="pixel-btn px-3 py-1 bg-[#2e3a66] text-[#f4ede1] text-xs font-semibold cursor-pointer"
                          >
                            Chọn
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleBuy('breed', item.id, item.price, item.name);
                            }}
                            className={`pixel-btn px-3 py-1 text-xs font-bold cursor-pointer ${
                              stats.boneCurrency >= item.price
                                ? 'bg-[#e86348] text-[#fff8ee]'
                                : 'bg-[#2a314f] text-[#8d96b8]'
                            }`}
                          >
                            Mua · {item.price}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'map' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MAPS.map((item) => {
                  const owned = stats.ownedMaps.includes(item.id);
                  const equipped = stats.equippedMap === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`p-3 border flex flex-col justify-between gap-2 ${
                        equipped
                          ? 'bg-[#232c52] border-[#f0b956]'
                          : 'bg-[#141a33] border-[#2e365c]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#f4ede1] truncate">
                            {item.name}
                          </div>
                          <div className={`text-[11px] mt-0.5 ${RARITY_COLOR[item.rarity]}`}>
                            {RARITY_LABELS[item.rarity]} · {CAMERA_VIEWS[item.defaultCamera].label}
                          </div>
                        </div>
                        {!owned && (
                          <span className="flex items-center gap-1 text-xs font-mono font-bold tabular-nums text-[#ffe9a8] shrink-0">
                            <Bone className="w-3.5 h-3.5" />
                            {item.price}
                          </span>
                        )}
                      </div>
                      <div
                        className="h-7 w-full border border-[#2f3961]"
                        style={{
                          background: `linear-gradient(180deg, ${item.swatchTop} 0%, ${item.swatchBottom} 100%)`,
                        }}
                      />
                      <p className="text-xs text-[#b8c0da] leading-snug">{item.desc}</p>
                      <div className="flex justify-end">
                        {equipped ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#ffe082]">
                            <Check className="w-3.5 h-3.5" /> Đang chọn
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => {
                              onEquip('map', item.id);
                              setFeedback(`Đã chọn bản đồ ${item.name}.`);
                            }}
                            className="pixel-btn px-3 py-1 bg-[#2e3a66] text-[#f4ede1] text-xs font-semibold cursor-pointer"
                          >
                            Chọn bản đồ
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleBuy('map', item.id, item.price, item.name)}
                            className={`pixel-btn px-3 py-1 text-xs font-bold cursor-pointer ${
                              stats.boneCurrency >= item.price
                                ? 'bg-[#e86348] text-[#fff8ee]'
                                : 'bg-[#2a314f] text-[#8d96b8]'
                            }`}
                          >
                            Mở khóa · {item.price}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'gacha' && (
              <div className="bg-[#141a33] border border-[#343e66] p-4 sm:p-5 flex flex-col items-center text-center gap-3">
                <Gift
                  className={`w-10 h-10 text-[#ffe066] ${rolling ? 'animate-bounce' : ''}`}
                />
                <div>
                  <h3
                    className="text-xl font-bold text-[#ffe59e]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Rương xương ngẫu nhiên
                  </h3>
                  <p className="mt-1 text-xs text-[#c7cde0] max-w-sm">
                    Dùng <strong className="text-[#ffe9a8]">{GACHA_PRICE} khúc xương</strong> để mở ngẫu nhiên 1 món chưa sở hữu (trang phục, giống chó hoặc bản đồ mới).
                  </p>
                </div>

                <div className="text-xs text-[#aeb7d6] font-mono tabular-nums">
                  Phổ thông 60% · Khá hiếm 28% · Cực hiếm 12%
                </div>

                <div className="text-xs text-[#9aa5c7]">
                  Còn lại trong kho: <strong className="text-[#f4ede1]">{unownedPool.length}</strong> vật phẩm chưa mở
                </div>

                <button
                  type="button"
                  disabled={rolling || unownedPool.length === 0}
                  onClick={handleRoll}
                  className={`pixel-btn px-6 py-2.5 text-sm font-bold cursor-pointer ${
                    unownedPool.length === 0
                      ? 'bg-[#2b345c] text-[#8d96b8] cursor-not-allowed'
                      : stats.boneCurrency >= GACHA_PRICE
                        ? 'bg-[#e8a848] text-[#1a1524]'
                        : 'bg-[#2b345c] text-[#9aa5c7]'
                  }`}
                >
                  {rolling
                    ? 'Đang mở rương...'
                    : unownedPool.length === 0
                      ? 'Đã sở hữu trọn bộ'
                      : `Quay ngẫu nhiên · ${GACHA_PRICE} xương`}
                </button>

                {lastReward && (
                  <div className="mt-1 w-full max-w-xs p-3 bg-[#1f284d] border border-[#f0b956] text-center">
                    <div className="text-[11px] text-[#ffe082]">
                      Chúc mừng bạn nhận được!
                    </div>
                    <div className="mt-0.5 text-base font-bold text-[#fff8ee]">
                      {lastReward.name}
                    </div>
                    <div className={`text-xs ${RARITY_COLOR[lastReward.rarity]}`}>
                      {RARITY_LABELS[lastReward.rarity]} · Giá trị {lastReward.price} xương
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
