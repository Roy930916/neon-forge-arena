// comicFx.js — Offscreen Halftone/Hatching Pattern Cache + Hi-Fi Rush / Spider-Verse Cel-Shaded Canvas 2D Primitives

import { clamp } from './balance.js';
import { drawAvatar } from './avatar.js';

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

  cached = { halftoneRed, halftoneRedDense, halftoneCyan, hatchDanger, hazardStripe, paperDots };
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

  // Subtle cached paper dots
  ctx.fillStyle = pats.paperDots;
  ctx.fillRect(0, 0, w, h);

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
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Bold dashed Black + Red outer perimeter
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.stroke();
  ctx.strokeStyle = COMIC_PALETTE.enemyPink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/**
 * Line Telegraph for heavy beams/dashes (bold ink + pink striped corridor)
 */
export function drawComicLineTelegraph(ctx, sx, sy, tx, ty, width, progress) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = width * 2 + 5;
  ctx.globalAlpha = 0.25 + progress * 0.3;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();

  ctx.strokeStyle = COMIC_PALETTE.enemyPink;
  ctx.lineWidth = Math.max(4, width * 2 * progress);
  ctx.globalAlpha = 0.35 + progress * 0.45;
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
  ctx.lineWidth = 4;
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
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'miter';
  ctx.stroke();

  // Inner bright yellow / white core starburst
  ctx.scale(0.58, 0.58);
  ctx.fillStyle = alpha > 0.5 ? COMIC_PALETTE.white : COMIC_PALETTE.yellow;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3;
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

  drawZigRing(rBase, 9, COMIC_PALETTE.ink, 7);
  drawZigRing(rBase, 9, color, 3.5);
  drawZigRing(rBase * 0.72, 6, COMIC_PALETTE.ink, 5);
  drawZigRing(rBase * 0.72, 6, COMIC_PALETTE.white, 2.2);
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
export function drawComicMuzzleFlash(ctx, mf) {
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

  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.scale(0.55, 0.55);
  ctx.fillStyle = COMIC_PALETTE.white;
  ctx.fill();
  ctx.restore();
}

/**
 * Dash Speed Lines + Crescent Slash Blade (when damaging) OR Hollow Dashed Mobility Trail
 */
