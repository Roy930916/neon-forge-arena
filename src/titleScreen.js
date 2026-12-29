// titleScreen.js — Full-Screen Comic Cel-Shaded Title Screen with Live Slow-Motion AI Duel Background

import {
  clamp,
  drawSkillProjectile,
  drawStandardFighter,
  drawThrownGrenade,
} from './balance.js';
import {
  drawAvatarFighter,
  generateRandomAvatar,
  loadPlayerAvatar,
  sanitizeAvatar,
} from './avatar.js';
import {
  COMIC_PALETTE,
  drawComicChromaticGhost,
  drawComicDashTrail,
  drawComicFloor,
  drawComicHalftoneTelegraph,
  drawComicMuzzleFlash,
  drawComicShard,
  drawComicShieldWave,
  drawComicStarburst,
  getComicPatterns,
} from './comicFx.js';
import { audio } from './audio.js';
import { GAME_CONFIG } from './config.js';
import { iconHtml } from './icons.js';

export class TitleScreenController {
  constructor(onEnterWorkshop, onOpenAvatar, onOpenSettings) {
    this.onEnterWorkshop = onEnterWorkshop;
    this.onOpenAvatar = onOpenAvatar;
    this.onOpenSettings = onOpenSettings;
    this.root = document.getElementById('title-screen');
    this.canvas = document.getElementById('title-bg-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.btnStart = document.getElementById('btn-start-game');
    this.btnAvatar = document.getElementById('btn-title-avatar');
    this.btnBgm = document.getElementById('btn-title-bgm');
    this.btnSound = document.getElementById('btn-title-sound');
    this.btnSettings = document.getElementById('btn-title-settings');
    this.workshopBgmBtn = document.getElementById('btn-bgm');
    this.workshopSoundBtn = document.getElementById('btn-sound');

    this.playerAvatar = loadPlayerAvatar();
    this.rivalAvatar = generateRandomAvatar();

    this.visible = true;
    this.rafId = null;
    this.lastTime = 0;
    this.w = window.innerWidth || 1280;
    this.h = window.innerHeight || 720;

    this.sim = this.createShowcaseState();
    this.bindEvents();
    this.resize();
    this.startLoop();
  }

  setPlayerAvatar(avatar) {
    this.playerAvatar = sanitizeAvatar(avatar);
    if (this.sim?.fighters?.[0]) {
      this.sim.fighters[0].avatar = this.playerAvatar;
    }
  }

  createShowcaseState() {
    const w = this.w;
    const h = this.h;
    return {
      elapsed: 0,
      fighters: [
        {
          id: 'p1',
          x: w * 0.24,
          y: h * 0.52,
          angle: 0,
          radius: 22,
          color: COMIC_PALETTE.playerBlue,
          isPlayer: true,
          avatar: this.playerAvatar,
          orbitPhase: 0,
          shootCd: 0.7,
          specialCd: 2.1,
          shieldTimer: 0,
          squashX: 1,
          squashY: 1,
          flash: 0,
        },
        {
          id: 'p2',
          x: w * 0.76,
          y: h * 0.48,
          angle: Math.PI,
          radius: 22,
          color: COMIC_PALETTE.enemyPink,
          isPlayer: false,
          avatar: this.rivalAvatar,
          orbitPhase: Math.PI,
          shootCd: 1.0,
          specialCd: 2.6,
          shieldTimer: 0,
          squashX: 1,
          squashY: 1,
          flash: 0,
        },
      ],
      projectiles: [],
      grenades: [],
      effects: [],
      afterimages: [],
      muzzleFlashes: [],
      particles: [],
    };
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      if (this.visible) this.resize();
    });

    this.btnStart.addEventListener('click', () => {
      audio.playUiClick();
      audio.setBgmMode('workshop');
      this.hide();
      this.onEnterWorkshop?.();
    });

    this.btnAvatar?.addEventListener('click', () => {
      audio.playUiClick();
      this.onOpenAvatar?.();
    });

    this.btnBgm?.addEventListener('click', () => {
      audio.toggleBgm();
      this.syncSoundButton();
      audio.playUiClick();
    });

