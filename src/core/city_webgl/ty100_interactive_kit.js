/**
 * TYMM Fizik Şehri — Türkiye Yüzyılı Teknoloji Merkezi Interactive Kit
 * Modular helper providing:
 * - Category filter metadata (TY100_CATEGORIES)
 * - Interactive engineering challenges & evaluator (TY100_CHALLENGES)
 * - Side-by-side physics comparisons (TY100_COMPARISONS & buildComparisonHtml)
 * - Inline SVG live physics curve charts for all 17 projects (buildProjectChartSvg)
 * - Pedestal-mounted 3D physics overlays (createTy100PhysicsOverlays) decoupled from GLB bindings
 *
 * Uses pure in-memory calculations; persistence is handled by the caller via city_store.js.
 */

export const TY100_CATEGORIES = Object.freeze([
  Object.freeze({ id: 'all', label: 'Tümü' }),
  Object.freeze({ id: 'havacilik', label: 'Havacılık' }),
  Object.freeze({ id: 'mobilite', label: 'Mobilite' }),
  Object.freeze({ id: 'enerji', label: 'Enerji' }),
  Object.freeze({ id: 'denizcilik', label: 'Denizcilik' }),
  Object.freeze({ id: 'uzay', label: 'Uzay' }),
  Object.freeze({ id: 'altyapi', label: 'Altyapı' })
]);

export const TY100_CHALLENGES = Object.freeze([
  Object.freeze({
    id: 'kaan-supersonic',
    projectId: 'kaan',
    title: 'Süpersonik Mach Konisi',
    hint: 'KAAN’ı Mach 1,50 üzerine çıkarıp 42°’den dar şok konisi oluştur.'
  }),
  Object.freeze({
    id: 'kizil-maneuver',
    projectId: 'kizilelma',
    title: 'Stall’sız Yüksek Manevra',
    hint: 'Kızılelma’da hücum açısını ≤15° tutup yük faktörünü en az 1,5 g yap.'
  }),
  Object.freeze({
    id: 'anadolu-buoyancy',
    projectId: 'anadolu',
    title: 'Tatlı Su & Draft Testi',
    hint: 'TCG Anadolu’yu tatlı suya alıp ek yükü 3.000 ton veya üzerine çıkar.'
  }),
  Object.freeze({
    id: 'togg-regen',
    projectId: 'togg',
    title: 'Maksimum Rejenerasyon',
    hint: 'Togg’da sürati ≥120 km/sa ve geri kazanımı ≥%32 yap (≥300 kJ).'
  }),
  Object.freeze({
    id: 'karapinar-peak',
    projectId: 'karapinar',
    title: 'Zirve Güneş Üretimi',
    hint: 'Karapınar GES’te ışınımı ≥1.000 W/m², eğimi ≤6° yap (≥950 MW).'
  }),
  Object.freeze({
    id: 'sifiratik-neutral',
    projectId: 'sifiratik',
    title: 'Nötr Yüzme Dengesi',
    hint: 'Sıfır Atık tankında yoğunluğu 1.000 kg/m³ yapıp numuneyi askıda tut.'
  }),
  Object.freeze({
    id: 'yusufeli-hydro',
    projectId: 'yusufeli',
    title: 'Yüksek Debi Üretimi',
    hint: 'Yusufeli HES’te debiyi ≥260 m³/s yaparak ≥400 MW güce ulaş.'
  }),
  Object.freeze({
    id: 'surdtarim-head',
    projectId: 'surdtarim',
    title: 'Hidrostatik Basınç Hedefi',
    hint: 'Sürdürülebilir Tarım’da depo yüksekliğini ≥4,0 m yap (≥39 kPa).'
  })
]);

export function evaluateTy100Challenges(state, calcs) {
  const met = [];
  if (!state || !calcs) return met;

  const kaan = calcs.computeKaanMetrics(state.kaanMach, state.kaanAlt);
  if (kaan.machAngleDeg !== null && kaan.machAngleDeg < 42) met.push('kaan-supersonic');

  const kizil = calcs.computeKizilelmaMetrics(state.kizilAoa, state.kizilSpeed);
  if (!kizil.stallRisk && kizil.loadFactor >= 1.5) met.push('kizil-maneuver');

  if (state.anadoluWater === 'fresh' && Number(state.anadoluLoad) >= 3000) met.push('anadolu-buoyancy');

  const togg = calcs.computeToggMetrics(state.toggSpeed, state.toggRegen, state.toggPack);
  if (Number(state.toggSpeed) >= 120 && Number(state.toggRegen) >= 32 && togg.recoveredKJ >= 300) {
    met.push('togg-regen');
  }

  const kar = calcs.computeKarapinarMetrics(state.karapinarIrr, state.karapinarTilt, state.karapinarEff);
  if (Number(state.karapinarIrr) >= 1000 && Number(state.karapinarTilt) <= 6 && kar.powerMW >= 950) {
    met.push('karapinar-peak');
  }

  if (Math.abs((Number(state.sifiratik) || 0) - 1000) < 1) met.push('sifiratik-neutral');

  const flow = Number(state.yusufeli) || 0;
  const hydroMW = (1000 * 10 * flow * 180 * 0.90) / 1e6;
  if (flow >= 260 && hydroMW >= 400) met.push('yusufeli-hydro');

  const headM = Number(state.surdtarim) || 0;
  if (headM >= 4.0 && 10 * headM >= 39) met.push('surdtarim-head');

  return met;
}

