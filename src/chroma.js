// chroma.js — 10-Theme Skill Chroma Engine (6 Comic Solids + 4 Multi-Color / Dynamic Animated Chromas)
// Works across ALL skill categories (Projectile, Grenade, Dash, Shield, Summon, Melee, Tether) at locked 60 FPS!

export const SKILL_CHROMAS = [
  // 6 High-Contrast Comic Solid Colors
  { id: 'solid_blue', label: '電光藍', color: '#1D5BFF', swatch: '#1D5BFF', kind: 'solid' },
  { id: 'solid_pink', label: '電桃紅', color: '#FF1E6E', swatch: '#FF1E6E', kind: 'solid' },
  { id: 'solid_lime', label: '萊姆綠', color: '#B8FF00', swatch: '#B8FF00', kind: 'solid' },
  { id: 'solid_yellow', label: '漫畫黃', color: '#FFE600', swatch: '#FFE600', kind: 'solid' },
  { id: 'solid_orange', label: '烈焰橘', color: '#FF6B00', swatch: '#FF6B00', kind: 'solid' },
  { id: 'solid_purple', label: '賽博紫', color: '#9B4DFF', swatch: '#9B4DFF', kind: 'solid' },

  // 4 Special Multi-Color / Dynamic Chromas
  {
    id: 'neon_dual',
    label: '霓虹雙色',
    color: '#00D4FF',
    secondary: '#FF1E6E',
    swatch: 'linear-gradient(135deg, #00D4FF 0%, #00D4FF 48%, #FF1E6E 52%, #FF1E6E 100%)',
    kind: 'dual',
  },
  {
    id: 'solar_lava',
    label: '烈日熔岩',
    color: '#FFE600',
    secondary: '#FF2A2A',
    swatch: 'linear-gradient(135deg, #FFE600 0%, #FF6B00 50%, #FF2A2A 100%)',
    kind: 'lava',
  },
  {
    id: 'aurora_rainbow',
    label: '極光虹彩',
    color: '#00D4FF',
    secondary: '#FF1E6E',
    swatch: 'conic-gradient(#FF1E6E, #FFE600, #B8FF00, #00D4FF, #9B4DFF, #FF1E6E)',
    kind: 'rainbow',
  },
  {
    id: 'manga_ink',
    label: '黑白漫畫墨印',
    color: '#111111',
    secondary: '#FFFFFF',
    swatch: 'repeating-linear-gradient(135deg, #111111 0 5px, #FFFFFF 5px 10px)',
    kind: 'ink',
  },
];

const CHROMA_MAP = new Map(SKILL_CHROMAS.map((c) => [c.id, c]));

export function sanitizeChroma(chromaId, fallbackColor = '#1D5BFF') {
  if (typeof chromaId === 'string' && CHROMA_MAP.has(chromaId)) return chromaId;
  const col = String(fallbackColor || '').toUpperCase();
  const matched = SKILL_CHROMAS.find((c) => c.kind === 'solid' && c.color.toUpperCase() === col);
  return matched ? matched.id : 'solid_blue';
}

export function getChromaDef(chromaId, fallbackColor = '#1D5BFF') {
  if (typeof chromaId === 'string' && CHROMA_MAP.has(chromaId)) return CHROMA_MAP.get(chromaId);
  return CHROMA_MAP.get(sanitizeChroma(chromaId, fallbackColor)) || SKILL_CHROMAS[0];
}

function lerpHex(hexA, hexB, t) {
  const f = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(ar + (br - ar) * f);
  const g = Math.round(ag + (bg - ag) * f);
  const bl = Math.round(ab + (bb - ab) * f);
  return `rgb(${r}, ${g}, ${bl})`;
}

/**
 * Resolves the active primary fill color for a skill's chroma at current time `elapsed` and optional `offset`
 * (e.g., dash afterimage index, shard index, multi-shot pellet index!).
 */
export function resolveChromaColor(chromaId, fallbackColor = '#1D5BFF', elapsed = 0, offset = 0) {
  if (!chromaId || chromaId.startsWith('solid_')) {
    const def = CHROMA_MAP.get(chromaId);
    return def ? def.color : (fallbackColor || '#1D5BFF');
  }
  if (chromaId === 'aurora_rainbow') {
    const hue = Math.floor(((elapsed * 150) + offset * 56) % 360 + 360) % 360;
    return `hsl(${hue}, 96%, 54%)`;
  }
  if (chromaId === 'neon_dual') {
    const wave = 0.5 + 0.5 * Math.sin(elapsed * 5.2 + offset * 1.4);
    return lerpHex('#00D4FF', '#FF1E6E', wave);
  }
  if (chromaId === 'solar_lava') {
    const wave = 0.5 + 0.5 * Math.sin(elapsed * 6.0 + offset * 1.25);
    return lerpHex('#FFE600', '#FF2A2A', wave);
  }
  if (chromaId === 'manga_ink') {
    const toggle = (Math.floor(elapsed * 6) + Math.round(offset)) % 2 === 0;
    return toggle ? '#111111' : '#FFFFFF';
  }
  return fallbackColor || '#1D5BFF';
}

/**
 * Returns a secondary accent color for dual-tone outlines, bursts, and afterimage chromatic pairs.
 */
export function resolveChromaAccent(chromaId, fallbackColor = '#FFE600', elapsed = 0, offset = 0) {
  if (chromaId === 'aurora_rainbow') {
    const hue = Math.floor(((elapsed * 150) + offset * 56 + 135) % 360 + 360) % 360;
    return `hsl(${hue}, 96%, 56%)`;
  }
  if (chromaId === 'neon_dual') return '#FF1E6E';
  if (chromaId === 'solar_lava') return '#FF2A2A';
  if (chromaId === 'manga_ink') return '#FFFFFF';
  return fallbackColor || '#FFFFFF';
}
