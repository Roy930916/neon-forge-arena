// bot.js — Procedural Legal-100pt 3-Skill Bot Generator (5 Categories incl. Grenade & Summon) & Combat AI

import {
  DEFAULT_MODEL_BY_TYPE,
  NEON_COLORS,
  SKILL_LIMITS,
  SKILL_MODIFIERS,
  ULTIMATE_CATALOG,
  clamp,
  createSkillId,
  evaluateSkill,
  evaluateUltimate,
  normalizeSkillName,
  roundToStep,
  sanitizeUltimate,
} from './balance.js';
import { generateRandomAvatar } from './avatar.js';

export const AI_DIFFICULTIES = {
  novice: { id: 'novice', label: '新手 AI', aimLead: 0.12, aimJitter: 0.24, dodgeMult: 0.45, castGapMul: 1.75, targetBudget: [64, 80] },
  standard: { id: 'standard', label: '標準 AI', aimLead: 0.46, aimJitter: 0.09, dodgeMult: 1.0, castGapMul: 1.25, targetBudget: [78, 94] },
  hell: { id: 'hell', label: '地獄 AI', aimLead: 0.85, aimJitter: 0.02, dodgeMult: 1.45, castGapMul: 0.88, targetBudget: [90, 100] },
};

const BOT_NAMES = [
  '巷口阿伯',
  '手滑按到大招',
  '只拉滿攻速',
  '別躲紅圈',
  '滑鼠沒電了',
  '吃我一記滑步',
  'KetchupKing',
  'LagMaster99',
  '鍵盤敲到冒煙',
  '我就愛貼臉',
  '全點傷害不點命',
  '手榴彈丟腳下',
  '網路線被貓咬',
  '下班只想開扁',
  '路過撿尾刀',
  '紅圈是我家',
  '豆漿加蛋不加糖',
  'PixelBrawler',
  'NoAimJustVibes',
  'TrashCanPro',
  '炸彈超人阿明',
  '不要追我了啦',
  '隔壁老王開大',
  '這配點穩贏',
];

let botNameDeck = [];
function pickUniqueBotName() {
  if (botNameDeck.length === 0) {
    botNameDeck = [...BOT_NAMES];
    for (let i = botNameDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [botNameDeck[i], botNameDeck[j]] = [botNameDeck[j], botNameDeck[i]];
    }
  }
  return botNameDeck.pop();
}

const SKILL_PREFIXES = ['爆裂', '重管', '塗鴉', '硬派', '暴走', '碎骨', '極速', '廢鐵'];
const SKILL_SUFFIXES = {
  projectile: ['釘槍', '連砲', '狙擊管', '散彈'],
  aoe: ['塗鴉彈', '大鐵球', '爆竹串', '震撼罐'],
  dash: ['滑步', '剃刀斬', '漂移步', '側閃'],
  shield: ['防爆牆', '電音罩', '反彈盾', '鐵殼'],
  summon: ['發條機', '跟屁砲', '瘋狗隊', '小砲塔'],
  melee: ['鐵管斬', '大砍刀', '電鋸刃', '破彈斬'],
  tether: ['鉤爪', '鋼索鏈', '鐵錨鎖', '換位印'],
};

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

