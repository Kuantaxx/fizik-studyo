/**
 * 9. Sınıf Fizik — FİZ.9.1.1 (Altı Disiplin, Tek Fizik)
 * MEB TYMM: FİZ.9.1.1 • FBAB10 Tümevarımsal Akıl Yürütme
 * Sade, tutamaç karmaşasız sınıf içi tasarım:
 *  - Ekran 1: 6 resmi MEB disiplini — yalnızca doğal sürüklenen yerlerde temiz tutamaç, tüm ayarlar sağ panelde net
 *  - Ekran 2: Tutamaçsız tertemiz Ortak Kavramlar ve Fizik Tanımı ekranı
 */
import { clamp, lerp, fmt } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import {
  drawSkyBackdrop,
  drawGlassVessel,
  drawThermalSource,
  drawMicroLens,
  drawFlowStreamlines,
  drawInstrumentPill,
  drawContactShadow,
  drawStatusBanner,
  getLabPhoto,
  drawLabPhoto,
  getStageLayout,
  drawWrappedText,
  drawStageHeader,
  drawStageFooter,
  drawStudioIcon
} from './g9_visual_kit.js';

const WORLD_ICON_KEYS = {
  muzik: 'music',
  biyoloji: 'biology',
  sanat: 'art',
  kimya: 'chemistry',
  astronomi: 'astronomy',
  matematik: 'math'
};

const PILLAR_COLORS = {
  madde: '#ea580c',
  enerji: '#d97706',
  uzay: '#2563eb',
  zaman: '#0f766e'
};

export const WORLDS = [
  {
    id: 'muzik',
    short: 'Müzik',
    subtitle: 'Tel boyu & frekans',
    label: '1. Müzik · Tel Boyu ve Ses İnceliği',
    task: 'Görev: Tel Boyu sürgüsünü (veya köprüyü) 35 cm altına indir; sesin nasıl inceldiğini dinle.',
    doneMsg: '✓ Tamamlandı! Tel kısaldıkça daha hızlı titreşir ve ses incelir.',
    accent: PILLAR_COLORS.zaman,
    summary: 'Madde: Çelik tel · Enerji: Ses dalgası · Uzay: Tel boyu · Zaman: Saniyedeki titreşim'
  },
  {
    id: 'biyoloji',
    short: 'Biyoloji',
    subtitle: 'Göz merceği & odak',
    label: '2. Biyoloji · Göz Merceği ve Net Görme',
    task: 'Görev: Sağ panelden "Göz Merceği Odak Ayarı" sürgüsünü oynatarak bulanık görüntüyü netleştir.',
    doneMsg: '✓ Tamamlandı! Göz merceği ışığı tam retinaya odaklayınca görüntü netleşir.',
    accent: PALETTE.emerald,
    summary: 'Madde: Göz merceği · Enerji: Işık ışınları · Uzay: Odak mesafesi · Zaman: Anlık uyum'
  },
  {
    id: 'sanat',
    short: 'Görsel Sanatlar',
    subtitle: 'Işık & boya rengi',
    label: '3. Görsel Sanatlar · Işık ve Boya Rengi',
    task: 'Görev: Sağ panelden Stüdyo Işığını "Mavi Işık" yap; kırmızı boyalı tuvalin neden siyaha döndüğünü gör.',
    doneMsg: '✓ Tamamlandı! Kırmızı boya mavi ışığı yansıtmaz, soğurur; bu yüzden siyah görünür.',
    accent: PALETTE.orange,
    summary: 'Madde: Boya pigmenti · Enerji: Yansıyan ışık · Uzay: Işın yolu · Zaman: Işık dalgası'
  },
  {
    id: 'kimya',
    short: 'Kimya',
    subtitle: 'Sıcaklık & çözünme',
    label: '4. Kimya · Sıcaklık ve Şekerin Çözünmesi',
    task: 'Görev: Sağ panelden Su Sıcaklığını 70 °C üzerine çıkar; dipteki şeker kristallerinin çözünmesini izle.',
    doneMsg: '✓ Tamamlandı! Su ısındıkça tanecikler hızlanır ve şeker çok daha çabuk çözünür.',
    accent: PILLAR_COLORS.enerji,
    summary: 'Madde: Su ve şeker · Enerji: Isı ve hareket · Uzay: Sıvı içi yayılım · Zaman: Çözünme süresi'
  },
  {
    id: 'astronomi',
    short: 'Astronomi',
    subtitle: 'Yıldız ışığı & süre',
    label: '5. Astronomi · Yıldız Işığı ve Uzaklık',
    task: 'Görev: Sağ panelden Gök Cismini değiştir (Proxima veya Andromeda seç); ışığın yolculuk süresini karşılaştır.',
    doneMsg: '✓ Tamamlandı! Gök cismi uzaklaştıkça ışığın bize ulaşması yıllar alır; geçmişi görürüz.',
    accent: '#6366f1',
    summary: 'Madde: Yıldız ve Dünya · Enerji: Yıldız ışığı · Uzay: Gök uzaklığı · Zaman: Yolculuk süresi'
  },
  {
    id: 'matematik',
    short: 'Matematik',
    subtitle: 'Konum–zaman grafiği',
    label: '6. Matematik · Hareket ve Konum–Zaman Grafiği',
    task: 'Görev: Grafikteki noktalardan birini (veya sağdaki konum sürgülerini) değiştir; arabanın hareketini izle.',
    doneMsg: '✓ Tamamlandı! Grafikteki eğim arabanın hızlandığını, durduğunu veya geri döndüğünü gösterir.',
    accent: '#2563eb',
    summary: 'Madde: Raydaki araba · Enerji: Hareket enerjisi · Uzay: Konum · Zaman: Geçen süre'
  }
];

export const ASTRO_TARGETS = [
  { name: 'Ay', distLabel: '384 400 km', timeLabel: '1.28 saniye', logDist: 5.58, color: '#cbd5e1', radius: 0.56, kind: 'moon' },
  { name: 'Güneş', distLabel: '150 milyon km', timeLabel: '8.3 dakika', logDist: 8.18, color: '#f59e0b', radius: 0.72, kind: 'sun' },
  { name: 'Proxima Centauri', distLabel: '40 trilyon km', timeLabel: '4.24 yıl', logDist: 13.60, color: '#f97316', radius: 0.62, kind: 'redstar' },
  { name: 'Andromeda Gökadası', distLabel: '2.4×10¹⁹ km', timeLabel: '2.5 milyon yıl', logDist: 19.38, color: '#818cf8', radius: 0.76, kind: 'galaxy' }
];

export const LAMP_RGB = [
  { id: 'beyaz', label: 'Beyaz Işık', r: 1, g: 1, b: 1, hex: '#f8fafc', glow: '#fef08a' },
  { id: 'kirmizi', label: 'Kırmızı Işık', r: 1, g: 0, b: 0, hex: '#ef4444', glow: '#ef4444' },
  { id: 'yesil', label: 'Yeşil Işık', r: 0, g: 1, b: 0, hex: '#22c55e', glow: '#22c55e' },
  { id: 'mavi', label: 'Mavi Işık', r: 0, g: 0, b: 1, hex: '#3b82f6', glow: '#3b82f6' }
];

export const PIGMENT_RGB = [
  { id: 'kirmizi', label: 'Kırmızı Boya', r: 1, g: 0, b: 0, hex: '#dc2626' },
  { id: 'yesil', label: 'Yeşil Boya', r: 0, g: 1, b: 0, hex: '#16a34a' },
  { id: 'mavi', label: 'Mavi Boya', r: 0, g: 0, b: 1, hex: '#2563eb' },
  { id: 'sari', label: 'Sarı Boya', r: 1, g: 1, b: 0, hex: '#eab308' }
];

const CORE_CHOICES = [
  { value: 0, label: '— Ortak kavram grubunu seç —', correct: false },
  { value: 1, label: 'Yalnızca canlı varlıklar ve hücreler', correct: false, feedback: 'Müzik teli, yıldız ışığı ve raydaki araba cansızdır; daha kapsayıcı olmalı.' },
  { value: 2, label: 'Yalnızca ses, ışık ve renk', correct: false, feedback: 'Kimyadaki ısıyı ve matematikteki hareketi dışarıda bırakıyor; temel kavramları düşün.' },
  { value: 3, label: 'Madde, enerji, uzay ve zaman', correct: true, feedback: '✓ Doğru! Fizik; madde, enerji, uzay ve zaman arasındaki etkileşimleri inceleyen temel bilimdir.' },
  { value: 4, label: 'Yalnızca formüller ve grafikler', correct: false, feedback: 'Formüller sadece dildir; fizik doğrudan doğadaki madde ve enerji olaylarını inceler.' }
];

const PILLAR_CARDS = [
  { k: 'MADDE', desc: 'Tel, mercek, boya, şeker, yıldız, araba', color: PILLAR_COLORS.madde },
  { k: 'ENERJİ', desc: 'Ses, ışık, ısı ve hareket aktarımı', color: PILLAR_COLORS.enerji },
  { k: 'UZAY', desc: 'Tel boyu, odak, konum ve gök uzaklığı', color: PILLAR_COLORS.uzay },
  { k: 'ZAMAN', desc: 'Titreşim, ışık yolculuğu ve geçen süre', color: PILLAR_COLORS.zaman }
];

function observedColorName(r, g, b) {
  if (r && g && b) return { name: 'Beyaz', hex: '#f8fafc', reflPct: 95 };
  if (r && g) return { name: 'Sarı', hex: '#eab308', reflPct: 68 };
  if (r && b) return { name: 'Magenta', hex: '#d946ef', reflPct: 62 };
  if (g && b) return { name: 'Camgöbeği', hex: '#06b6d4', reflPct: 65 };
  if (r) return { name: 'Kırmızı', hex: '#ef4444', reflPct: 38 };
  if (g) return { name: 'Yeşil', hex: '#22c55e', reflPct: 40 };
  if (b) return { name: 'Mavi', hex: '#3b82f6', reflPct: 35 };
  return { name: 'Siyah (Işık Soğuruldu)', hex: '#0f172a', reflPct: 4 };
}

function noteNameFromFreq(freq) {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const midi = Math.round(69 + 12 * Math.log2(Math.max(40, freq) / 440));
  const octave = Math.floor(midi / 12) - 1;
  return `${names[((midi % 12) + 12) % 12]}${octave}`;
}

function playPluckAudio(freq) {
  try {
    if (typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!window.__fiz911AudioCtx) window.__fiz911AudioCtx = new AC();
    const ac = window.__fiz911AudioCtx;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.68);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.72);
    osc2.stop(now + 0.72);
  } catch (_) {}
}

function isWorldTaskDone(st, wIdx) {
  if (wIdx === 0) return Number(st.stringLen ?? 52) <= 35;
  if (wIdx === 1) {
    const d = clamp(Number(st.objDist) || 2.2, 1.0, 4.0);
    const fPower = clamp(Number(st.lensFocus) || 38, 20, 100);
    const ideal = clamp(82 - (d - 1.0) * 14, 30, 90);
    return Math.abs(fPower - ideal) <= 6;
  }
  if (wIdx === 2) {
    const lamp = LAMP_RGB[clamp(Math.round(Number(st.lampIdx) || 0), 0, LAMP_RGB.length - 1)];
    const pig = PIGMENT_RGB[clamp(Math.round(Number(st.pigmentIdx) || 0), 0, PIGMENT_RGB.length - 1)];
    return !(lamp.r & pig.r) && !(lamp.g & pig.g) && !(lamp.b & pig.b);
  }
  if (wIdx === 3) return Number(st.tempC ?? 24) >= 70;
  if (wIdx === 4) return Math.round(Number(st.targetIdx) ?? 0) >= 2;
  const n1 = Number(st.mNode1 ?? 3);
  const n2 = Number(st.mNode2 ?? 6);
  const n3 = Number(st.mNode3 ?? 9);
  return Math.abs(n1 - 3) > 0.25 || Math.abs(n2 - 6) > 0.25 || Math.abs(n3 - 9) > 0.25;
}

