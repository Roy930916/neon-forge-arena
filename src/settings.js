// settings.js — Persistent Audio/BGM Settings Store + Comic Settings Modal Controller

import { audio } from './audio.js';
import { iconHtml } from './icons.js';

const STORAGE_KEY_SETTINGS = 'scrap_brawl_settings_v1';

export const DEFAULT_KEYBINDS = {
  skill0: 'Mouse0',
  skill1: 'Mouse2',
  skill2: 'Space',
  ult: 'KeyQ',
};

export const DEFAULT_SETTINGS = {
  bgmEnabled: true,
  bgmVolume: 0.55,
  sfxEnabled: true,
  sfxVolume: 0.9,
  shakeEnabled: true,
  keybinds: { ...DEFAULT_KEYBINDS },
};

let cachedShakeEnabled = true;
let cachedKeybinds = { ...DEFAULT_KEYBINDS };

export function getScreenShakeScale() {
  return cachedShakeEnabled ? 1 : 0;
}

export function formatKeybindLabel(code) {
  if (!code) return '?';
  if (code === 'Mouse0') return 'LMB';
  if (code === 'Mouse2') return 'RMB';
  if (code === 'Mouse1') return 'MMB';
  if (code === 'Space') return 'SPACE';
  if (code.startsWith('Key') && code.length === 4) return code.slice(3).toUpperCase();
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHIFT';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'CTRL';
  if (code === 'AltLeft' || code === 'AltRight') return 'ALT';
  if (code === 'Tab') return 'TAB';
  return code.toUpperCase().slice(0, 6);
}

export function getKeybinds() {
  return cachedKeybinds;
}

export function getSkillKeyLabel(slot) {
  if (slot === 'ult') return formatKeybindLabel(cachedKeybinds.ult || DEFAULT_KEYBINDS.ult);
  const key = `skill${slot}`;
  return formatKeybindLabel(cachedKeybinds[key] || DEFAULT_KEYBINDS[key] || 'SPACE');
}

export function matchesActionEvent(event, action, isMouse = false) {
  const bound = cachedKeybinds[action] || DEFAULT_KEYBINDS[action];
  if (!bound) return false;
  if (isMouse) return bound === `Mouse${event.button}`;
  return bound === event.code;
}

function sanitizeKeybinds(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    skill0: typeof src.skill0 === 'string' && src.skill0 ? src.skill0 : DEFAULT_KEYBINDS.skill0,
    skill1: typeof src.skill1 === 'string' && src.skill1 ? src.skill1 : DEFAULT_KEYBINDS.skill1,
    skill2: typeof src.skill2 === 'string' && src.skill2 ? src.skill2 : DEFAULT_KEYBINDS.skill2,
    ult: typeof src.ult === 'string' && src.ult ? src.ult : DEFAULT_KEYBINDS.ult,
  };
}

export function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_SETTINGS) || '{}');
    const out = {
      bgmEnabled: typeof raw.bgmEnabled === 'boolean' ? raw.bgmEnabled : DEFAULT_SETTINGS.bgmEnabled,
      bgmVolume: Number.isFinite(raw.bgmVolume) ? Math.max(0, Math.min(1, raw.bgmVolume)) : DEFAULT_SETTINGS.bgmVolume,
      sfxEnabled: typeof raw.sfxEnabled === 'boolean' ? raw.sfxEnabled : DEFAULT_SETTINGS.sfxEnabled,
      sfxVolume: Number.isFinite(raw.sfxVolume) ? Math.max(0, Math.min(1, raw.sfxVolume)) : DEFAULT_SETTINGS.sfxVolume,
      shakeEnabled: typeof raw.shakeEnabled === 'boolean' ? raw.shakeEnabled : DEFAULT_SETTINGS.shakeEnabled,
      keybinds: sanitizeKeybinds(raw.keybinds),
    };
    cachedShakeEnabled = out.shakeEnabled;
    cachedKeybinds = { ...out.keybinds };
    return out;
  } catch {
    cachedShakeEnabled = DEFAULT_SETTINGS.shakeEnabled;
    cachedKeybinds = { ...DEFAULT_KEYBINDS };
    return { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
  }
}

export function saveSettings(next) {
  cachedShakeEnabled = next.shakeEnabled !== false;
  cachedKeybinds = sanitizeKeybinds(next.keybinds);
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify({ ...next, keybinds: cachedKeybinds }));
  } catch {}
}

export class SettingsModalController {
  constructor(onSettingsChanged) {
    this.onSettingsChanged = onSettingsChanged;
    this.settings = loadSettings();

    // Sync initial audio state immediately
    audio.applySettings(this.settings);

    this.modal = document.getElementById('settings-modal');
    this.btnClose = document.getElementById('btn-close-settings');
    this.toggleBgm = document.getElementById('set-bgm-toggle');
    this.sliderBgm = document.getElementById('set-bgm-volume');
    this.valBgm = document.getElementById('set-bgm-val');
    this.toggleSfx = document.getElementById('set-sfx-toggle');
    this.sliderSfx = document.getElementById('set-sfx-volume');
    this.valSfx = document.getElementById('set-sfx-val');
    this.toggleShake = document.getElementById('set-shake-toggle');
    this.btnTestSfx = document.getElementById('btn-test-sfx');
    this.btnReset = document.getElementById('btn-reset-settings');
    this.keybindBtns = document.querySelectorAll('.keybind-btn[data-bind-action]');
    this.listeningAction = null;

    this.bindEvents();
    this.render();
  }

