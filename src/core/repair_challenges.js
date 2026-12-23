/**
 * TYMM Sanal Fizik Laboratuarı — Mühendislik Tamir Görevleri, Günlük Bulmaca & Sertifika
 *  #3  Bozuk Düzeneği Tamir Et (10 Mühendislik Meydan Okuması)
 *  #10 Günlük Fizik Bulmacası, Seri (Streak) & İsimli Laboratuvar Sertifikası (A4 PDF)
 */
import { formatMathHTML } from './canvas2d.js';
import { captureFocusOpener, focusDialogInitial, restoreFocusOpener, trapDialogTabKey } from './dialog_focus.js';

const STORAGE_SOLVED = 'tymm_repair_solved_v1';
const STORAGE_STREAK = 'tymm_daily_streak';
const STORAGE_CERT = 'tymm_cert_profile_v1';
const STORAGE_VISITED_KEYS = ['tymm_visited_sims_v3', 'tymm_visited_sims_v2', 'tymm_visited_sims'];

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseNum(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  if (val === null || val === undefined) return NaN;
  const cleaned = String(val).replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/);
  return cleaned ? Number(cleaned[0]) : NaN;
}

function getMetricValue(measured, labelFragment) {
  if (!measured || !Array.isArray(measured.metrics)) return undefined;
  const needle = labelFragment.toLocaleLowerCase('tr');
  const item = measured.metrics.find((m) =>
    String(m?.label || '').toLocaleLowerCase('tr').includes(needle)
  );
  return item ? item.value : undefined;
}

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPrevDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) - 1);
  return getLocalDateKey(dt);
}

function formatDateTR(date = new Date()) {
  try {
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  } catch (_) {
    return getLocalDateKey(date);
  }
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function safeReadJSON(key, fallback) {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch (_) {
    return fallback;
  }
}

function safeWriteJSON(key, value) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch (_) {
    // Depolama dolu veya gizli sekme — sessizce geç
  }
}

function getVisitedSimCount() {
  try {
    if (typeof localStorage === 'undefined') return 0;
    for (const key of STORAGE_VISITED_KEYS) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr.length;
    }
  } catch (_) {}
  return 0;
}

/* ============================================================================
 * 10 ANA MÜHENDİSLİK TAMİR MEYDAN OKUMASI (9–12. SINIF TYMM)
 * ============================================================================ */
