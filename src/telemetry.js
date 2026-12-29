// telemetry.js — Skill Damage & Balance Overpowered-Detection Analytics Engine
// Tracks both Theoretical Baseline (per-point efficiency & single burst vs category average)
// and Live Combat + Practice Range Performance (matches, damage, avg damage, max hit, max combo, kills, win rate).

import { SKILL_BLUEPRINTS, SKILL_CATEGORIES, evaluateSkill, normalizeSkillName, sanitizeSkill } from './balance.js';

const STORAGE_KEY_TELEMETRY = 'neon_forge_telemetry_v1';

function loadRawStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_TELEMETRY) || '{}');
    if (raw && typeof raw === 'object' && raw.skills && typeof raw.skills === 'object') {
      return raw;
    }
  } catch {}
  return { skills: {}, totalMatches: 0 };
}

function saveRawStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY_TELEMETRY, JSON.stringify(store));
  } catch {}
}

function getKeyForSkill(skill) {
  if (!skill) return 'unknown';
  return skill.skillId || `sk_${skill.type || 'projectile'}_${normalizeSkillName(skill.name) || 'custom'}`;
}

function ensureSkillEntry(store, skill) {
  const key = getKeyForSkill(skill);
  if (!store.skills[key]) {
    store.skills[key] = {
      skillId: key,
      name: skill?.name || '未知技能',
      type: skill?.type || 'projectile',
      matches: 0,
      wins: 0,
      totalDamage: 0,
      maxHit: 0,
      maxCombo: 0,
      kills: 0,
      practiceDamage: 0,
    };
  } else if (skill?.name) {
    store.skills[key].name = skill.name;
    store.skills[key].type = skill.type || store.skills[key].type;
  }
  return store.skills[key];
}

/**
 * Records a completed 1v1 / multi-player match across ALL fighters (both Player & AI!)
 * fighterReports: Array<{ won: boolean, maxCombo?: number, skills: Array<{ skill, damage, maxHit, kills }> }>
 */
export function recordCombatTelemetry(fighterReports = []) {
  if (!Array.isArray(fighterReports) || !fighterReports.length) return;
  const store = loadRawStore();
  store.totalMatches = (store.totalMatches || 0) + 1;

  for (const rep of fighterReports) {
    for (const skRep of rep.skills || []) {
      if (!skRep?.skill) continue;
      const entry = ensureSkillEntry(store, skRep.skill);
      entry.matches += 1;
      if (rep.won) entry.wins += 1;
      entry.totalDamage += Math.round(skRep.damage || 0);
      entry.maxHit = Math.max(entry.maxHit || 0, Math.round(skRep.maxHit || 0));
      entry.maxCombo = Math.max(entry.maxCombo || 0, Math.round(rep.maxCombo || 0));
      entry.kills += Math.round(skRep.kills || 0);
    }
  }
  saveRawStore(store);
}

/**
 * Records a practice-range hit so players testing builds on the dummy also see max hit & max combo!
 */
export function recordPracticeHit(skill, amount, currentCombo = 1) {
  if (!skill || amount <= 0) return;
  const store = loadRawStore();
  const entry = ensureSkillEntry(store, skill);
  entry.practiceDamage = (entry.practiceDamage || 0) + Math.round(amount);
  entry.maxHit = Math.max(entry.maxHit || 0, Math.round(amount));
  entry.maxCombo = Math.max(entry.maxCombo || 0, Math.round(currentCombo || 1));
  saveRawStore(store);
}

export function clearTelemetry() {
  saveRawStore({ skills: {}, totalMatches: 0 });
}

/**
 * Computes single-cast theoretical burst damage for baseline comparison.
 */
function computeSingleBurst(ev) {
  const s = ev.skill;
  if ((s.type === 'dash' || s.type === 'shield') && !s.hasDamage) return 0;
  if (s.type === 'summon') return ev.physics.minionDamage * s.summonCount;
  if (s.type === 'tether') return ev.physics.tetherDamage;
  if (s.type === 'dash' || s.type === 'melee') return s.damage * s.dashSegments;
  return s.damage * s.count;
}

/**
 * TAB A: Theoretical Baseline Analysis across all built-in + custom skills.
 * Flags skills >= 25% above category average efficiency OR burst as `op` (🔥 疑似超標),
 * and <= -25% below category average as `weak` (❄ 偏弱).
 */
