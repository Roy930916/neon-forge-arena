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
  getAppearancesForType,
  getModifierDef,
  importBuildCode,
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
  drawComicBeam,
  drawComicChromaticGhost,
  drawComicDashTrail,
  drawComicFighterAura,
  drawComicFloatText,
  drawComicFloor,
  drawComicHalftoneTelegraph,
  drawComicHazardZone,
  drawComicIaidoMarks,
  drawComicImpactFrame,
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
  drawSkillGhostPreview,
  getComicPatterns,
} from './comicFx.js';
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
  drawMeleeSlashFx,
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
  constructor(onLaunchLocal, onLaunchOnline, onReturnTitle, onOpenAvatar) {
    this.onLaunchLocal = onLaunchLocal;
    this.onLaunchOnline = onLaunchOnline;
    this.onReturnTitle = onReturnTitle;
    this.onOpenAvatar = onOpenAvatar;
    this.playerAvatar = loadPlayerAvatar();
    this.build = cloneBuild(DEFAULT_LOADOUT);
    this.mode = '1v1';
    this.activeSlot = 0;
    this.hardLock = true;
    this.drawerCollapsed = false;
    this.dummyShootBack = false;
    this.dummyShootTimer = 1.6;
    this.dummyMoveMode = false;
    this.lockFlashTimer = 0;
    this.lockFlashMsg = '';
    this.highestCostHintParam = null;
    this.highestCostHintTimer = 0;
    this.toastTimer = null;
    this.savedCustomSkills = this.loadSavedSkills();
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

  syncSoundButton() {
    const icon = audio.enabled ? '🔊' : '🔇';
    if (this.el?.btnSound) {
      this.el.btnSound.textContent = icon;
      this.el.btnSound.classList.toggle('muted', !audio.enabled);
    }
    const titleBtn = document.getElementById('btn-title-sound');
    if (titleBtn) {
      titleBtn.textContent = icon;
      titleBtn.classList.toggle('muted', !audio.enabled);
    }
    const bgmIcon = audio.bgmEnabled ? '🎵' : '🔇';
    if (this.el?.btnBgm) {
      this.el.btnBgm.textContent = bgmIcon;
      this.el.btnBgm.classList.toggle('muted', !audio.bgmEnabled);
    }
    const titleBgm = document.getElementById('btn-title-bgm');
    if (titleBgm) {
      titleBgm.textContent = bgmIcon;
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
    const text = message || '⚠ 不可攜帶重複技能！';
    this.showBudgetLockNotice(text);
    this.showToast(text);
  }

  equipSkillToSlot(targetSlot, skill, { closeLib = false, silentToast = false } = {}) {
    const conflict = this.findEquippedSlot(skill, targetSlot);
    if (conflict !== -1) {
      this.activeSlot = targetSlot;
      this.triggerDuplicateBlock(
        conflict,
        `⚠ 不可攜帶重複技能！「${skill.name}」已裝備於 ${SLOT_LABELS[conflict]}`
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
      this.showToast(`✓ 已將「${skill.name}」裝備至 ${SLOT_LABELS[targetSlot]}`);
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
        cooldowns: [0, 0, 0],
        charges: [1, 1, 1],
        comboTimers: [0, 0, 0],
        segDelays: [0, 0, 0],
        shieldHp: 0,
        shieldTimer: 0,
        shieldModifier: 'none',
        shieldFxStyle: '',
        dodgeInvuln: 0,
        ultEnergy: 100,
        awakenTimer: 0,
        awakenDmgMul: 1,
        expr: 'idle',
        exprTimer: 0,
      },
      dummyHome,
      dummy: { x: dummyHome.x, y: dummyHome.y, vx: 0, vy: 0, hp: 500, maxHp: 500, radius: 28, flash: 0, hitScale: 1, idleTime: 0, markTimer: 0, markType: null },
      projectiles: [],
      tethers: [],
      soulBinds: [],
      grenades: [],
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
      muzzleFlashes: [],
      afterimages: [],
      particles: [],
      floatTexts: [],
      cursorReject: null,
      damageLog: [],
      maxHit: 0,
      shake: 0,
      shakeDirX: 0,
      shakeDirY: 0,
      hitstopTimer: 0,
      impactFrameTimer: 0,
      impactCooldown: 0,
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
   * Called when player clicks "📋 偷學對手配點" on post-match result card!
   * Strictly re-validates through balance.js before applying.
   */
  applyStolenBuild(rawBuild) {
    const check = validateBuild(rawBuild);
    if (!check.valid) {
      audio.playWarning();
      this.showToast(`✕ 無法套用：${check.reason}`);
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
    this.showToast('📋 已複製對手配點！立即在右側試打體驗');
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
      ultTypePills: document.querySelectorAll('#ult-type-pills .ult-pill'),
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
      libSearchInput: document.getElementById('lib-search-input'),
      libSearchClear: document.getElementById('lib-search-clear'),
      libCatPills: document.querySelectorAll('#lib-cat-pills .lib-pill'),
      libSourcePills: document.querySelectorAll('#lib-source-pills .lib-mini-pill'),
      libTraitPills: document.querySelectorAll('#lib-trait-pills .lib-mini-pill'),
      libSortSelect: document.getElementById('lib-sort-select'),
      libResultCount: document.getElementById('lib-result-count'),
      libCardGrid: document.getElementById('lib-card-grid'),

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

    // Collapsible Workshop Drawer (200ms smooth transition + canvas sync)
    this.el.btnToggleDrawer.addEventListener('click', () => {
      audio.playUiClick();
      this.drawerCollapsed = !this.drawerCollapsed;
      this.loadoutStageEl.classList.toggle('drawer-collapsed', this.drawerCollapsed);
      this.el.btnToggleDrawer.textContent = this.drawerCollapsed ? '▶ 展開工坊' : '◀ 收合工坊';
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
        this.el.presetFeedback.textContent = `✕ ${res.reason}`;
        this.el.presetFeedback.className = 'code-feedback err';
        return;
      }
      audio.playUiClick();
      this.loadoutPresets = res.presets;
      this.el.presetNameInput.value = '';
      this.el.presetFeedback.textContent = `✓ 已儲存套組「${res.entry.name}」！`;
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

    // 💾 存進庫: 1-click saves active tuned skill directly into "我的自訂" localStorage library!
    this.el.btnSaveToLib?.addEventListener('click', () => {
      const cur = this.build.skills[this.activeSlot];
      const ev = evaluateSkill(cur);
      if (!ev.valid) {
        audio.playWarning();
        this.triggerBudgetWallHit(ev);
        this.showToast(`✕ 超過 100 點上限，無法存入技能庫！`);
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
      this.showToast(`💾 已將「${saved.name}」存入「我的自訂」技能庫！`);
    });

    this.el.modeOpts.forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playUiClick();
        this.mode = btn.dataset.mode;
        this.el.modeOpts.forEach((b) => b.classList.toggle('active', b.dataset.mode === this.mode));
        this.el.btnPlay.textContent = this.mode === 'online' ? '連線對戰 ▶' : '立即開戰 ▶';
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

    this.el.slotUltCard?.addEventListener('click', () => {
      audio.playUiClick();
      this.editingUltimate = true;
      this.lockFlashTimer = 0;
      this.lockFlashMsg = '';
      this.highestCostHintParam = null;
      this.renderSkillDock();
    });

    this.el.ultTypePills?.forEach((pill) => {
      pill.addEventListener('click', () => {
        audio.playUiClick();
        const type = pill.dataset.ult;
        const def = ULTIMATE_CATALOG[type];
        if (!def) return;
        this.build.ultimate = sanitizeUltimate({ type, ...def.defaults });
        this.dummyState.player.ultEnergy = 100;
        this.renderAll();
      });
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
        const slotIdx = Number(chip.dataset.swapSlot);
        this.activeSlot = slotIdx;
        this.renderSkillDock();
        this.openSkillLibrary(slotIdx);
      });
    });

    // Skill Library & Quick Filter Modal Events
    this.el.btnCloseLibModal?.addEventListener('click', () => this.el.libModal.classList.add('hidden'));
    this.el.libModal?.addEventListener('click', (e) => {
      if (e.target === this.el.libModal) this.el.libModal.classList.add('hidden');
    });
    this.el.libSlotTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        audio.playUiClick();
        this.libState.targetSlot = Number(tab.dataset.libSlot);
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
        this.triggerDuplicateBlock(conflict, `⚠ 不可攜帶重複技能！名稱與 ${SLOT_LABELS[conflict]} 重複`);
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
      this.el.btnDummyShoot.textContent = this.dummyShootBack ? '🎯 還擊：開' : '🎯 還擊：關';
    });

    this.el.btnDummyMove?.addEventListener('click', () => {
      audio.playUiClick();
      this.dummyMoveMode = !this.dummyMoveMode;
      this.el.btnDummyMove.classList.toggle('active', this.dummyMoveMode);
      this.el.btnDummyMove.textContent = this.dummyMoveMode ? '🏃 移動：開' : '🏃 移動：關';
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
      this.fireDummySkill(e.button === 2 ? 1 : 0);
    });

    this.dummyCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (this.isPaused) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.fireDummySkill(2);
      } else if (e.code === 'KeyQ') {
        e.preventDefault();
        this.fireDummyUltimate();
      }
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
      this.showToast(`🔗 已複製房號 ${code} 邀請連結！`);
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
        meta.innerHTML = `<strong>${p.isHost ? '👑 ' : ''}${p.name}</strong><span>Q ${p.ultIcon || '⚡'} ${p.ultName || '大招'}</span>`;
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
      this.el.roomFeedback.textContent = `✓ 伺服器已驗證 3 招配點＋大招！房號 ${msg.roomCode}（${maxP}人房）`;
      this.el.roomFeedback.className = 'code-feedback ok';
    };
    net.handlers.onRoomJoined = (msg) => {
      audio.playUiClick();
      const maxP = msg.maxPlayers || 2;
      const curP = msg.playerCount || 2;
      this.renderRoomRoster(msg.roster || [], maxP);
      this.el.roomFeedback.textContent = `✓ 已加入房間 ${msg.roomCode}（${curP}/${maxP}），等待房主或房滿開戰...`;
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
      this.el.roomFeedback.textContent = `✕ ${message}`;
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
    if (this.el.rankBadgeIcon) this.el.rankBadgeIcon.textContent = current.badge;
    if (this.el.rankBadgeName) this.el.rankBadgeName.textContent = current.name;
    if (this.el.rankBadgeStreak) {
      this.el.rankBadgeStreak.textContent = profile.streak >= 2 ? `🔥${profile.streak}連勝` : `${profile.wins}勝`;
    }
    if (this.el.titleRankPill) {
      this.el.titleRankPill.textContent = `${current.badge} ${current.name} · ${profile.wins}勝${profile.bestStreak >= 2 ? ` · 最高${profile.bestStreak}連勝` : ''}`;
    }
  }

  renderBattleOptsLabel() {
    if (!this.el.btnBattleOpts) return;
    const modeNames = { '1v1': '1v1', '3p': '3人', '4p': '4人', ffa: '6人', online: '好友房' };
    const mName = modeNames[this.mode] || '1v1';
    const mapShorts = { arena: '球場', maze: '夜市', factory: '煉場' };
    const mapShort = mapShorts[this.battleOptions.mapId] || '球場';
    const icon = this.mode === 'online' ? '🌐' : this.battleOptions.objective === 'koth' ? '🏁' : '⚔';
    const extra = this.battleOptions.bo3 && this.mode === '1v1' ? '·BO3' : '';
    this.el.btnBattleOpts.textContent = `${icon} ${mName} · ${mapShort}${extra} ▾`;
  }

  openRankModal() {
    const p = loadProfile();
    const { current, next } = getRankForWins(p.wins);
    this.el.rankHeroBox.innerHTML = `
      <div>
        <div style="font-size:12px;font-weight:900;">目前段位</div>
        <div style="font-family:var(--font-comic);font-size:24px;font-weight:900;">${current.badge} ${current.name}</div>
      </div>
      <div style="text-align:right;font-size:12px;font-weight:900;">
        ${next ? `距離「${next.name}」還差 ${Math.max(0, next.minWins - p.wins)} 勝` : '👑 已達最高段位！'}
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
      btn.textContent = unlocked ? item.label : `🔒 ${item.label} (${item.minWins}勝)`;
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
      btn.textContent = unlocked ? item.label : `🔒 ${item.label} (${item.minWins}勝)`;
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
    this.libState.targetSlot = clamp(targetSlot, 0, SKILL_SLOT_COUNT - 1);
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
        const cat = SKILL_CATEGORIES[sk.type];
        return `<div class="preset-skill-row"><span>${SLOT_LABELS[idx]} ${cat.icon} ${sk.name}</span><strong>${ev.totalCost}/100</strong></div>`;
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
          ${preset.cosplayAvatar ? '<button type="button" class="lib-btn cosplay btn-load-cosplay">🎨 含造型套用</button>' : ''}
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
        this.showToast(`📦 已載入套組「${preset.name}」！`);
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
          this.showToast(`🎨 已套用「${preset.name}」3 招技能＋大招＋專屬造型！`);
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
    const targetSlot = this.libState.targetSlot;

    // Update top 3 equipped slot tabs
    for (let i = 0; i < SKILL_SLOT_COUNT; i++) {
      const sk = this.build.skills[i];
      const ev = evaluateSkill(sk);
      this.el.libSlotNames[i].textContent = sk.name;
      this.el.libSlotPts[i].textContent = `${ev.totalCost}/100`;
      this.el.libSlotTabs[i].classList.toggle('active', i === targetSlot);
    }

    const q = normalizeSkillName(this.libState.query);
    let entries = this.getAllLibrarySkills().map((sk, idx) => {
      const ev = evaluateSkill(sk);
      const tags = describeSkillTags(sk);
      const cat = SKILL_CATEGORIES[sk.type];
      return { sk, ev, tags, cat, order: idx };
    });

    entries = entries.filter(({ sk, ev, tags, cat }) => {
      if (this.libState.category !== 'all' && sk.type !== this.libState.category) return false;
      if (this.libState.source !== 'all' && sk.source !== this.libState.source) return false;
      if (this.libState.traits.has('instant') && ev.hasWindup) return false;
      if (this.libState.traits.has('windup') && !(ev.hasWindup && sk.damage >= 38)) return false;
      if (this.libState.traits.has('shortCd') && sk.cooldown > 1.25) return false;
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

    this.el.libResultCount.textContent = `顯示 ${entries.length} 招技能（目標槽位：${SLOT_LABELS[targetSlot]}）`;
    this.el.libCardGrid.innerHTML = '';

    if (!entries.length) {
      this.el.libCardGrid.innerHTML = `<div class="lib-empty">找不到符合條件的技能，試著清除搜尋或切換篩選標籤！</div>`;
      return;
    }

    entries.forEach(({ sk, ev, tags, cat }) => {
      const equippedSlot = this.findEquippedSlot(sk);
      const isCurrent = equippedSlot === targetSlot;
      const isOther = equippedSlot !== -1 && equippedSlot !== targetSlot;

      const card = document.createElement('div');
      card.className = `lib-card${isCurrent ? ' is-current' : ''}${isOther ? ' is-other-slot' : ''}`;
      card.dataset.skillId = sk.skillId;

      const windupBadge = ev.hasWindup
        ? `<span class="lib-tag warn">⚠ 前搖 ${ev.windupSec.toFixed(2)}s</span>`
        : `<span class="lib-tag instant">⚡ 瞬發</span>`;
      const srcBadge = sk.source === 'custom'
        ? `<span class="lib-tag source-custom">我的自訂</span>`
        : sk.source === 'anime'
        ? `<span class="lib-tag source-anime">🔥 ${sk.animeTag || '動漫致敬'}</span>`
        : `<span class="lib-tag">經典內建</span>`;
      const eqBadge = isCurrent
        ? `<span class="lib-tag equipped-here">✓ 目前裝備</span>`
        : isOther
        ? `<span class="lib-tag equipped-other">已裝備於 ${SLOT_LABELS[equippedSlot]}</span>`
        : '';

      card.innerHTML = `
        <div class="lib-card-stripe" style="background:${sk.color}"></div>
        <div class="lib-card-head">
          <div class="lib-card-title">
            <span>${cat.icon}</span>
            <strong>${sk.name}</strong>
          </div>
          <span class="lib-pts-badge">${ev.totalCost}/100</span>
        </div>
        <div class="lib-card-badges">
          <span class="lib-tag">${cat.categoryTag}</span>
          ${srcBadge}
          ${windupBadge}
          ${eqBadge}
        </div>
        <div class="lib-card-stats">
          <span>DPS <strong>${ev.theoreticalDps}</strong></span>
          <span>CD <strong>${sk.cooldown.toFixed(2)}s</strong></span>
          <span>${tags[0] || cat.categoryTag}</span>
        </div>
        <div class="lib-card-actions"></div>
      `;

      const actionsEl = card.querySelector('.lib-card-actions');

      if (isCurrent) {
        const curBtn = document.createElement('button');
        curBtn.type = 'button';
        curBtn.className = 'lib-btn';
        curBtn.disabled = true;
        curBtn.textContent = `✓ 已在 ${SLOT_LABELS[targetSlot]}`;
        actionsEl.appendChild(curBtn);

        const tuneBtn = document.createElement('button');
        tuneBtn.type = 'button';
        tuneBtn.className = 'lib-btn tune';
        tuneBtn.textContent = '微調參數';
        tuneBtn.addEventListener('click', () => {
          audio.playUiClick();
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
        lockBtn.title = `此技能已裝備於 ${SLOT_LABELS[equippedSlot]}，禁止重複攜帶`;
        lockBtn.textContent = `已於 ${SLOT_LABELS[equippedSlot]}`;
        actionsEl.appendChild(lockBtn);

        const swapBtn = document.createElement('button');
        swapBtn.type = 'button';
        swapBtn.className = 'lib-btn swap';
        swapBtn.textContent = `⇄ 與 ${SLOT_LABELS[equippedSlot]} 互換`;
        swapBtn.addEventListener('click', () => {
          this.swapSkillSlots(targetSlot, equippedSlot);
        });
        actionsEl.appendChild(swapBtn);
      } else {
        const equipBtn = document.createElement('button');
        equipBtn.type = 'button';
        equipBtn.className = 'lib-btn primary';
        equipBtn.textContent = '裝備到此格';
        equipBtn.addEventListener('click', () => {
          this.equipSkillToSlot(targetSlot, sk);
        });
        actionsEl.appendChild(equipBtn);

        const tuneBtn = document.createElement('button');
        tuneBtn.type = 'button';
        tuneBtn.className = 'lib-btn tune';
        tuneBtn.textContent = '微調參數';
        tuneBtn.addEventListener('click', () => {
          this.equipSkillToSlot(targetSlot, sk, { closeLib: true });
        });
        actionsEl.appendChild(tuneBtn);
      }

      this.el.libCardGrid.appendChild(card);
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
    this.el.roomFeedback.textContent = prefillCode ? `🔗 已自動帶入邀請房號 ${prefillCode}，點擊「驗證配點並加入」即可開戰！` : '';
    this.el.roomFeedback.className = prefillCode ? 'code-feedback ok' : 'code-feedback';
    if (prefillCode) this.el.roomCodeInput.value = prefillCode;
    this.el.roomModal.classList.remove('hidden');
  }

  async handleCreateRoom() {
    const check = validateBuild(this.build);
    if (!check.valid) {
      this.el.roomFeedback.textContent = `✕ ${check.reason}`;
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
      this.el.roomFeedback.textContent = `✕ ${err.message}`;
      this.el.roomFeedback.className = 'code-feedback err';
    }
  }

  async handleJoinRoom() {
    const code = this.el.roomCodeInput.value.trim();
    if (!/^\d{4}$/.test(code)) {
      audio.playWarning();
      this.el.roomFeedback.textContent = '✕ 請輸入 4 位數數字房號。';
      this.el.roomFeedback.className = 'code-feedback err';
      return;
    }
    const check = validateBuild(this.build);
    if (!check.valid) {
      this.el.roomFeedback.textContent = `✕ ${check.reason}`;
      this.el.roomFeedback.className = 'code-feedback err';
      return;
    }
    this.el.roomFeedback.textContent = `正在加入房間 ${code} 並進行伺服器配點驗證...`;
    this.el.roomFeedback.className = 'code-feedback';
    try {
      await net.joinRoom(code, { ...check.build, avatar: this.playerAvatar });
    } catch (err) {
      this.el.roomFeedback.textContent = `✕ ${err.message}`;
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
      this.el.slotCats[i].textContent = cat.categoryTag;
      this.el.slotIcons[i].textContent = cat.icon;
      this.el.slotNames[i].textContent = ev.skill.name;
      this.el.slotCosts[i].textContent = `${ev.totalCost}/100`;
      this.el.slotCosts[i].classList.toggle('over', !ev.valid);
      this.el.slotCards[i].classList.toggle('active', !this.editingUltimate && i === this.activeSlot);
      this.el.stageAbNames[i].textContent = ev.skill.name;
    }

    if (!this.build.ultimate) this.build.ultimate = sanitizeUltimate(DEFAULT_ULTIMATE);
    const ultEv = evaluateUltimate(this.build.ultimate);
    if (this.el.slotUltCard) {
      this.el.slotUltCard.classList.toggle('active', Boolean(this.editingUltimate));
      this.el.slotUltCost.textContent = `${ultEv.totalCost}/100`;
      this.el.slotUltCost.classList.toggle('over', !ultEv.valid);
      this.el.slotUltIcon.textContent = ultEv.def.icon;
      this.el.slotUltName.textContent = ultEv.def.short;
    }
    if (this.el.stageAbNameUlt) {
      this.el.stageAbNameUlt.textContent = ultEv.def.name;
    }
  }

  renderSkillDock() {
    this.renderSlotsAndStageBar();

    const isUlt = Boolean(this.editingUltimate);
    this.el.skillModStrip?.classList.toggle('hidden', isUlt);
    this.el.skillSlidersWrap?.classList.toggle('hidden', isUlt);
    this.el.dockFooterTop?.classList.toggle('hidden', isUlt);
    this.el.ultEditorPanel?.classList.toggle('hidden', !isUlt);
    if (isUlt) {
      this.el.skillSpecialBar?.classList.add('hidden');
      this.renderUltimateDock();
      return;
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
      this.el.budgetWarning.textContent = `🔒 ${this.lockFlashMsg}`;
    } else if (skill.type === 'dash' && !skill.hasDamage) {
      this.el.budgetWarning.classList.add('tip');
      this.el.budgetWarning.textContent = '純位移無傷害：省下傷害預算，自由分配多段與距離！';
    } else if (skill.type === 'summon') {
      this.el.budgetWarning.classList.add('tip');
      this.el.budgetWarning.textContent = `場上上限 ${ev.physics.maxActiveMinions} 隻（${ev.physics.minionHp} HP · ${ev.physics.minionDamage} 傷）`;
    } else if (ev.breakdown.synergy >= 8) {
      this.el.budgetWarning.textContent = `⚡ 高爆發協同懲罰 +${ev.breakdown.synergy} pts`;
    } else if (ev.modifierDef && ev.modifierDef.id !== 'none') {
      this.el.budgetWarning.classList.add('tip');
      this.el.budgetWarning.textContent = `★ ${ev.modifierDef.label}：${ev.modifierDef.desc}`;
    } else {
      this.el.budgetWarning.textContent = '';
    }

    // Render 1-line Special Modifier pills for active category
    if (this.el.skillModPills) {
      const mods = SKILL_MODIFIERS[skill.type] || [];
      this.el.skillModPills.innerHTML = '';
      mods.forEach((m) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mod-pill' + ((skill.modifier || 'none') === m.id ? ' active' : '');
        btn.title = `${m.label} (+${m.cost} pts)：${m.desc}`;
        const shortLabel = m.short || m.label;
        btn.textContent = m.cost > 0 ? `${shortLabel}+${m.cost}` : shortLabel;
        btn.addEventListener('click', () => {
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
    this.el.skillSpecialBar.classList.toggle('hidden', !isDash && !isShield && !isSummon && !isMelee);

    if (isDash || isShield || isSummon || isMelee) {
      this.el.specialDamageGroup.classList.toggle('hidden', isSummon || isMelee);
      this.el.specialSegmentsGroup.classList.toggle('hidden', !isDash && !isMelee);
      this.el.specialSummonGroup.classList.toggle('hidden', !isSummon);

      if (isDash || isShield) {
        this.el.specialDamageLabel.textContent = isDash ? '模式' : '反擊';
        this.el.btnDmgOff.textContent = isDash ? '無傷害純閃' : '純防禦盾';
        this.el.btnDmgOn.textContent = isDash ? '附帶斬擊' : '附帶震波';
        this.el.btnDmgOff.classList.toggle('active', !skill.hasDamage);
        this.el.btnDmgOn.classList.toggle('active', skill.hasDamage);
      }
      if (isDash || isMelee) {
        this.el.dashSegmentBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.seg) === skill.dashSegments));
        this.el.costDashSegments.textContent = `+${ev.breakdown.count}`;
      }
      if (isSummon) {
        this.el.summonCountBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.sum) === skill.summonCount));
        this.el.costSummonCount.textContent = `+${ev.breakdown.count}`;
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
    this.el.labels.count.textContent = isAoe ? '投擲顆數' : '發射數量';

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
    this.el.vals.count.textContent = isAoe ? `${skill.count} 顆` : `${skill.count} 發`;

    this.el.costs.damage.textContent = `+${ev.breakdown.damage}`;
    this.el.costs.size.textContent = `+${ev.breakdown.size}`;
    this.el.costs.speedRange.textContent = `+${ev.breakdown.speedRange}`;
    this.el.costs.cooldown.textContent = `+${ev.breakdown.cooldown}`;
    this.el.costs.count.textContent = `+${ev.breakdown.count}`;

    this.el.skillNameInput.value = skill.name;
    this.el.skillColorSwatches.innerHTML = '';
    NEON_COLORS.forEach((col) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-dot' + (col.toLowerCase() === skill.color.toLowerCase() ? ' active' : '');
      btn.style.background = col;
      btn.addEventListener('click', () => {
        audio.playUiClick();
        skill.color = col;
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
      this.el.budgetWarning.textContent = `🔒 ${this.lockFlashMsg}`;
    } else {
      this.el.budgetWarning.classList.add('tip');
      this.el.budgetWarning.textContent = `按 Q 鍵施放！自然 +${ph.energyPerSec}%/秒 · 擊殺敵人 +${ph.energyOnKill}%`;
    }

    this.el.ultTypePills?.forEach((p) => p.classList.toggle('active', p.dataset.ult === u.type));
    if (this.el.ultDescText) this.el.ultDescText.textContent = `${ev.def.icon} ${ev.def.name}：${ev.def.desc}`;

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

    this.el.ultCosts.power.textContent = `+${ev.breakdown.power}`;
    this.el.ultCosts.scale.textContent = `+${ev.breakdown.scale}`;
    this.el.ultCosts.duration.textContent = `+${ev.breakdown.duration}`;
    this.el.ultCosts.chargeSpeed.textContent = `+${ev.breakdown.chargeSpeed}`;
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
      this.el.codeFeedback.textContent = '✓ 已複製 3 技能配點代碼！';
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
      this.el.codeFeedback.textContent = `✕ 匯入遭拒：${res.reason}`;
      this.el.codeFeedback.className = 'code-feedback err';
      return;
    }
    audio.playUiClick();
    this.build = res.build;
    this.syncDummyCharges();
    this.renderAll();
    this.el.codeFeedback.textContent = '✓ 驗證通過！已載入 3 招技能配置。';
    this.el.codeFeedback.className = 'code-feedback ok';
  }

  // ===== LIVE PRACTICE RANGE SIMULATION =====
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

    if (s.type === 'dash' || s.type === 'melee') {
      const maxSeg = ev.physics.dashSegments;
      if (p.charges[slot] <= 0 || p.charges[slot] > maxSeg) p.charges[slot] = maxSeg;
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
      audio.playAoeCharge();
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
        color: s.color,
      });
    } else {
      this.executeDummySkill(ev, baseAngle);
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

  executeDummySkill(ev, angle) {
    const st = this.dummyState;
    const p = st.player;
    const s = ev.skill;

    if (s.type === 'projectile') {
      if (s.modifier === 'beam') {
        audio.playBeamFire();
        p.squashX = 0.78;
        p.squashY = 1.24;
        const beamLen = Math.min(Math.max(this.stageW, this.stageH), ev.physics.projRange * 1.2);
        const beamW = Math.max(24, ev.physics.projRadius * 2.2);
        const sx = p.x + Math.cos(angle) * 26;
        const sy = p.y + Math.sin(angle) * 26;
        const ex = sx + Math.cos(angle) * beamLen;
        const ey = sy + Math.sin(angle) * beamLen;
        st.slashes.push({ kind: 'beam', fxStyle: s.fxStyle || '', sx, sy, ex, ey, width: beamW, color: s.color, life: 0.38, maxLife: 0.38 });
        if (s.fxStyle === 'kame_beam') {
          st.floatTexts.push({ x: p.x, y: p.y - 42, text: 'KAMEHAME!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
        }
        st.shake = Math.min(12, st.shake + 6);
        const vx = ex - sx;
        const vy = ey - sy;
        const lenSq = vx * vx + vy * vy || 1;
        const t = clamp(((st.dummy.x - sx) * vx + (st.dummy.y - sy) * vy) / lenSq, 0, 1);
        if (Math.hypot(st.dummy.x - (sx + vx * t), st.dummy.y - (sy + vy * t)) <= beamW * 0.52 + st.dummy.radius) {
          this.damageDummy(s.damage, ev.physics.knockback * 1.1, angle, s.color, 'projectile');
        }
        return;
      }
      audio.playProjectile(s.damage / 90);
      p.squashX = 0.84;
      p.squashY = 1.18;
      st.muzzleFlashes.push({
        x: p.x + Math.cos(angle) * 28,
        y: p.y + Math.sin(angle) * 28,
        angle,
        size: 16 + s.damage * 0.14,
        life: 0.055,
        maxLife: 0.055,
      });
      const spreadTotal = s.count > 1 ? Math.min(0.65, 0.13 * (s.count - 1)) : 0;
      if (s.fxStyle === 'ora_fists') {
        st.floatTexts.push({ x: p.x + Math.cos(angle) * 26, y: p.y - 34, text: 'ORA!!', bg: COMIC_PALETTE.purple, size: 14, isComicPop: true, tilt: -0.1, life: 0.45, maxLife: 0.45 });
      }
      for (let i = 0; i < s.count; i++) {
        const offset = s.count === 1 ? 0 : -spreadTotal / 2 + (spreadTotal * i) / (s.count - 1);
        const a = angle + offset;
        st.projectiles.push({
          x: p.x + Math.cos(a) * 26,
          y: p.y + Math.sin(a) * 26,
          vx: Math.cos(a) * ev.physics.projSpeed,
          vy: Math.sin(a) * ev.physics.projSpeed,
          angle: a,
          radius: ev.physics.projRadius,
          damage: s.damage,
          knockback: ev.physics.knockback,
          color: s.color,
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
      if (s.hasDamage) audio.playDashSlash();
      else audio.playDash();
      p.squashX = 1.38;
      p.squashY = 0.72;
      if (!s.hasDamage) p.dodgeInvuln = Math.max(p.dodgeInvuln || 0, 0.24);
      const sx = p.x;
      const sy = p.y;
      const ex = clamp(sx + Math.cos(angle) * ev.physics.dashDist, 40, this.stageW - 40);
      const ey = clamp(sy + Math.sin(angle) * ev.physics.dashDist, 40, this.stageH - 40);

      // Dash Modifier: dropBomb leaves a 0.75s timed blast charge (or Ninja Wooden Log Bomb!) at origin
      if (s.modifier === 'dropBomb') {
        if (s.fxStyle === 'log_bomb') {
          st.slashes.push({ kind: 'smoke_puff', x: sx, y: sy, life: 0.36, maxLife: 0.36 });
          st.floatTexts.push({ x: sx, y: sy - 30, text: 'POOF!', bg: '#FFFFFF', size: 13, isComicPop: true, tilt: -0.1, life: 0.55, maxLife: 0.55 });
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
          visualModel: 'grenade',
          customPolygon: null,
          modifier: 'none',
          fxStyle: s.fxStyle === 'log_bomb' ? 'log_bomb' : '',
          isClusterChild: true,
        });
      }

      for (let g = 0; g < 3; g++) {
        const t = g / 3;
        st.afterimages.push({ x: sx + (ex - sx) * t, y: sy + (ey - sy) * t, angle, pure: !s.hasDamage, life: 0.3, maxLife: 0.3 });
      }
      p.x = ex;
      p.y = ey;

      if (s.fxStyle === 'serious_punch') {
        st.slashes.push({ kind: 'serious_punch', sx, sy, ex, ey, color: s.color, life: 0.38, maxLife: 0.38 });
        st.shake = Math.min(14, st.shake + 8);
        st.floatTexts.push({ x: ex, y: ey - 42, text: '認真一拳!!', bg: '#FF3B30', size: 16, isComicPop: true, tilt: -0.1, life: 0.75, maxLife: 0.75 });
      } else if (s.fxStyle === 'thunder_iaido') {
        st.slashes.push({ kind: 'thunder_dash', sx, sy, ex, ey, color: s.color, life: 0.34, maxLife: 0.34 });
      } else if (s.fxStyle === 'instant_tp') {
        st.slashes.push({ kind: 'instant_tp', sx, sy, ex, ey, color: s.color, life: 0.3, maxLife: 0.3 });
        st.floatTexts.push({ x: ex, y: ey - 32, text: 'SHUN!!', bg: COMIC_PALETTE.yellow, size: 13, isComicPop: true, tilt: -0.08, life: 0.45, maxLife: 0.45 });
      } else {
        st.slashes.push({
          kind: 'dash',
          sx,
          sy,
          ex,
          ey,
          width: s.hasDamage ? ev.physics.dashWidth : 10,
          color: s.color,
          pure: !s.hasDamage,
          life: 0.28,
          maxLife: 0.28,
        });
      }

      if (s.hasDamage) {
        const vx = ex - sx;
        const vy = ey - sy;
        const lenSq = vx * vx + vy * vy || 1;
        const t = clamp(((st.dummy.x - sx) * vx + (st.dummy.y - sy) * vy) / lenSq, 0, 1);
        if (Math.hypot(st.dummy.x - (sx + vx * t), st.dummy.y - (sy + vy * t)) <= ev.physics.dashWidth + st.dummy.radius) {
          if (s.modifier === 'iaido') {
            this.damageDummy(Math.max(8, Math.round(s.damage * 0.55)), ev.physics.knockback * 0.4, angle, s.color, 'dash');
            st.iaidoMarks.push({
              damage: Math.max(12, Math.round(s.damage * 0.72)),
              color: s.color,
              angle,
              timer: 0.55,
              maxTimer: 0.55,
            });
          } else {
            this.damageDummy(s.damage, ev.physics.knockback, angle, s.color, 'dash');
          }
          if (s.modifier === 'hitReset') {
            p.cooldowns[this.activeSlot] *= 0.6;
            st.floatTexts.push({ x: p.x, y: p.y - 34, text: 'RESET!', bg: COMIC_PALETTE.cyan, size: 13, isComicPop: true, tilt: -0.08, life: 0.55, maxLife: 0.55 });
          }
        }
      }
    } else if (s.type === 'shield') {
      audio.playShieldUp();
      p.shieldHp = ev.physics.shieldAmount;
      p.shieldTimer = ev.physics.shieldDuration;
      p.shieldModifier = s.modifier || 'none';
      p.shieldFxStyle = s.fxStyle || '';
      const r = ev.physics.shieldPulseRadius;
      st.slashes.push({ kind: 'shield_wave', x: p.x, y: p.y, r, color: s.color, life: 0.34, maxLife: 0.34 });
      if (s.fxStyle === 'infinity_barrier') {
        st.floatTexts.push({ x: p.x, y: p.y - 40, text: '無下限!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
      } else if (s.fxStyle === 'thunder_aura') {
        st.floatTexts.push({ x: p.x, y: p.y - 40, text: '雷之呼吸!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.7, maxLife: 0.7 });
      } else if (s.fxStyle === 'hero_cape') {
        st.floatTexts.push({ x: p.x, y: p.y - 40, text: '絕對防禦!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.7, maxLife: 0.7 });
      }
      if (s.modifier === 'timeStop') {
        audio.playTimeStop();
        st.timeStops.push({ x: p.x, y: p.y, radius: Math.max(165, r * 1.65), life: 1.4, maxLife: 1.4 });
        st.floatTexts.push({ x: p.x, y: p.y - 42, text: 'THE WORLD!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
      }
      if (Math.hypot(st.dummy.x - p.x, st.dummy.y - p.y) <= r + st.dummy.radius) {
        const kbA = Math.atan2(st.dummy.y - p.y, st.dummy.x - p.x);
        if (s.hasDamage) this.damageDummy(s.damage, ev.physics.knockback, kbA, s.color, 'shield');
        else {
          st.dummy.vx += Math.cos(kbA) * ev.physics.knockback * 0.8;
          st.dummy.vy += Math.sin(kbA) * ev.physics.knockback * 0.8;
        }
      }
    } else if (s.type === 'summon') {
      audio.playSummon();
      const cnt = ev.physics.summonCount;
      const cap = ev.physics.maxActiveMinions;
      for (let i = 0; i < cnt; i++) {
        if (st.minions.length >= cap) st.minions.shift();
        const a = angle + (i - (cnt - 1) / 2) * 0.65;
        const mx = clamp(p.x + Math.cos(a) * 44, 24, this.stageW - 24);
        const my = clamp(p.y + Math.sin(a) * 44, 24, this.stageH - 24);
        if (s.fxStyle === 'shadow_clone') {
          st.slashes.push({ kind: 'smoke_puff', x: mx, y: my, life: 0.34, maxLife: 0.34 });
        }
        st.minions.push({
          x: mx,
          y: my,
          angle,
          radius: ev.physics.minionRadius,
          hp: ev.physics.minionHp,
          maxHp: ev.physics.minionHp,
          damage: ev.physics.minionDamage,
          speed: s.modifier === 'kamikaze' ? ev.physics.minionSpeed * 1.45 : ev.physics.minionSpeed,
          fireCd: 0.3 + i * 0.15,
          fireInterval: ev.physics.minionFireInterval,
          range: ev.physics.minionRange,
          life: ev.physics.minionDuration,
          color: s.color,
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
      st.slashes.push({ kind: 'shield_wave', x: p.x, y: p.y, r: 46, color: s.color, life: 0.26, maxLife: 0.26 });
    } else if (s.type === 'melee') {
      const isWhirl = s.modifier === 'whirlwind';
      const r = ev.physics.meleeRadius * (isWhirl ? 1.12 : 1);
      const arc = isWhirl ? Math.PI * 2 : ev.physics.meleeArc;
      audio.playMeleeSlash(clamp(s.damage / 90, 0.2, 1));
      p.squashX = 1.24;
      p.squashY = 0.84;
      p.meleeFlip = -(p.meleeFlip || 1);
      st.slashes.push({
        kind: 'melee_slash',
        x: p.x,
        y: p.y,
        angle,
        radius: r,
        arc,
        color: s.color,
        fxStyle: s.fxStyle || '',
        whirlwind: isWhirl,
        flipDir: p.meleeFlip,
        life: 0.26,
        maxLife: 0.26,
      });

      const d = st.dummy;
      const dx = d.x - p.x;
      const dy = d.y - p.y;
      const dist = Math.hypot(dx, dy);
      let diffA = Math.atan2(dy, dx) - angle;
      while (diffA > Math.PI) diffA -= Math.PI * 2;
      while (diffA < -Math.PI) diffA += Math.PI * 2;
      if (dist <= r + d.radius && (isWhirl || Math.abs(diffA) <= arc * 0.52)) {
        this.damageDummy(s.damage, ev.physics.knockback, Math.atan2(dy, dx), s.color, 'dash');
        if (s.fxStyle === 'zangetsu') st.floatTexts.push({ x: d.x, y: d.y - 44, text: '月牙天衝!!', bg: '#FF1E6E', size: 15, isComicPop: true, tilt: -0.08, life: 0.72, maxLife: 0.72 });
        else if (s.fxStyle === 'santoryu') st.floatTexts.push({ x: d.x, y: d.y - 44, text: '三刀流!!', bg: '#B8FF00', size: 15, isComicPop: true, tilt: -0.08, life: 0.72, maxLife: 0.72 });
        else if (s.fxStyle === 'chainsaw') st.floatTexts.push({ x: d.x, y: d.y - 44, text: 'VROOOM!!', bg: '#FF6B00', size: 15, isComicPop: true, tilt: -0.08, life: 0.72, maxLife: 0.72 });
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
      audio.playChainFire();
      p.squashX = 1.22;
      p.squashY = 0.84;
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
        modifier: s.modifier || 'none',
        fxStyle: s.fxStyle || '',
        life: ev.physics.tetherRange / ev.physics.tetherSpeed,
      });
    }
  }

  triggerComicImpact(amount, angle, isKill = false) {
    const st = this.dummyState;
    if (isKill || amount >= 42) {
      st.hitstopTimer = Math.max(st.hitstopTimer, isKill ? 0.045 : 0.032);
      st.shakeDirX = Math.cos(angle) * 7;
      st.shakeDirY = Math.sin(angle) * 7;
      if (st.impactCooldown <= 0) {
        st.impactFrameTimer = 0.034;
        st.impactCooldown = 0.45;
      }
    }
  }

  damageDummy(amount, knockback, angle, color, sourceType = null) {
    const st = this.dummyState;
    const d = st.dummy;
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

    d.hp -= totalAmount * (st.player.awakenTimer > 0 ? st.player.awakenDmgMul || 1.25 : 1);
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
    st.shake = Math.min(10, st.shake + 3 + amount * 0.06);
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
    this.spawnDummyShards(d.x, d.y, color, 8);
    audio.playHit(amount);
    this.updateDummyMetrics();
  }

  spawnDummyShards(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 195;
      this.dummyState.particles.push({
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
    st.impactFrameTimer = Math.max(0, st.impactFrameTimer - dt);
    st.impactCooldown = Math.max(0, st.impactCooldown - dt);
    if (st.cursorReject) {
      st.cursorReject.timer -= dt;
      st.cursorReject.x = this.dummyMouse.x;
      st.cursorReject.y = this.dummyMouse.y;
      if (st.cursorReject.slot != null) {
        st.cursorReject.remain = Math.max(0, st.player.cooldowns[st.cursorReject.slot] || 0);
      }
      if (st.cursorReject.timer <= 0) st.cursorReject = null;
    }

    if (st.hitstopTimer > 0) {
      st.hitstopTimer = Math.max(0, st.hitstopTimer - dt);
      return;
    }

    st.elapsed += dt;
    st.shake = Math.max(0, st.shake - dt * 30);
    st.shakeDirX *= Math.pow(0.02, dt);
    st.shakeDirY *= Math.pow(0.02, dt);

    const p = st.player;
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    if (p.shieldTimer > 0) {
      p.shieldTimer = Math.max(0, p.shieldTimer - dt);
      if (p.shieldTimer === 0) p.shieldHp = 0;
    }

    for (let slot = 0; slot < SKILL_SLOT_COUNT; slot++) {
      const sk = this.build.skills[slot];
      const maxSeg = sk.type === 'dash' ? sk.dashSegments : 1;
      p.segDelays[slot] = Math.max(0, p.segDelays[slot] - dt);

      if (p.cooldowns[slot] > 0) {
        p.cooldowns[slot] = Math.max(0, p.cooldowns[slot] - dt);
        if (p.cooldowns[slot] === 0) p.charges[slot] = maxSeg;
      } else if (p.comboTimers[slot] > 0) {
        p.comboTimers[slot] = Math.max(0, p.comboTimers[slot] - dt);
        if (p.comboTimers[slot] === 0 && p.charges[slot] < maxSeg) p.cooldowns[slot] = sk.cooldown;
      }
    }

    const inCombo = p.comboTimers.some((t) => t > 0);
    p.x += (st.playerHome.x - p.x) * Math.min(1, dt * (inCombo ? 0.55 : 2.8));
    p.y += (st.playerHome.y - p.y) * Math.min(1, dt * (inCombo ? 0.55 : 2.8));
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
      d.vx += (targetX - d.x) * (this.dummyMoveMode ? 7.5 : 14) * dt;
      d.vy += (targetY - d.y) * (this.dummyMoveMode ? 7.5 : 14) * dt;
      d.vx *= Math.pow(0.08, dt);
      d.vy *= Math.pow(0.08, dt);
      d.x = clamp(d.x + d.vx * dt, 50, this.stageW - 50);
      d.y = clamp(d.y + d.vy * dt, 50, this.stageH - 50);
    }

    for (let i = st.grenades.length - 1; i >= 0; i--) {
      const g = st.grenades[i];
      g.timer -= dt;
      if (g.timer <= 0) {
        audio.playAoeBlast(g.radius / 130);
        const seed = Math.random() * 6;
        st.slashes.push({ kind: 'starburst', x: g.tx, y: g.ty, r: g.radius, color: g.color, seed, life: 0.34, maxLife: 0.34 });
        st.scorchMarks.push({ x: g.tx, y: g.ty, r: g.radius * 0.85, seed, fxStyle: g.fxStyle || '', life: 2.6, maxLife: 2.6 });
        if (g.fxStyle === 'table_flip') {
          st.floatTexts.push({ x: g.tx, y: g.ty - 32, text: '掀桌衝擊!!', bg: COMIC_PALETTE.orange, size: 15, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
        }
        this.spawnDummyShards(g.tx, g.ty, g.color, 14);
        const distHit = Math.hypot(d.x - g.tx, d.y - g.ty);
        if (distHit <= g.radius + d.radius) {
          const dmg = computeGrenadeFalloff(distHit, g.radius + d.radius, g.damage);
          this.damageDummy(dmg, g.knockback, Math.atan2(d.y - g.ty, d.x - g.tx), g.color, 'aoe');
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
    });

    // Delayed Iaido triple-burst snaps
    for (let i = st.iaidoMarks.length - 1; i >= 0; i--) {
      const im = st.iaidoMarks[i];
      im.timer -= dt;
      if (im.timer <= 0) {
        audio.playIaidoSnap();
        this.spawnDummyShards(d.x, d.y, COMIC_PALETTE.yellow, 14);
        st.floatTexts.push({ x: d.x + 14, y: d.y - d.radius - 36, text: '一閃!!', bg: COMIC_PALETTE.yellow, size: 16, isComicPop: true, tilt: -0.12, life: 0.72, maxLife: 0.72 });
        this.damageDummy(im.damage, 115, im.angle, im.color, 'dash');
        st.iaidoMarks.splice(i, 1);
      }
    }

    if (d.markTimer > 0) d.markTimer = Math.max(0, d.markTimer - dt);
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
      if (tel.timer <= 0) {
        this.executeDummySkill(tel.ev, tel.angle);
        st.telegraphs.splice(i, 1);
      }
    }

    for (let i = st.minions.length - 1; i >= 0; i--) {
      const m = st.minions[i];
      m.life -= dt;
      if (m.life <= 0) {
        st.minions.splice(i, 1);
        continue;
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
          st.slashes.push({ kind: 'starburst', x: m.x, y: m.y, r: 62, color: m.color, seed: Math.random() * 6, life: 0.28, maxLife: 0.28 });
          this.damageDummy(Math.round(m.damage * 2.2), 140, m.angle, m.color, 'summon');
          st.minions.splice(i, 1);
          continue;
        }
      } else {
        if (dist > 140) {
          m.x = clamp(m.x + (dx / dist) * m.speed * dt, 24, this.stageW - 24);
          m.y = clamp(m.y + (dy / dist) * m.speed * dt, 24, this.stageH - 24);
        }
        m.fireCd -= dt;
        if (m.fireCd <= 0) {
          m.fireCd = m.fireInterval;
          audio.playMinionShot();
          if (m.modifier === 'healer') {
            p.shieldHp = Math.min(180, (p.shieldHp || 0) + 18);
            p.shieldTimer = Math.max(p.shieldTimer, 2.2);
          }
          st.projectiles.push({
            x: m.x + Math.cos(m.angle) * (m.radius + 4),
            y: m.y + Math.sin(m.angle) * (m.radius + 4),
            vx: Math.cos(m.angle) * 520,
            vy: Math.sin(m.angle) * 520,
            angle: m.angle,
            radius: 5.5,
            damage: m.damage,
            knockback: 38,
            color: m.color,
            visualModel: 'orb',
            customPolygon: null,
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
          audio.playChainLatch();
          const zx = clamp(th.x, 42, this.stageW - 42);
          const zy = clamp(th.y, 42, this.stageH - 42);
          st.slashes.push({ kind: 'dash', sx: p.x, sy: p.y, ex: zx, ey: zy, width: 10, color: th.color, pure: true, life: 0.26, maxLife: 0.26 });
          p.x = zx;
          p.y = zy;
          st.floatTexts.push({ x: p.x, y: p.y - 36, text: '💨 立體機動!!', bg: COMIC_PALETTE.cyan, size: 14, isComicPop: true, tilt: -0.08, life: 0.72, maxLife: 0.72 });
        }
        done = true;
      } else if (Math.hypot(th.x - d.x, th.y - d.y) <= th.radius + d.radius) {
        this.damageDummy(th.damage, 40, th.angle, th.color, 'projectile');
        if (th.modifier === 'swap') {
          audio.playClapSwap();
          const ox = p.x;
          const oy = p.y;
          p.x = clamp(d.x, 40, this.stageW - 40);
          p.y = clamp(d.y, 40, this.stageH - 40);
          d.x = clamp(ox, 40, this.stageW - 40);
          d.y = clamp(oy, 40, this.stageH - 40);
          st.slashes.push({ kind: 'swap_clap', sx: ox, sy: oy, ex: p.x, ey: p.y, color: th.color, life: 0.36, maxLife: 0.36 });
          st.floatTexts.push({ x: p.x, y: p.y - 42, text: '👏 不義遊戲!!', bg: '#9B4DFF', size: 16, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
        } else {
          audio.playChainLatch();
          const pullDx = p.x - d.x;
          const pullDy = p.y - d.y;
          const pullDist = Math.hypot(pullDx, pullDy) || 1;
          const moveDist = Math.max(0, pullDist - 62) * th.pullRatio;
          d.x = clamp(d.x + (pullDx / pullDist) * moveDist, 40, this.stageW - 40);
          d.y = clamp(d.y + (pullDy / pullDist) * moveDist, 40, this.stageH - 40);
          st.floatTexts.push({ x: d.x, y: d.y - 40, text: th.fxStyle === 'shadow_bind' ? '🌑 影子束縛!!' : '⛓ HOOKED!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
          if (th.modifier === 'soulBind') {
            st.soulBinds.push({ sx: p.x, sy: p.y, tx: d.x, ty: d.y, maxDist: 205, color: th.color, life: th.bindDuration, maxLife: th.bindDuration });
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
        st.floatTexts.push({ x: d.x, y: d.y - 42, text: '⛓ 斷鏈爆裂 +38!!', bg: '#FF1E6E', size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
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
        if (Math.hypot(pr.x - p.x, pr.y - p.y) <= pr.radius + 22) {
          if (p.shieldHp > 0 && p.shieldModifier === 'parry') {
            pr.fromDummy = false;
            pr.vx = -pr.vx * 1.35;
            pr.vy = -pr.vy * 1.35;
            pr.angle = Math.atan2(pr.vy, pr.vx);
            pr.color = COMIC_PALETTE.cyan;
            pr.life = 2.0;
            p.expr = 'victory';
            p.exprTimer = 0.8;
            audio.playParry();
            this.triggerComicImpact(50, pr.angle, false);
            st.floatTexts.push({ x: p.x, y: p.y - 38, text: 'PARRY!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.1, life: 0.7, maxLife: 0.7 });
            continue;
          } else if (p.dodgeInvuln > 0) {
            st.floatTexts.push({ x: p.x, y: p.y - 34, text: 'DODGE!', bg: COMIC_PALETTE.cyan, size: 13, isComicPop: true, tilt: -0.08, life: 0.55, maxLife: 0.55 });
            st.projectiles.splice(i, 1);
            continue;
          } else if (p.shieldHp > 0) {
            p.shieldHp = Math.max(0, p.shieldHp - pr.damage);
            p.expr = 'victory';
            p.exprTimer = 0.6;
            audio.playHit(14);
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
        if (pr.modifier === 'pierce') {
          if (!pr.pierceHit) {
            pr.pierceHit = true;
            this.damageDummy(pr.damage, pr.knockback, Math.atan2(pr.vy, pr.vx), pr.color, pr.sourceType || 'projectile');
          }
        } else {
          this.damageDummy(pr.damage, pr.knockback, Math.atan2(pr.vy, pr.vx), pr.color, pr.sourceType || 'projectile');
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
    if (st.shake > 0.1) {
      ctx.translate(
        (Math.random() - 0.5) * st.shake * 1.8 + st.shakeDirX,
        (Math.random() - 0.5) * st.shake * 1.8 + st.shakeDirY
      );
    }

    drawComicFloor(ctx, w, h, { gridStep: 52, floorTag: 'PRACTICE // RANGE' });
    for (const sc of st.scorchMarks) {
      if (sc.fxStyle === 'table_flip') drawComicTableCrater(ctx, sc);
      else drawComicScorch(ctx, sc);
    }
    for (const hz of st.hazardZones) {
      if (hz.fxStyle === 'shrine_domain') drawComicShrineZone(ctx, hz, st.elapsed);
      else drawComicHazardZone(ctx, hz);
    }
    for (const vz of st.vortexZones) drawComicVortexZone(ctx, vz, st.elapsed);
    renderUltimateGroundLayer(ctx, st);
    for (const tz of st.timeStops) drawComicTimeStopZone(ctx, tz);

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
      else drawComicLineTelegraph(ctx, tel.sx, tel.sy, tel.tx, tel.ty, tel.width, progress);
    }
    renderUltimateTelegraphLayer(ctx, st);

    for (const ai of st.afterimages) drawComicChromaticGhost(ctx, ai, drawStandardFighter);

    for (const sl of st.slashes) {
      const alpha = clamp(sl.life / sl.maxLife, 0, 1);
      if (sl.kind === 'starburst') drawComicStarburst(ctx, sl.x, sl.y, sl.r, sl.color, alpha, sl.seed);
      else if (sl.kind === 'shield_wave') drawComicShieldWave(ctx, sl.x, sl.y, sl.r, sl.color, alpha);
      else if (sl.kind === 'beam') drawComicBeam(ctx, sl);
      else if (sl.kind === 'serious_punch') drawComicSeriousPunch(ctx, sl);
      else if (sl.kind === 'thunder_dash') drawComicThunderDash(ctx, sl);
      else if (sl.kind === 'instant_tp') drawComicInstantTp(ctx, sl);
      else if (sl.kind === 'smoke_puff') drawComicSmokePuff(ctx, sl);
      else if (sl.kind === 'melee_slash') drawMeleeSlashFx(ctx, sl, st.elapsed);
      else if (sl.kind === 'swap_clap') drawSwapClapFx(ctx, sl);
      else drawComicDashTrail(ctx, sl);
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
      if (!drawAnimeMinion(ctx, m, st.elapsed, this.playerAvatar)) drawSummonMinion(ctx, m);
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
    }
    drawAvatarFighter(ctx, st.player.x, st.player.y, st.player.angle, this.playerAvatar, {
      accent: COMIC_PALETTE.playerBlue,
      isEnemy: false,
      shieldHp: st.player.shieldHp,
      shieldPattern: pats.halftoneCyan,
      outlineColor: getSelectedOutlineColor(),
      squashX: st.player.squashX,
      squashY: st.player.squashY,
      dashCharges,
      dashMaxCharges,
      expression: st.player.expr || 'idle',
      time: st.elapsed,
    });
    if (st.player.awakenTimer > 0) {
      drawUltAwakenAura(ctx, st.player.x, st.player.y, 22, st.elapsed);
    }
    if (st.player.shieldTimer > 0 && st.player.shieldFxStyle && st.player.shieldFxStyle !== 'hero_cape') {
      drawComicFighterAura(ctx, st.player.x, st.player.y, 22, st.player.shieldFxStyle, st.player.angle, st.elapsed);
    }

    renderUltimateTopLayer(ctx, st, w, h, () => st.player);
    for (const mf of st.muzzleFlashes) drawComicMuzzleFlash(ctx, mf);
    for (const pr of st.projectiles) {
      if (pr.isSwordWave) drawSwordWaveProjectile(ctx, pr);
      else if (!drawAnimeProjectile(ctx, pr, st.elapsed)) {
        drawSkillProjectile(ctx, pr.x, pr.y, pr.angle, pr.radius, pr.color, pr.visualModel, pr.customPolygon);
      }
    }
    for (const g of st.grenades) {
      if (!drawAnimeGrenade(ctx, g, st.elapsed)) drawThrownGrenade(ctx, g);
    }
    for (const pt of st.particles) drawComicShard(ctx, pt);
    for (const ft of st.floatTexts) drawComicFloatText(ctx, ft);
    if (st.cursorReject) drawCursorCdReject(ctx, st.cursorReject);

    ctx.restore();

    renderUltimateOverlay(ctx, w, h, st);
    if (st.impactFrameTimer > 0) drawComicImpactFrame(ctx, w, h);
  }
}
