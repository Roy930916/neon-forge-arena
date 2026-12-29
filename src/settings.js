// settings.js — Persistent Audio/BGM Settings Store + Comic Settings Modal Controller

import { audio } from './audio.js';
import { iconHtml } from './icons.js';

const STORAGE_KEY_SETTINGS = 'scrap_brawl_settings_v1';

export const DEFAULT_SETTINGS = {
  bgmEnabled: true,
  bgmVolume: 0.55,
  sfxEnabled: true,
  sfxVolume: 0.9,
  shakeEnabled: true,
};

let cachedShakeEnabled = true;

export function getScreenShakeScale() {
  return cachedShakeEnabled ? 1 : 0;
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
    };
    cachedShakeEnabled = out.shakeEnabled;
    return out;
  } catch {
    cachedShakeEnabled = DEFAULT_SETTINGS.shakeEnabled;
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(next) {
  cachedShakeEnabled = next.shakeEnabled !== false;
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(next));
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

    this.bindEvents();
    this.render();
  }

  bindEvents() {
    this.btnClose?.addEventListener('click', () => this.close());
    this.modal?.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });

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
      this.settings = { ...DEFAULT_SETTINGS };
      this.commit();
      audio.playUiClick();
    });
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
  }

  open() {
    this.syncFromAudio();
    this.modal?.classList.remove('hidden');
  }

  close() {
    this.modal?.classList.add('hidden');
  }
}