export function buildBaselineTable(customSkills = []) {
  const store = loadRawStore();
  const seen = new Set();
  const rawList = [];
  for (const sk of [...SKILL_BLUEPRINTS, ...(customSkills || [])]) {
    const clean = sanitizeSkill(sk);
    if (seen.has(clean.skillId)) continue;
    seen.add(clean.skillId);
    rawList.push(clean);
  }

  const rows = rawList.map((sk) => {
    const ev = evaluateSkill(sk);
    const singleBurst = computeSingleBurst(ev);
    const efficiency = ev.totalCost > 0 ? Math.round((ev.theoreticalDps / ev.totalCost) * 1000) / 1000 : 0;
    const live = store.skills[sk.skillId];
    const winRate = live && live.matches >= 3 ? live.wins / live.matches : null;
    return {
      skillId: sk.skillId,
      name: sk.name,
      type: sk.type,
      catLabel: SKILL_CATEGORIES[sk.type]?.categoryTag || sk.type,
      cost: ev.totalCost,
      dps: ev.theoreticalDps,
      burst: singleBurst,
      cooldown: sk.cooldown,
      efficiency,
      winRate,
      status: 'balanced',
      statusLabel: '平衡',
    };
  });

  // Compute per-category average efficiency & burst (excluding pure 0-damage utility skills)
  const catStats = {};
  for (const r of rows) {
    if (!catStats[r.type]) catStats[r.type] = { effSum: 0, burstSum: 0, n: 0 };
    if (r.dps > 0 || r.burst > 0) {
      catStats[r.type].effSum += r.efficiency;
      catStats[r.type].burstSum += r.burst;
      catStats[r.type].n += 1;
    }
  }

  for (const r of rows) {
    const st = catStats[r.type];
    if (!st || st.n < 2 || (r.dps === 0 && r.burst === 0)) {
      r.status = 'utility';
      r.statusLabel = '功能型';
      continue;
    }
    const avgEff = st.effSum / st.n;
    const avgBurst = st.burstSum / st.n;
    const effOver = avgEff > 0 && r.efficiency >= avgEff * 1.25;
    const burstOver = avgBurst > 0 && r.burst >= avgBurst * 1.25;
    const winOver = r.winRate !== null && r.winRate >= 0.68;
    const effUnder = avgEff > 0 && r.efficiency <= avgEff * 0.75 && r.burst <= avgBurst * 0.85;

    if (effOver || burstOver || winOver) {
      r.status = 'op';
      r.statusLabel = '疑似超標';
    } else if (effUnder) {
      r.status = 'weak';
      r.statusLabel = '偏弱';
    } else {
      r.status = 'balanced';
      r.statusLabel = '平衡';
    }
  }

  return rows;
}

/**
 * TAB B: Live Combat Performance & Win-Rate Table (both per-skill and per-category summaries).
 */
export function buildCombatTable() {
  const store = loadRawStore();
  const rows = Object.values(store.skills || {}).map((e) => {
    const matches = e.matches || 0;
    const avgDamage = matches > 0 ? Math.round(e.totalDamage / matches) : 0;
    const winRate = matches > 0 ? Math.round((e.wins / matches) * 1000) / 10 : 0;
    return {
      skillId: e.skillId,
      name: e.name,
      type: e.type,
      catLabel: SKILL_CATEGORIES[e.type]?.categoryTag || e.type,
      matches,
      totalDamage: Math.round(e.totalDamage || 0),
      avgDamage,
      maxHit: Math.round(e.maxHit || 0),
      maxCombo: Math.round(e.maxCombo || 0),
      kills: e.kills || 0,
      winRate,
      status: 'balanced',
      statusLabel: matches === 0 ? '訓練數據' : '正常',
    };
  });

  // Compute average damage across recorded combat skills to flag real-world outliers!
  const combatRows = rows.filter((r) => r.matches > 0);
  const globalAvgDmg = combatRows.length
    ? combatRows.reduce((acc, r) => acc + r.avgDamage, 0) / combatRows.length
    : 0;

  for (const r of combatRows) {
    if ((r.matches >= 2 && r.winRate >= 68) || (globalAvgDmg > 0 && r.avgDamage >= globalAvgDmg * 1.25 && r.avgDamage >= 80)) {
      r.status = 'op';
      r.statusLabel = '疑似超標';
    } else if (r.matches >= 2 && (r.winRate <= 28 || (globalAvgDmg > 0 && r.avgDamage <= globalAvgDmg * 0.65))) {
      r.status = 'weak';
      r.statusLabel = '偏弱';
    }
  }

  // Category aggregation summary
  const catMap = {};
  for (const r of combatRows) {
    if (!catMap[r.type]) {
      catMap[r.type] = { type: r.type, catLabel: r.catLabel, matches: 0, wins: 0, totalDamage: 0, kills: 0 };
    }
    const c = catMap[r.type];
    c.matches += r.matches;
    c.wins += Math.round((r.winRate / 100) * r.matches);
    c.totalDamage += r.totalDamage;
    c.kills += r.kills;
  }
  const categorySummary = Object.values(catMap).map((c) => ({
    ...c,
    avgDamage: c.matches > 0 ? Math.round(c.totalDamage / c.matches) : 0,
    winRate: c.matches > 0 ? Math.round((c.wins / c.matches) * 1000) / 10 : 0,
  }));

  return { rows, categorySummary, totalMatches: store.totalMatches || 0 };
}

/**
 * Exports either Tab A (baseline) or Tab B (combat) rows into a UTF-8 BOM CSV string for Excel / Sheets!
 */
export function exportTelemetryCsv(tab = 'baseline', customSkills = []) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  if (tab === 'combat') {
    const { rows } = buildCombatTable();
    const header = ['技能名稱', '分類', '出戰場次', '累計傷害', '場均傷害', '單擊最高傷', '實測最高連擊', '造成擊殺數', '攜帶勝率(%)', '平衡評級'];
    const lines = [
      header.map(esc).join(','),
      ...rows.map((r) => [r.name, r.catLabel, r.matches, r.totalDamage, r.avgDamage, r.maxHit, r.maxCombo, r.kills, r.winRate, r.statusLabel].map(esc).join(',')),
    ];
    return '\uFEFF' + lines.join('\n');
  }
  const rows = buildBaselineTable(customSkills);
  const header = ['技能名稱', '分類', '消耗點數', '理論DPS', '單次最高爆發', '冷卻時間(s)', '性價比(DPS/點)', '平衡評級'];
  const lines = [
    header.map(esc).join(','),
    ...rows.map((r) => [r.name, r.catLabel, r.cost, r.dps, r.burst, r.cooldown, r.efficiency, r.statusLabel].map(esc).join(',')),
  ];
  return '\uFEFF' + lines.join('\n');
}
