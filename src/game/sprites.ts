// Crisp pixel-art sprites for 3rd-person behind-the-back perspective
import { getBreedDef } from './shop';
import type { DogBreedId, OutfitId } from './types';

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.max(1, Math.round(w));
  const rh = Math.max(1, Math.round(h));
  ctx.fillStyle = color;
  ctx.fillRect(rx, ry, rw, rh);
}

// Helper for perspective-scaled pixel rectangles around an anchor (cx, bottomY)
function spx(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  s: number,
  ox: number,
  oy: number,
  w: number,
  h: number,
  color: string
): void {
  const rw = Math.max(1, Math.round(w * s));
  const rh = Math.max(1, Math.round(h * s));
  const rx = Math.round(cx + ox * s);
  const ry = Math.round(bottomY + oy * s);
  ctx.fillStyle = color;
  ctx.fillRect(rx, ry, rw, rh);
}

export interface HuskyBackDrawState {
  cx: number; // screen center X
  groundY: number; // shadow ground Y
  jumpHeight: number; // pixels above ground (>= 0)
  runPhase: number;
  lean: number; // -1 left .. +1 right
  ducking: boolean;
  biting: boolean;
  barking: boolean;
  turbo: boolean;
  victoryWag: number;
  idle: boolean;
  hurtBlink: boolean;
  breedId?: DogBreedId;
  outfitId?: OutfitId;
}

