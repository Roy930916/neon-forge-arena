// arena.js — Diegetic Comic HUD, Crosshair CD Reject, Freeze-Frame Result Card & Steal-Opponent-Build Flow

import {
  DEFAULT_ULTIMATE,
  SKILL_SLOT_COUNT,
  STANDARD_FIGHTER_STATS,
  clamp,
  cloneBuild,
  computeGrenadeFalloff,
  describeSkillTags,
  drawSkillProjectile,
  drawStandardFighter,
  drawSummonMinion,
  drawThrownGrenade,
  evaluateSkill,
  evaluateUltimate,
  isInsideMeleeShape,
} from './balance.js';
import {
  COMIC_PALETTE,
  drawAnimeGrenade,
  drawAnimeMinion,
  drawAnimeProjectile,
  drawAwakenPillarFx,
  drawComicAirdrop,
  damageObstacleVisual,
  drawBattlefieldDecals,
  drawComicBarrel,
  drawComicBeam,
  drawComicBoostPad,
  drawComicChromaticGhost,
  drawComicCrossSlash,
  drawComicCrosshair,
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
  drawComicObstacle,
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
  drawComicKothZone,
  drawComicVortexZone,
  drawCursorCdReject,
  drawDecoyCloneFx,
  drawEmbeddedNailsFx,
  drawFinishCamOverlay,
  drawFreezeComicBackdrop,
  drawOilSlickFx,
  drawPlayerComboHud,
  drawRiotWallFx,
  drawRollingWreckingBallFx,
  drawShadowRootFx,
  drawSkillGhostPreview,
  drawSuperArmorAuraFx,
  drawTableFlipWaveFx,
  drawTimeFreezeBrackets,
  drawUltimateGhostPreview,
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
  addNailStack,
  computePhaseTeleportTarget,
  computeSniperLongshotMul,
  createRiotWallEntity,
  hasSuperArmor,
  isInsideTableFlipCone,
  pointToSegmentDist,
} from './skillSpecials.js';
import {
  applyBulletChopReward,
  beginMeleeHold,
  computeSweetspotMultiplier,
  executeMeleeStrike,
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
import { KILL_QUIPS, RESULT_QUIPS_LOSE, RESULT_QUIPS_WIN } from './config.js';
import { iconHtml } from './icons.js';
import { getScreenShakeScale, matchesActionEvent } from './settings.js';
import { resolveChromaColor } from './chroma.js';
import { recordCombatTelemetry } from './telemetry.js';
import { drawThemedMapBackdrop, drawThemedObstacle } from './mapArt.js';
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
  drawUltAwakenAura,
  renderUltimateGroundLayer,
  renderUltimateOverlay,
  renderUltimateTelegraphLayer,
  renderUltimateTopLayer,
  stepActiveUltimates,
  triggerUltimateCast,
} from './ultimates.js';
import { TouchControlsController } from './touchControls.js';
import { computePerkModifiers, getPerkDef, rollThreePerks } from './perks.js';
import { buildBossFighterLoadout, markBossDefeated } from './bosses.js';
import { WORLD_H, WORLD_W, getMapConfig } from './maps.js';
import { getSelectedKoWord, getSelectedOutlineColor, loadProfile, recordMatchResult } from './profile.js';
import { drawAvatar, drawAvatarFighter, loadPlayerAvatar, sanitizeAvatar } from './avatar.js';
import { generateRandomBotBuild, updateBotAI } from './bot.js';
import { audio } from './audio.js';
import { net } from './net.js';

const ARC_CIRCUMFERENCE = 2 * Math.PI * 27;

