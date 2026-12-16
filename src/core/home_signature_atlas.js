/**
 * Çevrimdışı marka işareti, tek kalınlık geometrik SVG ikonlar,
 * "Mizan Galerisi" anasayfa bölümleri, keşif modülü dizini,
 * 3B mekan vitrinleri ve bilim insanı seçkisi.
 */

export const BRAND_ROSETTE_SVG =
  '<svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M16 2.25 L20.03 6.28 L25.72 6.28 L25.72 11.97 L29.75 16 L25.72 20.03 L25.72 25.72 L20.03 25.72 L16 29.75 L11.97 25.72 L6.28 25.72 L6.28 20.03 L2.25 16 L6.28 11.97 L6.28 6.28 L11.97 6.28 Z"/>' +
  '<ellipse cx="16" cy="16" rx="9" ry="3.85" transform="rotate(45 16 16)"/>' +
  '<ellipse cx="16" cy="16" rx="9" ry="3.85" transform="rotate(-45 16 16)"/>' +
  '<circle cx="16" cy="16" r="1.75" fill="var(--rs-accent, #D8AD55)" stroke="none"/>' +
  '</svg>';

// Geriye dönük uyumluluk için takma ad
export const BRAND_ASTROLABE_SVG = BRAND_ROSETTE_SVG;

export const DISCOVERY_MODE_ICONS = Object.freeze({
  collide:
    '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="6.25" cy="10" r="4"/>' +
    '<path d="M10.25 10 C11.62 4.67 12.63 4.67 14 10 C15.37 15.33 16.38 15.33 17.75 10"/>' +
    '<circle cx="10.25" cy="10" r="1.55" fill="var(--rs-accent, currentColor)" stroke="none"/>' +
    '</svg>',
  'break-laws':
    '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="10" cy="10" r="5.5" stroke-dasharray="2.1 2.4" opacity="0.45"/>' +
    '<ellipse cx="10" cy="10" rx="7.4" ry="3.45" transform="rotate(-30 10 10)"/>' +
    '<circle cx="16.41" cy="6.3" r="1.6" fill="var(--rs-accent, currentColor)" stroke="none"/>' +
    '</svg>',
  duels:
    '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M10 3.25 V6.25 M10 13.75 V16.75"/>' +
    '<path d="M2.25 10 H6.5 M4.35 7.6 L6.75 10 L4.35 12.4"/>' +
    '<path d="M17.75 10 H13.5 M15.65 7.6 L13.25 10 L15.65 12.4"/>' +
    '<circle cx="10" cy="10" r="1.55" fill="var(--rs-accent, currentColor)" stroke="none"/>' +
    '</svg>',
  forensics:
    '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M10 3.5 L15.75 15.25 H4.25 Z"/>' +
    '<path d="M2.25 11.6 L6.72 10.2"/>' +
    '<path d="M13.28 10.2 L17.75 11"/>' +
    '<path d="M13.91 11.5 L17.75 13.8" stroke="var(--rs-accent, currentColor)"/>' +
    '<circle cx="6.72" cy="10.2" r="1.35" fill="var(--rs-accent, currentColor)" stroke="none"/>' +
    '</svg>',
  sketch:
    '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3.25 16.5 L16.75 12.75"/>' +
    '<path d="M3 4.25 Q7.25 4.5 9.25 14.83 Q11.35 8.1 16.5 5.25"/>' +
    '<path d="M14.08 4.87 L16.5 5.25 L15.54 7.5"/>' +
    '<circle cx="9.25" cy="14.83" r="1.55" fill="var(--rs-accent, currentColor)" stroke="none"/>' +
    '</svg>',
  metro:
    '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M2.25 13.25 H4.75 M8.75 13.25 H17.75"/>' +
    '<path d="M8.16 11.84 L12.34 7.66 M15.75 6.25 H17.75"/>' +
    '<circle cx="6.75" cy="13.25" r="2"/>' +
    '<circle cx="13.75" cy="6.25" r="2"/>' +
    '<circle cx="13.75" cy="13.25" r="1.55" fill="var(--rs-accent, currentColor)" stroke="none"/>' +
    '</svg>',
  reality:
    '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="3.6" cy="10" r="1.55" fill="var(--rs-accent, currentColor)" stroke="none"/>' +
    '<path d="M6.59 7.49 A3.9 3.9 0 0 1 6.59 12.51 M9.04 5.59 A7 7 0 0 1 9.04 14.41 M11.67 3.92 A10.1 10.1 0 0 1 11.67 16.08"/>' +
    '<path d="M14.8 3.75 H17.1 V16.25 H14.8" opacity="0.5"/>' +
    '</svg>',
});

