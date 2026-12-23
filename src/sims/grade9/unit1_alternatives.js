/**
 * 9. Sınıf Fizik — 1. Ünite Alternatif Simülasyon Paketi
 * MEB TYMM: FİZ.9.1.2, FİZ.9.1.3, FİZ.9.1.4
 * Fizik Stüdyo 2B yerel tasarım dili: 2 ekranlı yapı, canlı grafikler, çalışma akışı ve doğrudan tuval etkileşimi.
 */
import { clamp, lerp, fmt, deg2rad } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import {
  drawSkyBackdrop,
  drawGlassVessel,
  drawFlowStreamlines,
  drawInstrumentPill,
  getLabPhoto,
  drawLabPhoto,
  getStageLayout,
  drawWrappedText,
  drawStageHeader,
  drawStageFooter,
  drawMetricBar,
  drawStudioIcon
} from './g9_visual_kit.js';

const BRANCH_ICON_KEYS = {
  mekanik: 'mechanics',
  termodinamik: 'thermodynamics',
  elektromanyetizma: 'electromagnetism',
  optik: 'optics',
  katihal: 'solid-state',
  atom: 'physics',
  nukleer: 'nuclear',
  plazma: 'plasma'
};

const MEB_U91_URL = 'https://tymm.meb.gov.tr/fizik-dersi/unite/43';

function drawTopPill(ctx, lab, text, accent) {
  const L = getStageLayout(lab, { pad: 12, headerH: 34, footerH: 36, gap: 10 });
  drawStageHeader(ctx, L.header, text, { accent, dark: lab.isDark });
}

function drawMissionStrip(ctx, lab, text, passed) {
  const L = getStageLayout(lab, { pad: 12, headerH: 34, footerH: 36, gap: 10 });
  drawStageFooter(ctx, L.footer, [], {
    dark: lab.isDark,
    accent: passed ? PALETTE.emerald : PALETTE.amber,
    message: text
  });
}

