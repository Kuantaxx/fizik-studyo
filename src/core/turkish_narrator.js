/**
 * TYMM Fizik Stüdyo — Özellik #6: En Doğal Ücretsiz Türkçe Sesli Deney Rehberi
 * - Web Speech API (speechSynthesis) üzerinden en doğal Türkçe sesi otomatik seçer.
 * - Fizik metinlerini ve kazanım kodlarını doğal Türkçe okunuşa dönüştürür.
 * - TF-7 tasarım diline tam uyumlu kompakt yüzen sesli rehber çubuğu (#tf7NarratorBar).
 */

import { EKIN_GRADE_TIPS } from './ekin_tips.js';
import { AUDIO_REVISIONS } from './recorded_lessons.js';

const STYLE_ID = 'tf7-narrator-styles';
const RATES = [0.85, 1.0, 1.15];
function resolveStaticAudioDir(subdir) {
  try {
    const metaUrl = typeof import.meta !== 'undefined' && import.meta?.url ? import.meta.url : '';
    if (metaUrl) return new URL(`../../assets/audio/${subdir}/`, metaUrl);
    const base = (typeof document !== 'undefined' && document.baseURI) || (typeof window !== 'undefined' && window.location?.href) || 'http://localhost/';
    return new URL(`assets/audio/${subdir}/`, base);
  } catch (_) {
    return null;
  }
}

function recordingUrl(folder, slug) {
  const revision = AUDIO_REVISIONS[folder + '/' + slug];
  if (!revision) return null;
  const dir = resolveStaticAudioDir(folder);
  if (!dir) return null;
  const url = new URL(slug + '.mp3', dir);
  if (url.protocol !== 'file:') url.searchParams.set('v', revision);
  return url.href;
}