export const TY100_COMPARISONS = Object.freeze({
  enerji: Object.freeze({
    id: 'enerji',
    label: 'Enerji',
    title: 'Enerji Üretim Sistemleri Karşılaştırması',
    takeaway: 'Nükleer (Akkuyu) kesintisiz baz yük üretirken, hidroelektrik (Yusufeli) düşü ve debiye, güneş (Karapınar) ise gün ışığı açısına ve panel verimine bağlıdır.'
  }),
  havacilik: Object.freeze({
    id: 'havacilik',
    label: 'Havacılık',
    title: 'Millî Hava Araçları Hız & Aerodinamik Kıyaslaması',
    takeaway: 'Süpersonik jetlerde (KAAN, HÜRJET) şok konisi sin(α)=1/M ile daralırken, Kızılelma yüksek çeviklik ve taşıma/stall dengesini, GÖKBEY ise rotor torku–kuyruk dengesini öne çıkarır.'
  }),
  mobilite: Object.freeze({
    id: 'mobilite',
    label: 'Mobilite',
    title: 'Ulaşım Sistemleri Kinetik Enerji & Frenleme Kıyaslaması',
    takeaway: 'Tüm kara araçlarında hareket enerjisi (Ek = ½mv²) ve sabit yavaşlamada duruş mesafesi (d = v²/2a) hızın karesiyle büyür.'
  })
});

function fmtTr(v, d = 1) {
  return Number(v).toFixed(d).replace('.', ',');
}

function fmtIntTr(v) {
  return Math.round(Number(v)).toLocaleString('tr-TR');
}

