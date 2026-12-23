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

export const SIGNATURE_STAGES = Object.freeze([
  Object.freeze({
    action: 'city',
    title: '3B Lise Kampüsü',
    caption: 'Bilim Lisesi, Teknoloji Vadisi ve Fizik Parkı',
    image: 'assets/home/turkiye-relief-stage.jpg',
    alt: '3B Lise Kampüsü görünümü',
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
