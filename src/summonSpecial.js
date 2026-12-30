// summonSpecial.js — Distinct Bespoke Combat Mechanics for Street Summons:
// 1. 街頭瘋狗隊 (mad_dogs): Pack Ambush Flanking + Crouch '!' + Lunge Bite ('CHOMP!') + Slow + Pack Frenzy (+35% spd)!
// 2. 暴走發條機 (clockwork_bot): Wind-Up Speed Ramp (up to 2.15x) + Pinball Wall-Ricochet Ram ('BONK!') + Overheat Detonation shooting 4 spinning gears!

import { clamp } from './balance.js';
import { COMIC_PALETTE } from './comicFx.js';
import { audio } from './audio.js';

/**
 * Steps a single `mad_dogs` hound (returns true if handled).
 */
export function stepMadDogMinion(m, target, dt, hooks) {
  if (m.fxStyle !== 'mad_dogs') return false;
  if (!target) return true;

  if (!m.dogState) {
    m.dogState = 'chase';
    m.dogTimer = 0;
    m.biteCd = 0;
  }
  m.biteCd = Math.max(0, (m.biteCd || 0) - dt);

  const dx = target.x - m.x;
  const dy = target.y - m.y;
  const dist = Math.hypot(dx, dy) || 1;
  const toTarget = Math.atan2(dy, dx);
  m.frenzied = (target.dogBiteTimer || 0) > 0;
  const frenzyMul = m.frenzied ? 1.35 : 1.0;

  if (m.dogState === 'chase') {
    // Flank offset (-40°, 0°, +40°) so the 3 dogs encircle prey from left/center/right!
    const packSlot = ((m.packIdx || 0) % 3) - 1; // -1, 0, +1
    const flankA = dist > 95 ? toTarget + packSlot * 0.68 : toTarget;
    m.angle = toTarget;
    const spd = m.speed * 1.18 * frenzyMul;
    hooks.moveMinion(m, Math.cos(flankA) * spd * dt, Math.sin(flankA) * spd * dt);
    if (dist <= 118 && m.biteCd <= 0) {
      m.dogState = 'crouch';
      m.dogTimer = 0.18;
      m.lungeAngle = toTarget;
    }
  } else if (m.dogState === 'crouch') {
    m.dogTimer -= dt;
    m.lungeAngle = toTarget;
    m.angle = toTarget;
    if (m.dogTimer <= 0) {
      m.dogState = 'lunge';
      m.dogTimer = 0.22;
      m.lungeHit = false;
      if (hooks.isAudible?.()) audio.playDogBarkBite();
    }
  } else if (m.dogState === 'lunge') {
    m.dogTimer -= dt;
    const leapSpd = 560 * frenzyMul;
    m.angle = m.lungeAngle;
    hooks.moveMinion(m, Math.cos(m.lungeAngle) * leapSpd * dt, Math.sin(m.lungeAngle) * leapSpd * dt);
    if (!m.lungeHit && Math.hypot(target.x - m.x, target.y - m.y) <= m.radius + target.radius + 10) {
      m.lungeHit = true;
      m.biteCd = 0.55;
      target.dogBiteTimer = 1.6;
      if (target.slowTimer !== undefined) target.slowTimer = Math.max(target.slowTimer || 0, 1.4);
      const biteDmg = Math.round(m.damage * (m.frenzied ? 1.5 : 1.35));
      hooks.onHitTarget(target, biteDmg, 55, m.lungeAngle, m.color, m);
      hooks.onFloatText?.(target.x + (Math.random() - 0.5) * 18, target.y - 34, m.frenzied ? 'FRENZY CHOMP!' : 'CHOMP!', '#FF1E6E', 13);
      hooks.onSpawnSparks?.(target.x, target.y, '#FFFFFF', 6);
      m.dogState = 'recover';
      m.dogTimer = 0.36;
    } else if (m.dogTimer <= 0) {
      m.dogState = 'recover';
      m.dogTimer = 0.32;
    }
  } else {
    // Brief strafe/hop-out before next flank ambush
    m.dogTimer -= dt;
    const strafeDir = ((m.packIdx || 0) % 2 === 0 ? 1 : -1);
    const outA = toTarget + Math.PI * 0.65 * strafeDir;
    const spd = m.speed * 0.9 * frenzyMul;
    hooks.moveMinion(m, Math.cos(outA) * spd * dt, Math.sin(outA) * spd * dt);
    m.angle = toTarget;
    if (m.dogTimer <= 0) m.dogState = 'chase';
  }
  return true;
}

