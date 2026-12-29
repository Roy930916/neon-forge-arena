// ultimates.js — Shared Client-Side Q Ultimate Activation, 0.45s Telegraph Resolution, Active Simulation & Rendering
// Used by both Practice Range (workshop.js) and Local Combat Arena (arena.js) so Ultimate tuning lives in one place!

import { DEFAULT_ULTIMATE, SKILL_SLOT_COUNT, clamp, evaluateUltimate } from './balance.js';
import {
  COMIC_PALETTE,
  drawAwakenPillarFx,
  drawComicBeam,
  drawComicShrineZone,
  drawComicUltCutIn,
  drawComicUltLineTelegraph,
  drawCornerSpeedlines,
  drawUltAwakenAura,
  drawUltMeteor,
  spawnShrineCutDecal,
} from './comicFx.js';
import { applyCameraKick, applyWeaponRecoil } from './motion.js';
import { audio } from './audio.js';

/**
 * Triggers a fighter's configured Q Ultimate (consuming 100% energy, playing Cut-In, and spawning
 * either a 0.45s fair warning telegraph or instant domain/time-stop/meteor/awaken effect).
 */
export function triggerUltimateCast(st, fighter, ultConfig, tx, ty, hooks) {
  const ev = fighter.ultEval || evaluateUltimate(ultConfig || DEFAULT_ULTIMATE);
  if (!ev.valid) return { ok: false, reason: '大招點數超過 100 點上限！' };

  const u = ev.ultimate;
  const ph = ev.physics;
  const angle = Math.atan2(ty - fighter.y, tx - fighter.x);
  fighter.angle = angle;
  fighter.ultEnergy = 0;
  fighter.ultReadyPlayed = false;
  hooks.onExpr?.(fighter, 'attack', 0.75);

  audio.playUltCutIn();
  st.ultCutIn = {
    ultType: u.type,
    title: `${ev.def.name}!!`,
    color: ev.def.color,
    casterName: hooks.casterName ?? fighter.name ?? 'YOU',
    avatar: hooks.avatar ?? fighter.avatar,
    timer: 0.78,
    maxTimer: 0.78,
  };
  st.shake = Math.min(6, (st.shake || 0) + (fighter.isPlayer !== false ? 3.5 : 2.0));

  const worldW = hooks.worldW;
  const worldH = hooks.worldH;

  if (u.type === 'kame_beam') {
    audio.playUltCharge();
    if (fighter.castLock !== undefined) fighter.castLock = Math.max(fighter.castLock, 0.45);
    fighter.chargeVibe = 1.0;
    st.ultTelegraphs.push({
      ownerId: fighter.id || 'player',
      owner: fighter,
      ultType: 'kame_beam',
      sx: fighter.x,
      sy: fighter.y,
      angle,
      width: ph.beamWidth,
      length: Math.max(worldW, worldH),
      timer: 0.45,
      duration: 0.45,
      ev,
    });
  } else if (u.type === 'shrine_domain') {
    audio.playAoeBlast(0.9);
    st.ultDomains.push({
      ownerId: fighter.id || 'player',
      owner: fighter,
      x: fighter.x,
      y: fighter.y,
      radius: ph.domainRadius,
      slashDamage: ph.domainSlashDamage,
      tickAccum: 0,
      life: ph.domainDuration,
      maxLife: ph.domainDuration,
    });
  } else if (u.type === 'the_world') {
    audio.playTimeStop();
    st.timeStops.push({
      ownerId: fighter.id || 'player',
      owner: fighter,
      x: fighter.x,
      y: fighter.y,
      radius: ph.stopRadius,
      finishDamage: ph.stopFinishDamage,
      isUlt: true,
      life: ph.stopDuration,
      maxLife: ph.stopDuration,
    });
    st.floatTexts.push({
      x: fighter.x,
      y: fighter.y - 44,
      text: 'THE WORLD!!',
      bg: COMIC_PALETTE.yellow,
      size: 18,
      isComicPop: true,
      tilt: -0.08,
      life: 0.9,
      maxLife: 0.9,
    });
  } else if (u.type === 'serious_punch') {
    audio.playSeriousCharge();
    if (fighter.castLock !== undefined) fighter.castLock = Math.max(fighter.castLock, 0.5);
    fighter.chargeVibe = 1.0;
    hooks.onExpr?.(fighter, 'serious', 0.55);
    st.ultTelegraphs.push({
      ownerId: fighter.id || 'player',
      owner: fighter,
      ultType: 'serious_punch',
      sx: fighter.x,
      sy: fighter.y,
      angle,
      width: ph.punchWidth,
      length: ph.punchLength,
      coneHalfAngle: ph.punchConeHalfAngle || 0.44,
      coreRange: ph.punchCoreRange || 235,
      timer: 0.5,
      duration: 0.5,
      ev,
    });
  } else if (u.type === 'meteor_drop') {
    audio.playAoeCharge();
    st.ultMeteors.push({
      ownerId: fighter.id || 'player',
      owner: fighter,
      tx: clamp(tx, 56, worldW - 56),
      ty: clamp(ty, 56, worldH - 56),
      radius: ph.meteorRadius,
      damage: ph.meteorDamage,
      craterDuration: ph.craterDuration,
      timer: ph.meteorDelay,
      duration: ph.meteorDelay,
    });
  } else if (u.type === 'super_awaken') {
    audio.playUltAwaken();
    fighter.awakenTimer = ph.awakenDuration;
    fighter.awakenDmgMul = ph.awakenDmgMul;
    const fxOut = hooks.fxList || st.effects || st.slashes;
    if (fxOut) fxOut.push({ kind: 'awaken_pillar', x: fighter.x, y: fighter.y, life: 0.48, maxLife: 0.48 });
    st.scorchMarks?.push({ x: fighter.x, y: fighter.y, r: 58, seed: 0.8, fxStyle: 'table_flip', life: 3.4, maxLife: 3.4 });
    hooks.onAwakenStart?.(fighter, ph);
  }

  return { ok: true, ev };
}