export function generateLegalRandomSkill(preferredType, excludedSkills = []) {
  const type = preferredType || pick(['projectile', 'aoe', 'dash', 'shield', 'summon', 'melee', 'tether']);
  const color = pick(NEON_COLORS);
  const usedNames = new Set(excludedSkills.map((sk) => normalizeSkillName(sk?.name)));
  let name = pick(SKILL_PREFIXES) + pick(SKILL_SUFFIXES[type]);
  for (let tries = 0; tries < 24 && usedNames.has(normalizeSkillName(name)); tries++) {
    name = pick(SKILL_PREFIXES) + pick(SKILL_SUFFIXES[type]);
  }
  if (usedNames.has(normalizeSkillName(name))) {
    name = `${name.slice(0, 11)}II`;
  }
  const hasDamage = type === 'dash' || type === 'shield' ? Math.random() < 0.6 : true;
  const visualModel =
    type === 'summon'
      ? pick(['drone', 'turret', 'swarmer'])
      : DEFAULT_MODEL_BY_TYPE[type];

  const mods = SKILL_MODIFIERS[type] || [];
  const chosenMod = Math.random() < 0.48 && mods.length > 1 ? pick(mods.slice(1)).id : 'none';

  const skill = {
    skillId: createSkillId('gen'),
    source: 'custom',
    name,
    type,
    modifier: chosenMod,
    damage: 16,
    size: 20,
    speedRange: 40,
    cooldown: type === 'summon' ? 3.8 : 2.5,
    count: 1,
    dashSegments: type === 'dash' ? (hasDamage ? pick([1, 2]) : pick([2, 3])) : type === 'melee' ? pick([1, 2]) : 1,
    summonCount: type === 'summon' ? pick([1, 2]) : 1,
    hasDamage,
    color,
    visualModel,
    customPolygon: null,
  };

  const targetBudget = Math.floor(randRange(76, 94));
  const params =
    type === 'dash'
      ? hasDamage
        ? ['damage', 'size', 'speedRange', 'cooldown', 'dashSegments']
        : ['speedRange', 'cooldown', 'dashSegments']
      : type === 'shield'
      ? hasDamage
        ? ['damage', 'size', 'speedRange', 'cooldown']
        : ['size', 'speedRange', 'cooldown']
      : type === 'summon'
      ? ['damage', 'size', 'speedRange', 'cooldown', 'summonCount']
      : type === 'melee'
      ? ['damage', 'size', 'speedRange', 'cooldown', 'dashSegments']
      : type === 'tether'
      ? ['damage', 'size', 'speedRange', 'cooldown']
      : ['damage', 'size', 'speedRange', 'cooldown', 'count'];

  for (let iter = 0; iter < 50; iter++) {
    const ev = evaluateSkill(skill);
    if (ev.totalCost >= targetBudget) break;

    const param = pick(params);
    const limit = SKILL_LIMITS[param];
    const next = { ...skill };

    if (param === 'cooldown') {
      const dec = roundToStep(randRange(0.1, 0.35), limit.step);
      next.cooldown = roundToStep(clamp(skill.cooldown - dec, limit.min, limit.max), limit.step);
    } else if (param === 'count' || param === 'dashSegments' || param === 'summonCount') {
      if (Math.random() < 0.35) {
        next[param] = Math.min(limit.max, skill[param] + 1);
      }
    } else {
      const inc = roundToStep(randRange(4, 14), limit.step);
      next[param] = roundToStep(clamp(skill[param] + inc, limit.min, limit.max), limit.step);
    }

    const nextEv = evaluateSkill(next);
    if (nextEv.valid && nextEv.totalCost <= 100) {
      Object.assign(skill, next);
    }
  }

  return skill;
}

export function generateRandomBotBuild(_slotIndex = 0) {
  const name = pickUniqueBotName();
  const accent = pick(['#FF1E6E', '#FF6B00', '#9B4DFF', '#FF1E6E']);
  const slot0 = generateLegalRandomSkill(pick(['projectile', 'aoe']), []);
  const slot1 = generateLegalRandomSkill(pick(['aoe', 'dash', 'summon']), [slot0]);
  const slot2 = generateLegalRandomSkill(pick(['dash', 'shield', 'summon', 'projectile']), [slot0, slot1]);
  const ultType = pick(Object.keys(ULTIMATE_CATALOG));
  let ult = { type: ultType, power: 20, scale: 20, duration: 20, chargeSpeed: 20 };
  const uKeys = ['power', 'scale', 'duration', 'chargeSpeed'];
  for (let i = 0; i < 36; i++) {
    const k = pick(uKeys);
    const cand = { ...ult, [k]: Math.min(100, ult[k] + 6) };
    if (evaluateUltimate(cand).valid) ult = cand;
  }

  return {
    name,
    accent,
    avatar: generateRandomAvatar(),
    skills: [slot0, slot1, slot2],
    ultimate: sanitizeUltimate(ult),
  };
}

