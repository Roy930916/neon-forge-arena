// maps.js — Shared Client/Server Comic Arena Maps (3 Distinct Visual Themes, Styled Obstacles, Oil Barrels, Jump Pads & KOTH Respawns)

export const WORLD_W = 1600;
export const WORLD_H = 1040;

const DEFAULT_RESPAWN_POINTS = [
  { x: 210, y: 520 },
  { x: 1390, y: 520 },
  { x: 230, y: 205 },
  { x: 1370, y: 205 },
  { x: 230, y: 835 },
  { x: 1370, y: 835 },
  { x: 800, y: 135 },
  { x: 800, y: 905 },
];

export const MAP_CATALOG = {
  arena: {
    id: 'arena',
    theme: 'court',
    name: '街頭塗鴉球場',
    floorTag: 'STREET COURT // 01',
    shortDesc: '雙音箱掩體 · 4 油桶 · 4 側翼跳板',
    obstacles: [
      { x: 375, y: 185, w: 170, h: 54, style: 'bleacher', color: '#FF5A5F', label: 'NORTH-A' },
      { x: 1055, y: 185, w: 170, h: 54, style: 'bleacher', color: '#1D5BFF', label: 'NORTH-B' },
      { x: 375, y: 801, w: 170, h: 54, style: 'bleacher', color: '#1D5BFF', label: 'SOUTH-A' },
      { x: 1055, y: 801, w: 170, h: 54, style: 'bleacher', color: '#FF5A5F', label: 'SOUTH-B' },
      { x: 520, y: 458, w: 72, h: 124, style: 'speaker', color: '#FFE600', label: 'BASS' },
      { x: 1008, y: 458, w: 72, h: 124, style: 'speaker', color: '#FFE600', label: 'BASS' },
      { x: 730, y: 295, w: 140, h: 48, style: 'planter', color: '#2ECC71', label: 'PARK' },
      { x: 730, y: 697, w: 140, h: 48, style: 'planter', color: '#2ECC71', label: 'PARK' },
    ],
    barrels: [
      { x: 635, y: 315 },
      { x: 965, y: 315 },
      { x: 635, y: 725 },
      { x: 965, y: 725 },
    ],
    pads: [
      { x: 420, y: 355, angle: 0.48, power: 690 },
      { x: 1180, y: 355, angle: Math.PI - 0.48, power: 690 },
      { x: 420, y: 685, angle: -0.48, power: 690 },
      { x: 1180, y: 685, angle: -Math.PI + 0.48, power: 690 },
    ],
    airdropPoints: [
      { x: 800, y: 520 },
      { x: 445, y: 520 },
      { x: 1155, y: 520 },
    ],
    respawnPoints: DEFAULT_RESPAWN_POINTS,
  },
  maze: {
    id: 'maze',
    theme: 'rooftop',
    name: '霓虹屋頂夜市',
    floorTag: 'NEO ROOFTOP // 02',
    shortDesc: '攤販巷戰 · 狹縫反彈 · 6 油桶',
    obstacles: [
      { x: 345, y: 215, w: 150, h: 64, style: 'kiosk', color: '#FF1E6E', label: '拉麵' },
      { x: 1105, y: 215, w: 150, h: 64, style: 'kiosk', color: '#00D4FF', label: '電玩' },
      { x: 345, y: 761, w: 150, h: 64, style: 'kiosk', color: '#00D4FF', label: '串燒' },
      { x: 1105, y: 761, w: 150, h: 64, style: 'kiosk', color: '#FF1E6E', label: '斬屋' },
      { x: 565, y: 355, w: 58, h: 138, style: 'billboard', color: '#FFE600', label: 'NEO' },
      { x: 565, y: 547, w: 58, h: 138, style: 'billboard', color: '#9B4DFF', label: '24H' },
      { x: 977, y: 355, w: 58, h: 138, style: 'billboard', color: '#9B4DFF', label: '24H' },
      { x: 977, y: 547, w: 58, h: 138, style: 'billboard', color: '#FFE600', label: 'NEO' },
      { x: 745, y: 245, w: 110, h: 48, style: 'vending', color: '#1D5BFF', label: 'DRINK' },
      { x: 745, y: 747, w: 110, h: 48, style: 'vending', color: '#FF1E6E', label: 'SODA' },
    ],
    barrels: [
      { x: 485, y: 520 },
      { x: 1115, y: 520 },
      { x: 685, y: 325 },
      { x: 915, y: 325 },
      { x: 685, y: 715 },
      { x: 915, y: 715 },
    ],
    pads: [
      { x: 265, y: 345, angle: 0.42, power: 710 },
      { x: 1335, y: 345, angle: Math.PI - 0.42, power: 710 },
      { x: 265, y: 695, angle: -0.42, power: 710 },
      { x: 1335, y: 695, angle: -Math.PI + 0.42, power: 710 },
    ],
    airdropPoints: [
      { x: 800, y: 520 },
      { x: 800, y: 345 },
      { x: 800, y: 695 },
    ],
    respawnPoints: DEFAULT_RESPAWN_POINTS,
  },
  factory: {
    id: 'factory',
    theme: 'foundry',
    name: '熔岩重工煉場',
    floorTag: 'BLAST FOUNDRY // 03',
    shortDesc: '貨櫃熔爐 · 8 連鎖油桶 · 4 輸送彈射',
    obstacles: [
      { x: 350, y: 305, w: 145, h: 66, style: 'container', color: '#FF6B00', label: 'NF-01' },
      { x: 1105, y: 305, w: 145, h: 66, style: 'container', color: '#2B6CB0', label: 'NF-02' },
      { x: 350, y: 669, w: 145, h: 66, style: 'container', color: '#2B6CB0', label: 'NF-03' },
      { x: 1105, y: 669, w: 145, h: 66, style: 'container', color: '#FF6B00', label: 'NF-04' },
      { x: 726, y: 245, w: 148, h: 60, style: 'furnace', color: '#FF3B30', label: 'CORE-A' },
      { x: 726, y: 735, w: 148, h: 60, style: 'furnace', color: '#FF3B30', label: 'CORE-B' },
      { x: 382, y: 482, w: 72, h: 76, style: 'crate', color: '#E0A82E', label: 'TNT' },
      { x: 1146, y: 482, w: 72, h: 76, style: 'crate', color: '#E0A82E', label: 'TNT' },
    ],
    barrels: [
      { x: 675, y: 430 },
      { x: 925, y: 430 },
      { x: 675, y: 610 },
      { x: 925, y: 610 },
      { x: 555, y: 250 },
      { x: 1045, y: 250 },
      { x: 555, y: 790 },
      { x: 1045, y: 790 },
    ],
    pads: [
      { x: 540, y: 520, angle: 0, power: 740 },
      { x: 1060, y: 520, angle: Math.PI, power: 740 },
      { x: 800, y: 350, angle: Math.PI / 2, power: 680 },
      { x: 800, y: 690, angle: -Math.PI / 2, power: 680 },
    ],
    airdropPoints: [
      { x: 800, y: 520 },
      { x: 580, y: 520 },
      { x: 1020, y: 520 },
    ],
    respawnPoints: DEFAULT_RESPAWN_POINTS,
  },
};

export function getMapConfig(mapId) {
  const cfg = MAP_CATALOG[mapId] || MAP_CATALOG.arena;
  return {
    id: cfg.id,
    theme: cfg.theme || 'court',
    name: cfg.name,
    floorTag: cfg.floorTag || 'ARENA // 01',
    shortDesc: cfg.shortDesc,
    obstacles: cfg.obstacles.map((o) => ({ ...o })),
    barrels: cfg.barrels.map((b, idx) => ({
      id: `barrel_${idx}`,
      x: b.x,
      y: b.y,
      radius: 20,
      hp: 45,
      maxHp: 45,
      alive: true,
      respawnTimer: 0,
      flash: 0,
    })),
    pads: cfg.pads.map((p, idx) => ({
      id: `pad_${idx}`,
      x: p.x,
      y: p.y,
      radius: 28,
      angle: p.angle,
      power: p.power,
      cooldown: 0,
    })),
    airdropPoints: cfg.airdropPoints.map((pt) => ({ ...pt })),
    respawnPoints: (cfg.respawnPoints || DEFAULT_RESPAWN_POINTS).map((pt) => ({ ...pt })),
  };
}
