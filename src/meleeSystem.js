// meleeSystem.js — Shared Overhauled Melee Combat Mechanics Engine
// 1. Tap Fast Slash vs Hold Charged Heavy Cleave (0.25-0.65s, 55% move speed, 1.45x dmg, +20% range, shield shatter)
// 2. True 3-Stage Combo Rhythm (Stage 1 Lunge -> Stage 2 Wide Pull-In -> Stage 3 1.3x Finisher)
// 3. Sweetspot Blade-Tip Crit (Outer 30% deals 1.3x CRIT!!; Inner grip deals 0.85x)
// 4. Just-Parry Bullet Chop (-40% CD + 8% Ult Energy) & Melee-vs-Melee CLASH!!
// 5. 5 Distinct Weapon Mechanics: Zangetsu Wall-Pierce Wave, Santoryu 3-Stack Haki, Chainsaw Hold-to-Spin,
//    Water Breath 3-Stage Glide + Puddle, Street Pipe 1.8x Anti-Shield + Stage 2 BONK! Stun!

import { clamp, isInsideMeleeShape } from './balance.js';
import { COMIC_PALETTE, spawnWaterPuddle, spawnWhirlwindScratch } from './comicFx.js';
import { applyCameraKick, applyMeleeMotion, startDashMotion } from './motion.js';
import { audio } from './audio.js';

export const MELEE_CHARGE_MIN = 0.25;
export const MELEE_CHARGE_MAX = 0.65;
export const CHAINSAW_MAX_SPIN = 1.5;

/**
 * Ensures lightweight melee combo/charge/haki/stun fields exist on an actor.
 */
export function ensureMeleeState(actor) {
  if (actor._meleeInit) return actor;
  actor._meleeInit = true;
  actor.meleeComboStage = 0; // 0 -> next is 1, 1 -> next is 2, 2 -> next is 3
  actor.meleeComboTimer = 0;
  actor.meleeCharge = null; // { slot, ev, time, chimePlayed, baseRadius, arc, meleeShape }
  actor.chainsawSpin = null; // { slot, ev, elapsed, tickAccum, heat }
  actor.hakiStacks = 0; // 0..3 for Santoryu
  actor.stunTimer = 0; // micro-stun from Street Pipe BONK!
  actor.activeMeleeWindow = null; // { x, y, angle, radius, life } for Melee CLASH detection
  return actor;
}

/**
 * Begins holding a melee slot:
 * - Chainsaw (fxStyle === 'chainsaw' or modifier === 'whirlwind' + chainsaw): starts Hold-to-Spin immediately!
 * - All other melee skills: begins Hold-to-Charge (releasing <0.25s = Tap Fast Slash; >=0.25s = Charged Heavy Cleave!).
 */
export function beginMeleeHold(actor, slot, ev, angle, hooks) {
  ensureMeleeState(actor);
  const s = ev.skill;
  if (s.fxStyle === 'chainsaw') {
    actor.chainsawSpin = {
      slot,
      ev,
      elapsed: 0,
      tickAccum: 0.14, // fire first shred immediately
      heat: 0,
    };
    if (hooks.isAudible?.()) audio.playChainsawRev();
    return { mode: 'chainsaw' };
  }

  actor.meleeCharge = {
    slot,
    ev,
    angle,
    time: 0,
    chimePlayed: false,
    baseRadius: ev.physics.meleeRadius,
    arc: ev.physics.meleeArc,
    meleeShape: s.meleeShape || 'cone',
  };
  return { mode: 'charge' };
}

/**
 * Releases a held melee slot -> triggers either Tap Fast Slash, Charged Heavy Cleave, or ends Chainsaw Spin!
 */
export function releaseMeleeHold(actor, slot, angle, hooks) {
  ensureMeleeState(actor);

  // Release Chainsaw Hold-to-Spin -> apply cooldown cleanly
  if (actor.chainsawSpin && actor.chainsawSpin.slot === slot) {
    const spin = actor.chainsawSpin;
    actor.chainsawSpin = null;
    hooks.onConsumeCooldown?.(slot, spin.ev, true);
    return true;
  }

  // Release Normal/Charged Melee
  if (actor.meleeCharge && actor.meleeCharge.slot === slot) {
    const ch = actor.meleeCharge;
    actor.meleeCharge = null;
    const isCharged = ch.time >= MELEE_CHARGE_MIN;
    const chargeRatio = isCharged ? clamp((ch.time - MELEE_CHARGE_MIN) / (MELEE_CHARGE_MAX - MELEE_CHARGE_MIN), 0, 1) : 0;
    executeMeleeStrike(actor, slot, ch.ev, angle, { isCharged, chargeRatio }, hooks);
    return true;
  }
  return false;
}

