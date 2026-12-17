import * as THREE from 'three';

export const PHRASES = [
  { text: 'Je t’aime', language: 'French', meaning: 'I love you' },
  { text: 'Te amo', language: 'Spanish', meaning: 'I love you' },
  { text: '愛してる', language: 'Japanese', meaning: 'I love you' },
  { text: 'Ich liebe dich', language: 'German', meaning: 'I love you' },
  { text: 'Ti amo', language: 'Italian', meaning: 'I love you' },
  { text: 'Я тебя люблю', language: 'Russian', meaning: 'I love you' },
  { text: '我爱你', language: 'Chinese (Simplified)', meaning: 'I love you' },
  { text: 'Eu te amo', language: 'Portuguese', meaning: 'I love you' },
  { text: '사랑해', language: 'Korean', meaning: 'I love you' },
  { text: 'أحبك', language: 'Arabic', meaning: 'I love you' },
  { text: 'Seni seviyorum', language: 'Turkish', meaning: 'I love you' },
  { text: 'Ik hou van jou', language: 'Dutch', meaning: 'I love you' },
  { text: 'Σ’ αγαπώ', language: 'Greek', meaning: 'I love you' },
  { text: 'Jag älskar dig', language: 'Swedish', meaning: 'I love you' },
  { text: 'Kocham cię', language: 'Polish', meaning: 'I love you' },
  { text: 'Te iubesc', language: 'Romanian', meaning: 'I love you' },
  { text: 'Szeretlek', language: 'Hungarian', meaning: 'I love you' },
  { text: 'Miluji tě', language: 'Czech', meaning: 'I love you' },
  { text: 'Anh yêu em', language: 'Vietnamese', meaning: 'I love you' },
  { text: 'Mahal kita', language: 'Tagalog', meaning: 'I love you' },
  { text: 'Nakupenda', language: 'Swahili', meaning: 'I love you' },
  { text: 'T’estimo', language: 'Catalan', meaning: 'I love you' },
  { text: 'Jeg elsker dig', language: 'Danish', meaning: 'I love you' },
  { text: 'I love you', language: 'English', meaning: 'I love you' },
];

// Individual typographic glyphs & short fragments drawn directly from the expressions.
const GLYPH_TOKENS = [
  'a', 'e', 'i', 'o', 'u', 'm', 't', 'j', 'l', 'v', 's', 'n', 'r', 'd', 'c', 'h', 'p', 'k', 'b', 'g',
  'J', 'T', 'I', 'L', 'A', 'M', 'O', 'E', 'S', 'Y', 'R', 'V', 'N',
  'ä', 'ö', 'ć', 'ě', 'ê', 'ώ', 'α', 'γ', 'π', 'Σ',
  '愛', 'し', 'て', 'る', '我', '爱', '你', '사', '랑', '해',
  'Я', 'л', 'ю', 'б', 'т', 'е', 'أ', 'ح', 'ب', 'ك',
  'je', 'te', 'ti', 'tu', 'du', 'eu', 'ik', 'em', 'mi', 'am', 'io', 'se',
  'amo', 'lov', 'aim', 'vie', 'ros', 'cor', 'sol', 'lux', 'bel',
  't’', 's’', '·', '—',
];

const STEM_TOKENS = [
  'a', 'm', 'o', 'r', 'v', 'i', 't', 'e', 'f', 'l', 's', 'n', 'g', 'b', 'c', 'd', 'y',
  '愛', '生', '葉', '光', '花', '사', '랑', 'л', 'ю', 'ب', 'α',
  'vie', 'ros', 'lux', 'stem', 'leaf', 'grow', 'bloom', 'flora', 'amor',
];

// Deterministic PRNG so the sculpted rose layout is reproducible and clean.
function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// --- Canvas Texture Atlases ---

const FONT_SERIF = '"Playfair Display", "Times New Roman", "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif", Georgia, serif';
const FONT_SANS = '"DM Sans", "Segoe UI", "Malgun Gothic", "Microsoft YaHei", sans-serif';
const FONT_MONO = '"DM Mono", monospace';

export function buildGlyphAtlas(maxAnisotropy = 4) {
  const allTokens = [...GLYPH_TOKENS, ...STEM_TOKENS];
  const uniqueTokens = Array.from(new Set(allTokens));
  const cols = 12;
  const rows = Math.ceil(uniqueTokens.length / cols);
  const cellSize = 128;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellSize;
  canvas.height = rows * cellSize;
  const ctx = canvas.getContext('2d');

  const glyphRects = new Map();
  let customGlyphs = null;

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    uniqueTokens.forEach((tok, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = col * cellSize + cellSize * 0.5;
      const cy = row * cellSize + cellSize * 0.52;

      const displayToken = customGlyphs ? customGlyphs[idx % customGlyphs.length] : tok;
      const isMulti = displayToken.length > 1;
      const isMono = !customGlyphs && (tok === '·' || tok === '—' || tok === 't’' || tok === 's’');
      const italic = !isMono && idx % 3 !== 2 ? 'italic ' : '';
      const weight = idx % 3 === 0 ? '500 ' : '400 ';
      const px = isMulti ? (displayToken.length >= 4 ? 46 : 62) : 88;
      const family = isMono ? FONT_MONO : idx % 4 === 3 ? FONT_SANS : FONT_SERIF;

      ctx.save();
      ctx.font = `${italic}${weight}${px}px ${family}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(displayToken, cx, cy);
      ctx.restore();

      const pad = 0.04;
      const u0 = (col + pad) / cols;
      const u1 = (col + 1 - pad) / cols;
      // Flip V for WebGL UV orientation (canvas top is V=1).
      const v1 = 1 - (row + pad) / rows;
      const v0 = 1 - (row + 1 - pad) / rows;
      glyphRects.set(tok, { u0, v0, u1, v1, aspect: isMulti ? 1.18 : 0.92 });
    });
  };

  draw();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  return {
    texture,
    glyphRects,
    petalTokens: GLYPH_TOKENS,
    stemTokens: STEM_TOKENS,
    redraw: () => {
      customGlyphs = null;
      draw();
      texture.needsUpdate = true;
    },
    setCustomText: (value) => {
      const text = String(value || '').trim();
      const chars = typeof Intl !== 'undefined' && Intl.Segmenter
        ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), part => part.segment)
        : Array.from(text);
      customGlyphs = chars.length ? chars : null;
      draw();
      texture.needsUpdate = true;
    },
  };
}

export function buildPhraseAtlas(maxAnisotropy = 4) {
  const cols = 3;
  const rows = Math.ceil(PHRASES.length / cols);
  const cellW = 680;
  const cellH = 220;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext('2d');

  const phraseMetrics = [];

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    phraseMetrics.length = 0;

    PHRASES.forEach((phrase, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = col * cellW + cellW * 0.5;
      const cy = row * cellH + cellH * 0.52;

      const isNonLatin = /[^\u0000-\u024F\u0370-\u03FF\u0400-\u04FF\u1E00-\u1EFF’' ]/.test(phrase.text);
      const fontSize = phrase.text.length > 13 ? 82 : phrase.text.length > 8 ? 94 : 108;
      const style = isNonLatin ? '500' : 'italic 500';
      const family = isNonLatin ? FONT_SERIF : FONT_SERIF;

      ctx.save();
      ctx.font = `${style} ${fontSize}px ${family}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(phrase.text, cx, cy);
      ctx.restore();

      const measuredW = Math.min(cellW - 28, Math.max(150, ctx.measureText(phrase.text).width + 28));
      const aspect = measuredW / (cellH * 0.78);

      const halfU = (measuredW * 0.5) / canvas.width;
      const centerU = cx / canvas.width;
      const padV = 0.08;
      const v1 = 1 - (row + padV) / rows;
      const v0 = 1 - (row + 1 - padV) / rows;

      phraseMetrics.push({
        u0: centerU - halfU,
        u1: centerU + halfU,
        v0,
        v1,
        aspect,
      });
    });
  };

  draw();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  return {
    texture,
    phraseMetrics,
    redraw: () => {
      draw();
      texture.needsUpdate = true;
    },
  };
}