function drawInfoCard(ctx, lab, wx, wy, cw, ch, title, bodyLines, accent) {
  const L = getStageLayout(lab, { pad: 12, headerH: 34, footerH: 36, gap: 10 });
  const isLeft = wx < 0;
  const gap = 14;
  const cardW = Math.min(cw, (L.body.w - gap) * 0.5);
  const cardH = Math.min(ch, L.body.h * 0.62);
  const cx = isLeft ? L.body.x : L.body.x + L.body.w - cardW;
  const cy = L.body.y + L.body.h - cardH;
  ctx.save();
  ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(cx, cy, cardW, cardH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.fillRect(cx + 2, cy + 12, 4, cardH - 24);

  const lx = cx + 14;
  let ly = cy + 20;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '800 11px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText(title, lx, ly, cardW - 24);
  ly += 20;

  ctx.font = '500 10.5px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = lab.isDark ? '#e2e8f0' : '#1e293b';
  bodyLines.forEach((line) => {
    if (!line) { ly += 8; return; }
    ly = drawWrappedText(ctx, line, lx, ly, cardW - 24, 15, 2);
  });
  ctx.restore();
}

/* ============================================================================
 * 1. FİZ.9.1.2-altdallar — Teknolojiyi Sök: Fiziğin 8 Alt Dalı
 * ============================================================================ */
const BRANCHES_ALT = [
  { id: 'mekanik', name: 'Mekanik', color: PALETTE.emerald, trait: 'Kuvvet, hareket ve denge' },
  { id: 'termodinamik', name: 'Termodinamik', color: PALETTE.orange, trait: 'Isı aktarımı, sıcaklık ve ısıl denge' },
  { id: 'elektromanyetizma', name: 'Elektromanyetizma', color: PALETTE.blue, trait: 'Elektrik akımı ve manyetik alan' },
  { id: 'optik', name: 'Optik', color: PALETTE.cyan, trait: 'Işığın kırılması, yansıması ve odaklanması' },
  { id: 'katihal', name: 'Katı Hâl Fiziği', color: PALETTE.indigo, trait: 'Kristal yarı iletkenler ve mikroçipler' },
  { id: 'atom', name: 'Atom Fiziği', color: PALETTE.violet, trait: 'Elektron enerji düzeyleri ve lazer ışımı' },
  { id: 'nukleer', name: 'Nükleer Fizik', color: PALETTE.red, trait: 'Atom çekirdeği yapısı ve radyoaktif ışıma' },
  { id: 'plazma', name: 'Yüksek Enerji ve Plazma', color: PALETTE.amber, trait: 'İyonlaşmış gaz ve atom altı çarpışmalar' }
];

export const DEVICES_912 = [
  {
    name: 'Akıllı Telefon Kesiti',
    subtitle: 'Tek cihazda 4 farklı fizik alt dalını söküp incele',
    accent: PALETTE.indigo,
    paramLabel: 'İşlemci & Kamera Yükü',
    hotspots: [
      { id: 'cam', x: -2.92, y: 1.48, label: 'Kamera Merceği', branchIdx: 3, detail: 'Çoklu cam mercekler ışığı sensöre odaklar.' },
      { id: 'chip', x: -2.15, y: 0.28, label: 'Silisyum Mikroçip', branchIdx: 4, detail: 'Kristal yarı iletken transistör anahtarlaması.' },
      { id: 'bat', x: -2.15, y: -1.18, label: 'Isı Borusu & Batarya', branchIdx: 1, detail: 'Oluşan ısının gövdeye dağılıp uzaklaştırılması.' },
      { id: 'ant', x: -1.42, y: 1.12, label: '5G Anten & Bobin', branchIdx: 2, detail: 'Elektromanyetik dalga ve kablosuz şarj bobini.' }
    ]
  },
  {
    name: 'Hastane MR Görüntüleme',
    subtitle: 'Süper iletken mıknatıs, soğutma ve mekanik masa bir arada',
    accent: PALETTE.blue,
    paramLabel: 'Manyetik Alan Şiddeti',
    hotspots: [
      { id: 'mag', x: -1.6, y: 1.35, label: 'Süper İletken Bobin', branchIdx: 2, detail: 'Çok güçlü düzgün manyetik alan oluşturur (MR).' },
      { id: 'cryo', x: -3.3, y: 0.2, label: 'Sıvı Helyum Soğutma', branchIdx: 1, detail: 'Bobini −269 °C civarında tutan ısıl yalıtım.' },
      { id: 'bed', x: -1.6, y: -1.1, label: 'Hassas Kızak Masası', branchIdx: 0, detail: 'Hastayı milimetrik dengede taşıyan ray mekanizması.' },
      { id: 'rf', x: 0.1, y: 0.2, label: 'Yarı İletken Algılayıcı', branchIdx: 4, detail: 'RF sinyallerini dijital görüntüye çeviren devre.' }
    ]
  },
  {
    name: 'Uzay Aracı ve Uydu',
    subtitle: 'Plazma itkisi, yörünge mekaniği ve güneş gözeleri',
    accent: PALETTE.amber,
    paramLabel: 'İyon İtki Gücü',
    hotspots: [
      { id: 'ion', x: -4.2, y: 0.2, label: 'İyon Plazma Nozulu', branchIdx: 7, detail: 'İyonize ksenon gazını yüksek hızla püskürtür.' },
      { id: 'solar', x: -1.1, y: 1.75, label: 'Güneş Panelleri', branchIdx: 4, detail: 'Kristal silisyum gözelerle ışık enerjisinden akım.' },
      { id: 'orb', x: -1.1, y: -1.2, label: 'Yörünge Hareketi', branchIdx: 0, detail: 'Kütle çekimi ve hız dengesiyle yörüngede kalma.' },
      { id: 'tele', x: 1.25, y: 0.2, label: 'Uzay Teleskobu', branchIdx: 3, detail: 'Aynalarla uzak gezegen ışığını toplama.' }
    ]
  },
  {
    name: 'Çarpıştırıcı & Nükleer Tesis',
    subtitle: 'Atom çekirdeği, lazer ve atom altı çarpışmalar',
    accent: PALETTE.red,
    paramLabel: 'Demet Enerjisi',
    hotspots: [
      { id: 'core', x: -2.0, y: 0.2, label: 'Çarpışma Noktası', branchIdx: 7, detail: 'Yüksek enerjili protonların atom altı çarpışması.' },
      { id: 'nuc', x: -0.2, y: 1.4, label: 'Çekirdek Bozunması', branchIdx: 6, detail: 'Kararsız çekirdeklerin radyoaktif ışıma salması.' },
      { id: 'las', x: -3.9, y: 1.2, label: 'Hizalama Lazeri', branchIdx: 5, detail: 'Elektron geçişleriyle eş fazlı tek renkli ışın.' },
      { id: 'dip', x: -3.6, y: -1.1, label: 'Yönlendirici Mıknatıs', branchIdx: 2, detail: 'Yüklü parçacıkları dairesel tünelde büken alan.' }
    ]
  },
  {
    name: 'Elektrikli Otomobil (EV) Kesiti',
    subtitle: 'Elektrik motoru, batarya soğutması, rejeneratif fren ve güç elektroniği',
    accent: PALETTE.emerald,
    paramLabel: 'Motor & Batarya Gücü',
    hotspots: [
      { id: 'ev_brake', x: -3.2, y: -0.9, label: 'Rejeneratif Fren & Süspansiyon', branchIdx: 0, detail: 'Kinetik enerjiyi yavaşlarken geri kazanır ve yol tutuşunu dengeler.' },
      { id: 'ev_bat', x: -1.4, y: -0.6, label: 'Batarya Termal Yönetimi', branchIdx: 1, detail: 'Sıvı soğutma plakaları lityum hücreleri ideal sıcaklıkta tutar.' },
      { id: 'ev_mot', x: 0.9, y: -0.9, label: 'Kalıcı Mıknatıslı Motor', branchIdx: 2, detail: 'Döner manyetik alanla tekerleklere anlık yüksek tork üretir.' },
      { id: 'ev_inv', x: -0.3, y: 0.9, label: 'SiC Yarı İletken İnverter', branchIdx: 4, detail: 'Silisyum karbür güç çipleri doğru akımı üç fazlı motor akımına çevirir.' }
    ]
  },
  {
    name: 'Fiber Optik & Lazer İletişim',
    subtitle: 'Lazer diyot, tam yansımalı cam fiber ve fotodiyot alıcı',
    accent: PALETTE.cyan,
    paramLabel: 'Lazer Sinyal Gücü',
    hotspots: [
      { id: 'fo_las', x: -3.6, y: 0.2, label: 'Yarı İletken Lazer Diyot', branchIdx: 5, detail: 'Elektronların enerji düzeyleri arası geçişiyle eş fazlı lazer üretir.' },
      { id: 'fo_core', x: -1.2, y: 0.2, label: 'Tam Yansımalı Cam Fiber', branchIdx: 3, detail: 'Işık darbelerini yüksek kırılma indisi farkıyla kilometrelerce taşır.' },
      { id: 'fo_pd', x: 1.5, y: 0.2, label: 'Silisyum Fotodiyot Alıcı', branchIdx: 4, detail: 'Işık fotonlarını yarı iletken kristal yapıda elektrik akımına çevirir.' },
      { id: 'fo_rf', x: -2.4, y: -1.1, label: 'Yüksek Frekanslı RF Sürücü', branchIdx: 2, detail: 'Dijital veriyi gigahertz hızında elektromanyetik darbelere kodlar.' }
    ]
  },
  {
    name: 'Füzyon Tokamak Reaktörü',
    subtitle: 'Manyetik hapsedilmiş plazma, çekirdek birleşmesi ve ısı çevrimi',
    accent: PALETTE.violet,
    paramLabel: 'Plazma Hapsedilme Gücü',
    hotspots: [
      { id: 'tk_pl', x: -1.6, y: 0.2, label: 'Toroidal Plazma Halkası', branchIdx: 7, detail: '150 milyon °C sıcaklıktaki iyonize gaz manyetik kafeste döner.' },
      { id: 'tk_nuc', x: -0.1, y: 0.2, label: 'Döteryum–Trityum Füzyonu', branchIdx: 6, detail: 'Hafif atom çekirdekleri birleşerek yüksek nükleer enerji açığa çıkarır.' },
      { id: 'tk_mag', x: -3.1, y: -0.9, label: 'Süper İletken D-Bobinler', branchIdx: 2, detail: 'Güçlü toroidal manyetik alan plazmanın çepere değmesini önler.' },
      { id: 'tk_hx', x: 1.3, y: -0.9, label: 'Isı Eşanjörü & Türbin', branchIdx: 1, detail: 'Duvar battaniyesinde toplanan ısıyı buhar çevrimiyle elektriğe dönüştürür.' }
    ]
  }
];

export const CLASSIFY_CASES_912 = [
  { text: 'Asma köprü halatlarının rüzgârda dengeyi koruması', branchIdx: 0, clue: 'Kuvvet, gerilme ve mekanik denge' },
  { text: 'Vakumlu termosun sıcak içeceği saatlerce sıcak tutması', branchIdx: 1, clue: 'Isı aktarımı ve ısıl yalıtım' },
  { text: 'MR cihazında güçlü mıknatıslarla görüntü alınması', branchIdx: 2, clue: 'Elektrik akımı ve manyetik alan (PET değil!)' },
  { text: 'Fiber optik kabloda ışığın tam yansımayla veri taşıması', branchIdx: 3, clue: 'Işığın cam ortamda yansıması ve kırılması' },
  { text: 'Akıllı telefon işlemcisindeki milyarlarca silisyum transistör', branchIdx: 4, clue: 'Düzenli kristal örgü ve yarı iletken iletimi' },
  { text: 'Lazer ışınının elektron geçişleriyle eş fazlı üretilmesi', branchIdx: 5, clue: 'Çekirdek değil, elektron enerji düzeyleri' },
  { text: 'PET taramasında radyoaktif çekirdek ışımasının algılanması', branchIdx: 6, clue: 'Atom çekirdeğinin kararsız bozunması' },
  { text: 'Uzay aracında iyonlaşmış gaz püskürten plazma itki motoru', branchIdx: 7, clue: 'Aşırı yüksek enerjili iyonize gaz (plazma)' }
];

/* ============================================================================
 * 2. FİZ.9.1.3-biliminsanlari — Tarihi Deney Tezgâhı
 * ============================================================================ */
export const SCIENTISTS_ALT = [
  {
    name: 'İbnülheysem',
    portrait: 'assets/scientists/portraits/ibnul-heysem.jpg',
    short: 'İbnülheysem',
    era: '965–1040',
    apparatus: 'Karanlık Oda (Camera Obscura)',
    method: 'Hipotez ve Kontrollü Optik Deney',
    contribution: 'Görmenin gözden çıkan ışınla değil, cisimden göze gelen doğrusal ışınlarla gerçekleştiğini kanıtladı.',
    daily: 'Fotoğraf makineleri, akıllı telefon kameraları ve göz optiği.',
    accent: PALETTE.amber
  },
  {
    name: 'Hâzinî',
    portrait: null,
    short: 'Hâzinî',
    era: '1077–1155',
    apparatus: 'Hikmet Terazisi (Hidrostatik Tartım)',
    method: 'Hassas Ölçüm ve Özkütle Analizi',
    contribution: 'Beş kefeli hassas terazisiyle metallerin hava ve sudaki ağırlıklarından alaşım saflığını belirledi.',
    daily: 'Analitik laboratuvar terazileri ve malzeme saflık ölçümü.',
    accent: PALETTE.cyan
  },
  {
    name: 'El-Cezerî',
    portrait: 'assets/scientists/portraits/el-cezeri.jpg',
    short: 'El-Cezerî',
    era: '1136–1206',
    apparatus: 'Su Çarkı ve Krank–Piston Mekanizması',
    method: 'Mekanik Tasarım ve Geri Besleme',
    contribution: 'Su gücü, dişli, şamandıra ve krank–biyel mekanizmalarıyla otomatik çalışan makineler üretti.',
    daily: 'Otomatik kontrol sistemleri, robotik aktüatörler ve pompalar.',
    accent: PALETTE.emerald
  },
  {
    name: 'Galileo Galilei',
    portrait: 'assets/scientists/portraits/galileo.jpg',
    short: 'Galileo',
    era: '1564–1642',
    apparatus: 'Zilli Eğik Düzlem Oluk Deneyi',
    method: 'Hareketi Yavaşlatarak Sayısal Ölçüm',
    contribution: 'Eğik düzlemde eşit zaman aralıklarında alınan yolları ölçerek düzgün hızlanan hareketi sayısallaştırdı.',
    daily: 'Araç ivmelenmesi, sürüş güvenliği ve spor kinematiği.',
    accent: PALETTE.blue
  },
  {
    name: 'Isaac Newton',
    portrait: 'assets/scientists/portraits/newton.jpg',
    short: 'Newton',
    era: '1643–1727',
    apparatus: 'Cam Prizma ve Beyaz Işık Tayfı',
    method: 'Tekrarlı Optik Deney ve Modelleme',
    contribution: 'Beyaz ışığın renklerin bileşimi olduğunu prizmayla gösterdi; hareket ve kütle çekim ilkelerini kurdu.',
    daily: 'Spektrometreler, uydu yörüngeleri ve yapı mühendisliği.',
    accent: PALETTE.violet
  },
  {
    name: 'Albert Einstein',
    portrait: 'assets/scientists/portraits/einstein.jpg',
    short: 'Einstein',
    era: '1879–1955',
    apparatus: 'Fotoelektrik Kuvars Tüp Deneyi',
    method: 'Düşünce Deneyi ve Kuramsal Sentez',
    contribution: 'Işığın enerji paketleri (foton) taşıdığını öne sürerek eşik frekansı verisini açıkladı.',
    daily: 'Güneş panelleri, fotoselli kapılar ve dijital kamera sensörleri.',
    accent: PALETTE.red
  }
];

/* ============================================================================
 * 3. FİZ.9.1.4-merkezler — 7 Bilimsel Araştırma Merkezi Görev Masası
 * ============================================================================ */
const MISSIONS_914 = [
  {
    name: '1. ASELSAN (Savunma Elektroniği & AESA Radar)',
    short: 'ASELSAN',
    accent: PALETTE.cyan,
    role: 'Radar ve Elektro-Optik Mühendisi',
    focus: 'Faz dizinli hava radarı menzili, elektro-optik algılama ve sinyal yankı süresi'
  },
  {
    name: '2. TÜBİTAK (Ulusal Metroloji, Çip & Temel Bilim)',
    short: 'TÜBİTAK',
    accent: PALETTE.indigo,
    role: 'Metroloji ve Yarı İletken Fizikçisi',
    focus: 'UME atom saati frekans kararlılığı, lazer interferometri ve yarı iletken AR-GE'
  },
  {
    name: '3. TENMAK (Enerji, Nükleer & Maden Araştırma)',
    short: 'TENMAK',
    accent: PALETTE.orange,
    role: 'Nükleer Enerji ve Radyasyon Fizikçisi',
    focus: 'Proton hızlandırıcı tesisi, radyasyon zırhlama güvenliği ve bor/temiz enerji'
  },
  {
    name: '4. TUA (Türkiye Uzay Ajansı · Millî Uzay Programı)',
    short: 'TUA',
    accent: PALETTE.emerald,
    role: 'Millî Uzay Görev ve Yörünge Planlayıcısı',
    focus: 'Türksat ve yer gözlem uydularının yörünge yüksekliği, hızı ve dolanım süresi'
  },
  {
    name: '5. NASA (Derin Uzay Teleskopları & Mars Görevleri)',
    short: 'NASA',
    accent: PALETTE.amber,
    role: 'Astrofizikçi ve Derin Uzay Uçuş Mühendisi',
    focus: 'James Webb kızılötesi aynası ve Dünya–Mars ışık hızı iletişim gecikmesi'
  },
  {
    name: '6. ESA (Avrupa Uzay Ajansı · Galileo & Ariane 6)',
    short: 'ESA',
    accent: PALETTE.blue,
    role: 'Uydu Navigasyon ve Fırlatma Mühendisi',
    focus: 'Galileo uydu takımyıldızı sinyal gidiş süresi ve milimetrik konumlama'
  },
  {
    name: '7. CERN (Avrupa Nükleer Araştırma Merkezi · LHC)',
    short: 'CERN',
    accent: PALETTE.violet,
    role: 'Yüksek Enerji ve Parçacık Fizikçisi',
    focus: 'Büyük Hadron Çarpıştırıcısı demet enerjisi, manyetik bükülme ve dedektör izleri'
  }
];

export const CAREER_CARDS_914 = [
  {
    center: 'ASELSAN',
    prompt: 'ASELSAN’da hava radarı ve elektro-optik algılama sistemleri geliştiren ekipte hangi fizik alanı en doğrudan kullanılır?',
    options: ['Elektromanyetizma ve Optik', 'Yalnızca botanik sınıflandırma', 'Tarihî yazıt çevirisi', 'Yalnızca tarım sulaması'],
    correct: 0,
    source: 'aselsan.com resmî teknoloji raporları'
  },
  {
    center: 'TÜBİTAK',
    prompt: 'TÜBİTAK UME’de zaman, uzunluk ve yarı iletken çip standartlarını belirleyen fizikçiler hangi kaynaktan doğrulanır?',
    options: ['Rastgele forum başlıkları', 'tubitak.gov.tr ve UME resmî metroloji yayınları', 'Anonim sosyal medya hesapları', 'Reklam broşürleri'],
    correct: 1,
    source: 'tubitak.gov.tr resmî enstitü yayınları'
  },
  {
    center: 'TENMAK',
    prompt: 'TENMAK’ta radyasyon zırhlama güvenliğini ve temiz enerji sistemlerini test eden bir fizikçi hangi ölçümü karşılaştırmalıdır?',
    options: ['Zırh öncesi ve sonrası doz hızı ölçümleri', 'Yalnızca oda duvar rengi', 'Sosyal medya beğeni sayısı', 'Binanın kat sayısı'],
    correct: 0,
    source: 'tenmak.gov.tr nükleer ve enerji yayınları'
  },
  {
    center: 'TUA',
    prompt: 'Türkiye Uzay Ajansı’nın (TUA) Millî Uzay Programı ve uydu görevleri için en güvenilir birincil kaynak hangisidir?',
    options: ['Kaynaksız forum başlıkları', 'tua.gov.tr resmî görev duyuruları ve teknik raporları', 'Tarihi belirsiz kişisel bloglar', 'Reklam afişleri'],
    correct: 1,
    source: 'tua.gov.tr resmî yayınları'
  },
  {
    center: 'NASA',
    prompt: 'NASA’nın James Webb Uzay Teleskobu ve Mars görevlerinde uçuş dinamiği mühendisi neyi hesaplar?',
    options: ['Işık iletişim gecikmesi ve gezegenler arası yörünge hızlarını', 'Yalnızca trafik ışığı süresini', 'Yalnızca bina yalıtımını', 'Yalnızca şehir içi otobüs saatlerini'],
    correct: 0,
    source: 'nasa.gov görev ve teleskop raporları'
  },
  {
    center: 'ESA',
    prompt: 'Avrupa Uzay Ajansı’nın (ESA) Galileo uydu navigasyon sisteminde hassas konumlama için hangi fizik ilkesi kritiktir?',
    options: ['Uydulardaki atom saatleriyle elektromanyetik sinyal gecikme ölçümü', 'Yalnızca rüzgâr yönü tahmini', 'Yalnızca deniz tuzu oranı', 'Yalnızca bulut rengi'],
    correct: 0,
    source: 'esa.int Galileo ve Ariane görev raporları'
  },
  {
    center: 'CERN',
    prompt: 'CERN’deki çarpıştırıcı deneyleriyle ilgili sansasyonel bir sosyal medya iddiası nasıl doğrulanmalıdır?',
    options: ['Çok paylaşıldığı için doğru sayarak', 'home.cern güvenlik raporları ve hakemli makalelerle', 'Yalnızca yorum sayısına bakarak', 'Hiç araştırmadan paylaşarak'],
    correct: 1,
    source: 'home.cern resmî yayınları'
  }
];

// Normalised prism height, apex at (0,0), positive y down. Set the green ray
// parallel to the base so all seven colours emerge over the full 20°–60° range.
export function prismSpectrum(apex) {
  const half = deg2rad(apex) / 2;
  const base = Math.tan(half);
  const sinI = 1.52 * Math.sin(half);
  const incident = half - Math.asin(sinI);
  const rays = ['#ef4444','#f97316','#eab308','#22c55e','#06b6d4','#3b82f6','#a855f7'].map((col,i)=>{
    const n = 1.50 + i * 0.04 / 6;
    const inside = half - Math.asin(sinI / n);
    const out = Math.asin(n * Math.sin(half + inside)) - half;
    const slope = Math.tan(inside) * base;
    const y = 0.44 * (1 + slope) / (1 - slope);
    return { col, n, x: base * y, y, out };
  });
  return { incident, rays, spread: (rays[6].out - rays[0].out) * 180 / Math.PI };
}

// Shared display scale for the two orbital activities. Enlarge the altitude for visibility,
// but advance the true anomaly with Kepler's angular rate at a fixed time compression.
export function missionOrbit(height, time, galileo = false, index = 0) {
  const radius = galileo
    ? 1.42 + 0.65 * (height - 2000) / 22000
    : 1.42 + (0.45 / 0.22 - 1.42) * (height - 400) / 2800;
  const omega = Math.sqrt(398600.44 / (6371 + height) ** 3);
  const angle = galileo ? time * 3600 * omega + index * 2 * Math.PI / 3 : -time * 780 * omega;
  return { radius, angle };
}

export function inspectDevice(st, device, part) {
  st.activeHotspot = part;
  st.inspectedParts ??= new Set();
  st.inspectedParts.add(`${device}_${DEVICES_912[device].hotspots[part].id}`);
  st.syncUI?.();
}

export function chooseCareer(st, index) {
  st.pickedOpt = index;
  if (index === CAREER_CARDS_914[st.cardIdx].correct) {
    st.solvedCards ??= new Set();
    st.solvedCards.add(Number(st.cardIdx));
  }
  st.syncUI?.();
}

export const GRADE9_UNIT1_ALTERNATIVES = [
  /* ==========================================================================
   * 1. FİZ.9.1.2 — Teknolojiyi Sök: Fiziğin 8 Alt Dalı
   * ========================================================================== */
  {
    code: 'FİZ.9.1.2',
    outcomeCode: 'FİZ.9.1.2',
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    supports3D: false,
    title: 'Fiziğin Alt Dalları ve Teknolojik Uygulamalar',
    skill: 'FBAB2 • Sınıflandırma',
    outcome: 'Fizik biliminin 8 alt dalını teknolojik cihazların çalışma bileşenleri üzerinden ayrıştırıp sınıflandırabilme.',
    context: 'Akıllı telefon, MR cihazı, uzay aracı, parçacık çarpıştırıcısı, elektrikli otomobil, fiber optik lazer ve füzyon tokamak reaktörünün içini aç! Parçalara tıklayarak aynı cihazda birden fazla fizik alt dalının nasıl birlikte çalıştığını keşfet.',
    study(state, notes) {
      const dIdx = clamp(Math.round(Number(state.deviceIdx) || 0), 0, DEVICES_912.length - 1);
      const dev = DEVICES_912[dIdx];
      const inspected = state.inspectedParts instanceof Set ? state.inspectedParts : new Set();
      const solved = state.solvedCases instanceof Set ? state.solvedCases : new Set();
      const exploring = notes.size < 2 || inspected.size < 3;
      return {
        title: 'Teknolojik Cihazlardan 8 Alt Dala',
        capture: (state.activeScreen || 'teardown') === 'teardown' ? dev.name : null,
        nextScreen: exploring ? 'teardown' : 'classify',
        reading: (state.activeScreen || 'teardown') === 'teardown'
          ? `${dev.name}: ${dev.subtitle}`
          : CLASSIFY_CASES_912[clamp(Math.round(Number(state.caseIdx) || 0), 0, CLASSIFY_CASES_912.length - 1)].text,
        records: [...solved].map(i => `${BRANCHES_ALT[CLASSIFY_CASES_912[i].branchIdx].name} · ${CLASSIFY_CASES_912[i].text}`),
        missing: inspected.size < 3
          ? `Teknolojiyi Sök ekranında cihazlardaki en az 3 farklı parçaya tıkla (${inspected.size}/3).`
          : notes.size < 2
            ? `En az 2 farklı cihazdan ölçüm ekle (${notes.size}/2).`
            : solved.size < 3
              ? `8 Alt Dal Eşleştir sekmesinde en az 3 olayı doğru alt dalla eşleştir (${solved.size}/3).`
              : '',
        prompts: [
          'Tek bir cihazda (örneğin akıllı telefon veya MR) birden fazla fizik alt dalının birlikte çalıştığını kendi gözleminle açıkla.',
          'Atom Fiziği ile Nükleer Fizik (veya MR ile PET) arasındaki temel ayrımı birer örnekle yaz.'
        ],
        review: 'Sınıflandırmanı cihazın adına göre mi yoksa içinde gerçekleşen fiziksel olaya göre mi yaptın?'
      };
    },
    screens: [
      { id: 'teardown', label: '1. Teknolojiyi Sök' },
      { id: 'classify', label: '2. 8 Alt Dal Eşleştir' }
    ],
    steps: [
      'Cihaz Seçimi menüsünden 7 teknolojik kesitten birini (akıllı telefon, MR, uzay aracı, çarpıştırıcı, EV, fiber optik veya tokamak) aç; cihaz üzerindeki parlak düğmelere tıklayarak bileşenleri incele.',
      'Çalışma Gücü sürgüsünü değiştirip canlı performans grafiğindeki tepkiyi ve 8 alt dal kapsamını gözlemle.',
      '"2. 8 Alt Dal Eşleştir" sekmesine geçip günlük ve teknolojik olayları doğru fizik alt dallarıyla eşleştir.'
    ],
    misconception: 'Her teknolojik cihazın yalnızca tek bir fizik alt dalına ait olduğu ve MR cihazının nükleer fizikle çalıştığı sanılır; oysa tek bir cihazda birden çok alt dal birlikte çalışır ve MR elektromanyetizma, PET ise nükleer fizik alanıdır.',
    boundary: '8 resmî MEB TYMM alt dalı (Mekanik, Termodinamik, Elektromanyetizma, Optik, Katı Hâl, Atom, Nükleer, Yüksek Enerji ve Plazma Fiziği) teknolojik kesitlerle nitel ve temsili ölçüm eğrileriyle incelenir.',
    sources: [
      { label: 'MEB TYMM · FİZ.9.1.2 Fiziğin Alt Dalları', url: MEB_U91_URL }
    ],
    legend: [],
    controls: [
      {
        id: 'deviceIdx',
        label: 'İncelenecek Teknoloji',
        type: 'select',
        default: 0,
        visibleWhen: (st) => (st.activeScreen || 'teardown') === 'teardown',
        options: DEVICES_912.map((d, i) => ({ value: i, label: `${i + 1}. ${d.name}` }))
      },
      {
        id: 'loadPct',
        label: 'Çalışma Gücü / Yoğunluk',
        min: 20,
        max: 100,
        step: 5,
        default: 65,
        unit: '%',
        visibleWhen: (st) => (st.activeScreen || 'teardown') === 'teardown'
      },
      {
        id: 'caseIdx',
        label: 'Sınıflandırılacak Olay',
        type: 'select',
        default: 0,
        visibleWhen: (st) => st.activeScreen === 'classify',
        options: CLASSIFY_CASES_912.map((c, i) => ({ value: i, label: `Olay ${i + 1}: ${c.text}` }))
      },
      {
        id: 'guessBranch',
        label: 'Alt Dal Tahminin',
        type: 'select',
        default: -1,
        visibleWhen: (st) => st.activeScreen === 'classify',
        options: [{ value: -1, label: '— Alt dal seç —' }, ...BRANCHES_ALT.map((b, i) => ({ value: i, label: b.name }))]
      }
    ],
    presets: [
      { label: 'Akıllı Telefon · Yüksek Yük', values: { deviceIdx: 0, loadPct: 90 } },
      { label: 'MR Cihazı · 3 Tesla Alan', values: { deviceIdx: 1, loadPct: 80 } },
      { label: 'Elektrikli Otomobil · Tam Güç', values: { deviceIdx: 4, loadPct: 85 } },
      { label: 'Fiber Optik · 100 Gbps Lazer', values: { deviceIdx: 5, loadPct: 90 } },
      { label: 'Füzyon Tokamak · 150 M °C', values: { deviceIdx: 6, loadPct: 95 } }
    ],
    probe: {
      question: 'Akıllı telefonda kamera merceği, silisyum mikroçip ve batarya ısısının dağıtılması sırasıyla fiziğin hangi alt dallarıyla en doğrudan ilişkilidir?',
      options: [
        'Optik · Katı Hâl Fiziği · Termodinamik',
        'Nükleer Fizik · Mekanik · Plazma',
        'Yalnızca Elektromanyetizma',
        'Atom Fiziği · Nükleer Fizik · Mekanik'
      ],
      correct: 0,
      explanation: 'Mercek odaklaması Optik, kristal silisyum mikroçip Katı Hâl Fiziği, ısının yayılması ve soğutma ise Termodinamik alt dalının konusudur.'
    },
    init(st) {
      st.activeScreen = st.activeScreen || 'teardown';
      st.phase = 0;
      st.activeHotspot = 0;
      st.inspectedParts = st.inspectedParts instanceof Set ? st.inspectedParts : new Set();
      st.solvedCases = st.solvedCases instanceof Set ? st.solvedCases : new Set();
    },
    onControlChange(st, id) {
      if (id === 'deviceIdx') st.activeHotspot = 0;
      if (id === 'caseIdx') st.guessBranch = -1;
      if (id === 'guessBranch') {
        const cIdx = clamp(Math.round(Number(st.caseIdx) || 0), 0, CLASSIFY_CASES_912.length - 1);
        if (Math.round(Number(st.guessBranch)) === CLASSIFY_CASES_912[cIdx].branchIdx) {
          if (!(st.solvedCases instanceof Set)) st.solvedCases = new Set();
          st.solvedCases.add(cIdx);
        }
      }
    },
    update(st, dt) {
      st.phase = (st.phase || 0) + dt;
    },
    measure(st) {
      const scr = st.activeScreen || 'teardown';
      const solved = st.solvedCases instanceof Set ? st.solvedCases : new Set();
      const inspected = st.inspectedParts instanceof Set ? st.inspectedParts : new Set();

      if (scr === 'classify') {
        const cIdx = clamp(Math.round(Number(st.caseIdx) || 0), 0, CLASSIFY_CASES_912.length - 1);
        const item = CLASSIFY_CASES_912[cIdx];
        const g = Math.round(Number(st.guessBranch ?? -1));
        const ok = g === item.branchIdx;
        return {
          metrics: [
            { label: 'Aktif Olay', value: `${cIdx + 1} / 8`, unit: '' },
            { label: 'Durum', value: g < 0 ? 'Seçim bekleniyor' : (ok ? 'Doğru ✓' : 'Tekrar dene'), unit: '' },
            { label: 'Doğru Eşleştirme', value: `${solved.size} / 8`, unit: 'alt dal' },
            { label: 'İncelenen Parça', value: `${inspected.size}`, unit: 'bileşen' }
          ],
          headers: ['Olay', 'Seçim', 'Durum', 'Çözülen'],
          row: [`Olay ${cIdx + 1}`, g >= 0 ? BRANCHES_ALT[g].name : '—', ok ? 'Doğru' : 'Devam', `${solved.size}/8`],
          plot: {
            title: '8 Alt Dal Sınıflandırma İlerlemesi',
            xLabel: 'Alt Dal No (1: Mekanik … 8: Plazma)',
            yLabel: 'Durum (0: Açık · 1: Çözüldü)',
            xMin: 1,
            xMax: 8,
            yMin: 0,
            yMax: 1.25,
            color: PALETTE.emerald,
            curveFn: (x) => (solved.has(clamp(Math.round(x) - 1, 0, 7)) ? 1 : 0),
            point: { x: cIdx + 1, y: solved.has(cIdx) ? 1 : 0 }
          }
        };
      }

      const dIdx = clamp(Math.round(Number(st.deviceIdx) || 0), 0, DEVICES_912.length - 1);
      const dev = DEVICES_912[dIdx];
      const load = clamp(Number(st.loadPct) || 65, 20, 100);
      const hIdx = clamp(Math.round(Number(st.activeHotspot) || 0), 0, dev.hotspots.length - 1);
      const hs = dev.hotspots[hIdx];
      const br = BRANCHES_ALT[hs.branchIdx];

      if (dIdx === 0) {
        const tempC = 24 + load * 0.34;
        return {
          metrics: [
            { label: 'Seçili Parça', value: hs.label, unit: '' },
            { label: 'İlgili Alt Dal', value: br.name, unit: '' },
            { label: 'İşlemci Sıcaklığı', value: fmt(tempC, 1), unit: '°C' },
            { label: 'İncelenen Parça', value: `${inspected.size}`, unit: 'adet' }
          ],
          headers: ['Cihaz', 'Parça', 'Alt Dal', 'Sıcaklık (°C)'],
          row: [dev.name, hs.label, br.name, fmt(tempC, 1)],
          plot: {
            title: 'İşlemci Yükü – Termal Sıcaklık',
            xLabel: 'İşlemci Yükü (%)',
            yLabel: 'Sıcaklık (°C)',
            xMin: 20,
            xMax: 100,
            yMin: 20,
            yMax: 65,
            color: PALETTE.orange,
            curveFn: (lv) => 24 + lv * 0.34,
            point: { x: load, y: tempC }
          }
        };
      }
      if (dIdx === 1) {
        const tesla = 0.5 + (load / 100) * 3.0;
        const snr = 18 + tesla * 24;
        return {
          metrics: [
            { label: 'Seçili Parça', value: hs.label, unit: '' },
            { label: 'İlgili Alt Dal', value: br.name, unit: '' },
            { label: 'Manyetik Alan', value: fmt(tesla, 2), unit: 'T' },
            { label: 'Görüntü Netliği', value: fmt(snr, 0), unit: 'SNR' }
          ],
          headers: ['Cihaz', 'Parça', 'Alt Dal', 'Manyetik Alan (T)'],
          row: [dev.name, hs.label, br.name, fmt(tesla, 2)],
          plot: {
            title: 'Bobin Gücü – Manyetik Alan Şiddeti',
            xLabel: 'Bobin Akım Yoğunluğu (%)',
            yLabel: 'Manyetik Alan (T)',
            xMin: 20,
            xMax: 100,
            yMin: 0,
            yMax: 4.0,
            color: PALETTE.blue,
            curveFn: (lv) => 0.5 + (lv / 100) * 3.0,
            point: { x: load, y: tesla }
          }
        };
      }
      if (dIdx === 2) {
        const thrustMn = 20 + load * 2.1;
        return {
          metrics: [
            { label: 'Seçili Parça', value: hs.label, unit: '' },
            { label: 'İlgili Alt Dal', value: br.name, unit: '' },
            { label: 'Plazma İtkisi', value: fmt(thrustMn, 0), unit: 'mN' },
            { label: 'İyon Egzoz Hızı', value: fmt(18 + load * 0.25, 1), unit: 'km/s' }
          ],
          headers: ['Cihaz', 'Parça', 'Alt Dal', 'İtki (mN)'],
          row: [dev.name, hs.label, br.name, fmt(thrustMn, 0)],
          plot: {
            title: 'İyon Motoru Gücü – İtki Kuvveti',
            xLabel: 'İtki Gücü (%)',
            yLabel: 'İtki (mN)',
            xMin: 20,
            xMax: 100,
            yMin: 0,
            yMax: 250,
            color: PALETTE.amber,
            curveFn: (lv) => 20 + lv * 2.1,
            point: { x: load, y: thrustMn }
          }
        };
      }
      if (dIdx === 3) {
        const tev = 1.5 + (load / 100) * 12.1;
        return {
          metrics: [
            { label: 'Seçili Parça', value: hs.label, unit: '' },
            { label: 'İlgili Alt Dal', value: br.name, unit: '' },
            { label: 'Demet Enerjisi', value: fmt(tev, 1), unit: 'TeV' },
            { label: 'Dedektör İz Sayısı', value: String(Math.round(10 + load * 0.36)), unit: 'iz' }
          ],
          headers: ['Cihaz', 'Parça', 'Alt Dal', 'Enerji (TeV)'],
          row: [dev.name, hs.label, br.name, fmt(tev, 1)],
          plot: {
            title: 'Hızlandırıcı Gücü – Demet Enerjisi',
            xLabel: 'Hızlandırıcı Gücü (%)',
            yLabel: 'Enerji (TeV)',
            xMin: 20,
            xMax: 100,
            yMin: 0,
            yMax: 15,
            color: PALETTE.red,
            curveFn: (lv) => 1.5 + (lv / 100) * 12.1,
            point: { x: load, y: tev }
          }
        };
      }
      if (dIdx === 4) {
        const kw = 30 + load * 2.4;
        const batTemp = 22 + load * 0.22;
        return {
          metrics: [
            { label: 'Seçili Parça', value: hs.label, unit: '' },
            { label: 'İlgili Alt Dal', value: br.name, unit: '' },
            { label: 'Motor Çıkış Gücü', value: fmt(kw, 0), unit: 'kW' },
            { label: 'Batarya Sıcaklığı', value: fmt(batTemp, 1), unit: '°C' }
          ],
          headers: ['Cihaz', 'Parça', 'Alt Dal', 'Güç (kW)'],
          row: [dev.name, hs.label, br.name, fmt(kw, 0)],
          plot: {
            title: 'Sürüş Yükü – Elektrik Motoru Gücü',
            xLabel: 'Gaz / Güç Talebi (%)',
            yLabel: 'Motor Gücü (kW)',
            xMin: 20,
            xMax: 100,
            yMin: 0,
            yMax: 290,
            color: PALETTE.emerald,
            curveFn: (lv) => 30 + lv * 2.4,
            point: { x: load, y: kw }
          }
        };
      }
      if (dIdx === 5) {
        const gbps = 10 + load * 1.15;
        return {
          metrics: [
            { label: 'Seçili Parça', value: hs.label, unit: '' },
            { label: 'İlgili Alt Dal', value: br.name, unit: '' },
            { label: 'Veri İletim Hızı', value: fmt(gbps, 0), unit: 'Gbps' },
            { label: 'Dalga Boyu', value: '1550', unit: 'nm' }
          ],
          headers: ['Cihaz', 'Parça', 'Alt Dal', 'Hız (Gbps)'],
          row: [dev.name, hs.label, br.name, fmt(gbps, 0)],
          plot: {
            title: 'Lazer Gücü – Fiber Veri Hızı',
            xLabel: 'Lazer Modülasyon Gücü (%)',
            yLabel: 'Veri Hızı (Gbps)',
            xMin: 20,
            xMax: 100,
            yMin: 0,
            yMax: 140,
            color: PALETTE.cyan,
            curveFn: (lv) => 10 + lv * 1.15,
            point: { x: load, y: gbps }
          }
        };
      }
      const plasmaM = 40 + load * 1.35;
      const fusionMw = 50 + load * 4.8;
      return {
        metrics: [
          { label: 'Seçili Parça', value: hs.label, unit: '' },
          { label: 'İlgili Alt Dal', value: br.name, unit: '' },
          { label: 'Plazma Sıcaklığı', value: fmt(plasmaM, 0), unit: 'M °C' },
          { label: 'Füzyon Isıl Gücü', value: fmt(fusionMw, 0), unit: 'MW' }
        ],
        headers: ['Cihaz', 'Parça', 'Alt Dal', 'Plazma (M °C)'],
        row: [dev.name, hs.label, br.name, fmt(plasmaM, 0)],
        plot: {
          title: 'Manyetik Hapsedilme – Plazma Sıcaklığı',
          xLabel: 'Bobin Hapsedilme Gücü (%)',
          yLabel: 'Sıcaklık (Milyon °C)',
          xMin: 20,
          xMax: 100,
          yMin: 0,
          yMax: 190,
          color: PALETTE.violet,
          curveFn: (lv) => 40 + lv * 1.35,
          point: { x: load, y: plasmaM }
        }
      };
    },
    render2D(lab, st) {
      const scr = st.activeScreen || 'teardown';
      const ctx = lab.ctx;
      const t = st.phase || 0;
      lab.setView(0, 0.1, 16, '', 8.4);

      const dark = lab.isDark;
      const L = getStageLayout(lab, { pad: 8, headerH: scr === 'classify' ? 32 : 0, footerH: scr === 'classify' ? 36 : 0, gap: 8 });
      const { header, body, footer } = L;

      /* ---------- EKRAN 2: 8 ALT DAL EŞLEŞTİR (TAM HİZALI 4×2 IZGARA, SIFIR ÇAKIŞMA) ---------- */
      if (scr === 'classify') {
        lab.drawStudioBay({ mode: 'mechanics' });
        const cIdx = clamp(Math.round(Number(st.caseIdx) || 0), 0, CLASSIFY_CASES_912.length - 1);
        const item = CLASSIFY_CASES_912[cIdx];
        const g = Math.round(Number(st.guessBranch ?? -1));
        const ok = g === item.branchIdx;
        const solved = st.solvedCases instanceof Set ? st.solvedCases : new Set();

        drawStageHeader(ctx, header, `Olay ${cIdx + 1}/8: ${item.text}`, {
          accent: ok ? PALETTE.emerald : PALETTE.cyan,
          badge: `${solved.size}/8 Çözüldü`,
          dark
        });

        // Clue bar cleanly at top of body
        const clueH = 34;
        ctx.save();
        ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 251, 235, 0.96)';
        ctx.strokeStyle = ok ? PALETTE.emerald : PALETTE.amber;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(body.x, body.y, body.w, clueH, 9);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '700 11px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = ok ? PALETTE.emerald : PALETTE.amber;
        ctx.fillText('Fiziksel İpucu:', body.x + 12, body.y + clueH * 0.5 + 0.5);
        ctx.font = '600 11.5px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.fillText(item.clue, body.x + 106, body.y + clueH * 0.5 + 0.5, body.w - 118);
        ctx.restore();

        // Strict 4x2 grid of 8 sub-branch cards below clue bar
        const gridY = body.y + clueH + 12;
        const gridH = body.h - clueH - 12;
        const gGap = 10;
        const cardW = (body.w - gGap * 3) / 4;
        const cardH = (gridH - gGap) / 2;

        BRANCHES_ALT.forEach((b, idx) => {
          const col = idx % 4;
          const row = Math.floor(idx / 4);
          const cx = body.x + col * (cardW + gGap);
          const cy = gridY + row * (cardH + gGap);
          const isPicked = g === idx;
          const isSolved = solved.has(idx);
          const borderC = isPicked ? (ok ? PALETTE.emerald : PALETTE.red) : (isSolved ? b.color : (dark ? 'rgba(148,163,184,0.24)' : 'rgba(15,23,42,0.14)'));

          ctx.save();
          // Soft elevation shadow
          ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.08)';
          ctx.beginPath();
          ctx.roundRect(cx, cy + 2.5, cardW, cardH, 11);
          ctx.fill();

          if (isPicked) {
            ctx.fillStyle = ok
              ? (dark ? 'rgba(16,185,129,0.24)' : 'rgba(16,185,129,0.14)')
              : (dark ? 'rgba(239,68,68,0.24)' : 'rgba(239,68,68,0.14)');
          } else {
            const cardG = ctx.createLinearGradient(cx, cy, cx, cy + cardH);
            if (dark) {
              cardG.addColorStop(0, 'rgba(30, 41, 59, 0.92)');
              cardG.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
            } else {
              cardG.addColorStop(0, '#ffffff');
              cardG.addColorStop(1, '#f8fafc');
            }
            ctx.fillStyle = cardG;
          }
          ctx.strokeStyle = borderC;
          ctx.lineWidth = isPicked || isSolved ? 2.2 : 1.2;
          ctx.beginPath();
          ctx.roundRect(cx, cy, cardW, cardH, 11);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.roundRect(cx + 1, cy + 1, cardW - 2, 5, [10, 10, 0, 0]);
          ctx.fill();

          ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(cx + 10, cy + 6.5);
          ctx.lineTo(cx + cardW - 10, cy + 6.5);
          ctx.stroke();

          const showBranchIcon = cardW >= 95 && cardH >= 58;
          if (showBranchIcon) {
            const icX = cx + cardW - 22;
            const icY = cy + 28;
            ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.58)' : 'rgba(241, 245, 249, 0.92)';
            ctx.strokeStyle = `${b.color}55`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(icX, icY, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            drawStudioIcon(ctx, BRANCH_ICON_KEYS[b.id], icX, icY, 24, lab);
          }

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.font = '700 11.5px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
          ctx.fillText(isSolved ? `✓ ${b.name}` : b.name, cx + 12, cy + 24, showBranchIcon ? cardW - 54 : cardW - 22);

          ctx.font = '500 10px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = dark ? '#94a3b8' : '#475569';
          drawWrappedText(ctx, b.trait, cx + 12, cy + 48, showBranchIcon ? cardW - 50 : cardW - 22, 14, 3);
          ctx.restore();
        });

        let fb = 'Sağ paneldeki "Alt Dal Tahminin" menüsünden bu olaya uygun fizik alt dalını seç.';
        if (ok) fb = `✓ Doğru: ${BRANCHES_ALT[item.branchIdx].name}! Yukarıdan yeni bir olay seçebilirsin.`;
        else if (g >= 0) {
          if ((item.branchIdx === 2 && g === 6) || (item.branchIdx === 6 && g === 2)) {
            fb = 'İpucu: MR güçlü manyetik alan (Elektromanyetizma), PET ise çekirdek ışıması (Nükleer Fizik) kullanır.';
          } else if ((item.branchIdx === 5 && g === 6) || (item.branchIdx === 6 && g === 5)) {
            fb = 'İpucu: Elektron geçişleri Atom Fiziği, atom çekirdeği bozunması Nükleer Fizik alanıdır.';
          } else {
            fb = `Seçilen dal (${BRANCHES_ALT[g].name}) uyuşmadı — olaydaki temel fiziksel etkileşime odaklan.`;
          }
        }
        return;
      }

      /* ---------- EKRAN 1: TEKNOLOJİYİ SÖK (BÜYÜK GERÇEKÇİ FOTOĞRAF + SAĞ İNCELEME KARTI) ---------- */
      const dIdx = clamp(Math.round(Number(st.deviceIdx) || 0), 0, DEVICES_912.length - 1);
      const dev = DEVICES_912[dIdx];
      const load = clamp(Number(st.loadPct) || 65, 20, 100);
      const pFrac = (load - 20) / 80;
      const hIdx = clamp(Math.round(Number(st.activeHotspot) || 0), 0, dev.hotspots.length - 1);
      const activeHs = dev.hotspots[hIdx];
      const activeBr = BRANCHES_ALT[activeHs.branchIdx];
      const inspected = st.inspectedParts instanceof Set ? st.inspectedParts : new Set();

      lab.drawStudioBay({ mode: dIdx === 2 ? 'modern' : (dIdx === 0 ? 'optics' : 'mechanics') });

      // Strictly separated 2-column body: Hero Photo (64%) | 14px gap | Docked Inspector Panel (34%)
      const colGap = 14;
      const panelW = clamp(body.w * 0.34, 220, 310);
      const heroW = body.w - panelW - colGap;
      const heroRect = { x: body.x, y: body.y, w: heroW, h: body.h };
      const panelRect = { x: body.x + heroW + colGap, y: body.y, w: panelW, h: body.h };

      // Interactive procedural engineering cutaway configurations (zero photo backdrops)
      const photoConfigs = [
        {
          pins: [
            { nx: 0.37, ny: 0.23 }, // 1. Çoklu Kamera Modülü (Optik)
            { nx: 0.49, ny: 0.44 }, // 2. Silisyum SoC İşlemci (Katıhâl)
            { nx: 0.50, ny: 0.72 }, // 3. Lityum-İyon Batarya & Isı Borusu (Termodinamik)
            { nx: 0.63, ny: 0.27 }  // 4. 5G Anten & Kablosuz Bobin (Elektromanyetizma)
          ],
          metricLabel: 'İşlemci Sıcaklığı',
          metricVal: `${fmt(24 + load * 0.34, 1)} °C`,
          metricFrac: (24 + load * 0.34 - 20) / 45,
          metricAccent: PALETTE.orange
        },
        {
          pins: [
            { nx: 0.56, ny: 0.31 }, // 1. Süper İletken Bobin
            { nx: 0.70, ny: 0.44 }, // 2. Sıvı Helyum Soğutma
            { nx: 0.25, ny: 0.62 }, // 3. Hassas Kızak Masası
            { nx: 0.56, ny: 0.50 }  // 4. Yarı İletken Algılayıcı
          ],
          metricLabel: 'Manyetik Alan Şiddeti',
          metricVal: `${fmt(0.5 + (load / 100) * 3.0, 2)} T`,
          metricFrac: (0.5 + (load / 100) * 3.0) / 4.0,
          metricAccent: PALETTE.blue
        },
        {
          pins: [
            { nx: 0.22, ny: 0.52 }, // 1. İyon Plazma Nozulu
            { nx: 0.50, ny: 0.20 }, // 2. Güneş Panelleri
            { nx: 0.50, ny: 0.52 }, // 3. Yörünge Gövdesi
            { nx: 0.73, ny: 0.48 }  // 4. Uzay Teleskobu
          ],
          metricLabel: 'Plazma İtki Kuvveti',
          metricVal: `${fmt(20 + load * 2.1, 0)} mN`,
          metricFrac: (20 + load * 2.1) / 250,
          metricAccent: PALETTE.amber
        },
        {
          pins: [
            { nx: 0.50, ny: 0.50 }, // 1. Çarpışma Noktası
            { nx: 0.64, ny: 0.36 }, // 2. Çekirdek Bozunması
            { nx: 0.32, ny: 0.36 }, // 3. Hizalama Lazeri
            { nx: 0.34, ny: 0.66 }  // 4. Yönlendirici Mıknatıs
          ],
          metricLabel: 'Demet Enerjisi',
          metricVal: `${fmt(1.5 + (load / 100) * 12.1, 1)} TeV`,
          metricFrac: (1.5 + (load / 100) * 12.1) / 15,
          metricAccent: PALETTE.red
        },
        {
          pins: [
            { nx: 0.24, ny: 0.66 }, // 1. Rejeneratif Fren & Süspansiyon
            { nx: 0.50, ny: 0.66 }, // 2. Batarya Termal Yönetimi
            { nx: 0.76, ny: 0.64 }, // 3. Kalıcı Mıknatıslı Motor
            { nx: 0.63, ny: 0.39 }  // 4. SiC Yarı İletken İnverter
          ],
          metricLabel: 'Motor Çıkış Gücü',
          metricVal: `${fmt(30 + load * 2.4, 0)} kW`,
          metricFrac: (30 + load * 2.4) / 290,
          metricAccent: PALETTE.emerald
        },
        {
          pins: [
            { nx: 0.16, ny: 0.48 }, // 1. Lazer Diyot
            { nx: 0.50, ny: 0.42 }, // 2. Tam Yansımalı Cam Fiber
            { nx: 0.84, ny: 0.48 }, // 3. Silisyum Fotodiyot
            { nx: 0.28, ny: 0.72 }  // 4. RF Sürücü
          ],
          metricLabel: 'Veri İletim Hızı',
          metricVal: `${fmt(10 + load * 1.15, 0)} Gbps`,
          metricFrac: (10 + load * 1.15) / 140,
          metricAccent: PALETTE.cyan
        },
        {
          pins: [
            { nx: 0.50, ny: 0.44 }, // 1. Toroidal Plazma Halkası
            { nx: 0.64, ny: 0.48 }, // 2. Döteryum-Trityum Füzyonu
            { nx: 0.30, ny: 0.56 }, // 3. Süper İletken D-Bobinler
            { nx: 0.82, ny: 0.66 }  // 4. Isı Eşanjörü & Türbin
          ],
          metricLabel: 'Plazma Sıcaklığı',
          metricVal: `${fmt(40 + load * 1.35, 0)} M °C`,
          metricFrac: (40 + load * 1.35) / 190,
          metricAccent: PALETTE.violet
        }
      ];
      const cfg = photoConfigs[dIdx];
      const imgBox = { ...heroRect };

      // Studio-lit engineering canvas frame
      ctx.save();
      const stageBg = ctx.createLinearGradient(heroRect.x, heroRect.y, heroRect.x, heroRect.y + heroRect.h);
      stageBg.addColorStop(0, '#0c1524');
      stageBg.addColorStop(1, '#070d18');
      ctx.fillStyle = stageBg;
      ctx.strokeStyle = activeBr.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(heroRect.x, heroRect.y, heroRect.w, heroRect.h, 14);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.roundRect(heroRect.x + 1, heroRect.y + 1, heroRect.w - 2, heroRect.h - 2, 13);
      ctx.clip();

      // Subtle engineering blueprint grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.lineWidth = 1;
      for (let gx = heroRect.x + 28; gx < heroRect.x + heroRect.w; gx += 28) {
        ctx.beginPath(); ctx.moveTo(gx, heroRect.y); ctx.lineTo(gx, heroRect.y + heroRect.h); ctx.stroke();
      }
      for (let gy = heroRect.y + 28; gy < heroRect.y + heroRect.h; gy += 28) {
        ctx.beginPath(); ctx.moveTo(heroRect.x, gy); ctx.lineTo(heroRect.x + heroRect.w, gy); ctx.stroke();
      }

      if (dIdx === 0) {
        // === DEVICE 0: FLAGSHIP SMARTPHONE INTERACTIVE TEARDOWN (EXTERNAL LEADER CALLOUTS) ===
        const phH = Math.min(heroRect.h - 24, 460);
        const phW = Math.min(heroRect.w * 0.44, phH * 0.51);
        const phX = heroRect.x + (heroRect.w - phW) * 0.5;
        const phY = heroRect.y + (heroRect.h - phH) * 0.5;

        // Soft studio desk glow behind phone
        const deskG = ctx.createRadialGradient(phX + phW * 0.5, phY + phH * 0.5, phW * 0.1, phX + phW * 0.5, phY + phH * 0.5, phH * 0.65);
        deskG.addColorStop(0, 'rgba(56, 189, 248, 0.10)');
        deskG.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = deskG;
        ctx.fillRect(heroRect.x, heroRect.y, heroRect.w, heroRect.h);

        // Machined brushed-titanium outer chassis with specular edge
        ctx.shadowColor = 'rgba(0, 0, 0, 0.62)';
        ctx.shadowBlur = 24;
        const frameG = ctx.createLinearGradient(phX - 8, phY, phX + phW + 8, phY + phH);
        frameG.addColorStop(0, '#94a3b8');
        frameG.addColorStop(0.25, '#475569');
        frameG.addColorStop(0.65, '#64748b');
        frameG.addColorStop(1, '#1e293b');
        ctx.fillStyle = frameG;
        ctx.beginPath();
        ctx.roundRect(phX - 7, phY - 7, phW + 14, phH + 14, 30);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Antenna band notches & machined side power/volume buttons
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(phX + phW + 7, phY + phH * 0.26, 3.5, 42);
        ctx.fillRect(phX - 10.5, phY + phH * 0.19, 3.5, 22);
        ctx.fillRect(phX - 10.5, phY + phH * 0.27, 3.5, 32);
        ctx.fillRect(phX - 10.5, phY + phH * 0.37, 3.5, 32);

        // Inner dark anodized aluminum midframe cavity
        ctx.fillStyle = '#0a0f1a';
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(phX, phY, phW, phH, 23);
        ctx.fill();
        ctx.stroke();

        // Top earpiece speaker & proximity sensor strip
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(phX + phW * 0.34, phY + 6, phW * 0.32, 5, 2.5);
        ctx.fill();

        // Matte-black multi-layer logic board (PCB) with gold SMD components & ribbon flexes
        const pcbX = phX + 10;
        const pcbY = phY + 18;
        const pcbW = phW - 20;
        const pcbH = phH * 0.44;
        ctx.fillStyle = '#0d1f1a';
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pcbX, pcbY, pcbW, pcbH, 10);
        ctx.fill();
        ctx.stroke();
        // Micro gold PCB traces & SMD capacitors
        ctx.strokeStyle = 'rgba(234, 179, 8, 0.26)';
        ctx.lineWidth = 1;
        for (let k = 0; k < 7; k++) {
          const ty = pcbY + 12 + k * (pcbH * 0.13);
          ctx.beginPath();
          ctx.moveTo(pcbX + 8, ty);
          ctx.lineTo(pcbX + pcbW * 0.44, ty);
          ctx.lineTo(pcbX + pcbW * 0.54, ty + 6);
          ctx.lineTo(pcbX + pcbW - 8, ty + 6);
          ctx.stroke();
        }
        // Corner gold screw standoffs
        [[pcbX + 6, pcbY + 6], [pcbX + pcbW - 6, pcbY + 6], [pcbX + 6, pcbY + pcbH - 6], [pcbX + pcbW - 6, pcbY + pcbH - 6]].forEach(([sx, sy]) => {
          ctx.fillStyle = '#eab308';
          ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, Math.PI * 2); ctx.fill();
        });

        // MODULE 1 (hIdx===0): Triple-Lens Sapphire Camera Plateau + Flash + LiDAR (top-left)
        const camX = phX + 14;
        const camY = phY + 22;
        const camW = phW * 0.46;
        const camH = phH * 0.22;
        ctx.fillStyle = '#162032';
        ctx.strokeStyle = hIdx === 0 ? BRANCHES_ALT[dev.hotspots[0].branchIdx].color : '#475569';
        ctx.lineWidth = hIdx === 0 ? 2.4 : 1.3;
        ctx.beginPath();
        ctx.roundRect(camX, camY, camW, camH, 12);
        ctx.fill();
        ctx.stroke();
        const lR = Math.min(camW, camH) * 0.21;
        [[0.29, 0.29], [0.29, 0.72], [0.71, 0.50]].forEach(([fx, fy]) => {
          const lx = camX + camW * fx;
          const ly = camY + camH * fy;
          ctx.fillStyle = '#020617';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(lx, ly, lR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          const lg = ctx.createRadialGradient(lx - lR * 0.3, ly - lR * 0.3, 1, lx, ly, lR * 0.78);
          lg.addColorStop(0, '#93c5fd');
          lg.addColorStop(0.35, '#1d4ed8');
          lg.addColorStop(0.75, '#1e1b4b');
          lg.addColorStop(1, '#020617');
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.arc(lx, ly, lR * 0.72, 0, Math.PI * 2); ctx.fill();
          // Tiny white optical specular catchlight
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath(); ctx.arc(lx - lR * 0.28, ly - lR * 0.28, lR * 0.16, 0, Math.PI * 2); ctx.fill();
        });
        // LED TrueTone flash & LiDAR scanner dot
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.arc(camX + camW * 0.72, camY + camH * 0.21, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(camX + camW * 0.72, camY + camH * 0.80, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // MODULE 4 (hIdx===3): 5G Antenna & Copper Wireless Charging Coil (top-right)
        const coilCx = phX + phW * 0.77;
        const coilCy = phY + phH * 0.24;
        const coilR = Math.min(phW * 0.17, phH * 0.095);
        for (let r = 0; r < 5; r++) {
          ctx.strokeStyle = hIdx === 3 ? '#fbbf24' : '#b45309';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.arc(coilCx, coilCy, coilR * (0.38 + r * 0.155), 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let r = 0; r < 3; r++) {
          const rad = ((t * 32 + r * 15) % 42) + 10;
          ctx.strokeStyle = PALETTE.blue;
          ctx.globalAlpha = clamp(1 - rad / 52, 0.15, hIdx === 3 ? 0.85 : 0.35);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(phX + phW - 2, coilCy, rad, -Math.PI * 0.42, Math.PI * 0.42);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // MODULE 2 (hIdx===1): Silicon SoC Chip & Copper Vapor Chamber Heat-Pipe (center)
        const cpuS = Math.min(phW * 0.30, phH * 0.14);
        const cpuX = phX + phW * 0.50 - cpuS * 0.5;
        const cpuY = phY + phH * 0.44 - cpuS * 0.5;
        // Copper heat-pipe routing heat downward
        const pipeG = ctx.createLinearGradient(cpuX, cpuY, cpuX, phY + phH * 0.62);
        pipeG.addColorStop(0, `rgba(249, 115, 22, ${(0.55 + pFrac * 0.45).toFixed(2)})`);
        pipeG.addColorStop(1, '#9a3412');
        ctx.fillStyle = pipeG;
        ctx.beginPath();
        ctx.roundRect(phX + phW * 0.50 - 6, cpuY + cpuS - 2, 12, phH * 0.14, 4);
        ctx.fill();
        // Thermal glow aura
        const aura = ctx.createRadialGradient(cpuX + cpuS * 0.5, cpuY + cpuS * 0.5, 4, cpuX + cpuS * 0.5, cpuY + cpuS * 0.5, cpuS * 1.1);
        aura.addColorStop(0, `rgba(251, 146, 60, ${(0.16 + pFrac * 0.42).toFixed(2)})`);
        aura.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(cpuX + cpuS * 0.5, cpuY + cpuS * 0.5, cpuS * 1.1, 0, Math.PI * 2); ctx.fill();
        // Metallic SoC package
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = hIdx === 1 ? BRANCHES_ALT[dev.hotspots[1].branchIdx].color : '#94a3b8';
        ctx.lineWidth = hIdx === 1 ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.roundRect(cpuX, cpuY, cpuS, cpuS, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.fillRect(cpuX + 5, cpuY + 5, cpuS - 10, cpuS - 10);
        ctx.font = '800 9px "JetBrains Mono", monospace';
        ctx.fillStyle = '#e2e8f0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('SoC', cpuX + cpuS * 0.5, cpuY + cpuS * 0.5);

        // MODULE 3 (hIdx===2): Lithium-Ion Pouch Battery + Flex Connector + Pull Tabs (lower bay)
        const batX = phX + 13;
        const batY = phY + phH * 0.57;
        const batW = phW - 26;
        const batH = phH * 0.34;
        const batG = ctx.createLinearGradient(batX, batY, batX + batW, batY + batH);
        batG.addColorStop(0, '#1e293b');
        batG.addColorStop(1, '#0f172a');
        ctx.fillStyle = batG;
        ctx.strokeStyle = hIdx === 2 ? BRANCHES_ALT[dev.hotspots[2].branchIdx].color : '#475569';
        ctx.lineWidth = hIdx === 2 ? 2.4 : 1.4;
        ctx.beginPath();
        ctx.roundRect(batX, batY, batW, batH, 10);
        ctx.fill();
        ctx.stroke();
        // Pull tabs at bottom of battery
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(batX + batW * 0.25, batY + batH - 4, 14, 7);
        ctx.fillRect(batX + batW * 0.65, batY + batH - 4, 14, 7);
        // Clean charge bars & spec text (100% unobstructed because pins sit outside phone!)
        const bars = 5;
        const activeBars = Math.max(1, Math.round((1 - pFrac * 0.45) * bars));
        for (let b = 0; b < bars; b++) {
          const bx = batX + 14 + b * ((batW - 28) / bars);
          const bw = ((batW - 28) / bars) - 5;
          ctx.fillStyle = b < activeBars ? '#10b981' : 'rgba(148,163,184,0.16)';
          ctx.beginPath();
          ctx.roundRect(bx, batY + batH * 0.56, bw, batH * 0.22, 3);
          ctx.fill();
        }
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#cbd5e1';
        ctx.textAlign = 'center';
        ctx.fillText('Li-Ion · 3.85 V', batX + batW * 0.5, batY + batH * 0.28);

        // Taptic engine / USB-C dock module at very bottom
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(phX + phW * 0.28, phY + phH - 18, phW * 0.44, 11, 4);
        ctx.fill();

        // External callout pin targets (outside left & right flanks of phone — zero hardware obstruction!)
        const targets = [
          { tx: camX + camW * 0.25, ty: camY + camH * 0.50, px: phX - 42, py: camY + camH * 0.50 },
          { tx: cpuX + cpuS * 0.15, ty: cpuY + cpuS * 0.50, px: phX - 42, py: cpuY + cpuS * 0.50 },
          { tx: batX + batW * 0.85, ty: batY + batH * 0.50, px: phX + phW + 42, py: batY + batH * 0.50 },
          { tx: coilCx + coilR * 0.7, ty: coilCy, px: phX + phW + 42, py: coilCy }
        ];
        targets.forEach((tg, idx) => {
          const b = BRANCHES_ALT[dev.hotspots[idx].branchIdx];
          const isAct = idx === hIdx;
          ctx.strokeStyle = isAct ? b.color : 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = isAct ? 2.2 : 1.2;
          ctx.beginPath();
          ctx.moveTo(tg.px, tg.py);
          ctx.lineTo(tg.tx, tg.ty);
          ctx.stroke();
          ctx.fillStyle = isAct ? b.color : '#94a3b8';
          ctx.beginPath(); ctx.arc(tg.tx, tg.ty, 3.2, 0, Math.PI * 2); ctx.fill();
          cfg.pins[idx] = {
            nx: clamp((tg.px - heroRect.x) / heroRect.w, 0.06, 0.94),
            ny: clamp((tg.py - heroRect.y) / heroRect.h, 0.08, 0.92)
          };
        });
      } else if (dIdx === 1) {
        // === DEVICE 1: SUPERCONDUCTING MRI SCANNER CUTAWAY ===
        const cx = heroRect.x + heroRect.w * 0.58;
        const cy = heroRect.y + heroRect.h * 0.48;
        const outerR = Math.min(heroRect.w * 0.32, heroRect.h * 0.39);
        const innerR = outerR * 0.50;

        // Medical floor line & contact shadow
        const floorY = cy + outerR + 14;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(heroRect.x, floorY, heroRect.w, heroRect.y + heroRect.h - floorY);

        // Outer pearl-white MRI gantry shell
        const gantG = ctx.createRadialGradient(cx - outerR * 0.3, cy - outerR * 0.3, innerR * 0.5, cx, cy, outerR);
        gantG.addColorStop(0, '#f8fafc');
        gantG.addColorStop(0.7, '#cbd5e1');
        gantG.addColorStop(1, '#64748b');
        ctx.fillStyle = gantG;
        ctx.beginPath(); ctx.arc(cx, cy, outerR, 0, Math.PI * 2); ctx.fill();

        // Cutaway cryogenic liquid-helium ring (right half)
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = outerR * 0.16;
        ctx.beginPath(); ctx.arc(cx, cy, outerR * 0.77, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();

        // Superconducting NbTi magnet coils
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = outerR * 0.08;
        ctx.setLineDash([10, 6]);
        ctx.beginPath(); ctx.arc(cx, cy, outerR * 0.64, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        // Dark central imaging bore
        ctx.fillStyle = '#091526';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Sliding patient bed rail entering bore from left
        const bedY = cy + innerR * 0.34;
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.roundRect(heroRect.x + 24, bedY, cx - heroRect.x - 10, 16, 6);
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.fillRect(heroRect.x + heroRect.w * 0.18, bedY + 16, 26, floorY - (bedY + 16));

        // Animated magnetic field streamlines through the bore
        for (const dy of [-innerR * 0.45, 0, innerR * 0.45]) {
          drawFlowStreamlines(ctx, [{ x: cx - innerR * 1.45, y: cy + dy }, { x: cx + innerR * 1.25, y: cy + dy }], {
            t, speed: 22 + pFrac * 42, color: PALETTE.cyan, width: 2.2, alpha: 0.78, chevrons: 3
          });
        }
      } else if (dIdx === 2) {
        // === DEVICE 2: ION-PROPULSION SPACECRAFT ENGINEERING MODEL ===
        drawSkyBackdrop(ctx, heroRect.x, heroRect.y, heroRect.w, heroRect.h, { mode: 'space', t, dark: true, horizonFrac: 1, radius: 13 });
        const scX = heroRect.x + heroRect.w * 0.50;
        const scY = heroRect.y + heroRect.h * 0.52;

        // Animated Hall-effect ion plasma exhaust plume (left of nozzle)
        const plumeLen = 58 + pFrac * 92;
        const plG = ctx.createLinearGradient(scX - 46, scY, scX - 46 - plumeLen, scY);
        plG.addColorStop(0, `rgba(224, 242, 254, ${(0.72 + pFrac * 0.25).toFixed(2)})`);
        plG.addColorStop(0.45, `rgba(56, 189, 248, ${(0.55 + pFrac * 0.35).toFixed(2)})`);
        plG.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = plG;
        ctx.beginPath();
        ctx.moveTo(scX - 44, scY - 12);
        ctx.lineTo(scX - 44 - plumeLen, scY - 26 - pFrac * 14);
        ctx.lineTo(scX - 44 - plumeLen, scY + 26 + pFrac * 14);
        ctx.lineTo(scX - 44, scY + 12);
        ctx.closePath();
        ctx.fill();

        // Twin articulated photovoltaic solar arrays (top & bottom)
        const wingW = Math.min(heroRect.w * 0.30, 150);
        const wingH = Math.min(heroRect.h * 0.24, 78);
        [-1, 1].forEach((dir) => {
          const wy = dir < 0 ? scY - 36 - wingH : scY + 36;
          ctx.fillStyle = '#1e3a8a';
          ctx.strokeStyle = '#60a5fa';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(scX - wingW * 0.5, wy, wingW, wingH, 4);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
          ctx.lineWidth = 1;
          for (let c = 1; c < 6; c++) {
            const lx = scX - wingW * 0.5 + (c / 6) * wingW;
            ctx.beginPath(); ctx.moveTo(lx, wy); ctx.lineTo(lx, wy + wingH); ctx.stroke();
          }
          ctx.beginPath(); ctx.moveTo(scX - wingW * 0.5, wy + wingH * 0.5); ctx.lineTo(scX + wingW * 0.5, wy + wingH * 0.5); ctx.stroke();
        });

        // Gold Kapton spacecraft bus
        const busG = ctx.createLinearGradient(scX - 44, scY - 34, scX + 44, scY + 34);
        busG.addColorStop(0, '#fde68a');
        busG.addColorStop(0.5, '#d97706');
        busG.addColorStop(1, '#78350f');
        ctx.fillStyle = busG;
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(scX - 44, scY - 34, 88, 68, 10);
        ctx.fill();
        ctx.stroke();

        // Ion thruster nozzle on left & optical star-tracker telescope on right
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(scX - 56, scY - 14, 14, 28, 3);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#94a3b8';
        ctx.beginPath();
        ctx.roundRect(scX + 44, scY - 16, 46, 32, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(scX + 90, scY, 6, 15, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (dIdx === 3) {
        // === DEVICE 3: LHC CYLINDRICAL PARTICLE DETECTOR CROSS-SECTION ===
        const cx = heroRect.x + heroRect.w * 0.50;
        const cy = heroRect.y + heroRect.h * 0.50;
        const maxR = Math.min(heroRect.w, heroRect.h) * 0.42;

        // Concentric detector layers (Muon chambers, Hadronic, EM Calorimeter, Tracker)
        const rings = [
          { r: 1.0, fill: '#1e293b', stroke: '#64748b' },
          { r: 0.78, fill: '#3b1f2b', stroke: '#f43f5e' },
          { r: 0.56, fill: '#172554', stroke: '#38bdf8' },
          { r: 0.34, fill: '#091526', stroke: '#f59e0b' }
        ];
        rings.forEach((rg) => {
          ctx.fillStyle = rg.fill;
          ctx.strokeStyle = rg.stroke;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx, cy, maxR * rg.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
        // Radial calorimeter sector dividers
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.20)';
        ctx.lineWidth = 1;
        for (let s = 0; s < 16; s++) {
          const a = (s / 16) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * maxR * 0.34, cy + Math.sin(a) * maxR * 0.34);
          ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
          ctx.stroke();
        }
        // Live curved particle collision tracks
        const nTracks = Math.round(12 + pFrac * 18);
        for (let k = 0; k < nTracks; k++) {
          const a = (k / nTracks) * Math.PI * 2 + t * 0.35;
          const len = (0.48 + ((k * 37) % 10) * 0.05) * maxR;
          ctx.strokeStyle = k % 3 === 0 ? PALETTE.amber : (k % 3 === 1 ? PALETTE.cyan : PALETTE.violet);
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(cx + Math.cos(a + 0.3) * len * 0.55, cy + Math.sin(a + 0.3) * len * 0.55, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
          ctx.stroke();
        }
        // Collision flash at beam pipe vertex
        const fg = ctx.createRadialGradient(cx, cy, 1, cx, cy, 14);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
      } else if (dIdx === 4) {
        // === DEVICE 4: STUDIO-LIT ELECTRIC VEHICLE (EV) CAD X-RAY CUTAWAY ===
        const cx = heroRect.x + heroRect.w * 0.50;
        const cy = heroRect.y + heroRect.h * 0.54;
        const carW = Math.min(heroRect.w * 0.88, 540);
        const carH = Math.min(heroRect.h * 0.52, 215);
        const xL = cx - carW * 0.5;
        const yB = cy + carH * 0.36;
        const wR = carH * 0.235;
        const wFL = xL + carW * 0.21;
        const wRL = xL + carW * 0.79;

        // Showroom floor ambient reflection + contact shadow under chassis
        const floorY = yB + wR + 3;
        const floorG = ctx.createLinearGradient(heroRect.x, floorY, heroRect.x, heroRect.y + heroRect.h);
        floorG.addColorStop(0, 'rgba(30, 41, 59, 0.55)');
        floorG.addColorStop(1, 'rgba(6, 11, 22, 0.92)');
        ctx.fillStyle = floorG;
        ctx.fillRect(heroRect.x, floorY, heroRect.w, heroRect.y + heroRect.h - floorY);
        const shG = ctx.createRadialGradient(cx, floorY, carW * 0.08, cx, floorY, carW * 0.54);
        shG.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
        shG.addColorStop(0.75, 'rgba(0, 0, 0, 0.35)');
        shG.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shG;
        ctx.beginPath(); ctx.ellipse(cx, floorY + 2, carW * 0.50, 14, 0, 0, Math.PI * 2); ctx.fill();

        // Matrix LED Headlight beam cone (left) + Red Taillight ambient glow (right)
        const hlG = ctx.createLinearGradient(xL + carW * 0.04, yB - carH * 0.34, xL - 48, yB - carH * 0.24);
        hlG.addColorStop(0, 'rgba(224, 242, 254, 0.65)');
        hlG.addColorStop(0.5, 'rgba(56, 189, 248, 0.22)');
        hlG.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = hlG;
        ctx.beginPath();
        ctx.moveTo(xL + carW * 0.04, yB - carH * 0.38);
        ctx.lineTo(xL - 46, yB - carH * 0.56);
        ctx.lineTo(xL - 46, yB - carH * 0.06);
        ctx.lineTo(xL + carW * 0.04, yB - carH * 0.28);
        ctx.closePath(); ctx.fill();

        // Sculpted Sports-Sedan Translucent X-Ray Body Shell
        const shellG = ctx.createLinearGradient(xL, yB - carH, xL, yB);
        shellG.addColorStop(0, 'rgba(148, 163, 184, 0.24)');
        shellG.addColorStop(0.38, 'rgba(30, 41, 59, 0.52)');
        shellG.addColorStop(0.78, 'rgba(15, 23, 42, 0.78)');
        shellG.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
        ctx.save();
        ctx.fillStyle = shellG;
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        // Front splitter -> aerodynamic nose -> hood -> windshield -> fastback roof -> rear deck -> diffuser
        ctx.moveTo(xL + carW * 0.05, yB - carH * 0.04);
        ctx.quadraticCurveTo(xL + carW * 0.01, yB - carH * 0.20, xL + carW * 0.04, yB - carH * 0.42);
        ctx.bezierCurveTo(xL + carW * 0.12, yB - carH * 0.52, xL + carW * 0.22, yB - carH * 0.56, xL + carW * 0.29, yB - carH * 0.58);
        ctx.bezierCurveTo(xL + carW * 0.39, yB - carH * 0.96, xL + carW * 0.56, yB - carH * 1.00, xL + carW * 0.72, yB - carH * 0.88);
        ctx.bezierCurveTo(xL + carW * 0.82, yB - carH * 0.80, xL + carW * 0.89, yB - carH * 0.62, xL + carW * 0.96, yB - carH * 0.52);
        ctx.quadraticCurveTo(xL + carW * 0.99, yB - carH * 0.34, xL + carW * 0.96, yB - carH * 0.08);
        ctx.lineTo(xL + carW * 0.89, yB - carH * 0.04);
        ctx.arc(wRL, yB, wR * 1.15, 0, Math.PI, true);
        ctx.lineTo(wFL + wR * 1.15, yB - carH * 0.04);
        ctx.arc(wFL, yB, wR * 1.15, 0, Math.PI, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Tinted panoramic glass greenhouse & subtle cabin seats silhouette
        const glassG = ctx.createLinearGradient(xL + carW * 0.30, yB - carH * 0.95, xL + carW * 0.82, yB - carH * 0.55);
        glassG.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
        glassG.addColorStop(1, 'rgba(15, 23, 42, 0.55)');
        ctx.fillStyle = glassG;
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(xL + carW * 0.32, yB - carH * 0.57);
        ctx.bezierCurveTo(xL + carW * 0.42, yB - carH * 0.91, xL + carW * 0.58, yB - carH * 0.93, xL + carW * 0.71, yB - carH * 0.83);
        ctx.lineTo(xL + carW * 0.84, yB - carH * 0.57);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // B-pillar & subtle shoulder beltline crease
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(xL + carW * 0.56, yB - carH * 0.90);
        ctx.lineTo(xL + carW * 0.54, yB - carH * 0.57);
        ctx.stroke();
        // Sharp Matrix LED Headlight & Red LED Taillight strip
        ctx.fillStyle = '#e0f2fe'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.roundRect(xL + carW * 0.035, yB - carH * 0.41, carW * 0.065, 6, 3); ctx.fill();
        ctx.fillStyle = '#f87171'; ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.roundRect(xL + carW * 0.91, yB - carH * 0.48, carW * 0.06, 6, 3); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.restore();

        // Front Double-Wishbone Coilover Suspension Strut (above front wheel)
        ctx.strokeStyle = hIdx === 0 ? '#34d399' : '#94a3b8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let c = 0; c <= 5; c++) {
          const sy = lerp(yB - wR * 1.1, yB - carH * 0.50, c / 5);
          const sx = wFL + (c % 2 === 0 ? -7 : 7);
          if (c === 0) ctx.moveTo(wFL, yB - wR * 0.95);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Underfloor Aluminum Skateboard Battery Pack (12 Prismatic Cells + Serpentine Liquid Cooling)
        const batX = wFL + wR * 1.22;
        const batW = (wRL - wR * 1.22) - batX;
        const batY = yB - carH * 0.24;
        const batH = carH * 0.23;
        const batBg = ctx.createLinearGradient(batX, batY, batX, batY + batH);
        batBg.addColorStop(0, '#1e293b'); batBg.addColorStop(1, '#0f172a');
        ctx.fillStyle = batBg;
        ctx.strokeStyle = hIdx === 1 ? '#fb923c' : '#38bdf8';
        ctx.lineWidth = hIdx === 1 ? 2.4 : 1.6;
        ctx.beginPath(); ctx.roundRect(batX, batY, batW, batH, 6); ctx.fill(); ctx.stroke();
        const nCells = 10;
        const cellGap = 3;
        const cellW = (batW - 14 - cellGap * (nCells - 1)) / nCells;
        for (let c = 0; c < nCells; c++) {
          const cx0 = batX + 7 + c * (cellW + cellGap);
          const cg = ctx.createLinearGradient(cx0, batY + 5, cx0, batY + batH - 5);
          cg.addColorStop(0, hIdx === 1 ? '#f97316' : '#0ea5e9');
          cg.addColorStop(1, hIdx === 1 ? '#9a3412' : '#075985');
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.roundRect(cx0, batY + 5, cellW, batH - 10, 2.5); ctx.fill();
        }
        // Animated serpentine liquid coolant line across battery cells
        ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 6]); ctx.lineDashOffset = -t * (28 + pFrac * 45);
        ctx.beginPath();
        ctx.moveTo(batX + 5, batY + batH * 0.34); ctx.lineTo(batX + batW - 5, batY + batH * 0.34);
        ctx.moveTo(batX + batW - 5, batY + batH * 0.68); ctx.lineTo(batX + 5, batY + batH * 0.68);
        ctx.stroke();
        ctx.setLineDash([]);

        // SiC Power Electronics Inverter (Machined Heatsink Fins + Glowing Indigo SiC Dies)
        const invX = xL + carW * 0.56;
        const invY = yB - carH * 0.58;
        const invW = carW * 0.16;
        const invH = carH * 0.22;
        ctx.fillStyle = '#1e1b4b';
        ctx.strokeStyle = hIdx === 3 ? '#a5b4fc' : '#6366f1';
        ctx.lineWidth = hIdx === 3 ? 2.4 : 1.6;
        ctx.beginPath(); ctx.roundRect(invX, invY, invW, invH, 7); ctx.fill(); ctx.stroke();
        // Aluminum cooling fins on top of inverter
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.6;
        for (let f = 0; f < 7; f++) {
          const fx = invX + 8 + f * ((invW - 16) / 6);
          ctx.beginPath(); ctx.moveTo(fx, invY - 5); ctx.lineTo(fx, invY); ctx.stroke();
        }
        // 3 Glowing SiC MOSFET power chips inside inverter
        for (let m = 0; m < 3; m++) {
          ctx.fillStyle = '#818cf8';
          ctx.fillRect(invX + 10 + m * ((invW - 20) / 3), invY + 8, (invW - 32) / 3, invH - 16);
        }
        // Shielded 800V High-Voltage Orange Busbars (Battery -> Inverter -> Rear Motor)
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(batX + batW * 0.78, batY);
        ctx.quadraticCurveTo(invX + invW * 0.15, batY - 12, invX + invW * 0.25, invY + invH);
        ctx.moveTo(invX + invW * 0.80, invY + invH);
        ctx.quadraticCurveTo(wRL - 10, invY + invH + 14, wRL, yB - wR * 0.35);
        ctx.stroke();

        // Rear Permanent-Magnet Synchronous Motor (Copper Stator Windings + Spinning Rotor)
        const motR = wR * 0.72;
        const motY = yB - wR * 0.22;
        ctx.fillStyle = '#172554';
        ctx.strokeStyle = hIdx === 2 ? '#60a5fa' : '#3b82f6';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(wRL, motY, motR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 12 Copper stator coils around perimeter
        for (let c = 0; c < 12; c++) {
          const a = (c / 12) * Math.PI * 2;
          ctx.fillStyle = '#d97706';
          ctx.beginPath(); ctx.arc(wRL + Math.cos(a) * motR * 0.74, motY + Math.sin(a) * motR * 0.74, 3.2, 0, Math.PI * 2); ctx.fill();
        }

        // Front & Rear Low-Profile Alloy Wheels + Drilled Brake Rotors + Regenerative Calipers
        [wFL, wRL].forEach((wx, wi) => {
          // Tire sidewall
          const tireG = ctx.createRadialGradient(wx, yB, wR * 0.55, wx, yB, wR);
          tireG.addColorStop(0, '#1e293b'); tireG.addColorStop(0.75, '#0f172a'); tireG.addColorStop(1, '#334155');
          ctx.fillStyle = tireG;
          ctx.beginPath(); ctx.arc(wx, yB, wR, 0, Math.PI * 2); ctx.fill();
          // Metallic alloy rim + ventilated brake disc behind spokes
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(wx, yB, wR * 0.68, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // Spinning turbine spokes
          const spin = t * (2.6 + pFrac * 7.0);
          ctx.strokeStyle = wi === 0 && hIdx === 0 ? '#6ee7b7' : '#e2e8f0';
          ctx.lineWidth = 2.5;
          for (let sp = 0; sp < 5; sp++) {
            const a = spin + sp * (Math.PI * 2 / 5);
            ctx.beginPath();
            ctx.moveTo(wx + Math.cos(a) * 5, yB + Math.sin(a) * 5);
            ctx.lineTo(wx + Math.cos(a) * (wR * 0.65), yB + Math.sin(a) * (wR * 0.65));
            ctx.stroke();
          }
          // Glowing Regenerative Brake Caliper on outer rim
          ctx.fillStyle = wi === 0 ? '#10b981' : '#3b82f6';
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(wx, yB, wR * 0.54, -0.45, 0.45);
          ctx.arc(wx, yB, wR * 0.38, 0.45, -0.45, true);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Center wheel hubcap
          ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(wx, yB, 5.5, 0, Math.PI * 2); ctx.fill();
        });

        // Crisp CAD callout labels
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillStyle = '#bae6fd';
        ctx.fillText('LİTYUM BATARYA · 800 V', batX + batW * 0.5, floorY + 8);
        ctx.fillStyle = '#c7d2fe';
        ctx.fillText('SiC İNVERTER', invX + invW * 0.5, invY - 19);
      } else if (dIdx === 5) {
        // === DEVICE 5: STUDIO FIBER OPTIC TRANSCEIVER & MULTI-LAYER OPTICAL CABLE CUTAWAY ===
        const xL = heroRect.x + heroRect.w * 0.06;
        const xR = heroRect.x + heroRect.w * 0.94;
        const totalW = xR - xL;
        const cy = heroRect.y + heroRect.h * 0.44;
        const fH = Math.min(heroRect.h * 0.25, 86);
        const modW = totalW * 0.17;
        const cladX = xL + modW + 10;
        const cladW = totalW - modW * 2 - 20;

        // Multi-Layer Stepped Optical Cable Cutaway (Black Jacket -> Aramid Kevlar -> Cladding -> Glass Core)
        // Outer protective black cable jacket sleeves on left & right ends
        ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(cladX - 4, cy - fH * 0.92, cladW * 0.10, fH * 1.84, 6); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(cladX + cladW * 0.90 + 4, cy - fH * 0.92, cladW * 0.10, fH * 1.84, 6); ctx.fill(); ctx.stroke();
        // Aramid Kevlar golden strength layer peek
        ctx.fillStyle = 'rgba(234, 179, 8, 0.35)'; ctx.strokeStyle = '#eab308'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(cladX + cladW * 0.07, cy - fH * 0.80, cladW * 0.86, fH * 1.60, 8); ctx.fill(); ctx.stroke();

        // Cylindrical Glass Cladding (n2 = 1.44) with 3D cylindrical glass shading
        const cladG = ctx.createLinearGradient(cladX, cy - fH * 0.66, cladX, cy + fH * 0.66);
        cladG.addColorStop(0, 'rgba(186, 230, 253, 0.30)');
        cladG.addColorStop(0.22, 'rgba(30, 58, 138, 0.55)');
        cladG.addColorStop(0.78, 'rgba(15, 23, 42, 0.72)');
        cladG.addColorStop(1, 'rgba(56, 189, 248, 0.24)');
        ctx.fillStyle = cladG;
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(cladX + cladW * 0.11, cy - fH * 0.66, cladW * 0.78, fH * 1.32, 8); ctx.fill(); ctx.stroke();

        // Ultra-Pure Silica Glass Core (n1 = 1.48) with glossy top highlight
        const coreX = cladX + cladW * 0.11;
        const coreW = cladW * 0.78;
        const coreHalf = fH * 0.36;
        const coreG = ctx.createLinearGradient(coreX, cy - coreHalf, coreX, cy + coreHalf);
        coreG.addColorStop(0, 'rgba(125, 211, 252, 0.28)');
        coreG.addColorStop(0.5, 'rgba(14, 165, 233, 0.10)');
        coreG.addColorStop(1, 'rgba(125, 211, 252, 0.22)');
        ctx.fillStyle = coreG;
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(coreX, cy - coreHalf, coreW, coreHalf * 2, 4); ctx.fill(); ctx.stroke();

        // Physically exact Total Internal Reflection (TIR) laser beam inside glass core
        const bounces = 8;
        ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 14;
        ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(xL + modW, cy);
        for (let b = 0; b <= bounces; b++) {
          const bx = lerp(coreX + 8, coreX + coreW - 8, b / bounces);
          const by = b === 0 || b === bounces ? cy : cy + (b % 2 === 1 ? -coreHalf + 2 : coreHalf - 2);
          ctx.lineTo(bx, by);
        }
        ctx.lineTo(cladX + cladW + 10, cy);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Glowing TIR reflection hotspots on the core–cladding boundary
        for (let b = 1; b < bounces; b++) {
          const bx = lerp(coreX + 8, coreX + coreW - 8, b / bounces);
          const by = cy + (b % 2 === 1 ? -coreHalf + 2 : coreHalf - 2);
          ctx.fillStyle = 'rgba(165, 243, 252, 0.85)';
          ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill();
        }

        // High-speed traveling optical photon packets along exact TIR zig-zag
        const speed = 0.45 + pFrac * 1.05;
        for (let k = 0; k < 6; k++) {
          const u = ((t * speed + k / 6) % 1);
          const segF = u * bounces;
          const segI = Math.floor(segF);
          const segU = segF - segI;
          const x0 = lerp(coreX + 8, coreX + coreW - 8, segI / bounces);
          const x1 = lerp(coreX + 8, coreX + coreW - 8, Math.min(bounces, segI + 1) / bounces);
          const y0 = segI === 0 ? cy : (segI % 2 === 1 ? cy - coreHalf + 2 : cy + coreHalf - 2);
          const y1 = segI + 1 >= bounces ? cy : ((segI + 1) % 2 === 1 ? cy - coreHalf + 2 : cy + coreHalf - 2);
          ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.arc(lerp(x0, x1, segU), lerp(y0, y1, segU), 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
        }

        // Left: Machined Gold-Anodized Semiconductor Laser Diode Cavity (Atom Physics)
        const txG = ctx.createLinearGradient(xL, cy - fH * 0.65, xL, cy + fH * 0.65);
        txG.addColorStop(0, '#312e81'); txG.addColorStop(0.5, '#1e1b4b'); txG.addColorStop(1, '#0f172a');
        ctx.fillStyle = txG;
        ctx.strokeStyle = hIdx === 0 ? '#c4b5fd' : '#8b5cf6'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(xL, cy - fH * 0.68, modW, fH * 1.36, 10); ctx.fill(); ctx.stroke();
        // Glowing violet Fabry-Pérot laser active cavity + focusing microlens
        const cavG = ctx.createRadialGradient(xL + modW * 0.5, cy, 2, xL + modW * 0.5, cy, modW * 0.36);
        cavG.addColorStop(0, '#f5d0fe'); cavG.addColorStop(0.5, '#a855f7'); cavG.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = cavG; ctx.beginPath(); ctx.arc(xL + modW * 0.5, cy, modW * 0.36, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#bae6fd'; ctx.beginPath(); ctx.ellipse(xL + modW + 3, cy, 4.5, fH * 0.32, 0, 0, Math.PI * 2); ctx.fill();

        // Right: Precision InGaAs/Silicon Photodiode Optical Receiver (Solid State Physics)
        const rxX = cladX + cladW + 10;
        const rxG = ctx.createLinearGradient(rxX, cy - fH * 0.65, rxX, cy + fH * 0.65);
        rxG.addColorStop(0, '#1e3a8a'); rxG.addColorStop(0.5, '#172554'); rxG.addColorStop(1, '#0f172a');
        ctx.fillStyle = rxG;
        ctx.strokeStyle = hIdx === 2 ? '#a5b4fc' : '#6366f1'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(rxX, cy - fH * 0.68, modW, fH * 1.36, 10); ctx.fill(); ctx.stroke();
        // PIN semiconductor crystal junction layers inside receiver
        ['#38bdf8', '#818cf8', '#6366f1'].forEach((col, li) => {
          ctx.fillStyle = col;
          ctx.fillRect(rxX + 12 + li * ((modW - 24) / 3), cy - fH * 0.34, (modW - 30) / 3, fH * 0.68);
        });

        // Bottom: High-Frequency RF Modulator & Digital Bitstream Oscilloscope PCB
        const rfX = xL + modW * 0.45;
        const rfY = cy + fH * 1.06;
        const rfW = totalW * 0.46;
        const rfH = Math.min(58, heroRect.y + heroRect.h - rfY - 12);
        // Coaxial RF feed line into laser diode
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(xL + modW * 0.5, cy + fH * 0.68); ctx.lineTo(xL + modW * 0.5, rfY + rfH * 0.5); ctx.lineTo(rfX, rfY + rfH * 0.5); ctx.stroke();
        ctx.fillStyle = '#09151a'; ctx.strokeStyle = hIdx === 3 ? '#60a5fa' : '#1e3a5f'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(rfX, rfY, rfW, rfH, 9); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.0;
        ctx.beginPath();
        const bits = 16;
        for (let i = 0; i < bits; i++) {
          const sx = rfX + 12 + (i / bits) * (rfW - 24);
          const nx = rfX + 12 + ((i + 1) / bits) * (rfW - 24);
          const bit = ((i * 5 + Math.floor(t * (4 + pFrac * 6))) % 3) === 0 ? 1 : 0;
          const sy = rfY + (bit ? rfH * 0.30 : rfH * 0.78);
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          ctx.lineTo(nx, sy);
        }
        ctx.stroke();

        // Crisp optical engineering labels
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillStyle = '#ddd6fe'; ctx.fillText('LAZER DİYOT (1550 nm)', xL + modW * 0.5, cy - fH * 0.76);
        ctx.fillStyle = '#bae6fd'; ctx.fillText('CAM ÇEKİRDEK (n₁=1.48) · TAM YANSIMA', coreX + coreW * 0.5, cy - fH * 0.76);
        ctx.fillStyle = '#c7d2fe'; ctx.fillText('FOTODİYOT ALICI', rxX + modW * 0.5, cy - fH * 0.76);
      } else {
        // === DEVICE 6: ITER-CLASS 3D FUSION TOKAMAK REACTOR CUTAWAY ===
        const cx = heroRect.x + heroRect.w * 0.43;
        const cy = heroRect.y + heroRect.h * 0.50;
        const rMax = Math.min(heroRect.w * 0.34, heroRect.h * 0.39);

        // Reinforced Concrete Bioshield Floor & Pedestal Columns
        const floorY = cy + rMax * 0.92;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(heroRect.x, floorY, heroRect.w, heroRect.y + heroRect.h - floorY);
        ctx.fillStyle = '#334155';
        ctx.fillRect(heroRect.x, floorY, heroRect.w, 3);
        ctx.fillStyle = '#334155'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.4;
        ctx.fillRect(cx - rMax * 0.72, cy + rMax * 0.55, 18, floorY - (cy + rMax * 0.55));
        ctx.fillRect(cx + rMax * 0.54, cy + rMax * 0.55, 18, floorY - (cy + rMax * 0.55));

        // Brushed-Steel Outer Cryostat Vacuum Vessel Cutaway
        const cryG = ctx.createRadialGradient(cx - rMax * 0.2, cy - rMax * 0.25, rMax * 0.2, cx, cy, rMax * 1.18);
        cryG.addColorStop(0, '#334155'); cryG.addColorStop(0.65, '#1e293b'); cryG.addColorStop(1, '#090f1a');
        ctx.fillStyle = cryG;
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(cx, cy, rMax * 1.16, rMax * 0.88, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Outer Poloidal Field (PF) Horizontal Ring Coils
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(cx, cy - rMax * 0.54, rMax * 0.96, rMax * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, cy + rMax * 0.54, rMax * 0.96, rMax * 0.22, 0, 0, Math.PI * 2); ctx.stroke();

        // 12 Sculpted 3D D-Shaped Superconducting Toroidal Field (TF) Coils (back half first)
        for (let c = 0; c < 12; c++) {
          const ang = (c / 12) * Math.PI * 2;
          const mx = cx + Math.cos(ang) * rMax * 0.70;
          const my = cy + Math.sin(ang) * rMax * 0.50;
          ctx.strokeStyle = hIdx === 2 ? '#93c5fd' : '#2563eb';
          ctx.lineWidth = 5.5;
          ctx.beginPath(); ctx.ellipse(mx, my, rMax * 0.24, rMax * 0.30, ang, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.ellipse(mx, my, rMax * 0.24, rMax * 0.30, ang, 0, Math.PI * 2); ctx.stroke();
        }

        // Beryllium/Tungsten First-Wall Blanket Armor Ring inside Vacuum Chamber
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(cx, cy, rMax * 0.92, rMax * 0.68, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Incandescent 150 Million °C Toroidal Plasma Core (Multi-Layer Magenta -> Violet -> White-Hot)
        ctx.save();
        ctx.shadowColor = '#d946ef'; ctx.shadowBlur = 24;
        const plG = ctx.createRadialGradient(cx, cy, rMax * 0.24, cx, cy, rMax * 0.88);
        plG.addColorStop(0, 'rgba(15, 23, 42, 1)');
        plG.addColorStop(0.32, 'rgba(15, 23, 42, 0.95)');
        plG.addColorStop(0.48, 'rgba(168, 85, 247, 0.85)');
        plG.addColorStop(0.60, 'rgba(244, 114, 182, 0.96)');
        plG.addColorStop(0.68, 'rgba(255, 241, 242, 0.92)');
        plG.addColorStop(0.80, 'rgba(139, 92, 246, 0.45)');
        plG.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = plG;
        ctx.beginPath(); ctx.ellipse(cx, cy, rMax * 0.88, rMax * 0.64, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Twisted Helical Magnetic Field Lines + Orbiting Deuterium-Tritium Fusion Ions & Flashes
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)'; ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const u = (i / 96) * Math.PI * 2;
          const rMod = 0.60 + 0.09 * Math.sin(u * 6 - t * 4);
          const hx = cx + Math.cos(u) * rMax * rMod;
          const hy = cy + Math.sin(u) * rMax * (rMod * 0.72);
          if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.stroke();
        for (let p = 0; p < 18; p++) {
          const a = t * (2.4 + pFrac * 3.8) + p * (Math.PI * 2 / 18);
          const rx = cx + Math.cos(a) * rMax * (0.58 + 0.08 * Math.sin(a * 4));
          const ry = cy + Math.sin(a) * rMax * (0.42 + 0.06 * Math.cos(a * 4));
          ctx.fillStyle = p % 2 === 0 ? '#fef08a' : '#f472b6';
          ctx.beginPath(); ctx.arc(rx, ry, 3.0, 0, Math.PI * 2); ctx.fill();
        }

        // Stacked Copper/Niobium Central Solenoid Transformer Column
        const solG = ctx.createLinearGradient(cx - rMax * 0.24, cy, cx + rMax * 0.24, cy);
        solG.addColorStop(0, '#475569'); solG.addColorStop(0.5, '#94a3b8'); solG.addColorStop(1, '#1e293b');
        ctx.fillStyle = solG; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, cy, rMax * 0.25, rMax * 0.19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(cx, cy, rMax * 0.17, rMax * 0.12, 0, 0, Math.PI * 2); ctx.stroke();

        // Right-Side Dual-Loop Heat Exchanger & Steam Turbine Generator
        const hxX = heroRect.x + heroRect.w * 0.82;
        const hxY = cy + rMax * 0.06;
        // Hot orange primary leg & cold blue return leg with animated thermal dashes
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(cx + rMax * 0.90, cy - 8); ctx.lineTo(hxX, cy - 8); ctx.lineTo(hxX, hxY + 12); ctx.stroke();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(hxX, hxY + 76); ctx.lineTo(hxX, cy + rMax * 0.56); ctx.lineTo(cx + rMax * 0.72, cy + rMax * 0.56); ctx.stroke();
        // Metallic cylindrical Heat Exchanger Vessel + glowing steam coil inside
        const hxG = ctx.createLinearGradient(hxX - 28, hxY, hxX + 28, hxY);
        hxG.addColorStop(0, '#334155'); hxG.addColorStop(0.5, '#1e293b'); hxG.addColorStop(1, '#0f172a');
        ctx.fillStyle = hxG; ctx.strokeStyle = hIdx === 3 ? '#fb923c' : '#64748b'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(hxX - 28, hxY + 8, 56, 70, 12); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let s = 0; s < 5; s++) {
          const sy = hxY + 18 + s * 12;
          ctx.moveTo(hxX - 18, sy); ctx.lineTo(hxX + 18, sy + 5);
        }
        ctx.stroke();

        // Crisp engineering labels
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillStyle = '#f5d0fe'; ctx.fillText('150 M °C TOROİDAL PLAZMA', cx, cy - rMax * 0.94);
        ctx.fillStyle = '#fed7aa'; ctx.fillText('ISI EŞANJÖRÜ', hxX, hxY + 4);
      }
      ctx.restore();

      // Render 4 crisp numbered pins locked directly onto the real hardware components
      dev.hotspots.forEach((hs, idx) => {
        const b = BRANCHES_ALT[hs.branchIdx];
        const pin = cfg.pins[idx];
        const px = imgBox.x + pin.nx * imgBox.w;
        const py = imgBox.y + pin.ny * imgBox.h;
        const isAct = idx === hIdx;
        ctx.save();
        if (isAct) {
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 6);
          ctx.beginPath();
          ctx.arc(px, py, 19, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = isAct ? b.color : 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = isAct ? '#ffffff' : b.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(px, py, isAct ? 14 : 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 11px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), px, py + 0.5);
        ctx.restore();

        const wPin = lab.toWorld(px, py);
        lab.registerHandle(`dev_hs_${dIdx}_${idx}`, wPin.x, wPin.y, () => {}, {
          radius: 22,
          color: b.color,
          hint: `${idx + 1}. ${hs.label}`,
          onRelease: () => inspectDevice(st, dIdx, idx)
        });
      });

      // Right Docked Inspector Panel (strictly separated, generous padding, zero overlap)
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = activeBr.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(panelRect.x, panelRect.y, panelRect.w, panelRect.h, 14);
      ctx.fill();
      ctx.stroke();

      // Top color bar
      ctx.fillStyle = activeBr.color;
      ctx.beginPath();
      ctx.roundRect(panelRect.x + 1, panelRect.y + 1, panelRect.w - 2, 6, [13, 13, 0, 0]);
      ctx.fill();

      const px0 = panelRect.x + 14;
      const innerW = panelRect.w - 28;
      let pyCur = panelRect.y + 24;

      // Sub-branch pill badge
      ctx.fillStyle = `${activeBr.color}24`;
      ctx.strokeStyle = activeBr.color;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(px0, pyCur - 10, innerW, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 10.5px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? activeBr.color : '#0f172a';
      ctx.fillText(activeBr.name.toUpperCase(), px0 + innerW * 0.5, pyCur + 1, innerW - 12);
      pyCur += 28;

      // Component Title
      ctx.textAlign = 'left';
      ctx.font = '800 13.5px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
      ctx.fillText(`${hIdx + 1}. ${activeHs.label}`, px0, pyCur, innerW);
      pyCur += 20;

      // Mechanism detail (auto-wrapped)
      ctx.font = '500 11px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      pyCur = drawWrappedText(ctx, activeHs.detail, px0, pyCur, innerW, 16, 3) + 6;

      // Trait line
      ctx.font = '600 10px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
      pyCur = drawWrappedText(ctx, `Alt Dal Özelliği: ${activeBr.trait}`, px0, pyCur, innerW, 15, 2) + 12;

      // Clean live telemetry metric bar
      drawMetricBar(ctx, px0, pyCur, innerW, cfg.metricLabel, cfg.metricVal, cfg.metricFrac, {
        accent: cfg.metricAccent,
        dark
      });
      pyCur += 40;

      // Reserve space at bottom for the 8-sub-branch discovery grid (2x4 chips)
      const gridH = 56;
      const gridTop = panelRect.y + panelRect.h - gridH - 10;
      const showGrid = gridTop - pyCur >= 74;

      // 4-part inspection checklist above grid
      const listBottom = showGrid ? gridTop - 10 : panelRect.y + panelRect.h - 12;
      const availListH = listBottom - pyCur;
      if (availListH >= 76) {
        const rowH = Math.min(26, availListH / 4);
        dev.hotspots.forEach((hs, idx) => {
          const ry = pyCur + idx * rowH;
          const isCur = idx === hIdx;
          const isDone = inspected.has(`${dIdx}_${hs.id}`);
          const bCol = BRANCHES_ALT[hs.branchIdx].color;
          if (isCur) {
            ctx.fillStyle = `${bCol}22`;
            ctx.beginPath();
            ctx.roundRect(px0 - 4, ry - 2, innerW + 8, rowH - 2, 6);
            ctx.fill();
          }
          ctx.fillStyle = isDone ? PALETTE.emerald : bCol;
          ctx.beginPath();
          ctx.arc(px0 + 6, ry + rowH * 0.42, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.font = isCur ? '700 10.5px "Outfit", system-ui, sans-serif' : '500 10px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = dark ? '#e2e8f0' : '#1e293b';
          ctx.fillText(`${idx + 1}. ${hs.label}${isDone ? ' ✓' : ''}`, px0 + 16, ry + rowH * 0.42, innerW - 20);
        });
      }

      if (showGrid) {
        // Compute which of the 8 physics sub-branches have been discovered across ALL 4 devices
        const foundBranches = new Set();
        DEVICES_912.forEach((dv, di) => {
          dv.hotspots.forEach((h) => {
            if (inspected.has(`${di}_${h.id}`)) foundBranches.add(h.branchIdx);
          });
        });
        foundBranches.add(activeHs.branchIdx);

        const shortNames = ['Mekanik', 'Termod.', 'Elektro.', 'Optik', 'Katı Hâl', 'Atom', 'Nükleer', 'Plazma'];
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.18)' : 'rgba(15,23,42,0.10)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px0, gridTop - 5); ctx.lineTo(px0 + innerW, gridTop - 5); ctx.stroke();

        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.font = '700 9px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
        ctx.fillText(`8 ALT DAL KAPSAMI (${foundBranches.size}/8)`, px0, gridTop);

        const cGap = 4;
        const cW = (innerW - cGap * 3) / 4;
        const cH = 17;
        for (let bi = 0; bi < 8; bi++) {
          const col = bi % 4;
          const row = Math.floor(bi / 4);
          const bx = px0 + col * (cW + cGap);
          const by = gridTop + 14 + row * (cH + 4);
          const br = BRANCHES_ALT[bi];
          const isCurBr = bi === activeHs.branchIdx;
          const isFound = foundBranches.has(bi);
          ctx.fillStyle = isCurBr ? `${br.color}38` : (isFound ? `${br.color}1e` : (dark ? 'rgba(30,41,59,0.55)' : 'rgba(241,245,249,0.9)'));
          ctx.strokeStyle = isCurBr ? br.color : (isFound ? `${br.color}99` : (dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)'));
          ctx.lineWidth = isCurBr ? 1.5 : 0.9;
          ctx.beginPath(); ctx.roundRect(bx, by, cW, cH, 4); ctx.fill(); ctx.stroke();
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = isCurBr ? '700 8.5px "Outfit", system-ui, sans-serif' : '600 8.5px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = isCurBr || isFound ? (dark ? '#f8fafc' : '#0f172a') : (dark ? '#64748b' : '#94a3b8');
          ctx.fillText(shortNames[bi], bx + cW * 0.5, by + cH * 0.5 + 0.5, cW - 4);
        }
      }
      ctx.restore();

    }
  },

  /* ==========================================================================
   * 2. FİZ.9.1.3 — Tarihi Deney Tezgâhı: Bilime Yön Verenler
   * ========================================================================== */
  {
    code: 'FİZ.9.1.3',
    outcomeCode: 'FİZ.9.1.3',
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    supports3D: false,
    title: 'Fizik Bilimine Yön Verenler',
    skill: 'KB2.15 • Yansıtma',
    outcome: 'İbnülheysem, Hâzinî, El-Cezerî, Galileo, Newton ve Einstein’ın deney düzeneklerini bizzat çalıştırarak bilimsel yöntem ve katkıları üzerine çıkarım yapar.',
    context: 'Tarihî laboratuvar masasında 6 büyük bilim insanının düzeneği seni bekliyor! Düzenekleri doğrudan tuvalden ayarla, canlı ölçümleri grafikte izle ve bilimsel yöntemlerini karşılaştır.',
    study(state, notes) {
      const sIdx = clamp(Math.round(Number(state.scientistIdx) || 0), 0, SCIENTISTS_ALT.length - 1);
      const sc = SCIENTISTS_ALT[sIdx];
      const tested = state.testedScientists instanceof Set ? state.testedScientists : new Set();
      return {
        title: 'Tarihî Deneylerden Bilimsel Yönteme',
        capture: (state.activeScreen || 'bench') === 'bench' ? sc.name : null,
        nextScreen: notes.size < 2 ? 'bench' : 'compare',
        reading: (state.activeScreen || 'bench') === 'bench'
          ? `${sc.name} (${sc.era}) · ${sc.apparatus}`
          : `${sc.name}: ${sc.contribution}`,
        records: [...tested].map(i => `${SCIENTISTS_ALT[i].name} · ${SCIENTISTS_ALT[i].method}`),
        missing: notes.size < 2
          ? `Tarihi Deney Tezgâhı’nda en az 2 farklı bilim insanının düzeneğinden ölçüm ekle (${notes.size}/2).`
          : (state.activeScreen || 'bench') !== 'compare'
            ? 'Yöntem & Katkı Karşılaştır sekmesine geçerek iki araştırmacının yöntemini kıyasla.'
            : '',
        prompts: [
          'Seçtiğin iki bilim insanı sorusunu hangi deneysel veya kuramsal yöntemle yanıtladı?',
          'Bu tarihî buluşlardan biri bugünkü günlük yaşamını veya teknolojiyi nasıl etkiliyor?'
        ],
        review: 'Çıkarımını tarihî ezberle mi yoksa deney tezgâhında bizzat gördüğün ölçümle mi destekledin?'
      };
    },
    screens: [
      { id: 'bench', label: '1. Tarihi Deney Tezgâhı' },
      { id: 'compare', label: '2. Yöntem & Katkı Karşılaştır' }
    ],
    steps: [
      'Bilim İnsanı menüsünden İbnülheysem, Hâzinî, El-Cezerî, Galileo, Newton veya Einstein’ı seç.',
      'Tuvaldeki tutamacı sürükleyerek veya sürgüyü oynatarak tarihî düzeneği çalıştır ve canlı grafikteki değişimi gözlemle.',
      '"2. Yöntem & Katkı Karşılaştır" sekmesinde bilim insanlarının yöntemlerini ve bugünkü teknolojiye etkilerini karşılaştır.'
    ],
    misconception: 'Bilimsel keşiflerin tek bir dönemde ve tek bir yöntemle yapıldığı sanılır; oysa farklı yüzyıl ve kültürlerden bilim insanları gözlem, hassas ölçüm, mekanik tasarım, kontrollü deney ve düşünce deneyiyle bilimi ortaklaşa büyütmüştür.',
    boundary: 'Tarihî düzenekler 9. sınıf öğretim modelleridir: Karanlık oda geometrik benzerlik, Hikmet Terazisi altın–gümüş karışımı, Galileo eğik düzlemi kaymadan yuvarlanma, Newton prizması flint cam ve Einstein fototüpü sodyum katot (2.30 eV) temel alınır.',
    sources: [
      { label: 'MEB TYMM · FİZ.9.1.3 Bilime Yön Verenler', url: MEB_U91_URL }
    ],
    legend: [],
    controls: [
      {
        id: 'scientistIdx',
        label: 'Bilim İnsanı',
        type: 'select',
        default: 0,
        options: SCIENTISTS_ALT.map((s, i) => ({ value: i, label: `${s.name} (${s.era}) · ${s.apparatus}` }))
      },
      {
        id: 'screenCm',
        label: 'Perde Uzaklığı',
        min: 10,
        max: 50,
        step: 2,
        default: 28,
        unit: 'cm',
        visibleWhen: (st) => (st.activeScreen || 'bench') === 'bench' && Math.round(Number(st.scientistIdx) || 0) === 0
      },
      {
        id: 'goldPct',
        label: 'Alaşım Altın Oranı',
        min: 0,
        max: 100,
        step: 5,
        default: 70,
        unit: '%',
        visibleWhen: (st) => (st.activeScreen || 'bench') === 'bench' && Math.round(Number(st.scientistIdx) || 0) === 1
      },
      {
        id: 'flowPct',
        label: 'Su Akış Debisi',
        min: 20,
        max: 100,
        step: 5,
        default: 65,
        unit: '%',
        visibleWhen: (st) => (st.activeScreen || 'bench') === 'bench' && Math.round(Number(st.scientistIdx) || 0) === 2
      },
      {
        id: 'rampDeg',
        label: 'Eğik Düzlem Açısı',
        min: 10,
        max: 45,
        step: 5,
        default: 20,
        unit: '°',
        visibleWhen: (st) => (st.activeScreen || 'bench') === 'bench' && Math.round(Number(st.scientistIdx) || 0) === 3
      },
      {
        id: 'prismDeg',
        label: 'Prizma Tepe Açısı',
        min: 20,
        max: 60,
        step: 5,
        default: 45,
        unit: '°',
        visibleWhen: (st) => (st.activeScreen || 'bench') === 'bench' && Math.round(Number(st.scientistIdx) || 0) === 4
      },
      {
        id: 'lightFreq',
        label: 'Işık Frekansı',
        min: 40,
        max: 100,
        step: 2,
        default: 74,
        unit: '×10¹³ Hz',
        visibleWhen: (st) => (st.activeScreen || 'bench') === 'bench' && Math.round(Number(st.scientistIdx) || 0) === 5
      }
    ],
    presets: [
      { label: 'İbnülheysem · Karanlık Oda', values: { scientistIdx: 0, screenCm: 36 } },
      { label: 'Hâzinî · %85 Altın Alaşımı', values: { scientistIdx: 1, goldPct: 85 } },
      { label: 'El-Cezerî · Yüksek Debi', values: { scientistIdx: 2, flowPct: 90 } },
      { label: 'Galileo · 30° Eğik Oluk', values: { scientistIdx: 3, rampDeg: 30 } },
      { label: 'Newton · Geniş Tayf', values: { scientistIdx: 4, prismDeg: 60 } },
      { label: 'Einstein · Eşik Üstü Mor Işık', values: { scientistIdx: 5, lightFreq: 86 } }
    ],
    probe: {
      question: 'İbnülheysem’in karanlık oda deneyi ile Galileo’nun eğik düzlem deneyinin ortak bilimsel yaklaşımı nedir?',
      options: [
        'Otorite görüşlerini sorgulamadan kabul etmek',
        'Doğa olayını kontrollü ve tekrarlanabilir deneylerle ölçüp kanıtlamak',
        'Yalnızca teleskop kullanmak',
        'Ölçüm yapmadan tahminde bulunmak'
      ],
      correct: 1,
      explanation: 'Her iki bilim insanı da varsayımları tekrarlanabilir deneysel düzenekler kurarak ölçüm ve gözlem kanıtıyla sınamıştır.'
    },
    init(st) {
      st.activeScreen = st.activeScreen || 'bench';
      st.phase = 0;
      st.finished = false;
      st.testedScientists = st.testedScientists instanceof Set ? st.testedScientists : new Set([0]);
    },
    onControlChange(st, id) {
      const sIdx = clamp(Math.round(Number(st.scientistIdx) || 0), 0, SCIENTISTS_ALT.length - 1);
      if (!(st.testedScientists instanceof Set)) st.testedScientists = new Set();
      st.testedScientists.add(sIdx);
      if (id === 'scientistIdx' || id === 'rampDeg') {
        st.phase = 0;
        st.finished = false;
      }
    },
    update(st, dt) {
      st.phase = (st.phase || 0) + dt;
      if (Number(st.scientistIdx) === 3 && st.activeScreen === 'bench') {
        const deg = clamp(Number(st.rampDeg) || 20, 10, 45);
        const end = Math.sqrt(16 / ((5 / 7) * 10 * Math.sin(deg2rad(deg))));
        st.phase = Math.min(st.phase, end);
        st.finished = st.phase >= end;
      }
    },
    measure(st) {
      const sIdx = clamp(Math.round(Number(st.scientistIdx) || 0), 0, SCIENTISTS_ALT.length - 1);
      const sc = SCIENTISTS_ALT[sIdx];
      const testedCount = st.testedScientists instanceof Set ? st.testedScientists.size : 1;

      if (sIdx === 0) {
        const d = clamp(Number(st.screenCm) || 28, 10, 50);
        const imgH = (12 * d) / 30;
        return {
          metrics: [
            { label: 'Perde Uzaklığı', value: fmt(d, 0), unit: 'cm' },
            { label: 'Ters Görüntü Boyu', value: fmt(imgH, 1), unit: 'cm' },
            { label: 'Görüntü Yönü', value: 'Ters', unit: '' },
            { label: 'Denenen Düzenek', value: `${testedCount} / 6`, unit: '' }
          ],
          headers: ['Bilim İnsanı', 'Perde (cm)', 'Görüntü (cm)', 'Yön'],
          row: [sc.short, fmt(d, 0), fmt(imgH, 1), 'Ters'],
          plot: {
            title: 'Perde Uzaklığı – Görüntü Boyu',
            xLabel: 'Perde Uzaklığı (cm)',
            yLabel: 'Görüntü Boyu (cm)',
            xMin: 10,
            xMax: 50,
            yMin: 0,
            yMax: 22,
            color: PALETTE.amber,
            curveFn: (dv) => (12 * dv) / 30,
            point: { x: d, y: imgH }
          }
        };
      }
      if (sIdx === 1) {
        const gPct = clamp(Number(st.goldPct) ?? 70, 0, 100);
        const w = gPct / 100;
        const rho = 1 / (w / 19.32 + (1 - w) / 10.49);
        const wAir = 100;
        const wWater = wAir * (1 - 1 / rho);
        return {
          metrics: [
            { label: 'Altın Oranı', value: fmt(gPct, 0), unit: '%' },
            { label: 'Özkütle', value: fmt(rho, 2), unit: 'g/cm³' },
            { label: 'Sudaki Görünür Kütle', value: fmt(wWater, 1), unit: 'g' },
            { label: 'Denenen Düzenek', value: `${testedCount} / 6`, unit: '' }
          ],
          headers: ['Bilim İnsanı', 'Altın (%)', 'Özkütle (g/cm³)', 'Suda (g)'],
          row: [sc.short, fmt(gPct, 0), fmt(rho, 2), fmt(wWater, 1)],
          plot: {
            title: 'Altın Oranı – Alaşım Özkütlesi',
            xLabel: 'Altın Oranı (%)',
            yLabel: 'Özkütle (g/cm³)',
            xMin: 0,
            xMax: 100,
            yMin: 10,
            yMax: 20,
            color: PALETTE.cyan,
            curveFn: (p) => 1 / ((p / 100) / 19.32 + (1 - p / 100) / 10.49),
            point: { x: gPct, y: rho }
          }
        };
      }
      if (sIdx === 2) {
        const flow = clamp(Number(st.flowPct) || 65, 20, 100);
        const rpm = 8 + flow * 0.48;
        const liftLpm = 4 + flow * 0.36;
        return {
          metrics: [
            { label: 'Su Debisi', value: fmt(flow, 0), unit: '%' },
            { label: 'Çark Devri', value: fmt(rpm, 0), unit: 'dev/dk' },
            { label: 'Basılan Su', value: fmt(liftLpm, 1), unit: 'L/dk' },
            { label: 'Denenen Düzenek', value: `${testedCount} / 6`, unit: '' }
          ],
          headers: ['Bilim İnsanı', 'Debi (%)', 'Devir (dev/dk)', 'Pompa (L/dk)'],
          row: [sc.short, fmt(flow, 0), fmt(rpm, 0), fmt(liftLpm, 1)],
          plot: {
            title: 'Su Debisi – Çark Dönme Devri',
            xLabel: 'Su Debisi (%)',
            yLabel: 'Devir (dev/dk)',
            xMin: 20,
            xMax: 100,
            yMin: 0,
            yMax: 65,
            color: PALETTE.emerald,
            curveFn: (fv) => 8 + fv * 0.48,
            point: { x: flow, y: rpm }
          }
        };
      }
      if (sIdx === 3) {
        const deg = clamp(Number(st.rampDeg) || 20, 10, 45);
        const a = (5 / 7) * 10 * Math.sin(deg2rad(deg));
        const tEnd = Math.sqrt((2 * 8.0) / Math.max(0.4, a));
        return {
          metrics: [
            { label: 'Eğim Açısı', value: fmt(deg, 0), unit: '°' },
            { label: 'Yuvarlanma İvmesi', value: fmt(a, 2), unit: 'm/s²' },
            { label: '8 m İniş Süresi', value: fmt(tEnd, 2), unit: 's' },
            { label: 'Denenen Düzenek', value: `${testedCount} / 6`, unit: '' }
          ],
          headers: ['Bilim İnsanı', 'Açı (°)', 'İvme (m/s²)', 'Süre (s)'],
          row: [sc.short, fmt(deg, 0), fmt(a, 2), fmt(tEnd, 2)],
          plot: {
            title: 'Eğim Açısı – Yuvarlanma İvmesi',
            xLabel: 'Eğim Açısı (°)',
            yLabel: 'İvme (m/s²)',
            xMin: 10,
            xMax: 45,
            yMin: 0,
            yMax: 5.5,
            color: PALETTE.blue,
            curveFn: (ang) => (5 / 7) * 10 * Math.sin(deg2rad(ang)),
            point: { x: deg, y: a }
          }
        };
      }
      if (sIdx === 4) {
        const apex = clamp(Number(st.prismDeg) || 45, 20, 60);
        const sep = prismSpectrum(apex).spread;
        return {
          metrics: [
            { label: 'Prizma Tepe Açısı', value: fmt(apex, 0), unit: '°' },
            { label: 'Kırmızı–Mor Ayrışım', value: fmt(sep, 2), unit: '°' },
            { label: 'En Çok Kırılan', value: 'Mor Işık', unit: '' },
            { label: 'Denenen Düzenek', value: `${testedCount} / 6`, unit: '' }
          ],
          headers: ['Bilim İnsanı', 'Tepe Açısı (°)', 'Tayf Ayrışımı (°)'],
          row: [sc.short, fmt(apex, 0), fmt(sep, 2)],
          plot: {
            title: 'Prizma Tepe Açısı – Tayf Ayrışımı',
            xLabel: 'Tepe Açısı (°)',
            yLabel: 'Ayrışım Açısı (°)',
            xMin: 20,
            xMax: 60,
            yMin: 0,
            yMax: 5.0,
            color: PALETTE.violet,
            curveFn: (ap) => prismSpectrum(ap).spread,
            point: { x: apex, y: sep }
          }
        };
      }
      const f13 = clamp(Number(st.lightFreq) || 74, 40, 100);
      const ePhoton = f13 * 0.04136;
      const eKin = Math.max(0, ePhoton - 2.30);
      return {
        metrics: [
          { label: 'Foton Enerjisi', value: fmt(ePhoton, 2), unit: 'eV' },
          { label: 'Sodyum Eşik Enerjisi', value: '2.30', unit: 'eV' },
          { label: 'Kopan Elektron Kinetiği', value: fmt(eKin, 2), unit: 'eV' },
          { label: 'Akım Durumu', value: eKin > 0 ? 'Elektron Kopar ✓' : 'Eşik Altı', unit: '' }
        ],
        headers: ['Bilim İnsanı', 'Frekans (×10¹³ Hz)', 'Foton (eV)', 'Kinetik (eV)'],
        row: [sc.short, fmt(f13, 0), fmt(ePhoton, 2), fmt(eKin, 2)],
        plot: {
          title: 'Işık Frekansı – Kopan Elektron Enerjisi',
          xLabel: 'Frekans (×10¹³ Hz)',
          yLabel: 'Kinetik Enerji (eV)',
          xMin: 40,
          xMax: 100,
          yMin: 0,
          yMax: 2.2,
          color: PALETTE.red,
          curveFn: (fv) => Math.max(0, fv * 0.04136 - 2.30),
          point: { x: f13, y: eKin }
        }
      };
    },
    render2D(lab, st) {
      const scr = st.activeScreen || 'bench';
      const sIdx = clamp(Math.round(Number(st.scientistIdx) || 0), 0, SCIENTISTS_ALT.length - 1);
      const sc = SCIENTISTS_ALT[sIdx];
      const ctx = lab.ctx;
      const t = st.phase || 0;
      const dark = lab.isDark;
      lab.setView(0, 0.1, 16, '', 8.4);

      const L = getStageLayout(lab, {
        pad: 8,
        headerH: scr === 'compare' ? 30 : 0,
        footerH: 0,
        gap: 8
      });
      const { header, body } = L;

      /* ---------- EKRAN 2: YÖNTEM & KATKI KARŞILAŞTIR (ÇAKIŞMASIZ) ---------- */
      if (scr === 'compare') {
        lab.drawStudioBay({ mode: 'mechanics' });
        drawStageHeader(ctx, header, `Tarihsel Zaman Çizelgesi · ${sc.name} (${sc.era})`, {
          accent: sc.accent,
          badge: `${sIdx + 1}/6 Bilim İnsanı`,
          dark
        });

        // Band 1: Clean timeline bar strictly inside top 28% of body
        const tlH = Math.min(86, body.h * 0.28);
        const lineY = body.y + tlH * 0.52;
        const padX = 46;
        ctx.save();
        ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(body.x, body.y, body.w, tlH, 12); ctx.fill(); ctx.stroke();

        ctx.strokeStyle = dark ? '#334155' : '#cbd5e1';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(body.x + padX, lineY);
        ctx.lineTo(body.x + body.w - padX, lineY);
        ctx.stroke();

        SCIENTISTS_ALT.forEach((person, idx) => {
          const px = lerp(body.x + padX, body.x + body.w - padX, idx / 5);
          const active = idx === sIdx;
          ctx.fillStyle = active ? person.accent : (dark ? '#1e293b' : '#ffffff');
          ctx.strokeStyle = person.accent;
          ctx.lineWidth = active ? 3 : 1.8;
          ctx.beginPath(); ctx.arc(px, lineY, active ? 13 : 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
          ctx.font = active ? '800 10.5px "Outfit", system-ui, sans-serif' : '600 9.5px "Outfit", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(person.short, px, lineY - 16);
          ctx.fillStyle = dark ? '#94a3b8' : '#475569';
          ctx.font = '600 9px "JetBrains Mono", monospace';
          ctx.textBaseline = 'top';
          ctx.fillText(person.era, px, lineY + 16);
        });
        ctx.restore();

        // Band 2: Two spacious side-by-side cards strictly inside lower 70% of body
        const cardY = body.y + tlH + 12;
        const cardH = Math.max(120, body.y + body.h - cardY);
        const cardGap = 12;
        const cardW = (body.w - cardGap) * 0.5;
        const cards = [
          {
            x: body.x,
            accent: sc.accent,
            title: `${sc.name} (${sc.era}) · Bilimsel Yöntem`,
            lines: [
              `Düzenek: ${sc.apparatus}`,
              `Yöntem: ${sc.method}`,
              `Temel Kanıt: ${sc.contribution}`
            ]
          },
          {
            x: body.x + cardW + cardGap,
            accent: PALETTE.emerald,
            title: 'Bugünkü Teknoloji ve Yaşam Etkisi',
            lines: [
              `Uygulama Alanları: ${sc.daily}`,
              `Ortak Bilimsel Ders: Ölçüm, sorgulama ve tekrarlanabilir deneylerle doğa yasaları keşfedilir.`
            ]
          }
        ];
        cards.forEach((c) => {
          ctx.save();
          ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)';
          ctx.strokeStyle = c.accent;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.roundRect(c.x, cardY, cardW, cardH, 12); ctx.fill(); ctx.stroke();
          ctx.fillStyle = c.accent;
          ctx.beginPath(); ctx.roundRect(c.x + 1, cardY + 1, cardW - 2, 5, [11, 11, 0, 0]); ctx.fill();
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.font = '800 13px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
          ctx.fillText(c.title, c.x + 16, cardY + 16, cardW - 32);
          ctx.font = '500 11.5px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
          let ty = cardY + 46;
          c.lines.forEach((ln) => {
            ty = drawWrappedText(ctx, ln, c.x + 16, ty, cardW - 32, 17, 3) + 10;
          });
          ctx.restore();
        });
        return;
      }

      /* ---------- EKRAN 1: TARİHİ DENEY TEZGÂHI (TAM BOY, FİZİKSEL DOĞRULUK) ---------- */
      lab.drawStudioBay({ mode: sIdx === 0 || sIdx === 4 || sIdx === 5 ? 'optics' : 'mechanics' });

      // Helper: clean docked scientist badge (top-right inside body, zero overlap)
      const drawScientistBadge = () => {
        const bw = 186, bh = 54;
        const bx = body.x + body.w - bw - 12;
        const by = body.y + 12;
        ctx.save();
        ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
        ctx.strokeStyle = sc.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 11); ctx.fill(); ctx.stroke();
        if (sc.portrait) {
          const portImg = getLabPhoto(sc.portrait, lab);
          if (portImg) {
            drawLabPhoto(ctx, portImg, bx + 7, by + 7, 40, 40, {
              fit: 'cover', radius: 20, borderColor: sc.accent, borderWidth: 1.8, shadow: false
            });
          }
        }
        const tx = sc.portrait ? bx + 55 : bx + 12;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.font = '800 11.5px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.fillText(sc.name, tx, by + 19, bw - (tx - bx) - 8);
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillStyle = dark ? sc.accent : '#334155';
        ctx.fillText(sc.era, tx, by + 37, bw - (tx - bx) - 8);
        ctx.restore();
      };

      if (sIdx === 0) {
        // === İBNÜ'L-HEYSEM: KARANLIK ODA (CAMERA OBSCURA) — FİZİKSEL IŞIN & GERÇEK TERS MUM GÖRÜNTÜSÜ ===
        const d = clamp(Number(st.screenCm) || 28, 10, 50);

        ctx.save();
        // Clean studio optical room frame filling 100% of body
        const roomG = ctx.createLinearGradient(body.x, body.y, body.x + body.w, body.y);
        roomG.addColorStop(0, '#1e293b');
        roomG.addColorStop(0.36, '#131d2e');
        roomG.addColorStop(1, '#090e18');
        ctx.fillStyle = roomG;
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(body.x, body.y, body.w, body.h, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(body.x + 1, body.y + 1, body.w - 2, body.h - 2, 13); ctx.clip();

        // Wooden optical laboratory table along bottom
        const benchY = body.y + body.h * 0.84;
        const tblG = ctx.createLinearGradient(body.x, benchY, body.x, body.y + body.h);
        tblG.addColorStop(0, '#4a3222');
        tblG.addColorStop(1, '#261810');
        ctx.fillStyle = tblG;
        ctx.fillRect(body.x, benchY, body.w, body.y + body.h - benchY);
        ctx.fillStyle = '#785238';
        ctx.fillRect(body.x, benchY, body.w, 3);

        // Exact optical axis geometry
        const pinX = body.x + body.w * 0.37;
        const boxRight = body.x + body.w * 0.92;
        const boxTop = body.y + body.h * 0.14;
        const boxBot = benchY;
        const pinY = (boxTop + boxBot) * 0.50;

        // Object (tall realistic brass candlestick + teardrop flame) on left exterior
        const objX = body.x + body.w * 0.14;
        const candleH = Math.min(body.h * 0.30, 112);
        const flameTipY = pinY - candleH * 0.56;
        const candleBaseY = pinY + candleH * 0.44;
        const candleTopY = flameTipY + 26;

        // Brass candle holder
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.roundRect(objX - 18, candleBaseY, 36, 9, 4);
        ctx.roundRect(objX - 6, candleBaseY + 8, 12, benchY - (candleBaseY + 8), 2);
        ctx.roundRect(objX - 24, benchY - 8, 48, 8, 4);
        ctx.fill();
        // Ivory wax body
        const waxG = ctx.createLinearGradient(objX - 9, candleTopY, objX + 9, candleTopY);
        waxG.addColorStop(0, '#f8fafc');
        waxG.addColorStop(0.6, '#e2e8f0');
        waxG.addColorStop(1, '#94a3b8');
        ctx.fillStyle = waxG;
        ctx.beginPath(); ctx.roundRect(objX - 9, candleTopY, 18, candleBaseY - candleTopY, 3); ctx.fill();
        // Wick + multi-layered glowing teardrop flame
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(objX, candleTopY); ctx.lineTo(objX, candleTopY - 5); ctx.stroke();
        const flSway = Math.sin(t * 7) * 1.5;
        const flAura = ctx.createRadialGradient(objX, flameTipY + 12, 2, objX, flameTipY + 12, 34);
        flAura.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
        flAura.addColorStop(0.5, 'rgba(245, 158, 11, 0.25)');
        flAura.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = flAura;
        ctx.beginPath(); ctx.arc(objX, flameTipY + 12, 34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(objX + flSway, flameTipY);
        ctx.quadraticCurveTo(objX + 10, flameTipY + 15, objX, candleTopY - 3);
        ctx.quadraticCurveTo(objX - 10, flameTipY + 15, objX + flSway, flameTipY);
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.moveTo(objX + flSway * 0.5, flameTipY + 6);
        ctx.quadraticCurveTo(objX + 5, flameTipY + 16, objX, candleTopY - 4);
        ctx.quadraticCurveTo(objX - 5, flameTipY + 16, objX + flSway * 0.5, flameTipY + 6);
        ctx.fill();

        // Solid dark walnut Camera Obscura cutaway chamber
        ctx.fillStyle = '#050810';
        ctx.fillRect(pinX, boxTop, boxRight - pinX, boxBot - boxTop);
        // Top, bottom & right mahogany timber walls
        ctx.fillStyle = '#5c3317';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.6;
        ctx.fillRect(pinX - 6, boxTop - 10, boxRight - pinX + 16, 12);
        ctx.strokeRect(pinX - 6, boxTop - 10, boxRight - pinX + 16, 12);
        ctx.fillRect(boxRight, boxTop - 10, 10, boxBot - boxTop + 10);
        // Front wall with open brass pinhole aperture!
        const holeHalf = 5;
        ctx.fillStyle = '#5c3317';
        ctx.fillRect(pinX - 6, boxTop, 12, (pinY - holeHalf) - boxTop);
        ctx.fillRect(pinX - 6, pinY + holeHalf, 12, boxBot - (pinY + holeHalf));
        // Brass aperture plate rings
        ctx.fillStyle = '#d97706';
        ctx.fillRect(pinX - 7, pinY - holeHalf - 9, 14, 9);
        ctx.fillRect(pinX - 7, pinY + holeHalf, 14, 9);

        // Movable frosted-glass projection screen on brass rail inside darkroom
        const scrMinX = pinX + (pinX - objX) / 3;
        const scrMaxX = pinX + (pinX - objX) * 5 / 3;
        const scrX = lerp(scrMinX, scrMaxX, (d - 10) / 40);
        // Brass rail
        ctx.fillStyle = '#92400e';
        ctx.fillRect(pinX + 8, boxBot - 8, boxRight - pinX - 16, 5);
        // Frosted screen panel
        ctx.fillStyle = 'rgba(241, 245, 249, 0.14)';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(scrX, boxTop + 14);
        ctx.lineTo(scrX, boxBot - 12);
        ctx.stroke();

        // EXACT straight-line ray geometry through pinhole (pinX, pinY) -> physically inverted image!
        const dObj = Math.max(10, pinX - objX);
        const dImg = Math.max(10, scrX - pinX);
        const mag = dImg / dObj;
        const imgFlameTipY = clamp(pinY + (pinY - flameTipY) * mag, boxTop + 18, boxBot - 16);
        const imgCandleBaseY = clamp(pinY + (pinY - candleBaseY) * mag, boxTop + 18, boxBot - 16);
        const imgCandleTopY = clamp(pinY + (pinY - candleTopY) * mag, boxTop + 18, boxBot - 16);

        // Ray 1 (golden amber): Flame tip -> pinhole -> lower inverted flame tip on screen
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(objX, flameTipY);
        ctx.lineTo(pinX, pinY);
        ctx.lineTo(scrX, imgFlameTipY);
        ctx.stroke();

        // Ray 2 (cyan): Candle base -> pinhole -> upper inverted candle base on screen
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(objX, candleBaseY);
        ctx.lineTo(pinX, pinY);
        ctx.lineTo(scrX, imgCandleBaseY);
        ctx.stroke();

        // Actual inverted glowing candle image projected onto the frosted screen!
        const imgW = clamp(12 * mag, 6, 18);
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.beginPath();
        ctx.roundRect(scrX + 4, imgCandleBaseY, imgW, Math.max(4, imgCandleTopY - imgCandleBaseY), 2);
        ctx.fill();
        // Inverted teardrop flame pointing DOWNWARD
        const invFx = scrX + 4 + imgW * 0.5;
        ctx.fillStyle = 'rgba(245, 158, 11, 0.90)';
        ctx.beginPath();
        ctx.moveTo(invFx, imgFlameTipY);
        ctx.quadraticCurveTo(invFx + imgW * 0.55, (imgFlameTipY + imgCandleTopY) * 0.5, invFx, imgCandleTopY);
        ctx.quadraticCurveTo(invFx - imgW * 0.55, (imgFlameTipY + imgCandleTopY) * 0.5, invFx, imgFlameTipY);
        ctx.fill();

        // Crisp labels strictly placed outside rays
        ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fde68a';
        ctx.fillText('Işık Kaynağı', objX, benchY + 10);
        ctx.fillStyle = '#f59e0b';
        ctx.fillText('İğne Deliği', pinX, benchY + 10);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText(`Ters Görüntü (${fmt(d, 0)} cm)`, scrX, benchY + 10);
        ctx.restore();

        const wScr = lab.toWorld(scrX, pinY);
        lab.registerHandle('ibn_scr', wScr.x, wScr.y, (wx) => {
          const sx = lab.toScreen(wx, 0).x;
          const nd = clamp(10 + ((sx - scrMinX) / Math.max(10, scrMaxX - scrMinX)) * 40, 10, 50);
          st.screenCm = Math.round(nd / 2) * 2;
          st.syncUI?.();
        }, { color: PALETTE.amber, radius: 20, hint: 'Perdeyi Sürükle' });

        drawScientistBadge();
      } else if (sIdx === 1) {
        // === HÂZİNÎ (1121 · MÎZÂNÜ'L-HİKME): HİDROSTATİK HİKMET TERAZİSİ ===
        const gPct = clamp(Number(st.goldPct) ?? 70, 0, 100);
        const rho = 1 / ((gPct / 100) / 19.32 + (1 - gPct / 100) / 10.49);
        const mAir = 100;
        const volCm3 = mAir / rho;
        const mWater = mAir - volCm3;
        const tilt = ((rho - 14.5) / 5.5) * 0.14;

        ctx.save();
        // Warm Seljuk Merv laboratory workshop interior
        const bg = ctx.createLinearGradient(body.x, body.y, body.x, body.y + body.h);
        bg.addColorStop(0, '#131b2b');
        bg.addColorStop(0.70, '#0d1523');
        bg.addColorStop(1, '#080e18');
        ctx.fillStyle = bg;
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.48)';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(body.x, body.y, body.w, body.h, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(body.x + 1, body.y + 1, body.w - 2, body.h - 2, 13); ctx.clip();

        // Subtle Seljuk geometric arch backdrop
        ctx.strokeStyle = 'rgba(234, 179, 8, 0.08)';
        ctx.lineWidth = 1.4;
        for (let a = 0; a < 3; a++) {
          const ax = body.x + body.w * (0.20 + a * 0.30);
          ctx.beginPath();
          ctx.arc(ax, body.y + body.h * 0.38, body.w * 0.11, Math.PI, 0);
          ctx.lineTo(ax + body.w * 0.11, body.y + body.h * 0.80);
          ctx.moveTo(ax - body.w * 0.11, body.y + body.h * 0.38);
          ctx.lineTo(ax - body.w * 0.11, body.y + body.h * 0.80);
          ctx.stroke();
        }

        // Heavy walnut laboratory table
        const benchY = body.y + body.h * 0.80;
        const woodG = ctx.createLinearGradient(body.x, benchY, body.x, body.y + body.h);
        woodG.addColorStop(0, '#5c3820');
        woodG.addColorStop(0.25, '#3f2414');
        woodG.addColorStop(1, '#22120a');
        ctx.fillStyle = woodG;
        ctx.fillRect(body.x, benchY, body.w, body.y + body.h - benchY);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.fillRect(body.x, benchY, body.w, 2.5);

        // Ornate brass central balance pillar (Mîzân sütunu)
        const pivX = body.x + body.w * 0.44;
        const pivY = body.y + body.h * 0.27;
        const brassG = ctx.createLinearGradient(pivX - 16, pivY, pivX + 16, benchY);
        brassG.addColorStop(0, '#fde68a');
        brassG.addColorStop(0.45, '#d97706');
        brassG.addColorStop(1, '#78350f');
        ctx.fillStyle = brassG;
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(pivX - 42, benchY - 14, 84, 14, 4); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(pivX - 24, benchY - 26, 48, 12, 3); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pivX - 10, benchY - 26);
        ctx.lineTo(pivX - 6, pivY + 12);
        ctx.lineTo(pivX + 6, pivY + 12);
        ctx.lineTo(pivX + 10, benchY - 26);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(pivX, pivY, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Equilibrium indicator needle (Dil) & graduated arc
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pivX, pivY);
        ctx.lineTo(pivX + Math.sin(tilt) * 44, pivY - 38 * Math.cos(tilt));
        ctx.stroke();
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pivX, pivY, 40, -Math.PI * 0.72, -Math.PI * 0.28);
        ctx.stroke();

        // Graduated brass balance beam
        const halfSpan = Math.min(body.w * 0.26, 178);
        const lx = pivX - Math.cos(tilt) * halfSpan;
        const ly = pivY - Math.sin(tilt) * halfSpan;
        const rx = pivX + Math.cos(tilt) * halfSpan;
        const ry = pivY + Math.sin(tilt) * halfSpan;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(rx, ry); ctx.stroke();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lx + 6, ly - 1.5); ctx.lineTo(rx - 6, ry - 1.5); ctx.stroke();
        ctx.restore();
        for (let k = -4; k <= 4; k++) {
          if (k === 0) continue;
          const u = 0.5 + k * 0.1;
          const tx = lerp(lx, rx, u), ty = lerp(ly, ry, u);
          ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(tx, ty - 4); ctx.lineTo(tx, ty + 4); ctx.stroke();
        }

        // Left brass weighing pan with calibrated standard weights (100 g)
        const panLY = ly + Math.min(body.h * 0.34, 118);
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lx, ly); ctx.lineTo(lx - 30, panLY);
        ctx.moveTo(lx, ly); ctx.lineTo(lx + 30, panLY);
        ctx.moveTo(lx, ly); ctx.lineTo(lx, panLY);
        ctx.stroke();
        ctx.fillStyle = brassG;
        ctx.beginPath();
        ctx.ellipse(lx, panLY + 3, 36, 9, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(lx - 20, panLY - 19, 20, 20, 3); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(lx + 3, panLY - 13, 15, 14, 3); ctx.fill(); ctx.stroke();
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#e2e8f0'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('Hava Dengesi: 100 g', lx, panLY + 16);

        // Right borosilicate glass hydrostatic water vessel
        const vesW = Math.min(body.w * 0.22, 146);
        const vesH = Math.min(body.h * 0.44, 162);
        const vesX = rx - vesW * 0.5;
        const vesY = benchY - vesH;
        const waterFill = clamp(0.62 + (volCm3 - 5.1) * 0.025, 0.58, 0.84);
        drawGlassVessel(ctx, vesX, vesY, vesW, vesH, {
          fillFrac: waterFill,
          fluidColor: 'rgba(14, 165, 233, 0.38)',
          fluidTopColor: 'rgba(56, 189, 248, 0.78)',
          t, waveAmp: 1.8, bubbles: 4, ticks: 5, label: 'Saf Su (1.0 g/cm³)', dark: true
        });

        // Fine suspension wire & submerged Gold–Silver alloy ingot
        const ingotY = vesY + vesH * 0.58;
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx, ingotY - 16); ctx.stroke();

        const ingotR = clamp(14 + (volCm3 - 5.18) * 1.4, 14, 24);
        const goldMix = gPct / 100;
        const iG = ctx.createRadialGradient(rx - ingotR * 0.3, ingotY - ingotR * 0.3, 2, rx, ingotY, ingotR * 1.2);
        iG.addColorStop(0, goldMix > 0.5 ? '#fef08a' : '#f8fafc');
        iG.addColorStop(0.55, goldMix > 0.65 ? '#f59e0b' : (goldMix > 0.3 ? '#d4b46a' : '#94a3b8'));
        iG.addColorStop(1, goldMix > 0.5 ? '#92400e' : '#475569');
        ctx.fillStyle = iG;
        ctx.strokeStyle = goldMix > 0.5 ? '#fde68a' : '#e2e8f0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(rx - ingotR, ingotY - ingotR * 0.78, ingotR * 2, ingotR * 1.56, 6);
        ctx.fill(); ctx.stroke();
        ctx.font = '800 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`%${gPct} Au`, rx, ingotY);

        // Buoyancy (F_k upward) vector next to submerged ingot
        const fkLen = clamp(volCm3 * 4.4, 22, 48);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(rx + ingotR + 12, ingotY + 6); ctx.lineTo(rx + ingotR + 12, ingotY + 6 - fkLen); ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(rx + ingotR + 12, ingotY + 6 - fkLen - 7);
        ctx.lineTo(rx + ingotR + 7, ingotY + 6 - fkLen + 2);
        ctx.lineTo(rx + ingotR + 17, ingotY + 6 - fkLen + 2);
        ctx.closePath(); ctx.fill();
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left'; ctx.fillText('F_k', rx + ingotR + 20, ingotY + 6 - fkLen * 0.5);

        // Top-right precision readout card
        const cardW = Math.min(body.w * 0.27, 198);
        const cardX = body.x + body.w - cardW - 14;
        const cardY = body.y + 74;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.45)';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(cardX, cardY, cardW, 74, 10); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.font = '800 10px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = '#22d3ee';
        ctx.fillText('HİDROSTATİK SAFLIK ÖLÇÜMÜ', cardX + 10, cardY + 9);
        ctx.font = '600 10.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`Özkütle (ρ): ${fmt(rho, 2)} g/cm³`, cardX + 10, cardY + 28);
        ctx.fillStyle = '#fde68a';
        ctx.fillText(`Sudaki Tartım: ${fmt(mWater, 1)} g`, cardX + 10, cardY + 46);
        ctx.restore();

        const wIngot = lab.toWorld(rx, ingotY);
        lab.registerScrubHandle('hazini_gold', wIngot.x, wIngot.y, (dx, _dy, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : gPct;
          st.goldPct = clamp(Math.round((base + dx * 0.5) / 5) * 5, 0, 100);
          st.syncUI?.();
        }, { color: PALETTE.amber, radius: 24, axis: 'x', hint: '⇄ Altın Oranı (%)', getValue: () => gPct });
        drawScientistBadge();
      } else if (sIdx === 2) {
        // === EL-CEZERÎ (1206 · KİTÂB-ÜL HİYEL): SU ÇARKLI KRANK–BİYEL PİSTONLU POMPA ===
        const flow = clamp(Number(st.flowPct) || 65, 20, 100);
        const pFrac = (flow - 20) / 80;
        const ang = t * (8 + flow * 0.48) * Math.PI / 30;

        ctx.save();
        // Warm Artuklu stone workshop & aqueduct interior
        const bg = ctx.createLinearGradient(body.x, body.y, body.x, body.y + body.h);
        bg.addColorStop(0, '#1c1814');
        bg.addColorStop(0.65, '#14110f');
        bg.addColorStop(1, '#0c0a09');
        ctx.fillStyle = bg;
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(body.x, body.y, body.w, body.h, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(body.x + 1, body.y + 1, body.w - 2, body.h - 2, 13); ctx.clip();

        // Subtle dressed-stone masonry arches in background
        ctx.strokeStyle = 'rgba(214, 190, 152, 0.08)';
        ctx.lineWidth = 1.4;
        for (let a = 0; a < 3; a++) {
          const ax = body.x + body.w * (0.20 + a * 0.30);
          ctx.beginPath();
          ctx.arc(ax, body.y + body.h * 0.42, body.w * 0.12, Math.PI, 0);
          ctx.lineTo(ax + body.w * 0.12, body.y + body.h * 0.78);
          ctx.moveTo(ax - body.w * 0.12, body.y + body.h * 0.42);
          ctx.lineTo(ax - body.w * 0.12, body.y + body.h * 0.78);
          ctx.stroke();
        }

        const floorY = body.y + body.h * 0.78;
        const waterY = body.y + body.h * 0.84;

        // Stone river cistern & flowing Tigris water basin along bottom
        ctx.fillStyle = '#29221c';
        ctx.fillRect(body.x, floorY, body.w, body.y + body.h - floorY);
        ctx.fillStyle = '#44382e';
        ctx.fillRect(body.x, floorY, body.w, 4);
        const basinG = ctx.createLinearGradient(body.x, waterY, body.x, body.y + body.h);
        basinG.addColorStop(0, 'rgba(14, 165, 233, 0.55)');
        basinG.addColorStop(1, 'rgba(7, 89, 133, 0.85)');
        ctx.fillStyle = basinG;
        ctx.fillRect(body.x + 12, waterY, body.w - 24, body.y + body.h - waterY - 8);
        // Animated water surface ripples
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const ux = body.x + 14 + (i / 48) * (body.w - 28);
          const uy = waterY + Math.sin(i * 0.8 - t * (4 + pFrac * 6)) * 2.2;
          if (i === 0) ctx.moveTo(ux, uy); else ctx.lineTo(ux, uy);
        }
        ctx.stroke();

        // Geometry anchors (strictly proportional inside body)
        const wheelCx = body.x + body.w * 0.30;
        const wheelCy = body.y + body.h * 0.54;
        const wheelR = Math.min(body.h * 0.24, body.w * 0.125);
        const chuteEndX = wheelCx - wheelR * 0.55;
        const chuteY = wheelCy - wheelR - 22;

        // Upper Left Carved Stone Aqueduct Water Chute
        ctx.fillStyle = '#57483b';
        ctx.strokeStyle = '#8c7560';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(body.x, chuteY - 12);
        ctx.lineTo(chuteEndX, chuteY);
        ctx.lineTo(chuteEndX, chuteY + 14);
        ctx.lineTo(body.x, chuteY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Animated foaming turquoise waterfall stream driving the paddles
        const streamW = 7 + pFrac * 10;
        const wfG = ctx.createLinearGradient(chuteEndX, chuteY, wheelCx - wheelR * 0.3, wheelCy);
        wfG.addColorStop(0, 'rgba(125, 211, 252, 0.92)');
        wfG.addColorStop(1, 'rgba(14, 165, 233, 0.65)');
        ctx.strokeStyle = wfG;
        ctx.lineWidth = streamW;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(body.x + 6, chuteY - 4);
        ctx.lineTo(chuteEndX - 2, chuteY + 4);
        ctx.quadraticCurveTo(chuteEndX + 18, chuteY + 12, wheelCx - wheelR * 0.42, wheelCy - wheelR * 0.30);
        ctx.stroke();
        // Foam droplets & splash mist hitting the wheel paddles
        for (let d = 0; d < 7; d++) {
          const u = ((t * (1.8 + pFrac * 2.2) + d / 7) % 1);
          const dx = lerp(chuteEndX, wheelCx - wheelR * 0.35, u) + Math.sin(d * 3 + t * 12) * 5;
          const dy = lerp(chuteY + 6, wheelCy - wheelR * 0.18, u * u);
          ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
          ctx.beginPath(); ctx.arc(dx, dy, 2.2 + (1 - u) * 1.5, 0, Math.PI * 2); ctx.fill();
        }

        // Timber A-Frame Support Trestle under the Waterwheel
        ctx.strokeStyle = '#6b4226';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(wheelCx - wheelR * 0.68, floorY);
        ctx.lineTo(wheelCx, wheelCy);
        ctx.lineTo(wheelCx + wheelR * 0.68, floorY);
        ctx.stroke();

        // Heavy Oak & Bronze-Banded Waterwheel (12 cupped paddles)
        ctx.save();
        ctx.translate(wheelCx, wheelCy);
        ctx.rotate(ang);
        // 12 cupped oak paddles
        for (let b = 0; b < 12; b++) {
          const a = (b * Math.PI * 2) / 12;
          ctx.save();
          ctx.rotate(a);
          // Oak spoke
          ctx.strokeStyle = '#784421';
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wheelR + 14, 0); ctx.stroke();
          // Cupped paddle blade
          ctx.fillStyle = '#a16207';
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.roundRect(wheelR - 2, -6, 18, 12, 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        // Double wooden rim with bronze iron hoop
        ctx.strokeStyle = '#5c3317';
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.arc(0, 0, wheelR * 0.86, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, wheelR * 0.92, 0, Math.PI * 2); ctx.stroke();
        // Forged brass central hub
        const hubG = ctx.createRadialGradient(-3, -3, 2, 0, 0, 16);
        hubG.addColorStop(0, '#fde68a'); hubG.addColorStop(0.6, '#b45309'); hubG.addColorStop(1, '#451a03');
        ctx.fillStyle = hubG;
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // EXACT KINEMATIC CRANK–SLIDER MECHANISM (Krank–Biyel)
        const crankR = wheelR * 0.52;
        const rodLen = body.w * 0.25;
        const crankPx = wheelCx + Math.cos(ang) * crankR;
        const crankPy = wheelCy + Math.sin(ang) * crankR;
        const pistX = wheelCx + Math.cos(ang) * crankR + Math.sqrt(Math.max(100, rodLen * rodLen - Math.pow(Math.sin(ang) * crankR, 2)));
        const pistY = wheelCy;
        const strokeMinX = wheelCx + rodLen - crankR;
        const strokeMaxX = wheelCx + rodLen + crankR;

        // Cutaway Riveted Copper Hydraulic Cylinder & Valves (right side)
        const cylX0 = strokeMinX - 24;
        const cylW = (strokeMaxX - strokeMinX) + 86;
        const cylH = Math.min(body.h * 0.24, 82);
        const cylY0 = pistY - cylH * 0.5;
        const cylEndX = cylX0 + cylW;

        // Lower Suction Intake Pipe dipping into stone river cistern
        const pipeX = cylEndX - 26;
        ctx.fillStyle = '#92400e';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.fillRect(pipeX - 10, cylY0 + cylH, 20, waterY - (cylY0 + cylH) + 18);
        ctx.strokeRect(pipeX - 10, cylY0 + cylH, 20, waterY - (cylY0 + cylH) + 18);

        // Upper Pressurized Brass Delivery Riser Pipe & Elevated Aqueduct Discharge
        const riserTopY = body.y + body.h * 0.20;
        ctx.fillStyle = '#92400e';
        ctx.strokeStyle = '#fbbf24';
        ctx.fillRect(pipeX - 9, riserTopY, 18, cylY0 - riserTopY);
        ctx.strokeRect(pipeX - 9, riserTopY, 18, cylY0 - riserTopY);

        // Animated pressurized water flow inside suction / chamber / riser
        const isCompressing = Math.sin(ang) < 0; // moving right = pushing water up!
        const chamberWaterX = pistX + 14;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.fillRect(chamberWaterX, cylY0 + 6, Math.max(0, cylEndX - 6 - chamberWaterX), cylH - 12);
        // Water inside suction or riser pipe
        ctx.fillStyle = isCompressing ? 'rgba(56, 189, 248, 0.78)' : 'rgba(56, 189, 248, 0.35)';
        ctx.fillRect(pipeX - 6, riserTopY + 4, 12, cylY0 - riserTopY - 4);
        ctx.fillStyle = !isCompressing ? 'rgba(56, 189, 248, 0.78)' : 'rgba(56, 189, 248, 0.35)';
        ctx.fillRect(pipeX - 7, cylY0 + cylH, 14, waterY - (cylY0 + cylH) + 12);

        // Discharging water jet out of upper brass spout into elevated stone trough
        const jetLen = 28 + pFrac * 24 + (isCompressing ? 12 : 0);
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.88)';
        ctx.lineWidth = isCompressing ? 7 : 4;
        ctx.beginPath();
        ctx.moveTo(pipeX + 8, riserTopY + 8);
        ctx.quadraticCurveTo(pipeX + 8 + jetLen * 0.65, riserTopY + 6, pipeX + 8 + jetLen, riserTopY + 34);
        ctx.stroke();

        // Copper Cylinder Casing with Brass Rivets & Glass Inspection Cutaway
        const cylG = ctx.createLinearGradient(cylX0, cylY0, cylX0, cylY0 + cylH);
        cylG.addColorStop(0, 'rgba(180, 83, 9, 0.78)');
        cylG.addColorStop(0.5, 'rgba(15, 23, 42, 0.45)');
        cylG.addColorStop(1, 'rgba(120, 53, 15, 0.85)');
        ctx.fillStyle = cylG;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(cylX0, cylY0, cylW, cylH, 8); ctx.fill(); ctx.stroke();
        // Check valves (emme & basma valfi indicators)
        ctx.fillStyle = !isCompressing ? '#34d399' : '#ef4444';
        ctx.beginPath(); ctx.arc(pipeX, cylY0 + cylH, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isCompressing ? '#34d399' : '#ef4444';
        ctx.beginPath(); ctx.arc(pipeX, cylY0, 5, 0, Math.PI * 2); ctx.fill();

        // Sliding Bronze Piston Head with Dual Leather Seal Rings
        const pHeadG = ctx.createLinearGradient(pistX - 14, cylY0 + 6, pistX + 14, cylY0 + cylH - 6);
        pHeadG.addColorStop(0, '#fde68a'); pHeadG.addColorStop(0.5, '#d97706'); pHeadG.addColorStop(1, '#78350f');
        ctx.fillStyle = pHeadG;
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(pistX - 14, cylY0 + 6, 28, cylH - 12, 4); ctx.fill(); ctx.stroke();
        // Dual dark leather gasket rings
        ctx.fillStyle = '#3f2212';
        ctx.fillRect(pistX - 8, cylY0 + 6, 4, cylH - 12);
        ctx.fillRect(pistX + 4, cylY0 + 6, 4, cylH - 12);

        // Forged Brass Connecting Rod (Biyel Kolu) joining Crankpin -> Piston Pin
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 8;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(crankPx, crankPy); ctx.lineTo(pistX, pistY); ctx.stroke();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(crankPx, crankPy); ctx.lineTo(pistX, pistY); ctx.stroke();
        ctx.shadowBlur = 0;

        // Brass pivot bearings on crankpin & wristpin
        [[crankPx, crankPy], [pistX, pistY]].forEach(([bx, by]) => {
          ctx.fillStyle = '#fbbf24';
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#1e293b';
          ctx.beginPath(); ctx.arc(bx, by, 2.5, 0, Math.PI * 2); ctx.fill();
        });

        // Crisp engineering callouts (non-overlapping)
        ctx.font = '700 10px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillStyle = '#bae6fd';
        ctx.fillText('Su Kanalı', body.x + (chuteEndX - body.x) * 0.52, chuteY - 14);
        ctx.fillStyle = '#fde68a';
        ctx.fillText('Su Çarkı (Dönme)', wheelCx, wheelCy - wheelR - 18);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText('Krank–Biyel', (crankPx + pistX) * 0.5, Math.min(crankPy, pistY) - 18);
        ctx.fillStyle = '#6ee7b7';
        ctx.fillText('Piston & Silindir (Doğrusal)', (cylX0 + cylEndX) * 0.5, cylY0 - 12);
        ctx.restore();

        drawScientistBadge();
      } else if (sIdx === 3) {
        // === GALİLEO GALİLEİ (1604 · PADOVA): ZİLLİ MEŞE EĞİK DÜZLEM & 1:3:5 TEK SAYILAR KURALI ===
        const deg = clamp(Number(st.rampDeg) || 20, 10, 45);
        const rad = deg2rad(deg);
        const a = (5 / 7) * 10 * Math.sin(rad);
        const lenM = 8;
        const tMax = Math.sqrt((2 * lenM) / Math.max(0.4, a));
        const tCycle = Math.min(t, tMax);
        const s = Math.min(lenM, 0.5 * a * tCycle * tCycle);
        const sFrac = s / lenM;
        const vNow = tCycle < tMax ? a * tCycle : 0;

        ctx.save();
        // Renaissance Padua wooden studio room
        const bg = ctx.createLinearGradient(body.x, body.y, body.x, body.y + body.h);
        bg.addColorStop(0, '#101929');
        bg.addColorStop(0.75, '#0b1320');
        bg.addColorStop(1, '#070c15');
        ctx.fillStyle = bg;
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.48)';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(body.x, body.y, body.w, body.h, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(body.x + 1, body.y + 1, body.w - 2, body.h - 2, 13); ctx.clip();

        // Subtle blueprint millimeter grid
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
        ctx.lineWidth = 1;
        for (let gx = body.x + 28; gx < body.x + body.w; gx += 28) {
          ctx.beginPath(); ctx.moveTo(gx, body.y); ctx.lineTo(gx, body.y + body.h); ctx.stroke();
        }

        // Heavy timber workbench floor
        const benchY = body.y + body.h * 0.82;
        const woodG = ctx.createLinearGradient(body.x, benchY, body.x, body.y + body.h);
        woodG.addColorStop(0, '#4e3422');
        woodG.addColorStop(1, '#26180f');
        ctx.fillStyle = woodG;
        ctx.fillRect(body.x, benchY, body.w, body.y + body.h - benchY);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.fillRect(body.x, benchY, body.w, 2.5);

        // Inclined oak ramp coordinates (anchored on right-bottom, rising to upper-left)
        const botX = body.x + body.w * 0.86;
        const botY = benchY - 6;
        const rampPx = Math.min(body.w * 0.68, (body.h * 0.62) / Math.max(0.28, Math.sin(rad)));
        const clampedRamp = Math.min(rampPx, body.w * 0.68);
        const topX = botX - clampedRamp * Math.cos(rad);
        const topY = botY - clampedRamp * Math.sin(rad);

        // Vertical wooden support post & brass angle protractor at bottom-right
        ctx.fillStyle = '#3f2818';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.4;
        ctx.fillRect(topX - 8, topY + 6, 16, benchY - topY - 6);
        ctx.strokeRect(topX - 8, topY + 6, 16, benchY - topY - 6);
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(botX, botY, 54, Math.PI, Math.PI + rad, false);
        ctx.stroke();
        ctx.fillStyle = 'rgba(59, 130, 246, 0.16)';
        ctx.beginPath();
        ctx.moveTo(botX, botY);
        ctx.arc(botX, botY, 54, Math.PI, Math.PI + rad, false);
        ctx.closePath(); ctx.fill();
        ctx.font = '800 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#93c5fd'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillText(`θ = ${deg}°`, botX - 62, botY - 14);

        // Carved oak inclined trough (Meşe oluk)
        const nx = Math.sin(rad), ny = -Math.cos(rad);
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 12;
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 16;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(topX, topY); ctx.lineTo(botX, botY); ctx.stroke();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(topX, topY); ctx.lineTo(botX, botY); ctx.stroke();
        ctx.restore();

        // 3 Hanging brass bells at exact 1/9, 4/9, 9/9 positions (equal time ticks t, 2t, 3t)
        const bells = [
          { frac: 1 / 9, tag: 't (1x)' },
          { frac: 4 / 9, tag: '2t (4x)' },
          { frac: 0.96, tag: '3t (9x)' }
        ];
        bells.forEach((bl) => {
          const bx = lerp(topX, botX, bl.frac) + nx * 24;
          const by = lerp(topY, botY, bl.frac) + ny * 24;
          const hit = Math.abs(sFrac - bl.frac) < 0.055;
          ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(bx - 10, by + 16); ctx.lineTo(bx - 10, by - 12); ctx.lineTo(bx + 10, by - 12); ctx.lineTo(bx + 10, by + 16); ctx.stroke();
          ctx.fillStyle = hit ? '#fef08a' : '#eab308';
          ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(bx, by - 2, hit ? 9.5 : 7.5, Math.PI, 0); ctx.lineTo(bx + 8, by + 5); ctx.lineTo(bx - 8, by + 5); ctx.closePath(); ctx.fill(); ctx.stroke();
          if (hit) {
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(bx, by - 2, 18, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.font = '700 9.5px "JetBrains Mono", monospace';
          ctx.fillStyle = hit ? '#fef08a' : '#cbd5e1';
          ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
          ctx.fillText(bl.tag, bx, by - 16);
        });

        // Rolling polished bronze sphere with specular reflection & velocity arrow
        const ballR = 12;
        const ballX = lerp(topX, botX, sFrac) + nx * (ballR + 5);
        const ballY = lerp(topY, botY, sFrac) + ny * (ballR + 5);
        const sphG = ctx.createRadialGradient(ballX - 4, ballY - 4, 1.5, ballX, ballY, ballR);
        sphG.addColorStop(0, '#fef3c7');
        sphG.addColorStop(0.5, '#f59e0b');
        sphG.addColorStop(1, '#78350f');
        ctx.fillStyle = sphG;
        ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(ballX, ballY, ballR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (vNow > 0.25) {
          const vLen = clamp(vNow * 11, 22, 74);
          const vx = Math.cos(rad) * vLen, vy = Math.sin(rad) * vLen;
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(ballX, ballY); ctx.lineTo(ballX + vx, ballY + vy); ctx.stroke();
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillStyle = '#38bdf8'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(`v = ${fmt(vNow, 1)} m/s`, ballX + vx + 6, ballY + vy - 8);
        }

        // Top-right 1 : 3 : 5 Galileo Odd-Numbers Law card
        const cardW = Math.min(body.w * 0.30, 215);
        const cardX = body.x + body.w - cardW - 14;
        const cardY = body.y + 74;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.45)';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(cardX, cardY, cardW, 74, 10); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.font = '800 10px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = '#60a5fa';
        ctx.fillText('EŞİT ZAMANDA ALINAN YOLLAR', cardX + 10, cardY + 9);
        ctx.font = '600 10.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`İvme (a): ${fmt(a, 2)} m/s²`, cardX + 10, cardY + 28);
        ctx.fillStyle = '#fde68a';
        ctx.fillText('Eşit sürede yollar: 1 : 3 : 5', cardX + 10, cardY + 46);
        ctx.restore();

        const wTop = lab.toWorld(topX, topY);
        lab.registerHandle('galileo_ramp', wTop.x, wTop.y, (_wx, wy) => {
          const pDrag = lab.toScreen(_wx, wy);
          const sinVal = clamp((botY - pDrag.y) / clampedRamp, 0.17, 0.71);
          const nd = clamp(Math.round((Math.asin(sinVal) * (180 / Math.PI)) / 5) * 5, 10, 45);
          if (nd !== st.rampDeg) { st.rampDeg = nd; st.phase = 0; st.finished = false; st.syncUI?.(); }
        }, { color: PALETTE.blue, radius: 18, hint: 'Eğimi Sürükle' });
        drawScientistBadge();
      } else if (sIdx === 4) {
        // === NEWTON: %100 FİZİKSEL SNELL YASASI İLE PRİZMA KIRILMASI & IŞIK TAYFI ===
        const apex = clamp(Number(st.prismDeg) || 45, 20, 60);
        const apexRad = deg2rad(apex);

        ctx.save();
        // Dark optical bench backdrop filling 100% of body
        const optG = ctx.createLinearGradient(body.x, body.y, body.x, body.y + body.h);
        optG.addColorStop(0, '#070f1e');
        optG.addColorStop(1, '#040812');
        ctx.fillStyle = optG;
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(body.x, body.y, body.w, body.h, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(body.x + 1, body.y + 1, body.w - 2, body.h - 2, 13); ctx.clip();

        // Isosceles glass prism geometry centered cleanly in body
        const cx = body.x + body.w * 0.45;
        const pH = Math.max(1, Math.min(body.h * 0.62, body.w * 0.36, 230));
        const pTopY = body.y + body.h * 0.16;
        const pBotY = pTopY + pH;
        const halfBase = pH * Math.tan(apexRad * 0.5);
        const Ax = cx, Ay = pTopY;
        const Bx = cx - halfBase, By = pBotY;
        const Cx = cx + halfBase, Cy = pBotY;

        const prism = prismSpectrum(apex);
        const n1x = -Math.cos(apexRad / 2), n1y = -Math.sin(apexRad / 2);
        const entryU = 0.44;
        const I1x = lerp(Ax, Bx, entryU);
        const I1y = lerp(Ay, By, entryU);
        const incAng = prism.incident;
        const d0x = Math.cos(incAng), d0y = Math.sin(incAng);
        const srcX = body.x + body.w * 0.08;
        const srcY = I1y - (I1x - srcX) * Math.tan(incAng);

        // Brushed-aluminum white light collimator housing on left
        ctx.save();
        ctx.translate(srcX, srcY);
        ctx.rotate(incAng);
        ctx.fillStyle = '#334155'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-24, -14, 48, 28, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 12;
        ctx.fillRect(22, -5, 5, 10);
        ctx.restore();

        // Draw crisp incoming white beam
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.moveTo(srcX + 24 * d0x, srcY + 24 * d0y); ctx.lineTo(I1x, I1y); ctx.stroke();
        ctx.shadowBlur = 0;

        // Draw shaded borosilicate glass prism body
        const prG = ctx.createLinearGradient(Bx, Ay, Cx, Cy);
        prG.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
        prG.addColorStop(0.5, 'rgba(224, 242, 254, 0.10)');
        prG.addColorStop(1, 'rgba(56, 189, 248, 0.22)');
        ctx.fillStyle = prG;
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(Ax, Ay); ctx.lineTo(Bx, By); ctx.lineTo(Cx, Cy); ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Faint dashed surface normal at entry point I1
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(I1x - n1x * 36, I1y - n1y * 36);
        ctx.lineTo(I1x + n1x * 36, I1y + n1y * 36);
        ctx.stroke();
        ctx.setLineDash([]);

        // White observation screen on right
        const scrX = cx + pH * 1.12;
        const scrTop = body.y + body.h * 0.16;
        const scrBot = body.y + body.h * 0.88;
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(scrX, scrTop, 10, scrBot - scrTop, 4); ctx.fill(); ctx.stroke();

        const spectrum = prism.rays;

        let firstHitY = null, lastHitY = null;
        spectrum.forEach((sp, idx) => {
          const I2 = { x: cx + pH * sp.x, y: pTopY + pH * sp.y };
          const dOut = { x: Math.cos(sp.out), y: Math.sin(sp.out) };

          // Internal refracted ray inside glass prism
          ctx.strokeStyle = sp.col;
          ctx.globalAlpha = 0.68;
          ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.moveTo(I1x, I1y); ctx.lineTo(I2.x, I2.y); ctx.stroke();
          ctx.globalAlpha = 1;

          // Exit ray to observation screen
          const tScr = (scrX - I2.x) / Math.max(0.05, dOut.x);
          const hitY = clamp(I2.y + dOut.y * tScr, scrTop + 4, scrBot - 4);
          if (idx === 0) firstHitY = hitY;
          if (idx === spectrum.length - 1) lastHitY = hitY;

          ctx.strokeStyle = sp.col;
          ctx.lineWidth = 3.0;
          ctx.beginPath(); ctx.moveTo(I2.x, I2.y); ctx.lineTo(scrX, hitY); ctx.stroke();

          // Glowing color patch on the screen
          ctx.fillStyle = sp.col;
          ctx.fillRect(scrX + 1, hitY - 4, 8, 8);
        });

        // Clean labels for white light, prism apex angle, Red (top) & Violet (bottom)
        ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText('Beyaz Işık', (srcX + I1x) * 0.5, Math.min(srcY, I1y) - 16);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText(`Tepe Açısı: ${apex}°`, cx, pBotY + 18);
        if (firstHitY !== null) {
          ctx.textAlign = 'right';
          ctx.fillStyle = '#f87171';
          ctx.fillText('Kırmızı (en az kırılan)', scrX - 10, firstHitY - 8);
        }
        if (lastHitY !== null) {
          ctx.textAlign = 'right';
          ctx.fillStyle = '#c084fc';
          ctx.fillText('Mor (en çok kırılan)', scrX - 10, lastHitY + 14);
        }
        ctx.restore();

        const wApex = lab.toWorld(Ax, Ay);
        lab.registerScrubHandle('newton_apex', wApex.x, wApex.y, (dx, _dy, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : apex;
          st.prismDeg = clamp(Math.round((base + dx * 0.35) / 5) * 5, 20, 60);
          st.syncUI?.();
        }, { color: PALETTE.violet, radius: 22, axis: 'x', hint: '⇄ Prizma Açısı (°)', getValue: () => apex });
        drawScientistBadge();
      } else {
        // === ALBERT EINSTEIN (1905): KUANTUM FOTOELEKTRİK KUVARS TÜP & MİKROAMPERMETRE ===
        const f13 = clamp(Number(st.lightFreq) || 74, 40, 100);
        const ePhoton = f13 * 0.04136;
        const workFn = 2.30;
        const eKin = Math.max(0, ePhoton - workFn);
        const emits = eKin > 0.001;
        const beamCol = f13 < 52 ? '#ef4444' : (f13 < 62 ? '#eab308' : (f13 < 72 ? '#22c55e' : (f13 < 84 ? '#3b82f6' : '#a855f7')));

        ctx.save();
        // Modern dark quantum optics lab
        const bg = ctx.createLinearGradient(body.x, body.y, body.x, body.y + body.h);
        bg.addColorStop(0, '#09101f');
        bg.addColorStop(1, '#040812');
        ctx.fillStyle = bg;
        ctx.strokeStyle = emits ? beamCol : 'rgba(239, 68, 68, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(body.x, body.y, body.w, body.h, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(body.x + 1, body.y + 1, body.w - 2, body.h - 2, 13); ctx.clip();

        // Optical bench floor
        const benchY = body.y + body.h * 0.82;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(body.x, benchY, body.w, body.y + body.h - benchY);
        ctx.fillStyle = '#475569';
        ctx.fillRect(body.x, benchY, body.w, 3);

        // Tunable monochromatic photon emitter (upper-left)
        const lasX = body.x + body.w * 0.14;
        const lasY = body.y + body.h * 0.24;
        const tubeX = body.x + body.w * 0.30;
        const tubeW = Math.min(body.w * 0.42, 300);
        const tubeH = Math.min(body.h * 0.40, 152);
        const tubeY = body.y + body.h * 0.30;
        const cathX = tubeX + tubeW * 0.18;
        const anodX = tubeX + tubeW * 0.84;
        const tubeCy = tubeY + tubeH * 0.5;

        // Incident oscillating photon wave-packets from laser to metal cathode
        ctx.save();
        ctx.strokeStyle = `${beamCol}55`;
        ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(lasX + 26, lasY + 12); ctx.lineTo(cathX, tubeCy); ctx.stroke();
        ctx.strokeStyle = beamCol;
        ctx.lineWidth = 2.6;
        const beamAng = Math.atan2(tubeCy - (lasY + 12), cathX - (lasX + 26));
        const bNx = -Math.sin(beamAng), bNy = Math.cos(beamAng);
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const u = i / 48;
          const bx = lerp(lasX + 26, cathX, u) + bNx * Math.sin(u * (f13 * 0.42) - t * 14) * 5;
          const by = lerp(lasY + 12, tubeCy, u) + bNy * Math.sin(u * (f13 * 0.42) - t * 14) * 5;
          if (i === 0) ctx.moveTo(bx, by); else ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.restore();

        // Laser housing body
        ctx.save();
        ctx.translate(lasX, lasY);
        ctx.rotate(beamAng);
        const lG = ctx.createLinearGradient(-34, -14, -34, 14);
        lG.addColorStop(0, '#64748b'); lG.addColorStop(0.5, '#334155'); lG.addColorStop(1, '#0f172a');
        ctx.fillStyle = lG; ctx.strokeStyle = beamCol; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-34, -13, 64, 26, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = beamCol;
        ctx.fillRect(26, -6, 6, 12);
        ctx.restore();

        // Evacuated borosilicate quartz vacuum tube with specular glass reflection
        const tG = ctx.createLinearGradient(tubeX, tubeY, tubeX, tubeY + tubeH);
        tG.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
        tG.addColorStop(0.25, 'rgba(15, 23, 42, 0.72)');
        tG.addColorStop(0.85, 'rgba(15, 23, 42, 0.85)');
        tG.addColorStop(1, 'rgba(125, 211, 252, 0.20)');
        ctx.fillStyle = tG;
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(tubeX, tubeY, tubeW, tubeH, tubeH * 0.46); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(tubeX + 46, tubeY + 10); ctx.lineTo(tubeX + tubeW - 46, tubeY + 10); ctx.stroke();

        // Curved Sodium/Potassium Cathode plate (left) & Collector Anode (right)
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cathX + 26, tubeCy, tubeH * 0.32, Math.PI * 0.72, Math.PI * 1.28);
        ctx.stroke();
        ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(anodX - 5, tubeCy - tubeH * 0.28, 10, tubeH * 0.56, 4); ctx.fill(); ctx.stroke();

        // Emitted photoelectrons (e⁻) accelerating across vacuum when E_photon > W_0
        if (emits) {
          const speed = 0.55 + eKin * 0.65;
          for (let k = 0; k < 8; k++) {
            const u = (t * speed + k / 8) % 1;
            const ex = lerp(cathX + 8, anodX - 8, u);
            const ey = tubeCy + Math.sin(k * 2.1) * (tubeH * 0.24) * (1 - u * 0.25);
            const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, 10);
            eg.addColorStop(0, '#ffffff');
            eg.addColorStop(0.45, '#38bdf8');
            eg.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = eg;
            ctx.beginPath(); ctx.arc(ex, ey, 10, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath(); ctx.arc(ex, ey, 3.6, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = '#f87171'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('E_foton < Eşik (2.30 eV) · Elektron Kopmaz', tubeX + tubeW * 0.52, tubeCy);
        }

        // External circuit wires down to live analog Microammeter (μA)
        const metX = body.x + body.w * 0.84;
        const metY = body.y + body.h * 0.54;
        const metR = Math.min(body.h * 0.19, 54);
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cathX - 6, tubeCy + tubeH * 0.24);
        ctx.lineTo(cathX - 6, benchY - 12);
        ctx.lineTo(metX, benchY - 12);
        ctx.lineTo(metX, metY + metR);
        ctx.moveTo(anodX + 5, tubeCy);
        ctx.lineTo(metX, tubeCy);
        ctx.lineTo(metX, metY - metR);
        ctx.stroke();

        // Analog Microammeter dial
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = emits ? '#34d399' : '#64748b'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(metX, metY, metR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(metX, metY, metR * 0.76, Math.PI * 0.82, Math.PI * 2.18); ctx.stroke();
        const needleAng = lerp(Math.PI * 0.85, Math.PI * 2.10, clamp(eKin / 1.9, 0, 1));
        ctx.strokeStyle = emits ? '#34d399' : '#ef4444'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(metX, metY);
        ctx.lineTo(metX + Math.cos(needleAng) * metR * 0.70, metY + Math.sin(needleAng) * metR * 0.70);
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0'; ctx.font = '800 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(emits ? `${fmt(eKin * 18, 0)} μA` : '0 μA', metX, metY + metR * 0.42);

        // Top-right Einstein equation readout card
        const cardW = Math.min(body.w * 0.28, 210);
        const cardX = body.x + body.w - cardW - 14;
        const cardY = body.y + 14;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = emits ? 'rgba(52, 211, 153, 0.5)' : 'rgba(239, 68, 68, 0.45)';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(cardX, cardY, cardW, 74, 10); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.font = '800 10px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = emits ? '#34d399' : '#f87171';
        ctx.fillText('FOTOELEKTRİK ETKİ (EINSTEIN)', cardX + 10, cardY + 9);
        ctx.font = '600 10.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`Foton Enerjisi: ${fmt(ePhoton, 2)} eV`, cardX + 10, cardY + 28);
        ctx.fillStyle = '#fde68a';
        ctx.fillText(`Elektron Enerjisi: ${fmt(eKin, 2)} eV`, cardX + 10, cardY + 46);
        ctx.restore();

        const wLas = lab.toWorld(lasX, lasY);
        lab.registerScrubHandle('ein_freq', wLas.x, wLas.y, (dx, _dy, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : f13;
          st.lightFreq = clamp(Math.round((base + dx * 0.4) / 2) * 2, 40, 100);
          st.syncUI?.();
        }, { color: beamCol, radius: 22, axis: 'x', hint: '⇄ Işık Frekansı', getValue: () => f13 });
        drawScientistBadge();
      }
    }
  },

  /* ==========================================================================
   * 3. FİZ.9.1.4 — 7 Bilimsel Araştırma Merkezi Görev Masası
   * ========================================================================== */
  {
    code: 'FİZ.9.1.4',
    outcomeCode: 'FİZ.9.1.4',
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    supports3D: false,
    title: 'Bilimsel Araştırma Merkezleri',
    skill: 'KB2.8 • Sorgulama',
    outcome: 'ASELSAN, TÜBİTAK, TENMAK, TUA, NASA, ESA ve CERN’deki fizik temelli mühendislik görevlerini, canlı ölçüm verilerini ve güvenilir kaynak doğrulamasını ayrı ayrı sorgulayabilme.',
    context: 'Görev kontrol masasında Türkiye’den ASELSAN, TÜBİTAK, TENMAK, TUA ile dünyadan NASA, ESA ve CERN merkezlerini ayrı ayrı yönet; ardından Kariyer & Kaynak Doğrulama sekmesinde güvenilir bilimsel veriyi ayır.',
    study(state, notes) {
      const mIdx = clamp(Math.round(Number(state.missionIdx) || 0), 0, MISSIONS_914.length - 1);
      const mis = MISSIONS_914[mIdx];
      const solved = state.solvedCards instanceof Set ? state.solvedCards : new Set();
      return {
        title: `Görev Masası · ${mis.short}`,
        capture: (state.activeScreen || 'control') === 'control' ? mis.short : null,
        nextScreen: notes.size < 2 ? 'control' : 'career',
        reading: (state.activeScreen || 'control') === 'control'
          ? `${mis.name} · ${mis.role}: ${mis.focus}`
          : CAREER_CARDS_914[clamp(Math.round(Number(state.cardIdx) || 0), 0, CAREER_CARDS_914.length - 1)].prompt,
        records: [...solved].map(i => `${CAREER_CARDS_914[i].center} · ${CAREER_CARDS_914[i].source}`),
        missing: notes.size < 2
          ? `Görev Kontrol Merkezi’nde en az 2 farklı araştırma merkezinden ölçüm ekle (${notes.size}/2).`
          : solved.size < 3
            ? `Kariyer & Kaynak Doğrulama sekmesinde en az 3 görev kartını çöz (${solved.size}/3).`
            : '',
        prompts: [
          'Seçtiğin araştırma merkezinde çalışan bir fizikçi veya mühendis günlük işinde hangi fizik ölçümünü kullanır?',
          'Bu kurumla ilgili bir haberi hangi resmî birincil kaynaktan doğrulardın?'
        ],
        review: 'Verdiğin kaynak önerisi kurumun kendi resmî yayınına veya hakemli bilimsel rapora mı dayanıyor?'
      };
    },
    screens: [
      { id: 'control', label: '1. Görev Kontrol Merkezi' },
      { id: 'career', label: '2. Kariyer & Kaynak Doğrulama' }
    ],
    steps: [
      'Görev İstasyonu menüsünden ASELSAN, TÜBİTAK, TENMAK, TUA, NASA, ESA veya CERN merkezini ayrı ayrı seç.',
      'Sağ paneldeki görev parametresini değiştirerek her merkeze özgü canlı telemetri grafiğini ve fizik alt dallarını incele.',
      '"2. Kariyer & Kaynak Doğrulama" sekmesine geçerek 7 kurumun her biri için meslek ve birincil kaynak kartlarını çöz.'
    ],
    misconception: 'Fizik araştırmalarının yalnızca akademik sınıflarda yapıldığı sanılır; oysa ASELSAN, TÜBİTAK, TENMAK, TUA, NASA, ESA ve CERN’de doğrudan uygulamalı fizik ve mühendislik ekipleri görev yapar.',
    boundary: 'Kapsam MEB TYMM’deki 7 güncel araştırma merkezidir (ASELSAN, TÜBİTAK, TENMAK, TUA, NASA, ESA, CERN). Radar yankısı, atom saati kararlılığı, radyasyon zırhlama, uydu yörüngesi, ışık gecikmesi ve çarpıştırıcı izleri 9. sınıf temsili telemetri modelidir.',
    sources: [
      { label: 'MEB TYMM · FİZ.9.1.4 Araştırma Merkezleri', url: MEB_U91_URL },
      { label: 'ASELSAN', url: 'https://www.aselsan.com' },
      { label: 'TÜBİTAK', url: 'https://www.tubitak.gov.tr' },
      { label: 'TENMAK', url: 'https://www.tenmak.gov.tr' },
      { label: 'TUA', url: 'https://tua.gov.tr' },
      { label: 'NASA', url: 'https://www.nasa.gov' },
      { label: 'ESA', url: 'https://www.esa.int' },
      { label: 'CERN', url: 'https://home.cern' }
    ],
    legend: [],
    controls: [
      {
        id: 'missionIdx',
        label: 'Araştırma Merkezi',
        type: 'select',
        default: 0,
        visibleWhen: (st) => (st.activeScreen || 'control') === 'control',
        options: MISSIONS_914.map((m, i) => ({ value: i, label: m.name }))
      },
      {
        id: 'radarKm',
        label: 'ASELSAN Radar Menzili',
        min: 50,
        max: 300,
        step: 10,
        default: 180,
        unit: 'km',
        visibleWhen: (st) => (st.activeScreen || 'control') === 'control' && Math.round(Number(st.missionIdx) || 0) === 0
      },
      {
        id: 'laserPower',
        label: 'TÜBİTAK UME Lazer Kilidi',
        min: 20,
        max: 100,
        step: 5,
        default: 75,
        unit: '%',
        visibleWhen: (st) => (st.activeScreen || 'control') === 'control' && Math.round(Number(st.missionIdx) || 0) === 1
      },
      {
        id: 'shieldMm',
        label: 'TENMAK Kurşun/Bor Zırh Kalınlığı',
        min: 0,
        max: 60,
        step: 5,
        default: 25,
        unit: 'mm',
        visibleWhen: (st) => (st.activeScreen || 'control') === 'control' && Math.round(Number(st.missionIdx) || 0) === 2
      },
      {
        id: 'orbitKm',
        label: 'TUA Uydu Yörünge Yüksekliği',
        min: 400,
        max: 3200,
        step: 100,
        default: 800,
        unit: 'km',
        visibleWhen: (st) => (st.activeScreen || 'control') === 'control' && Math.round(Number(st.missionIdx) || 0) === 3
      },
      {
        id: 'marsDistMkm',
        label: 'NASA Dünya–Mars Mesafesi',
        min: 55,
        max: 400,
        step: 5,
        default: 225,
        unit: 'M km',
        visibleWhen: (st) => (st.activeScreen || 'control') === 'control' && Math.round(Number(st.missionIdx) || 0) === 4
      },
      {
        id: 'galileoKm',
        label: 'ESA Galileo Uydu İrtifası',
        min: 2000,
        max: 24000,
        step: 1000,
        default: 23000,
        unit: 'km',
        visibleWhen: (st) => (st.activeScreen || 'control') === 'control' && Math.round(Number(st.missionIdx) || 0) === 5
      },
      {
        id: 'beamTeV',
        label: 'CERN Demet Enerjisi',
        min: 2,
        max: 14,
        step: 0.5,
        default: 9.0,
        unit: 'TeV',
        visibleWhen: (st) => (st.activeScreen || 'control') === 'control' && Math.round(Number(st.missionIdx) || 0) === 6
      },
      {
        id: 'cardIdx',
        label: 'Kariyer & Kaynak Kartı',
        type: 'select',
        default: 0,
        visibleWhen: (st) => st.activeScreen === 'career',
        options: CAREER_CARDS_914.map((c, i) => ({ value: i, label: `Kart ${i + 1} · ${c.center}` }))
      }
    ],
    presets: [
      { label: 'ASELSAN · 240 km Hava Radarı', values: { missionIdx: 0, radarKm: 240 } },
      { label: 'TÜBİTAK · UME Atom Saati', values: { missionIdx: 1, laserPower: 90 } },
      { label: 'TENMAK · 40 mm Radyasyon Zırhı', values: { missionIdx: 2, shieldMm: 40 } },
      { label: 'TUA · 600 km Yer Gözlem', values: { missionIdx: 3, orbitKm: 600 } },
      { label: 'NASA · Mars & JWST', values: { missionIdx: 4, marsDistMkm: 225 } },
      { label: 'ESA · 23.000 km Galileo', values: { missionIdx: 5, galileoKm: 23000 } },
      { label: 'CERN · 13.5 TeV Çarpışma', values: { missionIdx: 6, beamTeV: 13.5 } }
    ],
    probe: {
      question: 'Türkiye’nin enerji/radyasyon araştırmaları (TENMAK), metroloji standartları (TÜBİTAK) ve uzay görevleri (TUA) hakkında en güvenilir doğrulama yolu hangisidir?',
      options: [
        'Sosyal medyada en çok beğeni alan paylaşımlar',
        'Kurumların resmî (.gov.tr) yayınları ve hakemli bilimsel raporları',
        'Kaynağı belirtilmemiş forum mesajları',
        'Yalnızca tahmine dayalı blog yazıları'
      ],
      correct: 1,
      explanation: 'Bilimsel doğrulama birincil ve resmî kurum kaynakları (tenmak.gov.tr, tubitak.gov.tr, tua.gov.tr) ile hakemli bilimsel yayınlar üzerinden yapılır.'
    },
    init(st) {
      st.activeScreen = st.activeScreen || 'control';
      st.phase = 0;
      st.pickedOpt = -1;
      st.solvedCards = st.solvedCards instanceof Set ? st.solvedCards : new Set();
    },
    onControlChange(st, id) {
      if (id === 'cardIdx') st.pickedOpt = -1;
    },
    update(st, dt) {
      st.phase = (st.phase || 0) + dt;
    },
    measure(st) {
      const scr = st.activeScreen || 'control';
      const solved = st.solvedCards instanceof Set ? st.solvedCards : new Set();

      if (scr === 'career') {
        const cIdx = clamp(Math.round(Number(st.cardIdx) || 0), 0, CAREER_CARDS_914.length - 1);
        const card = CAREER_CARDS_914[cIdx];
        const ok = Math.round(Number(st.pickedOpt ?? -1)) === card.correct;
        return {
          metrics: [
            { label: 'Aktif Kurum', value: card.center, unit: '' },
            { label: 'Kart Durumu', value: ok ? 'Doğrulandı ✓' : 'Seçim bekleniyor', unit: '' },
            { label: 'Çözülen Kart', value: `${solved.size} / 7`, unit: '' },
            { label: 'Birincil Kaynak', value: ok ? card.source : 'Çözünce açılır', unit: '' }
          ],
          headers: ['Kurum', 'Durum', 'Çözülen'],
          row: [card.center, ok ? 'Doğrulandı' : 'Devam', `${solved.size}/7`],
          plot: {
            title: 'Kariyer & Kaynak Doğrulama İlerlemesi',
            xLabel: 'Görev Kartı No (1–7)',
            yLabel: 'Tamamlandı (0 / 1)',
            xMin: 1,
            xMax: 7,
            yMin: 0,
            yMax: 1.25,
            color: PALETTE.emerald,
            curveFn: (x) => (solved.has(clamp(Math.round(x) - 1, 0, 6)) ? 1 : 0),
            point: { x: cIdx + 1, y: solved.has(cIdx) ? 1 : 0 }
          }
        };
      }

      const mIdx = clamp(Math.round(Number(st.missionIdx) || 0), 0, MISSIONS_914.length - 1);
      if (mIdx === 0) {
        const rKm = clamp(Number(st.radarKm) || 180, 50, 300);
        const echoMs = (2 * rKm) / 300;
        return {
          metrics: [
            { label: 'Kurum', value: 'ASELSAN', unit: '' },
            { label: 'Radar Menzili', value: fmt(rKm, 0), unit: 'km' },
            { label: 'Yankı Süresi', value: fmt(echoMs, 2), unit: 'ms' },
            { label: 'Görev Alanı', value: 'AESA Radar & Elektro-Optik', unit: '' }
          ],
          headers: ['İstasyon', 'Menzil (km)', 'Yankı (ms)'],
          row: ['ASELSAN', fmt(rKm, 0), fmt(echoMs, 2)],
          plot: {
            title: 'ASELSAN · Radar Menzili – Sinyal Yankı Süresi',
            xLabel: 'Menzil (km)',
            yLabel: 'Yankı Süresi (ms)',
            xMin: 50,
            xMax: 300,
            yMin: 0,
            yMax: 2.2,
            color: PALETTE.cyan,
            curveFn: (km) => (2 * km) / 300,
            point: { x: rKm, y: echoMs }
          }
        };
      }
      if (mIdx === 1) {
        const pwr = clamp(Number(st.laserPower) || 75, 20, 100);
        const driftNs = 12 / (0.2 + (pwr / 100) * 1.8);
        const stability = 92 + pwr * 0.079;
        return {
          metrics: [
            { label: 'Kurum', value: 'TÜBİTAK', unit: '' },
            { label: 'Lazer Kilit Gücü', value: fmt(pwr, 0), unit: '%' },
            { label: 'Zaman Sapması', value: fmt(driftNs, 1), unit: 'ns/gün' },
            { label: 'Frekans Kararlılığı', value: `%${fmt(stability, 2)}`, unit: '' }
          ],
          headers: ['İstasyon', 'Lazer (%)', 'Sapma (ns)'],
          row: ['TÜBİTAK', fmt(pwr, 0), fmt(driftNs, 1)],
          plot: {
            title: 'TÜBİTAK UME · Lazer Kilidi – Zaman Sapması',
            xLabel: 'Lazer Kilit Gücü (%)',
            yLabel: 'Sapma (ns/gün)',
            xMin: 20,
            xMax: 100,
            yMin: 0,
            yMax: 24,
            color: PALETTE.indigo,
            curveFn: (p) => 12 / (0.2 + (p / 100) * 1.8),
            point: { x: pwr, y: driftNs }
          }
        };
      }
      if (mIdx === 2) {
        const mm = clamp(Number(st.shieldMm) ?? 25, 0, 60);
        const dose = 100 * Math.exp(-0.068 * mm);
        const blockPct = 100 - dose;
        return {
          metrics: [
            { label: 'Kurum', value: 'TENMAK', unit: '' },
            { label: 'Zırh Kalınlığı', value: fmt(mm, 0), unit: 'mm' },
            { label: 'Geçen Doz Hızı', value: fmt(dose, 1), unit: 'µSv/h' },
            { label: 'Zırhlama Verimi', value: `%${fmt(blockPct, 1)}`, unit: '' }
          ],
          headers: ['İstasyon', 'Zırh (mm)', 'Doz (µSv/h)'],
          row: ['TENMAK', fmt(mm, 0), fmt(dose, 1)],
          plot: {
            title: 'TENMAK · Zırh Kalınlığı – Radyasyon Doz Hızı',
            xLabel: 'Kurşun/Bor Zırh (mm)',
            yLabel: 'Doz Hızı (µSv/h)',
            xMin: 0,
            xMax: 60,
            yMin: 0,
            yMax: 105,
            color: PALETTE.orange,
            curveFn: (x) => 100 * Math.exp(-0.068 * x),
            point: { x: mm, y: dose }
          }
        };
      }
      if (mIdx === 3) {
        const hKm = clamp(Number(st.orbitKm) || 800, 400, 3200);
        const vKmS = Math.sqrt(398600.44 / (6371 + hKm));
        const periodMin = (2 * Math.PI * (6371 + hKm)) / (vKmS * 60);
        return {
          metrics: [
            { label: 'Kurum', value: 'TUA', unit: '' },
            { label: 'Yörünge Yüksekliği', value: fmt(hKm, 0), unit: 'km' },
            { label: 'Yörünge Hızı', value: fmt(vKmS, 2), unit: 'km/s' },
            { label: 'Tur Periyodu', value: fmt(periodMin, 0), unit: 'dk' }
          ],
          headers: ['İstasyon', 'Yükseklik (km)', 'Hız (km/s)', 'Periyot (dk)'],
          row: ['TUA', fmt(hKm, 0), fmt(vKmS, 2), fmt(periodMin, 0)],
          plot: {
            title: 'TUA · Yörünge Yüksekliği – Uydu Hızı',
            xLabel: 'Yükseklik (km)',
            yLabel: 'Yörünge Hızı (km/s)',
            xMin: 400,
            xMax: 3200,
            yMin: 6.0,
            yMax: 8.0,
            color: PALETTE.emerald,
            curveFn: (hk) => Math.sqrt(398600.44 / (6371 + hk)),
            point: { x: hKm, y: vKmS }
          }
        };
      }
      if (mIdx === 4) {
        const dMkm = clamp(Number(st.marsDistMkm) || 225, 55, 400);
        const lightMin = (dMkm * 1e6) / (299792.458 * 60);
        return {
          metrics: [
            { label: 'Kurum', value: 'NASA', unit: '' },
            { label: 'Dünya–Mars Mesafesi', value: fmt(dMkm, 0), unit: 'M km' },
            { label: 'Işık Gecikmesi', value: fmt(lightMin, 1), unit: 'dk' },
            { label: 'Görev Alanı', value: 'JWST & Derin Uzay', unit: '' }
          ],
          headers: ['İstasyon', 'Mesafe (M km)', 'Işık Süresi (dk)'],
          row: ['NASA', fmt(dMkm, 0), fmt(lightMin, 1)],
          plot: {
            title: 'NASA · Uzay Mesafesi – Işık İletişim Gecikmesi',
            xLabel: 'Mesafe (Milyon km)',
            yLabel: 'Tek Yön Işık Süresi (dk)',
            xMin: 55,
            xMax: 400,
            yMin: 0,
            yMax: 24,
            color: PALETTE.amber,
            curveFn: (dm) => (dm * 1e6) / (299792.458 * 60),
            point: { x: dMkm, y: lightMin }
          }
        };
      }
      if (mIdx === 5) {
        const gKm = clamp(Number(st.galileoKm) || 23000, 2000, 24000);
        const sigMs = gKm / 299.792;
        const accCm = 15 + (gKm / 24000) * 35;
        return {
          metrics: [
            { label: 'Kurum', value: 'ESA', unit: '' },
            { label: 'Galileo İrtifası', value: fmt(gKm, 0), unit: 'km' },
            { label: 'Sinyal Gidiş Süresi', value: fmt(sigMs, 1), unit: 'ms' },
            { label: 'Konum Hassasiyeti', value: fmt(accCm, 0), unit: 'cm' }
          ],
          headers: ['İstasyon', 'İrtifa (km)', 'Sinyal (ms)'],
          row: ['ESA', fmt(gKm, 0), fmt(sigMs, 1)],
          plot: {
            title: 'ESA Galileo · Uydu İrtifası – Sinyal Gecikmesi',
            xLabel: 'İrtifa (km)',
            yLabel: 'Sinyal Süresi (ms)',
            xMin: 2000,
            xMax: 24000,
            yMin: 0,
            yMax: 85,
            color: PALETTE.blue,
            curveFn: (gk) => gk / 299.792,
            point: { x: gKm, y: sigMs }
          }
        };
      }
      const tev = clamp(Number(st.beamTeV) || 9.0, 2, 14);
      const tracks = Math.round(12 + tev * 2.8);
      return {
        metrics: [
          { label: 'Kurum', value: 'CERN', unit: '' },
          { label: 'Demet Enerjisi', value: fmt(tev, 1), unit: 'TeV' },
          { label: 'Dedektör İz Sayısı', value: String(tracks), unit: 'iz' },
          { label: 'Görev Alanı', value: 'Parçacık Fiziği', unit: '' }
        ],
        headers: ['İstasyon', 'Enerji (TeV)', 'İz Sayısı'],
        row: ['CERN', fmt(tev, 1), String(tracks)],
        plot: {
          title: 'CERN · Demet Enerjisi – Dedektör İz Sayısı',
          xLabel: 'Demet Enerjisi (TeV)',
          yLabel: 'Algılanan İz',
          xMin: 2,
          xMax: 14,
          yMin: 10,
          yMax: 55,
          color: PALETTE.violet,
          curveFn: (tv) => Math.round(12 + tv * 2.8),
          point: { x: tev, y: tracks }
        }
      };
    },
    render2D(lab, st) {
      const scr = st.activeScreen || 'control';
      const ctx = lab.ctx;
      const t = st.phase || 0;
      lab.setView(0, 0.1, 16, '', 8.4);

      const dark = lab.isDark;
      const L = getStageLayout(lab, { pad: 8, headerH: scr === 'career' ? 32 : 0, footerH: scr === 'career' ? 36 : 0, gap: 8 });
      const { header, body, footer } = L;

      /* ---------- EKRAN 2: KARİYER & KAYNAK DOĞRULAMA (TAM HİZALI 2×2 IZGARA, SIFIR ÇAKIŞMA) ---------- */
      if (scr === 'career') {
        lab.drawStudioBay({ mode: 'mechanics' });
        const cIdx = clamp(Math.round(Number(st.cardIdx) || 0), 0, CAREER_CARDS_914.length - 1);
        const card = CAREER_CARDS_914[cIdx];
        const picked = Math.round(Number(st.pickedOpt ?? -1));
        const ok = picked === card.correct;
        const solved = st.solvedCards instanceof Set ? st.solvedCards : new Set();

        drawStageHeader(ctx, header, `${card.center} · Görev & Kaynak Sorgulama Kartı`, {
          accent: ok ? PALETTE.emerald : PALETTE.cyan,
          badge: `${solved.size}/7 Doğrulandı`,
          dark
        });

        const qH = Math.min(76, body.h * 0.25);
        ctx.save();
        ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.92)' : '#ffffff';
        ctx.strokeStyle = ok ? PALETTE.emerald : PALETTE.cyan;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(body.x, body.y, body.w, qH, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.font = '700 13px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawWrappedText(ctx, card.prompt, body.x + 18, body.y + 24, body.w - 36, 20, 3);
        ctx.restore();

        const optY = body.y + qH + 14;
        const optHTotal = body.h - qH - 14;
        const oGap = 12;
        const oW = (body.w - oGap) / 2;
        const oH = (optHTotal - oGap) / 2;

        card.options.forEach((opt, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const ox = body.x + col * (oW + oGap);
          const oy = optY + row * (oH + oGap);
          const isSel = picked === idx;
          const borderC = !isSel ? (dark ? 'rgba(148,163,184,0.24)' : 'rgba(15,23,42,0.14)') : (idx === card.correct ? PALETTE.emerald : PALETTE.red);

          ctx.save();
          ctx.fillStyle = !isSel
            ? (dark ? 'rgba(15, 23, 42, 0.90)' : '#ffffff')
            : (idx === card.correct
              ? (dark ? 'rgba(16, 185, 129, 0.24)' : 'rgba(16, 185, 129, 0.14)')
              : (dark ? 'rgba(239, 68, 68, 0.24)' : 'rgba(239, 68, 68, 0.14)'));
          ctx.strokeStyle = borderC;
          ctx.lineWidth = isSel ? 2.4 : 1.3;
          ctx.beginPath();
          ctx.roundRect(ox, oy, oW, oH, 12);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
          ctx.font = '600 12px "Outfit", system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          drawWrappedText(ctx, `${'ABCD'[idx]}) ${opt}`, ox + 16, oy + oH * 0.38, oW - 32, 18, 3);
          const at = lab.toWorld(ox + oW / 2, oy + oH / 2);
          lab.registerHandle(`career-${idx}`, at.x, at.y, () => {}, {
            radius: Math.max(8, Math.min(oW, oH) * 0.48), hint: opt,
            onRelease: () => chooseCareer(st, idx)
          });
          ctx.restore();
        });

        return;
      }

      /* ---------- EKRAN 1: GÖREV KONTROL MERKEZİ (BÜYÜK FOTOĞRAF + SAĞ TELEMETRİ PANELİ) ---------- */
      const mIdx = clamp(Math.round(Number(st.missionIdx) || 0), 0, MISSIONS_914.length - 1);
      const mis = MISSIONS_914[mIdx];

      lab.drawStudioBay({ mode: mIdx >= 3 ? 'modern' : (mIdx === 1 ? 'optics' : 'mechanics') });

      const colGap = 14;
      const panelW = clamp(body.w * 0.30, 210, 290);
      const heroW = body.w - panelW - colGap;
      const heroRect = { x: body.x, y: body.y, w: heroW, h: body.h };
      const panelRect = { x: body.x + heroW + colGap, y: body.y, w: panelW, h: body.h };

      // Docked Right Telemetry Panel background
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = mis.accent;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(panelRect.x, panelRect.y, panelRect.w, panelRect.h, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mis.accent;
      ctx.beginPath();
      ctx.roundRect(panelRect.x + 1, panelRect.y + 1, panelRect.w - 2, 6, [13, 13, 0, 0]);
      ctx.fill();
      ctx.restore();

      const px0 = panelRect.x + 14;
      const innerW = panelRect.w - 28;

      if (mIdx === 0) {
        const rKm = clamp(Number(st.radarKm) || 180, 50, 300);
        const echoMs = (2 * rKm) / 300;

        // === ASELSAN: UZUN MENZİLLİ AESA FAZ DİZİLİ RADAR & HAVA SAVUNMA MERKEZİ ===
        ctx.save();
        // Rich layered twilight tactical sky
        const skyG = ctx.createLinearGradient(heroRect.x, heroRect.y, heroRect.x, heroRect.y + heroRect.h * 0.78);
        skyG.addColorStop(0, '#040914');
        skyG.addColorStop(0.45, '#0b1830');
        skyG.addColorStop(0.82, '#162d4c');
        skyG.addColorStop(1, '#1e3a5f');
        ctx.fillStyle = skyG;
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(heroRect.x, heroRect.y, heroRect.w, heroRect.h, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(heroRect.x + 1, heroRect.y + 1, heroRect.w - 2, heroRect.h - 2, 13); ctx.clip();

        // Subtle tactical altitude grid & twilight stars
        ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
        for (let i = 0; i < 24; i++) {
          const sx = heroRect.x + ((i * 89 + 17) % 97) * 0.01 * heroRect.w;
          const sy = heroRect.y + ((i * 47 + 9) % 45) * 0.01 * heroRect.h;
          ctx.beginPath(); ctx.arc(sx, sy, i % 4 === 0 ? 1.3 : 0.8, 0, Math.PI * 2); ctx.fill();
        }

        const groundY = heroRect.y + heroRect.h * 0.78;

        // Multi-layer Anatolian mountain ridges on horizon
        ctx.fillStyle = '#0f2036';
        ctx.beginPath();
        ctx.moveTo(heroRect.x, groundY);
        ctx.lineTo(heroRect.x + heroRect.w * 0.14, groundY - 46);
        ctx.lineTo(heroRect.x + heroRect.w * 0.30, groundY - 22);
        ctx.lineTo(heroRect.x + heroRect.w * 0.48, groundY - 62);
        ctx.lineTo(heroRect.x + heroRect.w * 0.68, groundY - 30);
        ctx.lineTo(heroRect.x + heroRect.w * 0.86, groundY - 54);
        ctx.lineTo(heroRect.x + heroRect.w, groundY - 20);
        ctx.lineTo(heroRect.x + heroRect.w, groundY);
        ctx.closePath(); ctx.fill();

        ctx.fillStyle = '#091322';
        ctx.beginPath();
        ctx.moveTo(heroRect.x, groundY);
        ctx.lineTo(heroRect.x + heroRect.w * 0.22, groundY - 26);
        ctx.lineTo(heroRect.x + heroRect.w * 0.44, groundY - 12);
        ctx.lineTo(heroRect.x + heroRect.w * 0.72, groundY - 32);
        ctx.lineTo(heroRect.x + heroRect.w, groundY - 10);
        ctx.lineTo(heroRect.x + heroRect.w, groundY);
        ctx.closePath(); ctx.fill();

        // Tactical terrain ground & concrete radar pad
        const gndG = ctx.createLinearGradient(heroRect.x, groundY, heroRect.x, heroRect.y + heroRect.h);
        gndG.addColorStop(0, '#111c2d');
        gndG.addColorStop(1, '#070c15');
        ctx.fillStyle = gndG;
        ctx.fillRect(heroRect.x, groundY, heroRect.w, heroRect.y + heroRect.h - groundY);

        const padX = heroRect.x + heroRect.w * 0.06;
        const padW = heroRect.w * 0.26;
        ctx.fillStyle = '#334155';
        ctx.fillRect(padX, groundY - 3, padW, 7);

        // Communications mast with blinking aviation beacon on far left
        const mastX = padX + 16;
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mastX, groundY - 3); ctx.lineTo(mastX, groundY - 66);
        ctx.moveTo(mastX - 8, groundY - 3); ctx.lineTo(mastX, groundY - 66); ctx.lineTo(mastX + 8, groundY - 3);
        ctx.stroke();
        const blink = Math.sin(t * 5) > 0;
        ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d';
        ctx.beginPath(); ctx.arc(mastX, groundY - 68, 3.2, 0, Math.PI * 2); ctx.fill();

        // Detailed 8x8 ASELSAN Mobile Phased-Array Radar Vehicle
        const vehX = padX + padW * 0.56;
        const vehY = groundY - 3;
        // Stabilizer jacks
        ctx.fillStyle = '#475569';
        ctx.fillRect(vehX - 44, vehY - 10, 6, 10);
        ctx.fillRect(vehX + 38, vehY - 10, 6, 10);
        // Armored chassis & rear generator bay
        const cabG = ctx.createLinearGradient(vehX - 46, vehY - 38, vehX + 46, vehY - 12);
        cabG.addColorStop(0, '#475569'); cabG.addColorStop(1, '#1e293b');
        ctx.fillStyle = cabG; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(vehX - 46, vehY - 34, 62, 22, 4); ctx.fill(); ctx.stroke();
        // Front armored cab with glowing glass windshield
        ctx.beginPath(); ctx.roundRect(vehX + 16, vehY - 38, 28, 26, [4, 7, 3, 3]); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.roundRect(vehX + 27, vehY - 34, 14, 10, 2); ctx.fill();
        // 4 heavy off-road wheels
        [-34, -14, 8, 30].forEach((dx) => {
          ctx.fillStyle = '#020617'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(vehX + dx, vehY - 8, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath(); ctx.arc(vehX + dx, vehY - 8, 3, 0, Math.PI * 2); ctx.fill();
        });

        // Hydraulic pedestal & tilted AESA phased-array antenna panel (visible T/R module grid!)
        const dishX = vehX - 16;
        const dishY = vehY - 64;
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(dishX, vehY - 34); ctx.lineTo(dishX, dishY + 14); ctx.stroke();
        ctx.save();
        ctx.translate(dishX, dishY);
        ctx.rotate(-0.34);
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(-11, -30, 22, 60, 4); ctx.fill(); ctx.stroke();
        // Gold/cyan T/R phased-array cells
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 2; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(34, 211, 238, 0.72)' : 'rgba(251, 191, 36, 0.65)';
            ctx.fillRect(-7 + c * 8, -24 + r * 8.5, 6, 5.5);
          }
        }
        ctx.restore();

        // Volumetric radar coverage cone + range rings (100 / 200 / 300 km)
        const maxStageR = heroRect.w * 0.76;
        const curR = lerp(maxStageR * 0.25, maxStageR, (rKm - 50) / 250);
        const beamG = ctx.createRadialGradient(dishX + 8, dishY, 10, dishX + 8, dishY, curR);
        beamG.addColorStop(0, 'rgba(34, 211, 238, 0.26)');
        beamG.addColorStop(0.7, 'rgba(6, 182, 212, 0.09)');
        beamG.addColorStop(1, 'rgba(6, 182, 212, 0)');
        ctx.fillStyle = beamG;
        ctx.beginPath();
        ctx.moveTo(dishX + 8, dishY);
        ctx.arc(dishX + 8, dishY, curR, -Math.PI * 0.44, 0.05);
        ctx.closePath(); ctx.fill();

        // Distance scale rings
        [100, 200, 300].forEach((km) => {
          const rr = lerp(maxStageR * 0.25, maxStageR, (km - 50) / 250);
          ctx.strokeStyle = km <= rKm ? 'rgba(34, 211, 238, 0.26)' : 'rgba(148, 163, 184, 0.14)';
          ctx.lineWidth = 1;
          ctx.setLineDash([5, 5]);
          ctx.beginPath(); ctx.arc(dishX + 8, dishY, rr, -Math.PI * 0.44, 0.04); ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '600 9.5px "JetBrains Mono", monospace';
          ctx.fillStyle = km <= rKm ? '#67e8f9' : '#64748b';
          ctx.textAlign = 'center';
          ctx.fillText(`${km} km`, dishX + 8 + rr * 0.96, groundY + 14);
        });

        // Animated outgoing RF pulse wavefronts
        for (let k = 0; k < 4; k++) {
          const rad = ((t * 95 + k * (curR / 4)) % curR) + 16;
          ctx.strokeStyle = PALETTE.cyan;
          ctx.globalAlpha = clamp(1 - rad / curR, 0.08, 0.82);
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(dishX + 8, dishY, rad, -Math.PI * 0.42, 0.04); ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Detailed airborne targets (jet + UAV + high-altitude aircraft) with contrails & lock brackets
        const targets = [
          { dist: 110, ang: -0.58, tag: 'İHA-1 · 110 km' },
          { dist: 185, ang: -0.34, tag: 'JET-2 · 185 km' },
          { dist: 260, ang: -0.18, tag: 'HEDEF-3 · 260 km' }
        ];
        targets.forEach((tg) => {
          const rr = lerp(maxStageR * 0.25, maxStageR, (tg.dist - 50) / 250);
          const tx = dishX + 8 + Math.cos(tg.ang) * rr;
          const ty = dishY + Math.sin(tg.ang) * rr;
          const detected = rKm >= tg.dist;
          // Subtle jet contrail
          ctx.strokeStyle = detected ? 'rgba(226, 232, 240, 0.35)' : 'rgba(148, 163, 184, 0.14)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(tx + 12, ty); ctx.lineTo(tx + 46, ty); ctx.stroke();
          // Swept-wing jet silhouette facing left
          ctx.fillStyle = detected ? '#f8fafc' : 'rgba(148, 163, 184, 0.45)';
          ctx.beginPath();
          ctx.moveTo(tx - 14, ty);
          ctx.lineTo(tx + 8, ty - 2); ctx.lineTo(tx + 12, ty - 7); ctx.lineTo(tx + 14, ty - 2);
          ctx.lineTo(tx + 14, ty + 2); ctx.lineTo(tx + 2, ty + 2); ctx.lineTo(tx + 6, ty + 8);
          ctx.lineTo(tx - 2, ty + 2);
          ctx.closePath(); ctx.fill();

          if (detected) {
            // Returning radar echo ring + green target lock brackets
            const echoR = ((t * 42) % 24) + 10;
            ctx.strokeStyle = `rgba(74, 222, 128, ${clamp(1 - echoR / 34, 0.1, 0.7).toFixed(2)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(tx, ty, echoR, 0, Math.PI * 2); ctx.stroke();

            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.8;
            const b = 15;
            ctx.beginPath();
            ctx.moveTo(tx - b, ty - b + 5); ctx.lineTo(tx - b, ty - b); ctx.lineTo(tx - b + 5, ty - b);
            ctx.moveTo(tx + b - 5, ty - b); ctx.lineTo(tx + b, ty - b); ctx.lineTo(tx + b, ty - b + 5);
            ctx.moveTo(tx - b, ty + b - 5); ctx.lineTo(tx - b, ty + b); ctx.lineTo(tx - b + 5, ty + b);
            ctx.moveTo(tx + b - 5, ty + b); ctx.lineTo(tx + b, ty + b); ctx.lineTo(tx + b, ty + b - 5);
            ctx.stroke();

            ctx.font = '700 9.5px "JetBrains Mono", monospace';
            ctx.fillStyle = '#86efac';
            ctx.textAlign = 'center';
            ctx.fillText(tg.tag, tx, ty - 20);
          }
        });
        ctx.restore();

        // Live Phosphor PPI Radar Scope neatly centered inside right telemetry panel
        const scR = Math.min(innerW * 0.44, panelRect.h * 0.25);
        const scX = panelRect.x + panelRect.w * 0.5;
        const scY = panelRect.y + 32 + scR;
        ctx.save();
        ctx.fillStyle = '#031318';
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(scX, scY, scR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Crosshairs & range circles
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)'; ctx.lineWidth = 1;
        for (const frac of [0.33, 0.66, 1]) {
          ctx.beginPath(); ctx.arc(scX, scY, scR * frac, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(scX - scR, scY); ctx.lineTo(scX + scR, scY);
        ctx.moveTo(scX, scY - scR); ctx.lineTo(scX, scY + scR);
        ctx.stroke();
        // Fading phosphor sweep sector
        const sw = t * 1.7;
        for (let s = 0; s < 10; s++) {
          ctx.fillStyle = `rgba(34, 211, 238, ${(0.22 * (1 - s / 10)).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(scX, scY);
          ctx.arc(scX, scY, scR - 1, sw - s * 0.08, sw - (s - 1) * 0.08);
          ctx.closePath(); ctx.fill();
        }
        ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(scX, scY); ctx.lineTo(scX + Math.cos(sw) * scR, scY + Math.sin(sw) * scR); ctx.stroke();
        [[110, 0.8], [185, 2.5], [260, 4.4]].forEach(([km, ang]) => {
          if (km <= rKm) {
            const rf = km / 300;
            ctx.fillStyle = '#4ade80';
            ctx.shadowColor = '#4ade80'; ctx.shadowBlur = 8;
            ctx.beginPath(); ctx.arc(scX + Math.cos(ang) * scR * rf, scY + Math.sin(ang) * scR * rf, 3.8, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
          }
        });
        ctx.restore();

        const barTop = scY + scR + 20;
        drawMetricBar(ctx, px0, barTop, innerW, 'Radar Menzili', `${fmt(rKm, 0)} km`, (rKm - 50) / 250, { accent: PALETTE.cyan, dark });
        drawMetricBar(ctx, px0, barTop + 42, innerW, 'Yankı Süresi', `${fmt(echoMs, 2)} ms`, echoMs / 2.2, { accent: PALETTE.emerald, dark });
      } else if (mIdx === 1) {
        const pwr = clamp(Number(st.laserPower) || 75, 20, 100);
        const driftNs = 12 / (0.2 + (pwr / 100) * 1.8);

        // === TÜBİTAK: UME ATOM SAATİ, LAZER İNTERFEROMETRİ & YARI İLETKEN TEMİZ ODA ===
        ctx.save();
        const bg = ctx.createLinearGradient(heroRect.x, heroRect.y, heroRect.x, heroRect.y + heroRect.h);
        bg.addColorStop(0, '#0a1228'); bg.addColorStop(1, '#060a16');
        ctx.fillStyle = bg;
        ctx.strokeStyle = PALETTE.indigo; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(heroRect.x, heroRect.y, heroRect.w, heroRect.h, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(heroRect.x + 1, heroRect.y + 1, heroRect.w - 2, heroRect.h - 2, 13); ctx.clip();

        const cy = heroRect.y + heroRect.h * 0.44;
        const tableY = heroRect.y + heroRect.h * 0.66;
        ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(heroRect.x + 16, tableY, heroRect.w - 32, 22, 5); ctx.fill(); ctx.stroke();
        for (let hx = heroRect.x + 28; hx < heroRect.x + heroRect.w - 24; hx += 18) {
          ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(hx, tableY + 11, 2.2, 0, Math.PI * 2); ctx.fill();
        }

        const srcX = heroRect.x + heroRect.w * 0.16;
        const mirX = heroRect.x + heroRect.w * 0.54;
        const wafX = heroRect.x + heroRect.w * 0.80;
        ctx.fillStyle = '#1e1b4b'; ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(srcX - 42, cy - 36, 84, 72, 10); ctx.fill(); ctx.stroke();
        const cloudG = ctx.createRadialGradient(srcX, cy, 2, srcX, cy, 24);
        cloudG.addColorStop(0, '#c7d2fe'); cloudG.addColorStop(0.5, 'rgba(99,102,241,0.55)'); cloudG.addColorStop(1, 'rgba(99,102,241,0)');
        ctx.fillStyle = cloudG; ctx.beginPath(); ctx.arc(srcX, cy, 24, 0, Math.PI * 2); ctx.fill();
        ctx.font = '700 9px "JetBrains Mono", monospace'; ctx.fillStyle = '#e0e7ff'; ctx.textAlign = 'center';
        ctx.fillText('Cs-133 ATOM SAATİ', srcX, cy - 42);

        ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 12;
        ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 2.4 + (pwr / 100) * 1.4;
        ctx.beginPath(); ctx.moveTo(srcX + 42, cy); ctx.lineTo(mirX, cy); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(165, 180, 252, 0.85)'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const u = i / 60;
          const lx = lerp(srcX + 42, mirX, u);
          const ly = cy + Math.sin(u * Math.PI * 10 - t * 9) * (6 + (100 - pwr) * 0.08);
          if (i === 0) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
        }
        ctx.stroke();

        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(mirX - 8, cy - 30, 16, 60, 4); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.85)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(mirX + 8, cy); ctx.lineTo(wafX - 42, cy); ctx.stroke();

        const wR = Math.min(heroRect.h * 0.21, 56);
        const wG = ctx.createRadialGradient(wafX - 10, cy - 10, 4, wafX, cy, wR);
        wG.addColorStop(0, '#38bdf8'); wG.addColorStop(0.55, '#312e81'); wG.addColorStop(1, '#0f172a');
        ctx.fillStyle = wG; ctx.strokeStyle = '#a5b4fc'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(wafX, cy, wR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(224, 231, 255, 0.25)'; ctx.lineWidth = 1;
        for (let g = -2; g <= 2; g++) {
          ctx.beginPath(); ctx.moveTo(wafX - wR * 0.72, cy + g * 14); ctx.lineTo(wafX + wR * 0.72, cy + g * 14); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(wafX + g * 14, cy - wR * 0.72); ctx.lineTo(wafX + g * 14, cy + wR * 0.72); ctx.stroke();
        }
        ctx.font = '700 9px "JetBrains Mono", monospace'; ctx.fillStyle = '#c7d2fe'; ctx.textAlign = 'center';
        ctx.fillText('YARI İLETKEN YONGA', wafX, cy - wR - 10);

        const oscY = tableY + 34;
        const oscH = heroRect.y + heroRect.h - oscY - 10;
        if (oscH > 26) {
          ctx.fillStyle = 'rgba(6, 13, 28, 0.9)'; ctx.strokeStyle = 'rgba(129, 140, 248, 0.35)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.roundRect(heroRect.x + 16, oscY, heroRect.w - 32, oscH, 8); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let i = 0; i <= 90; i++) {
            const u = i / 90;
            const sx = heroRect.x + 26 + u * (heroRect.w - 52);
            const jitter = (100 - pwr) * 0.05 * Math.sin(u * 70 + t * 8);
            const sy = oscY + oscH * 0.56 + Math.sin(u * Math.PI * 12 - t * 6) * (oscH * 0.24) + jitter;
            if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
          ctx.font = '700 9px "JetBrains Mono", monospace'; ctx.fillStyle = '#94a3b8'; ctx.textAlign = 'left';
          ctx.fillText(`TÜBİTAK UME · ZAMAN SAPMASI: ${fmt(driftNs, 1)} ns/gün`, heroRect.x + 26, oscY + 12);
        }
        ctx.restore();

        ctx.save();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.font = '800 13px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.fillText('TÜBİTAK Metroloji & Çip', px0, panelRect.y + 28, innerW);
        ctx.font = '500 11px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        drawWrappedText(ctx, mis.focus, px0, panelRect.y + 50, innerW, 16, 3);
        ctx.restore();
        drawMetricBar(ctx, px0, panelRect.y + 116, innerW, 'Lazer Kilit Gücü', `${fmt(pwr, 0)} %`, (pwr - 20) / 80, { accent: PALETTE.indigo, dark });
        drawMetricBar(ctx, px0, panelRect.y + 162, innerW, 'Zaman Sapması', `${fmt(driftNs, 1)} ns`, 1 - clamp(driftNs / 24, 0, 1), { accent: PALETTE.cyan, dark });
      } else if (mIdx === 2) {
        const mm = clamp(Number(st.shieldMm) ?? 25, 0, 60);
        const dose = 100 * Math.exp(-0.068 * mm);
        const blockPct = 100 - dose;

        // === TENMAK: PROTON HIZLANDIRICI, RADYASYON ZIRHLAMA & BOR/TEMİZ ENERJİ TESİSİ ===
        ctx.save();
        const bg = ctx.createLinearGradient(heroRect.x, heroRect.y, heroRect.x, heroRect.y + heroRect.h);
        bg.addColorStop(0, '#14121f'); bg.addColorStop(1, '#090b14');
        ctx.fillStyle = bg;
        ctx.strokeStyle = PALETTE.orange; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(heroRect.x, heroRect.y, heroRect.w, heroRect.h, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(heroRect.x + 1, heroRect.y + 1, heroRect.w - 2, heroRect.h - 2, 13); ctx.clip();

        const cy = heroRect.y + heroRect.h * 0.48;
        const srcX = heroRect.x + heroRect.w * 0.16;
        const wallX = heroRect.x + heroRect.w * 0.50;
        const detX = heroRect.x + heroRect.w * 0.83;
        const wallW = 10 + (mm / 60) * 58;
        const wallH = heroRect.h * 0.62;

        ctx.fillStyle = '#271a14'; ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(srcX - 46, cy - 42, 92, 84, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fb923c'; ctx.shadowColor = '#f97316'; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(srcX, cy, 16, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.font = '700 9.5px "JetBrains Mono", monospace'; ctx.fillStyle = '#fed7aa'; ctx.textAlign = 'center';
        ctx.fillText('PROTON / GAMA', srcX, cy - 50);

        for (let r = -2; r <= 2; r++) {
          const ry = cy + r * 14;
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(srcX + 46, ry); ctx.lineTo(wallX - wallW * 0.5, ry); ctx.stroke();
          const px = lerp(srcX + 46, wallX - wallW * 0.5, ((t * 1.4 + (r + 2) * 0.17) % 1));
          ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(px, ry, 3.2, 0, Math.PI * 2); ctx.fill();
        }

        const shG = ctx.createLinearGradient(wallX - wallW * 0.5, cy - wallH * 0.5, wallX + wallW * 0.5, cy + wallH * 0.5);
        shG.addColorStop(0, '#64748b'); shG.addColorStop(0.5, '#334155'); shG.addColorStop(1, '#1e293b');
        ctx.fillStyle = shG; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(wallX - wallW * 0.5, cy - wallH * 0.5, wallW, wallH, 6); ctx.fill(); ctx.stroke();
        ctx.font = '700 10px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde68a'; ctx.textAlign = 'center';
        ctx.fillText(`KURŞUN + BOR ZIRH · ${fmt(mm, 0)} mm`, wallX, cy - wallH * 0.5 - 12);

        const passAlpha = clamp(dose / 100, 0.08, 0.95);
        const passRays = Math.max(1, Math.round((dose / 100) * 5));
        for (let r = 0; r < passRays; r++) {
          const ry = cy + (r - (passRays - 1) * 0.5) * 14;
          ctx.strokeStyle = `rgba(56, 189, 248, ${passAlpha.toFixed(2)})`; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(wallX + wallW * 0.5, ry); ctx.lineTo(detX - 38, ry); ctx.stroke();
          const px = lerp(wallX + wallW * 0.5, detX - 38, ((t * 1.1 + r * 0.21) % 1));
          ctx.fillStyle = `rgba(125, 211, 252, ${passAlpha.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(px, ry, 2.8, 0, Math.PI * 2); ctx.fill();
        }

        const safeCol = dose < 20 ? '#10b981' : (dose < 55 ? '#f59e0b' : '#ef4444');
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = safeCol; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(detX - 38, cy - 48, 76, 96, 12); ctx.fill(); ctx.stroke();
        ctx.font = '800 13px "JetBrains Mono", monospace'; ctx.fillStyle = safeCol; ctx.textAlign = 'center';
        ctx.fillText(`${fmt(dose, 1)}`, detX, cy - 6);
        ctx.font = '700 9px "Outfit", system-ui, sans-serif'; ctx.fillStyle = '#cbd5e1';
        ctx.fillText('µSv/h', detX, cy + 12);
        ctx.fillText(dose < 20 ? 'GÜVENLİ' : (dose < 55 ? 'KONTROLLÜ' : 'YÜKSEK'), detX, cy + 32);
        ctx.fillText('GEİGER DEDEKTÖR', detX, cy - 56);
        ctx.restore();

        ctx.save();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.font = '800 13px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.fillText('TENMAK Radyasyon & Enerji', px0, panelRect.y + 28, innerW);
        ctx.font = '500 11px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        drawWrappedText(ctx, mis.focus, px0, panelRect.y + 50, innerW, 16, 3);
        ctx.restore();
        drawMetricBar(ctx, px0, panelRect.y + 116, innerW, 'Zırh Kalınlığı', `${fmt(mm, 0)} mm`, mm / 60, { accent: PALETTE.orange, dark });
        drawMetricBar(ctx, px0, panelRect.y + 162, innerW, 'Zırhlama Verimi', `%${fmt(blockPct, 1)}`, blockPct / 100, { accent: PALETTE.emerald, dark });
      } else if (mIdx === 3) {
        const hKm = clamp(Number(st.orbitKm) || 800, 400, 3200);
        const vKmS = Math.sqrt(398600.44 / (6371 + hKm));
        const periodMin = (2 * Math.PI * (6371 + hKm)) / (vKmS * 60);

        // === TUA · ESA · NASA: GÖLGELİ DÜNYA KÜRESİ, ATMOSFER HALESİ & TÜRKSAT 6A YÖRÜNGESİ ===
        ctx.save();
        drawSkyBackdrop(ctx, heroRect.x, heroRect.y, heroRect.w, heroRect.h, { mode: 'space', t, dark: true, horizonFrac: 1, radius: 14 });
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(heroRect.x, heroRect.y, heroRect.w, heroRect.h, 14); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(heroRect.x + 1, heroRect.y + 1, heroRect.w - 2, heroRect.h - 2, 13); ctx.clip();

        // Subtle Milky Way nebula glow across space
        const mwG = ctx.createLinearGradient(heroRect.x, heroRect.y, heroRect.x + heroRect.w, heroRect.y + heroRect.h);
        mwG.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
        mwG.addColorStop(0.5, 'rgba(139, 92, 246, 0.07)');
        mwG.addColorStop(1, 'rgba(16, 185, 129, 0.05)');
        ctx.fillStyle = mwG;
        ctx.fillRect(heroRect.x, heroRect.y, heroRect.w, heroRect.h);

        const cx = heroRect.x + heroRect.w * 0.50;
        const cy = heroRect.y + heroRect.h * 0.52;
        const earthR = Math.min(heroRect.w, heroRect.h) * 0.22;
        const orbit = missionOrbit(hKm, t);
        const orbitR = earthR * orbit.radius;

        // Outer atmospheric Rayleigh blue halo
        const atmG = ctx.createRadialGradient(cx, cy, earthR * 0.90, cx, cy, earthR * 1.32);
        atmG.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
        atmG.addColorStop(0.5, 'rgba(14, 165, 233, 0.16)');
        atmG.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = atmG;
        ctx.beginPath(); ctx.arc(cx, cy, earthR * 1.32, 0, Math.PI * 2); ctx.fill();

        // Shaded Earth globe with day/night sunlight from top-left
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, earthR, 0, Math.PI * 2); ctx.clip();
        const eG = ctx.createRadialGradient(cx - earthR * 0.38, cy - earthR * 0.35, earthR * 0.08, cx, cy, earthR * 1.15);
        eG.addColorStop(0, '#38bdf8');
        eG.addColorStop(0.45, '#0284c7');
        eG.addColorStop(0.80, '#0c2340');
        eG.addColorStop(1, '#040a14');
        ctx.fillStyle = eG;
        ctx.fillRect(cx - earthR, cy - earthR, earthR * 2, earthR * 2);

        // Stylized Anatolia / Mediterranean / Europe & Africa landmasses
        ctx.fillStyle = 'rgba(34, 197, 94, 0.42)';
        ctx.beginPath(); ctx.ellipse(cx - earthR * 0.15, cy - earthR * 0.26, earthR * 0.36, earthR * 0.18, -0.22, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + earthR * 0.18, cy - earthR * 0.10, earthR * 0.28, earthR * 0.12, 0.08, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx - earthR * 0.18, cy + earthR * 0.25, earthR * 0.26, earthR * 0.28, 0.15, 0, Math.PI * 2); ctx.fill();
        // Translucent drifting cloud arcs
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, cy, earthR * 0.72, -1.8, -0.7); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, earthR * 0.56, 0.3, 1.4); ctx.stroke();
        // Night-side shadow crescent on bottom-right
        const nightG = ctx.createRadialGradient(cx - earthR * 0.45, cy - earthR * 0.40, earthR * 0.6, cx, cy, earthR * 1.08);
        nightG.addColorStop(0, 'rgba(0,0,0,0)');
        nightG.addColorStop(0.75, 'rgba(2, 6, 23, 0.22)');
        nightG.addColorStop(1, 'rgba(2, 6, 23, 0.78)');
        ctx.fillStyle = nightG;
        ctx.fillRect(cx - earthR, cy - earthR, earthR * 2, earthR * 2);
        ctx.restore();

        // Crisp Earth rim
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(cx, cy, earthR, 0, Math.PI * 2); ctx.stroke();

        // Reference low-orbit & current altitude orbital tracks
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.arc(cx, cy, orbitR, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        // Low Earth orbit, shown at 780× real time.
        const ang = orbit.angle;
        const sx = cx + Math.cos(ang) * orbitR;
        const sy = cy + Math.sin(ang) * orbitR;

        // Downlink telemetry cone pointing to Earth
        const coneG = ctx.createLinearGradient(sx, sy, cx + Math.cos(ang) * earthR, cy + Math.sin(ang) * earthR);
        coneG.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
        coneG.addColorStop(1, 'rgba(56, 189, 248, 0.04)');
        ctx.fillStyle = coneG;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(cx + Math.cos(ang + 0.24) * earthR, cy + Math.sin(ang + 0.24) * earthR);
        ctx.lineTo(cx + Math.cos(ang - 0.24) * earthR, cy + Math.sin(ang - 0.24) * earthR);
        ctx.closePath(); ctx.fill();

        // Tangent orbital velocity vector arrow
        const txDir = -Math.sin(ang), tyDir = Math.cos(ang);
        const vLen = 30 + (vKmS - 6) * 8;
        ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - txDir * vLen, sy - tyDir * vLen); ctx.stroke();

        // Detailed Türksat 6A satellite (gold Kapton bus + dual silicon solar wings + parabolic dish)
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang + Math.PI * 0.5);
        // Twin blue photovoltaic solar arrays with grid lines
        ctx.fillStyle = '#1d4ed8'; ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 1.2;
        ctx.fillRect(-34, -5, 24, 10); ctx.strokeRect(-34, -5, 24, 10);
        ctx.fillRect(10, -5, 24, 10); ctx.strokeRect(10, -5, 24, 10);
        // Gold Kapton spacecraft bus
        const busG = ctx.createLinearGradient(-9, -8, 9, 8);
        busG.addColorStop(0, '#fde68a'); busG.addColorStop(1, '#b45309');
        ctx.fillStyle = busG; ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(-9, -8, 18, 16, 3); ctx.fill(); ctx.stroke();
        // Parabolic dish pointing toward Earth
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 11, 6, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        ctx.restore();

        // Clean orbital readout badge inside bottom-left of space view
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#6ee7b7'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
        ctx.fillText(`h: ${fmt(hKm, 0)} km · v: ${fmt(vKmS, 2)} km/s · T: ${fmt(periodMin, 0)} dk`, heroRect.x + 14, heroRect.y + heroRect.h - 10);
        ctx.restore();

        ctx.save();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.font = '800 13px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.fillText('TUA Millî Uzay Yörüngesi', px0, panelRect.y + 28, innerW);
        ctx.font = '500 11px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        drawWrappedText(ctx, mis.focus, px0, panelRect.y + 50, innerW, 16, 3);
        ctx.restore();
        drawMetricBar(ctx, px0, panelRect.y + 116, innerW, 'Yörünge Yüksekliği', `${fmt(hKm, 0)} km`, (hKm - 400) / 2800, { accent: PALETTE.cyan, dark });
        drawMetricBar(ctx, px0, panelRect.y + 162, innerW, 'Yörünge Hızı', `${fmt(vKmS, 2)} km/s`, (vKmS - 6.0) / 2.0, { accent: PALETTE.emerald, dark });
        drawMetricBar(ctx, px0, panelRect.y + 208, innerW, 'Tur Periyodu', `${fmt(periodMin, 0)} dk`, periodMin / 160, { accent: PALETTE.amber, dark });
      } else if (mIdx === 4) {
        const dMkm = clamp(Number(st.marsDistMkm) || 225, 55, 400);
        const lightMin = (dMkm * 1e6) / (299792.458 * 60);

        // === NASA: JAMES WEBB UZAY TELESKOBU (18 ALTIN ALTIGEN AYNA) & MARS İLETİŞİMİ ===
        ctx.save();
        drawSkyBackdrop(ctx, heroRect.x, heroRect.y, heroRect.w, heroRect.h, { mode: 'space', t, dark: true, horizonFrac: 1, radius: 14 });
        ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(heroRect.x, heroRect.y, heroRect.w, heroRect.h, 14); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(heroRect.x + 1, heroRect.y + 1, heroRect.w - 2, heroRect.h - 2, 13); ctx.clip();

        const jx = heroRect.x + heroRect.w * 0.34;
        const jy = heroRect.y + heroRect.h * 0.50;
        const hexR = Math.min(heroRect.w * 0.036, heroRect.h * 0.055);

        // 5-Layer Silver/Violet Kapton Diamond Sunshield beneath JWST
        for (let s = 4; s >= 0; s--) {
          const sc = 1 + s * 0.05;
          ctx.fillStyle = s === 0 ? 'rgba(226, 232, 240, 0.28)' : 'rgba(167, 139, 250, 0.14)';
          ctx.strokeStyle = s === 0 ? '#e2e8f0' : 'rgba(196, 181, 253, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(jx - hexR * 5.2 * sc, jy + hexR * 2.5 + s * 4);
          ctx.lineTo(jx, jy + hexR * 1.1 + s * 4);
          ctx.lineTo(jx + hexR * 5.2 * sc, jy + hexR * 2.5 + s * 4);
          ctx.lineTo(jx, jy + hexR * 3.8 + s * 4);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }

        // 18-Segment Gold-Coated Beryllium Hexagonal Primary Mirror
        const drawHex = (hx, hy, r, fill, stroke) => {
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i - Math.PI / 6;
            const vx = hx + Math.cos(a) * r, vy = hy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
          }
          ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1.3; ctx.stroke();
        };
        const dx = hexR * 1.82, dy = hexR * 1.58;
        const hexOffsets = [
          [-1, -2], [0, -2], [1, -2],
          [-1.5, -1], [-0.5, -1], [0.5, -1], [1.5, -1],
          [-2, 0], [-1, 0], [1, 0], [2, 0],
          [-1.5, 1], [-0.5, 1], [0.5, 1], [1.5, 1],
          [-1, 2], [0, 2], [1, 2]
        ];
        hexOffsets.forEach(([ox, oy], idx) => {
          const hx = jx + ox * dx;
          const hy = jy - hexR * 0.5 + oy * dy;
          const shimmer = 0.78 + 0.22 * Math.sin(t * 2 + idx * 0.7);
          drawHex(hx, hy, hexR * 0.96, `rgba(245, 158, 11, ${shimmer.toFixed(2)})`, '#fef3c7');
        });
        // Center black optical baffle + secondary mirror tripod struts
        drawHex(jx, jy - hexR * 0.5, hexR * 0.92, '#0f172a', '#94a3b8');
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(jx, jy - hexR * 3.8); ctx.lineTo(jx + hexR * 2.2, jy - hexR * 0.5);
        ctx.moveTo(jx - hexR * 2.2, jy + hexR * 1.6); ctx.lineTo(jx + hexR * 2.2, jy - hexR * 0.5);
        ctx.moveTo(jx + hexR * 2.2, jy + hexR * 1.6); ctx.lineTo(jx + hexR * 2.2, jy - hexR * 0.5);
        ctx.stroke();
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(jx + hexR * 2.2, jy - hexR * 0.5, 5, 0, Math.PI * 2); ctx.fill();

        // Right: Red Planet Mars + Traveling Deep-Space Radio / Light-Speed Pulses
        const mx = heroRect.x + heroRect.w * (0.68 + ((dMkm - 55) / 345) * 0.18);
        const my = heroRect.y + heroRect.h * 0.44;
        const mR = Math.min(heroRect.h * 0.14, 38);
        const mG = ctx.createRadialGradient(mx - mR * 0.3, my - mR * 0.3, 4, mx, my, mR);
        mG.addColorStop(0, '#fb923c'); mG.addColorStop(0.55, '#c2410c'); mG.addColorStop(1, '#431407');
        ctx.fillStyle = mG; ctx.beginPath(); ctx.arc(mx, my, mR, 0, Math.PI * 2); ctx.fill();
        ctx.font = '700 10px "JetBrains Mono", monospace'; ctx.fillStyle = '#fed7aa'; ctx.textAlign = 'center';
        ctx.fillText(`MARS · ${fmt(dMkm, 0)} M km`, mx, my + mR + 16);
        ctx.fillText('JAMES WEBB (JWST)', jx, jy - hexR * 4.4);

        // Animated light-speed communication packets between JWST/Earth & Mars
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.moveTo(jx + hexR * 2.6, jy - hexR * 0.5); ctx.lineTo(mx - mR - 4, my); ctx.stroke();
        ctx.setLineDash([]);
        for (let k = 0; k < 3; k++) {
          const u = ((t * 0.42 + k / 3) % 1);
          ctx.fillStyle = '#fef08a'; ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 8;
          ctx.beginPath(); ctx.arc(lerp(jx + hexR * 2.6, mx - mR - 4, u), lerp(jy - hexR * 0.5, my, u), 3.6, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.restore();

        ctx.save();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.font = '800 13px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.fillText('NASA Derin Uzay & JWST', px0, panelRect.y + 28, innerW);
        ctx.font = '500 11px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        drawWrappedText(ctx, mis.focus, px0, panelRect.y + 50, innerW, 16, 3);
        ctx.restore();
        drawMetricBar(ctx, px0, panelRect.y + 116, innerW, 'Mars Mesafesi', `${fmt(dMkm, 0)} M km`, (dMkm - 55) / 345, { accent: PALETTE.amber, dark });
        drawMetricBar(ctx, px0, panelRect.y + 162, innerW, 'Işık Gecikmesi', `${fmt(lightMin, 1)} dk`, lightMin / 24, { accent: PALETTE.orange, dark });
      } else if (mIdx === 5) {
        const gKm = clamp(Number(st.galileoKm) || 23000, 2000, 24000);
        const sigMs = gKm / 299.792;
        const accCm = 15 + (gKm / 24000) * 35;

        // === ESA: GALİLEO UYDU NAVİGASYON TAKIMYILDIZI & ATOM SAATİ ÜÇGENLEMESİ ===
        ctx.save();
        drawSkyBackdrop(ctx, heroRect.x, heroRect.y, heroRect.w, heroRect.h, { mode: 'space', t, dark: true, horizonFrac: 1, radius: 14 });
        ctx.strokeStyle = PALETTE.blue; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(heroRect.x, heroRect.y, heroRect.w, heroRect.h, 14); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(heroRect.x + 1, heroRect.y + 1, heroRect.w - 2, heroRect.h - 2, 13); ctx.clip();

        const cx = heroRect.x + heroRect.w * 0.50;
        const cy = heroRect.y + heroRect.h * 0.52;
        const eR = Math.min(heroRect.w, heroRect.h) * 0.21;
        const oR = eR * missionOrbit(gKm, t, true).radius;

        // Shaded Earth Globe
        const eG = ctx.createRadialGradient(cx - eR * 0.35, cy - eR * 0.3, 4, cx, cy, eR);
        eG.addColorStop(0, '#38bdf8'); eG.addColorStop(0.55, '#1d4ed8'); eG.addColorStop(1, '#0f172a');
        ctx.fillStyle = eG; ctx.beginPath(); ctx.arc(cx, cy, eR, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, eR + 3, 0, Math.PI * 2); ctx.stroke();
        // Ground receiver station crosshair on Europe/Anatolia
        const rx = cx + eR * 0.24, ry = cy - eR * 0.28;
        ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(rx, ry, 4.5, 0, Math.PI * 2); ctx.fill();

        // 3 Inclined Galileo Orbital Planes + 3 Active Satellites Triangulating Ground Station
        const tilts = [-0.52, 0.0, 0.52];
        tilts.forEach((tilt, idx) => {
          ctx.save();
          ctx.translate(cx, cy); ctx.rotate(tilt);
          ctx.strokeStyle = 'rgba(96, 165, 250, 0.30)'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.ellipse(0, 0, oR, oR * 0.54, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          const a = missionOrbit(gKm, t, true, idx).angle;
          const lx = Math.cos(a) * oR, ly = Math.sin(a) * oR * 0.54;
          const sx = cx + lx * Math.cos(tilt) - ly * Math.sin(tilt);
          const sy = cy + lx * Math.sin(tilt) + ly * Math.cos(tilt);
          // Synchronized atomic-clock triangulation beam to ground receiver
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(rx, ry); ctx.stroke();
          const pU = ((t * 1.1 + idx * 0.33) % 1);
          ctx.fillStyle = '#67e8f9';
          ctx.beginPath(); ctx.arc(lerp(sx, rx, pU), lerp(sy, ry, pU), 3, 0, Math.PI * 2); ctx.fill();
          // Galileo satellite body + blue solar wings
          ctx.fillStyle = '#1d4ed8'; ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 1;
          ctx.fillRect(sx - 18, sy - 3, 12, 6); ctx.fillRect(sx + 6, sy - 3, 12, 6);
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(sx - 5, sy - 5, 10, 10);
        });
        ctx.font = '700 10px "JetBrains Mono", monospace'; ctx.fillStyle = '#bfdbfe'; ctx.textAlign = 'left';
        ctx.fillText(`ESA GALİLEO GNSS · 3 UYDU ÜÇGENLEME · ${fmt(sigMs, 1)} ms`, heroRect.x + 14, heroRect.y + 20);
        ctx.restore();

        ctx.save();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.font = '800 13px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.fillText('ESA Galileo & Ariane', px0, panelRect.y + 28, innerW);
        ctx.font = '500 11px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        drawWrappedText(ctx, mis.focus, px0, panelRect.y + 50, innerW, 16, 3);
        ctx.restore();
        drawMetricBar(ctx, px0, panelRect.y + 116, innerW, 'Galileo İrtifası', `${fmt(gKm, 0)} km`, (gKm - 2000) / 22000, { accent: PALETTE.blue, dark });
        drawMetricBar(ctx, px0, panelRect.y + 162, innerW, 'Sinyal Gecikmesi', `${fmt(sigMs, 1)} ms`, sigMs / 85, { accent: PALETTE.cyan, dark });
        drawMetricBar(ctx, px0, panelRect.y + 208, innerW, 'Konum Hassasiyeti', `${fmt(accCm, 0)} cm`, 1 - accCm / 60, { accent: PALETTE.emerald, dark });
      } else {
        const tev = clamp(Number(st.beamTeV) || 9.0, 2, 14);
        const tracks = Math.round(12 + tev * 2.8);

        // === CERN · LHC: 12-SEKTÖRLÜ CMS/ATLAS DEDEKTÖR KESİTİ & KALORİMETRE ENERJİ KULELERİ ===
        ctx.save();
        const cBg = ctx.createRadialGradient(heroRect.x + heroRect.w * 0.5, heroRect.y + heroRect.h * 0.5, 16, heroRect.x + heroRect.w * 0.5, heroRect.y + heroRect.h * 0.5, heroRect.w * 0.6);
        cBg.addColorStop(0, '#0f172a'); cBg.addColorStop(1, '#040710');
        ctx.fillStyle = cBg;
        ctx.strokeStyle = PALETTE.violet;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(heroRect.x, heroRect.y, heroRect.w, heroRect.h, 14); ctx.fill(); ctx.stroke();

        const cx = heroRect.x + heroRect.w * 0.52;
        const cy = heroRect.y + heroRect.h * 0.50;
        const maxR = Math.min(heroRect.w * 0.42, heroRect.h * 0.44);

        // 12-sided octagonal CMS/ATLAS red-iron muon return yoke segments
        for (let s = 0; s < 12; s++) {
          const a0 = (s / 12) * Math.PI * 2;
          const a1 = ((s + 1) / 12) * Math.PI * 2;
          ctx.fillStyle = s % 2 === 0 ? '#4c1d24' : '#3b151c';
          ctx.strokeStyle = '#9f1239'; ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cx, cy, maxR, a0, a1);
          ctx.arc(cx, cy, maxR * 0.78, a1, a0, true);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }

        // Superconducting solenoid coil (metallic ring) + Hadronic & EM Calorimeters + Silicon Tracker
        [
          { r: 0.76, fill: '#1e293b', stroke: '#94a3b8', lw: 3.5 },
          { r: 0.68, fill: '#312e81', stroke: '#818cf8', lw: 1.8 },
          { r: 0.50, fill: '#0c2340', stroke: '#38bdf8', lw: 1.6 },
          { r: 0.30, fill: '#060c18', stroke: '#f59e0b', lw: 1.5 }
        ].forEach((rg) => {
          ctx.fillStyle = rg.fill; ctx.strokeStyle = rg.stroke; ctx.lineWidth = rg.lw;
          ctx.beginPath(); ctx.arc(cx, cy, maxR * rg.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });

        // Radial calorimeter sector lines + live glowing energy-deposit towers
        const nSectors = 24;
        for (let s = 0; s < nSectors; s++) {
          const a = (s / nSectors) * Math.PI * 2;
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)'; ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * maxR * 0.30, cy + Math.sin(a) * maxR * 0.30);
          ctx.lineTo(cx + Math.cos(a) * maxR * 0.76, cy + Math.sin(a) * maxR * 0.76);
          ctx.stroke();
          // Energy deposit glow on active hit cells
          if ((s * 7 + Math.floor(t * 2)) % 5 === 0) {
            const towerH = (0.08 + (tev / 14) * 0.14) * maxR;
            ctx.strokeStyle = s % 2 === 0 ? '#fbbf24' : '#38bdf8';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * maxR * 0.51, cy + Math.sin(a) * maxR * 0.51);
            ctx.lineTo(cx + Math.cos(a) * (maxR * 0.51 + towerH), cy + Math.sin(a) * (maxR * 0.51 + towerH));
            ctx.stroke();
          }
        }

        // Magnetic-field curved particle tracks radiating from beam-pipe collision vertex
        const nDraw = Math.min(tracks, 38);
        for (let k = 0; k < nDraw; k++) {
          const a = (k / nDraw) * Math.PI * 2 + t * 0.28;
          const isMuon = k % 5 === 0;
          const rMax = (isMuon ? 0.96 : (0.46 + ((k * 29) % 10) * 0.032)) * maxR;
          const bend = (k % 2 === 0 ? 1 : -1) * (isMuon ? 0.16 : 0.38);
          ctx.strokeStyle = isMuon ? '#f43f5e' : (k % 3 === 0 ? '#fbbf24' : (k % 3 === 1 ? '#38bdf8' : '#c084fc'));
          ctx.lineWidth = isMuon ? 2.4 : 1.7;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(
            cx + Math.cos(a + bend) * rMax * 0.56,
            cy + Math.sin(a + bend) * rMax * 0.56,
            cx + Math.cos(a) * rMax,
            cy + Math.sin(a) * rMax
          );
          ctx.stroke();
        }

        // Central proton-proton collision flash
        const fg = ctx.createRadialGradient(cx, cy, 1, cx, cy, 16);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.45, '#fde047');
        fg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill();

        // Compact detector layer legend on left margin
        ctx.font = '700 9.5px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        [
          { col: '#f43f5e', lbl: 'Müon Odaları' },
          { col: '#818cf8', lbl: 'Hadron Kalorimetresi' },
          { col: '#38bdf8', lbl: 'EM Kalorimetre' },
          { col: '#fbbf24', lbl: 'Silisyum İzleyici' }
        ].forEach((it, idx) => {
          const ly = heroRect.y + 18 + idx * 17;
          ctx.fillStyle = it.col;
          ctx.beginPath(); ctx.arc(heroRect.x + 14, ly, 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#cbd5e1';
          ctx.fillText(it.lbl, heroRect.x + 23, ly);
        });
        ctx.restore();

        ctx.save();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.font = '800 13px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.fillText('CERN Dedektör Analizi', px0, panelRect.y + 28, innerW);
        ctx.font = '500 11px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        drawWrappedText(ctx, mis.focus, px0, panelRect.y + 50, innerW, 16, 3);
        ctx.restore();
        drawMetricBar(ctx, px0, panelRect.y + 116, innerW, 'Demet Enerjisi', `${fmt(tev, 1)} TeV`, tev / 15, { accent: PALETTE.violet, dark });
        drawMetricBar(ctx, px0, panelRect.y + 162, innerW, 'Algılanan İz', `${tracks} iz`, tracks / 55, { accent: PALETTE.cyan, dark });
      }

      // Draw station's linked physics sub-branches at bottom of right panel (covering all 8 across the 7 centers)
      const stationBranches = [
        [2, 3, 4, 0], // ASELSAN: Elektromanyetizma, Optik, Katı Hâl, Mekanik
        [5, 4, 3, 2], // TÜBİTAK: Atom, Katı Hâl, Optik, Elektromanyetizma
        [6, 1, 7, 2], // TENMAK: Nükleer, Termodinamik, Yüksek Enerji & Plazma, Elektromanyetizma
        [0, 2, 3, 4], // TUA: Mekanik, Elektromanyetizma, Optik, Katı Hâl
        [3, 0, 1, 7], // NASA: Optik, Mekanik, Termodinamik, Yüksek Enerji & Plazma
        [0, 5, 2, 4], // ESA: Mekanik, Atom, Elektromanyetizma, Katı Hâl
        [7, 6, 5, 2]  // CERN: Yüksek Enerji & Plazma, Nükleer, Atom, Elektromanyetizma
      ][mIdx];
      const brBoxY = panelRect.y + panelRect.h - 58;
      if (brBoxY > panelRect.y + 205) {
        ctx.save();
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.18)' : 'rgba(15,23,42,0.10)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px0, brBoxY - 6); ctx.lineTo(px0 + innerW, brBoxY - 6); ctx.stroke();
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.font = '700 9px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
        ctx.fillText('İLGİLİ FİZİK ALT DALLARI (4/8)', px0, brBoxY);
        const cg = 5;
        const cw = (innerW - cg) * 0.5;
        stationBranches.forEach((bi, idx) => {
          const br = BRANCHES_ALT[bi];
          const bx = px0 + (idx % 2) * (cw + cg);
          const by = brBoxY + 14 + Math.floor(idx / 2) * 20;
          ctx.fillStyle = `${br.color}20`;
          ctx.strokeStyle = `${br.color}aa`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.roundRect(bx, by, cw, 16, 4); ctx.fill(); ctx.stroke();
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = '700 8.5px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
          ctx.fillText(br.name.replace('Yüksek Enerji ve ', ''), bx + cw * 0.5, by + 8.5, cw - 6);
        });
        ctx.restore();
      }
    }
  }
];