export function drawComicDashTrail(ctx, ef) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
  const angle = Math.atan2(ef.ey - ef.sy, ef.ex - ef.sx);
  const dist = Math.hypot(ef.ex - ef.sx, ef.ey - ef.sy);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(ef.sx, ef.sy);
  ctx.rotate(angle);

  // Crisp parallel comic speed lines along dash path
  const lineCount = ef.pure ? 4 : 5;
  for (let i = 0; i < lineCount; i++) {
    const offY = ((i / (lineCount - 1)) - 0.5) * (ef.pure ? 34 : ef.width * 1.35);
    const startX = (i % 2) * 18;
    ctx.strokeStyle = i % 2 === 0 ? COMIC_PALETTE.ink : COMIC_PALETTE.cyan;
    ctx.lineWidth = i % 2 === 0 ? 2.5 : 3;
    ctx.beginPath();
    ctx.moveTo(startX, offY);
    ctx.lineTo(dist - 8, offY);
    ctx.stroke();
  }

  // Damaging Dash: Bold Crescent Comic Blade Arc with black ink border & bright white core!
  if (!ef.pure) {
    const arcR = Math.max(28, ef.width * 1.1);
    ctx.save();
    ctx.translate(dist * 0.68, 0);
    ctx.beginPath();
    ctx.arc(0, 0, arcR, -1.15, 1.15);
    ctx.arc(-arcR * 0.42, 0, arcR * 0.92, 0.95, -0.95, true);
    ctx.closePath();
    ctx.fillStyle = ef.color;
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.5;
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
 * Chromatic Aberration Dash Ghost (Spider-Verse Cyan + Hot Pink offset hard-outline silhouettes!)
 */
export function drawComicChromaticGhost(ctx, ai, drawShapeFn) {
  const alpha = clamp((ai.life / ai.maxLife) * 0.52, 0, 0.52);
  ctx.save();
  ctx.globalAlpha = alpha;
  // Cyan left-up offset ghost
  drawShapeFn(ctx, ai.x - 5, ai.y - 3, ai.angle, COMIC_PALETTE.cyan, { hollow: ai.pure, ghost: true });
  // Hot-pink right-down offset ghost
  drawShapeFn(ctx, ai.x + 5, ai.y + 3, ai.angle, COMIC_PALETTE.enemyPink, { hollow: ai.pure, ghost: true });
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
  if (pt.shape === 'diamond') {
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
  ctx.lineWidth = 2;
  ctx.stroke();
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
    ctx.roundRect(-bw / 2 + 3, -bh / 2 - 4 + 3, bw, bh, 4);
    ctx.fill();
    ctx.fillStyle = ft.bg || COMIC_PALETTE.yellow;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2 - 4, bw, bh, 4);
    ctx.fill();
    ctx.stroke();

    ctx.font = `900 ${ft.size}px Impact, "Arial Black", "Noto Sans TC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillText(ft.text, 0, -3);
  } else {
    ctx.font = `900 ${ft.size}px Impact, "Arial Black", "Noto Sans TC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Solid hard offset shadow
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillText(ft.text, 3, 3);

    // 3.5px ink outline + vibrant fill
    ctx.lineJoin = 'round';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4;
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
    ctx.beginPath();
    if (isWhirl) {
      ctx.arc(px, py, r, 0, Math.PI * 2);
    } else {
      ctx.moveTo(px, py);
      ctx.arc(px, py, r, angle - ph.meleeArc / 2, angle + ph.meleeArc / 2);
      ctx.closePath();
    }
    ctx.fillStyle = 'rgba(255, 230, 0, 0.22)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.stroke();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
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
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(-gap - len, 0); ctx.lineTo(-gap, 0);
  ctx.moveTo(gap, 0); ctx.lineTo(gap + len, 0);
  ctx.moveTo(0, -gap - len); ctx.lineTo(0, -gap);
  ctx.moveTo(0, gap); ctx.lineTo(0, gap + len);
  ctx.stroke();

  // Inner bright color strokes
  ctx.strokeStyle = rejected ? COMIC_PALETTE.enemyPink : COMIC_PALETTE.yellow;
  ctx.lineWidth = 2;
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
  ctx.lineWidth = 5.5;
  ctx.stroke();
  ctx.strokeStyle = COMIC_PALETTE.enemyPink;
  ctx.lineWidth = 2.8;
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

  // Bold lightning bolt symbol
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.font = '900 16px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚡', 0, 1);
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

  // Rippling Kamehameha shockwave rings along beam shaft!
  const ringCount = isKame ? 4 : 2;
  for (let i = 0; i < ringCount; i++) {
    const t = ((i / ringCount) + progress * 1.6) % 1;
    const rx = 28 + t * Math.max(40, len - 40);
    ctx.beginPath();
    ctx.ellipse(rx, 0, w * 0.26, w * 0.88, 0, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Blazing rounded beam head at tip
  ctx.beginPath();
  ctx.arc(len, 0, w * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Origin twin-hand blast sphere + aura ring
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.96, 0, Math.PI * 2);
  ctx.fillStyle = isKame ? '#00D4FF' : ef.color;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 4;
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
  ctx.lineWidth = 3.2;
  ctx.setLineDash([12, 8]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inward-pulling gravity chevrons
  ctx.save();
  ctx.rotate(-elapsed * 5.2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3;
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
  ctx.lineWidth = 3.5;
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

  // Inverted comic golden-negative dome tint
  ctx.beginPath();
  ctx.arc(0, 0, curR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 230, 0, 0.19)';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  // Clockwork outer gear teeth!
  const teeth = 16;
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillRect(curR - 4, -6, 11, 12);
    ctx.strokeRect(curR - 4, -6, 11, 12);
    ctx.restore();
  }

  // Inner golden clock dial ring
  ctx.beginPath();
  ctx.arc(0, 0, curR * 0.84, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.yellow;
  ctx.lineWidth = 2.8;
  ctx.setLineDash([14, 7]);
  ctx.stroke();
  ctx.setLineDash([]);

  // 12 clock ticks + Roman-style heavy markers at 12/3/6/9
  ctx.strokeStyle = COMIC_PALETTE.ink;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const major = i % 3 === 0;
    ctx.lineWidth = major ? 4 : 2.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (curR - (major ? 22 : 14)), Math.sin(a) * (curR - (major ? 22 : 14)));
    ctx.lineTo(Math.cos(a) * (curR - 4), Math.sin(a) * (curR - 4));
    ctx.stroke();
  }

  // Frozen Giant Comic Clock Hands (tick once on start then freeze dead!)
  const freezeAngle = -Math.PI / 2 + Math.min(0.45, progress * 2.2);
  ctx.lineCap = 'round';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(freezeAngle) * curR * 0.56, Math.sin(freezeAngle) * curR * 0.56);
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(freezeAngle * 0.4 + 1.1) * curR * 0.36, Math.sin(freezeAngle * 0.4 + 1.1) * curR * 0.36);
  ctx.stroke();
  ctx.strokeStyle = COMIC_PALETTE.yellow;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Center clock pin
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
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
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-len, 0); ctx.lineTo(len, 0);
    ctx.stroke();
    ctx.strokeStyle = progress > 0.65 ? COMIC_PALETTE.yellow : '#FFFFFF';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
}