// --- Parametric 3D Botanical Geometry ---

const ROSE_HEAD_Y = 0.42;
const TOTAL_PETALS = 38;
const GOLDEN_ANGLE = 2.399963229728653;

function evalPetalPoint(petalIndex, u, v, openAmount, out) {
  const m = petalIndex / (TOTAL_PETALS - 1); // 0 = inner core, 1 = outermost guard petal
  // Deterministic organic per-petal asymmetry so the rose feels hand-grown, not mechanical
  const asymA = Math.sin(petalIndex * 5.73 + 0.4);
  const asymB = Math.cos(petalIndex * 8.17 + 1.1);
  const asymC = Math.sin(petalIndex * 13.31 + 2.2);

  const theta0 = petalIndex * GOLDEN_ANGLE + asymA * 0.085;

  // Broad obovate / heart-shaped rose petal silhouette (narrow base, full upper shoulders, rounded rim)
  const widthProfile = Math.pow(Math.sin(Math.PI * Math.pow(u, 1.32)), 0.50) * (0.34 + 0.66 * Math.sqrt(u));
  const angularSpan = THREE.MathUtils.lerp(1.36, 0.72, Math.pow(m, 0.65)) * (1.0 + asymB * 0.09) * (0.86 + 0.14 * openAmount);

  const theta = theta0 + v * widthProfile * angularSpan;

  // Compact, proportional petal dimensions from tight upright center to broad cupped outer whorls
  const length = (0.50 + 0.48 * Math.pow(m, 0.75)) * (1.0 + asymC * 0.07);
  const rBase = 0.042 + Math.pow(m, 0.88) * (0.045 + 0.135 * openAmount);

  // Upright inner spiral -> cupped mid-petals -> gracefully open (never flat) outer petals
  const budTilt = 0.04 + 0.11 * m;
  const bloomTilt = 0.09 + 0.64 * Math.pow(m, 1.14) + asymA * 0.045 * m;
  const tilt = THREE.MathUtils.lerp(budTilt, bloomTilt, openAmount);

  // Plump convex rose-bowl belly + curled outer lip + gentle heart cleft at upper center
  const belly = Math.sin(u * Math.PI * 0.95) * (0.045 + 0.085 * m) * (0.45 + 0.55 * openAmount);
  const lipZone = Math.max(0, u - 0.68) / 0.32;
  const cornerBias = 0.55 + 0.45 * v * v;
  const recurve = lipZone * lipZone * cornerBias * (0.02 + (0.14 + 0.10 * m) * openAmount * Math.pow(m, 0.65));
  const edgeWave = Math.sin(u * 4.5 + petalIndex * 1.9 + v * 3.1) * 0.014 * u * (0.3 + 0.7 * m) * openAmount;
  const topCleft = Math.exp(-v * v * 10.0) * 0.024 * Math.max(0, u - 0.72) * (0.4 + 0.6 * m);

  // Transverse wrapping concavity keeps petal edges gently cupped around the rose axis
  const transverseCup = (1 - v * v) * widthProfile * (0.02 + 0.03 * m);
  const radius = rBase + length * u * Math.sin(tilt) + belly + transverseCup + recurve + edgeWave;
  const yBase = ROSE_HEAD_Y - 0.02 - Math.pow(m, 0.95) * (0.11 + 0.06 * openAmount) + asymB * 0.018;
  const y = yBase + length * u * Math.cos(tilt) + belly * 0.18 * Math.sin(tilt) - recurve * 0.38 - topCleft - v * v * widthProfile * 0.022;

  out.set(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
  return out;
}

const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _pC = new THREE.Vector3();
const _pD = new THREE.Vector3();
const _tu = new THREE.Vector3();
const _tv = new THREE.Vector3();
const _nrm = new THREE.Vector3();

function evalPetalFrame(petalIndex, u, v, openAmount, posOut, tuOut, tvOut, normalOut) {
  evalPetalPoint(petalIndex, u, v, openAmount, posOut);
  const eps = 0.006;
  const u0 = Math.max(0, u - eps);
  const u1 = Math.min(1, u + eps);
  const v0 = Math.max(-1, v - eps);
  const v1 = Math.min(1, v + eps);

  evalPetalPoint(petalIndex, u1, v, openAmount, _pA);
  evalPetalPoint(petalIndex, u0, v, openAmount, _pB);
  tuOut.subVectors(_pA, _pB).normalize();

  evalPetalPoint(petalIndex, u, v1, openAmount, _pC);
  evalPetalPoint(petalIndex, u, v0, openAmount, _pD);
  tvOut.subVectors(_pC, _pD).normalize();

  normalOut.crossVectors(tvOut, tuOut).normalize();
}

// Stem parametric spine (t = 0 at calyx top, t = 1 at bottom tip)
function evalStemSpine(t, out) {
  const y = 0.32 - t * 2.02;
  const x = Math.sin(t * 3.1 + 0.15) * 0.11 - t * 0.03;
  const z = Math.cos(t * 2.4 - 0.5) * 0.05;
  out.set(x, y, z);
  return out;
}

// Leaf parametric surface (u in [0, 1] base->tip, v in [-1, 1] left->right edge)
function evalLeafPoint(side, u, v, growAmount, out) {
  const stemT = side < 0 ? 0.38 : 0.62;
  evalStemSpine(stemT, _pA);
  const length = (side < 0 ? 0.96 : 0.88) * (0.15 + 0.85 * growAmount);
  const yaw = side < 0 ? 0.24 : -0.22;
  // Tilt blade ~38° toward viewer so serrated silhouette and veins read clearly
  const bladePitch = 0.66;

  // Classic ovate-acuminate serrated rose leaf profile
  const widthProfile = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.66)), 0.72) * (1.0 - 0.15 * u);
  const serration = Math.sin(u * 30.0) * 0.026 * Math.pow(Math.abs(v), 2.5) * (1 - u * 0.35);
  const halfW = (0.34 + serration) * widthProfile * (0.2 + 0.8 * growAmount);

  // Graceful midrib arch + central V-fold
  const localX = side * (0.04 + u * length);
  const rawY = (Math.sin(u * Math.PI * 0.82) * 0.18 - u * u * 0.26) * growAmount + Math.abs(v) * halfW * 0.18;
  const rawZ = v * halfW;

  const cosP = Math.cos(bladePitch);
  const sinP = Math.sin(bladePitch);
  const localY = rawY * cosP - rawZ * sinP;
  const localZ = rawY * sinP + rawZ * cosP;

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  out.set(
    _pA.x + localX * cosY - localZ * sinY,
    _pA.y + localY,
    _pA.z + localX * sinY + localZ * cosY
  );
  return out;
}

function evalLeafFrame(side, u, v, growAmount, posOut, tuOut, tvOut, normalOut) {
  evalLeafPoint(side, u, v, growAmount, posOut);
  const eps = 0.008;
  evalLeafPoint(side, Math.min(1, u + eps), v, growAmount, _pA);
  evalLeafPoint(side, Math.max(0, u - eps), v, growAmount, _pB);
  tuOut.subVectors(_pA, _pB).normalize();

  evalLeafPoint(side, u, Math.min(1, v + eps), growAmount, _pC);
  evalLeafPoint(side, u, Math.max(-1, v - eps), growAmount, _pD);
  tvOut.subVectors(_pC, _pD).normalize();

  normalOut.crossVectors(tvOut, tuOut).normalize();
}

// --- Rose Data Builder (Glyphs + Readable Curved Expressions) ---