export const UI_ICONS = Object.freeze({
  backArrow:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M13 8 H3.25 M7.25 4 L3.25 8 L7.25 12"/>' +
    '</svg>',
  arrowRight:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 8 H12.75 M8.75 4 L12.75 8 L8.75 12"/>' +
    '</svg>',
  arrowUpRight:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4.5 11.5 L11.5 4.5 M6 4.5 H11.5 V10"/>' +
    '</svg>',
  panelToggle:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="2" y="2.75" width="12" height="10.5" rx="1.75"/>' +
    '<path d="M9.75 2.75 V13.25"/>' +
    '</svg>',
  expand:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M9.5 2.5 H13.5 V6.5 M13.25 2.75 L9.25 6.75 M6.5 13.5 H2.5 V9.5 M2.75 13.25 L6.75 9.25"/>' +
    '</svg>',
  shrink:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M9.5 2.75 V6.5 H13.25 M13.5 2.5 L9.5 6.5 M6.5 13.25 V9.5 H2.75 M2.5 13.5 L6.5 9.5"/>' +
    '</svg>',
  sun:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="8" cy="8" r="2.45"/>' +
    '<path d="M12.75 8 L13.85 8 M11.36 11.36 L12.14 12.14 M8 12.75 L8 13.85 M4.64 11.36 L3.86 12.14 M3.25 8 L2.15 8 M4.64 4.64 L3.86 3.86 M8 3.25 L8 2.15 M11.36 4.64 L12.14 3.86"/>' +
    '</svg>',
  moon:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M13.41 9.56 A5.45 5.45 0 1 1 6.74 2.89 A4.95 4.95 0 0 0 13.41 9.56 Z"/>' +
    '</svg>',
});

export const SIGNATURE_CHAPTERS = Object.freeze([
  Object.freeze({
    id: 'pendulum',
    tabLabel: 'Sarkaç',
    image: 'assets/home/stage-pendulum.jpg',
    objectPosition: '62% 48%',
    alt: 'Koyu çam yeşili gözlem odasında pirinç sarkaç küreleri ve milimetrik ölçü çubuğu',
    title: 'Dengede salınan zaman.',
    lead: 'Etkileşimli lise fiziği deneyleri ve ayrı tam ekran keşif laboratuvarı, tamamen çevrimdışı.',
    simCode: 'FİZ.10.4.1',
    simLabel: 'Periyodik Hareketler: Basit Sarkaç ve Yay Sarkacı',
    attribution: 'Galileo ve Huygens',
  }),
  Object.freeze({
    id: 'prism',
    tabLabel: 'Prizma',
    image: 'assets/home/stage-prism.jpg',
    objectPosition: '62% 50%',
    alt: 'Karanlık optik düzlemde beyaz ışık demetini tayfa ayıran kristal üçgen prizma',
    title: 'Işığı tayfına ayır.',
    lead: 'Geliş açısını ve kırılma indisini değiştirerek renk ayrışmasını ve tam yansımayı izle.',
    simCode: 'FİZ.11.3.8',
    simLabel: 'Prizmalar ve Birleşik Sistemlerde Işın Yolu',
    attribution: "İbnü'l-Heysem ve Newton",
  }),
  Object.freeze({
    id: 'wave',
    tabLabel: 'Girişim',
    image: 'assets/home/stage-wave.jpg',
    objectPosition: '50% 50%',
    alt: 'Üstten görünümde iki kaynaklı su dalgası tankında turkuaz girişim desenleri',
    title: 'İki kaynak, canlı desen.',
    lead: 'Su dalgalarında yapıcı tepeleri, düğüm hiperbollerini ve kırınımı yüzeyde incele.',
    simCode: 'FİZ.12.3.2',
    simLabel: 'Su Dalgalarında Girişim',
    attribution: 'Huygens ve Young',
  }),
  Object.freeze({
    id: 'cezeri',
    tabLabel: 'Otomat',
    image: 'assets/home/stage-cezeri.jpg',
    objectPosition: '68% 42%',
    alt: 'Müze ışığında pirinç tavus kuşlu su otomatı ve dövme bakır hazne',
    title: 'Düzenekten yasaya.',
    lead: "El-Cezeri'nin hidro-mekanik saatlerinden kaldırma kuvvetine ve sıvı dengesine uzanan deneyler.",
    simCode: 'FİZ.9.3.5',
    simLabel: 'Kaldırma Kuvvetini Etkileyen Değişkenler (Arşimet İlkesi)',
    attribution: 'El-Cezeri ve Arşimet',
  }),
]);

