// Pure-ESM ISO/IEC 18004 QR Code Generator (Byte mode, Error Correction Level M, Versions 1–10)
// Zero external dependencies; renders crisp scannable SVG and Canvas PNGs offline & online.

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecLen) {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Uint8Array(data.length + ecLen);
  res.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor === 0) continue;
    for (let j = 0; j < gen.length; j++) {
      res[i + j] ^= gfMul(gen[j], factor);
    }
  }
  return res.slice(data.length);
}

// Level M capacity & RS block specs for Versions 1..10: [version, totalDataBytes, ecPerBlock, blocks]
const QR_VER_M = [
  null,
  { v: 1, data: 16, ec: 10, g1: [1, 16], g2: [0, 0], align: [] },
  { v: 2, data: 28, ec: 16, g1: [1, 28], g2: [0, 0], align: [6, 18] },
  { v: 3, data: 44, ec: 26, g1: [1, 44], g2: [0, 0], align: [6, 22] },
  { v: 4, data: 64, ec: 18, g1: [2, 32], g2: [0, 0], align: [6, 26] },
  { v: 5, data: 86, ec: 24, g1: [2, 43], g2: [0, 0], align: [6, 30] },
  { v: 6, data: 108, ec: 16, g1: [4, 27], g2: [0, 0], align: [6, 34] },
  { v: 7, data: 124, ec: 18, g1: [4, 31], g2: [0, 0], align: [6, 22, 38] },
  { v: 8, data: 154, ec: 22, g1: [2, 38], g2: [2, 39], align: [6, 24, 42] },
  { v: 9, data: 182, ec: 22, g1: [3, 36], g2: [2, 37], align: [6, 26, 46] },
  { v: 10, data: 216, ec: 26, g1: [4, 43], g2: [1, 44], align: [6, 28, 50] },
];

// Precomputed 15-bit format strings for ECC Level M (00) and masks 0..7
const FORMAT_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
];

// Precomputed 18-bit version info for Versions 7..10
const VERSION_INFO = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

function encodeBytePayload(text) {
  const bytes = new TextEncoder().encode(String(text || "https://giglet.site"));
  const spec = QR_VER_M.slice(1).find((s) => {
    const countBits = s.v <= 9 ? 8 : 16;
    const neededBits = 4 + countBits + bytes.length * 8;
    return Math.ceil(neededBits / 8) <= s.data;
  }) || QR_VER_M[10];

  const countBits = spec.v <= 9 ? 8 : 16;
  const maxBytes = spec.data - (spec.v <= 9 ? 2 : 3);
  const payload = bytes.slice(0, maxBytes);

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(payload.length, countBits);
  for (const b of payload) pushBits(b, 8);

  const totalDataBits = spec.data * 8;
  const termLen = Math.min(4, totalDataBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    codewords.push(byte);
  }
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (codewords.length < spec.data) {
    codewords.push(padBytes[pi++ % 2]);
  }

  // Split into RS blocks & interleave
  const blocks = [];
  let offset = 0;
  for (const [cnt, dLen] of [spec.g1, spec.g2]) {
    for (let i = 0; i < cnt; i++) {
      const slice = Uint8Array.from(codewords.slice(offset, offset + dLen));
      offset += dLen;
      blocks.push({ d: slice, e: rsComputeEc(slice, spec.ec) });
    }
  }

  const out = [];
  const maxD = Math.max(...blocks.map((b) => b.d.length));
  for (let i = 0; i < maxD; i++) {
    for (const b of blocks) if (i < b.d.length) out.push(b.d[i]);
  }
  for (let i = 0; i < spec.ec; i++) {
    for (const b of blocks) out.push(b.e[i]);
  }

  return { spec, codewords: out };
}

