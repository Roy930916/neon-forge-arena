// icons.js — Unified Hand-Drawn Comic Cel-Shaded SVG Icon Library
// All icons use crisp 2.5px #111111 ink strokes, round caps/joins, and flat high-contrast comic fills.
// Zero system emojis anywhere in the UI!

const INK = '#111111';

const ICON_PATHS = {
  // === 7 SKILL CATEGORIES ===
  projectile: `
    <circle cx="12" cy="12" r="7.5" fill="#1D5BFF" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="12" cy="12" r="3" fill="#FFFFFF" stroke="${INK}" stroke-width="2.2"/>
    <path d="M12 2v3.2M12 18.8V22M2 12h3.2M18.8 12H22" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
  aoe: `
    <circle cx="11.5" cy="14" r="6.8" fill="#FF1E6E" stroke="${INK}" stroke-width="2.5"/>
    <path d="M9 12.2a2.5 2.5 0 0 1 2.4-2" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
    <rect x="9.5" y="5" width="4" height="3" rx="0.8" fill="#FFE600" stroke="${INK}" stroke-width="2.2"/>
    <path d="M13.5 6.3c2.5-1.4 4.8-1 5.5 1.2" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>
    <path d="M19.2 4.2l1.8-1.5M20.6 7.5l1.6.5M17.2 3.2l.4-1.6" stroke="#FF6B00" stroke-width="2.2" stroke-linecap="round"/>`,
  dash: `
    <path d="M13.5 2.5L5.5 13h5.5l-1.5 8.5L18.5 11H13l.5-8.5z" fill="#FFE600" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M2.5 9h3M2 15h3.5" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`,
  shield: `
    <path d="M12 2.5L4.5 5.8v5.7c0 4.8 3.2 8.4 7.5 10 4.3-1.6 7.5-5.2 7.5-10V5.8L12 2.5z" fill="#00D4FF" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M12 5.5v12.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.8"/>`,
  summon: `
    <rect x="4.5" y="7" width="15" height="12" rx="3" fill="#B8FF00" stroke="${INK}" stroke-width="2.4"/>
    <path d="M12 3v4M8.5 3h7" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="9.2" cy="12.5" r="1.7" fill="#FFFFFF" stroke="${INK}" stroke-width="1.8"/>
    <circle cx="14.8" cy="12.5" r="1.7" fill="#FFFFFF" stroke="${INK}" stroke-width="1.8"/>
    <path d="M9.5 16h5" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
  melee: `
    <path d="M19.5 3.5l-10 10-2.5-2.5 10-10 3.2-.7-.7 3.2z" fill="#FF6B00" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M6.2 12.2l5.6 5.6M4 20l4.5-4.5" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
  tether: `
    <path d="M15.5 4.5l4 4-3 3-4-4 3-3z" fill="#9B4DFF" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M8.5 11.5l4 4-3 3-4-4 3-3z" fill="#00D4FF" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M14.5 9.5l-5 5" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,

  // === UI ACTION BUTTONS ===
  settings: `
    <circle cx="12" cy="12" r="3.4" fill="#FFE600" stroke="${INK}" stroke-width="2.4"/>
    <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`,
  avatar: `
    <circle cx="12" cy="9" r="4.8" fill="#FFE600" stroke="${INK}" stroke-width="2.4"/>
    <path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5" fill="#1D5BFF" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  library: `
    <rect x="3.5" y="4" width="7" height="7" rx="1.2" fill="#FFE600" stroke="${INK}" stroke-width="2.3"/>
    <rect x="13.5" y="4" width="7" height="7" rx="1.2" fill="#00D4FF" stroke="${INK}" stroke-width="2.3"/>
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" fill="#FF1E6E" stroke="${INK}" stroke-width="2.3"/>
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" fill="#B8FF00" stroke="${INK}" stroke-width="2.3"/>`,
  boss: `
    <path d="M3.5 17.5L5 7l4.5 4.2L12 5l2.5 6.2L19 7l1.5 10.5H3.5z" fill="#FFE600" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="4" y="17.5" width="16" height="3" rx="0.8" fill="#FF1E6E" stroke="${INK}" stroke-width="2.2"/>`,
  chart: `
    <rect x="3.5" y="13" width="4.2" height="7.5" rx="0.6" fill="#00D4FF" stroke="${INK}" stroke-width="2.2"/>
    <rect x="9.9" y="8" width="4.2" height="12.5" rx="0.6" fill="#FFE600" stroke="${INK}" stroke-width="2.2"/>
    <rect x="16.3" y="4" width="4.2" height="16.5" rx="0.6" fill="#FF1E6E" stroke="${INK}" stroke-width="2.2"/>`,
  fire: `
    <path d="M12.5 2.5c1.5 3.6 5.5 5.4 5.5 10.4a6.2 6.2 0 1 1-12.4 0c0-2.5 1.3-4.6 2.8-6.2.3 1.7 1.2 2.4 2.1 2.4-.5-2.6.5-4.7 2-6.6z" fill="#FF6B00" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M12 12.2c1.2 1.3 2.2 2.4 2.2 4.1a2.4 2.4 0 1 1-4.8 0c0-1.6 1.2-2.8 2.6-4.1z" fill="#FFE600"/>`,
  sound: `
    <path d="M4 9.5h3.8L13 5.2v13.6l-5.2-4.3H4V9.5z" fill="#FFE600" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M16.5 8.8a4.8 4.8 0 0 1 0 6.4M19.2 6.2a8.2 8.2 0 0 1 0 11.6" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`,
  mute: `
    <path d="M4 9.5h3.8L13 5.2v13.6l-5.2-4.3H4V9.5z" fill="#D5CFC5" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M16.2 9.2l5 5.6M21.2 9.2l-5 5.6" stroke="#FF1E6E" stroke-width="2.6" stroke-linecap="round"/>`,
  music: `
    <path d="M9.5 17.5V6l9.5-2v11.5" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="7" cy="17.8" r="2.7" fill="#00D4FF" stroke="${INK}" stroke-width="2.3"/>
    <circle cx="16.5" cy="15.8" r="2.7" fill="#FF1E6E" stroke="${INK}" stroke-width="2.3"/>`,
  dice: `
    <rect x="3.5" y="3.5" width="17" height="17" rx="3.2" fill="#FFFFFF" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="8.5" cy="8.5" r="1.5" fill="${INK}"/>
    <circle cx="15.5" cy="8.5" r="1.5" fill="${INK}"/>
    <circle cx="12" cy="12" r="1.5" fill="#FF1E6E"/>
    <circle cx="8.5" cy="15.5" r="1.5" fill="${INK}"/>
    <circle cx="15.5" cy="15.5" r="1.5" fill="${INK}"/>`,
  save: `
    <path d="M4 4h12.5L20 7.5V20H4V4z" fill="#00D4FF" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="7.5" y="4" width="7.5" height="5" fill="#FFFFFF" stroke="${INK}" stroke-width="2"/>
    <rect x="7" y="13" width="10" height="7" fill="#FFE600" stroke="${INK}" stroke-width="2"/>`,
  copy: `
    <rect x="8.5" y="3.5" width="11" height="13" rx="1.6" fill="#FFE600" stroke="${INK}" stroke-width="2.3"/>
    <rect x="4.5" y="7.5" width="11" height="13" rx="1.6" fill="#FFFFFF" stroke="${INK}" stroke-width="2.3"/>`,
  play: `
    <path d="M6.5 4.2L20 12 6.5 19.8V4.2z" fill="#111111" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
  warn: `
    <path d="M12 3L2.5 20h19L12 3z" fill="#FFE600" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M12 9.2v4.6" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="12" cy="16.8" r="1.2" fill="${INK}"/>`,
  reset: `
    <path d="M5.5 8.5A7.5 7.5 0 1 1 5.2 15" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M4.2 4.2v4.8h4.8" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  check: `
    <path d="M4.5 12.5l5 5 10-11" fill="none" stroke="#111111" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  close: `
    <path d="M6 6l12 12M18 6L6 18" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`,
  lock: `
    <rect x="5" y="10.5" width="14" height="10" rx="2" fill="#FFE600" stroke="${INK}" stroke-width="2.4"/>
    <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="${INK}" stroke-width="2.4"/>`,
  unlock: `
    <rect x="5" y="10.5" width="14" height="10" rx="2" fill="#B8FF00" stroke="${INK}" stroke-width="2.4"/>
    <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 6.8-1.2" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
  sword: `
    <path d="M18.5 4.5l-11 11M5.5 13.5l5 5M4 20l3.5-3.5" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M5.5 4.5l11 11M18.5 13.5l-5 5M20 20l-3.5-3.5" stroke="#FF1E6E" stroke-width="2.2" stroke-linecap="round"/>`,
  globe: `
    <circle cx="12" cy="12" r="8.5" fill="#00D4FF" stroke="${INK}" stroke-width="2.4"/>
    <ellipse cx="12" cy="12" rx="4" ry="8.5" fill="none" stroke="${INK}" stroke-width="2"/>
    <path d="M3.8 12h16.4" stroke="${INK}" stroke-width="2"/>`,
  map: `
    <path d="M3.5 6.2L9 4l6 2.2L20.5 4v13.8L15 20l-6-2.2L3.5 20V6.2z" fill="#B8FF00" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M9 4v13.8M15 6.2V20" stroke="${INK}" stroke-width="2"/>`,
  flag: `
    <path d="M5.5 20.5V3.5" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M5.5 4.5h13l-2.8 4.2 2.8 4.3h-13V4.5z" fill="#FF1E6E" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>`,
  trophy: `
    <path d="M6.5 4.5h11v5.2a5.5 5.5 0 0 1-11 0V4.5z" fill="#FFE600" stroke="${INK}" stroke-width="2.4"/>
    <path d="M6.5 6.5H3.8a2.5 2.5 0 0 0 2.7 3.8M17.5 6.5h2.7a2.5 2.5 0 0 1-2.7 3.8M12 15.2v4.3M8 20h8" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`,
  star: `
    <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z" fill="#FFE600" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>`,
  starOutline: `
    <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
  info: `
    <circle cx="12" cy="12" r="8.8" fill="none" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="12" cy="8.2" r="1.2" fill="${INK}"/>
    <path d="M12 11.2v5" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`,
  bolt: `
    <path d="M13.5 2.5L5.5 13h5.5l-1.5 8.5L18.5 11H13l.5-8.5z" fill="#B8FF00" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>`,
  target: `
    <circle cx="12" cy="12" r="8" fill="#FFFFFF" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="12" cy="12" r="4.5" fill="#FF1E6E" stroke="${INK}" stroke-width="2"/>
    <circle cx="12" cy="12" r="1.5" fill="#FFE600"/>`,
  run: `
    <circle cx="14.5" cy="5.5" r="2.2" fill="#FFE600" stroke="${INK}" stroke-width="2.2"/>
    <path d="M7 11l3.5-2.5 3.5 2 3.5-1M11 12.5l-3.5 6.5M12.5 12.5l4 3-1 5" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  trash: `
    <path d="M4.5 6.5h15M9 6.5V4h6v2.5M6.5 6.5l1 13.5h9l1-13.5" fill="#FF1E6E" stroke="${INK}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M10 10.5v6M14 10.5v6" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>`,
  download: `
    <path d="M12 3.5v11.5M7.5 11l4.5 4.5 4.5-4.5" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M4.5 18.5h15" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`,
  swap: `
    <path d="M4.5 8.5h13.5M14 5l4 3.5-4 3.5M19.5 15.5H6M10 12l-4 3.5 4 3.5" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  wrench: `
    <path d="M14.7 6.3a4.5 4.5 0 0 0-5.4 5.9L4 17.5 6.5 20l5.3-5.3a4.5 4.5 0 0 0 5.9-5.4l-2.6 2.6-2.8-2.8 2.4-2.8z" fill="#00D4FF" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>`,
  snowflake: `
    <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" stroke="#1D5BFF" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="12" cy="12" r="2.6" fill="#00D4FF" stroke="${INK}" stroke-width="2"/>`,
  link: `
    <path d="M9.5 14.5l5-5M8 10.5l-2 2a3.5 3.5 0 0 0 5 5l2-2M16 13.5l2-2a3.5 3.5 0 0 0-5-5l-2 2" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
  ult: `
    <path d="M12 2.5l2.6 6.2L21 9.5l-4.8 4.4 1.4 6.6L12 17l-5.6 3.5 1.4-6.6L3 9.5l6.4-.8L12 2.5z" fill="#FF1E6E" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <circle cx="12" cy="12" r="2.4" fill="#FFE600" stroke="${INK}" stroke-width="1.8"/>`,
  rank: `
    <path d="M12 3l7.5 4.2v9.6L12 21l-7.5-4.2V7.2L12 3z" fill="#FFE600" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M12 7.5l1.6 3.2 3.5.5-2.5 2.5.6 3.5L12 15.5l-3.2 1.7.6-3.5-2.5-2.5 3.5-.5L12 7.5z" fill="#FF1E6E" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`,
  cone: `
    <path d="M5 18L19 7.5A12 12 0 0 1 19 18H5z" fill="#FF6B00" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>`,
  circleShape: `
    <circle cx="12" cy="12" r="7.5" fill="#00D4FF" stroke="${INK}" stroke-width="2.4"/>`,
  rectShape: `
    <rect x="3" y="8" width="18" height="8" rx="1.4" fill="#B8FF00" stroke="${INK}" stroke-width="2.4"/>`,
  squareShape: `
    <rect x="5" y="5" width="14" height="14" rx="1.4" fill="#FFE600" stroke="${INK}" stroke-width="2.4"/>`,
  clock: `
    <circle cx="12" cy="12" r="8.2" fill="#FFFFFF" stroke="${INK}" stroke-width="2.4"/>
    <path d="M12 7.5V12l3.4 2" fill="none" stroke="#FF1E6E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  bot: `
    <rect x="4.5" y="7" width="15" height="11.5" rx="2.6" fill="#00D4FF" stroke="${INK}" stroke-width="2.4"/>
    <path d="M12 3.5V7" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="9.2" cy="12.5" r="1.5" fill="${INK}"/>
    <circle cx="14.8" cy="12.5" r="1.5" fill="${INK}"/>`,
  spark: `
    <path d="M12 2.5L14.2 9.8 21.5 12l-7.3 2.2L12 21.5l-2.2-7.3L2.5 12l7.3-2.2L12 2.5z" fill="#FFE600" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
  chevronLeft: `
    <path d="M15 5l-7 7 7 7" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  chevronRight: `
    <path d="M9 5l7 7-7 7" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`,

  // === 6 BESPOKE STREET SKILL ICONS ===
  nail_gun: `
    <path d="M3.5 16.5l4 4 1.8-1.8-4-4-1.8 1.8z" fill="#9CA3AF" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M7.5 16.5l8.8-8.8 2.8-4.2-4.2 2.8-8.8 8.8" fill="#1D5BFF" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M16.5 3.5l4 4M19.5 2.5l1.5 2M14 5.5l1.6-2.2" stroke="#FF6B00" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="18.2" cy="5.8" r="2.2" fill="#FFE600" stroke="${INK}" stroke-width="1.6"/>`,
  heavy_sniper: `
    <path d="M3 14.5h9l8.5-2.5L12 9.5H3v5z" fill="#FFE600" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M12 9.5l8.5 2.5-8.5 2.5V9.5z" fill="#1D5BFF" stroke="${INK}" stroke-width="2"/>
    <path d="M8.5 5.5a7.5 7.5 0 0 1 0 13M13.5 7.2a5.5 5.5 0 0 1 0 9.6" fill="none" stroke="#00D4FF" stroke-width="2.2" stroke-linecap="round"/>`,
  bone_buckshot: `
    <path d="M7.5 6.5a5 5 0 1 1 9 0c1.4 1.3 1.4 3.8 0 5.3v2.7H7.5v-2.7c-1.4-1.5-1.4-4 0-5.3z" fill="#FFFDF9" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="9.8" cy="9.2" r="1.4" fill="${INK}"/>
    <circle cx="14.2" cy="9.2" r="1.4" fill="${INK}"/>
    <path d="M10 14.5v2M14 14.5v2M4 18.5l3-1.5M20 18.5l-3-1.5M12 19.5v2" stroke="#FF1E6E" stroke-width="2.2" stroke-linecap="round"/>`,
  clockwork_bot: `
    <path d="M12 2.5c-2 0-3.2 1.2-2.2 2.8L11 7h2l1.2-1.7c1-1.6-.2-2.8-2.2-2.8z" fill="#FFE600" stroke="${INK}" stroke-width="2.1" stroke-linejoin="round"/>
    <rect x="4.5" y="7.2" width="15" height="12.8" rx="2.5" fill="#B8FF00" stroke="${INK}" stroke-width="2.3"/>
    <circle cx="9.2" cy="12" r="2.2" fill="#FFFFFF" stroke="${INK}" stroke-width="1.8"/>
    <circle cx="15" cy="12.2" r="1.5" fill="#FFFFFF" stroke="${INK}" stroke-width="1.8"/>
    <path d="M7.5 16.5l1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  tail_cannon: `
    <circle cx="10.5" cy="14" r="6.2" fill="#B8FF00" stroke="${INK}" stroke-width="2.3"/>
    <path d="M12.5 9.2l7-2.2 1.6 5-7 2.2" fill="#374151" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M3 12l2.5 2L3 16" fill="#FF6B00" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M8.5 12.2l3.8 1.2" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`,
  mad_dogs: `
    <path d="M5 10L6.5 4l3.5 3.5h4L17.5 4 19 10v5.5c0 2.8-3 4.8-7 4.8s-7-2-7-4.8V10z" fill="#FFE600" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M8 10.5l2.5 1.3M16 10.5l-2.5 1.3" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <path d="M8 15.8h8l-1.3 2.5-1.5-1.6-1.2 1.6-1.2-1.6-1.5 1.6L8 15.8z" fill="#FFFFFF" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`,

  // === 7 NEW STREET AOE / DASH / SHIELD ICONS ===
  spray_can: `
    <rect x="7" y="8" width="10" height="12.5" rx="2" fill="#FF1E6E" stroke="${INK}" stroke-width="2"/>
    <path d="M8.5 8l1.2-3h4.6l1.2 3" fill="#E5E7EB" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
    <rect x="10.5" y="2.8" width="3" height="2.2" fill="#FFFFFF" stroke="${INK}" stroke-width="1.7"/>
    <circle cx="12" cy="14" r="2.6" fill="#FFE600" stroke="${INK}" stroke-width="1.6"/>
    <path d="M16 4.2l3.5-1.4M16.5 6.2l4 .2M16 8l3 1.5" stroke="#00D4FF" stroke-width="1.9" stroke-linecap="round"/>`,
  wrecking_ball: `
    <path d="M12 2.5v4.5" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="12" cy="14" r="6.4" fill="#374151" stroke="${INK}" stroke-width="2"/>
    <path d="M12 6.2v2M12 20v2M4.5 14h2M17.5 14h2M6.8 8.8l1.4 1.4M15.8 17.8l1.4 1.4M17.2 8.8l-1.4 1.4M8.2 17.8l-1.4 1.4" stroke="#FF6B00" stroke-width="2" stroke-linecap="round"/>
    <circle cx="9.8" cy="11.8" r="1.5" fill="#FFE600"/>`,
  skate_slide: `
    <path d="M6 14.5h11.5c1.8 0 2.8 1 2.5 2.5H5.5l.5-2.5z" fill="#00D4FF" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M8 14.5l1.5-5.5 3.5 1.5 3.2 4" fill="#FFFFFF" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M2.5 11h4M2 15h3M3.5 19h15" stroke="#1D5BFF" stroke-width="1.9" stroke-linecap="round"/>`,
  razor_dash: `
    <path d="M4.5 18.5L18 5c2.2 3.2 1.8 8.5-1.5 12S8.5 20.5 4.5 18.5z" fill="#FF1E6E" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M7.5 16.5L17 7.2c1 2.4.5 5.8-1.6 7.8s-5 2.2-7.9 1.5z" fill="#FFFFFF"/>
    <path d="M18.5 4.5l2.5-1.5M19.5 7l2.2.4" stroke="#FFE600" stroke-width="2" stroke-linecap="round"/>`,
  street_drift: `
    <path d="M3.5 17c3.5-5.5 6.5-5.5 9.5-1.5s5-1 7.5-7" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M3.5 13c3.5-5.5 6.5-5.5 9.5-1.5s5-1 7.5-7" fill="none" stroke="#FFE600" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M16.5 4.5h4.2v4.2" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  boombox_barrier: `
    <circle cx="12" cy="12" r="8.2" fill="#00D4FF" fill-opacity="0.28" stroke="${INK}" stroke-width="2"/>
    <path d="M7.5 10v4M10.5 7.5v9M13.5 8.8v6.4M16.5 10.2v3.6" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M10.5 8.5v7M13.5 9.8v4.4" stroke="#FFE600" stroke-width="1.3" stroke-linecap="round"/>`,
  riot_wall: `
    <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" fill="#1D5BFF" stroke="${INK}" stroke-width="2"/>
    <rect x="7" y="6.5" width="10" height="4" rx="1" fill="#E0F7FF" stroke="${INK}" stroke-width="1.7"/>
    <path d="M6 15h12M6 17.8h12" stroke="#FFE600" stroke-width="1.8" stroke-linecap="round"/>`,

  // === 12 ANIME AOE / DASH / SHIELD SKILL ICONS ===
  shrine_domain: `
    <path d="M4.5 7h15M6.5 10.5h11M8 7v12.5M16 7v12.5" stroke="#FF1E6E" stroke-width="2.3" stroke-linecap="round"/>
    <path d="M3.5 6.5c4.5 1.5 12.5 1.5 17 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M6 17l12-8" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
  spirit_bomb: `
    <circle cx="12" cy="12" r="7" fill="#00D4FF" stroke="${INK}" stroke-width="2"/>
    <circle cx="12" cy="12" r="4" fill="#E8FDFF"/>
    <circle cx="4" cy="6" r="1.4" fill="#1D5BFF"/><circle cx="20" cy="7" r="1.4" fill="#1D5BFF"/><circle cx="19" cy="18.5" r="1.4" fill="#1D5BFF"/>`,
  gravity_vortex: `
    <circle cx="12" cy="12" r="7.5" fill="#9B4DFF" fill-opacity="0.3" stroke="${INK}" stroke-width="1.9"/>
    <path d="M12 5a7 7 0 0 1 6.5 9.5M12 19a7 7 0 0 1-6.5-9.5" fill="none" stroke="#9B4DFF" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="12" cy="12" r="3" fill="${INK}"/>`,
  table_flip: `
    <polygon points="4,15 11,5 20,9 16,19" fill="#C9C2B6" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M11 8l2 4-3 3M14 11l3 1" stroke="#FF6B00" stroke-width="1.8" stroke-linecap="round"/>`,
  instant_tp: `
    <path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z" fill="#FFE600" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
    <circle cx="12" cy="12" r="2.2" fill="#FFFFFF"/>`,
  log_bomb: `
    <rect x="4" y="8" width="16" height="8" rx="3" fill="#B47B48" stroke="${INK}" stroke-width="2"/>
    <rect x="9.5" y="6.5" width="5" height="11" fill="#FFFDF9" stroke="${INK}" stroke-width="1.7"/>
    <path d="M11 10.5h2M12 9.5v4" stroke="#FF1E6E" stroke-width="1.7" stroke-linecap="round"/>`,
  thunder_iaido: `
    <path d="M3.5 17.5L10.5 10l2 3L20.5 5.5" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M3.5 17.5L10.5 10l2 3L20.5 5.5" fill="none" stroke="#FFE600" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  serious_punch: `
    <rect x="5" y="6.5" width="13.5" height="11" rx="3" fill="#FF3B30" stroke="${INK}" stroke-width="2"/>
    <path d="M9 6.5v5.5M12.5 6.5v5.5M16 6.5v5M5 12h13.5" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>`,
  infinity_barrier: `
    <polygon points="12,3 19.5,7.5 19.5,16.5 12,21 4.5,16.5 4.5,7.5" fill="#00D4FF" fill-opacity="0.3" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="12,6.5 16.5,9.2 16.5,14.8 12,17.5 7.5,14.8 7.5,9.2" fill="none" stroke="#00D4FF" stroke-width="1.8" stroke-linejoin="round"/>`,
  thunder_aura: `
    <circle cx="12" cy="12" r="7.8" fill="#B8FF00" fill-opacity="0.28" stroke="${INK}" stroke-width="1.9" stroke-dasharray="4 3"/>
    <path d="M13 5.5L8.5 12.5h4l-1.5 6 5-7h-4l1-6z" fill="#FFE600" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`,
  the_world: `
    <circle cx="12" cy="12" r="8" fill="#FFE600" stroke="${INK}" stroke-width="2"/>
    <path d="M12 7v5l3.5 2" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="12" cy="12" r="1.4" fill="#FF1E6E"/>`,
  hero_cape: `
    <path d="M7 5h10l2.5 15-7.5-3-7.5 3L7 5z" fill="#FFFFFF" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M7 5h10v3H7z" fill="#FFE600" stroke="${INK}" stroke-width="1.7"/>`,

  // === 5 MELEE WEAPON BESPOKE ICONS ===
  zangetsu: `
    <path d="M4.5 19.5l4-4" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M8.5 15.5L18.5 4.5l2 3.5-8.5 11-3.5-3.5z" fill="#18181C" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M12 19l7.5-10" stroke="#FF1E6E" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M3.5 16.5c1.5-2 3.5-1 4 1" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>`,
  santoryu: `
    <path d="M4.5 18.5L18.5 4.5M4.5 6.5l14 12M3.5 12h17" stroke="${INK}" stroke-width="2.7" stroke-linecap="round"/>
    <path d="M5.5 17.5L18 5" stroke="#B8FF00" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M5.5 7.5L18 17.5" stroke="#1DB954" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M4.5 12h15" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round"/>`,
  chainsaw: `
    <rect x="3.5" y="9" width="6.5" height="6.5" rx="1.5" fill="#FF6B00" stroke="${INK}" stroke-width="1.9"/>
    <rect x="9.5" y="9.5" width="11" height="5.5" rx="2.5" fill="#D5DBE2" stroke="${INK}" stroke-width="1.9"/>
    <path d="M11 9.5l1-2.5 1 2.5M14.5 9.5l1-2.5 1 2.5M18 9.5l1-2.5 1 2.5M11 15l1 2.5 1-2.5M15 15l1 2.5 1-2.5" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M11.5 12.2h7" stroke="#FF1E6E" stroke-width="1.6" stroke-linecap="round"/>`,
  water_breath: `
    <path d="M4 16.5c3-7 9-10 15.5-8.5-2.5 3.5-5.5 5-9 5.5 2.5 1.5 5.5 1.5 8.5 0-3 4.5-9.5 6.5-15 3z" fill="#00D4FF" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M7 13.5c2.5-3 6-4.5 10-4" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>`,
  street_pipe: `
    <path d="M5 18.5L15 8.5l2.5-2.5 2 2-2.5 2.5-10 10L5 18.5z" fill="#CBD5E1" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <rect x="13.5" y="5.5" width="4.5" height="6" rx="1" transform="rotate(-45 15.75 8.5)" fill="#FFE600" stroke="${INK}" stroke-width="1.7"/>
    <path d="M5.5 8.5l2-1.5M7 5l1 2" stroke="#FFE600" stroke-width="1.8" stroke-linecap="round"/>`,

  // === 4 ANIME PROJECTILE BESPOKE ICONS ===
  hollow_purple: `
    <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-32 12 12)" fill="none" stroke="#00D4FF" stroke-width="2"/>
    <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(32 12 12)" fill="none" stroke="#FF1E6E" stroke-width="2"/>
    <circle cx="12" cy="12" r="5.8" fill="#9B4DFF" stroke="${INK}" stroke-width="2"/>
    <circle cx="12" cy="12" r="2.7" fill="#2B0859" stroke="#FFFFFF" stroke-width="1.2"/>
    <circle cx="10.2" cy="10.2" r="1.1" fill="#FFFFFF"/>`,
  kame_beam: `
    <path d="M7.5 8.2h13v7.6h-13z" fill="#00D4FF" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M8 10.6h12.2v2.8H8z" fill="#FFFFFF"/>
    <ellipse cx="14" cy="12" rx="1.6" ry="5.6" fill="none" stroke="${INK}" stroke-width="1.7"/>
    <ellipse cx="18.2" cy="12" rx="1.4" ry="4.8" fill="none" stroke="#FFFFFF" stroke-width="1.4"/>
    <circle cx="6.5" cy="12" r="4.6" fill="#00D4FF" stroke="${INK}" stroke-width="2"/>
    <circle cx="6.5" cy="12" r="2.2" fill="#FFFFFF"/>`,
  shuriken: `
    <path d="M12 2.5L14.6 9.4L21.5 12L14.6 14.6L12 21.5L9.4 14.6L2.5 12L9.4 9.4Z" fill="#DCE4EC" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
    <circle cx="12" cy="12" r="2.2" fill="#FFFDF9" stroke="${INK}" stroke-width="1.7"/>
    <path d="M4.2 6.8A9.5 9.5 0 0 1 8.5 3.6M19.8 17.2A9.5 9.5 0 0 1 15.5 20.4" fill="none" stroke="#00D4FF" stroke-width="1.8" stroke-linecap="round"/>`,
  ora_fists: `
    <rect x="9" y="6" width="11.5" height="9.2" rx="2.8" fill="#9B4DFF" stroke="${INK}" stroke-width="2"/>
    <path d="M12.5 6v4.6M15.8 6v4.6M18.5 6.5v4.1M9 11h11.2" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
    <rect x="7" y="14.5" width="7" height="3.5" rx="1.2" fill="#FFE600" stroke="${INK}" stroke-width="1.7"/>
    <path d="M2.5 8.5h4.5M3.5 12h3.5M2.5 15.5h3" stroke="#FFE600" stroke-width="2" stroke-linecap="round"/>`,

  // === 2 ANIME SUMMON + 4 ANIME TETHER BESPOKE ICONS ===
  shadow_clone: `
    <circle cx="9" cy="9.5" r="4.2" fill="#FFE600" stroke="${INK}" stroke-width="1.8"/>
    <path d="M5.2 8.2h7.6" stroke="#1D5BFF" stroke-width="2"/>
    <circle cx="15.2" cy="11" r="4.2" fill="#FFFDF9" stroke="${INK}" stroke-width="1.8"/>
    <path d="M11.4 9.7h7.6" stroke="#1D5BFF" stroke-width="2"/>
    <path d="M15.5 16l1.5 2.5 2.8-.6-1.5 2.4 1 2.2-2.6-1-2.2 1.4.4-2.6-2-1.8 2.6-.5z" fill="#FF6B00" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`,
  stand_spirit: `
    <path d="M6.5 11.5C6.5 7 9 4.5 12 4.5s5.5 2.5 5.5 7v5.5l-5.5 2.5-5.5-2.5v-5.5z" fill="#00D4FF" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M8.5 10.5l3.5 1.2 3.5-1.2" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M12 2.2l1 2.2 2.3.3-1.7 1.5.4 2.2L12 7.3l-2 1.1.4-2.2-1.7-1.5 2.3-.3 1-2.2z" fill="#FFE600" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`,
  kurapika_chain: `
    <path d="M4 19.5l5.5-5.5" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="7.5" cy="16" rx="3" ry="1.8" transform="rotate(-45 7.5 16)" fill="#FFE600" stroke="${INK}" stroke-width="1.7"/>
    <ellipse cx="11.5" cy="12" rx="3" ry="1.8" transform="rotate(-45 11.5 12)" fill="#FFE600" stroke="${INK}" stroke-width="1.7"/>
    <polygon points="13.5,10.5 20.5,3.5 17.5,12.5 14.5,12" fill="#FFE600" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
  odm_grapple: `
    <path d="M3.5 19.5L17 6M6.5 20.5L19.5 8" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>
    <polygon points="15.5,4.5 21,3 19.5,8.5" fill="#00D4FF" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="6.2" cy="18" r="2.6" fill="#FFFFFF" stroke="${INK}" stroke-width="1.5"/>`,
  boogie_woogie: `
    <path d="M4.5 16.5L9.5 7.5l2.5 2-4.2 8.2-3.3-1.2z" fill="#FFE600" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M19.5 16.5L14.5 7.5l-2.5 2 4.2 8.2 3.3-1.2z" fill="#9B4DFF" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12 2.5v3M8.2 4l1.5 2M15.8 4l-1.5 2" stroke="#FF1E6E" stroke-width="1.9" stroke-linecap="round"/>`,
  shadow_bind: `
    <path d="M3 19.5L8 15l3 2 5.5-6.5" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M3 19.5L8 15l3 2 5.5-6.5" fill="none" stroke="#1D5BFF" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="17.5" cy="8.5" r="3.6" fill="${INK}" stroke="#1D5BFF" stroke-width="1.6"/>`,
};

