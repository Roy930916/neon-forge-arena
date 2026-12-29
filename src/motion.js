// motion.js — Shared Non-Linear Dash Motion (Ease-Out Expo), Body Lean, Hair Inertia Drag,
// Weapon Recoil, Whirlwind Spin, Shield Overshoot Pop & Directional Camera Kick (Zero Time Freeze!)

import { clamp } from './balance.js';

/**
 * Ease-Out Expo curve: covers ~75% of distance in the first 35% of time for explosive launch + crisp brake!
 */
export function easeOutExpo(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.pow(2, -10 * t);
}

/**
 * Initializes lightweight motion/animation fields on any fighter or practice player.
 */
export function ensureMotionState(actor) {
  if (actor._motionInit) return actor;
  actor._motionInit = true;
  actor.leanAngle = 0;
  actor.leanTarget = 0;
  actor.spinAngle = 0;
  actor.spinVel = 0;
  actor.dashDragX = 0;
  actor.dashDragY = 0;
  actor.recoilX = 0;
  actor.recoilY = 0;
  actor.chargeVibe = 0;
  actor.dashAnim = null;
  actor.brakeTimer = 0;
  actor.brakeDir = 1;
  actor.shieldPopTimer = 0;
  actor.shieldHitTimer = 0;
  actor.shieldHitAngle = 0;
  return actor;
}

/**
 * Starts a smooth non-linear Ease-Out Expo dash (or instant teleport when opts.instant === true).
 */
export function startDashMotion(actor, sx, sy, ex, ey, opts = {}) {
  ensureMotionState(actor);
  const dx = ex - sx;
  const dy = ey - sy;
  const angle = Math.atan2(dy, dx);
  const dirSign = Math.cos(angle) >= 0 ? 1 : -1;

  if (opts.instant) {
    actor.x = ex;
    actor.y = ey;
    actor.dashAnim = null;
    actor.squashX = 0.78;
    actor.squashY = 1.24;
    actor.leanAngle = dirSign * 0.14;
    actor.dashDragX = -Math.cos(angle) * 5;
    actor.dashDragY = -Math.sin(angle) * 5;
    return;
  }

  const duration = opts.duration ?? 0.15;
  actor.dashAnim = {
    sx,
    sy,
    ex,
    ey,
    angle,
    dirSign,
    t: 0,
    duration,
    fxStyle: opts.fxStyle || '',
    chroma: opts.chroma || null,
    color: opts.color || '#00D4FF',
    pure: Boolean(opts.pure),
    segStep: opts.segStep || 1,
    ghostNext: 0.18,
    ghostIdx: 0,
    onTrail: opts.onTrail || null,
    onFinish: opts.onFinish || null,
  };
  actor.squashX = 1.35;
  actor.squashY = 0.72;
  actor.leanAngle = dirSign * 0.31; // ±18° forward lean
  actor.dashDragX = -Math.cos(angle) * 6;
  actor.dashDragY = -Math.sin(angle) * 6;
}

/**
 * Weapon firing recoil (compress + kick opposite aim direction).
 */
export function applyWeaponRecoil(actor, angle, strength = 1) {
  ensureMotionState(actor);
  const s = clamp(strength, 0.3, 2.2);
  const dirSign = Math.cos(angle) >= 0 ? 1 : -1;
  actor.recoilX = clamp((actor.recoilX || 0) - Math.cos(angle) * (4.5 * s), -12, 12);
  actor.recoilY = clamp((actor.recoilY || 0) - Math.sin(angle) * (4.5 * s), -12, 12);
  actor.leanAngle = -dirSign * Math.min(0.2, 0.09 * s);
  actor.squashX = Math.max(0.76, 1 - 0.15 * s);
  actor.squashY = Math.min(1.24, 1 + 0.15 * s);
  actor.dashDragX = Math.cos(angle) * Math.min(5.5, 2.6 * s);
  actor.dashDragY = Math.sin(angle) * Math.min(5.5, 2.6 * s);
}

/**
 * Melee swing forward lunge, body lean, or 360° whirlwind spin!
 */
export function applyMeleeMotion(actor, angle, isWhirlwind = false, flipDir = 1) {
  ensureMotionState(actor);
  const dirSign = Math.cos(angle) >= 0 ? 1 : -1;
  if (isWhirlwind) {
    actor.spinVel = 24 * flipDir;
    actor.squashX = 1.18;
    actor.squashY = 0.88;
  } else {
    actor.recoilX = Math.cos(angle) * 7.5;
    actor.recoilY = Math.sin(angle) * 7.5;
    actor.leanAngle = dirSign * 0.24;
    actor.squashX = 1.24;
    actor.squashY = 0.82;
    actor.dashDragX = -Math.cos(angle) * 4.5;
    actor.dashDragY = -Math.sin(angle) * 4.5;
  }
}

/**
 * Tether cast lean-back anticipation!
 */
export function applyTetherCastMotion(actor, angle) {
  ensureMotionState(actor);
  const dirSign = Math.cos(angle) >= 0 ? 1 : -1;
  actor.leanAngle = -dirSign * 0.18;
  actor.recoilX = -Math.cos(angle) * 4;
  actor.recoilY = -Math.sin(angle) * 4;
  actor.squashX = 0.88;
  actor.squashY = 1.14;
}

/**
 * Shield activation elastic pop & rim hit-flash trigger.
 */
