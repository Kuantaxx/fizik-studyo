import { createCanvasTexturePool } from './perf_optimizer.js';

const urbanSignTexturePool = createCanvasTexturePool(64);

export function clearUrbanSignTexturePool() {
  urbanSignTexturePool.clear();
}

export const URBAN_DESTINATIONS = [
  {
    id: 'transport',
    kind: 'shared',
    grade: 0,
    name: 'Ulaşım',
    shortLabel: 'ULAŞIM',
    fullName: 'Ulaşım ve Test Garajı',
    sub: 'Servis garajı · Fren şeridi · Hız ölçümü',
    holoMsg: 'Ulaşım ve Test Garajı’nda sürat, yol koşulu ve frenleme arasındaki ilişkiyi deneyebilirsin.',
    description: 'Fren şeridinde durma mesafesini ölç. Viraj deneyinde yol koşulunun güvenli dönüş süratini nasıl değiştirdiğini incele.',
    actionLabel: 'Fren deneyini aç',
    simCodes: ['FİZ.10.1.3-fren', 'FİZ.10.1.1', 'FİZ.10.1.2', 'FİZ.11.1.11-yatay', 'FİZ.12.1.3', 'FİZ.12.1.4'],
    accent: '#C8782D',
    accentHex: 0xc8782d,
    pos: [-94, 0, -44],
    campusW: 18,
    campusD: 14,
    labelY: 5.8,
    camOffset: [16, 12.5, 16],
    walkSpawn: [-82, 2.15, -44],
    walkYaw: Math.PI / 2
  },
  {
    id: 'structures',
    kind: 'shared',
    grade: 0,
    name: 'Deprem ve Yapı',
    shortLabel: 'YAPI',
    fullName: 'Deprem ve Yapı Laboratuvarı',
    sub: 'Sarsma tablası · Bina modelleri · Sismograf',
    holoMsg: 'Sarsma tablasındaki bina modellerini incele. Sarsıntı frekansının ve taban izolatörünün sonuçları nasıl değiştirdiğini karşılaştır.',
    description: 'Aynı frekansta farklı bina modellerinin tepkisini karşılaştır. Taban izolatörünü açıp salınımı yeniden ölç.',
    actionLabel: 'Sarsma tablasını aç',
    simCodes: ['FİZ.10.4.6', 'FİZ.10.4.7', 'FİZ.12.1.1', 'FİZ.12.1.2', 'FİZ.9.3.1', 'FİZ.9.3.7-kanat'],
    accent: '#237F78',
    accentHex: 0x237f78,
    pos: [94, 0, -44],
    campusW: 18,
    campusD: 14,
    labelY: 5.9,
    camOffset: [-16, 12.5, 16],
    walkSpawn: [82, 2.15, -44],
    walkYaw: -Math.PI / 2
  },
  {
    id: 'repair',
    kind: 'shared',
    grade: 0,
    name: 'Tamir ve Görev',
    shortLabel: 'ATÖLYE',
    fullName: 'Tamir ve Görev Atölyesi',
    sub: 'Tamir tezgâhı · Fizik görevleri',
    holoMsg: 'Atölyede arızalı düzenekleri inceleyebilir veya bir fizik görevi seçebilirsin.',
    description: 'Bir fizik görevi seçerek ipuçlarını incele, tahminini dene ve sonucunu ölç.',
    actionLabel: 'Görevleri aç',
    accent: '#B45442',
    accentHex: 0xb45442,
    pos: [0, 0, -82],
    campusW: 18,
    campusD: 16,
    labelY: 5.8,
    camOffset: [14, 12.5, 19],
    walkSpawn: [0, 2.15, -70.5],
    walkYaw: 0
  },
  {
    id: 'energy',
    kind: 'shared',
    grade: 0,
    name: 'Enerji Vadisi',
    shortLabel: 'ENERJİ',
    fullName: 'Enerji Vadisi ve Yenilenebilir Santral',
    sub: 'Rüzgâr türbinleri · Güneş tarlası · Hidroelektrik ve jeneratör salonu',
    holoMsg: 'Enerji Vadisi’nde rüzgâr türbinleri, güneş panelleri ve hidroelektrik düşüyle mekanik enerjinin elektriğe dönüşümünü inceleyebilirsin.',
    description: 'Mekanik enerji korunumu, güç, verim, elektromanyetik indüksiyon ve yenilenebilir enerji üretimini tek kampüste keşfet.',
    actionLabel: 'Enerji deneylerini aç',
    simCodes: ['FİZ.10.2.3', 'FİZ.10.2.4', 'FİZ.10.2.5', 'FİZ.10.3.3', 'FİZ.11.2.11', 'FİZ.11.2.12', 'FİZ.12.4.2', 'FİZ.9.4.5'],
    accent: '#059669',
    accentHex: 0x059669,
    pos: [98, 0, 82],
    campusW: 20,
    campusD: 16,
    labelY: 9.4,
    camOffset: [-17, 13.5, -18.5],
    walkSpawn: [98, 2.15, 70],
    walkYaw: Math.PI
  },
  {
    id: 'observatory',
    kind: 'shared',
    grade: 0,
    name: 'Gözlemevi',
    shortLabel: 'UZAY',
    fullName: 'Gözlemevi ve Uzay Bilimleri Üssü',
    sub: 'Döner teleskop kubbesi · Radyo çanağı · Yörünge fırlatma rampası',
    holoMsg: 'Şehrin kuzeydoğu tepesindeki Gözlemevi ve Uzay Üssü’nden atış hareketlerini, Kepler yasalarını ve evrenin yapısını inceleyebilirsin.',
    description: 'Serbest düşme, eğik atış, kütleçekim, Kepler yasaları ve modern astrofizik deneylerine buradan ulaş.',
    actionLabel: 'Uzay deneylerini aç',
    simCodes: ['FİZ.9.1.4', 'FİZ.11.1.2-düşey', 'FİZ.11.1.3', 'FİZ.11.1.3-eğik', 'FİZ.12.1.6', 'FİZ.12.4.1', 'FİZ.12.4.6', 'FİZ.12.4.7'],
    accent: '#4F46E5',
    accentHex: 0x4f46e5,
    pos: [98, 0, -82],
    campusW: 20,
    campusD: 16,
    labelY: 9.8,
    camOffset: [-17, 14.0, 20.5],
    walkSpawn: [98, 2.15, -70],
    walkYaw: 0
  },
  {
    id: 'optics',
    kind: 'shared',
    grade: 0,
    name: 'Optik Feneri',
    shortLabel: 'OPTİK',
    fullName: 'Boğaz Optik Feneri ve Dalga Merkezi',
    sub: 'Fresnel deniz feneri · Prizma pavyonu · Dalga girişim havuzu',
    holoMsg: 'Güneybatı kıyısındaki Optik Feneri’nde ışığın kırılması, mercekler, girişim ve ses dalgalarını deneyimleyebilirsin.',
    description: 'Yansıma, kırılma, mercekler, göz kusurları, çift yarık girişimi ve akustik dalga deneylerini kıyıda keşfet.',
    actionLabel: 'Optik deneylerini aç',
    simCodes: ['FİZ.11.3.2', 'FİZ.11.3.4', 'FİZ.11.3.5', 'FİZ.11.3.7', 'FİZ.11.3.9', 'FİZ.11.3.10-goz', 'FİZ.10.4.5', 'FİZ.10.4.6-ses', 'FİZ.12.3.1', 'FİZ.12.3.2', 'FİZ.12.3.5'],
    accent: '#0284C7',
    accentHex: 0x0284c7,
    pos: [-98, 0, 82],
    campusW: 20,
    campusD: 16,
    labelY: 10.6,
    camOffset: [17, 13.5, -18.5],
    walkSpawn: [-98, 2.15, 70],
    walkYaw: Math.PI
  },
  {
    id: 'aero',
    kind: 'shared',
    grade: 0,
    name: 'Rüzgâr Tüneli',
    shortLabel: 'AKIŞ',
    fullName: 'Akışkanlar ve Aerodinamik Rüzgâr Tüneli',
    sub: 'Venturi rüzgâr tüneli · Kanat profili · Basınç ve kaldırma kulesi',
    holoMsg: 'Kuzeybatı tepesindeki Akışkanlar ve Rüzgâr Tüneli’nde Bernoulli ilkesi, kanat kaldırma kuvveti, basınç ve limit hız deneylerini keşfedebilirsin.',
    description: 'Venturi akışı, uçak kanadı kaldırma kuvveti, Pascal hidroliği, barometre, manometre ve Arşimet deneyleri bu kampüste.',
    actionLabel: 'Akışkan deneylerini aç',
    simCodes: ['FİZ.9.3.7', 'FİZ.9.3.7-kanat', 'FİZ.9.3.5', 'FİZ.9.3.4', 'FİZ.9.3.4-manometre', 'FİZ.9.3.2', 'FİZ.9.3.3', 'FİZ.11.1.8'],
    accent: '#0891B2',
    accentHex: 0x0891b2,
    pos: [-98, 0, -82],
    campusW: 20,
    campusD: 16,
    labelY: 9.2,
    camOffset: [17, 13.5, 20.5],
    walkSpawn: [-98, 2.15, -70],
    walkYaw: 0
  },
  {
    id: 'pier',
    kind: 'shared',
    grade: 0,
    name: 'Vapur İskelesi',
    shortLabel: 'İSKELE',
    fullName: 'Tarihi Boğaz Vapur İskelesi ve Saat Kulesi',
    sub: 'Kemerli taş iskele · Saat kulesi · Ahşap rıhtım · Kaldırma ve hareket',
    holoMsg: 'Tarihi Boğaz İskelesi’nde vapurun bağıl hareketini, yer değiştirme–sürat ilişkisini ve Arşimet kaldırma kuvvetini keşfedebilirsin.',
    description: 'Yol, yer değiştirme, hız, bağıl hareket ve gemilerin yüzmesini açıklayan Arşimet kaldırma kuvveti deneyleri bu iskelede.',
    actionLabel: 'İskele deneylerini aç',
    simCodes: ['FİZ.9.2.6', 'FİZ.9.2.7', 'FİZ.9.3.5', 'FİZ.9.3.5-tasirma', 'FİZ.9.3.6', 'FİZ.10.1.1'],
    accent: '#B45309',
    accentHex: 0xb45309,
    pos: [-32, 0, 92],
    campusW: 16,
    campusD: 14,
    labelY: 10.6,
    camOffset: [15, 13, -18],
    walkSpawn: [-32, 2.15, 81],
    walkYaw: Math.PI
  },
  {
    id: 'ferris',
    kind: 'shared',
    grade: 0,
    name: 'Mekanik Park',
    shortLabel: 'LUNAPARK',
    fullName: 'Mekanik Lunapark · Dönme Dolap ve Enerji Pisti',
    sub: 'Işıklı dönme dolap · Çembersel hareket · Enerji dönüşüm rayı',
    holoMsg: 'Mekanik Lunapark’taki dev dönme dolapta düzgün çembersel hareketi, döngülü hız treninde ise mekanik enerji korunumunu inceleyebilirsin.',
    description: 'Merkezcil kuvvet, çembersel hareket, açısal momentum ve potansiyel–kinetik enerji dönüşümü deneylerini keşfet.',
    actionLabel: 'Mekanik deneylerini aç',
    simCodes: ['FİZ.11.1.9', 'FİZ.11.1.11-konik', 'FİZ.10.2.3', 'FİZ.12.2.5', 'FİZ.12.2.6', 'FİZ.12.1.6'],
    accent: '#E11D48',
    accentHex: 0xe11d48,
    pos: [-120, 0, 46],
    campusW: 18,
    campusD: 16,
    labelY: 14.5,
    camOffset: [20, 15, 18],
    walkSpawn: [-107, 2.15, 46],
    walkYaw: Math.PI / 2
  },
  {
    id: 'amphitheater',
    kind: 'shared',
    grade: 0,
    name: 'Akustik Amfi',
    shortLabel: 'AMFİ',
    fullName: 'Boğaz Akustik Konser Amfisi ve Yankı Salonu',
    sub: 'Kademeli taş amfi · Ahşap yankı kabuğu · Ses dalgası halkaları',
    holoMsg: 'Boğaz kıyısındaki Akustik Amfi’de ses dalgalarının yayılmasını, yankı ve rezonansı, dalga girişimini deneyimleyebilirsin.',
    description: 'Enine ve boyuna dalgalar, sesin farklı ortamlarda yayılması, rezonans ve dalga girişimi deneyleri burada.',
    actionLabel: 'Ses deneylerini aç',
    simCodes: ['FİZ.10.4.6-ses', 'FİZ.10.4.2', 'FİZ.10.4.3', 'FİZ.10.4.4-ortam', 'FİZ.10.4.4-girisim', 'FİZ.12.3.7'],
    accent: '#7C3AED',
    accentHex: 0x7c3aed,
    pos: [50, 0, 88],
    campusW: 18,
    campusD: 14,
    labelY: 8.6,
    camOffset: [-16, 13, -18],
    walkSpawn: [50, 2.15, 77],
    walkYaw: Math.PI
  }
];