export function createTypographicRoseData(glyphAtlas, phraseAtlas) {
  const rng = createRng(20261217);
  const glyphs = [];
  const phrases = [];

  const pinkDeep = new THREE.Color('#4e0728');
  const pinkMid = new THREE.Color('#9e114c');
  const pinkBright = new THREE.Color('#cf266d');
  const pinkLip = new THREE.Color('#ec5b99');

  const greenDeep = new THREE.Color('#093822');
  const greenMid = new THREE.Color('#126b42');
  const greenBright = new THREE.Color('#289c63');

  const tmpPosBud = new THREE.Vector3();
  const tmpPosOpen = new THREE.Vector3();
  const tmpTu = new THREE.Vector3();
  const tmpTv = new THREE.Vector3();
  const tmpN = new THREE.Vector3();

  const makeBasis = (tu, tv, angle, w, h, rightOut, upOut) => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    rightOut.copy(tv).multiplyScalar(c).addScaledVector(tu, s).normalize().multiplyScalar(w);
    upOut.copy(tu).multiplyScalar(c).addScaledVector(tv, -s).normalize().multiplyScalar(h);
  };

  const randomCloudPos = (radius = 1.05) => {
    const a = rng() * Math.PI * 2;
    const r = (0.18 + Math.pow(rng(), 0.65) * radius);
    const y = ROSE_HEAD_Y + 0.25 + (rng() - 0.5) * 1.1;
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  };

  const pickGlyph = (tokens) => {
    const tok = tokens[Math.floor(rng() * tokens.length)];
    return { tok, rect: glyphAtlas.glyphRects.get(tok) };
  };

  // 1. Inner spiral core glyphs (tight vertical spiral rose center)
  for (let i = 0; i < 480; i++) {
    const t = i / 480;
    const theta = i * GOLDEN_ANGLE * 1.1;
    const r = 0.01 + Math.pow(t, 0.78) * 0.115;
    const yBud = ROSE_HEAD_Y + 0.06 + (1 - t) * 0.35 + Math.sin(theta * 2) * 0.02;
    const yOpen = ROSE_HEAD_Y + 0.06 + (1 - t) * 0.38 + Math.sin(theta * 2) * 0.02;

    const budPos = new THREE.Vector3(Math.cos(theta) * r * 0.82, yBud, Math.sin(theta) * r * 0.82);
    const openPos = new THREE.Vector3(Math.cos(theta) * r, yOpen, Math.sin(theta) * r);
    const tangent = new THREE.Vector3(-Math.sin(theta), 0.12 * (rng() - 0.5), Math.cos(theta)).normalize();
    const upVec = new THREE.Vector3(Math.cos(theta) * 0.22, 1, Math.sin(theta) * 0.22).normalize();

    const { rect } = pickGlyph(glyphAtlas.petalTokens);
    const h = (0.030 + rng() * 0.022) * 1.35;
    const w = h * rect.aspect;
    const col = pinkDeep.clone().lerp(pinkMid, 0.18 + t * 0.65);

    glyphs.push({
      cloudPos: randomCloudPos(0.82),
      budPos,
      budRight: tangent.clone().multiplyScalar(w),
      budUp: upVec.clone().multiplyScalar(h),
      targetPos: openPos,
      targetRight: tangent.clone().multiplyScalar(w),
      targetUp: upVec.clone().multiplyScalar(h),
      rect,
      color: col,
      kind: 0,
      delay: rng(),
      seed: rng(),
      opacity: 0.9 + rng() * 0.1,
    });
  }

  // 2. 38 Sculpted Typographic Rose Petals
  let phraseCursor = 0;

  for (let p = 0; p < TOTAL_PETALS; p++) {
    const m = p / (TOTAL_PETALS - 1);
    // Outer petals open slightly earlier than inner petals; all glyphs & phrases on a petal move together.
    const layerDelay = (1.0 - m) * 0.88;
    const glyphCount = Math.round(125 + m * 95);

    for (let g = 0; g < glyphCount; g++) {
      // Structured typographic layout: crisp rim contour + curved horizontal arcs + radial vein flow
      const mode = rng();
      let u, v, angle;
      if (mode < 0.30) {
        // Upper curled petal rim (creates unmistakable overlapping petal edges)
        u = 0.88 + rng() * 0.115;
        v = (rng() - 0.5) * 1.90;
        angle = (rng() - 0.5) * 0.18;
      } else if (mode < 0.46) {
        // Lateral petal edge contours
        u = 0.20 + rng() * 0.76;
        v = (rng() < 0.5 ? -1 : 1) * (0.82 + rng() * 0.17);
        angle = (v > 0 ? -1 : 1) * 0.45 + (rng() - 0.5) * 0.18;
      } else if (mode < 0.64) {
        // Subtle radial petal veins flowing upward toward the rim
        const veinV = [-0.55, -0.28, 0.0, 0.28, 0.55][Math.floor(rng() * 5)];
        u = 0.14 + rng() * 0.74;
        v = veinV + (rng() - 0.5) * 0.12;
        angle = (rng() < 0.5 ? 1 : -1) * 0.08 + (rng() - 0.5) * 0.2;
      } else {
        // Structured horizontal arcs across the petal body
        const rowU = [0.20, 0.33, 0.46, 0.59, 0.72, 0.82][Math.floor(rng() * 6)];
        u = clamp01(rowU + (rng() - 0.5) * 0.055);
        v = (rng() - 0.5) * 1.72;
        angle = (rng() - 0.5) * 0.24;
      }

      const budRight = new THREE.Vector3();
      const budUp = new THREE.Vector3();
      const targetRight = new THREE.Vector3();
      const targetUp = new THREE.Vector3();

      const { rect } = pickGlyph(glyphAtlas.petalTokens);
      const isRim = u > 0.86 || Math.abs(v) > 0.82;
      const baseScale = (isRim ? 0.025 + rng() * 0.018 : 0.030 + rng() * 0.028) * 1.35;
      const h = baseScale * (0.84 + 0.28 * m);
      const w = h * rect.aspect;

      evalPetalFrame(p, u, v, 0.0, tmpPosBud, tmpTu, tmpTv, tmpN);
      makeBasis(tmpTu, tmpTv.clone().negate(), angle, w, h, budRight, budUp);

      evalPetalFrame(p, u, v, 1.0, tmpPosOpen, tmpTu, tmpTv, tmpN);
      makeBasis(tmpTu, tmpTv.clone().negate(), angle, w, h, targetRight, targetUp);

      // Rich tonal shading: deep crimson-burgundy at base, saturated rose-magenta along body and curled rim
      const color = pinkDeep.clone()
        .lerp(pinkMid, clamp01(u * 0.90 + m * 0.16))
        .lerp(pinkBright, clamp01((u - 0.44) * 1.25))
        .lerp(pinkLip, isRim ? 0.36 + rng() * 0.48 : clamp01((u - 0.78) * 1.6) * 0.25);

      glyphs.push({
        cloudPos: randomCloudPos(1.0),
        budPos: tmpPosBud.clone(),
        budRight,
        budUp,
        targetPos: tmpPosOpen.clone(),
        targetRight,
        targetUp,
        rect,
        color,
        kind: 1,
        delay: clamp01(layerDelay),
        seed: rng(),
        opacity: isRim ? 0.96 + rng() * 0.04 : 0.86 + rng() * 0.14,
      });
    }

    // Readable curved expressions placed directly along each petal's 3D curvature (~35% larger)
    const slots = p < 6
      ? [
          { u: 0.73, v0: -0.52, v1: 0.52, h: 0.076, tiltU: 0.04 },
          { u: 0.44, v0: -0.48, v1: 0.48, h: 0.068, tiltU: -0.05 },
        ]
      : p < 18
      ? [
          { u: 0.83, v0: -0.56, v1: 0.56, h: 0.092, tiltU: 0.03 },
          { u: 0.60, v0: -0.88, v1: -0.05, h: 0.084, tiltU: 0.08 },
          { u: 0.56, v0: 0.05, v1: 0.88, h: 0.084, tiltU: -0.08 },
          { u: 0.33, v0: -0.52, v1: 0.52, h: 0.073, tiltU: 0.02 },
        ]
      : [
          { u: 0.88, v0: -0.60, v1: 0.60, h: 0.103, tiltU: 0.02 },
          { u: 0.68, v0: -0.90, v1: -0.06, h: 0.095, tiltU: 0.07 },
          { u: 0.65, v0: 0.06, v1: 0.90, h: 0.095, tiltU: -0.07 },
          { u: 0.45, v0: -0.56, v1: 0.56, h: 0.089, tiltU: 0.04 },
          { u: 0.25, v0: -0.76, v1: 0.10, h: 0.076, tiltU: -0.05 },
          { u: 0.23, v0: -0.10, v1: 0.76, h: 0.076, tiltU: 0.05 },
        ];

    for (const slot of slots) {
      const phraseIndex = phraseCursor % PHRASES.length;
      phraseCursor++;
      const phrase = PHRASES[phraseIndex];
      const metric = phraseAtlas.phraseMetrics[phraseIndex];

      // Measure actual 3D arc length per unit v on this petal so typography is never stretched.
      const midV = (slot.v0 + slot.v1) * 0.5;
      const maxSpanV = Math.abs(slot.v1 - slot.v0);
      evalPetalPoint(p, slot.u, midV - 0.12, 1.0, _pA);
      evalPetalPoint(p, slot.u, midV + 0.12, 1.0, _pB);
      const worldPerV = Math.max(0.08, _pA.distanceTo(_pB) / 0.24);

      let h = slot.h;
      let spanV = (h * metric.aspect) / worldPerV;
      if (spanV > maxSpanV) {
        spanV = maxSpanV;
        h = (spanV * worldPerV) / metric.aspect;
      }

      const budCurve = [];
      const targetCurve = [];
      const segs = 6;
      const lift = 0.005; // sit cleanly on outer surface of petal

      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        // Decrement v as f increases so text reads left-to-right on outer petal surface
        const vv = midV - (f - 0.5) * spanV;
        const uu = clamp01(slot.u + (f - 0.5) * slot.tiltU);

        evalPetalFrame(p, uu, vv, 0.0, _pA, _tu, _tv, _nrm);
        const outNrmBud = _nrm.clone().negate();
        budCurve.push({
          pos: _pA.clone().addScaledVector(outNrmBud, lift),
          up: _tu.clone().multiplyScalar(h * 0.5),
          normal: outNrmBud,
        });

        evalPetalFrame(p, uu, vv, 1.0, _pB, _tu, _tv, _nrm);
        const outNrmOpen = _nrm.clone().negate();
        targetCurve.push({
          pos: _pB.clone().addScaledVector(outNrmOpen, lift),
          up: _tu.clone().multiplyScalar(h * 0.5),
          normal: outNrmOpen,
        });
      }

      const color = new THREE.Color('#d42d75').lerp(new THREE.Color('#f479ae'), 0.22 + slot.u * 0.56);

      phrases.push({
        id: phrases.length,
        phrase,
        phraseIndex,
        metric,
        cloudPos: randomCloudPos(1.05),
        budCurve,
        targetCurve,
        color,
        kind: 1,
        delay: clamp01(layerDelay),
        seed: rng(),
        opacity: 0.99,
      });
    }
  }

  // 3. Green Calyx Sepals (5 pointed typographic sepals cradling the rose base)
  for (let s = 0; s < 5; s++) {
    const baseAngle = (s / 5) * Math.PI * 2 + 0.28;
    for (let g = 0; g < 68; g++) {
      const u = rng();
      const v = (rng() - 0.5) * 2;
      const wProfile = (1 - u) * 0.14;
      const theta = baseAngle + v * wProfile * 2.2;
      const rBud = 0.06 + u * 0.22;
      const rOpen = 0.11 + u * 0.42;
      const yBud = 0.24 + u * 0.16 - u * u * 0.08;
      const yOpen = 0.26 + Math.sin(u * Math.PI * 0.85) * 0.11 - u * u * 0.16;

      const budPos = new THREE.Vector3(Math.cos(theta) * rBud, yBud, Math.sin(theta) * rBud);
      const openPos = new THREE.Vector3(Math.cos(theta) * rOpen, yOpen, Math.sin(theta) * rOpen);
      const tangent = new THREE.Vector3(-Math.sin(theta), 0, Math.cos(theta)).normalize();
      const outDir = new THREE.Vector3(Math.cos(theta), 0.35 - u * 0.5, Math.sin(theta)).normalize();

      const { rect } = pickGlyph(glyphAtlas.stemTokens);
      const h = (0.028 + rng() * 0.022) * 1.35;
      const w = h * rect.aspect;
      const col = greenDeep.clone().lerp(greenBright, 0.2 + u * 0.65);

      glyphs.push({
        cloudPos: new THREE.Vector3(0, 0.26, 0),
        budPos: new THREE.Vector3((rng() - 0.5) * 0.03, 0.26, (rng() - 0.5) * 0.03),
        budRight: tangent.clone().multiplyScalar(w * 0.4),
        budUp: outDir.clone().multiplyScalar(h * 0.4),
        targetPos: openPos,
        targetRight: tangent.clone().multiplyScalar(w),
        targetUp: outDir.clone().multiplyScalar(h),
        rect,
        color: col,
        kind: 2,
        delay: 0.04 + u * 0.15,
        seed: rng(),
        opacity: 0.94,
      });

      // Unused budPos warning avoidance: keep closed calyx tight at start of bloom
      void budPos;
    }
  }

  // 4. Green Typographic Stem (constructed from top to bottom)
  const stemAxisA = new THREE.Vector3();
  const stemAxisB = new THREE.Vector3();
  const stemTan = new THREE.Vector3();
  const stemRad = new THREE.Vector3();
  const stemSide = new THREE.Vector3();

  for (let i = 0; i < 940; i++) {
    const t = i / 940;
    evalStemSpine(t, stemAxisA);
    evalStemSpine(Math.min(1, t + 0.01), stemAxisB);
    stemTan.subVectors(stemAxisB, stemAxisA).normalize();

    const theta = rng() * Math.PI * 2;
    const radius = THREE.MathUtils.lerp(0.068, 0.044, t) * (0.80 + rng() * 0.34);

    // Build radial frame around stem spine
    const ref = Math.abs(stemTan.x) < 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    stemRad.crossVectors(stemTan, ref).normalize();
    stemSide.crossVectors(stemTan, stemRad).normalize();

    const radialDir = new THREE.Vector3()
      .addScaledVector(stemRad, Math.cos(theta))
      .addScaledVector(stemSide, Math.sin(theta))
      .normalize();
    const circDir = new THREE.Vector3().crossVectors(stemTan, radialDir).normalize();

    const pos = stemAxisA.clone().addScaledVector(radialDir, radius);
    const startPos = new THREE.Vector3((rng() - 0.5) * 0.04, 0.30 + (rng() - 0.5) * 0.03, (rng() - 0.5) * 0.04);

    const { rect } = pickGlyph(glyphAtlas.stemTokens);
    const h = (0.028 + rng() * 0.022) * 1.35;
    const w = h * rect.aspect;
    const angle = (rng() - 0.5) * 0.45;

    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    makeBasis(stemTan.clone().negate(), circDir, angle, w, h, right, up);

    const lightFactor = clamp01(0.45 + radialDir.z * 0.35 + (1 - t) * 0.25);
    const col = greenDeep.clone().lerp(greenMid, lightFactor).lerp(greenBright, 0.15 + rng() * 0.4);

    glyphs.push({
      cloudPos: startPos,
      budPos: startPos,
      budRight: right.clone().multiplyScalar(0.15),
      budUp: up.clone().multiplyScalar(0.15),
      targetPos: pos,
      targetRight: right,
      targetUp: up,
      rect,
      color: col,
      kind: 2,
      delay: t,
      seed: rng(),
      opacity: 0.92 + rng() * 0.08,
    });
  }

  // Subtle typographic thorns along the stem
  for (let th = 0; th < 4; th++) {
    const tBase = 0.24 + th * 0.19;
    const side = th % 2 === 0 ? 1 : -1;
    evalStemSpine(tBase, stemAxisA);
    for (let k = 0; k < 20; k++) {
      const f = k / 19;
      const pos = stemAxisA.clone().add(new THREE.Vector3(side * (0.055 + f * 0.095), -f * 0.028, (rng() - 0.5) * 0.015));
      const { rect } = pickGlyph(glyphAtlas.stemTokens);
      const h = (1 - f * 0.55) * 0.026 * 1.35;
      const w = h * rect.aspect;
      glyphs.push({
        cloudPos: stemAxisA.clone(),
        budPos: stemAxisA.clone(),
        budRight: new THREE.Vector3(w * 0.2, 0, 0),
        budUp: new THREE.Vector3(0, h * 0.2, 0),
        targetPos: pos,
        targetRight: new THREE.Vector3(side * w, 0, 0),
        targetUp: new THREE.Vector3(0, h, 0),
        rect,
        color: greenMid.clone().lerp(greenBright, 0.38),
        kind: 2,
        delay: tBase + f * 0.05,
        seed: rng(),
        opacity: 0.94,
      });
    }
  }

  // Readable green expressions running gracefully along the stem (~35% larger)
  for (let s = 0; s < 5; s++) {
    const t0 = 0.10 + s * 0.175;
    const phraseIndex = (phraseCursor++) % PHRASES.length;
    const phrase = PHRASES[phraseIndex];
    const metric = phraseAtlas.phraseMetrics[phraseIndex];
    let h = 0.042 * 1.35;
    let worldW = h * metric.aspect;
    const maxWorldW = 0.36;
    if (worldW > maxWorldW) {
      h = maxWorldW / metric.aspect;
      worldW = maxWorldW;
    }
    const t1 = Math.min(0.96, t0 + worldW / 2.02);
    const segs = 6;
    const budCurve = [];
    const targetCurve = [];
    const theta = (s % 2 === 0 ? 0.32 : -0.32) + Math.PI * 0.5;

    evalStemSpine(t0, stemAxisA);
    for (let c = 0; c <= segs; c++) {
      const f = c / segs;
      const tt = THREE.MathUtils.lerp(t0, t1, f);
      evalStemSpine(tt, _pA);
      evalStemSpine(Math.min(1, tt + 0.01), _pB);
      _tu.subVectors(_pB, _pA).normalize(); // downward along stem
      const radial = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta)).normalize();
      const perp = new THREE.Vector3().crossVectors(radial, _tu).normalize();

      const pos = _pA.clone().addScaledVector(radial, 0.072);
      budCurve.push({ pos: stemAxisA.clone(), up: perp.clone().multiplyScalar(h * 0.3), normal: radial.clone() });
      targetCurve.push({ pos, up: perp.clone().multiplyScalar(h * 0.5), normal: radial.clone() });
    }

    phrases.push({
      id: phrases.length,
      phrase,
      phraseIndex,
      metric,
      cloudPos: stemAxisA.clone(),
      budCurve,
      targetCurve,
      color: greenBright.clone().lerp(new THREE.Color('#5ad694'), 0.45),
      kind: 2,
      delay: t0,
      seed: rng(),
      opacity: 0.99,
    });
  }

  // 5. Two Emergent Green Typographic Leaves (Left & Right)
  for (const side of [-1, 1]) {
    const stemT = side < 0 ? 0.38 : 0.62;
    evalStemSpine(stemT, stemAxisA);
    const leafOrigin = stemAxisA.clone();

    for (let g = 0; g < 820; g++) {
      const mode = rng();
      let u, v;
      let isVein = false;
      let isEdge = false;
      if (mode < 0.32) {
        // Crisp serrated margin contour defining the leaf silhouette
        u = 0.05 + rng() * 0.94;
        v = (rng() < 0.5 ? -1 : 1) * (0.88 + rng() * 0.12);
        isEdge = true;
      } else if (mode < 0.62) {
        // Prominent central midrib & 6 pairs of angled lateral veins constructed from typography
        isVein = true;
        if (rng() < 0.40) {
          u = 0.04 + rng() * 0.93;
          v = (rng() - 0.5) * 0.09;
        } else {
          const veinIdx = 1 + Math.floor(rng() * 6);
          const veinU = veinIdx * 0.14;
          const veinSide = rng() < 0.5 ? -1 : 1;
          const reach = 0.05 + rng() * 0.92;
          u = clamp01(veinU + reach * 0.16);
          v = veinSide * reach * 0.94;
        }
      } else {
        // Leaf blade fill
        u = 0.06 + rng() * 0.90;
        v = (rng() - 0.5) * 1.78;
      }

      const budRight = new THREE.Vector3();
      const budUp = new THREE.Vector3();
      const targetRight = new THREE.Vector3();
      const targetUp = new THREE.Vector3();

      const isVeinOrEdge = isVein || isEdge;
      const { rect } = pickGlyph(glyphAtlas.stemTokens);
      const h = ((isVeinOrEdge ? 0.024 : 0.030) + rng() * 0.020) * 1.35;
      const w = h * rect.aspect;

      evalLeafFrame(side, u, v, 0.05, tmpPosBud, tmpTu, tmpTv, tmpN);
      const leafReadDirBud = side < 0 ? tmpTu.clone().negate() : tmpTu.clone();
      const leafUpDirBud = tmpTv.clone().negate();
      makeBasis(leafUpDirBud, leafReadDirBud, (rng() - 0.5) * 0.35, w * 0.25, h * 0.25, budRight, budUp);

      evalLeafFrame(side, u, v, 1.0, tmpPosOpen, tmpTu, tmpTv, tmpN);
      // Orient glyph cleanly along leaf veins or serrated edge
      const leafReadDir = side < 0 ? tmpTu.clone().negate() : tmpTu.clone();
      const leafUpDir = tmpTv.clone().negate();
      const veinAngle = isVein ? side * (v >= 0 ? 0.45 : -0.45) : (rng() - 0.5) * 0.25;
      makeBasis(leafUpDir, leafReadDir, veinAngle, w, h, targetRight, targetUp);

      const col = greenDeep.clone()
        .lerp(greenMid, 0.28 + u * 0.50)
        .lerp(greenBright, isVeinOrEdge ? 0.55 + rng() * 0.4 : 0.1 + rng() * 0.24);

      glyphs.push({
        cloudPos: leafOrigin.clone(),
        budPos: leafOrigin.clone(),
        budRight,
        budUp,
        targetPos: tmpPosOpen.clone(),
        targetRight,
        targetUp,
        rect,
        color: col,
        kind: 3,
        delay: clamp01((side < 0 ? 0.0 : 0.14) + u * 0.65),
        seed: rng(),
        opacity: isVeinOrEdge ? 0.98 : 0.86 + rng() * 0.12,
      });
    }

    // Readable curved expressions embedded on each leaf blade (~35% larger)
    const leafSlots = [
      { uCenter: 0.40, maxSpanU: 0.48, v: 0.40, h: 0.048 * 1.35 },
      { uCenter: 0.44, maxSpanU: 0.48, v: -0.40, h: 0.048 * 1.35 },
      { uCenter: 0.70, maxSpanU: 0.44, v: 0.22, h: 0.044 * 1.35 },
      { uCenter: 0.73, maxSpanU: 0.42, v: -0.22, h: 0.044 * 1.35 },
    ];
    for (const ls of leafSlots) {
      const phraseIndex = (phraseCursor++) % PHRASES.length;
      const phrase = PHRASES[phraseIndex];
      const metric = phraseAtlas.phraseMetrics[phraseIndex];
      const leafLen = side < 0 ? 0.96 : 0.88;
      let h = ls.h;
      let spanU = (h * metric.aspect) / leafLen;
      if (spanU > ls.maxSpanU) {
        spanU = ls.maxSpanU;
        h = (spanU * leafLen) / metric.aspect;
      }
      const uA = clamp01(ls.uCenter - spanU * 0.5);
      const uB = clamp01(ls.uCenter + spanU * 0.5);
      const segs = 6;
      const budCurve = [];
      const targetCurve = [];

      for (let c = 0; c <= segs; c++) {
        const f = c / segs;
        const uu = side < 0
          ? THREE.MathUtils.lerp(uB, uA, f) // keep left-to-right readability on left leaf
          : THREE.MathUtils.lerp(uA, uB, f);
        evalLeafFrame(side, uu, ls.v, 1.0, _pA, _tu, _tv, _nrm);
        const upVec = _tv.clone().multiplyScalar(-h * 0.5);
        const nrmDir = new THREE.Vector3(0, 0.78, 0.62).normalize();
        budCurve.push({ pos: leafOrigin.clone(), up: upVec.clone().multiplyScalar(0.25), normal: nrmDir.clone() });
        targetCurve.push({
          pos: _pA.clone().addScaledVector(nrmDir, 0.008),
          up: upVec,
          normal: nrmDir,
        });
      }

      phrases.push({
        id: phrases.length,
        phrase,
        phraseIndex,
        metric,
        cloudPos: leafOrigin.clone(),
        budCurve,
        targetCurve,
        color: greenBright.clone().lerp(new THREE.Color('#5ad694'), 0.45),
        kind: 3,
        delay: clamp01((side < 0 ? 0.05 : 0.18) + uA * 0.5),
        seed: rng(),
        opacity: 0.99,
      });
    }
  }

  return { glyphs, phrases };
}

