import { materialDetail,polishedSphere } from './locations.js';
/**
 * TYMM Fizik Laboratuvarı v2 — Ultra-Crisp HiDPI/Retina 2D Physics Canvas Engine
 *
 * Built from scratch for PhET / Brilliant.org-grade scientific clarity:
 * - Zero-overlap pixel-accurate label collision solver (label-vs-label & label-vs-arrow!)
 * - Razor-sharp proportional vector arrows with subtle halos and clean leader lines
 * - Rich laboratory apparatus primitives (springs, pulleys, lenses, mirrors, rays, circuits, tanks, magnets)
 * - Direct pointer drag-and-drop handle system
 */
import { clamp } from './math.js';
import { getStudioTheme } from './design_tokens.js';
import { drawSimSprite } from '../sims/realistic_sprites.js';

const UNICODE_SUB_MAP = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
  '₊': '+', '₋': '−', '₌': '=', '₍': '(', '₎': ')',
  'ₐ': 'a', 'ₑ': 'e', 'ₕ': 'h', 'ᵢ': 'i', 'ⱼ': 'j',
  'ₖ': 'k', 'ₗ': 'l', 'ₘ': 'm', 'ₙ': 'n', 'ₒ': 'o',
  'ₚ': 'p', 'ᵣ': 'r', 'ₛ': 's', 'ₜ': 't', 'ᵤ': 'u',
  'ᵥ': 'v', 'ₓ': 'x', 'ᵧ': 'y',
  'ᵦ': 'β', 'ᵨ': 'ρ', 'ᵩ': 'φ', 'ᵪ': 'χ'
};
const UNICODE_SUP_MAP = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '⁺': '+', '⁻': '−', '⁼': '=', '⁽': '(', '⁾': ')',
  'ᵃ': 'a', 'ᵇ': 'b', 'ᶜ': 'c', 'ᵈ': 'd', 'ᵉ': 'e',
  'ᶠ': 'f', 'ᵍ': 'g', 'ʰ': 'h', 'ⁱ': 'i', 'ʲ': 'j',
  'ᵏ': 'k', 'ˡ': 'l', 'ᵐ': 'm', 'ⁿ': 'n', 'ᵒ': 'o',
  'ᵖ': 'p', 'ʳ': 'r', 'ˢ': 's', 'ᵗ': 't', 'ᵘ': 'u',
  'ᵛ': 'v', 'ʷ': 'w', 'ˣ': 'x', 'ʸ': 'y', 'ᶻ': 'z',
  'ᵀ': 'T'
};

const DEFAULT_RICH_FONT_FAMILY = '"Outfit", -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
const URL_PREFIX_RE = /^https?:\/\/\S+/i;
const VALID_BASE_RE = /[A-Za-z0-9çğıöşüâîûÇĞİÖŞÜÂÎÛα-ωΑ-Ω′)\]}\u0300-\u036F\u20D0-\u20FF]/;
const SCRIPT_CORE_RE = /[A-Za-z0-9çğıöşüâîûÇĞİÖŞÜÂÎÛα-ωΑ-Ω∥⊥′]/;
const SCRIPT_WORD_PREFIX_RE = /^[A-Za-z0-9çğıöşüâîûÇĞİÖŞÜÂÎÛα-ωΑ-Ω∥⊥′]+/;
const COMPOUND_SUB_START_RE = /[a-z0-9çğıöşüâîûα-ω∥⊥]/;
const SIGN_CHAR_RE = /[+\-−]/;
const OPERAND_START_RE = /[A-Za-z0-9çğıöşüâîûÇĞİÖŞÜÂÎÛα-ωΑ-Ω(]/;
const SNAKE_CHAIN_RE = /^_[A-Za-z0-9çğıöşüâîûÇĞİÖŞÜÂÎÛ]+(?:_[A-Za-z0-9çğıöşüâîûÇĞİÖŞÜÂÎÛ]+)+/;
const BASELINE_OFFSETS = {
  middle: { sub: 0.27, sup: -0.29 },
  alphabetic: { sub: 0.22, sup: -0.38 },
  top: { sub: 0.32, sup: -0.14 },
  hanging: { sub: 0.32, sup: -0.14 },
  bottom: { sub: 0.12, sup: -0.42 },
  ideographic: { sub: 0.12, sup: -0.42 }
};

const _richMathCache = new Map();

function normalizeUnicodeScriptsInGroup(text, fallbackKind) {
  let out = '';
  for (const ch of text) {
    if (UNICODE_SUB_MAP[ch]) out += UNICODE_SUB_MAP[ch];
    else if (UNICODE_SUP_MAP[ch]) out += UNICODE_SUP_MAP[ch];
    else if (fallbackKind === 'sup' && ch === '-') out += '−';
    else out += ch;
  }
  return out;
}

function matchCompoundSubAfterComma(s, commaIdx) {
  if (commaIdx + 1 >= s.length || !COMPOUND_SUB_START_RE.test(s[commaIdx + 1])) return null;
  const afterMatch = s.slice(commaIdx + 1).match(SCRIPT_WORD_PREFIX_RE);
  if (!afterMatch) return null;
  const afterEnd = commaIdx + 1 + afterMatch[0].length;
  const sepAfter = s[afterEnd];
  if (sepAfter === '_' || sepAfter === '^' || UNICODE_SUB_MAP[sepAfter] || UNICODE_SUP_MAP[sepAfter]) {
    return null;
  }
  return { text: afterMatch[0], end: afterEnd };
}

/**
 * Cleanly parses physics strings like "F_net", "v_x = 12 m/s", "G_∥", "F₁", "10^-10", "m/s^2"
 * into typed typographic runs: { text, kind: 'normal' | 'sub' | 'sup' }
 */
export function parseRichMath(raw) {
  const key = String(raw ?? '');
  const cached = _richMathCache.get(key);
  if (cached) return cached;

  const s = key
    .replace(/\\vec\{([^}]+)\}/g, '$1')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\theta/g, 'θ')
    .replace(/\\alpha/g, 'α')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\omega/g, 'ω')
    .replace(/\\tau/g, 'τ')
    .replace(/\\Phi/g, 'Φ')
    .replace(/\\varepsilon/g, 'ε')
    .replace(/\\mu/g, 'μ')
    .replace(/\\perp/g, '⊥')
    .replace(/\\parallel/g, '∥')
    .replace(/\\,/g, ' ');

  const runs = [];
  let buf = '';
  const flush = (kind = 'normal') => {
    if (buf) {
      runs.push({ text: buf, kind });
      buf = '';
    }
  };

  let i = 0;
  while (i < s.length) {
    const ch = s[i];

    if ((ch === 'h' || ch === 'H') && s.slice(i, i + 4).toLowerCase() === 'http') {
      const urlMatch = s.slice(i).match(URL_PREFIX_RE);
      if (urlMatch) {
        buf += urlMatch[0];
        i += urlMatch[0].length;
        continue;
      }
    }

    if (ch === '^' && (i === 0 || /[\s(+→·]/.test(s[i - 1]))) {
      const isoMatch = s.slice(i + 1).match(/^(?:\{(\d+)\}|(\d+))(?=[A-Z])/);
      if (isoMatch) {
        flush('normal');
        runs.push({ text: isoMatch[1] || isoMatch[2], kind: 'sup' });
        i += 1 + isoMatch[0].length;
        continue;
      }
    }

    if ((ch === '_' || ch === '^') && i + 1 < s.length && i > 0 && VALID_BASE_RE.test(s[i - 1])) {
      const kind = ch === '_' ? 'sub' : 'sup';
      const next = s[i + 1];
      if (next === '{') {
        const closeIdx = s.indexOf('}', i + 2);
        if (closeIdx > i + 2) {
          const inner = normalizeUnicodeScriptsInGroup(s.slice(i + 2, closeIdx), kind);
          flush('normal');
          runs.push({ text: inner, kind });
          i = closeIdx + 1;
          continue;
        }
      } else if (kind === 'sub') {
        const snake = s.slice(i).match(SNAKE_CHAIN_RE);
        if (snake) {
          buf += snake[0];
          i += snake[0].length;
          continue;
        }
        let j = i + 1;
        let token = '';
        if (SIGN_CHAR_RE.test(s[j])) {
          if (j + 1 >= s.length || !OPERAND_START_RE.test(s[j + 1])) {
            token = s[j] === '-' ? '−' : s[j];
            j++;
          }
        } else {
          while (j < s.length) {
            const c = s[j];
            if (SCRIPT_CORE_RE.test(c)) {
              token += c;
              j++;
              continue;
            }
            if (c === ',' && token.length > 0) {
              const compound = matchCompoundSubAfterComma(s, j);
              if (compound) {
                token += ',' + compound.text;
                j = compound.end;
                continue;
              }
            }
            break;
          }
        }
        if (token) {
          flush('normal');
          runs.push({ text: token, kind: 'sub' });
          i = j;
          continue;
        }
      } else {
        let j = i + 1;
        let token = '';
        let hasLeadingSign = false;
        if (SIGN_CHAR_RE.test(s[j])) {
          token += s[j] === '-' ? '−' : s[j];
          hasLeadingSign = true;
          j++;
        }
        while (j < s.length && SCRIPT_CORE_RE.test(s[j])) {
          token += s[j++];
        }
        if (!hasLeadingSign && token.length > 0 && j < s.length && SIGN_CHAR_RE.test(s[j])) {
          if (j + 1 >= s.length || !OPERAND_START_RE.test(s[j + 1])) {
            token += s[j] === '-' ? '−' : s[j];
            j++;
          }
        }
        if (token) {
          flush('normal');
          runs.push({ text: token, kind: 'sup' });
          i = j;
          continue;
        }
      }
    }

    if (UNICODE_SUB_MAP[ch]) {
      flush('normal');
      let sub = '';
      while (i < s.length) {
        if (UNICODE_SUB_MAP[s[i]]) {
          sub += UNICODE_SUB_MAP[s[i++]];
        } else if (s[i] === '/' && sub.length > 0 && i + 1 < s.length && UNICODE_SUB_MAP[s[i + 1]]) {
          sub += '/';
          i++;
        } else if (s[i] === ',' && sub.length > 0) {
          const compound = matchCompoundSubAfterComma(s, i);
          if (compound) {
            sub += ',' + compound.text;
            i = compound.end;
          } else {
            break;
          }
        } else {
          break;
        }
      }
      runs.push({ text: sub, kind: 'sub' });
      continue;
    }

    if (UNICODE_SUP_MAP[ch]) {
      flush('normal');
      let sup = '';
      while (i < s.length && UNICODE_SUP_MAP[s[i]]) {
        sup += UNICODE_SUP_MAP[s[i++]];
      }
      runs.push({ text: sup, kind: 'sup' });
      continue;
    }

    buf += ch;
    i++;
  }
  flush('normal');
  if (_richMathCache.size >= 1024) _richMathCache.clear();
  _richMathCache.set(key, runs);
  return runs;
}

export function escapeMathHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderVectorMarksHTML(safeText) {
  if (!safeText.includes('\u20D7')) return safeText;
  return safeText.replace(/([^\s<>&;])\u20D7/gu, '<span class="math-vec">$1</span>');
}

export function formatMathHTML(str) {
  return parseRichMath(str)
    .map((r) => {
      const safe = renderVectorMarksHTML(escapeMathHTML(r.text));
      if (r.kind === 'sub') return `<sub>${safe}</sub>`;
      if (r.kind === 'sup') return `<sup>${safe}</sup>`;
      return safe;
    })
    .join('');
}

const SI_UNIT_SLASH_RE = /(?<![A-Za-z0-9çğıöşüâîûÇĞİÖŞÜÂÎÛ])(?:m\/s[²2]|m\/s|km\/s[²2]|km\/s|km\/sa|km\/h|cm\/sn|cm\/s|mm\/s|m\/dk|m\/sn|kg\/m[³3]|g\/cm[³3]|kg·m\/s|kJ\/kg|J\/(?:kg·K|kg·°C|g|s|K|mol·K)|k?cal\/k?g|W\/\(m[²2]·K\)|[kMm]?W\/(?:m[²2]·K[⁴4]|m[²2]·K|m·K|m[²2])|lm\/W|K\/W|[kMm]?N\/m[²2]|N\/(?:mm[²2]|cm[²2])|[kMm]?N\/m|N\/kg|N\/C|[kMm]?V\/m|T·m\/A|Wb\/m[²2]|A\/m[²2]|A\/m|sarım\/m|[µμmnc]?C\/m[²³23]|[µμmnc]?C\/m|C\/s|Wb\/s|rad\/s[²2]|rad\/s|eV\/nm|GeV\/c[²2]|MeV\/c[²2]|MHz\/T|Pa\/m|°C\/[ms]|K\/[ms]|L\/s|m[³3]\/s|mol\/L)(?![A-Za-z0-9çğıöşüâîûÇĞİÖŞÜÂÎÛ])/g;

function stripOuterParens(expr) {
  const t = expr.trim();
  if (!t.startsWith('(') || !t.endsWith(')')) return t;
  let depth = 0;
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '(') depth++;
    else if (t[i] === ')') {
      depth--;
      if (depth === 0 && i < t.length - 1) return t;
    }
  }
  return t.slice(1, -1).trim();
}

function findMatchingParen(s, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function readOperandLeft(s, slashIdx) {
  let end = slashIdx - 1;
  while (end >= 0 && s[end] === ' ') end--;
  if (end < 0) return null;
  if (s[end] === ')') {
    let depth = 0;
    for (let i = end; i >= 0; i--) {
      if (s[i] === ')') depth++;
      else if (s[i] === '(') {
        depth--;
        if (depth === 0) return { start: i, end: end + 1, text: s.slice(i, end + 1) };
      }
    }
    return null;
  }
  // Stop at equation/comparison/addition boundaries
  let start = end;
  while (start >= 0 && !/[=≈∝⇒→<>≤≥+,;:|]/.test(s[start])) {
    if ((s[start] === '−' || s[start] === '-') && start > 0 && s[start - 1] === ' ') break;
    if (s[start] === '(') break;
    start--;
  }
  start++;
  const raw = s.slice(start, end + 1).trim();
  if (!raw || raw.includes('@@') && raw.length > 48) return null;
  const trimStart = s.indexOf(raw, start);
  return { start: trimStart, end: trimStart + raw.length, text: raw };
}

const DENOM_TRAIL_UNIT_RE = /^(?:m|cm|mm|km|s|sn|dk|sa|ms|kg|g|N|kN|mN|Pa|kPa|J|kJ|W|kW|MW|V|kV|mV|A|mA|Ah|Ω|kΩ|Hz|kHz|MHz|T|mT|C|mC|µC|μC|L|mL|K|°C|rad|eV|MeV|GeV)(?![A-Za-z0-9çğıöşüâîûÇĞİÖŞÜÂÎÛ])/;

function readOperandRight(s, slashIdx) {
  let start = slashIdx + 1;
  while (start < s.length && s[start] === ' ') start++;
  if (start >= s.length) return null;
  if (s[start] === '(') {
    const closeIdx = findMatchingParen(s, start);
    if (closeIdx > start) return { start, end: closeIdx + 1, text: s.slice(start, closeIdx + 1) };
    return null;
  }
  let end = start;
  while (end < s.length && !/[=≈∝⇒→<>≤≥+,;:|)]/.test(s[end])) {
    if ((s[end] === '−' || s[end] === '-') && end > start && s[end - 1] === ' ') break;
    if (s[end] === ' ' && end + 1 < s.length && !/[×·*]/.test(s[end + 1])) {
      const soFar = s.slice(start, end).trim();
      const unitMatch = /^[+-]?\d+(?:[.,]\d+)?$/.test(soFar) ? s.slice(end + 1).match(DENOM_TRAIL_UNIT_RE) : null;
      if (unitMatch) {
        end += 1 + unitMatch[0].length;
      }
      break;
    }
    end++;
  }
  const raw = s.slice(start, end).trim();
  if (!raw) return null;
  return { start, end: start + raw.length, text: raw };
}

function typesetFormulaSegment(seg, depth = 0) {
  const tokens = [];
  const stash = (html) => {
    const idx = tokens.length;
    tokens.push(html);
    return `\uE000${idx}\uE001`;
  };

  // 1. Protect SI units containing '/' so they stay cleanly inline
  let work = seg.replace(SI_UNIT_SLASH_RE, (u) => stash(formatMathHTML(u)));

  // 2. Render √(...) with balanced parentheses as a true radical with vinculum overbar
  if (depth < 2) {
    let idx = work.indexOf('√(');
    while (idx !== -1) {
      const close = findMatchingParen(work, idx + 1);
      if (close === -1) break;
      const inner = work.slice(idx + 2, close);
      const renderedInner = typesetFormulaSegment(inner, depth + 1);
      const token = stash(`<span class="math-sqrt"><span class="math-sqrt-sign" aria-hidden="true">√</span><span class="math-radicand">${renderedInner}</span></span>`);
      work = work.slice(0, idx) + token + work.slice(close + 1);
      idx = work.indexOf('√(');
    }
  }

  // 3. Render ½ as compact stacked fraction
  work = work.replace(/½/g, () => stash('<span class="math-frac math-frac-compact"><span class="math-num">1</span><span class="math-den">2</span></span>'));

  // 4. Render explicit mathematical divisions as stacked fractions (max 1 nesting level)
  if (depth < 2) {
    let guard = 0;
    let slash = work.indexOf('/');
    while (slash !== -1 && guard++ < 8) {
      const left = readOperandLeft(work, slash);
      const right = readOperandRight(work, slash);
      if (left && right && left.text.length <= 42 && right.text.length <= 42) {
        const numText = stripOuterParens(left.text);
        const denText = stripOuterParens(right.text);
        const restoreTokens = (t) => t.replace(/\uE000(\d+)\uE001/g, (_, n) => tokens[Number(n)] || '');
        const numHTML = restoreTokens(formatMathHTML(numText));
        const denHTML = restoreTokens(formatMathHTML(denText));
        const fracToken = stash(`<span class="math-frac"><span class="math-num">${numHTML}</span><span class="math-den">${denHTML}</span></span>`);
        work = work.slice(0, left.start) + fracToken + work.slice(right.end);
        slash = work.indexOf('/');
      } else {
        slash = work.indexOf('/', slash + 1);
      }
    }
  }

  // 5. Format remaining plain math runs and restore stashed HTML tokens
  const parts = work.split(/(\uE000\d+\uE001)/g);
  return parts.map((part) => {
    const m = part.match(/^\uE000(\d+)\uE001$/);
    if (m) return tokens[Number(m[1])] || '';
    return formatMathHTML(part);
  }).join('');
}

/**
 * Textbook-grade offline HTML math typesetter for formula boxes, step-by-step derivations,
 * and curve-fit equations (stacked fractions, radical overbars, vector arrows, equation chips).
 */
export function formatFormulaDisplayHTML(str) {
  const raw = String(str ?? '').trim();
  if (!raw) return '';
  const segs = raw.split(/\s{2,}\|\s{2,}/).map((s) => s.trim()).filter(Boolean);
  if (segs.length > 1) {
    return `<span class="math-eq-group">${segs.map((s) => `<span class="math-eq-chip">${typesetFormulaSegment(s, 0)}</span>`).join('')}</span>`;
  }
  return typesetFormulaSegment(raw, 0);
}

function parseCanvasFont(fontStr) {
  const m = String(fontStr || '').match(
    /^\s*(?:(italic|oblique)\s+)?(?:(?:normal|small-caps)\s+)?(?:(normal|bold|bolder|lighter|\d{3})\s+)?(\d+(?:\.\d+)?)px(?:\/[\d.]+(?:px|em|%)?)?\s+(.+)$/i
  );
  if (!m) {
    return { style: '', weight: '600', size: 12, family: null };
  }
  const rawFamily = m[4] ? m[4].trim() : '';
  const family = (rawFamily && rawFamily !== 'sans-serif') ? rawFamily : null;
  return {
    style: m[1] ? m[1].toLowerCase() : '',
    weight: m[2] || '400',
    size: Number(m[3]) || 12,
    family
  };
}

function scriptFontSize(baseSize) {
  return Math.max(5, Number((baseSize * 0.72).toFixed(2)));
}

export function measureRichText(ctx, raw, baseSize = 12, weight = '600', familyOverride = null, styleOverride = '') {
  const parsedRuns = parseRichMath(raw);
  // Some system fonts render the combining vector mark as a missing glyph.
  // Reserve the base letter's advance and draw its arrow independently.
  const runs = String(raw).includes('⃗') ? parsedRuns.flatMap(run =>
    run.text.split(/(.⃗)/u).filter(Boolean).map(part => part.endsWith('⃗')
      ? { ...run, text: part.slice(0, -1), vector: true } : { ...run, text: part })
  ) : parsedRuns;
  const parsed = parseCanvasFont(ctx.font);
  const family = familyOverride || parsed.family || DEFAULT_RICH_FONT_FAMILY;
  const stylePrefix = styleOverride ? `${styleOverride} ` : '';
  const subSupSize = scriptFontSize(baseSize);
  ctx.save();
  let totalW = 0;
  for (const r of runs) {
    const sz = r.kind === 'normal' ? baseSize : subSupSize;
    ctx.font = `${stylePrefix}${weight} ${sz}px ${family}`;
    totalW += ctx.measureText(r.text).width;
  }
  ctx.restore();
  return { width: totalW, runs, family };
}

function formatTrCanvasText(raw) {
  if (typeof raw !== 'string') return raw;
  return raw.replace(/(?<![\d.vV])(\d+)\.(\d+)(?![\d.])/g, '$1,$2');
}