function buildSign(THREE, parent, label, x, y, z, width, height, color) {
  const texture = urbanSignTexturePool.getOrCreate(`${label}|${color}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 160;
    const context = canvas.getContext('2d');
    context.fillStyle = '#263a42';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = color;
    context.fillRect(0, 0, 19, canvas.height);
    context.fillStyle = '#f9f6eb';
    context.font = 'bold 58px sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label, (canvas.width + 19) / 2, canvas.height / 2, canvas.width - 75);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: 0.13,
    roughness: 0.8
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  sign.position.set(x, y, z);
  sign.name = label;
  parent.add(sign);
}

function buildTransport(box, mats) {
  const { concrete, cream, slate, glass, zinc, accent, asphalt, roadPaint } = mats;

  // Workshop bays face the forecourt. The low control room overlooks the test lane.
  box(concrete, 0, 0.39, -2.9, 11.1, 0.18, 6.15);
  box(slate, 0, 1.94, -5.75, 10.6, 3.1, 0.35);
  box(zinc, 0, 3.68, -2.9, 11.25, 0.38, 6.35);
  box(accent, 0, 3.57, 0.305, 11.25, 0.17, 0.11);
  for (const x of [-5.2, -1.75, 1.75, 5.2]) {
    box(cream, x, 1.93, 0.03, 0.24, 3.1, 0.36);
    box(glass, x, 3.19, 0.22, 0.36, 0.33, 0.11);
  }
  for (const side of [-1, 1]) {
    box(cream, side * 5.17, 1.53, -2.9, 0.28, 2.3, 5.55);
    box(glass, side * 5.19, 3.02, -2.9, 0.19, 0.74, 5.35);
  }
  for (const x of [-3.48, 0, 3.48]) {
    box(slate, x, 2.35, -0.05, 2.92, 0.29, 0.24);
    for (const side of [-1, 1]) {
      box(roadPaint, x + side * 1.35, 0.49, -1.85, 0.07, 0.02, 3.1);
    }
  }
  box(cream, -3.48, 1.27, -1.9, 2.83, 1.58, 0.13);
  for (let row = 0; row < 5; row++) {
    box(zinc, -3.48, 0.66 + row * 0.32, -1.81, 2.82, 0.035, 0.06);
  }
  box(accent, 0, 0.76, -2.35, 1.72, 0.55, 2.98);
  box(glass, 0, 1.17, -2.61, 1.51, 0.37, 1.51);
  for (const x of [-0.81, 0.81]) {
    for (const z of [-3.3, -1.4]) {
      box(slate, x, 0.57, z, 0.25, 0.39, 0.59);
    }
    box(cream, x * 0.78, 0.83, -0.84, 0.41, 0.11, 0.09);
  }

  // The short painted lane gives the yard the appearance of a braking test site.
  box(asphalt, 2.78, 0.275, 4.38, 3.8, 0.08, 7.2);
  for (const x of [1.12, 4.44]) {
    box(roadPaint, x, 0.318, 4.38, 0.085, 0.012, 7.07);
  }
  for (const z of [1.2, 3.4, 5.6, 7.8]) {
    box(roadPaint, 2.78, 0.318, z, 3.2, 0.012, 0.104);
  }
  for (const x of [0.83, 4.73]) {
    box(slate, x, 0.87, 4.64, 0.14, 1.12, 0.14);
    box(accent, x, 1.44, 4.64, 0.26, 0.19, 0.26);
  }
  return {
    sign: ['TEST GARAJI', 0, 3.57, 0.4, 6.1, 0.61],
    obstacles: [{ minX: -5.43, maxX: 5.43, minZ: -6.08, maxZ: 0.42 }]
  };
}

function buildStructures(box, mats) {
  const { concrete, cream, slate, glass, zinc, accent, timber, paving } = mats;

  // Precast piers, full-height glazing and a projecting lab canopy.
  box(concrete, 0, 0.43, -2.65, 11.35, 0.26, 6.0);
  box(cream, 0, 2.15, -5.45, 10.9, 3.47, 0.36);
  box(cream, 0, 4.02, -2.65, 11.35, 0.37, 6.2);
  box(zinc, 0, 3.05, 0.65, 11.6, 0.22, 1.18);
  box(cream, 0, 3.84, 0.47, 11.4, 0.46, 0.30);
  for (const x of [-5.24, -2.6, 0, 2.6, 5.24]) {
    box(cream, x, 1.94, 0.29, 0.23, 3.2, 0.35);
  }
  for (const x of [-3.9, -1.3, 1.3, 3.9]) {
    box(glass, x, 2.03, 0.19, 2.36, 2.76, 0.095);
    box(zinc, x, 2.52, 0.26, 2.36, 0.095, 0.12);
  }
  for (const side of [-1, 1]) {
    box(cream, side * 5.32, 2.0, -2.65, 0.38, 3.35, 5.6);
    box(glass, side * 5.55, 2.59, -2.65, 0.10, 1.1, 3.12);
  }
  box(accent, 0, 4.24, 0.46, 8.35, 0.10, 0.11);

  // Two outdoor samples share one platform. Leave the left-hand walk-through clear.
  box(paving, 0.96, 0.325, 3.78, 7.6, 0.17, 3.2);
  box(zinc, 0.96, 0.52, 3.77, 6.5, 0.21, 2.52);
  box(concrete, 0.96, 0.72, 3.77, 6.08, 0.2, 2.34);
  for (const [x, floors] of [[-0.48, 3], [2.63, 5]]) {
    box(slate, x, 0.845, 3.77, 1.7, 0.06, 1.45);
    for (const dx of [-0.63, 0.63]) {
      for (const dz of [-0.49, 0.49]) {
        box(zinc, x + dx, 0.88 + floors * 0.24, 3.77 + dz, 0.09, floors * 0.49, 0.09);
      }
    }
    for (let floor = 1; floor <= floors; floor++) {
      box(timber, x, 0.89 + floor * 0.49, 3.77, 1.46, 0.09, 1.18);
    }
  }
  for (const x of [-1.17, 0.22, 1.94, 3.33]) {
    box(accent, x, 0.855, 3.77, 0.21, 0.09, 1.25);
  }
  return {
    sign: ['DEPREM VE YAPI', 0, 3.85, 0.68, 7.7, 0.61],
    obstacles: [
      { minX: -5.58, maxX: 5.58, minZ: -5.76, maxZ: 0.47 },
      { minX: -2.84, maxX: 4.76, minZ: 2.19, maxZ: 5.36 }
    ]
  };
}

function buildRepair(box, mats) {
  const { concrete, cream, slate, glass, zinc, accent, timber, brick } = mats;

  // Brick piers, clerestory windows and two timber workbenches identify the workshop.
  box(concrete, 0, 0.4, -2.76, 12.15, 0.2, 5.85);
  box(brick, 0, 1.94, -5.5, 11.9, 3.16, 0.4);
  box(brick, 0, 3.55, 0.01, 12, 0.5, 0.46);
  box(cream, 0, 3.77, -2.73, 12.45, 0.19, 6.18);
  box(zinc, 0, 3.95, -2.81, 11.93, 0.25, 5.76);
  box(glass, 0, 4.135, -2.96, 8.2, 0.16, 1.45);
  box(accent, 0, 3.35, 0.79, 12.15, 0.13, 1.13);
  for (const x of [-5.8, -2.0, 2.0, 5.8]) {
    box(brick, x, 1.86, 0, 0.36, 3.01, 0.44);
  }
  for (const side of [-1, 1]) {
    box(brick, side * 5.8, 1.86, -2.75, 0.37, 3.03, 5.4);
    box(glass, side * 3.9, 1.86, -0.09, 3.39, 2.72, 0.12);
    box(zinc, side * 3.9, 1.23, 0.01, 3.42, 0.09, 0.12);
    box(zinc, side * 3.9, 2.32, 0.01, 3.42, 0.09, 0.12);
    box(slate, side * 3.9, 1.86, 0.01, 0.09, 2.8, 0.12);
    box(cream, side * 3.9, 1.05, 2.17, 2.35, 0.12, 0.94);
    for (const dx of [-0.97, 0.97]) {
      box(slate, side * 3.9 + dx, 0.67, 2.17, 0.11, 0.72, 0.76);
    }
    box(timber, side * 3.9, 1.18, 2.17, 2.2, 0.14, 0.92);
    box(accent, side * 3.9 + 0.48, 1.36, 2.17, 0.55, 0.26, 0.49);
  }
  box(glass, 0, 1.78, 0.09, 2.16, 2.42, 0.10);
  box(slate, 0, 1.78, 0.19, 0.11, 2.5, 0.11);
  box(cream, 0, 2.94, 0.15, 2.26, 0.15, 0.24);
  return {
    sign: ['TAMİR VE GÖREV', 0, 3.59, 0.29, 7.0, 0.62],
    obstacles: [
      { minX: -6.1, maxX: 6.1, minZ: -5.72, maxZ: 0.26 },
      { minX: -5.08, maxX: -2.72, minZ: 1.69, maxZ: 2.65 },
      { minX: 2.72, maxX: 5.08, minZ: 1.69, maxZ: 2.65 }
    ]
  };
}

function buildEnergy(box, mats, THREE, frontage) {
  const { concrete, cream, slate, glass, zinc, accent, paving } = mats;

  // Main glass-and-concrete generator hall at the rear of the campus.
  box(concrete, -0.5, 0.44, -2.8, 11.4, 0.28, 5.4);
  box(cream, -0.5, 2.05, -5.3, 11.0, 3.05, 0.36);
  box(zinc, -0.5, 3.75, -2.8, 11.6, 0.32, 5.8);
  box(accent, -0.5, 3.92, -0.02, 11.5, 0.14, 0.16);
  for (const x of [-5.8, -2.25, 1.3, 4.8]) {
    box(cream, x, 2.05, -0.18, 0.28, 3.1, 0.36);
  }
  for (const x of [-4.02, -0.47, 3.05]) {
    box(glass, x, 2.05, -0.22, 3.22, 2.75, 0.1);
    box(zinc, x, 2.55, -0.14, 3.24, 0.08, 0.1);
  }
  for (const side of [-1, 1]) {
    box(cream, -0.5 + side * 5.42, 2.05, -2.8, 0.34, 3.1, 5.2);
  }

  // Hydro spillway reservoir + translucent turquoise chute on the right side.
  box(concrete, 6.2, 1.55, -2.8, 2.6, 2.6, 4.6);
  box(slate, 6.2, 0.45, 1.4, 2.6, 0.35, 3.6);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.22,
    roughness: 0.18,
    metalness: 0.22,
    transparent: true,
    opacity: 0.86
  });
  const chute = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 3.6), waterMat);
  chute.position.set(6.2, 1.52, -0.4);
  chute.rotation.x = 0.56;
  frontage.add(chute);

  const basin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.12, 2.8), waterMat);
  basin.position.set(6.2, 0.65, 1.45);
  frontage.add(basin);

  // Two angled photovoltaic solar panel rows in the forecourt.
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x172554,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.12,
    roughness: 0.24,
    metalness: 0.55
  });
  for (const [sx, sz] of [[-4.8, 3.4], [-1.4, 3.4], [-4.8, 5.4], [-1.4, 5.4]]) {
    box(zinc, sx, 0.62, sz, 0.14, 0.72, 0.14);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.28), solarMat);
    panel.position.set(sx, 1.04, sz);
    panel.rotation.x = 0.42;
    frontage.add(panel);
  }

  // High-voltage transformer cabinet & insulator busbars.
  box(paving, 2.6, 0.34, 4.2, 3.4, 0.16, 2.8);
  box(slate, 2.6, 1.05, 4.2, 2.2, 1.26, 1.55);
  for (const dx of [-0.65, 0, 0.65]) {
    const insulator = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.15, 0.62, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.15 })
    );
    insulator.position.set(2.6 + dx, 1.98, 4.2);
    frontage.add(insulator);
  }

  // Two sleek animated wind turbines flanking the rear edge.
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.22 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.12 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4, metalness: 0.3 });
  const rotors = [];
  for (const [tx, tz, height, speed] of [[-6.8, -5.2, 8.6, 1.65], [6.6, -5.8, 7.6, 1.35]]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, height, 14), towerMat);
    mast.position.set(tx, 0.28 + height * 0.5, tz);
    frontage.add(mast);

    const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 1.25), towerMat);
    nacelle.position.set(tx, 0.28 + height, tz + 0.12);
    frontage.add(nacelle);

    const rotor = new THREE.Group();
    rotor.userData.noMerge = true;
    rotor.position.set(tx, 0.28 + height, tz + 0.78);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.54, 12), hubMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 0.22;
    rotor.add(nose);

    for (let b = 0; b < 3; b++) {
      const arm = new THREE.Group();
      arm.rotation.z = (b * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.85, 0.06), bladeMat);
      blade.position.y = 1.48;
      arm.add(blade);
      rotor.add(arm);
    }
    frontage.add(rotor);
    rotors.push({ rotor, speed });
  }

  return {
    sign: ['ENERJİ VADİSİ', -0.5, 3.74, 0.14, 6.8, 0.62],
    obstacles: [
      { minX: -6.3, maxX: 7.6, minZ: -5.8, maxZ: 0.25 },
      { minX: -6.3, maxX: 0.1, minZ: 2.5, maxZ: 6.3 },
      { minX: 0.9, maxX: 4.3, minZ: 2.7, maxZ: 5.7 }
    ],
    update(dt, elapsed, _lightingMode, windMult = 1.0) {
      for (const r of rotors) {
        r.rotor.rotation.z -= dt * r.speed * windMult;
      }
      waterMat.opacity = 0.78 + 0.12 * Math.sin(elapsed * 4.5);
    }
  };
}

function buildObservatory(box, mats, THREE, frontage) {
  const { concrete, cream, slate, glass, zinc, accent } = mats;

  // Elevated travertine terrace & science wing.
  box(concrete, 0, 0.44, -0.4, 18.2, 0.34, 13.4);
  box(cream, -1.2, 1.82, -2.2, 10.6, 2.45, 5.8);
  box(glass, -1.2, 1.85, 0.74, 8.8, 1.75, 0.12);
  box(zinc, -1.2, 3.12, -2.2, 11.0, 0.22, 6.1);
  box(accent, -1.2, 3.24, 0.88, 10.8, 0.14, 0.14);

  // Cylindrical Observatory Drum + Rotating Metallic Dome with Open Slit & Telescope Barrel.
  const drumMat = new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.7, metalness: 0.08 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32, metalness: 0.55 });
  const scopeMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.38, metalness: 0.45 });

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.45, 3.4, 28), drumMat);
  drum.position.set(-2.2, 4.82, -2.4);
  frontage.add(drum);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.38, 0.24, 28), new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.4, metalness: 0.35 }));
  ring.position.set(-2.2, 6.52, -2.4);
  frontage.add(ring);

  const domeGroup = new THREE.Group();
  domeGroup.userData.noMerge = true;
  domeGroup.position.set(-2.2, 6.58, -2.4);
  const hemisphere = new THREE.Mesh(
    new THREE.SphereGeometry(3.22, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
    domeMat
  );
  domeGroup.add(hemisphere);

  // Dark shutter slit band + emerging refractor/reflector tube.
  const slit = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 2.5, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
  );
  slit.position.set(0, 1.55, 1.85);
  slit.rotation.x = -0.35;
  domeGroup.add(slit);

  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 3.4, 16), scopeMat);
  tube.position.set(0, 2.15, 2.35);
  tube.rotation.x = 0.85;
  domeGroup.add(tube);
  frontage.add(domeGroup);

  // Deep-Space Parabolic Radio Dish on the west pad.
  const dishPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.82, 2.2, 16), zinc);
  dishPedestal.position.set(-7.1, 1.65, 2.8);
  frontage.add(dishPedestal);

  const dishPivot = new THREE.Group();
  dishPivot.userData.noMerge = true;
  dishPivot.position.set(-7.1, 2.85, 2.8);
  const dishGeo = new THREE.SphereGeometry(2.15, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.34);
  const dishMesh = new THREE.Mesh(
    dishGeo,
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.36, metalness: 0.32, side: THREE.DoubleSide })
  );
  dishMesh.rotation.x = -Math.PI * 0.68;
  dishMesh.position.y = 0.85;
  dishPivot.add(dishMesh);
  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.45, 10), accent);
  feedHorn.position.set(0, 1.52, 0.72);
  feedHorn.rotation.x = 0.52;
  dishPivot.add(feedHorn);
  frontage.add(dishPivot);

  // Launchpad & Orbital Rocket on the east side.
  box(slate, 6.2, 0.72, -0.8, 4.6, 0.28, 4.6);
  // Gantry tower beside rocket.
  box(accent, 7.65, 3.85, -1.65, 0.62, 6.2, 0.62);
  box(zinc, 6.9, 5.4, -1.3, 1.4, 0.18, 0.32);
  box(zinc, 6.9, 3.5, -1.3, 1.4, 0.18, 0.32);

  const rocketBodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.2 });
  const rocketTrimMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42, metalness: 0.2 });
  const rocketDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 });

  const rocket = new THREE.Group();
  rocket.userData.noMerge = true;
  rocket.position.set(6.0, 0.88, -0.7);
  const stage1 = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 4.6, 18), rocketBodyMat);
  stage1.position.y = 2.55;
  rocket.add(stage1);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.58, 18), rocketTrimMat);
  band.position.y = 4.2;
  rocket.add(band);
  const fairing = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.75, 18), rocketBodyMat);
  fairing.position.y = 5.72;
  rocket.add(fairing);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.52, 14), rocketDarkMat);
  nozzle.position.y = 0.26;
  rocket.add(nozzle);
  for (let f = 0; f < 4; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.72), rocketTrimMat);
    const a = (f * Math.PI) / 2;
    fin.position.set(Math.cos(a) * 0.65, 0.72, Math.sin(a) * 0.65);
    fin.rotation.y = -a + Math.PI / 2;
    rocket.add(fin);
  }
  // Exhaust flame cone (ignites when launchRocket() is triggered!)
  const exhaustMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const exhaust = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.8, 12), exhaustMat);
  exhaust.rotation.x = Math.PI;
  exhaust.position.y = -1.35;
  exhaust.userData.noShadow = true;
  exhaust.userData.noPick = true;
  rocket.add(exhaust);
  frontage.add(rocket);

  // Subtle beacon light at the top of the gantry.
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0x818cf8 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), beaconMat);
  beacon.userData.noMerge = true;
  beacon.position.set(7.65, 7.12, -1.65);
  frontage.add(beacon);

  const launchState = { active: false, t: 0 };
  const launchRocket = () => {
    launchState.active = true;
    launchState.t = 0;
  };

  return {
    sign: ['GÖZLEMEVİ VE UZAY', -1.2, 3.2, 0.98, 7.8, 0.64],
    obstacles: [
      { minX: -6.8, maxX: 4.4, minZ: -5.4, maxZ: 1.0 },
      { minX: -9.0, maxX: -5.2, minZ: 0.9, maxZ: 4.7 },
      { minX: 3.9, maxX: 8.6, minZ: -3.2, maxZ: 1.6 }
    ],
    actions: { launchRocket },
    update(dt, elapsed) {
      domeGroup.rotation.y = Math.sin(elapsed * 0.22) * 0.75;
      dishPivot.rotation.y = elapsed * 0.35;
      beacon.scale.setScalar(0.85 + 0.3 * Math.sin(elapsed * 4.2));

      if (launchState.active) {
        launchState.t += dt;
        const t = launchState.t;
        if (t < 4.8) {
          // Ignition shake (0..0.6s), then smooth vertical quadratic acceleration (a = 5.4 m/s²)
          const flightT = Math.max(0, t - 0.55);
          const lift = 0.5 * 5.4 * flightT * flightT;
          const shake = t < 0.75 ? Math.sin(t * 70) * 0.08 : 0;
          rocket.position.set(6.0 + shake, 0.88 + lift, -0.7);
          exhaustMat.opacity = 0.88;
          exhaust.scale.set(1 + Math.sin(t * 45) * 0.14, 0.9 + Math.min(1.6, flightT * 0.7), 1 + Math.cos(t * 45) * 0.14);
        } else if (t < 6.4) {
          // Smooth powered landing / reset descent
          const k = 1 - (t - 4.8) / 1.6;
          rocket.position.set(6.0, 0.88 + 48.0 * k * k, -0.7);
          exhaustMat.opacity = 0.45 * k;
        } else {
          rocket.position.set(6.0, 0.88, -0.7);
          exhaustMat.opacity = 0;
          launchState.active = false;
        }
      }
    }
  };
}

function buildOptics(box, mats, THREE, frontage) {
  const { concrete, cream, slate, glass, zinc, accent } = mats;

  // Glass Prism Pavilion on the left (east in world space after Math.PI turn).
  box(concrete, -3.1, 0.4, -1.4, 8.4, 0.22, 5.2);
  box(cream, -3.1, 1.82, -3.85, 8.1, 2.65, 0.3);
  box(zinc, -3.1, 3.24, -1.4, 8.6, 0.24, 5.5);
  box(accent, -3.1, 3.38, 1.38, 8.5, 0.14, 0.14);
  for (const x of [-7.0, -3.1, 0.8]) {
    box(cream, x, 1.82, 1.15, 0.24, 2.65, 0.28);
  }
  for (const x of [-5.05, -1.15]) {
    box(glass, x, 1.82, 1.12, 3.65, 2.38, 0.09);
  }

  // Sculptural Glass Triangular Prism monument on the roof of the pavilion!
  const prismGeo = new THREE.CylinderGeometry(1.15, 1.15, 2.3, 3);
  const prismMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.24,
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.82
  });
  const prism = new THREE.Mesh(prismGeo, prismMat);
  prism.rotation.z = Math.PI / 2;
  prism.position.set(-3.1, 4.18, -1.1);
  frontage.add(prism);

  // Rainbow spectrum light strip emerging from the roof prism.
  const spectrumColors = [0xef4444, 0xf97316, 0xeab308, 0x22c55e, 0x3b82f6, 0x8b5cf6];
  spectrumColors.forEach((col, i) => {
    const ray = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.08, 2.4),
      new THREE.MeshBasicMaterial({ color: col })
    );
    ray.position.set(-3.65 + i * 0.22, 3.44, 0.25);
    frontage.add(ray);
  });

  // Outdoor Circular Wave-Interference Pool in the forecourt.
  const poolRim = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.48, 0.42, 28), concrete);
  poolRim.position.set(-3.1, 0.45, 3.65);
  frontage.add(poolRim);
  const poolWater = new THREE.Mesh(
    new THREE.CylinderGeometry(2.08, 2.08, 0.36, 28),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.14, metalness: 0.25, emissive: 0x0369a1, emissiveIntensity: 0.18 })
  );
  poolWater.position.set(-3.1, 0.51, 3.65);
  frontage.add(poolWater);

  const rippleRings = [];
  for (let i = 0; i < 3; i++) {
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(-3.1, 0.72, 3.65);
    ring.userData.noShadow = true;
    ring.userData.noPick = true;
    ring.userData.noMerge = true;
    frontage.add(ring);
    rippleRings.push({ ring, mat: ringMat, phase: i * (Math.PI * 2 / 3) });
  }

  // Iconic Striped Coastal Fresnel Lighthouse on the waterfront corner (local +X, -Z → world West-South on Boğaz edge!).
  const lhX = 5.4;
  const lhZ = -1.6;
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  const darkIron = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 });

  // Plinth + 5 alternating white/red tapered drum segments.
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.25, 1.0, 20), concrete);
  lhBase.position.set(lhX, 0.76, lhZ);
  frontage.add(lhBase);

  const segHeights = [1.45, 1.35, 1.35, 1.25, 1.2];
  let curY = 1.26;
  let rBot = 1.72;
  segHeights.forEach((h, idx) => {
    const rTop = rBot - 0.14;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, h, 20),
      idx % 2 === 0 ? whiteMat : redMat
    );
    seg.position.set(lhX, curY + h * 0.5, lhZ);
    frontage.add(seg);
    curY += h;
    rBot = rTop;
  });

  // Observation gallery deck + lantern glass + red dome cap.
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.22, 0.24, 20), darkIron);
  gallery.position.set(lhX, curY + 0.12, lhZ);
  frontage.add(gallery);

  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.88, 1.25, 18),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.88,
      roughness: 0.15,
      transparent: true,
      opacity: 0.88
    })
  );
  lanternGlass.position.set(lhX, curY + 0.86, lhZ);
  frontage.add(lanternGlass);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.06, 0.95, 18), redMat);
  cap.position.set(lhX, curY + 1.95, lhZ);
  frontage.add(cap);

  // Sweeping Dual Golden Fresnel Light Cones!
  const beamPivot = new THREE.Group();
  beamPivot.userData.noMerge = true;
  beamPivot.position.set(lhX, curY + 0.9, lhZ);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  for (const dir of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.85, 13.5, 16, 1, true), beamMat);
    cone.rotation.z = dir * (Math.PI / 2);
    cone.position.x = dir * 6.85;
    cone.userData.noShadow = true;
    cone.userData.noPick = true;
    beamPivot.add(cone);
  }
  frontage.add(beamPivot);

  // Acoustic Parabolic Sound Shell on the east forecourt.
  const shellGeo = new THREE.SphereGeometry(1.45, 16, 12, 0, Math.PI, 0, Math.PI * 0.55);
  const soundShell = new THREE.Mesh(
    shellGeo,
    new THREE.MeshStandardMaterial({ color: 0xe2d9c8, roughness: 0.72, side: THREE.DoubleSide })
  );
  soundShell.position.set(5.4, 0.35, 3.6);
  soundShell.rotation.y = Math.PI;
  frontage.add(soundShell);

  return {
    sign: ['BOĞAZ OPTİK FENERİ', -3.1, 3.24, 1.5, 7.2, 0.6],
    obstacles: [
      { minX: -7.4, maxX: 1.2, minZ: -4.1, maxZ: 1.5 },
      { minX: 3.1, maxX: 7.7, minZ: -3.9, maxZ: 0.7 },
      { minX: -5.5, maxX: -0.7, minZ: 1.3, maxZ: 6.0 }
    ],
    update(dt, elapsed, lightingMode) {
      beamPivot.rotation.y += dt * 0.65;
      beamMat.opacity = lightingMode === 'night' ? 0.34 : (lightingMode === 'dusk' ? 0.26 : 0.14);
      for (const r of rippleRings) {
        const t = ((elapsed * 0.55 + r.phase / (Math.PI * 2)) % 1);
        const s = 0.6 + t * 4.2;
        r.ring.scale.set(s, s, 1);
        r.mat.opacity = (1 - t) * 0.68;
      }
    }
  };
}

function buildAero(box, mats, THREE, frontage) {
  const { concrete, cream, slate, glass, zinc, accent } = mats;

  // Aerodynamics control wing along the rear.
  box(concrete, -1.0, 0.42, -3.4, 14.8, 0.28, 4.4);
  box(cream, -1.0, 1.88, -5.45, 14.4, 2.75, 0.34);
  box(zinc, -1.0, 3.38, -3.4, 15.0, 0.26, 4.7);
  box(accent, -1.0, 3.54, -1.12, 14.8, 0.14, 0.16);
  for (const x of [-8.0, -3.4, 1.2, 5.8]) {
    box(cream, x, 1.88, -1.3, 0.26, 2.75, 0.3);
  }
  for (const x of [-5.7, -1.1, 3.5]) {
    box(glass, x, 1.88, -1.32, 4.3, 2.38, 0.1);
  }

  // Hero Centerpiece: Horizontal Venturi Wind Tunnel Duct in the forecourt!
  const ductMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.34, metalness: 0.45 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x0891b2, roughness: 0.38, metalness: 0.35 });
  const testGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.1,
    metalness: 0.12,
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  });
  const tunnelY = 2.55;
  const tunnelZ = 2.65;

  // Support cradles
  for (const sx of [-5.8, -2.0, 2.0, 5.2]) {
    box(slate, sx, 1.15, tunnelZ, 0.52, 1.75, 2.6);
  }

  // Wide Intake Nozzle (left) -> Narrow Venturi Glass Test Section (center) -> Diffuser Exhaust (right)
  const intake = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.95, 3.2, 22, 1, true), ductMat);
  intake.rotation.z = Math.PI / 2;
  intake.position.set(-5.0, tunnelY, tunnelZ);
  frontage.add(intake);

  const testTube = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 4.4, 22, 1, true), testGlassMat);
  testTube.rotation.z = Math.PI / 2;
  testTube.position.set(-1.2, tunnelY, tunnelZ);
  testTube.userData.noShadow = true;
  testTube.userData.noPick = true;
  frontage.add(testTube);

  const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.38, 3.6, 22, 1, true), ductMat);
  diffuser.rotation.z = Math.PI / 2;
  diffuser.position.set(2.8, tunnelY, tunnelZ);
  frontage.add(diffuser);

  // Cyan flange rings framing the glass test section
  for (const fx of [-6.55, -3.4, 1.0, 4.6]) {
    const rad = Math.abs(fx) > 4 ? 1.92 : 1.42;
    const flange = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.12, 10, 24), ringMat);
    flange.rotation.y = Math.PI / 2;
    flange.position.set(fx, tunnelY, tunnelZ);
    frontage.add(flange);
  }

  // Spinning 6-Blade Intake Fan inside the intake cone
  const fanGroup = new THREE.Group();
  fanGroup.userData.noMerge = true;
  fanGroup.position.set(-6.15, tunnelY, tunnelZ);
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 14), ringMat);
  fanHub.rotation.z = Math.PI / 2;
  fanGroup.add(fanHub);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4, metalness: 0.25 });
  for (let b = 0; b < 6; b++) {
    const arm = new THREE.Group();
    arm.rotation.x = (b * Math.PI * 2) / 6;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 0.28), bladeMat);
    blade.position.y = 0.85;
    blade.rotation.y = 0.35;
    arm.add(blade);
    fanGroup.add(arm);
  }
  frontage.add(fanGroup);

  // Airfoil Wing Model suspended inside the transparent Venturi test section
  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.18, 1.55),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.25 })
  );
  wing.position.set(-1.2, tunnelY, tunnelZ);
  wing.rotation.z = 0.18;
  frontage.add(wing);

  // Animated glowing cyan Bernoulli streamline pulses flowing through the test section!
  const pulses = [];
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
  const pulseGeo = new THREE.BoxGeometry(0.85, 0.06, 0.06);
  for (let i = 0; i < 9; i++) {
    const p = new THREE.Mesh(pulseGeo, pulseMat);
    const lane = (i % 3) - 1;
    p.position.set(-3.2 + (i / 9) * 4.4, tunnelY + lane * 0.58, tunnelZ + (lane === 0 ? 0.35 : -0.25));
    p.userData.noShadow = true;
    p.userData.noPick = true;
    p.userData.noMerge = true;
    frontage.add(p);
    pulses.push({ mesh: p, lane, phase: i / 9 });
  }

  // Adjacent Glass Hydrostatic / Manometer Pressure Column Tower (east corner)
  const colBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 0.7, 18), concrete);
  colBase.position.set(7.6, 0.62, -1.6);
  frontage.add(colBase);
  const colGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 5.4, 18), testGlassMat);
  colGlass.position.set(7.6, 3.65, -1.6);
  colGlass.userData.noShadow = true;
  frontage.add(colGlass);
  const colWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.82, 3.6, 18),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.28, roughness: 0.18, transparent: true, opacity: 0.82 })
  );
  colWater.position.set(7.6, 2.75, -1.6);
  colWater.userData.noMerge = true;
  frontage.add(colWater);
  const colCap = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.26, 18), ringMat);
  colCap.position.set(7.6, 6.45, -1.6);
  frontage.add(colCap);

  return {
    sign: ['RÜZGÂR TÜNELİ', -1.0, 3.4, -1.02, 7.2, 0.62],
    obstacles: [
      { minX: -8.4, maxX: 6.4, minZ: -5.8, maxZ: -1.0 },
      { minX: -6.8, maxX: 5.0, minZ: 0.9, maxZ: 4.5 },
      { minX: 6.2, maxX: 9.0, minZ: -3.0, maxZ: -0.2 }
    ],
    update(dt, elapsed, _lightingMode, windMult = 1.0) {
      fanGroup.rotation.x += dt * 4.8 * windMult;
      for (const item of pulses) {
        const u = (elapsed * 0.95 * windMult + item.phase) % 1;
        const x = -3.4 + u * 4.6;
        // Slight Venturi deflection up and over the airfoil center
        const arch = Math.exp(-Math.pow((x + 1.2) * 0.9, 2)) * (item.lane >= 0 ? 0.26 : -0.14);
        item.mesh.position.x = x;
        item.mesh.position.y = tunnelY + item.lane * 0.56 + arch;
      }
      colWater.scale.y = 0.92 + 0.12 * Math.sin(elapsed * 1.6);
    }
  };
}

function buildPier(box, mats, THREE, frontage) {
  const { concrete, cream, slate, glass, zinc, accent, timber } = mats;
  const tileMat = new THREE.MeshStandardMaterial({ color: 0xa64b34, roughness: 0.78 });
  const warmStone = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.82 });
  const lanternGlow = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.85,
    roughness: 0.2
  });

  // Historic Neo-Ottoman Istanbul ferry terminal hall
  box(concrete, -0.8, 0.42, -0.4, 10.2, 0.26, 5.4);
  box(cream, -0.8, 2.02, -0.4, 9.6, 3.0, 4.8);
  // 3 recessed arched glazed portals facing the city plaza (+Z)
  for (const px of [-3.4, -0.8, 1.8]) {
    box(glass, px, 1.82, 2.02, 1.85, 2.35, 0.14);
    box(accent, px, 3.06, 2.08, 2.05, 0.22, 0.2);
  }
  // Overhanging timber eaves & pitched hipped terracotta roof
  box(timber, -0.8, 3.58, -0.4, 10.8, 0.16, 6.0);
  const hipGeo = new THREE.ConeGeometry(0.7071, 1, 4);
  hipGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(hipGeo, tileMat);
  roof.scale.set(10.6, 2.2, 5.8);
  roof.position.set(-0.8, 4.74, -0.4);
  frontage.add(roof);

  // Iconic Square Stone Clock Tower rising on the east corner (local +X)
  const tx = 5.4;
  const tz = -0.6;
  const towerBody = new THREE.Mesh(new THREE.BoxGeometry(2.35, 7.6, 2.35), warmStone);
  towerBody.position.set(tx, 4.1, tz);
  frontage.add(towerBody);
  const towerCornice = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.24, 2.75), cream);
  towerCornice.position.set(tx, 7.95, tz);
  frontage.add(towerCornice);
  const towerSpire = new THREE.Mesh(hipGeo, tileMat);
  towerSpire.scale.set(2.55, 2.1, 2.55);
  towerSpire.position.set(tx, 9.1, tz);
  frontage.add(towerSpire);
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.85, 8), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 }));
  finial.position.set(tx, 10.45, tz);
  frontage.add(finial);

  // Glowing clock dials on front & back with live animated hands!
  const dialMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef3c7, emissiveIntensity: 0.65, roughness: 0.3 });
  const handMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const minHands = [];
  const hrHands = [];
  for (const side of [-1, 1]) {
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.08, 20), dialMat);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(tx, 6.75, tz + side * 1.19);
    frontage.add(dial);

    const minPivot = new THREE.Group();
    minPivot.userData.noMerge = true;
    minPivot.position.set(tx, 6.75, tz + side * 1.25);
    const minH = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.03), handMat);
    minH.position.y = 0.22;
    minPivot.add(minH);
    frontage.add(minPivot);
    minHands.push(minPivot);

    const hrPivot = new THREE.Group();
    hrPivot.userData.noMerge = true;
    hrPivot.position.set(tx, 6.75, tz + side * 1.24);
    const hrH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.03), handMat);
    hrH.position.y = 0.14;
    hrPivot.add(hrH);
    frontage.add(hrPivot);
    hrHands.push(hrPivot);
  }

  // Timber boarding jetty extending out toward the Boğaz strait (local -Z -> world +Z!)
  box(timber, -0.6, 0.36, -6.4, 7.6, 0.24, 7.2);
  for (const px of [-3.9, -0.6, 2.7]) {
    for (const pz of [-4.2, -7.2, -9.6]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.2, 8), slate);
      piling.position.set(px, -0.55, pz);
      frontage.add(piling);
    }
  }
  // Mooring bollards & glowing warm brass pier lanterns
  for (const lx of [-3.8, 2.6]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.35, 8), slate);
    post.position.set(lx, 1.62, -9.4);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lanternGlow);
    lamp.position.set(lx, 2.86, -9.4);
    frontage.add(post, lamp);
  }

  return {
    sign: ['BOĞAZ İSKELESİ', -0.8, 3.66, 2.55, 6.6, 0.6],
    obstacles: [
      { minX: -5.8, maxX: 6.7, minZ: -3.2, maxZ: 2.4 }
    ],
    update(_dt, elapsed, lightingMode) {
      for (const h of minHands) h.rotation.z = -elapsed * 0.45;
      for (const h of hrHands) h.rotation.z = -elapsed * 0.04;
      lanternGlow.emissiveIntensity = lightingMode === 'night' ? 2.8 : (lightingMode === 'dusk' ? 2.1 : 1.1);
    }
  };
}

function buildFerris(box, mats, THREE, frontage) {
  const { concrete, cream, slate, zinc, accent } = mats;

  // Ticket pavilion on the left forecourt
  box(concrete, -5.2, 0.38, 3.4, 4.2, 0.2, 3.2);
  box(cream, -5.2, 1.48, 3.4, 3.6, 2.0, 2.5);
  box(accent, -5.2, 2.62, 3.4, 4.1, 0.26, 3.0);

  // Monumental 16m-tall Illuminated Ferris Wheel centerpiece!
  const wx = 0.8;
  const wz = -1.6;
  const hubY = 8.4;
  const wheelR = 6.2;
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32, metalness: 0.62 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
  const ledRimMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.65,
    roughness: 0.2
  });
  const hubGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xe11d48,
    emissiveIntensity: 1.5,
    roughness: 0.25
  });

  // Twin A-frame steel support towers
  for (const side of [-1, 1]) {
    for (const spread of [-1, 1]) {
      const p0 = new THREE.Vector3(wx + spread * 3.1, 0.32, wz + side * 1.15);
      const p1 = new THREE.Vector3(wx, hubY, wz + side * 0.72);
      const dir = new THREE.Vector3().subVectors(p1, p0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, dir.length(), 10), legMat);
      leg.position.copy(p0).addScaledVector(dir, 0.5);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      frontage.add(leg);
    }
  }

  // Rotating Wheel Assembly
  const wheelGroup = new THREE.Group();
  wheelGroup.userData.noMerge = true;
  wheelGroup.position.set(wx, hubY, wz);

  // Center axle & glowing rose hub
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.9, 18), hubGlowMat);
  axle.rotation.x = Math.PI / 2;
  wheelGroup.add(axle);

  // Dual structural rims + inner stiffening ring + glowing LED outer ring
  for (const zOff of [-0.52, 0.52]) {
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.13, 10, 40), steelMat);
    outerRim.position.z = zOff;
    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(wheelR * 0.62, 0.08, 8, 32), steelMat);
    innerRim.position.z = zOff;
    wheelGroup.add(outerRim, innerRim);
  }
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(wheelR + 0.16, 0.075, 8, 40), ledRimMat);
  wheelGroup.add(ledRing);

  // 12 Radial Spokes & 12 Self-Leveling Colorful Gondolas!
  const gondolaColors = [0xe11d48, 0x0ea5e9, 0xf59e0b, 0x10b981, 0x8b5cf6, 0xf97316];
  const gondolas = [];
  const spokeGeo = new THREE.CylinderGeometry(0.055, 0.055, wheelR * 2, 6);
  const cabGeo = new THREE.BoxGeometry(0.95, 0.92, 0.92);
  const cabGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xfef08a, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.5 });

  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(spokeGeo, steelMat);
    sp.rotation.z = (i * Math.PI) / 6;
    wheelGroup.add(sp);
  }

  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(a) * wheelR, Math.sin(a) * wheelR, 0);
    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.52, 6), steelMat);
    hanger.position.y = -0.26;
    const cabMat = new THREE.MeshStandardMaterial({ color: gondolaColors[i % gondolaColors.length], roughness: 0.35, metalness: 0.25 });
    const cab = new THREE.Mesh(cabGeo, cabMat);
    cab.position.y = -0.82;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.34, 0.72), cabGlassMat);
    win.position.y = -0.68;
    pivot.add(hanger, cab, win);
    wheelGroup.add(pivot);
    gondolas.push(pivot);
  }
  frontage.add(wheelGroup);

  // Miniature Vertical-Loop Energy Conservation Coaster Track beside the ticket pavilion & wheel!
  const loopPts = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const x = -1.6 + t * 8.4;
    let y = 0.85 + Math.pow(Math.cos(t * Math.PI), 2) * 2.1;
    let z = 4.6;
    // Graceful vertical energy loop in the middle (t in 0.34..0.66)
    if (t >= 0.34 && t <= 0.66) {
      const u = (t - 0.34) / 0.32;
      const ang = u * Math.PI * 2;
      const rLoop = 1.65;
      y = 0.90 + rLoop * (1 - Math.cos(ang));
      z = 4.6 + Math.sin(u * Math.PI) * 0.65;
    }
    loopPts.push(new THREE.Vector3(x, y, z));
  }
  const coasterCurve = new THREE.CatmullRomCurve3(loopPts);
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.65 });
  const coasterTrack = new THREE.Mesh(new THREE.TubeGeometry(coasterCurve, 72, 0.11, 7, false), trackMat);
  frontage.add(coasterTrack);

  const coasterCarMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.85, roughness: 0.25 });
  const coasterCar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.38, 0.52), coasterCarMat);
  coasterCar.userData.noMerge = true;
  frontage.add(coasterCar);

  return {
    sign: ['MEKANİK LUNAPARK', -5.2, 2.66, 5.05, 5.6, 0.56],
    obstacles: [
      { minX: -7.6, maxX: -2.8, minZ: 1.6, maxZ: 5.2 },
      { minX: -2.8, maxX: 4.4, minZ: -3.2, maxZ: 0.4 }
    ],
    update(dt, elapsed, lightingMode) {
      wheelGroup.rotation.z += dt * 0.28;
      // Counter-rotate every gondola so passengers stay perfectly upright under gravity!
      for (const g of gondolas) {
        g.rotation.z = -wheelGroup.rotation.z;
      }
      // Coaster car oscillates smoothly back and forth through the vertical energy loop
      const u = 0.5 + 0.46 * Math.sin(elapsed * 0.78);
      const pos = coasterCurve.getPointAt(u);
      const tan = coasterCurve.getTangentAt(u);
      coasterCar.position.copy(pos).add(new THREE.Vector3(0, 0.24, 0));
      coasterCar.lookAt(pos.clone().add(tan));

      ledRimMat.emissiveIntensity = lightingMode === 'night' ? 2.6 : (lightingMode === 'dusk' ? 1.9 : 0.9);
      cabGlassMat.emissiveIntensity = lightingMode === 'night' ? 1.4 : (lightingMode === 'dusk' ? 0.8 : 0.25);
    }
  };
}

function buildAmphitheater(box, mats, THREE, frontage) {
  const { concrete, cream, timber, accent } = mats;

  // Semicircular 6-Tier Travertine Stone Amphitheater Seating (facing the stage at -Z)
  const seatMat = new THREE.MeshStandardMaterial({ color: 0xded5c5, roughness: 0.84 });
  const stageWood = new THREE.MeshStandardMaterial({ color: 0x9c6d42, roughness: 0.72 });
  const shellWhite = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.48, metalness: 0.08, side: THREE.DoubleSide });
  const shellRib = new THREE.MeshStandardMaterial({ color: 0x7c3aed, emissive: 0x6d28d9, emissiveIntensity: 0.35, roughness: 0.35 });

  for (let tier = 0; tier < 6; tier++) {
    const innerR = 3.2 + tier * 0.72;
    const outerR = innerR + 0.66;
    const h = 0.34 + tier * 0.30;
    const ringGeo = new THREE.CylinderGeometry(outerR, outerR, h, 24, 1, false, -Math.PI * 0.46, Math.PI * 0.92);
    const tierMesh = new THREE.Mesh(ringGeo, seatMat);
    tierMesh.position.set(0, 0.26 + h * 0.5, -1.6);
    frontage.add(tierMesh);
  }

  // Polished timber semicircular stage deck
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.65, 0.56, 24), stageWood);
  stage.position.set(0, 0.52, -2.4);
  frontage.add(stage);

  // Sculpted Architectural Ribbed Acoustic Bandshell Canopy arching over the stage!
  const shellRadius = 3.95;
  const shellMesh = new THREE.Mesh(
    new THREE.SphereGeometry(shellRadius, 24, 16, 0, Math.PI, 0, Math.PI * 0.52),
    shellWhite
  );
  shellMesh.scale.set(1.15, 1.05, 0.92);
  shellMesh.position.set(0, 0.75, -2.4);
  shellMesh.rotation.y = Math.PI;
  frontage.add(shellMesh);

  // 4 Sculptural Concentric Acoustic Arch Ribs with subtle violet LED stage lighting
  for (let r = 0; r < 4; r++) {
    const archR = shellRadius * (0.98 - r * 0.14);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(archR, 0.11, 8, 28, Math.PI), r === 0 ? shellRib : timber);
    rib.position.set(0, 0.78, -2.4 - r * 0.72);
    frontage.add(rib);
  }

  // Warm Stage Footlight Spots
  const spotMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 1.8 });
  for (const sx of [-2.2, -0.75, 0.75, 2.2]) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), spotMat);
    sp.position.set(sx, 0.86, 0.7);
    frontage.add(sp);
  }

  // Animated Expanding Translucent Acoustic Sound-Wave Arcs radiating from the stage!
  const soundArcs = [];
  for (let i = 0; i < 3; i++) {
    const aMat = new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.055, 6, 24, Math.PI * 0.78), aMat);
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = Math.PI * 0.11;
    arc.position.set(0, 2.35, -1.8);
    arc.userData.noShadow = true;
    arc.userData.noPick = true;
    arc.userData.noMerge = true;
    frontage.add(arc);
    soundArcs.push({ mesh: arc, mat: aMat, phase: i / 3 });
  }

  return {
    sign: ['AKUSTİK AMFİ', 0, 5.15, -2.1, 6.0, 0.58],
    obstacles: [
      { minX: -7.8, maxX: 7.8, minZ: -6.2, maxZ: 4.8 }
    ],
    update(_dt, elapsed, lightingMode) {
      for (const s of soundArcs) {
        const u = (elapsed * 0.42 + s.phase) % 1;
        const sc = 0.65 + u * 4.4;
        s.mesh.scale.set(sc, sc, 1);
        s.mat.opacity = (1 - u) * (lightingMode === 'night' ? 0.68 : 0.42);
      }
      shellRib.emissiveIntensity = lightingMode === 'night' ? 1.8 : (lightingMode === 'dusk' ? 1.1 : 0.35);
      spotMat.emissiveIntensity = lightingMode === 'night' ? 2.6 : (lightingMode === 'dusk' ? 1.8 : 0.9);
    }
  };
}

const destinationBuilders = {
  transport: buildTransport,
  structures: buildStructures,
  repair: buildRepair,
  energy: buildEnergy,
  observatory: buildObservatory,
  optics: buildOptics,
  aero: buildAero,
  pier: buildPier,
  ferris: buildFerris,
  amphitheater: buildAmphitheater
};

// Shared geometry & common PBR material pool across all urban destinations (cuts VRAM & shader compile time)
const sharedPoolMap = new WeakMap();
function getDestinationPool(THREE, archMats) {
  let pool = sharedPoolMap.get(THREE);
  if (!pool) {
    const mk = (color, params = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.84, ...params });
    pool = {
      unitBox: new THREE.BoxGeometry(1, 1, 1),
      cream: mk(0xd0c5b2),
      slate: mk(0x394b53, { roughness: 0.72 }),
      zinc: mk(0x6a777b, { roughness: 0.6, metalness: 0.22 }),
      glass: mk(0x5c8995, { roughness: 0.33, metalness: 0.11 }),
      roadPaint: mk(0xe4e0cd),
      brick: mk(0x995b43, { map: archMats?.travertine?.map || null }),
      accents: new Map()
    };
    sharedPoolMap.set(THREE, pool);
  }
  return pool;
}

export function buildUrbanDestination(THREE, archMats, city) {
  const group = new THREE.Group();
  group.name = city.fullName;
  group.userData.cityId = city.id;
  const frontage = new THREE.Group();
  frontage.rotation.y = city.walkYaw;
  group.add(frontage);

  const pool = getDestinationPool(THREE, archMats);
  if (!pool.accents.has(city.accentHex)) {
    pool.accents.set(city.accentHex, new THREE.MeshStandardMaterial({ color: city.accentHex, roughness: 0.84 }));
  }
  const mats = {
    concrete: archMats.darkConcrete,
    timber: archMats.warmTimber,
    paving: archMats.travertine,
    asphalt: archMats.asphalt,
    cream: pool.cream,
    slate: pool.slate,
    zinc: pool.zinc,
    glass: pool.glass,
    roadPaint: pool.roadPaint,
    brick: pool.brick,
    accent: pool.accents.get(city.accentHex)
  };
  const batches = new Map();
  function box(mat, x, y, z, width, height, depth) {
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat).push({ x, y, z, width, height, depth });
  }

  const width = city.campusW;
  const depth = city.campusD;
  const quarterTurn = Math.abs(Math.sin(city.walkYaw)) > 0.7;
  const localWidth = quarterTurn ? depth : width;
  const localDepth = quarterTurn ? width : depth;
  box(mats.paving, 0, 0.16, 0, localWidth, 0.21, localDepth);
  box(mats.cream, 0, 0.245, localDepth / 2 - 0.12, localWidth, 0.06, 0.24);
  const built = destinationBuilders[city.id](box, mats, THREE, frontage);
  const { sign, obstacles, update, actions } = built;

  const matrix = new THREE.Matrix4();
  for (const [mat, items] of batches) {
    const batch = new THREE.InstancedMesh(pool.unitBox, mat, items.length);
    items.forEach(({ x, y, z, width, height, depth }, index) => {
      matrix.makeScale(width, height, depth);
      matrix.setPosition(x, y, z);
      batch.setMatrixAt(index, matrix);
    });
    frontage.add(batch);
  }
  buildSign(THREE, frontage, ...sign, city.accent);

  // Axis-aligned footprint transform for 0°, ±90°, and 180° turns.
  const c = Math.round(Math.cos(city.walkYaw));
  const s = Math.round(Math.sin(city.walkYaw));
  const oriented = obstacles.map(({ minX, maxX, minZ, maxZ }) => {
    const corners = [
      [minX, minZ],
      [minX, maxZ],
      [maxX, minZ],
      [maxX, maxZ]
    ].map(([x, z]) => [x * c + z * s, -x * s + z * c]);
    const xs = corners.map((p) => p[0]);
    const zs = corners.map((p) => p[1]);
    return {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minZ: Math.min(...zs),
      maxZ: Math.max(...zs)
    };
  });
  return { group, width, depth, obstacles: oriented, update, actions };
}
