// touchControls.js — Brawl-Stars-Style Mobile/Tablet Dual-Control Overlay (Left Virtual Joystick + Right Drag-to-Aim Skill/Ult Pads)

import { clamp } from './balance.js';

export class TouchControlsController {
  constructor(hooks) {
    this.hooks = hooks; // { onMove(vx, vy), onAimAngle(angle, distRatio), onAutoAim(), onCastSlot(slot), onCastUlt() }
    this.root = document.getElementById('touch-controls');
    this.joyBase = document.getElementById('touch-joy-base');
    this.joyKnob = document.getElementById('touch-joy-knob');
    this.btnSlots = [0, 1, 2].map((i) => document.getElementById(`touch-btn-${i}`));
    this.btnUlt = document.getElementById('touch-btn-ult');
    this.btnTexts = [0, 1, 2].map((i) => document.getElementById(`touch-cd-${i}`));
    this.btnUltText = document.getElementById('touch-cd-ult');

    this.enabled = false;
    this.moveX = 0;
    this.moveY = 0;
    this.joyTouchId = null;
    this.joyOrigin = { x: 0, y: 0 };
    this.aimTouchMap = new Map(); // pointer/touchId -> { slot, originX, originY, dragged }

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

    // Also auto-enable on first touch event on hybrid devices (tablets / touch laptops)
    window.addEventListener('touchstart', () => {
      if (!this.enabled) this.setEnabled(true);
    }, { once: true, passive: true });
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    this.root?.classList.toggle('hidden', !this.enabled);
    if (!this.enabled) this.reset();
  }

  reset() {
    this.moveX = 0;
    this.moveY = 0;
    this.joyTouchId = null;
    this.aimTouchMap.clear();
    if (this.joyKnob) this.joyKnob.style.transform = 'translate(0px, 0px)';
    this.hooks.onMove?.(0, 0);
  }

  bindEvents() {
    if (!this.root) return;

    // LEFT VIRTUAL MOVEMENT JOYSTICK
    if (this.joyBase) {
      const maxR = 42;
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

      this.joyBase.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.joyBase.setPointerCapture?.(e.pointerId);
        this.joyTouchId = e.pointerId;
        const rect = this.joyBase.getBoundingClientRect();
        this.joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        updateJoy(e.clientX, e.clientY);
      });

      this.joyBase.addEventListener('pointermove', (e) => {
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
        this.hooks.onMove?.(0, 0);
      };
      this.joyBase.addEventListener('pointerup', endJoy);
      this.joyBase.addEventListener('pointercancel', endJoy);
    }

    // RIGHT SKILL & ULTIMATE PADS (Drag-to-Aim + Quick-Tap Auto-Aim!)
    const wirePad = (btn, actionKey) => {
      if (!btn) return;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture?.(e.pointerId);
        const rect = btn.getBoundingClientRect();
        this.aimTouchMap.set(e.pointerId, {
          actionKey,
          originX: rect.left + rect.width / 2,
          originY: rect.top + rect.height / 2,
          dragged: false,
        });
        btn.classList.add('pressed');
      });

      btn.addEventListener('pointermove', (e) => {
        const st = this.aimTouchMap.get(e.pointerId);
        if (!st) return;
        e.preventDefault();
        const dx = e.clientX - st.originX;
        const dy = e.clientY - st.originY;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          st.dragged = true;
          this.hooks.onAimAngle?.(Math.atan2(dy, dx), clamp(dist / 68, 0.25, 1.0));
        }
      });

      const releasePad = (e) => {
        const st = this.aimTouchMap.get(e.pointerId);
        if (!st) return;
        this.aimTouchMap.delete(e.pointerId);
        btn.classList.remove('pressed');
        if (!st.dragged) this.hooks.onAutoAim?.();
        if (st.actionKey === 'ult') this.hooks.onCastUlt?.();
        else this.hooks.onCastSlot?.(st.actionKey);
      };
      btn.addEventListener('pointerup', releasePad);
      btn.addEventListener('pointercancel', (e) => {
        this.aimTouchMap.delete(e.pointerId);
        btn.classList.remove('pressed');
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
      if (this.btnTexts[i]) {
        this.btnTexts[i].textContent = cd > 0 ? `${cd.toFixed(1)}s` : maxSeg > 1 ? `${curSeg}/${maxSeg}` : `技${i + 1}`;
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
