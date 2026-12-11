/**
 * Zero-Dependency Offline QR Code SVG Encoder (ISO/IEC 18004, Byte Mode, ECC Level L, Versions 1–10)
 * Generates crisp, high-contrast scannable SVG QR codes for classroom smartboard sharing.
 */

// GF(256) with primitive polynomial 0x11d (x^8 + x^4 + x^3 + x^2 + 1)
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

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < ecLen - 1; j++) rem[j] = rem[j + 1];
    rem[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

// Version 1..10 (ECC Level L): [version, totalDataCodewords, ecPerBlock, blocksG1, dataG1, blocksG2, dataG2, alignCenters]
const VERSIONS_L = [
  [1, 19, 7, 1, 19, 0, 0, []],
  [2, 34, 10, 1, 34, 0, 0, [6, 18]],
  [3, 55, 15, 1, 55, 0, 0, [6, 22]],
  [4, 80, 20, 1, 80, 0, 0, [6, 26]],
  [5, 108, 26, 1, 108, 0, 0, [6, 30]],
  [6, 136, 18, 2, 68, 0, 0, [6, 34]],
  [7, 156, 20, 2, 78, 0, 0, [6, 22, 38]],
  [8, 194, 24, 2, 97, 0, 0, [6, 24, 42]],
  [9, 232, 30, 2, 116, 0, 0, [6, 26, 46]],
  [10, 274, 18, 2, 68, 2, 69, [6, 28, 50]]
];

function bchFormatInfo(formatBits) {
  let d = formatBits << 10;
  for (let i = 4; i >= 0; i--) {
    if (d & (1 << (i + 10))) d ^= 0x537 << i;
  }
  return ((formatBits << 10) | d) ^ 0x5412;
}

function bchVersionInfo(ver) {
  let d = ver << 12;
  for (let i = 5; i >= 0; i--) {
    if (d & (1 << (i + 12))) d ^= 0x1f25 << i;
  }
  return (ver << 12) | d;
}

export const MAX_QR_BYTES = 271;

export function encodeQRMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(String(text || '')));
  // Choose smallest version (1..10) that fits Byte mode header + bytes
  let spec = null;
  for (const v of VERSIONS_L) {
    const countBits = v[0] <= 9 ? 8 : 16;
    const neededBits = 4 + countBits + bytes.length * 8;
    if (neededBits <= v[1] * 8) {
      spec = v;
      break;
    }
  }
  if (!spec) throw new RangeError(`QR payload exceeds ${MAX_QR_BYTES} bytes`);

  const [ver, totalData, ecPerBlock, b1, d1, b2, d2, align] = spec;
  const size = ver * 4 + 17;

  // Build bit stream: Mode 0100 (Byte) + char count + payload + terminator + pad bytes
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, ver <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = totalData * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    dataCw.push(val);
  }
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (dataCw.length < totalData) {
    dataCw.push(padBytes[pi % 2]);
    pi++;
  }

  // Split into RS blocks & interleave
  const dataBlocks = [];
  const ecBlocks = [];
  let off = 0;
  for (let i = 0; i < b1; i++) {
    const blk = dataCw.slice(off, off + d1);
    off += d1;
    dataBlocks.push(blk);
    ecBlocks.push(rsEncode(blk, ecPerBlock));
  }
  for (let i = 0; i < b2; i++) {
    const blk = dataCw.slice(off, off + d2);
    off += d2;
    dataBlocks.push(blk);
    ecBlocks.push(rsEncode(blk, ecPerBlock));
  }

  const finalCw = [];
  const maxDataLen = Math.max(d1, d2);
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) if (i < blk.length) finalCw.push(blk[i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const ec of ecBlocks) finalCw.push(ec[i]);
  }

  // Matrix: 0 = light, 1 = dark; isFunc tracks reserved function modules
  const mod = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
  const setFunc = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      mod[r][c] = val ? 1 : 0;
      isFunc[r][c] = 1;
    }
  };

  // Finder patterns + separators
  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark = inOuter && (
          dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
        );
        setFunc(r, c, dark ? 1 : 0);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, (i % 2) === 0 ? 1 : 0);
    setFunc(i, 6, (i % 2) === 0 ? 1 : 0);
  }

  // Alignment patterns
  const lastCenter = align.at(-1);
  for (const r of align) {
    for (const c of align) {
      if ((r === 6 && c === 6) || (r === 6 && c === lastCenter) || (r === lastCenter && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(r + dr, c + dc, dark ? 1 : 0);
        }
      }
    }
  }

  // Write and reserve both copies of the format information for ECC L and mask 0.
  const format = bchFormatInfo(0b01000);
  const formatBit = i => (format >> i) & 1;
  for (let i = 0; i < 6; i++) setFunc(i, 8, formatBit(i));
  setFunc(7, 8, formatBit(6));
  setFunc(8, 8, formatBit(7));
  setFunc(8, 7, formatBit(8));
  for (let i = 9; i < 15; i++) setFunc(8, 14 - i, formatBit(i));
  for (let i = 0; i < 8; i++) setFunc(8, size - 1 - i, formatBit(i));
  for (let i = 8; i < 15; i++) setFunc(size - 15 + i, 8, formatBit(i));
  setFunc(size - 8, 8, 1);

  // Version info for v >= 7
  if (ver >= 7) {
    const vInfo = bchVersionInfo(ver);
    for (let i = 0; i < 18; i++) {
      const bit = (vInfo >> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Place data bits in upward/downward 2-column zig-zag with Mask 0: (r + c) % 2 === 0
  let bitIdx = 0;
  const totalBits = finalCw.length * 8;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (isFunc[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (finalCw[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        // Apply Mask Pattern 0: (r + c) % 2 === 0
        if ((r + c) % 2 === 0) bit ^= 1;
        mod[r][c] = bit;
      }
    }
    upward = !upward;
  }

  return mod;
}

export function renderQRCodeSVG(text, quietZone = 4) {
  const mod = encodeQRMatrix(text);
  const n = mod.length;
  const dim = n + quietZone * 2;
  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (mod[r][c]) {
        d += `M${c + quietZone},${r + quietZone}h1v1h-1z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges" role="img" aria-label="Deney Paylaşım QR Kodu"><rect width="${dim}" height="${dim}" fill="#ffffff"/><path d="${d}" fill="#09090b"/></svg>`;
}