export function drawHuskyBack(ctx: CanvasRenderingContext2D, st: HuskyBackDrawState): void {
  const cx = Math.round(st.cx);
  const gy = Math.round(st.groundY);
  const lift = Math.round(st.jumpHeight);
  const biteLunge = st.biting ? 1.1 : 1.0;

  // Ground shadow stays anchored on the road
  const shadowScale = Math.max(0.45, 1 - lift / 90);
  ctx.globalAlpha = 0.28 * shadowScale;
  const sw = Math.round(34 * shadowScale);
  px(ctx, cx - sw / 2, gy - 2, sw, 6, '#0d1020');
  px(ctx, cx - sw / 2 + 4, gy - 4, sw - 8, 2, '#0d1020');
  ctx.globalAlpha = 1;

  // Breed palette & silhouette
  const breed = getBreedDef(st.breedId || 'husky');
  const outfit: OutfitId = st.outfitId || 'red_scarf';
  const furDark = breed.furDark;
  const furSlate = breed.furSlate;
  const furLight = breed.furLight;
  const furShade = breed.furShade;
  const pawPad = breed.pawPad;
  const earInner = breed.earInner;
  const isShort = Boolean(breed.isShort);
  const isFluffy = Boolean(breed.isFluffy);

  const scarfMain = st.turbo
    ? '#ffbe3d'
    : outfit === 'ocean_scarf'
      ? '#3b9be0'
      : '#e04f4f';
  const scarfLight = st.turbo
    ? '#ffe894'
    : outfit === 'ocean_scarf'
      ? '#7fc7fa'
      : '#f77970';
  const scarfDark = st.turbo
    ? '#b87412'
    : outfit === 'ocean_scarf'
      ? '#21679e'
      : '#9c2d31';

  const frame = Math.floor(st.runPhase * 9) % 4;
  const bob = st.idle
    ? Math.sin(st.runPhase * 3.5) > 0.4 ? -1 : 0
    : lift > 1
      ? 0
      : st.ducking
        ? 0
        : frame === 1 || frame === 3 ? -3 : 0;

  const tailSwing = st.victoryWag > 0
    ? Math.round(Math.sin(st.victoryWag * 16) * 8)
    : Math.round(Math.sin(st.runPhase * 7) * 5);

  const scarfFlutter = Math.round(Math.sin(st.runPhase * 13) * 3);

  const by = gy - lift + bob;

  // Soft golden turbo aura behind Husky
  if (st.turbo) {
    ctx.globalAlpha = 0.26 + (Math.sin(st.runPhase * 12) > 0 ? 0.08 : 0);
    px(ctx, cx - 22, by - 46, 44, 48, '#ffd85e');
    px(ctx, cx - 18, by - 50, 36, 4, '#fff0a6');
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.translate(cx, by);
  ctx.rotate(st.lean * 0.14);
  if (biteLunge !== 1) {
    ctx.scale(0.95, biteLunge);
  }

  if (st.ducking && lift <= 1) {
    // Cute low belly slide from behind!
    // Splayed rear paws
    px(ctx, -20, -6, 8, 6, furLight);
    px(ctx, -19, -3, 6, 3, pawPad);
    px(ctx, 12, -6, 8, 6, furLight);
    px(ctx, 13, -3, 6, 3, pawPad);
    // Low wide fluffy body
    px(ctx, -16, -18, 32, 14, furDark);
    px(ctx, -14, -17, 28, 12, furSlate);
    px(ctx, -12, -11, 24, 6, furLight);
    // Flat curled tail waving slightly
    px(ctx, -6 + Math.round(tailSwing * 0.4), -21, 12, 8, furLight);
    px(ctx, -4 + Math.round(tailSwing * 0.4), -19, 8, 5, furShade);
    // Low head + flattened ears
    px(ctx, -12, -26, 24, 12, furDark);
    px(ctx, -10, -24, 20, 8, furSlate);
    px(ctx, -16, -24, 6, 4, furDark);
    px(ctx, 10, -24, 6, 4, furDark);
    // Red scarf fluttering low
    px(ctx, -13, -18, 26, 4, scarfMain);
    px(ctx, -5 + scarfFlutter, -15, 5, 9, scarfMain);
    px(ctx, 2 + Math.round(scarfFlutter * 0.6), -14, 4, 7, scarfLight);
    ctx.restore();
    return;
  }

  // Rear paws running gallop (alternating bounce!)
  const leftPawLift =
    st.victoryWag > 0 || st.idle
      ? 0
      : lift > 2
        ? 4
        : frame === 0 ? 5 : frame === 1 ? 2 : 0;
  const rightPawLift =
    st.victoryWag > 0 || st.idle
      ? 0
      : lift > 2
        ? 2
        : frame === 2 ? 5 : frame === 3 ? 2 : 0;

  // Left rear leg
  px(ctx, -14, -16 - leftPawLift, 9, 14, furShade);
  px(ctx, -15, -5 - leftPawLift, 10, 6, furLight);
  if (leftPawLift > 1) {
    // Show cute dark paw pad when paw kicks up!
    px(ctx, -13, -4 - leftPawLift, 6, 4, pawPad);
    px(ctx, -12, -3 - leftPawLift, 4, 2, '#6e6273');
  }

  // Right rear leg
  px(ctx, 5, -16 - rightPawLift, 9, 14, furShade);
  px(ctx, 5, -5 - rightPawLift, 10, 6, furLight);
  if (rightPawLift > 1) {
    px(ctx, 7, -4 - rightPawLift, 6, 4, pawPad);
    px(ctx, 8, -3 - rightPawLift, 4, 2, '#6e6273');
  }

  // Rounded fluffy Husky back & rump
  const bodyW = isShort ? 34 : isFluffy ? 34 : 30;
  const bodyH = isShort ? 16 : 19;
  const bodyTop = isShort ? -26 : -31;
  px(ctx, -bodyW / 2, bodyTop, bodyW, bodyH, furDark);
  px(ctx, -bodyW / 2 + 2, bodyTop + 1, bodyW - 4, bodyH - 2, furSlate);
  px(ctx, -bodyW / 2 + 3, bodyTop + bodyH - 8, bodyW - 6, 8, furLight); // white fluffy underside
  px(ctx, -9, bodyTop + 2, 18, 10, breed.furBackSheen); // subtle lighter back fur sheen

  // Cute chunky shoulders + head (behind-the-back view)
  const headYBase = isShort ? -40 : -46;
  const headY = st.biting ? headYBase - 3 : st.barking ? headYBase - 2 : headYBase;
  px(ctx, -12, headY + 3, 24, 15, furDark);
  px(ctx, -10, headY + 5, 20, 12, furSlate);
  // White cheeks peeking out on left/right sides!
  px(ctx, -13, headY + 9, 4, 7, furLight);
  px(ctx, 9, headY + 9, 4, 7, furLight);
  // Iconic soft white patch down center back of neck
  px(ctx, -3, headY + 8, 6, 10, furLight);

  // Pointed triangular ears
  px(ctx, -13, headY - 5, 7, 10, furDark);
  px(ctx, -12, headY - 7, 5, 4, furDark);
  px(ctx, -11, headY - 4, 3, 5, furSlate);
  px(ctx, 6, headY - 5, 7, 10, furDark);
  px(ctx, 7, headY - 7, 5, 4, furDark);
  px(ctx, 8, headY - 4, 3, 5, furSlate);

  // Peek of pink inner ear when turning sharply
  if (st.lean < -0.3) {
    px(ctx, -12, headY - 3, 2, 4, earInner);
  } else if (st.lean > 0.3) {
    px(ctx, 10, headY - 3, 2, 4, earInner);
  }

  // Outfits on neck/back/head!
  if (outfit === 'hero_cape') {
    // Flowing red superhero cape with gold clasp & trim
    const capeWave = Math.round(Math.sin(st.runPhase * 12) * 3);
    px(ctx, -14, headY + 15, 28, 5, '#ffd452');
    px(ctx, -13 + capeWave * 0.4, headY + 19, 26, 16, '#c9384a');
    px(ctx, -11 + capeWave * 0.6, headY + 21, 22, 12, '#e34b5c');
    px(ctx, -13 + capeWave * 0.6, headY + 33, 26, 3, '#ffd452');
  } else if (outfit === 'gold_bow') {
    // Royal golden bow tied neatly on back of neck
    px(ctx, -12, headY + 16, 24, 4, '#d19824');
    px(ctx, -9, headY + 15, 8, 7, '#ffcb47');
    px(ctx, 1, headY + 15, 8, 7, '#ffcb47');
    px(ctx, -2, headY + 16, 4, 5, '#fff0a6');
    px(ctx, -6 + scarfFlutter * 0.5, headY + 21, 4, 9, '#f2bd41');
    px(ctx, 2 + scarfFlutter * 0.5, headY + 21, 4, 9, '#f2bd41');
  } else {
    // Scarf (red or ocean blue or golden turbo)
    px(ctx, -14, headY + 15, 28, 6, scarfMain);
    px(ctx, -12, headY + 16, 24, 2, scarfLight);
    px(ctx, -14, headY + 20, 28, 2, scarfDark);
    px(ctx, -6 + scarfFlutter, headY + 20, 6, 13, scarfMain);
    px(ctx, -5 + scarfFlutter, headY + 21, 3, 10, scarfLight);
    px(ctx, 2 + Math.round(scarfFlutter * 0.7), headY + 21, 5, 10, scarfMain);
    px(ctx, 3 + Math.round(scarfFlutter * 0.7), headY + 22, 2, 7, scarfLight);
  }

  // Headwear outfits
  if (outfit === 'winter_beanie') {
    px(ctx, -11, headY - 2, 22, 8, '#46b083');
    px(ctx, -12, headY + 3, 24, 4, '#e04f4f');
    px(ctx, -9, headY - 6, 18, 5, '#59c797');
    px(ctx, -4, headY - 11, 8, 6, '#ffffff');
    px(ctx, -2, headY - 12, 4, 2, '#eef3fa');
  } else if (outfit === 'royal_crown') {
    px(ctx, -9, headY - 2, 18, 5, '#e8a829');
    px(ctx, -9, headY - 7, 4, 6, '#ffd452');
    px(ctx, -2, headY - 9, 4, 8, '#ffe680');
    px(ctx, 5, headY - 7, 4, 6, '#ffd452');
    px(ctx, -1, headY - 1, 2, 2, '#e8415a');
    px(ctx, -7, headY - 1, 2, 2, '#5ec9ff');
    px(ctx, 5, headY - 1, 2, 2, '#5ec9ff');
  } else if (outfit === 'wizard_hat') {
    px(ctx, -16, headY + 1, 32, 4, '#5a3a96');
    px(ctx, -10, headY - 6, 20, 8, '#7d52c7');
    px(ctx, -6, headY - 12, 12, 7, '#7d52c7');
    px(ctx, -2, headY - 18, 6, 7, '#996be0');
    px(ctx, -9, headY - 1, 18, 2, '#ffcb47');
    px(ctx, -2, headY - 9, 3, 3, '#ffe88a');
  }

  // Big fluffy curled tail (Corgi has a tiny cute heart nub!)
  if (isShort) {
    const nubX = Math.round(tailSwing * 0.4);
    px(ctx, nubX - 4, -18, 8, 6, furLight);
    px(ctx, nubX - 2, -20, 4, 3, '#ffffff');
  } else {
    const tx = Math.round(tailSwing * 0.65);
    const ty = -26 + Math.abs(Math.round(tailSwing * 0.25));
    px(ctx, tx - 6, ty - 6, 12, 11, furDark);
    px(ctx, tx - 7, ty - 11, 14, 10, furSlate);
    px(ctx, tx - 6, ty - 13, 12, 8, breed.tailTip);
    px(ctx, tx - 4, ty - 15, 8, 4, '#ffffff');
    px(ctx, tx - 2, ty - 8, 5, 4, furShade);
  }

  // Subtle bite motion glow at ears/head when lunging!
  if (st.biting) {
    ctx.globalAlpha = 0.75;
    px(ctx, -16, headY - 8, 3, 4, '#ffe894');
    px(ctx, 13, headY - 8, 3, 4, '#ffe894');
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

// Snappy cartoon jaw-chomp arc drawn right ahead of Husky when biting!
export function drawBiteSlash(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  hitSuccess: boolean
): void {
  const bx = Math.round(cx);
  const by = Math.round(cy);
  const p = Math.min(1, Math.max(0, progress));
  const open = Math.sin(p * Math.PI); // snaps open then shut
  const jawGap = Math.round(18 * (1 - p * 0.68));
  const alpha = 1 - p * 0.85;
  const col = hitSuccess ? '#ffe88a' : '#ffffff';

  ctx.globalAlpha = Math.max(0, alpha);
  // Top fang arc
  px(ctx, bx - 20, by - jawGap - 4, 40, 4, col);
  px(ctx, bx - 16, by - jawGap, 5, 6, col);
  px(ctx, bx - 6, by - jawGap, 5, 5, col);
  px(ctx, bx + 4, by - jawGap, 5, 5, col);
  px(ctx, bx + 13, by - jawGap, 5, 6, col);
  // Bottom fang arc
  px(ctx, bx - 18, by + jawGap, 36, 4, col);
  px(ctx, bx - 13, by + jawGap - 5, 5, 5, col);
  px(ctx, bx - 2, by + jawGap - 4, 5, 4, col);
  px(ctx, bx + 8, by + jawGap - 5, 5, 5, col);

  // Subtle star pop on successful chomp
  if (hitSuccess && open > 0.3) {
    px(ctx, bx - 24, by - 2, 6, 4, '#ff9e4f');
    px(ctx, bx + 18, by - 2, 6, 4, '#ff9e4f');
    px(ctx, bx - 2, by - jawGap - 11, 4, 6, '#ffe88a');
  }
  ctx.globalAlpha = 1;
}

// Front-facing stray orange cat on the road
export function drawCatFrontScaled(
  ctx: CanvasRenderingContext2D,
  cx: number,
  by: number,
  s: number,
  t: number,
  shocked: boolean,
  inBiteRange: boolean
): void {
  const step = Math.floor(t * 9) % 2;
  const body = '#eb8d3b';
  const stripe = '#a85a1d';
  const belly = '#fce3c2';

  // Ground shadow
  ctx.globalAlpha = 0.25;
  spx(ctx, cx, by, s, -12, -2, 24, 4, '#101524');
  ctx.globalAlpha = 1;

  // Tail sticking up behind
  spx(ctx, cx, by, s, 8, shocked ? -34 : -26, 4, 14, body);
  spx(ctx, cx, by, s, 8, shocked ? -30 : -22, 4, 2, stripe);
  // Paws
  spx(ctx, cx, by, s, -8, -6 + step, 5, 6, belly);
  spx(ctx, cx, by, s, 3, -6 - step, 5, 6, belly);
  // Chubby round body
  spx(ctx, cx, by, s, -10, -20, 20, 15, body);
  spx(ctx, cx, by, s, -6, -15, 12, 9, belly);
  spx(ctx, cx, by, s, -9, -19, 3, 4, stripe);
  spx(ctx, cx, by, s, 6, -19, 3, 4, stripe);
  // Head
  spx(ctx, cx, by, s, -11, -31, 22, 14, body);
  // Ears
  spx(ctx, cx, by, s, -11, -36, 6, 6, body);
  spx(ctx, cx, by, s, 5, -36, 6, 6, body);
  spx(ctx, cx, by, s, -9, -34, 3, 3, '#f29eb1');
  spx(ctx, cx, by, s, 6, -34, 3, 3, '#f29eb1');
  // Stripes on forehead
  spx(ctx, cx, by, s, -3, -31, 2, 4, stripe);
  spx(ctx, cx, by, s, 1, -31, 2, 4, stripe);
  // Big expressive eyes
  spx(ctx, cx, by, s, -7, -26, 5, 4, shocked ? '#ffffff' : '#40c979');
  spx(ctx, cx, by, s, 2, -26, 5, 4, shocked ? '#ffffff' : '#40c979');
  spx(ctx, cx, by, s, -5, -25, 2, shocked ? 2 : 3, '#171c26');
  spx(ctx, cx, by, s, 3, -25, 2, shocked ? 2 : 3, '#171c26');
  // Cute nose & whiskers
  spx(ctx, cx, by, s, -2, -21, 4, 2, '#f2859c');
  spx(ctx, cx, by, s, -14, -22, 4, 1, '#f7f2eb');
  spx(ctx, cx, by, s, 10, -22, 4, 1, '#f7f2eb');

  // Subtle golden bite-target marker when in range!
  if (inBiteRange && !shocked) {
    drawBiteTargetBadge(ctx, cx, by - 44 * s, s, t);
  }
}

// Front-facing crow or snowy owl flying down the lane!
export function drawBirdFrontScaled(
  ctx: CanvasRenderingContext2D,
  cx: number,
  by: number,
  s: number,
  t: number,
  isOwl: boolean,
  shocked: boolean,
  inBiteRange: boolean
): void {
  const wingUp = Math.floor(t * 11) % 2 === 0;
  const bodyCol = isOwl ? '#eef4fa' : '#2a2f42';
  const wingCol = isOwl ? '#c5d6e8' : '#3d4560';
  const bellyCol = isOwl ? '#c2d1e0' : '#434c69';

  // Wings outstretched toward sides
  if (wingUp) {
    spx(ctx, cx, by, s, -24, -26, 15, 9, wingCol);
    spx(ctx, cx, by, s, 9, -26, 15, 9, wingCol);
    spx(ctx, cx, by, s, -26, -31, 8, 6, wingCol);
    spx(ctx, cx, by, s, 18, -31, 8, 6, wingCol);
  } else {
    spx(ctx, cx, by, s, -23, -14, 14, 8, wingCol);
    spx(ctx, cx, by, s, 9, -14, 14, 8, wingCol);
  }

  // Round body
  spx(ctx, cx, by, s, -10, -26, 20, 18, bodyCol);
  spx(ctx, cx, by, s, -7, -18, 14, 8, bellyCol);
  // Head & ear tufts for owl
  spx(ctx, cx, by, s, -8, -32, 16, 10, bodyCol);
  if (isOwl) {
    spx(ctx, cx, by, s, -8, -35, 4, 4, '#9eb1c9');
    spx(ctx, cx, by, s, 4, -35, 4, 4, '#9eb1c9');
  }

  // Eyes
  const eyeColor = isOwl ? '#ffbe3d' : '#ffffff';
  spx(ctx, cx, by, s, -6, -28, 4, 4, shocked ? '#ffffff' : eyeColor);
  spx(ctx, cx, by, s, 2, -28, 4, 4, shocked ? '#ffffff' : eyeColor);
  spx(ctx, cx, by, s, -5, -27, 2, 2, '#141720');
  spx(ctx, cx, by, s, 3, -27, 2, 2, '#141720');

  // Beak
  spx(ctx, cx, by, s, -2, -23, 4, 4, '#f0a838');

  // Subtle bite target prompt
  if (inBiteRange && !shocked) {
    drawBiteTargetBadge(ctx, cx, by - 42 * s, s, t);
  }
}

export function drawHedgehogFrontScaled(
  ctx: CanvasRenderingContext2D,
  cx: number,
  by: number,
  s: number,
  t: number,
  shocked: boolean,
  inBiteRange: boolean
): void {
  const step = Math.floor(t * 10) % 2;
  ctx.globalAlpha = 0.25;
  spx(ctx, cx, by, s, -10, -2, 20, 4, '#101524');
  ctx.globalAlpha = 1;

  // Spikes
  spx(ctx, cx, by, s, -12, -16, 24, 13, '#593d2b');
  spx(ctx, cx, by, s, -10, -20, 4, 5, '#7a543b');
  spx(ctx, cx, by, s, -2, -22, 4, 6, '#7a543b');
  spx(ctx, cx, by, s, 6, -20, 4, 5, '#7a543b');
  // Cute face peeking out
  spx(ctx, cx, by, s, -7, -13, 14, 9, '#e8c9a9');
  spx(ctx, cx, by, s, -5, -10, 3, 3, shocked ? '#ffffff' : '#1f1816');
  spx(ctx, cx, by, s, 2, -10, 3, 3, shocked ? '#ffffff' : '#1f1816');
  spx(ctx, cx, by, s, -2, -6, 4, 2, '#241c17');
  // Tiny feet
  spx(ctx, cx, by, s, -6, -4 + step, 4, 4, '#594235');
  spx(ctx, cx, by, s, 2, -4 - step, 4, 4, '#594235');

  if (inBiteRange && !shocked) {
    drawBiteTargetBadge(ctx, cx, by - 32 * s, s, t);
  }
}

function drawBiteTargetBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  s: number,
  t: number
): void {
  const pulse = Math.round(Math.sin(t * 16) * 2);
  const bx = Math.round(cx);
  const by = Math.round(y + pulse);
  if (s < 0.35) return;
  px(ctx, bx - 4, by - 12, 8, 10, '#ffcb47');
  px(ctx, bx - 1, by - 10, 2, 4, '#1a1524');
  px(ctx, bx - 1, by - 5, 2, 2, '#1a1524');
}

export function drawCrateScaled(ctx: CanvasRenderingContext2D, cx: number, by: number, s: number): void {
  ctx.globalAlpha = 0.25;
  spx(ctx, cx, by, s, -16, -2, 32, 4, '#101524');
  ctx.globalAlpha = 1;
  spx(ctx, cx, by, s, -14, -26, 28, 26, '#6b4226');
  spx(ctx, cx, by, s, -12, -24, 24, 22, '#a66d3f');
  spx(ctx, cx, by, s, -12, -14, 24, 2, '#6b4226');
  spx(ctx, cx, by, s, -12, -24, 24, 2, '#d49a62');
  spx(ctx, cx, by, s, -11, -23, 2, 2, '#3d2817');
  spx(ctx, cx, by, s, 9, -23, 2, 2, '#3d2817');
}

export function drawBenchScaled(ctx: CanvasRenderingContext2D, cx: number, by: number, s: number): void {
  ctx.globalAlpha = 0.25;
  spx(ctx, cx, by, s, -22, -2, 44, 4, '#101524');
  ctx.globalAlpha = 1;
  spx(ctx, cx, by, s, -18, -11, 3, 11, '#2d323e');
  spx(ctx, cx, by, s, 15, -11, 3, 11, '#2d323e');
  spx(ctx, cx, by, s, -20, -24, 40, 6, '#b87642');
  spx(ctx, cx, by, s, -20, -24, 40, 2, '#e3a66f');
  spx(ctx, cx, by, s, -20, -17, 40, 4, '#9e6234');
  spx(ctx, cx, by, s, -22, -12, 44, 5, '#c98247');
}

export function drawConeScaled(ctx: CanvasRenderingContext2D, cx: number, by: number, s: number): void {
  ctx.globalAlpha = 0.22;
  spx(ctx, cx, by, s, -11, -2, 22, 4, '#101524');
  ctx.globalAlpha = 1;
  spx(ctx, cx, by, s, -10, -5, 20, 5, '#343a47');
  spx(ctx, cx, by, s, -8, -12, 16, 7, '#e8662e');
  spx(ctx, cx, by, s, -6, -19, 12, 7, '#f2783f');
  spx(ctx, cx, by, s, -4, -26, 8, 7, '#ff904f');
  spx(ctx, cx, by, s, -7, -10, 14, 3, '#f7f2eb');
  spx(ctx, cx, by, s, -5, -17, 10, 2, '#f7f2eb');
}

export function drawSnowmanScaled(ctx: CanvasRenderingContext2D, cx: number, by: number, s: number): void {
  ctx.globalAlpha = 0.22;
  spx(ctx, cx, by, s, -15, -2, 30, 4, '#1a273d');
  ctx.globalAlpha = 1;
  spx(ctx, cx, by, s, -12, -18, 24, 18, '#dce8f5');
  spx(ctx, cx, by, s, -10, -17, 20, 15, '#ffffff');
  spx(ctx, cx, by, s, -9, -32, 18, 15, '#dce8f5');
  spx(ctx, cx, by, s, -8, -31, 16, 13, '#ffffff');
  spx(ctx, cx, by, s, -9, -19, 18, 4, '#d94848');
  spx(ctx, cx, by, s, 6, -16, 4, 8, '#d94848');
  spx(ctx, cx, by, s, -4, -27, 2, 2, '#212636');
  spx(ctx, cx, by, s, 2, -27, 2, 2, '#212636');
  spx(ctx, cx, by, s, -2, -24, 6, 3, '#eb7b2d');
  spx(ctx, cx, by, s, -10, -34, 20, 3, '#2a2e3d');
  spx(ctx, cx, by, s, -6, -42, 12, 8, '#383d52');
  spx(ctx, cx, by, s, -6, -36, 12, 2, '#d94848');
}

export function drawPuddleScaled(ctx: CanvasRenderingContext2D, cx: number, by: number, s: number, t: number): void {
  spx(ctx, cx, by, s, -20, -4, 40, 7, '#356d9c');
  spx(ctx, cx, by, s, -16, -5, 32, 9, '#4c94c7');
  spx(ctx, cx, by, s, -12, -3, 24, 4, '#7cc6f0');
  const sh = Math.sin(t * 7) * 6;
  spx(ctx, cx, by, s, -4 + sh, -3, 8, 2, '#dbf5ff');
}

export function drawBoneScaled(ctx: CanvasRenderingContext2D, cx: number, by: number, s: number, t: number): void {
  const bob = Math.sin(t * 6) * 4;
  ctx.globalAlpha = 0.22;
  spx(ctx, cx, by, s, -8, -1, 16, 3, '#101524');
  ctx.globalAlpha = 1;
  spx(ctx, cx, by, s, -8, -16 + bob, 16, 6, '#f5d47a');
  spx(ctx, cx, by, s, -10, -18 + bob, 5, 5, '#fff6d1');
  spx(ctx, cx, by, s, -10, -13 + bob, 5, 5, '#ffe599');
  spx(ctx, cx, by, s, 5, -18 + bob, 5, 5, '#fff6d1');
  spx(ctx, cx, by, s, 5, -13 + bob, 5, 5, '#ffe599');
  spx(ctx, cx, by, s, -4, -15 + bob, 8, 2, '#ffffff');
}

export function drawFishScaled(ctx: CanvasRenderingContext2D, cx: number, by: number, s: number, t: number): void {
  const bob = Math.sin(t * 7) * 4;
  spx(ctx, cx, by, s, -10, -18 + bob, 16, 10, '#58b3e8');
  spx(ctx, cx, by, s, -8, -12 + bob, 12, 4, '#d8f1ff');
  spx(ctx, cx, by, s, 6, -19 + bob, 5, 5, '#3b82b6');
  spx(ctx, cx, by, s, 6, -12 + bob, 5, 5, '#2d6896');
  spx(ctx, cx, by, s, -7, -16 + bob, 2, 2, '#1a2433');
  spx(ctx, cx, by, s, -6, -16 + bob, 1, 1, '#ffffff');
}

export function drawHeartScaled(ctx: CanvasRenderingContext2D, cx: number, by: number, s: number, t: number): void {
  const bob = Math.sin(t * 6) * 4;
  ctx.globalAlpha = 0.25;
  spx(ctx, cx, by, s, -10, -24 + bob, 20, 18, '#ff8599');
  ctx.globalAlpha = 1;
  spx(ctx, cx, by, s, -8, -20 + bob, 6, 5, '#e8415a');
  spx(ctx, cx, by, s, 2, -20 + bob, 6, 5, '#e8415a');
  spx(ctx, cx, by, s, -9, -18 + bob, 18, 6, '#e8415a');
  spx(ctx, cx, by, s, -6, -12 + bob, 12, 4, '#d13049');
  spx(ctx, cx, by, s, -3, -8 + bob, 6, 3, '#b8253c');
  spx(ctx, cx, by, s, -6, -18 + bob, 3, 2, '#ffa6b6');
}

export function drawScarfScaled(ctx: CanvasRenderingContext2D, cx: number, by: number, s: number, t: number): void {
  const bob = Math.sin(t * 7) * 4;
  ctx.globalAlpha = 0.28;
  spx(ctx, cx, by, s, -12, -24 + bob, 24, 18, '#ffda6b');
  ctx.globalAlpha = 1;
  spx(ctx, cx, by, s, -9, -20 + bob, 18, 6, '#ffbe3d');
  spx(ctx, cx, by, s, -7, -19 + bob, 14, 2, '#fff0a6');
  spx(ctx, cx, by, s, -7, -14 + bob, 5, 8, '#e04f4f');
  spx(ctx, cx, by, s, 3, -14 + bob, 5, 9, '#e04f4f');
}

export function drawRoadsideProp(
  ctx: CanvasRenderingContext2D,
  biomeId: string,
  cx: number,
  by: number,
  s: number,
  variant: number
): void {
  if (biomeId === 'park') {
    // Cozy autumn maple & oak trees
    spx(ctx, cx, by, s, -5, -36, 10, 36, '#5c3c24');
    const c1 = variant === 0 ? '#d96e30' : variant === 1 ? '#e8a838' : '#4e8a4d';
    const c2 = variant === 0 ? '#f09446' : variant === 1 ? '#f5cc5d' : '#6cb05d';
    spx(ctx, cx, by, s, -22, -66, 44, 34, c1);
    spx(ctx, cx, by, s, -16, -78, 32, 14, c1);
    spx(ctx, cx, by, s, -16, -64, 24, 16, c2);
  } else if (biomeId === 'town') {
    if (variant % 2 === 0) {
      // Cozy dusk townhouse
      spx(ctx, cx, by, s, -24, -64, 48, 64, '#473654');
      spx(ctx, cx, by, s, -28, -74, 56, 12, '#6e3b46');
      spx(ctx, cx, by, s, -16, -50, 12, 14, '#ffda7a');
      spx(ctx, cx, by, s, 4, -50, 12, 14, '#ffda7a');
      spx(ctx, cx, by, s, -16, -28, 12, 12, '#ffda7a');
      spx(ctx, cx, by, s, 4, -28, 12, 12, '#ffda7a');
    } else {
      // Glowing street lamp
      spx(ctx, cx, by, s, -2, -68, 5, 68, '#242036');
      spx(ctx, cx, by, s, -7, -72, 15, 5, '#242036');
      ctx.globalAlpha = 0.2;
      spx(ctx, cx, by, s, -20, -78, 40, 40, '#ffe082');
      ctx.globalAlpha = 1;
      spx(ctx, cx, by, s, -5, -67, 10, 10, '#fff0b3');
    }
  } else if (biomeId === 'snow') {
    // Snowy layered pine tree
    spx(ctx, cx, by, s, -4, -18, 8, 18, '#4a3529');
    for (let t = 0; t < 3; t++) {
      const tw = 44 - t * 10;
      const ty = -20 - t * 20;
      spx(ctx, cx, by, s, -tw / 2, ty - 20, tw, 22, '#244759');
      spx(ctx, cx, by, s, -tw / 2, ty - 22, tw, 5, '#e8f4fc');
    }
  } else if (biomeId === 'suburbs') {
    // Cozy white picket fence + bright sunflowers!
    if (variant % 2 === 0) {
      spx(ctx, cx, by, s, -3, -28, 5, 28, '#4f8a42');
      spx(ctx, cx, by, s, -12, -38, 24, 18, '#ffd447');
      spx(ctx, cx, by, s, -6, -32, 12, 8, '#7a4b26');
    } else {
      spx(ctx, cx, by, s, -18, -22, 8, 22, '#f7f1e3');
      spx(ctx, cx, by, s, -4, -22, 8, 22, '#f7f1e3');
      spx(ctx, cx, by, s, 10, -22, 8, 22, '#f7f1e3');
      spx(ctx, cx, by, s, -22, -14, 44, 4, '#e0d6c2');
    }
  } else if (biomeId === 'city') {
    // Tall glowing city skyscrapers & neon accent strips
    if (variant % 2 === 0) {
      spx(ctx, cx, by, s, -24, -102, 48, 102, '#2d2b4f');
      spx(ctx, cx, by, s, -24, -102, 48, 4, '#ff7aa2');
      for (let wy = -90; wy < -14; wy += 16) {
        spx(ctx, cx, by, s, -16, wy, 10, 9, '#ffe285');
        spx(ctx, cx, by, s, 6, wy, 10, 9, wy % 32 === 0 ? '#7ae4ff' : '#ffe285');
      }
    } else {
      spx(ctx, cx, by, s, -2, -72, 5, 72, '#1f1d36');
      ctx.globalAlpha = 0.24;
      spx(ctx, cx, by, s, -20, -80, 40, 40, '#ffd86b');
      ctx.globalAlpha = 1;
      spx(ctx, cx, by, s, -6, -70, 12, 10, '#fff2ba');
    }
  } else if (biomeId === 'desert') {
    // Classic desert saguaro cactus & warm sandstone rocks
    if (variant % 2 === 0) {
      spx(ctx, cx, by, s, -6, -54, 12, 54, '#4a8c50');
      spx(ctx, cx, by, s, -18, -36, 12, 8, '#4a8c50');
      spx(ctx, cx, by, s, -18, -48, 8, 14, '#4a8c50');
      spx(ctx, cx, by, s, 6, -30, 12, 8, '#4a8c50');
      spx(ctx, cx, by, s, 10, -44, 8, 16, '#4a8c50');
      spx(ctx, cx, by, s, -4, -54, 4, 52, '#62ab67');
    } else {
      spx(ctx, cx, by, s, -20, -22, 40, 22, '#c47943');
      spx(ctx, cx, by, s, -14, -30, 28, 10, '#d98f55');
    }
  } else if (biomeId === 'arctic') {
    // Crystalline ice spire & thick snow pine
    if (variant % 2 === 0) {
      spx(ctx, cx, by, s, -12, -46, 24, 46, '#69c2de');
      spx(ctx, cx, by, s, -6, -68, 12, 24, '#8ce0f5');
      spx(ctx, cx, by, s, -2, -76, 5, 10, '#e6faff');
    } else {
      spx(ctx, cx, by, s, -4, -18, 8, 18, '#42362d');
      for (let t = 0; t < 3; t++) {
        const tw = 46 - t * 10;
        const ty = -20 - t * 20;
        spx(ctx, cx, by, s, -tw / 2, ty - 20, tw, 22, '#214d63');
        spx(ctx, cx, by, s, -tw / 2, ty - 23, tw, 6, '#f0f9ff');
      }
    }
  } else {
    // Warm paper lantern posts along the home lane
    if (variant % 2 === 0) {
      spx(ctx, cx, by, s, -3, -52, 6, 52, '#4d3a2f');
      spx(ctx, cx, by, s, -10, -54, 20, 4, '#4d3a2f');
      ctx.globalAlpha = 0.24;
      spx(ctx, cx, by, s, -18, -56, 36, 36, '#ffda7a');
      ctx.globalAlpha = 1;
      spx(ctx, cx, by, s, -6, -48, 12, 14, '#ffcf5c');
      spx(ctx, cx, by, s, -3, -45, 6, 8, '#fff5bf');
    } else {
      // Garden evergreen hedge
      spx(ctx, cx, by, s, -18, -24, 36, 24, '#2b4d3e');
      spx(ctx, cx, by, s, -14, -30, 28, 8, '#3b6b54');
    }
  }
}

// Cozy front-facing cottage waiting right at the end of the road!
export function drawCozyHomeFrontScaled(
  ctx: CanvasRenderingContext2D,
  cx: number,
  by: number,
  s: number,
  t: number
): void {
  // White picket fence stretching out on both sides
  for (let fx = -96; fx <= 96; fx += 12) {
    if (fx > -24 && fx < 24) continue; // open welcoming gate!
    spx(ctx, cx, by, s, fx, -22, 6, 22, '#ede5d5');
    spx(ctx, cx, by, s, fx + 1, -25, 4, 3, '#fff9ed');
  }
  spx(ctx, cx, by, s, -96, -15, 72, 3, '#d6ccb8');
  spx(ctx, cx, by, s, 24, -15, 72, 3, '#d6ccb8');

  // Warm porch glow behind house
  ctx.globalAlpha = 0.22 + Math.sin(t * 3) * 0.05;
  spx(ctx, cx, by, s, -66, -86, 132, 86, '#ffde8a');
  ctx.globalAlpha = 1;

  // Chimney & puffing smoke
  spx(ctx, cx, by, s, 26, -118, 16, 28, '#7d4a3a');
  spx(ctx, cx, by, s, 24, -122, 20, 5, '#5c3427');
  for (let i = 0; i < 4; i++) {
    const p = (t * 0.55 + i * 0.25) % 1;
    ctx.globalAlpha = (1 - p) * 0.65;
    spx(ctx, cx, by, s, 28 + Math.sin(p * 6 + i) * 7, -126 - p * 42, 8 + p * 8, 8 + p * 8, '#eef3fa');
  }
  ctx.globalAlpha = 1;

  // Main cozy yellow cottage
  spx(ctx, cx, by, s, -54, -72, 108, 72, '#e8c47d');
  spx(ctx, cx, by, s, -54, -72, 108, 5, '#c7a05a');
  // Red shingled roof
  for (let r = 0; r < 30; r += 3) {
    const rw = 128 - r * 3.1;
    spx(ctx, cx, by, s, -rw / 2, -74 - r, rw, 4, r % 6 === 0 ? '#a8423b' : '#bf5047');
  }
  // Glowing front door
  spx(ctx, cx, by, s, -14, -40, 28, 40, '#6b4228');
  spx(ctx, cx, by, s, -11, -37, 22, 35, '#8f5936');
  spx(ctx, cx, by, s, -7, -33, 14, 12, '#ffe48f');
  spx(ctx, cx, by, s, 6, -19, 3, 3, '#ffd452');
  // Glowing side windows
  spx(ctx, cx, by, s, -44, -48, 22, 20, '#6e472c');
  spx(ctx, cx, by, s, -41, -45, 16, 14, '#ffe182');
  spx(ctx, cx, by, s, 22, -48, 22, 20, '#6e472c');
  spx(ctx, cx, by, s, 25, -45, 16, 14, '#ffe182');

  // Heart plaque above door
  spx(ctx, cx, by, s, -9, -58, 18, 12, '#f5e8cf');
  spx(ctx, cx, by, s, -4, -55, 8, 5, '#e04f4f');
  spx(ctx, cx, by, s, -2, -50, 4, 2, '#e04f4f');

  // Happy owner waving right beside the open gate!
  const wave = Math.sin(t * 10) * 4;
  spx(ctx, cx, by, s, 20, -10, 4, 10, '#36496b');
  spx(ctx, cx, by, s, 26, -10, 4, 10, '#36496b');
  spx(ctx, cx, by, s, 18, -26, 14, 17, '#d96c4a');
  spx(ctx, cx, by, s, 32, -32 + wave, 5, 10, '#d96c4a');
  spx(ctx, cx, by, s, 32, -36 + wave, 5, 4, '#f2cfb6');
  spx(ctx, cx, by, s, 19, -38, 12, 12, '#f2cfb6');
  spx(ctx, cx, by, s, 18, -42, 14, 6, '#4f362b');
  spx(ctx, cx, by, s, 22, -34, 2, 2, '#232028');
  spx(ctx, cx, by, s, 27, -34, 2, 2, '#232028');
  spx(ctx, cx, by, s, 23, -30, 4, 2, '#b85042');
}

export function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string,
  shade: string
): void {
  const bx = Math.round(x);
  const by = Math.round(y);
  const s = scale;
  px(ctx, bx, by + 4 * s, 26 * s, 6 * s, shade);
  px(ctx, bx + 2 * s, by + 2 * s, 22 * s, 6 * s, color);
  px(ctx, bx + 6 * s, by, 10 * s, 4 * s, color);
  px(ctx, bx + 14 * s, by + 1 * s, 7 * s, 4 * s, color);
}

export function drawPixelHeartSmall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string
): void {
  const bx = Math.round(x);
  const by = Math.round(y);
  px(ctx, bx, by, 2, 2, color);
  px(ctx, bx + 3, by, 2, 2, color);
  px(ctx, bx, by + 1, 5, 2, color);
  px(ctx, bx + 1, by + 3, 3, 1, color);
  px(ctx, bx + 2, by + 4, 1, 1, color);
}

