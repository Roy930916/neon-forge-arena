// avatarWorkshop.js — Comic Avatar Studio Modal (7 Tabs, Live 180px Preview, 4 Expressions, Battle-Scale Preview & Canvas Thumbnails)

import {
  AVATAR_EYES,
  AVATAR_FACE_SHAPES,
  AVATAR_FEATURES,
  AVATAR_HAIRS,
  AVATAR_HAIR_COLORS,
  AVATAR_HATS,
  AVATAR_HAT_COLORS,
  AVATAR_MOUTHS,
  AVATAR_SKIN_COLORS,
  AVATAR_THEMES,
  DEFAULT_AVATAR,
  drawAvatar,
  drawAvatarFighter,
  generateRandomAvatar,
  loadPlayerAvatar,
  sanitizeAvatar,
  savePlayerAvatar,
} from './avatar.js';
import { COMIC_PALETTE, getComicPatterns } from './comicFx.js';
import { audio } from './audio.js';

const STUDIO_TABS = [
  { id: 'face', label: '臉型' },
  { id: 'hair', label: '髮型' },
  { id: 'eyes', label: '眼睛' },
  { id: 'mouth', label: '嘴巴' },
  { id: 'feature', label: '特徵' },
  { id: 'hat', label: '頭飾' },
  { id: 'colors', label: '配色' },
];

export class AvatarWorkshopController {
  constructor(onApplyAvatar) {
    this.onApplyAvatar = onApplyAvatar;
    this.savedAvatar = loadPlayerAvatar();
    this.draft = { ...this.savedAvatar };
    this.activeTab = 'hair';
    this.previewExpr = 'idle';
    this.isOpen = false;
    this.rafId = null;
    this.animTime = 0;

    this.el = {
      modal: document.getElementById('avatar-modal'),
      btnClose: document.getElementById('btn-close-avatar-modal'),
      previewCanvas: document.getElementById('avatar-preview-canvas'),
      miniCanvas: document.getElementById('avatar-mini-battle-canvas'),
      exprBtns: document.querySelectorAll('#avatar-expr-bar .av-expr-btn'),
      btnRandom: document.getElementById('btn-avatar-random'),
      btnReset: document.getElementById('btn-avatar-reset'),
      btnApply: document.getElementById('btn-avatar-apply'),
      tabBar: document.getElementById('avatar-tab-bar'),
      itemGrid: document.getElementById('avatar-item-grid'),
      colorsPanel: document.getElementById('avatar-colors-panel'),
    };

    this.previewCtx = this.el.previewCanvas.getContext('2d');
    this.miniCtx = this.el.miniCanvas.getContext('2d');

    this.buildTabBar();
    this.bindEvents();
  }

  getAvatar() {
    return { ...this.savedAvatar };
  }

