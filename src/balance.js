// balance.js — Shared Client/Server 3-Skill 100-Point Nonlinear Balance Engine (5 Categories incl. Grenade AoE & Summon Minions + Custom Visual Models)

import { sanitizeChroma } from './chroma.js';

export const BUDGET_MAX = 100;
export const SKILL_SLOT_COUNT = 3;
export const SLOT_LABELS = ['LMB', 'RMB', 'SPACE'];

export function normalizeSkillName(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, '');
}

export function createSkillId(prefix = 'custom') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isSameSkill(a, b) {
  if (!a || !b) return false;
  if (a.skillId && b.skillId && a.skillId === b.skillId) return true;
  const na = normalizeSkillName(a.name);
  const nb = normalizeSkillName(b.name);
  return Boolean(na && nb && na === nb);
}

export function findDuplicateSkillSlots(skills) {
  if (!Array.isArray(skills)) return null;
  for (let i = 0; i < skills.length; i++) {
    for (let j = i + 1; j < skills.length; j++) {
      if (isSameSkill(skills[i], skills[j])) {
        return {
          slotA: i,
          slotB: j,
          name: skills[i]?.name || `技能 ${i + 1}`,
        };
      }
    }
  }
  return null;
}

// Uniform, fair standard fighter chassis (No class locking — every player builds freely!)
export const STANDARD_FIGHTER_STATS = {
  hitboxRadius: 22,
  maxHp: 340,
  moveSpeed: 218,
  knockbackResist: 18,
};

/**
 * Grenade Blast Falloff: inner 50% takes 100% damage; outer 50% linearly falls off to 55%.
 */
export function computeGrenadeFalloff(dist, blastRadius, baseDamage) {
  const r = Math.max(1, blastRadius);
  const ratio = clamp(dist / r, 0, 1);
  if (ratio <= 0.5) return baseDamage;
  const mul = 1 - ((ratio - 0.5) / 0.5) * 0.45;
  return Math.max(1, Math.round(baseDamage * mul));
}

export const NEON_COLORS = [
  '#1D5BFF',
  '#FF1E6E',
  '#B8FF00',
  '#FFE600',
  '#00D4FF',
  '#FF6B00',
];

// 7-Category Skill Classification System (No Class Locks)
export const SKILL_CATEGORIES = {
  projectile: {
    id: 'projectile',
    icon: 'projectile',
    categoryTag: '彈道',
    label: '彈道射擊',
    costMod: 1.0,
  },
  aoe: {
    id: 'aoe',
    icon: 'aoe',
    categoryTag: '爆破',
    label: '範圍爆破',
    costMod: 1.18,
  },
  dash: {
    id: 'dash',
    icon: 'dash',
    categoryTag: '位移',
    label: '位移機動',
    costMod: 1.0,
  },
  shield: {
    id: 'shield',
    icon: 'shield',
    categoryTag: '防禦',
    label: '防禦領域',
    costMod: 1.02,
  },
  summon: {
    id: 'summon',
    icon: 'summon',
    categoryTag: '召喚',
    label: '召喚機兵',
    costMod: 1.06,
  },
  melee: {
    id: 'melee',
    icon: 'melee',
    categoryTag: '揮砍',
    label: '武器揮砍',
    costMod: 1.02,
  },
  tether: {
    id: 'tether',
    icon: 'tether',
    categoryTag: '鎖鏈',
    label: '鎖鏈鉤爪',
    costMod: 1.08,
  },
};

// Special Skill Modifiers (each consumes 12-22 pts out of the 100-pt budget — incl. 5 Anime Signature Mechanics!)
export const SKILL_MODIFIERS = {
  projectile: [
    { id: 'none', label: '無改造', short: '無', cost: 0, desc: '標準彈道射擊' },
    { id: 'ricochet', label: '彈牆反彈', short: '反彈', cost: 14, desc: '命中牆壁或掩體反彈最多 2 次' },
    { id: 'homing', label: '微追蹤', short: '追蹤', cost: 18, desc: '子彈飛行時自動微幅轉向追蹤目標' },
    { id: 'pierce', label: '貫穿射擊', short: '貫穿', cost: 16, desc: '貫穿敵人與召喚物持續飛行' },
    { id: 'beam', label: '蓄力雷射', short: '雷射', cost: 22, desc: '轟出橫貫全場的粗黑描邊貫穿巨型雷射砲（龜派氣功風）' },
  ],
  aoe: [
    { id: 'none', label: '無改造', short: '無', cost: 0, desc: '標準高爆手榴彈' },
    { id: 'cluster', label: '子母分裂', short: '分裂', cost: 18, desc: '引爆時往外彈射 3 顆小型子炸彈' },
    { id: 'burnZone', label: '塗鴉燃燒區', short: '燃燒', cost: 16, desc: '落地留下 3.2 秒燃燒減速塗鴉區' },
    { id: 'vortex', label: '重力黑洞', short: '黑洞', cost: 20, desc: '落地展開 2.4 秒重力漩渦，持續把敵人吸向中心' },
  ],
  dash: [
    { id: 'none', label: '無改造', short: '無', cost: 0, desc: '標準位移衝刺' },
    { id: 'dropBomb', label: '起點留炸彈', short: '起爆符', cost: 16, desc: '衝刺起點留下 0.75 秒延時爆破雷（替身術風）' },
    { id: 'hitReset', label: '命中減CD', short: '減CD', cost: 18, desc: '斬擊命中敵人返還 40% 冷卻時間' },
    { id: 'iaido', label: '居合延遲斬', short: '居合', cost: 20, desc: '閃過留 3 道漫畫斬線，0.55 秒收刀喀嚓爆開額外三段傷害' },
  ],
  shield: [
    { id: 'none', label: '無改造', short: '無', cost: 0, desc: '標準能量護盾' },
    { id: 'parry', label: '格擋反彈', short: '反彈', cost: 18, desc: '開盾期間將敵方子彈以 1.35x 速反彈回去（無下限風）' },
    { id: 'speedBoost', label: '開盾加速', short: '加速', cost: 12, desc: '護盾存續期間移動速度 +35%' },
    { id: 'timeStop', label: '局部時停', short: '時停', cost: 22, desc: '展開 1.4 秒反色時間結界，凍結圈內敵人與子彈（The World風）' },
  ],
  summon: [
    { id: 'none', label: '無改造', short: '無', cost: 0, desc: '標準射擊機兵' },
    { id: 'kamikaze', label: '自爆衝鋒', short: '自爆', cost: 16, desc: '機兵高速衝向敵人並在接觸時自爆（影分身爆破風）' },
    { id: 'healer', label: '護盾支援', short: '支援', cost: 18, desc: '機兵週期為主人補充 +18 能量護盾' },
    { id: 'mirror', label: '同步替身', short: '替身', cost: 20, desc: '召喚隨你瞄準方向、出招時同步連射的漫畫網點替身' },
  ],
  melee: [
    { id: 'none', label: '無改造', short: '無', cost: 0, desc: '寬大扇形揮砍，揮刀可直接將迎面飛來的敵方子彈劈碎！' },
    { id: 'deflect', label: '斬彈反射', short: '斬彈', cost: 16, desc: '揮刀精準劈中敵方子彈時，直接以 1.4x 高速反彈回去！' },
    { id: 'swordWave', label: '劍氣外放', short: '劍氣', cost: 18, desc: '揮刀順勢甩出一道粗黑邊貫穿月牙劍氣波（55% 傷害）' },
    { id: 'whirlwind', label: '旋風迴轉', short: '旋風', cost: 20, desc: '化為 360° 全方位暴風迴轉斬，劈碎四面八方飛彈！' },
  ],
  tether: [
    { id: 'none', label: '無改造', short: '無', cost: 0, desc: '發射能量鎖鏈命中敵人後，將對方高速拉扯至自己面前！' },
    { id: 'wallZip', label: '反向勾牆', short: '勾牆', cost: 16, desc: '勾中掩體障礙物時將自己高速甩過去（立體機動玩法！）' },
    { id: 'swap', label: '位置互換', short: '換位', cost: 22, desc: '命中敵人瞬間拍手互換座標（不義遊戲！丟人進毒圈/手榴彈）' },
    { id: 'soulBind', label: '靈魂拴鏈', short: '拴鏈', cost: 18, desc: '命中後用鎖鏈拴住敵人 2.5 秒不讓逃離，強行拉斷爆 +38 傷！' },
  ],
};

export const MELEE_SHAPES = [
  { id: 'cone', icon: 'cone', label: '扇形', cost: 0, desc: '經典大範圍扇形橫掃，最易斬碎迎面彈幕' },
  { id: 'circle', icon: 'circleShape', label: '方向圓', cost: 4, desc: '在前方定點展開圓形斬擊圈，精準打點' },
  { id: 'rect', icon: 'rectShape', label: '長方形', cost: 5, desc: '細長突刺斬道（射程 1.45×），一路切開彈道' },
  { id: 'square', icon: 'squareShape', label: '正方形', cost: 6, desc: '前方厚實重劈方陣，熱區與牆角壓迫感最強' },
];

export function getMeleeShapeDef(shapeId) {
  return MELEE_SHAPES.find((m) => m.id === shapeId) || MELEE_SHAPES[0];
}

/**
 * Shared deterministic hit-test for all 4 Melee Shapes (+ 360° Whirlwind), used identically by Workshop, Arena & Server!
 */
export function isInsideMeleeShape(cx, cy, aimAngle, radius, arc, shape, isWhirlwind, tx, ty, tr = 0) {
  const dx = tx - cx;
  const dy = ty - cy;
  const dist = Math.hypot(dx, dy);
  if (isWhirlwind) return dist <= radius + tr;

  if (shape === 'circle') {
    const ox = cx + Math.cos(aimAngle) * (radius * 0.7);
    const oy = cy + Math.sin(aimAngle) * (radius * 0.7);
    return Math.hypot(tx - ox, ty - oy) <= radius * 0.68 + tr;
  }
  if (shape === 'rect' || shape === 'square') {
    const cos = Math.cos(-aimAngle);
    const sin = Math.sin(-aimAngle);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    const len = shape === 'rect' ? radius * 1.48 : radius * 1.08;
    const halfW = shape === 'rect' ? radius * 0.28 : radius * 0.54;
    const clampedX = clamp(lx, -10, len);
    const clampedY = clamp(ly, -halfW, halfW);
    return Math.hypot(lx - clampedX, ly - clampedY) <= tr;
  }
  // Default: 'cone'
  if (dist > radius + tr) return false;
  let da = Math.atan2(dy, dx) - aimAngle;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  return Math.abs(da) <= arc * 0.54;
}

export function getModifierDef(type, modId) {
  const list = SKILL_MODIFIERS[type] || SKILL_MODIFIERS.projectile;
  return list.find((m) => m.id === modId) || list[0];
}

// Visual Skill Models selectable in the Custom Skill Creator (plus optional custom polygon JSON)
export const SKILL_VISUAL_MODELS = {
  orb: { id: 'orb', label: '電漿球體', shapes: ['projectile', 'aoe', 'shield'] },
  shard: { id: 'shard', label: '穿甲稜錐', shapes: ['projectile', 'dash'] },
  grenade: { id: 'grenade', label: '戰術手榴彈', shapes: ['aoe', 'projectile'] },
  blade: { id: 'blade', label: '光束斬刃', shapes: ['dash', 'projectile'] },
  ring: { id: 'ring', label: '脈衝光環', shapes: ['shield', 'aoe'] },
  drone: { id: 'drone', label: '浮游砲機兵', shapes: ['summon'] },
  turret: { id: 'turret', label: '重裝三角機兵', shapes: ['summon'] },
  swarmer: { id: 'swarmer', label: '突擊蜂群機', shapes: ['summon'] },
  hook: { id: 'hook', label: '能量鉤爪', shapes: ['tether'] },
  custom: { id: 'custom', label: '自訂多邊形模型', shapes: ['projectile', 'aoe', 'dash', 'shield', 'summon', 'melee', 'tether'] },
};

export const DEFAULT_MODEL_BY_TYPE = {
  projectile: 'shard',
  aoe: 'grenade',
  dash: 'blade',
  shield: 'ring',
  summon: 'drone',
  melee: 'blade',
  tether: 'hook',
};