export function updateBotAI(bot, state, dt) {
  if (!bot.alive) return;
  const diff = AI_DIFFICULTIES[state.aiDifficulty] || AI_DIFFICULTIES.standard;

  bot.aiTimer = (bot.aiTimer || 0) - dt;
  if (bot.aiTimer <= 0) {
    bot.aiStrafeDir = Math.random() < 0.5 ? -1 : 1;
    bot.aiTimer = randRange(0.55, 1.45);
  }

  let target = null;
  let bestScore = Infinity;
  for (const other of state.fighters) {
    if (!other.alive || other.id === bot.id) continue;
    const d = Math.hypot(other.x - bot.x, other.y - bot.y);
    const hpBias = (other.hp / other.maxHp) * 140;
    const score = d + hpBias;
    if (score < bestScore) {
      bestScore = score;
      target = other;
    }
  }

  let moveX = 0;
  let moveY = 0;
  let dodging = false;

  // Dodge incoming thrown grenades!
  for (const g of state.grenades || []) {
    if (g.ownerId === bot.id) continue;
    const dx = bot.x - g.tx;
    const dy = bot.y - g.ty;
    const dist = Math.hypot(dx, dy);
    const safeDist = g.radius + bot.radius + 26;
    if (dist < safeDist) {
      const nx = dist > 1 ? dx / dist : Math.cos(bot.angle + 1.57);
      const ny = dist > 1 ? dy / dist : Math.sin(bot.angle + 1.57);
      moveX += nx * 2.8 * diff.dodgeMult;
      moveY += ny * 2.8 * diff.dodgeMult;
      dodging = true;
    }
  }

  // Avoid ground burn zones
  for (const hz of state.hazardZones || []) {
    if (hz.ownerId === bot.id) continue;
    const dx = bot.x - hz.x;
    const dy = bot.y - hz.y;
    const dist = Math.hypot(dx, dy);
    if (dist < hz.radius + bot.radius + 14) {
      moveX += (dx / (dist || 1)) * 2.2 * diff.dodgeMult;
      moveY += (dy / (dist || 1)) * 2.2 * diff.dodgeMult;
      dodging = true;
    }
  }

  // Hell / Standard AI contests active Airdrop Supply Crates!
  if (!dodging && diff.id !== 'novice' && state.airdrop && state.airdrop.landed) {
    const adx = state.airdrop.x - bot.x;
    const ady = state.airdrop.y - bot.y;
    const ad = Math.hypot(adx, ady) || 1;
    if (ad < 320) {
      moveX += (adx / ad) * (diff.id === 'hell' ? 1.6 : 0.9);
      moveY += (ady / ad) * (diff.id === 'hell' ? 1.6 : 0.9);
    }
  }

  // Dodge telegraphs
  for (const tel of state.telegraphs || []) {
    if (tel.ownerId === bot.id) continue;
    if (tel.kind === 'aoe') {
      const dx = bot.x - tel.tx;
      const dy = bot.y - tel.ty;
      const dist = Math.hypot(dx, dy);
      if (dist < tel.radius + bot.radius + 24) {
        const nx = dist > 1 ? dx / dist : Math.cos(bot.angle + 1.57);
        const ny = dist > 1 ? dy / dist : Math.sin(bot.angle + 1.57);
        moveX += nx * 2.6;
        moveY += ny * 2.6;
        dodging = true;
      }
    } else if (tel.kind === 'line') {
      const vx = tel.tx - tel.sx;
      const vy = tel.ty - tel.sy;
      const lenSq = vx * vx + vy * vy || 1;
      const t = clamp(((bot.x - tel.sx) * vx + (bot.y - tel.sy) * vy) / lenSq, 0, 1);
      const dx = bot.x - (tel.sx + vx * t);
      const dy = bot.y - (tel.sy + vy * t);
      const dist = Math.hypot(dx, dy);
      if (dist < tel.width + bot.radius + 20) {
        const perpX = dist > 1 ? dx / dist : -vy / Math.sqrt(lenSq);
        const perpY = dist > 1 ? dy / dist : vx / Math.sqrt(lenSq);
        moveX += perpX * 2.5;
        moveY += perpY * 2.5;
        dodging = true;
      }
    }
  }

  // Dodge enemy 0.45s Ultimate Line Telegraphs (Kamehameha & Serious Punch!)
  for (const ut of state.ultTelegraphs || []) {
    if (ut.ownerId === bot.id) continue;
    const vx = Math.cos(ut.angle) * ut.length;
    const vy = Math.sin(ut.angle) * ut.length;
    const lenSq = vx * vx + vy * vy || 1;
    const t = clamp(((bot.x - ut.sx) * vx + (bot.y - ut.sy) * vy) / lenSq, 0, 1);
    const dx = bot.x - (ut.sx + vx * t);
    const dy = bot.y - (ut.sy + vy * t);
    const dLine = Math.hypot(dx, dy);
    if (dLine < ut.width * 0.65 + bot.radius + 26) {
      const perpX = dLine > 1 ? dx / dLine : -vy / Math.sqrt(lenSq);
      const perpY = dLine > 1 ? dy / dLine : vx / Math.sqrt(lenSq);
      moveX += perpX * 3.0;
      moveY += perpY * 3.0;
      dodging = true;
    }
  }

  // King of the Hill: actively contest/capture the center graffiti zone!
  if (!dodging && state.koth?.enabled) {
    const kx = state.koth.x - bot.x;
    const ky = state.koth.y - bot.y;
    const kd = Math.hypot(kx, ky) || 1;
    if (kd > state.koth.radius * 0.65) {
      moveX += (kx / kd) * 1.15;
      moveY += (ky / kd) * 1.15;
    }
  }

  // Stay inside shrinking safe zone
  const zDx = bot.x - state.zone.x;
  const zDy = bot.y - state.zone.y;
  const zDist = Math.hypot(zDx, zDy);
  if (zDist > state.zone.radius - bot.radius - 55) {
    const pull = zDist > state.zone.radius ? 3.2 : 1.7;
    moveX += (-zDx / (zDist || 1)) * pull;
    moveY += (-zDy / (zDist || 1)) * pull;
  }

  if (target) {
    const dx = target.x - bot.x;
    const dy = target.y - bot.y;
    const dist = Math.hypot(dx, dy) || 1;
    const dirX = dx / dist;
    const dirY = dy / dist;

    const leadTime = clamp(dist / 780, 0.05, 0.42);
    const jitterAngle = (Math.random() - 0.5) * diff.aimJitter;
    let aimX = target.x + (target.vx || 0) * leadTime * diff.aimLead;
    let aimY = target.y + (target.vy || 0) * leadTime * diff.aimLead;

    // Hell AI opportunistically detonates oil barrels right next to the target!
    if (diff.id === 'hell' && state.barrels) {
      for (const b of state.barrels) {
        if (!b.alive) continue;
        if (Math.hypot(b.x - target.x, b.y - target.y) < 110 && Math.hypot(b.x - bot.x, b.y - bot.y) < 420) {
          aimX = b.x;
          aimY = b.y;
          break;
        }
      }
    }

    const baseAimA = Math.atan2(aimY - bot.y, aimX - bot.x) + jitterAngle;
    const aimDist = Math.hypot(aimX - bot.x, aimY - bot.y);
    bot.aimX = bot.x + Math.cos(baseAimA) * aimDist;
    bot.aimY = bot.y + Math.sin(baseAimA) * aimDist;
    bot.angle = baseAimA;

    const prefRange = 280;
    if (!dodging) {
      if (dist > prefRange + 55) {
        moveX += dirX * 1.05;
        moveY += dirY * 1.05;
      } else if (dist < prefRange * 0.5) {
        moveX -= dirX * 0.85;
        moveY -= dirY * 0.85;
      }
      const strafe = bot.aiStrafeDir || 1;
      moveX += -dirY * strafe * 0.78;
      moveY += dirX * strafe * 0.78;
    }

    for (const obs of state.obstacles) {
      const cx = clamp(bot.x, obs.x, obs.x + obs.w);
      const cy = clamp(bot.y, obs.y, obs.y + obs.h);
      const odx = bot.x - cx;
      const ody = bot.y - cy;
      const od = Math.hypot(odx, ody);
      const margin = bot.radius + 32;
      if (od < margin && od > 0.01) {
        const push = ((margin - od) / margin) * 1.9;
        moveX += (odx / od) * push;
        moveY += (ody / od) * push;
      }
    }

    // Cast across all 3 slots!
    if (bot.castLock <= 0 && state.elapsed >= 0.85) {
      bot.aiCastGap = (bot.aiCastGap || 0) - dt;
      if (bot.aiCastGap <= 0) {
        if ((bot.ultEnergy || 0) >= 100 && dist <= 520 && state.tryCastUltimate) {
          state.tryCastUltimate(bot, bot.aimX, bot.aimY);
          bot.aiCastGap = 0.45 * diff.castGapMul;
        }
        for (let slot = 0; slot < bot.skillEvals.length; slot++) {
          if (bot.cooldowns[slot] > 0 || bot.segDelays[slot] > 0) continue;
          const ev = bot.skillEvals[slot];
          const type = ev.skill.type;

          if (type === 'summon') {
            state.tryCastSkill(bot, slot, bot.aimX, bot.aimY);
            bot.aiCastGap = 0.35 * diff.castGapMul;
            break;
          } else if (type === 'dash') {
            if (dodging && Math.random() < 0.55 * diff.dodgeMult) {
              state.tryCastSkill(bot, slot, bot.x + moveX * 160, bot.y + moveY * 160);
              bot.aiCastGap = 0.3 * diff.castGapMul;
              break;
            }
            if (ev.skill.hasDamage && dist <= ev.physics.dashDist + bot.radius + target.radius + 25) {
              state.tryCastSkill(bot, slot, bot.aimX, bot.aimY);
              bot.aiCastGap = 0.3 * diff.castGapMul;
              break;
            }
            if (!ev.skill.hasDamage && dist < 130) {
              state.tryCastSkill(bot, slot, bot.x - dirX * 180, bot.y - dirY * 180);
              bot.aiCastGap = 0.35 * diff.castGapMul;
              break;
            }
          } else if (type === 'shield') {
            if (dist <= ev.physics.shieldPulseRadius + 60 || bot.timeSinceHit < 0.5) {
              state.tryCastSkill(bot, slot, bot.x, bot.y);
              bot.aiCastGap = 0.32 * diff.castGapMul;
              break;
            }
          } else if (type === 'aoe') {
            if (dist <= ev.physics.aoeRange + ev.physics.aoeRadius * 0.45) {
              state.tryCastSkill(bot, slot, bot.aimX, bot.aimY);
              bot.aiCastGap = 0.28 * diff.castGapMul;
              break;
            }
          } else if (type === 'melee') {
            const incomingProj = (state.projectiles || []).find(
              (pr) => pr.ownerId !== bot.id && Math.hypot(pr.x - bot.x, pr.y - bot.y) <= ev.physics.meleeRadius + 24
            );
            if (incomingProj && Math.random() < 0.72 * diff.dodgeMult) {
              state.tryCastSkill(bot, slot, incomingProj.x, incomingProj.y);
              bot.aiCastGap = 0.24 * diff.castGapMul;
              break;
            }
            if (dist <= ev.physics.meleeRadius + target.radius + 14 || (ev.skill.modifier === 'swordWave' && dist <= ev.physics.meleeWaveRange * 0.9)) {
              state.tryCastSkill(bot, slot, bot.aimX, bot.aimY);
              bot.aiCastGap = 0.25 * diff.castGapMul;
              break;
            }
          } else if (type === 'tether') {
            if (dist <= ev.physics.tetherRange * 0.9 && dist >= 95) {
              state.tryCastSkill(bot, slot, bot.aimX, bot.aimY);
              bot.aiCastGap = 0.34 * diff.castGapMul;
              break;
            }
          } else {
            if (dist <= ev.physics.projRange * 0.96) {
              state.tryCastSkill(bot, slot, bot.aimX, bot.aimY);
              bot.aiCastGap = 0.24 * diff.castGapMul;
              break;
            }
          }
        }
      }
    }
  }

  const mLen = Math.hypot(moveX, moveY);
  if (mLen > 0.05) {
    bot.inputX = moveX / mLen;
    bot.inputY = moveY / mLen;
  } else {
    bot.inputX = 0;
    bot.inputY = 0;
  }
}
