import { drawBranchExample } from './branch_examples.js';
import { FUNDAMENTAL_FORCES_SIM } from './fundamental_forces.js';
import { MOTION_TYPES_SIM } from './motion_types.js';
/**
 * 9. Sınıf Fizik — Eksik MEB TYMM Simülasyonları (12 Modül)
 * TYMM: FİZ.9.1.2, FİZ.9.1.3, FİZ.9.1.4, FİZ.9.2.1, FİZ.9.2.5, FİZ.9.2.7,
 *       FİZ.9.3.3, FİZ.9.3.6, FİZ.9.4.2, FİZ.9.4.3, FİZ.9.4.4, FİZ.9.4.5
 */
import { CONST, clamp, lerp, deg2rad, fmt, sci, solveWaterPhase, calorimeter } from '../../core/math.js';
import { PALETTE, drawRichText, drawRichCtxText, measureRichText } from '../../core/canvas2d.js';
import { addBench, addInstrumentDisplay, customMat, pbrMat } from '../../core/rigs3d_helpers.js';
import { drawSkyBackdrop, drawGlassVessel, drawThermalSource, drawMicroLens, drawFlowStreamlines, drawInstrumentPill, getStageLayout, drawStageHeader } from './g9_visual_kit.js';
import { drawMetalRect, drawWoodBox, drawOpticalRail, drawGlassSlab, drawDigitalMeter, drawBrassPin, drawStatusLED, drawContactShadow, drawDimBracket, drawArrowPx, rgbaFromHex } from '../enrichment_helpers.js';
import { drawSimSprite } from '../realistic_sprites.js';

// Normal fusion point data: OpenStax University Physics Vol. 2, table 1.4.
const ETHANOL_FUSION_KJ_PER_KG = 104;
export const TEMPERATURE_SCALES = {
  '°C': { unit: '°C', convert: celsius => celsius },
  K: { unit: 'K', convert: celsius => celsius + 273.15 },
  '°F': { unit: '°F', convert: celsius => celsius * 1.8 + 32 }
};

const SIGMA_SB = 5.670374419e-8; // Stefan-Boltzmann W/(m^2·K^4)
const M_EARTH = 5.9722e24;       // kg
const R_EARTH = 6.371e6;         // m

const MEB_TYMM_U91_URL = 'https://tymm.meb.gov.tr/fizik-dersi/unite/43';

function wrapText91(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const BRANCHES_912 = [
  {
    name: 'Mekanik',
    device: 'Asma Köprü',
    trait: 'Kuvvet, hareket ve denge ilişkisi',
    distinction: 'Makro cisimlerin hareketi, sürati, dengesi ve etkiyen kuvvetleri inceler.',
    examples: ['Asma köprü halatları', 'Gezegen yörüngeleri'],
    color: PALETTE.emerald,
    subBranches: ['Mekanik', 'Termodinamik']
  },
  {
    name: 'Termodinamik',
    device: 'Vakumlu Termos',
    trait: 'Isı aktarımı, sıcaklık ve ısıl denge',
    distinction: 'Isı aktarımını, sıcaklık değişimini ve ısı makinelerini inceler.',
    examples: ['Vakumlu termos yalıtımı', 'Buzdolabı ve klima çevrimi'],
    color: PALETTE.orange,
    subBranches: ['Termodinamik', 'Katı Hâl Fiziği']
  },
  {
    name: 'Elektromanyetizma',
    device: 'Manyetik Kaldırmalı Tren',
    trait: 'Elektrik akımı ve manyetik alan etkileşimi',
    distinction: 'Yüklü parçacık akışı, mıknatıslar, elektromıknatıs ve manyetik kuvvetleri inceler.',
    examples: ['Manyetik kaldırmalı tren', 'Pusula iğnesinin sapması'],
    color: PALETTE.blue,
    subBranches: ['Elektromanyetizma', 'Mekanik', 'Katı Hâl Fiziği']
  },
  {
    name: 'Optik',
    device: 'Fiber Optik Hat',
    trait: 'Işığın yansıma, kırılma ve yayılması',
    distinction: 'Işığın madde ile etkileşimini, gölge, ayna, mercek ve tam yansımayı inceler.',
    examples: ['Fiber optik veri hattı', 'Büyüteçte ışığın odaklanması'],
    color: PALETTE.cyan,
    subBranches: ['Optik', 'Elektromanyetizma']
  },
  {
    name: 'Katı Hâl Fiziği',
    device: 'LED ve Mikroçip',
    trait: 'Kristal yapıdaki katıların iletkenliği',
    distinction: 'Tekil atom yerine çok sayıda atomun düzenli kristal örgüdeki elektriksel ve optik özelliklerini inceler.',
    examples: ['LED ve yarı iletken mikroçip', 'Güneş gözesi'],
    color: PALETTE.indigo,
    subBranches: ['Katı Hâl Fiziği', 'Elektromanyetizma', 'Optik']
  },
  {
    name: 'Atom Fiziği',
    device: 'Lazer Işın Kaynağı',
    trait: 'Atom yapısı ve elektron enerji geçişleri',
    distinction: 'Çekirdeğin içini değil, elektron dizilimini, uyarılmayı ve molekül bağlarını inceler.',
    examples: ['Lazer ışın kaynağı', 'Gazların çizgi tayfları'],
    color: PALETTE.violet,
    subBranches: ['Atom Fiziği', 'Optik']
  },
  {
    name: 'Nükleer Fizik',
    device: 'PET Radyoizotop Tarayıcı',
    trait: 'Atom çekirdeğinin yapısı ve ışıması',
    distinction: 'Radyoaktif bozunma, fisyon, füzyon ve çekirdek kaynaklı ışımaları inceler (MR elektromanyetizmadır, PET nükleer fiziktir).',
    examples: ['PET radyoizotop tarama', 'Karbon-14 ile yaş tayini'],
    color: PALETTE.red,
    subBranches: ['Nükleer Fizik', 'Elektromanyetizma']
  },
  {
    name: 'Yüksek Enerji ve Plazma Fiziği',
    device: 'Uzay İyon Motoru',
    trait: 'İyonlaşmış gaz (plazma) ve temel parçacıklar',
    distinction: 'Aşırı yüksek sıcaklıktaki iyonize gazları ve hızlandırıcılardaki atom altı çarpışmaları inceler.',
    examples: ['Uzay iyon itki motoru', 'Kutup ışıkları'],
    color: PALETTE.amber,
    subBranches: ['Yüksek Enerji ve Plazma Fiziği', 'Elektromanyetizma']
  }
];

// 16 spoiler-free examples (8 official branches × 2 examples each)
const EXAMPLES_912 = [
  { label: 'Olay 1: Raylara değmeden süzülen hızlı tren', branch: 2, isSecondary: false, clue: 'Bobinlerden geçen elektrik akımı güçlü kaldırma kuvveti oluşturuyor.' },
  { label: 'Olay 2: Rüzgârda asma köprü halatlarının dengesi', branch: 0, isSecondary: false, clue: 'Taşıyıcı çelik halatlardaki gerilmeler köprü gövdesinin salınımını dengeliyor.' },
  { label: 'Olay 3: İnce cam kablolarla kıtalararası veri aktarımı', branch: 3, isSecondary: false, clue: 'Işık sinyali cam kılıf sınırından dışarı kaçmadan ardışık yansımalarla ilerliyor.' },
  { label: 'Olay 4: Çift cidarlı vakumlu kapta içeceğin sıcak kalması', branch: 1, isSecondary: false, clue: 'Havasız ara boşluk, içecek ile dış ortam arasındaki ısı alışverişini yavaşlatıyor.' },
  { label: 'Olay 5: Tek renkli ince ışın üreten hassas kesim aygıtı', branch: 5, isSecondary: false, clue: 'Üst enerji düzeyine uyarılan elektronlar alt düzeye inerken eş fazlı ışın salıyor.' },
  { label: 'Olay 6: Akıllı telefon ekranındaki ışık yayan diyot dizisi', branch: 4, isSecondary: false, clue: 'Düzenli kristal örgüye sahip yarı iletken katmanlardan akım geçince ışık oluşuyor.' },
  { label: 'Olay 7: Çekirdek kaynaklı ışıma ile tıbbi görüntüleme', branch: 6, isSecondary: false, clue: 'Kararsız çekirdeklerin bozunmasıyla çıkan ışınlar halka dedektörde algılanıyor.' },
  { label: 'Olay 8: İyonlaşmış gaz püskürten uzay aracı itkisi', branch: 7, isSecondary: false, clue: 'Elektronlarından ayrılmış sıcak gaz bulutu nozuldan çok yüksek hızla fırlatılıyor.' },
  { label: 'Olay 9: Evlerdeki buzdolabı ve klima çevrimi', branch: 1, isSecondary: true, clue: 'Soğutucu akışkanın hâl değişimiyle kapalı bölmeden dışarıya ısı aktarılıyor.' },
  { label: 'Olay 10: Büyüteçte paralel ışınların bir noktada toplanması', branch: 3, isSecondary: true, clue: 'Işık ışınları merceğin yüzeylerinde yön değiştirip bir noktada buluşuyor.' },
  { label: 'Olay 11: Bir gezegenin Güneş çevresinde dolanması', branch: 0, isSecondary: true, clue: 'Güneş’in gezegene uyguladığı çekim kuvveti, hızın yönünü sürekli değiştiriyor.' },
  { label: 'Olay 12: Akım geçen telin yanında pusula iğnesinin sapması', branch: 2, isSecondary: true, clue: 'Akım taşıyan tel çevresinde oluşan alan pusula iğnesini saptırıyor.' },
  { label: 'Olay 13: Güneş gözesinde elektrik akımının oluşması', branch: 4, isSecondary: true, clue: 'Işık alan silisyum kristalindeki yük taşıyıcıları hareket ederek akım oluşturuyor.' },
  { label: 'Olay 14: Karbon-14 ile arkeolojik yaş tayini', branch: 6, isSecondary: true, clue: 'Kararsız karbon çekirdekleri bozundukça örnekteki karbon-14 miktarı azalıyor.' },
  { label: 'Olay 15: Hidrojen gazının belirli renklerde ışık yayması', branch: 5, isSecondary: true, clue: 'Uyarılmış hidrojen atomlarının elektronları daha düşük enerji düzeylerine inerken belirli renklerde ışık yayılıyor.' },
  { label: 'Olay 16: Kutup ışıkları (aurora)', branch: 7, isSecondary: true, clue: 'Uzaydan gelen yüklü parçacıklar üst atmosferdeki tanecikleri uyarıyor. Bu tanecikler ışık yayıyor.' }
];

const SCIENTISTS_913 = [
  {
    name: 'Galileo Galilei', shortName: 'Galileo', era: '1564–1642', mebCore: false,
    method: 'Kontrollü Deney ve Ölçüm',
    work: 'Eğik düzlem üzerinde serbest bırakılan kürenin eşit sürelerde aldığı yolları ölçerek düzgün hızlanan hareketi sayısallaştırdı.',
    perseverance: 'Zamanın saatleri serbest düşmeyi ölçmeye yetmeyince hareketi eğik düzlemle "yavaşlatarak" sorunu dahiyane biçimde aştı.',
    daily: 'Araç ivmelenmesi, asansör hareketi ve spor analizindeki kinematik hesapların temelini oluşturur.'
  },
  {
    name: 'El-Cezerî', shortName: 'El-Cezerî', era: '1136–1206', mebCore: false,
    method: 'Mekanik Tasarım ve Geri Besleme',
    work: 'Su gücü, dişli, şamandıra ve krank-biyel mekanizmalarıyla düzenli çalışan otomatik su saatleri ve makineler geliştirdi.',
    perseverance: 'El-Câmi beyne’l-İlm adlı eserinde yalnızca çizim yapmakla kalmayıp her düzeneği bizzat üretip defalarca test ettiğini vurgular.',
    daily: 'Otomatik kontrol sistemleri, robotik aktüatörler ve su/sıvı seviye valflerine öncülük etti.'
  },
  {
    name: 'Isaac Newton', shortName: 'Newton', era: '1643–1727', mebCore: true,
    method: 'Optik Deney ve Matematiksel Modelleme',
    work: 'Cam prizma ile beyaz ışığın renklerin karışımı olduğunu gösterdi; hareket yasaları ve evrensel kütle çekimini formüle etti.',
    perseverance: 'Tek prizma sonucunu yeterli görmeyip ikinci bir prizmayla ışığı yeniden birleştirerek olası itirazları deneyle çürüttü.',
    daily: 'Spektrometreler, köprü ve bina mühendisliği, uydu yörüngeleri ve uçuş dinamiği Newton yasalarına dayanır.'
  },
  {
    name: 'İbnülheysem', shortName: 'İbnülheysem', era: '965–1040', mebCore: true,
    method: 'Hipotez–Deney ve Kanıta Dayalı Optik',
    work: 'Kitâbü’l-Menâzır’da karanlık oda (camera obscura) deneyleriyle görmenin gözden çıkan ışınla değil, cisimden göze gelen ışıkla gerçekleştiğini kanıtladı.',
    perseverance: 'Yüzyıllardır tartışmasız kabul edilen eski görme kuramlarını otoriteye değil, tekrarlanabilir karanlık oda gözlemlerine dayanarak sorguladı.',
    daily: 'Fotoğraf makineleri, telefon kameraları, projeksiyon cihazları ve göz sağlığı optiği bu ilkeyle çalışır.'
  },
  {
    name: 'Hâzinî', shortName: 'Hâzinî', era: '1077–1155', mebCore: true,
    method: 'Hassas Ölçüm ve Hidrostatik Analiz',
    work: 'Kitâbü Mîzâni’l-Hikme’de geliştirdiği beş kefeli Hikmet Terazisi ile metallerin hava ve sudaki ağırlıklarından özkütle ve alaşım saflığını ölçtü.',
    perseverance: 'Hava sıcaklığının ve su yoğunluğunun ölçüme etkisini bile hesaba katarak binde bir hassasiyete ulaşan teraziler inşa etti.',
    daily: 'Kuyumculuk saflık kontrolü, malzeme laboratuvarları, hassas analitik teraziler ve yoğunluk ölçerlerin temelidir.'
  },
  {
    name: 'Albert Einstein', shortName: 'Einstein', era: '1879–1955', mebCore: true,
    method: 'Düşünce Deneyi ve Kuramsal Sentez',
    work: 'Fotoelektrik olayı ışığın enerji paketleri (foton) taşıdığı fikriyle açıkladı (1921 Nobel); ayrıca görelilik kuramlarını geliştirdi.',
    perseverance: 'Klasik dalga kuramının açıklayamadığı eşik frekansı verisini göz ardı etmeyip yerleşik kabulleri değiştiren yeni bir model kurdu.',
    daily: 'Güneş panelleri, otomatik açılan fotoselli kapılar, dijital kamera sensörleri ve GPS zaman düzeltmeleri bu bulgulara dayanır.'
  }
];

function newtonPrismDispersion(apexDeg) {
  const nRed = 1.613;
  const nViolet = 1.652;
  const nMid = 1.632;
  const A = deg2rad(clamp(Number(apexDeg ?? 25), 10, 55));
  const th1 = Math.asin(clamp(nMid * Math.sin(A * 0.5), -0.999, 0.999));
  const trace = (n) => {
    const r1 = Math.asin(clamp(Math.sin(th1) / n, -0.999, 0.999));
    const r2 = A - r1;
    const th2 = Math.asin(clamp(n * Math.sin(r2), -0.999, 0.999));
    return ((th1 + th2 - A) * 180) / Math.PI;
  };
  const devRedDeg = trace(nRed);
  const devVioletDeg = trace(nViolet);
  return { devRedDeg, devVioletDeg, sepDeg: devVioletDeg - devRedDeg };
}

function haziniAlloyDensity(goldPct) {
  const w = clamp(Number(goldPct ?? 70) / 100, 0, 1);
  return 1 / (w / 19.32 + (1 - w) / 10.49);
}

const H_EV_S_913 = 4.1356677e-15;
const PHI_NA_913 = 2.30; // Sodyum metali eşik enerjisi (eV)

function drawTymmPillBadge(ctx, x, y, text, color, isDark, active = true) {
  ctx.save();
  ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const w = tw + 18;
  const h = 22;
  // Soft elevation shadow
  ctx.fillStyle = isDark ? 'rgba(2, 6, 23, 0.34)' : 'rgba(15, 23, 42, 0.08)';
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y - h * 0.5 + 1.5, w, h, 11);
  ctx.fill();
  const bg = ctx.createLinearGradient(0, y - h * 0.5, 0, y + h * 0.5);
  if (active) {
    bg.addColorStop(0, isDark ? 'rgba(30, 41, 59, 0.90)' : 'rgba(255, 255, 255, 0.97)');
    bg.addColorStop(1, isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(241, 245, 249, 0.93)');
  } else {
    bg.addColorStop(0, isDark ? 'rgba(15, 23, 42, 0.52)' : 'rgba(248, 250, 252, 0.78)');
    bg.addColorStop(1, isDark ? 'rgba(15, 23, 42, 0.42)' : 'rgba(241, 245, 249, 0.68)');
  }
  ctx.fillStyle = bg;
  ctx.strokeStyle = color;
  ctx.lineWidth = active ? 1.6 : 1.0;
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y - h * 0.5, w, h, 11);
  ctx.fill();
  ctx.stroke();
  if (w > 26) {
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5 + 10, y - h * 0.5 + 1.1);
    ctx.lineTo(x + w * 0.5 - 10, y - h * 0.5 + 1.1);
    ctx.stroke();
  }
  ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
  return w;
}

function drawTymmMissionStrip(ctx, x, y, w, text, passed, isDark) {
  ctx.save();
  const h = 26;
  ctx.fillStyle = isDark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.08)';
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y - h * 0.5 + 2, w, h, 8);
  ctx.fill();
  const bg = ctx.createLinearGradient(0, y - h * 0.5, 0, y + h * 0.5);
  if (passed) {
    bg.addColorStop(0, isDark ? 'rgba(6, 95, 70, 0.90)' : 'rgba(236, 253, 245, 0.98)');
    bg.addColorStop(1, isDark ? 'rgba(6, 78, 59, 0.86)' : 'rgba(209, 250, 229, 0.93)');
  } else {
    bg.addColorStop(0, isDark ? 'rgba(92, 36, 6, 0.90)' : 'rgba(255, 251, 235, 0.98)');
    bg.addColorStop(1, isDark ? 'rgba(69, 26, 3, 0.86)' : 'rgba(254, 243, 199, 0.93)');
  }
  ctx.fillStyle = bg;
  ctx.strokeStyle = passed ? PALETTE.emerald : PALETTE.amber;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y - h * 0.5, w, h, 8);
  ctx.fill();
  ctx.stroke();
  if (w > 24) {
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.90)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5 + 8, y - h * 0.5 + 1.1);
    ctx.lineTo(x + w * 0.5 - 8, y - h * 0.5 + 1.1);
    ctx.stroke();
  }
  ctx.fillStyle = passed
    ? (isDark ? '#6ee7b7' : '#064e3b')
    : (isDark ? '#fde68a' : '#78350f');
  ctx.font = '700 11px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawRichCtxText(ctx, text, x, y + 0.5, Math.max(24, w - 12));
  ctx.restore();
}

// Strict 8 official MEB TYMM institutions for FİZ.9.1.4
const CENTERS_914 = [
  { name: 'ASELSAN (Türkiye)', shortName: 'ASELSAN', role: 'Elektro-Optik ve Radar Mühendisi', project: 'Faz Dizinli Hava Radarı ve Algılama', mode: 'radar', color: PALETTE.cyan, domain: 'Savunma elektroniği, optik ve haberleşme' },
  { name: 'MTA (Türkiye)', shortName: 'MTA', role: 'Jeofizik Mühendisi', project: 'Sismik Yansıma ve Yer Altı Araştırması', mode: 'geo', color: PALETTE.orange, domain: 'Maden Tetkik ve Arama Genel Müdürlüğü' },
  { name: 'TENMAK (Türkiye)', shortName: 'TENMAK', role: 'Radyasyon Güvenliği Fizikçisi', project: 'İzotop, Nükleer ve Temiz Enerji Ar-Ge', mode: 'shield', color: PALETTE.amber, domain: 'Enerji, Nükleer ve Maden Araştırma Kurumu' },
  { name: 'TUA (Türkiye)', shortName: 'TUA', role: 'Uzay Görev ve Yörünge Planlayıcısı', project: 'Millî Uzay Programı / Yer Gözlem Koordinasyonu', mode: 'orbit', color: PALETTE.emerald, domain: 'Türkiye Uzay Ajansı' },
  { name: 'TÜBİTAK (Türkiye)', shortName: 'TÜBİTAK', role: 'Uydu Sistem ve Metroloji Mühendisi', project: 'UZAY, UME, MAM, BİLGEM Araştırmaları', mode: 'orbit', color: PALETTE.emerald, domain: 'Bilimsel ve Teknolojik Araştırma Kurumu' },
  { name: 'CERN (İsviçre / Fransa)', shortName: 'CERN', role: 'Yüksek Enerji ve Parçacık Fizikçisi', project: 'Büyük Hadron Çarpıştırıcısı Dedektörleri', mode: 'lhc', color: PALETTE.violet, domain: 'Avrupa Nükleer Araştırma Merkezi' },
  { name: 'ESA (Avrupa)', shortName: 'ESA', role: 'Astrofizik ve Uçuş Dinamiği Mühendisi', project: 'Avrupa Derin Uzay ve Gezegen Görevleri', mode: 'space', color: PALETTE.blue, domain: 'Avrupa Uzay Ajansı' },
  { name: 'NASA (ABD)', shortName: 'NASA', role: 'Uzay Bilimleri ve İtki Mühendisi', project: 'Ay–Mars Geçiş Yörüngesi ve Uzay Teleskopları', mode: 'space', color: PALETTE.blue, domain: 'Ulusal Havacılık ve Uzay Dairesi' }
];