// Strictly Categorized Skill Appearances & Anime VFX for the Custom Skill Creator
// Selecting a skill category shows ONLY appearances belonging to that exact category!
export const SKILL_APPEARANCES_BY_TYPE = {
  projectile: [
    { id: 'fx:nail_gun', label: '爆裂釘槍', visualModel: 'shard', fxStyle: 'nail_gun', badge: '街頭', desc: '重型工業鋼釘＋赤熱爆裂釘尖與火花尾跡' },
    { id: 'fx:heavy_sniper', label: '重管狙擊砲', visualModel: 'shard', fxStyle: 'heavy_sniper', badge: '街頭', desc: '超音速雙重音爆環＋重口徑穿甲砲彈' },
    { id: 'fx:bone_buckshot', label: '碎骨散彈', visualModel: 'orb', fxStyle: 'bone_buckshot', badge: '街頭', desc: '高速自轉碎骨鐵渣散彈＋裂骨火星' },
    { id: 'shard', label: '穿甲稜錐', visualModel: 'shard', fxStyle: '', badge: '經典' },
    { id: 'orb', label: '電漿光球', visualModel: 'orb', fxStyle: '', badge: '經典' },
    { id: 'fx:hollow_purple', label: '虛式巨球茈', visualModel: 'orb', fxStyle: 'hollow_purple', badge: '動漫', desc: '藍紅雙環紫黑洞能量球' },
    { id: 'fx:kame_beam', label: '龜派巨型雷射', visualModel: 'shard', fxStyle: 'kame_beam', autoModifier: 'beam', badge: '動漫', desc: '青白巨型脈衝氣功波（自動搭雷射詞綴）' },
    { id: 'fx:shuriken', label: '風魔手裡劍', visualModel: 'shard', fxStyle: 'shuriken', badge: '動漫', desc: '高速自轉四芒金屬手裡劍' },
    { id: 'fx:ora_fists', label: '歐拉連打飛拳', visualModel: 'orb', fxStyle: 'ora_fists', badge: '動漫', desc: '立體紫金漫畫飛拳彈幕' },
    { id: 'custom', label: '自訂多邊形', visualModel: 'custom', fxStyle: '', badge: 'JSON' },
  ],
  aoe: [
    { id: 'fx:spray_can', label: '跳跳塗鴉彈', visualModel: 'grenade', fxStyle: 'spray_can', badge: '街頭', desc: '翻滾噴漆罐＋彩色塗鴉噴霧尾跡' },
    { id: 'fx:wrecking_ball', label: '震地大鐵球', visualModel: 'grenade', fxStyle: 'wrecking_ball', badge: '街頭', desc: '帶斷鏈與尖刺的拆遷大鐵球重砸震地' },
    { id: 'grenade', label: '戰術手榴彈', visualModel: 'grenade', fxStyle: '', badge: '經典' },
    { id: 'fx:spirit_bomb', label: '超元氣爆彈', visualModel: 'orb', fxStyle: 'spirit_bomb', badge: '動漫', desc: '吸收周圍元氣粒子的青白巨球' },
    { id: 'fx:table_flip', label: '認真掀桌岩塊', visualModel: 'grenade', fxStyle: 'table_flip', badge: '動漫', desc: '翻滾裂紋巨岩＋砸地龜裂大坑' },
    { id: 'fx:shrine_domain', label: '伏魔斬擊領域', visualModel: 'ring', fxStyle: 'shrine_domain', autoModifier: 'burnZone', badge: '動漫', desc: '暗紅咒文結界＋解/捌紅黑斬線（自動搭燃燒區）' },
    { id: 'fx:gravity_vortex', label: '重力黑洞漩渦', visualModel: 'orb', fxStyle: 'gravity_vortex', autoModifier: 'vortex', badge: '動漫', desc: '紫黑奇點持續把敵人吸向中心（自動搭黑洞）' },
    { id: 'custom', label: '自訂多邊形', visualModel: 'custom', fxStyle: '', badge: 'JSON' },
  ],
  dash: [
    { id: 'fx:skate_slide', label: '殘影滑步', visualModel: 'blade', fxStyle: 'skate_slide', badge: '街頭', desc: '細銳雙軌滑步氣流＋俐落街頭風切殘影' },
    { id: 'fx:razor_dash', label: '貼臉剃刀斬', visualModel: 'blade', fxStyle: 'razor_dash', forceDamage: true, badge: '街頭', desc: '極薄銀紅雙刃剃刀弦月斬＋十字閃光' },
    { id: 'fx:street_drift', label: '四連街頭漂移', visualModel: 'blade', fxStyle: 'street_drift', badge: '街頭', desc: '雙胎漂移白煙＋金黃折線衝刺箭頭' },
    { id: 'blade', label: '光束斬刃', visualModel: 'blade', fxStyle: '', badge: '經典' },
    { id: 'fx:serious_punch', label: '認真一擊紅鐵拳', visualModel: 'blade', fxStyle: 'serious_punch', forceDamage: true, badge: '動漫', desc: '超巨大紅手套漫畫鐵拳＋音爆衝擊錐' },
    { id: 'fx:thunder_iaido', label: '霹靂居合閃電', visualModel: 'blade', fxStyle: 'thunder_iaido', autoModifier: 'iaido', forceDamage: true, badge: '動漫', desc: '金電折線軌跡＋收刀一閃三連斬（自動搭居合）' },
    { id: 'fx:instant_tp', label: '瞬間移動星閃', visualModel: 'blade', fxStyle: 'instant_tp', badge: '動漫', desc: '空間波紋＋落點八芒星閃光' },
    { id: 'fx:log_bomb', label: '替身原木起爆符', visualModel: 'blade', fxStyle: 'log_bomb', autoModifier: 'dropBomb', badge: '動漫', desc: '白煙留貼著「爆」字符的原木（自動搭起爆符）' },
    { id: 'custom', label: '自訂多邊形', visualModel: 'custom', fxStyle: '', badge: 'JSON' },
  ],
  shield: [
    { id: 'fx:boombox_barrier', label: '反彈電音罩', visualModel: 'ring', fxStyle: 'boombox_barrier', badge: '街頭', desc: '隨節奏跳動的環形音浪等化器力場' },
    { id: 'fx:riot_wall', label: '硬派防爆牆', visualModel: 'ring', fxStyle: 'riot_wall', badge: '街頭', desc: '戰術防爆裝甲盾＋觀察窗與警示斜紋' },
    { id: 'ring', label: '脈衝光環', visualModel: 'ring', fxStyle: '', badge: '經典' },
    { id: 'fx:infinity_barrier', label: '無下限六角力場', visualModel: 'ring', fxStyle: 'infinity_barrier', badge: '動漫', desc: '旋轉青藍六角蜂巢幾何力場' },
    { id: 'fx:the_world', label: '世界黃金時鐘', visualModel: 'ring', fxStyle: 'the_world', autoModifier: 'timeStop', badge: '動漫', desc: '黃金齒輪鐘面局部時間停止（自動搭時停）' },
    { id: 'fx:thunder_aura', label: '雷之呼吸電弧', visualModel: 'ring', fxStyle: 'thunder_aura', badge: '動漫', desc: '周身跳動的金色鋸齒雷電纏繞' },
    { id: 'fx:hero_cape', label: '英雄白披風霸氣', visualModel: 'ring', fxStyle: 'hero_cape', badge: '動漫', desc: '身後迎風飄動的純白漫畫披風＋金環' },
    { id: 'custom', label: '自訂多邊形', visualModel: 'custom', fxStyle: '', badge: 'JSON' },
  ],
  summon: [
    { id: 'fx:clockwork_bot', label: '暴走發條機', visualModel: 'drone', fxStyle: 'clockwork_bot', badge: '街頭', desc: '發條越轉越快（最高 2.15×）＋撞牆反彈衝撞 BONK!＋到期自爆噴射 4 顆彈牆飛輪' },
    { id: 'fx:tail_cannon', label: '迷你跟屁砲', visualModel: 'turret', fxStyle: 'tail_cannon', badge: '街頭', desc: '粗砲管＋噴火推進器的兇悍浮空小重砲' },
    { id: 'fx:mad_dogs', label: '街頭瘋狗隊', visualModel: 'swarmer', fxStyle: 'mad_dogs', badge: '街頭', desc: '三路包抄＋壓低蓄力飛撲啃咬 CHOMP!＋減速並觸發狼群狂暴圍咬' },
    { id: 'drone', label: '浮游砲機兵', visualModel: 'drone', fxStyle: '', badge: '經典' },
    { id: 'turret', label: '重裝三角機兵', visualModel: 'turret', fxStyle: '', badge: '經典' },
    { id: 'swarmer', label: '突擊蜂群機', visualModel: 'swarmer', fxStyle: '', badge: '經典' },
    { id: 'fx:stand_spirit', label: '白金肌肉替身', visualModel: 'turret', fxStyle: 'stand_spirit', autoModifier: 'mirror', badge: '動漫', desc: '身旁浮空紫金肌肉替身＋連揮飛拳（自動搭替身）' },
    { id: 'fx:shadow_clone', label: '1:1 亂動影分身', visualModel: 'swarmer', fxStyle: 'shadow_clone', badge: '動漫', desc: '白煙召喚多個與你 1:1 一模一樣的影分身滿場蛇皮亂動混淆對手' },
    { id: 'custom', label: '自訂多邊形', visualModel: 'custom', fxStyle: '', badge: 'JSON' },
  ],
  melee: [
    { id: 'fx:street_pipe', label: '街頭鐵管斬', visualModel: 'blade', fxStyle: 'street_pipe', badge: '街頭', desc: '彎頭鍍鋅鐵管二段重敲＋破盾 1.8×＋BONK! 短暈眩' },
    { id: 'blade', label: '光束大刀', visualModel: 'blade', fxStyle: '', badge: '經典' },
    { id: 'fx:zangetsu', label: '月牙斬月刀', visualModel: 'blade', fxStyle: 'zangetsu', autoModifier: 'swordWave', badge: '動漫', desc: '黑紅锯齒月牙重斬＋噴射暗紅劍氣波（自動搭劍氣）' },
    { id: 'fx:santoryu', label: '三刀流鬼斬', visualModel: 'blade', fxStyle: 'santoryu', autoModifier: 'deflect', badge: '動漫', desc: '翠綠三層交錯霸氣刀弧＋精準彈反飛彈（自動搭斬彈）' },
    { id: 'fx:chainsaw', label: '雙手電鋸狂舞', visualModel: 'blade', fxStyle: 'chainsaw', autoModifier: 'whirlwind', badge: '動漫', desc: '橘紅電鋸齒輪 360° 迴轉狂鋸＋金屬火花（自動搭旋風）' },
    { id: 'fx:water_breath', label: '水之呼吸刀弧', visualModel: 'blade', fxStyle: 'water_breath', badge: '動漫', desc: '浮世繪青藍浪濤水龍刀弧＋白色浪花飛濺' },
    { id: 'custom', label: '自訂多邊形', visualModel: 'custom', fxStyle: '', badge: 'JSON' },
  ],
  tether: [
    { id: 'hook', label: '能量鉤爪', visualModel: 'hook', fxStyle: '', badge: '經典' },
    { id: 'fx:kurapika_chain', label: '審判律法鎖鏈', visualModel: 'hook', fxStyle: 'kurapika_chain', autoModifier: 'soulBind', badge: '動漫', desc: '白銀菱尖審判鎖鏈拴住敵人 2.5 秒（自動搭拴鏈）' },
    { id: 'fx:odm_grapple', label: '立體機動鋼索', visualModel: 'hook', fxStyle: 'odm_grapple', autoModifier: 'wallZip', badge: '動漫', desc: '雙鋼索鐵錨勾牆高速飛躍＋白色蒸氣噴射（自動搭勾牆）' },
    { id: 'fx:boogie_woogie', label: '不義遊戲換位', visualModel: 'hook', fxStyle: 'boogie_woogie', autoModifier: 'swap', badge: '動漫', desc: '紫青拍手空間衝擊波瞬間互換座標（自動搭換位）' },
    { id: 'fx:shadow_bind', label: '影子模仿束縛', visualModel: 'hook', fxStyle: 'shadow_bind', badge: '動漫', desc: '貼地蔓延的純黑鋸齒影刺拉回敵人' },
    { id: 'custom', label: '自訂多邊形', visualModel: 'custom', fxStyle: '', badge: 'JSON' },
  ],
};

export function getAppearancesForType(type) {
  return SKILL_APPEARANCES_BY_TYPE[type] || SKILL_APPEARANCES_BY_TYPE.projectile;
}

export function findAppearanceForSkill(skill) {
  const list = getAppearancesForType(skill?.type || 'projectile');
  if (skill?.fxStyle) {
    const byFx = list.find((a) => a.fxStyle === skill.fxStyle);
    if (byFx) return byFx;
  }
  const byModel = list.find((a) => !a.fxStyle && a.visualModel === skill?.visualModel);
  return byModel || list[0];
}

export const SKILL_LIMITS = {
  damage: { min: 10, max: 90, step: 1 },
  size: { min: 10, max: 100, step: 1 },
  speedRange: { min: 15, max: 100, step: 1 },
  cooldown: { min: 0.5, max: 6.0, step: 0.05 },
  count: { min: 1, max: 7, step: 1 },
  dashSegments: { min: 1, max: 4, step: 1 },
  summonCount: { min: 1, max: 4, step: 1 },
};

// ===== ULTIMATE SYSTEM (Q KEY — INDEPENDENT 100-POINT NONLINEAR BUDGET!) =====
export const ULT_LIMITS = {
  power: { min: 20, max: 100, step: 2 },
  scale: { min: 20, max: 100, step: 2 },
  duration: { min: 20, max: 100, step: 2 },
  chargeSpeed: { min: 20, max: 100, step: 2 },
};

