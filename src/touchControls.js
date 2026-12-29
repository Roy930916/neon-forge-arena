// touchControls.js — MOBA / Brawl-Stars-Style Mobile Touch Controls
// Features: Floating Left Joystick, Right Thumb-Arc Skill Wheel, Outer Aim-Ring + Live Canvas Prediction, Drag-to-Cancel Zone & Desktop Preview Toggle!

import { clamp } from './balance.js';

export class TouchControlsController {
  constructor(hooks) {
    // hooks: { onMove(vx, vy), onAimAngle(angle, distRatio), onAimPreview(info), onAimEnd(), onAutoAim(), onCastSlot(slot), onCastUlt() }
    this.hooks = hooks;
    this.root = document.getElementById('touch-controls');
    this.joyZone = document.getElementById('touch-joy-zone');
    this.joyBase = document.getElementById('touch-joy-base');
    this.joyKnob = document.getElementById('touch-joy-knob');
    this.aimWheel = document.getElementById('touch-aim-wheel');
    this.aimKnob = document.getElementById('touch-aim-knob');
    this.cancelZone = document.getElementById('touch-cancel-zone');
    this.btnTogglePreview = document.getElementById('btn-touch-preview');
    this.btnSlots = [0, 1, 2].map((i) => document.getElementById(`touch-btn-${i}`));
    this.btnUlt = document.getElementById('touch-btn-ult');
    this.btnTexts = [0, 1, 2].map((i) => document.getElementById(`touch-cd-${i}`));
    this.btnNames = [0, 1, 2].map((i) => document.getElementById(`touch-name-${i}`));
    this.btnUltText = document.getElementById('touch-cd-ult');

    this.enabled = false;
    this.moveX = 0;
    this.moveY = 0;
    this.joyTouchId = null;
    this.joyOrigin = { x: 0, y: 0 };
    this.aimTouchMap = new Map(); // pointerId -> { actionKey, btn, originX, originY, dragged, cancelled, angle, distRatio }

    this.detectTouchSupport();
    this.bindEvents();
  }

  detectTouchSupport() {
    const coarse = typeof window !== 'undefined' && (
      'ontouchstart' in window ||
      (navigator.maxTouchPoints || 0) > 0 ||
      window.matchMedia?.('(pointer: coarse)')?.matches
    );
    this.setEnabled(Boolean(coarse));

    window.addEventListener('touchstart', () => {
      if (!this.enabled) this.setEnabled(true);
    }, { once: true, passive: true });
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    this.root?.classList.toggle('hidden', !this.enabled);
    this.btnTogglePreview?.classList.toggle('active', this.enabled);
    if (!this.enabled) this.reset();
  }

  reset() {
    this.moveX = 0;
    this.moveY = 0;
    this.joyTouchId = null;
    this.aimTouchMap.clear();
    if (this.joyKnob) this.joyKnob.style.transform = 'translate(0px, 0px)';
    if (this.joyBase) {
      this.joyBase.style.left = '';
      this.joyBase.style.top = '';
      this.joyBase.classList.remove('active');
    }
    this.hideAimWheel();
    this.hooks.onMove?.(0, 0);
    this.hooks.onAimEnd?.();
  }

  showAimWheelAt(cx, cy, kx = 0, ky = 0, cancelled = false) {
    if (!this.aimWheel) return;
    this.aimWheel.classList.remove('hidden');
    this.aimWheel.classList.toggle('cancelled', cancelled);
    this.aimWheel.style.left = `${cx}px`;
    this.aimWheel.style.top = `${cy}px`;
    if (this.aimKnob) this.aimKnob.style.transform = `translate(${kx}px, ${ky}px)`;
    this.cancelZone?.classList.remove('hidden');
    this.cancelZone?.classList.toggle('active', cancelled);
  }

  hideAimWheel() {
    this.aimWheel?.classList.add('hidden');
    this.aimWheel?.classList.remove('cancelled');
    this.cancelZone?.classList.add('hidden');
    this.cancelZone?.classList.remove('active');
  }

  isInsideCancelZone(clientX, clientY) {
    if (!this.cancelZone || this.cancelZone.classList.contains('hidden')) return false;
    const rect = this.cancelZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.hypot(clientX - cx, clientY - cy) <= Math.max(46, rect.width * 0.65);
  }

  bindEvents() {
    this.btnTogglePreview?.addEventListener('click', () => {
      this.setEnabled(!this.enabled);
    });

    if (!this.root) return;

    // 1. FLOATING LEFT VIRTUAL MOVEMENT JOYSTICK (Touch anywhere in left zone!)
    if (this.joyZone && this.joyBase) {
      const maxR = 46;
      const updateJoy = (clientX, clientY) => {
        const dx = clientX - this.joyOrigin.x;
        const dy = clientY - this.joyOrigin.y;
        const dist = Math.hypot(dx, dy);
        const clampedDist = Math.min(maxR, dist);
        const ang = Math.atan2(dy, dx);
        const kx = Math.cos(ang) * clampedDist;
        const ky = Math.sin(ang) * clampedDist;
        if (this.joyKnob) this.joyKnob.style.transform = `translate(${kx}px, ${ky}px)`;
        const mag = dist > 6 ? clampedDist / maxR : 0;
        this.moveX = Math.cos(ang) * mag;
        this.moveY = Math.sin(ang) * mag;
        this.hooks.onMove?.(this.moveX, this.moveY);
      };

      this.joyZone.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.joyZone.setPointerCapture?.(e.pointerId);
        this.joyTouchId = e.pointerId;
        const zoneRect = this.joyZone.getBoundingClientRect();
        const localX = clamp(e.clientX - zoneRect.left, 64, zoneRect.width - 64);
        const localY = clamp(e.clientY - zoneRect.top, 64, zoneRect.height - 64);
        this.joyBase.style.left = `${localX}px`;
        this.joyBase.style.top = `${localY}px`;
        this.joyBase.classList.add('active');
        this.joyOrigin = { x: zoneRect.left + localX, y: zoneRect.top + localY };
        updateJoy(e.clientX, e.clientY);
      });

