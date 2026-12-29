// bosses.js — 8 Recognizable Anime Homage Boss Archetypes & Progressive Unlock System (Mega Man "Beat Boss -> Steal Skills" Loop!)

import { SKILL_BLUEPRINTS, cloneBuild, sanitizeSkill, sanitizeUltimate } from './balance.js';
import { sanitizeAvatar } from './avatar.js';
import { loadProfile, saveProfile } from './profile.js';

function getBlueprint(id) {
  const found = SKILL_BLUEPRINTS.find((s) => s.skillId === id) || SKILL_BLUEPRINTS[0];
  return cloneBuild(sanitizeSkill(found));
}

// Clean Starter Pool (Immediately unlocked at 0 wins so new players aren't overwhelmed!)
export const STARTER_SKILL_IDS = new Set([
  'builtin_plasma_pulse',
  'builtin_frag_grenade',
  'builtin_dash_blink',
  'builtin_ion_shield',
  'builtin_drone_swarm',
  'builtin_basic_blade',
  'builtin_basic_hook',
]);

// Extra classic skills unlock automatically with early wins (1 / 2 / 3 wins)
export const WIN_UNLOCK_SKILLS = {
  builtin_rail_piercer: 1,
  builtin_phantom_slash: 1,
  builtin_scatter_orb: 2,
  builtin_cluster_bomb: 2,
  builtin_aegis_wall: 2,
  builtin_quad_step: 3,
  builtin_heavy_turret: 3,
  builtin_assault_swarm: 3,
};

export const STARTER_ULTIMATE_IDS = new Set(['kame_beam']);