  buildTabBar() {
    this.el.tabBar.innerHTML = '';
    STUDIO_TABS.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'av-tab-btn' + (t.id === this.activeTab ? ' active' : '');
      btn.dataset.avTab = t.id;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        audio.playUiClick();
        this.activeTab = t.id;
        this.updateTabs();
        this.renderRightPanel();
      });
      this.el.tabBar.appendChild(btn);
    });
  }

  updateTabs() {
    this.el.tabBar.querySelectorAll('.av-tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.avTab === this.activeTab);
    });
  }

  bindEvents() {
    this.el.btnClose.addEventListener('click', () => this.close());
    this.el.modal.addEventListener('click', (e) => {
      if (e.target === this.el.modal) this.close();
    });

    this.el.exprBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playUiClick();
        this.previewExpr = btn.dataset.expr;
        this.el.exprBtns.forEach((b) => b.classList.toggle('active', b.dataset.expr === this.previewExpr));
        this.renderHeroPreview();
      });
    });

    this.el.btnRandom.addEventListener('click', () => {
      audio.playSlotRoll();
      this.draft = generateRandomAvatar();
      this.renderHeroPreview();
      this.renderRightPanel();
    });

    this.el.btnReset.addEventListener('click', () => {
      audio.playUiClick();
      this.draft = { ...DEFAULT_AVATAR };
      this.renderHeroPreview();
      this.renderRightPanel();
    });

    this.el.btnApply.addEventListener('click', () => {
      audio.playUiClick();
      this.savedAvatar = savePlayerAvatar(this.draft);
      this.onApplyAvatar?.(this.getAvatar());
      this.close();
    });
  }

  open() {
    this.draft = { ...this.savedAvatar };
    this.previewExpr = 'idle';
    this.el.exprBtns.forEach((b) => b.classList.toggle('active', b.dataset.expr === 'idle'));
    this.isOpen = true;
    this.el.modal.classList.remove('hidden');
    this.updateTabs();
    this.renderHeroPreview();
    this.renderRightPanel();
    this.startAnimLoop();
  }

  close() {
    this.isOpen = false;
    this.el.modal.classList.add('hidden');
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  startAnimLoop() {
    if (this.rafId) return;
    let last = performance.now();
    const tick = (now) => {
      if (!this.isOpen) {
        this.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.animTime += dt;
      this.renderMiniBattlePreview();
      if (this.previewExpr === 'hit') this.renderHeroPreview();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  renderHeroPreview() {
    const ctx = this.previewCtx;
    const w = this.el.previewCanvas.width;
    const h = this.el.previewCanvas.height;
    const pats = getComicPatterns(ctx);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = COMIC_PALETTE.floor;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = pats.paperDots;
    ctx.fillRect(0, 0, w, h);

    // Subtle starburst accent ring behind portrait
    ctx.save();
    ctx.translate(w / 2, h / 2 + 8);
    ctx.fillStyle = COMIC_PALETTE.yellow;
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawAvatar(ctx, this.draft, {
      x: w / 2,
      y: h / 2 + 12,
      scale: 1.72,
      expression: this.previewExpr,
      lowHp: this.previewExpr === 'hit',
      time: this.animTime,
    });
  }

  renderMiniBattlePreview() {
    const ctx = this.miniCtx;
    const w = this.el.miniCanvas.width;
    const h = this.el.miniCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = COMIC_PALETTE.floor;
    ctx.fillRect(0, 0, w, h);

    // Subtle floor grid
    ctx.strokeStyle = COMIC_PALETTE.grid;
    ctx.lineWidth = 1.5;
    for (let gx = 24; gx < w; gx += 28) {
      ctx.beginPath();
      ctx.moveTo(gx, 0); ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 20; gy < h; gy += 28) {
      ctx.beginPath();
      ctx.moveTo(0, gy); ctx.lineTo(w, gy);
      ctx.stroke();
    }

    const aimAngle = this.animTime * 1.45;
    drawAvatarFighter(ctx, w / 2, h / 2 + 2, aimAngle, this.draft, {
      accent: COMIC_PALETTE.playerBlue,
      isEnemy: false,
      moving: true,
      walkPhase: this.animTime,
      expression: this.previewExpr,
      dashCharges: 2,
      dashMaxCharges: 3,
      lowHp: this.previewExpr === 'hit',
      time: this.animTime,
    });
  }

  renderRightPanel() {
    const isColors = this.activeTab === 'colors';
    this.el.itemGrid.classList.toggle('hidden', isColors);
    this.el.colorsPanel.classList.toggle('hidden', !isColors);

    if (isColors) {
      this.renderColorsPanel();
      return;
    }

    const map = {
      face: { field: 'face', items: AVATAR_FACE_SHAPES },
      hair: { field: 'hair', items: AVATAR_HAIRS },
      eyes: { field: 'eyes', items: AVATAR_EYES },
      mouth: { field: 'mouth', items: AVATAR_MOUTHS },
      feature: { field: 'feature', items: AVATAR_FEATURES },
      hat: { field: 'hat', items: AVATAR_HATS },
    };
    const spec = map[this.activeTab];
    if (!spec) return;

    this.el.itemGrid.innerHTML = '';
    spec.items.forEach((item) => {
      const active = this.draft[spec.field] === item.id;
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'av-thumb-tile' + (active ? ' active' : '');
      tile.dataset.avItem = item.id;

      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = 68;
      thumbCanvas.height = 68;
      thumbCanvas.className = 'av-thumb-canvas';

      // Render crisp mini vector thumbnail previewing this exact part!
      const tCtx = thumbCanvas.getContext('2d');
      tCtx.fillStyle = active ? '#FFF3B0' : '#F6F3ED';
      tCtx.fillRect(0, 0, 68, 68);

      const previewCfg = sanitizeAvatar({
        ...this.draft,
        // Hide paperbag when previewing eyes/mouth/feature/face so the part is clearly visible!
        hat: spec.field !== 'hat' && this.draft.hat === 'paperbag' ? 'none' : this.draft.hat,
        [spec.field]: item.id,
      });

      drawAvatar(tCtx, previewCfg, {
        x: 34,
        y: spec.field === 'hat' || spec.field === 'hair' ? 40 : 35,
        scale: spec.field === 'eyes' || spec.field === 'mouth' || spec.field === 'feature' ? 0.72 : 0.62,
        expression: 'idle',
      });

      const label = document.createElement('span');
      label.className = 'av-thumb-label';
      label.textContent = item.label;

      tile.appendChild(thumbCanvas);
      tile.appendChild(label);
      tile.addEventListener('click', () => {
        audio.playUiClick();
        this.draft[spec.field] = item.id;
        this.renderHeroPreview();
        this.renderRightPanel();
      });

      this.el.itemGrid.appendChild(tile);
    });
  }

  renderColorsPanel() {
    this.el.colorsPanel.innerHTML = '';

    // 1. 6 One-Click High-Contrast Themes
    const themeSec = document.createElement('div');
    themeSec.className = 'av-color-section';
    themeSec.innerHTML = '<div class="av-color-title">⚡ 一鍵高對比撞色主題</div><div class="av-theme-grid"></div>';
    const themeGrid = themeSec.querySelector('.av-theme-grid');
    AVATAR_THEMES.forEach((th) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'av-theme-btn';
      btn.innerHTML = `
        <span class="av-theme-dots">
          <i style="background:${th.hairColor}"></i>
          <i style="background:${th.hairTipColor}"></i>
          <i style="background:${th.skinColor}"></i>
          <i style="background:${th.hatColor}"></i>
        </span>
        <strong>${th.label}</strong>
      `;
      btn.addEventListener('click', () => {
        audio.playUiClick();
        this.draft.hairColor = th.hairColor;
        this.draft.hairTipColor = th.hairTipColor;
        this.draft.skinColor = th.skinColor;
        this.draft.hatColor = th.hatColor;
        this.renderHeroPreview();
        this.renderColorsPanel();
      });
      themeGrid.appendChild(btn);
    });
    this.el.colorsPanel.appendChild(themeSec);

    // 2. 4 Independent Color Pickers
    const groups = [
      { key: 'hairColor', title: '髮色主色', palette: AVATAR_HAIR_COLORS.map((c) => ({ id: c, label: c })) },
      { key: 'hairTipColor', title: '髮尾／挑染色', palette: AVATAR_HAIR_COLORS.map((c) => ({ id: c, label: c })) },
      { key: 'skinColor', title: '膚色／非人特效材質', palette: AVATAR_SKIN_COLORS },
      { key: 'hatColor', title: '頭飾／配件色', palette: AVATAR_HAT_COLORS.map((c) => ({ id: c, label: c })) },
    ];

    groups.forEach((grp) => {
      const sec = document.createElement('div');
      sec.className = 'av-color-section';
      sec.innerHTML = `<div class="av-color-title">${grp.title}</div><div class="av-swatch-row"></div>`;
      const row = sec.querySelector('.av-swatch-row');
      grp.palette.forEach((c) => {
        const sw = document.createElement('button');
        sw.type = 'button';
        sw.className = 'av-swatch-btn' + (this.draft[grp.key].toLowerCase() === c.id.toLowerCase() ? ' active' : '');
        sw.style.background = c.id;
        sw.title = c.label;
        sw.addEventListener('click', () => {
          audio.playUiClick();
          this.draft[grp.key] = c.id;
          this.renderHeroPreview();
          this.renderColorsPanel();
        });
        row.appendChild(sw);
      });
      this.el.colorsPanel.appendChild(sec);
    });
  }
}
