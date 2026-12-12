import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createTurfTexture(anisotropy: number): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const g = cv.getContext('2d')!;

  // Mowed grass stripes
  const stripes = 8;
  const sh = cv.height / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 === 0 ? '#2f8c42' : '#389b4b';
    g.fillRect(0, i * sh, cv.width, sh + 1);
  }

  // Subtle turf grain
  for (let i = 0; i < 4500; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 23421.631) % 1;
    const rx = Math.abs(x) * cv.width;
    const ry = Math.abs(y) * cv.height;
    g.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
    g.fillRect(rx, ry, 2, 2);
  }

  // Pitch chalk lines
  g.strokeStyle = 'rgba(255,255,255,0.92)';
  g.lineWidth = 5;
  g.strokeRect(18, 18, cv.width - 36, cv.height - 36);
  g.beginPath();
  g.moveTo(18, cv.height / 2);
  g.lineTo(cv.width - 18, cv.height / 2);
  g.stroke();
  g.beginPath();
  g.arc(cv.width / 2, cv.height / 2, 54, 0, Math.PI * 2);
  g.stroke();
  // Penalty boxes
  g.strokeRect(cv.width / 2 - 96, 18, 192, 74);
  g.strokeRect(cv.width / 2 - 96, cv.height - 92, 192, 74);

  return finalizeColorTexture(cv, anisotropy);
}

export function createStreetPitchTexture(anisotropy: number): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const g = cv.getContext('2d')!;

  g.fillStyle = '#182438';
  g.fillRect(0, 0, 512, 512);

  // Subtle court grid
  g.fillStyle = '#1f2e47';
  g.fillRect(28, 28, 456, 456);

  // Electric blue perimeter & markings
  g.strokeStyle = '#3b9cff';
  g.lineWidth = 6;
  g.strokeRect(24, 24, 464, 464);

  g.strokeStyle = 'rgba(245,241,227,0.85)';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(24, 256);
  g.lineTo(488, 256);
  g.stroke();
  g.beginPath();
  g.arc(256, 256, 56, 0, Math.PI * 2);
  g.stroke();

  g.strokeRect(166, 24, 180, 66);
  g.strokeRect(166, 422, 180, 66);

  // Center street emblem
  g.fillStyle = 'rgba(59,156,255,0.22)';
  g.beginPath();
  g.arc(256, 256, 52, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f5f1e3';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 22px "Trebuchet MS", sans-serif';
  g.fillText('STREET 3V3', 256, 256);

  return finalizeColorTexture(cv, anisotropy);
}

export function createPlazaTexture(anisotropy: number): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext('2d')!;

  g.fillStyle = '#252f42';
  g.fillRect(0, 0, 256, 256);

  // Stone paving blocks
  const step = 32;
  for (let y = 0; y < 256; y += step) {
    const off = ((y / step) % 2) * 16;
    for (let x = -16; x < 256; x += step) {
      const shade = ((x * 7 + y * 13) & 3) * 4;
      g.fillStyle = `rgb(${39 + shade}, ${49 + shade}, ${66 + shade})`;
      g.fillRect(x + off + 1, y + 1, step - 2, step - 2);
    }
  }
  return finalizeColorTexture(cv, anisotropy, 16, 16);
}

export function createBuildingFacadeTexture(
  anisotropy: number,
  wallHex: string,
  litHex: string,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext('2d')!;

  g.fillStyle = wallHex;
  g.fillRect(0, 0, 256, 256);

  // Horizontal floor bands
  g.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < 256; y += 42) {
    g.fillRect(0, y, 256, 5);
  }

  // Windows
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const lit = ((row * 3 + col * 5) % 4) !== 0;
      g.fillStyle = lit ? litHex : '#141d2e';
      g.fillRect(16 + col * 46, 14 + row * 42, 26, 24);
      g.strokeStyle = '#0e1522';
      g.lineWidth = 2;
      g.strokeRect(16 + col * 46, 14 + row * 42, 26, 24);
    }
  }
  // Ground storefront trim
  g.fillStyle = '#0c1526';
  g.fillRect(0, 214, 256, 42);
  g.fillStyle = '#3b9cff';
  g.fillRect(14, 218, 228, 6);

  return finalizeColorTexture(cv, anisotropy);
}