export const REPAIR_CHALLENGES = [
  {
    id: 'repair-ammeter',
    grade: 10,
    code: 'FİZ.10.3.4-olcum',
    points: 100,
    title: 'Ampermetre Kısa Devre Yapıyor!',
    symptom: 'Ampermetre lambaya paralel bağlandığı için kısa devre akımı oluşuyor ve lamba yanmıyor.',
    hint: 'Ampermetre devreye seri, voltmetre lambaya paralel bağlanmalıdır ("Doğru Bağlantı" seçeneğini seçin).',
    brokenValues: { wiring: 'ammeter_parallel', voltage: 12, resistance: 12 },
    verify(state, measured) {
      if (!state || state.wiring !== 'correct') return false;
      const p = measured?.lampPowerW;
      return Number.isFinite(p) && p > 1.0;
    }
  },
  {
    id: 'repair-lamp-short',
    grade: 10,
    code: 'FİZ.10.3.4-lamba',
    points: 100,
    title: 'Kısa Devre Yapan Lamba',
    symptom: 'Devrede kısa devre yolu oluştuğu için lambalar sönük ve kaynak aşırı akım veriyor.',
    hint: 'Bağlantı türünü Seri, Paralel veya Karma yapıp anahtarı "Kapalı" konuma getirin.',
    brokenValues: { topology: 'short', switchState: 'closed', voltage: 12, lampR: 12 },
    verify(state, measured) {
      if (!state) return false;
      if (state.topology === 'short' || state.switchState !== 'closed') return false;
      const p = parseNum(getMetricValue(measured, 'Toplam Güç'));
      return Number.isFinite(p) && p > 0.5;
    }
  },
  {
    id: 'repair-home-fuse',
    grade: 10,
    code: 'FİZ.10.3.6',
    points: 120,
    title: 'Ev Sigortası Sürekli Atıyor',
    symptom: 'Kısa devre ve aynı anda çalışan yüksek güçlü cihazlar nedeniyle sigorta devreyi kesiyor.',
    hint: 'Önce kısa devreyi "Yok" yapın; ardından cihaz güçlerini veya sigorta sınırını ayarlayarak talep akımını sigorta sınırının altına indirin.',
    brokenValues: { I_fuse: 16, oven: 2500, iron: 2000, kettle: 1800, shortCircuit: 1 },
    verify(state, measured) {
      if (!state) return false;
      if (Number(state.shortCircuit) !== 0) return false;
      const totalW = Number(state.oven || 0) + Number(state.iron || 0) + Number(state.kettle || 0);
      const demandA = totalW / 220;
      const fuseA = Number(state.I_fuse || 16);
      if (demandA <= 0 || demandA > fuseA) return false;
      const status = String(getMetricValue(measured, 'Sigorta') || '');
      if (status && status.toLocaleLowerCase('tr').includes('attı')) return false;
      return true;
    }
  },
  {
    id: 'repair-banked-curve',
    grade: 11,
    code: 'FİZ.11.1.10',
    points: 120,
    title: 'Eğimli Virajda Savrulan Araç',
    symptom: 'Araç eğimli viraja kritik hızın üzerinde girdiği için dışa doğru savruluyor.',
    hint: 'Hızı düşürün veya viraj eğim açısını / yarıçapını artırarak aracı güvenli hız aralığına getirin.',
    brokenValues: { theta: 15, r: 30, v: 32, muS: 0.2 },
    verify(state, measured) {
      if (!state) return false;
      const status = String(getMetricValue(measured, 'Durum') || '');
      if (status) {
        return status.toLocaleLowerCase('tr').includes('güvenli');
      }
      const g = 10;
      const rad = (Number(state.theta) * Math.PI) / 180;
      const mu = Number(state.muS || 0);
      const r = Number(state.r || 30);
      const v = Number(state.v || 0);
      const denom = Math.max(0.01, 1 - mu * Math.tan(rad));
      const vMax = Math.sqrt((g * r * (Math.tan(rad) + mu)) / denom);
      const numMin = Math.tan(rad) - mu;
      const vMin = numMin > 0 ? Math.sqrt((g * r * numMin) / (1 + mu * Math.tan(rad))) : 0;
      return v >= vMin && v <= vMax;
    }
  },
  {
    id: 'repair-myopia-eye',
    grade: 11,
    code: 'FİZ.11.3.10-goz',
    points: 120,
    title: 'Bulanık Gören Miyop Göz',
    symptom: 'Işınlar retinanın önünde odaklanıyor; gözlüksüz miyop göz uzağı net göremiyor.',
    hint: 'Göz tipini "Miyop" tutun ve negatif diyoptrili (kalın kenarlı, ≈ -2.75 D) mercekle odak sapmasını sıfıra yaklaştırın.',
    brokenValues: { eyeType: 'myopia', objDist: 4, diopter: 0 },
    verify(state, measured) {
      if (!state || state.eyeType !== 'myopia') return false;
      if (Number(state.diopter) >= -0.5) return false;
      const focusPos = String(getMetricValue(measured, 'Odak Konumu') || '').toLocaleLowerCase('tr');
      if (focusPos.includes('net')) return true;
      const shiftMm = parseNum(getMetricValue(measured, 'Odak Sapması'));
      if (Number.isFinite(shiftMm)) return Math.abs(shiftMm) <= 0.15;
      return Math.abs(Number(state.diopter) + 2.75) <= 0.5;
    }
  },
  {
    id: 'repair-earthquake-resonance',
    grade: 10,
    code: 'FİZ.10.4.6',
    points: 130,
    title: 'Depremde Rezonansa Giren Bina',
    symptom: 'Zemin frekansı (1.80 Hz) 5 katlı binanın doğal frekansıyla eşleşti; bina rezonansla yıkılma sınırında!',
    hint: 'Sismik taban izolatörünü açın veya zemin frekansını rezonans bandından uzaklaştırıp en büyük büyütmeyi ≤ 2.2× düzeyine indirin.',
    brokenValues: { fGround: 1.8, A0: 0.15, isolator: 0 },
    verify(state, measured) {
      if (!state) return false;
      if (Number(state.isolator) === 1) return true;
      const amp = parseNum(getMetricValue(measured, 'En Çok Büyütme'));
      if (Number.isFinite(amp)) return amp <= 2.2;
      const midDisp = parseNum(getMetricValue(measured, 'Orta Bina'));
      return Number.isFinite(midDisp) ? midDisp <= 0.3 : false;
    }
  },
  {
    id: 'repair-transmission-loss',
    grade: 11,
    code: 'FİZ.11.2.13-iletim',
    points: 130,
    title: 'İletim Hattında Aşırı Isı Kaybı',
    symptom: 'İletim gerilimi çok düşük olduğu için hat akımı devasa boyutlarda; gücün çoğu ısıya dönüşüyor!',
    hint: 'Yükseltici transformatör oranını artırarak iletim gerilimini yükseltin ve iletim verimini %90 veya üzerine çıkarın.',
    brokenValues: { P_plant: 60, ratio: 3, R_line: 20 },
    verify(state, measured) {
      if (!state) return false;
      const eff = parseNum(getMetricValue(measured, 'İletim Verimi'));
      if (Number.isFinite(eff)) return eff >= 90;
      const V = 10e3 * Number(state.ratio || 1);
      const P = Number(state.P_plant || 60) * 1e6;
      const I = P / Math.max(1, V);
      const loss = I * I * Number(state.R_line || 20);
      const calcEff = Math.max(0, (1 - loss / Math.max(1, P)) * 100);
      return calcEff >= 90;
    }
  },
  {
    id: 'repair-torque-beam',
    grade: 12,
    code: 'FİZ.12.1.1',
    points: 130,
    title: 'Devrilen Tork Kirişi',
    symptom: 'Kuvvet torku ile karşı ağırlığın torku eşleşmediği için kiriş hızla dönerek devriliyor.',
    hint: 'Kuvvet (F), kuvvet kolu (r₁), açı (θ) veya karşı kütle/kol değerlerini ayarlayarak net torku |Στ| ≤ 1.0 N·m yapın.',
    brokenValues: { r1: 2.4, F: 55, theta: 90, m2: 2, r2: 1.5 },
    verify(state, measured) {
      if (!state) return false;
      const netTau = parseNum(getMetricValue(measured, 'Net Tork'));
      if (Number.isFinite(netTau)) return Math.abs(netTau) <= 1.0;
      const tau1 = -Number(state.r1) * Number(state.F) * Math.sin((Number(state.theta) * Math.PI) / 180);
      const tau2 = Number(state.m2) * 10 * Number(state.r2);
      return Math.abs(tau1 + tau2) <= 1.0;
    }
  },
  {
    id: 'repair-sinking-cargo',
    grade: 9,
    code: 'FİZ.9.3.5-tasirma',
    points: 100,
    title: 'Sıvıda Batan Yük',
    symptom: 'Yükün özkütlesi sıvı özkütlesinden büyük olduğu için taşırma kabının dibine batıyor.',
    hint: 'Cisim özkütlesini (ρ_cisim) sıvı özkütlesinden (ρ_sıvı) küçük hâle getirin ki yük güvenle yüzsün.',
    brokenValues: { mode: 'free', rhoObj: 1800, rhoFluid: 1000, volL: 1.5 },
    verify(state, measured) {
      if (!state) return false;
      if (Number(state.rhoObj) >= Number(state.rhoFluid)) return false;
      const stText = String(getMetricValue(measured, 'Denge Durumu') || '').toLocaleLowerCase('tr');
      return stText ? stText.includes('yüz') : true;
    }
  },
  {
    id: 'repair-solar-panel',
    grade: 9,
    code: 'FİZ.9.1.1',
    points: 100,
    title: 'Göz Merceği Görüntüyü Bulanık Odaklıyor',
    symptom: 'Biyoloji sahnesinde göz merceği odak ayarı çok düşük kaldığı için ışınlar retinanın arkasında odaklanıyor ve görüntü bulanık.',
    hint: 'Göz merceğinin ışığı tam retinaya odaklaması için "Göz Merceği Odak Ayarı" sürgüsünü artırıp Retina Netliğini ≥ %90 seviyesine getirin.',
    brokenValues: { worldIdx: 1, objDist: 2.0, lensFocus: 30 },
    verify(state, measured) {
      if (!state) return false;
      if (Math.round(Number(state.worldIdx ?? 0)) !== 1) return false;
      const sharp = parseNum(getMetricValue(measured, 'Retina Netliği'));
      if (Number.isFinite(sharp)) return sharp >= 90;
      const d = Number(state.objDist || 2.0);
      const ideal = Math.max(30, Math.min(90, 82 - (d - 1.0) * 14));
      return Math.abs(Number(state.lensFocus || 30) - ideal) <= 4;
    }
  },
  {
    id: 'repair-photo-threshold',
    grade: 12,
    code: 'FİZ.12.4.2',
    points: 130,
    title: 'Akım Vermeyen Fotosel',
    symptom: 'Çinko katoda kırmızı ışık düşürülüyor; ışık şiddeti tam olsa da hiç fotoakım oluşmuyor.',
    hint: 'Foton enerjisi (E = hc/λ) eşik enerjisini aşmalı. Dalga boyunu eşik dalga boyunun altına indirin veya iş fonksiyonu düşük bir metal seçin; fotoakım I > 0 olsun.',
    brokenValues: { metal: 'Zn', lambda: 620, intensity: 100, voltage: 0.0 },
    verify(state, measured) {
      if (!state) return false;
      const cur = parseNum(getMetricValue(measured, 'Fotoakım I'));
      if (Number.isFinite(cur)) return cur > 0;
      const W = { Cs: 2.14, Na: 2.28, Zn: 4.30, Pt: 5.65 }[state.metal] ?? 4.30;
      const eF = 1239.84 / Math.max(1, Number(state.lambda) || 620);
      return eF > W && Number(state.intensity) > 0;
    }
  },
  {
    id: 'repair-fringe-spacing',
    grade: 12,
    code: 'FİZ.12.3.3',
    points: 130,
    title: 'Sıkışmış Girişim Saçakları',
    symptom: 'Çift yarık ekranındaki aydınlık saçaklar birbirine çok yakın; dedektör ancak 4,0–5,0 mm aralıklı saçakları ayırt edebiliyor.',
    hint: 'Saçak aralığı Δy = λ·L / d. Dalga boyunu ve ekran uzaklığını artırmayı, yarık aralığını azaltmayı deneyin.',
    brokenValues: { lambda: 400, d: 0.6, L: 1.0 },
    verify(state, measured) {
      if (!state) return false;
      const dy = parseNum(getMetricValue(measured, 'Saçak Aralığı'));
      const val = Number.isFinite(dy)
        ? dy
        : (Number(state.lambda) * 1e-9 * Number(state.L)) / Math.max(1e-6, Number(state.d) * 1e-3) * 1e3;
      return val >= 4.0 && val <= 5.0;
    }
  },
  {
    id: 'repair-reactor-critical',
    grade: 12,
    code: 'FİZ.12.4.8',
    points: 140,
    title: 'Kontrolden Çıkan Reaktör',
    symptom: 'Kontrol çubukları fazla çekilmiş; çoğalma faktörü k > 1 olduğu için zincirleme tepkime hızla büyüyor.',
    hint: 'Kontrol çubuğunu içeri sürerek reaktörü kritik duruma getirin: |k − 1| ≤ 0,01.',
    brokenValues: { reaction: 'fission', controlRod: 20 },
    verify(state, measured) {
      if (!state || state.reaction !== 'fission') return false;
      const k = parseNum(getMetricValue(measured, 'Çoğalma Faktörü k'));
      const val = Number.isFinite(k) ? k : 2.0 * (1 - 0.72 * (Number(state.controlRod) / 100));
      return Math.abs(val - 1) <= 0.01;
    }
  }
];