// 8 Iconic ~80% Recognizable Anime Boss Prototypes!
export const ANIME_BOSSES = [
  {
    id: 'boss_onepunch',
    title: '禿頭披風俠',
    homage: '一拳超人風',
    icon: 'fire',
    color: '#FF3B30',
    accent: '#FFE600',
    difficulty: 'standard',
    bossHp: 460,
    quote: '「我只是個興趣使然的英雄。」',
    mapId: 'arena',
    avatar: sanitizeAvatar({
      face: 'round',
      skinColor: '#FFE5CC',
      hair: 'bald',
      hairColor: '#FFE600',
      hairTipColor: '#FFFFFF',
      eyes: 'deadpan',
      mouth: 'flat',
      feature: 'none',
      hat: 'none',
      hatColor: '#FF3B30',
    }),
    skills: ['anime_serious_punch', 'anime_table_flip', 'anime_hero_body'],
    unlockSkillIds: ['anime_serious_punch', 'anime_table_flip', 'anime_hero_body'],
    ultimateType: 'serious_punch',
    unlockUltIds: ['serious_punch'],
  },
  {
    id: 'boss_jujutsu',
    title: '白髮六眼術師',
    homage: '咒術迴戰風',
    icon: 'ult',
    color: '#00D4FF',
    accent: '#9B4DFF',
    difficulty: 'standard',
    bossHp: 460,
    quote: '「沒關係，因為你很弱嘛。」',
    mapId: 'maze',
    avatar: sanitizeAvatar({
      face: 'round',
      skinColor: '#FFE5CC',
      hair: 'spiky',
      hairColor: '#FFFFFF',
      hairTipColor: '#00D4FF',
      eyes: 'sunglasses',
      mouth: 'smirk',
      feature: 'none',
      hat: 'none',
      hatColor: '#111111',
    }),
    skills: ['anime_hollow_purple', 'anime_infinity_parry', 'anime_domain_burn'],
    unlockSkillIds: ['anime_hollow_purple', 'anime_infinity_parry', 'anime_domain_burn'],
    ultimateType: 'shrine_domain',
    unlockUltIds: ['shrine_domain'],
  },
  {
    id: 'boss_saiyan',
    title: '金髮極限賽亞人',
    homage: '七龍珠超賽風',
    icon: 'bolt',
    color: '#FFE600',
    accent: '#FF6B00',
    difficulty: 'standard',
    bossHp: 470,
    quote: '「接下超越極限的氣功波吧！」',
    mapId: 'factory',
    avatar: sanitizeAvatar({
      face: 'square',
      skinColor: '#F7C9A2',
      hair: 'saiyan',
      hairColor: '#FFE600',
      hairTipColor: '#FFFFFF',
      eyes: 'sharp',
      mouth: 'grit',
      feature: 'none',
      hat: 'none',
      hatColor: '#FF6B00',
    }),
    skills: ['anime_kame_beam', 'anime_spirit_bomb', 'anime_instant_tp'],
    unlockSkillIds: ['anime_kame_beam', 'anime_spirit_bomb', 'anime_instant_tp'],
    ultimateType: 'kame_beam',
    unlockUltIds: ['kame_beam'],
  },
  {
    id: 'boss_ninja',
    title: '護額橘衣忍者',
    homage: '火影忍者風',
    icon: 'spark',
    color: '#FF6B00',
    accent: '#1D5BFF',
    difficulty: 'standard',
    bossHp: 460,
    quote: '「這就是我的忍道！影分身之術！」',
    mapId: 'maze',
    avatar: sanitizeAvatar({
      face: 'round',
      skinColor: '#FFE5CC',
      hair: 'spiky',
      hairColor: '#FFE600',
      hairTipColor: '#FF6B00',
      eyes: 'sharp',
      mouth: 'fangGrin',
      feature: 'stripes',
      hat: 'headband',
      hatColor: '#1D5BFF',
    }),
    skills: ['anime_ricochet_shuriken', 'anime_sub_bomb', 'anime_shadow_boom'],
    unlockSkillIds: ['anime_ricochet_shuriken', 'anime_sub_bomb', 'anime_shadow_boom'],
    ultimateType: 'meteor_drop',
    unlockUltIds: ['meteor_drop'],
  },
  {
    id: 'boss_thunder',
    title: '金髮雷呼劍士',
    homage: '鬼滅雷呼風',
    icon: 'dash',
    color: '#FFE600',
    accent: '#B8FF00',
    difficulty: 'standard',
    bossHp: 450,
    quote: '「雷之呼吸・壹之型・霹靂一閃！」',
    mapId: 'arena',
    avatar: sanitizeAvatar({
      face: 'round',
      skinColor: '#FFE5CC',
      hair: 'wolfcut',
      hairColor: '#FFE600',
      hairTipColor: '#FF6B00',
      eyes: 'sharp',
      mouth: 'grit',
      feature: 'blush',
      hat: 'none',
      hatColor: '#FFE600',
    }),
    skills: ['anime_thunder_iaido', 'anime_gravity_pull', 'anime_swift_guard'],
    unlockSkillIds: ['anime_thunder_iaido', 'anime_gravity_pull', 'anime_swift_guard'],
    ultimateType: 'super_awaken',
    unlockUltIds: ['super_awaken'],
  },
  {
    id: 'boss_stand',
    title: '壓帽白金替身使',
    homage: 'JOJO 替身風',
    icon: 'star',
    color: '#9B4DFF',
    accent: '#FFE600',
    difficulty: 'hell',
    bossHp: 490,
    quote: '「真是夠了…歐拉歐拉接招吧！」',
    mapId: 'maze',
    avatar: sanitizeAvatar({
      face: 'square',
      skinColor: '#F7C9A2',
      hair: 'pompadour',
      hairColor: '#111111',
      hairTipColor: '#9B4DFF',
      eyes: 'sharp',
      mouth: 'flat',
      feature: 'none',
      hat: 'capBack',
      hatColor: '#111111',
    }),
    skills: ['anime_ora_barrage', 'anime_the_world', 'anime_stand_mirror'],
    unlockSkillIds: ['anime_ora_barrage', 'anime_the_world', 'anime_stand_mirror'],
    ultimateType: 'the_world',
    unlockUltIds: ['the_world'],
  },
  {
    id: 'boss_blade',
    title: '斬月鬼斬劍豪',
    homage: '死神／海賊劍豪風',
    icon: 'melee',
    color: '#FF1E6E',
    accent: '#B8FF00',
    difficulty: 'hell',
    bossHp: 500,
    quote: '「連子彈也一起斬斷！月牙・三刀流！」',
    mapId: 'factory',
    avatar: sanitizeAvatar({
      face: 'square',
      skinColor: '#FFE5CC',
      hair: 'spiky',
      hairColor: '#FF6B00',
      hairTipColor: '#B8FF00',
      eyes: 'sharp',
      mouth: 'smirk',
      feature: 'scar',
      hat: 'none',
      hatColor: '#111111',
    }),
    skills: ['anime_zangetsu', 'anime_santoryu', 'anime_water_breath'],
    unlockSkillIds: ['anime_zangetsu', 'anime_santoryu', 'anime_chainsaw', 'anime_water_breath'],
    ultimateType: 'super_awaken',
    unlockUltIds: [],
  },
  {
    id: 'boss_chain',
    title: '火紅眼審判鎖鏈師',
    homage: '獵人／進擊／咒術風',
    icon: 'tether',
    color: '#FFE600',
    accent: '#9B4DFF',
    difficulty: 'hell',
    bossHp: 490,
    quote: '「鎖入戒律之鏈吧…不義遊戲開始！」',
    mapId: 'arena',
    avatar: sanitizeAvatar({
      face: 'round',
      skinColor: '#FFE5CC',
      hair: 'bob',
      hairColor: '#FFE600',
      hairTipColor: '#FF1E6E',
      eyes: 'sharp',
      mouth: 'flat',
      feature: 'vein',
      hat: 'none',
      hatColor: '#FF1E6E',
    }),
    skills: ['anime_kurapika_chain', 'anime_odm_grapple', 'anime_boogie_woogie'],
    unlockSkillIds: ['anime_kurapika_chain', 'anime_odm_grapple', 'anime_boogie_woogie', 'anime_shadow_bind'],
    ultimateType: 'the_world',
    unlockUltIds: [],
  },
];