export function createBillboardTexture(
  anisotropy: number,
  label: string,
  bg: string,
  sub?: string,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 128;
  const g = cv.getContext('2d')!;

  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#f5f1e3';
  g.lineWidth = 8;
  g.strokeRect(6, 6, 500, 116);

  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 44px "Trebuchet MS", sans-serif';
  g.fillText(label, 256, sub ? 50 : 64, 460);
  if (sub) {
    g.font = 'bold 22px "Trebuchet MS", sans-serif';
    g.fillStyle = '#f5f1e3';
    g.fillText(sub, 256, 94, 460);
  }

  return finalizeColorTexture(cv, anisotropy);
}

export function createJerseyBackTexture(
  anisotropy: number,
  primary: string,
  stripe: string,
  name: string,
  num: number,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext('2d')!;

  g.fillStyle = primary;
  g.fillRect(0, 0, 256, 256);

  // Chest / waist accent stripe
  g.fillStyle = stripe;
  g.fillRect(0, 168, 256, 26);

  const contrast =
    primary.toLowerCase() === '#f5f5f5' || primary.toLowerCase() === '#ffffff' || primary.toLowerCase() === '#fde100'
      ? '#111111'
      : '#f5f1e3';

  g.fillStyle = contrast;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 28px "Trebuchet MS", sans-serif';
  g.fillText((name || 'CRAQUE').toUpperCase().slice(0, 12), 128, 48, 220);

  g.font = '900 108px "Trebuchet MS", sans-serif';
  g.fillText(String(num ?? 10), 128, 124);

  return finalizeColorTexture(cv, anisotropy);
}

export function createSoccerBallTexture(anisotropy: number): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 64;
  const g = cv.getContext('2d')!;
  g.imageSmoothingEnabled = false;

  g.fillStyle = '#f5f5f5';
  g.fillRect(0, 0, 128, 64);

  // Pixel pentagon spots + #111 seams matching the 2D pixel ball aesthetic
  g.fillStyle = '#111111';
  const spots = [
    [16, 16],
    [48, 16],
    [80, 16],
    [112, 16],
    [32, 48],
    [64, 48],
    [96, 48],
    [0, 48],
    [128, 48],
  ];
  for (const [cx, cy] of spots) {
    g.fillRect(cx - 5, cy - 5, 10, 10);
    g.fillRect(cx - 7, cy - 3, 14, 6);
    g.fillRect(cx - 3, cy - 7, 6, 14);
  }
  g.fillStyle = '#c8d0dc';
  for (let x = 0; x < 128; x += 32) {
    g.fillRect(x, 0, 2, 64);
  }
  g.fillRect(0, 31, 128, 2);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 64;
  const g = cv.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createNetTexture(anisotropy: number): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 64;
  const g = cv.getContext('2d')!;
  g.clearRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(245,248,255,0.75)';
  g.lineWidth = 2;
  for (let i = 0; i <= 64; i += 16) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 64);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(64, i);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// PIXEL-ART CHIBI CHARACTER TEXTURES (Exact 2D sprite palette & NearestFilter)
// ============================================================================

function finalizePixelTexture(cv: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function makePixelCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [cv, g];
}

function drawOutline(g: CanvasRenderingContext2D, w: number, h: number, b = 2) {
  g.fillStyle = '#111111';
  g.fillRect(0, 0, w, b);
  g.fillRect(0, h - b, w, b);
  g.fillRect(0, 0, b, h);
  g.fillRect(w - b, 0, b, h);
}

const PIXEL_FONT_3X5: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['111', '101', '101', '101', '101'],
  O: ['111', '101', '101', '101', '111'],
  P: ['111', '101', '111', '100', '100'],
  Q: ['111', '101', '101', '111', '001'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '001', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  ' ': ['000', '000', '000', '000', '000'],
};

function drawPixelGlyph(
  g: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  topY: number,
  pxScale: number,
  color: string,
  shadow = true,
) {
  const clean = text.toUpperCase().replace(/[^A-Z0-9 ]/g, '');
  if (!clean) return;
  const charW = 3 * pxScale;
  const gap = pxScale;
  const totalW = clean.length * charW + (clean.length - 1) * gap;
  let curX = Math.round(centerX - totalW / 2);

  for (const ch of clean) {
    const mat = PIXEL_FONT_3X5[ch] || PIXEL_FONT_3X5[' '];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (mat[r][c] === '1') {
          if (shadow) {
            g.fillStyle = '#111111';
            g.fillRect(curX + c * pxScale + pxScale, topY + r * pxScale + pxScale, pxScale, pxScale);
          }
          g.fillStyle = color;
          g.fillRect(curX + c * pxScale, topY + r * pxScale, pxScale, pxScale);
        }
      }
    }
    curX += charW + gap;
  }
}

