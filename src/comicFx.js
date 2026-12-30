// comicFx.js — Offscreen Halftone/Hatching Pattern Cache + Hi-Fi Rush / Spider-Verse Cel-Shaded Canvas 2D Primitives

import { clamp } from './balance.js';
import { drawAvatar, drawAvatarFighter } from './avatar.js';
import { resolveChromaAccent, resolveChromaColor } from './chroma.js';

export const COMIC_PALETTE = {
  floor: '#F2EFE9',
  grid: '#E2DDD5',
  graffitiLine: '#DDD7CC',
  ink: '#111111',
  paper: '#FFFDF9',
  playerBlue: '#1D5BFF',
  enemyPink: '#FF1E6E',
  lime: '#B8FF00',
  yellow: '#FFE600',
  cyan: '#00D4FF',
  orange: '#FF6B00',
  purple: '#9B4DFF',
  white: '#FFFFFF',
  shadow: 'rgba(17, 17, 17, 0.28)',
};

const patternCache = new WeakMap();

/**
 * Pre-renders tileable offscreen CanvasPatterns once per rendering context
 * (Zero per-frame dot/line loop overhead -> locked 60 FPS!)
 */
export function getComicPatterns(ctx) {
  let cached = patternCache.get(ctx);
  if (cached) return cached;

  const makePattern = (w, h, drawFn) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const pctx = c.getContext('2d');
    drawFn(pctx, w, h);
    return ctx.createPattern(c, 'repeat');
  };

  // 1. Red Comic Halftone Dots (for AoE / Grenade telegraph fills)
  const halftoneRed = makePattern(16, 16, (p) => {
    p.fillStyle = 'rgba(255, 30, 110, 0.42)';
    p.beginPath();
    p.arc(4, 4, 2.7, 0, Math.PI * 2);
    p.arc(12, 12, 2.7, 0, Math.PI * 2);
    p.fill();
  });

  // 2. Dense Red Halftone (for near-detonation climax)
  const halftoneRedDense = makePattern(14, 14, (p) => {
    p.fillStyle = 'rgba(255, 30, 110, 0.68)';
    p.beginPath();
    p.arc(3.5, 3.5, 3.3, 0, Math.PI * 2);
    p.arc(10.5, 10.5, 3.3, 0, Math.PI * 2);
    p.fill();
  });

  // 3. Cyan Halftone Dots (for Pulse Shield energy dome)
  const halftoneCyan = makePattern(14, 14, (p) => {
    p.fillStyle = 'rgba(0, 212, 255, 0.36)';
    p.beginPath();
    p.arc(3.5, 3.5, 2.2, 0, Math.PI * 2);
    p.arc(10.5, 10.5, 2.2, 0, Math.PI * 2);
    p.fill();
  });

  // 4. Diagonal Danger Hatching (for shrinking storm zone outside safe circle)
  const hatchDanger = makePattern(22, 22, (p, w, h) => {
    p.fillStyle = 'rgba(255, 30, 110, 0.14)';
    p.fillRect(0, 0, w, h);
    p.strokeStyle = 'rgba(255, 30, 110, 0.52)';
    p.lineWidth = 3.2;
    p.beginPath();
    p.moveTo(-4, h + 4);
    p.lineTo(w + 4, -4);
    p.moveTo(-4, 4);
    p.lineTo(4, -4);
    p.moveTo(w - 4, h + 4);
    p.lineTo(w + 4, h - 4);
    p.stroke();
  });

  // 5. Yellow/Black Street Hazard Stripes (for arena borders)
  const hazardStripe = makePattern(24, 24, (p, w, h) => {
    p.fillStyle = COMIC_PALETTE.yellow;
    p.fillRect(0, 0, w, h);
    p.fillStyle = COMIC_PALETTE.ink;
    p.beginPath();
    p.moveTo(0, 0);
    p.lineTo(12, 0);
    p.lineTo(0, 12);
    p.closePath();
    p.fill();
    p.beginPath();
    p.moveTo(w, 0);
    p.lineTo(w, 12);
    p.lineTo(12, h);
    p.lineTo(0, h);
    p.closePath();
    p.fill();
  });

  // 6. Subtle Cement Paper Dot Texture
  const paperDots = makePattern(48, 48, (p) => {
    p.fillStyle = 'rgba(17, 17, 17, 0.035)';
    p.beginPath();
    p.arc(12, 12, 1.1, 0, Math.PI * 2);
    p.arc(36, 36, 1.1, 0, Math.PI * 2);
    p.fill();
  });

  // 7. Heavy Comic Cardstock Paper Grain (128x128 tileable offscreen speckles & ink fibers, ~4% alpha)
  const paperGrain = makePattern(128, 128, (p, w, h) => {
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 240; i++) {
      const gx = rand() * w;
      const gy = rand() * h;
      const sz = rand() < 0.7 ? 1.1 : 1.8;
      p.fillStyle = rand() < 0.65 ? 'rgba(28, 22, 16, 0.042)' : 'rgba(255, 255, 255, 0.055)';
      p.fillRect(gx, gy, sz, sz);
    }
    p.strokeStyle = 'rgba(28, 22, 16, 0.035)';
    p.lineWidth = 0.8;
    for (let i = 0; i < 22; i++) {
      const fx = rand() * w;
      const fy = rand() * h;
      const ang = rand() * Math.PI * 2;
      const len = 3 + rand() * 5;
      p.beginPath();
      p.moveTo(fx, fy);
      p.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
      p.stroke();
    }
  });

  cached = { halftoneRed, halftoneRedDense, halftoneCyan, hatchDanger, hazardStripe, paperDots, paperGrain };
  patternCache.set(ctx, cached);
  return cached;
}

/**
 * Warm Cement Comic Floor with low-saturation grid, street court markings & hazard borders.
 */
export function drawComicFloor(ctx, w, h, options = {}) {
  const pats = getComicPatterns(ctx);
  const gridStep = options.gridStep || 64;

  // Base warm comic cement paper
  ctx.fillStyle = COMIC_PALETTE.floor;
  ctx.fillRect(0, 0, w, h);

  // Subtle cached paper dots + tactile cardstock grain
  ctx.fillStyle = pats.paperDots;
  ctx.fillRect(0, 0, w, h);
  if (pats.paperGrain) {
    ctx.fillStyle = pats.paperGrain;
    ctx.fillRect(0, 0, w, h);
  }

  // Clean light-grey grid (#E2DDD5)
  ctx.strokeStyle = COMIC_PALETTE.grid;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (let x = 0; x <= w; x += gridStep) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0; y <= h; y += gridStep) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // Street-court geometric floor markings (low contrast, never distracts from combat)
  ctx.save();
  ctx.strokeStyle = COMIC_PALETTE.graffitiLine;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.22, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(w / 2, 24);
  ctx.lineTo(w / 2, h - 24);
  ctx.stroke();

  // Diagonal street chevron accents in corners
  ctx.lineWidth = 5;
  const mark = 44;
  ctx.beginPath();
  ctx.moveTo(32, 32 + mark);
  ctx.lineTo(32, 32);
  ctx.lineTo(32 + mark, 32);
  ctx.moveTo(w - 32 - mark, h - 32);
  ctx.lineTo(w - 32, h - 32);
  ctx.lineTo(w - 32, h - 32 - mark);
  ctx.stroke();

  // Subtle stencil watermark on floor
  ctx.fillStyle = 'rgba(17, 17, 17, 0.045)';
  ctx.font = '900 44px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(options.floorTag || 'ARENA // 01', w / 2, h / 2 + 15);
  ctx.restore();

  // Outer Street Hazard Frame for Arena
  if (options.showHazardBorder) {
    const bw = 12;
    ctx.save();
    ctx.fillStyle = pats.hazardStripe;
    ctx.fillRect(0, 0, w, bw);
    ctx.fillRect(0, h - bw, w, bw);
    ctx.fillRect(0, 0, bw, h);
    ctx.fillRect(w - bw, 0, bw, h);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
    ctx.strokeRect(bw, bw, w - bw * 2, h - bw * 2);
    ctx.restore();
  }
}

/**
 * Blocky 3D Cel-Shaded Street Cover Obstacle with hard offset drop shadow & 3px ink border.
 */
export function drawComicObstacle(ctx, obs) {
  const { x, y, w, h } = obs;
  const depth = 9;

  ctx.save();
  // Hard unfeathered drop shadow (bottom-right offset)
  ctx.fillStyle = COMIC_PALETTE.shadow;
  ctx.fillRect(x + 9, y + 9, w, h);

  // 3D bottom extruded slab face
  ctx.fillStyle = '#C9C2B6';
  ctx.fillRect(x, y + depth, w, h - depth);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  // Raised bright top cap
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(x, y, w, h - depth);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h - depth);

  // Graphic yellow corner tape stripe
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 2);
  ctx.lineTo(x + 24, y + 2);
  ctx.lineTo(x + 2, y + 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner graphic notch line
  ctx.strokeStyle = '#DDD6CA';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 10, y + 10, w - 20, Math.max(8, h - depth - 20));
  ctx.restore();
}

/**
 * AoE / Grenade Halftone Warning Ring (Pre-rendered halftone dots, scales density as timer ticks down!)
 */