/**
 * Advances all active Ultimate entities (Cut-In, 0.45s Telegraphs, Kamehameha Beams,
 * Shrine Domains, Meteors) for one frame dt using adapter callbacks for damage/effects.
 */
export function stepActiveUltimates(st, dt, hooks) {
  const worldW = hooks.worldW;
  const worldH = hooks.worldH;
  const fxList = hooks.fxList; // st.slashes (practice) or st.effects (arena)

  if (st.ultCutIn) {
    st.ultCutIn.timer -= dt;
    if (st.ultCutIn.timer <= 0) st.ultCutIn = null;
  }

  // 1. 0.45s Ultimate Line Telegraphs -> release Kamehameha Beam or Serious Punch!
  for (let i = (st.ultTelegraphs || []).length - 1; i >= 0; i--) {
    const ut = st.ultTelegraphs[i];
    ut.timer -= dt;
    if (!ut.owner || (ut.owner.alive === false)) {
      st.ultTelegraphs.splice(i, 1);
      continue;
    }
    ut.sx = ut.owner.x;
    ut.sy = ut.owner.y;
    ut.owner.chargeVibe = 0.85;
    if (ut.timer <= 0) {
      const ph = ut.ev.physics;
      if (ut.ultType === 'kame_beam') {
        audio.playBeamFire();
        applyCameraKick(st, ut.angle + Math.PI, 5.5);
        st.ultBeams.push({
          ownerId: ut.ownerId,
          owner: ut.owner,
          angle: ut.angle,
          width: ph.beamWidth,
          tickDamage: ph.beamTickDamage,
          tickAccum: 0,
          life: ph.beamDuration,
          maxLife: ph.beamDuration,
          color: ut.ev.def.color,
        });
      } else if (ut.ultType === 'serious_punch') {
        audio.playBarrelBoom();
        const len = ut.length || ph.punchLength || 760;
        const ha = ut.coneHalfAngle || ph.punchConeHalfAngle || 0.44;
        const coreR = ut.coreRange || ph.punchCoreRange || 235;
        const ex = clamp(ut.sx + Math.cos(ut.angle) * len, 20, worldW - 20);
        const ey = clamp(ut.sy + Math.sin(ut.angle) * len, 20, worldH - 20);
        st.shake = Math.min(6.5, (st.shake || 0) + (ut.owner?.isPlayer !== false ? 4.5 : 2.4));
        fxList.push({ kind: 'serious_punch', sx: ut.sx, sy: ut.sy, ex, ey, angle: ut.angle, length: len, coneHalfAngle: ha, color: '#FF3B30', life: 0.56, maxLife: 0.56 });
        st.scorchMarks.push({ x: ut.sx + Math.cos(ut.angle) * (len * 0.42), y: ut.sy + Math.sin(ut.angle) * (len * 0.42), r: len * 0.34, seed: 1.5, fxStyle: 'table_flip', life: 3.5, maxLife: 3.5 });
        st.floatTexts.push({ x: ut.sx + Math.cos(ut.angle) * 72, y: ut.sy - 48, text: '必殺・認真一拳!!', bg: '#FF3B30', size: 20, isComicPop: true, tilt: -0.1, life: 0.95, maxLife: 0.95 });
        if (hooks.hitCone) {
          hooks.hitCone(ut.owner, ut.ownerId, ut.sx, ut.sy, ut.angle, len, ha, coreR, ph.punchDamage, ph.punchKnockback, '#FF3B30', 'dash');
        } else {
          hooks.hitLine(ut.owner, ut.ownerId, ut.sx, ut.sy, ex, ey, ph.punchWidth * 0.9, ph.punchDamage, ph.punchKnockback, ut.angle, '#FF3B30', 'dash');
        }
      }
      st.ultTelegraphs.splice(i, 1);
    }
  }

  // 2. Continuous Sweeping Kamehameha Beams
  for (let i = (st.ultBeams || []).length - 1; i >= 0; i--) {
    const ub = st.ultBeams[i];
    ub.life -= dt;
    if (!ub.owner || (ub.owner.alive === false)) {
      st.ultBeams.splice(i, 1);
      continue;
    }
    let diff = ub.owner.angle - ub.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ub.angle += clamp(diff, -1.25 * dt, 1.25 * dt);
    ub.tickAccum += dt;
    // Continuous beam firing recoil jitter & streaming speed sparks!
    ub.owner.chargeVibe = 0.75;
    applyWeaponRecoil(ub.owner, ub.angle, 0.35);
    if (Math.random() < 0.55 && hooks.spawnShards) {
      const dist = 45 + Math.random() * 240;
      const side = (Math.random() < 0.5 ? 1 : -1) * (ub.width * 0.45);
      const sx = ub.owner.x + Math.cos(ub.angle) * dist - Math.sin(ub.angle) * side;
      const sy = ub.owner.y + Math.sin(ub.angle) * dist + Math.cos(ub.angle) * side;
      hooks.spawnShards(sx, sy, ub.color || '#00D4FF', 1);
    }
    if (ub.tickAccum >= 0.18) {
      ub.tickAccum = 0;
      const sx = ub.owner.x + Math.cos(ub.angle) * 26;
      const sy = ub.owner.y + Math.sin(ub.angle) * 26;
      const len = Math.max(worldW, worldH);
      const ex = clamp(sx + Math.cos(ub.angle) * len, 0, worldW);
      const ey = clamp(sy + Math.sin(ub.angle) * len, 0, worldH);
      hooks.hitLine(ub.owner, ub.ownerId, sx, sy, ex, ey, ub.width * 0.55, ub.tickDamage, 75, ub.angle, ub.color, 'projectile');
    }
    if (ub.life <= 0) {
      if (fxList) fxList.push({ kind: 'smoke_puff', x: ub.owner.x + Math.cos(ub.angle) * 26, y: ub.owner.y + Math.sin(ub.angle) * 26, life: 0.3, maxLife: 0.3 });
      st.ultBeams.splice(i, 1);
    }
  }

  // 3. Malevolent Shrine Domains (slashing + persistent floor slash decals + caster CD acceleration!)
  for (let i = (st.ultDomains || []).length - 1; i >= 0; i--) {
    const ud = st.ultDomains[i];
    ud.life -= dt;
    ud.tickAccum += dt;
    hooks.onDomainTickOwner?.(ud, dt);
    if (ud.tickAccum >= 0.36) {
      ud.tickAccum = 0;
      if (st.decals) {
        const ra = Math.random() * Math.PI * 2;
        const rd = Math.random() * ud.radius * 0.72;
        spawnShrineCutDecal(st.decals, ud.x + Math.cos(ra) * rd, ud.y + Math.sin(ra) * rd, Math.random() * Math.PI, 24 + Math.random() * 14);
      }
      hooks.hitCircle(ud.owner, ud.ownerId, ud.x, ud.y, ud.radius, ud.slashDamage, 24, COMIC_PALETTE.enemyPink, 'aoe', true);
    }
    if (ud.life <= 0) st.ultDomains.splice(i, 1);
  }

  // 4. Falling Flaming Meteors ("天礙震星")
  for (let i = (st.ultMeteors || []).length - 1; i >= 0; i--) {
    const um = st.ultMeteors[i];
    um.timer -= dt;
    if (um.timer <= 0) {
      audio.playUltMeteor();
      st.shake = Math.min(6.5, (st.shake || 0) + (um.owner?.isPlayer !== false ? 4 : 2.2));
      fxList.push({ kind: 'shield_wave', x: um.tx, y: um.ty, r: um.radius * 1.12, color: '#FFFFFF', life: 0.24, maxLife: 0.24 });
      fxList.push({ kind: 'starburst', x: um.tx, y: um.ty, r: um.radius, color: '#FF6B00', seed: 2.3, life: 0.45, maxLife: 0.45 });
      st.scorchMarks.push({ x: um.tx, y: um.ty, r: um.radius * 0.92, seed: 2.3, fxStyle: 'table_flip', life: um.craterDuration, maxLife: um.craterDuration });
      st.hazardZones.push({ ownerId: um.ownerId, owner: um.owner, x: um.tx, y: um.ty, radius: um.radius * 0.85, dps: 22, fxStyle: '', tickAccum: 0, life: um.craterDuration, maxLife: um.craterDuration });
      hooks.spawnShards(um.tx, um.ty, '#FF6B00', 22);
      hooks.hitCircle(um.owner, um.ownerId, um.tx, um.ty, um.radius, um.damage, 240, '#FF6B00', 'aoe', false);
      st.ultMeteors.splice(i, 1);
    }
  }
}