const INQUIRY_914 = [
  {
    tag: 'Tarihten Bugüne Kariyer Eşleştirme',
    prompt: 'El-Cezerî’nin otomatik kontrol ve hassas algılama mekanizmaları günümüzde en çok hangi kurumun mühendislik alanıyla örtüşür?',
    options: [
      'ASELSAN — Kontrol, radar ve elektro-optik sistemler',
      'MTA — Yer altı kayaç haritalama',
      'CERN — Atom altı parçacık çarpıştırma',
      'NASA — Derin uzay teleskopu gözlemi'
    ],
    correct: 0,
    feedback: 'El-Cezerî’nin geri beslemeli otomatik sistem yaklaşımı günümüzde ASELSAN (ve TÜBİTAK) bünyesindeki otomasyon, kontrol ve elektro-optik ekiplerinde sürer.'
  },
  {
    tag: 'Tarihten Bugüne Kariyer Eşleştirme',
    prompt: 'Nikola Tesla’nın yüksek gerilim, elektromıknatıs ve alternatif akım uzmanlığı bugün hangi kurumda devasa süper iletken mıknatıslarda kullanılır?',
    options: [
      'MTA — Yüzey mineral örnekleme',
      'CERN — Parçacık demetlerini yönlendiren elektromıknatıslar',
      'TUA — Astronot beslenme planlaması',
      'ESA — Meteorolojik bulut sınıflandırması'
    ],
    correct: 1,
    feedback: 'CERN’deki çarpıştırıcı halkası proton demetlerini büküp odaklamak için binlerce yüksek akımlı süper iletken elektromıknatıstan yararlanır.'
  },
  {
    tag: 'Tarihten Bugüne Kariyer Eşleştirme',
    prompt: 'Marie Curie’nin radyoaktivite ve izotop çalışmaları Türkiye’de öncelikle hangi araştırma kurumunun görev alanına girer?',
    options: [
      'TENMAK — Nükleer enerji, izotop ve radyasyon güvenliği',
      'TUA — Millî Uzay Programı koordinasyonu',
      'ASELSAN — Akustik sonar üretimi',
      'MTA — Yüzey topoğrafya çizimi'
    ],
    correct: 0,
    feedback: 'TENMAK (Türkiye Enerji, Nükleer ve Maden Araştırma Kurumu), radyoaktif izotoplar ve radyasyon güvenliği araştırmalarını yürütür.'
  },
  {
    tag: 'Kaynak Doğruluğu Değerlendirme (KB2.8)',
    prompt: 'CERN’deki yeni bir parçacık deneyi hakkında sosyal medyada "Dünya’yı yutacak kara delik üretildi" paylaşımı gördün. İlk adımın ne olmalı?',
    options: [
      'Çok paylaşıldığı için doğru kabul edip arkadaşlarına göndermek',
      'home.cern üzerindeki resmî güvenlik raporunu ve hakemli yayınları kontrol etmek',
      'Sadece yorumlardaki beğenilere göre karar vermek',
      'Fiziğin bu konuda hiçbir ölçüm yapamayacağını varsaymak'
    ],
    correct: 1,
    feedback: 'Güvenilir bilgi birincil kaynaklardan (home.cern resmî duyuruları ve hakemli bilimsel yayınlar) doğrulanır; viral paylaşım sayısı kanıt değildir.'
  },
  {
    tag: 'Kaynak Doğruluğu Değerlendirme (KB2.8)',
    prompt: 'Türkiye’nin uzay hedefleri ve astronot görevleri hakkında ödev hazırlarken hangi kaynak çifti en güvenilir birincil referansı sunar?',
    options: [
      'Anonim forum başlığı ve kısa video klibi',
      'tua.gov.tr ve tubitak.gov.tr resmî kurum sayfaları',
      'Tarihi belirtilmemiş kişisel blog yazıları',
      'Satış amaçlı reklam broşürleri'
    ],
    correct: 1,
    feedback: 'Resmî alan adlı (.gov.tr) kurum siteleri (TUA ve TÜBİTAK) görev kapsamı, tarih ve kariyer ilanları için doğrudan birincil kaynaktır.'
  },
  {
    tag: 'Kaynak Doğruluğu Değerlendirme (KB2.8)',
    prompt: 'Diri fay hatları ve jeotermal kaynak haritaları için hangi kurumun verisini doğrulama ölçütü alırsın?',
    options: [
      'mta.gov.tr — Maden Tetkik ve Arama Genel Müdürlüğü haritaları',
      'Rastgele hava durumu uygulamaları',
      'Kaynak göstermeyen sosyal medya harita görselleri',
      'NASA’nın Mars yüzeyi haritaları'
    ],
    correct: 0,
    feedback: 'Türkiye’nin diri fay, maden ve yer altı jeofizik haritaları MTA tarafından saha ölçümleriyle hazırlanır ve mta.gov.tr üzerinden yayımlanır.'
  }
];

// The first two cards use the student's institution. The remaining six are optional.
const PROJECTS_914 = {
  ASELSAN: ['bir haberleşme bağlantısında sesin iletimini', 'Sinyalin şiddeti ve parazit düzeyi', 'Sinyal kalitesi haberleşme ekibinin iletimi değerlendirmesine yardım eder.'],
  MTA: ['yer altındaki bir tabakanın derinliğini', 'Dalganın hızı ve yankının dönüş süresi', 'Jeofizik mühendisi dalganın gidiş ve dönüş süresini ölçer. Derinlik tahmini için hız bilgisi de gerekir.'],
  TENMAK: ['iki malzemenin ışımayı ne kadar azalttığını', 'Aynı koşullarda malzemeden önceki ve sonraki ölçümler', 'Malzemelerin etkisini karşılaştırırken diğer deney koşulları aynı tutulur.'],
  TUA: ['bir uydunun Dünya çevresinde bir turu ne kadar sürede tamamladığını', 'Peş peşe iki turun başlangıç zamanları', 'Bir tam tur için geçen süre uydunun yörünge periyodudur.'],
  TÜBİTAK: ['bir uydu görüntüsünün yerde ne kadar ayrıntı gösterdiğini', 'Bir pikselin yerde karşılık geldiği uzunluk', 'Uydu görüntüsünde bir pikselin kapladığı alan, ayırt edilebilen ayrıntıyla ilişkilidir.'],
  CERN: ['bir çarpışmada oluşan yüklü parçacıkların hareketini', 'Parçacıkların dedektörde bıraktığı izler', 'Parçacık fizikçisi izlerin yönü ve eğriliği gibi gözlemlerden yararlanır.'],
  ESA: ['bir uzay aracının izlediği yolu', 'Farklı zamanlardaki konum ölçümleri', 'Uçuş ekibi konumun zamanla nasıl değiştiğini inceleyerek hareketi değerlendirir.'],
  NASA: ['bir uzay teleskobunun hangi renkleri ayırt edebildiğini', 'Algılayıcının yanıt verdiği ışık dalga boyları', 'Farklı renklerin dalga boyları farklıdır. Algılayıcı her dalga boyuna aynı yanıtı vermeyebilir.']
};

const INQUIRY_DECKS = CENTERS_914.map(({ shortName }, index) => {
  const [topic, data, feedback] = PROJECTS_914[shortName];
  const correct = (index + 3) % 4;
  const options = [2, 3, 5].map(offset => PROJECTS_914[CENTERS_914[(index + offset) % CENTERS_914.length].shortName][1]);
  options.splice(correct, 0, data);
  const sources = [
    'Kurumun bütün çalışanlarına ait toplam personel sayısı',
    'Projenin kaynağı belirtilmemiş tanıtım görseli',
    'Aynı meslekle ilgili başka bir kurumun iş ilanı'
  ];
  const sourceIndex = (index + 1) % 4;
  sources.splice(sourceIndex, 0, shortName + ' proje ekibinin görevlerini açıklayan tarihli rapor');
  return [
    { tag: 'Meslek', prompt: shortName + ' için bir örnek çalışma düşün. Ekip ' + topic + ' araştırıyor. Hangi veri doğrudan işe yarar?', options, correct, feedback },
    { tag: 'Kaynak', prompt: 'Bir paylaşımda bu çalışmayı ' + shortName + ' bünyesinde hangi meslek grubunun yaptığı yazıyor. Hangi belge iddiayı en doğrudan sınar?', options: sources, correct: sourceIndex,
      feedback: 'Belge aynı kurumu, projeyi ve ekibin görevini belirtmeli. Yazarını ve tarihini de kontrol et.' },
    ...INQUIRY_914
  ];
});

function inquiry914(state) {
  const center = clamp(Math.round(Number(state.center ?? 0)), 0, CENTERS_914.length - 1);
  const cards = INQUIRY_DECKS[center];
  const qIdx = clamp(Math.round(Number(state.inquiryIdx ?? 0)), 0, cards.length - 1);
  if (!(state.cardProgress instanceof Map)) state.cardProgress = new Map();
  if (!state.cardProgress.has(center)) state.cardProgress.set(center, new Set());
  return { cards, qIdx, q: cards[qIdx], solved: state.cardProgress.get(center) };
}

export function modeOf914(state) {
  const cIdx = clamp(Math.round(Number(state?.center ?? 0)), 0, CENTERS_914.length - 1);
  return CENTERS_914[cIdx].mode;
}

const V_P_SEISMIC_914 = 5.2; // Ortalama üst kabuk P-dalgası hızı (km/s)

const RESEARCH_RANGES = {
  orbit: { parameter: 'altKm', min: 500, max: 3500, initial: 2000 },
  lhc: { parameter: 'beamTeV', min: 1, max: 14, initial: 8.5 },
  radar: { parameter: 'radarKm', min: 50, max: 300, initial: 200 },
  geo: { parameter: 'geoDepthKm', min: 1, max: 12, initial: 5 },
  shield: { parameter: 'shieldCm', min: 0, max: 20, initial: 12 },
  space: { parameter: 'rocketVel', min: 7.0, max: 12.0, initial: 10.6 }
};
const RADAR_TARGETS = [
  { rFrac: 0.34, baseA: 0.7, speed: 0.08 },
  { rFrac: 0.56, baseA: 2.3, speed: -0.06 },
  { rFrac: 0.74, baseA: 4.1, speed: 0.05 },
  { rFrac: 0.90, baseA: 5.4, speed: -0.04 }
];

function researchFraction(mode, value) {
  const { min, max } = RESEARCH_RANGES[mode];
  return clamp((value - min) / (max - min), 0, 1);
}

function researchSetup(state, mode) {
  const { parameter, initial } = RESEARCH_RANGES[mode];
  const value = Number(state[parameter] ?? initial);
  return { value, fraction: researchFraction(mode, value) };
}

function orbitalSpeed(altKm) {
  return Math.sqrt(CONST.G * M_EARTH / (R_EARTH + altKm * 1000)) / 1000;
}

function orbitalGsdM(altKm, precision) {
  return (altKm / 500) * (6 - clamp(Number(precision) || 3, 1, 5)) * 0.45;
}

function seismicEchoSec(depthKm) {
  return (2 * depthKm) / V_P_SEISMIC_914;
}

function simulatedTrackCount(energyTeV, precision) {
  return Math.round(8 + researchFraction('lhc', energyTeV) * 26 + precision * 3);
}

function simulatedDoseRate(thicknessCm) {
  return 100 * Math.exp(-0.58 * thicknessCm);
}

const DERIVED_921 = [
  { name: 'Kuvvet', symbol: 'N', tool: 'Dinamometre', expM: 1, expL: 1, expT: -2, color: PALETTE.red },
  { name: 'Basınç', symbol: 'Pa', tool: 'Manometre', expM: 1, expL: -1, expT: -2, color: PALETTE.amber },
  { name: 'Enerji / İş', symbol: 'J', tool: 'Kalorimetre / İş Ölçer', expM: 1, expL: 2, expT: -2, color: PALETTE.emerald },
  { name: 'Güç', symbol: 'W', tool: 'Wattmetre', expM: 1, expL: 2, expT: -3, color: PALETTE.violet },
  { name: 'Sürat', symbol: 'm/s', tool: 'Hızölçer / Fotokapı', expM: 0, expL: 1, expT: -1, color: PALETTE.cyan }
];

const FUNDAMENTAL_SI = [
  { name: 'Kütle', unit: 'kg', tool: 'Eşit Kollu Terazi' },
  { name: 'Işık Şiddeti', unit: 'cd', tool: 'Fotometre' },
  { name: 'Sıcaklık', unit: 'K', tool: 'Termometre' },
  { name: 'Akım Şiddeti', unit: 'A', tool: 'Ampermetre' },
  { name: 'Madde Miktarı', unit: 'mol', tool: 'Ölçü aleti yok (Hesaplanır)' },
  { name: 'Uzunluk', unit: 'm', tool: 'Çelik Cetvel' },
  { name: 'Zaman', unit: 's', tool: 'Kronometre' }
];

export const HEAT_SAMPLES = [
  { name: 'Su', specificHeat: CONST.c_water, color: '#39c4dc' },
  { name: 'Alüminyum', specificHeat: 900, color: '#a4b6c9' },
  { name: 'Demir', specificHeat: 450, color: '#9298ef' },
  { name: 'Bakır', specificHeat: 385, color: '#ed9b62' }
];

export function sampleTemperature(sample, mass, heatJ) {
  return 20 + heatJ / (mass * sample.specificHeat);
}

function heatTransferPowers(temperature, conductivity, length) {
  const delta = temperature - 300;
  return [
    conductivity * 0.01 * delta / length,
    25 * 0.05 * delta,
    0.85 * SIGMA_SB * 0.05 * (temperature ** 4 - 300 ** 4)
  ];
}