export const ULTIMATE_CATALOG = {
  kame_beam: {
    id: 'kame_beam',
    icon: 'bolt',
    short: '龜派砲',
    name: '終極龜派氣功',
    color: '#00D4FF',
    desc: '橫貫全場的超巨青白氣功波，持續掃射多段重擊並引爆油桶',
    labels: { power: '光束威力', scale: '光束寬度', duration: '掃射時間', chargeSpeed: '充能效率' },
    defaults: { power: 76, scale: 72, duration: 68, chargeSpeed: 64 },
  },
  shrine_domain: {
    id: 'shrine_domain',
    icon: 'ult',
    short: '伏魔殿',
    name: '領域展開・伏魔殿',
    color: '#FF1E6E',
    desc: '張開巨型暗黑漫畫領域，持續「解／捌」連斬並加速我方技能 CD',
    labels: { power: '斬擊威力', scale: '領域半徑', duration: '展開秒數', chargeSpeed: '充能效率' },
    defaults: { power: 70, scale: 76, duration: 72, chargeSpeed: 62 },
  },
  the_world: {
    id: 'the_world',
    icon: 'clock',
    short: '時停',
    name: 'THE WORLD・時停',
    color: '#FFE600',
    desc: '超大範圍凍結敵人與空中子彈，結束瞬間引爆「時間開始流動!!」震波',
    labels: { power: '終結爆傷', scale: '結界半徑', duration: '時停秒數', chargeSpeed: '充能效率' },
    defaults: { power: 68, scale: 74, duration: 74, chargeSpeed: 64 },
  },
  serious_punch: {
    id: 'serious_punch',
    icon: 'fire',
    short: '認真拳',
    name: '必殺・認真一拳',
    color: '#FF3B30',
    desc: '轟出 3.5 倍超巨紅手套鐵拳與裂空音爆扇形，超高單擊與超遠擊飛',
    labels: { power: '鐵拳威力', scale: '音爆寬度', duration: '衝擊射程', chargeSpeed: '充能效率' },
    defaults: { power: 84, scale: 72, duration: 64, chargeSpeed: 60 },
  },
  meteor_drop: {
    id: 'meteor_drop',
    icon: 'aoe',
    short: '隕石',
    name: '天礙震星・隕石',
    color: '#FF6B00',
    desc: '在準星落下巨型燃燒隕石砸穿戰場，留下持續燃燒的龜裂大坑',
    labels: { power: '撞擊威力', scale: '爆圈半徑', duration: '焦土秒數', chargeSpeed: '充能效率' },
    defaults: { power: 78, scale: 76, duration: 64, chargeSpeed: 62 },
  },
  super_awaken: {
    id: 'super_awaken',
    icon: 'star',
    short: '覺醒',
    name: '超級覺醒・爆氣',
    color: '#B8FF00',
    desc: '震退敵人＋回血，進入金焰覺醒：移速+32%、冷卻減半、傷害暴增',
    labels: { power: '增傷/回血', scale: '爆氣震波', duration: '覺醒秒數', chargeSpeed: '充能效率' },
    defaults: { power: 72, scale: 64, duration: 78, chargeSpeed: 66 },
  },
};

export const DEFAULT_ULTIMATE = {
  type: 'kame_beam',
  ...ULTIMATE_CATALOG.kame_beam.defaults,
};

export function sanitizeUltimate(raw) {
  const type = ULTIMATE_CATALOG[raw?.type] ? raw.type : 'kame_beam';
  const def = ULTIMATE_CATALOG[type];
  const power = roundToStep(clamp(Number(raw?.power ?? def.defaults.power), ULT_LIMITS.power.min, ULT_LIMITS.power.max), ULT_LIMITS.power.step);
  const scale = roundToStep(clamp(Number(raw?.scale ?? def.defaults.scale), ULT_LIMITS.scale.min, ULT_LIMITS.scale.max), ULT_LIMITS.scale.step);
  const duration = roundToStep(clamp(Number(raw?.duration ?? def.defaults.duration), ULT_LIMITS.duration.min, ULT_LIMITS.duration.max), ULT_LIMITS.duration.step);
  const chargeSpeed = roundToStep(clamp(Number(raw?.chargeSpeed ?? def.defaults.chargeSpeed), ULT_LIMITS.chargeSpeed.min, ULT_LIMITS.chargeSpeed.max), ULT_LIMITS.chargeSpeed.step);
  return { type, power, scale, duration, chargeSpeed };
}

export function evaluateUltimate(rawUlt) {
  const u = sanitizeUltimate(rawUlt);
  const def = ULTIMATE_CATALOG[u.type];
  const tPow = (u.power - ULT_LIMITS.power.min) / (ULT_LIMITS.power.max - ULT_LIMITS.power.min);
  const tScale = (u.scale - ULT_LIMITS.scale.min) / (ULT_LIMITS.scale.max - ULT_LIMITS.scale.min);
  const tDur = (u.duration - ULT_LIMITS.duration.min) / (ULT_LIMITS.duration.max - ULT_LIMITS.duration.min);
  const tChg = (u.chargeSpeed - ULT_LIMITS.chargeSpeed.min) / (ULT_LIMITS.chargeSpeed.max - ULT_LIMITS.chargeSpeed.min);

  const powerCost = 6 + 38 * Math.pow(tPow, 1.78);
  const scaleCost = 5 + 32 * Math.pow(tScale, 1.75);
  const durationCost = 5 + 32 * Math.pow(tDur, 1.75);
  const chargeCost = 5 + 34 * Math.pow(tChg, 1.82);
  const tSum = tPow + tScale + tDur + tChg;
  const synergyCost = tSum > 2.25 ? 14 * Math.pow((tSum - 2.25) / 1.1, 1.7) : 0;

  const totalCost = Math.round(powerCost + scaleCost + durationCost + chargeCost + synergyCost);
  const energyPerSec = Math.round((2.2 + tChg * 3.0) * 10) / 10; // 2.2% ~ 5.2% / sec
  const energyOnKill = Math.round(28 + tChg * 30); // +28% ~ +58% per kill
  const windupSec = Math.round((0.36 + tPow * 0.22 + tScale * 0.14) * 100) / 100;

  return {
    ultimate: u,
    def,
    totalCost,
    remaining: BUDGET_MAX - totalCost,
    valid: totalCost <= BUDGET_MAX,
    windupSec,
    breakdown: {
      power: Math.round(powerCost),
      scale: Math.round(scaleCost),
      duration: Math.round(durationCost),
      chargeSpeed: Math.round(chargeCost),
      synergy: Math.round(synergyCost),
    },
    physics: {
      energyPerSec,
      energyOnKill,
      fullChargeSec: Math.round(100 / energyPerSec),
      // kame_beam
      beamWidth: Math.round(54 + tScale * 56),
      beamDuration: Math.round((0.85 + tDur * 1.0) * 100) / 100,
      beamTickDamage: Math.round(14 + tPow * 22),
      // shrine_domain
      domainRadius: Math.round(205 + tScale * 145),
      domainDuration: Math.round((2.8 + tDur * 2.8) * 10) / 10,
      domainSlashDamage: Math.round(12 + tPow * 18),
      // the_world
      stopRadius: Math.round(265 + tScale * 215),
      stopDuration: Math.round((1.6 + tDur * 1.8) * 10) / 10,
      stopFinishDamage: Math.round(32 + tPow * 52),
      // serious_punch (MEGA CONE SHOCKWAVE: half-arena expanding cone + devastating red-fist core!)
      punchDamage: Math.round(86 + tPow * 92),
      punchWidth: Math.round(108 + tScale * 86),
      punchLength: Math.round(640 + tDur * 300),
      punchConeHalfAngle: Math.round((0.36 + tScale * 0.16) * 100) / 100,
      punchCoreRange: 235,
      punchKnockback: Math.round(380 + tPow * 280),
      // meteor_drop
      meteorDamage: Math.round(72 + tPow * 84),
      meteorRadius: Math.round(115 + tScale * 105),
      meteorDelay: Math.round((0.68 + tScale * 0.32) * 100) / 100,
      craterDuration: Math.round((2.2 + tDur * 3.0) * 10) / 10,
      // super_awaken
      awakenDuration: Math.round((3.8 + tDur * 3.8) * 10) / 10,
      awakenHeal: Math.round(30 + tPow * 50),
      awakenDmgMul: Math.round((1.12 + tPow * 0.28) * 100) / 100,
      awakenPulseRadius: Math.round(110 + tScale * 95),
      awakenCdMul: 0.52,
      awakenSpeedMul: 1.32,
    },
  };
}

export function clampUltParamToBudget(ult, param, desiredValue) {
  const limit = ULT_LIMITS[param];
  if (!limit) return desiredValue;
  const candidate = { ...ult, [param]: roundToStep(clamp(desiredValue, limit.min, limit.max), limit.step) };
  if (evaluateUltimate(candidate).valid) return candidate[param];

  const current = ult[param];
  const step = limit.step;
  const dir = candidate[param] > current ? 1 : -1;
  let best = current;
  const stepsCount = Math.ceil(Math.abs(candidate[param] - current) / step);
  for (let i = 1; i <= stepsCount; i++) {
    const testVal = roundToStep(clamp(current + dir * i * step, limit.min, limit.max), step);
    if (evaluateUltimate({ ...ult, [param]: testVal }).valid) best = testVal;
    else break;
  }
  return best;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function roundToStep(val, step) {
  const inv = 1 / step;
  return Math.round(val * inv) / inv;
}

/**
 * Sanitizes an optional custom polygon model: array of [x, y] normalized points in [-1, 1] (3..12 vertices).
 */
export function sanitizeCustomPolygon(rawPoly) {
  if (!Array.isArray(rawPoly) || rawPoly.length < 3) return null;
  const pts = [];
  for (let i = 0; i < Math.min(12, rawPoly.length); i++) {
    const p = rawPoly[i];
    if (Array.isArray(p) && p.length >= 2 && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1]))) {
      pts.push([
        roundToStep(clamp(Number(p[0]), -1.4, 1.4), 0.05),
        roundToStep(clamp(Number(p[1]), -1.4, 1.4), 0.05),
      ]);
    }
  }
  return pts.length >= 3 ? pts : null;
}

export function sanitizeSkill(raw, fallbackName = '自訂技能') {
  const type = SKILL_CATEGORIES[raw?.type] ? raw.type : 'projectile';
  const damage = roundToStep(clamp(Number(raw?.damage) || 24, SKILL_LIMITS.damage.min, SKILL_LIMITS.damage.max), SKILL_LIMITS.damage.step);
  const size = roundToStep(clamp(Number(raw?.size) || 28, SKILL_LIMITS.size.min, SKILL_LIMITS.size.max), SKILL_LIMITS.size.step);
  const speedRange = roundToStep(clamp(Number(raw?.speedRange) || 60, SKILL_LIMITS.speedRange.min, SKILL_LIMITS.speedRange.max), SKILL_LIMITS.speedRange.step);
  const cooldown = roundToStep(clamp(Number(raw?.cooldown) || 1.4, SKILL_LIMITS.cooldown.min, SKILL_LIMITS.cooldown.max), SKILL_LIMITS.cooldown.step);
  const count = Math.round(clamp(Number(raw?.count) || 1, SKILL_LIMITS.count.min, SKILL_LIMITS.count.max));
  const dashSegments = Math.round(clamp(Number(raw?.dashSegments) || 1, SKILL_LIMITS.dashSegments.min, SKILL_LIMITS.dashSegments.max));
  const summonCount = Math.round(clamp(Number(raw?.summonCount) || 1, SKILL_LIMITS.summonCount.min, SKILL_LIMITS.summonCount.max));
  const hasDamage = raw?.hasDamage === undefined ? true : Boolean(raw.hasDamage);
  const color = typeof raw?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#1D5BFF';
  const chroma = sanitizeChroma(raw?.chroma, color);
  const name = (typeof raw?.name === 'string' && raw.name.trim().slice(0, 14)) || fallbackName;
  const visualModel = SKILL_VISUAL_MODELS[raw?.visualModel] ? raw.visualModel : DEFAULT_MODEL_BY_TYPE[type];
  const customPolygon = visualModel === 'custom' ? sanitizeCustomPolygon(raw?.customPolygon) : null;
  const rawId = typeof raw?.skillId === 'string' ? raw.skillId.trim().slice(0, 48) : '';
  const skillId = rawId || `sk_${type}_${normalizeSkillName(name) || 'custom'}`;
  const source = raw?.source === 'builtin' || raw?.source === 'anime' ? raw.source : 'custom';
  const animeTag = typeof raw?.animeTag === 'string' ? raw.animeTag.trim().slice(0, 14) : '';
  const fxStyle = typeof raw?.fxStyle === 'string' ? raw.fxStyle.trim().slice(0, 28) : '';
  const modDef = getModifierDef(type, raw?.modifier);
  const meleeShape = type === 'melee' ? getMeleeShapeDef(raw?.meleeShape).id : 'cone';

  return {
    skillId,
    source,
    animeTag,
    fxStyle,
    name,
    type,
    modifier: modDef.id,
    meleeShape,
    damage,
    size,
    speedRange,
    cooldown,
    count,
    dashSegments,
    summonCount,
    hasDamage,
    color,
    chroma,
    visualModel,
    customPolygon,
  };
}

/**
 * 100-Point Nonlinear Budget Formula across all 5 Skill Categories:
 * 1. projectile (彈道射擊)
 * 2. aoe (投擲手榴彈 — visible parabolic grenade flight + landing telegraph + blast)
 * 3. dash (位移機動 — 1-4段、長短、有無傷害切換)
 * 4. shield (脈衝護盾 — 護盾吸收、持續時間、有無震波傷害)
 * 5. summon (召喚機兵 — 1-4隻小怪協助輸出、小怪血量/傷害/持續時間/冷卻平衡)
 */
