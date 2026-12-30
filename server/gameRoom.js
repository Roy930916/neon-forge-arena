// server/gameRoom.js — Authoritative 2-4P Physics, Interactive Map Props (Barrels/Pads/Airdrop), All 11 Modifiers & Combo Engine

import {
  DEFAULT_ULTIMATE,
  SKILL_SLOT_COUNT,
  STANDARD_FIGHTER_STATS,
  clamp,
  computeGrenadeFalloff,
  evaluateSkill,
  evaluateUltimate,
  isInsideMeleeShape,
} from '../src/balance.js';
import { WORLD_H, WORLD_W, getMapConfig } from '../src/maps.js';
import { sanitizeAvatar } from '../src/avatar.js';
import { generateLegalRandomSkill } from '../src/bot.js';
import {
  addNailStack,
  computePhaseTeleportTarget,
  computeSniperLongshotMul,
  createRiotWallEntity,
  hasSuperArmor,
  isInsideTableFlipCone,
  pointToSegmentDist,
} from '../src/skillSpecials.js';

export { WORLD_W, WORLD_H };
const TICK_RATE = 60;
const DT = 1 / TICK_RATE;
const BROADCAST_EVERY = 2; // 30 Hz snapshots

export function createArenaObstacles(mapId = 'arena') {
  return getMapConfig(mapId).obstacles;
}

export class GameRoom {
  constructor(roomCode, hostPeer, onEmpty, roomOptions = {}) {
    this.roomCode = roomCode;
    this.onEmpty = onEmpty;
    this.roomOptions = {
      randomBox: Boolean(roomOptions?.randomBox),
      urfMode: Boolean(roomOptions?.urfMode),
      noSummon: Boolean(roomOptions?.noSummon),
      objective: roomOptions?.objective === 'koth' ? 'koth' : 'deathmatch',
      maxPlayers: Math.max(2, Math.min(4, Number(roomOptions?.maxPlayers) || 2)),
      mapId: roomOptions?.mapId || 'arena',
    };
    this.maxPlayers = this.roomOptions.maxPlayers;
    this.peers = new Map(); // playerId ('p1'..'p4') -> { ws, build, rematchReady }
    this.peers.set('p1', hostPeer);
    this.interval = null;
    this.tickCount = 0;
    this.state = null;
    this.nextEntityId = 1;
    this.pendingEvents = [];
  }

  isFull() {
    return this.peers.size >= this.maxPlayers;
  }

  inProgress() {
    return Boolean(this.state && !this.state.matchOver);
  }

  getLobbyRoster() {
    return [...this.peers.entries()].map(([id, peer]) => {
      const ultEv = evaluateUltimate(peer.build?.ultimate || DEFAULT_ULTIMATE);
      return {
        id,
        isHost: id === 'p1',
        name: peer.build?.name || id.toUpperCase(),
        avatar: sanitizeAvatar(peer.build?.avatar),
        ultIcon: ultEv.def.icon,
        ultName: ultEv.def.short,
      };
    });
  }

  addGuest(guestPeer) {
    if (this.isFull()) return null;
    const ids = ['p1', 'p2', 'p3', 'p4'];
    const freeId = ids.find((id) => !this.peers.has(id));
    if (!freeId) return null;
    this.peers.set(freeId, guestPeer);
    this.broadcast({
      type: 'room_update',
      roomCode: this.roomCode,
      playerCount: this.peers.size,
      maxPlayers: this.maxPlayers,
      roster: this.getLobbyRoster(),
    });
    return freeId;
  }

  checkAutoStart() {
    if (this.peers.size >= this.maxPlayers) {
      this.startMatch();
    }
  }

  forceStartByHost() {
    if (this.peers.size >= 2 && !this.inProgress()) {
      this.startMatch();
    }
  }

  removePeer(playerId) {
    this.peers.delete(playerId);
    if (this.state && !this.state.matchOver) {
      const f = this.state.fighters.find((x) => x.id === playerId);
      if (f) {
        f.alive = false;
        f.hp = 0;
      }
      if (this.peers.size < 2) {
        this.stopLoop();
        for (const [, peer] of this.peers) {
          this.sendJson(peer.ws, { type: 'opponent_left', message: '對手已離開房間。' });
        }
      } else {
        this.checkMatchWinner();
      }
    } else {
      this.broadcast({
        type: 'room_update',
        roomCode: this.roomCode,
        playerCount: this.peers.size,
        maxPlayers: this.maxPlayers,
        roster: this.getLobbyRoster(),
      });
    }
    if (this.peers.size === 0) {
      this.stopLoop();
      this.onEmpty?.(this.roomCode);
    }
  }

