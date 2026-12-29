// avatar.js — Pure-Cosmetic 7-Layer Comic Cel-Shaded Vector Avatar Engine (Zero Stat Impact, Zero shadowBlur, 60 FPS)

export const STORAGE_KEY_AVATAR = 'neon_forge_avatar_v1';

const INK = '#111111';

export const AVATAR_FACE_SHAPES = [
  { id: 'round', label: '圓潤' },
  { id: 'square', label: '微方硬派' },
  { id: 'pointed', label: '尖耳／貓耳' },
];

export const AVATAR_SKIN_COLORS = [
  { id: '#FFE5CC', label: '白皙' },
  { id: '#F7C9A2', label: '自然暖膚' },
  { id: '#E0A370', label: '陽光小麥' },
  { id: '#A86B43', label: '深棕古銅' },
  { id: '#6B4226', label: '巧克力膚' },
  { id: '#C5CDD6', label: '機甲銀' },
  { id: '#7DFF57', label: '史萊姆綠' },
  { id: '#252730', label: '暗影黑' },
  { id: '#F8FAFC', label: '幽靈白' },
  { id: '#FFD43B', label: '土豪金' },
];

export const AVATAR_HAIR_COLORS = [
  '#111111', '#1D5BFF', '#FF1E6E', '#FFE600', '#B8FF00',
  '#00D4FF', '#FF6B00', '#9B4DFF', '#FFFFFF', '#FF3B30',
];

export const AVATAR_HAT_COLORS = [
  '#FF1E6E', '#1D5BFF', '#FFE600', '#B8FF00', '#00D4FF',
  '#FF6B00', '#9B4DFF', '#111111', '#FFFFFF', '#E5C07B',
];

export const AVATAR_EYES = [
  { id: 'sharp', label: '熱血銳利' },
  { id: 'deadpan', label: '死魚厭世' },
  { id: 'star', label: '星星眼' },
  { id: 'cute', label: '大圓萌眼' },
  { id: 'cat', label: '貓眼細瞳' },
  { id: 'xx', label: 'X X 狂氣' },
  { id: 'spiral', label: '螺旋催眠' },
  { id: 'sunglasses', label: '反光墨鏡' },
  { id: 'visor', label: '賽博護目鏡' },
  { id: 'eyepatch', label: '獨眼眼罩' },
  { id: 'heroWhite', label: '全白無瞳' },
  { id: 'wink', label: '挑釁眨眼' },
];

export const AVATAR_MOUTHS = [
  { id: 'smirk', label: '自信歪嘴笑' },
  { id: 'fangGrin', label: '露尖牙大笑' },
  { id: 'cat', label: '貓咪嘴 :3' },
  { id: 'flat', label: '嚴肅一字' },
  { id: 'tongue', label: '吐舌嘲諷' },
  { id: 'bubblegum', label: '粉紅泡泡糖' },
  { id: 'grit', label: '咬牙切齒' },
  { id: 'toothpick', label: '叼牙籤' },
  { id: 'zipper', label: '拉鍊封嘴' },
  { id: 'mask', label: '半臉口罩' },
];

export const AVATAR_FEATURES = [
  { id: 'none', label: '無' },
  { id: 'bandaid', label: '鼻樑 OK 繃' },
  { id: 'scar', label: '跨眼刀疤' },
  { id: 'blush', label: '斜線腮紅' },
  { id: 'freckles', label: '雀斑' },
  { id: 'stripes', label: '彩繪條紋' },
  { id: 'vein', label: '額頭青筋' },
  { id: 'circuit', label: '賽博電路' },
];

export const AVATAR_HAIRS = [
  { id: 'spiky', label: '刺蝟爆炸頭' },
  { id: 'saiyan', label: '衝天賽亞刺' },
  { id: 'emoBang', label: '遮單眼瀏海' },
  { id: 'twintails', label: '雙馬尾' },
  { id: 'wolfcut', label: '街頭狼尾' },
  { id: 'dreads', label: '髒辮' },
  { id: 'bun', label: '雷鬼丸子頭' },
  { id: 'pompadour', label: '飛機頭' },
  { id: 'mohawk', label: '龐克莫霍克' },
  { id: 'middlePart', label: '滑板中分' },
  { id: 'bob', label: '蘑菇波波頭' },
  { id: 'afro', label: '自然捲蓬蓬' },
  { id: 'slickback', label: '油頭大背頭' },
  { id: 'bald', label: '反光大光頭' },
];

export const AVATAR_HATS = [
  { id: 'none', label: '無' },
  { id: 'headphones', label: '電競耳機' },
  { id: 'capBack', label: '反戴棒球帽' },
  { id: 'beanie', label: '街頭毛帽' },
  { id: 'goggles', label: '額頭護目鏡' },
  { id: 'horns', label: '惡魔雙角' },
  { id: 'halo', label: '天使光環' },
  { id: 'catEars', label: '貓耳髮箍' },
  { id: 'crown', label: '王者皇冠' },
  { id: 'headband', label: '忍者護額' },
  { id: 'paperbag', label: '套頭紙袋' },
  { id: 'sprout', label: '發芽小草' },
];

