/**
 * FİZ — TYMM Fizik Laboratuvarı Maskot Tasarım Sistemi (Tek Doğruluk Kaynağı)
 *
 * Mizan Galerisi renk diliyle (mat fildişi seramik #F2F0E8, eloksallı petrol
 * yeşili taç #0F6B63, fırçalanmış kumpas pirinci #D8AD55, füme safir vizör
 * #071015 ve optik sinyal turkuazı #4CE0D6) Ekin portresine uyumlu tek silüet.
 *
 * Tüm SVG üreticileri benzersiz `uid` ön ekiyle isimlendirilmiş `<defs>`
 * kimlikleri üretir; aynı belgede birden fazla örnek çakışmadan çalışır.
 */

export const FIZ_DESIGN_TOKENS = Object.freeze({
  ceramicLight: '#FAF9F4',
  ceramicBase: '#F2F0E8',
  ceramicMid: '#DCD7C9',
  ceramicShade: '#A9A393',
  ceramicEdge: '#12201D',
  crownHighlight: '#2F948B',
  crownBase: '#0F6B63',
  crownDeep: '#083A36',
  crownRecess: '#031B19',
  brassHighlight: '#FAF0D2',
  brassBase: '#D8AD55',
  brassMid: '#A98336',
  brassDeep: '#4E3910',
  visorTop: '#162730',
  visorCore: '#071015',
  visorDeep: '#03070A',
  graphiteLight: '#43515C',
  graphiteBase: '#222B33',
  graphiteDeep: '#0B1015',
  signalCore: '#D6FFFA',
  signalBase: '#4CE0D6',
  signalDeep: '#14B8A6',
  holoCore: '#ECFEFF',
  holoLight: '#67E8F9',
  holoMid: '#22D3EE',
  holoDeep: '#0891B2',
  holoShadow: '#042630',
});

let autoUidCounter = 0;

function sanitizeUid(uid) {
  const raw = uid ? String(uid) : `auto${++autoUidCounter}`;
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}

/**
 * Matematiksel perspektif kısalmalı pirinç kumpas (verniye) yaka çizgileri.
 */
