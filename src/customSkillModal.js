// customSkillModal.js — Modular Category-Strict Custom Skill & Anime VFX Appearance Creator

import {
  SKILL_BLUEPRINTS,
  SKILL_CATEGORIES,
  SKILL_LIMITS,
  SLOT_LABELS,
  clampParamToBudget,
  createSkillId,
  drawSkillProjectile,
  drawSummonMinion,
  drawThrownGrenade,
  evaluateSkill,
  findAppearanceForSkill,
  getAppearancesForType,
  normalizeSkillName,
  sanitizeCustomPolygon,
  sanitizeSkill,
} from './balance.js';
import { categoryIconHtml, skillIconHtml } from './icons.js';
import {
  COMIC_PALETTE,
  drawAnimeGrenade,
  drawAnimeMinion,
  drawAnimeProjectile,
  drawComicBeam,
  drawComicFighterAura,
  drawComicIaidoMarks,
  drawComicInstantTp,
  drawComicSeriousPunch,
  drawComicShrineZone,
  drawComicSmokePuff,
  drawComicTableCrater,
  drawComicThunderDash,
  drawComicTimeStopZone,
  drawComicVortexZone,
} from './comicFx.js';
import { drawAvatarFighter } from './avatar.js';
import { drawMeleeSlashFx, drawSwapClapFx, drawTetherChain } from './stierFx.js';
import { audio } from './audio.js';

export class CustomSkillModalController {
  constructor(hooks) {
    this.hooks = hooks; // { getActiveSkill, getActiveSlot, getPlayerAvatar, getSavedCustomSkills, getElapsed, findEquippedSlot, triggerDuplicateBlock, onEquipSlot, onSaveCustomSkill, onQuickEquipBlueprint }
    this.selectedAppId = 'shard';
    this.el = {
      modal: document.getElementById('custom-skill-modal'),
      btnClose: document.getElementById('btn-close-custom-modal'),
      previewCanvas: document.getElementById('model-preview-canvas'),
      nameInput: document.getElementById('cs-name'),
      typeInput: document.getElementById('cs-type'),
      typePills: document.querySelectorAll('#cs-type-pills .cs-type-pill'),
      appearanceGrid: document.getElementById('cs-appearance-grid'),
      appLabel: document.getElementById('cs-app-label'),
      appDesc: document.getElementById('cs-app-desc'),
      libTitle: document.getElementById('cs-lib-title'),
      polyWrap: document.getElementById('cs-poly-wrap'),
      polyInput: document.getElementById('cs-poly-input'),
      btnEquip0: document.getElementById('btn-cs-equip-0'),
      btnEquip1: document.getElementById('btn-cs-equip-1'),
      btnEquip2: document.getElementById('btn-cs-equip-2'),
      btnSave: document.getElementById('btn-cs-save'),
      feedback: document.getElementById('cs-feedback'),
      libraryList: document.getElementById('cs-library-list'),
    };
    this.bindEvents();
  }