export const GRADE9_EXTRA_TYMM = [
  /* =========================================================================
   * 4. FİZ.9.2.1 — Temel ve Türetilmiş Fiziksel Nicelikler (KISA MUZ & SI Boyut Analizi)
   * ========================================================================= */
  {
    code: 'FİZ.9.2.1',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Temel ve Türetilmiş Nicelikler',
    skill: 'FBAB2 • Sınıflandırma',
    outcome: 'SI birim sistemindeki 7 temel büyüklüğü ölçü aletleriyle eşleştirir; türetilmiş niceliklerin temel ölçümlerden nasıl ortaya çıktığını deneysel olarak sınıflandırır.',
    context: 'Soldaki 7 SI temel büyüklüğünden (Kütle, Işık Şiddeti, Sıcaklık, Akım Şiddeti, Madde Miktarı, Uzunluk, Zaman) hangilerinin sağdaki dinamik deney tezgâhını beslediğini gözlemleyin.',
    steps: [
      'Tahmin Et: Kuvvet, basınç, enerji ve güç gibi büyüklüklerden hangilerinin temel, hangilerinin türetilmiş olduğunu ve zamanı yarıya indirmenin bunları nasıl etkileyeceğini kestir.',
      'Gözle: Türetilmiş büyüklük seçiciden her büyüklüğü sırayla aç; kütle, uzunluk ve zaman sürgülerini değiştirip SI birim açılımı ile sayısal değişimi kaydet.',
      'Açıkla: Aynı kütle ve uzunluk altında zaman küçüldükçe hangi büyüklüklerin daha keskin değiştiğini temel birim üslerine dayanarak açıkla.'
    ],
    misconception: 'Kuvvet (Newton) ve ağırlığın temel büyüklük olduğu sanılır; oysa temel büyüklük kütle (kg) olup kuvvet; kütle, uzunluk ve zaman ölçümlerinden türetilmiş bir niceliktir.',
    boundary: 'SI birim sisteminde 7 temel büyüklük tanımlıdır; bu tezgâhta mekanik türetilmiş nicelikler kütle, uzunluk ve zaman ölçümleri üzerinden incelenir.',
    legend: [
      { color: PALETTE.emerald, label: 'Aktif Temel Alet' },
      { color: PALETTE.red, label: 'Türetilmiş Düzenek' },
      { color: PALETTE.slate, label: 'Pasif Temel Alet' }
    ],
    controls: [
      {
        id: 'derived',
        label: 'Türetilmiş Büyüklük',
        type: 'select',
        default: 0,
        options: DERIVED_921.map((d, idx) => ({ value: idx, label: `${d.name} [${d.symbol}]` }))
      },
      { id: 'mVal', label: 'Kütle', min: 1, max: 20, step: 1, default: 5, unit: 'kg', visibleWhen: (st) => Math.round(Number(st.derived) || 0) !== 4 },
      { id: 'lVal', label: 'Uzunluk', min: 1, max: 10, step: 0.5, default: 4, unit: 'm' },
      { id: 'tVal', label: 'Zaman', min: 0.5, max: 5.0, step: 0.5, default: 2.0, unit: 's' }
    ],
    presets: [
      { label: 'Kuvvet', values: { derived: 0, mVal: 5, lVal: 4, tVal: 2.0 } },
      { label: 'Basınç', values: { derived: 1, mVal: 10, lVal: 2, tVal: 1.0 } },
      { label: 'Enerji', values: { derived: 2, mVal: 4, lVal: 5, tVal: 2.0 } },
      { label: 'Güç', values: { derived: 3, mVal: 6, lVal: 4, tVal: 2.0 } }
    ],
    probe: {
      question: 'Aşağıdaki fiziksel niceliklerden hangisi SI birim sisteminde doğrudan tek bir temel ölçü aletiyle ölçülen temel bir büyüklüktür?',
      options: ['Elektrik Akım Şiddeti (Amper)', 'Enerji (Joule)', 'Basınç (Pascal)', 'Kuvvet (Newton)'],
      correct: 0,
      explanation: 'SI sistemindeki 7 temel büyüklükten biri Elektrik Akım Şiddeti (Ampermetre ile ölçülür); Kuvvet, Enerji ve Basınç ise türetilmiş büyüklüklerdir.'
    },
    init(state) {
      state.simT = 0;
    },
    onControlChange(state) {
      state.simT = 0;
    },
    update(state, dt) {
      const tMax = Math.max(0.5, Number(state.tVal) || 2.0);
      state.simT = Math.min(tMax, Math.max(0, Number(state.simT) || 0) + Math.min(0.05, Math.max(0, Number(dt) || 0)));
    },
    render2D(lab, state) {
      lab.setView(0, 0, 16.2, '', 8.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const { ctx, colors: c } = lab;
      const dark = Boolean(lab.isDark);
      const dIdx = clamp(Math.round(Number(state.derived) || 0), 0, DERIVED_921.length - 1);
      const d = DERIVED_921[dIdx];
      const mVal = clamp(Number(state.mVal) || 5, 1, 20);
      const lVal = clamp(Number(state.lVal) || 4, 1, 10);
      const tVal = clamp(Number(state.tVal) || 2.0, 0.5, 5.0);
      const val = mVal ** d.expM * lVal ** d.expL * tVal ** d.expT;
      const t = Math.min(tVal, Math.max(0, Number(state.simT ?? state.t) || 0));
      const accent = dark ? '#34d399' : '#059669';

      const active = new Set();
      if (d.expM !== 0) active.add(0);
      if (d.expL !== 0) active.add(5);
      if (d.expT !== 0) active.add(6);

      const siBreakdown = ['kg·m/s²', 'kg/(m·s²)', 'kg·m²/s²', 'kg·m²/s³', 'm/s'][dIdx];

      // Unified Studio Stage Layout (matching flagship physics_six_worlds & motion_types)
      const L = getStageLayout(lab, { headerH: 50, footerH: 64, padX: 16, padY: 10, gap: 10 });
      const compact = L.body.w < 620 || L.body.h < 250;
      const uScale = clamp(Math.min(L.body.w / 760, L.body.h / 285), 0.62, 1.30);

      // 1) Flagship Studio Header
      drawStageHeader(ctx, L.header, `${d.name} (${d.symbol}) · SI Ölçüm Tezgâhı`, {
        subtitle: `SI temel birim açılımı: ${siBreakdown}`,
        badge: `${fmt(val, 2)} ${d.symbol}`,
        accent: d.color,
        dark
      });

      // 2) Studio Atmospheric Spotlight & Recessed Lab Frame inside L.body
      const { x: bx, y: by, w: bw, h: bh } = L.body;
      ctx.save();
      const spotG = ctx.createRadialGradient(bx + bw * 0.44, by + bh * 0.25, 16, bx + bw * 0.44, by + bh * 0.45, Math.max(bw, bh) * 0.72);
      spotG.addColorStop(0, dark ? rgbaFromHex(d.color, 0.14) : rgbaFromHex(d.color, 0.08));
      spotG.addColorStop(0.55, dark ? 'rgba(30,41,59,0.22)' : 'rgba(226,232,240,0.25)');
      spotG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spotG;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 12);
      ctx.fill();
      ctx.restore();

      // Grounded Walnut Studio Workbench
      const benchH = clamp(20 * uScale, 15, 24);
      const benchY = by + bh - benchH - 8;
      drawWoodBox(ctx, bx + 6, benchY, bw - 12, benchH, { tone: dark ? 'walnut' : 'spruce', radius: 5, grains: 8, cleats: true, shadow: 6 });
      drawBrassPin(ctx, bx + 20, benchY + benchH * 0.5, 3, 'brass');
      drawBrassPin(ctx, bx + bw - 20, benchY + benchH * 0.5, 3, 'brass');

      // Helper: 2-pass 3D-shaded horizontal Bezier helical steel coil spring
      const drawHorizHelixSpring = (x1, x2, cy, coils, amp) => {
        const len = Math.max(18, x2 - x1);
        const pitch = len / coils;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = dark ? '#334155' : '#475569';
        ctx.lineWidth = Math.max(2.6, 3.6 * uScale);
        for (let i = 0; i < coils; i++) {
          const sx = x1 + i * pitch;
          ctx.beginPath();
          ctx.moveTo(sx + pitch * 0.5, cy + amp);
          ctx.bezierCurveTo(sx + pitch * 0.78, cy + amp, sx + pitch * 0.72, cy - amp, sx + pitch, cy - amp);
          ctx.stroke();
        }
        for (let i = 0; i < coils; i++) {
          const sx = x1 + i * pitch;
          const cG = ctx.createLinearGradient(0, cy - amp, 0, cy + amp);
          cG.addColorStop(0, '#f8fafc');
          cG.addColorStop(0.45, '#94a3b8');
          cG.addColorStop(1, '#334155');
          ctx.strokeStyle = cG;
          ctx.lineWidth = Math.max(3.0, 4.2 * uScale);
          ctx.beginPath();
          ctx.moveTo(sx, cy - amp);
          ctx.bezierCurveTo(sx + pitch * 0.28, cy - amp, sx + pitch * 0.22, cy + amp, sx + pitch * 0.5, cy + amp);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.68)';
          ctx.lineWidth = 1.2 * uScale;
          ctx.beginPath();
          ctx.moveTo(sx + pitch * 0.06, cy - amp + 1.2);
          ctx.bezierCurveTo(sx + pitch * 0.28, cy - amp + 1, sx + pitch * 0.24, cy + amp * 0.4, sx + pitch * 0.44, cy + amp * 0.6);
          ctx.stroke();
        }
        ctx.restore();
      };

      // Right-side Studio Digital Readout Console (anodized bezel, OLED digits, jacks)
      const meterW = clamp(156 * uScale, 120, 182);
      const meterH = clamp(98 * uScale, 78, 114);
      const meterX = bx + bw - meterW - 18;
      const meterY = benchY - meterH - 18 * uScale;
      drawMetalRect(ctx, meterX + meterW * 0.5 - 8 * uScale, meterY + meterH - 2, 16 * uScale, 18 * uScale, { tone: 'dark', dir: 'h', radius: 2 });
      drawMetalRect(ctx, meterX + meterW * 0.5 - 28 * uScale, benchY - 7 * uScale, 56 * uScale, 7 * uScale, { tone: 'dark', dir: 'v', radius: 3 });
      drawContactShadow(ctx, meterX + meterW * 0.5, benchY + 1, 34 * uScale, 4, 0.34);
      drawDigitalMeter(ctx, meterX, meterY, meterW, meterH, {
        title: d.tool.toUpperCase(),
        value: fmt(val, 2),
        unit: d.symbol,
        sub: siBreakdown,
        accent: d.color,
        dark,
        ledOn: true,
        jacks: true
      });

      // 3) FULL-SCALE HERO PHYSICAL APPARATUS ON WORKBENCH
      const appL = bx + 22;
      const appR = meterX - 24;
      const appW = Math.max(180, appR - appL);
      const appCx = (appL + appR) * 0.5;

      if (dIdx === 0 || dIdx === 4) {
        const railH = clamp(15 * uScale, 12, 18);
        const railY = benchY - railH;
        drawOpticalRail(ctx, appL, appR, railY, railH, dark, Math.max(18, Math.round(lVal * 4)));
        drawDimBracket(ctx, appL + 18 * uScale, benchY + 2, appR - 18 * uScale, benchY + 2, `L = ${fmt(lVal, 1)} m`, '#38bdf8', dark, 6);

        const u = clamp(t / tVal, 0, 1);
        const prog = dIdx === 0 ? u * u : u;
        const spanPx = (0.38 + (lVal / 10) * 0.62) * (appW - 134 * uScale);
        const carX = appL + 52 * uScale + prog * spanPx;
        const carW = 86 * uScale;
        const carH = 34 * uScale;
        const wheelR = 11.5 * uScale;
        const carBotY = railY - wheelR * 1.15;

        if (dIdx === 0) {
          const postX = appR - 22 * uScale;
          const cableY = carBotY - carH * 0.45;
          drawMetalRect(ctx, postX - 11 * uScale, railY - 76 * uScale, 22 * uScale, 76 * uScale, { tone: 'steel', dir: 'h', radius: 4, bolts: true });
          drawStatusLED(ctx, postX, railY - 66 * uScale, 3.2 * uScale, '#ef4444', true, dark);
          drawBrassPin(ctx, postX - 11 * uScale, cableY, 4 * uScale, 'brass');
          // Tension cable pulling the cart right (consistent with +F force direction)
          ctx.save();
          ctx.strokeStyle = dark ? '#cbd5e1' : '#334155';
          ctx.lineWidth = Math.max(2.2, 3.0 * uScale);
          ctx.beginPath();
          ctx.moveTo(carX + carW * 0.5 + 2, cableY);
          ctx.lineTo(postX - 11 * uScale, cableY);
          ctx.stroke();
          ctx.restore();
          const dynW = clamp(46 * uScale, 36, 56);
          const dynH = clamp(16 * uScale, 13, 20);
          const dynX = clamp(carX + carW * 0.5 + 6 * uScale, carX + carW * 0.5 + 4, postX - 14 * uScale - dynW);
          if (postX - 14 * uScale - (carX + carW * 0.5 + 6 * uScale) > dynW + 4) {
            drawMetalRect(ctx, dynX, cableY - dynH * 0.5, dynW, dynH, { tone: 'anodized', dir: 'v', radius: 4 });
            ctx.save();
            ctx.fillStyle = d.color;
            const gaugeFrac = clamp(val / 40, 0.12, 0.92);
            ctx.fillRect(dynX + 5 * uScale, cableY - 2.5 * uScale, (dynW - 10 * uScale) * gaugeFrac, 5 * uScale);
            ctx.restore();
          }
        } else {
          const g1X = appL + 52 * uScale;
          const g2X = g1X + spanPx;
          [g1X, g2X].forEach((gx, gi) => {
            const broken = Math.abs(carX - gx) < carW * 0.46;
            drawMetalRect(ctx, gx - 6 * uScale, railY - 88 * uScale, 12 * uScale, 88 * uScale, { tone: 'anodized', dir: 'h', radius: 3 });
            drawMetalRect(ctx, gx - 12 * uScale, railY - 94 * uScale, 24 * uScale, 12 * uScale, { tone: 'dark', dir: 'v', radius: 3 });
            drawStatusLED(ctx, gx, railY - 88 * uScale, 3.8 * uScale, broken ? '#ef4444' : '#34d399', true, dark);
            ctx.save();
            ctx.strokeStyle = broken ? 'rgba(239,68,68,0.85)' : 'rgba(52,211,153,0.52)';
            ctx.lineWidth = broken ? 2.4 : 1.6;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(gx, railY - 82 * uScale);
            ctx.lineTo(gx, railY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = c.textMuted;
            drawRichText(ctx, gi === 0 ? 'Fotosel A' : 'Fotosel B', gx, railY - 104 * uScale, Math.max(8.5, 9.5 * uScale), '700', 'center');
            ctx.restore();
          });
        }

        drawContactShadow(ctx, carX, railY + 1, carW * 0.54, 4, 0.36);
        drawMetalRect(ctx, carX - carW * 0.5, carBotY - carH, carW, carH, { tone: 'steel', dir: 'v', radius: 6, bolts: true });
        ctx.save();
        const stripeG = ctx.createLinearGradient(carX - carW * 0.45, carBotY - carH + 3, carX + carW * 0.45, carBotY - carH + 14 * uScale);
        stripeG.addColorStop(0, d.color);
        stripeG.addColorStop(1, rgbaFromHex(d.color, 0.55));
        ctx.fillStyle = stripeG;
        ctx.beginPath();
        ctx.roundRect(carX - carW * 0.46, carBotY - carH + 4 * uScale, carW * 0.92, 10 * uScale, 3);
        ctx.fill();
        ctx.restore();
        drawBrassPin(ctx, carX + carW * 0.5, carBotY - carH * 0.45, 3.6 * uScale, 'brass');

        if (dIdx === 0) {
          const mW = (32 + (mVal / 20) * 20) * uScale;
          const mH = (18 + (mVal / 20) * 18) * uScale;
          drawMetalRect(ctx, carX - mW * 0.5, carBotY - carH - mH, mW, mH, { tone: 'brass', dir: 'h', radius: 4 });
          drawBrassPin(ctx, carX, carBotY - carH - mH - 3 * uScale, 4.2 * uScale, 'brass');
          ctx.fillStyle = '#1e1b18';
          drawRichText(ctx, `${mVal} kg`, carX, carBotY - carH - mH * 0.5, Math.max(8.5, 10 * uScale), '700', 'center');
        }

        [-carW * 0.33, carW * 0.33].forEach((wx) => {
          ctx.save();
          ctx.translate(carX + wx, railY - wheelR);
          ctx.rotate(carX * 0.06);
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.arc(0, 0, wheelR, 0, Math.PI * 2); ctx.fill();
          const rimG = ctx.createRadialGradient(-2, -2, 1, 0, 0, wheelR * 0.78);
          rimG.addColorStop(0, '#f8fafc');
          rimG.addColorStop(0.6, '#94a3b8');
          rimG.addColorStop(1, '#334155');
          ctx.strokeStyle = rimG;
          ctx.lineWidth = 2.4 * uScale;
          ctx.beginPath(); ctx.arc(0, 0, wheelR * 0.72, 0, Math.PI * 2); ctx.stroke();
          for (let s = 0; s < 4; s++) {
            const sa = (s * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(sa) * -wheelR * 0.65, Math.sin(sa) * -wheelR * 0.65);
            ctx.lineTo(Math.cos(sa) * wheelR * 0.65, Math.sin(sa) * wheelR * 0.65);
            ctx.stroke();
          }
          drawBrassPin(ctx, 0, 0, 3 * uScale, 'brass');
          ctx.restore();
        });

        const vecLen = clamp((dIdx === 0 ? val * 1.45 : val * 14) * uScale, 36 * uScale, 102 * uScale);
        const vecY = carBotY - carH - (dIdx === 0 ? 48 : 22) * uScale;
        drawArrowPx(ctx, carX, vecY, carX + vecLen, vecY, d.color, 3.2 * uScale, 9 * uScale, { glow: true });
        ctx.fillStyle = d.color;
        drawRichText(ctx, dIdx === 0 ? `F = ${fmt(val, 1)} N` : `v = ${fmt(val, 1)} m/s`, carX + vecLen * 0.5, vecY - 12 * uScale, Math.max(9.5, 11 * uScale), '700', 'center');
      } else if (dIdx === 1) {
        const cylW = clamp((92 + (lVal / 10) * 56) * uScale, 82, 162);
        const cylH = clamp(128 * uScale, 98, 152);
        const cylTop = benchY - cylH;
        const compFrac = clamp(val / 28, 0.14, 0.70);
        const fluidH = cylH * (0.80 - compFrac * 0.45);
        const pistonY = benchY - fluidH;

        drawContactShadow(ctx, appCx, benchY + 1, cylW * 0.62, 5, 0.36);
        drawMetalRect(ctx, appCx - cylW * 0.58, benchY - 10 * uScale, cylW * 1.16, 10 * uScale, { tone: 'dark', dir: 'v', radius: 3, bolts: true });

        ctx.save();
        const flG = ctx.createLinearGradient(appCx - cylW * 0.5, pistonY, appCx + cylW * 0.5, benchY - 10 * uScale);
        flG.addColorStop(0, '#f59e0b');
        flG.addColorStop(0.5, '#fbbf24');
        flG.addColorStop(1, '#b45309');
        ctx.fillStyle = flG;
        ctx.fillRect(appCx - cylW * 0.47, pistonY, cylW * 0.94, benchY - 10 * uScale - pistonY);
        ctx.restore();

        drawGlassSlab(ctx, appCx - cylW * 0.5, cylTop, cylW, cylH - 8 * uScale, { tint: '#38bdf8', radius: 5, dark, opacity: 0.85, streaks: true });
        drawMetalRect(ctx, appCx - cylW * 0.48, pistonY - 16 * uScale, cylW * 0.96, 16 * uScale, { tone: 'steel', dir: 'v', radius: 3 });
        drawMetalRect(ctx, appCx - 8 * uScale, pistonY - 52 * uScale, 16 * uScale, 38 * uScale, { tone: 'aluminum', dir: 'h', radius: 2 });

        const mW = (48 + (mVal / 20) * 28) * uScale;
        const mH = (22 + (mVal / 20) * 14) * uScale;
        drawMetalRect(ctx, appCx - mW * 0.5, pistonY - 52 * uScale - mH, mW, mH, { tone: 'brass', dir: 'h', radius: 4 });
        ctx.fillStyle = '#1e1b18';
        drawRichText(ctx, `${mVal} kg`, appCx, pistonY - 52 * uScale - mH * 0.5, Math.max(9, 10.5 * uScale), '700', 'center');
        drawArrowPx(ctx, appCx, pistonY - 52 * uScale - mH - 34 * uScale, appCx, pistonY - 52 * uScale - mH - 4 * uScale, d.color, 3 * uScale, 8 * uScale, { glow: true });

        ctx.save();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 4.5 * uScale;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(appCx + cylW * 0.5, benchY - 22 * uScale);
        ctx.lineTo(meterX - 10, benchY - 22 * uScale);
        ctx.lineTo(meterX - 10, meterY + meterH * 0.65);
        ctx.lineTo(meterX, meterY + meterH * 0.65);
        ctx.stroke();
        ctx.restore();
        drawBrassPin(ctx, appCx + cylW * 0.5, benchY - 22 * uScale, 4.5 * uScale, 'brass');
      } else {
        const postX = appCx - 92 * uScale;
        const topY = by + 18 * uScale;
        const pulX = appCx + 16 * uScale;
        const pulY = topY + 24 * uScale;
        const lift = clamp(t / tVal, 0, 1);
        const maxStroke = clamp((42 + (lVal / 10) * 56) * uScale, 36, Math.max(44, benchY - pulY - 64 * uScale));
        const blockW = (52 + (mVal / 20) * 20) * uScale;
        const blockH = (28 + (mVal / 20) * 14) * uScale;
        const blockBotY = benchY - 6 * uScale - lift * maxStroke;
        const blockTopY = blockBotY - blockH;

        drawContactShadow(ctx, postX, benchY + 1, 26 * uScale, 4, 0.36);
        drawContactShadow(ctx, pulX, benchY + 1, blockW * 0.45 * (1 - lift * 0.35), 4, 0.28 * (1 - lift * 0.4));
        drawMetalRect(ctx, postX - 24 * uScale, benchY - 10 * uScale, 48 * uScale, 10 * uScale, { tone: 'dark', dir: 'v', radius: 3, bolts: true });
        drawMetalRect(ctx, postX - 10 * uScale, topY, 20 * uScale, benchY - topY - 8 * uScale, { tone: 'steel', dir: 'h', radius: 3 });
        drawMetalRect(ctx, postX - 14 * uScale, topY - 4 * uScale, (pulX - postX) + 42 * uScale, 16 * uScale, { tone: 'anodized', dir: 'v', radius: 4, bolts: true });
        drawMetalRect(ctx, postX - 18 * uScale, topY + 18 * uScale, 36 * uScale, 28 * uScale, { tone: 'dark', dir: 'v', radius: 5, bolts: true });
        drawStatusLED(ctx, postX - 8 * uScale, topY + 28 * uScale, 3.2 * uScale, '#34d399', true, dark);

        ctx.save();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.8 * uScale;
        ctx.beginPath();
        ctx.moveTo(postX + 18 * uScale, pulY);
        ctx.lineTo(pulX, pulY);
        ctx.lineTo(pulX, blockTopY);
        ctx.stroke();
        ctx.translate(pulX, pulY);
        ctx.rotate(lift * Math.PI * 2);
        const pG = ctx.createRadialGradient(-3, -3, 2, 0, 0, 16 * uScale);
        pG.addColorStop(0, '#fde68a');
        pG.addColorStop(0.55, '#d97706');
        pG.addColorStop(1, '#78350f');
        ctx.fillStyle = pG;
        ctx.beginPath(); ctx.arc(0, 0, 16 * uScale, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -12 * uScale, Math.sin(a) * -12 * uScale);
          ctx.lineTo(Math.cos(a) * 12 * uScale, Math.sin(a) * 12 * uScale);
          ctx.stroke();
        }
        drawBrassPin(ctx, 0, 0, 4 * uScale, 'steel');
        ctx.restore();

        drawBrassPin(ctx, pulX, blockTopY - 3 * uScale, 4.2 * uScale, 'brass');
        drawMetalRect(ctx, pulX - blockW * 0.5, blockTopY, blockW, blockH, { tone: 'brass', dir: 'h', radius: 5, bolts: true });
        ctx.fillStyle = '#1e1b18';
        drawRichText(ctx, `${mVal} kg`, pulX, blockTopY + blockH * 0.5, Math.max(9.5, 11 * uScale), '700', 'center');

        drawDimBracket(ctx, pulX + blockW * 0.5 + 16 * uScale, benchY - 6 * uScale, pulX + blockW * 0.5 + 16 * uScale, benchY - 6 * uScale - maxStroke, `L = ${fmt(lVal, 1)} m`, '#38bdf8', dark, 12);
      }

      // 4) FLAGSHIP BOTTOM DOCK: 7 SI FUNDAMENTAL INSTRUMENT TILES (K-I-S-A-M-U-Z)
      const gap = compact ? 4 : 7;
      const tileW = (L.footer.w - gap * 6) / 7;
      const narrowTile = tileW < 78;
      const tinyTile = tileW < 56;
      const SHORT_SI = ['Kütle', 'Işık', 'Sıcaklık', 'Akım', 'Madde', 'Uzunluk', 'Zaman'];
      const liveValues = { 0: `${mVal} kg`, 5: `${fmt(lVal, 1)} m`, 6: `${fmt(tVal, 1)} s` };

      FUNDAMENTAL_SI.forEach((item, i) => {
        const tx = L.footer.x + i * (tileW + gap);
        const ty = L.footer.y;
        const th = L.footer.h;
        const on = active.has(i);
        ctx.save();
        ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.32)' : 'rgba(15, 23, 42, 0.08)';
        ctx.beginPath();
        ctx.roundRect(tx, ty + 2, tileW, th, 9);
        ctx.fill();

        const tileG = ctx.createLinearGradient(tx, ty, tx, ty + th);
        if (on) {
          tileG.addColorStop(0, dark ? 'rgba(16,185,129,0.28)' : 'rgba(16,185,129,0.20)');
          tileG.addColorStop(1, dark ? 'rgba(6,78,59,0.45)' : 'rgba(209,250,229,0.65)');
        } else {
          tileG.addColorStop(0, dark ? 'rgba(30,41,59,0.82)' : 'rgba(255,255,255,0.92)');
          tileG.addColorStop(1, dark ? 'rgba(15,23,42,0.88)' : 'rgba(241,245,249,0.92)');
        }
        ctx.fillStyle = tileG;
        ctx.strokeStyle = on ? accent : (dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.14)');
        ctx.lineWidth = on ? 1.8 : 1;
        ctx.beginPath();
        ctx.roundRect(tx, ty, tileW, th, 9);
        ctx.fill();
        ctx.stroke();

        if (tileW > 20) {
          ctx.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.90)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(tx + 8, ty + 1.1);
          ctx.lineTo(tx + tileW - 8, ty + 1.1);
          ctx.stroke();
        }
        ctx.restore();

        if (on) {
          drawStatusLED(ctx, tx + tileW - (tinyTile ? 7 : 10), tinyTile ? ty + 6.5 : ty + 11, tinyTile ? 2.2 : 3.2, accent, true, dark);
          drawFlowStreamlines(ctx, [[tx + tileW * 0.5, ty], [tx + tileW * 0.5, benchY + benchH]], { t, speed: 34, color: accent, width: 2.2, alpha: 0.78, chevrons: 1 });
        }

        const cxTile = tx + tileW * 0.5;
        ctx.save();
        const titleTxt = narrowTile ? SHORT_SI[i] : item.name;
        ctx.fillStyle = on ? (dark ? '#ecfdf5' : '#065f46') : c.text;
        drawRichText(ctx, titleTxt, cxTile, ty + (compact ? 15 : 17), tinyTile ? 7.2 : (compact ? 8.2 : 10), '700', 'center');
        ctx.fillStyle = on ? accent : c.textMuted;
        drawRichText(ctx, on && liveValues[i] ? liveValues[i] : `(${item.unit})`, cxTile, ty + (compact ? 31 : 35), tinyTile ? 7.6 : (compact ? 8.8 : 11), '700', 'center');
        if (!compact && !narrowTile) {
          ctx.fillStyle = c.textMuted;
          drawRichText(ctx, item.tool, cxTile, ty + 51, 8.2, '500', 'center');
        }
        ctx.restore();
      });

      // 5) Direct Manipulation Scrub Handles
      const wDerived = lab.toWorld(bx + 42, by + 40);
      const wMass = lab.toWorld(appCx, benchY - 76 * uScale);
      const wLen = lab.toWorld(appCx, benchY - 12 * uScale);
      const wTime = lab.toWorld(meterX + meterW * 0.5, meterY + meterH * 0.5);
      lab.registerScrubHandle(
        'si_derived',
        wDerived.x,
        wDerived.y,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : dIdx;
          state.derived = clamp(Math.round(base + dyPx / 48), 0, DERIVED_921.length - 1);
          state.syncUI?.();
        },
        { radius: 22, color: accent, axis: 'y', hint: '↕ Türetilmiş nicelik', getValue: () => dIdx }
      );
      lab.registerScrubHandle(
        'si_mass',
        wMass.x,
        wMass.y,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.mVal;
          state.mVal = clamp(Math.round(base - dyPx / 10), 1, 20);
          state.syncUI?.();
        },
        { radius: 20, color: d.color, axis: 'y', hint: '↕ Kütle m (kg)', getValue: () => state.mVal }
      );
      lab.registerScrubHandle(
        'si_length',
        wLen.x,
        wLen.y,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.lVal;
          state.lVal = clamp(Math.round((base + dxPx / 20) * 2) / 2, 1, 10);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'x', hint: '⇄ Uzunluk l (m)', getValue: () => state.lVal }
      );
      lab.registerScrubHandle(
        'si_time',
        wTime.x,
        wTime.y,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.tVal;
          state.tVal = clamp(Math.round((base + dxPx / 32) * 2) / 2, 0.5, 5.0);
          state.syncUI?.();
        },
        { radius: 18, color: PALETTE.amber, axis: 'x', hint: '⇄ Süre t (s)', getValue: () => state.tVal }
      );
    },
    measure(state) {
      const dIdx = clamp(Math.round(Number(state.derived) || 0), 0, DERIVED_921.length - 1);
      const d = DERIVED_921[dIdx];
      const evalAtT = (tv) => Math.pow(state.mVal, d.expM) * Math.pow(state.lVal, d.expL) * Math.pow(Math.max(0.4, tv), d.expT);
      const val = evalAtT(state.tVal);
      const rawTop = Math.max(evalAtT(0.5), evalAtT(5.0)) * 1.15;
      const yMax = rawTop < 10 ? Math.max(1, Number(rawTop.toFixed(2))) : Math.ceil(rawTop);
      const siBreakdown = ['kg·m/s²', 'kg/(m·s²)', 'kg·m²/s²', 'kg·m²/s³', 'm/s'][dIdx] || d.symbol;
      return {
        metrics: [
          { label: d.name, value: fmt(val, 2), unit: d.symbol },
          { label: 'SI Temel Açılımı', value: siBreakdown, unit: '' },
          { label: 'Ölçü Aleti', value: d.tool, unit: '' },
          { label: 'Sınıf', value: 'Türetilmiş', unit: '' }
        ],
        headers: ['Nicelik', 'm (kg)', 'L (m)', 't (s)', `Sonuç (${d.symbol})`],
        row: [d.name, d.expM === 0 ? '—' : fmt(state.mVal, 0), fmt(state.lVal, 1), fmt(state.tVal, 1), fmt(val, 2)],
        plot: {
          title: `${d.name} – Zaman`,
          xLabel: 'Zaman (s)',
          yLabel: `${d.name} (${d.symbol})`,
          xMin: 0.5,
          xMax: 5.0,
          yMin: 0,
          yMax,
          color: d.color,
          curveFn: evalAtT,
          point: { x: state.tVal, y: Math.min(yMax, val) }
        }
      };
    }
  },

  FUNDAMENTAL_FORCES_SIM,

  MOTION_TYPES_SIM,

  /* =========================================================================
   * 7. FİZ.9.3.3 — Pascal İlkesi ve Hidrolik Kaldırma Sistemi
   * ========================================================================= */
  {
    code: 'FİZ.9.3.3',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Sıvılarda Basıncın Günlük Hayat Uygulamaları',
    skill: 'FBAB4 • Basınç Uygulamalarını Sorgulama (KB2.8)',
    outcome: 'Kapalı bir kaptaki sıkıştırılamaz sıvıya uygulanan basıncın sıvının her noktasına aynen iletildiğini (Pascal İlkesi) ve hidrolik sistemlerde kuvvet kazancının işten kazanç sağlamadığını analiz eder.',
    context: 'Oto servislerindeki hidrolik araç krikolarında küçük pistona uygulanan kuvvetin büyük pistonda nasıl katlanarak kaldırma kuvvetine dönüştüğünü inceleyin.',
    steps: [
      'Tahmin Et: Hidrolik kaldıracın büyük pistonunda daha büyük kuvvet elde etmek, yapılan işten veya enerjiden kazanç sağlar mı?',
      'Gözle: Giriş kuvveti, küçük/büyük piston alanları ve küçük piston iniş mesafesini değiştirip çıkış kuvveti ile büyük piston yükselmesini ölç.',
      'Açıkla: Basıncın sıvı içinde her yöne iletilmesinin kuvvet kazancı oluştururken yükselme mesafesini nasıl sınırladığını iş korunumuyla açıkla.'
    ],
    misconception: 'Hidrolik sistemlerin enerjiden veya işten kazanç sağladığı sanılır; oysa kuvvetten sağlanan kazanç oranında yoldan kayıp vardır, dolayısıyla toplam iş değişmez.',
    boundary: 'Sıvı sıkıştırılamaz, pistonlar sürtünmesiz ve aynı yatay referans seviyesinde dengede kabul edilir.',
    legend: [
      { color: PALETTE.red, label: 'Giriş Kuvveti' },
      { color: PALETTE.emerald, label: 'Çıkış Kuvveti' },
      { color: PALETTE.cyan, label: 'Hidrolik Yağ' }
    ],
    controls: [
      { id: 'f1', label: 'Giriş Kuvveti', min: 100, max: 1000, step: 50, default: 400, unit: 'N' },
      { id: 'a1', label: 'Küçük Piston Alanı', min: 0.01, max: 0.05, step: 0.005, default: 0.02, unit: 'm²' },
      { id: 'a2', label: 'Büyük Piston Alanı', min: 0.10, max: 0.80, step: 0.05, default: 0.40, unit: 'm²' },
      { id: 'h1', label: 'Küçük Piston İnişi', min: 0.05, max: 0.50, step: 0.05, default: 0.25, unit: 'm' },
      {
        id: 'yukAraci',
        label: 'Kaldırılan Araç',
        type: 'select',
        default: 'auto',
        options: [
          { value: 'auto', label: 'Otomatik' },
          { value: 'sedan', label: 'Otomobil' },
          { value: 'heavy_truck', label: 'Ağır Kamyon' }
        ]
      }
    ],
    presets: [
      { label: 'Oto Krikosu', values: { f1: 500, a1: 0.02, a2: 0.40, h1: 0.30, yukAraci: 'sedan' } },
      { label: 'Ağır Kamyon', values: { f1: 400, a1: 0.02, a2: 0.80, h1: 0.40, yukAraci: 'heavy_truck' } },
      { label: 'Düşük Oran', values: { f1: 600, a1: 0.04, a2: 0.20, h1: 0.20, yukAraci: 'sedan' } }
    ],
    probe: {
      question: 'Bir hidrolik krikoda 0,02 m² alana sahip küçük pistona 300 N kuvvet uygulanıyor. Büyük pistonun alanı 0,50 m² ise büyük pistondaki kaldırma kuvveti kaç N olur?',
      options: ['1500 N', '3000 N', '7500 N', '15000 N'],
      correct: 2,
      explanation: 'Pascal ilkesine göre sıvı basıncı her iki pistonda eşittir. Büyük pistonun alanı küçük pistonun 25 katı olduğundan çıkış kuvveti de giriş kuvvetinin 25 katı (7500 N) olur.'
    },
    init(state) {
      state.t = 0;
      state.h1Dyn = state.h1 ?? 0.3;
      state.h1Vel = 0;
    },
    onControlChange(state) {
      state.h1Dyn = clamp(state.h1 ?? 0.3, 0.05, 0.8);
      state.h1Vel = 0;
    },
    update(state, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const target = clamp(state.h1 ?? 0.3, 0.05, 0.8);
      if (!Number.isFinite(state.h1Dyn)) {
        state.h1Dyn = target;
        state.h1Vel = 0;
      }
      const h = d / 4;
      for (let i = 0; i < 4; i++) {
        const acc = 26 * (target - state.h1Dyn) - 6.8 * state.h1Vel;
        state.h1Vel += acc * h;
        state.h1Dyn = clamp(state.h1Dyn + state.h1Vel * h, 0.02, 0.85);
      }
    },
    render2D(lab, state) {
      lab.setView(0, 0.66, 13.7, '', 8.6);
      lab.drawStudioBay({ mode: 'fluid' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const P = state.f1 / state.a1; // Pa
      const gain = state.a2 / state.a1;
      const f2 = state.f1 * gain;
      const liveH1 = Number.isFinite(state.h1Dyn) ? state.h1Dyn : state.h1;
      const h2 = liveH1 / gain;

      // Visual widths proportional to piston areas
      const w1 = clamp(0.75 + state.a1 * 18, 0.85, 1.7);
      const w2 = clamp(1.8 + state.a2 * 3.4, 2.0, 4.4);
      const x1 = -3.4;
      const x2 = 2.0;
      const yBot = -2.4;
      const y1 = 0.7 - liveH1 * 2.2;
      const y2 = 0.2 + clamp(h2 * 16 + 0.12, 0.12, 1.5);

      const shellTop = Math.max(1.78, y2 + 0.43);
      lab.drawCircuitPanel(-6.30, 4.35, 6.31, -3.21);
      lab.drawLabBench(yBot - 0.18, -5.73, 5.64, { thickness: 0.31, ticks: true, material: 'steel' });
      for (const [x, w, y] of [[x1, w1, 1.49], [x2, w2, shellTop]]) {
        lab.drawBlock(x, yBot - 0.04, w + 0.46, 0.29, { color: '#304f5c' });
        lab.drawBlock(x - w * 0.5 - 0.075, (y + yBot) * 0.5, 0.15, y - yBot, { color: '#79929f' });
        lab.drawBlock(x + w * 0.5 + 0.075, (y + yBot) * 0.5, 0.15, y - yBot, { color: '#79929f' });
      }

      // Hydraulic fluid U-pipe body with contact shadow & borosilicate specular highlights
      ctx.save();
      const chL = lab.toScreen(x1 - w1 * 0.5, yBot + 0.75);
      const chR = lab.toScreen(x2 + w2 * 0.5, yBot);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.fillRect(chL.x - 4, chR.y - 2, (chR.x - chL.x) + 8, 5);

      const fillGrad = ctx.createLinearGradient(0, lab.toScreen(0, 1.5).y, 0, lab.toScreen(0, yBot).y);
      fillGrad.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
      fillGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.62)');
      fillGrad.addColorStop(1, 'rgba(2, 132, 199, 0.84)');
      ctx.fillStyle = fillGrad;

      const drawFluidRect = (cxW, widthW, topY, botY) => {
        const p1 = lab.toScreen(cxW - widthW * 0.5, topY);
        const p2 = lab.toScreen(cxW + widthW * 0.5, botY);
        ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
        // Glass specular glare strip along left inner wall
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fillRect(p1.x + 5, p1.y + 4, 7, Math.max(4, p2.y - p1.y - 8));
        ctx.fillStyle = fillGrad;
      };
      drawFluidRect(x1, w1, y1, yBot);
      drawFluidRect(x2, w2, y2, yBot);
      // Connecting bottom channel + yalnızca piston hareket ederken akan hidrolik akış çizgileri
      ctx.fillRect(chL.x, chL.y, chR.x - chL.x, chR.y - chL.y);
      {
        const pPipeL = lab.toScreen(x1, yBot + 0.36);
        const pPipeR = lab.toScreen(x2, yBot + 0.36);
        const flowVel = state.h1Vel || 0;
        const isFlowing = Math.abs(flowVel) > 0.005;
        const pipePts = flowVel >= 0
          ? [[pPipeL.x, pPipeL.y - 12], [pPipeL.x, pPipeL.y], [pPipeR.x, pPipeR.y], [pPipeR.x, pPipeR.y - 12]]
          : [[pPipeR.x, pPipeR.y - 12], [pPipeR.x, pPipeR.y], [pPipeL.x, pPipeL.y], [pPipeL.x, pPipeL.y - 12]];
        if (isFlowing) {
          drawFlowStreamlines(ctx, pipePts, {
            t: state.t || 0,
            speed: clamp(Math.abs(flowVel) * 90, 14, 56),
            color: PALETTE.cyan,
            width: 2.0,
            alpha: 0.72,
            chevrons: 3
          });
        } else {
          // Statik Pascal dengesi: sıvı akmaz, basınç tüm noktaya eşit iletilir
          ctx.save();
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(pPipeL.x, pPipeL.y);
          ctx.lineTo(pPipeR.x, pPipeR.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Cylinder steel walls with open bottom connecting channel & brass top collars
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 3.2;
      const strokeTube = (cxW, widthW, topY, leftBotY, rightBotY) => {
        const pL1 = lab.toScreen(cxW - widthW * 0.5, topY);
        const pL2 = lab.toScreen(cxW - widthW * 0.5, leftBotY);
        const pR1 = lab.toScreen(cxW + widthW * 0.5, topY);
        const pR2 = lab.toScreen(cxW + widthW * 0.5, rightBotY);
        ctx.beginPath();
        ctx.moveTo(pL1.x, pL1.y);
        ctx.lineTo(pL2.x, pL2.y);
        ctx.moveTo(pR1.x, pR1.y);
        ctx.lineTo(pR2.x, pR2.y);
        ctx.stroke();

        // Brass cylinder gland flanges at top rim
        ctx.fillStyle = '#d97706';
        ctx.fillRect(pL1.x - 5, pL1.y - 3, 8, 7);
        ctx.fillRect(pR1.x - 3, pR1.y - 3, 8, 7);
      };
      const chanTopY = yBot + 0.75;
      strokeTube(x1, w1, 1.5, yBot, chanTopY);
      strokeTube(x2, w2, shellTop, chanTopY, yBot);
      ctx.beginPath();
      // Top wall of connecting channel between inner cylinder walls
      const pChanL = lab.toScreen(x1 + w1 * 0.5, chanTopY);
      const pChanR = lab.toScreen(x2 - w2 * 0.5, chanTopY);
      ctx.moveTo(pChanL.x, pChanL.y);
      ctx.lineTo(pChanR.x, pChanR.y);
      // Continuous bottom wall across both cylinders
      ctx.moveTo(lab.toScreen(x1 - w1 * 0.5, yBot).x, lab.toScreen(0, yBot).y);
      ctx.lineTo(lab.toScreen(x2 + w2 * 0.5, yBot).x, lab.toScreen(0, yBot).y);
      ctx.stroke();

      // Hydraulic pressure tap stem rising cleanly above cylinders to analog dial gauge with brass compression nut
      const gX = -1.15;
      const gY = 2.08;
      const stemBot = lab.toScreen(gX, yBot + 0.75);
      const stemTop = lab.toScreen(gX, gY - 0.84);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(stemBot.x, stemBot.y);
      ctx.lineTo(stemTop.x, stemTop.y);
      ctx.stroke();
      ctx.fillStyle = '#b45309';
      ctx.fillRect(stemBot.x - 6, stemBot.y - 4, 12, 8);
      ctx.restore();

      // Realistic analog hydraulic pressure gauge (Bourdon manometer)
      lab.drawAnalogGauge(gX, gY, 0.84, P / 1000, 100, 'P_sıvı', 'kPa', PALETTE.cyan, false);

      // Left and right pistons with chrome hydraulic shafts
      const p1S = lab.toScreen(x1, y1 + 0.32);
      ctx.save();
      const rodHalf = clamp(lab.scale * 0.10, 2, 7);
      const rodHeight = lab.scale * 0.37;
      const rodG1 = ctx.createLinearGradient(p1S.x - rodHalf, 0, p1S.x + rodHalf, 0);
      rodG1.addColorStop(0, '#475569');
      rodG1.addColorStop(0.5, '#f8fafc');
      rodG1.addColorStop(1, '#1e293b');
      ctx.fillStyle = rodG1;
      ctx.fillRect(p1S.x - rodHalf, p1S.y - rodHeight, rodHalf * 2, rodHeight);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(p1S.x - rodHalf * 2.4, p1S.y - rodHeight - 4, rodHalf * 4.8, 5);
      ctx.restore();

      const compactHyd = lab.width < 520;
      lab.drawBlock(x1, y1 + 0.16, w1 * 0.96, 0.32, { color: PALETTE.slate, label: compactHyd ? '' : 'A₁' });
      lab.drawBlock(x2, y2 + 0.18, w2 * 0.96, 0.36, { color: PALETTE.slate, label: 'A₂' });

      // Photorealistic vehicle (sedan or heavy truck) resting flush on large hydraulic lift platform
      const vehicleKey = (state.yukAraci === 'sedan' || state.yukAraci === 'heavy_truck')
        ? state.yukAraci
        : (state.a2 >= 0.60 || f2 >= 14000 ? 'heavy_truck' : 'sedan');
      const platTop = lab.toScreen(x2, y2 + 0.36);
      const vehTargetW = vehicleKey === 'heavy_truck'
        ? clamp(Math.max(w2 * 1.04, 3.25) * lab.scale, 135, 250)
        : clamp(Math.max(w2 * 0.96, 2.75) * lab.scale, 118, 215);
      ctx.save();
      ctx.fillStyle = '#334155';
      ctx.fillRect(platTop.x - vehTargetW * 0.46, platTop.y - 3, vehTargetW * 0.92, 5);
      ctx.restore();
      const vehDrawn = drawSimSprite(ctx, vehicleKey, platTop.x, platTop.y - 1, vehTargetW, {
        maxH: clamp(1.65 * lab.scale, 68, 125),
        anchorY: 'bottom',
        shadow: true,
        shadowBlur: 10,
        shadowOffsetY: 3
      });
      if (!vehDrawn) {
        lab.drawCart(x2, y2 + 0.36, Math.min(2.6, w2 * 0.85), 0.84, { style: 'road', color: PALETTE.blue, label: 'Yük' });
      }

      // Force vectors ONLY (pressure P is scalar, NOT drawn as a force arrow!)
      const f1Len = clamp(0.8 + (state.f1 / 1000) * 1.1, 0.7, 1.9);
      const f2Len = clamp(1.1 + Math.log10(Math.max(1, gain)) * 1.1, 1.1, 2.5);
      lab.drawVector(x1, y1 + 0.65 + f1Len, 0, -f1Len, { color: PALETTE.red, label: compactHyd ? 'F₁ (A₁)' : 'F₁' });
      lab.drawVector(x2, y2 + 0.36, 0, f2Len, { color: PALETTE.emerald, label: 'F₂' });

      // Interactive handle on small piston to push down / pull up h1
      lab.registerHandle('piston1', x1, y1 + 0.45, (wx, wy) => {
        state.h1 = clamp(Math.round(((0.7 - (wy - 0.45)) / 2.2) * 20) / 20, 0.05, 0.50);
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.red, radius: 13 });

      // Scalar pressure badge inside fluid + üst kazanç göstergesi
      lab.queueLabel(`Sıvı Basıncı: ${fmt(P / 1000, 1)} kPa`, -0.6, yBot + 0.38, { color: PALETTE.cyan });
      lab.queueLabel(`Kuvvet kazancı: ${fmt(gain, 1)} kat`, -3.18, 3.80, { color: PALETTE.amber });
      lab.queueLabel('Giriş pistonu', x1, -3.32, { color: c.text, plain: true });
      lab.queueLabel('Kaldırma pistonu', x2, -3.32, { color: c.text, plain: true });
      {
        const pGain = lab.toScreen(5.9, 4.35);
        drawInstrumentPill(ctx, pGain.x, pGain.y, 'Pascal Çarpanı', `F₂ = ${fmt(f2, 0)} N (A₂/A₁=${fmt(gain, 1)}×)`, {
          accent: PALETTE.emerald,
          dark: lab.isDark,
          align: 'right'
        });
        lab.addObstacle?.(pGain.x - 220, pGain.y - 24, 224, 48);
      }
    },
    measure(state) {
      const P = state.f1 / state.a1;
      const gain = state.a2 / state.a1;
      const f2 = state.f1 * gain;
      const h2 = state.h1 / gain;
      const work = state.f1 * state.h1;
      return {
        metrics: [
          { label: 'Sıvı Basıncı', value: fmt(P / 1000, 2), unit: 'kPa' },
          { label: 'Çıkış Kuvveti', value: fmt(f2, 0), unit: 'N' },
          { label: 'Büyük Piston Çıkışı', value: fmt(h2 * 100, 2), unit: 'cm' },
          { label: 'Yapılan İş', value: fmt(work, 1), unit: 'J' }
        ],
        headers: ['F₁ (N)', 'A₂/A₁', 'P (kPa)', 'F₂ (N)', 'W (J)'],
        row: [fmt(state.f1, 0), fmt(gain, 1), fmt(P / 1000, 2), fmt(f2, 0), fmt(work, 1)],
        plot: {
          title: 'Çıkış Kuvveti – Piston Alanı',
          xLabel: 'Büyük Piston Alanı (m²)',
          yLabel: 'Çıkış kuvveti (kN)',
          xMin: 0.10,
          xMax: 0.80,
          yMin: 0,
          yMax: Math.max(5, Math.ceil((state.f1 * (0.80 / state.a1)) / 1000 * 1.15)),
          color: PALETTE.emerald,
          curveFn: (a2v) => (state.f1 * (a2v / state.a1)) / 1000,
          point: { x: state.a2, y: f2 / 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * 8. FİZ.9.3.6 — Kaldırma Kuvvetinin Kökeni: Hidrostatik Basınç Kuvveti Farkı
   * ========================================================================= */
  {
    code: 'FİZ.9.3.6',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Kaldırma Kuvveti ve Sıvı Basınç Kuvveti İlişkisi',
    skill: 'FBAB10 • Kaldırma ve Basınç Kuvveti Çıkarımı (KB2.10)',
    outcome: 'Sıvı içindeki bir cisme etki eden kaldırma kuvvetinin, alt ve üst yüzeylere etki eden hidrostatik basınç kuvvetlerinin farkından kaynaklandığını kanıtlar.',
    context: 'Sıvı içine tamamen batırılmış bir dikdörtgen prizmanın yan yüzeylerindeki basınç kuvvetlerinin birbirini sıfırladığını, alt yüzeydeki daha büyük basıncın ise net yukarı yönlü kaldırma kuvveti oluşturduğunu gözlemleyin.',
    steps: [
      'Tahmin Et: Tamamen sıvı içine batmış bir prizmayı daha derine indirdiğinde üst/alt yüzey basınçları ve kaldırma kuvveti nasıl değişir?',
      'Gözle: Üst yüzey derinliğini kademeli olarak artır; sonra sıvı özkütlesi, prizma yüksekliği ve taban alanını değiştirip kuvvet farkını incele.',
      'Açıkla: Kaldırma kuvvetinin neden üst ve alt yüzeylere etkiyen sıvı basınç kuvvetlerinin farkından doğduğunu ve derinlikle değişimini açıkla.'
    ],
    misconception: 'Tamamen sıvı içindeki bir cisim derine indikçe kaldırma kuvvetinin arttığı sanılır; oysa derinlik arttıkça alt ve üst yüzey basınçları eşit miktarda arttığından aralarındaki basınç kuvveti farkı sabit kalır.',
    boundary: 'Sıvı sıkıştırılamaz ve homojen özkütleli kabul edilir; prizma tamamen sıvı içindedir.',
    legend: [
      { color: PALETTE.red, label: 'Üst Yüzey Kuvveti' },
      { color: PALETTE.emerald, label: 'Alt Yüzey Kuvveti' },
      { color: PALETTE.amber, label: 'Net Kaldırma' },
      { color: PALETTE.blue, label: 'Yan Kuvvetler' }
    ],
    controls: [
      { id: 'rhoL', label: 'Sıvı Özkütlesi', min: 700, max: 1600, step: 50, default: 1000, unit: 'kg/m³' },
      { id: 'depth', label: 'Üst Yüzey Derinliği', min: 0.2, max: 2.2, step: 0.1, default: 0.8, unit: 'm' },
      { id: 'blockH', label: 'Prizma Yüksekliği', min: 0.4, max: 1.5, step: 0.1, default: 1.0, unit: 'm' },
      { id: 'area', label: 'Taban Alanı', min: 0.2, max: 1.0, step: 0.1, default: 0.5, unit: 'm²' }
    ],
    presets: [
      { label: 'Sığ Konum', values: { rhoL: 1000, depth: 0.3, blockH: 0.8, area: 0.5 } },
      { label: 'Derin Konum', values: { rhoL: 1000, depth: 2.0, blockH: 0.8, area: 0.5 } },
      { label: 'Yoğun Sıvı', values: { rhoL: 1300, depth: 0.8, blockH: 1.0, area: 0.6 } }
    ],
    probe: {
      question: 'Tamamen su içinde bulunan bir dikdörtgen prizma daha derine itildiğinde F_üst, F_alt ve net kaldırma kuvveti Fₖ nasıl değişir?',
      options: [
        'Üçü de artar',
        'F_üst ve F_alt artar, Fₖ değişmez',
        'F_alt artar, F_üst ve Fₖ değişmez',
        'Üçü de değişmez'
      ],
      correct: 1,
      explanation: 'Prizma daha derine indiğinde üst ve alt yüzeylerdeki sıvı basınçları eşit miktarda artar; dolayısıyla F_üst ve F_alt kuvvetleri büyür ancak aralarındaki fark olan net kaldırma kuvveti Fₖ sabit kalır.'
    },
    init(state) {
      state.t = 0;
      state.depthDyn = state.depth ?? 1.2;
      state.depthVel = 0;
    },
    onControlChange(state) {
      state.depthDyn = clamp(state.depth ?? 1.2, 0.2, 3.0);
      state.depthVel = 0;
    },
    update(state, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const target = clamp(state.depth ?? 1.2, 0.2, 3.0);
      if (!Number.isFinite(state.depthDyn)) {
        state.depthDyn = target;
        state.depthVel = 0;
      }
      const drag = 5.2 + clamp((state.rhoL || 1000) / 1000, 0.6, 1.6) * 1.4;
      const h = d / 4;
      for (let i = 0; i < 4; i++) {
        const acc = 24 * (target - state.depthDyn) - drag * state.depthVel;
        state.depthVel += acc * h;
        state.depthDyn = clamp(state.depthDyn + state.depthVel * h, 0.15, 3.1);
      }
    },
    render2D(lab, state) {
      lab.setView(0, 0.1, 14.6);
      lab.drawStudioBay({ mode: 'fluids' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const dark = Boolean(lab.isDark);

      const rho = state.rhoL;
      const h1 = Number.isFinite(state.depthDyn) ? state.depthDyn : state.depth;
      const H = state.blockH;
      const A = state.area;

      const fTop = rho * CONST.g * h1 * A;
      const fBot = rho * CONST.g * (h1 + H) * A;
      const fK = fBot - fTop; // = rho * g * A * H

      // Laboratory bench & borosilicate glass beaker
      const surfY = 2.75;
      const tankBotY = -3.05;
      const tankH = 6.15;
      const tankCX = -0.90;
      const tankW = 6.65;
      const tankLeftX = tankCX - tankW * 0.5;
      const tankRightX = tankCX + tankW * 0.5;
      const fluidHex = rho >= 1200 ? '#7c3aed' : rho <= 850 ? '#d97706' : '#0284c7';

      lab.drawLabBench(tankBotY, -7.4, 7.4, { thickness: 0.42, ticks: true });

      // Retort stand on left supporting the suspension wire physically
      const standX = -5.85;
      const armY = 3.58;
      {
        const pBaseL = lab.toScreen(standX - 0.72, tankBotY + 0.19);
        const pBaseR = lab.toScreen(standX + 0.72, tankBotY);
        const pRodT = lab.toScreen(standX - 0.08, armY + 0.16);
        const pRodB = lab.toScreen(standX + 0.08, tankBotY + 0.18);
        const pArmL = lab.toScreen(standX - 0.10, armY + 0.07);
        const pArmR = lab.toScreen(tankCX + 0.24, armY - 0.07);
        const pHook = lab.toScreen(tankCX, armY - 0.12);
        const pClamp = lab.toScreen(standX, armY);
        drawContactShadow(ctx, (pBaseL.x + pBaseR.x) * 0.5, pBaseR.y + 1, (pBaseR.x - pBaseL.x) * 0.52, 4, 0.30);
        drawMetalRect(ctx, pBaseL.x, pBaseL.y, pBaseR.x - pBaseL.x, pBaseR.y - pBaseL.y, { tone: 'dark', dir: 'v', radius: 3 });
        drawMetalRect(ctx, pRodT.x, pRodT.y, pRodB.x - pRodT.x, pRodB.y - pRodT.y, { tone: 'steel', dir: 'h', radius: 2 });
        drawMetalRect(ctx, pArmL.x, pArmL.y, pArmR.x - pArmL.x, pArmR.y - pArmL.y, { tone: 'steel', dir: 'v', radius: 2 });
        drawMetalRect(ctx, pClamp.x - 10, pClamp.y - 10, 20, 20, { tone: 'anodized', dir: 'v', radius: 3 });
        drawBrassPin(ctx, pClamp.x, pClamp.y, 4.2, 'brass');
        drawBrassPin(ctx, pHook.x, pHook.y + 2, 4.0, 'brass');
      }

      // Soft contact shadow under beaker
      const tSh = lab.toScreen(tankCX, tankBotY);
      drawContactShadow(ctx, tSh.x, tSh.y + 1, (tankW * 0.50) * lab.scale, 6, 0.28);

      // Borosilicate beaker + hydrostatic depth-pressure gradient
      lab.drawGlassBeaker(tankCX, tankBotY, tankW, tankH, (surfY - tankBotY) / tankH, fluidHex);
      {
        const pLiqTL = lab.toScreen(tankLeftX + 0.06, surfY);
        const pLiqBR = lab.toScreen(tankRightX - 0.06, tankBotY + 0.08);
        ctx.save();
        const depthGrad = ctx.createLinearGradient(0, pLiqTL.y, 0, pLiqBR.y);
        depthGrad.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
        depthGrad.addColorStop(0.55, dark ? 'rgba(15, 23, 42, 0.14)' : 'rgba(15, 23, 42, 0.07)');
        depthGrad.addColorStop(1, dark ? 'rgba(2, 6, 23, 0.34)' : 'rgba(15, 23, 42, 0.22)');
        ctx.fillStyle = depthGrad;
        ctx.fillRect(pLiqTL.x, pLiqTL.y, pLiqBR.x - pLiqTL.x, pLiqBR.y - pLiqTL.y);

        // Subtle animated meniscus shimmer
        const ph = (state.t || 0) * 2.6;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.50)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i <= 16; i++) {
          const u = i / 16;
          const x = pLiqTL.x + 8 + (pLiqBR.x - pLiqTL.x - 16) * u;
          const y = pLiqTL.y + Math.sin(u * Math.PI * 3 + ph) * 1.4;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Graduated depth scale on inner right wall (0 m .. 5 m)
        ctx.strokeStyle = dark ? 'rgba(226, 232, 240, 0.42)' : 'rgba(15, 23, 42, 0.35)';
        ctx.fillStyle = dark ? 'rgba(226, 232, 240, 0.65)' : 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.font = '600 9.5px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        const visScaleY = 0.96;
        for (let dm = 0; dm <= 5; dm++) {
          const yM = surfY - dm * visScaleY;
          if (yM < tankBotY + 0.32) break;
          const pm = lab.toScreen(tankRightX - 0.08, yM);
          ctx.beginPath();
          ctx.moveTo(pm.x, pm.y);
          ctx.lineTo(pm.x - 10, pm.y);
          ctx.stroke();
          if (dm >= 1) ctx.fillText(`${dm} m`, pm.x - 14, pm.y);
        }
        ctx.restore();
      }

      // Submerged machined prism (footprint width scales as √A)
      const visScaleY = 0.96;
      const blockTopY = surfY - h1 * visScaleY;
      const blockBotY = blockTopY - H * visScaleY;
      const blockW = clamp(1.75 * Math.sqrt(A), 0.88, 1.80);
      const cy = (blockTopY + blockBotY) * 0.5;

      // Suspension wire from overhead stand eyelet to prism top ring
      lab.drawCord(tankCX, armY - 0.14, tankCX, blockTopY + 0.05, dark ? '#cbd5e1' : '#64748b');

      const pBTL = lab.toScreen(tankCX - blockW * 0.5, blockTopY);
      const pBBR = lab.toScreen(tankCX + blockW * 0.5, blockBotY);
      const bwPx = Math.max(24, pBBR.x - pBTL.x);
      const bhPx = Math.max(18, pBBR.y - pBTL.y);
      drawBrassPin(ctx, (pBTL.x + pBBR.x) * 0.5, pBTL.y - 3, 4.2, 'brass');
      drawMetalRect(ctx, pBTL.x, pBTL.y, bwPx, bhPx, { tone: 'anodized', dir: 'v', radius: 6, bolts: true });
      ctx.save();
      ctx.fillStyle = `${fluidHex}28`;
      ctx.beginPath();
      ctx.roundRect(pBTL.x, pBTL.y, bwPx, bhPx, 6);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      drawRichText(ctx, 'Prizma', (pBTL.x + pBBR.x) * 0.5, (pBTL.y + pBBR.y) * 0.5, 11.5, '700', 'center');
      ctx.restore();

      // Hydrostatic pressure profile arrows along inner left wall (P = ρgh)
      const rhoNorm = rho / 1600;
      const wallX = tankLeftX + 0.10;
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(186, 230, 253, 0.50)' : 'rgba(255, 255, 255, 0.62)';
      ctx.fillStyle = dark ? 'rgba(186, 230, 253, 0.55)' : 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 1.5;
      for (let dStep = 0.65; dStep <= 4.7; dStep += 0.90) {
        const yP = surfY - dStep;
        if (yP < tankBotY + 0.35) break;
        const pLen = (0.12 + dStep * 0.105) * (0.45 + 0.55 * rhoNorm);
        const pW1 = lab.toScreen(wallX, yP);
        const pW2 = lab.toScreen(wallX + pLen, yP);
        ctx.beginPath();
        ctx.moveTo(pW1.x, pW1.y);
        ctx.lineTo(pW2.x - 4, pW2.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pW2.x, pW2.y);
        ctx.lineTo(pW2.x - 5.5, pW2.y - 2.8);
        ctx.lineTo(pW2.x - 5.5, pW2.y + 2.8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Connected depth dimension brackets right outside left beaker wall (h₁, H, h₂)
      {
        const dimX = tankLeftX - 0.34;
        const pSurfDim = lab.toScreen(dimX, surfY);
        const pTopDim = lab.toScreen(dimX, blockTopY);
        const pBotDim = lab.toScreen(dimX, blockBotY);
        const pBlkEdge = lab.toScreen(tankCX - blockW * 0.5, blockTopY).x;

        ctx.save();
        // Subtle dashed extension guides from prism/surface out to bracket
        ctx.strokeStyle = dark ? 'rgba(251, 191, 36, 0.45)' : 'rgba(180, 83, 9, 0.40)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(pSurfDim.x, pSurfDim.y);
        ctx.lineTo(lab.toScreen(tankLeftX + 0.15, surfY).x, pSurfDim.y);
        ctx.moveTo(pTopDim.x, pTopDim.y);
        ctx.lineTo(pBlkEdge - 6, pTopDim.y);
        ctx.moveTo(pBotDim.x, pBotDim.y);
        ctx.lineTo(pBlkEdge - 6, pBotDim.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Solid crisp vertical dimension spine + ticks
        const drawSpan = (yA, yB, color) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(pSurfDim.x, yA);
          ctx.lineTo(pSurfDim.x, yB);
          ctx.moveTo(pSurfDim.x - 5, yA);
          ctx.lineTo(pSurfDim.x + 5, yA);
          ctx.moveTo(pSurfDim.x - 5, yB);
          ctx.lineTo(pSurfDim.x + 5, yB);
          ctx.stroke();
        };
        drawSpan(pSurfDim.y, pTopDim.y, PALETTE.amber);
        drawSpan(pTopDim.y, pBotDim.y, dark ? '#e2e8f0' : '#334155');

        // Clean right-aligned labels right beside the bracket with subtle backdrop for high contrast
        const lblX = pSurfDim.x - 9;
        const yH1 = (pSurfDim.y + pTopDim.y) * 0.5;
        const yH = (pTopDim.y + pBotDim.y) * 0.5;
        const dimLabels = [
          { text: `h₁ = ${fmt(h1, 1)} m`, y: yH1, color: dark ? '#fbbf24' : '#b45309' },
          { text: `H = ${fmt(H, 1)} m`, y: yH, color: c.text },
          { text: `h₂ = ${fmt(h1 + H, 1)} m`, y: pBotDim.y + 13, color: dark ? '#34d399' : '#047857' }
        ];
        for (const dl of dimLabels) {
          ctx.font = '700 10.5px "Inter", system-ui, sans-serif';
          const bw = ctx.measureText(dl.text).width + 10;
          ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.88)';
          ctx.beginPath();
          ctx.roundRect(lblX - bw + 3, dl.y - 8, bw, 16, 4);
          ctx.fill();
          ctx.fillStyle = dl.color;
          drawRichText(ctx, dl.text, lblX, dl.y, 10.5, '700', 'right');
        }
        ctx.restore();
      }

      // Unified linear pressure-head scale (vBotLen - vTopLen === vFkLen)
      const unitH = 0.56 * visScaleY * Math.pow((rho * A) / 1600, 0.32);
      const vTopLen = h1 * unitH;
      const vBotLen = (h1 + H) * unitH;

      if (lab.showVectors !== false) {
        lab.drawVector(tankCX, blockTopY + vTopLen, 0, -vTopLen, { color: PALETTE.red, width: 2.9 });
        lab.queueLabel(`F_üst: ${fmt(fTop / 1000, 2)} kN`, tankCX + 0.05, Math.min(surfY + 0.30, blockTopY + vTopLen + 0.28), { color: PALETTE.red });

        lab.drawVector(tankCX, blockBotY - vBotLen, 0, vBotLen, { color: PALETTE.emerald, width: 2.9 });
        lab.queueLabel(`F_alt: ${fmt(fBot / 1000, 2)} kN`, tankCX + 0.05, Math.max(tankBotY + 0.28, blockBotY - vBotLen - 0.28), { color: PALETTE.emerald });

        // Three symmetric depth-graded lateral pressure arrow pairs (P = ρgh, ΣF_x = 0)
        const sideFracs = [0.18, 0.50, 0.82];
        const maxSideLen = Math.max(0.42, (tankW * 0.5 - blockW * 0.5) - 0.95);
        for (let si = 0; si < sideFracs.length; si++) {
          const frac = sideFracs[si];
          const hHere = h1 + H * frac;
          const yHere = blockTopY - H * visScaleY * frac;
          const sLen = Math.min(maxSideLen, hHere * unitH * 0.48);
          lab.drawVector(tankCX - blockW * 0.5 - sLen, yHere, sLen, 0, { color: PALETTE.blue, width: si === 1 ? 2.4 : 1.7 });
          lab.drawVector(tankCX + blockW * 0.5 + sLen, yHere, -sLen, 0, { color: PALETTE.blue, width: si === 1 ? 2.4 : 1.7 });
        }
        const midSideLen = Math.min(maxSideLen, (h1 + H * 0.5) * unitH * 0.48);
        lab.queueLabel('F_sol', tankCX - blockW * 0.5 - midSideLen - 0.36, cy + 0.36, { color: PALETTE.blue });
        lab.queueLabel('F_sağ', tankCX + blockW * 0.5 + midSideLen + 0.36, cy + 0.36, { color: PALETTE.blue });
      }

      // Unified Right-Side Studio Instrument Console (Analog Gauge + Clean Force-Difference Bar Panel)
      {
        const conL = 2.95;
        const conR = 6.95;
        const conT = 3.28;
        const conB = tankBotY + 0.08;
        const pCT = lab.toScreen(conL, conT);
        const pCB = lab.toScreen(conR, conB);
        const conW = pCB.x - pCT.x;
        const conH = pCB.y - pCT.y;
        const conMidX = (conL + conR) * 0.5;
        const pFoot = lab.toScreen(conMidX, tankBotY);

        drawContactShadow(ctx, pFoot.x, pFoot.y + 1, conW * 0.46, 5, 0.28);

        ctx.save();
        // Elevated console body
        const bgGrad = ctx.createLinearGradient(pCT.x, pCT.y, pCT.x, pCB.y);
        if (dark) {
          bgGrad.addColorStop(0, 'rgba(30, 41, 59, 0.92)');
          bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
        } else {
          bgGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
          bgGrad.addColorStop(1, 'rgba(241, 245, 249, 0.96)');
        }
        ctx.fillStyle = bgGrad;
        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(15, 23, 42, 0.14)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(pCT.x, pCT.y, conW, conH, 12);
        ctx.fill();
        ctx.stroke();

        // Top specular hairline
        ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pCT.x + 12, pCT.y + 1.2);
        ctx.lineTo(pCB.x - 12, pCT.y + 1.2);
        ctx.stroke();

        // Console title
        ctx.fillStyle = c.textMuted;
        drawRichText(ctx, 'NET KALDIRMA KUVVETİ', pCT.x + conW * 0.5, pCT.y + 18, 9.5, '700', 'center');

        // Divider between gauge section and force-difference bars
        const divY = lab.toScreen(conL, 0.42).y;
        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.20)' : 'rgba(15, 23, 42, 0.10)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pCT.x + 14, divY);
        ctx.lineTo(pCB.x - 14, divY);
        ctx.stroke();

        // Section 2: Clean proportional force-difference bar chart (F_alt − F_üst = Fₖ)
        const narrowCon = conW < 155;
        const padX = narrowCon ? 10 : 16;
        const barX = pCT.x + padX;
        const barW = Math.max(54, conW - padX * 2);
        ctx.fillStyle = c.text;
        drawRichText(ctx, narrowCon ? 'Kuvvet Farkı' : 'Basınç Kuvveti Farkı', pCT.x + conW * 0.5, divY + 15, narrowCon ? 9.8 : 11, '700', 'center');
        if (!narrowCon) {
          ctx.fillStyle = c.textMuted;
          drawRichText(ctx, 'Alt ve üst yüzeyleri karşılaştır.', pCT.x + conW * 0.5, divY + 31, 9.5, '600', 'center');
        }

        const fAltKN = fBot / 1000;
        const fTopKN = fTop / 1000;
        const fK_KN = fK / 1000;
        // Stable reference ceiling so changing depth h₁ visibly shifts F_alt & F_üst equally while Fₖ stays constant
        const maxBarKN = Math.max(20, Math.ceil(fAltKN / 20) * 20);

        const rows = [
          { label: narrowCon ? 'F_alt' : 'F_alt  (↑)', val: fAltKN, color: PALETTE.emerald, splitAt: fTopKN },
          { label: narrowCon ? 'F_üst' : 'F_üst  (↓)', val: fTopKN, color: PALETTE.red },
          { label: narrowCon ? 'Fₖ' : 'Fₖ  (Net ↑)', val: fK_KN, color: PALETTE.amber, highlight: true }
        ];
        const rowStartY = divY + (narrowCon ? 34 : 50);
        const showFooter = !narrowCon && (pCB.y - rowStartY > 136);
        const availRowsH = pCB.y - rowStartY - (showFooter ? 30 : 8);
        const rowStep = clamp(availRowsH / 3, 24, 48);

        rows.forEach((r, idx) => {
          const ry = rowStartY + idx * rowStep;
          if (r.highlight) {
            ctx.fillStyle = dark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.10)';
            ctx.strokeStyle = dark ? 'rgba(245, 158, 11, 0.35)' : 'rgba(217, 119, 6, 0.30)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(barX - 5, ry - 7, barW + 10, rowStep - 3, 6);
            ctx.fill();
            ctx.stroke();
          }

          const lblFs = narrowCon ? 9.2 : 10.5;
          ctx.fillStyle = (!dark && r.color === PALETTE.amber) ? '#b45309' : r.color;
          drawRichText(ctx, r.label, barX, ry + 2, lblFs, '700', 'left');
          ctx.fillStyle = c.text;
          drawRichText(ctx, `${fmt(r.val, narrowCon ? 1 : 2)} kN`, barX + barW, ry + 2, lblFs, '700', 'right');

          const trackY = ry + (narrowCon ? 10 : 13);
          const trackH = narrowCon ? 6.5 : 9;
          ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(226, 232, 240, 0.90)';
          ctx.beginPath();
          ctx.roundRect(barX, trackY, barW, trackH, 4);
          ctx.fill();

          const fillW = clamp((r.val / maxBarKN) * barW, 4, barW);
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.roundRect(barX, trackY, fillW, trackH, 4);
          ctx.fill();

          // Visual split tick on F_alt showing where F_üst ends and Fₖ begins
          if (Number.isFinite(r.splitAt) && r.splitAt > 0.05) {
            const splitX = barX + clamp((r.splitAt / maxBarKN) * barW, 4, barW - 2);
            ctx.strokeStyle = dark ? '#0f172a' : '#ffffff';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(splitX, trackY - 1);
            ctx.lineTo(splitX, trackY + trackH + 1);
            ctx.stroke();
          }
        });

        // Compact horizontal-balance note inside console footer (only when there is room)
        if (showFooter) {
          ctx.fillStyle = dark ? '#60a5fa' : '#1d4ed8';
          drawRichText(ctx, 'Yatay kuvvetler dengede mi?', pCT.x + conW * 0.5, pCB.y - 14, 9.5, '600', 'center');
        }
        ctx.restore();

        // Analog net buoyancy gauge cleanly centered in the upper console
        lab.drawAnalogGauge(conMidX, 1.80, 0.84, fK / 1000, 25, 'Net Fₖ', 'kN', PALETTE.amber, false);
      }

      // Direct drag handle on prism to vary depth h₁ 1-to-1 on canvas
      lab.registerHandle('prism_depth', tankCX, cy, (wx, wy) => {
        const newTopY = wy + (H * visScaleY) * 0.5;
        const newH1 = (surfY - newTopY) / visScaleY;
        state.depth = clamp(Math.round(newH1 * 10) / 10, 0.2, 2.2);
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.amber, radius: 15 });
    },
    measure(state) {
      const V = state.blockH * state.area;
      const fTop = state.rhoL * CONST.g * state.depth * state.area;
      const fBot = state.rhoL * CONST.g * (state.depth + state.blockH) * state.area;
      const fK = fBot - fTop;
      return {
        metrics: [
          { label: 'Üst Kuvvet', value: fmt(fTop / 1000, 2), unit: 'kN' },
          { label: 'Alt Kuvvet', value: fmt(fBot / 1000, 2), unit: 'kN' },
          { label: 'Kaldırma Kuvveti', value: fmt(fK / 1000, 2), unit: 'kN' },
          { label: 'Batan Hacim', value: fmt(V, 2), unit: 'm³' }
        ],
        headers: ['h₁ (m)', 'F_üst (kN)', 'F_alt (kN)', 'Fₖ (kN)'],
        row: [fmt(state.depth, 1), fmt(fTop / 1000, 2), fmt(fBot / 1000, 2), fmt(fK / 1000, 2)],
        plot: {
          title: 'Kaldırma Kuvveti – Yükseklik',
          xLabel: 'Prizma Yüksekliği (m)',
          yLabel: 'Kaldırma kuvveti (kN)',
          xMin: 0.4,
          xMax: 1.5,
          yMin: 0,
          yMax: Math.max(5, Math.ceil((state.rhoL * CONST.g * state.area * 1.5) / 1000 * 1.15)),
          color: PALETTE.amber,
          curveFn: (hv) => (state.rhoL * CONST.g * state.area * hv) / 1000,
          point: { x: state.blockH, y: fK / 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * 9. FİZ.9.4.2 — Öz Isı ve Isı Sığası (Q = m·c·ΔT Sıcaklık Yarışı)
   * ========================================================================= */
  {
    code: 'FİZ.9.4.2',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'Öz Isı ve Isı Sığası',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'Eşit süre ısıtılan farklı maddelerin sıcaklık değişimlerini kütle ve madde türü açısından karşılaştırır.',
    context: 'Eşit kütleli Su, Alüminyum, Demir ve Bakır numuneleri özdeş elektrikli ısıtıcılarla aynı süre ısıtıldığında, öz ısısı küçük olan metallerin sudan çok daha hızlı ısındığını canlı termometrelerle inceleyin.',
    steps: [
      'Tahmin Et: Aynı kütleye sahip farklı maddeler özdeş ısıtıcıyla aynı süre ısıtıldığında sıcaklığı en hızlı hangisi yükselir?',
      'Gözle: Isıtıcı gücü, blok kütlesi ve ısıtma süresini değiştirerek sıcaklık artışlarını ve ısı sığası değerlerini farklı ölçeklerde incele.',
      'Açıkla: Öz ısı ile ısı sığası arasındaki farkı ayırt et; kütleyi iki katına çıkarmanın her iki büyüklüğü nasıl etkilediğini açıkla.'
    ],
    misconception: 'Aynı süre ısıtılan farklı maddelerin eşit sıcaklığa ulaşacağı veya ısı sığasının öz ısı ile aynı (ayırt edici) olduğu sanılır; oysa ısı sığası kütleye bağlıdır.',
    boundary: 'Başlangıç sıcaklığı 20 °C’dir. Isıtıcılar eşit güçtedir ve çevreye ısı kaybı ihmal edilir. Sıcaklık ölçeği yalnızca termometrenin gösterimini değiştirir.',
    legend: [
      { color: PALETTE.cyan, label: 'Su (4184)' },
      { color: PALETTE.slate, label: 'Alüminyum (900)' },
      { color: PALETTE.indigo, label: 'Demir (450)' },
      { color: PALETTE.orange, label: 'Bakır (385)' }
    ],
    controls: [
      { id: 'power', label: 'Isıtıcı Gücü', min: 100, max: 1000, step: 50, default: 400, unit: 'W' },
      { id: 'mass', label: 'Blok Kütlesi', min: 0.5, max: 3.0, step: 0.5, default: 1.0, unit: 'kg' },
      { id: 'timeS', label: 'Isıtma Süresi', min: 0, max: 150, step: 5, default: 60, unit: 's' },
      { id: 'tempScale', label: 'Sıcaklık Ölçeği', type: 'select', default: '°C', options: [
        { value: '°C', label: 'Celsius (°C)' }, { value: 'K', label: 'Kelvin (K)' },
        { value: '°F', label: 'Fahrenheit (°F)' }
      ] }
    ],
    presets: [
      { label: 'Standart', values: { power: 400, mass: 1.0, timeS: 60 } },
      { label: 'Yüksek Güç', values: { power: 800, mass: 1.0, timeS: 80 } },
      { label: 'Büyük Kütle', values: { power: 400, mass: 2.5, timeS: 60 } }
    ],
    probe: {
      question: 'Başlangıç sıcaklıkları 20 °C olan 1 kg su (c = 4184 J/kg·K) ve 1 kg bakır (c = 385 J/kg·K) özdeş ısıtıcılarla eşit süre ısıtılıyor. Hangisi doğrudur?',
      options: [
        'Bakır suya göre daha fazla ısı almıştır',
        'Suyun sıcaklığı daha fazla artar',
        'İkisinin de sıcaklığı aynı miktarda artar',
        'Bakırın sıcaklık artışı suyun yaklaşık 11 katı olur'
      ],
      correct: 3,
      explanation: 'Özdeş ısıtıcılarla eşit süre ısıtılan iki madde eşit miktarda ısı alır. Eşit kütlede öz ısısı küçük olan maddenin sıcaklık artışı öz ısısıyla ters orantılı olarak daha büyük (~11 kat) olur.'
    },
    init(state) {
      if (state._simRan) {
        state.timeS = 60;
        state._simRan = false;
      }
      state.finished = false;
    },
    onControlChange(state, id) {
      if (id === 'replay') {
        state.timeS = 0;
        state.finished = false;
      } else if (id === 'preset' || id === 'timeS') {
        state.finished = true;
      } else if (state.timeS >= 150) {
        state.timeS = 0;
        state.finished = false;
      }
    },
    update(state, dt) {
      if (state.finished) return;
      if (typeof state.timeS === 'number' && state.timeS < 150) {
        state._simRan = true;
        state.timeS = Math.min(150, state.timeS + dt * 12);
        if (state.timeS >= 150) state.finished = true;
        state.syncUI?.();
      }
    },
    render2D(lab, state) {
      const compact = lab.width < 650;
      lab.setView(0, -0.1, compact ? 9 : 16, '', compact ? 12 : 7.4);
      lab.drawStudioBay({ mode: 'heat' });
      const { ctx } = lab;
      const heat = state.power * state.timeS;
      const scale = TEMPERATURE_SCALES[state.tempScale] ?? TEMPERATURE_SCALES['°C'];
      const range = Math.max(100, Math.ceil(sampleTemperature(HEAT_SAMPLES[3], state.mass, state.power * 150) / 100) * 100);

      HEAT_SAMPLES.forEach((sample, index) => {
        const x = compact ? (index % 2 === 0 ? -2.3 : 2.3) : (index - 1.5) * 3.65;
        const base = compact ? (index < 2 ? 0.95 : -4.32) : -2.05;
        const temp = sampleTemperature(sample, state.mass, heat);
        const sampleX = x - 0.54;
        const width = compact ? 3.65 : 3.28;
        const a = lab.toScreen(x - width / 2, base + 3.9);
        const b = lab.toScreen(x + width / 2, base - 0.45);
        const gradient = ctx.createLinearGradient(a.x, a.y, a.x, b.y);
        gradient.addColorStop(0, lab.isDark ? '#293a4d' : '#f1f5f9');
        gradient.addColorStop(0.55, lab.isDark ? '#182636' : '#e2e8f0');
        gradient.addColorStop(1, lab.isDark ? '#0d1723' : '#cbd5e1');
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
        ctx.fillStyle = gradient;
        ctx.strokeStyle = sample.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(a.x, a.y, b.x - a.x, b.y - a.y, 10);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = sample.color;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(a.x, a.y, b.x - a.x, b.y - a.y, 10);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(a.x + 1.5, a.y + 1.5, b.x - a.x - 3, b.y - a.y - 3, 9);
        ctx.stroke();

        // Ambient radial thermal glow above heated plate
        const plateTop = lab.toScreen(sampleX - 0.88, base + 0.35);
        const plateBottom = lab.toScreen(sampleX + 0.88, base);
        const plateWidth = plateBottom.x - plateTop.x;
        const plateH = Math.max(8, plateBottom.y - plateTop.y);
        if (heat > 0) {
          const glowAlpha = clamp(0.10 + (state.power / 1000) * 0.24, 0.10, 0.34);
          const pGlow = ctx.createRadialGradient(
            plateTop.x + plateWidth * 0.5, plateTop.y, 4,
            plateTop.x + plateWidth * 0.5, plateTop.y - 10, plateWidth * 0.85
          );
          pGlow.addColorStop(0, `rgba(251, 146, 60, ${glowAlpha.toFixed(3)})`);
          pGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = pGlow;
          ctx.beginPath();
          ctx.arc(plateTop.x + plateWidth * 0.5, plateTop.y - 6, plateWidth * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }

        // Brushed metallic heater housing + power status LED
        const plateG = ctx.createLinearGradient(plateTop.x, plateTop.y, plateTop.x, plateBottom.y);
        plateG.addColorStop(0, '#475569');
        plateG.addColorStop(0.5, '#1e293b');
        plateG.addColorStop(1, '#0f172a');
        ctx.fillStyle = plateG;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(plateTop.x, plateTop.y, plateWidth, plateH, 3.5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = heat > 0 ? '#f97316' : '#475569';
        if (heat > 0) { ctx.shadowColor = '#f97316'; ctx.shadowBlur = 6; }
        ctx.beginPath();
        ctx.arc(plateBottom.x - 6, plateTop.y + plateH * 0.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        const inset = Math.min(4, plateWidth * 0.2);
        drawThermalSource(ctx, plateTop.x + inset, plateTop.y - 4, plateWidth - 2 * inset, 9, {
          powerNorm: heat > 0 ? clamp(state.power / 1000, 0.25, 1) : 0,
          t: state.t || 0,
          kind: 'coil'
        });
        ctx.restore();

        if (index === 0) lab.drawGlassBeaker(sampleX, base + 0.35, 1.64, 1.54, 0.57, sample.color);
        else lab.drawBlock(sampleX, base + 0.98, 1.49, 1.26, { color: sample.color });

        lab.drawThermometer(x + 0.96, base + 0.26, 2.65, scale.convert(temp), scale.convert(20), scale.convert(range));
        lab.queueLabel(sample.name, x, base + 3.45, { color: sample.color });
        lab.queueLabel(`${fmt(scale.convert(temp), 1)} ${scale.unit}`, sampleX, base + 2.36, { color: sample.color });
      });
      lab.queueLabel(`${fmt(heat / 1000, 1)} kJ / numune`, 0, compact ? 0.08 : -3.05, { color: PALETTE.amber });
      {
        const pRace = lab.toScreen(0, compact ? 4.95 : 2.92);
        drawInstrumentPill(ctx, pRace.x, pRace.y, 'Özısı Yarışı', `m=${fmt(state.mass, 1)} kg · Q=${fmt(heat / 1000, 1)} kJ`, {
          accent: PALETTE.orange,
          dark: lab.isDark,
          align: 'center'
        });
      }

      lab.registerScrubHandle(
        'heater_power',
        compact ? -2.3 : -3.65 * 1.5 - 0.54,
        compact ? 0.95 : -1.9,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.power;
          state.power = clamp(Math.round((base + dxPx * 4) / 50) * 50, 100, 1000);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'x', hint: '⇄ Güç P (W)', getValue: () => state.power }
      );
      lab.registerScrubHandle(
        'heat_time',
        compact ? 2.3 : 3.65 * 1.5 - 0.54,
        compact ? 0.95 : -1.9,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.timeS;
          state.timeS = clamp(Math.round((base + dxPx * 0.7) / 5) * 5, 0, 150);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'x', hint: '⇄ Süre t (s)', getValue: () => state.timeS }
      );
    },
    measure(state) {
      const Q = state.power * state.timeS;
      const { unit, convert } = TEMPERATURE_SCALES[state.tempScale] ?? TEMPERATURE_SCALES['°C'];
      const temperature = (sample, heat) => convert(sampleTemperature(sample, state.mass, heat));
      const [tSu, tAl, tFe, tCu] = HEAT_SAMPLES.map(sample => temperature(sample, Q));
      return {
        metrics: [
          { label: 'Su Sıcaklığı', value: fmt(tSu, 1), unit },
          { label: 'Alüminyum', value: fmt(tAl, 1), unit },
          { label: 'Demir', value: fmt(tFe, 1), unit },
          { label: 'Bakır', value: fmt(tCu, 1), unit }
        ],
        headers: ['Süre (s)', 'Q (kJ)', `T_Su (${unit})`, `T_Al (${unit})`, `T_Fe (${unit})`, `T_Cu (${unit})`],
        row: [fmt(state.timeS, 0), fmt(Q / 1000, 1), fmt(tSu, 1), fmt(tAl, 1), fmt(tFe, 1), fmt(tCu, 1)],
        plot: {
          title: 'Bakır Sıcaklığı – Süre',
          xLabel: 'Süre (s)',
          yLabel: `T (${unit})`,
          xMin: 0,
          xMax: 150,
          yMin: convert(20),
          yMax: convert(Math.max(80, Math.ceil(20 + (state.power * 150) / (state.mass * 385) * 1.1))),
          color: PALETTE.orange,
          curveFn: (tv) => temperature(HEAT_SAMPLES[3], state.power * tv),
          point: { x: state.timeS, y: tCu }
        }
      };
    }
  },

  /* =========================================================================
   * 10. FİZ.9.4.3 — Hâl Değişimi: Erime ve Buharlaşma Isısı (-20 °C Buz -> 120 °C Buhar)
   * ========================================================================= */
  {
    code: 'FİZ.9.4.3',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'Hâl Değişimi ve Isınma Eğrisi',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Isınma eğrisindeki farklı bölümleri inceleyerek maddenin sıcaklığını ve fiziksel hâlini yorumlar.',
    context: 'Sabit atmosfer basıncında soğuk bir buz örneğine düzenli olarak ısı veriyorsun. Hangi anlarda farklı hâller gözlüyorsun?',
    steps: [
      'Tahmin Et: Buz erirken ya da su kaynarken ısı verilmeye devam edilirse sıcaklık ve iç enerji nasıl değişir?',
      'Gözle: Hedef ısıyı sıfırdan başlayarak kademeli artır ve ısınma eğrisindeki eğik ve yatay bölgeleri farklı kütleler için karşılaştır.',
      'Açıkla: Yatay bölgelerde sıcaklık sabit kalmasına rağmen verilen ısının maddeyi nasıl değiştirdiğini iç enerji üzerinden açıkla.'
    ],
    misconception: 'Hâl değişimi sırasında maddeye ısı verilmesine rağmen sıcaklık artmadığı için iç enerjinin değişmediği sanılır; oysa alınan ısı moleküller arası bağları koparmaya (potansiyel enerjiye) harcanır ve iç enerji artar.',
    boundary: 'Saf su için 1 atm ve sabit öz ısılar kabul edilir. Model, −20 °C buzdan başlayıp seçilen kütleye bağlı olarak 200 °C buhar sınırında durur. Kap ve faz hacimleri şematiktir. Etanol ölçümü yalnızca erime sıcaklığından başlayan eş kütle karşılaştırmasıdır.',
    legend: [
      { color: PALETTE.cyan, label: 'Katı (Buz)' },
      { color: PALETTE.blue, label: 'Sıvı (Su)' },
      { color: PALETTE.amber, label: 'Gaz (Buhar)' }
    ],
    controls: [
      { id: 'mass', label: 'Su / Buz Kütlesi', min: 0.2, max: 1.5, step: 0.1, default: 0.5, unit: 'kg' },
      { id: 'qKJ', label: 'Hedef Isı', min: 0, max: 5000, step: 1, default: 240, unit: 'kJ' }
    ],
    presets: [
      { label: 'Erime', values: { mass: 0.5, qKJ: 105 } },
      { label: 'Sıvı', values: { mass: 0.5, qKJ: 293 } },
      { label: 'Kaynama', values: { mass: 0.5, qKJ: 900 } },
      { label: 'Buhar', values: { mass: 0.5, qKJ: 1620 } }
    ],
    probe: {
      question: '1 atm basınçta 0 °C’deki buz tamamen eriyene kadar ısıtılırken aşağıdakilerden hangisi gerçekleşir?',
      options: [
        'Hem sıcaklık hem iç enerji sabit kalır',
        'Buzun kütlesi artar',
        'Sıcaklık artar, iç enerji sabit kalır',
        'Sıcaklık sabit kalır, iç enerji artar'
      ],
      correct: 3,
      explanation: 'Erime sırasında sıcaklık 0 °C’de sabit kalır; ancak alınan erime ısısı kristal bağları kırmak için moleküller arası potansiyel enerjiye dönüşür, dolayısıyla iç enerji artar.'
    },
    init(state) {
      if (state._simRan) {
        state.qKJ = 240;
        state._simRan = false;
      }
      state.finished = false;
    },
    onControlChange(state, id) {
      if (id === 'replay') {
        state.qKJ = 0;
        state.finished = false;
      } else if (id === 'preset' || id === 'qKJ') {
        state.finished = true;
      } else {
        if (state.qKJ >= solveWaterPhase(state.mass, state.qKJ).limitKJ) {
          state.qKJ = 0;
        }
        state.finished = false;
      }
    },
    update(state, dt) {
      if (state.finished) return;
      const { limitKJ } = solveWaterPhase(state.mass, state.qKJ);
      if (state.qKJ >= limitKJ) {
        state.finished = true;
        return;
      }
      state._simRan = true;
      state.qKJ = Math.min(limitKJ, state.qKJ + 140 * dt);
      if (state.qKJ >= limitKJ) state.finished = true;
      state.syncUI?.();
    },
    render2D(lab, state) {
      const compact = lab.width < 640;
      lab.setView(0, compact ? -0.45 : 0, compact ? 8.2 : 15.7, '', compact ? 12.1 : 7.2);
      lab.drawStudioBay({ mode: 'heat' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const st = solveWaterPhase(state.mass, state.qKJ);
      const t = state.t || 0;

      // Laboratory workbench underneath burner and heating-curve monitor
      const offsetY = compact ? 2.06 : 0;
      lab.drawLabBench(-2.35 + offsetY, compact ? -3.8 : -7.8, compact ? 3.8 : 7.8,
        { thickness: 0.36, ticks: true });

      // Left: Photorealistic Borosilicate Glass Beaker on Electric Hotplate
      const bx = compact ? 0.25 : -3.8;
      const bTop = lab.toScreen(bx - 1.9, 2.25 + offsetY);
      const bBot = lab.toScreen(bx + 1.9, -1.92 + offsetY);
      const beakerW = bBot.x - bTop.x;
      const beakerH = bBot.y - bTop.y;

      // Electric hotplate chassis under beaker
      const hpL = lab.toScreen(bx - 2.05, -1.92 + offsetY);
      const hpR = lab.toScreen(bx + 2.05, -2.35 + offsetY);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse((hpL.x + hpR.x) * 0.5, hpR.y + 1, (hpR.x - hpL.x) * 0.52, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const hpG = ctx.createLinearGradient(hpL.x, hpL.y, hpL.x, hpR.y);
      hpG.addColorStop(0, lab.isDark ? '#475569' : '#cbd5e1');
      hpG.addColorStop(1, lab.isDark ? '#1e293b' : '#475569');
      // Rear retort support stand rod & cork-lined beaker stabilizing clamp on left of hotplate
      const pRodB = lab.toScreen(bx - 2.38, -2.35 + offsetY);
      const pRodT = lab.toScreen(bx - 2.38, 2.58 + offsetY);
      const rodG = ctx.createLinearGradient(pRodB.x - 3.5, 0, pRodB.x + 3.5, 0);
      rodG.addColorStop(0, '#334155');
      rodG.addColorStop(0.45, '#e2e8f0');
      rodG.addColorStop(1, '#1e293b');
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pRodB.x - 14, pRodB.y - 6.5, 28, 6.5, [2.5, 2.5, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rodG;
      ctx.fillRect(pRodB.x - 3.2, pRodT.y, 6.4, Math.max(10, pRodB.y - pRodT.y - 6));
      // Lower stabilizing clamp arm embracing beaker neck + upper thermometer bosshead collar
      for (const [cyW, armToW] of [[0.95, bx - 1.9], [2.22, bx - 0.55]]) {
        const pCl = lab.toScreen(bx - 2.38, cyW + offsetY);
        const pArm = lab.toScreen(armToW, cyW + offsetY);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.roundRect(pCl.x - 6, pCl.y - 5, 12, 10, 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pCl.x + 6, pCl.y);
        ctx.lineTo(pArm.x, pArm.y);
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.beginPath(); ctx.arc(pCl.x - 7.5, pCl.y, 2.3, 0, Math.PI * 2); ctx.fill();
      }

      const hpW = hpR.x - hpL.x;
      const hpH = Math.max(18, hpR.y - hpL.y);
      // Rubber leveling feet beneath hotplate chassis
      ctx.fillStyle = '#090d16';
      ctx.fillRect(hpL.x + 12, hpR.y - 2, 14, 4);
      ctx.fillRect(hpR.x - 26, hpR.y - 2, 14, 4);
      // Raised brushed ceramic heating deck plate
      const deckG = ctx.createLinearGradient(hpL.x + 6, 0, hpR.x - 6, 0);
      deckG.addColorStop(0, lab.isDark ? '#64748b' : '#e2e8f0');
      deckG.addColorStop(0.5, lab.isDark ? '#94a3b8' : '#f8fafc');
      deckG.addColorStop(1, lab.isDark ? '#475569' : '#cbd5e1');
      ctx.fillStyle = deckG;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(hpL.x + 6, hpL.y - 4.5, hpW - 12, 6, [2.5, 2.5, 0, 0]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hpG;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(hpL.x, hpL.y, hpW, hpH, 6);
      ctx.fill();
      ctx.stroke();

      // Recessed control fascia band with dual rotary dials, cooling vents & power/heat pilot LEDs
      const midY = hpL.y + hpH * 0.54;
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.52)' : 'rgba(30, 41, 59, 0.16)';
      ctx.beginPath();
      ctx.roundRect(hpL.x + 9, hpL.y + 4, hpW - 18, Math.max(10, hpH - 8), 3);
      ctx.fill();
      const knobR = clamp(hpH * 0.27, 4.2, 6.8);
      for (const [kFrac, kAng] of [[0.18, state.qKJ > 0 ? -0.45 : -2.2], [0.34, -1.35]]) {
        const kx = hpL.x + hpW * kFrac;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(kx, midY, knobR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(kx, midY);
        ctx.lineTo(kx + Math.cos(kAng) * (knobR - 1.5), midY + Math.sin(kAng) * (knobR - 1.5));
        ctx.stroke();
      }
      // Front ventilation louver slits
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(15, 23, 42, 0.34)';
      ctx.lineWidth = 1;
      for (let vi = 0; vi < 5; vi++) {
        const vx = hpL.x + hpW * (0.49 + vi * 0.048);
        ctx.beginPath(); ctx.moveTo(vx, midY - 4); ctx.lineTo(vx, midY + 4); ctx.stroke();
      }
      // Illuminated green power switch & amber thermal pilot LED
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.roundRect(hpR.x - 36, midY - 3.2, 9, 6.4, 1.5); ctx.fill();
      ctx.fillStyle = state.qKJ > 0 ? '#fb923c' : '#64748b';
      ctx.beginPath(); ctx.arc(hpR.x - 19, midY, 3.0, 0, Math.PI * 2); ctx.fill();

      if (state.qKJ > 0) {
        // Soft radiant amber thermal aura kissing beaker underside
        const glowG = ctx.createRadialGradient((hpL.x + hpR.x) * 0.5, hpL.y - 2, 4, (hpL.x + hpR.x) * 0.5, hpL.y - 2, hpW * 0.44);
        glowG.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
        glowG.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = glowG;
        ctx.fillRect(hpL.x + 6, hpL.y - 16, hpW - 12, 16);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
          const cx = lerp(hpL.x + 14, hpR.x - 14, k / 6);
          const cy = hpL.y - 1.5 + (k % 2 === 0 ? -1.2 : 1.8);
          if (k === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
      ctx.restore();

      lab.drawGlassBeaker(bx, -1.92 + offsetY, 3.8, 4.17, clamp(st.fWater * 0.65, 0, 0.90), '#3b82f6');

      ctx.save();
      // Ice blocks ONLY when fIce > 0.01 (never in liquid/boiling/steam!)
      if (st.fIce > 0.01 && st.T <= 0.01) {
        const iceSize = Math.min(34, beakerW * 0.25) * Math.sqrt(st.fIce);
        const floatY = bBot.y - Math.max(iceSize * 0.6, beakerH * 0.65 * st.fWater);
        [-0.23, 0.17, -0.06].forEach((position, i) => {
          const ox = position * beakerW;
          const oy = floatY - (i === 2 ? iceSize * 0.45 : 0);
          const ix = bTop.x + beakerW * 0.5 + ox - iceSize * 0.5;
          const iy = oy - iceSize * 0.5;
          const ig = ctx.createLinearGradient(ix, iy, ix + iceSize, iy + iceSize);
          ig.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
          ig.addColorStop(1, 'rgba(125, 211, 252, 0.80)');
          ctx.fillStyle = ig;
          ctx.strokeStyle = PALETTE.cyan;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(ix, iy, iceSize, iceSize * 0.85, 5);
          ctx.fill();
          ctx.stroke();
        });
      }

      // Active boiling bubbles inside liquid water at 100 °C
      if (st.fWater > 0.02 && st.fSteam > 0) {
        const waterH = beakerH * 0.65 * st.fWater;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
        ctx.lineWidth = 1.5;
        for (let b = 0; b < 9; b++) {
          const bxOff = bTop.x + beakerW * (0.12 + ((b * 37) % 77) / 100);
          const progress = ((t * 1.4 + b * 0.29) % 1);
          const byOff = bBot.y - 6 - progress * Math.max(8, waterH - 10);
          const br = 2.5 + (b % 3) * 1.6;
          ctx.beginPath();
          ctx.arc(bxOff + Math.sin(t * 6 + b) * 3, byOff, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Rising translucent steam wisps when boiling or superheated steam
      if (st.fSteam > 0.01) {
        ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.55)' : 'rgba(100, 116, 139, 0.48)';
        ctx.lineWidth = 2.6;
        for (let k = 0; k < 6; k++) {
          const sx = bTop.x + beakerW * (0.16 + k * 0.13);
          const rise = ((t * 48 + k * 21) % 72);
          ctx.globalAlpha = clamp(1 - rise / 72, 0.1, 0.85) * clamp(0.35 + st.fSteam * 0.65, 0.35, 1);
          ctx.beginPath();
          ctx.moveTo(sx, bTop.y + 8 - rise);
          ctx.quadraticCurveTo(sx + 9 * Math.sin(t * 4 + k), bTop.y - 12 - rise, sx, bTop.y - 32 - rise);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // Live capillary thermometer next to beaker (pauses visibly at 0°C and 100°C plateaus!)
      lab.drawThermometer(bx - 2.45, -1.85 + offsetY, 4.1, st.T, -25, 205);

      const gTL = compact ? lab.toScreen(-3.72, -1.45) : lab.toScreen(0.15, 2.45);
      const gBR = compact ? lab.toScreen(3.72, -5.45) : lab.toScreen(6.95, -2.12);
      if (!compact && gTL.y > 70) {
        const lensPhase = st.T < -0.05 ? 'solid' : Math.abs(st.T) <= 0.05 && st.fIce > 0.01 ? 'melting' : st.fSteam > 0.01 ? 'gas' : 'liquid';
        const phaseTxt = lensPhase === 'solid' ? 'Katı Kafes' : lensPhase === 'melting' ? 'Erime Platosu' : lensPhase === 'gas' ? 'Buhar / Gaz' : 'Sıvı Faz';
        drawMicroLens(ctx, gBR.x - 36, Math.max(38, gTL.y - 48), 25, {
          phase: lensPhase,
          tempNorm: clamp((st.T + 20) / 140, 0, 1),
          t,
          dark: lab.isDark,
          title: 'Molekül Fazı'
        });
        drawInstrumentPill(ctx, gTL.x, Math.max(24, gTL.y - 26), 'Hâl', `${phaseTxt} (${fmt(st.T, 1)} °C)`, {
          accent: lensPhase === 'solid' ? PALETTE.cyan : lensPhase === 'gas' ? PALETTE.red : PALETTE.amber,
          dark: lab.isDark,
          align: 'left'
        });
      }
      const gW = gBR.x - gTL.x;
      const gH = gBR.y - gTL.y;
      const maxT = Math.max(110, solveWaterPhase(state.mass, st.limitKJ).T + 10);
      const mapQ = (q) => gTL.x + 38 + q / st.limitKJ * (gW - 50);
      const mapT = (temp) => gBR.y - 23 - (temp + 25) / (maxT + 25) * (gH - 38);

      ctx.save();
      const darkCard = lab.isDark;
      ctx.fillStyle = darkCard ? '#101e2c' : 'rgba(255, 255, 255, 0.95)';
      ctx.strokeStyle = darkCard ? '#648096' : '#cbd5e1';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(gTL.x, gTL.y, gW, gH, 8);
      ctx.fill();
      ctx.stroke();

      const limits = [0, st.Q1, st.Q1 + st.Q2, st.Q1 + st.Q2 + st.Q3,
        st.Q1 + st.Q2 + st.Q3 + st.Q4, st.limitKJ];
      const colors = darkCard
        ? ['#759af6', '#77e3eb', '#58a9ee', '#ffd089', '#fa996f']
        : ['#2563eb', '#0891b2', '#0284c7', '#d97706', '#ea580c'];
      ctx.font = '600 9px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'right';
      for (const temp of [0, 100]) {
        const y = mapT(temp);
        ctx.strokeStyle = darkCard ? '#3c5268' : 'rgba(100, 116, 139, 0.28)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(mapQ(0), y);
        ctx.lineTo(mapQ(st.limitKJ), y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = darkCard ? '#dce9f8' : '#334155';
        ctx.fillText(`${temp}°`, mapQ(0) - 5, y + 3);
      }
      for (let i = 0; i < colors.length; i++) {
        if (limits[i] >= st.limitKJ) break;
        const from = limits[i];
        const to = Math.min(limits[i + 1], st.limitKJ);
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(mapQ(from), mapT(solveWaterPhase(state.mass, from).T));
        ctx.lineTo(mapQ(to), mapT(solveWaterPhase(state.mass, to).T));
        ctx.stroke();
      }
      ctx.fillStyle = darkCard ? '#dce9f8' : '#334155';
      ctx.fillText(`${fmt(st.limitKJ, 0)} kJ`, mapQ(st.limitKJ), gBR.y - 7);
      ctx.textAlign = 'left';
      ctx.fillText('0', mapQ(0), gBR.y - 7);
      if (Math.abs(st.T) < 0.05 && st.fIce > 0.01 && st.fWater > 0.01) {
        ctx.fillStyle = darkCard ? '#77e3eb' : '#0e7490';
        ctx.fillText('Erime Platosu (0 °C sabit)', mapQ(st.Q1) + 4, mapT(0) - 6);
      } else if (Math.abs(st.T - 100) < 0.05 && st.fWater > 0.01 && st.fSteam > 0.01) {
        ctx.fillStyle = darkCard ? '#ffd089' : '#b45309';
        ctx.fillText('Kaynama Platosu (100 °C sabit)', mapQ(st.Q1 + st.Q2 + st.Q3) + 4, mapT(100) - 6);
      }
      ctx.fillStyle = darkCard ? '#ffffff' : '#0f172a';
      ctx.beginPath();
      ctx.arc(mapQ(st.heatKJ), mapT(st.T), 4.4, 0, Math.PI * 2);
      ctx.fill();
      if (!darkCard) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();

      lab.queueLabel(st.phase, bx, 2.7 + offsetY, { color: PALETTE.amber });
      lab.queueLabel(`${fmt(st.T, 1)} °C · ${fmt(st.heatKJ, 1)} kJ`, bx, compact ? -0.85 : -2.98,
        { color: c.text });

      const curW = lab.toWorld(mapQ(st.heatKJ), mapT(st.T));
      const q0W = lab.toWorld(mapQ(0), mapT(0));
      const qMaxW = lab.toWorld(mapQ(st.Qmax || 2000), mapT(0));
      const qSpanW = Math.max(0.2, qMaxW.x - q0W.x);
      const qMaxVal = st.Qmax || 2000;
      lab.registerHandle(
        'phase_heat',
        curW.x,
        curW.y,
        (wx) => {
          const frac = (wx - q0W.x) / qSpanW;
          state.qKJ = clamp(Math.round(frac * qMaxVal), 0, 5000);
          state.syncUI?.();
        },
        { radius: 18, color: PALETTE.amber, hint: 'Aktarılan ısı Q (kJ)' }
      );
    },
    measure(state) {
      const st = solveWaterPhase(state.mass, state.qKJ);
      return {
        metrics: [
          { label: 'Sıcaklık', value: fmt(st.T, 1), unit: '°C' },
          { label: 'Hâl / Evre', value: st.phase.split(' (')[0], unit: '' },
          { label: 'Aktarılan Isı', value: fmt(st.heatKJ, 1), unit: 'kJ', energyKind: 'eHeat', joules: st.heatKJ * 1000 },
          { label: 'Sıvı Oranı', value: fmt(st.fWater * 100, 0), unit: '%' },
          { label: 'Buhar Oranı', value: fmt(st.fSteam * 100, 0), unit: '%' },
          { label: 'Buz İçin Isı (Q_e)', value: fmt(st.Q2, 1), unit: 'kJ' },
          { label: 'Etanol İçin Isı (Q_e)', value: fmt(state.mass * ETHANOL_FUSION_KJ_PER_KG, 1), unit: 'kJ' }
        ],
        headers: ['Q (kJ)', 'T (°C)', 'Faz', 'Buz/Su/Buhar (%)', 'Buzun erimesi (kJ)', 'Etanolün erimesi (kJ)'],
        row: [
          fmt(st.heatKJ, 1),
          fmt(st.T, 1),
          st.phase,
          `${fmt(st.fIce * 100, 0)}/${fmt(st.fWater * 100, 0)}/${fmt(st.fSteam * 100, 0)}`,
          fmt(st.Q2, 1), fmt(state.mass * ETHANOL_FUSION_KJ_PER_KG, 1)
        ],
        plot: {
          title: 'Isınma Eğrisi',
          xLabel: 'Verilen Isı (kJ)',
          yLabel: 'T (°C)',
          xMin: 0,
          xMax: st.limitKJ,
          yMin: -25,
          yMax: Math.max(120, Math.ceil(solveWaterPhase(state.mass, st.limitKJ).T / 50) * 50),
          color: PALETTE.amber,
          curveFn: (qv) => solveWaterPhase(state.mass, qv).T,
          point: { x: st.heatKJ, y: st.T }
        }
      };
    }
  },

  /* =========================================================================
   * 11. FİZ.9.4.4 — Isıl Denge ve Kalorimetre Kabı
   * ========================================================================= */
  {
    code: 'FİZ.9.4.4',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'Isıl Denge ve Kalorimetre',
    skill: 'FBAB1 • Bilimsel Gözlem',
    outcome: 'Farklı sıcaklıktaki iki madde ısıca yalıtılmış kalorimetre kabında bir araya getirildiğinde ısı akışının sıcaktan soğuğa doğru gerçekleştiğini ve denge sıcaklığına (T_d) ulaşıldığını analiz eder.',
    context: 'Sıcak metal bloğu veya sıcak suyu soğuk su dolu yalıtımlı kalorimetre kabına bırakarak her iki maddenin sıcaklıklarının üstel olarak ortak bir ısıl denge sıcaklığında buluşmasını gözlemleyin.',
    steps: [
      'Tahmin Et: Farklı maddelerden sıcak bir cisim ile soğuk su karıştırıldığında denge sıcaklığı her zaman iki sıcaklığın tam ortası mı olur?',
      'Gözle: Sıcak maddenin türünü, kütleleri ve başlangıç sıcaklıklarını değiştirip son denge sıcaklığının hangi maddeye daha yakın çıktığını ölç.',
      'Açıkla: Denge sıcaklığını iki başlangıç sıcaklığıyla karşılaştır. Kütle ve madde türü için nasıl bir çıkarım yaparsın?'
    ],
    misconception: 'Farklı maddeler karıştırıldığında denge sıcaklığının her zaman başlangıç sıcaklıklarının tam ortası olacağı sanılır; oysa denge sıcaklığı ısı sığası (kütle ile öz ısı çarpımı) büyük olan maddenin sıcaklığına daha yakındır.',
    boundary: 'Kap yalıtımlıdır. İki numune kendi içinde eş sıcaklıklı kabul edilir ve aralarında sabit 950 W/K ısıl iletkenlik kullanılır. Kap çeperinin ısı sığası ihmal edilir.',
    legend: [
      { color: PALETTE.red, label: 'Sıcak Cisim' },
      { color: PALETTE.blue, label: 'Soğuk Su' },
      { color: PALETTE.emerald, label: 'Denge Sıcaklığı' }
    ],
    controls: [
      { id: 'm1', label: 'Sıcak Cisim Kütlesi', min: 0.5, max: 3.0, step: 0.5, default: 1.0, unit: 'kg' },
      { id: 't1', label: 'Sıcak Başlangıç', min: 50, max: 95, step: 5, default: 85, unit: '°C' },
      { id: 'm2', label: 'Soğuk Su Kütlesi', min: 0.5, max: 3.0, step: 0.5, default: 2.0, unit: 'kg' },
      { id: 't2', label: 'Soğuk Başlangıç', min: 5, max: 40, step: 5, default: 20, unit: '°C' },
      {
        id: 'c1',
        label: 'Sıcak Madde',
        type: 'select',
        default: 4184,
        options: [
          { value: 4184, label: 'Saf Su (4184)' },
          { value: 900, label: 'Alüminyum (900)' },
          { value: 450, label: 'Demir (450)' },
          { value: 385, label: 'Bakır (385)' }
        ]
      }
    ],
    presets: [
      { label: 'Eşit Kütleli Su', values: { m1: 1.5, t1: 80, m2: 1.5, t2: 20, c1: 4184 } },
      { label: 'Demir + Soğuk Su', values: { m1: 1.0, t1: 95, m2: 2.0, t2: 20, c1: 450 } },
      { label: 'Çok Sıcak Su + Az Soğuk', values: { m1: 3.0, t1: 85, m2: 1.0, t2: 15, c1: 4184 } }
    ],
    probe: {
      question: 'Isıca yalıtılmış bir kapta 80 °C’deki 1 kg demir blok (c = 450 J/kg·K), 20 °C’deki 1 kg su (c = 4184 J/kg·K) içine bırakılıyor. Denge sıcaklığı hangi aralıkta olur?',
      options: [
        '80 °C’nin üzerinde',
        'Tam 50 °C',
        '50 °C ile 80 °C arasında (demire yakın)',
        '20 °C ile 50 °C arasında (suya çok yakın)'
      ],
      correct: 3,
      explanation: 'Suyun ısı sığası (m·c) demirin yaklaşık 9,3 katı olduğu için denge sıcaklığı suya çok yakın (~25,8 °C) olur.'
    },
    init(state) {
      state.t = state.t ?? 0;
      state.finished = false;
    },
    onControlChange(state, id) {
      if (id === 'scrub') return;
      state.t = 0;
      state.finished = false;
    },
    update(state) {
      state.finished = state.t >= calorimeter(state).tMax;
    },
    render2D(lab, state) {
      const compact = lab.width - lab.insets.left - lab.insets.right < 465;
      lab.setView(0, compact ? 0.65 : 0.25, 14.5, '', compact ? 10.4 : 9.65);
      lab.drawStudioBay({ mode: 'heat' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const c1 = Number(state.c1) || 4184;
      const { C1, C2, Td, t, curT1, curT2 } = calorimeter(state);
      const dTNow = Math.abs(curT1 - curT2);
      const isWater1 = c1 === 4184;
      const matName1 = c1 === 4184 ? 'Sıcak Su' : (c1 === 900 ? 'Alüminyum' : (c1 === 450 ? 'Demir' : 'Bakır'));

      // Laboratory workbench underneath insulated Dewar calorimeter
      lab.drawLabBench(-2.65, -7.8, 7.8, { thickness: 0.44, ticks: true });

      const vTL = lab.toScreen(-3.55, 1.85);
      const vBR = lab.toScreen(3.55, -2.55);
      const calW = vBR.x - vTL.x;
      const calH = vBR.y - vTL.y;

      ctx.save();
      // Contact shadow on bench
      ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      ctx.beginPath();
      ctx.ellipse((vTL.x + vBR.x) * 0.5, vBR.y + 4, calW * 0.56, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Outer brushed aluminum Dewar casing
      const outerG = ctx.createLinearGradient(vTL.x - 22, 0, vBR.x + 22, 0);
      outerG.addColorStop(0, lab.isDark ? '#1e293b' : '#94a3b8');
      outerG.addColorStop(0.22, lab.isDark ? '#475569' : '#e2e8f0');
      outerG.addColorStop(0.52, lab.isDark ? '#334155' : '#cbd5e1');
      outerG.addColorStop(0.82, lab.isDark ? '#475569' : '#e2e8f0');
      outerG.addColorStop(1, lab.isDark ? '#0f172a' : '#64748b');
      ctx.fillStyle = outerG;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(vTL.x - 22, vTL.y - 4, calW + 44, calH + 14, 14);
      ctx.fill();
      ctx.stroke();

      // Cutaway EPS foam thermal insulation layer with stippled bead texture
      ctx.fillStyle = lab.isDark ? '#27272a' : '#f1f5f9';
      ctx.strokeStyle = lab.isDark ? '#52525b' : '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(vTL.x - 14, vTL.y + 4, calW + 28, calH - 2, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = lab.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(100, 116, 139, 0.20)';
      for (let fy = vTL.y + 12; fy < vBR.y - 6; fy += 14) {
        ctx.beginPath();
        ctx.arc(vTL.x - 7, fy, 2.4, 0, Math.PI * 2);
        ctx.arc(vBR.x + 7, fy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Inner borosilicate glass calorimeter chamber colored dynamically by cold water curT2
      const warmU = clamp((curT2 - 5) / 85, 0, 1);
      const toHex2 = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
      const waterHex = `#${toHex2(lerp(56, 239, warmU))}${toHex2(lerp(189, 108, warmU))}${toHex2(lerp(248, 82, warmU))}`;
      const fillFrac = clamp(0.60 + (state.m2 / 3.0) * 0.24, 0.60, 0.86);
      lab.drawGlassBeaker(0, -2.4, 6.7, 4.15, fillFrac, waterHex);

      // Submerged hot sample: warm liquid mixing vessel if Saf Su, or gleaming metal ingot if Al/Fe/Cu
      const hotU = clamp((curT1 - 5) / 90, 0, 1);
      const hR = Math.round(lerp(56, 239, hotU));
      const hG = Math.round(lerp(189, 68, hotU));
      const hB = Math.round(lerp(248, 68, hotU));
      const sampleCy = -0.95;

      if (isWater1) {
        // Warm water mixing plume / inner glass flask inside calorimeter
        const pPlume = lab.toScreen(0, sampleCy);
        const rPlume = lab.scale * (0.62 + state.m1 * 0.14);
        ctx.save();
        const mixG = ctx.createRadialGradient(pPlume.x, pPlume.y, 1, pPlume.x, pPlume.y, rPlume * 1.35);
        mixG.addColorStop(0, `rgba(${hR}, ${hG}, ${hB}, 0.90)`);
        mixG.addColorStop(0.65, `rgba(${hR}, ${hG}, ${hB}, 0.45)`);
        mixG.addColorStop(1, `rgba(${hR}, ${hG}, ${hB}, 0)`);
        ctx.fillStyle = mixG;
        ctx.beginPath();
        ctx.arc(pPlume.x, pPlume.y, rPlume * 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(pPlume.x, pPlume.y, rPlume * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        const plumeTxt = `m₁ (${fmt(state.m1, 1)} kg)`;
        ctx.font = '700 11px "Inter", system-ui, sans-serif';
        const plW = measureRichText(ctx, plumeTxt, 11, '700', '"Inter", system-ui, sans-serif').width + 10;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.beginPath();
        ctx.roundRect(pPlume.x - plW * 0.5, pPlume.y - 8.5, plW, 17, 5);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawRichCtxText(ctx, plumeTxt, pPlume.x, pPlume.y);
        ctx.restore();
      } else {
        // Metallic ingot scaled slightly by mass m1 with thermal glow aura
        const ingW = clamp(1.45 + state.m1 * 0.35, 1.55, 2.45);
        const ingH = clamp(1.15 + state.m1 * 0.2, 1.2, 1.75);
        const pIng = lab.toScreen(0, sampleCy);
        if (dTNow > 1.0) {
          ctx.save();
          const auraG = ctx.createRadialGradient(pIng.x, pIng.y, 12, pIng.x, pIng.y, 76);
          auraG.addColorStop(0, `rgba(251, 146, 60, ${clamp(dTNow / 75, 0.1, 0.55)})`);
          auraG.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = auraG;
          ctx.beginPath();
          ctx.arc(pIng.x, pIng.y, 76, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        lab.drawBlock(0, sampleCy, ingW, ingH, {
          color: `rgb(${hR}, ${hG}, ${hB})`,
          label: `${matName1} (${fmt(state.m1, 1)} kg)`
        });
      }

      // Keep the schematic heat-transfer rings within the calorimeter cutaway + ısıl denge rozeti
      {
        const pEq = lab.toScreen(0, compact ? 5.28 : 4.78);
        pEq.y = Math.min(pEq.y, lab.toScreen(0, compact ? 4.42 : 4.02).y - 44);
        drawInstrumentPill(ctx, pEq.x, pEq.y, 'Isıl Denge', `T_denge = ${fmt(Td, 1)} °C · T₁=${fmt(curT1, 1)}° · T₂=${fmt(curT2, 1)}°`, {
          accent: dTNow < 1.0 ? PALETTE.emerald : PALETTE.amber,
          dark: lab.isDark,
          align: 'center'
        });
      }
      if (dTNow > 0.6) {
        ctx.save();
        const cp = lab.toScreen(0, sampleCy);
        ctx.beginPath();
        ctx.rect(vTL.x + 2, vTL.y + 2, calW - 4, calH - 4);
        ctx.clip();
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2.2;
        for (let k = 0; k < 3; k++) {
          const rad = 42 + ((t * 34 + k * 26) % 78);
          ctx.globalAlpha = clamp(1 - (rad - 42) / 78, 0, 0.82) * clamp(dTNow / 20, 0.25, 1);
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Machined insulated calorimeter lid + animated brass stirring rod
      const stirOff = Math.sin(t * 4.2) * 0.22;
      const pLidL = lab.toScreen(-3.95, 2.08);
      const pLidR = lab.toScreen(3.95, 1.76);
      const pStirTop = lab.toScreen(2.15, 2.55 + stirOff);
      const pStirBot = lab.toScreen(2.15, -1.75 + stirOff);
      ctx.save();
      // Brass stirrer rod passing through lid grommet into water
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(pStirTop.x, pStirTop.y);
      ctx.lineTo(pStirBot.x, pStirBot.y);
      ctx.stroke();
      // Stirrer ring blade & insulated top knob
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(pStirBot.x, pStirBot.y, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pStirTop.x - 10, pStirTop.y - 6, 20, 10, 4);
      ctx.fill();
      ctx.stroke();

      // Insulated lid slab
      const lidG = ctx.createLinearGradient(0, pLidL.y, 0, pLidR.y);
      lidG.addColorStop(0, lab.isDark ? '#475569' : '#cbd5e1');
      lidG.addColorStop(1, lab.isDark ? '#1e293b' : '#64748b');
      ctx.fillStyle = lidG;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(pLidL.x, pLidL.y, pLidR.x - pLidL.x, pLidR.y - pLidL.y, 6);
      ctx.fill();
      ctx.stroke();

      // Temperature sensor probe leads connecting thermometers cleanly into sample & water
      const drawProbeLead = (fromWx, fromWy, toWx, toWy, col) => {
        const p1 = lab.toScreen(fromWx, fromWy);
        const pMid1 = lab.toScreen(fromWx, 2.38);
        const pMid2 = lab.toScreen(toWx, 2.38);
        const p2 = lab.toScreen(toWx, toWy);
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(pMid1.x, pMid1.y);
        ctx.lineTo(pMid2.x, pMid2.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        // Probe tip bead
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      };
      drawProbeLead(-5.85, 2.0, -0.55, sampleCy + 0.25, PALETTE.red);
      drawProbeLead(5.85, 2.0, 1.45, -1.35, PALETTE.blue);
      ctx.restore();

      // Two photorealistic capillary glass thermometers for T_1(t) and T_2(t)
      lab.drawThermometer(-5.85, -2.15, 4.15, curT1, 0, 100);
      lab.queueLabel(`T₁: ${fmt(curT1, 1)} °C`, -5.85, compact ? -2.72 : 2.55, { color: PALETTE.red });
      lab.drawThermometer(5.85, -2.15, 4.15, curT2, 0, 100);
      lab.queueLabel(`T₂: ${fmt(curT2, 1)} °C`, 5.85, compact ? -2.72 : 2.55, { color: PALETTE.blue });

      // Top Thermal Equilibrium Convergence Scale & Heat-Capacity Weight Bar (cleanly clear above calorimeter lid)
      const barY = compact ? 4.42 : 4.02;
      const pBarL = lab.toScreen(-4.5, barY);
      const pBarR = lab.toScreen(4.5, barY);
      const barW = pBarR.x - pBarL.x;
      ctx.save();
      // Background instrument pill
      ctx.fillStyle = c.pillBg;
      ctx.strokeStyle = c.pillBorder;
      ctx.lineWidth = 1.4;
      lab._roundRect(ctx, pBarL.x - 16, pBarL.y - 26, barW + 32, 54, 10);
      ctx.fill();
      ctx.stroke();

      // Thermal gradient track from T2 (cold blue) to T1 (hot red)
      const trackG = ctx.createLinearGradient(pBarL.x, 0, pBarR.x, 0);
      trackG.addColorStop(0, PALETTE.blue);
      trackG.addColorStop(0.5, PALETTE.amber);
      trackG.addColorStop(1, PALETTE.red);
      ctx.fillStyle = trackG;
      lab._roundRect(ctx, pBarL.x, pBarL.y - 4, barW, 8, 4);
      ctx.fill();

      const tSpan = Math.max(1, state.t1 - state.t2);
      const mapTempX = (tv) => pBarL.x + clamp((tv - state.t2) / tSpan, 0, 1) * barW;
      const xTd = mapTempX(Td);
      const xCur1 = mapTempX(curT1);
      const xCur2 = mapTempX(curT2);

      // Equilibrium T_d target diamond marker
      ctx.fillStyle = PALETTE.emerald;
      ctx.beginPath();
      ctx.moveTo(xTd, pBarL.y - 12);
      ctx.lineTo(xTd + 6, pBarL.y);
      ctx.lineTo(xTd, pBarL.y + 12);
      ctx.lineTo(xTd - 6, pBarL.y);
      ctx.closePath();
      ctx.fill();

      // Live converging markers for curT1 and curT2
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath(); ctx.arc(xCur1, pBarL.y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();

      ctx.fillStyle = PALETTE.blue;
      ctx.beginPath(); ctx.arc(xCur2, pBarL.y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();

      ctx.fillStyle = c.textMuted;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(lab.width < 640 ? `${state.t2} °C` : `${state.t2} °C · ${fmt(C2 / 1000, 1)} kJ/K`, pBarL.x, pBarL.y - 14);
      ctx.textAlign = 'right';
      ctx.fillText(lab.width < 640 ? `${state.t1} °C` : `${state.t1} °C · ${fmt(C1 / 1000, 1)} kJ/K`, pBarR.x, pBarL.y - 14);
      ctx.fillStyle = lab.isDark ? '#34d399' : '#047857';
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, `Denge T_d = ${fmt(Td, 1)} °C`, clamp(xTd, pBarL.x + 48, pBarR.x - 48), pBarL.y + 18);
      ctx.restore();

      const statusText = dTNow < 0.8
        ? `Dengeye yakın · ${fmt(Td, 1)} °C`
        : `${matName1} → Soğuk su`;
      lab.queueLabel(statusText, 0, -3.22, { color: dTNow < 0.8 ? PALETTE.emerald : PALETTE.amber });

      lab.registerHandle(
        'hot_t1',
        -5.85,
        -2.15 + (state.t1 / 100) * 4.15,
        (_wx, wy) => {
          state.t1 = clamp(Math.round((((wy + 2.15) / 4.15) * 100) / 5) * 5, 50, 95);
          state.t = 0;
          state.syncUI?.();
        },
        { radius: 17, color: PALETTE.red, hint: 'T₁ (°C)' }
      );
      lab.registerHandle(
        'cold_t2',
        5.85,
        -2.15 + (state.t2 / 100) * 4.15,
        (_wx, wy) => {
          state.t2 = clamp(Math.round((((wy + 2.15) / 4.15) * 100) / 5) * 5, 5, 40);
          state.t = 0;
          state.syncUI?.();
        },
        { radius: 17, color: PALETTE.blue, hint: 'T₂ (°C)' }
      );
    },
    measure(state) {
      const { Td, t, tMax, temperature, curT1, curT2, qTransfer, C2 } = calorimeter(state);
      return {
        metrics: [
          { label: 'Denge Sıcaklığı', value: fmt(Td, 1), unit: '°C' },
          { label: 'Aktarılan Isı', value: fmt(qTransfer / 1000, 1), unit: 'kJ', energyKind: 'eHeat', joules: qTransfer },
          { label: 'Sıcak Cisim', value: fmt(curT1, 1), unit: '°C' },
          { label: 'Soğuk Su', value: fmt(curT2, 1), unit: '°C' }
        ],
        headers: ['Süre (s)', 'T₁ (°C)', 'T₂ (°C)', 'T_d (°C)', 'Q₁ (kJ)', 'Q₂ (kJ)'],
        row: [fmt(t, 2), fmt(curT1, 1), fmt(curT2, 1), fmt(Td, 1), fmt(-qTransfer / 1000, 2), fmt(C2 * (curT2 - state.t2) / 1000, 2)],
        plot: {
          title: 'Sıcaklık – Zaman Grafiği',
          xLabel: 'Zaman (s)',
          yLabel: 'T (°C)',
          xMin: 0,
          xMax: tMax,
          yMin: Math.max(0, state.t2 - 5),
          yMax: Math.min(105, state.t1 + 5),
          color: PALETTE.red,
          curveFn: (tv) => temperature(state.t1, tv),
          primaryLabel: 'Sıcak numune',
          secondaryLabel: 'Soğuk numune',
          secondaryFn: (tv) => temperature(state.t2, tv),
          secondaryColor: PALETTE.blue,
          point: { x: t, y: curT1 }
        }
      };
    }
  },

  /* =========================================================================
   * 12. FİZ.9.4.5 — Isı Aktarım Yolları: İletim, Konveksiyon ve Işıma
   * ========================================================================= */
  {
    code: 'FİZ.9.4.5',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'Isı Aktarım Yolları',
    skill: 'FBAB2 • Isı Aktarım Yollarını Sınıflandırma (KB2.5)',
    outcome: 'Isı aktarımını, maddesel ortam ve madde hareketi gerektirip gerektirmediğine bakarak iletim, konveksiyon ve ışıma olarak sınıflandırır.',
    context: 'Metal çubukta molekülden moleküle iletimle ısı geçişini, ısınan sıvıda konveksiyon akım halkalarını ve kızgın küreden boşluğa yayılan elektromanyetik ışıma gücünü tek laboratuvarda inceleyin.',
    steps: [
      'Tahmin Et: Boşlukta (örneğin Güneş’ten Dünya’ya) ısı iletim, konveksiyon ve ışıma yollarından hangileriyle taşınabilir?',
      'Gözle: Aktarım yollarını sırayla seç; kaynak sıcaklığı, çubuk malzemesi ve uzunluğunu değiştirerek ısı geçiş mekanizmasını ve hızını gözlemle.',
      'Açıkla: İletim, konveksiyon ve ışıma arasındaki maddesel ortam gereksinimi farkını günlük yaşamdan örneklerle açıkla.'
    ],
    misconception: 'Isının boşlukta (uzayda) iletim veya konveksiyonla yayılabileceği sanılır; oysa boşlukta maddesel ortam bulunmadığından Güneş’ten Dünya’ya ısı yalnızca ışıma (elektromanyetik dalga) yoluyla ulaşır.',
    boundary: 'Çevre 300 K kabul edilir. Çubuk kararlı rejimdedir. Konveksiyon için sabit etkin ısı taşınım katsayısı kullanılır ve akış çizgileri şematiktir. Işıma grafiği 300 K çevreye net ısı aktarımını gösterir.',
    legend: [
      { color: PALETTE.red, label: 'Sıcak / Yükselen Akım' },
      { color: PALETTE.blue, label: 'Soğuk / Alçalan Akım' },
      { color: PALETTE.amber, label: 'Işıma (Boşlukta)' }
    ],
    controls: [
      {
        id: 'modeIdx',
        label: 'Aktarım Yolu',
        type: 'select',
        default: 0,
        options: [
          { value: 0, label: 'İletim (Katı Çubuk)' },
          { value: 1, label: 'Konveksiyon (Akışkan)' },
          { value: 2, label: 'Işıma (Vakum)' }
        ]
      },
      { id: 'tHot', label: 'Sıcak Kaynak', min: 340, max: 1100, step: 20, default: 600, unit: 'K' },
      {
        id: 'kMat',
        label: 'Çubuk Malzemesi',
        type: 'select',
        default: 401,
        visibleWhen: (st) => Math.round(Number(st.modeIdx) || 0) === 0,
        options: [
          { value: 401, label: 'Bakır (401)' },
          { value: 237, label: 'Alüminyum (237)' },
          { value: 80, label: 'Demir (80)' },
          { value: 1, label: 'Cam (1)' }
        ]
      },
      { id: 'length', label: 'Çubuk Uzunluğu', min: 0.2, max: 1.0, step: 0.1, default: 0.5, unit: 'm', visibleWhen: (st) => Math.round(Number(st.modeIdx) || 0) === 0 }
    ],
    presets: [
      { label: 'Bakır İletim', values: { modeIdx: 0, tHot: 600, kMat: 401, length: 0.5 } },
      { label: 'Cam Yalıtım', values: { modeIdx: 0, tHot: 600, kMat: 1, length: 0.5 } },
      { label: 'Konveksiyon', values: { modeIdx: 1, tHot: 500, kMat: 401, length: 0.5 } },
      { label: 'Işıma', values: { modeIdx: 2, tHot: 1000, kMat: 401, length: 0.5 } }
    ],
    probe: {
      question: 'Güneş’ten gelen enerjinin uzay boşluğunu geçerek Dünya’yı ısıtması hangi ısı aktarım yoluyla gerçekleşir?',
      options: ['Işıma (Radyasyon)', 'İletim ve Konveksiyon', 'İletim', 'Konveksiyon'],
      correct: 0,
      explanation: 'İletim ve konveksiyon maddesel ortam gerektirir; ışıma ise elektromanyetik dalgalarla boşlukta da yayılabilir.'
    },
    init(state) {
      state.t = 0;
    },
    update() {},
    render2D(lab, state) {
      lab.setView(0, 0.2, 16);
      lab.drawStudioBay({ mode: 'heat' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const mode = clamp(Math.round(Number(state.modeIdx) || 0), 0, 2);
      const t = state.t || 0;
      const T0 = 300;
      const dT = Math.max(0, state.tHot - T0);

      lab.drawCircuitPanel(-7.85, 3.86, 7.85, -3.27);
      const methods = ['Katıda iletim', 'Sıvıda konveksiyon', 'Boşlukta ışıma'];
      lab.queueLabel(methods[mode], 0, 3.28, { color: c.text, plain: true, bold: true, size: 14 });
      {
        const pMod = lab.toScreen(7.45, 3.28);
        const modeVal = mode === 0 ? `k=${state.kMat} · ΔT=${dT} K` : mode === 1 ? `Konveksiyon · ΔT=${dT} K` : `Vakum Işıma · T=${state.tHot} K`;
        drawInstrumentPill(ctx, pMod.x, pMod.y, 'Mod', modeVal, {
          accent: mode === 0 ? PALETTE.amber : mode === 1 ? PALETTE.cyan : PALETTE.red,
          dark: lab.isDark,
          align: 'right'
        });
      }

      if (mode === 0) {
        const rodHalf = 1.55 + state.length * 2.1;
        const bench = -2.27;
        lab.drawLabBench(bench, -7.2, 7.2, { thickness: 0.24, ticks: true, material: 'steel' });
        const rodTop = lab.toScreen(-rodHalf, 0.83);
        const rodBottom = lab.toScreen(rodHalf, -0.58);
        const w = rodBottom.x - rodTop.x;
        const h = rodBottom.y - rodTop.y;
        const kVal = Number(state.kMat ?? 401);
        const matSpec = kVal >= 350
          ? { name: 'Bakır', tag: 'İyi iletken', baseA: '#c2592c', baseB: '#b46940', baseC: '#9e5d3b', edge: '#7c2d12', sheen: 'rgba(255,216,184,0.34)', thermalSpan: 0.92, fluxScale: 1.0, alpha: 1.0, glass: false }
          : kVal >= 180
            ? { name: 'Alüminyum', tag: 'İletken', baseA: '#b8c4ce', baseB: '#9aaab8', baseC: '#7b8d9d', edge: '#475569', sheen: 'rgba(248,250,252,0.42)', thermalSpan: 0.76, fluxScale: 0.78, alpha: 1.0, glass: false }
            : kVal >= 40
              ? { name: 'Demir', tag: 'Orta iletken', baseA: '#7a828c', baseB: '#5e6773', baseC: '#47505c', edge: '#1e293b', sheen: 'rgba(226,232,240,0.22)', thermalSpan: 0.54, fluxScale: 0.50, alpha: 1.0, glass: false }
              : { name: 'Cam', tag: 'Yalıtkan', baseA: '#a5f3fc', baseB: '#67e8f9', baseC: '#38bdf8', edge: '#0e7490', sheen: 'rgba(240,249,255,0.52)', thermalSpan: 0.24, fluxScale: 0.22, alpha: 0.46, glass: true };
        const hotStrength = clamp(dT / 700, 0.18, 1.0);
        ctx.save();
        // Base material body
        const baseGrad = ctx.createLinearGradient(0, rodTop.y, 0, rodBottom.y);
        baseGrad.addColorStop(0, matSpec.baseA);
        baseGrad.addColorStop(0.5, matSpec.baseB);
        baseGrad.addColorStop(1, matSpec.baseC);
        ctx.globalAlpha = matSpec.alpha;
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.roundRect(rodTop.x, rodTop.y, w, h, 3);
        ctx.fill();

        // Conductivity-dependent thermal diffusion tint overlay
        ctx.globalAlpha = 1;
        const heat = ctx.createLinearGradient(rodTop.x, 0, rodBottom.x, 0);
        const s1 = clamp(matSpec.thermalSpan * 0.42, 0.08, 0.55);
        const s2 = clamp(matSpec.thermalSpan * 0.85, 0.18, 0.88);
        heat.addColorStop(0, `rgba(220, 56, 28, ${(0.82 * hotStrength).toFixed(2)})`);
        heat.addColorStop(s1, `rgba(245, 130, 48, ${(0.56 * hotStrength * matSpec.thermalSpan).toFixed(2)})`);
        heat.addColorStop(s2, `rgba(56, 132, 188, ${(0.34 * (1 - matSpec.thermalSpan * 0.35)).toFixed(2)})`);
        heat.addColorStop(1, `rgba(29, 78, 137, ${matSpec.glass ? 0.28 : 0.62})`);
        ctx.fillStyle = heat;
        ctx.beginPath();
        ctx.roundRect(rodTop.x, rodTop.y, w, h, 3);
        ctx.fill();

        // Top specular sheen & distinct glass diagonal reflections / iron grain
        ctx.fillStyle = matSpec.sheen;
        ctx.beginPath();
        ctx.roundRect(rodTop.x + 2, rodTop.y + 3, Math.max(4, w - 4), Math.max(3, h * 0.2), 2);
        ctx.fill();
        if (matSpec.glass) {
          ctx.strokeStyle = 'rgba(255,255,255,0.48)';
          ctx.lineWidth = 1.6;
          for (let gx = rodTop.x + 14; gx < rodBottom.x - 10; gx += 28) {
            ctx.beginPath();
            ctx.moveTo(gx, rodBottom.y - 4);
            ctx.lineTo(gx + 10, rodTop.y + 4);
            ctx.stroke();
          }
        } else if (kVal >= 40 && kVal < 180) {
          ctx.strokeStyle = 'rgba(15,23,42,0.22)';
          ctx.lineWidth = 1;
          for (let gy = rodTop.y + 8; gy < rodBottom.y - 5; gy += 6) {
            ctx.beginPath();
            ctx.moveTo(rodTop.x + 4, gy);
            ctx.lineTo(rodBottom.x - 4, gy);
            ctx.stroke();
          }
        }

        ctx.strokeStyle = matSpec.edge;
        ctx.lineWidth = matSpec.glass ? 1.8 : 1.3;
        ctx.beginPath();
        ctx.roundRect(rodTop.x, rodTop.y, w, h, 3);
        ctx.stroke();
        ctx.restore();

        for (const side of [-1, 1]) {
          const hot = side < 0;
          const x = side * (rodHalf + 1.0);
          const shell = hot ? '#9d4b35' : '#34607e';
          const clampColor = hot ? '#d78c55' : '#79abc5';
          lab.drawBlock(x, bench + 0.12, 2.15, 0.24, { color: '#40596a' });
          lab.drawBlock(x - side * 0.56, -1.55, 0.27, 1.23, { color: '#68838d' });
          lab.drawBlock(x + side * 0.56, -1.55, 0.27, 1.23, { color: '#68838d' });
          lab.drawBlock(x, 0.08, 2.06, 2.18, { color: shell });
          lab.drawBlock(x - side * 0.78, 0.11, 0.24, 1.84, { color: clampColor });
          const scaleMark = lab.toScreen(x + side * 0.18, -0.45);
          ctx.save();
          ctx.strokeStyle = hot ? '#f0ac79' : '#a9d4e5';
          ctx.lineWidth = 1.1;
          for (let slot = 0; slot < 3; slot++) {
            const y = scaleMark.y + slot * clamp(lab.scale * 0.11, 1.5, 6);
            const length = lab.scale * 0.38;
            ctx.beginPath();
            ctx.moveTo(scaleMark.x - length, y);
            ctx.lineTo(scaleMark.x + length, y);
            ctx.stroke();
          }
          ctx.restore();
          lab.queueLabel(hot ? 'Isıtıcı' : 'Soğutucu', x, 1.58, { color: c.text, plain: true, bold: true });
          lab.queueLabel(hot ? `${state.tHot} K` : '300 K', x, 0.48, { color: hot ? '#af5033' : '#256486' });
        }

        const count = 13;
        const vibFreq = 8 + matSpec.fluxScale * 14;
        ctx.save();
        ctx.fillStyle = matSpec.glass ? '#e0f2fe' : '#fff4df';
        ctx.globalAlpha = matSpec.glass ? 0.62 : 0.85;
        for (let i = 0; i < count; i++) {
          const u = (i + 0.5) / count;
          const decay = Math.pow(1 - u * 0.82, matSpec.glass ? 2.6 : 0.75 + (1 - matSpec.thermalSpan));
          const amp = decay * clamp(dT / 800, 0.15, 1.0) * (0.07 + 0.10 * matSpec.fluxScale);
          const px = lerp(-rodHalf, rodHalf, u) + Math.sin(t * vibFreq + i * 1.3) * amp;
          const py = 0.14 + Math.cos(t * (vibFreq * 0.84) + i * 1.9) * amp;
          const atom = lab.toScreen(px, py);
          ctx.beginPath();
          ctx.arc(atom.x, atom.y, clamp(lab.scale * (matSpec.glass ? 0.052 : 0.064), 1.2, 4.0), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        const sampleXs = [-rodHalf * 0.52, 0, rodHalf * 0.52];
        for (const [i, x] of sampleXs.entries()) {
          const fraction = (x + rodHalf) / (2 * rodHalf);
          const value = state.tHot - fraction * dT;
          const sensorY = i === 1 ? 2.29 : 1.57;
          lab.drawCord(x, 0.80, x, sensorY - 0.28, lab.isDark ? '#aac3ca' : '#516e7d');
          lab.drawCircuitTerminal(x, 0.87, '#5895a6');
          lab.queueLabel(`${fmt(value, 0)} K`, x, sensorY, { color: c.text, bold: true });
        }
        const arrowFracs = matSpec.fluxScale >= 0.75 ? [0.18, 0.40, 0.60, 0.82] : matSpec.fluxScale >= 0.45 ? [0.24, 0.50, 0.76] : [0.35, 0.65];
        const arrowLen = 0.26 + 0.58 * matSpec.fluxScale * hotStrength;
        const arrowColor = matSpec.glass ? PALETTE.cyan : PALETTE.amber;
        for (const fraction of arrowFracs) {
          const x = lerp(-rodHalf, rodHalf, fraction);
          lab.drawVector(x - arrowLen * 0.5, -1.16, arrowLen, 0, { color: arrowColor });
        }
        lab.queueLabel(`${matSpec.name} (k = ${fmt(kVal, 0)} W/m·K · ${matSpec.tag})`, 0, -1.78, { color: c.text, bold: true, size: 11.5 });
      } else if (mode === 1) {
        // Laboratory bench + Borosilicate glass convection beaker
        lab.drawLabBench(-2.48, -7.2, 7.2, { thickness: 0.27, material: 'steel' });
        lab.drawGlassBeaker(0, -2.0, 8.0, 4.5, 0.88, '#06b6d4');

        ctx.save();
        lab.drawBlock(0, -2.16, 2.92, 0.57, { color: '#40596a' });
        lab.drawCircuitTerminal(0.85, -2.25, '#d7975f');
        lab.drawCircuitTerminal(-0.85, -2.25, '#d7975f');

        // Heater centered under the beaker.
        const hL = lab.toScreen(-1.3, -2.0);
        const hR = lab.toScreen(1.3, -2.12);
        ctx.fillStyle = PALETTE.red;
        ctx.fillRect(hL.x, hL.y, hR.x - hL.x, hR.y - hL.y);

        // Animated convection tracer parcels (left CCW, right CW)
        const speed = 0.7 + (dT / 800) * 1.4;
        for (const side of [-1, 1]) {
          const center = lab.toScreen(side * 1.85, 0.1);
          ctx.strokeStyle = 'rgba(207,241,250,.5)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.ellipse(center.x, center.y, 1.35 * lab.scale, 1.45 * lab.scale, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          lab.drawVector(side * 0.5, -0.45, 0, 0.87, { color: PALETTE.red });
          lab.drawVector(side * 3.2, 0.48, 0, -0.87, { color: PALETTE.blue });
        }
        for (let side of [-1, 1]) {
          for (let k = 0; k < 10; k++) {
            const ang = (t * speed + (k * Math.PI * 2) / 10) % (Math.PI * 2);
            const wx = side * (1.85 - 1.35 * Math.cos(ang));
            const wy = 0.1 + 1.45 * Math.sin(ang);
            const sp = lab.toScreen(wx, wy);
            const isRising = Math.cos(ang) > 0;
            ctx.fillStyle = isRising ? PALETTE.red : PALETTE.blue;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, clamp(lab.scale * 0.13, 2.7, 6), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        lab.queueLabel('Yükselen akış', 0, 2.66, { color: PALETTE.red });
        lab.queueLabel('Alçalan akış', 3.25, 2.66, { color: PALETTE.blue });
      } else {
        // Vacuum bell jar studio apparatus showing infrared electromagnetic radiation across empty space
        lab.drawLabBench(-2.64, -7.2, 7.2, { thickness: 0.26, material: 'steel' });
        lab.drawBlock(-0.2, -2.44, 10.18, 0.32, { color: '#40596a' });
        lab.drawBlock(4.92, -2.22, 0.48, 0.26, { color: '#68838d' });
        lab.drawCord(5.05, -2.20, 5.60, -2.20, '#68838d');
        lab.drawCircuitTerminal(5.60, -2.20, '#447b91');
        const cp = lab.toScreen(-1.4, 0.1);
        const glowU = (state.tHot - 340) / 760;
        ctx.save();
        // Vacuum glass bell jar dome on bench
        const jarL = lab.toScreen(-5.0, -2.35);
        const jarR = lab.toScreen(4.6, -2.35);
        const jarTop = lab.toScreen(-0.2, 3.0);
        const jarGrad = ctx.createLinearGradient(jarL.x, jarTop.y, jarR.x, jarL.y);
        jarGrad.addColorStop(0, 'rgba(148, 163, 184, 0.12)');
        jarGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.05)');
        jarGrad.addColorStop(1, 'rgba(148, 163, 184, 0.14)');
        ctx.fillStyle = jarGrad;
        ctx.strokeStyle = lab.isDark ? '#809fae' : '#688b9a';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(jarL.x, jarL.y);
        ctx.lineTo(jarL.x, jarTop.y + 1.52 * lab.scale);
        ctx.quadraticCurveTo((jarL.x + jarR.x) * 0.5, jarTop.y - 0.82 * lab.scale, jarR.x, jarTop.y + 1.52 * lab.scale);
        ctx.lineTo(jarR.x, jarR.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Expanding electromagnetic radiation wave rings inside vacuum
        ctx.save();
        ctx.clip();
        for (let k = 0; k < 5; k++) {
          const rWorld = 0.76 + ((t * 1.64 + k * 0.64) % 3.2);
          const rad = rWorld * lab.scale;
          ctx.strokeStyle = glowU > 0.5 ? PALETTE.amber : PALETTE.red;
          ctx.lineWidth = 2.4;
          ctx.globalAlpha = clamp(1 - (rWorld - 0.76) / 3.2, 0, 0.86);
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        ctx.restore();

        // Hot glowing sphere mounted on insulated stand
        const standB = lab.toScreen(-1.4, -2.35);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y + 0.6 * lab.scale);
        ctx.lineTo(standB.x, standB.y);
        ctx.stroke();

        ctx.restore();
        lab.drawMechanicsBody(-1.4, 0.1, 0.7, { color: state.tHot >= 750 ? '#ed8c46' : '#bd6046' });
        lab.queueLabel('Vakum', 1.85, 2.16, { color: PALETTE.cyan });
        lab.queueLabel(`Kaynak · ${state.tHot} K`, -1.4, -2.95, { color: c.text });
      }

      const srcX = state.modeIdx === 0 ? -4.3 : (state.modeIdx === 1 ? 0 : -1.4);
      const srcY = state.modeIdx === 1 ? -2.25 : 0.1;
      lab.registerScrubHandle(
        'source_temp',
        srcX,
        srcY,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.tHot;
          state.tHot = clamp(Math.round((base - dyPx * 3.5) / 20) * 20, 340, 1100);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.red, axis: 'y', hint: '↕ Sıcaklık T (K)', getValue: () => state.tHot }
      );
      if (Number(state.modeIdx) === 0) {
        lab.registerScrubHandle(
          'rod_length',
          1.6,
          0.1,
          (dxPx, _dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : state.length;
            state.length = clamp(Math.round((base + dxPx / 180) * 10) / 10, 0.2, 1.0);
            state.syncUI?.();
          },
          { radius: 20, color: PALETTE.amber, axis: 'x', hint: '⇄ Çubuk boyu L', getValue: () => state.length }
        );
      }
    },
    measure(state) {
      const mode = clamp(Math.round(Number(state.modeIdx) || 0), 0, 2);
      const mechanism = ['İletim', 'Konveksiyon', 'Işıma'][mode];
      const color = [PALETTE.red, PALETTE.cyan, PALETTE.amber][mode];
      const k = Number(state.kMat);
      const powers = heatTransferPowers(state.tHot, k, state.length);
      const curveFn = temperature => heatTransferPowers(temperature, k, state.length)[mode];
      const delta = state.tHot - 300;
      return {
        metrics: [
          { label: 'Aktarım Yolu', value: mechanism, unit: '' },
          { label: 'Maddesel Ortam', value: ['Gerekir', 'Akışkan gerekir', 'Gerekmez'][mode], unit: '' },
          { label: 'Maddenin Toplu Hareketi', value: ['Gerekmez', 'Var', 'Gerekmez'][mode], unit: '' },
          { label: 'Net Aktarım Gücü', value: fmt(powers[mode], 1), unit: 'W' },
          { label: 'Sıcaklık Farkı', value: fmt(delta, 0), unit: 'K' }
        ],
        headers: ['Yol', 'Tₛ (K)', 'ΔT (K)', 'Net Aktarım Gücü (W)'],
        row: [mechanism, fmt(state.tHot, 0), fmt(delta, 0), fmt(powers[mode], 1)],
        plot: {
          title: `${mechanism} Gücü – Sıcaklık`,
          xLabel: 'Kaynak sıcaklığı (K)',
          yLabel: 'Net aktarım gücü (W)',
          xMin: 300,
          xMax: 1100,
          yMin: 0,
          yMax: Math.max(10, Math.ceil(1.1 * curveFn(1100))),
          color,
          curveFn,
          point: { x: state.tHot, y: powers[mode] }
        }
      };
    }
  }
];