/**
 * Steps ongoing melee charge timer, Chainsaw Hold-to-Spin continuous shredding, combo decay & stun recovery.
 */
export function stepMeleeState(actor, dt, currentAngle, hooks) {
  ensureMeleeState(actor);

  if (actor.stunTimer > 0) actor.stunTimer = Math.max(0, actor.stunTimer - dt);
  if (actor.meleeComboTimer > 0) {
    actor.meleeComboTimer = Math.max(0, actor.meleeComboTimer - dt);
    if (actor.meleeComboTimer <= 0) actor.meleeComboStage = 0;
  }
  if (actor.activeMeleeWindow) {
    actor.activeMeleeWindow.life -= dt;
    if (actor.activeMeleeWindow.life <= 0) actor.activeMeleeWindow = null;
  }

  // 1. Charge Hold progression (auto-releases at 0.9s max hold so it feels snappy)
  if (actor.meleeCharge) {
    const ch = actor.meleeCharge;
    ch.angle = currentAngle;
    ch.time += dt;
    actor.chargeVibe = ch.time >= MELEE_CHARGE_MIN ? 0.65 : 0.25;
    if (ch.time >= MELEE_CHARGE_MIN && !ch.chimePlayed) {
      ch.chimePlayed = true;
      if (hooks.isAudible?.()) audio.playMeleeChargeReady();
    }
    if (ch.time >= MELEE_CHARGE_MAX + 0.25) {
      releaseMeleeHold(actor, ch.slot, currentAngle, hooks);
    }
  }

  // 2. Chainsaw Hold-to-Spin continuous multi-hit shredding (up to 1.5s!)
  if (actor.chainsawSpin) {
    const sp = actor.chainsawSpin;
    sp.elapsed += dt;
    sp.heat = clamp(sp.elapsed / CHAINSAW_MAX_SPIN, 0, 1);
    sp.tickAccum += dt;
    actor.chargeVibe = 0.75 + sp.heat * 0.45;
    actor.spinVel = 26 * (sp.heat > 0.5 ? 1.25 : 1);

    if (sp.tickAccum >= 0.16) {
      sp.tickAccum = 0;
      executeChainsawTick(actor, sp.slot, sp.ev, currentAngle, sp.heat, hooks);
    }
    if (sp.elapsed >= CHAINSAW_MAX_SPIN) {
      releaseMeleeHold(actor, sp.slot, currentAngle, hooks);
    }
  }
}

/**
 * Evaluates Sweetspot Blade-Tip Crit (outer 30% -> 1.3x CRIT!!; inner 70% -> 0.85x)
 */
export function computeSweetspotMultiplier(actorX, actorY, targetX, targetY, slashRadius, meleeShape = 'cone') {
  if (meleeShape === 'circle' || meleeShape === 'square') {
    const dist = Math.hypot(targetX - actorX, targetY - actorY);
    return dist >= slashRadius * 0.72 ? { mul: 1.3, isCrit: true } : { mul: 1.0, isCrit: false };
  }
  const dist = Math.hypot(targetX - actorX, targetY - actorY);
  if (dist >= slashRadius * 0.68) return { mul: 1.3, isCrit: true };
  if (dist <= slashRadius * 0.42) return { mul: 0.85, isCrit: false };
  return { mul: 1.0, isCrit: false };
}

/**
 * Executes a single continuous tick of Chainsaw Hold-to-Spin shredding!
 */
function executeChainsawTick(actor, slot, ev, angle, heat, hooks) {
  const s = ev.skill;
  const r = Math.round(ev.physics.meleeRadius * (1.06 + heat * 0.12) * (hooks.sizeMul || 1));
  if (hooks.isAudible?.()) audio.playChainsawRev();
  hooks.onSpawnWhirlScratch?.(actor.x, actor.y, r);
  hooks.onPushSlashFx?.({
    kind: 'melee_slash',
    x: actor.x,
    y: actor.y,
    angle,
    radius: r,
    arc: Math.PI * 2,
    meleeShape: 'cone',
    color: s.color,
    chroma: s.chroma,
    fxStyle: 'chainsaw',
    whirlwind: true,
    flipDir: 1,
    heat,
    life: 0.2,
    maxLife: 0.2,
  });
  hooks.onSpawnSparks?.(actor.x + Math.cos(angle) * (r * 0.75), actor.y + Math.sin(angle) * (r * 0.75), heat > 0.55 ? '#FF1E6E' : '#FF6B00', 5);

  const tickDmg = Math.max(7, Math.round(s.damage * (0.34 + heat * 0.12)));
  hooks.onStrikeArea?.({
    actor,
    slot,
    ev,
    angle,
    radius: r,
    arc: Math.PI * 2,
    shape: 'cone',
    whirlwind: true,
    damage: tickDmg,
    knockback: Math.round(ev.physics.knockback * 0.35),
    comboStage: 1,
    isCharged: false,
    isPipe: false,
    hakiBurst: false,
    skipSweetspot: true,
  });
}