  bindEvents() {
    this.el.btnClose?.addEventListener('click', () => this.close());
    this.el.modal?.addEventListener('click', (e) => {
      if (e.target === this.el.modal) this.close();
    });

    this.el.typePills?.forEach((pill) => {
      pill.addEventListener('click', () => {
        audio.playUiClick();
        const nextType = pill.dataset.type;
        this.el.typeInput.value = nextType;
        this.el.typePills.forEach((p) => p.classList.toggle('active', p.dataset.type === nextType));
        const apps = getAppearancesForType(nextType);
        this.selectedAppId = apps[0].id;
        this.renderAppearancePicker();
        this.renderPreview();
        this.renderLibrary();
      });
    });

    this.el.polyInput?.addEventListener('input', () => this.renderPreview());

    const applyToSlot = (slotIdx) => {
      const built = this.buildFromModal(false);
      if (!built.ok) {
        audio.playWarning();
        this.el.feedback.textContent = built.reason;
        this.el.feedback.className = 'code-feedback err';
        return;
      }
      const conflict = this.hooks.findEquippedSlot(built.skill, slotIdx);
      if (conflict !== -1) {
        this.hooks.triggerDuplicateBlock(
          conflict,
          `不可攜帶重複技能！「${built.skill.name}」已裝備於 ${SLOT_LABELS[conflict]}`
        );
        this.el.feedback.textContent = `不可攜帶重複技能：「${built.skill.name}」已裝備於 ${SLOT_LABELS[conflict]}`;
        this.el.feedback.className = 'code-feedback err';
        return;
      }
      audio.playUiClick();
      this.hooks.onEquipSlot(slotIdx, built.skill);
      this.close();
    };

    this.el.btnEquip0?.addEventListener('click', () => applyToSlot(0));
    this.el.btnEquip1?.addEventListener('click', () => applyToSlot(1));
    this.el.btnEquip2?.addEventListener('click', () => applyToSlot(2));
    this.el.btnSave?.addEventListener('click', () => {
      const built = this.buildFromModal(true);
      if (!built.ok) {
        audio.playWarning();
        this.el.feedback.textContent = built.reason;
        this.el.feedback.className = 'code-feedback err';
        return;
      }
      audio.playUiClick();
      this.hooks.onSaveCustomSkill(built.skill);
      this.renderLibrary();
      this.el.feedback.textContent = `已存入「${built.skill.name}」至自訂技能庫（可於技能庫搜尋）！`;
      this.el.feedback.className = 'code-feedback ok';
    });
  }

  open() {
    const cur = this.hooks.getActiveSkill();
    this.el.nameInput.value = cur.name;
    this.el.typeInput.value = cur.type;
    this.el.typePills?.forEach((p) => p.classList.toggle('active', p.dataset.type === cur.type));
    const matchedApp = findAppearanceForSkill(cur);
    this.selectedAppId = matchedApp.id;
    if (cur.customPolygon) this.el.polyInput.value = JSON.stringify(cur.customPolygon);
    this.el.feedback.textContent = '';
    this.renderAppearancePicker();
    this.renderPreview();
    this.renderLibrary();
    this.el.modal.classList.remove('hidden');
  }

  close() {
    this.el.modal?.classList.add('hidden');
  }

  getSelectedAppearance() {
    const type = this.el.typeInput.value;
    const apps = getAppearancesForType(type);
    return apps.find((a) => a.id === this.selectedAppId) || apps[0];
  }

