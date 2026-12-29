/**
 * TYMM Fizik Laboratuvarı v2 — 12. Sınıf Müfredat Tamamlayıcı Simülasyon
 * MEB TYMM 2024:
 *  - FİZ.12.4.7-rutherford : Rutherford Altın Levha Saçılması ve Atom Modelleri
 */
import { clamp, fmt } from '../../core/math.js';
import { PALETTE, drawRichCtxText, measureRichText } from '../../core/canvas2d.js';

const FOILS = {
  29: { name: 'Bakır (Cu, Z=29)', sym: 'Cu', col1: '#fed7aa', col2: '#ea580c', col3: '#7c2d12' },
  47: { name: 'Gümüş (Ag, Z=47)', sym: 'Ag', col1: '#f8fafc', col2: '#94a3b8', col3: '#475569' },
  79: { name: 'Altın (Au, Z=79)', sym: 'Au', col1: '#fef08a', col2: '#eab308', col3: '#a16207' }
};

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawBadge(ctx, x, y, text, color, isDark) {
  ctx.save();
  ctx.font = '700 11.5px "Outfit", system-ui, sans-serif';
  const tw = measureRichText(ctx, text, 11.5, '700', '"Outfit", system-ui, sans-serif').width;
  const w = tw + 24;
  const h = 26;
  drawRoundedRect(ctx, x - w * 0.5, y - h * 0.5, w, h, 13);
  ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.94)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const lightMap = {
    [PALETTE.emerald]: '#047857',
    [PALETTE.cyan]: '#0e7490',
    [PALETTE.amber]: '#92400e',
    [PALETTE.blue]: '#1d4ed8',
    [PALETTE.red]: '#b91c1c'
  };
  ctx.fillStyle = isDark ? color : (lightMap[color] || color);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawRichCtxText(ctx, text, x, y + 0.5);
  ctx.restore();
}

function rutherfordD0Fm(foilZ, energyMeV) {
  const Z = Number(foilZ) || 79;
  const E = Math.max(1, Number(energyMeV) || 5.3);
  return (1.44 * 2 * Z) / E;
}

const BEAM_RADIUS_FM = 650;
const PARTICLES_PER_BATCH = 100;

function scatterAngleRad(model, bFm, d0Fm) {
  if (model === 'thomson') {
    return clamp(Math.sin(bFm * 0.08) * 0.03, -0.035, 0.035);
  }
  const sign = bFm >= 0 ? 1 : -1;
  const absB = Math.abs(bFm);
  return sign * 2 * Math.atan2(d0Fm, 2 * absB);
}

function relativeCrossSection(thetaDeg) {
  const th = clamp(thetaDeg, 12, 180) * (Math.PI / 180);
  const s = Math.sin(th * 0.5);
  return 1 / Math.max(1e-4, Math.pow(s, 4));
}