/**
 * Executes a full Tap / Charged / 3-Stage Combo Melee Strike with all 5 weapon mechanics!
 */
export function executeMeleeStrike(actor, slot, ev, angle, opts = {}, hooks = {}) {
  ensureMeleeState(actor);
  const s = ev.skill;
  const fx = s.fxStyle || '';
  const isCharged = Boolean(opts.isCharged);
  const chargeRatio = opts.chargeRatio || 0;
  const isWhirl = s.modifier === 'whirlwind';
  const shape = s.meleeShape || 'cone';

  // Advance 3-Stage Combo Rhythm (1 -> 2 -> 3 -> 1)
  const maxStage = Math.max(2, Math.min(3, s.dashSegments || 2));
  actor.meleeComboStage = (actor.meleeComboStage % maxStage) + 1;
  actor.meleeComboTimer = 1.8;
  const stage = actor.meleeComboStage;

  // Check Santoryu 3-Stack Haki Burst!
  const hakiBurst = fx === 'santoryu' && actor.hakiStacks >= 3;
  if (hakiBurst) actor.hakiStacks = 0;

  // Compute Range, Arc, Damage, Knockback & Lunge!
  const stageRadiusMul = stage === 2 ? 1.12 : stage === 3 ? 1.18 : 1.0;
  const chargeRadiusMul = isCharged ? 1.2 : 1.0;
  const hakiRadiusMul = hakiBurst ? 1.25 : 1.0;
  const r = Math.round(ev.physics.meleeRadius * (hooks.sizeMul || 1) * (isWhirl ? 1.12 : 1) * stageRadiusMul * chargeRadiusMul * hakiRadiusMul);
  const arc = isWhirl ? Math.PI * 2 : Math.min(Math.PI * 1.65, ev.physics.meleeArc * (stage === 2 ? 1.16 : 1) * (isCharged ? 1.12 : 1));

  const stageDmgMul = stage === 3 ? 1.3 : 1.0;
  const chargeDmgMul = isCharged ? 1.45 : 1.0;
  const hakiDmgMul = hakiBurst ? 1.35 : 1.0;
  const totalDamage = Math.round(s.damage * stageDmgMul * chargeDmgMul * hakiDmgMul);
  const totalKb = Math.round(ev.physics.knockback * (isCharged ? 1.55 : stage === 3 ? 1.3 : 1.0));

  // Forward Step-In Lunge (Tap 38px, Charged 78px, Water Breath 52px, Santoryu Haki Burst 115px!)
  const lungeDist = hakiBurst
    ? 115
    : isCharged
    ? 78
    : fx === 'water_breath'
    ? 52
    : isWhirl
    ? 20
    : 38;
  const sx = actor.x;
  const sy = actor.y;
  const targetPos = hooks.computeLungeTarget ? hooks.computeLungeTarget(sx, sy, angle, lungeDist) : { x: sx + Math.cos(angle) * lungeDist, y: sy + Math.sin(angle) * lungeDist };
  startDashMotion(actor, sx, sy, targetPos.x, targetPos.y, {
    duration: hakiBurst ? 0.13 : 0.1,
    fxStyle: fx,
    pure: false,
  });

  // Alternating forehand / backhand flip + spin
  actor.meleeFlip = stage % 2 === 0 ? -1 : 1;
  applyMeleeMotion(actor, angle, isWhirl, actor.meleeFlip);

  // Bespoke SFX
  if (hooks.isAudible?.()) {
    if (isCharged) audio.playMeleeHeavyCleave();
    else if (fx === 'street_pipe') audio.playPipeBonk();
    else if (fx === 'water_breath') audio.playWaterSplash();
    else audio.playMeleeSlash(clamp(totalDamage / 95, 0.25, 1));
  }

  // Track short active clash window for Melee-vs-Melee CLASH!!
  actor.activeMeleeWindow = { x: targetPos.x, y: targetPos.y, angle, radius: r, life: 0.18 };

  // Floor decals for Whirlwind / Water Breath Stage 3
  if (isWhirl) hooks.onSpawnWhirlScratch?.(targetPos.x, targetPos.y, r);
  if (fx === 'water_breath' && (stage >= 3 || isCharged)) {
    hooks.onSpawnWaterPuddle?.(targetPos.x + Math.cos(angle) * (r * 0.55), targetPos.y + Math.sin(angle) * (r * 0.55), 34);
  }

  // Push dynamic progress-sweeping Melee Slash VFX
  hooks.onPushSlashFx?.({
    kind: 'melee_slash',
    x: targetPos.x,
    y: targetPos.y,
    angle,
    radius: r,
    arc,
    meleeShape: shape,
    color: s.color,
    chroma: s.chroma,
    fxStyle: fx,
    whirlwind: isWhirl,
    flipDir: actor.meleeFlip,
    comboStage: stage,
    charged: isCharged,
    hakiBurst,
    life: isCharged || stage >= 3 ? 0.32 : 0.26,
    maxLife: isCharged || stage >= 3 ? 0.32 : 0.26,
  });

  if (hakiBurst) {
    hooks.onFloatText?.(targetPos.x, targetPos.y - 46, '煉獄鬼斬!!', '#B8FF00', 16);
  } else if (isCharged) {
    hooks.onFloatText?.(targetPos.x, targetPos.y - 44, '蓄力重劈!!', '#FFE600', 15);
  }

  // Resolve Area Hit + Sweetspot Tip Crit + Pull-In (Stage 2) + Anti-Shield Pipe BONK! + Bullet Chop!
  hooks.onStrikeArea?.({
    actor,
    slot,
    ev,
    angle,
    radius: r,
    arc,
    shape,
    whirlwind: isWhirl,
    damage: totalDamage,
    knockback: totalKb,
    comboStage: stage,
    isCharged,
    isPipe: fx === 'street_pipe',
    hakiBurst,
    skipSweetspot: false,
  });

  // Zangetsu / SwordWave modifier (Charged Zangetsu wave scales bigger & pierces obstacles!)
  if (s.modifier === 'swordWave') {
    const waveMul = isCharged ? 1.35 + chargeRatio * 0.2 : 1.0;
    const waveSpd = ev.physics.meleeWaveSpeed * (isCharged ? 1.2 : 1.0) * (hooks.projSpeedMul || 1);
    hooks.onSpawnSwordWave?.({
      x: targetPos.x + Math.cos(angle) * 26,
      y: targetPos.y + Math.sin(angle) * 26,
      vx: Math.cos(angle) * waveSpd,
      vy: Math.sin(angle) * waveSpd,
      angle,
      radius: Math.max(16, Math.round(r * 0.24 * waveMul)),
      damage: Math.max(12, Math.round(totalDamage * 0.55)),
      knockback: Math.round(totalKb * 0.5),
      color: s.color,
      chroma: s.chroma,
      fxStyle: fx || 'sword_wave',
      pierceWalls: fx === 'zangetsu' && isCharged,
      life: (ev.physics.meleeWaveRange * waveMul) / waveSpd,
    });
  }

  // Consume segment charge / cooldown
  hooks.onConsumeCooldown?.(slot, ev, isCharged);
}

/**
 * Grants Santoryu Haki stack (0..3) when hitting an enemy or chopping a projectile.
 */
export function grantSantoryuHaki(actor, fxStyle, hooks) {
  if (fxStyle !== 'santoryu') return;
  ensureMeleeState(actor);
  if (actor.hakiStacks < 3) {
    actor.hakiStacks += 1;
    if (actor.hakiStacks === 3) {
      if (hooks?.isAudible?.()) audio.playHakiReady();
      hooks?.onFloatText?.(actor.x, actor.y - 44, '霸氣滿層!!', '#FFE600', 14);
    }
  }
}

/**
 * Just-Parry Bullet Chop reward: -40% melee cooldown + +8% Q Ultimate energy!
 */
export function applyBulletChopReward(actor, slot, hooks) {
  if (!actor) return;
  actor.ultEnergy = Math.min(100, (actor.ultEnergy || 0) + 8);
  if (actor.cooldowns && slot != null && actor.cooldowns[slot] > 0) {
    actor.cooldowns[slot] *= 0.6;
  }
  hooks?.onFloatText?.(actor.x, actor.y - 40, '見切 -40%CD +8%大招', '#00D4FF', 12);
}

export { applyCameraKick, spawnWaterPuddle, spawnWhirlwindScratch };