export function triggerShieldPop(actor) {
  ensureMotionState(actor);
  actor.shieldPopTimer = 0.22;
}

export function triggerShieldHitFlash(actor, hitAngle) {
  ensureMotionState(actor);
  actor.shieldHitTimer = 0.18;
  actor.shieldHitAngle = hitAngle;
}

/**
 * Advances actor's Ease-Out Expo dash slide, end-brake rebound, lean, spin, recoil & hair drag.
 */
export function stepActorMotion(actor, dt, clampPosFn = null) {
  ensureMotionState(actor);

  // 1. Active Ease-Out Expo Dash Slide
  if (actor.dashAnim) {
    const d = actor.dashAnim;
    d.t = Math.min(1, d.t + dt / Math.max(0.04, d.duration));
    const eased = easeOutExpo(d.t);
    const nx = d.sx + (d.ex - d.sx) * eased;
    const ny = d.sy + (d.ey - d.sy) * eased;
    if (clampPosFn) {
      const clamped = clampPosFn(nx, ny);
      actor.x = clamped.x;
      actor.y = clamped.y;
    } else {
      actor.x = nx;
      actor.y = ny;
    }

    // Dynamic stretch + ±18° forward lean + 5-6px hair/hat drag
    const speedFactor = 1 - d.t * 0.55;
    actor.squashX = 1 + 0.35 * speedFactor;
    actor.squashY = 1 - 0.28 * speedFactor;
    actor.leanAngle = d.dirSign * 0.31 * speedFactor;
    actor.dashDragX = -Math.cos(d.angle) * (6 * speedFactor);
    actor.dashDragY = -Math.sin(d.angle) * (6 * speedFactor);

    // Emit live mid-dash afterimages / sparks / smoke
    if (d.onTrail && d.t >= d.ghostNext && d.t < 0.96) {
      d.onTrail(actor.x, actor.y, d.ghostIdx, d);
      d.ghostIdx += 1;
      d.ghostNext += 0.22;
    }

    if (d.t >= 1) {
      const onFinish = d.onFinish;
      // Trigger crisp brake snap-back (∓8° lean + rebound squash!)
      actor.brakeTimer = 0.13;
      actor.brakeDir = d.dirSign;
      actor.leanAngle = -d.dirSign * 0.14; // ∓8° brake tilt!
      actor.squashX = 0.82;
      actor.squashY = 1.2;
      actor.dashAnim = null;
      if (onFinish) onFinish(actor.x, actor.y, d);
    }
  } else {
    // 2. Smooth spring recovery for brake, lean, hair drag, recoil, spin
    if (actor.brakeTimer > 0) actor.brakeTimer = Math.max(0, actor.brakeTimer - dt);
    const recover = Math.min(1, dt * 14);
    actor.leanAngle += (0 - actor.leanAngle) * recover;
    actor.dashDragX += (0 - actor.dashDragX) * Math.min(1, dt * 12);
    actor.dashDragY += (0 - actor.dashDragY) * Math.min(1, dt * 12);
  }

  actor.recoilX += (0 - actor.recoilX) * Math.min(1, dt * 16);
  actor.recoilY += (0 - actor.recoilY) * Math.min(1, dt * 16);
  actor.chargeVibe = Math.max(0, (actor.chargeVibe || 0) - dt * 2.5);

  if (Math.abs(actor.spinVel) > 0.2) {
    actor.spinAngle += actor.spinVel * dt;
    actor.spinVel *= Math.pow(0.015, dt);
  } else {
    actor.spinVel = 0;
    actor.spinAngle += (0 - actor.spinAngle) * Math.min(1, dt * 18);
  }

  if (actor.shieldPopTimer > 0) actor.shieldPopTimer = Math.max(0, actor.shieldPopTimer - dt);
  if (actor.shieldHitTimer > 0) actor.shieldHitTimer = Math.max(0, actor.shieldHitTimer - dt);
}

/**
 * Returns elastic overshoot scale (0.5 -> 1.16 -> 1.0) for shield deployment pop.
 */
export function getShieldPopScale(actor) {
  if (!actor || !actor.shieldPopTimer || actor.shieldPopTimer <= 0) return 1;
  const p = 1 - actor.shieldPopTimer / 0.22;
  if (p < 0.5) return 0.55 + (p / 0.5) * 0.61; // overshoot to 1.16
  return 1.16 - ((p - 0.5) / 0.5) * 0.16;
}

/**
 * Directional Camera Kick (4-6px rapid spring kick — ZERO hitstop / ZERO time freeze!)
 */
export function applyCameraKick(st, angle, magnitude = 5) {
  if (!st) return;
  const mag = clamp(magnitude, 2, 7.5);
  st.camKickX = clamp((st.camKickX || 0) + Math.cos(angle) * mag, -8, 8);
  st.camKickY = clamp((st.camKickY || 0) + Math.sin(angle) * mag, -8, 8);
}

export function stepCameraKick(st, dt) {
  if (!st) return;
  const k = Math.min(1, dt * 18);
  st.camKickX = (st.camKickX || 0) * (1 - k);
  st.camKickY = (st.camKickY || 0) * (1 - k);
  if (Math.abs(st.camKickX) < 0.05) st.camKickX = 0;
  if (Math.abs(st.camKickY) < 0.05) st.camKickY = 0;
}
