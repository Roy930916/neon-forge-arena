// skillSpecials.js — Pure Node/Browser-Safe Shared Mechanics for All 16 Differentiated Skills
// Keeps Practice Range (workshop.js), Offline Arena (arena.js) & Online Server (gameRoom.js) 100% consistent!

import { clamp } from './balance.js';

/**
 * Computes destination for `instant_tp`: phases cleanly through obstacles and nudges out if landing inside one!
 */
export function computePhaseTeleportTarget(sx, sy, angle, dist, radius, worldW, worldH, collidesFn) {
  let tx = clamp(sx + Math.cos(angle) * dist, radius + 14, worldW - radius - 14);
  let ty = clamp(sy + Math.sin(angle) * dist, radius + 14, worldH - radius - 14);
  if (!collidesFn || !collidesFn(tx, ty, radius)) {
    return { x: tx, y: ty, phased: true };
  }
  // Try nudging slightly forward past the wall, then backward, then radially so player never gets stuck inside obstacle
  for (let offset = 16; offset <= 110; offset += 16) {
    const fx = clamp(tx + Math.cos(angle) * offset, radius + 14, worldW - radius - 14);
    const fy = clamp(ty + Math.sin(angle) * offset, radius + 14, worldH - radius - 14);
    if (!collidesFn(fx, fy, radius)) return { x: fx, y: fy, phased: true };
    const bx = clamp(tx - Math.cos(angle) * offset, radius + 14, worldW - radius - 14);
    const by = clamp(ty - Math.sin(angle) * offset, radius + 14, worldH - radius - 14);
    if (!collidesFn(bx, by, radius)) return { x: bx, y: by, phased: true };
  }
  return { x: sx, y: sy, phased: false };
}

/**
 * Segment-vs-circle intersection for Physical Riot Shield Walls (`riot_wall`).
 */
export function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy || 1;
  const t = clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
  const cx = x1 + vx * t;
  const cy = y1 + vy * t;
  return { dist: Math.hypot(px - cx, py - cy), cx, cy, t };
}

/**
 * Creates a Physical Deployable Riot Wall entity perpendicular to caster's aim angle.
 */
export function createRiotWallEntity(id, ownerId, casterX, casterY, angle, hp, duration, color, chroma = '') {
  const dist = 52;
  const cx = casterX + Math.cos(angle) * dist;
  const cy = casterY + Math.sin(angle) * dist;
  const halfW = 48;
  const perp = angle + Math.PI / 2;
  return {
    id,
    ownerId,
    x: cx,
    y: cy,
    angle,
    x1: cx - Math.cos(perp) * halfW,
    y1: cy - Math.sin(perp) * halfW,
    x2: cx + Math.cos(perp) * halfW,
    y2: cy + Math.sin(perp) * halfW,
    thickness: 12,
    hp: Math.max(95, Math.round(hp * 1.15)),
    maxHp: Math.max(95, Math.round(hp * 1.15)),
    life: Math.max(2.6, duration + 0.8),
    maxLife: Math.max(2.6, duration + 0.8),
    color: color || '#1D5BFF',
    chroma: chroma || '',
    flash: 0,
  };
}

/**
 * Computes Heavy Sniper (`heavy_sniper`) Longshot distance damage multiplier (1.0x up to 1.38x beyond 320px).
 */
export function computeSniperLongshotMul(sx, sy, hitX, hitY) {
  if (sx == null || sy == null) return { mul: 1, isLongshot: false };
  const dist = Math.hypot(hitX - sx, hitY - sy);
  if (dist < 240) return { mul: 1, isLongshot: false };
  const t = clamp((dist - 240) / 260, 0, 1);
  const mul = Math.round((1 + t * 0.38) * 100) / 100;
  return { mul, isLongshot: mul >= 1.18 };
}

/**
 * Checks if a fighter currently has Absolute Defense (`hero_cape`) Super Armor (immune to KB, pull, swap, slow, stun).
 */
export function hasSuperArmor(fighter) {
  return Boolean(fighter && (fighter.shieldHp || 0) > 0 && fighter.shieldFxStyle === 'hero_cape');
}

/**
 * Adds an Explosive Nail stack (`nail_gun`) onto a target. Returns { burst: boolean, stacks: number }.
 */
export function addNailStack(target, attacker, damage, color) {
  if (!target.nailData) {
    target.nailData = { stacks: 0, timer: 0, attacker: null, perDmg: 10, color: '#FF6B00' };
  }
  const nd = target.nailData;
  nd.stacks += 1;
  nd.timer = 0.72;
  nd.attacker = attacker;
  nd.perDmg = Math.max(8, Math.round(damage * 0.32));
  nd.color = color || '#FF6B00';
  if (nd.stacks >= 3) {
    const burstDmg = Math.max(26, Math.round(damage * 0.85));
    nd.stacks = 0;
    nd.timer = 0;
    return { burst: true, burstDmg, stacks: 3 };
  }
  return { burst: false, burstDmg: 0, stacks: nd.stacks };
}

/**
 * Checks whether a point (px, py) lies inside the forward Table Flip (`table_flip`) seismic fan wave.
 */
export function isInsideTableFlipCone(sx, sy, aimAngle, range, px, py, pr = 0) {
  const dx = px - sx;
  const dy = py - sy;
  const dist = Math.hypot(dx, dy);
  if (dist > range + pr) return false;
  if (dist < 28 + pr) return true;
  let diff = Math.atan2(dy, dx) - aimAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= 0.96; // ~110° forward seismic cone
}
