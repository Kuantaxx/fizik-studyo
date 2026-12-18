/**
 * MEB TYMM Fizik Ders Kitabı Laboratuvar Güvenlik İşaretleri
 * Her deney için uygun güvenlik piktogramlarını belirler ve üzerine gelindiğinde
 * (veya dokunulduğunda) işaretin ders kitabındaki anlamını gösterir.
 */
import { getTopicCategory } from './exhibit_style.js';

export const SAFETY_SIGNS = {
  eye: {
    id: 'eye',
    kind: 'mandatory',
    kindLabel: 'Koruyucu Önlem',
    title: 'Göz Güvenliği',
    meaning: 'Gözler için tehlike oluşturabilecek ışın, fırlayan cisim veya sıçrama riskine karşı koruyucu gözlük takılmalıdır.',
    svg: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
      <circle cx="18" cy="18" r="16" fill="#0369A1" stroke="#FFFFFF" stroke-width="1.6"/>
      <path d="M6.8 16.5c.6-2.2 2.4-3.3 5-3.3 2.5 0 4.2 1.1 5 2.4h2.4c.8-1.3 2.5-2.4 5-2.4 2.6 0 4.4 1.1 5 3.3l.4 2.2c.2 2.4-1.5 4.3-4.4 4.3-2.5 0-4.4-1.2-5.3-3.1h-3.8c-.9 1.9-2.8 3.1-5.3 3.1-2.9 0-4.6-1.9-4.4-4.3l.4-2.2z" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
      <path d="M9.5 17.3c.7-1.1 1.7-1.6 3-1.6M21.5 17.3c.7-1.1 1.7-1.6 3-1.6" fill="none" stroke="#BAE6FD" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`
  },
  clothing: {
    id: 'clothing',
    kind: 'mandatory',
    kindLabel: 'Koruyucu Önlem',
    title: 'Elbise ve Önlük Güvenliği',
    meaning: 'Laboratuvar çalışmalarında koruyucu önlük giyilmeli; bol kıyafet, takı ve uzun saçlar düzeneklere takılmayacak şekilde toplanmalıdır.',
    svg: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
      <circle cx="18" cy="18" r="16" fill="#0369A1" stroke="#FFFFFF" stroke-width="1.6"/>
      <path d="M13.5 9.2L18 14l4.5-4.8 4.8 2.4 1.7 6.8-3 1.2-1-4.1V27H11V15.5l-1 4.1-3-1.2 1.7-6.8 4.8-2.4z" fill="#FFFFFF"/>
      <path d="M18 14v13" stroke="#0369A1" stroke-width="1.4"/>
      <circle cx="19.6" cy="18.2" r="0.85" fill="#0369A1"/>
      <circle cx="19.6" cy="21.5" r="0.85" fill="#0369A1"/>
    </svg>`
  },
  electricity: {
    id: 'electricity',
    kind: 'warning',
    kindLabel: 'Uyarı İşareti',
    title: 'Elektrik Güvenliği',
    meaning: 'Devre bağlantıları güç kaynağı kapalıyken yapılmalı; ıslak elle dokunulmamalı, kısa devre ve yüksek gerilim riskine karşı dikkatli olunmalıdır.',
    svg: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
      <path d="M18 3.2L33.2 30.2a1.6 1.6 0 0 1-1.4 2.4H4.2a1.6 1.6 0 0 1-1.4-2.4L18 3.2z" fill="#FACC15" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M19.5 11.2l-5.6 9.3h4.2l-1.8 7.5 6.8-10.2h-4.4l.8-6.6z" fill="#111827"/>
    </svg>`
  },
  heat: {
    id: 'heat',
    kind: 'warning',
    kindLabel: 'Uyarı İşareti',
    title: 'Sıcak Cisim / Isı Güvenliği',
    meaning: 'Isıtıcılar ve sıcak yüzeyler yanıklara yol açabilir; sıcak kaplar maşa veya ısıya dayanıklı eldivenle tutulmalıdır.',
    svg: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
      <path d="M18 3.2L33.2 30.2a1.6 1.6 0 0 1-1.4 2.4H4.2a1.6 1.6 0 0 1-1.4-2.4L18 3.2z" fill="#FACC15" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M11 26.8h14" stroke="#111827" stroke-width="2.3" stroke-linecap="round"/>
      <path d="M13.5 23.5c-1.2-2.2 1.2-3.7 0-6M18 23.5c-1.2-2.2 1.2-3.7 0-6M22.5 23.5c-1.2-2.2 1.2-3.7 0-6" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round"/>
    </svg>`
  },
  glass: {
    id: 'glass',
    kind: 'warning',
    kindLabel: 'Uyarı İşareti',
    title: 'Kırılabilir Cam Güvenliği',
    meaning: 'Mercek, prizma, ayna, beher ve cam boru gibi kırılabilir malzemeler darbe ve ani sıcaklık değişiminden korunmalıdır.',
    svg: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
      <path d="M18 3.2L33.2 30.2a1.6 1.6 0 0 1-1.4 2.4H4.2a1.6 1.6 0 0 1-1.4-2.4L18 3.2z" fill="#FACC15" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M13.2 14.5h9.6l-1.1 12.2a1.4 1.4 0 0 1-1.4 1.3h-4.6a1.4 1.4 0 0 1-1.4-1.3l-1.1-12.2z" fill="none" stroke="#111827" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M17.8 14.8l-1.8 4.4 2.6 1.6-1.5 4.2" fill="none" stroke="#111827" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`
  },
  laser: {
    id: 'laser',
    kind: 'warning',
    kindLabel: 'Uyarı İşareti',
    title: 'Lazer ve Yoğun Işık Güvenliği',
    meaning: 'Lazer ve yoğun ışık kaynaklarına doğrudan veya ayna/prizma yansımasıyla çıplak gözle bakılmamalıdır.',
    svg: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
      <path d="M18 3.2L33.2 30.2a1.6 1.6 0 0 1-1.4 2.4H4.2a1.6 1.6 0 0 1-1.4-2.4L18 3.2z" fill="#FACC15" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="14.2" cy="23.2" r="2.2" fill="#111827"/>
      <path d="M14.2 23.2h12.2M14.2 23.2l-3.6-3.6M14.2 23.2l3.6-3.6M14.2 23.2v-5.2M14.2 23.2l-4.2 2.4M14.2 23.2l-3.2 4M14.2 23.2l3.8 3.2" stroke="#111827" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`
  },
  radiation: {
    id: 'radiation',
    kind: 'warning',
    kindLabel: 'Uyarı İşareti',
    title: 'Radyoaktif / İyonlaştırıcı Radyasyon',
    meaning: 'İyonlaştırıcı radyasyon kaynakları canlı dokulara zarar verebilir; mesafe, süre ve kurşun zırhlama kurallarına uyulmalıdır.',
    svg: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
      <path d="M18 3.2L33.2 30.2a1.6 1.6 0 0 1-1.4 2.4H4.2a1.6 1.6 0 0 1-1.4-2.4L18 3.2z" fill="#FACC15" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="18" cy="22.4" r="2" fill="#111827"/>
      <path d="M18 19.6L14.3 13.8a7 7 0 0 1 7.4 0L18 19.6zM20.4 23.8l6.5-.2a7 7 0 0 1-3.4 6.1l-3.1-5.9zM15.6 23.8l-3.1 5.9a7 7 0 0 1-3.4-6.1l6.5.2z" fill="#111827"/>
    </svg>`
  },
  magnet: {
    id: 'magnet',
    kind: 'warning',
    kindLabel: 'Uyarı İşareti',
    title: 'Güçlü Manyetik Alan Güvenliği',
    meaning: 'Güçlü mıknatıs ve elektromıknatıslar elektronik cihazları ve kalp pillerini etkileyebilir; metal parçalar sıkışma riski oluşturur.',
    svg: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
      <path d="M18 3.2L33.2 30.2a1.6 1.6 0 0 1-1.4 2.4H4.2a1.6 1.6 0 0 1-1.4-2.4L18 3.2z" fill="#FACC15" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M13 15.2v6.6a5 5 0 0 0 10 0v-6.6" fill="none" stroke="#111827" stroke-width="3.2" stroke-linecap="butt"/>
      <path d="M11.4 17.8h3.2M21.4 17.8h3.2" stroke="#FACC15" stroke-width="1.5"/>
    </svg>`
  },
  mechanical: {
    id: 'mechanical',
    kind: 'warning',
    kindLabel: 'Uyarı İşareti',
    title: 'Hareketli / Fırlayan Cisim Güvenliği',
    meaning: 'Fırlatma rampası, gerilmiş yay, sarkaç ve dönen düzeneklerin hareket doğrultusunda durulmamalı; kütleler sabitlenmelidir.',
    svg: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
      <path d="M18 3.2L33.2 30.2a1.6 1.6 0 0 1-1.4 2.4H4.2a1.6 1.6 0 0 1-1.4-2.4L18 3.2z" fill="#FACC15" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="22.8" cy="18.2" r="2.7" fill="#111827"/>
      <path d="M10.8 27.2c2.2-4.8 5.2-7.8 9.2-8.8" fill="none" stroke="#111827" stroke-width="2" stroke-dasharray="2.4 2" stroke-linecap="round"/>
      <path d="M11 27.6h13.5" stroke="#111827" stroke-width="1.9" stroke-linecap="round"/>
    </svg>`
  },
  sound: {
    id: 'sound',
    kind: 'mandatory',
    kindLabel: 'Koruyucu Önlem',
    title: 'Yüksek Ses / Akustik Güvenliği',
    meaning: 'Yüksek şiddetli ve yüksek frekanslı ses kaynakları işitme sağlığını etkileyebilir; ses düzeyi kontrollü tutulmalıdır.',
    svg: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
      <circle cx="18" cy="18" r="16" fill="#0369A1" stroke="#FFFFFF" stroke-width="1.6"/>
      <path d="M10.5 18.8v-1.3a7.5 7.5 0 0 1 15 0v1.3" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="8.2" y="17.5" width="4.2" height="7.5" rx="2" fill="#FFFFFF"/>
      <rect x="23.6" y="17.5" width="4.2" height="7.5" rx="2" fill="#FFFFFF"/>
    </svg>`
  }
};

/**
 * Bir simülasyon için en uygun 2–4 adet TYMM güvenlik işaretini döndürür.
 */
export function getSafetySignsForSim(sim) {
  if (!sim) return [];
  if (Array.isArray(sim.safetySigns) && sim.safetySigns.length) {
    return sim.safetySigns.map((id) => SAFETY_SIGNS[id]).filter(Boolean);
  }

  const topic = getTopicCategory(sim);
  const text = `${sim.code || ''} ${sim.title || ''} ${sim.theme || ''} ${sim.outcome || ''} ${sim.context || ''}`
    .toLocaleLowerCase('tr-TR');

  const ids = [];
  const add = (id) => {
    if (SAFETY_SIGNS[id] && !ids.includes(id)) ids.push(id);
  };

  // Keyword-driven high-priority hazards
  if (/(radyoaktif|nükleer|yarı ömür|fisyon|füzyon|röntgen|x-ışın|gama|iyonlaştır|compton|rutherford|çekirdek|bozunma)/.test(text)) {
    add('radiation');
  }
  if (/(lazer|snell|prizma|kırınım|çift yarık|girişim|fiber|polariz|mercek|ayna|ışın|optik|gölge|aydınlanma)/.test(text)) {
    add('laser');
  }
  if (/(elektrik|devre|direnç|akım|gerilim|volt|sığaç|kondansatör|kaçak akım|röle|transformatör|diyot|transistör|fotoelektrik|pil|üreteç|ohm|kirchhoff|sigorta|toprak)/.test(text)) {
    add('electricity');
  }
  if (/(manyetik|mıknatıs|bobin|indüksiyon|faraday|lenz|lorentz|elektromıknatıs|motor|jeneratör|siklotron|süperiletken|pusula)/.test(text)) {
    add('magnet');
  }
  if (/(ısı|sıcaklık|genleşme|kalorimetre|hâl değişim|hal değişim|termodinamik|kaynama|erime|buhar|kara cisim|joule|yanma|iletkenlik|konveksiyon)/.test(text)) {
    add('heat');
  }
  if (/(ses|doppler|desibel|akustik|rezonans|diyapazon|ultrason|frekans.*ses|tını)/.test(text)) {
    add('sound');
  }
  if (/(cam|beher|mercek|prizma|ayna|termometre|manometre|barometre|venturi|kılcallık|yüzey gerilim|sıvı|kaldırma|arşimet|akışkan|basınç)/.test(text)) {
    add('glass');
  }
  if (/(atış|fırlat|yay|sarkaç|çarpışma|momentum|çembersel|dönme|tork|eğik düzlem|atwood|makara|basit makine|hareket|ivme|kuvvet|sürtünme|dalga)/.test(text)) {
    if (topic === 'mechanics' || topic === 'waves') add('mechanical');
  }

  // Topic-level defaults so every experiment has authentic TYMM textbook signs
  if (topic === 'optics') {
    add('laser');
    add('glass');
    add('eye');
  } else if (topic === 'electricity') {
    add('electricity');
    add('eye');
    add('clothing');
  } else if (topic === 'magnetism') {
    add('magnet');
    add('electricity');
    add('clothing');
  } else if (topic === 'thermo') {
    add('heat');
    add('glass');
    add('clothing');
  } else if (topic === 'fluids') {
    add('glass');
    add('clothing');
    add('eye');
  } else if (topic === 'waves') {
    if (!ids.includes('sound') && !ids.includes('radiation') && !ids.includes('laser')) {
      add('mechanical');
    }
    add('eye');
  } else if (topic === 'modern') {
    if (!ids.includes('radiation') && !ids.includes('electricity') && !ids.includes('laser')) {
      add('radiation');
    }
    add('eye');
    add('clothing');
  } else {
    add('mechanical');
    add('eye');
    add('clothing');
  }

  return ids.slice(0, 4).map((id) => SAFETY_SIGNS[id]);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const BENCH_SAFETY_SIGNS = {
  circuit: ['electricity', 'eye', 'clothing'],
  optics: ['laser', 'glass', 'eye'],
  mechanics: ['mechanical', 'eye', 'clothing'],
  waves: ['mechanical', 'sound', 'eye'],
  fields: ['magnet', 'electricity', 'clothing'],
  fluids: ['glass', 'clothing', 'eye'],
  heat: ['heat', 'glass', 'clothing'],
  gas: ['heat', 'glass', 'eye'],
  quantum: ['laser', 'electricity', 'eye'],
  solidstate: ['electricity', 'heat', 'eye'],
  nuclear: ['radiation', 'eye', 'clothing'],
  plasma: ['electricity', 'magnet', 'radiation', 'eye']
};

/**
 * Deneyap Atölyesi'ndeki aktif tezgâh için uygun TYMM güvenlik işaretlerini döndürür.
 */
export function getSafetySignsForBench(benchId) {
  const ids = BENCH_SAFETY_SIGNS[benchId] || ['eye', 'clothing'];
  return ids.map((id) => SAFETY_SIGNS[id]).filter(Boolean);
}

function renderSafetySignList(container, signs, { compact = false, tooltipPlacement = 'bottom' } = {}) {
  if (!container) return;
  if (!signs || !signs.length) {
    container.classList.add('hidden');
    container.replaceChildren();
    return;
  }

  container.classList.remove('hidden');
  container.dataset.tooltipPlacement = tooltipPlacement;

  const labelHtml = compact
    ? '<span class="safety-hud-lbl" aria-hidden="true">Güvenlik</span>'
    : '<span class="safety-guide-lbl">TYMM Laboratuvar Güvenlik İşaretleri</span>';

  const itemsHtml = signs.map((sign) => `
    <div class="safety-sign-item" role="listitem" data-sign-id="${sign.id}">
      <button type="button" class="safety-sign-btn is-${sign.kind}" aria-label="${escapeHtml(sign.title)}: ${escapeHtml(sign.meaning)}" aria-expanded="false">
        ${sign.svg}
      </button>
      <div class="safety-sign-tooltip" role="tooltip">
        <div class="safety-tip-head">
          <span class="safety-tip-icon" aria-hidden="true">${sign.svg}</span>
          <div class="safety-tip-titles">
            <span class="safety-tip-kind is-${sign.kind}">${escapeHtml(sign.kindLabel)}</span>
            <strong class="safety-tip-title">${escapeHtml(sign.title)}</strong>
          </div>
        </div>
        <p class="safety-tip-desc">${escapeHtml(sign.meaning)}</p>
      </div>
    </div>
  `).join('');

  container.innerHTML = `${labelHtml}<div class="safety-signs-row" role="list">${itemsHtml}</div>`;

  const closeAll = () => {
    container.querySelectorAll('.safety-sign-item.is-open').forEach((el) => {
      el.classList.remove('is-open');
      el.querySelector('.safety-sign-btn')?.setAttribute('aria-expanded', 'false');
    });
  };

  container.querySelectorAll('.safety-sign-item').forEach((item) => {
    const btn = item.querySelector('.safety-sign-btn');
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasOpen = item.classList.contains('is-open');
      closeAll();
      if (!wasOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  if (!container.dataset.safetyOutsideBound) {
    container.dataset.safetyOutsideBound = '1';
    document.addEventListener('pointerdown', (e) => {
      if (!container.contains(e.target)) closeAll();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAll();
    });
  }
}

/**
 * Verilen kapsayıcıya simülasyon güvenlik işaretlerini basar; hover, odak ve dokunma ile anlam balonunu gösterir.
 */
export function renderSafetySigns(container, sim, opts = {}) {
  renderSafetySignList(container, getSafetySignsForSim(sim), opts);
}

/**
 * Verilen kapsayıcıya Deneyap Atölyesi tezgâhına uygun güvenlik işaretlerini basar.
 */
export function renderBenchSafetySigns(container, benchId, opts = {}) {
  renderSafetySignList(container, getSafetySignsForBench(benchId), opts);
}
