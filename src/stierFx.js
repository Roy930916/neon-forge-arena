// stierFx.js — S-Tier Comic Cel-Shaded VFX for ⚔️ Weapon Slash (melee) & ⛓️ Chain/Grapple Hook (tether)

import { clamp } from './balance.js';
import { COMIC_PALETTE } from './comicFx.js';

/**
 * Draws a chunky Comic Cel-Shaded Melee Arc Slash or 360° Whirlwind Spin!
 * Supports anime fxStyles: 'zangetsu' | 'santoryu' | 'chainsaw' | 'water_breath' | standard
 */
export function drawMeleeSlashFx(ctx, ef, elapsed = 0) {
  const alpha = clamp(ef.life / Math.max(0.01, ef.maxLife), 0, 1);
  const progress = 1 - alpha;
  const { x, y, angle = 0, radius = 100, arc = 2.0, color = '#FFE600', fxStyle = '', whirlwind = false, flipDir = 1 } = ef;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  if (whirlwind || fxStyle === 'chainsaw') {
    const spin = angle + progress * Math.PI * 3.2 * flipDir;
    ctx.rotate(spin);

    // Outer 360° motion blur band
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 22 * alpha + 6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = fxStyle === 'chainsaw' ? '#FF5A1F' : color;
    ctx.lineWidth = 14 * alpha + 4;
    ctx.stroke();

    // Jagged spinning chainsaw teeth or whirlwind comic spikes!
    const teeth = fxStyle === 'chainsaw' ? 18 : 12;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.5) / teeth) * Math.PI * 2;
      const a2 = ((i + 1) / teeth) * Math.PI * 2;
      const rIn = radius - 6;
      const rOut = radius + (fxStyle === 'chainsaw' ? 16 : 12);
      if (i === 0) ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
      ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
      ctx.lineTo(Math.cos(a2) * rIn, Math.sin(a2) * rIn);
    }
    ctx.closePath();
    ctx.fillStyle = fxStyle === 'chainsaw' ? '#FFE600' : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner bright speed arcs
    for (let k = 0; k < 3; k++) {
      const sa = k * ((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.66, sa, sa + 1.2);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Directional Wide Comic Slash Arc!
  const halfArc = arc * 0.5;
  const sweepOffset = (progress - 0.35) * 0.25 * flipDir;
  ctx.rotate(angle + sweepOffset);

  const drawCrescent = (rOut, rIn, startA, endA, fill, strokeW = 3.5) => {
    ctx.beginPath();
    ctx.arc(0, 0, rOut, startA, endA);
    ctx.arc(0, 0, rIn, endA, startA, true);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = strokeW;
    ctx.stroke();
  };

  if (fxStyle === 'zangetsu') {
    // Black-and-Crimson Jagged Getsuga Crescent!
    drawCrescent(radius + 8, radius * 0.52, -halfArc, halfArc, '#111111', 4);
    drawCrescent(radius + 2, radius * 0.62, -halfArc * 0.92, halfArc * 0.92, '#FF1E6E', 3);
    drawCrescent(radius - 6, radius * 0.76, -halfArc * 0.78, halfArc * 0.78, '#FFFFFF', 2);
    // Jagged dark-red lightning edge ticks
    ctx.strokeStyle = '#FF3B30';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      const a = (i / 2.6) * halfArc;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (radius * 0.75), Math.sin(a) * (radius * 0.75));
      ctx.lineTo(Math.cos(a + 0.08) * (radius + 14), Math.sin(a + 0.08) * (radius + 14));
      ctx.stroke();
    }
  } else if (fxStyle === 'santoryu') {
    // Triple Emerald-Lime Zoro Three-Sword Cross Slashes!
    const layers = [
      { rOff: 8, rot: -0.14, c: '#111111' },
      { rOff: 4, rot: 0.14, c: '#2ECC71' },
      { rOff: 0, rot: 0, c: '#B8FF00' },
    ];
    for (const ly of layers) {
      ctx.save();
      ctx.rotate(ly.rot);
      drawCrescent(radius + ly.rOff, radius * 0.68 + ly.rOff * 0.5, -halfArc, halfArc, ly.c, 3);
      ctx.restore();
    }
    drawCrescent(radius - 3, radius * 0.82, -halfArc * 0.85, halfArc * 0.85, '#FFFFFF', 2);
  } else if (fxStyle === 'water_breath') {
    // Ukiyo-e Deep Cyan Water Dragon Wave Arc + Crisp Foam Dots!
    drawCrescent(radius + 6, radius * 0.54, -halfArc, halfArc, '#1D5BFF', 3.5);
    drawCrescent(radius, radius * 0.66, -halfArc * 0.92, halfArc * 0.92, '#00D4FF', 2.5);
    // Stylized white ukiyo-e foam curls along the rim
    for (let i = -3; i <= 3; i++) {
      const a = (i / 3.4) * halfArc;
      const fx = Math.cos(a) * (radius - 4);
      const fy = Math.sin(a) * (radius - 4);
      ctx.beginPath();
      ctx.arc(fx, fy, 7 - Math.abs(i) * 0.8, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else {
    // Classic Bold Comic Blade Crescent
    drawCrescent(radius + 4, radius * 0.58, -halfArc, halfArc, color, 3.5);
    drawCrescent(radius - 4, radius * 0.74, -halfArc * 0.82, halfArc * 0.82, '#FFFFFF', 2);
  }

  // Dynamic manga speed streaks inside arc
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.45, -halfArc * 0.7, halfArc * 0.7);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a Traveling Moon-Crescent Sword Wave Projectile (from Melee `swordWave` modifier / Zangetsu)!
 */
export function drawSwordWaveProjectile(ctx, pr) {
  const { x, y, angle = 0, radius = 22, color = '#FF1E6E', fxStyle = '' } = pr;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const isZangetsu = fxStyle === 'zangetsu';
  const span = Math.max(24, radius * 1.65);

  // Outer inked crescent wave
  ctx.beginPath();
  ctx.arc(-span * 0.35, 0, span, -0.95, 0.95);
  ctx.arc(-span * 0.72, 0, span * 0.86, 0.85, -0.85, true);
  ctx.closePath();
  ctx.fillStyle = isZangetsu ? '#111111' : color;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Inner hot core crescent
  ctx.beginPath();
  ctx.arc(-span * 0.32, 0, span * 0.86, -0.78, 0.78);
  ctx.arc(-span * 0.62, 0, span * 0.76, 0.7, -0.7, true);
  ctx.closePath();
  ctx.fillStyle = isZangetsu ? '#FF1E6E' : '#FFFFFF';
  ctx.fill();

  if (isZangetsu) {
    ctx.beginPath();
    ctx.arc(-span * 0.28, 0, span * 0.72, -0.58, 0.58);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws a Flying / Latching Tether Chain & Grapple Hook stretching continuously from caster (sx, sy) to hook head (x, y)!
 */
export function drawTetherChain(ctx, th, elapsed = 0) {
  const { sx, sy, x, y, color = '#FFE600', fxStyle = '', radius = 14 } = th;
  const dx = x - sx;
  const dy = y - sy;
  const dist = Math.hypot(dx, dy) || 1;
  const angle = Math.atan2(dy, dx);

  ctx.save();

  if (fxStyle === 'shadow_bind') {
    // Pitch-Black Jagged Ninja Shadow Tendril snaking along the floor!
    const segs = Math.max(6, Math.floor(dist / 22));
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const wob = Math.sin(t * 14 - elapsed * 18) * 10 * Math.sin(t * Math.PI);
      const px = sx + dx * t - (dy / dist) * wob;
      const py = sy + dy * t + (dx / dist) * wob;
      ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#3B2C6E';
    ctx.lineWidth = 5;
    ctx.stroke();
  } else if (fxStyle === 'odm_grapple') {
    // Twin Taut Steel ODM Cables with Mechanical Piton Anchor!
    const perpX = (-dy / dist) * 5;
    const perpY = (dx / dist) * 5;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx + perpX * s, sy + perpY * s);
      ctx.lineTo(x + perpX * s * 0.4, y + perpY * s * 0.4);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.strokeStyle = '#E5ECF4';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else if (fxStyle === 'boogie_woogie') {
    // Psychic Purple-Cyan Zig-Zag Clap Line!
    const segs = Math.max(5, Math.floor(dist / 28));
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const zig = (i % 2 === 0 ? 1 : -1) * 9;
      ctx.lineTo(sx + dx * t - (dy / dist) * zig, sy + dy * t + (dx / dist) * zig);
    }
    ctx.lineTo(x, y);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = '#9B4DFF';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else {
    // Articulated Comic Chain Links (Kurapika Silver-Gold / Classic Energy Chain)
    const linkStep = 18;
    const count = Math.max(2, Math.floor(dist / linkStep));
    const linkFill = fxStyle === 'kurapika_chain' ? '#E8EEF5' : color;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const lx = sx + dx * t;
      const ly = sy + dy * t;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle);
      ctx.fillStyle = i % 2 === 0 ? linkFill : '#FFFDF9';
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, i % 2 === 0 ? 4.8 : 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Hook Tip Head!
  ctx.translate(x, y);
  ctx.rotate(angle);
  const tipR = Math.max(11, radius);
  if (fxStyle === 'kurapika_chain') {
    // Iconic Diamond Dowsing Blade Tip
    ctx.beginPath();
    ctx.moveTo(tipR * 1.4, 0);
    ctx.lineTo(0, -tipR * 0.72);
    ctx.lineTo(-tipR * 0.9, 0);
    ctx.lineTo(0, tipR * 0.72);
    ctx.closePath();
    ctx.fillStyle = '#FFE600';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (fxStyle === 'boogie_woogie') {
    // Psychic Clap Star Orb
    ctx.beginPath();
    ctx.arc(0, 0, tipR * 0.85, 0, Math.PI * 2);
    ctx.fillStyle = '#9B4DFF';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, tipR * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  } else {
    // Classic 3-Prong Comic Grapple Anchor Hook!
    ctx.beginPath();
    ctx.moveTo(tipR * 1.25, 0);
    ctx.lineTo(-tipR * 0.35, -tipR * 0.95);
    ctx.lineTo(-tipR * 0.05, -tipR * 0.3);
    ctx.lineTo(-tipR * 0.75, 0);
    ctx.lineTo(-tipR * 0.05, tipR * 0.3);
    ctx.lineTo(-tipR * 0.35, tipR * 0.95);
    ctx.closePath();
    ctx.fillStyle = fxStyle === 'shadow_bind' ? '#111111' : color;
    ctx.fill();
    ctx.strokeStyle = fxStyle === 'shadow_bind' ? '#9B4DFF' : COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws an active Soul Bind Chain linking caster & victim for 2.5s (warns when near snap distance!)
 */
export function drawSoulBindLink(ctx, link, elapsed = 0) {
  const { sx, sy, tx, ty, maxDist = 210, color = '#FFE600', life = 1, maxLife = 2.5 } = link;
  const dist = Math.hypot(tx - sx, ty - sy);
  const tension = clamp(dist / maxDist, 0, 1);

  ctx.save();
  // Taut glowing comic chain
  const step = 16;
  const count = Math.max(2, Math.floor(dist / step));
  const dx = tx - sx;
  const dy = ty - sy;
  const angle = Math.atan2(dy, dx);
  const vib = tension > 0.72 ? Math.sin(elapsed * 55) * 4 : 0;

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const lx = sx + dx * t - (dy / (dist || 1)) * vib * (i % 2 === 0 ? 1 : -1);
    const ly = sy + dy * t + (dx / (dist || 1)) * vib * (i % 2 === 0 ? 1 : -1);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.fillStyle = tension > 0.78 ? '#FF1E6E' : color;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Subtle dashed leash boundary around caster
  ctx.beginPath();
  ctx.arc(sx, sy, maxDist, 0, Math.PI * 2);
  ctx.strokeStyle = tension > 0.78 ? 'rgba(255, 30, 110, 0.55)' : 'rgba(255, 230, 0, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Remaining timer ring on victim
  ctx.beginPath();
  ctx.arc(tx, ty, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(life / Math.max(0.1, maxLife), 0, 1));
  ctx.strokeStyle = tension > 0.78 ? '#FF1E6E' : COMIC_PALETTE.yellow;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the Boogie Woogie Swap Clap connecting warp lightning + starburst rings at both endpoints!
 */
export function drawSwapClapFx(ctx, ef) {
  const alpha = clamp(ef.life / Math.max(0.01, ef.maxLife), 0, 1);
  const { sx, sy, ex, ey, color = '#9B4DFF' } = ef;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Connecting lightning bolt
  const segs = 7;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const j = (i % 2 === 0 ? 1 : -1) * 16 * alpha;
    ctx.lineTo(sx + (ex - sx) * t + j, sy + (ey - sy) * t - j);
  }
  ctx.lineTo(ex, ey);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Swap shock rings at both endpoints
  for (const [px, py] of [[sx, sy], [ex, ey]]) {
    const r = 20 + (1 - alpha) * 44;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = COMIC_PALETTE.yellow;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}