  sendJson(ws, payload) {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(payload));
  }

  broadcast(payload) {
    const raw = JSON.stringify(payload);
    for (const [, peer] of this.peers) {
      if (peer.ws && peer.ws.readyState === 1) peer.ws.send(raw);
    }
  }

  buildRandomBoxLoadout(baseName, avatar) {
    const pool = this.roomOptions.noSummon
      ? ['projectile', 'aoe', 'dash', 'shield', 'melee', 'tether']
      : ['projectile', 'aoe', 'dash', 'shield', 'summon', 'melee', 'tether'];
    const pickType = () => pool[Math.floor(Math.random() * pool.length)];
    const s0 = generateLegalRandomSkill(pickType(), []);
    const s1 = generateLegalRandomSkill(pickType(), [s0]);
    const s2 = generateLegalRandomSkill(pickType(), [s0, s1]);
    return { name: `${baseName || '盲盒'} 🎲`, accent: s0.color, avatar, skills: [s0, s1, s2] };
  }

  createFighter(id, build, x, y, angle) {
    const skillEvals = build.skills.map((sk) => evaluateSkill(sk));
    const ultEval = evaluateUltimate(build.ultimate || DEFAULT_ULTIMATE);
    const maxCharges = skillEvals.map((ev) => (ev.skill.type === 'dash' || ev.skill.type === 'melee' ? ev.physics.dashSegments : 1));
    return {
      id,
      name: build.name,
      accent: build.accent || skillEvals[0].skill.color,
      radius: STANDARD_FIGHTER_STATS.hitboxRadius,
      maxHp: STANDARD_FIGHTER_STATS.maxHp,
      hp: STANDARD_FIGHTER_STATS.maxHp,
      moveSpeed: STANDARD_FIGHTER_STATS.moveSpeed,
      knockbackResist: STANDARD_FIGHTER_STATS.knockbackResist / 100,
      skillEvals,
      ultEval,
      ultEnergy: 15,
      awakenTimer: 0,
      awakenDmgMul: 1,
      x,
      y,
      vx: 0,
      vy: 0,
      kbVx: 0,
      kbVy: 0,
      inputX: 0,
      inputY: 0,
      angle,
      cooldowns: new Array(SKILL_SLOT_COUNT).fill(0),
      maxCooldowns: skillEvals.map((ev) => ev.skill.cooldown),
      charges: [...maxCharges],
      maxCharges,
      comboTimers: new Array(SKILL_SLOT_COUNT).fill(0),
      segDelays: new Array(SKILL_SLOT_COUNT).fill(0),
      shieldHp: 0,
      shieldTimer: 0,
      shieldModifier: 'none',
      dodgeInvuln: 0,
      spawnInvuln: 0,
      respawnTimer: 0,
      castLock: 0,
      flash: 0,
      markTimer: 0,
      markType: null,
      comboLockTimer: 0,
      slowTimer: 0,
      rootTimer: 0,
      nailData: null,
      bassPulseTimer: 0,
      thunderRamCds: new Map(),
      stunTimer: 0,
      dogBiteTimer: 0,
      meleeComboStage: 0,
      meleeComboTimer: 0,
      meleeCharge: null,
      chainsawSpin: null,
      hakiStacks: 0,
      activeMeleeWindow: null,
      dashSegmentIdx: 0,
      alive: true,
      kills: 0,
      damageDealt: 0,
      zoneTickAccum: 0,
    };
  }

  getSpawnPoints(count) {
    if (count === 2) {
      return [
        { x: 240, y: WORLD_H / 2, a: 0 },
        { x: WORLD_W - 240, y: WORLD_H / 2, a: Math.PI },
      ];
    }
    if (count === 3) {
      return [
        { x: 260, y: WORLD_H - 240, a: -0.45 },
        { x: WORLD_W - 260, y: WORLD_H - 240, a: Math.PI + 0.45 },
        { x: WORLD_W / 2, y: 185, a: Math.PI / 2 },
      ];
    }
    return [
      { x: 240, y: 215, a: 0.6 },
      { x: WORLD_W - 240, y: 215, a: Math.PI - 0.6 },
      { x: 240, y: WORLD_H - 215, a: -0.6 },
      { x: WORLD_W - 240, y: WORLD_H - 215, a: -Math.PI + 0.6 },
    ];
  }

  startMatch() {
    this.stopLoop();
    if (this.peers.size < 2) return;
    const mapCfg = getMapConfig(this.roomOptions.mapId);
    const peerEntries = [...this.peers.entries()];
    const spawns = this.getSpawnPoints(peerEntries.length);

    const fighters = peerEntries.map(([id, peer], idx) => {
      peer.rematchReady = false;
      const activeBuild = this.roomOptions.randomBox
        ? this.buildRandomBoxLoadout(peer.build.name, peer.build.avatar)
        : peer.build;
      peer.activeBuild = activeBuild;
      const sp = spawns[idx % spawns.length];
      return this.createFighter(id, activeBuild, sp.x, sp.y, sp.a);
    });

    const startRadius = Math.hypot(WORLD_W / 2, WORLD_H / 2) + 40;
    this.pendingEvents = [];
    this.tickCount = 0;
    this.state = {
      elapsed: 0,
      introTimer: 1.2,
      matchOver: false,
      obstacles: mapCfg.obstacles,
      barrels: mapCfg.barrels,
      pads: mapCfg.pads,
      airdropPoints: mapCfg.airdropPoints,
      respawnPoints: mapCfg.respawnPoints,
      airdrop: null,
      airdropTimer: 10,
      hazardZones: [],
      vortexZones: [],
      timeStops: [],
      iaidoMarks: [],
      ultBeams: [],
      ultDomains: [],
      ultMeteors: [],
      ultTelegraphs: [],
      koth: this.roomOptions.objective === 'koth'
        ? {
            enabled: true,
            x: WORLD_W / 2,
            y: WORLD_H / 2,
            radius: 135,
            progressById: {},
            holderId: null,
            holderName: '',
            holderColor: '#1D5BFF',
            contested: false,
            topProgress: 0,
            timeLeft: 90,
            overtime: false,
          }
        : null,
      fighters,
      projectiles: [],
      tethers: [],
      soulBinds: [],
      grenades: [],
      telegraphs: [],
      minions: [],
      waterPuddles: [],
      riotWalls: [],
      decoys: [],
      oilSlicks: [],
      rollingBalls: [],
      zone: {
        x: WORLD_W / 2,
        y: WORLD_H / 2,
        radius: startRadius,
        minRadius: 170,
        shrinkDelay: 15,
        shrinkSpeed: 13,
      },
    };

    for (const [playerId, peer] of this.peers) {
      this.sendJson(peer.ws, {
        type: 'match_start',
        roomCode: this.roomCode,
        you: playerId,
        mapId: mapCfg.id,
        mapName: mapCfg.name,
        world: { w: WORLD_W, h: WORLD_H },
        obstacles: mapCfg.obstacles,
        fighters: fighters.map((f) => ({
          id: f.id,
          name: f.name,
          accent: f.accent,
          maxHp: f.maxHp,
          avatar: sanitizeAvatar(this.peers.get(f.id)?.build?.avatar),
          build: this.peers.get(f.id)?.activeBuild || this.peers.get(f.id)?.build || null,
          skills: f.skillEvals.map((ev) => ({
            name: ev.skill.name,
            type: ev.skill.type,
            color: ev.skill.color,
            dashSegments: ev.skill.dashSegments,
          })),
        })),
      });
    }

    this.interval = setInterval(() => this.step(), Math.round(1000 / TICK_RATE));
  }

  stopLoop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  handleInput(playerId, msg) {
    if (!this.state || this.state.matchOver) return;
    const f = this.state.fighters.find((x) => x.id === playerId);
    if (!f || !f.alive) return;
    const rawX = Number(msg.moveX) || 0;
    const rawY = Number(msg.moveY) || 0;
    const len = Math.hypot(rawX, rawY);
    f.inputX = len > 1 ? rawX / len : clamp(rawX, -1, 1);
    f.inputY = len > 1 ? rawY / len : clamp(rawY, -1, 1);
    if (Number.isFinite(Number(msg.aimX)) && Number.isFinite(Number(msg.aimY))) {
      f.angle = Math.atan2(Number(msg.aimY) - f.y, Number(msg.aimX) - f.x);
    }
  }

  handleCast(playerId, msg) {
    if (!this.state || this.state.matchOver || this.state.introTimer > 0) return;
    const f = this.state.fighters.find((x) => x.id === playerId);
    if (!f || !f.alive || (f.stunTimer || 0) > 0) return;
    const slot = Number(msg.slot);
    if (!Number.isInteger(slot) || slot < 0 || slot >= SKILL_SLOT_COUNT) return;
    const tx = clamp(Number(msg.tx) || f.x + Math.cos(f.angle) * 200, 0, WORLD_W);
    const ty = clamp(Number(msg.ty) || f.y + Math.sin(f.angle) * 200, 0, WORLD_H);
    this.tryCastSkill(f, slot, tx, ty);
  }

  handleMeleeHold(playerId, msg) {
    if (!this.state || this.state.matchOver || this.state.introTimer > 0) return;
    const f = this.state.fighters.find((x) => x.id === playerId);
    if (!f || !f.alive || (f.stunTimer || 0) > 0) return;
    const slot = Number(msg.slot);
    if (!Number.isInteger(slot) || slot < 0 || slot >= SKILL_SLOT_COUNT) return;
    const ev = f.skillEvals[slot];
    if (!ev || ev.skill.type !== 'melee') {
      this.handleCast(playerId, msg);
      return;
    }
    if (f.cooldowns[slot] > 0 || f.segDelays[slot] > 0 || f.castLock > 0) return;
    if (this.state.timeStops.some((tz) => tz.ownerId !== f.id && Math.hypot(f.x - tz.x, f.y - tz.y) <= tz.radius + f.radius)) return;
    const tx = clamp(Number(msg.tx) || f.x + Math.cos(f.angle) * 200, 0, WORLD_W);
    const ty = clamp(Number(msg.ty) || f.y + Math.sin(f.angle) * 200, 0, WORLD_H);
    const angle = Math.atan2(ty - f.y, tx - f.x);
    f.angle = angle;
    f.spawnInvuln = 0;

    if (ev.skill.fxStyle === 'chainsaw') {
      f.chainsawSpin = { slot, ev, elapsed: 0, tickAccum: 0.14, heat: 0 };
      this.pendingEvents.push({ kind: 'chainsaw_rev', x: Math.round(f.x), y: Math.round(f.y) });
    } else {
      f.meleeCharge = { slot, ev, angle, time: 0, chimePlayed: false };
    }
  }

  handleMeleeRelease(playerId, msg) {
    if (!this.state || this.state.matchOver || this.state.introTimer > 0) return;
    const f = this.state.fighters.find((x) => x.id === playerId);
    if (!f || !f.alive) return;
    const slot = Number(msg.slot);
    if (!Number.isInteger(slot) || slot < 0 || slot >= SKILL_SLOT_COUNT) return;
    const tx = clamp(Number(msg.tx) || f.x + Math.cos(f.angle) * 200, 0, WORLD_W);
    const ty = clamp(Number(msg.ty) || f.y + Math.sin(f.angle) * 200, 0, WORLD_H);
    const angle = Math.atan2(ty - f.y, tx - f.x);
    this.releaseMeleeHoldServer(f, slot, angle);
  }

  consumeMeleeCooldownServer(f, slot, ev, isHeavy = false) {
    const cdMul = this.roomOptions.urfMode ? 0.5 : 1.18;
    const fullCd = (ev.skill.cooldown + ev.windupSec) * cdMul;
    f.charges[slot] = Math.max(0, f.charges[slot] - 1);
    f.segDelays[slot] = 0.15;
    if (isHeavy || f.charges[slot] <= 0) {
      f.charges[slot] = 0;
      f.comboTimers[slot] = 0;
      f.cooldowns[slot] = fullCd;
      f.maxCooldowns[slot] = fullCd;
    } else {
      f.comboTimers[slot] = 2.6;
    }
  }

  releaseMeleeHoldServer(f, slot, angle) {
    if (f.chainsawSpin && f.chainsawSpin.slot === slot) {
      const sp = f.chainsawSpin;
      f.chainsawSpin = null;
      this.consumeMeleeCooldownServer(f, slot, sp.ev, true);
      return true;
    }
    if (f.meleeCharge && f.meleeCharge.slot === slot) {
      const ch = f.meleeCharge;
      f.meleeCharge = null;
      const isCharged = ch.time >= 0.25;
      const chargeRatio = isCharged ? clamp((ch.time - 0.25) / 0.4, 0, 1) : 0;
      this.executeMeleeStrikeServer(f, slot, ch.ev, angle, { isCharged, chargeRatio });
      return true;
    }
    return false;
  }

  executeChainsawTickServer(f, slot, ev, angle, heat) {
    const st = this.state;
    const s = ev.skill;
    const r = Math.round(ev.physics.meleeRadius * (1.06 + heat * 0.12));
    this.pendingEvents.push({
      kind: 'melee_slash',
      ownerId: f.id,
      x: Math.round(f.x),
      y: Math.round(f.y),
      angle,
      radius: r,
      arc: Math.PI * 2,
      meleeShape: 'cone',
      color: s.color,
      chroma: s.chroma || '',
      fxStyle: 'chainsaw',
      whirlwind: true,
      flipDir: 1,
      heat: Math.round(heat * 100) / 100,
      heavy: 0.45,
    });
    const tickDmg = Math.max(7, Math.round(s.damage * (0.34 + heat * 0.12)));
    this.resolveMeleeAreaServer(f, slot, ev, angle, r, Math.PI * 2, 'cone', true, tickDmg, Math.round(ev.physics.knockback * 0.35), {
      comboStage: 1,
      isCharged: false,
      isPipe: false,
      hakiBurst: false,
      skipSweetspot: true,
    });
  }

  executeMeleeStrikeServer(fighter, slot, ev, angle, opts = {}) {
    const st = this.state;
    const s = ev.skill;
    const fx = s.fxStyle || '';
    const isCharged = Boolean(opts.isCharged);
    const chargeRatio = opts.chargeRatio || 0;
    const isWhirl = s.modifier === 'whirlwind';
    const shape = s.meleeShape || 'cone';

    const maxStage = Math.max(2, Math.min(3, s.dashSegments || 2));
    fighter.meleeComboStage = ((fighter.meleeComboStage || 0) % maxStage) + 1;
    fighter.meleeComboTimer = 1.8;
    const stage = fighter.meleeComboStage;

    const hakiBurst = fx === 'santoryu' && (fighter.hakiStacks || 0) >= 3;
    if (hakiBurst) fighter.hakiStacks = 0;

    const stageRadiusMul = stage === 2 ? 1.12 : stage === 3 ? 1.18 : 1.0;
    const chargeRadiusMul = isCharged ? 1.2 : 1.0;
    const hakiRadiusMul = hakiBurst ? 1.25 : 1.0;
    const r = Math.round(ev.physics.meleeRadius * (isWhirl ? 1.12 : 1) * stageRadiusMul * chargeRadiusMul * hakiRadiusMul);
    const arc = isWhirl ? Math.PI * 2 : Math.min(Math.PI * 1.65, ev.physics.meleeArc * (stage === 2 ? 1.16 : 1) * (isCharged ? 1.12 : 1));

    const stageDmgMul = stage === 3 ? 1.3 : 1.0;
    const chargeDmgMul = isCharged ? 1.45 : 1.0;
    const hakiDmgMul = hakiBurst ? 1.35 : 1.0;
    const totalDamage = Math.round(s.damage * stageDmgMul * chargeDmgMul * hakiDmgMul);
    const totalKb = Math.round(ev.physics.knockback * (isCharged ? 1.55 : stage === 3 ? 1.3 : 1.0));

    // Forward step-in lunge
    const lungeDist = hakiBurst ? 115 : isCharged ? 78 : fx === 'water_breath' ? 52 : isWhirl ? 20 : 38;
    const steps = 6;
    const stepD = lungeDist / steps;
    for (let k = 0; k < steps; k++) {
      const nx = clamp(fighter.x + Math.cos(angle) * stepD, fighter.radius + 12, WORLD_W - fighter.radius - 12);
      const ny = clamp(fighter.y + Math.sin(angle) * stepD, fighter.radius + 12, WORLD_H - fighter.radius - 12);
      if (this.collidesAnyObstacle(nx, ny, fighter.radius)) break;
      fighter.x = nx;
      fighter.y = ny;
    }

    fighter.meleeFlip = stage % 2 === 0 ? -1 : 1;
    fighter.activeMeleeWindow = { x: fighter.x, y: fighter.y, angle, radius: r, life: 0.18 };

    if (fx === 'water_breath' && (stage >= 3 || isCharged)) {
      st.waterPuddles.push({
        ownerId: fighter.id,
        x: Math.round(fighter.x + Math.cos(angle) * (r * 0.55)),
        y: Math.round(fighter.y + Math.sin(angle) * (r * 0.55)),
        radius: 38,
        life: 3.0,
        maxLife: 3.0,
      });
    }

    this.pendingEvents.push({
      kind: 'melee_slash',
      ownerId: fighter.id,
      x: Math.round(fighter.x),
      y: Math.round(fighter.y),
      angle,
      radius: r,
      arc,
      meleeShape: shape,
      color: s.color,
      chroma: s.chroma || '',
      fxStyle: fx,
      whirlwind: isWhirl,
      flipDir: fighter.meleeFlip,
      comboStage: stage,
      charged: isCharged,
      hakiBurst,
      heavy: clamp(totalDamage / 95, 0.25, 1),
    });

    if (hakiBurst) {
      this.pendingEvents.push({ kind: 'float_pop', x: Math.round(fighter.x), y: Math.round(fighter.y - 46), text: '煉獄鬼斬!!', color: '#B8FF00', size: 16 });
    } else if (isCharged) {
      this.pendingEvents.push({ kind: 'float_pop', x: Math.round(fighter.x), y: Math.round(fighter.y - 44), text: '蓄力重劈!!', color: '#FFE600', size: 15 });
    }

    this.resolveMeleeAreaServer(fighter, slot, ev, angle, r, arc, shape, isWhirl, totalDamage, totalKb, {
      comboStage: stage,
      isCharged,
      isPipe: fx === 'street_pipe',
      hakiBurst,
      skipSweetspot: false,
    });

    if (s.modifier === 'swordWave') {
      const waveMul = isCharged ? 1.35 + chargeRatio * 0.2 : 1.0;
      const waveSpd = ev.physics.meleeWaveSpeed * (isCharged ? 1.2 : 1.0) * (this.roomOptions.urfMode ? 1.35 : 1);
      st.projectiles.push({
        id: this.nextEntityId++,
        ownerId: fighter.id,
        owner: fighter,
        x: fighter.x + Math.cos(angle) * (fighter.radius + 10),
        y: fighter.y + Math.sin(angle) * (fighter.radius + 10),
        vx: Math.cos(angle) * waveSpd,
        vy: Math.sin(angle) * waveSpd,
        angle,
        radius: Math.max(16, Math.round(r * 0.24 * waveMul)),
        damage: Math.max(12, Math.round(totalDamage * 0.55)),
        knockback: Math.round(totalKb * 0.5),
        color: s.color,
        chroma: s.chroma || '',
        visualModel: 'blade',
        customPolygon: null,
        modifier: 'pierce',
        fxStyle: fx || 'sword_wave',
        isSwordWave: true,
        pierceWalls: fx === 'zangetsu' && isCharged,
        bouncesLeft: 0,
        hitIds: new Set(),
        sourceType: 'projectile',
        life: (ev.physics.meleeWaveRange * waveMul) / waveSpd,
      });
    }

    if (slot != null) this.consumeMeleeCooldownServer(fighter, slot, ev, isCharged);
  }

  resolveMeleeAreaServer(fighter, slot, ev, angle, r, arc, shape, isWhirl, damage, knockback, meta) {
    const st = this.state;
    const s = ev.skill;
    const fx = s.fxStyle || '';
    const inCone = (tx, ty, tr) => isInsideMeleeShape(fighter.x, fighter.y, angle, r, arc, shape, isWhirl, tx, ty, tr);

    // 1. Just-Parry Bullet Chop (-40% CD + 8% Ult Energy + Santoryu Haki!)
    let choppedAny = false;
    for (let pi = st.projectiles.length - 1; pi >= 0; pi--) {
      const pr = st.projectiles[pi];
      if (pr.ownerId === fighter.id) continue;
      if (inCone(pr.x, pr.y, pr.radius + 8)) {
        choppedAny = true;
        if (s.modifier === 'deflect') {
          pr.ownerId = fighter.id;
          pr.owner = fighter;
          pr.vx = -pr.vx * 1.4;
          pr.vy = -pr.vy * 1.4;
          pr.angle = Math.atan2(pr.vy, pr.vx);
          pr.color = '#00D4FF';
          pr.life = Math.max(pr.life, 0.9);
          pr.hitIds?.clear();
          this.pendingEvents.push({ kind: 'melee_deflect', x: Math.round(pr.x), y: Math.round(pr.y), reflected: true, justParry: true });
        } else {
          this.pendingEvents.push({ kind: 'melee_deflect', x: Math.round(pr.x), y: Math.round(pr.y), reflected: false, justParry: true });
          st.projectiles.splice(pi, 1);
        }
      }
    }
    if (choppedAny) {
      fighter.ultEnergy = Math.min(100, (fighter.ultEnergy || 0) + 8);
      if (slot != null && fighter.cooldowns[slot] > 0) fighter.cooldowns[slot] *= 0.6;
      this.pendingEvents.push({ kind: 'float_pop', x: Math.round(fighter.x), y: Math.round(fighter.y - 40), text: '見切 -40%CD +8%大招', color: '#00D4FF', size: 12 });
      if (fx === 'santoryu' && (fighter.hakiStacks || 0) < 3) {
        fighter.hakiStacks = (fighter.hakiStacks || 0) + 1;
        if (fighter.hakiStacks === 3) {
          this.pendingEvents.push({ kind: 'haki_ready', x: Math.round(fighter.x), y: Math.round(fighter.y - 44) });
        }
      }
    }

    // 2. Fighters (Melee CLASH!! + Sweetspot Tip Crit + Stage 2 Pull-In + Pipe Anti-Shield & BONK Stun)
    for (const target of st.fighters) {
      if (!target.alive || target.id === fighter.id) continue;
      if (!inCone(target.x, target.y, target.radius)) continue;

      // Melee-vs-Melee CLASH!!
      if (target.activeMeleeWindow && target.activeMeleeWindow.life > 0) {
        target.activeMeleeWindow = null;
        fighter.activeMeleeWindow = null;
        const clashA = Math.atan2(target.y - fighter.y, target.x - fighter.x);
        const cx = Math.round((fighter.x + target.x) * 0.5);
        const cy = Math.round((fighter.y + target.y) * 0.5);
        fighter.kbVx -= Math.cos(clashA) * 230;
        fighter.kbVy -= Math.sin(clashA) * 230;
        target.kbVx += Math.cos(clashA) * 230;
        target.kbVy += Math.sin(clashA) * 230;
        this.pendingEvents.push({ kind: 'melee_clash', x: cx, y: cy });
        continue;
      }

      let finalDmg = damage;
      let isSweetCrit = false;
      if (!meta.skipSweetspot) {
        const d = Math.hypot(target.x - fighter.x, target.y - fighter.y);
        if (shape === 'circle' || shape === 'square') {
          if (d >= r * 0.72) { finalDmg = Math.round(finalDmg * 1.3); isSweetCrit = true; }
        } else {
          if (d >= r * 0.68) { finalDmg = Math.round(finalDmg * 1.3); isSweetCrit = true; }
          else if (d <= r * 0.42) { finalDmg = Math.round(finalDmg * 0.85); }
        }
      }

      const hitA = Math.atan2(target.y - fighter.y, target.x - fighter.x);
      let appliedKb = knockback;
      let kbDir = hitA;
      if (meta.comboStage === 2 && !meta.isCharged && !isWhirl) {
        // Stage 2 Wide Pull-In toward attacker!
        appliedKb = Math.round(knockback * 0.55);
        kbDir = hitA + Math.PI;
      }

      const antiShieldMul = meta.isPipe ? 1.8 : meta.isCharged ? 1.5 : 1.0;
      this.applyDamageToFighter(fighter, target, finalDmg, appliedKb, kbDir, s.color, 'dash', { antiShieldMul, isCrit: isSweetCrit });

      if (isSweetCrit) {
        this.pendingEvents.push({ kind: 'float_pop', x: Math.round(target.x), y: Math.round(target.y - 38), text: 'SWEET!! 1.3x', color: '#FFE600', size: 14 });
      }
      if (meta.isPipe && (meta.comboStage === 2 || meta.isCharged)) {
        target.stunTimer = Math.max(target.stunTimer || 0, 0.35);
        this.pendingEvents.push({ kind: 'pipe_bonk', x: Math.round(target.x), y: Math.round(target.y - 36) });
      }
      if (fx === 'santoryu' && !meta.hakiBurst && (fighter.hakiStacks || 0) < 3) {
        fighter.hakiStacks = (fighter.hakiStacks || 0) + 1;
        if (fighter.hakiStacks === 3) {
          this.pendingEvents.push({ kind: 'haki_ready', x: Math.round(fighter.x), y: Math.round(fighter.y - 44) });
        }
      }
    }

    for (const m of st.minions) {
      if (m.ownerId === fighter.id || m.hp <= 0) continue;
      if (inCone(m.x, m.y, m.radius)) this.damageMinion(m, damage, s.color);
    }
    for (const b of st.barrels) {
      if (!b.alive) continue;
      if (inCone(b.x, b.y, b.radius)) this.damageBarrel(b, damage, fighter);
    }
  }

  handleCastUlt(playerId, msg) {
    if (!this.state || this.state.matchOver || this.state.introTimer > 0) return;
    const f = this.state.fighters.find((x) => x.id === playerId);
    if (!f || !f.alive || (f.ultEnergy || 0) < 100) return;
    if (this.state.timeStops.some((tz) => tz.ownerId !== f.id && Math.hypot(f.x - tz.x, f.y - tz.y) <= tz.radius + f.radius)) return;
    const tx = clamp(Number(msg.tx) || f.x + Math.cos(f.angle) * 200, 0, WORLD_W);
    const ty = clamp(Number(msg.ty) || f.y + Math.sin(f.angle) * 200, 0, WORLD_H);
    const ev = f.ultEval || evaluateUltimate(DEFAULT_ULTIMATE);
    const u = ev.ultimate;
    const ph = ev.physics;
    const angle = Math.atan2(ty - f.y, tx - f.x);
    f.angle = angle;
    f.ultEnergy = 0;
    f.spawnInvuln = 0;

    this.pendingEvents.push({ kind: 'ult_cutin', ultType: u.type, casterId: f.id, casterName: f.name, title: `${ev.def.icon} ${ev.def.name}!!`, color: ev.def.color });
    const st = this.state;

    if (u.type === 'kame_beam') {
      f.castLock = Math.max(f.castLock, 0.45);
      st.ultTelegraphs.push({ ownerId: f.id, owner: f, ultType: 'kame_beam', sx: f.x, sy: f.y, angle, width: ph.beamWidth, length: 1400, timer: 0.45, duration: 0.45, ev });
    } else if (u.type === 'shrine_domain') {
      st.ultDomains.push({ ownerId: f.id, owner: f, x: f.x, y: f.y, radius: ph.domainRadius, slashDamage: ph.domainSlashDamage, tickAccum: 0, life: ph.domainDuration, maxLife: ph.domainDuration });
    } else if (u.type === 'the_world') {
      st.timeStops.push({ ownerId: f.id, owner: f, x: f.x, y: f.y, radius: ph.stopRadius, finishDamage: ph.stopFinishDamage, isUlt: true, life: ph.stopDuration, maxLife: ph.stopDuration });
      this.pendingEvents.push({ kind: 'timestop', x: Math.round(f.x), y: Math.round(f.y) });
    } else if (u.type === 'serious_punch') {
      f.castLock = Math.max(f.castLock, 0.5);
      st.ultTelegraphs.push({ ownerId: f.id, owner: f, ultType: 'serious_punch', sx: f.x, sy: f.y, angle, width: ph.punchWidth, length: ph.punchLength, coneHalfAngle: ph.punchConeHalfAngle || 0.44, coreRange: ph.punchCoreRange || 235, timer: 0.5, duration: 0.5, ev });
    } else if (u.type === 'meteor_drop') {
      st.ultMeteors.push({ ownerId: f.id, owner: f, tx: clamp(tx, 64, WORLD_W - 64), ty: clamp(ty, 64, WORLD_H - 64), radius: ph.meteorRadius, damage: ph.meteorDamage, craterDuration: ph.craterDuration, timer: ph.meteorDelay, duration: ph.meteorDelay });
    } else if (u.type === 'super_awaken') {
      f.awakenTimer = ph.awakenDuration;
      f.awakenDmgMul = ph.awakenDmgMul;
      f.hp = Math.min(f.maxHp, f.hp + ph.awakenHeal);
      this.pendingEvents.push({ kind: 'ult_awaken', x: Math.round(f.x), y: Math.round(f.y), r: ph.awakenPulseRadius });
      for (const target of st.fighters) {
        if (!target.alive || target.id === f.id) continue;
        if (Math.hypot(target.x - f.x, target.y - f.y) <= ph.awakenPulseRadius + target.radius) {
          const kbA = Math.atan2(target.y - f.y, target.x - f.x);
          target.kbVx += Math.cos(kbA) * 260;
          target.kbVy += Math.sin(kbA) * 260;
        }
      }
    }
  }

  handleRematch(playerId) {
    const peer = this.peers.get(playerId);
    if (!peer) return;
    peer.rematchReady = true;
    const allReady = this.peers.size >= 2 && [...this.peers.values()].every((p) => p.rematchReady);
    if (allReady) this.startMatch();
    else this.broadcast({ type: 'rematch_status', readyBy: playerId });
  }

  tryCastSkill(fighter, slot, tx, ty) {
    if (!fighter.alive || fighter.cooldowns[slot] > 0 || fighter.segDelays[slot] > 0 || fighter.castLock > 0) return false;
    if (this.state.timeStops.some((tz) => tz.ownerId !== fighter.id && Math.hypot(fighter.x - tz.x, fighter.y - tz.y) <= tz.radius + fighter.radius)) {
      return false;
    }
    const ev = fighter.skillEvals[slot];
    const s = ev.skill;
    const angle = Math.atan2(ty - fighter.y, tx - fighter.x);
    fighter.angle = angle;
    fighter.spawnInvuln = 0;
    const cdMul = this.roomOptions.urfMode ? 0.5 : 1.18;
    const fullCd = (s.cooldown + ev.windupSec) * cdMul;

    if (s.type !== 'summon') {
      for (const m of this.state.minions) {
        if (m.ownerId === fighter.id && m.modifier === 'mirror') {
          m.syncFireNow = true;
          m.syncAngle = angle;
        }
      }
    }

    if (s.type === 'dash' || s.type === 'melee') {
      fighter.charges[slot] = Math.max(0, fighter.charges[slot] - 1);
      fighter.segDelays[slot] = 0.16;
      if (fighter.charges[slot] > 0) fighter.comboTimers[slot] = 2.6;
      else {
        fighter.comboTimers[slot] = 0;
        fighter.cooldowns[slot] = fullCd;
        fighter.maxCooldowns[slot] = fullCd;
      }
    } else {
      fighter.cooldowns[slot] = fullCd;
      fighter.maxCooldowns[slot] = fullCd;
    }

    if (s.type === 'aoe') {
      const st = this.state;
      if (s.fxStyle === 'table_flip') {
        const waveRange = Math.max(195, Math.min(310, Math.round(ev.physics.aoeRange * 0.62)));
        this.pendingEvents.push({ kind: 'table_flip_wave', sx: Math.round(fighter.x), sy: Math.round(fighter.y), angle, range: waveRange, color: s.color });
        for (let pi = st.projectiles.length - 1; pi >= 0; pi--) {
          if (st.projectiles[pi].ownerId !== fighter.id && isInsideTableFlipCone(fighter.x, fighter.y, angle, waveRange, st.projectiles[pi].x, st.projectiles[pi].y, st.projectiles[pi].radius + 14)) {
            st.projectiles.splice(pi, 1);
          }
        }
        for (let gi = st.grenades.length - 1; gi >= 0; gi--) {
          const gr = st.grenades[gi];
          if (gr.ownerId === fighter.id) continue;
          const gp = clamp(1 - gr.timer / Math.max(0.01, gr.duration), 0, 1);
          const gx = gr.sx + (gr.tx - gr.sx) * gp;
          const gy = gr.sy + (gr.ty - gr.sy) * gp;
          if (isInsideTableFlipCone(fighter.x, fighter.y, angle, waveRange, gx, gy, 26)) st.grenades.splice(gi, 1);
        }
        for (const target of st.fighters) {
          if (!target.alive || target.id === fighter.id) continue;
          if (isInsideTableFlipCone(fighter.x, fighter.y, angle, waveRange, target.x, target.y, target.radius)) {
            this.applyDamageToFighter(fighter, target, s.damage, Math.max(230, ev.physics.knockback * 1.25), Math.atan2(target.y - fighter.y, target.x - fighter.x), s.color, 'aoe');
          }
        }
        for (const m of st.minions) {
          if (m.ownerId !== fighter.id && m.hp > 0 && isInsideTableFlipCone(fighter.x, fighter.y, angle, waveRange, m.x, m.y, m.radius)) {
            this.damageMinion(m, Math.round(s.damage * 1.6), s.color);
          }
        }
        for (const b of st.barrels) {
          if (b.alive && isInsideTableFlipCone(fighter.x, fighter.y, angle, waveRange, b.x, b.y, b.radius)) {
            this.damageBarrel(b, s.damage * 1.5, fighter);
          }
        }
        const fxX = clamp(fighter.x + Math.cos(angle) * (waveRange * 0.56), 44, WORLD_W - 44);
        const fxY = clamp(fighter.y + Math.sin(angle) * (waveRange * 0.56), 44, WORLD_H - 44);
        if (s.modifier === 'cluster') {
          for (let c = 0; c < 3; c++) {
            const ca = angle + (c - 1) * 0.45;
            st.grenades.push({
              id: this.nextEntityId++, ownerId: fighter.id, owner: fighter, sx: fxX, sy: fxY,
              tx: clamp(fxX + Math.cos(ca) * 86, 40, WORLD_W - 40),
              ty: clamp(fxY + Math.sin(ca) * 86, 40, WORLD_H - 40),
              radius: Math.max(38, Math.round(ev.physics.aoeRadius * 0.56)),
              damage: Math.max(12, Math.round(s.damage * 0.36)),
              knockback: 65, timer: 0.48, duration: 0.48,
              color: '#FFE600', visualModel: 'grenade', customPolygon: null,
              modifier: 'none', fxStyle: '', isClusterChild: true,
            });
          }
        } else if (s.modifier === 'burnZone') {
          st.hazardZones.push({
            ownerId: fighter.id, owner: fighter, x: fxX, y: fxY,
            radius: Math.max(58, Math.round(ev.physics.aoeRadius * 0.96)),
            dps: Math.max(14, Math.round(s.damage * 0.34)), fxStyle: '',
            tickAccum: 0, life: 3.2, maxLife: 3.2,
          });
        } else if (s.modifier === 'vortex') {
          st.vortexZones.push({ ownerId: fighter.id, x: fxX, y: fxY, radius: Math.max(92, Math.round(ev.physics.aoeRadius * 1.15)), life: 2.4, maxLife: 2.4 });
          this.pendingEvents.push({ kind: 'vortex', x: Math.round(fxX), y: Math.round(fxY) });
        }
        return true;
      }
      if (s.fxStyle === 'wrecking_ball') {
        const cnt = Math.max(1, s.count || 1);
        const spread = cnt > 1 ? Math.min(0.85, 0.22 * (cnt - 1)) : 0;
        const rollDist = clamp(ev.physics.aoeRange * 0.72, 185, 290);
        const ballR = Math.max(18, Math.min(28, Math.round(ev.physics.aoeRadius * 0.28)));
        for (let i = 0; i < cnt; i++) {
          const a = angle + (cnt === 1 ? 0 : -spread / 2 + (spread * i) / (cnt - 1));
          const spd = 390;
          st.rollingBalls.push({
            id: this.nextEntityId++,
            ownerId: fighter.id,
            owner: fighter,
            x: fighter.x + Math.cos(a) * (fighter.radius + ballR * 0.6),
            y: fighter.y + Math.sin(a) * (fighter.radius + ballR * 0.6),
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            angle: a,
            radius: ballR,
            blastRadius: Math.max(54, Math.round(ev.physics.aoeRadius * 0.72)),
            damage: s.damage,
            knockback: Math.max(175, ev.physics.knockback),
            color: s.color,
            chroma: s.chroma || '',
            modifier: s.modifier || 'none',
            isClusterChild: false,
            life: rollDist / spd,
            maxLife: rollDist / spd,
            spin: 0,
            hitIds: new Set(),
          });
        }
        this.pendingEvents.push({ kind: 'grenade_throw', x: fighter.x, y: fighter.y });
        return true;
      }

      const dist = Math.hypot(tx - fighter.x, ty - fighter.y);
      const d = clamp(dist, 24, ev.physics.aoeRange);
      const baseX = clamp(fighter.x + Math.cos(angle) * d, 40, WORLD_W - 40);
      const baseY = clamp(fighter.y + Math.sin(angle) * d, 40, WORLD_H - 40);
      const r = ev.physics.aoeRadius;
      const flightDur = ev.physics.grenadeFlightSec + clamp(d / 750, 0, 0.35);

      for (let i = 0; i < s.count; i++) {
        const jA = (Math.PI * 2 * i) / Math.max(1, s.count);
        const jitter = s.count === 1 ? 0 : Math.min(52, r * 0.45);
        this.state.grenades.push({
          id: this.nextEntityId++,
          ownerId: fighter.id,
          owner: fighter,
          sx: fighter.x,
          sy: fighter.y,
          tx: clamp(baseX + Math.cos(jA) * jitter, 40, WORLD_W - 40),
          ty: clamp(baseY + Math.sin(jA) * jitter, 40, WORLD_H - 40),
          radius: r,
          damage: s.damage,
          knockback: ev.physics.knockback,
          timer: flightDur,
          duration: flightDur,
          color: s.color,
          visualModel: s.visualModel,
          customPolygon: s.customPolygon,
          modifier: s.modifier || 'none',
          fxStyle: s.fxStyle || '',
          isClusterChild: false,
        });
      }
      this.pendingEvents.push({ kind: 'grenade_throw', x: fighter.x, y: fighter.y });
      return true;
    }

    if (ev.windupSec > 0) {
      fighter.castLock = Math.min(0.28, ev.windupSec * 0.45);
      let finalTx = tx;
      let finalTy = ty;
      if (s.type === 'shield' || s.type === 'summon') {
        finalTx = fighter.x;
        finalTy = fighter.y;
      } else {
        const len = s.type === 'dash' ? ev.physics.dashDist : ev.physics.projRange;
        finalTx = fighter.x + Math.cos(angle) * len;
        finalTy = fighter.y + Math.sin(angle) * len;
      }
      this.state.telegraphs.push({
        id: this.nextEntityId++,
        ownerId: fighter.id,
        owner: fighter,
        kind: s.type === 'shield' || s.type === 'summon' ? 'aoe' : 'line',
        sx: fighter.x,
        sy: fighter.y,
        tx: finalTx,
        ty: finalTy,
        angle,
        radius: s.type === 'shield' ? ev.physics.shieldPulseRadius : 46,
        width: s.type === 'dash' ? Math.max(12, ev.physics.dashWidth) : ev.physics.projRadius * 1.4,
        timer: ev.windupSec,
        duration: ev.windupSec,
        ev,
        color: s.color,
      });
    } else {
      this.executeSkill(fighter, ev, angle);
    }
    return true;
  }

  executeSkill(fighter, ev, angle) {
    if (!fighter.alive) return;
    const s = ev.skill;
    const st = this.state;
    const spdMul = this.roomOptions.urfMode ? 1.4 : 1.0;

    if (s.type === 'projectile') {
      if (s.modifier === 'beam') {
        const beamLen = ev.physics.projRange * 1.25;
        const beamW = Math.max(26, ev.physics.projRadius * 2.2);
        const sx = fighter.x + Math.cos(angle) * (fighter.radius + 8);
        const sy = fighter.y + Math.sin(angle) * (fighter.radius + 8);
        const ex = clamp(sx + Math.cos(angle) * beamLen, 12, WORLD_W - 12);
        const ey = clamp(sy + Math.sin(angle) * beamLen, 12, WORLD_H - 12);
        this.pendingEvents.push({ kind: 'beam', fxStyle: s.fxStyle || '', sx: Math.round(sx), sy: Math.round(sy), ex: Math.round(ex), ey: Math.round(ey), width: Math.round(beamW), color: s.color });
        const vx = ex - sx;
        const vy = ey - sy;
        const lenSq = vx * vx + vy * vy || 1;
        for (const target of st.fighters) {
          if (!target.alive || target.id === fighter.id) continue;
          const t = clamp(((target.x - sx) * vx + (target.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(target.x - (sx + vx * t), target.y - (sy + vy * t)) <= beamW * 0.52 + target.radius) {
            this.applyDamageToFighter(fighter, target, s.damage, ev.physics.knockback * 1.1, angle, s.color, 'projectile');
          }
        }
        for (const m of st.minions) {
          if (m.ownerId === fighter.id || m.hp <= 0) continue;
          const t = clamp(((m.x - sx) * vx + (m.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(m.x - (sx + vx * t), m.y - (sy + vy * t)) <= beamW * 0.52 + m.radius) {
            this.damageMinion(m, s.damage, s.color);
          }
        }
        for (const b of st.barrels) {
          if (!b.alive) continue;
          const t = clamp(((b.x - sx) * vx + (b.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(b.x - (sx + vx * t), b.y - (sy + vy * t)) <= beamW * 0.52 + b.radius) {
            this.damageBarrel(b, s.damage, fighter);
          }
        }
        return;
      }
      if (s.fxStyle === 'ora_fists') {
        const totalFists = Math.max(2, s.count * 2);
        const perDmg = Math.max(4, Math.round((s.damage * s.count) / totalFists));
        if (!st.oraBarrages) st.oraBarrages = [];
        st.oraBarrages.push({
          fighter,
          ev,
          skill: s,
          total: totalFists,
          fired: 0,
          timer: 0,
          interval: 0.036,
          perDmg,
          spdMul,
        });
        this.pendingEvents.push({ kind: 'float_pop', x: Math.round(fighter.x), y: Math.round(fighter.y - 36), text: 'ORA ORA ORA!!', color: '#9B4DFF', size: 15 });
        return;
      }
      const spread = s.count > 1 ? Math.min(0.7, 0.14 * (s.count - 1)) : 0;
      for (let i = 0; i < s.count; i++) {
        const off = s.count === 1 ? 0 : -spread / 2 + (spread * i) / (s.count - 1);
        const a = angle + off;
        const pSpd = ev.physics.projSpeed * spdMul;
        st.projectiles.push({
          id: this.nextEntityId++,
          ownerId: fighter.id,
          owner: fighter,
          sx: fighter.x,
          sy: fighter.y,
          x: fighter.x + Math.cos(a) * (fighter.radius + 6),
          y: fighter.y + Math.sin(a) * (fighter.radius + 6),
          vx: Math.cos(a) * pSpd,
          vy: Math.sin(a) * pSpd,
          angle: a,
          radius: ev.physics.projRadius,
          damage: s.damage,
          knockback: ev.physics.knockback,
          color: s.color,
          visualModel: s.visualModel,
          customPolygon: s.customPolygon,
          modifier: s.modifier || 'none',
          fxStyle: s.fxStyle || '',
          sourceType: 'projectile',
          bouncesLeft: s.modifier === 'ricochet' ? 2 : 0,
          hitIds: new Set(),
          life: ev.physics.projRange / pSpd,
        });
      }
      this.pendingEvents.push({ kind: 'proj_fire', x: fighter.x, y: fighter.y, heavy: s.damage / 90 });
    } else if (s.type === 'dash') {
      const sx = fighter.x;
      const sy = fighter.y;
      if (s.modifier === 'dropBomb') {
        if (s.fxStyle === 'log_bomb') {
          this.pendingEvents.push({ kind: 'smoke_puff', x: Math.round(sx), y: Math.round(sy) });
        }
        st.grenades.push({
          id: this.nextEntityId++,
          ownerId: fighter.id,
          owner: fighter,
          sx,
          sy,
          tx: sx,
          ty: sy,
          radius: 76,
          damage: Math.max(26, Math.round(s.damage * 0.9)),
          knockback: 140,
          timer: 0.75,
          duration: 0.75,
          color: '#FF1E6E',
          visualModel: 'grenade',
          customPolygon: null,
          modifier: 'none',
          fxStyle: s.fxStyle === 'log_bomb' ? 'log_bomb' : '',
          isClusterChild: true,
        });
      }
      let ex = sx;
      let ey = sy;
      if (s.fxStyle === 'instant_tp') {
        const tpPos = computePhaseTeleportTarget(
          sx,
          sy,
          angle,
          ev.physics.dashDist,
          fighter.radius,
          WORLD_W,
          WORLD_H,
          (px, py, pr) => this.collidesAnyObstacle(px, py, pr),
        );
        ex = tpPos.x;
        ey = tpPos.y;
      } else {
        const steps = 14;
        const stepDist = ev.physics.dashDist / steps;
        for (let k = 1; k <= steps; k++) {
          const nx = clamp(ex + Math.cos(angle) * stepDist, fighter.radius + 12, WORLD_W - fighter.radius - 12);
          const ny = clamp(ey + Math.sin(angle) * stepDist, fighter.radius + 12, WORLD_H - fighter.radius - 12);
          if (this.collidesAnyObstacle(nx, ny, fighter.radius)) break;
          ex = nx;
          ey = ny;
        }
      }
      fighter.x = ex;
      fighter.y = ey;
      if (!s.hasDamage) fighter.dodgeInvuln = Math.max(fighter.dodgeInvuln, 0.18);
      fighter.dashSegmentIdx = ((fighter.dashSegmentIdx || 0) % Math.max(1, s.dashSegments || 1)) + 1;
      if (s.fxStyle === 'skate_slide') {
        st.decoys.push({
          id: this.nextEntityId++,
          ownerId: fighter.id,
          x: sx,
          y: sy,
          angle,
          radius: fighter.radius,
          color: s.color,
          chroma: s.chroma || '',
          life: 1.4,
          maxLife: 1.4,
        });
      }
      if (s.fxStyle === 'street_drift' && fighter.dashSegmentIdx >= 4) {
        st.oilSlicks.push({ ownerId: fighter.id, x: ex, y: ey, radius: 74, life: 3.2, maxLife: 3.2 });
        for (const t of st.fighters) {
          if (!t.alive || t.id === fighter.id) continue;
          if (Math.hypot(t.x - ex, t.y - ey) <= 95 + t.radius && !hasSuperArmor(t)) {
            const ka = Math.atan2(t.y - ey, t.x - ex);
            t.kbVx += Math.cos(ka) * 195;
            t.kbVy += Math.sin(ka) * 195;
          }
        }
      }
      this.pendingEvents.push({
        kind: 'dash',
        ownerId: fighter.id,
        fxStyle: s.fxStyle || '',
        sx: Math.round(sx),
        sy: Math.round(sy),
        ex: Math.round(ex),
        ey: Math.round(ey),
        angle,
        width: s.hasDamage ? ev.physics.dashWidth : 10,
        color: s.color,
        chroma: s.chroma || '',
        pure: !s.hasDamage,
        dashSegment: fighter.dashSegmentIdx,
      });

      if (s.hasDamage) {
        const vx = ex - sx;
        const vy = ey - sy;
        const lenSq = vx * vx + vy * vy || 1;
        let hitAny = false;
        for (const target of st.fighters) {
          if (!target.alive || target.id === fighter.id) continue;
          const t = clamp(((target.x - sx) * vx + (target.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(target.x - (sx + vx * t), target.y - (sy + vy * t)) <= ev.physics.dashWidth + target.radius) {
            if (s.modifier === 'iaido') {
              this.applyDamageToFighter(fighter, target, Math.max(8, Math.round(s.damage * 0.55)), ev.physics.knockback * 0.4, angle, s.color, 'dash');
              st.iaidoMarks.push({
                owner: fighter,
                target,
                targetId: target.id,
                damage: Math.max(12, Math.round(s.damage * 0.72)),
                angle,
                color: s.color,
                timer: 0.55,
                maxTimer: 0.55,
              });
            } else {
              this.applyDamageToFighter(fighter, target, s.damage, ev.physics.knockback, angle, s.color, 'dash');
            }
            hitAny = true;
          }
        }
        if (hitAny && s.modifier === 'hitReset') {
          for (let sl = 0; sl < SKILL_SLOT_COUNT; sl++) {
            if (fighter.skillEvals[sl]?.skill === s) {
              fighter.cooldowns[sl] *= 0.6;
              if (fighter.charges[sl] < fighter.maxCharges[sl]) fighter.charges[sl] += 1;
            }
          }
        }
        for (const b of st.barrels) {
          if (!b.alive) continue;
          const t = clamp(((b.x - sx) * vx + (b.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(b.x - (sx + vx * t), b.y - (sy + vy * t)) <= ev.physics.dashWidth + b.radius) {
            this.damageBarrel(b, s.damage, fighter);
          }
        }
      }
    } else if (s.type === 'shield') {
      if (s.fxStyle === 'riot_wall') {
        const wall = createRiotWallEntity(this.nextEntityId++, fighter.id, fighter.x, fighter.y, angle, ev.physics.shieldAmount, ev.physics.shieldDuration, s.color, s.chroma || '');
        st.riotWalls = st.riotWalls.filter((w) => w.ownerId !== fighter.id);
        st.riotWalls.push(wall);
        fighter.shieldHp = Math.max(fighter.shieldHp, Math.round(ev.physics.shieldAmount * 0.4));
        fighter.shieldTimer = Math.max(fighter.shieldTimer, ev.physics.shieldDuration * 0.75);
        fighter.shieldModifier = s.modifier || 'none';
        fighter.shieldFxStyle = 'riot_wall';
        this.pendingEvents.push({ kind: 'wall_deploy', x: Math.round(wall.x), y: Math.round(wall.y) });
        if (s.modifier === 'timeStop') {
          st.timeStops.push({ ownerId: fighter.id, x: fighter.x, y: fighter.y, radius: Math.max(165, ev.physics.shieldPulseRadius * 1.65), life: 1.4, maxLife: 1.4 });
          this.pendingEvents.push({ kind: 'timestop', x: Math.round(fighter.x), y: Math.round(fighter.y) });
        }
        return;
      }
      fighter.shieldHp = ev.physics.shieldAmount;
      fighter.shieldTimer = ev.physics.shieldDuration;
      fighter.shieldModifier = s.modifier || 'none';
      fighter.shieldFxStyle = s.fxStyle || '';
      if (s.fxStyle === 'boombox_barrier') fighter.bassPulseTimer = 0.65;
      if (s.fxStyle === 'thunder_aura') fighter.thunderRamCds = new Map();
      const r = ev.physics.shieldPulseRadius;
      this.pendingEvents.push({ kind: 'ring', x: fighter.x, y: fighter.y, r, color: s.color, sound: 'shield' });
      if (s.modifier === 'timeStop') {
        st.timeStops.push({ ownerId: fighter.id, x: fighter.x, y: fighter.y, radius: Math.max(165, r * 1.65), life: 1.4, maxLife: 1.4 });
        this.pendingEvents.push({ kind: 'timestop', x: Math.round(fighter.x), y: Math.round(fighter.y) });
      }
      for (const target of st.fighters) {
        if (!target.alive || target.id === fighter.id) continue;
        if (Math.hypot(target.x - fighter.x, target.y - fighter.y) <= r + target.radius) {
          const kbA = Math.atan2(target.y - fighter.y, target.x - fighter.x);
          if (s.hasDamage) this.applyDamageToFighter(fighter, target, s.damage, ev.physics.knockback, kbA, s.color, 'shield');
          else if (!hasSuperArmor(target)) {
            const kbEff = ev.physics.knockback * (1 - target.knockbackResist);
            target.kbVx += Math.cos(kbA) * kbEff;
            target.kbVy += Math.sin(kbA) * kbEff;
          }
        }
      }
    } else if (s.type === 'summon') {
      const count = ev.physics.summonCount;
      const cap = ev.physics.maxActiveMinions;
      const isShadowClone = s.fxStyle === 'shadow_clone';
      if (isShadowClone) {
        this.pendingEvents.push({ kind: 'smoke_puff', x: Math.round(fighter.x), y: Math.round(fighter.y) });
      }
      const randRingOff = Math.random() * Math.PI * 2;
      for (let i = 0; i < count; i++) {
        const owned = st.minions.filter((m) => m.ownerId === fighter.id && m.hp > 0);
        if (owned.length >= cap) {
          const idx = st.minions.indexOf(owned[0]);
          if (idx >= 0) st.minions.splice(idx, 1);
        }
        const a = isShadowClone
          ? randRingOff + (Math.PI * 2 * i) / Math.max(1, count)
          : angle + (i - (count - 1) / 2) * 0.65;
        const spawnR = isShadowClone ? fighter.radius + 34 : fighter.radius + 26;
        const mx = clamp(fighter.x + Math.cos(a) * spawnR, 28, WORLD_W - 28);
        const my = clamp(fighter.y + Math.sin(a) * spawnR, 28, WORLD_H - 28);
        if (isShadowClone) {
          this.pendingEvents.push({ kind: 'smoke_puff', x: Math.round(mx), y: Math.round(my) });
        }
        st.minions.push({
          id: this.nextEntityId++,
          ownerId: fighter.id,
          owner: fighter,
          ownerName: fighter.name,
          x: mx,
          y: my,
          angle: a,
          radius: isShadowClone ? STANDARD_FIGHTER_STATS.hitboxRadius : ev.physics.minionRadius,
          hp: ev.physics.minionHp,
          maxHp: ev.physics.minionHp,
          damage: ev.physics.minionDamage,
          speed: isShadowClone ? Math.max(255, ev.physics.minionSpeed * 1.15) : s.modifier === 'kamikaze' ? ev.physics.minionSpeed * 1.48 : ev.physics.minionSpeed,
          fireCd: 0.35 + i * 0.15,
          fireInterval: ev.physics.minionFireInterval,
          range: ev.physics.minionRange,
          life: ev.physics.minionDuration,
          maxLife: ev.physics.minionDuration,
          color: s.color,
          chroma: s.chroma || '',
          visualModel: s.visualModel,
          customPolygon: s.customPolygon,
          modifier: s.modifier || 'none',
          fxStyle: s.fxStyle || '',
          packIdx: i,
          cloneStrafeDir: i % 2 === 0 ? 1 : -1,
          cloneMoveAngle: a,
          cloneMoveTimer: 0.15 + i * 0.08,
          cloneBurst: 0,
          walkPhase: Math.random() * 6,
          dogState: 'chase',
          dogTimer: 0,
          biteCd: 0,
          frenzied: false,
          cwAngle: angle,
          overdrive: 0,
          overheating: false,
          ramCd: 0,
          punchAnim: 0,
          flash: 0,
        });
      }
      this.pendingEvents.push({ kind: 'ring', x: fighter.x, y: fighter.y, r: 44, color: s.color, sound: 'summon' });
    } else if (s.type === 'melee') {
      this.executeMeleeStrikeServer(fighter, null, ev, angle, { isCharged: false, chargeRatio: 0 });
    } else if (s.type === 'tether') {
      const tSpd = ev.physics.tetherSpeed * (this.roomOptions.urfMode ? 1.25 : 1);
      this.pendingEvents.push({ kind: 'chain_fire', x: Math.round(fighter.x), y: Math.round(fighter.y) });
      st.tethers.push({
        id: this.nextEntityId++,
        ownerId: fighter.id,
        owner: fighter,
        sx: fighter.x,
        sy: fighter.y,
        x: fighter.x + Math.cos(angle) * (fighter.radius + 8),
        y: fighter.y + Math.sin(angle) * (fighter.radius + 8),
        vx: Math.cos(angle) * tSpd,
        vy: Math.sin(angle) * tSpd,
        angle,
        radius: ev.physics.tetherHookRadius,
        damage: ev.physics.tetherDamage,
        pullRatio: ev.physics.tetherPullRatio,
        bindDuration: ev.physics.tetherBindDuration,
        color: s.color,
        modifier: s.modifier || 'none',
        fxStyle: s.fxStyle || '',
        life: ev.physics.tetherRange / tSpd,
      });
    }
  }

  damageMinion(minion, amount, color) {
    minion.hp -= amount;
    minion.flash = 0.1;
    this.pendingEvents.push({ kind: 'hit', x: minion.x, y: minion.y, amount, color });
  }

  damageBarrel(barrel, amount, attacker) {
    if (!barrel.alive) return;
    barrel.hp -= amount;
    barrel.flash = 0.1;
    if (barrel.hp <= 0) this.detonateBarrel(barrel, attacker);
  }

  detonateBarrel(barrel, attacker) {
    if (!barrel.alive) return;
    const st = this.state;
    barrel.alive = false;
    barrel.respawnTimer = 18;
    const blastR = 105;
    this.pendingEvents.push({ kind: 'barrel_boom', x: barrel.x, y: barrel.y, r: blastR });
    for (const target of st.fighters) {
      if (!target.alive) continue;
      if (Math.hypot(target.x - barrel.x, target.y - barrel.y) <= blastR + target.radius) {
        this.applyDamageToFighter(attacker || null, target, 42, 230, Math.atan2(target.y - barrel.y, target.x - barrel.x), '#FF3B30', 'aoe');
      }
    }
    for (const other of st.barrels) {
      if (!other.alive || other.id === barrel.id) continue;
      if (Math.hypot(other.x - barrel.x, other.y - barrel.y) <= blastR + other.radius) {
        this.detonateBarrel(other, attacker);
      }
    }
  }

  applyDamageToFighter(attacker, target, amount, knockback, angle, color, sourceType = null, opts = {}) {
    if (!target.alive) return;
    if ((target.spawnInvuln || 0) > 0) {
      this.pendingEvents.push({ kind: 'spawn_invuln', x: target.x, y: target.y });
      return;
    }
    if (attacker && target.dodgeInvuln > 0) {
      this.pendingEvents.push({ kind: 'dodge', x: target.x, y: target.y });
      return;
    }

    let totalAmount = amount * (attacker?.awakenTimer > 0 ? attacker.awakenDmgMul || 1.25 : 1);
    if (attacker && sourceType && target.markTimer > 0 && target.comboLockTimer <= 0 && target.markType && target.markType !== sourceType) {
      totalAmount += 16;
      target.markTimer = 0;
      target.markType = null;
      target.comboLockTimer = 2.5;
      this.pendingEvents.push({ kind: 'combo', x: target.x, y: target.y });
    } else if (attacker && sourceType && target.comboLockTimer <= 0 && (sourceType === 'projectile' || sourceType === 'aoe' || sourceType === 'summon')) {
      target.markTimer = 4.0;
      target.markType = sourceType;
    }

    target.flash = 0.1;
    let remainingDmg = totalAmount;
    if (target.shieldHp > 0 && attacker) {
      const antiMul = opts.antiShieldMul || 1.0;
      const shieldHit = totalAmount * antiMul;
      const absorbed = Math.min(target.shieldHp, shieldHit);
      target.shieldHp -= absorbed;
      remainingDmg = Math.max(0, totalAmount - absorbed / antiMul);
      if (target.shieldHp <= 0 && antiMul > 1.2) {
        this.pendingEvents.push({ kind: 'float_pop', x: Math.round(target.x), y: Math.round(target.y - 42), text: '破盾!!', color: '#FF1E6E', size: 15 });
      }
    }
    target.hp -= remainingDmg;

    if (!hasSuperArmor(target)) {
      const kbEff = knockback * (1 - target.knockbackResist);
      target.kbVx += Math.cos(angle) * kbEff;
      target.kbVy += Math.sin(angle) * kbEff;
    }
    if (attacker) attacker.damageDealt += totalAmount;

    this.pendingEvents.push({
      kind: 'hit',
      attackerId: attacker ? attacker.id : null,
      x: target.x,
      y: target.y,
      amount: remainingDmg,
      absorbed: remainingDmg <= 0,
      isCrit: Boolean(opts.isCrit),
      color,
    });

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      if (attacker && attacker.id !== target.id) {
        attacker.kills += 1;
        const killGain = attacker.ultEval?.physics?.energyOnKill || 40;
        attacker.ultEnergy = Math.min(100, (attacker.ultEnergy || 0) + killGain);
      }
      const isKoth = Boolean(this.state.koth?.enabled);
      this.pendingEvents.push({
        kind: 'kill',
        x: target.x,
        y: target.y,
        color: target.accent,
        victimName: target.name,
        killerName: attacker ? attacker.name : null,
        kothRespawn: isKoth,
      });
      if (isKoth) {
        target.respawnTimer = 3.0;
        target.shieldHp = 0;
        target.shieldTimer = 0;
        target.awakenTimer = 0;
        target.castLock = 0;
        target.markTimer = 0;
        target.slowTimer = 0;
        target.vx = 0;
        target.vy = 0;
        target.kbVx = 0;
        target.kbVy = 0;
      } else {
        this.checkMatchWinner(attacker?.id);
      }
    }
  }

  respawnFighter(f) {
    const st = this.state;
    const pool = st.respawnPoints?.length ? st.respawnPoints : [{ x: 210, y: WORLD_H / 2 }, { x: WORLD_W - 210, y: WORLD_H / 2 }];
    const enemies = st.fighters.filter((e) => e.alive && e.id !== f.id);
    let best = pool[0];
    let bestScore = -1;
    for (const pt of pool) {
      let minDist = 9999;
      for (const e of enemies) minDist = Math.min(minDist, Math.hypot(e.x - pt.x, e.y - pt.y));
      const jitter = Math.random() * 40;
      if (minDist + jitter > bestScore) { bestScore = minDist + jitter; best = pt; }
    }
    f.x = best.x;
    f.y = best.y;
    f.vx = 0; f.vy = 0; f.kbVx = 0; f.kbVy = 0;
    f.alive = true;
    f.hp = f.maxHp;
    f.shieldHp = 0; f.shieldTimer = 0;
    f.respawnTimer = 0;
    f.spawnInvuln = 1.6;
    f.dodgeInvuln = 0;
    f.castLock = 0;
    f.flash = 0.16;
    f.zoneTickAccum = 0;
    f.cooldowns = new Array(SKILL_SLOT_COUNT).fill(0);
    f.comboTimers = new Array(SKILL_SLOT_COUNT).fill(0);
    f.segDelays = new Array(SKILL_SLOT_COUNT).fill(0);
    f.charges = [...f.maxCharges];
    this.resolveObstacleCollision(f);
    this.pendingEvents.push({ kind: 'respawn', x: Math.round(f.x), y: Math.round(f.y) });
  }

  checkMatchWinner(fallbackWinnerId) {
    const alive = this.state.fighters.filter((f) => f.alive);
    if (alive.length <= 1) {
      const winnerId = alive[0]?.id || fallbackWinnerId || 'p1';
      this.finishMatch(winnerId);
    }
  }

  finishMatch(winnerId) {
    const st = this.state;
    if (st.matchOver) return;
    st.matchOver = true;
    this.stopLoop();
    this.broadcastSnapshot();
    this.broadcast({
      type: 'match_over',
      winnerId,
      elapsed: st.elapsed,
      stats: st.fighters.map((f) => ({
        id: f.id,
        name: f.name,
        kills: f.kills,
        damageDealt: Math.round(f.damageDealt),
      })),
    });
  }

  collidesAnyObstacle(x, y, radius) {
    for (const obs of this.state.obstacles) {
      const cx = clamp(x, obs.x, obs.x + obs.w);
      const cy = clamp(y, obs.y, obs.y + obs.h);
      if (Math.hypot(x - cx, y - cy) < radius) return true;
    }
    return false;
  }

  resolveObstacleCollision(ent) {
    for (const obs of this.state.obstacles) {
      const cx = clamp(ent.x, obs.x, obs.x + obs.w);
      const cy = clamp(ent.y, obs.y, obs.y + obs.h);
      const dx = ent.x - cx;
      const dy = ent.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < ent.radius) {
        if (dist > 0.001) {
          ent.x += (dx / dist) * (ent.radius - dist);
          ent.y += (dy / dist) * (ent.radius - dist);
        } else ent.y = obs.y - ent.radius;
      }
    }
  }

  step() {
    const st = this.state;
    if (!st || st.matchOver) return;

    if (st.introTimer > 0) {
      st.introTimer = Math.max(0, st.introTimer - DT);
      this.tickCount++;
      if (this.tickCount % BROADCAST_EVERY === 0) this.broadcastSnapshot();
      return;
    }

    st.elapsed += DT;
    if (!st.koth?.enabled && st.elapsed > st.zone.shrinkDelay) {
      st.zone.radius = Math.max(st.zone.minRadius, st.zone.radius - st.zone.shrinkSpeed * DT);
    }

    for (const f of st.fighters) {
      if (!f.alive) {
        if (st.koth?.enabled && (f.respawnTimer || 0) > 0) {
          f.respawnTimer = Math.max(0, f.respawnTimer - DT);
          if (f.respawnTimer <= 0) this.respawnFighter(f);
        }
        continue;
      }
      f.spawnInvuln = Math.max(0, (f.spawnInvuln || 0) - DT);
      const eRate = f.ultEval?.physics?.energyPerSec || 3.4;
      f.ultEnergy = Math.min(100, (f.ultEnergy || 0) + eRate * DT);
      if (f.awakenTimer > 0) f.awakenTimer = Math.max(0, f.awakenTimer - DT);

      if (st.timeStops.some((tz) => tz.ownerId !== f.id && Math.hypot(f.x - tz.x, f.y - tz.y) <= tz.radius + f.radius)) {
        f.vx = 0;
        f.vy = 0;
        f.flash = Math.max(0, f.flash - DT);
        continue;
      }
      const inOwnDomain = st.ultDomains.some((ud) => ud.ownerId === f.id && Math.hypot(f.x - ud.x, f.y - ud.y) <= ud.radius);
      const cdStep = DT * (f.awakenTimer > 0 ? 1.9 : 1) * (inOwnDomain ? 1.45 : 1);
      for (let slot = 0; slot < SKILL_SLOT_COUNT; slot++) {
        f.segDelays[slot] = Math.max(0, f.segDelays[slot] - DT);
        if (f.cooldowns[slot] > 0) {
          f.cooldowns[slot] = Math.max(0, f.cooldowns[slot] - cdStep);
          if (f.cooldowns[slot] === 0) f.charges[slot] = f.maxCharges[slot];
        } else if (f.comboTimers[slot] > 0) {
          f.comboTimers[slot] = Math.max(0, f.comboTimers[slot] - DT);
          if (f.comboTimers[slot] === 0 && f.charges[slot] < f.maxCharges[slot]) {
            const cdMul = this.roomOptions.urfMode ? 0.5 : 1.18;
            const fullCd = f.skillEvals[slot].skill.cooldown * cdMul;
            f.cooldowns[slot] = fullCd;
            f.maxCooldowns[slot] = fullCd;
          }
        }
      }
      if (f.shieldTimer > 0) {
        f.shieldTimer = Math.max(0, f.shieldTimer - DT);
        if (f.shieldTimer === 0) { f.shieldHp = 0; f.shieldModifier = 'none'; f.shieldFxStyle = ''; }
      }
      f.dodgeInvuln = Math.max(0, f.dodgeInvuln - DT);
      f.castLock = Math.max(0, f.castLock - DT);
      f.flash = Math.max(0, f.flash - DT);
      f.markTimer = Math.max(0, f.markTimer - DT);
      f.comboLockTimer = Math.max(0, f.comboLockTimer - DT);
      f.slowTimer = Math.max(0, f.slowTimer - DT);
      f.rootTimer = Math.max(0, (f.rootTimer || 0) - DT);
      f.stunTimer = Math.max(0, (f.stunTimer || 0) - DT);
      if (hasSuperArmor(f)) {
        f.slowTimer = 0;
        f.rootTimer = 0;
        f.stunTimer = 0;
      }
      if (f.nailData && f.nailData.stacks > 0) {
        f.nailData.timer -= DT;
        if (f.nailData.timer <= 0) {
          const nd = f.nailData;
          const nailDmg = nd.perDmg * nd.stacks;
          const nailCnt = nd.stacks;
          f.nailData = null;
          this.pendingEvents.push({ kind: 'nail_boom', x: Math.round(f.x), y: Math.round(f.y), r: 44 + nailCnt * 10, color: nd.color || '#FF6B00', triple: false });
          this.applyDamageToFighter(nd.attacker, f, nailDmg, 85, 0, nd.color || '#FF6B00', 'projectile');
        }
      }
      if (f.shieldHp > 0 && f.shieldFxStyle === 'boombox_barrier') {
        f.bassPulseTimer = (f.bassPulseTimer || 0.65) - DT;
        if (f.bassPulseTimer <= 0) {
          f.bassPulseTimer = 0.65;
          const pulseR = 128;
          this.pendingEvents.push({ kind: 'bass_pulse', x: Math.round(f.x), y: Math.round(f.y), r: pulseR, color: '#00D4FF' });
          for (const t of st.fighters) {
            if (!t.alive || t.id === f.id) continue;
            if (Math.hypot(t.x - f.x, t.y - f.y) <= pulseR + t.radius && !hasSuperArmor(t)) {
              const ka = Math.atan2(t.y - f.y, t.x - f.x);
              t.kbVx += Math.cos(ka) * 215;
              t.kbVy += Math.sin(ka) * 215;
            }
          }
          for (const gr of st.grenades) {
            if (gr.ownerId === f.id) continue;
            const gp = clamp(1 - gr.timer / Math.max(0.01, gr.duration), 0, 1);
            const gx = gr.sx + (gr.tx - gr.sx) * gp;
            const gy = gr.sy + (gr.ty - gr.sy) * gp;
            if (Math.hypot(gx - f.x, gy - f.y) <= pulseR + 28) {
              const ba = Math.atan2(gy - f.y, gx - f.x);
              gr.sx = gx; gr.sy = gy;
              gr.tx = clamp(gx + Math.cos(ba) * 190, 40, WORLD_W - 40);
              gr.ty = clamp(gy + Math.sin(ba) * 190, 40, WORLD_H - 40);
              gr.timer = Math.max(gr.timer, 0.38);
              gr.duration = Math.max(gr.duration, 0.38);
              this.pendingEvents.push({ kind: 'float_pop', x: Math.round(gx), y: Math.round(gy - 22), text: '音波彈雷!!', color: '#00D4FF', size: 13 });
            }
          }
        }
      }
      if (f.shieldHp > 0 && f.shieldFxStyle === 'thunder_aura') {
        if (!f.thunderRamCds) f.thunderRamCds = new Map();
        for (const [k, v] of f.thunderRamCds.entries()) {
          if (v - DT <= 0) f.thunderRamCds.delete(k);
          else f.thunderRamCds.set(k, v - DT);
        }
        for (const t of st.fighters) {
          if (!t.alive || t.id === f.id || f.thunderRamCds.has(t.id)) continue;
          if (Math.hypot(t.x - f.x, t.y - f.y) <= f.radius + t.radius + 18) {
            f.thunderRamCds.set(t.id, 0.58);
            if (!hasSuperArmor(t)) t.stunTimer = Math.max(t.stunTimer || 0, 0.26);
            this.pendingEvents.push({ kind: 'zap_shock', x: Math.round(t.x), y: Math.round(t.y) });
            this.applyDamageToFighter(f, t, 15, 130, Math.atan2(t.y - f.y, t.x - f.x), '#FFE600', 'shield');
          }
        }
      }
      f.dogBiteTimer = Math.max(0, (f.dogBiteTimer || 0) - DT);
      if ((f.meleeComboTimer || 0) > 0) {
        f.meleeComboTimer = Math.max(0, f.meleeComboTimer - DT);
        if (f.meleeComboTimer <= 0) f.meleeComboStage = 0;
      }
      if (f.activeMeleeWindow) {
        f.activeMeleeWindow.life -= DT;
        if (f.activeMeleeWindow.life <= 0) f.activeMeleeWindow = null;
      }
      if (f.meleeCharge) {
        f.meleeCharge.angle = f.angle;
        f.meleeCharge.time += DT;
        if (f.meleeCharge.time >= 0.25 && !f.meleeCharge.chimePlayed) {
          f.meleeCharge.chimePlayed = true;
          this.pendingEvents.push({ kind: 'melee_charge_ready', ownerId: f.id, x: Math.round(f.x), y: Math.round(f.y) });
        }
        if (f.meleeCharge.time >= 0.9) {
          this.releaseMeleeHoldServer(f, f.meleeCharge.slot, f.angle);
        }
      }
      if (f.chainsawSpin) {
        const sp = f.chainsawSpin;
        sp.elapsed += DT;
        sp.heat = clamp(sp.elapsed / 1.5, 0, 1);
        sp.tickAccum += DT;
        if (sp.tickAccum >= 0.16) {
          sp.tickAccum = 0;
          this.executeChainsawTickServer(f, sp.slot, sp.ev, f.angle, sp.heat);
        }
        if (sp.elapsed >= 1.5) {
          this.releaseMeleeHoldServer(f, sp.slot, f.angle);
        }
      }

      const inEnemyPuddle = !hasSuperArmor(f) && st.waterPuddles.some((wp) => wp.ownerId !== f.id && Math.hypot(f.x - wp.x, f.y - wp.y) <= wp.radius + f.radius * 0.6);
      const inEnemyOil = !hasSuperArmor(f) && st.oilSlicks.some((os) => os.ownerId !== f.id && Math.hypot(f.x - os.x, f.y - os.y) <= os.radius + f.radius * 0.5);
      let speedMul = f.castLock > 0 ? 0.45 : 1.0;
      if (f.meleeCharge) speedMul *= 0.55;
      if (f.chainsawSpin) speedMul *= 0.82;
      if (f.shieldTimer > 0 && f.shieldModifier === 'speedBoost') speedMul *= 1.35;
      if (f.awakenTimer > 0) speedMul *= 1.32;
      if (f.slowTimer > 0) speedMul *= 0.7;
      if (inEnemyPuddle) speedMul *= 0.62;
      if (inEnemyOil) speedMul *= 0.6;
      const moveX = (f.stunTimer > 0 || f.rootTimer > 0) ? 0 : f.inputX;
      const moveY = (f.stunTimer > 0 || f.rootTimer > 0) ? 0 : f.inputY;
      f.vx = moveX * f.moveSpeed * speedMul + f.kbVx;
      f.vy = moveY * f.moveSpeed * speedMul + f.kbVy;

      f.x = clamp(f.x + f.vx * DT, f.radius + 14, WORLD_W - f.radius - 14);
      f.y = clamp(f.y + f.vy * DT, f.radius + 14, WORLD_H - f.radius - 14);
      f.kbVx *= Math.pow(0.015, DT);
      f.kbVy *= Math.pow(0.015, DT);
      this.resolveObstacleCollision(f);
      for (const rw of st.riotWalls) {
        if (rw.ownerId === f.id || rw.hp <= 0) continue;
        const hit = pointToSegmentDist(f.x, f.y, rw.x1, rw.y1, rw.x2, rw.y2);
        const minDist = f.radius + rw.thickness * 0.5;
        if (hit.dist < minDist) {
          const dx = f.x - hit.cx;
          const dy = f.y - hit.cy;
          const d = Math.hypot(dx, dy) || 1;
          f.x = clamp(hit.cx + (dx / d) * minDist, f.radius + 14, WORLD_W - f.radius - 14);
          f.y = clamp(hit.cy + (dy / d) * minDist, f.radius + 14, WORLD_H - f.radius - 14);
        }
      }

      if (!st.koth?.enabled && Math.hypot(f.x - st.zone.x, f.y - st.zone.y) > st.zone.radius) {
        f.zoneTickAccum += DT;
        if (f.zoneTickAccum >= 0.45) {
          f.zoneTickAccum = 0;
          this.applyDamageToFighter(null, f, 10, 0, 0, '#FF1E6E');
        }
      }
    }

    // Fighter separation
    if (st.oraBarrages?.length) {
      for (let bi = st.oraBarrages.length - 1; bi >= 0; bi--) {
        const b = st.oraBarrages[bi];
        const f = b.fighter;
        if (!f || !f.alive) { st.oraBarrages.splice(bi, 1); continue; }
        b.timer -= DT;
        while (b.timer <= 0 && b.fired < b.total) {
          b.timer += b.interval;
          const idx = b.fired++;
          const liveA = f.angle;
          const side = idx % 2 === 0 ? -1 : 1;
          const lat = side * (7 + (idx % 3) * 4.5);
          const perpX = -Math.sin(liveA) * lat;
          const perpY = Math.cos(liveA) * lat;
          const a = liveA + (Math.random() - 0.5) * 0.045;
          const pSpd = b.ev.physics.projSpeed * 1.16 * (b.spdMul || 1);
          st.projectiles.push({
            id: this.nextEntityId++,
            ownerId: f.id,
            owner: f,
            x: f.x + Math.cos(liveA) * (f.radius + 4) + perpX,
            y: f.y + Math.sin(liveA) * (f.radius + 4) + perpY,
            vx: Math.cos(a) * pSpd,
            vy: Math.sin(a) * pSpd,
            angle: a,
            fistSide: side,
            radius: Math.max(8, Math.round(b.ev.physics.projRadius * 0.94)),
            damage: b.perDmg,
            knockback: Math.round(b.ev.physics.knockback * 0.42),
            color: b.skill.color,
            chroma: b.skill.chroma || '',
            visualModel: b.skill.visualModel,
            customPolygon: b.skill.customPolygon,
            modifier: b.skill.modifier || 'none',
            fxStyle: 'ora_fists',
            sourceType: 'projectile',
            bouncesLeft: b.skill.modifier === 'ricochet' ? 2 : 0,
            hitIds: new Set(),
            life: (b.ev.physics.projRange * 1.05) / pSpd,
          });
          if (idx % 2 === 0) this.pendingEvents.push({ kind: 'ora_punch', step: idx });
        }
        if (b.fired >= b.total) st.oraBarrages.splice(bi, 1);
      }
    }

    for (let i = 0; i < st.fighters.length; i++) {
      const a = st.fighters[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < st.fighters.length; j++) {
        const b = st.fighters[j];
        if (!b.alive) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minD = a.radius + b.radius;
        if (d < minD && d > 0.01) {
          const ov = (minD - d) * 0.5;
          a.x -= (dx / d) * ov; a.y -= (dy / d) * ov;
          b.x += (dx / d) * ov; b.y += (dy / d) * ov;
        }
      }
    }

    // Barrels, Boost Pads, Airdrops, Hazard Zones
    for (const b of st.barrels) {
      b.flash = Math.max(0, b.flash - DT);
      if (!b.alive) {
        b.respawnTimer -= DT;
        if (b.respawnTimer <= 0) { b.alive = true; b.hp = b.maxHp; }
      }
    }

    for (const pad of st.pads) {
      pad.cooldown = Math.max(0, pad.cooldown - DT);
      if (pad.cooldown <= 0) {
        for (const f of st.fighters) {
          if (!f.alive) continue;
          if (Math.hypot(f.x - pad.x, f.y - pad.y) <= pad.radius + f.radius * 0.6) {
            pad.cooldown = 3.0;
            f.kbVx += Math.cos(pad.angle) * pad.power;
            f.kbVy += Math.sin(pad.angle) * pad.power;
            this.pendingEvents.push({ kind: 'boost', x: f.x, y: f.y });
            break;
          }
        }
      }
    }

    if (st.airdrop) {
      if (!st.airdrop.landed) {
        st.airdrop.timer -= DT;
        if (st.airdrop.timer <= 0) st.airdrop.landed = true;
      } else {
        for (const f of st.fighters) {
          if (!f.alive) continue;
          if (Math.hypot(f.x - st.airdrop.x, f.y - st.airdrop.y) <= 24 + f.radius) {
            f.hp = Math.min(f.maxHp, f.hp + 55);
            for (let s = 0; s < SKILL_SLOT_COUNT; s++) f.cooldowns[s] *= 0.55;
            this.pendingEvents.push({ kind: 'airdrop', x: f.x, y: f.y });
            st.airdrop = null;
            st.airdropTimer = 16;
            break;
          }
        }
      }
    } else if (st.airdropPoints?.length) {
      st.airdropTimer -= DT;
      if (st.airdropTimer <= 0) {
        const pt = st.airdropPoints[Math.floor(Math.random() * st.airdropPoints.length)];
        st.airdrop = { x: pt.x, y: pt.y, landed: false, timer: 1.4, duration: 1.4 };
      }
    }

    for (let i = st.hazardZones.length - 1; i >= 0; i--) {
      const hz = st.hazardZones[i];
      hz.life -= DT;
      hz.tickAccum += DT;
      if (hz.tickAccum >= 0.45) {
        hz.tickAccum = 0;
        for (const target of st.fighters) {
          if (!target.alive || target.id === hz.ownerId) continue;
          if (Math.hypot(target.x - hz.x, target.y - hz.y) <= hz.radius + target.radius) {
            target.slowTimer = Math.max(target.slowTimer, 0.7);
            this.applyDamageToFighter(hz.owner, target, Math.max(4, Math.round(hz.dps * 0.45)), 12, 0, '#FF6B00');
          }
        }
      }
      if (hz.life <= 0) st.hazardZones.splice(i, 1);
    }

    // Grenades
    for (let i = st.grenades.length - 1; i >= 0; i--) {
      const g = st.grenades[i];
      g.timer -= DT;
      const gProg = clamp(1 - g.timer / Math.max(0.001, g.duration), 0, 1);
      if (g.fxStyle === 'spray_can' && !g.bounced && gProg >= 0.58) {
        g.bounced = true;
        const bx = g.sx + (g.tx - g.sx) * 0.58;
        const by = g.sy + (g.ty - g.sy) * 0.58;
        const bounceR = Math.round(g.radius * 0.65);
        const bounceDmg = Math.max(8, Math.round(g.damage * 0.48));
        this.pendingEvents.push({ kind: 'ring', x: Math.round(bx), y: Math.round(by), r: bounceR, color: g.color, sound: 'grenade_boom' });
        this.pendingEvents.push({ kind: 'float_pop', x: Math.round(bx), y: Math.round(by - 24), text: 'BOUNCE!', color: '#FFE600', size: 13 });
        for (const target of st.fighters) {
          if (!target.alive || target.id === g.ownerId) continue;
          if (Math.hypot(target.x - bx, target.y - by) <= bounceR + target.radius) {
            if (!hasSuperArmor(target)) target.slowTimer = Math.max(target.slowTimer || 0, 0.9);
            this.applyDamageToFighter(g.owner, target, bounceDmg, Math.round(g.knockback * 0.5), Math.atan2(target.y - by, target.x - bx), g.color, 'aoe');
          }
        }
        for (const m of st.minions) {
          if (m.ownerId !== g.ownerId && m.hp > 0 && Math.hypot(m.x - bx, m.y - by) <= bounceR + m.radius) this.damageMinion(m, bounceDmg, g.color);
        }
        for (const b of st.barrels) {
          if (b.alive && Math.hypot(b.x - bx, b.y - by) <= bounceR + b.radius) this.damageBarrel(b, bounceDmg, g.owner);
        }
      }
      if (g.timer <= 0) {
        this.pendingEvents.push({ kind: 'ring', fxStyle: g.fxStyle || '', x: g.tx, y: g.ty, r: g.radius, color: g.color, sound: 'grenade_boom' });
        for (const target of st.fighters) {
          if (!target.alive || target.id === g.ownerId) continue;
          const distHit = Math.hypot(target.x - g.tx, target.y - g.ty);
          if (distHit <= g.radius + target.radius) {
            const dmg = computeGrenadeFalloff(distHit, g.radius + target.radius, g.damage);
            this.applyDamageToFighter(g.owner, target, dmg, g.knockback, Math.atan2(target.y - g.ty, target.x - g.tx), g.color, 'aoe');
          }
        }
        for (const m of st.minions) {
          if (m.ownerId === g.ownerId || m.hp <= 0) continue;
          if (Math.hypot(m.x - g.tx, m.y - g.ty) <= g.radius + m.radius) this.damageMinion(m, g.damage, g.color);
        }
        for (const b of st.barrels) {
          if (!b.alive) continue;
          if (Math.hypot(b.x - g.tx, b.y - g.ty) <= g.radius + b.radius) this.damageBarrel(b, g.damage, g.owner);
        }
        if (g.modifier === 'cluster' && !g.isClusterChild) {
          for (let c = 0; c < 3; c++) {
            const ca = (Math.PI * 2 * c) / 3 + Math.random() * 0.5;
            st.grenades.push({
              id: this.nextEntityId++,
              ownerId: g.ownerId,
              owner: g.owner,
              sx: g.tx,
              sy: g.ty,
              tx: clamp(g.tx + Math.cos(ca) * 84, 40, WORLD_W - 40),
              ty: clamp(g.ty + Math.sin(ca) * 84, 40, WORLD_H - 40),
              radius: Math.max(36, Math.round(g.radius * 0.52)),
              damage: Math.max(10, Math.round(g.damage * 0.32)),
              knockback: 60,
              timer: 0.52,
              duration: 0.52,
              color: '#FFE600',
              visualModel: g.visualModel,
              customPolygon: g.customPolygon,
              modifier: 'none',
              fxStyle: g.fxStyle === 'spirit_bomb' ? 'spirit_bomb' : '',
              isClusterChild: true,
            });
          }
        } else if (g.modifier === 'burnZone') {
          st.hazardZones.push({ ownerId: g.ownerId, owner: g.owner, x: g.tx, y: g.ty, radius: Math.max(54, g.radius * 0.92), dps: Math.max(12, Math.round(g.damage * 0.34)), fxStyle: g.fxStyle || '', tickAccum: 0, life: 3.2, maxLife: 3.2 });
        } else if (g.modifier === 'vortex') {
          st.vortexZones.push({ ownerId: g.ownerId, x: g.tx, y: g.ty, radius: Math.max(88, g.radius * 1.15), life: 2.4, maxLife: 2.4 });
          this.pendingEvents.push({ kind: 'vortex', x: Math.round(g.tx), y: Math.round(g.ty) });
        }
        st.grenades.splice(i, 1);
      }
    }

    // Riot Walls, Decoys, Oil Slicks & Rolling Wrecking Balls
    for (let i = st.riotWalls.length - 1; i >= 0; i--) {
      const rw = st.riotWalls[i];
      rw.life -= DT;
      rw.flash = Math.max(0, (rw.flash || 0) - DT);
      if (rw.life <= 0 || rw.hp <= 0) st.riotWalls.splice(i, 1);
    }
    for (let i = st.decoys.length - 1; i >= 0; i--) {
      st.decoys[i].life -= DT;
      if (st.decoys[i].life <= 0) st.decoys.splice(i, 1);
    }
    for (let i = st.oilSlicks.length - 1; i >= 0; i--) {
      st.oilSlicks[i].life -= DT;
      if (st.oilSlicks[i].life <= 0) st.oilSlicks.splice(i, 1);
    }
    for (let i = st.rollingBalls.length - 1; i >= 0; i--) {
      const rb = st.rollingBalls[i];
      rb.x += rb.vx * DT;
      rb.y += rb.vy * DT;
      rb.life -= DT;
      rb.spin = (rb.spin || 0) + DT * 11;
      const explode = rb.life <= 0 || rb.x < rb.radius + 12 || rb.x > WORLD_W - rb.radius - 12 || rb.y < rb.radius + 12 || rb.y > WORLD_H - rb.radius - 12 || this.collidesAnyObstacle(rb.x, rb.y, rb.radius * 0.85);
      for (const b of st.barrels) {
        if (b.alive && Math.hypot(rb.x - b.x, rb.y - b.y) <= rb.radius + b.radius) this.detonateBarrel(b, rb.owner);
      }
      for (const target of st.fighters) {
        if (!target.alive || target.id === rb.ownerId || rb.hitIds.has(target.id)) continue;
        if (Math.hypot(rb.x - target.x, rb.y - target.y) <= rb.radius + target.radius) {
          rb.hitIds.add(target.id);
          this.applyDamageToFighter(rb.owner, target, rb.damage, rb.knockback, rb.angle, rb.color, 'aoe');
          this.pendingEvents.push({ kind: 'float_pop', x: Math.round(target.x), y: Math.round(target.y - 34), text: '碾壓!!', color: '#FF6B00', size: 15 });
        }
      }
      for (const m of st.minions) {
        if (m.ownerId !== rb.ownerId && m.hp > 0 && Math.hypot(rb.x - m.x, rb.y - m.y) <= rb.radius + m.radius) this.damageMinion(m, rb.damage, rb.color);
      }
      if (explode) {
        this.pendingEvents.push({ kind: 'ring', x: Math.round(rb.x), y: Math.round(rb.y), r: rb.blastRadius, color: rb.color, sound: 'grenade_boom' });
        for (const target of st.fighters) {
          if (!target.alive || target.id === rb.ownerId || rb.hitIds.has(target.id)) continue;
          if (Math.hypot(rb.x - target.x, rb.y - target.y) <= rb.blastRadius + target.radius) {
            this.applyDamageToFighter(rb.owner, target, Math.round(rb.damage * 0.85), rb.knockback, Math.atan2(target.y - rb.y, target.x - rb.x), rb.color, 'aoe');
          }
        }
        const safeX = clamp(rb.x - Math.cos(rb.angle || 0) * 14, 40, WORLD_W - 40);
        const safeY = clamp(rb.y - Math.sin(rb.angle || 0) * 14, 40, WORLD_H - 40);
        if (rb.modifier === 'cluster' && !rb.isClusterChild) {
          for (let c = 0; c < 3; c++) {
            const ca = (rb.angle || 0) + (Math.PI * 2 * c) / 3 + 0.35;
            const cSpd = 340;
            st.rollingBalls.push({
              id: this.nextEntityId++,
              ownerId: rb.ownerId,
              owner: rb.owner,
              x: safeX + Math.cos(ca) * 10,
              y: safeY + Math.sin(ca) * 10,
              vx: Math.cos(ca) * cSpd,
              vy: Math.sin(ca) * cSpd,
              angle: ca,
              radius: 12,
              blastRadius: Math.max(36, Math.round(rb.blastRadius * 0.56)),
              damage: Math.max(10, Math.round(rb.damage * 0.44)),
              knockback: Math.round(rb.knockback * 0.6),
              color: '#FFE600',
              chroma: rb.chroma || '',
              modifier: 'none',
              isClusterChild: true,
              life: 0.34,
              maxLife: 0.34,
              spin: 0,
              hitIds: new Set(),
            });
          }
        } else if (rb.modifier === 'burnZone') {
          st.hazardZones.push({
            ownerId: rb.ownerId,
            owner: rb.owner,
            x: safeX,
            y: safeY,
            radius: Math.max(54, Math.round(rb.blastRadius * 0.96)),
            dps: Math.max(12, Math.round(rb.damage * 0.38)),
            fxStyle: '',
            tickAccum: 0,
            life: 3.2,
            maxLife: 3.2,
          });
        } else if (rb.modifier === 'vortex') {
          st.vortexZones.push({
            ownerId: rb.ownerId,
            x: safeX,
            y: safeY,
            radius: Math.max(88, Math.round(rb.blastRadius * 1.25)),
            life: 2.4,
            maxLife: 2.4,
          });
          this.pendingEvents.push({ kind: 'vortex', x: Math.round(safeX), y: Math.round(safeY) });
        }
        st.rollingBalls.splice(i, 1);
      }
    }

    // Gravity Vortex zones
    for (let i = st.vortexZones.length - 1; i >= 0; i--) {
      const vz = st.vortexZones[i];
      vz.life -= DT;
      for (const f of st.fighters) {
        if (!f.alive || f.id === vz.ownerId) continue;
        const dx = vz.x - f.x;
        const dy = vz.y - f.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist <= vz.radius + f.radius && dist > 12) {
          f.x = clamp(f.x + (dx / dist) * 165 * DT, f.radius + 14, WORLD_W - f.radius - 14);
          f.y = clamp(f.y + (dy / dist) * 165 * DT, f.radius + 14, WORLD_H - f.radius - 14);
          this.resolveObstacleCollision(f);
        }
      }
      if (vz.life <= 0) st.vortexZones.splice(i, 1);
    }

    // Time-Stop domes (incl. Q Ultimate finish burst!)
    for (let i = st.timeStops.length - 1; i >= 0; i--) {
      const tz = st.timeStops[i];
      tz.life -= DT;
      if (tz.life <= 0) {
        if (tz.isUlt) {
          for (const target of st.fighters) {
            if (!target.alive || target.id === tz.ownerId) continue;
            if (Math.hypot(target.x - tz.x, target.y - tz.y) <= tz.radius + target.radius) {
              this.pendingEvents.push({ kind: 'ult_timestop_end', x: Math.round(target.x), y: Math.round(target.y) });
              this.applyDamageToFighter(tz.owner, target, tz.finishDamage || 55, 220, Math.atan2(target.y - tz.y, target.x - tz.x), '#FFE600', 'shield');
            }
          }
        }
        st.timeStops.splice(i, 1);
      }
    }

    // Active Ultimates: 0.45s Telegraphs, Beams, Domains, Meteors & KOTH
    for (let i = st.ultTelegraphs.length - 1; i >= 0; i--) {
      const ut = st.ultTelegraphs[i];
      ut.timer -= DT;
      if (!ut.owner || !ut.owner.alive) { st.ultTelegraphs.splice(i, 1); continue; }
      ut.sx = ut.owner.x;
      ut.sy = ut.owner.y;
      if (ut.timer <= 0) {
        const ph = ut.ev.physics;
        if (ut.ultType === 'kame_beam') {
          st.ultBeams.push({ ownerId: ut.ownerId, owner: ut.owner, angle: ut.angle, width: ph.beamWidth, tickDamage: ph.beamTickDamage, tickAccum: 0, life: ph.beamDuration, maxLife: ph.beamDuration, color: ut.ev.def.color });
        } else if (ut.ultType === 'serious_punch') {
          const len = ut.length || ph.punchLength || 760;
          const ha = ut.coneHalfAngle || ph.punchConeHalfAngle || 0.44;
          const coreR = ut.coreRange || ph.punchCoreRange || 235;
          const ex = clamp(ut.sx + Math.cos(ut.angle) * len, 20, WORLD_W - 20);
          const ey = clamp(ut.sy + Math.sin(ut.angle) * len, 20, WORLD_H - 20);
          this.pendingEvents.push({ kind: 'dash', fxStyle: 'serious_punch', sx: Math.round(ut.sx), sy: Math.round(ut.sy), ex: Math.round(ex), ey: Math.round(ey), angle: ut.angle, length: len, coneHalfAngle: ha, width: ph.punchWidth, color: '#FF3B30', pure: false });
          const inMegaCone = (tx, ty, tr) => {
            const dx = tx - ut.sx;
            const dy = ty - ut.sy;
            const d = Math.hypot(dx, dy);
            if (d > len + tr) return { hit: false, d };
            let da = Math.atan2(dy, dx) - ut.angle;
            while (da > Math.PI) da -= Math.PI * 2;
            while (da < -Math.PI) da += Math.PI * 2;
            return { hit: Math.abs(da) <= ha + 0.08, d };
          };
          for (let pi = st.projectiles.length - 1; pi >= 0; pi--) {
            if (st.projectiles[pi].ownerId !== ut.ownerId && inMegaCone(st.projectiles[pi].x, st.projectiles[pi].y, st.projectiles[pi].radius + 10).hit) {
              st.projectiles.splice(pi, 1);
            }
          }
          for (const target of st.fighters) {
            if (!target.alive || target.id === ut.ownerId) continue;
            const res = inMegaCone(target.x, target.y, target.radius);
            if (res.hit) {
              const mul = res.d <= coreR ? 1.0 : 0.65;
              this.applyDamageToFighter(ut.owner, target, Math.round(ph.punchDamage * mul), ph.punchKnockback * (res.d <= coreR ? 1.15 : 0.85), Math.atan2(target.y - ut.sy, target.x - ut.sx), '#FF3B30', 'dash');
            }
          }
          for (const b of st.barrels) {
            if (b.alive && inMegaCone(b.x, b.y, b.radius).hit) this.damageBarrel(b, ph.punchDamage * 2, ut.owner);
          }
        }
        st.ultTelegraphs.splice(i, 1);
      }
    }

    if (st.koth && st.koth.enabled && !st.matchOver) {
      const k = st.koth;
      k.timeLeft = Math.max(0, (k.timeLeft ?? 90) - DT);
      const inside = st.fighters.filter((f) => f.alive && Math.hypot(f.x - k.x, f.y - k.y) <= k.radius + f.radius * 0.5);
      k.contested = inside.length >= 2;
      if (inside.length === 1) {
        const cap = inside[0];
        k.progressById[cap.id] = Math.min(100, (k.progressById[cap.id] || 0) + 6.8 * DT);
        k.holderId = cap.id;
        k.holderName = cap.name;
        k.holderColor = cap.accent || '#1D5BFF';
        if (k.progressById[cap.id] >= 100) {
          this.finishMatch(cap.id);
          return;
        }
      }
      const ranked = st.fighters
        .map((f) => ({ f, val: k.progressById[f.id] || 0 }))
        .sort((a, b) => b.val - a.val);
      k.topProgress = ranked[0]?.val || 0;
      if (k.timeLeft <= 0) {
        const isTied = ranked[1] && Math.abs(ranked[0].val - ranked[1].val) < 0.5;
        if (isTied) k.overtime = true;
        else if (ranked[0]) {
          this.finishMatch(ranked[0].f.id);
          return;
        }
      }
    }

    for (let i = st.ultBeams.length - 1; i >= 0; i--) {
      const ub = st.ultBeams[i];
      ub.life -= DT;
      if (!ub.owner || !ub.owner.alive) { st.ultBeams.splice(i, 1); continue; }
      let diff = ub.owner.angle - ub.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ub.angle += clamp(diff, -1.25 * DT, 1.25 * DT);
      ub.tickAccum += DT;
      if (ub.tickAccum >= 0.18) {
        ub.tickAccum = 0;
        const sx = ub.owner.x + Math.cos(ub.angle) * 26;
        const sy = ub.owner.y + Math.sin(ub.angle) * 26;
        const ex = clamp(sx + Math.cos(ub.angle) * 1400, 0, WORLD_W);
        const ey = clamp(sy + Math.sin(ub.angle) * 1400, 0, WORLD_H);
        const vx = ex - sx;
        const vy = ey - sy;
        const lenSq = vx * vx + vy * vy || 1;
        for (const target of st.fighters) {
          if (!target.alive || target.id === ub.ownerId) continue;
          const t = clamp(((target.x - sx) * vx + (target.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(target.x - (sx + vx * t), target.y - (sy + vy * t)) <= ub.width * 0.55 + target.radius) {
            this.applyDamageToFighter(ub.owner, target, ub.tickDamage, 75, ub.angle, ub.color, 'projectile');
          }
        }
      }
      if (ub.life <= 0) st.ultBeams.splice(i, 1);
    }
    for (let i = st.ultDomains.length - 1; i >= 0; i--) {
      const ud = st.ultDomains[i];
      ud.life -= DT;
      ud.tickAccum += DT;
      if (ud.tickAccum >= 0.36) {
        ud.tickAccum = 0;
        for (const target of st.fighters) {
          if (!target.alive || target.id === ud.ownerId) continue;
          if (Math.hypot(target.x - ud.x, target.y - ud.y) <= ud.radius + target.radius) {
            target.slowTimer = Math.max(target.slowTimer, 0.55);
            this.applyDamageToFighter(ud.owner, target, ud.slashDamage, 24, Math.random() * Math.PI * 2, '#FF1E6E', 'aoe');
          }
        }
      }
      if (ud.life <= 0) st.ultDomains.splice(i, 1);
    }
    for (let i = st.ultMeteors.length - 1; i >= 0; i--) {
      const um = st.ultMeteors[i];
      um.timer -= DT;
      if (um.timer <= 0) {
        this.pendingEvents.push({ kind: 'ult_meteor_boom', x: Math.round(um.tx), y: Math.round(um.ty), r: um.radius, craterDuration: um.craterDuration });
        st.hazardZones.push({ ownerId: um.ownerId, owner: um.owner, x: um.tx, y: um.ty, radius: um.radius * 0.85, dps: 22, fxStyle: '', tickAccum: 0, life: um.craterDuration, maxLife: um.craterDuration });
        for (const target of st.fighters) {
          if (!target.alive || target.id === um.ownerId) continue;
          if (Math.hypot(target.x - um.tx, target.y - um.ty) <= um.radius + target.radius) {
            this.applyDamageToFighter(um.owner, target, um.damage, 240, Math.atan2(target.y - um.ty, target.x - um.tx), '#FF6B00', 'aoe');
          }
        }
        st.ultMeteors.splice(i, 1);
      }
    }

    // Delayed Iaido snaps
    for (let i = st.iaidoMarks.length - 1; i >= 0; i--) {
      const im = st.iaidoMarks[i];
      im.timer -= DT;
      if (!im.target || !im.target.alive) {
        st.iaidoMarks.splice(i, 1);
        continue;
      }
      if (im.timer <= 0) {
        this.pendingEvents.push({ kind: 'iaido_snap', x: Math.round(im.target.x), y: Math.round(im.target.y), color: im.color });
        this.applyDamageToFighter(im.owner, im.target, im.damage, 120, im.angle, im.color, 'dash');
        st.iaidoMarks.splice(i, 1);
      }
    }

    // Telegraphs
    for (let i = st.telegraphs.length - 1; i >= 0; i--) {
      const tel = st.telegraphs[i];
      tel.timer -= DT;
      if (tel.kind === 'line' && tel.owner.alive) { tel.sx = tel.owner.x; tel.sy = tel.owner.y; }
      else if ((tel.ev.skill.type === 'shield' || tel.ev.skill.type === 'summon') && tel.owner.alive) { tel.tx = tel.owner.x; tel.ty = tel.owner.y; }
      if (tel.timer <= 0) {
        if (tel.owner.alive) this.executeSkill(tel.owner, tel.ev, tel.angle);
        st.telegraphs.splice(i, 1);
      }
    }

    // Water Breath slow puddles
    for (let i = st.waterPuddles.length - 1; i >= 0; i--) {
      st.waterPuddles[i].life -= DT;
      if (st.waterPuddles[i].life <= 0) st.waterPuddles.splice(i, 1);
    }

    // Minions (including overhauled Mad Dogs Pack Ambush & Clockwork Bot Pinball Overdrive!)
    for (let i = st.minions.length - 1; i >= 0; i--) {
      const m = st.minions[i];
      m.life -= DT;
      m.flash = Math.max(0, m.flash - DT);
      if (m.hp <= 0 || m.life <= 0 || !m.owner.alive) {
        if (m.owner.alive) {
          if (m.fxStyle === 'clockwork_bot') this.detonateClockworkServer(m);
          else if (m.fxStyle === 'shadow_clone') this.detonateShadowCloneServer(m);
        }
        st.minions.splice(i, 1);
        continue;
      }
      if (st.timeStops.some((tz) => tz.ownerId !== m.ownerId && Math.hypot(m.x - tz.x, m.y - tz.y) <= tz.radius + m.radius)) {
        continue;
      }
      if (m.modifier === 'mirror') {
        const sideA = m.owner.angle + Math.PI * 0.62;
        const tx = clamp(m.owner.x + Math.cos(sideA) * 44, m.radius + 14, WORLD_W - m.radius - 14);
        const ty = clamp(m.owner.y + Math.sin(sideA) * 44, m.radius + 14, WORLD_H - m.radius - 14);
        m.x += (tx - m.x) * Math.min(1, DT * 10);
        m.y += (ty - m.y) * Math.min(1, DT * 10);
        m.angle = m.owner.angle;
        m.punchAnim = Math.max(0, (m.punchAnim || 0) - DT);
        m.fireCd -= DT;
        if (m.syncFireNow || m.fireCd <= 0) {
          const shotA = m.syncFireNow && m.syncAngle != null ? m.syncAngle : m.owner.angle;
          m.syncFireNow = false;
          m.punchAnim = 0.25;
          m.fireCd = m.fireInterval * 1.25;
          this.pendingEvents.push({ kind: 'minion_shot', x: Math.round(m.x), y: Math.round(m.y) });
          st.projectiles.push({
            id: this.nextEntityId++,
            ownerId: m.ownerId,
            owner: m.owner,
            x: m.x + Math.cos(shotA) * (m.radius + 4),
            y: m.y + Math.sin(shotA) * (m.radius + 4),
            vx: Math.cos(shotA) * 580,
            vy: Math.sin(shotA) * 580,
            angle: shotA,
            radius: 8,
            damage: m.damage,
            knockback: 46,
            color: m.color,
            chroma: m.chroma || '',
            visualModel: 'orb',
            customPolygon: null,
            fxStyle: m.fxStyle === 'stand_spirit' ? 'stand_fist' : '',
            sourceType: 'summon',
            modifier: 'none',
            bouncesLeft: 0,
            hitIds: new Set(),
            life: 0.72,
          });
        }
        continue;
      }
      let nearest = null;
      let bestD = Infinity;
      for (const f of st.fighters) {
        if (!f.alive || f.id === m.ownerId) continue;
        const d = Math.hypot(f.x - m.x, f.y - m.y);
        if (d < bestD) { bestD = d; nearest = f; }
      }

      // Bespoke 0: 影分身爆破 — 1:1 Player Shadow Clones moving chaotically like real players!
      if (m.fxStyle === 'shadow_clone') {
        m.walkPhase = (m.walkPhase || 0) + DT * 1.15;
        m.cloneBurst = Math.max(0, (m.cloneBurst || 0) - DT);
        m.cloneMoveTimer = (m.cloneMoveTimer || 0) - DT;
        const toTarget = nearest ? Math.atan2(nearest.y - m.y, nearest.x - m.x) : (m.angle || 0);
        const distToTarget = nearest ? Math.hypot(nearest.x - m.x, nearest.y - m.y) : 999;
        if (m.cloneMoveTimer <= 0 || m.cloneMoveAngle == null) {
          m.cloneMoveTimer = 0.24 + Math.random() * 0.34;
          const roll = Math.random();
          const side = m.cloneStrafeDir || ((m.packIdx || 0) % 2 === 0 ? 1 : -1);
          if (Math.random() < 0.45) m.cloneStrafeDir = -side;
          if (roll < 0.36) {
            m.cloneMode = 'strafe';
            m.cloneMoveAngle = toTarget + side * (1.1 + Math.random() * 0.85);
          } else if (roll < 0.62) {
            m.cloneMode = 'feint';
            m.cloneMoveAngle = Math.random() * Math.PI * 2;
          } else if (roll < 0.84) {
            m.cloneMode = 'rush';
            m.cloneMoveAngle = toTarget + (Math.random() - 0.5) * 0.65;
          } else {
            m.cloneMode = 'hop';
            m.cloneBurst = 0.18;
            m.cloneMoveAngle = toTarget + side * (0.65 + Math.random() * 0.9);
            this.pendingEvents.push({ kind: 'smoke_puff', x: Math.round(m.x), y: Math.round(m.y) });
          }
        }
        const baseSpd = Math.max(252, m.speed * 1.05);
        const spd = m.cloneBurst > 0 ? baseSpd * 1.58 : baseSpd;
        const vx = Math.cos(m.cloneMoveAngle) * spd;
        const vy = Math.sin(m.cloneMoveAngle) * spd;
        const prevX = m.x;
        const prevY = m.y;
        let nx = m.x + vx * DT;
        let ny = m.y + vy * DT;
        let bx = false;
        let by = false;
        if (nx < m.radius + 14 || nx > WORLD_W - m.radius - 14) { bx = true; nx = clamp(nx, m.radius + 14, WORLD_W - m.radius - 14); }
        if (ny < m.radius + 14 || ny > WORLD_H - m.radius - 14) { by = true; ny = clamp(ny, m.radius + 14, WORLD_H - m.radius - 14); }
        if (this.collidesAnyObstacle(nx, prevY, m.radius)) { bx = true; nx = prevX; }
        if (this.collidesAnyObstacle(prevX, ny, m.radius)) { by = true; ny = prevY; }
        m.x = nx; m.y = ny;
        this.resolveObstacleCollision(m);
        if (bx || by) {
          m.cloneMoveAngle = Math.atan2(by ? -vy : vy, bx ? -vx : vx) + (Math.random() - 0.5) * 0.5;
          m.cloneMoveTimer = Math.min(m.cloneMoveTimer, 0.22);
        }
        m.angle = nearest && distToTarget < 420 && m.cloneMode !== 'feint' ? toTarget : m.cloneMoveAngle;
        if (nearest && distToTarget <= m.radius + nearest.radius + 14) {
          this.detonateShadowCloneServer(m);
          st.minions.splice(i, 1);
        }
        continue;
      }

      // Bespoke 1: 街頭瘋狗隊 (Pack Ambush Flanking + Crouch '!' + Pounce Bite + Pack Frenzy)
      if (m.fxStyle === 'mad_dogs') {
        if (!nearest) continue;
        m.biteCd = Math.max(0, (m.biteCd || 0) - DT);
        const dx = nearest.x - m.x;
        const dy = nearest.y - m.y;
        const dist = Math.hypot(dx, dy) || 1;
        const toTarget = Math.atan2(dy, dx);
        m.frenzied = (nearest.dogBiteTimer || 0) > 0;
        const frenzyMul = m.frenzied ? 1.35 : 1.0;

        if (m.dogState === 'chase') {
          const packSlot = ((m.packIdx || 0) % 3) - 1;
          const flankA = dist > 95 ? toTarget + packSlot * 0.68 : toTarget;
          m.angle = toTarget;
          const spd = m.speed * 1.18 * frenzyMul;
          m.x = clamp(m.x + Math.cos(flankA) * spd * DT, m.radius + 8, WORLD_W - m.radius - 8);
          m.y = clamp(m.y + Math.sin(flankA) * spd * DT, m.radius + 8, WORLD_H - m.radius - 8);
          this.resolveObstacleCollision(m);
          if (dist <= 118 && m.biteCd <= 0) {
            m.dogState = 'crouch';
            m.dogTimer = 0.18;
            m.lungeAngle = toTarget;
          }
        } else if (m.dogState === 'crouch') {
          m.dogTimer -= DT;
          m.lungeAngle = toTarget;
          m.angle = toTarget;
          if (m.dogTimer <= 0) {
            m.dogState = 'lunge';
            m.dogTimer = 0.22;
            m.lungeHit = false;
            this.pendingEvents.push({ kind: 'dog_bark', x: Math.round(m.x), y: Math.round(m.y) });
          }
        } else if (m.dogState === 'lunge') {
          m.dogTimer -= DT;
          const leapSpd = 560 * frenzyMul;
          m.angle = m.lungeAngle;
          m.x = clamp(m.x + Math.cos(m.lungeAngle) * leapSpd * DT, m.radius + 8, WORLD_W - m.radius - 8);
          m.y = clamp(m.y + Math.sin(m.lungeAngle) * leapSpd * DT, m.radius + 8, WORLD_H - m.radius - 8);
          this.resolveObstacleCollision(m);
          if (!m.lungeHit && Math.hypot(nearest.x - m.x, nearest.y - m.y) <= m.radius + nearest.radius + 10) {
            m.lungeHit = true;
            m.biteCd = 0.55;
            nearest.dogBiteTimer = 1.6;
            nearest.slowTimer = Math.max(nearest.slowTimer || 0, 1.4);
            const biteDmg = Math.round(m.damage * (m.frenzied ? 1.5 : 1.35));
            this.applyDamageToFighter(m.owner, nearest, biteDmg, 55, m.lungeAngle, m.color, 'summon');
            this.pendingEvents.push({ kind: 'float_pop', x: Math.round(nearest.x), y: Math.round(nearest.y - 34), text: m.frenzied ? 'FRENZY CHOMP!' : 'CHOMP!', color: '#FF1E6E', size: 13 });
            m.dogState = 'recover';
            m.dogTimer = 0.36;
          } else if (m.dogTimer <= 0) {
            m.dogState = 'recover';
            m.dogTimer = 0.32;
          }
        } else {
          m.dogTimer -= DT;
          const strafeDir = (m.packIdx || 0) % 2 === 0 ? 1 : -1;
          const outA = toTarget + Math.PI * 0.65 * strafeDir;
          const spd = m.speed * 0.9 * frenzyMul;
          m.x = clamp(m.x + Math.cos(outA) * spd * DT, m.radius + 8, WORLD_W - m.radius - 8);
          m.y = clamp(m.y + Math.sin(outA) * spd * DT, m.radius + 8, WORLD_H - m.radius - 8);
          this.resolveObstacleCollision(m);
          m.angle = toTarget;
          if (m.dogTimer <= 0) m.dogState = 'chase';
        }
        continue;
      }

      // Bespoke 2: 暴走發條機 (Wind-Up Overdrive 2.15x + Pinball Wall-Ricochet Ram + Overheat Gear Detonation)
      if (m.fxStyle === 'clockwork_bot') {
        if (!m.maxLife) m.maxLife = Math.max(2.5, m.life || 5);
        m.overdrive = clamp((m.maxLife - m.life) / Math.max(1, m.maxLife - 0.8), 0, 1);
        m.overheating = m.life <= 0.85;
        m.ramCd = Math.max(0, (m.ramCd || 0) - DT);
        if (m.cwAngle == null) m.cwAngle = nearest ? Math.atan2(nearest.y - m.y, nearest.x - m.x) : (m.angle || 0);
        if (nearest) {
          const desired = Math.atan2(nearest.y - m.y, nearest.x - m.x);
          let diff = desired - m.cwAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          m.cwAngle += clamp(diff, -1.65 * DT, 1.65 * DT);
        }
        const spd = m.speed * (0.95 + m.overdrive * 1.2);
        const vx = Math.cos(m.cwAngle) * spd;
        const vy = Math.sin(m.cwAngle) * spd;
        m.angle = m.cwAngle;

        const prevX = m.x;
        const prevY = m.y;
        let nx = m.x + vx * DT;
        let ny = m.y + vy * DT;
        let bouncedX = false;
        let bouncedY = false;
        if (nx < m.radius + 10 || nx > WORLD_W - m.radius - 10) { bouncedX = true; nx = clamp(nx, m.radius + 10, WORLD_W - m.radius - 10); }
        if (ny < m.radius + 10 || ny > WORLD_H - m.radius - 10) { bouncedY = true; ny = clamp(ny, m.radius + 10, WORLD_H - m.radius - 10); }
        if (this.collidesAnyObstacle(nx, prevY, m.radius)) { bouncedX = true; nx = prevX; }
        if (this.collidesAnyObstacle(prevX, ny, m.radius)) { bouncedY = true; ny = prevY; }
        m.x = nx;
        m.y = ny;
        this.resolveObstacleCollision(m);
        if (bouncedX || bouncedY) {
          m.cwAngle = Math.atan2(bouncedY ? -vy : vy, bouncedX ? -vx : vx);
          this.pendingEvents.push({ kind: 'clockwork_bounce', x: Math.round(m.x), y: Math.round(m.y) });
        }
        if (nearest && m.ramCd <= 0 && Math.hypot(nearest.x - m.x, nearest.y - m.y) <= m.radius + nearest.radius + 6) {
          m.ramCd = 0.48;
          const hitA = Math.atan2(nearest.y - m.y, nearest.x - m.x);
          const ramDmg = Math.round(m.damage * (1.05 + m.overdrive * 0.45));
          this.applyDamageToFighter(m.owner, nearest, ramDmg, 115 + m.overdrive * 60, hitA, m.color, 'summon');
          this.pendingEvents.push({ kind: 'clockwork_bounce', x: Math.round(m.x), y: Math.round(m.y) });
          this.pendingEvents.push({ kind: 'float_pop', x: Math.round(nearest.x), y: Math.round(nearest.y - 36), text: m.overdrive > 0.65 ? 'OVERDRIVE BONK!' : 'BONK!', color: '#FFE600', size: 13 });
          m.cwAngle = hitA + Math.PI + (Math.random() - 0.5) * 0.7;
        }
        continue;
      }

      if (nearest) {
        const dx = nearest.x - m.x;
        const dy = nearest.y - m.y;
        const dist = Math.hypot(dx, dy) || 1;
        m.angle = Math.atan2(dy, dx);
        if (m.modifier === 'kamikaze') {
          m.x = clamp(m.x + (dx / dist) * m.speed * DT, m.radius + 8, WORLD_W - m.radius - 8);
          m.y = clamp(m.y + (dy / dist) * m.speed * DT, m.radius + 8, WORLD_H - m.radius - 8);
          this.resolveObstacleCollision(m);
          if (dist <= m.radius + nearest.radius + 10) {
            this.pendingEvents.push({ kind: 'ring', x: m.x, y: m.y, r: 64, color: m.color, sound: 'grenade_boom' });
            this.applyDamageToFighter(m.owner, nearest, Math.round(m.damage * 2.2), 145, m.angle, m.color, 'summon');
            st.minions.splice(i, 1);
            continue;
          }
        } else {
          if (dist > m.range * 0.62) {
            m.x = clamp(m.x + (dx / dist) * m.speed * DT, m.radius + 8, WORLD_W - m.radius - 8);
            m.y = clamp(m.y + (dy / dist) * m.speed * DT, m.radius + 8, WORLD_H - m.radius - 8);
            this.resolveObstacleCollision(m);
          }
          m.fireCd -= DT;
          if (m.fireCd <= 0 && dist <= m.range + 45) {
            m.fireCd = m.fireInterval;
            if (m.modifier === 'healer' && m.owner.alive) {
              m.owner.shieldHp = Math.min(180, (m.owner.shieldHp || 0) + 18);
              m.owner.shieldTimer = Math.max(m.owner.shieldTimer, 2.2);
            }
            this.pendingEvents.push({ kind: 'minion_shot', x: m.x, y: m.y });
            st.projectiles.push({
              id: this.nextEntityId++,
              ownerId: m.ownerId,
              owner: m.owner,
              x: m.x + Math.cos(m.angle) * (m.radius + 4),
              y: m.y + Math.sin(m.angle) * (m.radius + 4),
              vx: Math.cos(m.angle) * 500,
              vy: Math.sin(m.angle) * 500,
              angle: m.angle,
              radius: 5.5,
              damage: m.damage,
              knockback: 42,
              color: m.color,
              visualModel: 'orb',
              customPolygon: null,
              sourceType: 'summon',
              modifier: 'none',
              bouncesLeft: 0,
              hitIds: new Set(),
              life: 0.65,
            });
          }
        }
      }
    }

    // Projectiles (with Ricochet, Homing, Pierce, Barrels & Shield Parry!)
    for (let i = st.projectiles.length - 1; i >= 0; i--) {
      const pr = st.projectiles[i];
      if (st.timeStops.some((tz) => tz.ownerId !== pr.ownerId && Math.hypot(pr.x - tz.x, pr.y - tz.y) <= tz.radius + pr.radius)) {
        continue;
      }
      if (pr.modifier === 'homing') {
        let tgt = null;
        let bestD = 380;
        for (const f of st.fighters) {
          if (!f.alive || f.id === pr.ownerId) continue;
          const d = Math.hypot(f.x - pr.x, f.y - pr.y);
          if (d < bestD) { bestD = d; tgt = f; }
        }
        if (tgt) {
          const desired = Math.atan2(tgt.y - pr.y, tgt.x - pr.x);
          const curA = Math.atan2(pr.vy, pr.vx);
          let diff = desired - curA;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const spd = Math.hypot(pr.vx, pr.vy);
          const nextA = curA + clamp(diff, -3.2 * DT, 3.2 * DT);
          pr.vx = Math.cos(nextA) * spd;
          pr.vy = Math.sin(nextA) * spd;
          pr.angle = nextA;
        }
      }

      const prevX = pr.x;
      const prevY = pr.y;
      pr.x += pr.vx * DT;
      pr.y += pr.vy * DT;
      pr.life -= DT;

      const hitX = pr.x < 12 || pr.x > WORLD_W - 12;
      const hitY = pr.y < 12 || pr.y > WORLD_H - 12;
      const hitObs = !pr.pierceWalls && this.collidesAnyObstacle(pr.x, pr.y, pr.radius * 0.8);
      if (hitX || hitY || hitObs) {
        if ((pr.bouncesLeft || 0) > 0) {
          pr.bouncesLeft -= 1;
          if (hitX) pr.vx = -pr.vx;
          if (hitY) pr.vy = -pr.vy;
          if (hitObs) {
            if (!this.collidesAnyObstacle(prevX, pr.y, pr.radius * 0.8)) pr.vx = -pr.vx;
            else if (!this.collidesAnyObstacle(pr.x, prevY, pr.radius * 0.8)) pr.vy = -pr.vy;
            else { pr.vx = -pr.vx; pr.vy = -pr.vy; }
          }
          pr.x = clamp(prevX + pr.vx * DT, 14, WORLD_W - 14);
          pr.y = clamp(prevY + pr.vy * DT, 14, WORLD_H - 14);
          pr.angle = Math.atan2(pr.vy, pr.vx);
          this.pendingEvents.push({ kind: 'ricochet', x: pr.x, y: pr.y });
        } else {
          st.projectiles.splice(i, 1);
          continue;
        }
      }
      if (pr.life <= 0) { st.projectiles.splice(i, 1); continue; }

      let destroyProj = false;
      for (const rw of st.riotWalls) {
        if (rw.ownerId === pr.ownerId || rw.hp <= 0) continue;
        const hit = pointToSegmentDist(pr.x, pr.y, rw.x1, rw.y1, rw.x2, rw.y2);
        if (hit.dist <= pr.radius + rw.thickness * 0.5) {
          rw.hp -= pr.damage;
          rw.flash = 0.1;
          destroyProj = true;
          break;
        }
      }
      if (!destroyProj) {
        for (let di = st.decoys.length - 1; di >= 0; di--) {
          const dc = st.decoys[di];
          if (dc.ownerId === pr.ownerId) continue;
          if (Math.hypot(pr.x - dc.x, pr.y - dc.y) <= pr.radius + dc.radius) {
            this.pendingEvents.push({ kind: 'float_pop', x: Math.round(dc.x), y: Math.round(dc.y - 30), text: 'DECOY!', color: '#00D4FF', size: 13 });
            st.decoys.splice(di, 1);
            destroyProj = true;
            break;
          }
        }
      }
      if (!destroyProj) {
        for (const b of st.barrels) {
          if (!b.alive) continue;
          if (Math.hypot(pr.x - b.x, pr.y - b.y) <= pr.radius + b.radius) {
            this.damageBarrel(b, pr.damage, pr.owner);
            destroyProj = pr.modifier !== 'pierce';
            break;
          }
        }
      }

      if (!destroyProj) {
        for (const target of st.fighters) {
          if (!target.alive || target.id === pr.ownerId || pr.hitIds?.has(target.id)) continue;
          if (Math.hypot(pr.x - target.x, pr.y - target.y) <= pr.radius + target.radius) {
            if (target.shieldHp > 0 && target.shieldModifier === 'parry') {
              pr.ownerId = target.id;
              pr.owner = target;
              pr.vx = -pr.vx * 1.35;
              pr.vy = -pr.vy * 1.35;
              pr.angle = Math.atan2(pr.vy, pr.vx);
              pr.color = '#00D4FF';
              pr.life = Math.max(pr.life, 0.9);
              pr.hitIds?.clear();
              this.pendingEvents.push({ kind: 'parry', x: target.x, y: target.y });
              break;
            }
            let hitDmg = pr.damage;
            let hitKb = pr.knockback;
            let antiShieldMul = 1.0;
            const travelDist = Math.hypot(pr.x - (pr.sx ?? pr.x), pr.y - (pr.sy ?? pr.y));
            if (pr.fxStyle === 'heavy_sniper') {
              const ls = computeSniperLongshotMul(pr.sx, pr.sy, target.x, target.y);
              hitDmg = Math.round(hitDmg * ls.mul);
              antiShieldMul = 1.4;
              if (ls.isLongshot) this.pendingEvents.push({ kind: 'float_pop', x: Math.round(target.x), y: Math.round(target.y - 42), text: `LONGSHOT ×${ls.mul.toFixed(2)}!`, color: '#FFE600', size: 14 });
            } else if (pr.fxStyle === 'bone_buckshot' && travelDist <= 170) {
              hitKb = Math.round(hitKb * 1.38);
            }
            this.applyDamageToFighter(pr.owner, target, hitDmg, hitKb, Math.atan2(pr.vy, pr.vx), pr.color, pr.sourceType || 'projectile', { antiShieldMul });
            if (pr.fxStyle === 'nail_gun' && target.alive) {
              const nailRes = addNailStack(target, pr.owner, pr.damage, pr.color);
              if (nailRes.burst) {
                this.pendingEvents.push({ kind: 'nail_boom', x: Math.round(target.x), y: Math.round(target.y), r: 72, color: '#FF6B00', triple: true });
                for (const other of st.fighters) {
                  if (!other.alive || other.id === pr.ownerId) continue;
                  if (Math.hypot(other.x - target.x, other.y - target.y) <= 72 + other.radius) {
                    this.applyDamageToFighter(pr.owner, other, nailRes.burstDmg, 130, Math.atan2(other.y - target.y, other.x - target.x), '#FF6B00', 'projectile');
                  }
                }
              }
            }
            if (pr.modifier === 'pierce') pr.hitIds?.add(target.id);
            else { destroyProj = true; break; }
          }
        }
      }
      if (!destroyProj) {
        for (const m of st.minions) {
          if (m.ownerId === pr.ownerId || m.hp <= 0) continue;
          if (Math.hypot(pr.x - m.x, pr.y - m.y) <= pr.radius + m.radius) {
            this.damageMinion(m, pr.damage, pr.color);
            if (pr.modifier !== 'pierce') { destroyProj = true; break; }
          }
        }
      }
      if (destroyProj) st.projectiles.splice(i, 1);
    }

    // Step Server-Authoritative Tether Chains & Soul Binds
    for (let i = st.tethers.length - 1; i >= 0; i--) {
      const th = st.tethers[i];
      if (!th.owner?.alive) { st.tethers.splice(i, 1); continue; }
      th.sx = th.owner.x;
      th.sy = th.owner.y;
      th.x += th.vx * DT;
      th.y += th.vy * DT;
      th.life -= DT;
      let done = false;

      const hitEdge = th.x < 16 || th.x > WORLD_W - 16 || th.y < 16 || th.y > WORLD_H - 16;
      const hitWall = hitEdge || (th.fxStyle !== 'shadow_bind' && this.collidesAnyObstacle(th.x, th.y, th.radius * 0.55));
      if (hitWall) {
        if (th.modifier === 'wallZip') {
          const zx = clamp(th.x - Math.cos(th.angle) * (th.owner.radius + 14), th.owner.radius + 18, WORLD_W - th.owner.radius - 18);
          const zy = clamp(th.y - Math.sin(th.angle) * (th.owner.radius + 14), th.owner.radius + 18, WORLD_H - th.owner.radius - 18);
          const ox = Math.round(th.owner.x); const oy = Math.round(th.owner.y);
          this.pendingEvents.push({ kind: 'dash', sx: ox, sy: oy, ex: zx, ey: zy, angle: th.angle, width: 10, color: th.color, pure: true });
          th.owner.x = zx;
          th.owner.y = zy;
          this.resolveObstacleCollision(th.owner);
          this.pendingEvents.push({ kind: 'chain_latch', fxStyle: th.fxStyle || '', sx: ox, sy: oy, x: Math.round(zx), y: Math.round(zy), label: '立體機動!!' });
        }
        done = true;
      }
      if (!done) {
        for (const b of st.barrels) {
          if (!b.alive) continue;
          if (Math.hypot(th.x - b.x, th.y - b.y) <= th.radius + b.radius) {
            if (th.fxStyle === 'scrap_hook' || !th.fxStyle) {
              const ba = Math.atan2(th.owner.y - b.y, th.owner.x - b.x);
              const pullD = Math.max(0, Math.hypot(th.owner.x - b.x, th.owner.y - b.y) - 72);
              b.x = clamp(b.x + Math.cos(ba) * pullD, b.radius + 16, WORLD_W - b.radius - 16);
              b.y = clamp(b.y + Math.sin(ba) * pullD, b.radius + 16, WORLD_H - b.radius - 16);
              this.pendingEvents.push({ kind: 'float_pop', x: Math.round(b.x), y: Math.round(b.y - 26), text: '勾油桶!!', color: '#FFE600', size: 14 });
            } else {
              this.damageBarrel(b, th.damage * 1.4, th.owner);
            }
            done = true;
            break;
          }
        }
      }
      if (!done) {
        for (const target of st.fighters) {
          if (!target.alive || target.id === th.ownerId) continue;
          if (Math.hypot(th.x - target.x, th.y - target.y) <= th.radius + target.radius) {
            this.applyDamageToFighter(th.owner, target, th.damage, 45, th.angle, th.color, 'projectile');
            if (target.alive && (target.spawnInvuln || 0) <= 0 && target.dodgeInvuln <= 0) {
              if (hasSuperArmor(target)) {
                this.pendingEvents.push({ kind: 'float_pop', x: Math.round(target.x), y: Math.round(target.y - 36), text: '霸體免疫!', color: '#FFE600', size: 13 });
              } else if (th.modifier === 'swap') {
                const ox = th.owner.x; const oy = th.owner.y;
                th.owner.x = target.x; th.owner.y = target.y;
                target.x = ox; target.y = oy;
                this.resolveObstacleCollision(th.owner);
                this.resolveObstacleCollision(target);
                this.pendingEvents.push({ kind: 'swap_clap', sx: Math.round(ox), sy: Math.round(oy), ex: Math.round(th.owner.x), ey: Math.round(th.owner.y), color: th.color });
              } else if (th.fxStyle === 'shadow_bind') {
                target.rootTimer = Math.max(target.rootTimer || 0, 1.2);
                this.pendingEvents.push({ kind: 'shadow_root', sx: Math.round(th.owner.x), sy: Math.round(th.owner.y), x: Math.round(target.x), y: Math.round(target.y) });
              } else {
                const pdx = th.owner.x - target.x; const pdy = th.owner.y - target.y;
                const pDist = Math.hypot(pdx, pdy) || 1;
                const moveDist = Math.max(0, pDist - 64) * th.pullRatio;
                for (let sIdx = 0; sIdx < 10; sIdx++) {
                  const nx = clamp(target.x + (pdx / pDist) * (moveDist / 10), target.radius + 14, WORLD_W - target.radius - 14);
                  const ny = clamp(target.y + (pdy / pDist) * (moveDist / 10), target.radius + 14, WORLD_H - target.radius - 14);
                  if (this.collidesAnyObstacle(nx, ny, target.radius)) break;
                  target.x = nx; target.y = ny;
                }
                target.slowTimer = Math.max(target.slowTimer, 0.4);
                const latchLabel = th.fxStyle === 'kurapika_chain' ? '律法鎖鏈!!' : 'HOOKED!!';
                this.pendingEvents.push({ kind: 'chain_latch', fxStyle: th.fxStyle || '', sx: Math.round(th.owner.x), sy: Math.round(th.owner.y), x: Math.round(target.x), y: Math.round(target.y), label: latchLabel });
                if (th.modifier === 'soulBind') {
                  st.soulBinds.push({ owner: th.owner, target, sx: th.owner.x, sy: th.owner.y, tx: target.x, ty: target.y, maxDist: 205, color: th.color, fxStyle: th.fxStyle || '', life: th.bindDuration, maxLife: th.bindDuration });
                }
              }
            }
            done = true;
            break;
          }
        }
      }
      if (done || th.life <= 0) st.tethers.splice(i, 1);
    }

    for (let i = st.soulBinds.length - 1; i >= 0; i--) {
      const sb = st.soulBinds[i];
      sb.life -= DT;
      if (!sb.owner?.alive || !sb.target?.alive || sb.life <= 0) { st.soulBinds.splice(i, 1); continue; }
      sb.sx = sb.owner.x; sb.sy = sb.owner.y;
      sb.tx = sb.target.x; sb.ty = sb.target.y;
      const dx = sb.target.x - sb.owner.x;
      const dy = sb.target.y - sb.owner.y;
      const dist = Math.hypot(dx, dy);
      if (dist > sb.maxDist + 34) {
        this.pendingEvents.push({ kind: 'chain_snap', x: Math.round(sb.target.x), y: Math.round(sb.target.y) });
        this.applyDamageToFighter(sb.owner, sb.target, 38, 135, Math.atan2(dy, dx), '#FF1E6E', 'projectile');
        st.soulBinds.splice(i, 1);
      } else if (dist > sb.maxDist) {
        const pull = (dist - sb.maxDist) * 7.5;
        sb.target.kbVx -= (dx / dist) * pull * DT * 12;
        sb.target.kbVy -= (dy / dist) * pull * DT * 12;
      }
    }

    this.tickCount++;
    if (this.tickCount % BROADCAST_EVERY === 0) this.broadcastSnapshot();
  }

  detonateShadowCloneServer(m) {
    const st = this.state;
    const blastR = 72;
    const blastDmg = Math.round(m.damage * 2.0);
    this.pendingEvents.push({ kind: 'smoke_puff', x: Math.round(m.x), y: Math.round(m.y) });
    this.pendingEvents.push({ kind: 'ring', ownerId: m.ownerId, x: Math.round(m.x), y: Math.round(m.y), r: blastR, color: m.color || '#FFE600', sound: 'grenade_boom' });
    this.pendingEvents.push({ kind: 'float_pop', x: Math.round(m.x), y: Math.round(m.y - 34), text: 'POOF! 分身爆破!', color: '#FFE600', size: 13 });
    for (const target of st.fighters) {
      if (!target.alive || target.id === m.ownerId) continue;
      if (Math.hypot(target.x - m.x, target.y - m.y) <= blastR + target.radius) {
        this.applyDamageToFighter(m.owner, target, blastDmg, 135, Math.atan2(target.y - m.y, target.x - m.x), m.color || '#FFE600', 'summon');
      }
    }
  }

  detonateClockworkServer(m) {
    const st = this.state;
    const blastR = 68;
    const blastDmg = Math.round(m.damage * 1.45);
    this.pendingEvents.push({ kind: 'ring', ownerId: m.ownerId, x: Math.round(m.x), y: Math.round(m.y), r: blastR, color: m.color || '#FFE600', sound: 'grenade_boom' });
    for (const target of st.fighters) {
      if (!target.alive || target.id === m.ownerId) continue;
      if (Math.hypot(target.x - m.x, target.y - m.y) <= blastR + target.radius) {
        this.applyDamageToFighter(m.owner, target, blastDmg, 130, Math.atan2(target.y - m.y, target.x - m.x), m.color || '#FFE600', 'summon');
      }
    }
    const baseA = (m.cwAngle || 0) + Math.PI / 4;
    for (let g = 0; g < 4; g++) {
      const a = baseA + (g * Math.PI) / 2;
      st.projectiles.push({
        id: this.nextEntityId++,
        ownerId: m.ownerId,
        owner: m.owner,
        x: m.x + Math.cos(a) * 14,
        y: m.y + Math.sin(a) * 14,
        vx: Math.cos(a) * 440,
        vy: Math.sin(a) * 440,
        angle: a,
        radius: 7,
        damage: Math.max(8, Math.round(m.damage * 0.55)),
        knockback: 45,
        color: m.color || '#FFE600',
        chroma: m.chroma || '',
        visualModel: 'orb',
        customPolygon: null,
        fxStyle: 'clockwork_gear',
        sourceType: 'summon',
        modifier: 'none',
        bouncesLeft: 1,
        hitIds: new Set(),
        life: 0.72,
      });
    }
  }

  broadcastSnapshot() {
    const st = this.state;
    if (!st) return;
    const events = this.pendingEvents;
    this.pendingEvents = [];

    this.broadcast({
      type: 'state',
      elapsed: st.elapsed,
      introTimer: Math.round(st.introTimer * 100) / 100,
      zone: st.zone,
      barrels: st.barrels.map((b) => ({ id: b.id, x: b.x, y: b.y, radius: b.radius, alive: b.alive, flash: b.flash })),
      pads: st.pads.map((p) => ({ id: p.id, x: p.x, y: p.y, radius: p.radius, angle: p.angle, cooldown: Math.round(p.cooldown * 10) / 10 })),
      airdrop: st.airdrop ? { x: st.airdrop.x, y: st.airdrop.y, landed: st.airdrop.landed, timer: Math.round(st.airdrop.timer * 100) / 100, duration: st.airdrop.duration } : null,
      hazardZones: st.hazardZones.map((hz) => ({ x: Math.round(hz.x), y: Math.round(hz.y), radius: hz.radius, fxStyle: hz.fxStyle || '', life: Math.round(hz.life * 100) / 100, maxLife: hz.maxLife })),
      vortexZones: st.vortexZones.map((vz) => ({ x: Math.round(vz.x), y: Math.round(vz.y), radius: vz.radius, life: Math.round(vz.life * 100) / 100, maxLife: vz.maxLife })),
      timeStops: st.timeStops.map((tz) => ({ x: Math.round(tz.x), y: Math.round(tz.y), radius: tz.radius, life: Math.round(tz.life * 100) / 100, maxLife: tz.maxLife })),
      iaidoMarks: st.iaidoMarks.map((im) => ({ targetId: im.targetId, progress: Math.round((1 - im.timer / im.maxTimer) * 100) / 100 })),
      ultBeams: st.ultBeams.map((ub) => ({ ownerId: ub.ownerId, angle: Math.round(ub.angle * 100) / 100, width: ub.width, color: ub.color, life: Math.round(ub.life * 100) / 100, maxLife: ub.maxLife })),
      ultDomains: st.ultDomains.map((ud) => ({ x: Math.round(ud.x), y: Math.round(ud.y), radius: ud.radius, life: Math.round(ud.life * 100) / 100, maxLife: ud.maxLife })),
      ultMeteors: st.ultMeteors.map((um) => ({ tx: Math.round(um.tx), ty: Math.round(um.ty), radius: um.radius, timer: Math.round(um.timer * 100) / 100, duration: um.duration })),
      ultTelegraphs: st.ultTelegraphs.map((ut) => ({ ultType: ut.ultType, sx: Math.round(ut.sx), sy: Math.round(ut.sy), angle: Math.round(ut.angle * 100) / 100, width: ut.width, length: ut.length, coneHalfAngle: ut.coneHalfAngle || 0, coreRange: ut.coreRange || 0, timer: Math.round(ut.timer * 100) / 100, duration: ut.duration })),
      waterPuddles: st.waterPuddles.map((wp) => ({ ownerId: wp.ownerId, x: wp.x, y: wp.y, radius: wp.radius, life: Math.round(wp.life * 100) / 100, maxLife: wp.maxLife })),
      riotWalls: st.riotWalls.map((rw) => ({ ownerId: rw.ownerId, x: Math.round(rw.x), y: Math.round(rw.y), x1: Math.round(rw.x1), y1: Math.round(rw.y1), x2: Math.round(rw.x2), y2: Math.round(rw.y2), angle: Math.round(rw.angle * 100) / 100, thickness: rw.thickness, hp: Math.round(rw.hp), maxHp: rw.maxHp, color: rw.color, chroma: rw.chroma || '', flash: rw.flash || 0, life: Math.round(rw.life * 100) / 100, maxLife: rw.maxLife })),
      decoys: st.decoys.map((dc) => ({ ownerId: dc.ownerId, x: Math.round(dc.x), y: Math.round(dc.y), angle: Math.round(dc.angle * 100) / 100, radius: dc.radius, color: dc.color, chroma: dc.chroma || '', life: Math.round(dc.life * 100) / 100, maxLife: dc.maxLife })),
      oilSlicks: st.oilSlicks.map((os) => ({ ownerId: os.ownerId, x: Math.round(os.x), y: Math.round(os.y), radius: os.radius, life: Math.round(os.life * 100) / 100, maxLife: os.maxLife })),
      rollingBalls: st.rollingBalls.map((rb) => ({ x: Math.round(rb.x), y: Math.round(rb.y), radius: rb.radius, color: rb.color, chroma: rb.chroma || '', spin: Math.round((rb.spin || 0) * 100) / 100 })),
      koth: st.koth ? { enabled: true, x: st.koth.x, y: st.koth.y, radius: st.koth.radius, holderId: st.koth.holderId, holderName: st.koth.holderName, holderColor: st.koth.holderColor, contested: st.koth.contested, topProgress: Math.round(st.koth.topProgress), timeLeft: Math.round((st.koth.timeLeft ?? 90) * 10) / 10, overtime: Boolean(st.koth.overtime) } : null,
      fighters: st.fighters.map((f) => ({
        id: f.id,
        name: f.name,
        accent: f.accent,
        x: Math.round(f.x * 10) / 10,
        y: Math.round(f.y * 10) / 10,
        angle: Math.round(f.angle * 100) / 100,
        hp: Math.round(f.hp * 10) / 10,
        maxHp: f.maxHp,
        shieldHp: Math.round(f.shieldHp * 10) / 10,
        shieldFxStyle: f.shieldFxStyle || '',
        ultEnergy: Math.round((f.ultEnergy || 0) * 10) / 10,
        awakenTimer: Math.round((f.awakenTimer || 0) * 100) / 100,
        dodgeInvuln: f.dodgeInvuln > 0,
        spawnInvuln: Math.round((f.spawnInvuln || 0) * 10) / 10,
        respawnTimer: Math.round((f.respawnTimer || 0) * 10) / 10,
        markTimer: Math.round(f.markTimer * 10) / 10,
        stunTimer: Math.round((f.stunTimer || 0) * 100) / 100,
        rootTimer: Math.round((f.rootTimer || 0) * 100) / 100,
        nailStacks: f.nailData?.stacks || 0,
        hakiStacks: f.hakiStacks || 0,
        meleeComboStage: f.meleeComboStage || 0,
        meleeChargeRatio: f.meleeCharge ? Math.round(clamp(f.meleeCharge.time / 0.65, 0, 1) * 100) / 100 : 0,
        meleeChargeReady: Boolean(f.meleeCharge && f.meleeCharge.time >= 0.25),
        chainsawSpinning: Boolean(f.chainsawSpin),
        chainsawHeat: f.chainsawSpin ? Math.round(f.chainsawSpin.heat * 100) / 100 : 0,
        flash: f.flash,
        alive: f.alive,
        kills: f.kills,
        cooldowns: f.cooldowns.map((c) => Math.round(c * 100) / 100),
        maxCooldowns: f.maxCooldowns,
        charges: f.charges,
        maxCharges: f.maxCharges,
      })),
      projectiles: st.projectiles.map((pr) => ({
        x: Math.round(pr.x),
        y: Math.round(pr.y),
        angle: Math.round(pr.angle * 100) / 100,
        fistSide: pr.fistSide || 1,
        radius: pr.radius,
        color: pr.color,
        chroma: pr.chroma || '',
        visualModel: pr.visualModel,
        customPolygon: pr.customPolygon,
        fxStyle: pr.fxStyle || '',
        isSwordWave: Boolean(pr.isSwordWave),
      })),
      tethers: st.tethers.map((th) => ({
        sx: Math.round(th.sx),
        sy: Math.round(th.sy),
        x: Math.round(th.x),
        y: Math.round(th.y),
        radius: th.radius,
        color: th.color,
        fxStyle: th.fxStyle || '',
      })),
      soulBinds: st.soulBinds.map((sb) => ({
        sx: Math.round(sb.sx),
        sy: Math.round(sb.sy),
        tx: Math.round(sb.tx),
        ty: Math.round(sb.ty),
        maxDist: sb.maxDist,
        color: sb.color,
        fxStyle: sb.fxStyle || '',
        life: Math.round(sb.life * 100) / 100,
        maxLife: sb.maxLife,
      })),
      grenades: st.grenades.map((g) => ({
        sx: Math.round(g.sx),
        sy: Math.round(g.sy),
        tx: Math.round(g.tx),
        ty: Math.round(g.ty),
        radius: g.radius,
        timer: Math.round(g.timer * 100) / 100,
        duration: g.duration,
        color: g.color,
        visualModel: g.visualModel,
        customPolygon: g.customPolygon,
        fxStyle: g.fxStyle || '',
      })),
      telegraphs: st.telegraphs.map((t) => ({
        kind: t.kind,
        sx: Math.round(t.sx),
        sy: Math.round(t.sy),
        tx: Math.round(t.tx),
        ty: Math.round(t.ty),
        radius: t.radius,
        width: t.width,
        timer: Math.round(t.timer * 100) / 100,
        duration: t.duration,
      })),
      minions: st.minions.map((m) => ({
        ownerId: m.ownerId,
        ownerName: m.ownerName || m.owner?.name || '',
        x: Math.round(m.x),
        y: Math.round(m.y),
        angle: Math.round(m.angle * 100) / 100,
        radius: m.radius,
        hp: Math.round(m.hp),
        maxHp: m.maxHp,
        life: Math.round(m.life * 100) / 100,
        maxLife: m.maxLife || 5,
        color: m.color,
        chroma: m.chroma || '',
        visualModel: m.visualModel,
        customPolygon: m.customPolygon,
        fxStyle: m.fxStyle || '',
        dogState: m.dogState || 'chase',
        frenzied: Boolean(m.frenzied),
        overdrive: Math.round((m.overdrive || 0) * 100) / 100,
        overheating: Boolean(m.overheating),
        walkPhase: Math.round((m.walkPhase || 0) * 100) / 100,
        cloneBurst: Math.round((m.cloneBurst || 0) * 100) / 100,
        punchAnim: Math.round((m.punchAnim || 0) * 100) / 100,
        flash: m.flash,
      })),
      events,
    });
  }
}