export function createPixelSolidTexture(color: string, w = 24, h = 24, border = 2): THREE.CanvasTexture {
  const [cv, g] = makePixelCanvas(w, h);
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  drawOutline(g, w, h, border);
  return finalizePixelTexture(cv);
}

export function createPixelHeadTextures(skin: string, hair: string): {
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
  sideL: THREE.CanvasTexture;
  sideR: THREE.CanvasTexture;
  top: THREE.CanvasTexture;
  bottom: THREE.CanvasTexture;
} {
  const S = 4; // 4 texels per 2D game pixel unit (10x8 -> 40x32, 8x8 -> 32x32)

  // 1. FRONT (+Z): 10u x 8u -> 40x32
  const [fCv, fg] = makePixelCanvas(10 * S, 8 * S);
  fg.fillStyle = skin;
  fg.fillRect(0, 0, 10 * S, 8 * S);
  // Top 3 rows hair + 2 sideburns
  fg.fillStyle = hair;
  fg.fillRect(0, 0, 10 * S, 3 * S);
  fg.fillRect(0, 3 * S, 1 * S, 2 * S);
  fg.fillRect(9 * S, 3 * S, 1 * S, 2 * S);
  // Iconic pixel eyes (white sclera + #111 pupil on right half)
  fg.fillStyle = '#ffffff';
  fg.fillRect(2 * S, 4 * S, 2 * S, 2 * S);
  fg.fillRect(6 * S, 4 * S, 2 * S, 2 * S);
  fg.fillStyle = '#111111';
  fg.fillRect(3 * S, 4 * S, 1 * S, 2 * S);
  fg.fillRect(7 * S, 4 * S, 1 * S, 2 * S);
  // Mouth (#b5584a) just above chin border
  fg.fillStyle = '#b5584a';
  fg.fillRect(4 * S, 6 * S + 1, 2 * S, 3);
  drawOutline(fg, 10 * S, 8 * S, 2);

  // 2. BACK (-Z): exact 2D `up=1` mode (top 6u hair, 1x2 skin ears, 2x1 center hair tuft)
  const [bCv, bg] = makePixelCanvas(10 * S, 8 * S);
  bg.fillStyle = skin;
  bg.fillRect(0, 0, 10 * S, 8 * S);
  bg.fillStyle = hair;
  bg.fillRect(0, 0, 10 * S, 6 * S);
  bg.fillStyle = skin;
  bg.fillRect(0, 4 * S, 1 * S, 2 * S);
  bg.fillRect(9 * S, 4 * S, 1 * S, 2 * S);
  bg.fillStyle = hair;
  bg.fillRect(4 * S, 6 * S, 2 * S, 1 * S);
  drawOutline(bg, 10 * S, 8 * S, 2);

  // 3. LEFT & RIGHT SIDES (8u x 8u -> 32x32)
  const makeSide = (faceForwardRight: boolean) => {
    const [sCv, sg] = makePixelCanvas(8 * S, 8 * S);
    sg.fillStyle = skin;
    sg.fillRect(0, 0, 8 * S, 8 * S);
    sg.fillStyle = hair;
    sg.fillRect(0, 0, 8 * S, 3 * S);
    // Back half of head has hair down to row 6
    if (faceForwardRight) {
      sg.fillRect(0, 3 * S, 4 * S, 3 * S);
      sg.fillStyle = skin;
      sg.fillRect(3 * S, 4 * S, 1 * S, 2 * S);
    } else {
      sg.fillRect(4 * S, 3 * S, 4 * S, 3 * S);
      sg.fillStyle = skin;
      sg.fillRect(4 * S, 4 * S, 1 * S, 2 * S);
    }
    drawOutline(sg, 8 * S, 8 * S, 2);
    return finalizePixelTexture(sCv);
  };

  // 4. TOP (+Y): hair with subtle pixel texture
  const [tCv, tg] = makePixelCanvas(10 * S, 8 * S);
  tg.fillStyle = hair;
  tg.fillRect(0, 0, 10 * S, 8 * S);
  tg.fillStyle = 'rgba(255,255,255,0.08)';
  tg.fillRect(2 * S, 2 * S, 6 * S, 1 * S);
  drawOutline(tg, 10 * S, 8 * S, 2);

  // 5. BOTTOM (-Y)
  const bottomTex = createPixelSolidTexture(skin, 10 * S, 8 * S, 2);

  return {
    front: finalizePixelTexture(fCv),
    back: finalizePixelTexture(bCv),
    sideL: makeSide(false), // -X face: +Z is left, -Z is right
    sideR: makeSide(true), // +X face: +Z is right, -Z is left
    top: finalizePixelTexture(tCv),
    bottom: bottomTex,
  };
}

