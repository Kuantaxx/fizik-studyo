import { drawBranchExample } from './branch_examples.js';
import { FUNDAMENTAL_FORCES_SIM } from './fundamental_forces.js';
/**
 * 9. Sınıf Fizik — Eksik MEB TYMM Simülasyonları (12 Modül)
 * TYMM: FİZ.9.1.2, FİZ.9.1.3, FİZ.9.1.4, FİZ.9.2.1, FİZ.9.2.5, FİZ.9.2.7,
 *       FİZ.9.3.3, FİZ.9.3.6, FİZ.9.4.2, FİZ.9.4.3, FİZ.9.4.4, FİZ.9.4.5
 */
import { CONST, clamp, lerp, deg2rad, fmt, sci, solveWaterPhase, calorimeter } from '../../core/math.js';
import { PALETTE, drawRichText, drawRichCtxText, measureRichText } from '../../core/canvas2d.js';
import { addBench, addInstrumentDisplay, customMat, pbrMat } from '../../core/rigs3d_helpers.js';
import { drawSkyBackdrop, drawGlassVessel, drawThermalSource, drawMicroLens, drawFlowStreamlines, drawInstrumentPill } from './g9_visual_kit.js';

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
  ctx.fillStyle = active
    ? (isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.92)')
    : (isDark ? 'rgba(15, 23, 42, 0.45)' : 'rgba(241, 245, 249, 0.7)');
  ctx.strokeStyle = color;
  ctx.lineWidth = active ? 1.6 : 1.0;
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y - h * 0.5, w, h, 11);
  ctx.fill();
  ctx.stroke();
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
  ctx.fillStyle = passed
    ? (isDark ? 'rgba(6, 78, 59, 0.86)' : 'rgba(236, 253, 245, 0.94)')
    : (isDark ? 'rgba(69, 26, 3, 0.86)' : 'rgba(255, 251, 235, 0.94)');
  ctx.strokeStyle = passed ? PALETTE.emerald : PALETTE.amber;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y - h * 0.5, w, h, 8);
  ctx.fill();
  ctx.stroke();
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
   * 1. FİZ.9.1.2 — Fiziğin 8 Alt Dalı: Teknolojik Cihazları İncele
   * ========================================================================= */
  {
    code: 'FİZ.9.1.2',
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    title: 'Fiziğin Alt Dalları',
    skill: 'FBAB2 • Sınıflandırma',
    outcome: 'Fizik biliminin 8 alt dalını (Mekanik, Termodinamik, Elektromanyetizma, Optik, Katı Hâl Fiziği, Atom Fiziği, Nükleer Fizik, Yüksek Enerji ve Plazma Fiziği) niteliklerine göre ayrıştırıp gruplandırarak sınıflandırabilme.',
    context: 'Bilim müzesinde etiketler karıştı. Raylara değmeden giden tren ile akımın saptırdığı pusula iğnesi aynı bölüme mi ait? Gördüğün nesneye değil, açıklamak istediğin olaya odaklan.',
    study(state) {
      const groups = new Map();
      for (const i of state.solvedExamples || []) {
        const ex = EXAMPLES_912[i];
        if (!groups.has(ex.branch)) groups.set(ex.branch, []);
        groups.get(ex.branch).push(ex.label);
      }
      const paired = [...groups.values()].some(items => items.length >= 2);
      return {
        title: 'Müzenin karışan etiketleri',
        nextScreen: 'classify',
        reading: state.activeScreen === 'classify' ? EXAMPLES_912[state.exampleIdx].clue : '',
        records: [...groups].map(([i, items]) => BRANCHES_912[i].name + ' · ' + items.join(' / ')),
        missing: !paired ? 'Aynı dala giren iki olayı bul. Hem nitelik hem dal doğru olmalı. İlk deneme için 1 ve 12’yi karşılaştır.'
          : groups.size < 2 ? 'Şimdi farklı bir dala ait bir olay bul.' : '',
        prompts: ['İki olayı hangi ortak özellik birleştiriyor? Üçüncü olayı neden ayrı grupladın?'],
        review: 'Etiketleri silsen de gerekçenden hangi olayı nereye koyduğun anlaşılır mı?'
      };
    },
    screens: [
      { id: 'classify', label: '1. Olayları Grupla' },
      { id: 'explore', label: '2. 8 Alt Dalı Keşfet' }
    ],
    steps: [
      'Trenin havada kalması ve pusulanın sapması için birer açıklama öner.',
      '1 ve 12. olayları incele. Her biri için önce niteliği, sonra ilgili dalı seç. Bir başka dal için üçüncü bir örnek bul.',
      'Müze etiketlerini gerekçelendir. İstersen 16 olayın tümünü sekiz gruba ayır ve Keşfet sekmesinde karşılaştır.'
    ],
    misconception: 'Atom fiziği ile nükleer fizik (ve MR ile PET) sık karıştırılır: lazer ve molekül dizilimi elektron geçişlerine dayandığı için Atom Fiziği; çekirdek ışıması kullanan PET ise Nükleer Fizik alanıdır (MR güçlü manyetik alanla çalışır, Elektromanyetizma).',
    boundary: 'Kapsam MEB TYMM’deki 8 alt dalla sınırlıdır; düzenekler 9. sınıf düzeyinde nitel çalışma ilkelerini gösterir, yapay sayısal performans eğrisi üretilmez.',
    sources: [
      { label: 'MEB TYMM — 9. Sınıf Fizik 1. Ünite (FİZ.9.1.2)', url: MEB_TYMM_U91_URL }
    ],
    legend: [
      { color: PALETTE.emerald, label: 'Mekanik / Optik' },
      { color: PALETTE.blue, label: 'Elektromanyetizma / Katı Hâl' },
      { color: PALETTE.amber, label: 'Termodinamik / Atom / Nükleer / Plazma' }
    ],
    controls: [
      {
        id: 'exampleIdx',
        label: 'İncelenecek Olay (16 Örnek)',
        type: 'select',
        default: 0,
        visibleWhen: (st) => (st.activeScreen || 'classify') === 'classify',
        options: EXAMPLES_912.map((ex, idx) => ({ value: idx, label: ex.label }))
      },
      {
        id: 'guessTrait',
        label: '1. Ayırt Edici Nitelik',
        type: 'select',
        default: -1,
        visibleWhen: (st) => (st.activeScreen || 'classify') === 'classify',
        options: [
          { value: -1, label: 'Ayırt edici niteliği seç...' },
          ...[3, 6, 0, 7, 1, 4, 2, 5].map(i => ({ value: i, label: BRANCHES_912[i].trait }))
        ]
      },
      {
        id: 'guessBranch',
        label: '2. Fizik Alt Dalı',
        type: 'select',
        default: -1,
        visibleWhen: (st) => (st.activeScreen || 'classify') === 'classify',
        options: [
          { value: -1, label: 'Alt dal etiketi seç...' },
          ...BRANCHES_912.map((b, idx) => ({ value: idx, label: b.name }))
        ]
      },
      {
        id: 'branch',
        label: 'Fizik Alt Dalı (8 Dal)',
        type: 'select',
        default: 0,
        visibleWhen: (st) => st.activeScreen === 'explore',
        options: BRANCHES_912.map((b, idx) => ({ value: idx, label: `${b.name} · ${b.device}` }))
      },
      {
        id: 'powerPct',
        label: 'Görsel Hız / Yoğunluk',
        min: 20,
        max: 100,
        step: 10,
        default: 60,
        unit: '%',
        visibleWhen: (st) => st.activeScreen === 'explore'
      }
    ],
    presets: [
      { label: 'Sınıflandır · Olay 1', values: { exampleIdx: 0, guessTrait: -1, guessBranch: -1, branch: 2 } },
      { label: 'Atom mu Nükleer mi? · Olay 5', values: { exampleIdx: 4, guessTrait: -1, guessBranch: -1, branch: 5 } },
      { label: 'Atom mu Nükleer mi? · Olay 7', values: { exampleIdx: 6, guessTrait: -1, guessBranch: -1, branch: 6 } },
      { label: 'Kristal Yapı · Olay 6', values: { exampleIdx: 5, guessTrait: -1, guessBranch: -1, branch: 4 } }
    ],
    probe: {
      question: 'Aşağıdaki eşleştirmelerden hangisi fiziğin alt dallarını doğru biçimde ayırt eder?',
      options: [
        'Lazer: Nükleer Fizik · PET tarama: Atom Fiziği',
        'Lazer: Atom Fiziği · PET tarama: Nükleer Fizik',
        'LED mikroçip: Mekanik · Fiber optik: Termodinamik',
        'Kutup ışıkları: Optik · Vakumlu termos: Katı Hâl Fiziği'
      ],
      correct: 1,
      explanation: 'Lazer elektron enerji geçişlerine dayandığı için Atom Fiziğinin; PET tarama çekirdek kaynaklı ışımaları algıladığı için Nükleer Fiziğin alanıdır.'
    },
    init(state) {
      state.phase = 0;
      if (!(state.solvedExamples instanceof Set)) state.solvedExamples = new Set();
      const ex = EXAMPLES_912[clamp(Math.round(Number(state.exampleIdx ?? 0)), 0, EXAMPLES_912.length - 1)];
      if ((state.activeScreen || 'classify') === 'classify') {
        state.branch = ex.branch;
      }
    },
    onControlChange(state, id) {
      if (!(state.solvedExamples instanceof Set)) state.solvedExamples = new Set();
      const exIdx = clamp(Math.round(Number(state.exampleIdx ?? 0)), 0, EXAMPLES_912.length - 1);
      const ex = EXAMPLES_912[exIdx];
      if (id === 'exampleIdx') {
        state.branch = ex.branch;
        state.guessTrait = -1;
        state.guessBranch = -1;
      } else if (id === 'guessTrait' || id === 'guessBranch') {
        if (Number(state.guessBranch) === ex.branch && Number(state.guessTrait) === ex.branch) {
          state.solvedExamples.add(exIdx);
        }
      }
    },
    update(state, dt) {
      state.phase = (state.phase || 0) + dt;
    },
    render2D(lab, state) {
      lab.setView(0, 0.2, 16);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const isClassify = (state.activeScreen || 'classify') === 'classify';
      const exIdx = clamp(Math.round(Number(state.exampleIdx ?? 0)), 0, EXAMPLES_912.length - 1);
      const ex = EXAMPLES_912[exIdx];
      const bIdx = isClassify ? ex.branch : clamp(Math.round(Number(state.branch ?? 0)), 0, 7);
      if (isClassify) state.branch = ex.branch;
      const info = BRANCHES_912[bIdx];
      const t = state.phase || 0;
      const pFrac = isClassify ? 0.65 : clamp(Number(state.powerPct ?? 60) / 100, 0.2, 1.0);
      const visualTemp = lerp(54, 92, pFrac);

      lab.drawLabBench(-2.95, -7.8, 7.8, { thickness: 0.42, ticks: true });

      if (isClassify && ex.isSecondary) {
        drawBranchExample(lab, bIdx, t);
      } else if (bIdx === 0) {
        const bayTL = lab.toScreen(-7.7, 3.7);
        const bayBR = lab.toScreen(7.7, -2.95);
        drawSkyBackdrop(ctx, bayTL.x, bayTL.y, bayBR.x - bayTL.x, bayBR.y - bayTL.y, {
          mode: 'coast',
          t,
          dark: lab.isDark,
          horizonFrac: 0.78
        });
        const sway = Math.sin(t * (2 + pFrac * 3)) * (0.08 + pFrac * 0.28);
        const pL = lab.toScreen(-5.8, -0.75);
        const pR = lab.toScreen(4.2, -0.75);
        const pTL = lab.toScreen(-3.6, 2.35);
        const pTR = lab.toScreen(2.0, 2.35);
        const benchScreenY = lab.toScreen(0, -2.95).y;
        const midX = (pL.x + pR.x) * 0.5;
        const deckY = pL.y + sway * lab.scale;
        ctx.save();
        // Water strait below bridge
        const pWater = lab.toScreen(-7.6, -2.1);
        ctx.fillStyle = lab.isDark ? 'rgba(14, 116, 144, 0.45)' : 'rgba(56, 189, 248, 0.36)';
        ctx.fillRect(bayTL.x, pWater.y, bayBR.x - bayTL.x, benchScreenY - pWater.y);

        [pTL.x, pTR.x].forEach((tx) => {
          ctx.fillStyle = '#475569';
          ctx.fillRect(tx - 9, pTL.y, 18, benchScreenY - pTL.y);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(tx - 9, pTL.y, 18, benchScreenY - pTL.y);
          // Cross-bracing on bridge pylon
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
          ctx.beginPath();
          ctx.moveTo(tx - 7, pTL.y + 12);
          ctx.lineTo(tx + 7, pTL.y + 44);
          ctx.moveTo(tx + 7, pTL.y + 12);
          ctx.lineTo(tx - 7, pTL.y + 44);
          ctx.stroke();
        });
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pTL.x, pTL.y);
        ctx.quadraticCurveTo(midX, deckY - 12, pTR.x, pTR.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
        ctx.lineWidth = 1.3;
        for (let i = 1; i <= 7; i++) {
          const u = i / 8;
          const cx = lerp(pTL.x, pTR.x, u);
          const cyCab = (1 - u) * (1 - u) * pTL.y + 2 * (1 - u) * u * (deckY - 12) + u * u * pTR.y;
          const sDeck = (cx - pL.x) / (pR.x - pL.x);
          const cyDeck = (1 - sDeck) * (1 - sDeck) * pL.y + 2 * (1 - sDeck) * sDeck * deckY + sDeck * sDeck * pR.y;
          ctx.beginPath();
          ctx.moveTo(cx, cyCab);
          ctx.lineTo(cx, cyDeck);
          ctx.stroke();
        }
        ctx.strokeStyle = lab.isDark ? '#e2e8f0' : '#334155';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.quadraticCurveTo(midX, deckY, pR.x, pR.y);
        ctx.stroke();
        ctx.restore();
        const uCar = (t * 0.25) % 1;
        const carX = lerp(-5.2, 3.6, uCar);
        const sCar = (carX - (-5.8)) / (4.2 - (-5.8));
        const carY = -0.75 - sway * 2 * sCar * (1 - sCar) + 0.04;
        lab.drawCart(carX, carY, 1.05, 0.42, { style: 'road', color: PALETTE.emerald, wheelAngle: t * 4 });
        lab.drawVector(-2.7, 1.35, -0.75, 0.85, { color: PALETTE.amber, label: 'T_1' });
        lab.drawVector(1.1, 1.35, 0.75, 0.85, { color: PALETTE.amber, label: 'T_2' });
        lab.drawVector(carX, carY, 0, -0.85, { color: PALETTE.red, label: 'G' });
      } else if (bIdx === 1) {
        const oTL = lab.toScreen(-3.4, 2.35);
        const oBR = lab.toScreen(1.4, -2.95);
        const iTL = lab.toScreen(-2.6, 1.65);
        const iBR = lab.toScreen(0.6, -2.45);
        ctx.save();
        const shG = ctx.createLinearGradient(oTL.x, 0, oBR.x, 0);
        shG.addColorStop(0, '#334155');
        shG.addColorStop(0.5, '#64748b');
        shG.addColorStop(1, '#1e293b');
        ctx.fillStyle = shG;
        ctx.beginPath();
        ctx.roundRect(oTL.x, oTL.y, oBR.x - oTL.x, oBR.y - oTL.y, 18);
        ctx.fill();
        // Cork/insulated screw cap
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect((oTL.x + oBR.x) * 0.5 - 42, oTL.y - 14, 84, 22, 6);
        ctx.fill();
        // Evacuated silvered vacuum gap
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.roundRect(oTL.x + 12, oTL.y + 16, (oBR.x - oTL.x) - 24, (oBR.y - oTL.y) - 28, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(iTL.x - 4, iTL.y - 4, (iBR.x - iTL.x) + 8, (iBR.y - iTL.y) + 8);

        // Hot liquid + rising convective shimmer
        const liqG = ctx.createLinearGradient(0, iTL.y, 0, iBR.y);
        liqG.addColorStop(0, '#fb923c');
        liqG.addColorStop(1, '#b91c1c');
        ctx.fillStyle = liqG;
        ctx.beginPath();
        ctx.roundRect(iTL.x, iTL.y + 20, iBR.x - iTL.x, iBR.y - iTL.y - 20, 8);
        ctx.fill();
        for (let k = 0; k < 14; k++) {
          const mx = lerp(iTL.x + 14, iBR.x - 14, (Math.sin(t * (2 + pFrac * 4) + k * 1.9) + 1) * 0.5);
          const my = lerp(iTL.y + 34, iBR.y - 14, (Math.cos(t * (1.8 + pFrac * 3.6) + k * 2.3) + 1) * 0.5);
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        // Reflective IR arrows bouncing back off silver wall
        for (const side of [-1, 1]) {
          const rx = side < 0 ? iTL.x - 12 : iBR.x + 12;
          const ry = (iTL.y + iBR.y) * 0.5;
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(rx - side * 8, ry - 12);
          ctx.lineTo(rx, ry);
          ctx.lineTo(rx - side * 8, ry + 12);
          ctx.stroke();
        }
        ctx.restore();
        lab.drawThermometer(-4.5, -2.3, 4.2, visualTemp, 0, 100);
        lab.queueLabel('Vakum Boşluğu + Gümüş Yansıtıcı', -1.0, 2.85, { color: PALETTE.orange });
      } else if (bIdx === 2) {
        const railY = -1.39;
        const railLeft = -6.75;
        const railRight = 5.65;
        const levH = 0.25 + pFrac * 0.35 + Math.sin(t * 5) * 0.04;
        const trainX = -4.25 + (t * (1.8 + pFrac * 5.2)) % 7.45;
        const bodyBottom = railY + levH;
        const railEnd = lab.toScreen(railRight, railY - 0.5);
        const railStart = lab.toScreen(railLeft, railY);

        for (const x of [-5.55, -2.10, 1.35, 4.8]) {
          lab.drawBlock(x, -2.42, 0.38, 1.06, { color: '#526975' });
          lab.drawBlock(x, -2.85, 0.94, 0.19, { color: '#2f4e5e' });
        }
        ctx.save();
        const rails = ctx.createLinearGradient(railStart.x, railStart.y, railStart.x, railEnd.y);
        rails.addColorStop(0, '#b2c3cb');
        rails.addColorStop(0.22, '#607c8c');
        rails.addColorStop(1, '#233f51');
        ctx.fillStyle = rails;
        ctx.strokeStyle = '#284355';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.roundRect(railStart.x, railStart.y, railEnd.x - railStart.x, railEnd.y - railStart.y, 2);
        ctx.fill();
        ctx.stroke();

        for (let segment = 0; segment < 11; segment++) {
          const mid = lerp(railLeft + 0.57, railRight - 0.57, segment / 10);
          const left = lab.toScreen(mid - 0.40, railY - 0.10);
          const right = lab.toScreen(mid + 0.40, railY - 0.36);
          const energized = Math.abs(mid - trainX) < 2;
          ctx.fillStyle = energized ? '#28bad3' : '#47788d';
          ctx.fillRect(left.x, left.y, right.x - left.x, right.y - left.y);
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 8px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(segment % 2 === 0 ? 'N' : 'S', (left.x + right.x) * 0.5, (left.y + right.y) * 0.5 + 3);
        }

        for (const offset of [-1.23, 0, 1.23]) {
          const bottom = lab.toScreen(trainX + offset, railY + 0.035);
          const top = lab.toScreen(trainX + offset, bodyBottom);
          const curve = 0.34 * lab.scale;
          ctx.strokeStyle = lab.isDark ? '#72d5e9' : '#237f9d';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bottom.x, bottom.y);
          ctx.bezierCurveTo(bottom.x + curve, bottom.y, top.x + curve, top.y, top.x, top.y);
          ctx.stroke();
        }

        const toTrain = (x, y) => lab.toScreen(trainX + x, bodyBottom + y);
        const rear = toTrain(-1.87, 0.13);
        const roof = toTrain(-1.35, 1.0);
        const roofEnd = toTrain(0.91, 1.0);
        const nose = toTrain(1.93, 0.19);
        const tip = toTrain(2.04, 0.13);
        const bottom = toTrain(1.66, 0.07);
        const shell = ctx.createLinearGradient(rear.x, roof.y, rear.x, rear.y);
        shell.addColorStop(0, '#effcff');
        shell.addColorStop(0.54, '#90d3e8');
        shell.addColorStop(0.59, '#34798e');
        shell.addColorStop(1, '#214f6a');
        ctx.fillStyle = shell;
        ctx.strokeStyle = '#27495b';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(rear.x, rear.y);
        ctx.quadraticCurveTo(rear.x, roof.y, roof.x, roof.y);
        ctx.lineTo(roofEnd.x, roofEnd.y);
        ctx.quadraticCurveTo(nose.x - lab.scale * 0.28, roofEnd.y, tip.x, tip.y);
        ctx.lineTo(bottom.x, bottom.y);
        ctx.lineTo(rear.x, bottom.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        for (const offset of [-1.40, -0.72, -0.04, 0.64]) {
          const a = toTrain(offset, 0.81);
          const b = toTrain(offset + 0.48, 0.57);
          ctx.fillStyle = '#244f65';
          ctx.beginPath();
          ctx.roundRect(a.x, a.y, b.x - a.x, b.y - a.y, 1.5);
          ctx.fill();
        }
        const lamp = toTrain(1.57, 0.30);
        ctx.fillStyle = '#fff1a9';
        ctx.beginPath();
        ctx.arc(lamp.x, lamp.y, clamp(lab.scale * 0.075, 1.2, 3.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        lab.drawVector(trainX, bodyBottom - 0.1, 0, 0.72, { color: PALETTE.cyan, label: 'F_m' });
        lab.queueLabel(isClassify ? 'Kaldırma rayı' : 'Manyetik ray', 0, -2.16, { color: c.text, plain: true });
        lab.queueLabel('Kaldırma boşluğu', 3.72, railY + 0.72, { color: PALETTE.blue });
      } else if (bIdx === 3) {
        const pL = lab.toScreen(-5.4, 0.2);
        const pR = lab.toScreen(3.4, 0.2);
        ctx.save();
        // Outer protective cladding boundary + brighter optical core
        ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.18)' : 'rgba(2, 132, 199, 0.14)';
        ctx.lineWidth = 58;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.bezierCurveTo(pL.x + 140, pL.y - 95, pR.x - 140, pR.y + 95, pR.x, pR.y);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(6, 182, 212, 0.32)';
        ctx.lineWidth = 40;
        ctx.stroke();

        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 36; i++) {
          const u = i / 36;
          const bx = (1 - u) ** 3 * pL.x + 3 * (1 - u) ** 2 * u * (pL.x + 140) + 3 * (1 - u) * u ** 2 * (pR.x - 140) + u ** 3 * pR.x;
          const by = (1 - u) ** 3 * pL.y + 3 * (1 - u) ** 2 * u * (pL.y - 95) + 3 * (1 - u) * u ** 2 * (pR.y + 95) + u ** 3 * pR.y;
          const bounce = Math.sin(u * Math.PI * 10) * 14;
          if (i === 0) ctx.moveTo(bx, by + bounce);
          else ctx.lineTo(bx, by + bounce);
        }
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const u = (t * (0.45 + pFrac * 1.1) + k / 6) % 1;
          const x = (1 - u) ** 3 * pL.x + 3 * (1 - u) ** 2 * u * (pL.x + 140) + 3 * (1 - u) * u ** 2 * (pR.x - 140) + u ** 3 * pR.x;
          const y = (1 - u) ** 3 * pL.y + 3 * (1 - u) ** 2 * u * (pL.y - 95) + 3 * (1 - u) * u ** 2 * (pR.y + 95) + u ** 3 * pR.y + Math.sin(u * Math.PI * 10) * 14;
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(x, y, 5.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        lab.drawLaserHousing(-5.6, 0.08, 0.55, PALETTE.cyan);
        lab.queueLabel(isClassify ? 'Cam kablo içinde ardışık tam yansıma' : 'Fiber Optik (n_çekirdek > n_kılıf)', -1.0, 2.55, { color: PALETTE.cyan });
      } else if (bIdx === 4) {
        // Realistic p-n semiconductor diode crystal junction emitting light photons
        const cTL = lab.toScreen(-4.8, 2.0);
        const cBR = lab.toScreen(2.4, -1.9);
        const midX = (cTL.x + cBR.x) * 0.5;
        const w = cBR.x - cTL.x;
        const h = cBR.y - cTL.y;
        ctx.save();
        ctx.fillStyle = lab.isDark ? '#0f172a' : '#f8fafc';
        ctx.strokeStyle = PALETTE.indigo;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(cTL.x, cTL.y, w, h, 12);
        ctx.fill();
        ctx.stroke();

        // P-type & N-type crystal regions + depletion recombination zone
        ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
        ctx.fillRect(cTL.x + 8, cTL.y + 8, w * 0.44, h - 16);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.14)';
        ctx.fillRect(midX + 14, cTL.y + 8, w * 0.44 - 8, h - 16);
        ctx.fillStyle = `rgba(16, 185, 129, ${(0.18 + pFrac * 0.25).toFixed(2)})`;
        ctx.fillRect(midX - 14, cTL.y + 8, 28, h - 16);

        // Crystal lattice holes (P) & drifting electrons (N) + emitted photons
        for (let r = 0; r < 3; r++) {
          const ly = lerp(cTL.y + 34, cBR.y - 34, r / 2);
          for (let col = 0; col < 3; col++) {
            const pxP = lerp(cTL.x + 34, midX - 28, col / 2) + Math.sin(t * 2 + r + col) * 4;
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(pxP, ly, 6.5, 0, Math.PI * 2);
            ctx.stroke();

            const pxN = lerp(midX + 28, cBR.x - 34, col / 2) - Math.cos(t * 2 + r + col) * 4;
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(pxN, ly, 6.5, 0, Math.PI * 2);
            ctx.fill();
          }
          // Glowing photon emitted upward from junction
          const uPh = (t * (0.7 + pFrac) + r * 0.33) % 1;
          const phY = lerp(ly, cTL.y - 18, uPh);
          ctx.fillStyle = r === 0 ? '#ef4444' : (r === 1 ? '#10b981' : '#3b82f6');
          ctx.beginPath();
          ctx.arc(midX + (r - 1) * 8, phY, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = PALETTE.red;
        ctx.font = '700 11px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('P-Tipi (+)', cTL.x + w * 0.24, cBR.y - 16);
        ctx.fillStyle = PALETTE.blue;
        ctx.fillText('N-Tipi (−)', cTL.x + w * 0.76, cBR.y - 16);
        ctx.restore();
        lab.queueLabel(isClassify ? 'Yarı iletken p-n kristal LED eklemi' : 'Katı Hâl Fiziği: p-n Kristal Diyot (LED)', -1.2, 2.6, { color: PALETTE.indigo });
      } else if (bIdx === 5) {
        // Laser optical resonator cavity with rear 100% mirror, front 95% mirror & excited electrons
        const cavL = lab.toScreen(-5.0, 1.45);
        const cavR = lab.toScreen(1.4, -1.05);
        ctx.save();
        ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
        ctx.strokeStyle = PALETTE.violet;
        ctx.lineWidth = 2.4;
        ctx.fillRect(cavL.x, cavL.y, cavR.x - cavL.x, cavR.y - cavL.y);
        ctx.strokeRect(cavL.x, cavL.y, cavR.x - cavL.x, cavR.y - cavL.y);
        // Rear 100% silvered mirror & front 95% output coupler
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(cavL.x - 10, cavL.y - 6, 10, (cavR.y - cavL.y) + 12);
        ctx.fillStyle = 'rgba(167, 139, 250, 0.55)';
        ctx.fillRect(cavR.x, cavL.y - 6, 7, (cavR.y - cavL.y) + 12);

        // Atoms jumping between E1 and E2
        for (let a = 0; a < 5; a++) {
          const ax = lerp(cavL.x + 34, cavR.x - 34, a / 4);
          const ay = (cavL.y + cavR.y) * 0.5 + Math.sin(t * 4 + a * 1.7) * 20;
          ctx.fillStyle = '#c4b5fd';
          ctx.beginPath();
          ctx.arc(ax, ay, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(ax, ay, 11 + Math.sin(t * 6 + a) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        lab.drawLightRay(-4.8, 0.2, 4.8, 0.2, { color: PALETTE.violet, width: 3.2 + pFrac * 2.5 });
        lab.queueLabel(isClassify ? 'Eş fazlı uyarılmış ışın boşluğu' : 'Atom Fiziği: Uyarılmış Emisyon Lazeri', -1.0, 2.45, { color: PALETTE.violet });
      } else if (bIdx === 6) {
        const cp = lab.toScreen(-1.1, 0.2);
        const rPx = 2.15 * lab.scale;
        ctx.save();
        // Detector gantry housing
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
        ctx.stroke();
        const gAng = t * 1.4;
        for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI * 2) / 12;
          const dx = cp.x + Math.cos(a) * rPx;
          const dy = cp.y + Math.sin(a) * rPx;
          const hit = Math.abs(Math.sin(a - gAng)) < 0.24;
          ctx.fillStyle = hit ? PALETTE.red : '#64748b';
          ctx.beginPath();
          ctx.arc(dx, dy, hit ? 7.8 : 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(cp.x - Math.cos(gAng) * rPx, cp.y - Math.sin(gAng) * rPx);
        ctx.lineTo(cp.x + Math.cos(gAng) * rPx, cp.y + Math.sin(gAng) * rPx);
        ctx.stroke();
        ctx.setLineDash([]);
        // Active radioisotope decay core + 511 keV label
        ctx.fillStyle = PALETTE.red;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('γ (511 keV)', cp.x + Math.cos(gAng) * (rPx * 0.45), cp.y + Math.sin(gAng) * (rPx * 0.45) - 10);
        ctx.restore();
        lab.queueLabel(isClassify ? 'Çift foton algılayan halka tarayıcı' : 'Nükleer Fizik: PET Çekirdek Işıması', -1.1, 2.95, { color: PALETTE.red });
      } else {
        const bayTL = lab.toScreen(-7.7, 3.7);
        const bayBR = lab.toScreen(7.7, -2.95);
        drawSkyBackdrop(ctx, bayTL.x, bayTL.y, bayBR.x - bayTL.x, bayBR.y - bayTL.y, {
          mode: 'space',
          t,
          dark: true,
          horizonFrac: 1
        });
        const noz = lab.toScreen(-2.4, 0.2);
        ctx.save();
        const bG = ctx.createLinearGradient(noz.x - 115, noz.y - 46, noz.x, noz.y + 46);
        bG.addColorStop(0, '#475569');
        bG.addColorStop(0.5, '#cbd5e1');
        bG.addColorStop(1, '#1e293b');
        ctx.fillStyle = bG;
        ctx.beginPath();
        ctx.roundRect(noz.x - 120, noz.y - 44, 120, 88, 10);
        ctx.fill();
        // Magnetic accelerator rings around thruster nozzle
        for (const ox of [-86, -54, -22]) {
          ctx.strokeStyle = PALETTE.amber;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(noz.x + ox, noz.y - 48);
          ctx.lineTo(noz.x + ox, noz.y + 48);
          ctx.stroke();
        }
        const plumeLen = (3.0 + pFrac * 3.1) * lab.scale;
        const plG = ctx.createLinearGradient(noz.x, noz.y, noz.x + plumeLen, noz.y);
        plG.addColorStop(0, 'rgba(186, 230, 253, 0.94)');
        plG.addColorStop(0.35, 'rgba(56, 189, 248, 0.68)');
        plG.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = plG;
        ctx.beginPath();
        ctx.moveTo(noz.x, noz.y - 26);
        ctx.lineTo(noz.x + plumeLen, noz.y - 6);
        ctx.lineTo(noz.x + plumeLen, noz.y + 6);
        ctx.lineTo(noz.x, noz.y + 26);
        ctx.closePath();
        ctx.fill();
        for (let k = 0; k < 16; k++) {
          const u = (t * (1.2 + pFrac * 2.4) + k / 16) % 1;
          const px = noz.x + u * plumeLen;
          const py = noz.y + Math.sin(k * 3.1) * (18 * (1 - u * 0.5));
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 1 - u;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
        lab.queueLabel(isClassify ? 'Yüklü parçacık itki nozulu' : 'Uzay İyon Motoru: Plazma Akışı', -0.4, 2.55, { color: PALETTE.amber });
      }

      if (isClassify) {
        if (!(state.solvedExamples instanceof Set)) state.solvedExamples = new Set();
        const gTrait = Math.round(Number(state.guessTrait ?? -1));
        const gBranch = Math.round(Number(state.guessBranch ?? -1));
        const traitOk = gTrait === ex.branch;
        const branchOk = gBranch === ex.branch;

        // Top example header pill (spoiler-free)
        const pHead = lab.toScreen(-0.3, 3.68);
        drawTymmPillBadge(ctx, pHead.x, pHead.y, ex.label, PALETTE.cyan, lab.isDark, true);

        // Compact non-intrusive bottom-bench observation cue + branch dots
        const solvedBranches = new Set([...state.solvedExamples].map((i) => EXAMPLES_912[i]?.branch));
        const pCue = lab.toScreen(0, -2.56);
        const cueW = Math.min(lab.width - 36, 620);
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = branchOk && traitOk ? PALETTE.emerald : (lab.isDark ? '#334155' : '#cbd5e1');
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(pCue.x - cueW * 0.5, pCue.y - 22, cueW, 42, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = lab.isDark ? '#e2e8f0' : '#0f172a';
        ctx.font = '600 11px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawRichCtxText(ctx, `İpucu: ${ex.clue}`, pCue.x - cueW * 0.5 + 14, pCue.y - 1, cueW - 140);
        // Progress dots on right side of cue strip
        for (let i = 0; i < 8; i++) {
          const dx = pCue.x + cueW * 0.5 - 118 + i * 14;
          ctx.beginPath();
          ctx.arc(dx, pCue.y - 1, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = solvedBranches.has(i) ? BRANCHES_912[i].color : (lab.isDark ? '#334155' : '#cbd5e1');
          ctx.fill();
        }
        ctx.restore();

        // Targeted pedagogical feedback strip
        let fbText = '◎ Önce ayırt edici fiziksel niteliği, ardından uygun alt dalı seç.';
        let fbOk = false;
        if (gBranch === -1 && gTrait !== -1) {
          fbText = traitOk
            ? '✓ Nitelik doğru! Şimdi bu niteliğe karşılık gelen alt dal etiketini seç.'
            : '◎ Bu nitelik olayı tam açıklamıyor; soldaki ipucunu okuyup tekrar dene.';
        } else if (branchOk) {
          fbText = traitOk
            ? `✓ Doğru sınıflandırma: ${info.name}! Yeni bir olay seçebilirsin.`
            : 'Dal uygun. Bu olayı hangi fiziksel etkileşim açıklıyor? Niteliği yeniden seç.';
          fbOk = traitOk;
        } else if (gBranch !== -1) {
          if ((ex.branch === 5 && gBranch === 6) || (ex.branch === 6 && gBranch === 5)) {
            fbText = '◎ Yaklaştın! Elektronun enerji düzeyi mi değişiyor, yoksa çekirdek mi dönüşüyor?';
          } else if ((ex.branch === 4 && gBranch === 5) || (ex.branch === 5 && gBranch === 4)) {
            fbText = '◎ İpucu: Düzenli kristal örgü Katı Hâl Fiziği; tekil atom/molekül geçişleri Atom Fiziğidir.';
          } else if ((ex.branch === 6 && gBranch === 2) || (ex.branch === 2 && gBranch === 6)) {
            fbText = '◎ İpucu: MR güçlü mıknatıs (Elektromanyetizma); PET ise çekirdek ışıması (Nükleer Fizik) kullanır.';
          } else {
            fbText = `◎ Seçilen dal (${BRANCHES_912[gBranch].name}) uyuşmuyor — ipucundaki ana etkiye odaklan.`;
          }
        }
        const goalPos = lab.toScreen(0, -3.52);
        drawTymmMissionStrip(ctx, goalPos.x, goalPos.y, 495, fbText, fbOk, lab.isDark);
      } else {
        // Explore mode: active sub-branch pills + right-side trait & 2 official examples card
        const pillY = lab.toScreen(0, 3.65).y;
        const badges = info.subBranches || [info.name];
        const badgeColors = [info.color, PALETTE.cyan, PALETTE.amber];
        const gap = 8;
        ctx.save();
        ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
        const widths = badges.map((b) => ctx.measureText(b).width + 18);
        const totalW = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, badges.length - 1);
        ctx.restore();
        let curX = lab.toScreen(-0.4, 3.65).x - totalW * 0.5;
        badges.forEach((bName, idx) => {
          const bw = widths[idx];
          drawTymmPillBadge(ctx, curX + bw * 0.5, pillY, bName, badgeColors[idx % badgeColors.length], lab.isDark, true);
          curX += bw + gap;
        });

        const pCard = lab.toScreen(5.2, 0.75);
        const cw = 196;
        const ch = 190;
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = info.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(pCard.x - cw * 0.5, pCard.y - ch * 0.5, cw, ch, 10);
        ctx.fill();
        ctx.stroke();
        const lx = pCard.x - cw * 0.5 + 12;
        let ly = pCard.y - ch * 0.5 + 20;
        ctx.fillStyle = info.color;
        ctx.font = '700 11px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(info.name, lx, ly);
        ly += 17;
        ctx.fillStyle = lab.isDark ? '#e2e8f0' : '#1e293b';
        ctx.font = '500 10.5px "Outfit", system-ui, sans-serif';
        wrapText91(ctx, info.distinction, cw - 24).slice(0, 4).forEach((ln) => {
          ctx.fillText(ln, lx, ly);
          ly += 14;
        });
        ly += 8;
        ctx.fillStyle = lab.isDark ? '#94a3b8' : '#475569';
        ctx.font = '700 9.5px "Outfit", system-ui, sans-serif';
        ctx.fillText('İKİ TEMEL ÖRNEK', lx, ly);
        ly += 15;
        ctx.fillStyle = lab.isDark ? '#f8fafc' : '#0f172a';
        ctx.font = '600 10.5px "Outfit", system-ui, sans-serif';
        info.examples.forEach((item) => {
          wrapText91(ctx, `• ${item}`, cw - 24).slice(0, 2).forEach((ln) => {
            ctx.fillText(ln, lx, ly);
            ly += 14;
          });
        });
        ctx.restore();

        const goalPos = lab.toScreen(0, -3.52);
        drawTymmMissionStrip(ctx, goalPos.x, goalPos.y, 470, `${info.name} — Ayırt edici nitelik: ${info.trait}`, true, lab.isDark);
      }
      if (isClassify) {
        lab.registerScrubHandle(
          'branch_example',
          -0.3,
          3.17,
          (dxPx, _dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : exIdx;
            const next = clamp(Math.round(base + dxPx / 48), 0, EXAMPLES_912.length - 1);
            if (state.exampleIdx !== next) state.guessTrait = state.guessBranch = -1;
            state.exampleIdx = next;
            state.branch = EXAMPLES_912[next].branch;
            state.syncUI?.();
          },
          { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Örnek değiştir', getValue: () => exIdx }
        );
      } else {
        lab.registerScrubHandle(
          'branch_select',
          -2.6,
          -2.55,
          (dxPx, _dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : bIdx;
            state.branch = clamp(Math.round(base + dxPx / 48), 0, 7);
            state.syncUI?.();
          },
          { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Alt dal seç', getValue: () => bIdx }
        );
        lab.registerScrubHandle(
          'branch_power',
          1.6,
          -2.55,
          (dxPx, _dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : Number(state.powerPct ?? 60);
            state.powerPct = clamp(Math.round((base + dxPx * 0.5) / 10) * 10, 20, 100);
            state.syncUI?.();
          },
          { radius: 20, color: PALETTE.amber, axis: 'x', hint: '⇄ Güç / Yoğunluk %', getValue: () => Number(state.powerPct ?? 60) }
        );
      }
    },
    measure(state) {
      const isClassify = (state.activeScreen || 'classify') === 'classify';
      if (isClassify) {
        if (!(state.solvedExamples instanceof Set)) state.solvedExamples = new Set();
        const exIdx = clamp(Math.round(Number(state.exampleIdx ?? 0)), 0, EXAMPLES_912.length - 1);
        const ex = EXAMPLES_912[exIdx];
        state.branch = ex.branch;
        const gTrait = Math.round(Number(state.guessTrait ?? -1));
        const gBranch = Math.round(Number(state.guessBranch ?? -1));
        const solvedBranches = new Set([...state.solvedExamples].map((i) => EXAMPLES_912[i]?.branch));
        const status = gBranch === -1
          ? 'Seçim Bekleniyor'
          : (gBranch === ex.branch && gTrait === ex.branch ? 'Tam Doğru' : (gBranch === ex.branch ? 'Alt Dal Doğru' : 'Tekrar Dene'));
        const chosenLabel = gBranch >= 0 && gBranch < 8 ? BRANCHES_912[gBranch].name : '—';
        const branchCounts = Array.from({ length: 8 }, (_, bi) =>
          [...state.solvedExamples].filter((idx) => EXAMPLES_912[idx]?.branch === bi).length
        );
        return {
          metrics: [
            { label: 'Olay', value: `${exIdx + 1} / 16`, unit: '' },
            { label: 'Durum', value: status, unit: '' },
            { label: 'Doğru Eşleştirme', value: `${state.solvedExamples.size} / 16`, unit: '' },
            { label: 'Kapsanan Alt Dal', value: `${solvedBranches.size} / 8`, unit: '' }
          ],
          headers: ['Olay', 'Seçilen Alt Dal', 'Durum', 'Çözülen (16)'],
          row: [`Olay ${exIdx + 1}`, chosenLabel, status, String(state.solvedExamples.size)],
          plot: {
            title: 'Alt Dallara Göre Doğru Eşleştirme (1–8)',
            xLabel: 'Alt Dal No (1: Mekanik … 8: YEFPP)',
            yLabel: 'Çözülen Olay',
            xMin: 1,
            xMax: 8,
            yMin: 0,
            yMax: 2.4,
            color: PALETTE.emerald,
            primaryLabel: 'Doğru eşleştirilen',
            secondaryLabel: 'Alt dal hedefi (2)',
            secondaryColor: PALETTE.blue,
            curveFn: (x) => branchCounts[clamp(Math.round(x) - 1, 0, 7)] ?? 0,
            secondaryFn: () => 2,
            point: { x: ex.branch + 1, y: branchCounts[ex.branch] ?? 0 }
          }
        };
      }
      const bIdx = clamp(Math.round(Number(state.branch ?? 0)), 0, 7);
      const info = BRANCHES_912[bIdx];
      const p = clamp(Number(state.powerPct ?? 60), 20, 100);
      const pace = p < 45 ? 'Düşük' : (p < 80 ? 'Orta' : 'Yüksek');
      return {
        metrics: [
          { label: 'Ana Alt Dal', value: info.name, unit: '' },
          { label: 'Ayırt Edici Nitelik', value: info.trait, unit: '' },
          { label: 'Örnek Sayısı', value: String(info.examples.length), unit: 'örnek' },
          { label: 'Görsel Yoğunluk', value: pace, unit: '' }
        ],
        headers: ['Alt Dal', 'Ayırt Edici Nitelik', 'Örnek 1', 'Örnek 2'],
        row: [info.name, info.trait, info.examples[0], info.examples[1]],
        plot: {
          title: 'Seçili Alt Dal İnceleme Yoğunluğu',
          xLabel: 'Alt Dal No (1: Mekanik … 8: YEFPP)',
          yLabel: 'Yoğunluk (%)',
          xMin: 1,
          xMax: 8,
          yMin: 0,
          yMax: 110,
          color: PALETTE.amber,
          primaryLabel: 'Aktif görsel yoğunluk',
          secondaryLabel: 'Örnek referans (%50)',
          secondaryColor: PALETTE.blue,
          curveFn: (x) => (Math.round(x) - 1 === bIdx ? p : 25),
          secondaryFn: () => 50,
          point: { x: bIdx + 1, y: p }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.9.1.3 — Bilime Yön Verenler: Tarihi Keşif Deneyleri Masası
   * ========================================================================= */
  {
    code: 'FİZ.9.1.3',
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    title: 'Bilime Yön Verenler',
    skill: 'KB2.15 • Yansıtma',
    outcome: 'Fizik bilimine katkıda bulunmuş bilim insanlarının (İbnülheysem, Hâzinî, Isaac Newton, Albert Einstein ile Galileo ve El-Cezerî) çalışmalarını ve deneyimlerini inceleyerek çıkarım yapabilme ve yansıtabilme.',
    context: 'Okul gazetesine “Bilim insanları aynı yoldan mı gider?” başlıklı bir yazı hazırlıyorsun. İki çalışma seç, kanıtlarını karşılaştır ve ilk fikrini yeniden değerlendir.',
    study(state, notes) {
      return {
        title: 'İki araştırmacı, iki yöntem',
        nextScreen: notes.size < 2 ? 'lab' : 'reflect',
        reading: state.activeScreen === 'reflect'
          ? SCIENTISTS_913[state.scientist][state.reflectFocus === 'method' ? 'work' : state.reflectFocus] : '',
        capture: state.activeScreen === 'lab' ? SCIENTISTS_913[state.scientist].name : null,
        records: [...notes.keys()].map(name => name + ' · ' + SCIENTISTS_913.find(person => person.name === name).method),
        missing: notes.size < 2 ? 'Keşif Masası’nda iki farklı araştırmacının düzeneklerinden birer ölçüm ekle. Şu an ' + notes.size + '/2.'
          : state.activeScreen !== 'reflect' ? 'Yöntemleri Karşılaştır sekmesinde iki çalışmanın kanıtlarını incele.' : '',
        prompts: ['İki araştırmacı sorularını nasıl yanıtladı? Birer gözlemle yöntemlerini karşılaştır.', 'Hangi bulgu ilk fikrini destekledi ya da değiştirdi? Bir çalışmanın bugünkü etkisini açıkla.'],
        review: 'Yorumun hangi gözleme dayanıyor? Aynı gözlemden başka bir sonuç çıkarılabilir mi?'
      };
    },
    screens: [
      { id: 'lab', label: '1. Keşif Masası' },
      { id: 'reflect', label: '2. Yöntemleri Karşılaştır' }
    ],
    steps: [
      'İki bilim insanı seç. Örneğin İbnülheysem ve Newton ışıkla ilgili aynı soruyu mu araştırmıştı?',
      'Her düzenekte bir ayarı değiştir. Sonucu gözle ve çalışmana bir ölçüm ekle.',
      'Yöntemleri Karşılaştır sekmesinde iki kişinin kanıtlarını ve çalışmalarının etkilerini incele. Gazete yazını tamamla.'
    ],
    misconception: 'Bilimsel yasaların tek seferde değişmez kurallar olarak bulunduğu sanılır; oysa fizik bilgisi farklı kültür ve dönemlerdeki bilim insanlarının gözlem, hipotez ve tekrarlanabilir deneyleriyle birikerek gelişir.',
    boundary: 'Düzenekler tarihî çalışmaların öğretim amaçlı modelleridir. Galileo küresi kaymadan yuvarlanır; Newton prizması yoğun flint cam (n_K = 1,613; n_M = 1,652) için çift kırılmalı Snell yasasını; Hâzinî altın–gümüş (19,32 / 10,49 g/cm³) karışımını; Einstein’ın açıklamasını temsil eden model sodyum katodu (φ = 2,30 eV) kullanır.',
    sources: [
      { label: 'MEB TYMM — 9. Sınıf Fizik 1. Ünite (FİZ.9.1.3)', url: MEB_TYMM_U91_URL }
    ],
    legend: [
      { color: PALETTE.amber, label: 'Tarihî Düzenek' },
      { color: PALETTE.cyan, label: 'Hareket / Işık / Elektron İzi' },
      { color: PALETTE.emerald, label: 'Deneysel Kanıt' }
    ],
    controls: [
      {
        id: 'scientist',
        label: 'Bilim İnsanı',
        type: 'select',
        default: 0,
        options: [
          { value: 0, label: 'Galileo Galilei · Eğik düzlem' },
          { value: 1, label: 'El-Cezerî · Su çarkı' },
          { value: 2, label: 'Isaac Newton ★ · Prizma tayfı' },
          { value: 3, label: 'İbnülheysem ★ · Karanlık oda' },
          { value: 4, label: 'Hâzinî ★ · Hikmet Terazisi' },
          { value: 5, label: 'Albert Einstein ★ · Fotoelektrik' }
        ]
      },
      { id: 'angleDeg', label: 'Eğim / Prizma Açısı', min: 10, max: 55, step: 5, default: 25, unit: '°', visibleWhen: (st) => (st.activeScreen || 'lab') === 'lab' && [0, 2].includes(Math.round(Number(st.scientist ?? 0))) },
      { id: 'driveLevel', label: 'Su Akış Debisi', min: 20, max: 100, step: 10, default: 70, unit: '%', visibleWhen: (st) => (st.activeScreen || 'lab') === 'lab' && Math.round(Number(st.scientist ?? 0)) === 1 },
      { id: 'pinholeDist', label: 'Ekran Uzaklığı (dᵢ)', min: 10, max: 50, step: 2, default: 30, unit: 'cm', visibleWhen: (st) => (st.activeScreen || 'lab') === 'lab' && Math.round(Number(st.scientist ?? 0)) === 3 },
      { id: 'alloyPct', label: 'Altın Oranı (%)', min: 0, max: 100, step: 5, default: 70, unit: '%', visibleWhen: (st) => (st.activeScreen || 'lab') === 'lab' && Math.round(Number(st.scientist ?? 0)) === 4 },
      { id: 'freq14', label: 'Işık Frekansı (f)', min: 4.0, max: 12.0, step: 0.2, default: 7.4, unit: '×10¹⁴ Hz', visibleWhen: (st) => (st.activeScreen || 'lab') === 'lab' && Math.round(Number(st.scientist ?? 0)) === 5 },
      {
        id: 'reflectFocus',
        label: 'Yansıtma Odağı (KB2.15)',
        type: 'select',
        default: 'method',
        visibleWhen: (st) => st.activeScreen === 'reflect',
        options: [
          { value: 'method', label: 'Bilimsel Yöntem ve Kanıt' },
          { value: 'perseverance', label: 'Merak, Sorgulama ve Azim' },
          { value: 'daily', label: 'Günlük Yaşam ve Teknolojiye Etkisi' }
        ]
      }
    ],
    presets: [
      { label: 'Galileo · Eğik Düzlem', values: { scientist: 0, angleDeg: 25 } },
      { label: 'İbnülheysem ★ · Karanlık Oda', values: { scientist: 3, pinholeDist: 36 } },
      { label: 'Hâzinî ★ · Hikmet Terazisi', values: { scientist: 4, alloyPct: 75 } },
      { label: 'Newton ★ · Prizma Tayfı', values: { scientist: 2, angleDeg: 50 } },
      { label: 'Einstein ★ · Fotoelektrik', values: { scientist: 5, freq14: 8.4 } }
    ],
    probe: {
      question: 'Hâzinî’nin Hikmet Terazisi ile İbnülheysem’in karanlık oda deneyinin ortak bilimsel yönü aşağıdakilerden hangisidir?',
      options: [
        'İkisi de sonuçları yalnızca tahmine dayandırmıştır',
        'İkisi de kontrollü ve tekrarlanabilir deneysel ölçümlerle kanıt üretmiştir',
        'İkisi de yalnız uzay gözlemleri yapmıştır',
        'İkisi de elektrik enerjisi kullanarak çalışmıştır'
      ],
      correct: 1,
      explanation: 'İbnülheysem doğrusal ışık yayılımını karanlık oda ölçümleriyle, Hâzinî ise alaşım saflığını hassas hidrostatik tartımlarla kanıtlayarak deneysel yöntemi güçlendirmiştir.'
    },
    init(state) {
      state.finished = false;
    },
    onControlChange(state, id) {
      if (id === 'scientist' || id === 'angleDeg') {
        state.t = 0;
        state.finished = false;
      }
    },
    update(state, dt) {
      void dt;
      const scIdx = clamp(Math.round(Number(state.scientist ?? 0)), 0, 5);
      if (scIdx === 0 && (state.activeScreen || 'lab') === 'lab') {
        const ang = deg2rad(clamp(Number(state.angleDeg ?? 25), 10, 55));
        const aRamp = (5 / 7) * CONST.g * Math.sin(ang);
        const tMax = Math.sqrt((2 * 10.2) / Math.max(0.5, aRamp));
        if ((state.t || 0) >= tMax) {
          state.t = tMax;
          state.finished = true;
        }
      } else {
        state.finished = false;
      }
    },
    render2D(lab, state) {
      const { ctx, colors: c } = lab;
      const scIdx = clamp(Math.round(Number(state.scientist ?? 0)), 0, 5);
      const meta = SCIENTISTS_913[scIdx];
      const t = state.t || 0;
      const degVal = clamp(Number(state.angleDeg ?? 25), 10, 55);
      const ang = deg2rad(degVal);

      if (state.activeScreen === 'reflect') {
        lab.setView(0, 0.2, 16);
        lab.drawStudioBay({ mode: 'em' });
        const focus = state.reflectFocus || 'method';
        const focusMeta = focus === 'perseverance'
          ? { title: 'MERAK, SORGULAMA VE AZİM', body: meta.perseverance, accent: PALETTE.amber, prompt: 'Sen bir deneyde ölçüm aracın yetersiz kalsa ya da ilk tahminin tutmasa nasıl bir yol izlersin?' }
          : focus === 'daily'
          ? { title: 'GÜNLÜK YAŞAM VE TEKNOLOJİYE ETKİSİ', body: meta.daily, accent: PALETTE.emerald, prompt: 'Bugün elindeki hangi cihaz veya gözlemde bu bilim insanının bıraktığı izi görüyorsun?' }
          : { title: 'BİLİMSEL YÖNTEM VE KANIT', body: meta.work, accent: PALETTE.cyan, prompt: 'Bu çalışmayı tahmin veya söylentiden ayırıp bilimsel bilgi yapan temel adım hangisidir?' };

        const pC = lab.toScreen(0, 0.2);
        const cw = Math.min(520, Math.max(280, lab.width - 24));
        const ch = 268;
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)';
        ctx.strokeStyle = focusMeta.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(pC.x - cw * 0.5, pC.y - ch * 0.5, cw, ch, 14);
        ctx.fill();
        ctx.stroke();

        const lx = pC.x - cw * 0.5 + 28;
        let ly = pC.y - ch * 0.5 + 36;
        ctx.fillStyle = focusMeta.accent;
        ctx.font = '700 11px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${meta.era} · ${meta.mebCore ? 'PROGRAMDAKİ ÖRNEKLERDEN ★' : 'EK TARİHÎ ÖRNEK'}`, lx, ly);
        ly += 28;
        ctx.fillStyle = lab.isDark ? '#f8fafc' : '#0f172a';
        ctx.font = '700 22px "Outfit", system-ui, sans-serif';
        ctx.fillText(meta.name, lx, ly);
        ly += 22;
        ctx.fillStyle = lab.isDark ? '#94a3b8' : '#475569';
        ctx.font = '600 12px "Outfit", system-ui, sans-serif';
        ctx.fillText(`Yöntem: ${meta.method}`, lx, ly);
        ly += 28;
        ctx.fillStyle = focusMeta.accent;
        ctx.font = '700 11px "Outfit", system-ui, sans-serif';
        ctx.fillText(focusMeta.title, lx, ly);
        ly += 20;
        ctx.fillStyle = lab.isDark ? '#e2e8f0' : '#1e293b';
        ctx.font = '500 13.5px "Outfit", system-ui, sans-serif';
        wrapText91(ctx, focusMeta.body, cw - 56).forEach((ln) => {
          ctx.fillText(ln, lx, ly);
          ly += 19;
        });

        // Reflection prompt box
        const by = pC.y + ch * 0.5 - 66;
        ctx.fillStyle = lab.isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(241, 245, 249, 0.95)';
        ctx.beginPath();
        ctx.roundRect(lx, by, cw - 56, 48, 8);
        ctx.fill();
        ctx.fillStyle = lab.isDark ? '#cbd5e1' : '#334155';
        ctx.font = 'italic 12px "Outfit", system-ui, sans-serif';
        wrapText91(ctx, `Yansıtma Sorusu: ${focusMeta.prompt}`, cw - 76).slice(0, 2).forEach((ln, idx) => {
          ctx.fillText(ln, lx + 12, by + 20 + idx * 16);
        });
        ctx.restore();

        // Chronological 6-scholar historical timeline bar below card
        const pTime = lab.toScreen(0, -2.52);
        const timeY = Math.max(pTime.y, pC.y + ch * 0.5 + 22);
        const halfSpan = Math.min(210, Math.max(120, (lab.width - 56) * 0.5));
        const compactTime = lab.width < 480;
        const eraOrder = [3, 4, 1, 0, 2, 5]; // 965 -> 1077 -> 1136 -> 1564 -> 1643 -> 1879
        ctx.save();
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(71, 85, 105, 0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pTime.x - halfSpan - 12, timeY);
        ctx.lineTo(pTime.x + halfSpan + 12, timeY);
        ctx.stroke();
        eraOrder.forEach((sIdx, i) => {
          const sx = pTime.x - halfSpan + (i * halfSpan * 2) / (eraOrder.length - 1);
          const active = sIdx === scIdx;
          ctx.fillStyle = active ? focusMeta.accent : (lab.isDark ? '#334155' : '#cbd5e1');
          ctx.beginPath();
          ctx.arc(sx, timeY, active ? 7 : 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = active ? (lab.isDark ? '#f8fafc' : '#0f172a') : (lab.isDark ? '#94a3b8' : '#64748b');
          ctx.font = active
            ? (compactTime ? '700 9.5px "Outfit", system-ui, sans-serif' : '700 10.5px "Outfit", system-ui, sans-serif')
            : (compactTime ? '600 8.8px "Outfit", system-ui, sans-serif' : '600 9.5px "Outfit", system-ui, sans-serif');
          ctx.textAlign = 'center';
          ctx.fillText(SCIENTISTS_913[sIdx].shortName, sx, timeY + 18);
        });
        ctx.restore();
        const foci = ['method', 'perseverance', 'daily'];
        const fIdx = Math.max(0, foci.indexOf(focus));
        lab.registerScrubHandle(
          'reflect_focus',
          0,
          -2.4,
          (dxPx, _dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : fIdx;
            state.reflectFocus = foci[clamp(Math.round(base + dxPx / 48), 0, foci.length - 1)];
            state.syncUI?.();
          },
          { radius: 22, color: focusMeta.accent, axis: 'x', hint: '⇄ Yansıtma odağı', getValue: () => fIdx }
        );
        return;
      }

      if (scIdx === 0) {
        const trackPeak = -2.45 + 10.2 * Math.sin(ang);
        const upperEdge = Math.max(3.95, trackPeak + 1.58);
        lab.setView(0, (upperEdge - 3.45) * 0.5, 16, '', upperEdge + 3.45);
      } else {
        lab.setView(0, 0.2, 16);
      }
      lab.drawStudioBay({ mode: 'em' });

      lab.drawLabBench(-2.9, -7.8, 7.8, { thickness: 0.42, ticks: true });

      if (scIdx === 0) {
        const L = 10.2;
        const x1 = -5.4;
        const y2 = -2.45;
        const y1 = y2 + L * Math.sin(ang);
        const x2 = x1 + L * Math.cos(ang);
        const aRamp = (5 / 7) * CONST.g * Math.sin(ang);
        const tMax = Math.sqrt((2 * L) / Math.max(0.5, aRamp));
        const tLoc = Math.min(tMax, t);
        const sDist = Math.min(L, 0.5 * aRamp * tLoc * tLoc);
        const ballRadius = 0.28;
        const scale = lab.scale;
        const p1 = lab.toScreen(x1, y1);
        const p2 = lab.toScreen(x2, y2);

        for (const point of [0.0, 0.51]) {
          const x = lerp(x1, x2, point);
          const height = lerp(y1, y2, point) + 2.86;
          lab.drawBlock(x, -2.86 + height * 0.5, 0.38, height, { color: '#486171' });
          lab.drawBlock(x, -2.81, 1.25, 0.17, { color: '#263f50' });
          const guide = lab.toScreen(x + 0.13, -2.68);
          const guideEnd = lab.toScreen(x + 0.13, -2.86 + height - 0.20);
          ctx.save();
          ctx.strokeStyle = '#a4bdc5';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(guide.x, guide.y);
          ctx.lineTo(guideEnd.x, guideEnd.y);
          ctx.stroke();
          ctx.restore();
        }
        lab.drawBlock(x2, -2.75, 0.78, 0.29, { color: '#2f4859' });

        ctx.save();
        ctx.translate(p1.x, p1.y);
        ctx.rotate(ang);
        const length = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const deckDepth = scale * 0.4;
        const ramp = ctx.createLinearGradient(0, 0, 0, deckDepth);
        ramp.addColorStop(0, '#e2bc85');
        ramp.addColorStop(0.28, '#bb8553');
        ramp.addColorStop(1, '#6d472c');
        ctx.fillStyle = ramp;
        ctx.strokeStyle = '#795432';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-deckDepth * 0.4, 0, length + deckDepth * 0.8, deckDepth, 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fff1cc';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.lineTo(length, 1);
        ctx.stroke();
        ctx.strokeStyle = '#795635';
        ctx.lineWidth = 0.85;
        for (let tick = 0; tick < 17; tick++) {
          const x = length * tick / 16;
          ctx.beginPath();
          ctx.moveTo(x, 2);
          ctx.lineTo(x, deckDepth * (tick % 4 ? 0.40 : 0.68));
          ctx.stroke();
        }
        ctx.restore();

        [1 / 16, 4 / 16, 9 / 16, 16 / 16].forEach((u, idx) => {
          const bx = lerp(x1, x2, u) + Math.sin(ang) * 0.10;
          const by = lerp(y1, y2, u) + 0.61;
          const bell = lab.toScreen(bx, by);
          const r = clamp(scale * 0.12, 2.1, 8);
          const ringing = Math.abs(sDist / L - u) < 0.04;
          ctx.save();
          if (ringing) {
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(bell.x, bell.y, r + 6, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
          }
          ctx.strokeStyle = '#986025';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(bell.x, bell.y + r);
          ctx.lineTo(bell.x, bell.y + scale * 0.62);
          ctx.stroke();
          ctx.fillStyle = ringing ? '#f9d37c' : '#d89234';
          ctx.beginPath();
          ctx.arc(bell.x, bell.y, r, Math.PI, 0);
          ctx.lineTo(bell.x + r, bell.y + r * 0.37);
          ctx.lineTo(bell.x - r, bell.y + r * 0.37);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          const bellLbl = `${fmt((idx + 1) * tMax / 4, 2)} s`;
          ctx.font = '700 9px "Inter", system-ui, sans-serif';
          const blW = ctx.measureText(bellLbl).width + 8;
          ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.90)';
          ctx.beginPath();
          ctx.roundRect(bell.x - blW * 0.5, bell.y - r - 12.5, blW, 13, 4);
          ctx.fill();
          ctx.fillStyle = lab.isDark ? '#fde68a' : '#78350f';
          drawRichText(ctx, bellLbl, bell.x, bell.y - r - 6, 9, '700', 'center');
          ctx.restore();
        });

        const uBall = sDist / L;
        const ballX = lerp(x1, x2, uBall) + Math.sin(ang) * ballRadius;
        const ballY = lerp(y1, y2, uBall) + Math.cos(ang) * ballRadius;
        lab.drawMechanicsBody(ballX, ballY, ballRadius, { color: '#b98748', minPx: 4 });

        const pBadge = lab.toScreen(3.4, Math.max(2.6, y1 + 0.1));
        const stripW = Math.min(310, Math.max(180, lab.width - 20));
        const stripX = clamp(pBadge.x, stripW * 0.5 + 10, lab.width - stripW * 0.5 - 10);
        drawTymmMissionStrip(ctx, stripX, pBadge.y, stripW, 'Çanlar arasındaki süreleri karşılaştır.', false, lab.isDark);
        const headingY = Math.max(3.55, y1 + 1.06);
        lab.queueLabel('Galileo’nun eğik düzlemi (1638)', -1.2, headingY, { bold: true });
        lab.queueLabel('Eşit sürelerde alınan yollar arasında nasıl bir ilişki var?', (x1 + x2) * 0.5, -3.28, { color: c.text, plain: true });
      } else if (scIdx === 1) {
        const flow = clamp(Number(state.driveLevel ?? 70) / 100, 0, 1);
        const rpm = flow * 30.0;
        const wheelAng = t * (rpm * Math.PI * 2) / 60;
        const pW = lab.toScreen(-1.2, -0.15);
        const rPx = 1.95 * lab.scale;

        ctx.save();
        const benchScreenY = lab.toScreen(0, -2.9).y;
        const aq = lab.toScreen(-5.6, 2.3);
        ctx.fillStyle = '#334155';
        ctx.fillRect(aq.x + 12, aq.y + 10, 14, benchScreenY - (aq.y + 10));
        ctx.strokeStyle = c.metal;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(pW.x - 26, benchScreenY);
        ctx.lineTo(pW.x, pW.y);
        ctx.lineTo(pW.x + 26, benchScreenY);
        ctx.stroke();
        ctx.fillStyle = c.metalDark;
        ctx.fillRect(pW.x - 36, benchScreenY - 6, 72, 6);

        ctx.fillStyle = '#475569';
        ctx.fillRect(aq.x, aq.y - 12, pW.x - aq.x - 10, 22);
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 5 + flow * 8;
        ctx.beginPath();
        ctx.moveTo(pW.x - 12, aq.y);
        ctx.quadraticCurveTo(pW.x + 28, aq.y + 8, pW.x + 42, pW.y - rPx + 24);
        ctx.stroke();

        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(pW.x, pW.y, rPx, 0, Math.PI * 2);
        ctx.stroke();
        // Notched brass escapement teeth on wheel rim
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        for (let g = 0; g < 16; g++) {
          const ga = wheelAng + (g * Math.PI * 2) / 16;
          ctx.beginPath();
          ctx.moveTo(pW.x + Math.cos(ga) * (rPx - 5), pW.y + Math.sin(ga) * (rPx - 5));
          ctx.lineTo(pW.x + Math.cos(ga) * (rPx + 6), pW.y + Math.sin(ga) * (rPx + 6));
          ctx.stroke();
        }
        for (let k = 0; k < 8; k++) {
          const a = wheelAng + (k * Math.PI * 2) / 8;
          const px = pW.x + Math.cos(a) * rPx;
          const py = pW.y + Math.sin(a) * rPx;
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(pW.x, pW.y);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.fillStyle = Math.cos(a) > 0 ? PALETTE.cyan : '#f59e0b';
          ctx.beginPath();
          ctx.arc(px, py, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pW.x, pW.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        lab.drawAnalogGauge(4.5, 0.3, 1.35, (wheelAng * 12) % 60, 60, 'Su Saati', 'dk', PALETTE.cyan, false);
        lab.queueLabel('El-Cezerî (1206): Mekanik Su Saati ve Sibernetik', 0, 3.65, { color: PALETTE.cyan });
      } else if (scIdx === 2) {
        const apexX = -0.6;
        const apexY = 1.9;
        const baseY = -1.8;
        const halfB = 1.45 + (state.angleDeg || 25) * 0.022;
        const pTop = lab.toScreen(apexX, apexY);
        const pBL = lab.toScreen(apexX - halfB, baseY);
        const pBR = lab.toScreen(apexX + halfB, baseY);

        lab.drawBlock(apexX, -2.35, 0.34, 1.1, { color: '#475569' });
        lab.drawBlock(apexX, -2.80, 1.85, 0.20, { color: '#334155' });
        lab.drawBlock(apexX, baseY - 0.09, halfB * 2.08, 0.18, { color: '#334155' });

        ctx.save();
        const prG = ctx.createLinearGradient(pBL.x, pTop.y, pBR.x, pBR.y);
        prG.addColorStop(0, 'rgba(186, 230, 253, 0.34)');
        prG.addColorStop(1, 'rgba(56, 189, 248, 0.14)');
        ctx.fillStyle = prG;
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pBL.x, pBL.y);
        ctx.lineTo(pBR.x, pBR.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Projection screen on right for spectrum width
        const scrTop = lab.toScreen(5.55, 2.3);
        const scrBot = lab.toScreen(5.55, -2.85);
        ctx.fillStyle = lab.isDark ? '#1e293b' : '#cbd5e1';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.6;
        ctx.fillRect(scrTop.x - 5, scrTop.y, 10, scrBot.y - scrTop.y);
        ctx.strokeRect(scrTop.x - 5, scrTop.y, 10, scrBot.y - scrTop.y);
        ctx.restore();

        const inY = -0.2 + (state.angleDeg - 25) * 0.03;
        const entryY = 0.12;
        const entryX = apexX - halfB * ((apexY - entryY) / (apexY - baseY));
        const exitXAt = (y) => apexX + halfB * ((apexY - y) / (apexY - baseY));
        const midExitY = -0.02;
        const incidentCol = lab.isDark ? '#f8fafc' : '#475569';
        lab.drawLightRay(-6.2, inY - 0.6, entryX, entryY, { color: incidentCol, width: 3.6 });
        lab.drawLightRay(entryX, entryY, exitXAt(midExitY), midExitY, {
          color: lab.isDark ? 'rgba(224, 242, 254, 0.72)' : 'rgba(71, 85, 105, 0.55)',
          width: 2.8,
          dashed: false
        });
        const { devRedDeg, devVioletDeg, sepDeg } = newtonPrismDispersion(degVal);
        const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#6366f1', '#a855f7'];
        const devSlope = Math.tan(deg2rad(clamp(devRedDeg, 5, 45))) * 0.25;
        const spreadSlope = Math.tan(deg2rad(clamp(sepDeg * 2.4, 2, 24)));
        colors.forEach((col, i) => {
          const yOut = -0.02 - i * 0.045;
          const xOut = exitXAt(yOut);
          const u = i / (colors.length - 1);
          const rayDev = lerp(devSlope, devSlope + spreadSlope, u);
          const yHit = yOut - rayDev * (5.45 - xOut);
          lab.drawLightRay(xOut, yOut, 5.45, yHit, { color: col, width: 2.8, chevron: i === 3 });
        });

        const pBadge = lab.toScreen(0.5, 2.88);
        drawTymmMissionStrip(
          ctx,
          pBadge.x,
          pBadge.y,
          365,
          `Snell Kırılma Ayrışması (Flint Cam): Δθ = ${fmt(sepDeg, 2)}° (A = ${fmt(degVal, 0)}°)`,
          true,
          lab.isDark
        );
        lab.queueLabel('Newton (1666): Beyaz Işığın Prizmada Ayrışması', 0, 3.65, { color: PALETTE.emerald });
      } else if (scIdx === 3) {
        // 4. İbnülheysem (1021, Kitâbü'l-Menâzır): Camera Obscura (Karanlık Oda)
        const dObjCm = 30;
        const hObjCm = 12;
        const dImgCm = clamp(Number(state.pinholeDist) || 30, 10, 50);
        const mag = dImgCm / dObjCm;
        const hImgCm = hObjCm * mag;

        // World coordinates
        const pinX = -0.8;
        const pinY = 0.25;
        const objX = -5.0; // corresponds to d_o = 30 cm
        const scrX = pinX + (dImgCm / 30) * 4.2; // ranges from pinX + 1.4 to pinX + 7.0 -> clamped nicely inside view
        const visScrX = clamp(scrX, pinX + 1.5, 6.2);
        const objHalfH = 1.65;
        const imgHalfH = clamp(objHalfH * ((visScrX - pinX) / (pinX - objX)), 0.55, 2.65);

        const boxTop = 2.65;
        const boxBot = -2.45;
        const pPin = lab.toScreen(pinX, pinY);
        const pBoxTL = lab.toScreen(pinX, boxTop);
        const pBoxBR = lab.toScreen(visScrX + 0.35, boxBot);
        const pScrTop = lab.toScreen(visScrX, boxTop - 0.15);
        const pScrBot = lab.toScreen(visScrX, boxBot + 0.15);

        ctx.save();
        // Dark chamber enclosure (Camera Obscura)
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(30, 41, 59, 0.85)';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(pBoxTL.x, pBoxTL.y, pBoxBR.x - pBoxTL.x, pBoxBR.y - pBoxTL.y, 6);
        ctx.fill();
        ctx.stroke();

        // Pinhole aperture glow on front wall
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(pPin.x, pPin.y, 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Translucent projection screen inside chamber
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(pScrTop.x, pScrTop.y);
        ctx.lineTo(pScrBot.x, pScrBot.y);
        ctx.stroke();

        // Support stands to bench
        const benchSy = lab.toScreen(0, -2.9).y;
        ctx.fillStyle = '#475569';
        const objScreen = lab.toScreen(objX, pinY - objHalfH);
        ctx.fillRect(objScreen.x - 4, objScreen.y, 8, Math.max(0, benchSy - objScreen.y));
        ctx.fillRect(pBoxTL.x + 16, pBoxBR.y, 10, Math.max(0, benchSy - pBoxBR.y));
        ctx.fillRect(pBoxBR.x - 26, pBoxBR.y, 10, Math.max(0, benchSy - pBoxBR.y));

        // Illuminated upright object (candle/arrow) on left
        const pObjTop = lab.toScreen(objX, pinY + objHalfH);
        const pObjBot = lab.toScreen(objX, pinY - objHalfH);
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(pObjBot.x, pObjBot.y);
        ctx.lineTo(pObjTop.x, pObjTop.y);
        ctx.stroke();
        // Candle flame at top of object
        const flameG = ctx.createRadialGradient(pObjTop.x, pObjTop.y - 6, 1, pObjTop.x, pObjTop.y - 6, 14);
        flameG.addColorStop(0, '#ffffff');
        flameG.addColorStop(0.45, '#facc15');
        flameG.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = flameG;
        ctx.beginPath();
        ctx.arc(pObjTop.x, pObjTop.y - 6, 14, 0, Math.PI * 2);
        ctx.fill();

        // Inverted image formed on rear screen!
        const pImgBot = lab.toScreen(visScrX, pinY - imgHalfH); // corresponds to object top (flame!)
        const pImgTop = lab.toScreen(visScrX, pinY + imgHalfH); // corresponds to object base
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(pImgTop.x, pImgTop.y);
        ctx.lineTo(pImgBot.x, pImgBot.y);
        ctx.stroke();
        const invFlameG = ctx.createRadialGradient(pImgBot.x, pImgBot.y + 4, 1, pImgBot.x, pImgBot.y + 4, 11);
        invFlameG.addColorStop(0, '#fef08a');
        invFlameG.addColorStop(0.5, 'rgba(251, 146, 60, 0.85)');
        invFlameG.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = invFlameG;
        ctx.beginPath();
        ctx.arc(pImgBot.x, pImgBot.y + 4, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Straight light rays crossing at pinhole (Rectilinear propagation!)
        lab.drawLightRay(objX, pinY + objHalfH, visScrX, pinY - imgHalfH, { color: PALETTE.amber, width: 2.2, chevron: true });
        lab.drawLightRay(objX, pinY - objHalfH, visScrX, pinY + imgHalfH, { color: PALETTE.cyan, width: 2.2, chevron: true });

        const pBadge = lab.toScreen(0.3, 3.15);
        drawTymmMissionStrip(
          ctx,
          pBadge.x,
          pBadge.y,
          365,
          `Büyütme ${fmt(mag, 2)}× · Görüntü boyu ${fmt(hImgCm, 1)} cm`,
          true,
          lab.isDark
        );
        lab.queueLabel('İbnülheysem (1021): Karanlık Oda (Camera Obscura)', 0, 3.78, { color: PALETTE.amber });
        lab.queueLabel(`Cisim (hₒ=${hObjCm} cm)`, objX, -2.0, { color: PALETTE.amber });
        lab.queueLabel('İğne Deliği', pinX, boxTop + 0.32, { color: PALETTE.cyan });
        lab.queueLabel(`Ters Görüntü (dᵢ=${fmt(dImgCm, 0)} cm)`, visScrX - 0.3, -2.65, { color: PALETTE.orange });
      } else if (scIdx === 4) {
        // 5. Hâzinî (1121, Kitâbü Mîzâni'l-Hikme): Hidrostatik Terazi
        const goldPct = clamp(Number(state.alloyPct ?? 70), 0, 100);
        const w = goldPct / 100;
        const rho = haziniAlloyDensity(goldPct);
        const wAir = 100;
        const wWater = wAir * (1 - 1.0 / rho);
        const buoy = wAir - wWater;
        const norm = (rho - 10.49) / (19.32 - 10.49);
        const tilt = lerp(-0.14, 0.14, norm);

        const pivX = -0.7;
        const pivY = 1.95;
        lab.drawBlock(pivX, -0.32, 0.24, 4.65, { color: '#b45309' });
        lab.drawBlock(pivX, -2.65, 3.4, 0.22, { color: '#78350f' });

        const halfArm = 2.55;
        const lx = pivX - halfArm * Math.cos(tilt);
        const ly = pivY + halfArm * Math.sin(tilt);
        const rx = pivX + halfArm * Math.cos(tilt);
        const ry = pivY - halfArm * Math.sin(tilt);

        const pPiv = lab.toScreen(pivX, pivY);
        const pL = lab.toScreen(lx, ly);
        const pR = lab.toScreen(rx, ry);
        const pIngot = lab.toScreen(lx, ly - 2.65);
        const pPan = lab.toScreen(rx, ry - 2.35);

        // Graduated glass water beaker on left (water rises with larger displaced volume)
        const pBeak = lab.toScreen(pivX - halfArm, -1.22);
        const bw = 98;
        const bh = 114;
        const fillLvl = clamp(0.58 + (1 / rho) * 2.2, 0.62, 0.86);
        drawGlassVessel(ctx, pBeak.x - bw * 0.48, pBeak.y - bh * 0.48, bw * 0.96, bh * 0.96, {
          fillFrac: fillLvl,
          fluidColor: 'rgba(14, 165, 233, 0.46)',
          fluidTopColor: 'rgba(56, 189, 248, 0.72)',
          t,
          waveAmp: 1.5,
          ticks: 4,
          dark: lab.isDark
        });
        ctx.save();

        // Beam & pivot
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(pPiv.x, pPiv.y, 7, 0, Math.PI * 2);
        ctx.fill();

        // Strings
        ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#475569';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pIngot.x, pIngot.y);
        ctx.moveTo(pR.x, pR.y);
        ctx.lineTo(pPan.x, pPan.y);
        ctx.stroke();

        // Suspended alloy ingot colored smoothly silver -> gold
        const rC = Math.round(lerp(203, 245, w));
        const gC = Math.round(lerp(213, 158, w));
        const bC = Math.round(lerp(225, 11, w));
        ctx.fillStyle = `rgb(${rC}, ${gC}, ${bC})`;
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(pIngot.x - 22, pIngot.y - 14, 44, 28, 4);
        ctx.fill();
        ctx.stroke();

        // Right counterweight pan
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.roundRect(pPan.x - 30, pPan.y, 60, 8, 3);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.fillRect(pPan.x - 14, pPan.y - 24, 28, 24);
        ctx.restore();

        lab.drawAnalogGauge(4.85, 0.55, 1.08, rho, 22, 'Özkütle', 'g/cm³', PALETTE.amber, false);
        const pBadge = lab.toScreen(-0.4, 3.05);
        drawTymmMissionStrip(
          ctx,
          pBadge.x,
          pBadge.y,
          410,
          `%${fmt(goldPct, 0)} Altın · %${fmt(100 - goldPct, 0)} Gümüş → ρ = ${fmt(rho, 2)} g/cm³ | Suda: ${fmt(wWater, 2)} g-k`,
          true,
          lab.isDark
        );
        lab.queueLabel('Hâzinî (1121): Hikmet Terazisi (Mîzânü’l-Hikme)', 0, 3.72, { color: PALETTE.amber });
        lab.queueLabel(`100 g külçe (Fₖ = ${fmt(buoy, 2)} g-k)`, pivX - halfArm, -3.28, { color: PALETTE.cyan, plain: true });
        lab.queueLabel('Karşı kefe', pivX + halfArm, -3.28, { color: c.text, plain: true });
      } else {
        // 6. Albert Einstein (1905): Fotoelektrik Olay (Sodyum katot, φ = 2.30 eV)
        const freq14 = clamp(Number(state.freq14 ?? 7.4), 4.0, 12.0);
        const ePhoton = H_EV_S_913 * freq14 * 1e14;
        const kMax = Math.max(0, ePhoton - PHI_NA_913);
        const f0 = PHI_NA_913 / (H_EV_S_913 * 1e14);
        const emitted = kMax > 0.001;
        const beamCol = freq14 < 4.9 ? '#ef4444'
          : freq14 < 5.4 ? '#f97316'
          : freq14 < 6.0 ? '#22c55e'
          : freq14 < 6.9 ? '#3b82f6'
          : freq14 < 7.8 ? '#8b5cf6'
          : '#a855f7';

        const pTube = lab.toScreen(-0.7, 0.2);
        const tw = 300;
        const th = 148;
        ctx.save();
        // Vacuum glass envelope
        ctx.fillStyle = lab.isDark ? 'rgba(14, 165, 233, 0.10)' : 'rgba(224, 242, 254, 0.55)';
        ctx.strokeStyle = lab.isDark ? '#7dd3fc' : '#0284c7';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(pTube.x - tw * 0.5, pTube.y - th * 0.5, tw, th, 44);
        ctx.fill();
        ctx.stroke();

        // Cathode (Na) & Anode plates
        const catX = pTube.x - tw * 0.36;
        const anoX = pTube.x + tw * 0.36;
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(catX - 7, pTube.y - 44, 14, 88);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(anoX - 6, pTube.y - 42, 12, 84);

        // Incident photon wave packets aimed at cathode
        ctx.strokeStyle = beamCol;
        ctx.lineWidth = 2.6;
        for (let r = -1; r <= 1; r++) {
          const sy = pTube.y - 115 + r * 14;
          const sx = catX + 68 + r * 22;
          const ey = pTube.y + r * 24;
          const ex = catX + 7;
          ctx.beginPath();
          const steps = 28;
          for (let s = 0; s <= steps; s++) {
            const u = s / steps;
            const bx = lerp(sx, ex, u);
            const by = lerp(sy, ey, u);
            const wave = Math.sin((u * freq14 * 2.1 - t * 6) * Math.PI) * 5;
            const px = bx + wave * 0.6;
            const py = by + wave * 0.5;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }

        // Emitted photoelectrons when f > f₀
        if (emitted) {
          const speed = 0.55 + Math.sqrt(kMax) * 0.9;
          for (let i = 0; i < 8; i++) {
            const u = (t * speed + i / 8) % 1;
            const ex = lerp(catX + 12, anoX - 10, u);
            const ey = pTube.y + Math.sin(i * 1.9) * 32;
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(ex, ey, 5.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.font = '700 8px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            drawRichCtxText(ctx, 'e⁻', ex, ey + 0.5);
          }
        }
        ctx.restore();

        lab.drawAnalogGauge(4.85, 0.55, 1.08, kMax, 3.0, 'K_maks', 'eV', emitted ? PALETTE.emerald : PALETTE.amber, false);
        const pBadge = lab.toScreen(-0.4, 3.05);
        drawTymmMissionStrip(
          ctx,
          pBadge.x,
          pBadge.y,
          445,
          emitted
            ? `✓ Elektron sökülüyor! E = ${fmt(ePhoton, 2)} eV > φ = 2.30 eV → K_maks = ${fmt(kMax, 2)} eV`
            : `◎ Eşik altı (f₀ ≈ ${fmt(f0, 2)}×10¹⁴ Hz): E = ${fmt(ePhoton, 2)} eV < 2.30 eV — elektron kopmaz`,
          emitted,
          lab.isDark
        );
        lab.queueLabel('Albert Einstein (1905): Fotoelektrik Olay (Sodyum Katot)', 0, 3.72, { color: PALETTE.violet });
        lab.queueLabel('Katot (Na)', -3.2, -2.05, { color: c.text, plain: true });
        lab.queueLabel('Anot', 1.85, -2.05, { color: c.text, plain: true });
      }
      lab.registerScrubHandle(
        'scientist_select',
        -5.2,
        -3.1,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : scIdx;
          state.scientist = clamp(Math.round(base + dxPx / 48), 0, 5);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Bilim insanı', getValue: () => scIdx }
      );
      const scParamCfg = scIdx === 1
        ? { key: 'driveLevel', min: 20, max: 100, step: 10, scale: 0.5, hint: '⇄ Su debisi (%)' }
        : scIdx === 3
          ? { key: 'pinholeDist', min: 10, max: 50, step: 2, scale: 0.25, hint: '⇄ Ekran uzaklığı dᵢ' }
          : scIdx === 4
            ? { key: 'alloyPct', min: 0, max: 100, step: 5, scale: 0.6, hint: '⇄ Altın oranı (%)' }
            : scIdx === 5
              ? { key: 'freq14', min: 4.0, max: 12.0, step: 0.2, scale: 0.04, hint: '⇄ Frekans f' }
              : { key: 'angleDeg', min: 10, max: 55, step: 5, scale: 0.3, hint: '⇄ Açı (°)' };
      lab.registerScrubHandle(
        'scientist_param',
        0,
        -1.6,
        (dxPx, _dyPx, startVal) => {
          const cur = Number(state[scParamCfg.key] ?? scParamCfg.min);
          const base = Number.isFinite(startVal) ? startVal : cur;
          const raw = base + dxPx * scParamCfg.scale;
          state[scParamCfg.key] = clamp(Number((Math.round(raw / scParamCfg.step) * scParamCfg.step).toFixed(2)), scParamCfg.min, scParamCfg.max);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: scParamCfg.hint, getValue: () => Number(state[scParamCfg.key] ?? scParamCfg.min) }
      );
    },
    measure(state) {
      const scIdx = clamp(Math.round(Number(state.scientist ?? 0)), 0, 5);
      const meta = SCIENTISTS_913[scIdx];

      if (state.activeScreen === 'reflect') {
        const focus = state.reflectFocus || 'method';
        const focusLabel = focus === 'perseverance' ? 'Azim ve Sorgulama' : (focus === 'daily' ? 'Günlük Yaşam Etkisi' : 'Yöntem ve Kanıt');
        return {
          metrics: [
            { label: 'Bilim İnsanı', value: meta.shortName, unit: '' },
            { label: 'Dönem', value: meta.era, unit: '' },
            { label: 'Yöntem', value: meta.method, unit: '' },
            { label: 'Yansıtma Odağı', value: focusLabel, unit: '' }
          ],
          headers: ['Bilim İnsanı', 'Dönem', 'Yöntem', 'Odağı'],
          row: [meta.name, meta.era, meta.method, focusLabel],
          plot: undefined
        };
      }

      const degVal = clamp(Number(state.angleDeg ?? 25), 10, 55);
      const ang = deg2rad(degVal);
      if (scIdx === 0) {
        const aRamp = (5 / 7) * CONST.g * Math.sin(ang);
        const tMax = Math.sqrt((2 * 10.2) / Math.max(0.5, aRamp));
        const dtStep = tMax / 4;
        const sAt = (k) => 0.5 * aRamp * (k * dtStep) * (k * dtStep);
        const segs = [1, 2, 3, 4].map((k) => sAt(k) - sAt(k - 1));
        const distances = segs.map(d => fmt(d, 2));
        return {
          metrics: [
            { label: 'Bilim İnsanı', value: 'Galileo', unit: '' },
            { label: 'Rampa İvmesi', value: fmt(aRamp, 2), unit: 'm/s²' },
            { label: 'Zaman aralığı', value: fmt(dtStep, 2), unit: 's' },
            { label: 'Aralıklarda alınan yollar', value: distances.join(' · '), unit: 'm' },
            { label: 'Yöntem', value: 'Kontrollü Deney', unit: '' }
          ],
          headers: ['Eğim (°)', 'İvme (m/s²)', 'Zaman aralığı (s)', ...distances.map((_, i) => (i + 1) + '. aralıkta yol (m)')],
          row: [fmt(degVal, 0), fmt(aRamp, 2), fmt(dtStep, 2), ...distances],
          plot: {
            title: 'Eğim Açısı – İvme',
            xLabel: 'Eğim Açısı (°)',
            yLabel: 'İvme (m/s²)',
            xMin: 10,
            xMax: 55,
            yMin: 0,
            yMax: 6.5,
            color: PALETTE.amber,
            curveFn: (deg) => (5 / 7) * CONST.g * Math.sin(deg2rad(deg)),
            point: { x: degVal, y: aRamp }
          }
        };
      }
      if (scIdx === 1) {
        const drive = clamp(Number(state.driveLevel ?? 70), 20, 100);
        const rpm = (drive / 100) * 30.0;
        const tickSec = 60 / Math.max(0.1, rpm * 8);
        return {
          metrics: [
            { label: 'Bilim İnsanı', value: 'El-Cezerî', unit: '' },
            { label: 'Çark Hızı', value: fmt(rpm, 1), unit: 'dev/dk' },
            { label: 'Kova Periyodu', value: fmt(tickSec, 2), unit: 's' },
            { label: 'Su Akışı', value: fmt(drive, 0), unit: '%' }
          ],
          headers: ['Su Akışı (%)', 'Çark Hızı (dev/dk)', 'Kova Periyodu (s)'],
          row: [fmt(drive, 0), fmt(rpm, 1), fmt(tickSec, 2)],
          plot: {
            title: 'Su Akışı – Çark Hızı',
            xLabel: 'Su Akışı (%)',
            yLabel: 'Çark hızı (dev/dk)',
            xMin: 0,
            xMax: 100,
            yMin: 0,
            yMax: 35,
            color: PALETTE.cyan,
            curveFn: (f) => (f / 100) * 30.0,
            point: { x: drive, y: rpm }
          }
        };
      }
      if (scIdx === 2) {
        const { devRedDeg, devVioletDeg, sepDeg } = newtonPrismDispersion(degVal);
        return {
          metrics: [
            { label: 'Bilim İnsanı', value: 'Newton ★', unit: '' },
            { label: 'Tayf Yayılımı (Δθ)', value: fmt(sepDeg, 2), unit: '°' },
            { label: 'Kırmızı / Mor Sapma', value: `${fmt(devRedDeg, 1)}° / ${fmt(devVioletDeg, 1)}°`, unit: '' },
            { label: 'Prizma Açısı', value: fmt(degVal, 0), unit: '°' }
          ],
          headers: ['Prizma Açısı (°)', 'Kırmızı Sapma (°)', 'Mor Sapma (°)', 'Ayrılma Δθ (°)'],
          row: [fmt(degVal, 0), fmt(devRedDeg, 2), fmt(devVioletDeg, 2), fmt(sepDeg, 2)],
          plot: {
            title: 'Prizma Açısı – Renk Ayrışması (Snell, Flint Cam)',
            xLabel: 'Prizma Açısı (°)',
            yLabel: 'Açısal ayrılma Δθ (°)',
            xMin: 10,
            xMax: 55,
            yMin: 0,
            yMax: 4.0,
            color: PALETTE.emerald,
            curveFn: (deg) => newtonPrismDispersion(deg).sepDeg,
            point: { x: degVal, y: sepDeg }
          }
        };
      }
      if (scIdx === 3) {
        const dObjCm = 30;
        const hObjCm = 12;
        const dImgCm = clamp(Number(state.pinholeDist ?? 30), 10, 50);
        const mag = dImgCm / dObjCm;
        const hImgCm = hObjCm * mag;
        return {
          metrics: [
            { label: 'Bilim İnsanı', value: 'İbnülheysem ★', unit: '' },
            { label: 'Görüntü Boyu (hᵢ)', value: fmt(hImgCm, 1), unit: 'cm (Ters)' },
            { label: 'Büyütme (dᵢ/dₒ)', value: fmt(mag, 2), unit: '×' },
            { label: 'Yöntem', value: 'Deneysel Optik', unit: '' }
          ],
          headers: ['Ekran Uzaklığı dᵢ (cm)', 'Büyütme (×)', 'Görüntü Boyu (cm)'],
          row: [fmt(dImgCm, 0), fmt(mag, 2), fmt(hImgCm, 1)],
          plot: {
            title: 'Karanlık Oda: Ekran Uzaklığı – Görüntü Boyu',
            xLabel: 'Ekran Uzaklığı dᵢ (cm)',
            yLabel: 'Görüntü Boyu hᵢ (cm)',
            xMin: 10,
            xMax: 50,
            yMin: 0,
            yMax: 24,
            color: PALETTE.amber,
            curveFn: (di) => hObjCm * (di / dObjCm),
            point: { x: dImgCm, y: hImgCm }
          }
        };
      }
      if (scIdx === 4) {
        const goldPct = clamp(Number(state.alloyPct ?? 70), 0, 100);
        const rho = haziniAlloyDensity(goldPct);
        const wWater = 100 * (1 - 1.0 / rho);
        return {
          metrics: [
            { label: 'Bilim İnsanı', value: 'Hâzinî ★', unit: '' },
            { label: 'Alaşım Özkütlesi', value: fmt(rho, 2), unit: 'g/cm³' },
            { label: 'Suda Ağırlık (100 g)', value: fmt(wWater, 2), unit: 'g-k' },
            { label: 'Altın Oranı', value: fmt(goldPct, 0), unit: '%' }
          ],
          headers: ['Altın Oranı (%)', 'Özkütle (g/cm³)', 'Suda Ağırlık (g-k)'],
          row: [fmt(goldPct, 0), fmt(rho, 2), fmt(wWater, 2)],
          plot: {
            title: 'Hikmet Terazisi: Altın Oranı – Özkütle',
            xLabel: 'Altın Oranı (%)',
            yLabel: 'Özkütle (g/cm³)',
            xMin: 0,
            xMax: 100,
            yMin: 10,
            yMax: 20,
            color: PALETTE.amber,
            curveFn: haziniAlloyDensity,
            point: { x: goldPct, y: rho }
          }
        };
      }
      // scIdx === 5: Albert Einstein Photoelectric Effect
      const freq14 = clamp(Number(state.freq14 ?? 7.4), 4.0, 12.0);
      const ePhoton = H_EV_S_913 * freq14 * 1e14;
      const kMax = Math.max(0, ePhoton - PHI_NA_913);
      return {
        metrics: [
          { label: 'Bilim İnsanı', value: 'Einstein ★', unit: '' },
          { label: 'Foton Enerjisi (hf)', value: fmt(ePhoton, 2), unit: 'eV' },
          { label: 'Maks. Kinetik (K_maks)', value: fmt(kMax, 2), unit: 'eV' },
          { label: 'Elektron Sökülmesi', value: kMax > 0.001 ? 'Var (f > f₀)' : 'Yok (f ≤ f₀)', unit: '' }
        ],
        headers: ['Frekans (×10¹⁴ Hz)', 'Foton Enerjisi (eV)', 'K_maks (eV)'],
        row: [fmt(freq14, 1), fmt(ePhoton, 2), fmt(kMax, 2)],
        plot: {
          title: 'Fotoelektrik Etki: Frekans – K_maks (Na, φ = 2.30 eV)',
          xLabel: 'Frekans (×10¹⁴ Hz)',
          yLabel: 'K_maks (eV)',
          xMin: 4.0,
          xMax: 12.0,
          yMin: 0,
          yMax: 3.0,
          color: PALETTE.violet,
          curveFn: (f) => Math.max(0, H_EV_S_913 * f * 1e14 - PHI_NA_913),
          point: { x: freq14, y: kMax }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.9.1.4 — Fizikte Kariyer Keşfi: Bilim Araştırma Merkezleri Görev Stüdyosu
   * ========================================================================= */
  {
    code: 'FİZ.9.1.4',
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    supports3D: true,
    title: 'Bilimsel Araştırma Merkezleri ve Kariyer Keşfi',
    skill: 'KB2.8 • Sorgulama',
    outcome: 'Bilim ve teknoloji alanında faaliyet gösteren 8 resmî kurumda (ASELSAN, MTA, TENMAK, TUA, TÜBİTAK, CERN, ESA, NASA) fizik bilimiyle ilişkili görevleri, kaynak güvenilirliğini ve kariyer olanaklarını sorgulayabilme.',
    context: 'Kariyer gününde bir araştırma ekibinin işini tanıtacaksın. Bir kurum seç. Orada hangi soruyu çözmek isterdin? Mesleğin fizikle ilişkisini hangi kaynaktan doğrulayabilirsin?',
    study(state) {
      const center = CENTERS_914[state.center];
      const { cards, q: card, solved } = inquiry914(state);
      return {
        title: 'Kariyer günü · ' + center.shortName,
        key: center.shortName,
        nextScreen: 'inquiry',
        reading: state.activeScreen === 'inquiry'
          ? [card.prompt, ...card.options.map((opt, i) => 'ABCD'[i] + ') ' + opt)].join('\n') : '',
        source: this.sources.find(item => item.label.startsWith(center.shortName)),
        records: ['Örnek çalışma · ' + center.project, 'Örnek meslek · ' + center.role,
          ...[...solved].map(i => cards[i].prompt + ' ' + cards[i].options[cards[i].correct])],
        missing: state.activeScreen === 'centers' && solved.size === 0
          ? 'Bir kurum seç. Aşağıya araştırma sorunu yaz ve kurumun yayınlarını incele.'
          : !solved.has(0) ? 'Meslek ve Kaynak sekmesinde 1. kartı çöz. Hangi veri gerekli?'
          : !solved.has(1) ? '2. kartı çöz. Hangi belge iddiayı doğrulamaya yardımcı olur?' : '',
        prompts: ['Bu kurumda çalışan birine ne sormak isterdin?', 'İncelediğin yayının adı veya adresi', 'Soruna nasıl bir yanıt buldun? Bu kaynağa neden güvendin?', center.role + ' hangi işte hangi fizik bilgisini kullanır? Sen hangi becerini geliştirmek isterdin?'],
        review: 'Kurumun yayımladığı bilgi ile kendi meslek yorumunu ayırabildin mi?'
      };
    },
    screens: [
      { id: 'centers', label: '1. Kurum Seç' },
      { id: 'inquiry', label: '2. Meslek ve Kaynak' }
    ],
    steps: [
      'Bir kurum seç ve orada çalışan birine sormak istediğin soruyu yaz.',
      'Kurumun bir yayınını incele. Sayfanın adını, öğrendiğin bilgiyi ve güvenilirlik gerekçeni not al.',
      'Meslek ve Kaynak sekmesindeki ilk iki kartı çöz. Bir fizik bilgisinin bu işte nasıl kullanıldığını açıkla ve kendine bir gelişim hedefi koy.'
    ],
    misconception: 'Fizik okuyanların yalnızca teorik masa başı işler yaptığı sanılır; oysa uydu mühendisliği, jeofizik sismik arama, radar sistemleri, radyasyon güvenliği, parçacık dedektörleri ve uzay uçuş dinamiği doğrudan uygulamalı fizik kariyerleridir.',
    boundary: 'Çekirdek kapsam MEB TYMM’deki 8 kurumla sınırlıdır (ASELSAN, MTA, TENMAK, TUA, TÜBİTAK, CERN, ESA, NASA). Zenginleştirme kapsamında HAVELSAN ve ROKETSAN’daki fizik/mühendislik kariyerleri de araştırılabilir. Yörünge dairesel (v_kaçış ≈ 11,19 km/s), üst kabuk P-dalgası hızı v_P = 5,2 km/s alınmıştır; yer örnekleme (GSD), iz sayısı, radar hedefleri ve geçiş oranı temsili değerlerdir.',
    sources: [
      { label: 'MEB TYMM — 9. Sınıf Fizik 1. Ünite (FİZ.9.1.4)', url: MEB_TYMM_U91_URL },
      { label: 'ASELSAN', url: 'https://www.aselsan.com' },
      { label: 'MTA — Maden Tetkik ve Arama', url: 'https://www.mta.gov.tr' },
      { label: 'TENMAK', url: 'https://www.tenmak.gov.tr' },
      { label: 'TUA — Türkiye Uzay Ajansı', url: 'https://tua.gov.tr' },
      { label: 'TÜBİTAK', url: 'https://www.tubitak.gov.tr' },
      { label: 'CERN', url: 'https://home.cern' },
      { label: 'ESA — Avrupa Uzay Ajansı', url: 'https://www.esa.int' },
      { label: 'NASA', url: 'https://www.nasa.gov' }
    ],
    legend: [
      { color: PALETTE.cyan, label: 'ASELSAN / MTA — Radar ve Yer Bilimleri' },
      { color: PALETTE.emerald, label: 'TUA / TÜBİTAK — Uydu ve Ar-Ge' },
      { color: PALETTE.amber, label: 'TENMAK / CERN — Enerji ve Parçacık' },
      { color: PALETTE.blue, label: 'ESA / NASA — Derin Uzay' }
    ],
    controls: [
      {
        id: 'center',
        label: 'Araştırma Merkezi (8 Kurum)',
        type: 'select',
        default: 0,
        visibleWhen: (st) => (st.activeScreen || 'centers') === 'centers',
        options: CENTERS_914.map((ct, idx) => ({ value: idx, label: ct.name }))
      },
      { id: 'radarKm', label: 'Radar Menzili', min: 50, max: 300, step: 10, default: 200, unit: 'km', visibleWhen: (st) => (st.activeScreen || 'centers') === 'centers' && modeOf914(st) === 'radar' },
      { id: 'geoDepthKm', label: 'Yansıtıcı Tabaka Derinliği', min: 1, max: 12, step: 0.5, default: 5, unit: 'km', visibleWhen: (st) => (st.activeScreen || 'centers') === 'centers' && modeOf914(st) === 'geo' },
      { id: 'shieldCm', label: 'Kurşun Zırh Kalınlığı', min: 0, max: 20, step: 1, default: 12, unit: 'cm', visibleWhen: (st) => (st.activeScreen || 'centers') === 'centers' && modeOf914(st) === 'shield' },
      { id: 'altKm', label: 'Yörünge Yüksekliği', min: 500, max: 3500, step: 100, default: 2000, unit: 'km', visibleWhen: (st) => (st.activeScreen || 'centers') === 'centers' && modeOf914(st) === 'orbit' },
      { id: 'beamTeV', label: 'Çarpışma Enerjisi', min: 1, max: 14, step: 0.5, default: 8.5, unit: 'TeV', visibleWhen: (st) => (st.activeScreen || 'centers') === 'centers' && modeOf914(st) === 'lhc' },
      { id: 'rocketVel', label: 'Fırlatma Hızı (v)', min: 7.0, max: 12.0, step: 0.2, default: 10.6, unit: 'km/s', visibleWhen: (st) => (st.activeScreen || 'centers') === 'centers' && modeOf914(st) === 'space' },
      { id: 'precision', label: 'Sensör Hassasiyeti', min: 1, max: 5, step: 1, default: 3, unit: 'svy', visibleWhen: (st) => (st.activeScreen || 'centers') === 'centers' && ['orbit', 'lhc', 'radar'].includes(modeOf914(st)) },
      {
        id: 'inquiryIdx',
        label: 'Sorgulama Kartı',
        type: 'select',
        default: 0,
        visibleWhen: (st) => st.activeScreen === 'inquiry',
        options: INQUIRY_DECKS[0].map((q, idx) => ({
          value: idx, label: idx < 2 ? (idx + 1) + '. ' + q.tag : 'Ek kart ' + (idx - 1) + ' · ' + (idx < 5 ? 'Kariyer' : 'Kaynak')
        }))
      },
      {
        id: 'inquiryChoice',
        label: 'Seçimin',
        type: 'select',
        default: -1,
        visibleWhen: (st) => st.activeScreen === 'inquiry',
        options: [
          { value: -1, label: 'Yanıt seç (A–D)...' },
          { value: 0, label: 'A seçeneği' },
          { value: 1, label: 'B seçeneği' },
          { value: 2, label: 'C seçeneği' },
          { value: 3, label: 'D seçeneği' }
        ]
      }
    ],
    presets: [
      { label: 'ASELSAN — Hava Radarı', values: { center: 0, radarKm: 240, precision: 4 } },
      { label: 'MTA — Sismik Araştırma', values: { center: 1, geoDepthKm: 6.5 } },
      { label: 'TENMAK — Radyasyon Zırhı', values: { center: 2, shieldCm: 6 } },
      { label: 'TUA / TÜBİTAK — Uydu', values: { center: 4, altKm: 1600, precision: 4 } },
      { label: 'CERN — Hızlandırıcı', values: { center: 5, beamTeV: 13.0, precision: 5 } },
      { label: 'ESA / NASA — Kaçış Hızı', values: { center: 7, rocketVel: 11.4 } }
    ],
    probe: {
      question: 'Yer altı maden ve diri fay haritalaması yapan bir jeofizik mühendisi ile atom altı parçacık çarpışmalarını inceleyen bir yüksek enerji fizikçisinin çalışması en çok hangi kurum çiftiyle örtüşür?',
      options: [
        'MTA — CERN',
        'ASELSAN — TUA',
        'TENMAK — NASA',
        'ESA — TÜBİTAK UME'
      ],
      correct: 0,
      explanation: 'MTA yer altı kaynakları ve diri fay araştırmalarını (jeofizik/sismik), CERN ise Büyük Hadron Çarpıştırıcısı’nda yüksek enerji ve parçacık fiziği araştırmalarını yürütür.'
    },
    init(state) {
      state.angle = 0;
      state.time = 0;
      state.burst = 0;
    },
    onControlChange(state, id) {
      if (id === 'center' || id === 'preset') {
        state.inquiryIdx = 0;
        state.inquiryChoice = -1;
      } else if (id === 'inquiryIdx') {
        state.inquiryChoice = -1;
      } else if (id === 'inquiryChoice') {
        const { q, qIdx, solved } = inquiry914(state);
        if (Number(state.inquiryChoice) === q.correct) solved.add(qIdx);
      }
    },
    update(state, dt) {
      const mode = modeOf914(state);
      const { value, fraction: p } = researchSetup(state, mode);
      state.time = (state.time || 0) + dt;
      if (mode === 'orbit') {
        const radiusKm = R_EARTH / 1000 + value;
        const speed = 1500 * orbitalSpeed(value) / radiusKm;
        state.angle = ((state.angle || 0) + dt * speed) % (Math.PI * 2);
      } else if (mode === 'lhc') {
        const speed = lerp(1.8, 4.2, p);
        const prev = state.angle || 0;
        state.angle = (prev + dt * speed) % (Math.PI * 2);
        if ((Math.sin(prev) <= 0.96 && Math.sin(state.angle) > 0.96)
          || (Math.sin(prev) >= -0.96 && Math.sin(state.angle) < -0.96)) {
          state.burst = 1.0;
        }
        state.burst = Math.max(0, (state.burst || 0) - dt * 2.1);
      } else if (mode === 'radar') {
        const sweepSpeed = 1.15 + (state.precision || 3) * 0.22;
        state.angle = ((state.angle || 0) + dt * sweepSpeed) % (Math.PI * 2);
      } else {
        state.angle = ((state.angle || 0) + dt * 2.4) % (Math.PI * 2);
      }
    },
    render2D(lab, state) {
      lab.setView(0, 0.05, 15.6);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const c = lab.colors;

      if (state.activeScreen === 'inquiry') {
        const { q, qIdx, cards, solved } = inquiry914(state);
        const choice = Math.round(Number(state.inquiryChoice ?? -1));
        const isRight = choice === q.correct;

        const pC = lab.toScreen(0, 0.15);
        const cw = 540;
        const ch = 296;
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)';
        ctx.strokeStyle = choice === -1 ? PALETTE.cyan : (isRight ? PALETTE.emerald : PALETTE.amber);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(pC.x - cw * 0.5, pC.y - ch * 0.5, cw, ch, 14);
        ctx.fill();
        ctx.stroke();

        const lx = pC.x - cw * 0.5 + 24;
        let ly = pC.y - ch * 0.5 + 30;
        ctx.fillStyle = PALETTE.cyan;
        ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`KART ${qIdx + 1}/${cards.length} · ${q.tag.toUpperCase()}   (Çözülen: ${solved.size}/${cards.length})`, lx, ly);
        ly += 22;
        ctx.fillStyle = lab.isDark ? '#f8fafc' : '#0f172a';
        ctx.font = '700 13.5px "Outfit", system-ui, sans-serif';
        wrapText91(ctx, q.prompt, cw - 48).slice(0, 3).forEach((ln) => {
          ctx.fillText(ln, lx, ly);
          ly += 18;
        });
        ly += 8;
        const letters = ['A', 'B', 'C', 'D'];
        q.options.forEach((opt, i) => {
          const picked = choice === i;
          const bg = picked
            ? (isRight ? 'rgba(16, 185, 129, 0.22)' : 'rgba(245, 158, 11, 0.22)')
            : (lab.isDark ? 'rgba(30, 41, 59, 0.72)' : 'rgba(241, 245, 249, 0.9)');
          ctx.fillStyle = bg;
          ctx.strokeStyle = picked ? (isRight ? PALETTE.emerald : PALETTE.amber) : 'transparent';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(lx, ly, cw - 48, 28, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = lab.isDark ? '#e2e8f0' : '#1e293b';
          ctx.font = picked ? '700 11.5px "Outfit", system-ui, sans-serif' : '500 11.5px "Outfit", system-ui, sans-serif';
          ctx.fillText(`${letters[i]}) ${opt}`, lx + 10, ly + 18, cw - 90);
          const point = lab.toWorld(lx + cw - 66, ly + 14);
          lab.registerHandle(`inq_pick_${i}`, point.x, point.y, () => {}, {
            radius: 16,
            color: picked ? (isRight ? PALETTE.emerald : PALETTE.amber) : PALETTE.cyan,
            hint: `Seç: ${letters[i]}`,
            onRelease: () => {
              state.inquiryChoice = i;
              if (i === q.correct) solved.add(qIdx);
              state.syncUI?.();
            }
          });
          ly += 34;
        });

        const fbY = pC.y + ch * 0.5 - 38;
        ctx.fillStyle = choice === -1 ? (lab.isDark ? '#94a3b8' : '#475569') : (isRight ? PALETTE.emerald : PALETTE.amber);
        ctx.font = '600 11px "Outfit", system-ui, sans-serif';
        const fbMsg = choice === -1
          ? 'Ayarlar panelindeki "Seçimin" menüsünden A–D arasında bir yanıt seç.'
          : `${isRight ? '✓ Doğru: ' : '◎ Tekrar dene: '}${q.feedback}`;
        wrapText91(ctx, fbMsg, cw - 48).slice(0, 2).forEach((ln, idx) => {
          ctx.fillText(ln, lx, fbY + idx * 14);
        });
        ctx.restore();
        lab.registerScrubHandle(
          'inquiry_next',
          0,
          -2.85,
          (dxPx, _dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : qIdx;
            const next = clamp(Math.round(base + dxPx / 48), 0, cards.length - 1);
            if (state.inquiryIdx !== next) state.inquiryChoice = -1;
            state.inquiryIdx = next;
            state.syncUI?.();
          },
          { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Soru değiştir', getValue: () => qIdx }
        );
        return;
      }

      const cIdx = clamp(Math.round(Number(state.center ?? 0)), 0, CENTERS_914.length - 1);
      const info = CENTERS_914[cIdx];
      const { value, fraction: p } = researchSetup(state, info.mode);
      const prec = clamp(Number(state.precision) || 3, 1, 5);
      const ang = state.angle || 0;
      const t = state.time || 0;

      // Studio mission console base bench
      lab.drawLabBench(-3.3, -7.6, 7.6, { thickness: 0.42, ticks: true });

      if (info.mode === 'orbit') {
        // Distinct scenarios: TUA (#3: Lunar orbital transfer) vs TÜBİTAK (#4: Earth-observation swath)
        const isTua = cIdx === 3;
        const vOrb = orbitalSpeed(value);
        const swathKm = Math.round(120 + p * 680);
        const visR = lerp(1.75, 3.05, p);
        const cp = lab.toScreen(isTua ? -1.4 : -0.8, 0.15);
        const er = 1.08 * lab.scale;

        ctx.save();
        if (isTua) {
          // Lunar gateway target on upper-right for TUA National Space Mission
          const pMoon = lab.toScreen(2.25, 1.85);
          const mr = 0.42 * lab.scale;
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cp.x + visR * lab.scale * 0.45, cp.y - visR * lab.scale * 0.85);
          ctx.quadraticCurveTo(cp.x + 80, pMoon.y - 42, pMoon.x - mr, pMoon.y);
          ctx.stroke();
          ctx.setLineDash([]);
          const mG = ctx.createRadialGradient(pMoon.x - 4, pMoon.y - 4, 2, pMoon.x, pMoon.y, mr);
          mG.addColorStop(0, '#f8fafc');
          mG.addColorStop(0.7, '#94a3b8');
          mG.addColorStop(1, '#475569');
          ctx.fillStyle = mG;
          ctx.beginPath();
          ctx.arc(pMoon.x, pMoon.y, mr, 0, Math.PI * 2);
          ctx.fill();
        }
        // Dashed orbit path
        ctx.strokeStyle = info.color;
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, visR * lab.scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Earth atmosphere glow
        const atmG = ctx.createRadialGradient(cp.x, cp.y, er * 0.85, cp.x, cp.y, er * 1.32);
        atmG.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
        atmG.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = atmG;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, er * 1.32, 0, Math.PI * 2);
        ctx.fill();

        // Satellite position
        const sx = (isTua ? -1.4 : -0.8) + visR * Math.cos(ang);
        const sy = 0.15 + visR * Math.sin(ang);
        const spSat = lab.toScreen(sx, sy);

        // Translucent green ground-scan swath cone from satellite to Earth surface
        const coneHalfAngle = lerp(0.24, 0.46, p);
        const toEarthAng = Math.atan2(cp.y - spSat.y, cp.x - spSat.x);
        const distToSurface = Math.max(10, visR * lab.scale - er * 0.92);
        const leftX = spSat.x + Math.cos(toEarthAng - coneHalfAngle) * distToSurface;
        const leftY = spSat.y + Math.sin(toEarthAng - coneHalfAngle) * distToSurface;
        const rightX = spSat.x + Math.cos(toEarthAng + coneHalfAngle) * distToSurface;
        const rightY = spSat.y + Math.sin(toEarthAng + coneHalfAngle) * distToSurface;
        const coneG = ctx.createLinearGradient(spSat.x, spSat.y, (leftX + rightX) / 2, (leftY + rightY) / 2);
        coneG.addColorStop(0, isTua ? 'rgba(239, 68, 68, 0.46)' : 'rgba(16, 185, 129, 0.50)');
        coneG.addColorStop(1, 'rgba(16, 185, 129, 0.10)');
        ctx.fillStyle = coneG;
        ctx.beginPath();
        ctx.moveTo(spSat.x, spSat.y);
        ctx.lineTo(leftX, leftY);
        ctx.lineTo(rightX, rightY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isTua ? 'rgba(248, 113, 113, 0.65)' : `rgba(110, 231, 183, ${(0.25 + prec * 0.1).toFixed(2)})`;
        ctx.lineWidth = 1;
        for (let b = 0; b < prec; b++) {
          const fracB = prec === 1 ? 0 : (b / (prec - 1)) * 2 - 1;
          const bx = spSat.x + Math.cos(toEarthAng + fracB * coneHalfAngle * 0.85) * distToSurface;
          const by = spSat.y + Math.sin(toEarthAng + fracB * coneHalfAngle * 0.85) * distToSurface;
          ctx.beginPath();
          ctx.moveTo(spSat.x, spSat.y);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }

        // 3D shaded Earth
        const earthG = ctx.createRadialGradient(cp.x - er * 0.32, cp.y - er * 0.32, 4, cp.x, cp.y, er);
        earthG.addColorStop(0, '#38bdf8');
        earthG.addColorStop(0.58, '#0284c7');
        earthG.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = earthG;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, er, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(cp.x - 14, cp.y - 9, 15, 0, Math.PI * 2);
        ctx.arc(cp.x + 15, cp.y + 11, 12, 0, Math.PI * 2);
        ctx.fill();

        // Spacecraft with gold foil bus & blue photovoltaic wings
        ctx.translate(spSat.x, spSat.y);
        ctx.rotate(-ang);
        ctx.fillStyle = isTua ? '#dc2626' : '#1d4ed8';
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-24, -4.5, 16, 9);
        ctx.strokeRect(-24, -4.5, 16, 9);
        ctx.fillRect(8, -4.5, 16, 9);
        ctx.strokeRect(8, -4.5, 16, 9);
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#fef08a';
        ctx.beginPath();
        ctx.roundRect(-6.5, -6.5, 13, 13, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        lab.drawAnalogGauge(5.1, 1.15, 1.05, vOrb, 8.5, 'Yörünge Hızı', 'km/s', info.color, false);
        lab.drawAnalogGauge(5.1, -1.45, 0.95, swathKm, 900, 'Tarama Genişliği', 'km', PALETTE.emerald, false);
        lab.drawVector(sx, sy, -Math.sin(ang) * 1.25, Math.cos(ang) * 1.25, { color: PALETTE.emerald, label: 'Hız' });
        if (isTua) lab.queueLabel('Ay Hedef Yörüngesi', 2.25, 2.55, { color: PALETTE.emerald });
      } else if (info.mode === 'lhc') {
        // CERN: Superconducting accelerator ring + detector collision shower
        const visR = 2.45;
        const cp = lab.toScreen(-0.8, 0.15);
        const rPx = visR * lab.scale;
        const energyTeV = value;
        const tracks = simulatedTrackCount(energyTeV, prec);

        ctx.save();
        // Cryostat tunnel glow
        const tunG = ctx.createRadialGradient(cp.x, cp.y, Math.max(0, rPx - 16), cp.x, cp.y, rPx + 16);
        tunG.addColorStop(0, 'rgba(139, 92, 246, 0)');
        tunG.addColorStop(0.5, 'rgba(139, 92, 246, 0.34)');
        tunG.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.strokeStyle = tunG;
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = info.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
        ctx.stroke();

        // 8 superconducting blue dipoles + 4 amber detector stations
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const mx = cp.x + Math.cos(a) * rPx;
          const my = cp.y - Math.sin(a) * rPx;
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(-a);
          if (k % 2 === 0) {
            ctx.fillStyle = '#d97706';
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(-9, -7, 18, 14, 3);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = '#2563eb';
            ctx.strokeStyle = '#93c5fd';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.roundRect(-6, -9, 12, 18, 4);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        // Counter-rotating luminous proton bunches
        const sp1 = lab.toScreen(-0.8 + visR * Math.cos(ang), 0.15 + visR * Math.sin(ang));
        const sp2 = lab.toScreen(-0.8 + visR * Math.cos(-ang + Math.PI), 0.15 + visR * Math.sin(-ang + Math.PI));
        [[sp1, PALETTE.amber], [sp2, PALETTE.cyan]].forEach(([sp, col]) => {
          const g = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, 14);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.42, col);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 14, 0, Math.PI * 2);
          ctx.fill();
        });

        // Central circular detector preview displaying collision shower tracks!
        const detR = rPx * 0.56;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, detR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const pulse = 0.45 + 0.55 * Math.max(state.burst || 0, 0.35 + 0.3 * Math.sin(t * 4));
        const rayCount = Math.min(24, Math.max(6, Math.round(tracks * 0.55)));
        for (let i = 0; i < rayCount; i++) {
          const ta = (i * Math.PI * 2) / rayCount + 0.18 * Math.sin(i * 3.1);
          const len = detR * (0.48 + 0.44 * ((i * 7) % 5) / 4) * pulse;
          const curve = (i % 2 === 0 ? 1 : -1) * 16;
          ctx.strokeStyle = i % 3 === 0 ? '#f59e0b' : (i % 3 === 1 ? '#38bdf8' : '#c084fc');
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cp.x, cp.y);
          ctx.quadraticCurveTo(
            cp.x + Math.cos(ta + 0.25) * len * 0.55 + curve * 0.25,
            cp.y + Math.sin(ta + 0.25) * len * 0.55,
            cp.x + Math.cos(ta) * len,
            cp.y + Math.sin(ta) * len
          );
          ctx.stroke();
        }
        // Collision core flash
        const coreG = ctx.createRadialGradient(cp.x, cp.y, 1, cp.x, cp.y, 18 * pulse);
        coreG.addColorStop(0, '#ffffff');
        coreG.addColorStop(0.5, 'rgba(250, 204, 21, 0.75)');
        coreG.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = coreG;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 18 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        lab.drawAnalogGauge(5.1, 1.15, 1.05, energyTeV, 15, 'Çarpışma Enerjisi', 'TeV', info.color, false);
        lab.drawAnalogGauge(5.1, -1.45, 0.95, tracks, 55, 'Parçacık İzi', 'adet', PALETTE.amber, false);
      } else if (info.mode === 'radar') {
        // ASELSAN: Active Phased-Array Air Defense PPI Radar Console
        const cp = lab.toScreen(-0.8, 0.15);
        const radR = 2.65 * lab.scale;
        const maxRangeKm = value;
        const activeR = radR * maxRangeKm / RESEARCH_RANGES.radar.max;

        ctx.save();
        // Dark radar bezel & phosphor display
        const bezelG = ctx.createRadialGradient(cp.x, cp.y, radR * 0.1, cp.x, cp.y, radR * 1.08);
        bezelG.addColorStop(0, '#042f2e');
        bezelG.addColorStop(0.85, '#021c1e');
        bezelG.addColorStop(1, '#1e293b');
        ctx.fillStyle = bezelG;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, radR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Concentric range rings & crosshairs
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.28)';
        ctx.lineWidth = 1.2;
        for (let r = 1; r <= 4; r++) {
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, (radR * r) / 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(cp.x - radR, cp.y);
        ctx.lineTo(cp.x + radR, cp.y);
        ctx.moveTo(cp.x, cp.y - radR);
        ctx.lineTo(cp.x, cp.y + radR);
        ctx.stroke();

        // Active range ring highlight
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, activeR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Sweeping phosphor green radar wedge
        const sweepSteps = 18;
        for (let s = 0; s < sweepSteps; s++) {
          const a0 = ang - (s * 0.045);
          const a1 = a0 - 0.048;
          ctx.fillStyle = `rgba(16, 185, 129, ${(0.34 * (1 - s / sweepSteps)).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(cp.x, cp.y);
          ctx.arc(cp.x, cp.y, activeR, -a0, -a1, false);
          ctx.closePath();
          ctx.fill();
        }
        // Leading sweep line
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y);
        ctx.lineTo(cp.x + Math.cos(ang) * activeR, cp.y - Math.sin(ang) * activeR);
        ctx.stroke();

        // 4 aerial targets orbiting slowly; flare when inside active range and swept!
        let detectedCount = 0;
        RADAR_TARGETS.forEach((tg) => {
          const tR = radR * tg.rFrac;
          if (tg.rFrac * RESEARCH_RANGES.radar.max <= maxRangeKm) {
            detectedCount++;
            const ta = ((tg.baseA + t * tg.speed) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            const diff = ((ang - ta) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            const glow = Math.max(0.28, 1 - diff / 3.2);
            const tx = cp.x + Math.cos(ta) * tR;
            const ty = cp.y - Math.sin(ta) * tR;

            ctx.fillStyle = `rgba(34, 211, 238, ${glow.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(tx, ty, 5.5, 0, Math.PI * 2);
            ctx.fill();
            // Lock-on ring tightens with radar precision (1..5)
            const lockR = (11 + (1 - glow) * 6) * (1.35 - prec * 0.14);
            ctx.strokeStyle = prec >= 4 ? `rgba(52, 211, 153, ${(glow * 0.95).toFixed(2)})` : `rgba(250, 204, 21, ${(glow * 0.9).toFixed(2)})`;
            ctx.lineWidth = prec >= 4 ? 2.0 : 1.5;
            ctx.setLineDash(prec >= 4 ? [] : [3, 3]);
            ctx.beginPath();
            ctx.arc(tx, ty, lockR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            if (prec >= 4) {
              ctx.strokeStyle = `rgba(52, 211, 153, ${(glow * 0.8).toFixed(2)})`;
              ctx.beginPath();
              ctx.moveTo(tx - lockR - 3, ty); ctx.lineTo(tx - lockR + 2, ty);
              ctx.moveTo(tx + lockR - 2, ty); ctx.lineTo(tx + lockR + 3, ty);
              ctx.moveTo(tx, ty - lockR - 3); ctx.lineTo(tx, ty - lockR + 2);
              ctx.moveTo(tx, ty + lockR - 2); ctx.lineTo(tx, ty + lockR + 3);
              ctx.stroke();
            }
          }
        });
        ctx.restore();

        lab.drawAnalogGauge(5.1, 1.15, 1.05, maxRangeKm, 350, 'Radar Menzili', 'km', info.color, false);
        lab.drawAnalogGauge(5.1, -1.45, 0.95, detectedCount, 4, 'Tespit Edilen', 'hedef', PALETTE.emerald, false);
      } else if (info.mode === 'shield') {
        // TENMAK: Medical Isotope Radiation Shielding & Geiger Safety Console
        const thickCm = value;
        const doseRate = simulatedDoseRate(thickCm); // µSv/h
        const lowReading = doseRate < 10;

        // Isotope source collimator on left
        const srcPos = lab.toScreen(-5.4, 0.25);
        const wallPos = lab.toScreen(-1.1, 0.25);
        const detPos = lab.toScreen(2.7, 0.25);
        const wallW = p * 78;

        ctx.save();
        // Metallic support stands anchoring source, shield barrier, and detector flush to bench (-3.3)
        const benchSy = lab.toScreen(0, -3.3).y;
        const drawStand = (xPx, topPx, baseW) => {
          ctx.fillStyle = '#475569';
          ctx.fillRect(xPx - 5, topPx, 10, Math.max(0, benchSy - topPx));
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(xPx - baseW * 0.5, benchSy - 6, baseW, 6);
        };
        drawStand(srcPos.x, srcPos.y + 36, 44);
        if (state.shieldCm > 0.1) drawStand(wallPos.x, wallPos.y + 84, Math.max(36, wallW + 12));
        drawStand(detPos.x, detPos.y + 44, 42);

        // Lead source housing
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(srcPos.x - 36, srcPos.y - 36, 72, 72, 10);
        ctx.fill();
        ctx.stroke();

        // Glowing isotope core
        const isoG = ctx.createRadialGradient(srcPos.x + 12, srcPos.y, 2, srcPos.x + 12, srcPos.y, 24);
        isoG.addColorStop(0, '#fef08a');
        isoG.addColorStop(0.5, '#f59e0b');
        isoG.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = isoG;
        ctx.beginPath();
        ctx.arc(srcPos.x + 12, srcPos.y, 24, 0, Math.PI * 2);
        ctx.fill();

        // Incident high-energy rays from source to exact shield wall front face
        const inEnd = wallPos.x - wallW / 2;
        for (let r = -2; r <= 2; r++) {
          const yOff = r * 14;
          const phase = (t * 90 + r * 18) % 60;
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let x = srcPos.x + 32; x < inEnd; x += 6) {
            const wy = srcPos.y + yOff + Math.sin((x - phase) * 0.16) * 4.5;
            if (x === srcPos.x + 32) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.lineTo(inEnd, srcPos.y + yOff + Math.sin((inEnd - phase) * 0.16) * 4.5);
          ctx.stroke();
        }

        // Adjustable lead shielding barrier (hidden cleanly at 0 cm)
        if (state.shieldCm > 0.1) {
          const wallG = ctx.createLinearGradient(wallPos.x - wallW / 2, 0, wallPos.x + wallW / 2, 0);
          wallG.addColorStop(0, '#475569');
          wallG.addColorStop(0.5, '#94a3b8');
          wallG.addColorStop(1, '#334155');
          ctx.fillStyle = wallG;
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(wallPos.x - wallW / 2, wallPos.y - 84, wallW, 168, 6);
          ctx.fill();
          ctx.stroke();
        }

        // Attenuated rays passing from shield rear face to exact Geiger detector face
        const passRatio = clamp(doseRate / 100, 0.04, 1);
        const passedLines = Math.max(1, Math.round(passRatio * 5));
        const outStart = wallPos.x + wallW / 2;
        const outEnd = detPos.x - 24;
        for (let i = 0; i < passedLines; i++) {
          const yOff = (i - (passedLines - 1) / 2) * 16;
          const phase = (t * 90 + i * 21) % 60;
          ctx.strokeStyle = lowReading
            ? `rgba(16, 185, 129, ${(0.35 + passRatio * 0.5).toFixed(2)})`
            : `rgba(239, 68, 68, ${(0.45 + passRatio * 0.5).toFixed(2)})`;
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          for (let x = outStart; x < outEnd; x += 6) {
            const wy = detPos.y + yOff + Math.sin((x - phase) * 0.16) * 3.5;
            if (x === outStart) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.lineTo(outEnd, detPos.y + yOff + Math.sin((outEnd - phase) * 0.16) * 3.5);
          ctx.stroke();
        }

        // Cylindrical Geiger-Müller detector probe on right
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = lowReading ? PALETTE.emerald : PALETTE.red;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(detPos.x - 24, detPos.y - 44, 48, 88, 12);
        ctx.fill();
        ctx.stroke();

        // Live status LED on detector
        ctx.fillStyle = lowReading ? '#10b981' : '#ef4444';
        ctx.beginPath();
        ctx.arc(detPos.x, detPos.y - 20, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        lab.drawAnalogGauge(5.4, 1.15, 1.05, doseRate, 100, 'Geçen Oran', '%', lowReading ? PALETTE.emerald : PALETTE.red, false);
        lab.drawAnalogGauge(5.4, -1.45, 0.95, thickCm, RESEARCH_RANGES.shield.max, 'Kurşun Zırh', 'cm', info.color, false);
        lab.queueLabel('İzotop Kaynağı', -5.4, -1.65, { color: PALETTE.amber });
        lab.queueLabel(`Kurşun Zırh (${fmt(thickCm, 1)} cm)`, -1.1, -2.55, { color: c.text });
        lab.queueLabel('Temsili dedektör okuması', 2.7, -1.65, { color: lowReading ? PALETTE.emerald : PALETTE.red });
      }

      if (info.mode === 'geo') {
        // MTA: Seismic reflection survey across underground rock strata
        const depthKm = value;
        const tEcho = seismicEchoSec(depthKm);
        const leftX = -6.4;
        const rightX = 3.2;
        const surfY = 1.65;
        const botY = -2.95;
        const reflY = lerp(0.95, -2.55, (depthKm - 1) / 11);

        const pTL = lab.toScreen(leftX, surfY);
        const pBR = lab.toScreen(rightX, botY);
        const pRefl = lab.toScreen(leftX, reflY);
        const wPx = pBR.x - pTL.x;
        const hPx = pBR.y - pTL.y;

        ctx.save();
        // Rock layers
        ctx.fillStyle = lab.isDark ? '#422006' : '#d6b48c';
        ctx.fillRect(pTL.x, pTL.y, wPx, hPx);
        ctx.fillStyle = lab.isDark ? '#57534e' : '#a8a29e';
        ctx.fillRect(pTL.x, pTL.y + (pRefl.y - pTL.y) * 0.48, wPx, pBR.y - (pTL.y + (pRefl.y - pTL.y) * 0.48));
        // Target reflective mineral / fault stratum
        ctx.fillStyle = lab.isDark ? '#b45309' : '#d97706';
        ctx.fillRect(pTL.x, pRefl.y, wPx, 16);
        ctx.fillStyle = lab.isDark ? '#292524' : '#78716c';
        ctx.fillRect(pTL.x, pRefl.y + 16, wPx, Math.max(0, pBR.y - (pRefl.y + 16)));
        // Surface grass/soil line
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(pTL.x, pTL.y);
        ctx.lineTo(pBR.x, pTL.y);
        ctx.stroke();

        // Seismic source truck on left-center
        const srcX = -3.4;
        const pSrc = lab.toScreen(srcX, surfY);
        ctx.fillStyle = PALETTE.orange;
        ctx.beginPath();
        ctx.roundRect(pSrc.x - 24, pSrc.y - 22, 48, 20, 4);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(pSrc.x - 14, pSrc.y - 2, 5, 0, Math.PI * 2);
        ctx.arc(pSrc.x + 14, pSrc.y - 2, 5, 0, Math.PI * 2);
        ctx.fill();

        // Geophone array on surface
        const geoXs = [-1.4, -0.2, 1.0, 2.2];
        const midGeoX = 0.4;
        const pMidRefl = lab.toScreen((srcX + midGeoX) * 0.5, reflY);
        const pMidGeo = lab.toScreen(midGeoX, surfY);
        geoXs.forEach((gx) => {
          const pg = lab.toScreen(gx, surfY);
          ctx.fillStyle = PALETTE.cyan;
          ctx.beginPath();
          ctx.moveTo(pg.x, pg.y + 2);
          ctx.lineTo(pg.x - 6, pg.y - 11);
          ctx.lineTo(pg.x + 6, pg.y - 11);
          ctx.closePath();
          ctx.fill();
        });

        // Downward & reflected P-wave ray path + animated pulse dot
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pSrc.x, pSrc.y);
        ctx.lineTo(pMidRefl.x, pMidRefl.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.beginPath();
        ctx.moveTo(pMidRefl.x, pMidRefl.y);
        ctx.lineTo(pMidGeo.x, pMidGeo.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Expanding seismic arcs
        ctx.beginPath();
        ctx.rect(pTL.x, pTL.y, wPx, Math.max(0, pRefl.y - pTL.y));
        ctx.clip();
        const maxR = Math.hypot(pMidRefl.x - pSrc.x, pMidRefl.y - pSrc.y);
        for (let k = 0; k < 3; k++) {
          const u = ((t * 0.55) + k / 3) % 1;
          ctx.strokeStyle = `rgba(251, 146, 60, ${(1 - u) * 0.65})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pSrc.x, pSrc.y, u * maxR, 0, Math.PI);
          ctx.stroke();
        }
        ctx.restore();

        const pulseU = (t / Math.max(0.6, tEcho * 0.55)) % 1;
        const px = pulseU < 0.5 ? lerp(pSrc.x, pMidRefl.x, pulseU * 2) : lerp(pMidRefl.x, pMidGeo.x, (pulseU - 0.5) * 2);
        const py = pulseU < 0.5 ? lerp(pSrc.y, pMidRefl.y, pulseU * 2) : lerp(pMidRefl.y, pMidGeo.y, (pulseU - 0.5) * 2);
        ctx.save();
        ctx.fillStyle = pulseU < 0.5 ? PALETTE.orange : PALETTE.cyan;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        lab.drawAnalogGauge(5.3, 1.15, 1.05, tEcho, 5.0, 'Yansıma Süresi', 's', info.color, false);
        lab.drawAnalogGauge(5.3, -1.45, 0.95, depthKm, 12, 'Derinlik', 'km', PALETTE.amber, false);
        // Live P-wave seismogram trace inset at top-right of geological cross-section
        const pSeis = lab.toScreen(1.4, 2.75);
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
        ctx.strokeStyle = PALETTE.orange;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(pSeis.x - 86, pSeis.y - 24, 172, 48, 7);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let sx = 0; sx <= 152; sx += 3) {
          const u = sx / 152;
          const env = Math.exp(-Math.pow((u - ((t * 0.45) % 1)) * 7, 2));
          const sy = pSeis.y + 4 + Math.sin(sx * 0.55 - t * 14) * env * 12;
          if (sx === 0) ctx.moveTo(pSeis.x - 76 + sx, sy);
          else ctx.lineTo(pSeis.x - 76 + sx, sy);
        }
        ctx.stroke();
        ctx.fillStyle = lab.isDark ? '#cbd5e1' : '#334155';
        ctx.font = '700 9px "Outfit", system-ui, sans-serif';
        ctx.fillText('Sismogram (P-Dalgası)', pSeis.x - 76, pSeis.y - 12);
        ctx.restore();
        lab.queueLabel('Sismik Kaynak', srcX, surfY + 0.85, { color: PALETTE.orange, plain: true });
        lab.queueLabel('Jeofon Dizisi', 0.4, surfY + 0.85, { color: PALETTE.cyan, plain: true });
        lab.queueLabel(`Yansıtıcı tabaka (${fmt(depthKm, 1)} km)`, -1.6, reflY - 0.35, { color: '#fef3c7', plain: true });
      }

      if (info.mode === 'space') {
        // ESA (#6: Deep-space icy-planet/asteroidal flyby) vs NASA (#7: Moon-Mars transfer)
        const isEsa = cIdx === 6;
        const bayTL = lab.toScreen(-7.7, 3.7);
        const bayBR = lab.toScreen(7.7, -3.3);
        drawSkyBackdrop(ctx, bayTL.x, bayTL.y, bayBR.x - bayTL.x, bayBR.y - bayTL.y, {
          mode: 'space',
          t,
          dark: true,
          horizonFrac: 1
        });
        const vLaunch = value;
        const vEsc = 11.19;
        const vCirc = 7.91;
        const escaped = vLaunch >= vEsc;
        const inOrbit = vLaunch >= vCirc && !escaped;
        const pEarth = lab.toScreen(-4.1, -0.35);
        const pMoon = lab.toScreen(2.15, 1.45);
        const er = 1.05 * lab.scale;
        const mr = (isEsa ? 0.52 : 0.42) * lab.scale;

        ctx.save();
        // Earth with atmosphere glow
        const atmG = ctx.createRadialGradient(pEarth.x, pEarth.y, er * 0.85, pEarth.x, pEarth.y, er * 1.35);
        atmG.addColorStop(0, 'rgba(56, 189, 248, 0.40)');
        atmG.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = atmG;
        ctx.beginPath();
        ctx.arc(pEarth.x, pEarth.y, er * 1.35, 0, Math.PI * 2);
        ctx.fill();
        const eG = ctx.createRadialGradient(pEarth.x - er * 0.3, pEarth.y - er * 0.3, 4, pEarth.x, pEarth.y, er);
        eG.addColorStop(0, '#38bdf8');
        eG.addColorStop(0.6, '#0284c7');
        eG.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = eG;
        ctx.beginPath();
        ctx.arc(pEarth.x, pEarth.y, er, 0, Math.PI * 2);
        ctx.fill();

        // Target Moon (NASA) or Deep-Space Ice World (ESA)
        const mG = ctx.createRadialGradient(pMoon.x - 5, pMoon.y - 5, 2, pMoon.x, pMoon.y, mr);
        if (isEsa) {
          mG.addColorStop(0, '#e0f2fe');
          mG.addColorStop(0.6, '#38bdf8');
          mG.addColorStop(1, '#1e3a8a');
        } else {
          mG.addColorStop(0, '#fed7aa');
          mG.addColorStop(0.6, '#ea580c');
          mG.addColorStop(1, '#7c2d12');
        }
        ctx.fillStyle = mG;
        ctx.beginPath();
        ctx.arc(pMoon.x, pMoon.y, mr, 0, Math.PI * 2);
        ctx.fill();

        // Trajectory path based on vLaunch
        const uShip = (t * 0.36) % 1;
        let shipX = pEarth.x;
        let shipY = pEarth.y - er;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 4]);
        if (escaped) {
          ctx.strokeStyle = PALETTE.emerald;
          ctx.beginPath();
          ctx.moveTo(pEarth.x, pEarth.y - er);
          ctx.quadraticCurveTo((pEarth.x + pMoon.x) * 0.45, pEarth.y - er * 2.2, pMoon.x, pMoon.y);
          ctx.stroke();
          const cx = (pEarth.x + pMoon.x) * 0.45;
          const cy = pEarth.y - er * 2.2;
          shipX = (1 - uShip) ** 2 * pEarth.x + 2 * (1 - uShip) * uShip * cx + uShip ** 2 * pMoon.x;
          shipY = (1 - uShip) ** 2 * (pEarth.y - er) + 2 * (1 - uShip) * uShip * cy + uShip ** 2 * pMoon.y;
        } else if (inOrbit) {
          const ecc = clamp((vLaunch - vCirc) / (vEsc - vCirc), 0.05, 0.88);
          const rx = er * (1.45 + ecc * 1.45);
          const ry = er * (1.35 + ecc * 0.55);
          const ox = pEarth.x + (rx - er * 1.45) * 0.6;
          ctx.strokeStyle = PALETTE.cyan;
          ctx.beginPath();
          ctx.ellipse(ox, pEarth.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          const theta = uShip * Math.PI * 2;
          shipX = ox + Math.cos(theta) * rx;
          shipY = pEarth.y + Math.sin(theta) * ry;
        } else {
          // Sub-orbital arc falling back to Earth
          const reach = er * (0.7 + ((vLaunch - 7.0) / 0.91) * 0.65);
          ctx.strokeStyle = PALETTE.amber;
          ctx.beginPath();
          ctx.moveTo(pEarth.x, pEarth.y - er);
          ctx.quadraticCurveTo(pEarth.x + reach * 1.1, pEarth.y - er * 1.65, pEarth.x + er * 0.92, pEarth.y - er * 0.35);
          ctx.stroke();
          shipX = (1 - uShip) ** 2 * pEarth.x + 2 * (1 - uShip) * uShip * (pEarth.x + reach * 1.1) + uShip ** 2 * (pEarth.x + er * 0.92);
          shipY = (1 - uShip) ** 2 * (pEarth.y - er) + 2 * (1 - uShip) * uShip * (pEarth.y - er * 1.65) + uShip ** 2 * (pEarth.y - er * 0.35);
        }
        ctx.setLineDash([]);

        // Spacecraft icon
        ctx.fillStyle = escaped ? PALETTE.emerald : (inOrbit ? PALETTE.cyan : PALETTE.amber);
        ctx.beginPath();
        ctx.arc(shipX, shipY, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();

        lab.drawAnalogGauge(5.3, 1.15, 1.05, vLaunch, 13, 'Fırlatma Hızı', 'km/s', escaped ? PALETTE.emerald : PALETTE.blue, false);
        lab.drawAnalogGauge(5.3, -1.45, 0.95, (vLaunch / vEsc) * 100, 120, 'Kaçış Oranı', '%', escaped ? PALETTE.emerald : PALETTE.amber, false);
        lab.queueLabel('Dünya', -4.1, -2.0, { color: PALETTE.cyan });
        lab.queueLabel(isEsa ? 'ESA Derin Uzay Hedefi' : 'NASA Ay–Mars Geçiş Hedefi', 2.15, 2.35, { color: PALETTE.amber });
      }

      const careerQuestion = {
        orbit: 'Uydu ekibi için yörünge süresini bilmek neden önemli?',
        lhc: 'Bir fizikçi parçacık izlerinden ne öğrenebilir?',
        radar: 'Bir mühendis dalgalar hakkında ne bilmeli?',
        geo: 'Jeofizik mühendisi yankı süresinden ne öğrenir?',
        shield: 'Bir fizikçi farklı malzemeleri nasıl karşılaştırır?',
        space: 'Uçuş ekibi neden hız ve yörüngeyi birlikte inceler?'
      };
      const pMission = lab.toScreen(-0.4, -3.55);
      drawTymmMissionStrip(ctx, pMission.x, pMission.y, 430, careerQuestion[info.mode], false, lab.isDark);
      lab.queueLabel(`${info.name} — ${info.role}`, -0.8, 3.75, { color: info.color });
      const cIdxNow = clamp(Math.round(Number(state.center ?? 0)), 0, 7);
      lab.registerScrubHandle(
        'center_select',
        -5.4,
        -2.75,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : cIdxNow;
          state.center = clamp(Math.round(base + dxPx / 48), 0, 7);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Merkez seç', getValue: () => cIdxNow }
      );
      const m914 = modeOf914(state);
      const cParamMap = {
        radar: { key: 'radarKm', min: 50, max: 300, step: 10, scale: 1.4, hint: '⇄ Radar menzili (km)' },
        geo: { key: 'geoDepthKm', min: 1, max: 12, step: 0.5, scale: 0.06, hint: '⇄ Derinlik (km)' },
        shield: { key: 'shieldCm', min: 0, max: 20, step: 1, scale: 0.12, hint: '⇄ Zırh kalınlığı (cm)' },
        orbit: { key: 'altKm', min: 500, max: 3500, step: 100, scale: 16, hint: '⇄ Yörünge (km)' },
        lhc: { key: 'beamTeV', min: 1, max: 14, step: 0.5, scale: 0.08, hint: '⇄ Enerji (TeV)' },
        space: { key: 'rocketVel', min: 7.0, max: 12.0, step: 0.2, scale: 0.03, hint: '⇄ Fırlatma hızı (km/s)' }
      };
      const cCfg = cParamMap[m914] || cParamMap.radar;
      lab.registerScrubHandle(
        'center_param',
        0,
        -1.6,
        (dxPx, _dyPx, startVal) => {
          const cur = Number(state[cCfg.key] ?? cCfg.min);
          const base = Number.isFinite(startVal) ? startVal : cur;
          const raw = base + dxPx * cCfg.scale;
          state[cCfg.key] = clamp(Number((Math.round(raw / cCfg.step) * cCfg.step).toFixed(2)), cCfg.min, cCfg.max);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: cCfg.hint, getValue: () => Number(state[cCfg.key] ?? cCfg.min) }
      );
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([2.1, 5.2, 7.8], [0, 0.72, 0]);
      addBench(vp, 6.85, 5.65, -0.44);
      const fabric = pbrMat(vp, 'darkSteel');
      const hardware = pbrMat(vp, 'steel');
      const brass = pbrMat(vp, 'brass');
      const add = (group, geo, mat, x, y, z) => {
        const part = new THREE.Mesh(vp.track(geo), mat);
        part.position.set(x, y, z);
        part.castShadow = !mat.transparent;
        part.receiveShadow = true;
        group.add(part);
        return part;
      };
      const box = (group, mat, w, h, d, x, y, z) =>
        add(group, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
      const base = (group, w, d) => box(group, fabric, w, 0.12, d, 0, -0.37, 0);
      const surface = document.createElement('canvas');
      surface.width = 256;
      surface.height = 128;
      const g = surface.getContext('2d');
      g.fillStyle = '#1975a4';
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = '#68a383';
      g.strokeStyle = '#438c7a';
      g.lineWidth = 2;
      // Stylized classroom globe silhouette, independent of the orbit calculations.
      const continents = [
        [[17,41],[26,26],[47,21],[52,31],[64,34],[59,48],[49,55],[46,68],[39,62],[35,50],[25,49]],
        [[45,61],[62,67],[70,80],[61,101],[57,113],[51,106],[49,84],[43,73]],
        [[103,48],[113,37],[119,32],[126,35],[129,27],[153,23],[176,21],[197,28],[215,36],[211,51],[200,57],[195,48],[183,65],[168,59],[158,55],[147,60],[140,50],[137,41],[124,45],[118,48]],
        [[109,53],[120,48],[134,53],[142,68],[132,83],[126,93],[118,83],[116,71],[109,65]],
        [[149,54],[160,54],[163,71],[154,74]], [[184,76],[193,71],[207,72],[204,78],[195,79]],
        [[190,88],[204,82],[215,84],[221,99],[208,106],[190,100]], [[60,14],[79,14],[76,30],[66,33]]
      ];
      for (const shape of continents) {
        g.beginPath();
        shape.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.fill();
        g.stroke();
      }
      g.fillStyle = '#d7eff4';
      g.fillRect(0, 0, 256, 7);
      g.fillRect(0, 122, 256, 6);
      const globeMap = vp.track(new THREE.CanvasTexture(surface));
      globeMap.colorSpace = THREE.SRGBColorSpace;

      // 1. Orbit Group (TÜBİTAK UZAY)
      const orbitGroup = new THREE.Group();
      const earth = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(1.05, 32, 24)),
        vp.track(new THREE.MeshStandardMaterial({ map: globeMap, roughness: 0.53 }))
      );
      earth.position.y = 0.8;
      orbitGroup.add(earth);
      const exhibit = add(orbitGroup, new THREE.CylinderGeometry(1.40, 1.57, 0.15, 48), fabric, 0, -0.33, 0);
      const cradle = add(orbitGroup, new THREE.TorusGeometry(0.98, 0.036, 10, 64), brass, 0, 0.80, 0);
      cradle.rotation.y = Math.PI / 7;
      for (const x of [-0.94, 0.94]) box(orbitGroup, hardware, 0.08, 0.95, 0.10, x, 0.19, 0);
      exhibit.receiveShadow = true;
      const orbRing = new THREE.Mesh(
        vp.track(new THREE.TorusGeometry(2.5, 0.03, 8, 64)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 }))
      );
      orbRing.rotation.x = Math.PI / 2;
      orbRing.position.y = 0.8;
      orbitGroup.add(orbRing);
      const sat = new THREE.Group();
      const satBody = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.28, 0.22, 0.28)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.3 }))
      );
      const satPanel = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.88, 0.03, 0.24)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.4 }))
      );
      sat.add(satBody, satPanel);
      const solarCell = customMat(vp, { color: 0x427dba, roughness: 0.35, metalness: 0.45 });
      for (const dir of [-1, 1]) {
        for (let col = 0; col < 3; col++) {
          for (const row of [-1, 1]) {
            box(sat, solarCell, 0.071, 0.010, 0.087, dir * (0.18 + col * 0.078), 0.018, row * 0.053);
          }
        }
      }
      const antenna = add(sat, new THREE.CylinderGeometry(0.089, 0.035, 0.043, 16), hardware, 0, 0.139, 0);
      antenna.rotation.x = -Math.PI * 0.26;
      orbitGroup.add(sat);
      vp.simRoot.add(orbitGroup);

      // 2. LHC Group (CERN)
      const lhcGroup = new THREE.Group();
      base(lhcGroup, 5.55, 5.1);
      const cryostat = pbrMat(vp, 'steel', 0x347d9e);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        const x = 2.4 * Math.cos(a);
        const z = 2.4 * Math.sin(a);
        box(lhcGroup, hardware, 0.16, 0.78, 0.16, x, 0.12, z);
        const module = box(lhcGroup, cryostat, 0.38, 0.27, 0.51, x, 0.49, z);
        module.rotation.y = -a;
      }
      const torus = new THREE.Mesh(
        vp.track(new THREE.TorusGeometry(2.4, 0.14, 16, 64)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 }))
      );
      torus.rotation.x = Math.PI / 2;
      torus.position.y = 0.6;
      lhcGroup.add(torus);
      const p1 = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.16, 16, 16)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.8 }))
      );
      const p2 = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.16, 16, 16)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 0.8 }))
      );
      lhcGroup.add(p1, p2);
      const detector = new THREE.Group();
      detector.position.set(0, 0.59, 2.4);
      for (const radius of [0.25, 0.36, 0.48]) {
        const layer = add(detector, new THREE.TorusGeometry(radius, 0.026, 9, 32), brass, 0, 0, 0);
        layer.rotation.y = Math.PI / 2;
      }
      const eventLamp = add(detector, new THREE.SphereGeometry(0.097, 12, 10),
        customMat(vp, { color: 0xf3c558, emissive: 0xff9922, emissiveIntensity: 1 }), 0, 0, 0);
      lhcGroup.add(detector);
      vp.simRoot.add(lhcGroup);

      // 3. Radar Group (ASELSAN)
      const radarGroup = new THREE.Group();
      base(radarGroup, 5.43, 5.12);
      const radarDisk = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(2.4, 2.4, 0.12, 48)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.6 }))
      );
      radarDisk.position.y = 0.2;
      radarGroup.add(radarDisk);
      const radarTrace = customMat(vp, { color: 0x5aae9e, emissive: 0x18735f, emissiveIntensity: 0.4 });
      for (const radius of [0.60, 1.2, 1.8, 2.38]) {
        const scaleRing = add(radarGroup, new THREE.TorusGeometry(radius, 0.012, 6, 64), radarTrace, 0, 0.267, 0);
        scaleRing.rotation.x = Math.PI / 2;
      }
      box(radarGroup, radarTrace, 4.71, 0.012, 0.018, 0, 0.267, 0);
      box(radarGroup, radarTrace, 0.018, 0.012, 4.71, 0, 0.267, 0);
      const echoMat = customMat(vp, { color: 0xaaf5ec, emissive: 0x36cabc, emissiveIntensity: 0.85 });
      const radarTargets = RADAR_TARGETS.map(() => add(radarGroup,
        new THREE.SphereGeometry(0.074, 12, 10), echoMat, 0, 0.296, 0));
      const sweepArm = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(2.2, 0.06, 0.08)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.7 }))
      );
      sweepArm.position.set(1.1, 0.3, 0);
      const sweepPivot = new THREE.Group();
      sweepPivot.add(sweepArm);
      radarGroup.add(sweepPivot);
      vp.simRoot.add(radarGroup);

      // 4. Shield Group (TENMAK)
      const shieldGroup = new THREE.Group();
      base(shieldGroup, 5.86, 2.65);
      for (const x of [-2.2, 2.2]) {
        box(shieldGroup, hardware, 0.9, 0.11, 1.03, x, -0.24, 0);
        box(shieldGroup, fabric, 0.18, 0.61, 0.28, x, 0.09, 0);
      }
      for (const z of [-1.03, 1.03]) box(shieldGroup, hardware, 4.1, 0.055, 0.056, 0, -0.23, z);
      const moduleBase = box(shieldGroup, fabric, 0.94, 0.32, 2.18, 0, -0.14, 0);
      moduleBase.castShadow = false;
      const srcBox = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.8, 0.8, 0.8)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45 }))
      );
      srcBox.position.set(-2.2, 0.7, 0);
      const leadWall = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.4, 1.8, 1.8)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 }))
      );
      leadWall.position.set(0, 0.9, 0);
      const detCyl = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.32, 0.32, 1.2, 20)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.4, roughness: 0.4 }))
      );
      detCyl.position.set(2.2, 0.7, 0);
      detCyl.rotation.z = Math.PI / 2;
      const detectionWindow = add(shieldGroup, new THREE.CylinderGeometry(0.27, 0.27, 0.055, 24),
        brass, 1.59, 0.70, 0);
      detectionWindow.rotation.z = Math.PI / 2;
      shieldGroup.add(srcBox, leadWall, detCyl);
      vp.simRoot.add(shieldGroup);

      const geoGroup = new THREE.Group();
      const geoTopSoil = add(geoGroup, new THREE.BoxGeometry(4.2, 0.22, 2.2),
        customMat(vp, { color: 0x15803d, roughness: 0.85 }), 0, 1.35, 0);
      void geoTopSoil;
      const geoUpper = add(geoGroup, new THREE.BoxGeometry(4.2, 1.24, 2.18),
        customMat(vp, { color: 0x92400e, transparent: true, opacity: 0.55, roughness: 0.9 }), 0, 0.62, 0);
      void geoUpper;
      const geoStratum = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(4.26, 0.16, 2.24)),
        customMat(vp, { color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.35, roughness: 0.5 })
      );
      geoStratum.position.set(0, 0.55, 0);
      const geoWave = new THREE.Mesh(
        vp.track(new THREE.TorusGeometry(0.45, 0.035, 10, 28)),
        customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.85 })
      );
      geoWave.rotation.x = Math.PI / 2;
      geoWave.position.set(-0.6, 1.25, 0);
      for (const gx of [-1.2, -0.3, 0.6, 1.5]) {
        add(geoGroup, new THREE.ConeGeometry(0.10, 0.28, 10),
          customMat(vp, { color: 0x38bdf8, roughness: 0.3 }), gx, 1.60, 0);
      }
      geoGroup.add(geoStratum, geoWave);
      vp.simRoot.add(geoGroup);

      const display = addInstrumentDisplay(vp, vp.simRoot, [0, 2.08, -1.55], 3.12, 0.75);
      const _simPtLight = new THREE.PointLight(0xfff7ed, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { orbitGroup, earth, orbRing, sat, lhcGroup, p1, p2, eventLamp,
        radarGroup, radarTargets, sweepPivot, sweepArm, shieldGroup, leadWall, detCyl,
        geoGroup, geoStratum, geoWave, display };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.orbitGroup) return;
      const cIdx = clamp(Math.round(Number(state.center) || 0), 0, CENTERS_914.length - 1);
      const mode = CENTERS_914[cIdx].mode;
      const { value, fraction: p } = researchSetup(state, mode);
      const prec = clamp(Number(state.precision) || 3, 1, 5);
      const precScale = 0.72 + prec * 0.14;
      const ang = state.angle || 0;

      const centerInfo = CENTERS_914[cIdx];
      ctx.orbitGroup.visible = mode === 'orbit' || mode === 'space';
      ctx.lhcGroup.visible = mode === 'lhc';
      ctx.radarGroup.visible = mode === 'radar';
      if (ctx.geoGroup) ctx.geoGroup.visible = mode === 'geo';
      const headings = {
        orbit: `${centerInfo.shortName} · Uydu yörüngesi`,
        lhc: 'CERN · Parçacık demetleri',
        radar: 'ASELSAN · Radar menzili',
        geo: 'MTA · Sismik yansıma',
        shield: 'TENMAK · Radyasyon zayıflama',
        space: `${centerInfo.shortName} · Kaçış görevi`
      };
      const descriptions = {
        orbit: `${fmt(value, 0)} km  ·  GSD ${fmt(orbitalGsdM(value, prec), 2)} m`,
        lhc: `${fmt(value, 1)} TeV  ·  ${simulatedTrackCount(value, prec)} iz`,
        radar: `${fmt(value, 0)} km  ·  ${RADAR_TARGETS.filter(t => t.rFrac * RESEARCH_RANGES.radar.max <= value).length} hedef`,
        geo: `${fmt(value, 1)} km  ·  t = ${fmt(seismicEchoSec(value), 2)} s`,
        shield: `${fmt(value, 0)} cm  ·  %${fmt(simulatedDoseRate(value), 1)} geçiş`,
        space: `${fmt(value, 1)} km/s  ·  ${value >= 11.19 ? 'Kaçış Yörüngesi' : value >= 7.91 ? 'Eliptik Yörünge' : 'Yörünge Altı (Düşüş)'}`
      };
      const detail = descriptions[mode];
      ctx.display.paint(`${centerInfo.shortName}|${mode}|${detail}`, g => {
        g.textAlign = 'center';
        g.fillStyle = '#9fcae7';
        g.font = '600 28px system-ui';
        g.fillText(headings[mode], 256, 43);
        g.fillStyle = '#eff9fc';
        g.font = '600 34px system-ui';
        g.fillText(detail, 256, 92);
      });
      ctx.shieldGroup.visible = mode === 'shield';

      if (mode === 'orbit') {
        const visR = lerp(1.7, 3.0, p);
        const sc = visR / 2.5;
        ctx.orbRing.visible = true;
        ctx.orbRing.position.x = 0;
        ctx.orbRing.scale.set(sc, sc, 1);
        ctx.sat.position.set(Math.cos(ang) * visR, 0.8, Math.sin(ang) * visR);
        ctx.sat.rotation.y = -ang;
        ctx.sat.scale.setScalar(precScale);
        ctx.earth.rotation.y = ang * 0.13;
      } else if (mode === 'space') {
        ctx.earth.rotation.y = ang * 0.13;
        ctx.sat.scale.setScalar(precScale);
        if (value < 7.91) {
          // Yörünge altı balistik yay: Dünya'dan yükselip geri düşer
          ctx.orbRing.visible = false;
          const u = ((ang * 0.55) % 1 + 1) % 1;
          const arcAngle = lerp(-0.35, 1.35, u);
          const apexR = lerp(1.25, 2.05, clamp(value / 7.91, 0, 1));
          const r = 0.92 + Math.sin(u * Math.PI) * (apexR - 0.92);
          ctx.sat.position.set(Math.cos(arcAngle) * r, 0.8, Math.sin(arcAngle) * r);
          ctx.sat.rotation.y = -arcAngle;
        } else if (value < 11.19) {
          // Eliptik kapalı yörünge (e: 0 -> 0.52)
          const e = clamp(((value - 7.91) / (11.19 - 7.91)) * 0.52, 0, 0.52);
          const a = 1.85 / (1 - e);
          const b = a * Math.sqrt(1 - e * e);
          const cFocus = a * e;
          ctx.orbRing.visible = true;
          ctx.orbRing.position.x = -cFocus;
          ctx.orbRing.scale.set(a / 2.5, b / 2.5, 1);
          const sx = -cFocus + Math.cos(ang) * a;
          const sz = Math.sin(ang) * b;
          ctx.sat.position.set(sx, 0.8, sz);
          ctx.sat.rotation.y = -Math.atan2(b * Math.cos(ang), -a * Math.sin(ang));
        } else {
          // Hiperbolik kaçış yörüngesi (v >= 11.19 km/s)
          ctx.orbRing.visible = false;
          const u = ((ang * 0.4) % 1 + 1) % 1;
          const escAngle = lerp(0.15, 2.15, u);
          const r = 1.45 + u * u * 2.85;
          ctx.sat.position.set(Math.cos(escAngle) * r, 0.8, Math.sin(escAngle) * r);
          ctx.sat.rotation.y = -escAngle;
        }
      } else if (mode === 'lhc') {
        ctx.p1.position.set(Math.cos(ang) * 2.4, 0.6, Math.sin(ang) * 2.4);
        ctx.p2.position.set(Math.cos(Math.PI - ang) * 2.4, 0.6, Math.sin(Math.PI - ang) * 2.4);
        ctx.p1.scale.setScalar(precScale);
        ctx.p2.scale.setScalar(precScale);
        ctx.eventLamp.scale.setScalar(1 + 2.2 * (state.burst || 0));
        ctx.eventLamp.visible = (state.burst || 0) > 0.02;
      } else if (mode === 'radar') {
        ctx.sweepPivot.rotation.y = -ang;
        const sweepScale = value / RESEARCH_RANGES.radar.max;
        ctx.sweepArm.scale.set(sweepScale, 1, precScale);
        ctx.sweepArm.position.x = 1.1 * sweepScale;
        ctx.radarTargets.forEach((target, i) => {
          const specification = RADAR_TARGETS[i];
          const distance = specification.rFrac * 2.4;
          const position = specification.baseA + (state.time || 0) * specification.speed;
          target.visible = specification.rFrac <= sweepScale;
          target.position.set(distance * Math.cos(position), 0.30, distance * Math.sin(position));
        });
      } else if (mode === 'geo' && ctx.geoStratum) {
        const layerY = lerp(1.02, 0.14, p);
        ctx.geoStratum.position.y = layerY;
        const u = ((state.time || 0) * 0.7) % 1;
        const tri = u < 0.5 ? u * 2 : (1 - u) * 2;
        ctx.geoWave.position.y = lerp(1.26, layerY + 0.08, tri);
        const sW = 0.5 + tri * 1.45;
        ctx.geoWave.scale.set(sW, sW, 1);
      } else {
        ctx.leadWall.visible = value > 0;
        ctx.leadWall.scale.x = p * 3.2;
        if (ctx.detCyl) ctx.detCyl.material.color.setHex(simulatedDoseRate(value) < 10 ? 0x10b981 : 0xef4444);
      }
    },
    render3D(vp, ctx, state) {
      return this.update3D(vp, ctx, state);
    },
    measure(state) {
      if (state.activeScreen === 'inquiry') {
        const { q, qIdx, cards, solved } = inquiry914(state);
        const choice = Math.round(Number(state.inquiryChoice ?? -1));
        const status = choice === -1 ? 'Yanıt Bekleniyor' : (choice === q.correct ? 'Doğru' : 'Tekrar Dene');
        return {
          metrics: [
            { label: 'Sorgulama Kartı', value: `${qIdx + 1} / ${cards.length}`, unit: '' },
            { label: 'Tema', value: q.tag, unit: '' },
            { label: 'Durum', value: status, unit: '' },
            { label: 'Doğru Sayısı', value: `${solved.size} / ${cards.length}`, unit: '' }
          ],
          headers: ['Kart', 'Tür', 'Durum', 'Skor'],
          row: [`Kart ${qIdx + 1}`, q.tag, status, `${solved.size}/${cards.length}`],
          plot: undefined
        };
      }

      const cIdx = clamp(Math.round(Number(state.center ?? 0)), 0, CENTERS_914.length - 1);
      const info = CENTERS_914[cIdx];
      const { value } = researchSetup(state, info.mode);
      const { min, max } = RESEARCH_RANGES[info.mode];
      const prec = clamp(Number(state.precision) || 3, 1, 5);

      if (info.mode === 'orbit') {
        const altKm = value;
        const vOrb = orbitalSpeed(altKm);
        const periodMin = (2 * Math.PI * (R_EARTH / 1000 + altKm) / vOrb) / 60;
        const gsdM = orbitalGsdM(altKm, prec);
        return {
          metrics: [
            { label: 'Yörünge Hızı', value: fmt(vOrb, 2), unit: 'km/s' },
            { label: 'Yörünge Periyodu', value: fmt(periodMin, 0), unit: 'dk' },
            { label: 'Yer Örnekleme (GSD)', value: fmt(gsdM, 2), unit: 'm (temsili)' },
            { label: 'Örnek Meslek', value: info.role, unit: '' }
          ],
          headers: ['Kurum', 'Yükseklik (km)', 'Hız (km/s)', 'Periyot (dk)', 'GSD (m)'],
          row: [info.shortName, fmt(altKm, 0), fmt(vOrb, 2), fmt(periodMin, 0), fmt(gsdM, 2)],
          plot: {
            title: `${info.shortName}: Yörünge Yüksekliği – Uydu Hızı`,
            xLabel: 'Yükseklik (km)',
            yLabel: 'Uydu hızı (km/s)',
            xMin: min,
            xMax: max,
            yMin: 5.5,
            yMax: 8.2,
            color: info.color,
            curveFn: orbitalSpeed,
            point: { x: altKm, y: vOrb }
          }
        };
      }

      if (info.mode === 'geo') {
        const depthKm = value;
        const tEcho = seismicEchoSec(depthKm);
        return {
          metrics: [
            { label: 'Tabaka Derinliği', value: fmt(depthKm, 1), unit: 'km' },
            { label: 'Yankı Süresi (t)', value: fmt(tEcho, 2), unit: 's' },
            { label: 'P-Dalgası Hızı', value: fmt(V_P_SEISMIC_914, 1), unit: 'km/s' },
            { label: 'Kariyer Rolü', value: 'Jeofizik Müh.', unit: '' }
          ],
          headers: ['Kurum', 'Derinlik (km)', 'v_P (km/s)', 'Yankı Süresi (s)'],
          row: ['MTA', fmt(depthKm, 1), fmt(V_P_SEISMIC_914, 1), fmt(tEcho, 2)],
          plot: {
            title: 'MTA: Tabaka Derinliği – Sismik Yankı Süresi (t = 2d / v_P)',
            xLabel: 'Derinlik d (km)',
            yLabel: 'Yankı süresi t (s)',
            xMin: min,
            xMax: max,
            yMin: 0,
            yMax: 5.0,
            color: info.color,
            curveFn: seismicEchoSec,
            point: { x: depthKm, y: tEcho }
          }
        };
      }

      if (info.mode === 'lhc') {
        const energyTeV = value;
        const tracks = simulatedTrackCount(energyTeV, prec);
        return {
          metrics: [
            { label: 'Çarpışma Enerjisi', value: fmt(energyTeV, 1), unit: 'TeV' },
            { label: 'Parçacık İzi', value: fmt(tracks, 0), unit: 'adet' },
            { label: 'Sensör Hassasiyeti', value: fmt(prec, 0), unit: 'svy' },
            { label: 'Kariyer Rolü', value: 'Parçacık Fiz.', unit: '' }
          ],
          headers: ['Kurum', 'Enerji (TeV)', 'İz Sayısı'],
          row: ['CERN', fmt(energyTeV, 1), fmt(tracks, 0)],
          plot: {
            title: 'CERN: Çarpışma Enerjisi – Parçacık İzi (Temsili)',
            xLabel: 'Çarpışma enerjisi (TeV)',
            yLabel: 'İz sayısı',
            xMin: min,
            xMax: max,
            yMin: 0,
            yMax: 55,
            color: info.color,
            curveFn: (energy) => simulatedTrackCount(energy, prec),
            point: { x: energyTeV, y: tracks }
          }
        };
      }

      if (info.mode === 'radar') {
        const rangeKm = value;
        const targetCount = (range) => RADAR_TARGETS.filter((target) => target.rFrac * max <= range).length;
        const targets = targetCount(rangeKm);
        return {
          metrics: [
            { label: 'Radar Menzili', value: fmt(rangeKm, 0), unit: 'km' },
            { label: 'Tespit Hedef', value: fmt(targets, 0), unit: 'adet' },
            { label: 'Tarama Hassasiyeti', value: fmt(prec, 0), unit: 'svy' },
            { label: 'Kariyer Rolü', value: 'Radar Müh.', unit: '' }
          ],
          headers: ['Kurum', 'Menzil (km)', 'Hedef'],
          row: ['ASELSAN', fmt(rangeKm, 0), fmt(targets, 0)],
          plot: {
            title: 'ASELSAN: Radar Menzili – Tespit Edilen Hedef (Temsili)',
            xLabel: 'Radar menzili (km)',
            yLabel: 'Hedef sayısı',
            xMin: min,
            xMax: max,
            yMin: 0,
            yMax: RADAR_TARGETS.length,
            color: info.color,
            curveFn: targetCount,
            point: { x: rangeKm, y: targets }
          }
        };
      }

      if (info.mode === 'shield') {
        const thickCm = value;
        const dosePct = simulatedDoseRate(thickCm);
        const absorbedPct = 100 - dosePct;
        return {
          metrics: [
            { label: 'Kurşun Zırh', value: fmt(thickCm, 1), unit: 'cm' },
            { label: 'Geçen Doz Oranı', value: fmt(dosePct, 1), unit: '%' },
            { label: 'Soğurulan Oran', value: fmt(absorbedPct, 1), unit: '%' },
            { label: 'Örnek Meslek', value: info.role, unit: '' }
          ],
          headers: ['Kurum', 'Kalınlık (cm)', 'Geçen (%)', 'Soğurulan (%)'],
          row: ['TENMAK', fmt(thickCm, 1), fmt(dosePct, 1), fmt(absorbedPct, 1)],
          plot: {
            title: 'TENMAK: Zırh Kalınlığı – Geçen Doz Oranı (0 cm = %100)',
            xLabel: 'Zırh kalınlığı (cm)',
            yLabel: 'Geçen oran (%)',
            xMin: min,
            xMax: max,
            yMin: 0,
            yMax: 110,
            color: info.color,
            curveFn: simulatedDoseRate,
            point: { x: thickCm, y: dosePct }
          }
        };
      }

      // space (ESA / NASA)
      const vLaunch = value;
      const vEsc = 11.19;
      const ratioPct = (vLaunch / vEsc) * 100;
      const regime = vLaunch >= vEsc ? 'Kaçış Yörüngesi' : (vLaunch >= 7.91 ? 'Eliptik Yörünge' : 'Alt-Yörünge');
      return {
        metrics: [
          { label: 'Fırlatma Hızı', value: fmt(vLaunch, 1), unit: 'km/s' },
          { label: 'Kaçış Hızı Oranı', value: fmt(ratioPct, 1), unit: '%' },
          { label: 'Yörünge Rejimi', value: regime, unit: '' },
          { label: 'Örnek Meslek', value: info.role, unit: '' }
        ],
        headers: ['Kurum', 'Hız (km/s)', 'Kaçış Oranı (%)', 'Rejim'],
        row: [info.shortName, fmt(vLaunch, 1), fmt(ratioPct, 1), regime],
        plot: {
          title: `${info.shortName}: Fırlatma Hızı – Kaçış Hızı Oranı (%)`,
          xLabel: 'Fırlatma Hızı (km/s)',
          yLabel: 'Kaçış Oranı (%)',
          xMin: min,
          xMax: max,
          yMin: 60,
          yMax: 115,
          color: info.color,
          curveFn: (v) => (v / vEsc) * 100,
          point: { x: vLaunch, y: ratioPct }
        }
      };
    }
  },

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
      { label: 'Kuvvet (N)', values: { derived: 0, mVal: 5, lVal: 4, tVal: 2.0 } },
      { label: 'Basınç (Pa)', values: { derived: 1, mVal: 10, lVal: 2, tVal: 1.0 } },
      { label: 'Enerji (J)', values: { derived: 2, mVal: 4, lVal: 5, tVal: 2.0 } },
      { label: 'Güç (W)', values: { derived: 3, mVal: 6, lVal: 4, tVal: 2.0 } }
    ],
    probe: {
      question: 'Aşağıdaki fiziksel niceliklerden hangisi SI birim sisteminde doğrudan tek bir temel ölçü aletiyle ölçülen temel bir büyüklüktür?',
      options: ['Elektrik Akım Şiddeti (Amper)', 'Enerji (Joule)', 'Basınç (Pascal)', 'Kuvvet (Newton)'],
      correct: 0,
      explanation: 'SI sistemindeki 7 temel büyüklükten biri Elektrik Akım Şiddeti (Ampermetre ile ölçülür); Kuvvet, Enerji ve Basınç ise türetilmiş büyüklüklerdir.'
    },
    init() {},
    update() {},
    render2D(lab, state) {
      const narrow = lab.width - lab.insets.left - lab.insets.right < 610;
      lab.setView(0, 0, narrow ? 12.2 : 16.2, '', narrow ? 14.0 : 8.2);
      lab.drawStudioBay({ mode: 'mechanics' });
      const { ctx, colors: c } = lab;
      const dIdx = clamp(Math.round(Number(state.derived) || 0), 0, DERIVED_921.length - 1);
      const d = DERIVED_921[dIdx];
      const val = state.mVal ** d.expM * state.lVal ** d.expL * state.tVal ** d.expT;
      const t = state.t || 0;
      const rigX = narrow ? 0 : 3.7;
      const rigY = narrow ? -3.1 : 0;
      const listX = narrow ? 0 : -4.4;
      const listY = narrow ? 3.15 : 0;
      const accent = lab.isDark ? '#65dcc5' : '#07695f';

      const active = new Set();
      if (d.expM !== 0) active.add(0);
      if (d.expL !== 0) active.add(5);
      if (d.expT !== 0) active.add(6);

      const listHalfW = narrow ? 5.65 : 3.15;
      const listHalfH = narrow ? 3.12 : 3.62;
      const rigHalfW = narrow ? 5.65 : 3.65;
      const rigHalfH = narrow ? 2.99 : 3.62;
      lab.drawCircuitPanel(listX - listHalfW, listY + listHalfH, listX + listHalfW, listY - listHalfH);
      lab.drawCircuitPanel(rigX - rigHalfW, rigY + rigHalfH, rigX + rigHalfW, rigY - rigHalfH);
      lab.queueLabel('SI temel nicelikleri', listX, listY + listHalfH - 0.48, { plain: true, bold: true, size: 13 });
      lab.queueLabel(`${d.name} · ${fmt(val, 2)} ${d.symbol}`, rigX, rigY + rigHalfH - 0.48,
        { color: d.color, bold: true, size: 13 });

      const siBreakdown = ['kg·m/s²', 'kg/(m·s²)', 'kg·m²/s²', 'kg·m²/s³', 'm/s'][dIdx];
      const siFormula = ['m·L / t²', 'm / (L·t²)', 'm·L² / t²', 'm·L² / t³', 'L / t'][dIdx];
      const activeTerminals = [];

      FUNDAMENTAL_SI.forEach((item, i) => {
        const halfWidth = narrow ? 2.53 : 2.68;
        const halfHeight = narrow ? 0.53 : 0.34;
        const x = narrow ? (i % 2 ? 2.73 : -2.73) : listX;
        const y = listY + (narrow ? 1.70 - Math.floor(i / 2) * 1.18 : 2.34 - i * 0.81);
        const left = lab.toScreen(x - halfWidth, y + halfHeight);
        const right = lab.toScreen(x + halfWidth, y - halfHeight);
        const mid = lab.toScreen(x, y);
        const bw = right.x - left.x;
        const bh = right.y - left.y;
        const on = active.has(i);
        if (on && !narrow) activeTerminals.push({ x: x + halfWidth, y, name: item.symbol });

        ctx.save();
        ctx.fillStyle = on ? (lab.isDark ? '#17463f' : '#dcf3ee') : c.pillBg;
        ctx.strokeStyle = on ? accent : c.pillBorder;
        ctx.lineWidth = on ? 1.35 : 0.75;
        ctx.beginPath();
        ctx.roundRect(left.x, left.y, bw, bh, 5);
        ctx.fill();
        ctx.stroke();

        // Mini SI alet ikonu (sol kenar)
        const ix = left.x + 12;
        const iy = mid.y;
        ctx.strokeStyle = on ? accent : c.textMuted;
        ctx.fillStyle = on ? accent : c.textMuted;
        ctx.lineWidth = 1.25;
        if (i === 0) {
          ctx.beginPath(); ctx.moveTo(ix - 4, iy + 4); ctx.lineTo(ix + 4, iy + 4); ctx.lineTo(ix + 3, iy - 2); ctx.lineTo(ix - 3, iy - 2); ctx.closePath(); ctx.stroke();
          ctx.beginPath(); ctx.arc(ix, iy - 3.5, 1.8, Math.PI, 0); ctx.stroke();
        } else if (i === 1) {
          ctx.beginPath(); ctx.moveTo(ix, iy - 5); ctx.quadraticCurveTo(ix + 3.2, iy - 1, ix, iy + 1); ctx.quadraticCurveTo(ix - 3.2, iy - 1, ix, iy - 5); ctx.fill();
          ctx.fillRect(ix - 2, iy + 1.5, 4, 3);
        } else if (i === 2) {
          ctx.beginPath(); ctx.moveTo(ix, iy - 4.5); ctx.lineTo(ix, iy + 2.5); ctx.stroke();
          ctx.beginPath(); ctx.arc(ix, iy + 3.2, 2.2, 0, Math.PI * 2); ctx.fill();
        } else if (i === 3) {
          ctx.beginPath(); ctx.arc(ix, iy, 4.6, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ix, iy); ctx.lineTo(ix + 2.5, iy - 2.5); ctx.stroke();
        } else if (i === 4) {
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            const hx = ix + Math.cos(a) * 4.2;
            const hy = iy + Math.sin(a) * 4.2;
            if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
          }
          ctx.closePath(); ctx.stroke();
        } else if (i === 5) {
          ctx.strokeRect(ix - 5, iy - 2.2, 10, 4.4);
          ctx.beginPath(); ctx.moveTo(ix - 2, iy - 2.2); ctx.lineTo(ix - 2, iy); ctx.moveTo(ix + 1, iy - 2.2); ctx.lineTo(ix + 1, iy + 0.5); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(ix, iy + 0.5, 4.3, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ix, iy + 0.5); ctx.lineTo(ix, iy - 2.4); ctx.moveTo(ix - 1.5, iy - 4.8); ctx.lineTo(ix + 1.5, iy - 4.8); ctx.stroke();
        }

        const textSize = clamp(lab.scale * (narrow ? 0.37 : 0.205), 8.5, 13.0);
        const draw = (label, yPx, size, weight) => {
          ctx.font = `${weight} ${size}px system-ui, sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, left.x + 22, yPx, Math.max(1, bw - 30));
        };
        ctx.fillStyle = c.text;
        const name = `${item.name} (${item.unit})`;
        if (narrow || bw < 225) {
          draw(name, mid.y - bh * 0.23, textSize, 650);
          ctx.fillStyle = on ? accent : c.textMuted;
          draw(item.tool, mid.y + bh * 0.22, textSize * 0.90, 500);
        } else {
          draw(`${name}   ·   ${item.tool}`, mid.y, textSize, 600);
        }
        ctx.restore();
      });

      // Aktif SI ölçümlerini sağdaki deney tezgâhına bağlayan canlı kablo hatları
      if (!narrow && activeTerminals.length > 0) {
        const busX = rigX - rigHalfW;
        const busYs = [rigY + 0.65, rigY, rigY - 0.65];
        activeTerminals.forEach((term, idx) => {
          const destY = busYs[idx % busYs.length];
          const p0 = lab.toScreen(term.x, term.y);
          const p1 = lab.toScreen(busX, destY);
          const midX = (p0.x + p1.x) * 0.5;
          drawFlowStreamlines(ctx, [
            [p0.x, p0.y],
            [midX, p0.y],
            [midX, p1.y],
            [p1.x, p1.y]
          ], { t, speed: 46, color: accent, width: 2.2, alpha: 0.72, chevrons: 1 });
          ctx.save();
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(p0.x, p0.y, 3.2, 0, Math.PI * 2);
          ctx.arc(p1.x, p1.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      // Sağ panel üst köşesinde SI temel açılım rozeti
      {
        const pBadge = lab.toScreen(rigX, rigY + rigHalfH - 1.04);
        drawInstrumentPill(ctx, pBadge.x, pBadge.y, 'SI Açılım', `${siBreakdown} (${siFormula})`, {
          accent: d.color,
          dark: lab.isDark,
          align: 'center'
        });
      }

      const deck = rigY - 1.65;
      lab.drawLabBench(deck, rigX - rigHalfW + 0.35, rigX + rigHalfW - 0.35, { thickness: 0.22, material: 'steel' });
      if (dIdx === 0 || dIdx === 4) {
        const cycle = (t * clamp(1.2 / state.tVal, 0.4, 2.6)) % 1;
        const carX = rigX + lerp(-2.45, 0.42, dIdx === 0 ? cycle * cycle : cycle);
        lab.drawCart(carX, deck, 1.22, 0.54, { style: 'road', color: d.color, label: dIdx === 0 ? `${state.mVal} kg` : '', wheelAngle: carX * 2 });
        const mastX = rigX + 1.73;
        lab.drawBlock(mastX, deck + 0.13, 1.04, 0.26, { color: '#355569' });
        lab.drawBlock(mastX, deck + 0.78, 0.27, 1.28, { color: '#728896' });
        if (dIdx === 0) {
          lab.drawSpring(carX + 0.60, deck + 0.24, mastX - 0.135, deck + 0.24, 11, 0.2, '#607c88');
          lab.drawVector(carX + 0.44, deck + 0.90, clamp(val * 0.04, 0.38, 0.92), 0, { color: d.color, label: 'F' });
        } else {
          lab.drawBlock(mastX - 0.38, deck + 1.28, 0.94, 0.21, { color: '#2b4f67' });
          lab.drawVector(carX + 0.62, deck + 0.93, clamp(val * 0.20, 0.39, 0.92), 0, { color: d.color, label: 'v' });
        }
      } else if (dIdx === 1) {
        const pistonY = rigY + 0.34 - clamp(val / 25, 0.15, 0.75) * 1.05 + Math.sin(t * 2) * 0.06;
        const left = lab.toScreen(rigX - 1.45, rigY + 0.54);
        const right = lab.toScreen(rigX + 1.45, deck);
        const topFluid = lab.toScreen(rigX, pistonY);
        ctx.save();
        const flG = ctx.createLinearGradient(0, topFluid.y, 0, right.y);
        flG.addColorStop(0, lab.isDark ? '#d97706' : '#fbbf24');
        flG.addColorStop(1, lab.isDark ? '#78350f' : '#d97706');
        ctx.fillStyle = flG;
        ctx.fillRect(left.x, topFluid.y, right.x - left.x, right.y - topFluid.y);
        ctx.strokeStyle = c.metal;
        ctx.lineWidth = 2;
        ctx.strokeRect(left.x, left.y, right.x - left.x, right.y - left.y);
        // Silindir yan ölçek çizgileri
        ctx.strokeStyle = 'rgba(255,255,255,0.42)';
        ctx.lineWidth = 1;
        for (let k = 1; k <= 4; k++) {
          const ty = lerp(right.y, left.y, k * 0.2);
          ctx.beginPath(); ctx.moveTo(left.x + 2, ty); ctx.lineTo(left.x + 11, ty); ctx.stroke();
        }
        ctx.restore();
        lab.drawBlock(rigX, pistonY + 0.10, 2.87, 0.20, { color: '#6e8897' });
        lab.drawBlock(rigX, pistonY + 0.60, 0.30, 1.0, { color: '#6e8897' });
        lab.drawVector(rigX, pistonY + 1.62, 0, -0.61, { color: d.color, label: 'F' });
      } else {
        const lift = 0.5 - 0.5 * Math.cos(t * clamp(3.0 / state.tVal, 0.8, 4.0));
        const loadY = rigY + lerp(-1.19, 0.53, lift);
        lab.drawBlock(rigX - 1.94, deck + 1.47, 0.30, 2.94, { color: '#6e8897' });
        lab.drawBlock(rigX - 1.03, deck + 2.95, 2.12, 0.21, { color: '#4c6576' });
        lab.drawCord(rigX, deck + 2.61, rigX, loadY + 0.305, c.metal);
        lab.drawPulley(rigX, deck + 2.61, 0.39, lift * Math.PI * 2);
        lab.drawBlock(rigX, loadY, 1.12, 0.61, { color: d.color, label: `${state.mVal} kg` });
      }

      lab.queueLabel(d.tool, rigX, rigY - rigHalfH + 0.56, { color: c.text, plain: true, bold: true });
      lab.registerScrubHandle(
        'si_derived',
        listX,
        listY - listHalfH + 0.56,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : dIdx;
          state.derived = clamp(Math.round(base + dyPx / 48), 0, DERIVED_921.length - 1);
          state.syncUI?.();
        },
        { radius: 22, color: accent, axis: 'y', hint: '↕ Türetilmiş nicelik', getValue: () => dIdx }
      );
      lab.registerScrubHandle(
        'si_mass',
        rigX,
        rigY,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.mVal;
          state.mVal = clamp(Math.round(base - dyPx / 10), 1, 20);
          state.syncUI?.();
        },
        { radius: 20, color: d.color, axis: 'y', hint: '↕ Kütle m (kg)', getValue: () => state.mVal }
      );
      lab.registerScrubHandle(
        'si_length',
        rigX,
        rigY - 1.55,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.lVal;
          state.lVal = clamp(Math.round((base + dxPx / 20) * 2) / 2, 1, 10);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'x', hint: '⇄ Uzunluk l (m)', getValue: () => state.lVal }
      );
      lab.registerScrubHandle(
        'si_time',
        rigX + 2.1,
        rigY + 1.1,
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

  /* =========================================================================
   * 6. FİZ.9.2.7 — Hareket Türleri: Öteleme, Dönme, Titreşim ve Sikloid
   * ========================================================================= */
  {
    code: 'FİZ.9.2.7',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Hareket Türleri (Öteleme, Dönme, Titreşim ve Yuvarlanma)',
    skill: 'FBAB2 • Sınıflandırma',
    outcome: 'Öteleme, dönme ve titreşim hareketlerini karşılaştırır ve bir cismin birden fazla hareket türü yapabileceğini gözlemler.',
    context: 'Hava rayında kayan kızak, düşey yay sarkacı ve yuvarlanan tekerlek aynı düzenekte üç hareket örneği sunar.',
    steps: [
      'Tahmin Et: Bir cisim aynı anda birden fazla hareket türü yapabilir mi? Yuvarlanan bir tekerleğin kenarındaki noktanın izleyeceği yolu kafanda çiz.',
      'Gözle: Tekerlek yarıçapını ve dönüşünü değiştirerek merkez noktası ile kenar işaretinin izlediği yörüngeleri, hava rayı kızağı ve yay sarkacıyla karşılaştır.',
      'Açıkla: Öteleme, dönme ve titreşim hareketlerini ayırt et; yuvarlanmanın neden bileşik bir hareket olduğunu kenar noktasının iziyle açıkla.'
    ],
    misconception: 'Bir cisim aynı anda yalnızca bir hareket türü yapabilir sanılabilir. Yuvarlanan tekerlek hem döner hem ötelenir.',
    boundary: 'Tekerlek yatay rayda kaymadan yuvarlanır. Kırmızı işaret tekerleğin kenarındaki aynı noktayı gösterir.',
    legend: [
      { color: PALETTE.red, label: 'Tekerlek işareti' },
      { color: PALETTE.blue, label: 'Ray kızağı' },
      { color: PALETTE.indigo, label: 'Yay sarkacı' }
    ],
    controls: [
      { id: 'radius', label: 'Tekerlek Yarıçapı', min: 0.6, max: 1.6, step: 0.1, default: 1.0, unit: 'm' },
      { id: 'omega', label: 'Tekerlek dönüşü', type: 'select', default: 1.5, options: [
        { value: 0.75, label: 'Yavaş' }, { value: 1.5, label: 'Orta' }, { value: 3, label: 'Hızlı' }
      ] }
    ],
    presets: [
      { label: 'Standart (R = 1 m)', values: { radius: 1.0, omega: 1.5 } },
      { label: 'Hızlı Dönme', values: { radius: 0.9, omega: 3.0 } },
      { label: 'Büyük Tekerlek', values: { radius: 1.5, omega: 0.75 } }
    ],
    probe: {
      question: 'Yuvarlanan tekerlek hangi hareketleri birlikte yapar?',
      options: ['Yalnız öteleme', 'Titreşim ve dönme', 'Yalnız titreşim', 'Öteleme ve dönme'],
      correct: 3,
      explanation: 'Tekerleğin merkezi ray boyunca ötelenirken tekerlek kendi merkezi çevresinde döner.'
    },
    init(state) {
      state.rollT = 0;
      state.finished = false;
    },
    onControlChange(state) {
      state.rollT = 0;
      state.finished = false;
    },
    update(state, dt) {
      const maxSpan = 12.0;
      const vCm = Math.max(0.05, state.radius * state.omega);
      const tEnd = maxSpan / vCm;
      state.rollT = Math.min(tEnd, (state.rollT || 0) + dt);
      if (state.rollT >= tEnd) state.finished = true;
    },
    render2D(lab, state) {
      lab.setView(0, 0.7, 17.3, '', 8.9);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const R = state.radius;
      const w = state.omega;
      const t = state.rollT || 0;
      const phi = w * t; // total rotation angle rad
      const xStart = -6.0;
      const yGround = -2.2;
      const cx = xStart + R * phi;
      const cy = yGround + R;

      lab.drawCircuitPanel(-8.12, 4.78, -0.25, 1.42);
      lab.drawCircuitPanel(0.25, 4.78, 8.12, 1.42);
      lab.drawCircuitPanel(-8.12, 1.13, 8.12, -3.38);
      lab.drawLabBench(yGround, -7.78, 7.78, { thickness: 0.29, ticks: true, material: 'steel' });
      // Alt yuvarlanma rayı uç stoperleri ve başlangıç optik fotokapı kemeri
      ctx.save();
      for (const sxB of [-7.55, 7.55]) {
        const pb = lab.toScreen(sxB, yGround);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(pb.x - 6, pb.y - 16, 12, 16, [2.5, 2.5, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(pb.x + (sxB < 0 ? 4 : -6), pb.y - 13, 2, 10);
      }
      const pGate0 = lab.toScreen(xStart, yGround);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pGate0.x - 6, pGate0.y);
      ctx.lineTo(pGate0.x - 6, pGate0.y - 26);
      ctx.lineTo(pGate0.x + 6, pGate0.y - 26);
      ctx.lineTo(pGate0.x + 6, pGate0.y);
      ctx.stroke();
      ctx.fillStyle = phi > 0.08 ? '#22c55e' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(pGate0.x, pGate0.y - 26, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      // Contact shadow under rolling wheel
      const pContact = lab.toScreen(cx, yGround);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      ctx.beginPath();
      ctx.ellipse(pContact.x, pContact.y + 1, R * 0.48 * lab.scale, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Merkez doğrusal öteleme izi (kesikli camgöbeği) + kenar sikloid eğrisi
      if (phi > 0.04) {
        ctx.save();
        const pCenterStart = lab.toScreen(xStart, cy);
        const pCenterNow = lab.toScreen(cx, cy);
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pCenterStart.x, pCenterStart.y);
        ctx.lineTo(pCenterNow.x, pCenterNow.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        const stepsCyc = Math.max(12, Math.ceil(phi * 14));
        for (let i = 0; i <= stepsCyc; i++) {
          const a = (phi * i) / stepsCyc;
          const pt = lab.toScreen(xStart + R * (a - Math.sin(a)), yGround + R * (1 - Math.cos(a)));
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();
      }
      // Kauçuk lastik dış çemberi ve tırtıllı diş izleri + metal jant
      {
        const pc = lab.toScreen(cx, cy);
        const rPxW = R * lab.scale;
        ctx.save();
        ctx.strokeStyle = lab.isDark ? '#1e293b' : '#0f172a';
        ctx.lineWidth = Math.max(4.5, rPxW * 0.16);
        ctx.beginPath();
        ctx.arc(pc.x, pc.y, Math.max(6, rPxW * 0.92), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = lab.isDark ? '#475569' : '#334155';
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 12; k++) {
          const a = -phi + (k * Math.PI) / 6;
          ctx.beginPath();
          ctx.moveTo(pc.x + Math.cos(a) * rPxW * 0.86, pc.y - Math.sin(a) * rPxW * 0.86);
          ctx.lineTo(pc.x + Math.cos(a) * rPxW * 1.00, pc.y - Math.sin(a) * rPxW * 1.00);
          ctx.stroke();
        }
        ctx.restore();
      }
      lab.drawPulley(cx, cy, R * 0.84, phi);
      // Merkez öteleme hızı oku (v_KM) ve dönüş yönü yayı (ω)
      {
        const pc = lab.toScreen(cx, cy);
        const rPxW = R * lab.scale;
        ctx.save();
        // Kütle merkezi öteleme oku
        const arrLen = clamp(R * w * 14, 24, 58);
        ctx.strokeStyle = '#38bdf8';
        ctx.fillStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(pc.x, pc.y);
        ctx.lineTo(pc.x + arrLen, pc.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pc.x + arrLen + 6, pc.y);
        ctx.lineTo(pc.x + arrLen - 2, pc.y - 4);
        ctx.lineTo(pc.x + arrLen - 2, pc.y + 4);
        ctx.closePath();
        ctx.fill();
        // Saat yönünde dönüş oku yayı
        const arcR = Math.max(12, rPxW * 0.56);
        ctx.strokeStyle = '#fbbf24';
        ctx.fillStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pc.x, pc.y, arcR, -Math.PI * 0.72, -Math.PI * 0.16);
        ctx.stroke();
        const aEnd = -Math.PI * 0.16;
        const ax = pc.x + Math.cos(aEnd) * arcR;
        const ay = pc.y + Math.sin(aEnd) * arcR;
        ctx.beginPath();
        ctx.moveTo(ax + 3, ay + 5);
        ctx.lineTo(ax - 5, ay + 1);
        ctx.lineTo(ax + 1, ay - 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Rim reflector point P (starts at bottom at phi = 0) with luminous LED halo
      const px = xStart + R * (phi - Math.sin(phi));
      const py = yGround + R * (1 - Math.cos(phi));
      const sp = lab.toScreen(px, py);
      ctx.save();
      const ledG = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, 14);
      ledG.addColorStop(0, '#ffffff');
      ledG.addColorStop(0.45, PALETTE.red);
      ledG.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = ledG;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Top-left comparison: Pure Translation (Öteleme) — tekerleksiz hava rayı kızağı (saf öteleme)
      const transY = 2.08;
      lab.drawLabBench(transY, -7.58, -0.83, { thickness: 0.24, ticks: true, material: 'steel' });
      const cartX = -6.0 + (cx - xStart) / 3;
      ctx.save();
      // Hava rayı uç stoperleri ve sol hava pompası besleme hortumu
      const pAirL = lab.toScreen(-7.42, transY);
      const pAirR = lab.toScreen(-0.98, transY);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      for (const pxEnd of [pAirL.x, pAirR.x]) {
        ctx.beginPath();
        ctx.roundRect(pxEnd - 4.5, pAirL.y - 11, 9, 11, [2, 2, 0, 0]);
        ctx.fill();
        ctx.stroke();
      }
      // Hava yastığı mikro delik hattı
      ctx.fillStyle = 'rgba(103, 232, 249, 0.55)';
      for (let hx = pAirL.x + 10; hx < pAirR.x - 8; hx += 12) {
        ctx.beginPath();
        ctx.arc(hx, pAirL.y + 2, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      // Stroboskopik eşit aralıklı hayalet izler (yalnızca öteleme)
      for (let g = -5.85; g < cartX - 0.65; g += 0.68) {
        const gp = lab.toScreen(g, transY + 0.34);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.22)';
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.42)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(gp.x - 10, gp.y - 6, 20, 12, 2.5);
        ctx.fill();
        ctx.stroke();
      }
      // Tekerleksiz alüminyum hava-rayı kızağı (V-kızak pabuçları + mavi anodize gövde + hız oku)
      const pSledC = lab.toScreen(cartX, transY + 0.36);
      const sledW = clamp(1.24 * lab.scale, 36, 62);
      const sledH = clamp(0.48 * lab.scale, 15, 24);
      const pBaseY = lab.toScreen(cartX, transY).y;
      // İnce cyan hava yastığı film parıltısı
      ctx.fillStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.fillRect(pSledC.x - sledW * 0.46, pBaseY - 2, sledW * 0.92, 2);
      // PTFE kayma pabuçları
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(pSledC.x - sledW * 0.42, pBaseY - 5, sledW * 0.24, 3.5);
      ctx.fillRect(pSledC.x + sledW * 0.18, pBaseY - 5, sledW * 0.24, 3.5);
      // Ana kızak gövdesi (aerodinamik eğimli metalik blok)
      const slG = ctx.createLinearGradient(0, pBaseY - 5 - sledH, 0, pBaseY - 5);
      slG.addColorStop(0, '#60a5fa');
      slG.addColorStop(0.45, '#2563eb');
      slG.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = slG;
      ctx.strokeStyle = '#bfdbfe';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(pSledC.x - sledW * 0.5, pBaseY - 5);
      ctx.lineTo(pSledC.x - sledW * 0.38, pBaseY - 5 - sledH);
      ctx.lineTo(pSledC.x + sledW * 0.38, pBaseY - 5 - sledH);
      ctx.lineTo(pSledC.x + sledW * 0.5, pBaseY - 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Kütle merkezi pini ve doğrusal öteleme hız oku
      const cmY = pBaseY - 5 - sledH * 0.5;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(pSledC.x, cmY, 3, 0, Math.PI * 2);
      ctx.fill();
      const vArrow = 24;
      ctx.strokeStyle = '#93c5fd';
      ctx.fillStyle = '#93c5fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pSledC.x + 5, cmY);
      ctx.lineTo(pSledC.x + 5 + vArrow, cmY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pSledC.x + 10 + vArrow, cmY);
      ctx.lineTo(pSledC.x + 3 + vArrow, cmY - 3.5);
      ctx.lineTo(pSledC.x + 3 + vArrow, cmY + 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      lab.queueLabel('Öteleme', -4.2, 4.27, { color: c.text, bold: true, plain: true });

      // Top-right comparison: Vibration (Titreşim - Düşey Yay Sarkacı)
      const pivX = 4.1;
      const pivY = 3.74;
      const L0 = 0.92;
      const ampSpr = 0.34;
      const omegaVib = 4.2;
      const yOff = ampSpr * Math.cos(omegaVib * t);
      const Lnow = L0 + yOff;
      const by = pivY - Lnow;
      const pendBase = 1.80;
      lab.drawBlock(pivX, pendBase, 4.65, 0.18, { color: '#455f70' });
      for (const side of [-1, 1]) {
        lab.drawBlock(pivX + side * 1.93, (pendBase + pivY) * 0.5, 0.15, pivY - pendBase, { color: '#667e8f' });
      }
      lab.drawBlock(pivX, pivY + 0.03, 4.03, 0.15, { color: '#455f70' });
      // Sağ yanda dikey genlik cetveli ve denge seviyesi (y₀)
      ctx.save();
      const pEqL = lab.toScreen(pivX - 0.85, pivY - L0);
      const pEqR = lab.toScreen(pivX + 1.15, pivY - L0);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(pEqL.x, pEqL.y);
      ctx.lineTo(pEqR.x, pEqR.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const pMinY = lab.toScreen(pivX + 0.92, pivY - (L0 - ampSpr));
      const pMaxY = lab.toScreen(pivX + 0.92, pivY - (L0 + ampSpr));
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.55)' : 'rgba(51, 65, 85, 0.50)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pMinY.x, pMinY.y - 4);
      ctx.lineTo(pMinY.x, pMaxY.y + 4);
      ctx.stroke();
      for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
        const ty = pMinY.y + frac * (pMaxY.y - pMinY.y);
        ctx.beginPath();
        ctx.moveTo(pMinY.x - 4, ty);
        ctx.lineTo(pMinY.x + (frac === 0.5 ? 6 : 3.5), ty);
        ctx.stroke();
      }
      // Genlik sınır bantları
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.35)';
      ctx.setLineDash([2, 3]);
      for (const pyLim of [pMinY.y, pMaxY.y]) {
        ctx.beginPath();
        ctx.moveTo(pEqL.x + 12, pyLim);
        ctx.lineTo(pMinY.x, pyLim);
        ctx.stroke();
      }
      ctx.restore();
      // Helisel yay ve üst bağlantı halkası
      lab.drawSpring(pivX, pivY - 0.04, pivX, by + 0.20, 10, 0.34, lab.isDark ? '#cbd5e1' : '#475569');
      lab.drawCircuitTerminal(pivX, pivY, '#aabec9');
      // Asılı kütle (indiyo-metalik silindirik ağırlık + pirinç askı pimi + titreşim hız oku)
      const bp = lab.toScreen(pivX, by);
      ctx.save();
      const mw = clamp(0.62 * lab.scale, 18, 30);
      const mh = clamp(0.42 * lab.scale, 13, 21);
      const bobG = ctx.createLinearGradient(bp.x - mw * 0.5, bp.y - mh * 0.5, bp.x + mw * 0.5, bp.y + mh * 0.5);
      bobG.addColorStop(0, '#a5b4fc');
      bobG.addColorStop(0.45, PALETTE.indigo);
      bobG.addColorStop(1, '#312e81');
      ctx.fillStyle = bobG;
      ctx.strokeStyle = '#c7d2fe';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(bp.x - mw * 0.5, bp.y - mh * 0.45, mw, mh, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y - mh * 0.45, 2.6, 0, Math.PI * 2);
      ctx.fill();
      // Anlık düşey titreşim hız oku
      const vyNorm = -Math.sin(omegaVib * t);
      if (Math.abs(vyNorm) > 0.14) {
        const vLen = vyNorm * 18;
        ctx.strokeStyle = '#c4b5fd';
        ctx.fillStyle = '#c4b5fd';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(bp.x - mw * 0.72, bp.y);
        ctx.lineTo(bp.x - mw * 0.72, bp.y + vLen);
        ctx.stroke();
        const dirY = vLen > 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(bp.x - mw * 0.72, bp.y + vLen + dirY * 5);
        ctx.lineTo(bp.x - mw * 0.72 - 3.2, bp.y + vLen - dirY * 1.5);
        ctx.lineTo(bp.x - mw * 0.72 + 3.2, bp.y + vLen - dirY * 1.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      lab.queueLabel('Titreşim', pivX, 4.27, { color: c.text, bold: true, plain: true });
      lab.queueLabel('Öteleme ve dönme', 0, -2.97, { color: c.text, bold: true, plain: true });
      {
        const pRollPill = lab.toScreen(5.75, 0.68);
        drawInstrumentPill(ctx, pRollPill.x, pRollPill.y, 'Bileşik İz', `φ=${fmt((phi * 180 / Math.PI) % 360, 0)}° · v=${fmt(R * w, 2)} m/s`, {
          accent: PALETTE.red,
          dark: lab.isDark,
          align: 'right'
        });
      }

      lab.registerHandle(
        'wheel_radius',
        clamp(cx, -7.2, 7.2),
        yGround + R * 2,
        (_wx, wy) => {
          state.radius = clamp(Math.round(((wy - yGround) * 0.5) * 10) / 10, 0.6, 1.6);
          state.syncUI?.();
        },
        { radius: 17, color: PALETTE.amber, hint: 'Yarıçap R' }
      );
    },
    measure(state) {
      const w = Number(state.omega) || 1.5;
      const tNow = (state.t || 0) % 8;
      const mode = { 0.75: 'Yavaş', 1.5: 'Orta', 3: 'Hızlı' }[w] ?? 'Orta';
      return {
        metrics: [
          { label: 'Kızak Gövdesi', value: 'Öteleme', unit: '' },
          { label: 'Yay Sarkacı', value: 'Titreşim', unit: '' },
          { label: 'Tekerlek', value: 'Öteleme ve dönme', unit: '' }
        ],
        headers: ['Tekerlek dönüşü', 'Kızak gövdesi', 'Yay sarkacı', 'Tekerlek'],
        row: [mode, 'Öteleme', 'Titreşim', 'Öteleme ve dönme'],
        plot: {
          title: 'Tekerlek Kenarı (Dönme+Öteleme) ve Gövde Hızı',
          xLabel: 'Zaman t (s)',
          yLabel: 'Göreli Yatay Hız (v / v₀)',
          xMin: 0,
          xMax: 8,
          yMin: -0.1,
          yMax: 2.25,
          color: PALETTE.amber,
          primaryLabel: 'Tekerlek noktası (1 + sin ωt)',
          secondaryLabel: 'Kızak gövdesi (sabit v₀)',
          secondaryColor: PALETTE.blue,
          curveFn: (t) => 1 + Math.sin(w * t),
          secondaryFn: () => 1,
          point: { x: tNow, y: 1 + Math.sin(w * tNow) }
        }
      };
    }
  },
  /* =========================================================================
   * 7. FİZ.9.3.3 — Pascal İlkesi ve Hidrolik Kaldırma Sistemi
   * ========================================================================= */
  {
    code: 'FİZ.9.3.3',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Sıvılarda Basıncın Günlük Hayat Uygulamaları (Pascal İlkesi ve Hidrolik)',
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
      { id: 'h1', label: 'Küçük Piston İnişi', min: 0.05, max: 0.50, step: 0.05, default: 0.25, unit: 'm' }
    ],
    presets: [
      { label: 'Oto Krikosu (20×)', values: { f1: 500, a1: 0.02, a2: 0.40, h1: 0.30 } },
      { label: 'Ağır Kamyon (40×)', values: { f1: 400, a1: 0.02, a2: 0.80, h1: 0.40 } },
      { label: 'Düşük Oran (5×)', values: { f1: 600, a1: 0.04, a2: 0.20, h1: 0.20 } }
    ],
    probe: {
      question: 'Bir hidrolik krikoda 0,02 m² alana sahip küçük pistona 300 N kuvvet uygulanıyor. Büyük pistonun alanı 0,50 m² ise büyük pistondaki kaldırma kuvveti kaç N olur?',
      options: ['1500 N', '3000 N', '7500 N', '15000 N'],
      correct: 2,
      explanation: 'Pascal ilkesine göre sıvı basıncı her iki pistonda eşittir. Büyük pistonun alanı küçük pistonun 25 katı olduğundan çıkış kuvveti de giriş kuvvetinin 25 katı (7500 N) olur.'
    },
    init() {},
    update() {},
    render2D(lab, state) {
      lab.setView(0, 0.66, 13.7, '', 8.6);
      lab.drawStudioBay({ mode: 'fluid' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const P = state.f1 / state.a1; // Pa
      const gain = state.a2 / state.a1;
      const f2 = state.f1 * gain;
      const h2 = state.h1 / gain;

      // Visual widths proportional to piston areas
      const w1 = clamp(0.75 + state.a1 * 18, 0.85, 1.7);
      const w2 = clamp(1.8 + state.a2 * 3.4, 2.0, 4.4);
      const x1 = -3.4;
      const x2 = 2.0;
      const yBot = -2.4;
      const y1 = 0.7 - state.h1 * 2.2;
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
      // Connecting bottom channel + canlı Pascal basınç iletim akış okları
      ctx.fillRect(chL.x, chL.y, chR.x - chL.x, chR.y - chL.y);
      {
        const pPipeL = lab.toScreen(x1, yBot + 0.36);
        const pPipeR = lab.toScreen(x2, yBot + 0.36);
        drawFlowStreamlines(ctx, [
          [pPipeL.x, pPipeL.y - 12],
          [pPipeL.x, pPipeL.y],
          [pPipeR.x, pPipeR.y],
          [pPipeR.x, pPipeR.y - 12]
        ], {
          t: state.t || 0,
          speed: 36,
          color: PALETTE.cyan,
          width: 2.0,
          alpha: 0.65,
          chevrons: 3
        });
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

      // Car / heavy load resting on large piston
      lab.drawCart(x2, y2 + 0.36, Math.min(2.6, w2 * 0.85), 0.84, { style: 'road', color: PALETTE.blue, label: 'Yük' });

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
        const pGain = lab.toScreen(5.9, 3.8);
        drawInstrumentPill(ctx, pGain.x, pGain.y, 'Pascal Çarpanı', `F₂ = ${fmt(f2, 0)} N (A₂/A₁=${fmt(gain, 1)}×)`, {
          accent: PALETTE.emerald,
          dark: lab.isDark,
          align: 'right'
        });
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
      { id: 'blockH', label: 'Prizma Yüksekliği', min: 0.4, max: 1.5, step: 0.1, default: 0.8, unit: 'm' },
      { id: 'area', label: 'Taban Alanı', min: 0.2, max: 1.0, step: 0.1, default: 0.5, unit: 'm²' }
    ],
    presets: [
      { label: 'Sığ Konum (0.3 m)', values: { rhoL: 1000, depth: 0.3, blockH: 0.8, area: 0.5 } },
      { label: 'Derin Konum (2.0 m)', values: { rhoL: 1000, depth: 2.0, blockH: 0.8, area: 0.5 } },
      { label: 'Yoğun Sıvı (1300)', values: { rhoL: 1300, depth: 0.8, blockH: 1.0, area: 0.6 } }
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
    init() {},
    update() {},
    render2D(lab, state) {
      lab.setView(0, 0.0, 14.5);
      lab.drawStudioBay({ mode: 'fluids' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const rho = state.rhoL;
      const h1 = state.depth;
      const H = state.blockH;
      const A = state.area;

      const fTop = rho * CONST.g * h1 * A;
      const fBot = rho * CONST.g * (h1 + H) * A;
      const fK = fBot - fTop; // = rho * g * A * H

      // Laboratory bench & borosilicate glass beaker sized so all force vectors stay inside liquid
      const surfY = 2.95;
      const tankBotY = -3.05;
      const tankH = 6.35;
      const tankCX = -0.35;
      const tankW = 8.1;
      const fluidHex = rho >= 1200 ? '#8b5cf6' : rho <= 850 ? '#eab308' : '#0ea5e9';
      lab.drawLabBench(tankBotY, -7.4, 7.4, { thickness: 0.42, ticks: true });

      // Contact shadow under tank + tezgah ayakları
      const tSh = lab.toScreen(tankCX, tankBotY);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(tSh.x, tSh.y + 1, (tankW * 0.51) * lab.scale, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const fx of [-6.4, 5.8]) {
        const pf = lab.toScreen(fx, tankBotY - 0.42);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(pf.x - 10, pf.y, 20, 7);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(pf.x, pf.y + 3.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      lab.drawGlassBeaker(tankCX, tankBotY, tankW, tankH, (surfY - tankBotY) / tankH, fluidHex);

      // Submerged prism (footprint width scales as √A; depth scale keeps top & bottom arrows strictly in fluid)
      const visScaleY = 0.88;
      const blockTopY = surfY - h1 * visScaleY;
      const blockBotY = blockTopY - H * visScaleY;
      const blockW = clamp(2.15 * Math.sqrt(A), 0.96, 2.2);
      const cy = (blockTopY + blockBotY) * 0.5;
      lab.drawCord(tankCX, surfY + 0.55, tankCX, blockTopY, '#94a3b8');
      lab.drawBlock(tankCX, cy, blockW, H * visScaleY, { color: PALETTE.slate, label: 'Prizma' });

      // Translucent immersion tint over prism body
      const pBTL = lab.toScreen(tankCX - blockW * 0.5, blockTopY);
      const pBBR = lab.toScreen(tankCX + blockW * 0.5, blockBotY);
      ctx.save();
      ctx.fillStyle = `${fluidHex}34`;
      ctx.fillRect(pBTL.x, pBTL.y, pBBR.x - pBTL.x, Math.max(0, pBBR.y - pBTL.y));
      ctx.restore();

      // Depth dimension brackets for h₁, H, and h₂ = h₁ + H inside tank
      const dimX = tankCX - tankW * 0.5 + 0.88;
      const pSurfL = lab.toScreen(dimX, surfY);
      const pTopL = lab.toScreen(dimX, blockTopY);
      const pBotL = lab.toScreen(dimX, blockBotY);
      const pBlkEdgeX = lab.toScreen(tankCX - blockW * 0.5, blockTopY).x;
      ctx.save();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(pSurfL.x, pSurfL.y);
      ctx.lineTo(pBotL.x, pBotL.y);
      ctx.moveTo(pSurfL.x - 5, pSurfL.y);
      ctx.lineTo(pSurfL.x + 5, pSurfL.y);
      ctx.moveTo(pTopL.x - 5, pTopL.y);
      ctx.lineTo(pBlkEdgeX, pTopL.y);
      ctx.moveTo(pBotL.x - 5, pBotL.y);
      ctx.lineTo(pBlkEdgeX, pBotL.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Hydrostatic pressure intensity profile arrows along inner left wall (scaled with depth & ρ)
      const rhoNorm = rho / 1600;
      const wallX = tankCX - tankW * 0.5 + 0.08;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.52)';
      ctx.lineWidth = 1.6;
      for (let dStep = 0.6; dStep <= 4.8; dStep += 0.9) {
        const yP = surfY - dStep;
        if (yP < tankBotY + 0.35) break;
        const pLen = (0.12 + dStep * 0.12) * (0.45 + 0.55 * rhoNorm);
        const pW1 = lab.toScreen(wallX, yP);
        const pW2 = lab.toScreen(wallX + pLen, yP);
        ctx.beginPath();
        ctx.moveTo(pW1.x, pW1.y);
        ctx.lineTo(pW2.x - 4, pW2.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pW2.x, pW2.y);
        ctx.lineTo(pW2.x - 5, pW2.y - 2.8);
        ctx.lineTo(pW2.x - 5, pW2.y + 2.8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Unified linear pressure-head scale (NO per-vector clamps):
      // vBotLen - vTopLen === vFkLen exactly, vFkLen stays invariant with depth, arrows never exit fluid
      const unitH = 0.66 * visScaleY * Math.pow((rho * A) / 1600, 0.32);
      const vTopLen = h1 * unitH;
      const vBotLen = (h1 + H) * unitH;
      const vFkLen = H * unitH;

      if (lab.showVectors !== false) {
        lab.drawVector(tankCX, blockTopY + vTopLen, 0, -vTopLen, { color: PALETTE.red, width: 2.9 });
        lab.queueLabel(`F_üst: ${fmt(fTop / 1000, 2)} kN`, tankCX + 0.05, Math.min(surfY - 0.14, blockTopY + vTopLen + 0.24), { color: PALETTE.red });

        lab.drawVector(tankCX, blockBotY - vBotLen, 0, vBotLen, { color: PALETTE.emerald, width: 2.9 });
        lab.queueLabel(`F_alt: ${fmt(fBot / 1000, 2)} kN`, tankCX + 0.05, Math.max(tankBotY + 0.22, blockBotY - vBotLen - 0.26), { color: PALETTE.emerald });

        // Three symmetric depth-graded lateral pressure arrow pairs demonstrating P = ρgh and ΣF_x = 0
        const sideFracs = [0.18, 0.50, 0.82];
        const maxSideLen = Math.max(0.45, (tankW * 0.5 - blockW * 0.5) - 1.15);
        for (let si = 0; si < sideFracs.length; si++) {
          const frac = sideFracs[si];
          const hHere = h1 + H * frac;
          const yHere = blockTopY - H * visScaleY * frac;
          const sLen = Math.min(maxSideLen, hHere * unitH * 0.52);
          lab.drawVector(tankCX - blockW * 0.5 - sLen, yHere, sLen, 0, { color: PALETTE.blue, width: si === 1 ? 2.4 : 1.7 });
          lab.drawVector(tankCX + blockW * 0.5 + sLen, yHere, -sLen, 0, { color: PALETTE.blue, width: si === 1 ? 2.4 : 1.7 });
        }
        const midSideLen = Math.min(maxSideLen, (h1 + H * 0.5) * unitH * 0.52);
        lab.queueLabel('F_sol', tankCX - blockW * 0.5 - midSideLen - 0.34, cy + 0.34, { color: PALETTE.blue, plain: true });
        lab.queueLabel('F_sağ', tankCX + blockW * 0.5 + midSideLen + 0.34, cy + 0.34, { color: PALETTE.blue, plain: true });

        // Visual proof panel beside tank (below gauge): F_alt − F_üst = Fₖ to exact same scale
        const baseDiffY = -2.45;
        const dxAlt = 4.65;
        const dxUst = 5.45;
        const dxNet = 6.25;
        const diffScale = Math.min(1, 2.35 / Math.max(0.01, vBotLen));
        const dBot = vBotLen * diffScale;
        const dTop = vTopLen * diffScale;
        const dNet = vFkLen * diffScale;
        lab.drawVector(dxAlt, baseDiffY, 0, dBot, { color: PALETTE.emerald, width: 2.6, label: 'F_alt' });
        lab.drawVector(dxUst, baseDiffY + dBot, 0, -dTop, { color: PALETTE.red, width: 2.6, label: 'F_üst' });
        lab.drawVector(dxNet, baseDiffY, 0, dNet, { color: PALETTE.amber, width: 3.1, label: 'Fₖ' });
        // Horizontal guide lines connecting base, net top, and F_alt tip
        ctx.save();
        ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.35)' : 'rgba(71,85,105,0.32)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        for (const gy of [baseDiffY, baseDiffY + dNet, baseDiffY + dBot]) {
          const p1 = lab.toScreen(dxAlt - 0.25, gy);
          const p2 = lab.toScreen(dxNet + 0.28, gy);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();
        lab.queueLabel('Kaldırma kuvveti', 5.45, baseDiffY - 0.34, { color: PALETTE.amber, plain: true });
      }
      {
        const pBuoyBadge = lab.toScreen(6.65, 3.35);
        drawInstrumentPill(ctx, pBuoyBadge.x, pBuoyBadge.y, 'Net Kaldırma', `Kaldırma ${fmt(fK / 1000, 2)} kN`, {
          accent: PALETTE.amber,
          dark: lab.isDark,
          align: 'right'
        });
      }

      // Analog net buoyancy gauge cleanly above the vector difference column (zero overlap)
      lab.drawAnalogGauge(5.55, 2.02, 0.90, fK / 1000, 25, 'Net Fₖ', 'kN', PALETTE.amber, false);

      // Direct drag handle on prism to vary depth h₁ 1-to-1 on canvas
      lab.registerHandle('prism_depth', tankCX, cy, (wx, wy) => {
        const newTopY = wy + (H * visScaleY) * 0.5;
        const newH1 = (surfY - newTopY) / visScaleY;
        state.depth = clamp(Math.round(newH1 * 10) / 10, 0.2, 2.2);
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.amber, radius: 15 });

      const lblDimX = tankCX - tankW * 0.5 - 1.15;
      lab.queueLabel(`h₁ = ${fmt(h1, 1)} m`, lblDimX, (surfY + blockTopY) * 0.5, { color: PALETTE.amber, plain: true });
      lab.queueLabel(`H = ${fmt(H, 1)} m`, lblDimX, cy, { color: c.text, plain: true });
      lab.queueLabel(`h₂ = ${fmt(h1 + H, 1)} m`, lblDimX, blockBotY - 0.22, { color: PALETTE.emerald, plain: true });
      lab.queueLabel('Yatay kuvvetler', lblDimX - 0.15, -2.45, { color: PALETTE.blue, plain: true });
      lab.queueLabel(`Net Kaldırma: ${fmt(fK / 1000, 2)} kN`, tankCX, 3.68, { color: PALETTE.amber });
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
      { label: 'Standart (1 kg, 60 s)', values: { power: 400, mass: 1.0, timeS: 60 } },
      { label: 'Yüksek Güç (800 W)', values: { power: 800, mass: 1.0, timeS: 80 } },
      { label: 'Büyük Kütle (2.5 kg)', values: { power: 400, mass: 2.5, timeS: 60 } }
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
        state.timeS = Math.min(150, state.timeS + dt * 12);
        if (state.timeS >= 150) state.finished = true;
        state.syncUI?.();
      }
    },
    render2D(lab, state) {
      const compact = lab.width < 650;
      lab.setView(0, -0.1, compact ? 9.8 : 16, '', compact ? 12 : 7.8);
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
        gradient.addColorStop(0, lab.isDark ? '#293a4d' : '#e9f0f7');
        gradient.addColorStop(1, lab.isDark ? '#101c29' : '#c7d6e5');
        ctx.save();
        ctx.fillStyle = gradient;
        ctx.strokeStyle = sample.color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.roundRect(a.x, a.y, b.x - a.x, b.y - a.y, 8);
        ctx.fill();
        ctx.stroke();

        const plateTop = lab.toScreen(sampleX - 0.88, base + 0.35);
        const plateBottom = lab.toScreen(sampleX + 0.88, base);
        ctx.fillStyle = '#25384a';
        ctx.fillRect(plateTop.x, plateTop.y, plateBottom.x - plateTop.x, plateBottom.y - plateTop.y);
        drawThermalSource(ctx, plateTop.x + 4, plateTop.y - 4, (plateBottom.x - plateTop.x) - 8, 9, {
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
      { label: 'Erime (0 °C)', values: { mass: 0.5, qKJ: 105 } },
      { label: 'Sıvı (50 °C)', values: { mass: 0.5, qKJ: 293 } },
      { label: 'Kaynama (100 °C)', values: { mass: 0.5, qKJ: 900 } },
      { label: 'Buhar (>100 °C)', values: { mass: 0.5, qKJ: 1620 } }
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
      state.finished = false;
    },
    onControlChange(state, id) {
      if (id === 'replay') {
        state.qKJ = 0;
        state.finished = false;
      } else if (id === 'preset' || id === 'qKJ') {
        state.finished = true;
      } else if (state.qKJ >= solveWaterPhase(state.mass, state.qKJ).limitKJ) {
        state.qKJ = 0;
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
      state.qKJ = Math.min(limitKJ, state.qKJ + 140 * dt);
      if (state.qKJ >= limitKJ) state.finished = true;
      state.syncUI?.();
    },
    render2D(lab, state) {
      const compact = lab.width < 640;
      lab.setView(0, compact ? -0.45 : 0, compact ? 9.1 : 15.7, '', compact ? 12.1 : 8.1);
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
          { label: 'Buzun Erime Isısı (0 °C)', value: fmt(st.Q2, 1), unit: 'kJ' },
          { label: 'Etanolün Erime Isısı (−114 °C)', value: fmt(state.mass * ETHANOL_FUSION_KJ_PER_KG, 1), unit: 'kJ' }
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
          title: 'Isınma Eğrisi (Sıcaklık – Isı)',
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
    init() {},
    onControlChange(state) {
      state.t = 0;
    },
    update() {},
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
          title: 'Sıcaklık – Zaman (Isıl Denge)',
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
      { label: 'Işıma (1000 K)', values: { modeIdx: 2, tHot: 1000, kMat: 401, length: 0.5 } }
    ],
    probe: {
      question: 'Güneş’ten gelen enerjinin uzay boşluğunu geçerek Dünya’yı ısıtması hangi ısı aktarım yoluyla gerçekleşir?',
      options: ['Işıma (Radyasyon)', 'İletim ve Konveksiyon', 'İletim', 'Konveksiyon'],
      correct: 0,
      explanation: 'İletim ve konveksiyon maddesel ortam gerektirir; ışıma ise elektromanyetik dalgalarla boşlukta da yayılabilir.'
    },
    init() {},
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