/**
 * Helper: Draws a crisp Comic Cel-Shaded Fist oriented along +X
 */
function drawComicFistShape(ctx, scale, mainColor, cuffColor = '#FFE600') {
  ctx.save();
  ctx.scale(scale, scale);

  // Speed streaks behind fist
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-22, -7); ctx.lineTo(-10, -7);
  ctx.moveTo(-26, 0); ctx.lineTo(-11, 0);
  ctx.moveTo(-22, 7); ctx.lineTo(-10, 7);
  ctx.stroke();

  // Wrist cuff
  ctx.fillStyle = cuffColor;
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-14, -7.5, 9, 15, 3);
  ctx.fill();
  ctx.stroke();

  // Main fist body (chunky heroic glove)
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.roundRect(-6, -10.5, 19, 21, 5.5);
  ctx.fill();
  ctx.stroke();

  // 4 segmented knuckles along front right edge
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2;
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    ctx.moveTo(4, k * 5.2);
    ctx.lineTo(13, k * 5.2);
    ctx.stroke();
  }

  // Folded thumb on top/side
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.roundRect(-3, 5.5, 11, 6.2, 3);
  ctx.fill();
  ctx.stroke();

  // Bright comic cel highlight on upper knuckles
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-2, -8, 10, 3.6, 2);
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
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-elapsed * 8.5 + 1.05);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.38, r * 0.56, 0, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = '#FF1E6E';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();

    // Core purple sphere with hard ink border & dark abyss core
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#9B4DFF';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.2;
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
    ctx.lineWidth = 2.6;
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
    const scale = Math.max(0.88, (pr.radius || 10) / 10);
    drawComicFistShape(ctx, scale, isStand ? '#00D4FF' : '#9B4DFF', '#FFE600');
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
  const arcH = Math.sin(t * Math.PI) * (fx === 'log_bomb' ? 16 : fx === 'spirit_bomb' ? 115 : 88);

  ctx.save();
  // Ground shadow
  ctx.fillStyle = COMIC_PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(x, y, 16 * (1 - arcH / 260), 8 * (1 - arcH / 260), 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y - arcH);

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
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -8); ctx.lineTo(8, 8);
    ctx.moveTo(8, -8); ctx.lineTo(-8, 8);
    ctx.stroke();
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
  if (fx !== 'stand_spirit' && fx !== 'shadow_clone') return false;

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
    const bob = Math.sin(elapsed * 18 + (m.x || 0) * 0.1) * 2.5;
    const facingLeft = Math.cos(m.angle || 0) < 0;
    ctx.save();
    ctx.translate(m.x, m.y + bob);

    // Shadow
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(3, 14, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cyan ninja chakra clone aura ring
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 212, 255, 0.18)';
    ctx.fill();
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw REAL mini copy of the Owner's Avatar!
    ctx.globalAlpha = 0.92;
    drawAvatar(ctx, ownerAvatar, {
      radius: 15,
      flipX: facingLeft,
      expression: 'attack',
      flash: m.flash > 0 ? 1 : 0,
      time: elapsed,
    });
    ctx.globalAlpha = 1;

    // Tiny explosive seal tag on clone forehead/chest when charging!
    const hpPct = clamp(m.hp / Math.max(1, m.maxHp), 0, 1);
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillRect(-14, -25, 28, 5);
    ctx.fillStyle = COMIC_PALETTE.yellow;
    ctx.fillRect(-13, -24, 26 * hpPct, 3);
    ctx.restore();
    return true;
  }

  return false;
}