/**
 * Steps a single `clockwork_bot` runaway wind-up pinball robot (returns true if handled).
 */
export function stepClockworkMinion(m, target, dt, hooks) {
  if (m.fxStyle !== 'clockwork_bot') return false;

  if (!m.maxLife) m.maxLife = Math.max(2.5, m.life || 5);
  m.overdrive = clamp((m.maxLife - m.life) / Math.max(1, m.maxLife - 0.8), 0, 1);
  m.overheating = m.life <= 0.85;
  m.ramCd = Math.max(0, (m.ramCd || 0) - dt);

  if (m.cwAngle == null) {
    m.cwAngle = target ? Math.atan2(target.y - m.y, target.x - m.x) : (m.angle || 0);
  }
  // Gentle homing steering while rocketing forward like a runaway wind-up toy!
  if (target) {
    const desired = Math.atan2(target.y - m.y, target.x - m.x);
    let diff = desired - m.cwAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    m.cwAngle += clamp(diff, -1.65 * dt, 1.65 * dt);
  }

  const speedMul = 0.95 + m.overdrive * 1.2; // ramps up to 2.15x overdrive!
  const spd = m.speed * speedMul;
  const vx = Math.cos(m.cwAngle) * spd;
  const vy = Math.sin(m.cwAngle) * spd;
  m.angle = m.cwAngle;

  // Move & check wall / obstacle Pinball Ricochet!
  const bounceRes = hooks.movePinball(m, vx * dt, vy * dt);
  if (bounceRes.bouncedX || bounceRes.bouncedY) {
    let nvx = bounceRes.bouncedX ? -vx : vx;
    let nvy = bounceRes.bouncedY ? -vy : vy;
    m.cwAngle = Math.atan2(nvy, nvx);
    if (hooks.isAudible?.()) audio.playClockworkBounce();
    hooks.onSpawnSparks?.(m.x, m.y, '#FFE600', 5);
  }

  // Ram enemy on contact!
  if (target && m.ramCd <= 0 && Math.hypot(target.x - m.x, target.y - m.y) <= m.radius + target.radius + 6) {
    m.ramCd = 0.48;
    const hitA = Math.atan2(target.y - m.y, target.x - m.x);
    const ramDmg = Math.round(m.damage * (1.05 + m.overdrive * 0.45));
    if (hooks.isAudible?.()) audio.playClockworkBounce();
    hooks.onHitTarget(target, ramDmg, 115 + m.overdrive * 60, hitA, m.color, m);
    hooks.onFloatText?.(target.x, target.y - 36, m.overdrive > 0.65 ? 'OVERDRIVE BONK!' : 'BONK!', '#FFE600', 13);
    hooks.onSpawnSparks?.(m.x, m.y, m.color || '#B8FF00', 7);
    // Ricochet slightly off the rammed target like a bumper car!
    m.cwAngle = hitA + Math.PI + (Math.random() - 0.5) * 0.7;
  }

  return true;
}

/**
 * Triggers Clockwork Bot Spring-Snap Detonation (explosion + 4 bouncing spinning gears!)
 * Called when `m.fxStyle === 'clockwork_bot'` expires or gets destroyed.
 */
export function detonateClockworkBot(m, hooks) {
  if (m.fxStyle !== 'clockwork_bot') return false;
  if (hooks.isAudible?.()) audio.playAoeBlast(0.55);
  hooks.onExplosion?.(m.x, m.y, 68, Math.round(m.damage * 1.45), m);
  // Burst 4 spinning gears in a cross pattern that bounce off walls!
  const baseA = (m.cwAngle || 0) + Math.PI / 4;
  for (let g = 0; g < 4; g++) {
    const a = baseA + (g * Math.PI) / 2;
    hooks.onSpawnGear?.({
      x: m.x + Math.cos(a) * 14,
      y: m.y + Math.sin(a) * 14,
      vx: Math.cos(a) * 440,
      vy: Math.sin(a) * 440,
      angle: a,
      radius: 7,
      damage: Math.max(8, Math.round(m.damage * 0.55)),
      knockback: 45,
      color: m.color || '#FFE600',
      chroma: m.chroma,
      fxStyle: 'clockwork_gear',
      bouncesLeft: 1,
      life: 0.72,
    });
  }
  return true;
}

