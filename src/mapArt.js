// mapArt.js — Cached Offscreen Comic Cel-Shaded Stage Backdrops + 9 Signature Themed Obstacle Renderers
// Every map floor & scenic mural is pre-rendered once to an offscreen canvas (0.1ms blit per frame -> locked 60 FPS!)

import { COMIC_PALETTE, drawObstacleDamageCracks, getComicPatterns } from './comicFx.js';

const backdropCache = new Map();

function drawComicStar(ctx, x, y, outerR, innerR, points = 5, fill = '#FFE600', stroke = '#111111') {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawStreetBorder(ctx, w, h, pats, primaryColor = '#FFE600', accentColor = '#111111') {
  const bw = 14;
  ctx.save();
  ctx.fillStyle = pats.hazardStripe;
  ctx.fillRect(0, 0, w, bw);
  ctx.fillRect(0, h - bw, w, bw);
  ctx.fillRect(0, 0, bw, h);
  ctx.fillRect(w - bw, 0, bw, h);

  // Colored corner bumper blocks
  const cSize = 54;
  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, cSize, bw);
  ctx.fillRect(0, 0, bw, cSize);
  ctx.fillRect(w - cSize, 0, cSize, bw);
  ctx.fillRect(w - bw, 0, bw, cSize);
  ctx.fillRect(0, h - bw, cSize, bw);
  ctx.fillRect(0, h - cSize, bw, cSize);
  ctx.fillRect(w - cSize, h - bw, cSize, bw);
  ctx.fillRect(w - bw, h - cSize, bw, cSize);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
  ctx.strokeRect(bw, bw, w - bw * 2, h - bw * 2);
  ctx.restore();
}

/**
 * STAGE 1: 🏀 STREET GRAFFITI COURT (Hi-Fi Rush / Spider-Verse Basketball & Skate Plaza)
 */
