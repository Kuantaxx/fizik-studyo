/**
 * TYMM FİZİK ŞEHRİ — TUA Görev Kontrol Merkezi 3D Space Exhibits & Environment Pack
 * Museum-grade procedural PBR textures & sculpted 3D aerospace models:
 * - High-res anodized architectural wall cladding & polished dark-terrazzo aerospace deck floor
 * - Deep-space panoramic Earth-horizon starfield & Milky Way nebula viewport
 * - Solar System Keplerian Orrery with procedural planet textures & Cassini-division Saturn rings
 * - Articulated Turkish Astronaut EVA Space Suit in ultra-clear museum glass showcase
 * - AYAP-1 6-Wheeled Rocker-Bogie Lunar Rover on sculpted cratered regolith diorama
 * - 18-Segment Gold Honeycomb Deep-Space Infrared Telescope with 5-layer Kapton sunshield
 * - Curved Flight-Director Operator Consoles with backlit decks & ergonomic chairs
 * - High-detail Overhead Orbital Research Station with truss, modules & textured PV wings
 */

export const ORRERY_PLANETS = Object.freeze([
  Object.freeze({ kind: 'mercury', label: 'Merkür', au: 0.387, speedKmS: 47.4, periodYr: 0.241, accent: '#cbd5e1', r: 0.55, size: 0.052, speed: 2.15 }),
  Object.freeze({ kind: 'venus',   label: 'Venüs',  au: 0.723, speedKmS: 35.0, periodYr: 0.615, accent: '#fde047', r: 0.76, size: 0.074, speed: 1.52 }),
  Object.freeze({ kind: 'earth',   label: 'Dünya',  au: 1.000, speedKmS: 29.8, periodYr: 1.000, accent: '#38bdf8', r: 0.99, size: 0.088, speed: 1.12, hasMoon: true }),
  Object.freeze({ kind: 'mars',    label: 'Mars',   au: 1.524, speedKmS: 24.1, periodYr: 1.881, accent: '#fb923c', r: 1.22, size: 0.072, speed: 0.84 }),
  Object.freeze({ kind: 'jupiter', label: 'Jüpiter', au: 5.203, speedKmS: 13.1, periodYr: 11.862, accent: '#f59e0b', r: 1.50, size: 0.155, speed: 0.52 }),
  Object.freeze({ kind: 'saturn',  label: 'Satürn', au: 9.537, speedKmS: 9.7, periodYr: 29.457, accent: '#e7c986', r: 1.84, size: 0.128, speed: 0.36, hasRing: true })
]);

export const TUA_EXTRA_EXHIBITS = Object.freeze({
  orrery: Object.freeze({
    id: 'orrery',
    title: 'Güneş Sistemi Yörünge Modeli',
    eyebrow: 'Batı Galerisi · Kepler & Dinamik',
    accent: '#f59e0b',
    camPos: [-7.8, 3.2, -6.4],
    camTarget: [-12.8, 1.88, -6.4],
    summary: 'Merkür’den Satürn’e kadar gezegenlerin Güneş etrafındaki bağıl yörünge hızlarını ve eksen eğikliklerini canlı olarak gösterir.',
    physics: 'Güneş’e yakın gezegenler güçlü kütleçekimi altında çok daha yüksek süratle döner; dış gezegenlere gidildikçe hız azalır ve dolanım süresi belirgin biçimde uzar.',
    facts: [
      'Güneş, tüm Güneş Sistemi kütlesinin %99,86’sını oluşturur.',
      'Satürn’ün halkaları buz ve kaya parçacıklarından oluşan ince bir yörünge diskidir.',
      'Güneş’ten uzaklaştıkça gezegenlerin yörünge hızı düzenli olarak düşer.'
    ],
    simCodes: ['FİZ.11.1.9', 'FİZ.12.1.6']
  }),
  eva: Object.freeze({
    id: 'eva',
    title: 'Türk Astronot EVA Uzay Giysisi',
    eyebrow: 'Doğu Galerisi · İnsanlı Uzay Misyonu',
    accent: '#22d3ee',
    camPos: [8.0, 2.65, -4.0],
    camTarget: [12.8, 1.82, -6.4],
    summary: 'İlk İnsanlı Uzay Bilim Misyonu’ndan ilham alan basınçlı uzay yürüyüşü (EVA) giysisi vitrini. Astronotu vakum, radyasyon ve ±120 °C sıcaklık farklarından korur.',
    physics: 'Dış uzayda atmosfer basıncı sıfıra yakındır; giysi içinde ~0,3 atm saf oksijen basıncı korunarak kanın kaynaması önlenir ve altın vizör kızılötesi/UV ışınımı yansıtır.',
    facts: [
      'Sırt çantasındaki PLSS yaşam destek ünitesi oksijen sağlar ve CO₂’yi temizler.',
      'Çok katmanlı Mylar/Kevlar yalıtım mikrometeorit çarpmalarına ve ısı kaybına karşı korur.',
      'ISS yörüngesinde 13’ten fazla bilimsel deney mikro yerçekimi ortamında gerçekleştirildi.'
    ],
    simCodes: ['FİZ.9.3.2', 'FİZ.11.1.3']
  }),
  rover: Object.freeze({
    id: 'rover',
    title: 'AYAP-1 Ay Keşif Aracı Dioraması',
    eyebrow: 'Güneybatı Köşesi · Ay Araştırma Programı',
    accent: '#a78bfa',
    camPos: [-6.6, 3.0, 9.4],
    camTarget: [-11.4, 1.32, 6.2],
    summary: 'Kraterli Ay regoliti üzerinde ilerlemek üzere tasarlanmış 6 tekerlekli rocker-bogie süspansiyonlu keşif aracı, güneş paneli ve yüksek kazançlı anten maketi.',
    physics: 'Ay yüzeyindeki çekim kuvveti Dünya’nın altıda biri kadar olduğundan tutunma kuvveti azalır; bu yüzden derin dişli tekerlekler ve düşük ağırlık merkezi kritiktir.',
    facts: [
      'Rocker-bogie süspansiyon 6 tekerleğin tamamını engebeli krater zemininde temas hâlinde tutar.',
      'Ay gecesi ~14 Dünya günü sürer ve sıcaklık -170 °C’nin altına iner; altın çok katmanlı folyo ısıyı korur.',
      'Dünya–Ay arası radyo komutu ışık hızıyla tek yön ~1,28 saniyede ulaşır.'
    ],
    simCodes: ['FİZ.11.1.2', 'FİZ.12.3.5']
  }),
  telescope: Object.freeze({
    id: 'telescope',
    title: 'Derin Uzay Kızılötesi Teleskobu',
    eyebrow: 'Güneydoğu Köşesi · Optik & Astrofizik',
    accent: '#10b981',
    camPos: [6.6, 3.0, 9.4],
    camTarget: [11.4, 1.62, 6.2],
    summary: '18 parçalı altın kaplı altıgen birincil ayna ve 5 katmanlı güneş kalkanına sahip derin uzay gözlemevi sergisi.',
    physics: 'Büyük ayna çapı (D) açısal çözünürlüğü iyileştirir (θ ≈ 1,22·λ/D). Altın kaplama, uzak galaksilerden kırmızıya kaymış kızılötesi fotonları %98’e yakın verimle yansıtır.',
    facts: [
      'Çok katmanlı güneş kalkanı teleskobun sıcak tarafı (+85 °C) ile soğuk optik tarafını (-230 °C) ayırır.',
      'Altıgen ayna petek yapısı roket kaportasına katlanıp yörüngede açılacak biçimde tasarlanır.',
      'Dünya atmosferi dışından gözlem, ışık kirliliğini ve atmosferik kırılmayı tamamen ortadan kaldırır.'
    ],
    simCodes: ['FİZ.11.3.10-zengin', 'FİZ.12.4.3']
  }),
  flight: Object.freeze({
    id: 'flight',
    title: 'Uçuş Komuta Merkezi',
    eyebrow: 'Merkez Komuta · Hazırlık & Kriz Yönetimi',
    accent: '#e2b878',
    camPos: [0.0, 2.75, -14.8],
    camTarget: [0.0, 1.38, -19.2],
    summary: 'Görev Kontrol Merkezi’nin kalbindeki üç ekranlı Uçuş Komuta konsolu. Tüm alt sistemlerden hazırlık onayı alır, T-10 fırlatma geri sayımını yönetir ve uzay havası krizlerine müdahale eder.',
    physics: 'Güneş patlamaları (CME) yüksek enerjili yüklü parçacık akısıyla iyonosferi bozar; yüksek frekanslı Ku/Ka ve optik bağlar zayıflarken daha uzun dalga boylu S-Band güvenli iletişim sağlar.',
    facts: [
      'Gerçek fırlatmalarda yörünge, güç/termal, telemetri ve haberleşme birimlerinin tamamı onay vermeden geri sayım T-10’a geçmez.',
      'Jeomanyetik fırtınalarda uydular güvenli moda alınır ve S-Band yedek anten hattına geçirilir.',
      'Görev saati (MET) fırlatma anında T-00:00:00 olarak sıfırlanır ve tüm telemetri kayıtları buna göre damgalanır.'
    ],
    simCodes: ['FİZ.12.3.5', 'FİZ.11.1.9']
  })
});