export function audioSlugForCode(code) {
  return String(code || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ş/g, 's').replace(/ş/g, 's')
    .replace(/Ğ/g, 'g').replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u').replace(/ü/g, 'u')
    .replace(/Ö/g, 'o').replace(/ö/g, 'o')
    .replace(/Ç/g, 'c').replace(/ç/g, 'c')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const ORDINAL_TR = {
  1: 'birinci',
  2: 'ikinci',
  3: 'üçüncü',
  4: 'dördüncü',
  5: 'beşinci',
  6: 'altıncı',
  7: 'yedinci',
  8: 'sekizinci',
  9: 'dokuzuncu',
  10: 'onuncu',
  11: 'on birinci',
  12: 'on ikinci',
  13: 'on üçüncü',
  14: 'on dördüncü',
  15: 'on beşinci',
  16: 'on altıncı',
  17: 'on yedinci',
  18: 'on sekizinci',
  19: 'on dokuzuncu',
  20: 'yirminci'
};

function toTurkishOrdinal(n) {
  const num = Number(n);
  if (ORDINAL_TR[num]) return ORDINAL_TR[num];
  return `${num}.`;
}

function capitalizeTr(str) {
  if (!str) return '';
  return str.charAt(0).toLocaleUpperCase('tr-TR') + str.slice(1);
}

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Türkçe sesleri doğal kalite puanına göre derecelendirir.
 */
export function scoreTurkishVoice(voice) {
  if (!voice) return -1;
  const lang = String(voice.lang || '').toLowerCase().replace('_', '-');
  const name = String(voice.name || '');
  const lower = name.toLowerCase();

  const isTrLang = lang === 'tr' || lang.startsWith('tr-');
  const isTrName = /türkçe|turkish|\bemel\b|\bahmet\b|\byelda\b|\bcem\b/i.test(name);
  if (!isTrLang && !isTrName) return -1;

  let score = 20;
  let tier = 'Standart';

  // 1. Microsoft Edge Neural / Online doğal Türkçe sesler (+100)
  if (
    /emel\s+online.*natural|ahmet\s+online.*natural/i.test(name) ||
    (/microsoft|edge/i.test(name) && /natural|online/i.test(name)) ||
    (/\bnatural\b/i.test(name) && /\bonline\b/i.test(name))
  ) {
    score = 100;
    if (/emel/i.test(name)) score += 6;
    else if (/ahmet/i.test(name)) score += 4;
    tier = 'Doğal Neural';
  } else if (/\bnatural\b|\bonline\b/i.test(name)) {
    score = 100;
    tier = 'Doğal Online';
  }
  // 2. Google Neural / Wavenet / Chrome Türkçe sesler (+80)
  else if (/google\s*türkçe|google\s*turkish|wavenet|\bneural\b/i.test(name)) {
    score = 80;
    if (/wavenet|neural/i.test(name)) score += 6;
    tier = 'Google Doğal';
  }
  // 3. macOS / iOS Gelişmiş Türkçe sesler (+60)
  else if (/\byelda\b|\bcem\b/i.test(name)) {
    score = 60;
    if (/premium/i.test(name)) score += 14;
    else if (/enhanced|gelişmiş/i.test(name)) score += 10;
    if (/yelda/i.test(name)) score += 2;
    tier = /premium|enhanced|gelişmiş/i.test(name) ? 'Gelişmiş' : 'Sistem';
  }
  // 4. Diğer tr-TR / tr sesleri (+20)
  else {
    score = 20;
    if (lang === 'tr-tr') score += 5;
    if (lower.includes('compact')) score -= 4;
    tier = 'Standart';
  }

  return { score, tier };
}

/**
 * Tüm Türkçe sesleri kalite puanına göre azalan sırada döndürür.
 */
export function rankTurkishVoices(voicesList) {
  const raw = Array.isArray(voicesList)
    ? voicesList
    : (typeof globalThis.speechSynthesis !== 'undefined' && typeof globalThis.speechSynthesis.getVoices === 'function'
      ? globalThis.speechSynthesis.getVoices()
      : []);

  const ranked = [];
  for (const voice of raw) {
    const res = scoreTurkishVoice(voice);
    if (res && typeof res === 'object' && res.score >= 0) {
      ranked.push({ voice, score: res.score, tier: res.tier });
    }
  }
  ranked.sort((a, b) => b.score - a.score || String(a.voice.name).localeCompare(String(b.voice.name), 'tr'));
  return ranked;
}

/**
 * En doğal ücretsiz Türkçe sesi döndürür (bulunamazsa null).
 */
export function pickBestTurkishVoice(voicesList) {
  const ranked = rankTurkishVoices(voicesList);
  return ranked.length ? ranked[0].voice : null;
}

/**
 * Fizik metinlerini, birimleri ve TYMM kazanım kodlarını doğal Türkçe okunuşa dönüştürür.
 */
export function toSpokenTurkish(text) {
  if (text == null) return '';
  let out = String(text);

  // TYMM kazanım kodları: FİZ.9.2.4 -> Dokuzuncu sınıf, ikinci ünite, dördüncü kazanım
  out = out.replace(/F[İI]Z\.(\d+)\.(\d+)\.(\d+)/gi, (_m, g, u, k) => {
    const grade = capitalizeTr(toTurkishOrdinal(g));
    const unit = toTurkishOrdinal(u);
    const item = toTurkishOrdinal(k);
    return `${grade} sınıf, ${unit} ünite, ${item} kazanım`;
  });

  // Bilimsel gösterim: ×10^ veya x10^
  out = out.replace(/[×x]\s*10\^/gi, ' çarpı on üzeri ');
  out = out.replace(/\b10\^/g, 'on üzeri ');

  // Birleşik fizik birimleri (uzundan kısaya)
  out = out.replace(/\bkg\s*\/\s*m[³3^]\b/gi, 'kilogram bölü metreküp');
  out = out.replace(/kg\/m³/gi, 'kilogram bölü metreküp');
  out = out.replace(/kg\/m\^3/gi, 'kilogram bölü metreküp');
  out = out.replace(/m\/s²/gi, 'metre bölü saniye kare');
  out = out.replace(/m\/s\^2/gi, 'metre bölü saniye kare');
  out = out.replace(/\bm\/s\b/gi, 'metre bölü saniye');
  out = out.replace(/\bkm\/sa\b/gi, 'kilometre bölü saat');
  out = out.replace(/W\/m²/gi, 'watt bölü metrekare');
  out = out.replace(/\bN\/m\b/g, 'newton bölü metre');
  out = out.replace(/°C/g, ' santigrat derece');
  out = out.replace(/[μµ]T\b/g, ' mikrotesla ');
  out = out.replace(/[μµ]N\b/g, ' mikronewton ');
  out = out.replace(/[μµ]A\b/g, ' mikroamper ');
  out = out.replace(/[μµ]C\b/g, ' mikrokulon ');
  out = out.replace(/[μµ]F\b/g, ' mikrofarad ');
  out = out.replace(/[μµ]V\b/g, ' mikrovolt ');
  out = out.replace(/[μµ]W\b/g, ' mikrowatt ');
  out = out.replace(/[μµ]m\b/g, ' mikrometre ');
  out = out.replace(/[μµ]s\b/g, ' mikrosaniye ');

  // Sayılardan sonra gelen birimleri aç, simge olarak kullanılan harfleri koru.
  const units = { kg: 'kilogram', g: 'gram', cm: 'santimetre', mm: 'milimetre', m: 'metre',
    nm: 'nanometre', N: 'newton', s: 'saniye', V: 'volt', W: 'vat', A: 'amper',
    lm: 'lümen', K: 'kelvin', Hz: 'hertz', MHz: 'megahertz' };
  out = out.replace(/(\d)\s*(kg|g|cm|mm|m|nm|N|s|V|W|A|lm|K|Hz|MHz)(?![\p{L}\d/])/gu,
    (_, digit, unit) => digit + ' ' + units[unit]);
  out = out.replace(/(metre|saniye|derece)[’'](den|dan|ye|ya|nin|nın|de|da|yi|yı)\b/gu, '$1$2');
  out = out.replace(/(\d)\.(?=\d)/g, '$1,').replace(/CO₂/g, 'karbondioksit');
  out = out.replace(/±/g, ' artı eksi ').replace(/−(?=\d)/g, ' eksi ');
  out = out.replace(/([₀-₉])/g, (_, digit) => ' ' + '₀₁₂₃₄₅₆₇₈₉'.indexOf(digit));
  out = out.replace(/→/g, ' ardından ').replace(/\b([A-Za-z])_([A-Za-zçğıöşü]+)/g, '$1 $2');
  // Matematik ve fizik sembolleri
  out = out.replace(/Ω/g, ' ohm ');
  out = out.replace(/Δ/g, 'delta ');
  out = out.replace(/λ/g, ' lambda ');
  out = out.replace(/[μµ]/g, ' mü ');
  out = out.replace(/θ/g, ' teta ');
  out = out.replace(/π/g, ' pi ');
  out = out.replace(/√/g, 'karekök ');
  out = out.replace(/·/g, ' çarpı ');
  out = out.replace(/≤/g, ' küçük eşit ');
  out = out.replace(/≥/g, ' büyük eşit ');
  out = out.replace(/≈/g, ' yaklaşık ');
  out = out.replace(/%(\d+(?:[.,]\d+)?)/g, 'yüzde $1');
  out = out.replace(/(\d+(?:[.,]\d+)?)\s*%/g, 'yüzde $1');
  out = out.replace(/²/g, ' kare');
  out = out.replace(/³/g, ' küp');
  out = out.replace(/°/g, ' derece');

  // Tipografi temizliği
  out = out.replace(/:\s*[–—](?=\s|$|[.,;])/g, ': ölçüm yok');
  out = out.replace(/[•|]/g, ', ');
  out = out.replace(/\s*[–—]\s*/g, ', ');
  out = out.replace(/^,\s*/, '');
  out = out.replace(/\s+([,.?!])/g, '$1').replace(/\s+/g, ' ').trim();
  return out;
}

// Prefer sentence boundaries. Keep a number and its following unit together.
export function splitIntoChunks(text, maxLen = 190) {
  const chunks = [];
  let rest = text.trim();
  while (rest.length > maxLen) {
    const head = rest.slice(0, maxLen + 1);
    let sentence = 0, clause = 0, word = 0;
    for (const match of head.matchAll(/\s+/g)) {
      const i = match.index;
      if (/\d/.test(head[i - 1])) continue;
      word = i;
      if (/[.!?]/.test(head[i - 1])) sentence = i;
      if (/[,;:]/.test(head[i - 1])) clause = i;
    }
    let cut = sentence || clause || word || head.lastIndexOf(' ');
    if (cut <= 0) cut = maxLen;
    if (/[\uD800-\uDBFF]/.test(rest[cut - 1])) cut--;
    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut).trimStart();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

export function recordingSlug(code) {
  const legacyCode = ({
    'FİZ.11.1.9-konik': 'FİZ.11.1.11-konik',
    'FİZ.11.1.9-silindir': 'FİZ.11.1.11-silindir',
    'FİZ.11.1.10-yatay': 'FİZ.11.1.11-yatay'
  })[code];
  return audioSlugForCode(legacyCode || code);
}

export function spokenGuideText(text) {
  return toSpokenTurkish(text)
    .replace(/^(9|10|11|12)\. sınıf/, (_, grade) => capitalizeTr(toTurkishOrdinal(grade)) + ' sınıf')
    .replace(/FİZ/g, 'Fiz').replace(/’/g, "'").replace(/\+/g, ' artı');
}

export function buildExperimentScript(sim) {
  if (!sim) return 'Şu anda aktif bir fizik deneyi seçili değil.';
  const parts = [];
  if (sim.title) parts.push(sim.title.replace(/[.?!]?$/, match => match || '.'));
  const introduction = sim.context || sim.desc || sim.purpose || sim.outcome || sim.summary;
  if (introduction) parts.push(introduction);
  const steps = (sim.steps || sim.instructions || sim.guide || []).filter(Boolean);
  parts.push(...steps);
  return parts.join(' ');
}

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    #tf7NarratorBar {
      position: fixed !important;
      left: calc((100vw - var(--inspector-w, 340px)) * 0.5) !important;
      top: calc(var(--live-header-height, var(--topbar-h, 52px)) + 8px) !important;
      bottom: auto !important;
      transform: translateX(-50%) !important;
      z-index: 1180 !important;
      display: none;
      flex-direction: column;
      gap: 8px;
      width: min(560px, calc(100vw - var(--inspector-w, 340px) - 84px));
      max-width: min(560px, calc(100vw - var(--inspector-w, 340px) - 84px));
      padding: 10px 14px;
      border-radius: var(--tf7-r, 6px);
      background: var(--tf7-panel, #1B1F25);
      border: 1px solid var(--tf7-seam-strong, rgba(148, 163, 184, 0.38));
      border-top: 3px solid var(--tf7-orange, #0F6B63);
      box-shadow: var(--tf7-elev-lg, 0 14px 36px rgba(2, 6, 23, 0.36));
      color: var(--tf7-ink, #f4f4f5);
      font-family: var(--tf7-sans, inherit);
      font-size: 12.5px;
      pointer-events: auto;
    }
    body.inspector-closed #tf7NarratorBar {
      left: 50% !important;
      width: min(560px, calc(100vw - 24px));
      max-width: calc(100vw - 24px);
    }
    @media (max-width: 900px) {
      #tf7NarratorBar {
        left: 50% !important;
        width: min(560px, calc(100vw - 24px));
        max-width: calc(100vw - 24px);
      }
    }
    .tf7-nar-caption {
      font-size: 12px;
      line-height: 1.4;
      color: var(--tf7-ink2, #cbd5e1);
      background: var(--tf7-panel2, rgba(30, 41, 59, 0.6));
      border: 1px solid var(--tf7-seam, rgba(148, 163, 184, 0.22));
      border-radius: var(--tf7-r, 4px);
      padding: 6px 9px;
      max-height: 54px;
      overflow-y: auto;
    }
    #tf7NarratorBar.is-open {
      display: flex;
    }
    .tf7-nar-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .tf7-nar-head {
      justify-content: space-between;
      border-bottom: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.2));
      padding-bottom: 6px;
    }
    .tf7-nar-brand {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-weight: 600;
      letter-spacing: 0.01em;
    }
    .tf7-nar-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--text-muted, #94a3b8);
      transition: background 0.2s ease, box-shadow 0.2s ease;
    }
    #tf7NarratorBar.is-speaking .tf7-nar-dot {
      background: var(--accent, #2dd4bf);
      box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent, #2dd4bf) 26%, transparent);
    }
    #tf7NarratorBar.is-paused .tf7-nar-dot {
      background: #f59e0b;
      box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.22);
    }
    .tf7-nar-status {
      font-size: 11.5px;
      color: var(--text-muted, #a1a1aa);
      margin-left: 4px;
      font-weight: 500;
    }
    .tf7-nar-btn {
      appearance: none;
      border: 1px solid var(--tf7-seam-strong, rgba(148, 163, 184, 0.28));
      background: var(--tf7-panel2, #22242b);
      color: var(--tf7-ink, #f4f4f5);
      border-radius: var(--tf7-r, 4px);
      padding: 6px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: border-color 0.15s ease, background 0.15s ease, transform 0.12s ease;
    }
    .tf7-nar-btn:hover {
      background: var(--tf7-hover, #2d333d);
      border-color: var(--tf7-orange, #0F6B63);
    }
    .tf7-nar-btn:active {
      transform: translateY(1px);
    }
    .tf7-nar-btn.primary {
      background: var(--tf7-orange-bg, #0F6B63);
      border-color: var(--tf7-orange, #0F6B63);
      color: #ffffff;
    }
    .tf7-nar-btn.is-active {
      border-color: var(--tf7-orange, #0F6B63);
      color: var(--tf7-orange, #0F6B63);
    }
    .tf7-nar-btn.icon-close {
      padding: 4px 8px;
      font-size: 15px;
      line-height: 1;
    }
    .tf7-nar-rates {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--tf7-seam-strong, rgba(148, 163, 184, 0.26));
      border-radius: var(--tf7-r, 4px);
      overflow: hidden;
      background: var(--tf7-panel2, #22242b);
    }
    .tf7-nar-rate {
      appearance: none;
      border: 0;
      background: transparent;
      color: var(--tf7-mut, #a1a1aa);
      padding: 5px 8px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .tf7-nar-rate.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
    }
    .tf7-nar-select {
      flex: 1 1 180px;
      min-width: 150px;
      max-width: 260px;
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.28));
      background: var(--bg-elevated, #22242b);
      color: var(--text-primary, #f4f4f5);
      border-radius: 9px;
      padding: 5px 8px;
      font-size: 11.5px;
      outline: none;
    }
    .tf7-nar-select:focus {
      border-color: var(--accent, #2dd4bf);
    }
  `;
  document.head.appendChild(style);
}

export function createTurkishNarratorController({
  stageRoot,
  getActiveSim,
  getSimState,
  onAnnounce,
  onStateChange,
  onPlaybackChange
} = {}) {
  const synth = typeof globalThis !== 'undefined' ? globalThis.speechSynthesis : null;
  let barEl = null;
  let isOpenState = false;
  let rate = 1.0;
  let rankedVoices = [];
  let selectedVoiceURI = '';
  let isSpeaking = false;
  let isPaused = false;
  let queue = [];
  let speakRunId = 0;
  let currentUtter = null;
  let speakTimer = null;
  let activeAudio = null;
  let cancelPlayback = null;
  let neuralVoiceMode = 'neural:tr-TR-EmelNeural';
  let liveNeuralEndpoint = null; // detected via /api/tts/health or local /health on open()
  let neuralProbeDone = false;
  let neuralProbePromise = null;

  async function probeLiveNeuralEndpoint() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
    if (neuralProbeDone) return liveNeuralEndpoint;
    if (neuralProbePromise) return neuralProbePromise;
    if (typeof fetch !== 'function') {
      neuralProbeDone = true;
      return null;
    }

    neuralProbePromise = (async () => {
      const loc = typeof window !== 'undefined' ? window.location : null;
      const isFileProto = loc?.protocol === 'file:';
      const isLocalhost = loc?.hostname === '127.0.0.1' || loc?.hostname === 'localhost';
      const candidates = [];

      if (!isFileProto) {
        candidates.push({ health: '/api/tts/health', tts: '/api/tts', sameOrigin: true });
      }
      if (isLocalhost) {
        candidates.push({ health: 'http://127.0.0.1:8787/health', tts: 'http://127.0.0.1:8787/tts', sameOrigin: false });
      }

      for (const cand of candidates) {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const t = setTimeout(() => ctrl?.abort(), 900);
        try {
          const r = await fetch(cand.health, { signal: ctrl?.signal });
          clearTimeout(t);
          if (!r.ok) continue;
          const ct = String(r.headers?.get('content-type') || '').toLowerCase();
          if (ct.includes('text/html')) continue;
          if (!ct.includes('application/json') && !ct.startsWith('audio/')) continue;
          if (ct.includes('application/json')) {
            const payload = await r.json().catch(() => null);
            if (!payload || payload.ok === false) continue;
          }
          liveNeuralEndpoint = cand.tts;
          break;
        } catch (_err) {
          clearTimeout(t);
        }
      }

      neuralProbeDone = true;
      neuralProbePromise = null;
      return liveNeuralEndpoint;
    })();

    return neuralProbePromise;
  }

  function setCaption(text) {
    if (!barEl) return;
    const cap = barEl.querySelector('[data-nar-caption]');
    if (cap) cap.textContent = text || '“Deneyi Anlat” veya “Ölçümleri Oku” düğmesine basarak dinleyebilirsiniz.';
  }

  function cleanupAudio() {
    cancelPlayback?.();
  }

  function announce(msg) {
    if (typeof onAnnounce === 'function') onAnnounce(msg);
  }

  function refreshVoices() {
    if (!synth || typeof synth.getVoices !== 'function') {
      rankedVoices = [];
      updateVoiceSelect();
      return;
    }
    rankedVoices = rankTurkishVoices(synth.getVoices());
    const stillExists = rankedVoices.some((r) => r.voice.voiceURI === selectedVoiceURI);
    if (!stillExists) {
      selectedVoiceURI = rankedVoices.length ? rankedVoices[0].voice.voiceURI : '';
    }
    updateVoiceSelect();
  }

  function getSelectedVoice() {
    if (!rankedVoices.length) return null;
    const hit = rankedVoices.find((r) => r.voice.voiceURI === selectedVoiceURI);
    return (hit || rankedVoices[0]).voice;
  }

  function setStatus(text, state = isSpeaking ? (isPaused ? 'paused' : 'playing') : 'error') {
    onPlaybackChange?.(state, activeAudio);
    if (!barEl) return;
    const statusEl = barEl.querySelector('[data-nar-status]');
    if (statusEl) statusEl.textContent = text;
    barEl.classList.toggle('is-speaking', isSpeaking && !isPaused);
    barEl.classList.toggle('is-paused', isSpeaking && isPaused);
    const pauseBtn = barEl.querySelector('[data-nar-pause]');
    if (pauseBtn) {
      pauseBtn.textContent = isPaused ? 'Devam' : 'Duraklat';
      pauseBtn.disabled = !isSpeaking;
    }
  }

  function updateVoiceSelect() {
    if (!barEl) return;
    const select = barEl.querySelector('[data-nar-voice]');
    if (!select) return;
    const neuralOpts = [
      { value: 'neural:tr-TR-EmelNeural', label: 'Ekin (Kadın)' },
      { value: 'neural:tr-TR-AhmetNeural', label: 'Ahmet (Erkek)' }
    ];
    const sysOpts = rankedVoices.map((item) => ({
      value: `sys:${item.voice.voiceURI}`,
      label: `Sistem · ${/\bemel(?:neural)?\b/i.test(item.voice.name) ? 'Ekin' : item.voice.name} (${item.tier})`
    }));
    const allOpts = [...neuralOpts, ...sysOpts];
    const current = neuralVoiceMode || 'neural:tr-TR-EmelNeural';
    select.innerHTML = allOpts
      .map((opt) => {
        const selected = opt.value === current ? ' selected' : '';
        return `<option value="${escapeHTML(opt.value)}"${selected}>${escapeHTML(opt.label)}</option>`;
      })
      .join('');
  }

  function stop(silent = false) {
    speakRunId += 1;
    if (speakTimer) {
      clearTimeout(speakTimer);
      speakTimer = null;
    }
    cleanupAudio();
    queue = [];
    currentUtter = null;
    isSpeaking = false;
    isPaused = false;
    if (synth && typeof synth.cancel === 'function') {
      try {
        synth.cancel();
      } catch (_err) {
        // Ignore browser speech synthesis cancel errors
      }
    }
    setStatus('Hazır', 'idle');
    if (!silent) {
      setCaption('Sesli rehber durduruldu.');
      announce('Sesli rehber durduruldu.');
    }
  }

  function playAudioUrl(url, runId, caption, statusLabel, onEnded) {
    return new Promise((resolve) => {
      if (runId !== speakRunId || typeof Audio === 'undefined') {
        resolve(false);
        return;
      }
      cleanupAudio();
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = url;
      audio.playbackRate = rate;
      activeAudio = audio;
      const current = () => runId === speakRunId && activeAudio === audio;
      const timer = setTimeout(failed, 14000);
      const release = () => {
        clearTimeout(timer);
        audio.onplaying = audio.onended = audio.onerror = null;
        if (activeAudio === audio) {
          activeAudio = null;
          cancelPlayback = null;
        }
        audio.pause();
        audio.removeAttribute?.('src');
        resolve(false);
      };
      cancelPlayback = release;
      function failed() {
        if (!current()) return;
        release();
        isSpeaking = isPaused = false;
        setStatus('Ses yüklenemedi');
      }
      const markPlaying = () => {
        if (!current()) return;
        clearTimeout(timer);
        isSpeaking = true;
        isPaused = false;
        setStatus(statusLabel);
        setCaption(caption);
        resolve(true);
      };
      audio.onplaying = markPlaying;
      audio.onended = () => {
        if (!current()) return;
        release();
        if (onEnded) {
          onEnded();
          return;
        }
        isSpeaking = isPaused = false;
        setStatus('Tamamlandı', 'ended');
      };
      audio.onerror = failed;
      try {
        audio.play()?.then(markPlaying, failed);
      } catch (_) {
        failed();
      }
    });
  }

  async function tryLocalNeuralServer(spokenText, runId) {
    const endpoint = liveNeuralEndpoint || await probeLiveNeuralEndpoint();
    if (!endpoint || runId !== speakRunId) return false;
    const voiceId = neuralVoiceMode.slice('neural:'.length);
    const label = voiceId.includes('Ahmet') ? 'Ahmet' : 'Ekin';
    const parts = splitIntoChunks(spokenText, 650);
    async function playPart(index) {
      if (runId !== speakRunId) return false;
      const query = `?voice=${encodeURIComponent(voiceId)}&text=${encodeURIComponent(parts[index])}`;
      const next = index + 1 < parts.length ? () => playPart(index + 1) : null;
      const started = await playAudioUrl(endpoint + query, runId, parts[index], label, next);
      if (runId !== speakRunId) return false;
      if (!started && index > 0) {
        return speakText(parts.slice(index).join(' '), 'Tarayıcı Sesi');
      }
      return started;
    }
    return parts.length > 0 && playPart(0);
  }

  function speakNext(runId, voiceFallbackIndex = 0) {
    if (runId !== speakRunId) return;
    if (!queue.length) {
      currentUtter = null;
      isSpeaking = false;
      isPaused = false;
      setStatus('Tamamlandı', 'ended');
      return;
    }
    const chunk = queue.shift();
    setCaption(chunk);
    const utter = new SpeechSynthesisUtterance(chunk);
    utter.lang = 'tr-TR';
    utter.rate = rate;
    utter.pitch = 1.0;
    utter.volume = 1.0;
    const voice = voiceFallbackIndex === 0
      ? getSelectedVoice()
      : (rankedVoices[voiceFallbackIndex]?.voice || null);
    if (voice) utter.voice = voice;
    currentUtter = utter;

    utter.onend = () => {
      if (runId !== speakRunId) return;
      speakNext(runId, 0);
    };
    utter.onerror = (ev) => {
      if (runId !== speakRunId) return;
      if (ev && (ev.error === 'interrupted' || ev.error === 'canceled')) {
        isSpeaking = isPaused = false;
        setStatus('Hazır', 'idle');
        return;
      }
      // Fallback to next available Turkish voice or system default if remote neural voice fails offline
      if (voiceFallbackIndex < rankedVoices.length) {
        queue.unshift(chunk);
        speakNext(runId, voiceFallbackIndex + 1);
        return;
      }
      isSpeaking = false;
      isPaused = false;
      setStatus(`Ses çalma hatası (${ev?.error || 'bilinmiyor'})`);
    };
    try {
      if (synth.paused) synth.resume();
      synth.speak(utter);
    } catch (_err) {
      isSpeaking = false;
      setStatus('Ses motoru başlatılamadı');
    }
  }

  function speakText(rawText, label = 'Okunuyor') {
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
      setStatus('Tarayıcı ses sentezini desteklemiyor');
      announce('Bu tarayıcı sesli okuma özelliğini desteklemiyor.');
      return false;
    }
    if (!rankedVoices.length) refreshVoices();
    const spoken = toSpokenTurkish(rawText);
    const chunks = splitIntoChunks(spoken);
    if (!chunks.length) {
      setStatus('Okunacak metin yok');
      return false;
    }
    const wasBusy = Boolean(synth.speaking || synth.pending || isSpeaking);
    stop(true);
    const runId = ++speakRunId;
    queue = chunks;
    isSpeaking = true;
    isPaused = false;
    setStatus(label);
    setCaption(chunks[0]);
    if (wasBusy) {
      // Chrome/Safari drop synchronous speak() right after cancel(); yield 80ms cleanly.
      speakTimer = setTimeout(() => {
        speakTimer = null;
        speakNext(runId, 0);
      }, 80);
    } else {
      speakNext(runId, 0);
    }
    return true;
  }

  function buildMetricsScript() {
    const sim = getActiveSim?.();
    const state = getSimState?.();
    if (!sim || typeof sim.measure !== 'function') {
      return 'Aktif deney için okunabilir canlı ölçüm bulunamadı.';
    }
    let measured = null;
    try {
      measured = sim.measure(state || {});
    } catch (_err) {
      measured = null;
    }
    const metrics = Array.isArray(measured?.metrics) ? measured.metrics : [];
    if (!metrics.length) {
      return 'Henüz okunacak canlı ölçüm değeri oluşmadı.';
    }
    const items = metrics
      .filter((m) => m && m.label != null && m.value !== undefined && m.value !== null)
      .map((m) => {
        const unitStr = m.unit ? ` ${m.unit}` : '';
        return `${m.label}: ${m.value}${unitStr}`;
      });
    if (!items.length) return 'Canlı ölçüm listesi boş.';
    return `Canlı ölçümler. ${items.join('. ')}.`;
  }

  // Read the current home guide without opening the experiment toolbar.
  async function narrateGuide(text, key) {
    stop(true);
    const runId = speakRunId;
    setStatus('Ses yükleniyor...', 'loading');
    const spoken = spokenGuideText(text);
    const local = EKIN_GRADE_TIPS[key]?.text === text && recordingUrl('ekin', key);
    if (local) {
      const played = await playAudioUrl(local, runId, spoken, 'Ekin');
      if (played || runId !== speakRunId) return;
    }
    const streamed = await tryLocalNeuralServer(spoken, runId);
    if (!streamed && runId === speakRunId) speakText(spoken);
  }

  async function narrateExperiment() {
    ensureBar();
    open();
    return narratePreview(getActiveSim?.());
  }

  // The catalogue uses the same lesson without opening the experiment toolbar.
  async function narratePreview(sim) {
    const script = buildExperimentScript(sim);
    const spoken = toSpokenTurkish(script);
    const useSystemOnly = neuralVoiceMode.startsWith('sys:');

    if (!useSystemOnly && sim?.code) {
      stop(true);
      const runId = ++speakRunId;
      isSpeaking = true;
      setStatus('Ses yükleniyor...', 'loading');
      setCaption(spoken);
      // 1) Pre-generated offline MP3 (EmelNeural or AhmetNeural)
      const slug = recordingSlug(sim.code);
      const voice = neuralVoiceMode.includes('Ahmet') ? 'tr-ahmet' : 'tr';
      const mp3Url = recordingUrl(voice, slug);
      if (mp3Url) {
        const label = neuralVoiceMode.includes('Ahmet') ? 'Ahmet' : 'Ekin';
        const played = await playAudioUrl(mp3Url, runId, spoken, label);
        if (runId !== speakRunId) return false;
        if (played) {
          announce('Deney sesli olarak anlatılıyor.');
          return true;
        }
      }
      // 2) Live local TTS server (EmelNeural / AhmetNeural)
      const streamed = await tryLocalNeuralServer(spoken, runId);
      if (runId !== speakRunId) return false;
      if (streamed) {
        announce('Deney sesli olarak anlatılıyor.');
        return true;
      }
    }
    // 3) Browser speechSynthesis fallback
    if (!useSystemOnly) isSpeaking = false;
    const ok = speakText(script, 'Tarayıcı Sesi');
    if (ok) announce('Deney sesli rehberi başlatıldı.');
    return ok;
  }

  async function narrateMetrics() {
    ensureBar();
    open();
    const script = buildMetricsScript();
    const spoken = toSpokenTurkish(script);
    const useSystemOnly = neuralVoiceMode.startsWith('sys:');

    if (useSystemOnly || !liveNeuralEndpoint) {
      const ok = speakText(script, 'Tarayıcı Sesi');
      if (ok) announce('Canlı ölçümler okunuyor.');
      return ok;
    }

    stop(true);
    const runId = ++speakRunId;
    isSpeaking = true;
    setStatus('Ses hazırlanıyor...');
    setCaption(spoken);
    const streamed = await tryLocalNeuralServer(spoken, runId);
    if (runId !== speakRunId) return false;
    if (streamed) {
      announce('Canlı ölçümler okunuyor.');
      return true;
    }
    const ok = speakText(script, 'Tarayıcı Sesi');
    if (ok) announce('Canlı ölçümler okunuyor.');
    return ok;
  }

  function togglePause() {
    if (!isSpeaking) return;
    if (activeAudio) {
      if (isPaused) {
        const audio = activeAudio;
        audio.play().catch(() => {
          if (activeAudio === audio && !isPaused) audio.onerror?.();
        });
        isPaused = false;
        setStatus('Devam ediyor');
      } else {
        activeAudio.pause();
        isPaused = true;
        setStatus('Duraklatıldı');
      }
      return;
    }
    if (!synth) return;
    if (isPaused) {
      synth.resume();
      isPaused = false;
      setStatus('Devam ediliyor...');
      announce('Sesli rehber devam ediyor.');
    } else {
      synth.pause();
      isPaused = true;
      setStatus('Duraklatıldı');
      announce('Sesli rehber duraklatıldı.');
    }
  }

  function setRate(nextRate) {
    const parsed = Number(nextRate);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    rate = parsed;
    if (activeAudio) activeAudio.playbackRate = rate;
    if (barEl) {
      barEl.querySelectorAll('[data-nar-rate]').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.getAttribute('data-nar-rate')) === rate);
      });
    }
    announce(`Okuma hızı ${rate}x olarak ayarlandı.`);
  }

  function setVoiceByURI(uri) {
    selectedVoiceURI = String(uri || '');
    updateVoiceSelect();
  }

  function ensureBar() {
    if (barEl || typeof document === 'undefined') return barEl;
    injectStyles();
    const host = stageRoot || document.body;
    barEl = document.createElement('section');
    barEl.id = 'tf7NarratorBar';
    barEl.setAttribute('role', 'region');
    barEl.setAttribute('aria-label', 'Türkçe Sesli Deney Rehberi');

    const rateButtons = RATES.map((r) => {
      const label = `${r.toFixed(r === 1 ? 1 : 2)}x`;
      return `<button type="button" class="tf7-nar-rate${r === rate ? ' active' : ''}" data-nar-rate="${r}">${label}</button>`;
    }).join('');

    barEl.innerHTML = `
      <div class="tf7-nar-row tf7-nar-head">
        <div class="tf7-nar-brand">
          <span class="tf7-nar-dot" aria-hidden="true"></span>
          <span>Sesli Deney Rehberi</span>
          <span class="tf7-nar-status" data-nar-status>Hazır</span>
        </div>
        <button type="button" class="tf7-nar-btn icon-close" data-nar-close aria-label="Sesli rehberi kapat" title="Kapat">×</button>
      </div>
      <div class="tf7-nar-row">
        <button type="button" class="tf7-nar-btn primary" data-nar-exp>Deneyi Anlat</button>
        <button type="button" class="tf7-nar-btn" data-nar-metrics>Ölçümleri Oku</button>
        <button type="button" class="tf7-nar-btn" data-nar-pause disabled>Duraklat</button>
        <button type="button" class="tf7-nar-btn" data-nar-stop>Durdur</button>
        <div class="tf7-nar-rates" role="group" aria-label="Okuma hızı">
          ${rateButtons}
        </div>
        <select class="tf7-nar-select" data-nar-voice aria-label="Türkçe ses seçimi"></select>
      </div>
      <div class="tf7-nar-caption" data-nar-caption>Deney adımlarını ve canlı ölçümleri dinlemek için “Deneyi Anlat” veya “Ölçümleri Oku” düğmesine basın.</div>
    `;

    barEl.querySelector('[data-nar-exp]')?.addEventListener('click', narrateExperiment);
    barEl.querySelector('[data-nar-metrics]')?.addEventListener('click', narrateMetrics);
    barEl.querySelector('[data-nar-pause]')?.addEventListener('click', togglePause);
    barEl.querySelector('[data-nar-stop]')?.addEventListener('click', () => stop(false));
    barEl.querySelector('[data-nar-close]')?.addEventListener('click', close);
    barEl.querySelectorAll('[data-nar-rate]').forEach((btn) => {
      btn.addEventListener('click', () => setRate(btn.getAttribute('data-nar-rate')));
    });
    barEl.querySelector('[data-nar-voice]')?.addEventListener('change', (ev) => {
      neuralVoiceMode = ev.target.value || 'neural:tr-TR-EmelNeural';
      if (neuralVoiceMode.startsWith('sys:')) {
        selectedVoiceURI = neuralVoiceMode.slice('sys:'.length);
      }
      announce(`Ses motoru değiştirildi.`);
    });

    (document.body || host).appendChild(barEl);
    refreshVoices();
    return barEl;
  }

  function open() {
    ensureBar();
    isOpenState = true;
    if (barEl) barEl.classList.add('is-open');
    refreshVoices();
    onStateChange?.(true);
  }

  function close() {
    stop(true);
    isOpenState = false;
    if (barEl) barEl.classList.remove('is-open');
    onStateChange?.(false);
  }

  function toggle() {
    if (isOpenState) close();
    else open();
  }

  function isOpen() {
    return isOpenState;
  }

  function handleVoicesChanged() {
    refreshVoices();
  }

  if (synth && typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', handleVoicesChanged);
  }
  refreshVoices();

  function destroy() {
    stop(true);
    if (synth && typeof synth.removeEventListener === 'function') {
      synth.removeEventListener('voiceschanged', handleVoicesChanged);
    }
    if (barEl) {
      barEl.remove();
      barEl = null;
    }
    const wasOpen = isOpenState;
    isOpenState = false;
    if (wasOpen) onStateChange?.(false);
  }

  return {
    open,
    close,
    toggle,
    isOpen,
    narrateGuide,
    narratePreview,
    narrateExperiment,
    narrateMetrics,
    togglePause,
    stop,
    setRate,
    setVoiceByURI,
    getRankedVoices: () => rankedVoices.slice(),
    destroy
  };
}