export function drawRichText(ctx, raw, cx, cy, baseSize = 12, weight = '600', align = 'center', optsOrMaxWidth = null) {
  raw = formatTrCanvasText(raw);
  baseSize = Math.max(10, Number(baseSize) || 12);
  const opts = typeof optsOrMaxWidth === 'number'
    ? { maxWidth: optsOrMaxWidth }
    : (optsOrMaxWidth || {});
  let maxWidth = opts.maxWidth;
  const baseline = opts.baseline || 'middle';
  const style = opts.style || '';
  const offsets = BASELINE_OFFSETS[baseline] || BASELINE_OFFSETS.middle;
  const normAlign = align === 'start' ? 'left' : (align === 'end' ? 'right' : align);
  const { width, runs, family } = measureRichText(ctx, raw, baseSize, weight, opts.family || null, style);

  // On narrow mobile viewports, keep axis-aligned text inside the visible canvas edges.
  let drawCx = cx;
  const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
  const canvasPxW = ctx?.canvas?.width || 0;
  const t = typeof ctx?.getTransform === 'function' ? ctx.getTransform() : null;
  if (canvasPxW > 0 && dpr > 0 && t && Math.abs(t.b) < 0.01 && Math.abs(t.c) < 0.01 && t.a > 0.5) {
    const viewW = canvasPxW / dpr;
    if (viewW > 120 && viewW <= 480) {
      const pad = 6;
      const maxAvail = Math.max(24, viewW - pad * 2);
      const localScale = t.a / dpr;
      const maxLocalW = maxAvail / localScale;
      if (!Number.isFinite(maxWidth) || maxWidth <= 0 || maxWidth > maxLocalW) {
        maxWidth = maxLocalW;
      }
      const effW = Math.min(width, maxWidth) * localScale;
      const sx = (t.a * cx + t.e) / dpr;
      let sx1 = normAlign === 'center' ? sx - effW * 0.5 : (normAlign === 'right' ? sx - effW : sx);
      let shift = 0;
      if (sx1 < pad) shift = pad - sx1;
      else if (sx1 + effW > viewW - pad) shift = (viewW - pad) - (sx1 + effW);
      if (shift !== 0) drawCx = cx + shift / localScale;
    }
  }

  const scaleX = (Number.isFinite(maxWidth) && maxWidth > 0 && width > maxWidth) ? (maxWidth / width) : 1;
  const stylePrefix = style ? `${style} ` : '';
  const subSupSize = scriptFontSize(baseSize);

  ctx.save();
  let x;
  let y;
  if (scaleX < 1) {
    ctx.translate(drawCx, cy);
    ctx.scale(scaleX, 1);
    x = normAlign === 'center' ? -width * 0.5 : (normAlign === 'right' ? -width : 0);
    y = 0;
  } else {
    x = normAlign === 'center' ? drawCx - width * 0.5 : (normAlign === 'right' ? drawCx - width : drawCx);
    y = cy;
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = baseline;
  for (const r of runs) {
    const sz = r.kind === 'normal' ? baseSize : subSupSize;
    const dy = r.kind === 'sub' ? baseSize * offsets.sub : (r.kind === 'sup' ? baseSize * offsets.sup : 0);
    ctx.font = `${stylePrefix}${weight} ${sz}px ${family}`;
    ctx.fillText(r.text, x, y + dy);
    const metrics = ctx.measureText(r.text);
    if (r.vector) {
      const tip = x + metrics.width;
      const ascent = Number.isFinite(metrics.actualBoundingBoxAscent) ? metrics.actualBoundingBoxAscent : sz * 0.72;
      const top = y + dy - ascent - 2;
      ctx.save();
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = Math.max(0.85, sz / 11);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(tip, top);
      ctx.lineTo(tip - 2, top - 1.5);
      ctx.moveTo(tip, top);
      ctx.lineTo(tip - 2, top + 1.5);
      ctx.stroke();
      ctx.restore();
    }
    x += metrics.width;
  }
  ctx.restore();
  return width * scaleX;
}

export function drawRichCtxText(ctx, raw, x, y, maxWidth = Infinity) {
  const parsed = parseCanvasFont(ctx.font);
  return drawRichText(ctx, raw, x, y, parsed.size, parsed.weight, ctx.textAlign || 'left', {
    maxWidth,
    baseline: ctx.textBaseline || 'alphabetic',
    family: parsed.family || DEFAULT_RICH_FONT_FAMILY,
    style: parsed.style
  });
}

export const PALETTE = {
  red: '#ef4444',      // Applied Force, Velocity X, Positive Charge, Incident Ray
  orange: '#f97316',   // Gravity / Weight, Acceleration, Friction
  amber: '#f59e0b',    // Energy, Heat Flux, Current
  emerald: '#10b981',  // Resultant Vector, Velocity, Normal, Refracted Ray
  cyan: '#06b6d4',     // Water, Field Lines, Wave
  blue: '#3b82f6',     // Magnetic Field B, Negative Charge, Secondary Force
  indigo: '#6366f1',   // Torque, Angular Momentum
  violet: '#8b5cf6',   // Quantum, UV, Virtual Image
  slate: '#64748b'     // Axes, Structural Metal
};

export class LabCanvas2D {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.width = 960;
    this.height = 600;

    // World-to-screen mapping defaults (centered origin, Y-up!)
    this.originX = 480;
    this.originY = 360;
    this.scale = 64; // pixels per world unit
    this.insets = { top: 102, right: 344, bottom: 78, left: 20 };

    this.showVectors = true;
    this.showFBD = false;
    this.showRayDecomp = false;
    this.fbdAxisAngleRad = 0;
    this.frameOffsetWorld = { x: 0, y: 0 };
    this.showLabels = true;
    this.showGrid = true;
    this.showRuler = false;
    this.showProtractor = false;
    this.theme = 'midnight';
    this.reducedMotion = Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    // Interactive Zoom & Pan state
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.onZoomChange = null;

    // Virtual Overlay Instruments (in screen pixels relative to viewport center)
    this.ruler = { x: 220, y: 260, angleRad: 0, lengthWorld: 5 };
    this.protractor = { x: 420, y: 340, radius: 112 };

    // Per-frame deferred layout queues
    this._labels = [];
    this._arrowSegs = [];
    this._handles = [];
    this._drawnVectors = [];
    this._obstacles = [];
    this._hasVirtualRays = false;
    this._activeHandle = null;
    this._hoverHandle = null;
    this._toolDrag = null;
    this._panDrag = null;

    // Lazy photorealistic PBR material textures (oak workbench + brushed silicon-steel)
    this._oakPat = null;
    this._steelPat = null;
    if (typeof Image !== 'undefined') {
      const oakImg = new Image();
      oakImg.onload = () => {
        this._oakPat = this.ctx.createPattern(oakImg, 'repeat');
        this.onMaterialReady?.();
      };
      oakImg.src = 'assets/bench_oak.jpg';
      const steelImg = new Image();
      steelImg.onload = () => {
        this._steelPat = this.ctx.createPattern(steelImg, 'repeat');
        this.onMaterialReady?.();
      };
      steelImg.src = 'assets/brushed_steel.jpg';
    }

    this._bindPointerEvents();
  }

  resetView() {
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    if (typeof this.onZoomChange === 'function') this.onZoomChange(this.zoom);
  }

  zoomBy(factor) {
    this.zoom = clamp(this.zoom * factor, 0.6, 2.5);
    if (typeof this.onZoomChange === 'function') this.onZoomChange(this.zoom);
  }

  get isDark() {
    return !getStudioTheme(this.theme).light;
  }

  get colors() {
    const theme = getStudioTheme(this.theme);
    if (this._colorsTheme === this.theme && this._colorsTokens === theme) return this._colorsCache;
    this._colorsTheme = this.theme;
    this._colorsTokens = theme;
    this._colorsCache = {
      ...this._computeColors(),
      bg: theme.canvas,
      bgGrad: theme.elevated,
      text: theme.text,
      textMuted: theme.muted,
      pillBg: theme.surface,
      pillBorder: theme.borderStrong,
      pillText: theme.text
    };
    return this._colorsCache;
  }

  _computeColors() {
    if (this.theme === 'phet-light') {
      return {
        gridMinor: 'rgba(15, 23, 42, 0.055)',
        gridMajor: 'rgba(15, 23, 42, 0.12)',
        axis: 'rgba(15, 23, 42, 0.48)',
        metal: '#475569',
        metalLight: '#94a3b8',
        metalDark: '#1e293b',
        groundFill: '#d5b58a',
        groundLine: '#785a32',
        glassFill: 'rgba(56, 189, 248, 0.24)',
        glassStroke: 'rgba(2, 132, 199, 0.85)'
      };
    }
    if (this.theme === 'phet-dark') {
      return {
        gridMinor: 'rgba(148, 163, 184, 0.06)',
        gridMajor: 'rgba(148, 163, 184, 0.14)',
        axis: 'rgba(226, 232, 240, 0.48)',
        metal: '#94a3b8',
        metalLight: '#cbd5e1',
        metalDark: '#1e293b',
        groundFill: '#2b2018',
        groundLine: '#64748b',
        glassFill: 'rgba(56, 189, 248, 0.20)',
        glassStroke: 'rgba(125, 211, 252, 0.80)'
      };
    }
    if (this.theme === 'projector') {
      return {
        gridMinor: 'rgba(15, 23, 42, 0.09)',
        gridMajor: 'rgba(15, 23, 42, 0.22)',
        axis: 'rgba(15, 23, 42, 0.65)',
        metal: '#334155',
        metalLight: '#64748b',
        metalDark: '#0f172a',
        groundFill: '#e2e8f0',
        groundLine: '#0f172a',
        glassFill: 'rgba(56, 189, 248, 0.28)',
        glassStroke: 'rgba(2, 132, 199, 0.92)'
      };
    }
    if (this.theme === 'sepia') {
      return {
        gridMinor: 'rgba(92, 75, 55, 0.08)',
        gridMajor: 'rgba(92, 75, 55, 0.18)',
        axis: 'rgba(68, 54, 39, 0.52)',
        metal: '#5c4b37',
        metalLight: '#a68f72',
        metalDark: '#292118',
        groundFill: '#e5dac0',
        groundLine: '#5c4b37',
        glassFill: 'rgba(180, 83, 9, 0.16)',
        glassStroke: 'rgba(180, 83, 9, 0.78)'
      };
    }
    if (this.theme === 'nordic') {
      return {
        gridMinor: 'rgba(15, 23, 42, 0.065)',
        gridMajor: 'rgba(15, 23, 42, 0.15)',
        axis: 'rgba(15, 23, 42, 0.48)',
        metal: '#475569',
        metalLight: '#94a3b8',
        metalDark: '#1e293b',
        groundFill: '#cbd5e1',
        groundLine: '#334155',
        glassFill: 'rgba(56, 189, 248, 0.26)',
        glassStroke: 'rgba(2, 132, 199, 0.82)'
      };
    }
    if (this.theme === 'daylight') {
      return {
        gridMinor: 'rgba(15, 23, 42, 0.065)',
        gridMajor: 'rgba(15, 23, 42, 0.15)',
        axis: 'rgba(15, 23, 42, 0.46)',
        metal: '#475569',
        metalLight: '#94a3b8',
        metalDark: '#1e293b',
        groundFill: '#e2e8f0',
        groundLine: '#334155',
        glassFill: 'rgba(186, 230, 253, 0.38)',
        glassStroke: 'rgba(2, 132, 199, 0.82)'
      };
    }
    if (this.theme === 'blueprint') {
      return {
        gridMinor: 'rgba(125, 211, 252, 0.09)',
        gridMajor: 'rgba(125, 211, 252, 0.22)',
        axis: 'rgba(186, 230, 253, 0.55)',
        metal: '#93c5fd',
        metalLight: '#dbeafe',
        metalDark: '#1e3a5f',
        groundFill: '#12294a',
        groundLine: '#38bdf8',
        glassFill: 'rgba(56, 189, 248, 0.22)',
        glassStroke: 'rgba(125, 211, 252, 0.85)'
      };
    }
    if (this.theme === 'chalkboard') {
      return {
        gridMinor: 'rgba(248, 250, 252, 0.06)',
        gridMajor: 'rgba(248, 250, 252, 0.14)',
        axis: 'rgba(248, 250, 252, 0.48)',
        metal: '#cbd5e1',
        metalLight: '#f1f5f9',
        metalDark: '#1e3a2f',
        groundFill: '#1c352a',
        groundLine: '#94a3b8',
        glassFill: 'rgba(250, 204, 21, 0.16)',
        glassStroke: 'rgba(250, 204, 21, 0.78)'
      };
    }
    if (this.theme === 'cyber-matrix') {
      return {
        gridMinor: 'rgba(52, 211, 153, 0.08)',
        gridMajor: 'rgba(52, 211, 153, 0.20)',
        axis: 'rgba(110, 231, 183, 0.52)',
        metal: '#6ee7b7',
        metalLight: '#a7f3d0',
        metalDark: '#0f2717',
        groundFill: '#102919',
        groundLine: '#34d399',
        glassFill: 'rgba(16, 185, 129, 0.22)',
        glassStroke: 'rgba(52, 211, 153, 0.85)'
      };
    }
    if (this.theme === 'amber-solar') {
      return {
        gridMinor: 'rgba(245, 158, 11, 0.08)',
        gridMajor: 'rgba(245, 158, 11, 0.18)',
        axis: 'rgba(251, 191, 36, 0.50)',
        metal: '#d97706',
        metalLight: '#fde68a',
        metalDark: '#241e16',
        groundFill: '#241e16',
        groundLine: '#f59e0b',
        glassFill: 'rgba(245, 158, 11, 0.20)',
        glassStroke: 'rgba(251, 191, 36, 0.82)'
      };
    }
    if (this.theme === 'tokyo-night') {
      return {
        gridMinor: 'rgba(167, 139, 250, 0.08)',
        gridMajor: 'rgba(167, 139, 250, 0.18)',
        axis: 'rgba(196, 181, 253, 0.50)',
        metal: '#a78bfa',
        metalLight: '#ede9fe',
        metalDark: '#1a1733',
        groundFill: '#1a1733',
        groundLine: '#8b5cf6',
        glassFill: 'rgba(139, 92, 246, 0.20)',
        glassStroke: 'rgba(167, 139, 250, 0.85)'
      };
    }
    if (this.theme === 'academic-crimson') {
      return {
        gridMinor: 'rgba(244, 63, 94, 0.08)',
        gridMajor: 'rgba(244, 63, 94, 0.18)',
        axis: 'rgba(251, 113, 133, 0.50)',
        metal: '#fb7185',
        metalLight: '#ffe4e6',
        metalDark: '#29131a',
        groundFill: '#29131a',
        groundLine: '#f43f5e',
        glassFill: 'rgba(244, 63, 94, 0.20)',
        glassStroke: 'rgba(251, 113, 133, 0.82)'
      };
    }
    if (this.theme === 'okul-lab') {
      return {
        gridMinor: 'rgba(37, 90, 93, 0.055)',
        gridMajor: 'rgba(37, 90, 93, 0.13)',
        axis: 'rgba(19, 78, 74, 0.55)',
        metal: '#475569',
        metalLight: '#cbd5e1',
        metalDark: '#0f172a',
        groundFill: '#cbdcda',
        groundLine: '#0f766e',
        glassFill: 'rgba(15, 118, 110, 0.14)',
        glassStroke: 'rgba(15, 118, 110, 0.72)'
      };
    }
    if (this.theme === 'monochrome-pure') {
      return {
        gridMinor: 'rgba(255, 255, 255, 0.07)',
        gridMajor: 'rgba(255, 255, 255, 0.18)',
        axis: 'rgba(255, 255, 255, 0.55)',
        metal: '#d4d4d8',
        metalLight: '#ffffff',
        metalDark: '#1a1a20',
        groundFill: '#1a1a20',
        groundLine: '#e4e4e7',
        glassFill: 'rgba(255, 255, 255, 0.16)',
        glassStroke: 'rgba(255, 255, 255, 0.85)'
      };
    }
    return {
      gridMinor: 'rgba(255, 255, 255, 0.055)',
      gridMajor: 'rgba(255, 255, 255, 0.13)',
      axis: 'rgba(255, 255, 255, 0.44)',
      metal: '#a1a1aa',
      metalLight: '#e4e4e7',
      metalDark: '#27272a',
      groundFill: '#18181b',
      groundLine: '#71717a',
      glassFill: 'rgba(16, 185, 129, 0.18)',
      glassStroke: 'rgba(52, 211, 153, 0.78)'
    };
  }

  resize(w, h) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(w));
    this.height = Math.max(1, Math.floor(h));
    const pixelWidth = Math.round(this.width * this.dpr);
    const pixelHeight = Math.round(this.height * this.dpr);
    if (this.canvas.width === pixelWidth && this.canvas.height === pixelHeight &&
        this.canvas.style.width === `${this.width}px` && this.canvas.style.height === `${this.height}px`) return false;
    this.canvas.width = pixelWidth;
    this.canvas.height = pixelHeight;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this._bgCacheKey = null;
    return true;
  }

  _ensureGrainPattern(targetCtx) {
    if (typeof document === 'undefined' || !targetCtx) return null;
    if (this._grainCanvas) return targetCtx.createPattern(this._grainCanvas, 'repeat');
    const size = 96;
    const gc = document.createElement('canvas');
    gc.width = size;
    gc.height = size;
    const gctx = gc.getContext('2d');
    if (!gctx) return null;
    const img = gctx.createImageData(size, size);
    const data = img.data;
    // Deterministic subtle studio paper / matte-slate micro-grain (zero flicker, baked once into _bgCacheCanvas)
    let seed = 0x51a7b3;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = (seed >>> 24) & 0xff;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    gctx.putImageData(img, 0, 0);
    this._grainCanvas = gc;
    return targetCtx.createPattern(gc, 'repeat');
  }

  _drawBackdropAndGrid() {
    if (!this.ctx) return;
    if (this._skipBackdrop) {
      this.ctx.clearRect(0, 0, this.width, this.height);
      return;
    }
    const paintInto = (tctx) => {
      if (!tctx) return;
      const c = this.colors;
      const ins = this.insets || { top: 0, right: 0, bottom: 0, left: 0 };
      const usableW = Math.max(80, this.width - ins.left - ins.right);
      const usableH = Math.max(80, this.height - ins.top - ins.bottom);
      const stageCX = ins.left + usableW * 0.5;
      const stageCY = ins.top + usableH * 0.42;
      const maxDim = Math.max(this.width, this.height, 1);

      const grad = tctx.createRadialGradient(
        stageCX, stageCY, 24,
        stageCX, ins.top + usableH * 0.52, Math.max(usableW, usableH) * 0.88
      );
      const finish = this.exhibitHighContrast ? null : this.exhibitStyle;
      grad.addColorStop(0, finish ? (this.isDark ? finish.darkWall : finish.lightWall) : c.bg);
      if (finish) grad.addColorStop(0.68, c.bg);
      grad.addColorStop(1, c.bgGrad);
      tctx.fillStyle = grad;
      tctx.fillRect(0, 0, this.width, this.height);

      // Physical overhead softbox cyclorama key-light aligned to the playable stage center
      const keyWash = tctx.createRadialGradient(
        stageCX, ins.top * 0.4, 12,
        stageCX, ins.top + usableH * 0.12, Math.max(usableW * 0.72, usableH * 0.78)
      );
      if (this.isDark) {
        keyWash.addColorStop(0, 'rgba(186, 210, 238, 0.085)');
        keyWash.addColorStop(0.45, 'rgba(148, 163, 184, 0.032)');
        keyWash.addColorStop(1, 'rgba(148, 163, 184, 0)');
      } else {
        const isWarm = this.theme === 'okul-lab' || this.theme === 'sepia';
        keyWash.addColorStop(0, isWarm ? 'rgba(255, 253, 246, 0.68)' : 'rgba(255, 255, 255, 0.62)');
        keyWash.addColorStop(0.5, isWarm ? 'rgba(255, 252, 244, 0.24)' : 'rgba(255, 255, 255, 0.22)');
        keyWash.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      tctx.fillStyle = keyWash;
      tctx.fillRect(0, 0, this.width, this.height);

      // Soft side lighting and a continuous curved sweep, cached with the grid.
      if (finish && this.theme !== 'projector') {
        const sweep = tctx.createLinearGradient(0, ins.top, 0, ins.top + usableH);
        sweep.addColorStop(0, this.isDark ? '#02091d57' : '#68839920');
        sweep.addColorStop(.34, '#7394ae00');
        sweep.addColorStop(.68, this.isDark ? '#91b8de09' : '#ffffff50');
        sweep.addColorStop(.88, this.isDark ? '#02061735' : '#5c758d18');
        sweep.addColorStop(1, this.isDark ? '#03081770' : '#5c758d2f');
        tctx.fillStyle = sweep;
        tctx.fillRect(0, 0, this.width, this.height);
        const bounce = tctx.createRadialGradient(
          stageCX - usableW * .19, stageCY - usableH * .14, 0,
          stageCX - usableW * .19, stageCY - usableH * .14, .62 * maxDim
        );
        bounce.addColorStop(0, this.isDark ? finish.lightMetal + '16' : '#ffffff93');
        bounce.addColorStop(1, this.isDark ? finish.lightMetal + '00' : '#ffffff00');
        tctx.fillStyle = bounce;
        tctx.fillRect(0, 0, this.width, this.height);
      }

      // Subtle architectural micro-grain (matte paper on light, anodized slate on dark)
      if (!this.exhibitHighContrast && this.theme !== 'projector') {
        const grain = this._ensureGrainPattern(tctx);
        if (grain) {
          tctx.save();
          tctx.globalAlpha = this.isDark ? 0.028 : 0.022;
          tctx.globalCompositeOperation = this.isDark ? 'screen' : 'multiply';
          tctx.fillStyle = grain;
          tctx.fillRect(0, 0, this.width, this.height);
          tctx.restore();
        }
      }

      // Restrained optical edge vignette framing the playable stage
      const vig = tctx.createRadialGradient(
        stageCX, ins.top + usableH * 0.5, Math.min(usableW, usableH) * 0.34,
        stageCX, ins.top + usableH * 0.5, maxDim * 0.78
      );
      vig.addColorStop(0, this.isDark ? 'rgba(2, 6, 23, 0)' : 'rgba(21, 21, 19, 0)');
      vig.addColorStop(1, this.isDark ? 'rgba(2, 6, 23, 0.30)' : 'rgba(21, 21, 19, 0.055)');
      tctx.fillStyle = vig;
      tctx.fillRect(0, 0, this.width, this.height);

      if (this.showGrid) {
        tctx.save();
        if (finish && this.theme !== 'projector') tctx.globalAlpha = this.isDark ? .62 : .52;
        this.drawGrid(1, tctx);
        tctx.restore();
      }
    };

    if (!this.ctx) return;
    if (typeof document === 'undefined') {
      paintInto(this.ctx);
      return;
    }

    const cacheKey = `${this.width}|${this.height}|${this.dpr}|${this.theme}|${this.exhibitStyle?.id ?? ""}|${this.exhibitHighContrast}|${Object.values(this.insets).join(",")}|${this.showGrid ? 1 : 0}|${this.scale.toFixed(3)}|${this.originX.toFixed(1)}|${this.originY.toFixed(1)}`;
    if (!this._bgCacheCanvas) {
      this._bgCacheCanvas = document.createElement('canvas');
      this._bgCacheCtx = this._bgCacheCanvas.getContext('2d');
    }
    if (!this._bgCacheCtx) {
      paintInto(this.ctx);
      return;
    }
    const bw = Math.round(this.width * this.dpr);
    const bh = Math.round(this.height * this.dpr);
    if (this._bgCacheKey !== cacheKey || this._bgCacheCanvas.width !== bw || this._bgCacheCanvas.height !== bh) {
      this._bgCacheCanvas.width = bw;
      this._bgCacheCanvas.height = bh;
      const bctx = this._bgCacheCtx;
      bctx.save();
      bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      paintInto(bctx);
      bctx.restore();
      this._bgCacheKey = cacheKey;
    }

    this.ctx.save();
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.drawImage(this._bgCacheCanvas, 0, 0);
    this.ctx.restore();
  }

  // The fixed-size gauges in multi-panel experiments need a minimum working
  // area. Keep the camera, tool overlays, labels and pointer targets in CSS
  // pixels. Only the scene's own drawing commands use the denser layout.
  drawFittedPanel(minWidth, draw) {
    const areaW = Math.max(120, this.width - this.insets.left - this.insets.right);
    const areaH = Math.max(120, this.height - this.insets.top - this.insets.bottom);
    const effW = areaH >= 320 ? areaW : Math.min(areaW, areaH * 2.1);
    const ratio = clamp((effW * this.zoom) / minWidth, 0.45, 1);
    if (ratio === 1) return draw(this);
    const panel = Object.create(this);
    panel.width = this.width / ratio;
    panel.height = this.height / ratio;
    panel.insets = Object.fromEntries(Object.entries(this.insets).map(([key, n]) => [key, n / ratio]));
    panel.dpr = this.dpr * ratio;
    panel.setView = (...args) => {
      this.setView(...args);
      panel.originX = this.originX / ratio;
      panel.originY = this.originY / ratio;
      panel.scale = this.scale / ratio;
      this.ctx.setTransform(panel.dpr, 0, 0, panel.dpr, 0, 0);
    };
    const queues = [
      [this._labels, ['x','y','anchorX','anchorY']],
      [this._handles, ['x','y']],
      [this._obstacles, ['x','y','w','h']],
      [this._arrowSegs, ['x1','y1','x2','y2']],
      ...(this._rawTextBoxes ? [[this._rawTextBoxes, ['x','y','w','h']]] : [])
    ];
    const starts = queues.map(([list]) => list.length);
    const prevActiveDpr = this._activePanelDpr;
    this._activePanelDpr = panel.dpr;
    this.ctx.save();
    this.ctx.setTransform(panel.dpr, 0, 0, panel.dpr, 0, 0);
    try {
      draw(panel);
    } finally {
      this._activePanelDpr = prevActiveDpr;
      this.ctx.restore();
      queues.forEach(([list, keys], i) => {
        for (const item of list.slice(starts[i])) for (const key of keys) item[key] *= ratio;
      });
    }
  }

  /** Configure world coordinate frame centered strictly inside the visible open stage (respecting floating HUD insets, zoom, pan & observer frame) */
  setView(centerWorldX = 0, centerWorldY = 0, worldWidth = 14, rulerUnit = '', worldHeight = worldWidth * 0.56) {
    this._rayPulseT = null;
    this.rulerUnit = rulerUnit;
    const effCX = centerWorldX + (this.frameOffsetWorld?.x || 0);
    const effCY = centerWorldY + (this.frameOffsetWorld?.y || 0);
    const ins = this.insets || { top: 96, right: 318, bottom: 72, left: 16 };
    const pad = this.width < 700 || this.height < 520 ? 2 : 4;
    const usableW = Math.max(24, this.width - ins.left - ins.right - pad * 2);
    const usableH = Math.max(24, this.height - ins.top - ins.bottom - pad * 2);
    const scaleX = usableW / worldWidth;
    const scaleY = usableH / worldHeight;
    const prevScale = this.scale;
    const prevOX = this.originX;
    const prevOY = this.originY;
    this.scale = Math.min(scaleX, scaleY) * this.zoom;
    this.originX = ins.left + pad + usableW * 0.5 - effCX * this.scale + this.panX;
    this.originY = ins.top + pad + usableH * 0.5 + effCY * this.scale + this.panY;

    // Immediately align backdrop + adaptive grid to this simulation's exact world frame on frame 1
    if (
      this._inFrame &&
      !this._viewAlignedThisFrame &&
      (Math.abs(this.scale - prevScale) > 1e-4 || Math.abs(this.originX - prevOX) > 0.05 || Math.abs(this.originY - prevOY) > 0.05)
    ) {
      this._drawBackdropAndGrid();
      if (typeof this._afterBackdrop === 'function') this._afterBackdrop();
    }
    this._viewAlignedThisFrame = true;
  }

  /** World (m) -> Screen (px) */
  toScreen(wx, wy) {
    return {
      x: this.originX + wx * this.scale,
      y: this.originY - wy * this.scale
    };
  }

  /** Screen (px) -> World (m) */
  toWorld(sx, sy) {
    return {
      x: (sx - this.originX) / this.scale,
      y: (this.originY - sy) / this.scale
    };
  }

  /** Register a screen-space rectangle obstacle that deferred labels should avoid */
  addObstacle(x, y, w, h) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) return;
    if (w <= 0 || h <= 0) return;
    if (!Array.isArray(this._obstacles)) this._obstacles = [];
    this._obstacles.push({ x, y, w, h });
  }

  _ensureRawTextTracker() {
    const ctx = this.ctx;
    if (!ctx || ctx.__labRawTextTracked || typeof ctx.fillText !== 'function') return;
    const origFillText = ctx.fillText.bind(ctx);
    const self = this;
    ctx.fillText = function trackedFillText(text, x, y, maxWidth) {
      if (self._trackRawText && self._rawTextBoxes && self._rawTextBoxes.length < 220) {
        const str = String(text ?? '').trim();
        const alpha = typeof ctx.globalAlpha === 'number' ? ctx.globalAlpha : 1;
        if (str.length > 0 && alpha >= 0.35 && Number.isFinite(x) && Number.isFinite(y)) {
          const parsed = parseCanvasFont(ctx.font);
          const m = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
          const dpr = self._activePanelDpr || self.dpr || 1;
          const sx = m ? Math.hypot(m.a, m.b) / dpr : 1;
          const sy = m ? Math.hypot(m.c, m.d) / dpr : 1;
          const isRotated = m ? (Math.abs(m.b) > 0.05 * dpr || Math.abs(m.c) > 0.05 * dpr) : false;
          const fontH = parsed.size * sy;
          if (!isRotated && fontH >= 6 && fontH <= 42) {
            const px = m ? (m.a * x + m.c * y + m.e) / dpr : x;
            const py = m ? (m.b * x + m.d * y + m.f) / dpr : y;
            let tw = (ctx.measureText(str)?.width ?? str.length * parsed.size * 0.56) * sx;
            if (Number.isFinite(maxWidth) && maxWidth > 0) tw = Math.min(tw, maxWidth * sx);
            if (tw >= 3 && tw < self.width * 0.9) {
              const align = ctx.textAlign || 'left';
              const x1 = align === 'center' ? px - tw * 0.5 : (align === 'right' || align === 'end' ? px - tw : px);
              const base = ctx.textBaseline || 'alphabetic';
              const y1 = base === 'middle' ? py - fontH * 0.5 : (base === 'top' || base === 'hanging' ? py : (base === 'bottom' || base === 'ideographic' ? py - fontH : py - fontH * 0.8));
              const x2 = x1 + tw;
              const y2 = y1 + fontH;
              const arr = self._rawTextBoxes;
              const prev = arr.length > 0 ? arr[arr.length - 1] : null;
              if (prev && Math.abs((y1 + y2) * 0.5 - (prev.y + prev.h * 0.5)) <= Math.max(fontH, prev.h) * 0.6 && x1 <= prev.x + prev.w + 5 && x2 >= prev.x - 3) {
                const nx1 = Math.min(prev.x, x1);
                const ny1 = Math.min(prev.y, y1);
                const nx2 = Math.max(prev.x + prev.w, x2);
                const ny2 = Math.max(prev.y + prev.h, y2);
                prev.x = nx1;
                prev.y = ny1;
                prev.w = nx2 - nx1;
                prev.h = ny2 - ny1;
              } else {
                arr.push({ x: x1, y: y1, w: tw, h: fontH });
              }
            }
          }
        }
      }
      if (!self.showLabels && self._trackRawText) return;
      return maxWidth !== undefined ? origFillText(text, x, y, maxWidth) : origFillText(text, x, y);
    };
    ctx.__labRawTextTracked = true;
  }

  beginFrame() {
    this._labels = [];
    this._arrowSegs = [];
    this._handles = [];
    this._drawnVectors = [];
    this._obstacles = [];
    this._rawTextBoxes = [];
    this._fbdObstacle = null;
    this._hasVirtualRays = false;
    this._inFrame = true;
    this._trackRawText = false;
    this._viewAlignedThisFrame = false;
    this._afterBackdrop = null;
    this.rulerUnit = '';
    this._ensureRawTextTracker();
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this._drawBackdropAndGrid();
    this._trackRawText = !this._skipBackdrop;
  }

  endFrame() {
    this._inFrame = false;
    this._trackRawText = false;
    if (this._skipBackdrop) {
      this.ctx.restore();
      return;
    }
    if (this.showFBD && this._drawnVectors.length > 0) {
      this._drawFbdSummaryCard();
    }
    if (this.showRayDecomp && this._hasVirtualRays) {
      this._drawRayDecompBadge();
    }
    const activeHandle = this._renderHandles();
    if (this.showLabels && this._labels.length > 0) {
      this._resolveAndDrawLabels();
    }
    if (activeHandle) {
      this._renderActiveHandleTooltip(activeHandle);
    }
    if (this.showProtractor) this._drawVirtualProtractor();
    if (this.showRuler) this._drawVirtualRuler();
    this.ctx.restore();
  }

  _drawFbdSummaryCard() {
    const ins = this.insets || { top: 102, right: 344, bottom: 78, left: 20 };
    const size = 112;
    const x = clamp(this.width - ins.right - size - 10, 12, Math.max(12, this.width - size - 12));
    const y = clamp(ins.top + 44, 12, Math.max(12, this.height - ins.bottom - size - 12));
    const cx = x + size * 0.5;
    const cy = y + size * 0.55;
    const ctx = this.ctx;
    this._fbdObstacle = { x, y, w: size, h: size };
    this.addObstacle(x, y, size, size);

    ctx.save();
    ctx.fillStyle = this.isDark ? 'rgba(9, 13, 22, 0.88)' : 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = this.colors.pillBorder;
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, x, y, size, size, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.colors.textMuted;
    ctx.font = '600 10px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Serbest cisim', cx, y + 13);

    // Crisp reference axis vectors (rotated if inclined plane active)
    const ang = this.fbdAxisAngleRad || 0;
    const axLen = 35;
    const drawMiniHead = (hx, hy, dirAng, len, hw) => {
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx - Math.cos(dirAng) * len + Math.sin(dirAng) * hw, hy - Math.sin(dirAng) * len - Math.cos(dirAng) * hw);
      ctx.lineTo(hx - Math.cos(dirAng) * len - Math.sin(dirAng) * hw, hy - Math.sin(dirAng) * len + Math.cos(dirAng) * hw);
      ctx.closePath();
      ctx.fill();
    };
    const xAxisEnd = { x: cx + Math.cos(ang) * axLen, y: cy - Math.sin(ang) * axLen };
    const yAxisEnd = { x: cx - Math.sin(ang) * axLen, y: cy - Math.cos(ang) * axLen };
    ctx.strokeStyle = this.colors.axis;
    ctx.fillStyle = this.colors.axis;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(ang) * (axLen - 4), cy + Math.sin(ang) * (axLen - 4));
    ctx.lineTo(xAxisEnd.x, xAxisEnd.y);
    ctx.moveTo(cx + Math.sin(ang) * (axLen - 4), cy + Math.cos(ang) * (axLen - 4));
    ctx.lineTo(yAxisEnd.x, yAxisEnd.y);
    ctx.stroke();
    ctx.setLineDash([]);
    drawMiniHead(xAxisEnd.x, xAxisEnd.y, -ang, 5, 2.3);
    drawMiniHead(yAxisEnd.x, yAxisEnd.y, -Math.PI / 2 - ang, 5, 2.3);
    ctx.font = '600 8.5px "Outfit", sans-serif';
    ctx.fillText(Math.abs(ang) > 0.015 ? '∥' : 'x', xAxisEnd.x + Math.cos(ang) * 6, xAxisEnd.y - Math.sin(ang) * 6 + 3);
    ctx.fillText(Math.abs(ang) > 0.015 ? '⊥' : 'y', yAxisEnd.x - Math.sin(ang) * 6, yAxisEnd.y - Math.cos(ang) * 6);
    ctx.globalAlpha = 1;

    const maxMag = Math.max(1e-4, ...this._drawnVectors.map((v) => Math.hypot(v.dx, v.dy)));
    for (const v of this._drawnVectors.slice(0, 6)) {
      const len = clamp((Math.hypot(v.dx, v.dy) / maxMag) * 32, 11, 32);
      const va = Math.atan2(-v.dy, v.dx);
      const ex = cx + Math.cos(va) * len;
      const ey = cy + Math.sin(va) * len;
      const headLen = 6.5;
      const sx = cx + Math.cos(va) * (len - headLen * 0.7);
      const sy = cy + Math.sin(va) * (len - headLen * 0.7);
      ctx.strokeStyle = v.color;
      ctx.fillStyle = v.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      drawMiniHead(ex, ey, va, headLen, 3.1);
    }
    ctx.fillStyle = this.colors.text;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawRayDecompBadge() {
    const ins = this.insets || { top: 102, right: 344, bottom: 78, left: 20 };
    const bw = 186;
    const bh = 28;
    let x = clamp(this.width - ins.right - bw - 10, 12, Math.max(12, this.width - bw - 12));
    let y = clamp(ins.top + 44, 12, Math.max(12, this.height - ins.bottom - bh - 10));
    const fbdObs = this._fbdObstacle;
    if (fbdObs) {
      const stackedY = fbdObs.y + fbdObs.h + 8;
      if (stackedY + bh <= this.height - ins.bottom - 8) {
        y = stackedY;
      } else {
        x = Math.max(12, fbdObs.x - bw - 8);
      }
    }
    this.addObstacle(x, y, bw, bh);

    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = this.isDark ? 'rgba(9, 13, 22, 0.90)' : 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, x, y, bw, bh, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = this.colors.text;
    ctx.font = '500 10px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('— Gerçek Işın   --- Sanal Uzantı', x + bw / 2, y + bh * 0.5);
    ctx.restore();
  }

  _getRulerLayout() {
    const scale = Math.max(1e-6, this.scale || 64);
    const maxAvail = Math.max(180, Math.min(320, (this.width || 960) - 48));
    const targetPx = Math.min(290, maxAvail);
    const rawMajor = (targetPx / 5) / scale;
    const pow10 = Math.pow(10, Math.floor(Math.log10(rawMajor)));
    const stepCandidates = [0.5, 1, 2, 5, 10].map((m) => m * pow10);
    const countCandidates = [4, 5, 6, 8, 10];
    let best = { majorStep: pow10, majorCount: 5, lenPx: 5 * pow10 * scale, score: Infinity };
    for (const majorStep of stepCandidates) {
      for (const majorCount of countCandidates) {
        const lenPx = majorCount * majorStep * scale;
        const inBand = lenPx >= 260 && lenPx <= 320;
        const penalty = inBand ? 0 : 1000;
        const countBias = Math.abs(majorCount - 5) * 8;
        const score = penalty + Math.abs(lenPx - targetPx) + countBias;
        if (score < best.score) {
          best = { majorStep, majorCount, lenPx, score };
        }
      }
    }
    const worldLen = best.majorStep * best.majorCount;
    return { majorStep: best.majorStep, majorCount: best.majorCount, worldLen, lenPx: best.lenPx };
  }

  /** Built-in Draggable & Rotatable Virtual Metric Ruler calibrated to lab.scale */
  _drawVirtualRuler() {
    const ctx = this.ctx;
    const r = this.ruler;
    const { majorStep, majorCount, lenPx } = this._getRulerLayout();
    const h = 42;

    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.angleRad);

    // Translucent precision acrylic body
    ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = this.isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.88)';
    this._roundRect(ctx, 0, 0, lenPx, h, 7);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = this.isDark ? 'rgba(56, 189, 248, 0.65)' : 'rgba(37, 99, 235, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Adaptive 1-2-5 metric tick marks
    ctx.strokeStyle = this.isDark ? '#e2e8f0' : '#0f172a';
    ctx.fillStyle = this.isDark ? '#cbd5e1' : '#334155';
    ctx.font = '600 9.5px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';

    const majorPx = majorStep * this.scale;
    const subPerMajor = majorPx >= 72 ? 10 : 5;
    const totalSteps = majorCount * subPerMajor;
    for (let i = 0; i <= totalSteps; i++) {
      const u = (i / subPerMajor) * majorStep;
      const tx = u * this.scale;
      const isMajor = i % subPerMajor === 0;
      const isHalf = !isMajor && subPerMajor === 10 && i % 5 === 0;
      const tickH = isMajor ? 14 : (isHalf ? 10 : 6);
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(tx, 0);
      ctx.lineTo(tx, tickH);
      ctx.stroke();
      if (isMajor) {
        const cleanVal = Math.abs(u) < 1e-12 ? 0 : Number(u.toPrecision(4));
        ctx.fillText(String(cleanVal), clamp(tx, 9, Math.max(9, lenPx - 9)), 25);
      }
    }

    if (lenPx >= 70) {
      ctx.textAlign = 'left';
      drawRichCtxText(ctx, this.rulerUnit || 'Sahne birimi', 8, 37, lenPx - 28);
    }

    // Right-end rotation grip handle
    ctx.fillStyle = PALETTE.cyan;
    ctx.beginPath();
    ctx.arc(Math.max(8, lenPx - 14), h * 0.5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  /** Built-in Draggable 360° Virtual Protractor */
  _drawVirtualProtractor() {
    const ctx = this.ctx;
    const p = this.protractor;
    const R = p.radius;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Outer acrylic ring
    ctx.fillStyle = this.isDark ? 'rgba(15, 23, 42, 0.62)' : 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.isDark ? 'rgba(56, 189, 248, 0.7)' : 'rgba(37, 99, 235, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Subtle inner reference circle
    ctx.strokeStyle = this.isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.52, 0, Math.PI * 2);
    ctx.stroke();

    // Inner crosshair
    ctx.strokeStyle = this.isDark ? 'rgba(148, 163, 184, 0.4)' : 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-R, 0); ctx.lineTo(R, 0);
    ctx.moveTo(0, -R); ctx.lineTo(0, R);
    ctx.stroke();

    // 5°, 15°, 30°, and 45°/90° radial ticks + 30° angle labels
    ctx.font = '600 9px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (-deg * Math.PI) / 180;
      const is90 = deg % 90 === 0;
      const is45 = deg % 45 === 0 && !is90;
      const is30 = deg % 30 === 0;
      const is15 = deg % 15 === 0;
      const len = is30 ? 12 : (is45 ? 10 : (is15 ? 8 : 4));
      ctx.strokeStyle = (is30 || is45) ? (is90 ? PALETTE.amber : PALETTE.cyan) : (this.isDark ? 'rgba(226,232,240,0.45)' : 'rgba(15,23,42,0.4)');
      ctx.lineWidth = is90 ? 1.7 : (is30 || is45 ? 1.3 : 0.9);
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * (R - len), Math.sin(rad) * (R - len));
      ctx.lineTo(Math.cos(rad) * R, Math.sin(rad) * R);
      ctx.stroke();

      if (is30) {
        ctx.fillStyle = this.isDark ? '#e2e8f0' : '#0f172a';
        ctx.fillText(`${deg}°`, Math.cos(rad) * (R - 23), Math.sin(rad) * (R - 23));
      }
    }

    // Center drag dot
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawGrid(stepWorld = 1, targetCtx = null) {
    const ctx = targetCtx || this.ctx;
    const c = this.colors;
    const scale = Math.max(1e-4, this.scale || 64);

    // Adaptive 1-2-5 world step so the crisp grid is ALWAYS visible at any zoom & any worldWidth (target ~38px)
    const rawStep = 38 / scale;
    const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / pow10;
    let niceStep = pow10;
    if (norm > 5) niceStep = 10 * pow10;
    else if (norm > 2) niceStep = 5 * pow10;
    else if (norm > 1) niceStep = 2 * pow10;

    const effStep = stepWorld > 0 && stepWorld * scale >= 24 && stepWorld * scale <= 96 ? stepWorld : niceStep;
    const pxStep = effStep * scale;
    if (!Number.isFinite(pxStep) || pxStep < 10) return;

    const minWX = Math.floor((0 - this.originX) / pxStep) - 1;
    const maxWX = Math.ceil((this.width - this.originX) / pxStep) + 1;
    const minWY = Math.floor((this.originY - this.height) / pxStep) - 1;
    const maxWY = Math.ceil(this.originY / pxStep) + 1;

    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = c.gridMinor;
    ctx.beginPath();
    for (let ix = minWX; ix <= maxWX; ix++) {
      if (ix % 2 === 0) continue;
      const sx = Math.round(this.originX + ix * pxStep) + 0.5;
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, this.height);
    }
    for (let iy = minWY; iy <= maxWY; iy++) {
      if (iy % 2 === 0) continue;
      const sy = Math.round(this.originY - iy * pxStep) + 0.5;
      ctx.moveTo(0, sy);
      ctx.lineTo(this.width, sy);
    }
    ctx.stroke();

    ctx.strokeStyle = c.gridMajor;
    ctx.beginPath();
    for (let ix = minWX; ix <= maxWX; ix++) {
      if (ix % 2 !== 0) continue;
      const sx = Math.round(this.originX + ix * pxStep) + 0.5;
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, this.height);
    }
    for (let iy = minWY; iy <= maxWY; iy++) {
      if (iy % 2 !== 0) continue;
      const sy = Math.round(this.originY - iy * pxStep) + 0.5;
      ctx.moveTo(0, sy);
      ctx.lineTo(this.width, sy);
    }
    ctx.stroke();

    // Crisp 5px optical fiducial '+' crosshairs at major grid intersections when spaced cleanly
    if (pxStep >= 24 && (maxWX - minWX) * (maxWY - minWY) <= 1200) {
      ctx.strokeStyle = this.isDark ? 'rgba(186, 204, 224, 0.24)' : 'rgba(30, 41, 59, 0.20)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let ix = minWX; ix <= maxWX; ix++) {
        if (ix % 2 !== 0) continue;
        const sx = Math.round(this.originX + ix * pxStep) + 0.5;
        for (let iy = minWY; iy <= maxWY; iy++) {
          if (iy % 2 !== 0) continue;
          const sy = Math.round(this.originY - iy * pxStep) + 0.5;
          ctx.moveTo(sx - 2.5, sy);
          ctx.lineTo(sx + 2.5, sy);
          ctx.moveTo(sx, sy - 2.5);
          ctx.lineTo(sx, sy + 2.5);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawAxes(xLabel = 'x (m)', yLabel = 'y (m)') {
    const ctx = this.ctx;
    const c = this.colors;
    const ins = this.insets || { top: 102, right: 344, bottom: 78, left: 20 };
    const leftX = ins.left + 12;
    const rightX = Math.max(leftX + 12, this.width - ins.right - 12);
    const topY = ins.top + 6;
    const botY = Math.max(topY + 12, this.height - ins.bottom - 6);
    const axisX = clamp(this.originX, leftX, rightX);
    const axisY = clamp(this.originY, topY, botY);
    const labelSize = globalThis.document?.body?.classList?.contains('smartboard-mode') ? 15 : 12;

    ctx.save();
    ctx.strokeStyle = c.axis;
    ctx.fillStyle = c.axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(leftX, axisY);
    ctx.lineTo(rightX - 5, axisY);
    ctx.moveTo(axisX, botY);
    ctx.lineTo(axisX, topY + 5);
    ctx.stroke();

    // Fine technical graduation ticks along axes (no extra text)
    const tickPx = Math.max(24, this.scale || 64);
    if (Number.isFinite(tickPx) && tickPx >= 24) {
      const worldTick = tickPx > 110 ? 0.5 : (tickPx < 36 ? 2 : 1);
      const step = worldTick * this.scale;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      for (let sx = axisX + step; sx < rightX - 12; sx += step) {
        const rx = Math.round(sx) + 0.5;
        ctx.moveTo(rx, axisY - 2.5);
        ctx.lineTo(rx, axisY + 2.5);
      }
      for (let sx = axisX - step; sx > leftX + 6; sx -= step) {
        const rx = Math.round(sx) + 0.5;
        ctx.moveTo(rx, axisY - 2.5);
        ctx.lineTo(rx, axisY + 2.5);
      }
      for (let sy = axisY - step; sy > topY + 12; sy -= step) {
        const ry = Math.round(sy) + 0.5;
        ctx.moveTo(axisX - 2.5, ry);
        ctx.lineTo(axisX + 2.5, ry);
      }
      for (let sy = axisY + step; sy < botY - 6; sy += step) {
        const ry = Math.round(sy) + 0.5;
        ctx.moveTo(axisX - 2.5, ry);
        ctx.lineTo(axisX + 2.5, ry);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Crisp filled technical triangular arrowheads
    ctx.beginPath();
    ctx.moveTo(rightX, axisY);
    ctx.lineTo(rightX - 8, axisY - 3.6);
    ctx.lineTo(rightX - 6.4, axisY);
    ctx.lineTo(rightX - 8, axisY + 3.6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(axisX, topY);
    ctx.lineTo(axisX - 3.6, topY + 8);
    ctx.lineTo(axisX, topY + 6.4);
    ctx.lineTo(axisX + 3.6, topY + 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = c.textMuted;
    const xLabelY = clamp(axisY - labelSize, topY + labelSize, botY - 8);
    const yLabelWidth = measureRichText(ctx, yLabel, labelSize, '600').width;
    const yLabelX = clamp(axisX + 8, leftX + 4, Math.max(leftX + 4, rightX - yLabelWidth - 4));
    drawRichText(ctx, xLabel, rightX - 5, xLabelY, labelSize, '600', 'right');
    drawRichText(ctx, yLabel, yLabelX, topY + labelSize, labelSize, '600', 'left');
    ctx.restore();
  }

  /** Ground floor with studio workbench bevel & architectural hatching */
  drawGround(yWorld = 0, xMin = -12, xMax = 12) {
    const ctx = this.ctx;
    const c = this.colors;
    const p1 = this.toScreen(xMin, yWorld);
    const p2 = this.toScreen(xMax, yWorld);
    const h = 26;
    const w = p2.x - p1.x;

    ctx.save();
    const benchGrad = ctx.createLinearGradient(0, p1.y, 0, p1.y + h);
    benchGrad.addColorStop(0, c.groundFill);
    benchGrad.addColorStop(0.22, this._shadeColor(c.groundFill, this.isDark ? 10 : -4));
    benchGrad.addColorStop(1, this._shadeColor(c.groundFill, -22));
    ctx.fillStyle = benchGrad;
    ctx.fillRect(p1.x, p1.y, w, h);

    // Subtle oak grain or metallic sheen tint
    if (this._oakPat) {
      ctx.save();
      ctx.globalAlpha = this.isDark ? 0.10 : 0.14;
      ctx.translate(p1.x, p1.y);
      ctx.fillStyle = this._oakPat;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Top specular chamfer strip & machined recessed groove
    ctx.fillStyle = this.isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(p1.x, p1.y + 1, w, 3);
    ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.24)' : 'rgba(15, 23, 42, 0.09)';
    ctx.fillRect(p1.x, p1.y + 4.5, w, 1.2);

    // Architectural diagonal hatching strokes (primary + fine secondary shadow)
    ctx.save();
    ctx.beginPath();
    ctx.rect(p1.x, p1.y + 2, w, h - 2);
    ctx.clip();
    ctx.strokeStyle = c.gridMajor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = p1.x - 10; x < p2.x + 14; x += 10) {
      ctx.moveTo(x, p1.y + 2);
      ctx.lineTo(x - 12, p1.y + h);
    }
    ctx.stroke();
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    for (let x = p1.x - 10; x < p2.x + 14; x += 20) {
      ctx.moveTo(x - 12, p1.y + 2);
      ctx.lineTo(x, p1.y + h);
    }
    ctx.stroke();
    ctx.restore();

    // Subtle brushed-brass inlay accent filament & recessed datum anchor rivets
    const gTrim = ctx.createLinearGradient(p1.x, 0, p2.x, 0);
    gTrim.addColorStop(0, 'rgba(217, 169, 68, 0.08)');
    gTrim.addColorStop(0.5, this.isDark ? 'rgba(217, 169, 68, 0.36)' : 'rgba(180, 128, 36, 0.34)');
    gTrim.addColorStop(1, 'rgba(217, 169, 68, 0.08)');
    ctx.fillStyle = gTrim;
    ctx.fillRect(p1.x, p1.y + 5.8, w, 1.3);
    if (w >= 140) {
      const step = Math.max(96, Math.min(165, w / Math.max(2, Math.floor(w / 130))));
      for (let rx = p1.x + step * 0.5; rx <= p2.x - 24; rx += step) {
        ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.22)';
        ctx.beginPath();
        ctx.arc(rx, p1.y + h * 0.56 + 0.6, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = this.isDark ? 'rgba(217, 169, 68, 0.55)' : 'rgba(180, 128, 36, 0.52)';
        ctx.beginPath();
        ctx.arc(rx - 0.3, p1.y + h * 0.56, 1.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Cast underside lip shadow + dual-layer studio ambient drop fade
    ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.44)' : 'rgba(15, 23, 42, 0.16)';
    ctx.fillRect(p1.x, p1.y + h - 3.0, w, 3.0);
    const contactG = ctx.createLinearGradient(0, p1.y + h, 0, p1.y + h + 4);
    contactG.addColorStop(0, this.isDark ? 'rgba(2, 6, 23, 0.42)' : 'rgba(15, 23, 42, 0.14)');
    contactG.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = contactG;
    ctx.fillRect(p1.x, p1.y + h, w, 4);
    const dropG = ctx.createLinearGradient(0, p1.y + h, 0, p1.y + h + 12);
    dropG.addColorStop(0, this.isDark ? 'rgba(2, 6, 23, 0.24)' : 'rgba(15, 23, 42, 0.08)');
    dropG.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = dropG;
    ctx.fillRect(p1.x, p1.y + h, w, 12);

    // Top datum line with subtle brushed specular crest
    ctx.strokeStyle = c.groundLine;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.strokeStyle = this.isDark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y + 1.2);
    ctx.lineTo(p2.x, p2.y + 1.2);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * PhET / 3Blue1Brown-grade Anti-Aliased Vector Arrow
   * Exact tip-to-tail proportional geometry + deferred collision-free pill badge!
   */
  drawVector(wx, wy, dx, dy, opts = {}) {
    if (!this.showVectors && !opts.alwaysVisible) return;
    const mag = Math.hypot(dx, dy);
    if (mag < 1e-4) return;

    const p1 = this.toScreen(wx, wy);
    const p2 = this.toScreen(wx + dx, wy + dy);
    const lenPx = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    if (lenPx < 6) return;

    const color = opts.color || PALETTE.red;
    const lineW = opts.width || clamp(lenPx * 0.045, 2.4, 3.8);
    const headLen = clamp(lenPx * 0.26, 9, 17);
    const headW = headLen * 0.56;
    const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

    const shaftEndX = p2.x - Math.cos(angle) * (headLen * 0.82);
    const shaftEndY = p2.y - Math.sin(angle) * (headLen * 0.82);

    const ctx = this.ctx;
    ctx.save();

    if (this.showFBD) {
      this._drawnVectors.push({ dx, dy, color, label: opts.label || '' });
    }

    // FBD Mode: Tilted incline (parallel/normal) or Orthogonal X/Y vector component projections & live angle arc
    if (this.showFBD && Math.abs(this.fbdAxisAngleRad) > 0.015 && mag > 0.15 && Math.abs(dx) < Math.abs(dy) * 0.25) {
      // Gravity/vertical vector decomposed along inclined plane axes (F_par, F_perp)
      const a = this.fbdAxisAngleRad;
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      const fPar = dx * ux + dy * uy;
      const fPerp = -dx * uy + dy * ux;
      const pPar = this.toScreen(wx + fPar * ux, wy + fPar * uy);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(pPar.x, pPar.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.moveTo(p1.x, p1.y);
      const pPerp = this.toScreen(wx - fPerp * uy, wy + fPerp * ux);
      ctx.lineTo(pPerp.x, pPerp.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const symPar = this._fbdCompLabel(opts.label, 'G', '∥');
      const symPerp = this._fbdCompLabel(opts.label, 'G', '⊥');
      const parOutX = pPar.x - p2.x;
      const parOutY = pPar.y - p2.y;
      const parOutLen = Math.max(1, Math.hypot(parOutX, parOutY));
      const perpOutX = pPerp.x - p2.x;
      const perpOutY = pPerp.y - p2.y;
      const perpOutLen = Math.max(1, Math.hypot(perpOutX, perpOutY));
      this._drawTextHalo(
        symPar,
        (p1.x + pPar.x) * 0.5 + (parOutX / parOutLen) * 14,
        (p1.y + pPar.y) * 0.5 + (parOutY / parOutLen) * 14,
        color,
        10.5
      );
      this._drawTextHalo(
        symPerp,
        (p1.x + pPerp.x) * 0.5 + (perpOutX / perpOutLen) * 16,
        (p1.y + pPerp.y) * 0.5 + (perpOutY / perpOutLen) * 14,
        color,
        10.5
      );
      ctx.restore();
    } else if (this.showFBD && Math.abs(p2.x - p1.x) > 16 && Math.abs(p2.y - p1.y) > 16) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      // Horizontal component (p1 -> (p2.x, p1.y))
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p1.y);
      // Vertical component ((p2.x, p1.y) -> p2)
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Right-angle corner tick at (p2.x, p1.y)
      ctx.setLineDash([]);
      const sq = 7;
      const sx = p2.x > p1.x ? -sq : sq;
      const sy = p2.y > p1.y ? sq : -sq;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p2.x + sx, p1.y);
      ctx.lineTo(p2.x + sx, p1.y + sy);
      ctx.lineTo(p2.x, p1.y + sy);
      ctx.stroke();

      // Angle arc at origin p1 relative to horizontal
      const horizAngle = p2.x >= p1.x ? 0 : Math.PI;
      let diff = angle - horizAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const arcR = clamp(lenPx * 0.28, 16, 30);
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, arcR, horizAngle, horizAngle + diff, diff < 0);
      ctx.stroke();

      // Live acute angle readout + component labels with collision-safe halos
      const deg = Math.round(Math.abs(Math.atan2(dy, dx) * 180 / Math.PI));
      const acuteDeg = deg > 90 ? 180 - deg : deg;
      const midArc = horizAngle + diff * 0.5;
      const tx = p1.x + Math.cos(midArc) * (arcR + 14);
      const ty = p1.y + Math.sin(midArc) * (arcR + 14);
      ctx.font = '600 10px "JetBrains Mono", monospace';
      this._drawTextHalo(`${acuteDeg}°`, tx, ty, color, 10);

      const symX = this._fbdCompLabel(opts.label, 'V', 'x');
      const symY = this._fbdCompLabel(opts.label, 'V', 'y');
      this._drawTextHalo(symX, (p1.x + p2.x) * 0.5, p1.y + (p2.y > p1.y ? -12 : 12), color, 10.5);
      this._drawTextHalo(
        symY,
        p2.x + (p2.x > p1.x ? 10 : -10),
        (p1.y + p2.y) * 0.5,
        color,
        10.5,
        p2.x > p1.x ? 'left' : 'right'
      );
      ctx.restore();
    }

    // Soft offset studio drop shadow beneath arrow shaft
    ctx.strokeStyle = this.isDark ? 'rgba(0, 0, 0, 0.38)' : 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = lineW + 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y + 1.8);
    ctx.lineTo(shaftEndX, shaftEndY + 1.8);
    ctx.stroke();

    // Crisp contrast halo so vectors pop cleanly over any apparatus
    ctx.strokeStyle = this.isDark ? 'rgba(11, 17, 32, 0.72)' : 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = lineW + 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(shaftEndX, shaftEndY);
    ctx.stroke();

    // Main vector shaft with subtle longitudinal illumination gradient
    const shaftGrad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
    shaftGrad.addColorStop(0, this._shadeColor(color, this.isDark ? -14 : -10));
    shaftGrad.addColorStop(0.6, color);
    shaftGrad.addColorStop(1, this._shadeColor(color, this.isDark ? 18 : 6));
    ctx.strokeStyle = shaftGrad;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(shaftEndX, shaftEndY);
    ctx.stroke();

    // Fine top-edge specular filament along shaft
    if (lineW >= 2.2 && lenPx > 14) {
      const nOffX = -Math.sin(angle) * (lineW * 0.24);
      const nOffY = Math.cos(angle) * (lineW * 0.24);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = Math.max(0.65, lineW * 0.24);
      ctx.beginPath();
      ctx.moveTo(p1.x + nOffX, p1.y + nOffY);
      ctx.lineTo(shaftEndX + nOffX, shaftEndY + nOffY);
      ctx.stroke();
    }

    // Precision ringed tail origin dot
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, lineW * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.isDark ? 'rgba(11, 17, 32, 0.72)' : 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, Math.max(0.8, lineW * 0.32), 0, Math.PI * 2);
    ctx.fill();

    // Machined aerodynamic arrowhead triangle with subtle upper wing highlight
    ctx.translate(p2.x, p2.y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-headLen, -headW);
    ctx.lineTo(-headLen * 0.78, 0);
    ctx.lineTo(-headLen, headW);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-headLen * 0.94, -headW * 0.86);
    ctx.lineTo(-headLen * 0.76, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = this.isDark ? 'rgba(11, 17, 32, 0.65)' : 'rgba(255, 255, 255, 0.86)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-headLen, -headW);
    ctx.lineTo(-headLen * 0.78, 0);
    ctx.lineTo(-headLen, headW);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Register arrow segment for label-vs-arrow anti-collision
    this._arrowSegs.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });

    if (opts.label) {
      const offsetDist = 18;
      const lx = p2.x + Math.cos(angle) * offsetDist;
      const ly = p2.y + Math.sin(angle) * offsetDist;
      this.queueLabel(opts.label, lx, ly, {
        color,
        anchorX: p2.x,
        anchorY: p2.y,
        isVector: true,
        screenCoords: true
      });
    }
  }

  /**
   * Optical Light Ray with glowing beam + mid-ray directional chevron (NOT a force arrow!)
   */
  drawLightRay(wx1, wy1, wx2, wy2, opts = {}) {
    const p1 = this.toScreen(wx1, wy1);
    const p2 = this.toScreen(wx2, wy2);
    const color = opts.color || '#ef4444';
    const dashed = Boolean(opts.dashed);
    const width = opts.width ?? (dashed ? 1.8 : 2.4);
    const decomp = this.showRayDecomp;
    const ctx = this.ctx;
    if (dashed) this._hasVirtualRays = true;

    ctx.save();
    if (dashed) {
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = decomp ? '#38bdf8' : color;
      ctx.globalAlpha = decomp ? 0.92 : 0.65;
      ctx.lineWidth = decomp ? Math.max(width, 2.4) : width;
    } else {
      // 3-pass physical Gaussian laser beam profile
      ctx.lineCap = 'round';
      // Pass 1: wide restrained atmospheric scatter sheath
      ctx.strokeStyle = color;
      ctx.globalAlpha = decomp ? 0.13 : (this.isDark ? 0.12 : 0.085);
      ctx.lineWidth = width + (decomp ? 12 : 9.6);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Pass 2: saturated tight laser halo
      ctx.globalAlpha = decomp ? 0.30 : (this.isDark ? 0.28 : 0.20);
      ctx.lineWidth = width + (decomp ? 6.0 : 4.4);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Pass 3: crisp core beam
      ctx.globalAlpha = 0.96;
      ctx.lineWidth = width;
    }

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    if (!dashed && width >= 1.5) {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = this.isDark ? 0.68 : 0.46;
      ctx.lineWidth = Math.max(0.7, width * 0.34);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();
    }

    // Optical wavefront ticks along real rays when ray decomposition layer is active
    if (!dashed && decomp) {
      const lenPx = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      const nx = -Math.sin(ang) * 5;
      const ny = Math.cos(ang) * 5;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([]);
      for (let d = 26; d < lenPx - 16; d += 28) {
        const fx = p1.x + Math.cos(ang) * d;
        const fy = p1.y + Math.sin(ang) * d;
        ctx.beginPath();
        ctx.moveTo(fx - nx, fy - ny);
        ctx.lineTo(fx + nx, fy + ny);
        ctx.stroke();
      }
    }

    // Animated directional photon wave-packet pulses along real rays
    const rayPulseT = typeof opts.pulseT === 'number' ? opts.pulseT : this._rayPulseT;
    if (!dashed && typeof rayPulseT === 'number' && Number.isFinite(rayPulseT)) {
      const lenPx = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (lenPx > 18) {
        const speed = opts.pulseSpeed ?? 0.55;
        const count = Math.max(1, Math.min(4, Math.round(lenPx / 120)));
        const rDot = clamp(width * 0.85, 1.8, 3.0);
        const rayAng = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        ctx.save();
        ctx.setLineDash([]);
        for (let i = 0; i < count; i++) {
          const u = (((rayPulseT * speed) + i / count) % 1 + 1) % 1;
          const px = p1.x + (p2.x - p1.x) * u;
          const py = p1.y + (p2.y - p1.y) * u;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rayAng);
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.36;
          ctx.beginPath();
          ctx.ellipse(0, 0, rDot * 3.4, rDot * 1.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.90;
          ctx.beginPath();
          ctx.ellipse(0, 0, rDot * 1.9, rDot * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
    }

    // Delicate mid-ray directional chevron '>'
    if (!dashed && opts.chevron !== false) {
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5;
      const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      ctx.setLineDash([]);
      ctx.translate(mx, my);
      ctx.rotate(ang);
      ctx.strokeStyle = this.isDark ? 'rgba(2, 6, 23, 0.42)' : 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 3.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -5);
      ctx.lineTo(3, 0);
      ctx.lineTo(-6, 5);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  setRayPulse(t) {
    this._rayPulseT = Number.isFinite(t) ? t : null;
  }

  /** Machined metallic mass block with beveled highlight, rivets & centered etched label */
  drawBlock(wx, wy, wWorld, hWorld, opts = {}) {
    const p = this.toScreen(wx, wy);
    const pw = wWorld * this.scale;
    const ph = hWorld * this.scale;
    const angle = -(opts.angleRad || 0);
    const fill = opts.color || '#3b82f6';
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);

    // Dual-layer studio elevation & contact shadow
    const radius = Math.min(10, Math.max(5, Math.min(pw, ph) * 0.14));
    ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.24)' : 'rgba(15, 23, 42, 0.09)';
    this._roundRect(ctx, -pw / 2 + 2.5, -ph / 2 + 7, pw, ph, radius);
    ctx.fill();
    ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.40)' : 'rgba(15, 23, 42, 0.18)';
    this._roundRect(ctx, -pw / 2 + 0.8, -ph / 2 + 2.8, pw, ph, radius);
    ctx.fill();

    const grad = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
    grad.addColorStop(0, this._shadeColor(fill, 34));
    grad.addColorStop(0.12, this._shadeColor(fill, 15));
    grad.addColorStop(0.42, fill);
    grad.addColorStop(0.78, this._shadeColor(fill, -18));
    grad.addColorStop(1, this._shadeColor(fill, -42));
    ctx.fillStyle = grad;

    this._roundRect(ctx, -pw / 2, -ph / 2, pw, ph, radius);
    ctx.fill();

    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.clip();
    if (this._steelPat) {
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = this._steelPat;
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    }
    if (pw >= 22 && ph >= 16) {
      const chamfer = ctx.createLinearGradient(-pw / 2, 0, pw / 2, 0);
      chamfer.addColorStop(0, 'rgba(255,255,255,.27)');
      chamfer.addColorStop(0.10, 'rgba(255,255,255,0)');
      chamfer.addColorStop(0.88, 'rgba(0,0,0,0)');
      chamfer.addColorStop(1, 'rgba(0,0,0,.28)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = chamfer;
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    }
    // Crisp top rounded specular chamfer bar (matches Figma KutleBlok)
    const bevelPad = Math.max(3, pw * 0.06);
    const bevelH = Math.max(4, ph * 0.17);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.27)';
    this._roundRect(ctx, -pw / 2 + bevelPad, -ph / 2 + 3, Math.max(4, pw - bevelPad * 2), bevelH, Math.min(5, bevelH * 0.45));
    ctx.fill();
    // Subtle lower bounce-light rim strip
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(-pw / 2 + bevelPad, ph / 2 - 3, Math.max(2, pw - bevelPad * 2), 1.6);
    if (pw >= 40 && ph >= 32) {
      const rx = pw / 2 - 6.5;
      const ry = ph / 2 - 6.5;
      for (const sx of [-rx, rx]) {
        for (const sy of [-ry, ry]) {
          // Recessed socket shadow
          ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
          ctx.beginPath();
          ctx.arc(sx, sy + 0.6, 2.3, 0, Math.PI * 2);
          ctx.fill();
          // Machined stainless rivet head
          const rg = ctx.createRadialGradient(sx - 0.6, sy - 0.6, 0.2, sx, sy, 2.0);
          rg.addColorStop(0, 'rgba(248, 250, 252, 0.85)');
          rg.addColorStop(0.6, 'rgba(148, 163, 184, 0.65)');
          rg.addColorStop(1, 'rgba(30, 41, 59, 0.72)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.9, 0, Math.PI * 2);
          ctx.fill();
          // Tiny hex socket recess
          ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
          ctx.beginPath();
          ctx.arc(sx, sy, 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = this.isDark ? 'rgba(255, 255, 255, 0.34)' : this._shadeColor(fill, -46);
    ctx.lineWidth = 1.4;
    this._roundRect(ctx, -pw / 2, -ph / 2, pw, ph, radius);
    ctx.stroke();

    // Crisp 1px inner top-edge bevel highlight
    if (pw >= 18 && ph >= 14) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-pw / 2 + radius + 1, -ph / 2 + 1.2);
      ctx.lineTo(pw / 2 - radius - 1, -ph / 2 + 1.2);
      ctx.stroke();
    }

    if (opts.hookRing && pw >= 18) {
      const hr = Math.max(5, ph * 0.13);
      const hy = -ph / 2 - Math.max(5, ph * 0.12);
      ctx.save();
      // Threaded brass collar seat
      const collarW = Math.max(8, hr * 1.4);
      const cg = ctx.createLinearGradient(-collarW * 0.5, 0, collarW * 0.5, 0);
      cg.addColorStop(0, '#78350f');
      cg.addColorStop(0.45, '#fde68a');
      cg.addColorStop(1, '#92400e');
      ctx.fillStyle = cg;
      ctx.fillRect(-collarW * 0.5, -ph / 2 - 3.5, collarW, 4);
      // 3D metallic lifting eyelet ring
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.lineWidth = Math.max(3.2, pw * 0.075);
      ctx.beginPath();
      ctx.arc(0, hy + 0.8, hr, 0, Math.PI * 2);
      ctx.stroke();
      const ringG = ctx.createLinearGradient(-hr, hy - hr, hr, hy + hr);
      ringG.addColorStop(0, '#fef3c7');
      ringG.addColorStop(0.45, '#d97706');
      ringG.addColorStop(1, '#78350f');
      ctx.strokeStyle = ringG;
      ctx.lineWidth = Math.max(2.3, pw * 0.058);
      ctx.beginPath();
      ctx.arc(0, hy, hr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (opts.label && pw >= 14) {
      const lum = this._getColorLuminance(fill);
      const whiteContrast = 1.05 / (lum + 0.05);
      const darkContrast = (lum + 0.05) / 0.059;
      const maxLabelW = Math.max(8, pw - 8);
      const baseTextW = measureRichText(ctx, opts.label, 12, '700').width;
      const rawFit = baseTextW > maxLabelW ? maxLabelW / Math.max(1, baseTextW) : 1;
      const fontSize = clamp(12 * rawFit, 6.0, 12);
      const textW = fontSize === 12 ? baseTextW : measureRichText(ctx, opts.label, fontSize, '700').width;
      const fit = textW > maxLabelW ? clamp(maxLabelW / Math.max(1, textW), 0.35, 1) : 1;
      const needsPill = Math.max(whiteContrast, darkContrast) < 5.2 || (lum >= 0.06 && lum <= 0.55);
      ctx.save();
      if (needsPill) {
        const pillW = Math.min(pw - 2, textW * fit + 8);
        const pillH = Math.min(ph - 3, fontSize + 5);
        const pr = Math.min(4, pillH * 0.38);
        // Engraved dark anodized aluminum nameplate with top shadow + bottom glint
        const plateG = ctx.createLinearGradient(0, 1 - pillH * 0.5, 0, 1 + pillH * 0.5);
        plateG.addColorStop(0, 'rgba(9, 13, 22, 0.90)');
        plateG.addColorStop(1, 'rgba(20, 29, 44, 0.86)');
        ctx.fillStyle = plateG;
        this._roundRect(ctx, -pillW * 0.5, 1 - pillH * 0.5, pillW, pillH, pr);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 0.8;
        this._roundRect(ctx, -pillW * 0.5, 1 - pillH * 0.5, pillW, pillH, pr);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
      } else {
        ctx.fillStyle = darkContrast > whiteContrast ? '#0f172a' : '#f8fafc';
      }
      if (fit < 1) ctx.scale(fit, 1);
      drawRichText(ctx, opts.label, 0, 1, fontSize, '700', 'center');
      ctx.restore();
    }
    ctx.restore();
  }

  /** Insulated panel with four captive brass mounting screws. */
  drawCircuitPanel(left, top, right, bottom) {
    const a = this.toScreen(left, top);
    const b = this.toScreen(right, bottom);
    const x0 = Math.min(a.x, b.x);
    const y0 = Math.min(a.y, b.y);
    const w = Math.abs(b.x - a.x);
    const h = Math.abs(b.y - a.y);
    if (w < 2 || h < 2 || !this.ctx) return;
    const { ctx } = this;
    const gradient = ctx.createLinearGradient(x0, y0, x0, y0 + h);
    gradient.addColorStop(0, this.isDark ? '#243945' : '#f8fcfb');
    gradient.addColorStop(1, this.isDark ? '#142631' : '#e2edee');
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.strokeStyle = this.isDark ? '#55747e' : '#90aaae';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, h, Math.max(0, Math.min(12, w / 12, h / 12)));
    ctx.shadowColor = this.isDark ? '#0005' : '#214c5026';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();
    const rOuter = Math.max(0, Math.min(12, w / 12, h / 12));
    if (w > 18 && h > 18) {
      if(!this.exhibitHighContrast){
        ctx.save();
        ctx.clip();
        materialDetail(ctx,'alloy',x0,y0,w,h,.145);
        ctx.restore();
      }
      // Precision recessed breadboard dot matrix inside circuit plate
      if (w >= 110 && h >= 70 && !this.exhibitHighContrast) {
        const dotStep = Math.max(18, Math.min(28, Math.round(this.scale * 0.38)));
        ctx.fillStyle = this.isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.052)';
        for (let gx = x0 + 22; gx < x0 + w - 18; gx += dotStep) {
          for (let gy = y0 + 22; gy < y0 + h - 18; gy += dotStep) {
            ctx.fillRect(Math.round(gx), Math.round(gy), 1.4, 1.4);
          }
        }
      }
      // Subtle recessed inner hairline bezel & top glass glint edge
      ctx.strokeStyle = this.isDark ? 'rgba(186, 230, 253, 0.09)' : 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x0 + 3, y0 + 3, w - 6, h - 6, Math.max(0, rOuter - 2.5));
      ctx.stroke();
      ctx.strokeStyle = this.isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.94)';
      ctx.beginPath();
      ctx.moveTo(x0 + rOuter + 2, y0 + 0.9);
      ctx.lineTo(x0 + w - rOuter - 2, y0 + 0.9);
      ctx.stroke();
    }
    if (this.exhibitStyle && !this.exhibitHighContrast && w >= 80 && h >= 60) {
      const tone = this.isDark ? this.exhibitStyle.lightMetal : this.exhibitStyle.darkMetal;
      const substrate = ctx.createLinearGradient(x0, 0, x0 + w, 0);
      substrate.addColorStop(0, 'transparent');
      substrate.addColorStop(0.18, this._withAlpha(tone, this.isDark ? 0.25 : 0.20));
      substrate.addColorStop(0.82, this._withAlpha(tone, this.isDark ? 0.25 : 0.20));
      substrate.addColorStop(1, 'transparent');
      ctx.fillStyle = substrate;
      ctx.fillRect(x0 + w * 0.15, y0 + h - 5, w * 0.70, 1);
    }
    const inset = Math.min(12, w / 8, h / 8);
    const fastenerRadius = Math.min(3.1, inset / 2.8);
    if (inset >= 4 && fastenerRadius > 0.35) {
      for (const x of [x0 + inset, x0 + w - inset]) {
        for (const y of [y0 + inset, y0 + h - inset]) {
          const sg = ctx.createRadialGradient(x - fastenerRadius * 0.35, y - fastenerRadius * 0.35, 0.1, x, y, fastenerRadius);
          sg.addColorStop(0, this.isDark ? '#cbd5e1' : '#f1f5f9');
          sg.addColorStop(0.55, this.isDark ? '#64748b' : '#94a3b8');
          sg.addColorStop(1, this.isDark ? '#334155' : '#475569');
          ctx.fillStyle = sg;
          ctx.strokeStyle = this.isDark ? '#0f172a' : '#64748b';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.arc(x, y, fastenerRadius, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
          // Slotted screw groove
          const sl = fastenerRadius * 0.62;
          ctx.strokeStyle = this.isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(30, 41, 59, 0.55)';
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(x - sl * 0.7, y - sl * 0.7);
          ctx.lineTo(x + sl * 0.7, y + sl * 0.7);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  drawCircuitTerminal(wx, wy, color) {
    const { x, y } = this.toScreen(wx, wy);
    const radius = clamp(this.scale * 0.24, 3.5, 8);
    const { ctx } = this;
    ctx.save();
    // Contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
    ctx.beginPath();
    ctx.arc(x, y + 1.2, radius + 0.8, 0, 2 * Math.PI);
    ctx.fill();
    // Insulated knurled collar ring
    const bodyG = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0.2, x, y, radius);
    bodyG.addColorStop(0, '#334155');
    bodyG.addColorStop(1, '#0f172a');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, radius * 0.24);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    // Machined brass banana-plug bore
    const brassG = ctx.createRadialGradient(x - radius * 0.15, y - radius * 0.15, 0.1, x, y, radius * 0.48);
    brassG.addColorStop(0, '#fef08a');
    brassG.addColorStop(0.6, '#d97706');
    brassG.addColorStop(1, '#78350f');
    ctx.fillStyle = brassG;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.48, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.8, radius * 0.2), 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
  }

  /** Show the same intensity profile on a detector strip and its adjacent trace. */
  drawFringeScreen(wx, halfHeight, { extentMm, intensityAt, color, markerMm }) {
    const top = this.toScreen(wx, halfHeight);
    const bottom = this.toScreen(wx, -halfHeight);
    const h = bottom.y - top.y;
    const strip = clamp(this.scale * 0.43, 17, 30);
    const traceX = top.x + strip + 9;
    const rightLimit = this.width - (this.insets?.right ?? 0) - 9;
    const traceW = Math.max(8, Math.min(this.scale * 1.42, rightLimit - traceX));
    const { ctx } = this;
    const samples = Math.max(360, Math.ceil(h * 1.5));
    const dy = h / samples;
    const intensity = Array.from({ length: samples + 1 }, (_, i) =>
      intensityAt((1 - 2 * i / samples) * extentMm));

    ctx.save();
    ctx.fillStyle = this.isDark ? '#09121e' : '#e1e9f1';
    ctx.strokeStyle = this.colors.metal;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(top.x - 5, top.y - 6, traceX + traceW - top.x + 10, h + 12, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#060a14';
    ctx.fillRect(top.x, top.y, strip, h);
    if (h > 1 && strip > 2) {
      const stops = Math.min(samples, 96);
      const grad = ctx.createLinearGradient(0, top.y, 0, top.y + h);
      for (let s = 0; s <= stops; s++) {
        const frac = s / stops;
        const idx = Math.min(samples, Math.round(frac * samples));
        const a = Math.sqrt(clamp(intensity[idx], 0, 1));
        grad.addColorStop(frac, this._withAlpha(color, a));
      }
      ctx.fillStyle = grad;
      ctx.fillRect(top.x + 1, top.y, strip - 2, h);
    }

    ctx.strokeStyle = this.colors.axis;
    ctx.setLineDash([3, 4]);
    for (const fraction of [0.25, 0.5, 0.75]) {
      const y = top.y + fraction * h;
      ctx.beginPath();
      ctx.moveTo(traceX, y);
      ctx.lineTo(traceX + traceW, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(traceX, top.y);
    intensity.forEach((sample, index) => ctx.lineTo(traceX + clamp(sample, 0, 1) * traceW, top.y + index * dy));
    ctx.lineTo(traceX, bottom.y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.22;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = this.isDark ? '#9beed9' : '#086858';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    intensity.forEach((sample, index) => {
      const x = traceX + sample * traceW;
      const y = top.y + index * dy;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    if (markerMm <= extentMm) {
      ctx.strokeStyle = this.isDark ? '#fcd58b' : '#8a5200';
      ctx.lineWidth = 1.1;
      for (const sign of [-1, 1]) {
        const y = top.y + h * (0.5 + sign * markerMm / (2 * extentMm));
        ctx.beginPath();
        ctx.moveTo(top.x - 4, y);
        ctx.lineTo(top.x + 4, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** Render a metal sphere or a top-view machined disk at its world-space center. */
  drawMechanicsBody(wx, wy, radius, { color = PALETTE.blue, disk = false, label, minPx = 0 } = {}) {
    const { x, y } = this.toScreen(wx, wy);
    const r = Math.max(minPx, radius * this.scale);
    if (r <= 0) return;
    const { ctx } = this;
    const edge = this.isDark ? '#9aafc7' : '#34475b';
    ctx.save();
    ctx.translate(x, y);
    const isWarmGold = typeof color === 'string' && /(#f59e0b|#d97706|#f97316|#eab308|#fbbf24|#b45309)/i.test(color);
    const bodySprite = disk ? 'brass_cylinder' : (isWarmGold ? 'brass_bob' : 'chrome_sphere');
    const spriteDrawn = r >= 9 && drawSimSprite(ctx, bodySprite, 0, 0, r * 2.12, {
      shadow: true,
      shadowBlur: Math.min(10, r * 0.45),
      shadowOffsetY: Math.min(4, r * 0.18)
    });
    if (spriteDrawn) {
      if (!isWarmGold && !disk && typeof color === 'string' && !/(#94a3b8|#64748b|#cbd5e1|#e2e8f0|#475569)/i.test(color)) {
        ctx.strokeStyle = this._withAlpha(color, 0.85);
        ctx.lineWidth = Math.max(1.6, r * 0.11);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      if (r >= 4) {
        ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.34)' : 'rgba(15, 23, 42, 0.16)';
        ctx.beginPath();
        ctx.arc(r * 0.08, r * 0.14, r * 1.01, 0, Math.PI * 2);
        ctx.fill();
      }
      const metal = ctx.createRadialGradient(-r * 0.41, -r * 0.49, 0, 0, 0, r);
      metal.addColorStop(0, this._shadeColor(color, 75));
      metal.addColorStop(0.38, color);
      metal.addColorStop(0.78, this._shadeColor(color, -24));
      metal.addColorStop(1, this._shadeColor(color, -55));

      ctx.fillStyle = disk ? '#152332' : metal;
      ctx.strokeStyle = edge;
      ctx.lineWidth = Math.max(0.65, r * 0.06);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (disk) {
        ctx.fillStyle = metal;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.83, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(230,241,252,.55)';
        ctx.stroke();
      }
      if (disk && r >= 10) {
        ctx.strokeStyle = 'rgba(255,255,255,.22)';
        ctx.lineWidth = Math.max(0.6, r * 0.025);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (r >= 7) {
        ctx.strokeStyle = 'rgba(248, 252, 255, 0.78)';
        ctx.lineWidth = Math.max(1.0, r * 0.075);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, r * (disk ? 0.70 : 0.80), -2.56, -1.52);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.34, -r * 0.36, Math.max(1.2, r * 0.19), Math.max(0.8, r * 0.10), -0.68, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.28)';
        ctx.lineWidth = Math.max(0.8, r * 0.045);
        ctx.beginPath();
        ctx.arc(0, 0, r * (disk ? 0.76 : 0.86), 0.42, 1.38);
        ctx.stroke();
        if (disk && r >= 18) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    if (label && r >= 9) {
      ctx.fillStyle = '#0f1a28';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.51, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      drawRichText(ctx, label, 0, 0.5, clamp(r * 0.67, 8, 13), '800', 'center');
    }
    ctx.restore();
  }

  /**
   * Standard TYMM Fastback Touring Sedan rendered in crisp pixel space.
   * - view: 'side' (default; anchor = ground contact under wheelbase center, +X forward)
   * - view: 'rear' (anchor = ground contact under rear axle center)
   * - view: 'top'  (anchor = geometric body center, +X forward, rotated CW by angleRad)
   */
  drawCarPx(cx, cy, w = 84, h = 38, opts = {}) {
    const ctx = this.ctx;
    const view = opts.view || 'side';
    const fill = opts.color || '#2563eb';
    const dark = opts.isDark ?? this.isDark;
    const braking = Boolean(opts.braking);
    const headlights = Boolean(opts.headlights);
    const isEv = opts.powertrain === 'ev';
    const isIce = opts.powertrain === 'ice';
    const outline = dark ? 'rgba(226, 238, 252, 0.72)' : 'rgba(15, 23, 42, 0.72)';
    const drawAdaptiveLabel = (ly, maxW, maxH) => {
      if (!opts.label || w < 22) return;
      const baseSize = clamp(h * 0.34, 7.5, 13);
      const safeW = Math.max(12, maxW);
      const baseW = measureRichText(ctx, opts.label, baseSize, '800').width;
      const size = baseW > safeW ? clamp(baseSize * (safeW / Math.max(1, baseW)), 5.8, baseSize) : baseSize;
      const textW = size === baseSize ? baseW : measureRichText(ctx, opts.label, size, '800').width;
      const fit = textW > safeW ? clamp(safeW / Math.max(1, textW), 0.4, 1) : 1;
      const lum = this._getColorLuminance(fill);
      const whiteContrast = 1.05 / (lum + 0.05);
      const darkContrast = (lum + 0.05) / 0.059;
      const needsPill = Math.max(whiteContrast, darkContrast) < 5.2 || (lum >= 0.06 && lum <= 0.58);
      ctx.save();
      ctx.translate(0, ly);
      if (needsPill) {
        const pillW = Math.min(w - 2, textW * fit + 6);
        const pillH = Math.min(maxH, size + 4);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
        this._roundRect(ctx, -pillW * 0.5, -pillH * 0.5, pillW, pillH, Math.min(4, pillH * 0.4));
        ctx.fill();
        ctx.fillStyle = '#ffffff';
      } else {
        ctx.fillStyle = darkContrast > whiteContrast ? '#0f172a' : '#ffffff';
      }
      if (fit < 1) ctx.scale(fit, 1);
      drawRichText(ctx, opts.label, 0, 0, size, '800', 'center');
      ctx.restore();
    };

    ctx.save();
    ctx.translate(cx, cy);

    if (view === 'top') {
      if (opts.angleRad) ctx.rotate(opts.angleRad);
      const hw = w * 0.5;
      const hh = h * 0.5;
      const lw = clamp(Math.min(w, h) * 0.048, 0.65, 1.45);
      const sx = (u) => u * w;
      const sy = (v) => v * h;

      // Forward warm-white LED headlight cones
      if (headlights) {
        const beamLen = opts.beamLen ?? Math.max(20, w * 0.9);
        const spread = hh * 0.68;
        for (const side of [-1, 1]) {
          const bx = sx(0.45);
          const by = sy(side * 0.28);
          const grad = ctx.createLinearGradient(bx, by, bx + beamLen, by);
          grad.addColorStop(0, dark ? 'rgba(254, 249, 195, 0.50)' : 'rgba(254, 240, 138, 0.40)');
          grad.addColorStop(0.55, dark ? 'rgba(254, 249, 195, 0.16)' : 'rgba(254, 240, 138, 0.12)');
          grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(bx, by - hh * 0.14);
          ctx.lineTo(bx + beamLen, by - spread);
          ctx.lineTo(bx + beamLen, by + spread);
          ctx.lineTo(bx, by + hh * 0.14);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Ground contact shadow
      ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.44)' : 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.ellipse(-w * 0.015, h * 0.07, hw * 1.02, hh * 1.04, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle tire shoulders (front wheels honor optional steerRad)
      const tireL = w * 0.19;
      const tireW = Math.max(1.5, h * 0.12);
      const steer = opts.steerRad || 0;
      ctx.fillStyle = '#0f172a';
      for (const [ux, isFront] of [[-0.30, false], [0.29, true]]) {
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(sx(ux), sy(side * 0.465));
          if (isFront && steer) ctx.rotate(steer);
          this._roundRect(ctx, -tireL * 0.5, -tireW * 0.5, tireL, tireW, tireW * 0.35);
          ctx.fill();
          ctx.restore();
        }
      }

      // Painted side-view mirrors
      ctx.fillStyle = '#1e293b';
      for (const side of [-1, 1]) {
        ctx.fillRect(sx(0.11), sy(side * 0.46) - (side < 0 ? h * 0.08 : 0), w * 0.04, h * 0.08);
      }
      ctx.fillStyle = this._shadeColor(fill, 24);
      ctx.strokeStyle = outline;
      ctx.lineWidth = lw * 0.7;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(sx(0.13), sy(side * 0.555), w * 0.036, h * 0.072, side * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Sculpted fastback body plan silhouette (+X forward)
      const bodyGrad = ctx.createLinearGradient(0, -hh, 0, hh);
      bodyGrad.addColorStop(0, this._shadeColor(fill, -26));
      bodyGrad.addColorStop(0.24, this._shadeColor(fill, 24));
      bodyGrad.addColorStop(0.48, this._shadeColor(fill, 48));
      bodyGrad.addColorStop(0.76, fill);
      bodyGrad.addColorStop(1, this._shadeColor(fill, -38));
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(sx(0.50), 0);
      ctx.bezierCurveTo(sx(0.50), sy(-0.30), sx(0.42), sy(-0.46), sx(0.27), sy(-0.48));
      ctx.bezierCurveTo(sx(0.12), sy(-0.465), sx(-0.08), sy(-0.465), sx(-0.24), sy(-0.49));
      ctx.bezierCurveTo(sx(-0.39), sy(-0.49), sx(-0.48), sy(-0.42), sx(-0.495), sy(-0.26));
      ctx.lineTo(sx(-0.495), sy(0.26));
      ctx.bezierCurveTo(sx(-0.48), sy(0.42), sx(-0.39), sy(0.49), sx(-0.24), sy(0.49));
      ctx.bezierCurveTo(sx(-0.08), sy(0.465), sx(0.12), sy(0.465), sx(0.27), sy(0.48));
      ctx.bezierCurveTo(sx(0.42), sy(0.46), sx(0.50), sy(0.30), sx(0.50), 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.lineWidth = lw;
      ctx.stroke();

      // Hood aero creases
      if (w >= 26) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = Math.max(0.5, lw * 0.6);
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(sx(0.20), sy(side * 0.27));
          ctx.quadraticCurveTo(sx(0.33), sy(side * 0.24), sx(0.43), sy(side * 0.16));
          ctx.stroke();
        }
      }

      // Panoramic tinted fastback greenhouse (windshield + glass roof + tapered rear deck glass)
      const glassGrad = ctx.createLinearGradient(sx(0.22), -hh * 0.36, sx(-0.35), hh * 0.36);
      glassGrad.addColorStop(0, '#93c5fd');
      glassGrad.addColorStop(0.26, '#1e3a5f');
      glassGrad.addColorStop(0.68, '#0f172a');
      glassGrad.addColorStop(1, '#334155');
      ctx.fillStyle = glassGrad;
      ctx.beginPath();
      ctx.moveTo(sx(0.23), 0);
      ctx.bezierCurveTo(sx(0.22), sy(-0.24), sx(0.16), sy(-0.35), sx(0.05), sy(-0.355));
      ctx.lineTo(sx(-0.18), sy(-0.335));
      ctx.bezierCurveTo(sx(-0.30), sy(-0.31), sx(-0.36), sy(-0.22), sx(-0.375), 0);
      ctx.bezierCurveTo(sx(-0.36), sy(0.22), sx(-0.30), sy(0.31), sx(-0.18), sy(0.335));
      ctx.lineTo(sx(0.05), sy(0.355));
      ctx.bezierCurveTo(sx(0.16), sy(0.35), sx(0.22), sy(0.24), sx(0.23), 0);
      ctx.closePath();
      ctx.fill();

      // Painted roof crown strip framed inside panoramic glass
      ctx.fillStyle = this._shadeColor(fill, 18);
      this._roundRect(ctx, sx(-0.16), sy(-0.245), w * 0.19, h * 0.49, h * 0.12);
      ctx.fill();

      // Diagonal clear sky reflection streak on windshield & roof
      ctx.fillStyle = 'rgba(224, 242, 254, 0.30)';
      ctx.beginPath();
      ctx.moveTo(sx(0.16), sy(-0.25));
      ctx.lineTo(sx(0.205), sy(-0.15));
      ctx.lineTo(sx(0.075), sy(0.29));
      ctx.lineTo(sx(0.03), sy(0.24));
      ctx.closePath();
      ctx.fill();

      // Shark-fin roof antenna
      ctx.fillStyle = this._shadeColor(fill, -24);
      ctx.beginPath();
      ctx.moveTo(sx(-0.12), 0);
      ctx.lineTo(sx(-0.19), sy(-0.045));
      ctx.lineTo(sx(-0.19), sy(0.045));
      ctx.closePath();
      ctx.fill();

      // Dual front LED headlight clusters
      ctx.fillStyle = '#fef9c3';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(sx(0.435), sy(side * 0.285), w * 0.048, h * 0.085, side * -0.45, 0, Math.PI * 2);
        ctx.fill();
      }

      // Signature full-width ruby LED taillight bar (intensifies when braking)
      if (braking) {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.48)';
        ctx.beginPath();
        ctx.ellipse(sx(-0.50), 0, w * 0.09, hh * 0.92, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#1f0b12';
      this._roundRect(ctx, sx(-0.492), sy(-0.37), w * 0.052, h * 0.74, h * 0.08);
      ctx.fill();
      ctx.fillStyle = braking ? '#ff4d6d' : '#fb7185';
      this._roundRect(ctx, sx(-0.486), sy(-0.35), w * 0.036, h * 0.70, h * 0.06);
      ctx.fill();
      ctx.fillStyle = braking ? '#fff1f2' : '#ffe4e6';
      ctx.fillRect(sx(-0.478), sy(-0.30), w * 0.015, h * 0.60);

      if (opts.label) {
        if (opts.angleRad) ctx.rotate(-opts.angleRad);
        drawAdaptiveLabel(0, w - 4, h * 0.7);
      }
      ctx.restore();
      return;
    }

    if (view === 'rear') {
      if (opts.angleRad) ctx.rotate(-opts.angleRad);
      const lw = clamp(w * 0.013, 0.75, 1.5);
      const sx = (u) => u * w;
      const sy = (v) => -v * h;

      // Ground contact shadow
      ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.48)' : 'rgba(15, 23, 42, 0.26)';
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.015, w * 0.54, Math.max(2.4, h * 0.085), 0, 0, Math.PI * 2);
      ctx.fill();

      // Wide treaded rear tires flush at y = 0
      const tireW = w * 0.195;
      const tireH = h * 0.39;
      for (const side of [-1, 1]) {
        const tx = side < 0 ? sx(-0.455) : sx(0.455) - tireW;
        const tGrad = ctx.createLinearGradient(tx, sy(0.39), tx + tireW, sy(0.39));
        tGrad.addColorStop(0, '#0b1220');
        tGrad.addColorStop(0.5, '#243244');
        tGrad.addColorStop(1, '#0b1220');
        ctx.fillStyle = tGrad;
        this._roundRect(ctx, tx, -tireH, tireW, tireH, Math.min(4, tireW * 0.25));
        ctx.fill();
        if (w >= 52) {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.20)';
          ctx.lineWidth = 0.8;
          for (const g of [0.30, 0.55, 0.76]) {
            ctx.beginPath();
            ctx.moveTo(tx + tireW * g, -tireH * 0.90);
            ctx.lineTo(tx + tireW * g, -tireH * 0.08);
            ctx.stroke();
          }
        }
      }

      // Lower dark carbon diffuser + vertical strakes + twin chrome exhaust tips
      ctx.fillStyle = '#0f172a';
      this._roundRect(ctx, sx(-0.32), sy(0.245), w * 0.64, h * 0.14, h * 0.045);
      ctx.fill();
      if (w >= 54) {
        ctx.fillStyle = '#334155';
        for (const u of [-0.11, -0.04, 0.04, 0.11]) {
          ctx.fillRect(sx(u) - 0.7, sy(0.225), 1.4, h * 0.105);
        }
      }
      if (!isEv) {
        for (const side of [-1, 1]) {
          const ex = sx(side * 0.215);
          const ey = sy(0.17);
          const erx = Math.max(2.1, w * 0.036);
          const ery = Math.max(1.7, h * 0.044);
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.ellipse(ex, ey, erx, ery, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#090d16';
          ctx.beginPath();
          ctx.ellipse(ex, ey, erx * 0.62, ery * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Painted side-view mirrors on dark stalks
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#1e293b';
        const stalkX = side < 0 ? sx(-0.46) : sx(0.38);
        ctx.fillRect(stalkX, sy(0.715), w * 0.08, h * 0.045);
        ctx.fillStyle = this._shadeColor(fill, 24);
        ctx.strokeStyle = outline;
        ctx.lineWidth = lw * 0.75;
        const mx = side < 0 ? sx(-0.545) : sx(0.425);
        this._roundRect(ctx, mx, sy(0.77), w * 0.12, h * 0.095, h * 0.04);
        ctx.fill();
        ctx.stroke();
      }

      // Shark-fin roof antenna
      ctx.fillStyle = this._shadeColor(fill, -26);
      ctx.beginPath();
      ctx.moveTo(sx(-0.03), sy(0.98));
      ctx.lineTo(0, sy(1.07));
      ctx.lineTo(sx(0.03), sy(0.98));
      ctx.closePath();
      ctx.fill();

      // Sculpted wide-haunch touring body + tapered fastback greenhouse pillars
      const bodyGrad = ctx.createLinearGradient(0, sy(0.99), 0, sy(0.18));
      bodyGrad.addColorStop(0, this._shadeColor(fill, 50));
      bodyGrad.addColorStop(0.32, this._shadeColor(fill, 26));
      bodyGrad.addColorStop(0.56, fill);
      bodyGrad.addColorStop(0.84, this._shadeColor(fill, -28));
      bodyGrad.addColorStop(1, this._shadeColor(fill, -46));
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(sx(-0.43), sy(0.19));
      ctx.quadraticCurveTo(sx(-0.505), sy(0.22), sx(-0.50), sy(0.42));
      ctx.quadraticCurveTo(sx(-0.495), sy(0.58), sx(-0.405), sy(0.66));
      ctx.lineTo(sx(-0.275), sy(0.95));
      ctx.quadraticCurveTo(sx(-0.24), sy(0.995), sx(-0.14), sy(0.995));
      ctx.lineTo(sx(0.14), sy(0.995));
      ctx.quadraticCurveTo(sx(0.24), sy(0.995), sx(0.275), sy(0.95));
      ctx.lineTo(sx(0.405), sy(0.66));
      ctx.quadraticCurveTo(sx(0.495), sy(0.58), sx(0.50), sy(0.42));
      ctx.quadraticCurveTo(sx(0.505), sy(0.22), sx(0.43), sy(0.19));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.lineWidth = lw;
      ctx.stroke();

      // Trunk lip clearcoat highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.lineWidth = Math.max(0.8, lw);
      ctx.beginPath();
      ctx.moveTo(sx(-0.39), sy(0.63));
      ctx.quadraticCurveTo(0, sy(0.665), sx(0.39), sy(0.63));
      ctx.stroke();

      // Tinted rear glass + diagonal sky reflection
      const winGrad = ctx.createLinearGradient(sx(-0.26), sy(0.94), sx(0.26), sy(0.66));
      winGrad.addColorStop(0, '#0f172a');
      winGrad.addColorStop(0.55, '#1e3a5f');
      winGrad.addColorStop(1, '#476b8e');
      ctx.fillStyle = winGrad;
      ctx.beginPath();
      ctx.moveTo(sx(-0.325), sy(0.675));
      ctx.lineTo(sx(-0.225), sy(0.93));
      ctx.lineTo(sx(0.225), sy(0.93));
      ctx.lineTo(sx(0.325), sy(0.675));
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(224, 242, 254, 0.26)';
      ctx.beginPath();
      ctx.moveTo(sx(-0.13), sy(0.93));
      ctx.lineTo(sx(-0.02), sy(0.93));
      ctx.lineTo(sx(-0.16), sy(0.675));
      ctx.lineTo(sx(-0.255), sy(0.675));
      ctx.closePath();
      ctx.fill();

      // Center high-mount LED stop lamp
      ctx.fillStyle = braking ? '#ff4d6d' : '#9f1239';
      this._roundRect(ctx, sx(-0.095), sy(0.915), w * 0.19, Math.max(1.5, h * 0.036), 1.5);
      ctx.fill();

      // Signature full-width smoked-housing ruby LED taillight bar
      if (braking) {
        const glow = ctx.createRadialGradient(0, sy(0.50), w * 0.08, 0, sy(0.50), w * 0.56);
        glow.addColorStop(0, 'rgba(244, 63, 94, 0.56)');
        glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.ellipse(0, sy(0.50), w * 0.56, h * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#1c0a12';
      this._roundRect(ctx, sx(-0.45), sy(0.555), w * 0.90, h * 0.115, h * 0.045);
      ctx.fill();
      // Continuous glowing bridge strip
      ctx.fillStyle = braking ? '#ff3b5c' : '#e11d48';
      this._roundRect(ctx, sx(-0.43), sy(0.525), w * 0.86, h * 0.055, h * 0.025);
      ctx.fill();
      // Wider outer LED blades with hot core
      for (const side of [-1, 1]) {
        const lx = side < 0 ? sx(-0.435) : sx(0.245);
        ctx.fillStyle = braking ? '#ff4d6d' : '#fb7185';
        this._roundRect(ctx, lx, sy(0.545), w * 0.19, h * 0.095, h * 0.035);
        ctx.fill();
        ctx.fillStyle = braking ? '#ffffff' : '#ffe4e6';
        this._roundRect(ctx, lx + w * 0.03, sy(0.515), w * 0.11, h * 0.038, 1.2);
        ctx.fill();
      }

      // Recessed license plate
      const plateW = w * 0.25;
      const plateH = h * 0.135;
      ctx.fillStyle = '#f8fafc';
      this._roundRect(ctx, -plateW * 0.5, sy(0.39), plateW, plateH, 1.8);
      ctx.fill();
      if (w >= 50) {
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(-plateW * 0.5, sy(0.39), Math.max(2, plateW * 0.14), plateH);
        ctx.fillStyle = '#334155';
        ctx.fillRect(-plateW * 0.26, sy(0.34), plateW * 0.62, Math.max(1.2, plateH * 0.24));
      }

      drawAdaptiveLabel(sy(0.34), w * 0.72, h * 0.30);
      ctx.restore();
      return;
    }

    // Default: 'side' elevation (anchor = ground contact below wheelbase center, +X forward)
    if (opts.angleRad) ctx.rotate(-opts.angleRad);
    const facing = opts.facing < 0 ? -1 : 1;
    const wheelR = Math.min(h * 0.275, w * 0.145);
    const wheelSpin = (opts.wheelSpin ?? opts.wheelAngle ?? 0) * facing;
    const lw = clamp(Math.min(w, h) * 0.026, 0.75, 1.45);
    const sx = (u) => u * w;
    const sy = (v) => -v * h;

    // Ground contact shadow
    ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, -wheelR * 0.08, w * 0.505, Math.max(1.8, wheelR * 0.21), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (facing < 0) ctx.scale(-1, 1);

    // Optional forward LED headlight cone
    if (headlights) {
      const beamLen = opts.beamLen ?? Math.max(24, w * 0.85);
      const bx = sx(0.48);
      const by = sy(0.49);
      const bGrad = ctx.createLinearGradient(bx, by, bx + beamLen, by);
      bGrad.addColorStop(0, dark ? 'rgba(254, 249, 195, 0.48)' : 'rgba(254, 240, 138, 0.36)');
      bGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(bx, by - h * 0.06);
      ctx.lineTo(bx + beamLen, by - h * 0.28);
      ctx.lineTo(bx + beamLen, by + h * 0.34);
      ctx.lineTo(bx, by + h * 0.07);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle animated exhaust puff when showcasing ICE powertrain
    if (isIce && opts.exhaustActive !== false) {
      const ep = Number(opts.exhaustPhase || 0);
      for (let i = 0; i < 2; i++) {
        const puff = ((ep * 14) + i * 7) % 14;
        const alpha = 0.52 * (1 - puff / 14);
        ctx.fillStyle = `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx(-0.53) - puff * (w / 68), sy(0.28) - puff * 0.28, Math.max(1.6, h * 0.085) + puff * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rear chrome exhaust tip (hidden for EV)
    if (!isEv) {
      ctx.fillStyle = '#cbd5e1';
      this._roundRect(ctx, sx(-0.515), sy(0.32), w * 0.055, h * 0.075, h * 0.025);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }

    // Shark-fin roof antenna
    ctx.fillStyle = this._shadeColor(fill, -26);
    ctx.beginPath();
    ctx.moveTo(sx(-0.145), sy(0.97));
    ctx.lineTo(sx(-0.215), sy(1.065));
    ctx.lineTo(sx(-0.23), sy(0.955));
    ctx.closePath();
    ctx.fill();

    // Sculpted fastback touring sedan body contour
    const bodyGrad = ctx.createLinearGradient(0, sy(1.01), 0, sy(0.22));
    bodyGrad.addColorStop(0, this._shadeColor(fill, 54));
    bodyGrad.addColorStop(0.28, this._shadeColor(fill, 24));
    bodyGrad.addColorStop(0.54, fill);
    bodyGrad.addColorStop(0.82, this._shadeColor(fill, -26));
    bodyGrad.addColorStop(1, this._shadeColor(fill, -46));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(sx(-0.47), sy(0.24));
    ctx.lineTo(sx(-0.495), sy(0.42));
    ctx.quadraticCurveTo(sx(-0.505), sy(0.58), sx(-0.45), sy(0.655));
    ctx.lineTo(sx(-0.37), sy(0.69));
    ctx.bezierCurveTo(sx(-0.27), sy(0.91), sx(-0.17), sy(1.00), sx(-0.04), sy(1.00));
    ctx.lineTo(sx(0.08), sy(0.995));
    ctx.bezierCurveTo(sx(0.18), sy(0.98), sx(0.25), sy(0.79), sx(0.31), sy(0.675));
    ctx.bezierCurveTo(sx(0.40), sy(0.645), sx(0.48), sy(0.585), sx(0.498), sy(0.44));
    ctx.lineTo(sx(0.495), sy(0.25));
    ctx.closePath();
    ctx.fill();

    // Lower dark carbon aero skirt, front splitter & rear diffuser
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(sx(-0.485), sy(0.31));
    ctx.lineTo(sx(-0.475), sy(0.225));
    ctx.lineTo(sx(0.508), sy(0.225));
    ctx.lineTo(sx(0.504), sy(0.295));
    ctx.lineTo(sx(0.44), sy(0.305));
    ctx.lineTo(sx(-0.43), sy(0.305));
    ctx.closePath();
    ctx.fill();

    // Crisp outer silhouette stroke
    ctx.strokeStyle = outline;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(sx(-0.47), sy(0.24));
    ctx.lineTo(sx(-0.495), sy(0.42));
    ctx.quadraticCurveTo(sx(-0.505), sy(0.58), sx(-0.45), sy(0.655));
    ctx.lineTo(sx(-0.37), sy(0.69));
    ctx.bezierCurveTo(sx(-0.27), sy(0.91), sx(-0.17), sy(1.00), sx(-0.04), sy(1.00));
    ctx.lineTo(sx(0.08), sy(0.995));
    ctx.bezierCurveTo(sx(0.18), sy(0.98), sx(0.25), sy(0.79), sx(0.31), sy(0.675));
    ctx.bezierCurveTo(sx(0.40), sy(0.645), sx(0.48), sy(0.585), sx(0.498), sy(0.44));
    ctx.lineTo(sx(0.495), sy(0.25));
    ctx.closePath();
    ctx.stroke();

    // Upper clearcoat ribbon & side beltline shoulder crease
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = Math.max(0.65, lw * 0.85);
    ctx.beginPath();
    ctx.moveTo(sx(-0.39), sy(0.63));
    ctx.quadraticCurveTo(sx(-0.04), sy(0.655), sx(0.41), sy(0.58));
    ctx.stroke();

    // Tinted panoramic fastback side greenhouse
    const glassGrad = ctx.createLinearGradient(0, sy(0.955), 0, sy(0.675));
    glassGrad.addColorStop(0, '#9bc8e2');
    glassGrad.addColorStop(0.38, '#264466');
    glassGrad.addColorStop(1, '#0f1f33');
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.moveTo(sx(-0.305), sy(0.695));
    ctx.bezierCurveTo(sx(-0.22), sy(0.88), sx(-0.135), sy(0.945), sx(-0.02), sy(0.945));
    ctx.lineTo(sx(0.075), sy(0.94));
    ctx.bezierCurveTo(sx(0.145), sy(0.93), sx(0.205), sy(0.79), sx(0.255), sy(0.695));
    ctx.closePath();
    ctx.fill();

    // Diagonal glass reflection streak
    ctx.fillStyle = 'rgba(224, 242, 254, 0.30)';
    ctx.beginPath();
    ctx.moveTo(sx(-0.09), sy(0.94));
    ctx.lineTo(sx(-0.015), sy(0.94));
    ctx.lineTo(sx(-0.10), sy(0.698));
    ctx.lineTo(sx(-0.165), sy(0.698));
    ctx.closePath();
    ctx.fill();

    // Dark B-pillar & rear quarter trim
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(sx(-0.015), sy(0.946));
    ctx.lineTo(sx(0.012), sy(0.945));
    ctx.lineTo(sx(-0.004), sy(0.692));
    ctx.lineTo(sx(-0.03), sy(0.692));
    ctx.closePath();
    ctx.fill();

    // Door seam & flush metallic handles when sufficiently large
    if (w >= 58) {
      ctx.strokeStyle = this._shadeColor(fill, -40);
      ctx.lineWidth = Math.max(0.55, lw * 0.6);
      ctx.beginPath();
      ctx.moveTo(sx(-0.018), sy(0.68));
      ctx.quadraticCurveTo(sx(-0.008), sy(0.49), sx(-0.025), sy(0.32));
      ctx.moveTo(sx(0.195), sy(0.675));
      ctx.quadraticCurveTo(sx(0.22), sy(0.50), sx(0.18), sy(0.32));
      ctx.stroke();
      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      this._roundRect(ctx, sx(0.03), sy(0.595), w * 0.055, Math.max(1.2, h * 0.032), 1);
      ctx.fill();
      this._roundRect(ctx, sx(-0.155), sy(0.605), w * 0.05, Math.max(1.2, h * 0.032), 1);
      ctx.fill();
    }

    // Painted side-view mirror on dark stalk
    ctx.fillStyle = this._shadeColor(fill, 28);
    ctx.strokeStyle = outline;
    ctx.lineWidth = lw * 0.65;
    this._roundRect(ctx, sx(0.185), sy(0.715), w * 0.062, h * 0.088, h * 0.035);
    ctx.fill();
    ctx.stroke();

    // Front dark grille recess + warm-white LED headlight & DRL blade
    ctx.fillStyle = '#0f172a';
    this._roundRect(ctx, sx(0.46), sy(0.42), w * 0.038, h * 0.115, h * 0.03);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(sx(0.415), sy(0.535));
    ctx.lineTo(sx(0.488), sy(0.505));
    ctx.lineTo(sx(0.492), sy(0.44));
    ctx.lineTo(sx(0.43), sy(0.455));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx(0.43), sy(0.50), w * 0.052, Math.max(1, h * 0.026));

    // Wraparound signature ruby LED taillight (glows brightly when braking)
    if (braking) {
      const bGlow = ctx.createRadialGradient(sx(-0.48), sy(0.54), 0.5, sx(-0.48), sy(0.54), Math.max(8, h * 0.42));
      bGlow.addColorStop(0, 'rgba(244, 63, 94, 0.72)');
      bGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = bGlow;
      ctx.beginPath();
      ctx.arc(sx(-0.48), sy(0.54), Math.max(8, h * 0.42), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = braking ? '#ff3b5c' : '#e11d48';
    this._roundRect(ctx, sx(-0.498), sy(0.59), w * 0.082, h * 0.095, h * 0.032);
    ctx.fill();
    ctx.fillStyle = braking ? '#ffffff' : '#ffe4e6';
    ctx.fillRect(sx(-0.492), sy(0.56), w * 0.062, Math.max(1, h * 0.03));

    // Optional EV / ICE educational powertrain cutaway overlay
    if (isEv) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      this._roundRect(ctx, sx(-0.195), sy(0.46), w * 0.40, h * 0.165, h * 0.045);
      ctx.fill();
      ctx.fillStyle = '#34d399';
      this._roundRect(ctx, sx(-0.18), sy(0.435), w * 0.37, h * 0.115, h * 0.035);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(sx(0.28), sy(0.39), Math.max(2.2, h * 0.105), 0, Math.PI * 2);
      ctx.fill();
    } else if (isIce) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      this._roundRect(ctx, sx(0.18), sy(0.545), w * 0.21, h * 0.225, h * 0.045);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      this._roundRect(ctx, sx(0.20), sy(0.52), w * 0.17, h * 0.175, h * 0.035);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      this._roundRect(ctx, sx(-0.28), sy(0.465), w * 0.16, h * 0.145, h * 0.04);
      ctx.fill();
    }

    // Wheel-arch cutouts + rotating multi-spoke alloy wheels + crimson sport calipers
    const wheelFill = ctx.createLinearGradient(0, -2 * wheelR, 0, 0);
    wheelFill.addColorStop(0, '#334155');
    wheelFill.addColorStop(1, '#0b1220');
    for (const [offset, caliperSide] of [[-0.305, 1], [0.305, -1]]) {
      const hubX = sx(offset);
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(hubX, -wheelR * 1.02, wheelR * 1.19, Math.PI, 0);
      ctx.lineTo(hubX + wheelR * 1.19, -wheelR * 0.72);
      ctx.lineTo(hubX - wheelR * 1.19, -wheelR * 0.72);
      ctx.closePath();
      ctx.fill();

      // Rubber tire
      ctx.fillStyle = wheelFill;
      ctx.beginPath();
      ctx.arc(hubX, -wheelR, wheelR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark ? '#64748b' : '#334155';
      ctx.lineWidth = Math.max(0.5, wheelR * 0.11);
      ctx.stroke();

      // Brake disc + non-rotating crimson sport caliper
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(hubX, -wheelR, wheelR * 0.68, 0, Math.PI * 2);
      ctx.fill();
      if (wheelR >= 6.5) {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        const a0 = caliperSide > 0 ? -0.52 : Math.PI - 0.52;
        ctx.arc(hubX, -wheelR, wheelR * 0.58, a0, a0 + 1.04);
        ctx.arc(hubX, -wheelR, wheelR * 0.34, a0 + 1.04, a0, true);
        ctx.closePath();
        ctx.fill();
      }

      // Rotating 5-spoke metallic alloy rim
      ctx.save();
      ctx.translate(hubX, -wheelR);
      ctx.rotate(wheelSpin);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = Math.max(0.55, wheelR * 0.13);
      ctx.beginPath();
      ctx.arc(0, 0, wheelR * 0.66, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = Math.max(0.45, wheelR * 0.15);
      ctx.beginPath();
      for (let spoke = 0; spoke < 5; spoke++) {
        const ang = spoke * (Math.PI * 2 / 5);
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * wheelR * 0.62, Math.sin(ang) * wheelR * 0.62);
      }
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, 0, wheelR * 0.21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(wheelR * 0.44, 0, Math.max(0.8, wheelR * 0.11), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore(); // restore horizontal facing mirror before upright label
    drawAdaptiveLabel(-h * 0.49, w - 10, h * 0.40);
    ctx.restore();
  }

  /** World-space wrapper around drawCarPx (supports travel-based wheel spin). */
  drawCar(wx, wy, wWorld = 1.4, hWorld = 0.55, opts = {}) {
    const { x, y } = this.toScreen(wx, wy);
    const pw = wWorld * this.scale;
    const ph = hWorld * this.scale;
    const radius = Math.min(hWorld * 0.275, wWorld * 0.145);
    const wheelSpin = Number.isFinite(opts.travel)
      ? opts.travel / Math.max(1e-4, radius)
      : (opts.wheelSpin ?? opts.wheelAngle ?? 0);
    this.drawCarPx(x, y, pw, ph, { ...opts, wheelSpin });
  }

  /** Side elevation laboratory dynamics cart. Road cars delegate to drawCar(). */
  drawCart(wx, wy, wWorld = 1.4, hWorld = 0.55, opts = {}) {
    if (opts.style === 'road') {
      this.drawCar(wx, wy, wWorld, hWorld, { ...opts, view: 'side' });
      return;
    }
    const { x, y } = this.toScreen(wx, wy);
    const pw = wWorld * this.scale;
    const ph = hWorld * this.scale;
    const radius = hWorld * 0.30;
    const wheelR = radius * this.scale;
    const fill = opts.color || '#2563eb';
    const wheelSpin = Number.isFinite(opts.travel) ? opts.travel / radius : (opts.wheelAngle ?? 0);
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(x, y);
    if (opts.angleRad) ctx.rotate(-opts.angleRad);

    ctx.fillStyle = this.isDark ? 'rgba(0,0,0,.36)' : 'rgba(15,23,42,.19)';
    ctx.beginPath();
    ctx.ellipse(0, -wheelR * 0.10, pw * 0.50, wheelR * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    const isRedCart = typeof fill === 'string' && /(#ef4444|#dc2626|#f97316|#e11d48|#f43f5e|#b91c1c)/i.test(fill);
    const cartDrawn = drawSimSprite(ctx, isRedCart ? 'red_lab_cart' : 'lab_cart', 0, 0, pw * 1.08, {
      anchorY: 'bottom',
      maxH: ph * 1.15,
      shadow: true,
      shadowBlur: 8,
      shadowOffsetY: 3
    });
    if (!cartDrawn) {
      ctx.save();
      ctx.scale(pw, ph);
      const body = ctx.createLinearGradient(0, -1.12, 0, -0.24);
      body.addColorStop(0, this._shadeColor(fill, 46));
      body.addColorStop(0.48, fill);
      body.addColorStop(1, this._shadeColor(fill, -34));
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.roundRect(-0.50, -0.89, 1, 0.61, 0.10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = this.isDark ? 'rgba(230,242,255,.65)' : 'rgba(20,39,61,.64)';
      ctx.lineWidth = 0.015;
      ctx.stroke();

      ctx.fillStyle = this._shadeColor(fill, 40);
      ctx.fillRect(-0.42, -0.92, 0.84, 0.09);
      ctx.fillStyle = '#314354';
      for (const end of [-0.48, 0.36]) ctx.fillRect(end, -0.72, 0.12, 0.16);
      ctx.fillStyle = 'rgba(225,240,249,.52)';
      for (const mount of [-0.28, 0.28]) {
        ctx.beginPath();
        ctx.ellipse(mount, -0.63, 0.029, 0.056, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(13,24,39,.50)';
      ctx.fillRect(-0.47, -0.40, 0.94, 0.10);
      ctx.restore();

      const wheelFill = ctx.createLinearGradient(0, -2 * wheelR, 0, 0);
      wheelFill.addColorStop(0, '#354353');
      wheelFill.addColorStop(1, '#111a23');
      for (const offset of [-0.30, 0.30]) {
        const hubX = pw * offset;
        ctx.fillStyle = wheelFill;
        ctx.beginPath();
        ctx.arc(hubX, -wheelR, wheelR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = this.isDark ? '#728496' : '#415467';
        ctx.lineWidth = Math.max(0.45, wheelR * 0.10);
        ctx.stroke();

        ctx.save();
        ctx.translate(hubX, -wheelR);
        ctx.rotate(wheelSpin);
        ctx.fillStyle = '#6e859a';
        ctx.beginPath();
        ctx.arc(0, 0, wheelR * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d9e9f4';
        ctx.lineWidth = Math.max(0.4, wheelR * 0.15);
        ctx.beginPath();
        for (let spoke = 0; spoke < 5; spoke++) {
          const angle = spoke * Math.PI * 2 / 5;
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(angle) * wheelR * 0.58, Math.sin(angle) * wheelR * 0.58);
        }
        ctx.stroke();
        ctx.fillStyle = '#f3ca81';
        ctx.beginPath();
        ctx.arc(wheelR * 0.43, 0, wheelR * 0.13, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (opts.label && pw >= 22) {
      const baseSize = clamp(ph * 0.35, 8, 13);
      const maxLabelW = Math.max(12, pw - 10);
      const baseW = measureRichText(ctx, opts.label, baseSize, '800').width;
      const size = baseW > maxLabelW ? clamp(baseSize * (maxLabelW / Math.max(1, baseW)), 5.8, baseSize) : baseSize;
      const textW = size === baseSize ? baseW : measureRichText(ctx, opts.label, size, '800').width;
      const fit = textW > maxLabelW ? clamp(maxLabelW / Math.max(1, textW), 0.4, 1) : 1;
      const ly = -ph * 0.61;
      const lum = this._getColorLuminance(fill);
      const whiteContrast = 1.05 / (lum + 0.05);
      const darkContrast = (lum + 0.05) / 0.059;
      const needsPill = Math.max(whiteContrast, darkContrast) < 5.2 || (lum >= 0.06 && lum <= 0.58);
      ctx.save();
      ctx.translate(0, ly);
      if (needsPill) {
        const pillW = Math.min(pw - 2, textW * fit + 6);
        const pillH = Math.min(ph * 0.44, size + 4);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        this._roundRect(ctx, -pillW * 0.5, -pillH * 0.5, pillW, pillH, Math.min(4, pillH * 0.4));
        ctx.fill();
        ctx.fillStyle = '#ffffff';
      } else {
        ctx.fillStyle = darkContrast > whiteContrast ? '#0f172a' : '#ffffff';
      }
      if (fit < 1) ctx.scale(fit, 1);
      drawRichText(ctx, opts.label, 0, 0, size, '800', 'center');
      ctx.restore();
    }
    ctx.restore();
  }

  /** Realistic 3D-Shaded Helical Coil Spring between two world points */
  drawSpring(wx1, wy1, wx2, wy2, coils = 10, widthWorld = 0.28, color = null) {
    const p1 = this.toScreen(wx1, wy1);
    const p2 = this.toScreen(wx2, wy2);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    if (len < 8) return;

    const ang = Math.atan2(dy, dx);
    const amp = widthWorld * this.scale * 0.5;
    const lead = Math.min(14, len * 0.12);
    const span = len - 2 * lead;

    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p1.x, p1.y);
    ctx.rotate(ang);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const nCoils = Math.max(2, Math.round(coils));
    const base = color || (this.isDark ? '#cbd5e1' : '#64748b');
    const rearColor = color ? this._shadeColor(color, -44) : (this.isDark ? '#475569' : '#334155');
    const coilTilt = Math.min(span / (nCoils * 4.2), amp * 0.26);
    const wireW = clamp(amp * 0.32, 2.2, 3.8);
    const ptAt = (u, yOff = 0) => {
      const th = u * nCoils * Math.PI * 2;
      return [lead + u * span - Math.cos(th) * coilTilt + coilTilt, Math.sin(th) * amp + yOff, Math.cos(th)];
    };
    const drawHalfPass = (front, yOff = 0) => {
      const steps = nCoils * 14;
      ctx.beginPath();
      let drawing = false;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const [x, y, z] = ptAt(u, yOff);
        const match = front ? z >= -0.06 : z <= 0.06;
        if (match) {
          if (!drawing) { ctx.moveTo(x, y); drawing = true; }
          else ctx.lineTo(x, y);
        } else {
          drawing = false;
        }
      }
      ctx.stroke();
    };

    // Soft cast shadow under full helix
    ctx.strokeStyle = this.isDark ? 'rgba(0, 0, 0, 0.38)' : 'rgba(15, 23, 42, 0.18)';
    ctx.lineWidth = wireW + 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 2.6);
    ctx.lineTo(lead, 2.6);
    const sSteps = nCoils * 10;
    for (let i = 1; i <= sSteps; i++) {
      const [x, y] = ptAt(i / sSteps, 2.6);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(len, 2.6);
    ctx.stroke();

    // End straight lead wires
    ctx.strokeStyle = rearColor;
    ctx.lineWidth = wireW * 0.92;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(lead, 0);
    ctx.moveTo(lead + span, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();

    // Rear receding half-turns (darker shaded steel)
    ctx.strokeStyle = rearColor;
    ctx.lineWidth = wireW * 0.88;
    drawHalfPass(false, 0);

    // Front foreground half-turns (bright cylindrical metallic gradient)
    const steelGrad = ctx.createLinearGradient(0, -amp, 0, amp);
    steelGrad.addColorStop(0, color ? this._shadeColor(color, 52) : '#f8fafc');
    steelGrad.addColorStop(0.42, base);
    steelGrad.addColorStop(1, color ? this._shadeColor(color, -26) : (this.isDark ? '#64748b' : '#334155'));
    ctx.strokeStyle = steelGrad;
    ctx.lineWidth = wireW;
    drawHalfPass(true, 0);

    // Crisp specular ridge on foreground coils
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.lineWidth = Math.max(0.85, wireW * 0.28);
    drawHalfPass(true, -0.75);

    // Machined end mounting eyelets
    const eyeR = clamp(wireW * 0.85, 2.0, 3.3);
    for (const ex of [0, len]) {
      ctx.fillStyle = this.isDark ? '#0f172a' : '#f8fafc';
      ctx.strokeStyle = base;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ex, 0, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  /** Grooved Laboratory Pulley Wheel (Figma Design System: Machined Steel Rim + Brass Hub) */
  drawPulley(wx, wy, rWorld = 0.35, spinRad = 0) {
    const p = this.toScreen(wx, wy);
    const r = rWorld * this.scale;
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p.x, p.y);

    const pulleyDrawn = drawSimSprite(ctx, 'pulley_wheel', 0, 0, r * 2.08, {
      angle: spinRad,
      shadow: true,
      shadowBlur: 8,
      shadowOffsetY: 3
    });
    if (pulleyDrawn) {
      ctx.save();
      ctx.rotate(spinRad);
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(r * 0.62, 0, Math.max(2, r * 0.095), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = this.isDark ? 'rgba(0,0,0,0.22)' : 'rgba(15,23,42,0.09)';
      ctx.beginPath();
      ctx.arc(0, 4.2, r + 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.isDark ? 'rgba(0,0,0,0.42)' : 'rgba(15,23,42,0.20)';
      ctx.beginPath();
      ctx.arc(0, 1.8, r + 1.5, 0, Math.PI * 2);
      ctx.fill();

      const rimGrad = ctx.createLinearGradient(0, -r, 0, r);
      rimGrad.addColorStop(0, '#94a3b8');
      rimGrad.addColorStop(0.28, '#475569');
      rimGrad.addColorStop(0.7, '#1e293b');
      rimGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = Math.max(1.2, r * 0.08);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = this.isDark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = Math.max(1.3, r * 0.065);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = this.isDark ? '#1e293b' : '#e2e8f0';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.isDark ? '#475569' : '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.save();
      ctx.rotate(spinRad);
      ctx.strokeStyle = this.isDark ? '#94a3b8' : '#475569';
      ctx.lineWidth = Math.max(2, r * 0.11);
      ctx.lineCap = 'round';
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74);
        ctx.stroke();
      }
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(r * 0.56, 0, Math.max(1.8, r * 0.09), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const hubR = Math.max(4, r * 0.28);
      const hubGrad = ctx.createLinearGradient(0, -hubR, 0, hubR);
      hubGrad.addColorStop(0, '#fde68a');
      hubGrad.addColorStop(0.5, '#d97706');
      hubGrad.addColorStop(1, '#92400e');
      ctx.fillStyle = hubGrad;
      ctx.beginPath();
      ctx.arc(0, 0, hubR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.5, hubR * 0.34), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Taut cord / rope line */
  drawCord(wx1, wy1, wx2, wy2, color = null) {
    const p1 = this.toScreen(wx1, wy1);
    const p2 = this.toScreen(wx2, wy2);
    const ctx = this.ctx;
    const base = color || this.colors.metalLight;
    ctx.save();
    ctx.lineCap = 'round';
    // Soft ambient shadow behind taut cord
    ctx.strokeStyle = this.isDark ? 'rgba(0, 0, 0, 0.34)' : 'rgba(15, 23, 42, 0.16)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y + 1.4);
    ctx.lineTo(p2.x, p2.y + 1.4);
    ctx.stroke();
    // Base cord
    ctx.strokeStyle = base;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    // Subtle braided highlight strand
    ctx.strokeStyle = this.isDark ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.setLineDash([3, 3.5]);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - 0.35);
    ctx.lineTo(p2.x, p2.y - 0.35);
    ctx.stroke();
    ctx.restore();
  }

  /** Unified Studio Tubular Dynamometer (any orientation from hook/anchor to pull end) */
  drawDynamometer(wx1, wy1, wx2, wy2, forceVal = 0, maxForce = 50, opts = {}) {
    const p1 = this.toScreen(wx1, wy1);
    const p2 = this.toScreen(wx2, wy2);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const span = Math.hypot(dx, dy);
    if (span < 16) return;

    const ang = Math.atan2(dy, dx);
    const color = opts.color || PALETTE.amber;
    const halfH = clamp(opts.halfH ?? 10.5, 6, 15);
    const showHook = opts.showHook !== false;
    const showRing = opts.showRing !== false;
    const showSpring = opts.showSpring !== false;
    const frac = clamp(Math.abs(forceVal) / Math.max(1e-6, maxForce), 0.04, 0.96);

    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p1.x, p1.y);
    ctx.rotate(ang);

    const tubeStart = showHook ? 7 : 0;
    const tubeEnd = showRing ? Math.max(tubeStart + 18, span - 8) : span;
    const tubeW = Math.max(18, tubeEnd - tubeStart);

    // Brass tie eyelet at hook end
    if (showHook) {
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(3.5, 0, 4.0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Translucent acrylic graduated housing tube
    const tubeGrad = ctx.createLinearGradient(0, -halfH, 0, halfH);
    tubeGrad.addColorStop(0, this.isDark ? 'rgba(148, 163, 184, 0.30)' : 'rgba(255, 255, 255, 0.88)');
    tubeGrad.addColorStop(0.32, this.isDark ? 'rgba(30, 41, 59, 0.58)' : 'rgba(226, 232, 240, 0.76)');
    tubeGrad.addColorStop(1, this.isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(148, 163, 184, 0.58)');
    ctx.fillStyle = tubeGrad;
    ctx.strokeStyle = opts.borderColor || '#94a3b8';
    ctx.lineWidth = opts.borderWidth ?? 1.4;
    ctx.beginPath();
    ctx.roundRect(tubeStart, -halfH, tubeW, halfH * 2, 5);
    ctx.fill();
    ctx.stroke();

    // Graduated Newton calibration ticks along upper edge
    const nTicks = 8;
    ctx.strokeStyle = this.isDark ? 'rgba(226, 232, 240, 0.54)' : 'rgba(51, 65, 85, 0.58)';
    ctx.lineWidth = 1;
    for (let i = 1; i < nTicks; i++) {
      const tx = tubeStart + (i / nTicks) * tubeW;
      const major = i % 2 === 0;
      ctx.beginPath();
      ctx.moveTo(tx, -halfH + 0.8);
      ctx.lineTo(tx, -halfH + (major ? halfH * 0.62 : halfH * 0.36));
      ctx.stroke();
    }

    // Sliding force indicator sleeve
    const indX = tubeStart + frac * (tubeW - 6);
    ctx.fillStyle = color === PALETTE.amber ? PALETTE.red : color;
    ctx.fillRect(indX, -halfH + 1.5, 4.2, (halfH - 1.5) * 2);

    // Brass end cap & ergonomic pull ring
    if (showRing) {
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.roundRect(tubeEnd - 3, -halfH + 2, 6, (halfH - 2) * 2, 2);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(span + 1.5, 0, Math.min(5.5, halfH * 0.56), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    if (showSpring) {
      const ux = (wx2 - wx1);
      const uy = (wy2 - wy1);
      const wLen = Math.hypot(ux, uy) || 1;
      const nx = ux / wLen;
      const ny = uy / wLen;
      const padA = Math.min(0.14, wLen * 0.14);
      const padB = Math.min(0.16, wLen * 0.16);
      this.drawSpring(
        wx1 + nx * padA,
        wy1 + ny * padA,
        wx2 - nx * padB,
        wy2 - ny * padB,
        opts.coils ?? 7,
        opts.springWidth ?? 0.16,
        color
      );
    }
  }

  /** Unified Studio Slotted Brass/Steel Hanger Mass */
  drawSlottedMass(wx, wy, wWorld, hWorld, massKg = 1, opts = {}) {
    const ctx = this.ctx;
    const p = this.toScreen(wx, wy);
    const pw = wWorld * this.scale;
    const ph = hWorld * this.scale;
    const anchor = opts.anchor || 'center';
    const topY = anchor === 'top' ? p.y : p.y - ph * 0.5;
    const midY = topY + ph * 0.5;
    const tone = opts.tone || 'brass';
    const label = opts.label || '';

    const palette = tone === 'steel'
      ? ['#334155', '#64748b', '#e2e8f0', '#94a3b8', '#1e293b']
      : ['#78350f', '#d97706', '#fef08a', '#ca8a04', '#451a03'];

    ctx.save();
    // Hanger hook at top
    ctx.strokeStyle = tone === 'steel' ? '#cbd5e1' : '#eab308';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(p.x, topY - 4, 5, Math.PI * 0.8, Math.PI * 2.3);
    ctx.stroke();

    // Central hanger rod
    ctx.fillStyle = tone === 'steel' ? '#94a3b8' : '#ca8a04';
    ctx.fillRect(p.x - 2.2, topY - 1, 4.4, 8);

    // Stacked slotted weight discs
    const nDiscs = clamp(Math.round(massKg), 2, 6);
    const stackTop = topY + 6;
    const stackH = Math.max(12, ph - 6);
    const discH = stackH / nDiscs;

    // Cast shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.roundRect(p.x - pw * 0.46 + 3, stackTop + 3, pw * 0.92, stackH, 4);
    ctx.fill();

    for (let i = 0; i < nDiscs; i++) {
      const dy = stackTop + i * discH;
      const dw = pw * (i === nDiscs - 1 ? 0.96 : 0.88);
      const bGrad = ctx.createLinearGradient(p.x - dw * 0.5, dy, p.x + dw * 0.5, dy);
      bGrad.addColorStop(0, palette[0]);
      bGrad.addColorStop(0.22, palette[1]);
      bGrad.addColorStop(0.45, palette[2]);
      bGrad.addColorStop(0.72, palette[3]);
      bGrad.addColorStop(1, palette[4]);

      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.roundRect(p.x - dw * 0.5, dy + 0.6, dw, Math.max(2, discH - 1.2), 2.5);
      ctx.fill();

      ctx.strokeStyle = tone === 'steel' ? 'rgba(15, 23, 42, 0.55)' : 'rgba(69, 26, 3, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Machined front slot notch
      ctx.fillStyle = 'rgba(30, 15, 5, 0.44)';
      ctx.fillRect(p.x - 2.2, dy + 1.5, 4.4, Math.max(1, discH - 3));
    }

    if (label) {
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      const tw = Math.max(32, ctx.measureText(label).width + 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
      ctx.beginPath();
      ctx.roundRect(p.x - tw * 0.5, midY - 8, tw, 17, 4);
      ctx.fill();
      ctx.fillStyle = tone === 'steel' ? '#f8fafc' : '#fef08a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawRichCtxText(ctx, label, p.x, midY + 0.5);
    }
    ctx.restore();
  }

  /** Unified Brass Quadrant Protractor Arc (0°–90° graduated ticks + angle wedge) */
  drawProtractorArc(wx, wy, rWorld, startRad, endRad, label = '', color = PALETTE.amber) {
    const ctx = this.ctx;
    const p = this.toScreen(wx, wy);
    const r = rWorld * this.scale;
    const minA = Math.min(startRad, endRad);
    const maxA = Math.max(startRad, endRad);

    ctx.save();
    ctx.fillStyle = this.isDark ? 'rgba(245, 158, 11, 0.08)' : 'rgba(217, 119, 6, 0.09)';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, r, 0, -Math.PI * 0.5, true);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = this.isDark ? 'rgba(251, 191, 36, 0.35)' : 'rgba(180, 83, 9, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, -Math.PI * 0.5, true);
    ctx.stroke();

    for (let d = 0; d <= 90; d += 5) {
      const a = (d * Math.PI) / 180;
      const major = d % 15 === 0;
      const rIn = r - (major ? 8 : 4.5);
      ctx.strokeStyle = major
        ? (this.isDark ? 'rgba(253, 224, 71, 0.55)' : 'rgba(146, 64, 14, 0.55)')
        : (this.isDark ? 'rgba(253, 224, 71, 0.25)' : 'rgba(146, 64, 14, 0.28)');
      ctx.lineWidth = major ? 1.3 : 0.9;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(a) * rIn, p.y - Math.sin(a) * rIn);
      ctx.lineTo(p.x + Math.cos(a) * r, p.y - Math.sin(a) * r);
      ctx.stroke();
    }

    ctx.fillStyle = color;
    ctx.globalAlpha = 0.20;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, r, -minA, -maxA, true);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, -minA, -maxA, true);
    ctx.stroke();
    ctx.restore();

    if (label) {
      const mid = (startRad + endRad) * 0.5;
      const lr = rWorld + 0.38;
      this.queueLabel(label, wx + Math.cos(mid) * lr, wy + Math.sin(mid) * lr, { color });
    }
  }

  /** Unified Target Bullseye Pad with Hit Pulse & Flag */
  drawTargetBullseye(wx, wy, hitPulse = 0) {
    const ctx = this.ctx;
    const p = this.toScreen(wx, wy);

    ctx.save();
    ctx.translate(p.x, p.y);

    if (hitPulse > 0.02) {
      const gR = 26 + hitPulse * 14;
      const g = ctx.createRadialGradient(0, -2, 2, 0, -2, gR);
      g.addColorStop(0, `rgba(16, 185, 129, ${0.55 * hitPulse})`);
      g.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -2, gR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-18, -3, 36, 5, 2);
    ctx.fill();
    ctx.stroke();

    const rings = [
      { rx: 16, ry: 5.5, color: '#ef4444' },
      { rx: 11.5, ry: 4.0, color: '#f8fafc' },
      { rx: 7.0, ry: 2.6, color: '#ef4444' },
      { rx: 3.0, ry: 1.2, color: '#facc15' }
    ];
    rings.forEach((rg) => {
      ctx.fillStyle = rg.color;
      ctx.beginPath();
      ctx.ellipse(0, -2.5, rg.rx, rg.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(0, -18);
    ctx.stroke();

    ctx.fillStyle = PALETTE.emerald;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(12, -14);
    ctx.lineTo(0, -10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Graduated Angle Arc / Protractor */
  drawAngleArc(wx, wy, rWorld, startRad, endRad, label = '', color = PALETTE.amber) {
    const p = this.toScreen(wx, wy);
    const r = rWorld * this.scale;
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, r, -startRad, -endRad, endRad > startRad);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, -startRad, -endRad, endRad > startRad);
    ctx.stroke();

    if (r >= 14) {
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2, r - 4), -startRad, -endRad, endRad > startRad);
      ctx.stroke();
      ctx.globalAlpha = 0.78;
      for (const a of [startRad, endRad]) {
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * (r - 3.5), p.y - Math.sin(a) * (r - 3.5));
        ctx.lineTo(p.x + Math.cos(a) * (r + 3.5), p.y - Math.sin(a) * (r + 3.5));
        ctx.stroke();
      }
    }
    ctx.restore();

    if (label) {
      const mid = (startRad + endRad) * 0.5;
      const lr = rWorld + 0.36;
      this.queueLabel(label, wx + Math.cos(mid) * lr, wy + Math.sin(mid) * lr, { color });
    }
  }

  /**
   * Photorealistic Laminated Silicon-Steel Transformer Core
   * Renders brushed metallic sheets, lamination lines, corner bolts, inner window, and animated magnetic flux Φ(t)
   */
  drawLaminatedCore(cx, cy, outerW, outerH, legW, opts = {}) {
    const ctx = this.ctx;
    const pLT = this.toScreen(cx - outerW / 2, cy + outerH / 2);
    const pRB = this.toScreen(cx + outerW / 2, cy - outerH / 2);
    const pw = pRB.x - pLT.x;
    const ph = pRB.y - pLT.y;
    const legPx = legW * this.scale;

    ctx.save();
    // Subtle drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.roundRect(pLT.x + 5, pLT.y + 7, pw, ph, 8);
    ctx.fill();

    // Brushed silicon-steel metallic body
    const metalGrad = ctx.createLinearGradient(pLT.x, pLT.y, pRB.x, pRB.y);
    if (this.isDark) {
      metalGrad.addColorStop(0, '#475569');
      metalGrad.addColorStop(0.28, '#64748b');
      metalGrad.addColorStop(0.55, '#334155');
      metalGrad.addColorStop(0.82, '#475569');
      metalGrad.addColorStop(1, '#1e293b');
    } else {
      metalGrad.addColorStop(0, '#cbd5e1');
      metalGrad.addColorStop(0.32, '#e2e8f0');
      metalGrad.addColorStop(0.6, '#94a3b8');
      metalGrad.addColorStop(1, '#64748b');
    }

    ctx.fillStyle = metalGrad;
    ctx.beginPath();
    ctx.roundRect(pLT.x, pLT.y, pw, ph, 7);
    ctx.fill();

    // Laminated sheet striations (fine horizontal grain)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pLT.x, pLT.y, pw, ph, 7);
    ctx.clip();
    ctx.strokeStyle = this.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
    ctx.lineWidth = 1;
    for (let y = pLT.y + 4; y < pRB.y; y += 4.5) {
      ctx.beginPath();
      ctx.moveTo(pLT.x, y);
      ctx.lineTo(pRB.x, y);
      ctx.stroke();
    }
    ctx.restore();

    // Outer bevel stroke
    ctx.strokeStyle = this.isDark ? '#94a3b8' : '#475569';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(pLT.x, pLT.y, pw, ph, 7);
    ctx.stroke();

    // Inner hollow window cutout
    const inX = pLT.x + legPx;
    const inY = pLT.y + legPx;
    const inW = pw - 2 * legPx;
    const inH = ph - 2 * legPx;
    ctx.fillStyle = this.colors.bg;
    ctx.beginPath();
    ctx.roundRect(inX, inY, inW, inH, 4);
    ctx.fill();
    ctx.strokeStyle = this.isDark ? '#1e293b' : '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Corner assembly bolts/rivets
    const bOff = legPx * 0.42;
    const corners = [
      [pLT.x + bOff, pLT.y + bOff],
      [pRB.x - bOff, pLT.y + bOff],
      [pLT.x + bOff, pRB.y - bOff],
      [pRB.x - bOff, pRB.y - bOff]
    ];
    for (const [bx, by] of corners) {
      ctx.fillStyle = this.isDark ? '#1e293b' : '#64748b';
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.isDark ? '#94a3b8' : '#e2e8f0';
      ctx.beginPath();
      ctx.arc(bx - 1, by - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing pulsating magnetic flux loop Φ(t) inside the steel core
    const flux = opts.flux ?? 0;
    const phase = opts.phase ?? 0;
    const fluxMag = Math.abs(flux);
    if (fluxMag > 0.02 || opts.showFluxAlways) {
      const fx = pLT.x + legPx * 0.5;
      const fy = pLT.y + legPx * 0.5;
      const fw = pw - legPx;
      const fh = ph - legPx;
      const dir = flux >= 0 ? 1 : -1;

      ctx.save();
      ctx.strokeStyle = '#22d3ee';
      ctx.globalAlpha = 0.22 + 0.68 * fluxMag;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -phase * 22 * dir;
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 5);
      ctx.stroke();

      // Secondary soft glow pass
      ctx.globalAlpha = 0.14 * fluxMag;
      ctx.lineWidth = 7;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 5);
      ctx.stroke();

      // Flux directional chevrons on top and bottom yokes
      ctx.globalAlpha = 0.45 + 0.55 * fluxMag;
      ctx.fillStyle = '#38bdf8';
      const drawChevron = (ax, ay, angle) => {
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -4.5);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      drawChevron(fx + fw * 0.5, fy, dir > 0 ? 0 : Math.PI);
      drawChevron(fx + fw * 0.5, fy + fh, dir > 0 ? Math.PI : 0);
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Wire-by-Wire 3D-Shaded Helical Copper Coil Winding
   * Wraps realistically around a core leg with bakelite bobbin flanges, specular copper enamel strands,
   * and animated current pulses flowing turn-by-turn.
   */
  drawCopperCoil(cx, cy, coreW, coilH, turns, opts = {}) {
    const ctx = this.ctx;
    const nVis = Math.max(4, Math.min(26, Math.round(turns)));
    const pTop = this.toScreen(cx, cy + coilH / 2);
    const pBot = this.toScreen(cx, cy - coilH / 2);
    const hPx = pBot.y - pTop.y;
    const halfW = (coreW * 0.5 + 0.14) * this.scale;
    const pitch = hPx / nVis;
    const wireThick = Math.max(2.6, Math.min(6.2, pitch * 0.68));
    const phase = opts.phase ?? 0;
    const current = opts.current ?? 0;
    const tint = opts.tint || 'copper'; // 'copper' | 'emerald' | 'blue'

    const cDark = tint === 'emerald' ? '#065f46' : tint === 'blue' ? '#1e3a8a' : '#78350f';
    const cMid = tint === 'emerald' ? '#10b981' : tint === 'blue' ? '#3b82f6' : '#d97706';
    const cLight = tint === 'emerald' ? '#a7f3d0' : tint === 'blue' ? '#bfdbfe' : '#fde68a';

    ctx.save();
    // 1. Bakelite Insulator Bobbin Flanges (top & bottom collars)
    const flangeW = halfW * 2 + 12;
    const flangeH = 6;
    ctx.fillStyle = this.isDark ? '#27272a' : '#3f3f46';
    ctx.strokeStyle = this.isDark ? '#52525b' : '#18181b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(pTop.x - flangeW / 2, pTop.y - flangeH - 1, flangeW, flangeH, 2.5);
    ctx.roundRect(pBot.x - flangeW / 2, pBot.y + 1, flangeW, flangeH, 2.5);
    ctx.fill();
    ctx.stroke();

    // 2. Back half-turns (wrapping behind core leg)
    ctx.strokeStyle = cDark;
    ctx.lineWidth = wireThick * 0.88;
    ctx.lineCap = 'round';
    for (let i = 0; i < nVis; i++) {
      const y1 = pTop.y + (i + 0.18) * pitch;
      const y2 = pTop.y + (i + 0.82) * pitch;
      ctx.beginPath();
      ctx.moveTo(pTop.x - halfW - 3, y1);
      ctx.quadraticCurveTo(pTop.x - halfW - 9, (y1 + y2) * 0.5, pTop.x - halfW - 1, y2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pTop.x + halfW + 1, y1);
      ctx.quadraticCurveTo(pTop.x + halfW + 9, (y1 + y2) * 0.5, pTop.x + halfW + 3, y2);
      ctx.stroke();
    }

    // 3. Front helical copper enamel wires (each wire individually shaded in 3D!)
    const wireGrad = ctx.createLinearGradient(pTop.x - halfW, 0, pTop.x + halfW, 0);
    wireGrad.addColorStop(0, cDark);
    wireGrad.addColorStop(0.24, cMid);
    wireGrad.addColorStop(0.46, cLight);
    wireGrad.addColorStop(0.72, cMid);
    wireGrad.addColorStop(1, cDark);

    for (let i = 0; i < nVis; i++) {
      const yL = pTop.y + (i + 0.32) * pitch;
      const yR = pTop.y + (i + 0.68) * pitch;
      const ctrlY = (yL + yR) * 0.5 + pitch * 0.16;

      // Cast shadow beneath each copper strand
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.lineWidth = wireThick + 1.2;
      ctx.beginPath();
      ctx.moveTo(pTop.x - halfW - 2, yL + 1.8);
      ctx.quadraticCurveTo(pTop.x, ctrlY + 1.8, pTop.x + halfW + 2, yR + 1.8);
      ctx.stroke();

      // Shaded metallic copper strand
      ctx.strokeStyle = wireGrad;
      ctx.lineWidth = wireThick;
      ctx.beginPath();
      ctx.moveTo(pTop.x - halfW - 2, yL);
      ctx.quadraticCurveTo(pTop.x, ctrlY, pTop.x + halfW + 2, yR);
      ctx.stroke();

      // Thin specular enamel highlight along wire crest
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = Math.max(0.8, wireThick * 0.22);
      ctx.beginPath();
      ctx.moveTo(pTop.x - halfW * 0.65, yL - wireThick * 0.18);
      ctx.quadraticCurveTo(pTop.x, ctrlY - wireThick * 0.22, pTop.x + halfW * 0.55, yR - wireThick * 0.18);
      ctx.stroke();

      // Animated current pulse sliding across coil turns
      if (Math.abs(current) > 0.05) {
        const u = ((phase * 0.55 * Math.sign(current) + i * 0.27) % 1 + 1) % 1;
        const px = (1 - u) * (1 - u) * (pTop.x - halfW) + 2 * (1 - u) * u * pTop.x + u * u * (pTop.x + halfW);
        const py = (1 - u) * (1 - u) * yL + 2 * (1 - u) * u * ctrlY + u * u * yR;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.72 * Math.min(1, Math.abs(current));
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.8, wireThick * 0.38), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  /**
   * Photorealistic 3D Cylindrical Laboratory DC Battery Pack
   */
  drawBattery(wx, wy, opts = {}) {
    const { voltage = null, label = '', reversed = false, halfH = 0.72 } = opts;
    const ctx = this.ctx;
    const pTop = this.toScreen(wx, wy + halfH);
    const pBot = this.toScreen(wx, wy - halfH);
    const h = Math.max(46, pBot.y - pTop.y);
    const w = Math.max(28, h * 0.50);
    const cx = pTop.x;
    const topY = (pTop.y + pBot.y) * 0.5 - h * 0.5;
    const botY = topY + h;

    ctx.save();
    if (reversed) {
      ctx.translate(0, topY + botY);
      ctx.scale(1, -1);
    }
    const collarH = (h - 14) * 0.26;
    const batDrawn = drawSimSprite(ctx, 'battery_cell', cx, (topY + botY) * 0.5, h, {
      angle: -Math.PI / 2,
      shadow: true,
      shadowBlur: 8,
      shadowOffsetY: 3
    });
    if (!batDrawn) {
      const isHighV = voltage !== null && Number(voltage) >= 6;
      ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;

      const bodyGrad = ctx.createLinearGradient(cx - w * 0.5, 0, cx + w * 0.5, 0);
      if (isHighV) {
        bodyGrad.addColorStop(0, '#0f766e');
        bodyGrad.addColorStop(0.42, '#115e59');
        bodyGrad.addColorStop(1, '#0f172a');
      } else {
        bodyGrad.addColorStop(0, '#1e293b');
        bodyGrad.addColorStop(0.42, '#334155');
        bodyGrad.addColorStop(1, '#0f172a');
      }
      ctx.fillStyle = bodyGrad;
      this._roundRect(ctx, cx - w * 0.5, topY + 7, w, h - 13, 6);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      const copGrad = ctx.createLinearGradient(cx - w * 0.5, 0, cx + w * 0.5, 0);
      copGrad.addColorStop(0, '#fcd34d');
      copGrad.addColorStop(0.48, isHighV ? '#f59e0b' : '#d97706');
      copGrad.addColorStop(1, '#92400e');
      ctx.fillStyle = copGrad;
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.5 + 0.5, topY + 7.5, w - 1, collarH, [5, 5, 0, 0]);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      this._roundRect(ctx, cx - w * 0.34, topY + 10, Math.max(4, w * 0.15), h - 20, 3);
      ctx.fill();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      this._roundRect(ctx, cx - w * 0.5, topY + 7, w, h - 13, 6);
      ctx.stroke();

      const capW = w * 0.46;
      const nubGrad = ctx.createLinearGradient(cx - capW * 0.5, 0, cx + capW * 0.5, 0);
      nubGrad.addColorStop(0, '#fde68a');
      nubGrad.addColorStop(0.5, '#d97706');
      nubGrad.addColorStop(1, '#92400e');
      ctx.fillStyle = nubGrad;
      ctx.beginPath();
      ctx.roundRect(cx - capW * 0.5, topY, capW, 8, [3, 3, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(cx - capW * 0.5, botY - 7, capW, 7, [0, 0, 3, 3]);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const compactBat = h < 64;
    ctx.font = `700 ${compactBat ? 10 : 12}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('+', cx, topY + 7.5 + collarH * 0.5);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('−', cx, botY - (compactBat ? 10.5 : 14));

    if (voltage !== null && Number.isFinite(Number(voltage))) {
      ctx.save();
      if (reversed) {
        const labelCy = topY + h * 0.52;
        ctx.translate(0, labelCy * 2);
        ctx.scale(1, -1);
      }
      ctx.fillStyle = '#ffffff';
      const vNum = Number(voltage);
      const vStr = Math.abs(vNum - Math.round(vNum)) > 0.05 ? `${vNum.toFixed(1)}V` : `${Math.round(vNum)}V`;
      if (compactBat) {
        const midY = (topY + 7.5 + collarH + (botY - 14)) * 0.5;
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.fillText(vStr, cx, midY);
      } else {
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        ctx.fillText(vStr, cx, topY + h * 0.50);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '600 8px "Outfit", sans-serif';
        ctx.fillText('DC', cx, topY + h * 0.64);
      }
      ctx.restore();
    }
    ctx.restore();

    if (label) {
      this.queueLabel(label, wx - 1.15, wy, { color: PALETTE.red });
    }
  }

  /**
   * Photorealistic Incandescent Laboratory Bulb with Glowing Tungsten Filament & Volumetric Halo
   */
  drawIncandescentBulb(wx, wy, rWorld = 0.52, brightness = 0.6, opts = {}) {
    const p = this.toScreen(wx, wy);
    const r = rWorld * this.scale;
    const b = Math.max(0, Math.min(1.2, brightness));
    const ctx = this.ctx;

    ctx.save();
    // Volumetric warm light bloom
    if (b > 0.02) {
      const haloR = r * (2.2 + b * 2.1);
      const halo = ctx.createRadialGradient(p.x, p.y, r * 0.15, p.x, p.y, haloR);
      halo.addColorStop(0, `rgba(254, 240, 138, ${Math.min(0.85, b * 0.72)})`);
      halo.addColorStop(0.35, `rgba(251, 191, 36, ${Math.min(0.42, b * 0.34)})`);
      halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
      ctx.fill();
    }

    // E27 Lamp Holder Socket Base with Left & Right Brass Binding Posts (preserved for exact circuit wire connections)
    const baseW = r * 0.76;
    const baseH = r * 0.56;
    const baseY = p.y + r * 0.80;
    const sockW = r * 1.95;
    const sockH = r * 0.44;
    const sockY = baseY + baseH * 0.72;
    const sockGrad = ctx.createLinearGradient(p.x - sockW / 2, sockY, p.x - sockW / 2, sockY + sockH);
    sockGrad.addColorStop(0, this.isDark ? '#334155' : '#475569');
    sockGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = sockGrad;
    ctx.strokeStyle = this.isDark ? 'rgba(226, 232, 240, 0.35)' : 'rgba(15, 23, 42, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(p.x - sockW / 2, sockY, sockW, sockH, 4);
    ctx.fill();
    ctx.stroke();

    // Two brass binding-post screw terminals on left & right of the socket
    const termY = sockY + sockH * 0.5;
    const termOffX = sockW * 0.42;
    [p.x - termOffX, p.x + termOffX].forEach((tx, idx) => {
      ctx.fillStyle = idx === 0 ? '#f59e0b' : '#cbd5e1';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(tx, termY, Math.max(3.6, r * 0.16), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Inner golden filament radiance shining through the translucent glass sprite when lit
    if (b > 0.05) {
      const innerG = ctx.createRadialGradient(p.x, p.y - r * 0.08, r * 0.06, p.x, p.y - r * 0.05, r * 0.96);
      innerG.addColorStop(0, `rgba(255, 253, 232, ${Math.min(0.95, 0.45 + b * 0.48)})`);
      innerG.addColorStop(0.45, `rgba(253, 224, 71, ${Math.min(0.75, 0.22 + b * 0.45)})`);
      innerG.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = innerG;
      ctx.beginPath();
      ctx.arc(p.x, p.y - r * 0.05, r * 0.96, 0, Math.PI * 2);
      ctx.fill();
    }

    const bulbBottomY = sockY + sockH * 0.42;
    const bulbH = Math.max(28, bulbBottomY - (p.y - r * 1.15));
    const bulbDrawn = drawSimSprite(ctx, 'lab_bulb', p.x, bulbBottomY, 0, {
      targetH: bulbH,
      anchorY: 'bottom',
      shadow: true,
      shadowBlur: 6,
      shadowOffsetY: 2
    });
    if (bulbDrawn) {
      // Glowing incandescent tungsten filament core accent when energized
      if (b > 0.08) {
        ctx.save();
        ctx.strokeStyle = b > 0.55 ? '#fffbeb' : '#fde047';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 8 + b * 10;
        ctx.lineWidth = 1.6 + b * 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x - r * 0.24, p.y - r * 0.22);
        ctx.quadraticCurveTo(p.x, p.y - r * 0.14, p.x + r * 0.24, p.y - r * 0.22);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      const brassGrad = ctx.createLinearGradient(p.x - baseW / 2, baseY, p.x + baseW / 2, baseY);
      brassGrad.addColorStop(0, '#713f12');
      brassGrad.addColorStop(0.4, '#d97706');
      brassGrad.addColorStop(0.7, '#fde68a');
      brassGrad.addColorStop(1, '#713f12');
      ctx.fillStyle = brassGrad;
      ctx.beginPath();
      ctx.roundRect(p.x - baseW / 2, baseY, baseW, baseH, [2, 2, 4, 4]);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1;
      for (let k = 1; k <= 3; k++) {
        const ty = baseY + (baseH * k) / 4;
        ctx.beginPath();
        ctx.moveTo(p.x - baseW / 2, ty);
        ctx.lineTo(p.x + baseW / 2, ty + 1.2);
        ctx.stroke();
      }
      const tipY = baseY + baseH;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(p.x - baseW * 0.24, tipY, baseW * 0.48, r * 0.14, [0, 0, 4, 4]);
      ctx.fill();

      const glassGrad = ctx.createRadialGradient(p.x - r * 0.25, p.y - r * 0.25, r * 0.1, p.x, p.y, r);
      if (b > 0.08) {
        glassGrad.addColorStop(0, `rgba(254, 249, 195, ${Math.min(0.95, 0.52 + b * 0.42)})`);
        glassGrad.addColorStop(0.68, `rgba(253, 224, 71, ${Math.min(0.62, 0.18 + b * 0.36)})`);
        glassGrad.addColorStop(1, `rgba(245, 158, 11, ${Math.min(0.38, 0.12 + b * 0.22)})`);
      } else {
        glassGrad.addColorStop(0, this.isDark ? 'rgba(224, 242, 254, 0.28)' : 'rgba(224, 242, 254, 0.72)');
        glassGrad.addColorStop(1, this.isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(186, 230, 253, 0.45)');
      }
      ctx.fillStyle = glassGrad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = b > 0.08 ? '#f59e0b' : (this.isDark ? 'rgba(203, 213, 225, 0.62)' : '#64748b');
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.strokeStyle = this.isDark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x - r * 0.22, baseY);
      ctx.lineTo(p.x - r * 0.26, p.y - r * 0.05);
      ctx.moveTo(p.x + r * 0.22, baseY);
      ctx.lineTo(p.x + r * 0.26, p.y - r * 0.05);
      ctx.stroke();

      ctx.strokeStyle = b > 0.08 ? (b > 0.45 ? '#ea580c' : '#f59e0b') : '#64748b';
      ctx.lineWidth = 2.0 + b * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const coils = 5;
      for (let i = 0; i <= coils * 2; i++) {
        const fx = p.x - r * 0.26 + (r * 0.52 * i) / (coils * 2);
        const fy = p.y - r * 0.05 + (i % 2 === 0 ? 0 : -r * 0.24);
        if (i === 0) ctx.moveTo(fx, fy);
        else ctx.lineTo(fx, fy);
      }
      ctx.stroke();

      ctx.save();
      ctx.translate(p.x - r * 0.42, p.y - r * 0.36);
      ctx.rotate(-0.42);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(2.2, r * 0.16), Math.max(3.6, r * 0.30), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (opts.label) {
      this.queueLabel(opts.label, wx, wy + rWorld + 0.36, { color: b > 0.15 ? PALETTE.amber : this.colors.textMuted });
    }
    ctx.restore();
  }

  /**
   * Realistic Analog Laboratory Dial Gauge (Voltmeter / Ammeter / Galvanometer)
   */
  drawAnalogGauge(wx, wy, rWorld, value, maxVal, label, unit, color = PALETTE.emerald, bipolar = false) {
    // Figma Design System: AnalogKadran — brushed dark-slate bezel, active progress arc, tapered needle & brass pivot cap
    const p = this.toScreen(wx, wy);
    const r = rWorld * this.scale;
    const ctx = this.ctx;
    ctx.save();

    // Dual-layer elevation shadow
    ctx.fillStyle = this.isDark ? 'rgba(0,0,0,0.22)' : 'rgba(15,23,42,0.09)';
    ctx.beginPath();
    ctx.arc(p.x, p.y + 5.5, r + 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = this.isDark ? 'rgba(0,0,0,0.42)' : 'rgba(15,23,42,0.18)';
    ctx.beginPath();
    ctx.arc(p.x, p.y + 2.2, r + 3.8, 0, Math.PI * 2);
    ctx.fill();

    // 3-ring CNC turned metallic bezel (outer dark chamfer + brushed crown + recessed inner shadow ring)
    const bezel = ctx.createLinearGradient(p.x, p.y - r - 4.2, p.x, p.y + r + 4.2);
    bezel.addColorStop(0, this.isDark ? '#94a3b8' : '#64748b');
    bezel.addColorStop(0.28, this.isDark ? '#475569' : '#334155');
    bezel.addColorStop(0.65, '#1e293b');
    bezel.addColorStop(1, '#090d16');
    ctx.fillStyle = bezel;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 4.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.isDark ? 'rgba(226, 232, 240, 0.24)' : 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Upper metallic bezel specular rim arc
    ctx.strokeStyle = this.isDark ? 'rgba(241, 245, 249, 0.44)' : 'rgba(255, 255, 255, 0.68)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 2.7, -Math.PI * 0.86, -Math.PI * 0.14);
    ctx.stroke();

    // Recessed radial dial face + crisp inner trim ring
    const faceGrad = ctx.createRadialGradient(p.x, p.y - r * 0.25, r * 0.08, p.x, p.y, r);
    if (this.isDark) {
      faceGrad.addColorStop(0, '#18253a');
      faceGrad.addColorStop(0.75, '#0e1726');
      faceGrad.addColorStop(1, '#080e19');
    } else {
      faceGrad.addColorStop(0, '#ffffff');
      faceGrad.addColorStop(0.78, '#f1f5f9');
      faceGrad.addColorStop(1, '#dde5ee');
    }
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner glass bezel ambient occlusion ring
    const aoRing = ctx.createRadialGradient(p.x, p.y, Math.max(1, r * 0.80), p.x, p.y, r);
    aoRing.addColorStop(0, 'rgba(15, 23, 42, 0)');
    aoRing.addColorStop(1, this.isDark ? 'rgba(2, 6, 23, 0.55)' : 'rgba(15, 23, 42, 0.16)');
    ctx.fillStyle = aoRing;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.isDark ? '#334155' : '#94a3b8';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle concentric instrument guide ring
    ctx.strokeStyle = this.isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(71, 85, 105, 0.16)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.60, -Math.PI * 1.06, Math.PI * 0.06);
    ctx.stroke();

    // Wide crisp dial arc (-194° to +14°) leaving generous clean space in lower half for value & label
    const aStart = -Math.PI * 1.06;
    const aEnd = Math.PI * 0.06;
    const aMid = (aStart + aEnd) * 0.5; // -PI/2 (12 o'clock)
    const arcR = r * 0.84;
    const arcW = Math.max(2.4, r * 0.095);

    // Background scale track arc
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = color;
    ctx.lineWidth = arcW;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(p.x, p.y, arcR, aStart, aEnd);
    ctx.stroke();
    ctx.restore();

    // Compute normalized fraction & active needle angle
    const safeMax = Math.max(1e-6, maxVal);
    const frac = bipolar
      ? Math.max(0, Math.min(1, 0.5 + (value / safeMax) * 0.5))
      : Math.max(0, Math.min(1, Math.abs(value) / safeMax));
    const nAng = aStart + (aEnd - aStart) * frac;

    // Live colored progress arc sweep
    ctx.save();
    ctx.globalAlpha = 0.90;
    ctx.strokeStyle = color;
    ctx.lineWidth = arcW;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    if (bipolar) {
      ctx.arc(p.x, p.y, arcR, Math.min(aMid, nAng), Math.max(aMid, nAng));
    } else if (frac > 0.005) {
      ctx.arc(p.x, p.y, arcR, aStart, nAng);
    }
    ctx.stroke();
    ctx.restore();

    // Precision graduated radial scale ticks (16 intervals on standard dials)
    const nTicks = r >= 24 ? 16 : 8;
    for (let i = 0; i <= nTicks; i++) {
      const a = aStart + ((aEnd - aStart) * i) / nTicks;
      const major = nTicks === 16 ? i % 4 === 0 : i % 2 === 0;
      const mid = nTicks === 16 && i % 2 === 0 && !major;
      const r1 = r * (major ? 0.61 : mid ? 0.68 : 0.725);
      const r2 = r * 0.785;
      ctx.strokeStyle = major
        ? (this.isDark ? '#e2e8f0' : '#1e293b')
        : mid
          ? (this.isDark ? '#94a3b8' : '#64748b')
          : (this.isDark ? 'rgba(148,163,184,0.42)' : 'rgba(100,116,139,0.45)');
      ctx.lineWidth = major ? 1.75 : mid ? 1.1 : 0.75;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1);
      ctx.lineTo(p.x + Math.cos(a) * r2, p.y + Math.sin(a) * r2);
      ctx.stroke();
    }

    // Tapered counterweighted needle + soft cast shadow on dial face
    const perp = nAng + Math.PI / 2;
    const baseHalfW = Math.max(2.0, r * 0.072);
    const tipR = r * 0.725;
    const tailR = r * 0.20;
    const tailHalfW = baseHalfW * 1.15;

    ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.48)' : 'rgba(15, 23, 42, 0.18)';
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(perp) * baseHalfW + 1.4, p.y + Math.sin(perp) * baseHalfW + 2.1);
    ctx.lineTo(p.x + Math.cos(nAng) * tipR + 1.4, p.y + Math.sin(nAng) * tipR + 2.1);
    ctx.lineTo(p.x - Math.cos(perp) * baseHalfW + 1.4, p.y - Math.sin(perp) * baseHalfW + 2.1);
    ctx.lineTo(p.x - Math.cos(nAng) * tailR + 1.4, p.y - Math.sin(nAng) * tailR + 2.1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(perp) * baseHalfW, p.y + Math.sin(perp) * baseHalfW);
    ctx.lineTo(p.x + Math.cos(nAng) * tipR, p.y + Math.sin(nAng) * tipR);
    ctx.lineTo(p.x - Math.cos(perp) * baseHalfW, p.y - Math.sin(perp) * baseHalfW);
    ctx.lineTo(p.x - Math.cos(nAng) * tailR - Math.cos(perp) * tailHalfW * 0.45, p.y - Math.sin(nAng) * tailR - Math.sin(perp) * tailHalfW * 0.45);
    ctx.lineTo(p.x - Math.cos(nAng) * tailR + Math.cos(perp) * tailHalfW * 0.45, p.y - Math.sin(nAng) * tailR + Math.sin(perp) * tailHalfW * 0.45);
    ctx.closePath();
    ctx.fill();
    // Fine center specular spine along needle
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = Math.max(0.6, r * 0.018);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(nAng) * (tipR * 0.88), p.y + Math.sin(nAng) * (tipR * 0.88));
    ctx.stroke();

    // Multi-ring machined brass center pivot cap
    const capR = Math.max(3.6, r * 0.125);
    ctx.fillStyle = this.isDark ? '#1e293b' : '#334155';
    ctx.beginPath();
    ctx.arc(p.x, p.y, capR + 1.1, 0, Math.PI * 2);
    ctx.fill();
    const capGrad = ctx.createRadialGradient(p.x - capR * 0.3, p.y - capR * 0.3, 0.2, p.x, p.y, capR);
    capGrad.addColorStop(0, '#fef08a');
    capGrad.addColorStop(0.55, '#d97706');
    capGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, capR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.0;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.70)';
    ctx.beginPath();
    ctx.arc(p.x - capR * 0.32, p.y - capR * 0.32, Math.max(0.9, capR * 0.28), 0, Math.PI * 2);
    ctx.fill();

    // Restrained upper curved watch-glass specular reflection
    if (r >= 20) {
      const glassG = ctx.createLinearGradient(p.x, p.y - r, p.x, p.y - r * 0.08);
      glassG.addColorStop(0, this.isDark ? 'rgba(255, 255, 255, 0.13)' : 'rgba(255, 255, 255, 0.42)');
      glassG.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glassG;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - r * 0.46, r * 0.66, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp JetBrains Mono numeric readout & Outfit gauge title in lower dial
    ctx.fillStyle = this.isDark ? '#f8fafc' : '#0f172a';
    const numVal = Number(value) || 0;
    const dec = Math.abs(numVal) < 1 ? 2 : 1;
    const signStr = bipolar && numVal > 0.005 ? '+' : '';
    const valStr = `${signStr}${numVal.toFixed(dec).replace('.', ',')}${unit ? ` ${unit}` : ''}`;
    const maxValW = Math.max(24, r * 1.72);
    let valueSize = clamp(r * 0.30, 8.2, 11.5);
    ctx.font = `700 ${valueSize}px "JetBrains Mono", monospace`;
    const rawValW = measureRichText(ctx, valStr, valueSize, '700', '"JetBrains Mono", monospace').width;
    if (rawValW > maxValW) {
      valueSize = clamp(valueSize * (maxValW / Math.max(1, rawValW)), 7.2, valueSize);
      ctx.font = `700 ${valueSize}px "JetBrains Mono", monospace`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxTitleW = Math.max(20, r * 1.65);
    let titleSize = clamp(r * 0.28, 9.8, 11.0);
    let titleWidth = measureRichText(ctx, label, titleSize, '600').width;
    if (titleWidth > maxTitleW) {
      titleSize = clamp(titleSize * (maxTitleW / Math.max(1, titleWidth)), 7.2, titleSize);
      titleWidth = measureRichText(ctx, label, titleSize, '600').width;
    }
    const minGaugeGap = (valueSize + titleSize) * 0.58;
    const valOff = r * 0.24 < minGaugeGap
      ? Math.max(capR + valueSize * 0.52, r * 0.52 - minGaugeGap * 0.5)
      : r * 0.42;
    const titleOff = r * 0.24 < minGaugeGap ? valOff + minGaugeGap : r * 0.68;
    // Subtle recessed instrument readout window hairline around numeric value
    if (r >= 28) {
      const winW = Math.min(maxValW + 6, Math.max(28, rawValW * (valueSize / clamp(r * 0.30, 8.2, 11.5)) + 10));
      const winH = valueSize + 5;
      ctx.fillStyle = this.isDark ? 'rgba(2, 6, 23, 0.45)' : 'rgba(15, 23, 42, 0.045)';
      ctx.strokeStyle = this.isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(100, 116, 139, 0.24)';
      ctx.lineWidth = 0.85;
      this._roundRect(ctx, p.x - winW * 0.5, p.y + valOff - winH * 0.5, winW, winH, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = this.isDark ? '#f8fafc' : '#0f172a';
    drawRichCtxText(ctx, valStr, p.x, p.y + valOff, maxValW);

    ctx.fillStyle = this.isDark ? '#cbd5e1' : '#334155';
    ctx.translate(p.x, p.y + titleOff);
    const titleScale = titleWidth > maxTitleW ? Math.min(1, maxTitleW / Math.max(1, titleWidth)) : 1;
    if (titleScale < 1) ctx.scale(titleScale, 1);
    drawRichText(ctx, label, 0, 0, titleSize, '600', 'center');
    ctx.restore();
  }

  /**
   * Realistic Laboratory AC Power Supply Unit with Live OLED Sine Wave Scope (Figma Design System)
   */
  drawACSource(wx, wy, wWorld, hWorld, phase, voltage, color = PALETTE.amber) {
    const p = this.toScreen(wx, wy);
    const pw = wWorld * this.scale;
    const ph = hWorld * this.scale;
    const x0 = p.x - pw / 2;
    const y0 = p.y - ph / 2;
    const ctx = this.ctx;

    ctx.save();
    // Soft elevation shadow
    ctx.fillStyle = this.isDark ? 'rgba(0,0,0,0.36)' : 'rgba(15,23,42,0.14)';
    ctx.beginPath();
    ctx.roundRect(x0 + 1.5, y0 + 3.5, pw, ph, 10);
    ctx.fill();

    // Brushed chassis
    const bodyGrad = ctx.createLinearGradient(0, y0, 0, y0 + ph);
    if (this.isDark) {
      bodyGrad.addColorStop(0, '#27272a');
      bodyGrad.addColorStop(1, '#141415');
    } else {
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(1, '#e2e8f0');
    }
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = this.isDark ? '#475569' : '#64748b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x0, y0, pw, ph, 10);
    ctx.fill();
    ctx.stroke();

    // Top instrument header band
    if (ph > 46) {
      ctx.fillStyle = this.isDark ? '#1e293b' : '#0f172a';
      ctx.beginPath();
      ctx.roundRect(x0 + 1, y0 + 1, pw - 2, ph * 0.21, [9, 9, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 9px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AC KAYNAK', p.x, y0 + ph * 0.115);
    }

    // Mini OLED oscilloscope screen with subtle graticule grid
    const pad = clamp(pw * 0.11, 3, 9);
    const sx = x0 + pad, sy = y0 + 0.25 * ph, sw = pw - 2 * pad, sh = ph * 0.43;
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Faint scope graticule crosshair
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.18)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(sx + 2, sy + sh * 0.5);
    ctx.lineTo(sx + sw - 2, sy + sh * 0.5);
    ctx.moveTo(sx + sw * 0.5, sy + 2);
    ctx.lineTo(sx + sw * 0.5, sy + sh - 2);
    ctx.stroke();

    // Dual-pass glowing animated AC sine wave
    const midY = sy + sh * 0.5;
    const amp = sh * 0.34;
    const traceSine = () => {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const vx = sx + 2 + u * (sw - 4);
        const vy = midY - Math.sin(u * Math.PI * 4 - phase) * amp;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
    };
    ctx.strokeStyle = this._withAlpha(color, 0.32);
    ctx.lineWidth = 4.5;
    traceSine();
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    traceSine();
    ctx.stroke();

    // Crisp digital JetBrains Mono voltage readout
    ctx.fillStyle = this.isDark ? '#f8fafc' : '#0f172a';
    ctx.font = `700 ${clamp(pw / 4.2, 8.5, 13)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Number(voltage).toFixed(0)} V~`, p.x, y0 + ph * 0.84);

    // Brass-ringed Red (+) & Slate (-) banana plug jacks on right edge
    const tY1 = p.y - ph * 0.25;
    const tY2 = p.y + ph * 0.25;
    for (const [ty, fillCol] of [[tY1, '#ef4444'], [tY2, '#1e293b']]) {
      ctx.fillStyle = fillCol;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x0 + pw, ty, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(x0 + pw, ty, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Photorealistic Laboratory Benchtop / Optical Rail Surface
   */
  drawLabBench(yWorld, xMin = -8, xMax = 8, opts = {}) {
    const pL = this.toScreen(xMin, yWorld);
    const pR = this.toScreen(xMax, yWorld);
    const steel = opts.material === 'steel';
    const thick = Math.max(steel ? 4 : 14, (opts.thickness || 0.36) * this.scale);
    const ctx = this.ctx;
    ctx.save();
    const benchW = pR.x - pL.x;
    // Dual-layer studio underside ambient shadow + tight contact shadow
    const contactSh = ctx.createLinearGradient(0, pL.y + thick, 0, pL.y + thick + 4.5);
    contactSh.addColorStop(0, this.isDark ? 'rgba(2, 6, 23, 0.54)' : 'rgba(15, 23, 42, 0.22)');
    contactSh.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = contactSh;
    ctx.fillRect(pL.x + 1, pL.y + thick, Math.max(0, benchW - 2), 4.5);
    const shGrad = ctx.createLinearGradient(0, pL.y + thick, 0, pL.y + thick + 14);
    shGrad.addColorStop(0, this.isDark ? 'rgba(2, 6, 23, 0.34)' : 'rgba(15, 23, 42, 0.12)');
    shGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = shGrad;
    ctx.fillRect(pL.x + 3, pL.y + thick, Math.max(0, benchW - 6), 14);

    if (steel) {
      // Thorlabs / Newport-grade brushed aluminum & dark dovetail optical rail
      const finish = ctx.createLinearGradient(0, pL.y, 0, pL.y + thick);
      finish.addColorStop(0, '#dbe6ec');
      finish.addColorStop(0.18, '#97afb9');
      finish.addColorStop(0.45, '#597482');
      finish.addColorStop(0.76, '#395260');
      finish.addColorStop(1, '#1e303a');
      ctx.fillStyle = finish;
      ctx.fillRect(pL.x, pL.y, pR.x - pL.x, thick);
      if (thick >= 6) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(pL.x, pL.y + thick * 0.18, pR.x - pL.x, 1.2);
        // Dark machined dovetail channel groove
        ctx.fillStyle = 'rgba(9, 17, 26, 0.42)';
        ctx.fillRect(pL.x + 2, pL.y + thick * 0.56, Math.max(0, benchW - 4), Math.max(1.5, thick * 0.18));
        ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
        ctx.fillRect(pL.x + 2, pL.y + thick * 0.56 + Math.max(1.5, thick * 0.18), Math.max(0, benchW - 4), 1);
      }
    } else if (this._oakPat) {
      ctx.save();
      ctx.translate(pL.x, pL.y);
      ctx.fillStyle = this._oakPat;
      ctx.fillRect(0, 0, pR.x - pL.x, thick);
      // Natural satin varnish warm tonal wash smoothing texture repeat seams
      const warmGrad = ctx.createLinearGradient(0, 0, benchW, 0);
      warmGrad.addColorStop(0, this.isDark ? 'rgba(8, 10, 18, 0.62)' : 'rgba(130, 88, 42, 0.08)');
      warmGrad.addColorStop(0.5, this.isDark ? 'rgba(16, 18, 28, 0.50)' : 'rgba(255, 248, 232, 0.16)');
      warmGrad.addColorStop(1, this.isDark ? 'rgba(8, 10, 18, 0.62)' : 'rgba(130, 88, 42, 0.08)');
      ctx.fillStyle = warmGrad;
      ctx.fillRect(0, 0, pR.x - pL.x, thick);
      // Subtle lower bevel shading & top anodized lip highlight
      const bevGrad = ctx.createLinearGradient(0, 0, 0, thick);
      bevGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
      bevGrad.addColorStop(0.18, 'rgba(255, 255, 255, 0.06)');
      bevGrad.addColorStop(0.58, 'rgba(255, 255, 255, 0)');
      bevGrad.addColorStop(0.70, 'rgba(15, 23, 42, 0)');
      bevGrad.addColorStop(1, 'rgba(15, 23, 42, 0.34)');
      ctx.fillStyle = bevGrad;
      ctx.fillRect(0, 0, pR.x - pL.x, thick);
      ctx.restore();
    } else {
      const grad = ctx.createLinearGradient(0, pL.y, 0, pL.y + thick);
      if (this.isDark) {
        grad.addColorStop(0, '#3f3f46');
        grad.addColorStop(0.25, '#27272a');
        grad.addColorStop(1, '#18181b');
      } else {
        grad.addColorStop(0, '#e3cba8');
        grad.addColorStop(0.5, '#d5b58a');
        grad.addColorStop(1, '#b89262');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(pL.x, pL.y, pR.x - pL.x, thick);
    }

    // Crisp top specular highlight bevel
    ctx.strokeStyle = this.isDark ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.82)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pL.x, pL.y + 0.75);
    ctx.lineTo(pR.x, pL.y + 0.75);
    ctx.stroke();

    // Recessed front T-slot groove & brushed-brass trim filament matching 3D studio bench
    if (thick >= 10 && benchW >= 48) {
      ctx.fillStyle = this.isDark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.12)';
      ctx.fillRect(pL.x + 4, pL.y + thick * 0.54, benchW - 8, 1.5);
      const brassTrim = ctx.createLinearGradient(pL.x, 0, pR.x, 0);
      brassTrim.addColorStop(0, steel ? 'rgba(148, 163, 184, 0.18)' : 'rgba(217, 169, 68, 0.18)');
      brassTrim.addColorStop(0.5, steel
        ? (this.isDark ? 'rgba(203, 213, 225, 0.42)' : 'rgba(71, 85, 105, 0.34)')
        : (this.isDark ? 'rgba(245, 198, 92, 0.46)' : 'rgba(161, 108, 22, 0.42)'));
      brassTrim.addColorStop(1, steel ? 'rgba(148, 163, 184, 0.18)' : 'rgba(217, 169, 68, 0.18)');
      ctx.fillStyle = brassTrim;
      ctx.fillRect(pL.x + 4, pL.y + thick * 0.54 + 1.5, benchW - 8, 1.6);

      // Anodized end-cap bezels & recessed corner brass hex pins
      if (benchW >= 110) {
        const capW = Math.min(8, benchW * 0.025);
        ctx.fillStyle = this.isDark ? 'rgba(15, 23, 42, 0.46)' : 'rgba(30, 41, 59, 0.18)';
        ctx.fillRect(pL.x, pL.y, capW, thick);
        ctx.fillRect(pR.x - capW, pL.y, capW, thick);
        for (const bx of [pL.x + capW + 8, pR.x - capW - 8]) {
          ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(15, 23, 42, 0.24)';
          ctx.beginPath();
          ctx.arc(bx, pL.y + thick * 0.58 + 0.5, 2.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = steel ? '#cbd5e1' : '#d6a346';
          ctx.beginPath();
          ctx.arc(bx - 0.25, pL.y + thick * 0.58, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Crisp underside bezel outline
      ctx.strokeStyle = this.isDark ? 'rgba(2, 6, 23, 0.62)' : 'rgba(71, 52, 28, 0.34)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(pL.x + 0.5, pL.y + 0.5, Math.max(0, benchW - 1), Math.max(0, thick - 1));
    }

    if (this.exhibitStyle && !this.exhibitHighContrast && benchW > 70 && thick >= 7) {
      const tone = this.isDark ? this.exhibitStyle.lightMetal : this.exhibitStyle.darkMetal;
      const inset = Math.min(10, benchW * 0.05);
      ctx.fillStyle = this._withAlpha(tone, this.isDark ? 0.62 : 0.57);
      ctx.fillRect(pL.x + inset, pL.y + thick - 2, benchW - 2 * inset, 1);
    }

    // Precision graduated vernier ticks on optical rails, or subtle index markers on workbenches
    if (opts.ticks) {
      const majorCol = this.isDark ? 'rgba(226, 232, 240, 0.38)' : 'rgba(15, 23, 42, 0.38)';
      const minorCol = this.isDark ? 'rgba(226, 232, 240, 0.18)' : 'rgba(15, 23, 42, 0.19)';
      ctx.lineWidth = 1;
      const span = Math.floor(xMax) - Math.ceil(xMin);
      const stepU = span > 26 ? 2 : 0.5;
      for (let x = Math.ceil(xMin); x <= xMax; x += stepU) {
        const pt = this.toScreen(x, yWorld);
        if (pt.x < pL.x + 4 || pt.x > pR.x - 4) continue;
        const isMajor = Math.abs(x - Math.round(x)) < 1e-4;
        const isFive = isMajor && Math.abs(Math.round(x) % 5) === 0;
        const tH = Math.min(thick - 3, isFive ? 9.5 : isMajor ? 7 : 4);
        ctx.strokeStyle = isMajor ? majorCol : minorCol;
        ctx.beginPath();
        ctx.moveTo(Math.round(pt.x) + 0.5, pL.y + 1.8);
        ctx.lineTo(Math.round(pt.x) + 0.5, pL.y + 1.8 + tH);
        ctx.stroke();
      }
    } else if (thick >= 10 && benchW >= 140) {
      const mStep = Math.max(44, Math.min(92, benchW / Math.max(4, Math.floor(benchW / 68))));
      ctx.strokeStyle = this.isDark ? 'rgba(226, 232, 240, 0.18)' : 'rgba(15, 23, 42, 0.18)';
      ctx.lineWidth = 1;
      for (let mx = pL.x + 28; mx <= pR.x - 28; mx += mStep) {
        ctx.beginPath();
        ctx.moveTo(Math.round(mx) + 0.5, pL.y + 2);
        ctx.lineTo(Math.round(mx) + 0.5, pL.y + Math.min(6.5, thick * 0.42));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /**
   * Photorealistic Borosilicate Graduated Glass Beaker with Volumetric Fluid & Meniscus
   */
  drawGlassBeaker(cx, yBot, wWorld, hWorld, fillFrac = 0.65, fluidColor = '#0ea5e9', opts = {}) {
    const pLT = this.toScreen(cx - wWorld / 2, yBot + hWorld);
    const pRB = this.toScreen(cx + wWorld / 2, yBot);
    const pw = pRB.x - pLT.x;
    const ph = pRB.y - pLT.y;
    if (pw <= 8 || ph <= 8 || !this.ctx) return;
    const f = Math.max(0, Math.min(0.96, fillFrac));
    const ctx = this.ctx;

    ctx.save();
    // Subtle bench contact shadow & faint optical glass tint (#E0F2FE) so beaker silhouette pops on light canvas
    ctx.fillStyle = this.isDark ? 'rgba(0,0,0,0.32)' : 'rgba(15,23,42,0.12)';
    ctx.beginPath();
    ctx.ellipse(pLT.x + pw * 0.5, pRB.y + 2, pw * 0.48, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = this.isDark ? 'rgba(224,242,254,0.07)' : 'rgba(224,242,254,0.26)';
    ctx.beginPath();
    ctx.roundRect(pLT.x + 1, pLT.y + 3, pw - 2, ph - 3, [0, 0, 10, 10]);
    ctx.fill();

    // Fluid volume
    if (f > 0.01) {
      const fh = Math.max(3, ph * f);
      const fy = pRB.y - fh;
      const innerW = Math.max(2, pw - 6);
      const fGrad = ctx.createLinearGradient(pLT.x, fy, pRB.x, pRB.y);
      fGrad.addColorStop(0, this._withAlpha(fluidColor, 0.76));
      fGrad.addColorStop(0.45, this._withAlpha(fluidColor, 0.52));
      fGrad.addColorStop(1, this._withAlpha(this._shadeColor(fluidColor, -24), 0.84));
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.roundRect(pLT.x + 3, fy, innerW, Math.max(1, fh - 2), [0, 0, Math.min(8, innerW * 0.45), Math.min(8, innerW * 0.45)]);
      ctx.fill();

      // Subtle internal refractive caustic ribbon near lower fluid chamber
      if (fh > 18 && innerW > 20) {
        const cGrad = ctx.createRadialGradient(pLT.x + pw * 0.56, pRB.y - 6, 1, pLT.x + pw * 0.56, pRB.y - 6, innerW * 0.46);
        cGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
        cGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.ellipse(pLT.x + pw * 0.56, pRB.y - 6, innerW * 0.42, Math.min(9, fh * 0.24), 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bright liquid surface meniscus ellipse & bright front rim crescent
      ctx.fillStyle = this._withAlpha(this._shadeColor(fluidColor, 18), 0.86);
      ctx.beginPath();
      ctx.ellipse(pLT.x + pw * 0.5, fy, Math.max(1, innerW * 0.5), 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.68)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(pLT.x + pw * 0.5, fy + 1.8, Math.max(1, innerW * 0.44), 2.6, 0, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
    }

    // Borosilicate glass walls (U-shaped with flared top lip)
    ctx.strokeStyle = this.isDark ? 'rgba(226,232,240,0.78)' : 'rgba(51,65,85,0.76)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pLT.x - 4, pLT.y);
    ctx.lineTo(pLT.x, pLT.y + 4);
    ctx.lineTo(pLT.x, pRB.y - 10);
    ctx.quadraticCurveTo(pLT.x, pRB.y, pLT.x + 10, pRB.y);
    ctx.lineTo(pRB.x - 10, pRB.y);
    ctx.quadraticCurveTo(pRB.x, pRB.y, pRB.x, pRB.y - 10);
    ctx.lineTo(pRB.x, pLT.y + 4);
    ctx.lineTo(pRB.x + 4, pLT.y);
    ctx.stroke();

    // Dual-stripe vertical glass specular highlight bar
    const glare = ctx.createLinearGradient(pLT.x + 6, 0, pLT.x + 17, 0);
    glare.addColorStop(0, 'rgba(255,255,255,0.44)');
    glare.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glare;
    ctx.fillRect(pLT.x + 6, pLT.y + 8, 10, ph - 18);
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillRect(pLT.x + 19, pLT.y + 12, 2.2, ph - 26);

    // Thick borosilicate base glass crescent reflection
    ctx.strokeStyle = this.isDark ? 'rgba(224,242,254,0.34)' : 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(pLT.x + 11, pRB.y - 2.6);
    ctx.lineTo(pRB.x - 11, pRB.y - 2.6);
    ctx.stroke();

    // Volumetric mL major & minor graduation marks on right wall
    const nTicks = ph >= 64 ? 11 : 5;
    for (let k = 1; k <= nTicks; k++) {
      const gy = pRB.y - (ph * k) / (nTicks + 1);
      const isMajor = ph >= 64 ? k % 2 === 0 : k % 2 === 0;
      const isMid = ph >= 64 && k % 4 === 0;
      ctx.strokeStyle = this.isDark
        ? (isMajor ? 'rgba(226,232,240,0.62)' : 'rgba(226,232,240,0.30)')
        : (isMajor ? 'rgba(30,41,59,0.58)' : 'rgba(30,41,59,0.28)');
      ctx.lineWidth = isMid ? 1.4 : isMajor ? 1.15 : 0.85;
      const len = isMid ? 14 : isMajor ? 10 : 5.5;
      ctx.beginPath();
      ctx.moveTo(pRB.x - 3.5, gy);
      ctx.lineTo(pRB.x - 3.5 - len, gy);
      ctx.stroke();
    }

    if (opts.label) {
      this.queueLabel(opts.label, cx, yBot - 0.34, { color: this.colors.textMuted });
    }
    ctx.restore();
  }

  /** Unified Studio Digital Bench Scale (screen-space pan & LCD readout) */
  drawDigitalScale(cx, topY, widthPx, heightPx, readingText, opts = {}) {
    const ctx = this.ctx;
    const isDark = this.isDark;
    const deltaText = opts.deltaText || '';
    const deltaColor = opts.deltaColor || (isDark ? PALETTE.cyan : '#0e7490');
    const title = opts.title || '';

    ctx.save();
    // Top stainless weighing pan
    const panW = widthPx * 0.9;
    const panH = 8;
    const panGrad = ctx.createLinearGradient(cx - panW / 2, topY - panH, cx + panW / 2, topY);
    panGrad.addColorStop(0, isDark ? '#94a3b8' : '#cbd5e1');
    panGrad.addColorStop(0.5, isDark ? '#e2e8f0' : '#f8fafc');
    panGrad.addColorStop(1, isDark ? '#64748b' : '#94a3b8');
    ctx.beginPath();
    ctx.roundRect(cx - panW / 2, topY - panH, panW, panH, 3);
    ctx.fillStyle = panGrad;
    ctx.fill();
    ctx.strokeStyle = isDark ? '#475569' : '#64748b';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Stem under pan
    ctx.fillStyle = isDark ? '#475569' : '#94a3b8';
    ctx.fillRect(cx - widthPx * 0.14, topY, widthPx * 0.28, 5);

    // Scale chassis body
    const bodyY = topY + 5;
    const bodyGrad = ctx.createLinearGradient(cx, bodyY, cx, bodyY + heightPx);
    bodyGrad.addColorStop(0, isDark ? '#1e293b' : '#f1f5f9');
    bodyGrad.addColorStop(1, isDark ? '#0f172a' : '#dbe2ea');
    ctx.beginPath();
    ctx.roundRect(cx - widthPx / 2, bodyY, widthPx, heightPx, 9);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.strokeStyle = isDark ? '#334155' : '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Backlit emerald LCD screen
    const lcdW = widthPx * 0.82;
    const lcdH = heightPx * 0.52;
    const lcdX = cx - lcdW / 2;
    const lcdY = bodyY + heightPx * 0.14;
    ctx.beginPath();
    ctx.roundRect(lcdX, lcdY, lcdW, lcdH, 4);
    ctx.fillStyle = isDark ? '#062019' : '#d1fae5';
    ctx.fill();
    ctx.strokeStyle = isDark ? '#0d9488' : '#059669';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.fillStyle = isDark ? '#34d399' : '#065f46';
    ctx.font = `700 ${clamp(Math.round(heightPx * 0.26), 11, 15)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(readingText, cx, lcdY + lcdH * 0.52);

    if (deltaText) {
      ctx.fillStyle = deltaColor;
      ctx.font = `700 ${clamp(Math.round(heightPx * 0.2), 10, 12)}px "Outfit", system-ui, sans-serif`;
      ctx.fillText(deltaText, cx, bodyY + heightPx * 0.82);
    }

    if (title) {
      ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
      ctx.font = '600 11px "Outfit", system-ui, sans-serif';
      ctx.fillText(title, cx, bodyY + heightPx + 14);
    }
    ctx.restore();
  }

  /** Unified Graduated Glass Piezometer / Manometer Column */
  drawManometer(mx, wallY, topY, freeSurfY, opts = {}) {
    const ctx = this.ctx;
    const wTube = opts.wTube || 0.44;
    const isSubAtm = Boolean(opts.isSubAtm);
    const tl = this.toScreen(mx - wTube / 2, topY);
    const br = this.toScreen(mx + wTube / 2, wallY);
    const fTop = this.toScreen(mx - wTube / 2 + 0.03, freeSurfY);
    const fBot = this.toScreen(mx + wTube / 2 - 0.03, wallY);

    ctx.save();
    ctx.fillStyle = this.isDark ? 'rgba(15, 23, 42, 0.58)' : 'rgba(255, 255, 255, 0.76)';
    ctx.fillRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);

    // Volumetric liquid column with meniscus
    const colGrad = ctx.createLinearGradient(fTop.x, 0, fBot.x, 0);
    if (isSubAtm) {
      colGrad.addColorStop(0, 'rgba(217, 119, 6, 0.82)');
      colGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.72)');
      colGrad.addColorStop(1, 'rgba(217, 119, 6, 0.86)');
    } else {
      colGrad.addColorStop(0, 'rgba(2, 132, 199, 0.84)');
      colGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.76)');
      colGrad.addColorStop(1, 'rgba(2, 132, 199, 0.88)');
    }
    ctx.fillStyle = colGrad;
    ctx.fillRect(fTop.x, fTop.y, fBot.x - fTop.x, fBot.y - fTop.y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fTop.x, fTop.y + 1);
    ctx.lineTo(fBot.x, fTop.y + 1);
    ctx.stroke();

    // Graduated scale ticks
    ctx.strokeStyle = this.isDark ? 'rgba(226, 232, 240, 0.45)' : 'rgba(15, 23, 42, 0.40)';
    ctx.lineWidth = 1;
    for (let k = 1; k <= 7; k++) {
      const ty = br.y + (tl.y - br.y) * (k / 8);
      ctx.beginPath();
      ctx.moveTo(br.x - 1, ty);
      ctx.lineTo(br.x - (k % 2 === 0 ? 8 : 5), ty);
      ctx.stroke();
    }

    // Brass compression fitting collar at pipe junction
    ctx.fillStyle = '#d97706';
    ctx.fillRect(tl.x - 2, br.y - 4, (br.x - tl.x) + 4, 6);

    ctx.strokeStyle = this.colors.glassStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tl.x, br.y);
    ctx.moveTo(br.x, br.y);
    ctx.lineTo(br.x, tl.y);
    ctx.lineTo(tl.x, tl.y);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Photorealistic Alnico N/S Bar Magnet with 3D Brushed Enamel Shading
   */
  drawBarMagnet(cx, cy, wWorld, hWorld, angleRad = 0) {
    const p = this.toScreen(cx, cy);
    const pw = wWorld * this.scale;
    const ph = hWorld * this.scale;
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-angleRad);

    const magDrawn = drawSimSprite(ctx, 'bar_magnet', 0, 0, pw, {
      maxH: ph * 1.18,
      shadow: true,
      shadowBlur: 8,
      shadowOffsetY: 3
    });
    if (!magDrawn) {
      ctx.fillStyle = this.isDark ? 'rgba(0,0,0,0.40)' : 'rgba(15,23,42,0.18)';
      ctx.beginPath();
      ctx.roundRect(-pw / 2 + 2, -ph / 2 + 3.5, pw, ph, 6);
      ctx.fill();

      const sGrad = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
      sGrad.addColorStop(0, '#60a5fa');
      sGrad.addColorStop(0.45, '#2563eb');
      sGrad.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.roundRect(-pw / 2, -ph / 2, pw / 2, ph, [6, 0, 0, 6]);
      ctx.fill();

      const nGrad = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
      nGrad.addColorStop(0, '#f87171');
      nGrad.addColorStop(0.45, '#ef4444');
      nGrad.addColorStop(1, '#991b1b');
      ctx.fillStyle = nGrad;
      ctx.beginPath();
      ctx.roundRect(0, -ph / 2, pw / 2, ph, [0, 6, 6, 0]);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.roundRect(-pw / 2 + 3, -ph / 2 + 2.5, Math.max(4, pw - 6), Math.max(3, ph * 0.22), 3);
      ctx.fill();

      ctx.fillStyle = 'rgba(226,232,240,0.85)';
      ctx.fillRect(-1.5, -ph / 2 + 1, 3, ph - 2);

      ctx.strokeStyle = this.isDark ? 'rgba(255,255,255,0.38)' : '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 6);
      ctx.stroke();
    }

    ctx.font = `700 ${Math.max(11, Math.min(16, ph * 0.52))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(15,23,42,0.42)';
    ctx.fillText('S', -pw * 0.25, 2.1);
    ctx.fillText('N', pw * 0.25, 2.1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('S', -pw * 0.25, 1);
    ctx.fillText('N', pw * 0.25, 1);
    ctx.restore();
  }

  /**
   * Realistic Anodized Laboratory Laser Diode Emitter Housing (Figma Design System)
   */
  drawLaserHousing(wx, wy, angleRad = 0, beamColor = '#ef4444', size = 1) {
    const p = this.toScreen(wx, wy);
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-angleRad);
    ctx.scale(size, size);

    const laserDrawn = drawSimSprite(ctx, 'laser_emitter', -13, 0, 44, {
      maxH: 22,
      shadow: true,
      shadowBlur: 6,
      shadowOffsetY: 2
    });
    if (!laserDrawn) {
      ctx.fillStyle = 'rgba(15,23,42,0.24)';
      ctx.beginPath();
      ctx.roundRect(-34, -8, 38, 20, 5);
      ctx.fill();

      const bodyGrad = ctx.createLinearGradient(0, -11, 0, 11);
      bodyGrad.addColorStop(0, '#475569');
      bodyGrad.addColorStop(0.45, '#1e293b');
      bodyGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(-34, -10.5, 36, 21, 5);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      ctx.fillRect(-31, -8.5, 30, 3);

      const nozGrad = ctx.createLinearGradient(0, -6, 0, 6);
      nozGrad.addColorStop(0, '#fef08a');
      nozGrad.addColorStop(0.35, '#f59e0b');
      nozGrad.addColorStop(0.75, '#b45309');
      nozGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = nozGrad;
      ctx.beginPath();
      ctx.roundRect(2, -6, 6.8, 12, [0, 2.5, 2.5, 0]);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(69, 26, 3, 0.42)';
      ctx.lineWidth = 0.8;
      for (let ny = -4.2; ny <= 4.2; ny += 2.1) {
        ctx.beginPath();
        ctx.moveTo(3.2, ny);
        ctx.lineTo(7.4, ny);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(226,232,240,0.28)';
      ctx.lineWidth = 1.3;
      for (let x = -27; x <= -13; x += 4.5) {
        ctx.beginPath();
        ctx.moveTo(x, -9.5);
        ctx.lineTo(x, 9.5);
        ctx.stroke();
      }
    }

    // Glowing anti-reflection coated aperture lens tip with bloom
    ctx.fillStyle = this._withAlpha(beamColor, 0.45);
    ctx.beginPath();
    ctx.arc(9.5, 0, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = beamColor;
    ctx.fillRect(8.2, -2.6, 2.2, 5.2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(8.8, -1.2, 1.1, 2.4);

    // Glowing active laser LED with halo
    ctx.fillStyle = this._withAlpha(beamColor, 0.35);
    ctx.beginPath();
    ctx.arc(-6, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = beamColor;
    ctx.beginPath();
    ctx.arc(-6, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Photorealistic Laboratory Optical Mirror (Concave, Convex, Plane)
   * With heavy stainless steel optical post, knurled brass locking thumbscrew,
   * slider carrier rider on bench, volumetric crown glass substrate, high-specular
   * silver reflective coating, protective dark enamel backing and authentic physical hatching.
   */
  drawPhotorealisticMirror(wx, wy, hWorld, type = 'concave', opts = {}) {
    const p = this.toScreen(wx, wy);
    const halfH = (hWorld * 0.5) * this.scale;
    const ctx = this.ctx;
    const isConcave = type === 'concave' || type === 'mirror-concave';
    const isPlane = type === 'plane' || type === 'mirror-plane';
    const benchY = opts.benchY !== undefined ? opts.benchY : -2.6;

    ctx.save();

    // 1. Heavy Stainless Steel Optical Bench Post & Carrier Rider
    if (opts.showMount !== false) {
      const pBench = this.toScreen(wx, benchY);
      const postW = 8;
      const postX = p.x - postW * 0.5;
      const postTop = p.y + halfH + 4;
      const postH = Math.max(8, pBench.y - postTop);

      // Stainless steel support stem with metallic cylinder gradient
      const postGrad = ctx.createLinearGradient(postX, 0, postX + postW, 0);
      postGrad.addColorStop(0, '#475569');
      postGrad.addColorStop(0.32, '#cbd5e1');
      postGrad.addColorStop(0.65, '#ffffff');
      postGrad.addColorStop(1, '#334155');
      ctx.fillStyle = postGrad;
      ctx.fillRect(postX, postTop, postW, postH);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(postX, postTop, postW, postH);

      // Knurled thumbscrew collar (locking thumbscrew on optical rider)
      const knobY = postTop + postH * 0.42;
      const knobW = 18;
      const knobH = 10;
      const knobGrad = ctx.createLinearGradient(p.x - knobW * 0.5, 0, p.x + knobW * 0.5, 0);
      knobGrad.addColorStop(0, '#78350f');
      knobGrad.addColorStop(0.38, '#f59e0b');
      knobGrad.addColorStop(0.7, '#fef08a');
      knobGrad.addColorStop(1, '#92400e');
      ctx.fillStyle = knobGrad;
      ctx.beginPath();
      ctx.roundRect(p.x - knobW * 0.5, knobY, knobW, knobH, 2);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Knurl grip ridges on thumbscrew
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.lineWidth = 1;
      for (let kx = -knobW * 0.35; kx <= knobW * 0.35; kx += 3.5) {
        ctx.beginPath();
        ctx.moveTo(p.x + kx, knobY + 1.5);
        ctx.lineTo(p.x + kx, knobY + knobH - 1.5);
        ctx.stroke();
      }

      // Optical bench carrier rider base seated on rail
      const riderW = 34;
      const riderH = 14;
      const rGrad = ctx.createLinearGradient(0, pBench.y - riderH, 0, pBench.y);
      rGrad.addColorStop(0, '#334155');
      rGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = rGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(p.x - riderW * 0.5, pBench.y - riderH, riderW, riderH, [3, 3, 0, 0]);
      ctx.fill();
      ctx.stroke();

      // Vernier index marker
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(p.x, pBench.y - riderH + 1);
      ctx.lineTo(p.x - 3.5, pBench.y - riderH + 6.5);
      ctx.lineTo(p.x + 3.5, pBench.y - riderH + 6.5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.translate(p.x, p.y);

    if (isPlane) {
      // ==========================================
      // PLANE MIRROR (Düzlem Ayna)
      // ==========================================
      const glassThick = 12; // px
      const backX = glassThick;

      // Dark protective lacquer backing (Arka Sır Koruması)
      const backGrad = ctx.createLinearGradient(backX, -halfH, backX + 8, halfH);
      backGrad.addColorStop(0, '#1e293b');
      backGrad.addColorStop(0.5, '#334155');
      backGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = backGrad;
      ctx.fillRect(backX, -halfH, 8, halfH * 2);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.strokeRect(backX, -halfH, 8, halfH * 2);

      // 45° Physical hatch tick marks on non-reflective rear (+x side)
      ctx.strokeStyle = this.isDark ? '#94a3b8' : '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let y = -halfH + 6; y <= halfH - 6; y += 11) {
        ctx.moveTo(backX + 8, y);
        ctx.lineTo(backX + 18, y - 9);
      }
      ctx.stroke();

      // Pure Silver Reflective Surface (Sır Aynalama Çizgisi)
      const silvGrad = ctx.createLinearGradient(0, -halfH, 0, halfH);
      silvGrad.addColorStop(0, '#94a3b8');
      silvGrad.addColorStop(0.2, '#e2e8f0');
      silvGrad.addColorStop(0.4, '#ffffff');
      silvGrad.addColorStop(0.65, '#cbd5e1');
      silvGrad.addColorStop(0.85, '#f8fafc');
      silvGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = silvGrad;
      ctx.fillRect(backX - 3, -halfH, 3, halfH * 2);

      // Crown Optical Glass Substrate (Cam Gövde)
      const glassGrad = ctx.createLinearGradient(0, -halfH, backX, halfH);
      glassGrad.addColorStop(0, 'rgba(224, 242, 254, 0.45)');
      glassGrad.addColorStop(0.3, 'rgba(186, 230, 253, 0.22)');
      glassGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.16)');
      glassGrad.addColorStop(1, 'rgba(224, 242, 254, 0.42)');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(0, -halfH, backX - 3, halfH * 2);

      // Glass front reflective face (x = 0) with crisp beveled edge
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -halfH);
      ctx.lineTo(0, halfH);
      ctx.stroke();

      // Diagonal specular reflection glare strips across glass
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, -halfH, backX, halfH * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, -halfH * 0.65);
      ctx.lineTo(25, -halfH * 0.35);
      ctx.moveTo(-10, halfH * 0.18);
      ctx.lineTo(25, halfH * 0.48);
      ctx.stroke();
      ctx.restore();

      // Precision Machined Retaining Clamps at top & bottom
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-4, -halfH - 6, backX + 16, 7, 2);
      ctx.roundRect(-4, halfH - 1, backX + 16, 7, 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // ==========================================
      // SPHERICAL MIRROR (Çukur / Tümsek Ayna)
      // ==========================================
      const bend = isConcave ? -22 : 22;
      const glassT = 11;
      const backOff = 8;

      // Dark protective enamel backing shell
      ctx.save();
      ctx.strokeStyle = this.isDark ? '#334155' : '#475569';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bend + backOff, -halfH);
      ctx.quadraticCurveTo(backOff, 0, bend + backOff, halfH);
      ctx.stroke();

      // Authentic diagonal hatch marks (/ / / /) along the unreflective rear side (+x)
      ctx.strokeStyle = this.isDark ? '#94a3b8' : '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let t = -0.88; t <= 0.88; t += 0.16) {
        const y = t * halfH;
        const s = (t + 1) * 0.5;
        const curveX = (1 - s) * (1 - s) * bend + s * s * bend;
        const startX = curveX + backOff + 3;
        ctx.moveTo(startX, y);
        ctx.lineTo(startX + 10, y - 8);
      }
      ctx.stroke();
      ctx.restore();

      // Glass substrate body (volumetric curved glass)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bend, -halfH);
      ctx.quadraticCurveTo(0, 0, bend, halfH);
      ctx.lineTo(bend + glassT, halfH);
      ctx.quadraticCurveTo(glassT, 0, bend + glassT, -halfH);
      ctx.closePath();
      const gGrad = ctx.createLinearGradient(bend, -halfH, bend + 16, halfH);
      gGrad.addColorStop(0, 'rgba(224, 242, 254, 0.48)');
      gGrad.addColorStop(0.3, 'rgba(56, 189, 248, 0.22)');
      gGrad.addColorStop(0.7, 'rgba(14, 165, 233, 0.16)');
      gGrad.addColorStop(1, 'rgba(224, 242, 254, 0.45)');
      ctx.fillStyle = gGrad;
      ctx.fill();

      // Silver reflective coating along the functional curved face
      const silvGrad = ctx.createLinearGradient(0, -halfH, 0, halfH);
      silvGrad.addColorStop(0, '#94a3b8');
      silvGrad.addColorStop(0.2, '#e2e8f0');
      silvGrad.addColorStop(0.4, '#ffffff');
      silvGrad.addColorStop(0.65, '#cbd5e1');
      silvGrad.addColorStop(0.85, '#f8fafc');
      silvGrad.addColorStop(1, '#64748b');
      ctx.strokeStyle = silvGrad;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bend, -halfH);
      ctx.quadraticCurveTo(0, 0, bend, halfH);
      ctx.stroke();

      // Crisp specular glare arc along the reflective curved face
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bend * 0.72, -halfH * 0.65);
      ctx.quadraticCurveTo(0, -halfH * 0.22, bend * 0.28, -halfH * 0.05);
      ctx.stroke();
      ctx.restore();

      // Heavy machined retaining clips at top & bottom
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.3;
      const clipW = 24;
      const clipX = isConcave ? bend - 4 : -4;
      ctx.beginPath();
      ctx.roundRect(clipX, -halfH - 5, clipW, 7, 2);
      ctx.roundRect(clipX, halfH - 2, clipW, 7, 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Photorealistic Glass Optical Lens or Silvered Mirror
   * type: 'convex' | 'concave' | 'mirror-concave' | 'mirror-convex' | 'plane'
   */
  drawGlassOptic(wx, wy, hWorld, type = 'convex', opts = {}) {
    if (type.startsWith('mirror') || type === 'plane') {
      this.drawPhotorealisticMirror(wx, wy, hWorld, type, opts);
      return;
    }

    const p = this.toScreen(wx, wy);
    const halfH = (hWorld * 0.5) * this.scale;
    const ctx = this.ctx;
    const isConvex = type === 'convex';
    const benchY = opts.benchY !== undefined ? opts.benchY : -2.6;

    ctx.save();

    // 1. Heavy Stainless Steel Optical Bench Post & Carrier Rider
    if (opts.showMount !== false) {
      const pBench = this.toScreen(wx, benchY);
      const postW = 8;
      const postX = p.x - postW * 0.5;
      const postTop = p.y + halfH + 4;
      const postH = Math.max(8, pBench.y - postTop);

      const postGrad = ctx.createLinearGradient(postX, 0, postX + postW, 0);
      postGrad.addColorStop(0, '#475569');
      postGrad.addColorStop(0.32, '#cbd5e1');
      postGrad.addColorStop(0.65, '#ffffff');
      postGrad.addColorStop(1, '#334155');
      ctx.fillStyle = postGrad;
      ctx.fillRect(postX, postTop, postW, postH);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(postX, postTop, postW, postH);

      const knobY = postTop + postH * 0.42;
      const knobW = 18;
      const knobH = 10;
      const knobGrad = ctx.createLinearGradient(p.x - knobW * 0.5, 0, p.x + knobW * 0.5, 0);
      knobGrad.addColorStop(0, '#78350f');
      knobGrad.addColorStop(0.38, '#f59e0b');
      knobGrad.addColorStop(0.7, '#fef08a');
      knobGrad.addColorStop(1, '#92400e');
      ctx.fillStyle = knobGrad;
      ctx.beginPath();
      ctx.roundRect(p.x - knobW * 0.5, knobY, knobW, knobH, 2);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1;
      ctx.stroke();

      const riderW = 34;
      const riderH = 14;
      const rGrad = ctx.createLinearGradient(0, pBench.y - riderH, 0, pBench.y);
      rGrad.addColorStop(0, '#334155');
      rGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = rGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(p.x - riderW * 0.5, pBench.y - riderH, riderW, riderH, [3, 3, 0, 0]);
      ctx.fill();
      ctx.stroke();
    }

    ctx.translate(p.x, p.y);

    const grad = ctx.createLinearGradient(-20, -halfH, 20, halfH);
    grad.addColorStop(0, 'rgba(224, 242, 254, 0.62)');
    grad.addColorStop(0.28, 'rgba(56, 189, 248, 0.24)');
    grad.addColorStop(0.55, 'rgba(186, 230, 253, 0.34)');
    grad.addColorStop(0.82, 'rgba(14, 165, 233, 0.26)');
    grad.addColorStop(1, 'rgba(224, 242, 254, 0.55)');
    ctx.fillStyle = grad;

    const traceLens = () => {
      ctx.beginPath();
      if (isConvex) {
        ctx.moveTo(0, -halfH);
        ctx.quadraticCurveTo(22, 0, 0, halfH);
        ctx.quadraticCurveTo(-22, 0, 0, -halfH);
      } else {
        ctx.moveTo(-14, -halfH);
        ctx.lineTo(14, -halfH);
        ctx.quadraticCurveTo(3, 0, 14, halfH);
        ctx.lineTo(-14, halfH);
        ctx.quadraticCurveTo(-3, 0, -14, -halfH);
      }
      ctx.closePath();
    };

    traceLens();
    ctx.fill();

    // Internal diagonal refractive caustic highlights
    ctx.save();
    traceLens();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, -halfH * 0.72);
    ctx.lineTo(12, -halfH * 0.44);
    ctx.moveTo(-12, halfH * 0.25);
    ctx.lineTo(12, halfH * 0.52);
    ctx.stroke();
    ctx.restore();

    // Crisp cyan border + bright Fresnel specular edge rim
    traceLens();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (isConvex) {
      ctx.moveTo(-1, -halfH + 4);
      ctx.quadraticCurveTo(-20, 0, -1, halfH - 4);
    } else {
      ctx.moveTo(-12.5, -halfH + 4);
      ctx.quadraticCurveTo(-2.5, 0, -12.5, halfH - 4);
    }
    ctx.stroke();

    // Retaining collars at top & bottom
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    const collarW = isConvex ? 16 : 34;
    ctx.beginPath();
    ctx.roundRect(-collarW * 0.5, -halfH - 5, collarW, 7, 2);
    ctx.roundRect(-collarW * 0.5, halfH - 2, collarW, 7, 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  /** Unified Optical Bench Post & Sliding Anodized Carrier Rider */
  drawOpticalBenchMount(wx, topY, benchY, opts = {}) {
    const ctx = this.ctx;
    const pTop = this.toScreen(wx, topY);
    const pBot = this.toScreen(wx, benchY);
    const stemW = opts.stemW || 6;
    const riderW = opts.riderW || 26;

    ctx.save();
    // Brushed stainless steel vertical post
    const postGrad = ctx.createLinearGradient(pTop.x - stemW * 0.5, 0, pTop.x + stemW * 0.5, 0);
    postGrad.addColorStop(0, '#334155');
    postGrad.addColorStop(0.42, '#e2e8f0');
    postGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = postGrad;
    ctx.fillRect(pTop.x - stemW * 0.5, pTop.y, stemW, Math.max(0, pBot.y - pTop.y - 6));

    // Sliding anodized optical bench carrier block
    const carGrad = ctx.createLinearGradient(0, pBot.y - 10, 0, pBot.y);
    carGrad.addColorStop(0, '#475569');
    carGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = carGrad;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(pBot.x - riderW * 0.5, pBot.y - 9, riderW, 9, [3, 3, 0, 0]);
    ctx.fill();
    ctx.stroke();

    // Machined height-adjustment collar ring with horizontal brass lock pin
    const colY = pBot.y - Math.min(18, Math.max(11, (pBot.y - pTop.y) * 0.35));
    if (pBot.y - pTop.y > 14) {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.roundRect(pTop.x - stemW * 0.92, colY - 3, stemW * 1.84, 6, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      ctx.fillRect(pTop.x + stemW * 0.9, colY - 1.5, 4.5, 3);
    }

    // Center dovetail vernier index witness triangle
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(pBot.x, pBot.y);
    ctx.lineTo(pBot.x - 2.8, pBot.y - 4);
    ctx.lineTo(pBot.x + 2.8, pBot.y - 4);
    ctx.closePath();
    ctx.fill();

    // Knurled brass thumbscrew lock knob
    const knX = pBot.x + riderW * 0.28;
    const knY = pBot.y - 4.6;
    const knG = ctx.createRadialGradient(knX - 0.8, knY - 0.8, 0.5, knX, knY, 3.3);
    knG.addColorStop(0, '#fef08a');
    knG.addColorStop(0.65, '#ca8a04');
    knG.addColorStop(1, '#713f12');
    ctx.fillStyle = knG;
    ctx.strokeStyle = '#422006';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(knX, knY, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** Unified Optical Borosilicate Glass Prism (3 world-space vertices {x, y}) */
  drawGlassPrism(pA, pB, pC, opts = {}) {
    const ctx = this.ctx;
    const sA = this.toScreen(pA.x, pA.y);
    const sB = this.toScreen(pB.x, pB.y);
    const sC = this.toScreen(pC.x, pC.y);
    const minY = Math.min(sA.y, sB.y, sC.y);
    const maxY = Math.max(sA.y, sB.y, sC.y);
    const cx = (sA.x + sB.x + sC.x) / 3;
    const tint = opts.tint || 'rgba(125, 211, 252, 0.22)';
    const edge = opts.edge || '#38bdf8';

    ctx.save();
    if (opts.shadow) {
      ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(cx, maxY + 8, Math.abs(sC.x - sB.x) * 0.44 + 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const pg = ctx.createLinearGradient(cx - 50, minY, cx + 50, maxY);
    pg.addColorStop(0, 'rgba(224, 242, 254, 0.30)');
    pg.addColorStop(0.35, tint);
    pg.addColorStop(0.75, 'rgba(56, 189, 248, 0.14)');
    pg.addColorStop(1, 'rgba(186, 230, 253, 0.32)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(sA.x, sA.y);
    ctx.lineTo(sB.x, sB.y);
    ctx.lineTo(sC.x, sC.y);
    ctx.closePath();
    ctx.fill();

    // Inner Fresnel bevel refraction rim
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Photorealistic Capillary Glass Thermometer (Figma Design System)
   */
  drawThermometer(wx, yBot, hWorld, tempC, minC = -20, maxC = 120) {
    const pBot = this.toScreen(wx, yBot);
    const pTop = this.toScreen(wx, yBot + hWorld);
    const hPx = pBot.y - pTop.y;
    const frac = Math.max(0, Math.min(1, (tempC - minC) / Math.max(1e-6, maxC - minC)));
    const ctx = this.ctx;

    ctx.save();
    // Subtle drop shadow
    ctx.fillStyle = this.isDark ? 'rgba(0,0,0,0.32)' : 'rgba(15,23,42,0.14)';
    ctx.beginPath();
    ctx.roundRect(pBot.x - 5.5, pTop.y + 2, 13, hPx - 6, 6.5);
    ctx.fill();

    // Optical glass body with porcelain backing
    ctx.fillStyle = this.isDark ? '#1e293b' : '#f8fafc';
    ctx.strokeStyle = this.isDark ? 'rgba(226,232,240,0.72)' : '#475569';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(pBot.x - 6.5, pTop.y, 13, hPx - 8, 6.5);
    ctx.fill();
    ctx.stroke();

    // Inner capillary bore groove
    ctx.fillStyle = this.isDark ? 'rgba(15,23,42,0.72)' : 'rgba(203,213,225,0.65)';
    ctx.beginPath();
    ctx.roundRect(pBot.x - 2.6, pTop.y + 8, 5.2, Math.max(4, hPx - 20), 2.5);
    ctx.fill();

    // Red liquid column with glossy left specular highlight
    const colH = Math.max(0, (hPx - 20) * frac);
    const colGrad = ctx.createLinearGradient(pBot.x - 3, 0, pBot.x + 3, 0);
    colGrad.addColorStop(0, '#fca5a5');
    colGrad.addColorStop(0.42, '#ef4444');
    colGrad.addColorStop(1, '#b91c1c');
    ctx.fillStyle = colGrad;
    ctx.beginPath();
    ctx.roundRect(pBot.x - 2.8, pBot.y - 10 - colH, 5.6, colH + 6, 2.8);
    ctx.fill();

    // Glossy spherical thermometer bulb
    const bulbGrad = ctx.createRadialGradient(pBot.x - 2.5, pBot.y - 6.5, 1, pBot.x, pBot.y - 4, 9.5);
    bulbGrad.addColorStop(0, '#fecaca');
    bulbGrad.addColorStop(0.45, '#ef4444');
    bulbGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = bulbGrad;
    ctx.beginPath();
    ctx.arc(pBot.x, pBot.y - 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.isDark ? 'rgba(226,232,240,0.72)' : '#475569';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Specular glass dot on bulb
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(pBot.x - 3, pBot.y - 7, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Top hanging ring eyelet
    ctx.strokeStyle = this.isDark ? 'rgba(226,232,240,0.58)' : '#64748b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(pBot.x, pTop.y - 3, 3.2, 0, Math.PI * 2);
    ctx.stroke();

    // Curved meniscus highlight at liquid column top & glass reflection ribbon
    const topColY = pBot.y - 10 - colH;
    ctx.fillStyle = '#fee2e2';
    ctx.beginPath();
    ctx.ellipse(pBot.x, topColY + 0.6, 2.5, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(pBot.x - 4.4, pTop.y + 5, 1.8, Math.max(4, hPx - 18));

    // Graduated major/minor scale ticks
    const tickCount = hPx >= 90 ? 16 : 8;
    for (let i = 0; i <= tickCount; i++) {
      const ty = pBot.y - 14 - ((hPx - 24) * i) / tickCount;
      const major = tickCount === 16 ? i % 4 === 0 : i % 2 === 0;
      const mid = tickCount === 16 && i % 2 === 0 && !major;
      ctx.strokeStyle = major ? (this.isDark ? '#e2e8f0' : '#334155') : (this.isDark ? '#64748b' : '#94a3b8');
      ctx.lineWidth = major ? 1.35 : mid ? 1.0 : 0.75;
      ctx.beginPath();
      ctx.moveTo(pBot.x + 7, ty);
      ctx.lineTo(pBot.x + (major ? 14.5 : mid ? 11.5 : 9.5), ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Soft radial thermal glow around a heated apparatus element */
  drawHeatGlow(wx, wy, rWorld = 0.8, tempFrac = 0.5) {
    const p = this.toScreen(wx, wy);
    const rPx = Math.max(4, Math.abs(rWorld) * this.scale);
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(rPx) || rPx <= 0) return;
    const t = clamp(Number(tempFrac) || 0, 0, 1);
    const ctx = this.ctx;
    ctx.save();
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rPx);
    if (t < 0.2) {
      const a = 0.14 + t * 1.1;
      grad.addColorStop(0, `rgba(186, 230, 253, ${a.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(56, 189, 248, ${(a * 0.45).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else {
      const coreAlpha = 0.22 + t * 0.52;
      const midAlpha = 0.14 + t * 0.34;
      grad.addColorStop(0, `rgba(254, 240, 138, ${coreAlpha.toFixed(3)})`);
      grad.addColorStop(0.42, `rgba(249, 115, 22, ${midAlpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Animated directional current chevrons along a world-coordinate polyline */
  drawCurrentChevrons(points, speed = 1, color = PALETTE.amber, phase = 0) {
    if (!Array.isArray(points) || points.length < 2) return;
    const pts = points.map((pt) => {
      const wx = Array.isArray(pt) ? pt[0] : pt.x;
      const wy = Array.isArray(pt) ? pt[1] : pt.y;
      return this.toScreen(wx, wy);
    }).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
    if (pts.length < 2) return;

    const segs = [];
    let totalLen = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1].x - pts[i].x;
      const dy = pts[i + 1].y - pts[i].y;
      const len = Math.hypot(dx, dy);
      if (len > 0.5) {
        segs.push({ x1: pts[i].x, y1: pts[i].y, dx, dy, len, start: totalLen, ang: Math.atan2(dy, dx) });
        totalLen += len;
      }
    }
    if (totalLen < 12) return;

    const spacing = 36;
    const rawShift = (Number(phase) || 0) * (Number(speed) || 0) * 28;
    const shift = ((rawShift % spacing) + spacing) % spacing;
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color || PALETTE.amber;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.9;

    let segIdx = 0;
    for (let d = shift; d < totalLen - 6; d += spacing) {
      while (segIdx < segs.length - 1 && d > segs[segIdx].start + segs[segIdx].len) {
        segIdx++;
      }
      const s = segs[segIdx];
      const u = clamp((d - s.start) / s.len, 0, 1);
      const cx = s.x1 + s.dx * u;
      const cy = s.y1 + s.dy * u;
      // Subtle outer phosphor glow chevron
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.ang);
      ctx.strokeStyle = this._withAlpha(color || PALETTE.amber, 0.30);
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(-4.5, -4);
      ctx.lineTo(3.5, 0);
      ctx.lineTo(-4.5, 4);
      ctx.stroke();
      ctx.strokeStyle = color || PALETTE.amber;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-4.5, -4);
      ctx.lineTo(3.5, 0);
      ctx.lineTo(-4.5, 4);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Clean museum/laboratory specimen viewport frame with recessed hairline and drafting corner ticks (no circuit screws) */
  drawScienceFrame(left, top, right, bottom, opts = {}) {
    const a = this.toScreen(left, top);
    const b = this.toScreen(right, bottom);
    const x0 = Math.min(a.x, b.x);
    const y0 = Math.min(a.y, b.y);
    const w = Math.abs(b.x - a.x);
    const h = Math.abs(b.y - a.y);
    if (w < 4 || h < 4 || !this.ctx) return { x: x0, y: y0, w, h };
    const { ctx } = this;
    const rad = Math.max(2, Math.min(opts.radius ?? 14, w / 10, h / 10));
    const accent = opts.accent || (this.isDark ? '#38bdf8' : '#0284c7');

    ctx.save();
    // Whisper elevation shadow harmonized with okul-lab & midnight surfaces
    ctx.fillStyle = this.isDark ? 'rgba(2, 6, 23, 0.34)' : 'rgba(15, 31, 35, 0.055)';
    ctx.beginPath();
    ctx.roundRect(x0, y0 + 2, w, h, rad);
    ctx.fill();

    // Clean vertical architectural card fill
    const bg = ctx.createLinearGradient(x0, y0, x0, y0 + h);
    if (opts.deep && this.isDark) {
      bg.addColorStop(0, '#0c1522');
      bg.addColorStop(1, '#080f1a');
    } else if (this.isDark) {
      bg.addColorStop(0, '#0f1928');
      bg.addColorStop(1, '#0a121e');
    } else {
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(1, '#f7faf9');
    }
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, h, rad);
    ctx.fill();

    // Restrained top ambient tint (fades to transparent same hue, never black-zero)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, h, rad);
    ctx.clip();
    const sheen = ctx.createRadialGradient(x0 + w * 0.5, y0, 4, x0 + w * 0.5, y0, Math.max(w, h) * 0.62);
    sheen.addColorStop(0, this._withAlpha(accent, this.isDark ? 0.095 : 0.065));
    sheen.addColorStop(1, this._withAlpha(accent, 0));
    ctx.fillStyle = sheen;
    ctx.fillRect(x0, y0, w, h);
    const footShade = ctx.createLinearGradient(0, y0 + h * 0.84, 0, y0 + h);
    footShade.addColorStop(0, 'rgba(15, 23, 42, 0)');
    footShade.addColorStop(1, this.isDark ? 'rgba(2, 6, 23, 0.28)' : 'rgba(15, 31, 35, 0.045)');
    ctx.fillStyle = footShade;
    ctx.fillRect(x0, y0 + h * 0.84, w, h * 0.16);
    if (opts.accentBar) {
      ctx.fillStyle = this._withAlpha(accent, this.isDark ? 0.72 : 0.78);
      ctx.fillRect(x0, y0, w, 2.5);
    }
    ctx.restore();

    // Crisp outer hairline border + recessed inner chamfer highlight
    ctx.strokeStyle = this.isDark ? 'rgba(226, 232, 240, 0.16)' : '#b9cbc7';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, h, rad);
    ctx.stroke();
    if (w >= 48 && h >= 36) {
      ctx.strokeStyle = this.isDark ? 'rgba(255, 255, 255, 0.055)' : 'rgba(255, 255, 255, 0.82)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x0 + 1.5, y0 + 1.5, w - 3, h - 3, Math.max(1, rad - 1.5));
      ctx.stroke();
    }
    // Technical L-corner drafting registration ticks
    if (w >= 140 && h >= 90) {
      const ins = Math.max(7, Math.min(10, rad * 0.8));
      const arm = 6;
      ctx.strokeStyle = this.isDark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(71, 85, 105, 0.32)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      // Top-left
      ctx.moveTo(x0 + ins, y0 + ins + arm); ctx.lineTo(x0 + ins, y0 + ins); ctx.lineTo(x0 + ins + arm, y0 + ins);
      // Top-right
      ctx.moveTo(x0 + w - ins - arm, y0 + ins); ctx.lineTo(x0 + w - ins, y0 + ins); ctx.lineTo(x0 + w - ins, y0 + ins + arm);
      // Bottom-left
      ctx.moveTo(x0 + ins, y0 + h - ins - arm); ctx.lineTo(x0 + ins, y0 + h - ins); ctx.lineTo(x0 + ins + arm, y0 + h - ins);
      // Bottom-right
      ctx.moveTo(x0 + w - ins - arm, y0 + h - ins); ctx.lineTo(x0 + w - ins, y0 + h - ins); ctx.lineTo(x0 + w - ins, y0 + h - ins - arm);
      ctx.stroke();
    }
    ctx.restore();
    return { x: x0, y: y0, w, h };
  }

  /**
   * Transparent stage bounds helper harmonized seamlessly with the continuous checkered grid.
   * Never paints an opaque textured panel or competing decorative motifs over the world grid.
   */
  drawStudioBay(opts = {}) {
    const { ctx } = this;
    if (!ctx) return null;
    const ins = this.insets || { top: 102, right: 344, bottom: 78, left: 20 };
    const margin = opts.margin ?? 8;
    const x0 = Number.isFinite(opts.left) ? this.toScreen(opts.left, 0).x : Math.max(6, ins.left - 4);
    const y0 = Number.isFinite(opts.top) ? this.toScreen(0, opts.top).y : Math.max(6, ins.top - 10);
    const x1 = Number.isFinite(opts.right) ? this.toScreen(opts.right, 0).x : Math.min(this.width - 6, this.width - ins.right + 4);
    const y1 = Number.isFinite(opts.bottom) ? this.toScreen(0, opts.bottom).y : Math.min(this.height - 6, this.height - ins.bottom + 8);
    const bx = Math.min(x0, x1) + (Number.isFinite(opts.left) ? 0 : margin * 0.25);
    const by = Math.min(y0, y1) + (Number.isFinite(opts.top) ? 0 : margin * 0.25);
    const bw = Math.abs(x1 - x0) - (Number.isFinite(opts.left) ? 0 : margin * 0.5);
    const bh = Math.abs(y1 - y0) - (Number.isFinite(opts.top) ? 0 : margin * 0.5);
    if (bw < 60 || bh < 50) return null;

    return { x: bx, y: by, w: bw, h: bh };
  }

  /** Rich 3D radial-shaded particle sphere with optional aura glow, Fresnel rim, specular dot and centered symbol */
  drawParticleSphere(wx, wy, rWorld, color, opts = {}) {
    const p = opts.screenCoords ? { x: wx, y: wy } : this.toScreen(wx, wy);
    const r = Math.max(opts.minPx ?? 1.5, opts.screenCoords ? rWorld : rWorld * this.scale);
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(r) || r <= 0 || !this.ctx) return;
    const { ctx } = this;
    ctx.save();

    // Restrained same-hue aura glow
    if (opts.glowColor || opts.glow) {
      const gc = opts.glowColor || color;
      const baseAlpha = opts.glowAlpha ?? (this.isDark ? 0.24 : 0.14);
      const gr = Math.max(r + 1, r * (opts.glowScale ?? 1.72));
      const aura = ctx.createRadialGradient(p.x, p.y, Math.max(0.2, r * 0.25), p.x, p.y, gr);
      aura.addColorStop(0, this._withAlpha(gc, baseAlpha));
      aura.addColorStop(0.55, this._withAlpha(gc, baseAlpha * 0.28));
      aura.addColorStop(1, this._withAlpha(gc, 0));
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(p.x, p.y, gr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft contact drop shadow
    if (opts.shadow !== false && r >= 4) {
      ctx.fillStyle = this.isDark ? 'rgba(2, 6, 23, 0.30)' : 'rgba(15, 31, 35, 0.11)';
      ctx.beginPath();
      ctx.arc(p.x + r * 0.07, p.y + r * 0.12, r * 0.96, 0, Math.PI * 2);
      ctx.fill();
    }

    // Matte-satin 4-stop scientific spherical shading
    const sg = ctx.createRadialGradient(p.x - r * 0.30, p.y - r * 0.32, Math.max(0.2, r * 0.08), p.x, p.y, r);
    sg.addColorStop(0, this._shadeColor(color, 42));
    sg.addColorStop(0.35, this._shadeColor(color, 14));
    sg.addColorStop(0.76, color);
    sg.addColorStop(1, this._shadeColor(color, -30));
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crisp rim contour
    ctx.strokeStyle = opts.ringColor || this._shadeColor(color, this.isDark ? 24 : -32);
    ctx.lineWidth = opts.ringWidth ?? Math.max(0.8, r * 0.055);
    ctx.stroke();

    // Understated bounce rim & compact matte glint
    if (r >= 6) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = Math.max(0.7, r * 0.048);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.78, 0.42, 1.24);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.ellipse(p.x - r * 0.28, p.y - r * 0.30, Math.max(0.8, r * 0.15), Math.max(0.5, r * 0.085), -0.62, 0, Math.PI * 2);
      ctx.fill();
    }

    polishedSphere(ctx,p.x,p.y,r,color);
    if (opts.label && r >= 7) {
      const fontSize = opts.fontSize ?? clamp(r * 0.84, 9, 15);
      const lum = this._getColorLuminance(color);
      const textCol = opts.textColor || (lum > 0.48 ? '#0f172a' : '#f8fafc');
      if (textCol === '#f8fafc') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
        drawRichText(ctx, opts.label, p.x, p.y + 1.3, fontSize, '800', 'center');
      }
      ctx.fillStyle = textCol;
      drawRichText(ctx, opts.label, p.x, p.y + 0.4, fontSize, '800', 'center');
    }
    ctx.restore();
  }

  /** QCD coiled cycloid gluon exchange bond between two world-space particles */
  drawGluonLink(wx1, wy1, wx2, wy2, opts = {}) {
    const p1 = this.toScreen(wx1, wy1);
    const p2 = this.toScreen(wx2, wy2);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    if (!Number.isFinite(len) || len < 4 || !this.ctx) return;
    const { ctx } = this;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    const loops = opts.loops ?? Math.max(3, Math.round(len / 13));
    const amp = opts.ampPx ?? clamp(len * 0.085, 2.8, 6.2);
    const curl = amp * 0.72;
    const phase = opts.phase ?? 0;
    const color = opts.color || '#f59e0b';
    const steps = loops * 16;

    const trace = () => {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const env = Math.sin(u * Math.PI);
        const th = u * loops * Math.PI * 2 + phase;
        const along = u * len + Math.sin(th) * curl * env;
        const perp = (1 - Math.cos(th)) * 0.5 * amp * 2 * env - amp * env;
        const sx = p1.x + ux * along + nx * perp;
        const sy = p1.y + uy * along + ny * perp;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opts.alpha ?? 0.9;
    // Soft luminous halo
    ctx.strokeStyle = this._withAlpha(color, this.isDark ? 0.34 : 0.24);
    ctx.lineWidth = (opts.lineWidth ?? 1.7) + 2.6;
    trace();
    ctx.stroke();
    // Crisp gluon filament
    ctx.strokeStyle = color;
    ctx.lineWidth = opts.lineWidth ?? 1.7;
    trace();
    ctx.stroke();
    ctx.restore();
  }

  /** Cast-iron base, brushed stainless rod, finial cap and optional brass bosshead clamp(s) */
  drawRetortStand(baseX, baseY, heightWorld, opts = {}) {
    const pFoot = this.toScreen(baseX, baseY);
    const pTop = this.toScreen(baseX, baseY + heightWorld);
    const rodW = Math.max(4, (opts.rodWidth ?? 0.11) * this.scale);
    const footW = Math.max(36, (opts.footWidth ?? 1.35) * this.scale);
    const footH = Math.max(9, (opts.footHeight ?? 0.20) * this.scale);
    const footShift = (opts.footOffset ?? 0.22) * this.scale;
    const { ctx } = this;
    ctx.save();

    // Foot bench contact shadow
    ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.18)';
    ctx.beginPath();
    ctx.roundRect(pFoot.x - footW * 0.48 + footShift, pFoot.y - 1.5, footW, 4.5, 2);
    ctx.fill();

    // Stainless vertical cylindrical rod
    const rodGrad = ctx.createLinearGradient(pFoot.x - rodW * 0.5, 0, pFoot.x + rodW * 0.5, 0);
    rodGrad.addColorStop(0, '#475569');
    rodGrad.addColorStop(0.32, '#e2e8f0');
    rodGrad.addColorStop(0.68, '#94a3b8');
    rodGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = rodGrad;
    ctx.fillRect(pFoot.x - rodW * 0.5, pTop.y, rodW, pFoot.y - pTop.y - footH * 0.6);

    // Finial rubber/steel cap at top of rod
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(pFoot.x - rodW * 0.64, pTop.y - 4, rodW * 1.28, 5, 2.5);
    ctx.fill();

    // Crisp stainless vertical glint highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.fillRect(pFoot.x - rodW * 0.22, pTop.y + 1, Math.max(1, rodW * 0.16), Math.max(0, pFoot.y - pTop.y - footH * 0.65));

    // Stepped machined-brass locking nut collar where rod threads into base
    const nutGrad = ctx.createLinearGradient(pFoot.x - rodW * 0.92, 0, pFoot.x + rodW * 0.92, 0);
    nutGrad.addColorStop(0, '#78350f');
    nutGrad.addColorStop(0.38, '#fbbf24');
    nutGrad.addColorStop(0.72, '#b45309');
    nutGrad.addColorStop(1, '#451a03');
    ctx.fillStyle = nutGrad;
    ctx.fillRect(pFoot.x - rodW * 0.92, pFoot.y - footH - 4.4, rodW * 1.84, 4.4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(pFoot.x - rodW * 0.86, pFoot.y - footH - 4.0, rodW * 1.72, 1.1);

    // Beveled cast-iron base plate
    const fx = pFoot.x - footW * 0.5 + footShift;
    const fy = pFoot.y - footH;
    const baseGrad = ctx.createLinearGradient(0, fy, 0, pFoot.y);
    baseGrad.addColorStop(0, this.isDark ? '#475569' : '#334155');
    baseGrad.addColorStop(0.45, this.isDark ? '#334155' : '#1e293b');
    baseGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.roundRect(fx, fy, footW, footH, [4, 4, 2, 2]);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(fx + 4, fy + 1.4, Math.max(4, footW - 8), 1.8);
    ctx.strokeStyle = this.isDark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    if (footW >= 42) {
      for (const bx of [fx + 7, fx + footW - 7]) {
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(bx, fy + footH * 0.56, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.fillRect(bx - 3.2, pFoot.y - 1.2, 6.4, 2.2);
      }
    }

    // Optional clamp arms: [{ y, toX, jaw: true }] or shorthand opts.clampY / opts.armToX
    const clamps = Array.isArray(opts.clamps)
      ? opts.clamps
      : (opts.clampY !== undefined && opts.armToX !== undefined ? [{ y: opts.clampY, toX: opts.armToX, jaw: opts.jaw }] : []);
    for (const cl of clamps) {
      const pA = this.toScreen(baseX, cl.y);
      const pB = this.toScreen(cl.toX, cl.y);
      const armH = Math.max(3, rodW * 0.52);
      const armGrad = ctx.createLinearGradient(0, pA.y - armH * 0.5, 0, pA.y + armH * 0.5);
      armGrad.addColorStop(0, '#cbd5e1');
      armGrad.addColorStop(0.5, '#64748b');
      armGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = armGrad;
      ctx.fillRect(Math.min(pA.x, pB.x), pA.y - armH * 0.5, Math.abs(pB.x - pA.x), armH);

      // Anodized dark-slate bosshead block + delicate muted-brass thumbscrew
      const bw = Math.max(9, rodW * 1.68);
      const bh = Math.max(10, rodW * 1.78);
      const bossGrad = ctx.createLinearGradient(pA.x - bw * 0.5, 0, pA.x + bw * 0.5, 0);
      bossGrad.addColorStop(0, '#475569');
      bossGrad.addColorStop(0.5, '#334155');
      bossGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = bossGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(pA.x - bw * 0.5, pA.y - bh * 0.5, bw, bh, 2.2);
      ctx.fill();
      ctx.stroke();

      const side = pB.x >= pA.x ? -1 : 1;
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pA.x + side * bw * 0.5, pA.y);
      ctx.lineTo(pA.x + side * (bw * 0.5 + 5), pA.y);
      ctx.stroke();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pA.x + side * (bw * 0.5 + 5), pA.y - 3.4);
      ctx.lineTo(pA.x + side * (bw * 0.5 + 5), pA.y + 3.4);
      ctx.stroke();

      if (cl.jaw) {
        const jr = Math.max(6, (cl.jawRadius ?? 0.22) * this.scale);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(pB.x, pB.y, jr, -0.75, 0.75);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pB.x, pB.y, jr, Math.PI - 0.75, Math.PI + 0.75);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** Queue a collision-free pill label (accepts world coords by default, or screen coords if opts.screenCoords) */
  queueLabel(text, x, y, opts = {}) {
    if (!text) return;
    const pos = opts.screenCoords ? { x, y } : this.toScreen(x, y);
    this._labels.push({
      text: String(text),
      x: pos.x,
      y: pos.y,
      anchorX: opts.anchorX ?? pos.x,
      anchorY: opts.anchorY ?? pos.y,
      color: opts.color || this.colors.text,
      customColor: Boolean(opts.color),
      plain: Boolean(opts.plain),
      isVector: Boolean(opts.isVector),
      size: opts.size,
      bold: opts.bold
    });
  }

  /** Register an interactive drag handle in world coordinates */
  registerHandle(id, wx, wy, onDrag, opts = {}) {
    const p = this.toScreen(wx, wy);
    this._handles.push({
      id,
      x: p.x,
      y: p.y,
      radius: this.width <= 480 ? Math.max(18, opts.radius || 14) : (opts.radius || 14),
      color: opts.color || PALETTE.emerald,
      mode: 'pos',
      hint: opts.hint || '',
      onDrag,
      onRelease: typeof opts.onRelease === 'function' ? opts.onRelease : null
    });
  }

  /** Register an interactive direct touch-scrub handle on an apparatus component */
  registerScrubHandle(id, wx, wy, onScrub, opts = {}) {
    const p = this.toScreen(wx, wy);
    this._handles.push({
      id,
      x: p.x,
      y: p.y,
      radius: this.width <= 480 ? Math.max(18, opts.radius || 22) : (opts.radius || 22),
      color: opts.color || PALETTE.amber,
      mode: 'scrub',
      axis: opts.axis || 'x',
      hint: opts.hint || '⇄',
      getValue: opts.getValue,
      onScrub
    });
  }

  _drawHandleChevrons(ctx, x, y, span, arm, vertical) {
    ctx.save();
    ctx.translate(x, y);
    if (vertical) ctx.rotate(Math.PI * 0.5);
    ctx.beginPath();
    ctx.moveTo(-span + arm, -arm);
    ctx.lineTo(-span, 0);
    ctx.lineTo(-span + arm, arm);
    ctx.moveTo(span - arm, -arm);
    ctx.lineTo(span, 0);
    ctx.lineTo(span - arm, arm);
    ctx.stroke();
    ctx.restore();
  }

  _renderHandles() {
    if (this.hideHandles || this.width < 280 || this.height < 220 || this._handles.length === 0) {
      return null;
    }
    const ctx = this.ctx;
    const ins = this.insets || { top: 0, right: 0, bottom: 0, left: 0 };
    const isSmartboard = Boolean(globalThis.document?.body?.classList?.contains('smartboard-mode'));
    const minX = ins.left + 9;
    const maxX = Math.max(minX + 8, this.width - ins.right - 9);
    const minY = ins.top + 9;
    const maxY = Math.max(minY + 8, this.height - ins.bottom - 9);

    // Gently separate coincident visual discs without altering physics anchors
    const placed = [];
    const minSep = isSmartboard ? 21 : 16;
    const textBoxes = Array.isArray(this._rawTextBoxes) ? this._rawTextBoxes : [];
    const hitsText = (cx, cy, r) => textBoxes.some((tb) =>
      tb && tb.w > 2 && tb.h > 4 &&
      cx + r > tb.x - 1 && cx - r < tb.x + tb.w + 1 &&
      cy + r > tb.y - 1 && cy - r < tb.y + tb.h + 1
    );
    const hitBoxFor = (cx, cy, r) => textBoxes.find((tb) =>
      tb && tb.w > 2 && tb.h > 4 &&
      cx + r > tb.x - 1 && cx - r < tb.x + tb.w + 1 &&
      cy + r > tb.y - 1 && cy - r < tb.y + tb.h + 1
    );

    for (const h of this._handles) {
      let dx = h.x;
      let dy = h.y;
      const inBounds = h.x >= minX - 24 && h.x <= maxX + 24 && h.y >= minY - 24 && h.y <= maxY + 24;
      if (inBounds) {
        dx = clamp(dx, minX, maxX);
        dy = clamp(dy, minY, maxY);
      }
      for (let step = 0; step < 8; step++) {
        const crowd = placed.find((pt) => Math.hypot(dx - pt.x, dy - pt.y) < minSep);
        if (!crowd) break;
        const ang = (step * Math.PI) / 4;
        dx = h.x + Math.cos(ang) * (minSep + 2);
        dy = h.y + Math.sin(ang) * (minSep + 2);
        if (inBounds) {
          dx = clamp(dx, minX, maxX);
          dy = clamp(dy, minY, maxY);
        }
      }
      // If idle handle sits directly on top of a drawn text label, nudge its visual disc
      // just outside the text box so it never occludes symbols like m1, 6V, +, −, or 1–4.
      const idleR = h.mode === 'scrub' ? (isSmartboard ? 8.5 : 6.2) : (isSmartboard ? 7.5 : 5.2);
      const tb = hitBoxFor(dx, dy, idleR + 1.5);
      if (tb) {
        const pad = idleR + 4;
        const candidates = [
          { x: dx, y: tb.y - pad },
          { x: dx, y: tb.y + tb.h + pad },
          { x: tb.x + tb.w + pad, y: dy },
          { x: tb.x - pad, y: dy },
          { x: tb.x + tb.w + pad, y: tb.y - pad },
          { x: tb.x - pad, y: tb.y - pad },
          { x: tb.x + tb.w + pad, y: tb.y + tb.h + pad },
          { x: tb.x - pad, y: tb.y + tb.h + pad }
        ];
        for (const cand of candidates) {
          const cx = inBounds ? clamp(cand.x, minX, maxX) : cand.x;
          const cy = inBounds ? clamp(cand.y, minY, maxY) : cand.y;
          if (Math.hypot(cx - h.x, cy - h.y) > 46) continue;
          if (placed.some((pt) => Math.hypot(cx - pt.x, cy - pt.y) < minSep - 2)) continue;
          if (!hitsText(cx, cy, idleR + 1)) {
            dx = cx;
            dy = cy;
            break;
          }
        }
      }
      h._drawX = dx;
      h._drawY = dy;
      placed.push({ x: dx, y: dy });
    }

    let activeHandle = null;
    const backingIdle = this.isDark ? 'rgba(11, 18, 32, 0.80)' : 'rgba(255, 255, 255, 0.90)';
    const shadowIdle = this.isDark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(15, 23, 42, 0.16)';

    for (const h of this._handles) {
      const dx = h._drawX;
      const dy = h._drawY;
      const active = this._activeHandle === h.id || this._hoverHandle === h.id;
      const accent = h.color || (h.mode === 'scrub' ? PALETTE.amber : PALETTE.emerald);
      const isScrub = h.mode === 'scrub';
      const visR = active
        ? (isSmartboard ? 14 : 11)
        : (isScrub ? (isSmartboard ? 8.5 : 6.2) : (isSmartboard ? 7.5 : 5.2));
      h._visR = visR;

      ctx.save();
      if (active) {
        // Focused luminous ring only during hover or direct drag
        ctx.beginPath();
        ctx.arc(dx, dy, visR + 5.5, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.20;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(dx, dy, visR, 0, Math.PI * 2);
        ctx.fillStyle = this.colors.pillBg;
        ctx.globalAlpha = 0.95;
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.0;
        ctx.globalAlpha = 0.98;
        ctx.stroke();

        if (isScrub) {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1.65;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          this._drawHandleChevrons(ctx, dx, dy, visR * 0.50, 2.7, h.axis === 'y');
        } else {
          ctx.beginPath();
          ctx.arc(dx, dy, isSmartboard ? 4.4 : 3.4, 0, Math.PI * 2);
          ctx.fillStyle = accent;
          ctx.fill();
          ctx.strokeStyle = this.isDark ? '#0b1220' : '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        activeHandle = h;
      } else {
        // Precision micro-node in idle state: clear cue without hiding apparatus
        ctx.beginPath();
        ctx.arc(dx, dy + 0.9, visR + 1.8, 0, Math.PI * 2);
        ctx.fillStyle = shadowIdle;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(dx, dy, visR, 0, Math.PI * 2);
        ctx.fillStyle = backingIdle;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(dx, dy, visR, 0, Math.PI * 2);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.84;
        ctx.lineWidth = isScrub ? 1.35 : 1.55;
        ctx.stroke();

        if (isScrub) {
          ctx.strokeStyle = accent;
          ctx.globalAlpha = 0.92;
          ctx.lineWidth = 1.25;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          this._drawHandleChevrons(ctx, dx, dy, visR * 0.48, 1.8, h.axis === 'y');
        } else {
          ctx.beginPath();
          ctx.arc(dx, dy, isSmartboard ? 2.9 : 2.1, 0, Math.PI * 2);
          ctx.fillStyle = accent;
          ctx.globalAlpha = 0.92;
          ctx.fill();
        }
      }
      ctx.restore();

      const pad = active ? 5 : 3;
      this.addObstacle(dx - visR - pad, dy - visR - pad, (visR + pad) * 2, (visR + pad) * 2);
    }
    return activeHandle;
  }

  _renderActiveHandleTooltip(h) {
    if (!h || !h.hint) return;
    const ctx = this.ctx;
    const ins = this.insets || { top: 0, right: 0, bottom: 0, left: 0 };
    const dx = Number.isFinite(h._drawX) ? h._drawX : h.x;
    const dy = Number.isFinite(h._drawY) ? h._drawY : h.y;
    const visR = Number.isFinite(h._visR) ? h._visR : 11;
    const minX = ins.left + 8;
    const maxX = Math.max(minX + 40, this.width - ins.right - 8);
    const minY = ins.top + 6;
    const maxY = Math.max(minY + 24, this.height - ins.bottom - 6);
    const availW = maxX - minX;
    const fontSize = 11;
    const padX = 8;
    const hintW = measureRichText(ctx, h.hint, fontSize, '700').width;
    const pillW = Math.min(availW, hintW + padX * 2);
    const pillH = fontSize + 8;
    const cxClamped = clamp(dx, minX + pillW * 0.5, Math.max(minX + pillW * 0.5, maxX - pillW * 0.5));
    const aboveY = dy - visR - pillH * 0.5 - 8;
    const belowY = dy + visR + pillH * 0.5 + 8;
    const preferredY = aboveY >= minY + pillH * 0.5 ? aboveY : belowY;
    const ty = clamp(preferredY, minY + pillH * 0.5, Math.max(minY + pillH * 0.5, maxY - pillH * 0.5));
    const bgCol = this.colors.pillBg;
    const bgLum = this._getColorLuminance(bgCol);
    const readability = (ink) => {
      const l = this._getColorLuminance(ink);
      return (Math.max(l, bgLum) + 0.05) / (Math.min(l, bgLum) + 0.05);
    };
    const baseCol = h.color || this.colors.pillText;
    let textColor = baseCol;
    const direction = this.isDark ? 1 : -1;
    const minTarget = this.isDark ? 6.6 : 5.8;
    for (let step = 1; step <= 12 && readability(textColor) < minTarget; step++) {
      textColor = this._shadeColor(baseCol, direction * step * 7);
    }
    if (readability(textColor) < minTarget) textColor = this.colors.pillText;

    ctx.save();
    const rx = cxClamped - pillW * 0.5;
    const ry = ty - pillH * 0.5;
    const rad = Math.min(7, pillH * 0.45);
    ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(15, 23, 42, 0.14)';
    this._roundRect(ctx, rx, ry + 1.8, pillW, pillH, rad);
    ctx.fill();

    ctx.globalAlpha = 0.98;
    ctx.fillStyle = bgCol;
    this._roundRect(ctx, rx, ry, pillW, pillH, rad);
    ctx.fill();
    ctx.strokeStyle = h.color || this.colors.pillBorder;
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.fillStyle = textColor;
    const fit = hintW > pillW - padX * 2 ? (pillW - padX * 2) / Math.max(1, hintW) : 1;
    ctx.translate(cxClamped, ty);
    if (fit < 1) ctx.scale(fit, 1);
    drawRichText(ctx, h.hint, 0, 0, fontSize, '700', 'center');
    ctx.restore();
  }

  /**
   * Pixel-Accurate 2D Label Anti-Collision Engine:
   * 1) Measures exact pixel width/height of every label pill
   * 2) Repels labels from all vector arrow segments
   * 3) Moves overlapping labels apart within the visible stage
   * 4) Fits long labels to the available width
   * 5) Draws subtle leader line if displaced > 20px from anchor
   */
  _resolveAndDrawLabels() {
    const ctx = this.ctx;
    const c = this.colors;
    ctx.save();
    ctx.font = '700 12px "Inter", system-ui, sans-serif';

    const ins = this.insets;
    const minX = ins.left + 6;
    const maxX = Math.max(minX + 24, this.width - ins.right - 6);
    const minY = ins.top + 3;
    const maxY = Math.max(minY + 24, this.height - ins.bottom - 5);
    const fontMul = (typeof window !== 'undefined' && Number.isFinite(window.__tymmFontScale))
      ? clamp(window.__tymmFontScale, 0.90, 1.22)
      : 1;
    const boxes = this._labels.map((label) => {
      const roomy = maxX - minX > 800 && maxY - minY > 480;
      const baseSize = Math.max(roomy && !label.plain ? 13 : 0, label.size || (label.isVector ? 13 : 12)) * fontMul;
      const weight = label.bold || label.isVector ? '700' : '600';
      const padX = label.plain ? 3 : label.isVector ? 7 : 8;
      const availW = Math.max(16, maxX - minX - padX * 2);
      let size = baseSize;
      let textWidth = measureRichText(ctx, label.text, size, weight).width;
      if (textWidth > availW) {
        size = clamp(baseSize * (availW / Math.max(1, textWidth)), 6.2, baseSize);
        textWidth = measureRichText(ctx, label.text, size, weight).width;
      }
      const w = Math.min(Math.ceil(textWidth) + padX * 2, maxX - minX);
      const h = size + (label.plain ? 4 : 8);
      const fit = Math.min(1, (w - padX * 2) / Math.max(1, textWidth));
      return { ...label, w, h, size, weight, fit };
    });
    const keepInStage = (box) => {
      box.x = clamp(box.x, minX + box.w / 2, maxX - box.w / 2);
      box.y = clamp(box.y, minY + box.h / 2, Math.max(minY + box.h / 2, maxY - box.h / 2));
    };

    const hardObs = this._obstacles || [];
    const softTexts = this._rawTextBoxes || [];
    const overlapArea = (cx, cy, w, h, rx, ry, rw, rh, margin = 0) => {
      const ox = (w + rw) * 0.5 + margin - Math.abs(cx - (rx + rw * 0.5));
      const oy = (h + rh) * 0.5 + margin - Math.abs(cy - (ry + rh * 0.5));
      return (ox > 0 && oy > 0) ? ox * oy : 0;
    };
    const scoreCandidate = (cx, cy, box, placedBoxes) => {
      let cost = Math.hypot(cx - box.anchorX, cy - box.anchorY) * 0.45;
      for (const obs of hardObs) {
        const area = overlapArea(cx, cy, box.w, box.h, obs.x, obs.y, obs.w, obs.h, 4);
        if (area > 0) cost += 2600 + area * 6;
      }
      for (const rt of softTexts) {
        const area = overlapArea(cx, cy, box.w, box.h, rt.x, rt.y, rt.w, rt.h, 3);
        if (area > 0) cost += 1400 + area * 4;
      }
      for (const pb of placedBoxes) {
        const area = overlapArea(cx, cy, box.w, box.h, pb.x - pb.w * 0.5, pb.y - pb.h * 0.5, pb.w, pb.h, 5);
        if (area > 0) cost += 3200 + area * 8;
      }
      for (const seg of this._arrowSegs) {
        const vx = seg.x2 - seg.x1;
        const vy = seg.y2 - seg.y1;
        const lenSq = vx * vx + vy * vy;
        if (lenSq < 1) continue;
        const t = clamp(((cx - seg.x1) * vx + (cy - seg.y1) * vy) / lenSq, 0, 1);
        const dist = Math.hypot(cx - (seg.x1 + t * vx), cy - (seg.y1 + t * vy));
        const minClear = Math.min(box.w, box.h) * 0.5 + 8;
        if (dist < minClear) cost += (minClear - dist) * 18;
      }
      return cost;
    };
    const repelRectList = (box, list, margin, factor = 1) => {
      let nudged = false;
      for (const obs of list) {
        const ocx = obs.x + obs.w * 0.5;
        const ocy = obs.y + obs.h * 0.5;
        const overlapX = (box.w + obs.w) * 0.5 + margin - Math.abs(box.x - ocx);
        const overlapY = (box.h + obs.h) * 0.5 + margin - Math.abs(box.y - ocy);
        if (overlapX > 0 && overlapY > 0) {
          nudged = true;
          if (overlapY <= overlapX) {
            const dirY = box.y <= ocy ? -1 : 1;
            const nextY = box.y + dirY * overlapY * factor;
            if (nextY < minY + box.h / 2) box.y = ocy + (box.h + obs.h) * 0.5 + margin;
            else if (nextY > maxY - box.h / 2) box.y = ocy - (box.h + obs.h) * 0.5 - margin;
            else box.y = nextY;
          } else {
            const dirX = box.x <= ocx ? -1 : 1;
            const nextX = box.x + dirX * overlapX * factor;
            if (nextX < minX + box.w / 2) box.x = ocx + (box.w + obs.w) * 0.5 + margin;
            else if (nextX > maxX - box.w / 2) box.x = ocx - (box.w + obs.w) * 0.5 - margin;
            else box.x = nextX;
          }
          keepInStage(box);
        }
      }
      return nudged;
    };
    const repelObstacles = (box) => repelRectList(box, hardObs, 5, 1);

    // 1. Repel from arrow segments and pick cleanest local slot around anchor when crowded
    const placedBoxes = [];
    for (const box of boxes) {
      for (const seg of this._arrowSegs) {
        const vx = seg.x2 - seg.x1;
        const vy = seg.y2 - seg.y1;
        const lenSq = vx * vx + vy * vy;
        if (lenSq < 1) continue;
        const t = clamp(((box.x - seg.x1) * vx + (box.y - seg.y1) * vy) / lenSq, 0, 1);
        const cx = seg.x1 + t * vx;
        const cy = seg.y1 + t * vy;
        const dx = box.x - cx;
        const dy = box.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.5) {
          box.y -= box.h * 0.5 + 12;
        } else {
          const nx = dx / dist;
          const ny = dy / dist;
          const minClear = Math.hypot(nx * box.w * 0.5, ny * box.h * 0.5) + 10;
          if (dist < minClear) {
            const push = (minClear - dist) * 0.92;
            box.x += nx * push;
            box.y += ny * push;
          }
        }
      }
      keepInStage(box);
      const baseCost = scoreCandidate(box.x, box.y, box, placedBoxes);
      if (baseCost >= 900) {
        const sy = box.h + 10;
        const sx = Math.min(84, box.w * 0.65 + 16);
        const offsets = [
          [0, 0],
          [0, -sy], [0, sy], [sx, 0], [-sx, 0],
          [sx * 0.8, -sy * 0.85], [-sx * 0.8, -sy * 0.85],
          [sx * 0.8, sy * 0.85], [-sx * 0.8, sy * 0.85],
          [0, -sy * 1.85], [0, sy * 1.85], [sx * 1.65, 0], [-sx * 1.65, 0],
          [0, -sy * 2.7], [0, sy * 2.7]
        ];
        let bestX = box.x;
        let bestY = box.y;
        let bestCost = baseCost;
        for (const [ox, oy] of offsets) {
          const candX = clamp(box.x + ox, minX + box.w / 2, maxX - box.w / 2);
          const candY = clamp(box.y + oy, minY + box.h / 2, Math.max(minY + box.h / 2, maxY - box.h / 2));
          const sc = scoreCandidate(candX, candY, box, placedBoxes);
          if (sc < bestCost) {
            bestCost = sc;
            bestX = candX;
            bestY = candY;
          }
        }
        box.x = bestX;
        box.y = bestY;
      }
      repelObstacles(box);
      placedBoxes.push(box);
    }

    // 2. Iterative AABB label-vs-label, handle/HUD obstacle & direct canvas text separation (up to 24 passes)
    const pad = 5;
    for (let iter = 0; iter < 24; iter++) {
      let moved = false;
      for (let i = 0; i < boxes.length; i++) {
        if (repelObstacles(boxes[i])) moved = true;
        if (iter < 12 && softTexts.length > 0 && repelRectList(boxes[i], softTexts, 3, 0.72)) moved = true;
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          const overlapX = (a.w + b.w) * 0.5 + pad - Math.abs(a.x - b.x);
          const overlapY = (a.h + b.h) * 0.5 + pad - Math.abs(a.y - b.y);
          if (overlapX > 0 && overlapY > 0) {
            moved = true;
            if (overlapY <= overlapX) {
              const sy = a.y <= b.y ? -1 : 1;
              a.y += sy * overlapY * 0.54;
              b.y -= sy * overlapY * 0.54;
            } else {
              const sx = a.x <= b.x ? -1 : 1;
              a.x += sx * overlapX * 0.54;
              b.x -= sx * overlapX * 0.54;
            }
            keepInStage(a);
            keepInStage(b);
            repelObstacles(a);
            repelObstacles(b);
          }
        }
      }
      if (!moved) break;
    }

    // Draw all leaders underneath the text, including adjacent labels, with crisp anchor dot
    for (const box of boxes) {
      const distFromAnchor = Math.hypot(box.x - box.anchorX, box.y - box.anchorY);
      if (distFromAnchor > 26) {
        ctx.save();
        ctx.strokeStyle = box.color;
        ctx.globalAlpha = 0.48;
        ctx.lineWidth = 1.15;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(box.anchorX, box.anchorY);
        ctx.lineTo(box.x, box.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = box.color;
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.arc(box.anchorX, box.anchorY, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    for (const box of boxes) {
      const isVector = box.isVector;
      const colored = isVector || box.customColor;
      let textColor = colored ? box.color : c.pillText;
      const backgroundLuminance = this._getColorLuminance(box.plain ? (c.bg || c.pillBg) : c.pillBg);
      if (colored) {
        const direction = this.isDark ? 1 : -1;
        const readability = (ink) => {
          const luminance = this._getColorLuminance(ink);
          return (Math.max(luminance, backgroundLuminance) + 0.05) /
            (Math.min(luminance, backgroundLuminance) + 0.05);
        };
        const minTarget = box.plain ? 5.6 : (this.isDark ? 6.6 : 5.8);
        for (let step = 1; step <= 12 && readability(textColor) < minTarget; step++) {
          textColor = this._shadeColor(box.color, direction * step * 7);
        }
        if (readability(textColor) < minTarget) textColor = box.plain ? (c.text || c.pillText) : c.pillText;
      }
      const strokeColor = colored ? box.color : c.pillBorder;

      const rx = box.x - box.w * 0.5;
      const ry = box.y - box.h * 0.5;
      if (!box.plain) {
        // Studio ceramic / frosted-glass instrument badge with layered shadow & top inner highlight
        const pillR = Math.min(box.h * 0.3, 6);
        ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.18)' : 'rgba(15, 23, 42, 0.045)';
        this._roundRect(ctx, rx, ry + 3.2, box.w, box.h, pillR);
        ctx.fill();
        ctx.fillStyle = this.isDark ? 'rgba(0, 0, 0, 0.34)' : 'rgba(15, 23, 42, 0.09)';
        this._roundRect(ctx, rx, ry + 1.2, box.w, box.h, pillR);
        ctx.fill();

        const pillGrad = ctx.createLinearGradient(0, ry, 0, ry + box.h);
        if (this.isDark) {
          pillGrad.addColorStop(0, 'rgba(30, 41, 59, 0.94)');
          pillGrad.addColorStop(1, 'rgba(15, 23, 42, 0.96)');
          ctx.fillStyle = pillGrad;
        } else {
          ctx.fillStyle = c.pillBg;
        }
        this._roundRect(ctx, rx, ry, box.w, box.h, pillR);
        ctx.fill();

        if (colored) {
          ctx.fillStyle = this._withAlpha(box.color, this.isDark ? 0.10 : 0.04);
          this._roundRect(ctx, rx, ry, box.w, box.h, pillR);
          ctx.fill();
        }

        // Subtle 1px top inner specular edge
        if (box.w > pillR * 2 + 4) {
          ctx.strokeStyle = this.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(rx + pillR, ry + 0.9);
          ctx.lineTo(rx + box.w - pillR, ry + 0.9);
          ctx.stroke();
        }

        ctx.strokeStyle = strokeColor;
        ctx.globalAlpha = isVector ? 0.60 : (colored ? 0.40 : 0.32);
        ctx.lineWidth = 1;
        this._roundRect(ctx, rx, ry, box.w, box.h, pillR);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.save();
      ctx.translate(box.x, box.y + 0.5);
      ctx.scale(box.fit, 1);
      ctx.fillStyle = textColor;
      drawRichText(ctx, box.text, 0, 0, box.size, box.weight, 'center');
      ctx.restore();
    }
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  _shadeColor(hex, percent) {
    if (!hex || !hex.startsWith('#') || hex.length !== 7) return hex;
    const num = parseInt(hex.slice(1), 16);
    const amt = Math.round(2.55 * percent);
    const R = clamp((num >> 16) + amt, 0, 255);
    const G = clamp(((num >> 8) & 0x00ff) + amt, 0, 255);
    const B = clamp((num & 0x0000ff) + amt, 0, 255);
    return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
  }

  _getColorLuminance(color) {
    if (!color || typeof color !== 'string') return 0.5;
    let r = 255, g = 255, b = 255;
    if (color.startsWith('#')) {
      let hex = color.slice(1);
      if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
      if (hex.length >= 6) {
        r = parseInt(hex.slice(0, 2), 16) || 0;
        g = parseInt(hex.slice(2, 4), 16) || 0;
        b = parseInt(hex.slice(4, 6), 16) || 0;
      }
    } else if (color.startsWith('rgb')) {
      const match = color.match(/\d+/g);
      if (match && match.length >= 3) {
        r = parseInt(match[0], 10);
        g = parseInt(match[1], 10);
        b = parseInt(match[2], 10);
      }
    }
    const linear = (channel) => {
      const srgb = channel / 255;
      return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  }

  _withAlpha(color, alpha = 1) {
    const a = clamp(Number(alpha) || 0, 0, 1);
    if (!color || typeof color !== 'string') return `rgba(14, 165, 233, ${a.toFixed(3)})`;
    const c = color.trim();
    if (c.startsWith('#')) {
      let hex = c.slice(1);
      if (hex.length === 3 || hex.length === 4) {
        hex = hex.slice(0, 3).split('').map((ch) => ch + ch).join('');
      }
      if (hex.length >= 6) {
        const aHex = Math.round(a * 255).toString(16).padStart(2, '0');
        return `#${hex.slice(0, 6)}${aHex}`;
      }
    }
    const rgbMatch = c.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i);
    if (rgbMatch) {
      return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${a.toFixed(3)})`;
    }
    const hslMatch = c.match(/^hsla?\(\s*([\d.]+(?:deg|rad|turn)?)\s*[,\s]\s*([\d.]+%)\s*[,\s]\s*([\d.]+%)/i);
    if (hslMatch) {
      return `hsla(${hslMatch[1]}, ${hslMatch[2]}, ${hslMatch[3]}, ${a.toFixed(3)})`;
    }
    if (typeof document !== 'undefined') {
      if (!this._colorProbeCtx) {
        const probe = document.createElement('canvas');
        probe.width = probe.height = 1;
        this._colorProbeCtx = probe.getContext('2d');
      }
      if (this._colorProbeCtx) {
        this._colorProbeCtx.fillStyle = '#000000';
        this._colorProbeCtx.fillStyle = c;
        const resolved = this._colorProbeCtx.fillStyle;
        if (resolved && resolved !== c) return this._withAlpha(resolved, a);
      }
    }
    return c;
  }

  _fbdCompLabel(rawLabel, fallback, comp) {
    const token = (rawLabel || '').split(/[\s=]/)[0].replace(/[^A-Za-z0-9çğıöşüÇĞİÖŞÜα-ωΑ-Ω_₀-₉]/g, '');
    const base = token || fallback;
    const subIdx = base.indexOf('_');
    if (subIdx !== -1) {
      const head = base.slice(0, subIdx) || fallback;
      const tail = base.slice(subIdx + 1).replace(/_/g, '');
      return tail ? `${head}_{${tail},${comp}}` : `${head}_${comp}`;
    }
    return `${base}_${comp}`;
  }

  _drawTextHalo(text, x, y, color, size = 10.5, align = 'center') {
    const ctx = this.ctx;
    const ins = this.insets || { top: 102, right: 344, bottom: 78, left: 20 };
    const textW = measureRichText(ctx, text, size, '700').width;
    const boxW = textW + 8;
    const boxH = size + 5;
    const cx = align === 'left' ? x + boxW * 0.5 : (align === 'right' ? x - boxW * 0.5 : x);
    const minCx = ins.left + boxW * 0.5 + 4;
    const maxCx = Math.max(minCx, this.width - ins.right - boxW * 0.5 - 4);
    const minCy = ins.top + boxH * 0.5 + 4;
    const maxCy = Math.max(minCy, this.height - ins.bottom - boxH * 0.5 - 4);
    let clampedCx = clamp(cx, minCx, maxCx);
    let clampedCy = clamp(y, minCy, maxCy);
    const obsList = this._obstacles || [];
    const hitsObs = (tx, ty) => obsList.some((o) => (
      Math.abs(tx - (o.x + o.w * 0.5)) < (boxW + o.w) * 0.5 + 3 &&
      Math.abs(ty - (o.y + o.h * 0.5)) < (boxH + o.h) * 0.5 + 3
    ));
    if (hitsObs(clampedCx, clampedCy)) {
      const stepY = boxH + 4;
      const stepX = boxW * 0.55 + 8;
      const tries = [[0, -stepY], [0, stepY], [stepX, 0], [-stepX, 0], [0, -stepY * 2], [0, stepY * 2]];
      for (const [ox, oy] of tries) {
        const tx = clamp(clampedCx + ox, minCx, maxCx);
        const ty = clamp(clampedCy + oy, minCy, maxCy);
        if (!hitsObs(tx, ty)) {
          clampedCx = tx;
          clampedCy = ty;
          break;
        }
      }
    }
    const drawX = align === 'left' ? clampedCx - boxW * 0.5 + 4 : (align === 'right' ? clampedCx + boxW * 0.5 - 4 : clampedCx);

    ctx.save();
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = this.isDark ? 'rgba(9, 13, 22, 0.82)' : 'rgba(255, 255, 255, 0.88)';
    this._roundRect(ctx, clampedCx - boxW * 0.5, clampedCy - boxH * 0.5, boxW, boxH, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    drawRichText(ctx, text, drawX, clampedCy, size, '700', align);
    ctx.restore();
    this.addObstacle(clampedCx - boxW * 0.5, clampedCy - boxH * 0.5, boxW, boxH);
  }

  _bindPointerEvents() {
    const safeCapture = (pointerId) => {
      try { this.canvas.setPointerCapture(pointerId); } catch (_) {}
    };
    const getPos = (e) => {
      if (typeof e.offsetX === 'number' && typeof e.offsetY === 'number' && e.target === this.canvas) {
        return { x: e.offsetX, y: e.offsetY };
      }
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      this.zoom = clamp(this.zoom * factor, 0.6, 2.5);
      if (typeof this.onZoomChange === 'function') this.onZoomChange(this.zoom);
    }, { passive: false });

    this.canvas.addEventListener('pointerdown', (e) => {
      const p = getPos(e);

      // 1. Check virtual ruler rotate/move
      if (this.showRuler) {
        const r = this.ruler;
        const { lenPx } = this._getRulerLayout();
        const dx = p.x - r.x;
        const dy = p.y - r.y;
        const lx = dx * Math.cos(-r.angleRad) - dy * Math.sin(-r.angleRad);
        const ly = dx * Math.sin(-r.angleRad) + dy * Math.cos(-r.angleRad);
        if (Math.hypot(lx - Math.max(8, lenPx - 14), ly - 21) <= 14) {
          this._toolDrag = { type: 'ruler-rotate' };
          safeCapture(e.pointerId);
          return;
        }
        if (lx >= -6 && lx <= lenPx + 6 && ly >= -6 && ly <= 48) {
          this._toolDrag = { type: 'ruler-move', offX: p.x - r.x, offY: p.y - r.y };
          safeCapture(e.pointerId);
          return;
        }
      }

      // 2. Check virtual protractor drag
      if (this.showProtractor) {
        const pr = this.protractor;
        if (Math.hypot(p.x - pr.x, p.y - pr.y) <= pr.radius) {
          this._toolDrag = { type: 'protractor-move', offX: p.x - pr.x, offY: p.y - pr.y };
          safeCapture(e.pointerId);
          return;
        }
      }

      // 3. Check simulation interactive drag & scrub handles (generous closest-match touch radius)
      let bestDown = null;
      let bestDownDist = Infinity;
      for (const h of this._handles) {
        const hx = Number.isFinite(h._drawX) ? h._drawX : h.x;
        const hy = Number.isFinite(h._drawY) ? h._drawY : h.y;
        const dist = Math.hypot(p.x - hx, p.y - hy);
        const hitR = Math.max(h.radius, 18) + 14;
        if (dist <= hitR && dist < bestDownDist) {
          bestDown = h;
          bestDownDist = dist;
        }
      }
      if (bestDown) {
        this._activeHandle = bestDown.id;
        this._handleDragLast = { x: p.x, y: p.y };
        this._scrubOrigin = { x: p.x, y: p.y, value: bestDown.getValue ? bestDown.getValue() : undefined };
        safeCapture(e.pointerId);
        this.canvas.style.cursor = bestDown.mode === 'scrub'
          ? (bestDown.axis === 'y' ? 'ns-resize' : 'ew-resize')
          : 'grabbing';
        return;
      }

      // 4. Empty canvas drag -> smooth pan
      this._panDrag = { startX: p.x, startY: p.y, origPanX: this.panX, origPanY: this.panY };
      safeCapture(e.pointerId);
      this.canvas.style.cursor = 'grabbing';
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const p = getPos(e);
      if (this._toolDrag) {
        if (this._toolDrag.type === 'ruler-move') {
          this.ruler.x = p.x - this._toolDrag.offX;
          this.ruler.y = p.y - this._toolDrag.offY;
        } else if (this._toolDrag.type === 'ruler-rotate') {
          this.ruler.angleRad = Math.atan2(p.y - this.ruler.y, p.x - this.ruler.x);
        } else if (this._toolDrag.type === 'protractor-move') {
          this.protractor.x = p.x - this._toolDrag.offX;
          this.protractor.y = p.y - this._toolDrag.offY;
        }
        return;
      }

      if (this._activeHandle) {
        const h = this._handles.find((item) => item.id === this._activeHandle);
        if (h) {
          if (h.mode === 'scrub' && typeof h.onScrub === 'function') {
            const origin = this._scrubOrigin || this._handleDragLast || p;
            const dx = p.x - origin.x;
            const dy = p.y - origin.y;
            this._handleDragLast = { x: p.x, y: p.y };
            const scrub = () => h.onScrub(dx, dy, this._scrubOrigin?.value);
            if (this.onHandleInput) this.onHandleInput(scrub);
            else scrub();
          } else if (typeof h.onDrag === 'function') {
            const w = this.toWorld(p.x, p.y);
            if (this.onHandleInput) this.onHandleInput(() => h.onDrag(w.x, w.y));
            else h.onDrag(w.x, w.y);
          }
        }
        return;
      }

      if (this._panDrag) {
        this.panX = this._panDrag.origPanX + (p.x - this._panDrag.startX);
        this.panY = this._panDrag.origPanY + (p.y - this._panDrag.startY);
        return;
      }

      let hitHandle = null;
      let bestHoverDist = Infinity;
      for (const h of this._handles) {
        const hx = Number.isFinite(h._drawX) ? h._drawX : h.x;
        const hy = Number.isFinite(h._drawY) ? h._drawY : h.y;
        const dist = Math.hypot(p.x - hx, p.y - hy);
        const hitR = Math.max(h.radius, 16) + 8;
        if (dist <= hitR && dist < bestHoverDist) {
          hitHandle = h;
          bestHoverDist = dist;
        }
      }
      this._hoverHandle = hitHandle ? hitHandle.id : null;
      this.canvas.style.cursor = hitHandle
        ? (hitHandle.mode === 'scrub' ? (hitHandle.axis === 'y' ? 'ns-resize' : 'ew-resize') : 'grab')
        : 'default';
    });

    const release = () => {
      const activeId = this._activeHandle;
      this._activeHandle = null;
      this._scrubOrigin = null;
      this._toolDrag = null;
      this._panDrag = null;
      this.canvas.style.cursor = this._hoverHandle ? 'grab' : 'default';
      if (activeId) {
        const h = this._handles.find((item) => item.id === activeId);
        if (h && typeof h.onRelease === 'function') {
          if (this.onHandleRelease) this.onHandleRelease(() => h.onRelease());
          else h.onRelease();
        }
      }
    };
    this.canvas.addEventListener('pointerup', release);
    this.canvas.addEventListener('pointercancel', release);
    this.canvas.addEventListener('lostpointercapture', release);
  }
}