export function buildComparisonHtml(groupId, state, calcs, escapeHtml = (s) => String(s ?? '')) {
  const grp = TY100_COMPARISONS[groupId] || TY100_COMPARISONS.enerji;
  let cards = [];

  if (grp.id === 'enerji') {
    const akk = calcs.computeAkkuyuMetrics(state.akkuyuUnits, state.akkuyuLoad);
    const kar = calcs.computeKarapinarMetrics(state.karapinarIrr, state.karapinarTilt, state.karapinarEff);
    const flow = Number(state.yusufeli) || 160;
    const yusMW = (1000 * 10 * flow * 180 * 0.90) / 1e6;
    const maxMW = Math.max(akk.powerMWe, kar.powerMW, yusMW, 1);
    cards = [
      { id: 'akkuyu', name: 'Akkuyu NGS', accent: '#10b981', primary: `${fmtIntTr(akk.powerMWe)} MWe`, pct: (akk.powerMWe / maxMW) * 100, sub: `${akk.units} ünite · %${akk.loadPct} yük · Baz yük` },
      { id: 'karapinar', name: 'Karapınar GES', accent: '#f59e0b', primary: `${fmtIntTr(kar.powerMW)} MW`, pct: (kar.powerMW / maxMW) * 100, sub: `${state.karapinarIrr} W/m² · Eğim ${state.karapinarTilt}° · Güneş` },
      { id: 'yusufeli', name: 'Yusufeli HES', accent: '#2dd4bf', primary: `${fmtIntTr(yusMW)} MW`, pct: (yusMW / maxMW) * 100, sub: `Debi ${flow} m³/s · 180 m düşü · Hidro` }
    ];
  } else if (grp.id === 'havacilik') {
    const kaan = calcs.computeKaanMetrics(state.kaanMach, state.kaanAlt);
    const hur = calcs.computeHurjetMetrics(state.hurjetMach, state.hurjetAlt);
    const kizKmh = (Number(state.kizilSpeed) || 165) * 3.6;
    const gok = calcs.computeGokbeyMetrics(state.gokbeyRpm, state.gokbeyPitch);
    const gokRefKmh = 306 * (gok.rpmPct / 100);
    const maxKmh = Math.max(kaan.speedKmh, hur.trueSpeedKmh, kizKmh, gokRefKmh, 1);
    cards = [
      { id: 'kaan', name: 'MMU KAAN', accent: '#dc2626', primary: `${fmtIntTr(kaan.speedKmh)} km/sa`, pct: (kaan.speedKmh / maxKmh) * 100, sub: `Mach ${fmtTr(state.kaanMach, 2)} · ${kaan.machAngleDeg ? `α=${fmtTr(kaan.machAngleDeg, 1)}°` : 'Ses altı'}` },
      { id: 'hurjet', name: 'HÜRJET', accent: '#38bdf8', primary: `${fmtIntTr(hur.trueSpeedKmh)} km/sa`, pct: (hur.trueSpeedKmh / maxKmh) * 100, sub: `Mach ${fmtTr(state.hurjetMach, 2)} · ${hur.machAngleDeg ? `α=${fmtTr(hur.machAngleDeg, 1)}°` : 'Ses altı'}` },
      { id: 'kizilelma', name: 'Kızılelma', accent: '#f97316', primary: `${fmtIntTr(kizKmh)} km/sa`, pct: (kizKmh / maxKmh) * 100, sub: `AoA ${state.kizilAoa}° · Kanard-Delta İHA` },
      { id: 'gokbey', name: 'T625 GÖKBEY', accent: '#a78bfa', primary: `${fmtIntTr(gokRefKmh)} km/sa`, pct: (gokRefKmh / maxKmh) * 100, sub: `Rotor %${gok.rpmPct} · Kaldırma ${fmtTr(gok.liftKn, 1)} kN` }
    ];
  } else {
    const togg = calcs.computeToggMetrics(state.toggSpeed, state.toggRegen, state.toggPack);
    const trSpd = Number(state.yenisakarya) || 80;
    const trStop = ((trSpd / 3.6) ** 2) / (2 * 0.8);
    const mikSpd = Number(state.mikromobilite) || 10;
    const mikEkJ = 0.5 * 85 * (mikSpd / 3.6) ** 2;
    const maxSpd = Math.max(Number(state.toggSpeed) || 90, trSpd, mikSpd, 1);
    cards = [
      { id: 'togg', name: 'Togg T10X', accent: '#0ea5e9', primary: `${state.toggSpeed} km/sa`, pct: ((Number(state.toggSpeed) || 90) / maxSpd) * 100, sub: `Ek=${fmtIntTr(togg.ekKJ)} kJ · Geri kazanım ${fmtIntTr(togg.recoveredKJ)} kJ` },
      { id: 'yenisakarya', name: 'Yeni Sakarya', accent: '#22d3ee', primary: `${trSpd} km/sa`, pct: (trSpd / maxSpd) * 100, sub: `Örnek fren mesafesi: ${fmtIntTr(trStop)} m` },
      { id: 'mikromobilite', name: 'Mikromobilite', accent: '#38bdf8', primary: `${mikSpd} km/sa`, pct: (mikSpd / maxSpd) * 100, sub: `Ek=${fmtIntTr(mikEkJ)} J (85 kg sürücü+araç)` }
    ];
  }

  return `
    <h4 class="ty3d-compare-heading">${escapeHtml(grp.title)}</h4>
    <div class="ty3d-compare-grid">
      ${cards.map((c) => `
        <article class="ty3d-compare-card" style="--cmp-accent:${c.accent}">
          <div class="ty3d-compare-top">
            <strong>${escapeHtml(c.name)}</strong>
            <span>${escapeHtml(c.primary)}</span>
          </div>
          <div class="ty3d-compare-bar"><div style="width:${Math.max(4, Math.min(100, c.pct)).toFixed(1)}%"></div></div>
          <small>${escapeHtml(c.sub)}</small>
          <button type="button" class="ty3d-ghost-btn" data-compare-jump="${escapeHtml(c.id)}">Sergiye Git →</button>
        </article>
      `).join('')}
    </div>
    <p class="ty3d-note" style="margin-top:10px"><strong>Fizik Özeti:</strong> ${escapeHtml(grp.takeaway)}</p>
  `;
}