/**
 * Steps a 1:1 Player Shadow Clone (`shadow_clone`):
 * Moves chaotically & unpredictably like a real player (zig-zag juking, strafe fakes, sudden sidestep bursts, occasional ambush rush)
 * so opponents genuinely confuse clones for the real player! Detonates on contact, death, or expiry.
 * Returns { handled: boolean, detonated?: boolean }.
 */
export function stepShadowCloneMinion(m, target, dt, hooks) {
  if (m.fxStyle !== 'shadow_clone') return { handled: false, detonated: false };

  m.walkPhase = (m.walkPhase || 0) + dt * 1.15;
  m.cloneBurst = Math.max(0, (m.cloneBurst || 0) - dt);
  m.cloneMoveTimer = (m.cloneMoveTimer || 0) - dt;

  const toTarget = target ? Math.atan2(target.y - m.y, target.x - m.x) : (m.angle || 0);
  const distToTarget = target ? Math.hypot(target.x - m.x, target.y - m.y) : 999;

  if (m.cloneMoveTimer <= 0 || m.cloneMoveAngle == null) {
    m.cloneMoveTimer = 0.24 + Math.random() * 0.34;
    const roll = Math.random();
    const side = m.cloneStrafeDir || ((m.packIdx || 0) % 2 === 0 ? 1 : -1);
    if (Math.random() < 0.45) m.cloneStrafeDir = -side;

    if (roll < 0.36) {
      // Erratic lateral zig-zag juke around arena / enemy
      m.cloneMode = 'strafe';
      m.cloneMoveAngle = toTarget + side * (1.1 + Math.random() * 0.85);
    } else if (roll < 0.62) {
      // Feint dart / fake retreat in a random angle like dodging shots
      m.cloneMode = 'feint';
      m.cloneMoveAngle = Math.random() * Math.PI * 2;
    } else if (roll < 0.84) {
      // Chaotic weaving rush toward nearest enemy to threaten detonation
      m.cloneMode = 'rush';
      m.cloneMoveAngle = toTarget + (Math.random() - 0.5) * 0.65;
    } else {
      // Sudden micro-dash sidestep burst!
      m.cloneMode = 'hop';
      m.cloneBurst = 0.18;
      m.cloneMoveAngle = toTarget + side * (0.65 + Math.random() * 0.9);
      hooks.onSmokePuff?.(m.x, m.y);
    }
  }

  // Real-player-like speed (~260 px/s, bursting to ~400 px/s during micro-hops)
  const baseSpd = Math.max(252, m.speed * 1.05);
  const spd = m.cloneBurst > 0 ? baseSpd * 1.58 : baseSpd;
  const vx = Math.cos(m.cloneMoveAngle) * spd;
  const vy = Math.sin(m.cloneMoveAngle) * spd;

  const bounceRes = hooks.movePinball(m, vx * dt, vy * dt);
  if (bounceRes.bouncedX || bounceRes.bouncedY) {
    m.cloneMoveAngle = Math.atan2(bounceRes.bouncedY ? -vy : vy, bounceRes.bouncedX ? -vx : vx) + (Math.random() - 0.5) * 0.5;
    m.cloneMoveTimer = Math.min(m.cloneMoveTimer, 0.22);
  }

  // Aim like a real player: usually face target, occasionally flick in movement direction
  m.angle = target && distToTarget < 420 && m.cloneMode !== 'feint' ? toTarget : m.cloneMoveAngle;

  // Detonate on close proximity to enemy!
  if (target && distToTarget <= m.radius + target.radius + 14) {
    detonateShadowClone(m, hooks);
    return { handled: true, detonated: true };
  }

  return { handled: true, detonated: false };
}

/**
 * Triggers 1:1 Shadow Clone ninja-smoke explosion (on contact, shot down, or expiry).
 */
export function detonateShadowClone(m, hooks) {
  if (m.fxStyle !== 'shadow_clone') return false;
  if (hooks.isAudible?.()) audio.playAoeBlast(0.5);
  hooks.onSmokePuff?.(m.x, m.y);
  hooks.onExplosion?.(m.x, m.y, 72, Math.round(m.damage * 2.0), m);
  hooks.onFloatText?.(m.x, m.y - 34, 'POOF! 分身爆破!', '#FFE600', 13);
  return true;
}