// ==================== MULTI-PERSPECTIVE DOG & WORLD SPRITES ====================

function resolveOutfitScarf(outfit: OutfitId, turbo: boolean) {
  return {
    main: turbo ? '#ffbe3d' : outfit === 'ocean_scarf' ? '#3b9be0' : '#e04f4f',
    light: turbo ? '#ffe894' : outfit === 'ocean_scarf' ? '#7fc7fa' : '#f77970',
    dark: turbo ? '#b87412' : outfit === 'ocean_scarf' ? '#21679e' : '#9c2d31',
  };
}

export interface HuskySideDrawState extends HuskyBackDrawState {
  facing: 1 | -1; // 1 = running right, -1 = running left
}

export function drawHuskySide(ctx: CanvasRenderingContext2D, st: HuskySideDrawState): void {
  const cx = Math.round(st.cx);
  const gy = Math.round(st.groundY);
  const lift = Math.round(st.jumpHeight);
  const breed = getBreedDef(st.breedId || 'husky');
  const outfit: OutfitId = st.outfitId || 'red_scarf';
  const scarf = resolveOutfitScarf(outfit, st.turbo);
  const isShort = Boolean(breed.isShort);
  const isFluffy = Boolean(breed.isFluffy);

  // Ground shadow anchored on the track
  const shadowScale = Math.max(0.42, 1 - lift / 95);
  ctx.globalAlpha = 0.28 * shadowScale;
  const sw = Math.round(42 * shadowScale);
  px(ctx, cx - sw / 2, gy - 2, sw, 5, '#0d1020');
  px(ctx, cx - sw / 2 + 5, gy - 4, sw - 10, 2, '#0d1020');
  ctx.globalAlpha = 1;

  const frame = Math.floor(st.runPhase * 9) % 4;
  const bob = st.idle || st.ducking || lift > 1 ? 0 : frame === 1 || frame === 3 ? -2 : 0;
  const by = gy - lift + bob;
  const tailWag = st.victoryWag > 0
    ? Math.round(Math.sin(st.victoryWag * 16) * 5)
    : Math.round(Math.sin(st.runPhase * 8) * 3);
  const flutter = Math.round(Math.sin(st.runPhase * 13) * 3);

  ctx.save();
  ctx.translate(cx, by);
  if (st.facing === -1) {
    ctx.scale(-1, 1);
  }
  if (lift > 2) {
    ctx.rotate(st.ducking ? 0.12 : -0.06);
  }

  // Turbo glow
  if (st.turbo) {
    ctx.globalAlpha = 0.24 + (Math.sin(st.runPhase * 12) > 0 ? 0.08 : 0);
    px(ctx, -28, -40, 56, 40, '#ffd85e');
    px(ctx, -22, -44, 44, 4, '#fff0a6');
    ctx.globalAlpha = 1;
  }

  const legH = isShort ? 7 : 12;
  if (st.ducking && lift <= 1) {
    // Low belly-slide / cute sitting tuck in 2D side profile
    // Back legs tucked flat
    px(ctx, -22, -5, 11, 5, breed.furShade);
    px(ctx, -24, -4, 6, 4, breed.furLight);
    // Front legs stretched ahead
    px(ctx, 10, -5, 12, 5, breed.furLight);
    px(ctx, 19, -3, 5, 3, breed.pawPad);
    // Low sleek body
    px(ctx, -18, -16, 34, 12, breed.furDark);
    px(ctx, -16, -15, 30, 10, breed.furSlate);
    px(ctx, -13, -9, 26, 5, breed.furLight);
    // Low curled tail
    px(ctx, -24, -18 + Math.round(tailWag * 0.4), 9, 8, breed.furSlate);
    px(ctx, -25, -20 + Math.round(tailWag * 0.4), 7, 5, breed.tailTip);
    // Head tucked forward
    px(ctx, 9, -22, 16, 12, breed.furDark);
    px(ctx, 11, -20, 13, 9, breed.furSlate);
    px(ctx, 16, -15, 10, 5, breed.furLight); // white muzzle
    px(ctx, 25, -14, 3, 3, '#1d1b24'); // black nose
    px(ctx, 18, -18, 2, 2, '#1d1b24'); // eye
    // Flattened ears
    px(ctx, 5, -23, 7, 4, breed.furDark);
    // Scarf fluttering flat behind neck
    px(ctx, 6, -14, 8, 4, scarf.main);
    px(ctx, -6 + flutter, -14, 13, 4, scarf.main);
    px(ctx, -4 + flutter, -13, 9, 2, scarf.light);
    ctx.restore();
    return;
  }

  // Animated gallop stride offsets
  const strideA = st.idle || st.victoryWag > 0 ? 0 : lift > 2 ? 5 : frame === 0 ? 5 : frame === 1 ? 1 : frame === 2 ? -5 : -1;
  const strideB = -strideA;

  // Tail (behind body)
  if (isShort) {
    px(ctx, -22, -legH - 12 + Math.round(tailWag * 0.4), 7, 6, breed.furLight);
    px(ctx, -24, -legH - 13 + Math.round(tailWag * 0.4), 4, 4, '#ffffff');
  } else {
    px(ctx, -25, -legH - 18 + tailWag, 10, 10, breed.furDark);
    px(ctx, -26, -legH - 22 + tailWag, 11, 9, breed.furSlate);
    px(ctx, -24, -legH - 25 + tailWag, 8, 7, breed.tailTip);
  }

  // Far legs (shaded)
  px(ctx, -14 + strideB, -legH - 2, 6, legH + 2, breed.furShade);
  px(ctx, -13 + strideB, -3, 6, 3, breed.furLight);
  px(ctx, 6 + strideA, -legH - 2, 6, legH + 2, breed.furShade);
  px(ctx, 8 + strideA, -3, 6, 3, breed.furLight);

  // Body
  const bodyH = isShort ? 13 : isFluffy ? 17 : 15;
  const bodyTop = -legH - bodyH + 1;
  px(ctx, -18, bodyTop, 33, bodyH, breed.furDark);
  px(ctx, -16, bodyTop + 1, 29, bodyH - 2, breed.furSlate);
  px(ctx, -13, bodyTop + 2, 22, 6, breed.furBackSheen);
  // Creamy fluffy belly & chest
  px(ctx, -12, bodyTop + bodyH - 6, 26, 6, breed.furLight);
  px(ctx, 9, bodyTop + 2, 8, bodyH - 4, breed.furLight);

  // Near legs
  px(ctx, -10 + strideA, -legH - 1, 6, legH + 1, breed.furLight);
  px(ctx, -9 + strideA, -3, 7, 3, breed.pawPad);
  px(ctx, 9 + strideB, -legH - 1, 6, legH + 1, breed.furLight);
  px(ctx, 11 + strideB, -3, 7, 3, breed.pawPad);

  // Neck outfit (cape / bow / scarf)
  if (outfit === 'hero_cape') {
    px(ctx, -14 + flutter, bodyTop - 1, 24, 5, '#ffd452');
    px(ctx, -20 + flutter, bodyTop + 3, 28, 10, '#c9384a');
    px(ctx, -18 + flutter, bodyTop + 5, 24, 6, '#e34b5c');
    px(ctx, -20 + flutter, bodyTop + 11, 26, 2, '#ffd452');
  } else if (outfit === 'gold_bow') {
    px(ctx, 5, bodyTop - 1, 12, 4, '#d19824');
    px(ctx, -3 + flutter * 0.5, bodyTop, 9, 6, '#ffcb47');
    px(ctx, -1 + flutter * 0.5, bodyTop + 1, 5, 4, '#fff0a6');
  } else {
    px(ctx, 4, bodyTop - 2, 13, 5, scarf.main);
    px(ctx, 6, bodyTop - 1, 9, 2, scarf.light);
    px(ctx, -10 + flutter, bodyTop, 16, 4, scarf.main);
    px(ctx, -8 + flutter, bodyTop + 1, 12, 2, scarf.light);
  }

  // Head
  const headX = st.biting ? 11 : 8;
  const headY = bodyTop - 13 + (st.barking ? -2 : 0);
  px(ctx, headX, headY, 17, 15, breed.furDark);
  px(ctx, headX + 2, headY + 2, 14, 12, breed.furSlate);
  // White mask cheek
  px(ctx, headX + 5, headY + 6, 12, 8, breed.furLight);
  // Snout / muzzle
  px(ctx, headX + 14, headY + 6, 10, 6, breed.furLight);
  px(ctx, headX + 14, headY + 5, 7, 2, breed.furShade);
  px(ctx, headX + 22, headY + 6, 3, 3, '#1d1b24'); // nose

  // Open mouth when biting or barking!
  if (st.biting || st.barking) {
    px(ctx, headX + 15, headY + 11, 9, 4, '#5a1e2e');
    px(ctx, headX + 17, headY + 11, 2, 2, '#ffffff'); // upper fang
    px(ctx, headX + 20, headY + 11, 2, 2, '#ffffff');
    px(ctx, headX + 16, headY + 13, 5, 2, '#f07189'); // tongue
  }

  // Expressive eye
  px(ctx, headX + 10, headY + 5, 3, 3, '#1d1b24');
  px(ctx, headX + 11, headY + 5, 1, 1, '#ffffff');

  // Pointed ears
  px(ctx, headX + 2, headY - 6, 6, 7, breed.furDark);
  px(ctx, headX + 3, headY - 8, 4, 3, breed.furDark);
  px(ctx, headX + 4, headY - 5, 2, 4, breed.earInner);
  px(ctx, headX + 8, headY - 5, 5, 6, breed.furDark);

  // Headwear outfits
  if (outfit === 'winter_beanie') {
    px(ctx, headX + 1, headY - 4, 15, 6, '#46b083');
    px(ctx, headX, headY + 1, 17, 3, '#e04f4f');
    px(ctx, headX + 5, headY - 9, 6, 5, '#ffffff');
  } else if (outfit === 'royal_crown') {
    px(ctx, headX + 3, headY - 3, 12, 4, '#e8a829');
    px(ctx, headX + 3, headY - 7, 3, 5, '#ffd452');
    px(ctx, headX + 8, headY - 9, 3, 7, '#ffe680');
    px(ctx, headX + 12, headY - 7, 3, 5, '#ffd452');
    px(ctx, headX + 8, headY - 2, 2, 2, '#e8415a');
  } else if (outfit === 'wizard_hat') {
    px(ctx, headX - 2, headY - 1, 22, 3, '#5a3a96');
    px(ctx, headX + 2, headY - 7, 13, 7, '#7d52c7');
    px(ctx, headX + 5, headY - 13, 8, 7, '#7d52c7');
    px(ctx, headX + 7, headY - 17, 4, 5, '#996be0');
    px(ctx, headX + 3, headY - 2, 11, 2, '#ffcb47');
  }

  ctx.restore();
}