      this.joyZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.joyTouchId) return;
        e.preventDefault();
        updateJoy(e.clientX, e.clientY);
      });

      const endJoy = (e) => {
        if (e.pointerId !== this.joyTouchId) return;
        this.joyTouchId = null;
        this.moveX = 0;
        this.moveY = 0;
        if (this.joyKnob) this.joyKnob.style.transform = 'translate(0px, 0px)';
        this.joyBase.classList.remove('active');
        this.hooks.onMove?.(0, 0);
      };
      this.joyZone.addEventListener('pointerup', endJoy);
      this.joyZone.addEventListener('pointercancel', endJoy);
    }

    // 2. RIGHT MOBA THUMB-ARC SKILL PADS (Outer Aim Wheel + Live Canvas Range Prediction + Drag-to-Cancel!)
    const wirePad = (btn, actionKey) => {
      if (!btn) return;
      const wheelMaxR = 56;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture?.(e.pointerId);
        const rect = btn.getBoundingClientRect();
        const originX = rect.left + rect.width / 2;
        const originY = rect.top + rect.height / 2;
        this.aimTouchMap.set(e.pointerId, {
          actionKey,
          btn,
          originX,
          originY,
          dragged: false,
          cancelled: false,
          angle: 0,
          distRatio: 0.72,
        });
        btn.classList.add('pressed');
        this.showAimWheelAt(originX, originY, 0, 0, false);
        this.hooks.onAimPreview?.({ actionKey, angle: null, distRatio: 0.72, cancelled: false });
      });

      btn.addEventListener('pointermove', (e) => {
        const st = this.aimTouchMap.get(e.pointerId);
        if (!st) return;
        e.preventDefault();
        const dx = e.clientX - st.originX;
        const dy = e.clientY - st.originY;
        const dist = Math.hypot(dx, dy);
        const cancelled = this.isInsideCancelZone(e.clientX, e.clientY);
        st.cancelled = cancelled;
        const ang = Math.atan2(dy, dx);
        const clampedD = Math.min(wheelMaxR, dist);
        const kx = Math.cos(ang) * clampedD;
        const ky = Math.sin(ang) * clampedD;
        this.showAimWheelAt(st.originX, st.originY, kx, ky, cancelled);

        if (dist > 10) {
          st.dragged = true;
          st.angle = ang;
          st.distRatio = clamp(dist / 78, 0.18, 1.0);
          if (!cancelled) this.hooks.onAimAngle?.(st.angle, st.distRatio);
          this.hooks.onAimPreview?.({ actionKey: st.actionKey, angle: st.angle, distRatio: st.distRatio, cancelled });
        } else {
          this.hooks.onAimPreview?.({ actionKey: st.actionKey, angle: null, distRatio: 0.72, cancelled });
        }
      });

      const releasePad = (e) => {
        const st = this.aimTouchMap.get(e.pointerId);
        if (!st) return;
        this.aimTouchMap.delete(e.pointerId);
        btn.classList.remove('pressed');
        if (this.aimTouchMap.size === 0) {
          this.hideAimWheel();
          this.hooks.onAimEnd?.();
        }
        if (st.cancelled) return; // Cleanly cancelled without spending cooldown!
        if (!st.dragged) this.hooks.onAutoAim?.();
        if (st.actionKey === 'ult') this.hooks.onCastUlt?.();
        else this.hooks.onCastSlot?.(st.actionKey);
      };
      btn.addEventListener('pointerup', releasePad);
      btn.addEventListener('pointercancel', (e) => {
        this.aimTouchMap.delete(e.pointerId);
        btn.classList.remove('pressed');
        if (this.aimTouchMap.size === 0) {
          this.hideAimWheel();
          this.hooks.onAimEnd?.();
        }
      });
    };

    this.btnSlots.forEach((btn, idx) => wirePad(btn, idx));
    wirePad(this.btnUlt, 'ult');
  }

  syncHud(player) {
    if (!this.enabled || !player) return;
    for (let i = 0; i < 3; i++) {
      const cd = player.cooldowns?.[i] || 0;
      const maxSeg = player.maxCharges?.[i] || 1;
      const curSeg = cd > 0 ? 0 : player.charges?.[i] || 0;
      const sk = player.skillEvals?.[i]?.skill;
      if (this.btnNames[i] && sk) {
        this.btnNames[i].textContent = sk.name.slice(0, 4);
      }
      if (this.btnTexts[i]) {
        this.btnTexts[i].textContent = cd > 0 ? `${cd.toFixed(1)}s` : maxSeg > 1 ? `${curSeg}/${maxSeg}` : 'GO';
      }
      this.btnSlots[i]?.classList.toggle('on-cd', cd > 0);
    }
    const ultPct = Math.floor(clamp(player.ultEnergy || 0, 0, 100));
    if (this.btnUltText) {
      this.btnUltText.textContent = ultPct >= 100 ? 'READY!' : `${ultPct}%`;
    }
    this.btnUlt?.classList.toggle('ready', ultPct >= 100);
  }
}