// --- Three.js Mesh Builders ---

export function createGlyphInstancedMesh(glyphs, glyphAtlas) {
  const baseGeo = new THREE.PlaneGeometry(1, 1);
  const instGeo = new THREE.InstancedBufferGeometry();
  instGeo.index = baseGeo.index;
  instGeo.attributes.position = baseGeo.attributes.position;
  instGeo.attributes.uv = baseGeo.attributes.uv;

  const count = glyphs.length;
  const aCloudPos = new Float32Array(count * 3);
  const aBudPos = new Float32Array(count * 3);
  const aBudRight = new Float32Array(count * 3);
  const aBudUp = new Float32Array(count * 3);
  const aTargetPos = new Float32Array(count * 3);
  const aTargetRight = new Float32Array(count * 3);
  const aTargetUp = new Float32Array(count * 3);
  const aUvRect = new Float32Array(count * 4);
  const aColor = new Float32Array(count * 3);
  const aTiming = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const g = glyphs[i];
    const k3 = i * 3;
    const k4 = i * 4;

    aCloudPos[k3] = g.cloudPos.x; aCloudPos[k3 + 1] = g.cloudPos.y; aCloudPos[k3 + 2] = g.cloudPos.z;
    aBudPos[k3] = g.budPos.x; aBudPos[k3 + 1] = g.budPos.y; aBudPos[k3 + 2] = g.budPos.z;
    aBudRight[k3] = g.budRight.x; aBudRight[k3 + 1] = g.budRight.y; aBudRight[k3 + 2] = g.budRight.z;
    aBudUp[k3] = g.budUp.x; aBudUp[k3 + 1] = g.budUp.y; aBudUp[k3 + 2] = g.budUp.z;

    aTargetPos[k3] = g.targetPos.x; aTargetPos[k3 + 1] = g.targetPos.y; aTargetPos[k3 + 2] = g.targetPos.z;
    aTargetRight[k3] = g.targetRight.x; aTargetRight[k3 + 1] = g.targetRight.y; aTargetRight[k3 + 2] = g.targetRight.z;
    aTargetUp[k3] = g.targetUp.x; aTargetUp[k3 + 1] = g.targetUp.y; aTargetUp[k3 + 2] = g.targetUp.z;

    aUvRect[k4] = g.rect.u0; aUvRect[k4 + 1] = g.rect.v0; aUvRect[k4 + 2] = g.rect.u1; aUvRect[k4 + 3] = g.rect.v1;
    aColor[k3] = g.color.r; aColor[k3 + 1] = g.color.g; aColor[k3 + 2] = g.color.b;
    aTiming[k4] = g.kind; aTiming[k4 + 1] = g.delay; aTiming[k4 + 2] = g.seed; aTiming[k4 + 3] = g.opacity;
  }

  const setInstAttr = (name, arr, size) => {
    const attr = new THREE.InstancedBufferAttribute(arr, size);
    instGeo.setAttribute(name, attr);
  };
  setInstAttr('aCloudPos', aCloudPos, 3);
  setInstAttr('aBudPos', aBudPos, 3);
  setInstAttr('aBudRight', aBudRight, 3);
  setInstAttr('aBudUp', aBudUp, 3);
  setInstAttr('aTargetPos', aTargetPos, 3);
  setInstAttr('aTargetRight', aTargetRight, 3);
  setInstAttr('aTargetUp', aTargetUp, 3);
  setInstAttr('aUvRect', aUvRect, 4);
  setInstAttr('aColor', aColor, 3);
  setInstAttr('aTiming', aTiming, 4);
  instGeo.instanceCount = count;

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    uniforms: {
      uAtlas: { value: glyphAtlas.texture },
      uTime: { value: 0 },
      uBudGather: { value: 0 },
      uStemGrow: { value: 0 },
      uLeafGrow: { value: 0 },
      uBloom: { value: 0 },
      uDimFactor: { value: 1.0 },
    },
    vertexShader: `
      attribute vec3 aCloudPos;
      attribute vec3 aBudPos;
      attribute vec3 aBudRight;
      attribute vec3 aBudUp;
      attribute vec3 aTargetPos;
      attribute vec3 aTargetRight;
      attribute vec3 aTargetUp;
      attribute vec4 aUvRect;
      attribute vec3 aColor;
      attribute vec4 aTiming;

      uniform float uTime;
      uniform float uBudGather;
      uniform float uStemGrow;
      uniform float uLeafGrow;
      uniform float uBloom;

      varying vec2 vUv;
      varying vec3 vColor;
      varying vec3 vNormal;
      varying float vAlpha;

      float easeSmooth(float x) {
        float t = clamp(x, 0.0, 1.0);
        return t * t * (3.0 - 2.0 * t);
      }

      void main() {
        float kind = aTiming.x;
        float delay = aTiming.y;
        float seed = aTiming.z;
        float opScale = aTiming.w;

        vec3 center = aBudPos;
        vec3 right = aBudRight;
        vec3 up = aBudUp;
        float alpha = 0.0;

        if (kind < 0.5) {
          float g = easeSmooth((uBudGather - delay * 0.35) / 0.65);
          float b = easeSmooth(uBloom);
          center = mix(aCloudPos, mix(aBudPos, aTargetPos, b), g);
          float scale = 0.45 + 0.55 * g;
          right = mix(aBudRight, aTargetRight, b) * scale;
          up = mix(aBudUp, aTargetUp, b) * scale;
          alpha = (0.14 + 0.86 * g) * opScale;
        } else if (kind < 1.5) {
          float g = easeSmooth((uBudGather - delay * 0.32) / 0.68);
          float b = easeSmooth((uBloom - delay * 0.42) / 0.58);
          center = mix(aCloudPos, mix(aBudPos, aTargetPos, b), g);
          float scale = 0.42 + 0.58 * g;
          right = mix(aBudRight, aTargetRight, b) * scale;
          up = mix(aBudUp, aTargetUp, b) * scale;
          alpha = (0.12 + 0.88 * g) * opScale;
        } else if (kind < 2.5) {
          float s = easeSmooth((uStemGrow - delay * 0.68) / 0.32);
          center = mix(aBudPos, aTargetPos, s);
          right = mix(aBudRight, aTargetRight, s);
          up = mix(aBudUp, aTargetUp, s);
          alpha = s * opScale;
        } else {
          float l = easeSmooth((uLeafGrow - delay * 0.54) / 0.46);
          center = mix(aBudPos, aTargetPos, l);
          right = mix(aBudRight, aTargetRight, l);
          up = mix(aBudUp, aTargetUp, l);
          alpha = l * opScale;
        }

        // Subtle organic shimmer without blurring petal edges
        float wave = sin(uTime * 0.95 + seed * 6.2831 + center.y * 2.0) * 0.0022;
        vec3 n = cross(right, up);
        float nLen = length(n);
        vec3 unitN = nLen > 1e-6 ? n / nLen : vec3(0.0, 0.0, 1.0);
        center += unitN * wave;

        vec3 localPos = center + right * position.x + up * position.y;
        vNormal = normalize(normalMatrix * unitN);
        vUv = mix(aUvRect.xy, aUvRect.zw, uv);
        vColor = aColor;
        vAlpha = alpha;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(localPos, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uAtlas;
      uniform float uDimFactor;

      varying vec2 vUv;
      varying vec3 vColor;
      varying vec3 vNormal;
      varying float vAlpha;

      void main() {
        float rawMask = texture2D(uAtlas, vUv, -0.45).a;
        float mask = smoothstep(0.14, 0.58, rawMask);
        float a = mask * vAlpha;
        if (a < 0.18) discard;

        vec3 n = gl_FrontFacing ? normalize(vNormal) : -normalize(vNormal);
        vec3 keyLight = normalize(vec3(0.45, 0.72, 0.85));
        vec3 rimLight = normalize(vec3(-0.6, 0.25, -0.55));
        float diff = max(0.0, dot(n, keyLight)) * 0.36 + max(0.0, dot(n, rimLight)) * 0.14;
        vec3 shaded = vColor * (0.82 + diff) * uDimFactor;

        gl_FragColor = vec4(shaded, clamp(a, 0.0, 1.0));
      }
    `,
  });

  const mesh = new THREE.Mesh(instGeo, material);
  mesh.frustumCulled = false;
  return { mesh, material, geometry: instGeo };
}