/**
 * Anime Signature Dash/Melee VFX 1: ONE-PUNCH "SERIOUS PUNCH" GIANT RED GLOVED COMIC FIST + SHOCKWAVE CONE!
 */
export function drawComicSeriousPunch(ctx, ef) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
  const progress = 1 - alpha;
  const angle = Math.atan2(ef.ey - ef.sy, ef.ex - ef.sx);
  const dist = Math.hypot(ef.ex - ef.sx, ef.ey - ef.sy);

  ctx.save();
  ctx.globalAlpha = clamp(alpha * 1.4, 0, 1);
  ctx.translate(ef.sx, ef.sy);
  ctx.rotate(angle);

  // Massive wind-pressure shockwave cone blasting way past the punch!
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
  ctx.lineWidth = 4;
  ctx.stroke();

  // Inner white-yellow sonic boom streaks
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(coneLen - 12, 0);
  ctx.moveTo(24, -18); ctx.lineTo(coneLen - 28, -coneHalfW * 0.65);
  ctx.moveTo(24, 18); ctx.lineTo(coneLen - 28, coneHalfW * 0.65);
  ctx.stroke();

  // Twin expanding sonic shock rings!
  for (let r = 0; r < 2; r++) {
    const rx = dist * (0.45 + r * 0.45) + progress * 30;
    ctx.beginPath();
    ctx.ellipse(rx, 0, 14, 34 + r * 18 + progress * 16, 0, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = r === 0 ? COMIC_PALETTE.yellow : '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  // GIANT HEROIC RED-GLOVED COMIC FIST at impact head!
  const fistX = dist + 18 + progress * 22;
  ctx.save();
  ctx.translate(fistX, 0);
  drawComicFistShape(ctx, 2.75 * (0.85 + alpha * 0.25), '#FF2A2A', '#FFFFFF');
  ctx.restore();

  ctx.restore();
}

/**
 * Anime Signature Dash VFX 2: THUNDER BREATHING ZIGZAG LIGHTNING BOLT ("霹靂一閃")!
 */
export function drawComicThunderDash(ctx, ef) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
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

  drawBolt(1, 20, 14, COMIC_PALETTE.ink);
  drawBolt(1, 20, 8.5, COMIC_PALETTE.yellow);
  drawBolt(1, 20, 3.2, '#FFFFFF');
  drawBolt(3.4, 28, 3.4, '#00D4FF');
  ctx.restore();
}

/**
 * Anime Signature Dash VFX 3: INSTANT TRANSMISSION TELEPORT FLASH!
 */
