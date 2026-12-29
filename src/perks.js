// perks.js — 《ROUNDS》-Style BO3 Loser 3-Choice Comic Perk Cards (10 Stackable Comeback Modifiers)

export const PERK_CATALOG = [
  {
    id: 'golden_clutch',
    icon: 'spark',
    name: '殘血金身',
    tag: '逆轉保命',
    color: '#FFE600',
    desc: '血量首次低於 25% 時觸發 1.2 秒無敵金身＋震退周圍敵人！',
  },
  {
    id: 'ricochet_plus',
    icon: 'projectile',
    name: '彈牆加碼',
    tag: '彈道強化',
    color: '#00D4FF',
    desc: '所有彈道技能額外獲得 +2 次彈牆反彈，且彈速 +12%！',
  },
  {
    id: 'ult_overdrive',
    icon: 'ult',
    name: '大招超頻',
    tag: '必殺加速',
    color: '#FF1E6E',
    desc: '大招自然回能 +45%，開局直接多送 +20% 大招能量！',
  },
  {
    id: 'dash_turbo',
    icon: 'dash',
    name: '瞬步加長',
    tag: '機動強化',
    color: '#B8FF00',
    desc: '位移距離 +28%，且位移類技能冷卻時間縮短 -15%！',
  },
  {
    id: 'vamp_fang',
    icon: 'fire',
    name: '嗜血反擊',
    tag: '吸血續戰',
    color: '#FF3B30',
    desc: '造成傷害時回復 16% 血量，拼血越打越硬！',
  },
  {
    id: 'titan_armor',
    icon: 'shield',
    name: '鋼鐵巨神',
    tag: '坦度強化',
    color: '#1D5BFF',
    desc: '最大血量 +85 HP，且承受擊退效果減半！',
  },
  {
    id: 'rapid_reload',
    icon: 'clock',
    name: '極速裝填',
    tag: '全技加速',
    color: '#9B4DFF',
    desc: '全部 3 招普通技能冷卻時間縮短 -18%！',
  },
  {
    id: 'bomb_revenge',
    icon: 'aoe',
    name: '挨打掉雷',
    tag: '反咬陷阱',
    color: '#FF6B00',
    desc: '每累計受到 95 點傷害，自動在原地落下 50 傷免費爆破雷！',
  },
  {
    id: 'giant_bullets',
    icon: 'target',
    name: '巨彈壓境',
    tag: '範圍暴力',
    color: '#FF1E6E',
    desc: '彈道與爆圈範圍放大 +24%，所有傷害額外 +10%！',
  },
  {
    id: 'speed_demon',
    icon: 'run',
    name: '鬼步護甲',
    tag: '開局壓制',
    color: '#00D4FF',
    desc: '移動速度 +20%，且每局開局直接自帶 60 點能量護盾！',
  },
];

export function getPerkDef(id) {
  return PERK_CATALOG.find((p) => p.id === id) || PERK_CATALOG[0];
}

/**
 * Rolls 3 distinct Comic Perk Cards for the BO3 round loser (prioritizing unowned perks).
 */
export function rollThreePerks(ownedIds = []) {
  const ownedSet = new Set(ownedIds || []);
  const fresh = PERK_CATALOG.filter((p) => !ownedSet.has(p.id));
  const pool = fresh.length >= 3 ? [...fresh] : [...PERK_CATALOG];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

/**
 * Aggregates stacked Perk Cards into concrete combat modifiers for a fighter.
 */
export function computePerkModifiers(perkIds = []) {
  const mods = {
    bonusHp: 0,
    kbResistBonus: 0,
    speedMul: 1,
    cdMul: 1,
    dashCdMul: 1,
    dashDistMul: 1,
    dmgMul: 1,
    sizeMul: 1,
    extraBounces: 0,
    projSpeedMul: 1,
    ultRegenMul: 1,
    ultStartBonus: 0,
    lifesteal: 0,
    goldenClutch: false,
    bombRevenge: false,
    startShield: 0,
  };

  for (const id of perkIds || []) {
    if (id === 'golden_clutch') mods.goldenClutch = true;
    else if (id === 'ricochet_plus') {
      mods.extraBounces += 2;
      mods.projSpeedMul *= 1.12;
    } else if (id === 'ult_overdrive') {
      mods.ultRegenMul *= 1.45;
      mods.ultStartBonus += 20;
    } else if (id === 'dash_turbo') {
      mods.dashDistMul *= 1.28;
      mods.dashCdMul *= 0.85;
    } else if (id === 'vamp_fang') {
      mods.lifesteal += 0.16;
    } else if (id === 'titan_armor') {
      mods.bonusHp += 85;
      mods.kbResistBonus += 0.45;
    } else if (id === 'rapid_reload') {
      mods.cdMul *= 0.82;
    } else if (id === 'bomb_revenge') {
      mods.bombRevenge = true;
    } else if (id === 'giant_bullets') {
      mods.sizeMul *= 1.24;
      mods.dmgMul *= 1.1;
    } else if (id === 'speed_demon') {
      mods.speedMul *= 1.2;
      mods.startShield += 60;
    }
  }
  return mods;
}