function buildBaseMatrix(spec) {
  const size = 21 + 4 * (spec.v - 1);
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  const setFixed = (r, c, val) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r][c] = val ? 1 : 0;
    reserved[r][c] = 1;
  };

  const placeFinder = (tr, tc) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = tr + r;
        const cc = tc + c;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark =
          inOuter &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setFixed(rr, cc, dark);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Alignment patterns
  const pts = spec.align;
  for (const ar of pts) {
    for (const ac of pts) {
      if (reserved[ar][ac]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setFixed(ar + dr, ac + dc, dark);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!reserved[6][i]) setFixed(6, i, i % 2 === 0);
    if (!reserved[i][6]) setFixed(i, 6, i % 2 === 0);
  }

  // Dark module
  setFixed(4 * spec.v + 9, 8, 1);

  // Reserve format info slots
  for (let i = 0; i <= 8; i++) {
    if (!reserved[8][i]) reserved[8][i] = 1;
    if (!reserved[i][8]) reserved[i][8] = 1;
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = 1;
    if (i < 7) reserved[size - 1 - i][8] = 1;
  }

  // Version info for v >= 7
  if (spec.v >= 7 && VERSION_INFO[spec.v]) {
    const vBits = VERSION_INFO[spec.v];
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >>> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFixed(a, b, bit);
      setFixed(b, a, bit);
    }
  }

  return { size, grid, reserved };
}

function applyMaskAndFormat(base, codewords, maskId) {
  const { size, grid, reserved } = base;
  const out = grid.map((row) => Int8Array.from(row));

  const maskFn = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_r, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ][maskId];

  // Fill data bits in zig-zag order
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let up = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = up ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (reserved[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        out[r][c] = maskFn(r, c) ? bit ^ 1 : bit;
      }
    }
    up = !up;
  }

  // Write format info
  const fmt = FORMAT_M[maskId];
  for (let i = 0; i < 15; i++) {
    const bit = (fmt >>> i) & 1;
    // Vertical
    if (i < 6) out[i][8] = bit;
    else if (i < 8) out[i + 1][8] = bit;
    else out[size - 15 + i][8] = bit;
    // Horizontal
    if (i < 8) out[8][size - 1 - i] = bit;
    else if (i < 9) out[8][7] = bit;
    else out[8][14 - i] = bit;
  }

  return out;
}

function penaltyScore(m) {
  const n = m.length;
  let score = 0;
  for (let r = 0; r < n; r++) {
    let run = 1;
    for (let c = 1; c < n; c++) {
      if (m[r][c] === m[r][c - 1]) run++;
      else {
        if (run >= 5) score += run - 2;
        run = 1;
      }
    }
    if (run >= 5) score += run - 2;
  }
  for (let c = 0; c < n; c++) {
    let run = 1;
    for (let r = 1; r < n; r++) {
      if (m[r][c] === m[r - 1][c]) run++;
      else {
        if (run >= 5) score += run - 2;
        run = 1;
      }
    }
    if (run >= 5) score += run - 2;
  }
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const s = m[r][c] + m[r][c + 1] + m[r + 1][c] + m[r + 1][c + 1];
      if (s === 0 || s === 4) score += 3;
    }
  }
  let dark = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) dark++;
  const pct = (dark * 100) / (n * n);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export function encodeQrMatrix(text) {
  const { spec, codewords } = encodeBytePayload(text);
  const base = buildBaseMatrix(spec);
  let best = null;
  let bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    const candidate = applyMaskAndFormat(base, codewords, m);
    const s = penaltyScore(candidate);
    if (s < bestScore) {
      bestScore = s;
      best = candidate;
    }
  }
  return best.map((row) => Array.from(row));
}

export function renderQrSvg(text, opts = {}) {
  const matrix = encodeQrMatrix(text);
  const n = matrix.length;
  const quiet = Number.isFinite(opts.quiet) ? opts.quiet : 3;
  const vb = n + quiet * 2;
  const dark = opts.dark || "#152C14";
  const light = opts.light || "#FFFFFF";
  const size = Number(opts.size || 200);

  let d = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) d += `M${c + quiet},${r + quiet}h1v1h-1z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="QR code for ${String(text || "").replace(/"/g, "&quot;")}"><rect width="${vb}" height="${vb}" rx="2" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
}

export function drawQrToCanvas(canvas, text, opts = {}) {
  if (!canvas) return;
  const matrix = encodeQrMatrix(text);
  const n = matrix.length;
  const quiet = Number.isFinite(opts.quiet) ? opts.quiet : 4;
  const px = Number(opts.size || 560);
  const cell = px / (n + quiet * 2);
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = opts.light || "#FFFFFF";
  ctx.fillRect(0, 0, px, px);
  ctx.fillStyle = opts.dark || "#152C14";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        const x0 = Math.floor((c + quiet) * cell);
        const y0 = Math.floor((r + quiet) * cell);
        const x1 = Math.ceil((c + quiet + 1) * cell);
        const y1 = Math.ceil((r + quiet + 1) * cell);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
    }
  }
}