export function drawHuskyTopDown(ctx: CanvasRenderingContext2D, st: HuskyBackDrawState): void {
  const cx = Math.round(st.cx);
  const gy = Math.round(st.groundY);
  const lift = Math.round(st.jumpHeight);
  const breed = getBreedDef(st.breedId || 'husky');
  const outfit: OutfitId = st.outfitId || 'red_scarf';
  const scarf = resolveOutfitScarf(outfit, st.turbo);
  const isShort = Boolean(breed.isShort);
  const isFluffy = Boolean(breed.isFluffy);

  // Shadow stays on road beneath the dog and shifts slightly down when jumping!
  const shadowScale = Math.max(0.45, 1 - lift / 95);
  ctx.globalAlpha = 0.3 * shadowScale;
  const sw = Math.round(28 * shadowScale);
  const sh = Math.round(36 * shadowScale);
  px(ctx, cx - sw / 2, gy - sh / 2 + 4, sw, sh, '#0d1020');
  ctx.globalAlpha = 1;

  const scale = 1 + Math.min(0.45, lift / 120);
  const frame = Math.floor(st.runPhase * 9) % 4;
  const tailX = st.victoryWag > 0
    ? Math.round(Math.sin(st.victoryWag * 16) * 7)
    : Math.round(Math.sin(st.runPhase * 8) * 4);
  const flutter = Math.round(Math.sin(st.runPhase * 13) * 3);

  ctx.save();
  ctx.translate(cx, gy - lift * 0.42);
  ctx.scale(scale * (st.ducking && lift <= 1 ? 1.12 : 1), scale * (st.ducking && lift <= 1 ? 0.84 : 1));
  ctx.rotate(st.lean * 0.2);

  if (st.turbo) {
    ctx.globalAlpha = 0.25 + (Math.sin(st.runPhase * 12) > 0 ? 0.08 : 0);
    px(ctx, -20, -28, 40, 56, '#ffd85e');
    ctx.globalAlpha = 1;
  }

  // Alternating paws peeking from sides
  const pLeftF = st.idle ? 0 : frame === 0 || frame === 1 ? -4 : 3;
  const pRightF = -pLeftF;
  px(ctx, -15, -12 + pLeftF, 6, 8, breed.furLight);
  px(ctx, 9, -12 + pRightF, 6, 8, breed.furLight);
  px(ctx, -14, 6 + pRightF, 6, 8, breed.furLight);
  px(ctx, 8, 6 + pLeftF, 6, 8, breed.furLight);

  // Tail trailing backward (bottom)
  if (isShort) {
    px(ctx, -4 + tailX * 0.4, 15, 8, 7, breed.furLight);
  } else {
    px(ctx, -6 + tailX, 14, 12, 13, breed.furDark);
    px(ctx, -5 + tailX, 16, 10, 11, breed.furSlate);
    px(ctx, -4 + tailX, 20, 8, 7, breed.tailTip);
  }

  // Back/torso
  const bw = isFluffy ? 26 : 22;
  const bh = isShort ? 26 : 28;
  px(ctx, -bw / 2, -bh / 2 + 2, bw, bh, breed.furDark);
  px(ctx, -bw / 2 + 2, -bh / 2 + 4, bw - 4, bh - 4, breed.furSlate);
  px(ctx, -6, -bh / 2 + 6, 12, bh - 10, breed.furBackSheen);

  // Outfit on back (hero cape, gold bow, or scarf tails streaming back)
  if (outfit === 'hero_cape') {
    px(ctx, -11, -7, 22, 4, '#ffd452');
    px(ctx, -12 + flutter * 0.4, -3, 24, 22, '#c9384a');
    px(ctx, -10 + flutter * 0.4, -1, 20, 18, '#e34b5c');
    px(ctx, -11 + flutter * 0.4, 16, 22, 3, '#ffd452');
  } else if (outfit === 'gold_bow') {
    px(ctx, -11, -10, 22, 4, '#d19824');
    px(ctx, -8, -11, 7, 7, '#ffcb47');
    px(ctx, 1, -11, 7, 7, '#ffcb47');
    px(ctx, -2, -10, 4, 5, '#fff0a6');
  } else {
    px(ctx, -12, -11, 24, 5, scarf.main);
    px(ctx, -10, -10, 20, 2, scarf.light);
    px(ctx, -5 + flutter, -6, 5, 16, scarf.main);
    px(ctx, 1 + Math.round(flutter * 0.7), -6, 4, 13, scarf.light);
  }

  // Head pointing UP toward the road ahead
  const headY = st.biting ? -28 : -24;
  // Muzzle & nose poking out front!
  px(ctx, -6, headY - 7, 12, 9, breed.furLight);
  px(ctx, -3, headY - 8, 6, 3, '#1d1b24');
  // Head oval
  px(ctx, -10, headY - 1, 20, 15, breed.furDark);
  px(ctx, -8, headY + 1, 16, 11, breed.furSlate);
  px(ctx, -2, headY + 1, 4, 10, breed.furLight);
  // Ears sticking left/right
  px(ctx, -13, headY + 3, 6, 7, breed.furDark);
  px(ctx, 7, headY + 3, 6, 7, breed.furDark);
  px(ctx, -11, headY + 4, 2, 4, breed.earInner);
  px(ctx, 9, headY + 4, 2, 4, breed.earInner);

  // Headwear from top view
  if (outfit === 'winter_beanie') {
    px(ctx, -9, headY + 1, 18, 12, '#46b083');
    px(ctx, -10, headY + 1, 20, 3, '#e04f4f');
    px(ctx, -3, headY + 5, 6, 6, '#ffffff');
  } else if (outfit === 'royal_crown') {
    px(ctx, -7, headY + 2, 14, 10, '#e8a829');
    px(ctx, -5, headY + 4, 10, 6, '#ffd452');
    px(ctx, -1, headY + 6, 2, 2, '#e8415a');
  } else if (outfit === 'wizard_hat') {
    px(ctx, -14, headY - 1, 28, 16, '#5a3a96');
    px(ctx, -9, headY + 2, 18, 10, '#7d52c7');
    px(ctx, -4, headY + 5, 8, 5, '#996be0');
    px(ctx, -1, headY + 6, 2, 2, '#ffe88a');
  }

  ctx.restore();
}