/* ============================================================================
 * 4 EK GÜNLÜK FİZİK BULMACASI (TOPLAM 14 GÖREVLİK HAVUZ)
 * ============================================================================ */
export const EXTRA_DAILY_CHALLENGES = [
  {
    id: 'daily-pascal-lift',
    grade: 9,
    code: 'FİZ.9.3.3',
    points: 110,
    title: 'Ağır Aracı Kaldıran Hidrolik Lift',
    symptom: 'Hidrolik liftin çıkış kuvveti 20.000 N ağırlığındaki aracı kaldırmaya yetmiyor.',
    hint: 'Pascal ilkesine göre (F₂ = F₁ · A₂/A₁) giriş kuvvetini veya büyük piston alanını artırın, küçük piston alanını azaltın.',
    brokenValues: { f1: 200, a1: 0.04, a2: 0.2, h1: 0.25 },
    verify(state, measured) {
      if (!state) return false;
      const f2 = parseNum(getMetricValue(measured, 'Çıkış Kuvveti'));
      if (Number.isFinite(f2)) return f2 >= 20000;
      const calc = Number(state.f1 || 0) * (Number(state.a2 || 0) / Math.max(0.001, Number(state.a1 || 0.01)));
      return calc >= 20000;
    }
  },
  {
    id: 'daily-crane-speed',
    grade: 10,
    code: 'FİZ.10.2.2',
    points: 110,
    title: 'Kule Vinç Zaman Yarışı',
    symptom: '1000 kg yük 20 m yüksekliğe çok yavaş çıkıyor; teslimat için çıkış süresi ≤ 8.0 s olmalı.',
    hint: 'Yükü en az 1000 kg ve yüksekliği en az 20 m tutarak motor gücünü artırın (P = m·g·h / t).',
    brokenValues: { m: 1000, h: 20, P: 8000 },
    verify(state, measured) {
      if (!state) return false;
      if (Number(state.m) < 1000 || Number(state.h) < 20) return false;
      const tSec = parseNum(getMetricValue(measured, 'Çıkış Süresi'));
      if (Number.isFinite(tSec)) return tSec > 0 && tSec <= 8.0;
      const calcT = (Number(state.m) * 10 * Number(state.h)) / Math.max(1, Number(state.P));
      return calcT <= 8.0;
    }
  },
  {
    id: 'daily-ohm-target',
    grade: 10,
    code: 'FİZ.10.3.1',
    points: 100,
    title: 'Hassas Akım Kalibrasyonu',
    symptom: 'Devre akımı 0.50 A düzeyinde; hassas sensörün çalışması için akım 2.50 A – 3.50 A aralığında olmalı.',
    hint: 'Bir ayarı sabit tutup diğerini değiştir. Hangi denemede hedef akım aralığına yaklaştın?',
    brokenValues: { drive: 4, resistance: 8 },
    verify(state, measured) {
      if (!state) return false;
      const cur = parseNum(getMetricValue(measured, 'Akım'));
      const val = Number.isFinite(cur) ? cur : Number(state.drive || 0) / Math.max(0.1, Number(state.resistance || 1));
      return val >= 2.5 && val <= 3.5;
    }
  },
  {
    id: 'daily-bridge-balance',
    grade: 12,
    code: 'FİZ.12.1.2',
    points: 130,
    title: 'Köprü Desteklerini Eşit Yükle',
    symptom: 'Yükler asimetrik yerleştiği için sağ destek sol destekten çok daha fazla yük taşıyor.',
    hint: 'Kütleleri veya konumlarını ayarlayarak kütle merkezini ortaya (3.00 m) yaklaştırın: |N₁ − N₂| ≤ 10 N.',
    brokenValues: { m1: 4, x1: 1.0, m2: 16, x2: 5.0, mBeam: 8 },
    verify(state, measured) {
      if (!state) return false;
      const n1 = parseNum(getMetricValue(measured, 'Sol Destek'));
      const n2 = parseNum(getMetricValue(measured, 'Sağ Destek'));
      if (Number.isFinite(n1) && Number.isFinite(n2)) {
        return Math.abs(n1 - n2) <= 10;
      }
      const m1 = Number(state.m1 || 0);
      const m2 = Number(state.m2 || 0);
      const mb = Number(state.mBeam || 0);
      const xcm = (m1 * Number(state.x1 || 0) + m2 * Number(state.x2 || 0) + mb * 3) / Math.max(0.1, m1 + m2 + mb);
      return Math.abs(xcm - 3.0) <= 0.12;
    }
  }
];

export const DAILY_CHALLENGE_POOL = [...REPAIR_CHALLENGES, ...EXTRA_DAILY_CHALLENGES];

export function getDailyChallenge(date = new Date()) {
  const dateKey = getLocalDateKey(date);
  const idx = hashString(`tymm-daily-${dateKey}`) % DAILY_CHALLENGE_POOL.length;
  return {
    dateKey,
    challenge: DAILY_CHALLENGE_POOL[idx]
  };
}

/* ============================================================================
 * DEPOLAMA & İLERLEME YARDIMCILARI
 * ============================================================================ */
function loadSolvedMap() {
  const data = safeReadJSON(STORAGE_SOLVED, { solved: {} });
  if (!data.solved || typeof data.solved !== 'object') return {};
  return data.solved;
}

function saveSolvedEntry(challengeId, points) {
  const solved = loadSolvedMap();
  const isNew = !solved[challengeId];
  solved[challengeId] = {
    solvedAt: new Date().toISOString(),
    points: Number(points || 100)
  };
  safeWriteJSON(STORAGE_SOLVED, { solved });
  return { solved, isNew };
}

function loadStreak() {
  const raw = safeReadJSON(STORAGE_STREAK, {
    count: 0,
    best: 0,
    lastSolvedDate: null,
    history: []
  });
  const today = getLocalDateKey();
  const yesterday = getPrevDateKey(today);
  const history = Array.isArray(raw.history) ? raw.history : [];
  let count = Number(raw.count || 0);
  if (raw.lastSolvedDate && raw.lastSolvedDate !== today && raw.lastSolvedDate !== yesterday) {
    count = 0;
  }
  return {
    count,
    best: Math.max(Number(raw.best || 0), count),
    lastSolvedDate: raw.lastSolvedDate || null,
    history
  };
}

function recordDailySolved(dateKey = getLocalDateKey()) {
  const cur = loadStreak();
  if (cur.lastSolvedDate === dateKey) {
    return { streak: cur, incremented: false };
  }
  const yesterday = getPrevDateKey(dateKey);
  const nextCount = cur.lastSolvedDate === yesterday ? cur.count + 1 : 1;
  const nextBest = Math.max(cur.best, nextCount);
  const nextHistory = Array.from(new Set([...cur.history, dateKey])).slice(-30);
  const updated = {
    count: nextCount,
    best: nextBest,
    lastSolvedDate: dateKey,
    history: nextHistory
  };
  safeWriteJSON(STORAGE_STREAK, updated);
  return { streak: updated, incremented: true };
}

function computeRank(solvedRepairCount, streakCount, visitedCount) {
  const score = solvedRepairCount * 15 + streakCount * 10 + Math.min(visitedCount, 40) * 2;
  if (solvedRepairCount >= 10 || score >= 180) return { title: 'Baş Laboratuvar Uzmanı', badge: 'TIER-IV' };
  if (solvedRepairCount >= 6 || score >= 110) return { title: 'Kıdemli Fizik Mühendisi', badge: 'TIER-III' };
  if (solvedRepairCount >= 3 || score >= 50) return { title: 'Laboratuvar Teknisyeni', badge: 'TIER-II' };
  return { title: 'Çırak Araştırmacı', badge: 'TIER-I' };
}

/* ============================================================================
 * TF-7 GÖMÜLÜ STİLLER (BİR KERELİK ENJEKSİYON)
 * ============================================================================ */
function ensureStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('tf7-repair-challenges-styles')) return;
  const style = document.createElement('style');
  style.id = 'tf7-repair-challenges-styles';
  style.textContent = `
    .tf7-ch-dialog {
      width: min(1040px, 96vw) !important;
      max-height: min(88vh, 840px) !important;
      background: var(--tf7-panel, #F3F1EB) !important;
      color: var(--tf7-ink, #15171A) !important;
      border: 1.5px solid var(--tf7-seam-strong, #A8A295) !important;
      border-radius: var(--tf7-r, 4px) !important;
      box-shadow: var(--tf7-elev-lg, 0 12px 32px rgba(0,0,0,0.35)) !important;
      font-family: var(--tf7-sans, 'Outfit', system-ui, sans-serif);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .tf7-ch-signal {
      height: 4px;
      width: 100%;
      background: var(--tf7-signal, linear-gradient(90deg, #0F6B63 0%, #14B8A6 55%, #F59E0B 100%));
      flex-shrink: 0;
    }
    .tf7-ch-tabs {
      display: flex;
      gap: 6px;
      padding: 10px 18px;
      background: var(--tf7-panel2, #E9E6DD);
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
      flex-wrap: wrap;
    }
    .tf7-ch-tab {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      padding: 7px 13px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink2, #32373D);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
    }
    .tf7-ch-tab:hover {
      background: var(--tf7-hover, #E0DCD1);
    }
    .tf7-ch-tab.active {
      background: var(--tf7-orange-bg, #0F6B63);
      color: #FFFFFF;
      border-color: var(--tf7-orange, #0F6B63);
    }
    .tf7-ch-tab-badge {
      font-size: 10px;
      padding: 1px 6px;
      border-radius: 3px;
      background: rgba(0, 0, 0, 0.14);
    }
    .tf7-ch-body {
      padding: 16px 18px 20px;
      overflow-y: auto;
      flex: 1 1 auto;
    }
    .tf7-ch-summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 11px 14px;
      margin-bottom: 14px;
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-radius: var(--tf7-r, 4px);
    }
    .tf7-ch-kpis {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
      align-items: center;
    }
    .tf7-ch-kpi {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .tf7-ch-kpi-lbl {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 10px;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ch-kpi-val {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 15px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
    }
    .tf7-ch-filters {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .tf7-ch-filter {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 11px;
      font-weight: 700;
      padding: 4px 9px;
      border-radius: 3px;
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink2, #32373D);
      cursor: pointer;
    }
    .tf7-ch-filter.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-ch-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      gap: 12px;
    }
    .tf7-ch-card {
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-left: 4px solid var(--tf7-orange, #0F6B63);
      border-radius: var(--tf7-r, 4px);
      padding: 12px 13px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .tf7-ch-card.is-solved {
      border-left-color: #16A34A;
    }
    .tf7-ch-card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 10px;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ch-pill-ok {
      background: #16A34A;
      color: #FFFFFF;
      padding: 2px 6px;
      border-radius: 3px;
      font-weight: 700;
    }
    .tf7-ch-pill-pts {
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      color: var(--tf7-ink2, #32373D);
      padding: 2px 6px;
      border-radius: 3px;
      font-weight: 700;
    }
    .tf7-ch-card-title {
      font-size: 14px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
      line-height: 1.3;
    }
    .tf7-ch-card-desc {
      font-size: 12px;
      color: var(--tf7-ink2, #32373D);
      line-height: 1.45;
      flex: 1 1 auto;
    }
    .tf7-ch-btn {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 8px 12px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-orange, #0F6B63);
      background: var(--tf7-orange-bg, #0F6B63);
      color: #FFFFFF;
      cursor: pointer;
      transition: background 140ms ease, transform 100ms ease;
    }
    .tf7-ch-btn:hover {
      background: var(--tf7-orange-hover, #DF4200);
    }
    .tf7-ch-btn.secondary {
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      border-color: var(--tf7-seam-strong, #A8A295);
    }
    .tf7-ch-btn.secondary:hover {
      background: var(--tf7-hover, #E0DCD1);
    }
    .tf7-ch-btn.success {
      background: #16A34A;
      border-color: #16A34A;
      color: #FFFFFF;
    }
    .tf7-ch-daily-wrap {
      display: grid;
      grid-template-columns: 1.45fr 1fr;
      gap: 14px;
    }
    @media (max-width: 760px) {
      .tf7-ch-daily-wrap, .tf7-ch-cert-wrap {
        grid-template-columns: 1fr !important;
      }
    }
    .tf7-ch-box {
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-radius: var(--tf7-r, 4px);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .tf7-ch-week {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 6px;
      margin-top: 4px;
    }
    .tf7-ch-day {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 10px;
      text-align: center;
      padding: 7px 4px;
      border-radius: 3px;
      border: 1px solid var(--tf7-seam, #CFCAC0);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ch-day.done {
      background: #16A34A;
      border-color: #16A34A;
      color: #FFFFFF;
      font-weight: 700;
    }
    .tf7-ch-day.today {
      outline: 2px solid var(--tf7-orange, #0F6B63);
      outline-offset: -1px;
    }
    .tf7-ch-cert-wrap {
      display: grid;
      grid-template-columns: 1fr 1.25fr;
      gap: 14px;
      align-items: start;
    }
    .tf7-ch-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .tf7-ch-field label {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ch-field input {
      font-family: var(--tf7-sans, 'Outfit', system-ui, sans-serif);
      font-size: 13px;
      padding: 9px 11px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
    }
    .tf7-ch-cert-preview {
      background: #FAF8F2;
      color: #15171A;
      border: 2px solid #15171A;
      border-radius: 4px;
      padding: 16px;
      position: relative;
      overflow: hidden;
      box-shadow: inset 0 0 0 4px #FAF8F2, inset 0 0 0 5px #CFCAC0;
    }
    .tf7-ch-cert-preview-bar {
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 5px;
      background: linear-gradient(90deg, #0F6B63 0%, #14B8A6 55%, #F59E0B 100%);
    }
    /* Sahne Üstü Kompakt Görev Çubuğu (#activeChallengeBar) */
    #activeChallengeBar {
      position: fixed;
      left: calc((100vw - var(--inspector-w, 340px)) * 0.5);
      bottom: 62px;
      transform: translateX(-50%);
      z-index: 1120;
      width: min(720px, calc(100vw - var(--inspector-w, 340px) - 80px));
      max-width: min(720px, calc(100vw - var(--inspector-w, 340px) - 80px));
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      border: 1.5px solid var(--tf7-orange, #0F6B63);
      border-radius: var(--tf7-r, 4px);
      box-shadow: var(--tf7-elev-lg, 0 10px 28px rgba(0,0,0,0.38));
      font-family: var(--tf7-sans, 'Outfit', system-ui, sans-serif);
      overflow: hidden;
      display: none;
    }
    body.inspector-closed #activeChallengeBar {
      left: 50%;
      width: min(720px, calc(100vw - 24px));
      max-width: calc(100vw - 24px);
    }
    @media (max-width: 900px) {
      #activeChallengeBar {
        left: 50%;
        width: min(720px, calc(100vw - 24px));
        max-width: calc(100vw - 24px);
      }
    }
    #activeChallengeBar.is-solved {
      border-color: #16A34A;
    }
    .tf7-cbar-main {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 9px 13px;
      flex-wrap: wrap;
    }
    .tf7-cbar-info {
      flex: 1 1 280px;
      min-width: 0;
    }
    .tf7-cbar-head {
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--tf7-orange, #0F6B63);
    }
    #activeChallengeBar.is-solved .tf7-cbar-head {
      color: #16A34A;
    }
    .tf7-cbar-title {
      font-size: 13px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
      margin-top: 2px;
    }
    .tf7-cbar-symptom {
      font-size: 11.5px;
      color: var(--tf7-ink2, #32373D);
      margin-top: 2px;
      line-height: 1.35;
    }
    .tf7-cbar-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .tf7-cbar-hint {
      padding: 7px 13px;
      background: var(--tf7-panel2, #E9E6DD);
      border-top: 1px dashed var(--tf7-seam-strong, #A8A295);
      font-size: 11.5px;
      color: var(--tf7-ink2, #32373D);
    }
    .tf7-cbar-feedback {
      padding: 7px 13px;
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 11px;
      font-weight: 700;
      border-top: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-cbar-feedback.ok {
      background: #132C1E;
      color: #C2FFD6;
    }
    .tf7-cbar-feedback.fail {
      background: #3A1616;
      color: #FECACA;
    }
  `;
  document.head.appendChild(style);
}