export function createPhraseMesh(phrases, phraseAtlas) {
  const segs = 6;
  const vertsPerPhrase = (segs + 1) * 2; // 14
  const idxPerPhrase = segs * 6; // 36
  const totalVerts = phrases.length * vertsPerPhrase;
  const totalIdx = phrases.length * idxPerPhrase;

  const position = new Float32Array(totalVerts * 3);
  const aCloudPos = new Float32Array(totalVerts * 3);
  const aBudPos = new Float32Array(totalVerts * 3);
  const aBudNormal = new Float32Array(totalVerts * 3);
  const aTargetNormal = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const aColor = new Float32Array(totalVerts * 3);
  const aTiming = new Float32Array(totalVerts * 4);
  const aPhraseId = new Float32Array(totalVerts);
  const indices = new Uint32Array(totalIdx);

  const hitRecords = [];

  for (let pIdx = 0; pIdx < phrases.length; pIdx++) {
    const p = phrases[pIdx];
    const vBase = pIdx * vertsPerPhrase;
    const iBase = pIdx * idxPerPhrase;
    const { u0, u1, v0, v1 } = p.metric;

    const hitBudVerts = [];
    const hitTargetVerts = [];

    for (let s = 0; s <= segs; s++) {
      const f = s / segs;
      const bPt = p.budCurve[s];
      const tPt = p.targetCurve[s];

      for (let row = 0; row < 2; row++) {
        const sign = row === 0 ? -1 : 1;
        const vIdx = vBase + s * 2 + row;
        const k3 = vIdx * 3;
        const k2 = vIdx * 2;
        const k4 = vIdx * 4;

        const bx = bPt.pos.x + bPt.up.x * sign;
        const by = bPt.pos.y + bPt.up.y * sign;
        const bz = bPt.pos.z + bPt.up.z * sign;

        const tx = tPt.pos.x + tPt.up.x * sign;
        const ty = tPt.pos.y + tPt.up.y * sign;
        const tz = tPt.pos.z + tPt.up.z * sign;

        position[k3] = tx; position[k3 + 1] = ty; position[k3 + 2] = tz;
        aBudPos[k3] = bx; aBudPos[k3 + 1] = by; aBudPos[k3 + 2] = bz;
        aCloudPos[k3] = p.cloudPos.x + (tx - tPt.pos.x) * 0.4;
        aCloudPos[k3 + 1] = p.cloudPos.y + (ty - tPt.pos.y) * 0.4;
        aCloudPos[k3 + 2] = p.cloudPos.z + (tz - tPt.pos.z) * 0.4;

        aBudNormal[k3] = bPt.normal.x; aBudNormal[k3 + 1] = bPt.normal.y; aBudNormal[k3 + 2] = bPt.normal.z;
        aTargetNormal[k3] = tPt.normal.x; aTargetNormal[k3 + 1] = tPt.normal.y; aTargetNormal[k3 + 2] = tPt.normal.z;

        uv[k2] = THREE.MathUtils.lerp(u0, u1, f);
        uv[k2 + 1] = row === 0 ? v0 : v1;

        aColor[k3] = p.color.r; aColor[k3 + 1] = p.color.g; aColor[k3 + 2] = p.color.b;
        aTiming[k4] = p.kind; aTiming[k4 + 1] = p.delay; aTiming[k4 + 2] = p.seed; aTiming[k4 + 3] = p.opacity;
        aPhraseId[vIdx] = p.id;

        hitBudVerts.push(new THREE.Vector3(bx, by, bz));
        hitTargetVerts.push(new THREE.Vector3(tx, ty, tz));
      }

      if (s < segs) {
        const a = vBase + s * 2;
        const b = vBase + s * 2 + 1;
        const c = vBase + (s + 1) * 2;
        const d = vBase + (s + 1) * 2 + 1;
        const o = iBase + s * 6;
        indices[o] = a; indices[o + 1] = c; indices[o + 2] = b;
        indices[o + 3] = b; indices[o + 4] = c; indices[o + 5] = d;
      }
    }

    hitRecords.push({
      id: p.id,
      phrase: p.phrase,
      kind: p.kind,
      delay: p.delay,
      cloudPos: p.cloudPos,
      budVerts: hitBudVerts,
      targetVerts: hitTargetVerts,
    });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aCloudPos', new THREE.BufferAttribute(aCloudPos, 3));
  geometry.setAttribute('aBudPos', new THREE.BufferAttribute(aBudPos, 3));
  geometry.setAttribute('aBudNormal', new THREE.BufferAttribute(aBudNormal, 3));
  geometry.setAttribute('aTargetNormal', new THREE.BufferAttribute(aTargetNormal, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(aColor, 3));
  geometry.setAttribute('aTiming', new THREE.BufferAttribute(aTiming, 4));
  geometry.setAttribute('aPhraseId', new THREE.BufferAttribute(aPhraseId, 1));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    uniforms: {
      uAtlas: { value: phraseAtlas.texture },
      uTime: { value: 0 },
      uBudGather: { value: 0 },
      uStemGrow: { value: 0 },
      uLeafGrow: { value: 0 },
      uBloom: { value: 0 },
      uSelectedId: { value: -1 },
      uHoveredId: { value: -1 },
    },
    vertexShader: `
      attribute vec3 aCloudPos;
      attribute vec3 aBudPos;
      attribute vec3 aBudNormal;
      attribute vec3 aTargetNormal;
      attribute vec3 aColor;
      attribute vec4 aTiming;
      attribute float aPhraseId;

      uniform float uTime;
      uniform float uBudGather;
      uniform float uStemGrow;
      uniform float uLeafGrow;
      uniform float uBloom;
      uniform float uSelectedId;
      uniform float uHoveredId;

      varying vec2 vUv;
      varying vec3 vColor;
      varying vec3 vNormal;
      varying float vAlpha;
      varying float vHighlight;

      float easeSmooth(float x) {
        float t = clamp(x, 0.0, 1.0);
        return t * t * (3.0 - 2.0 * t);
      }

      void main() {
        float kind = aTiming.x;
        float delay = aTiming.y;
        float seed = aTiming.z;
        float opScale = aTiming.w;

        vec3 pos = position;
        vec3 nrm = aTargetNormal;
        float alpha = 0.0;

        if (kind < 1.5) {
          float g = easeSmooth((uBudGather - delay * 0.32) / 0.68);
          float b = easeSmooth((uBloom - delay * 0.42) / 0.58);
          pos = mix(aCloudPos, mix(aBudPos, position, b), g);
          vec3 nMix = mix(aBudNormal, aTargetNormal, b);
          nrm = length(nMix) > 1e-5 ? normalize(nMix) : aTargetNormal;
          alpha = (0.1 + 0.9 * g) * opScale;
        } else if (kind < 2.5) {
          float s = easeSmooth((uStemGrow - delay * 0.68) / 0.32);
          pos = mix(aBudPos, position, s);
          nrm = aTargetNormal;
          alpha = s * opScale;
        } else {
          float l = easeSmooth((uLeafGrow - delay * 0.54) / 0.46);
          pos = mix(aBudPos, position, l);
          nrm = aTargetNormal;
          alpha = l * opScale;
        }

        bool isSelected = abs(aPhraseId - uSelectedId) < 0.25;
        bool isHovered = abs(aPhraseId - uHoveredId) < 0.25;

        float lift = isSelected ? 0.024 : (isHovered ? 0.012 : 0.0);
        float wave = sin(uTime * 0.95 + seed * 6.2831 + pos.y * 2.0) * 0.0022;
        pos += nrm * (lift + wave);

        vUv = uv;
        vNormal = normalize(normalMatrix * nrm);
        vColor = aColor;
        vAlpha = alpha;
        vHighlight = isSelected ? 2.0 : (isHovered ? 1.0 : (uSelectedId >= 0.0 ? -1.0 : 0.0));

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uAtlas;
      uniform float uTime;

      varying vec2 vUv;
      varying vec3 vColor;
      varying vec3 vNormal;
      varying float vAlpha;
      varying float vHighlight;

      void main() {
        float rawMask = texture2D(uAtlas, vUv, -0.45).a;
        float mask = smoothstep(0.12, 0.54, rawMask);
        float a = mask * vAlpha;
        if (a < 0.16) discard;

        vec3 n = gl_FrontFacing ? normalize(vNormal) : -normalize(vNormal);
        vec3 keyLight = normalize(vec3(0.45, 0.72, 0.85));
        float diff = max(0.0, dot(n, keyLight)) * 0.28;
        vec3 col = vColor * (0.90 + diff);

        if (vHighlight > 1.5) {
          float pulse = 0.5 + 0.5 * sin(uTime * 3.2);
          col = mix(col, vec3(1.0, 0.94, 0.76), 0.9) * (1.15 + 0.12 * pulse);
          a = min(1.0, a * 1.18);
        } else if (vHighlight > 0.5) {
          col = mix(col, vec3(1.0, 0.90, 0.95), 0.72) * 1.1;
        } else if (vHighlight < -0.5) {
          col *= 0.82;
        }

        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  return { mesh, material, geometry, hitRecords, segs };
}

// --- Exact Animated Phrase Raycaster ---

const _invMatrix = new THREE.Matrix4();
const _localRay = new THREE.Ray();
const _triA = new THREE.Vector3();
const _triB = new THREE.Vector3();
const _triC = new THREE.Vector3();
const _hitPt = new THREE.Vector3();
const _sphere = new THREE.Sphere();
const _center = new THREE.Vector3();
const _curVerts = Array.from({ length: 14 }, () => new THREE.Vector3());

export function raycastAnimatedPhrases(worldRay, roseGroup, phraseData, animState) {
  const { hitRecords, segs } = phraseData;
  const { budGather, stemGrow, leafGrow, bloom } = animState;

  roseGroup.updateMatrixWorld();
  _invMatrix.copy(roseGroup.matrixWorld).invert();
  _localRay.copy(worldRay).applyMatrix4(_invMatrix);

  let bestDist = Infinity;
  let bestHit = null;

  for (let i = 0; i < hitRecords.length; i++) {
    const rec = hitRecords[i];
    let pA = 1;
    let pB = 1;
    let visible = 0;

    if (rec.kind < 1.5) {
      pA = smoothstep(0, 1, (budGather - rec.delay * 0.32) / 0.68);
      pB = smoothstep(0, 1, (bloom - rec.delay * 0.42) / 0.58);
      visible = 0.1 + 0.9 * pA;
    } else if (rec.kind < 2.5) {
      pA = smoothstep(0, 1, (stemGrow - rec.delay * 0.68) / 0.32);
      visible = pA;
    } else {
      pA = smoothstep(0, 1, (leafGrow - rec.delay * 0.54) / 0.46);
      visible = pA;
    }

    if (visible < 0.35) continue;

    // Evaluate bounding sphere quickly via endpoints
    const bFirst = rec.budVerts[0];
    const tFirst = rec.targetVerts[0];
    const bLast = rec.budVerts[rec.budVerts.length - 1];
    const tLast = rec.targetVerts[rec.targetVerts.length - 1];

    const interp = (out, budV, tgtV) => {
      if (rec.kind < 1.5) {
        out.copy(budV).lerp(tgtV, pB);
        out.lerpVectors(rec.cloudPos, out, pA);
      } else {
        out.copy(budV).lerp(tgtV, pA);
      }
      return out;
    };

    interp(_triA, bFirst, tFirst);
    interp(_triB, bLast, tLast);
    _center.addVectors(_triA, _triB).multiplyScalar(0.5);
    const radius = _triA.distanceTo(_triB) * 0.6 + 0.045;
    _sphere.set(_center, radius);

    if (!_localRay.intersectsSphere(_sphere)) continue;

    for (let v = 0; v < rec.budVerts.length; v++) {
      interp(_curVerts[v], rec.budVerts[v], rec.targetVerts[v]);
    }

    for (let s = 0; s < segs; s++) {
      const a = _curVerts[s * 2];
      const b = _curVerts[s * 2 + 1];
      const c = _curVerts[(s + 1) * 2];
      const d = _curVerts[(s + 1) * 2 + 1];

      if (_localRay.intersectTriangle(a, c, b, false, _hitPt)) {
        const dist = _localRay.origin.distanceTo(_hitPt);
        if (dist < bestDist) {
          bestDist = dist;
          bestHit = { id: rec.id, phrase: rec.phrase };
        }
      }
      if (_localRay.intersectTriangle(b, c, d, false, _hitPt)) {
        const dist = _localRay.origin.distanceTo(_hitPt);
        if (dist < bestDist) {
          bestDist = dist;
          bestHit = { id: rec.id, phrase: rec.phrase };
        }
      }
    }
  }

  return bestHit;
}