export const AVATAR_THEMES = [
  { id: 'cyber', label: '賽博青桃', hairColor: '#00D4FF', hairTipColor: '#FF1E6E', skinColor: '#FFE5CC', hatColor: '#FF1E6E' },
  { id: 'street', label: '街頭黃黑', hairColor: '#111111', hairTipColor: '#FFE600', skinColor: '#F7C9A2', hatColor: '#FFE600' },
  { id: 'classic', label: '經典紅白', hairColor: '#FF3B30', hairTipColor: '#FFFFFF', skinColor: '#FFE5CC', hatColor: '#1D5BFF' },
  { id: 'venom', label: '毒液黑綠', hairColor: '#111111', hairTipColor: '#B8FF00', skinColor: '#252730', hatColor: '#B8FF00' },
  { id: 'royal', label: '皇家金紫', hairColor: '#9B4DFF', hairTipColor: '#FFE600', skinColor: '#FFD43B', hatColor: '#FFE600' },
  { id: 'manga', label: '漫畫黑白', hairColor: '#111111', hairTipColor: '#FFFFFF', skinColor: '#F8FAFC', hatColor: '#111111' },
];

export const DEFAULT_AVATAR = {
  face: 'round',
  skinColor: '#FFE5CC',
  hair: 'spiky',
  hairColor: '#1D5BFF',
  hairTipColor: '#00D4FF',
  eyes: 'sharp',
  mouth: 'smirk',
  feature: 'bandaid',
  hat: 'headphones',
  hatColor: '#FF1E6E',
};

const VALID_FACES = new Set(AVATAR_FACE_SHAPES.map((x) => x.id));
const VALID_EYES = new Set(AVATAR_EYES.map((x) => x.id));
const VALID_MOUTHS = new Set(AVATAR_MOUTHS.map((x) => x.id));
const VALID_FEATURES = new Set(AVATAR_FEATURES.map((x) => x.id));
const VALID_HAIRS = new Set(AVATAR_HAIRS.map((x) => x.id));
const VALID_HATS = new Set(AVATAR_HATS.map((x) => x.id));

function isHex(c) {
  return typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
}

export function sanitizeAvatar(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    face: VALID_FACES.has(src.face) ? src.face : DEFAULT_AVATAR.face,
    skinColor: isHex(src.skinColor) ? src.skinColor : DEFAULT_AVATAR.skinColor,
    hair: VALID_HAIRS.has(src.hair) ? src.hair : DEFAULT_AVATAR.hair,
    hairColor: isHex(src.hairColor) ? src.hairColor : DEFAULT_AVATAR.hairColor,
    hairTipColor: isHex(src.hairTipColor) ? src.hairTipColor : DEFAULT_AVATAR.hairTipColor,
    eyes: VALID_EYES.has(src.eyes) ? src.eyes : DEFAULT_AVATAR.eyes,
    mouth: VALID_MOUTHS.has(src.mouth) ? src.mouth : DEFAULT_AVATAR.mouth,
    feature: VALID_FEATURES.has(src.feature) ? src.feature : DEFAULT_AVATAR.feature,
    hat: VALID_HATS.has(src.hat) ? src.hat : DEFAULT_AVATAR.hat,
    hatColor: isHex(src.hatColor) ? src.hatColor : DEFAULT_AVATAR.hatColor,
  };
}

export function loadPlayerAvatar() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_AVATAR);
    if (!raw) return { ...DEFAULT_AVATAR };
    return sanitizeAvatar(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_AVATAR };
  }
}