    this.btnSound.addEventListener('click', () => {
      const on = audio.toggle();
      this.syncSoundButton();
      if (on) audio.playUiClick();
    });

    this.btnSettings?.addEventListener('click', () => {
      audio.playUiClick();
      this.onOpenSettings?.();
    });

    window.addEventListener('keydown', (e) => {
      if (!this.visible) return;
      if (e.code === 'Enter') {
        e.preventDefault();
        this.btnStart.click();
      }
    });
  }

  syncSoundButton() {
    const sfxSvg = iconHtml(audio.enabled ? 'sound' : 'mute', 16);
    const sfxSvgLg = iconHtml(audio.enabled ? 'sound' : 'mute', 18);
    this.btnSound.innerHTML = sfxSvgLg;
    this.btnSound.classList.toggle('muted', !audio.enabled);
    if (this.workshopSoundBtn) {
      this.workshopSoundBtn.innerHTML = sfxSvg;
      this.workshopSoundBtn.classList.toggle('muted', !audio.enabled);
    }
    const bgmSvg = iconHtml(audio.bgmEnabled ? 'music' : 'mute', 16);
    const bgmSvgLg = iconHtml(audio.bgmEnabled ? 'music' : 'mute', 18);
    if (this.btnBgm) {
      this.btnBgm.innerHTML = bgmSvgLg;
      this.btnBgm.classList.toggle('muted', !audio.bgmEnabled);
    }
    if (this.workshopBgmBtn) {
      this.workshopBgmBtn.innerHTML = bgmSvg;
      this.workshopBgmBtn.classList.toggle('muted', !audio.bgmEnabled);
    }
  }

  resize() {
    this.w = Math.max(640, window.innerWidth);
    this.h = Math.max(360, window.innerHeight);
    this.canvas.width = this.w;
    this.canvas.height = this.h;
  }

  show() {
    this.visible = true;
    this.syncSoundButton();
    this.root.classList.remove('hidden', 'title-exiting');
    this.resize();
    this.lastTime = 0;
    this.startLoop();
  }

  hide() {
    if (!this.visible) return;
    this.visible = false;
    this.root.classList.add('title-exiting');
    setTimeout(() => {
      if (!this.visible) {
        this.root.classList.add('hidden');
        this.root.classList.remove('title-exiting');
        this.stopLoop();
      }
    }, 240);
  }

  startLoop() {
    if (this.rafId) return;
    const tick = (now) => {
      if (!this.visible && !this.root.classList.contains('title-exiting')) {
        this.rafId = null;
        return;
      }
      if (!this.lastTime) this.lastTime = now;
      const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      // Slow-motion 0.55x live comic duel so background stays energetic yet low-distraction
      this.update(rawDt * 0.55);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  spawnShards(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 190;
      this.sim.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 4.5 + Math.random() * 4.5,
        color: i % 2 === 0 ? color : COMIC_PALETTE.yellow,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        shape: i % 2 === 0 ? 'tri' : 'diamond',
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  }

  update(dt) {
    const s = this.sim;
    s.elapsed += dt;
    const cx = this.w / 2;
    const cy = this.h / 2;
    const rx = Math.max(240, this.w * 0.34);
    const ry = Math.max(150, this.h * 0.29);

    s.fighters.forEach((f, idx) => {
      const foe = s.fighters[1 - idx];
      f.orbitPhase += dt * (idx === 0 ? 0.52 : 0.47);
      const tx = cx + Math.cos(f.orbitPhase) * rx;
      const ty = cy + Math.sin(f.orbitPhase * 1.35) * ry;
      f.x += (tx - f.x) * Math.min(1, dt * 2.8);
      f.y += (ty - f.y) * Math.min(1, dt * 2.8);
      f.angle = Math.atan2(foe.y - f.y, foe.x - f.x);
      f.squashX += (1 - f.squashX) * Math.min(1, dt * 8);
      f.squashY += (1 - f.squashY) * Math.min(1, dt * 8);
      f.flash = Math.max(0, f.flash - dt);
      f.shieldTimer = Math.max(0, f.shieldTimer - dt);

      f.shootCd -= dt;
      if (f.shootCd <= 0) {
        f.shootCd = 0.85 + Math.random() * 0.45;
        f.squashX = 1.2;
        f.squashY = 0.85;
        const shots = idx === 0 ? 2 : 3;
        const spread = idx === 0 ? 0.14 : 0.24;
        for (let i = 0; i < shots; i++) {
          const a = f.angle + (i - (shots - 1) / 2) * spread;
          s.projectiles.push({
            ownerId: f.id,
            x: f.x + Math.cos(a) * 30,
            y: f.y + Math.sin(a) * 30,
            vx: Math.cos(a) * 440,
            vy: Math.sin(a) * 440,
            angle: a,
            radius: idx === 0 ? 9 : 8,
            color: idx === 0 ? COMIC_PALETTE.playerBlue : COMIC_PALETTE.enemyPink,
            visualModel: idx === 0 ? 'shard' : 'orb',
            life: 2.2,
          });
        }
        s.muzzleFlashes.push({
          x: f.x + Math.cos(f.angle) * 30,
          y: f.y + Math.sin(f.angle) * 30,
          angle: f.angle,
          size: 16,
          life: 0.12,
          maxLife: 0.12,
        });
      }

      f.specialCd -= dt;
      if (f.specialCd <= 0) {
        f.specialCd = 2.4 + Math.random() * 1.2;
        const roll = Math.random();
        if (roll < 0.45) {
          // Throw comic grenade
          const gx = clamp(foe.x + (Math.random() - 0.5) * 90, 90, this.w - 90);
          const gy = clamp(foe.y + (Math.random() - 0.5) * 90, 90, this.h - 90);
          s.grenades.push({
            sx: f.x,
            sy: f.y,
            tx: gx,
            ty: gy,
            radius: 74,
            timer: 1.0,
            duration: 1.0,
            color: idx === 0 ? COMIC_PALETTE.lime : COMIC_PALETTE.enemyPink,
            visualModel: 'grenade',
          });
        } else if (roll < 0.78) {
          // Chromatic comic dash
          const sx = f.x;
          const sy = f.y;
          const dashA = f.angle + (Math.random() < 0.5 ? 0.65 : -0.65);
          const ex = clamp(sx + Math.cos(dashA) * 165, 80, this.w - 80);
          const ey = clamp(sy + Math.sin(dashA) * 165, 80, this.h - 80);
          for (let g = 0; g < 3; g++) {
            const t = g / 3;
            s.afterimages.push({
              x: sx + (ex - sx) * t,
              y: sy + (ey - sy) * t,
              radius: f.radius,
              angle: dashA,
              pure: false,
              life: 0.34 - g * 0.05,
              maxLife: 0.34,
            });
          }
          s.effects.push({
            type: 'dash',
            sx,
            sy,
            ex,
            ey,
            width: 30,
            pure: false,
            color: f.color,
            life: 0.28,
            maxLife: 0.28,
          });
          f.x = ex;
          f.y = ey;
          f.squashX = 1.32;
          f.squashY = 0.74;
        } else {
          // Pulse shield burst
          f.shieldTimer = 1.6;
          s.effects.push({
            type: 'shield_wave',
            x: f.x,
            y: f.y,
            radius: 105,
            color: COMIC_PALETTE.cyan,
            life: 0.36,
            maxLife: 0.36,
          });
        }
      }
    });

    for (let i = s.projectiles.length - 1; i >= 0; i--) {
      const pr = s.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      let hit = pr.life <= 0 || pr.x < -30 || pr.x > this.w + 30 || pr.y < -30 || pr.y > this.h + 30;
      if (!hit) {
        for (const f of s.fighters) {
          if (f.id === pr.ownerId) continue;
          if (Math.hypot(pr.x - f.x, pr.y - f.y) <= f.radius + pr.radius) {
            f.flash = 0.14;
            f.squashX = 1.24;
            f.squashY = 1.24;
            this.spawnShards(pr.x, pr.y, pr.color, 7);
            hit = true;
            break;
          }
        }
      }
      if (hit) s.projectiles.splice(i, 1);
    }

    for (let i = s.grenades.length - 1; i >= 0; i--) {
      const g = s.grenades[i];
      g.timer -= dt;
      if (g.timer <= 0) {
        s.effects.push({
          type: 'aoe',
          x: g.tx,
          y: g.ty,
          radius: g.radius,
          color: g.color,
          life: 0.38,
          maxLife: 0.38,
        });
        this.spawnShards(g.tx, g.ty, g.color, 11);
        s.grenades.splice(i, 1);
      }
    }

    for (let i = s.effects.length - 1; i >= 0; i--) {
      s.effects[i].life -= dt;
      if (s.effects[i].life <= 0) s.effects.splice(i, 1);
    }
    for (let i = s.afterimages.length - 1; i >= 0; i--) {
      s.afterimages[i].life -= dt;
      if (s.afterimages[i].life <= 0) s.afterimages.splice(i, 1);
    }
    for (let i = s.muzzleFlashes.length - 1; i >= 0; i--) {
      s.muzzleFlashes[i].life -= dt;
      if (s.muzzleFlashes[i].life <= 0) s.muzzleFlashes.splice(i, 1);
    }
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      pt.life -= dt;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    const s = this.sim;
    const pats = getComicPatterns(ctx);

    drawComicFloor(ctx, w, h, { gridStep: 64, floorTag: GAME_CONFIG.FLOOR_TAG });

    // Subtle halftone paper overlay across background
    ctx.save();
    ctx.fillStyle = pats.paperDots;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Diagonal comic speed lines in outer corners (low distraction, high street-comic energy)
    ctx.save();
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.085)';
    ctx.lineWidth = 2.5;
    const drift = (s.elapsed * 32) % 60;
    for (let i = -4; i < 24; i++) {
      const x0 = i * 74 + drift;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 - 110, 145);
      ctx.moveTo(w - x0, h);
      ctx.lineTo(w - x0 + 110, h - 145);
      ctx.stroke();
    }
    ctx.restore();

    // Softened showcase duel entities (78% alpha so central NEON FORGE hero pops effortlessly)
    ctx.save();
    ctx.globalAlpha = 0.8;

    for (const g of s.grenades) {
      drawComicHalftoneTelegraph(ctx, g.tx, g.ty, g.radius, 1 - g.timer / g.duration, g.color);
    }
    for (const ef of s.effects) {
      if (ef.type === 'aoe') drawComicStarburst(ctx, ef.x, ef.y, ef.radius, ef.color, ef.life / ef.maxLife);
      else if (ef.type === 'dash') drawComicDashTrail(ctx, ef);
      else if (ef.type === 'shield_wave') drawComicShieldWave(ctx, ef.x, ef.y, ef.radius, ef.color, ef.life / ef.maxLife);
    }
    for (const ai of s.afterimages) {
      drawComicChromaticGhost(ctx, ai, (c, x, y, a, col, opts) => {
        drawStandardFighter(c, { x, y, angle: a, radius: ai.radius, accent: col, isPlayer: true, ...opts });
      });
    }
    for (const f of s.fighters) {
      drawAvatarFighter(ctx, f.x, f.y, f.angle, f.avatar, {
        radius: f.radius,
        accent: f.color,
        isEnemy: !f.isPlayer,
        shieldHp: f.shieldTimer > 0 ? 90 : 0,
        shieldPattern: pats.halftoneCyan,
        flash: f.flash,
        squashX: f.squashX,
        squashY: f.squashY,
        moving: true,
        walkPhase: s.elapsed,
        expression: f.flash > 0 ? 'hit' : 'idle',
        time: s.elapsed,
      });
    }
    for (const mf of s.muzzleFlashes) drawComicMuzzleFlash(ctx, mf);
    for (const pr of s.projectiles) drawSkillProjectile(ctx, pr.x, pr.y, pr.angle, pr.radius, pr.color, pr.visualModel, null);
    for (const g of s.grenades) drawThrownGrenade(ctx, g);
    for (const pt of s.particles) drawComicShard(ctx, pt);

    ctx.restore();
  }
}