  bindEvents() {
    this.btnClose?.addEventListener('click', () => this.close());
    this.modal?.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });

    this.keybindBtns?.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.dataset.bindAction;
        this.listeningAction = this.listeningAction === action ? null : action;
        audio.playUiClick();
        this.render();
      });
    });

    window.addEventListener('keydown', (e) => {
      if (!this.listeningAction) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        this.listeningAction = null;
        this.render();
        return;
      }
      this.assignKeybind(this.listeningAction, e.code);
    }, true);

    window.addEventListener('mousedown', (e) => {
      if (!this.listeningAction) return;
      if (e.target?.closest?.('.keybind-btn')) return;
      if (e.button === 0 || e.button === 1 || e.button === 2) {
        e.preventDefault();
        e.stopPropagation();
        this.assignKeybind(this.listeningAction, `Mouse${e.button}`);
      }
    }, true);

    this.toggleBgm?.addEventListener('click', () => {
      this.settings.bgmEnabled = !this.settings.bgmEnabled;
      this.commit();
      audio.playUiClick();
    });

    this.sliderBgm?.addEventListener('input', () => {
      this.settings.bgmVolume = Number(this.sliderBgm.value) / 100;
      if (this.settings.bgmVolume > 0 && !this.settings.bgmEnabled) {
        this.settings.bgmEnabled = true;
      }
      this.commit();
    });

    this.toggleSfx?.addEventListener('click', () => {
      this.settings.sfxEnabled = !this.settings.sfxEnabled;
      this.commit();
      if (this.settings.sfxEnabled) audio.playUiClick();
    });

    this.sliderSfx?.addEventListener('input', () => {
      this.settings.sfxVolume = Number(this.sliderSfx.value) / 100;
      if (this.settings.sfxVolume > 0 && !this.settings.sfxEnabled) {
        this.settings.sfxEnabled = true;
      }
      this.commit();
    });

    this.toggleShake?.addEventListener('click', () => {
      this.settings.shakeEnabled = !this.settings.shakeEnabled;
      this.commit();
      audio.playUiClick();
    });

    this.btnTestSfx?.addEventListener('click', () => {
      audio.playHit(45, 3);
    });

    this.btnReset?.addEventListener('click', () => {
      this.listeningAction = null;
      this.settings = { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
      this.commit();
      audio.playUiClick();
    });
  }

  assignKeybind(action, newCode) {
    if (!this.settings.keybinds) this.settings.keybinds = { ...DEFAULT_KEYBINDS };
    const prevCode = this.settings.keybinds[action];
    // Swap if another action already uses newCode
    for (const [k, v] of Object.entries(this.settings.keybinds)) {
      if (k !== action && v === newCode) {
        this.settings.keybinds[k] = prevCode;
      }
    }
    this.settings.keybinds[action] = newCode;
    this.listeningAction = null;
    audio.playUiClick();
    this.commit();
  }

  commit() {
    saveSettings(this.settings);
    audio.applySettings(this.settings);
    this.render();
    this.onSettingsChanged?.(this.settings);
  }

  syncFromAudio() {
    this.settings.bgmEnabled = audio.bgmEnabled;
    this.settings.sfxEnabled = audio.enabled;
    saveSettings(this.settings);
    this.render();
  }

  render() {
    if (this.toggleBgm) {
      this.toggleBgm.classList.toggle('active', this.settings.bgmEnabled);
      this.toggleBgm.innerHTML = `${iconHtml(this.settings.bgmEnabled ? 'music' : 'mute', 15)} ${this.settings.bgmEnabled ? '開啟' : '靜音'}`;
    }
    if (this.sliderBgm) this.sliderBgm.value = String(Math.round(this.settings.bgmVolume * 100));
    if (this.valBgm) this.valBgm.textContent = `${Math.round(this.settings.bgmVolume * 100)}%`;

    if (this.toggleSfx) {
      this.toggleSfx.classList.toggle('active', this.settings.sfxEnabled);
      this.toggleSfx.innerHTML = `${iconHtml(this.settings.sfxEnabled ? 'sound' : 'mute', 15)} ${this.settings.sfxEnabled ? '開啟' : '靜音'}`;
    }
    if (this.sliderSfx) this.sliderSfx.value = String(Math.round(this.settings.sfxVolume * 100));
    if (this.valSfx) this.valSfx.textContent = `${Math.round(this.settings.sfxVolume * 100)}%`;

    if (this.toggleShake) {
      this.toggleShake.classList.toggle('active', this.settings.shakeEnabled);
      this.toggleShake.innerHTML = `${iconHtml(this.settings.shakeEnabled ? 'check' : 'close', 14)} ${this.settings.shakeEnabled ? '微震開啟' : '完全關閉'}`;
    }

    const kb = this.settings.keybinds || DEFAULT_KEYBINDS;
    this.keybindBtns?.forEach((btn) => {
      const act = btn.dataset.bindAction;
      const isListening = this.listeningAction === act;
      btn.classList.toggle('listening', isListening);
      btn.textContent = isListening ? '按任意鍵...' : formatKeybindLabel(kb[act] || DEFAULT_KEYBINDS[act]);
    });
  }

  open() {
    this.listeningAction = null;
    this.syncFromAudio();
    this.modal?.classList.remove('hidden');
  }

  close() {
    this.listeningAction = null;
    this.modal?.classList.add('hidden');
  }
}