export const CATEGORY_ICON_NAME = {
  projectile: 'projectile',
  aoe: 'aoe',
  dash: 'dash',
  shield: 'shield',
  summon: 'summon',
  melee: 'melee',
  tether: 'tether',
};

/**
 * Returns an inline hand-drawn comic SVG string for the given icon name.
 */
export function iconHtml(name, size = 16, extraClass = '') {
  const body = ICON_PATHS[name] || ICON_PATHS.spark;
  const cls = extraClass ? `comic-ico ${extraClass}` : 'comic-ico';
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${body}</svg>`;
}

export function categoryIconHtml(type, size = 15) {
  return iconHtml(CATEGORY_ICON_NAME[type] || 'projectile', size);
}

/**
 * Returns the skill's bespoke street-comic icon if it has a matching fxStyle,
 * otherwise falls back to its category SVG icon.
 */
export function skillIconHtml(skill, size = 15) {
  const fx = skill?.fxStyle;
  if (fx && ICON_PATHS[fx]) return iconHtml(fx, size);
  return categoryIconHtml(skill?.type, size);
}

/**
 * Hydrates all `<span data-icon="name" data-size="16"></span>` placeholders inside a DOM root.
 */
export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    const name = el.getAttribute('data-icon');
    const size = Number(el.getAttribute('data-size')) || 16;
    el.innerHTML = iconHtml(name, size);
  });
}
