// profile.js — Local Win-Streak Rank, Unlocks (KO Words / Ink Outline), and 3-Skill Loadout Presets (up to 6)

import { DEFAULT_ULTIMATE, SKILL_BLUEPRINTS, ULTIMATE_CATALOG, cloneBuild, sanitizeSkill, sanitizeUltimate, validateBuild } from './balance.js';

const STORAGE_KEY_PROFILE = 'neon_forge_profile_v1';
const STORAGE_KEY_LOADOUTS = 'neon_forge_loadout_presets_v1';

export const RANK_TIERS = [
  { id: 'rookie', name: '塗鴉菜鳥', minWins: 0, color: '#9E9990', badge: 'rank' },
  { id: 'smith', name: '街頭鐵匠', minWins: 2, color: '#00D4FF', badge: 'wrench' },
  { id: 'hunter', name: '巷口獵手', minWins: 5, color: '#B8FF00', badge: 'bolt' },
  { id: 'master', name: '賽璐珞大師', minWins: 10, color: '#FFE600', badge: 'star' },
  { id: 'legend', name: '街頭傳說', minWins: 20, color: '#FF1E6E', badge: 'boss' },
];

export const KO_WORD_STYLES = [
  { id: 'ko', label: 'K.O.!', minWins: 0 },
  { id: 'boom', label: 'BOOM!!', minWins: 1 },
  { id: 'ora', label: 'ORA!!', minWins: 3 },
  { id: 'ggez', label: 'GG EZ!', minWins: 6 },
];

export const OUTLINE_STYLES = [
  { id: 'ink', label: '經典墨黑', stroke: '#111111', minWins: 0 },
  { id: 'cobalt', label: '電光藍邊', stroke: '#1D5BFF', minWins: 2 },
  { id: 'gold', label: '冠軍金框', stroke: '#D97706', minWins: 5 },
];

export function getRankForWins(wins) {
  let current = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (wins >= tier.minWins) current = tier;
  }
  const idx = RANK_TIERS.indexOf(current);
  const next = RANK_TIERS[idx + 1] || null;
  return { current, next };
}

export function loadProfile() {
  const defaults = {
    wins: 0,
    matches: 0,
    streak: 0,
    bestStreak: 0,
    kills: 0,
    combos: 0,
    koWordId: 'ko',
    outlineId: 'ink',
    defeatedBosses: [],
    sandboxUnlockAll: false,
  };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_PROFILE) || '{}');
    return { ...defaults, ...raw };
  } catch {
    return defaults;
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch {}
}

export function recordMatchResult({ won, kills = 0, combos = 0 }) {
  const p = loadProfile();
  p.matches += 1;
  p.kills += kills;
  p.combos += combos;
  if (won) {
    p.wins += 1;
    p.streak += 1;
    p.bestStreak = Math.max(p.bestStreak, p.streak);
  } else {
    p.streak = 0;
  }
  saveProfile(p);
  return p;
}

export function getSelectedKoWord(profile) {
  const p = profile || loadProfile();
  const found = KO_WORD_STYLES.find((w) => w.id === p.koWordId && p.wins >= w.minWins);
  return found ? found.label : 'K.O.!';
}

export function getSelectedOutlineColor(profile) {
  const p = profile || loadProfile();
  const found = OUTLINE_STYLES.find((o) => o.id === p.outlineId && p.wins >= o.minWins);
  return found ? found.stroke : '#111111';
}

function findBuiltin(id) {
  const found = SKILL_BLUEPRINTS.find((s) => s.skillId === id) || SKILL_BLUEPRINTS[0];
  return cloneBuild(sanitizeSkill(found));
}