function buildVernierTicks({ strokeMajor, strokeMinor, opacityMajor, opacityMinor }) {
  const parts = [];
  for (let deg = -74; deg <= 74; deg += 4) {
    const rad = (deg * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    const x = (120 + 62.6 * sinA).toFixed(2);
    const yBottom = (158.1 + 5.7 * cosA).toFixed(2);
    const isMajor = deg % 16 === 0;
    const isMid = !isMajor && deg % 8 === 0;
    const len = isMajor ? 5.2 : isMid ? 3.5 : 2.1;
    const yTop = (Number(yBottom) - len).toFixed(2);
    const fade = (0.35 + 0.65 * cosA).toFixed(2);
    const stroke = isMajor ? strokeMajor : strokeMinor;
    const opacity = (Number(fade) * (isMajor ? opacityMajor : opacityMinor)).toFixed(2);
    const width = isMajor ? '0.85' : '0.58';
    parts.push(`<line x1="${x}" y1="${yTop}" x2="${x}" y2="${yBottom}" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round"/>`);
  }
  return parts.join('');
}

/**
 * Taç kubbesindeki radyal akustik havalandırma yarıkları.
 */
function buildCrownLouvers(fillColor, rimColor, rimOpacity) {
  const slots = [-34, -25.5, -17, -8.5, 0, 8.5, 17, 25.5, 34];
  return slots.map((deg) => {
    const rad = (deg * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    const xTop = (120 + 27.5 * sinA).toFixed(2);
    const xBot = (120 + 31.8 * sinA).toFixed(2);
    const yTop = (35.1 + (1 - cosA) * 5.2).toFixed(2);
    const yBot = (41.6 + (1 - cosA) * 4.4).toFixed(2);
    const w = (2.15 * (0.62 + 0.38 * cosA)).toFixed(2);
    return `<path d="M${xTop} ${yTop}L${xBot} ${yBot}" stroke="${fillColor}" stroke-width="${w}" stroke-linecap="round"/><path d="M${xTop} ${yTop}L${xBot} ${yBot}" stroke="${rimColor}" stroke-opacity="${(rimOpacity * cosA).toFixed(2)}" stroke-width="0.55" stroke-linecap="round" transform="translate(0.55,0)"/>`;
  }).join('');
}

/**
 * Kulak kadranlarındaki yatay tırtıklı (knurling) metal oluklar.
 */
function buildEarKnurling(x, yStart, width, count, step, color, opacity) {
  const lines = [];
  for (let i = 0; i < count; i++) {
    const y = (yStart + i * step).toFixed(1);
    const t = i / (count - 1);
    const edgeFade = Math.sin(t * Math.PI);
    const op = (opacity * (0.35 + 0.65 * edgeFade)).toFixed(2);
    lines.push(`<line x1="${x}" y1="${y}" x2="${(x + width).toFixed(1)}" y2="${y}" stroke="${color}" stroke-opacity="${op}" stroke-width="0.72"/>`);
  }
  return lines.join('');
}

/**
 * Vizör içi anlamsal duygu/durum ifadeleri.
 * @param {'idle'|'observing'|'active'|'guiding'} mood
 */
function buildFaceExpression(mood, { eyeGradId, glowId, smileGlow, smileCore, scanPatternId, animateClass }) {
  const eyeCls = animateClass ? ' class="fiz-eyes"' : '';
  const auraOpacity = mood === 'active' ? '0.32' : '0.24';

  let leftEye;
  let rightEye;
  let smilePath;

  if (mood === 'active') {
    leftEye = `
      <ellipse cx="94" cy="103" rx="13" ry="11" fill="url(#${glowId})" opacity="${auraOpacity}"/>
      <path d="M86 105.5C88.8 95.8 99.2 95.8 102 105.5" stroke="url(#${eyeGradId})" stroke-width="6.6" stroke-linecap="round" fill="none"/>
      <path d="M87.6 104.2C90.1 97.6 97.9 97.6 100.4 104.2" stroke="${smileCore}" stroke-opacity="0.52" stroke-width="2" stroke-linecap="round" fill="none"/>`;
    rightEye = `
      <ellipse cx="146" cy="103" rx="13" ry="11" fill="url(#${glowId})" opacity="${auraOpacity}"/>
      <path d="M138 105.5C140.8 95.8 151.2 95.8 154 105.5" stroke="url(#${eyeGradId})" stroke-width="6.6" stroke-linecap="round" fill="none"/>
      <path d="M139.6 104.2C142.1 97.6 149.9 97.6 152.4 104.2" stroke="${smileCore}" stroke-opacity="0.52" stroke-width="2" stroke-linecap="round" fill="none"/>`;
    smilePath = 'M107.8 118.8Q120 128.6 132.2 118.8';
  } else if (mood === 'observing') {
    leftEye = `
      <ellipse cx="94.5" cy="102" rx="12.5" ry="14.5" fill="url(#${glowId})" opacity="${auraOpacity}"/>
      <rect x="87.2" y="93" width="14.6" height="17.6" rx="7.3" fill="url(#${eyeGradId})"/>
      <rect x="87.2" y="93" width="14.6" height="17.6" rx="7.3" fill="url(#${scanPatternId})"/>
      <ellipse cx="91.8" cy="97.8" rx="2.1" ry="2.8" fill="#FFFFFF" fill-opacity="0.46"/>`;
    rightEye = `
      <ellipse cx="145.5" cy="102" rx="12.5" ry="14.5" fill="url(#${glowId})" opacity="${auraOpacity}"/>
      <rect x="138.2" y="93" width="14.6" height="17.6" rx="7.3" fill="url(#${eyeGradId})"/>
      <rect x="138.2" y="93" width="14.6" height="17.6" rx="7.3" fill="url(#${scanPatternId})"/>
      <ellipse cx="142.8" cy="97.8" rx="2.1" ry="2.8" fill="#FFFFFF" fill-opacity="0.46"/>`;
    smilePath = 'M111.2 121.2Q120 125.2 128.8 121.2';
  } else if (mood === 'guiding') {
    leftEye = `
      <ellipse cx="93.8" cy="102.5" rx="13.5" ry="17" fill="url(#${glowId})" opacity="0.28"/>
      <rect x="85.8" y="90.8" width="16" height="23.2" rx="8" fill="url(#${eyeGradId})"/>
      <rect x="85.8" y="90.8" width="16" height="23.2" rx="8" fill="url(#${scanPatternId})"/>
      <ellipse cx="90.9" cy="96.8" rx="2.4" ry="3.4" fill="#FFFFFF" fill-opacity="0.48"/>`;
    rightEye = `
      <ellipse cx="146.2" cy="102.5" rx="13.5" ry="17" fill="url(#${glowId})" opacity="0.28"/>
      <rect x="138.2" y="90.8" width="16" height="23.2" rx="8" fill="url(#${eyeGradId})"/>
      <rect x="138.2" y="90.8" width="16" height="23.2" rx="8" fill="url(#${scanPatternId})"/>
      <ellipse cx="143.3" cy="96.8" rx="2.4" ry="3.4" fill="#FFFFFF" fill-opacity="0.48"/>`;
    smilePath = 'M108.5 119.5Q120 127.6 131.5 119.5';
  } else {
    leftEye = `
      <ellipse cx="94" cy="103" rx="13" ry="16.5" fill="url(#${glowId})" opacity="${auraOpacity}"/>
      <rect x="86.5" y="91.8" width="15" height="22" rx="7.5" fill="url(#${eyeGradId})"/>
      <rect x="86.5" y="91.8" width="15" height="22" rx="7.5" fill="url(#${scanPatternId})"/>
      <ellipse cx="91.3" cy="97.4" rx="2.1" ry="3" fill="#FFFFFF" fill-opacity="0.42"/>`;
    rightEye = `
      <ellipse cx="146" cy="103" rx="13" ry="16.5" fill="url(#${glowId})" opacity="${auraOpacity}"/>
      <rect x="138.5" y="91.8" width="15" height="22" rx="7.5" fill="url(#${eyeGradId})"/>
      <rect x="138.5" y="91.8" width="15" height="22" rx="7.5" fill="url(#${scanPatternId})"/>
      <ellipse cx="143.3" cy="97.4" rx="2.1" ry="3" fill="#FFFFFF" fill-opacity="0.42"/>`;
    smilePath = 'M109.2 120.2Q120 127.4 130.8 120.2';
  }

  return `
    <g id="${eyeGradId}-face"${eyeCls}>
      ${leftEye}
      ${rightEye}
    </g>
    <g id="${eyeGradId}-smile">
      <path d="${smilePath}" stroke="${smileGlow}" stroke-opacity="0.34" stroke-width="6.2" stroke-linecap="round" fill="none"/>
      <path d="${smilePath}" stroke="${smileCore}" stroke-width="2.65" stroke-linecap="round" fill="none"/>
    </g>`;
}

/**
 * Göğüs telemetri yuvası için sönümlü harmonik dalga paketi.
 */
function getTelemetryWavePath(mood) {
  if (mood === 'active') {
    return 'M91.5 187.5C94.5 187.5 96.2 183 98.8 183C101.6 183 103.5 194.2 106.5 194.2C109.6 194.2 112 178.4 115.2 178.4C118.4 178.4 120.8 196.4 124 196.4C127.2 196.4 129.4 182.2 132.2 182.2C134.8 182.2 136.4 187.5 139.5 187.5';
  }
  if (mood === 'observing') {
    return 'M91.5 187.5C95 182.2 98.5 182.2 102 187.5C105.5 192.8 109 192.8 112.5 187.5C116 182.2 119.5 182.2 123 187.5C126.5 192.8 130 192.8 133.5 187.5C135.8 184 137.8 185 139.5 187.5';
  }
  return 'M91.5 187.5C94.8 187.5 96.8 184 99.6 184C102.6 184 104.8 193.8 108 193.8C111.2 193.8 113.8 179.8 117.2 179.8C120.6 179.8 123 194.6 126.2 194.6C129.2 194.6 131.2 183.8 134 183.8C136.4 183.8 137.8 187.5 139.8 187.5';
}

/**
 * Ana tam boy stüdyo maskotu (viewBox 240×310).
 * Açık Müze Taşı ve koyu Derin Rasathane yüzeylerinde net fiziksel kenar
 * kontrastı veren ince temas çizgisi ve üç noktalı seramik/pirinç gölgeleme.
 */
export function makeFizFullSvg(uid = 'hero', {
  mood = 'idle',
  width = 132,
  height = 170,
  decorative = false,
  animated = true,
  className = '',
  standalone = false,
} = {}) {
  if (!standalone) {
    const clsImg = ['fiz-svg', 'fiz-full-svg', 'fiz-full-img', `is-mood-${mood}`, animated ? 'is-animated' : '', className].filter(Boolean).join(' ');
    const altAttr = decorative ? 'alt="" aria-hidden="true"' : 'alt="FİZ — Deney Robotu"';
    return `<img class="${clsImg}" src="assets/fiz-question.webp" width="${width}" height="${height}" ${altAttr} decoding="async" style="width:${width}px;height:${height}px;object-fit:contain;display:block;" />`;
  }
  const id = sanitizeUid(uid);
  const xmlns = standalone ? ' xmlns="http://www.w3.org/2000/svg"' : '';
  const a11y = decorative
    ? 'aria-hidden="true"'
    : 'role="img" aria-label="FİZ — Deney Robotu"';
  const cls = ['fiz-svg', 'fiz-full-svg', `is-mood-${mood}`, className].filter(Boolean).join(' ');
  const wave = getTelemetryWavePath(mood);
  const vernier = buildVernierTicks({
    strokeMajor: '#3E2B09',
    strokeMinor: '#5E4414',
    opacityMajor: 0.72,
    opacityMinor: 0.42,
  });
  const louvers = buildCrownLouvers('#041E1C', '#7EE8DE', 0.34);
  const earKnurlL = buildEarKnurling(40.1, 88.2, 6.2, 13, 2.4, '#47330E', 0.62);
  const earKnurlR = buildEarKnurling(193.7, 88.2, 6.2, 13, 2.4, '#3D2B0B', 0.68);
  const rightArmTransform = mood === 'active'
    ? ' transform="rotate(-8 180 173)"'
    : (mood === 'guiding' ? ' transform="rotate(-12 180 173)"' : '');
  const leftArmTransform = mood === 'active'
    ? ' transform="rotate(5 60 173)"'
    : (mood === 'guiding' ? ' transform="rotate(2.5 60 173)"' : '');
  const rivetCore = mood === 'active' ? '#FFF8DB' : '#F3DD9F';
  const rivetHalo = mood === 'active'
    ? `<circle cx="146.4" cy="187.5" r="5" fill="#D8AD55" fill-opacity="0.34"/>`
    : '';
  const bodyCls = animated ? ' class="fiz-chassis"' : '';
  const ringCls = animated ? ' class="fiz-lev-ring"' : '';
  const shadowCls = animated ? ' class="fiz-floor-cast"' : '';
  const waveCls = animated ? ' class="fiz-wave-trace"' : '';

  const face = buildFaceExpression(mood, {
    eyeGradId: `${id}-eye`,
    glowId: `${id}-eyeGlow`,
    smileGlow: '#4CE0D6',
    smileCore: '#B8FFF8',
    scanPatternId: `${id}-oledScan`,
    animateClass: animated,
  });

  return `<svg${xmlns} class="${cls}" data-fiz-mood="${mood}" viewBox="0 0 240 310" width="${width}" height="${height}" fill="none" ${a11y}>
  <defs>
    <linearGradient id="${id}-cerHead" x1="51" y1="88" x2="189" y2="96" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#B7B1A2"/>
      <stop offset="14%" stop-color="#E4DFD2"/>
      <stop offset="34%" stop-color="#FAF9F4"/>
      <stop offset="62%" stop-color="#EFECE3"/>
      <stop offset="84%" stop-color="#CCC6B7"/>
      <stop offset="100%" stop-color="#9A9486"/>
    </linearGradient>
    <radialGradient id="${id}-cerDomeKey" cx="38%" cy="22%" r="54%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.62"/>
      <stop offset="52%" stop-color="#FAF9F4" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#FAF9F4" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-cerHeadShade" x1="120" y1="34" x2="120" y2="152" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.12"/>
      <stop offset="68%" stop-color="#1E2826" stop-opacity="0"/>
      <stop offset="92%" stop-color="#363229" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#6B5220" stop-opacity="0.28"/>
    </linearGradient>
    <linearGradient id="${id}-cerTorso" x1="56" y1="186" x2="184" y2="194" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#AAA494"/>
      <stop offset="15%" stop-color="#DED9CB"/>
      <stop offset="36%" stop-color="#F8F7F1"/>
      <stop offset="65%" stop-color="#EAE6DA"/>
      <stop offset="86%" stop-color="#C4BEB0"/>
      <stop offset="100%" stop-color="#938D7F"/>
    </linearGradient>
    <linearGradient id="${id}-torsoAO" x1="120" y1="154" x2="120" y2="177" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1A150A" stop-opacity="0.34"/>
      <stop offset="48%" stop-color="#1A150A" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#1A150A" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${id}-torsoKey" cx="35%" cy="32%" r="48%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.46"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-crown" x1="74" y1="33" x2="166" y2="57" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#093B37"/>
      <stop offset="28%" stop-color="#167B72"/>
      <stop offset="48%" stop-color="#339A91"/>
      <stop offset="72%" stop-color="#0F6B63"/>
      <stop offset="100%" stop-color="#062B28"/>
    </linearGradient>
    <linearGradient id="${id}-crownTopRim" x1="120" y1="33" x2="120" y2="50" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#9DF0E7" stop-opacity="0.36"/>
      <stop offset="100%" stop-color="#072E2B" stop-opacity="0.12"/>
    </linearGradient>
    <linearGradient id="${id}-brassNeck" x1="68" y1="146" x2="172" y2="146" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3D2B0B"/>
      <stop offset="20%" stop-color="#9B7731"/>
      <stop offset="42%" stop-color="#EEDBA6"/>
      <stop offset="68%" stop-color="#A88236"/>
      <stop offset="88%" stop-color="#654A18"/>
      <stop offset="100%" stop-color="#352509"/>
    </linearGradient>
    <linearGradient id="${id}-brassCollar" x1="54" y1="156" x2="186" y2="156" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#533D12"/>
      <stop offset="14%" stop-color="#B68F41"/>
      <stop offset="30%" stop-color="#F2E1B2"/>
      <stop offset="44%" stop-color="#FCF3D8"/>
      <stop offset="64%" stop-color="#D2A751"/>
      <stop offset="84%" stop-color="#8B6926"/>
      <stop offset="100%" stop-color="#45320E"/>
    </linearGradient>
    <linearGradient id="${id}-brassLip" x1="54" y1="151" x2="186" y2="151" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#7B5D22"/>
      <stop offset="32%" stop-color="#FFF7DF"/>
      <stop offset="56%" stop-color="#E5C47B"/>
      <stop offset="100%" stop-color="#684D19"/>
    </linearGradient>
    <linearGradient id="${id}-earL" x1="40" y1="86" x2="40" y2="120" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#7D5E22"/>
      <stop offset="22%" stop-color="#F5E5B8"/>
      <stop offset="46%" stop-color="#D8AD55"/>
      <stop offset="78%" stop-color="#9B762D"/>
      <stop offset="100%" stop-color="#49350F"/>
    </linearGradient>
    <linearGradient id="${id}-earR" x1="200" y1="86" x2="200" y2="120" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6C501B"/>
      <stop offset="24%" stop-color="#E8CF90"/>
      <stop offset="50%" stop-color="#C29640"/>
      <stop offset="80%" stop-color="#856424"/>
      <stop offset="100%" stop-color="#3E2D0C"/>
    </linearGradient>
    <linearGradient id="${id}-visorBevel" x1="120" y1="65" x2="120" y2="141" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#222C2A" stop-opacity="0.52"/>
      <stop offset="48%" stop-color="#606A67" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.82"/>
    </linearGradient>
    <linearGradient id="${id}-visorGlass" x1="78" y1="67" x2="162" y2="139" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#172831"/>
      <stop offset="32%" stop-color="#091318"/>
      <stop offset="76%" stop-color="#050A0E"/>
      <stop offset="100%" stop-color="#0C1B22"/>
    </linearGradient>
    <linearGradient id="${id}-softbox" x1="62" y1="66" x2="108" y2="128" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.34"/>
      <stop offset="48%" stop-color="#E6F5F3" stop-opacity="0.11"/>
      <stop offset="100%" stop-color="#E6F5F3" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${id}-eye" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#C8FFF9"/>
      <stop offset="45%" stop-color="#56E8DD"/>
      <stop offset="100%" stop-color="#1FC2B5"/>
    </linearGradient>
    <radialGradient id="${id}-eyeGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#5EEAD4" stop-opacity="0.92"/>
      <stop offset="52%" stop-color="#2DD4BF" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#14B8A6" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-graphite" x1="68" y1="228" x2="172" y2="228" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0E141A"/>
      <stop offset="22%" stop-color="#29343E"/>
      <stop offset="40%" stop-color="#3F4D59"/>
      <stop offset="70%" stop-color="#1E262E"/>
      <stop offset="100%" stop-color="#0A0F14"/>
    </linearGradient>
    <linearGradient id="${id}-armL" x1="31" y1="184" x2="53" y2="192" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FCFBF7"/>
      <stop offset="52%" stop-color="#E6E1D4"/>
      <stop offset="100%" stop-color="#A7A192"/>
    </linearGradient>
    <linearGradient id="${id}-armR" x1="187" y1="192" x2="209" y2="184" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#9A9485"/>
      <stop offset="48%" stop-color="#DCD7C9"/>
      <stop offset="100%" stop-color="#F2EFE6"/>
    </linearGradient>
    <linearGradient id="${id}-axle" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#12181E"/>
      <stop offset="42%" stop-color="#64748B"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
    <linearGradient id="${id}-bayBevel" x1="120" y1="173" x2="120" y2="202" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#192422" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.78"/>
    </linearGradient>
    <linearGradient id="${id}-bayGlass" x1="92" y1="175" x2="148" y2="200" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#152630"/>
      <stop offset="42%" stop-color="#060D12"/>
      <stop offset="100%" stop-color="#0E1E26"/>
    </linearGradient>
    <linearGradient id="${id}-baySheen" x1="88" y1="175" x2="118" y2="196" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${id}-underTeal" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#5EEAD4" stop-opacity="0.72"/>
      <stop offset="56%" stop-color="#0F766E" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#0F766E" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}-waistBounce" cx="50%" cy="100%" r="55%">
      <stop offset="0%" stop-color="#4CE0D6" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#4CE0D6" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-ringTube" x1="76" y1="258" x2="164" y2="258" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38D9CE"/>
      <stop offset="28%" stop-color="#8BFBF1"/>
      <stop offset="50%" stop-color="#4CE0D6"/>
      <stop offset="76%" stop-color="#99FFF6"/>
      <stop offset="100%" stop-color="#22C3B7"/>
    </linearGradient>
    <radialGradient id="${id}-ringAura" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#4CE0D6" stop-opacity="0.12"/>
      <stop offset="58%" stop-color="#4CE0D6" stop-opacity="0.30"/>
      <stop offset="80%" stop-color="#14B8A6" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#14B8A6" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}-floorShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#061210" stop-opacity="0.42"/>
      <stop offset="58%" stop-color="#061210" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#061210" stop-opacity="0"/>
    </radialGradient>
    <pattern id="${id}-oledScan" width="4" height="2.2" patternUnits="userSpaceOnUse">
      <line x1="0" y1="1.1" x2="4" y2="1.1" stroke="#041D1B" stroke-opacity="0.19" stroke-width="0.65"/>
    </pattern>
    <pattern id="${id}-browKnurl" width="3.2" height="3.2" patternUnits="userSpaceOnUse">
      <path d="M0 1.6L1.6 0L3.2 1.6L1.6 3.2Z" fill="none" stroke="#5EEAD4" stroke-opacity="0.22" stroke-width="0.45"/>
    </pattern>
    <clipPath id="${id}-headClip">
      <path d="M53 102C51.2 63.5 72.5 34 120 34C167.5 34 188.8 63.5 187 102C186 121.5 184.8 134.8 180.6 140.8C168.4 148.4 144.2 151.6 120 151.6C95.8 151.6 71.6 148.4 59.4 140.8C55.2 134.8 54 121.5 53 102Z"/>
    </clipPath>
    <clipPath id="${id}-visorClip">
      <path d="M120 67.2C153.8 67.2 174.8 74.2 177.2 103C179.2 128.4 159.2 138.2 120 138.2C80.8 138.2 60.8 128.4 62.8 103C65.2 74.2 86.2 67.2 120 67.2Z"/>
    </clipPath>
    <clipPath id="${id}-torsoClip">
      <path d="M58 156C56.4 176.5 61.5 205.8 75.5 223.8C86.5 237 102.2 243.4 120 243.4C137.8 243.4 153.5 237 164.5 223.8C178.5 205.8 183.6 176.5 182 156Z"/>
    </clipPath>
    <clipPath id="${id}-bayClip">
      <rect x="85.2" y="175.2" width="69.6" height="24.6" rx="12.3"/>
    </clipPath>
    <clipPath id="${id}-armLClip">
      <path d="M47.8 161.2C51.8 160.6 54.1 166.4 52 178.5C49.2 193.5 44.2 209.2 39.2 218C36.4 222.2 32.1 221.2 31.1 216C30 205 34.1 186.8 39 173.2C41.8 165.4 44.8 161.6 47.8 161.2Z"/>
    </clipPath>
    <clipPath id="${id}-armRClip">
      <path d="M192.2 161.2C188.2 160.6 185.9 166.4 188 178.5C190.8 193.5 195.8 209.2 200.8 218C203.6 222.2 207.9 221.2 208.9 216C210 205 205.9 186.8 201 173.2C198.2 165.4 195.2 161.6 192.2 161.2Z"/>
    </clipPath>
  </defs>

  <!-- Zemin gölgesi ve manyetik kaldırma yansıması -->
  <g${shadowCls}>
    <ellipse cx="120" cy="287" rx="58" ry="11.5" fill="url(#${id}-floorShadow)"/>
    <ellipse cx="120" cy="276" rx="46" ry="10.5" fill="url(#${id}-underTeal)" opacity="0.28"/>
  </g>

  <!-- Süperiletken manyetik levitasyon halkası -->
  <g${ringCls}>
    <ellipse cx="120" cy="259" rx="55" ry="17" fill="url(#${id}-ringAura)"/>
    <ellipse cx="120" cy="259" rx="41.5" ry="8.4" stroke="#0D9488" stroke-opacity="0.34" stroke-width="11.5"/>
    <ellipse cx="120" cy="259" rx="41.5" ry="8.4" stroke="url(#${id}-ringTube)" stroke-width="7.2"/>
    <ellipse cx="120" cy="258.5" rx="41.5" ry="7.9" stroke="#C8FFF9" stroke-opacity="0.82" stroke-width="2.5"/>
    <path d="M84 256.8C92 252.2 106 250.5 120 250.5C134 250.5 148 252.2 156 256.8" stroke="#FFFFFF" stroke-opacity="0.72" stroke-width="1.2" stroke-linecap="round"/>
    <ellipse cx="120" cy="259.6" rx="38.2" ry="5.2" stroke="#074B45" stroke-opacity="0.28" stroke-width="0.8"/>
  </g>

  <!-- Ana gövde ve kafa şasisi -->
  <g${bodyCls}>
    <!-- Sol manyetik mafsallı kol -->
    <g id="${id}-armLGroup" class="fiz-arm-l"${leftArmTransform}>
      <ellipse cx="60" cy="173.5" rx="5.2" ry="9.2" fill="#172027"/>
      <rect x="48.5" y="170.2" width="11.5" height="6.8" rx="3.2" fill="url(#${id}-axle)"/>
      <g clip-path="url(#${id}-armLClip)">
        <rect x="29" y="159" width="26" height="65" fill="url(#${id}-armL)"/>
        <path d="M30 202.5L47.5 205.8L45.2 223L29 221Z" fill="#222C34"/>
        <path d="M36.5 204.2L46.5 206L41 221.5L36.5 219Z" fill="#165E58"/>
        <path d="M30 202.2L47.8 205.6" stroke="#0B1116" stroke-width="1.4"/>
        <path d="M35.2 170C33.4 180 31.8 193 32.1 201" stroke="#FFFFFF" stroke-opacity="0.58" stroke-width="1.2" stroke-linecap="round"/>
      </g>
      <path d="M47.8 161.2C51.8 160.6 54.1 166.4 52 178.5C49.2 193.5 44.2 209.2 39.2 218C36.4 222.2 32.1 221.2 31.1 216C30 205 34.1 186.8 39 173.2C41.8 165.4 44.8 161.6 47.8 161.2Z" stroke="#12201D" stroke-opacity="0.26" stroke-width="0.9"/>
    </g>

    <!-- Sağ manyetik mafsallı kol -->
    <g id="${id}-armRGroup" class="fiz-arm-r"${rightArmTransform}>
      <ellipse cx="180" cy="173.5" rx="5.2" ry="9.2" fill="#11181E"/>
      <rect x="180" y="170.2" width="11.5" height="6.8" rx="3.2" fill="url(#${id}-axle)"/>
      <g clip-path="url(#${id}-armRClip)">
        <rect x="185" y="159" width="26" height="65" fill="url(#${id}-armR)"/>
        <path d="M210 202.5L192.5 205.8L194.8 223L211 221Z" fill="#1B232A"/>
        <path d="M203.5 204.2L193.5 206L199 221.5L203.5 219Z" fill="#0F4E49"/>
        <path d="M210 202.2L192.2 205.6" stroke="#090E13" stroke-width="1.4"/>
        <path d="M204.8 170C206.6 180 208.2 193 207.9 201" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="1.1" stroke-linecap="round"/>
      </g>
      <path d="M192.2 161.2C188.2 160.6 185.9 166.4 188 178.5C190.8 193.5 195.8 209.2 200.8 218C203.6 222.2 207.9 221.2 208.9 216C210 205 205.9 186.8 201 173.2C198.2 165.4 195.2 161.6 192.2 161.2Z" stroke="#12201D" stroke-opacity="0.28" stroke-width="0.9"/>
    </g>

    <!-- Alt indüksiyon halka yansıma diski -->
    <ellipse cx="120" cy="242.2" rx="24" ry="3.6" fill="#0B3B37" fill-opacity="0.72"/>
    <ellipse cx="120" cy="242.5" rx="19.5" ry="2.6" fill="url(#${id}-underTeal)" fill-opacity="0.88"/>

    <!-- Mat seramik konik gövde kapsülü -->
    <g id="${id}-torso">
      <g clip-path="url(#${id}-torsoClip)">
        <rect x="54" y="154" width="132" height="92" fill="url(#${id}-cerTorso)"/>
        <rect x="54" y="154" width="132" height="92" fill="url(#${id}-torsoKey)"/>
        <rect x="54" y="154" width="132" height="24" fill="url(#${id}-torsoAO)"/>
        <ellipse cx="120" cy="221" rx="54" ry="15" fill="url(#${id}-waistBounce)"/>
        <!-- Saten grafit alt yayıcı kapağı -->
        <path d="M64 217.5Q120 227.5 176 217.5L182 246L58 246Z" fill="url(#${id}-graphite)"/>
        <path d="M68 218.2Q120 228 172 218.2" stroke="#E2E8F0" stroke-opacity="0.22" stroke-width="0.9"/>
        <ellipse cx="120" cy="241" rx="44" ry="8.5" fill="url(#${id}-underTeal)" opacity="0.52"/>
      </g>
      <path d="M58 156C56.4 176.5 61.5 205.8 75.5 223.8C86.5 237 102.2 243.4 120 243.4C137.8 243.4 153.5 237 164.5 223.8C178.5 205.8 183.6 176.5 182 156Z" stroke="#12201D" stroke-opacity="0.24" stroke-width="0.95"/>
    </g>

    <!-- Gömme füme safir göğüs telemetri yuvası -->
    <g id="${id}-telemetry">
      <rect x="83.6" y="173.6" width="72.8" height="27.8" rx="13.9" fill="url(#${id}-bayBevel)"/>
      <rect x="85.2" y="175.2" width="69.6" height="24.6" rx="12.3" fill="url(#${id}-bayGlass)"/>
      <g clip-path="url(#${id}-bayClip)">
        <path d="M84 174H126L112 201H84Z" fill="url(#${id}-baySheen)"/>
        <line x1="91" y1="187.5" x2="140.2" y2="187.5" stroke="#4CE0D6" stroke-opacity="0.22" stroke-width="0.8"/>
        <path d="${wave}" stroke="#4CE0D6" stroke-opacity="0.34" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path${waveCls} d="${wave}" stroke="#9AFEF5" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M96 177.1H144" stroke="#FFFFFF" stroke-opacity="0.24" stroke-width="0.85" stroke-linecap="round"/>
      </g>
      <rect x="85.2" y="175.2" width="69.6" height="24.6" rx="12.3" stroke="#5EEAD4" stroke-opacity="0.16" stroke-width="0.7"/>
      <!-- Pirinç kalibrasyon göstergesi -->
      ${rivetHalo}
      <circle cx="146.4" cy="187.5" r="3.45" fill="#04090C" stroke="#334155" stroke-opacity="0.55" stroke-width="0.6"/>
      <circle cx="146.4" cy="187.5" r="2.25" fill="#D8AD55"/>
      <circle cx="145.7" cy="186.8" r="0.78" fill="${rivetCore}"/>
    </g>

    <!-- İşlenmiş pirinç verniye ekvator gimbal yakası -->
    <g id="${id}-collar">
      <path d="M68 142.5Q120 148.5 172 142.5L173.5 151.2Q120 157.5 66.5 151.2Z" fill="url(#${id}-brassNeck)"/>
      <ellipse cx="120" cy="151.2" rx="65.6" ry="6.2" fill="url(#${id}-brassLip)" stroke="#4E3910" stroke-opacity="0.38" stroke-width="0.7"/>
      <ellipse cx="120" cy="150.5" rx="54" ry="3.8" fill="#46320D" fill-opacity="0.46"/>
      <path d="M54.4 151.2Q120 159.4 185.6 151.2L184.2 159.4Q120 167.8 55.8 159.4Z" fill="url(#${id}-brassCollar)" stroke="#3E2B09" stroke-opacity="0.42" stroke-width="0.8"/>
      <path d="M58 152.2Q120 159.8 182 152.2" stroke="#FFF8E2" stroke-opacity="0.55" stroke-width="0.85" stroke-linecap="round"/>
      ${vernier}
    </g>

    <!-- Yan tırtıklı pirinç optik kulak kadranları -->
    <g id="${id}-ears">
      <!-- Sol kadran -->
      <path d="M55 76.5C48.8 78.6 47.4 89.2 47.4 103.5C47.4 117.8 49 126.4 55.2 128.4Z" fill="#0B4A44" stroke="#062926" stroke-opacity="0.45" stroke-width="0.7"/>
      <rect x="46.2" y="88.5" width="3.2" height="29" rx="1.4" fill="#6F531B"/>
      <rect x="39.8" y="86.2" width="6.9" height="33.6" rx="2.9" fill="url(#${id}-earL)" stroke="#3D2B0B" stroke-opacity="0.48" stroke-width="0.8"/>
      ${earKnurlL}
      <line x1="41.4" y1="88.6" x2="41.4" y2="117.2" stroke="#FFF6D6" stroke-opacity="0.48" stroke-width="0.9" stroke-linecap="round"/>

      <!-- Sağ kadran -->
      <path d="M185 76.5C191.2 78.6 192.6 89.2 192.6 103.5C192.6 117.8 191 126.4 184.8 128.4Z" fill="#083B36" stroke="#05211F" stroke-opacity="0.5" stroke-width="0.7"/>
      <rect x="190.6" y="88.5" width="3.2" height="29" rx="1.4" fill="#5A4214"/>
      <rect x="193.3" y="86.2" width="6.9" height="33.6" rx="2.9" fill="url(#${id}-earR)" stroke="#352509" stroke-opacity="0.52" stroke-width="0.8"/>
      ${earKnurlR}
      <line x1="198.4" y1="88.6" x2="198.4" y2="117.2" stroke="#F8E7B9" stroke-opacity="0.34" stroke-width="0.85" stroke-linecap="round"/>
    </g>

    <!-- Monolitik oval mat seramik baş kabuğu -->
    <g id="${id}-head">
      <g clip-path="url(#${id}-headClip)">
        <rect x="50" y="32" width="140" height="122" fill="url(#${id}-cerHead)"/>
        <rect x="50" y="32" width="140" height="122" fill="url(#${id}-cerDomeKey)"/>
        <rect x="50" y="32" width="140" height="122" fill="url(#${id}-cerHeadShade)"/>

        <!-- İnce ekvator montaj dikişi -->
        <line x1="51" y1="104.5" x2="189" y2="104.5" stroke="#182623" stroke-opacity="0.22" stroke-width="0.9"/>
        <line x1="51" y1="105.4" x2="189" y2="105.4" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="0.65"/>

        <!-- Şakak derece mikro kazımaları -->
        <g stroke="#8E7033" stroke-opacity="0.48" stroke-width="0.65" stroke-linecap="round">
          <path d="M56.8 82.5V99.5M54.5 85H57.8M55.2 88.5H57.4M54.3 92H58M55.2 95.5H57.4M54.6 99H57.6"/>
          <path d="M183.2 82.5V99.5M182.2 85H185.5M182.6 88.5H184.8M182 92H185.7M182.6 95.5H184.8M182.4 99H185.4"/>
        </g>

        <!-- Eloksallı petrol yeşili taç kapağı -->
        <path d="M74 49.4C85.5 36.2 101.8 32.6 120 32.6C138.2 32.6 154.5 36.2 166 49.4L153.2 52.8L146.5 58.2H93.5L86.8 52.8Z" fill="url(#${id}-crown)"/>
        <path d="M74 49.4C85.5 36.2 101.8 32.6 120 32.6C138.2 32.6 154.5 36.2 166 49.4Z" fill="url(#${id}-crownTopRim)"/>
        <!-- Alın mikro tırtıklı gömme şerit -->
        <path d="M88.8 52.6H151.2L145.6 57.6H94.4Z" fill="#062B28"/>
        <path d="M88.8 52.6H151.2L145.6 57.6H94.4Z" fill="url(#${id}-browKnurl)"/>
        <path d="M75.5 49.2L88.8 52.6H151.2L164.5 49.2" stroke="#7AE4DA" stroke-opacity="0.42" stroke-width="0.9" stroke-linejoin="round"/>
        <!-- Radyal havalandırma yarıkları -->
        ${louvers}
        <path d="M74 49.4L86.8 52.8L93.5 58.2H146.5L153.2 52.8L166 49.4" stroke="#05211F" stroke-opacity="0.46" stroke-width="0.95" stroke-linejoin="round"/>
      </g>
      <path d="M53 102C51.2 63.5 72.5 34 120 34C167.5 34 188.8 63.5 187 102C186 121.5 184.8 134.8 180.6 140.8C168.4 148.4 144.2 151.6 120 151.6C95.8 151.6 71.6 148.4 59.4 140.8C55.2 134.8 54 121.5 53 102Z" stroke="#12201D" stroke-opacity="0.24" stroke-width="0.95"/>
    </g>

    <!-- Panoramik bombeli füme safir vizör -->
    <g id="${id}-visor">
      <path d="M120 65.2C155.2 65.2 176.9 72.6 179.4 103C181.5 129.8 160.8 140.2 120 140.2C79.2 140.2 58.5 129.8 60.6 103C63.1 72.6 84.8 65.2 120 65.2Z" fill="url(#${id}-visorBevel)"/>
      <path d="M120 67.2C153.8 67.2 174.8 74.2 177.2 103C179.2 128.4 159.2 138.2 120 138.2C80.8 138.2 60.8 128.4 62.8 103C65.2 74.2 86.2 67.2 120 67.2Z" fill="url(#${id}-visorGlass)"/>
      <g clip-path="url(#${id}-visorClip)">
        <!-- Çapraz stüdyo yumuşak kutu cam yansıması -->
        <path d="M60 66H115.5L88.5 137.5H60Z" fill="url(#${id}-softbox)"/>
        <path d="M115.5 66L88.5 137.5" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="1"/>
        <!-- Sağ ve alt kavisli cam kenar ışıltıları -->
        <path d="M167.5 81C174.5 92 175.8 113 168.5 124.5" stroke="#8CF2E8" stroke-opacity="0.16" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M77 73.2Q120 67.5 163 73.2" stroke="#FFFFFF" stroke-opacity="0.34" stroke-width="1.25" stroke-linecap="round"/>
        <path d="M84 134.8Q120 139.2 156 134.8" stroke="#99F6E4" stroke-opacity="0.22" stroke-width="1.05" stroke-linecap="round"/>
        ${face}
      </g>
      <path d="M120 67.2C153.8 67.2 174.8 74.2 177.2 103C179.2 128.4 159.2 138.2 120 138.2C80.8 138.2 60.8 128.4 62.8 103C65.2 74.2 86.2 67.2 120 67.2Z" stroke="#081318" stroke-opacity="0.62" stroke-width="1.15"/>
    </g>
  </g>
</svg>`;
}

/**
 * 3B Fizik Şehri hologram HUD kartı ve merkezi meydan 3B CanvasTexture projeksiyonu
 * için aynı monolitik verniye-yaka silüetinin saydam camgöbeği hologram varyantı.
 */
export function makeFizHoloSvg(uid = 'holo', {
  width = 180,
  height = 232,
  standalone = true,
} = {}) {
  const id = sanitizeUid(uid);
  const xmlns = standalone ? ' xmlns="http://www.w3.org/2000/svg"' : '';
  const vernier = buildVernierTicks({
    strokeMajor: '#ECFEFF',
    strokeMinor: '#67E8F9',
    opacityMajor: 0.78,
    opacityMinor: 0.42,
  });
  const louvers = buildCrownLouvers('#04242E', '#CFFAFE', 0.65);
  const wave = getTelemetryWavePath('idle');

  return `<svg${xmlns} class="fiz-svg fiz-holo-svg" viewBox="0 0 240 310" width="${width}" height="${height}" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="${id}-shell" x1="60" y1="34" x2="180" y2="244" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ECFEFF" stop-opacity="0.84"/>
      <stop offset="38%" stop-color="#67E8F9" stop-opacity="0.46"/>
      <stop offset="78%" stop-color="#0891B2" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="#22D3EE" stop-opacity="0.68"/>
    </linearGradient>
    <linearGradient id="${id}-crown" x1="74" y1="33" x2="166" y2="57" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0E7490" stop-opacity="0.72"/>
      <stop offset="50%" stop-color="#5EEAD4" stop-opacity="0.76"/>
      <stop offset="100%" stop-color="#0E7490" stop-opacity="0.72"/>
    </linearGradient>
    <linearGradient id="${id}-collar" x1="54" y1="156" x2="186" y2="156" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0891B2" stop-opacity="0.65"/>
      <stop offset="45%" stop-color="#CFFAFE" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#0891B2" stop-opacity="0.65"/>
    </linearGradient>
    <linearGradient id="${id}-visor" x1="78" y1="67" x2="162" y2="138" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#063945" stop-opacity="0.88"/>
      <stop offset="55%" stop-color="#031D26" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#083A47" stop-opacity="0.86"/>
    </linearGradient>
    <radialGradient id="${id}-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ECFEFF" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#22D3EE" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#22D3EE" stop-opacity="0"/>
    </radialGradient>
    <pattern id="${id}-scan" width="8" height="4" patternUnits="userSpaceOnUse">
      <line x1="0" y1="2" x2="8" y2="2" stroke="#CFFAFE" stroke-opacity="0.16" stroke-width="1"/>
    </pattern>
  </defs>

  <!-- Çift projeksiyon halkası -->
  <ellipse cx="120" cy="276" rx="54" ry="10.5" stroke="#22D3EE" stroke-opacity="0.34" stroke-width="2"/>
  <ellipse cx="120" cy="259" rx="42" ry="8.5" stroke="#22D3EE" stroke-opacity="0.44" stroke-width="10"/>
  <ellipse cx="120" cy="259" rx="42" ry="8.5" stroke="#A5F3FC" stroke-width="3.6"/>
  <ellipse cx="120" cy="258.5" rx="42" ry="8" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="1.3"/>

  <!-- Manyetik kollar -->
  <path d="M47.8 161.2C51.8 160.6 54.1 166.4 52 178.5C49.2 193.5 44.2 209.2 39.2 218C36.4 222.2 32.1 221.2 31.1 216C30 205 34.1 186.8 39 173.2C41.8 165.4 44.8 161.6 47.8 161.2Z" fill="url(#${id}-shell)" stroke="#CFFAFE" stroke-width="1.8"/>
  <path d="M192.2 161.2C188.2 160.6 185.9 166.4 188 178.5C190.8 193.5 195.8 209.2 200.8 218C203.6 222.2 207.9 221.2 208.9 216C210 205 205.9 186.8 201 173.2C198.2 165.4 195.2 161.6 192.2 161.2Z" fill="url(#${id}-shell)" stroke="#CFFAFE" stroke-width="1.8"/>

  <!-- Gövde kapsülü -->
  <path d="M58 156C56.4 176.5 61.5 205.8 75.5 223.8C86.5 237 102.2 243.4 120 243.4C137.8 243.4 153.5 237 164.5 223.8C178.5 205.8 183.6 176.5 182 156Z" fill="url(#${id}-shell)" stroke="#CFFAFE" stroke-width="2"/>
  <path d="M58 156C56.4 176.5 61.5 205.8 75.5 223.8C86.5 237 102.2 243.4 120 243.4C137.8 243.4 153.5 237 164.5 223.8C178.5 205.8 183.6 176.5 182 156Z" fill="url(#${id}-scan)"/>
  <path d="M68 218.2Q120 227.6 172 218.2" stroke="#A5F3FC" stroke-opacity="0.72" stroke-width="1.5"/>

  <!-- Göğüs telemetri yuvası -->
  <rect x="85.2" y="175.2" width="69.6" height="24.6" rx="12.3" fill="url(#${id}-visor)" stroke="#67E8F9" stroke-width="1.7"/>
  <line x1="91" y1="187.5" x2="140.2" y2="187.5" stroke="#67E8F9" stroke-opacity="0.32" stroke-width="0.9"/>
  <path d="${wave}" stroke="#22D3EE" stroke-opacity="0.45" stroke-width="5" stroke-linecap="round" fill="none"/>
  <path d="${wave}" stroke="#ECFEFF" stroke-width="1.9" stroke-linecap="round" fill="none"/>
  <circle cx="146.4" cy="187.5" r="2.6" fill="#A5F3FC"/>

  <!-- Verniye ekvator yakası -->
  <path d="M54.4 151.2Q120 159.4 185.6 151.2L184.2 159.4Q120 167.8 55.8 159.4Z" fill="url(#${id}-collar)" stroke="#ECFEFF" stroke-width="1.4"/>
  ${vernier}

  <!-- Optik kulak kadranları -->
  <rect x="39.8" y="86.2" width="7.5" height="33.6" rx="3.2" fill="url(#${id}-collar)" stroke="#ECFEFF" stroke-width="1.5"/>
  <rect x="192.7" y="86.2" width="7.5" height="33.6" rx="3.2" fill="url(#${id}-collar)" stroke="#ECFEFF" stroke-width="1.5"/>

  <!-- Monolitik baş kabuğu -->
  <path d="M53 102C51.2 63.5 72.5 34 120 34C167.5 34 188.8 63.5 187 102C186 121.5 184.8 134.8 180.6 140.8C168.4 148.4 144.2 151.6 120 151.6C95.8 151.6 71.6 148.4 59.4 140.8C55.2 134.8 54 121.5 53 102Z" fill="url(#${id}-shell)" stroke="#ECFEFF" stroke-width="2.1"/>
  <path d="M53 102C51.2 63.5 72.5 34 120 34C167.5 34 188.8 63.5 187 102C186 121.5 184.8 134.8 180.6 140.8C168.4 148.4 144.2 151.6 120 151.6C95.8 151.6 71.6 148.4 59.4 140.8C55.2 134.8 54 121.5 53 102Z" fill="url(#${id}-scan)"/>
  <path d="M74 49.4C85.5 36.2 101.8 32.6 120 32.6C138.2 32.6 154.5 36.2 166 49.4L153.2 52.8L146.5 58.2H93.5L86.8 52.8Z" fill="url(#${id}-crown)" stroke="#CFFAFE" stroke-width="1.3"/>
  ${louvers}

  <!-- Bombeli hologram vizör -->
  <path d="M120 67.2C153.8 67.2 174.8 74.2 177.2 103C179.2 128.4 159.2 138.2 120 138.2C80.8 138.2 60.8 128.4 62.8 103C65.2 74.2 86.2 67.2 120 67.2Z" fill="url(#${id}-visor)" stroke="#67E8F9" stroke-width="1.9"/>
  <path d="M77 73.2Q120 67.5 163 73.2" stroke="#ECFEFF" stroke-opacity="0.52" stroke-width="1.4" stroke-linecap="round"/>
  <ellipse cx="94" cy="103" rx="14" ry="17" fill="url(#${id}-glow)"/>
  <ellipse cx="146" cy="103" rx="14" ry="17" fill="url(#${id}-glow)"/>
  <rect x="86.5" y="91.8" width="15" height="22" rx="7.5" fill="#ECFEFF"/>
  <rect x="138.5" y="91.8" width="15" height="22" rx="7.5" fill="#ECFEFF"/>
  <path d="M109 120Q120 127.6 131 120" stroke="#67E8F9" stroke-opacity="0.55" stroke-width="6" stroke-linecap="round"/>
  <path d="M109 120Q120 127.6 131 120" stroke="#ECFEFF" stroke-width="2.8" stroke-linecap="round"/>
</svg>`;
}

/**
 * Orta boy avatar rozeti (34×34px – 42×42px kartlar, diyaloglar ve hoş geldin kartı).
 * Derin Rasathane arka plan diskiyle hem açık hem koyu temalarda >= 3:1 kenar ayrımı sağlar.
 */
export function makeFizAvatarSvg(uid = 'avatar', {
  mood = 'idle',
  size = 36,
  standalone = false,
} = {}) {
  if (!standalone) {
    return `<img class="fiz-svg fiz-avatar-svg fiz-avatar-img is-mood-${mood}" src="assets/fiz-portrait.webp" width="${size}" height="${size}" alt="FİZ" decoding="async" />`;
  }
  const id = sanitizeUid(uid);
  const xmlns = standalone ? ' xmlns="http://www.w3.org/2000/svg"' : '';

  let eyes;
  let smile;
  if (mood === 'active') {
    eyes = `
      <path d="M22.2 35.6C23.2 32.1 26.8 32.1 27.8 35.6" stroke="#8BFBF1" stroke-width="2.7" stroke-linecap="round" fill="none"/>
      <path d="M36.2 35.6C37.2 32.1 40.8 32.1 41.8 35.6" stroke="#8BFBF1" stroke-width="2.7" stroke-linecap="round" fill="none"/>`;
    smile = '<path d="M28.4 39.8Q32 42.9 35.6 39.8" stroke="#B8FFF8" stroke-width="1.35" stroke-linecap="round" fill="none"/>';
  } else if (mood === 'observing') {
    eyes = `
      <rect x="22.8" y="31.5" width="4.4" height="5.6" rx="2.2" fill="url(#${id}-eye)"/>
      <rect x="36.8" y="31.5" width="4.4" height="5.6" rx="2.2" fill="url(#${id}-eye)"/>`;
    smile = '<path d="M29.4 40.6Q32 41.8 34.6 40.6" stroke="#B8FFF8" stroke-width="1.25" stroke-linecap="round" fill="none"/>';
  } else {
    eyes = `
      <rect x="22.6" y="30.6" width="4.6" height="6.8" rx="2.3" fill="url(#${id}-eye)"/>
      <rect x="36.8" y="30.6" width="4.6" height="6.8" rx="2.3" fill="url(#${id}-eye)"/>
      <circle cx="24.2" cy="32.5" r="0.72" fill="#FFFFFF" fill-opacity="0.62"/>
      <circle cx="38.4" cy="32.5" r="0.72" fill="#FFFFFF" fill-opacity="0.62"/>`;
    smile = '<path d="M28.8 40.1Q32 42.6 35.2 40.1" stroke="#B8FFF8" stroke-width="1.3" stroke-linecap="round" fill="none"/>';
  }

  return `<svg${xmlns} class="fiz-svg fiz-avatar-svg" data-fiz-mood="${mood}" viewBox="0 0 64 64" width="${size}" height="${size}" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="${id}-bg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#132A26"/>
      <stop offset="100%" stop-color="#071311"/>
    </linearGradient>
    <radialGradient id="${id}-bgGlow" cx="50%" cy="46%" r="48%">
      <stop offset="0%" stop-color="#4CE0D6" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#4CE0D6" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-cer" x1="12" y1="28" x2="52" y2="36" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#C8C2B3"/>
      <stop offset="32%" stop-color="#FCFBF7"/>
      <stop offset="72%" stop-color="#EAE6DA"/>
      <stop offset="100%" stop-color="#ABA596"/>
    </linearGradient>
    <linearGradient id="${id}-crown" x1="20" y1="12" x2="44" y2="21" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0B4C46"/>
      <stop offset="46%" stop-color="#2E968D"/>
      <stop offset="100%" stop-color="#083B36"/>
    </linearGradient>
    <linearGradient id="${id}-brass" x1="14" y1="48" x2="50" y2="48" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#76581F"/>
      <stop offset="38%" stop-color="#F7E8BD"/>
      <stop offset="68%" stop-color="#CFA550"/>
      <stop offset="100%" stop-color="#5C4416"/>
    </linearGradient>
    <linearGradient id="${id}-visor" x1="18" y1="23" x2="46" y2="45" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#172A33"/>
      <stop offset="48%" stop-color="#060E13"/>
      <stop offset="100%" stop-color="#0C1C23"/>
    </linearGradient>
    <linearGradient id="${id}-eye" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#D2FFFA"/>
      <stop offset="55%" stop-color="#4CE0D6"/>
      <stop offset="100%" stop-color="#1EC2B5"/>
    </linearGradient>
    <clipPath id="${id}-headClip">
      <path d="M12.6 33.8C12 22 18.2 13.2 32 13.2C45.8 13.2 52 22 51.4 33.8C51.1 39.8 50.6 43.4 49.4 45.2C45.8 47.4 39 48.4 32 48.4C25 48.4 18.2 47.4 14.6 45.2C13.4 43.4 12.9 39.8 12.6 33.8Z"/>
    </clipPath>
    <clipPath id="${id}-visorClip">
      <path d="M32 23.4C42.1 23.4 48.2 25.6 48.9 34.2C49.5 41.8 43.6 44.6 32 44.6C20.4 44.6 14.5 41.8 15.1 34.2C15.8 25.6 21.9 23.4 32 23.4Z"/>
    </clipPath>${standalone ? `\n    <clipPath id="${id}-frameClip">\n      <rect width="64" height="64" rx="16"/>\n    </clipPath>` : ''}
  </defs>
  ${standalone ? `<g clip-path="url(#${id}-frameClip)">` : ''}
  <rect width="64" height="64" fill="url(#${id}-bg)"/>
  <rect width="64" height="64" fill="url(#${id}-bgGlow)"/>

  <g transform="translate(0, -1.6)">
    <!-- Gövde omzu ve pirinç verniye yakası -->
    <path d="M16 53.6C16.2 58.8 17.6 62.6 19.6 66H44.4C46.4 62.6 47.8 58.8 48 53.6Z" fill="url(#${id}-cer)"/>
    <rect x="23" y="57.4" width="18" height="5.6" rx="2.8" fill="#071217"/>
    <path d="M25.4 60.2C27.2 58 28.8 62.3 30.8 60.2C32.4 58.2 34 62.2 35.8 60.2" stroke="#4CE0D6" stroke-width="1.1" stroke-linecap="round"/>
    <circle cx="38.2" cy="60.2" r="0.95" fill="#D8AD55"/>
    <path d="M13.6 49.6Q32 52.6 50.4 49.6L49.7 53.6Q32 56.4 14.3 53.6Z" fill="url(#${id}-brass)"/>
    <path d="M17.5 47.2Q32 49.2 46.5 47.2L47 49.8Q32 52 17 49.8Z" fill="#7D5E22"/>

    <!-- Pirinç kulak kadranları -->
    <rect x="8.8" y="28.6" width="3.1" height="10.8" rx="1.4" fill="url(#${id}-brass)"/>
    <rect x="52.1" y="28.6" width="3.1" height="10.8" rx="1.4" fill="url(#${id}-brass)"/>

    <!-- Baş kubbesi ve petrol yeşili taç -->
    <g clip-path="url(#${id}-headClip)">
      <rect x="11" y="12" width="42" height="38" fill="url(#${id}-cer)"/>
      <path d="M18.4 17.8C21.8 13.8 26.6 12.8 32 12.8C37.4 12.8 42.2 13.8 45.6 17.8L41.8 19L39.6 20.8H24.4L22.2 19Z" fill="url(#${id}-crown)"/>
      <path d="M23.5 18.9H40.5" stroke="#7FE6DC" stroke-opacity="0.52" stroke-width="0.7" stroke-linecap="round"/>
      <path d="M26 14.6L25.4 16.4M29 14.1L28.7 16.1M32 13.9V16M35 14.1L35.3 16.1M38 14.6L38.6 16.4" stroke="#04221F" stroke-width="1" stroke-linecap="round"/>
    </g>
    <path d="M12.6 33.8C12 22 18.2 13.2 32 13.2C45.8 13.2 52 22 51.4 33.8C51.1 39.8 50.6 43.4 49.4 45.2C45.8 47.4 39 48.4 32 48.4C25 48.4 18.2 47.4 14.6 45.2C13.4 43.4 12.9 39.8 12.6 33.8Z" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="0.75"/>

    <!-- Füme safir vizör -->
    <path d="M32 23.4C42.1 23.4 48.2 25.6 48.9 34.2C49.5 41.8 43.6 44.6 32 44.6C20.4 44.6 14.5 41.8 15.1 34.2C15.8 25.6 21.9 23.4 32 23.4Z" fill="url(#${id}-visor)"/>
    <g clip-path="url(#${id}-visorClip)">
      <path d="M14 23H30.5L22.5 45H14Z" fill="#FFFFFF" fill-opacity="0.13"/>
      <path d="M20 25.2Q32 23.4 44 25.2" stroke="#FFFFFF" stroke-opacity="0.32" stroke-width="0.7" stroke-linecap="round"/>
      ${eyes}
      ${smile}
    </g>
  </g>${standalone ? '\n  </g>\n  <rect x="0.5" y="0.5" width="63" height="63" rx="15.5" stroke="#4CE0D6" stroke-opacity="0.18"/>' : ''}
</svg>`;
}

/**
 * Küçük 24×24px optik boy düğme simgesi (sadeleştirilmiş yüksek kontrastlı silüet).
 */
export function makeFizCompactIconSvg(uid = 'ico', { size = 24, standalone = false } = {}) {
  if (!standalone) {
    return `<img class="fiz-svg fiz-compact-svg fiz-compact-img" src="assets/fiz-portrait.webp" width="${size}" height="${size}" alt="" aria-hidden="true" decoding="async" />`;
  }
  const id = sanitizeUid(uid);
  return `<svg class="fiz-svg fiz-compact-svg" viewBox="0 0 32 32" width="${size}" height="${size}" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="${id}-bg" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#142C28"/>
      <stop offset="100%" stop-color="#071311"/>
    </linearGradient>
    <linearGradient id="${id}-cer" x1="6" y1="14" x2="26" y2="18" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#CFC9BA"/>
      <stop offset="36%" stop-color="#FCFBF7"/>
      <stop offset="100%" stop-color="#B8B1A2"/>
    </linearGradient>
  </defs>
  <rect width="32" height="32" rx="7" fill="url(#${id}-bg)"/>
  <!-- Pirinç kulak çıkıntıları -->
  <rect x="3.4" y="13.4" width="2.2" height="6.2" rx="1.1" fill="#D8AD55"/>
  <rect x="26.4" y="13.4" width="2.2" height="6.2" rx="1.1" fill="#D8AD55"/>
  <!-- Baş kapsülü -->
  <path d="M5.6 17.2C5.3 10.6 8.8 6 16 6C23.2 6 26.7 10.6 26.4 17.2C26.2 21.8 25.4 24.4 16 24.4C6.6 24.4 5.8 21.8 5.6 17.2Z" fill="url(#${id}-cer)"/>
  <!-- Petrol yeşili taç şeridi -->
  <path d="M9.6 8.5C11.4 6.5 13.6 6 16 6C18.4 6 20.6 6.5 22.4 8.5L20 9.8H12Z" fill="#0F6B63"/>
  <!-- Pirinç yaka ipucu -->
  <rect x="8.2" y="25.1" width="15.6" height="2.4" rx="1.2" fill="#D8AD55"/>
  <!-- Safir vizör -->
  <path d="M16 11.4C21.4 11.4 24.5 12.6 24.8 17C25.1 21 22 22.4 16 22.4C10 22.4 6.9 21 7.2 17C7.5 12.6 10.6 11.4 16 11.4Z" fill="#061015"/>
  <!-- Yüksek kontrastlı parlayan gözler ve gülümseme -->
  <rect x="10.8" y="14.7" width="2.9" height="4.2" rx="1.45" fill="#5EEAD4"/>
  <rect x="18.3" y="14.7" width="2.9" height="4.2" rx="1.45" fill="#5EEAD4"/>
  <path d="M14.2 20.1Q16 21.5 17.8 20.1" stroke="#B8FFF8" stroke-width="1.05" stroke-linecap="round"/>
</svg>`;
}