/**
 * Shared render helpers for Ultimate ground zones, telegraphs, beams, meteors & Cut-In banner.
 */
export function renderUltimateGroundLayer(ctx, st) {
  for (const ud of st.ultDomains || []) drawComicShrineZone(ctx, ud, st.elapsed);
}

export function renderUltimateTelegraphLayer(ctx, st) {
  for (const ut of st.ultTelegraphs || []) {
    // Inward-contracting charge pressure rings + ground fissure cracks under caster feet!
    const p = clamp(1 - ut.timer / Math.max(0.01, ut.duration), 0, 1);
    const col = ut.ev?.def?.color || '#00D4FF';
    ctx.save();
    ctx.translate(ut.sx, ut.sy);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const r = 14 + p * 26;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    for (let k = 0; k < 2; k++) {
      const rp = (p * 2.2 + k * 0.5) % 1;
      ctx.beginPath();
      ctx.arc(0, 0, (1 - rp) * 68 + 16, 0, Math.PI * 2);
      ctx.strokeStyle = k === 0 ? col : COMIC_PALETTE.ink;
      ctx.lineWidth = 2.0;
      ctx.globalAlpha = 0.35 + rp * 0.55;
      ctx.stroke();
    }
    ctx.restore();
    drawComicUltLineTelegraph(ctx, ut, st.elapsed);
  }
}