export function getDefaultLoadoutPresets() {
  return [
    {
      id: 'preset_anime_jujutsu',
      name: '咒術・無下限領域',
      tag: '動漫致敬',
      builtIn: true,
      cosplayAvatar: { face: 'round', skinColor: '#FFE5CC', hair: 'spiky', hairColor: '#FFFFFF', hairTipColor: '#00D4FF', eyes: 'sunglasses', mouth: 'smirk', feature: 'none', hat: 'none', hatColor: '#111111' },
      ultimate: sanitizeUltimate({ type: 'shrine_domain' }),
      skills: [
        findBuiltin('anime_hollow_purple'),
        findBuiltin('anime_infinity_parry'),
        findBuiltin('anime_domain_burn'),
      ],
    },
    {
      id: 'preset_anime_saiyan',
      name: '賽亞・極限氣功',
      tag: '動漫致敬',
      builtIn: true,
      cosplayAvatar: { face: 'square', skinColor: '#F7C9A2', hair: 'saiyan', hairColor: '#FFE600', hairTipColor: '#FFFFFF', eyes: 'sharp', mouth: 'grit', feature: 'none', hat: 'none', hatColor: '#FF6B00' },
      ultimate: sanitizeUltimate({ type: 'kame_beam' }),
      skills: [
        findBuiltin('anime_kame_beam'),
        findBuiltin('anime_spirit_bomb'),
        findBuiltin('anime_instant_tp'),
      ],
    },
    {
      id: 'preset_anime_ninja',
      name: '忍道・影分身爆破',
      tag: '動漫致敬',
      builtIn: true,
      cosplayAvatar: { face: 'round', skinColor: '#FFE5CC', hair: 'spiky', hairColor: '#FFE600', hairTipColor: '#FF6B00', eyes: 'sharp', mouth: 'fangGrin', feature: 'stripes', hat: 'headband', hatColor: '#1D5BFF' },
      ultimate: sanitizeUltimate({ type: 'meteor_drop' }),
      skills: [
        findBuiltin('anime_ricochet_shuriken'),
        findBuiltin('anime_sub_bomb'),
        findBuiltin('anime_shadow_boom'),
      ],
    },
    {
      id: 'preset_anime_thunder',
      name: '雷呼・居合次元斬',
      tag: '動漫致敬',
      builtIn: true,
      cosplayAvatar: { face: 'round', skinColor: '#FFE5CC', hair: 'wolfcut', hairColor: '#FFE600', hairTipColor: '#FF6B00', eyes: 'sharp', mouth: 'grit', feature: 'none', hat: 'none', hatColor: '#FFE600' },
      ultimate: sanitizeUltimate({ type: 'super_awaken' }),
      skills: [
        findBuiltin('anime_thunder_iaido'),
        findBuiltin('anime_gravity_pull'),
        findBuiltin('anime_swift_guard'),
      ],
    },
    {
      id: 'preset_anime_stand',
      name: '替身・時停歐拉',
      tag: '動漫致敬',
      builtIn: true,
      cosplayAvatar: { face: 'square', skinColor: '#F7C9A2', hair: 'pompadour', hairColor: '#1D5BFF', hairTipColor: '#9B4DFF', eyes: 'star', mouth: 'smirk', feature: 'none', hat: 'none', hatColor: '#FFE600' },
      ultimate: sanitizeUltimate({ type: 'the_world' }),
      skills: [
        findBuiltin('anime_ora_barrage'),
        findBuiltin('anime_the_world'),
        findBuiltin('anime_stand_mirror'),
      ],
    },
    {
      id: 'preset_anime_onepunch',
      name: '一拳・認真反差',
      tag: '動漫致敬',
      builtIn: true,
      cosplayAvatar: { face: 'round', skinColor: '#FFE5CC', hair: 'bald', hairColor: '#FFE600', hairTipColor: '#FFFFFF', eyes: 'deadpan', mouth: 'flat', feature: 'none', hat: 'none', hatColor: '#FF3B30' },
      ultimate: sanitizeUltimate({ type: 'serious_punch' }),
      skills: [
        findBuiltin('anime_serious_punch'),
        findBuiltin('anime_table_flip'),
        findBuiltin('anime_hero_body'),
      ],
    },
    {
      id: 'preset_kite',
      name: '風箏狙擊組',
      tag: '經典流派',
      builtIn: true,
      skills: [
        findBuiltin('builtin_rail_piercer'),
        findBuiltin('builtin_frag_grenade'),
        findBuiltin('builtin_dash_blink'),
      ],
    },
    {
      id: 'preset_assassin',
      name: '貼臉連閃組',
      tag: '經典流派',
      builtIn: true,
      skills: [
        findBuiltin('builtin_scatter_orb'),
        findBuiltin('builtin_phantom_slash'),
        findBuiltin('builtin_ion_shield'),
      ],
    },
  ];
}

export function loadLoadoutPresets() {
  try {
    const defaults = getDefaultLoadoutPresets();
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_LOADOUTS) || 'null');
    if (Array.isArray(raw) && raw.length > 0) {
      const customOnly = raw
        .filter((p) => !p.builtIn)
        .slice(0, 6)
        .map((preset) => ({
          ...preset,
          skills: (preset.skills || []).map((sk) => sanitizeSkill(sk)),
        }));
      return [...customOnly, ...defaults];
    }
  } catch {}
  return getDefaultLoadoutPresets();
}

export function saveLoadoutPresets(presets) {
  try {
    const customOnly = presets.filter((p) => !p.builtIn).slice(0, 6);
    localStorage.setItem(STORAGE_KEY_LOADOUTS, JSON.stringify(customOnly));
  } catch {}
}

export function saveCurrentBuildAsPreset(build, presetName) {
  const check = validateBuild(build);
  if (!check.valid) return { ok: false, reason: check.reason };
  const presets = loadLoadoutPresets();
  const customOnly = presets.filter((p) => !p.builtIn);
  const cleanName = String(presetName || '').trim().slice(0, 12) || `自訂套組 ${customOnly.length + 1}`;
  const existingIdx = customOnly.findIndex((p) => p.name === cleanName);
  const entry = {
    id: existingIdx >= 0 ? customOnly[existingIdx].id : `preset_${Date.now().toString(36)}`,
    name: cleanName,
    tag: '我的套組',
    builtIn: false,
    ultimate: sanitizeUltimate(check.build.ultimate || DEFAULT_ULTIMATE),
    skills: cloneBuild(check.build.skills),
  };
  if (existingIdx >= 0) {
    customOnly[existingIdx] = entry;
  } else {
    if (customOnly.length >= 6) customOnly.pop();
    customOnly.unshift(entry);
  }
  saveLoadoutPresets(customOnly);
  return { ok: true, presets: loadLoadoutPresets(), entry };
}

export function deleteLoadoutPreset(presetId) {
  const customOnly = loadLoadoutPresets().filter((p) => !p.builtIn && p.id !== presetId);
  saveLoadoutPresets(customOnly);
  return loadLoadoutPresets();
}