export const GRADE12_RUTHERFORD_SCATTERING = [
  {
    code: 'FİZ.12.4.7-rutherford',
    outcomeCode: 'FİZ.12.4.7',
    supplementary: true,
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    supports3D: false,
    title: 'Rutherford Saçılması ve Atom Modelleri',
    formula: 'd₀ = k·(2Ze²) / E  |  Saçılma Yoğunluğu ∝ 1 / sin⁴(θ/2)',
    skill: 'FBAB8 • Deneysel Kanıtla Atom Modeli Karşılaştırma',
    outcome: 'Rutherford altın levha deneyinde alfa (α) taneciklerinin saçılma dağılımını analiz eder; Thomson üzümlü kek modeli ile çekirdekli Rutherford atom modelinin öngörülerini karşılaştırarak çekirdeğin küçük ve yoğun yapısını açıklar.',
    context: 'Kurşun kolimatörden fırlatılan yüksek enerjili α taneciklerinin (²⁺He) ince altın levhadan geçerek çinko sülfür (ZnS) floresan ekranda parıltı (sintilasyon) oluşturmasının incelenmesi.',
    guide: [
      'Rutherford modelinde α taneciklerinin büyük çoğunluğunun küçük açıyla geçtiğini, ancak çok az bir kısmının çekirdeğe çok yaklaşarak >90° geri saçıldığını gözlemle.',
      'Modeli "Thomson (Üzümlü Kek)" yap: pozitif yükün homojen dağılımı nedeniyle hiçbir taneciğin büyük açıyla sapmadığını (en fazla 1°–2°) karşılaştır.',
      'Hedef levhayı Bakır (Z=29) → Altın (Z=79) yaparak Coulomb itme kuvveti arttıkça büyük açılı saçılma olasılığının büyüdüğünü incele.',
      'α tanecik enerjisini artırarak en yakın yaklaşma mesafesi d₀’ın küçüldüğünü ve grafikteki 1/sin⁴(θ/2) düşüşünü gözlemle.'
    ],
    steps: [
      'Tahmin Et: İnce altın levhaya gönderilen α taneciklerinin çoğu geri mi seker yoksa neredeyse hiç sapmadan karşıya mı geçer?',
      'Gözle: Rutherford ve Thomson (Üzümlü Kek) modellerini karşılaştır; hedefi Bakır (Z=29) → Altın (Z=79) yapıp büyük açılı (>90°) geri saçılma oranını ve enerji artışının d₀ mesafesine etkisini kaydet.',
      'Açıkla: Taneciklerin çoğunun sapmadan geçmesi ile çok azının geri sekmesinin atomun büyük oranda boşluklu ve küçük, yoğun, pozitif yüklü çekirdekli yapısını nasıl kanıtladığını açıkla.'
    ],
    misconception: 'Altın levha deneyinde α taneciklerinin çoğunun geri sekmesi beklendiği sanılır. Oysa tam tersi: atomun hacminin neredeyse tamamı boşluk olduğu için taneciklerin büyük kısmı neredeyse hiç sapmadan geçer; yalnızca çekirdeğe çok yakın gelen küçük bir kesim büyük açıyla geri saçılır.',
    boundary: `Demet, ${BEAM_RADIUS_FM} fm yarıçaplı bir diske eşit yoğunlukla düşer. Oranlar bu modelin demet alanına bağlıdır. Her ${PARTICLES_PER_BATCH} tanecikten en çok sapanı çizilir, tamamı sayılır. Rölativistik düzeltmeler, elektronlarla çok küçük enerji kayıpları ve çekirdek geri tepmesi (m_α ≪ m_Au) ihmal edilmiştir.`,
    legend: [
      { color: PALETTE.amber, label: `Her ${PARTICLES_PER_BATCH} α içinde en büyük sapma` },
      { color: PALETTE.emerald, label: 'ZnS Sintilasyon Parıltısı' },
      { color: PALETTE.red, label: 'Atom Çekirdeği (+Ze)' }
    ],
    controls: [
      {
        id: 'model',
        label: 'Atom Modeli',
        type: 'select',
        default: 'rutherford',
        options: [
          { value: 'rutherford', label: 'Rutherford (Çekirdekli Model)' },
          { value: 'thomson', label: 'Thomson (Üzümlü Kek)' },
          { value: 'bohr', label: 'Bohr (Yörüngeli Çekirdek)' }
        ]
      },
      {
        id: 'foilZ',
        label: 'Hedef Levha',
        type: 'select',
        default: '79',
        options: [
          { value: '29', label: 'Bakır (Cu, Z = 29)' },
          { value: '47', label: 'Gümüş (Ag, Z = 47)' },
          { value: '79', label: 'Altın (Au, Z = 79)' }
        ]
      },
      { id: 'energyMeV', label: 'α Tanecik Enerjisi', min: 2.0, max: 12.0, step: 0.5, default: 5.5, unit: 'MeV' },
      { id: 'beamRate', label: 'Işın Yoğunluğu', min: 1, max: 5, step: 1, default: 3, unit: '×' }
    ],
    presets: [
      { label: 'Klasik Altın Levha', values: { model: 'rutherford', foilZ: '79', energyMeV: 5.5, beamRate: 3 } },
      { label: 'Thomson Öngörüsü', values: { model: 'thomson', foilZ: '79', energyMeV: 5.5, beamRate: 3 } },
      { label: 'Düşük Enerji', values: { model: 'rutherford', foilZ: '79', energyMeV: 2.5, beamRate: 4 } },
      { label: 'Bohr Yörüngeli Görünüm', values: { model: 'bohr', foilZ: '79', energyMeV: 5.5, beamRate: 3 } }
    ],
    probe: {
      question: 'Rutherford altın levha deneyinde çok az sayıda alfa (α) taneciğinin 90°’den büyük açıyla geri saçılması, atom hakkında hangi sonucu doğrudan kanıtlamıştır?',
      options: [
        'Pozitif yükün atomun tamamına düzgün dağıldığını',
        'Elektronların sabit enerji düzeylerinde dolandığını',
        'Atomun pozitif yükünün ve kütlesinin çok küçük bir çekirdekte toplandığını',
        'Nötronların yüksüz olduğunu'
      ],
      correct: 2,
      explanation: 'Yüksek enerjili ve ağır α taneciklerinin geri dönebilmesi için çok güçlü bir elektrostatik itme gerekir; bu da pozitif yükün (+Ze) çok küçük ve yoğun bir çekirdekte toplandığını kanıtlar.'
    },
    init(st) {
      st.particles = [];
      st.flashes = [];
      st.spawnAcc = 0;
      st.smallCount = 0;
      st.midCount = 0;
      st.backCount = 0;
      st.rng = 1337;
      // Pre-seed incoming α-particles so t=0 immediately shows the active beam approaching the foil
      const d0 = rutherfordD0Fm(st.foilZ ?? '79', st.energyMeV ?? 5.5);
      const speed = 1.15 + Math.min(0.9, (st.energyMeV ?? 5.5) * 0.06);
      for (const s0 of [0.12, 0.30, 0.48, 0.66, 0.84]) {
        st.rng = (st.rng * 1664525 + 1013904223) >>> 0;
        const bFm = BEAM_RADIUS_FM * Math.sqrt(st.rng / 4294967296);
        const ang = Math.abs(scatterAngleRad(st.model ?? 'rutherford', bFm, d0));
        const isSmall = ang < Math.PI / 6 ? 1 : 0;
        const isBack = ang > Math.PI / 2 ? 1 : 0;
        st.particles.push({ s: s0, small: isSmall, back: isBack, batchSize: 1, theta: (s0 * 10) % 2 < 1 ? -ang : ang, speed, hit: false });
      }
    },
    onControlChange(st) {
      st.particles = [];
      st.flashes = [];
      st.smallCount = 0;
      st.midCount = 0;
      st.backCount = 0;
      st._fixedAcc = 0;
    },
    update(st, dt) {
      const d0 = rutherfordD0Fm(st.foilZ, st.energyMeV);
      const nextRand = () => {
        st.rng = (st.rng * 1664525 + 1013904223) >>> 0;
        return st.rng / 4294967296;
      };

      const FIXED_DT = 1 / 120;
      const clampedDt = Math.min(Math.max(Number(dt) || 0, 0), 1.0);
      st._fixedAcc = (st._fixedAcc || 0) + clampedDt;
      const rate = 2.5 * (Number(st.beamRate) || 3);

      while (st._fixedAcc >= FIXED_DT - 1e-9) {
        st._fixedAcc = Math.max(0, st._fixedAcc - FIXED_DT);
        st.spawnAcc += FIXED_DT * rate;
        while (st.spawnAcc >= 1) {
          st.spawnAcc -= 1;
          let theta = 0;
          let small = 0;
          let back = 0;
          for (let i = 0; i < PARTICLES_PER_BATCH; i++) {
            // Uniform incident flux requires sampling disk area, not radius.
            const bFm = BEAM_RADIUS_FM * Math.sqrt(nextRand());
            const angle = Math.abs(scatterAngleRad(st.model, bFm, d0));
            if (angle < Math.PI / 6) small++;
            if (angle > Math.PI / 2) back++;
            theta = Math.max(theta, angle);
          }
          st.particles.push({
            s: 0,
            small,
            back,
            theta: nextRand() < 0.5 ? -theta : theta,
            speed: 1.15 + Math.min(0.9, st.energyMeV * 0.06),
            hit: false
          });
        }

        const alive = [];
        for (const p of st.particles) {
          p.s += p.speed * FIXED_DT;
          if (!p.hit && p.s >= 1.0) {
            p.hit = true;
            const batch = p.batchSize ?? PARTICLES_PER_BATCH;
            st.smallCount += p.small;
            st.midCount += Math.max(0, batch - p.small - p.back);
            st.backCount += p.back;
            st.flashes.push({ theta: p.theta, life: 1.0 });
          }
          if (p.s < 1.06) alive.push(p);
        }
        st.particles = alive.slice(-48);
        st.flashes = st.flashes.map(f => ({ ...f, life: f.life - FIXED_DT * 0.55 })).filter(f => f.life > 0).slice(-60);
      }
    },
    measure(st) {
      const d0 = rutherfordD0Fm(st.foilZ, st.energyMeV);
      const total = Math.max(1, st.smallCount + st.midCount + st.backCount);
      const backPct = (st.backCount / total) * 100;
      const smallPct = (st.smallCount / total) * 100;
      const norm = relativeCrossSection(20);
      const curveFn = (deg) => st.model === 'thomson'
        ? 0
        : relativeCrossSection(deg) / norm;
      return {
        metrics: [
          { label: 'En Yakın Yaklaşma (d₀)', value: fmt(d0, 1), unit: 'fm' },
          { label: 'Küçük Açı (<30°)', value: fmt(smallPct, 1), unit: '%' },
          { label: 'Geri Saçılma (>90°)', value: fmt(backPct, 3), unit: '%' },
          { label: 'Toplam Sayım', value: `${st.smallCount + st.midCount + st.backCount}`, unit: 'α' }
        ],
        headers: ['Model', 'Z', 'E (MeV)', 'd₀ (fm)', '<30° (%)', '>90° (%)'],
        row: [
          st.model === 'thomson' ? 'Thomson' : (st.model === 'bohr' ? 'Bohr' : 'Rutherford'),
          String(st.foilZ),
          fmt(st.energyMeV, 1),
          fmt(d0, 1),
          fmt(smallPct, 1),
          fmt(backPct, 3)
        ],
        plot: {
          title: st.model === 'thomson' ? 'Thomson modelinde 20° ve üstünde saçılma yok' : 'Bağıl Saçılma Yoğunluğu – Saçılma Açısı',
          xLabel: 'Saçılma Açısı θ (°)',
          yLabel: 'Bağıl yoğunluk (Rutherford 20° = 1)',
          xMin: 20,
          xMax: 180,
          yMin: 0,
          yMax: 1.05,
          color: st.model === 'thomson' ? PALETTE.cyan : PALETTE.emerald,
          curveFn,
          point: { x: 60, y: curveFn(60) }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 12.6, '', 7.4);
      lab.drawStudioBay({ mode: 'modern' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const foil = FOILS[st.foilZ] || FOILS[79];
      const d0 = rutherfordD0Fm(st.foilZ, st.energyMeV);

      const pFoil = lab.toScreen(-1.95, 0.05);
      const detR = 2.55 * lab.scale;

      ctx.save();
      // Vacuum chamber metallic outer flange & soft ambient drop shadow
      ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.arc(pFoil.x, pFoil.y + 5, detR * 1.115, 0, Math.PI * 2);
      ctx.fill();

      const flangeG = ctx.createLinearGradient(pFoil.x - detR, pFoil.y - detR, pFoil.x + detR, pFoil.y + detR);
      flangeG.addColorStop(0, '#94a3b8');
      flangeG.addColorStop(0.35, '#475569');
      flangeG.addColorStop(0.7, '#334155');
      flangeG.addColorStop(1, '#0f172a');
      ctx.fillStyle = flangeG;
      ctx.beginPath();
      ctx.arc(pFoil.x, pFoil.y, detR * 1.115, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // 12 precision brass vacuum-flange bolts around perimeter
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const bx = pFoil.x + Math.cos(a) * detR * 1.084;
        const by = pFoil.y + Math.sin(a) * detR * 1.084;
        const bg = ctx.createRadialGradient(bx - 1, by - 1, 0.4, bx, by, 4.2);
        bg.addColorStop(0, '#fef08a');
        bg.addColorStop(0.55, '#d97706');
        bg.addColorStop(1, '#451a03');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      const chG = ctx.createRadialGradient(pFoil.x, pFoil.y, 12, pFoil.x, pFoil.y, detR * 1.07);
      chG.addColorStop(0, dark ? '#101d32' : '#1e293b');
      chG.addColorStop(0.75, dark ? '#060c18' : '#0f172a');
      chG.addColorStop(1, '#020617');
      ctx.fillStyle = chG;
      ctx.beginPath();
      ctx.arc(pFoil.x, pFoil.y, detR * 1.055, 0, Math.PI * 2);
      ctx.fill();

      // Subtle concentric chamber polar guide rings
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
      ctx.lineWidth = 0.9;
      for (const frac of [0.35, 0.68]) {
        ctx.beginPath();
        ctx.arc(pFoil.x, pFoil.y, detR * frac, 0, Math.PI * 2);
        ctx.stroke();
      }

      // ZnS phosphor detector ring with outer emerald bloom
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.26)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(pFoil.x, pFoil.y, detR, -Math.PI + 0.16, Math.PI - 0.16);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.arc(pFoil.x, pFoil.y, detR, -Math.PI + 0.16, Math.PI - 0.16);
      ctx.stroke();

      // Fine angular scale ticks around ZnS screen
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.42)';
      ctx.lineWidth = 1;
      for (let d = -165; d <= 165; d += 15) {
        const rad = (d * Math.PI) / 180;
        const maj = d % 30 === 0;
        ctx.beginPath();
        ctx.moveTo(pFoil.x + Math.cos(rad) * (detR - 3), pFoil.y - Math.sin(rad) * (detR - 3));
        ctx.lineTo(pFoil.x + Math.cos(rad) * (detR - (maj ? 9 : 6)), pFoil.y - Math.sin(rad) * (detR - (maj ? 9 : 6)));
        ctx.stroke();
      }

      ctx.font = '700 9.5px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = '#a7f3d0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const deg of [0, 30, 60, 90, 120, 150, -30, -60, -90, -120, -150]) {
        const rad = deg * (Math.PI / 180);
        const tx = pFoil.x + Math.cos(rad) * (detR - 16);
        const ty = pFoil.y - Math.sin(rad) * (detR - 16);
        ctx.fillText(`${Math.abs(deg)}°`, tx, ty);
      }

      for (const fl of st.flashes) {
        const fx = pFoil.x + Math.cos(fl.theta) * detR;
        const fy = pFoil.y - Math.sin(fl.theta) * detR;
        const life = clamp(fl.life, 0, 1);
        const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 10 + life * 12);
        fg.addColorStop(0, `rgba(236, 253, 245, ${life})`);
        fg.addColorStop(0.35, `rgba(52, 211, 153, ${life * 0.72})`);
        fg.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, 10 + life * 12, 0, Math.PI * 2);
        ctx.fill();
      }

      const pSrc = lab.toScreen(-5.45, 0.05);
      drawRoundedRect(ctx, pSrc.x - 24, pSrc.y - 26, 62, 52, 6);
      ctx.fillStyle = '#475569';
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(pSrc.x + 26, pSrc.y - 6, 12, 12);
      ctx.font = '700 9.5px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText('²¹⁰Po', pSrc.x + 2, pSrc.y - 6);
      ctx.fillText('α-Kaynak', pSrc.x + 2, pSrc.y + 8);

      const foilG = ctx.createLinearGradient(pFoil.x - 4, pFoil.y - 46, pFoil.x + 4, pFoil.y + 46);
      foilG.addColorStop(0, foil.col3);
      foilG.addColorStop(0.5, foil.col1);
      foilG.addColorStop(1, foil.col2);
      // Top & bottom brass retaining clips holding target metal foil
      ctx.fillStyle = '#475569';
      ctx.fillRect(pFoil.x - 6.5, pFoil.y - 54, 13, 8);
      ctx.fillRect(pFoil.x - 6.5, pFoil.y + 46, 13, 8);
      ctx.fillStyle = foilG;
      ctx.fillRect(pFoil.x - 4, pFoil.y - 48, 8, 96);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(pFoil.x - 4, pFoil.y - 48, 8, 96);
      ctx.font = '700 10px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`${foil.sym} Levha`, pFoil.x, pFoil.y + 62);

      for (const p of st.particles) {
        let px, py, tx, ty;
        if (p.s < 0.45) {
          const frac = p.s / 0.45;
          px = pSrc.x + 38 + (pFoil.x - (pSrc.x + 38)) * frac;
          py = pSrc.y;
          tx = Math.max(pSrc.x + 38, px - 14);
          ty = py;
        } else {
          const frac = Math.min(1, (p.s - 0.45) / 0.55);
          const prevFrac = Math.max(0, frac - 0.08);
          px = pFoil.x + Math.cos(p.theta) * detR * frac;
          py = pFoil.y - Math.sin(p.theta) * detR * frac;
          tx = pFoil.x + Math.cos(p.theta) * detR * prevFrac;
          ty = pFoil.y - Math.sin(p.theta) * detR * prevFrac;
        }
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.beginPath();
        ctx.arc(px, py, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Atomic-Scale Trajectory Comparison Inset with layered studio bezel
      const pZoom = lab.toScreen(3.75, 0.05);
      const zW = 285;
      const zH = 290;
      drawRoundedRect(ctx, pZoom.x - zW * 0.5, pZoom.y - zH * 0.5 + 5, zW, zH, 14);
      ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.16)';
      ctx.fill();
      drawRoundedRect(ctx, pZoom.x - zW * 0.5, pZoom.y - zH * 0.5, zW, zH, 14);
      ctx.fillStyle = dark ? '#0b1426' : '#162235';
      ctx.fill();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      drawRoundedRect(ctx, pZoom.x - zW * 0.5 + 2.5, pZoom.y - zH * 0.5 + 2.5, zW - 5, zH - 5, 11.5);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.save();
      drawRoundedRect(ctx, pZoom.x - zW * 0.5 + 2, pZoom.y - zH * 0.5 + 2, zW - 4, zH - 4, 12);
      ctx.clip();

      ctx.font = '700 11px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(
        st.model === 'thomson' ? 'Atom İçi (Thomson Modeli)' : (st.model === 'bohr' ? 'Atom İçi (Bohr Modeli)' : 'Atom İçi (Rutherford Modeli)'),
        pZoom.x,
        pZoom.y - zH * 0.5 + 20
      );

      const atomR = 88;
      if (st.model === 'thomson') {
        const pg = ctx.createRadialGradient(pZoom.x, pZoom.y + 8, 8, pZoom.x, pZoom.y + 8, atomR);
        pg.addColorStop(0, 'rgba(239, 68, 68, 0.55)');
        pg.addColorStop(1, 'rgba(239, 68, 68, 0.22)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(pZoom.x, pZoom.y + 8, atomR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        const ePts = [[-36, -24], [32, -30], [-18, 28], [44, 18], [4, -4], [-52, 8], [8, 48]];
        for (const [ex, ey] of ePts) {
          ctx.fillStyle = PALETTE.cyan;
          ctx.beginPath();
          ctx.arc(pZoom.x + ex, pZoom.y + 8 + ey, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(pZoom.x, pZoom.y + 8, atomR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        if (st.model === 'bohr') {
          for (const sr of [36, 62, 86]) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(pZoom.x, pZoom.y + 8, sr, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        const ng = ctx.createRadialGradient(pZoom.x - 3, pZoom.y + 5, 1, pZoom.x, pZoom.y + 8, 13);
        ng.addColorStop(0, '#fecaca');
        ng.addColorStop(0.5, '#ef4444');
        ng.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(pZoom.x, pZoom.y + 8, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 9px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`+${st.foilZ}`, pZoom.x, pZoom.y + 8);
      }

      const bSamples = [-72, -46, -24, -10, 10, 24, 46, 72];
      for (const bPx of bSamples) {
        const y0 = pZoom.y + 8 - bPx;
        const bFm = bPx * 1.1;
        const th = scatterAngleRad(st.model, bFm, d0);
        ctx.strokeStyle = Math.abs(th) > Math.PI * 0.5 ? PALETTE.red : PALETTE.amber;
        ctx.lineWidth = Math.abs(th) > Math.PI * 0.5 ? 2.1 : 1.4;
        ctx.beginPath();
        ctx.moveTo(pZoom.x - zW * 0.46, y0);
        if (st.model === 'thomson') {
          ctx.lineTo(pZoom.x + zW * 0.46, y0 - Math.sin(th) * 80);
        } else {
          const turnX = pZoom.x - Math.max(0, Math.cos(Math.PI - Math.abs(th)) * 22);
          ctx.quadraticCurveTo(
            turnX,
            y0,
            pZoom.x + Math.cos(th) * 145,
            pZoom.y + 8 - (bPx * 0.5 + Math.sin(th) * 145)
          );
        }
        ctx.stroke();
      }
      ctx.font = '600 9.5px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`En yakın yaklaşma d₀ = ${fmt(d0, 1)} fm`, pZoom.x, pZoom.y + zH * 0.5 - 16);
      ctx.restore();

      const pTop = lab.toScreen(-1.95, 3.38);
      const badgeMsg = st.model === 'thomson'
        ? 'Thomson Modeli: Sapma ≈ 0° (Geri saçılma yok!)'
        : `Rutherford (${foil.sym}): d₀ = ${fmt(d0, 1)} fm · Geri saçılma >90°`;
      drawBadge(ctx, pTop.x, pTop.y, badgeMsg, st.model === 'thomson' ? PALETTE.cyan : PALETTE.emerald, dark);

      ctx.restore();

      const foilList = ['29', '47', '79'];
      lab.registerScrubHandle(
        'rutherford_energy',
        -5.45,
        0.05,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.energyMeV;
          const next = clamp(Math.round((base - dyPx / 16) * 2) / 2, 2.0, 12.0);
          if (next !== st.energyMeV) {
            st.energyMeV = next;
            this?.onControlChange?.(st);
            st.syncUI?.();
          }
        },
        { radius: 24, color: PALETTE.amber, axis: 'y', hint: '↕ α Enerjisi (MeV)', getValue: () => st.energyMeV }
      );
      lab.registerScrubHandle(
        'rutherford_foil',
        -1.95,
        0.05,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : Math.max(0, foilList.indexOf(String(st.foilZ)));
          const nextZ = foilList[clamp(Math.round(base - dyPx / 32), 0, foilList.length - 1)];
          if (nextZ !== String(st.foilZ)) {
            st.foilZ = nextZ;
            this?.onControlChange?.(st);
            st.syncUI?.();
          }
        },
        { radius: 22, color: PALETTE.emerald, axis: 'y', hint: '↕ Hedef Levha (Cu/Ag/Au)', getValue: () => Math.max(0, foilList.indexOf(String(st.foilZ))) }
      );
    }
  }
];