export function drawComicHalftoneTelegraph(ctx, x, y, radius, progress) {
  const pats = getComicPatterns(ctx);
  const p = clamp(progress, 0, 1);

  ctx.save();
  // Outer base tint
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 30, 110, ${0.09 + p * 0.14})`;
  ctx.fill();

  // Clipped scaling halftone pattern (denser near detonation!)
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius * (0.28 + p * 0.72), 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = p > 0.62 ? pats.halftoneRedDense : pats.halftoneRed;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();

  // Expanding inner ink ring
  ctx.beginPath();
  ctx.arc(x, y, radius * p, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.enemyPink;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Crisp dashed Black + Red outer perimeter
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([10, 7]);
  ctx.stroke();
  ctx.strokeStyle = COMIC_PALETTE.enemyPink;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/**
 * Line Telegraph for heavy beams/dashes (supports Serious Punch inward B&W pressure rings + halftone danger lane!)
 */
export function drawComicLineTelegraph(ctx, sx, sy, tx, ty, width, progress, fxStyle = '') {
  const p = clamp(progress, 0, 1);
  ctx.save();
  if (fxStyle === 'serious_punch') {
    const angle = Math.atan2(ty - sy, tx - sx);
    const len = Math.hypot(tx - sx, ty - sy);
    const pats = getComicPatterns(ctx);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(angle);
    // Locked halftone danger corridor
    ctx.fillStyle = `rgba(255, 30, 110, ${0.12 + p * 0.18})`;
    ctx.fillRect(0, -width, len, width * 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, -width, len * (0.25 + p * 0.75), width * 2);
    ctx.clip();
    ctx.fillStyle = p > 0.6 ? pats.halftoneRedDense : pats.halftoneRed;
    ctx.fillRect(0, -width, len, width * 2);
    ctx.restore();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([12, 7]);
    ctx.strokeRect(0, -width, len, width * 2);
    ctx.setLineDash([]);
    ctx.restore();

    // Inward-contracting B&W comic pressure rings around caster!
    for (let k = 0; k < 2; k++) {
      const rp = (p * 1.8 + k * 0.5) % 1;
      const rr = (1 - rp) * 64 + 16;
      ctx.beginPath();
      ctx.arc(sx, sy, rr, 0, Math.PI * 2);
      ctx.strokeStyle = k === 0 ? COMIC_PALETTE.ink : '#FFFFFF';
      ctx.lineWidth = k === 0 ? 2.4 : 1.6;
      ctx.globalAlpha = 0.35 + rp * 0.55;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.lineCap = 'round';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = width * 2 + 2.5;
  ctx.globalAlpha = 0.25 + p * 0.3;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();

  ctx.strokeStyle = COMIC_PALETTE.enemyPink;
  ctx.lineWidth = Math.max(3, width * 2 * p);
  ctx.globalAlpha = 0.35 + p * 0.45;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.restore();
}

/**
 * Multi-pointed Irregular Comic Starburst Explosion (AoE / Grenade detonation!)
 */
export function drawComicStarburst(ctx, x, y, radius, color, alpha, seed = 1) {
  const spikes = 13;
  const expand = 1.08 - alpha * 0.14;
  const rOut = radius * expand;
  const rIn = rOut * 0.62;

  ctx.save();
  ctx.globalAlpha = clamp(alpha * 1.25, 0, 1);
  ctx.translate(x, y);

  // Outer inked ring
  ctx.beginPath();
  ctx.arc(0, 0, rOut * 1.05, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Jagged starburst polygon
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i * Math.PI) / spikes + seed;
    const jitter = i % 2 === 0 ? 0.92 + ((i * 37 + Math.floor(seed * 10)) % 24) / 100 : 0.85;
    const r = (i % 2 === 0 ? rOut : rIn) * jitter;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.9;
  ctx.lineJoin = 'miter';
  ctx.stroke();

  // Inner bright yellow / white core starburst
  ctx.scale(0.58, 0.58);
  ctx.fillStyle = alpha > 0.5 ? COMIC_PALETTE.white : COMIC_PALETTE.yellow;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

/**
 * Double-Layered Sawtooth Comic Wave (Pulse Shield knockback wave!)
 */
export function drawComicShieldWave(ctx, x, y, radius, color, alpha) {
  const teeth = 24;
  const rBase = radius * (1.06 - alpha * 0.18);

  ctx.save();
  ctx.globalAlpha = clamp(alpha * 1.3, 0, 1);
  ctx.translate(x, y);

  const drawZigRing = (rad, amp, strokeCol, lw) => {
    ctx.beginPath();
    for (let i = 0; i <= teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const r = rad + (i % 2 === 0 ? amp : -amp);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = lw;
    ctx.stroke();
  };

  drawZigRing(rBase, 8, COMIC_PALETTE.ink, 3.2);
  drawZigRing(rBase, 8, color, 1.7);
  drawZigRing(rBase * 0.72, 5.5, COMIC_PALETTE.ink, 2.4);
  drawZigRing(rBase * 0.72, 5.5, COMIC_PALETTE.white, 1.3);
  ctx.restore();
}

/**
 * Scorch / Street Graffiti Splat left briefly on the floor after explosions.
 */
export function drawComicScorch(ctx, sc) {
  const alpha = clamp((sc.life / sc.maxLife) * 0.42, 0, 0.42);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(sc.x, sc.y);
  ctx.fillStyle = '#2B2926';
  ctx.beginPath();
  const lobes = 10;
  for (let i = 0; i < lobes * 2; i++) {
    const a = (i * Math.PI) / lobes + sc.seed;
    const r = sc.r * (i % 2 === 0 ? 0.82 : 0.48);
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Comic Muzzle Flash (2-3 frames spiky comic pop at weapon tip!)
 */
export function drawComicMuzzleFlash(ctx, mf, elapsed = 0) {
  ctx.save();
  ctx.translate(mf.x, mf.y);
  ctx.rotate(mf.angle);
  const s = mf.size * clamp(mf.life / mf.maxLife + 0.3, 0.4, 1.15);

  ctx.beginPath();
  ctx.moveTo(s * 1.45, 0);
  ctx.lineTo(s * 0.45, -s * 0.42);
  ctx.lineTo(s * 0.75, -s * 0.95);
  ctx.lineTo(0, -s * 0.45);
  ctx.lineTo(-s * 0.35, -s * 0.65);
  ctx.lineTo(-s * 0.15, 0);
  ctx.lineTo(-s * 0.35, s * 0.65);
  ctx.lineTo(0, s * 0.45);
  ctx.lineTo(s * 0.75, s * 0.95);
  ctx.lineTo(s * 0.45, s * 0.42);
  ctx.closePath();

  ctx.fillStyle = mf.chroma ? resolveChromaColor(mf.chroma, COMIC_PALETTE.yellow, elapsed, 0.5) : COMIC_PALETTE.yellow;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  ctx.scale(0.55, 0.55);
  ctx.fillStyle = COMIC_PALETTE.white;
  ctx.fill();
  ctx.restore();
}

/**
 * Dash Speed Lines + Custom Street Dash Trails (Skate Slide, Razor Dash, Street Drift) + Crescent Blade
 */
export function drawComicDashTrail(ctx, ef, elapsed = 0) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
  const angle = Math.atan2(ef.ey - ef.sy, ef.ex - ef.sx);
  const dist = Math.hypot(ef.ex - ef.sx, ef.ey - ef.sy);
  const mainCol = ef.chroma ? resolveChromaColor(ef.chroma, ef.color, elapsed, 0) : ef.color;
  const altCol = ef.chroma ? resolveChromaAccent(ef.chroma, COMIC_PALETTE.cyan, elapsed, 1) : COMIC_PALETTE.cyan;
  const fx = ef.fxStyle || '';

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(ef.sx, ef.sy);
  ctx.rotate(angle);

  if (fx === 'skate_slide') {
    // 殘影滑步: Sleek parallel street grind rails + curled wind wisps + twin crisp white brake dust puffs!
    for (const offY of [-10, 10]) {
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(4, offY);
      ctx.lineTo(dist - 6, offY);
      ctx.stroke();
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(10, offY + (offY < 0 ? -3 : 3));
      ctx.lineTo(dist - 10, offY + (offY < 0 ? -3 : 3));
      ctx.stroke();
    }
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const wx = dist * (0.24 + i * 0.25);
      const wy = i % 2 === 0 ? -15 : 15;
      ctx.beginPath();
      ctx.moveTo(wx - 18, wy);
      ctx.quadraticCurveTo(wx, wy + (wy < 0 ? -6 : 6), wx + 8, wy - (wy < 0 ? -4 : 4));
      ctx.stroke();
    }
    // Twin crisp white comic brake dust clouds at destination!
    const dustExp = 1.18 - alpha * 0.35;
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.6;
    for (const [dx, dy, dr] of [[dist - 4, -12, 8], [dist - 10, 12, 7.5], [dist + 4, 8, 5.5]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, dr * dustExp, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (fx === 'street_drift') {
    // 四連街頭漂移: Escalating 1..4 tier visuals (light sparks -> wide chroma jet -> stage 4 double sonic boom rings!)
    const segStep = ef.segStep || 1;
    const curveAmp = (segStep % 2 === 0 ? -1 : 1) * (10 + segStep * 3.5);
    const trailW = segStep >= 3 ? 3.2 : 2.0;

    // Curved twin black tire tracks + escalating chroma neon ribbon
    if (segStep >= 3) {
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = segStep >= 4 ? 14 : 9;
      ctx.globalAlpha = alpha * 0.36;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dist * 0.5, curveAmp, dist - 4, 0);
      ctx.stroke();
      ctx.globalAlpha = alpha;
    }

    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = trailW;
    ctx.setLineDash([11, 5]);
    for (const offY of [-9, 9]) {
      ctx.beginPath();
      ctx.moveTo(0, offY);
      ctx.quadraticCurveTo(dist * 0.5, offY + curveAmp, dist - 6, offY);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Crisp drift chevron arrows
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
      const cx = dist * (0.28 + i * 0.24);
      const cy = curveAmp * 0.5 * Math.sin(((i + 1) / 4) * Math.PI);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 8);
      ctx.lineTo(cx + 3, cy);
      ctx.lineTo(cx - 7, cy + 8);
      ctx.stroke();
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Tire smoke puffs
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.5;
    for (const [px, py, pr] of [[12, -13, 6.5], [24, 13, 7.5], [40, -10, 5.5]]) {
      ctx.beginPath();
      ctx.arc(px, py, pr * (1.15 - alpha * 0.3), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Stage 4 Grand Finale: Double-layer sonic boom rings + full chroma blast!
    if (segStep >= 4) {
      const ringProgress = 1 - alpha;
      for (const [rx, ry, col] of [
        [dist * 0.52, 24 + ringProgress * 18, mainCol],
        [dist * 0.85, 32 + ringProgress * 22, altCol],
      ]) {
        ctx.beginPath();
        ctx.ellipse(rx, 0, 10, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = COMIC_PALETTE.ink;
        ctx.lineWidth = 3.0;
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.7;
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  if (fx === 'razor_dash') {
    // 貼臉剃刀斬: Oversized jagged comic crescent alternating mirror angle (flipDir = +1 / -1) + 4-pt steel glint!
    const flip = ef.flipDir || 1;
    ctx.scale(1, flip);
    for (const [offY, col] of [[-12, COMIC_PALETTE.ink], [0, '#FFFFFF'], [12, mainCol]]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = offY === 0 ? 2.0 : 1.3;
      ctx.beginPath();
      ctx.moveTo(6, offY);
      ctx.lineTo(dist - 4, offY);
      ctx.stroke();
    }
    const arcR = Math.max(36, ef.width * 1.35);
    ctx.save();
    ctx.translate(dist * 0.7, -4);
    ctx.rotate(-0.22);
    // Jagged dramatic comic razor crescent
    ctx.beginPath();
    ctx.arc(0, 0, arcR, -1.32, 1.28);
    ctx.arc(-arcR * 0.34, 0, arcR * 0.94, 1.12, -1.12, true);
    ctx.closePath();
    ctx.fillStyle = mainCol;
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    // Blinding needle-thin white razor core
    ctx.beginPath();
    ctx.arc(2, 0, arcR * 0.9, -1.06, 1.04);
    ctx.arc(-arcR * 0.2, 0, arcR * 0.86, 0.92, -0.92, true);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    // Sharp 4-point steel glint cross-star at blade tip
    ctx.translate(arcR * 0.82, -arcR * 0.4);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -12); ctx.lineTo(2.6, -2.6); ctx.lineTo(12, 0);
    ctx.lineTo(2.6, 2.6); ctx.lineTo(0, 12); ctx.lineTo(-2.6, 2.6);
    ctx.lineTo(-12, 0); ctx.lineTo(-2.6, -2.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  // Crisp parallel comic speed lines along dash path
  const lineCount = ef.pure ? 4 : 5;
  for (let i = 0; i < lineCount; i++) {
    const offY = ((i / (lineCount - 1)) - 0.5) * (ef.pure ? 34 : ef.width * 1.35);
    const startX = (i % 2) * 18;
    ctx.strokeStyle = i % 2 === 0 ? COMIC_PALETTE.ink : altCol;
    ctx.lineWidth = i % 2 === 0 ? 1.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(startX, offY);
    ctx.lineTo(dist - 8, offY);
    ctx.stroke();
  }

  // Damaging Dash: Fine Crescent Comic Blade Arc with crisp ink border & bright white core!
  if (!ef.pure) {
    const arcR = Math.max(28, ef.width * 1.1);
    ctx.save();
    ctx.translate(dist * 0.68, 0);
    ctx.beginPath();
    ctx.arc(0, 0, arcR, -1.15, 1.15);
    ctx.arc(-arcR * 0.42, 0, arcR * 0.92, 0.95, -0.95, true);
    ctx.closePath();
    ctx.fillStyle = mainCol;
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // Inner bright white razor core
    ctx.beginPath();
    ctx.arc(2, 0, arcR * 0.85, -0.85, 0.85);
    ctx.arc(-arcR * 0.28, 0, arcR * 0.8, 0.72, -0.72, true);
    ctx.closePath();
    ctx.fillStyle = COMIC_PALETTE.white;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Chromatic Aberration Dash Ghost (supports per-segment Aurora Rainbow & Dual-Chroma hues!)
 */
export function drawComicChromaticGhost(ctx, ai, drawShapeFn, elapsed = 0) {
  const alpha = clamp((ai.life / ai.maxLife) * 0.56, 0, 0.56);
  const seg = ai.segIdx || 0;
  const c1 = ai.chroma ? resolveChromaColor(ai.chroma, COMIC_PALETTE.cyan, elapsed, seg * 1.5) : COMIC_PALETTE.cyan;
  const c2 = ai.chroma ? resolveChromaAccent(ai.chroma, COMIC_PALETTE.enemyPink, elapsed, seg * 1.5 + 1) : COMIC_PALETTE.enemyPink;
  ctx.save();
  ctx.globalAlpha = alpha;
  drawShapeFn(ctx, ai.x - 5, ai.y - 3, ai.angle, c1, { hollow: ai.pure, ghost: true });
  drawShapeFn(ctx, ai.x + 5, ai.y + 3, ai.angle, c2, { hollow: ai.pure, ghost: true });
  ctx.restore();
}

/**
 * Hard-edged Comic Shard Particle (Triangle or Diamond with black ink border — zero blurry dots!)
 */
export function drawComicShard(ctx, pt) {
  const alpha = clamp(pt.life * 2.8, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(pt.x, pt.y);
  ctx.rotate(pt.rot || 0);
  const s = pt.r * 1.45;

  ctx.beginPath();
  if (pt.shape === 'leaf') {
    // Spinning ninja wind leaf (for 替身起爆符!)
    ctx.moveTo(s * 1.35, 0);
    ctx.quadraticCurveTo(0, -s * 0.85, -s * 1.25, 0);
    ctx.quadraticCurveTo(0, s * 0.85, s * 1.35, 0);
  } else if (pt.shape === 'smoke') {
    ctx.arc(0, 0, s * 1.15, 0, Math.PI * 2);
  } else if (pt.shape === 'diamond') {
    ctx.moveTo(s, 0);
    ctx.lineTo(0, s * 0.65);
    ctx.lineTo(-s, 0);
    ctx.lineTo(0, -s * 0.65);
  } else {
    ctx.moveTo(s * 1.1, 0);
    ctx.lineTo(-s * 0.8, -s * 0.75);
    ctx.lineTo(-s * 0.6, s * 0.8);
  }
  ctx.closePath();
  ctx.fillStyle = pt.color;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

/**
 * Glowing Comic "X" Cross-Slash Impact Scar (for 貼臉剃刀斬 2-hit combo!) & Bullet-Deflect Mini Starburst!
 */
export function drawComicCrossSlash(ctx, ef, elapsed = 0) {
  const alpha = clamp(ef.life / Math.max(0.01, ef.maxLife), 0, 1);
  const col = ef.chroma ? resolveChromaColor(ef.chroma, ef.color || '#FF1E6E', elapsed, 0) : (ef.color || '#FF1E6E');
  const len = (ef.size || 32) * (1.15 - alpha * 0.2);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(ef.x, ef.y);

  for (const ang of [-0.72, 0.72]) {
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(0, -5.5 * alpha);
    ctx.lineTo(len, 0);
    ctx.lineTo(0, 5.5 * alpha);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-len * 0.75, 0);
    ctx.lineTo(len * 0.75, 0);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Mini 4-Point Comic Starburst Flash (for Melee Bullet-Chop / Deflect point!)
 */
export function drawComicDeflectStar(ctx, ef) {
  const alpha = clamp(ef.life / Math.max(0.01, ef.maxLife), 0, 1);
  const r = (ef.size || 24) * (1.15 - alpha * 0.25);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(ef.x, ef.y);
  ctx.rotate((1 - alpha) * 0.6);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.28;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = ef.color || '#FFE600';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

/**
 * Subtle Non-Obstructive 4-Corner Manga Speedlines Overlay (for Q Ult charge & Drift Stage 3-4!)
 */
export function drawCornerSpeedlines(ctx, w, h, alpha = 0.25, color = '#111111', elapsed = 0) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 0.35);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  const corners = [
    [0, 0, 1, 1],
    [w, 0, -1, 1],
    [0, h, 1, -1],
    [w, h, -1, -1],
  ];
  for (let c = 0; c < corners.length; c++) {
    const [cx, cy, dx, dy] = corners[c];
    for (let i = 0; i < 6; i++) {
      const aBase = Math.atan2(dy, dx) + ((i - 2.5) * 0.16);
      const jitter = Math.sin(elapsed * 28 + i * 3 + c) * 14;
      const r0 = 24 + jitter;
      const r1 = 105 + (i % 2) * 38 + jitter;
      ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(aBase) * r0, cy + Math.sin(aBase) * r0);
      ctx.lineTo(cx + Math.cos(aBase) * r1, cy + Math.sin(aBase) * r1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Tilted Comic Floating Damage Number & Onomatopoeia Pop (BAM!, ZAP!, K.O.!) with overshoot bounce!
 */
export function drawComicFloatText(ctx, ft) {
  const t = 1 - clamp(ft.life / ft.maxLife, 0, 1);
  // Crisp spring overshoot pop on first 18% of lifetime
  const scale = t < 0.18 ? 0.5 + (t / 0.18) * 0.85 : t < 0.34 ? 1.35 - ((t - 0.18) / 0.16) * 0.35 : 1.0;
  const alpha = t > 0.72 ? clamp((1 - t) / 0.28, 0, 1) : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(ft.x, ft.y);
  ctx.rotate(ft.tilt ?? -0.09);
  ctx.scale(scale, scale);

  if (ft.isComicPop) {
    // Mini spiky comic speech badge behind BAM! / K.O.!
    const bw = Math.max(46, ft.text.length * 12);
    const bh = 24;
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.beginPath();
    ctx.roundRect(-bw / 2 + 2.5, -bh / 2 - 4 + 2.5, bw, bh, 4);
    ctx.fill();
    ctx.fillStyle = ft.bg || COMIC_PALETTE.yellow;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2 - 4, bw, bh, 4);
    ctx.fill();
    ctx.stroke();

    ctx.font = `700 ${ft.size}px Impact, "Arial Black", "Noto Sans TC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillText(ft.text, 0, -3);
  } else {
    ctx.font = `700 ${ft.size}px Impact, "Arial Black", "Noto Sans TC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Solid hard offset shadow
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillText(ft.text, 2, 2);

    // Crisp ink outline + vibrant fill
    ctx.lineJoin = 'round';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.6;
    ctx.strokeText(ft.text, 0, 0);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, 0, 0);
  }
  ctx.restore();
}

/**
 * 2-Frame High-Contrast Black & White Impact Frame (Canvas difference blend — zero CSS filter lag!)
 */
export function drawComicImpactFrame(ctx, w, h) {
  ctx.save();
  ctx.globalCompositeOperation = 'difference';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Interactive Ghost Preview drawn on Practice Range while player drags a skill slider!
 * Immediately visualizes projectile range/spread cone, grenade throw+blast radius, dash length/segments, shield radius, or summon range.
 */
export function drawSkillGhostPreview(ctx, px, py, aimX, aimY, ev, alpha) {
  if (alpha <= 0.02) return;
  const s = ev.skill;
  const ph = ev.physics;
  const angle = Math.atan2(aimY - py, aimX - px);

  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);

  if (s.type === 'projectile') {
    const range = Math.min(460, ph.projRange * 0.72);
    const spread = s.count > 1 ? Math.min(0.65, 0.13 * (s.count - 1)) : 0;

    // Fan spread cone fill
    if (spread > 0) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, range, angle - spread / 2, angle + spread / 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(29, 91, 255, 0.14)';
      ctx.fill();
    }

    // Individual trajectory dashed rays
    for (let i = 0; i < s.count; i++) {
      const off = s.count === 1 ? 0 : -spread / 2 + (spread * i) / (s.count - 1);
      const a = angle + off;
      const ex = px + Math.cos(a) * range;
      const ey = py + Math.sin(a) * range;
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);

      // Bullet radius preview circle at tip
      ctx.beginPath();
      ctx.arc(ex, ey, ph.projRadius, 0, Math.PI * 2);
      ctx.fillStyle = s.color + '44';
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  } else if (s.type === 'aoe') {
    // Max throw range dashed circle around player
    const maxR = Math.min(380, ph.aoeRange);
    ctx.beginPath();
    ctx.arc(px, py, maxR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 7]);
    ctx.stroke();

    // Blast radius preview around aim point clamped within throw range
    const dist = clamp(Math.hypot(aimX - px, aimY - py), 40, maxR);
    const tx = px + Math.cos(angle) * dist;
    const ty = py + Math.sin(angle) * dist;

    ctx.beginPath();
    ctx.arc(tx, ty, ph.aoeRadius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 30, 110, 0.16)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.stroke();
    ctx.strokeStyle = COMIC_PALETTE.enemyPink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (s.type === 'dash') {
    const segDist = Math.min(280, ph.dashDist);
    let cx = px;
    let cy = py;
    for (let seg = 0; seg < s.dashSegments; seg++) {
      const nx = cx + Math.cos(angle) * (seg === 0 ? segDist : segDist * 0.45);
      const ny = cy + Math.sin(angle) * (seg === 0 ? segDist : segDist * 0.45);

      if (s.hasDamage && seg === 0) {
        // Slash width corridor preview
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 30, 110, 0.2)';
        ctx.lineWidth = ph.dashWidth * 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.setLineDash([9, 6]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      ctx.strokeStyle = seg === 0 ? COMIC_PALETTE.yellow : COMIC_PALETTE.cyan;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Endpoint ghost circle + segment number
      ctx.beginPath();
      ctx.arc(nx, ny, 16, 0, Math.PI * 2);
      ctx.fillStyle = seg === 0 ? 'rgba(255, 230, 0, 0.45)' : 'rgba(0, 212, 255, 0.3)';
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = COMIC_PALETTE.ink;
      ctx.font = '900 12px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`#${seg + 1}`, nx, ny);

      cx = nx;
      cy = ny;
    }
  } else if (s.type === 'shield') {
    ctx.beginPath();
    ctx.arc(px, py, ph.shieldPulseRadius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 212, 255, 0.16)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.stroke();
    ctx.strokeStyle = COMIC_PALETTE.cyan;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (s.type === 'summon') {
    ctx.beginPath();
    ctx.arc(px, py, ph.minionRange, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < ph.summonCount; i++) {
      const a = angle + (i - (ph.summonCount - 1) / 2) * 0.65;
      const mx = px + Math.cos(a) * 52;
      const my = py + Math.sin(a) * 52;
      ctx.beginPath();
      ctx.arc(mx, my, ph.minionRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(184, 255, 0, 0.45)';
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  } else if (s.type === 'melee') {
    const r = ph.meleeRadius;
    const isWhirl = s.modifier === 'whirlwind';
    const shape = s.meleeShape || 'cone';
    ctx.save();
    ctx.beginPath();
    if (isWhirl) {
      ctx.arc(px, py, r * 1.12, 0, Math.PI * 2);
    } else if (shape === 'circle') {
      const ox = px + Math.cos(angle) * (r * 0.7);
      const oy = py + Math.sin(angle) * (r * 0.7);
      ctx.arc(ox, oy, r * 0.68, 0, Math.PI * 2);
    } else if (shape === 'rect' || shape === 'square') {
      ctx.translate(px, py);
      ctx.rotate(angle);
      const len = shape === 'rect' ? r * 1.48 : r * 1.08;
      const halfW = shape === 'rect' ? r * 0.28 : r * 0.54;
      ctx.rect(-6, -halfW, len + 6, halfW * 2);
    } else {
      ctx.moveTo(px, py);
      ctx.arc(px, py, r, angle - ph.meleeArc / 2, angle + ph.meleeArc / 2);
      ctx.closePath();
    }
    ctx.fillStyle = 'rgba(255, 230, 0, 0.24)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.stroke();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    if (s.modifier === 'swordWave') {
      const wr = Math.min(440, ph.meleeWaveRange);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(angle) * wr, py + Math.sin(angle) * wr);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (s.type === 'tether') {
    const tr = Math.min(480, ph.tetherRange);
    const ex = px + Math.cos(angle) * tr;
    const ey = py + Math.sin(angle) * tr;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(ex, ey, ph.tetherHookRadius, 0, Math.PI * 2);
    ctx.fillStyle = s.color + '55';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Crisp comic inked aiming crosshair for Arena combat
 */
export function drawComicCrosshair(ctx, x, y, rejected = false) {
  ctx.save();
  ctx.translate(x, y);
  const gap = rejected ? 10 : 7;
  const len = rejected ? 8 : 7;

  // Outer black ink strokes
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3.0;
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(-gap - len, 0); ctx.lineTo(-gap, 0);
  ctx.moveTo(gap, 0); ctx.lineTo(gap + len, 0);
  ctx.moveTo(0, -gap - len); ctx.lineTo(0, -gap);
  ctx.moveTo(0, gap); ctx.lineTo(0, gap + len);
  ctx.stroke();

  // Inner bright color strokes
  ctx.strokeStyle = rejected ? COMIC_PALETTE.enemyPink : COMIC_PALETTE.yellow;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Center dot
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = rejected ? COMIC_PALETTE.enemyPink : COMIC_PALETTE.white;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

/**
 * Diegetic Crosshair Cooldown-Reject Feedback:
 * Micro-shaking inked red ring + remaining seconds (e.g. "1.2s") beside the mouse cursor!
 */
export function drawCursorCdReject(ctx, rej) {
  if (!rej || rej.timer <= 0) return;
  const elapsed = rej.maxTimer - rej.timer;
  const shakePow = elapsed < 0.25 ? (1 - elapsed / 0.25) : 0;
  const shakeX = Math.sin(elapsed * 95) * 4.5 * shakePow;
  const fade = clamp(rej.timer / 0.12, 0, 1);

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(rej.x + shakeX, rej.y);

  // Red inked ring around cursor
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.strokeStyle = COMIC_PALETTE.enemyPink;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Compact comic pill tag beside cursor
  const label = `${Math.max(0.1, rej.remain).toFixed(1)}s`;
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillRect(21, -11, 44, 22);
  ctx.fillStyle = COMIC_PALETTE.enemyPink;
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.fillRect(19, -13, 44, 22);
  ctx.strokeRect(19, -13, 44, 22);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 12.5px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 41, -2);
  ctx.restore();
}

/**
 * Freeze-frame grayscale + halftone comic backdrop for post-match Result Overlay
 */
export function drawFreezeComicBackdrop(ctx, w, h) {
  const pats = getComicPatterns(ctx);
  ctx.save();
  ctx.fillStyle = 'rgba(242, 239, 233, 0.56)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = pats.paperDots;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Interactive Map Prop: Explosive Graffiti Oil Barrel
 */
export function drawComicBarrel(ctx, b) {
  if (!b.alive) return;
  const r = b.radius || 20;
  ctx.save();
  ctx.translate(b.x, b.y);

  // Hard offset drop shadow
  ctx.fillStyle = 'rgba(17, 17, 17, 0.34)';
  ctx.beginPath();
  ctx.arc(5, 6, r, 0, Math.PI * 2);
  ctx.fill();

  // Barrel body
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = b.flash > 0 ? '#FFFFFF' : '#FF3B30';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner yellow hazard band
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();

  // Bold "!" hazard icon
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.font = '900 14px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 1);
  ctx.restore();
}

/**
 * Interactive Map Prop: Street Jump / Boost Pad (directional chevron arrows)
 */
export function drawComicBoostPad(ctx, pad, elapsed = 0) {
  const r = pad.radius || 28;
  const ready = (pad.cooldown || 0) <= 0;
  ctx.save();
  ctx.translate(pad.x, pad.y);
  ctx.rotate(pad.angle || 0);

  // Base pad plate
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillRect(-r + 3, -r * 0.72 + 3, r * 2, r * 1.44);
  ctx.fillStyle = ready ? COMIC_PALETTE.lime : '#C9C2B6';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.fillRect(-r, -r * 0.72, r * 2, r * 1.44);
  ctx.strokeRect(-r, -r * 0.72, r * 2, r * 1.44);

  // Animated comic chevrons pointing forward (+X)
  const shift = ready ? ((elapsed * 26) % 12) - 6 : 0;
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = -1; i <= 1; i++) {
    const cx = i * 12 + shift * 0.6;
    ctx.beginPath();
    ctx.moveTo(cx - 5, -9);
    ctx.lineTo(cx + 4, 0);
    ctx.lineTo(cx - 5, 9);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Interactive Map Prop: Airdrop Supply Crate (+HP + 45% CD Reset)
 */
export function drawComicAirdrop(ctx, drop, elapsed = 0) {
  if (!drop) return;
  ctx.save();
  if (!drop.landed) {
    const progress = clamp(1 - drop.timer / drop.duration, 0, 1);
    drawComicHalftoneTelegraph(ctx, drop.x, drop.y, 44, progress, COMIC_PALETTE.lime);
    // Falling crate above target
    const liftY = (1 - progress) * 180;
    ctx.translate(drop.x, drop.y - liftY);
    ctx.fillStyle = COMIC_PALETTE.yellow;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.fillRect(-16, -16, 32, 32);
    ctx.strokeRect(-16, -16, 32, 32);
    ctx.restore();
    return;
  }

  const pulse = 1 + Math.sin(elapsed * 7) * 0.06;
  ctx.translate(drop.x, drop.y);
  ctx.scale(pulse, pulse);

  // Hard shadow
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillRect(-17, -15, 40, 40);

  // Crate box
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.fillRect(-20, -20, 40, 40);
  ctx.strokeRect(-20, -20, 40, 40);

  // Cross straps
  ctx.fillStyle = COMIC_PALETTE.lime;
  ctx.fillRect(-20, -6, 40, 12);
  ctx.strokeRect(-20, -6, 40, 12);

  // Bold vector lightning bolt symbol (zero system emoji!)
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(2, -10);
  ctx.lineTo(-7, 1);
  ctx.lineTo(-1, 1);
  ctx.lineTo(-3, 10);
  ctx.lineTo(7, -1);
  ctx.lineTo(1, -1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Residual Graffiti Burn / Slow Hazard Zone (from AoE burnZone modifier)
 */
export function drawComicHazardZone(ctx, hz) {
  const pats = getComicPatterns(ctx);
  const alpha = clamp(hz.life / Math.min(0.6, hz.maxLife), 0, 1) * 0.82;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 107, 0, 0.24)';
  ctx.fill();
  ctx.fillStyle = pats.hazardHatch;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/**
 * Spinning Comic Plasma Combo Mark above a marked target (detonatable for COMBO!!)
 */
export function drawComicPlasmaMark(ctx, x, y, elapsed = 0) {
  ctx.save();
  ctx.translate(x, y - 42);
  ctx.rotate(elapsed * 4.5);
  const s = 9;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s, 0);
  ctx.lineTo(0, s);
  ctx.lineTo(-s, 0);
  ctx.closePath();
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fillStyle = COMIC_PALETTE.enemyPink;
  ctx.fill();
  ctx.restore();
}

/**
 * Finish Cam Manga Concentration Speed Lines + Dramatic KO Word Overlay
 */
export function drawFinishCamOverlay(ctx, w, h, progress = 0.5, koWord = 'K.O.!') {
  const cx = w / 2;
  const cy = h / 2;
  const outerR = Math.hypot(cx, cy) + 40;
  const innerR = Math.min(w, h) * 0.34;

  ctx.save();
  // Manga radial speed lines around perimeter
  const rays = 48;
  ctx.fillStyle = COMIC_PALETTE.ink;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + progress * 0.12;
    const spread = i % 3 === 0 ? 0.022 : 0.011;
    const r0 = innerR + (i % 4) * 26;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a - spread) * outerR, cy + Math.sin(a - spread) * outerR);
    ctx.lineTo(cx + Math.cos(a + spread) * outerR, cy + Math.sin(a + spread) * outerR);
    ctx.closePath();
    ctx.fill();
  }

  // Dramatic tilted comic KO banner
  const pop = 1 + Math.sin(clamp(progress, 0, 1) * Math.PI) * 0.14;
  ctx.translate(cx, h * 0.24);
  ctx.rotate(-0.06);
  ctx.scale(pop, pop);
  ctx.font = '900 58px Impact, "Arial Black", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillText(koWord, 6, 6);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.strokeText(koWord, 0, 0);
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.fillText(koWord, 0, 0);
  ctx.restore();
}

/**
 * Anime Signature VFX 1: Kamehameha-style Giant Inked Comic Laser Beam (with rippling shockwave rings!)
 */
export function drawComicBeam(ctx, ef) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
  const progress = 1 - alpha;
  const w = ef.width * (0.68 + 0.52 * alpha);
  const angle = Math.atan2(ef.ey - ef.sy, ef.ex - ef.sx);
  const len = Math.hypot(ef.ex - ef.sx, ef.ey - ef.sy);
  const isKame = ef.fxStyle === 'kame_beam';

  ctx.save();
  ctx.globalAlpha = clamp(alpha * 1.35, 0, 1);
  ctx.translate(ef.sx, ef.sy);
  ctx.rotate(angle);

  // Outer ink outline
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillRect(0, -w * 0.64, len, w * 1.28);
  // Saturated color body
  ctx.fillStyle = isKame ? '#00D4FF' : ef.color;
  ctx.fillRect(0, -w * 0.48, len, w * 0.96);
  // Secondary inner electric band
  if (isKame) {
    ctx.fillStyle = '#80F0FF';
    ctx.fillRect(0, -w * 0.34, len, w * 0.68);
  }
  // Blazing bright white core
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, -w * 0.2, len, w * 0.4);

  // Rippling Kamehameha shockwave rings along beam shaft (5 rapid rings + pulsing beam width)!
  const ringCount = isKame ? 5 : 2;
  for (let i = 0; i < ringCount; i++) {
    const t = ((i / ringCount) + progress * 2.2) % 1;
    const rx = 28 + t * Math.max(40, len - 40);
    ctx.beginPath();
    ctx.ellipse(rx, 0, w * 0.24, w * 0.92, 0, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Blazing rounded beam head at tip
  ctx.beginPath();
  ctx.arc(len, 0, w * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Origin twin-hand blast sphere + aura ring
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.96, 0, Math.PI * 2);
  ctx.fillStyle = isKame ? '#00D4FF' : ef.color;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.56, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
}

/**
 * Anime Signature VFX 2: Gravity Black-Hole Vortex Zone (pulling enemies inward!)
 */
export function drawComicVortexZone(ctx, vz, elapsed = 0) {
  const alpha = clamp(vz.life / Math.min(0.45, vz.maxLife), 0, 1) * 0.9;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(vz.x, vz.y);

  // Outer dashed gravity pull ring
  ctx.beginPath();
  ctx.arc(0, 0, vz.radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(155, 77, 255, 0.22)';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.0;
  ctx.setLineDash([10, 7]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inward-pulling gravity chevrons
  ctx.save();
  ctx.rotate(-elapsed * 5.2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.8;
  for (let arm = 0; arm < 4; arm++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.arc(vz.radius * 0.28, 0, vz.radius * 0.35, 0, Math.PI * 1.1);
    ctx.stroke();
    // Orbiting space debris shard
    const dr = vz.radius * (0.45 + 0.35 * ((elapsed * 1.2 + arm * 0.25) % 1));
    ctx.fillStyle = arm % 2 === 0 ? '#9B4DFF' : '#FFFFFF';
    ctx.fillRect(dr - 4, -4, 8, 8);
    ctx.strokeRect(dr - 4, -4, 8, 8);
  }
  ctx.restore();

  // Dark singularity core with violet ring
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fill();
  ctx.strokeStyle = '#9B4DFF';
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-5, -5, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
}

/**
 * Anime Signature VFX 3: Time-Stop Domain ("The World" Giant Golden Clockwork Gear & Hands!)
 */
export function drawComicTimeStopZone(ctx, tz) {
  const alpha = clamp(tz.life / Math.min(0.3, tz.maxLife), 0, 1);
  const progress = clamp(1 - tz.life / Math.max(0.01, tz.maxLife), 0, 1);
  const curR = tz.radius * Math.min(1, 0.3 + progress * 5.2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(tz.x, tz.y);

  // Inverted comic golden-negative dome tint + slight overshoot lock!
  const overshoot = progress < 0.14 ? 0.3 + (progress / 0.14) * 0.78 : progress < 0.22 ? 1.08 - ((progress - 0.14) / 0.08) * 0.08 : 1;
  const lockedR = tz.radius * overshoot;
  const endSnap = tz.life < 0.25 ? (0.25 - tz.life) / 0.25 : 0;

  ctx.beginPath();
  ctx.arc(0, 0, lockedR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 230, 0, 0.19)';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Slow-rotating giant clockwork outer gear teeth (snaps fast on last 0.25s!)
  const teeth = 16;
  ctx.save();
  ctx.rotate(progress * 0.25 + endSnap * 1.8);
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillRect(lockedR - 4, -5.5, 10, 11);
    ctx.strokeRect(lockedR - 4, -5.5, 10, 11);
    ctx.restore();
  }
  ctx.restore();

  // Inner golden clock dial ring + Roman numeral ticks
  ctx.beginPath();
  ctx.arc(0, 0, lockedR * 0.84, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.yellow;
  ctx.lineWidth = 1.7;
  ctx.setLineDash([12, 7]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = COMIC_PALETTE.ink;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const major = i % 3 === 0;
    ctx.lineWidth = major ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (lockedR - (major ? 22 : 14)), Math.sin(a) * (lockedR - (major ? 22 : 14)));
    ctx.lineTo(Math.cos(a) * (lockedR - 4), Math.sin(a) * (lockedR - 4));
    ctx.stroke();
  }

  // Frozen Giant Comic Clock Hands (tick once -> freeze dead -> snap rapidly on final 0.25s!)
  const freezeAngle = -Math.PI / 2 + Math.min(0.45, progress * 2.2) + endSnap * 3.8;
  ctx.lineCap = 'round';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(freezeAngle) * lockedR * 0.56, Math.sin(freezeAngle) * lockedR * 0.56);
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(freezeAngle * 0.4 + 1.1) * lockedR * 0.36, Math.sin(freezeAngle * 0.4 + 1.1) * lockedR * 0.36);
  ctx.stroke();
  ctx.strokeStyle = COMIC_PALETTE.yellow;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Center clock pin
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

/**
 * Golden Freeze-Lock Corner Brackets drawn around enemies & projectiles frozen inside THE WORLD!
 */
export function drawTimeFreezeBrackets(ctx, x, y, radius = 26) {
  const s = radius + 7;
  const arm = 7;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3.0;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(sx * s, sy * (s - arm));
    ctx.lineTo(sx * s, sy * s);
    ctx.lineTo(sx * (s - arm), sy * s);
    ctx.stroke();
  }
  ctx.strokeStyle = COMIC_PALETTE.yellow;
  ctx.lineWidth = 1.6;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(sx * s, sy * (s - arm));
    ctx.lineTo(sx * s, sy * s);
    ctx.lineTo(sx * (s - arm), sy * s);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Anime Signature VFX 4: Delayed Iaido Triple Comic Slash Lines on Target!
 */
export function drawComicIaidoMarks(ctx, x, y, progress = 0.5) {
  ctx.save();
  ctx.translate(x, y);
  const angles = [-0.55, 0.25, 0.95];
  angles.forEach((a, idx) => {
    ctx.save();
    ctx.rotate(a);
    const len = 38 + idx * 5;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-len, 0); ctx.lineTo(len, 0);
    ctx.stroke();
    ctx.strokeStyle = progress > 0.65 ? COMIC_PALETTE.yellow : '#FFFFFF';
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
}

/**
 * Helper: Draws a crisp Comic Cel-Shaded Fist oriented along +X
 */
function drawComicFistShape(ctx, scale, mainColor, cuffColor = '#FFE600', fistSide = 1) {
  ctx.save();
  ctx.scale(scale, scale * (fistSide < 0 ? -1 : 1));

  // Long blazing straight-line comic punch speed-blur streaks behind fist
  ctx.strokeStyle = mainColor;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, -6); ctx.lineTo(-10, -6);
  ctx.moveTo(-44, 0); ctx.lineTo(-11, 0);
  ctx.moveTo(-34, 6); ctx.lineTo(-10, 6);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-32, -3); ctx.lineTo(-12, -3);
  ctx.moveTo(-38, 2.5); ctx.lineTo(-12, 2.5);
  ctx.stroke();

  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-26, -8); ctx.lineTo(-10, -8);
  ctx.moveTo(-30, 0); ctx.lineTo(-11, 0);
  ctx.moveTo(-25, 8); ctx.lineTo(-10, 8);
  ctx.stroke();

  // Wrist cuff
  ctx.fillStyle = cuffColor;
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(-14, -7.2, 8.5, 14.4, 2.6);
  ctx.fill();
  ctx.stroke();

  // Main fist body (chunky heroic glove)
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.roundRect(-6, -10, 18.5, 20, 5);
  ctx.fill();
  ctx.stroke();

  // 4 segmented knuckles along front right edge
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.6;
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    ctx.moveTo(4, k * 5);
    ctx.lineTo(12.5, k * 5);
    ctx.stroke();
  }

  // Folded thumb on side
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.roundRect(-3, 5.2, 10.5, 5.8, 2.6);
  ctx.fill();
  ctx.stroke();

  // Bright comic cel highlight on upper knuckles
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-2, -7.6, 9.5, 3.2, 1.8);
  ctx.fill();

  ctx.restore();
}

/**
 * Anime Signature Projectile Renderer (Hollow Purple, Fuma Shuriken, ORA Fists, Stand Fists!)
 * Returns true if rendered with custom anime art; false to fall back to standard projectile.
 */
export function drawAnimeProjectile(ctx, pr, elapsed = 0) {
  const fx = pr.fxStyle;
  if (!fx) return false;

  if (fx === 'hollow_purple') {
    const r = Math.max(16, pr.radius * 1.15);
    ctx.save();
    ctx.translate(pr.x, pr.y);

    // Outer crackling violet energy aura
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(155, 77, 255, 0.25)';
    ctx.fill();

    // Twin counter-rotating Blue ("蒼") + Pink ("赫") colliding rings!
    ctx.save();
    ctx.rotate(elapsed * 8.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.38, r * 0.56, 0, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-elapsed * 8.5 + 1.05);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.38, r * 0.56, 0, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#FF1E6E';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Core purple sphere with crisp ink border & dark abyss core
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#9B4DFF';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.54, 0, Math.PI * 2);
    ctx.fillStyle = '#2B0859';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.28, r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (fx === 'shuriken') {
    const r = Math.max(12, pr.radius * 1.35);
    ctx.save();
    ctx.translate(pr.x, pr.y);

    // Spinning wind ring
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Fast-spinning 4-blade metallic Fuma Shuriken
    ctx.rotate(elapsed * 22);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const tipX = Math.cos(a) * r * 1.28;
      const tipY = Math.sin(a) * r * 1.28;
      const midA = a + Math.PI / 4;
      const inX = Math.cos(midA) * r * 0.42;
      const inY = Math.sin(midA) * r * 0.42;
      if (i === 0) ctx.moveTo(tipX, tipY);
      else ctx.lineTo(tipX, tipY);
      ctx.lineTo(inX, inY);
    }
    ctx.closePath();
    ctx.fillStyle = '#DCE4EC';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.9;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Inner shuriken ring hole
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = COMIC_PALETTE.paper;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return true;
  }

  if (fx === 'ora_fists' || fx === 'stand_fist') {
    const isStand = fx === 'stand_fist';
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.angle || 0);
    const scale = Math.max(0.84, (pr.radius || 10) / 10.5);
    const mainCol = isStand ? '#00D4FF' : (pr.color || '#9B4DFF');
    drawComicFistShape(ctx, scale, mainCol, '#FFE600', pr.fistSide || 1);
    ctx.restore();
    return true;
  }

  // === 爆裂釘槍 (Heavy Industrial Explosive Steel Nail!) ===
  if (fx === 'nail_gun') {
    const r = Math.max(8, pr.radius || 10);
    const col = pr.color || '#1D5BFF';
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.angle || 0);

    // Hot spark speed tail
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.moveTo(-r * 2.5, 0);
    ctx.lineTo(-r * 1.1, -r * 0.48);
    ctx.lineTo(-r * 1.1, r * 0.48);
    ctx.closePath();
    ctx.fill();

    // Flat hammered industrial nail head (rear)
    ctx.fillStyle = '#9CA3AF';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-r * 1.35, -r * 0.72, r * 0.48, r * 1.44, 2);
    ctx.fill();
    ctx.stroke();

    // Thick steel nail shaft + sharp point
    ctx.fillStyle = '#E5E7EB';
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, -r * 0.36);
    ctx.lineTo(r * 0.75, -r * 0.36);
    ctx.lineTo(r * 1.65, 0);
    ctx.lineTo(r * 0.75, r * 0.36);
    ctx.lineTo(-r * 0.9, r * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Colored explosive band + red-hot blasting tip!
    ctx.fillStyle = col;
    ctx.fillRect(-r * 0.45, -r * 0.32, r * 0.75, r * 0.64);
    ctx.fillStyle = '#FF6B00';
    ctx.beginPath();
    ctx.moveTo(r * 0.55, -r * 0.34);
    ctx.lineTo(r * 1.65, 0);
    ctx.lineTo(r * 0.55, r * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sparkling primer tip highlight
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.arc(r * 1.18, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  // === 重管狙擊砲 (Supersonic Heavy-Bore Armor-Piercing Shell + Twin Mach Rings!) ===
  if (fx === 'heavy_sniper') {
    const r = Math.max(9, pr.radius || 11);
    const col = pr.color || '#1D5BFF';
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.angle || 0);

    // Long razor tracer vapor trail
    ctx.strokeStyle = col;
    ctx.lineWidth = r * 0.55;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 4.2, 0);
    ctx.lineTo(-r * 0.8, 0);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = r * 0.24;
    ctx.beginPath();
    ctx.moveTo(-r * 3.6, 0);
    ctx.lineTo(r * 0.4, 0);
    ctx.stroke();

    // Twin Supersonic Mach Shockwave Rings
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-r * 0.95, 0, r * 0.34, r * 1.25, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-r * 2.1, 0, r * 0.28, r * 0.95, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Heavy Brass Shell Jacket + Tungsten AP Warhead
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.roundRect(-r * 1.25, -r * 0.52, r * 1.25, r * 1.04, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.54);
    ctx.quadraticCurveTo(r * 1.15, -r * 0.45, r * 2.1, 0);
    ctx.quadraticCurveTo(r * 1.15, r * 0.45, 0, r * 0.54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White-hot piercing nose shine
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(r * 0.25, -r * 0.22);
    ctx.lineTo(r * 1.55, 0);
    ctx.lineTo(r * 0.25, r * 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return true;
  }

  // === 三連碎骨散彈 (Spinning Jagged Bone-Shard & Fracture Buckshot!) ===
  if (fx === 'bone_buckshot') {
    const r = Math.max(7.5, pr.radius || 9);
    const col = pr.color || '#FFE600';
    ctx.save();
    ctx.translate(pr.x, pr.y);

    // Fiery scatter trail behind pellet
    ctx.save();
    ctx.rotate(pr.angle || 0);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-r * 2.2, 0);
    ctx.lineTo(-r * 0.4, -r * 0.65);
    ctx.lineTo(-r * 0.4, r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Tumbling jagged bone/skull shrapnel chunk
    ctx.rotate(elapsed * 16 + (pr.chromaOffset || 0) * 1.7);
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(r * 1.15, -r * 0.2);
    ctx.lineTo(r * 0.55, -r * 0.95);
    ctx.lineTo(-r * 0.35, -r * 0.78);
    ctx.lineTo(-r * 1.05, -r * 0.25);
    ctx.lineTo(-r * 0.7, r * 0.85);
    ctx.lineTo(r * 0.35, r * 0.95);
    ctx.lineTo(r * 0.95, r * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bold bone-crack fracture lines + impact accent
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, -r * 0.35);
    ctx.lineTo(r * 0.1, 0.05);
    ctx.lineTo(r * 0.45, -r * 0.2);
    ctx.moveTo(r * 0.1, 0.05);
    ctx.lineTo(-r * 0.15, r * 0.5);
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(r * 0.15, 0, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  // === Minion Custom Shots (Mad Dog Fang / Mini Cannonball / Clockwork Gear) ===
  if (fx === 'mad_dog_fang') {
    const r = Math.max(6.5, pr.radius || 7);
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.angle || 0);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, -r * 0.85);
    ctx.lineTo(r * 1.35, -r * 0.2);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(r * 1.35, r * 0.2);
    ctx.lineTo(-r * 0.9, r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pr.color || '#FFE600';
    ctx.beginPath();
    ctx.arc(-r * 0.45, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (fx === 'tail_cannon_shell') {
    const r = Math.max(7.5, pr.radius || 8);
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.angle || 0);
    ctx.fillStyle = '#FF6B00';
    ctx.beginPath();
    ctx.moveTo(-r * 2.1, 0);
    ctx.lineTo(-r * 0.3, -r * 0.85);
    ctx.lineTo(-r * 0.3, r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#262626';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pr.color || '#B8FF00';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.25, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (fx === 'clockwork_gear') {
    const r = Math.max(6.5, pr.radius || 7);
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(elapsed * 20);
    ctx.fillStyle = pr.color || '#FFE600';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const teeth = 6;
    for (let i = 0; i < teeth * 2; i++) {
      const a = (Math.PI * i) / teeth;
      const rr = i % 2 === 0 ? r * 1.15 : r * 0.72;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return true;
  }

  return false;
}

/**
 * Anime Signature Thrown Grenade / Bomb Renderer (Spirit Bomb, Table Flip Rock, Substitution Log Bomb!)
 * Returns true if rendered; false to fall back to standard grenade.
 */
export function drawAnimeGrenade(ctx, g, elapsed = 0) {
  const fx = g.fxStyle;
  if (!fx) return false;

  const t = clamp(1 - g.timer / Math.max(0.001, g.duration), 0, 1);
  const x = g.sx + (g.tx - g.sx) * t;
  const y = g.sy + (g.ty - g.sy) * t;

  // 2.5D Height Illusion + True 2-Hop Bounce with Flat Ground Squash for 跳跳塗鴉彈 (spray_can)!
  let arcH = Math.sin(t * Math.PI) * (fx === 'log_bomb' ? 14 : fx === 'spirit_bomb' ? 118 : 92);
  let hopSquashX = 1;
  let hopSquashY = 1;
  if (fx === 'spray_can') {
    if (t < 0.58) {
      arcH = Math.sin((t / 0.58) * Math.PI) * 96;
    } else {
      arcH = Math.sin(((t - 0.58) / 0.42) * Math.PI) * 44;
    }
    // Exaggerated flat Squash frame right when touching pavement at t ≈ 0.58!
    const touchDelta = Math.abs(t - 0.58);
    if (touchDelta < 0.06) {
      const k = 1 - touchDelta / 0.06;
      hopSquashX = 1 + 0.38 * k;
      hopSquashY = 1 - 0.36 * k;
    }
  }
  const heightScale = 1 + clamp(arcH / 160, 0, 0.42);

  ctx.save();
  // 2.5D Ground oval shadow directly beneath airborne projectile (shrinks as height increases!)
  ctx.fillStyle = 'rgba(17, 17, 17, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 3, Math.max(6, 15 * (1 - arcH / 240)), Math.max(3.5, 7.5 * (1 - arcH / 240)), 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y - arcH);
  ctx.scale(heightScale * hopSquashX, heightScale * hopSquashY);

  if (fx === 'spirit_bomb') {
    const r = 20 + Math.sin(elapsed * 12) * 2;
    // Swirling genki energy motes pulled inward!
    for (let i = 0; i < 6; i++) {
      const a = elapsed * 5 + (i * Math.PI) / 3;
      const dist = r * (1.2 + ((i * 0.37 - elapsed * 1.4) % 0.8 + 0.8) % 0.8);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#00D4FF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#00D4FF';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.fillStyle = '#E8FDFF';
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (fx === 'table_flip') {
    ctx.rotate(t * Math.PI * 4.5);
    // Tumbling Giant Cracked Concrete Slab!
    ctx.beginPath();
    ctx.moveTo(-20, -13);
    ctx.lineTo(14, -17);
    ctx.lineTo(22, -2);
    ctx.lineTo(15, 16);
    ctx.lineTo(-17, 14);
    ctx.lineTo(-22, 2);
    ctx.closePath();
    ctx.fillStyle = '#B8B2A6';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    // Comic rock facets & cracks
    ctx.fillStyle = '#DDD7CC';
    ctx.beginPath();
    ctx.moveTo(-18, -11); ctx.lineTo(12, -14); ctx.lineTo(4, -2); ctx.lineTo(-14, -1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -12); ctx.lineTo(2, 0); ctx.lineTo(-4, 13);
    ctx.moveTo(2, 0); ctx.lineTo(15, 4);
    ctx.stroke();
    ctx.restore();
    return true;
  }

  if (fx === 'log_bomb') {
    // Classic Ninja Wooden Substitution Log + Red-ink "爆" Paper Talisman!
    const pulse = 1 + Math.sin(elapsed * 26) * 0.08;
    ctx.scale(pulse, pulse);
    // Bark cylinder body
    ctx.fillStyle = '#8B5A2B';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-16, -10, 30, 20, 6);
    ctx.fill();
    ctx.stroke();
    // Cut wood face + rings
    ctx.fillStyle = '#E6C29F';
    ctx.beginPath();
    ctx.ellipse(13, 0, 5.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(13, 0, 2.5, 4.5, 0, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Paper Bomb Talisman ("爆") wrapped around log!
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = COMIC_PALETTE.enemyPink;
    ctx.lineWidth = 2;
    ctx.fillRect(-7, -11, 14, 22);
    ctx.strokeRect(-7, -11, 14, 22);
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.font = '900 11px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('爆', 0, 1);
    ctx.restore();
    return true;
  }

  if (fx === 'shrine_domain' || fx === 'gravity_vortex') {
    ctx.rotate(elapsed * 12);
    const isShrine = fx === 'shrine_domain';
    ctx.fillStyle = isShrine ? '#FF1E6E' : '#9B4DFF';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -8); ctx.lineTo(8, 8);
    ctx.moveTo(8, -8); ctx.lineTo(-8, 8);
    ctx.stroke();
    ctx.restore();
    return true;
  }

  // === 跳跳塗鴉彈 (Tumbling Street Graffiti Spray Paint Can + Color Mist Trail!) ===
  if (fx === 'spray_can') {
    const canCol = g.color || '#FF1E6E';
    // Trailing floating paint-mist spray dots behind tumbling can
    for (let i = 0; i < 4; i++) {
      const spA = elapsed * 10 + i * 1.6;
      const dist = 12 + i * 4.5;
      ctx.fillStyle = i % 2 === 0 ? canCol : (i === 1 ? '#FFE600' : '#00D4FF');
      ctx.beginPath();
      ctx.arc(-Math.cos(spA) * dist, -Math.sin(spA) * dist, 3.2 - i * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.rotate(t * Math.PI * 6.5);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.8;
    // Spray can metal cylinder
    ctx.fillStyle = canCol;
    ctx.beginPath();
    ctx.roundRect(-8, -10, 16, 22, 3);
    ctx.fill();
    ctx.stroke();
    // Diagonal comic graffiti stripe across label
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.moveTo(-7.5, -2); ctx.lineTo(7.5, -6); ctx.lineTo(7.5, 2); ctx.lineTo(-7.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Metallic dome shoulder + white spray nozzle
    ctx.fillStyle = '#E5E7EB';
    ctx.beginPath();
    ctx.arc(0, -10, 7.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-3.2, -19.5, 6.4, 4.5);
    ctx.strokeRect(-3.2, -19.5, 6.4, 4.5);
    // Nozzle spray port dot
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.beginPath();
    ctx.arc(1.2, -17.3, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  // === 震地大鐵球 (Heavy Spiked Demolition Wrecking Ball + Broken Steel Chain!) ===
  if (fx === 'wrecking_ball') {
    const accent = g.color || '#FF6B00';
    ctx.rotate(t * Math.PI * 4.2);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.8;
    // Dangling broken steel chain links trailing off top shackle
    for (let c = 1; c <= 3; c++) {
      ctx.fillStyle = c % 2 === 0 ? '#CBD5E1' : '#94A3B8';
      ctx.beginPath();
      ctx.ellipse(-4 - c * 4, -13 - c * 4.5, 4.2, 2.6, 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // 6 metallic perimeter spikes
    ctx.fillStyle = accent;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(11, -3.5);
      ctx.lineTo(18.5, 0);
      ctx.lineTo(11, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Heavy cast-iron sphere
    ctx.fillStyle = '#374151';
    ctx.beginPath();
    ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crisp metallic cel-highlight crescent & bolted steel collar
    ctx.fillStyle = '#9CA3AF';
    ctx.beginPath();
    ctx.arc(-3.8, -3.8, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return true;
  }

  ctx.restore();
  return false;
}

/**
 * Anime Signature Summon Renderer:
 * - stand_spirit: Full Muscular Ghostly Star-Platinum-Style Stand hovering behind player with punching fists & ゴゴゴ!
 * - shadow_clone: Real Mini Clone of the Owner's Own Avatar with cyan chakra outline!
 */
export function drawAnimeMinion(ctx, m, elapsed = 0, ownerAvatar = null) {
  const fx = m.fxStyle;
  if (
    fx !== 'stand_spirit' &&
    fx !== 'shadow_clone' &&
    fx !== 'clockwork_bot' &&
    fx !== 'tail_cannon' &&
    fx !== 'mad_dogs'
  ) {
    return false;
  }

  // === 暴走發條機 (Wind-Up Overdrive Pinball Tin Robot -> Overheat Warning -> Spring-Snap Boom!) ===
  if (fx === 'clockwork_bot') {
    const overdrive = clamp(m.overdrive || 0, 0, 1);
    const overheating = Boolean(m.overheating || (m.life != null && m.life <= 0.85));
    const flashHot = overheating && Math.floor(elapsed * 20) % 2 === 0;
    const jitterX = Math.sin(elapsed * (42 + overdrive * 36) + (m.x || 0)) * (1.4 + overdrive * 2.2);
    const hopY = -Math.abs(Math.sin(elapsed * (14 + overdrive * 12) + (m.y || 0))) * (4.5 + overdrive * 3);
    const facingLeft = Math.cos(m.angle || 0) < 0;
    const bodyCol = m.flash > 0 ? '#FFFFFF' : flashHot ? '#FF1E6E' : (m.color || '#B8FF00');
    const r = Math.max(15, m.radius || 17);

    ctx.save();
    ctx.translate(m.x + jitterX, m.y + hopY);

    // Overheat countdown red blast ring in final 0.85s!
    if (overheating) {
      const warnP = clamp(1 - (m.life || 0) / 0.85, 0, 1);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 64, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 30, 110, ${0.12 + warnP * 0.18})`;
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.enemyPink;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Hard drop shadow
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(2, r * 0.92 - hopY * 0.5, r * 0.85, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (facingLeft) ctx.scale(-1, 1);

    // Giant spinning golden wind-up key accelerating wildly with overdrive!
    const keySpin = Math.cos(elapsed * (18 + overdrive * 34));
    ctx.save();
    ctx.translate(-r * 0.88, -r * 0.1);
    ctx.fillStyle = '#FFE600';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.7;
    ctx.fillRect(-5, -2.5, 9, 5);
    ctx.strokeRect(-5, -2.5, 9, 5);
    ctx.beginPath();
    ctx.ellipse(-8, -5.5 * keySpin, 5.5, Math.max(2.2, Math.abs(5.5 * keySpin)), 0, 0, Math.PI * 2);
    ctx.ellipse(-8, 5.5 * keySpin, 5.5, Math.max(2.2, Math.abs(5.5 * keySpin)), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Boxy scrap tin-can robot torso (leans forward slightly during overdrive!)
    ctx.rotate(0.08 + overdrive * 0.16);
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(-r * 0.78, -r * 0.82, r * 1.56, r * 1.52, 5);
    ctx.fill();
    ctx.stroke();

    // Top steam vent cap + puffing steam dot
    ctx.fillStyle = '#FF1E6E';
    ctx.fillRect(-5, -r * 0.82 - 5, 10, 5);
    ctx.strokeRect(-5, -r * 0.82 - 5, 10, 5);
    const puff = (elapsed * 3.5) % 1;
    ctx.save();
    ctx.globalAlpha = 1 - puff;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-2 - puff * 6, -r - 6 - puff * 10, 3 + puff * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Mismatched crazed wide eyes (O o)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-3, -r * 0.22, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6.5, -r * 0.2, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.beginPath();
    ctx.arc(-2, -r * 0.22, 1.8, 0, Math.PI * 2);
    ctx.arc(7, -r * 0.2, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Chattering jagged robot jaw teeth
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-r * 0.45, r * 0.16, r * 1.0, r * 0.34);
    ctx.strokeRect(-r * 0.45, r * 0.16, r * 1.0, r * 0.34);
    ctx.beginPath();
    for (let tx = -r * 0.35; tx <= r * 0.45; tx += 5) {
      ctx.moveTo(tx, r * 0.16);
      ctx.lineTo(tx, r * 0.5);
    }
    ctx.stroke();

    // Little running feet
    const footSwing = Math.sin(elapsed * 22) * 4;
    ctx.fillStyle = '#374151';
    ctx.fillRect(-8 + footSwing, r * 0.68, 6, 4.5);
    ctx.strokeRect(-8 + footSwing, r * 0.68, 6, 4.5);
    ctx.fillRect(2 - footSwing, r * 0.68, 6, 4.5);
    ctx.strokeRect(2 - footSwing, r * 0.68, 6, 4.5);
    ctx.restore();

    // Compact HP Bar
    const hpPct = clamp(m.hp / Math.max(1, m.maxHp), 0, 1);
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillRect(-15, -r - 13, 30, 5);
    ctx.fillStyle = COMIC_PALETTE.lime;
    ctx.fillRect(-14, -r - 12, 28 * hpPct, 3);
    ctx.restore();
    return true;
  }

  // === 迷你跟屁砲 (Chunky Hovering Tail-Gating Heavy Mini-Cannon!) ===
  if (fx === 'tail_cannon') {
    const hoverY = Math.sin(elapsed * 7.5) * 3.5;
    const recoil = clamp((m.punchAnim || 0) / 0.22, 0, 1) * 6;
    const bodyCol = m.flash > 0 ? '#FFFFFF' : (m.color || '#B8FF00');
    const r = Math.max(17, m.radius || 20);

    ctx.save();
    ctx.translate(m.x, m.y + hoverY);

    // Hard drop shadow
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(3, r * 0.95 - hoverY * 0.4, r * 0.92, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(m.angle || 0);

    // Twin flame jet exhausts at the rear!
    const flameLen = 9 + Math.sin(elapsed * 38) * 3.5;
    ctx.fillStyle = '#FF6B00';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2;
    [-8, 8].forEach((ey) => {
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, ey - 3.5);
      ctx.lineTo(-r * 0.72 - flameLen, ey);
      ctx.lineTo(-r * 0.72, ey + 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Oversized heavy steel cannon barrel with recoil kickback + hazard stripe!
    ctx.fillStyle = '#2B2B2E';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(r * 0.1 - recoil, -8.5, r * 1.15, 17, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF1E6E';
    ctx.fillRect(r * 0.55 - recoil, -8, 5.5, 16);
    ctx.fillStyle = '#4B5563';
    ctx.fillRect(r * 1.05 - recoil, -10.5, 6, 21);
    ctx.strokeRect(r * 1.05 - recoil, -10.5, 6, 21);

    // Chunky armored spherical cannon chassis
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner steel rivet plate + fierce comic visor eye
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.roundRect(-5, -8, 12, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(6, -2);
    ctx.lineTo(6, 2);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Compact HP Bar
    const hpPct = clamp(m.hp / Math.max(1, m.maxHp), 0, 1);
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillRect(-18, -r - 12, 36, 5.5);
    ctx.fillStyle = COMIC_PALETTE.cyan;
    ctx.fillRect(-17, -r - 11, 34 * hpPct, 3.5);
    ctx.restore();
    return true;
  }

  // === 街頭瘋狗隊 (Pack Ambush & Lunge Bite Hounds: Crouch '!', Pounce Stretch & Red Frenzy Aura!) ===
  if (fx === 'mad_dogs') {
    const isCrouch = m.dogState === 'crouch';
    const isLunge = m.dogState === 'lunge';
    const frenzied = Boolean(m.frenzied);
    const gallop = Math.sin(elapsed * (frenzied ? 34 : 24) + (m.x || 0) * 0.15);
    const bounceY = isCrouch ? 3 : isLunge ? -7 : -Math.abs(gallop) * 5;
    const facingLeft = Math.cos(m.angle || 0) < 0;
    const furCol = m.flash > 0 ? '#FFFFFF' : (m.color || '#FFE600');
    const r = Math.max(14, m.radius || 15);

    ctx.save();
    ctx.translate(m.x, m.y + bounceY);

    // Pounce aim dash line + comic "!" alert when crouching to leap!
    if (isCrouch) {
      ctx.save();
      ctx.strokeStyle = COMIC_PALETTE.enemyPink;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(m.angle || 0) * 86, Math.sin(m.angle || 0) * 86);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#FF1E6E';
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.5;
      ctx.font = '700 16px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('!', 0, -r - 12);
      ctx.fillText('!', 0, -r - 12);
      ctx.restore();
    }

    // Red Pack-Frenzy speed aura ring around frenzied hounds!
    if (frenzied) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = '#FF1E6E';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Shadow on pavement
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(2, r * 0.88 - bounceY * 0.5, r * 0.95, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (facingLeft) ctx.scale(-1, 1);
    if (isCrouch) ctx.scale(1.18, 0.78);
    else if (isLunge) ctx.scale(1.32, 0.78);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';

    // Wagging jagged tail
    const tailWag = Math.sin(elapsed * 32) * 5;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, 0);
    ctx.lineTo(-r * 1.32, -6 + tailWag);
    ctx.stroke();

    // Animated galloping dog legs
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#D97706';
    const legA = gallop * 5;
    ctx.fillRect(-r * 0.65 + legA, r * 0.35, 4.5, 8);
    ctx.strokeRect(-r * 0.65 + legA, r * 0.35, 4.5, 8);
    ctx.fillRect(r * 0.15 - legA, r * 0.35, 4.5, 8);
    ctx.strokeRect(r * 0.15 - legA, r * 0.35, 4.5, 8);

    // Compact muscular hound body
    ctx.fillStyle = furCol;
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, 2, r * 0.72, r * 0.48, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Punk red spiked collar!
    ctx.fillStyle = '#FF1E6E';
    ctx.fillRect(r * 0.12, -5.5, 5, 11);
    ctx.strokeRect(r * 0.12, -5.5, 5, 11);

    // Hound head + pointed street ears
    ctx.fillStyle = furCol;
    ctx.beginPath();
    ctx.arc(r * 0.45, -3.5, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.12, -r * 0.7);
    ctx.lineTo(r * 0.02, -r * 1.28);
    ctx.lineTo(r * 0.48, -r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Chomping snout with sharp white fangs!
    const jawOpen = 1.5 + Math.abs(Math.sin(elapsed * 20)) * 3.5;
    ctx.fillStyle = '#FF1E6E';
    ctx.beginPath();
    ctx.moveTo(r * 0.72, -3);
    ctx.lineTo(r * 1.32, -2 - jawOpen * 0.3);
    ctx.lineTo(r * 1.25, 3 + jawOpen * 0.5);
    ctx.lineTo(r * 0.72, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(r * 0.88, -2);
    ctx.lineTo(r * 1.0, 2);
    ctx.lineTo(r * 1.12, -2);
    ctx.closePath();
    ctx.fill();

    // Angry slanted brows & wild eye
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(r * 0.56, -5.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF1E6E';
    ctx.beginPath();
    ctx.arc(r * 0.62, -5.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(r * 0.25, -9.5);
    ctx.lineTo(r * 0.85, -7);
    ctx.stroke();
    ctx.restore();

    // Tiny HP bar
    const hpPct = clamp(m.hp / Math.max(1, m.maxHp), 0, 1);
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillRect(-13, -r - 12, 26, 4.5);
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(-12, -r - 11, 24 * hpPct, 2.5);
    ctx.restore();
    return true;
  }

  if (fx === 'stand_spirit') {
    const hoverY = Math.sin(elapsed * 6.5) * 4.5;
    const facingLeft = Math.cos(m.angle || 0) < 0;
    const punchPhase = clamp((m.punchAnim || 0) / 0.25, 0, 1);

    ctx.save();
    ctx.translate(m.x, m.y + hoverY);

    // Floating menacing "ゴゴゴ" manga kana above Stand!
    ctx.save();
    ctx.translate(facingLeft ? 20 : -24, -30 + Math.sin(elapsed * 5) * 3);
    ctx.rotate(-0.14);
    ctx.font = '900 13px "Arial Black", "Noto Sans TC", sans-serif';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.strokeText('ゴゴ', 0, 0);
    ctx.fillStyle = '#9B4DFF';
    ctx.fillText('ゴゴ', 0, 0);
    ctx.restore();

    // Glowing ghostly purple-cyan Stand spirit aura flame beneath torso
    ctx.save();
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.moveTo(-18, 12);
    ctx.quadraticCurveTo(-24, -10, -14, -22);
    ctx.lineTo(0, -32);
    ctx.lineTo(14, -22);
    ctx.quadraticCurveTo(24, -10, 18, 12);
    ctx.lineTo(8, 22);
    ctx.lineTo(0, 15);
    ctx.lineTo(-8, 22);
    ctx.closePath();
    ctx.fillStyle = 'rgba(155, 77, 255, 0.34)';
    ctx.fill();
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Flip upper Stand torso horizontally to face aim direction (stays upright!)
    ctx.save();
    if (facingLeft) ctx.scale(-1, 1);

    // Broad muscular heroic torso & waist taper
    ctx.fillStyle = m.flash > 0 ? '#FFFFFF' : '#7B42FF';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-17, -8);
    ctx.lineTo(17, -8);
    ctx.lineTo(11, 12);
    ctx.lineTo(-11, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold chest plate & scarf collar
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.moveTo(-12, -8); ctx.lineTo(12, -8); ctx.lineTo(7, 2); ctx.lineTo(-7, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Broad Star-Emblem Shoulder Pads
    ctx.fillStyle = '#00D4FF';
    ctx.beginPath();
    ctx.ellipse(-16, -8, 7.5, 6, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(16, -8, 7.5, 6, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Flowing spiky Stand hair + fierce glowing face
    ctx.fillStyle = '#1E1148';
    ctx.beginPath();
    ctx.moveTo(-11, -15);
    ctx.lineTo(-16, -25);
    ctx.lineTo(-7, -23);
    ctx.lineTo(-3, -33);
    ctx.lineTo(3, -24);
    ctx.lineTo(11, -30);
    ctx.lineTo(12, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stand Head
    ctx.fillStyle = '#C9B6FF';
    ctx.beginPath();
    ctx.arc(1, -15, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fierce glowing Stand eyes + golden headband
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(-8, -21, 18, 3.6);
    ctx.strokeRect(-8, -21, 18, 3.6);
    ctx.fillStyle = '#00D4FF';
    ctx.fillRect(2, -16, 4.5, 2.5);
    ctx.fillRect(-4, -16, 3.5, 2.5);
    ctx.restore();

    // Stand Fists! Lunges into rapid ORA-flurry when attacking!
    ctx.save();
    ctx.rotate(m.angle || 0);
    if (punchPhase > 0.05) {
      // Rapid multi-fist ORA barrage flurry!
      for (let f = 0; f < 3; f++) {
        const reach = 20 + punchPhase * 22 + f * 7;
        const offY = (f - 1) * 11 + Math.sin(elapsed * 45 + f * 2) * 3;
        ctx.save();
        ctx.translate(reach, offY);
        drawComicFistShape(ctx, 0.72, f === 1 ? '#00D4FF' : '#9B4DFF', '#FFE600');
        ctx.restore();
      }
    } else {
      // Ready fighting guard fists!
      ctx.save();
      ctx.translate(18, -11);
      drawComicFistShape(ctx, 0.62, '#00D4FF', '#FFE600');
      ctx.restore();
      ctx.save();
      ctx.translate(15, 11);
      drawComicFistShape(ctx, 0.62, '#9B4DFF', '#FFE600');
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();

    // HP bar
    const hpPct = clamp(m.hp / Math.max(1, m.maxHp), 0, 1);
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillRect(-18, -38, 36, 6);
    ctx.fillStyle = '#00D4FF';
    ctx.fillRect(-17, -37, 34 * hpPct, 4);
    ctx.restore();
    return true;
  }

  if (fx === 'shadow_clone') {
    const isBurst = (m.cloneBurst || 0) > 0;
    const facingLeft = Math.cos(m.angle || 0) < 0;
    const isAlly = !m.isEnemy;

    // Subtle owner-only dashed golden foot ring so YOU know which bodies are your clones;
    // enemies see a 100% 1:1 indistinguishable real player!
    if (isAlly) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(m.x, m.y + 18, 20, 9, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFE600';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    drawAvatarFighter(ctx, m.x, m.y, m.angle || 0, ownerAvatar, {
      radius: 21,
      accent: isAlly ? COMIC_PALETTE.playerBlue : COMIC_PALETTE.enemyPink,
      flash: m.flash > 0 ? 1 : 0,
      isEnemy: Boolean(m.isEnemy),
      squashX: isBurst ? 1.24 : 1.04,
      squashY: isBurst ? 0.8 : 0.96,
      leanAngle: isBurst ? (facingLeft ? -0.22 : 0.22) : 0,
      moving: true,
      walkPhase: m.walkPhase || elapsed,
      expression: isBurst ? 'attack' : 'idle',
      time: elapsed,
    });

    // Identical 1:1 player HP bar + name plate so opponents genuinely get tricked!
    ctx.save();
    const barW = 58;
    const barY = m.y - 21 - 20;
    const hpPct = clamp(m.hp / Math.max(1, m.maxHp), 0, 1);
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillRect(m.x - barW / 2 - 2, barY - 2, barW + 4, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(m.x - barW / 2, barY, barW, 6);
    ctx.fillStyle = isAlly ? COMIC_PALETTE.lime : COMIC_PALETTE.enemyPink;
    ctx.fillRect(m.x - barW / 2, barY, barW * hpPct, 6);
    const label = m.ownerName ? (isAlly ? `${m.ownerName} [影]` : m.ownerName) : (isAlly ? '影分身' : '');
    if (label) {
      ctx.font = '900 12px Impact, "Arial Black", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.strokeText(label, m.x, barY - 5);
      ctx.fillStyle = COMIC_PALETTE.ink;
      ctx.fillText(label, m.x, barY - 5);
    }
    ctx.restore();
    return true;
  }

  return false;
}

export function drawUltimateGhostPreview(ctx, px, py, aimX, aimY, ultEv, alpha = 0.85, cancelled = false) {
  if (!ultEv || alpha <= 0.02) return;
  const u = ultEv.ultimate;
  const ph = ultEv.physics;
  const angle = Math.atan2(aimY - py, aimX - px);
  const accent = cancelled ? '#FF3B30' : ultEv.def.color;

  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);

  if (u.type === 'serious_punch') {
    const len = ph.punchLength || 760;
    const ha = ph.punchConeHalfAngle || 0.44;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, len, angle - ha, angle + ha);
    ctx.closePath();
    ctx.fillStyle = cancelled ? 'rgba(255,59,48,0.28)' : 'rgba(255,59,48,0.18)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 7]);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.setLineDash([]);
    // Inner 100% direct fist core line
    ctx.beginPath();
    ctx.arc(px, py, ph.punchCoreRange || 235, angle - ha, angle + ha);
    ctx.strokeStyle = '#FFE600';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (u.type === 'kame_beam') {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillStyle = cancelled ? 'rgba(255,59,48,0.25)' : 'rgba(0,212,255,0.2)';
    ctx.fillRect(0, -ph.beamWidth / 2, 760, ph.beamWidth);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 7]);
    ctx.strokeRect(0, -ph.beamWidth / 2, 760, ph.beamWidth);
    ctx.setLineDash([]);
    ctx.restore();
  } else if (u.type === 'meteor_drop') {
    ctx.beginPath();
    ctx.arc(aimX, aimY, ph.meteorRadius, 0, Math.PI * 2);
    ctx.fillStyle = cancelled ? 'rgba(255,59,48,0.26)' : 'rgba(255,107,0,0.2)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    const r = u.type === 'shrine_domain' ? ph.domainRadius : u.type === 'the_world' ? ph.stopRadius : ph.awakenPulseRadius;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = cancelled ? 'rgba(255,59,48,0.25)' : 'rgba(255,230,0,0.16)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/**
 * Anime Signature Dash/Melee VFX 1: ONE-PUNCH "SERIOUS PUNCH" GIANT RED GLOVED COMIC FIST + MEGA CONE SHOCKWAVE!
 */
export function drawComicSeriousPunch(ctx, ef) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
  const progress = 1 - alpha;
  const angle = ef.angle != null ? ef.angle : Math.atan2(ef.ey - ef.sy, ef.ex - ef.sx);
  const dist = ef.length || Math.hypot(ef.ex - ef.sx, ef.ey - ef.sy);

  ctx.save();
  ctx.globalAlpha = clamp(alpha * 1.45, 0, 1);
  ctx.translate(ef.sx, ef.sy);
  ctx.rotate(angle);

  if (ef.coneHalfAngle) {
    // === MEGA CONE HALF-ARENA SERIOUS PUNCH ULTIMATE!! ===
    const ha = ef.coneHalfAngle;
    const coneLen = dist * (0.65 + progress * 0.42);
    // Colossal expanding red-white shockwave cone
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, coneLen, -ha, ha);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 42, 42, 0.26)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.stroke();

    // Inner bright white atmospheric tear cone!
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.arc(0, 0, coneLen * 0.92, -ha * 0.68, ha * 0.68);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.fill();
    ctx.strokeStyle = '#FF3B30';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Violent comic speed-lines ripping across the cone!
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.9;
    for (let i = -4; i <= 4; i++) {
      const a = (i / 4.5) * ha;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 48, Math.sin(a) * 48);
      ctx.lineTo(Math.cos(a) * (coneLen * (0.82 + (Math.abs(i) % 2) * 0.16)), Math.sin(a) * (coneLen * (0.82 + (Math.abs(i) % 2) * 0.16)));
      ctx.stroke();
    }

    // THREE GIANT EXPANDING SONIC MACH RINGS!
    for (let r = 0; r < 3; r++) {
      const rx = 110 + r * (coneLen * 0.28) + progress * 65;
      const ry = Math.tan(ha) * rx * 0.88;
      ctx.beginPath();
      ctx.ellipse(rx, 0, 22 + r * 6, Math.max(46, ry), 0, 0, Math.PI * 2);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = r === 0 ? COMIC_PALETTE.yellow : '#FFFFFF';
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }

    // TWIN CURLED WHITE ATMOSPHERIC CLOUD WAVES peeling off both flanks of the Mega Serious Punch!
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.9;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(60, side * 24);
      ctx.quadraticCurveTo(coneLen * 0.42, side * (Math.tan(ha) * coneLen * 0.58 + 26), coneLen * 0.96, side * (Math.tan(ha) * coneLen * 1.04));
      ctx.quadraticCurveTo(coneLen * 0.58, side * (Math.tan(ha) * coneLen * 0.44), 60, side * 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // COLOSSAL RED-GLOVED IRON FIST scaling up rapidly (1.9x -> 4.6x) through the core!
    const fistScale = (1.9 + Math.min(1, progress * 3.2) * 2.7) * (0.9 + alpha * 0.16);
    const fistX = Math.min(230, dist * 0.32) + progress * 48;
    ctx.save();
    ctx.translate(fistX, 0);
    drawComicFistShape(ctx, fistScale, '#FF2A2A', '#FFFFFF');
    ctx.restore();

    ctx.restore();
    return;
  }

  // Standard Dash Serious Punch (regular skill)
  const coneLen = dist + 130 + progress * 55;
  const coneHalfW = 48 + progress * 34;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(coneLen, -coneHalfW);
  ctx.lineTo(coneLen + 26, 0);
  ctx.lineTo(coneLen, coneHalfW);
  ctx.lineTo(0, 14);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 59, 48, 0.24)';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(coneLen - 12, 0);
  ctx.moveTo(24, -18); ctx.lineTo(coneLen - 28, -coneHalfW * 0.65);
  ctx.moveTo(24, 18); ctx.lineTo(coneLen - 28, coneHalfW * 0.65);
  ctx.stroke();

  for (let r = 0; r < 2; r++) {
    const rx = dist * (0.45 + r * 0.45) + progress * 30;
    ctx.beginPath();
    ctx.ellipse(rx, 0, 14, 34 + r * 18 + progress * 16, 0, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.strokeStyle = r === 0 ? COMIC_PALETTE.yellow : '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const fistX = dist + 18 + progress * 22;
  ctx.save();
  ctx.translate(fistX, 0);
  drawComicFistShape(ctx, 2.75 * (0.85 + alpha * 0.25), '#FF2A2A', '#FFFFFF');
  ctx.restore();
  ctx.restore();
}

/**
 * Anime Signature Dash VFX 2: THUNDER BREATHING ("霹靂居合一閃")
 * Origin crouch arcs & crack + sleek black-outlined white-core lightning beam + hovering 0.25s slash wire bursting on Iaido hit!
 */
export function drawComicThunderDash(ctx, ef, elapsed = 0) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
  const progress = 1 - alpha;
  const mainCol = ef.chroma ? resolveChromaColor(ef.chroma, COMIC_PALETTE.yellow, elapsed, 0) : COMIC_PALETTE.yellow;
  const accentCol = ef.chroma ? resolveChromaAccent(ef.chroma, '#00D4FF', elapsed, 1) : '#00D4FF';
  const dx = ef.ex - ef.sx;
  const dy = ef.ey - ef.sy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const segs = 7;

  ctx.save();
  ctx.globalAlpha = clamp(alpha * 1.35, 0, 1);
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'round';

  // Origin crouch lightning ring & ground crack rays
  if (progress < 0.6) {
    ctx.save();
    ctx.translate(ef.sx, ef.sy);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.8;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 14 + progress * 22, 0, Math.PI * 2);
    ctx.strokeStyle = mainCol;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }

  // Hovering glowing thin Iaido slash wire along path -> bursts wide near climax!
  const burstPhase = ef.iaidoBurst ? clamp(1 - ef.life / 0.12, 0, 1) : 0;
  ctx.beginPath();
  ctx.moveTo(ef.sx, ef.sy);
  ctx.lineTo(ef.ex, ef.ey);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.6 + burstPhase * 8;
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5 + burstPhase * 4.5;
  ctx.stroke();

  const drawBolt = (seedOffset, amp, width, strokeColor) => {
    ctx.beginPath();
    ctx.moveTo(ef.sx, ef.sy);
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const side = (i % 2 === 0 ? 1 : -1) * amp * (0.65 + 0.4 * Math.sin(seedOffset + i * 2.1));
      ctx.lineTo(ef.sx + dx * t + nx * side, ef.sy + dy * t + ny * side);
    }
    ctx.lineTo(ef.ex, ef.ey);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  drawBolt(1, 18, 6.2, COMIC_PALETTE.ink);
  drawBolt(1, 18, 3.6, mainCol);
  drawBolt(1, 18, 1.6, '#FFFFFF');
  drawBolt(3.4, 26, 1.7, accentCol);
  ctx.restore();
}

/**
 * Anime Signature Dash VFX 3: INSTANT TRANSMISSION ("瞬間移動")
 * Origin 4-pt star + 100ms ultra-thin jagged connector line + double-layer B&W/chroma concentric destination ripples!
 */
export function drawComicInstantTp(ctx, ef, elapsed = 0) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
  const progress = 1 - alpha;
  const mainCol = ef.chroma ? resolveChromaColor(ef.chroma, ef.color || '#FFE600', elapsed, 0) : (ef.color || '#FFE600');
  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Origin 4-point compressed flash star
  ctx.save();
  ctx.translate(ef.sx, ef.sy);
  const sRad = 22 * alpha;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? sRad : sRad * 0.25;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // 2. Ultra-thin 100ms jagged spatial connector line (only during first ~0.11s)
  if (progress < 0.42) {
    const dx = ef.ex - ef.sx;
    const dy = ef.ey - ef.sy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    ctx.beginPath();
    ctx.moveTo(ef.sx, ef.sy);
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const off = (i % 2 === 0 ? 1 : -1) * 9;
      ctx.lineTo(ef.sx + dx * t + nx * off, ef.sy + dy * t + ny * off);
    }
    ctx.lineTo(ef.ex, ef.ey);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = mainCol;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // 3. Destination Double-Layer B&W + Chroma Concentric Spatial Ripples!
  ctx.translate(ef.ex, ef.ey);
  ctx.beginPath();
  ctx.arc(0, 0, 14 + progress * 38, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 10 + progress * 28, 0, Math.PI * 2);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 6 + progress * 18, 0, Math.PI * 2);
  ctx.strokeStyle = mainCol;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

/**
 * Anime Signature Ninja Smoke Puff ("POOF!" white OR dark comic explosion smoke!)
 */
export function drawComicSmokePuff(ctx, ef) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
  const progress = 1 - alpha;
  const dark = Boolean(ef.dark);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(ef.x, ef.y);

  const puffs = [
    [0, 0, 20],
    [-15, -7, 14],
    [15, -6, 15],
    [-11, 10, 13],
    [13, 9, 14],
    [0, -14, 12],
  ];
  const expand = 0.72 + progress * 0.75;
  ctx.fillStyle = dark ? '#2A2825' : '#FFFDF9';
  ctx.strokeStyle = dark ? '#FFFDF9' : COMIC_PALETTE.ink;
  ctx.lineWidth = 1.8;
  puffs.forEach(([px, py, pr]) => {
    ctx.beginPath();
    ctx.arc(px * expand, py * expand, pr * (0.88 + progress * 0.3), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();
}

/**
 * Anime Signature Hazard Zone: MALEVOLENT SHRINE DOMAIN with live crimson "解/捌" slashing lines!
 */
export function drawComicShrineZone(ctx, hz, elapsed = 0) {
  const alpha = clamp(hz.life / Math.min(0.5, hz.maxLife), 0, 1) * 0.88;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(hz.x, hz.y);

  // Dark crimson cursed domain floor + Translucent Hand-Drawn Crimson-Black Torii Shrine Silhouette!
  ctx.beginPath();
  ctx.arc(0, 0, hz.radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20, 8, 16, 0.24)';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Translucent Comic Torii Gate landmark behind center (never blocks fighters!)
  ctx.save();
  ctx.globalAlpha = alpha * 0.36;
  const ts = Math.min(72, hz.radius * 0.38);
  ctx.fillStyle = '#FF1E6E';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.2;
  // Top curved kasagi beam
  ctx.beginPath();
  ctx.moveTo(-ts, -ts * 0.55);
  ctx.quadraticCurveTo(0, -ts * 0.35, ts, -ts * 0.55);
  ctx.lineTo(ts * 0.92, -ts * 0.36);
  ctx.quadraticCurveTo(0, -ts * 0.18, -ts * 0.92, -ts * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cross tie beam & twin pillars
  ctx.fillRect(-ts * 0.72, -ts * 0.14, ts * 1.44, ts * 0.12);
  ctx.strokeRect(-ts * 0.72, -ts * 0.14, ts * 1.44, ts * 0.12);
  ctx.fillRect(-ts * 0.54, -ts * 0.35, ts * 0.14, ts * 0.92);
  ctx.strokeRect(-ts * 0.54, -ts * 0.35, ts * 0.14, ts * 0.92);
  ctx.fillRect(ts * 0.4, -ts * 0.35, ts * 0.14, ts * 0.92);
  ctx.strokeRect(ts * 0.4, -ts * 0.35, ts * 0.14, ts * 0.92);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(0, 0, hz.radius * 0.86, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.enemyPink;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([10, 6]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Flashing crisscrossing "解/捌" anime slash cuts inside the domain!
  const step = Math.floor(elapsed * 11);
  for (let i = 0; i < 5; i++) {
    const h = Math.sin((step + i * 17) * 12.9898) * 43758.5453;
    const rand1 = h - Math.floor(h);
    const rand2 = ((h * 7.13) % 1 + 1) % 1;
    const ang = rand1 * Math.PI * 2;
    const cx = (rand2 - 0.5) * hz.radius * 1.1;
    const cy = (rand1 - 0.5) * hz.radius * 1.1;
    const slLen = 28 + (i % 3) * 14;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-slLen, 0); ctx.lineTo(slLen, 0);
    ctx.stroke();
    ctx.strokeStyle = i % 2 === 0 ? COMIC_PALETTE.enemyPink : '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Anime Signature Crater Scorch: ONE-PUNCH TABLE FLIP RADIAL GROUND FISSURES + ROCK DEBRIS!
 */
export function drawComicTableCrater(ctx, sc) {
  const alpha = clamp(sc.life / sc.maxLife, 0, 1) * 0.82;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(sc.x, sc.y);

  // Impact dust circle
  ctx.beginPath();
  ctx.arc(0, 0, sc.r * 0.82, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(17, 17, 17, 0.14)';
  ctx.fill();

  // 8 jagged comic floor crack lines radiating outward
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (sc.seed || 0);
    const r1 = sc.r * 0.35;
    const r2 = sc.r * (0.85 + (i % 3) * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a + 0.12) * r1, Math.sin(a + 0.12) * r1);
    ctx.lineTo(Math.cos(a - 0.08) * r2, Math.sin(a - 0.08) * r2);
    ctx.stroke();
  }

  // Scattered polygonal rock chunks around crater rim
  ctx.fillStyle = '#B8B2A6';
  ctx.lineWidth = 2.2;
  for (let c = 0; c < 6; c++) {
    const a = (c / 6) * Math.PI * 2 + 0.3;
    const d = sc.r * (0.55 + (c % 2) * 0.22);
    ctx.save();
    ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
    ctx.rotate(a);
    ctx.fillRect(-6, -4, 12, 8);
    ctx.strokeRect(-6, -4, 12, 8);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Anime & Street Signature Fighter Shield/Body Auras:
 * - infinity_barrier: Rotating Hexagonal Gojo Infinity Forcefield!
 * - thunder_aura: Crackling Golden Lightning Arcs around Fighter!
 * - hero_cape: Fluttering Pure-White Comic Hero Cape + Golden Invincible Gleam!
 * - boombox_barrier: Animated Pulsing Soundwave Equalizer Ring + Bass Ripples!
 * - riot_wall: Front-Mounted Curved Tactical Riot Shield with Tinted Visor & Hazard Trim!
 */
export function drawComicFighterAura(ctx, x, y, radius, fxStyle, angle = 0, elapsed = 0) {
  if (!fxStyle) return;

  ctx.save();
  ctx.translate(x, y);

  if (fxStyle === 'infinity_barrier') {
    const r = radius + 14;
    ctx.rotate(elapsed * 1.4);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 212, 255, 0.14)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.3;
    ctx.stroke();
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Inner counter-rotating cyan ring
    ctx.rotate(-elapsed * 3.2);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (fxStyle === 'thunder_aura') {
    const r = radius + 12;
    for (let b = 0; b < 4; b++) {
      const baseA = elapsed * 5 + (b * Math.PI) / 2;
      ctx.beginPath();
      for (let s = 0; s <= 4; s++) {
        const a = baseA + s * 0.22;
        const rr = r + (s % 2 === 0 ? 5 : -4);
        if (s === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.3;
      ctx.stroke();
      ctx.strokeStyle = COMIC_PALETTE.yellow;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  } else if (fxStyle === 'hero_cape') {
    // Fluttering Pure-White Comic Hero Cape behind fighter!
    const backA = angle + Math.PI;
    const wave = Math.sin(elapsed * 14) * 7;
    ctx.save();
    ctx.rotate(backA);
    ctx.beginPath();
    ctx.moveTo(6, -13);
    ctx.quadraticCurveTo(26, -20 + wave * 0.5, 44, -15 + wave);
    ctx.lineTo(38, 0 + wave * 0.6);
    ctx.lineTo(44, 15 + wave);
    ctx.quadraticCurveTo(26, 20 + wave * 0.5, 6, 13);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.9;
    ctx.stroke();
    ctx.restore();

    // Golden invincible aura ring
    ctx.beginPath();
    ctx.arc(0, 0, radius + 11, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.yellow;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([9, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (fxStyle === 'boombox_barrier') {
    // 反彈電音罩: Dancing radial audio equalizer bars + crisp pulsing bass wave rings!
    const baseR = radius + 11;
    const bars = 12;
    const pulseWave = (elapsed * 2.2) % 1;
    // Expanding fine bass ripple
    ctx.beginPath();
    ctx.arc(0, 0, baseR + pulseWave * 16, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 212, 255, ${(1 - pulseWave) * 0.7})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Inner bass dome ring
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.9;
    ctx.stroke();
    ctx.strokeStyle = COMIC_PALETTE.cyan;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 12 Animated EQ soundwave bars around circumference
    const eqColors = [COMIC_PALETTE.cyan, COMIC_PALETTE.lime, COMIC_PALETTE.yellow, COMIC_PALETTE.enemyPink];
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < bars; i++) {
      const a = (i / bars) * Math.PI * 2 + elapsed * 1.1;
      const h = 4 + Math.abs(Math.sin(elapsed * 14 + i * 1.35)) * 8.5;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = eqColors[i % eqColors.length];
      ctx.fillRect(baseR + 1, -2.4, h, 4.8);
      ctx.strokeRect(baseR + 1, -2.4, h, 4.8);
      ctx.restore();
    }
  } else if (fxStyle === 'riot_wall') {
    // 硬派防爆牆: Curved front-facing tactical riot shield with tinted glass visor & yellow hazard edge!
    const sr = radius + 12;
    ctx.rotate(angle);
    // Heavy curved riot shield arc slab
    ctx.beginPath();
    ctx.arc(0, 0, sr + 5, -0.92, 0.92);
    ctx.arc(0, 0, sr - 4, 0.92, -0.92, true);
    ctx.closePath();
    ctx.fillStyle = '#1E3A8A';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Yellow hazard tips at top & bottom corners of riot shield
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(0, 0, sr + 4.5, s > 0 ? 0.65 : -0.9, s > 0 ? 0.9 : -0.65);
      ctx.arc(0, 0, sr - 3.5, s > 0 ? 0.9 : -0.65, s > 0 ? 0.65 : -0.9, true);
      ctx.closePath();
      ctx.fillStyle = COMIC_PALETTE.yellow;
      ctx.fill();
      ctx.stroke();
    }

    // Cyan ballistic viewport visor slit + diagonal glass gleam
    ctx.beginPath();
    ctx.arc(0, 0, sr + 3, -0.42, 0.42);
    ctx.arc(0, 0, sr - 2, 0.42, -0.42, true);
    ctx.closePath();
    ctx.fillStyle = '#7DD3FC';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Fine white glass glint
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, sr + 0.5, -0.26, 0.14);
    ctx.stroke();

    // Subtle secondary rear energy rim
    ctx.beginPath();
    ctx.arc(0, 0, radius + 9, 1.05, Math.PI * 2 - 1.05);
    ctx.strokeStyle = 'rgba(29, 91, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

/**
 * ULTIMATE VFX 1: Blazing Super-Saiyan Golden Awakening Flame Aura around Fighter!
 */
export function drawUltAwakenAura(ctx, x, y, radius, elapsed = 0) {
  ctx.save();
  ctx.translate(x, y);

  // Outer jagged comic golden flame crown
  const spikes = 14;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 + elapsed * 3.2;
    const pulse = Math.sin(elapsed * 20 + i * 1.7) * 5;
    const r = i % 2 === 0 ? radius + 22 + pulse : radius + 8;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 230, 0, 0.32)';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.strokeStyle = COMIC_PALETTE.yellow;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Rising golden ki sparks + Super-Saiyan blue-white jagged lightning arcs + 4 levitating orbiting pebbles!
  for (let s = 0; s < 5; s++) {
    const phase = (elapsed * 2.4 + s * 0.2) % 1;
    const sx = Math.cos(s * 2.1 + elapsed) * (radius + 10);
    const sy = 16 - phase * 52;
    ctx.fillStyle = s % 2 === 0 ? '#FFFFFF' : COMIC_PALETTE.yellow;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.4;
    ctx.fillRect(sx - 2.5, sy - 5.5, 5, 11);
    ctx.strokeRect(sx - 2.5, sy - 5.5, 5, 11);
  }
  // Crackling blue-white Super Saiyan lightning arcs
  ctx.strokeStyle = '#00D4FF';
  ctx.lineWidth = 1.8;
  for (let b = 0; b < 2; b++) {
    const ba = elapsed * 8 + b * Math.PI;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ba) * (radius + 6), Math.sin(ba) * (radius + 6));
    ctx.lineTo(Math.cos(ba + 0.35) * (radius + 20), Math.sin(ba + 0.35) * (radius + 20));
    ctx.lineTo(Math.cos(ba + 0.7) * (radius + 12), Math.sin(ba + 0.7) * (radius + 12));
    ctx.stroke();
  }
  // 4 Levitating orbiting street pebbles around awakened fighter's feet!
  ctx.fillStyle = '#B8B2A6';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.5;
  for (let p = 0; p < 4; p++) {
    const pa = elapsed * 3.4 + (p * Math.PI) / 2;
    const px = Math.cos(pa) * (radius + 19);
    const py = Math.sin(pa) * (radius + 9) - 4 + Math.sin(elapsed * 9 + p) * 3;
    ctx.fillRect(px - 3, py - 2.5, 6, 5);
    ctx.strokeRect(px - 3, py - 2.5, 6, 5);
  }
  ctx.restore();
}

/**
 * Towering Vertical Golden Comic Light Pillar shooting off top of viewport when Super Awaken triggers!
 */
export function drawAwakenPillarFx(ctx, ef) {
  const alpha = clamp(ef.life / Math.max(0.01, ef.maxLife), 0, 1);
  const w = (36 + (1 - alpha) * 44) * alpha;
  ctx.save();
  ctx.globalAlpha = clamp(alpha * 1.25, 0, 1);
  ctx.translate(ef.x, ef.y);

  // Towering golden beam shooting off top of screen
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillRect(-w * 0.62, -920, w * 1.24, 940);
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.fillRect(-w * 0.5, -920, w, 940);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-w * 0.24, -920, w * 0.48, 940);

  // Ground impact shockwave ring
  ctx.beginPath();
  ctx.ellipse(0, 8, 28 + (1 - alpha) * 85, 14 + (1 - alpha) * 36, 0, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = COMIC_PALETTE.yellow;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

/**
 * ULTIMATE VFX 2: Falling Giant Flaming Comic Meteor ("天礙震星")!
 */
export function drawUltMeteor(ctx, m, elapsed = 0) {
  const progress = clamp(1 - m.timer / Math.max(0.01, m.duration), 0, 1);
  // Ground warning halftone telegraph circle
  drawComicHalftoneTelegraph(ctx, m.tx, m.ty, m.radius, progress);

  // Rapidly expanding ominous overhead shadow + bouncing ground pebbles jumping inside impact zone!
  ctx.save();
  ctx.fillStyle = `rgba(17, 17, 17, ${0.18 + progress * 0.34})`;
  ctx.beginPath();
  ctx.ellipse(m.tx, m.ty, m.radius * (0.18 + progress * 0.78), m.radius * (0.1 + progress * 0.42), 0, 0, Math.PI * 2);
  ctx.fill();

  // Trembling bouncing pebbles jumping off pavement as meteor approaches!
  ctx.fillStyle = '#B8B2A6';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.4;
  for (let k = 0; k < 5; k++) {
    const a = k * 1.28 + 0.3;
    const d = m.radius * (0.25 + (k % 3) * 0.22);
    const hop = Math.abs(Math.sin(elapsed * 20 + k * 1.9)) * (5 + progress * 10);
    ctx.fillRect(m.tx + Math.cos(a) * d - 3, m.ty + Math.sin(a) * d - hop - 2, 6, 4.5);
    ctx.strokeRect(m.tx + Math.cos(a) * d - 3, m.ty + Math.sin(a) * d - hop - 2, 6, 4.5);
  }

  // Meteor descending from upper-right sky with high-altitude air-break cloud rings!
  const skyHeight = (1 - progress * progress) * 460;
  const mx = m.tx + skyHeight * 0.38;
  const my = m.ty - skyHeight;
  const r = Math.max(32, m.radius * 0.42);

  // Cloud-break ring along trajectory
  if (progress > 0.22) {
    ctx.save();
    ctx.translate(m.tx + 210 * 0.38, m.ty - 210);
    ctx.rotate(-0.36);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * (1.05 + progress * 0.55), r * 0.28, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  ctx.translate(mx, my);

  // Blazing reentry comic flame tail pointing back toward sky
  ctx.save();
  ctx.rotate(-0.36);
  ctx.beginPath();
  ctx.moveTo(-r * 0.85, 0);
  ctx.lineTo(0, -r * 3.1 - Math.sin(elapsed * 32) * 14);
  ctx.lineTo(r * 0.85, 0);
  ctx.closePath();
  ctx.fillStyle = '#FF6B00';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-r * 0.48, 0);
  ctx.lineTo(0, -r * 2.1);
  ctx.lineTo(r * 0.48, 0);
  ctx.closePath();
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.fill();
  ctx.restore();

  // Giant jagged rocky meteor core
  ctx.beginPath();
  const pts = 9;
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2 + elapsed * 3;
    const rad = r * (0.86 + (i % 3) * 0.08);
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = '#4A3B32';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Glowing molten magma cracks inside meteor
  ctx.strokeStyle = '#FF6B00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r * 0.45, -r * 0.2); ctx.lineTo(0, 0); ctx.lineTo(r * 0.4, r * 0.3);
  ctx.moveTo(0, 0); ctx.lineTo(r * 0.25, -r * 0.4);
  ctx.stroke();
  ctx.restore();
}

/**
 * ULTIMATE VFX 3: FULL-SCREEN SUPER FLASH BACKGROUND TAKEOVER + GIANT HERO BUST CUT-IN!!
 * Takes over the entire screen with bespoke anime manga backdrops, dramatic radial speedlines,
 * and a massive zoomed-in 7-layer Avatar Bust Cut-In!
 */
export function drawComicUltCutIn(ctx, w, h, cutIn) {
  if (!cutIn || cutIn.timer <= 0) return;
  const p = clamp(1 - cutIn.timer / Math.max(0.01, cutIn.maxTimer), 0, 1);
  const slideIn = Math.min(1, p * 6.5);
  const fadeOut = p > 0.72 ? clamp((1 - p) / 0.28, 0, 1) : 1;
  const takeoverAlpha = p < 0.56 ? 0.88 : clamp((0.76 - p) / 0.2, 0, 0.88);
  const uType = cutIn.ultType || 'kame_beam';

  ctx.save();

  // PHASE 1: FULL-SCREEN BACKGROUND TAKEOVER (Bespoke Manga Scene per Ultimate!)
  if (takeoverAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = takeoverAlpha;
    if (uType === 'serious_punch') {
      // Pure blinding white manga page + massive crimson "必殺" stamp + dense black speedlines!
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.strokeStyle = '#111111';
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2 + p * 0.6;
        ctx.lineWidth = i % 3 === 0 ? 5 : 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 160, Math.sin(a) * 160);
        ctx.lineTo(Math.cos(a) * Math.max(w, h), Math.sin(a) * Math.max(w, h));
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 42, 42, 0.2)';
      ctx.font = '900 220px Impact, "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('必殺', 0, 10);
      ctx.restore();
    } else if (uType === 'shrine_domain') {
      // Blood-crimson cursed shrine sky + crisscrossing black Malevolent Shrine slash web!
      ctx.fillStyle = '#24050E';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FF1E6E';
      ctx.lineWidth = 4;
      for (let i = 0; i < 16; i++) {
        const x1 = ((i * 173) % w);
        ctx.beginPath();
        ctx.moveTo(x1 - 180, 0);
        ctx.lineTo(x1 + 260, h);
        ctx.stroke();
      }
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 8;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (i / 8) * h + 30);
        ctx.lineTo(w, ((7 - i) / 8) * h - 30);
        ctx.stroke();
      }
    } else if (uType === 'the_world') {
      // Inverted Golden-Black Giant Roman-Numeral Clockwork Gears!
      ctx.fillStyle = '#14110A';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-p * 1.4);
      ctx.strokeStyle = '#FFE600';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      ctx.fillStyle = '#FFE600';
      ctx.font = '900 32px Impact, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.fillText(romans[i], Math.cos(a) * Math.min(w, h) * 0.38, Math.sin(a) * Math.min(w, h) * 0.38);
      }
      ctx.restore();
    } else if (uType === 'meteor_drop') {
      // Blazing magma-orange apocalyptic sky + jagged falling black comet streaks!
      ctx.fillStyle = '#2B0F05';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FF6B00';
      ctx.lineWidth = 9;
      for (let i = 0; i < 12; i++) {
        const x = (i / 11) * (w + 260) - 80;
        ctx.beginPath();
        ctx.moveTo(x + 240, -20);
        ctx.lineTo(x - 160, h + 20);
        ctx.stroke();
      }
    } else if (uType === 'super_awaken') {
      // Electric golden-lime Saiyan lightning storm!
      ctx.fillStyle = '#181A06';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFE600';
      ctx.lineWidth = 6;
      for (let i = 0; i < 10; i++) {
        const bx = (i / 9) * w;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + (i % 2 === 0 ? 45 : -45), h * 0.35);
        ctx.lineTo(bx + (i % 2 === 0 ? -35 : 35), h * 0.7);
        ctx.lineTo(bx, h);
        ctx.stroke();
      }
    } else {
      // Kamehameha: Blazing cyan-white hyperspace speedlines!
      ctx.fillStyle = '#061B38';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#00D4FF';
      for (let i = 0; i < 24; i++) {
        const y = (i / 24) * h;
        ctx.lineWidth = i % 3 === 0 ? 7 : 3;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // PHASE 2: GIANT TORN MANGA PANEL WITH 3.3x HERO AVATAR BUST UP-CLOSE!
  const bandH = 152;
  const bandY = Math.round(h * 0.5 - bandH / 2);
  ctx.globalAlpha = fadeOut;
  ctx.translate(0, bandY);
  ctx.rotate(-0.035);

  const stripX = -(1 - slideIn) * w;
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillRect(stripX - 60, -10, w + 120, bandH + 20);
  ctx.fillStyle = cutIn.color || COMIC_PALETTE.yellow;
  ctx.fillRect(stripX - 60, 0, w + 120, bandH);

  // Diagonal comic accent stripe inside panel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(stripX + ((i * 210 + p * 900) % (w + 220)) - 110, 10 + i * 15, 175, 6);
  }

  // GIANT HERO BUST (Avatar zoomed in 3.3x with fierce attack expression + aura ring!)
  const avX = stripX + Math.round(w * 0.25);
  const avY = bandH / 2;
  ctx.save();
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(avX, avY, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner comic starburst behind avatar bust
  ctx.translate(avX, avY);
  const bustScale = 1 + Math.sin(p * Math.PI) * 0.08;
  ctx.scale(bustScale, bustScale);
  const bustAvatar = uType === 'serious_punch'
    ? { ...(cutIn.avatar || {}), eyes: 'sharp', mouth: 'flat' }
    : cutIn.avatar;
  drawAvatar(ctx, bustAvatar, { radius: 56, expression: 'attack', time: p });
  ctx.restore();

  // Colossal Bold Manga Title + Caster Tag
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '900 18px "Bangers", "Anton", Impact, "Arial Black", "Noto Sans TC", sans-serif';
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillText(`ULTIMATE OVERDRIVE // ${cutIn.casterName || 'PLAYER'}`, avX + 90, bandH * 0.25);

  ctx.font = '900 54px Impact, "Arial Black", "Noto Sans TC", sans-serif';
  ctx.lineJoin = 'round';
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillText(cutIn.title, avX + 94, bandH * 0.66 + 6);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.strokeText(cutIn.title, avX + 88, bandH * 0.66);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(cutIn.title, avX + 88, bandH * 0.66);

  ctx.restore();
}

/**
 * ULTIMATE TELEGRAPH: 0.45s-0.50s High-Contrast Warning Lane (Kamehameha) OR Mega Expanding Cone (Serious Punch)!
 */
export function drawComicUltLineTelegraph(ctx, ut, elapsed = 0) {
  const progress = clamp(1 - ut.timer / Math.max(0.01, ut.duration), 0, 1);
  const len = ut.length;
  ctx.save();
  ctx.translate(ut.sx, ut.sy);
  ctx.rotate(ut.angle);

  if (ut.ultType === 'serious_punch' && ut.coneHalfAngle) {
    // MEGA CONE HALFTONE WARNING SECTOR!
    const ha = ut.coneHalfAngle;
    const pats = getComicPatterns(ctx);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, len, -ha, ha);
    ctx.closePath();
    ctx.fillStyle = `rgba(255, 30, 110, ${0.14 + progress * 0.22})`;
    ctx.fill();

    // Expanding halftone dot fill inside cone
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, len * (0.25 + progress * 0.75), -ha, ha);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = progress > 0.6 ? pats.halftoneRedDense : pats.halftoneRed;
    ctx.fillRect(0, -len, len, len * 2);
    ctx.restore();

    // Bold dashed ink-red perimeter
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, len, -ha, ha);
    ctx.closePath();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 10]);
    ctx.stroke();
    ctx.strokeStyle = '#FF3B30';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Core 100% direct-fist killzone arc (0..235px)
    const coreR = ut.coreRange || 235;
    ctx.beginPath();
    ctx.arc(0, 0, coreR, -ha, ha);
    ctx.strokeStyle = '#FFE600';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Pulsing giant red charge fist aura at caster!
    const orbR = 18 + progress * 28 + Math.sin(elapsed * 42) * 4;
    ctx.beginPath();
    ctx.arc(18, 0, orbR, 0, Math.PI * 2);
    ctx.fillStyle = '#FF3B30';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(18, 0, orbR * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();
    return;
  }

  const w = ut.width;
  ctx.fillStyle = `rgba(255, 30, 110, ${0.14 + progress * 0.24})`;
  ctx.fillRect(0, -w * 0.5, len, w);

  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 8]);
  ctx.strokeRect(0, -w * 0.5, len, w);
  ctx.strokeStyle = COMIC_PALETTE.enemyPink;
  ctx.lineWidth = 2;
  ctx.strokeRect(0, -w * 0.5, len, w);
  ctx.setLineDash([]);

  const fillH = w * progress * 0.72;
  ctx.fillStyle = 'rgba(0, 212, 255, 0.36)';
  ctx.fillRect(0, -fillH / 2, len, fillH);

  const orbR = 14 + progress * 22 + Math.sin(elapsed * 40) * 3;
  ctx.beginPath();
  ctx.arc(16, 0, orbR, 0, Math.PI * 2);
  ctx.fillStyle = '#00D4FF';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(16, 0, orbR * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
}

/**
 * KING OF THE HILL ("熱區搶點"): Center Graffiti Capture Zone with live Comic Progress Ring!
 */
export function drawComicKothZone(ctx, koth, elapsed = 0) {
  if (!koth || !koth.enabled) return;
  const { x, y, radius, holderId, holderName, holderColor, contested, topProgress, playerProgress, timeLeft, overtime } = koth;
  ctx.save();
  ctx.translate(x, y);

  // Floor fill tint
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = contested
    ? 'rgba(255, 230, 0, 0.24)'
    : holderId
    ? 'rgba(29, 91, 255, 0.14)'
    : 'rgba(17, 17, 17, 0.06)';
  ctx.fill();

  // Outer inked comic ring
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.setLineDash([18, 10]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Progress arc around rim (0..100%)
  const pct = clamp((topProgress || 0) / 100, 0, 1);
  if (pct > 0.005) {
    ctx.beginPath();
    ctx.arc(0, 0, radius - 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.strokeStyle = contested ? COMIC_PALETTE.yellow : holderColor || COMIC_PALETTE.playerBlue;
    ctx.lineWidth = 8;
    ctx.stroke();
  }

  // Center crown/flag badge + live status text + 90s clock
  ctx.font = '900 14px Impact, "Arial Black", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const clockStr = overtime ? ' · OVERTIME!' : typeof timeLeft === 'number' ? ` · ${Math.max(0, Math.ceil(timeLeft))}s` : '';
  const label = contested
    ? `CONTESTED! 爭奪中${clockStr}`
    : holderName
    ? `ZONE // ${holderName} ${Math.floor(topProgress || 0)}%${clockStr}`
    : `HOT ZONE 0%${clockStr}`;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.strokeText(label, 0, -radius - 14);
  ctx.fillStyle = contested || overtime ? '#FF1E6E' : COMIC_PALETTE.ink;
  ctx.fillText(label, 0, -radius - 14);

  if (playerProgress > 0 && !contested && holderId !== 'player') {
    ctx.font = '900 11px "Noto Sans TC", sans-serif';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.strokeText(`我方進度 ${Math.floor(playerProgress)}%`, 0, radius + 16);
    ctx.fillStyle = COMIC_PALETTE.playerBlue;
    ctx.fillText(`我方進度 ${Math.floor(playerProgress)}%`, 0, radius + 16);
  }

  // Subtle spinning crosshair star in center
  ctx.rotate(elapsed * 0.8);
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.18)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-16, 0); ctx.lineTo(16, 0);
  ctx.moveTo(0, -16); ctx.lineTo(0, 16);
  ctx.stroke();
  ctx.restore();
}

/**
 * PLAYER-ONLY COMIC COMBO COUNTER HUD (Pure Feel-Good Feedback — Zero Damage Multiplier!)
 * Tiers: 2-4 (Yellow), 5-9 (Lime + NICE!), 10-19 (Hot Pink + RAMPAGE!), 20+ (Animated Rainbow + UNSTOPPABLE!)
 */
export function drawPlayerComboHud(ctx, w, h, combo, elapsed = 0) {
  if (!combo || combo.count < 2 || combo.timer <= 0) return;
  const count = combo.count;
  const pct = clamp(combo.timer / Math.max(0.1, combo.maxTimer || 3.0), 0, 1);
  const pop = 1 + (combo.pop || 0) * 0.28;

  let bg = COMIC_PALETTE.yellow;
  let textCol = COMIC_PALETTE.ink;
  let tag = '';
  let borderCol = COMIC_PALETTE.ink;

  if (count >= 20) {
    const hue = Math.floor((elapsed * 220) % 360);
    bg = `hsl(${hue}, 96%, 56%)`;
    borderCol = `hsl(${(hue + 140) % 360}, 96%, 45%)`;
    textCol = '#FFFFFF';
    tag = 'UNSTOPPABLE!';
  } else if (count >= 10) {
    bg = COMIC_PALETTE.enemyPink;
    textCol = '#FFFFFF';
    tag = 'RAMPAGE!';
  } else if (count >= 5) {
    bg = COMIC_PALETTE.lime;
    textCol = COMIC_PALETTE.ink;
    tag = 'NICE!';
  }

  const bx = w - 120;
  const by = Math.min(h - 210, Math.max(168, Math.round(h * 0.42)));

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(-0.07);
  ctx.scale(pop, pop);

  const cardW = 166;
  const cardH = tag ? 72 : 56;
  const x0 = -cardW / 2;
  const y0 = -cardH / 2;

  // Hard offset shadow
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillRect(x0 + 5, y0 + 5, cardW, cardH);

  // Main slanted badge box
  ctx.fillStyle = bg;
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.fillRect(x0, y0, cardW, cardH);
  ctx.strokeRect(x0, y0, cardW, cardH);

  if (count >= 20) {
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x0 + 3, y0 + 3, cardW - 6, cardH - 6);
  }

  // Tier Tagline
  if (tag) {
    ctx.font = '900 11.5px "Bangers", "Anton", Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = textCol === '#FFFFFF' ? '#FFE600' : COMIC_PALETTE.ink;
    ctx.fillText(tag, 0, y0 + 13);
  }

  // Big bold HIT counter
  ctx.font = '900 28px "Bangers", "Anton", Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (textCol === '#FFFFFF') {
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.strokeText(`${count} HIT!`, 0, tag ? y0 + 38 : y0 + 23);
  }
  ctx.fillStyle = textCol;
  ctx.fillText(`${count} HIT!`, 0, tag ? y0 + 38 : y0 + 23);

  // Smooth depleting 3.0s combo timer bar
  const barX = x0 + 10;
  const barY = y0 + cardH - 13;
  const barW = cardW - 20;
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillRect(barX, barY, barW, 7);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * pct), 5);
  ctx.restore();
}

// =========================================================================
// PERSISTENT-FADE BATTLEFIELD DECALS (MAX 80) + OBSTACLE DAMAGE CRACKS
// =========================================================================
export const MAX_BATTLEFIELD_DECALS = 80;

export function pushDecal(decals, entry) {
  if (!Array.isArray(decals)) return;
  if (decals.length >= MAX_BATTLEFIELD_DECALS) {
    decals.shift();
  }
  decals.push(entry);
}

/**
 * Ejects 1-2 tiny brass/ink shell casings sideways when firing projectile skills.
 * Casings hop & roll for ~0.45s, then rest on the street floor and gently fade out.
 */
export function spawnShellCasings(decals, x, y, aimAngle, count = 1) {
  if (!Array.isArray(decals)) return;
  const n = Math.min(2, Math.max(1, count));
  for (let i = 0; i < n; i++) {
    const ejectAngle = aimAngle + (Math.PI * 0.52 + (Math.random() - 0.5) * 0.55) * (Math.random() < 0.8 ? 1 : -1);
    const spd = 85 + Math.random() * 85;
    pushDecal(decals, {
      kind: 'casing',
      x: x + Math.cos(ejectAngle) * 10,
      y: y + Math.sin(ejectAngle) * 10,
      vx: Math.cos(ejectAngle) * spd,
      vy: Math.sin(ejectAngle) * spd,
      z: 8 + Math.random() * 5,
      vz: 45 + Math.random() * 35,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 18,
      color: i % 2 === 0 ? '#FFE600' : '#FFAD33',
      life: 5.5,
      maxLife: 5.5,
    });
  }
}

/**
 * Stamps curved dual tire-drift tracks (for 四連街頭漂移) or straight skids!
 */
export function spawnDashSkids(decals, sx, sy, ex, ey, curveAmp = 0) {
  if (!Array.isArray(decals)) return;
  pushDecal(decals, {
    kind: 'skid',
    sx,
    sy,
    ex,
    ey,
    curveAmp,
    life: 4.8,
    maxLife: 4.8,
  });
}

/**
 * Stamps a colorful street paint splat decal (when 跳跳塗鴉彈 bounces on pavement!).
 */
export function spawnPaintSplat(decals, x, y, color = '#FF1E6E', radius = 14) {
  if (!Array.isArray(decals)) return;
  pushDecal(decals, {
    kind: 'paint_splat',
    x,
    y,
    r: radius,
    color,
    seed: Math.random() * 6,
    life: 5.2,
    maxLife: 5.2,
  });
}

/**
 * Stamps a circular ground scratch ring (for 360° Whirlwind Melee spin!).
 */
export function spawnWhirlwindScratch(decals, x, y, radius = 84) {
  if (!Array.isArray(decals)) return;
  pushDecal(decals, {
    kind: 'whirl_scratch',
    x,
    y,
    r: radius,
    life: 4.2,
    maxLife: 4.2,
  });
}

/**
 * Stamps a translucent comic water puddle decal (for Water Breath Stage 3 "生生流轉"!).
 */
export function spawnWaterPuddle(decals, x, y, radius = 32) {
  if (!Array.isArray(decals)) return;
  pushDecal(decals, {
    kind: 'water_puddle',
    x,
    y,
    r: radius,
    seed: Math.random() * 6,
    life: 3.4,
    maxLife: 3.4,
  });
}

/**
 * Stamps crisscrossing sword-cut etch marks on the floor inside Malevolent Shrine Domain!
 */
export function spawnShrineCutDecal(decals, x, y, angle = 0, len = 26) {
  if (!Array.isArray(decals)) return;
  pushDecal(decals, {
    kind: 'shrine_cut',
    x,
    y,
    angle,
    len,
    life: 4.6,
    maxLife: 4.6,
  });
}

/**
 * Stamps a bold comic blast crater + ink fracture cracks on grenade / explosion impact.
 */
export function spawnBlastCrater(decals, x, y, radius, tint = '#111111') {
  if (!Array.isArray(decals)) return;
  const r = clamp(radius * 0.72, 22, 74);
  const rays = [];
  const rayCount = 7;
  for (let i = 0; i < rayCount; i++) {
    const a = (Math.PI * 2 * i) / rayCount + (Math.random() - 0.5) * 0.35;
    rays.push({ a, len: r * (0.68 + Math.random() * 0.42), kink: (Math.random() - 0.5) * 0.32 });
  }
  pushDecal(decals, {
    kind: 'crater',
    x,
    y,
    r,
    tint,
    rays,
    life: 7.0,
    maxLife: 7.0,
  });
}

export function updateBattlefieldDecals(decals, dt) {
  if (!Array.isArray(decals)) return;
  for (let i = decals.length - 1; i >= 0; i--) {
    const d = decals[i];
    d.life -= dt;
    if (d.life <= 0) {
      decals.splice(i, 1);
      continue;
    }
    if (d.kind === 'casing' && (Math.abs(d.vx) > 2 || Math.abs(d.vy) > 2 || d.z > 0.1)) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.vrot * dt;
      d.vz -= 340 * dt;
      d.z += d.vz * dt;
      if (d.z <= 0) {
        d.z = 0;
        d.vz = Math.abs(d.vz) > 28 ? -d.vz * 0.38 : 0;
        d.vx *= 0.62;
        d.vy *= 0.62;
        d.vrot *= 0.55;
      }
      d.vx *= Math.pow(0.18, dt);
      d.vy *= Math.pow(0.18, dt);
      d.vrot *= Math.pow(0.15, dt);
    }
  }
}

export function drawBattlefieldDecals(ctx, decals) {
  if (!Array.isArray(decals) || decals.length === 0) return;
  ctx.save();
  for (const d of decals) {
    const fade = clamp(d.life / Math.min(1.8, d.maxLife), 0, 1);
    if (d.kind === 'skid') {
      const ang = Math.atan2(d.ey - d.sy, d.ex - d.sx);
      const nx = -Math.sin(ang) * 7.5;
      const ny = Math.cos(ang) * 7.5;
      const mx = (d.sx + d.ex) * 0.5 + (-Math.sin(ang)) * (d.curveAmp || 0);
      const my = (d.sy + d.ey) * 0.5 + (Math.cos(ang)) * (d.curveAmp || 0);
      ctx.save();
      ctx.globalAlpha = fade * 0.38;
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([12, 5]);
      ctx.beginPath();
      if (d.curveAmp) {
        ctx.moveTo(d.sx + nx, d.sy + ny);
        ctx.quadraticCurveTo(mx + nx, my + ny, d.ex + nx, d.ey + ny);
        ctx.moveTo(d.sx - nx, d.sy - ny);
        ctx.quadraticCurveTo(mx - nx, my - ny, d.ex - nx, d.ey - ny);
      } else {
        ctx.moveTo(d.sx + nx, d.sy + ny);
        ctx.lineTo(d.ex + nx, d.ey + ny);
        ctx.moveTo(d.sx - nx, d.sy - ny);
        ctx.lineTo(d.ex - nx, d.ey - ny);
      }
      ctx.stroke();
      ctx.restore();
    } else if (d.kind === 'paint_splat') {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.globalAlpha = fade * 0.62;
      ctx.fillStyle = d.color || '#FF1E6E';
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + (d.seed || 0);
        const rr = d.r * (i % 2 === 0 ? 1.05 : 0.62);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (d.kind === 'whirl_scratch') {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.globalAlpha = fade * 0.34;
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, d.r * 0.86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, d.r * 0.62, 0.4, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
    } else if (d.kind === 'water_puddle') {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.globalAlpha = fade * 0.5;
      ctx.fillStyle = '#00D4FF';
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, d.r * 1.1, d.r * 0.65, d.seed || 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(-d.r * 0.32, -d.r * 0.14, d.r * 0.28, d.r * 0.14, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (d.kind === 'shrine_cut') {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle || 0);
      ctx.globalAlpha = fade * 0.45;
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-d.len, 0);
      ctx.lineTo(d.len, 0);
      ctx.stroke();
      ctx.restore();
    } else if (d.kind === 'crater') {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.globalAlpha = fade * 0.42;
      // Outer soot ring
      ctx.fillStyle = '#2B2825';
      ctx.beginPath();
      ctx.ellipse(0, 0, d.r * 0.72, d.r * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
      // Jagged comic crack rays
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const ray of d.rays || []) {
        const mx = Math.cos(ray.a + ray.kink) * ray.len * 0.52;
        const my = Math.sin(ray.a + ray.kink) * ray.len * 0.52;
        const ex = Math.cos(ray.a) * ray.len;
        const ey = Math.sin(ray.a) * ray.len;
        ctx.moveTo(0, 0);
        ctx.lineTo(mx, my);
        ctx.lineTo(ex, ey);
      }
      ctx.stroke();
      // Inner rough graffiti ring
      ctx.strokeStyle = d.tint || COMIC_PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, d.r * 0.44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (d.kind === 'casing') {
      ctx.save();
      ctx.globalAlpha = fade * 0.92;
      ctx.translate(d.x, d.y - (d.z || 0));
      ctx.rotate(d.rot);
      ctx.fillStyle = d.color || '#FFE600';
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 1.6;
      ctx.fillRect(-3.6, -1.7, 7.2, 3.4);
      ctx.strokeRect(-3.6, -1.7, 7.2, 3.4);
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Adds purely visual shake & procedural ink crack branches to a hit obstacle (zero hitbox change!).
 */
export function damageObstacleVisual(obs, hitX, hitY) {
  if (!obs) return;
  obs.shakeTimer = 0.14;
  if (!Array.isArray(obs.cracks)) obs.cracks = [];
  if (obs.cracks.length >= 5) return;
  const cx = clamp(hitX - obs.x, 8, Math.max(10, obs.w - 8));
  const cy = clamp(hitY - obs.y, 8, Math.max(10, obs.h - 16));
  const branches = [];
  const bCount = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < bCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const len = 10 + Math.random() * 16;
    const midA = a + (Math.random() - 0.5) * 0.65;
    branches.push({
      mx: clamp(cx + Math.cos(midA) * len * 0.52, 3, obs.w - 3),
      my: clamp(cy + Math.sin(midA) * len * 0.52, 3, Math.max(6, obs.h - 12)),
      ex: clamp(cx + Math.cos(a) * len, 3, obs.w - 3),
      ey: clamp(cy + Math.sin(a) * len, 3, Math.max(6, obs.h - 12)),
    });
  }
  obs.cracks.push({ cx, cy, branches });
}

export function drawObstacleDamageCracks(ctx, obs) {
  if (!obs || !Array.isArray(obs.cracks) || obs.cracks.length === 0) return;
  ctx.save();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const cr of obs.cracks) {
    ctx.beginPath();
    for (const b of cr.branches) {
      ctx.moveTo(obs.x + cr.cx, obs.y + cr.cy);
      ctx.lineTo(obs.x + b.mx, obs.y + b.my);
      ctx.lineTo(obs.x + b.ex, obs.y + b.ey);
    }
    ctx.stroke();
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.arc(obs.x + cr.cx, obs.y + cr.cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ===== 8 NEW BESPOKE COMIC VFX FOR OVERHAULED SKILL MECHANICS =====

/**
 * 1. Deployable Physical Riot Barricade Wall (`riot_wall`)
 */
export function drawRiotWallFx(ctx, w, elapsed = 0) {
  const halfW = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) * 0.5 || 48;
  const hpRatio = clamp((w.hp || 0) / Math.max(1, w.maxHp || 100), 0, 1);
  const fade = clamp((w.life || 1) / 0.35, 0, 1);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(w.x, w.y);
  ctx.rotate((w.angle || 0) + Math.PI / 2);

  // Hard comic drop shadow
  ctx.fillStyle = COMIC_PALETTE.shadow;
  ctx.beginPath();
  ctx.roundRect(-halfW + 4, -7 + 4, halfW * 2, 16, 4);
  ctx.fill();

  // Main riot shield metal plate
  ctx.fillStyle = (w.flash || 0) > 0 ? '#FFFFFF' : (w.color || '#1D5BFF');
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-halfW, -8, halfW * 2, 16, 4);
  ctx.fill();
  ctx.stroke();

  // Armored view-slit + hazard yellow stripes
  ctx.fillStyle = '#E0F7FF';
  ctx.fillRect(-halfW * 0.52, -4, halfW * 1.04, 4.5);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-halfW * 0.52, -4, halfW * 1.04, 4.5);

  ctx.fillStyle = '#FFE600';
  ctx.fillRect(-halfW + 5, 3, halfW * 2 - 10, 3);

  // Visual cracks when damaged
  if (hpRatio < 0.7) {
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-12, -7); ctx.lineTo(-4, 0); ctx.lineTo(-10, 7);
    if (hpRatio < 0.4) {
      ctx.moveTo(14, -7); ctx.lineTo(6, 1); ctx.lineTo(16, 7);
    }
    ctx.stroke();
  }

  // Mini HP bar above wall
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillRect(-24, -15, 48, 5);
  ctx.fillStyle = hpRatio > 0.4 ? '#00D4FF' : '#FF1E6E';
  ctx.fillRect(-23, -14, Math.round(46 * hpRatio), 3);
  ctx.restore();
}

/**
 * 2. Street Hologram Decoy (`skate_slide`)
 */
export function drawDecoyCloneFx(ctx, dec, elapsed = 0, avatar = null) {
  const fade = clamp((dec.life || 0) / Math.min(0.45, dec.maxLife || 1.4), 0, 1);
  const flicker = 0.68 + Math.sin(elapsed * 28) * 0.14;
  ctx.save();
  ctx.globalAlpha = fade * flicker;
  ctx.translate(dec.x, dec.y);

  // Cyan dashed holo ring
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 212, 255, 0.18)';
  ctx.fill();
  ctx.strokeStyle = '#00D4FF';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  drawAvatar(ctx, avatar, {
    radius: 20,
    flipX: Math.cos(dec.angle || 0) < 0,
    expression: 'victory',
    time: elapsed,
  });

  // Mini "DECOY" pill
  ctx.globalAlpha = fade;
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.beginPath();
  ctx.roundRect(-20, -34, 40, 13, 4);
  ctx.fill();
  ctx.fillStyle = '#00D4FF';
  ctx.font = '800 9px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DECOY', 0, -27.5);
  ctx.restore();
}

/**
 * 3. Glossy Comic Oil Slick Puddle (`street_drift` 4th segment)
 */
export function drawOilSlickFx(ctx, oil, elapsed = 0) {
  const fade = clamp((oil.life || 0) / Math.min(0.6, oil.maxLife || 3.2), 0, 1);
  ctx.save();
  ctx.globalAlpha = fade * 0.88;
  ctx.translate(oil.x, oil.y);
  ctx.beginPath();
  ctx.ellipse(0, 0, oil.radius, oil.radius * 0.72, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#18181F';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Comic rainbow oil sheen arcs
  ctx.strokeStyle = '#00D4FF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-oil.radius * 0.22, -oil.radius * 0.14, oil.radius * 0.36, oil.radius * 0.16, -0.25, 0, Math.PI);
  ctx.stroke();
  ctx.strokeStyle = '#FF1E6E';
  ctx.beginPath();
  ctx.ellipse(oil.radius * 0.2, oil.radius * 0.14, oil.radius * 0.3, oil.radius * 0.12, 0.35, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * 4. Rolling Spiked Iron Wrecking Ball (`wrecking_ball`)
 */
export function drawRollingWreckingBallFx(ctx, rb, elapsed = 0) {
  const r = rb.radius || 22;
  const spin = elapsed * 14;
  ctx.save();
  ctx.translate(rb.x, rb.y);

  // Dust speed trail behind ball
  const backA = (rb.angle || 0) + Math.PI;
  for (let i = 1; i <= 3; i++) {
    ctx.fillStyle = 'rgba(201, 194, 182, 0.55)';
    ctx.beginPath();
    ctx.arc(Math.cos(backA) * (r * 0.85 * i), Math.sin(backA) * (r * 0.85 * i), r * (0.45 - i * 0.08), 0, Math.PI * 2);
    ctx.fill();
  }

  // Hard shadow
  ctx.fillStyle = COMIC_PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(4, r * 0.65, r * 0.95, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rotating spikes
  ctx.save();
  ctx.rotate(spin);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.fillStyle = i % 2 === 0 ? '#FF6B00' : '#FFE600';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.18) * (r * 0.86), Math.sin(a - 0.18) * (r * 0.86));
    ctx.lineTo(Math.cos(a) * (r * 1.38), Math.sin(a) * (r * 1.38));
    ctx.lineTo(Math.cos(a + 0.18) * (r * 0.86), Math.sin(a + 0.18) * (r * 0.86));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Heavy iron sphere body
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = '#374151';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Rivet band + highlight
  ctx.fillStyle = '#9CA3AF';
  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.28, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/**
 * 5. Forward Table-Flip Seismic Concrete Wave (`table_flip`)
 */
export function drawTableFlipWaveFx(ctx, ef) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
  const prog = 1 - alpha;
  const r = (ef.radius || 170) * (0.45 + prog * 0.6);
  ctx.save();
  ctx.globalAlpha = clamp(alpha * 1.4, 0, 1);
  ctx.translate(ef.x, ef.y);
  ctx.rotate(ef.angle || 0);

  // Expanding orange/white seismic ground fan
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r, -0.96, 0.96);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 107, 0, 0.24)';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Flying concrete slabs surging outward across the 110° fan!
  const slabCount = 7;
  for (let i = 0; i < slabCount; i++) {
    const a = -0.82 + (1.64 * i) / (slabCount - 1);
    const dist = r * (0.52 + (i % 2) * 0.28);
    const sx = Math.cos(a) * dist;
    const sy = Math.sin(a) * dist;
    const lift = Math.sin(prog * Math.PI) * 18;
    ctx.save();
    ctx.translate(sx, sy - lift);
    ctx.rotate(a + prog * 1.6 * (i % 2 === 0 ? 1 : -1));
    ctx.fillStyle = i % 2 === 0 ? '#D6CFC2' : '#FFE600';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, -7); ctx.lineTo(10, -9); ctx.lineTo(13, 6); ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * 6. Embedded Explosive Steel Nails sticking out of hit target (`nail_gun`)
 */
export function drawEmbeddedNailsFx(ctx, x, y, radius, nailData, elapsed = 0) {
  const count = nailData?.stacks || 0;
  if (count <= 0) return;
  const blink = Math.sin(elapsed * 32) > 0;
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < count; i++) {
    const a = -Math.PI * 0.78 + i * 0.75;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = '#E5E7EB';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(radius - 3, -2, 13, 4, 1);
    ctx.fill();
    ctx.stroke();
    // Blinking hot orange explosive nail head!
    ctx.fillStyle = blink ? '#FF1E6E' : '#FFE600';
    ctx.beginPath();
    ctx.arc(radius + 11, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * 7. Shadow Imitation Root Tendrils (`shadow_bind`)
 */
export function drawShadowRootFx(ctx, x, y, radius, elapsed = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.ellipse(0, 6, radius + 12, radius * 0.65, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(17, 17, 17, 0.78)';
  ctx.fill();
  ctx.strokeStyle = '#1D5BFF';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Grasping jagged ink shadow claws gripping the target's ankles
  const pulse = Math.sin(elapsed * 16) * 2;
  ctx.fillStyle = '#111111';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + elapsed * 0.6;
    const rx = Math.cos(a) * (radius + 2);
    const ry = Math.sin(a) * (radius * 0.6 + 4);
    ctx.beginPath();
    ctx.moveTo(rx * 1.35, ry * 1.35);
    ctx.lineTo(rx * 0.45, ry * 0.45 - 6 + pulse);
    ctx.lineTo(rx * 0.85, ry * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * 8. Heroic Super Armor Aura (`hero_cape` — immune to KB/pull/CC!)
 */
export function drawSuperArmorAuraFx(ctx, x, y, radius, elapsed = 0) {
  const pulse = 1 + Math.sin(elapsed * 14) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, (radius + 11) * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3.8;
  ctx.stroke();
  ctx.strokeStyle = '#FFE600';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Crisp gold "霸體" micro-pill overhead
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.beginPath();
  ctx.roundRect(-16, -radius - 22, 32, 13, 4);
  ctx.fill();
  ctx.fillStyle = '#FFE600';
  ctx.font = '800 9.5px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('霸體', 0, -radius - 15.5);
  ctx.restore();
}