export class ArenaEngine {
  constructor(onExitToWorkshop, onStealBuild, onOpenBo3Library, onProfileUpdated) {
    this.onExitToWorkshop = onExitToWorkshop;
    this.onStealBuild = onStealBuild;
    this.onOpenBo3Library = onOpenBo3Library;
    this.onProfileUpdated = onProfileUpdated;
    this.canvas = document.getElementById('arena-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.viewEl = document.getElementById('arena-view');
    this.resultOverlay = document.getElementById('result-overlay');
    this.bo3Overlay = document.getElementById('bo3-intermission');

    this.hud = {
      vsWrap: document.getElementById('hud-vs-wrap'),
      vsP1Name: document.getElementById('vs-p1-name'),
      vsP1Hp: document.getElementById('vs-p1-hp'),
      vsP1Rounds: document.getElementById('vs-p1-rounds'),
      vsP1Perks: document.getElementById('vs-p1-perks'),
      vsTimer: document.getElementById('hud-vs-timer'),
      vsP2Hp: document.getElementById('vs-p2-hp'),
      vsP2Name: document.getElementById('vs-p2-name'),
      vsP2Rounds: document.getElementById('vs-p2-rounds'),
      vsP2Perks: document.getElementById('vs-p2-perks'),
      hudAvatarP1: document.getElementById('hud-avatar-p1'),
      hudAvatarP2: document.getElementById('hud-avatar-p2'),
      hudAvatarFrameP1: document.getElementById('hud-avatar-frame-p1'),
      hudAvatarFrameP2: document.getElementById('hud-avatar-frame-p2'),
      resultVsAvatars: document.getElementById('result-vs-avatars'),
      resultAvatarP1: document.getElementById('result-avatar-p1'),
      resultAvatarP2: document.getElementById('result-avatar-p2'),
      resultAvatarNameP1: document.getElementById('result-avatar-name-p1'),
      resultAvatarNameP2: document.getElementById('result-avatar-name-p2'),
      bo3Banner: document.getElementById('bo3-round-banner'),
      bo3Score: document.getElementById('bo3-score-text'),
      bo3Timer: document.getElementById('bo3-timer-text'),
      bo3PerkSection: document.getElementById('bo3-perk-section'),
      bo3PerkTitle: document.getElementById('bo3-perk-title'),
      bo3PerkGrid: document.getElementById('bo3-perk-grid'),
      bo3CompareGrid: document.getElementById('bo3-compare-grid'),
      btnBo3OpenLib: document.getElementById('btn-bo3-open-lib'),
      btnBo3Ready: document.getElementById('btn-bo3-ready'),
      ffaWrap: document.getElementById('hud-ffa-wrap'),
      modeLabel: document.getElementById('hud-mode-label'),
      aliveLabel: document.getElementById('hud-alive-label'),
      timerLabel: document.getElementById('hud-timer-label'),
      zoneLabel: document.getElementById('hud-zone-label'),
      killsLabel: document.getElementById('hud-kills-label'),
      playerName: document.getElementById('hud-player-name'),
      hpText: document.getElementById('hud-hp-text'),
      hpFill: document.getElementById('hud-hp-fill'),
      shieldFill: document.getElementById('hud-shield-fill'),
      cdArcs: [0, 1, 2].map((i) => document.getElementById(`hud-cd-arc-${i}`)),
      cdTexts: [0, 1, 2].map((i) => document.getElementById(`hud-cd-text-${i}`)),
      skillNames: [0, 1, 2].map((i) => document.getElementById(`hud-skill-name-${i}`)),
      dashPips: [0, 1, 2].map((i) => document.getElementById(`hud-pips-${i}`)),
      ultCard: document.getElementById('hud-ult-card'),
      ultArc: document.getElementById('hud-ult-arc'),
      ultText: document.getElementById('hud-ult-text'),
      ultName: document.getElementById('hud-ult-name'),
      resultTag: document.getElementById('result-tag'),
      resultSubtitle: document.getElementById('result-subtitle'),
      resultStats: document.getElementById('result-stats'),
      resultCompareGrid: document.getElementById('result-compare-grid'),
      btnRematch: document.getElementById('btn-rematch'),
      btnStealBuild: document.getElementById('btn-steal-build'),
    };

    this.keys = new Set();
    this.mouseScreen = { x: 640, y: 360 };
    this.mouseButtons = { left: false, right: false };
    this.running = false;
    this.isOnline = false;
    this.onlineYouId = null;
    this.onlineRoomCode = null;
    this.onlineSkillMeta = [];
    this.lastPlayerBuild = null;
    this.lastRivalBuild = null;
    this.lastKillerFighter = null;
    this.bo3 = null;
    this.bo3CountdownInterval = null;
    this.bo3Remaining = 12;
    this.inputSendAccum = 0;
    this.rafId = null;
    this.lastTime = 0;
    this.state = null;
    this.lastMatchConfig = null;
    this.touchMove = { x: 0, y: 0 };
    this.touchAimPreview = null;

    this.touchControls = new TouchControlsController({
      onMove: (mx, my) => {
        this.touchMove.x = mx;
        this.touchMove.y = my;
      },
      onAimAngle: (ang, ratio) => {
        const p = this.state?.player;
        if (!p) return;
        const distPx = 90 + ratio * 290;
        const wx = p.x + Math.cos(ang) * distPx;
        const wy = p.y + Math.sin(ang) * distPx;
        this.mouseScreen.x = wx - this.state.camera.x + this.canvas.width / 2;
        this.mouseScreen.y = wy - this.state.camera.y + this.canvas.height / 2;
      },
      onAimPreview: (info) => {
        this.touchAimPreview = info;
      },
      onAimEnd: () => {
        this.touchAimPreview = null;
      },
      onAutoAim: () => {
        const st = this.state;
        const p = st?.player;
        if (!p) return;
        let nearest = null;
        let bestD = Infinity;
        for (const f of st.fighters || []) {
          if (!f.alive || f.id === p.id) continue;
          const d = Math.hypot(f.x - p.x, f.y - p.y);
          if (d < bestD) { bestD = d; nearest = f; }
        }
        if (nearest) {
          this.mouseScreen.x = nearest.x - st.camera.x + this.canvas.width / 2;
          this.mouseScreen.y = nearest.y - st.camera.y + this.canvas.height / 2;
        }
      },
      onCastSlot: (slot) => this.castPlayerSlot(slot),
      onCastUlt: () => this.castPlayerUltimate(),
    });

    this.bindInputs();
    this.bindOnlineCallbacks();
  }

  resizeCanvas() {
    const w = Math.max(640, window.innerWidth);
    const h = Math.max(360, window.innerHeight);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  bindInputs() {
    window.addEventListener('resize', () => {
      if (this.running) this.resizeCanvas();
    });

    window.addEventListener('keydown', (e) => {
      if (!this.running) return;
      this.keys.add(e.code);
      if (e.code === 'Escape') this.exitToWorkshop();
      else if (matchesActionEvent(e, 'skill0', false)) {
        e.preventDefault();
        if (!e.repeat) this.pressPlayerSlot(0);
      } else if (matchesActionEvent(e, 'skill1', false)) {
        e.preventDefault();
        if (!e.repeat) this.pressPlayerSlot(1);
      } else if (matchesActionEvent(e, 'skill2', false)) {
        e.preventDefault();
        if (!e.repeat) this.pressPlayerSlot(2);
      } else if (matchesActionEvent(e, 'ult', false)) {
        e.preventDefault();
        this.castPlayerUltimate();
      }
    });

    this.hud.ultCard?.addEventListener('click', () => {
      if (this.running) this.castPlayerUltimate();
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (matchesActionEvent(e, 'skill0', false)) this.releasePlayerSlot(0);
      if (matchesActionEvent(e, 'skill1', false)) this.releasePlayerSlot(1);
      if (matchesActionEvent(e, 'skill2', false)) this.releasePlayerSlot(2);
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseScreen.x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
      this.mouseScreen.y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.running) return;
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      this.mouseScreen.x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
      this.mouseScreen.y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
      if (e.button === 0) this.mouseButtons.left = true;
      if (e.button === 2) this.mouseButtons.right = true;
      if (matchesActionEvent(e, 'skill0', true)) this.pressPlayerSlot(0);
      else if (matchesActionEvent(e, 'skill1', true)) this.pressPlayerSlot(1);
      else if (matchesActionEvent(e, 'skill2', true)) this.pressPlayerSlot(2);
      else if (matchesActionEvent(e, 'ult', true)) this.castPlayerUltimate();
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseButtons.left = false;
      if (e.button === 2) this.mouseButtons.right = false;
      if (matchesActionEvent(e, 'skill0', true)) this.releasePlayerSlot(0);
      if (matchesActionEvent(e, 'skill1', true)) this.releasePlayerSlot(1);
      if (matchesActionEvent(e, 'skill2', true)) this.releasePlayerSlot(2);
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    document.getElementById('btn-exit-arena').addEventListener('click', () => {
      audio.playUiClick();
      this.exitToWorkshop();
    });

    this.hud.btnRematch.addEventListener('click', () => {
      audio.playUiClick();
      if (this.isOnline) {
        this.hud.btnRematch.disabled = true;
        this.hud.btnRematch.textContent = '等待對手確認...';
        net.requestRematch();
      } else if (this.lastMatchConfig) {
        this.startMatch(this.lastMatchConfig.playerBuild, this.lastMatchConfig.mode, this.lastMatchConfig.options);
      }
    });

    this.hud.btnBo3OpenLib?.addEventListener('click', () => {
      audio.playUiClick();
      this.onOpenBo3Library?.((updatedBuild) => {
        this.lastPlayerBuild = cloneBuild(updatedBuild);
        if (this.lastMatchConfig) this.lastMatchConfig.playerBuild = cloneBuild(updatedBuild);
        this.renderBuildCompareCards(this.lastPlayerBuild, this.bo3?.rivalBuild, '對手上一局配點', this.hud.bo3CompareGrid);
      });
    });

    this.hud.btnBo3Ready?.addEventListener('click', () => {
      audio.playUiClick();
      this.launchNextBo3Round();
    });

    document.getElementById('btn-back-workshop').addEventListener('click', () => {
      audio.playUiClick();
      this.exitToWorkshop();
    });

    // Steal opponent's validated build straight into Workshop!
    this.hud.btnStealBuild.addEventListener('click', () => {
      if (!this.lastRivalBuild) return;
      audio.playUiClick();
      const stolen = cloneBuild(this.lastRivalBuild);
      if (this.isOnline) net.leaveRoom();
      this.stop();
      if (this.onStealBuild) this.onStealBuild(stolen);
      else this.onExitToWorkshop();
    });
  }

  triggerComicImpact(amount, angle = 0, isKill = false) {
    // Zero global time-freeze / hitstop / full-screen flash: keep locked 60 FPS fluid combat!
    const st = this.state;
    if (!st) return;
    if (isKill || amount >= 42) {
      st.shakeDirX = Math.cos(angle) * (isKill ? 3.2 : 1.8);
      st.shakeDirY = Math.sin(angle) * (isKill ? 3.2 : 1.8);
    }
  }

  addPlayerCombo() {
    const st = this.state;
    if (!st || !st.playerCombo) return 1;
    st.playerCombo.count += 1;
    st.playerCombo.maxCount = Math.max(st.playerCombo.maxCount, st.playerCombo.count);
    st.playerCombo.timer = st.playerCombo.maxTimer || 3.0;
    st.playerCombo.pop = 1.0;
    return st.playerCombo.count;
  }

  renderBuildCompareCards(myBuild, rivalBuild, rivalLabel, targetGridEl = null) {
    const renderCol = (title, build, isRival) => {
      if (!build || !Array.isArray(build.skills)) {
        return `<div class="compare-col${isRival ? ' rival' : ''}"><div class="compare-head"><span>${title}</span></div><p class="modal-sub">無資料</p></div>`;
      }
      const items = build.skills
        .map((sk, idx) => {
          const ev = evaluateSkill(sk);
          const tags = describeSkillTags(sk)
            .map((t) => `<span class="comic-mini-tag">${t}</span>`)
            .join('');
          const keys = ['LMB', 'RMB', 'SPC'];
          return `
            <div class="compare-skill-item">
              <div class="compare-skill-top">
                <span>[${keys[idx]}] ${ev.skill.name}</span>
                <span>${ev.totalCost}/100</span>
              </div>
              <div class="compare-tags">${tags}</div>
            </div>
          `;
        })
        .join('');
      const ultEv = evaluateUltimate(build.ultimate || DEFAULT_ULTIMATE);
      const ultRow = `
        <div class="compare-skill-item ult-compare-item">
          <div class="compare-skill-top">
            <span>[Q] ${iconHtml(ultEv.def.icon, 13)} ${ultEv.def.name}</span>
            <span>${ultEv.totalCost}/100</span>
          </div>
          <div class="compare-tags">
            <span class="comic-mini-tag ult">自然+${ultEv.physics.energyPerSec}%/s</span>
            <span class="comic-mini-tag ult">殺+${ultEv.physics.energyOnKill}%</span>
          </div>
        </div>
      `;
      return `
        <div class="compare-col${isRival ? ' rival' : ''}">
          <div class="compare-head"><span>${title}</span><span>${build.name || ''}</span></div>
          ${items}
          ${ultRow}
        </div>
      `;
    };

    const gridEl = targetGridEl || this.hud.resultCompareGrid;
    gridEl.innerHTML =
      renderCol('我的配點', myBuild, false) + renderCol(rivalLabel, rivalBuild, true);
    if (!targetGridEl) this.hud.btnStealBuild.disabled = !rivalBuild;
  }

  bindOnlineCallbacks() {
    net.handlers.onState = (snap) => {
      if (!this.running || !this.isOnline || !this.state) return;
      const st = this.state;
      st.elapsed = snap.elapsed;
      st.introTimer = snap.introTimer || 0;
      st.zone = snap.zone;
      st.fighters = snap.fighters.map((f) => ({
        ...f,
        radius: STANDARD_FIGHTER_STATS.hitboxRadius,
        isPlayer: f.id === this.onlineYouId,
        accent: f.id === this.onlineYouId ? COMIC_PALETTE.playerBlue : COMIC_PALETTE.enemyPink,
        avatar: this.onlineAvatarMap?.get(f.id) || sanitizeAvatar(null),
        expr: (f.stunTimer || 0) > 0 || f.flash > 0 ? 'hit' : f.chainsawSpinning || f.meleeChargeReady ? 'attack' : 'idle',
        walkPhase: st.elapsed,
        chargeVibe: f.chainsawSpinning ? 0.85 : (f.meleeChargeRatio || 0) > 0 ? 0.55 : 0,
        meleeCharge: (f.meleeChargeRatio || 0) > 0
          ? { time: f.meleeChargeRatio * 0.65, baseRadius: 118, arc: 1.5, meleeShape: 'cone' }
          : null,
        squashX: f.flash > 0 ? 1.2 : 1,
        squashY: f.flash > 0 ? 1.2 : 1,
      }));
      st.player = st.fighters.find((f) => f.id === this.onlineYouId) || st.fighters[0];
      st.projectiles = snap.projectiles || [];
      st.tethers = snap.tethers || [];
      st.soulBinds = snap.soulBinds || [];
      st.grenades = snap.grenades || [];
      st.telegraphs = snap.telegraphs || [];
      st.barrels = snap.barrels || [];
      st.pads = snap.pads || [];
      st.airdrop = snap.airdrop || null;
      st.hazardZones = snap.hazardZones || [];
      st.vortexZones = snap.vortexZones || [];
      st.timeStops = snap.timeStops || [];
      st.iaidoMarks = snap.iaidoMarks || [];
      st.ultBeams = snap.ultBeams || [];
      st.ultDomains = snap.ultDomains || [];
      st.ultMeteors = snap.ultMeteors || [];
      st.ultTelegraphs = snap.ultTelegraphs || [];
      st.waterPuddles = snap.waterPuddles || [];
      st.riotWalls = snap.riotWalls || [];
      st.decoys = (snap.decoys || []).map((d) => ({ ...d, avatar: this.onlineAvatarMap?.get(d.ownerId) || sanitizeAvatar(null) }));
      st.oilSlicks = snap.oilSlicks || [];
      st.rollingBalls = snap.rollingBalls || [];
      st.koth = snap.koth || null;
      st.minions = (snap.minions || []).map((m) => ({
        ...m,
        isEnemy: m.ownerId !== this.onlineYouId,
      }));

      for (const ev of snap.events || []) {
        if (ev.kind === 'proj_fire') audio.playProjectile(ev.heavy || 0.4);
        else if (ev.kind === 'ora_punch') audio.playOraPunch(ev.step || 0);
        else if (ev.kind === 'beam') {
          audio.playBeamFire();
          st.shake = Math.min(5, st.shake + (ev.ownerId === this.onlineYouId ? 2.5 : 1.4));
          st.effects.push({ kind: 'beam', fxStyle: ev.fxStyle || '', sx: ev.sx, sy: ev.sy, ex: ev.ex, ey: ev.ey, width: ev.width, color: ev.color, life: 0.38, maxLife: 0.38 });
          if (ev.fxStyle === 'kame_beam') {
            st.floatTexts.push({ x: ev.sx, y: ev.sy - 40, text: 'KAMEHAME!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
          }
        } else if (ev.kind === 'smoke_puff') {
          st.effects.push({ kind: 'smoke_puff', x: ev.x, y: ev.y, life: 0.34, maxLife: 0.34 });
        } else if (ev.kind === 'ult_cutin') {
          audio.playUltCutIn();
          const av = this.onlineAvatarMap?.get(ev.casterId) || sanitizeAvatar(null);
          st.ultCutIn = { ultType: ev.ultType || 'kame_beam', title: ev.title, color: ev.color, casterName: ev.casterName, avatar: av, timer: 0.88, maxTimer: 0.88 };
          st.shake = Math.min(6, st.shake + (ev.casterId === this.onlineYouId ? 3.5 : 2.0));
        } else if (ev.kind === 'ult_meteor_boom') {
          audio.playUltMeteor();
          st.shake = Math.min(6.5, st.shake + (ev.ownerId === this.onlineYouId ? 4 : 2.4));
          st.effects.push({ kind: 'starburst', x: ev.x, y: ev.y, r: ev.r, color: '#FF6B00', seed: 2.3, life: 0.45, maxLife: 0.45 });
          st.scorchMarks.push({ x: ev.x, y: ev.y, r: ev.r * 0.92, seed: 2.3, fxStyle: 'table_flip', life: ev.craterDuration || 3.5, maxLife: ev.craterDuration || 3.5 });
          this.spawnShards(ev.x, ev.y, '#FF6B00', 22, 270);
        } else if (ev.kind === 'ult_awaken') {
          audio.playUltAwaken();
          st.effects.push({ kind: 'shield_wave', x: ev.x, y: ev.y, r: ev.r || 150, color: COMIC_PALETTE.yellow, life: 0.4, maxLife: 0.4 });
          st.floatTexts.push({ x: ev.x, y: ev.y - 44, text: '超級覺醒!!', bg: COMIC_PALETTE.yellow, size: 18, isComicPop: true, tilt: -0.08, life: 0.9, maxLife: 0.9 });
        } else if (ev.kind === 'ult_timestop_end') {
          audio.playBarrelBoom();
          st.floatTexts.push({ x: ev.x, y: ev.y - 42, text: '時間開始流動!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
        } else if (ev.kind === 'vortex') audio.playVortex();
        else if (ev.kind === 'timestop') {
          audio.playTimeStop();
          st.floatTexts.push({ x: ev.x, y: ev.y - 42, text: 'THE WORLD!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
        } else if (ev.kind === 'iaido_snap') {
          audio.playIaidoSnap();
          this.spawnShards(ev.x, ev.y, COMIC_PALETTE.yellow, 14, 220);
          st.floatTexts.push({ x: ev.x + 12, y: ev.y - 36, text: '一閃!!', bg: COMIC_PALETTE.yellow, size: 16, isComicPop: true, tilt: -0.12, life: 0.72, maxLife: 0.72 });
        } else if (ev.kind === 'ricochet') audio.playRicochet();
        else if (ev.kind === 'minion_shot') audio.playMinionShot();
        else if (ev.kind === 'grenade_throw') audio.playGrenadeThrow();
        else if (ev.kind === 'dash') {
          const seg = ev.dashSegment || 1;
          if (ev.fxStyle === 'instant_tp') audio.playInstantTp(seg);
          else if (ev.fxStyle === 'street_drift') audio.playStreetDrift(seg);
          else if (ev.fxStyle === 'log_bomb') audio.playLogSubstitute();
          else if (ev.fxStyle === 'thunder_iaido') audio.playThunderDash();
          else if (ev.fxStyle === 'serious_punch') audio.playSeriousPunch();
          else if (ev.pure) audio.playDash();
          else audio.playDashSlash();
          for (let g = 0; g < 3; g++) {
            const t = g / 3;
            st.afterimages.push({ x: ev.sx + (ev.ex - ev.sx) * t, y: ev.sy + (ev.ey - ev.sy) * t, angle: ev.angle, pure: ev.pure, color: ev.color, chroma: ev.chroma || '', life: 0.28, maxLife: 0.28 });
          }
          if (ev.fxStyle === 'serious_punch') {
            st.effects.push({ kind: 'serious_punch', sx: ev.sx, sy: ev.sy, ex: ev.ex, ey: ev.ey, angle: ev.angle, length: ev.length, coneHalfAngle: ev.coneHalfAngle, color: ev.color, chroma: ev.chroma || '', life: ev.coneHalfAngle ? 0.56 : 0.38, maxLife: ev.coneHalfAngle ? 0.56 : 0.38 });
            st.shake = Math.min(6.5, st.shake + (ev.ownerId === this.onlineYouId ? 4 : 2.2));
            st.floatTexts.push({ x: ev.ex, y: ev.ey - 42, text: ev.coneHalfAngle ? '必殺・認真一拳!!' : '認真一拳!!', bg: '#FF3B30', size: ev.coneHalfAngle ? 20 : 16, isComicPop: true, tilt: -0.1, life: 0.85, maxLife: 0.85 });
          } else if (ev.fxStyle === 'thunder_iaido') {
            st.effects.push({ kind: 'thunder_dash', sx: ev.sx, sy: ev.sy, ex: ev.ex, ey: ev.ey, color: ev.color, chroma: ev.chroma || '', life: 0.34, maxLife: 0.34 });
          } else if (ev.fxStyle === 'instant_tp') {
            st.effects.push({ kind: 'instant_tp', sx: ev.sx, sy: ev.sy, ex: ev.ex, ey: ev.ey, color: ev.color, chroma: ev.chroma || '', life: 0.3, maxLife: 0.3 });
          } else {
            st.effects.push({ kind: 'dash', sx: ev.sx, sy: ev.sy, ex: ev.ex, ey: ev.ey, width: ev.width, color: ev.color, chroma: ev.chroma || '', fxStyle: ev.fxStyle || '', pure: ev.pure, dashSegment: seg, life: 0.28, maxLife: 0.28 });
            if (ev.fxStyle === 'street_drift' && seg >= 4) {
              st.floatTexts.push({ x: ev.ex, y: ev.ey - 34, text: 'DRIFT ×4!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
            }
          }
        } else if (ev.kind === 'parry') {
          audio.playParry();
          this.triggerComicImpact(50, 0, false);
          st.floatTexts.push({ x: ev.x, y: ev.y - 36, text: 'PARRY!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.1, life: 0.65, maxLife: 0.65 });
        } else if (ev.kind === 'combo') {
          audio.playCombo();
          st.floatTexts.push({ x: ev.x - 10, y: ev.y - 42, text: 'COMBO!! +16', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.1, life: 0.78, maxLife: 0.78 });
        } else if (ev.kind === 'boost') {
          audio.playBoostPad();
          st.floatTexts.push({ x: ev.x, y: ev.y - 32, text: 'BOOST!', bg: COMIC_PALETTE.lime, size: 13, isComicPop: true, tilt: -0.08, life: 0.55, maxLife: 0.55 });
        } else if (ev.kind === 'airdrop') {
          audio.playAirdrop();
          st.floatTexts.push({ x: ev.x, y: ev.y - 38, text: 'AIRDROP! +55HP', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
        } else if (ev.kind === 'barrel_boom') {
          audio.playBarrelBoom();
          st.shake = Math.min(5.5, st.shake + (ev.ownerId === this.onlineYouId ? 3 : 1.8));
          const seed = Math.random() * 6;
          st.effects.push({ kind: 'starburst', x: ev.x, y: ev.y, r: ev.r || 105, color: '#FF3B30', seed, life: 0.42, maxLife: 0.42 });
          st.scorchMarks.push({ x: ev.x, y: ev.y, r: 90, seed, life: 3.0, maxLife: 3.0 });
          spawnBlastCrater(st.decals, ev.x, ev.y, ev.r || 105, '#FF3B30');
          this.spawnShards(ev.x, ev.y, '#FF3B30', 16, 250);
          st.floatTexts.push({ x: ev.x, y: ev.y - 26, text: 'BOOM!', bg: COMIC_PALETTE.yellow, size: 16, isComicPop: true, tilt: -0.08, life: 0.72, maxLife: 0.72 });
        } else if (ev.kind === 'ring') {
          const seed = Math.random() * 6;
          if (ev.sound === 'grenade_boom') {
            audio.playAoeBlast(ev.r / 130);
            st.shake = Math.min(5.5, st.shake + (ev.ownerId === this.onlineYouId ? 2.2 : 1.3));
            st.effects.push({ kind: 'starburst', x: ev.x, y: ev.y, r: ev.r, color: ev.color, seed, life: 0.34, maxLife: 0.34 });
            st.scorchMarks.push({ x: ev.x, y: ev.y, r: ev.r * 0.85, seed, fxStyle: ev.fxStyle || '', life: 2.6, maxLife: 2.6 });
            spawnBlastCrater(st.decals, ev.x, ev.y, ev.r, ev.color);
          } else {
            if (ev.sound === 'shield') audio.playShieldUp();
            else if (ev.sound === 'summon') audio.playSummon();
            st.effects.push({ kind: 'shield_wave', x: ev.x, y: ev.y, r: ev.r, color: ev.color, life: 0.34, maxLife: 0.34 });
          }
          this.spawnShards(ev.x, ev.y, ev.color, 12, 200);
        } else if (ev.kind === 'hit') {
          audio.playHit(ev.amount || 20);
          if ((ev.amount || 0) >= 42) {
            st.shake = Math.min(5, st.shake + (ev.attackerId === this.onlineYouId ? 1.8 : 1.2));
            this.triggerComicImpact(ev.amount || 0, 0, false);
          }
          st.floatTexts.push({
            x: ev.x + (Math.random() - 0.5) * 20,
            y: ev.y - 26,
            text: ev.absorbed ? '護盾!' : ev.isCrit ? `CRIT -${Math.round(ev.amount)}!` : `-${Math.round(ev.amount)}`,
            color: ev.absorbed ? COMIC_PALETTE.cyan : ev.isCrit || ev.amount >= 45 ? COMIC_PALETTE.yellow : COMIC_PALETTE.white,
            size: ev.isCrit || ev.amount >= 45 ? 24 : 18,
            tilt: (Math.random() - 0.5) * 0.16,
            life: 0.8,
            maxLife: 0.8,
          });
          this.spawnShards(ev.x, ev.y, ev.color, 7, 160);
        } else if (ev.kind === 'dodge') {
          st.floatTexts.push({ x: ev.x, y: ev.y - 30, text: 'DODGE!', bg: COMIC_PALETTE.cyan, size: 12, isComicPop: true, tilt: -0.08, life: 0.55, maxLife: 0.55 });
        } else if (ev.kind === 'spawn_invuln') {
          st.floatTexts.push({ x: ev.x, y: ev.y - 30, text: '無敵保護!', bg: COMIC_PALETTE.yellow, size: 12, isComicPop: true, tilt: -0.08, life: 0.5, maxLife: 0.5 });
        } else if (ev.kind === 'respawn') {
          audio.playShieldUp();
          st.effects.push({ kind: 'shield_wave', x: ev.x, y: ev.y, r: 58, color: COMIC_PALETTE.lime, life: 0.36, maxLife: 0.36 });
          st.floatTexts.push({ x: ev.x, y: ev.y - 36, text: 'RESPAWN!', bg: COMIC_PALETTE.lime, size: 14, isComicPop: true, tilt: -0.06, life: 0.8, maxLife: 0.8 });
        } else if (ev.kind === 'melee_slash') {
          if (ev.charged) audio.playMeleeHeavyCleave();
          else if (ev.fxStyle === 'chainsaw') audio.playChainsawRev();
          else if (ev.fxStyle === 'street_pipe') audio.playPipeBonk();
          else if (ev.fxStyle === 'water_breath') audio.playWaterSplash();
          else audio.playMeleeSlash(ev.heavy || 0.5);
          st.effects.push({
            kind: 'melee_slash',
            x: ev.x,
            y: ev.y,
            angle: ev.angle,
            radius: ev.radius,
            arc: ev.arc,
            meleeShape: ev.meleeShape || 'cone',
            color: ev.color,
            chroma: ev.chroma || '',
            fxStyle: ev.fxStyle || '',
            whirlwind: Boolean(ev.whirlwind),
            flipDir: ev.flipDir || 1,
            comboStage: ev.comboStage || 1,
            charged: Boolean(ev.charged),
            hakiBurst: Boolean(ev.hakiBurst),
            heat: ev.heat || 0,
            life: ev.charged || (ev.comboStage || 1) >= 3 ? 0.32 : 0.26,
            maxLife: ev.charged || (ev.comboStage || 1) >= 3 ? 0.32 : 0.26,
          });
        } else if (ev.kind === 'melee_clash') {
          audio.playMeleeClash();
          st.effects.push({ kind: 'melee_clash', x: ev.x, y: ev.y, life: 0.36, maxLife: 0.36 });
          this.spawnShards(ev.x, ev.y, COMIC_PALETTE.yellow, 14, 240);
          st.floatTexts.push({ x: ev.x, y: ev.y - 36, text: 'CLASH!!', bg: COMIC_PALETTE.yellow, size: 17, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
        } else if (ev.kind === 'melee_charge_ready') {
          if (ev.ownerId === this.onlineYouId) audio.playMeleeChargeReady();
        } else if (ev.kind === 'chainsaw_rev') {
          audio.playChainsawRev();
        } else if (ev.kind === 'pipe_bonk') {
          audio.playPipeBonk();
          this.spawnShards(ev.x, ev.y, COMIC_PALETTE.yellow, 8, 170);
          st.floatTexts.push({ x: ev.x, y: ev.y, text: 'BONK! 暈眩', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.65, maxLife: 0.65 });
        } else if (ev.kind === 'haki_ready') {
          audio.playHakiReady();
          st.floatTexts.push({ x: ev.x, y: ev.y, text: '霸氣滿層!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.78, maxLife: 0.78 });
        } else if (ev.kind === 'dog_bark') {
          audio.playDogBarkBite();
        } else if (ev.kind === 'clockwork_bounce') {
          audio.playClockworkBounce();
          this.spawnShards(ev.x, ev.y, COMIC_PALETTE.yellow, 6, 160);
        } else if (ev.kind === 'float_pop') {
          st.floatTexts.push({ x: ev.x, y: ev.y, text: ev.text || '', bg: ev.color || COMIC_PALETTE.yellow, size: ev.size || 14, isComicPop: true, tilt: -0.08, life: 0.72, maxLife: 0.72 });
        } else if (ev.kind === 'melee_deflect') {
          audio.playMeleeDeflect();
          this.spawnShards(ev.x, ev.y, COMIC_PALETTE.yellow, 10, 210);
          st.floatTexts.push({ x: ev.x, y: ev.y - 26, text: ev.reflected ? '彈反!!' : '斬彈!', bg: ev.reflected ? COMIC_PALETTE.cyan : COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.1, life: 0.65, maxLife: 0.65 });
        } else if (ev.kind === 'chain_fire') {
          audio.playChainFire();
        } else if (ev.kind === 'chain_latch') {
          audio.playChainLatch();
          if (ev.fxStyle === 'odm_grapple' && ev.sx != null) {
            st.effects.push({ kind: 'odm_zip', sx: ev.sx, sy: ev.sy, ex: ev.x, ey: ev.y, life: 0.36, maxLife: 0.36 });
          } else if (ev.fxStyle === 'shadow_bind' && ev.sx != null) {
            st.effects.push({ kind: 'shadow_bind_hit', sx: ev.sx, sy: ev.sy, ex: ev.x, ey: ev.y, life: 0.48, maxLife: 0.48 });
          }
          st.floatTexts.push({ x: ev.x, y: ev.y - 36, text: (ev.label || 'HOOKED!!').replace(/[^\u4e00-\u9fffA-Za-z0-9!+\s]/g, '').trim() || 'HOOKED!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.78, maxLife: 0.78 });
        } else if (ev.kind === 'swap_clap') {
          audio.playClapSwap();
          st.effects.push({ kind: 'swap_clap', sx: ev.sx, sy: ev.sy, ex: ev.ex, ey: ev.ey, color: ev.color || '#9B4DFF', life: 0.44, maxLife: 0.44 });
          st.floatTexts.push({ x: ev.ex, y: ev.ey - 40, text: 'CLAP!! 不義遊戲!!', bg: '#9B4DFF', size: 16, isComicPop: true, tilt: -0.08, life: 0.88, maxLife: 0.88 });
        } else if (ev.kind === 'chain_snap') {
          audio.playChainSnap();
          this.spawnShards(ev.x, ev.y, '#FF1E6E', 16, 230);
          st.floatTexts.push({ x: ev.x, y: ev.y - 40, text: '斷鏈爆裂 +38!!', bg: '#FF1E6E', size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
        } else if (ev.kind === 'wall_deploy') {
          audio.playWallDeploy();
          st.floatTexts.push({ x: ev.x, y: ev.y - 34, text: '防爆牆!!', bg: '#1D5BFF', size: 14, isComicPop: true, tilt: -0.08, life: 0.72, maxLife: 0.72 });
        } else if (ev.kind === 'bass_pulse') {
          audio.playBassPulse();
          st.effects.push({ kind: 'shield_wave', x: ev.x, y: ev.y, r: ev.r || 126, color: ev.color || COMIC_PALETTE.cyan, life: 0.3, maxLife: 0.3 });
        } else if (ev.kind === 'zap_shock') {
          audio.playZapShock();
          this.spawnShards(ev.x, ev.y, COMIC_PALETTE.yellow, 8, 175);
          st.floatTexts.push({ x: ev.x, y: ev.y - 32, text: 'ZAP!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.1, life: 0.58, maxLife: 0.58 });
        } else if (ev.kind === 'nail_boom') {
          audio.playNailDetonate();
          st.effects.push({ kind: 'starburst', x: ev.x, y: ev.y, r: ev.r || 54, color: ev.color || '#FF6B00', seed: Math.random() * 6, life: 0.28, maxLife: 0.28 });
          this.spawnShards(ev.x, ev.y, '#FFE600', 10, 195);
          if (ev.triple) st.floatTexts.push({ x: ev.x, y: ev.y - 38, text: '3釘爆裂!!', bg: COMIC_PALETTE.orange, size: 15, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
        } else if (ev.kind === 'shadow_root') {
          audio.playShadowRoot();
          st.effects.push({ kind: 'shadow_bind_hit', sx: ev.sx, sy: ev.sy, ex: ev.x, ey: ev.y, life: 0.52, maxLife: 0.52 });
          st.floatTexts.push({ x: ev.x, y: ev.y - 38, text: '影子定身 1.2s!!', bg: '#222222', size: 14, isComicPop: true, tilt: -0.08, life: 0.78, maxLife: 0.78 });
        } else if (ev.kind === 'table_flip_wave') {
          audio.playTableFlip();
          st.effects.push({ kind: 'table_flip_wave', x: ev.sx, y: ev.sy, angle: ev.angle, radius: ev.range || 230, color: ev.color || COMIC_PALETTE.orange, life: 0.42, maxLife: 0.42 });
          st.floatTexts.push({ x: ev.sx + Math.cos(ev.angle) * 65, y: ev.sy + Math.sin(ev.angle) * 65 - 26, text: '認真掀桌!!', bg: COMIC_PALETTE.orange, size: 16, isComicPop: true, tilt: -0.1, life: 0.75, maxLife: 0.75 });
        } else if (ev.kind === 'kill') {
          audio.playKill();
          st.shake = Math.min(6, st.shake + (ev.killerId === this.onlineYouId ? 3.5 : 2.0));
          this.triggerComicImpact(90, 0, true);
          this.spawnShards(ev.x, ev.y, COMIC_PALETTE.yellow, 24, 280);
          st.effects.push({ kind: 'starburst', x: ev.x, y: ev.y, r: 66, color: ev.color, seed: 2, life: 0.44, maxLife: 0.44 });
          st.floatTexts.push({ x: ev.x, y: ev.y - 36, text: ev.kothRespawn ? '擊倒! 3s復活' : 'K.O.!', bg: COMIC_PALETTE.yellow, size: 17, isComicPop: true, tilt: -0.1, life: 0.9, maxLife: 0.9 });
          st.killFeed.unshift({ text: ev.killerName ? `${ev.killerName} ${ev.kothRespawn ? '擊倒' : 'K.O.'} ${ev.victimName}` : `${ev.victimName} 陣亡`, life: 4.0 });
          if (st.killFeed.length > 3) st.killFeed.pop();
        }
      }
    };

    net.handlers.onMatchOver = (msg) => {
      if (!this.running || !this.isOnline || !this.state) return;
      const victory = msg.winnerId === this.onlineYouId;
      const myStat = (msg.stats || []).find((s) => s.id === this.onlineYouId) || { kills: 0, damageDealt: 0 };
      this.state.matchOver = true;
      if (victory) audio.playVictory();
      else audio.playDefeat();

      this.hud.btnRematch.disabled = false;
      this.hud.btnRematch.innerHTML = `再來一場 ${iconHtml('play', 14)}`;
      this.hud.resultTag.textContent = victory ? 'K.O. VICTORY!' : 'WRECKED!';
      this.hud.resultTag.classList.toggle('defeat', !victory);
      this.hud.resultSubtitle.textContent = `好友房 #${this.onlineRoomCode}（伺服器權威判定）`;

      const secs = Math.floor(msg.elapsed || 0);
      const mins = Math.floor(secs / 60);
      const remS = String(secs % 60).padStart(2, '0');
      this.hud.resultStats.innerHTML = `
        <div class="result-stat-item"><span>總傷害</span><strong>${myStat.damageDealt}</strong></div>
        <div class="result-stat-item"><span>擊殺數</span><strong>${myStat.kills}</strong></div>
        <div class="result-stat-item"><span>存活時間</span><strong>${mins}:${remS}</strong></div>
      `;
      this.renderBuildCompareCards(this.lastPlayerBuild, this.lastRivalBuild, '對手配點');
      this.renderResultVsPortraits(victory, this.state.player, this.state.fighters.find((f) => !f.isPlayer));
      this.resultOverlay.classList.remove('hidden');
    };

    net.handlers.onOpponentLeft = (msg) => {
      if (!this.running || !this.isOnline) return;
      this.state.matchOver = true;
      this.hud.resultTag.textContent = 'OPPONENT LEFT';
      this.hud.resultTag.classList.remove('defeat');
      this.hud.resultSubtitle.textContent = msg.message || '對手離開了好友房。';
      this.hud.btnRematch.disabled = true;
      this.renderBuildCompareCards(this.lastPlayerBuild, this.lastRivalBuild, '對手配點');
      this.resultOverlay.classList.remove('hidden');
    };
  }

  exitToWorkshop() {
    this.clearBo3Timer();
    this.bo3Overlay?.classList.add('hidden');
    audio.setBgmMode('workshop');
    if (this.isOnline) net.leaveRoom();
    this.stop();
    this.onExitToWorkshop();
  }

  startOnlineMatch(matchMsg) {
    this.isOnline = true;
    this.onlineYouId = matchMsg.you;
    this.onlineRoomCode = matchMsg.roomCode;
    const youMeta = matchMsg.fighters.find((f) => f.id === matchMsg.you) || matchMsg.fighters[0];
    const rivalMeta = matchMsg.fighters.find((f) => f.id !== matchMsg.you);
    this.onlineSkillMeta = youMeta.skills || [];
    this.lastPlayerBuild = youMeta.build || null;
    this.lastRivalBuild = rivalMeta?.build || null;

    this.hud.btnRematch.disabled = false;
    this.hud.btnRematch.textContent = '再來一場 ▶';
    this.resultOverlay.classList.add('hidden');
    this.viewEl.classList.remove('hidden');
    this.resizeCanvas();
    this.keys.clear();
    this.mouseButtons.left = false;
    this.mouseButtons.right = false;

    this.onlineAvatarMap = new Map();
    const initialFighters = matchMsg.fighters.map((f, idx) => {
      const av = sanitizeAvatar(f.avatar || (f.id === matchMsg.you ? loadPlayerAvatar() : null));
      this.onlineAvatarMap.set(f.id, av);
      return {
        id: f.id,
        name: f.name,
        accent: f.id === matchMsg.you ? COMIC_PALETTE.playerBlue : COMIC_PALETTE.enemyPink,
        isPlayer: f.id === matchMsg.you,
        avatar: av,
        radius: STANDARD_FIGHTER_STATS.hitboxRadius,
        x: idx === 0 ? 260 : WORLD_W - 260,
        y: WORLD_H / 2,
        angle: idx === 0 ? 0 : Math.PI,
        squashX: 1,
        squashY: 1,
        expr: 'idle',
        exprTimer: 0,
        walkPhase: 0,
        hp: f.maxHp,
        maxHp: f.maxHp,
        shieldHp: 0,
        dodgeInvuln: false,
        flash: 0,
        alive: true,
        kills: 0,
        cooldowns: [0, 0, 0],
        maxCooldowns: [1, 1, 1],
        charges: [1, 1, 1],
        maxCharges: [1, 1, 1],
      };
    });

    const player = initialFighters.find((f) => f.isPlayer) || initialFighters[0];
    const totalCount = initialFighters.length;
    const isOnlineDuel = totalCount === 2;

    this.state = {
      mode: isOnlineDuel ? 'online' : 'online_ffa',
      mapId: matchMsg.mapId || 'arena',
      mapName: matchMsg.mapName || 'ARENA',
      totalCount,
      elapsed: 0,
      introTimer: 1.2,
      matchOver: false,
      obstacles: matchMsg.obstacles || getMapConfig('arena').obstacles,
      barrels: [],
      pads: [],
      airdrop: null,
      hazardZones: [],
      vortexZones: [],
      timeStops: [],
      iaidoMarks: [],
      ultBeams: [],
      ultDomains: [],
      ultMeteors: [],
      ultTelegraphs: [],
      ultCutIn: null,
      koth: null,
      fighters: initialFighters,
      player,
      projectiles: [],
      tethers: [],
      soulBinds: [],
      grenades: [],
      telegraphs: [],
      riotWalls: [],
      decoys: [],
      oilSlicks: [],
      rollingBalls: [],
      minions: [],
      effects: [],
      scorchMarks: [],
      decals: [],
      muzzleFlashes: [],
      afterimages: [],
      particles: [],
      floatTexts: [],
      killFeed: [],
      cursorReject: null,
      zone: { x: WORLD_W / 2, y: WORLD_H / 2, radius: 980, shrinkDelay: 15 },
      camera: { x: player.x, y: player.y },
      shake: 0,
      shakeDirX: 0,
      shakeDirY: 0,
      playerCombo: { count: 0, maxCount: 0, timer: 0, maxTimer: 3.0, pop: 0 },
    };

    this.hud.vsWrap.classList.toggle('hidden', !isOnlineDuel);
    this.hud.ffaWrap.classList.toggle('hidden', isOnlineDuel);
    this.hud.modeLabel.textContent = `好友房 ${totalCount}P · ${this.state.mapName}`;
    this.hud.playerName.textContent = youMeta.name;
    audio.setBgmMode('battle');
    audio.playReadyTick();
    for (let i = 0; i < SKILL_SLOT_COUNT; i++) {
      this.hud.skillNames[i].textContent = this.onlineSkillMeta[i]?.name || `技能 ${i + 1}`;
    }
    const onlineUltEv = evaluateUltimate(youMeta.build?.ultimate || DEFAULT_ULTIMATE);
    if (this.hud.ultName) this.hud.ultName.textContent = onlineUltEv.def.short;

    this.running = true;
    this.lastTime = performance.now();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.loop(this.lastTime);
  }

  createFighter(id, build, x, y, isPlayer = false, perkIds = []) {
    const skillEvals = build.skills.map((sk) => evaluateSkill(sk));
    const ultEval = evaluateUltimate(build.ultimate || DEFAULT_ULTIMATE);
    const perkMods = computePerkModifiers(perkIds);
    const maxCharges = skillEvals.map((ev) => (ev.skill.type === 'dash' || ev.skill.type === 'melee' ? ev.physics.dashSegments : 1));
    const totalHp = STANDARD_FIGHTER_STATS.maxHp + perkMods.bonusHp;
    return {
      id,
      name: build.name,
      build: cloneBuild(build),
      avatar: sanitizeAvatar(build.avatar || (isPlayer ? loadPlayerAvatar() : null)),
      accent: isPlayer ? COMIC_PALETTE.playerBlue : build.accent || COMIC_PALETTE.enemyPink,
      isPlayer,
      radius: STANDARD_FIGHTER_STATS.hitboxRadius,
      expr: 'idle',
      exprTimer: 0,
      walkPhase: 0,
      maxHp: totalHp,
      hp: totalHp,
      moveSpeed: Math.round(STANDARD_FIGHTER_STATS.moveSpeed * perkMods.speedMul),
      knockbackResist: Math.min(0.85, STANDARD_FIGHTER_STATS.knockbackResist / 100 + perkMods.kbResistBonus),
      skillEvals,
      ultEval,
      ultEnergy: Math.min(100, 15 + perkMods.ultStartBonus),
      ultReadyPlayed: false,
      awakenTimer: 0,
      awakenDmgMul: 1,
      perkIds: [...(perkIds || [])],
      perkMods,
      clutchUsed: false,
      revengeDamageAccum: 0,
      x,
      y,
      vx: 0,
      vy: 0,
      kbVx: 0,
      kbVy: 0,
      inputX: 0,
      inputY: 0,
      angle: 0,
      squashX: 1,
      squashY: 1,
      aimX: x + 100,
      aimY: y,
      cooldowns: [0, 0, 0],
      maxCooldowns: skillEvals.map((ev) => ev.skill.cooldown),
      charges: [...maxCharges],
      maxCharges,
      comboTimers: [0, 0, 0],
      segDelays: [0, 0, 0],
      shieldHp: perkMods.startShield,
      shieldTimer: perkMods.startShield > 0 ? 99 : 0,
      shieldModifier: 'none',
      shieldFxStyle: '',
      shieldChroma: null,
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
      timeSinceHit: 99,
      alive: true,
      kills: 0,
      combos: 0,
      damageDealt: 0,
      lastCastSlot: 0,
      skillStats: [0, 1, 2].map(() => ({ damage: 0, maxHit: 0, kills: 0 })),
      zoneTickAccum: 0,
      aiTimer: 0,
      aiStrafeDir: 1,
      aiCastGap: 0,
    };
  }

  clearBo3Timer() {
    if (this.bo3CountdownInterval) {
      clearInterval(this.bo3CountdownInterval);
      this.bo3CountdownInterval = null;
    }
  }

  startMatch(playerBuild, mode = '1v1', options = {}, bo3Carry = null) {
    this.clearBo3Timer();
    this.isOnline = false;
    const opts = {
      mapId: options?.mapId || 'arena',
      aiDifficulty: options?.aiDifficulty || 'standard',
      bo3: mode === '1v1' && !options?.boss && Boolean(options?.bo3),
      objective: options?.boss ? 'deathmatch' : options?.objective === 'koth' ? 'koth' : 'deathmatch',
      boss: options?.boss || null,
    };
    this.lastMatchConfig = { playerBuild: cloneBuild(playerBuild), mode, options: opts };
    this.lastPlayerBuild = cloneBuild(playerBuild);
    this.lastKillerFighter = null;

    if (opts.bo3) {
      this.bo3 = bo3Carry || {
        enabled: true,
        p1Wins: 0,
        p2Wins: 0,
        round: 1,
        rivalBuild: generateRandomBotBuild(0),
        p1Perks: [],
        p2Perks: [],
        pendingChoices: null,
        pickedThisRound: false,
      };
    } else {
      this.bo3 = null;
    }

    this.hud.btnRematch.disabled = false;
    this.hud.btnRematch.textContent = '再來一場 ▶';
    this.resultOverlay.classList.add('hidden');
    this.bo3Overlay?.classList.add('hidden');
    this.viewEl.classList.remove('hidden');
    this.resizeCanvas();
    this.keys.clear();
    this.mouseButtons.left = false;
    this.mouseButtons.right = false;

    const mapCfg = getMapConfig(opts.mapId);
    const obstacles = mapCfg.obstacles;
    const totalCount = mode === '1v1' ? 2 : mode === '3p' ? 3 : mode === '4p' ? 4 : 6;
    const spawnPoints =
      mode === '1v1'
        ? [
            { x: 240, y: WORLD_H / 2 },
            { x: WORLD_W - 240, y: WORLD_H / 2 },
          ]
        : mode === '3p'
        ? [
            { x: 260, y: WORLD_H - 240 },
            { x: WORLD_W - 260, y: WORLD_H - 240 },
            { x: WORLD_W / 2, y: 185 },
          ]
        : mode === '4p'
        ? [
            { x: 240, y: 215 },
            { x: WORLD_W - 240, y: 215 },
            { x: 240, y: WORLD_H - 215 },
            { x: WORLD_W - 240, y: WORLD_H - 215 },
          ]
        : [
            { x: 220, y: 200 },
            { x: WORLD_W - 220, y: 200 },
            { x: 220, y: WORLD_H - 200 },
            { x: WORLD_W - 220, y: WORLD_H - 200 },
            { x: WORLD_W / 2, y: 150 },
            { x: WORLD_W / 2, y: WORLD_H - 150 },
          ];

    const fighters = [];
    const player = this.createFighter('player', playerBuild, spawnPoints[0].x, spawnPoints[0].y, true, this.bo3?.p1Perks || []);
    fighters.push(player);

    for (let i = 1; i < totalCount; i++) {
      let botBuild;
      if (opts.boss && i === 1) {
        botBuild = buildBossFighterLoadout(opts.boss);
      } else {
        botBuild = this.bo3 && i === 1 ? cloneBuild(this.bo3.rivalBuild) : generateRandomBotBuild(i - 1);
      }
      const botPerks = this.bo3 && i === 1 ? this.bo3.p2Perks || [] : [];
      const botFighter = this.createFighter(`bot-${i}`, botBuild, spawnPoints[i].x, spawnPoints[i].y, false, botPerks);
      if (opts.boss && i === 1) {
        botFighter.maxHp = opts.boss.bossHp;
        botFighter.hp = opts.boss.bossHp;
        botFighter.isBoss = true;
      }
      fighters.push(botFighter);
    }
    this.lastRivalBuild = fighters[1]?.build || null;

    const startRadius = Math.hypot(WORLD_W / 2, WORLD_H / 2) + 40;
    this.state = {
      mode,
      bossDef: opts.boss || null,
      playerCombo: { count: 0, maxCount: 0, timer: 0, maxTimer: 3.0, pop: 0 },
      mapId: mapCfg.id,
      mapName: mapCfg.name,
      aiDifficulty: opts.aiDifficulty,
      totalCount,
      elapsed: 0,
      introTimer: 1.2,
      introFightPlayed: false,
      matchOver: false,
      finishCam: null,
      obstacles,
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
      ultCutIn: null,
      koth: opts.objective === 'koth'
        ? {
            enabled: true,
            x: WORLD_W / 2,
            y: WORLD_H / 2,
            radius: 135,
            progressById: {},
            holderId: null,
            holderName: '',
            holderColor: COMIC_PALETTE.playerBlue,
            contested: false,
            topProgress: 0,
            playerProgress: 0,
            timeLeft: 90,
            overtime: false,
          }
        : null,
      fighters,
      player,
      projectiles: [],
      tethers: [],
      soulBinds: [],
      grenades: [],
      telegraphs: [],
      riotWalls: [],
      decoys: [],
      oilSlicks: [],
      rollingBalls: [],
      minions: [],
      effects: [],
      scorchMarks: [],
      decals: [],
      muzzleFlashes: [],
      afterimages: [],
      particles: [],
      floatTexts: [],
      killFeed: [],
      cursorReject: null,
      zone: {
        x: WORLD_W / 2,
        y: WORLD_H / 2,
        radius: startRadius,
        minRadius: 170,
        shrinkDelay: 15,
        shrinkSpeed: mode === '1v1' ? 13 : 16,
      },
      camera: { x: player.x, y: player.y },
      shake: 0,
      shakeDirX: 0,
      shakeDirY: 0,
      hitstopTimer: 0,
      impactFrameTimer: 0,
      impactCooldown: 0,
      tryCastSkill: (fighter, slot, tx, ty) => this.tryCastSkill(fighter, slot, tx, ty),
      tryCastUltimate: (fighter, tx, ty) => this.tryCastUltimate(fighter, tx, ty),
    };

    const is1v1 = mode === '1v1';
    this.hud.vsWrap.classList.toggle('hidden', !is1v1);
    this.hud.ffaWrap.classList.toggle('hidden', is1v1);
    if (this.hud.vsP1Rounds && this.hud.vsP2Rounds) {
      const showBo3 = Boolean(this.bo3);
      this.hud.vsP1Rounds.classList.toggle('hidden', !showBo3);
      this.hud.vsP2Rounds.classList.toggle('hidden', !showBo3);
      if (showBo3) {
        this.hud.vsP1Rounds.textContent = '●'.repeat(this.bo3.p1Wins) + '○'.repeat(Math.max(0, 2 - this.bo3.p1Wins));
        this.hud.vsP2Rounds.textContent = '●'.repeat(this.bo3.p2Wins) + '○'.repeat(Math.max(0, 2 - this.bo3.p2Wins));
      }
    }
    const renderHudPerks = (el, ids) => {
      if (!el) return;
      if (!ids || ids.length === 0) {
        el.classList.add('hidden');
        el.innerHTML = '';
        return;
      }
      el.classList.remove('hidden');
      el.innerHTML = ids.map((id) => {
        const d = getPerkDef(id);
        return `<span class="vs-perk-chip" title="${d.name}：${d.desc}">${d.icon}</span>`;
      }).join('');
    };
    renderHudPerks(this.hud.vsP1Perks, this.bo3?.p1Perks || []);
    renderHudPerks(this.hud.vsP2Perks, this.bo3?.p2Perks || []);
    const modeTitles = { '3p': '3人亂鬥', '4p': '4人亂鬥', ffa: '6人亂鬥' };
    const objTag = opts.objective === 'koth' ? ' · 熱區搶點' : '';
    this.hud.modeLabel.textContent = `${modeTitles[mode] || '多人亂鬥'} · ${mapCfg.name}${objTag}`;
    this.hud.playerName.textContent = player.name;
    audio.setBgmMode('battle');
    audio.playReadyTick();
    for (let i = 0; i < SKILL_SLOT_COUNT; i++) {
      this.hud.skillNames[i].textContent = player.skillEvals[i].skill.name;
    }
    if (this.hud.ultName) this.hud.ultName.textContent = player.ultEval.def.short;

    this.running = true;
    this.lastTime = performance.now();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.loop(this.lastTime);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.viewEl.classList.add('hidden');
    this.resultOverlay.classList.add('hidden');
  }

  screenToWorld(sx, sy) {
    const cam = this.state.camera;
    return {
      x: cam.x - this.canvas.width / 2 + sx,
      y: cam.y - this.canvas.height / 2 + sy,
    };
  }

  getArenaMeleeHooks(fighter) {
    const st = this.state;
    const pm = fighter.perkMods || {};
    return {
      sizeMul: pm.sizeMul || 1,
      projSpeedMul: pm.projSpeedMul || 1,
      isAudible: () => fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 850),
      computeLungeTarget: (sx, sy, angle, dist) => {
        const steps = 8;
        let ex = sx;
        let ey = sy;
        for (let k = 1; k <= steps; k++) {
          const nx = clamp(ex + Math.cos(angle) * (dist / steps), fighter.radius + 14, WORLD_W - fighter.radius - 14);
          const ny = clamp(ey + Math.sin(angle) * (dist / steps), fighter.radius + 14, WORLD_H - fighter.radius - 14);
          if (this.collidesAnyObstacle(nx, ny, fighter.radius)) break;
          ex = nx;
          ey = ny;
        }
        return { x: ex, y: ey };
      },
      onPushSlashFx: (ef) => st.effects.push(ef),
      onSpawnWhirlScratch: (x, y, r) => spawnWhirlwindScratch(st.decals, x, y, r),
      onSpawnWaterPuddle: (x, y, r) => spawnWaterPuddle(st.decals, x, y, r),
      onSpawnSparks: (x, y, col, n) => this.spawnShards(x, y, col, n, 185),
      onFloatText: (x, y, text, bg, size) => st.floatTexts.push({ x, y, text, bg, size, isComicPop: true, tilt: -0.08, life: 0.72, maxLife: 0.72 }),
      onConsumeCooldown: (slot, ev, forceFullCd) => {
        const s = ev.skill;
        const fullCd = (s.cooldown + ev.windupSec) * 1.18 * (pm.cdMul || 1);
        if (forceFullCd || s.fxStyle === 'chainsaw') {
          fighter.charges[slot] = 0;
          fighter.comboTimers[slot] = 0;
          fighter.cooldowns[slot] = fullCd;
          fighter.maxCooldowns[slot] = fullCd;
          return;
        }
        fighter.charges[slot] = Math.max(0, (fighter.charges[slot] || 1) - 1);
        fighter.segDelays[slot] = 0.14;
        if (fighter.charges[slot] > 0) fighter.comboTimers[slot] = 2.4;
        else {
          fighter.comboTimers[slot] = 0;
          fighter.cooldowns[slot] = fullCd;
          fighter.maxCooldowns[slot] = fullCd;
        }
      },
      onSpawnSwordWave: (wave) => {
        st.projectiles.push({
          ...wave,
          ownerId: fighter.id,
          owner: fighter,
          visualModel: 'blade',
          customPolygon: null,
          modifier: 'pierce',
          isSwordWave: true,
          bouncesLeft: pm.extraBounces || 0,
          hitIds: new Set(),
          sourceType: 'projectile',
        });
      },
      onStrikeArea: (hit) => {
        const { slot, ev, angle, radius, arc, shape, whirlwind, damage, knockback, comboStage, isCharged, isPipe, skipSweetspot } = hit;
        const s = ev.skill;
        const inCone = (tx, ty, tr) => isInsideMeleeShape(fighter.x, fighter.y, angle, radius, arc, shape, whirlwind, tx, ty, tr);

        // 1. Just-Parry Bullet Chop (-40% CD + +8% Q Ult!)
        let chopped = 0;
        for (let pi = st.projectiles.length - 1; pi >= 0; pi--) {
          const pr = st.projectiles[pi];
          if (pr.ownerId === fighter.id) continue;
          if (inCone(pr.x, pr.y, pr.radius + 8)) {
            chopped++;
            st.effects.push({ kind: 'deflect_star', x: pr.x, y: pr.y, size: 24, color: s.modifier === 'deflect' ? COMIC_PALETTE.cyan : COMIC_PALETTE.yellow, life: 0.22, maxLife: 0.22 });
            if (s.modifier === 'deflect') {
              pr.ownerId = fighter.id;
              pr.owner = fighter;
              pr.vx = -pr.vx * 1.4;
              pr.vy = -pr.vy * 1.4;
              pr.angle = Math.atan2(pr.vy, pr.vx);
              pr.color = COMIC_PALETTE.cyan;
              pr.life = Math.max(pr.life, 0.9);
              pr.hitIds?.clear();
              this.spawnShards(pr.x, pr.y, COMIC_PALETTE.cyan, 10, 210);
            } else {
              this.spawnShards(pr.x, pr.y, COMIC_PALETTE.yellow, 8, 190);
              st.projectiles.splice(pi, 1);
            }
          }
        }
        if (chopped > 0) {
          if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 850)) audio.playMeleeDeflect();
          applyBulletChopReward(fighter, slot, { onFloatText: (x, y, t, bg, sz) => st.floatTexts.push({ x, y, text: t, bg, size: sz, isComicPop: true, tilt: -0.08, life: 0.65, maxLife: 0.65 }) });
          grantSantoryuHaki(fighter, s.fxStyle, { isAudible: () => fighter.isPlayer, onFloatText: (x, y, t, bg, sz) => st.floatTexts.push({ x, y, text: t, bg, size: sz, isComicPop: true, tilt: -0.08, life: 0.7, maxLife: 0.7 }) });
        }

        // 2. Fighter Hits + Melee-vs-Melee CLASH!! + Sweetspot Tip Crit + Anti-Shield Pipe BONK!
        for (const target of st.fighters) {
          if (!target.alive || target.id === fighter.id) continue;
          if (!inCone(target.x, target.y, target.radius)) continue;

          // Check Melee CLASH!! (both fighters actively swinging into each other!)
          if (target.activeMeleeWindow && Math.hypot(target.x - fighter.x, target.y - fighter.y) <= radius + target.activeMeleeWindow.radius * 0.75) {
            target.activeMeleeWindow = null;
            fighter.activeMeleeWindow = null;
            const mx = (fighter.x + target.x) * 0.5;
            const my = (fighter.y + target.y) * 0.5;
            const sepA = Math.atan2(target.y - fighter.y, target.x - fighter.x);
            if (fighter.isPlayer || target.isPlayer || this.isNearPlayer(mx, my, 850)) audio.playMeleeClash();
            st.effects.push({ kind: 'melee_clash', x: mx, y: my, life: 0.34, maxLife: 0.34 });
            this.spawnShards(mx, my, '#FFE600', 14, 240);
            st.floatTexts.push({ x: mx, y: my - 38, text: 'CLASH!!', bg: '#FFE600', size: 17, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
            fighter.kbVx -= Math.cos(sepA) * 190;
            fighter.kbVy -= Math.sin(sepA) * 190;
            target.kbVx += Math.cos(sepA) * 190;
            target.kbVy += Math.sin(sepA) * 190;
            if (fighter.isPlayer || target.isPlayer) applyCameraKick(st, sepA, 5.0);
            continue;
          }

          const hitA = Math.atan2(target.y - fighter.y, target.x - fighter.x);
          const sweet = skipSweetspot ? { mul: 1, isCrit: false } : computeSweetspotMultiplier(fighter.x, fighter.y, target.x, target.y, radius, shape);
          let finalDmg = Math.round(damage * sweet.mul);
          if (sweet.isCrit) {
            if (fighter.isPlayer || target.isPlayer) audio.playTipCrit();
            this.spawnShards(target.x, target.y, '#FFFFFF', 10, 210);
            st.floatTexts.push({ x: target.x + 12, y: target.y - 44, text: 'CRIT!! 1.3×', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.1, life: 0.68, maxLife: 0.68 });
          }
          // Charged Heavy Cleave shatters shields; Street Pipe deals 1.8x anti-shield damage!
          if (target.shieldHp > 0 && isCharged) {
            target.shieldHp = 0;
            target.shieldTimer = 0;
            st.floatTexts.push({ x: target.x, y: target.y - 50, text: '破盾!!', bg: '#FF1E6E', size: 15, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
          } else if (target.shieldHp > 0 && isPipe) {
            finalDmg = Math.round(finalDmg * 1.8);
          }
          // Stage 2 inward pull-in
          if (comboStage === 2 && !whirlwind) {
            target.kbVx -= Math.cos(hitA) * 85;
            target.kbVy -= Math.sin(hitA) * 85;
          }
          // Street Pipe Stage 2 / Charged BONK! 0.35s micro-stun!
          if (isPipe && (comboStage >= 2 || isCharged)) {
            target.stunTimer = Math.max(target.stunTimer || 0, 0.35);
            if (fighter.isPlayer || target.isPlayer) audio.playPipeBonk();
            st.floatTexts.push({ x: target.x, y: target.y - 48, text: 'BONK! 暈眩', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.12, life: 0.75, maxLife: 0.75 });
          }
          if (s.fxStyle === 'water_breath' && comboStage >= 3) {
            target.slowTimer = Math.max(target.slowTimer || 0, 1.2);
          }
          grantSantoryuHaki(fighter, s.fxStyle, { isAudible: () => fighter.isPlayer, onFloatText: (x, y, t, bg, sz) => st.floatTexts.push({ x, y, text: t, bg, size: sz, isComicPop: true, tilt: -0.08, life: 0.7, maxLife: 0.7 }) });
          this.applyDamage(fighter, target, finalDmg, knockback, hitA, s.color, 'dash');
        }

        for (const m of st.minions) {
          if (m.ownerId === fighter.id || m.hp <= 0) continue;
          if (inCone(m.x, m.y, m.radius)) this.damageMinion(m, damage, s.color);
        }
        for (const b of st.barrels || []) {
          if (!b.alive) continue;
          if (inCone(b.x, b.y, b.radius)) this.damageBarrel(b, damage, fighter);
        }
      },
    };
  }

  pressPlayerSlot(slot) {
    if (!this.state || this.state.matchOver || (this.state.introTimer || 0) > 0) return;
    const p = this.state.player;
    if (!p || !p.alive) return;
    const isMeleeSlot = this.isOnline
      ? this.onlineSkillMeta?.[slot]?.type === 'melee'
      : p.skillEvals?.[slot]?.skill?.type === 'melee';
    if (isMeleeSlot) {
      if ((p.cooldowns?.[slot] || 0) > 0.02) {
        this.castPlayerSlot(slot); // shows cooldown reject ring
        return;
      }
      if (!this.isOnline && (p.segDelays?.[slot] || 0) > 0) return;
      const worldMouse = this.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);
      if (this.isOnline) {
        net.sendMeleeHold(slot, worldMouse.x, worldMouse.y);
      } else {
        const angle = Math.atan2(worldMouse.y - p.y, worldMouse.x - p.x);
        beginMeleeHold(p, slot, p.skillEvals[slot], angle, this.getArenaMeleeHooks(p));
      }
      return;
    }
    this.castPlayerSlot(slot);
  }

  releasePlayerSlot(slot) {
    if (!this.state) return;
    const p = this.state.player;
    if (!p || !p.alive) return;
    const worldMouse = this.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);
    if (this.isOnline) {
      if (this.onlineSkillMeta?.[slot]?.type === 'melee') {
        net.sendMeleeRelease(slot, worldMouse.x, worldMouse.y);
      }
      return;
    }
    const angle = Math.atan2(worldMouse.y - p.y, worldMouse.x - p.x);
    releaseMeleeHold(p, slot, angle, this.getArenaMeleeHooks(p));
  }

  castPlayerSlot(slot) {
    if (!this.state || this.state.matchOver || (this.state.introTimer || 0) > 0) return;
    const p = this.state.player;
    if (!p || !p.alive) return;

    // Crosshair Cooldown-Reject Feedback (250ms micro-shake red inked ring + remaining seconds beside cursor!)
    if ((p.cooldowns?.[slot] || 0) > 0.02) {
      this.state.cursorReject = {
        slot,
        x: this.mouseScreen.x,
        y: this.mouseScreen.y,
        remain: p.cooldowns[slot],
        timer: 0.38,
        maxTimer: 0.38,
      };
      audio.playCdReject();
      return;
    }

    const worldMouse = this.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);
    if (this.isOnline) net.sendCast(slot, worldMouse.x, worldMouse.y);
    else this.tryCastSkill(p, slot, worldMouse.x, worldMouse.y);
  }

  castPlayerUltimate() {
    const st = this.state;
    if (!st || st.matchOver || st.finishCam || (st.introTimer || 0) > 0) return;
    const p = st.player;
    if (!p || !p.alive) return;
    if ((p.ultEnergy || 0) < 100) {
      audio.playCdReject();
      st.cursorReject = { slot: null, x: this.mouseScreen.x, y: this.mouseScreen.y, remain: Math.max(1, Math.round(100 - (p.ultEnergy || 0))), timer: 0.35, maxTimer: 0.35 };
      return;
    }
    const worldMouse = this.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);
    if (this.isOnline) net.sendCastUlt(worldMouse.x, worldMouse.y);
    else this.tryCastUltimate(p, worldMouse.x, worldMouse.y);
  }

  tryCastUltimate(fighter, tx, ty) {
    const st = this.state;
    if (!fighter.alive || (fighter.ultEnergy || 0) < 100) return false;
    if ((st.timeStops || []).some((tz) => tz.ownerId !== fighter.id && Math.hypot(fighter.x - tz.x, fighter.y - tz.y) <= tz.radius + fighter.radius)) {
      return false;
    }
    fighter.spawnInvuln = 0;
    const res = triggerUltimateCast(st, fighter, fighter.build?.ultimate || DEFAULT_ULTIMATE, tx, ty, {
      worldW: WORLD_W,
      worldH: WORLD_H,
      onExpr: (f, expr, dur) => this.setFighterExpr(f, expr, dur),
      onAwakenStart: (f, ph) => {
        f.hp = Math.min(f.maxHp, f.hp + ph.awakenHeal);
        st.effects.push({ kind: 'shield_wave', x: f.x, y: f.y, r: ph.awakenPulseRadius, color: COMIC_PALETTE.yellow, life: 0.4, maxLife: 0.4 });
        st.floatTexts.push({ x: f.x, y: f.y - 44, text: `超級覺醒!! +${ph.awakenHeal}HP`, bg: COMIC_PALETTE.yellow, size: 17, isComicPop: true, tilt: -0.08, life: 0.9, maxLife: 0.9 });
        for (const target of st.fighters) {
          if (!target.alive || target.id === f.id) continue;
          if (Math.hypot(target.x - f.x, target.y - f.y) <= ph.awakenPulseRadius + target.radius) {
            const kbA = Math.atan2(target.y - f.y, target.x - f.x);
            target.kbVx += Math.cos(kbA) * 260;
            target.kbVy += Math.sin(kbA) * 260;
          }
        }
      },
    });
    return res.ok;
  }

  tryCastSkill(fighter, slot, tx, ty) {
    if (!fighter.alive || fighter.cooldowns[slot] > 0 || fighter.segDelays[slot] > 0 || fighter.castLock > 0) return false;
    if ((this.state.timeStops || []).some((tz) => tz.ownerId !== fighter.id && Math.hypot(fighter.x - tz.x, fighter.y - tz.y) <= tz.radius + fighter.radius)) {
      return false;
    }
    const ev = fighter.skillEvals[slot];
    const s = ev.skill;
    const angle = Math.atan2(ty - fighter.y, tx - fighter.x);
    fighter.angle = angle;
    fighter.spawnInvuln = 0;
    fighter.lastCastSlot = slot;
    const pm = fighter.perkMods || {};
    const fullCd = (s.cooldown + ev.windupSec) * 1.18 * (pm.cdMul || 1) * (s.type === 'dash' ? pm.dashCdMul || 1 : 1);

    // Synchronize any Mirror Stands belonging to this fighter!
    if (s.type !== 'summon') {
      for (const m of this.state.minions) {
        if (m.ownerId === fighter.id && m.modifier === 'mirror') {
          m.syncFireNow = true;
          m.syncAngle = angle;
        }
      }
    }

    let segStep = 1;
    if (s.type === 'dash' || s.type === 'melee') {
      const maxSeg = fighter.maxCharges?.[slot] || ev.physics.dashSegments || 1;
      segStep = Math.max(1, maxSeg - fighter.charges[slot] + 1);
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
      // Bespoke 1: 認真掀桌衝擊 — Instant forward 110° seismic concrete wave clearing enemy projectiles & grenades!
      if (s.fxStyle === 'table_flip') {
        if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 850)) audio.playTableFlip();
        applyWeaponRecoil(fighter, angle, 1.35);
        if (fighter.isPlayer) {
          applyCameraKick(st, angle, 5.2);
          st.shake = Math.min(5.5, st.shake + 2.8);
        }
        const waveRange = Math.max(195, Math.min(310, Math.round(ev.physics.aoeRange * 0.62)));
        st.effects.push({ kind: 'table_flip_wave', x: fighter.x, y: fighter.y, angle, radius: waveRange, color: s.color, chroma: s.chroma, life: 0.44, maxLife: 0.44 });
        st.scorchMarks.push({ x: fighter.x + Math.cos(angle) * (waveRange * 0.55), y: fighter.y + Math.sin(angle) * (waveRange * 0.55), r: waveRange * 0.45, seed: 1.5, fxStyle: 'table_flip', life: 2.8, maxLife: 2.8 });
        let cleared = 0;
        for (let pi = st.projectiles.length - 1; pi >= 0; pi--) {
          const pr = st.projectiles[pi];
          if (pr.ownerId === fighter.id) continue;
          if (isInsideTableFlipCone(fighter.x, fighter.y, angle, waveRange, pr.x, pr.y, pr.radius + 14)) {
            this.spawnShards(pr.x, pr.y, '#FFFFFF', 5, 190);
            st.projectiles.splice(pi, 1);
            cleared++;
          }
        }
        for (let gi = st.grenades.length - 1; gi >= 0; gi--) {
          const gr = st.grenades[gi];
          if (gr.ownerId === fighter.id) continue;
          const gp = clamp(1 - gr.timer / Math.max(0.01, gr.duration), 0, 1);
          const gx = gr.sx + (gr.tx - gr.sx) * gp;
          const gy = gr.sy + (gr.ty - gr.sy) * gp;
          if (isInsideTableFlipCone(fighter.x, fighter.y, angle, waveRange, gx, gy, 26)) {
            this.spawnShards(gx, gy, '#FFE600', 7, 210);
            st.grenades.splice(gi, 1);
            cleared++;
          }
        }
        for (const target of st.fighters) {
          if (!target.alive || target.id === fighter.id) continue;
          if (isInsideTableFlipCone(fighter.x, fighter.y, angle, waveRange, target.x, target.y, target.radius)) {
            this.applyDamage(fighter, target, s.damage, Math.max(230, ev.physics.knockback * 1.25), Math.atan2(target.y - fighter.y, target.x - fighter.x), s.color, 'aoe');
          }
        }
        for (const m of st.minions) {
          if (m.ownerId === fighter.id || m.hp <= 0) continue;
          if (isInsideTableFlipCone(fighter.x, fighter.y, angle, waveRange, m.x, m.y, m.radius)) {
            this.damageMinion(m, Math.round(s.damage * 1.6), s.color);
          }
        }
        for (const b of st.barrels || []) {
          if (!b.alive) continue;
          if (isInsideTableFlipCone(fighter.x, fighter.y, angle, waveRange, b.x, b.y, b.radius)) {
            this.damageBarrel(b, s.damage * 1.5, fighter);
          }
        }
        st.floatTexts.push({ x: fighter.x + Math.cos(angle) * 70, y: fighter.y + Math.sin(angle) * 70 - 24, text: cleared > 0 ? `掀桌清彈 ×${cleared}!!` : '認真掀桌!!', bg: COMIC_PALETTE.orange, size: 15, isComicPop: true, tilt: -0.1, life: 0.75, maxLife: 0.75 });
        const fxX = clamp(fighter.x + Math.cos(angle) * (waveRange * 0.56), 44, WORLD_W - 44);
        const fxY = clamp(fighter.y + Math.sin(angle) * (waveRange * 0.56), 44, WORLD_H - 44);
        if (s.modifier === 'cluster') {
          for (let c = 0; c < 3; c++) {
            const ca = angle + (c - 1) * 0.45;
            st.grenades.push({
              ownerId: fighter.id, owner: fighter, sx: fxX, sy: fxY,
              tx: clamp(fxX + Math.cos(ca) * 86, 40, WORLD_W - 40),
              ty: clamp(fxY + Math.sin(ca) * 86, 40, WORLD_H - 40),
              radius: Math.max(38, Math.round(ev.physics.aoeRadius * 0.56)),
              damage: Math.max(12, Math.round(s.damage * 0.36)),
              knockback: 65, timer: 0.48, duration: 0.48,
              color: COMIC_PALETTE.yellow, chroma: s.chroma,
              visualModel: 'grenade', customPolygon: null, modifier: 'none',
              fxStyle: '', isClusterChild: true, slotIdx: slot,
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
          if (fighter.isPlayer || this.isNearPlayer(fxX, fxY, 850)) audio.playVortex();
          st.vortexZones.push({ ownerId: fighter.id, x: fxX, y: fxY, radius: Math.max(92, Math.round(ev.physics.aoeRadius * 1.15)), life: 2.4, maxLife: 2.4 });
        }
        return true;
      }

      // Bespoke 2: 震地大鐵球 — Launches spiked iron rolling wrecking balls (supports ALL AoE modifiers!)
      if (s.fxStyle === 'wrecking_ball') {
        if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 750)) audio.playGrenadeThrow();
        applyWeaponRecoil(fighter, angle, 1.0);
        const cnt = Math.max(1, s.count || 1);
        const spread = cnt > 1 ? Math.min(0.85, 0.22 * (cnt - 1)) : 0;
        const rollDist = clamp(ev.physics.aoeRange * 0.72, 185, 290);
        const ballR = Math.max(18, Math.min(28, Math.round(ev.physics.aoeRadius * 0.28)));
        for (let i = 0; i < cnt; i++) {
          const a = angle + (cnt === 1 ? 0 : -spread / 2 + (spread * i) / (cnt - 1));
          const spd = 390;
          st.rollingBalls.push({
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
            chroma: s.chroma,
            modifier: s.modifier || 'none',
            isClusterChild: false,
            life: rollDist / spd,
            maxLife: rollDist / spd,
            spin: 0,
            hitIds: new Set(),
          });
        }
        return true;
      }

      if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 750)) audio.playGrenadeThrow();
      fighter.squashX = 1.2;
      fighter.squashY = 0.85;
      const dist = Math.hypot(tx - fighter.x, ty - fighter.y);
      const d = clamp(dist, 24, ev.physics.aoeRange);
      const baseX = clamp(fighter.x + Math.cos(angle) * d, 40, WORLD_W - 40);
      const baseY = clamp(fighter.y + Math.sin(angle) * d, 40, WORLD_H - 40);
      const r = Math.round(ev.physics.aoeRadius * (pm.sizeMul || 1));
      const dur = ev.physics.grenadeFlightSec + clamp(d / 750, 0, 0.35);

      for (let i = 0; i < s.count; i++) {
        const jA = (Math.PI * 2 * i) / Math.max(1, s.count);
        const jitter = s.count === 1 ? 0 : Math.min(52, r * 0.45);
        this.state.grenades.push({
          ownerId: fighter.id,
          owner: fighter,
          sx: fighter.x,
          sy: fighter.y,
          tx: clamp(baseX + Math.cos(jA) * jitter, 40, WORLD_W - 40),
          ty: clamp(baseY + Math.sin(jA) * jitter, 40, WORLD_H - 40),
          radius: r,
          damage: s.damage,
          knockback: ev.physics.knockback,
          timer: dur,
          duration: dur,
          color: s.color,
          chroma: s.chroma,
          visualModel: s.visualModel,
          customPolygon: s.customPolygon,
          modifier: s.modifier || 'none',
          fxStyle: s.fxStyle || '',
          isClusterChild: false,
          slotIdx: slot,
        });
      }
      return true;
    }

    if (ev.windupSec > 0) {
      fighter.castLock = Math.min(0.28, ev.windupSec * 0.45);
      if (s.fxStyle === 'serious_punch') {
        if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 750)) audio.playSeriousCharge();
        this.setFighterExpr(fighter, 'serious', ev.windupSec + 0.12);
        fighter.chargeVibe = 1.0;
        applyWeaponRecoil(fighter, angle, 0.7);
      } else if (fighter.isPlayer) {
        audio.playAoeCharge();
      }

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
        segStep,
        fxStyle: s.fxStyle || '',
        color: s.color,
      });
    } else {
      this.executeSkill(fighter, ev, angle, segStep);
    }
    return true;
  }

  setFighterExpr(fighter, expr, dur) {
    if (!fighter) return;
    fighter.expr = expr;
    fighter.exprTimer = Math.max(fighter.exprTimer || 0, dur);
    if (expr === 'hit') {
      const frame = fighter.isPlayer ? this.hud.hudAvatarFrameP1 : this.hud.hudAvatarFrameP2;
      if (frame) {
        frame.classList.remove('hit-shake');
        void frame.offsetWidth;
        frame.classList.add('hit-shake');
      }
    }
  }

  renderPortraitCanvas(canvas, avatar, options = {}) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    drawAvatar(ctx, avatar, {
      x: w / 2,
      y: h / 2 + h * 0.08,
      scale: (w / 68) * 0.85,
      flipX: Boolean(options.flipX),
      expression: options.expression || 'idle',
      outlineColor: options.outlineColor || '#111111',
      lowHp: Boolean(options.lowHp),
      time: options.time || 0,
    });
  }

  renderResultVsPortraits(victory, playerFighter, rivalFighter) {
    if (!this.hud.resultAvatarP1 || !this.hud.resultAvatarP2) return;
    const pAv = playerFighter?.avatar || loadPlayerAvatar();
    const rAv = rivalFighter?.avatar || null;
    this.hud.resultAvatarNameP1.textContent = playerFighter?.name || '我方';
    this.hud.resultAvatarNameP2.textContent = rivalFighter?.name || '對手';
    this.renderPortraitCanvas(this.hud.resultAvatarP1, pAv, {
      expression: victory ? 'victory' : 'hit',
      outlineColor: getSelectedOutlineColor(),
      lowHp: !victory,
    });
    this.renderPortraitCanvas(this.hud.resultAvatarP2, rAv, {
      flipX: true,
      expression: victory ? 'hit' : 'victory',
      lowHp: victory,
    });
  }

  executeSkill(fighter, ev, angle, segStep = 1) {
    if (!fighter.alive) return;
    const s = ev.skill;
    const st = this.state;
    if (s.type === 'dash' || s.damage >= 35 || s.type === 'aoe') {
      this.setFighterExpr(fighter, 'attack', 0.25);
    }

    if (s.type === 'projectile') {
      if (s.modifier === 'beam') {
        if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 850)) audio.playBeamFire();
        applyWeaponRecoil(fighter, angle, 1.5);
        if (fighter.isPlayer) applyCameraKick(st, angle + Math.PI, 4.5);
        const beamLen = ev.physics.projRange * 1.25;
        const beamW = Math.max(26, ev.physics.projRadius * 2.2);
        const sx = fighter.x + Math.cos(angle) * (fighter.radius + 8);
        const sy = fighter.y + Math.sin(angle) * (fighter.radius + 8);
        const ex = clamp(sx + Math.cos(angle) * beamLen, 12, WORLD_W - 12);
        const ey = clamp(sy + Math.sin(angle) * beamLen, 12, WORLD_H - 12);
        st.effects.push({ kind: 'beam', fxStyle: s.fxStyle || '', sx, sy, ex, ey, width: beamW, color: s.color, life: 0.38, maxLife: 0.38 });
        if (s.fxStyle === 'kame_beam') {
          st.floatTexts.push({ x: fighter.x, y: fighter.y - 42, text: 'KAMEHAME!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
        }
        if (fighter.isPlayer) st.shake = Math.min(5, st.shake + 2.5);
        else if (this.isNearPlayer(fighter.x, fighter.y, 650)) st.shake = Math.min(4, st.shake + 1.4);
        const vx = ex - sx;
        const vy = ey - sy;
        const lenSq = vx * vx + vy * vy || 1;
        for (const target of st.fighters) {
          if (!target.alive || target.id === fighter.id) continue;
          const t = clamp(((target.x - sx) * vx + (target.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(target.x - (sx + vx * t), target.y - (sy + vy * t)) <= beamW * 0.52 + target.radius) {
            this.applyDamage(fighter, target, s.damage, ev.physics.knockback * 1.1, angle, s.color, 'projectile');
          }
        }
        for (const m of st.minions) {
          if (m.ownerId === fighter.id || m.hp <= 0) continue;
          const t = clamp(((m.x - sx) * vx + (m.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(m.x - (sx + vx * t), m.y - (sy + vy * t)) <= beamW * 0.52 + m.radius) {
            this.damageMinion(m, s.damage, s.color);
          }
        }
        for (const b of st.barrels || []) {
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
        });
        st.floatTexts.push({ x: fighter.x + Math.cos(angle) * 26, y: fighter.y - 36, text: 'ORA ORA ORA!!', bg: COMIC_PALETTE.purple, size: 15, isComicPop: true, tilt: -0.09, life: 0.52, maxLife: 0.52 });
        return;
      }
      if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 750)) audio.playProjectile(s.damage / 90);
      applyWeaponRecoil(fighter, angle, s.count >= 3 ? 0.65 : clamp(s.damage / 42, 0.7, 1.85));
      if (fighter.isPlayer && s.damage >= 44) applyCameraKick(st, angle + Math.PI, 4.0);
      spawnShellCasings(st.decals, fighter.x, fighter.y, angle, s.count >= 3 ? 2 : 1);
      st.muzzleFlashes.push({
        x: fighter.x + Math.cos(angle) * (fighter.radius + 10),
        y: fighter.y + Math.sin(angle) * (fighter.radius + 10),
        angle,
        size: 16 + s.damage * 0.14,
        life: 0.055,
        maxLife: 0.055,
      });
      const spread = s.count > 1 ? Math.min(0.7, 0.14 * (s.count - 1)) : 0;
      for (let i = 0; i < s.count; i++) {
        const off = s.count === 1 ? 0 : -spread / 2 + (spread * i) / (s.count - 1);
        const a = angle + off;
        const pm = fighter.perkMods || {};
        const pSpd = ev.physics.projSpeed * (pm.projSpeedMul || 1);
        st.projectiles.push({
          ownerId: fighter.id,
          owner: fighter,
          sx: fighter.x,
          sy: fighter.y,
          x: fighter.x + Math.cos(a) * (fighter.radius + 6),
          y: fighter.y + Math.sin(a) * (fighter.radius + 6),
          vx: Math.cos(a) * pSpd,
          vy: Math.sin(a) * pSpd,
          angle: a,
          radius: Math.round(ev.physics.projRadius * (pm.sizeMul || 1)),
          damage: s.damage,
          knockback: ev.physics.knockback,
          color: s.color,
          visualModel: s.visualModel,
          customPolygon: s.customPolygon,
          modifier: s.modifier || 'none',
          fxStyle: s.fxStyle || '',
          chroma: s.chroma,
          sourceType: 'projectile',
          bouncesLeft: (s.modifier === 'ricochet' ? 2 : 0) + (pm.extraBounces || 0),
          hitIds: new Set(),
          life: ev.physics.projRange / pSpd,
        });
      }
    } else if (s.type === 'dash') {
      const fx = s.fxStyle || '';
      const dashCol = s.chroma ? resolveChromaColor(s.chroma, s.color, st.elapsed, 0) : s.color;
      if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 750)) {
        if (fx === 'instant_tp') audio.playTeleport(segStep - 1);
        else if (fx === 'log_bomb') audio.playLogSub();
        else if (fx === 'thunder_iaido') audio.playThunderDash();
        else if (fx === 'serious_punch') audio.playSeriousPunch();
        else if (fx === 'street_drift') audio.playDrift(segStep - 1);
        else if (s.hasDamage) audio.playDashSlash();
        else audio.playDash();
      }
      const sx = fighter.x;
      const sy = fighter.y;

      // Dash Modifier: dropBomb leaves a 0.75s timed blast charge (or Ninja Wooden Log Bomb!) at origin
      if (s.modifier === 'dropBomb') {
        if (fx === 'log_bomb') {
          st.effects.push({ kind: 'smoke_puff', x: sx, y: sy, life: 0.36, maxLife: 0.36 });
          st.floatTexts.push({ x: sx, y: sy - 30, text: 'POOF!', bg: '#FFFFFF', size: 13, isComicPop: true, tilt: -0.1, life: 0.55, maxLife: 0.55 });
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
          ownerId: fighter.id,
          owner: fighter,
          sx,
          sy,
          tx: sx,
          ty: sy,
          radius: 78,
          damage: Math.max(28, Math.round(s.damage * 0.95)),
          knockback: 150,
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

      const totalDashDist = ev.physics.dashDist * (fighter.perkMods?.dashDistMul || 1);
      let ex = sx;
      let ey = sy;
      if (fx === 'instant_tp') {
        const tpPos = computePhaseTeleportTarget(
          sx,
          sy,
          angle,
          totalDashDist,
          fighter.radius,
          WORLD_W,
          WORLD_H,
          (px, py, pr) => this.collidesAnyObstacle(px, py, pr),
        );
        ex = tpPos.x;
        ey = tpPos.y;
      } else {
        const steps = 14;
        const stepDist = totalDashDist / steps;
        for (let k = 1; k <= steps; k++) {
          const nx = clamp(ex + Math.cos(angle) * stepDist, fighter.radius + 12, WORLD_W - fighter.radius - 12);
          const ny = clamp(ey + Math.sin(angle) * stepDist, fighter.radius + 12, WORLD_H - fighter.radius - 12);
          if (this.collidesAnyObstacle(nx, ny, fighter.radius)) break;
          ex = nx;
          ey = ny;
        }
      }

      if (!s.hasDamage) fighter.dodgeInvuln = Math.max(fighter.dodgeInvuln, 0.16);

      if (fx === 'skate_slide') {
        st.decoys.push({
          ownerId: fighter.id,
          x: sx,
          y: sy,
          angle,
          radius: fighter.radius,
          avatar: fighter.avatar,
          color: s.color,
          chroma: s.chroma,
          life: 1.4,
          maxLife: 1.4,
        });
      }

      if (fx === 'instant_tp') {
        st.afterimages.push({ x: sx, y: sy, angle, pure: true, chroma: s.chroma, segIdx: segStep, life: 0.34, maxLife: 0.34 });
        startDashMotion(fighter, sx, sy, ex, ey, { instant: true, fxStyle: fx, chroma: s.chroma });
        if (fighter.isPlayer) applyCameraKick(st, angle, 3.6);
        st.effects.push({ kind: 'instant_tp', sx, sy, ex, ey, color: s.color, chroma: s.chroma, life: 0.32, maxLife: 0.32 });
        st.floatTexts.push({ x: ex, y: ey - 32, text: segStep >= 3 ? '穿牆瞬移 ×3!!' : '穿牆瞬移!!', bg: COMIC_PALETTE.yellow, size: 13, isComicPop: true, tilt: -0.08, life: 0.45, maxLife: 0.45 });
      } else {
        const curveAmp = fx === 'street_drift' ? (segStep % 2 === 0 ? -1 : 1) * (10 + segStep * 3.5) : 0;
        spawnDashSkids(st.decals, sx, sy, ex, ey, curveAmp);
        startDashMotion(fighter, sx, sy, ex, ey, {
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
              life: 0.3,
              maxLife: 0.3,
            });
            if (fx === 'street_drift') {
              this.spawnShards(gx, gy, idx % 2 === 0 ? '#FFE600' : dashCol, segStep >= 3 ? 4 : 2, 160);
            }
          },
        });
        if (fighter.isPlayer) applyCameraKick(st, angle, fx === 'serious_punch' ? 6.5 : fx === 'street_drift' && segStep >= 4 ? 5.5 : 4.0);

        if (fx === 'serious_punch') {
          st.effects.push({ kind: 'serious_punch', sx, sy, ex, ey, color: s.color, chroma: s.chroma, life: 0.42, maxLife: 0.42 });
          st.scorchMarks.push({ x: (sx + ex) * 0.5, y: (sy + ey) * 0.5, r: Math.max(48, ev.physics.dashDist * 0.35), seed: 1.2, fxStyle: 'table_flip', life: 3.2, maxLife: 3.2 });
          if (fighter.isPlayer) st.shake = Math.min(5.5, st.shake + 3);
          else if (this.isNearPlayer(ex, ey, 650)) st.shake = Math.min(4.5, st.shake + 1.8);
          st.floatTexts.push({ x: ex, y: ey - 42, text: '認真一拳!!', bg: '#FF3B30', size: 16, isComicPop: true, tilt: -0.1, life: 0.75, maxLife: 0.75 });
        } else if (fx === 'thunder_iaido') {
          st.effects.push({ kind: 'thunder_dash', sx, sy, ex, ey, color: s.color, chroma: s.chroma, iaidoBurst: true, life: 0.42, maxLife: 0.42 });
        } else {
          if (fx === 'razor_dash') fighter.razorFlip = -(fighter.razorFlip || 1);
          if (fighter.isPlayer && fx === 'street_drift' && segStep >= 3) {
            st.driftSpeedlineTimer = segStep >= 4 ? 0.38 : 0.24;
            st.driftSpeedlineColor = dashCol;
          }
          if (fx === 'street_drift' && segStep >= 4) {
            st.oilSlicks.push({ ownerId: fighter.id, x: ex, y: ey, radius: 74, life: 3.2, maxLife: 3.2 });
            st.effects.push({ kind: 'shield_wave', x: ex, y: ey, r: 95, color: COMIC_PALETTE.yellow, chroma: s.chroma, life: 0.34, maxLife: 0.34 });
            for (const t of st.fighters) {
              if (!t.alive || t.id === fighter.id) continue;
              if (Math.hypot(t.x - ex, t.y - ey) <= 95 + t.radius && !hasSuperArmor(t)) {
                const ka = Math.atan2(t.y - ey, t.x - ex);
                t.kbVx += Math.cos(ka) * 195;
                t.kbVy += Math.sin(ka) * 195;
              }
            }
            st.floatTexts.push({ x: ex, y: ey - 38, text: 'DRIFT ×4 甩尾油漬!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
          }
          st.effects.push({ kind: 'dash', sx, sy, ex, ey, width: s.hasDamage ? ev.physics.dashWidth : 10, color: s.color, chroma: s.chroma, fxStyle: fx, flipDir: fighter.razorFlip || 1, segStep, pure: !s.hasDamage, life: 0.3, maxLife: 0.3 });
        }
      }

      if (s.hasDamage) {
        const vx = ex - sx;
        const vy = ey - sy;
        const lenSq = vx * vx + vy * vy || 1;
        let hitAnyFighter = false;
        for (const target of st.fighters) {
          if (!target.alive || target.id === fighter.id) continue;
          const t = clamp(((target.x - sx) * vx + (target.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(target.x - (sx + vx * t), target.y - (sy + vy * t)) <= ev.physics.dashWidth + target.radius) {
            if (fx === 'razor_dash') {
              st.effects.push({ kind: 'cross_slash', x: target.x, y: target.y, size: 34, color: s.color, chroma: s.chroma, life: 0.32, maxLife: 0.32 });
              this.spawnShards(target.x, target.y, '#FFFFFF', 6, 175);
            }
            if (s.modifier === 'iaido') {
              this.applyDamage(fighter, target, Math.max(8, Math.round(s.damage * 0.55)), ev.physics.knockback * 0.4, angle, s.color, 'dash');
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
              this.applyDamage(fighter, target, s.damage, ev.physics.knockback, angle, s.color, 'dash');
            }
            hitAnyFighter = true;
          }
        }
        if (hitAnyFighter && s.modifier === 'hitReset') {
          for (let sl = 0; sl < SKILL_SLOT_COUNT; sl++) {
            if (fighter.skillEvals[sl]?.skill === s) {
              fighter.cooldowns[sl] *= 0.6;
              if (fighter.charges[sl] < fighter.maxCharges[sl]) fighter.charges[sl] += 1;
            }
          }
          st.floatTexts.push({ x: fighter.x, y: fighter.y - 34, text: 'RESET!', bg: COMIC_PALETTE.cyan, size: 13, isComicPop: true, tilt: -0.08, life: 0.55, maxLife: 0.55 });
        }
        for (const m of st.minions) {
          if (m.ownerId === fighter.id || m.hp <= 0) continue;
          const t = clamp(((m.x - sx) * vx + (m.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(m.x - (sx + vx * t), m.y - (sy + vy * t)) <= ev.physics.dashWidth + m.radius) {
            this.damageMinion(m, s.damage, s.color);
          }
        }
        for (const b of st.barrels || []) {
          if (!b.alive) continue;
          const t = clamp(((b.x - sx) * vx + (b.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(b.x - (sx + vx * t), b.y - (sy + vy * t)) <= ev.physics.dashWidth + b.radius) {
            this.damageBarrel(b, s.damage, fighter);
          }
        }
      }
    } else if (s.type === 'shield') {
      if (s.fxStyle === 'riot_wall') {
        if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 750)) audio.playWallDeploy();
        triggerShieldPop(fighter);
        const wall = createRiotWallEntity(Date.now() + Math.random(), fighter.id, fighter.x, fighter.y, angle, ev.physics.shieldAmount, ev.physics.shieldDuration, s.color, s.chroma || '');
        st.riotWalls = (st.riotWalls || []).filter((w) => w.ownerId !== fighter.id);
        st.riotWalls.push(wall);
        fighter.shieldHp = Math.max(fighter.shieldHp, Math.round(ev.physics.shieldAmount * 0.4));
        fighter.shieldTimer = Math.max(fighter.shieldTimer, ev.physics.shieldDuration * 0.75);
        fighter.shieldModifier = s.modifier || 'none';
        fighter.shieldFxStyle = 'riot_wall';
        fighter.shieldChroma = s.chroma || null;
        this.spawnShards(wall.x, wall.y, s.color, 10, 165);
        st.floatTexts.push({ x: wall.x, y: wall.y - 34, text: '防爆牆部署!!', bg: '#1D5BFF', size: 14, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
        if (s.modifier === 'timeStop') {
          if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 850)) audio.playTimeStop();
          st.timeStops.push({ ownerId: fighter.id, x: fighter.x, y: fighter.y, radius: Math.max(165, ev.physics.shieldPulseRadius * 1.65), life: 1.4, maxLife: 1.4 });
          st.floatTexts.push({ x: fighter.x, y: fighter.y - 42, text: 'THE WORLD!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
        }
        return;
      }
      if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 750)) audio.playShieldUp();
      triggerShieldPop(fighter);
      fighter.shieldHp = ev.physics.shieldAmount;
      fighter.shieldTimer = ev.physics.shieldDuration;
      fighter.shieldModifier = s.modifier || 'none';
      fighter.shieldFxStyle = s.fxStyle || '';
      fighter.shieldChroma = s.chroma || null;
      if (s.fxStyle === 'boombox_barrier') fighter.bassPulseTimer = 0.65;
      if (s.fxStyle === 'thunder_aura') fighter.thunderRamCds = new Map();
      const r = ev.physics.shieldPulseRadius;
      st.effects.push({ kind: 'shield_wave', x: fighter.x, y: fighter.y, r, color: s.color, chroma: s.chroma, life: 0.34, maxLife: 0.34 });
      this.spawnShards(fighter.x, fighter.y, s.color, 12, 180);
      if (s.fxStyle === 'infinity_barrier') {
        st.floatTexts.push({ x: fighter.x, y: fighter.y - 40, text: '無下限!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
      } else if (s.fxStyle === 'thunder_aura') {
        st.floatTexts.push({ x: fighter.x, y: fighter.y - 40, text: '雷電衝撞!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.7, maxLife: 0.7 });
      } else if (s.fxStyle === 'hero_cape') {
        st.floatTexts.push({ x: fighter.x, y: fighter.y - 40, text: '霸體免控!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
      } else if (s.fxStyle === 'boombox_barrier') {
        st.floatTexts.push({ x: fighter.x, y: fighter.y - 40, text: '電音震波!!', bg: COMIC_PALETTE.cyan, size: 14, isComicPop: true, tilt: -0.08, life: 0.7, maxLife: 0.7 });
      }
      if (s.modifier === 'timeStop') {
        if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 850)) audio.playTimeStop();
        st.timeStops.push({ ownerId: fighter.id, x: fighter.x, y: fighter.y, radius: Math.max(165, r * 1.65), life: 1.4, maxLife: 1.4 });
        st.floatTexts.push({ x: fighter.x, y: fighter.y - 42, text: 'THE WORLD!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
      }

      for (const target of st.fighters) {
        if (!target.alive || target.id === fighter.id) continue;
        if (Math.hypot(target.x - fighter.x, target.y - fighter.y) <= r + target.radius) {
          const kbA = Math.atan2(target.y - fighter.y, target.x - fighter.x);
          if (s.hasDamage) this.applyDamage(fighter, target, s.damage, ev.physics.knockback, kbA, s.color, 'shield');
          else if (!hasSuperArmor(target)) {
            const kbEff = ev.physics.knockback * (1 - target.knockbackResist);
            target.kbVx += Math.cos(kbA) * kbEff;
            target.kbVy += Math.sin(kbA) * kbEff;
          }
        }
      }
      for (const m of st.minions) {
        if (m.ownerId === fighter.id || m.hp <= 0) continue;
        if (Math.hypot(m.x - fighter.x, m.y - fighter.y) <= r + m.radius && s.hasDamage) {
          this.damageMinion(m, s.damage, s.color);
        }
      }
    } else if (s.type === 'summon') {
      if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 750)) {
        audio.playSummon();
        audio.playSummonPop();
      }
      const cnt = ev.physics.summonCount;
      const cap = ev.physics.maxActiveMinions;
      const isShadowClone = s.fxStyle === 'shadow_clone';
      if (isShadowClone) {
        st.effects.push({ kind: 'smoke_puff', x: fighter.x, y: fighter.y, life: 0.36, maxLife: 0.36 });
      }
      const randRingOff = Math.random() * Math.PI * 2;
      for (let i = 0; i < cnt; i++) {
        const owned = st.minions.filter((m) => m.ownerId === fighter.id && m.hp > 0);
        if (owned.length >= cap) {
          const idx = st.minions.indexOf(owned[0]);
          if (idx >= 0) st.minions.splice(idx, 1);
        }
        const a = isShadowClone
          ? randRingOff + (Math.PI * 2 * i) / Math.max(1, cnt)
          : angle + (i - (cnt - 1) / 2) * 0.65;
        const spawnR = isShadowClone ? fighter.radius + 34 : fighter.radius + 26;
        const mx = clamp(fighter.x + Math.cos(a) * spawnR, 28, WORLD_W - 28);
        const my = clamp(fighter.y + Math.sin(a) * spawnR, 28, WORLD_H - 28);
        st.effects.push({ kind: 'smoke_puff', x: mx, y: my, life: 0.34, maxLife: 0.34 });
        st.minions.push({
          ownerId: fighter.id,
          owner: fighter,
          ownerName: fighter.name,
          isEnemy: !fighter.isPlayer,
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
          packIdx: i,
          cloneStrafeDir: i % 2 === 0 ? 1 : -1,
          cloneMoveAngle: a,
          cloneMoveTimer: 0.15 + i * 0.08,
          walkPhase: Math.random() * 6,
          color: s.color,
          chroma: s.chroma,
          visualModel: s.visualModel,
          customPolygon: s.customPolygon,
          modifier: s.modifier || 'none',
          fxStyle: s.fxStyle || '',
          punchAnim: 0,
          flash: 0,
        });
      }
      if (s.fxStyle === 'stand_spirit') {
        st.floatTexts.push({ x: fighter.x, y: fighter.y - 42, text: '白金替身!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.08, life: 0.8, maxLife: 0.8 });
      } else if (s.fxStyle === 'shadow_clone') {
        st.floatTexts.push({ x: fighter.x, y: fighter.y - 42, text: '影分身之術!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
      }
      st.effects.push({ kind: 'shield_wave', x: fighter.x, y: fighter.y, r: 46, color: s.color, life: 0.28, maxLife: 0.28 });
    } else if (s.type === 'melee') {
      // Bots & instant melee triggers use the unified 3-stage melee strike system!
      let slotIdx = 0;
      for (let sl = 0; sl < SKILL_SLOT_COUNT; sl++) {
        if (fighter.skillEvals?.[sl]?.skill === s) { slotIdx = sl; break; }
      }
      executeMeleeStrike(fighter, slotIdx, ev, angle, { isCharged: false, chargeRatio: 0 }, {
        ...this.getArenaMeleeHooks(fighter),
        onConsumeCooldown: () => {}, // already consumed in tryCastSkill
      });
    } else if (s.type === 'tether') {
      const pm = fighter.perkMods || {};
      if (fighter.isPlayer || this.isNearPlayer(fighter.x, fighter.y, 850)) {
        if (s.fxStyle === 'shadow_bind') audio.playShadowBind();
        else audio.playChainFire();
      }
      applyTetherCastMotion(fighter, angle);
      this.setFighterExpr(fighter, 'attack', 0.25);
      const tSpd = ev.physics.tetherSpeed * (pm.projSpeedMul || 1);
      st.tethers.push({
        ownerId: fighter.id,
        owner: fighter,
        sx: fighter.x,
        sy: fighter.y,
        x: fighter.x + Math.cos(angle) * (fighter.radius + 8),
        y: fighter.y + Math.sin(angle) * (fighter.radius + 8),
        vx: Math.cos(angle) * tSpd,
        vy: Math.sin(angle) * tSpd,
        angle,
        radius: Math.round(ev.physics.tetherHookRadius * (pm.sizeMul || 1)),
        damage: ev.physics.tetherDamage,
        pullRatio: ev.physics.tetherPullRatio,
        bindDuration: ev.physics.tetherBindDuration,
        color: s.color,
        chroma: s.chroma,
        modifier: s.modifier || 'none',
        fxStyle: s.fxStyle || '',
        life: ev.physics.tetherRange / tSpd,
      });
    }
  }

  damageMinion(minion, amount, color) {
    minion.hp -= amount;
    minion.flash = 0.1;
    this.spawnShards(minion.x, minion.y, color, 6, 140);
    this.state.floatTexts.push({ x: minion.x, y: minion.y - minion.radius - 8, text: `-${Math.round(amount)}`, color: COMIC_PALETTE.white, size: 14, tilt: -0.08, life: 0.6, maxLife: 0.6 });
  }

  damageBarrel(barrel, amount, attacker) {
    if (!barrel.alive) return;
    barrel.hp -= amount;
    barrel.flash = 0.1;
    if (barrel.hp <= 0) {
      this.detonateBarrel(barrel, attacker);
    }
  }

  detonateBarrel(barrel, attacker) {
    if (!barrel.alive) return;
    const st = this.state;
    barrel.alive = false;
    barrel.respawnTimer = 18;
    const blastR = 105;
    audio.playBarrelBoom();
    if (attacker?.isPlayer || this.isNearPlayer(barrel.x, barrel.y, 680)) {
      st.shake = Math.min(5.5, st.shake + (attacker?.isPlayer ? 3 : 1.8));
    }
    const seed = Math.random() * 6;
    st.effects.push({ kind: 'starburst', x: barrel.x, y: barrel.y, r: blastR, color: '#FF3B30', seed, life: 0.42, maxLife: 0.42 });
    st.scorchMarks.push({ x: barrel.x, y: barrel.y, r: blastR * 0.85, seed, life: 3.0, maxLife: 3.0 });
    spawnBlastCrater(st.decals, barrel.x, barrel.y, blastR, '#FF3B30');
    this.spawnShards(barrel.x, barrel.y, '#FF3B30', 18, 260);
    st.floatTexts.push({ x: barrel.x, y: barrel.y - 26, text: 'BOOM!', bg: COMIC_PALETTE.yellow, size: 16, isComicPop: true, tilt: -0.08, life: 0.72, maxLife: 0.72 });

    for (const target of st.fighters) {
      if (!target.alive) continue;
      if (Math.hypot(target.x - barrel.x, target.y - barrel.y) <= blastR + target.radius) {
        const a = Math.atan2(target.y - barrel.y, target.x - barrel.x);
        this.applyDamage(attacker || null, target, 42, 230, a, '#FF3B30', 'aoe');
      }
    }
    for (const other of st.barrels || []) {
      if (!other.alive || other.id === barrel.id) continue;
      if (Math.hypot(other.x - barrel.x, other.y - barrel.y) <= blastR + other.radius) {
        this.detonateBarrel(other, attacker);
      }
    }
  }

  applyDamage(attacker, target, amount, knockback, angle, color, sourceType = null) {
    if (!target.alive) return;
    if ((target.spawnInvuln || 0) > 0) {
      this.state.floatTexts.push({ x: target.x, y: target.y - target.radius - 12, text: '無敵保護!', bg: COMIC_PALETTE.yellow, size: 12, isComicPop: true, tilt: -0.08, life: 0.48, maxLife: 0.48 });
      return;
    }
    if (attacker && target.dodgeInvuln > 0) {
      this.state.floatTexts.push({ x: target.x, y: target.y - target.radius - 12, text: 'DODGE!', bg: COMIC_PALETTE.cyan, size: 12, isComicPop: true, tilt: -0.1, life: 0.55, maxLife: 0.55 });
      return;
    }

    const st = this.state;
    let totalAmount = amount * (attacker?.awakenTimer > 0 ? attacker.awakenDmgMul || 1.25 : 1) * (attacker?.perkMods?.dmgMul || 1);
    // 3-Skill Combo Reaction (COMBO!! +16 with 2.5s per-target internal CD for readable pacing)
    if (attacker && sourceType && target.markTimer > 0 && (target.comboLockTimer || 0) <= 0 && target.markType && target.markType !== sourceType) {
      totalAmount += 16;
      target.markTimer = 0;
      target.markType = null;
      target.comboLockTimer = 2.5;
      attacker.combos = (attacker.combos || 0) + 1;
      audio.playCombo();
      this.spawnShards(target.x, target.y, COMIC_PALETTE.yellow, 14, 220);
      st.floatTexts.push({
        x: target.x - 10,
        y: target.y - target.radius - 42,
        text: 'COMBO!! +16',
        bg: COMIC_PALETTE.yellow,
        size: 15,
        isComicPop: true,
        tilt: -0.1,
        life: 0.78,
        maxLife: 0.78,
      });
    } else if (attacker && sourceType && (target.comboLockTimer || 0) <= 0 && (sourceType === 'projectile' || sourceType === 'aoe' || sourceType === 'summon')) {
      target.markTimer = 4.0;
      target.markType = sourceType;
    }

    target.timeSinceHit = 0;
    target.flash = 0.11;
    target.squashX = 1.24;
    target.squashY = 1.24;

    let remainingDmg = totalAmount;
    if (target.shieldHp > 0 && attacker) {
      const absorbed = Math.min(target.shieldHp, remainingDmg);
      target.shieldHp -= absorbed;
      remainingDmg -= absorbed;
      if (absorbed > 0) {
        const hitRimA = Math.atan2(attacker.y - target.y, attacker.x - target.x);
        triggerShieldHitFlash(target, hitRimA);
        if (target.isPlayer || attacker.isPlayer) audio.playShieldBlock();
        this.spawnShards(target.x + Math.cos(hitRimA) * (target.radius + 10), target.y + Math.sin(hitRimA) * (target.radius + 10), '#FFFFFF', 6, 170);
      }
      if (absorbed > 0 && remainingDmg <= 0) {
        this.setFighterExpr(target, 'victory', 0.8);
      }
    }
    target.hp -= remainingDmg;
    if (remainingDmg > 0) {
      this.setFighterExpr(target, 'hit', 0.3);
    }

    if (!hasSuperArmor(target)) {
      const kbEff = knockback * (1 - target.knockbackResist);
      target.kbVx += Math.cos(angle) * kbEff;
      target.kbVy += Math.sin(angle) * kbEff;
    }

    if (attacker) {
      attacker.damageDealt += totalAmount;
      if (attacker.alive && remainingDmg > 0 && attacker.perkMods?.lifesteal > 0) {
        const healAmt = Math.max(1, Math.round(remainingDmg * attacker.perkMods.lifesteal));
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmt);
        st.floatTexts.push({ x: attacker.x, y: attacker.y - 34, text: `+${healAmt}`, color: COMIC_PALETTE.lime, size: 13, tilt: 0, life: 0.55, maxLife: 0.55 });
      }
    }

    // ROUNDS Perk: Golden Clutch (first time dropping <= 25% HP -> 1.2s invulnerable burst!)
    if (target.hp > 0 && target.perkMods?.goldenClutch && !target.clutchUsed && target.hp / target.maxHp <= 0.25) {
      target.clutchUsed = true;
      target.dodgeInvuln = Math.max(target.dodgeInvuln, 1.2);
      audio.playUltAwaken();
      st.effects.push({ kind: 'shield_wave', x: target.x, y: target.y, r: 120, color: COMIC_PALETTE.yellow, life: 0.45, maxLife: 0.45 });
      st.floatTexts.push({ x: target.x, y: target.y - 44, text: '殘血金身!!', bg: COMIC_PALETTE.yellow, size: 16, isComicPop: true, tilt: -0.08, life: 0.9, maxLife: 0.9 });
      for (const other of st.fighters) {
        if (!other.alive || other.id === target.id) continue;
        if (Math.hypot(other.x - target.x, other.y - target.y) <= 135) {
          const ka = Math.atan2(other.y - target.y, other.x - target.x);
          other.kbVx += Math.cos(ka) * 280;
          other.kbVy += Math.sin(ka) * 280;
        }
      }
    }

    // ROUNDS Perk: Bomb Revenge (every 95 damage taken drops a free 50-dmg grenade!)
    if (target.hp > 0 && target.perkMods?.bombRevenge && remainingDmg > 0) {
      target.revengeDamageAccum = (target.revengeDamageAccum || 0) + remainingDmg;
      if (target.revengeDamageAccum >= 95) {
        target.revengeDamageAccum -= 95;
        audio.playGrenadeThrow();
        st.grenades.push({
          ownerId: target.id,
          owner: target,
          sx: target.x,
          sy: target.y,
          tx: target.x,
          ty: target.y,
          radius: 86,
          damage: 50,
          knockback: 180,
          timer: 0.72,
          duration: 0.72,
          color: '#FF6B00',
          visualModel: 'grenade',
          customPolygon: null,
          modifier: 'none',
          fxStyle: '',
          isClusterChild: true,
        });
        st.floatTexts.push({ x: target.x, y: target.y - 36, text: '反咬掉雷!!', bg: '#FF6B00', size: 13, isComicPop: true, tilt: 0.08, life: 0.7, maxLife: 0.7 });
      }
    }

    if (attacker && attacker.skillStats) {
      let sIdx = attacker.lastCastSlot ?? 0;
      if (sourceType && attacker.skillEvals) {
        const matched = attacker.skillEvals.findIndex((ev) => ev?.skill?.type === sourceType);
        if (matched !== -1) sIdx = matched;
      }
      const stat = attacker.skillStats[sIdx];
      if (stat) {
        stat.damage += totalAmount;
        stat.maxHit = Math.max(stat.maxHit, Math.round(totalAmount));
        if (target.hp <= 0 && attacker.id !== target.id) stat.kills += 1;
      }
    }

    let playerComboCount = 1;
    if (attacker?.isPlayer && !target.isPlayer && totalAmount > 0) {
      playerComboCount = this.addPlayerCombo();
    }

    if (target.isPlayer || attacker?.isPlayer) {
      audio.playHit(totalAmount, attacker?.isPlayer ? playerComboCount : 1);
      // Gentle micro-shake on heavy impacts (>= 42 dmg) whether dealing or taking damage
      if (totalAmount >= 42) {
        st.shake = Math.min(5, st.shake + (attacker?.isPlayer ? 1.8 : 1.3));
        this.triggerComicImpact(remainingDmg, angle, target.hp <= 0);
      }
    }

    st.floatTexts.push({
      x: target.x + (Math.random() - 0.5) * 20,
      y: target.y - target.radius - 10,
      text: remainingDmg <= 0 ? '護盾!' : `-${Math.round(remainingDmg)}`,
      color: remainingDmg <= 0 ? COMIC_PALETTE.cyan : totalAmount >= 45 ? COMIC_PALETTE.yellow : COMIC_PALETTE.white,
      size: totalAmount >= 45 ? 24 : 18,
      tilt: (Math.random() - 0.5) * 0.16,
      life: 0.8,
      maxLife: 0.8,
    });

    if (remainingDmg >= 42 && target.hp > 0) {
      st.floatTexts.push({
        x: target.x + 28,
        y: target.y - target.radius - 28,
        text: remainingDmg >= 55 ? 'BAM!' : 'ZAP!',
        bg: remainingDmg >= 55 ? COMIC_PALETTE.pink : COMIC_PALETTE.lime,
        size: 13,
        isComicPop: true,
        tilt: 0.12,
        life: 0.55,
        maxLife: 0.55,
      });
    }

    this.spawnShards(target.x, target.y, color, 8, 180);

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      if (target.isPlayer && attacker && !attacker.isPlayer) {
        this.lastKillerFighter = attacker;
      }
      const koWord = attacker?.isPlayer ? getSelectedKoWord() : 'K.O.!';
      this.spawnShards(target.x, target.y, COMIC_PALETTE.yellow, 24, 280);
      st.effects.push({ kind: 'starburst', x: target.x, y: target.y, r: target.radius * 3.0, color: target.accent, seed: 1.5, life: 0.45, maxLife: 0.45 });
      st.floatTexts.push({ x: target.x, y: target.y - target.radius - 32, text: koWord, bg: COMIC_PALETTE.yellow, size: 18, isComicPop: true, tilt: -0.1, life: 0.9, maxLife: 0.9 });
      audio.playKill();
      if (attacker?.isPlayer || target.isPlayer || this.isNearPlayer(target.x, target.y, 700)) {
        st.shake = Math.min(6, st.shake + (attacker?.isPlayer || target.isPlayer ? 3.5 : 1.8));
      }

      if (attacker && attacker.id !== target.id) {
        attacker.kills += 1;
        const killEnergy = attacker.ultEval?.physics?.energyOnKill || 40;
        const prevE = attacker.ultEnergy || 0;
        attacker.ultEnergy = Math.min(100, prevE + killEnergy);
        if (attacker.isPlayer) {
          st.floatTexts.push({ x: attacker.x, y: attacker.y - 46, text: `+${killEnergy}% 大招!`, bg: COMIC_PALETTE.cyan, size: 13, isComicPop: true, tilt: -0.06, life: 0.85, maxLife: 0.85 });
          if (prevE < 100 && attacker.ultEnergy >= 100 && !attacker.ultReadyPlayed) {
            attacker.ultReadyPlayed = true;
            audio.playUltReady();
          }
        }
        this.setFighterExpr(attacker, 'victory', 0.8);
        const kQuip = KILL_QUIPS[Math.floor(Math.random() * KILL_QUIPS.length)];
        st.killFeed.unshift({ text: `${attacker.name} ${kQuip} ${target.name}`, life: 4.0 });
      } else {
        st.killFeed.unshift({ text: `${target.name} 毒圈陣亡`, life: 4.0 });
      }
      if (st.killFeed.length > 3) st.killFeed.pop();

      if (st.koth?.enabled) {
        // KOTH Mode: 3.0s Respawn instead of permanent elimination!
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
        if (st.killFeed[0]) st.killFeed[0].text += ' · 3s復活';
      } else {
        this.checkMatchEnd(target.x, target.y, koWord);
      }
    }
  }

  pickSafeRespawnPoint(fighter) {
    const st = this.state;
    const pool = st.respawnPoints?.length
      ? st.respawnPoints
      : [
          { x: 210, y: WORLD_H / 2 },
          { x: WORLD_W - 210, y: WORLD_H / 2 },
          { x: 230, y: 205 },
          { x: WORLD_W - 230, y: 835 },
        ];
    const enemies = st.fighters.filter((e) => e.alive && e.id !== fighter.id);
    let best = pool[0];
    let bestScore = -1;
    for (const pt of pool) {
      let minDist = 9999;
      for (const e of enemies) {
        minDist = Math.min(minDist, Math.hypot(e.x - pt.x, e.y - pt.y));
      }
      const jitter = Math.random() * 40;
      if (minDist + jitter > bestScore) {
        bestScore = minDist + jitter;
        best = pt;
      }
    }
    return best;
  }

  respawnFighter(f) {
    const st = this.state;
    const pt = this.pickSafeRespawnPoint(f);
    f.x = pt.x;
    f.y = pt.y;
    f.vx = 0;
    f.vy = 0;
    f.kbVx = 0;
    f.kbVy = 0;
    f.alive = true;
    f.hp = f.maxHp;
    f.shieldHp = f.perkMods?.startShield || 0;
    f.shieldTimer = f.shieldHp > 0 ? 99 : 0;
    f.respawnTimer = 0;
    f.spawnInvuln = 1.6;
    f.dodgeInvuln = 0;
    f.castLock = 0;
    f.flash = 0.16;
    f.clutchUsed = false;
    f.zoneTickAccum = 0;
    f.cooldowns = [0, 0, 0];
    f.comboTimers = [0, 0, 0];
    f.segDelays = [0, 0, 0];
    f.charges = [...f.maxCharges];
    this.resolveObstacleCollision(f);
    if (f.isPlayer || this.isNearPlayer(f.x, f.y, 850)) audio.playShieldUp();
    st.effects.push({ kind: 'shield_wave', x: f.x, y: f.y, r: f.radius * 2.6, color: COMIC_PALETTE.lime, life: 0.36, maxLife: 0.36 });
    st.floatTexts.push({ x: f.x, y: f.y - 36, text: 'RESPAWN!', bg: COMIC_PALETTE.lime, size: 15, isComicPop: true, tilt: -0.06, life: 0.85, maxLife: 0.85 });
  }

  checkMatchEnd(koX, koY, koWord = 'K.O.!') {
    const st = this.state;
    if (st.matchOver) return;
    const aliveList = st.fighters.filter((f) => f.alive);

    const playerLost = !st.player.alive;
    const playerWon = aliveList.length === 1 && aliveList[0].isPlayer;
    if (!playerLost && !playerWon) return;

    this.finishMatch(playerWon, playerWon ? 1 : aliveList.length + 1);
  }

  launchNextBo3Round() {
    if (!this.bo3 || !this.lastMatchConfig) return;
    if (!this.bo3.pickedThisRound && this.bo3.pendingChoices?.length) {
      this.bo3.p1Perks.push(this.bo3.pendingChoices[0].id);
      this.bo3.pickedThisRound = true;
    }
    this.bo3.pendingChoices = null;
    this.clearBo3Timer();
    this.bo3Overlay?.classList.add('hidden');
    this.bo3.round += 1;
    this.startMatch(this.lastPlayerBuild, '1v1', this.lastMatchConfig.options, this.bo3);
  }

  openBo3Intermission(roundWon) {
    const st = this.state;
    st.matchOver = true;
    if (roundWon) audio.playVictory();
    else audio.playDefeat();

    if (this.hud.bo3Banner) {
      this.hud.bo3Banner.textContent = roundWon ? `ROUND ${this.bo3.round} 勝！` : `ROUND ${this.bo3.round} 敗！`;
      this.hud.bo3Banner.classList.toggle('defeat', !roundWon);
    }
    if (this.hud.bo3Score) this.hud.bo3Score.textContent = `${this.bo3.p1Wins} - ${this.bo3.p2Wins}`;

    // 《ROUNDS》 Comeback Perk Draft for the Round Loser!
    if (this.hud.bo3PerkGrid && this.hud.bo3PerkTitle) {
      this.hud.bo3PerkGrid.innerHTML = '';
      if (!roundWon) {
        // Player lost this round -> Player picks 1 of 3 Comic Perk Cards!
        const choices = rollThreePerks(this.bo3.p1Perks || []);
        this.bo3.pendingChoices = choices;
        this.bo3.pickedThisRound = false;
        this.hud.bo3PerkTitle.innerHTML = `${iconHtml('spark', 15)} 敗方逆轉抽卡！從 3 張漫畫強化卡選 1 張永久疊加至本場 BO3：`;
        choices.forEach((perk) => {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'perk-card';
          card.dataset.perkId = perk.id;
          card.innerHTML = `
            <div class="perk-card-stripe" style="background:${perk.color}"></div>
            <div class="perk-card-top">
              <span class="perk-card-icon">${iconHtml(perk.icon, 20)}</span>
              <span class="perk-card-tag">${perk.tag}</span>
            </div>
            <strong>${perk.name}</strong>
            <p>${perk.desc}</p>
            <span class="perk-picked-pill hidden">${iconHtml('check', 12)} 已選取</span>
          `;
          card.addEventListener('click', () => {
            audio.playSlotRoll();
            if (this.bo3.pickedThisRound) {
              this.bo3.p1Perks.pop();
            }
            this.bo3.p1Perks.push(perk.id);
            this.bo3.pickedThisRound = true;
            this.hud.bo3PerkGrid.querySelectorAll('.perk-card').forEach((c) => {
              const sel = c.dataset.perkId === perk.id;
              c.classList.toggle('selected', sel);
              c.querySelector('.perk-picked-pill')?.classList.toggle('hidden', !sel);
            });
          });
          this.hud.bo3PerkGrid.appendChild(card);
        });
      } else {
        // AI Bot lost this round -> Bot auto-drafts 1 of 3 perks, warn player so they can counter!
        const botChoices = rollThreePerks(this.bo3.p2Perks || []);
        const picked = botChoices[0];
        this.bo3.p2Perks.push(picked.id);
        this.bo3.pendingChoices = null;
        this.bo3.pickedThisRound = true;
        this.hud.bo3PerkTitle.innerHTML = `${iconHtml('warn', 15)} 敗方逆轉機制觸發：對手剛抽中 1 張漫畫強化卡！`;
        this.hud.bo3PerkGrid.innerHTML = `
          <div class="bo3-rival-perk-alert">
            <span class="perk-card-icon">${iconHtml(picked.icon, 22)}</span>
            <div>
              <strong>對手獲得強化卡：【${picked.name}】(${picked.tag})</strong>
              <p>${picked.desc} — 建議立刻點下方「開啟技能庫反制換技」！</p>
            </div>
          </div>
        `;
      }
    }

    this.renderBuildCompareCards(this.lastPlayerBuild, this.bo3.rivalBuild, '對手剛才的配點（立即反制！）', this.hud.bo3CompareGrid);

    this.bo3Remaining = 15;
    if (this.hud.bo3Timer) this.hud.bo3Timer.textContent = `${this.bo3Remaining}s`;
    this.bo3Overlay?.classList.remove('hidden');

    this.clearBo3Timer();
    this.bo3CountdownInterval = setInterval(() => {
      this.bo3Remaining -= 1;
      if (this.hud.bo3Timer) this.hud.bo3Timer.textContent = `${Math.max(0, this.bo3Remaining)}s`;
      if (this.bo3Remaining <= 0) {
        document.getElementById('skill-library-modal')?.classList.add('hidden');
        this.launchNextBo3Round();
      }
    }, 1000);
  }

  finishMatch(victory, rank) {
    const st = this.state;

    if (this.bo3 && this.bo3.enabled) {
      if (victory) this.bo3.p1Wins += 1;
      else this.bo3.p2Wins += 1;
      if (this.bo3.p1Wins < 2 && this.bo3.p2Wins < 2) {
        this.openBo3Intermission(victory);
        return;
      }
    }

    st.matchOver = true;
    if (victory) audio.playVictory();
    else audio.playDefeat();

    const updatedProfile = recordMatchResult({
      won: victory,
      kills: st.player.kills || 0,
      combos: st.player.combos || 0,
    });
    // Record real combat telemetry for ALL fighters (Player & AI!) into telemetry.js!
    const winnerId = victory ? st.player.id : (st.fighters.find((f) => f.alive && !f.isPlayer)?.id || this.lastKillerFighter?.id);
    recordCombatTelemetry(
      st.fighters.map((f) => ({
        won: f.id === winnerId,
        maxCombo: f.isPlayer ? st.playerCombo?.maxCount || 0 : 0,
        skills: (f.skillEvals || []).map((ev, idx) => ({
          skill: ev.skill,
          damage: f.skillStats?.[idx]?.damage || 0,
          maxHit: f.skillStats?.[idx]?.maxHit || 0,
          kills: f.skillStats?.[idx]?.kills || 0,
        })),
      }))
    );
    let bossUnlockMsg = '';
    if (victory && st.bossDef) {
      const unlockRes = markBossDefeated(st.bossDef.id);
      bossUnlockMsg = unlockRes.firstClear
        ? `NEW SKILLS UNLOCKED!! 已永久奪取「${st.bossDef.title}」全部動漫技能與原型造型！`
        : `再次制霸「${st.bossDef.title}」！`;
    }
    this.onProfileUpdated?.(loadProfile());

    const rivalFighter =
      this.lastKillerFighter ||
      st.fighters.filter((f) => !f.isPlayer).sort((a, b) => b.damageDealt - a.damageDealt)[0];
    this.lastRivalBuild = rivalFighter?.build || null;

    const bo3Suffix = this.bo3 ? ` (${this.bo3.p1Wins}-${this.bo3.p2Wins})` : '';
    this.hud.resultTag.textContent = (victory ? (st.bossDef ? 'BOSS DEFEATED!' : 'K.O. VICTORY!') : 'WRECKED!') + bo3Suffix;
    this.hud.resultTag.classList.toggle('defeat', !victory);
    const quipPool = victory ? RESULT_QUIPS_WIN : RESULT_QUIPS_LOSE;
    const quip = quipPool[Math.floor(Math.random() * quipPool.length)];
    this.hud.resultSubtitle.textContent = bossUnlockMsg || (victory
      ? `${quip}（連勝 ${updatedProfile.streak} 場）`
      : `第 ${rank} / ${st.totalCount} 名 · ${quip}`);

    const secs = Math.floor(st.elapsed);
    const mins = Math.floor(secs / 60);
    const remS = String(secs % 60).padStart(2, '0');

    this.hud.resultStats.innerHTML = `
      <div class="result-stat-item"><span>總傷害</span><strong>${Math.round(st.player.damageDealt)}</strong></div>
      <div class="result-stat-item"><span>擊殺 / 連攜</span><strong>${st.player.kills} / ${st.player.combos || 0}</strong></div>
      <div class="result-stat-item"><span>存活時間</span><strong>${mins}:${remS}</strong></div>
    `;
    const rivalTitle = victory ? '對手配點' : this.lastKillerFighter ? '擊殺者配點' : '本場贏家配點';
    this.renderBuildCompareCards(this.lastPlayerBuild, this.lastRivalBuild, rivalTitle);
    this.renderResultVsPortraits(victory, st.player, rivalFighter);
    this.resultOverlay.classList.remove('hidden');
  }

  isNearPlayer(x, y, maxDist) {
    const p = this.state.player;
    return p ? Math.hypot(x - p.x, y - p.y) <= maxDist : false;
  }

  findHitObstacle(x, y, radius) {
    for (const obs of this.state.obstacles) {
      const cx = clamp(x, obs.x, obs.x + obs.w);
      const cy = clamp(y, obs.y, obs.y + obs.h);
      if (Math.hypot(x - cx, y - cy) < radius) return obs;
    }
    return null;
  }

  collidesAnyObstacle(x, y, radius) {
    return Boolean(this.findHitObstacle(x, y, radius));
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

  spawnShards(x, y, color, count, speedMax) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * speedMax;
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 3.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        shape: i % 2 === 0 ? 'tri' : 'diamond',
        color: i % 3 === 0 ? COMIC_PALETTE.yellow : color,
        life: 0.24 + Math.random() * 0.2,
      });
    }
  }

  loop(ts) {
    if (!this.running) return;
    const dt = Math.min(0.05, (ts - this.lastTime) / 1000);
    this.lastTime = ts;

    if (this.isOnline) this.updateOnlineClient(dt);
    else this.updateLocal(dt);
    this.render();
    this.updateHud();

    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  updateOnlineClient(dt) {
    const st = this.state;
    st.impactFrameTimer = Math.max(0, st.impactFrameTimer - dt);
    st.impactCooldown = Math.max(0, st.impactCooldown - dt);
    if (st.cursorReject) {
      st.cursorReject.timer -= dt;
      st.cursorReject.x = this.mouseScreen.x;
      st.cursorReject.y = this.mouseScreen.y;
      if (st.player && st.cursorReject.slot != null) {
        st.cursorReject.remain = Math.max(0, st.player.cooldowns?.[st.cursorReject.slot] || st.cursorReject.remain - dt);
      }
      if (st.cursorReject.timer <= 0) st.cursorReject = null;
    }
    if (st.matchOver) return;

    st.shake = Math.max(0, st.shake - dt * 45);
    st.shakeDirX *= Math.pow(0.004, dt);
    st.shakeDirY *= Math.pow(0.004, dt);
    if (st.ultCutIn) {
      st.ultCutIn.timer -= dt;
      if (st.ultCutIn.timer <= 0) st.ultCutIn = null;
    }

    const p = st.player;
    if (p && p.alive) {
      this.inputSendAccum += dt;
      if (this.inputSendAccum >= 1 / 30) {
        this.inputSendAccum = 0;
        let ix = this.touchMove.x;
        let iy = this.touchMove.y;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
        const wm = this.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);
        net.sendInput(ix, iy, wm.x, wm.y);
      }
    }

    updateBattlefieldDecals(st.decals, dt);
    for (const obs of st.obstacles || []) {
      if (obs.shakeTimer > 0) obs.shakeTimer = Math.max(0, obs.shakeTimer - dt);
    }
    for (let i = st.scorchMarks.length - 1; i >= 0; i--) {
      st.scorchMarks[i].life -= dt;
      if (st.scorchMarks[i].life <= 0) st.scorchMarks.splice(i, 1);
    }
    for (let i = st.effects.length - 1; i >= 0; i--) {
      st.effects[i].life -= dt;
      if (st.effects[i].life <= 0) st.effects.splice(i, 1);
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
    for (let i = st.killFeed.length - 1; i >= 0; i--) {
      st.killFeed[i].life -= dt;
      if (st.killFeed[i].life <= 0) st.killFeed.splice(i, 1);
    }

    if (p) this.updateCamera(p, dt);
  }

  updateCamera(p, dt) {
    const st = this.state;
    const halfW = this.canvas.width / 2;
    const halfH = this.canvas.height / 2;
    const minCamX = Math.min(WORLD_W / 2, halfW - 60);
    const maxCamX = Math.max(WORLD_W / 2, WORLD_W - halfW + 60);
    const minCamY = Math.min(WORLD_H / 2, halfH - 60);
    const maxCamY = Math.max(WORLD_H / 2, WORLD_H - halfH + 60);
    const focusX = !p.alive && st.koth?.enabled ? st.koth.x : p.x + (this.mouseScreen.x - halfW) * 0.14;
    const focusY = !p.alive && st.koth?.enabled ? st.koth.y : p.y + (this.mouseScreen.y - halfH) * 0.14;
    const targetCamX = clamp(focusX, minCamX, maxCamX);
    const targetCamY = clamp(focusY, minCamY, maxCamY);
    st.camera.x += (targetCamX - st.camera.x) * Math.min(1, dt * 8);
    st.camera.y += (targetCamY - st.camera.y) * Math.min(1, dt * 8);
  }

  updateLocal(dt) {
    const st = this.state;
    if (st.playerCombo && st.playerCombo.count > 0) {
      st.playerCombo.timer = Math.max(0, st.playerCombo.timer - dt);
      st.playerCombo.pop = Math.max(0, st.playerCombo.pop - dt * 5.2);
      if (st.playerCombo.timer <= 0) st.playerCombo.count = 0;
    }
    if (st.cursorReject) {
      st.cursorReject.timer -= dt;
      st.cursorReject.x = this.mouseScreen.x;
      st.cursorReject.y = this.mouseScreen.y;
      if (st.player && st.cursorReject.slot != null) {
        st.cursorReject.remain = Math.max(0, st.player.cooldowns?.[st.cursorReject.slot] || 0);
      }
      if (st.cursorReject.timer <= 0) st.cursorReject = null;
    }

    // Freeze arena on matchOver so result card sits over the final frame!
    if (st.matchOver) return;

    // ZERO global hitstop / time-freeze / slow-mo: run at smooth 60 FPS continuously!
    st.shake = Math.max(0, st.shake - dt * 45);
    st.shakeDirX *= Math.pow(0.004, dt);
    st.shakeDirY *= Math.pow(0.004, dt);
    stepCameraKick(st, dt);
    if (st.driftSpeedlineTimer > 0) st.driftSpeedlineTimer = Math.max(0, st.driftSpeedlineTimer - dt);

    // 1.2s READY... FIGHT! Intro Countdown (lets players orient before skills unlock!)
    if ((st.introTimer || 0) > 0) {
      st.introTimer = Math.max(0, st.introTimer - dt);
      if (st.introTimer <= 0.35 && !st.introFightPlayed) {
        st.introFightPlayed = true;
        audio.playFightStart();
      }
      const p = st.player;
      if (p && p.alive) {
        const wm = this.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);
        p.angle = Math.atan2(wm.y - p.y, wm.x - p.x);
        this.updateCamera(p, dt);
      }
      return;
    }

    // Dynamic BGM intensity escalation during shrinking zone, KOTH crunch time, or low HP (<35%)
    const isIntense = (st.koth?.enabled ? (st.koth.topProgress >= 65 || st.koth.timeLeft <= 20) : st.elapsed > st.zone.shrinkDelay) || (st.player && st.player.alive && st.player.hp / st.player.maxHp < 0.35);
    audio.setBgmMode(isIntense ? 'intense' : 'battle');

    st.elapsed += dt;
    if (!st.koth?.enabled && st.elapsed > st.zone.shrinkDelay) {
      st.zone.radius = Math.max(st.zone.minRadius, st.zone.radius - st.zone.shrinkSpeed * dt);
    }

    const p = st.player;
    if (p.alive) {
      let ix = this.touchMove.x;
      let iy = this.touchMove.y;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
      const len = Math.hypot(ix, iy);
      p.inputX = len > 1 ? ix / len : ix;
      p.inputY = len > 1 ? iy / len : iy;

      const wm = this.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);
      p.aimX = wm.x;
      p.aimY = wm.y;
      p.angle = Math.atan2(wm.y - p.y, wm.x - p.x);

      if (this.mouseButtons.left && p.skillEvals[0].skill.type !== 'dash' && p.skillEvals[0].skill.type !== 'melee' && p.cooldowns[0] <= 0) this.castPlayerSlot(0);
      if (this.mouseButtons.right && p.skillEvals[1].skill.type !== 'dash' && p.skillEvals[1].skill.type !== 'melee' && p.cooldowns[1] <= 0) this.castPlayerSlot(1);
    }

    // Step Straight-Line Rapid ORA-ORA Multi-Fist Flurry in Arena!
    if (st.oraBarrages?.length) {
      for (let bi = st.oraBarrages.length - 1; bi >= 0; bi--) {
        const b = st.oraBarrages[bi];
        const f = b.fighter;
        if (!f || !f.alive) { st.oraBarrages.splice(bi, 1); continue; }
        b.timer -= dt;
        while (b.timer <= 0 && b.fired < b.total) {
          b.timer += b.interval;
          const idx = b.fired++;
          const liveA = f.angle;
          const side = idx % 2 === 0 ? -1 : 1;
          const lat = side * (7 + (idx % 3) * 4.5);
          const perpX = -Math.sin(liveA) * lat;
          const perpY = Math.cos(liveA) * lat;
          const a = liveA + (Math.random() - 0.5) * 0.045;
          const pm = f.perkMods || {};
          const pSpd = b.ev.physics.projSpeed * 1.16 * (pm.projSpeedMul || 1);
          if (f.isPlayer || this.isNearPlayer(f.x, f.y, 750)) audio.playOraPunch(idx);
          applyWeaponRecoil(f, liveA, 0.24);
          st.projectiles.push({
            ownerId: f.id,
            owner: f,
            x: f.x + Math.cos(liveA) * (f.radius + 4) + perpX,
            y: f.y + Math.sin(liveA) * (f.radius + 4) + perpY,
            vx: Math.cos(a) * pSpd,
            vy: Math.sin(a) * pSpd,
            angle: a,
            fistSide: side,
            radius: Math.max(8, Math.round(b.ev.physics.projRadius * 0.94 * (pm.sizeMul || 1))),
            damage: b.perDmg,
            knockback: Math.round(b.ev.physics.knockback * 0.42),
            color: b.skill.color,
            visualModel: b.skill.visualModel,
            customPolygon: b.skill.customPolygon,
            modifier: b.skill.modifier || 'none',
            fxStyle: 'ora_fists',
            chroma: b.skill.chroma,
            sourceType: 'projectile',
            bouncesLeft: (b.skill.modifier === 'ricochet' ? 2 : 0) + (pm.extraBounces || 0),
            hitIds: new Set(),
            life: (b.ev.physics.projRange * 1.05) / pSpd,
          });
          if (idx > 0 && idx % 4 === 0) {
            st.floatTexts.push({ x: f.x + Math.cos(liveA) * 30 + perpX, y: f.y - 26 + perpY * 0.4, text: 'ORA!', bg: COMIC_PALETTE.yellow, size: 12, isComicPop: true, tilt: side * 0.1, life: 0.34, maxLife: 0.34 });
          }
        }
        if (b.fired >= b.total) st.oraBarrages.splice(bi, 1);
      }
    }

    for (const f of st.fighters) {
      if (!f.alive) {
        if (st.koth?.enabled && (f.respawnTimer || 0) > 0) {
          f.respawnTimer = Math.max(0, f.respawnTimer - dt);
          if (f.respawnTimer <= 0) this.respawnFighter(f);
        }
        continue;
      }
      f.spawnInvuln = Math.max(0, (f.spawnInvuln || 0) - dt);
      // Passive Time Ultimate Energy Regeneration (boosted by ROUNDS Ult Overdrive perk!)
      const prevUltE = f.ultEnergy || 0;
      const eRate = (f.ultEval?.physics?.energyPerSec || 3.4) * (f.perkMods?.ultRegenMul || 1);
      f.ultEnergy = Math.min(100, prevUltE + eRate * dt);
      if (f.isPlayer && prevUltE < 100 && f.ultEnergy >= 100 && !f.ultReadyPlayed) {
        f.ultReadyPlayed = true;
        audio.playUltReady();
        st.floatTexts.push({ x: f.x, y: f.y - 46, text: 'ULT READY!! [Q]', bg: COMIC_PALETTE.yellow, size: 16, isComicPop: true, tilt: -0.08, life: 1.0, maxLife: 1.0 });
      }
      if (f.awakenTimer > 0) f.awakenTimer = Math.max(0, f.awakenTimer - dt);
      if (f.dogBiteTimer > 0) f.dogBiteTimer = Math.max(0, f.dogBiteTimer - dt);

      const isTimeFrozen = (st.timeStops || []).some((tz) => tz.ownerId !== f.id && Math.hypot(f.x - tz.x, f.y - tz.y) <= tz.radius + f.radius);
      if (isTimeFrozen) {
        f.vx = 0;
        f.vy = 0;
        f.flash = Math.max(0, f.flash - dt);
        continue;
      }
      const inOwnDomain = (st.ultDomains || []).some((ud) => ud.ownerId === f.id && Math.hypot(f.x - ud.x, f.y - ud.y) <= ud.radius);
      const cdStep = dt * (f.awakenTimer > 0 ? 1.9 : 1) * (inOwnDomain ? 1.45 : 1);
      for (let slot = 0; slot < SKILL_SLOT_COUNT; slot++) {
        f.segDelays[slot] = Math.max(0, f.segDelays[slot] - dt);
        if (f.cooldowns[slot] > 0) {
          f.cooldowns[slot] = Math.max(0, f.cooldowns[slot] - cdStep);
          if (f.cooldowns[slot] === 0) f.charges[slot] = f.maxCharges[slot];
        } else if (f.comboTimers[slot] > 0) {
          f.comboTimers[slot] = Math.max(0, f.comboTimers[slot] - dt);
          if (f.comboTimers[slot] === 0 && f.charges[slot] < f.maxCharges[slot]) {
            const fullCd = f.skillEvals[slot].skill.cooldown;
            f.cooldowns[slot] = fullCd;
            f.maxCooldowns[slot] = fullCd;
          }
        }
      }

      if (f.shieldTimer > 0) {
        f.shieldTimer = Math.max(0, f.shieldTimer - dt);
        if (f.shieldTimer === 0) {
          f.shieldHp = 0;
          f.shieldModifier = 'none';
          f.shieldFxStyle = '';
        }
      }
      f.dodgeInvuln = Math.max(0, f.dodgeInvuln - dt);
      f.castLock = Math.max(0, f.castLock - dt);
      f.flash = Math.max(0, f.flash - dt);
      f.markTimer = Math.max(0, (f.markTimer || 0) - dt);
      f.comboLockTimer = Math.max(0, (f.comboLockTimer || 0) - dt);
      f.slowTimer = Math.max(0, (f.slowTimer || 0) - dt);
      f.rootTimer = Math.max(0, (f.rootTimer || 0) - dt);
      if (hasSuperArmor(f)) {
        f.slowTimer = 0;
        f.rootTimer = 0;
        f.stunTimer = 0;
      }
      if (f.nailData && f.nailData.stacks > 0) {
        f.nailData.timer -= dt;
        if (f.nailData.timer <= 0) {
          const nd = f.nailData;
          const nailDmg = nd.perDmg * nd.stacks;
          const nailCnt = nd.stacks;
          f.nailData = null;
          if (this.isNearPlayer(f.x, f.y, 800)) audio.playNailDetonate();
          st.effects.push({ kind: 'starburst', x: f.x, y: f.y, r: 44 + nailCnt * 10, color: nd.color || '#FF6B00', seed: Math.random() * 6, life: 0.28, maxLife: 0.28 });
          this.spawnShards(f.x, f.y, '#FFE600', 8 + nailCnt * 3, 185);
          this.applyDamage(nd.attacker, f, nailDmg, 85, 0, nd.color || '#FF6B00', 'projectile');
        }
      }
      if (f.shieldHp > 0 && f.shieldFxStyle === 'boombox_barrier') {
        f.bassPulseTimer = (f.bassPulseTimer || 0.65) - dt;
        if (f.bassPulseTimer <= 0) {
          f.bassPulseTimer = 0.65;
          const pulseR = 128;
          if (f.isPlayer || this.isNearPlayer(f.x, f.y, 750)) audio.playBassPulse();
          st.effects.push({ kind: 'shield_wave', x: f.x, y: f.y, r: pulseR, color: COMIC_PALETTE.cyan, chroma: f.shieldChroma, life: 0.3, maxLife: 0.3 });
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
              gr.sx = gx;
              gr.sy = gy;
              gr.tx = clamp(gx + Math.cos(ba) * 190, 40, WORLD_W - 40);
              gr.ty = clamp(gy + Math.sin(ba) * 190, 40, WORLD_H - 40);
              gr.timer = Math.max(gr.timer, 0.38);
              gr.duration = Math.max(gr.duration, 0.38);
              st.floatTexts.push({ x: gx, y: gy - 22, text: '音波彈雷!!', bg: COMIC_PALETTE.cyan, size: 13, isComicPop: true, tilt: -0.08, life: 0.58, maxLife: 0.58 });
            }
          }
        }
      }
      if (f.shieldHp > 0 && f.shieldFxStyle === 'thunder_aura') {
        if (!f.thunderRamCds) f.thunderRamCds = new Map();
        for (const [k, v] of f.thunderRamCds.entries()) {
          if (v - dt <= 0) f.thunderRamCds.delete(k);
          else f.thunderRamCds.set(k, v - dt);
        }
        for (const t of st.fighters) {
          if (!t.alive || t.id === f.id || f.thunderRamCds.has(t.id)) continue;
          if (Math.hypot(t.x - f.x, t.y - f.y) <= f.radius + t.radius + 18) {
            f.thunderRamCds.set(t.id, 0.58);
            if (f.isPlayer || t.isPlayer || this.isNearPlayer(f.x, f.y, 750)) audio.playZapShock();
            if (!hasSuperArmor(t)) t.stunTimer = Math.max(t.stunTimer || 0, 0.26);
            this.spawnShards(t.x, t.y, COMIC_PALETTE.yellow, 8, 175);
            this.applyDamage(f, t, 15, 130, Math.atan2(t.y - f.y, t.x - f.x), COMIC_PALETTE.yellow, 'shield');
            st.floatTexts.push({ x: t.x, y: t.y - 34, text: 'ZAP!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.1, life: 0.55, maxLife: 0.55 });
          }
        }
      }
      if (f.exprTimer > 0) {
        f.exprTimer = Math.max(0, f.exprTimer - dt);
        if (f.exprTimer === 0) f.expr = 'idle';
      }
      f.timeSinceHit += dt;

      if (!f.isPlayer) updateBotAI(f, st, dt);

      const inEnemyOil = !hasSuperArmor(f) && (st.oilSlicks || []).some((os) => os.ownerId !== f.id && Math.hypot(f.x - os.x, f.y - os.y) <= os.radius + f.radius * 0.5);
      let speedMul = f.castLock > 0 ? 0.45 : 1.0;
      if (f.meleeCharge) speedMul *= 0.55;
      if (f.stunTimer > 0 || f.rootTimer > 0) speedMul = 0;
      if (f.shieldTimer > 0 && f.shieldModifier === 'speedBoost') speedMul *= 1.35;
      if (f.awakenTimer > 0) speedMul *= 1.32;
      if (f.slowTimer > 0) speedMul *= 0.7;
      if (inEnemyOil) speedMul *= 0.6;
      f.vx = f.inputX * f.moveSpeed * speedMul + f.kbVx;
      f.vy = f.inputY * f.moveSpeed * speedMul + f.kbVy;

      stepActorMotion(f, dt, (nx, ny) => ({
        x: clamp(nx, f.radius + 14, WORLD_W - f.radius - 14),
        y: clamp(ny, f.radius + 14, WORLD_H - f.radius - 14),
      }));
      stepMeleeState(f, dt, f.angle, this.getArenaMeleeHooks(f));
      const spd = Math.hypot(f.vx, f.vy);
      if (spd > 35) {
        f.walkPhase = (f.walkPhase || 0) + dt;
        if (f.awakenTimer > 0 && Math.random() < 0.22) {
          st.afterimages.push({ x: f.x, y: f.y, angle: f.angle, pure: false, chroma: 'lava_sun', segIdx: 0, life: 0.24, maxLife: 0.24 });
        }
      }
      if (!f.dashAnim) {
        f.squashX += ((spd > 140 ? 1.08 : 1.0) - f.squashX) * Math.min(1, dt * 13);
        f.squashY += ((spd > 140 ? 0.93 : 1.0) - f.squashY) * Math.min(1, dt * 13);
        f.x = clamp(f.x + f.vx * dt, f.radius + 14, WORLD_W - f.radius - 14);
        f.y = clamp(f.y + f.vy * dt, f.radius + 14, WORLD_H - f.radius - 14);
      }
      f.kbVx *= Math.pow(0.015, dt);
      f.kbVy *= Math.pow(0.015, dt);
      this.resolveObstacleCollision(f);
      for (const rw of st.riotWalls || []) {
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
        f.zoneTickAccum += dt;
        if (f.zoneTickAccum >= 0.45) {
          f.zoneTickAccum = 0;
          this.applyDamage(null, f, 7, 0, 0, COMIC_PALETTE.enemyPink);
        }
      } else f.zoneTickAccum = 0;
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
          a.x -= (dx / d) * ov;
          a.y -= (dy / d) * ov;
          b.x += (dx / d) * ov;
          b.y += (dy / d) * ov;
        }
      }
    }

    // Interactive Map Props: Boost Pads, Oil Barrels, Airdrop Crates & Hazard Zones
    for (const b of st.barrels || []) {
      b.flash = Math.max(0, b.flash - dt);
      if (!b.alive) {
        b.respawnTimer -= dt;
        if (b.respawnTimer <= 0) {
          b.alive = true;
          b.hp = b.maxHp;
        }
      }
    }

    for (const pad of st.pads || []) {
      pad.cooldown = Math.max(0, pad.cooldown - dt);
      if (pad.cooldown <= 0) {
        for (const f of st.fighters) {
          if (!f.alive) continue;
          if (Math.hypot(f.x - pad.x, f.y - pad.y) <= pad.radius + f.radius * 0.6) {
            pad.cooldown = 3.0;
            f.kbVx += Math.cos(pad.angle) * pad.power;
            f.kbVy += Math.sin(pad.angle) * pad.power;
            f.squashX = 1.35;
            f.squashY = 0.74;
            if (f.isPlayer || this.isNearPlayer(pad.x, pad.y, 700)) audio.playBoostPad();
            st.floatTexts.push({ x: f.x, y: f.y - 32, text: 'BOOST!', bg: COMIC_PALETTE.lime, size: 13, isComicPop: true, tilt: -0.08, life: 0.55, maxLife: 0.55 });
            break;
          }
        }
      }
    }

    if (st.airdrop) {
      if (!st.airdrop.landed) {
        st.airdrop.timer -= dt;
        if (st.airdrop.timer <= 0) {
          st.airdrop.landed = true;
          audio.playAirdrop();
          this.spawnShards(st.airdrop.x, st.airdrop.y, COMIC_PALETTE.lime, 12, 180);
        }
      } else {
        for (const f of st.fighters) {
          if (!f.alive) continue;
          if (Math.hypot(f.x - st.airdrop.x, f.y - st.airdrop.y) <= 24 + f.radius) {
            f.hp = Math.min(f.maxHp, f.hp + 55);
            for (let s = 0; s < SKILL_SLOT_COUNT; s++) f.cooldowns[s] *= 0.55;
            audio.playAirdrop();
            st.floatTexts.push({ x: f.x, y: f.y - 38, text: 'AIRDROP! +55HP', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
            st.airdrop = null;
            st.airdropTimer = 16;
            break;
          }
        }
      }
    } else if (st.airdropPoints?.length) {
      st.airdropTimer -= dt;
      if (st.airdropTimer <= 0) {
        const pt = st.airdropPoints[Math.floor(Math.random() * st.airdropPoints.length)];
        st.airdrop = { x: pt.x, y: pt.y, landed: false, timer: 1.4, duration: 1.4 };
      }
    }

    for (let i = (st.hazardZones || []).length - 1; i >= 0; i--) {
      const hz = st.hazardZones[i];
      hz.life -= dt;
      hz.tickAccum += dt;
      if (hz.tickAccum >= 0.45) {
        hz.tickAccum = 0;
        for (const target of st.fighters) {
          if (!target.alive || target.id === hz.ownerId) continue;
          if (Math.hypot(target.x - hz.x, target.y - hz.y) <= hz.radius + target.radius) {
            target.slowTimer = Math.max(target.slowTimer || 0, 0.7);
            this.applyDamage(hz.owner, target, Math.max(4, Math.round(hz.dps * 0.45)), 12, 0, '#FF6B00');
          }
        }
      }
      if (hz.life <= 0) st.hazardZones.splice(i, 1);
    }

    for (let i = st.grenades.length - 1; i >= 0; i--) {
      const g = st.grenades[i];
      g.timer -= dt;
      const gProg = clamp(1 - g.timer / Math.max(0.001, g.duration), 0, 1);
      if (g.fxStyle === 'spray_can' && !g.bounced && gProg >= 0.58) {
        g.bounced = true;
        if (this.isNearPlayer(g.tx, g.ty, 750)) audio.playGrenadeBounce();
        const bx = g.sx + (g.tx - g.sx) * 0.58;
        const by = g.sy + (g.ty - g.sy) * 0.58;
        const bCol = resolveChromaColor(g.chroma, g.color, st.elapsed, 0);
        const bounceR = Math.round(g.radius * 0.65);
        const bounceDmg = Math.max(8, Math.round(g.damage * 0.48));
        spawnPaintSplat(st.decals, bx, by, bCol, bounceR * 0.55);
        st.effects.push({ kind: 'starburst', x: bx, y: by, r: bounceR, color: bCol, seed: 2.1, life: 0.24, maxLife: 0.24 });
        this.spawnShards(bx, by, bCol, 8, 165);
        st.floatTexts.push({ x: bx, y: by - 24, text: 'BOUNCE!', bg: COMIC_PALETTE.yellow, size: 13, isComicPop: true, tilt: -0.09, life: 0.52, maxLife: 0.52 });
        for (const target of st.fighters) {
          if (!target.alive || target.id === g.ownerId) continue;
          if (Math.hypot(target.x - bx, target.y - by) <= bounceR + target.radius) {
            if (!hasSuperArmor(target)) target.slowTimer = Math.max(target.slowTimer || 0, 0.9);
            this.applyDamage(g.owner, target, bounceDmg, Math.round(g.knockback * 0.5), Math.atan2(target.y - by, target.x - bx), bCol, 'aoe');
          }
        }
        for (const m of st.minions) {
          if (m.ownerId === g.ownerId || m.hp <= 0) continue;
          if (Math.hypot(m.x - bx, m.y - by) <= bounceR + m.radius) this.damageMinion(m, bounceDmg, bCol);
        }
        for (const b of st.barrels || []) {
          if (b.alive && Math.hypot(b.x - bx, b.y - by) <= bounceR + b.radius) this.damageBarrel(b, bounceDmg, g.owner);
        }
      }
      if (g.timer <= 0) {
        if (this.isNearPlayer(g.tx, g.ty, 750)) {
          audio.playAoeBlast(g.radius / 130);
          st.shake = Math.min(5.5, st.shake + (g.owner?.isPlayer ? 2.2 : 1.3));
        }
        const seed = Math.random() * 6;
        st.effects.push({ kind: 'starburst', x: g.tx, y: g.ty, r: g.radius, color: g.color, seed, life: 0.34, maxLife: 0.34 });
        st.scorchMarks.push({ x: g.tx, y: g.ty, r: g.radius * 0.85, seed, fxStyle: g.fxStyle || '', life: 2.6, maxLife: 2.6 });
        spawnBlastCrater(st.decals, g.tx, g.ty, g.radius, g.color);
        for (const obs of st.obstacles) {
          const ocx = clamp(g.tx, obs.x, obs.x + obs.w);
          const ocy = clamp(g.ty, obs.y, obs.y + obs.h);
          if (Math.hypot(g.tx - ocx, g.ty - ocy) <= g.radius + 18) {
            damageObstacleVisual(obs, ocx, ocy);
            this.spawnShards(ocx, ocy, '#D5CFC5', 5, 165);
          }
        }
        if (g.fxStyle === 'table_flip') {
          st.floatTexts.push({ x: g.tx, y: g.ty - 32, text: '掀桌衝擊!!', bg: COMIC_PALETTE.orange, size: 15, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
        }
        this.spawnShards(g.tx, g.ty, g.color, 14, 210);
        for (const target of st.fighters) {
          if (!target.alive || target.id === g.ownerId) continue;
          const distHit = Math.hypot(target.x - g.tx, target.y - g.ty);
          if (distHit <= g.radius + target.radius) {
            const dmg = computeGrenadeFalloff(distHit, g.radius + target.radius, g.damage);
            this.applyDamage(g.owner, target, dmg, g.knockback, Math.atan2(target.y - g.ty, target.x - g.tx), g.color, 'aoe');
          }
        }
        for (const m of st.minions) {
          if (m.ownerId === g.ownerId || m.hp <= 0) continue;
          if (Math.hypot(m.x - g.tx, m.y - g.ty) <= g.radius + m.radius) {
            this.damageMinion(m, g.damage, g.color);
          }
        }
        for (const b of st.barrels || []) {
          if (!b.alive) continue;
          if (Math.hypot(b.x - g.tx, b.y - g.ty) <= g.radius + b.radius) {
            this.damageBarrel(b, g.damage, g.owner);
          }
        }
        if (g.modifier === 'cluster' && !g.isClusterChild) {
          for (let c = 0; c < 3; c++) {
            const ca = (Math.PI * 2 * c) / 3 + Math.random() * 0.5;
            st.grenades.push({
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
              color: COMIC_PALETTE.yellow,
              visualModel: g.visualModel,
              customPolygon: g.customPolygon,
              modifier: 'none',
              fxStyle: g.fxStyle === 'spirit_bomb' ? 'spirit_bomb' : '',
              isClusterChild: true,
            });
          }
        } else if (g.modifier === 'burnZone') {
          st.hazardZones.push({
            ownerId: g.ownerId,
            owner: g.owner,
            x: g.tx,
            y: g.ty,
            radius: Math.max(54, g.radius * 0.92),
            dps: Math.max(12, Math.round(g.damage * 0.34)),
            fxStyle: g.fxStyle || '',
            tickAccum: 0,
            life: 3.2,
            maxLife: 3.2,
          });
        } else if (g.modifier === 'vortex') {
          if (this.isNearPlayer(g.tx, g.ty, 850)) audio.playVortex();
          st.vortexZones.push({
            ownerId: g.ownerId,
            x: g.tx,
            y: g.ty,
            radius: Math.max(88, g.radius * 1.15),
            life: 2.4,
            maxLife: 2.4,
          });
        }
        st.grenades.splice(i, 1);
      }
    }

    // Step Riot Walls, Hologram Decoys, Drift Oil Slicks & Rolling Wrecking Balls
    for (let i = (st.riotWalls || []).length - 1; i >= 0; i--) {
      const rw = st.riotWalls[i];
      rw.life -= dt;
      rw.flash = Math.max(0, (rw.flash || 0) - dt);
      if (rw.life <= 0 || rw.hp <= 0) {
        this.spawnShards(rw.x, rw.y, rw.color || '#1D5BFF', 10, 180);
        st.riotWalls.splice(i, 1);
      }
    }
    for (let i = (st.decoys || []).length - 1; i >= 0; i--) {
      st.decoys[i].life -= dt;
      if (st.decoys[i].life <= 0) st.decoys.splice(i, 1);
    }
    for (let i = (st.oilSlicks || []).length - 1; i >= 0; i--) {
      st.oilSlicks[i].life -= dt;
      if (st.oilSlicks[i].life <= 0) st.oilSlicks.splice(i, 1);
    }
    for (let i = (st.rollingBalls || []).length - 1; i >= 0; i--) {
      const rb = st.rollingBalls[i];
      rb.x += rb.vx * dt;
      rb.y += rb.vy * dt;
      rb.life -= dt;
      rb.spin = (rb.spin || 0) + dt * 11;
      let explode = rb.life <= 0 || rb.x < rb.radius + 12 || rb.x > WORLD_W - rb.radius - 12 || rb.y < rb.radius + 12 || rb.y > WORLD_H - rb.radius - 12;
      const hitObs = this.findHitObstacle(rb.x, rb.y, rb.radius * 0.85);
      if (hitObs) {
        damageObstacleVisual(hitObs, rb.x, rb.y);
        explode = true;
      }
      for (const b of st.barrels || []) {
        if (!b.alive) continue;
        if (Math.hypot(rb.x - b.x, rb.y - b.y) <= rb.radius + b.radius) {
          this.detonateBarrel(b, rb.owner);
        }
      }
      for (const target of st.fighters) {
        if (!target.alive || target.id === rb.ownerId || rb.hitIds.has(target.id)) continue;
        if (Math.hypot(rb.x - target.x, rb.y - target.y) <= rb.radius + target.radius) {
          rb.hitIds.add(target.id);
          if (this.isNearPlayer(rb.x, rb.y, 750)) audio.playAoeBlast(0.45);
          this.applyDamage(rb.owner, target, rb.damage, rb.knockback, rb.angle, rb.color, 'aoe');
          st.floatTexts.push({ x: target.x, y: target.y - 34, text: '碾壓!!', bg: COMIC_PALETTE.orange, size: 15, isComicPop: true, tilt: -0.09, life: 0.62, maxLife: 0.62 });
        }
      }
      for (const m of st.minions) {
        if (m.ownerId === rb.ownerId || m.hp <= 0) continue;
        if (Math.hypot(rb.x - m.x, rb.y - m.y) <= rb.radius + m.radius) this.damageMinion(m, rb.damage, rb.color);
      }
      if (explode) {
        if (this.isNearPlayer(rb.x, rb.y, 750)) audio.playAoeBlast(0.65);
        const seed = Math.random() * 6;
        st.effects.push({ kind: 'starburst', x: rb.x, y: rb.y, r: rb.blastRadius, color: rb.color, seed, life: 0.34, maxLife: 0.34 });
        spawnBlastCrater(st.decals, rb.x, rb.y, rb.blastRadius, rb.color);
        this.spawnShards(rb.x, rb.y, rb.color, 12, 205);
        for (const target of st.fighters) {
          if (!target.alive || target.id === rb.ownerId || rb.hitIds.has(target.id)) continue;
          if (Math.hypot(rb.x - target.x, rb.y - target.y) <= rb.blastRadius + target.radius) {
            this.applyDamage(rb.owner, target, Math.round(rb.damage * 0.85), rb.knockback, Math.atan2(target.y - rb.y, target.x - rb.x), rb.color, 'aoe');
          }
        }
        // Apply AoE Modifiers on Wrecking Ball detonation!
        const safeX = clamp(rb.x - Math.cos(rb.angle || 0) * 14, 40, WORLD_W - 40);
        const safeY = clamp(rb.y - Math.sin(rb.angle || 0) * 14, 40, WORLD_H - 40);
        if (rb.modifier === 'cluster' && !rb.isClusterChild) {
          for (let c = 0; c < 3; c++) {
            const ca = (rb.angle || 0) + (Math.PI * 2 * c) / 3 + 0.35;
            const cSpd = 340;
            st.rollingBalls.push({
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
              color: COMIC_PALETTE.yellow,
              chroma: rb.chroma,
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
          if (this.isNearPlayer(safeX, safeY, 850)) audio.playVortex();
          st.vortexZones.push({
            ownerId: rb.ownerId,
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

    // Gravity Vortex zones (pull enemies inward!)
    for (let i = (st.vortexZones || []).length - 1; i >= 0; i--) {
      const vz = st.vortexZones[i];
      vz.life -= dt;
      for (const f of st.fighters) {
        if (!f.alive || f.id === vz.ownerId) continue;
        const dx = vz.x - f.x;
        const dy = vz.y - f.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist <= vz.radius + f.radius && dist > 12) {
          f.x = clamp(f.x + (dx / dist) * 165 * dt, f.radius + 14, WORLD_W - f.radius - 14);
          f.y = clamp(f.y + (dy / dist) * 165 * dt, f.radius + 14, WORLD_H - f.radius - 14);
          this.resolveObstacleCollision(f);
        }
      }
      if (vz.life <= 0) st.vortexZones.splice(i, 1);
    }

    // Time-Stop domes (including Q Ultimate "The World" end burst!)
    for (let i = (st.timeStops || []).length - 1; i >= 0; i--) {
      const tz = st.timeStops[i];
      tz.life -= dt;
      if (tz.life <= 0) {
        if (tz.isUlt) {
          audio.playBarrelBoom();
          for (const target of st.fighters) {
            if (!target.alive || target.id === tz.ownerId) continue;
            if (Math.hypot(target.x - tz.x, target.y - tz.y) <= tz.radius + target.radius) {
              st.floatTexts.push({ x: target.x, y: target.y - 42, text: '時間開始流動!!', bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
              this.applyDamage(tz.owner, target, tz.finishDamage || 55, 220, Math.atan2(target.y - tz.y, target.x - tz.x), COMIC_PALETTE.yellow, 'shield');
            }
          }
        }
        st.timeStops.splice(i, 1);
      }
    }

    // Active Ultimates (shared ultimates.js engine!)
    stepActiveUltimates(st, dt, {
      worldW: WORLD_W,
      worldH: WORLD_H,
      fxList: st.effects,
      spawnShards: (x, y, col, n) => this.spawnShards(x, y, col, n, 270),
      hitLine: (owner, ownerId, sx, sy, ex, ey, halfW, dmg, kb, ang, col, src) => {
        const vx = ex - sx;
        const vy = ey - sy;
        const lenSq = vx * vx + vy * vy || 1;
        for (const target of st.fighters) {
          if (!target.alive || target.id === ownerId) continue;
          const t = clamp(((target.x - sx) * vx + (target.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(target.x - (sx + vx * t), target.y - (sy + vy * t)) <= halfW + target.radius) {
            this.applyDamage(owner, target, dmg, kb, ang, col, src);
          }
        }
        for (const b of st.barrels || []) {
          if (!b.alive) continue;
          const t = clamp(((b.x - sx) * vx + (b.y - sy) * vy) / lenSq, 0, 1);
          if (Math.hypot(b.x - (sx + vx * t), b.y - (sy + vy * t)) <= halfW + b.radius) {
            this.damageBarrel(b, dmg * 1.5, owner);
          }
        }
      },
      hitCircle: (owner, ownerId, cx, cy, rad, dmg, kb, col, src, applySlow) => {
        for (const target of st.fighters) {
          if (!target.alive || target.id === ownerId) continue;
          if (Math.hypot(target.x - cx, target.y - cy) <= rad + target.radius) {
            if (applySlow) target.slowTimer = Math.max(target.slowTimer || 0, 0.55);
            this.applyDamage(owner, target, dmg, kb, Math.atan2(target.y - cy, target.x - cx), col, src);
          }
        }
        for (const b of st.barrels || []) {
          if (!b.alive) continue;
          if (Math.hypot(b.x - cx, b.y - cy) <= rad + b.radius) {
            this.damageBarrel(b, dmg, owner);
          }
        }
      },
      hitCone: (owner, ownerId, sx, sy, ang, len, halfAngle, coreR, dmg, kb, col, src) => {
        const inMegaCone = (tx, ty, tr) => {
          const dx = tx - sx;
          const dy = ty - sy;
          const dist = Math.hypot(dx, dy);
          if (dist > len + tr) return { hit: false, dist };
          let da = Math.atan2(dy, dx) - ang;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          return { hit: Math.abs(da) <= halfAngle + 0.08, dist };
        };
        // Vaporize all enemy projectiles inside the Serious Punch shockwave cone!
        for (let pi = st.projectiles.length - 1; pi >= 0; pi--) {
          const pr = st.projectiles[pi];
          if (pr.ownerId === ownerId) continue;
          if (inMegaCone(pr.x, pr.y, pr.radius + 10).hit) {
            this.spawnShards(pr.x, pr.y, '#FFFFFF', 6, 220);
            st.projectiles.splice(pi, 1);
          }
        }
        for (const target of st.fighters) {
          if (!target.alive || target.id === ownerId) continue;
          const res = inMegaCone(target.x, target.y, target.radius);
          if (res.hit) {
            const mul = res.dist <= coreR ? 1.0 : 0.65;
            this.applyDamage(owner, target, Math.round(dmg * mul), kb * (res.dist <= coreR ? 1.15 : 0.85), Math.atan2(target.y - sy, target.x - sx), col, src);
          }
        }
        for (const m of st.minions) {
          if (m.ownerId === ownerId || m.hp <= 0) continue;
          if (inMegaCone(m.x, m.y, m.radius).hit) this.damageMinion(m, dmg, col);
        }
        for (const b of st.barrels || []) {
          if (!b.alive) continue;
          if (inMegaCone(b.x, b.y, b.radius).hit) this.damageBarrel(b, dmg * 2, owner);
        }
      },
    });

    // King of the Hill Objective Progress (3s respawn mode, 6.8%/sec capture, 90s clock + overtime!)
    if (st.koth && st.koth.enabled && !st.finishCam && !st.matchOver) {
      const k = st.koth;
      k.timeLeft = Math.max(0, (k.timeLeft ?? 90) - dt);
      const inside = st.fighters.filter((f) => f.alive && Math.hypot(f.x - k.x, f.y - k.y) <= k.radius + f.radius * 0.5);
      k.contested = inside.length >= 2;
      if (inside.length === 1) {
        const cap = inside[0];
        k.progressById[cap.id] = Math.min(100, (k.progressById[cap.id] || 0) + 6.8 * dt);
        k.holderId = cap.id;
        k.holderName = cap.name;
        k.holderColor = cap.isPlayer ? COMIC_PALETTE.playerBlue : COMIC_PALETTE.enemyPink;
        if (k.progressById[cap.id] >= 100) {
          const won = cap.isPlayer;
          this.finishMatch(won, won ? 1 : 2);
          return;
        }
      }
      const ranked = st.fighters
        .map((f) => ({ f, val: k.progressById[f.id] || 0 }))
        .sort((a, b) => b.val - a.val);
      const leader = ranked[0];
      const runnerUp = ranked[1];
      k.topProgress = leader?.val || 0;
      k.playerProgress = k.progressById[st.player.id] || 0;
      if (leader && leader.val > 0 && !k.holderId) {
        k.holderId = leader.f.id;
        k.holderName = leader.f.name;
        k.holderColor = leader.f.isPlayer ? COMIC_PALETTE.playerBlue : COMIC_PALETTE.enemyPink;
      }
      if (!st.matchOver && k.timeLeft <= 0) {
        const isTied = runnerUp && Math.abs(leader.val - runnerUp.val) < 0.5;
        if (isTied) {
          k.overtime = true;
        } else if (leader) {
          const won = leader.f.isPlayer;
          const pRank = ranked.findIndex((r) => r.f.isPlayer) + 1;
          this.finishMatch(won, Math.max(1, pRank));
          return;
        }
      }
    }

    // Delayed Iaido triple-burst snaps
    for (let i = (st.iaidoMarks || []).length - 1; i >= 0; i--) {
      const im = st.iaidoMarks[i];
      im.timer -= dt;
      if (!im.target || !im.target.alive) {
        st.iaidoMarks.splice(i, 1);
        continue;
      }
      if (im.timer <= 0) {
        if (this.isNearPlayer(im.target.x, im.target.y, 850)) audio.playIaidoSnap();
        this.spawnShards(im.target.x, im.target.y, COMIC_PALETTE.yellow, 14, 220);
        st.floatTexts.push({ x: im.target.x + 12, y: im.target.y - 36, text: '一閃!!', bg: COMIC_PALETTE.yellow, size: 16, isComicPop: true, tilt: -0.12, life: 0.72, maxLife: 0.72 });
        this.applyDamage(im.owner, im.target, im.damage, 120, im.angle, im.color, 'dash');
        st.iaidoMarks.splice(i, 1);
      }
    }

    for (let i = st.telegraphs.length - 1; i >= 0; i--) {
      const tel = st.telegraphs[i];
      tel.timer -= dt;
      if (tel.fxStyle === 'serious_punch' && tel.owner?.alive) tel.owner.chargeVibe = 0.85;
      if (tel.kind === 'line' && tel.owner.alive) {
        tel.sx = tel.owner.x;
        tel.sy = tel.owner.y;
      } else if ((tel.ev.skill.type === 'shield' || tel.ev.skill.type === 'summon') && tel.owner.alive) {
        tel.tx = tel.owner.x;
        tel.ty = tel.owner.y;
      }
      if (tel.timer <= 0) {
        if (tel.owner.alive) this.executeSkill(tel.owner, tel.ev, tel.angle, tel.segStep || 1);
        st.telegraphs.splice(i, 1);
      }
    }

    const makeArenaSpecialHooks = (m) => ({
      isAudible: () => m.owner?.isPlayer || this.isNearPlayer(m.x, m.y, 750),
      moveMinion: (mn, dx, dy) => {
        mn.x = clamp(mn.x + dx, mn.radius + 14, WORLD_W - mn.radius - 14);
        mn.y = clamp(mn.y + dy, mn.radius + 14, WORLD_H - mn.radius - 14);
        this.resolveObstacleCollision(mn);
      },
      movePinball: (mn, dx, dy) => {
        const nx = mn.x + dx;
        const ny = mn.y + dy;
        const hitWX = nx <= mn.radius + 14 || nx >= WORLD_W - mn.radius - 14;
        const hitWY = ny <= mn.radius + 14 || ny >= WORLD_H - mn.radius - 14;
        const hitObsX = this.collidesAnyObstacle(nx, mn.y, mn.radius);
        const hitObsY = this.collidesAnyObstacle(mn.x, ny, mn.radius);
        const bouncedX = hitWX || hitObsX;
        const bouncedY = hitWY || hitObsY;
        if (!bouncedX) mn.x = clamp(nx, mn.radius + 14, WORLD_W - mn.radius - 14);
        if (!bouncedY) mn.y = clamp(ny, mn.radius + 14, WORLD_H - mn.radius - 14);
        this.resolveObstacleCollision(mn);
        return { bouncedX, bouncedY };
      },
      onHitTarget: (t, dmg, kb, ang, col, mn) => this.applyDamage(mn.owner, t, dmg, kb, ang, col, 'summon'),
      onFloatText: (x, y, text, bg, size) => st.floatTexts.push({ x, y, text, bg, size, isComicPop: true, tilt: -0.08, life: 0.65, maxLife: 0.65 }),
      onSpawnSparks: (x, y, col, n) => this.spawnShards(x, y, col, n, 180),
      onSmokePuff: (x, y) => st.effects.push({ kind: 'smoke_puff', x, y, life: 0.34, maxLife: 0.34 }),
      onExplosion: (x, y, rad, dmg, mn) => {
        st.effects.push({ kind: 'starburst', x, y, r: rad, color: mn.color, chroma: mn.chroma, seed: Math.random() * 6, life: 0.3, maxLife: 0.3 });
        this.spawnShards(x, y, mn.color || '#FFE600', 12, 210);
        for (const t of st.fighters) {
          if (!t.alive || t.id === mn.ownerId) continue;
          if (Math.hypot(t.x - x, t.y - y) <= rad + t.radius) {
            this.applyDamage(mn.owner, t, dmg, 135, Math.atan2(t.y - y, t.x - x), mn.color, 'summon');
          }
        }
      },
      onSpawnGear: (gear) => {
        st.projectiles.push({
          ...gear,
          ownerId: m.ownerId,
          owner: m.owner,
          visualModel: 'orb',
          customPolygon: null,
          sourceType: 'summon',
          modifier: 'none',
          hitIds: new Set(),
        });
      },
    });

    for (let i = st.minions.length - 1; i >= 0; i--) {
      const m = st.minions[i];
      m.life -= dt;
      m.flash = Math.max(0, m.flash - dt);
      if (m.hp <= 0 || m.life <= 0 || !m.owner.alive) {
        const spHooks = makeArenaSpecialHooks(m);
        if (!m.owner.alive || (!detonateClockworkBot(m, spHooks) && !detonateShadowClone(m, spHooks))) {
          st.effects.push({ kind: 'smoke_puff', x: m.x, y: m.y, dark: true, life: 0.34, maxLife: 0.34 });
        }
        st.minions.splice(i, 1);
        continue;
      }
      if ((st.timeStops || []).some((tz) => tz.ownerId !== m.ownerId && Math.hypot(m.x - tz.x, m.y - tz.y) <= tz.radius + m.radius)) {
        continue;
      }
      if (m.modifier === 'mirror') {
        const sideA = m.owner.angle + Math.PI * 0.62;
        const tx = clamp(m.owner.x + Math.cos(sideA) * 44, m.radius + 14, WORLD_W - m.radius - 14);
        const ty = clamp(m.owner.y + Math.sin(sideA) * 44, m.radius + 14, WORLD_H - m.radius - 14);
        m.x += (tx - m.x) * Math.min(1, dt * 10);
        m.y += (ty - m.y) * Math.min(1, dt * 10);
        m.angle = m.owner.angle;
        m.punchAnim = Math.max(0, (m.punchAnim || 0) - dt);
        m.fireCd -= dt;
        if (m.syncFireNow || m.fireCd <= 0) {
          const shotA = m.syncFireNow && m.syncAngle != null ? m.syncAngle : m.owner.angle;
          m.syncFireNow = false;
          m.punchAnim = 0.25;
          m.fireCd = m.fireInterval * 1.25;
          if (this.isNearPlayer(m.x, m.y, 700)) audio.playMinionShot();
          st.projectiles.push({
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
        if (d < bestD) {
          bestD = d;
          nearest = f;
        }
      }
      if (m.fxStyle === 'shadow_clone') {
        const scRes = stepShadowCloneMinion(m, nearest, dt, makeArenaSpecialHooks(m));
        if (scRes.detonated) st.minions.splice(i, 1);
        continue;
      }
      if (nearest) {
        if (m.modifier !== 'mirror' && m.modifier !== 'kamikaze') {
          const spHooks = makeArenaSpecialHooks(m);
          if (stepMadDogMinion(m, nearest, dt, spHooks)) continue;
          if (stepClockworkMinion(m, nearest, dt, spHooks)) continue;
        }
        const dx = nearest.x - m.x;
        const dy = nearest.y - m.y;
        const dist = Math.hypot(dx, dy) || 1;
        m.angle = Math.atan2(dy, dx);
        if (m.modifier === 'kamikaze') {
          m.x = clamp(m.x + (dx / dist) * m.speed * dt, m.radius + 14, WORLD_W - m.radius - 14);
          m.y = clamp(m.y + (dy / dist) * m.speed * dt, m.radius + 14, WORLD_H - m.radius - 14);
          this.resolveObstacleCollision(m);
          if (dist <= m.radius + nearest.radius + 10) {
            audio.playAoeBlast(0.45);
            st.effects.push({ kind: 'starburst', x: m.x, y: m.y, r: 64, color: m.color, seed: Math.random() * 6, life: 0.3, maxLife: 0.3 });
            this.applyDamage(m.owner, nearest, Math.round(m.damage * 2.2), 145, m.angle, m.color, 'summon');
            st.minions.splice(i, 1);
            continue;
          }
        } else {
          if (dist > m.range * 0.62) {
            m.x = clamp(m.x + (dx / dist) * m.speed * dt, m.radius + 14, WORLD_W - m.radius - 14);
            m.y = clamp(m.y + (dy / dist) * m.speed * dt, m.radius + 14, WORLD_H - m.radius - 14);
            this.resolveObstacleCollision(m);
          }
          m.punchAnim = Math.max(0, (m.punchAnim || 0) - dt);
          m.fireCd -= dt;
          if (m.fireCd <= 0 && dist <= m.range + 45) {
            m.fireCd = m.fireInterval;
            m.punchAnim = 0.22;
            if (this.isNearPlayer(m.x, m.y, 650)) audio.playMinionShot();
            if (m.modifier === 'healer' && m.owner.alive) {
              m.owner.shieldHp = Math.min(180, (m.owner.shieldHp || 0) + 18);
              m.owner.shieldTimer = Math.max(m.owner.shieldTimer || 0, 2.2);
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
              ownerId: m.ownerId,
              owner: m.owner,
              x: m.x + Math.cos(m.angle) * (m.radius + 4),
              y: m.y + Math.sin(m.angle) * (m.radius + 4),
              vx: Math.cos(m.angle) * 520,
              vy: Math.sin(m.angle) * 520,
              angle: m.angle,
              radius: m.fxStyle === 'tail_cannon' ? 8 : 6,
              damage: m.damage,
              knockback: 42,
              color: m.color,
              chroma: m.chroma,
              visualModel: 'orb',
              customPolygon: null,
              fxStyle: mShotFx,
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

    for (let i = st.projectiles.length - 1; i >= 0; i--) {
      const pr = st.projectiles[i];
      if ((st.timeStops || []).some((tz) => tz.ownerId !== pr.ownerId && Math.hypot(pr.x - tz.x, pr.y - tz.y) <= tz.radius + pr.radius)) {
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
          const nextA = curA + clamp(diff, -3.2 * dt, 3.2 * dt);
          pr.vx = Math.cos(nextA) * spd;
          pr.vy = Math.sin(nextA) * spd;
          pr.angle = nextA;
        }
      }

      const prevX = pr.x;
      const prevY = pr.y;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;

      const hitWallX = pr.x < 12 || pr.x > WORLD_W - 12;
      const hitWallY = pr.y < 12 || pr.y > WORLD_H - 12;
      const hitObsObj = pr.pierceWalls ? null : this.findHitObstacle(pr.x, pr.y, pr.radius * 0.8);
      const hitObs = Boolean(hitObsObj);
      if (hitObsObj) {
        damageObstacleVisual(hitObsObj, pr.x, pr.y);
        this.spawnShards(pr.x, pr.y, '#D5CFC5', 4, 140);
      }
      if (hitWallX || hitWallY || hitObs) {
        if ((pr.bouncesLeft || 0) > 0) {
          pr.bouncesLeft -= 1;
          if (hitWallX) pr.vx = -pr.vx;
          if (hitWallY) pr.vy = -pr.vy;
          if (hitObs) {
            if (!this.collidesAnyObstacle(prevX, pr.y, pr.radius * 0.8)) pr.vx = -pr.vx;
            else if (!this.collidesAnyObstacle(pr.x, prevY, pr.radius * 0.8)) pr.vy = -pr.vy;
            else { pr.vx = -pr.vx; pr.vy = -pr.vy; }
          }
          pr.x = clamp(prevX + pr.vx * dt, 14, WORLD_W - 14);
          pr.y = clamp(prevY + pr.vy * dt, 14, WORLD_H - 14);
          pr.angle = Math.atan2(pr.vy, pr.vx);
          if (this.isNearPlayer(pr.x, pr.y, 750)) audio.playRicochet();
          this.spawnShards(pr.x, pr.y, pr.color, 5, 130);
        } else {
          this.spawnShards(pr.x, pr.y, pr.color, 5, 130);
          st.projectiles.splice(i, 1);
          continue;
        }
      }

      if (pr.life <= 0) {
        st.projectiles.splice(i, 1);
        continue;
      }

      let destroyProj = false;
      for (const rw of st.riotWalls || []) {
        if (rw.ownerId === pr.ownerId || rw.hp <= 0) continue;
        const hit = pointToSegmentDist(pr.x, pr.y, rw.x1, rw.y1, rw.x2, rw.y2);
        if (hit.dist <= pr.radius + rw.thickness * 0.5) {
          rw.hp -= pr.damage;
          rw.flash = 0.1;
          if (this.isNearPlayer(pr.x, pr.y, 750)) audio.playShieldBlock();
          this.spawnShards(pr.x, pr.y, rw.color || '#1D5BFF', 6, 155);
          destroyProj = true;
          break;
        }
      }
      if (!destroyProj) {
        for (let di = (st.decoys || []).length - 1; di >= 0; di--) {
          const dc = st.decoys[di];
          if (dc.ownerId === pr.ownerId) continue;
          if (Math.hypot(pr.x - dc.x, pr.y - dc.y) <= pr.radius + dc.radius) {
            if (this.isNearPlayer(dc.x, dc.y, 750)) audio.playShieldBlock();
            this.spawnShards(dc.x, dc.y, dc.color || COMIC_PALETTE.cyan, 10, 185);
            st.floatTexts.push({ x: dc.x, y: dc.y - 30, text: 'DECOY!', bg: COMIC_PALETTE.cyan, size: 13, isComicPop: true, tilt: -0.09, life: 0.58, maxLife: 0.58 });
            st.decoys.splice(di, 1);
            destroyProj = true;
            break;
          }
        }
      }
      if (!destroyProj) {
        for (const b of st.barrels || []) {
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
          if (!target.alive || target.id === pr.ownerId) continue;
          if (pr.hitIds?.has(target.id)) continue;
          if (Math.hypot(pr.x - target.x, pr.y - target.y) <= pr.radius + target.radius) {
            // Shield Parry Modifier: reflects enemy projectiles back at 1.35x speed!
            if (target.shieldHp > 0 && target.shieldModifier === 'parry') {
              pr.ownerId = target.id;
              pr.owner = target;
              pr.vx = -pr.vx * 1.35;
              pr.vy = -pr.vy * 1.35;
              pr.angle = Math.atan2(pr.vy, pr.vx);
              pr.color = COMIC_PALETTE.cyan;
              pr.life = Math.max(pr.life, 0.9);
              pr.hitIds?.clear();
              audio.playParry();
              this.triggerComicImpact(50, pr.angle, false);
              st.floatTexts.push({ x: target.x, y: target.y - 36, text: 'PARRY!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.1, life: 0.65, maxLife: 0.65 });
              break;
            }
            let hitDmg = pr.damage;
            let hitKb = pr.knockback;
            const travelDist = Math.hypot(pr.x - (pr.sx ?? pr.x), pr.y - (pr.sy ?? pr.y));
            if (pr.fxStyle === 'heavy_sniper') {
              const ls = computeSniperLongshotMul(pr.sx, pr.sy, target.x, target.y);
              hitDmg = Math.round(hitDmg * ls.mul);
              if (target.shieldHp > 0) target.shieldHp = Math.max(0, target.shieldHp - Math.round(hitDmg * 0.4));
              if (ls.isLongshot) {
                st.floatTexts.push({ x: target.x, y: target.y - 42, text: `LONGSHOT ×${ls.mul.toFixed(2)}!`, bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.68, maxLife: 0.68 });
              }
            } else if (pr.fxStyle === 'bone_buckshot' && travelDist <= 170) {
              hitKb = Math.round(hitKb * 1.38);
              st.floatTexts.push({ x: target.x, y: target.y - 38, text: '碎骨重擊!', bg: COMIC_PALETTE.yellow, size: 13, isComicPop: true, tilt: 0.08, life: 0.55, maxLife: 0.55 });
            }
            this.applyDamage(pr.owner, target, hitDmg, hitKb, Math.atan2(pr.vy, pr.vx), pr.color, pr.sourceType || 'projectile');
            if (pr.fxStyle === 'nail_gun' && target.alive) {
              const nailRes = addNailStack(target, pr.owner, pr.damage, pr.color);
              if (nailRes.burst) {
                if (this.isNearPlayer(target.x, target.y, 800)) audio.playNailDetonate();
                st.effects.push({ kind: 'starburst', x: target.x, y: target.y, r: 72, color: '#FF6B00', seed: Math.random() * 6, life: 0.3, maxLife: 0.3 });
                this.spawnShards(target.x, target.y, '#FFE600', 14, 210);
                st.floatTexts.push({ x: target.x, y: target.y - 42, text: '3釘爆裂!!', bg: COMIC_PALETTE.orange, size: 15, isComicPop: true, tilt: -0.1, life: 0.72, maxLife: 0.72 });
                for (const other of st.fighters) {
                  if (!other.alive || other.id === pr.ownerId) continue;
                  if (Math.hypot(other.x - target.x, other.y - target.y) <= 72 + other.radius) {
                    this.applyDamage(pr.owner, other, nailRes.burstDmg, 130, Math.atan2(other.y - target.y, other.x - target.x), '#FF6B00', 'projectile');
                  }
                }
              }
            }
            if (pr.modifier === 'pierce') {
              pr.hitIds?.add(target.id);
            } else {
              destroyProj = true;
              break;
            }
          }
        }
      }
      if (!destroyProj) {
        for (const m of st.minions) {
          if (m.ownerId === pr.ownerId || m.hp <= 0) continue;
          if (Math.hypot(pr.x - m.x, pr.y - m.y) <= pr.radius + m.radius) {
            this.damageMinion(m, pr.damage, pr.color);
            if (pr.modifier !== 'pierce') {
              destroyProj = true;
              break;
            }
          }
        }
      }
      if (destroyProj) st.projectiles.splice(i, 1);
    }

    // Step active Tether Chains (Hook Yank, ODM Wall-Zip, Boogie Woogie Swap & Soul Bind!)
    for (let i = (st.tethers || []).length - 1; i >= 0; i--) {
      const th = st.tethers[i];
      if (!th.owner || !th.owner.alive) { st.tethers.splice(i, 1); continue; }
      th.sx = th.owner.x;
      th.sy = th.owner.y;
      th.x += th.vx * dt;
      th.y += th.vy * dt;
      th.life -= dt;
      let done = false;

      const hitEdge = th.x < 16 || th.x > WORLD_W - 16 || th.y < 16 || th.y > WORLD_H - 16;
      const hitWall = hitEdge || (th.fxStyle !== 'shadow_bind' && this.collidesAnyObstacle(th.x, th.y, th.radius * 0.55));
      if (hitWall) {
        if (th.modifier === 'wallZip') {
          if (th.owner.isPlayer || this.isNearPlayer(th.owner.x, th.owner.y, 850)) audio.playOdmLatch();
          const zx = clamp(th.x - Math.cos(th.angle) * (th.owner.radius + 14), th.owner.radius + 18, WORLD_W - th.owner.radius - 18);
          const zy = clamp(th.y - Math.sin(th.angle) * (th.owner.radius + 14), th.owner.radius + 18, WORLD_H - th.owner.radius - 18);
          st.effects.push({ kind: 'smoke_puff', x: th.x, y: th.y, life: 0.3, maxLife: 0.3 });
          this.spawnShards(th.x, th.y, '#FFFFFF', 7, 170);
          st.effects.push({ kind: th.fxStyle === 'odm_grapple' ? 'odm_zip' : 'dash', sx: th.owner.x, sy: th.owner.y, ex: zx, ey: zy, width: 10, color: th.color, chroma: th.chroma, pure: true, life: 0.38, maxLife: 0.38 });
          startDashMotion(th.owner, th.owner.x, th.owner.y, zx, zy, { duration: 0.16, fxStyle: 'odm_grapple', pure: true });
          if (th.owner.isPlayer) applyCameraKick(st, th.angle, 4.2);
          st.floatTexts.push({ x: zx, y: zy - 36, text: '立體機動!!', bg: COMIC_PALETTE.cyan, size: 15, isComicPop: true, tilt: -0.08, life: 0.75, maxLife: 0.75 });
        } else {
          this.spawnShards(th.x, th.y, th.color, 6, 150);
        }
        done = true;
      }

      if (!done) {
        for (const b of st.barrels || []) {
          if (!b.alive) continue;
          if (Math.hypot(th.x - b.x, th.y - b.y) <= th.radius + b.radius) {
            if (th.fxStyle === 'scrap_hook' || !th.fxStyle) {
              if (th.owner.isPlayer || this.isNearPlayer(b.x, b.y, 750)) audio.playHeavyChainDrag();
              const ba = Math.atan2(th.owner.y - b.y, th.owner.x - b.x);
              const pullD = Math.max(0, Math.hypot(th.owner.x - b.x, th.owner.y - b.y) - 72);
              b.x = clamp(b.x + Math.cos(ba) * pullD, b.radius + 16, WORLD_W - b.radius - 16);
              b.y = clamp(b.y + Math.sin(ba) * pullD, b.radius + 16, WORLD_H - b.radius - 16);
              this.spawnShards(b.x, b.y, '#FF3B30', 8, 170);
              st.floatTexts.push({ x: b.x, y: b.y - 26, text: '勾油桶!!', bg: COMIC_PALETTE.yellow, size: 14, isComicPop: true, tilt: -0.08, life: 0.68, maxLife: 0.68 });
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
            this.applyDamage(th.owner, target, th.damage, 45, th.angle, th.color, 'projectile');
            if (target.alive && (target.spawnInvuln || 0) <= 0 && target.dodgeInvuln <= 0) {
              if (hasSuperArmor(target)) {
                st.floatTexts.push({ x: target.x, y: target.y - 36, text: '霸體免疫!', bg: COMIC_PALETTE.yellow, size: 13, isComicPop: true, tilt: -0.08, life: 0.6, maxLife: 0.6 });
              } else if (th.modifier === 'swap') {
                if (th.owner.isPlayer || target.isPlayer || this.isNearPlayer(th.owner.x, th.owner.y, 900)) audio.playClapSwap();
                const ox = th.owner.x;
                const oy = th.owner.y;
                const tx0 = target.x;
                const ty0 = target.y;
                st.afterimages.push({ x: ox, y: oy, angle: th.owner.angle, pure: true, chroma: th.chroma, segIdx: 0, life: 0.22, maxLife: 0.22 });
                st.afterimages.push({ x: tx0, y: ty0, angle: target.angle, pure: true, chroma: th.chroma, segIdx: 1, life: 0.22, maxLife: 0.22 });
                th.owner.x = tx0;
                th.owner.y = ty0;
                target.x = ox;
                target.y = oy;
                this.resolveObstacleCollision(th.owner);
                this.resolveObstacleCollision(target);
                st.effects.push({ kind: 'swap_clap', sx: ox, sy: oy, ex: th.owner.x, ey: th.owner.y, color: th.color, chroma: th.chroma, life: 0.44, maxLife: 0.44 });
                st.floatTexts.push({ x: th.owner.x, y: th.owner.y - 42, text: 'CLAP!', bg: '#9B4DFF', size: 16, isComicPop: true, tilt: -0.08, life: 0.78, maxLife: 0.78 });
                if (th.owner.isPlayer || target.isPlayer) this.triggerComicImpact(55, th.angle, false);
              } else if (th.fxStyle === 'shadow_bind') {
                if (th.owner.isPlayer || target.isPlayer || this.isNearPlayer(target.x, target.y, 850)) audio.playShadowRoot();
                target.rootTimer = Math.max(target.rootTimer || 0, 1.2);
                st.effects.push({ kind: 'shadow_bind_hit', sx: th.owner.x, sy: th.owner.y, ex: target.x, ey: target.y, life: 0.52, maxLife: 0.52 });
                st.floatTexts.push({ x: target.x, y: target.y - 38, text: '影子定身 1.2s!!', bg: '#222222', size: 14, isComicPop: true, tilt: -0.08, life: 0.82, maxLife: 0.82 });
              } else {
                if (th.owner.isPlayer || target.isPlayer || this.isNearPlayer(target.x, target.y, 850)) {
                  if (!th.fxStyle || th.fxStyle === 'scrap_hook') audio.playHeavyChainDrag();
                  else audio.playChainLatch();
                }
                const pdx = th.owner.x - target.x;
                const pdy = th.owner.y - target.y;
                const pDist = Math.hypot(pdx, pdy) || 1;
                const moveDist = Math.max(0, pDist - 64) * th.pullRatio;
                const steps = 10;
                for (let sIdx = 0; sIdx < steps; sIdx++) {
                  const nx = clamp(target.x + (pdx / pDist) * (moveDist / steps), target.radius + 14, WORLD_W - target.radius - 14);
                  const ny = clamp(target.y + (pdy / pDist) * (moveDist / steps), target.radius + 14, WORLD_H - target.radius - 14);
                  if (this.collidesAnyObstacle(nx, ny, target.radius)) break;
                  target.x = nx;
                  target.y = ny;
                }
                target.slowTimer = Math.max(target.slowTimer || 0, 0.4);
                const latchLabel = th.fxStyle === 'kurapika_chain' ? '律法鎖鏈!!' : 'HOOKED!!';
                st.floatTexts.push({ x: target.x, y: target.y - 38, text: latchLabel, bg: COMIC_PALETTE.yellow, size: 15, isComicPop: true, tilt: -0.08, life: 0.78, maxLife: 0.78 });
                if (th.modifier === 'soulBind') {
                  st.soulBinds.push({
                    owner: th.owner,
                    target,
                    sx: th.owner.x,
                    sy: th.owner.y,
                    tx: target.x,
                    ty: target.y,
                    maxDist: 205,
                    color: th.color,
                    fxStyle: th.fxStyle || '',
                    life: th.bindDuration,
                    maxLife: th.bindDuration,
                  });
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

    // Step active Soul Bind Chains (2.5s leash; forcefully snapping deals +38 burst damage!)
    for (let i = (st.soulBinds || []).length - 1; i >= 0; i--) {
      const sb = st.soulBinds[i];
      sb.life -= dt;
      if (!sb.owner?.alive || !sb.target?.alive || sb.life <= 0) {
        st.soulBinds.splice(i, 1);
        continue;
      }
      sb.sx = sb.owner.x;
      sb.sy = sb.owner.y;
      sb.tx = sb.target.x;
      sb.ty = sb.target.y;
      const dx = sb.target.x - sb.owner.x;
      const dy = sb.target.y - sb.owner.y;
      const dist = Math.hypot(dx, dy);
      if (dist > sb.maxDist + 34) {
        if (sb.owner.isPlayer || sb.target.isPlayer) audio.playChainSnap();
        this.spawnShards(sb.target.x, sb.target.y, '#FF1E6E', 16, 230);
        st.floatTexts.push({ x: sb.target.x, y: sb.target.y - 42, text: '斷鏈爆裂 +38!!', bg: '#FF1E6E', size: 15, isComicPop: true, tilt: -0.08, life: 0.85, maxLife: 0.85 });
        this.applyDamage(sb.owner, sb.target, 38, 135, Math.atan2(dy, dx), '#FF1E6E', 'projectile');
        st.soulBinds.splice(i, 1);
        continue;
      } else if (dist > sb.maxDist) {
        const pull = (dist - sb.maxDist) * 7.5;
        sb.target.kbVx -= (dx / dist) * pull * dt * 12;
        sb.target.kbVy -= (dy / dist) * pull * dt * 12;
      }
    }

    for (let i = st.muzzleFlashes.length - 1; i >= 0; i--) {
      st.muzzleFlashes[i].life -= dt;
      if (st.muzzleFlashes[i].life <= 0) st.muzzleFlashes.splice(i, 1);
    }
    updateBattlefieldDecals(st.decals, dt);
    for (const obs of st.obstacles || []) {
      if (obs.shakeTimer > 0) obs.shakeTimer = Math.max(0, obs.shakeTimer - dt);
    }
    for (let i = st.scorchMarks.length - 1; i >= 0; i--) {
      st.scorchMarks[i].life -= dt;
      if (st.scorchMarks[i].life <= 0) st.scorchMarks.splice(i, 1);
    }
    for (let i = st.effects.length - 1; i >= 0; i--) {
      st.effects[i].life -= dt;
      if (st.effects[i].life <= 0) st.effects.splice(i, 1);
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
    for (let i = st.killFeed.length - 1; i >= 0; i--) {
      st.killFeed[i].life -= dt;
      if (st.killFeed[i].life <= 0) st.killFeed.splice(i, 1);
    }

    this.updateCamera(p, dt);
  }

  render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const st = this.state;
    const pats = getComicPatterns(ctx);

    ctx.save();
    ctx.fillStyle = '#DDD7CC';
    ctx.fillRect(0, 0, w, h);

    const shakeScale = getScreenShakeScale();
    const rawShakeX = (st.shake > 0.1 ? (Math.random() - 0.5) * Math.min(7, st.shake) * 0.9 : 0) + st.shakeDirX;
    const rawShakeY = (st.shake > 0.1 ? (Math.random() - 0.5) * Math.min(7, st.shake) * 0.9 : 0) + st.shakeDirY;
    const shakeX = clamp(rawShakeX, -4.5, 4.5) * shakeScale + (st.camKickX || 0);
    const shakeY = clamp(rawShakeY, -4.5, 4.5) * shakeScale + (st.camKickY || 0);
    const zoom = st.finishCam ? 1 + (1 - st.finishCam.timer / st.finishCam.maxTimer) * 0.22 : 1;
    ctx.translate(w / 2, h / 2);
    if (zoom !== 1) ctx.scale(zoom, zoom);
    ctx.translate(-st.camera.x + shakeX, -st.camera.y + shakeY);

    drawThemedMapBackdrop(ctx, WORLD_W, WORLD_H, st.mapId || 'arena');
    drawBattlefieldDecals(ctx, st.decals);
    for (const wp of st.waterPuddles || []) {
      const a = clamp((wp.life || 0) / (wp.maxLife || 3), 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.72 * a;
      ctx.beginPath();
      ctx.ellipse(wp.x, wp.y, wp.radius, wp.radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#00D4FF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.stroke();
      ctx.restore();
    }
    for (const sc of st.scorchMarks) {
      if (sc.fxStyle === 'table_flip') drawComicTableCrater(ctx, sc);
      else drawComicScorch(ctx, sc);
    }
    for (const os of st.oilSlicks || []) drawOilSlickFx(ctx, os, st.elapsed);
    for (const hz of st.hazardZones || []) {
      if (hz.fxStyle === 'shrine_domain') drawComicShrineZone(ctx, hz, st.elapsed);
      else drawComicHazardZone(ctx, hz);
    }
    for (const vz of st.vortexZones || []) drawComicVortexZone(ctx, vz, st.elapsed);
    renderUltimateGroundLayer(ctx, st);
    for (const tz of st.timeStops || []) drawComicTimeStopZone(ctx, tz);
    for (const pad of st.pads || []) drawComicBoostPad(ctx, pad, st.elapsed);
    if (st.koth) drawComicKothZone(ctx, st.koth, st.elapsed);

    if (!st.koth?.enabled) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-400, -400, WORLD_W + 800, WORLD_H + 800);
      ctx.arc(st.zone.x, st.zone.y, st.zone.radius, 0, Math.PI * 2, true);
      ctx.fillStyle = pats.hatchDanger;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(st.zone.x, st.zone.y, st.zone.radius, 0, Math.PI * 2);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.setLineDash([16, 10]);
      ctx.stroke();
      ctx.strokeStyle = COMIC_PALETTE.enemyPink;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    for (const obs of st.obstacles) drawThemedObstacle(ctx, obs, st.elapsed);
    for (const rw of st.riotWalls || []) drawRiotWallFx(ctx, rw, st.elapsed);
    for (const dc of st.decoys || []) drawDecoyCloneFx(ctx, dc, st.elapsed, dc.avatar);
    for (const b of st.barrels || []) drawComicBarrel(ctx, b);
    if (st.airdrop) drawComicAirdrop(ctx, st.airdrop, st.elapsed);

    for (const g of st.grenades) {
      drawComicHalftoneTelegraph(ctx, g.tx, g.ty, g.radius, 1 - g.timer / g.duration);
    }
    for (const tel of st.telegraphs) {
      const progress = clamp(1 - tel.timer / tel.duration, 0, 1);
      if (tel.kind === 'aoe') drawComicHalftoneTelegraph(ctx, tel.tx, tel.ty, tel.radius, progress);
      else drawComicLineTelegraph(ctx, tel.sx, tel.sy, tel.tx, tel.ty, tel.width, progress, tel.fxStyle || '');
    }
    renderUltimateTelegraphLayer(ctx, st);

    // MOBA Mobile Touch Drag-to-Aim Live Skill Range & Landing Prediction!
    if (this.touchAimPreview && st.player && st.player.alive && !st.matchOver) {
      const tp = this.touchAimPreview;
      const aimA = tp.angle != null ? tp.angle : st.player.angle;
      const aimD = 90 + (tp.distRatio || 0.72) * 290;
      const tx = st.player.x + Math.cos(aimA) * aimD;
      const ty = st.player.y + Math.sin(aimA) * aimD;
      if (tp.actionKey === 'ult') {
        drawUltimateGhostPreview(ctx, st.player.x, st.player.y, tx, ty, st.player.ultEval || evaluateUltimate(DEFAULT_ULTIMATE), 0.92, tp.cancelled);
      } else if (typeof tp.actionKey === 'number' && st.player.skillEvals?.[tp.actionKey]) {
        ctx.save();
        if (tp.cancelled) ctx.filter = 'hue-rotate(140deg) saturate(1.8)';
        drawSkillGhostPreview(ctx, st.player.x, st.player.y, tx, ty, st.player.skillEvals[tp.actionKey], 0.92);
        ctx.restore();
      }
    }

    for (const ai of st.afterimages) drawComicChromaticGhost(ctx, ai, drawStandardFighter, st.elapsed);

    for (const ef of st.effects) {
      const alpha = clamp(ef.life / ef.maxLife, 0, 1);
      const efColor = ef.chroma ? resolveChromaColor(ef.chroma, ef.color, st.elapsed, ef.seed || 0) : ef.color;
      if (ef.kind === 'starburst') drawComicStarburst(ctx, ef.x, ef.y, ef.r, efColor, alpha, ef.seed);
      else if (ef.kind === 'shield_wave') drawComicShieldWave(ctx, ef.x, ef.y, ef.r, efColor, alpha);
      else if (ef.kind === 'beam') drawComicBeam(ctx, { ...ef, color: efColor });
      else if (ef.kind === 'serious_punch') drawComicSeriousPunch(ctx, { ...ef, color: efColor });
      else if (ef.kind === 'thunder_dash') drawComicThunderDash(ctx, { ...ef, color: efColor }, st.elapsed);
      else if (ef.kind === 'instant_tp') drawComicInstantTp(ctx, { ...ef, color: efColor }, st.elapsed);
      else if (ef.kind === 'smoke_puff') drawComicSmokePuff(ctx, ef);
      else if (ef.kind === 'awaken_pillar') drawAwakenPillarFx(ctx, ef);
      else if (ef.kind === 'melee_clash') drawMeleeClashFx(ctx, ef);
      else if (ef.kind === 'cross_slash') drawComicCrossSlash(ctx, ef, st.elapsed);
      else if (ef.kind === 'deflect_star') drawComicDeflectStar(ctx, ef);
      else if (ef.kind === 'melee_slash') drawMeleeSlashFx(ctx, { ...ef, color: efColor }, st.elapsed);
      else if (ef.kind === 'swap_clap') drawSwapClapFx(ctx, { ...ef, color: efColor });
      else if (ef.kind === 'odm_zip') drawOdmZipFx(ctx, { ...ef, color: efColor });
      else if (ef.kind === 'shadow_bind_hit') drawShadowBindHitFx(ctx, ef);
      else if (ef.kind === 'table_flip_wave') drawTableFlipWaveFx(ctx, { ...ef, color: efColor });
      else drawComicDashTrail(ctx, ef, st.elapsed);
    }
    for (const rb of st.rollingBalls || []) drawRollingWreckingBallFx(ctx, rb, st.elapsed);
    for (const sb of st.soulBinds || []) drawSoulBindLink(ctx, sb, st.elapsed);
    for (const th of st.tethers || []) drawTetherChain(ctx, th, st.elapsed);

    for (const m of st.minions) {
      const ownerAv = m.owner?.avatar || st.fighters.find((ft) => ft.id === m.ownerId)?.avatar || null;
      if (!drawAnimeMinion(ctx, m, st.elapsed, ownerAv)) drawSummonMinion(ctx, m);
    }

    for (const f of st.fighters) {
      if (!f.alive) continue;
      let dashCharges = 0;
      let dashMaxCharges = 0;
      for (let s = 0; s < SKILL_SLOT_COUNT; s++) {
        if ((f.maxCharges?.[s] || 1) > dashMaxCharges) {
          dashMaxCharges = f.maxCharges[s];
          dashCharges = (f.cooldowns?.[s] || 0) > 0 ? 0 : f.charges[s];
        }
      }
      if (f.shieldHp > 0 && f.shieldFxStyle === 'hero_cape') {
        drawComicFighterAura(ctx, f.x, f.y, f.radius, 'hero_cape', f.angle, st.elapsed);
      }
      drawAvatarFighter(ctx, f.x, f.y, f.angle, f.avatar, {
        radius: f.radius,
        accent: f.accent,
        flash: f.flash,
        shieldHp: f.shieldHp,
        shieldPattern: pats.halftoneCyan,
        outlineColor: f.isPlayer ? getSelectedOutlineColor() : '#111111',
        alpha: f.dodgeInvuln ? 0.52 : 1,
        isEnemy: !f.isPlayer,
        squashX: f.squashX || 1,
        squashY: f.squashY || 1,
        leanAngle: f.leanAngle || 0,
        spinAngle: f.spinAngle || 0,
        dashDragX: f.dashDragX || 0,
        dashDragY: f.dashDragY || 0,
        recoilX: f.recoilX || 0,
        recoilY: f.recoilY || 0,
        chargeVibe: f.chargeVibe || 0,
        shieldPopScale: getShieldPopScale(f),
        shieldHitTimer: f.shieldHitTimer || 0,
        shieldHitAngle: f.shieldHitAngle || 0,
        moving: Math.hypot(f.vx || 0, f.vy || 0) > 40,
        walkPhase: f.walkPhase || 0,
        expression: f.expr || 'idle',
        lowHp: f.hp / f.maxHp < 0.25,
        time: st.elapsed,
        dashCharges: f.isPlayer ? dashCharges : 0,
        dashMaxCharges: f.isPlayer ? dashMaxCharges : 0,
      });
      if (f.shieldHp > 0 && f.shieldChroma) {
        const sc = resolveChromaColor(f.shieldChroma, COMIC_PALETTE.cyan, st.elapsed, 0);
        ctx.save();
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius + 9, 0, Math.PI * 2);
        ctx.strokeStyle = COMIC_PALETTE.ink;
        ctx.lineWidth = 3.0;
        ctx.stroke();
        ctx.strokeStyle = sc;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }
      if ((f.awakenTimer || 0) > 0) {
        drawUltAwakenAura(ctx, f.x, f.y, f.radius, st.elapsed);
      }
      if (f.meleeCharge) {
        drawMeleeChargeOverlay(ctx, f.x, f.y, f.angle, f.meleeCharge, st.elapsed);
      }
      if ((f.hakiStacks || 0) > 0) {
        drawHakiPips(ctx, f.x, f.y, f.hakiStacks, st.elapsed);
      }
      if ((st.timeStops || []).some((tz) => tz.ownerId !== f.id && Math.hypot(f.x - tz.x, f.y - tz.y) <= tz.radius + f.radius)) {
        drawTimeFreezeBrackets(ctx, f.x, f.y, f.radius);
      }
      if ((f.spawnInvuln || 0) > 0) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(st.elapsed * 4.5);
        ctx.beginPath();
        ctx.arc(0, 0, f.radius + 11, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 230, 0, 0.16)';
        ctx.fill();
        ctx.strokeStyle = COMIC_PALETTE.ink;
        ctx.lineWidth = 4;
        ctx.setLineDash([9, 7]);
        ctx.stroke();
        ctx.strokeStyle = COMIC_PALETTE.yellow;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (f.shieldHp > 0 && f.shieldFxStyle && f.shieldFxStyle !== 'hero_cape') {
        drawComicFighterAura(ctx, f.x, f.y, f.radius, f.shieldFxStyle, f.angle, st.elapsed);
      }
      if (hasSuperArmor(f)) drawSuperArmorAuraFx(ctx, f.x, f.y, f.radius, st.elapsed);
      if ((f.rootTimer || 0) > 0) drawShadowRootFx(ctx, f.x, f.y, f.radius, st.elapsed);
      const nailObj = f.nailData?.stacks > 0 ? f.nailData : (f.nailStacks > 0 ? { stacks: f.nailStacks } : null);
      if (nailObj) drawEmbeddedNailsFx(ctx, f.x, f.y, f.radius, nailObj, st.elapsed);
      if ((f.markTimer || 0) > 0) drawComicPlasmaMark(ctx, f.x, f.y, st.elapsed);
      for (const im of st.iaidoMarks || []) {
        if (im.targetId === f.id) {
          const prog = im.progress != null ? im.progress : 1 - im.timer / im.maxTimer;
          drawComicIaidoMarks(ctx, f.x, f.y, prog);
        }
      }

      ctx.save();
      const barW = 58;
      const barY = f.y - f.radius - 20;
      ctx.fillStyle = COMIC_PALETTE.ink;
      ctx.fillRect(f.x - barW / 2 - 2, barY - 2, barW + 4, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(f.x - barW / 2, barY, barW, 6);
      ctx.fillStyle = f.isPlayer ? COMIC_PALETTE.lime : COMIC_PALETTE.enemyPink;
      ctx.fillRect(f.x - barW / 2, barY, barW * clamp(f.hp / f.maxHp, 0, 1), 6);
      if (f.shieldHp > 0) {
        ctx.fillStyle = COMIC_PALETTE.cyan;
        ctx.fillRect(f.x - barW / 2, barY, barW * clamp(f.shieldHp / f.maxHp, 0, 1), 6);
      }
      ctx.font = '900 12px Impact, "Arial Black", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.strokeText(f.name, f.x, barY - 5);
      ctx.fillStyle = COMIC_PALETTE.ink;
      ctx.fillText(f.name, f.x, barY - 5);
      ctx.restore();
    }

    renderUltimateTopLayer(ctx, st, WORLD_W, WORLD_H, (id) => st.fighters.find((ft) => ft.id === id));
    for (const mf of st.muzzleFlashes) drawComicMuzzleFlash(ctx, mf, st.elapsed);
    for (let pi = 0; pi < st.projectiles.length; pi++) {
      const pr = st.projectiles[pi];
      const liveCol = pr.chroma ? resolveChromaColor(pr.chroma, pr.color, st.elapsed, pi) : pr.color;
      if (pr.isSwordWave) drawSwordWaveProjectile(ctx, { ...pr, color: liveCol });
      else if (!drawAnimeProjectile(ctx, { ...pr, color: liveCol }, st.elapsed)) {
        drawSkillProjectile(ctx, pr.x, pr.y, pr.angle || 0, pr.radius, liveCol, pr.visualModel, pr.customPolygon);
      }
    }
    for (let gi = 0; gi < st.grenades.length; gi++) {
      const g = st.grenades[gi];
      const gCol = g.chroma ? resolveChromaColor(g.chroma, g.color, st.elapsed, gi) : g.color;
      if (!drawAnimeGrenade(ctx, { ...g, color: gCol }, st.elapsed)) drawThrownGrenade(ctx, { ...g, color: gCol });
    }
    for (const pt of st.particles) drawComicShard(ctx, pt);
    for (const ft of st.floatTexts) drawComicFloatText(ctx, ft);

    ctx.restore();

    // Player-Only Comic Combo Badge (Right-Mid Fixed Area — Never Blocks Combat!)
    if (!st.matchOver && st.playerCombo) {
      drawPlayerComboHud(ctx, w, h, st.playerCombo, st.elapsed);
    }

    // Top-right minimal auto-fading Kill Feed (max 3 entries, tucked cleanly under ESC button)
    st.killFeed.slice(0, 3).forEach((entry, idx) => {
      ctx.save();
      ctx.globalAlpha = clamp(entry.life, 0, 1);
      const bx = w - 236;
      const by = 56 + idx * 30;
      ctx.fillStyle = COMIC_PALETTE.ink;
      ctx.fillRect(bx + 3, by + 3, 220, 24);
      ctx.fillStyle = COMIC_PALETTE.yellow;
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, 220, 24);
      ctx.strokeRect(bx, by, 220, 24);
      ctx.fillStyle = COMIC_PALETTE.ink;
      ctx.font = '900 11.5px Impact, "Arial Black", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(entry.text, bx + 9, by + 16);
      ctx.restore();
    });

    this.renderMiniMap(ctx, w, h);

    // Diegetic comic crosshair + Cooldown-Reject ring right beside mouse cursor!
    if (!st.matchOver) {
      drawComicCrosshair(ctx, this.mouseScreen.x, this.mouseScreen.y, Boolean(st.cursorReject));
      if (st.cursorReject) drawCursorCdReject(ctx, st.cursorReject);
    }

    // KOTH Respawn Countdown Banner when player is waiting to respawn
    if (st.koth?.enabled && st.player && !st.player.alive && !st.matchOver && !st.finishCam) {
      const rem = Math.max(0, st.player.respawnTimer || 0);
      const pct = clamp(1 - rem / 3.0, 0, 1);
      ctx.save();
      const bw = 310;
      const bh = 68;
      const bx = (w - bw) / 2;
      const by = h * 0.24;
      ctx.fillStyle = COMIC_PALETTE.ink;
      ctx.fillRect(bx + 5, by + 5, bw, bh);
      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 3.5;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);

      ctx.fillStyle = '#FF1E6E';
      ctx.font = '900 18px Impact, "Arial Black", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`陣亡！${rem.toFixed(1)} 秒後重返熱區`, w / 2, by + 26);

      ctx.fillStyle = '#E2DDD5';
      ctx.fillRect(bx + 18, by + 40, bw - 36, 14);
      ctx.fillStyle = COMIC_PALETTE.lime;
      ctx.fillRect(bx + 18, by + 40, (bw - 36) * pct, 14);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 18, by + 40, bw - 36, 14);
      ctx.restore();
    }

    // 1.2s READY... FIGHT! Comic Countdown Banner
    if ((st.introTimer || 0) > 0 && !st.matchOver) {
      const isFight = st.introTimer <= 0.35;
      const text = isFight ? 'FIGHT!!' : 'READY...';
      ctx.save();
      ctx.translate(w / 2, h * 0.36);
      ctx.rotate(-0.05);
      const pop = isFight ? 1.15 : 1 + Math.sin(st.introTimer * 10) * 0.05;
      ctx.scale(pop, pop);
      ctx.font = '900 66px Impact, "Arial Black", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.fillStyle = COMIC_PALETTE.ink;
      ctx.fillText(text, 6, 6);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 10;
      ctx.strokeText(text, 0, 0);
      ctx.fillStyle = isFight ? COMIC_PALETTE.lime : COMIC_PALETTE.yellow;
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }

    // Freeze-frame comic halftone backdrop when match is over
    if (st.matchOver) drawFreezeComicBackdrop(ctx, w, h);

    renderUltimateOverlay(ctx, w, h, st);
  }

  renderMiniMap(ctx, canvasW, canvasH) {
    const st = this.state;
    const mw = 152;
    const mh = Math.round((WORLD_H / WORLD_W) * mw);
    const ox = canvasW - mw - 18;
    const oy = canvasH - mh - 18;
    const sx = mw / WORLD_W;
    const sy = mh / WORLD_H;

    ctx.save();
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillRect(ox + 4, oy + 4, mw, mh);
    ctx.fillStyle = COMIC_PALETTE.paper;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.fillRect(ox, oy, mw, mh);
    ctx.strokeRect(ox, oy, mw, mh);

    ctx.fillStyle = '#C9C2B6';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1;
    for (const obs of st.obstacles) {
      ctx.fillRect(ox + obs.x * sx, oy + obs.y * sy, obs.w * sx, obs.h * sy);
      ctx.strokeRect(ox + obs.x * sx, oy + obs.y * sy, obs.w * sx, obs.h * sy);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, mw, mh);
    ctx.clip();
    if (st.koth?.enabled) {
      ctx.beginPath();
      ctx.arc(ox + st.koth.x * sx, oy + st.koth.y * sy, st.koth.radius * sx, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(29, 91, 255, 0.22)';
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.playerBlue;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(ox + st.zone.x * sx, oy + st.zone.y * sy, st.zone.radius * sx, 0, Math.PI * 2);
      ctx.strokeStyle = COMIC_PALETTE.enemyPink;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    for (const m of st.minions) {
      ctx.fillStyle = m.isEnemy ? COMIC_PALETTE.enemyPink : COMIC_PALETTE.lime;
      ctx.beginPath();
      ctx.arc(ox + m.x * sx, oy + m.y * sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const f of st.fighters) {
      if (!f.alive) continue;
      ctx.fillStyle = f.isPlayer ? COMIC_PALETTE.playerBlue : COMIC_PALETTE.enemyPink;
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ox + f.x * sx, oy + f.y * sy, f.isPlayer ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  updateHud() {
    const st = this.state;
    const p = st.player;
    if (!p) return;
    const aliveCount = st.fighters.filter((f) => f.alive).length;
    const sec = Math.floor(st.elapsed);
    const timeStr = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

    if (st.mode === '1v1' || st.mode === 'online') {
      const rival = st.fighters.find((f) => !f.isPlayer) || st.fighters[1];
      this.hud.vsP1Name.textContent = p.name;
      this.hud.vsP1Hp.style.width = `${clamp(p.hp / p.maxHp, 0, 1) * 100}%`;
      this.hud.vsTimer.textContent = timeStr;
      this.renderPortraitCanvas(this.hud.hudAvatarP1, p.avatar, {
        expression: p.expr || 'idle',
        outlineColor: getSelectedOutlineColor(),
        lowHp: p.hp / p.maxHp < 0.25,
        time: st.elapsed,
      });
      if (rival) {
        this.hud.vsP2Name.textContent = rival.name;
        this.hud.vsP2Hp.style.width = `${clamp(rival.hp / rival.maxHp, 0, 1) * 100}%`;
        this.renderPortraitCanvas(this.hud.hudAvatarP2, rival.avatar, {
          flipX: true,
          expression: rival.expr || 'idle',
          lowHp: rival.hp / rival.maxHp < 0.25,
          time: st.elapsed,
        });
      }
    } else {
      this.hud.aliveLabel.textContent = `剩餘 ${aliveCount} / ${st.totalCount}`;
      this.hud.timerLabel.textContent = timeStr;
      this.hud.killsLabel.textContent = `擊殺 ${p.kills}`;
    }

    if (st.koth?.enabled) {
      this.hud.zoneLabel.classList.remove('hidden');
      this.hud.zoneLabel.textContent = st.koth.overtime
        ? '延長加時!'
        : `熱區剩餘 ${Math.max(0, Math.ceil(st.koth.timeLeft ?? 90))}s`;
    } else {
      const outOfZone = Math.hypot(p.x - st.zone.x, p.y - st.zone.y) > st.zone.radius;
      this.hud.zoneLabel.classList.toggle('hidden', !outOfZone && st.elapsed < (st.zone.shrinkDelay || 8));
      this.hud.zoneLabel.textContent = outOfZone ? '毒圈外!' : '縮圈中';
    }

    const hpPct = clamp(p.hp / p.maxHp, 0, 1);
    const shPct = clamp(p.shieldHp / p.maxHp, 0, 1);
    this.hud.hpText.textContent =
      p.shieldHp > 0 ? `${Math.ceil(p.hp)} (+${Math.ceil(p.shieldHp)}) / ${p.maxHp}` : `${Math.ceil(p.hp)} / ${p.maxHp}`;
    this.hud.hpFill.style.width = `${hpPct * 100}%`;
    if (this.hud.shieldFill) this.hud.shieldFill.style.width = `${shPct * 100}%`;

    for (let i = 0; i < SKILL_SLOT_COUNT; i++) {
      const cd = p.cooldowns[i] || 0;
      const maxCd = p.maxCooldowns[i] || 1;
      const ratio = clamp(cd / maxCd, 0, 1);
      this.hud.cdArcs[i].style.strokeDashoffset = String(ARC_CIRCUMFERENCE * ratio);
      const skillColor = this.isOnline
        ? this.onlineSkillMeta[i]?.color || COMIC_PALETTE.playerBlue
        : p.skillEvals[i]?.skill.color || COMIC_PALETTE.playerBlue;
      this.hud.cdArcs[i].style.stroke = cd > 0 ? COMIC_PALETTE.enemyPink : skillColor;

      const maxSeg = p.maxCharges[i] || 1;
      const curSeg = cd > 0 ? 0 : p.charges[i] || 0;
      if (cd > 0) this.hud.cdTexts[i].textContent = `${cd.toFixed(1)}s`;
      else if (maxSeg > 1) this.hud.cdTexts[i].textContent = `${curSeg}/${maxSeg}`;
      else this.hud.cdTexts[i].textContent = 'OK';

      const pipEl = this.hud.dashPips[i];
      if (pipEl) {
        if (maxSeg > 1) {
          pipEl.innerHTML = Array.from({ length: maxSeg }, (_, idx) => `<span class="dash-pip${idx < curSeg ? ' filled' : ''}"></span>`).join('');
        } else pipEl.innerHTML = '';
      }
    }

    // Update Q Ultimate HUD energy gauge & Touch Overlay pads!
    if (this.hud.ultCard && this.hud.ultArc && this.hud.ultText) {
      const pct = clamp(p.ultEnergy || 0, 0, 100);
      const isReady = pct >= 100;
      this.hud.ultCard.classList.toggle('ready', isReady);
      this.hud.ultArc.style.strokeDashoffset = String(ARC_CIRCUMFERENCE * (1 - pct / 100));
      this.hud.ultText.textContent = isReady ? 'READY!' : `${Math.floor(pct)}%`;
    }
    this.touchControls?.syncHud(p);
  }
}
