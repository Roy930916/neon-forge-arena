// stierFx.js — Authentic Anime-Faithful Comic Cel-Shaded VFX for all 8 S-Tier Skills
// Strictly follows Hi-Fi Rush / Spider-Verse Neo-Brutalism style: #111111 2.5-3.5px ink borders, hard cel highlights, zero soft blur!

import { clamp } from './balance.js';
import { COMIC_PALETTE } from './comicFx.js';
import { resolveChromaColor } from './chroma.js';

/**
 * Helper: Draws a crisp cel-shaded comic katana blade along local +X axis.
 */
function drawComicKatana(ctx, len, hiltColor = '#FFFFFF', bladeColor = '#F4F7FB') {
  ctx.save();
  // Hilt (Tsuka)
  ctx.fillStyle = hiltColor;
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.7;
  ctx.fillRect(-16, -3, 14, 6);
  ctx.strokeRect(-16, -3, 14, 6);
  // Handguard (Tsuba)
  ctx.fillStyle = '#FFE600';
  ctx.fillRect(-3, -7, 4, 14);
  ctx.strokeRect(-3, -7, 4, 14);
  // Slightly curved katana blade
  ctx.beginPath();
  ctx.moveTo(1, -3);
  ctx.quadraticCurveTo(len * 0.55, -5.5, len, -1.5);
  ctx.lineTo(len - 8, 3);
  ctx.quadraticCurveTo(len * 0.5, 0.5, 1, 2.5);
  ctx.closePath();
  ctx.fillStyle = bladeColor;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Helper: Draws Ichigo's iconic oversized cleaver-shaped Zangetsu sword with fluttering white cloth tail!
 */
function drawZangetsuBlade(ctx, len, elapsed) {
  ctx.save();
  // Fluttering white cloth bandage ribbon trailing off pommel
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  for (let i = 1; i <= 5; i++) {
    const wx = -18 - i * 8;
    const wy = Math.sin(elapsed * 18 + i * 1.1) * (4 + i * 1.4);
    ctx.lineTo(wx, wy);
  }
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // White-wrapped hilt
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.9;
  ctx.fillRect(-18, -4.5, 22, 9);
  ctx.strokeRect(-18, -4.5, 22, 9);

  // Giant black cleaver blade body
  ctx.beginPath();
  ctx.moveTo(4, -5);
  ctx.lineTo(len - 16, -11);
  ctx.lineTo(len, 1);
  ctx.lineTo(len - 18, 12);
  ctx.lineTo(4, 6);
  ctx.closePath();
  ctx.fillStyle = '#18181C';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Razor-bright silver cutting bevel edge!
  ctx.beginPath();
  ctx.moveTo(6, 2);
  ctx.lineTo(len - 16, 7);
  ctx.lineTo(len - 1, 1);
  ctx.lineTo(len - 18, 11.5);
  ctx.lineTo(6, 5.5);
  ctx.closePath();
  ctx.fillStyle = '#E8EEF5';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

/**
 * Helper: Draws Denji's industrial Orange-and-Steel Chainsaw Arm Blade!
 */
function drawChainsawArm(ctx, len, elapsed) {
  ctx.save();
  // Orange motor housing
  ctx.fillStyle = '#FF5A1F';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.9;
  ctx.fillRect(-4, -9, 20, 18);
  ctx.strokeRect(-4, -9, 20, 18);
  // Black vent stripes on housing
  ctx.fillStyle = '#111111';
  ctx.fillRect(2, -6, 3, 12);
  ctx.fillRect(8, -6, 3, 12);

  // Steel guide bar
  ctx.fillStyle = '#CFD6E0';
  ctx.beginPath();
  ctx.roundRect(14, -6.5, len - 14, 13, 6);
  ctx.fill();
  ctx.stroke();

  // Animated moving jagged steel saw teeth along top & bottom of bar!
  const phase = (elapsed * 34) % 9;
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2;
  for (let tx = 18 + phase; tx < len - 6; tx += 9) {
    // Top tooth
    ctx.beginPath();
    ctx.moveTo(tx - 3, -6.5);
    ctx.lineTo(tx + 1.5, -13);
    ctx.lineTo(tx + 4, -6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bottom tooth
    ctx.beginPath();
    ctx.moveTo(tx - 3, 6.5);
    ctx.lineTo(tx - 1.5, 13);
    ctx.lineTo(tx + 4, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Red comic blood/heat racing stripe down center of bar
  ctx.fillStyle = '#FF1E6E';
  ctx.fillRect(18, -2, len - 28, 4);
  ctx.restore();
}

/**
 * Helper: Draws a stylized Ukiyo-e Hokusai Water Dragon Head riding the tip of Tanjiro's Water Breathing arc!
 */
function drawWaterDragonHead(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Flowing ukiyo-e water mane & antlers
  ctx.beginPath();
  ctx.moveTo(-18, -6);
  ctx.quadraticCurveTo(-30, -20, -14, -22);
  ctx.quadraticCurveTo(-8, -12, -2, -10);
  ctx.lineTo(18, -6);
  ctx.lineTo(24, 2);
  ctx.lineTo(14, 9);
  ctx.lineTo(-10, 10);
  ctx.quadraticCurveTo(-24, 14, -20, 4);
  ctx.closePath();
  ctx.fillStyle = '#00D4FF';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // White snout foam crest
  ctx.beginPath();
  ctx.moveTo(2, -8);
  ctx.lineTo(22, -4);
  ctx.lineTo(16, 2);
  ctx.lineTo(2, -2);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Fierce glowing white dragon eye
  ctx.beginPath();
  ctx.moveTo(2, -3);
  ctx.lineTo(10, -5);
  ctx.lineTo(8, 0);
  ctx.closePath();
  ctx.fillStyle = '#FFE600';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Trailing water whiskers
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(12, 4);
  ctx.quadraticCurveTo(0, 16, -16, 18);
  ctx.stroke();
  ctx.restore();
}

/**
 * Helper: Draws a bent-elbow galvanized street iron pipe with yellow grip tape & flange collar!
 */
function drawStreetPipe(ctx, len) {
  ctx.save();
  // Yellow grip tape handle
  ctx.fillStyle = '#FFE600';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-12, -3.5, 16, 7, 2);
  ctx.fill();
  ctx.stroke();

  // Main galvanized steel pipe shaft
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.roundRect(3, -4.2, len - 14, 8.4, 2);
  ctx.fill();
  ctx.stroke();

  // Metallic highlight stripe
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(6, -2.5, Math.max(8, len - 22), 2.2);

  // Heavy hex coupling collar + bent 90° elbow head at tip!
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(len - 18, -6.2, 7, 12.4);
  ctx.strokeRect(len - 18, -6.2, 7, 12.4);

  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.roundRect(len - 11, -5.5, 11, 15, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Live Expanding Melee Charge Preview (shows outer 30% Sweetspot Tip Crit zone & blade gleam!)
 */
export function drawMeleeChargeOverlay(ctx, x, y, angle, chargeState, elapsed = 0) {
  if (!chargeState || chargeState.time < 0.08) return;
  const pct = clamp((chargeState.time - 0.08) / 0.52, 0, 1);
  const ready = chargeState.time >= 0.25;
  const r = (chargeState.baseRadius || 95) * (1 + pct * 0.22);
  const arc = (chargeState.arc || 1.9) * (1 + pct * 0.12);
  const shape = chargeState.meleeShape || 'cone';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Translucent growing cleave preview + outer 30% Sweetspot Tip Crit highlight band!
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(r * 0.7, 0, r * 0.68, 0, Math.PI * 2);
  } else if (shape === 'rect' || shape === 'square') {
    const len = shape === 'rect' ? r * 1.48 : r * 1.08;
    const halfW = shape === 'rect' ? r * 0.28 : r * 0.54;
    ctx.rect(0, -halfW, len, halfW * 2);
  } else {
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, -arc / 2, arc / 2);
    ctx.closePath();
  }
  ctx.fillStyle = ready ? 'rgba(255, 230, 0, 0.22)' : 'rgba(255, 255, 255, 0.14)';
  ctx.fill();
  ctx.strokeStyle = ready ? COMIC_PALETTE.ink : 'rgba(17, 17, 17, 0.45)';
  ctx.lineWidth = ready ? 2.2 : 1.5;
  ctx.setLineDash([8, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Outer 30% Sweetspot Tip Crit zone highlight arc (for cone slashes)
  if (shape === 'cone') {
    ctx.beginPath();
    ctx.arc(0, 0, r, -arc / 2, arc / 2);
    ctx.arc(0, 0, r * 0.7, arc / 2, -arc / 2, true);
    ctx.closePath();
    ctx.fillStyle = ready ? 'rgba(255, 30, 110, 0.22)' : 'rgba(255, 230, 0, 0.16)';
    ctx.fill();
  }

  // Gleaming comic charge star at rear-held weapon tip once charged!
  if (ready) {
    const pulse = 8 + Math.sin(elapsed * 32) * 3;
    ctx.translate(-14, -14);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? pulse : pulse * 0.28;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Floating Emerald-Gold Haki Stack Diamonds (for 三刀流鬼斬 0..3 stacks -> 煉獄鬼斬!)
 */
export function drawHakiPips(ctx, x, y, stacks = 0, elapsed = 0) {
  if (!stacks || stacks <= 0) return;
  const maxS = 3;
  const ready = stacks >= maxS;
  ctx.save();
  ctx.translate(x, y - 40);
  for (let i = 0; i < maxS; i++) {
    const px = (i - 1) * 13;
    const bob = ready ? Math.sin(elapsed * 14 + i) * 2.5 : 0;
    ctx.save();
    ctx.translate(px, bob);
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(4.5, 0);
    ctx.lineTo(0, 5.5);
    ctx.lineTo(-4.5, 0);
    ctx.closePath();
    ctx.fillStyle = i < stacks ? (ready ? '#FFE600' : '#B8FF00') : 'rgba(17,17,17,0.22)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Dramatic Anime Sword-Clash Starburst ("CLASH!!") when two melee strikes collide!
 */
export function drawMeleeClashFx(ctx, ef) {
  const alpha = clamp(ef.life / Math.max(0.01, ef.maxLife), 0, 1);
  const progress = 1 - alpha;
  const r = 34 + progress * 44;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(ef.x, ef.y);

  // Expanding shockwave ring
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3.0;
  ctx.stroke();
  ctx.strokeStyle = '#FFE600';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Sharp 12-point metallic clash starburst
  ctx.rotate(progress * 0.45);
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const rad = i % 2 === 0 ? r * 0.92 : r * 0.3;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.9;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a Dynamic Progress-Sweeping Comic Cel-Shaded Melee Arc Slash or 360° Whirlwind Spin!
 * Authentic Styles: 'zangetsu' | 'santoryu' | 'chainsaw' | 'water_breath' | 'street_pipe'
 */
export function drawMeleeSlashFx(ctx, ef, elapsed = 0) {
  const alpha = clamp(ef.life / Math.max(0.01, ef.maxLife), 0, 1);
  const progress = 1 - alpha;
  // Real Ease-Out Motion Sweep: weapon & arc rapidly whip from start -> end over the first 55% of swing!
  const sweepT = 1 - Math.pow(1 - Math.min(1, progress * 1.85), 3);
  const { x, y, angle = 0, radius = 100, arc = 2.0, fxStyle = '', meleeShape = 'cone', whirlwind = false, flipDir = 1, comboStage = 1, charged = false, hakiBurst = false } = ef;
  const color = ef.chroma ? resolveChromaColor(ef.chroma, ef.color || '#FFE600', elapsed, 0) : (ef.color || '#FFE600');

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  // Custom Non-Cone Melee Geometric Shapes: 'circle' (Forward Ring Slash), 'rect' (Long Thrust Corridor), 'square' (Heavy Cleave Box)!
  if (!whirlwind && fxStyle !== 'chainsaw' && (meleeShape === 'circle' || meleeShape === 'rect' || meleeShape === 'square')) {
    ctx.save();
    ctx.rotate(angle);
    const fillCol = fxStyle === 'zangetsu' ? '#111111' : fxStyle === 'santoryu' ? '#B8FF00' : fxStyle === 'water_breath' ? '#00D4FF' : color;
    const edgeCol = fxStyle === 'zangetsu' ? '#FF1E6E' : fxStyle === 'santoryu' ? '#1DB954' : fxStyle === 'water_breath' ? '#1245A8' : '#FFFFFF';
    if (meleeShape === 'circle') {
      const cx = radius * 0.7;
      const cr = radius * 0.68 * (0.85 + progress * 0.18);
      ctx.beginPath();
      ctx.arc(cx, 0, cr, 0, Math.PI * 2);
      ctx.fillStyle = fillCol;
      ctx.globalAlpha = alpha * 0.42;
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.strokeStyle = edgeCol;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // X-slash shock inside forward circle
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - cr * 0.7, -cr * 0.5); ctx.lineTo(cx + cr * 0.7, cr * 0.5);
      ctx.moveTo(cx - cr * 0.7, cr * 0.5); ctx.lineTo(cx + cr * 0.7, -cr * 0.5);
      ctx.stroke();
    } else {
      const len = meleeShape === 'rect' ? radius * 1.48 : radius * 1.08;
      const halfW = meleeShape === 'rect' ? radius * 0.28 : radius * 0.54;
      ctx.fillStyle = fillCol;
      ctx.globalAlpha = alpha * 0.46;
      ctx.fillRect(0, -halfW, len, halfW * 2);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 3.0;
      ctx.strokeRect(0, -halfW, len, halfW * 2);
      ctx.strokeStyle = edgeCol;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(4, -halfW + 4, len - 8, halfW * 2 - 8);
      // Crisp comic thrust / cleave speedlines inside rectangle/square!
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.0;
      for (const s of [-0.55, 0, 0.55]) {
        ctx.beginPath();
        ctx.moveTo(10, s * halfW);
        ctx.lineTo(len - 10, s * halfW);
        ctx.stroke();
      }
    }
    if (fxStyle === 'zangetsu') drawZangetsuBlade(ctx, Math.min(96, radius * 0.9), elapsed);
    else if (fxStyle === 'santoryu') drawComicKatana(ctx, Math.min(88, radius * 0.85), '#9B4DFF', '#18181F');
    else if (fxStyle === 'water_breath') drawWaterDragonHead(ctx, meleeShape === 'rect' ? radius * 1.2 : radius * 0.85, 0, 0);
    ctx.restore();
    ctx.restore();
    return;
  }

  // === 3. 《鏈鋸人》雙手電鋸狂舞 / 360° Whirlwind ===
  if (whirlwind || fxStyle === 'chainsaw') {
    const spin = angle + progress * Math.PI * 3.6 * flipDir;
    ctx.rotate(spin);

    if (fxStyle === 'chainsaw') {
      // Crisp crimson-orange saw-shred ring
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.94, 0, Math.PI * 2);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 10 * alpha + 3.5;
      ctx.stroke();
      ctx.strokeStyle = '#FF3B30';
      ctx.lineWidth = 6 * alpha + 2;
      ctx.stroke();

      // Jagged comic yellow spark bursts tearing off the perimeter
      ctx.beginPath();
      const teeth = 16;
      for (let i = 0; i < teeth; i++) {
        const a0 = (i / teeth) * Math.PI * 2;
        const a1 = ((i + 0.45) / teeth) * Math.PI * 2;
        const a2 = ((i + 1) / teeth) * Math.PI * 2;
        const rIn = radius - 6;
        const rOut = radius + (i % 2 === 0 ? 18 : 11);
        if (i === 0) ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
        ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
        ctx.lineTo(Math.cos(a2) * rIn, Math.sin(a2) * rIn);
      }
      ctx.closePath();
      ctx.fillStyle = '#FFE600';
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // ACTUAL TWIN CHAINSAW ARMS spinning on opposite sides (+ optional 3rd head saw)!
      const bladeLen = Math.min(92, Math.max(46, radius * 0.88));
      for (const aOff of [0, Math.PI, Math.PI / 2]) {
        ctx.save();
        ctx.rotate(aOff);
        drawChainsawArm(ctx, aOff === Math.PI / 2 ? bladeLen * 0.65 : bladeLen, elapsed);
        ctx.restore();
      }
    } else {
      // Generic 360° Comic Whirlwind Double-Layer Tornado Blade Ring!
      const wCol = ef.chroma ? resolveChromaColor(ef.chroma, color, elapsed, 0) : color;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 9 * alpha + 3;
      ctx.stroke();
      ctx.strokeStyle = wCol;
      ctx.lineWidth = 5.5 * alpha + 1.8;
      ctx.stroke();
      // Inner secondary tornado swirl ring
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.68, 0, Math.PI * 2);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 5 * alpha + 2;
      ctx.setLineDash([18, 12]);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k < 3; k++) {
        const sa = k * ((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.84, sa, sa + 1.35);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  // Directional Wide Comic Slash Arc with Real Ease-Out Sweep!
  const halfArc = arc * 0.5;
  const sweepStart = -halfArc * flipDir;
  const sweepEnd = sweepStart + arc * sweepT * flipDir;
  const minA = Math.min(sweepStart, sweepEnd);
  const maxA = Math.max(sweepStart, sweepEnd);
  const sweepAngle = angle + sweepEnd;
  const drawCrescent = (rOut, rIn, startA, endA, fill, strokeW = 2.0) => {
    const a0 = clamp(startA, minA, maxA);
    const a1 = clamp(endA, minA, maxA);
    if (Math.abs(a1 - a0) < 0.04) return;
    ctx.beginPath();
    ctx.arc(0, 0, rOut, a0, a1);
    ctx.arc(0, 0, rIn, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = Math.min(strokeW, 2.1);
    ctx.stroke();
  };

  ctx.save();
  ctx.rotate(angle);

  // Charged Heavy Cleave outer golden-white gleam ring!
  if (charged || hakiBurst) {
    drawCrescent(radius + 12, radius + 3, minA, maxA, hakiBurst ? '#B8FF00' : '#FFE600', 1.8);
  }

  if (fxStyle === 'zangetsu') {
    // === 1. 《死神》黑崎一護「斬月・黑紅月牙天衝」 ===
    // Jagged crimson Bankai spiritual pressure outer aura!
    ctx.beginPath();
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = -halfArc + t * arc;
      const jag = i % 2 === 0 ? 15 : 3;
      const px = Math.cos(a) * (radius + jag);
      const py = Math.sin(a) * (radius + jag);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const a = -halfArc + t * arc;
      ctx.lineTo(Math.cos(a) * (radius * 0.48), Math.sin(a) * (radius * 0.48));
    }
    ctx.closePath();
    ctx.fillStyle = '#FF1E6E';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Pitch-black Bankai Getsuga crescent core!
    drawCrescent(radius + 2, radius * 0.56, -halfArc * 0.94, halfArc * 0.94, '#111111', 3);
    // Razor crimson-white inner flash
    drawCrescent(radius - 5, radius * 0.78, -halfArc * 0.8, halfArc * 0.8, '#FFFFFF', 2);

    // Crackling Bankai black-red lightning bolts
    ctx.strokeStyle = '#FF3B30';
    ctx.lineWidth = 2.6;
    for (let i = -2; i <= 2; i++) {
      const a = (i / 2.6) * halfArc;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (radius * 0.65), Math.sin(a) * (radius * 0.65));
      ctx.lineTo(Math.cos(a + 0.08) * (radius * 0.92), Math.sin(a + 0.08) * (radius * 0.92));
      ctx.lineTo(Math.cos(a - 0.04) * (radius + 16), Math.sin(a - 0.04) * (radius + 16));
      ctx.stroke();
    }

    // Actual Giant Zangetsu Cleaver Sword sweeping at leading edge!
    ctx.save();
    ctx.rotate(sweepAngle - angle);
    drawZangetsuBlade(ctx, Math.min(96, radius * 0.92), elapsed);
    ctx.restore();
  } else if (fxStyle === 'santoryu') {
    // === 2. 《航海王》索隆「三刀流・煉獄鬼斬」 ===
    // 3 Distinct Overlapping Emerald/Lime & Black-Haki Slash Ribbons!
    const bands = [
      { rOut: radius + 12, rIn: radius * 0.78, rot: -0.16, col: '#111111' },
      { rOut: radius + 6, rIn: radius * 0.64, rot: 0.16, col: '#1DB954' },
      { rOut: radius, rIn: radius * 0.74, rot: 0, col: '#B8FF00' },
    ];
    for (const b of bands) {
      ctx.save();
      ctx.rotate(b.rot);
      drawCrescent(b.rOut, b.rIn, -halfArc, halfArc, b.col, 3);
      ctx.restore();
    }

    // Iconic X-shaped Onigiri Demon Cross Cut right in front of the arc!
    const cx = radius * 0.56;
    ctx.save();
    ctx.translate(cx, 0);
    for (const ang of [-0.72, 0.72, 0]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = ang === 0 ? '#FFFFFF' : '#B8FF00';
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.42, 0);
      ctx.lineTo(0, -6);
      ctx.lineTo(radius * 0.42, 0);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // THREE ACTUAL KATANAS fanned out (Wado Ichimonji white hilt + Enma purple hilt + Sandai Kitetsu red hilt)!
    const kLen = Math.min(82, radius * 0.8);
    const katanaConfigs = [
      { rot: -0.45, hilt: '#FFFFFF', blade: '#F8FAFC' },
      { rot: 0, hilt: '#9B4DFF', blade: '#18181F' }, // Enma Haki-coated black blade!
      { rot: 0.45, hilt: '#FF3B30', blade: '#E2F5E9' },
    ];
    for (const k of katanaConfigs) {
      ctx.save();
      ctx.rotate((sweepAngle - angle) * 0.6 + k.rot);
      drawComicKatana(ctx, kLen, k.hilt, k.blade);
      ctx.restore();
    }
  } else if (fxStyle === 'water_breath') {
    // === 4. 《鬼滅之刃》炭治郎「水之呼吸・生生流轉」 ===
    // Layered Ukiyo-e Woodblock Deep Prussian Blue + Bright Cyan Curling Waves!
    drawCrescent(radius + 8, radius * 0.48, -halfArc, halfArc, '#1245A8', 3.5);
    drawCrescent(radius + 2, radius * 0.62, -halfArc * 0.94, halfArc * 0.94, '#00D4FF', 2.8);

    // Ukiyo-e Hokusai Claw-Like White Foam Crests along outer edge!
    for (let i = -3; i <= 3; i++) {
      const a = (i / 3.5) * halfArc;
      const fx = Math.cos(a) * (radius + 2);
      const fy = Math.sin(a) * (radius + 2);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(a + 0.4 * flipDir);
      // Curled wave claw foam
      ctx.beginPath();
      ctx.arc(0, 0, 8.5 - Math.abs(i) * 0.7, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Little detached splash droplet
      ctx.beginPath();
      ctx.arc(9, -6, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Ukiyo-e Spiral Swirls inside the water band
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    for (let i = -2; i <= 2; i += 2) {
      const a = (i / 3.2) * halfArc;
      const sx = Math.cos(a) * (radius * 0.75);
      const sy = Math.sin(a) * (radius * 0.75);
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 1.5);
      ctx.stroke();
    }

    // Stylized Water Dragon Head swims live along the leading sweep edge (extra grand on Stage 3 / Charged)!
    if (comboStage >= 3 || charged) {
      drawWaterDragonHead(
        ctx,
        Math.cos(sweepEnd) * (radius * 0.86),
        Math.sin(sweepEnd) * (radius * 0.86),
        sweepEnd + (flipDir > 0 ? Math.PI / 2 : -Math.PI / 2)
      );
    }

    // Nichirin Black Katana sweeping inside the water dragon!
    ctx.save();
    ctx.rotate(sweepAngle - angle);
    drawComicKatana(ctx, Math.min(78, radius * 0.76), '#FF3B30', '#1B1D24');
    ctx.restore();
  } else if (fxStyle === 'street_pipe') {
    // === 5. 街頭鐵管斬: Heavy Galvanized Bent-Elbow Iron Pipe + Bold Comic Impact Arc & Flying Bolts! ===
    drawCrescent(radius + (comboStage >= 2 ? 6 : 2), radius * 0.58, minA, maxA, color, 2.0);
    drawCrescent(radius - 4, radius * 0.76, minA, maxA, '#FFFFFF', 1.5);
    // Impact kinetic lines radiating off outer edge on Stage 2 slam
    if (comboStage >= 2 || charged) {
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 1.7;
      for (let k = -2; k <= 2; k++) {
        const ka = (k / 2.4) * halfArc;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ka) * (radius + 3), Math.sin(ka) * (radius + 3));
        ctx.lineTo(Math.cos(ka) * (radius + 16), Math.sin(ka) * (radius + 16));
        ctx.stroke();
      }
    }
    ctx.save();
    ctx.rotate(sweepAngle - angle);
    drawStreetPipe(ctx, Math.min(86, radius * 0.84));
    ctx.restore();
  } else {
    // Classic Bold Comic Blade Crescent
    drawCrescent(radius + 4, radius * 0.58, minA, maxA, color, 2.0);
    drawCrescent(radius - 4, radius * 0.74, minA, maxA, '#FFFFFF', 1.5);
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Draws a Traveling Moon-Crescent Sword Wave Projectile (Bankai Black-Crimson Getsuga Tenshō!)
 */
export function drawSwordWaveProjectile(ctx, pr) {
  const { x, y, angle = 0, radius = 22, color = '#FF1E6E', fxStyle = '' } = pr;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const isZangetsu = fxStyle === 'zangetsu';
  const span = Math.max(28, radius * 1.85);

  if (isZangetsu) {
    // Trailing jagged crimson reiatsu flame tails behind the crescent!
    ctx.fillStyle = '#FF1E6E';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.5;
    for (const yOff of [-span * 0.55, 0, span * 0.55]) {
      ctx.beginPath();
      ctx.moveTo(-8, yOff - 6);
      ctx.lineTo(-span * 1.25, yOff);
      ctx.lineTo(-8, yOff + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Outer jagged crimson Getsuga crescent
    ctx.beginPath();
    ctx.arc(-span * 0.3, 0, span + 6, -1.02, 1.02);
    ctx.arc(-span * 0.78, 0, span * 0.88, 0.9, -0.9, true);
    ctx.closePath();
    ctx.fillStyle = '#FF1E6E';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Pitch-Black Bankai core!
    ctx.beginPath();
    ctx.arc(-span * 0.28, 0, span, -0.92, 0.92);
    ctx.arc(-span * 0.68, 0, span * 0.84, 0.82, -0.82, true);
    ctx.closePath();
    ctx.fillStyle = '#111111';
    ctx.fill();

    // Razor white crescent leading rim
    ctx.beginPath();
    ctx.arc(-span * 0.24, 0, span * 0.95, -0.72, 0.72);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-span * 0.35, 0, span, -0.95, 0.95);
    ctx.arc(-span * 0.72, 0, span * 0.86, 0.85, -0.85, true);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-span * 0.32, 0, span * 0.82, -0.75, 0.75);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws a Flying / Latching Tether Chain & Grapple Hook stretching continuously from caster (sx, sy) to hook head (x, y)!
 * Authentic Anime Styles: 'kurapika_chain' (HxH) | 'odm_grapple' (AoT) | 'boogie_woogie' (JJK Todo) | 'shadow_bind' (Naruto Shikamaru)
 */
export function drawTetherChain(ctx, th, elapsed = 0) {
  const { sx, sy, x, y, fxStyle = '', radius = 14 } = th;
  const color = th.chroma ? resolveChromaColor(th.chroma, th.color || '#FFE600', elapsed, 0) : (th.color || '#FFE600');
  const dx = x - sx;
  const dy = y - sy;
  const dist = Math.hypot(dx, dy) || 1;
  const angle = Math.atan2(dy, dx);

  ctx.save();

  if (fxStyle === 'shadow_bind') {
    // === 8. 《火影》鹿丸「影子模仿術 / 影縫」 ===
    // Origin matte black shadow pool under caster's feet!
    ctx.beginPath();
    ctx.ellipse(sx, sy + 6, 28, 16, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#111111';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Jagged pitch-black ninja shadow ribbon snaking across the ground with branching shadow thorns!
    const segs = Math.max(7, Math.floor(dist / 20));
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const wob = Math.sin(t * 15 - elapsed * 20) * 11 * Math.sin(t * Math.PI);
      const px = sx + dx * t - (dy / dist) * wob;
      const py = sy + dy * t + (dx / dist) * wob;
      ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 6.5;
    ctx.stroke();

    // Sharp Shadow-Stitching (Kage Nui) needle prongs branching off the shadow tip!
    ctx.translate(x, y);
    ctx.rotate(angle);
    for (const sA of [-0.42, 0, 0.42]) {
      ctx.save();
      ctx.rotate(sA);
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(radius * 1.9, 0);
      ctx.lineTo(-6, 4);
      ctx.closePath();
      ctx.fillStyle = '#111111';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (fxStyle === 'odm_grapple') {
    // === 6. 《進擊的巨人》調查兵團「立體機動裝置」 ===
    // Pressurized comic white gas steam puff at caster's hip thrusters!
    for (const puff of [-1, 1]) {
      const px = sx - Math.cos(angle) * 16 + (-dy / dist) * 10 * puff;
      const py = sy - Math.sin(angle) * 16 + (dx / dist) * 10 * puff;
      ctx.beginPath();
      ctx.arc(px, py, 9 + Math.sin(elapsed * 24 + puff) * 2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // Twin ultra-taut metallic steel cables firing from BOTH hips!
    const perpX = (-dy / dist) * 9;
    const perpY = (dx / dist) * 9;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx + perpX * s, sy + perpY * s);
      ctx.lineTo(x + perpX * s * 0.25, y + perpY * s * 0.25);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Barbed 3-prong Steel Piton Harpoon Anchor Head!
    ctx.translate(x, y);
    ctx.rotate(angle);
    const tipR = Math.max(12, radius);
    ctx.beginPath();
    ctx.moveTo(tipR * 1.45, 0);
    ctx.lineTo(0, -tipR * 0.35);
    ctx.lineTo(-tipR * 0.55, -tipR * 0.98);
    ctx.lineTo(-tipR * 0.15, -tipR * 0.25);
    ctx.lineTo(-tipR * 0.85, -tipR * 0.25);
    ctx.lineTo(-tipR * 0.85, tipR * 0.25);
    ctx.lineTo(-tipR * 0.15, tipR * 0.25);
    ctx.lineTo(-tipR * 0.55, tipR * 0.98);
    ctx.lineTo(0, tipR * 0.35);
    ctx.closePath();
    ctx.fillStyle = '#CBD5E1';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Bright metallic glint line
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(tipR * 1.1, 0);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fxStyle === 'boogie_woogie') {
    // === 7. 《咒術》東堂葵「不義遊戲」咒力共振鎖定線 ===
    // Cursed-energy dashed cyan-purple lock beam + floating resonance rings along path!
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(x, y);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.8;
    ctx.setLineDash([12, 8]);
    ctx.stroke();
    ctx.strokeStyle = '#9B4DFF';
    ctx.lineWidth = 1.9;
    ctx.stroke();
    ctx.setLineDash([]);

    // Floating cursed energy diamond nodes along beam
    const nodes = Math.max(2, Math.floor(dist / 60));
    for (let i = 1; i < nodes; i++) {
      const t = i / nodes;
      const nx = sx + dx * t;
      const ny = sy + dy * t;
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(angle + Math.PI / 4);
      ctx.fillStyle = i % 2 === 0 ? '#00D4FF' : '#FFE600';
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.2;
      ctx.fillRect(-5, -5, 10, 10);
      ctx.strokeRect(-5, -5, 10, 10);
      ctx.restore();
    }

    // Rotating Cursed-Energy Target Lock Reticle at tip!
    ctx.translate(x, y);
    ctx.rotate(elapsed * 8);
    const r = Math.max(14, radius);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(155, 77, 255, 0.35)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r - 5, 0); ctx.lineTo(r + 5, 0);
    ctx.moveTo(0, -r - 5); ctx.lineTo(0, r + 5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fxStyle === 'kurapika_chain') {
    // === 5. 《獵人》酷拉皮卡「律法小指鏈 / 束縛中指鏈」 ===
    // Twin Scarlet Eyes Diamond Glints flashing near caster!
    ctx.save();
    ctx.translate(sx, sy - 28);
    for (const ex of [-8, 8]) {
      ctx.fillStyle = '#FF1E6E';
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ex, -5);
      ctx.lineTo(ex + 5, 0);
      ctx.lineTo(ex, 5);
      ctx.lineTo(ex - 5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Gleaming Silver-White Heavy Steel Chain Links!
    const linkStep = 16;
    const count = Math.max(2, Math.floor(dist / linkStep));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const lx = sx + dx * t;
      const ly = sy + dy * t;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle);
      ctx.fillStyle = i % 2 === 0 ? '#E8EEF5' : '#FFFFFF';
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.5, i % 2 === 0 ? 5.2 : 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Iconic Judgment Cross-Dagger Blade Tip (✝ Cross-Guard + Spearhead)!
    ctx.translate(x, y);
    ctx.rotate(angle);
    const tipR = Math.max(13, radius);
    // Golden Cross-guard
    ctx.fillStyle = '#FFE600';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.fillRect(-tipR * 0.45, -tipR * 0.88, 6, tipR * 1.76);
    ctx.strokeRect(-tipR * 0.45, -tipR * 0.88, 6, tipR * 1.76);
    // Silver-Crimson Judgment Blade Spearhead
    ctx.beginPath();
    ctx.moveTo(tipR * 1.65, 0);
    ctx.lineTo(-tipR * 0.1, -tipR * 0.55);
    ctx.lineTo(-tipR * 0.75, 0);
    ctx.lineTo(-tipR * 0.1, tipR * 0.55);
    ctx.closePath();
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.stroke();
    // Crimson judgment heart gem at hilt
    ctx.beginPath();
    ctx.arc(-tipR * 0.15, 0, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FF1E6E';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Classic Comic Energy Grapple Chain
  const linkStep = 18;
  const count = Math.max(2, Math.floor(dist / linkStep));
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    ctx.save();
    ctx.translate(sx + dx * t, sy + dy * t);
    ctx.rotate(angle);
    ctx.fillStyle = i % 2 === 0 ? color : '#FFFDF9';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, i % 2 === 0 ? 4.8 : 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.translate(x, y);
  ctx.rotate(angle);
  const tipR = Math.max(11, radius);
  ctx.beginPath();
  ctx.moveTo(tipR * 1.25, 0);
  ctx.lineTo(-tipR * 0.35, -tipR * 0.95);
  ctx.lineTo(-tipR * 0.05, -tipR * 0.3);
  ctx.lineTo(-tipR * 0.75, 0);
  ctx.lineTo(-tipR * 0.05, tipR * 0.3);
  ctx.lineTo(-tipR * 0.35, tipR * 0.95);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws an active Soul Bind Chain (Kurapika Chain Jail / Judgment Chain wrapping the target + floating ✝ Seal!)
 */
export function drawSoulBindLink(ctx, link, elapsed = 0) {
  const { sx, sy, tx, ty, maxDist = 210, color = '#FFE600', fxStyle = 'kurapika_chain', life = 1, maxLife = 2.5 } = link;
  const dist = Math.hypot(tx - sx, ty - sy);
  const tension = clamp(dist / maxDist, 0, 1);
  const dx = tx - sx;
  const dy = ty - sy;
  const angle = Math.atan2(dy, dx);
  const vib = tension > 0.72 ? Math.sin(elapsed * 55) * 4.5 : 0;

  ctx.save();
  // Taut silver-gold steel chain connecting caster & victim
  const count = Math.max(2, Math.floor(dist / 16));
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const lx = sx + dx * t - (dy / (dist || 1)) * vib * (i % 2 === 0 ? 1 : -1);
    const ly = sy + dy * t + (dx / (dist || 1)) * vib * (i % 2 === 0 ? 1 : -1);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.fillStyle = tension > 0.78 ? '#FF1E6E' : fxStyle === 'kurapika_chain' ? '#E8EEF5' : color;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.8, i % 2 === 0 ? 4.6 : 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Leash boundary circle around caster
  ctx.beginPath();
  ctx.arc(sx, sy, maxDist, 0, Math.PI * 2);
  ctx.strokeStyle = tension > 0.78 ? 'rgba(255, 30, 110, 0.58)' : 'rgba(255, 230, 0, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crossed Silver Chains Wrapped Tightly Around the Victim!
  ctx.save();
  ctx.translate(tx, ty);
  for (const rot of [-0.55, 0.55]) {
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();
    ctx.strokeStyle = tension > 0.78 ? '#FF1E6E' : '#F8FAFC';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Floating Kurapika Spinning Judgment Lock Ring + Cross Seal (✝) pulsing above bound enemy!
  ctx.save();
  ctx.rotate(elapsed * 4.5);
  ctx.beginPath();
  ctx.arc(0, 0, 29, 0, Math.PI * 2);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let sp = 0; sp < 4; sp++) {
    const a = (sp * Math.PI) / 2;
    ctx.fillStyle = tension > 0.78 ? '#FF1E6E' : '#FFE600';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.lineTo(Math.cos(a + 0.14) * 34, Math.sin(a + 0.14) * 34);
    ctx.lineTo(Math.cos(a - 0.14) * 34, Math.sin(a - 0.14) * 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  const bob = Math.sin(elapsed * 10) * 3;
  ctx.translate(0, -40 + bob);
  ctx.fillStyle = tension > 0.78 ? '#FF1E6E' : '#FFE600';
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 1.8;
  ctx.fillRect(-3.5, -11, 7, 22);
  ctx.strokeRect(-3.5, -11, 7, 22);
  ctx.fillRect(-10, -5, 20, 6);
  ctx.strokeRect(-10, -5, 20, 6);
  ctx.restore();

  // Remaining timer ring on victim
  ctx.beginPath();
  ctx.arc(tx, ty, 33, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(life / Math.max(0.1, maxLife), 0, 1));
  ctx.strokeStyle = tension > 0.78 ? '#FF1E6E' : COMIC_PALETTE.yellow;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws Todo's ICONIC Boogie Woogie CLAP (Two Comic Hands Clapping + Manga Shockwave + Twin Swap Portals)!
 */
export function drawSwapClapFx(ctx, ef) {
  const alpha = clamp(ef.life / Math.max(0.01, ef.maxLife), 0, 1);
  const progress = 1 - alpha;
  const { sx, sy, ex, ey, color = '#9B4DFF' } = ef;
  const mx = (sx + ex) / 2;
  const my = (sy + ey) / 2;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Cursed-energy connecting warp bolt between the two swapped spots
  const segs = 7;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const j = (i % 2 === 0 ? 1 : -1) * 18 * alpha;
    ctx.lineTo(sx + (ex - sx) * t + j, sy + (ey - sy) * t - j);
  }
  ctx.lineTo(ex, ey);
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 5.2;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.strokeStyle = '#00D4FF';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Twin Cursed-Energy Space-Warp Portals at both swapped coordinates
  for (const [px, py] of [[sx, sy], [ex, ey]]) {
    const r = 20 + progress * 48;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(155, 77, 255, 0.18)';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.strokeStyle = COMIC_PALETTE.yellow;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // CENTERPIECE: Two Bold Comic Hands Clapping Together ("パチン!!") at the midpoint!
  ctx.save();
  ctx.translate(mx, my);
  const pop = 1 + (1 - progress) * 0.25;
  ctx.scale(pop, pop);

  // Manga impact starburst behind hands
  ctx.beginPath();
  const spikes = 10;
  for (let i = 0; i < spikes * 2; i++) {
    const rr = i % 2 === 0 ? 38 : 18;
    const a = (i * Math.PI) / spikes;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = '#FFE600';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Left & Right stylized comic palms snapping together!
  const gap = Math.max(0, (0.35 - progress) * 14);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * (4 + gap), 2);
    ctx.rotate(side * -0.18);
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(side < 0 ? -15 : 0, -16, 15, 28, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Crisp Clap Spark Lines shooting up & down!
  ctx.strokeStyle = '#FF1E6E';
  ctx.lineWidth = 3;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, dir * 18);
    ctx.lineTo(0, dir * 34);
    ctx.moveTo(-10, dir * 15);
    ctx.lineTo(-18, dir * 28);
    ctx.moveTo(10, dir * 15);
    ctx.lineTo(18, dir * 28);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

/**
 * Draws pressurized white comic steam clouds & grapple speedlines for AoT ODM Gear Wall-Zip!
 */
export function drawOdmZipFx(ctx, ef) {
  const alpha = clamp(ef.life / Math.max(0.01, ef.maxLife), 0, 1);
  const { sx, sy, ex, ey } = ef;
  const dx = ex - sx;
  const dy = ey - sy;
  const dist = Math.hypot(dx, dy) || 1;
  const perpX = (-dy / dist) * 7;
  const perpY = (dx / dist) * 7;

  ctx.save();
  ctx.globalAlpha = alpha;
  // Twin taut ODM zip cables
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx + perpX * s, sy + perpY * s);
    ctx.lineTo(ex + perpX * s * 0.3, ey + perpY * s * 0.3);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Billowing Cel-Shaded White Gas Steam Puffs trailing behind the zip!
  const puffs = 5;
  for (let i = 0; i < puffs; i++) {
    const t = i / puffs;
    const px = sx + dx * t + (i % 2 === 0 ? 1 : -1) * perpX * 1.4;
    const py = sy + dy * t + (i % 2 === 0 ? 1 : -1) * perpY * 1.4;
    const r = (12 + (1 - t) * 14) * (1.25 - alpha * 0.3);
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws Naruto Shikamaru's Shadow Possession Ground Capture Ring + Rising Black Shadow Spikes!
 */
export function drawShadowBindHitFx(ctx, ef) {
  const alpha = clamp(ef.life / Math.max(0.01, ef.maxLife), 0, 1);
  const { sx, sy, ex, ey } = ef;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Matte black connecting shadow bridge
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Enemy shadow capture ring + rising shadow spikes!
  ctx.translate(ex, ey);
  ctx.beginPath();
  ctx.ellipse(0, 8, 36, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#111111';
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  for (const xOff of [-22, -8, 8, 22]) {
    ctx.beginPath();
    ctx.moveTo(xOff - 5, 6);
    ctx.lineTo(xOff, -24 - Math.abs(xOff % 10));
    ctx.lineTo(xOff + 5, 6);
    ctx.closePath();
    ctx.fillStyle = '#111111';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ctx.restore();
}