function makeMiniSvg(accent, pts, curIdx, xMinLbl, xMaxLbl, titleLbl) {
  const W = 260;
  const H = 66;
  const padL = 12;
  const padR = 12;
  const padT = 16;
  const padB = 14;
  const iw = W - padL - padR;
  const ih = H - padT - padB;
  const maxY = Math.max(...pts.map((p) => p.y), 1e-6);
  const minY = Math.min(...pts.map((p) => p.y), 0);
  const spanY = Math.max(1e-6, maxY - minY);
  const mapX = (u) => padL + u * iw;
  const mapY = (y) => padT + ih - ((y - minY) / spanY) * ih;
  const poly = pts.map((p) => `${mapX(p.u).toFixed(1)},${mapY(p.y).toFixed(1)}`).join(' ');
  const cur = pts[Math.max(0, Math.min(pts.length - 1, curIdx))] || pts[0];
  return `<svg class="ty3d-mini-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${titleLbl}">
    <text x="${padL}" y="10" fill="#94a3b8" font-size="8.5" font-family="ui-monospace,monospace">${titleLbl}</text>
    <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="rgba(148,163,184,0.25)" stroke-width="1"/>
    <polyline fill="none" stroke="${accent}" stroke-width="2" stroke-linejoin="round" points="${poly}"/>
    <circle cx="${mapX(cur.u).toFixed(1)}" cy="${mapY(cur.y).toFixed(1)}" r="3.8" fill="#f8fafc" stroke="${accent}" stroke-width="2"/>
    <text x="${padL}" y="${H - 3}" fill="#94a3b8" font-size="7.5" font-family="ui-monospace,monospace">${xMinLbl}</text>
    <text x="${W - padR}" y="${H - 3}" text-anchor="end" fill="#94a3b8" font-size="7.5" font-family="ui-monospace,monospace">${xMaxLbl}</text>
  </svg>`;
}

function sampleCurve(steps, curU, fn) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    pts.push({ u, y: fn(u) });
  }
  const curIdx = Math.round(Math.max(0, Math.min(1, curU)) * steps);
  return { pts, curIdx };
}