export interface HuskyFirstPersonState {
  runPhase: number;
  lean: number;
  ducking: boolean;
  biting: boolean;
  barking: boolean;
  turbo: boolean;
  jumpHeight: number;
  breedId?: DogBreedId;
  outfitId?: OutfitId;
  homeReached: boolean;
}

// Immersive dog's-eye overlay: bobbing ears, pumping paws, snout & snappy jaws!
export function drawHuskyFirstPerson(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  st: HuskyFirstPersonState
): void {
  const breed = getBreedDef(st.breedId || 'husky');
  const outfit: OutfitId = st.outfitId || 'red_scarf';
  const scarf = resolveOutfitScarf(outfit, st.turbo);

  const bobY = st.homeReached
    ? Math.round(Math.sin(st.runPhase * 4) * 2)
    : st.ducking
      ? 14
      : st.jumpHeight > 2
        ? -Math.min(14, Math.round(st.jumpHeight * 0.25))
        : Math.round(Math.abs(Math.sin(st.runPhase * 9)) * 7);
  const swayX = Math.round(-st.lean * 18);

  // Subtle turbo speed streaks on left/right edges
  if (st.turbo) {
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 6; i++) {
      const ly = ((i * 53 + st.runPhase * 220) % h);
      px(ctx, 6 + (i % 2) * 10, ly, 4, 20, '#ffe88a');
      px(ctx, w - 10 - (i % 2) * 10, h - ly, 4, 20, '#ffe88a');
    }
    ctx.globalAlpha = 1;
  }

  // Fluffy dog ears bobbing subtly at top corners
  const earDip = st.ducking ? 24 : st.biting ? 12 : 0;
  const earY = -12 + bobY * 0.7 + earDip;
  // Left ear
  px(ctx, 32 + swayX, earY, 44, 30, breed.furDark);
  px(ctx, 38 + swayX, earY + 4, 32, 24, breed.furSlate);
  px(ctx, 44 + swayX, earY + 10, 20, 16, breed.earInner);
  // Right ear
  px(ctx, w - 76 + swayX, earY, 44, 30, breed.furDark);
  px(ctx, w - 70 + swayX, earY + 4, 32, 24, breed.furSlate);
  px(ctx, w - 64 + swayX, earY + 10, 20, 16, breed.earInner);

  // Hat brim edge peek at very top!
  if (outfit === 'winter_beanie') {
    px(ctx, 0, -4 + earDip * 0.4, w, 10, '#46b083');
    px(ctx, 0, 5 + earDip * 0.4, w, 4, '#e04f4f');
  } else if (outfit === 'royal_crown') {
    px(ctx, w / 2 - 42 + swayX, 0, 84, 6, '#e8a829');
    px(ctx, w / 2 - 12 + swayX, 0, 24, 10, '#ffd452');
    px(ctx, w / 2 - 2 + swayX, 2, 4, 4, '#e8415a');
  } else if (outfit === 'wizard_hat') {
    px(ctx, 0, -4 + earDip * 0.3, w, 12, '#5a3a96');
    px(ctx, 20, 6 + earDip * 0.3, w - 40, 3, '#ffcb47');
  }

  // Alternating front paws pumping at lower corners!
  const pawCycle = Math.sin(st.runPhase * 9);
  const leftPawY = h - 32 + bobY + Math.round(pawCycle * 10);
  const rightPawY = h - 32 + bobY - Math.round(pawCycle * 10);

  // Left paw
  px(ctx, 84 + swayX, leftPawY, 42, 46, breed.furShade);
  px(ctx, 88 + swayX, leftPawY + 3, 34, 40, breed.furLight);
  px(ctx, 94 + swayX, leftPawY + 2, 7, 10, breed.pawPad);
  px(ctx, 104 + swayX, leftPawY + 1, 7, 10, breed.pawPad);
  px(ctx, 114 + swayX, leftPawY + 2, 7, 10, breed.pawPad);

  // Right paw
  px(ctx, w - 126 + swayX, rightPawY, 42, 46, breed.furShade);
  px(ctx, w - 122 + swayX, rightPawY + 3, 34, 40, breed.furLight);
  px(ctx, w - 116 + swayX, rightPawY + 2, 7, 10, breed.pawPad);
  px(ctx, w - 106 + swayX, rightPawY + 1, 7, 10, breed.pawPad);
  px(ctx, w - 96 + swayX, rightPawY + 2, 7, 10, breed.pawPad);

  // Scarf edge fluttering slightly across bottom sides
  if (outfit === 'hero_cape') {
    px(ctx, 0, h - 18, 86, 20, '#c9384a');
    px(ctx, w - 86, h - 18, 86, 20, '#c9384a');
  } else {
    px(ctx, 0, h - 14, 72, 16, scarf.main);
    px(ctx, w - 72, h - 14, 72, 16, scarf.main);
  }

  // Cute dog muzzle & wet black nose peeking from bottom center
  const snoutLift = st.biting ? -22 : st.barking ? -10 : 0;
  const sx = Math.round(w / 2 + swayX);
  const sy = Math.round(h - 28 + bobY * 0.6 + snoutLift);
  px(ctx, sx - 54, sy + 6, 108, 42, breed.furShade);
  px(ctx, sx - 46, sy, 92, 44, breed.furLight);
  px(ctx, sx - 16, sy - 6, 32, 18, '#1d1b24');
  px(ctx, sx - 10, sy - 3, 8, 5, '#4b4759'); // wet nose shine
  px(ctx, sx - 2, sy + 12, 4, 18, '#3d333d');

  // Snappy white jaws chomping across the screen on Bite!
  if (st.biting) {
    ctx.globalAlpha = 0.92;
    // Upper teeth
    for (let i = -3; i <= 3; i++) {
      const tx = sx + i * 24 - 8;
      px(ctx, tx, 28, 16, 24, '#ffffff');
      px(ctx, tx + 2, 50, 12, 10, '#fff4cf');
    }
    // Lower teeth
    for (let i = -3; i <= 3; i++) {
      const tx = sx + i * 24 - 8;
      px(ctx, tx, h - 56, 16, 20, '#ffffff');
      px(ctx, tx + 2, h - 66, 12, 10, '#fff4cf');
    }
    ctx.globalAlpha = 1;
  }
}