export function createPixelTorsoTextures(
  col: string,
  col2: string,
  name: string,
  num: number,
): {
  frontSide: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
  cap: THREE.CanvasTexture;
} {
  // Front & sides: 8u x 5u -> 32x20, horizontal col2 stripe at row 2 (y = 8..12)
  const [fCv, fg] = makePixelCanvas(32, 20);
  fg.fillStyle = col;
  fg.fillRect(0, 0, 32, 20);
  fg.fillStyle = col2;
  fg.fillRect(0, 8, 32, 4);
  drawOutline(fg, 32, 20, 2);

  // Back (-Z): 64x40 pixel-art jersey back with stripe + pixel name & number
  const [bCv, bg] = makePixelCanvas(64, 40);
  bg.fillStyle = col;
  bg.fillRect(0, 0, 64, 40);
  bg.fillStyle = col2;
  bg.fillRect(0, 28, 64, 6);

  const contrast =
    col.toLowerCase() === '#f5f5f5' || col.toLowerCase() === '#ffffff' || col.toLowerCase() === '#fde100'
      ? '#111111'
      : '#f5f1e3';
  const shortName = (name || 'CRAQUE').toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 7);
  drawPixelGlyph(bg, shortName, 32, 5, 1, contrast, true);
  drawPixelGlyph(bg, String(num ?? 10).slice(0, 2), 32, 13, 3, contrast, true);
  drawOutline(bg, 64, 40, 3);

  const cap = createPixelSolidTexture(col, 32, 20, 2);
  return {
    frontSide: finalizePixelTexture(fCv),
    back: finalizePixelTexture(bCv),
    cap,
  };
}

export function createPixelArmTexture(
  col: string,
  skin: string,
  sl?: string | number,
  wb?: string | number,
  isGk?: boolean,
): THREE.CanvasTexture {
  // 2u x 4u -> 12x24 (6px per unit, 2px dark outline)
  const [cv, g] = makePixelCanvas(12, 24);
  g.fillStyle = skin;
  g.fillRect(0, 0, 12, 24);
  // Top half sleeve (col)
  g.fillStyle = col;
  g.fillRect(0, 0, 12, 12);
  // Optional manguito (sleeve extension)
  if (typeof sl === 'string' && sl) {
    g.fillStyle = sl;
    g.fillRect(0, 12, 12, 12);
  }
  // Optional wristband (bottom 1u = 6px)
  if (typeof wb === 'string' && wb) {
    g.fillStyle = wb;
    g.fillRect(0, 18, 12, 6);
  }
  // Goalkeeper orange gloves (bottom 2u = 12px)
  if (isGk) {
    g.fillStyle = '#ff7a1a';
    g.fillRect(0, 13, 12, 11);
  }
  drawOutline(g, 12, 24, 2);
  return finalizePixelTexture(cv);
}

export function createPixelLegTexture(): THREE.CanvasTexture {
  // 2u x 3u -> 12x18 (#f5f1e3 socks top 2u, #222 cleats bottom 1u)
  const [cv, g] = makePixelCanvas(12, 18);
  g.fillStyle = '#f5f1e3';
  g.fillRect(0, 0, 12, 12);
  g.fillStyle = '#222222';
  g.fillRect(0, 12, 12, 6);
  drawOutline(g, 12, 18, 2);
  return finalizePixelTexture(cv);
}

export function createPixelShortsTexture(col2: string): THREE.CanvasTexture {
  // 6u x 2u -> 24x12 with center pixel leg seam
  const [cv, g] = makePixelCanvas(24, 12);
  g.fillStyle = col2;
  g.fillRect(0, 0, 24, 12);
  g.fillStyle = '#111111';
  g.fillRect(11, 8, 2, 4);
  drawOutline(g, 24, 12, 2);
  return finalizePixelTexture(cv);
}