export function renderUltimateTopLayer(ctx, st, worldW, worldH, findOwner) {
  for (const ub of st.ultBeams || []) {
    const owner = ub.owner || findOwner?.(ub.ownerId);
    if (!owner || owner.alive === false) continue;
    const len = Math.max(worldW, worldH);
    const sx = owner.x + Math.cos(ub.angle) * 26;
    const sy = owner.y + Math.sin(ub.angle) * 26;
    const ex = clamp(sx + Math.cos(ub.angle) * len, 0, worldW);
    const ey = clamp(sy + Math.sin(ub.angle) * len, 0, worldH);
    drawComicBeam(ctx, {
      fxStyle: 'kame_beam',
      sx,
      sy,
      ex,
      ey,
      width: ub.life < 0.22 ? ub.width * (ub.life / 0.22) : ub.width * (0.94 + Math.sin((st.elapsed || 0) * 32) * 0.08),
      color: ub.color || '#00D4FF',
      life: Math.min(0.3, ub.life),
      maxLife: 0.35,
    });
  }
  for (const um of st.ultMeteors || []) drawUltMeteor(ctx, um, st.elapsed);
}

export function renderUltimateOverlay(ctx, w, h, st) {
  if ((st.ultTelegraphs && st.ultTelegraphs.length > 0) || (st.ultBeams && st.ultBeams.length > 0)) {
    const activeCol = st.ultTelegraphs?.[0]?.ev?.def?.color || st.ultBeams?.[0]?.color || '#111111';
    drawCornerSpeedlines(ctx, w, h, 0.28, activeCol, st.elapsed || 0);
  }
  if (st.driftSpeedlineTimer > 0) {
    drawCornerSpeedlines(ctx, w, h, Math.min(0.28, st.driftSpeedlineTimer * 0.9), st.driftSpeedlineColor || '#FFE600', st.elapsed || 0);
  }
  if (st.ultCutIn) drawComicUltCutIn(ctx, w, h, st.ultCutIn);
}

export { drawAwakenPillarFx, drawUltAwakenAura };