export function drawComicInstantTp(ctx, ef) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
  const progress = 1 - alpha;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Origin fading ripple ring
  ctx.beginPath();
  ctx.arc(ef.sx, ef.sy, 16 + progress * 34, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = '#00D4FF';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Sharp teleport warp line
  ctx.beginPath();
  ctx.moveTo(ef.sx, ef.sy);
  ctx.lineTo(ef.ex, ef.ey);
  ctx.strokeStyle = COMIC_PALETTE.yellow;
  ctx.lineWidth = 4 * alpha;
  ctx.setLineDash([12, 8]);
  ctx.stroke();
  ctx.setLineDash([]);

  // 8-point comic flash star at arrival!
  ctx.translate(ef.ex, ef.ey);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? 44 * alpha : 12 * alpha;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = COMIC_PALETTE.yellow;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/**
 * Anime Signature Ninja Smoke Puff ("POOF!" for Substitution Log & Shadow Clones!)
 */
export function drawComicSmokePuff(ctx, ef) {
  const alpha = clamp(ef.life / ef.maxLife, 0, 1);
  const progress = 1 - alpha;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(ef.x, ef.y);

  const puffs = [
    [0, 0, 22],
    [-16, -8, 15],
    [16, -7, 16],
    [-12, 11, 14],
    [14, 10, 15],
    [0, -15, 13],
  ];
  const expand = 0.75 + progress * 0.7;
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.6;
  puffs.forEach(([px, py, pr]) => {
    ctx.beginPath();
    ctx.arc(px * expand, py * expand, pr * (0.9 + progress * 0.3), 0, Math.PI * 2);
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

  // Dark crimson cursed domain floor
  ctx.beginPath();
  ctx.arc(0, 0, hz.radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20, 8, 16, 0.24)';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, hz.radius * 0.86, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.enemyPink;
  ctx.lineWidth = 2.5;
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
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-slLen, 0); ctx.lineTo(slLen, 0);
    ctx.stroke();
    ctx.strokeStyle = i % 2 === 0 ? COMIC_PALETTE.enemyPink : '#FFFFFF';
    ctx.lineWidth = 2.4;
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
 * Anime Signature Fighter Shield/Body Auras:
 * - infinity_barrier: Rotating Hexagonal Gojo Infinity Forcefield!
 * - thunder_aura: Crackling Golden Lightning Arcs around Fighter!
 * - hero_cape: Fluttering Pure-White Comic Hero Cape + Golden Invincible Gleam!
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
    ctx.fillStyle = 'rgba(0, 212, 255, 0.16)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Inner counter-rotating cyan ring
    ctx.rotate(-elapsed * 3.2);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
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
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.strokeStyle = COMIC_PALETTE.yellow;
      ctx.lineWidth = 2.2;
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
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();

    // Golden invincible aura ring
    ctx.beginPath();
    ctx.arc(0, 0, radius + 11, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.yellow;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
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
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.strokeStyle = COMIC_PALETTE.yellow;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Rising golden ki sparks
  for (let s = 0; s < 5; s++) {
    const phase = (elapsed * 2.4 + s * 0.2) % 1;
    const sx = Math.cos(s * 2.1 + elapsed) * (radius + 10);
    const sy = 16 - phase * 52;
    ctx.fillStyle = s % 2 === 0 ? '#FFFFFF' : COMIC_PALETTE.yellow;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.fillRect(sx - 3, sy - 6, 6, 12);
    ctx.strokeRect(sx - 3, sy - 6, 6, 12);
  }
  ctx.restore();
}

/**
 * ULTIMATE VFX 2: Falling Giant Flaming Comic Meteor ("天礙震星")!
 */
export function drawUltMeteor(ctx, m, elapsed = 0) {
  const progress = clamp(1 - m.timer / Math.max(0.01, m.duration), 0, 1);
  // Ground warning halftone telegraph circle
  drawComicHalftoneTelegraph(ctx, m.tx, m.ty, m.radius, progress);

  // Expanding dark shadow on ground
  ctx.save();
  ctx.fillStyle = 'rgba(17, 17, 17, 0.34)';
  ctx.beginPath();
  ctx.ellipse(m.tx, m.ty, m.radius * (0.25 + progress * 0.65), m.radius * (0.14 + progress * 0.34), 0, 0, Math.PI * 2);
  ctx.fill();

  // Meteor descending from upper-right sky!
  const skyHeight = (1 - progress * progress) * 460;
  const mx = m.tx + skyHeight * 0.38;
  const my = m.ty - skyHeight;
  const r = Math.max(32, m.radius * 0.42);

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
 * ULTIMATE VFX 3: Dramatic Anime Comic Cut-In Banner across Top-Third of Screen!
 */
export function drawComicUltCutIn(ctx, w, h, cutIn) {
  if (!cutIn || cutIn.timer <= 0) return;
  const p = clamp(1 - cutIn.timer / Math.max(0.01, cutIn.maxTimer), 0, 1);
  const slideIn = Math.min(1, p * 5.5);
  const fadeOut = p > 0.78 ? clamp((1 - p) / 0.22, 0, 1) : 1;
  const bandH = 82;
  const bandY = Math.round(h * 0.16);

  ctx.save();
  ctx.globalAlpha = fadeOut;
  ctx.translate(0, bandY);
  ctx.rotate(-0.025);

  // Full-width slanted comic ink strip sliding in!
  const stripX = -(1 - slideIn) * w;
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillRect(stripX - 40, -6, w + 80, bandH + 12);
  ctx.fillStyle = cutIn.color || COMIC_PALETTE.yellow;
  ctx.fillRect(stripX - 40, 0, w + 80, bandH);

  // Comic speed streaks inside strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(stripX + ((i * 240 + p * 600) % (w + 160)) - 80, 8 + i * 11, 130, 4);
  }

  // Caster's live Avatar portrait box on left of strip
  const avX = stripX + Math.round(w * 0.26);
  const avY = bandH / 2;
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(avX, avY, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.translate(avX, avY);
  drawAvatar(ctx, cutIn.avatar, { radius: 30, expression: 'attack', time: p });
  ctx.restore();

  // Bold Slanted Manga Ultimate Name & Caster Tag
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '900 13px Impact, "Arial Black", "Noto Sans TC", sans-serif';
  ctx.fillStyle = COMIC_PALETTE.ink;
  ctx.fillText(`★ ULTIMATE // ${cutIn.casterName || 'PLAYER'}`, avX + 52, bandH * 0.27);

  ctx.font = '900 34px Impact, "Arial Black", "Noto Sans TC", sans-serif';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.strokeText(cutIn.title, avX + 50, bandH * 0.65);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(cutIn.title, avX + 50, bandH * 0.65);

  ctx.restore();
}

/**
 * ULTIMATE TELEGRAPH: 0.45s High-Contrast Warning Lane for Kamehameha & Serious Punch
 * (Gives opponents a fair, readable window to dash/teleport/parry out of the path!)
 */
export function drawComicUltLineTelegraph(ctx, ut, elapsed = 0) {
  const progress = clamp(1 - ut.timer / Math.max(0.01, ut.duration), 0, 1);
  const w = ut.width;
  const len = ut.length;
  ctx.save();
  ctx.translate(ut.sx, ut.sy);
  ctx.rotate(ut.angle);

  // Outer danger band
  ctx.fillStyle = `rgba(255, 30, 110, ${0.14 + progress * 0.24})`;
  ctx.fillRect(0, -w * 0.5, len, w);

  // Thick dashed comic ink-red rails
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 8]);
  ctx.strokeRect(0, -w * 0.5, len, w);
  ctx.strokeStyle = COMIC_PALETTE.enemyPink;
  ctx.lineWidth = 2;
  ctx.strokeRect(0, -w * 0.5, len, w);
  ctx.setLineDash([]);

  // Converging yellow charge core filling from center outward as release approaches!
  const fillH = w * progress * 0.72;
  ctx.fillStyle = ut.ultType === 'serious_punch' ? 'rgba(255, 59, 48, 0.36)' : 'rgba(0, 212, 255, 0.36)';
  ctx.fillRect(0, -fillH / 2, len, fillH);

  // Pulsing charge orb at caster hands
  const orbR = 14 + progress * 22 + Math.sin(elapsed * 40) * 3;
  ctx.beginPath();
  ctx.arc(16, 0, orbR, 0, Math.PI * 2);
  ctx.fillStyle = ut.ultType === 'serious_punch' ? '#FF3B30' : '#00D4FF';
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
  const clockStr = overtime ? ' · ⚡加時!' : typeof timeLeft === 'number' ? ` · ⏱${Math.max(0, Math.ceil(timeLeft))}s` : '';
  const label = contested
    ? `⚔ 爭奪中 CONTESTED!${clockStr}`
    : holderName
    ? `🏁 ${holderName} ${Math.floor(topProgress || 0)}%${clockStr}`
    : `🏁 熱區搶點 0%${clockStr}`;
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

