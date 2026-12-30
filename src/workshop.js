// workshop.js — Zero-Scroll Comic Skill Dock, Collapsible Drawer, Ghost Preview, 3-Zone Sliders, Wall-Hit Feedback & Randomizer

import {
  BUDGET_MAX,
  DEFAULT_LOADOUT,
  DEFAULT_MODEL_BY_TYPE,
  DEFAULT_ULTIMATE,
  NEON_COLORS,
  SKILL_BLUEPRINTS,
  SKILL_CATEGORIES,
  SKILL_LIMITS,
  SKILL_MODIFIERS,
  SKILL_SLOT_COUNT,
  SLOT_LABELS,
  STANDARD_FIGHTER_STATS,
  STARTER_LOADOUTS,
  ULTIMATE_CATALOG,
  ULT_LIMITS,
  clamp,
  clampParamToBudget,
  clampUltParamToBudget,
  cloneBuild,
  computeGrenadeFalloff,
  createSkillId,
  describeSkillTags,
  drawSkillProjectile,
  drawStandardFighter,
  drawSummonMinion,
  drawThrownGrenade,
  evaluateSkill,
  evaluateUltimate,
  exportBuildCode,
  findAppearanceForSkill,
  findDuplicateSkillSlots,
  formatSkillKeyMetric,
  getAppearancesForType,
  getMeleeShapeDef,
  getModifierDef,
  getSkillDescription,
  importBuildCode,
  isInsideMeleeShape,
  isSameSkill,
  normalizeSkillName,
  sanitizeCustomPolygon,
  sanitizeSkill,
  sanitizeUltimate,
  validateBuild,
} from './balance.js';
import {
  COMIC_PALETTE,
  drawAnimeGrenade,
  drawAnimeMinion,
  drawAnimeProjectile,
  drawAwakenPillarFx,
  drawComicBeam,
  drawComicChromaticGhost,
  drawComicCrossSlash,
  drawComicDashTrail,
  drawComicDeflectStar,
  drawComicFighterAura,
  drawComicFloatText,
  drawComicFloor,
  drawComicHalftoneTelegraph,
  drawComicHazardZone,
  drawComicIaidoMarks,
  drawComicInstantTp,
  drawComicLineTelegraph,
  drawComicMuzzleFlash,
  drawComicPlasmaMark,
  drawComicScorch,
  drawComicSeriousPunch,
  drawComicShard,
  drawComicShieldWave,
  drawComicShrineZone,
  drawComicSmokePuff,
  drawComicStarburst,
  drawComicTableCrater,
  drawComicThunderDash,
  drawComicTimeStopZone,
  drawComicVortexZone,
  drawCursorCdReject,
  drawBattlefieldDecals,
  drawDecoyCloneFx,
  drawEmbeddedNailsFx,
  drawOilSlickFx,
  drawPlayerComboHud,
  drawRiotWallFx,
  drawRollingWreckingBallFx,
  drawShadowRootFx,
  drawSkillGhostPreview,
  drawSuperArmorAuraFx,
  drawTableFlipWaveFx,
  drawTimeFreezeBrackets,
  getComicPatterns,
  spawnBlastCrater,
  spawnDashSkids,
  spawnPaintSplat,
  spawnShellCasings,
  spawnWaterPuddle,
  spawnWhirlwindScratch,
  updateBattlefieldDecals,
} from './comicFx.js';
import {
  applyBulletChopReward,
  beginMeleeHold,
  computeSweetspotMultiplier,
  grantSantoryuHaki,
  releaseMeleeHold,
  stepMeleeState,
} from './meleeSystem.js';
import {
  detonateClockworkBot,
  detonateShadowClone,
  stepClockworkMinion,
  stepMadDogMinion,
  stepShadowCloneMinion,
} from './summonSpecial.js';
import {
  addNailStack,
  computeSniperLongshotMul,
  createRiotWallEntity,
  isInsideTableFlipCone,
  pointToSegmentDist,
} from './skillSpecials.js';
import {
  applyCameraKick,
  applyMeleeMotion,
  applyTetherCastMotion,
  applyWeaponRecoil,
  getShieldPopScale,
  startDashMotion,
  stepActorMotion,
  stepCameraKick,
  triggerShieldHitFlash,
  triggerShieldPop,
} from './motion.js';
import { GAME_CONFIG } from './config.js';
import { categoryIconHtml, iconHtml, skillIconHtml } from './icons.js';
import { getScreenShakeScale } from './settings.js';
import { SKILL_CHROMAS, resolveChromaColor, sanitizeChroma } from './chroma.js';
import {
  buildBaselineTable,
  buildCombatTable,
  clearTelemetry,
  exportTelemetryCsv,
  recordPracticeHit,
} from './telemetry.js';
import {
  drawUltAwakenAura,
  renderUltimateGroundLayer,
  renderUltimateOverlay,
  renderUltimateTelegraphLayer,
  renderUltimateTopLayer,
  stepActiveUltimates,
  triggerUltimateCast,
} from './ultimates.js';
import { CustomSkillModalController } from './customSkillModal.js';
import { MAP_CATALOG } from './maps.js';
import { AI_DIFFICULTIES, generateLegalRandomSkill } from './bot.js';
import { drawAvatar, drawAvatarFighter, loadPlayerAvatar, sanitizeAvatar, savePlayerAvatar } from './avatar.js';
import {
  drawHakiPips,
  drawMeleeChargeOverlay,
  drawMeleeClashFx,
  drawMeleeSlashFx,
  drawOdmZipFx,
  drawShadowBindHitFx,
  drawSoulBindLink,
  drawSwapClapFx,
  drawSwordWaveProjectile,
  drawTetherChain,
} from './stierFx.js';
import {
  KO_WORD_STYLES,
  OUTLINE_STYLES,
  deleteLoadoutPreset,
  getRankForWins,
  getSelectedOutlineColor,
  loadLoadoutPresets,
  loadProfile,
  saveCurrentBuildAsPreset,
  saveProfile,
} from './profile.js';
import {
  ANIME_BOSSES,
  getSkillLockReason,
  getUltimateLockReason,
  isSkillUnlocked,
  isUltimateUnlocked,
  toggleSandboxUnlockAll,
} from './bosses.js';
import { getSkillKeyLabel, matchesActionEvent } from './settings.js';
import { audio } from './audio.js';
import { net } from './net.js';

const STORAGE_KEY_CUSTOM_SKILLS = 'neon_forge_custom_skills_v1';

const SKILL_SEG_COLORS = [
  { key: 'damage', color: '#FF1E6E', label: '傷害' },
  { key: 'size', color: '#00D4FF', label: '範圍/血量' },
  { key: 'speedRange', color: '#1D5BFF', label: '距離/持續' },
  { key: 'cooldown', color: '#FFE600', label: '冷卻' },
  { key: 'count', color: '#B8FF00', label: '數量/段數' },
  { key: 'synergy', color: '#FF6B00', label: '協同懲罰' },
  { key: 'modifier', color: '#9B4DFF', label: '改造詞綴' },
];

export class WorkshopController {
  constructor(onLaunchLocal, onLaunchOnline, onReturnTitle, onOpenAvatar, onOpenSettings) {
    this.onLaunchLocal = onLaunchLocal;
    this.onLaunchOnline = onLaunchOnline;
    this.onReturnTitle = onReturnTitle;
    this.onOpenAvatar = onOpenAvatar;
    this.onOpenSettings = onOpenSettings;
    this.playerAvatar = loadPlayerAvatar();
    this.build = cloneBuild(DEFAULT_LOADOUT);
    this.mode = '1v1';
    this.activeSlot = 0;
    this.hardLock = true;
    this.dockMode = 'pro'; // 'starter' | 'pro'
    this.drawerCollapsed = false;
    this.dummyKeys = new Set();
    this.teleState = { tab: 'baseline', cat: 'all', sortKey: 'efficiency', sortDir: -1 };
    this.dummyShootBack = false;
    this.dummyShootTimer = 1.6;
    this.dummyMoveMode = false;
    this.lockFlashTimer = 0;
    this.lockFlashMsg = '';
    this.highestCostHintParam = null;
    this.highestCostHintTimer = 0;
    this.toastTimer = null;
    this.savedCustomSkills = this.loadSavedSkills();
    this.favoriteSkillIds = this.loadFavoriteSkills();
    this.loadoutPresets = loadLoadoutPresets();
    this.battleOptions = {
      mapId: 'arena',
      aiDifficulty: 'standard',
      bo3: false,
    };
    this.bo3OnBuildChange = null;
    this.libActiveTab = 'skills';
    this.libState = {
      targetSlot: 0,
      query: '',
      category: 'all',
      source: 'all',
      traits: new Set(),
      tagFilter: null,
      sort: 'default',
    };

    // Ghost Preview state while dragging skill sliders
    this.ghostPreview = { active: false, alpha: 0 };

    this.loadoutStageEl = document.getElementById('loadout-stage');
    this.stageEl = document.getElementById('practice-stage');
    this.dummyCanvas = document.getElementById('dummy-canvas');
    this.dummyCtx = this.dummyCanvas.getContext('2d');
    this.stageW = 890;
    this.stageH = 668;
    this.dummyMouse = { x: 600, y: 270 };
    this.dummyState = this.createInitialDummyState();
    this.rafId = null;
    this.lastTime = 0;
    this.isPaused = false;

    this.bindElements();
    this.customSkillModal = new CustomSkillModalController({
      getActiveSkill: () => this.build.skills[this.activeSlot],
      getActiveSlot: () => this.activeSlot,
      getPlayerAvatar: () => this.playerAvatar,
      getSavedCustomSkills: () => this.savedCustomSkills,
      getElapsed: () => this.dummyState?.elapsed || 0.6,
      findEquippedSlot: (skill, ignoreSlot) => this.findEquippedSlot(skill, ignoreSlot),
      triggerDuplicateBlock: (slotIdx, msg) => this.triggerDuplicateBlock(slotIdx, msg),
      onEquipSlot: (slotIdx, skill) => {
        this.build.skills[slotIdx] = skill;
        this.activeSlot = slotIdx;
        this.editingUltimate = false;
        this.syncDummyCharges();
        this.renderAll();
      },
      onSaveCustomSkill: (skill) => {
        this.savedCustomSkills.unshift(skill);
        this.saveCustomSkillsToStorage();
      },
      onQuickEquipBlueprint: (skill) => this.equipSkillToSlot(this.activeSlot, skill),
    });
    this.resizePracticeCanvas();
    this.bindEvents();
    this.bindNetworkEvents();
    this.syncDummyCharges();
    this.renderProfileBadges();
    this.renderBattleOptsLabel();
    this.renderAll();
    this.startDummyLoop();
  }

  setAvatar(avatar) {
    this.playerAvatar = sanitizeAvatar(avatar);
  }