  renderAppearancePicker() {
    const type = this.el.typeInput.value;
    const cat = SKILL_CATEGORIES[type];
    const apps = getAppearancesForType(type);
    const activeApp = this.getSelectedAppearance();
    this.selectedAppId = activeApp.id;

    if (this.el.appLabel) {
      this.el.appLabel.innerHTML = `${categoryIconHtml(type, 13)} ${cat.label}專屬外觀（共 ${apps.length} 款，僅顯示此分類）`;
    }
    if (this.el.appearanceGrid) {
      this.el.appearanceGrid.innerHTML = '';
      apps.forEach((app) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.appId = app.id;
        btn.className = `cs-app-btn${app.id === activeApp.id ? ' active' : ''}${app.fxStyle ? ' is-anime' : ''}`;
        btn.innerHTML = `<span>${app.label}</span><span class="cs-app-tag">${app.badge}</span>`;
        btn.addEventListener('click', () => {
          audio.playUiClick();
          this.selectedAppId = app.id;
          this.renderAppearancePicker();
          this.renderPreview();
        });
        this.el.appearanceGrid.appendChild(btn);
      });
    }
    if (this.el.appDesc) {
      this.el.appDesc.textContent = activeApp.desc || `經典「${activeApp.label}」幾何外觀`;
    }
    this.el.polyWrap?.classList.toggle('hidden', activeApp.visualModel !== 'custom');
  }

  buildFromModal(forceFreshId = false) {
    const base = { ...this.hooks.getActiveSkill() };
    const name = this.el.nameInput.value.trim().slice(0, 14) || '自訂技能';
    const type = this.el.typeInput.value;
    const app = this.getSelectedAppearance();
    const visualModel = app.visualModel;
    const fxStyle = app.fxStyle || '';
    let customPolygon = null;

    if (visualModel === 'custom') {
      try {
        customPolygon = sanitizeCustomPolygon(JSON.parse(this.el.polyInput.value));
        if (!customPolygon) return { ok: false, reason: '自訂模型需為至少 3 個頂點的二維陣列。' };
      } catch {
        return { ok: false, reason: '自訂模型 JSON 格式錯誤。' };
      }
    }

    const nextMod = app.autoModifier ? app.autoModifier : base.type === type ? base.modifier : 'none';

    const candidate = sanitizeSkill({
      ...base,
      skillId: forceFreshId || normalizeSkillName(name) !== normalizeSkillName(base.name) || fxStyle !== (base.fxStyle || '')
        ? createSkillId('custom')
        : base.skillId,
      source: 'custom',
      animeTag: fxStyle ? '自訂動漫' : '',
      fxStyle,
      name,
      type,
      modifier: nextMod,
      hasDamage: app.forceDamage ? true : base.hasDamage,
      visualModel,
      customPolygon,
      cooldown: type === 'summon' ? Math.max(2.6, base.cooldown) : base.cooldown,
    });

    if (!evaluateSkill(candidate).valid) {
      candidate.damage = clampParamToBudget(candidate, 'damage', SKILL_LIMITS.damage.min);
      if (!evaluateSkill(candidate).valid) candidate.cooldown = clampParamToBudget(candidate, 'cooldown', SKILL_LIMITS.cooldown.max);
      if (!evaluateSkill(candidate).valid) candidate.size = clampParamToBudget(candidate, 'size', SKILL_LIMITS.size.min);
    }
    const ev = evaluateSkill(candidate);
    if (!ev.valid) return { ok: false, reason: `目前參數消耗 ${ev.totalCost} 點超過上限。` };
    return { ok: true, skill: ev.skill };
  }

  renderPreview() {
    const canvas = this.el.previewCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const curColor = this.hooks.getActiveSkill().color;
    const playerAvatar = this.hooks.getPlayerAvatar();
    const type = this.el.typeInput.value;
    const app = this.getSelectedAppearance();
    const visualModel = app.visualModel;
    const fxStyle = app.fxStyle || '';
    const t = this.hooks.getElapsed() || 0.6;

    let customPoly = null;
    if (visualModel === 'custom') {
      try {
        customPoly = sanitizeCustomPolygon(JSON.parse(this.el.polyInput.value));
      } catch {}
    }

    ctx.fillStyle = COMIC_PALETTE.floor;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = COMIC_PALETTE.grid;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    if (fxStyle === 'kame_beam') {
      drawComicBeam(ctx, { fxStyle: 'kame_beam', sx: 22, sy: h / 2, ex: w - 12, ey: h / 2, width: 22, color: '#00D4FF', life: 0.3, maxLife: 0.38 });
      return;
    }
    if (fxStyle === 'serious_punch') {
      ctx.save();
      ctx.scale(0.65, 0.65);
      drawComicSeriousPunch(ctx, { sx: 26, sy: h * 0.77, ex: w * 0.92, ey: h * 0.77, color: '#FF3B30', life: 0.3, maxLife: 0.38 });
      ctx.restore();
      return;
    }
    if (fxStyle === 'thunder_iaido') {
      drawComicThunderDash(ctx, { sx: 18, sy: h - 28, ex: w - 22, ey: 28, color: '#FFE600', life: 0.3, maxLife: 0.34 });
      drawComicIaidoMarks(ctx, w - 34, 42, 0.8);
      return;
    }
    if (fxStyle === 'instant_tp') {
      drawComicInstantTp(ctx, { sx: 30, sy: h - 30, ex: w - 34, ey: 40, color: '#FFE600', life: 0.28, maxLife: 0.3 });
      return;
    }
    if (fxStyle === 'log_bomb') {
      drawComicSmokePuff(ctx, { x: w / 2 - 22, y: h / 2 + 12, life: 0.25, maxLife: 0.36 });
      drawAnimeGrenade(ctx, { fxStyle: 'log_bomb', sx: w / 2 + 10, sy: h / 2 + 4, tx: w / 2 + 10, ty: h / 2 + 4, timer: 0.5, duration: 1.0 }, t);
      return;
    }
    if (fxStyle === 'shrine_domain') {
      drawComicShrineZone(ctx, { x: w / 2, y: h / 2, radius: 52, life: 2.5, maxLife: 3.2 }, t);
      return;
    }
    if (fxStyle === 'gravity_vortex') {
      drawComicVortexZone(ctx, { x: w / 2, y: h / 2, radius: 52, life: 2.0, maxLife: 2.4 }, t);
      return;
    }
    if (fxStyle === 'the_world') {
      drawComicTimeStopZone(ctx, { x: w / 2, y: h / 2, radius: 54, life: 1.1, maxLife: 1.4 });
      return;
    }
    if (
      fxStyle === 'infinity_barrier' ||
      fxStyle === 'thunder_aura' ||
      fxStyle === 'hero_cape' ||
      fxStyle === 'boombox_barrier' ||
      fxStyle === 'riot_wall'
    ) {
      if (fxStyle === 'hero_cape') drawComicFighterAura(ctx, w / 2 + 6, h / 2, 22, 'hero_cape', 0, t);
      drawAvatarFighter(ctx, w / 2 + 6, h / 2, 0, playerAvatar, { radius: 20, accent: COMIC_PALETTE.playerBlue, shieldHp: 60, time: t });
      if (fxStyle !== 'hero_cape') drawComicFighterAura(ctx, w / 2 + 6, h / 2, 22, fxStyle, 0, t);
      return;
    }
    if (
      fxStyle === 'stand_spirit' ||
      fxStyle === 'shadow_clone' ||
      fxStyle === 'clockwork_bot' ||
      fxStyle === 'tail_cannon' ||
      fxStyle === 'mad_dogs'
    ) {
      drawAnimeMinion(ctx, { x: w / 2, y: h / 2 + 8, angle: 0, radius: 22, hp: 100, maxHp: 100, color: curColor, fxStyle, punchAnim: fxStyle === 'stand_spirit' || fxStyle === 'tail_cannon' ? 0.18 : 0, flash: 0 }, t, playerAvatar);
      return;
    }
    if (
      fxStyle === 'hollow_purple' ||
      fxStyle === 'shuriken' ||
      fxStyle === 'ora_fists' ||
      fxStyle === 'nail_gun' ||
      fxStyle === 'heavy_sniper' ||
      fxStyle === 'bone_buckshot'
    ) {
      drawAnimeProjectile(ctx, { x: w / 2, y: h / 2, angle: -0.25, radius: fxStyle === 'hollow_purple' ? 24 : 15, color: curColor, fxStyle }, t);
      return;
    }
    if (fxStyle === 'spirit_bomb' || fxStyle === 'table_flip' || fxStyle === 'spray_can' || fxStyle === 'wrecking_ball') {
      if (fxStyle === 'table_flip') drawComicTableCrater(ctx, { x: w / 2, y: h - 32, r: 44, seed: 1.2, life: 2.0, maxLife: 2.6 });
      drawAnimeGrenade(ctx, { fxStyle, color: curColor, sx: 26, sy: h - 22, tx: w - 26, ty: h - 22, timer: 0.5, duration: 1.0 }, t);
      return;
    }
    if (fxStyle === 'skate_slide' || fxStyle === 'razor_dash' || fxStyle === 'street_drift') {
      drawComicDashTrail(ctx, { sx: 22, sy: h / 2, ex: w - 22, ey: h / 2, width: 34, color: curColor, fxStyle, pure: fxStyle !== 'razor_dash', life: 0.24, maxLife: 0.28 }, t);
      return;
    }
    if (type === 'melee') {
      const isWhirl = fxStyle === 'chainsaw';
      drawMeleeSlashFx(ctx, { x: isWhirl ? w / 2 : w * 0.34, y: h / 2, angle: 0, radius: isWhirl ? 48 : 60, arc: 2.1, color: curColor, fxStyle, whirlwind: isWhirl, life: 0.24, maxLife: 0.32 }, t);
      return;
    }
    if (type === 'tether') {
      if (fxStyle === 'boogie_woogie') {
        drawSwapClapFx(ctx, { sx: 22, sy: h - 26, ex: w - 22, ey: 26, color: '#9B4DFF', life: 0.34, maxLife: 0.44 });
        return;
      }
      drawTetherChain(ctx, { sx: 24, sy: h / 2 + 12, x: w - 26, y: h / 2 - 12, color: curColor, fxStyle, radius: 13 }, t);
      return;
    }

    if (type === 'summon') {
      drawSummonMinion(ctx, { x: w / 2, y: h / 2 + 6, angle: -0.35, radius: 26, hp: 100, maxHp: 100, color: curColor, visualModel, customPolygon: customPoly, flash: 0 });
    } else if (type === 'aoe') {
      drawThrownGrenade(ctx, { sx: 26, sy: h - 24, tx: w - 26, ty: h - 24, timer: 0.5, duration: 1.0, color: curColor, visualModel, customPolygon: customPoly });
    } else {
      drawSkillProjectile(ctx, w / 2, h / 2, -0.35, 20, curColor, visualModel, customPoly);
    }
  }

  renderLibrary() {
    const activeType = this.el.typeInput.value;
    const activeCat = SKILL_CATEGORIES[activeType];
    if (this.el.libTitle) {
      this.el.libTitle.textContent = `「${activeCat.icon} ${activeCat.label}」分類技能（點擊套用）`;
    }
    this.el.libraryList.innerHTML = '';
    const combined = [
      ...this.hooks.getSavedCustomSkills().map((sk) => ({ sk: sanitizeSkill(sk), tag: '我的自訂' })),
      ...SKILL_BLUEPRINTS.filter((sk) => sk.source === 'anime').map((sk) => ({ sk: sanitizeSkill(sk), tag: `${sk.animeTag || '動漫'}` })),
      ...SKILL_BLUEPRINTS.filter((sk) => sk.source !== 'anime').map((sk) => ({ sk: sanitizeSkill(sk), tag: '經典' })),
    ].filter(({ sk }) => sk.type === activeType);

    combined.forEach(({ sk, tag }) => {
      const ev = evaluateSkill(sk);
      const cat = SKILL_CATEGORIES[sk.type];
      const item = document.createElement('div');
      item.className = 'cs-lib-item';
      item.innerHTML = `
        <div class="cs-lib-left">
          <span>${skillIconHtml(sk, 14)}</span>
          <strong>${sk.name}</strong>
          <span class="cs-lib-badge">${tag}</span>
        </div>
        <span class="cs-lib-pts">${ev.totalCost}/100</span>
      `;
      item.addEventListener('click', () => {
        const ok = this.hooks.onQuickEquipBlueprint(sk);
        if (ok) {
          this.close();
        } else {
          this.el.feedback.textContent = `不可攜帶重複技能：「${sk.name}」已裝備於其他槽位，請至技能庫互換。`;
          this.el.feedback.className = 'code-feedback err';
        }
      });
      this.el.libraryList.appendChild(item);
    });
  }
}