export function evaluateSkill(rawSkill) {
  const s = sanitizeSkill(rawSkill);
  const tDmg = (s.damage - SKILL_LIMITS.damage.min) / (SKILL_LIMITS.damage.max - SKILL_LIMITS.damage.min);
  const tSize = (s.size - SKILL_LIMITS.size.min) / (SKILL_LIMITS.size.max - SKILL_LIMITS.size.min);
  const tSpd = (s.speedRange - SKILL_LIMITS.speedRange.min) / (SKILL_LIMITS.speedRange.max - SKILL_LIMITS.speedRange.min);
  const tCnt = (s.count - SKILL_LIMITS.count.min) / (SKILL_LIMITS.count.max - SKILL_LIMITS.count.min);
  const tSeg = (s.dashSegments - SKILL_LIMITS.dashSegments.min) / (SKILL_LIMITS.dashSegments.max - SKILL_LIMITS.dashSegments.min);
  const tSum = (s.summonCount - SKILL_LIMITS.summonCount.min) / (SKILL_LIMITS.summonCount.max - SKILL_LIMITS.summonCount.min);

  let damageCost = 0;
  let sizeCost = 0;
  let speedRangeCost = 0;
  let cooldownCost = 0;
  let countCost = 0;
  let synergyCost = 0;
  let windupSec = 0;
  let theoreticalDps = 0;

  // Derived physical outputs (tuned for deliberate, readable tactical combat pacing!)
  const projRadius = Math.round(6 + s.size * 0.22);
  const projSpeed = Math.round(270 + s.speedRange * 5.6);
  const projRange = Math.round(250 + s.speedRange * 5.4);

  const aoeRadius = Math.round(24 + s.size * 0.78);
  const aoeRange = Math.round(145 + s.speedRange * 3.8);
  let grenadeFlightSec = 0.55;

  const dashDist = Math.round(75 + s.speedRange * 2.6);
  const dashWidth = s.hasDamage ? Math.round(20 + s.size * 0.58) : 0;

  const shieldAmount = Math.round(36 + s.size * 1.15);
  const shieldDuration = Math.round((1.1 + s.speedRange * 0.024) * 100) / 100;
  const shieldPulseRadius = Math.round(58 + s.size * 0.95);

  // Melee Weapon Slash physical stats
  const meleeRadius = Math.round(70 + s.size * 0.86); // 79 ~ 156 px reach
  const meleeArc = Math.round((1.65 + (s.size / 100) * 1.15) * 100) / 100; // 95° ~ 160° cone
  const meleeWaveRange = Math.round(170 + s.speedRange * 3.5);
  const meleeWaveSpeed = Math.round(420 + s.speedRange * 3.6);

  // Tether / Grapple Chain physical stats (capped damage so CC stays fair!)
  const tetherDamage = Math.round(10 + s.damage * 0.56); // 16 ~ 60 dmg
  const tetherRange = Math.round(230 + s.speedRange * 4.1); // 292 ~ 640 px
  const tetherSpeed = Math.round(640 + s.speedRange * 4.4); // 706 ~ 1080 px/s
  const tetherHookRadius = Math.round(10 + s.size * 0.14); // 11 ~ 24 px hitbox
  const tetherPullRatio = Math.round((0.52 + s.size * 0.0038) * 100) / 100; // pulls 56%~90% toward caster
  const tetherBindDuration = Math.round((1.8 + s.size * 0.012) * 10) / 10; // 1.9s ~ 3.0s for soulBind

  // Summon Minion physical stats (carefully balanced!)
  const minionDamage = Math.round(5 + s.damage * 0.28); // 8 ~ 30 dmg per minion bolt
  const minionHp = Math.round(34 + s.size * 1.08); // 45 ~ 142 HP (killable by opponent!)
  const minionRadius = Math.round(10 + s.size * 0.075); // 11 ~ 18 px
  const minionDuration = Math.round((4.5 + s.speedRange * 0.075) * 10) / 10; // 5.6s ~ 12.0s
  const minionSpeed = Math.round(125 + s.speedRange * 1.3); // 145 ~ 255 px/s
  const minionFireInterval = 0.95; // fires every 0.95s
  const minionRange = 240;
  const maxActiveMinions = Math.min(4, s.summonCount + 1); // hard cap prevents map flooding

  let knockback = Math.round(70 + s.damage * 3.1 + s.size * 1.35);

  if (s.type === 'dash') {
    speedRangeCost = 6 + 32 * Math.pow(tSpd, 1.75);
    cooldownCost = 5 + 38 * Math.pow(SKILL_LIMITS.cooldown.min / s.cooldown, 1.32);
    countCost = 56 * Math.pow(tSeg, 1.55);

    if (s.hasDamage) {
      damageCost = 10 + 42 * Math.pow(tDmg, 1.82);
      sizeCost = 4 + 26 * Math.pow(tSize, 1.85);
      const totalDashBurst = s.damage * (1 + 0.78 * (s.dashSegments - 1));
      const rawDps = totalDashBurst / s.cooldown;
      const dpsExcess = Math.max(0, (rawDps - 30) / 50);
      synergyCost =
        16 * Math.pow(dpsExcess, 1.75) +
        14 * Math.pow(tDmg * tSeg, 1.25) +
        10 * Math.pow(tSpd * tSeg, 1.35) +
        8 * Math.pow(tDmg * tSize, 1.35);

      const dmgOver = Math.max(0, (s.damage - 34) / 56);
      const sizeOver = Math.max(0, (s.size - 48) / 52);
      const burstOver = Math.max(0, (totalDashBurst - 56) / 90);
      windupSec = 0.38 * Math.pow(dmgOver, 1.25) + 0.4 * Math.pow(sizeOver, 1.3) + 0.2 * burstOver;
      if (windupSec < 0.11) windupSec = 0;
      windupSec = Math.round(clamp(windupSec, 0, 1.05) * 100) / 100;

      theoreticalDps = Math.round(((s.damage * s.dashSegments) / (s.cooldown + windupSec * s.dashSegments)) * 10) / 10;
    } else {
      damageCost = 0;
      sizeCost = 0;
      synergyCost = 14 * Math.pow(tSpd * tSeg, 1.45) + 10 * Math.pow((SKILL_LIMITS.cooldown.min / s.cooldown) * tSeg, 1.2);
      windupSec = 0;
      theoreticalDps = 0;
      knockback = 0;
    }
  } else if (s.type === 'shield') {
    sizeCost = 10 + 38 * Math.pow(tSize, 1.75);
    speedRangeCost = 6 + 26 * Math.pow(tSpd, 1.65);
    cooldownCost = 6 + 40 * Math.pow(SKILL_LIMITS.cooldown.min / s.cooldown, 1.3);
    countCost = 0;

    if (s.hasDamage) {
      damageCost = 9 + 34 * Math.pow(tDmg, 1.8);
      synergyCost = 12 * Math.pow(tSize * tDmg, 1.3) + 10 * Math.pow(shieldDuration / s.cooldown, 1.6);
      const dmgOver = Math.max(0, (s.damage - 38) / 52);
      const sizeOver = Math.max(0, (s.size - 55) / 45);
      windupSec = 0.34 * Math.pow(dmgOver, 1.2) + 0.36 * Math.pow(sizeOver, 1.3);
      if (windupSec < 0.11) windupSec = 0;
      windupSec = Math.round(clamp(windupSec, 0, 0.9) * 100) / 100;
      theoreticalDps = Math.round((s.damage / (s.cooldown + windupSec)) * 10) / 10;
    } else {
      damageCost = 0;
      synergyCost = 12 * Math.pow(shieldDuration / s.cooldown, 1.65);
      windupSec = 0;
      theoreticalDps = 0;
      knockback = Math.round(120 + s.size * 1.9);
    }
  } else if (s.type === 'summon') {
    // Balanced Summon Budget: forces real choice between 1 tanky turret vs 3-4 fragile swarmers
    damageCost = 8 + 38 * Math.pow(tDmg, 1.78);
    sizeCost = 6 + 32 * Math.pow(tSize, 1.72); // Minion HP
    speedRangeCost = 5 + 24 * Math.pow(tSpd, 1.65); // Minion duration + chase speed
    cooldownCost = 7 + 44 * Math.pow(SKILL_LIMITS.cooldown.min / s.cooldown, 1.18);
    countCost = 46 * Math.pow(tSum, 1.5); // 1隻:0, 2隻:9, 3隻:25, 4隻:46

    // Effective sustained minion DPS & uptime pressure
    const singleMinionDps = minionDamage / minionFireInterval;
    const avgActive = Math.min(maxActiveMinions, (s.summonCount * minionDuration) / Math.max(1.2, s.cooldown));
    const sustainedDps = singleMinionDps * avgActive;
    const dpsExcess = Math.max(0, (sustainedDps - 22) / 34);
    const ehpFactor = (minionHp * s.summonCount) / Math.max(2.0, s.cooldown);
    const ehpExcess = Math.max(0, (ehpFactor - 55) / 70);

    synergyCost =
      18 * Math.pow(dpsExcess, 1.7) +
      14 * Math.pow(ehpExcess, 1.6) +
      10 * Math.pow(tDmg * tSum, 1.3) +
      8 * Math.pow(tSize * tSum, 1.3);

    // Slight deploy cast ring when summoning heavy tanky/multi units
    windupSec = s.summonCount >= 3 || minionHp >= 110 ? 0.28 : 0.16;
    theoreticalDps = Math.round(sustainedDps * 10) / 10;
    knockback = Math.round(35 + minionDamage * 1.6);
  } else if (s.type === 'melee') {
    // Weapon Slash & Bullet-Deflect Budget: balances burst arc, reach, combo segments & CD
    damageCost = 7 + 40 * Math.pow(tDmg, 1.8);
    sizeCost = 5 + 30 * Math.pow(tSize, 1.82);
    speedRangeCost = 3 + 18 * Math.pow(tSpd, 1.65);
    cooldownCost = 5 + 36 * Math.pow(SKILL_LIMITS.cooldown.min / s.cooldown, 1.3);
    countCost = 42 * Math.pow(tSeg, 1.52); // 1~4 combo slashes

    const totalSlashBurst = s.damage * (1 + 0.72 * (s.dashSegments - 1));
    const rawDps = totalSlashBurst / s.cooldown;
    const dpsExcess = Math.max(0, (rawDps - 34) / 52);
    synergyCost =
      15 * Math.pow(dpsExcess, 1.72) +
      11 * Math.pow(tDmg * tSize, 1.35) +
      10 * Math.pow(tDmg * tSeg, 1.3);

    const dmgOver = Math.max(0, (s.damage - 46) / 44);
    const sizeOver = Math.max(0, (s.size - 62) / 38);
    windupSec = 0.28 * Math.pow(dmgOver, 1.2) + 0.26 * Math.pow(sizeOver, 1.25);
    if (windupSec < 0.1) windupSec = 0;
    windupSec = Math.round(clamp(windupSec, 0, 0.65) * 100) / 100;
    theoreticalDps = Math.round(((s.damage * s.dashSegments) / (s.cooldown + windupSec)) * 10) / 10;
    knockback = Math.round(115 + s.speedRange * 2.5 + s.damage * 1.6);
  } else if (s.type === 'tether') {
    // Chain / Grapple Hook Budget: utility CC + range + width eat the budget, damage stays controlled
    damageCost = 5 + 32 * Math.pow(tDmg, 1.85);
    sizeCost = 6 + 30 * Math.pow(tSize, 1.75); // Hook hitbox + pull power
    speedRangeCost = 8 + 34 * Math.pow(tSpd, 1.72); // Chain reach + flight speed
    cooldownCost = 7 + 44 * Math.pow(SKILL_LIMITS.cooldown.min / s.cooldown, 1.22);
    countCost = 0;
    synergyCost = 14 * Math.pow(tSpd * tSize, 1.35) + 10 * Math.pow(tDmg * tSpd, 1.35);

    const rangeOver = Math.max(0, (s.speedRange - 72) / 28);
    const dmgOver = Math.max(0, (s.damage - 52) / 38);
    windupSec = 0.24 * Math.pow(rangeOver, 1.2) + 0.22 * Math.pow(dmgOver, 1.25);
    if (windupSec < 0.1) windupSec = 0;
    windupSec = Math.round(clamp(windupSec, 0, 0.55) * 100) / 100;
    theoreticalDps = Math.round((tetherDamage / (s.cooldown + windupSec)) * 10) / 10;
    knockback = Math.round(90 + s.size * 1.8);
  } else {
    // Projectile & AoE (Grenade)
    damageCost = 8 + 46 * Math.pow(tDmg, 1.85);
    sizeCost = 4 + 34 * Math.pow(tSize, 1.9);
    speedRangeCost = 4 + 26 * Math.pow(tSpd, 1.75);
    cooldownCost = 4 + 38 * Math.pow(SKILL_LIMITS.cooldown.min / s.cooldown, 1.35);
    countCost = 38 * Math.pow(tCnt, 1.65);

    const burstPower = s.damage * (1 + 0.65 * (s.count - 1));
    const rawDps = burstPower / s.cooldown;
    const dpsExcess = Math.max(0, (rawDps - 32) / 55);
    synergyCost =
      14 * Math.pow(dpsExcess, 1.75) +
      12 * Math.pow(tDmg * tSize, 1.35) +
      8 * Math.pow(tDmg * tCnt, 1.4);

    const dmgOver = Math.max(0, (s.damage - 36) / 54);
    const sizeOver = Math.max(0, (s.size - 48) / 52);
    const burstOver = Math.max(0, (burstPower - 58) / 90);
    if (s.type === 'aoe') {
      // Grenade ALWAYS has a readable parabolic throw arc (min 0.55s) + extra windup for huge blasts
      grenadeFlightSec = Math.round(clamp(0.55 + 0.45 * Math.pow(dmgOver, 1.2) + 0.48 * Math.pow(sizeOver, 1.25) + 0.18 * burstOver, 0.55, 1.35) * 100) / 100;
      windupSec = grenadeFlightSec;
    } else {
      windupSec = 0.42 * Math.pow(dmgOver, 1.25) + 0.48 * Math.pow(sizeOver, 1.3) + 0.22 * burstOver;
      if (windupSec < 0.11) windupSec = 0;
      windupSec = Math.round(clamp(windupSec, 0, 1.15) * 100) / 100;
    }

    theoreticalDps = Math.round(((s.damage * s.count) / (s.cooldown + windupSec)) * 10) / 10;
  }

  const typeMod = SKILL_CATEGORIES[s.type].costMod;
  const modDef = getModifierDef(s.type, s.modifier);
  const meleeShapeDef = s.type === 'melee' ? getMeleeShapeDef(s.meleeShape) : null;
  const modifierCost = modDef.cost + (meleeShapeDef ? meleeShapeDef.cost : 0);
  const rawTotal = typeMod * (damageCost + sizeCost + speedRangeCost + cooldownCost + countCost + synergyCost) + modifierCost;
  const totalCost = Math.round(rawTotal);
  const remaining = BUDGET_MAX - totalCost;
  const valid = totalCost <= BUDGET_MAX;

  return {
    skill: s,
    breakdown: {
      damage: Math.round(damageCost * typeMod),
      size: Math.round(sizeCost * typeMod),
      speedRange: Math.round(speedRangeCost * typeMod),
      cooldown: Math.round(cooldownCost * typeMod),
      count: Math.round(countCost * typeMod),
      synergy: Math.round(synergyCost * typeMod),
      modifier: modifierCost,
    },
    modifierDef: modDef,
    totalCost,
    remaining,
    valid,
    windupSec,
    hasWindup: windupSec > 0,
    theoreticalDps,
    physics: {
      projRadius,
      projSpeed,
      projRange,
      aoeRadius,
      aoeRange,
      grenadeFlightSec,
      dashDist,
      dashWidth,
      dashSegments: s.dashSegments,
      hasDamage: s.hasDamage,
      shieldAmount,
      shieldDuration,
      shieldPulseRadius,
      summonCount: s.summonCount,
      minionDamage,
      minionHp,
      minionRadius,
      minionDuration,
      minionSpeed,
      minionFireInterval,
      minionRange,
      maxActiveMinions,
      meleeRadius,
      meleeArc,
      meleeShape: s.meleeShape || 'cone',
      meleeWaveRange,
      meleeWaveSpeed,
      tetherDamage,
      tetherRange,
      tetherSpeed,
      tetherHookRadius,
      tetherPullRatio,
      tetherBindDuration,
      knockback,
    },
  };
}