export const SIGNATURE_GRADES = Object.freeze([
  Object.freeze({ grade: '9', title: '9. Sınıf', summary: 'Hareket, basınç ve kaldırma, enerji' }),
  Object.freeze({ grade: '10', title: '10. Sınıf', summary: 'Kuvvet, elektrik devreleri, dalgalar' }),
  Object.freeze({ grade: '11', title: '11. Sınıf', summary: 'Atışlar, manyetizma ve optik' }),
  Object.freeze({ grade: '12', title: '12. Sınıf', summary: 'Çembersel hareket, girişim ve modern fizik' }),
]);

export const SIGNATURE_DISCOVERY_ITEMS = Object.freeze([
  Object.freeze({ id: 'collide', title: 'Çarpıştır', summary: 'İki fizik yasasını yan yana sına' }),
  Object.freeze({ id: 'break-laws', title: 'Doğayı boz', summary: 'Temel sabitleri değiştirip sonucu gör' }),
  Object.freeze({ id: 'duels', title: 'Düello', summary: 'Tarihsel rakip teorileri karşılaştır' }),
  Object.freeze({ id: 'forensics', title: 'Vaka çöz', summary: 'İzlerden ve grafikten yasayı çıkar' }),
  Object.freeze({ id: 'sketch', title: 'Çiz ve bırak', summary: 'Kendi rampanı, aynanı ve yükünü çiz' }),
  Object.freeze({ id: 'metro', title: 'Metro', summary: 'Bağlantılı kavram ağı' }),
  Object.freeze({ id: 'reality', title: 'Gerçek dünya', summary: 'Ses, video ve hareket sensörü analizi' }),
]);

export function formatSignatureChapterLead(chapter, simCount) {
  if (chapter?.id === 'pendulum' && Number(simCount) > 0) {
    return `${Number(simCount)} etkileşimli lise fiziği deneyi ve ayrı tam ekran keşif laboratuvarı, tamamen çevrimdışı.`;
  }
  return chapter?.lead || '';
}

export function formatSignatureDiscoverySummary(item, simCount) {
  if (item?.id === 'metro' && Number(simCount) > 0) {
    return `${Number(simCount)} deneylik bağlantılı kavram ağı`;
  }
  return item?.summary || '';
}

export const SIGNATURE_DISCOVERY_GATE_IMAGE = Object.freeze({
  src: 'assets/home/stage-wave.jpg',
  alt: 'İki kaynaklı karanlık oda dalga tankında oluşan parlak turkuaz girişim halkaları',
});

export const SIGNATURE_STAGES = Object.freeze([
  Object.freeze({
    action: 'city',
    title: '3B Fizik Şehri',
    caption: 'Etkileşimli binalarda deney istasyonlarını gez',
    image: 'assets/home/turkiye-relief-stage.jpg',
    alt: '3B Fizik Şehri görünümü',
  }),
  Object.freeze({
    action: 'museum',
    title: 'Bilim Tarihi Müzesi',
    caption: 'Tarihsel düzenekler ve bilim insanı galerisi',
    image: 'assets/home/cezeri-book-stage.jpg',
    alt: 'Bilim Tarihi Müzesi görünümü',
  }),
  Object.freeze({
    action: 'tua',
    title: 'Uzay Ajansı 3B',
    caption: 'Görev merkezi, uydu yörüngeleri ve uzay fiziği',
    image: 'assets/home/tua-space-stage.jpg',
    alt: 'Uzay Ajansı 3B görünümü',
  }),
  Object.freeze({
    action: 'ty100',
    title: 'Teknoloji Müzesi 3B',
    caption: 'Mühendislik, havacılık ve modern teknoloji galerisi',
    image: 'assets/home/tech-museum-stage.jpg',
    alt: 'Teknoloji Müzesi 3B görünümü',
  }),
]);