export function savePlayerAvatar(avatar) {
  const clean = sanitizeAvatar(avatar);
  try {
    localStorage.setItem(STORAGE_KEY_AVATAR, JSON.stringify(clean));
  } catch {}
  return clean;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateRandomAvatar() {
  const useTheme = Math.random() < 0.65;
  const theme = pick(AVATAR_THEMES);
  return sanitizeAvatar({
    face: pick(AVATAR_FACE_SHAPES).id,
    skinColor: useTheme ? theme.skinColor : pick(AVATAR_SKIN_COLORS).id,
    hair: pick(AVATAR_HAIRS).id,
    hairColor: useTheme ? theme.hairColor : pick(AVATAR_HAIR_COLORS),
    hairTipColor: useTheme ? theme.hairTipColor : pick(AVATAR_HAIR_COLORS),
    eyes: pick(AVATAR_EYES).id,
    mouth: pick(AVATAR_MOUTHS).id,
    feature: Math.random() < 0.35 ? 'none' : pick(AVATAR_FEATURES).id,
    hat: Math.random() < 0.2 ? 'none' : pick(AVATAR_HATS).id,
    hatColor: useTheme ? theme.hatColor : pick(AVATAR_HAT_COLORS),
  });
}

// ===== 7-LAYER COMIC VECTOR DRAWING ENGINE (BASE HEAD RADIUS R = 30) =====

function drawHairBack(ctx, cfg, outline) {
  const { hair, hairColor, hairTipColor } = cfg;
  if (hair === 'bald') return;
  ctx.save();
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';

  if (hair === 'twintails') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 24, -14);
      ctx.quadraticCurveTo(side * 46, -4, side * 42, 24);
      ctx.quadraticCurveTo(side * 30, 20, side * 24, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tip highlight
      ctx.fillStyle = hairTipColor;
      ctx.beginPath();
      ctx.arc(side * 38, 17, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hairColor;
    }
  } else if (hair === 'wolfcut') {
    ctx.beginPath();
    ctx.moveTo(-30, -8);
    ctx.lineTo(-37, 22);
    ctx.lineTo(-22, 18);
    ctx.lineTo(-26, 30);
    ctx.lineTo(0, 24);
    ctx.lineTo(26, 30);
    ctx.lineTo(22, 18);
    ctx.lineTo(37, 22);
    ctx.lineTo(30, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hair === 'dreads') {
    for (let i = -3; i <= 3; i++) {
      const x = i * 10;
      ctx.fillStyle = Math.abs(i) === 3 ? hairTipColor : hairColor;
      ctx.beginPath();
      ctx.roundRect(x - 4.5, -14, 9, 42, 4);
      ctx.fill();
      ctx.stroke();
    }
  } else if (hair === 'bob') {
    ctx.beginPath();
    ctx.arc(0, -2, 34, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(33, 22);
    ctx.quadraticCurveTo(0, 28, -33, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hair === 'afro') {
    const bumps = [
      [-26, -18, 16], [26, -18, 16], [-32, 0, 14], [32, 0, 14],
      [-14, -30, 17], [14, -30, 17], [0, -34, 18],
    ];
    ctx.beginPath();
    for (const [bx, by, br] of bumps) {
      ctx.moveTo(bx + br, by);
      ctx.arc(bx, by, br, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
  } else if (hair === 'bun') {
    ctx.beginPath();
    ctx.arc(0, -36, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hairTipColor;
    ctx.fillRect(-10, -27, 20, 5);
    ctx.strokeRect(-10, -27, 20, 5);
  } else if (hair === 'spiky' || hair === 'saiyan') {
    const hScale = hair === 'saiyan' ? 1.3 : 1.05;
    ctx.beginPath();
    ctx.moveTo(-30, 4);
    ctx.lineTo(-38, -8);
    ctx.lineTo(-27, -14);
    ctx.lineTo(-34 * hScale, -28 * hScale);
    ctx.lineTo(-14, -26);
    ctx.lineTo(0, -44 * hScale);
    ctx.lineTo(14, -26);
    ctx.lineTo(34 * hScale, -28 * hScale);
    ctx.lineTo(27, -14);
    ctx.lineTo(38, -8);
    ctx.lineTo(30, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Subtle dark back volume for other styles
    ctx.beginPath();
    ctx.arc(0, -4, 31, Math.PI, Math.PI * 2);
    ctx.lineTo(31, 8);
    ctx.lineTo(-31, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawFaceBase(ctx, cfg, outline, flash) {
  const { face, skinColor } = cfg;
  const fill = flash > 0 ? '#FFFFFF' : skinColor;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';

  // Ears for pointed/cat-ear silhouette
  if (face === 'pointed') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 22, -16);
      ctx.lineTo(side * 36, -32);
      ctx.lineTo(side * 28, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Side comic ears
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * 29, 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Head shape
  ctx.beginPath();
  if (face === 'square') {
    ctx.roundRect(-28, -28, 56, 56, [18, 18, 12, 12]);
  } else if (face === 'pointed') {
    ctx.moveTo(0, -29);
    ctx.bezierCurveTo(28, -29, 30, -4, 24, 15);
    ctx.quadraticCurveTo(12, 29, 0, 30);
    ctx.quadraticCurveTo(-12, 29, -24, 15);
    ctx.bezierCurveTo(-30, -4, -28, -29, 0, -29);
    ctx.closePath();
  } else {
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Cel-shaded bottom-right shadow crescent
  if (!flash) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(17, 17, 17, 0.12)';
    ctx.beginPath();
    ctx.arc(8, 10, 29, 0, Math.PI * 2);
    ctx.fill();
    // Crisp top-left white specular pill
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-12, -14, 7, 3.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Re-stroke head crisp border
    ctx.stroke();
  }
  ctx.restore();
}

function drawEyes(ctx, cfg, expression, outline) {
  const style = cfg.eyes;
  ctx.save();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const lx = -10.5;
  const rx = 11.5;
  const ey = -2;

  // Dynamic expression override: HIT (> <)
  if (expression === 'hit') {
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(lx - 5, ey - 5); ctx.lineTo(lx + 4, ey); ctx.lineTo(lx - 5, ey + 5);
    ctx.moveTo(rx + 5, ey - 5); ctx.lineTo(rx - 4, ey); ctx.lineTo(rx + 5, ey + 5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Dynamic expression override: VICTORY (cool glint eyes unless sunglasses/visor)
  if (expression === 'victory' && style !== 'sunglasses' && style !== 'visor') {
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(lx, ey + 2, 6, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, ey + 2, 6, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (style === 'sunglasses') {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(-24, ey - 7, 22, 14, 3);
    ctx.roundRect(2, ey - 7, 23, 14, 3);
    ctx.fill();
    ctx.fillRect(-3, ey - 4, 6, 3.5);
    // Crisp white diagonal anime lens glare
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-19, ey + 3); ctx.lineTo(-10, ey - 4);
    ctx.moveTo(8, ey + 3); ctx.lineTo(17, ey - 4);
    ctx.stroke();
  } else if (style === 'visor') {
    ctx.fillStyle = '#00D4FF';
    ctx.beginPath();
    ctx.roundRect(-24, ey - 6.5, 49, 13, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-16, ey - 1); ctx.lineTo(14, ey - 1);
    ctx.stroke();
  } else if (style === 'xx') {
    ctx.lineWidth = 3.2;
    for (const cx of [lx, rx]) {
      ctx.beginPath();
      ctx.moveTo(cx - 5, ey - 5); ctx.lineTo(cx + 5, ey + 5);
      ctx.moveTo(cx + 5, ey - 5); ctx.lineTo(cx - 5, ey + 5);
      ctx.stroke();
    }
  } else if (style === 'spiral') {
    for (const cx of [lx, rx]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, ey, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      for (let t = 0; t < 16; t++) {
        const a = t * 0.72;
        const rad = t * 0.36;
        const px = cx + Math.cos(a) * rad;
        const py = ey + Math.sin(a) * rad;
        if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.lineWidth = 2.8;
    }
  } else if (style === 'star') {
    for (const cx of [lx, rx]) {
      ctx.fillStyle = '#FFE600';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 8 : 3.5;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = cx + Math.cos(a) * rad;
        const py = ey + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (style === 'heroWhite') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(lx - 7, ey - 3); ctx.lineTo(lx + 6, ey); ctx.lineTo(lx - 5, ey + 4); ctx.closePath();
    ctx.moveTo(rx + 7, ey - 3); ctx.lineTo(rx - 6, ey); ctx.lineTo(rx + 5, ey + 4); ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Draw left and right eyes
    const drawSingleEye = (cx, isRight) => {
      if (style === 'eyepatch' && !isRight) {
        // Eyepatch strap + black patch
        ctx.strokeStyle = outline;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-27, -14); ctx.lineTo(14, -26);
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.roundRect(cx - 8, ey - 7, 16, 14, 5);
        ctx.fill();
        return;
      }
      if (style === 'wink' && isRight) {
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - 5, ey - 2); ctx.lineTo(cx + 5, ey); ctx.lineTo(cx - 5, ey + 3);
        ctx.stroke();
        return;
      }
      // Sclera
      ctx.fillStyle = '#FFFFFF';
      const r = style === 'cute' ? 7.4 : 6.2;
      ctx.beginPath();
      ctx.arc(cx, ey, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pupil
      ctx.fillStyle = INK;
      if (style === 'cat') {
        ctx.beginPath();
        ctx.ellipse(cx + 1, ey, 2.2, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(cx + 1.5, ey, style === 'cute' ? 4.4 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // White specular dot
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx - 0.5, ey - 2, style === 'cute' ? 2.1 : 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Half-lidded deadpan top cover
      if (style === 'deadpan') {
        ctx.fillStyle = cfg.skinColor;
        ctx.fillRect(cx - 8, ey - 8, 16, 7.5);
        ctx.beginPath();
        ctx.moveTo(cx - 7.5, ey - 0.5); ctx.lineTo(cx + 7.5, ey - 0.5);
        ctx.stroke();
      }
    };

    drawSingleEye(lx, false);
    drawSingleEye(rx, true);

    // Expressive eyebrows (supports 'serious' ultra-bold Saitama manga brows!)
    const isSerious = expression === 'serious';
    ctx.lineWidth = isSerious ? 4.8 : 3.2;
    const angry = isSerious || expression === 'attack' || style === 'sharp';
    ctx.beginPath();
    if (isSerious) {
      ctx.moveTo(lx - 8, ey - 10); ctx.lineTo(lx + 7, ey - 4.5);
      ctx.moveTo(rx + 8, ey - 10); ctx.lineTo(rx - 7, ey - 4.5);
    } else if (angry) {
      ctx.moveTo(lx - 7, ey - 10); ctx.lineTo(lx + 6, ey - 6);
      ctx.moveTo(rx + 7, ey - 10); ctx.lineTo(rx - 6, ey - 6);
    } else if (style === 'deadpan') {
      ctx.moveTo(lx - 6, ey - 8); ctx.lineTo(lx + 6, ey - 8);
      ctx.moveTo(rx - 6, ey - 8); ctx.lineTo(rx + 6, ey - 8);
    } else {
      ctx.moveTo(lx - 6, ey - 10); ctx.quadraticCurveTo(lx, ey - 13, lx + 6, ey - 10);
      ctx.moveTo(rx - 6, ey - 10); ctx.quadraticCurveTo(rx, ey - 13, rx + 6, ey - 10);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawMouth(ctx, cfg, expression, outline) {
  const style = cfg.mouth;
  const my = 13.5;
  ctx.save();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Street mask stays on even during expressions!
  if (style === 'mask') {
    ctx.fillStyle = '#1E212B';
    ctx.beginPath();
    ctx.moveTo(-25, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(25, 6);
    ctx.quadraticCurveTo(22, 26, 0, 29);
    ctx.quadraticCurveTo(-22, 26, -25, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = cfg.hatColor || '#00D4FF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-11, 14); ctx.lineTo(0, 19); ctx.lineTo(11, 14);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Expression overrides for mouth
  if (expression === 'hit') {
    ctx.fillStyle = '#FF1E6E';
    ctx.beginPath();
    ctx.ellipse(0, my, 5.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (expression === 'attack') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-10, my - 5, 20, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, my); ctx.lineTo(10, my);
    ctx.moveTo(-3, my - 5); ctx.lineTo(-3, my + 5);
    ctx.moveTo(4, my - 5); ctx.lineTo(4, my + 5);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (expression === 'victory') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-11, my - 3);
    ctx.quadraticCurveTo(0, my - 1, 12, my - 5);
    ctx.quadraticCurveTo(6, my + 8, -11, my - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (style === 'smirk') {
    ctx.beginPath();
    ctx.moveTo(-7, my + 1);
    ctx.quadraticCurveTo(3, my + 3, 11, my - 4);
    ctx.stroke();
  } else if (style === 'fangGrin') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-12, my - 3);
    ctx.lineTo(12, my - 3);
    ctx.quadraticCurveTo(8, my + 9, 0, my + 9);
    ctx.quadraticCurveTo(-8, my + 9, -12, my - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Sharp fang notch
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(4, my - 3); ctx.lineTo(7, my + 3); ctx.lineTo(10, my - 3);
    ctx.stroke();
  } else if (style === 'cat') {
    ctx.beginPath();
    ctx.arc(-4.5, my - 1, 4.5, 0.15, Math.PI - 0.1);
    ctx.arc(4.5, my - 1, 4.5, 0.1, Math.PI - 0.15);
    ctx.stroke();
  } else if (style === 'flat') {
    ctx.beginPath();
    ctx.moveTo(-9, my); ctx.lineTo(9, my);
    ctx.stroke();
  } else if (style === 'tongue') {
    ctx.beginPath();
    ctx.moveTo(-9, my - 2); ctx.lineTo(9, my - 2);
    ctx.stroke();
    ctx.fillStyle = '#FF5C8D';
    ctx.beginPath();
    ctx.arc(2, my + 2, 5.5, 0, Math.PI);
    ctx.lineTo(-3.5, my - 2);
    ctx.lineTo(7.5, my - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'bubblegum') {
    ctx.beginPath();
    ctx.moveTo(-7, my); ctx.lineTo(5, my);
    ctx.stroke();
    ctx.fillStyle = '#FF69B4';
    ctx.beginPath();
    ctx.arc(10, my + 1, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(7, my - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'grit') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-10, my - 4.5, 20, 9, 3);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, my); ctx.lineTo(10, my);
    ctx.moveTo(-3, my - 4.5); ctx.lineTo(-3, my + 4.5);
    ctx.moveTo(4, my - 4.5); ctx.lineTo(4, my + 4.5);
    ctx.stroke();
  } else if (style === 'toothpick') {
    ctx.beginPath();
    ctx.moveTo(-8, my); ctx.quadraticCurveTo(0, my + 2, 8, my - 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFE600';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(6, my - 1); ctx.lineTo(22, my + 6);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (style === 'zipper') {
    ctx.beginPath();
    ctx.moveTo(-12, my); ctx.lineTo(12, my);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    for (let x = -9; x <= 9; x += 4.5) {
      ctx.beginPath();
      ctx.moveTo(x, my - 3.5); ctx.lineTo(x, my + 3.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFeature(ctx, cfg, outline) {
  const f = cfg.feature;
  if (!f || f === 'none') return;
  ctx.save();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;

  if (f === 'bandaid') {
    ctx.fillStyle = '#FFD1A9';
    ctx.beginPath();
    ctx.roundRect(-9, 3, 18, 6.5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E09F72';
    ctx.fillRect(-3.5, 4.2, 7, 4);
  } else if (f === 'scar') {
    ctx.strokeStyle = '#FF1E6E';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(15, -15); ctx.lineTo(7, 10);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(9, -6); ctx.lineTo(15, -4);
    ctx.moveTo(7, 2); ctx.lineTo(13, 4);
    ctx.stroke();
  } else if (f === 'blush') {
    ctx.strokeStyle = '#FF5C8D';
    ctx.lineWidth = 2.3;
    for (const cx of [-16, 17]) {
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 3.5 - 1.5, 9);
        ctx.lineTo(cx + i * 3.5 + 1.5, 4.5);
        ctx.stroke();
      }
    }
  } else if (f === 'freckles') {
    ctx.fillStyle = '#9C5A3C';
    for (const [fx, fy] of [[-16, 6], [-12, 8], [-18, 9], [14, 6], [18, 8], [16, 10]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f === 'stripes') {
    ctx.fillStyle = cfg.hatColor || '#FF1E6E';
    ctx.fillRect(-23, 5, 10, 4);
    ctx.strokeRect(-23, 5, 10, 4);
    ctx.fillRect(14, 5, 10, 4);
    ctx.strokeRect(14, 5, 10, 4);
  } else if (f === 'vein') {
    ctx.strokeStyle = '#FF1E6E';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(11, -18); ctx.lineTo(14, -14); ctx.lineTo(11, -10);
    ctx.moveTo(19, -18); ctx.lineTo(16, -14); ctx.lineTo(19, -10);
    ctx.stroke();
  } else if (f === 'circuit') {
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-24, 6); ctx.lineTo(-15, 6); ctx.lineTo(-11, 11);
    ctx.moveTo(24, 6); ctx.lineTo(16, 6); ctx.lineTo(12, 11);
    ctx.stroke();
    ctx.fillStyle = '#00D4FF';
    ctx.beginPath();
    ctx.arc(-11, 11, 2.2, 0, Math.PI * 2);
    ctx.arc(12, 11, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHairFront(ctx, cfg, outline) {
  const { hair, hairColor, hairTipColor } = cfg;
  ctx.save();
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (hair === 'bald') {
    // Crisp shiny comic bald cross-glint!
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-10, -18, 7, 3.5, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-16, -24); ctx.lineTo(-16, -14);
    ctx.moveTo(-21, -19); ctx.lineTo(-11, -19);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (hair === 'spiky' || hair === 'saiyan') {
    ctx.beginPath();
    ctx.moveTo(-28, -8);
    ctx.quadraticCurveTo(-22, -32, 0, -33);
    ctx.quadraticCurveTo(22, -32, 28, -8);
    ctx.lineTo(18, -16);
    ctx.lineTo(11, -7);
    ctx.lineTo(2, -19);
    ctx.lineTo(-7, -6);
    ctx.lineTo(-16, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Accent tip streak
    ctx.fillStyle = hairTipColor;
    ctx.beginPath();
    ctx.moveTo(-3, -32); ctx.lineTo(5, -42); ctx.lineTo(10, -28); ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hair === 'emoBang') {
    ctx.beginPath();
    ctx.moveTo(-29, -4);
    ctx.quadraticCurveTo(-24, -34, 4, -33);
    ctx.quadraticCurveTo(28, -32, 29, -8);
    ctx.lineTo(18, -15);
    ctx.lineTo(4, -8);
    ctx.lineTo(-16, 10);
    ctx.lineTo(-24, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hairTipColor;
    ctx.beginPath();
    ctx.moveTo(-2, -16); ctx.lineTo(-16, 8); ctx.lineTo(-8, -4); ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hair === 'twintails' || hair === 'bob' || hair === 'bun') {
    ctx.beginPath();
    ctx.moveTo(-29, -6);
    ctx.quadraticCurveTo(-24, -34, 0, -33);
    ctx.quadraticCurveTo(24, -34, 29, -6);
    ctx.lineTo(18, -12);
    ctx.lineTo(6, -10);
    ctx.lineTo(0, -15);
    ctx.lineTo(-8, -10);
    ctx.lineTo(-19, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hair === 'wolfcut') {
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(-26, -34, 0, -34);
    ctx.quadraticCurveTo(26, -34, 30, 0);
    ctx.lineTo(22, -10);
    ctx.lineTo(14, -4);
    ctx.lineTo(5, -14);
    ctx.lineTo(-4, -3);
    ctx.lineTo(-14, -14);
    ctx.lineTo(-22, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hair === 'dreads') {
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i === 1 ? hairTipColor : hairColor;
      ctx.beginPath();
      ctx.roundRect(i * 11 - 4.5, -32, 9, 22, 4);
      ctx.fill();
      ctx.stroke();
    }
  } else if (hair === 'pompadour') {
    ctx.beginPath();
    ctx.moveTo(-26, -10);
    ctx.quadraticCurveTo(-24, -44, 16, -42);
    ctx.quadraticCurveTo(38, -38, 30, -14);
    ctx.quadraticCurveTo(10, -16, -26, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hairTipColor;
    ctx.beginPath();
    ctx.ellipse(8, -32, 10, 4, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (hair === 'mohawk') {
    ctx.fillStyle = hairTipColor;
    ctx.beginPath();
    ctx.moveTo(-9, -18);
    ctx.lineTo(-12, -46);
    ctx.lineTo(0, -39);
    ctx.lineTo(12, -46);
    ctx.lineTo(9, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hairColor;
    ctx.fillRect(-8, -28, 16, 11);
    ctx.strokeRect(-8, -28, 16, 11);
  } else if (hair === 'middlePart') {
    ctx.beginPath();
    ctx.moveTo(-29, 0);
    ctx.quadraticCurveTo(-26, -34, 0, -33);
    ctx.quadraticCurveTo(0, -12, -16, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(29, 0);
    ctx.quadraticCurveTo(26, -34, 0, -33);
    ctx.quadraticCurveTo(0, -12, 16, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hair === 'afro') {
    ctx.beginPath();
    ctx.arc(-14, -22, 11, 0, Math.PI * 2);
    ctx.arc(0, -25, 12, 0, Math.PI * 2);
    ctx.arc(14, -22, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hair === 'slickback') {
    ctx.beginPath();
    ctx.moveTo(-28, -10);
    ctx.quadraticCurveTo(-22, -35, 2, -35);
    ctx.quadraticCurveTo(26, -35, 28, -10);
    ctx.quadraticCurveTo(0, -20, -28, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = hairTipColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-14, -24); ctx.quadraticCurveTo(0, -30, 14, -24);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHat(ctx, cfg, outline) {
  const { hat, hatColor } = cfg;
  if (!hat || hat === 'none') return;
  ctx.save();
  ctx.fillStyle = hatColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (hat === 'headphones') {
    ctx.beginPath();
    ctx.arc(0, -4, 34, Math.PI * 1.06, Math.PI * 1.94);
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = hatColor;
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.fillStyle = hatColor;
      ctx.beginPath();
      ctx.roundRect(side === -1 ? -37 : 27, -11, 10, 22, 5);
      ctx.fill();
      ctx.stroke();
    }
  } else if (hat === 'capBack') {
    ctx.beginPath();
    ctx.arc(0, -14, 29, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Backward brim sticking out to the left
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.roundRect(-42, -19, 22, 7.5, 3);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'beanie') {
    ctx.beginPath();
    ctx.arc(0, -16, 28, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-30, -21, 60, 9, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.arc(0, -45, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'goggles') {
    ctx.fillStyle = '#111111';
    ctx.fillRect(-29, -25, 58, 7);
    for (const cx of [-11, 11]) {
      ctx.fillStyle = hatColor;
      ctx.beginPath();
      ctx.arc(cx, -21, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#00D4FF';
      ctx.beginPath();
      ctx.arc(cx, -21, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hat === 'horns') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 12, -26);
      ctx.quadraticCurveTo(side * 26, -34, side * 24, -48);
      ctx.quadraticCurveTo(side * 12, -40, side * 6, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (hat === 'halo') {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, -44, 19, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFE600';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  } else if (hat === 'catEars') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 8, -28);
      ctx.lineTo(side * 22, -47);
      ctx.lineTo(side * 26, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF85B3';
      ctx.beginPath();
      ctx.moveTo(side * 13, -28);
      ctx.lineTo(side * 20, -40);
      ctx.lineTo(side * 22, -25);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hatColor;
    }
  } else if (hat === 'crown') {
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.moveTo(-18, -26);
    ctx.lineTo(-21, -46);
    ctx.lineTo(-8, -36);
    ctx.lineTo(0, -50);
    ctx.lineTo(8, -36);
    ctx.lineTo(21, -46);
    ctx.lineTo(18, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.arc(0, -33, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'headband') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.roundRect(-30, -24, 60, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D1D5DB';
    ctx.fillRect(-13, -23, 26, 8);
    ctx.strokeRect(-13, -23, 26, 8);
    // Flowing knot tails on left
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.moveTo(-29, -20); ctx.lineTo(-42, -13); ctx.lineTo(-37, -7); ctx.lineTo(-28, -16); ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'paperbag') {
    ctx.fillStyle = '#D9B382';
    ctx.beginPath();
    ctx.roundRect(-30, -34, 60, 64, 5);
    ctx.fill();
    ctx.stroke();
    // Cutout eyeholes
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-10.5, -2, 6, 0, Math.PI * 2);
    ctx.arc(11.5, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-9.5, -3, 2.2, 0, Math.PI * 2);
    ctx.arc(12.5, -3, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Sharpie grin drawn on bag
    ctx.beginPath();
    ctx.moveTo(-10, 14); ctx.quadraticCurveTo(0, 20, 10, 13);
    ctx.stroke();
  } else if (hat === 'sprout') {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -29); ctx.quadraticCurveTo(2, -40, 0, -45);
    ctx.stroke();
    ctx.fillStyle = '#B8FF00';
    ctx.beginPath();
    ctx.ellipse(-9, -45, 9, 4.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(9, -45, 9, 4.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawSweatDrop(ctx, time = 0) {
  const bob = Math.sin(time * 9) * 2.5;
  ctx.save();
  ctx.translate(23, -12 + bob);
  ctx.fillStyle = '#00D4FF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.quadraticCurveTo(6, 1, 0, 7);
  ctx.quadraticCurveTo(-6, 1, 0, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-1.5, 1, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Shared 7-Layer Comic Avatar Renderer (works at ANY size: HUD portraits, Studio thumbnails, Result VS, Arena)
 */
export function drawAvatar(ctx, rawConfig, options = {}) {
  const cfg = sanitizeAvatar(rawConfig);
  const x = options.x || 0;
  const y = options.y || 0;
  const scale = options.scale ?? 1;
  const flipX = Boolean(options.flipX);
  const expression = options.expression || 'idle';
  const outline = options.outlineColor || INK;
  const flash = options.flash || 0;
  const lowHp = Boolean(options.lowHp);
  const time = options.time || 0;
  // Convert world-space dashDrag (4-6px) into avatar local space (accounting for flipX & scale)
  const rawDragX = options.dashDragX || 0;
  const rawDragY = options.dashDragY || 0;
  const dragScale = scale > 0.05 ? 1 / scale : 1;
  const localDragX = (flipX ? -rawDragX : rawDragX) * dragScale;
  const localDragY = rawDragY * dragScale;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX ? -scale : scale, scale);

  // Layer 1: Back Hair (lags behind slightly during high-speed dash/zip!)
  ctx.save();
  ctx.translate(localDragX * 0.95, localDragY * 0.95);
  drawHairBack(ctx, cfg, outline);
  ctx.restore();
  // Layer 2: Face Base + Skin
  drawFaceBase(ctx, cfg, outline, flash);
  // Layer 3: Eyes & Brows
  drawEyes(ctx, cfg, expression, outline);
  // Layer 4: Mouth
  drawMouth(ctx, cfg, expression, outline);
  // Layer 5: Face Feature
  drawFeature(ctx, cfg, outline);
  // Layer 6 & 7: Front Hair & Headgear (inertia drag & elastic spring-back!)
  ctx.save();
  ctx.translate(localDragX * 0.72, localDragY * 0.72);
  drawHairFront(ctx, cfg, outline);
  drawHat(ctx, cfg, outline);
  ctx.restore();

  // Low HP (<25%) animated comic sweat drop!
  if (lowHp) drawSweatDrop(ctx, time);

  ctx.restore();
}

/**
 * Upright Horizontal-Flip Arena Fighter using the 7-Layer Avatar + 360° Orbiting Aim Reticle/Muzzle
 * Supports dynamic forward lean (±18°), brake tilt (∓8°), whirlwind spin, hair drag, recoil & shield pop/block flash!
 */
export function drawAvatarFighter(ctx, x, y, aimAngle, avatarConfig, options = {}) {
  const r = options.radius || 22;
  const flash = options.flash || 0;
  const shieldHp = options.shieldHp || 0;
  const alpha = options.alpha ?? 1;
  const isEnemy = Boolean(options.isEnemy);
  const sx = options.squashX || 1;
  const sy = options.squashY || 1;
  const dashCharges = options.dashCharges || 0;
  const dashMaxCharges = options.dashMaxCharges || 0;
  const shieldPattern = options.shieldPattern || null;
  const outlineCol = options.outlineColor || INK;
  const accent = options.accent || (isEnemy ? '#FF1E6E' : '#1D5BFF');
  const walkPhase = options.walkPhase || 0;
  const moving = Boolean(options.moving);
  const expression = options.expression || 'idle';
  const lowHp = Boolean(options.lowHp);
  const time = options.time || 0;
  const leanAngle = options.leanAngle || 0;
  const spinAngle = options.spinAngle || 0;
  const dashDragX = options.dashDragX || 0;
  const dashDragY = options.dashDragY || 0;
  const recoilX = options.recoilX || 0;
  const recoilY = options.recoilY || 0;
  const chargeVibe = options.chargeVibe || 0;
  const shieldPopScale = options.shieldPopScale || 1;
  const shieldHitTimer = options.shieldHitTimer || 0;
  const shieldHitAngle = options.shieldHitAngle || 0;

  const facingLeft = Math.cos(aimAngle) < 0;
  const wobble = moving ? Math.sin(walkPhase * 12) * 0.08 : 0;
  const bobY = moving ? Math.abs(Math.sin(walkPhase * 12)) * -3.2 : 0;
  const vibeX = chargeVibe > 0.02 ? Math.sin(time * 95) * 2.4 * chargeVibe : 0;
  const vibeY = chargeVibe > 0.02 ? Math.cos(time * 82) * 1.8 * chargeVibe : 0;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  // Foot-level multi-segment dash charge arcs (slim comic blocks under feet!)
  if (dashMaxCharges > 1) {
    const arcR = r + 12;
    const span = (Math.PI * 0.92) / dashMaxCharges;
    const startBase = Math.PI * 0.5 - (span * dashMaxCharges) / 2;
    for (let i = 0; i < dashMaxCharges; i++) {
      const a0 = startBase + i * span + 0.07;
      const a1 = startBase + (i + 1) * span - 0.07;
      ctx.beginPath();
      ctx.arc(0, 0, arcR, a0, a1);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'butt';
      ctx.stroke();
      ctx.strokeStyle = i < dashCharges ? '#FFE600' : '#9E9990';
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }
  }

  // Hard unfeathered offset ground shadow (bottom-right)
  ctx.fillStyle = 'rgba(17, 17, 17, 0.30)';
  ctx.beginPath();
  ctx.ellipse(4, r * 0.88, r * 0.92, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Team ring around hitbox edge for instant friend/foe readability
  ctx.beginPath();
  ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
  ctx.strokeStyle = isEnemy ? 'rgba(255, 30, 110, 0.72)' : 'rgba(29, 91, 255, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Active Cel-Shaded Halftone Energy Shield Dome (with overshoot pop + directional block flash!)
  if (shieldHp > 0) {
    ctx.save();
    ctx.scale(shieldPopScale, shieldPopScale);
    ctx.beginPath();
    ctx.arc(0, 0, r + 11, 0, Math.PI * 2);
    ctx.fillStyle = shieldPattern || 'rgba(0, 212, 255, 0.24)';
    ctx.fill();
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Directional bright white rim flash when blocking an attack!
    if (shieldHitTimer > 0) {
      const hitA = Math.min(1, shieldHitTimer / 0.14);
      ctx.save();
      ctx.globalAlpha = hitA;
      ctx.beginPath();
      ctx.arc(0, 0, r + 11, shieldHitAngle - 0.75, shieldHitAngle + 0.75);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // Upright Chibi Body Collar + Head with Dynamic Lean, Spin, Recoil & Hair Drag!
  ctx.save();
  ctx.translate(recoilX + vibeX, bobY + recoilY + vibeY);
  ctx.rotate(wobble + leanAngle + spinAngle);
  ctx.scale(sx, sy);

  ctx.fillStyle = flash > 0 ? '#FFFFFF' : accent;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-13, 10, 26, 12, [4, 4, 9, 9]);
  ctx.fill();
  ctx.stroke();

  // Upright 7-Layer Vector Comic Avatar Head (horizontally flipped by aim direction + hair drag!)
  drawAvatar(ctx, avatarConfig, {
    x: 0,
    y: -3,
    scale: (r * 0.72) / 30,
    flipX: facingLeft,
    expression,
    outlineColor: outlineCol,
    flash,
    lowHp,
    time,
    dashDragX,
    dashDragY,
  });
  ctx.restore();

  // 360° Orbiting Tactical Aim Arrow / Mini Floating Muzzle (full precision!)
  ctx.save();
  ctx.rotate(aimAngle);
  const orbitR = r + 10;
  // Floating tactical muzzle chevron
  ctx.beginPath();
  ctx.moveTo(orbitR + 13, 0);
  ctx.lineTo(orbitR - 1, -7);
  ctx.lineTo(orbitR + 2.5, 0);
  ctx.lineTo(orbitR - 1, 7);
  ctx.closePath();
  ctx.fillStyle = isEnemy ? '#FF1E6E' : '#FFE600';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}