  loadSavedSkills() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CUSTOM_SKILLS);
      const arr = JSON.parse(raw || '[]');
      if (!Array.isArray(arr)) return [];
      return arr.map((sk) => {
        const clean = sanitizeSkill({ ...sk, source: 'custom' });
        if (!sk?.skillId) clean.skillId = createSkillId('custom');
        return clean;
      });
    } catch {
      return [];
    }
  }

  loadFavoriteSkills() {
    try {
      const raw = JSON.parse(localStorage.getItem('scrap_brawl_fav_skills_v1') || '[]');
      return new Set(Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : []);
    } catch {
      return new Set();
    }
  }

  saveFavoriteSkills() {
    try {
      localStorage.setItem('scrap_brawl_fav_skills_v1', JSON.stringify([...this.favoriteSkillIds]));
    } catch {}
  }

  toggleFavoriteSkill(skillId) {
    if (!skillId) return;
    if (this.favoriteSkillIds.has(skillId)) this.favoriteSkillIds.delete(skillId);
    else this.favoriteSkillIds.add(skillId);
    this.saveFavoriteSkills();
    audio.playUiClick();
    this.renderSkillLibrary();
  }

  showLibTooltip(anchorEl, title, desc) {
    const tip = this.el.libSkillTooltip;
    if (!tip || !anchorEl) return;
    tip.innerHTML = `<div class="lib-tip-title">${title}</div><div class="lib-tip-body">${desc}</div>`;
    tip.classList.remove('hidden');
    const aRect = anchorEl.getBoundingClientRect();
    const tRect = tip.getBoundingClientRect();
    const pad = 12;
    let left = aRect.left + aRect.width / 2 - tRect.width / 2;
    left = clamp(left, pad, Math.max(pad, window.innerWidth - tRect.width - pad));
    let top = aRect.top - tRect.height - 8;
    if (top < pad) {
      top = aRect.bottom + 8;
    }
    if (top + tRect.height > window.innerHeight - pad) {
      top = Math.max(pad, window.innerHeight - tRect.height - pad);
    }
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  hideLibTooltip() {
    this.el.libSkillTooltip?.classList.add('hidden');
  }

  syncSoundButton() {
    const sfxSvg = iconHtml(audio.enabled ? 'sound' : 'mute', 15);
    const sfxSvgLg = iconHtml(audio.enabled ? 'sound' : 'mute', 18);
    if (this.el?.btnSound) {
      this.el.btnSound.innerHTML = sfxSvg;
      this.el.btnSound.classList.toggle('muted', !audio.enabled);
    }
    const titleBtn = document.getElementById('btn-title-sound');
    if (titleBtn) {
      titleBtn.innerHTML = sfxSvgLg;
      titleBtn.classList.toggle('muted', !audio.enabled);
    }
    const bgmSvg = iconHtml(audio.bgmEnabled ? 'music' : 'mute', 15);
    const bgmSvgLg = iconHtml(audio.bgmEnabled ? 'music' : 'mute', 18);
    if (this.el?.btnBgm) {
      this.el.btnBgm.innerHTML = bgmSvg;
      this.el.btnBgm.classList.toggle('muted', !audio.bgmEnabled);
    }
    const titleBgm = document.getElementById('btn-title-bgm');
    if (titleBgm) {
      titleBgm.innerHTML = bgmSvgLg;
      titleBgm.classList.toggle('muted', !audio.bgmEnabled);
    }
  }

  findEquippedSlot(skill, excludeSlot = -1) {
    for (let i = 0; i < SKILL_SLOT_COUNT; i++) {
      if (i === excludeSlot) continue;
      if (isSameSkill(this.build.skills[i], skill)) return i;
    }
    return -1;
  }

  triggerDuplicateBlock(conflictSlot, message) {
    audio.playWarning();
    const slotsToShake = [this.activeSlot];
    if (typeof conflictSlot === 'number' && conflictSlot >= 0 && conflictSlot < SKILL_SLOT_COUNT) {
      slotsToShake.push(conflictSlot);
    }
    slotsToShake.forEach((idx) => {
      const card = this.el.slotCards[idx];
      if (!card) return;
      card.classList.remove('slot-dup-shake');
      void card.offsetWidth;
      card.classList.add('slot-dup-shake');
      setTimeout(() => card.classList.remove('slot-dup-shake'), 320);
    });
    const text = message || '不可攜帶重複技能！';
    this.showBudgetLockNotice(text);
    this.showToast(text);
  }

  equipSkillToSlot(targetSlot, skill, { closeLib = false, silentToast = false } = {}) {
    const conflict = this.findEquippedSlot(skill, targetSlot);
    if (conflict !== -1) {
      this.activeSlot = targetSlot;
      this.triggerDuplicateBlock(
        conflict,
        `不可攜帶重複技能！「${skill.name}」已裝備於 ${SLOT_LABELS[conflict]}`
      );
      return false;
    }
    audio.playUiClick();
    this.build.skills[targetSlot] = cloneBuild(sanitizeSkill(skill));
    this.activeSlot = targetSlot;
    this.lockFlashTimer = 0;
    this.lockFlashMsg = '';
    this.highestCostHintParam = null;
    this.ghostPreview.alpha = 0.85;
    this.syncDummyCharges();
    this.renderAll();
    this.bo3OnBuildChange?.(this.build);
    if (!this.el.libModal.classList.contains('hidden')) {
      if (closeLib) this.el.libModal.classList.add('hidden');
      else this.renderSkillLibrary();
    }
    if (!silentToast) {
      this.showToast(`已將「${skill.name}」裝備至 ${SLOT_LABELS[targetSlot]}`);
    }
    return true;
  }

  swapSkillSlots(slotA, slotB) {
    if (slotA === slotB || slotA < 0 || slotB < 0) return;
    const tmp = this.build.skills[slotA];
    this.build.skills[slotA] = this.build.skills[slotB];
    this.build.skills[slotB] = tmp;
    this.activeSlot = slotA;
    audio.playSlotRoll();
    this.syncDummyCharges();
    this.renderAll();
    this.bo3OnBuildChange?.(this.build);
    if (!this.el.libModal.classList.contains('hidden')) {
      this.renderSkillLibrary();
    }
    this.showToast(`⇄ 已將 ${SLOT_LABELS[slotA]} 與 ${SLOT_LABELS[slotB]} 互換！`);
  }

  saveCustomSkillsToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY_CUSTOM_SKILLS, JSON.stringify(this.savedCustomSkills.slice(0, 24)));
    } catch {}
  }

  getHomePositions() {
    return {
      playerHome: { x: Math.round(this.stageW * 0.27), y: Math.round(this.stageH * 0.56) },
      dummyHome: { x: Math.round(this.stageW * 0.72), y: Math.round(this.stageH * 0.42) },
    };
  }

  createInitialDummyState() {
    const { playerHome, dummyHome } = this.getHomePositions();
    return {
      playerHome,
      player: {
        x: playerHome.x,
        y: playerHome.y,
        angle: -0.25,
        squashX: 1,
        squashY: 1,
        moving: false,
        walkPhase: 0,
        cooldowns: [0, 0, 0],
        charges: [1, 1, 1],
        comboTimers: [0, 0, 0],
        segDelays: [0, 0, 0],
        shieldHp: 0,
        shieldTimer: 0,
        shieldModifier: 'none',
        shieldFxStyle: '',
        shieldChroma: null,
        dodgeInvuln: 0,
        ultEnergy: 100,
        awakenTimer: 0,
        awakenDmgMul: 1,
        expr: 'idle',
        exprTimer: 0,
      },
      dummyHome,
      dummy: { x: dummyHome.x, y: dummyHome.y, vx: 0, vy: 0, hp: 500, maxHp: 500, radius: 28, flash: 0, hitScale: 1, idleTime: 0, markTimer: 0, markType: null, rootTimer: 0, nailData: null },
      projectiles: [],
      tethers: [],
      soulBinds: [],
      grenades: [],
      riotWalls: [],
      decoys: [],
      oilSlicks: [],
      rollingBalls: [],
      hazardZones: [],
      vortexZones: [],
      timeStops: [],
      iaidoMarks: [],
      ultBeams: [],
      ultDomains: [],
      ultMeteors: [],
      ultTelegraphs: [],
      ultCutIn: null,
      telegraphs: [],
      minions: [],
      slashes: [],
      scorchMarks: [],
      decals: [],
      muzzleFlashes: [],
      afterimages: [],
      particles: [],
      floatTexts: [],
      cursorReject: null,
      playerCombo: { count: 0, maxCount: 0, timer: 0, maxTimer: 3.0, pop: 0 },
      damageLog: [],
      maxHit: 0,
      shake: 0,
      shakeDirX: 0,
      shakeDirY: 0,
      elapsed: 0,
    };
  }

  resizePracticeCanvas() {
    const rect = this.stageEl.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(320, Math.round(rect.height));
    if (this.dummyCanvas.width !== w || this.dummyCanvas.height !== h) {
      this.dummyCanvas.width = w;
      this.dummyCanvas.height = h;
      this.stageW = w;
      this.stageH = h;
      const { playerHome, dummyHome } = this.getHomePositions();
      this.dummyState.playerHome = playerHome;
      this.dummyState.dummyHome = dummyHome;
      this.dummyState.player.x = playerHome.x;
      this.dummyState.player.y = playerHome.y;
      this.dummyState.dummy.x = dummyHome.x;
      this.dummyState.dummy.y = dummyHome.y;
      this.dummyMouse = { x: dummyHome.x, y: dummyHome.y };
    }
  }

  syncDummyCharges() {
    const p = this.dummyState.player;
    for (let slot = 0; slot < SKILL_SLOT_COUNT; slot++) {
      const sk = this.build.skills[slot];
      const maxSeg = sk.type === 'dash' || sk.type === 'melee' ? sk.dashSegments : 1;
      p.charges[slot] = maxSeg;
      p.cooldowns[slot] = 0;
      p.comboTimers[slot] = 0;
      p.segDelays[slot] = 0;
    }
  }

  showToast(message) {
    const el = this.el.comicToast;
    el.textContent = message;
    el.classList.remove('hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  /**
   * Called when player clicks "偷學對手配點" on post-match result card!
   * Strictly re-validates through balance.js before applying.
   */
  applyStolenBuild(rawBuild) {
    const check = validateBuild(rawBuild);
    if (!check.valid) {
      audio.playWarning();
      this.showToast(`無法套用：${check.reason}`);
      return;
    }
    this.build = cloneBuild(check.build);
    this.build.name = '偷學配裝';
    this.build.accent = COMIC_PALETTE.playerBlue;
    this.activeSlot = 0;
    this.lockFlashTimer = 0;
    this.lockFlashMsg = '';
    this.syncDummyCharges();
    this.renderAll();
    this.showToast('已複製對手配點！立即在右側試打體驗');
    audio.playSlotRoll();
  }

  bindElements() {
    this.el = {
      btnBrandHome: document.getElementById('btn-brand-home'),
      btnRankBadge: document.getElementById('btn-rank-badge'),
      rankBadgeIcon: document.getElementById('rank-badge-icon'),
      rankBadgeName: document.getElementById('rank-badge-name'),
      rankBadgeStreak: document.getElementById('rank-badge-streak'),
      titleRankPill: document.getElementById('title-rank-pill'),
      btnOpenAvatar: document.getElementById('btn-open-avatar'),
      btnAnimePresets: document.getElementById('btn-anime-presets'),
      btnBossDojo: document.getElementById('btn-boss-dojo'),
      btnTelemetry: document.getElementById('btn-telemetry'),
      telemetryModal: document.getElementById('telemetry-modal'),
      btnCloseTelemetry: document.getElementById('btn-close-telemetry'),
      tabTeleBaseline: document.getElementById('tab-tele-baseline'),
      tabTeleCombat: document.getElementById('tab-tele-combat'),
      teleCatPills: document.querySelectorAll('#tele-cat-pills .lib-pill'),
      teleCatSummary: document.getElementById('tele-cat-summary'),
      teleThead: document.getElementById('tele-thead'),
      teleTbody: document.getElementById('tele-tbody'),
      teleMatchCount: document.getElementById('tele-match-count'),
      btnTeleCsv: document.getElementById('btn-tele-csv'),
      btnTeleClear: document.getElementById('btn-tele-clear'),
      dockModeStrip: document.getElementById('dock-mode-strip'),
      btnModeStarter: document.getElementById('btn-mode-starter'),
      btnModePro: document.getElementById('btn-mode-pro'),
      btnResetSkill: document.getElementById('btn-reset-skill'),
      starterLoadoutsPanel: document.getElementById('starter-loadouts-panel'),
      starterLoadoutList: document.getElementById('starter-loadout-list'),
      skillDockEl: document.getElementById('skill-dock'),
      bossDojoModal: document.getElementById('boss-dojo-modal'),
      btnCloseBossDojo: document.getElementById('btn-close-boss-dojo'),
      bossDojoGrid: document.getElementById('boss-dojo-grid'),
      bossDojoSub: document.getElementById('boss-dojo-sub'),
      btnSandboxUnlock: document.getElementById('btn-sandbox-unlock'),
      btnSkillLibrary: document.getElementById('btn-skill-library'),
      btnCustomSkill: document.getElementById('btn-custom-skill'),
      btnRandomFun: document.getElementById('btn-random-fun'),
      btnSaveToLib: document.getElementById('btn-save-to-lib'),
      btnToggleDrawer: document.getElementById('btn-toggle-drawer'),
      modeOpts: document.querySelectorAll('.mode-opt'),
      btnBattleOpts: document.getElementById('btn-battle-opts'),
      battleOptsPopover: document.getElementById('battle-opts-popover'),
      optMapPills: document.querySelectorAll('#opt-map-pills .bopt-pill'),
      optDiffPills: document.querySelectorAll('#opt-diff-pills .bopt-pill'),
      optFormatPills: document.querySelectorAll('#opt-format-pills .bopt-pill'),
      optObjectivePills: document.querySelectorAll('#opt-objective-pills .bopt-pill'),
      btnPlay: document.getElementById('btn-play'),
      btnBgm: document.getElementById('btn-bgm'),
      btnSound: document.getElementById('btn-sound'),
      btnSettings: document.getElementById('btn-settings'),
      btnCodeModal: document.getElementById('btn-code-modal'),
      comicToast: document.getElementById('comic-toast'),
      skillModPills: document.getElementById('skill-mod-pills'),

      slotCards: document.querySelectorAll('.ability-card[data-slot="0"], .ability-card[data-slot="1"], .ability-card[data-slot="2"]'),
      slotUltCard: document.getElementById('slot-ult-card'),
      slotUltCost: document.getElementById('slot-ult-cost'),
      slotUltIcon: document.getElementById('slot-ult-icon'),
      slotUltName: document.getElementById('slot-ult-name'),
      skillModStrip: document.getElementById('skill-mod-strip'),
      skillSlidersWrap: document.getElementById('skill-sliders'),
      dockFooterTop: document.getElementById('dock-footer-top'),
      ultEditorPanel: document.getElementById('ult-editor-panel'),
      ultDescText: document.getElementById('ult-desc-text'),
      ultLabels: {
        power: document.getElementById('ult-label-power'),
        scale: document.getElementById('ult-label-scale'),
        duration: document.getElementById('ult-label-duration'),
        chargeSpeed: document.getElementById('ult-label-chargeSpeed'),
      },
      ultSliders: {
        power: document.getElementById('ult-slider-power'),
        scale: document.getElementById('ult-slider-scale'),
        duration: document.getElementById('ult-slider-duration'),
        chargeSpeed: document.getElementById('ult-slider-chargeSpeed'),
      },
      ultVals: {
        power: document.getElementById('ult-val-power'),
        scale: document.getElementById('ult-val-scale'),
        duration: document.getElementById('ult-val-duration'),
        chargeSpeed: document.getElementById('ult-val-chargeSpeed'),
      },
      ultCosts: {
        power: document.getElementById('ult-cost-power'),
        scale: document.getElementById('ult-cost-scale'),
        duration: document.getElementById('ult-cost-duration'),
        chargeSpeed: document.getElementById('ult-cost-chargeSpeed'),
      },
      stageAbUlt: document.getElementById('stage-ab-ult'),
      stageAbNameUlt: document.getElementById('stage-ab-name-ult'),
      stageAbStatusUlt: document.getElementById('stage-ab-status-ult'),
      slotSwapChips: document.querySelectorAll('.ab-swap-chip'),
      slotCats: [0, 1, 2].map((i) => document.getElementById(`slot${i}-cat`)),
      slotCosts: [0, 1, 2].map((i) => document.getElementById(`slot${i}-cost`)),
      slotIcons: [0, 1, 2].map((i) => document.getElementById(`slot${i}-icon`)),
      slotNames: [0, 1, 2].map((i) => document.getElementById(`slot${i}-name`)),

      // Skill Library & Quick Filter Modal + 3-Skill Presets Tab
      libModal: document.getElementById('skill-library-modal'),
      btnCloseLibModal: document.getElementById('btn-close-lib-modal'),
      tabLibSkills: document.getElementById('tab-lib-skills'),
      tabLibPresets: document.getElementById('tab-lib-presets'),
      libSkillsPanel: document.getElementById('lib-skills-panel'),
      libPresetsPanel: document.getElementById('lib-presets-panel'),
      presetNameInput: document.getElementById('preset-name-input'),
      btnSavePreset: document.getElementById('btn-save-preset'),
      presetFeedback: document.getElementById('preset-feedback'),
      libPresetGrid: document.getElementById('lib-preset-grid'),
      libSlotTabs: document.querySelectorAll('#lib-slot-tabs .lib-slot-tab'),
      libSlotNames: [0, 1, 2].map((i) => document.getElementById(`lib-slot-name-${i}`)),
      libSlotPts: [0, 1, 2].map((i) => document.getElementById(`lib-slot-pts-${i}`)),
      libSlotNameUlt: document.getElementById('lib-slot-name-ult'),
      libSlotPtsUlt: document.getElementById('lib-slot-pts-ult'),
      libToolbar: document.getElementById('lib-toolbar'),
      libSearchInput: document.getElementById('lib-search-input'),
      libSearchClear: document.getElementById('lib-search-clear'),
      libActiveTagChip: document.getElementById('lib-active-tag-chip'),
      libFavFilterBtn: document.getElementById('lib-fav-filter-btn'),
      libCatPills: document.querySelectorAll('#lib-cat-pills .lib-pill'),
      libSourcePills: document.querySelectorAll('#lib-source-pills .lib-mini-pill'),
      libTraitPills: document.querySelectorAll('#lib-trait-pills .lib-mini-pill'),
      libSortSelect: document.getElementById('lib-sort-select'),
      libMetaBar: document.getElementById('lib-meta-bar'),
      libRuleNote: document.getElementById('lib-rule-note'),
      libResultCount: document.getElementById('lib-result-count'),
      libCardGrid: document.getElementById('lib-card-grid'),
      libSkillTooltip: document.getElementById('lib-skill-tooltip'),

      // Rank & Unlocks Modal
      rankModal: document.getElementById('rank-modal'),
      btnCloseRankModal: document.getElementById('btn-close-rank-modal'),
      rankHeroBox: document.getElementById('rank-hero-box'),
      rankStatsRow: document.getElementById('rank-stats-row'),
      rankKoPills: document.getElementById('rank-ko-pills'),
      rankOutlinePills: document.getElementById('rank-outline-pills'),

      // Friend Room Party Rules
      roomRuleRandom: document.getElementById('room-rule-random'),
      roomRuleUrf: document.getElementById('room-rule-urf'),
      roomRuleNoSummon: document.getElementById('room-rule-nosummon'),
      roomMaxPlayers: document.getElementById('room-max-players'),
      roomMapSelect: document.getElementById('room-map-select'),
      roomLobbyStatus: document.getElementById('room-lobby-status'),
      btnCopyInvite: document.getElementById('btn-copy-invite'),
      btnRoomStartNow: document.getElementById('btn-room-start-now'),

      budgetCard: document.getElementById('budget-card'),
      budgetUsedText: document.getElementById('budget-used-text'),
      skillDpsText: document.getElementById('skill-dps-text'),
      skillWindupPill: document.getElementById('skill-windup-pill'),
      skillStackedBar: document.getElementById('skill-stacked-bar'),
      budgetWarning: document.getElementById('budget-warning'),

      skillSpecialBar: document.getElementById('skill-special-bar'),
      specialDamageGroup: document.getElementById('special-damage-group'),
      specialDamageLabel: document.getElementById('special-damage-label'),
      btnDmgOff: document.getElementById('btn-dmg-off'),
      btnDmgOn: document.getElementById('btn-dmg-on'),
      specialSegmentsGroup: document.getElementById('special-segments-group'),
      dashSegmentBtns: document.querySelectorAll('#dash-segment-btns .seg-opt'),
      costDashSegments: document.getElementById('cost-dashSegments'),
      specialSummonGroup: document.getElementById('special-summon-group'),
      summonCountBtns: document.querySelectorAll('#summon-count-btns .seg-opt'),
      costSummonCount: document.getElementById('cost-summonCount'),
      specialMeleeShapeGroup: document.getElementById('special-melee-shape-group'),
      meleeShapeBtns: document.querySelectorAll('#melee-shape-btns .seg-opt'),
      costMeleeShape: document.getElementById('cost-meleeShape'),

      rows: {
        damage: document.getElementById('row-damage'),
        size: document.getElementById('row-size'),
        speedRange: document.getElementById('row-speedRange'),
        cooldown: document.getElementById('row-cooldown'),
        count: document.getElementById('row-count'),
      },
      zones: {
        damage: document.getElementById('zones-damage'),
        size: document.getElementById('zones-size'),
        speedRange: document.getElementById('zones-speedRange'),
        cooldown: document.getElementById('zones-cooldown'),
        count: document.getElementById('zones-count'),
      },
      ticks: {
        damage: document.getElementById('tick-damage'),
        size: document.getElementById('tick-size'),
        speedRange: document.getElementById('tick-speedRange'),
        cooldown: document.getElementById('tick-cooldown'),
        count: document.getElementById('tick-count'),
      },
      labels: {
        damage: document.getElementById('label-damage'),
        size: document.getElementById('label-size'),
        speedRange: document.getElementById('label-speedRange'),
        cooldown: document.getElementById('label-cooldown'),
        count: document.getElementById('label-count'),
      },
      sliders: {
        damage: document.getElementById('slider-damage'),
        size: document.getElementById('slider-size'),
        speedRange: document.getElementById('slider-speedRange'),
        cooldown: document.getElementById('slider-cooldown'),
        count: document.getElementById('slider-count'),
      },
      vals: {
        damage: document.getElementById('val-damage'),
        size: document.getElementById('val-size'),
        speedRange: document.getElementById('val-speedRange'),
        cooldown: document.getElementById('val-cooldown'),
        count: document.getElementById('val-count'),
      },
      costs: {
        damage: document.getElementById('cost-damage'),
        size: document.getElementById('cost-size'),
        speedRange: document.getElementById('cost-speedRange'),
        cooldown: document.getElementById('cost-cooldown'),
        count: document.getElementById('cost-count'),
      },

      skillNameInput: document.getElementById('skill-name-input'),
      skillColorSwatches: document.getElementById('skill-color-swatches'),
      toggleHardLock: document.getElementById('toggle-hard-lock'),

      btnResetDummy: document.getElementById('btn-reset-dummy'),
      btnDummyShoot: document.getElementById('btn-dummy-shoot'),
      btnDummyMove: document.getElementById('btn-dummy-move'),
      dummyLiveDps: document.getElementById('dummy-live-dps'),
      dummyMaxHit: document.getElementById('dummy-max-hit'),
      stageAbItems: [0, 1, 2].map((i) => document.getElementById(`stage-ab-${i}`)),
      stageAbNames: [0, 1, 2].map((i) => document.getElementById(`stage-ab-name-${i}`)),
      stageAbStatuses: [0, 1, 2].map((i) => document.getElementById(`stage-ab-status-${i}`)),

      roomModal: document.getElementById('room-modal'),
      btnCloseRoomModal: document.getElementById('btn-close-room-modal'),
      btnCreateRoom: document.getElementById('btn-create-room'),
      roomCodeDisplay: document.getElementById('room-code-display'),
      roomCodeValue: document.getElementById('room-code-value'),
      roomCodeInput: document.getElementById('room-code-input'),
      btnJoinRoom: document.getElementById('btn-join-room'),
      roomRuleKoth: document.getElementById('room-rule-koth'),
      roomRoster: document.getElementById('room-roster'),
      roomFeedback: document.getElementById('room-feedback'),

      codeModal: document.getElementById('code-modal'),
      btnCloseCodeModal: document.getElementById('btn-close-code-modal'),
      codeTextarea: document.getElementById('code-textarea'),
      codeFeedback: document.getElementById('code-feedback'),
      btnCopyCode: document.getElementById('btn-copy-code'),
      btnImportCode: document.getElementById('btn-import-code'),
    };
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resizePracticeCanvas());

    // Collapsible Workshop Drawer (200ms smooth transition + side ear-tab handle)
    this.el.btnToggleDrawer.addEventListener('click', () => {
      audio.playUiClick();
      this.drawerCollapsed = !this.drawerCollapsed;
      this.loadoutStageEl.classList.toggle('drawer-collapsed', this.drawerCollapsed);
      this.el.btnToggleDrawer.innerHTML = this.drawerCollapsed
        ? iconHtml('chevronRight', 14)
        : iconHtml('chevronLeft', 14);
      this.el.btnToggleDrawer.title = this.drawerCollapsed ? '展開工坊' : '收合工坊';
      [60, 140, 220].forEach((ms) => setTimeout(() => this.resizePracticeCanvas(), ms));
    });

    this.el.btnBrandHome?.addEventListener('click', () => {
      audio.playUiClick();
      this.onReturnTitle?.();
    });

    this.el.btnRankBadge?.addEventListener('click', () => {
      audio.playUiClick();
      this.openRankModal();
    });
    this.el.btnCloseRankModal?.addEventListener('click', () => this.el.rankModal.classList.add('hidden'));
    this.el.rankModal?.addEventListener('click', (e) => {
      if (e.target === this.el.rankModal) this.el.rankModal.classList.add('hidden');
    });

    // Battle Options Popover (Map / AI Difficulty / BO3 Format)
    this.el.btnBattleOpts?.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.playUiClick();
      this.el.battleOptsPopover.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!this.el.battleOptsPopover.classList.contains('hidden') && !e.target.closest('.battle-opts-anchor')) {
        this.el.battleOptsPopover.classList.add('hidden');
      }
    });
    this.el.optMapPills.forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playUiClick();
        this.battleOptions.mapId = btn.dataset.map;
        this.el.optMapPills.forEach((b) => b.classList.toggle('active', b.dataset.map === this.battleOptions.mapId));
        this.renderBattleOptsLabel();
      });
    });
    this.el.optDiffPills.forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playUiClick();
        this.battleOptions.aiDifficulty = btn.dataset.diff;
        this.el.optDiffPills.forEach((b) => b.classList.toggle('active', b.dataset.diff === this.battleOptions.aiDifficulty));
        this.renderBattleOptsLabel();
      });
    });
    this.el.optFormatPills.forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playUiClick();
        this.battleOptions.bo3 = btn.dataset.format === 'bo3';
        this.el.optFormatPills.forEach((b) => b.classList.toggle('active', b.dataset.format === (this.battleOptions.bo3 ? 'bo3' : 'bo1')));
        this.renderBattleOptsLabel();
      });
    });
    this.el.optObjectivePills?.forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playUiClick();
        this.battleOptions.objective = btn.dataset.obj === 'koth' ? 'koth' : 'deathmatch';
        this.el.optObjectivePills.forEach((b) => b.classList.toggle('active', b.dataset.obj === (this.battleOptions.objective || 'deathmatch')));
        this.renderBattleOptsLabel();
      });
    });

    this.el.btnOpenAvatar?.addEventListener('click', () => {
      audio.playUiClick();
      this.onOpenAvatar?.();
    });

    this.el.btnAnimePresets?.addEventListener('click', () => {
      audio.playUiClick();
      this.bo3OnBuildChange = null;
      this.openSkillLibrary(this.activeSlot, 'presets');
    });

    this.el.btnTelemetry?.addEventListener('click', () => {
      audio.playUiClick();
      this.openTelemetryModal('baseline');
    });
    this.el.btnCloseTelemetry?.addEventListener('click', () => this.el.telemetryModal?.classList.add('hidden'));
    this.el.telemetryModal?.addEventListener('click', (e) => {
      if (e.target === this.el.telemetryModal) this.el.telemetryModal.classList.add('hidden');
    });
    this.el.tabTeleBaseline?.addEventListener('click', () => {
      audio.playUiClick();
      this.teleState.tab = 'baseline';
      this.teleState.sortKey = 'efficiency';
      this.teleState.sortDir = -1;
      this.renderTelemetryModal();
    });
    this.el.tabTeleCombat?.addEventListener('click', () => {
      audio.playUiClick();
      this.teleState.tab = 'combat';
      this.teleState.sortKey = 'avgDamage';
      this.teleState.sortDir = -1;
      this.renderTelemetryModal();
    });
    this.el.teleCatPills?.forEach((pill) => {
      pill.addEventListener('click', () => {
        audio.playUiClick();
        this.teleState.cat = pill.dataset.tcat || 'all';
        this.renderTelemetryModal();
      });
    });
    this.el.btnTeleCsv?.addEventListener('click', () => {
      audio.playUiClick();
      this.downloadTelemetryCsv();
    });
    this.el.btnTeleClear?.addEventListener('click', () => {
      audio.playUiClick();
      clearTelemetry();
      this.renderTelemetryModal();
      this.showToast('已清空實戰與訓練場傷害統計數據！');
    });

    // Beginner Starter Mode vs Pro Tuning Switch + 1-Click Reset Active Skill
    this.el.btnModeStarter?.addEventListener('click', (e) => {
      audio.playUiClick();
      this.dockMode = 'starter';
      this.editingUltimate = false;
      e.currentTarget.blur();
      this.renderSkillDock();
    });
    this.el.btnModePro?.addEventListener('click', (e) => {
      audio.playUiClick();
      this.dockMode = 'pro';
      e.currentTarget.blur();
      this.renderSkillDock();
    });
    this.el.btnResetSkill?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.resetActiveSkillToDefault();
    });

    // Auto-blur non-text dock controls so Space / WASD NEVER get swallowed by buttons or sliders!
    const blurDockTarget = (e) => {
      const ctrl = e.target?.closest?.('button, input[type="range"], input[type="checkbox"], [role="button"]');
      if (ctrl && typeof ctrl.blur === 'function') {
        setTimeout(() => ctrl.blur(), 0);
      }
    };
    this.el.skillDockEl?.addEventListener('click', blurDockTarget);
    this.el.skillDockEl?.addEventListener('pointerup', blurDockTarget);
    this.el.skillDockEl?.addEventListener('change', blurDockTarget);
    this.el.btnToggleDrawer?.addEventListener('click', () => this.el.btnToggleDrawer.blur());
    this.el.btnResetDummy?.addEventListener('click', () => this.el.btnResetDummy.blur());
    this.el.btnDummyShoot?.addEventListener('click', () => this.el.btnDummyShoot.blur());
    this.el.btnDummyMove?.addEventListener('click', () => this.el.btnDummyMove.blur());
    this.el.btnCloseBossDojo?.addEventListener('click', () => this.el.bossDojoModal?.classList.add('hidden'));
    this.el.bossDojoModal?.addEventListener('click', (e) => {
      if (e.target === this.el.bossDojoModal) this.el.bossDojoModal.classList.add('hidden');
    });
    this.el.btnSandboxUnlock?.addEventListener('click', () => {
      audio.playUiClick();
      const on = toggleSandboxUnlockAll();
      this.showToast(on ? '已開啟沙盒全解鎖！全部動漫技能與大招皆可自由使用' : '已切回逐步解鎖進度模式');
      this.renderBossDojo();
      this.renderAll();
    });

    this.el.btnSkillLibrary?.addEventListener('click', () => {
      audio.playUiClick();
      this.bo3OnBuildChange = null;
      this.openSkillLibrary(this.activeSlot, 'skills');
    });

    // Skill Library Mode Tabs (Single Skills vs 3-Skill Loadout Presets)
    this.el.tabLibSkills?.addEventListener('click', () => {
      audio.playUiClick();
      this.switchLibTab('skills');
    });
    this.el.tabLibPresets?.addEventListener('click', () => {
      audio.playUiClick();
      this.switchLibTab('presets');
    });
    this.el.btnSavePreset?.addEventListener('click', () => {
      const res = saveCurrentBuildAsPreset(this.build, this.el.presetNameInput.value);
      if (!res.ok) {
        audio.playWarning();
        this.el.presetFeedback.textContent = res.reason;
        this.el.presetFeedback.className = 'code-feedback err';
        return;
      }
      audio.playUiClick();
      this.loadoutPresets = res.presets;
      this.el.presetNameInput.value = '';
      this.el.presetFeedback.textContent = `已儲存套組「${res.entry.name}」！`;
      this.el.presetFeedback.className = 'code-feedback ok';
      this.renderLoadoutPresets();
    });

    this.el.btnCustomSkill.addEventListener('click', () => {
      audio.playUiClick();
      this.el.libModal?.classList.add('hidden');
      this.openCustomSkillModal();
    });

    // 🎲 隨機整活: generates a legal 86-100pt unique fun skill (or Ultimate if in Q tab!)
    this.el.btnRandomFun.addEventListener('click', () => {
      audio.playSlotRoll();
      if (this.editingUltimate) {
        const types = Object.keys(ULTIMATE_CATALOG);
        const type = types[Math.floor(Math.random() * types.length)];
        let ult = { type, power: 20, scale: 20, duration: 20, chargeSpeed: 20 };
        const keys = ['power', 'scale', 'duration', 'chargeSpeed'];
        for (let iter = 0; iter < 40; iter++) {
          const k = keys[Math.floor(Math.random() * keys.length)];
          const cand = { ...ult, [k]: Math.min(100, ult[k] + 6) };
          if (evaluateUltimate(cand).valid) ult = cand;
        }
        this.build.ultimate = sanitizeUltimate(ult);
        this.dummyState.player.ultEnergy = 100;
        this.renderAll();
        return;
      }
      const others = this.build.skills.filter((_, idx) => idx !== this.activeSlot);
      let best = generateLegalRandomSkill(undefined, others);
      for (let t = 0; t < 5; t++) {
        const cand = generateLegalRandomSkill(undefined, others);
        const cost = evaluateSkill(cand).totalCost;
        if (cost >= 88 && cost <= 100) {
          best = cand;
          break;
        }
        if (cost > evaluateSkill(best).totalCost && cost <= 100) best = cand;
      }
      this.build.skills[this.activeSlot] = best;
      this.lockFlashTimer = 0;
      this.lockFlashMsg = '';
      this.highestCostHintParam = null;
      this.ghostPreview.active = false;
      this.ghostPreview.alpha = 1.0; // flash ghost preview of new rolled skill!
      this.syncDummyCharges();
      this.renderAll();
    });

    // Save active tuned skill directly into "我的自訂" localStorage library
    this.el.btnSaveToLib?.addEventListener('click', () => {
      const cur = this.build.skills[this.activeSlot];
      const ev = evaluateSkill(cur);
      if (!ev.valid) {
        audio.playWarning();
        this.triggerBudgetWallHit(ev);
        this.showToast('超過 100 點上限，無法存入技能庫！');
        return;
      }
      const saved = sanitizeSkill({
        ...ev.skill,
        skillId: createSkillId('custom'),
        source: 'custom',
      });
      this.savedCustomSkills.unshift(saved);
      this.saveCustomSkillsToStorage();
      audio.playUiClick();
      this.showToast(`已將「${saved.name}」存入「我的自訂」技能庫！`);
    });

    this.el.modeOpts.forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playUiClick();
        if (btn.dataset.mode === 'boss') {
          this.el.battleOptsPopover?.classList.add('hidden');
          this.openBossDojo();
          return;
        }
        this.mode = btn.dataset.mode;
        this.el.modeOpts.forEach((b) => b.classList.toggle('active', b.dataset.mode === this.mode));
        this.el.btnPlay.innerHTML = `${this.mode === 'online' ? '連線對戰' : '立即開戰'} ${iconHtml('play', 14)}`;
        this.renderBattleOptsLabel();
      });
    });

    this.el.btnBgm?.addEventListener('click', () => {
      audio.toggleBgm();
      this.syncSoundButton();
      audio.playUiClick();
    });

    this.el.btnSound.addEventListener('click', () => {
      const on = audio.toggle();
      this.syncSoundButton();
      if (on) audio.playUiClick();
    });

    this.el.btnSettings?.addEventListener('click', () => {
      audio.playUiClick();
      this.onOpenSettings?.();
    });

    this.el.btnPlay.addEventListener('click', () => {
      const check = validateBuild(this.build);
      if (!check.valid) {
        if (check.duplicateSlots) {
          this.triggerDuplicateBlock(check.duplicateSlots[1], `無法開戰：${check.reason}`);
        } else {
          audio.playWarning();
          this.triggerBudgetWallHit(evaluateSkill(this.build.skills[this.activeSlot]));
          this.showBudgetLockNotice(`無法開戰：${check.reason}`);
        }
        this.renderSkillDock();
        return;
      }
      audio.playUiClick();
      this.el.battleOptsPopover?.classList.add('hidden');
      const launchBuild = { ...check.build, avatar: this.playerAvatar };
      if (this.mode === 'online') this.openRoomModal();
      else this.onLaunchLocal(launchBuild, this.mode, { ...this.battleOptions });
    });

    this.el.slotCards.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (e.target.closest('.ab-swap-chip')) return;
        audio.playUiClick();
        this.editingUltimate = false;
        this.activeSlot = Number(btn.dataset.slot);
        this.lockFlashTimer = 0;
        this.lockFlashMsg = '';
        this.highestCostHintParam = null;
        this.renderSkillDock();
      });
    });

    this.el.slotUltCard?.addEventListener('click', (e) => {
      if (e.target.closest('.ab-swap-chip')) return;
      audio.playUiClick();
      this.editingUltimate = true;
      this.lockFlashTimer = 0;
      this.lockFlashMsg = '';
      this.highestCostHintParam = null;
      this.renderSkillDock();
    });

    Object.entries(this.el.ultSliders || {}).forEach(([param, input]) => {
      if (!input) return;
      input.addEventListener('input', () => {
        if (!this.build.ultimate) this.build.ultimate = sanitizeUltimate(DEFAULT_ULTIMATE);
        const ult = this.build.ultimate;
        const requested = Number(input.value);
        if (this.hardLock) {
          const legal = clampUltParamToBudget(ult, param, requested);
          if (Math.abs(legal - requested) > 1e-4) {
            this.triggerBudgetWallHit(evaluateUltimate({ ...ult, [param]: legal }));
            this.showBudgetLockNotice('大招已達 100 點上限！可調降其他項目騰出預算。');
            audio.playWarning();
          }
          ult[param] = legal;
          input.value = String(legal);
        } else {
          ult[param] = requested;
          const evNow = evaluateUltimate(ult);
          if (!evNow.valid) this.triggerBudgetWallHit(evNow);
        }
        this.renderAll();
      });
    });

    this.el.stageAbUlt?.addEventListener('click', () => this.fireDummyUltimate());

    this.el.slotSwapChips.forEach((chip) => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        audio.playUiClick();
        if (chip.dataset.swapSlot === 'ult') {
          this.editingUltimate = true;
          this.renderSkillDock();
          this.openSkillLibrary('ult');
          return;
        }
        const slotIdx = Number(chip.dataset.swapSlot);
        this.editingUltimate = false;
        this.activeSlot = slotIdx;
        this.renderSkillDock();
        this.openSkillLibrary(slotIdx);
      });
    });

    // Skill Library & Quick Filter Modal Events
    this.el.btnCloseLibModal?.addEventListener('click', () => {
      this.hideLibTooltip();
      this.el.libModal.classList.add('hidden');
    });
    this.el.libModal?.addEventListener('click', (e) => {
      if (e.target === this.el.libModal) {
        this.hideLibTooltip();
        this.el.libModal.classList.add('hidden');
      }
    });
    this.el.libCardGrid?.addEventListener('scroll', () => this.hideLibTooltip(), { passive: true });
    this.el.libActiveTagChip?.addEventListener('click', () => {
      audio.playUiClick();
      this.libState.tagFilter = null;
      this.renderSkillLibrary();
    });
    this.el.libSlotTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        audio.playUiClick();
        this.libState.targetSlot = tab.dataset.libSlot === 'ult' ? 'ult' : Number(tab.dataset.libSlot);
        this.renderSkillLibrary();
      });
    });
    this.el.libSearchInput?.addEventListener('input', (e) => {
      this.libState.query = e.target.value;
      this.el.libSearchClear.classList.toggle('hidden', !this.libState.query);
      this.renderSkillLibrary();
    });
    this.el.libSearchClear?.addEventListener('click', () => {
      this.libState.query = '';
      this.el.libSearchInput.value = '';
      this.el.libSearchClear.classList.add('hidden');
      this.renderSkillLibrary();
    });
    this.el.libCatPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        audio.playUiClick();
        this.libState.category = pill.dataset.cat;
        this.el.libCatPills.forEach((p) => p.classList.toggle('active', p.dataset.cat === this.libState.category));
        this.renderSkillLibrary();
      });
    });
    this.el.libSourcePills.forEach((pill) => {
      pill.addEventListener('click', () => {
        audio.playUiClick();
        this.libState.source = pill.dataset.source;
        this.el.libSourcePills.forEach((p) => p.classList.toggle('active', p.dataset.source === this.libState.source));
        this.renderSkillLibrary();
      });
    });
    this.el.libTraitPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        audio.playUiClick();
        const t = pill.dataset.trait;
        if (this.libState.traits.has(t)) this.libState.traits.delete(t);
        else this.libState.traits.add(t);
        pill.classList.toggle('active', this.libState.traits.has(t));
        this.renderSkillLibrary();
      });
    });
    this.el.libSortSelect?.addEventListener('change', (e) => {
      this.libState.sort = e.target.value;
      this.renderSkillLibrary();
    });

    const setHasDamage = (flag) => {
      const skill = this.build.skills[this.activeSlot];
      if (skill.hasDamage === flag) return;
      const prev = skill.hasDamage;
      skill.hasDamage = flag;
      if (flag && this.hardLock && !evaluateSkill(skill).valid) {
        const legalDmg = clampParamToBudget(skill, 'damage', skill.damage);
        if (evaluateSkill({ ...skill, damage: legalDmg }).valid) {
          skill.damage = legalDmg;
        } else {
          skill.hasDamage = prev;
          this.triggerBudgetWallHit(evaluateSkill(skill));
          this.showBudgetLockNotice('開啟傷害將超標！請先減少段數或縮短位移距離。');
          audio.playWarning();
          this.renderSkillDock();
          return;
        }
      }
      audio.playUiClick();
      this.ghostPreview.alpha = 0.95;
      this.renderAll();
    };
    this.el.btnDmgOff.addEventListener('click', () => setHasDamage(false));
    this.el.btnDmgOn.addEventListener('click', () => setHasDamage(true));

    this.el.dashSegmentBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const skill = this.build.skills[this.activeSlot];
        const reqSeg = Number(btn.dataset.seg);
        if (this.hardLock) {
          const legalSeg = clampParamToBudget(skill, 'dashSegments', reqSeg);
          if (legalSeg !== reqSeg) {
            this.triggerBudgetWallHit(evaluateSkill(skill));
            this.showBudgetLockNotice(`${reqSeg} 段超出 100 點上限！切換「無傷害」或縮短距離可解鎖。`);
            audio.playWarning();
          } else audio.playUiClick();
          skill.dashSegments = legalSeg;
        } else {
          audio.playUiClick();
          skill.dashSegments = reqSeg;
        }
        this.ghostPreview.alpha = 1.0;
        this.syncDummyCharges();
        this.renderAll();
      });
    });

    this.el.summonCountBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const skill = this.build.skills[this.activeSlot];
        const reqSum = Number(btn.dataset.sum);
        if (this.hardLock) {
          const legalSum = clampParamToBudget(skill, 'summonCount', reqSum);
          if (legalSum !== reqSum) {
            this.triggerBudgetWallHit(evaluateSkill(skill));
            this.showBudgetLockNotice(`召喚 ${reqSum} 隻超出 100 點上限！請先調降血量／傷害。`);
            audio.playWarning();
          } else audio.playUiClick();
          skill.summonCount = legalSum;
        } else {
          audio.playUiClick();
          skill.summonCount = reqSum;
        }
        this.ghostPreview.alpha = 1.0;
        this.renderAll();
      });
    });

    this.el.meleeShapeBtns?.forEach((btn) => {
      btn.addEventListener('click', () => {
        const skill = this.build.skills[this.activeSlot];
        if (skill.type !== 'melee') return;
        const nextShape = btn.dataset.shape || 'cone';
        const prevShape = skill.meleeShape || 'cone';
        skill.meleeShape = nextShape;
        if (this.hardLock && !evaluateSkill(skill).valid) {
          skill.meleeShape = prevShape;
          this.triggerBudgetWallHit(evaluateSkill(skill));
          this.showBudgetLockNotice(`切換「${getMeleeShapeDef(nextShape).label}」超出 100 點上限，請先微調其他數值！`);
          audio.playWarning();
          this.renderSkillDock();
          return;
        }
        audio.playUiClick();
        this.ghostPreview.alpha = 1.0;
        this.renderAll();
      });
    });

    // Sliders: Ghost Preview on drag + 100-pt Wall-Hit Shake & Highest-Cost Highlight!
    Object.entries(this.el.sliders).forEach(([param, input]) => {
      const startPreview = () => {
        this.ghostPreview.active = true;
        this.ghostPreview.alpha = 1.0;
      };
      const endPreview = () => {
        this.ghostPreview.active = false;
      };
      input.addEventListener('pointerdown', startPreview);
      input.addEventListener('mousedown', startPreview);
      input.addEventListener('pointerup', endPreview);
      input.addEventListener('mouseup', endPreview);
      input.addEventListener('blur', endPreview);

      input.addEventListener('input', () => {
        this.ghostPreview.alpha = 1.0;
        const skill = this.build.skills[this.activeSlot];
        const requested = Number(input.value);
        if (this.hardLock) {
          const legal = clampParamToBudget(skill, param, requested);
          if (Math.abs(legal - requested) > 1e-4) {
            this.triggerBudgetWallHit(evaluateSkill({ ...skill, [param]: legal }));
            this.showBudgetLockNotice('已達 100 點上限！已標示最高耗點項目，可先調降該項。');
            audio.playWarning();
          }
          skill[param] = legal;
          input.value = String(legal);
        } else {
          skill[param] = requested;
          const evNow = evaluateSkill(skill);
          if (!evNow.valid) this.triggerBudgetWallHit(evNow);
        }
        this.renderAll();
      });
    });

    this.el.skillNameInput.addEventListener('input', (e) => {
      const nextName = e.target.value.slice(0, 14) || `技能 ${this.activeSlot + 1}`;
      const norm = normalizeSkillName(nextName);
      const conflict = this.build.skills.findIndex(
        (sk, idx) => idx !== this.activeSlot && normalizeSkillName(sk.name) === norm
      );
      this.build.skills[this.activeSlot].name = nextName;
      if (conflict !== -1) {
        this.triggerDuplicateBlock(conflict, `不可攜帶重複技能！名稱與 ${SLOT_LABELS[conflict]} 重複`);
      }
      this.renderSlotsAndStageBar();
      this.updateLaunchButton();
    });

    this.el.toggleHardLock.addEventListener('change', (e) => {
      this.hardLock = e.target.checked;
      this.renderSkillDock();
    });

    this.el.btnResetDummy.addEventListener('click', () => {
      audio.playUiClick();
      this.dummyState = this.createInitialDummyState();
      this.syncDummyCharges();
      this.updateDummyMetrics();
    });

    this.el.btnDummyShoot?.addEventListener('click', () => {
      audio.playUiClick();
      this.dummyShootBack = !this.dummyShootBack;
      this.dummyShootTimer = 0.6;
      this.el.btnDummyShoot.classList.toggle('active', this.dummyShootBack);
      this.el.btnDummyShoot.innerHTML = `${iconHtml('target', 12)} ${this.dummyShootBack ? '還擊：開' : '還擊：關'}`;
    });

    this.el.btnDummyMove?.addEventListener('click', () => {
      audio.playUiClick();
      this.dummyMoveMode = !this.dummyMoveMode;
      this.el.btnDummyMove.classList.toggle('active', this.dummyMoveMode);
      this.el.btnDummyMove.innerHTML = `${iconHtml('run', 12)} ${this.dummyMoveMode ? '移動：開' : '移動：關'}`;
    });

    this.dummyCanvas.addEventListener('mousemove', (e) => {
      const pos = this.getDummyCanvasCoords(e);
      this.dummyMouse.x = pos.x;
      this.dummyMouse.y = pos.y;
    });

    this.dummyCanvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const pos = this.getDummyCanvasCoords(e);
      this.dummyMouse.x = pos.x;
      this.dummyMouse.y = pos.y;
      let slot = null;
      if (matchesActionEvent(e, 'skill0', true)) slot = 0;
      else if (matchesActionEvent(e, 'skill1', true)) slot = 1;
      else if (matchesActionEvent(e, 'skill2', true)) slot = 2;
      else if (matchesActionEvent(e, 'ult', true)) {
        this.fireDummyUltimate();
        return;
      }
      if (slot == null) return;
      if (this.build.skills[slot]?.type === 'melee') this.startDummyMeleeHold(slot);
      else this.fireDummySkill(slot);
    });

    window.addEventListener('mouseup', (e) => {
      if (matchesActionEvent(e, 'skill0', true)) this.releaseDummyMeleeHold(0);
      if (matchesActionEvent(e, 'skill1', true)) this.releaseDummyMeleeHold(1);
      if (matchesActionEvent(e, 'skill2', true)) this.releaseDummyMeleeHold(2);
    });

    this.dummyCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (this.isPracticeInputBlocked()) return;
      if (
        e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' ||
        e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight'
      ) {
        if (e.code.startsWith('Arrow')) e.preventDefault();
        this.dummyKeys.add(e.code);
      } else if (matchesActionEvent(e, 'skill0', false)) {
        e.preventDefault();
        if (e.repeat) return;
        if (this.build.skills[0]?.type === 'melee') this.startDummyMeleeHold(0);
        else this.fireDummySkill(0);
      } else if (matchesActionEvent(e, 'skill1', false)) {
        e.preventDefault();
        if (e.repeat) return;
        if (this.build.skills[1]?.type === 'melee') this.startDummyMeleeHold(1);
        else this.fireDummySkill(1);
      } else if (matchesActionEvent(e, 'skill2', false)) {
        e.preventDefault();
        if (e.repeat) return;
        if (this.build.skills[2]?.type === 'melee') this.startDummyMeleeHold(2);
        else this.fireDummySkill(2);
      } else if (matchesActionEvent(e, 'ult', false)) {
        e.preventDefault();
        this.fireDummyUltimate();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.dummyKeys.delete(e.code);
      if (matchesActionEvent(e, 'skill0', false)) this.releaseDummyMeleeHold(0);
      if (matchesActionEvent(e, 'skill1', false)) this.releaseDummyMeleeHold(1);
      if (matchesActionEvent(e, 'skill2', false)) this.releaseDummyMeleeHold(2);
    });

    window.addEventListener('blur', () => {
      this.dummyKeys.clear();
    });

    // Friend Room Modal
    this.el.btnCloseRoomModal.addEventListener('click', () => {
      net.leaveRoom();
      this.el.roomModal.classList.add('hidden');
    });
    this.el.btnCreateRoom.addEventListener('click', () => this.handleCreateRoom());
    this.el.btnJoinRoom.addEventListener('click', () => this.handleJoinRoom());
    this.el.btnRoomStartNow?.addEventListener('click', () => {
      audio.playUiClick();
      net.requestStartNow();
    });
    this.el.btnCopyInvite?.addEventListener('click', async () => {
      const code = this.el.roomCodeValue?.textContent?.trim();
      if (!code || code === '----') return;
      const url = `${window.location.origin}${window.location.pathname}?room=${code}`;
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
      } catch {}
      audio.playUiClick();
      this.showToast(`已複製房號 ${code} 邀請連結！`);
    });

    // Code Modal
    this.el.btnCodeModal.addEventListener('click', () => {
      audio.playUiClick();
      this.openCodeModal();
    });
    this.el.btnCloseCodeModal.addEventListener('click', () => this.el.codeModal.classList.add('hidden'));
    this.el.codeModal.addEventListener('click', (e) => {
      if (e.target === this.el.codeModal) this.el.codeModal.classList.add('hidden');
    });
    this.el.btnCopyCode.addEventListener('click', () => this.copyCurrentCode());
    this.el.btnImportCode.addEventListener('click', () => this.handleImportCode());
  }

  /**
   * 100-Point Budget Wall-Hit Feedback:
   * - 150ms horizontal shake + hot-pink flash on budget card
   * - Highlights the highest-cost slider parameter so player knows what to dial down
   */
  triggerBudgetWallHit(ev) {
    const card = this.el.budgetCard;
    card.classList.remove('budget-shake', 'wall-hit');
    void card.offsetWidth; // restart CSS animation cleanly
    card.classList.add('budget-shake', 'wall-hit');
    setTimeout(() => card.classList.remove('budget-shake', 'wall-hit'), 260);

    // Find highest-cost visible slider parameter
    const candidates = ['damage', 'size', 'speedRange', 'cooldown', 'count'];
    let bestParam = null;
    let bestCost = -1;
    for (const key of candidates) {
      if (this.el.rows[key].classList.contains('hidden')) continue;
      const c = ev.breakdown[key] || 0;
      if (c > bestCost) {
        bestCost = c;
        bestParam = key;
      }
    }
    this.highestCostHintParam = bestParam;
    this.highestCostHintTimer = 2.0;
  }

  renderRoomRoster(roster = [], maxPlayers = 2) {
    const el = this.el.roomRoster;
    if (!el) return;
    if (!roster || roster.length === 0) {
      el.classList.add('hidden');
      el.innerHTML = '';
      return;
    }
    el.classList.remove('hidden');
    el.innerHTML = '';
    for (let i = 0; i < maxPlayers; i++) {
      const p = roster[i];
      const slot = document.createElement('div');
      if (p) {
        slot.className = 'roster-slot';
        const cv = document.createElement('canvas');
        cv.className = 'roster-avatar-cv';
        cv.width = 44;
        cv.height = 44;
        const ctx = cv.getContext('2d');
        ctx.translate(22, 24);
        drawAvatar(ctx, sanitizeAvatar(p.avatar), { radius: 17, expression: 'idle', time: 0 });
        const meta = document.createElement('div');
        meta.className = 'roster-meta';
        meta.innerHTML = `<strong>${p.isHost ? iconHtml('boss', 12) + ' ' : ''}${p.name}</strong><span>Q ${iconHtml('ult', 11)} ${p.ultName || '大招'}</span>`;
        slot.appendChild(cv);
        slot.appendChild(meta);
      } else {
        slot.className = 'roster-slot empty';
        slot.textContent = '等待好友加入...';
      }
      el.appendChild(slot);
    }
  }

  bindNetworkEvents() {
    net.handlers.onRoomCreated = (msg) => {
      audio.playUiClick();
      const maxP = msg.maxPlayers || 2;
      this.el.roomCodeValue.textContent = msg.roomCode;
      this.el.roomCodeDisplay.classList.remove('hidden');
      if (this.el.roomLobbyStatus) {
        this.el.roomLobbyStatus.textContent = `等待好友連線中 (1/${maxP})...`;
      }
      this.el.btnRoomStartNow?.classList.add('hidden');
      this.renderRoomRoster(msg.roster || [], maxP);
      this.el.roomFeedback.textContent = `伺服器已驗證 3 招配點＋大招！房號 ${msg.roomCode}（${maxP}人房）`;
      this.el.roomFeedback.className = 'code-feedback ok';
    };
    net.handlers.onRoomJoined = (msg) => {
      audio.playUiClick();
      const maxP = msg.maxPlayers || 2;
      const curP = msg.playerCount || 2;
      this.renderRoomRoster(msg.roster || [], maxP);
      this.el.roomFeedback.textContent = `已加入房間 ${msg.roomCode}（${curP}/${maxP}），等待房主或房滿開戰...`;
      this.el.roomFeedback.className = 'code-feedback ok';
    };
    net.handlers.onRoomUpdate = (msg) => {
      const curP = msg.playerCount || 1;
      const maxP = msg.maxPlayers || 2;
      this.renderRoomRoster(msg.roster || [], maxP);
      if (this.el.roomLobbyStatus) {
        this.el.roomLobbyStatus.textContent = `已連線 ${curP}/${maxP} 人（${curP >= 2 ? '可提前開戰或等滿人' : '等待好友加入'}）`;
      }
      if (this.el.btnRoomStartNow) {
        this.el.btnRoomStartNow.classList.toggle('hidden', !(net.playerId === 'p1' && curP >= 2 && curP < maxP));
      }
    };
    net.handlers.onError = (message) => {
      audio.playWarning();
      this.el.roomFeedback.textContent = message;
      this.el.roomFeedback.className = 'code-feedback err';
    };
    net.handlers.onMatchStart = (matchMsg) => {
      this.el.roomModal.classList.add('hidden');
      this.onLaunchOnline(matchMsg);
    };
  }

  // ===== PROFILE RANK & BATTLE OPTIONS =====
  renderProfileBadges() {
    const profile = loadProfile();
    const { current } = getRankForWins(profile.wins);
    if (this.el.rankBadgeIcon) this.el.rankBadgeIcon.innerHTML = iconHtml(current.badge, 14);
    if (this.el.rankBadgeName) this.el.rankBadgeName.textContent = current.name;
    if (this.el.rankBadgeStreak) {
      this.el.rankBadgeStreak.innerHTML = profile.streak >= 2 ? `${iconHtml('fire', 12)}${profile.streak}連勝` : `${profile.wins}勝`;
    }
    if (this.el.titleRankPill) {
      this.el.titleRankPill.innerHTML = `${iconHtml(current.badge, 13)} ${current.name} · ${profile.wins}勝${profile.bestStreak >= 2 ? ` · 最高${profile.bestStreak}連勝` : ''}`;
    }
  }

  renderBattleOptsLabel() {
    if (!this.el.btnBattleOpts) return;
    const modeNames = { '1v1': '1v1', '3p': '3人', '4p': '4人', ffa: '6人', online: '好友房' };
    const mName = modeNames[this.mode] || '1v1';
    const mapShorts = { arena: '球場', maze: '夜市', factory: '煉場' };
    const mapShort = mapShorts[this.battleOptions.mapId] || '球場';
    const iconName = this.mode === 'online' ? 'globe' : this.battleOptions.objective === 'koth' ? 'flag' : 'sword';
    const extra = this.battleOptions.bo3 && this.mode === '1v1' ? '·BO3' : '';
    this.el.btnBattleOpts.innerHTML = `${iconHtml(iconName, 14)} ${mName} · ${mapShort}${extra} ▾`;
  }

  openRankModal() {
    const p = loadProfile();
    const { current, next } = getRankForWins(p.wins);
    this.el.rankHeroBox.innerHTML = `
      <div>
        <div style="font-size:12px;font-weight:900;">目前段位</div>
        <div style="font-family:var(--font-comic);font-size:24px;font-weight:900;">${iconHtml(current.badge, 22)} ${current.name}</div>
      </div>
      <div style="text-align:right;font-size:12px;font-weight:900;">
        ${next ? `距離「${next.name}」還差 ${Math.max(0, next.minWins - p.wins)} 勝` : `${iconHtml('boss', 14)} 已達最高段位！`}
      </div>
    `;
    this.el.rankStatsRow.innerHTML = `
      <div class="rank-stat-tile"><span>總勝場</span><strong>${p.wins}</strong></div>
      <div class="rank-stat-tile"><span>目前連勝</span><strong>${p.streak}</strong></div>
      <div class="rank-stat-tile"><span>最高連勝</span><strong>${p.bestStreak}</strong></div>
      <div class="rank-stat-tile"><span>連攜 COMBO</span><strong>${p.combos}</strong></div>
    `;
    this.el.rankKoPills.innerHTML = '';
    KO_WORD_STYLES.forEach((item) => {
      const unlocked = p.wins >= item.minWins;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'unlock-pill' + (p.koWordId === item.id ? ' active' : '');
      btn.disabled = !unlocked;
      btn.innerHTML = unlocked ? item.label : `${iconHtml('lock', 12)} ${item.label} (${item.minWins}勝)`;
      btn.addEventListener('click', () => {
        audio.playUiClick();
        const cur = loadProfile();
        cur.koWordId = item.id;
        saveProfile(cur);
        this.openRankModal();
      });
      this.el.rankKoPills.appendChild(btn);
    });
    this.el.rankOutlinePills.innerHTML = '';
    OUTLINE_STYLES.forEach((item) => {
      const unlocked = p.wins >= item.minWins;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'unlock-pill' + (p.outlineId === item.id ? ' active' : '');
      btn.disabled = !unlocked;
      btn.innerHTML = unlocked ? item.label : `${iconHtml('lock', 12)} ${item.label} (${item.minWins}勝)`;
      btn.addEventListener('click', () => {
        audio.playUiClick();
        const cur = loadProfile();
        cur.outlineId = item.id;
        saveProfile(cur);
        this.openRankModal();
      });
      this.el.rankOutlinePills.appendChild(btn);
    });
    this.el.rankModal.classList.remove('hidden');
  }

  // ===== SKILL LIBRARY & QUICK FILTER MODAL + 3-SKILL PRESETS =====
  openSkillLibrary(targetSlot = this.activeSlot, tab = 'skills') {
    this.libState.targetSlot = targetSlot === 'ult' ? 'ult' : clamp(Number(targetSlot), 0, SKILL_SLOT_COUNT - 1);
    this.switchLibTab(tab);
    this.el.libModal.classList.remove('hidden');
  }

  openSkillLibraryForBo3(onBuildChange) {
    this.bo3OnBuildChange = onBuildChange;
    this.openSkillLibrary(0, 'skills');
  }

  switchLibTab(tab) {
    this.libActiveTab = tab;
    const isSkills = tab === 'skills';
    this.el.tabLibSkills?.classList.toggle('active', isSkills);
    this.el.tabLibPresets?.classList.toggle('active', !isSkills);
    this.el.libSkillsPanel?.classList.toggle('hidden', !isSkills);
    this.el.libPresetsPanel?.classList.toggle('hidden', isSkills);
    if (isSkills) this.renderSkillLibrary();
    else this.renderLoadoutPresets();
  }

  renderLoadoutPresets() {
    this.loadoutPresets = loadLoadoutPresets();
    this.el.libPresetGrid.innerHTML = '';
    this.loadoutPresets.forEach((preset) => {
      const card = document.createElement('div');
      card.className = 'preset-card';
      const rowsHtml = preset.skills.map((sk, idx) => {
        const ev = evaluateSkill(sk);
        return `<div class="preset-skill-row"><span>${SLOT_LABELS[idx]} ${skillIconHtml(sk, 13)} ${sk.name}</span><strong>${ev.totalCost}/100</strong></div>`;
      }).join('');
      const isAnime = Boolean(preset.cosplayAvatar) || String(preset.tag || '').includes('動漫');
      const tagClass = isAnime ? 'source-anime' : preset.builtIn ? '' : 'source-custom';
      card.innerHTML = `
        <div class="preset-card-head">
          <strong>${preset.name}</strong>
          <span class="lib-tag ${tagClass}">${preset.tag || '套組'}</span>
        </div>
        <div class="preset-skill-list">${rowsHtml}</div>
        <div class="preset-card-actions">
          <button type="button" class="lib-btn primary btn-load-preset">載入 3 招</button>
          ${preset.cosplayAvatar ? `<button type="button" class="lib-btn cosplay btn-load-cosplay">${iconHtml('avatar', 13)} 含造型套用</button>` : ''}
          ${preset.builtIn ? '' : '<button type="button" class="lib-btn btn-del-preset" style="flex:0 0 auto;padding:5px 10px;">刪除</button>'}
        </div>
      `;
      card.querySelector('.btn-load-preset').addEventListener('click', () => {
        audio.playSlotRoll();
        this.build.skills = cloneBuild(preset.skills);
        if (preset.ultimate) this.build.ultimate = sanitizeUltimate(preset.ultimate);
        this.activeSlot = 0;
        this.editingUltimate = false;
        this.syncDummyCharges();
        this.dummyState.player.ultEnergy = 100;
        this.renderAll();
        this.bo3OnBuildChange?.(this.build);
        this.showToast(`已載入套組「${preset.name}」！`);
        this.el.libModal.classList.add('hidden');
      });
      const cosplayBtn = card.querySelector('.btn-load-cosplay');
      if (cosplayBtn && preset.cosplayAvatar) {
        cosplayBtn.addEventListener('click', () => {
          audio.playSlotRoll();
          this.build.skills = cloneBuild(preset.skills);
          if (preset.ultimate) this.build.ultimate = sanitizeUltimate(preset.ultimate);
          const savedAv = savePlayerAvatar(preset.cosplayAvatar);
          this.setAvatar(savedAv);
          window.__NEON_FORGE__?.titleScreen?.setPlayerAvatar?.(savedAv);
          this.activeSlot = 0;
          this.editingUltimate = false;
          this.syncDummyCharges();
          this.dummyState.player.ultEnergy = 100;
          this.renderAll();
          this.bo3OnBuildChange?.(this.build);
          this.showToast(`已套用「${preset.name}」3 招技能＋大招＋專屬造型！`);
          this.el.libModal.classList.add('hidden');
        });
      }
      const delBtn = card.querySelector('.btn-del-preset');
      if (delBtn) {
        delBtn.addEventListener('click', () => {
          audio.playUiClick();
          this.loadoutPresets = deleteLoadoutPreset(preset.id);
          this.renderLoadoutPresets();
        });
      }
      this.el.libPresetGrid.appendChild(card);
    });
  }

  getAllLibrarySkills() {
    const seenIds = new Set();
    const list = [];
    this.savedCustomSkills.forEach((sk) => {
      const clean = sanitizeSkill({ ...sk, source: 'custom' });
      if (!seenIds.has(clean.skillId)) {
        seenIds.add(clean.skillId);
        list.push(clean);
      }
    });
    const animeBlueprints = SKILL_BLUEPRINTS.filter((sk) => sk.source === 'anime');
    const classicBlueprints = SKILL_BLUEPRINTS.filter((sk) => sk.source !== 'anime');
    [...animeBlueprints, ...classicBlueprints].forEach((sk) => {
      const clean = sanitizeSkill({ ...sk, source: sk.source === 'anime' ? 'anime' : 'builtin' });
      if (!seenIds.has(clean.skillId)) {
        seenIds.add(clean.skillId);
        list.push(clean);
      }
    });
    return list;
  }

  renderSkillLibrary() {
    this.hideLibTooltip();
    const targetSlot = this.libState.targetSlot;
    const isUltSlot = targetSlot === 'ult';
    const ultKeyLbl = getSkillKeyLabel('ult');

    // Update top 4 equipped slot tabs (dynamic custom keybinds!)
    for (let i = 0; i < SKILL_SLOT_COUNT; i++) {
      const sk = this.build.skills[i];
      const ev = evaluateSkill(sk);
      const tabKeyEl = this.el.libSlotTabs[i]?.querySelector('.ab-key');
      if (tabKeyEl) tabKeyEl.textContent = getSkillKeyLabel(i);
      this.el.libSlotNames[i].textContent = sk.name;
      this.el.libSlotPts[i].textContent = `${ev.totalCost}/100`;
    }
    if (!this.build.ultimate) this.build.ultimate = sanitizeUltimate(DEFAULT_ULTIMATE);
    const curUltEv = evaluateUltimate(this.build.ultimate);
    const ultTabKeyEl = document.querySelector('#lib-slot-tabs .ult-tab .ab-key');
    if (ultTabKeyEl) ultTabKeyEl.textContent = `${ultKeyLbl} 大招`;
    if (this.el.libSlotNameUlt) this.el.libSlotNameUlt.textContent = curUltEv.def.name;
    if (this.el.libSlotPtsUlt) this.el.libSlotPtsUlt.textContent = `${curUltEv.totalCost}/100`;
    this.el.libSlotTabs.forEach((tab) => {
      const key = tab.dataset.libSlot === 'ult' ? 'ult' : Number(tab.dataset.libSlot);
      tab.classList.toggle('active', key === targetSlot);
    });

    this.el.libToolbar?.classList.toggle('hidden', isUltSlot);
    this.el.libMetaBar?.classList.toggle('is-ult-mode', isUltSlot);

    if (this.el.libFavFilterBtn) {
      this.el.libFavFilterBtn.innerHTML = `${iconHtml('star', 12)} 收藏 (${this.favoriteSkillIds.size})`;
    }

    if (this.el.libActiveTagChip) {
      const tf = this.libState.tagFilter;
      if (tf && !isUltSlot) {
        this.el.libActiveTagChip.innerHTML = `篩選：${tf.label} ${iconHtml('close', 11)}`;
        this.el.libActiveTagChip.classList.remove('hidden');
      } else {
        this.el.libActiveTagChip.classList.add('hidden');
      }
    }

    if (isUltSlot) {
      const allUlts = Object.values(ULTIMATE_CATALOG);
      this.el.libResultCount.innerHTML = `${iconHtml('ult', 13)} 正在挑選 ${ultKeyLbl} 必殺技 · 共 ${allUlts.length} 款專屬大招`;
      if (this.el.libRuleNote) {
        this.el.libRuleNote.innerHTML = `${iconHtml('info', 12)} 必殺技專用槽位，不佔用 3 格普通技能`;
      }
      this.el.libCardGrid.innerHTML = '';

      allUlts.forEach((def) => {
        const isCurrent = this.build.ultimate?.type === def.id;
        const unlocked = isUltimateUnlocked(def.id);
        const lockReason = unlocked ? '' : getUltimateLockReason(def.id);
        const previewUlt = isCurrent ? this.build.ultimate : sanitizeUltimate({ type: def.id, ...def.defaults });
        const ev = evaluateUltimate(previewUlt);

        const card = document.createElement('div');
        card.className = `lib-card ult-lib-card${isCurrent ? ' is-current' : ''}${!unlocked ? ' locked-skill' : ''}`;
        card.innerHTML = `
          <div class="lib-card-stripe" style="background:${unlocked ? def.color : '#666'}"></div>
          <div class="lib-card-head">
            <div class="lib-card-title">
              <span>${unlocked ? iconHtml(def.icon, 15) : iconHtml('lock', 13)}</span>
              <strong>${def.name}</strong>
            </div>
            <span class="lib-pts-badge">${ev.totalCost}/100</span>
          </div>
          <div class="lib-card-badges">
            <span class="lib-tag ult-info">${ultKeyLbl} 必殺技</span>
            ${isCurrent ? `<span class="lib-tag equipped-here">${iconHtml('check', 11)} 目前裝備</span>` : ''}
          </div>
          <div class="lib-ult-desc">${def.desc}</div>
          ${!unlocked ? `<div class="lib-lock-banner">${iconHtml('lock', 12)} ${lockReason}</div>` : ''}
          <div class="lib-card-actions"></div>
        `;

        const actionsEl = card.querySelector('.lib-card-actions');
        if (!unlocked) {
          const challengeBtn = document.createElement('button');
          challengeBtn.type = 'button';
          challengeBtn.className = 'lib-btn swap';
          challengeBtn.innerHTML = `${iconHtml('boss', 13)} 前往 Boss 試煉解鎖`;
          challengeBtn.addEventListener('click', () => {
            audio.playUiClick();
            this.el.libModal.classList.add('hidden');
            this.openBossDojo();
          });
          actionsEl.appendChild(challengeBtn);
        } else if (isCurrent) {
          const curBtn = document.createElement('button');
          curBtn.type = 'button';
          curBtn.className = 'lib-btn';
          curBtn.disabled = true;
          curBtn.innerHTML = `${iconHtml('check', 12)} 已在 ${ultKeyLbl} 大招`;
          actionsEl.appendChild(curBtn);

          const tuneBtn = document.createElement('button');
          tuneBtn.type = 'button';
          tuneBtn.className = 'lib-btn tune';
          tuneBtn.innerHTML = `${iconHtml('wrench', 12)} 微調參數`;
          tuneBtn.addEventListener('click', () => {
            audio.playUiClick();
            this.editingUltimate = true;
            this.renderSkillDock();
            this.el.libModal.classList.add('hidden');
          });
          actionsEl.appendChild(tuneBtn);
        } else {
          const equipBtn = document.createElement('button');
          equipBtn.type = 'button';
          equipBtn.className = 'lib-btn primary';
          equipBtn.textContent = `裝進 ${ultKeyLbl} 大招`;
          equipBtn.addEventListener('click', () => {
            audio.playUiClick();
            this.build.ultimate = sanitizeUltimate({ type: def.id, ...def.defaults });
            this.renderAll();
            this.renderSkillLibrary();
            this.showToast(`已將「${def.name}」裝進 ${ultKeyLbl} 大招！`);
          });
          actionsEl.appendChild(equipBtn);

          const tuneBtn = document.createElement('button');
          tuneBtn.type = 'button';
          tuneBtn.className = 'lib-btn tune';
          tuneBtn.innerHTML = `${iconHtml('wrench', 12)} 微調參數`;
          tuneBtn.addEventListener('click', () => {
            audio.playUiClick();
            this.build.ultimate = sanitizeUltimate({ type: def.id, ...def.defaults });
            this.editingUltimate = true;
            this.renderAll();
            this.el.libModal.classList.add('hidden');
          });
          actionsEl.appendChild(tuneBtn);
        }

        this.el.libCardGrid.appendChild(card);
      });
      return;
    }

    const targetKeyLbl = getSkillKeyLabel(targetSlot);
    if (this.el.libRuleNote) {
      this.el.libRuleNote.innerHTML = `${iconHtml('info', 12)} 嚴禁重複攜帶：已裝備於其他槽位之技能可直接互換`;
    }

    const q = normalizeSkillName(this.libState.query);
    const tf = this.libState.tagFilter;
    let entries = this.getAllLibrarySkills().map((sk, idx) => {
      const ev = evaluateSkill(sk);
      const tags = describeSkillTags(sk);
      const cat = SKILL_CATEGORIES[sk.type];
      return { sk, ev, tags, cat, order: idx };
    });

    entries = entries.filter(({ sk, ev, tags, cat }) => {
      if (this.libState.category !== 'all' && sk.type !== this.libState.category) return false;
      if (this.libState.source === 'favorites') {
        if (!this.favoriteSkillIds.has(sk.skillId)) return false;
      } else if (this.libState.source !== 'all' && sk.source !== this.libState.source) {
        return false;
      }
      if (this.libState.traits.has('instant') && ev.hasWindup) return false;
      if (this.libState.traits.has('windup') && !(ev.hasWindup && sk.damage >= 38)) return false;
      if (this.libState.traits.has('shortCd') && sk.cooldown > 1.25) return false;
      if (tf) {
        if (tf.kind === 'anime' && sk.animeTag !== tf.value) return false;
        if (tf.kind === 'trait' && tf.value === 'instant' && ev.hasWindup) return false;
        if (tf.kind === 'trait' && tf.value === 'windup' && !ev.hasWindup) return false;
      }
      if (q) {
        const hay = normalizeSkillName(`${sk.name} ${sk.animeTag || ''} ${cat.categoryTag} ${cat.label} ${tags.join(' ')}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (this.libState.sort === 'cost_desc') {
      entries.sort((a, b) => b.ev.totalCost - a.ev.totalCost);
    } else if (this.libState.sort === 'dps_desc') {
      entries.sort((a, b) => b.ev.theoreticalDps - a.ev.theoreticalDps);
    } else if (this.libState.sort === 'cd_asc') {
      entries.sort((a, b) => a.sk.cooldown - b.sk.cooldown);
    }

    this.el.libResultCount.textContent = `顯示 ${entries.length} 招技能（目標槽位：${targetKeyLbl}）`;
    this.el.libCardGrid.innerHTML = '';

    if (!entries.length) {
      this.el.libCardGrid.innerHTML = `<div class="lib-empty">${
        this.libState.source === 'favorites'
          ? '尚未收藏任何技能！點擊技能卡片右上角的星星即可加入常用收藏。'
          : '找不到符合條件的技能，試著清除搜尋或切換篩選標籤！'
      }</div>`;
      return;
    }

    entries.forEach(({ sk, ev, tags, cat }) => {
      const equippedSlot = this.findEquippedSlot(sk);
      const isCurrent = equippedSlot === targetSlot;
      const isOther = equippedSlot !== -1 && equippedSlot !== targetSlot;
      const eqKeyLbl = equippedSlot >= 0 ? getSkillKeyLabel(equippedSlot) : '';
      const unlocked = isSkillUnlocked(sk);
      const lockReason = unlocked ? '' : getSkillLockReason(sk);
      const isFav = this.favoriteSkillIds.has(sk.skillId);
      const metric = formatSkillKeyMetric(sk, ev);
      const skillDesc = getSkillDescription(sk);

      const card = document.createElement('div');
      card.className = `lib-card${isCurrent ? ' is-current' : ''}${isOther ? ' is-other-slot' : ''}${!unlocked ? ' locked-skill' : ''}`;
      card.dataset.skillId = sk.skillId;

      const windupBadge = ev.hasWindup
        ? `<button type="button" class="lib-tag warn clickable-tag" data-tag-kind="trait" data-tag-val="windup" data-tag-label="前搖" title="點擊篩選全部有前搖技能">${iconHtml('warn', 11)} 前搖 ${ev.windupSec.toFixed(2)}s</button>`
        : `<button type="button" class="lib-tag instant clickable-tag" data-tag-kind="trait" data-tag-val="instant" data-tag-label="瞬發" title="點擊篩選全部瞬發技能">${iconHtml('bolt', 11)} 瞬發</button>`;
      const srcBadge = sk.source === 'custom'
        ? `<span class="lib-tag source-custom">我的自訂</span>`
        : sk.source === 'anime'
        ? `<button type="button" class="lib-tag source-anime clickable-tag" data-tag-kind="anime" data-tag-val="${sk.animeTag || '動漫致敬'}" data-tag-label="${sk.animeTag || '動漫致敬'}" title="點擊篩選所有「${sk.animeTag || '動漫致敬'}」主題技能">${iconHtml('fire', 11)} ${sk.animeTag || '動漫致敬'}</button>`
        : `<span class="lib-tag">經典內建</span>`;
      const eqBadge = isCurrent
        ? `<span class="lib-tag equipped-here">${iconHtml('check', 11)} 目前裝備</span>`
        : isOther
        ? `<span class="lib-tag equipped-other">已裝備於 ${eqKeyLbl}</span>`
        : '';

      const metricHtml = metric.label === '純位移'
        ? `<span class="lib-metric-utility"><strong>純位移 · ${metric.value}</strong></span>`
        : metric.label === '機能'
        ? `<span class="lib-metric-utility"><strong>${metric.value}</strong></span>`
        : `<span>${metric.label} <strong>${metric.value}</strong></span>`;

      card.innerHTML = `
        <div class="lib-card-stripe" style="background:${unlocked ? sk.color : '#555'}"></div>
        <div class="lib-card-head">
          <div class="lib-card-title" tabindex="0">
            <span>${unlocked ? skillIconHtml(sk, 15) : iconHtml('lock', 13)}</span>
            <strong>${sk.name}</strong>
          </div>
          <div class="lib-card-head-right">
            <button type="button" class="lib-fav-btn${isFav ? ' active' : ''}" title="${isFav ? '取消常用收藏' : '加入常用收藏'}" aria-label="收藏 ${sk.name}">${iconHtml(isFav ? 'star' : 'starOutline', 14)}</button>
            <span class="lib-pts-badge">${ev.totalCost}/100</span>
          </div>
        </div>
        <div class="lib-card-badges">
          <span class="lib-tag">${cat.categoryTag}</span>
          ${srcBadge}
          ${windupBadge}
          ${eqBadge}
        </div>
        <div class="lib-card-stats">
          ${metricHtml}
          <span>CD <strong>${sk.cooldown.toFixed(2)}s</strong></span>
          <span class="lib-card-trait-hint">${tags[0] || cat.categoryTag}</span>
        </div>
        ${!unlocked ? `<div class="lib-lock-banner">${iconHtml('lock', 12)} ${lockReason}</div>` : ''}
        <div class="lib-card-actions"></div>
      `;

      // Favorite star toggle (never equips card)
      const favBtn = card.querySelector('.lib-fav-btn');
      favBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleFavoriteSkill(sk.skillId);
      });

      // Clickable theme / trait tags -> instant filter!
      card.querySelectorAll('.clickable-tag').forEach((tagBtn) => {
        tagBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          audio.playUiClick();
          const kind = tagBtn.dataset.tagKind;
          const value = tagBtn.dataset.tagVal;
          const label = tagBtn.dataset.tagLabel || value;
          const cur = this.libState.tagFilter;
          if (cur && cur.kind === kind && cur.value === value) {
            this.libState.tagFilter = null;
          } else {
            this.libState.tagFilter = { kind, value, label };
          }
          this.renderSkillLibrary();
        });
      });

      // Plain-language comic tooltip on title & trait hint hover
      const titleEl = card.querySelector('.lib-card-title');
      const traitEl = card.querySelector('.lib-card-trait-hint');
      [titleEl, traitEl].forEach((anchor) => {
        if (!anchor) return;
        anchor.addEventListener('mouseenter', () => this.showLibTooltip(anchor, sk.name, skillDesc));
        anchor.addEventListener('mouseleave', () => this.hideLibTooltip());
        anchor.addEventListener('focus', () => this.showLibTooltip(anchor, sk.name, skillDesc));
        anchor.addEventListener('blur', () => this.hideLibTooltip());
      });

      const actionsEl = card.querySelector('.lib-card-actions');

      if (!unlocked) {
        const challengeBtn = document.createElement('button');
        challengeBtn.type = 'button';
        challengeBtn.className = 'lib-btn swap';
        challengeBtn.innerHTML = `${iconHtml('boss', 13)} 前往 Boss 試煉解鎖`;
        challengeBtn.addEventListener('click', () => {
          audio.playUiClick();
          this.hideLibTooltip();
          this.el.libModal.classList.add('hidden');
          this.openBossDojo();
        });
        actionsEl.appendChild(challengeBtn);
      } else if (isCurrent) {
        const curBtn = document.createElement('button');
        curBtn.type = 'button';
        curBtn.className = 'lib-btn';
        curBtn.disabled = true;
        curBtn.innerHTML = `${iconHtml('check', 12)} 已在 ${targetKeyLbl}`;
        actionsEl.appendChild(curBtn);

        const tuneBtn = document.createElement('button');
        tuneBtn.type = 'button';
        tuneBtn.className = 'lib-btn tune';
        tuneBtn.innerHTML = `${iconHtml('wrench', 12)} 微調參數`;
        tuneBtn.addEventListener('click', () => {
          audio.playUiClick();
          this.hideLibTooltip();
          this.editingUltimate = false;
          this.activeSlot = targetSlot;
          this.renderSkillDock();
          this.el.libModal.classList.add('hidden');
        });
        actionsEl.appendChild(tuneBtn);
      } else if (isOther) {
        const lockBtn = document.createElement('button');
        lockBtn.type = 'button';
        lockBtn.className = 'lib-btn';
        lockBtn.disabled = true;
        lockBtn.title = `此技能已裝備於 ${eqKeyLbl}，禁止重複攜帶`;
        lockBtn.textContent = `已於 ${eqKeyLbl}`;
        actionsEl.appendChild(lockBtn);

        const swapBtn = document.createElement('button');
        swapBtn.type = 'button';
        swapBtn.className = 'lib-btn swap';
        swapBtn.textContent = `⇄ 與 ${eqKeyLbl} 互換`;
        swapBtn.addEventListener('click', () => {
          this.swapSkillSlots(targetSlot, equippedSlot);
        });
        actionsEl.appendChild(swapBtn);
      } else {
        const equipBtn = document.createElement('button');
        equipBtn.type = 'button';
        equipBtn.className = 'lib-btn primary';
        equipBtn.textContent = `裝進 ${targetKeyLbl}`;
        equipBtn.addEventListener('click', () => {
          this.equipSkillToSlot(targetSlot, sk);
        });
        actionsEl.appendChild(equipBtn);

        const tuneBtn = document.createElement('button');
        tuneBtn.type = 'button';
        tuneBtn.className = 'lib-btn tune';
        tuneBtn.innerHTML = `${iconHtml('wrench', 12)} 微調參數`;
        tuneBtn.addEventListener('click', () => {
          this.hideLibTooltip();
          this.editingUltimate = false;
          this.equipSkillToSlot(targetSlot, sk, { closeLib: true });
        });
        actionsEl.appendChild(tuneBtn);
      }

      this.el.libCardGrid.appendChild(card);
    });
  }

  // ===== ANIME PROTOTYPE BOSS DOJO =====
  openBossDojo() {
    this.renderBossDojo();
    this.el.bossDojoModal?.classList.remove('hidden');
  }

  renderBossDojo() {
    if (!this.el.bossDojoGrid) return;
    const profile = loadProfile();
    const defeated = new Set(profile.defeatedBosses || []);
    if (this.el.bossDojoSub) {
      this.el.bossDojoSub.textContent = `已奪取 ${defeated.size} / ${ANIME_BOSSES.length} 位動漫原型絕招！打敗誰就能永久使用他的全部動漫技能、大招與原型造型！`;
    }
    if (this.el.btnSandboxUnlock) {
      this.el.btnSandboxUnlock.innerHTML = profile.sandboxUnlockAll
        ? `${iconHtml('unlock', 13)} 沙盒全開：開`
        : `${iconHtml('lock', 13)} 沙盒全開：關`;
    }

    this.el.bossDojoGrid.innerHTML = '';
    ANIME_BOSSES.forEach((boss) => {
      const isCleared = defeated.has(boss.id);
      const dropNames = boss.unlockSkillIds
        .map((id) => SKILL_BLUEPRINTS.find((s) => s.skillId === id)?.name)
        .filter(Boolean);
      const ultName = boss.unlockUltIds[0] ? ULTIMATE_CATALOG[boss.unlockUltIds[0]]?.short : '';
      const dropStr = dropNames.join('、') + (ultName ? `＋Q:${ultName}` : '');

      const card = document.createElement('div');
      card.className = `boss-card${isCleared ? ' defeated' : ''}`;
      card.innerHTML = `
        ${isCleared ? `<span class="boss-clear-tag">${iconHtml('check', 11)} 已奪取</span>` : ''}
        <div class="boss-card-top">
          <canvas class="boss-avatar-cv" width="64" height="64"></canvas>
          <div class="boss-card-meta">
            <span class="boss-card-homage" style="background:${boss.accent}">${boss.homage}</span>
            <strong class="boss-card-title">${iconHtml(boss.icon, 14)} ${boss.title}</strong>
            <span class="boss-card-hp">${boss.bossHp} HP · ${boss.difficulty === 'hell' ? '地獄強度' : '標準強度'}</span>
          </div>
        </div>
        <div class="boss-card-quote">${boss.quote}</div>
        <div class="boss-card-drops">掉落：${dropStr}</div>
        <div class="boss-card-actions">
          <button type="button" class="play-cta small tier1 btn-fight-boss">${isCleared ? '再戰 Boss' : `${iconHtml('sword', 13)} 挑戰奪技`} ${iconHtml('play', 11)}</button>
          ${isCleared || profile.sandboxUnlockAll ? `<button type="button" class="ghost-btn tier2 btn-wear-boss" title="套用此動漫原型造型">${iconHtml('avatar', 14)}</button>` : ''}
        </div>
      `;

      const cv = card.querySelector('.boss-avatar-cv');
      if (cv) {
        const bctx = cv.getContext('2d');
        bctx.fillStyle = boss.color + '28';
        bctx.fillRect(0, 0, 64, 64);
        bctx.save();
        bctx.translate(32, 34);
        drawAvatar(bctx, boss.avatar, { radius: 24, expression: 'idle', time: 0.4 });
        bctx.restore();
      }

      card.querySelector('.btn-fight-boss')?.addEventListener('click', () => {
        const check = validateBuild(this.build);
        if (!check.valid) {
          audio.playWarning();
          this.showToast(check.reason);
          return;
        }
        audio.playUiClick();
        this.el.bossDojoModal?.classList.add('hidden');
        this.onLaunchLocal?.({ ...check.build, avatar: this.playerAvatar }, '1v1', {
          mapId: boss.mapId,
          aiDifficulty: boss.difficulty,
          bo3: false,
          objective: 'deathmatch',
          boss,
        });
      });

      card.querySelector('.btn-wear-boss')?.addEventListener('click', () => {
        audio.playUiClick();
        this.playerAvatar = sanitizeAvatar(boss.avatar);
        savePlayerAvatar(this.playerAvatar);
        this.showToast(`已換上「${boss.title}」動漫原型造型！`);
      });

      this.el.bossDojoGrid.appendChild(card);
    });
  }

  // ===== CUSTOM SKILL MODAL (DELEGATED TO customSkillModal.js) =====
  openCustomSkillModal() {
    this.customSkillModal.open();
  }

  // ===== FRIEND ROOM MODAL =====
  openRoomModal(prefillCode = '') {
    this.el.roomCodeDisplay.classList.add('hidden');
    this.el.btnRoomStartNow?.classList.add('hidden');
    this.renderRoomRoster([], 2);
    this.el.roomFeedback.textContent = prefillCode ? `已自動帶入邀請房號 ${prefillCode}，點擊「驗證配點並加入」即可開戰！` : '';
    this.el.roomFeedback.className = prefillCode ? 'code-feedback ok' : 'code-feedback';
    if (prefillCode) this.el.roomCodeInput.value = prefillCode;
    this.el.roomModal.classList.remove('hidden');
  }

  async handleCreateRoom() {
    const check = validateBuild(this.build);
    if (!check.valid) {
      this.el.roomFeedback.textContent = check.reason;
      this.el.roomFeedback.className = 'code-feedback err';
      return;
    }
    const roomOptions = {
      randomBox: Boolean(this.el.roomRuleRandom?.checked),
      urfMode: Boolean(this.el.roomRuleUrf?.checked),
      noSummon: Boolean(this.el.roomRuleNoSummon?.checked),
      objective: this.el.roomRuleKoth?.checked ? 'koth' : 'deathmatch',
      maxPlayers: Number(this.el.roomMaxPlayers?.value) || 2,
      mapId: this.el.roomMapSelect?.value || 'arena',
    };
    this.el.roomFeedback.textContent = '連線至伺服器並建立房間中...';
    this.el.roomFeedback.className = 'code-feedback';
    try {
      await net.createRoom({ ...check.build, avatar: this.playerAvatar }, roomOptions);
    } catch (err) {
      this.el.roomFeedback.textContent = err.message;
      this.el.roomFeedback.className = 'code-feedback err';
    }
  }

  async handleJoinRoom() {
    const code = this.el.roomCodeInput.value.trim();
    if (!/^\d{4}$/.test(code)) {
      audio.playWarning();
      this.el.roomFeedback.textContent = '請輸入 4 位數數字房號。';
      this.el.roomFeedback.className = 'code-feedback err';
      return;
    }
    const check = validateBuild(this.build);
    if (!check.valid) {
      this.el.roomFeedback.textContent = check.reason;
      this.el.roomFeedback.className = 'code-feedback err';
      return;
    }
    this.el.roomFeedback.textContent = `正在加入房間 ${code} 並進行伺服器配點驗證...`;
    this.el.roomFeedback.className = 'code-feedback';
    try {
      await net.joinRoom(code, { ...check.build, avatar: this.playerAvatar });
    } catch (err) {
      this.el.roomFeedback.textContent = err.message;
      this.el.roomFeedback.className = 'code-feedback err';
    }
  }

  // ===== 3-ZONE COLOR WARNING TRACKS =====
  renderSliderZones(skill) {
    const setZones = (param, cssGrad, tickPct = null) => {
      this.el.zones[param].style.background = cssGrad;
      const tick = this.el.ticks[param];
      if (tickPct !== null) {
        tick.style.left = `${tickPct}%`;
        tick.classList.remove('hidden');
      } else {
        tick.classList.add('hidden');
      }
    };

    // Damage: windup triggers at >36 (32.5% of 10..90), exponential spikes >60 (62.5%)
    const dmgWarnPct = skill.type === 'dash' ? 30 : 32.5;
    setZones(
      'damage',
      `linear-gradient(to right, #B8FF00 0%, #B8FF00 ${dmgWarnPct}%, #FFE600 ${dmgWarnPct}%, #FFE600 66%, #FF1E6E 66%, #FF1E6E 100%)`,
      skill.type === 'summon' ? null : dmgWarnPct
    );

    // Size: windup triggers at >48 (42.2% of 10..100)
    const sizeWarnPct = skill.type === 'shield' ? 50 : 42.2;
    setZones(
      'size',
      `linear-gradient(to right, #00D4FF 0%, #00D4FF ${sizeWarnPct}%, #FFE600 ${sizeWarnPct}%, #FFE600 72%, #FF1E6E 72%, #FF1E6E 100%)`,
      skill.type === 'summon' ? null : sizeWarnPct
    );

    // Speed/Range: efficient -> yellow -> pink extreme cost
    setZones(
      'speedRange',
      'linear-gradient(to right, #1D5BFF 0%, #1D5BFF 55%, #FFE600 55%, #FFE600 82%, #FF1E6E 82%, #FF1E6E 100%)',
      null
    );

    // Cooldown (0.35..6.0 — LEFT side is ultra-short high cost!)
    setZones(
      'cooldown',
      'linear-gradient(to right, #FF1E6E 0%, #FF1E6E 16%, #FFE600 16%, #FFE600 38%, #B8FF00 38%, #B8FF00 100%)',
      null
    );

    // Count (1..7)
    setZones(
      'count',
      'linear-gradient(to right, #B8FF00 0%, #B8FF00 35%, #FFE600 35%, #FFE600 68%, #FF1E6E 68%, #FF1E6E 100%)',
      null
    );
  }

  getDummyCanvasCoords(e) {
    const rect = this.dummyCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * this.dummyCanvas.width,
      y: ((e.clientY - rect.top) / rect.height) * this.dummyCanvas.height,
    };
  }

  setPaused(paused) {
    this.isPaused = paused;
    if (paused) this.dummyKeys.clear();
  }

  /**
   * Returns true ONLY when the user is actually typing in a text field, has a modal open, or left the workshop.
   * Sliders (input[type="range"]) and checkboxes NEVER block WASD/Space practice controls!
   */
  isPracticeInputBlocked() {
    if (this.isPaused) return true;
    const ae = document.activeElement;
    if (ae) {
      const tag = ae.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (tag === 'INPUT') {
        const t = (ae.type || 'text').toLowerCase();
        if (t !== 'range' && t !== 'checkbox' && t !== 'radio' && t !== 'button') return true;
      }
    }
    if (document.querySelector('.modal-backdrop:not(.hidden)')) return true;
    return false;
  }

  applyStarterLoadout(loadout) {
    if (!loadout || !Array.isArray(loadout.skillIds)) return;
    const resolved = loadout.skillIds.map((id) => {
      const bp = SKILL_BLUEPRINTS.find((b) => b.skillId === id) || SKILL_BLUEPRINTS[0];
      return sanitizeSkill({ ...bp });
    });
    if (resolved.length !== SKILL_SLOT_COUNT) return;
    this.build.skills = resolved;
    this.activeSlot = 0;
    this.editingUltimate = false;
    this.lockFlashTimer = 0;
    this.lockFlashMsg = '';
    this.highestCostHintParam = null;
    this.syncDummyCharges();
    this.renderAll();
    audio.playSlotRoll();
    this.showToast(`已套用「${loadout.name}」3 招零重複流派！直接移動或開火試打`);
  }

  renderStarterLoadouts() {
    const host = this.el.starterLoadoutList;
    if (!host) return;
    const curIds = this.build.skills.map((s) => s.skillId);
    host.innerHTML = '';
    STARTER_LOADOUTS.forEach((lo) => {
      const isActive = lo.skillIds.every((id, idx) => curIds[idx] === id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'starter-card' + (isActive ? ' active' : '');
      const lv = lo.level || (lo.stars.includes('3') ? 3 : lo.stars.includes('2') ? 2 : 1);
      const chipsHtml = lo.skillIds
        .map((id, idx) => {
          const bp = SKILL_BLUEPRINTS.find((b) => b.skillId === id);
          const keyLbl = getSkillKeyLabel(idx);
          return `<span class="loadout-skill-chip"><span class="chip-keycap">${keyLbl}</span>${skillIconHtml(bp, 14)}<span class="chip-name">${bp?.name || id}</span></span>`;
        })
        .join('');
      card.innerHTML = `
        <div class="starter-card-head">
          <strong>${lo.name}</strong>
          <span class="starter-stars lv${lv}">${lo.stars}</span>
        </div>
        <div class="starter-card-desc">${lo.desc}</div>
        <div class="starter-card-chips">${chipsHtml}</div>
      `;
      card.addEventListener('click', () => {
        card.blur();
        this.applyStarterLoadout(lo);
      });
      host.appendChild(card);
    });
  }

  resetActiveSkillToDefault() {
    if (this.editingUltimate) {
      const curType = this.build.ultimate?.type || DEFAULT_ULTIMATE.type;
      const def = ULTIMATE_CATALOG[curType] || ULTIMATE_CATALOG.kame_beam;
      this.build.ultimate = sanitizeUltimate({ type: curType, ...def.defaults });
      this.dummyState.player.ultEnergy = 100;
      audio.playUiClick();
      this.renderAll();
      this.showToast(`↺ 已還原大招「${def.name}」預設配點`);
      return;
    }
    const cur = this.build.skills[this.activeSlot];
    const bp =
      SKILL_BLUEPRINTS.find((b) => b.skillId === cur.skillId) ||
      DEFAULT_LOADOUT.skills[this.activeSlot] ||
      SKILL_BLUEPRINTS[this.activeSlot];
    this.build.skills[this.activeSlot] = sanitizeSkill({ ...bp });
    this.lockFlashTimer = 0;
    this.lockFlashMsg = '';
    this.highestCostHintParam = null;
    this.syncDummyCharges();
    audio.playUiClick();
    this.renderAll();
    this.showToast(`↺ 已還原「${this.build.skills[this.activeSlot].name}」預設數值`);
  }

  openTelemetryModal(initialTab = 'baseline') {
    this.teleState.tab = initialTab;
    this.teleState.sortKey = initialTab === 'combat' ? 'avgDamage' : 'efficiency';
    this.teleState.sortDir = -1;
    this.renderTelemetryModal();
    this.el.telemetryModal?.classList.remove('hidden');
  }

  renderTelemetryModal() {
    const st = this.teleState;
    const isCombat = st.tab === 'combat';
    this.el.tabTeleBaseline?.classList.toggle('active', !isCombat);
    this.el.tabTeleCombat?.classList.toggle('active', isCombat);
    this.el.teleCatPills?.forEach((p) => p.classList.toggle('active', p.dataset.tcat === st.cat));

    const combatData = buildCombatTable();
    if (this.el.teleMatchCount) {
      this.el.teleMatchCount.textContent = `已累計 ${combatData.totalMatches} 場實戰數據（含玩家與 AI 紀錄）`;
    }

    const cols = isCombat
      ? [
          { key: 'name', label: '技能名稱', align: 'left' },
          { key: 'catLabel', label: '分類' },
          { key: 'matches', label: '場次' },
          { key: 'totalDamage', label: '累計傷害' },
          { key: 'avgDamage', label: '場均傷害' },
          { key: 'maxHit', label: '單擊最高' },
          { key: 'maxCombo', label: '最高連擊' },
          { key: 'kills', label: '擊殺數' },
          { key: 'winRate', label: '勝率%' },
          { key: 'status', label: '評級' },
        ]
      : [
          { key: 'name', label: '技能名稱', align: 'left' },
          { key: 'catLabel', label: '分類' },
          { key: 'cost', label: '點數' },
          { key: 'dps', label: '理論 DPS' },
          { key: 'burst', label: '單次爆發' },
          { key: 'cooldown', label: '冷卻(s)' },
          { key: 'efficiency', label: '性價比(DPS/點)' },
          { key: 'status', label: '平衡評級' },
        ];

    if (this.el.teleThead) {
      this.el.teleThead.innerHTML = `<tr>${cols
        .map((c) => {
          const arrow = st.sortKey === c.key ? (st.sortDir > 0 ? ' ▲' : ' ▼') : '';
          const cls = c.align === 'left' ? 'left' : '';
          return `<th class="${cls}" data-sort="${c.key}">${c.label}${arrow}</th>`;
        })
        .join('')}</tr>`;
      this.el.teleThead.querySelectorAll('th[data-sort]').forEach((th) => {
        th.addEventListener('click', () => {
          const k = th.dataset.sort;
          if (st.sortKey === k) st.sortDir = -st.sortDir;
          else {
            st.sortKey = k;
            st.sortDir = k === 'name' || k === 'catLabel' || k === 'cooldown' ? 1 : -1;
          }
          audio.playUiClick();
          this.renderTelemetryModal();
        });
      });
    }

    if (this.el.teleCatSummary) {
      if (isCombat && combatData.categorySummary.length > 0) {
        this.el.teleCatSummary.classList.remove('hidden');
        this.el.teleCatSummary.innerHTML = combatData.categorySummary
          .sort((a, b) => b.avgDamage - a.avgDamage)
          .map(
            (c) =>
              `<span class="tele-cat-chip"><strong>${c.catLabel}</strong> 場均 ${c.avgDamage} · 勝率 ${c.winRate}% · ${c.kills}殺</span>`
          )
          .join('');
      } else {
        this.el.teleCatSummary.classList.add('hidden');
        this.el.teleCatSummary.innerHTML = '';
      }
    }

    let rows = isCombat ? combatData.rows : buildBaselineTable(this.savedCustomSkills);
    if (st.cat !== 'all') rows = rows.filter((r) => r.type === st.cat);

    const statusRank = { op: 3, balanced: 2, utility: 1, weak: 0 };
    rows.sort((a, b) => {
      const k = st.sortKey;
      const va = k === 'status' ? statusRank[a.status] ?? 1 : a[k];
      const vb = k === 'status' ? statusRank[b.status] ?? 1 : b[k];
      if (typeof va === 'string' && typeof vb === 'string') return va.localeCompare(vb, 'zh-Hant') * st.sortDir;
      return ((Number(va) || 0) - (Number(vb) || 0)) * st.sortDir;
    });

    if (this.el.teleTbody) {
      if (!rows.length) {
        this.el.teleTbody.innerHTML = `<tr><td colspan="${cols.length}" class="tele-empty">${
          isCombat ? '尚無實戰數據！打完一場 1v1 或多人對戰（或在訓練場試打）後即可自動記錄。' : '此分類目前沒有技能。'
        }</td></tr>`;
      } else {
        this.el.teleTbody.innerHTML = rows
          .map((r) => {
            const badgeIcon = r.status === 'op' ? iconHtml('fire', 11) : r.status === 'weak' ? iconHtml('snowflake', 11) : r.status === 'balanced' ? iconHtml('check', 11) : '';
            const badge = `<span class="tele-badge ${r.status}">${badgeIcon} ${r.statusLabel}</span>`;
            const rowCls = r.status === 'op' ? 'row-op' : '';
            if (isCombat) {
              return `<tr class="${rowCls}">
                <td class="left"><strong>${r.name}</strong></td>
                <td>${r.catLabel}</td>
                <td>${r.matches}</td>
                <td>${r.totalDamage}</td>
                <td><strong>${r.avgDamage}</strong></td>
                <td>${r.maxHit}</td>
                <td>${r.maxCombo}</td>
                <td>${r.kills}</td>
                <td>${r.matches > 0 ? `${r.winRate}%` : '—'}</td>
                <td>${badge}</td>
              </tr>`;
            }
            return `<tr class="${rowCls}">
              <td class="left"><strong>${r.name}</strong></td>
              <td>${r.catLabel}</td>
              <td>${r.cost}</td>
              <td><strong>${r.dps}</strong></td>
              <td>${r.burst}</td>
              <td>${r.cooldown.toFixed(2)}s</td>
              <td><strong>${r.efficiency.toFixed(2)}</strong></td>
              <td>${badge}</td>
            </tr>`;
          })
          .join('');
      }
    }
  }

  downloadTelemetryCsv() {
    const csv = exportTelemetryCsv(this.teleState.tab, this.savedCustomSkills);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neon-forge-${this.teleState.tab}-table.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.showToast('⬇ 已匯出 CSV 分析報表！');
  }

  showBudgetLockNotice(msg) {
    this.lockFlashMsg = msg;
    this.lockFlashTimer = 2.6;
  }

  renderAll() {
    this.renderSkillDock();
    this.updateLaunchButton();
  }

  renderSlotsAndStageBar() {
    for (let i = 0; i < SKILL_SLOT_COUNT; i++) {
      const ev = evaluateSkill(this.build.skills[i]);
      const cat = SKILL_CATEGORIES[ev.skill.type];
      const keyLbl = getSkillKeyLabel(i);
      const slotKeyEl = this.el.slotCards[i]?.querySelector('.ab-key');
      if (slotKeyEl) slotKeyEl.textContent = keyLbl;
      const stageKeyEl = document.querySelector(`#stage-ab-${i} .stage-ab-key`);
      if (stageKeyEl) stageKeyEl.textContent = keyLbl;
      this.el.slotCats[i].textContent = cat.categoryTag;
      this.el.slotIcons[i].innerHTML = skillIconHtml(ev.skill, 15);
      this.el.slotNames[i].textContent = ev.skill.name;
      this.el.slotCosts[i].textContent = `${ev.totalCost}/100`;
      this.el.slotCosts[i].classList.toggle('over', !ev.valid);
      this.el.slotCards[i].classList.toggle('active', !this.editingUltimate && i === this.activeSlot);
      this.el.stageAbNames[i].textContent = ev.skill.name;
    }

    if (!this.build.ultimate) this.build.ultimate = sanitizeUltimate(DEFAULT_ULTIMATE);
    const ultEv = evaluateUltimate(this.build.ultimate);
    const ultKeyLbl = getSkillKeyLabel('ult');
    if (this.el.slotUltCard) {
      const ultKeyEl = this.el.slotUltCard.querySelector('.ab-key.ult-key');
      if (ultKeyEl) ultKeyEl.textContent = `${ultKeyLbl} 大招`;
      this.el.slotUltCard.classList.toggle('active', Boolean(this.editingUltimate));
      this.el.slotUltCost.textContent = `${ultEv.totalCost}/100`;
      this.el.slotUltCost.classList.toggle('over', !ultEv.valid);
      this.el.slotUltIcon.innerHTML = iconHtml(ultEv.def.icon, 14);
      this.el.slotUltName.textContent = ultEv.def.name;
    }
    const stageUltKeyEl = document.querySelector('#stage-ab-ult .stage-ab-key');
    if (stageUltKeyEl) stageUltKeyEl.textContent = ultKeyLbl;
    if (this.el.stageAbNameUlt) {
      this.el.stageAbNameUlt.textContent = ultEv.def.name;
    }
  }

  renderSkillDock() {
    this.renderSlotsAndStageBar();

    const isUlt = Boolean(this.editingUltimate);
    const isStarter = !isUlt && this.dockMode === 'starter';
    this.el.dockModeStrip?.classList.toggle('hidden', isUlt);
    this.el.btnModeStarter?.classList.toggle('active', isStarter);
    this.el.btnModePro?.classList.toggle('active', !isStarter);
    this.el.starterLoadoutsPanel?.classList.toggle('hidden', !isStarter);
    this.el.budgetCard?.classList.toggle('hidden', isStarter);
    this.el.skillModStrip?.classList.toggle('hidden', isUlt || isStarter);
    this.el.skillSlidersWrap?.classList.toggle('hidden', isUlt || isStarter);
    this.el.dockFooterTop?.classList.toggle('hidden', isUlt || isStarter);
    this.el.ultEditorPanel?.classList.toggle('hidden', !isUlt);
    if (isUlt) {
      this.el.skillSpecialBar?.classList.add('hidden');
      this.renderUltimateDock();
      return;
    }
    if (isStarter) {
      this.el.skillSpecialBar?.classList.add('hidden');
      this.renderStarterLoadouts();
    }

    const skill = this.build.skills[this.activeSlot];
    const ev = evaluateSkill(skill);

    this.el.budgetCard.classList.toggle('over-budget', !ev.valid);
    this.el.budgetUsedText.textContent = String(ev.totalCost);
    this.el.skillDpsText.textContent = ev.theoreticalDps > 0 ? String(ev.theoreticalDps) : '—';

    if (skill.type === 'aoe') {
      this.el.skillWindupPill.textContent = `拋物 ${ev.physics.grenadeFlightSec.toFixed(2)}s`;
      this.el.skillWindupPill.classList.add('active');
    } else if (ev.hasWindup) {
      this.el.skillWindupPill.textContent = `紅圈 ${ev.windupSec.toFixed(2)}s`;
      this.el.skillWindupPill.classList.add('active');
    } else {
      this.el.skillWindupPill.textContent = '瞬發';
      this.el.skillWindupPill.classList.remove('active');
    }

    const denom = Math.max(BUDGET_MAX, ev.totalCost);
    this.el.skillStackedBar.innerHTML = SKILL_SEG_COLORS.map((seg) => {
      const pts = ev.breakdown[seg.key] || 0;
      if (pts <= 0) return '';
      const pct = (pts / denom) * 100;
      const bg = !ev.valid ? '#FF1E6E' : seg.color;
      return `<div class="gauge-seg" style="width:${pct}%;background:${bg}" title="${seg.label}: +${pts}"></div>`;
    }).join('');

    this.el.budgetWarning.classList.remove('tip');
    if (!ev.valid) {
      this.el.budgetWarning.textContent = `超出 100 點上限（目前 ${ev.totalCost} 點），請調降數值。`;
    } else if (this.lockFlashTimer > 0 && this.lockFlashMsg) {
      this.el.budgetWarning.textContent = this.lockFlashMsg;
    } else if (skill.type === 'dash' && !skill.hasDamage) {
      this.el.budgetWarning.classList.add('tip');
      this.el.budgetWarning.textContent = '純位移無傷害：省下傷害預算，自由分配多段與距離！';
    } else if (skill.type === 'summon') {
      this.el.budgetWarning.classList.add('tip');
      this.el.budgetWarning.textContent = `場上上限 ${ev.physics.maxActiveMinions} 隻（${ev.physics.minionHp} HP · ${ev.physics.minionDamage} 傷）`;
    } else if (ev.breakdown.synergy >= 8) {
      this.el.budgetWarning.textContent = `高爆發協同懲罰 +${ev.breakdown.synergy} pts`;
    } else if (ev.modifierDef && ev.modifierDef.id !== 'none') {
      this.el.budgetWarning.classList.add('tip');
      this.el.budgetWarning.textContent = `[改造] ${ev.modifierDef.label}：${ev.modifierDef.desc}`;
    } else {
      this.el.budgetWarning.textContent = '';
    }

    // Render 1-line Special Modifier pills for active category
    const costModEl = document.getElementById('cost-modifier');
    const activeModCost = ev.breakdown.modifier || 0;
    if (costModEl) {
      if (activeModCost > 0) {
        costModEl.textContent = `+${activeModCost}`;
        costModEl.classList.remove('hidden');
      } else {
        costModEl.textContent = '';
        costModEl.classList.add('hidden');
      }
    }
    if (this.el.skillModPills) {
      const mods = SKILL_MODIFIERS[skill.type] || [];
      this.el.skillModPills.innerHTML = '';
      mods.forEach((m) => {
        const isActiveMod = (skill.modifier || 'none') === m.id;
        const isNone = m.id === 'none' || m.cost <= 0;
        let isLocked = false;
        if (!isActiveMod && this.hardLock && m.cost > 0) {
          const probe = { ...skill, modifier: m.id };
          if (!evaluateSkill(probe).valid) {
            probe.damage = clampParamToBudget(probe, 'damage', SKILL_LIMITS.damage.min);
            if (!evaluateSkill(probe).valid) {
              probe.cooldown = clampParamToBudget(probe, 'cooldown', SKILL_LIMITS.cooldown.max);
            }
            if (!evaluateSkill(probe).valid) isLocked = true;
          }
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'mod-pill' +
          (isNone ? ' mod-none' : ' mod-paid') +
          (isActiveMod ? ' active' : '') +
          (isLocked ? ' mod-locked' : '');
        btn.title = isLocked
          ? `${m.label} (+${m.cost} pts) 目前超出 100 點預算上限，請先調降其他屬性`
          : `${m.label}${m.cost > 0 ? ` (+${m.cost} pts)` : ''}：${m.desc}`;
        const shortLabel = m.short || m.label;
        btn.textContent = m.cost > 0 ? `${shortLabel}+${m.cost}` : shortLabel;
        btn.addEventListener('click', () => {
          btn.blur();
          if (skill.modifier === m.id) return;
          const prevMod = skill.modifier || 'none';
          skill.modifier = m.id;
          if (this.hardLock && !evaluateSkill(skill).valid) {
            skill.damage = clampParamToBudget(skill, 'damage', SKILL_LIMITS.damage.min);
            if (!evaluateSkill(skill).valid) {
              skill.cooldown = clampParamToBudget(skill, 'cooldown', SKILL_LIMITS.cooldown.max);
            }
            if (!evaluateSkill(skill).valid) {
              skill.modifier = prevMod;
              this.triggerBudgetWallHit(evaluateSkill(skill));
              this.showBudgetLockNotice(`啟用「${m.label} (+${m.cost}點)」會超過 100 點上限，請先調降其他屬性！`);
              audio.playWarning();
              this.renderSkillDock();
              return;
            }
          }
          audio.playUiClick();
          this.ghostPreview.alpha = 0.85;
          this.renderAll();
        });
        this.el.skillModPills.appendChild(btn);
      });
    }

    const isDash = skill.type === 'dash';
    const isShield = skill.type === 'shield';
    const isAoe = skill.type === 'aoe';
    const isSummon = skill.type === 'summon';
    const isMelee = skill.type === 'melee';
    const isTether = skill.type === 'tether';
    this.el.skillSpecialBar.classList.toggle('hidden', isStarter || (!isDash && !isShield && !isSummon && !isMelee));

    if (isDash || isShield || isSummon || isMelee) {
      this.el.specialDamageGroup.classList.toggle('hidden', isSummon || isMelee);
      this.el.specialSegmentsGroup.classList.toggle('hidden', !isDash && !isMelee);
      this.el.specialSummonGroup.classList.toggle('hidden', !isSummon);
      this.el.specialMeleeShapeGroup?.classList.toggle('hidden', !isMelee);

      if (isDash || isShield) {
        this.el.specialDamageLabel.textContent = isDash ? '模式' : '反擊';
        this.el.btnDmgOff.textContent = isDash ? '無傷害純閃' : '純防禦盾';
        this.el.btnDmgOn.textContent = isDash ? '附帶斬擊' : '附帶震波';
        this.el.btnDmgOff.classList.toggle('active', !skill.hasDamage);
        this.el.btnDmgOn.classList.toggle('active', skill.hasDamage);
      }
      const setExtraCost = (el, pts) => {
        if (!el) return;
        if (pts > 0) {
          el.textContent = `+${pts}`;
          el.classList.remove('hidden');
        } else {
          el.textContent = '';
          el.classList.add('hidden');
        }
      };
      if (isDash || isMelee) {
        this.el.dashSegmentBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.seg) === skill.dashSegments));
        setExtraCost(this.el.costDashSegments, ev.breakdown.count);
      }
      if (isMelee) {
        const curSh = skill.meleeShape || 'cone';
        this.el.meleeShapeBtns?.forEach((b) => b.classList.toggle('active', b.dataset.shape === curSh));
        setExtraCost(this.el.costMeleeShape, getMeleeShapeDef(curSh).cost);
      }
      if (isSummon) {
        this.el.summonCountBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.sum) === skill.summonCount));
        setExtraCost(this.el.costSummonCount, ev.breakdown.count);
      }
    }

    this.el.rows.damage.classList.toggle('hidden', (isDash || isShield) && !skill.hasDamage);
    this.el.rows.size.classList.toggle('hidden', isDash && !skill.hasDamage);
    this.el.rows.count.classList.toggle('hidden', isDash || isShield || isSummon || isMelee || isTether);

    // Highlight highest-cost row when wall-hit hint is active!
    Object.entries(this.el.rows).forEach(([param, rowEl]) => {
      const isHint = this.highestCostHintTimer > 0 && this.highestCostHintParam === param;
      rowEl.classList.toggle('highest-cost-hint', isHint);
      const badge = rowEl.querySelector('.high-cost-badge');
      if (badge) badge.classList.toggle('hidden', !isHint);
    });

    this.el.labels.damage.textContent = isDash ? '單段傷害' : isShield ? '震波傷害' : isSummon ? '小怪攻擊' : isMelee ? '單斬威力' : isTether ? '鎖鏈傷害' : '單發傷害';
    this.el.labels.size.textContent = isDash ? '斬擊寬度' : isShield ? '護盾量 / 半徑' : isAoe ? '爆圈範圍' : isSummon ? '小怪血量' : isMelee ? '刀弧範圍' : isTether ? '鉤頭 / 拉力' : '彈體大小';
    this.el.labels.speedRange.textContent = isDash ? '位移長短' : isShield ? '持續時間' : isAoe ? '投擲距離' : isSummon ? '存活 / 移速' : isMelee ? '擊飛 / 刀波' : isTether ? '鎖鏈射程' : '彈速 / 射程';
    this.el.labels.cooldown.textContent = isDash || isMelee ? '充能冷卻' : '冷卻時間';
    this.el.labels.count.textContent = skill.fxStyle === 'wrecking_ball' ? '鐵球顆數' : isAoe ? '投擲顆數' : skill.fxStyle === 'ora_fists' ? '連拳數量' : '發射數量';

    this.el.sliders.damage.value = String(skill.damage);
    this.el.sliders.size.value = String(skill.size);
    this.el.sliders.speedRange.value = String(skill.speedRange);
    this.el.sliders.cooldown.value = String(skill.cooldown);
    this.el.sliders.count.value = String(skill.count);

    this.renderSliderZones(skill);

    this.el.vals.damage.textContent = isSummon ? `${ev.physics.minionDamage}/發` : isTether ? `${ev.physics.tetherDamage}` : `${skill.damage}`;
    this.el.vals.size.textContent = isDash
      ? `${ev.physics.dashWidth}px`
      : isShield
      ? `${ev.physics.shieldAmount}盾 · ${ev.physics.shieldPulseRadius}px`
      : isAoe
      ? `${ev.physics.aoeRadius}px`
      : isSummon
      ? `${ev.physics.minionHp} HP`
      : isMelee
      ? `${ev.physics.meleeRadius}px · ${Math.round((ev.physics.meleeArc * 180) / Math.PI)}°`
      : isTether
      ? `寬${ev.physics.tetherHookRadius} · 拉${Math.round(ev.physics.tetherPullRatio * 100)}%`
      : `${ev.physics.projRadius}px`;
    this.el.vals.speedRange.textContent = isDash
      ? `${ev.physics.dashDist}px (總${ev.physics.dashDist * skill.dashSegments})`
      : isShield
      ? `${ev.physics.shieldDuration.toFixed(1)}s`
      : isAoe
      ? `${ev.physics.aoeRange}px`
      : isSummon
      ? `${ev.physics.minionDuration}s · 速${ev.physics.minionSpeed}`
      : isMelee
      ? `擊飛${ev.physics.knockback} · 波${ev.physics.meleeWaveRange}`
      : isTether
      ? `距${ev.physics.tetherRange}px · 速${ev.physics.tetherSpeed}`
      : `速${ev.physics.projSpeed} · 距${ev.physics.projRange}`;
    this.el.vals.cooldown.textContent = `${skill.cooldown.toFixed(2)}s`;
    this.el.vals.count.textContent = isAoe
      ? `${skill.count} 顆`
      : skill.fxStyle === 'ora_fists'
      ? `${skill.count * 2} 拳`
      : `${skill.count} 發`;

    this.el.costs.damage.textContent = `耗點 +${ev.breakdown.damage} pts`;
    this.el.costs.size.textContent = `耗點 +${ev.breakdown.size} pts`;
    this.el.costs.speedRange.textContent = `耗點 +${ev.breakdown.speedRange} pts`;
    this.el.costs.cooldown.textContent = `耗點 +${ev.breakdown.cooldown} pts`;
    this.el.costs.count.textContent = `耗點 +${ev.breakdown.count} pts`;

    this.el.skillNameInput.value = skill.name;
    this.el.skillColorSwatches.innerHTML = '';
    const activeChroma = sanitizeChroma(skill.chroma, skill.color);
    SKILL_CHROMAS.forEach((ch) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-dot' + (ch.id === activeChroma ? ' active' : '') + (ch.kind !== 'solid' ? ' special-chroma' : '');
      btn.style.background = ch.swatch;
      btn.title = `${ch.label}（套用於此技能特效）`;
      btn.dataset.chroma = ch.id;
      btn.addEventListener('click', () => {
        audio.playUiClick();
        skill.chroma = ch.id;
        skill.color = ch.color;
        btn.blur();
        this.renderSkillDock();
      });
      this.el.skillColorSwatches.appendChild(btn);
    });
  }

  renderUltimateDock() {
    if (!this.build.ultimate) this.build.ultimate = sanitizeUltimate(DEFAULT_ULTIMATE);
    const ev = evaluateUltimate(this.build.ultimate);
    const u = ev.ultimate;
    const ph = ev.physics;

    this.el.budgetCard.classList.toggle('over-budget', !ev.valid);
    this.el.budgetUsedText.textContent = String(ev.totalCost);
    this.el.skillDpsText.textContent = `${ph.fullChargeSec}s充`;
    this.el.skillWindupPill.textContent = `殺+${ph.energyOnKill}%`;
    this.el.skillWindupPill.classList.add('active');

    const ultSegs = [
      { key: 'power', color: '#FF1E6E', label: '威力' },
      { key: 'scale', color: '#00D4FF', label: '範圍' },
      { key: 'duration', color: '#B8FF00', label: '持續' },
      { key: 'chargeSpeed', color: '#9B4DFF', label: '充能' },
      { key: 'synergy', color: '#FF6B00', label: '協同懲罰' },
    ];
    const denom = Math.max(BUDGET_MAX, ev.totalCost);
    this.el.skillStackedBar.innerHTML = ultSegs.map((seg) => {
      const pts = ev.breakdown[seg.key] || 0;
      if (pts <= 0) return '';
      const pct = (pts / denom) * 100;
      const bg = !ev.valid ? '#FF1E6E' : seg.color;
      return `<div class="gauge-seg" style="width:${pct}%;background:${bg}" title="${seg.label}: +${pts}"></div>`;
    }).join('');

    this.el.budgetWarning.classList.remove('tip');
    if (!ev.valid) {
      this.el.budgetWarning.textContent = `大招超出 100 點上限（目前 ${ev.totalCost} 點），請調降數值。`;
    } else if (this.lockFlashTimer > 0 && this.lockFlashMsg) {
      this.el.budgetWarning.textContent = this.lockFlashMsg;
    } else {
      this.el.budgetWarning.classList.add('tip');
      this.el.budgetWarning.textContent = `按 ${getSkillKeyLabel('ult')} 鍵施放！自然 +${ph.energyPerSec}%/秒 · 擊殺敵人 +${ph.energyOnKill}%`;
    }

    if (this.el.ultDescText) this.el.ultDescText.innerHTML = `${iconHtml(ev.def.icon, 14)} ${ev.def.name}：${ev.def.desc}`;

    this.el.ultLabels.power.textContent = ev.def.labels.power;
    this.el.ultLabels.scale.textContent = ev.def.labels.scale;
    this.el.ultLabels.duration.textContent = ev.def.labels.duration;
    this.el.ultLabels.chargeSpeed.textContent = ev.def.labels.chargeSpeed;

    this.el.ultSliders.power.value = String(u.power);
    this.el.ultSliders.scale.value = String(u.scale);
    this.el.ultSliders.duration.value = String(u.duration);
    this.el.ultSliders.chargeSpeed.value = String(u.chargeSpeed);

    if (u.type === 'kame_beam') {
      this.el.ultVals.power.textContent = `${ph.beamTickDamage}傷/段`;
      this.el.ultVals.scale.textContent = `寬 ${ph.beamWidth}px`;
      this.el.ultVals.duration.textContent = `${ph.beamDuration.toFixed(2)}s`;
    } else if (u.type === 'shrine_domain') {
      this.el.ultVals.power.textContent = `${ph.domainSlashDamage}斬/跳`;
      this.el.ultVals.scale.textContent = `半徑 ${ph.domainRadius}px`;
      this.el.ultVals.duration.textContent = `${ph.domainDuration.toFixed(1)}s`;
    } else if (u.type === 'the_world') {
      this.el.ultVals.power.textContent = `終結 ${ph.stopFinishDamage}傷`;
      this.el.ultVals.scale.textContent = `半徑 ${ph.stopRadius}px`;
      this.el.ultVals.duration.textContent = `凍結 ${ph.stopDuration.toFixed(1)}s`;
    } else if (u.type === 'serious_punch') {
      this.el.ultVals.power.textContent = `${ph.punchDamage} 重擊`;
      this.el.ultVals.scale.textContent = `寬 ${ph.punchWidth}px`;
      this.el.ultVals.duration.textContent = `長 ${ph.punchLength}px`;
    } else if (u.type === 'meteor_drop') {
      this.el.ultVals.power.textContent = `${ph.meteorDamage} 爆傷`;
      this.el.ultVals.scale.textContent = `半徑 ${ph.meteorRadius}px`;
      this.el.ultVals.duration.textContent = `焦土 ${ph.craterDuration.toFixed(1)}s`;
    } else {
      this.el.ultVals.power.textContent = `+${ph.awakenHeal}血 · ${ph.awakenDmgMul}x傷`;
      this.el.ultVals.scale.textContent = `震波 ${ph.awakenPulseRadius}px`;
      this.el.ultVals.duration.textContent = `${ph.awakenDuration.toFixed(1)}s`;
    }
    this.el.ultVals.chargeSpeed.textContent = `+${ph.energyPerSec}%/s · 殺+${ph.energyOnKill}%`;

    this.el.ultCosts.power.textContent = `耗點 +${ev.breakdown.power} pts`;
    this.el.ultCosts.scale.textContent = `耗點 +${ev.breakdown.scale} pts`;
    this.el.ultCosts.duration.textContent = `耗點 +${ev.breakdown.duration} pts`;
    this.el.ultCosts.chargeSpeed.textContent = `耗點 +${ev.breakdown.chargeSpeed} pts`;
  }

  updateLaunchButton() {
    this.el.btnPlay.disabled = !validateBuild(this.build).valid;
  }

  // ===== PRACTICE RANGE ULTIMATE (Q KEY — SHARED ultimates.js) =====
  fireDummyUltimate() {
    const st = this.dummyState;
    const p = st.player;
    if ((p.ultEnergy || 0) < 100) {
      audio.playCdReject();
      st.cursorReject = { slot: null, x: this.dummyMouse.x, y: this.dummyMouse.y, remain: Math.ceil((100 - p.ultEnergy) / 22), timer: 0.35, maxTimer: 0.35 };
      return;
    }
    const res = triggerUltimateCast(st, p, this.build.ultimate || DEFAULT_ULTIMATE, this.dummyMouse.x, this.dummyMouse.y, {
      worldW: this.stageW,
      worldH: this.stageH,
      casterName: 'YOU',
      avatar: this.playerAvatar,
      onExpr: (f, expr, dur) => { f.expr = expr; f.exprTimer = dur; },
      onAwakenStart: (f, ph) => {
        f.shieldHp = Math.max(f.shieldHp, ph.awakenHeal);
        f.shieldTimer = Math.max(f.shieldTimer, ph.awakenDuration);
        st.slashes.push({ kind: 'shield_wave', x: f.x, y: f.y, r: ph.awakenPulseRadius, color: COMIC_PALETTE.yellow, life: 0.4, maxLife: 0.4 });
        st.floatTexts.push({ x: f.x, y: f.y - 44, text: '超級覺醒!!', bg: COMIC_PALETTE.yellow, size: 18, isComicPop: true, tilt: -0.08, life: 0.9, maxLife: 0.9 });
      },
    });
    if (!res.ok) {
      audio.playWarning();
      this.showToast(res.reason);
    }
  }

  // ===== CODE MODAL =====
  openCodeModal() {
    this.el.libModal?.classList.add('hidden');
    this.el.codeFeedback.textContent = '';
    this.el.codeFeedback.className = 'code-feedback';
    try {
      this.el.codeTextarea.value = exportBuildCode(this.build);
    } catch (err) {
      this.el.codeTextarea.value = '';
      this.el.codeFeedback.textContent = `目前無法匯出：${err.message}`;
      this.el.codeFeedback.className = 'code-feedback err';
    }
    this.el.codeModal.classList.remove('hidden');
  }

  async copyCurrentCode() {
    try {
      const code = exportBuildCode(this.build);
      this.el.codeTextarea.value = code;
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(code);
      else {
        this.el.codeTextarea.select();
        document.execCommand('copy');
      }
      audio.playUiClick();
      this.el.codeFeedback.textContent = '已複製 3 技能配點代碼！';
      this.el.codeFeedback.className = 'code-feedback ok';
    } catch (err) {
      audio.playWarning();
      this.el.codeFeedback.textContent = `無法複製：${err.message}`;
      this.el.codeFeedback.className = 'code-feedback err';
    }
  }

  handleImportCode() {
    const res = importBuildCode(this.el.codeTextarea.value);
    if (!res.valid) {
      audio.playWarning();
      this.el.codeFeedback.textContent = `匯入遭拒：${res.reason}`;
      this.el.codeFeedback.className = 'code-feedback err';
      return;
    }
    audio.playUiClick();
    this.build = res.build;
    this.syncDummyCharges();
    this.renderAll();
    this.el.codeFeedback.textContent = '驗證通過！已載入 3 招技能配置。';
    this.el.codeFeedback.className = 'code-feedback ok';
  }

  // ===== LIVE PRACTICE RANGE SIMULATION =====
  getDummyMeleeHooks() {
    const st = this.dummyState;
    const p = st.player;
    const d = st.dummy;
    return {
      isAudible: () => true,
      computeLungeTarget: (sx, sy, angle, dist) => ({
        x: clamp(sx + Math.cos(angle) * dist, 30, this.stageW - 30),
        y: clamp(sy + Math.sin(angle) * dist, 30, this.stageH - 30),
      }),
      onPushSlashFx: (ef) => st.slashes.push(ef),
      onSpawnWhirlScratch: (x, y, r) => spawnWhirlwindScratch(st.decals, x, y, r),
      onSpawnWaterPuddle: (x, y, r) => spawnWaterPuddle(st.decals, x, y, r),
      onSpawnSparks: (x, y, col, n) => this.spawnDummyShards(x, y, col, n),
      onFloatText: (x, y, text, bg, size) => st.floatTexts.push({ x, y, text, bg, size, isComicPop: true, tilt: -0.08, life: 0.72, maxLife: 0.72 }),
      onConsumeCooldown: (slot, ev, forceFullCd) => {
        const s = ev.skill;
        const maxSeg = ev.physics.dashSegments || 1;
        if (forceFullCd || s.fxStyle === 'chainsaw') {
          p.charges[slot] = 0;
          p.comboTimers[slot] = 0;
          p.cooldowns[slot] = (s.cooldown + ev.windupSec) * 1.18;
          return;
        }
        if (p.charges[slot] <= 0 || p.charges[slot] > maxSeg) p.charges[slot] = maxSeg;
        p.charges[slot] -= 1;
        p.segDelays[slot] = 0.14;
        if (p.charges[slot] > 0) p.comboTimers[slot] = 2.4;
        else {
          p.comboTimers[slot] = 0;
          p.cooldowns[slot] = (s.cooldown + ev.windupSec) * 1.18;
        }
      },
      onSpawnSwordWave: (wave) => {
        st.projectiles.push({
          ...wave,
          skillRef: this.build.skills[this.activeSlot],
          visualModel: 'blade',
          customPolygon: null,
          modifier: 'pierce',
          isSwordWave: true,
          bouncesLeft: 0,
          pierceHit: false,
        });
      },
      onStrikeArea: (hit) => {
        const { slot, ev, angle, radius, arc, shape, whirlwind, damage, knockback, comboStage, isCharged, isPipe, skipSweetspot } = hit;
        const s = ev.skill;
        let chopped = 0;
        for (let pi = st.projectiles.length - 1; pi >= 0; pi--) {
          const pr = st.projectiles[pi];
          if (!pr.fromDummy) continue;
          if (isInsideMeleeShape(p.x, p.y, angle, radius, arc, shape, whirlwind, pr.x, pr.y, pr.radius + 8)) {
            chopped++;
            audio.playMeleeDeflect();
            st.slashes.push({ kind: 'deflect_star', x: pr.x, y: pr.y, size: 24, color: s.modifier === 'deflect' ? COMIC_PALETTE.cyan : COMIC_PALETTE.yellow, life: 0.22, maxLife: 0.22 });
            this.spawnDummyShards(pr.x, pr.y, COMIC_PALETTE.yellow, 8);
            if (s.modifier === 'deflect') {
              pr.fromDummy = false;
              pr.vx = -pr.vx * 1.4;
              pr.vy = -pr.vy * 1.4;
              pr.angle = Math.atan2(pr.vy, pr.vx);
              pr.color = COMIC_PALETTE.cyan;
              pr.life = 2.0;
            } else {
              st.projectiles.splice(pi, 1);
            }
          }
        }
        if (chopped > 0) {
          applyBulletChopReward(p, slot, { onFloatText: (x, y, t, bg, sz) => st.floatTexts.push({ x, y, text: t, bg, size: sz, isComicPop: true, tilt: -0.08, life: 0.65, maxLife: 0.65 }) });
          grantSantoryuHaki(p, s.fxStyle, { isAudible: () => true, onFloatText: (x, y, t, bg, sz) => st.floatTexts.push({ x, y, text: t, bg, size: sz, isComicPop: true, tilt: -0.08, life: 0.7, maxLife: 0.7 }) });
        }

        if (isInsideMeleeShape(p.x, p.y, angle, radius, arc, shape, whirlwind, d.x, d.y, d.radius)) {
          const hitA = Math.atan2(d.y - p.y, d.x - p.x);
          const sweet = skipSweetspot ? { mul: 1, isCrit: false } : computeSweetspotMultiplier(p.x, p.y, d.x, d.y, radius, shape);
          const finalDmg = Math.round(damage * sweet.mul);
          applyCameraKick(st, angle, isCharged ? 5.2 : 3.6);
          if (sweet.isCrit) {
            audio.playTipCrit();
            this.spawnDummyShards(d.x, d.y, '#FFFFFF', 10);
            st.floatTexts.push({ x: d.x + 14, y: d.y - 44, text: 'CRIT!! 1.3×', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.1, life: 0.68, maxLife: 0.68 });
          }
          // Stage 2 inward pull-in keeps opponent in melee reach!
          if (comboStage === 2 && !whirlwind) {
            d.vx -= Math.cos(hitA) * 90;
            d.vy -= Math.sin(hitA) * 90;
          }
          if (isPipe && (comboStage >= 2 || isCharged)) {
            audio.playPipeBonk();
            st.floatTexts.push({ x: d.x, y: d.y - 48, text: 'BONK! 暈眩', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.12, life: 0.75, maxLife: 0.75 });
            this.spawnDummyShards(d.x, d.y, '#FFE600', 8);
          }
          grantSantoryuHaki(p, s.fxStyle, { isAudible: () => true, onFloatText: (x, y, t, bg, sz) => st.floatTexts.push({ x, y, text: t, bg, size: sz, isComicPop: true, tilt: -0.08, life: 0.7, maxLife: 0.7 }) });
          this.damageDummy(finalDmg, knockback, hitA, s.color, 'dash', s);
        }
      },
    };
  }

  startDummyMeleeHold(slot) {
    const st = this.dummyState;
    const p = st.player;
    if (p.cooldowns[slot] > 0) {
      audio.playCdReject();
      st.cursorReject = { slot, x: this.dummyMouse.x, y: this.dummyMouse.y, remain: p.cooldowns[slot], timer: 0.38, maxTimer: 0.38 };
      return;
    }
    if (p.segDelays[slot] > 0) return;
    const ev = evaluateSkill(this.build.skills[slot]);
    const angle = Math.atan2(this.dummyMouse.y - p.y, this.dummyMouse.x - p.x);
    p.angle = angle;
    p.expr = 'attack';
    p.exprTimer = 0.35;
    beginMeleeHold(p, slot, ev, angle, this.getDummyMeleeHooks());
  }

  releaseDummyMeleeHold(slot) {
    const p = this.dummyState.player;
    const angle = Math.atan2(this.dummyMouse.y - p.y, this.dummyMouse.x - p.x);
    releaseMeleeHold(p, slot, angle, this.getDummyMeleeHooks());
  }

  fireDummySkill(slot) {
    const st = this.dummyState;
    const p = st.player;
    if (p.cooldowns[slot] > 0) {
      audio.playCdReject();
      st.cursorReject = { slot, x: this.dummyMouse.x, y: this.dummyMouse.y, remain: p.cooldowns[slot], timer: 0.38, maxTimer: 0.38 };
      return;
    }
    if (p.segDelays[slot] > 0) return;

    const ev = evaluateSkill(this.build.skills[slot]);
    const s = ev.skill;
    const baseAngle = Math.atan2(this.dummyMouse.y - p.y, this.dummyMouse.x - p.x);
    p.angle = baseAngle;
    p.expr = s.type === 'shield' ? 'victory' : 'attack';
    p.exprTimer = s.type === 'shield' ? 0.65 : 0.25;

    // Trigger any active Mirror Stands to fire a synchronized attack!
    if (s.type !== 'summon') {
      for (const m of st.minions) {
        if (m.modifier === 'mirror') {
          m.syncFireNow = true;
          m.syncAngle = baseAngle;
        }
      }
    }

    let segStep = 1;
    if (s.type === 'dash' || s.type === 'melee') {
      const maxSeg = ev.physics.dashSegments;
      if (p.charges[slot] <= 0 || p.charges[slot] > maxSeg) p.charges[slot] = maxSeg;
      segStep = Math.max(1, maxSeg - p.charges[slot] + 1);
      p.charges[slot] -= 1;
      p.segDelays[slot] = 0.16;
      if (p.charges[slot] > 0) p.comboTimers[slot] = 2.6;
      else {
        p.comboTimers[slot] = 0;
        p.cooldowns[slot] = (s.cooldown + ev.windupSec) * 1.18;
      }
    } else {
      p.cooldowns[slot] = (s.cooldown + ev.windupSec) * 1.18;
    }

    if (s.type === 'aoe') {
      // Bespoke AoE 1: 認真掀桌衝擊 -> Forward 110° seismic concrete wave clearing enemy projectiles & grenades!
      if (s.fxStyle === 'table_flip') {
        audio.playTableFlip();
        applyWeaponRecoil(p, baseAngle, 1.4);
        applyCameraKick(st, baseAngle, 5.5);
        const waveRange = Math.max(155, Math.round(ev.physics.aoeRadius * 2.15));
        st.slashes.push({ kind: 'table_flip_wave', x: p.x, y: p.y, angle: baseAngle, radius: waveRange, color: s.color, chroma: s.chroma, life: 0.42, maxLife: 0.42 });
        st.scorchMarks.push({ x: p.x + Math.cos(baseAngle) * (waveRange * 0.52), y: p.y + Math.sin(baseAngle) * (waveRange * 0.52), r: ev.physics.aoeRadius * 0.9, seed: 1.5, fxStyle: 'table_flip', life: 3.0, maxLife: 3.0 });
        st.floatTexts.push({ x: p.x + Math.cos(baseAngle) * 44, y: p.y - 38, text: '認真掀桌!!', bg: '#FF6B00', size: 16, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
        // Clear enemy projectiles inside the flipped seismic fan!
        let cleared = 0;
        for (let pi = st.projectiles.length - 1; pi >= 0; pi--) {
          const pr = st.projectiles[pi];
          if (pr.fromDummy && isInsideTableFlipCone(p.x, p.y, baseAngle, waveRange, pr.x, pr.y, pr.radius + 10)) {
            this.spawnDummyShards(pr.x, pr.y, '#FFE600', 5);
            st.projectiles.splice(pi, 1);
            cleared++;
          }
        }
        if (cleared > 0) {
          st.floatTexts.push({ x: p.x, y: p.y - 54, text: `掀翻彈幕 ×${cleared}!`, bg: COMIC_PALETTE.yellow, size: 13, isComicPop: true, tilt: -0.06, life: 0.6, maxLife: 0.6 });
        }
        if (isInsideTableFlipCone(p.x, p.y, baseAngle, waveRange, st.dummy.x, st.dummy.y, st.dummy.radius)) {
          const hitA = Math.atan2(st.dummy.y - p.y, st.dummy.x - p.x);
          this.damageDummy(s.damage, ev.physics.knockback * 1.35, hitA, s.color, 'aoe', s);
          this.spawnDummyShards(st.dummy.x, st.dummy.y, '#FF6B00', 12);
        }
        const fxX = clamp(p.x + Math.cos(baseAngle) * (waveRange * 0.56), 44, this.stageW - 44);
        const fxY = clamp(p.y + Math.sin(baseAngle) * (waveRange * 0.56), 44, this.stageH - 44);
        if (s.modifier === 'cluster') {
          for (let c = 0; c < 3; c++) {
            const ca = baseAngle + (c - 1) * 0.45;
            st.grenades.push({
              sx: fxX, sy: fxY,
              tx: clamp(fxX + Math.cos(ca) * 78, 36, this.stageW - 36),
              ty: clamp(fxY + Math.sin(ca) * 78, 36, this.stageH - 36),
              radius: Math.max(38, Math.round(ev.physics.aoeRadius * 0.58)),
              damage: Math.max(12, Math.round(s.damage * 0.36)),
              knockback: 65, timer: 0.46, duration: 0.46,
              color: COMIC_PALETTE.yellow, chroma: s.chroma,
              visualModel: 'grenade', customPolygon: null, modifier: 'none',
              fxStyle: '', isClusterChild: true, skillRef: s,
            });
          }
        } else if (s.modifier === 'burnZone') {
          st.hazardZones.push({
            x: fxX, y: fxY, radius: Math.max(58, ev.physics.aoeRadius * 0.96),
            dps: Math.max(14, Math.round(s.damage * 0.34)), fxStyle: 'table_flip',
            tickAccum: 0, life: 3.2, maxLife: 3.2,
          });
        } else if (s.modifier === 'vortex') {
          audio.playVortex();
          st.vortexZones.push({ x: fxX, y: fxY, radius: Math.max(92, ev.physics.aoeRadius * 1.15), life: 2.4, maxLife: 2.4 });
        }
        return;
      }

      // Bespoke AoE 2: 震地大鐵球 -> Launches exact s.count spiked rolling wrecking balls (supports ALL AoE modifiers!)
      if (s.fxStyle === 'wrecking_ball') {
        audio.playGrenadeThrow();
        applyWeaponRecoil(p, baseAngle, 1.1);
        const ballCount = Math.max(1, s.count || 1);
        const spread = ballCount > 1 ? Math.min(0.85, 0.22 * (ballCount - 1)) : 0;
        const rollDist = Math.max(210, Math.round(ev.physics.aoeRange * 0.72));
        const rollSpd = 390;
        const ballR = Math.max(18, Math.min(28, Math.round(ev.physics.aoeRadius * 0.34)));
        for (let bIdx = 0; bIdx < ballCount; bIdx++) {
          const offA = ballCount === 1 ? 0 : -spread / 2 + (spread * bIdx) / (ballCount - 1);
          const ba = baseAngle + offA;
          st.rollingBalls.push({
            x: p.x + Math.cos(ba) * (24 + ballR * 0.5),
            y: p.y + Math.sin(ba) * (24 + ballR * 0.5),
            vx: Math.cos(ba) * rollSpd,
            vy: Math.sin(ba) * rollSpd,
            angle: ba,
            radius: ballR,
            blastRadius: Math.max(54, Math.round(ev.physics.aoeRadius * 0.85)),
            damage: s.damage,
            knockback: Math.round(ev.physics.knockback * 1.15),
            color: s.color,
            chroma: s.chroma,
            modifier: s.modifier || 'none',
            isClusterChild: false,
            skillRef: s,
            hitDummyCd: 0,
            life: rollDist / rollSpd,
            maxLife: rollDist / rollSpd,
          });
        }
        return;
      }

      audio.playGrenadeThrow();
      p.squashX = 1.2;
      p.squashY = 0.84;
      const targetPos = this.computeDummyTargetPos(p, ev, baseAngle);
      const throwDist = Math.hypot(targetPos.x - p.x, targetPos.y - p.y);
      const r = ev.physics.aoeRadius;
      const dur = ev.physics.grenadeFlightSec + clamp(throwDist / 750, 0, 0.35);
      for (let i = 0; i < s.count; i++) {
        const jA = (Math.PI * 2 * i) / Math.max(1, s.count);
        const jitter = s.count === 1 ? 0 : Math.min(44, r * 0.45);
        st.grenades.push({
          sx: p.x,
          sy: p.y,
          tx: clamp(targetPos.x + Math.cos(jA) * jitter, 36, this.stageW - 36),
          ty: clamp(targetPos.y + Math.sin(jA) * jitter, 36, this.stageH - 36),
          radius: r,
          damage: s.damage,
          knockback: ev.physics.knockback,
          timer: dur,
          duration: dur,
          color: s.color,
          chroma: s.chroma,
          skillRef: s,
          visualModel: s.visualModel,
          customPolygon: s.customPolygon,
          modifier: s.modifier || 'none',
          fxStyle: s.fxStyle || '',
          isClusterChild: false,
        });
      }
      return;
    }

    if (ev.windupSec > 0) {
      if (s.fxStyle === 'serious_punch') {
        audio.playSeriousCharge();
        p.expr = 'serious';
        p.exprTimer = ev.windupSec + 0.12;
        p.chargeVibe = 1.0;
        applyWeaponRecoil(p, baseAngle, 0.7);
      } else {
        audio.playAoeCharge();
      }
      const targetPos = this.computeDummyTargetPos(p, ev, baseAngle);
      st.telegraphs.push({
        kind: s.type === 'shield' || s.type === 'summon' ? 'aoe' : 'line',
        sx: p.x,
        sy: p.y,
        tx: s.type === 'shield' || s.type === 'summon' ? p.x : targetPos.x,
        ty: s.type === 'shield' || s.type === 'summon' ? p.y : targetPos.y,
        angle: baseAngle,
        radius: s.type === 'shield' ? ev.physics.shieldPulseRadius : 44,
        width: s.type === 'dash' ? Math.max(12, ev.physics.dashWidth) : ev.physics.projRadius * 1.4,
        timer: ev.windupSec,
        duration: ev.windupSec,
        ev,
        segStep,
        fxStyle: s.fxStyle || '',
        color: s.color,
      });
    } else {
      this.executeDummySkill(ev, baseAngle, segStep);
    }
  }

  computeDummyTargetPos(p, ev, angle) {
    const distToMouse = Math.hypot(this.dummyMouse.x - p.x, this.dummyMouse.y - p.y);
    if (ev.skill.type === 'aoe') {
      const d = clamp(distToMouse, 30, ev.physics.aoeRange);
      return {
        x: clamp(p.x + Math.cos(angle) * d, 40, this.stageW - 40),
        y: clamp(p.y + Math.sin(angle) * d, 40, this.stageH - 40),
      };
    }
    const len = ev.skill.type === 'dash' ? ev.physics.dashDist : ev.physics.projRange;
    return { x: p.x + Math.cos(angle) * len, y: p.y + Math.sin(angle) * len };
  }

  executeDummySkill(ev, angle, segStep = 1) {
    const st = this.dummyState;
    const p = st.player;
    const s = ev.skill;

    if (s.type === 'projectile') {
      if (s.modifier === 'beam') {
        audio.playBeamFire();
        applyWeaponRecoil(p, angle, 1.5);
        applyCameraKick(st, angle + Math.PI, 4.5);
        const beamLen = Math.min(Math.max(this.stageW, this.stageH), ev.physics.projRange * 1.2);
        const beamW = Math.max(24, ev.physics.projRadius * 2.2);
        const sx = p.x + Math.cos(angle) * 26;
        const sy = p.y + Math.sin(angle) * 26;
        const ex = sx + Math.cos(angle) * beamLen;
        const ey = sy + Math.sin(angle) * beamLen;
        st.slashes.push({ kind: 'beam', fxStyle: s.fxStyle || '', sx, sy, ex, ey, width: beamW, color: s.color, chroma: s.chroma, life: 0.38, maxLife: 0.38 });
        if (s.fxStyle === 'kame_beam') {
          st.floatTexts.push({ x: p.x, y: p.y - 42, text: 'KAMEHAME!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
        }
        st.shake = Math.min(12, st.shake + 6);
        const vx = ex - sx;
        const vy = ey - sy;
        const lenSq = vx * vx + vy * vy || 1;
        const t = clamp(((st.dummy.x - sx) * vx + (st.dummy.y - sy) * vy) / lenSq, 0, 1);
        if (Math.hypot(st.dummy.x - (sx + vx * t), st.dummy.y - (sy + vy * t)) <= beamW * 0.52 + st.dummy.radius) {
          this.damageDummy(s.damage, ev.physics.knockback * 1.1, angle, s.color, 'projectile', s);
        }
        return;
      }
      if (s.fxStyle === 'ora_fists') {
        const totalFists = Math.max(2, s.count * 2);
        const perDmg = Math.max(4, Math.round((s.damage * s.count) / totalFists));
        if (!st.oraBarrages) st.oraBarrages = [];
        st.oraBarrages.push({
          ev,
          skill: s,
          total: totalFists,
          fired: 0,
          timer: 0,
          interval: 0.036,
          perDmg,
        });
        st.floatTexts.push({ x: p.x + Math.cos(angle) * 26, y: p.y - 36, text: 'ORA ORA ORA!!', bg: COMIC_PALETTE.purple, size: 15, isComicPop: true, tilt: -0.09, life: 0.52, maxLife: 0.52 });
        return;
      }
      audio.playProjectile(s.damage / 90);
      applyWeaponRecoil(p, angle, s.count >= 3 ? 0.65 : clamp(s.damage / 42, 0.7, 1.85));
      if (s.damage >= 44) applyCameraKick(st, angle + Math.PI, 4.0);
      spawnShellCasings(st.decals, p.x, p.y, angle, s.count >= 3 ? 2 : 1);
      st.muzzleFlashes.push({
        x: p.x + Math.cos(angle) * 28,
        y: p.y + Math.sin(angle) * 28,
        angle,
        size: 16 + s.damage * 0.14,
        chroma: s.chroma,
        color: s.color,
        life: 0.055,
        maxLife: 0.055,
      });
      const spreadTotal = s.count > 1 ? Math.min(0.65, 0.13 * (s.count - 1)) : 0;
      for (let i = 0; i < s.count; i++) {
        const offset = s.count === 1 ? 0 : -spreadTotal / 2 + (spreadTotal * i) / (s.count - 1);
        const a = angle + offset;
        st.projectiles.push({
          sx: p.x,
          sy: p.y,
          x: p.x + Math.cos(a) * 26,
          y: p.y + Math.sin(a) * 26,
          vx: Math.cos(a) * ev.physics.projSpeed,
          vy: Math.sin(a) * ev.physics.projSpeed,
          angle: a,
          radius: ev.physics.projRadius,
          damage: s.damage,
          knockback: ev.physics.knockback,
          color: s.color,
          chroma: s.chroma,
          chromaOffset: i,
          skillRef: s,
          visualModel: s.visualModel,
          customPolygon: s.customPolygon,
          modifier: s.modifier || 'none',
          fxStyle: s.fxStyle || '',
          bouncesLeft: s.modifier === 'ricochet' ? 2 : 0,
          pierceHit: false,
          life: ev.physics.projRange / ev.physics.projSpeed,
        });
      }
    } else if (s.type === 'dash') {
      const fx = s.fxStyle || '';
      const dashCol = s.chroma ? resolveChromaColor(s.chroma, s.color, st.elapsed, 0) : s.color;
      if (!s.hasDamage) p.dodgeInvuln = Math.max(p.dodgeInvuln || 0, 0.24);
      const sx = p.x;
      const sy = p.y;
      const ex = clamp(sx + Math.cos(angle) * ev.physics.dashDist, 40, this.stageW - 40);
      const ey = clamp(sy + Math.sin(angle) * ev.physics.dashDist, 40, this.stageH - 40);

      // 1. Bespoke SFX per Dash Style
      if (fx === 'instant_tp') audio.playTeleport(segStep - 1);
      else if (fx === 'log_bomb') audio.playLogSub();
      else if (fx === 'thunder_iaido') audio.playThunderDash();
      else if (fx === 'serious_punch') audio.playSeriousPunch();
      else if (fx === 'street_drift') audio.playDrift(segStep - 1);
      else if (s.hasDamage) audio.playDashSlash();
      else audio.playDash();

      // Dash Modifier: dropBomb leaves a 0.75s timed blast charge (or Ninja Wooden Log Bomb!) at origin
      if (s.modifier === 'dropBomb') {
        if (fx === 'log_bomb') {
          st.slashes.push({ kind: 'smoke_puff', x: sx, y: sy, life: 0.36, maxLife: 0.36 });
          st.floatTexts.push({ x: sx, y: sy - 30, text: 'POOF!', bg: '#FFFFFF', size: 13, isComicPop: true, tilt: -0.1, life: 0.55, maxLife: 0.55 });
          // 4 spinning ninja wind leaves along escape vector!
          for (let l = 0; l < 4; l++) {
            const la = angle + (Math.random() - 0.5) * 1.1;
            const lspd = 90 + Math.random() * 140;
            st.particles.push({
              x: sx + Math.cos(angle) * (10 + l * 14),
              y: sy + Math.sin(angle) * (10 + l * 14),
              vx: Math.cos(la) * lspd,
              vy: Math.sin(la) * lspd,
              r: 4.5,
              rot: Math.random() * 6,
              vrot: (Math.random() < 0.5 ? 1 : -1) * 16,
              shape: 'leaf',
              color: l % 2 === 0 ? '#74C365' : dashCol,
              life: 0.48,
            });
          }
        }
        st.grenades.push({
          sx,
          sy,
          tx: sx,
          ty: sy,
          radius: 76,
          damage: Math.max(28, Math.round(s.damage * 0.95)),
          knockback: 140,
          timer: 0.75,
          duration: 0.75,
          color: COMIC_PALETTE.pink,
          chroma: s.chroma,
          visualModel: 'grenade',
          customPolygon: null,
          modifier: 'none',
          fxStyle: fx === 'log_bomb' ? 'log_bomb' : '',
          isClusterChild: true,
        });
      }

      // 2. Non-Linear Ease-Out Expo Slide (or True Instant Coordinate Teleport for instant_tp!)
      if (fx === 'instant_tp') {
        st.afterimages.push({ x: sx, y: sy, angle, pure: true, chroma: s.chroma, segIdx: segStep, life: 0.34, maxLife: 0.34 });
        startDashMotion(p, sx, sy, ex, ey, { instant: true, fxStyle: fx, chroma: s.chroma });
        applyCameraKick(st, angle, 3.6);
        st.slashes.push({ kind: 'instant_tp', sx, sy, ex, ey, color: s.color, chroma: s.chroma, life: 0.32, maxLife: 0.32 });
        st.floatTexts.push({ x: ex, y: ey - 32, text: segStep >= 3 ? 'SHUN ×3!!' : 'SHUN!!', bg: COMIC_PALETTE.yellow, size: 13, isComicPop: true, tilt: -0.08, life: 0.45, maxLife: 0.45 });
      } else {
        const curveAmp = fx === 'street_drift' ? (segStep % 2 === 0 ? -1 : 1) * (10 + segStep * 3.5) : 0;
        spawnDashSkids(st.decals, sx, sy, ex, ey, curveAmp);
        startDashMotion(p, sx, sy, ex, ey, {
          duration: fx === 'thunder_iaido' ? 0.11 : fx === 'serious_punch' ? 0.13 : 0.15,
          fxStyle: fx,
          chroma: s.chroma,
          color: dashCol,
          pure: !s.hasDamage,
          segStep,
          onTrail: (gx, gy, idx) => {
            st.afterimages.push({
              x: gx,
              y: gy,
              angle,
              pure: fx === 'skate_slide' ? false : !s.hasDamage,
              chroma: s.chroma,
              segIdx: idx + segStep,
              life: 0.32,
              maxLife: 0.32,
            });
            if (fx === 'street_drift') {
              this.spawnDummyShards(gx, gy, idx % 2 === 0 ? '#FFE600' : dashCol, segStep >= 3 ? 4 : 2);
            }
          },
        });
        applyCameraKick(st, angle, fx === 'serious_punch' ? 6.5 : fx === 'street_drift' && segStep >= 4 ? 5.5 : 4.0);

        if (fx === 'serious_punch') {
          st.slashes.push({ kind: 'serious_punch', sx, sy, ex, ey, color: s.color, chroma: s.chroma, life: 0.42, maxLife: 0.42 });
          st.scorchMarks.push({ x: (sx + ex) * 0.5, y: (sy + ey) * 0.5, r: Math.max(48, ev.physics.dashDist * 0.35), seed: 1.2, fxStyle: 'table_flip', life: 3.2, maxLife: 3.2 });
          st.shake = Math.min(6, st.shake + 4.5);
          st.floatTexts.push({ x: ex, y: ey - 42, text: '認真一拳!!', bg: '#FF3B30', size: 16, isComicPop: true, tilt: -0.1, life: 0.75, maxLife: 0.75 });
        } else if (fx === 'thunder_iaido') {
          st.slashes.push({ kind: 'thunder_dash', sx, sy, ex, ey, color: s.color, chroma: s.chroma, iaidoBurst: true, life: 0.42, maxLife: 0.42 });
        } else {
          if (fx === 'razor_dash') p.razorFlip = -(p.razorFlip || 1);
          if (fx === 'street_drift' && segStep >= 3) {
            st.driftSpeedlineTimer = segStep >= 4 ? 0.38 : 0.24;
            st.driftSpeedlineColor = dashCol;
          }
          if (fx === 'street_drift' && segStep >= 4) {
            st.floatTexts.push({ x: ex, y: ey - 38, text: 'DRIFT ×4! 油漬', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
            st.slashes.push({ kind: 'shield_wave', x: ex, y: ey, r: 95, color: COMIC_PALETTE.yellow, chroma: s.chroma, life: 0.34, maxLife: 0.34 });
            st.oilSlicks.push({ x: ex, y: ey, radius: 58, life: 3.2, maxLife: 3.2 });
            if (Math.hypot(st.dummy.x - ex, st.dummy.y - ey) <= 95 + st.dummy.radius) {
              const kbA = Math.atan2(st.dummy.y - ey, st.dummy.x - ex);
              st.dummy.vx += Math.cos(kbA) * 220;
              st.dummy.vy += Math.sin(kbA) * 220;
            }
          }
          if (fx === 'skate_slide') {
            st.decoys.push({ x: sx, y: sy, angle, radius: 22, life: 1.4, maxLife: 1.4 });
            st.floatTexts.push({ x: sx, y: sy - 32, text: 'DECOY!', bg: COMIC_PALETTE.cyan, size: 12, isComicPop: true, tilt: -0.06, life: 0.52, maxLife: 0.52 });
          }
          st.slashes.push({
            kind: 'dash',
            sx,
            sy,
            ex,
            ey,
            width: s.hasDamage ? ev.physics.dashWidth : 10,
            color: s.color,
            chroma: s.chroma,
            fxStyle: fx,
            flipDir: p.razorFlip || 1,
            segStep,
            pure: !s.hasDamage,
            life: 0.3,
            maxLife: 0.3,
          });
        }
      }

      if (s.hasDamage) {
        const vx = ex - sx;
        const vy = ey - sy;
        const lenSq = vx * vx + vy * vy || 1;
        const t = clamp(((st.dummy.x - sx) * vx + (st.dummy.y - sy) * vy) / lenSq, 0, 1);
        if (Math.hypot(st.dummy.x - (sx + vx * t), st.dummy.y - (sy + vy * t)) <= ev.physics.dashWidth + st.dummy.radius) {
          if (fx === 'razor_dash') {
            st.slashes.push({ kind: 'cross_slash', x: st.dummy.x, y: st.dummy.y, size: 34, color: s.color, chroma: s.chroma, life: 0.32, maxLife: 0.32 });
            this.spawnDummyShards(st.dummy.x, st.dummy.y, '#FFFFFF', 6);
          }
          if (s.modifier === 'iaido') {
            this.damageDummy(Math.max(8, Math.round(s.damage * 0.55)), ev.physics.knockback * 0.4, angle, s.color, 'dash', s);
            st.iaidoMarks.push({
              damage: Math.max(12, Math.round(s.damage * 0.72)),
              color: s.color,
              chroma: s.chroma,
              skillRef: s,
              angle,
              timer: 0.55,
              maxTimer: 0.55,
            });
          } else {
            this.damageDummy(s.damage, ev.physics.knockback, angle, s.color, 'dash', s);
          }
          if (s.modifier === 'hitReset') {
            p.cooldowns[this.activeSlot] *= 0.6;
            st.floatTexts.push({ x: p.x, y: p.y - 34, text: 'RESET!', bg: COMIC_PALETTE.cyan, size: 13, isComicPop: true, tilt: -0.08, life: 0.55, maxLife: 0.55 });
          }
        }
      }
    } else if (s.type === 'shield') {
      audio.playShieldUp();
      triggerShieldPop(p);
      // Bespoke Shield 1: 硬派防爆牆 -> Deploys a 3.5s physical destructible Riot Barricade Wall in front!
      if (s.fxStyle === 'riot_wall') {
        audio.playWallDeploy();
        if (st.riotWalls.length >= 2) st.riotWalls.shift();
        st.riotWalls.push(createRiotWallEntity(Date.now(), 'player', p.x, p.y, angle, ev.physics.shieldAmount, ev.physics.shieldDuration, s.color, s.chroma));
        p.shieldHp = Math.round(ev.physics.shieldAmount * 0.4);
        p.shieldTimer = ev.physics.shieldDuration * 0.7;
        p.shieldModifier = s.modifier || 'none';
        p.shieldFxStyle = 'riot_wall';
        p.shieldChroma = s.chroma || null;
        st.floatTexts.push({ x: p.x + Math.cos(angle) * 48, y: p.y + Math.sin(angle) * 48 - 28, text: '防爆牆架設!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.06, life: 0.7, maxLife: 0.7 });
      } else {
        p.shieldHp = ev.physics.shieldAmount;
        p.shieldTimer = ev.physics.shieldDuration;
        p.shieldModifier = s.modifier || 'none';
        p.shieldFxStyle = s.fxStyle || '';
        p.shieldChroma = s.chroma || null;
        p.shieldSkillRef = s;
        p.shieldPulseRadius = ev.physics.shieldPulseRadius;
        p.shieldDamage = s.damage;
        p.bassPulseTimer = s.fxStyle === 'boombox_barrier' ? 0.65 : 0;
        p.thunderRamCd = 0;
      }
      const r = ev.physics.shieldPulseRadius;
      st.slashes.push({ kind: 'shield_wave', x: p.x, y: p.y, r, color: s.color, chroma: s.chroma, life: 0.34, maxLife: 0.34 });
      if (s.fxStyle === 'infinity_barrier') {
        st.floatTexts.push({ x: p.x, y: p.y - 40, text: '無下限!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
      } else if (s.fxStyle === 'thunder_aura') {
        st.floatTexts.push({ x: p.x, y: p.y - 40, text: '帶電衝撞!!', bg: COMIC_PALETTE.lime, size: 14, isComicPop: true, tilt: -0.08, life: 0.7, maxLife: 0.7 });
      } else if (s.fxStyle === 'hero_cape') {
        st.floatTexts.push({ x: p.x, y: p.y - 40, text: '絕對霸體!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
      } else if (s.fxStyle === 'boombox_barrier') {
        audio.playBassPulse();
        st.floatTexts.push({ x: p.x, y: p.y - 40, text: 'BASS PULSE!!', bg: COMIC_PALETTE.cyan, size: 14, isComicPop: true, tilt: -0.08, life: 0.7, maxLife: 0.7 });
      }
      if (s.modifier === 'timeStop') {
        audio.playTimeStop();
        st.timeStops.push({ x: p.x, y: p.y, radius: Math.max(165, r * 1.65), life: 1.4, maxLife: 1.4 });
        st.floatTexts.push({ x: p.x, y: p.y - 42, text: 'THE WORLD!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
      }
      if (Math.hypot(st.dummy.x - p.x, st.dummy.y - p.y) <= r + st.dummy.radius) {
        const kbA = Math.atan2(st.dummy.y - p.y, st.dummy.x - p.x);
        applyCameraKick(st, kbA, 4.0);
        if (s.hasDamage) this.damageDummy(s.damage, ev.physics.knockback, kbA, s.color, 'shield', s);
        else {
          st.dummy.vx += Math.cos(kbA) * ev.physics.knockback * 0.8;
          st.dummy.vy += Math.sin(kbA) * ev.physics.knockback * 0.8;
        }
      }
    } else if (s.type === 'summon') {
      audio.playSummon();
      audio.playSummonPop();
      const cnt = ev.physics.summonCount;
      const cap = ev.physics.maxActiveMinions;
      const isShadowClone = s.fxStyle === 'shadow_clone';
      if (isShadowClone) {
        // Puff smoke on the real player too so all 1:1 bodies emerge together!
        st.slashes.push({ kind: 'smoke_puff', x: p.x, y: p.y, life: 0.36, maxLife: 0.36 });
      }
      const randRingOff = Math.random() * Math.PI * 2;
      for (let i = 0; i < cnt; i++) {
        if (st.minions.length >= cap) st.minions.shift();
        const a = isShadowClone
          ? randRingOff + (Math.PI * 2 * i) / Math.max(1, cnt)
          : angle + (i - (cnt - 1) / 2) * 0.65;
        const spawnR = isShadowClone ? 54 : 44;
        const mx = clamp(p.x + Math.cos(a) * spawnR, 28, this.stageW - 28);
        const my = clamp(p.y + Math.sin(a) * spawnR, 28, this.stageH - 28);
        // Playful comic "POP!" white smoke puff at every summon landing spot!
        st.slashes.push({ kind: 'smoke_puff', x: mx, y: my, life: 0.34, maxLife: 0.34 });
        st.minions.push({
          x: mx,
          y: my,
          angle: a,
          ownerName: this.build?.name || '玩家',
          radius: isShadowClone ? 21 : ev.physics.minionRadius,
          hp: ev.physics.minionHp,
          maxHp: ev.physics.minionHp,
          damage: ev.physics.minionDamage,
          speed: isShadowClone ? Math.max(255, ev.physics.minionSpeed * 1.15) : s.modifier === 'kamikaze' ? ev.physics.minionSpeed * 1.45 : ev.physics.minionSpeed,
          fireCd: 0.3 + i * 0.15,
          fireInterval: ev.physics.minionFireInterval,
          range: ev.physics.minionRange,
          life: ev.physics.minionDuration,
          maxLife: ev.physics.minionDuration,
          packIdx: i,
          cloneStrafeDir: i % 2 === 0 ? 1 : -1,
          cloneMoveAngle: a,
          cloneMoveTimer: 0.15 + i * 0.08,
          walkPhase: Math.random() * 6,
          color: s.color,
          chroma: s.chroma,
          skillRef: s,
          visualModel: s.visualModel,
          customPolygon: s.customPolygon,
          modifier: s.modifier || 'none',
          fxStyle: s.fxStyle || '',
          punchAnim: 0,
          flash: 0,
        });
      }
      if (s.fxStyle === 'stand_spirit') {
        st.floatTexts.push({ x: p.x, y: p.y - 42, text: '白金替身!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.08, life: 0.8, maxLife: 0.8 });
      } else if (s.fxStyle === 'shadow_clone') {
        st.floatTexts.push({ x: p.x, y: p.y - 42, text: '影分身之術!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
      }
      st.slashes.push({ kind: 'shield_wave', x: p.x, y: p.y, r: 46, color: s.color, chroma: s.chroma, life: 0.26, maxLife: 0.26 });
    } else if (s.type === 'melee') {
      const isWhirl = s.modifier === 'whirlwind';
      const r = ev.physics.meleeRadius * (isWhirl ? 1.12 : 1);
      const arc = isWhirl ? Math.PI * 2 : ev.physics.meleeArc;
      const shape = s.meleeShape || 'cone';
      if (s.fxStyle === 'chainsaw') {
        audio.playChainsawRev();
        p.chargeVibe = 0.8;
        this.spawnDummyShards(p.x + Math.cos(angle) * 28, p.y + Math.sin(angle) * 28, '#FF6B00', 7);
      } else {
        audio.playMeleeSlash(clamp(s.damage / 90, 0.2, 1));
      }
      p.meleeFlip = -(p.meleeFlip || 1);
      applyMeleeMotion(p, angle, isWhirl, p.meleeFlip);
      if (isWhirl) spawnWhirlwindScratch(st.decals, p.x, p.y, r);
      st.slashes.push({
        kind: 'melee_slash',
        x: p.x,
        y: p.y,
        angle,
        radius: r,
        arc,
        meleeShape: shape,
        color: s.color,
        chroma: s.chroma,
        fxStyle: s.fxStyle || '',
        whirlwind: isWhirl,
        flipDir: p.meleeFlip,
        life: 0.26,
        maxLife: 0.26,
      });

      // Slice or 1.4x Deflect incoming dummy test projectiles in Practice Range!
      for (let pi = st.projectiles.length - 1; pi >= 0; pi--) {
        const pr = st.projectiles[pi];
        if (!pr.fromDummy) continue;
        if (isInsideMeleeShape(p.x, p.y, angle, r, arc, shape, isWhirl, pr.x, pr.y, pr.radius + 8)) {
          audio.playMeleeDeflect();
          st.slashes.push({ kind: 'deflect_star', x: pr.x, y: pr.y, size: 24, color: s.modifier === 'deflect' ? COMIC_PALETTE.cyan : COMIC_PALETTE.yellow, life: 0.22, maxLife: 0.22 });
          this.spawnDummyShards(pr.x, pr.y, COMIC_PALETTE.yellow, 8);
          if (s.modifier === 'deflect') {
            pr.fromDummy = false;
            pr.vx = -pr.vx * 1.4;
            pr.vy = -pr.vy * 1.4;
            pr.angle = Math.atan2(pr.vy, pr.vx);
            pr.color = COMIC_PALETTE.cyan;
            pr.life = 2.0;
          } else {
            st.projectiles.splice(pi, 1);
          }
        }
      }

      const d = st.dummy;
      const dx = d.x - p.x;
      const dy = d.y - p.y;
      if (isInsideMeleeShape(p.x, p.y, angle, r, arc, shape, isWhirl, d.x, d.y, d.radius)) {
        applyCameraKick(st, angle, 3.8);
        this.damageDummy(s.damage, ev.physics.knockback, Math.atan2(dy, dx), s.color, 'dash', s);
        if (s.fxStyle === 'zangetsu') st.floatTexts.push({ x: d.x, y: d.y - 44, text: '月牙天衝!!', bg: '#FF1E6E', size: 16, isComicPop: true, tilt: -0.08, life: 0.78, maxLife: 0.78 });
        else if (s.fxStyle === 'santoryu') st.floatTexts.push({ x: d.x, y: d.y - 44, text: '三刀流・鬼斬!!', bg: '#B8FF00', size: 15, isComicPop: true, tilt: -0.08, life: 0.78, maxLife: 0.78 });
        else if (s.fxStyle === 'chainsaw') st.floatTexts.push({ x: d.x, y: d.y - 44, text: 'VROOOM!!', bg: '#FF6B00', size: 16, isComicPop: true, tilt: -0.08, life: 0.78, maxLife: 0.78 });
        else if (s.fxStyle === 'water_breath') st.floatTexts.push({ x: d.x, y: d.y - 44, text: '水之呼吸!!', bg: '#00D4FF', size: 15, isComicPop: true, tilt: -0.08, life: 0.78, maxLife: 0.78 });
      }

      if (s.modifier === 'swordWave') {
        const waveSpd = ev.physics.meleeWaveSpeed;
        st.projectiles.push({
          x: p.x + Math.cos(angle) * 26,
          y: p.y + Math.sin(angle) * 26,
          vx: Math.cos(angle) * waveSpd,
          vy: Math.sin(angle) * waveSpd,
          angle,
          radius: Math.max(16, Math.round(r * 0.24)),
          damage: Math.max(10, Math.round(s.damage * 0.55)),
          knockback: Math.round(ev.physics.knockback * 0.5),
          color: s.color,
          chroma: s.chroma,
          skillRef: s,
          visualModel: 'blade',
          customPolygon: null,
          modifier: 'pierce',
          fxStyle: s.fxStyle || 'sword_wave',
          isSwordWave: true,
          bouncesLeft: 0,
          pierceHit: false,
          life: ev.physics.meleeWaveRange / waveSpd,
        });
      }
    } else if (s.type === 'tether') {
      if (s.fxStyle === 'shadow_bind') audio.playShadowBind();
      else audio.playChainFire();
      applyTetherCastMotion(p, angle);
      st.tethers.push({
        sx: p.x,
        sy: p.y,
        x: p.x + Math.cos(angle) * 22,
        y: p.y + Math.sin(angle) * 22,
        vx: Math.cos(angle) * ev.physics.tetherSpeed,
        vy: Math.sin(angle) * ev.physics.tetherSpeed,
        angle,
        radius: ev.physics.tetherHookRadius,
        damage: ev.physics.tetherDamage,
        pullRatio: ev.physics.tetherPullRatio,
        bindDuration: ev.physics.tetherBindDuration,
        color: s.color,
        chroma: s.chroma,
        skillRef: s,
        modifier: s.modifier || 'none',
        fxStyle: s.fxStyle || '',
        life: ev.physics.tetherRange / ev.physics.tetherSpeed,
      });
    }
  }

  triggerComicImpact(amount, angle, isKill = false) {
    // Fluid 60 FPS — directional punchy screen shake ONLY, zero global hitstop or freeze!
    const st = this.dummyState;
    if (isKill || amount >= 42) {
      st.shakeDirX = Math.cos(angle) * 2.2;
      st.shakeDirY = Math.sin(angle) * 2.2;
    }
  }

  damageDummy(amount, knockback, angle, color, sourceType = null, skillRef = null) {
    const st = this.dummyState;
    const d = st.dummy;
    const hitColor = skillRef?.chroma ? resolveChromaColor(skillRef.chroma, color, st.elapsed, 0) : color;
    let totalAmount = amount;
    // 3-Skill Combo Reaction on Practice Dummy!
    if (sourceType && d.markTimer > 0 && d.markType && d.markType !== sourceType) {
      totalAmount += 16;
      d.markTimer = 0;
      d.markType = null;
      audio.playCombo();
      this.spawnDummyShards(d.x, d.y, COMIC_PALETTE.yellow, 12);
      st.floatTexts.push({
        x: d.x - 14,
        y: d.y - d.radius - 42,
        text: 'COMBO!! +16',
        bg: COMIC_PALETTE.yellow,
        size: 14,
        isComicPop: true,
        tilt: -0.1,
        life: 0.72,
        maxLife: 0.72,
      });
    } else if (sourceType && (sourceType === 'projectile' || sourceType === 'aoe' || sourceType === 'summon')) {
      d.markTimer = 4.0;
      d.markType = sourceType;
    }

    const dealt = totalAmount * (st.player.awakenTimer > 0 ? st.player.awakenDmgMul || 1.25 : 1);
    d.hp -= dealt;

    // Player-Only Combo Counter (pure feel-good feedback, zero damage multiplier)
    const combo = st.playerCombo;
    combo.count = (combo.count || 0) + 1;
    combo.maxCount = Math.max(combo.maxCount || 0, combo.count);
    combo.timer = combo.maxTimer || 3.0;
    combo.pop = 1.0;

    if (skillRef) recordPracticeHit(skillRef, dealt, combo.count);

    let killed = false;
    if (d.hp <= 0) {
      d.hp = d.maxHp;
      killed = true;
      st.player.ultEnergy = Math.min(100, (st.player.ultEnergy || 0) + 40);
      st.player.expr = 'victory';
      st.player.exprTimer = 0.8;
      this.spawnDummyShards(d.x, d.y, COMIC_PALETTE.yellow, 16);
      st.floatTexts.push({
        x: d.x,
        y: d.y - d.radius - 32,
        text: 'K.O.!',
        bg: COMIC_PALETTE.yellow,
        size: 16,
        isComicPop: true,
        tilt: -0.12,
        life: 0.72,
        maxLife: 0.72,
      });
    } else if (amount >= 42) {
      st.floatTexts.push({
        x: d.x + 26,
        y: d.y - d.radius - 26,
        text: amount >= 55 ? 'BAM!' : 'ZAP!',
        bg: amount >= 55 ? COMIC_PALETTE.pink : COMIC_PALETTE.lime,
        size: 13,
        isComicPop: true,
        tilt: 0.1,
        life: 0.55,
        maxLife: 0.55,
      });
    }

    d.flash = 0.11;
    d.hitScale = 1.24;
    d.idleTime = 0;
    d.vx += Math.cos(angle) * knockback * 0.65;
    d.vy += Math.sin(angle) * knockback * 0.65;
    if (amount >= 45) st.shake = Math.min(4.5, st.shake + 1.6);
    this.triggerComicImpact(amount, angle, killed);

    st.damageLog.push({ time: st.elapsed, amount });
    if (amount > st.maxHit) st.maxHit = amount;

    st.floatTexts.push({
      x: d.x + (Math.random() - 0.5) * 26,
      y: d.y - d.radius - 10,
      text: `-${Math.round(amount)}`,
      color: amount >= 45 ? COMIC_PALETTE.yellow : COMIC_PALETTE.white,
      size: amount >= 45 ? 24 : 18,
      tilt: (Math.random() - 0.5) * 0.18,
      life: 0.8,
      maxLife: 0.8,
    });
    this.spawnDummyShards(d.x, d.y, hitColor, 8);
    audio.playHit(amount, combo.count);
    this.updateDummyMetrics();
  }

  spawnDummyShards(x, y, color, count) {
    const arr = this.dummyState.particles;
    for (let i = 0; i < count; i++) {
      if (arr.length >= 160) arr.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 195;
      arr.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 3.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        shape: i % 2 === 0 ? 'tri' : 'diamond',
        color: i % 3 === 0 ? COMIC_PALETTE.yellow : color,
        life: 0.24 + Math.random() * 0.18,
      });
    }
  }

  updateDummyMetrics() {
    const st = this.dummyState;
    const cutoff = st.elapsed - 3.0;
    st.damageLog = st.damageLog.filter((e) => e.time >= cutoff);
    const total = st.damageLog.reduce((sum, e) => sum + e.amount, 0);
    const dps = st.damageLog.length > 0 ? Math.round((total / 3.0) * 10) / 10 : 0;
    this.el.dummyLiveDps.textContent = String(dps);
    this.el.dummyMaxHit.textContent = String(Math.round(st.maxHit));
  }

  updateStageAbilityBar() {
    const p = this.dummyState.player;
    for (let slot = 0; slot < SKILL_SLOT_COUNT; slot++) {
      const sk = this.build.skills[slot];
      const cd = p.cooldowns[slot];
      const maxSeg = sk.type === 'dash' ? sk.dashSegments : 1;
      const curSeg = clamp(p.charges[slot], 0, maxSeg);
      const item = this.el.stageAbItems[slot];
      const status = this.el.stageAbStatuses[slot];
      item.classList.toggle('ready', cd <= 0);
      if (cd > 0) {
        status.textContent = `${cd.toFixed(1)}s`;
        status.style.color = '#FF1E6E';
      } else if (maxSeg > 1) {
        status.textContent = `${curSeg}/${maxSeg}段`;
        status.style.color = '#1D5BFF';
      } else {
        status.textContent = '就緒';
        status.style.color = '#1D5BFF';
      }
    }
    if (this.el.stageAbUlt && this.el.stageAbStatusUlt) {
      const pct = Math.floor(clamp(p.ultEnergy || 0, 0, 100));
      this.el.stageAbUlt.classList.toggle('ready', pct >= 100);
      this.el.stageAbStatusUlt.textContent = pct >= 100 ? '就緒!' : `${pct}%`;
      this.el.stageAbStatusUlt.style.color = pct >= 100 ? '#FF1E6E' : '#111111';
    }
  }

  startDummyLoop() {
    const tick = (ts) => {
      const dt = Math.min(0.05, (ts - (this.lastTime || ts)) / 1000);
      this.lastTime = ts;

      if (this.lockFlashTimer > 0) {
        this.lockFlashTimer = Math.max(0, this.lockFlashTimer - dt);
        if (this.lockFlashTimer === 0) this.renderSkillDock();
      }
      if (this.highestCostHintTimer > 0) {
        this.highestCostHintTimer = Math.max(0, this.highestCostHintTimer - dt);
        if (this.highestCostHintTimer === 0) {
          this.highestCostHintParam = null;
          this.renderSkillDock();
        }
      }
      if (!this.ghostPreview.active && this.ghostPreview.alpha > 0) {
        this.ghostPreview.alpha = Math.max(0, this.ghostPreview.alpha - dt * 2.2);
      }

      if (!this.isPaused) {
        this.updateDummySim(dt);
        this.renderDummySim();
        this.updateStageAbilityBar();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  updateDummySim(dt) {
    const st = this.dummyState;
    if (st.cursorReject) {
      st.cursorReject.timer -= dt;
      st.cursorReject.x = this.dummyMouse.x;
      st.cursorReject.y = this.dummyMouse.y;
      if (st.cursorReject.slot != null) {
        st.cursorReject.remain = Math.max(0, st.player.cooldowns[st.cursorReject.slot] || 0);
      }
      if (st.cursorReject.timer <= 0) st.cursorReject = null;
    }

    // Smooth 60 FPS — zero global hitstop/freeze! Decay ultimate banner cleanly while simulation keeps running
    if (st.ultCutIn) {
      st.ultCutIn.timer = Math.max(0, st.ultCutIn.timer - dt);
      if (st.ultCutIn.timer <= 0) st.ultCutIn = null;
    }

    // Tick Player-Only Combo decay timer
    if (st.playerCombo && st.playerCombo.count > 0) {
      st.playerCombo.timer = Math.max(0, st.playerCombo.timer - dt);
      st.playerCombo.pop = Math.max(0, st.playerCombo.pop - dt * 5.2);
      if (st.playerCombo.timer <= 0) st.playerCombo.count = 0;
    }

    st.elapsed += dt;
    st.shake = Math.max(0, st.shake - dt * 45);
    st.shakeDirX *= Math.pow(0.004, dt);
    st.shakeDirY *= Math.pow(0.004, dt);
    stepCameraKick(st, dt);
    if (st.driftSpeedlineTimer > 0) st.driftSpeedlineTimer = Math.max(0, st.driftSpeedlineTimer - dt);

    const p = st.player;
    stepActorMotion(p, dt, (nx, ny) => ({
      x: clamp(nx, 26, this.stageW - 26),
      y: clamp(ny, 26, this.stageH - 26),
    }));

    // Step Straight-Line Rapid ORA-ORA Multi-Fist Flurry in Practice Range!
    if (st.oraBarrages?.length) {
      for (let bi = st.oraBarrages.length - 1; bi >= 0; bi--) {
        const b = st.oraBarrages[bi];
        b.timer -= dt;
        while (b.timer <= 0 && b.fired < b.total) {
          b.timer += b.interval;
          const idx = b.fired++;
          const liveA = Math.atan2(this.dummyMouse.y - p.y, this.dummyMouse.x - p.x);
          const side = idx % 2 === 0 ? -1 : 1;
          const lat = side * (7 + (idx % 3) * 4.5);
          const perpX = -Math.sin(liveA) * lat;
          const perpY = Math.cos(liveA) * lat;
          const a = liveA + (Math.random() - 0.5) * 0.045;
          const pSpd = b.ev.physics.projSpeed * 1.16;
          audio.playOraPunch(idx);
          applyWeaponRecoil(p, liveA, 0.24);
          st.projectiles.push({
            x: p.x + Math.cos(liveA) * 24 + perpX,
            y: p.y + Math.sin(liveA) * 24 + perpY,
            vx: Math.cos(a) * pSpd,
            vy: Math.sin(a) * pSpd,
            angle: a,
            fistSide: side,
            radius: Math.max(8, Math.round(b.ev.physics.projRadius * 0.94)),
            damage: b.perDmg,
            knockback: Math.round(b.ev.physics.knockback * 0.42),
            color: b.skill.color,
            chroma: b.skill.chroma,
            chromaOffset: idx,
            skillRef: b.skill,
            visualModel: b.skill.visualModel,
            customPolygon: b.skill.customPolygon,
            modifier: b.skill.modifier || 'none',
            fxStyle: 'ora_fists',
            bouncesLeft: b.skill.modifier === 'ricochet' ? 2 : 0,
            pierceHit: false,
            life: (b.ev.physics.projRange * 1.05) / pSpd,
          });
          if (idx > 0 && idx % 4 === 0) {
            st.floatTexts.push({ x: p.x + Math.cos(liveA) * 30 + perpX, y: p.y - 26 + perpY * 0.4, text: 'ORA!', bg: COMIC_PALETTE.yellow, size: 12, isComicPop: true, tilt: side * 0.1, life: 0.34, maxLife: 0.34 });
          }
        }
        if (b.fired >= b.total) st.oraBarrages.splice(bi, 1);
      }
    }
    stepMeleeState(p, dt, Math.atan2(this.dummyMouse.y - p.y, this.dummyMouse.x - p.x), this.getDummyMeleeHooks());
    if (!p.dashAnim) {
      p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
      p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);
    }

    if (p.shieldTimer > 0) {
      p.shieldTimer = Math.max(0, p.shieldTimer - dt);
      if (p.shieldTimer === 0) {
        p.shieldHp = 0;
        p.shieldChroma = null;
      }
    }

    for (let slot = 0; slot < SKILL_SLOT_COUNT; slot++) {
      const sk = this.build.skills[slot];
      const maxSeg = sk.type === 'dash' || sk.type === 'melee' ? sk.dashSegments : 1;
      p.segDelays[slot] = Math.max(0, p.segDelays[slot] - dt);

      if (p.cooldowns[slot] > 0) {
        p.cooldowns[slot] = Math.max(0, p.cooldowns[slot] - dt);
        if (p.cooldowns[slot] === 0) p.charges[slot] = maxSeg;
      } else if (p.comboTimers[slot] > 0) {
        p.comboTimers[slot] = Math.max(0, p.comboTimers[slot] - dt);
        if (p.comboTimers[slot] === 0 && p.charges[slot] < maxSeg) p.cooldowns[slot] = sk.cooldown;
      }
    }

    // Full Practice Range Free WASD / Arrow Movement with Stage Boundary Collision!
    let mx = 0;
    let my = 0;
    if (this.dummyKeys.has('KeyW') || this.dummyKeys.has('ArrowUp')) my -= 1;
    if (this.dummyKeys.has('KeyS') || this.dummyKeys.has('ArrowDown')) my += 1;
    if (this.dummyKeys.has('KeyA') || this.dummyKeys.has('ArrowLeft')) mx -= 1;
    if (this.dummyKeys.has('KeyD') || this.dummyKeys.has('ArrowRight')) mx += 1;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my) || 1;
      const chargeSlow = p.meleeCharge ? 0.55 : 1;
      const spd = STANDARD_FIGHTER_STATS.moveSpeed * (p.awakenTimer > 0 ? 1.18 : 1) * chargeSlow;
      p.x = clamp(p.x + (mx / len) * spd * dt, 26, this.stageW - 26);
      p.y = clamp(p.y + (my / len) * spd * dt, 26, this.stageH - 26);
      p.moving = true;
      p.walkPhase = (p.walkPhase || 0) + dt * 11;
      if (p.awakenTimer > 0 && Math.random() < 0.25) {
        st.afterimages.push({ x: p.x, y: p.y, angle: p.angle, pure: false, chroma: 'lava_sun', segIdx: 0, life: 0.24, maxLife: 0.24 });
      }
    } else {
      p.moving = false;
    }
    p.angle = Math.atan2(this.dummyMouse.y - p.y, this.dummyMouse.x - p.x);

    const d = st.dummy;
    d.flash = Math.max(0, d.flash - dt);
    d.hitScale += (1 - d.hitScale) * Math.min(1, dt * 16);
    d.idleTime += dt;
    if (d.idleTime > 1.5 && d.hp < d.maxHp) d.hp = Math.min(d.maxHp, d.hp + 95 * dt);
    const dummyFrozen = st.timeStops.some((tz) => Math.hypot(d.x - tz.x, d.y - tz.y) <= tz.radius + d.radius);
    if (!dummyFrozen) {
      let targetX = st.dummyHome.x;
      let targetY = st.dummyHome.y;
      if (this.dummyMoveMode) {
        const ampX = Math.min(130, this.stageW * 0.16);
        const ampY = Math.min(145, this.stageH * 0.24);
        targetX = clamp(st.dummyHome.x + Math.sin(st.elapsed * 1.45) * ampX, 85, this.stageW - 65);
        targetY = clamp(st.dummyHome.y + Math.sin(st.elapsed * 2.15) * ampY, 80, this.stageH - 85);
        for (const g of st.grenades) {
          const gDist = Math.hypot(d.x - g.tx, d.y - g.ty);
          if (gDist < g.radius + d.radius + 32) {
            const awayA = Math.atan2(d.y - g.ty, d.x - g.tx);
            d.vx += Math.cos(awayA) * 520 * dt;
            d.vy += Math.sin(awayA) * 520 * dt;
          }
        }
        for (const ut of st.ultTelegraphs || []) {
          const vx = Math.cos(ut.angle) * ut.length;
          const vy = Math.sin(ut.angle) * ut.length;
          const lenSq = vx * vx + vy * vy || 1;
          const t = clamp(((d.x - ut.sx) * vx + (d.y - ut.sy) * vy) / lenSq, 0, 1);
          const dx = d.x - (ut.sx + vx * t);
          const dy = d.y - (ut.sy + vy * t);
          const dl = Math.hypot(dx, dy);
          if (dl < ut.width * 0.65 + d.radius + 30) {
            const px = dl > 1 ? dx / dl : -Math.sin(ut.angle);
            const py = dl > 1 ? dy / dl : Math.cos(ut.angle);
            d.vx += px * 640 * dt;
            d.vy += py * 640 * dt;
          }
        }
      }
      if (d.rootTimer > 0) {
        d.rootTimer = Math.max(0, d.rootTimer - dt);
        d.vx = 0;
        d.vy = 0;
      } else {
        const inOil = (st.oilSlicks || []).some((o) => Math.hypot(d.x - o.x, d.y - o.y) <= o.radius + d.radius * 0.5);
        const oilMul = inOil ? 0.58 : 1;
        d.vx += (targetX - d.x) * (this.dummyMoveMode ? 7.5 : 14) * oilMul * dt;
        d.vy += (targetY - d.y) * (this.dummyMoveMode ? 7.5 : 14) * oilMul * dt;
        d.vx *= Math.pow(0.08, dt);
        d.vy *= Math.pow(0.08, dt);
        d.x = clamp(d.x + d.vx * dt, 50, this.stageW - 50);
        d.y = clamp(d.y + d.vy * dt, 50, this.stageH - 50);
      }
    }

    // Embedded Explosive Nails (`nail_gun`) timer detonation on Practice Dummy
    if (d.nailData && d.nailData.stacks > 0) {
      d.nailData.timer -= dt;
      if (d.nailData.timer <= 0) {
        const nd = d.nailData;
        const boomDmg = nd.perDmg * nd.stacks;
        nd.stacks = 0;
        audio.playNailDetonate();
        st.slashes.push({ kind: 'starburst', x: d.x, y: d.y, r: 42, color: nd.color, seed: 1.7, life: 0.28, maxLife: 0.28 });
        this.spawnDummyShards(d.x, d.y, '#FFE600', 8);
        this.damageDummy(boomDmg, 65, 0, nd.color, 'projectile');
        st.floatTexts.push({ x: d.x, y: d.y - 38, text: `釘爆 +${boomDmg}!`, bg: '#FF6B00', size: 14, isComicPop: true, tilt: -0.08, life: 0.6, maxLife: 0.6 });
      }
    }

    // Step Deployable Riot Walls, Hologram Decoys, Oil Slicks & Rolling Wrecking Balls
    for (let i = st.riotWalls.length - 1; i >= 0; i--) {
      const rw = st.riotWalls[i];
      rw.life -= dt;
      rw.flash = Math.max(0, (rw.flash || 0) - dt);
      if (rw.life <= 0 || rw.hp <= 0) {
        this.spawnDummyShards(rw.x, rw.y, rw.color, 10);
        st.riotWalls.splice(i, 1);
      }
    }
    for (let i = st.decoys.length - 1; i >= 0; i--) {
      st.decoys[i].life -= dt;
      if (st.decoys[i].life <= 0) st.decoys.splice(i, 1);
    }
    for (let i = st.oilSlicks.length - 1; i >= 0; i--) {
      st.oilSlicks[i].life -= dt;
      if (st.oilSlicks[i].life <= 0) st.oilSlicks.splice(i, 1);
    }
    for (let i = st.rollingBalls.length - 1; i >= 0; i--) {
      const rb = st.rollingBalls[i];
      rb.x += rb.vx * dt;
      rb.y += rb.vy * dt;
      rb.life -= dt;
      rb.hitDummyCd = Math.max(0, (rb.hitDummyCd || 0) - dt);
      if (rb.hitDummyCd <= 0 && Math.hypot(d.x - rb.x, d.y - rb.y) <= rb.radius + d.radius) {
        rb.hitDummyCd = 0.45;
        audio.playPipeBonk();
        this.damageDummy(Math.round(rb.damage * 0.58), rb.knockback, rb.angle, rb.color, 'aoe', rb.skillRef);
        this.spawnDummyShards(d.x, d.y, '#FF6B00', 8);
        st.floatTexts.push({ x: d.x, y: d.y - 38, text: 'CRUSH!!', bg: '#FF6B00', size: 15, isComicPop: true, tilt: -0.1, life: 0.55, maxLife: 0.55 });
      }
      const hitEdge = rb.x <= rb.radius + 10 || rb.x >= this.stageW - rb.radius - 10 || rb.y <= rb.radius + 10 || rb.y >= this.stageH - rb.radius - 10;
      if (rb.life <= 0 || hitEdge) {
        audio.playAoeBlast(0.75);
        st.slashes.push({ kind: 'starburst', x: rb.x, y: rb.y, r: rb.blastRadius, color: rb.color, chroma: rb.chroma, seed: 2.1, life: 0.34, maxLife: 0.34 });
        spawnBlastCrater(st.decals, rb.x, rb.y, rb.blastRadius, rb.color);
        this.spawnDummyShards(rb.x, rb.y, rb.color, 12);
        if (Math.hypot(d.x - rb.x, d.y - rb.y) <= rb.blastRadius + d.radius) {
          this.damageDummy(Math.round(rb.damage * 0.65), rb.knockback, Math.atan2(d.y - rb.y, d.x - rb.x), rb.color, 'aoe', rb.skillRef);
        }
        // Apply AoE Modifiers on Wrecking Ball detonation!
        const safeX = clamp(rb.x - Math.cos(rb.angle || 0) * 14, 34, this.stageW - 34);
        const safeY = clamp(rb.y - Math.sin(rb.angle || 0) * 14, 34, this.stageH - 34);
        if (rb.modifier === 'cluster' && !rb.isClusterChild) {
          for (let c = 0; c < 3; c++) {
            const ca = (rb.angle || 0) + (Math.PI * 2 * c) / 3 + 0.35;
            const cSpd = 340;
            st.rollingBalls.push({
              x: safeX + Math.cos(ca) * 10,
              y: safeY + Math.sin(ca) * 10,
              vx: Math.cos(ca) * cSpd,
              vy: Math.sin(ca) * cSpd,
              angle: ca,
              radius: 12,
              blastRadius: Math.max(36, Math.round(rb.blastRadius * 0.56)),
              damage: Math.max(10, Math.round(rb.damage * 0.44)),
              knockback: Math.round(rb.knockback * 0.6),
              color: COMIC_PALETTE.yellow,
              chroma: rb.chroma,
              modifier: 'none',
              isClusterChild: true,
              skillRef: rb.skillRef,
              hitDummyCd: 0,
              life: 0.34,
              maxLife: 0.34,
            });
          }
        } else if (rb.modifier === 'burnZone') {
          st.hazardZones.push({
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
          audio.playVortex();
          st.vortexZones.push({
            x: safeX,
            y: safeY,
            radius: Math.max(88, Math.round(rb.blastRadius * 1.25)),
            life: 2.4,
            maxLife: 2.4,
          });
        }
        st.rollingBalls.splice(i, 1);
      }
    }

    // Active Shield Periodic Specials: Boombox Bass Pulse & Thunder Ram Zap!
    if (p.shieldTimer > 0 && p.shieldHp > 0) {
      if (p.shieldFxStyle === 'boombox_barrier') {
        p.bassPulseTimer = (p.bassPulseTimer || 0) - dt;
        if (p.bassPulseTimer <= 0) {
          p.bassPulseTimer = 0.65;
          const r = p.shieldPulseRadius || 105;
          audio.playBassPulse();
          st.slashes.push({ kind: 'shield_wave', x: p.x, y: p.y, r, color: COMIC_PALETTE.cyan, chroma: p.shieldChroma, life: 0.28, maxLife: 0.28 });
          if (Math.hypot(d.x - p.x, d.y - p.y) <= r + d.radius) {
            const kbA = Math.atan2(d.y - p.y, d.x - p.x);
            this.damageDummy(Math.max(8, Math.round((p.shieldDamage || 24) * 0.4)), 145, kbA, COMIC_PALETTE.cyan, 'shield', p.shieldSkillRef);
          }
          for (const pr of st.projectiles) {
            if (pr.fromDummy && Math.hypot(pr.x - p.x, pr.y - p.y) <= r + pr.radius) {
              pr.fromDummy = false;
              pr.vx = -pr.vx * 1.25;
              pr.vy = -pr.vy * 1.25;
              pr.angle = Math.atan2(pr.vy, pr.vx);
              pr.color = COMIC_PALETTE.cyan;
              st.floatTexts.push({ x: pr.x, y: pr.y - 24, text: 'BOUNCE!', bg: COMIC_PALETTE.cyan, size: 12, isComicPop: true, tilt: -0.06, life: 0.5, maxLife: 0.5 });
            }
          }
        }
      } else if (p.shieldFxStyle === 'thunder_aura') {
        p.thunderRamCd = Math.max(0, (p.thunderRamCd || 0) - dt);
        if (p.thunderRamCd <= 0 && Math.hypot(d.x - p.x, d.y - p.y) <= 22 + d.radius + 14) {
          p.thunderRamCd = 0.52;
          audio.playZapShock();
          const hitA = Math.atan2(d.y - p.y, d.x - p.x);
          this.damageDummy(Math.max(16, Math.round((p.shieldDamage || 24) * 0.85)), 110, hitA, COMIC_PALETTE.lime, 'shield', p.shieldSkillRef);
          this.spawnDummyShards(d.x, d.y, COMIC_PALETTE.yellow, 8);
          st.floatTexts.push({ x: d.x, y: d.y - 38, text: 'ZAP!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.1, life: 0.55, maxLife: 0.55 });
        }
      }
    }

    for (let i = st.grenades.length - 1; i >= 0; i--) {
      const g = st.grenades[i];
      g.timer -= dt;
      const gProg = clamp(1 - g.timer / Math.max(0.001, g.duration), 0, 1);
      if (g.fxStyle === 'spray_can' && !g.bounced && gProg >= 0.58) {
        g.bounced = true;
        audio.playGrenadeBounce();
        const bx = g.sx + (g.tx - g.sx) * 0.58;
        const by = g.sy + (g.ty - g.sy) * 0.58;
        const bCol = resolveChromaColor(g.chroma, g.color, st.elapsed, 0);
        const miniR = Math.round(g.radius * 0.65);
        spawnPaintSplat(st.decals, bx, by, bCol, miniR * 0.55);
        st.slashes.push({ kind: 'starburst', x: bx, y: by, r: miniR, color: bCol, chroma: g.chroma, seed: 1.3, life: 0.26, maxLife: 0.26 });
        st.floatTexts.push({ x: bx, y: by - 26, text: 'BOUNCE!', bg: COMIC_PALETTE.yellow, size: 13, isComicPop: true, tilt: -0.08, life: 0.5, maxLife: 0.5 });
        this.spawnDummyShards(bx, by, bCol, 7);
        const bDist = Math.hypot(d.x - bx, d.y - by);
        if (bDist <= miniR + d.radius) {
          this.damageDummy(Math.round(g.damage * 0.48), Math.round(g.knockback * 0.55), Math.atan2(d.y - by, d.x - bx), bCol, 'aoe', g.skillRef);
        }
      }
      if (g.timer <= 0) {
        audio.playAoeBlast(g.radius / 130);
        const seed = Math.random() * 6;
        const gCol = resolveChromaColor(g.chroma, g.color, st.elapsed, 0);
        st.slashes.push({ kind: 'starburst', x: g.tx, y: g.ty, r: g.radius, color: gCol, chroma: g.chroma, seed, life: 0.34, maxLife: 0.34 });
        st.scorchMarks.push({ x: g.tx, y: g.ty, r: g.radius * 0.85, seed, fxStyle: g.fxStyle || '', life: 2.6, maxLife: 2.6 });
        spawnBlastCrater(st.decals, g.tx, g.ty, g.radius, gCol);
        if (g.fxStyle === 'table_flip') {
          st.floatTexts.push({ x: g.tx, y: g.ty - 32, text: '掀桌衝擊!!', bg: COMIC_PALETTE.orange, size: 15, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
        }
        this.spawnDummyShards(g.tx, g.ty, gCol, 14);
        const distHit = Math.hypot(d.x - g.tx, d.y - g.ty);
        if (distHit <= g.radius + d.radius) {
          const dmg = computeGrenadeFalloff(distHit, g.radius + d.radius, g.damage);
          this.damageDummy(dmg, g.knockback, Math.atan2(d.y - g.ty, d.x - g.tx), gCol, 'aoe', g.skillRef);
        }
        // AoE Modifiers: cluster splits into 3 mini grenades; burnZone leaves 3.2s graffiti DoT zone
        if (g.modifier === 'cluster' && !g.isClusterChild) {
          for (let c = 0; c < 3; c++) {
            const ca = (Math.PI * 2 * c) / 3 + Math.random() * 0.5;
            st.grenades.push({
              sx: g.tx,
              sy: g.ty,
              tx: clamp(g.tx + Math.cos(ca) * 76, 36, this.stageW - 36),
              ty: clamp(g.ty + Math.sin(ca) * 76, 36, this.stageH - 36),
              radius: Math.max(34, Math.round(g.radius * 0.52)),
              damage: Math.max(10, Math.round(g.damage * 0.32)),
              knockback: 60,
              timer: 0.52,
              duration: 0.52,
              color: COMIC_PALETTE.yellow,
              visualModel: g.visualModel,
              customPolygon: g.customPolygon,
              modifier: 'none',
              fxStyle: g.fxStyle === 'spirit_bomb' ? 'spirit_bomb' : '',
              isClusterChild: true,
            });
          }
        } else if (g.modifier === 'burnZone') {
          st.hazardZones.push({ x: g.tx, y: g.ty, radius: Math.max(52, g.radius * 0.92), dps: Math.max(12, Math.round(g.damage * 0.32)), fxStyle: g.fxStyle || '', tickAccum: 0, life: 3.2, maxLife: 3.2 });
        } else if (g.modifier === 'vortex') {
          audio.playVortex();
          st.vortexZones.push({ x: g.tx, y: g.ty, radius: Math.max(88, g.radius * 1.15), life: 2.4, maxLife: 2.4 });
        }
        st.grenades.splice(i, 1);
      }
    }

    // Gravity Vortex pull on Practice Dummy
    for (let i = st.vortexZones.length - 1; i >= 0; i--) {
      const vz = st.vortexZones[i];
      vz.life -= dt;
      const dx = vz.x - d.x;
      const dy = vz.y - d.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist <= vz.radius + d.radius && dist > 10) {
        d.vx += (dx / dist) * 280 * dt;
        d.vy += (dy / dist) * 280 * dt;
      }
      if (vz.life <= 0) st.vortexZones.splice(i, 1);
    }

    // Time-Stop domes (including Q Ultimate "The World" end burst!)
    for (let i = st.timeStops.length - 1; i >= 0; i--) {
      const tz = st.timeStops[i];
      tz.life -= dt;
      if (tz.life <= 0) {
        if (tz.isUlt && Math.hypot(d.x - tz.x, d.y - tz.y) <= tz.radius + d.radius) {
          audio.playBarrelBoom();
          st.floatTexts.push({ x: d.x, y: d.y - 42, text: '時間開始流動!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
          this.damageDummy(tz.finishDamage || 55, 220, Math.atan2(d.y - tz.y, d.x - tz.x), COMIC_PALETTE.yellow, 'shield');
        }
        st.timeStops.splice(i, 1);
      }
    }

    // Practice Range Ultimate fast energy recharge (+22%/s) + Shared Ultimate Simulation!
    p.ultEnergy = Math.min(100, (p.ultEnergy || 0) + 22 * dt);
    if (p.awakenTimer > 0) {
      p.awakenTimer = Math.max(0, p.awakenTimer - dt);
      for (let s = 0; s < SKILL_SLOT_COUNT; s++) p.cooldowns[s] = Math.max(0, p.cooldowns[s] - dt * 0.9);
    }
    stepActiveUltimates(st, dt, {
      worldW: this.stageW,
      worldH: this.stageH,
      fxList: st.slashes,
      spawnShards: (x, y, col, n) => this.spawnDummyShards(x, y, col, n),
      onDomainTickOwner: (_ud, stepDt) => {
        for (let s = 0; s < SKILL_SLOT_COUNT; s++) p.cooldowns[s] = Math.max(0, p.cooldowns[s] - stepDt * 0.5);
      },
      hitLine: (_owner, _ownerId, sx, sy, ex, ey, halfW, dmg, kb, ang, col, src) => {
        const vx = ex - sx;
        const vy = ey - sy;
        const lenSq = vx * vx + vy * vy || 1;
        const t = clamp(((d.x - sx) * vx + (d.y - sy) * vy) / lenSq, 0, 1);
        if (Math.hypot(d.x - (sx + vx * t), d.y - (sy + vy * t)) <= halfW + d.radius) {
          this.damageDummy(dmg, kb, ang, col, src);
        }
      },
      hitCircle: (_owner, _ownerId, cx, cy, rad, dmg, kb, col, src) => {
        if (Math.hypot(d.x - cx, d.y - cy) <= rad + d.radius) {
          this.damageDummy(dmg, kb, Math.atan2(d.y - cy, d.x - cx), col, src);
        }
      },
      hitCone: (_owner, _ownerId, sx, sy, ang, len, halfAngle, coreR, dmg, kb, col, src) => {
        const dx = d.x - sx;
        const dy = d.y - sy;
        const dist = Math.hypot(dx, dy);
        let da = Math.atan2(dy, dx) - ang;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        if (dist <= len + d.radius && Math.abs(da) <= halfAngle + 0.08) {
          const mul = dist <= coreR ? 1.0 : 0.65;
          this.damageDummy(Math.round(dmg * mul), kb, Math.atan2(dy, dx), col, src);
        }
      },
    });

    // Delayed Iaido triple-burst snaps
    for (let i = st.iaidoMarks.length - 1; i >= 0; i--) {
      const im = st.iaidoMarks[i];
      im.timer -= dt;
      if (im.timer <= 0) {
        audio.playIaidoSnap();
        this.spawnDummyShards(d.x, d.y, COMIC_PALETTE.yellow, 14);
        st.floatTexts.push({ x: d.x + 14, y: d.y - d.radius - 36, text: '一閃!!', bg: COMIC_PALETTE.yellow, size: 16, isComicPop: true, tilt: -0.12, life: 0.72, maxLife: 0.72 });
        this.damageDummy(im.damage, 115, im.angle, im.color, 'dash', im.skillRef);
        st.iaidoMarks.splice(i, 1);
      }
    }

    if (d.markTimer > 0) d.markTimer = Math.max(0, d.markTimer - dt);
    if (d.dogBiteTimer > 0) d.dogBiteTimer = Math.max(0, d.dogBiteTimer - dt);
    p.dodgeInvuln = Math.max(0, (p.dodgeInvuln || 0) - dt);
    if (p.shieldTimer <= 0) {
      p.shieldModifier = 'none';
      p.shieldFxStyle = '';
    }
    if (p.exprTimer > 0) {
      p.exprTimer = Math.max(0, p.exprTimer - dt);
      if (p.exprTimer === 0) p.expr = 'idle';
    }

    // Practice Dummy Counter-Fire Mode (lets player test Shield Parry, Shield Block & Pure Dash Dodge!)
    if (this.dummyShootBack) {
      this.dummyShootTimer -= dt;
      if (this.dummyShootTimer <= 0) {
        this.dummyShootTimer = 1.8;
        const a = Math.atan2(p.y - d.y, p.x - d.x);
        audio.playMinionShot();
        st.projectiles.push({
          fromDummy: true,
          x: d.x + Math.cos(a) * (d.radius + 8),
          y: d.y + Math.sin(a) * (d.radius + 8),
          vx: Math.cos(a) * 300,
          vy: Math.sin(a) * 300,
          angle: a,
          radius: 9,
          damage: 24,
          knockback: 90,
          color: COMIC_PALETTE.enemyPink,
          visualModel: 'orb',
          customPolygon: null,
          modifier: 'none',
          bouncesLeft: 0,
          life: 3.0,
        });
      }
    }

    for (let i = st.hazardZones.length - 1; i >= 0; i--) {
      const hz = st.hazardZones[i];
      hz.life -= dt;
      hz.tickAccum += dt;
      if (hz.tickAccum >= 0.45) {
        hz.tickAccum = 0;
        if (Math.hypot(d.x - hz.x, d.y - hz.y) <= hz.radius + d.radius) {
          this.damageDummy(Math.max(4, Math.round(hz.dps * 0.45)), 12, 0, '#FF6B00');
        }
      }
      if (hz.life <= 0) st.hazardZones.splice(i, 1);
    }

    for (let i = st.telegraphs.length - 1; i >= 0; i--) {
      const tel = st.telegraphs[i];
      tel.timer -= dt;
      if (tel.fxStyle === 'serious_punch') p.chargeVibe = 0.85;
      if (tel.timer <= 0) {
        this.executeDummySkill(tel.ev, tel.angle, tel.segStep || 1);
        st.telegraphs.splice(i, 1);
      }
    }

    const specialMinionHooks = {
      isAudible: () => true,
      moveMinion: (m, dx, dy) => {
        m.x = clamp(m.x + dx, 24, this.stageW - 24);
        m.y = clamp(m.y + dy, 24, this.stageH - 24);
      },
      movePinball: (m, dx, dy) => {
        const nx = m.x + dx;
        const ny = m.y + dy;
        const bouncedX = nx <= 24 || nx >= this.stageW - 24;
        const bouncedY = ny <= 24 || ny >= this.stageH - 24;
        m.x = clamp(nx, 24, this.stageW - 24);
        m.y = clamp(ny, 24, this.stageH - 24);
        return { bouncedX, bouncedY };
      },
      onHitTarget: (_t, dmg, kb, ang, col, m) => this.damageDummy(dmg, kb, ang, col, 'summon', m.skillRef),
      onFloatText: (x, y, text, bg, size) => st.floatTexts.push({ x, y, text, bg, size, isComicPop: true, tilt: -0.08, life: 0.65, maxLife: 0.65 }),
      onSpawnSparks: (x, y, col, n) => this.spawnDummyShards(x, y, col, n),
      onSmokePuff: (x, y) => st.slashes.push({ kind: 'smoke_puff', x, y, life: 0.34, maxLife: 0.34 }),
      onExplosion: (x, y, rad, dmg, m) => {
        st.slashes.push({ kind: 'starburst', x, y, r: rad, color: m.color, chroma: m.chroma, seed: Math.random() * 6, life: 0.3, maxLife: 0.3 });
        this.spawnDummyShards(x, y, m.color || '#FFE600', 12);
        if (Math.hypot(d.x - x, d.y - y) <= rad + d.radius) {
          this.damageDummy(dmg, 130, Math.atan2(d.y - y, d.x - x), m.color, 'summon', m.skillRef);
        }
      },
      onSpawnGear: (gear) => {
        st.projectiles.push({
          ...gear,
          skillRef: null,
          visualModel: 'orb',
          customPolygon: null,
          sourceType: 'summon',
        });
      },
    };

    for (let i = st.minions.length - 1; i >= 0; i--) {
      const m = st.minions[i];
      m.life -= dt;
      if (m.life <= 0) {
        if (!detonateClockworkBot(m, specialMinionHooks) && !detonateShadowClone(m, specialMinionHooks)) {
          st.slashes.push({ kind: 'smoke_puff', x: m.x, y: m.y, dark: true, life: 0.34, maxLife: 0.34 });
        }
        st.minions.splice(i, 1);
        continue;
      }
      if (m.fxStyle === 'shadow_clone') {
        const scRes = stepShadowCloneMinion(m, d, dt, specialMinionHooks);
        if (scRes.detonated) st.minions.splice(i, 1);
        continue;
      }
      if (m.modifier !== 'mirror' && m.modifier !== 'kamikaze') {
        if (stepMadDogMinion(m, d, dt, specialMinionHooks)) continue;
        if (stepClockworkMinion(m, d, dt, specialMinionHooks)) continue;
      }
      const dx = d.x - m.x;
      const dy = d.y - m.y;
      const dist = Math.hypot(dx, dy) || 1;
      m.angle = Math.atan2(dy, dx);
      if (m.modifier === 'mirror') {
        const sideA = p.angle + Math.PI * 0.62;
        const tx = clamp(p.x + Math.cos(sideA) * 44, 24, this.stageW - 24);
        const ty = clamp(p.y + Math.sin(sideA) * 44, 24, this.stageH - 24);
        m.x += (tx - m.x) * Math.min(1, dt * 10);
        m.y += (ty - m.y) * Math.min(1, dt * 10);
        m.angle = p.angle;
        m.punchAnim = Math.max(0, (m.punchAnim || 0) - dt);
        m.fireCd -= dt;
        if (m.syncFireNow || m.fireCd <= 0) {
          const shotA = m.syncFireNow && m.syncAngle != null ? m.syncAngle : p.angle;
          m.syncFireNow = false;
          m.punchAnim = 0.25;
          m.fireCd = m.fireInterval * 1.25;
          audio.playMinionShot();
          st.projectiles.push({
            x: m.x + Math.cos(shotA) * (m.radius + 4),
            y: m.y + Math.sin(shotA) * (m.radius + 4),
            vx: Math.cos(shotA) * 580,
            vy: Math.sin(shotA) * 580,
            angle: shotA,
            radius: 8,
            damage: m.damage,
            knockback: 46,
            color: m.color,
            chroma: m.chroma,
            skillRef: m.skillRef,
            visualModel: 'orb',
            customPolygon: null,
            fxStyle: m.fxStyle === 'stand_spirit' ? 'stand_fist' : '',
            sourceType: 'summon',
            life: 0.78,
          });
        }
      } else if (m.modifier === 'kamikaze') {
        m.x = clamp(m.x + (dx / dist) * m.speed * dt, 24, this.stageW - 24);
        m.y = clamp(m.y + (dy / dist) * m.speed * dt, 24, this.stageH - 24);
        if (dist <= m.radius + d.radius + 8) {
          audio.playAoeBlast(0.45);
          st.slashes.push({ kind: 'starburst', x: m.x, y: m.y, r: 62, color: m.color, chroma: m.chroma, seed: Math.random() * 6, life: 0.28, maxLife: 0.28 });
          this.damageDummy(Math.round(m.damage * 2.2), 140, m.angle, m.color, 'summon', m.skillRef);
          st.minions.splice(i, 1);
          continue;
        }
      } else {
        if (dist > 140) {
          m.x = clamp(m.x + (dx / dist) * m.speed * dt, 24, this.stageW - 24);
          m.y = clamp(m.y + (dy / dist) * m.speed * dt, 24, this.stageH - 24);
        }
        m.punchAnim = Math.max(0, (m.punchAnim || 0) - dt);
        m.fireCd -= dt;
        if (m.fireCd <= 0) {
          m.fireCd = m.fireInterval;
          m.punchAnim = 0.22;
          audio.playMinionShot();
          if (m.modifier === 'healer') {
            p.shieldHp = Math.min(180, (p.shieldHp || 0) + 18);
            p.shieldTimer = Math.max(p.shieldTimer, 2.2);
          }
          const mShotFx =
            m.fxStyle === 'mad_dogs'
              ? 'mad_dog_fang'
              : m.fxStyle === 'tail_cannon'
              ? 'tail_cannon_shell'
              : m.fxStyle === 'clockwork_bot'
              ? 'clockwork_gear'
              : '';
          st.projectiles.push({
            x: m.x + Math.cos(m.angle) * (m.radius + 4),
            y: m.y + Math.sin(m.angle) * (m.radius + 4),
            vx: Math.cos(m.angle) * 520,
            vy: Math.sin(m.angle) * 520,
            angle: m.angle,
            radius: m.fxStyle === 'tail_cannon' ? 8 : 6,
            damage: m.damage,
            knockback: 38,
            color: m.color,
            chroma: m.chroma,
            skillRef: m.skillRef,
            visualModel: 'orb',
            customPolygon: null,
            fxStyle: mShotFx,
            sourceType: 'summon',
            life: 0.75,
          });
        }
      }
    }

    // Update flying Tether Chains in Practice Range
    for (let i = st.tethers.length - 1; i >= 0; i--) {
      const th = st.tethers[i];
      th.sx = p.x;
      th.sy = p.y;
      th.x += th.vx * dt;
      th.y += th.vy * dt;
      th.life -= dt;
      let done = false;

      if (th.x <= 24 || th.x >= this.stageW - 24 || th.y <= 24 || th.y >= this.stageH - 24) {
        if (th.modifier === 'wallZip') {
          audio.playOdmLatch();
          const zx = clamp(th.x, 42, this.stageW - 42);
          const zy = clamp(th.y, 42, this.stageH - 42);
          st.slashes.push({ kind: 'smoke_puff', x: th.x, y: th.y, life: 0.3, maxLife: 0.3 });
          this.spawnDummyShards(th.x, th.y, '#FFFFFF', 7);
          st.slashes.push({ kind: th.fxStyle === 'odm_grapple' ? 'odm_zip' : 'dash', sx: p.x, sy: p.y, ex: zx, ey: zy, width: 10, color: th.color, chroma: th.chroma, pure: true, life: 0.38, maxLife: 0.38 });
          startDashMotion(p, p.x, p.y, zx, zy, { duration: 0.16, fxStyle: 'odm_grapple', pure: true });
          applyCameraKick(st, th.angle, 4.2);
          st.floatTexts.push({ x: zx, y: zy - 36, text: '立體機動!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
        }
        done = true;
      } else if (Math.hypot(th.x - d.x, th.y - d.y) <= th.radius + d.radius) {
        this.damageDummy(th.damage, 40, th.angle, th.color, 'projectile', th.skillRef);
        if (th.modifier === 'swap') {
          audio.playClapSwap();
          const ox = p.x;
          const oy = p.y;
          const tx = d.x;
          const ty = d.y;
          // Leave 0.22s hollow dashed swap afterimages at both original spots!
          st.afterimages.push({ x: ox, y: oy, angle: p.angle, pure: true, chroma: th.chroma, segIdx: 0, life: 0.22, maxLife: 0.22 });
          st.afterimages.push({ x: tx, y: ty, angle: p.angle + Math.PI, pure: true, chroma: th.chroma, segIdx: 1, life: 0.22, maxLife: 0.22 });
          p.x = clamp(tx, 40, this.stageW - 40);
          p.y = clamp(ty, 40, this.stageH - 40);
          d.x = clamp(ox, 40, this.stageW - 40);
          d.y = clamp(oy, 40, this.stageH - 40);
          st.slashes.push({ kind: 'swap_clap', sx: ox, sy: oy, ex: p.x, ey: p.y, color: th.color, chroma: th.chroma, life: 0.44, maxLife: 0.44 });
          st.floatTexts.push({ x: p.x, y: p.y - 42, text: 'CLAP!', bg: '#9B4DFF', size: 16, isComicPop: true, tilt: -0.08, life: 0.78, maxLife: 0.78 });
        } else if (th.fxStyle === 'shadow_bind') {
          // Bespoke Tether: 影子模仿束縛 -> Does NOT pull; roots target in place for 1.2s!
          audio.playShadowRoot();
          d.rootTimer = 1.2;
          st.slashes.push({ kind: 'shadow_bind_hit', sx: p.x, sy: p.y, ex: d.x, ey: d.y, life: 0.65, maxLife: 0.65 });
          st.floatTexts.push({ x: d.x, y: d.y - 40, text: '影縛定身 1.2s!!', bg: '#1D5BFF', size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
        } else {
          if (!th.fxStyle || th.fxStyle === 'scrap_hook') audio.playHeavyChainDrag();
          else audio.playChainLatch();
          const pullDx = p.x - d.x;
          const pullDy = p.y - d.y;
          const pullDist = Math.hypot(pullDx, pullDy) || 1;
          const moveDist = Math.max(0, pullDist - 62) * th.pullRatio;
          d.x = clamp(d.x + (pullDx / pullDist) * moveDist, 40, this.stageW - 40);
          d.y = clamp(d.y + (pullDy / pullDist) * moveDist, 40, this.stageH - 40);
          applyCameraKick(st, th.angle + Math.PI, 3.8);
          const popLabel = th.fxStyle === 'kurapika_chain' ? '律法鎖鏈!!' : 'HOOKED!!';
          st.floatTexts.push({ x: d.x, y: d.y - 40, text: popLabel, bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.78, maxLife: 0.78 });
          if (th.modifier === 'soulBind') {
            st.soulBinds.push({ sx: p.x, sy: p.y, tx: d.x, ty: d.y, maxDist: 205, color: th.color, fxStyle: th.fxStyle || '', life: th.bindDuration, maxLife: th.bindDuration });
          }
        }
        done = true;
      }
      if (done || th.life <= 0) st.tethers.splice(i, 1);
    }

    for (let i = st.soulBinds.length - 1; i >= 0; i--) {
      const sb = st.soulBinds[i];
      sb.life -= dt;
      sb.sx = p.x;
      sb.sy = p.y;
      sb.tx = d.x;
      sb.ty = d.y;
      const dist = Math.hypot(d.x - p.x, d.y - p.y);
      if (dist > sb.maxDist + 24) {
        audio.playChainSnap();
        this.damageDummy(38, 120, Math.atan2(d.y - p.y, d.x - p.x), '#FF1E6E', 'projectile');
        st.floatTexts.push({ x: d.x, y: d.y - 42, text: '斷鏈爆裂 +38!!', bg: '#FF1E6E', size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
        st.soulBinds.splice(i, 1);
        continue;
      }
      if (sb.life <= 0) st.soulBinds.splice(i, 1);
    }

    for (let i = st.projectiles.length - 1; i >= 0; i--) {
      const pr = st.projectiles[i];
      if (pr.fromDummy && st.timeStops.some((tz) => Math.hypot(pr.x - tz.x, pr.y - tz.y) <= tz.radius + pr.radius)) {
        continue;
      }
      if (pr.modifier === 'homing') {
        const desired = Math.atan2(d.y - pr.y, d.x - pr.x);
        const curA = Math.atan2(pr.vy, pr.vx);
        let diff = desired - curA;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const spd = Math.hypot(pr.vx, pr.vy);
        const nextA = curA + clamp(diff, -3.4 * dt, 3.4 * dt);
        pr.vx = Math.cos(nextA) * spd;
        pr.vy = Math.sin(nextA) * spd;
        pr.angle = nextA;
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      if (pr.bouncesLeft > 0) {
        if (pr.x < pr.radius + 6 || pr.x > this.stageW - pr.radius - 6) {
          pr.vx = -pr.vx;
          pr.x = clamp(pr.x, pr.radius + 8, this.stageW - pr.radius - 8);
          pr.angle = Math.atan2(pr.vy, pr.vx);
          pr.bouncesLeft -= 1;
          audio.playRicochet();
          this.spawnDummyShards(pr.x, pr.y, pr.color, 5);
        }
        if (pr.y < pr.radius + 6 || pr.y > this.stageH - pr.radius - 6) {
          pr.vy = -pr.vy;
          pr.y = clamp(pr.y, pr.radius + 8, this.stageH - pr.radius - 8);
          pr.angle = Math.atan2(pr.vy, pr.vx);
          pr.bouncesLeft -= 1;
          audio.playRicochet();
          this.spawnDummyShards(pr.x, pr.y, pr.color, 5);
        }
      }
      if (pr.fromDummy) {
        // Check Deployable Riot Wall blocking dummy projectile!
        let blockedByWall = false;
        for (const rw of st.riotWalls) {
          if (pointToSegmentDist(pr.x, pr.y, rw.x1, rw.y1, rw.x2, rw.y2).dist <= pr.radius + rw.thickness * 0.6) {
            rw.hp -= pr.damage;
            rw.flash = 0.1;
            audio.playShieldBlock();
            this.spawnDummyShards(pr.x, pr.y, '#00D4FF', 6);
            st.floatTexts.push({ x: rw.x, y: rw.y - 22, text: '防爆擋彈!', bg: COMIC_PALETTE.cyan, size: 12, isComicPop: true, tilt: -0.05, life: 0.48, maxLife: 0.48 });
            blockedByWall = true;
            break;
          }
        }
        if (blockedByWall) { st.projectiles.splice(i, 1); continue; }

        // Check Skate Slide Decoy absorbing dummy projectile!
        let absorbedByDecoy = false;
        for (let di = st.decoys.length - 1; di >= 0; di--) {
          const dec = st.decoys[di];
          if (Math.hypot(pr.x - dec.x, pr.y - dec.y) <= pr.radius + dec.radius) {
            audio.playShieldBlock();
            this.spawnDummyShards(dec.x, dec.y, COMIC_PALETTE.cyan, 10);
            st.floatTexts.push({ x: dec.x, y: dec.y - 30, text: '誘餌擋槍!', bg: COMIC_PALETTE.cyan, size: 13, isComicPop: true, tilt: -0.08, life: 0.55, maxLife: 0.55 });
            st.decoys.splice(di, 1);
            absorbedByDecoy = true;
            break;
          }
        }
        if (absorbedByDecoy) { st.projectiles.splice(i, 1); continue; }

        if (Math.hypot(pr.x - p.x, pr.y - p.y) <= pr.radius + 22) {
          if (p.shieldHp > 0 && p.shieldModifier === 'parry') {
            const hitRimA = Math.atan2(pr.y - p.y, pr.x - p.x);
            triggerShieldHitFlash(p, hitRimA);
            pr.fromDummy = false;
            pr.vx = -pr.vx * 1.35;
            pr.vy = -pr.vy * 1.35;
            pr.angle = Math.atan2(pr.vy, pr.vx);
            pr.color = COMIC_PALETTE.cyan;
            pr.life = 2.0;
            p.expr = 'victory';
            p.exprTimer = 0.8;
            audio.playParry();
            this.spawnDummyShards(p.x + Math.cos(hitRimA) * 32, p.y + Math.sin(hitRimA) * 32, '#FFFFFF', 7);
            this.triggerComicImpact(50, pr.angle, false);
            st.floatTexts.push({ x: p.x, y: p.y - 38, text: 'PARRY!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.1, life: 0.7, maxLife: 0.7 });
            continue;
          } else if (p.dodgeInvuln > 0) {
            st.floatTexts.push({ x: p.x, y: p.y - 34, text: 'DODGE!', bg: COMIC_PALETTE.cyan, size: 13, isComicPop: true, tilt: -0.08, life: 0.55, maxLife: 0.55 });
            st.projectiles.splice(i, 1);
            continue;
          } else if (p.shieldHp > 0) {
            const hitRimA = Math.atan2(pr.y - p.y, pr.x - p.x);
            triggerShieldHitFlash(p, hitRimA);
            p.shieldHp = Math.max(0, p.shieldHp - pr.damage);
            p.expr = 'victory';
            p.exprTimer = 0.6;
            audio.playShieldBlock();
            this.spawnDummyShards(p.x + Math.cos(hitRimA) * 32, p.y + Math.sin(hitRimA) * 32, '#FFFFFF', 6);
            st.floatTexts.push({ x: p.x, y: p.y - 34, text: '護盾!', bg: COMIC_PALETTE.cyan, size: 13, isComicPop: true, tilt: 0.06, life: 0.55, maxLife: 0.55 });
            st.projectiles.splice(i, 1);
            continue;
          } else {
            p.expr = 'hit';
            p.exprTimer = 0.35;
            audio.playHit(24);
            st.floatTexts.push({ x: p.x, y: p.y - 34, text: `-${pr.damage}`, color: COMIC_PALETTE.enemyPink, size: 18, tilt: -0.08, life: 0.65, maxLife: 0.65 });
            this.spawnDummyShards(p.x, p.y, COMIC_PALETTE.enemyPink, 8);
            st.projectiles.splice(i, 1);
            continue;
          }
        }
        if (pr.life <= 0 || pr.x < -30 || pr.x > this.stageW + 30 || pr.y < -30 || pr.y > this.stageH + 30) {
          st.projectiles.splice(i, 1);
        }
        continue;
      }
      if (Math.hypot(pr.x - d.x, pr.y - d.y) <= pr.radius + d.radius) {
        const applyProjHit = () => {
          let hitDmg = pr.damage;
          let hitKb = pr.knockback;
          if (pr.fxStyle === 'heavy_sniper') {
            const ls = computeSniperLongshotMul(pr.sx, pr.sy, d.x, d.y);
            if (ls.isLongshot) {
              hitDmg = Math.round(hitDmg * ls.mul);
              st.floatTexts.push({ x: d.x, y: d.y - 44, text: `LONGSHOT ${ls.mul.toFixed(2)}×!`, bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.65, maxLife: 0.65 });
            }
          } else if (pr.fxStyle === 'bone_buckshot' && pr.sx != null && Math.hypot(d.x - pr.sx, d.y - pr.sy) <= 170) {
            hitKb = Math.round(hitKb * 1.38);
          }
          this.damageDummy(hitDmg, hitKb, Math.atan2(pr.vy, pr.vx), pr.color, pr.sourceType || 'projectile', pr.skillRef);
          if (pr.fxStyle === 'nail_gun') {
            const nailRes = addNailStack(d, p, pr.damage, pr.color);
            if (nailRes.burst) {
              audio.playNailDetonate();
              st.slashes.push({ kind: 'starburst', x: d.x, y: d.y, r: 58, color: '#FF6B00', seed: 2.4, life: 0.32, maxLife: 0.32 });
              this.spawnDummyShards(d.x, d.y, '#FFE600', 12);
              this.damageDummy(nailRes.burstDmg, 110, Math.atan2(pr.vy, pr.vx), '#FF6B00', 'projectile', pr.skillRef);
              st.floatTexts.push({ x: d.x, y: d.y - 46, text: `3釘爆裂 +${nailRes.burstDmg}!!`, bg: '#FF6B00', size: 15, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
            }
          }
        };
        if (pr.modifier === 'pierce') {
          if (!pr.pierceHit) {
            pr.pierceHit = true;
            applyProjHit();
          }
        } else {
          applyProjHit();
          st.projectiles.splice(i, 1);
          continue;
        }
      }
      if (pr.life <= 0 || pr.x < -30 || pr.x > this.stageW + 30 || pr.y < -30 || pr.y > this.stageH + 30) {
        st.projectiles.splice(i, 1);
      }
    }

    for (let i = st.muzzleFlashes.length - 1; i >= 0; i--) {
      st.muzzleFlashes[i].life -= dt;
      if (st.muzzleFlashes[i].life <= 0) st.muzzleFlashes.splice(i, 1);
    }
    updateBattlefieldDecals(st.decals, dt);
    for (let i = st.scorchMarks.length - 1; i >= 0; i--) {
      st.scorchMarks[i].life -= dt;
      if (st.scorchMarks[i].life <= 0) st.scorchMarks.splice(i, 1);
    }
    for (let i = st.slashes.length - 1; i >= 0; i--) {
      st.slashes[i].life -= dt;
      if (st.slashes[i].life <= 0) st.slashes.splice(i, 1);
    }
    for (let i = st.afterimages.length - 1; i >= 0; i--) {
      st.afterimages[i].life -= dt;
      if (st.afterimages[i].life <= 0) st.afterimages.splice(i, 1);
    }
    for (let i = st.particles.length - 1; i >= 0; i--) {
      const pt = st.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      pt.life -= dt;
      if (pt.life <= 0) st.particles.splice(i, 1);
    }
    for (let i = st.floatTexts.length - 1; i >= 0; i--) {
      const ft = st.floatTexts[i];
      ft.y -= 42 * dt;
      ft.life -= dt;
      if (ft.life <= 0) st.floatTexts.splice(i, 1);
    }

    if (Math.floor(st.elapsed * 4) !== Math.floor((st.elapsed - dt) * 4)) {
      this.updateDummyMetrics();
    }
  }

  renderDummySim() {
    const ctx = this.dummyCtx;
    const w = this.stageW;
    const h = this.stageH;
    const st = this.dummyState;
    const pats = getComicPatterns(ctx);

    ctx.save();
    const shakeScale = getScreenShakeScale();
    const kickX = st.camKickX || 0;
    const kickY = st.camKickY || 0;
    if ((shakeScale > 0 && (st.shake > 0.1 || Math.abs(st.shakeDirX) > 0.1 || Math.abs(st.shakeDirY) > 0.1)) || Math.abs(kickX) > 0.05 || Math.abs(kickY) > 0.05) {
      const sx = clamp((Math.random() - 0.5) * Math.min(6, st.shake) * 0.85 + st.shakeDirX, -4, 4) * shakeScale + kickX;
      const sy = clamp((Math.random() - 0.5) * Math.min(6, st.shake) * 0.85 + st.shakeDirY, -4, 4) * shakeScale + kickY;
      ctx.translate(sx, sy);
    }

    drawComicFloor(ctx, w, h, { gridStep: 52, floorTag: GAME_CONFIG.PRACTICE_TAG });
    drawBattlefieldDecals(ctx, st.decals);
    for (const sc of st.scorchMarks) {
      if (sc.fxStyle === 'table_flip') drawComicTableCrater(ctx, sc);
      else drawComicScorch(ctx, sc);
    }
    for (const hz of st.hazardZones) {
      if (hz.fxStyle === 'shrine_domain') drawComicShrineZone(ctx, hz, st.elapsed);
      else drawComicHazardZone(ctx, hz);
    }
    for (const vz of st.vortexZones) drawComicVortexZone(ctx, vz, st.elapsed);
    for (const oil of st.oilSlicks || []) drawOilSlickFx(ctx, oil, st.elapsed);
    renderUltimateGroundLayer(ctx, st);
    for (const tz of st.timeStops) drawComicTimeStopZone(ctx, tz);
    for (const rw of st.riotWalls || []) drawRiotWallFx(ctx, rw, st.elapsed);
    for (const dec of st.decoys || []) drawDecoyCloneFx(ctx, dec, st.elapsed, this.playerAvatar);
    for (const rb of st.rollingBalls || []) drawRollingWreckingBallFx(ctx, rb, st.elapsed);

    // Interactive Slider Ghost Preview drawn right on the stage!
    if (this.ghostPreview.alpha > 0.02) {
      const activeEv = evaluateSkill(this.build.skills[this.activeSlot]);
      drawSkillGhostPreview(ctx, st.player.x, st.player.y, this.dummyMouse.x, this.dummyMouse.y, activeEv, this.ghostPreview.alpha);
    }

    ctx.beginPath();
    ctx.arc(st.dummyHome.x, st.dummyHome.y, 40, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.2)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const g of st.grenades) {
      drawComicHalftoneTelegraph(ctx, g.tx, g.ty, g.radius, 1 - g.timer / g.duration);
    }
    for (const tel of st.telegraphs) {
      const progress = 1 - tel.timer / tel.duration;
      if (tel.kind === 'aoe') drawComicHalftoneTelegraph(ctx, tel.tx, tel.ty, tel.radius, progress);
      else drawComicLineTelegraph(ctx, tel.sx, tel.sy, tel.tx, tel.ty, tel.width, progress, tel.fxStyle || '');
    }
    renderUltimateTelegraphLayer(ctx, st);

    for (const ai of st.afterimages) drawComicChromaticGhost(ctx, ai, drawStandardFighter, st.elapsed);

    for (const sl of st.slashes) {
      const alpha = clamp(sl.life / sl.maxLife, 0, 1);
      const slCol = sl.chroma ? resolveChromaColor(sl.chroma, sl.color, st.elapsed, 0) : sl.color;
      if (sl.kind === 'starburst') drawComicStarburst(ctx, sl.x, sl.y, sl.r, slCol, alpha, sl.seed);
      else if (sl.kind === 'shield_wave') drawComicShieldWave(ctx, sl.x, sl.y, sl.r, slCol, alpha);
      else if (sl.kind === 'beam') drawComicBeam(ctx, { ...sl, color: slCol });
      else if (sl.kind === 'serious_punch') drawComicSeriousPunch(ctx, { ...sl, color: slCol });
      else if (sl.kind === 'thunder_dash') drawComicThunderDash(ctx, { ...sl, color: slCol }, st.elapsed);
      else if (sl.kind === 'instant_tp') drawComicInstantTp(ctx, { ...sl, color: slCol }, st.elapsed);
      else if (sl.kind === 'smoke_puff') drawComicSmokePuff(ctx, sl);
      else if (sl.kind === 'awaken_pillar') drawAwakenPillarFx(ctx, sl);
      else if (sl.kind === 'melee_clash') drawMeleeClashFx(ctx, sl);
      else if (sl.kind === 'cross_slash') drawComicCrossSlash(ctx, sl, st.elapsed);
      else if (sl.kind === 'deflect_star') drawComicDeflectStar(ctx, sl);
      else if (sl.kind === 'melee_slash') drawMeleeSlashFx(ctx, { ...sl, color: slCol }, st.elapsed);
      else if (sl.kind === 'swap_clap') drawSwapClapFx(ctx, { ...sl, color: slCol });
      else if (sl.kind === 'odm_zip') drawOdmZipFx(ctx, { ...sl, color: slCol });
      else if (sl.kind === 'shadow_bind_hit') drawShadowBindHitFx(ctx, sl);
      else if (sl.kind === 'table_flip_wave') drawTableFlipWaveFx(ctx, sl);
      else drawComicDashTrail(ctx, sl, st.elapsed);
    }
    for (const sb of st.soulBinds) drawSoulBindLink(ctx, sb, st.elapsed);
    for (const th of st.tethers) drawTetherChain(ctx, th, st.elapsed);

    // Cel-Shaded Training Dummy
    const d = st.dummy;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.scale(d.hitScale, d.hitScale);
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.beginPath();
    ctx.arc(5, 6, d.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.flash > 0 ? '#FFFFFF' : COMIC_PALETTE.yellow;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, d.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COMIC_PALETTE.enemyPink;
    ctx.beginPath();
    ctx.arc(0, 0, d.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const hpPct = clamp(d.hp / d.maxHp, 0, 1);
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillRect(-36, -d.radius - 20, 72, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-34, -d.radius - 18, 68, 6);
    ctx.fillStyle = COMIC_PALETTE.lime;
    ctx.fillRect(-34, -d.radius - 18, 68 * hpPct, 6);
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.font = '900 12px Impact, "Arial Black", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`木樁 ${Math.ceil(d.hp)}`, 0, d.radius + 19);
    ctx.restore();
    if (d.markTimer > 0) drawComicPlasmaMark(ctx, d.x, d.y, st.elapsed);
    if (d.rootTimer > 0) drawShadowRootFx(ctx, d.x, d.y, d.radius, st.elapsed);
    if (d.nailData?.stacks > 0) drawEmbeddedNailsFx(ctx, d.x, d.y, d.radius, d.nailData, st.elapsed);
    if (st.timeStops.some((tz) => Math.hypot(d.x - tz.x, d.y - tz.y) <= tz.radius + d.radius)) {
      drawTimeFreezeBrackets(ctx, d.x, d.y, d.radius);
    }
    for (const im of st.iaidoMarks) drawComicIaidoMarks(ctx, d.x, d.y, 1 - im.timer / im.maxTimer);

    ctx.save();
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.2)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(st.player.x, st.player.y);
    ctx.lineTo(this.dummyMouse.x, this.dummyMouse.y);
    ctx.stroke();
    ctx.restore();

    for (const m of st.minions) {
      const mCol = m.chroma ? resolveChromaColor(m.chroma, m.color, st.elapsed, 0) : m.color;
      const mDraw = m.chroma ? { ...m, color: mCol } : m;
      if (!drawAnimeMinion(ctx, mDraw, st.elapsed, this.playerAvatar)) drawSummonMinion(ctx, mDraw);
    }

    let dashCharges = 0;
    let dashMaxCharges = 0;
    for (let s = 0; s < SKILL_SLOT_COUNT; s++) {
      if (this.build.skills[s].type === 'dash' && this.build.skills[s].dashSegments > dashMaxCharges) {
        dashMaxCharges = this.build.skills[s].dashSegments;
        dashCharges = st.player.cooldowns[s] > 0 ? 0 : st.player.charges[s];
      }
    }
    if (st.player.shieldTimer > 0 && st.player.shieldFxStyle === 'hero_cape') {
      drawComicFighterAura(ctx, st.player.x, st.player.y, 22, 'hero_cape', st.player.angle, st.elapsed);
      drawSuperArmorAuraFx(ctx, st.player.x, st.player.y, 22, st.elapsed);
    }
    drawAvatarFighter(ctx, st.player.x, st.player.y, st.player.angle, this.playerAvatar, {
      accent: COMIC_PALETTE.playerBlue,
      isEnemy: false,
      shieldHp: st.player.shieldHp,
      shieldPattern: pats.halftoneCyan,
      outlineColor: getSelectedOutlineColor(),
      squashX: st.player.squashX,
      squashY: st.player.squashY,
      leanAngle: st.player.leanAngle || 0,
      spinAngle: st.player.spinAngle || 0,
      dashDragX: st.player.dashDragX || 0,
      dashDragY: st.player.dashDragY || 0,
      recoilX: st.player.recoilX || 0,
      recoilY: st.player.recoilY || 0,
      chargeVibe: st.player.chargeVibe || 0,
      shieldPopScale: getShieldPopScale(st.player),
      shieldHitTimer: st.player.shieldHitTimer || 0,
      shieldHitAngle: st.player.shieldHitAngle || 0,
      moving: st.player.moving,
      walkPhase: st.player.walkPhase || 0,
      dashCharges,
      dashMaxCharges,
      expression: st.player.expr || 'idle',
      time: st.elapsed,
    });
    if (st.player.shieldHp > 0 && st.player.shieldChroma) {
      const sc = resolveChromaColor(st.player.shieldChroma, COMIC_PALETTE.cyan, st.elapsed, 0);
      ctx.save();
      ctx.beginPath();
      ctx.arc(st.player.x, st.player.y, 31, 0, Math.PI * 2);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 3.0;
      ctx.stroke();
      ctx.strokeStyle = sc;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }
    if (st.player.awakenTimer > 0) {
      drawUltAwakenAura(ctx, st.player.x, st.player.y, 22, st.elapsed);
    }
    if (st.player.meleeCharge) {
      drawMeleeChargeOverlay(ctx, st.player.x, st.player.y, st.player.angle, st.player.meleeCharge, st.elapsed);
    }
    if (st.player.hakiStacks > 0) {
      drawHakiPips(ctx, st.player.x, st.player.y, st.player.hakiStacks, st.elapsed);
    }
    if (st.player.shieldTimer > 0 && st.player.shieldFxStyle && st.player.shieldFxStyle !== 'hero_cape') {
      drawComicFighterAura(ctx, st.player.x, st.player.y, 22, st.player.shieldFxStyle, st.player.angle, st.elapsed);
    }

    renderUltimateTopLayer(ctx, st, w, h, () => st.player);
    for (const mf of st.muzzleFlashes) drawComicMuzzleFlash(ctx, mf, st.elapsed);
    for (const pr of st.projectiles) {
      const pCol = pr.chroma ? resolveChromaColor(pr.chroma, pr.color, st.elapsed, pr.chromaOffset || 0) : pr.color;
      const prDraw = pr.chroma ? { ...pr, color: pCol } : pr;
      if (pr.isSwordWave) drawSwordWaveProjectile(ctx, prDraw);
      else if (!drawAnimeProjectile(ctx, prDraw, st.elapsed)) {
        drawSkillProjectile(ctx, pr.x, pr.y, pr.angle, pr.radius, pCol, pr.visualModel, pr.customPolygon);
      }
    }
    for (const g of st.grenades) {
      const gCol = g.chroma ? resolveChromaColor(g.chroma, g.color, st.elapsed, 0) : g.color;
      const gDraw = g.chroma ? { ...g, color: gCol } : g;
      if (!drawAnimeGrenade(ctx, gDraw, st.elapsed)) drawThrownGrenade(ctx, gDraw);
    }
    for (const pt of st.particles) drawComicShard(ctx, pt);
    for (const ft of st.floatTexts) drawComicFloatText(ctx, ft);
    if (st.cursorReject) drawCursorCdReject(ctx, st.cursorReject);

    ctx.restore();

    drawPlayerComboHud(ctx, w, h, st.playerCombo, st.elapsed);
    renderUltimateOverlay(ctx, w, h, st);
  }
}
