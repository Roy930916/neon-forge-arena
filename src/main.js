// main.js — Entrypoint wiring Title Screen, Avatar Studio, Workshop, Local AI Arena, Online 1v1 Arena & Steal-Opponent-Build Loop

import './style.css';
import { GAME_CONFIG } from './config.js';
import { hydrateIcons, iconHtml } from './icons.js';
import { SettingsModalController } from './settings.js';
import { TitleScreenController } from './titleScreen.js';
import { AvatarWorkshopController } from './avatarWorkshop.js';
import { WorkshopController } from './workshop.js';
import { ArenaEngine } from './arena.js';

let titleScreen = null;
let avatarStudio = null;
let workshop = null;
let arena = null;
let settingsModal = null;

function applyBrandTitle() {
  document.title = GAME_CONFIG.PAGE_TITLE;
  const logo = document.querySelector('.title-logo');
  if (logo) {
    logo.textContent = GAME_CONFIG.TITLE;
    logo.setAttribute('data-text', GAME_CONFIG.TITLE);
  }
  const sub = document.querySelector('.title-subtitle');
  if (sub) sub.textContent = GAME_CONFIG.SUBTITLE;
  const brandTitle = document.querySelector('.brand-title');
  if (brandTitle) brandTitle.textContent = GAME_CONFIG.TITLE;
}

function init() {
  applyBrandTitle();
  hydrateIcons(document);

  settingsModal = new SettingsModalController(() => {
    titleScreen?.syncSoundButton();
    workshop?.syncSoundButton();
    workshop?.renderAll();
  });

  arena = new ArenaEngine(
    () => {
      workshop.setPaused(false);
      workshop.renderProfileBadges();
    },
    (stolenBuild) => {
      workshop.setPaused(false);
      workshop.renderProfileBadges();
      workshop.applyStolenBuild(stolenBuild);
    },
    (onBuildUpdated) => {
      workshop.openSkillLibraryForBo3(onBuildUpdated);
    },
    () => {
      workshop.renderProfileBadges();
    }
  );

  avatarStudio = new AvatarWorkshopController((savedAvatar) => {
    workshop?.setAvatar(savedAvatar);
    titleScreen?.setPlayerAvatar(savedAvatar);
    workshop?.showToast('角色造型已套用並儲存！');
  });

  workshop = new WorkshopController(
    (validatedBuild, mode, battleOptions) => {
      workshop.setPaused(true);
      arena.startMatch(validatedBuild, mode, battleOptions);
    },
    (onlineMatchStartMsg) => {
      workshop.setPaused(true);
      arena.startOnlineMatch(onlineMatchStartMsg);
    },
    () => {
      workshop.setPaused(true);
      workshop.renderProfileBadges();
      titleScreen.show();
    },
    () => {
      avatarStudio.open();
    },
    () => {
      settingsModal.open();
    }
  );

  // Start paused behind the full-screen Comic Title Screen until player clicks "開始遊戲"
  workshop.setPaused(true);

  titleScreen = new TitleScreenController(
    () => {
      workshop.setPaused(false);
      workshop.resizePracticeCanvas();
      workshop.syncSoundButton();
    },
    () => {
      avatarStudio.open();
    },
    () => {
      settingsModal.open();
    }
  );

  // Check ?room=XXXX invite link parameter -> jump straight to Friend Room join modal!
  const urlRoom = new URLSearchParams(window.location.search).get('room');
  if (urlRoom && /^\d{4}$/.test(urlRoom.trim())) {
    titleScreen.hide();
    workshop.setPaused(false);
    workshop.resizePracticeCanvas();
    workshop.mode = 'online';
    workshop.el.modeOpts.forEach((b) => b.classList.toggle('active', b.dataset.mode === 'online'));
    workshop.el.btnPlay.innerHTML = `連線對戰 ${iconHtml('play', 14)}`;
    workshop.openRoomModal(urlRoom.trim());
  }

  document.getElementById('btn-result-telemetry')?.addEventListener('click', () => {
    workshop?.openTelemetryModal('combat');
  });

  window.__NEON_FORGE__ = { titleScreen, avatarStudio, workshop, arena };
}

init();