export const SIGNATURE_WORKSHOP_LINKS = Object.freeze([
  Object.freeze({
    action: 'sandbox',
    title: 'Deneyap Atölyesi',
    caption: 'Kendi elektrik devreni, optik düzeneğini veya mekanik sistemini kur.',
  }),
  Object.freeze({
    action: 'missions',
    title: 'Deney görevleri',
    caption: 'Ölçüm topla, tahminini kur ve verilerle doğrula.',
  }),
]);

export const SIGNATURE_SCHOLARS = Object.freeze([
  Object.freeze({
    id: 'ibnul-heysem',
    name: "İbnü'l-Heysem",
    years: '965–1040',
    field: 'Optik',
    portrait: 'assets/scientists/portraits/ibnul-heysem.jpg',
    simCode: 'FİZ.11.3.5',
    simTitle: 'Snell Yasası ve Tam Yansıma',
    grade: '11',
    summary: 'Işığın kırılmasını ve gözün görme mekanizmasını deneyle kanıtladı.',
  }),
  Object.freeze({
    id: 'el-cezeri',
    name: 'El-Cezeri',
    years: '1136–1206',
    field: 'Mekanik',
    portrait: 'assets/scientists/portraits/el-cezeri.jpg',
    simCode: 'FİZ.12.1.1',
    simTitle: 'Tork ve Dönme Dengesi',
    grade: '12',
    summary: 'Krank, dişli ve su gücüyle çalışan dengeli mekanizmalar tasarladı.',
  }),
  Object.freeze({
    id: 'arsimet',
    name: 'Arşimet',
    years: 'MÖ 287–212',
    field: 'Akışkanlar',
    portrait: 'assets/scientists/portraits/arsimet.jpg',
    simCode: 'FİZ.9.3.5',
    simTitle: 'Kaldırma Kuvvetini Etkileyen Değişkenler (Arşimet İlkesi)',
    grade: '9',
    summary: 'Sıvı içindeki cismin taşırdığı ağırlıkla kaldırma kuvvetini ilişkilendirdi.',
  }),
  Object.freeze({
    id: 'ali-kuscu',
    name: 'Ali Kuşçu',
    years: '1403–1474',
    field: 'Gök mekaniği',
    portrait: 'assets/scientists/portraits/ali-kuscu.jpg',
    simCode: 'FİZ.11.1.9',
    simTitle: 'Düzgün Çembersel Hareket: Yörünge ve Hız Vektörü',
    grade: '11',
    summary: 'Gök cisimlerinin dönme hareketlerini gözlem ve matematikle inceledi.',
  }),
  Object.freeze({
    id: 'galileo',
    name: 'Galileo Galilei',
    years: '1564–1642',
    field: 'Hareket',
    portrait: 'assets/scientists/portraits/galileo.jpg',
    simCode: 'FİZ.11.1.3-egik',
    simTitle: 'İki Boyutta Sabit İvmeli Hareket (Eğik Atış)',
    grade: '11',
    summary: 'Yatay ve düşey hareketin birbirinden bağımsız parabol çizdiğini gösterdi.',
  }),
  Object.freeze({
    id: 'newton',
    name: 'Isaac Newton',
    years: '1643–1727',
    field: 'Optik ve mekanik',
    portrait: 'assets/scientists/portraits/newton.jpg',
    simCode: 'FİZ.11.3.8',
    simTitle: 'Prizmalar ve Birleşik Sistemlerde Işın Yolu',
    grade: '11',
    summary: 'Beyaz ışığın cam prizmada farklı kırılan renklerden oluştuğunu gösterdi.',
  }),
  Object.freeze({
    id: 'faraday',
    name: 'Michael Faraday',
    years: '1791–1867',
    field: 'Elektromanyetizma',
    portrait: 'assets/scientists/portraits/faraday.jpg',
    simCode: 'FİZ.11.2.11',
    simTitle: 'İndüksiyon Akımı ve İndüksiyon Gerilimi (Faraday–Lenz Yasaları)',
    grade: '11',
    summary: 'Değişen manyetik akının iletken telde elektrik akımı ürettiğini keşfetti.',
  }),
  Object.freeze({
    id: 'marie-curie',
    name: 'Marie Curie',
    years: '1867–1934',
    field: 'Çekirdek fiziği',
    portrait: 'assets/scientists/portraits/marie-curie.jpg',
    simCode: 'FİZ.12.4.8-radyoaktivite',
    simTitle: 'Nükleer Enerji ve Radyasyon (Radyoaktif Bozunma ve Yarı Ömür)',
    grade: '12',
    summary: 'Kendiliğinden ışıma süreçlerini ölçerek radyoaktivite kavramını tanımladı.',
  }),
  Object.freeze({
    id: 'einstein',
    name: 'Albert Einstein',
    years: '1879–1955',
    field: 'Kuantum fiziği',
    portrait: 'assets/scientists/portraits/einstein.jpg',
    simCode: 'FİZ.12.4.2',
    simTitle: 'Fotoelektrik Etki ve Foton (Fotoelektrik Olayı)',
    grade: '12',
    summary: 'Fotoelektrik etkiyi ışığın enerji paketleriyle açıkladı.',
  }),
  Object.freeze({
    id: 'feza-gursey',
    name: 'Feza Gürsey',
    years: '1921–1992',
    field: 'Parçacık fiziği',
    portrait: 'assets/scientists/portraits/feza-gursey.jpg',
    simCode: 'FİZ.12.4.6',
    simTitle: 'Standart Model ve Parçacıklar',
    grade: '12',
    summary: 'Parçacık fiziğinde simetri gruplarının matematiksel yapısına öncülük etti.',
  }),
]);