export function getBossById(bossId) {
  return ANIME_BOSSES.find((b) => b.id === bossId) || ANIME_BOSSES[0];
}

export function buildBossFighterLoadout(boss) {
  return {
    name: `[BOSS] ${boss.title}`,
    accent: boss.color,
    avatar: sanitizeAvatar(boss.avatar),
    ultimate: sanitizeUltimate({ type: boss.ultimateType }),
    skills: boss.skills.map((id) => getBlueprint(id)),
    bossId: boss.id,
    bossHp: boss.bossHp,
  };
}

export function findUnlockingBossForSkill(skillId) {
  return ANIME_BOSSES.find((b) => b.unlockSkillIds.includes(skillId)) || null;
}

export function findUnlockingBossForUltimate(ultType) {
  return ANIME_BOSSES.find((b) => b.unlockUltIds.includes(ultType)) || null;
}

export function isSkillUnlocked(skill, profile = null) {
  const p = profile || loadProfile();
  if (p.sandboxUnlockAll) return true;
  if (!skill || skill.source === 'custom') return true;
  const id = skill.skillId;
  if (STARTER_SKILL_IDS.has(id)) return true;

  if (WIN_UNLOCK_SKILLS[id] != null) {
    return (p.wins || 0) >= WIN_UNLOCK_SKILLS[id];
  }
  const boss = findUnlockingBossForSkill(id);
  if (boss) {
    return (p.defeatedBosses || []).includes(boss.id);
  }
  return true;
}

export function getSkillLockReason(skill, profile = null) {
  if (isSkillUnlocked(skill, profile)) return '';
  const id = skill?.skillId;
  if (WIN_UNLOCK_SKILLS[id] != null) {
    return `累計 ${WIN_UNLOCK_SKILLS[id]} 勝自動解鎖`;
  }
  const boss = findUnlockingBossForSkill(id);
  if (boss) {
    return `擊敗 Boss「${boss.title}」解鎖`;
  }
  return '尚未解鎖';
}

export function isUltimateUnlocked(ultType, profile = null) {
  const p = profile || loadProfile();
  if (p.sandboxUnlockAll) return true;
  if (STARTER_ULTIMATE_IDS.has(ultType)) return true;
  const boss = findUnlockingBossForUltimate(ultType);
  if (!boss) return true;
  return (p.defeatedBosses || []).includes(boss.id);
}

export function getUltimateLockReason(ultType, profile = null) {
  if (isUltimateUnlocked(ultType, profile)) return '';
  const boss = findUnlockingBossForUltimate(ultType);
  return boss ? `擊敗 Boss「${boss.title}」解鎖` : '尚未解鎖';
}

export function markBossDefeated(bossId) {
  const p = loadProfile();
  const list = Array.isArray(p.defeatedBosses) ? [...p.defeatedBosses] : [];
  const firstClear = !list.includes(bossId);
  if (firstClear) {
    list.push(bossId);
    p.defeatedBosses = list;
    saveProfile(p);
  }
  return { firstClear, boss: getBossById(bossId), profile: p };
}

export function toggleSandboxUnlockAll() {
  const p = loadProfile();
  p.sandboxUnlockAll = !p.sandboxUnlockAll;
  saveProfile(p);
  return p.sandboxUnlockAll;
}