export function buildProjectChartSvg(projectId, state, calcs) {
  const s = state || {};
  switch (projectId) {
    case 'togg': {
      const u = ((Number(s.toggSpeed) || 90) - 30) / 150;
      const { pts, curIdx } = sampleCurve(24, u, (t) => calcs.computeToggMetrics(30 + t * 150, s.toggRegen, s.toggPack).ekKJ);
      return makeMiniSvg('#0ea5e9', pts, curIdx, '30 km/sa', '180 km/sa', 'Kinetik Enerji Ek(v) ∝ v²');
    }
    case 'kaan': {
      const u = ((Number(s.kaanMach) || 1.35) - 0.4) / 1.4;
      const { pts, curIdx } = sampleCurve(24, u, (t) => {
        const m = calcs.computeKaanMetrics(0.4 + t * 1.4, s.kaanAlt);
        return m.machAngleDeg ?? 90;
      });
      return makeMiniSvg('#dc2626', pts, curIdx, '0.4 M', '1.8 M', 'Mach Açısı α(M) = arcsin(1/M)');
    }
    case 'kizilelma': {
      const u = (Number(s.kizilAoa) || 5) / 17;
      const { pts, curIdx } = sampleCurve(24, u, (t) => calcs.computeKizilelmaMetrics(t * 17, s.kizilSpeed).liftKN);
      return makeMiniSvg('#f97316', pts, curIdx, '0°', '17°', 'Taşıma Kuvveti FK(α)');
    }
    case 'anadolu': {
      const u = (Number(s.anadoluLoad) || 1800) / 4500;
      const { pts, curIdx } = sampleCurve(20, u, (t) => calcs.computeAnadoluMetrics(t * 4500, s.anadoluWater).draftDeltaCm);
      return makeMiniSvg('#0284c7', pts, curIdx, '0 t', '+4500 t', 'Draft Değişimi (Arşimet)');
    }
    case 'akkuyu': {
      const u = ((Number(s.akkuyuLoad) || 92) - 40) / 60;
      const { pts, curIdx } = sampleCurve(18, u, (t) => calcs.computeAkkuyuMetrics(s.akkuyuUnits, 40 + t * 60).powerMWe);
      return makeMiniSvg('#10b981', pts, curIdx, '%40', '%100', 'Elektrik Gücü (MWe)');
    }
    case 'canakkale': {
      const u = ((Number(s.canakkaleLoad) || 260) - 180) / 240;
      const { pts, curIdx } = sampleCurve(18, u, (t) => calcs.computeCanakkaleMetrics(180 + t * 240, s.canakkaleWind).totalTensionMN);
      return makeMiniSvg('#f97316', pts, curIdx, '180 kN/m', '420 kN/m', 'Kablo Gerilimi T(w)');
    }
    case 'turksat6a': {
      const u = ((Number(s.turksatAlt) || 35786) - 400) / 35600;
      const { pts, curIdx } = sampleCurve(24, u, (t) => calcs.computeTurksatMetrics(400 + t * 35600, s.turksatTilt).velKms);
      return makeMiniSvg('#8b5cf6', pts, curIdx, 'LEO', 'GEO', 'Yörünge Hızı v(h)');
    }
    case 'karapinar': {
      const u = (Number(s.karapinarTilt) || 12) / 65;
      const { pts, curIdx } = sampleCurve(24, u, (t) => calcs.computeKarapinarMetrics(s.karapinarIrr, t * 65, s.karapinarEff).powerMW);
      return makeMiniSvg('#f59e0b', pts, curIdx, '0°', '65°', 'Üretim Gücü P(θ) ∝ cos(θ)');
    }
    case 'hurjet': {
      const u = ((Number(s.hurjetMach) || 1.2) - 0.45) / 1.0;
      const { pts, curIdx } = sampleCurve(24, u, (t) => calcs.computeHurjetMetrics(0.45 + t * 1.0, s.hurjetAlt).dynPressKpa);
      return makeMiniSvg('#38bdf8', pts, curIdx, '0.45 M', '1.45 M', 'Dinamik Basınç q(M)');
    }
    case 'gokbey': {
      const u = ((Number(s.gokbeyRpm) || 100) - 75) / 30;
      const { pts, curIdx } = sampleCurve(20, u, (t) => calcs.computeGokbeyMetrics(75 + t * 30, s.gokbeyPitch).liftKn);
      return makeMiniSvg('#a78bfa', pts, curIdx, '%75', '%105', 'Rotor Kaldırması F(RPM²)');
    }
    case 'tcgistanbul': {
      const u = ((Number(s.tcgSpeed) || 20) - 6) / 24;
      const { pts, curIdx } = sampleCurve(24, u, (t) => calcs.computeTcgIstanbulMetrics(6 + t * 24, s.tcgSea).powerMw);
      return makeMiniSvg('#0ea5e9', pts, curIdx, '6 kn', '30 kn', 'Tahrik Gücü P(v) ∝ v³');
    }
    case 'yenisakarya': {
      const u = ((Number(s.yenisakarya) || 80) - 40) / 120;
      const { pts, curIdx } = sampleCurve(24, u, (t) => ((40 + t * 120) / 3.6) ** 2 / (2 * 0.8));
      return makeMiniSvg('#22d3ee', pts, curIdx, '40 km/sa', '160 km/sa', 'Duruş Mesafesi d = v²/2a');
    }
    case 'imece': {
      const u = ((Number(s.imece) || 12) - 4) / 28;
      const { pts, curIdx } = sampleCurve(20, u, (t) => 120 / (4 + t * 28));
      return makeMiniSvg('#818cf8', pts, curIdx, '4 px', '32 px', 'Piksel Boyu (L / N)');
    }
    case 'yusufeli': {
      const u = ((Number(s.yusufeli) || 160) - 40) / 280;
      const { pts, curIdx } = sampleCurve(18, u, (t) => (1000 * 10 * (40 + t * 280) * 180 * 0.90) / 1e6);
      return makeMiniSvg('#2dd4bf', pts, curIdx, '40 m³/s', '320 m³/s', 'Güç P = ρgQHη (MW)');
    }
    case 'mikromobilite': {
      const u = ((Number(s.mikromobilite) || 10) - 5) / 20;
      const { pts, curIdx } = sampleCurve(20, u, (t) => 0.5 * 85 * ((5 + t * 20) / 3.6) ** 2);
      return makeMiniSvg('#38bdf8', pts, curIdx, '5 km/sa', '25 km/sa', 'Kinetik Enerji Ek(v)');
    }
    case 'sifiratik': {
      const u = ((Number(s.sifiratik) || 850) - 600) / 800;
      const { pts, curIdx } = sampleCurve(20, u, (t) => (600 + t * 800) - 1000);
      return makeMiniSvg('#4ade80', pts, curIdx, '600 kg/m³', '1400 kg/m³', 'Yoğunluk Farkı (ρ - ρsu)');
    }
    case 'surdtarim':
    default: {
      const u = ((Number(s.surdtarim) || 2) - 0.5) / 4.5;
      const { pts, curIdx } = sampleCurve(18, u, (t) => 10 * (0.5 + t * 4.5));
      return makeMiniSvg('#fbbf24', pts, curIdx, '0.5 m', '5.0 m', 'Sıvı Basıncı Δp = ρgh');
    }
  }
}