// Top-down obstacle graphics so the city / bird's-eye view feels authentic!
export function drawTopDownObstacle(
  ctx: CanvasRenderingContext2D,
  kind: 'crate' | 'bench' | 'cone' | 'puddle' | 'hedgehog' | 'cat' | 'crow' | 'owl' | 'snowman',
  cx: number,
  cy: number,
  t: number,
  shocked: boolean,
  inBiteRange: boolean
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);

  if (kind === 'puddle') {
    ctx.globalAlpha = 0.85;
    px(ctx, x - 20, y - 9, 40, 18, '#4a98d4');
    px(ctx, x - 16, y - 12, 32, 24, '#5eb2ed');
    px(ctx, x - 11 + Math.round(Math.sin(t * 4) * 2), y - 6, 12, 4, '#a6ddff');
    ctx.globalAlpha = 1;
    return;
  }

  // Soft overhead shadow
  ctx.globalAlpha = 0.3;
  px(ctx, x - 16, y - 10, 32, 24, '#0d1020');
  ctx.globalAlpha = 1;

  if (kind === 'crate') {
    px(ctx, x - 15, y - 15, 30, 30, '#5e3c24');
    px(ctx, x - 13, y - 13, 26, 26, '#a66d3f');
    px(ctx, x - 13, y - 2, 26, 4, '#7d4f2d');
    px(ctx, x - 2, y - 13, 4, 26, '#7d4f2d');
    px(ctx, x - 11, y - 11, 8, 2, '#d49a63');
  } else if (kind === 'bench') {
    px(ctx, x - 24, y - 8, 48, 16, '#4a3525');
    px(ctx, x - 22, y - 6, 44, 5, '#b07b4f');
    px(ctx, x - 22, y + 1, 44, 5, '#96653d');
  } else if (kind === 'cone') {
    px(ctx, x - 10, y - 10, 20, 20, '#3a3442');
    px(ctx, x - 8, y - 8, 16, 16, '#f07135');
    px(ctx, x - 5, y - 5, 10, 10, '#fff7ed');
    px(ctx, x - 3, y - 3, 6, 6, '#f07135');
  } else if (kind === 'snowman') {
    px(ctx, x - 14, y - 14, 28, 28, '#cfe0f0');
    px(ctx, x - 12, y - 12, 24, 24, '#f7fbff');
    px(ctx, x - 7, y - 7, 14, 14, '#ffffff');
    px(ctx, x - 4, y - 4, 8, 8, '#3d3540'); // top hat
    px(ctx, x + 2, y + 6, 3, 6, '#f28b30'); // carrot nose peeking forward
  } else if (kind === 'cat') {
    const bob = Math.sin(t * 7) * 2;
    px(ctx, x - 11, y - 12 + bob, 22, 24, '#d97a29');
    px(ctx, x - 9, y - 10 + bob, 18, 20, '#f59c42');
    px(ctx, x - 3, y - 10 + bob, 6, 18, '#b85c1b');
    // Head facing down toward Husky
    px(ctx, x - 8, y + 6 + bob, 16, 10, '#f59c42');
    px(ctx, x - 10, y + 4 + bob, 4, 5, '#d97a29');
    px(ctx, x + 6, y + 4 + bob, 4, 5, '#d97a29');
    // Tail wagging upward
    px(ctx, x - 2 + Math.round(Math.sin(t * 9) * 4), y - 20 + bob, 4, 10, '#f59c42');
    if (shocked) {
      px(ctx, x - 3, y - 4, 6, 2, '#ffffff');
    }
  } else if (kind === 'crow' || kind === 'owl') {
    const flap = Math.sin(t * 14) > 0 ? 4 : -2;
    const bodyCol = kind === 'owl' ? '#eef4fa' : '#2f354a';
    const wingCol = kind === 'owl' ? '#c5d6e8' : '#4b5575';
    // Wide wingspan from above
    px(ctx, x - 22, y - 6 + flap, 16, 9, wingCol);
    px(ctx, x + 6, y - 6 + flap, 16, 9, wingCol);
    px(ctx, x - 8, y - 10, 16, 20, bodyCol);
    px(ctx, x - 2, y + 8, 4, 4, '#f2a83b'); // beak
  } else {
    // Hedgehog top-down
    px(ctx, x - 11, y - 10, 22, 20, '#594235');
    px(ctx, x - 9, y - 8, 18, 16, '#8c6954');
    px(ctx, x - 5, y + 6, 10, 6, '#e8cfa4');
    px(ctx, x - 2, y + 10, 4, 3, '#1d1b24');
  }

  // Bright pulsing ! marker when inside bite range
  if (inBiteRange && !shocked) {
    const pulse = Math.sin(t * 18) > 0;
    px(ctx, x - 5, y - 28, 10, 12, '#0d1020');
    px(ctx, x - 3, y - 26, 6, 8, pulse ? '#ffe066' : '#ff9944');
    px(ctx, x - 1, y - 25, 2, 4, '#1a1524');
    px(ctx, x - 1, y - 20, 2, 1, '#1a1524');
  }
}