function paintCourtBackdrop(ctx, w, h, pats) {
  // Warm sunlit plaza concrete
  ctx.fillStyle = '#F3EDE2';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = pats.paperDots;
  ctx.fillRect(0, 0, w, h);

  // Subtle concrete pavement slab lines
  ctx.strokeStyle = '#E4DDD1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 80) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = 0; y <= h; y += 80) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();

  // Painted turquoise streetball court surface inset
  const cx = 135;
  const cy = 92;
  const cw = w - 270;
  const ch = h - 184;

  // Hard offset paint trim shadow
  ctx.fillStyle = 'rgba(17, 17, 17, 0.08)';
  ctx.fillRect(cx + 8, cy + 8, cw, ch);

  // Main cool sky-blue court paint (low-saturation so fighters & red telegraphs pop!)
  ctx.fillStyle = '#DCEBF5';
  ctx.fillRect(cx, cy, cw, ch);

  // Diagonal comic paint slash bands across court
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx, cy, cw, ch);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.moveTo(cx + 220, cy);
  ctx.lineTo(cx + 420, cy);
  ctx.lineTo(cx + 120, cy + ch);
  ctx.lineTo(cx - 80, cy + ch);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + cw - 360, cy);
  ctx.lineTo(cx + cw - 190, cy);
  ctx.lineTo(cx + cw - 490, cy + ch);
  ctx.lineTo(cx + cw - 660, cy + ch);
  ctx.closePath();
  ctx.fill();

  // Left & Right Coral Basketball Paint Keys
  ctx.fillStyle = '#FAD9CC';
  ctx.fillRect(cx, h / 2 - 120, 215, 240);
  ctx.fillRect(cx + cw - 215, h / 2 - 120, 215, 240);

  // Warm yellow center jump-circle fill
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 162, 0, Math.PI * 2);
  ctx.fillStyle = '#FBF2C4';
  ctx.fill();
  ctx.restore();

  // Crisp White Chalk Court Markings + Ink Outer Court Frame
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.strokeRect(cx + 4, cy + 4, cw - 8, ch - 8);
  // Half-court line
  ctx.beginPath();
  ctx.moveTo(w / 2, cy);
  ctx.lineTo(w / 2, cy + ch);
  ctx.stroke();
  // Center circle
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 162, 0, Math.PI * 2);
  ctx.stroke();
  // 3-point arcs
  ctx.beginPath();
  ctx.arc(cx + 32, h / 2, 265, -Math.PI * 0.44, Math.PI * 0.44);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + cw - 32, h / 2, 265, Math.PI * 0.56, Math.PI * 1.44);
  ctx.stroke();
  // Free-throw boxes & arcs
  ctx.strokeRect(cx, h / 2 - 120, 215, 240);
  ctx.strokeRect(cx + cw - 215, h / 2 - 120, 215, 240);
  ctx.beginPath();
  ctx.arc(cx + 215, h / 2, 74, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + cw - 215, h / 2, 74, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();

  // Bold ink outer outline of court boundary
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(cx, cy, cw, ch);
  ctx.restore();

  // Scenic Basketball Hoops mounted at far-left & far-right baseline (non-blocking visual landmarks!)
  for (const side of [-1, 1]) {
    const bx = side < 0 ? cx + 16 : cx + cw - 16;
    ctx.save();
    ctx.translate(bx, h / 2);
    // Backboard
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.fillRect(side < 0 ? -12 : 2, -52, 10, 104);
    ctx.strokeRect(side < 0 ? -12 : 2, -52, 10, 104);
    // Orange rim
    ctx.beginPath();
    ctx.arc(side < 0 ? 18 : -18, 0, 18, 0, Math.PI * 2);
    ctx.strokeStyle = '#FF5A26';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Street Graffiti Decals & Spray Stars around perimeter concrete
  ctx.save();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#1D5BFF';
  ctx.font = '900 54px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NEON STREET // 01', w / 2, h / 2 + 18);

  ctx.save();
  ctx.translate(220, 56);
  ctx.rotate(-0.04);
  ctx.fillStyle = '#FF1E6E';
  ctx.font = '900 32px Impact, "Arial Black", sans-serif';
  ctx.fillText('JAM!!', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(w - 220, h - 34);
  ctx.rotate(0.05);
  ctx.fillStyle = '#1D5BFF';
  ctx.font = '900 32px Impact, "Arial Black", sans-serif';
  ctx.fillText('SKATE OR K.O.', 0, 0);
  ctx.restore();
  ctx.restore();

  // Spray stars in safe perimeter zones
  drawComicStar(ctx, 78, 120, 18, 8, 5, 'rgba(255, 230, 0, 0.72)', 'rgba(17,17,17,0.35)');
  drawComicStar(ctx, w - 78, 120, 16, 7, 5, 'rgba(255, 30, 110, 0.55)', 'rgba(17,17,17,0.35)');
  drawComicStar(ctx, 78, h - 120, 16, 7, 5, 'rgba(0, 212, 255, 0.55)', 'rgba(17,17,17,0.35)');
  drawComicStar(ctx, w - 78, h - 120, 18, 8, 5, 'rgba(184, 255, 0, 0.72)', 'rgba(17,17,17,0.35)');

  drawStreetBorder(ctx, w, h, pats, '#FF5A5F');
}

/**
 * STAGE 2: 🏮 NEON ROOFTOP NIGHT MARKET (Cyber-Comic Tokyo Alleyway + Crosswalks + Helipad)
 */
function paintRooftopBackdrop(ctx, w, h, pats) {
  // Cool comic concrete roof slate (bright enough for crisp readability, unmistakably urban night-market!)
  ctx.fillStyle = '#E4E9F2';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = pats.paperDots;
  ctx.fillRect(0, 0, w, h);

  // Large architectural roof tile seams
  ctx.strokeStyle = '#CED6E4';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 64) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = 0; y <= h; y += 64) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();

  // Asphalt Cross-Avenue through center (clean comic slate-blue lanes)
  ctx.save();
  ctx.fillStyle = '#D5DCEB';
  ctx.fillRect(14, h / 2 - 115, w - 28, 230);
  ctx.fillRect(w / 2 - 140, 14, 280, h - 28);

  // Crisp Painted Japanese Street Zebra Crosswalks on all 4 approaches!
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = 'rgba(17,17,17,0.22)';
  ctx.lineWidth = 1.5;
  // West & East crosswalks
  for (const xBase of [270, w - 340]) {
    for (let y = h / 2 - 96; y <= h / 2 + 80; y += 30) {
      ctx.fillRect(xBase, y, 70, 16);
      ctx.strokeRect(xBase, y, 70, 16);
    }
  }
  // North & South crosswalks
  for (const yBase of [135, h - 195]) {
    for (let x = w / 2 - 112; x <= w / 2 + 96; x += 30) {
      ctx.fillRect(x, yBase, 16, 60);
      ctx.strokeRect(x, yBase, 16, 60);
    }
  }

  // Painted Neon Curb Accents (cyan / magenta lane stripes)
  ctx.fillStyle = 'rgba(0, 212, 255, 0.48)';
  ctx.fillRect(18, h / 2 - 118, w - 36, 5);
  ctx.fillStyle = 'rgba(255, 30, 110, 0.45)';
  ctx.fillRect(18, h / 2 + 113, w - 36, 5);
  ctx.restore();

  // Central Rooftop Helipad Circle ("H" emblem + directional ticks)
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.beginPath();
  ctx.arc(0, 0, 152, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 253, 249, 0.6)';
  ctx.fill();
  ctx.strokeStyle = '#FF1E6E';
  ctx.lineWidth = 6;
  ctx.setLineDash([28, 12]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(0, 0, 126, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.28)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Giant stylized "H" helipad stencil
  ctx.fillStyle = 'rgba(17, 17, 17, 0.085)';
  ctx.fillRect(-46, -54, 22, 108);
  ctx.fillRect(24, -54, 22, 108);
  ctx.fillRect(-46, -11, 92, 22);
  ctx.restore();

  // Scenic Rooftop Exhaust Grates & Stylized Cel-Shaded Neon Rain Puddles (non-blocking)
  const grates = [
    { x: 120, y: 120, w: 96, h: 48 },
    { x: w - 216, y: 120, w: 96, h: 48 },
    { x: 120, y: h - 168, w: 96, h: 48 },
    { x: w - 216, y: h - 168, w: 96, h: 48 },
  ];
  for (const g of grates) {
    ctx.save();
    ctx.fillStyle = '#B8C2D4';
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.strokeRect(g.x, g.y, g.w, g.h);
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
    ctx.lineWidth = 2;
    for (let sx = g.x + 12; sx < g.x + g.w - 6; sx += 12) {
      ctx.beginPath();
      ctx.moveTo(sx, g.y + 6);
      ctx.lineTo(sx, g.y + g.h - 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Cel-shaded cyan/pink reflected street puddles
  const puddles = [
    { x: 480, y: 390, rx: 46, ry: 22, c: 'rgba(0, 212, 255, 0.22)' },
    { x: 1120, y: 650, rx: 52, ry: 24, c: 'rgba(255, 30, 110, 0.18)' },
    { x: 470, y: 660, rx: 38, ry: 18, c: 'rgba(255, 230, 0, 0.2)' },
    { x: 1130, y: 380, rx: 40, ry: 18, c: 'rgba(0, 212, 255, 0.2)' },
  ];
  for (const p of puddles) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = p.c;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - p.rx * 0.45, p.y - 3);
    ctx.lineTo(p.x + p.rx * 0.25, p.y - 3);
    ctx.stroke();
    ctx.restore();
  }

  // Hanging Japanese Festival Paper Lantern Garlands along North & South roof ledges!
  for (const yRow of [32, h - 32]) {
    ctx.save();
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(90, yRow);
    ctx.lineTo(w - 90, yRow);
    ctx.stroke();
    for (let x = 140; x <= w - 140; x += 95) {
      if (Math.abs(x - w / 2) < 160) continue;
      ctx.fillStyle = (x / 95) % 2 === 0 ? '#FF1E6E' : '#FFE600';
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, yRow, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Japanese Cyber Street Stencils
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#111111';
  ctx.font = '900 34px "Noto Sans TC", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('新東京・屋上特區', w / 2, 92);
  ctx.fillText('止まれ // STOP', 200, h / 2 + 12);
  ctx.fillText('止まれ // STOP', w - 200, h / 2 + 12);
  ctx.restore();

  drawStreetBorder(ctx, w, h, pats, '#00D4FF');
}

/**
 * STAGE 3: ⚙️ FOUNDRY BLAST WORKS (Industrial Mech Deck + Magma Grates + Conveyor Tracks)
 */
function paintFoundryBackdrop(ctx, w, h, pats) {
  // Warm industrial bolted steel-ochre deck
  ctx.fillStyle = '#EBE2D3';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = pats.paperDots;
  ctx.fillRect(0, 0, w, h);

  // Riveted Steel Floor Plates
  ctx.strokeStyle = '#D5C9B6';
  ctx.lineWidth = 2;
  for (let x = 0; x <= w; x += 128) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y <= h; y += 128) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // Tiny corner rivets at plate intersections
  ctx.fillStyle = '#BFB29E';
  for (let x = 128; x < w; x += 128) {
    for (let y = 128; y < h; y += 128) {
      ctx.beginPath();
      ctx.arc(x - 8, y - 8, 2.2, 0, Math.PI * 2);
      ctx.arc(x + 8, y - 8, 2.2, 0, Math.PI * 2);
      ctx.arc(x - 8, y + 8, 2.2, 0, Math.PI * 2);
      ctx.arc(x + 8, y + 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Scenic Molten Magma Slag Trenches under Heavy Steel Grates (North & South outer edges — visual drama, safe to walk over!)
  const trenches = [
    { x: 110, y: 38, w: 470, h: 52 },
    { x: w - 580, y: 38, w: 470, h: 52 },
    { x: 110, y: h - 90, w: 470, h: 52 },
    { x: w - 580, y: h - 90, w: 470, h: 52 },
  ];
  for (const t of trenches) {
    ctx.save();
    // Molten orange-yellow slag glow beneath grate
    ctx.fillStyle = '#FF5A1F';
    ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.fillStyle = '#FFC300';
    ctx.fillRect(t.x + 12, t.y + 10, t.w - 24, t.h - 20);
    // Cel-shaded bright hot streaks
    ctx.fillStyle = '#FFF099';
    ctx.fillRect(t.x + 40, t.y + 19, t.w * 0.35, 10);
    ctx.fillRect(t.x + t.w * 0.56, t.y + 23, t.w * 0.28, 8);
    // Heavy black iron floor bars over lava
    ctx.fillStyle = 'rgba(30, 28, 26, 0.72)';
    for (let bx = t.x + 14; bx < t.x + t.w - 8; bx += 22) {
      ctx.fillRect(bx, t.y, 7, t.h);
    }
    ctx.fillRect(t.x, t.y + t.h / 2 - 3, t.w, 6);
    // Bold yellow-black bolted frame
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(t.x, t.y, t.w, t.h);
    ctx.restore();
  }

  // Industrial Conveyor Belt Tracks leading into Central Blast Bay
  ctx.save();
  // Horizontal conveyor lane
  ctx.fillStyle = '#D2C8B8';
  ctx.fillRect(140, h / 2 - 46, w - 280, 92);
  ctx.strokeStyle = '#9C9180';
  ctx.lineWidth = 3;
  ctx.strokeRect(140, h / 2 - 46, w - 280, 92);
  // Belt chevrons pointing toward center
  ctx.strokeStyle = '#FF6B00';
  ctx.lineWidth = 4;
  for (let x = 200; x < w / 2 - 190; x += 58) {
    ctx.beginPath();
    ctx.moveTo(x - 12, h / 2 - 22);
    ctx.lineTo(x + 10, h / 2);
    ctx.lineTo(x - 12, h / 2 + 22);
    ctx.stroke();
  }
  for (let x = w - 200; x > w / 2 + 190; x -= 58) {
    ctx.beginPath();
    ctx.moveTo(x + 12, h / 2 - 22);
    ctx.lineTo(x - 10, h / 2);
    ctx.lineTo(x + 12, h / 2 + 22);
    ctx.stroke();
  }
  ctx.restore();

  // Central Octagonal Heavy Blast Platform
  ctx.save();
  ctx.translate(w / 2, h / 2);
  const octR = 190;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const px = Math.cos(a) * octR;
    const py = Math.sin(a) * octR;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#DFD5C5';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Inner yellow hazard band ring
  ctx.beginPath();
  ctx.arc(0, 0, 152, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 107, 0, 0.55)';
  ctx.lineWidth = 10;
  ctx.setLineDash([22, 14]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Stenciled Industrial Markings
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#111111';
  ctx.font = '900 42px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BLAST BAY // 03', w / 2, h / 2 + 14);
  ctx.font = '900 24px Impact, "Arial Black", sans-serif';
  ctx.fillText('SECTOR-W // CAUTION', 220, 195);
  ctx.fillText('SECTOR-E // CAUTION', w - 220, 195);
  ctx.fillText('HIGH HEAT', 220, h - 180);
  ctx.fillText('HIGH HEAT', w - 220, h - 180);
  ctx.restore();

  drawStreetBorder(ctx, w, h, pats, '#FF6B00');
}

/**
 * Draws a richly illustrated, offscreen-cached themed stage backdrop in ~0.1ms per frame.
 */
export function drawThemedMapBackdrop(ctx, w, h, mapId = 'arena') {
  const key = `${mapId}_${w}x${h}`;
  let offscreen = backdropCache.get(key);
  if (!offscreen) {
    offscreen = document.createElement('canvas');
    offscreen.width = w;
    offscreen.height = h;
    const octx = offscreen.getContext('2d');
    const pats = getComicPatterns(octx);
    if (mapId === 'maze') paintRooftopBackdrop(octx, w, h, pats);
    else if (mapId === 'factory') paintFoundryBackdrop(octx, w, h, pats);
    else paintCourtBackdrop(octx, w, h, pats);
    backdropCache.set(key, offscreen);
  }
  ctx.drawImage(offscreen, 0, 0);
  // Subtle heavy comic cardstock paper grain overlay (4% opacity, cached offscreen)
  const pats = getComicPatterns(ctx);
  if (pats.paperGrain) {
    ctx.save();
    ctx.fillStyle = pats.paperGrain;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

/**
 * Draws bespoke Cel-Shaded themed obstacle props matching each map's style!
 * Styles: bleacher | speaker | planter | kiosk | billboard | vending | container | furnace | crate
 */
export function drawThemedObstacle(ctx, obs, elapsed = 0) {
  const { x, y, w, h, style, color = '#FFE600', label = '' } = obs;
  const depth = 10;

  ctx.save();
  if ((obs.shakeTimer || 0) > 0) {
    const mag = Math.min(1, obs.shakeTimer / 0.14) * 3.8;
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }
  // Hard unfeathered comic drop shadow
  ctx.fillStyle = COMIC_PALETTE.shadow;
  ctx.fillRect(x + 9, y + 9, w, h);

  if (style === 'bleacher') {
    // Tiered Streetball Stadium Bleachers with Bold Stripes & Graffiti Tag
    ctx.fillStyle = '#2B2B2E';
    ctx.fillRect(x, y, w, h);
    const rows = 3;
    const rowH = (h - 6) / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = r === 0 ? color : r === 1 ? '#FFFDF9' : '#E2DDD5';
      ctx.fillRect(x + 3, y + 3 + r * rowH, w - 6, rowH - 2);
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 3, y + 3 + r * rowH, w - 6, rowH - 2);
    }
    // Side handrails
    ctx.fillStyle = COMIC_PALETTE.yellow;
    ctx.fillRect(x, y, 10, h);
    ctx.fillRect(x + w - 10, y, 10, h);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeRect(x, y, 10, h);
    ctx.strokeRect(x + w - 10, y, 10, h);
  } else if (style === 'speaker') {
    // Chunky Street Boombox Speaker Tower with Animated Bass Woofer Cones!
    const pulse = 1 + Math.sin(elapsed * 9.5) * 0.09;
    ctx.fillStyle = '#1E1F24';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#31343D';
    ctx.fillRect(x, y, w, h - depth);
    // Yellow racing stripe along top cap
    ctx.fillStyle = color;
    ctx.fillRect(x + 4, y + 4, w - 8, 12);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h - depth);
    // Twin circular bass cones
    const cx = x + w / 2;
    const cones = [y + 38, y + h - depth - 28];
    for (const cy of cones) {
      const r = Math.min(w * 0.34, 21);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#111111';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.72 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = '#111111';
      ctx.fill();
    }
  } else if (style === 'planter') {
    // Concrete Street Planter bursting with Cel-Shaded Comic Foliage & Yellow Blossoms!
    ctx.fillStyle = '#C5BDB0';
    ctx.fillRect(x, y + 6, w, h - 6);
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(x, y, w, h - 8);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    // Soil bed
    ctx.fillStyle = '#5C4433';
    ctx.fillRect(x + 8, y + 6, w - 16, h - 18);
    // Stylized overlapping cel-shaded bush puffs
    const puffs = Math.max(3, Math.floor((w - 20) / 30));
    for (let i = 0; i < puffs; i++) {
      const px = x + 22 + (i * (w - 44)) / Math.max(1, puffs - 1);
      const py = y + h * 0.42 + (i % 2 === 0 ? -3 : 3);
      ctx.beginPath();
      ctx.arc(px, py, 17, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#2ECC71' : '#22B55E';
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.ink;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Hard cel highlight crescent
      ctx.beginPath();
      ctx.arc(px - 4, py - 5, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#B8FF00';
      ctx.fill();
    }
  } else if (style === 'kiosk') {
    // Japanese Night Market Kiosk Roof with Striped Fabric Awning & Bold Kanji Plaque!
    ctx.fillStyle = '#2B2D38';
    ctx.fillRect(x, y + depth, w, h - depth);
    // Striped Awning Top
    const stripes = 6;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? color : '#FFFDF9';
      ctx.fillRect(x + i * sw, y, sw, h - depth);
    }
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h - depth);
    // Center rooftop sign plaque with bold kanji
    const pw = 58;
    const ph = 26;
    const px = x + (w - pw) / 2;
    const py = y + (h - depth - ph) / 2;
    ctx.fillStyle = COMIC_PALETTE.ink;
    ctx.fillRect(px + 3, py + 3, pw, ph);
    ctx.fillStyle = COMIC_PALETTE.yellow;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(px, py, pw, ph);
    if (label) {
      ctx.fillStyle = COMIC_PALETTE.ink;
      ctx.font = '900 15px "Noto Sans TC", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px + pw / 2, py + ph / 2 + 1);
    }
  } else if (style === 'billboard') {
    // Cyber-Comic Neon Rooftop Billboard / HVAC Wall
    ctx.fillStyle = '#252936';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#383E52';
    ctx.fillRect(x, y, w, h - depth);
    // Neon panel face
    ctx.fillStyle = color;
    ctx.fillRect(x + 7, y + 8, w - 14, h - depth - 16);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h - depth);
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 7, y + 8, w - 14, h - depth - 16);
    // Bold vertical cyber text
    if (label) {
      ctx.save();
      ctx.translate(x + w / 2, y + (h - depth) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = COMIC_PALETTE.ink;
      ctx.font = '900 18px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 1);
      ctx.restore();
    }
    // Glowing animated status LED
    const blink = Math.sin(elapsed * 6) > 0;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h - depth + 5, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = blink ? '#B8FF00' : '#FF1E6E';
    ctx.fill();
  } else if (style === 'vending') {
    // Bright Japanese Comic Vending Machine Pair
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h - depth);
    // Glowing white display window bar
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 10, y + 7, w - 20, 15);
    // Tiny colorful drink cans inside window
    const cans = ['#FF1E6E', '#FFE600', '#00D4FF', '#B8FF00', '#FF6B00'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = cans[i % cans.length];
      ctx.fillRect(x + 16 + i * ((w - 36) / 5), y + 10, 9, 9);
    }
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h - depth);
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 10, y + 7, w - 20, 15);
  } else if (style === 'container') {
    // Corrugated Industrial Shipping Cargo Container (Orange / Steel Blue)
    ctx.fillStyle = '#2A2A2D';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h - depth);
    // Corrugated vertical steel ribs
    ctx.fillStyle = 'rgba(17, 17, 17, 0.16)';
    for (let rx = x + 12; rx < x + w - 10; rx += 14) {
      ctx.fillRect(rx, y + 4, 6, h - depth - 8);
    }
    // White stencil plate
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(x + w - 58, y + 10, 48, 22);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + w - 58, y + 10, 48, 22);
    if (label) {
      ctx.fillStyle = COMIC_PALETTE.ink;
      ctx.font = '900 12px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w - 34, y + 21);
    }
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h - depth);
  } else if (style === 'furnace') {
    // Heavy Foundry Plasma Furnace Core with Pulsing Molten Vent Grille!
    const heat = 0.5 + 0.5 * Math.sin(elapsed * 7);
    ctx.fillStyle = '#252324';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#4B484B';
    ctx.fillRect(x, y, w, h - depth);
    // Yellow caution side collars
    ctx.fillStyle = COMIC_PALETTE.yellow;
    ctx.fillRect(x + 3, y + 3, 18, h - depth - 6);
    ctx.fillRect(x + w - 21, y + 3, 18, h - depth - 6);
    // Glowing molten plasma core grille
    const gx = x + 28;
    const gw = w - 56;
    const gh = h - depth - 14;
    ctx.fillStyle = heat > 0.5 ? '#FF5A1F' : '#FF3B30';
    ctx.fillRect(gx, y + 7, gw, gh);
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(gx + 6, y + 12, gw - 12, Math.max(6, gh - 10));
    // Iron vent slats over molten core
    ctx.fillStyle = '#1D1B1C';
    for (let sx = gx + 10; sx < gx + gw - 6; sx += 14) {
      ctx.fillRect(sx, y + 7, 5, gh);
    }
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h - depth);
    ctx.lineWidth = 2;
    ctx.strokeRect(gx, y + 7, gw, gh);
  } else if (style === 'crate') {
    // Bolted Industrial Wooden/Metal Hazard Crate with Diagonal Cross-Bracing!
    ctx.fillStyle = '#8C6226';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h - depth);
    const innerH = h - depth;
    // Diagonal X planks
    ctx.strokeStyle = '#996A1E';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 8); ctx.lineTo(x + w - 8, y + innerH - 8);
    ctx.moveTo(x + w - 8, y + 8); ctx.lineTo(x + 8, y + innerH - 8);
    ctx.stroke();
    // Center warning band
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(x + 12, y + innerH / 2 - 11, w - 24, 22);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 12, y + innerH / 2 - 11, w - 24, 22);
    if (label) {
      ctx.fillStyle = '#FF3B30';
      ctx.font = '900 13px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w / 2, y + innerH / 2 + 1);
    }
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeRect(x, y, w, innerH);
  } else {
    // Fallback crisp comic block
    ctx.fillStyle = '#C9C2B6';
    ctx.fillRect(x, y + depth, w, h - depth);
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(x, y, w, h - depth);
    ctx.strokeStyle = COMIC_PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h - depth);
  }

  drawObstacleDamageCracks(ctx, obs);
  ctx.restore();
}