export const GRADE9_SIX_WORLDS = [
  {
    code: 'FİZ.9.1.1',
    outcomeCode: 'FİZ.9.1.1',
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    supports3D: false,
    title: 'Fizik Bilimi ve Diğer Disiplinlerle İlişkisi',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'Fizik biliminin astronomi, biyoloji, görsel sanatlar, kimya, matematik ve müzik gibi disiplinlerle ilişkilerini belirleyerek fizik biliminin tanımına tümevarımsal akıl yürütmeyle ulaşır.',
    context: 'Müzik, biyoloji, görsel sanatlar, kimya, astronomi ve matematikten birer canlı olayı dene. Her olayda neyin değiştiğini gözlemle, ardından hepsinin ortak yönünden fizik biliminin tanımına ulaş.',
    study(state, notes) {
      const wIdx = clamp(Math.round(Number(state.worldIdx) || 0), 0, WORLDS.length - 1);
      const world = WORLDS[wIdx];
      const solved = state.solvedWorlds instanceof Set ? state.solvedWorlds : new Set();
      const defSolved = Math.round(Number(state.coreChoice) || 0) === 3;
      const collecting = notes.size < 2 || solved.size < 2;
      return {
        title: 'Altı Disiplinden Fizik Tanımına',
        capture: (state.activeScreen || 'worlds') === 'worlds' ? world.short : null,
        nextScreen: collecting ? 'worlds' : 'synthesis',
        reading: (state.activeScreen || 'worlds') === 'worlds'
          ? `${world.short}: ${world.task}`
          : 'İncelediğin tüm disiplinlerde ortak olan temel kavram grubunu sağ panelden seçip fizik tanımına ulaş.',
        records: [...solved].map(id => {
          const w = WORLDS.find(x => x.id === id);
          return w ? `${w.short} · ${w.summary}` : id;
        }),
        missing: notes.size < 2
          ? `1. sekmede en az 2 farklı disiplinden ölçüm kaydet (${notes.size}/2).`
          : solved.size < 2
            ? `En az 2 farklı disiplinin görevini tamamla (${solved.size}/2).`
            : !defSolved
              ? '2. sekmede sağ panelden doğru ortak kavram grubunu seç.'
              : '',
        prompts: [
          'Denediğin iki farklı disiplinde ayarı değiştirdiğinde ne gözlemledin?',
          'Tüm bu olaylarda ortak olan 4 kavramı kullanarak kendi fizik tanımını yaz.'
        ],
        review: 'Yazdığın fizik tanımı hem gitar telini hem göz merceğini hem de yıldız ışığını kapsıyor mu?'
      };
    },
    screens: [
      { id: 'worlds', label: '1. Altı Disiplini Dene' },
      { id: 'synthesis', label: '2. Ortak Kavramlar ve Tanım' }
    ],
    steps: [
      'Tahmin Et: Müzik, biyoloji, kimya ve astronomi gibi farklı disiplinlerdeki olayları birbirine bağlayan ortak fiziksel kavramlar neler olabilir?',
      'Gözle: Disiplin listesinden en az iki farklı olay seçip üstteki görevi sağ paneldeki ayarlardan uygula ve altta ortaya çıkan ortak fizik unsurlarını incele.',
      'Açıkla: "2. Ortak Kavramlar ve Tanım" sekmesine geçip tüm olayların ortak paydasını seçerek fiziğin diğer disiplinlerle ilişkisini açıkla.'
    ],
    misconception: 'Fiziğin yalnızca cansız cisimlerin itilip çekilmesiyle veya soyut hesaplamalarla sınırlı olduğu sanılır; oysa müzikten biyolojiye tüm disiplinlerdeki olayların altında madde, enerji, uzay ve zaman etkileşimleri yer alır.',
    boundary: 'Altı Disiplin alternatif 2B düzeneği: Monokord titreşim sıklığı tel boyuyla ters orantılıdır, göz merceği ince kenarlı odak modeliyle çalışır, kimya tanecik hızı sıcaklıkla artar; astronomi uzaklıkları logaritmik ölçekte karşılaştırılır.',
    sources: [
      { label: 'MEB TYMM · FİZ.9.1.1 Fizik Bilimi ve Kariyer Keşfi', url: 'https://tymm.meb.gov.tr/fizik-dersi/unite/43' }
    ],
    legend: [],
    controls: [
      {
        id: 'worldIdx',
        label: 'Disiplin Seç',
        type: 'select',
        default: 0,
        visibleWhen: (st) => (st.activeScreen || 'worlds') === 'worlds',
        options: WORLDS.map((w, idx) => ({ value: idx, label: w.label }))
      },
      {
        id: 'coreChoice',
        label: 'Tüm Olayların Ortak Paydası',
        type: 'select',
        default: 0,
        visibleWhen: (st) => st.activeScreen === 'synthesis',
        options: CORE_CHOICES.map(c => ({ value: c.value, label: c.label }))
      },
      {
        id: 'stringLen',
        label: 'Etkin Tel Boyu',
        min: 20,
        max: 80,
        step: 1,
        default: 52,
        unit: 'cm',
        visibleWhen: (st) => (st.activeScreen || 'worlds') === 'worlds' && Math.round(Number(st.worldIdx) || 0) === 0
      },
      {
        id: 'lensFocus',
        label: 'Göz Merceği Odak Ayarı',
        min: 20,
        max: 100,
        step: 2,
        default: 38,
        unit: '%',
        visibleWhen: (st) => (st.activeScreen || 'worlds') === 'worlds' && Math.round(Number(st.worldIdx) || 0) === 1
      },
      {
        id: 'objDist',
        label: 'Cisim Uzaklığı',
        min: 1.0,
        max: 4.0,
        step: 0.1,
        default: 2.2,
        unit: 'm',
        visibleWhen: (st) => (st.activeScreen || 'worlds') === 'worlds' && Math.round(Number(st.worldIdx) || 0) === 1
      },
      {
        id: 'lampIdx',
        label: 'Stüdyo Işığı',
        type: 'select',
        default: 0,
        visibleWhen: (st) => (st.activeScreen || 'worlds') === 'worlds' && Math.round(Number(st.worldIdx) || 0) === 2,
        options: LAMP_RGB.map((l, i) => ({ value: i, label: l.label }))
      },
      {
        id: 'pigmentIdx',
        label: 'Tuval Boyası',
        type: 'select',
        default: 0,
        visibleWhen: (st) => (st.activeScreen || 'worlds') === 'worlds' && Math.round(Number(st.worldIdx) || 0) === 2,
        options: PIGMENT_RGB.map((p, i) => ({ value: i, label: p.label }))
      },
      {
        id: 'tempC',
        label: 'Su Sıcaklığı',
        min: 10,
        max: 95,
        step: 1,
        default: 24,
        unit: '°C',
        visibleWhen: (st) => (st.activeScreen || 'worlds') === 'worlds' && Math.round(Number(st.worldIdx) || 0) === 3
      },
      {
        id: 'targetIdx',
        label: 'Gök Cismi',
        type: 'select',
        default: 0,
        visibleWhen: (st) => (st.activeScreen || 'worlds') === 'worlds' && Math.round(Number(st.worldIdx) || 0) === 4,
        options: ASTRO_TARGETS.map((t, i) => ({ value: i, label: `${t.name} (${t.timeLabel})` }))
      },
      {
        id: 'mNode1',
        label: '2. Saniye Konumu',
        min: 0,
        max: 10,
        step: 0.5,
        default: 3.0,
        unit: 'm',
        visibleWhen: (st) => (st.activeScreen || 'worlds') === 'worlds' && Math.round(Number(st.worldIdx) || 0) === 5
      },
      {
        id: 'mNode2',
        label: '4. Saniye Konumu',
        min: 0,
        max: 10,
        step: 0.5,
        default: 6.0,
        unit: 'm',
        visibleWhen: (st) => (st.activeScreen || 'worlds') === 'worlds' && Math.round(Number(st.worldIdx) || 0) === 5
      },
      {
        id: 'mNode3',
        label: '6. Saniye Konumu',
        min: 0,
        max: 10,
        step: 0.5,
        default: 9.0,
        unit: 'm',
        visibleWhen: (st) => (st.activeScreen || 'worlds') === 'worlds' && Math.round(Number(st.worldIdx) || 0) === 5
      }
    ],
    presets: [
      { label: 'Müzik · Kısa Tel', values: { worldIdx: 0, stringLen: 30 } },
      { label: 'Biyoloji · Net Göz Odağı', values: { worldIdx: 1, objDist: 2.0, lensFocus: 68 } },
      { label: 'Sanat · Mavi Işık + Kırmızı Boya', values: { worldIdx: 2, lampIdx: 3, pigmentIdx: 0 } },
      { label: 'Kimya · Sıcak Su', values: { worldIdx: 3, tempC: 85 } },
      { label: 'Astronomi · Andromeda', values: { worldIdx: 4, targetIdx: 3 } },
      { label: 'Matematik · İleri Git & Geri Dön', values: { worldIdx: 5, mNode1: 5.5, mNode2: 8.5, mNode3: 3.5 } }
    ],
    probe: {
      question: 'Müzik, biyoloji, görsel sanatlar, kimya, astronomi ve matematikte incelediğimiz tüm olayların ortak 4 temel unsuru hangisidir?',
      options: [
        'Yalnızca ses, ışık, renk ve sıcaklık',
        'Madde, enerji, uzay ve zaman',
        'Yalnızca canlı hücreler ve kimyasal tepkimeler',
        'Yalnızca teleskop, mercek ve grafikler'
      ],
      correct: 1,
      explanation: 'Altı farklı disiplinde gözlenen doğa olaylarının tamamı; madde, enerji, uzay ve zaman arasındaki etkileşimlerle açıklanır.'
    },
    init(st) {
      st.activeScreen = st.activeScreen || 'worlds';
      st.solvedWorlds = st.solvedWorlds instanceof Set ? st.solvedWorlds : new Set();
      st.pluckAmp = 0.85;
      st.phase = 0;
      st.photonU = 0;
      st.mathT = 0;
      const index = Number(st.worldIdx ?? 0);
      if (st.activeScreen === 'worlds' && isWorldTaskDone(st, index)) st.solvedWorlds.add(WORLDS[index].id);
    },
    onControlChange(st, id) {
      if (!(st.solvedWorlds instanceof Set)) st.solvedWorlds = new Set();
      const wIdx = clamp(Math.round(Number(st.worldIdx) || 0), 0, WORLDS.length - 1);
      if (id === 'stringLen') {
        st.pluckAmp = 1.0;
        playPluckAudio(9588 / clamp(Number(st.stringLen) || 52, 20, 80));
      }
      if (id === 'targetIdx' || id === 'worldIdx') {
        st.photonU = 0;
      }
      if (isWorldTaskDone(st, wIdx)) {
        st.solvedWorlds.add(WORLDS[wIdx].id);
      }
    },
    update(st, dt) {
      st.phase = (st.phase || 0) + dt;
      st.pluckAmp = Math.max(0.10, (st.pluckAmp || 0.5) * Math.exp(-dt * 1.35));
      st.photonU = ((st.photonU || 0) + dt * 0.28) % 1;
      st.mathT = ((st.mathT || 0) + dt * 0.9) % 6;
    },
    measure(st) {
      const scr = st.activeScreen || 'worlds';
      const wIdx = clamp(Math.round(Number(st.worldIdx) || 0), 0, WORLDS.length - 1);
      const solvedCount = st.solvedWorlds instanceof Set ? st.solvedWorlds.size : 0;

      if (scr === 'synthesis') {
        const choiceVal = clamp(Math.round(Number(st.coreChoice) || 0), 0, CORE_CHOICES.length - 1);
        const isCorrect = choiceVal === 3;
        return {
          metrics: [
            { label: 'Tamamlanan Alan', value: `${solvedCount} / 6`, unit: 'disiplin' },
            { label: 'Tanım Seçimi', value: isCorrect ? 'Doğru ✓' : (choiceVal === 0 ? 'Seçim bekleniyor' : 'Tekrar dene'), unit: '' },
            { label: 'Ortak Çekirdek', value: isCorrect ? '4 / 4' : '—', unit: '' },
            { label: 'Akıl Yürütme', value: 'Tümevarım', unit: '' }
          ],
          headers: ['Tamamlanan Alan', 'Seçim', 'Durum'],
          row: [`${solvedCount} / 6`, CORE_CHOICES[choiceVal].label, isCorrect ? 'Tamamlandı' : 'Devam'],
          plot: {
            title: 'Tümevarım İlerlemesi',
            xLabel: 'Aşama (1: Deneyler · 2: Tanım)',
            yLabel: 'Tamamlanma (%)',
            xMin: 1,
            xMax: 2,
            yMin: 0,
            yMax: 105,
            color: PALETTE.emerald,
            curveFn: (x) => (x < 1.5 ? (solvedCount / 6) * 100 : (isCorrect ? 100 : 0)),
            point: { x: 2, y: isCorrect ? 100 : 0 }
          }
        };
      }

      if (wIdx === 0) {
        const L = clamp(Number(st.stringLen) || 52, 20, 80);
        const freq = 9588 / L;
        const note = noteNameFromFreq(freq);
        return {
          metrics: [
            { label: 'Etkin Tel Boyu', value: fmt(L, 0), unit: 'cm' },
            { label: 'Titreşim Sıklığı', value: fmt(freq, 0), unit: 'Hz' },
            { label: 'Duyulan Nota', value: note, unit: '' },
            { label: 'Görev Durumu', value: L <= 35 ? 'Tamamlandı ✓' : '35 cm altına indir', unit: '' }
          ],
          headers: ['Disiplin', 'Tel Boyu (cm)', 'Frekans (Hz)', 'Nota'],
          row: ['Müzik', fmt(L, 0), fmt(freq, 0), note],
          plot: {
            title: 'Tel Boyu – Ses Frekansı',
            xLabel: 'Tel Boyu (cm)',
            yLabel: 'Frekans (Hz)',
            xMin: 20,
            xMax: 80,
            yMin: 100,
            yMax: 500,
            color: PILLAR_COLORS.zaman,
            curveFn: (lv) => 9588 / clamp(lv, 20, 80),
            point: { x: L, y: freq }
          }
        };
      }

      if (wIdx === 1) {
        const d = clamp(Number(st.objDist) || 2.2, 1.0, 4.0);
        const fPower = clamp(Number(st.lensFocus) || 38, 20, 100);
        const ideal = clamp(82 - (d - 1.0) * 14, 30, 90);
        const sharpness = clamp(100 - Math.abs(fPower - ideal) * 2.4, 8, 100);
        return {
          metrics: [
            { label: 'Cisim Uzaklığı', value: fmt(d, 1), unit: 'm' },
            { label: 'Mercek Ayarı', value: fmt(fPower, 0), unit: '%' },
            { label: 'Retina Netliği', value: fmt(sharpness, 0), unit: '%' },
            { label: 'Görev Durumu', value: sharpness >= 86 ? 'Net Odak ✓' : 'Merceği ayarla', unit: '' }
          ],
          headers: ['Disiplin', 'Uzaklık (m)', 'Mercek (%)', 'Netlik (%)'],
          row: ['Biyoloji', fmt(d, 1), fmt(fPower, 0), fmt(sharpness, 0)],
          plot: {
            title: 'Mercek Ayarı – Retina Netliği',
            xLabel: 'Mercek Ayarı (%)',
            yLabel: 'Netlik (%)',
            xMin: 20,
            xMax: 100,
            yMin: 0,
            yMax: 105,
            color: PALETTE.emerald,
            curveFn: (fp) => clamp(100 - Math.abs(fp - ideal) * 2.4, 8, 100),
            point: { x: fPower, y: sharpness }
          }
        };
      }

      if (wIdx === 2) {
        const lamp = LAMP_RGB[clamp(Math.round(Number(st.lampIdx) || 0), 0, LAMP_RGB.length - 1)];
        const pig = PIGMENT_RGB[clamp(Math.round(Number(st.pigmentIdx) || 0), 0, PIGMENT_RGB.length - 1)];
        const obs = observedColorName(lamp.r & pig.r, lamp.g & pig.g, lamp.b & pig.b);
        return {
          metrics: [
            { label: 'Gelen Işık', value: lamp.label, unit: '' },
            { label: 'Tuval Boyası', value: pig.label, unit: '' },
            { label: 'Görünen Renk', value: obs.name, unit: '' },
            { label: 'Yansıyan Işık', value: `%${obs.reflPct}`, unit: '' }
          ],
          headers: ['Disiplin', 'Işık', 'Boya', 'Görünen Renk'],
          row: ['Görsel Sanatlar', lamp.label, pig.label, obs.name],
          plot: {
            title: 'Renk Kanalları Yansıması',
            xLabel: 'Kanal (1: Kırmızı · 2: Yeşil · 3: Mavi)',
            yLabel: 'Yansıma (%)',
            xMin: 1,
            xMax: 3,
            yMin: 0,
            yMax: 110,
            color: obs.hex === '#0f172a' ? '#64748b' : obs.hex,
            curveFn: (ch) => {
              const r = (lamp.r & pig.r) * 100;
              const g = (lamp.g & pig.g) * 100;
              const b = (lamp.b & pig.b) * 100;
              if (ch < 1.5) return r;
              if (ch < 2.5) return g;
              return b;
            },
            point: { x: 2, y: (lamp.g & pig.g) * 100 }
          }
        };
      }

      if (wIdx === 3) {
        const T = clamp(Number(st.tempC) || 24, 10, 95);
        const relRate = 0.4 + Math.pow((T - 10) / 85, 1.35) * 4.6;
        return {
          metrics: [
            { label: 'Su Sıcaklığı', value: fmt(T, 0), unit: '°C' },
            { label: 'Çözünme Hızı', value: `${fmt(relRate, 1)}×`, unit: '' },
            { label: 'Tanecik Hareketi', value: T < 35 ? 'Yavaş' : (T < 65 ? 'Orta' : 'Çok Hızlı'), unit: '' },
            { label: 'Görev Durumu', value: T >= 70 ? 'Tamamlandı ✓' : '70 °C üstüne çıkar', unit: '' }
          ],
          headers: ['Disiplin', 'Sıcaklık (°C)', 'Çözünme Hızı'],
          row: ['Kimya', fmt(T, 0), `${fmt(relRate, 1)}x`],
          plot: {
            title: 'Sıcaklık – Çözünme Hızı',
            xLabel: 'Sıcaklık (°C)',
            yLabel: 'Bağıl Hız (×)',
            xMin: 10,
            xMax: 95,
            yMin: 0,
            yMax: 5.5,
            color: PILLAR_COLORS.enerji,
            curveFn: (tv) => 0.4 + Math.pow(clamp((tv - 10) / 85, 0, 1), 1.35) * 4.6,
            point: { x: T, y: relRate }
          }
        };
      }

      if (wIdx === 4) {
        const idx = clamp(Math.round(Number(st.targetIdx) ?? 0), 0, ASTRO_TARGETS.length - 1);
        const tgt = ASTRO_TARGETS[idx];
        return {
          metrics: [
            { label: 'Gök Cismi', value: tgt.name, unit: '' },
            { label: 'Uzaklık', value: tgt.distLabel, unit: '' },
            { label: 'Işık Yolculuğu', value: tgt.timeLabel, unit: '' },
            { label: 'Görev Durumu', value: idx >= 2 ? 'Tamamlandı ✓' : 'Uzak yıldız seç', unit: '' }
          ],
          headers: ['Disiplin', 'Gök Cismi', 'Uzaklık', 'Işık Süresi'],
          row: ['Astronomi', tgt.name, tgt.distLabel, tgt.timeLabel],
          plot: {
            title: 'Uzaklık – Işık Süresi',
            xLabel: 'log₁₀(Uzaklık / km)',
            yLabel: 'log₁₀(Süre / s)',
            xMin: 5,
            xMax: 20,
            yMin: 0,
            yMax: 15,
            color: '#818cf8',
            curveFn: (ld) => clamp(ld - 5.477, 0, 15),
            point: { x: tgt.logDist, y: clamp(tgt.logDist - 5.477, 0, 15) }
          }
        };
      }

      const n1 = clamp(Number(st.mNode1) ?? 3, 0, 10);
      const n2 = clamp(Number(st.mNode2) ?? 6, 0, 10);
      const n3 = clamp(Number(st.mNode3) ?? 9, 0, 10);
      const t = st.mathT || 0;
      const evalX = (tv) => {
        if (tv < 2) return lerp(0, n1, tv / 2);
        if (tv < 4) return lerp(n1, n2, (tv - 2) / 2);
        return lerp(n2, n3, (tv - 4) / 2);
      };
      const xNow = evalX(t);
      const vNow = t < 2 ? n1 / 2 : (t < 4 ? (n2 - n1) / 2 : (n3 - n2) / 2);
      return {
        metrics: [
          { label: 'Geçen Süre', value: fmt(t, 1), unit: 's' },
          { label: 'Anlık Konum', value: fmt(xNow, 2), unit: 'm' },
          { label: 'Araba Hızı (Eğim)', value: fmt(vNow, 2), unit: 'm/s' },
          { label: 'Hareket Yönü', value: Math.abs(vNow) < 0.05 ? 'Durgun' : (vNow > 0 ? 'İleri →' : '← Geri'), unit: '' }
        ],
        headers: ['Disiplin', 'Süre (s)', 'Konum (m)', 'Hız (m/s)'],
        row: ['Matematik', fmt(t, 1), fmt(xNow, 2), fmt(vNow, 2)],
        plot: {
          title: 'Canlı Konum – Zaman Grafiği',
          xLabel: 'Zaman (s)',
          yLabel: 'Konum (m)',
          xMin: 0,
          xMax: 6,
          yMin: 0,
          yMax: 10.5,
          color: '#2563eb',
          curveFn: evalX,
          point: { x: t, y: xNow }
        }
      };
    },
    render2D(lab, st) {
      const scr = st.activeScreen || 'worlds';
      const wIdx = clamp(Math.round(Number(st.worldIdx) || 0), 0, WORLDS.length - 1);
      const world = WORLDS[wIdx];
      const taskDone = isWorldTaskDone(st, wIdx);
      lab.setView(0, 0.1, 16, '', 8.4);
      lab.drawStudioBay({
        mode: scr === 'synthesis'
          ? 'mechanics'
          : (wIdx === 3 ? 'heat' : (wIdx === 4 ? 'modern' : (wIdx === 1 || wIdx === 2 ? 'optics' : 'mechanics')))
      });
      const ctx = lab.ctx;
      const t = st.phase || 0;
      const dark = lab.isDark;
      const L = getStageLayout(lab, { pad: 8, headerH: 30, footerH: scr === 'synthesis' ? 36 : 0, gap: 8 });
      const { header, body, footer } = L;

      /* ======================== EKRAN 2: ORTAK KAVRAMLAR VE TANIM (TUTAMAÇSIZ, ÇAKIŞMASIZ) ======================== */
      if (scr === 'synthesis') {
        const solvedSet = st.solvedWorlds instanceof Set ? st.solvedWorlds : new Set();
        const choice = Math.round(Number(st.coreChoice) || 0);
        const isCorrect = choice === 3;
        const isWrong = choice > 0 && !isCorrect;

        drawStageHeader(ctx, header, 'Altı Disiplinin Ortak Paydası ve Fizik Tanımı', {
          accent: isCorrect ? PALETTE.emerald : PALETTE.cyan,
          badge: `${solvedSet.size}/6 Disiplin`,
          iconKey: 'physics',
          lab,
          dark
        });

        // 3 strictly separated horizontal bands inside body
        const bandGap = 12;
        const chipH = Math.min(54, body.h * 0.16);
        const pillarH = Math.min(118, body.h * 0.31);
        const centerH = Math.max(96, body.h - chipH - pillarH - bandGap * 2);

        // Band 1: 6 discipline chips (strictly equal widths, zero overlap)
        const chipGap = 8;
        const chipW = (body.w - chipGap * 5) / 6;
        WORLDS.forEach((w, idx) => {
          const cx = body.x + idx * (chipW + chipGap);
          const cy = body.y;
          const done = solvedSet.has(w.id);
          ctx.save();
          // Soft elevation shadow
          ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.08)';
          ctx.beginPath();
          ctx.roundRect(cx, cy + 2, chipW, chipH, 9);
          ctx.fill();

          const chipG = ctx.createLinearGradient(cx, cy, cx, cy + chipH);
          if (done) {
            chipG.addColorStop(0, dark ? 'rgba(6, 95, 70, 0.88)' : 'rgba(236, 253, 245, 0.98)');
            chipG.addColorStop(1, dark ? 'rgba(6, 78, 59, 0.86)' : 'rgba(209, 250, 229, 0.94)');
          } else {
            chipG.addColorStop(0, dark ? 'rgba(30, 41, 59, 0.90)' : 'rgba(255, 255, 255, 0.98)');
            chipG.addColorStop(1, dark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(241, 245, 249, 0.94)');
          }
          ctx.fillStyle = chipG;
          ctx.strokeStyle = done ? w.accent : (dark ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.14)');
          ctx.lineWidth = done ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.roundRect(cx, cy, chipW, chipH, 9);
          ctx.fill();
          ctx.stroke();

          if (chipW > 24) {
            ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 255, 255, 0.95)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(cx + 9, cy + 1.1);
            ctx.lineTo(cx + chipW - 9, cy + 1.1);
            ctx.stroke();
          }

          ctx.fillStyle = w.accent;
          ctx.fillRect(cx + 1, cy + 8, 3.5, chipH - 16);

          const hasChipIcon = chipW >= 82 && drawStudioIcon(ctx, WORLD_ICON_KEYS[w.id], cx + 20, cy + chipH * 0.5, Math.min(22, chipH - 16), lab);
          const textX = hasChipIcon ? cx + 36 : cx + 10;
          const textW = Math.max(20, chipW - (hasChipIcon ? 42 : 16));

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
          ctx.fillText(done ? `✓ ${w.short}` : w.short, textX, cy + chipH * 0.36, textW);
          ctx.font = '500 9px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
          ctx.fillText(w.subtitle, textX, cy + chipH * 0.72, textW);
          ctx.restore();
        });

        // Band 2: Central physics definition card
        const defY = body.y + chipH + bandGap;
        ctx.save();
        ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.42)' : 'rgba(15, 23, 42, 0.09)';
        ctx.beginPath();
        ctx.roundRect(body.x, defY + 3, body.w, centerH, 14);
        ctx.fill();

        ctx.fillStyle = isCorrect
          ? (dark ? 'rgba(6, 78, 59, 0.90)' : 'rgba(236, 253, 245, 0.97)')
          : isWrong
            ? (dark ? 'rgba(127, 29, 29, 0.88)' : 'rgba(254, 242, 242, 0.97)')
            : (dark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)');
        ctx.strokeStyle = isCorrect ? PALETTE.emerald : (isWrong ? PALETTE.red : PALETTE.cyan);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.roundRect(body.x, defY, body.w, centerH, 14);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(body.x + 14, defY + 1.2);
        ctx.lineTo(body.x + body.w - 14, defY + 1.2);
        ctx.stroke();

        if (body.w >= 460 && centerH >= 96) {
          drawStudioIcon(ctx, 'physics', body.x + 34, defY + centerH * 0.5, 36, lab);
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 11px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = isCorrect ? PALETTE.emerald : (isWrong ? PALETTE.red : PALETTE.cyan);
        ctx.fillText(
          isCorrect ? '✓ ORTAK FİZİK TANIMI DOĞRULANDI' : (isWrong ? 'SEÇİM EKSİK — TÜM OLAYLARI KAPSAYAN PAYDAYI SEÇ' : 'TÜMEVARIM SENTEZİ · SAĞ PANELDEKİ MENÜDEN SEÇ'),
          body.x + body.w * 0.5,
          defY + Math.min(26, centerH * 0.24),
          body.w - 32
        );

        ctx.font = '700 14px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        const defLine1 = isCorrect
          ? 'Fizik; madde, enerji, uzay ve zaman arasındaki ilişkileri'
          : (isWrong ? 'Seçtiğin kavram yalnızca bir iki disiplini açıklıyor.' : 'Müzik, göz, renk, çözünme, yıldız ışığı ve grafiğin');
        const defLine2 = isCorrect
          ? 'gözlem ve deneyle inceleyen temel doğa bilimidir.'
          : (isWrong ? 'Altı disiplinin tamamında ortak olan dörtlüyü bul.' : 'tamamını birlikte açıklayan ortak temel kavramlar nelerdir?');
        ctx.fillText(defLine1, body.x + body.w * 0.5, defY + centerH * 0.55, body.w - 92);
        ctx.fillText(defLine2, body.x + body.w * 0.5, defY + centerH * 0.77, body.w - 92);
        ctx.restore();

        // Band 3: 4 Core Pillars (strict 4-column grid, zero overlap)
        const pilY = defY + centerH + bandGap;
        const pilGap = 10;
        const pilW = (body.w - pilGap * 3) / 4;
        const pillars = [
          { title: 'MADDE', color: PILLAR_COLORS.madde, desc: 'Tel, mercek, boya, su, yıldız' },
          { title: 'ENERJİ', color: PILLAR_COLORS.enerji, desc: 'Ses, ışık ışını, ısı enerjisi' },
          { title: 'UZAY', color: PILLAR_COLORS.uzay, desc: 'Mesafe, odak, konum, yörünge' },
          { title: 'ZAMAN', color: PILLAR_COLORS.zaman, desc: 'Frekans, hız, ışık yolculuğu' }
        ];
        pillars.forEach((pItem, idx) => {
          const px = body.x + idx * (pilW + pilGap);
          ctx.save();
          ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.08)';
          ctx.beginPath();
          ctx.roundRect(px, pilY + 2.5, pilW, pillarH, 11);
          ctx.fill();

          ctx.fillStyle = isCorrect
            ? (dark ? 'rgba(15, 23, 42, 0.94)' : '#ffffff')
            : (dark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(248, 250, 252, 0.85)');
          ctx.strokeStyle = isCorrect ? pItem.color : (dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)');
          ctx.lineWidth = isCorrect ? 2.2 : 1.1;
          ctx.beginPath();
          ctx.roundRect(px, pilY, pilW, pillarH, 11);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = pItem.color;
          ctx.beginPath();
          ctx.roundRect(px + 1, pilY + 1, pilW - 2, 5, [10, 10, 0, 0]);
          ctx.fill();

          ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.80)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(px + 8, pilY + 6.5);
          ctx.lineTo(px + pilW - 8, pilY + 6.5);
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '800 12.5px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = isCorrect ? pItem.color : (dark ? '#94a3b8' : '#64748b');
          ctx.fillText(pItem.title, px + pilW * 0.5, pilY + pillarH * 0.36, pilW - 14);

          ctx.font = '500 10.5px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = dark ? '#e2e8f0' : '#334155';
          drawWrappedText(ctx, pItem.desc, px + pilW * 0.5, pilY + pillarH * 0.64, pilW - 18, 15, 2);
          ctx.restore();
        });

        drawStageFooter(ctx, footer, [], {
          dark,
          accent: isCorrect ? PALETTE.emerald : PALETTE.cyan,
          message: isCorrect
            ? 'Tebrikler! Altı disiplinin tamamı madde, enerji, uzay ve zaman kavramlarında birleşir.'
            : 'Sağ paneldeki "Tüm Olayların Ortak Paydası" menüsünden doğru seçimi yap.'
        });
        return;
      }

      /* ======================== EKRAN 1: 6 PROSEDÜREL DİSİPLİN SAHNESİ ======================== */
      drawStageHeader(ctx, header, taskDone ? world.doneMsg : world.task, {
        accent: taskDone ? PALETTE.emerald : world.accent,
        badge: world.short,
        dark
      });

      /* --- 1. MÜZİK: STÜDYO AKUSTİK GİTAR & CANLI TİTREŞEN TEL + OSİLOSKOP --- */
      if (wIdx === 0) {
        const lenCm = clamp(Number(st.stringLen) || 52, 20, 80);
        const freq = 9588 / lenCm;
        const note = noteNameFromFreq(freq);

        ctx.save();
        // Warm studio acoustic backdrop
        const bgG = ctx.createLinearGradient(body.x, body.y, body.x, body.y + body.h);
        bgG.addColorStop(0, dark ? '#111827' : '#1e2430');
        bgG.addColorStop(1, dark ? '#0b101b' : '#141923');
        ctx.fillStyle = bgG;
        ctx.strokeStyle = taskDone ? PALETTE.emerald : 'rgba(217, 165, 96, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(body.x, body.y, body.w, body.h, 14);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.roundRect(body.x + 1, body.y + 1, body.w - 2, body.h - 2, 13);
        ctx.clip();

        // Subtle acoustic room spotlight
        const spot = ctx.createRadialGradient(body.x + body.w * 0.52, body.y + body.h * 0.54, 16, body.x + body.w * 0.52, body.y + body.h * 0.54, body.w * 0.58);
        spot.addColorStop(0, 'rgba(251, 191, 36, 0.13)');
        spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = spot;
        ctx.fillRect(body.x, body.y, body.w, body.h);

        // Top oscilloscope strip (strictly separated above the guitar)
        const oscH = Math.min(64, body.h * 0.20);
        const oscX = body.x + 18;
        const oscY = body.y + 14;
        const oscW = body.w - 36;
        ctx.fillStyle = 'rgba(6, 15, 28, 0.88)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(oscX, oscY, oscW, oscH, 9);
        ctx.fill();
        ctx.stroke();

        // Oscilloscope grid + live sine wave matching frequency
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(oscX + 8, oscY + oscH * 0.5);
        ctx.lineTo(oscX + oscW - 8, oscY + oscH * 0.5);
        ctx.stroke();

        const waveCycles = clamp(freq / 65, 2.2, 11);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const u = i / 96;
          const wx = oscX + 12 + u * (oscW - 24);
          const wy = oscY + oscH * 0.5 - Math.sin(u * Math.PI * 2 * waveCycles - t * 6.5) * (oscH * 0.34);
          if (i === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();

        ctx.font = '700 10px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('SES DALGASI OSİLOSKOBU', oscX + 12, oscY + 6);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#fde68a';
        ctx.fillText(`${fmt(freq, 0)} Hz · ${note}`, oscX + oscW - 12, oscY + 6);

        // Acoustic guitar geometry occupying lower 74% of body
        const gTop = oscY + oscH + 14;
        const gH = body.y + body.h - gTop - 14;
        const strY = gTop + gH * 0.50;
        const xHeadL = body.x + body.w * 0.03;
        const xNut = body.x + body.w * 0.14;
        const xNeckEnd = body.x + body.w * 0.56;
        const holeX = body.x + body.w * 0.65;
        const xTail = body.x + body.w * 0.835;
        const holeR = Math.min(gH * 0.22, body.w * 0.062);

        // Helper: authentic figure-8 acoustic guitar silhouette (upper bout, pinched waist, lush lower bout)
        const bLeft = body.x + body.w * 0.485;
        const bRight = body.x + body.w * 0.965;
        const bW = bRight - bLeft;
        const upperR = gH * 0.365;
        const waistR = gH * 0.255;
        const lowerR = gH * 0.465;
        const traceGuitarBody = (ox = 0, oy = 0) => {
          const lx = bLeft + ox, rx = bRight + ox, cy = strY + oy;
          ctx.beginPath();
          // Start at neck-body heel (left center-top)
          ctx.moveTo(lx + bW * 0.02, cy - upperR * 0.42);
          // Upper bout top curve
          ctx.bezierCurveTo(lx + bW * 0.04, cy - upperR * 1.04, lx + bW * 0.26, cy - upperR * 1.06, lx + bW * 0.37, cy - waistR * 1.06);
          // Pinched waist into lush lower bout top
          ctx.bezierCurveTo(lx + bW * 0.44, cy - waistR * 0.96, lx + bW * 0.52, cy - lowerR * 1.02, lx + bW * 0.72, cy - lowerR * 1.01);
          // Rear lower bout curve to tailblock
          ctx.bezierCurveTo(lx + bW * 0.92, cy - lowerR * 1.0, rx, cy - lowerR * 0.62, rx, cy);
          // Rear lower bout bottom curve
          ctx.bezierCurveTo(rx, cy + lowerR * 0.62, lx + bW * 0.92, cy + lowerR * 1.0, lx + bW * 0.72, cy + lowerR * 1.01);
          // Lower bout bottom back into waist
          ctx.bezierCurveTo(lx + bW * 0.52, cy + lowerR * 1.02, lx + bW * 0.44, cy + waistR * 0.96, lx + bW * 0.37, cy + waistR * 1.06);
          // Upper bout bottom back to heel
          ctx.bezierCurveTo(lx + bW * 0.26, cy + upperR * 1.06, lx + bW * 0.04, cy + upperR * 1.04, lx + bW * 0.02, cy + upperR * 0.42);
          ctx.bezierCurveTo(lx, cy + upperR * 0.18, lx, cy - upperR * 0.18, lx + bW * 0.02, cy - upperR * 0.42);
          ctx.closePath();
        };

        // 3D drop shadow + mahogany side rim depth
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 9;
        ctx.fillStyle = '#3b1e0e';
        traceGuitarBody(0, 5);
        ctx.fill();
        ctx.restore();

        // Bookmatched Sitka Spruce Sunburst Top
        ctx.save();
        traceGuitarBody(0, 0);
        const sunburstG = ctx.createRadialGradient(holeX + bW * 0.08, strY - gH * 0.05, holeR * 0.6, holeX + bW * 0.06, strY, bW * 0.62);
        sunburstG.addColorStop(0, '#ecc07b');
        sunburstG.addColorStop(0.38, '#d4964c');
        sunburstG.addColorStop(0.72, '#a25c24');
        sunburstG.addColorStop(0.92, '#5a2b10');
        sunburstG.addColorStop(1, '#361607');
        ctx.fillStyle = sunburstG;
        ctx.fill();
        ctx.clip();

        // Bookmatch center seam + fine horizontal spruce woodgrain
        ctx.strokeStyle = 'rgba(65, 30, 8, 0.20)';
        ctx.lineWidth = 0.85;
        for (let gy = strY - lowerR; gy <= strY + lowerR; gy += 4.2) {
          const wave = Math.sin(gy * 0.14) * 1.5;
          ctx.beginPath();
          ctx.moveTo(bLeft, gy);
          ctx.bezierCurveTo(bLeft + bW * 0.35, gy + wave, bLeft + bW * 0.70, gy - wave, bRight, gy);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(48, 22, 7, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bLeft, strY);
        ctx.lineTo(bRight, strY);
        ctx.stroke();

        // Diagonal glossy lacquer studio highlight across upper/lower bout
        const glossG = ctx.createLinearGradient(bLeft + bW * 0.2, strY - lowerR, bLeft + bW * 0.75, strY + lowerR * 0.4);
        glossG.addColorStop(0, 'rgba(255, 248, 232, 0.20)');
        glossG.addColorStop(0.35, 'rgba(255, 248, 232, 0.04)');
        glossG.addColorStop(0.52, 'rgba(255, 255, 255, 0.13)');
        glossG.addColorStop(0.68, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = glossG;
        ctx.fillRect(bLeft, strY - lowerR - 6, bW, lowerR * 2 + 12);

        // Teardrop tortoiseshell pickguard below soundhole
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(holeX - holeR * 0.25, strY + holeR * 1.06);
        ctx.bezierCurveTo(holeX + holeR * 0.55, strY + holeR * 1.08, holeX + holeR * 1.25, strY + holeR * 0.65, holeX + holeR * 1.38, strY + holeR * 1.15);
        ctx.bezierCurveTo(holeX + holeR * 1.55, strY + holeR * 1.85, holeX + holeR * 0.45, strY + lowerR * 0.86, holeX - holeR * 0.38, strY + lowerR * 0.72);
        ctx.bezierCurveTo(holeX - holeR * 0.85, strY + lowerR * 0.62, holeX - holeR * 0.72, strY + holeR * 1.04, holeX - holeR * 0.25, strY + holeR * 1.06);
        ctx.closePath();
        const pgG = ctx.createLinearGradient(holeX - holeR, strY + holeR, holeX + holeR * 1.4, strY + lowerR * 0.8);
        pgG.addColorStop(0, '#4a180c');
        pgG.addColorStop(0.45, '#7c2d12');
        pgG.addColorStop(0.8, '#2b0d06');
        pgG.addColorStop(1, '#581c0c');
        ctx.fillStyle = pgG;
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        ctx.restore(); // end body clip

        // Cream binding & dark purfling around figure-8 rim
        ctx.save();
        traceGuitarBody(0, 0);
        ctx.strokeStyle = '#f5e6c8';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(28, 14, 6, 0.65)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        // Recessed Soundhole with internal cavity, luthier label & abalone rosette
        ctx.save();
        ctx.beginPath();
        ctx.arc(holeX, strY, holeR, 0, Math.PI * 2);
        const holeG = ctx.createRadialGradient(holeX - holeR * 0.22, strY - holeR * 0.22, 2, holeX, strY, holeR);
        holeG.addColorStop(0, '#2a180d');
        holeG.addColorStop(0.6, '#140b06');
        holeG.addColorStop(1, '#080402');
        ctx.fillStyle = holeG;
        ctx.fill();
        ctx.clip();
        // Vintage cream paper luthier label inside acoustic cavity
        ctx.fillStyle = 'rgba(232, 214, 178, 0.22)';
        ctx.strokeStyle = 'rgba(180, 145, 95, 0.28)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.roundRect(holeX - holeR * 0.56, strY - holeR * 0.34, holeR * 1.12, holeR * 0.68, 3);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Soundhole edge bevel + concentric herringbone / mother-of-pearl rosette
        ctx.strokeStyle = '#29150a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(holeX, strY, holeR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#f1d5a2';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(holeX, strY, holeR + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(holeX, strY, holeR + 7.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#f5e6c8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(holeX, strY, holeR + 10.5, 0, Math.PI * 2);
        ctx.stroke();

        // Sculpted Rosewood Belly Bridge + Cream Bone Saddle + 6 Ivory Bridge Pins
        const brH = Math.min(gH * 0.44, 88);
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 7;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 3;
        const brG = ctx.createLinearGradient(xTail - 10, strY - brH * 0.5, xTail + 14, strY + brH * 0.5);
        brG.addColorStop(0, '#3e2214');
        brG.addColorStop(0.5, '#26130b');
        brG.addColorStop(1, '#1a0c06');
        ctx.fillStyle = brG;
        ctx.strokeStyle = '#6b3e24';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(xTail - 9, strY - brH * 0.48);
        ctx.lineTo(xTail + 8, strY - brH * 0.46);
        ctx.quadraticCurveTo(xTail + 16, strY, xTail + 8, strY + brH * 0.46);
        ctx.lineTo(xTail - 9, strY + brH * 0.48);
        ctx.quadraticCurveTo(xTail - 11, strY, xTail - 9, strY - brH * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.stroke();
        // Slanted cream bone saddle
        ctx.fillStyle = '#fbf7ec';
        ctx.beginPath();
        ctx.roundRect(xTail - 4, strY - brH * 0.36, 4.2, brH * 0.72, 2);
        ctx.fill();
        // 6 Ivory bridge pins with dark center dots
        for (let p = 0; p < 6; p++) {
          const py = strY + (p - 2.5) * (brH * 0.64 / 5);
          ctx.fillStyle = '#f5ebd6';
          ctx.beginPath();
          ctx.arc(xTail + 5.5, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1e1008';
          ctx.beginPath();
          ctx.arc(xTail + 5.5, py, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }

        // Angled Mahogany Headstock + 6 Chrome Tuning Pegs (3+3) on far left
        const fbNutH = Math.min(gH * 0.24, 46);
        const fbBodyH = Math.min(gH * 0.33, 64);
        const headH = fbNutH * 1.48;
        const headG = ctx.createLinearGradient(xHeadL, strY - headH * 0.5, xNut, strY + headH * 0.5);
        headG.addColorStop(0, '#3a1d10');
        headG.addColorStop(0.55, '#2a140a');
        headG.addColorStop(1, '#1d0d06');
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = headG;
        ctx.strokeStyle = '#c8a36d';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xNut, strY - fbNutH * 0.5);
        ctx.lineTo(xNut - 12, strY - headH * 0.46);
        ctx.lineTo(xHeadL + 4, strY - headH * 0.52);
        ctx.quadraticCurveTo(xHeadL - 2, strY, xHeadL + 4, strY + headH * 0.52);
        ctx.lineTo(xNut - 12, strY + headH * 0.46);
        ctx.lineTo(xNut, strY + fbNutH * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.stroke();

        // 6 Chrome tuning buttons & posts (3 top, 3 bottom)
        const postCoords = [];
        for (let k = 0; k < 3; k++) {
          const px = lerp(xHeadL + 16, xNut - 18, k / 2.2);
          const pyTop = strY - headH * 0.30;
          const pyBot = strY + headH * 0.30;
          postCoords.push({ x: px, y: pyTop }, { x: px, y: pyBot });
          [-1, 1].forEach((dir) => {
            const ky = dir < 0 ? strY - headH * 0.52 - 7 : strY + headH * 0.52 + 7;
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(px, dir < 0 ? pyTop : pyBot);
            ctx.lineTo(px, ky);
            ctx.stroke();
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(px, ky, 6.2, 3.8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.arc(px, dir < 0 ? pyTop : pyBot, 3.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.arc(px, dir < 0 ? pyTop : pyBot, 1.2, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // Tapered Rosewood Fretboard extending cleanly from nut to soundhole
        const fbG = ctx.createLinearGradient(xNut, strY - fbBodyH * 0.5, xNut, strY + fbBodyH * 0.5);
        fbG.addColorStop(0, '#3e2316');
        fbG.addColorStop(0.5, '#29160e');
        fbG.addColorStop(1, '#1b0d07');
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.42)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;
        ctx.fillStyle = fbG;
        ctx.strokeStyle = '#e5cfa8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(xNut, strY - fbNutH * 0.5);
        ctx.lineTo(xNeckEnd + 10, strY - fbBodyH * 0.5);
        ctx.lineTo(xNeckEnd + 10, strY + fbBodyH * 0.5);
        ctx.lineTo(xNut, strY + fbNutH * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.stroke();

        // Authentic logarithmically spaced nickel-silver frets & mother-of-pearl inlay dots
        const nFrets = 14;
        const fretX = (f) => {
          const scaleRatio = (1 - Math.pow(2, -f / 12)) / (1 - Math.pow(2, -nFrets / 12));
          return lerp(xNut, xNeckEnd + 6, scaleRatio);
        };
        const fbHalfAt = (xPos) => lerp(fbNutH * 0.5, fbBodyH * 0.5, clamp((xPos - xNut) / (xNeckEnd + 10 - xNut), 0, 1));
        for (let f = 0; f <= nFrets; f++) {
          const fx = fretX(f);
          const fh = fbHalfAt(fx);
          ctx.strokeStyle = f === 0 ? '#fbf7ec' : '#d8dee9';
          ctx.lineWidth = f === 0 ? 4.5 : 1.7;
          ctx.beginPath();
          ctx.moveTo(fx, strY - fh + 1.5);
          ctx.lineTo(fx, strY + fh - 1.5);
          ctx.stroke();
          if ([3, 5, 7, 9, 12].includes(f)) {
            const mx = (fretX(f - 1) + fx) * 0.5;
            ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
            if (f === 12) {
              ctx.beginPath();
              ctx.arc(mx, strY - fh * 0.38, 2.6, 0, Math.PI * 2);
              ctx.arc(mx, strY + fh * 0.38, 2.6, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(mx, strY, 2.9, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Helper for string Y fanning from narrower nut to wider bridge saddle
        const stringYAt = (sIdx, xPos) => {
          const yNut = strY + (sIdx - 2.5) * ((fbNutH * 0.78) / 5);
          const yBr = strY + (sIdx - 2.5) * ((brH * 0.64) / 5);
          return lerp(yNut, yBr, clamp((xPos - xNut) / (xTail - xNut), 0, 1));
        };

        // Background 5 realistic phosphor-bronze & silver-steel strings (+ headstock leads)
        for (let s = 0; s < 6; s++) {
          const yN = stringYAt(s, xNut);
          const yB = stringYAt(s, xTail);
          const post = postCoords[s] || { x: xHeadL + 16, y: strY };
          ctx.strokeStyle = s < 3 ? 'rgba(226, 232, 240, 0.55)' : 'rgba(217, 165, 92, 0.68)';
          ctx.lineWidth = 0.9 + s * 0.2;
          ctx.beginPath();
          ctx.moveTo(post.x, post.y);
          ctx.lineTo(xNut, yN);
          ctx.stroke();

          if (s === 2) continue;
          ctx.strokeStyle = s < 3 ? 'rgba(226, 232, 240, 0.68)' : 'rgba(218, 165, 90, 0.78)';
          ctx.lineWidth = 0.95 + s * 0.24;
          ctx.beginPath();
          ctx.moveTo(xNut, yN);
          ctx.lineTo(xTail, yB);
          ctx.stroke();
        }

        // Active string with movable machined brass capo
        const xBridge = lerp(xTail - (xTail - xNut) * 0.24, xNut + (xTail - xNut) * 0.04, (lenCm - 20) / 60);
        const yActNut = stringYAt(2, xNut);
        const yActCapo = stringYAt(2, xBridge);
        const yActTail = stringYAt(2, xTail);

        // Acoustic pressure waves radiating smoothly from soundhole
        for (let k = 0; k < 3; k++) {
          const prog = ((t * clamp(freq / 230, 0.65, 2.0) + k / 3) % 1);
          const rad = holeR * 0.85 + prog * Math.min(body.w, gH) * 0.46;
          ctx.strokeStyle = `rgba(251, 191, 36, ${((1 - prog) * 0.38).toFixed(2)})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(holeX, strY, rad, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Muted left segment of active string
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(xNut, yActNut);
        ctx.lineTo(xBridge, yActCapo);
        ctx.stroke();

        // Live vibrating standing-wave active string (soft motion-blur envelope + bright core)
        const ampPx = clamp(7 + (lenCm / 80) * 13, 7, 20);
        const osc = Math.sin(t * clamp(freq * 0.065, 8, 30));
        ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const u = i / 48;
          const sx = lerp(xBridge, xTail, u);
          const sy = lerp(yActCapo, yActTail, u) - Math.sin(Math.PI * u) * ampPx;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        for (let i = 48; i >= 0; i--) {
          const u = i / 48;
          const sx = lerp(xBridge, xTail, u);
          const sy = lerp(yActCapo, yActTail, u) + Math.sin(Math.PI * u) * ampPx;
          ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();

        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 9;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let i = 0; i <= 56; i++) {
          const u = i / 56;
          const sx = lerp(xBridge, xTail, u);
          const sy = lerp(yActCapo, yActTail, u) - Math.sin(Math.PI * u) * ampPx * osc;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Sculpted brushed-brass spring capo with dark rubber grip pad
        const capoHalf = fbHalfAt(xBridge) + 8;
        const capoG = ctx.createLinearGradient(xBridge - 7, strY - capoHalf, xBridge + 7, strY + capoHalf);
        capoG.addColorStop(0, '#fde68a');
        capoG.addColorStop(0.45, '#d97706');
        capoG.addColorStop(1, '#92400e');
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(xBridge - 8, strY - capoHalf + 3, 16, capoHalf * 2 - 6, 4);
        ctx.fill();
        ctx.fillStyle = capoG;
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(xBridge - 5.5, strY - capoHalf, 11, capoHalf * 2, 4);
        ctx.fill();
        ctx.stroke();

        // Clean length dimension bracket under active string
        const dimY = strY + Math.max(fbBodyH * 0.62, capoHalf + 10);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(xBridge, dimY);
        ctx.lineTo(xTail, dimY);
        ctx.moveTo(xBridge, dimY - 5);
        ctx.lineTo(xBridge, dimY + 5);
        ctx.moveTo(xTail, dimY - 5);
        ctx.lineTo(xTail, dimY + 5);
        ctx.stroke();
        const dimLabel = `Etkin Tel: ${fmt(lenCm, 0)} cm`;
        const dimMidX = (xBridge + xTail) * 0.5;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        const dimW = ctx.measureText(dimLabel).width + 16;
        const dimH = 20;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(dimMidX - dimW * 0.5, dimY + 3, dimW, dimH, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dimLabel, dimMidX, dimY + 3 + dimH * 0.5);
        ctx.restore();

        const wBridge = lab.toWorld(xBridge, strY);
        lab.registerHandle('muzik_bridge', wBridge.x, wBridge.y, (wx) => {
          const sx = lab.toScreen(wx, 0).x;
          const minX = xNut + (xTail - xNut) * 0.04;
          const maxX = xTail - (xTail - xNut) * 0.24;
          const frac = clamp((maxX - sx) / Math.max(10, maxX - minX), 0, 1);
          st.stringLen = clamp(Math.round((20 + frac * 60) / 2) * 2, 20, 80);
          st.syncUI?.();
        }, { color: '#f59e0b', radius: 22, hint: 'Köprüyü Sürükle' });

        return;
      }

      /* --- 2. BİYOLOJİ: ANATOMİK İNSAN GÖZÜ OPTİK KESİTİ + GERÇEK TERS GÖRÜNTÜ & GÖZ UYUMU --- */
      if (wIdx === 1) {
        const d = clamp(Number(st.objDist) || 2.2, 1.0, 4.0);
        const fPower = clamp(Number(st.lensFocus) || 38, 20, 100);
        const ideal = clamp(82 - (d - 1.0) * 14, 30, 90);
        const defocus = (fPower - ideal) / 45; // >0: aşırı kırıcılık (retina önü), <0: yetersiz kırıcılık (retina arkası)
        const sharpness = clamp(100 - Math.abs(fPower - ideal) * 2.4, 8, 100);
        const isSharp = sharpness >= 86;
        const focusStatus = isSharp
          ? 'Retina Üzerinde Net Ters Görüntü ✓'
          : (defocus > 0 ? 'Odak Retinanın Önünde (Merceği İncelt)' : 'Odak Retinanın Arkasında (Merceği Kalınlaştır)');

        ctx.save();
        const optBg = ctx.createLinearGradient(body.x, body.y, body.x, body.y + body.h);
        optBg.addColorStop(0, '#0a1628');
        optBg.addColorStop(1, '#050b16');
        ctx.fillStyle = optBg;
        ctx.strokeStyle = isSharp ? PALETTE.emerald : 'rgba(148,163,184,0.28)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(body.x, body.y, body.w, body.h, 14);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.roundRect(body.x + 1, body.y + 1, body.w - 2, body.h - 2, 13);
        ctx.clip();

        const cy = body.y + body.h * 0.51;
        const eyeR = Math.min(body.h * 0.37, body.w * 0.205);
        const eyeCx = body.x + body.w * 0.69;
        const corneaApexX = eyeCx - eyeR * 1.15;
        const irisX = eyeCx - eyeR * 0.80;
        const lensX = eyeCx - eyeR * 0.64;
        const retX = eyeCx + eyeR * 0.87;
        const objMinX = body.x + body.w * 0.08;
        const objMaxX = body.x + body.w * 0.33;
        const objX = lerp(objMaxX, objMinX, (d - 1.0) / 3.0);

        // Top focus-state pill banner
        ctx.fillStyle = isSharp ? 'rgba(16, 185, 129, 0.16)' : 'rgba(245, 158, 11, 0.14)';
        ctx.strokeStyle = isSharp ? '#34d399' : '#fbbf24';
        ctx.lineWidth = 1.2;
        const pillW = Math.min(body.w * 0.54, 340);
        ctx.beginPath();
        ctx.roundRect(body.x + 14, body.y + 12, pillW, 24, 12);
        ctx.fill();
        ctx.stroke();
        ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = isSharp ? '#a7f3d0' : '#fde68a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(focusStatus, body.x + 14 + pillW * 0.5, body.y + 24, pillW - 16);

        // Optical bench rail & dashed principal axis
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(body.x + 18, cy);
        ctx.lineTo(eyeCx + eyeR + 40, cy);
        ctx.stroke();
        ctx.setLineDash([]);

        const railY = cy + eyeR + 14;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(body.x + 22, railY, body.w * 0.36, 7);
        ctx.fillStyle = '#475569';
        ctx.fillRect(body.x + 22, railY, body.w * 0.36, 2);

        // Optic nerve stalk exiting slightly BELOW the optical axis (anatomically accurate blind spot!)
        const nerveY = cy + eyeR * 0.24;
        const nerveG = ctx.createLinearGradient(eyeCx + eyeR * 0.8, nerveY - 14, eyeCx + eyeR * 0.8, nerveY + 14);
        nerveG.addColorStop(0, '#f3b78b');
        nerveG.addColorStop(0.5, '#d97757');
        nerveG.addColorStop(1, '#9a432b');
        ctx.fillStyle = nerveG;
        ctx.beginPath();
        ctx.moveTo(eyeCx + eyeR * 0.82, nerveY - 13);
        ctx.quadraticCurveTo(eyeCx + eyeR + 18, nerveY - 9, eyeCx + eyeR + 46, nerveY - 6);
        ctx.lineTo(eyeCx + eyeR + 46, nerveY + 15);
        ctx.quadraticCurveTo(eyeCx + eyeR + 18, nerveY + 14, eyeCx + eyeR * 0.80, nerveY + 16);
        ctx.closePath();
        ctx.fill();

        // Layer 1: Outer fibrous pearl Sclera (Sert Tabaka)
        const scleraG = ctx.createRadialGradient(eyeCx - eyeR * 0.25, cy - eyeR * 0.3, eyeR * 0.15, eyeCx, cy, eyeR);
        scleraG.addColorStop(0, '#f8fafc');
        scleraG.addColorStop(0.75, '#cbd5e1');
        scleraG.addColorStop(1, '#94a3b8');
        ctx.fillStyle = scleraG;
        ctx.beginPath();
        ctx.arc(eyeCx, cy, eyeR, 0, Math.PI * 2);
        ctx.fill();

        // Layer 2: Vascular Choroid (Damar Tabaka — crimson/burgundy middle ring)
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath();
        ctx.arc(eyeCx, cy, eyeR * 0.935, 0, Math.PI * 2);
        ctx.fill();

        // Layer 3: Vitreous humor interior cutaway (Camsı Cisim)
        const vitG = ctx.createRadialGradient(eyeCx - eyeR * 0.1, cy - eyeR * 0.1, eyeR * 0.08, eyeCx, cy, eyeR * 0.89);
        vitG.addColorStop(0, '#172e4c');
        vitG.addColorStop(0.75, '#0d1e34');
        vitG.addColorStop(1, '#081222');
        ctx.fillStyle = vitG;
        ctx.beginPath();
        ctx.arc(eyeCx, cy, eyeR * 0.89, 0, Math.PI * 2);
        ctx.fill();

        // Layer 4: Golden-amber Retina (Ağ Tabaka) lining the inner rear wall + Fovea (Sarı Benek)
        ctx.strokeStyle = isSharp ? '#34d399' : '#f59e0b';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(eyeCx, cy, eyeR * 0.875, -Math.PI * 0.44, Math.PI * 0.44);
        ctx.stroke();
        // Subtle retinal blood vessels branching from optic disc
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.32)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(eyeCx + eyeR * 0.82, nerveY);
        ctx.quadraticCurveTo(eyeCx + eyeR * 0.72, cy - eyeR * 0.15, eyeCx + eyeR * 0.56, cy - eyeR * 0.52);
        ctx.moveTo(eyeCx + eyeR * 0.82, nerveY);
        ctx.quadraticCurveTo(eyeCx + eyeR * 0.68, cy + eyeR * 0.42, eyeCx + eyeR * 0.48, cy + eyeR * 0.62);
        ctx.stroke();

        // Translucent curved Cornea bulge (Saydam Tabaka) + Anterior Chamber (Ön Oda)
        const cornG = ctx.createLinearGradient(corneaApexX, cy, irisX, cy);
        cornG.addColorStop(0, 'rgba(186, 230, 253, 0.36)');
        cornG.addColorStop(0.6, 'rgba(56, 189, 248, 0.16)');
        cornG.addColorStop(1, 'rgba(14, 165, 233, 0.06)');
        ctx.fillStyle = cornG;
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.86)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(eyeCx - eyeR * 0.83, cy, eyeR * 0.32, eyeR * 0.54, 0, Math.PI * 0.5, Math.PI * 1.5);
        ctx.fill();
        ctx.stroke();

        // Dynamic accommodation parameters: Ciliary muscles contract -> lens thickens (rounder)
        const accomm = (fPower - 20) / 80; // 0: uzak (ince mercek), 1: yakın (kalın/küresel mercek)
        const lensRx = lerp(9.5, 21.5, accomm);
        const lensRy = lerp(eyeR * 0.37, eyeR * 0.32, accomm);

        // Ciliary body muscles (Kirpiksi Kaslar) & Suspensory ligaments (Asıcı Bağlar)
        const cilOuterY = eyeR * 0.66;
        const cilInnerY = lerp(eyeR * 0.52, eyeR * 0.45, accomm);
        [-1, 1].forEach((dir) => {
          // Muscular red-brown ciliary body wedge
          ctx.fillStyle = '#b91c1c';
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(lensX, cy + dir * ((cilOuterY + cilInnerY) * 0.5), 11 + accomm * 4, (cilOuterY - cilInnerY) * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Fine white zonule suspensory fibers connecting ciliary body to lens capsule
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
          ctx.lineWidth = 1.1;
          for (let f = -1; f <= 1; f++) {
            ctx.beginPath();
            ctx.moveTo(lensX + f * 5, cy + dir * cilInnerY);
            ctx.lineTo(lensX + f * 3, cy + dir * (lensRy - 1));
            ctx.stroke();
          }
        });

        // Colored textured Iris curtains (İris) & Pupil opening (Göz Bebeği)
        const irisOuter = eyeR * 0.52;
        const pupilR = eyeR * 0.22;
        [-1, 1].forEach((dir) => {
          const irG = ctx.createLinearGradient(irisX - 5, cy + dir * pupilR, irisX + 5, cy + dir * irisOuter);
          irG.addColorStop(0, '#38bdf8');
          irG.addColorStop(0.5, '#0284c7');
          irG.addColorStop(1, '#0c4a6e');
          ctx.fillStyle = irG;
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(irisX - 4.5, dir < 0 ? cy - irisOuter : cy + pupilR, 9, irisOuter - pupilR, 4);
          ctx.fill();
          ctx.stroke();
        });

        // Biconvex Crystalline Lens (Göz Merceği) with glossy specular reflection
        const lensG = ctx.createRadialGradient(lensX - lensRx * 0.3, cy - lensRy * 0.25, 2, lensX, cy, lensRy);
        lensG.addColorStop(0, 'rgba(240, 249, 255, 0.94)');
        lensG.addColorStop(0.55, 'rgba(56, 189, 248, 0.45)');
        lensG.addColorStop(1, 'rgba(14, 165, 233, 0.22)');
        ctx.fillStyle = lensG;
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(lensX, cy, lensRx, lensRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Illuminated botanical/optical target arrow on movable stand (pointing UPWARD above optical axis)
        const objH = Math.min(64, body.h * 0.20);
        const objTipY = cy - objH;
        ctx.fillStyle = '#334155';
        ctx.fillRect(objX - 11, railY - 6, 22, 8);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(objX, railY - 6);
        ctx.lineTo(objX, cy + 2);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(objX, cy);
        ctx.lineTo(objX, objTipY + 8);
        ctx.stroke();
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.moveTo(objX, objTipY);
        ctx.lineTo(objX - 7.5, objTipY + 13);
        ctx.lineTo(objX + 7.5, objTipY + 13);
        ctx.closePath();
        ctx.fill();

        // PHYSICALLY ACCURATE RAY TRACING:
        // Chief ray from object tip (objX, objTipY) passes straight through optical center (lensX, cy)
        // and forms a REAL, INVERTED IMAGE below the principal axis at (focusX, focusY)!
        const focusX = clamp(retX - defocus * (eyeR * 0.52), lensX + 34, eyeCx + eyeR * 1.08);
        const mag = (focusX - lensX) / Math.max(40, lensX - objX);
        const focusY = cy + clamp(objH * mag * 1.15, 14, eyeR * 0.42);
        const rayColor = isSharp ? '#34d399' : '#fbbf24';

        // 3 rays from object tip constrained strictly INSIDE the pupil aperture!
        const pupilOffsets = [-pupilR * 0.72, 0, pupilR * 0.72];
        const corneaX = eyeCx - eyeR * 1.08;
        ctx.strokeStyle = rayColor;
        ctx.lineWidth = 2.0;
        for (const dy of pupilOffsets) {
          // Slight first refraction at curved cornea, then main convergence at crystalline lens
          const tCorn = (corneaX - objX) / Math.max(20, lensX - objX);
          const yCorn = lerp(objTipY, cy + dy, tCorn) - dy * 0.10;
          const yLens = cy + dy;

          // Refracted ray from (lensX, yLens) through true inverted focus (focusX, focusY) to retina wall
          const dxF = Math.max(10, focusX - lensX);
          const slope = (focusY - yLens) / dxF;
          const yAtRet = yLens + slope * (retX - lensX);

          ctx.beginPath();
          ctx.moveTo(objX, objTipY);
          ctx.lineTo(corneaX, yCorn);
          ctx.lineTo(lensX, yLens);
          ctx.lineTo(retX, clamp(yAtRet, cy - eyeR * 0.78, cy + eyeR * 0.78));
          ctx.stroke();

          // If focus is behind retina (hyperopic), show subtle dashed virtual convergence behind eye
          if (focusX > retX + 3) {
            ctx.save();
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
            ctx.beginPath();
            ctx.moveTo(retX, clamp(yAtRet, cy - eyeR * 0.78, cy + eyeR * 0.78));
            ctx.lineTo(focusX, focusY);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Draw the REAL, INVERTED IMAGE arrow on the retina (crisp when focused, blurred when defocused)
        const blurPx = isSharp ? 0 : clamp(Math.abs(defocus) * 14, 2, 14);
        const imgTipYAtRet = cy + (focusY - cy) * ((retX - lensX) / Math.max(10, focusX - lensX));
        ctx.save();
        if (blurPx > 0) {
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = blurPx * 1.5;
          ctx.globalAlpha = clamp(1 - blurPx * 0.045, 0.38, 0.9);
        }
        ctx.strokeStyle = isSharp ? '#34d399' : '#fbbf24';
        ctx.lineWidth = isSharp ? 3.2 : 3.2 + blurPx * 0.35;
        ctx.beginPath();
        ctx.moveTo(retX - 3, cy);
        ctx.lineTo(retX - 3, clamp(imgTipYAtRet - 6, cy + 8, cy + eyeR * 0.55));
        ctx.stroke();
        ctx.fillStyle = isSharp ? '#34d399' : '#fbbf24';
        const tipClamp = clamp(imgTipYAtRet, cy + 14, cy + eyeR * 0.58);
        ctx.beginPath();
        ctx.moveTo(retX - 3, tipClamp);
        ctx.lineTo(retX - 8, tipClamp - 9);
        ctx.lineTo(retX + 2, tipClamp - 9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Crisp anatomy callout labels (strictly outside rays, zero overlap)
        ctx.font = '700 10px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = '#bae6fd';
        ctx.fillText('Kornea', corneaApexX - 4, cy - eyeR * 0.62);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText('Göz Merceği', lensX, cy - eyeR - 8);
        ctx.fillStyle = isSharp ? '#6ee7b7' : '#fcd34d';
        ctx.fillText('Retina (Ters Görüntü)', retX, cy - eyeR - 8);
        ctx.fillStyle = '#fca5a5';
        ctx.textBaseline = 'top';
        ctx.fillText('Kirpiksi Kas', lensX, cy + eyeR + 6);
        ctx.fillStyle = '#fdba74';
        ctx.fillText('Görme Siniri', eyeCx + eyeR + 14, nerveY + 20);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(`Cisim (${fmt(d, 1)} m)`, objX, railY + 12);
        ctx.restore();

        const wObj = lab.toWorld(objX, objTipY);
        lab.registerHandle('bio_obj', wObj.x, wObj.y, (wx) => {
          const sx = lab.toScreen(wx, 0).x;
          const nd = clamp(1.0 + ((objMaxX - sx) / Math.max(20, objMaxX - objMinX)) * 3.0, 1.0, 4.0);
          st.objDist = Math.round(nd * 5) / 5;
          st.syncUI?.();
        }, { color: PALETTE.emerald, radius: 22, hint: 'Cismi Sürükle' });

        return;
      }

      /* --- 3. GÖRSEL SANATLAR: STÜDYO SPOT LAMBASI + AHŞAP ŞÖVALE & CANLI YANSIMA --- */
      if (wIdx === 2) {
        const lIdx = clamp(Math.round(Number(st.lampIdx) || 0), 0, LAMP_RGB.length - 1);
        const pIdx = clamp(Math.round(Number(st.pigmentIdx) || 0), 0, PIGMENT_RGB.length - 1);
        const lamp = LAMP_RGB[lIdx];
        const pig = PIGMENT_RGB[pIdx];
        const refR = lamp.r & pig.r;
        const refG = lamp.g & pig.g;
        const refB = lamp.b & pig.b;
        const obs = observedColorName(refR, refG, refB);
        const absorbedAll = !refR && !refG && !refB;

        ctx.save();
        // Clean gallery dark studio room
        const stBg = ctx.createLinearGradient(body.x, body.y, body.x, body.y + body.h);
        stBg.addColorStop(0, '#111827');
        stBg.addColorStop(0.78, '#171f2e');
        stBg.addColorStop(1, '#26201a');
        ctx.fillStyle = stBg;
        ctx.strokeStyle = absorbedAll ? '#64748b' : obs.hex;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(body.x, body.y, body.w, body.h, 14);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.roundRect(body.x + 1, body.y + 1, body.w - 2, body.h - 2, 13);
        ctx.clip();

        const floorY = body.y + body.h * 0.82;
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(body.x, floorY);
        ctx.lineTo(body.x + body.w, floorY);
        ctx.stroke();

        // Studio spotlight fixture on left
        const lampX = body.x + body.w * 0.16;
        const lampY = body.y + body.h * 0.30;
        const cvW = Math.min(body.w * 0.30, 210);
        const cvH = Math.min(body.h * 0.48, 185);
        const cvX = body.x + body.w * 0.48;
        const cvY = body.y + body.h * 0.18;

        // Incident light cone from studio spotlight to canvas
        const coneG = ctx.createLinearGradient(lampX + 26, lampY, cvX, cvY + cvH * 0.5);
        coneG.addColorStop(0, `${lamp.glow}99`);
        coneG.addColorStop(1, `${lamp.glow}14`);
        ctx.fillStyle = coneG;
        ctx.beginPath();
        ctx.moveTo(lampX + 24, lampY - 14);
        ctx.lineTo(cvX, cvY + 6);
        ctx.lineTo(cvX, cvY + cvH - 6);
        ctx.lineTo(lampX + 24, lampY + 14);
        ctx.closePath();
        ctx.fill();

        // Spotlight tripod stand & brushed aluminum housing
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(lampX, lampY + 14);
        ctx.lineTo(lampX, floorY + 8);
        ctx.moveTo(lampX, floorY - 12);
        ctx.lineTo(lampX - 24, floorY + 12);
        ctx.moveTo(lampX, floorY - 12);
        ctx.lineTo(lampX + 24, floorY + 12);
        ctx.stroke();

        const hG = ctx.createLinearGradient(lampX - 24, lampY - 18, lampX + 24, lampY + 18);
        hG.addColorStop(0, '#475569');
        hG.addColorStop(0.5, '#1e293b');
        hG.addColorStop(1, '#0f172a');
        ctx.fillStyle = hG;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(lampX - 24, lampY - 18, 48, 36, 7);
        ctx.fill();
        ctx.stroke();
        // Glowing lamp lens
        ctx.fillStyle = lamp.glow;
        ctx.shadowColor = lamp.glow;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(lampX + 24, lampY, 5, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Wooden studio easel legs behind canvas
        ctx.strokeStyle = '#8b5a2b';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cvX + cvW * 0.5, cvY - 16);
        ctx.lineTo(cvX + cvW * 0.5, floorY + 10);
        ctx.moveTo(cvX + cvW * 0.25, cvY + cvH);
        ctx.lineTo(cvX + cvW * 0.14, floorY + 12);
        ctx.moveTo(cvX + cvW * 0.75, cvY + cvH);
        ctx.lineTo(cvX + cvW * 0.86, floorY + 12);
        ctx.stroke();

        // Stretched canvas frame & observed color surface
        ctx.fillStyle = '#5c3a21';
        ctx.beginPath();
        ctx.roundRect(cvX - 7, cvY - 7, cvW + 14, cvH + 14, 6);
        ctx.fill();

        ctx.fillStyle = obs.hex;
        ctx.beginPath();
        ctx.roundRect(cvX, cvY, cvW, cvH, 3);
        ctx.fill();

        // Subtle linen weave texture
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        for (let lx = cvX + 8; lx < cvX + cvW; lx += 10) {
          ctx.beginPath(); ctx.moveTo(lx, cvY); ctx.lineTo(lx, cvY + cvH); ctx.stroke();
        }
        // Wooden ledge under canvas
        ctx.fillStyle = '#a06a38';
        ctx.fillRect(cvX - 12, cvY + cvH + 5, cvW + 24, 9);

        // Reflected beam toward observer swatch on right
        const obsX = body.x + body.w * 0.89;
        const obsY = cvY + cvH * 0.48;
        if (!absorbedAll) {
          ctx.strokeStyle = obs.hex;
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -t * 36;
          ctx.beginPath();
          ctx.moveTo(cvX + cvW + 8, cvY + cvH * 0.48);
          ctx.lineTo(obsX - 28, obsY);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Observer eye / perceived color card on right
        ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = absorbedAll ? '#64748b' : obs.hex;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(obsX, obsY, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = obs.hex;
        ctx.beginPath();
        ctx.arc(obsX, obsY, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = '#e2e8f0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(lamp.label, lampX, lampY - 34);
        ctx.fillText(`Boya: ${pig.label}`, cvX + cvW * 0.5, cvY + cvH + 20);
        ctx.fillText(absorbedAll ? 'Işık Soğuruldu' : `Yansıyan: ${obs.name}`, obsX, obsY + 32);
        ctx.restore();

        return;
      }

      /* --- 4. KİMYA: BOROSİLİKAT BEHER & ISITICI + TANECİK MİKROSKOP LENSİ --- */
      if (wIdx === 3) {
        const tempC = clamp(Number(st.tempC) || 24, 10, 95);
        const heatFrac = clamp((tempC - 10) / 85, 0, 1);
        const rCol = Math.round(lerp(14, 239, heatFrac));
        const gCol = Math.round(lerp(165, 92, heatFrac));
        const bCol = Math.round(lerp(233, 68, heatFrac));
        const colStr = `rgb(${rCol}, ${gCol}, ${bCol})`;

        ctx.save();
        // Clean laboratory bench backdrop
        const labBg = ctx.createLinearGradient(body.x, body.y, body.x, body.y + body.h);
        labBg.addColorStop(0, dark ? '#0b1526' : '#f1f5f9');
        labBg.addColorStop(0.78, dark ? '#0f1c31' : '#e2e8f0');
        labBg.addColorStop(1, dark ? '#1e293b' : '#cbd5e1');
        ctx.fillStyle = labBg;
        ctx.strokeStyle = colStr;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(body.x, body.y, body.w, body.h, 14);
        ctx.fill();
        ctx.stroke();

        const benchY = body.y + body.h * 0.84;
        ctx.fillStyle = dark ? '#1e293b' : '#94a3b8';
        ctx.fillRect(body.x + 1, benchY, body.w - 2, 4);

        // Left half: Studio-shaded borosilicate glass beaker on ceramic hotplate
        const bkW = Math.min(body.w * 0.30, 180);
        const bkH = Math.min(body.h * 0.56, 200);
        const bkX = body.x + body.w * 0.16;
        const hotH = 32;
        const bkY = benchY - hotH - bkH - 2;

        drawContactShadow(ctx, bkX + bkW * 0.5, benchY + 6, bkW * 0.65, 8, 0.25);
        drawThermalSource(ctx, bkX - 14, benchY - hotH, bkW + 28, hotH, {
          powerNorm: heatFrac,
          t,
          kind: 'coil'
        });

        const { surfY } = drawGlassVessel(ctx, bkX, bkY, bkW, bkH, {
          fillFrac: 0.72,
          fluidColor: `rgba(${rCol}, ${gCol}, ${bCol}, 0.42)`,
          fluidTopColor: `rgba(${rCol}, ${gCol}, ${bCol}, 0.70)`,
          t,
          waveAmp: 1.5 + heatFrac * 2.5,
          bubbles: Math.round(4 + heatFrac * 16),
          ticks: 5,
          dark
        });

        // Dissolving sugar crystals at bottom of beaker
        const cScale = lerp(1.0, 0.16, heatFrac);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        for (let c = 0; c < 8; c++) {
          const cx0 = bkX + bkW * 0.22 + c * (bkW * 0.08);
          const cy0 = bkY + bkH - 12 - (c % 2) * 5 * cScale;
          const sz = Math.max(2.5, 11 * cScale);
          ctx.fillRect(cx0 - sz * 0.5, cy0 - sz * 0.5, sz, sz);
        }

        // Right half: Large circular microscopic particle lens (zero overlap)
        const lensR = Math.min(body.h * 0.34, body.w * 0.17, 94);
        const lensCx = body.x + body.w * 0.72;
        const lensCy = body.y + body.h * 0.46;

        // Clean dotted leader line from beaker liquid to micro lens
        ctx.strokeStyle = colStr;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(bkX + bkW, (surfY + bkY + bkH) * 0.5);
        ctx.lineTo(lensCx - lensR, lensCy);
        ctx.stroke();
        ctx.setLineDash([]);

        drawMicroLens(ctx, lensCx, lensCy, lensR, {
          phase: 'liquid',
          tempNorm: heatFrac,
          t,
          dark,
          title: `Tanecik Hareketi (${fmt(tempC, 0)} °C)`
        });
        ctx.restore();

        const speedLabel = this.measure(st).metrics[2].value;
        return;
      }

      /* --- 5. ASTRONOMİ: DERİN UZAY, YILDIZ IŞIĞI & UZAY TELESKOBU --- */
      if (wIdx === 4) {
        const idx = clamp(Math.round(Number(st.targetIdx) ?? 0), 0, ASTRO_TARGETS.length - 1);
        const tgt = ASTRO_TARGETS[idx];

        ctx.save();
        drawSkyBackdrop(ctx, body.x, body.y, body.w, body.h, { mode: 'space', t, dark: true, horizonFrac: 1, radius: 14 });
        ctx.strokeStyle = tgt.color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(body.x, body.y, body.w, body.h, 14);
        ctx.stroke();

        ctx.beginPath();
        ctx.roundRect(body.x + 1, body.y + 1, body.w - 2, body.h - 2, 13);
        ctx.clip();

        // Soft volumetric nebula clouds
        const nebG = ctx.createRadialGradient(body.x + body.w * 0.72, body.y + body.h * 0.42, 14, body.x + body.w * 0.72, body.y + body.h * 0.42, body.w * 0.38);
        nebG.addColorStop(0, `${tgt.color}30`);
        nebG.addColorStop(0.6, 'rgba(99, 102, 241, 0.10)');
        nebG.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = nebG;
        ctx.fillRect(body.x, body.y, body.w, body.h);

        // Left: Detailed space telescope (gold Kapton body + twin blue solar wings)
        const telX = body.x + body.w * 0.20;
        const telY = body.y + body.h * 0.52;
        ctx.fillStyle = '#1d4ed8';
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.2;
        ctx.fillRect(telX - 18, telY - 64, 36, 42);
        ctx.strokeRect(telX - 18, telY - 64, 36, 42);
        ctx.fillRect(telX - 18, telY + 22, 36, 42);
        ctx.strokeRect(telX - 18, telY + 22, 36, 42);
        // Gold foil barrel
        const goldG = ctx.createLinearGradient(telX - 28, telY - 16, telX - 28, telY + 16);
        goldG.addColorStop(0, '#fde68a');
        goldG.addColorStop(0.5, '#d97706');
        goldG.addColorStop(1, '#78350f');
        ctx.fillStyle = goldG;
        ctx.beginPath();
        ctx.roundRect(telX - 26, telY - 16, 56, 32, 6);
        ctx.fill();
        // Aperture mirror
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(telX + 30, telY, 7, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Right: Luminous target celestial body (star/galaxy/nebula)
        const starX = body.x + body.w * 0.80;
        const starY = body.y + body.h * 0.48;
        const starR = Math.min(body.h * 0.14, 38);
        const haloG = ctx.createRadialGradient(starX, starY, starR * 0.2, starX, starY, starR * 2.4);
        haloG.addColorStop(0, '#ffffff');
        haloG.addColorStop(0.35, tgt.color);
        haloG.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = haloG;
        ctx.beginPath();
        ctx.arc(starX, starY, starR * 2.4, 0, Math.PI * 2);
        ctx.fill();

        // Electromagnetic wave packet traveling from star to telescope
        const p0X = starX - starR * 1.1;
        const p1X = telX + 38;
        const prog = st.photonU || 0;
        const pktX = lerp(p0X, p1X, prog);
        const pktY = lerp(starY, telY, prog);

        ctx.strokeStyle = `${tgt.color}55`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(p0X, starY);
        ctx.lineTo(p1X, telY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Crisp oscillating photon wave packet
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = -24; i <= 24; i++) {
          const u = i / 24;
          const env = Math.cos(u * Math.PI * 0.5);
          const wx = pktX + i * 1.3;
          const wy = pktY + Math.sin(i * 0.55 + t * 14) * 10 * env;
          if (i === -24) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();

        // Clean distance & light-travel-time bar at bottom of space stage
        const barY = body.y + body.h - 28;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(telX, barY);
        ctx.lineTo(starX, barY);
        ctx.stroke();
        ctx.font = '700 11px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = '#e2e8f0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${tgt.name} · ${tgt.distLabel} (${tgt.timeLabel})`, (telX + starX) * 0.5, barY - 4);
        ctx.restore();

        return;
      }

      // Use the same six-second position graph as the measurements.
      const { point, curveFn } = this.measure(st).plot;
      const pts = [0, 2, 4, 6].map(time => [time, curveFn(time)]);
      const distTotal = pts.slice(1).reduce((sum, p, i) => sum + Math.abs(p[1] - pts[i][1]), 0);
      const disp = pts[3][1];

      ctx.save();
      ctx.fillStyle = dark ? '#0b1220' : '#ffffff';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.16)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(body.x, body.y, body.w, body.h, 14);
      ctx.fill();
      ctx.stroke();

      const padL = 54, padR = 32, padT = 24, padB = 38;
      const gx = body.x + padL;
      const gy = body.y + padT;
      const gw = body.w - padL - padR;
      const gh = body.h - padT - padB;
      const mapX = (tx) => gx + (tx / 6) * gw;
      const mapY = (yv) => gy + gh - (yv / 10) * gh;

      // Grid lines & numeric axis labels
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.13)' : 'rgba(15,23,42,0.08)';
      ctx.lineWidth = 1;
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
      for (let i = 0; i <= 6; i++) {
        const lx = gx + (i / 6) * gw;
        ctx.beginPath(); ctx.moveTo(lx, gy); ctx.lineTo(lx, gy + gh); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${i} s`, lx, gy + gh + 6);
      }
      for (let j = 0; j <= 5; j++) {
        const ly = gy + gh - (j / 5) * gh;
        ctx.beginPath(); ctx.moveTo(gx, ly); ctx.lineTo(gx + gw, ly); ctx.stroke();
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${j * 2} m`, gx - 8, ly);
      }

      // Axes
      ctx.strokeStyle = dark ? '#64748b' : '#475569';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx, gy + gh);
      ctx.lineTo(gx + gw, gy + gh);
      ctx.stroke();

      // Displacement vector (dashed emerald arrow from Origin to C)
      const ox = mapX(0), oy = mapY(0), ex = mapX(6), ey = mapY(disp);
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);
      // Arrowhead on displacement vector
      const dAng = Math.atan2(ey - oy, ex - ox);
      ctx.fillStyle = PALETTE.emerald;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 11 * Math.cos(dAng - 0.35), ey - 11 * Math.sin(dAng - 0.35));
      ctx.lineTo(ex - 11 * Math.cos(dAng + 0.35), ey - 11 * Math.sin(dAng + 0.35));
      ctx.closePath();
      ctx.fill();

      // Roadway asphalt ribbon along route polyline
      ctx.strokeStyle = dark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(14, 165, 233, 0.18)';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(mapX(px), mapY(py));
        else ctx.lineTo(mapX(px), mapY(py));
      });
      ctx.stroke();

      // Route centerline (solid cyan)
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      pts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(mapX(px), mapY(py));
        else ctx.lineTo(mapX(px), mapY(py));
      });
      ctx.stroke();

      // Node markers & clean labels
      const nodeNames = ['Başlangıç', 'A', 'B', 'C (Bitiş)'];
      pts.forEach(([px, py], i) => {
        const sx = mapX(px), sy = mapY(py);
        ctx.fillStyle = i === 0 ? '#94a3b8' : PALETTE.cyan;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, i === 0 ? 5.5 : 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(nodeNames[i], sx, sy - 11);
      });

      const segment = Math.min(2, Math.floor(point.x / 2));
      const carX = mapX(point.x), carY = mapY(point.y);
      const carAng = Math.atan2(mapY(pts[segment + 1][1]) - mapY(pts[segment][1]), mapX(2) - mapX(0));

      ctx.save();
      ctx.translate(carX, carY);
      ctx.rotate(carAng);
      // Soft car shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath(); ctx.roundRect(-18, -9, 36, 20, 6); ctx.fill();
      // Headlight beams
      const hlG = ctx.createLinearGradient(17, 0, 48, 0);
      hlG.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
      hlG.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = hlG;
      ctx.beginPath(); ctx.moveTo(16, -7); ctx.lineTo(48, -14); ctx.lineTo(48, 14); ctx.lineTo(16, 7); ctx.closePath(); ctx.fill();
      // 4 dark wheels
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-13, -11, 8, 3); ctx.fillRect(5, -11, 8, 3);
      ctx.fillRect(-13, 8, 8, 3); ctx.fillRect(5, 8, 8, 3);
      // Sleek red car body
      const carG = ctx.createLinearGradient(-18, -9, 18, 9);
      carG.addColorStop(0, '#dc2626');
      carG.addColorStop(0.5, '#ef4444');
      carG.addColorStop(1, '#b91c1c');
      ctx.fillStyle = carG;
      ctx.strokeStyle = '#fecaca';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(-17, -9, 34, 18, 6); ctx.fill(); ctx.stroke();
      // Windshield & rear glass
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath(); ctx.roundRect(2, -6.5, 7, 13, 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.roundRect(-12, -6, 6, 12, 2); ctx.fill();
      ctx.restore();

      // Compact inline legend inside top-left of coordinate plane
      ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillText(`— Alınan Yol: ${fmt(distTotal, 1)} m`, gx + 12, gy + 8);
      ctx.fillStyle = PALETTE.emerald;
      ctx.fillText(`--- Yer Değiştirme: ${fmt(disp, 1)} m`, gx + 12, gy + 24);
      ctx.restore();

      pts.slice(1).forEach(([x, y], i) => {
        const nd = { id: `mNode${i + 1}`, x, y, hint: `${'ABC'[i]} Noktasını Sürükle` };
        const wPt = lab.toWorld(mapX(nd.x), mapY(nd.y));
        lab.registerHandle(nd.id, wPt.x, wPt.y, (_wx, wy) => {
          const sy = lab.toScreen(0, wy).y;
          const nv = clamp(((gy + gh - sy) / Math.max(20, gh)) * 10, 0, 10);
          st[nd.id] = Math.round(nv);
          st.syncUI?.();
        }, { color: PALETTE.cyan, radius: 18, hint: nd.hint });
      });
    }
  }
];