// Eski yardımcı aktarımlar (uyumluluk için korunur)
export const BENCH_MODE_ICONS = Object.freeze({
  prism: DISCOVERY_MODE_ICONS.collide,
  projectile: DISCOVERY_MODE_ICONS.sketch,
  waves: DISCOVERY_MODE_ICONS.reality,
  magnet: DISCOVERY_MODE_ICONS.metro,
});

export const VIEW_MODE_ICONS = Object.freeze({
  grid:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="2.25" y="2.25" width="4.5" height="4.5" rx="1"/>' +
    '<rect x="9.25" y="2.25" width="4.5" height="4.5" rx="1"/>' +
    '<rect x="2.25" y="9.25" width="4.5" height="4.5" rx="1"/>' +
    '<rect x="9.25" y="9.25" width="4.5" height="4.5" rx="1"/>' +
    '</svg>',
  list:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="2.75" cy="4.25" r="0.85" fill="currentColor" stroke="none"/>' +
    '<circle cx="2.75" cy="8" r="0.85" fill="currentColor" stroke="none"/>' +
    '<circle cx="2.75" cy="11.75" r="0.85" fill="currentColor" stroke="none"/>' +
    '<path d="M5.75 4.25 H13.5 M5.75 8 H13.5 M5.75 11.75 H13.5"/>' +
    '</svg>',
});

export const RESET_ICON_SVG =
  '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">' +
  '<path d="M3.5 6.2A4.9 4.9 0 1 1 3.9 10.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>' +
  '<path d="M3.2 3.2V6.3H6.3" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>' +
  '</svg>';

export const SIGNATURE_BENCH_MODES = Object.freeze([
  Object.freeze({
    id: 'prism',
    label: 'Prizma',
    simCode: 'FİZ.11.3.8',
    simTitle: 'Prizmalar ve Birleşik Sistemlerde Işın Yolu',
    attribution: "İbnü'l-Heysem ve Newton",
    hint: 'Işık kaynağını ya da prizmayı sürükle',
    paramLabel: 'Geliş açısı',
    min: 18,
    max: 76,
    step: 1,
    defaultVal: 51,
    unit: '°',
    ariaLabel: 'Prizmaya gelen ışığın geliş açısı',
  }),
]);

export function getSignatureBenchMode(modeId) {
  return SIGNATURE_BENCH_MODES.find((entry) => entry.id === modeId) || SIGNATURE_BENCH_MODES[0];
}