export function clampParamToBudget(skill, param, requestedValue) {
  const limit = SKILL_LIMITS[param];
  const candidate = { ...skill, [param]: roundToStep(clamp(requestedValue, limit.min, limit.max), limit.step) };
  if (evaluateSkill(candidate).valid) return candidate[param];

  const current = skill[param];
  const step = limit.step;
  const dir = candidate[param] > current ? 1 : -1;
  let best = current;
  const stepsCount = Math.ceil(Math.abs(candidate[param] - current) / step);
  for (let i = 1; i <= stepsCount; i++) {
    const testVal = roundToStep(clamp(current + dir * i * step, limit.min, limit.max), step);
    if (evaluateSkill({ ...skill, [param]: testVal }).valid) {
      best = testVal;
    } else {
      break;
    }
  }
  return best;
}

/**
 * Authoritative 3-Skill Build Validation (enforced on BOTH client and WebSocket server!)
 */
export function validateBuild(build) {
  if (!build || typeof build !== 'object' || !Array.isArray(build.skills) || build.skills.length !== SKILL_SLOT_COUNT) {
    return { valid: false, reason: `配點必須包含 ${SKILL_SLOT_COUNT} 招技能設定。` };
  }

  const evals = [];
  const cleanSkills = [];

  for (let i = 0; i < SKILL_SLOT_COUNT; i++) {
    const raw = build.skills[i];
    if (!raw || typeof raw !== 'object' || !SKILL_CATEGORIES[raw.type]) {
      return { valid: false, reason: `技能 ${i + 1} 分類不合法。` };
    }
    // Anti-cheat raw bounds verification (before clamping)
    const dmg = Number(raw.damage);
    const sz = Number(raw.size);
    const spd = Number(raw.speedRange);
    const cd = Number(raw.cooldown);
    const cnt = Number(raw.count ?? 1);
    const seg = Number(raw.dashSegments ?? 1);
    const sumCnt = Number(raw.summonCount ?? 1);
    if (
      !Number.isFinite(dmg) || dmg < SKILL_LIMITS.damage.min || dmg > SKILL_LIMITS.damage.max ||
      !Number.isFinite(sz) || sz < SKILL_LIMITS.size.min || sz > SKILL_LIMITS.size.max ||
      !Number.isFinite(spd) || spd < SKILL_LIMITS.speedRange.min || spd > SKILL_LIMITS.speedRange.max ||
      !Number.isFinite(cd) || cd < SKILL_LIMITS.cooldown.min || cd > SKILL_LIMITS.cooldown.max ||
      !Number.isFinite(cnt) || cnt < SKILL_LIMITS.count.min || cnt > SKILL_LIMITS.count.max ||
      !Number.isFinite(seg) || seg < SKILL_LIMITS.dashSegments.min || seg > SKILL_LIMITS.dashSegments.max ||
      !Number.isFinite(sumCnt) || sumCnt < SKILL_LIMITS.summonCount.min || sumCnt > SKILL_LIMITS.summonCount.max
    ) {
      return { valid: false, reason: `偵測到技能 ${i + 1} 參數超出合法區間！` };
    }

    const ev = evaluateSkill(raw);
    if (!ev.valid) {
      return { valid: false, reason: `技能 ${i + 1}「${ev.skill.name}」消耗 ${ev.totalCost} 點，超過 100 點預算上限！` };
    }
    evals.push(ev);
    cleanSkills.push(ev.skill);
  }

  const dup = findDuplicateSkillSlots(cleanSkills);
  if (dup) {
    return {
      valid: false,
      reason: `不可攜帶重複技能：「${dup.name}」（${SLOT_LABELS[dup.slotA]} 與 ${SLOT_LABELS[dup.slotB]} 重複）！`,
      duplicateSlots: [dup.slotA, dup.slotB],
    };
  }

  const ultEval = evaluateUltimate(build.ultimate || DEFAULT_ULTIMATE);
  if (!ultEval.valid) {
    return { valid: false, reason: `大招「${ultEval.def.name}」消耗 ${ultEval.totalCost} 點，超過 100 點預算上限！` };
  }

  return {
    valid: true,
    build: {
      name: (typeof build.name === 'string' && build.name.trim().slice(0, 14)) || '自由配置',
      accent: typeof build.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(build.accent) ? build.accent : cleanSkills[0].color,
      skills: cleanSkills,
      ultimate: ultEval.ultimate,
    },
    evaluations: evals,
    ultimateEvaluation: ultEval,
  };
}

// Default Free-Form Starting 3-Skill + 1 Ultimate Loadout (Strictly 3 Distinct Built-In Skills!)
export const DEFAULT_LOADOUT = {
  name: '街頭改裝組',
  accent: '#1D5BFF',
  ultimate: { ...DEFAULT_ULTIMATE },
  skills: [
    {
      skillId: 'builtin_plasma_pulse',
      source: 'builtin',
      name: '爆裂釘槍',
      fxStyle: 'nail_gun',
      type: 'projectile',
      damage: 34,
      size: 24,
      speedRange: 78,
      cooldown: 0.9,
      count: 2,
      dashSegments: 1,
      summonCount: 1,
      hasDamage: true,
      color: '#1D5BFF',
      visualModel: 'shard',
      customPolygon: null,
    },
    {
      skillId: 'builtin_frag_grenade',
      source: 'builtin',
      name: '跳跳塗鴉彈',
      fxStyle: 'spray_can',
      type: 'aoe',
      damage: 56,
      size: 62,
      speedRange: 74,
      cooldown: 2.25,
      count: 1,
      dashSegments: 1,
      summonCount: 1,
      hasDamage: true,
      color: '#FF1E6E',
      visualModel: 'grenade',
      customPolygon: null,
    },
    {
      skillId: 'builtin_drone_swarm',
      source: 'builtin',
      name: '暴走發條機',
      fxStyle: 'clockwork_bot',
      type: 'summon',
      damage: 42,
      size: 46,
      speedRange: 54,
      cooldown: 3.4,
      count: 1,
      dashSegments: 1,
      summonCount: 2,
      hasDamage: true,
      color: '#B8FF00',
      visualModel: 'drone',
      customPolygon: null,
    },
  ],
};