function createPrng(seedInit) {
  let seed = seedInit >>> 0;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function makeAerospaceFloorTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  // Deep architectural slate-terrazzo aerospace deck base
  const baseGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
  baseGrad.addColorStop(0, '#1b2635');
  baseGrad.addColorStop(0.5, '#223042');
  baseGrad.addColorStop(1, '#182230');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle terrazzo mineral flecks
  const rand = createPrng(4421);
  for (let i = 0; i < 2800; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    const r = 0.6 + rand() * 1.8;
    const pick = rand();
    ctx.fillStyle = pick > 0.82
      ? 'rgba(212, 160, 106, 0.06)'
      : (pick > 0.45 ? 'rgba(186, 214, 238, 0.055)' : 'rgba(7, 12, 20, 0.10)');
    ctx.fillRect(x, y, r, r);
  }

  // Architectural large-format deck slabs (256px) with subtle titanium bevel & recessed seam
  for (let p = 0; p < 1024; p += 256) {
    ctx.fillStyle = 'rgba(196, 222, 246, 0.045)';
    ctx.fillRect(p + 2, 0, 2, 1024);
    ctx.fillRect(0, p + 2, 1024, 2);
    ctx.fillStyle = 'rgba(4, 10, 18, 0.48)';
    ctx.fillRect(p, 0, 2, 1024);
    ctx.fillRect(0, p, 1024, 2);
  }
  // Fine brushed sub-grid
  ctx.strokeStyle = 'rgba(148, 184, 214, 0.075)';
  ctx.lineWidth = 1;
  for (let p = 128; p < 1024; p += 256) {
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(1024, p); ctx.stroke();
  }
  // Recessed bronze/titanium corner registration studs
  for (let x = 0; x < 1024; x += 256) {
    for (let y = 0; y < 1024; y += 256) {
      ctx.fillStyle = 'rgba(212, 160, 106, 0.34)';
      ctx.beginPath(); ctx.arc(x + 14, y + 14, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 242, y + 242, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 6);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeAerospaceFloorRoughness(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Calibrated satin-polished architectural terrazzo roughness (~0.42 -> rgb 108, used with material.roughness = 1.0)
  ctx.fillStyle = '#6c6c6c';
  ctx.fillRect(0, 0, 512, 512);
  const rand = createPrng(8821);
  // Subtle micro-polish variation & mineral matte flecks (0.36..0.52)
  for (let i = 0; i < 1800; i++) {
    const v = Math.round(92 + rand() * 40);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rand() * 512, rand() * 512, 2 + rand() * 5, 2 + rand() * 5);
  }
  // Matte recessed panel seams (high roughness -> rgb 218)
  ctx.fillStyle = '#dadada';
  for (let p = 0; p < 512; p += 128) {
    ctx.fillRect(p, 0, 3, 512);
    ctx.fillRect(0, p, 512, 3);
  }
  // Brushed metallic corner studs (low roughness -> rgb 68)
  ctx.fillStyle = '#444444';
  for (let x = 0; x < 512; x += 128) {
    for (let y = 0; y < 512; y += 128) {
      ctx.beginPath(); ctx.arc(x + 7, y + 7, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 121, y + 121, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 6);
  tex.anisotropy = 8;
  return tex;
}

export function makeAerospaceWallTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#243447');
  g.addColorStop(0.5, '#2c3f54');
  g.addColorStop(1, '#1f2e3f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Fine vertical acoustic micro-fluting
  for (let x = 0; x < 512; x += 8) {
    ctx.fillStyle = 'rgba(210, 232, 252, 0.032)';
    ctx.fillRect(x, 0, 2, 512);
    ctx.fillStyle = 'rgba(6, 12, 22, 0.08)';
    ctx.fillRect(x + 4, 0, 2, 512);
  }
  // Horizontal titanium panel reveals
  for (let y = 0; y < 512; y += 128) {
    ctx.fillStyle = 'rgba(5, 11, 20, 0.48)';
    ctx.fillRect(0, y, 512, 3);
    ctx.fillStyle = 'rgba(186, 220, 250, 0.085)';
    ctx.fillRect(0, y + 3, 512, 2);
  }
  // Vertical module joints
  for (let x = 0; x < 512; x += 256) {
    ctx.fillStyle = 'rgba(5, 11, 20, 0.42)';
    ctx.fillRect(x, 0, 3, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeSpaceWindowTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Deep orbital cosmos gradient
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#020612');
  sky.addColorStop(0.45, '#071429');
  sky.addColorStop(0.76, '#0d2c52');
  sky.addColorStop(1, '#1a5a96');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  // Diagonal Milky Way & turquoise-violet nebula band
  ctx.save();
  ctx.translate(512, 180);
  ctx.rotate(-0.18);
  const mw = ctx.createRadialGradient(0, 0, 20, 0, 0, 440);
  mw.addColorStop(0, 'rgba(125, 211, 252, 0.18)');
  mw.addColorStop(0.35, 'rgba(99, 102, 241, 0.14)');
  mw.addColorStop(0.7, 'rgba(236, 72, 153, 0.06)');
  mw.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = mw;
  ctx.fillRect(-560, -180, 1120, 360);
  ctx.restore();

  // Crisp multi-spectral starfield with occasional bright star cross-flares
  const rand = createPrng(9187);
  for (let i = 0; i < 620; i++) {
    const x = rand() * 1024;
    const y = rand() * 385;
    const big = rand() > 0.965;
    const r = big ? 2.1 : (rand() > 0.65 ? 1.15 : 0.65);
    const a = 0.38 + rand() * 0.62;
    const tint = rand();
    const col = tint > 0.82 ? `rgba(186,230,253,${a})` : (tint > 0.72 ? `rgba(254,240,138,${a})` : `rgba(255,255,255,${a})`);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (big) {
      ctx.strokeStyle = `rgba(186,230,253,${a * 0.45})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y);
      ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7);
      ctx.stroke();
    }
  }

  // Orbital sunrise golden flare on eastern horizon
  const sunFlare = ctx.createRadialGradient(785, 386, 6, 785, 386, 260);
  sunFlare.addColorStop(0, 'rgba(255, 248, 220, 0.95)');
  sunFlare.addColorStop(0.12, 'rgba(251, 191, 36, 0.52)');
  sunFlare.addColorStop(0.38, 'rgba(234, 88, 12, 0.18)');
  sunFlare.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sunFlare;
  ctx.fillRect(480, 120, 544, 392);

  // Curved Earth atmospheric limb + glowing sun-kissed horizon & cloud wisps
  ctx.save();
  ctx.beginPath();
  ctx.arc(512, 1740, 1365, Math.PI * 1.15, Math.PI * 1.85);
  ctx.lineTo(1024, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  const limb = ctx.createLinearGradient(0, 368, 0, 512);
  limb.addColorStop(0, '#93c5fd');
  limb.addColorStop(0.14, '#0369a1');
  limb.addColorStop(0.55, '#09264a');
  limb.addColorStop(1, '#030b18');
  ctx.fillStyle = limb;
  ctx.fill();

  // Soft outer Rayleigh + golden sunrise terminator glow along the limb
  const limbGlow = ctx.createLinearGradient(0, 375, 1024, 375);
  limbGlow.addColorStop(0, 'rgba(125, 211, 252, 0.72)');
  limbGlow.addColorStop(0.55, 'rgba(186, 230, 253, 0.88)');
  limbGlow.addColorStop(0.76, 'rgba(253, 224, 71, 0.96)');
  limbGlow.addColorStop(0.92, 'rgba(251, 146, 60, 0.82)');
  limbGlow.addColorStop(1, 'rgba(125, 211, 252, 0.55)');
  ctx.strokeStyle = limbGlow;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(226, 184, 120, 0.28)';
  ctx.lineWidth = 16;
  ctx.stroke();

  // Golden nightside city clusters & sunlit cloud bands on Earth limb
  ctx.clip();
  for (let i = 0; i < 52; i++) {
    const cx = 40 + rand() * 940;
    const cy = 408 + rand() * 92;
    const warm = cx > 620;
    ctx.fillStyle = warm ? 'rgba(254, 235, 186, 0.24)' : 'rgba(226, 244, 255, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24 + rand() * 48, 4 + rand() * 7, -0.08 + rand() * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 85; i++) {
    const gx = 80 + rand() * 580;
    const gy = 428 + rand() * 74;
    ctx.fillStyle = `rgba(253, 224, 71, ${0.30 + rand() * 0.52})`;
    ctx.fillRect(gx, gy, 1.9, 1.9);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSolarCellTexture(THREE, tintBlue = true) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = tintBlue ? '#102a56' : '#5c3310';
  ctx.fillRect(0, 0, 512, 256);
  const cols = 16;
  const rows = 8;
  const cw = 512 / cols;
  const ch = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      const y = r * ch;
      const grad = ctx.createLinearGradient(x, y, x + cw, y + ch);
      if (tintBlue) {
        grad.addColorStop(0, '#1e4282');
        grad.addColorStop(1, '#122854');
      } else {
        grad.addColorStop(0, '#c26d1f');
        grad.addColorStop(1, '#7c3f0e');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
      ctx.fillStyle = 'rgba(203,213,225,0.28)';
      ctx.fillRect(x + cw * 0.5, y + 2, 1, ch - 4);
    }
  }
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 254);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCrinkledFoilTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d98a18';
  ctx.fillRect(0, 0, 256, 256);
  const rand = createPrng(7731);
  for (let i = 0; i < 240; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const s = 10 + rand() * 26;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(254, 240, 138, 0.34)' : 'rgba(120, 53, 15, 0.32)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + s, y + (rand() - 0.5) * s);
    ctx.lineTo(x + (rand() - 0.5) * s, y + s);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLunarRegolithTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b929c';
  ctx.fillRect(0, 0, 512, 512);
  const rand = createPrng(3049);
  for (let i = 0; i < 2800; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const v = Math.round(112 + rand() * 56);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Micro & medium craters with sunlit rims and shadowed bowls
  for (let i = 0; i < 42; i++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const r = 6 + rand() * 34;
    const g = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
    g.addColorStop(0, 'rgba(52, 58, 68, 0.65)');
    g.addColorStop(0.75, 'rgba(92, 99, 110, 0.35)');
    g.addColorStop(0.92, 'rgba(206, 214, 224, 0.55)');
    g.addColorStop(1, 'rgba(139, 146, 156, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlanetTexture(THREE, kind) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rand = createPrng(kind.charCodeAt(0) * 197 + kind.length * 41);

  if (kind === 'sun') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#f59e0b');
    g.addColorStop(0.5, '#fde047');
    g.addColorStop(1, '#ea580c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 600; i++) {
      const x = rand() * 512;
      const y = rand() * 256;
      const r = 4 + rand() * 14;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(255, 251, 200, 0.28)' : 'rgba(220, 68, 12, 0.28)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'jupiter') {
    const bands = ['#c9986b', '#ead6b8', '#a65e38', '#e3c8a4', '#b86c40', '#f1e1c8', '#9c5a37', '#d8b288'];
    for (let y = 0; y < 256; y += 8) {
      ctx.fillStyle = bands[(y / 8) % bands.length];
      ctx.fillRect(0, y, 512, 9);
    }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,244,225,0.22)' : 'rgba(130,58,28,0.22)';
      ctx.beginPath();
      ctx.ellipse(rand() * 512, rand() * 256, 20 + rand() * 48, 2 + rand() * 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Great Red Spot
    ctx.fillStyle = '#b93c28';
    ctx.beginPath(); ctx.ellipse(290, 166, 26, 13, -0.06, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f3d4b8'; ctx.lineWidth = 3; ctx.stroke();
  } else if (kind === 'saturn') {
    const bands = ['#d8c493', '#eadbb0', '#c4aa74', '#e5d4a6', '#b79b65'];
    for (let y = 0; y < 256; y += 12) {
      ctx.fillStyle = bands[(y / 12) % bands.length];
      ctx.fillRect(0, y, 512, 13);
    }
  } else if (kind === 'mars') {
    ctx.fillStyle = '#c45b2c';
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 190; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(146, 56, 24, 0.32)' : 'rgba(234, 138, 76, 0.28)';
      ctx.beginPath();
      ctx.ellipse(rand() * 512, 24 + rand() * 208, 12 + rand() * 38, 6 + rand() * 18, rand(), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
    ctx.fillRect(0, 0, 512, 14);
    ctx.fillRect(0, 244, 512, 12);
  } else if (kind === 'earth') {
    ctx.fillStyle = '#0c4a82';
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#a38956' : '#2d7a47';
      ctx.beginPath();
      ctx.ellipse(rand() * 512, 36 + rand() * 184, 24 + rand() * 52, 14 + rand() * 28, rand() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.ellipse(rand() * 512, rand() * 256, 18 + rand() * 44, 4 + rand() * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 512, 14);
    ctx.fillRect(0, 242, 512, 14);
  } else if (kind === 'venus') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#d9b574');
    g.addColorStop(0.5, '#f2d99d');
    g.addColorStop(1, '#c99b56');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = 'rgba(255,248,225,0.22)';
      ctx.beginPath();
      ctx.ellipse(rand() * 512, rand() * 256, 40 + rand() * 70, 5 + rand() * 10, 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Mercury cratered basalt
    ctx.fillStyle = '#8b8f96';
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(62,66,74,0.45)' : 'rgba(182,188,196,0.38)';
      ctx.beginPath(); ctx.arc(rand() * 512, rand() * 256, 3 + rand() * 12, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSaturnRingTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 16;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0.0, 'rgba(210,190,150,0.0)');
  g.addColorStop(0.14, 'rgba(220,200,160,0.55)');
  g.addColorStop(0.42, 'rgba(242,226,186,0.88)');
  g.addColorStop(0.58, 'rgba(218,196,154,0.78)');
  // Cassini Division gap
  g.addColorStop(0.64, 'rgba(40,35,28,0.08)');
  g.addColorStop(0.70, 'rgba(40,35,28,0.08)');
  g.addColorStop(0.76, 'rgba(232,214,174,0.72)');
  g.addColorStop(0.92, 'rgba(196,178,144,0.42)');
  g.addColorStop(1.0, 'rgba(196,178,144,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeEvaChestPatchTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 160);
  // Turkish flag top-right
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(142, 16, 98, 62);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(178, 47, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e11d48';
  ctx.beginPath(); ctx.arc(183, 47, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(199, 47, 5, 0, Math.PI * 2); ctx.fill();
  // TUA telemetry status buttons on left
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(16, 16, 112, 128);
  const leds = ['#22c55e', '#38bdf8', '#f59e0b', '#22c55e'];
  leds.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(28 + i * 24, 30, 14, 14);
  });
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 18px ui-monospace, monospace';
  ctx.fillText('O2 99%', 26, 82);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 14px ui-monospace, monospace';
  ctx.fillText('0.30 ATM', 26, 108);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('TUA · EVA-01', 142, 114);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 156);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeOperatorMonitorTexture(THREE, title, accentHex, seedOffset = 0) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#071324');
  bg.addColorStop(1, '#040a14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(56,189,248,0.14)';
  ctx.lineWidth = 1;
  for (let x = 24; x < 512; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 42); ctx.lineTo(x, 238); ctx.stroke();
  }
  for (let y = 52; y < 240; y += 28) {
    ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(496, y); ctx.stroke();
  }
  ctx.fillStyle = accentHex;
  ctx.fillRect(16, 14, 6, 22);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(title, 30, 31);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 22; x < 310; x += 4) {
    const y = 140 + Math.sin((x + seedOffset * 40) * 0.032) * 48 + Math.cos(x * 0.08) * 9;
    if (x === 22) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const labels = ['İTKİ', 'GÜÇ', 'ISI', 'BAĞ', 'YÖR'];
  labels.forEach((lb, idx) => {
    const by = 64 + idx * 34;
    const val = 0.62 + ((idx * 19 + seedOffset * 13) % 34) / 100;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.fillText(lb, 336, by + 13);
    ctx.fillStyle = 'rgba(148,163,184,0.16)';
    ctx.fillRect(374, by, 114, 15);
    ctx.fillStyle = accentHex;
    ctx.fillRect(374, by, Math.round(114 * val), 15);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlaqueTexture(THREE, title, subtitle, accentHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 160);
  g.addColorStop(0, '#0c1828');
  g.addColorStop(1, '#12243b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 12, 160);
  ctx.strokeStyle = 'rgba(148,163,184,0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 508, 156);
  ctx.fillStyle = accentHex;
  ctx.font = '700 17px ui-monospace, monospace';
  ctx.fillText('TUA SERGİ İSTASYONU', 30, 44);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px system-ui, sans-serif';
  ctx.fillText(title, 30, 94);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 20px system-ui, sans-serif';
  ctx.fillText(subtitle, 30, 130);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeContactShadowTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
  g.addColorStop(0, 'rgba(2, 6, 14, 0.72)');
  g.addColorStop(0.6, 'rgba(2, 6, 14, 0.34)');
  g.addColorStop(1, 'rgba(2, 6, 14, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

export function createTuaSpaceExhibits(THREE, { scene, hall }) {
  const root = new THREE.Group();
  root.name = 'TuaSpaceExhibitsPack';
  (hall || scene).add(root);

  const disposables = [];
  const pickTargets = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };
  const trackTex = (t) => { disposables.push(t); return t; };

  const tagExhibit = (obj, exhibitId) => {
    obj.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.tuaExhibitId = exhibitId;
        pickTargets.push(ch);
      }
    });
  };

  // Shared high-grade PBR aerospace materials (react richly to scene.environment IBL)
  const darkTitanium = trackMat(new THREE.MeshStandardMaterial({ color: 0x263445, metalness: 0.68, roughness: 0.30 }));
  const carbonSlate = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a2432, metalness: 0.52, roughness: 0.38 }));
  const brushedAlum = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6dfe8, metalness: 0.78, roughness: 0.24 }));
  const champagneBronze = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a06a, metalness: 0.82, roughness: 0.26 }));
  const foilTex = trackTex(makeCrinkledFoilTexture(THREE));
  const goldFoil = trackMat(new THREE.MeshStandardMaterial({
    map: foilTex,
    color: 0xffd166,
    metalness: 0.92,
    roughness: 0.22,
    emissive: 0x78350f,
    emissiveIntensity: 0.10
  }));
  const mirrorGold = trackMat(new THREE.MeshStandardMaterial({
    color: 0xf7c948,
    metalness: 0.96,
    roughness: 0.10,
    emissive: 0x7c4a03,
    emissiveIntensity: 0.14
  }));
  const glassVitrine = trackMat(new THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.13,
        roughness: 0.06,
        metalness: 0.12,
        reflectivity: 0.95,
        depthWrite: false
      })
    : new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.14, roughness: 0.08, depthWrite: false }));

  const contactTex = trackTex(makeContactShadowTexture(THREE));
  const contactMat = trackMat(new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false }));
  const addContactShadow = (parent, radius) => {
    const s = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(radius * 2.2, radius * 2.2)), contactMat);
    s.rotation.x = -Math.PI / 2;
    s.position.y = 0.015;
    parent.add(s);
  };

  // ---------------------------------------------------------------------------
  // 1. ARCHITECTURAL TITANIUM PILASTERS & SOFT RECESSED COVE DIFFUSERS
  // ---------------------------------------------------------------------------
  const coveSoftMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xcbe8ff }));
  for (const side of [-1, 1]) {
    for (const z of [-20.7, -16.1, -11.5, -6.9, -2.3, 2.3, 6.9, 11.5, 16.1, 20.7]) {
      const pilaster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 10.2, 0.44)), darkTitanium);
      pilaster.position.set(side * 17.52, 5.1, z);
      const bronzeRib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 10.1, 0.48)), champagneBronze);
      bronzeRib.position.set(side * 17.26, 5.1, z);
      const diffuser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 8.2, 0.075)), coveSoftMat);
      diffuser.position.set(side * 17.22, 5.1, z);
      root.add(pilaster, bronzeRib, diffuser);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. WEST ALCOVE: MUSEUM-GRADE 3D SOLAR SYSTEM ORRERY (-13.8, 0, -2.2)
  // ---------------------------------------------------------------------------
  const orreryGroup = new THREE.Group();
  orreryGroup.position.set(-12.8, 0, -6.4);
  addContactShadow(orreryGroup, 1.85);
  const orreryPlinthBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.52, 1.72, 0.24, 48)), carbonSlate);
  orreryPlinthBot.position.y = 0.12;
  orreryPlinthBot.castShadow = true;
  orreryPlinthBot.receiveShadow = true;
  const orreryBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.36, 1.48, 0.72, 48)), darkTitanium);
  orreryBase.position.y = 0.60;
  orreryBase.castShadow = true;
  orreryBase.receiveShadow = true;
  const orreryRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.38, 0.042, 14, 56)), champagneBronze);
  orreryRim.rotation.x = Math.PI / 2;
  orreryRim.position.y = 0.97;
  const orreryTopDeck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.32, 1.32, 0.03, 48)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0f1a29, metalness: 0.6, roughness: 0.22 }))
  );
  orreryTopDeck.position.y = 0.97;
  const orreryCenterStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.08, 0.92, 16)), champagneBronze);
  orreryCenterStem.position.y = 1.42;

  const orreryPlaque = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.22, 0.38)),
    trackMat(new THREE.MeshBasicMaterial({ map: trackTex(makePlaqueTexture(THREE, 'Güneş Sistemi', 'Kepler Yörünge Modeli', '#f59e0b')) }))
  );
  orreryPlaque.position.set(1.50, 0.56, 0);
  orreryPlaque.rotation.order = 'YXZ';
  orreryPlaque.rotation.y = Math.PI / 2;
  orreryPlaque.rotation.x = -0.24;
  orreryGroup.add(orreryPlinthBot, orreryBase, orreryRim, orreryTopDeck, orreryCenterStem, orreryPlaque);

  const orrerySystem = new THREE.Group();
  orrerySystem.position.y = 1.98;
  const sunTex = trackTex(makePlanetTexture(THREE, 'sun'));
  const sunCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.31, 32, 24)),
    trackMat(new THREE.MeshStandardMaterial({ map: sunTex, emissiveMap: sunTex, emissive: 0xffb703, emissiveIntensity: 1.35, roughness: 0.4 }))
  );
  const sunCoronaMat = trackMat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    vertexShader: `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float rim = pow(max(0.0, 1.0 - abs(dot(vN, vV))), 2.2);
        gl_FragColor = vec4(1.0, 0.68, 0.16, rim * 0.72);
      }
    `
  }));
  const sunHalo = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 28, 22)), sunCoronaMat);
  const sunLight = new THREE.PointLight(0xfbbf24, 2.8, 7.5);
  orrerySystem.add(sunCore, sunHalo, sunLight);

  const satRingTex = trackTex(makeSaturnRingTexture(THREE));
  const orreryPivots = [];
  let orreryFocusPlanet = null;
  for (const ps of ORRERY_PLANETS) {
    const ringMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xd4a06a,
      emissive: 0x000000,
      emissiveIntensity: 0,
      metalness: 0.8,
      roughness: 0.3,
      transparent: true,
      opacity: 0.48
    }));
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(ps.r, 0.008, 8, 64)),
      ringMat
    );
    ring.rotation.x = Math.PI / 2;
    orrerySystem.add(ring);

    const piv = new THREE.Group();
    const pTex = trackTex(makePlanetTexture(THREE, ps.kind));
    const pMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(ps.size, 28, 20)),
      trackMat(new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.52, metalness: 0.08 }))
    );
    pMesh.position.x = ps.r;
    if (ps.hasRing) {
      const rGeo = trackGeo(new THREE.RingGeometry(ps.size * 1.38, ps.size * 2.38, 48));
      // Remap UVs radially so Saturn ring texture displays concentric bands + Cassini division
      const posAttr = rGeo.attributes.position;
      const uvAttr = rGeo.attributes.uv;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vy = posAttr.getY(i);
        const rad = Math.hypot(vx, vy);
        const u = (rad - ps.size * 1.38) / (ps.size * 1.0);
        uvAttr.setXY(i, Math.max(0, Math.min(1, u)), 0.5);
      }
      const satRing = new THREE.Mesh(
        rGeo,
        trackMat(new THREE.MeshStandardMaterial({ map: satRingTex, transparent: true, side: THREE.DoubleSide, roughness: 0.65, depthWrite: false }))
      );
      satRing.rotation.x = Math.PI * 0.38;
      pMesh.add(satRing);
    }
    if (ps.hasMoon) {
      const m = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.026, 14, 12)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 }))
      );
      m.position.set(0.16, 0.03, 0);
      pMesh.add(m);
    }
    const selHalo = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(ps.size * 1.42, 0.011, 8, 28)),
      trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(ps.accent), transparent: true, opacity: 0.0 }))
    );
    selHalo.rotation.x = Math.PI / 2;
    pMesh.add(selHalo);

    piv.add(pMesh);
    orrerySystem.add(piv);
    orreryPivots.push({ kind: ps.kind, accentHex: parseInt(ps.accent.replace('#', ''), 16) || 0xf59e0b, piv, pMesh, ring, ringMat, selHalo, speed: ps.speed });
  }
  orreryGroup.add(orrerySystem);
  root.add(orreryGroup);
  tagExhibit(orreryGroup, 'orrery');

  // ---------------------------------------------------------------------------
  // 3. EAST ALCOVE: MUSEUM-GRADE ARTICULATED TURKISH EVA SPACE SUIT (+9.3, 0, -1.8)
  // ---------------------------------------------------------------------------
  const evaGroup = new THREE.Group();
  evaGroup.position.set(12.8, 0, -6.4);
  addContactShadow(evaGroup, 1.55);
  const evaPlinthBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.26, 1.44, 0.24, 48)), carbonSlate);
  evaPlinthBot.position.y = 0.12;
  evaPlinthBot.castShadow = true;
  evaPlinthBot.receiveShadow = true;
  const evaBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.16, 1.24, 0.34, 48)), darkTitanium);
  evaBase.position.y = 0.41;
  evaBase.castShadow = true;
  evaBase.receiveShadow = true;
  const evaBrassTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.17, 0.032, 12, 48)), champagneBronze);
  evaBrassTrim.rotation.x = Math.PI / 2;
  evaBrassTrim.position.y = 0.58;
  const evaTopCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.18, 1.22, 0.20, 48)), darkTitanium);
  evaTopCap.position.y = 3.24;
  evaTopCap.castShadow = true;
  const evaTopTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.19, 0.028, 12, 48)), champagneBronze);
  evaTopTrim.rotation.x = Math.PI / 2;
  evaTopTrim.position.y = 3.14;
  const evaRingMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  const evaRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.02, 0.02, 10, 48)),
    evaRingMat
  );
  evaRing.rotation.x = Math.PI / 2;
  evaRing.position.y = 0.59;
  // Ultra-clear museum glass cylinder + 4 slim titanium corner mullions
  const evaGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.10, 1.10, 2.54, 48, 1, true)), glassVitrine);
  evaGlass.position.y = 1.86;
  for (let k = 0; k < 4; k++) {
    const ang = (k * Math.PI) / 2 + Math.PI / 4;
    const strut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 2.56, 8)), brushedAlum);
    strut.position.set(Math.cos(ang) * 1.11, 1.86, Math.sin(ang) * 1.11);
    evaGroup.add(strut);
  }
  const evaLight = new THREE.PointLight(0xe0f2fe, 2.6, 5.5);
  evaLight.position.set(-0.35, 2.95, 0.35);

  // Sculpted articulated EVA Space Suit
  const suitPivot = new THREE.Group();
  suitPivot.position.y = 0.59;
  suitPivot.rotation.y = -Math.PI / 2;
  const suitFabric = trackMat(new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.56, metalness: 0.08 }));
  const suitBellows = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.68, metalness: 0.14 }));
  const suitDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.42 }));
  const flagRed = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.36, metalness: 0.18 }));
  const dcmTex = trackTex(makeEvaChestPatchTexture(THREE));

  // Hard Upper Torso (tapered chest + shoulders + waist brief)
  const chestUpper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.24, 0.52, 24)), suitFabric);
  chestUpper.scale.set(1.12, 1, 0.78);
  chestUpper.position.y = 1.44;
  const waistRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.036, 10, 28)), brushedAlum);
  waistRing.rotation.x = Math.PI / 2;
  waistRing.scale.set(1.12, 0.80, 1);
  waistRing.position.y = 1.15;
  const hipBrief = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.23, 0.21, 0.24, 20)), suitFabric);
  hipBrief.scale.set(1.10, 1, 0.80);
  hipBrief.position.y = 1.02;

  // DCM Chest Display & Control Module with Turkish flag & telemetry
  const dcmBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.22, 0.14)), darkTitanium);
  dcmBox.position.set(0, 1.44, 0.23);
  const dcmFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.29, 0.19)), trackMat(new THREE.MeshBasicMaterial({ map: dcmTex })));
  dcmFace.position.set(0, 0, 0.072);
  dcmBox.add(dcmFace);

  // Sculpted PLSS Backpack with twin O2 cylinders & antenna
  const plssBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.68, 0.24)), suitFabric);
  plssBody.position.set(0, 1.45, -0.26);
  const plssTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.10, 0.26)), brushedAlum);
  plssTop.position.set(0, 1.82, -0.26);
  const plssAnt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.012, 0.42, 8)), brushedAlum);
  plssAnt.position.set(0.18, 2.04, -0.32);
  for (const sx of [-0.12, 0.12]) {
    const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.50, 16)), brushedAlum);
    tank.position.set(sx, 1.42, -0.38);
    suitPivot.add(tank);
  }

  // Pressure Helmet with gold-mirrored reflective visor, neck ring & dual floodlights
  const neckRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.032, 12, 28)), flagRed);
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.y = 1.74;
  const helmetShell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 28, 22)), suitFabric);
  helmetShell.scale.set(1.0, 1.06, 1.04);
  helmetShell.position.y = 1.94;
  const innerShieldMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.2,
    roughness: 0.12,
    transparent: true,
    opacity: 0.38
  }));
  const innerShield = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.194, 24, 18, -1.0, 2.0, 0.62, 1.32)), innerShieldMat);
  innerShield.position.set(0, 1.94, 0.038);
  innerShield.rotation.y = Math.PI / 2;
  const innerDarkFace = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.176, 18, 14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8, metalness: 0.1 }))
  );
  innerDarkFace.position.set(0, 1.94, 0.02);
  const evaVisorPivot = new THREE.Group();
  evaVisorPivot.position.set(0, 1.94, 0.0);
  const evaVisorMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xf7c948,
    metalness: 0.96,
    roughness: 0.10,
    emissive: 0x7c4a03,
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.98
  }));
  const visor = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.208, 28, 20, -1.05, 2.1, 0.58, 1.38)), evaVisorMat);
  visor.position.set(0, 0, 0.042);
  visor.rotation.y = Math.PI / 2;
  evaVisorPivot.add(visor);
  const helmetBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.215, 0.018, 10, 28)), brushedAlum);
  helmetBand.position.set(0, 1.95, 0.02);
  const evaLampMats = [];
  const evaLampCones = [];
  for (const sx of [-1, 1]) {
    const pod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.07, 0.09)), darkTitanium);
    pod.position.set(sx * 0.22, 1.96, 0.03);
    const lMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    const lamp = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.022, 12)), lMat);
    lamp.position.set(0, 0, 0.046);
    const cMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.85, 16, 1, true)), cMat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(0, 0, 0.47);
    pod.add(lamp, cone);
    evaLampMats.push(lMat);
    evaLampCones.push(cMat);
    suitPivot.add(pod);
  }

  // Articulated Arms & Legs with ribbed pressure-bellows rings & boots
  for (const s of [-1, 1]) {
    // Shoulder cap + mission red stripe
    const shoulder = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 16, 14)), suitFabric);
    shoulder.position.set(s * 0.31, 1.62, 0);
    const upperArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.092, 0.082, 0.34, 16)), suitFabric);
    upperArm.position.set(s * 0.36, 1.43, 0.02);
    upperArm.rotation.z = s * 0.20;
    const armStripe = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.088, 0.014, 8, 18)), flagRed);
    armStripe.rotation.x = Math.PI / 2;
    armStripe.position.set(s * 0.36, 1.46, 0.02);
    const elbowJoint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.082, 14, 12)), suitBellows);
    elbowJoint.position.set(s * 0.40, 1.24, 0.05);
    const forearm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.078, 0.068, 0.30, 16)), suitFabric);
    forearm.position.set(s * 0.41, 1.09, 0.11);
    forearm.rotation.x = -0.34;
    const wristRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.068, 0.014, 8, 18)), brushedAlum);
    wristRing.rotation.x = Math.PI / 2 - 0.34;
    wristRing.position.set(s * 0.41, 0.94, 0.16);
    const glove = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 14, 12)), suitDark);
    glove.scale.set(0.95, 1.22, 0.85);
    glove.position.set(s * 0.41, 0.88, 0.18);

    // Legs: thigh, knee bellows, shin, treaded lunar boot
    const thigh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.118, 0.102, 0.44, 18)), suitFabric);
    thigh.position.set(s * 0.145, 0.74, 0.01);
    const knee = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.098, 14, 12)), suitBellows);
    knee.position.set(s * 0.145, 0.50, 0.03);
    const shin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.098, 0.088, 0.40, 18)), suitFabric);
    shin.position.set(s * 0.145, 0.28, 0.01);
    const bootUpper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.10, 0.26)), suitDark);
    bootUpper.position.set(s * 0.145, 0.06, 0.05);
    const bootSole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.032, 0.28)), brushedAlum);
    bootSole.position.set(s * 0.145, 0.016, 0.05);
    suitPivot.add(shoulder, upperArm, armStripe, elbowJoint, forearm, wristRing, glove, thigh, knee, shin, bootUpper, bootSole);
  }
  suitPivot.add(chestUpper, waistRing, hipBrief, dcmBox, plssBody, plssTop, plssAnt, neckRing, helmetShell, innerDarkFace, innerShield, evaVisorPivot, helmetBand);

  const evaPlaque = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.22, 0.38)),
    trackMat(new THREE.MeshBasicMaterial({ map: trackTex(makePlaqueTexture(THREE, 'EVA Uzay Giysisi', 'İlk İnsanlı Uzay Misyonu', '#22d3ee')) }))
  );
  evaPlaque.position.set(-1.32, 0.54, 0);
  evaPlaque.rotation.order = 'YXZ';
  evaPlaque.rotation.y = -Math.PI / 2;
  evaPlaque.rotation.x = -0.24;
  evaGroup.add(evaPlinthBot, evaBase, evaBrassTrim, evaTopCap, evaTopTrim, evaRing, evaGlass, evaLight, suitPivot, evaPlaque);
  root.add(evaGroup);
  tagExhibit(evaGroup, 'eva');

  // ---------------------------------------------------------------------------
  // 4. SOUTH-WEST ALCOVE: SCULPTED AYAP-1 LUNAR ROVER DIORAMA (-8.6, 0, 8.4)
  // ---------------------------------------------------------------------------
  const roverGroup = new THREE.Group();
  roverGroup.position.set(-11.4, 0, 6.2);
  addContactShadow(roverGroup, 2.2);
  const lunarBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.88, 2.06, 0.46, 48)), darkTitanium);
  lunarBase.position.y = 0.23;
  lunarBase.castShadow = true;
  lunarBase.receiveShadow = true;
  const lunarRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.88, 0.036, 12, 48)), champagneBronze);
  lunarRim.rotation.x = Math.PI / 2;
  lunarRim.position.y = 0.46;

  // Vertex-displaced sculpted cratered regolith terrain disc (polar grid for smooth 3D crater relief)
  const regTex = trackTex(makeLunarRegolithTexture(THREE));
  const regRadius = 1.82;
  const regRings = 16;
  const regSegs = 48;
  const regPositions = [];
  const regUvs = [];
  const regIndices = [];
  const craters = [
    { x: -0.78, z: 0.72, r: 0.42, depth: 0.11 },
    { x: 0.86, z: 0.56, r: 0.34, depth: 0.09 },
    { x: 0.22, z: -0.96, r: 0.46, depth: 0.10 },
    { x: -0.94, z: -0.48, r: 0.28, depth: 0.075 }
  ];
  const sampleRegHeight = (x, z) => {
    const dist = Math.hypot(x, z);
    const edgeFade = Math.max(0, 1 - Math.pow(dist / regRadius, 4));
    let h = (Math.sin(x * 3.1) * Math.cos(z * 2.8) * 0.025 + Math.sin(x * 6.4 + z * 5.2) * 0.012) * edgeFade;
    for (const c of craters) {
      const d = Math.hypot(x - c.x, z - c.z) / c.r;
      if (d < 1.38) {
        if (d < 0.82) h -= c.depth * (1 - (d / 0.82) ** 2) * edgeFade;
        else {
          const rimT = Math.exp(-((d - 1.0) ** 2) / 0.032);
          h += c.depth * 0.38 * rimT * edgeFade;
        }
      }
    }
    return h;
  };
  regPositions.push(0, sampleRegHeight(0, 0), 0);
  regUvs.push(0.5, 0.5);
  for (let ri = 1; ri <= regRings; ri++) {
    const r = (ri / regRings) * regRadius;
    for (let si = 0; si < regSegs; si++) {
      const ang = (si / regSegs) * Math.PI * 2;
      const vx = Math.cos(ang) * r;
      const vz = Math.sin(ang) * r;
      regPositions.push(vx, sampleRegHeight(vx, vz), vz);
      regUvs.push(0.5 + vx / (regRadius * 2), 0.5 + vz / (regRadius * 2));
    }
  }
  for (let si = 0; si < regSegs; si++) {
    const next = (si + 1) % regSegs;
    regIndices.push(0, 1 + next, 1 + si);
  }
  for (let ri = 1; ri < regRings; ri++) {
    const ringA = 1 + (ri - 1) * regSegs;
    const ringB = 1 + ri * regSegs;
    for (let si = 0; si < regSegs; si++) {
      const next = (si + 1) % regSegs;
      regIndices.push(ringA + si, ringA + next, ringB + next);
      regIndices.push(ringA + si, ringB + next, ringB + si);
    }
  }
  const regGeo = trackGeo(new THREE.BufferGeometry());
  regGeo.setAttribute('position', new THREE.Float32BufferAttribute(regPositions, 3));
  regGeo.setAttribute('uv', new THREE.Float32BufferAttribute(regUvs, 2));
  regGeo.setIndex(regIndices);
  regGeo.computeVertexNormals();
  const regMat = trackMat(new THREE.MeshStandardMaterial({ map: regTex, roughness: 0.94, metalness: 0.04 }));
  const regMesh = new THREE.Mesh(regGeo, regMat);
  regMesh.position.y = 0.48;
  regMesh.receiveShadow = true;
  roverGroup.add(lunarBase, lunarRim, regMesh);

  // Sculpted angular basalt lunar rocks
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.14, 0));
  const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x646b75, roughness: 0.92, metalness: 0.06 }));
  for (const [rx, rz, rs] of [[-1.15, 0.55, 1.2], [1.18, -0.62, 1.5], [0.72, 1.15, 0.9], [-0.88, -1.05, 1.1]]) {
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(rx, 0.52, rz);
    rock.scale.set(rs, rs * 0.65, rs * 0.85);
    rock.rotation.set(rx, rz, rx + rz);
    roverGroup.add(rock);
  }

  // Sculpted 6-Wheeled Rocker-Bogie AYAP-1 Rover
  const roverBodyGroup = new THREE.Group();
  roverBodyGroup.position.set(0, 0.48, 0);
  roverBodyGroup.rotation.y = 0.72;
  const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.34, 1.24)), goldFoil);
  chassis.position.y = 0.46;
  const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.98, 0.055, 1.30)), brushedAlum);
  deck.position.y = 0.65;
  const wheelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.38 }));
  const wheelRimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a06a, metalness: 0.85, roughness: 0.25 }));
  const roverWheels = [];
  for (const sx of [-0.62, 0.62]) {
    // Articulated rocker-bogie suspension struts
    const mainStrut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.04, 8)), brushedAlum);
    mainStrut.rotation.x = Math.PI / 2;
    mainStrut.position.set(sx * 0.84, 0.34, 0);
    roverBodyGroup.add(mainStrut);
    for (const sz of [-0.48, 0.0, 0.48]) {
      const legStrut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8)), brushedAlum);
      legStrut.position.set(sx * 0.90, 0.25, sz);
      roverBodyGroup.add(legStrut);
      const wGrp = new THREE.Group();
      wGrp.position.set(sx, 0.16, sz);
      const tire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 20)), wheelMat);
      tire.rotation.z = Math.PI / 2;
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.155, 12)), wheelRimMat);
      hub.rotation.z = Math.PI / 2;
      wGrp.add(tire, hub);
      roverBodyGroup.add(wGrp);
      roverWheels.push(wGrp);
    }
  }
  const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.042, 0.72, 12)), brushedAlum);
  mast.position.set(0, 1.00, 0.36);
  const roverCamHead = new THREE.Group();
  roverCamHead.position.set(0, 1.38, 0.36);
  const camBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.15, 0.18)), brushedAlum);
  const lensMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  for (const lx of [-0.09, 0.09]) {
    const lens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 14)), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, 0, 0.095);
    roverCamHead.add(lens);
  }
  roverCamHead.add(camBox);

  // 3D Laser Spectrometer Beam originating from roverCamHead
  const laserGroup = new THREE.Group();
  const laserLen = 1.65;
  const laserBeamMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  const laserBeam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.014, laserLen, 10)), laserBeamMat);
  const laserDir = new THREE.Vector3(0, -1.25, 1.08).normalize();
  laserBeam.position.copy(laserDir).multiplyScalar(laserLen * 0.5).add(new THREE.Vector3(0, 0, 0.1));
  laserBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), laserDir);
  const laserDotMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }));
  const laserDot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 12, 10)), laserDotMat);
  laserDot.position.copy(laserDir).multiplyScalar(laserLen).add(new THREE.Vector3(0, 0, 0.1));
  laserGroup.add(laserBeam, laserDot);
  laserGroup.visible = false;
  roverCamHead.add(laserGroup);

  // High-gain parabolic dish on rear-left
  const rDish = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 18, 12, 0, Math.PI * 2, 0, 1.0)), brushedAlum);
  rDish.position.set(-0.28, 0.96, -0.34);
  rDish.rotation.x = -0.65;
  const rDishStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.30, 8)), brushedAlum);
  rDishStem.position.set(-0.28, 0.80, -0.34);

  // Textured PV solar deck
  const pvTex = trackTex(makeSolarCellTexture(THREE, true));
  const roverSolar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.22, 0.03, 0.56)),
    trackMat(new THREE.MeshStandardMaterial({ map: pvTex, metalness: 0.55, roughness: 0.22 }))
  );
  roverSolar.position.set(0, 0.80, -0.26);
  roverSolar.rotation.x = 0.20;
  roverBodyGroup.add(chassis, deck, mast, roverCamHead, rDish, rDishStem, roverSolar);

  const roverPlaque = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.26, 0.38)),
    trackMat(new THREE.MeshBasicMaterial({ map: trackTex(makePlaqueTexture(THREE, 'AYAP-1 Ay Aracı', '6 Tekerlekli Keşif', '#a78bfa')) }))
  );
  roverPlaque.position.set(1.48, 0.56, 1.28);
  roverPlaque.rotation.order = 'YXZ';
  roverPlaque.rotation.y = Math.PI * 0.28;
  roverPlaque.rotation.x = -0.24;
  const roverSpot = new THREE.PointLight(0xfff4e0, 2.8, 7.0);
  roverSpot.position.set(0.75, 3.25, -0.85);
  roverGroup.add(roverBodyGroup, roverPlaque, roverSpot);
  root.add(roverGroup);
  tagExhibit(roverGroup, 'rover');

  // ---------------------------------------------------------------------------
  // 5. SOUTH-EAST ALCOVE: 18-SEGMENT GOLD HONEYCOMB SPACE TELESCOPE (+8.6, 0, 8.4)
  // ---------------------------------------------------------------------------
  const teleGroup = new THREE.Group();
  teleGroup.position.set(11.4, 0, 6.2);
  addContactShadow(teleGroup, 1.9);
  const teleBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.52, 1.72, 0.52, 48)), darkTitanium);
  teleBase.position.y = 0.26;
  teleBase.castShadow = true;
  teleBase.receiveShadow = true;
  const teleTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.52, 0.034, 12, 48)), champagneBronze);
  teleTrim.rotation.x = Math.PI / 2;
  teleTrim.position.y = 0.53;
  const teleStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.18, 0.64, 18)), brushedAlum);
  teleStem.position.y = 0.84;
  teleGroup.add(teleBase, teleTrim, teleStem);

  const telePivot = new THREE.Group();
  telePivot.position.y = 1.52;
  telePivot.rotation.y = -0.68;
  // 5-layer tensioned silver-violet diamond Kapton sunshield
  const shieldGeo = trackGeo(new THREE.CylinderGeometry(1.26, 1.26, 0.012, 4));
  const shieldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.18, emissive: 0x312e81, emissiveIntensity: 0.12 }));
  for (let i = 0; i < 5; i++) {
    const sh = new THREE.Mesh(shieldGeo, shieldMat);
    sh.scale.set(1.26 - i * 0.04, 1, 0.74 - i * 0.025);
    sh.position.y = -0.38 + i * 0.045;
    telePivot.add(sh);
  }
  // 18-Segment Honeycomb Gold Beryllium Primary Mirror (2 full hexagonal rings, center hole for baffle)
  const hexGeo = trackGeo(new THREE.CylinderGeometry(0.132, 0.132, 0.038, 6));
  hexGeo.rotateX(Math.PI / 2);
  const mirrorRig = new THREE.Group();
  mirrorRig.position.set(0, 0.56, -0.14);
  mirrorRig.rotation.x = -0.12;
  const backplane = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.04, 6)), carbonSlate);
  backplane.rotation.x = Math.PI / 2;
  backplane.position.z = -0.04;
  mirrorRig.add(backplane);

  const hexR = 0.140;
  const hexCoords = [];
  for (let q = -2; q <= 2; q++) {
    for (let r = -2; r <= 2; r++) {
      if (q === 0 && r === 0) continue; // central aft-optics baffle hole
      if (Math.abs(q + r) <= 2) {
        const hx = hexR * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
        const hy = hexR * (1.5 * r);
        hexCoords.push([hx, hy]);
      }
    }
  }
  for (const [hx, hy] of hexCoords) {
    const seg = new THREE.Mesh(hexGeo, mirrorGold);
    seg.position.set(hx, hy, 0);
    mirrorRig.add(seg);
  }
  // Central black aft-optics baffle cone
  const baffle = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.13, 0.24, 12)), carbonSlate);
  baffle.rotation.x = Math.PI / 2;
  baffle.position.z = 0.10;
  mirrorRig.add(baffle);

  // 3-Strut Carbon-Fiber Secondary Mirror Tripod
  const secMirror = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.045, 16)), mirrorGold);
  secMirror.rotation.x = Math.PI / 2;
  secMirror.position.set(0, 0.02, 0.92);
  mirrorRig.add(secMirror);
  const strutStarts = [[0, 0.68, 0], [-0.56, -0.44, 0], [0.56, -0.44, 0]];
  const strutEnd = new THREE.Vector3(0, 0.02, 0.90);
  const upAxis = new THREE.Vector3(0, 1, 0);
  for (const [sx, sy, sz] of strutStarts) {
    const p1 = new THREE.Vector3(sx, sy, sz);
    const dir = new THREE.Vector3().subVectors(strutEnd, p1);
    const len = dir.length();
    const strut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.015, len, 8)), carbonSlate);
    strut.position.copy(p1).addScaledVector(dir, 0.5);
    strut.quaternion.setFromUnitVectors(upAxis, dir.normalize());
    mirrorRig.add(strut);
  }
  telePivot.add(mirrorRig);

  // 3D Optical Ray-Trace Beams (Incoming starlight -> primary -> secondary -> aft baffle)
  const rayGroup = new THREE.Group();
  const rayInMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  const rayFocusMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  const incomingBeam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 1.65, 24, 1, true)), rayInMat);
  incomingBeam.rotation.x = Math.PI / 2;
  incomingBeam.position.set(0, 0, 0.84);
  const primaryToSec = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.10, 0.56, 0.90, 24, 1, true)), rayFocusMat);
  primaryToSec.rotation.x = Math.PI / 2;
  primaryToSec.position.set(0, 0.01, 0.46);
  const secToBaffle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.10, 0.82, 16, 1, true)), rayFocusMat);
  secToBaffle.rotation.x = Math.PI / 2;
  secToBaffle.position.set(0, 0.01, 0.50);
  rayGroup.add(incomingBeam, primaryToSec, secToBaffle);
  rayGroup.visible = true;
  mirrorRig.add(rayGroup);

  const telePlaque = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.26, 0.38)),
    trackMat(new THREE.MeshBasicMaterial({ map: trackTex(makePlaqueTexture(THREE, 'Uzay Teleskobu', '18 Parçalı Altın Ayna', '#10b981')) }))
  );
  telePlaque.position.set(-1.38, 0.56, 1.24);
  telePlaque.rotation.order = 'YXZ';
  telePlaque.rotation.y = -Math.PI * 0.28;
  telePlaque.rotation.x = -0.24;
  const teleSpot = new THREE.PointLight(0xfff3d4, 3.2, 7.5);
  teleSpot.position.set(-0.95, 3.35, -0.95);
  teleGroup.add(telePivot, telePlaque, teleSpot);
  root.add(teleGroup);
  tagExhibit(teleGroup, 'telescope');

  // ---------------------------------------------------------------------------
  // 6. CURVED MISSION CONTROL AMPHITHEATER CONSOLES + OVERHEAD DIGITAL CLOCK
  // ---------------------------------------------------------------------------
  const opSpecs = [
    { x: -5.8, z: -20.2, rotY:  0.20, title: 'YÖRÜNGE DİNAMİĞİ', accent: '#e2b878', seed: 1, triple: false },
    { x:  0.0, z: -19.2, rotY:  0.00, title: 'UÇUŞ KOMUTA MERKEZİ', accent: '#f0c47a', seed: 5, triple: true, pickable: true },
    { x:  5.8, z: -20.2, rotY: -0.20, title: 'GÜÇ VE TERMAL YÖNETİM',  accent: '#34d399', seed: 2, triple: false },
    { x: -6.2, z: -15.4, rotY:  0.16, title: 'TELEMETRİ VE VERİ', accent: '#f59e0b', seed: 3, triple: false },
    { x:  6.2, z: -15.4, rotY: -0.16, title: 'HABERLEŞME HATTI',    accent: '#fb7185', seed: 4, triple: false }
  ];
  const opAccentMats = [];
  for (const op of opSpecs) {
    const desk = new THREE.Group();
    desk.position.set(op.x, 0, op.z);
    desk.rotation.y = op.rotY;
    const deskW = op.triple ? 3.85 : 2.85;
    const topW = op.triple ? 4.04 : 3.04;
    addContactShadow(desk, op.triple ? 2.25 : 1.85);
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(deskW, 0.84, 0.90)), carbonSlate);
    body.position.y = 0.42;
    body.castShadow = true;
    body.receiveShadow = true;
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(topW, 0.075, 1.06)), darkTitanium);
    top.position.y = 0.88;
    top.castShadow = true;
    const edgeAccentMat = trackMat(new THREE.MeshBasicMaterial({ color: op.accent, transparent: true, opacity: 0.92 }));
    opAccentMats.push({ mat: edgeAccentMat, baseColor: new THREE.Color(op.accent) });
    const edgeAccent = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(topW - 0.08, 0.026, 0.026)),
      edgeAccentMat
    );
    edgeAccent.position.set(0, 0.88, 0.53);
    const monTex = trackTex(makeOperatorMonitorTexture(THREE, op.title, op.accent, op.seed));
    const monMat = trackMat(new THREE.MeshBasicMaterial({ map: monTex, toneMapped: false }));
    const monSlots = op.triple ? [-1.22, 0, 1.22] : [-0.68, 0.68];
    for (const mx of monSlots) {
      const stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.30, 10)), brushedAlum);
      stand.position.set(mx, 1.06, -0.24);
      const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.64, 0.045)), carbonSlate);
      housing.position.set(mx, 1.34, -0.22);
      housing.rotation.y = mx === 0 ? 0 : (mx < 0 ? 0.16 : -0.16);
      const scr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.10, 0.56)), monMat);
      scr.position.set(0, 0, 0.026);
      housing.add(scr);
      desk.add(stand, housing);
    }
    // Sleek ergonomic swivel chair
    const chairBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.30, 0.04, 5)), brushedAlum);
    chairBase.position.set(0, 0.04, 0.88);
    const chairStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.40, 10)), brushedAlum);
    chairStem.position.set(0, 0.24, 0.88);
    const chairSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.09, 0.50)), darkTitanium);
    chairSeat.position.set(0, 0.48, 0.88);
    const chairBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.50, 0.64, 0.075)), darkTitanium);
    chairBack.position.set(0, 0.82, 1.12);
    chairBack.rotation.x = 0.08;
    desk.add(body, top, edgeAccent, chairBase, chairStem, chairSeat, chairBack);
    if (op.pickable) tagExhibit(desk, 'flight');
    root.add(desk);
  }

  // Overhead Mission Control Live Digital Clock & Status Marquee above Telemetry Wall
  const clockCanvas = document.createElement('canvas');
  clockCanvas.width = 1024;
  clockCanvas.height = 112;
  const clockCtx = clockCanvas.getContext('2d');
  const clockTex = trackTex(new THREE.CanvasTexture(clockCanvas));
  clockTex.colorSpace = THREE.SRGBColorSpace;
  const clockBootMs = Date.now();
  let clockTickAccum = 1.0;
  let hallMood = 'nominal';
  const drawMissionClockMarquee = () => {
    const ctx = clockCtx;
    const isAlert = hallMood === 'alert';
    ctx.fillStyle = isAlert ? '#1c0910' : '#0a0e16';
    ctx.fillRect(0, 0, 1024, 112);
    ctx.strokeStyle = isAlert ? 'rgba(251, 113, 133, 0.65)' : 'rgba(226, 184, 120, 0.46)';
    ctx.lineWidth = 2;
    ctx.strokeRect(3, 3, 1018, 106);
    // Left TUA crimson/gold emblem bar
    ctx.fillStyle = isAlert ? '#fb7185' : '#e2b878';
    ctx.fillRect(16, 18, 6, 76);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText('TÜRKİYE UZAY AJANSI', 34, 48);
    ctx.fillStyle = isAlert ? '#fda4af' : '#e2b878';
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillText(isAlert ? 'ALARM · GÜNEŞ FIRTINASI PROTOKOLÜ' : 'GÖREV KONTROL MERKEZİ · ANKARA', 34, 76);

    // Center live clocks: TSİ (UTC+3), UTC, MET
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const utcStr = `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`;
    const trDate = new Date(now.getTime() + 3 * 3600 * 1000);
    const trStr = `${pad(trDate.getUTCHours())}:${pad(trDate.getUTCMinutes())}:${pad(trDate.getUTCSeconds())}`;
    const metSec = Math.max(0, Math.floor((Date.now() - clockBootMs) / 1000));
    const metStr = `${pad(Math.floor(metSec / 3600))}:${pad(Math.floor((metSec % 3600) / 60))}:${pad(metSec % 60)}`;

    const cols = [
      { x: 405, lbl: 'TSİ (UTC+3)', val: trStr, col: '#f0c47a' },
      { x: 560, lbl: 'UTC EVRENSEL', val: utcStr, col: '#e2e8f0' },
      { x: 715, lbl: 'GÖREV SÜRESİ (MET)', val: metStr, col: isAlert ? '#fb7185' : '#34d399' }
    ];
    for (const c of cols) {
      ctx.fillStyle = '#8b95a5';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillText(c.lbl, c.x, 34);
      ctx.fillStyle = c.col;
      ctx.font = 'bold 30px ui-monospace, monospace';
      ctx.fillText(c.val, c.x, 76);
    }

    // Right live satellite status badges
    ctx.fillStyle = isAlert ? 'rgba(251, 113, 133, 0.20)' : 'rgba(52, 211, 153, 0.16)';
    ctx.fillRect(872, 20, 132, 30);
    ctx.fillStyle = isAlert ? '#fb7185' : '#34d399';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText(isAlert ? '▲ TÜRKSAT 6A' : '● TÜRKSAT 6A', 884, 40);
    ctx.fillStyle = 'rgba(226, 184, 120, 0.16)';
    ctx.fillRect(872, 60, 132, 30);
    ctx.fillStyle = '#f0c47a';
    ctx.fillText('● İMECE · LEO', 884, 80);
    clockTex.needsUpdate = true;
  };
  drawMissionClockMarquee();
  const clockHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 1.56, 0.24)), carbonSlate);
  clockHousing.position.set(0, 9.82, -27.02);
  const clockTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.32, 0.08, 0.28)), champagneBronze);
  clockTrim.position.set(0, 9.02, -26.98);
  const clockScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(14.8, 1.38)),
    trackMat(new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false }))
  );
  clockScreen.position.set(0, 9.82, -26.88);
  root.add(clockHousing, clockTrim, clockScreen);

  // 6B. SOUTH WALL: TÜRKİYE UZAY TARİHİ ZAMAN ÇİZELGESİ DUVARI (2 backlit museum panels)
  const makeTimelineTexture = (header, subtitle, items) => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 420;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 1024, 420);
    bg.addColorStop(0, '#0a0f18');
    bg.addColorStop(1, '#121824');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 420);
    ctx.strokeStyle = 'rgba(226, 184, 120, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 1008, 404);
    ctx.fillStyle = '#e2b878';
    ctx.fillRect(28, 28, 8, 52);
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(header, 52, 54);
    ctx.font = '600 15px ui-monospace, monospace';
    ctx.fillStyle = '#e2b878';
    ctx.fillText(subtitle, 52, 78);

    // Horizontal timeline spine
    ctx.strokeStyle = 'rgba(226, 184, 120, 0.52)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, 214);
    ctx.lineTo(960, 214);
    ctx.stroke();

    const step = (960 - 64) / Math.max(1, items.length - 1);
    items.forEach((it, idx) => {
      const x = 64 + idx * step;
      const above = idx % 2 === 0;
      // Glowing node
      ctx.fillStyle = it.col || '#e2b878';
      ctx.beginPath(); ctx.arc(x, 214, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0a0f18';
      ctx.beginPath(); ctx.arc(x, 214, 4, 0, Math.PI * 2); ctx.fill();
      // Vertical stem
      ctx.strokeStyle = 'rgba(226, 184, 120, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, above ? 202 : 226);
      ctx.lineTo(x, above ? 168 : 260);
      ctx.stroke();
      // Text card
      ctx.textAlign = 'center';
      ctx.font = 'bold 21px ui-monospace, monospace';
      ctx.fillStyle = it.col || '#f0c47a';
      ctx.fillText(it.year, x, above ? 124 : 292);
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(it.title, x, above ? 148 : 318);
      ctx.font = '500 13px system-ui, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(it.desc, x, above ? 166 : 340);
      ctx.textAlign = 'left';
    });
    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const timelineSpecs = [
    {
      x: -9.4,
      header: 'TÜRKİYE UZAY TARİHİ · I',
      subtitle: '1994 – 2016 · HABERLEŞME & YER GÖZLEM MİRASI',
      items: [
        { year: '1994', title: 'TÜRKSAT 1B', desc: 'İlk haberleşme uydusu', col: '#f0c47a' },
        { year: '2003', title: 'BİLSAT', desc: 'İlk yer gözlem uydusu', col: '#34d399' },
        { year: '2011', title: 'RASAT', desc: 'İlk millî yer gözlem', col: '#38bdf8' },
        { year: '2012', title: 'GÖKTÜRK-2', desc: 'Yüksek çözünürlük LEO', col: '#a78bfa' },
        { year: '2016', title: 'GÖKTÜRK-1', desc: 'Alt-metre gözlem', col: '#fb7185' }
      ]
    },
    {
      x: 9.4,
      header: 'TÜRKİYE UZAY TARİHİ · II',
      subtitle: '2018 – 2028+ · MİLLÎ UZAY PROGRAMI & AY HEDEFİ',
      items: [
        { year: '2018', title: 'TUA KURULUŞU', desc: 'Millî Uzay Programı', col: '#f0c47a' },
        { year: '2023', title: 'İMECE', desc: 'Yerli alt-metre kamera', col: '#38bdf8' },
        { year: '2024', title: 'İLK ASTRONOT', desc: 'ISS 13 bilim deneyi', col: '#34d399' },
        { year: '2024', title: 'TÜRKSAT 6A', desc: 'İlk yerli GEO uydu', col: '#f59e0b' },
        { year: '2028+', title: 'AYAP-1', desc: 'Yerli hibrit Ay görevi', col: '#fb7185' }
      ]
    }
  ];
  for (const tl of timelineSpecs) {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 3.62, 0.16)), carbonSlate);
    frame.position.set(tl.x, 4.35, 27.18);
    const goldRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.72, 0.08, 0.20)), champagneBronze);
    goldRim.position.set(tl.x, 2.52, 27.14);
    const panel = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(8.36, 3.42)),
      trackMat(new THREE.MeshBasicMaterial({ map: makeTimelineTexture(tl.header, tl.subtitle, tl.items), toneMapped: false }))
    );
    panel.position.set(tl.x, 4.35, 27.08);
    panel.rotation.y = Math.PI;
    root.add(frame, goldRim, panel);
  }

  // Subtle illuminated aerospace entrance guidance chevrons (z = +15.5 -> +7.5)
  const chevronMats = [];
  for (let i = 0; i < 4; i++) {
    const cMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe2b878, transparent: true, opacity: 0.28 }));
    chevronMats.push(cMat);
    const cz = 15.2 - i * 2.4;
    for (const side of [-1, 1]) {
      const bar = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.82, 0.075)), cMat);
      bar.rotation.x = -Math.PI / 2;
      bar.rotation.z = side * 0.44;
      bar.position.set(side * 0.34, 0.024, cz);
      root.add(bar);
    }
  }

  // ---------------------------------------------------------------------------
  // 7. HIGH-DETAIL OVERHEAD ORBITAL RESEARCH STATION (y = 7.78, z = -1.8)
  // ---------------------------------------------------------------------------
  const stationGroup = new THREE.Group();
  stationGroup.position.set(0, 9.65, -2.5);
  // Open girder truss backbone
  const trussUpper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 0.055, 0.055)), brushedAlum);
  trussUpper.position.y = 0.12;
  const trussLower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 0.055, 0.055)), brushedAlum);
  trussLower.position.y = -0.12;
  stationGroup.add(trussUpper, trussLower);
  for (let tx = -4.2; tx <= 4.21; tx += 0.7) {
    const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.26, 0.18)), brushedAlum);
    brace.position.x = tx;
    stationGroup.add(brace);
  }
  // Pressurized multi-module habitat spine
  const modMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.48, roughness: 0.30 }));
  const habCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 2.7, 24)), modMat);
  habCore.rotation.x = Math.PI / 2;
  const nodeFront = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.55, 24)), brushedAlum);
  nodeFront.rotation.x = Math.PI / 2;
  nodeFront.position.z = 1.1;
  const nodeCross = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 1.65, 20)), modMat);
  nodeCross.rotation.z = Math.PI / 2;
  nodeCross.position.z = 0.65;
  const cupola = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.20, 18, 14)), glassVitrine);
  cupola.position.set(0, -0.24, 0.35);
  stationGroup.add(habCore, nodeFront, nodeCross, cupola);

  // High-res textured photovoltaic solar array wings (golden-amber ISS cells)
  const issCellTex = trackTex(makeSolarCellTexture(THREE, false));
  const stationWingMat = trackMat(new THREE.MeshStandardMaterial({
    map: issCellTex,
    metalness: 0.68,
    roughness: 0.24,
    emissive: 0x7c3f0e,
    emissiveIntensity: 0.18
  }));
  const stationWings = [];
  for (const wx of [-3.9, -2.7, 2.7, 3.9]) {
    const wPivot = new THREE.Group();
    wPivot.position.set(wx, 0, 0);
    const mastRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 4.9, 8)), brushedAlum);
    mastRod.rotation.x = Math.PI / 2;
    const wA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.022, 2.15)), stationWingMat);
    wA.position.z = 1.38;
    const wB = wA.clone();
    wB.position.z = -1.38;
    wPivot.add(mastRod, wA, wB);
    stationGroup.add(wPivot);
    stationWings.push(wPivot);
  }
  const cableMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 }));
  for (const cx of [-3.3, 3.3]) {
    const cable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 1.9, 6)), cableMat);
    cable.position.set(cx, 0.96, 0);
    stationGroup.add(cable);
  }
  root.add(stationGroup);

  // ---------------------------------------------------------------------------
  // 8. AMBIENT FLOATING ORBITAL DATA / STARLIGHT MOTES (1 Draw Call)
  // ---------------------------------------------------------------------------
  const MOTE_COUNT = 130;
  const motePos = new Float32Array(MOTE_COUNT * 3);
  const moteSeed = new Float32Array(MOTE_COUNT);
  for (let i = 0; i < MOTE_COUNT; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 30;
    motePos[i * 3 + 1] = 1.4 + Math.random() * 7.2;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    moteSeed[i] = Math.random();
  }
  const moteGeo = trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeed, 1));
  const moteUniforms = { uTime: { value: 0 } };
  const moteMat = trackMat(new THREE.ShaderMaterial({
    uniforms: moteUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      varying float vA;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * (0.45 + aSeed * 0.5) + aSeed * 6.28) * 0.32;
        p.x += cos(uTime * 0.3 + aSeed * 12.0) * 0.22;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(20.0 / max(1.5, -mv.z), 1.4, 3.4);
        vA = 0.22 + 0.34 * sin(uTime * 1.8 + aSeed * 10.0);
      }
    `,
    fragmentShader: `
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float a = smoothstep(0.5, 0.08, d) * vA;
        if (a < 0.02) discard;
        gl_FragColor = vec4(0.62, 0.88, 1.0, a);
      }
    `
  }));
  const motes = new THREE.Points(moteGeo, moteMat);
  root.add(motes);

  // ---------------------------------------------------------------------------
  // 9. ATATÜRK PORTRESİ & MAKAM TÜRK BAYRAKLARI (NORTH TELEMETRY HONOR FLANK)
  // ---------------------------------------------------------------------------
  let disposed = false;
  const honorBrassMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xd4ad6a,
    metalness: 0.84,
    roughness: 0.24
  }));
  const honorDarkBaseMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x161d28,
    metalness: 0.42,
    roughness: 0.34
  }));
  const honorBulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff3d4 }));

  // Framed Mustafa Kemal Atatürk Portrait on North Bulkhead Left Wing (above left rack)
  const portW = 3.10;
  const portH = 3.85;
  const portX = -13.65;
  const portY = 6.98;
  const portZ = -27.16;
  const portCanvas = document.createElement('canvas');
  portCanvas.width = 768;
  portCanvas.height = 960;
  const portCtx = portCanvas.getContext('2d');
  const drawAtaturkCanvas = (img) => {
    const W = portCanvas.width;
    const H = portCanvas.height;
    portCtx.fillStyle = '#151c27';
    portCtx.fillRect(0, 0, W, H);
    const pad = 34;
    if (img && img.naturalWidth > 0) {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const dstW = W - pad * 2;
      const dstH = H - pad * 2;
      const scale = Math.max(dstW / iw, dstH / ih);
      const sw = dstW / scale;
      const sh = dstH / scale;
      const sx = (iw - sw) * 0.5;
      const sy = Math.max(0, (ih - sh) * 0.18);
      portCtx.drawImage(img, sx, sy, sw, sh, pad, pad, dstW, dstH);
    } else {
      const g = portCtx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1e293b');
      g.addColorStop(1, '#0f172a');
      portCtx.fillStyle = g;
      portCtx.fillRect(pad, pad, W - pad * 2, H - pad * 2);
      portCtx.fillStyle = '#e5c687';
      portCtx.font = '700 34px Georgia, serif';
      portCtx.textAlign = 'center';
      portCtx.fillText('MUSTAFA KEMAL ATATÜRK', W / 2, H / 2);
    }
    portCtx.strokeStyle = '#d4ad6a';
    portCtx.lineWidth = 4;
    portCtx.strokeRect(pad - 6, pad - 6, W - (pad - 6) * 2, H - (pad - 6) * 2);
    portCtx.strokeStyle = 'rgba(212, 173, 106, 0.35)';
    portCtx.lineWidth = 1.5;
    portCtx.strokeRect(14, 14, W - 28, H - 28);
  };
  drawAtaturkCanvas(null);
  const portTex = trackTex(new THREE.CanvasTexture(portCanvas));
  if (THREE.SRGBColorSpace) portTex.colorSpace = THREE.SRGBColorSpace;
  portTex.anisotropy = 8;
  const portMat = trackMat(new THREE.MeshStandardMaterial({
    map: portTex,
    roughness: 0.30,
    metalness: 0.04,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: portTex,
    emissiveIntensity: 0.36
  }));
  const portraitMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(portW, portH)), portMat);
  portraitMesh.name = 'Mustafa Kemal Atatürk Portresi';
  portraitMesh.position.set(portX, portY, portZ);
  root.add(portraitMesh);

  // Stepped brushed-brass gallery frame (4 sides + backing)
  const frameT = 0.14;
  const frameD = 0.12;
  const frameBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(portW + frameT * 2, portH + frameT * 2, 0.05)), honorDarkBaseMat);
  frameBack.position.set(portX, portY, portZ - 0.045);
  const frameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(portW + frameT * 2, frameT, frameD)), honorBrassMat);
  frameTop.position.set(portX, portY + portH * 0.5 + frameT * 0.5, portZ + 0.02);
  const frameBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(portW + frameT * 2, frameT, frameD)), honorBrassMat);
  frameBot.position.set(portX, portY - portH * 0.5 - frameT * 0.5, portZ + 0.02);
  const frameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameT, portH, frameD)), honorBrassMat);
  frameL.position.set(portX - portW * 0.5 - frameT * 0.5, portY, portZ + 0.02);
  const frameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameT, portH, frameD)), honorBrassMat);
  frameR.position.set(portX + portW * 0.5 + frameT * 0.5, portY, portZ + 0.02);
  root.add(frameBack, frameTop, frameBot, frameL, frameR);

  // Dual brass gallery picture lamps above Atatürk portrait
  for (const lx of [portX - 0.72, portX + 0.72]) {
    const lMount = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.06, 14)), honorBrassMat);
    lMount.rotation.x = Math.PI / 2;
    lMount.position.set(lx, portY + portH * 0.5 + 0.24, portZ - 0.02);
    const lArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 10)), honorBrassMat);
    lArm.rotation.x = Math.PI / 2;
    lArm.position.set(lx, portY + portH * 0.5 + 0.24, portZ + 0.19);
    const lShade = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.068, 0.34, 14)), honorBrassMat);
    lShade.rotation.z = Math.PI / 2;
    lShade.position.set(lx, portY + portH * 0.5 + 0.22, portZ + 0.38);
    const lBulb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.018, 0.04)), honorBulbMat);
    lBulb.position.set(lx, portY + portH * 0.5 + 0.18, portZ + 0.38);
    root.add(lMount, lArm, lShade, lBulb);
  }
  const portLight = new THREE.PointLight(0xffe9c2, 1.9, 7.5);
  portLight.position.set(portX, portY + 0.9, portZ + 1.4);
  root.add(portLight);

  // Engraved dedication frieze beneath Atatürk portrait
  const quoteCanvas = document.createElement('canvas');
  quoteCanvas.width = 1024;
  quoteCanvas.height = 160;
  const qCtx = quoteCanvas.getContext('2d');
  qCtx.fillStyle = '#0f172a';
  qCtx.fillRect(0, 0, 1024, 160);
  qCtx.strokeStyle = '#d4ad6a';
  qCtx.lineWidth = 4;
  qCtx.strokeRect(8, 8, 1008, 144);
  qCtx.fillStyle = '#f8e6be';
  qCtx.font = '700 40px Georgia, serif';
  qCtx.textAlign = 'center';
  qCtx.fillText('“İSTİKBAL GÖKLERDEDİR.”', 512, 74);
  qCtx.fillStyle = '#cbd5e1';
  qCtx.font = '600 22px system-ui, sans-serif';
  qCtx.fillText('MUSTAFA KEMAL ATATÜRK', 512, 122);
  const quoteTex = trackTex(new THREE.CanvasTexture(quoteCanvas));
  if (THREE.SRGBColorSpace) quoteTex.colorSpace = THREE.SRGBColorSpace;
  const quoteMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.86, 0.44)),
    trackMat(new THREE.MeshStandardMaterial({
      map: quoteTex,
      roughness: 0.35,
      metalness: 0.08,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: quoteTex,
      emissiveIntensity: 0.26
    }))
  );
  quoteMesh.position.set(portX, 4.72, portZ + 0.02);
  root.add(quoteMesh);

  if (typeof window !== 'undefined' && window.location.protocol !== 'file:') {
    const ataImg = new Image();
    ataImg.crossOrigin = 'anonymous';
    ataImg.onload = () => {
      if (disposed) return;
      drawAtaturkCanvas(ataImg);
      portTex.needsUpdate = true;
    };
    ataImg.src = new URL('assets/ty100/photos/ataturk.jpg', document.baseURI).href;
  }

  // Ceremonial Makam Turkish Flags flanking the North Telemetry Screen (x = ±11.85, z = -25.4)
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 256;
  flagCanvas.height = 512;
  const fCtx = flagCanvas.getContext('2d');
  const fg = fCtx.createLinearGradient(0, 0, 256, 0);
  fg.addColorStop(0, '#a80f1f');
  fg.addColorStop(0.35, '#dc172c');
  fg.addColorStop(0.68, '#b81122');
  fg.addColorStop(1, '#e11d32');
  fCtx.fillStyle = fg;
  fCtx.fillRect(0, 0, 256, 512);
  fCtx.fillStyle = '#ffffff';
  fCtx.beginPath();
  fCtx.arc(128, 224, 48, 0, Math.PI * 2);
  fCtx.fill();
  fCtx.fillStyle = '#c81427';
  fCtx.beginPath();
  fCtx.arc(140, 224, 38, 0, Math.PI * 2);
  fCtx.fill();
  fCtx.fillStyle = '#ffffff';
  fCtx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? 18 : 7.2;
    const sx = 166 + Math.cos(ang) * rad;
    const sy = 224 + Math.sin(ang) * rad;
    if (i === 0) fCtx.moveTo(sx, sy); else fCtx.lineTo(sx, sy);
  }
  fCtx.closePath();
  fCtx.fill();
  const flagFallbackTex = trackTex(new THREE.CanvasTexture(flagCanvas));
  if (THREE.SRGBColorSpace) flagFallbackTex.colorSpace = THREE.SRGBColorSpace;
  const flagFabricMat = trackMat(new THREE.MeshStandardMaterial({
    map: flagFallbackTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: flagFallbackTex,
    emissiveIntensity: 0.24,
    roughness: 0.48,
    metalness: 0.04,
    alphaTest: 0.15,
    side: THREE.DoubleSide
  }));

  const poleH = 4.65;
  const baseProfile = [
    [0, 0], [0.21, 0], [0.23, 0.022], [0.23, 0.045], [0.195, 0.062],
    [0.175, 0.068], [0.162, 0.092], [0.125, 0.106], [0.108, 0.128],
    [0.066, 0.174], [0.046, 0.205], [0, 0.205]
  ];
  const flagBaseGeo = trackGeo(new THREE.LatheGeometry(baseProfile.map(([r, y]) => new THREE.Vector2(r, y)), 36));
  const flagPadGeo = trackGeo(new THREE.CylinderGeometry(0.205, 0.218, 0.014, 36));
  const flagPoleGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.022, poleH - 0.18, 20));
  const flagFinialGeo = trackGeo(new THREE.SphereGeometry(0.044, 16, 12));
  const flagCrescentGeo = trackGeo(new THREE.TorusGeometry(0.096, 0.015, 10, 28, Math.PI * 1.42));
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 0.035 : 0.014;
    if (i === 0) starShape.moveTo(r * Math.cos(a), r * Math.sin(a));
    else starShape.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  starShape.closePath();
  const flagStarGeo = trackGeo(new THREE.ExtrudeGeometry(starShape, { depth: 0.014, bevelEnabled: false }));
  flagStarGeo.center();

  const flagProfile = [
    [4, 62, 69], [16, 60, 70], [40, 55, 71], [74, 48, 75], [106, 42, 78],
    [140, 33, 82], [174, 26, 85], [208, 18, 89], [242, 11, 92], [276, 4, 96],
    [310, 7, 100], [344, 21, 103], [370, 34, 105], [391, 45, 91], [410, 55, 69], [415, 59, 66]
  ];
  const flagCols = 24;
  const flagClothGeo = trackGeo(new THREE.PlaneGeometry(1, 1, flagCols, flagProfile.length - 1));
  const fPos = flagClothGeo.attributes.position;
  const fUv = flagClothGeo.attributes.uv;
  const clothTop = poleH - 0.24;
  for (const [row, [py, left, right]] of flagProfile.entries()) {
    for (let col = 0; col <= flagCols; col++) {
      const t = col / flagCols;
      const px = left + (right - left) * t;
      const idx = row * (flagCols + 1) + col;
      const fold = (right - left) * 0.0021 * Math.sin(Math.PI * t) * (0.84 + 0.16 * Math.sin(t * 3 * Math.PI));
      fPos.setXYZ(idx, (px - 66) * 0.0090, clothTop - (py - 4) * 0.0086, 0.032 + fold);
      fUv.setXY(idx, (px + 0.5) / 112, 1 - (py + 0.5) / 420);
    }
  }
  flagClothGeo.computeVertexNormals();
  const sleeveGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 16));
  const sleeveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f1228, roughness: 0.65 }));
  const eyeletGeo = trackGeo(new THREE.TorusGeometry(0.022, 0.005, 8, 18));

  for (const fx of [-11.4, 11.4]) {
    const flagStand = new THREE.Group();
    flagStand.name = 'Türk Bayrağı (Makam)';
    flagStand.position.set(fx, 0, -24.6);
    flagStand.rotation.y = fx < 0 ? 0.16 : -0.16;
    addContactShadow(flagStand, 0.55);
    const pad = new THREE.Mesh(flagPadGeo, honorDarkBaseMat);
    pad.position.y = 0.008;
    const base = new THREE.Mesh(flagBaseGeo, honorBrassMat);
    base.castShadow = true;
    const shaft = new THREE.Mesh(flagPoleGeo, honorBrassMat);
    shaft.position.y = (poleH + 0.18) * 0.5;
    shaft.castShadow = true;
    const finialFoot = new THREE.Mesh(flagFinialGeo, honorBrassMat);
    finialFoot.position.y = poleH;
    const crescent = new THREE.Mesh(flagCrescentGeo, honorBrassMat);
    crescent.position.set(-0.015, poleH + 0.132, 0);
    crescent.rotation.z = Math.PI * 0.30;
    const star = new THREE.Mesh(flagStarGeo, honorBrassMat);
    star.position.set(0.048, poleH + 0.132, 0.006);
    const cloth = new THREE.Mesh(flagClothGeo, flagFabricMat);
    cloth.castShadow = true;
    const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve.position.set(0, clothTop - 0.028, 0.010);
    const eyelet = new THREE.Mesh(eyeletGeo, honorBrassMat);
    eyelet.rotation.x = Math.PI / 2;
    eyelet.position.y = clothTop + 0.042;
    flagStand.add(pad, base, shaft, finialFoot, crescent, star, cloth, sleeve, eyelet);
    root.add(flagStand);
  }

  if (typeof window !== 'undefined' && window.location.protocol !== 'file:') {
    const flagImg = new Image();
    flagImg.crossOrigin = 'anonymous';
    flagImg.onload = () => {
      if (disposed) return;
      const tex = trackTex(new THREE.Texture(flagImg));
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      flagFabricMat.map = tex;
      flagFabricMat.emissiveMap = tex;
      flagFabricMat.needsUpdate = true;
    };
    flagImg.src = new URL('assets/ty100/photos/makam-bayragi-kumas.png', document.baseURI).href;
  }

  let orrerySpeedMult = 1.0;
  let roverDriving = false;
  let roverDrivePhase = 0;
  let roverLaserActive = false;
  const evaState = { visorDown: true, lampsOn: false, thermalMode: 'sun' };
  const teleState = { showRays: true, spectrum: 'ir' };
  let curVisorAngle = 0;
  const TELE_TARGETS = {
    orion:     { yaw: -2.06, pitch: -0.14, label: 'Orion Bulutsusu', dist: '1.344 ışık yılı' },
    andromeda: { yaw: -2.52, pitch: -0.28, label: 'Andromeda (M31)', dist: '2,54 milyon ışık yılı' },
    carina:    { yaw: -1.62, pitch: -0.04, label: 'Carina Bulutsusu', dist: '8.500 ışık yılı' }
  };
  let teleTargetKey = 'orion';
  let curTeleYaw = TELE_TARGETS.orion.yaw;
  let curTelePitch = TELE_TARGETS.orion.pitch;

  function applyEvaState() {
    evaVisorMat.opacity = evaState.visorDown ? 0.98 : 0.42;
    for (const m of evaLampMats) m.color.setHex(evaState.lampsOn ? 0xffffff : 0xbae6fd);
    for (const c of evaLampCones) c.opacity = evaState.lampsOn ? 0.16 : 0.0;
    if (evaState.thermalMode === 'shadow') {
      evaLight.color.setHex(0x60a5fa);
      evaLight.intensity = 1.9;
      evaRingMat.color.setHex(0x38bdf8);
    } else {
      evaLight.color.setHex(0xfff1d6);
      evaLight.intensity = 2.9;
      evaRingMat.color.setHex(0xfbbf24);
    }
  }
  applyEvaState();

  function applyTeleState() {
    rayGroup.visible = teleState.showRays;
    if (teleState.spectrum === 'visible') {
      rayInMat.color.setHex(0x93c5fd);
      rayInMat.opacity = 0.09;
      rayFocusMat.color.setHex(0x60a5fa);
      rayFocusMat.opacity = 0.14;
      teleSpot.color.setHex(0xdbeafe);
      teleSpot.intensity = 2.2;
    } else {
      rayInMat.color.setHex(0xfbbf24);
      rayInMat.opacity = 0.15;
      rayFocusMat.color.setHex(0xf59e0b);
      rayFocusMat.opacity = 0.25;
      teleSpot.color.setHex(0xfff3d4);
      teleSpot.intensity = 3.2;
    }
  }
  applyTeleState();

  function applyOrreryFocus() {
    for (const entry of orreryPivots) {
      const isFocused = entry.kind === orreryFocusPlanet;
      if (!orreryFocusPlanet) {
        entry.ringMat.color.setHex(0xd4a06a);
        entry.ringMat.emissive.setHex(0x000000);
        entry.ringMat.emissiveIntensity = 0;
        entry.ringMat.opacity = 0.48;
        entry.ring.scale.setScalar(1);
        entry.selHalo.material.opacity = 0;
      } else if (isFocused) {
        entry.ringMat.color.setHex(entry.accentHex);
        entry.ringMat.emissive.setHex(entry.accentHex);
        entry.ringMat.emissiveIntensity = 0.85;
        entry.ringMat.opacity = 0.96;
        entry.ring.scale.set(1, 1, 2.2);
        entry.selHalo.material.opacity = 0.92;
      } else {
        entry.ringMat.color.setHex(0x64748b);
        entry.ringMat.emissive.setHex(0x000000);
        entry.ringMat.emissiveIntensity = 0;
        entry.ringMat.opacity = 0.18;
        entry.ring.scale.setScalar(1);
        entry.selHalo.material.opacity = 0;
      }
    }
  }

  return {
    root,
    pickTargets,
    TELE_TARGETS,
    ORRERY_PLANETS,
    setOrrerySpeed(mult) {
      orrerySpeedMult = Math.max(0.2, Math.min(4.0, Number(mult) || 1.0));
      return orrerySpeedMult;
    },
    getOrrerySpeed: () => orrerySpeedMult,
    setOrreryFocusPlanet(kind) {
      orreryFocusPlanet = ORRERY_PLANETS.some((p) => p.kind === kind) ? kind : null;
      applyOrreryFocus();
      return orreryFocusPlanet;
    },
    getOrreryFocusPlanet: () => orreryFocusPlanet,
    setEvaConfig(patch = {}) {
      if (typeof patch.visorDown === 'boolean') evaState.visorDown = patch.visorDown;
      if (typeof patch.lampsOn === 'boolean') evaState.lampsOn = patch.lampsOn;
      if (patch.thermalMode === 'sun' || patch.thermalMode === 'shadow') evaState.thermalMode = patch.thermalMode;
      applyEvaState();
      return { ...evaState };
    },
    getEvaConfig: () => ({ ...evaState }),
    setRoverDrive(active) {
      roverDriving = Boolean(active);
      return roverDriving;
    },
    isRoverDriving: () => roverDriving,
    setRoverLaser(active) {
      roverLaserActive = Boolean(active);
      laserGroup.visible = roverLaserActive;
      return roverLaserActive;
    },
    isRoverLaserActive: () => roverLaserActive,
    setTelescopeTarget(key) {
      if (TELE_TARGETS[key]) teleTargetKey = key;
      return teleTargetKey;
    },
    getTelescopeTarget: () => teleTargetKey,
    setTelescopeConfig(patch = {}) {
      if (typeof patch.showRays === 'boolean') teleState.showRays = patch.showRays;
      if (patch.spectrum === 'ir' || patch.spectrum === 'visible') teleState.spectrum = patch.spectrum;
      applyTeleState();
      return { ...teleState };
    },
    getTelescopeConfig: () => ({ ...teleState }),
    setMood(mode = 'nominal') {
      const next = (mode === 'launch' || mode === 'eclipse' || mode === 'alert') ? mode : 'nominal';
      if (hallMood === next) return;
      hallMood = next;
      const chevHex = next === 'alert' ? 0xfb7185 : (next === 'launch' ? 0xf59e0b : (next === 'eclipse' ? 0xa78bfa : 0xe2b878));
      for (let i = 0; i < chevronMats.length; i++) chevronMats[i].color.setHex(chevHex);
      for (let i = 0; i < opAccentMats.length; i++) {
        if (next === 'alert') opAccentMats[i].mat.color.setHex(0xfb7185);
        else if (next === 'launch') opAccentMats[i].mat.color.setHex(0xf59e0b);
        else opAccentMats[i].mat.color.copy(opAccentMats[i].baseColor);
      }
      drawMissionClockMarquee();
    },
    update(dt, elapsed, { reduced = false } = {}) {
      if (reduced) return;
      moteUniforms.uTime.value = elapsed;
      sunCore.rotation.y += dt * 0.14;
      for (let i = 0; i < orreryPivots.length; i++) {
        const entry = orreryPivots[i];
        entry.piv.rotation.y += dt * entry.speed * 0.55 * orrerySpeedMult;
        entry.pMesh.rotation.y += dt * 0.65;
        if (entry.kind === orreryFocusPlanet) {
          entry.selHalo.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.12);
        }
      }
      sunHalo.scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.04);
      suitPivot.rotation.y = -Math.PI / 2 + Math.sin(elapsed * 0.42) * 0.26;
      const targetVisorAngle = evaState.visorDown ? 0 : -0.92;
      curVisorAngle += (targetVisorAngle - curVisorAngle) * (1 - Math.exp(-6.0 * dt));
      evaVisorPivot.rotation.x = curVisorAngle;

      roverCamHead.rotation.y = Math.sin(elapsed * (roverDriving ? 1.8 : 0.8)) * 0.56;
      if (roverLaserActive) {
        laserBeamMat.opacity = 0.65 + Math.sin(elapsed * 12.0) * 0.18;
        laserDot.scale.setScalar(0.9 + Math.sin(elapsed * 14.0) * 0.18);
      }
      if (roverDriving) {
        roverDrivePhase += dt * 0.65;
        const rx = Math.cos(roverDrivePhase) * 0.34;
        const rz = Math.sin(roverDrivePhase) * 0.34;
        roverBodyGroup.position.x = rx;
        roverBodyGroup.position.z = rz;
        roverBodyGroup.position.y = sampleRegHeight(rx, rz) + 0.04;
        roverBodyGroup.rotation.y = -roverDrivePhase;
        roverBodyGroup.rotation.z = Math.sin(roverDrivePhase * 4.0) * 0.03;
        roverBodyGroup.rotation.x = Math.cos(roverDrivePhase * 3.0) * 0.025;
        for (let i = 0; i < roverWheels.length; i++) roverWheels[i].rotation.x += dt * 4.2;
      } else {
        roverBodyGroup.rotation.z *= 0.92;
        roverBodyGroup.rotation.x *= 0.92;
      }
      const tgt = TELE_TARGETS[teleTargetKey] || TELE_TARGETS.orion;
      const lerpA = 1 - Math.exp(-4.5 * dt);
      curTeleYaw += (tgt.yaw - curTeleYaw) * lerpA;
      curTelePitch += (tgt.pitch - curTelePitch) * lerpA;
      telePivot.rotation.y = curTeleYaw + Math.sin(elapsed * 0.32) * 0.04;
      mirrorRig.rotation.x = curTelePitch;
      if (teleState.showRays) {
        const baseOp = teleState.spectrum === 'visible' ? 0.13 : 0.24;
        rayFocusMat.opacity = baseOp + Math.sin(elapsed * 3.2) * 0.03;
      }
      stationGroup.position.y = 9.65 + Math.sin(elapsed * 0.65) * 0.05;
      for (let i = 0; i < stationWings.length; i++) {
        stationWings[i].rotation.x = Math.sin(elapsed * 0.4 + i * 0.5) * 0.34;
      }
      const pulseSpeed = hallMood === 'alert' ? 6.5 : 2.1;
      for (let i = 0; i < opAccentMats.length; i++) {
        opAccentMats[i].mat.opacity = 0.68 + Math.sin(elapsed * pulseSpeed + i * 1.4) * 0.26;
      }
      for (let i = 0; i < chevronMats.length; i++) {
        chevronMats[i].opacity = 0.16 + 0.28 * Math.max(0, Math.sin(elapsed * 2.4 - i * 0.9));
      }
      clockTickAccum += dt;
      if (clockTickAccum >= 1.0) {
        clockTickAccum = 0;
        drawMissionClockMarquee();
      }
    },
    dispose() {
      disposed = true;
      root.parent?.remove(root);
      for (const d of disposables) d?.dispose?.();
      disposables.length = 0;
    }
  };
}