export function drawTopDownSideProp(
  ctx: CanvasRenderingContext2D,
  biomeId: string,
  x: number,
  y: number,
  w: number,
  variant: number
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (biomeId === 'city' || biomeId === 'town') {
    const roofs = ['#2e3352', '#3a3454', '#2c3d59'];
    const trim = ['#f5b84c', '#7ae4ff', '#ff8f9c'];
    px(ctx, rx, ry, w, 44, roofs[variant % roofs.length]);
    px(ctx, rx + 4, ry + 4, w - 8, 36, '#1f233b');
    px(ctx, rx + 8, ry + 8, 14, 10, '#363f66');
    px(ctx, rx + w - 18, ry + 24, 10, 10, '#444e78');
    // glowing awning rim along the street edge
    px(ctx, rx < 100 ? rx + w - 3 : rx, ry + 4, 3, 36, trim[variant % trim.length]);
  } else if (biomeId === 'desert') {
    px(ctx, rx + 12, ry + 12, 16, 16, '#3f8a4b');
    px(ctx, rx + 15, ry + 15, 10, 10, '#59ab61');
    px(ctx, rx + 26, ry + 16, 8, 6, '#3f8a4b');
  } else if (biomeId === 'snow' || biomeId === 'arctic') {
    px(ctx, rx + 8, ry + 6, 30, 30, '#2a5961');
    px(ctx, rx + 12, ry + 10, 22, 22, '#e3f5fc');
    px(ctx, rx + 17, ry + 15, 12, 12, '#ffffff');
  } else {
    const greens = ['#4e8f42', '#3e7a39', '#d48d3b'];
    px(ctx, rx + 6, ry + 4, 32, 32, '#2d5930');
    px(ctx, rx + 10, ry + 8, 24, 24, greens[variant % greens.length]);
    px(ctx, rx + 14, ry + 10, 12, 12, '#7bc265');
  }
}

export function drawTopDownHome(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  y: number,
  t: number
): void {
  const cx = Math.round(centerX);
  const ry = Math.round(y);
  // Warm yard & welcome mat across the road
  px(ctx, cx - 108, ry - 48, 216, 56, '#4f8048');
  px(ctx, cx - 32, ry - 4, 64, 16, '#d9a459');
  // Big cozy cabin roof
  px(ctx, cx - 82, ry - 64, 164, 56, '#6e322a');
  px(ctx, cx - 78, ry - 60, 156, 48, '#a64b3c');
  px(ctx, cx - 78, ry - 38, 156, 6, '#7d3328');
  // Warm glowing doorway porch
  px(ctx, cx - 22, ry - 12, 44, 12, '#ffd87a');
  // Owner waving from top-down!
  const wave = Math.sin(t * 9) > 0 ? -3 : 3;
  px(ctx, cx + 28, ry - 2, 10, 10, '#f2c19e');
  px(ctx, cx + 27, ry - 4, 12, 6, '#4a3525');
  px(ctx, cx + 36, ry + wave, 6, 4, '#f2c19e');
}