export function createTy100PhysicsOverlays(THREE) {
  const disposables = [];
  const refs = {};
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  function makeArrow(colorHex, length = 0.42, up = true) {
    const grp = new THREE.Group();
    const mat = trackMat(new THREE.MeshBasicMaterial({ color: colorHex }));
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, length, 8)), mat);
    shaft.position.y = up ? length * 0.5 : -length * 0.5;
    const head = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.042, 0.11, 10)), mat);
    head.position.y = up ? length + 0.05 : -length - 0.05;
    if (!up) head.rotation.x = Math.PI;
    grp.add(shaft, head);
    return { grp, mat, shaft, head };
  }

  function attach(id, stage) {
    if (!THREE || !stage) return;
    const root = new THREE.Group();
    root.name = `TY100Overlay_${id}`;

    if (id === 'yenisakarya') {
      const stripMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.78 }));
      const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.018, 0.34)), stripMat);
      strip.position.set(-0.55, 0.155, 0);
      const stopMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 }));
      const stop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 14)), stopMat);
      stop.position.set(0.0, 0.26, 0);
      root.add(strip, stop);
      refs.yenisakarya = { strip, stop, stopMat };
    } else if (id === 'imece') {
      const coneMat = trackMat(new THREE.MeshBasicMaterial({
        color: 0x818cf8, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false
      }));
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.56, 0.85, 4, 1, true)), coneMat);
      cone.position.set(0, 0.56, 0);
      cone.rotation.y = Math.PI / 4;
      const gridMat = trackMat(new THREE.LineBasicMaterial({ color: 0xa5b4fc, transparent: true, opacity: 0.78 }));
      const lines = new THREE.LineSegments(trackGeo(new THREE.BufferGeometry()), gridMat);
      lines.position.set(0, 0.135, 0);
      root.add(cone, lines);
      refs.imece = { cone, coneMat, lines, lastPixels: -1 };
    } else if (id === 'yusufeli') {
      const ribbonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.72 }));
      const ribbons = [];
      for (let i = 0; i < 4; i++) {
        const rb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.52, 0.018)), ribbonMat);
        rb.position.set(-0.21 + i * 0.14, 0.44, 0.02);
        rb.rotation.x = 0.35;
        root.add(rb);
        ribbons.push(rb);
      }
      const haloMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.55 }));
      const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.018, 8, 28)), haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.19, -0.08);
      root.add(halo);
      refs.yusufeli = { ribbons, ribbonMat, halo, haloMat };
    } else if (id === 'mikromobilite') {
      const streakMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 }));
      const streaks = [];
      for (let i = 0; i < 3; i++) {
        const st = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.014, 0.022)), streakMat);
        st.position.set(-0.5 + i * 0.5, 0.19 + i * 0.12, -0.22 + i * 0.18);
        root.add(st);
        streaks.push(st);
      }
      refs.mikromobilite = { streaks, streakMat, phase: 0 };
    } else if (id === 'sifiratik') {
      const probeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.45 }));
      const probe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.068, 0.082)), probeMat);
      probe.position.set(0.48, 0.21, 0.48);
      const fkArrow = makeArrow(0x22d3ee, 0.24, true);
      fkArrow.grp.position.set(0.32, 0.16, 0.48);
      const gArrow = makeArrow(0xfb7185, 0.24, false);
      gArrow.grp.position.set(0.64, 0.34, 0.48);
      root.add(probe, fkArrow.grp, gArrow.grp);
      refs.sifiratik = { probe, probeMat, fkArrow, gArrow, baseY: 0.21 };
    } else if (id === 'surdtarim') {
      const headMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 }));
      const headCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.4, 18)), headMat);
      headCol.position.set(-1.04, 0.72, -0.55);
      const beadMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
      const beadGeo = trackGeo(new THREE.SphereGeometry(0.022, 8, 8));
      const beads = [];
      const beds = [-0.60, -0.20, 0.20, 0.60];
      for (let i = 0; i < 8; i++) {
        const b = new THREE.Mesh(beadGeo, beadMat);
        b.position.set(-0.85, 0.205, beds[i % 4]);
        root.add(b);
        beads.push({ mesh: b, z: beds[i % 4], u: (i / 8) });
      }
      root.add(headCol);
      refs.surdtarim = { headCol, beads };
    } else if (id === 'togg') {
      const auraMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
      const aura = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.76, 0.92, 40)), auraMat);
      aura.rotation.x = -Math.PI / 2;
      aura.position.y = 0.035;
      root.add(aura);
      refs.togg = { aura, auraMat };
    } else if (id === 'kaan' || id === 'hurjet') {
      const vMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.0 }));
      const ribbons = [-0.66, 0.66].map((z) => {
        const r = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.012, 0.024)), vMat);
        r.position.set(-0.85, id === 'kaan' ? 0.92 : 0.72, z);
        root.add(r);
        return r;
      });
      refs[id] = { ribbons, vMat };
    } else if (id === 'kizilelma') {
      const liftArrow = makeArrow(0x34d399, 0.42, true);
      liftArrow.grp.position.set(0.05, 1.02, 0);
      root.add(liftArrow.grp);
      refs.kizilelma = { liftArrow };
    } else if (id === 'anadolu') {
      const fk = makeArrow(0x22d3ee, 0.46, true);
      fk.grp.position.set(0.0, 0.14, 0.68);
      const gg = makeArrow(0xfbbf24, 0.46, false);
      gg.grp.position.set(0.28, 0.64, 0.68);
      root.add(fk.grp, gg.grp);
      refs.anadolu = { fk, gg };
    } else if (id === 'canakkale') {
      const wMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.42 }));
      const streaks = [];
      for (let i = 0; i < 4; i++) {
        const s = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.012, 0.018)), wMat);
        s.position.set(-0.9 + i * 0.5, 0.52 + (i % 2) * 0.22, -0.35 + i * 0.24);
        root.add(s);
        streaks.push(s);
      }
      refs.canakkale = { streaks, wMat };
    } else if (id === 'karapinar') {
      const beamMat = trackMat(new THREE.MeshBasicMaterial({
        color: 0xfde047, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      const beam = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.75, 1.05, 20, 1, true)), beamMat);
      beam.position.set(0, 0.52, -0.05);
      root.add(beam);
      refs.karapinar = { beam, beamMat };
    }

    if (root.children.length > 0) stage.add(root);
  }

  function rebuildImeceGrid(pixels) {
    const r = refs.imece;
    if (!r || r.lastPixels === pixels) return;
    r.lastPixels = pixels;
    const n = Math.max(4, Math.min(16, Math.round(pixels / 2)));
    const size = 1.06;
    const half = size * 0.5;
    const verts = [];
    for (let i = 0; i <= n; i++) {
      const p = -half + (i / n) * size;
      verts.push(p, 0, -half, p, 0, half);
      verts.push(-half, 0, p, half, 0, p);
    }
    r.lines.geometry?.dispose?.();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    r.lines.geometry = g;
  }

  function sync(state, calcs) {
    if (!state || !calcs) return;
    if (refs.yenisakarya) {
      const v = Number(state.yenisakarya) || 80;
      const distM = ((v / 3.6) ** 2) / (2 * 0.8);
      const len = Math.max(0.22, Math.min(2.2, (distM / 1235) * 2.15 + 0.18));
      refs.yenisakarya.strip.scale.x = len;
      refs.yenisakarya.strip.position.x = -1.08 + len * 0.5;
      refs.yenisakarya.stop.position.x = -1.08 + len;
    }
    if (refs.imece) {
      rebuildImeceGrid(Number(state.imece) || 12);
    }
    if (refs.yusufeli) {
      const f = ((Number(state.yusufeli) || 160) - 40) / 280;
      refs.yusufeli.ribbonMat.opacity = 0.28 + f * 0.62;
      refs.yusufeli.haloMat.opacity = 0.25 + f * 0.65;
      refs.yusufeli.halo.scale.setScalar(0.82 + f * 0.42);
    }
    if (refs.sifiratik) {
      const d = Number(state.sifiratik) || 850;
      const frac = Math.max(0, Math.min(1, (d - 600) / 800)); // 0 = light (floats), 0.5 = neutral, 1 = heavy (sinks)
      refs.sifiratik.baseY = 0.268 - frac * 0.118;
      refs.sifiratik.probe.position.y = refs.sifiratik.baseY;
      const col = d < 1000 ? 0x38bdf8 : (d > 1000 ? 0xfb7185 : 0x4ade80);
      refs.sifiratik.probeMat.color.setHex(col);
      refs.sifiratik.probeMat.emissive.setHex(col);
      refs.sifiratik.fkArrow.grp.position.y = Math.max(0.11, refs.sifiratik.baseY - 0.05);
      refs.sifiratik.gArrow.grp.position.y = Math.max(0.24, refs.sifiratik.baseY + 0.12);
      refs.sifiratik.gArrow.grp.scale.y = Math.max(0.45, Math.min(1.05, 0.55 + frac * 0.50));
    }
    if (refs.surdtarim) {
      const h = Number(state.surdtarim) || 2;
      const sc = 0.35 + (h / 5.0) * 1.45;
      refs.surdtarim.headCol.scale.y = sc;
      refs.surdtarim.headCol.position.y = 0.46 + sc * 0.2;
    }
    if (refs.togg) {
      const t = calcs.computeToggMetrics(state.toggSpeed, state.toggRegen, state.toggPack);
      refs.togg.auraMat.color.setHex(t.recoveredKJ >= 300 ? 0x10b981 : 0x0ea5e9);
      refs.togg.auraMat.opacity = 0.22 + Math.min(0.55, t.recoveredKJ / 550);
    }
    if (refs.kaan) {
      const m = Number(state.kaanMach) || 1.35;
      refs.kaan.vMat.opacity = m > 0.9 ? Math.min(0.75, (m - 0.9) * 0.85) : 0;
    }
    if (refs.hurjet) {
      const m = Number(state.hurjetMach) || 1.2;
      refs.hurjet.vMat.opacity = m > 0.9 ? Math.min(0.75, (m - 0.9) * 0.85) : 0;
    }
    if (refs.kizilelma) {
      const k = calcs.computeKizilelmaMetrics(state.kizilAoa, state.kizilSpeed);
      refs.kizilelma.liftArrow.mat.color.setHex(k.stallRisk ? 0xfb7185 : 0x34d399);
      refs.kizilelma.liftArrow.grp.scale.y = Math.max(0.4, Math.min(1.65, 0.45 + k.loadFactor * 0.16));
    }
    if (refs.anadolu) {
      const loadFrac = (Number(state.anadoluLoad) || 0) / 4500;
      refs.anadolu.fk.grp.scale.y = 0.85 + loadFrac * 0.45;
      refs.anadolu.gg.grp.scale.y = 0.85 + loadFrac * 0.45;
    }
    if (refs.canakkale) {
      const w = (Number(state.canakkaleWind) || 16) / 55;
      refs.canakkale.wMat.opacity = 0.1 + w * 0.65;
    }
    if (refs.karapinar) {
      const k = calcs.computeKarapinarMetrics(state.karapinarIrr, state.karapinarTilt, state.karapinarEff);
      refs.karapinar.beamMat.opacity = 0.04 + (k.powerMW / 1500) * 0.22;
      refs.karapinar.beam.position.x = Math.sin((Number(state.karapinarTilt) || 12) * Math.PI / 180) * 0.48;
    }
  }

  function update(dt, simTime, state, calcs) {
    if (!state) return;
    if (refs.yenisakarya) {
      refs.yenisakarya.stopMat.opacity = 0.58 + Math.sin(simTime * 5.0) * 0.3;
    }
    if (refs.yusufeli) {
      const q = (Number(state.yusufeli) || 160) / 160;
      for (let i = 0; i < refs.yusufeli.ribbons.length; i++) {
        refs.yusufeli.ribbons[i].position.y = 0.46 - ((simTime * 0.9 * q + i * 0.25) % 0.14);
      }
      refs.yusufeli.halo.rotation.z = simTime * 2.2 * q;
    }
    if (refs.mikromobilite) {
      const spd = Number(state.mikromobilite) || 10;
      const rate = 0.4 + (spd / 25) * 2.4;
      for (let i = 0; i < refs.mikromobilite.streaks.length; i++) {
        const s = refs.mikromobilite.streaks[i];
        s.position.x = -0.95 + (((simTime * rate + i * 0.6) % 1.9));
        s.scale.x = 0.45 + ((spd / 25) ** 2) * 1.15;
      }
    }
    if (refs.sifiratik) {
      refs.sifiratik.probe.position.y = refs.sifiratik.baseY + Math.sin(simTime * 2.8) * 0.008;
    }
    if (refs.surdtarim) {
      const h = Number(state.surdtarim) || 2;
      const rate = 0.25 + (h / 5) * 0.95;
      for (const b of refs.surdtarim.beads) {
        b.u = (b.u + dt * rate) % 1;
        b.mesh.position.x = -0.88 + b.u * 1.95;
      }
    }
    if (refs.togg) {
      refs.togg.aura.scale.setScalar(0.96 + Math.sin(simTime * 3.4) * 0.04);
    }
    if (refs.kizilelma && calcs) {
      const k = calcs.computeKizilelmaMetrics(state.kizilAoa, state.kizilSpeed);
      refs.kizilelma.liftArrow.grp.position.x = k.stallRisk ? 0.05 + Math.sin(simTime * 34) * 0.025 : 0.05;
    }
    if (refs.canakkale) {
      const w = Math.max(0.2, (Number(state.canakkaleWind) || 16) / 28);
      for (let i = 0; i < refs.canakkale.streaks.length; i++) {
        const s = refs.canakkale.streaks[i];
        s.position.x = -1.1 + (((simTime * 1.2 * w + i * 0.55) % 2.2));
      }
    }
  }

  function dispose() {
    for (const d of disposables) d?.dispose?.();
    disposables.length = 0;
    if (refs.imece?.lines?.geometry) refs.imece.lines.geometry.dispose();
  }

  return { attach, sync, update, dispose };
}