/* ============================================================================
 * A4 YATAY SERTİFİKA YAZDIRMA / PDF PENCERESİ
 * ============================================================================ */
function openPrintableCertificate({ studentName, schoolClass, stats }) {
  const safeName = escapeHTML((studentName || '').trim() || 'TYMM Fizik Araştırmacısı');
  const safeSchool = escapeHTML((schoolClass || '').trim() || 'TYMM Sanal Fizik Laboratuvarı');
  const dateStr = escapeHTML(formatDateTR(new Date()));
  const verifyCode = `TYMM-${hashString(`${safeName}|${dateStr}|${stats.solvedRepairCount}|${stats.streak.count}`).toString(36).toUpperCase().slice(0, 8)}`;

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>TYMM Sanal Fizik Laboratuvarı — Laboratuvar Sertifikası</title>
  <style>
    @page { size: A4 landscape; margin: 0; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: #1B1F25;
      font-family: 'Outfit', system-ui, -apple-system, 'Segoe UI', sans-serif;
      color: #15171A;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 18px;
    }
    .toolbar {
      margin-bottom: 14px;
      display: flex;
      gap: 10px;
    }
    .toolbar button {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 9px 16px;
      border-radius: 4px;
      border: 1px solid #0F6B63;
      background: #0F6B63;
      color: #fff;
      cursor: pointer;
    }
    .toolbar button.sec {
      background: #242A32;
      border-color: #525C6B;
    }
    .sheet {
      width: 297mm;
      height: 210mm;
      max-width: 100%;
      background: #F6F4EE;
      border: 3px solid #15171A;
      position: relative;
      padding: 14mm 16mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 20px 50px rgba(0,0,0,0.45);
      overflow: hidden;
    }
    .signal-bar {
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 7px;
      background: linear-gradient(90deg, #0F6B63 0%, #14B8A6 55%, #F59E0B 100%);
    }
    .inner-frame {
      position: absolute;
      inset: 8mm;
      border: 1.2px solid #A8A295;
      pointer-events: none;
    }
    .corner {
      position: absolute;
      width: 14px;
      height: 14px;
      border-color: #0F6B63;
      border-style: solid;
      pointer-events: none;
    }
    .c-tl { top: 6mm; left: 6mm; border-width: 3px 0 0 3px; }
    .c-tr { top: 6mm; right: 6mm; border-width: 3px 3px 0 0; }
    .c-bl { bottom: 6mm; left: 6mm; border-width: 0 0 3px 3px; }
    .c-br { bottom: 6mm; right: 6mm; border-width: 0 3px 3px 0; }
    .head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1.5px solid #CFCAC0;
      padding-bottom: 12px;
      position: relative;
      z-index: 2;
    }
    .brand {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #0F6B63;
      text-transform: uppercase;
    }
    .cert-h1 {
      font-size: 29px;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin: 4px 0 0;
    }
    .badge-box {
      font-family: 'JetBrains Mono', monospace;
      text-align: right;
      background: #0F1F23;
      color: #5EEAD4;
      padding: 8px 14px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
    }
    .center {
      text-align: center;
      padding: 10px 24px;
      position: relative;
      z-index: 2;
    }
    .lead {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #50565E;
    }
    .student {
      font-size: 40px;
      font-weight: 800;
      margin: 10px 0 4px;
      color: #15171A;
      border-bottom: 2px solid #0F6B63;
      display: inline-block;
      padding: 0 24px 4px;
    }
    .school {
      font-size: 16px;
      font-weight: 600;
      color: #32373D;
      margin-top: 6px;
    }
    .statement {
      font-size: 14px;
      line-height: 1.6;
      color: #32373D;
      max-width: 720px;
      margin: 14px auto 0;
    }
    .metrics {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin: 16px 0 6px;
      position: relative;
      z-index: 2;
    }
    .metric {
      background: #ECE9E0;
      border: 1px solid #CFCAC0;
      border-top: 3px solid #15171A;
      padding: 10px 12px;
      text-align: center;
    }
    .metric-val {
      font-family: 'JetBrains Mono', monospace;
      font-size: 20px;
      font-weight: 700;
      color: #15171A;
    }
    .metric-lbl {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      text-transform: uppercase;
      color: #50565E;
      margin-top: 3px;
    }
    .foot {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-top: 1.5px solid #CFCAC0;
      padding-top: 12px;
      position: relative;
      z-index: 2;
    }
    .sig {
      text-align: center;
      min-width: 190px;
    }
    .sig-line {
      border-bottom: 1.5px solid #15171A;
      height: 26px;
      margin-bottom: 5px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      color: #50565E;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding-bottom: 3px;
    }
    .sig-lbl {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      text-transform: uppercase;
      color: #50565E;
    }
    .meta {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      color: #50565E;
      text-align: center;
      line-height: 1.55;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { box-shadow: none; width: 297mm; height: 210mm; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" id="printCertificate">Yazdır / PDF Kaydet</button>
    <button type="button" class="sec" id="closeCertificate">Pencereyi Kapat</button>
  </div>
  <div class="sheet">
    <div class="signal-bar"></div>
    <div class="inner-frame"></div>
    <div class="corner c-tl"></div>
    <div class="corner c-tr"></div>
    <div class="corner c-bl"></div>
    <div class="corner c-br"></div>

    <div class="head">
      <div>
        <div class="brand">TYMM SANAL FİZİK LABORATUARI · BAŞARI BELGESİ</div>
        <h1 class="cert-h1">MÜHENDİSLİK &amp; DENEY SERTİFİKASI</h1>
      </div>
      <div class="badge-box">
        <div>${escapeHTML(stats.rank.badge)}</div>
        <div style="color:#fff;margin-top:2px;">${escapeHTML(stats.rank.title)}</div>
      </div>
    </div>

    <div class="center">
      <div class="lead">Bu belge aşağıda adı geçen öğrenciye takdim edilmiştir</div>
      <div class="student">${safeName}</div>
      <div class="school">${safeSchool}</div>
      <p class="statement">
        Türkiye Yüzyılı Maarif Modeli (9–12. Sınıf Fizik) dijital laboratuvar ortamında deneysel gözlem,
        arıza teşhisi ve mühendislik optimizasyonu görevlerindeki üstün katılım ve başarısı nedeniyle
        bu sertifikayı almaya hak kazanmıştır.
      </p>
    </div>

    <div class="metrics">
      <div class="metric">
        <div class="metric-val">${stats.solvedRepairCount} / ${REPAIR_CHALLENGES.length}</div>
        <div class="metric-lbl">Tamir Edilen Düzenek</div>
      </div>
      <div class="metric">
        <div class="metric-val">${stats.streak.count} GÜN</div>
        <div class="metric-lbl">Günlük Bulmaca Serisi</div>
      </div>
      <div class="metric">
        <div class="metric-val">${stats.visitedCount}</div>
        <div class="metric-lbl">Ziyaret Edilen Deney</div>
      </div>
      <div class="metric">
        <div class="metric-val">${stats.totalPoints} PUAN</div>
        <div class="metric-lbl">Toplam Mühendislik Puanı</div>
      </div>
    </div>

    <div class="foot">
      <div class="sig">
        <div class="sig-line">${dateStr}</div>
        <div class="sig-lbl">Düzenlenme Tarihi</div>
      </div>
      <div class="meta">
        <div>DOĞRULAMA KODU: <strong>${verifyCode}</strong></div>
        <div>TYMM Sanal Fizik Laboratuarı · 9–12. Sınıf Etkileşimli Fizik Laboratuvarı</div>
      </div>
      <div class="sig">
        <div class="sig-line">TYMM Sanal Fizik Laboratuarı</div>
        <div class="sig-lbl">Laboratuvar Koordinatörlüğü</div>
      </div>
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1120,height=790');
  if (!win) return false;
  win.opener = null;
  if (typeof DOMParser !== 'undefined') {
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const imported = win.document.importNode(parsed.documentElement, true);
    if (win.document.documentElement) {
      win.document.replaceChild(imported, win.document.documentElement);
    } else {
      win.document.appendChild(imported);
    }
  }
  win.document.getElementById('printCertificate')?.addEventListener('click', () => win.print());
  win.document.getElementById('closeCertificate').addEventListener('click', () => win.close());
  win.setTimeout(() => win.print(), 350);
  return true;
}

/* ============================================================================
 * ANA MODAL & AKTİF GÖREV ÇUBUĞU DENETLEYİCİSİ
 * ============================================================================ */
export function createChallengeHubModal({
  sims = [],
  getActiveSim,
  getSimState,
  onLoadChallenge,
  onAnnounce
} = {}) {
  let modalEl = null;
  let barEl = null;
  let activeTab = 'repair'; // 'repair' | 'daily' | 'cert'
  let gradeFilter = 'ALL';
  let activeChallenge = null; // { challenge, isDaily, dateKey, hintOpen, feedback, solvedNow }

  function getStats() {
    const solvedMap = loadSolvedMap();
    const solvedRepairCount = REPAIR_CHALLENGES.filter((c) => Boolean(solvedMap[c.id])).length;
    const totalPoints = Object.values(solvedMap).reduce(
      (sum, entry) => sum + Number(entry?.points || 0),
      0
    );
    const streak = loadStreak();
    const visitedCount = getVisitedSimCount();
    const rank = computeRank(solvedRepairCount, streak.count, visitedCount);
    return { solvedMap, solvedRepairCount, totalPoints, streak, visitedCount, rank };
  }

  function ensureModal() {
    ensureStyles();
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'challengeHubModal';
    modalEl.className = 'tf7-cm-backdrop';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-label', 'Tamir Görevleri, Günlük Bulmaca ve Laboratuvar Sertifikası');
    modalEl.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:1210', 'display:none',
      'align-items:center', 'justify-content:center', 'padding:18px',
      'background:rgba(2,6,23,0.68)', 'backdrop-filter:blur(8px)'
    ].join(';');
    modalEl.addEventListener('click', (ev) => {
      if (ev.target === modalEl) close();
    });
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function ensureBar() {
    ensureStyles();
    if (barEl) return barEl;
    barEl = document.createElement('div');
    barEl.id = 'activeChallengeBar';
    barEl.setAttribute('role', 'region');
    barEl.setAttribute('aria-label', 'Aktif Mühendislik Tamir Görevi');
    document.body.appendChild(barEl);
    return barEl;
  }

  function renderActiveBar() {
    const bar = ensureBar();
    if (!activeChallenge) {
      bar.style.display = 'none';
      bar.innerHTML = '';
      return;
    }
    const { challenge, isDaily, hintOpen, feedback, solvedNow } = activeChallenge;
    bar.style.display = 'block';
    bar.classList.toggle('is-solved', Boolean(solvedNow));

    bar.innerHTML = `
      <div class="tf7-ch-signal"></div>
      <div class="tf7-cbar-main">
        <div class="tf7-cbar-info">
          <div class="tf7-cbar-head">
            <span>${isDaily ? 'GÜNLÜK FİZİK BULMACASI' : 'ARIZA TAMİR GÖREVİ'}</span>
            <span>·</span>
            <span>${escapeHTML(challenge.code)} (${challenge.grade}. SINIF)</span>
            ${solvedNow ? '<span>· TAMİR EDİLDİ ✓</span>' : ''}
          </div>
          <div class="tf7-cbar-title">${formatMathHTML(challenge.title)}</div>
          <div class="tf7-cbar-symptom">${formatMathHTML(challenge.symptom)}</div>
        </div>
        <div class="tf7-cbar-actions">
          <button type="button" class="tf7-ch-btn secondary" data-cbar-hint="1">
            ${hintOpen ? 'İpucunu Gizle' : 'İpucu'}
          </button>
          <button type="button" class="tf7-ch-btn ${solvedNow ? 'success' : ''}" data-cbar-verify="1">
            ${solvedNow ? 'Tekrar Doğrula' : 'Tamiri Kontrol Et'}
          </button>
          <button type="button" class="tf7-ch-btn secondary" data-cbar-hub="1" title="Görev Merkezine Dön">
            Görevler
          </button>
          <button type="button" class="tf7-ch-btn secondary" data-cbar-close="1" title="Görev Çubuğunu Kapat">
            ×
          </button>
        </div>
      </div>
      ${hintOpen ? `<div class="tf7-cbar-hint"><strong>İpucu:</strong> ${formatMathHTML(challenge.hint)}</div>` : ''}
      ${feedback ? `<div class="tf7-cbar-feedback ${feedback.ok ? 'ok' : 'fail'}">${formatMathHTML(feedback.text)}</div>` : ''}
    `;

    bar.querySelector('[data-cbar-hint]')?.addEventListener('click', () => {
      activeChallenge.hintOpen = !activeChallenge.hintOpen;
      renderActiveBar();
    });
    bar.querySelector('[data-cbar-verify]')?.addEventListener('click', verifyCurrentChallenge);
    bar.querySelector('[data-cbar-hub]')?.addEventListener('click', () => open(isDaily ? 'daily' : 'repair'));
    bar.querySelector('[data-cbar-close]')?.addEventListener('click', clearActiveChallenge);
  }

  function startChallenge(challenge, { isDaily = false, dateKey = null } = {}) {
    const sim = sims.find((s) => s.code === challenge.code);
    if (!sim) {
      onAnnounce?.(`Simülasyon bulunamadı: ${challenge.code}`);
      return false;
    }
    activeChallenge = {
      challenge,
      isDaily,
      dateKey: dateKey || getLocalDateKey(),
      hintOpen: false,
      feedback: null,
      solvedNow: false
    };
    close();
    onLoadChallenge?.(sim, { ...challenge.brokenValues });
    renderActiveBar();
    onAnnounce?.(`Görev yüklendi: ${challenge.title} (${challenge.code})`);
    return true;
  }

  function verifyCurrentChallenge() {
    if (!activeChallenge) return false;
    const { challenge, isDaily, dateKey } = activeChallenge;
    const currentSim = getActiveSim?.();
    if (!currentSim || currentSim.code !== challenge.code) {
      activeChallenge.feedback = {
        ok: false,
        text: `Bu görevi doğrulamak için "${challenge.code}" deneyinde olmalısınız.`
      };
      renderActiveBar();
      return false;
    }
    const state = getSimState?.();
    let measured = null;
    try {
      measured = typeof currentSim.measure === 'function' ? currentSim.measure(state) : null;
    } catch (_) {
      measured = null;
    }

    let ok = false;
    try {
      ok = Boolean(challenge.verify(state, measured));
    } catch (_) {
      ok = false;
    }

    if (ok) {
      const { isNew } = saveSolvedEntry(challenge.id, challenge.points);
      let extraMsg = isNew ? `+${challenge.points} puan kazanıldı!` : 'Görev tekrar doğrulandı!';
      if (isDaily) {
        const { streak, incremented } = recordDailySolved(dateKey);
        if (incremented) {
          extraMsg += ` Günlük Seri: ${streak.count} gün!`;
        }
      }
      const stats = getStats();
      activeChallenge.solvedNow = true;
      activeChallenge.feedback = {
        ok: true,
        text: `TAMİR BAŞARILI ✓ — ${extraMsg} (${stats.solvedRepairCount}/${REPAIR_CHALLENGES.length} düzenek · ${stats.rank.title})`
      };
      onAnnounce?.(`Tebrikler! "${challenge.title}" tamir edildi. ${extraMsg}`);
    } else {
      activeChallenge.feedback = {
        ok: false,
        text: 'HENÜZ TAMİR EDİLMEDİ — Parametreleri ayarlayıp tekrar "Tamiri Kontrol Et" düğmesine basın.'
      };
      onAnnounce?.('Düzenek henüz hedef koşulu sağlamıyor. İpucunu kontrol edebilirsiniz.');
    }
    renderActiveBar();
    return ok;
  }

  function clearActiveChallenge() {
    activeChallenge = null;
    renderActiveBar();
  }

  function renderRepairTab(stats) {
    const grades = ['ALL', 9, 10, 11, 12];
    const filtered = REPAIR_CHALLENGES.filter(
      (c) => gradeFilter === 'ALL' || c.grade === Number(gradeFilter)
    );

    const filterHtml = grades.map((g) => `
      <button type="button" class="tf7-ch-filter${String(gradeFilter) === String(g) ? ' active' : ''}" data-ch-grade="${g}">
        ${g === 'ALL' ? 'Tümü (10)' : `${g}. Sınıf`}
      </button>
    `).join('');

    const cardsHtml = filtered.map((ch) => {
      const isSolved = Boolean(stats.solvedMap[ch.id]);
      return `
        <div class="tf7-ch-card${isSolved ? ' is-solved' : ''}">
          <div class="tf7-ch-card-top">
            <span>${ch.grade}. SINIF · ${escapeHTML(ch.code)}</span>
            ${isSolved
              ? '<span class="tf7-ch-pill-ok">TAMİR EDİLDİ ✓</span>'
              : `<span class="tf7-ch-pill-pts">+${ch.points} PUAN</span>`}
          </div>
          <div class="tf7-ch-card-title">${formatMathHTML(ch.title)}</div>
          <div class="tf7-ch-card-desc">${formatMathHTML(ch.symptom)}</div>
          <button type="button" class="tf7-ch-btn${isSolved ? ' secondary' : ''}" data-load-repair="${escapeHTML(ch.id)}">
            ${isSolved ? 'Tekrar Düzeneği Yükle' : 'Düzeneği Yükle'}
          </button>
        </div>
      `;
    }).join('');

    return `
      <div class="tf7-ch-summary">
        <div class="tf7-ch-kpis">
          <div class="tf7-ch-kpi">
            <span class="tf7-ch-kpi-lbl">Tamir İlerlemesi</span>
            <span class="tf7-ch-kpi-val">${stats.solvedRepairCount} / ${REPAIR_CHALLENGES.length}</span>
          </div>
          <div class="tf7-ch-kpi">
            <span class="tf7-ch-kpi-lbl">Mühendislik Puanı</span>
            <span class="tf7-ch-kpi-val">${stats.totalPoints}</span>
          </div>
          <div class="tf7-ch-kpi">
            <span class="tf7-ch-kpi-lbl">Unvan / Rozet</span>
            <span class="tf7-ch-kpi-val">${escapeHTML(stats.rank.badge)} · ${escapeHTML(stats.rank.title)}</span>
          </div>
        </div>
        <div class="tf7-ch-filters">${filterHtml}</div>
      </div>
      <div class="tf7-ch-grid">${cardsHtml}</div>
    `;
  }

  function renderDailyTab(stats) {
    const { dateKey, challenge } = getDailyChallenge(new Date());
    const todayDone = stats.streak.lastSolvedDate === dateKey;
    const historySet = new Set(stats.streak.history || []);

    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const k = getLocalDateKey(dt);
      const dayLbl = dt.toLocaleDateString('tr-TR', { weekday: 'short' });
      const done = historySet.has(k);
      last7.push(`
        <div class="tf7-ch-day${done ? ' done' : ''}${k === dateKey ? ' today' : ''}" title="${k}">
          <div>${escapeHTML(dayLbl)}</div>
          <div style="margin-top:2px;">${done ? '✓' : dt.getDate()}</div>
        </div>
      `);
    }

    return `
      <div class="tf7-ch-daily-wrap">
        <div class="tf7-ch-box" style="border-left:4px solid ${todayDone ? '#16A34A' : 'var(--tf7-orange, #0F6B63)'};">
          <div class="tf7-ch-card-top">
            <span>GÜNÜN BULMACASI · ${escapeHTML(formatDateTR(new Date()))}</span>
            ${todayDone
              ? '<span class="tf7-ch-pill-ok">BUGÜN TAMAMLANDI ✓</span>'
              : `<span class="tf7-ch-pill-pts">+${challenge.points} PUAN</span>`}
          </div>
          <div style="font-size:18px;font-weight:800;color:var(--tf7-ink,#15171A);">${formatMathHTML(challenge.title)}</div>
          <div style="font-family:var(--tf7-mono,monospace);font-size:11px;color:var(--tf7-mut,#50565E);">
            ${challenge.grade}. Sınıf · ${escapeHTML(challenge.code)}
          </div>
          <div style="font-size:13px;line-height:1.5;color:var(--tf7-ink2,#32373D);">
            ${formatMathHTML(challenge.symptom)}
          </div>
          <div style="margin-top:6px;">
            <button type="button" class="tf7-ch-btn${todayDone ? ' success' : ''}" data-load-daily="1">
              ${todayDone ? 'Günün Bulmacasını Tekrar Aç' : 'Günün Bulmacasını Yükle'}
            </button>
          </div>
        </div>

        <div class="tf7-ch-box">
          <div class="tf7-ch-card-top">
            <span>GÜNLÜK SERİ (STREAK)</span>
            <span>HAVUZ: ${DAILY_CHALLENGE_POOL.length} GÖREV</span>
          </div>
          <div class="tf7-ch-kpis" style="margin:4px 0;">
            <div class="tf7-ch-kpi">
              <span class="tf7-ch-kpi-lbl">Güncel Seri</span>
              <span class="tf7-ch-kpi-val" style="font-size:22px;color:var(--tf7-orange,#0F6B63);">${stats.streak.count} Gün</span>
            </div>
            <div class="tf7-ch-kpi">
              <span class="tf7-ch-kpi-lbl">En İyi Seri</span>
              <span class="tf7-ch-kpi-val" style="font-size:22px;">${stats.streak.best} Gün</span>
            </div>
          </div>
          <div style="font-family:var(--tf7-mono,monospace);font-size:10px;text-transform:uppercase;color:var(--tf7-mut,#50565E);">
            Son 7 Günlük Aktivite
          </div>
          <div class="tf7-ch-week">${last7.join('')}</div>
          <div style="font-size:11.5px;color:var(--tf7-mut,#50565E);line-height:1.45;margin-top:4px;">
            Her takvim gününde 14 görevlik havuzdan deterministik yeni bir bulmaca seçilir. Arka arkaya günlerde çözerek serinizi büyütün.
          </div>
        </div>
      </div>
    `;
  }

  function renderCertTab(stats) {
    const profile = safeReadJSON(STORAGE_CERT, { studentName: '', schoolClass: '' });
    const nameVal = profile.studentName || '';
    const schoolVal = profile.schoolClass || '';

    return `
      <div class="tf7-ch-cert-wrap">
        <div class="tf7-ch-box">
          <div class="tf7-ch-card-top">
            <span>SERTİFİKA BİLGİLERİ</span>
            <span>A4 YATAY · PDF</span>
          </div>
          <div class="tf7-ch-field">
            <label for="tf7CertName">Öğrenci Ad Soyad</label>
            <input id="tf7CertName" type="text" placeholder="Örn. Zeynep Kaya" value="${escapeHTML(nameVal)}" maxlength="64" />
          </div>
          <div class="tf7-ch-field">
            <label for="tf7CertSchool">Okul / Sınıf</label>
            <input id="tf7CertSchool" type="text" placeholder="Örn. Atatürk Anadolu Lisesi · 10-A" value="${escapeHTML(schoolVal)}" maxlength="80" />
          </div>
          <div class="tf7-ch-kpis" style="padding:8px 0 4px;">
            <div class="tf7-ch-kpi">
              <span class="tf7-ch-kpi-lbl">Tamir</span>
              <span class="tf7-ch-kpi-val">${stats.solvedRepairCount}/${REPAIR_CHALLENGES.length}</span>
            </div>
            <div class="tf7-ch-kpi">
              <span class="tf7-ch-kpi-lbl">Seri</span>
              <span class="tf7-ch-kpi-val">${stats.streak.count} Gün</span>
            </div>
            <div class="tf7-ch-kpi">
              <span class="tf7-ch-kpi-lbl">Ziyaret</span>
              <span class="tf7-ch-kpi-val">${stats.visitedCount} Deney</span>
            </div>
          </div>
          <button type="button" class="tf7-ch-btn" id="btnPrintCertPdf">
            Sertifikayı Yazdır / PDF Kaydet
          </button>
        </div>

        <div class="tf7-ch-cert-preview">
          <div class="tf7-ch-cert-preview-bar"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-family:'JetBrains Mono',monospace;font-size:10px;color:#0F6B63;font-weight:700;margin-top:4px;">
            <span>TYMM SANAL FİZİK LABORATUARI</span>
            <span style="background:#0F1F23;color:#5EEAD4;padding:2px 7px;border-radius:3px;">${escapeHTML(stats.rank.badge)}</span>
          </div>
          <div style="text-align:center;margin:14px 0 10px;">
            <div style="font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:0.08em;color:#50565E;">
              LABORATUVAR BAŞARI SERTİFİKASI
            </div>
            <div id="tf7CertPreviewName" style="font-size:22px;font-weight:800;margin:6px 0 2px;border-bottom:2px solid #0F6B63;display:inline-block;padding:0 14px 2px;">
              ${escapeHTML(nameVal.trim() || 'TYMM Fizik Araştırmacısı')}
            </div>
            <div id="tf7CertPreviewSchool" style="font-size:12px;color:#32373D;margin-top:4px;">
              ${escapeHTML(schoolVal.trim() || 'TYMM Sanal Fizik Laboratuarı')}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px;text-align:center;font-family:'JetBrains Mono',monospace;">
            <div style="background:#ECE9E0;padding:8px 6px;border-top:2px solid #15171A;">
              <div style="font-size:14px;font-weight:700;">${stats.solvedRepairCount}/${REPAIR_CHALLENGES.length}</div>
              <div style="font-size:9px;color:#50565E;">TAMİR</div>
            </div>
            <div style="background:#ECE9E0;padding:8px 6px;border-top:2px solid #15171A;">
              <div style="font-size:14px;font-weight:700;">${stats.streak.count} GÜN</div>
              <div style="font-size:9px;color:#50565E;">SERİ</div>
            </div>
            <div style="background:#ECE9E0;padding:8px 6px;border-top:2px solid #15171A;">
              <div style="font-size:14px;font-weight:700;">${stats.visitedCount}</div>
              <div style="font-size:9px;color:#50565E;">DENEY</div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;font-family:'JetBrains Mono',monospace;font-size:9.5px;color:#50565E;margin-top:12px;padding-top:8px;border-top:1px solid #CFCAC0;">
            <span>${escapeHTML(formatDateTR(new Date()))}</span>
            <span>${escapeHTML(stats.rank.title)}</span>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    const root = ensureModal();
    const stats = getStats();
    const { dateKey } = getDailyChallenge(new Date());
    const dailyDone = stats.streak.lastSolvedDate === dateKey;

    let bodyHtml = '';
    if (activeTab === 'repair') bodyHtml = renderRepairTab(stats);
    else if (activeTab === 'daily') bodyHtml = renderDailyTab(stats);
    else bodyHtml = renderCertTab(stats);

    root.innerHTML = `
      <div class="tf7-cm-dialog tf7-ch-dialog">
        <div class="tf7-ch-signal"></div>
        <div class="tf7-cm-header">
          <div>
            <div class="tf7-cm-title">Görevler &amp; Sertifika Merkezi</div>
          </div>
          <button type="button" id="btnCloseChallengeHub" class="tf7-cm-close">Kapat</button>
        </div>
        <div class="tf7-ch-tabs" role="tablist">
          <button type="button" role="tab" aria-selected="${activeTab === 'repair'}" class="tf7-ch-tab${activeTab === 'repair' ? ' active' : ''}" data-ch-tab="repair">
            <span>Bozuk Düzeneği Tamir Et</span>
            <span class="tf7-ch-tab-badge">${stats.solvedRepairCount}/10</span>
          </button>
          <button type="button" role="tab" aria-selected="${activeTab === 'daily'}" class="tf7-ch-tab${activeTab === 'daily' ? ' active' : ''}" data-ch-tab="daily">
            <span>Günlük Fizik Bulmacası</span>
            <span class="tf7-ch-tab-badge">${dailyDone ? '✓' : 'YENİ'} · ${stats.streak.count}G</span>
          </button>
          <button type="button" role="tab" aria-selected="${activeTab === 'cert'}" class="tf7-ch-tab${activeTab === 'cert' ? ' active' : ''}" data-ch-tab="cert">
            <span>Laboratuvar Sertifikası</span>
            <span class="tf7-ch-tab-badge">PDF</span>
          </button>
        </div>
        <div class="tf7-ch-body">${bodyHtml}</div>
      </div>
    `;

    root.querySelector('#btnCloseChallengeHub')?.addEventListener('click', close);
    root.querySelectorAll('[data-ch-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-ch-tab') || 'repair';
        render();
      });
    });

    // Sekme 1 olayları
    root.querySelectorAll('[data-ch-grade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        gradeFilter = btn.getAttribute('data-ch-grade') || 'ALL';
        render();
      });
    });
    root.querySelectorAll('[data-load-repair]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-load-repair');
        const ch = REPAIR_CHALLENGES.find((x) => x.id === id);
        if (ch) startChallenge(ch, { isDaily: false });
      });
    });

    // Sekme 2 olayları
    root.querySelector('[data-load-daily]')?.addEventListener('click', () => {
      const daily = getDailyChallenge(new Date());
      startChallenge(daily.challenge, { isDaily: true, dateKey: daily.dateKey });
    });

    // Sekme 3 olayları
    const nameInput = root.querySelector('#tf7CertName');
    const schoolInput = root.querySelector('#tf7CertSchool');
    const prevName = root.querySelector('#tf7CertPreviewName');
    const prevSchool = root.querySelector('#tf7CertPreviewSchool');
    const syncCertProfile = () => {
      const studentName = nameInput?.value || '';
      const schoolClass = schoolInput?.value || '';
      safeWriteJSON(STORAGE_CERT, { studentName, schoolClass });
      if (prevName) prevName.textContent = studentName.trim() || 'TYMM Fizik Araştırmacısı';
      if (prevSchool) prevSchool.textContent = schoolClass.trim() || 'TYMM Sanal Fizik Laboratuarı';
    };
    nameInput?.addEventListener('input', syncCertProfile);
    schoolInput?.addEventListener('input', syncCertProfile);

    root.querySelector('#btnPrintCertPdf')?.addEventListener('click', () => {
      syncCertProfile();
      const opened = openPrintableCertificate({
        studentName: nameInput?.value || '',
        schoolClass: schoolInput?.value || '',
        stats: getStats()
      });
      if (!opened) {
        onAnnounce?.('Sertifika penceresi açılamadı. Lütfen tarayıcı açılır pencere (popup) iznini kontrol edin.');
      } else {
        onAnnounce?.('A4 yatay laboratuvar sertifikası yazdırma penceresi açıldı.');
      }
    });
  }

  let isModalOpen = false;
  let openerEl = null;
  function handleModalKeyDown(ev) {
    if (!isModalOpen) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      close();
      return;
    }
    trapDialogTabKey(ev, modalEl);
  }

  function open(tab) {
    if (tab === 'repair' || tab === 'daily' || tab === 'cert') {
      activeTab = tab;
    }
    const root = ensureModal();
    if (!isModalOpen) openerEl = captureFocusOpener();
    isModalOpen = true;
    root.style.display = 'flex';
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleModalKeyDown, true);
    }
    render();
    focusDialogInitial(root, root.querySelector('#btnCloseChallengeHub'));
  }

  function close() {
    const wasOpen = isModalOpen;
    isModalOpen = false;
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', handleModalKeyDown, true);
    }
    if (modalEl) modalEl.style.display = 'none';
    if (wasOpen) restoreFocusOpener(openerEl);
    openerEl = null;
  }

  return {
    open,
    close,
    getStats,
    getActiveChallenge: () => activeChallenge,
    clearActiveChallenge
  };
}