// Built-in Starter Skill Library (Street-Comic Human-Crafted Naming — No Generic AI Sci-Fi Jargon!)
export const SKILL_BLUEPRINTS = [
  { skillId: 'builtin_plasma_pulse', source: 'builtin', name: '爆裂釘槍', fxStyle: 'nail_gun', type: 'projectile', damage: 34, size: 24, speedRange: 78, cooldown: 0.9, count: 2, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#1D5BFF', visualModel: 'shard' },
  { skillId: 'builtin_rail_piercer', source: 'builtin', name: '重管狙擊砲', fxStyle: 'heavy_sniper', type: 'projectile', damage: 74, size: 24, speedRange: 94, cooldown: 1.4, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#1D5BFF', visualModel: 'shard' },
  { skillId: 'builtin_scatter_orb', source: 'builtin', name: '碎骨散彈砲', fxStyle: 'bone_buckshot', type: 'projectile', damage: 16, size: 22, speedRange: 70, cooldown: 0.7, count: 5, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#FFE600', visualModel: 'orb' },
  { skillId: 'builtin_frag_grenade', source: 'builtin', name: '跳跳塗鴉彈', fxStyle: 'spray_can', type: 'aoe', damage: 56, size: 62, speedRange: 74, cooldown: 2.25, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#FF1E6E', visualModel: 'grenade' },
  { skillId: 'builtin_cluster_bomb', source: 'builtin', name: '震地大鐵球', fxStyle: 'wrecking_ball', type: 'aoe', damage: 24, size: 32, speedRange: 68, cooldown: 2.35, count: 3, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#FF6B00', visualModel: 'grenade' },
  { skillId: 'builtin_dash_blink', source: 'builtin', name: '殘影滑步', fxStyle: 'skate_slide', type: 'dash', damage: 10, size: 10, speedRange: 74, cooldown: 1.5, count: 1, dashSegments: 2, summonCount: 1, hasDamage: false, color: '#00D4FF', visualModel: 'blade' },
  { skillId: 'builtin_phantom_slash', source: 'builtin', name: '貼臉剃刀斬', fxStyle: 'razor_dash', type: 'dash', damage: 34, size: 42, speedRange: 66, cooldown: 1.4, count: 1, dashSegments: 2, summonCount: 1, hasDamage: true, color: '#FF1E6E', visualModel: 'blade' },
  { skillId: 'builtin_quad_step', source: 'builtin', name: '四連街頭漂移', fxStyle: 'street_drift', type: 'dash', damage: 10, size: 10, speedRange: 54, cooldown: 2.2, count: 1, dashSegments: 4, summonCount: 1, hasDamage: false, color: '#FFE600', visualModel: 'blade' },
  { skillId: 'builtin_ion_shield', source: 'builtin', name: '反彈電音罩', fxStyle: 'boombox_barrier', type: 'shield', damage: 28, size: 66, speedRange: 54, cooldown: 3.1, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#00D4FF', visualModel: 'ring' },
  { skillId: 'builtin_aegis_wall', source: 'builtin', name: '硬派防爆牆', fxStyle: 'riot_wall', type: 'shield', damage: 10, size: 84, speedRange: 72, cooldown: 3.1, count: 1, dashSegments: 1, summonCount: 1, hasDamage: false, color: '#1D5BFF', visualModel: 'ring' },
  { skillId: 'builtin_drone_swarm', source: 'builtin', name: '暴走發條機', fxStyle: 'clockwork_bot', type: 'summon', damage: 42, size: 46, speedRange: 54, cooldown: 3.4, count: 1, dashSegments: 1, summonCount: 2, hasDamage: true, color: '#B8FF00', visualModel: 'drone' },
  { skillId: 'builtin_heavy_turret', source: 'builtin', name: '迷你跟屁砲', fxStyle: 'tail_cannon', type: 'summon', damage: 64, size: 70, speedRange: 62, cooldown: 3.6, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#B8FF00', visualModel: 'turret' },
  { skillId: 'builtin_assault_swarm', source: 'builtin', name: '街頭瘋狗隊', fxStyle: 'mad_dogs', type: 'summon', damage: 30, size: 26, speedRange: 52, cooldown: 3.5, count: 1, dashSegments: 1, summonCount: 3, hasDamage: true, color: '#FFE600', visualModel: 'swarmer' },
  { skillId: 'builtin_basic_blade', source: 'builtin', name: '街頭鐵管斬', fxStyle: 'street_pipe', type: 'melee', modifier: 'none', meleeShape: 'cone', damage: 34, size: 52, speedRange: 56, cooldown: 1.25, count: 1, dashSegments: 2, summonCount: 1, hasDamage: true, color: '#FFE600', visualModel: 'blade' },
  { skillId: 'builtin_basic_hook', source: 'builtin', name: '廢鐵鉤爪', fxStyle: 'scrap_hook', type: 'tether', modifier: 'none', damage: 28, size: 52, speedRange: 64, cooldown: 2.3, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#00D4FF', visualModel: 'hook' },

  // ===== 6 ANIME HOMAGE SETS — 18 CLASSIFIED SKILLS (ALL <= 100 PTS!) =====
  // 1. 🔮 咒術・無下限領域
  { skillId: 'anime_hollow_purple', source: 'anime', animeTag: '咒術風', fxStyle: 'hollow_purple', name: '虛式巨球茈', type: 'projectile', modifier: 'pierce', damage: 58, size: 72, speedRange: 44, cooldown: 2.3, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#9B4DFF', visualModel: 'orb' },
  { skillId: 'anime_infinity_parry', source: 'anime', animeTag: '咒術風', fxStyle: 'infinity_barrier', name: '無下限反彈', type: 'shield', modifier: 'parry', damage: 10, size: 74, speedRange: 66, cooldown: 2.9, count: 1, dashSegments: 1, summonCount: 1, hasDamage: false, color: '#00D4FF', visualModel: 'ring' },
  { skillId: 'anime_domain_burn', source: 'anime', animeTag: '咒術風', fxStyle: 'shrine_domain', name: '伏魔燃燒領域', type: 'aoe', modifier: 'burnZone', damage: 36, size: 64, speedRange: 62, cooldown: 3.0, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#FF1E6E', visualModel: 'ring' },

  // 2. 🔥 賽亞・極限氣功
  { skillId: 'anime_kame_beam', source: 'anime', animeTag: '賽亞風', fxStyle: 'kame_beam', name: '龜派巨型雷射', type: 'projectile', modifier: 'beam', damage: 64, size: 54, speedRange: 72, cooldown: 2.4, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#00D4FF', visualModel: 'shard' },
  { skillId: 'anime_spirit_bomb', source: 'anime', animeTag: '賽亞風', fxStyle: 'spirit_bomb', name: '超元氣爆彈', type: 'aoe', modifier: 'cluster', damage: 42, size: 64, speedRange: 58, cooldown: 3.2, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#1D5BFF', visualModel: 'orb' },
  { skillId: 'anime_instant_tp', source: 'anime', animeTag: '賽亞風', fxStyle: 'instant_tp', name: '瞬間移動', type: 'dash', modifier: 'none', damage: 10, size: 10, speedRange: 76, cooldown: 1.9, count: 1, dashSegments: 3, summonCount: 1, hasDamage: false, color: '#FFE600', visualModel: 'blade' },

  // 3. 🍃 忍道・影分身爆破
  { skillId: 'anime_ricochet_shuriken', source: 'anime', animeTag: '忍道風', fxStyle: 'shuriken', name: '折射手裡劍', type: 'projectile', modifier: 'ricochet', damage: 22, size: 22, speedRange: 72, cooldown: 1.0, count: 3, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#1D5BFF', visualModel: 'shard' },
  { skillId: 'anime_sub_bomb', source: 'anime', animeTag: '忍道風', fxStyle: 'log_bomb', name: '替身起爆符', type: 'dash', modifier: 'dropBomb', damage: 10, size: 10, speedRange: 68, cooldown: 1.8, count: 1, dashSegments: 2, summonCount: 1, hasDamage: false, color: '#FF6B00', visualModel: 'blade' },
  { skillId: 'anime_shadow_boom', source: 'anime', animeTag: '忍道風', fxStyle: 'shadow_clone', name: '影分身爆破', type: 'summon', modifier: 'kamikaze', damage: 24, size: 22, speedRange: 52, cooldown: 4.0, count: 1, dashSegments: 1, summonCount: 3, hasDamage: true, color: '#FFE600', visualModel: 'swarmer' },

  // 4. ⚡ 雷呼・居合次元斬
  { skillId: 'anime_thunder_iaido', source: 'anime', animeTag: '雷呼風', fxStyle: 'thunder_iaido', name: '霹靂居合一閃', type: 'dash', modifier: 'iaido', damage: 46, size: 42, speedRange: 80, cooldown: 2.0, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#FFE600', visualModel: 'blade' },
  { skillId: 'anime_gravity_pull', source: 'anime', animeTag: '雷呼風', fxStyle: 'gravity_vortex', name: '重力牽引漩渦', type: 'aoe', modifier: 'vortex', damage: 32, size: 62, speedRange: 66, cooldown: 3.0, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#9B4DFF', visualModel: 'orb' },
  { skillId: 'anime_swift_guard', source: 'anime', animeTag: '雷呼風', fxStyle: 'thunder_aura', name: '迅雷加速盾', type: 'shield', modifier: 'speedBoost', damage: 24, size: 58, speedRange: 66, cooldown: 2.7, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#B8FF00', visualModel: 'ring' },

  // 5. ⭐ 替身・時停歐拉
  { skillId: 'anime_ora_barrage', source: 'anime', animeTag: '替身風', fxStyle: 'ora_fists', name: '歐拉連打彈幕', type: 'projectile', modifier: 'none', damage: 15, size: 20, speedRange: 66, cooldown: 0.75, count: 5, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#9B4DFF', visualModel: 'orb' },
  { skillId: 'anime_the_world', source: 'anime', animeTag: '替身風', fxStyle: 'the_world', name: '世界時停結界', type: 'shield', modifier: 'timeStop', damage: 10, size: 70, speedRange: 58, cooldown: 3.4, count: 1, dashSegments: 1, summonCount: 1, hasDamage: false, color: '#FFE600', visualModel: 'ring' },
  { skillId: 'anime_stand_mirror', source: 'anime', animeTag: '替身風', fxStyle: 'stand_spirit', name: '白金同步替身', type: 'summon', modifier: 'mirror', damage: 44, size: 52, speedRange: 58, cooldown: 3.8, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#00D4FF', visualModel: 'turret' },

  // 6. 👊 一拳・認真反差
  { skillId: 'anime_serious_punch', source: 'anime', animeTag: '一拳風', fxStyle: 'serious_punch', name: '認真一擊拳', type: 'dash', modifier: 'none', damage: 84, size: 66, speedRange: 64, cooldown: 2.5, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#FF3B30', visualModel: 'blade' },
  { skillId: 'anime_table_flip', source: 'anime', animeTag: '一拳風', fxStyle: 'table_flip', name: '認真掀桌衝擊', type: 'aoe', modifier: 'none', damage: 52, size: 76, speedRange: 56, cooldown: 2.9, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#FF6B00', visualModel: 'grenade' },
  { skillId: 'anime_hero_body', source: 'anime', animeTag: '一拳風', fxStyle: 'hero_cape', name: '絕對防禦體', type: 'shield', modifier: 'speedBoost', damage: 10, size: 86, speedRange: 68, cooldown: 3.1, count: 1, dashSegments: 1, summonCount: 1, hasDamage: false, color: '#FFE600', visualModel: 'ring' },

  // 7. ⚔️ 劍豪・武器揮砍（S級新分類）
  { skillId: 'anime_zangetsu', source: 'anime', animeTag: '死神風', fxStyle: 'zangetsu', name: '月牙斬月刀', type: 'melee', modifier: 'swordWave', damage: 44, size: 58, speedRange: 66, cooldown: 1.45, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#FF1E6E', visualModel: 'blade' },
  { skillId: 'anime_santoryu', source: 'anime', animeTag: '劍豪風', fxStyle: 'santoryu', name: '三刀流鬼斬', type: 'melee', modifier: 'deflect', damage: 28, size: 50, speedRange: 54, cooldown: 1.5, count: 1, dashSegments: 2, summonCount: 1, hasDamage: true, color: '#B8FF00', visualModel: 'blade' },
  { skillId: 'anime_chainsaw', source: 'anime', animeTag: '電鋸風', fxStyle: 'chainsaw', name: '雙手電鋸狂舞', type: 'melee', modifier: 'whirlwind', damage: 36, size: 64, speedRange: 58, cooldown: 1.65, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#FF6B00', visualModel: 'blade' },
  { skillId: 'anime_water_breath', source: 'anime', animeTag: '鬼滅風', fxStyle: 'water_breath', name: '水之呼吸刀弧', type: 'melee', modifier: 'none', damage: 30, size: 54, speedRange: 60, cooldown: 1.35, count: 1, dashSegments: 3, summonCount: 1, hasDamage: true, color: '#00D4FF', visualModel: 'blade' },

  // 8. ⛓️ 鎖鏈・空間鉤爪（S級新分類）
  { skillId: 'anime_kurapika_chain', source: 'anime', animeTag: '獵人風', fxStyle: 'kurapika_chain', name: '審判律法鎖鏈', type: 'tether', modifier: 'soulBind', damage: 28, size: 52, speedRange: 66, cooldown: 2.5, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#FFE600', visualModel: 'hook' },
  { skillId: 'anime_odm_grapple', source: 'anime', animeTag: '進擊風', fxStyle: 'odm_grapple', name: '立體機動鋼索', type: 'tether', modifier: 'wallZip', damage: 24, size: 46, speedRange: 76, cooldown: 2.2, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#00D4FF', visualModel: 'hook' },
  { skillId: 'anime_boogie_woogie', source: 'anime', animeTag: '咒術風', fxStyle: 'boogie_woogie', name: '不義遊戲換位', type: 'tether', modifier: 'swap', damage: 20, size: 50, speedRange: 68, cooldown: 2.7, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#9B4DFF', visualModel: 'hook' },
  { skillId: 'anime_shadow_bind', source: 'anime', animeTag: '忍道風', fxStyle: 'shadow_bind', name: '影子模仿束縛', type: 'tether', modifier: 'none', damage: 40, size: 64, speedRange: 72, cooldown: 2.1, count: 1, dashSegments: 1, summonCount: 1, hasDamage: true, color: '#1D5BFF', visualModel: 'hook' },
];

// Beginner-Friendly One-Click Starter Loadouts (4 Distinct Zero-Duplicate Street Archetypes)
export const STARTER_LOADOUTS = [
  {
    id: 'starter_balanced',
    name: '街頭全能菜鳥',
    stars: 'LV.1 簡單',
    level: 1,
    desc: '點射牽制＋爆破逼位＋滑步保命，一秒上手',
    skillIds: ['builtin_plasma_pulse', 'builtin_frag_grenade', 'builtin_dash_blink'],
  },
  {
    id: 'starter_artillery',
    name: '拆遷重砲手',
    stars: 'LV.2 進階',
    level: 2,
    desc: '遠程狙擊壓制＋重砲轟炸，專治掩體老六',
    skillIds: ['builtin_rail_piercer', 'builtin_cluster_bomb', 'builtin_ion_shield'],
  },
  {
    id: 'starter_assassin',
    name: '滑步剃刀流',
    stars: 'LV.3 秀操作',
    level: 3,
    desc: '劈彈貼臉連斬＋四連高機動漂移，極致秀操作',
    skillIds: ['builtin_basic_blade', 'builtin_phantom_slash', 'builtin_quad_step'],
  },
  {
    id: 'starter_fortress',
    name: '發條龜殼陣',
    stars: 'LV.1 簡單',
    level: 1,
    desc: '召喚圍毆＋防爆盾硬扛，鉤爪拉人進來扁',
    skillIds: ['builtin_drone_swarm', 'builtin_aegis_wall', 'builtin_basic_hook'],
  },
];

export const SKILL_DESCRIPTIONS = {
  builtin_plasma_pulse: '高速雙發爆裂鋼釘，命中後釘在敵人身上延遲小爆；疊滿 3 根立刻觸發大爆裂！',
  builtin_rail_piercer: '超遠射程重管狙擊砲，飛得越遠傷害越高（最高 1.38 倍狙擊暴擊）並附帶破盾效果。',
  builtin_scatter_orb: '近距離一次灑出 5 發碎骨散彈，貼臉造成 1.35 倍重擊退與超強瞬間爆發。',
  builtin_frag_grenade: '真正二段彈跳塗鴉彈！第一跳小爆並留下減速塗鴉區，彈飛後第二跳引爆大範圍高傷。',
  builtin_cluster_bomb: '砸出落地後向前高速滾動碾壓 230px 的巨型帶刺鐵球，沿途撞飛敵人、引爆油桶並於終點震爆！',
  builtin_dash_blink: '2 段高速滑步閃避，並在起點留下 1.4 秒街頭全息誘餌分身，幫你擋下子彈與吸引召喚物仇恨！',
  builtin_phantom_slash: '2 段交錯貼臉剃刀斬，兼顧高機動突進與連續近身切入傷害。',
  builtin_quad_step: '4 段連續街頭甩尾漂移！第 4 段終點爆出雙層音爆環震退敵人，並在地板留下滑溜燒胎油漬。',
  builtin_ion_shield: '開啟期間每 0.65 秒震出低音音波環，持續彈開近身敵人並把飛來的敵方手榴彈直接震飛反彈！',
  builtin_aegis_wall: '在準星前方憑空架起一面 3.5 秒可破壞實體防爆盾牆，直接阻擋敵方子彈與卡住走位路線！',
  builtin_drone_swarm: '放出 2 台越跑越快的暴走發條機撞牆彈跳衝撞，過熱自爆還會灑出 4 顆彈跳齒輪。',
  builtin_heavy_turret: '召喚 1 座高血量高單傷的迷你砲台，幫你建立火力交叉網。',
  builtin_assault_swarm: '召喚 3 隻街頭瘋狗三路包夾、伏地飛撲啃咬減速並觸發群體狂暴追擊。',
  builtin_basic_blade: '近身揮砍可劈碎子彈；對護盾造成 1.8 倍破盾傷害，第 2 段附帶短暫敲暈。',
  builtin_basic_hook: '射出廢鐵鉤爪將敵人硬扯到面前；勾到地圖上的爆炸油桶還能整顆拉過來當炸彈砸人！',
  anime_hollow_purple: '轟出貫穿敵人與召喚物的巨型能量球，命中附帶厚重擊退壓迫感。',
  anime_infinity_parry: '展開無下限防禦力場，開盾期間將敵方子彈以 1.35 倍高速原路反彈。',
  anime_domain_burn: '投擲展開伏魔燃燒領域，落地留下 3.2 秒持續灼燒與減速地面區域。',
  anime_kame_beam: '短暫蓄力後轟出橫貫全場的貫穿巨型雷射砲，遠距威懾力十足。',
  anime_spirit_bomb: '投出巨大元氣爆彈，引爆瞬間向外彈射 3 顆子炸彈二次收割。',
  anime_instant_tp: '全場唯一真・穿牆瞬移！3 段無視掩體與障礙物直接座標傳送，穿牆偷襲逃生神技。',
  anime_ricochet_shuriken: '一次擲出 3 枚忍道手裡劍，命中牆壁或掩體可反彈 2 次打死角。',
  anime_sub_bomb: '2 段高速替身脫身，起點落下綁有起爆符的圓木，0.75 秒後炸飛追兵。',
  anime_shadow_boom: '白煙召喚多個與你 1:1 一模一樣的影分身滿場蛇皮亂動混淆對手，逼近、被打爆或到期皆觸發分身爆破！',
  anime_thunder_iaido: '極速雷光突進穿過敵人並留下斬線，0.55 秒收刀喀嚓爆開追加傷害。',
  anime_gravity_pull: '投出重力漩渦，落地持續把範圍內敵人吸向中心，極易銜接高傷連段。',
  anime_swift_guard: '開盾大幅加速並讓全身纏繞雷電，直接高速衝撞敵人就能觸發感電傷害與短暫麻痺！',
  anime_ora_barrage: '沿瞄準方向直線高速連射多發左右交替重拳彈幕，滿屏拳影壓制與疊連擊超爽！',
  anime_the_world: '以自身為中心展開 1.4 秒時停結界，凍結進入範圍內的敵人與彈道。',
  anime_stand_mirror: '召喚貼身同步替身，隨你每次出招聯動揮拳補射高傷氣彈。',
  anime_serious_punch: '短暫蓄力後揮出毀滅性直線巨拳衝擊，單發重創並將敵人轟飛。',
  anime_table_flip: '雙手插地向前掀翻大片碎石衝擊扇形波，震飛敵人同時直接清空範圍內敵方子彈與手榴彈！',
  anime_hero_body: '超厚純防禦霸體披風氣場，開啟期間完全免疫擊退、鉤爪拉扯、減速與暈眩，硬頂彈幕逼近！',
  anime_zangetsu: '揮刀甩出中距離貼地月牙劍氣；長按蓄力重劈後劍氣可貫穿掩體！',
  anime_santoryu: '雙段揮砍可將敵方子彈高速彈反；命中或斬彈疊滿 3 層霸氣觸發煉獄鬼斬！',
  anime_chainsaw: '長按持續高速自轉絞肉最長 1.5 秒，熱度越高範圍越廣、火星四濺。',
  anime_water_breath: '3 段流暢前滑連斬，第 3 段或蓄力重劈會在地面留下減速水窪。',
  anime_kurapika_chain: '射出律法鎖鏈拉回並拴住目標，若敵人硬扯斷鏈將觸發額外爆裂重傷。',
  anime_odm_grapple: '勾中敵人可拉近，勾中牆壁或掩體則高速飛盪過去實現立體機動！',
  anime_boogie_woogie: '擊掌瞬間與命中的敵人互換座標，把對手丟進毒圈、油桶或自己剛丟的炸彈裡！',
  anime_shadow_bind: '貼地黑影可穿透掩體直追敵人，命中不拉人而是遠距死死定身 1.2 秒方便銜接爆發技！',
};

export function getSkillDescription(rawSkill) {
  const s = sanitizeSkill(rawSkill);
  if (SKILL_DESCRIPTIONS[s.skillId]) return SKILL_DESCRIPTIONS[s.skillId];
  const ev = evaluateSkill(s);
  const cat = SKILL_CATEGORIES[s.type];
  const mod = ev.modifierDef;
  if (mod && mod.id !== 'none') return `${cat.label}自訂技能：${mod.desc}。`;
  if (s.type === 'dash' && !s.hasDamage) return `自訂純位移技能，提供 ${s.dashSegments} 段高速閃避走位與無敵幀。`;
  if (s.type === 'shield') return `展開 ${ev.physics.shieldAmount} 吸收量防禦力場${s.hasDamage ? '並附帶周身反擊震波' : '，專注抵擋敵方爆發'}。`;
  if (s.type === 'summon') return `召喚 ${s.summonCount} 隻自訂機兵（${ev.physics.minionHp} HP）協同作戰並持續壓制敵人。`;
  if (s.type === 'melee') return `揮出 ${getMeleeShapeDef(s.meleeShape).label} 斬擊，可劈碎敵方子彈，長按可蓄力重劈。`;
  if (s.type === 'tether') return `射出 ${ev.physics.tetherRange}px 鎖鏈鉤爪命中敵人並強行拉扯控場。`;
  if (s.type === 'aoe') return `拋出 ${s.count} 顆高爆彈覆蓋 ${ev.physics.aoeRadius}px 半徑區域，逼迫對手走位。`;
  return `發射 ${s.count} 發自訂彈道，射程 ${ev.physics.projRange}px，冷卻 ${s.cooldown.toFixed(2)} 秒。`;
}

/**
 * Replaces misleading "DPS 0" on utility/defense/bomb-dash skills with clear functional metrics.
 */
export function formatSkillKeyMetric(rawSkill, preEval = null) {
  const ev = preEval || evaluateSkill(rawSkill);
  const s = ev.skill;
  if (ev.theoreticalDps > 0) {
    return { label: 'DPS', value: String(ev.theoreticalDps), isUtility: false };
  }
  if (s.type === 'shield') {
    if (s.modifier === 'parry') return { label: '機能', value: '格擋／反彈', isUtility: true };
    return { label: '護盾量', value: String(ev.physics.shieldAmount), isUtility: true };
  }
  if (s.type === 'dash') {
    if (s.modifier === 'dropBomb') {
      const bombDmg = Math.max(26, Math.round(s.damage * 0.9));
      return { label: '爆傷', value: String(bombDmg), isUtility: false };
    }
    return { label: '純位移', value: `${s.dashSegments}段`, isUtility: true };
  }
  return { label: '機能', value: '戰術控場', isUtility: true };
}

export function cloneBuild(src) {
  return JSON.parse(JSON.stringify(src));
}

/**
 * Generates 2-3 crisp comic tags summarizing a skill's identity for post-match comparison cards.
 */
export function describeSkillTags(rawSkill) {
  const ev = evaluateSkill(rawSkill);
  const s = ev.skill;
  const tags = [];

  if (s.type === 'dash') {
    if (s.fxStyle === 'instant_tp') tags.push(`${s.dashSegments}段穿牆瞬移`);
    else if (s.fxStyle === 'skate_slide') tags.push('留誘餌滑步');
    else if (s.fxStyle === 'street_drift') tags.push('4段漂移油漬');
    else tags.push(s.hasDamage ? `${s.dashSegments}段斬擊` : `${s.dashSegments}段純閃`);
    if (ev.physics.dashDist >= 290) tags.push('超遠突進');
    else if (s.cooldown <= 1.2) tags.push('極速連閃');
  } else if (s.type === 'aoe') {
    if (s.fxStyle === 'spray_can') tags.push('二段彈跳爆');
    else if (s.fxStyle === 'table_flip') tags.push('掀地清彈幕');
    else if (s.fxStyle === 'wrecking_ball') tags.push('滾動碾壓球');
    else tags.push(s.count > 1 ? `${s.count}連手榴彈` : '高爆手榴彈');
    if (s.size >= 62) tags.push('巨型爆圈');
    else if (s.damage >= 50) tags.push('高傷紅圈');
  } else if (s.type === 'shield') {
    if (s.fxStyle === 'riot_wall') tags.push('實體防爆牆');
    else if (s.fxStyle === 'hero_cape') tags.push('霸體免控');
    else if (s.fxStyle === 'boombox_barrier') tags.push('音波彈雷');
    else if (s.fxStyle === 'thunder_aura') tags.push('帶電衝撞');
    else tags.push(s.hasDamage ? '反擊護盾' : '純防禦盾');
    if (ev.physics.shieldAmount >= 100) tags.push('厚盾吸收');
  } else if (s.type === 'summon') {
    if (s.fxStyle === 'shadow_clone') tags.push('1:1亂動影分身');
    else if (s.fxStyle === 'mad_dogs') tags.push('三路瘋狗咬');
    else if (s.fxStyle === 'clockwork_bot') tags.push('彈珠過熱機');
    else tags.push(`召喚${s.summonCount}機兵`);
    if (ev.physics.minionHp >= 95) tags.push('重裝砲台');
    else if (s.summonCount >= 3) tags.push('蜂群壓制');
  } else if (s.type === 'melee') {
    const shLbl = getMeleeShapeDef(s.meleeShape).label;
    tags.push(s.dashSegments > 1 ? `${s.dashSegments}段${shLbl}斬` : `${shLbl}劈彈`);
    if (ev.physics.meleeRadius >= 125) tags.push('超大刀弧');
    else if (s.cooldown <= 1.2) tags.push('快刀連擊');
  } else if (s.type === 'tether') {
    if (s.fxStyle === 'shadow_bind') tags.push('穿牆定身1.2s');
    else if (s.fxStyle === 'scrap_hook') tags.push('拉人＋勾油桶');
    else tags.push('強控鎖鏈');
    if (ev.physics.tetherRange >= 500) tags.push('遠距狙鉤');
    else tags.push('拉人連招');
  } else {
    if (s.fxStyle === 'ora_fists') tags.push(`直線${s.count * 2}連拳`);
    else if (s.fxStyle === 'nail_gun') tags.push('3釘延遲爆');
    else if (s.fxStyle === 'heavy_sniper') tags.push('遠距1.38x狙');
    else if (s.fxStyle === 'bone_buckshot') tags.push('貼臉重擊退');
    else if (s.count >= 4) tags.push(`${s.count}連散彈`);
    else if (s.count >= 2) tags.push(`${s.count}連彈幕`);
    else if (s.damage >= 55) tags.push('高傷狙擊砲');
    else tags.push('精準彈道');
    if (ev.hasWindup) tags.push('紅圈重砲');
    else if (s.cooldown <= 0.7) tags.push('高頻速射');
  }

  if (ev.modifierDef && ev.modifierDef.id !== 'none') {
    if (s.fxStyle === 'hero_cape' || s.fxStyle === 'thunder_aura' || s.fxStyle === 'shadow_clone') tags.push(ev.modifierDef.label);
    else tags.unshift(ev.modifierDef.label);
  }

  return tags.slice(0, 3);
}

// Import / Export 3-Skill Build Code (NFA4:, UTF-8 safe Base64)
function toBase64Utf8(str) {
  if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf8').toString('base64');
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64Utf8(b64) {
  if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64').toString('utf8');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function exportBuildCode(build) {
  const check = validateBuild(build);
  if (!check.valid) throw new Error(check.reason);
  const b = check.build;
  const compact = {
    v: 4,
    n: b.name,
    s: b.skills.map((sk) => [
      sk.name,
      sk.type,
      sk.damage,
      sk.size,
      sk.speedRange,
      sk.cooldown,
      sk.count,
      sk.color,
      sk.dashSegments,
      sk.hasDamage ? 1 : 0,
      sk.summonCount,
      sk.visualModel,
      sk.customPolygon || null,
      sk.skillId || null,
      sk.modifier || 'none',
      sk.fxStyle || '',
      sk.chroma || sanitizeChroma(null, sk.color),
      sk.meleeShape || 'cone',
    ]),
    u: b.ultimate ? [b.ultimate.type, b.ultimate.power, b.ultimate.scale, b.ultimate.duration, b.ultimate.chargeSpeed] : null,
  };
  return 'NFA4:' + toBase64Utf8(JSON.stringify(compact));
}

export function importBuildCode(rawCode) {
  if (typeof rawCode !== 'string' || !rawCode.trim()) {
    return { valid: false, reason: '請先貼上技能配點代碼。' };
  }
  const trimmed = rawCode.trim();
  if (!trimmed.startsWith('NFA4:')) {
    return { valid: false, reason: '代碼格式不符（需為最新 3 技能 NFA4: 格式）。' };
  }
  try {
    const parsed = JSON.parse(fromBase64Utf8(trimmed.slice(5)));
    if (!parsed || parsed.v !== 4 || !Array.isArray(parsed.s) || parsed.s.length !== SKILL_SLOT_COUNT) {
      return { valid: false, reason: '代碼必須包含 3 招合法技能。' };
    }
    const reconstructed = {
      name: parsed.n || '匯入配裝',
      accent: parsed.s[0][7] || '#38e8ff',
      skills: parsed.s.map((arr) => ({
        name: arr[0],
        type: arr[1],
        damage: arr[2],
        size: arr[3],
        speedRange: arr[4],
        cooldown: arr[5],
        count: arr[6],
        color: arr[7],
        dashSegments: arr[8] ?? 1,
        hasDamage: arr[9] === undefined ? true : Boolean(arr[9]),
        summonCount: arr[10] ?? 1,
        visualModel: arr[11] || DEFAULT_MODEL_BY_TYPE[arr[1]],
        customPolygon: arr[12] || null,
        skillId: arr[13] || undefined,
        modifier: arr[14] || 'none',
        fxStyle: arr[15] || '',
        chroma: arr[16] || undefined,
        meleeShape: arr[17] || 'cone',
      })),
      ultimate: Array.isArray(parsed.u)
        ? { type: parsed.u[0], power: parsed.u[1], scale: parsed.u[2], duration: parsed.u[3], chargeSpeed: parsed.u[4] }
        : { ...DEFAULT_ULTIMATE },
    };
    return validateBuild(reconstructed);
  } catch {
    return { valid: false, reason: '代碼解碼失敗，請確認複製完整。' };
  }
}

// ===== CEL-SHADED COMIC CANVAS RENDERERS (ZERO shadowBlur — 2.5px-3px #111111 INK + HARD OFFSET SHADOWS) =====

export function drawCustomPolygon(ctx, polygon, radius) {
  ctx.beginPath();
  polygon.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px * radius, py * radius);
    else ctx.lineTo(px * radius, py * radius);
  });
  ctx.closePath();
}

export function drawSkillProjectile(ctx, x, y, angle, radius, color, visualModel = 'orb', customPolygon = null) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Sharp trapezoid comic speed wake behind bullet (heavy sniper shots get elongated supersonic streak!)
  const isHeavy = radius >= 11;
  const wakeLen = isHeavy ? Math.max(38, radius * 4.2) : Math.max(18, radius * 2.6);
  ctx.fillStyle = color;
  ctx.globalAlpha = isHeavy ? 0.5 : 0.38;
  ctx.beginPath();
  ctx.moveTo(0, -radius * (isHeavy ? 0.45 : 0.72));
  ctx.lineTo(-wakeLen, -radius * 0.12);
  ctx.lineTo(-wakeLen, radius * 0.12);
  ctx.lineTo(0, radius * (isHeavy ? 0.45 : 0.72));
  ctx.closePath();
  ctx.fill();
  if (isHeavy) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(-wakeLen * 0.9, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Hard offset black drop shadow
  ctx.save();
  ctx.translate(3, 3);
  ctx.fillStyle = 'rgba(17, 17, 17, 0.28)';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Main inked projectile body
  ctx.fillStyle = color;
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';

  if (visualModel === 'custom' && Array.isArray(customPolygon) && customPolygon.length >= 3) {
    drawCustomPolygon(ctx, customPolygon, radius * 1.15);
    ctx.fill();
    ctx.stroke();
  } else if (visualModel === 'shard' || visualModel === 'blade') {
    ctx.beginPath();
    ctx.moveTo(radius * 1.65, 0);
    ctx.lineTo(-radius * 0.85, -radius * 0.85);
    ctx.lineTo(-radius * 0.45, 0);
    ctx.lineTo(-radius * 0.85, radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (visualModel === 'grenade') {
    ctx.fillStyle = '#262626';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Bright crisp cel-shaded white core highlight
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(radius * 0.22, -radius * 0.14, Math.max(2.5, radius * 0.38), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawThrownGrenade(ctx, g) {
  const t = clamp(1 - g.timer / g.duration, 0, 1);
  const gx = g.sx + (g.tx - g.sx) * t;
  const gy = g.sy + (g.ty - g.sy) * t;
  const arcHeight = Math.sin(t * Math.PI) * clamp(Math.hypot(g.tx - g.sx, g.ty - g.sy) * 0.34, 44, 132);
  const spin = t * Math.PI * 5;

  ctx.save();
  // Crisp comic dashed arc guide on floor
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(g.sx, g.sy);
  ctx.lineTo(g.tx, g.ty);
  ctx.stroke();
  ctx.setLineDash([]);

  // Hard solid ground shadow beneath airborne grenade
  ctx.fillStyle = 'rgba(17, 17, 17, 0.32)';
  ctx.beginPath();
  ctx.ellipse(gx + 3, gy + 3, Math.max(5, 11 - (arcHeight / 140) * 4), Math.max(3, 6 - (arcHeight / 140) * 2), 0, 0, Math.PI * 2);
  ctx.fill();

  // Airborne cel-shaded grenade body
  const airY = gy - arcHeight;
  const scale = 1 + (arcHeight / 130) * 0.45;
  ctx.translate(gx, airY);
  ctx.scale(scale, scale);
  ctx.rotate(spin);

  ctx.fillStyle = '#232323';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1.9;

  if (g.visualModel === 'custom' && Array.isArray(g.customPolygon) && g.customPolygon.length >= 3) {
    ctx.fillStyle = g.color;
    drawCustomPolygon(ctx, g.customPolygon, 12);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const px = Math.cos(a) * 11;
      const py = Math.sin(a) * 11;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Colored hazard band + blinking fuse core
    ctx.fillStyle = g.color;
    ctx.fillRect(-9, -3.5, 18, 7);
    ctx.strokeRect(-9, -3.5, 18, 7);

    ctx.fillStyle = t > 0.7 ? '#FFFFFF' : '#FFE600';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSummonMinion(ctx, m) {
  ctx.save();
  ctx.translate(m.x, m.y);

  // Hard offset shadow
  ctx.fillStyle = 'rgba(17, 17, 17, 0.25)';
  ctx.beginPath();
  ctx.arc(4, 5, m.radius * 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Inked Minion HP bar
  const barW = 30;
  const hpPct = clamp(m.hp / m.maxHp, 0, 1);
  ctx.fillStyle = '#111111';
  ctx.fillRect(-barW / 2 - 1, -m.radius - 13, barW + 2, 7);
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(-barW / 2, -m.radius - 12, barW, 5);
  ctx.fillStyle = m.isEnemy ? '#FF1E6E' : '#B8FF00';
  ctx.fillRect(-barW / 2, -m.radius - 12, barW * hpPct, 5);

  ctx.rotate(m.angle || 0);
  const fill = m.flash > 0 ? '#FFFFFF' : m.color;
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';

  const r = m.radius;
  if (m.visualModel === 'custom' && Array.isArray(m.customPolygon) && m.customPolygon.length >= 3) {
    drawCustomPolygon(ctx, m.customPolygon, r);
  } else if (m.visualModel === 'turret') {
    ctx.beginPath();
    ctx.moveTo(r * 1.25, 0);
    ctx.lineTo(-r * 0.9, -r * 0.95);
    ctx.lineTo(-r * 0.5, 0);
    ctx.lineTo(-r * 0.9, r * 0.95);
    ctx.closePath();
  } else if (m.visualModel === 'swarmer') {
    ctx.beginPath();
    ctx.moveTo(r * 1.3, 0);
    ctx.lineTo(0, -r * 0.78);
    ctx.lineTo(-r * 1.0, 0);
    ctx.lineTo(0, r * 0.78);
    ctx.closePath();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Cel highlight + bold eye visor
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.2, -r * 0.25, Math.max(2, r * 0.22), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(r * 0.36, 0, Math.max(2.6, r * 0.26), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Cel-Shaded Street Fighter Mech:
 * - 3px #111111 ink border + bottom-right hard offset shadow (ZERO shadowBlur!)
 * - Squash & Stretch deformation along movement/dash vector
 * - Crisp forward tactical muzzle arrow + single-tone white cel highlight arc
 * - Foot-level dash charge indicator arcs + halftone cyan energy shield dome
 */
export function drawStandardFighter(ctx, xOrObj, y, angleRad, accentColor = '#1D5BFF', options = {}) {
  let fx = xOrObj;
  let fy = y;
  let fAngle = angleRad;
  let fAccent = accentColor;
  let opts = options;
  if (xOrObj && typeof xOrObj === 'object') {
    fx = xOrObj.x;
    fy = xOrObj.y;
    fAngle = xOrObj.angle || 0;
    fAccent = xOrObj.accent || '#1D5BFF';
    opts = xOrObj;
  }
  const r = opts.radius || STANDARD_FIGHTER_STATS.hitboxRadius;
  const flash = opts.flash || 0;
  const shieldHp = opts.shieldHp || 0;
  const alpha = opts.alpha ?? 1;
  const isEnemy = opts.isEnemy || false;
  const hollow = opts.hollow || false;
  const ghost = opts.ghost || false;
  const sx = opts.squashX || 1;
  const sy = opts.squashY || 1;
  const dashCharges = opts.dashCharges || 0;
  const dashMaxCharges = opts.dashMaxCharges || 0;
  const shieldPattern = opts.shieldPattern || null;
  const outlineCol = opts.outlineColor || '#111111';
  const mainCol = flash > 0 ? '#FFFFFF' : fAccent;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(fx, fy);

  // Foot-level multi-segment dash charge arcs (bright yellow #FFE600 comic blocks under feet!)
  if (!ghost && dashMaxCharges > 1) {
    const arcR = r + 10;
    const span = (Math.PI * 0.92) / dashMaxCharges;
    const startBase = Math.PI * 0.5 - (span * dashMaxCharges) / 2;
    for (let i = 0; i < dashMaxCharges; i++) {
      const a0 = startBase + i * span + 0.07;
      const a1 = startBase + (i + 1) * span - 0.07;
      ctx.beginPath();
      ctx.arc(0, 0, arcR, a0, a1);
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'butt';
      ctx.stroke();
      ctx.strokeStyle = i < dashCharges ? '#FFE600' : '#9E9990';
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }
  }

  // Hard unfeathered offset drop shadow (bottom-right)
  if (!ghost) {
    ctx.save();
    ctx.translate(5, 6);
    ctx.rotate(fAngle);
    ctx.scale(sx, sy);
    ctx.fillStyle = 'rgba(17, 17, 17, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Active Cel-Shaded Halftone Energy Shield Dome
  if (!ghost && shieldHp > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
    ctx.fillStyle = shieldPattern || 'rgba(0, 212, 255, 0.24)';
    ctx.fill();
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Inner bright cyan ring + crisp white specular arc
    ctx.beginPath();
    ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r + 6, -2.4, -1.5);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // Rotate & apply Squash/Stretch
  ctx.rotate(fAngle);
  ctx.scale(sx, sy);

  // Ghost silhouette mode (Chromatic Aberration / Pure Dodge dashed outline)
  if (ghost) {
    ctx.beginPath();
    ctx.moveTo(r * 1.15, 0);
    ctx.lineTo(r * 0.35, -r * 0.85);
    ctx.lineTo(-r * 0.78, -r * 0.7);
    ctx.lineTo(-r * 0.95, 0);
    ctx.lineTo(-r * 0.78, r * 0.7);
    ctx.lineTo(r * 0.35, r * 0.85);
    ctx.closePath();
    if (hollow) {
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = mainCol;
      ctx.fill();
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Twin side armor shoulder wings
  ctx.fillStyle = flash > 0 ? '#FFFFFF' : isEnemy ? '#111111' : '#FFE600';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -r * 0.88);
  ctx.lineTo(-r * 1.18, -r * 0.62);
  ctx.lineTo(-r * 0.78, 0);
  ctx.lineTo(-r * 1.18, r * 0.62);
  ctx.lineTo(-2, r * 0.88);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tactical forward muzzle barrel / direction pointer
  ctx.fillStyle = flash > 0 ? '#FFFFFF' : '#262626';
  ctx.beginPath();
  ctx.roundRect(r * 0.45, -5.5, r * 0.78, 11, 2);
  ctx.fill();
  ctx.stroke();

  // Main hexagonal cel-shaded chassis
  ctx.fillStyle = mainCol;
  ctx.beginPath();
  ctx.moveTo(r * 1.0, 0);
  ctx.lineTo(r * 0.34, -r * 0.82);
  ctx.lineTo(-r * 0.66, -r * 0.64);
  ctx.lineTo(-r * 0.84, 0);
  ctx.lineTo(-r * 0.66, r * 0.64);
  ctx.lineTo(r * 0.34, r * 0.82);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hard-edged cel specular highlight crescent (#FFFFFF)
  if (flash <= 0) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-1, -2, r * 0.56, -2.55, -1.25);
    ctx.stroke();
  }

  // Forward comic visor / directional chevron
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.moveTo(r * 0.66, 0);
  ctx.lineTo(r * 0.1, -r * 0.36);
  ctx.lineTo(-r * 0.12, 0);
  ctx.lineTo(r * 0.1, r * 0.36);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(r * 0.28, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
