import * as studioArt from './studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı — Müfredat Genişletme Paketi (Bölüm 1: 9, 10 ve 11. Sınıflar — PRO STÜDYO)
 *  - FİZ.9.4.1-genlesme     : Isıl Genleşme ve Suyun +4 °C Anomalisi
 *  - FİZ.10.4.6-doppler     : Doppler Olayı: Ses ve Işıkta Frekans Kayması
 *  - FİZ.11.2.1-elektroskop : Elektriklenme Çeşitleri ve Elektroskop
 *  - FİZ.11.2.8-lorentz     : Yüklü Parçacığa Manyetik Kuvvet (Lorentz Sapması)
 *  - FİZ.11.2.2-zengin      : ★ Paralel Levhalar, Sığaç ve RC Devresi (Fen Lisesi)
 *  - FİZ.11.1.10-kepler     : ★ Kütle Çekim ve Kepler Yörüngeleri (Fen Lisesi)
 */
import { clamp, fmt } from '../core/math.js';
import { PALETTE } from '../core/canvas2d.js';
import { resolveKeplerBody, drawKeplerOrbiter, drawSimSprite } from './realistic_sprites.js';
import {
  drawArrowPx,
  drawAtmosphere,
  drawBrassPin,
  drawContactShadow,
  drawDigitalMeter,
  drawGlassSlab,
  drawMetalRect,
  drawShadedSphere,
  drawWoodBox,
  rgbaFromHex,
  rrect
} from './enrichment_helpers.js';
import { getStageLayout, drawStageHeader } from './grade9/g9_visual_kit.js';
import { resolveDopplerVehicle, drawDopplerEnvironment, drawDopplerVehicle } from './doppler_visuals.js';

// ---- Pro Stüdyo Ortak Görsel Yardımcıları ----
function drawStudioBackdrop(ctx, st, accent, isDark = true) {
  drawAtmosphere(
    ctx, st.x, st.y, st.w, st.h,
    isDark ? '#070e1c' : '#e8eef6',
    isDark ? '#0c1628' : '#dde6f2',
    isDark ? '#111d32' : '#d1ddeb',
    0.52
  );
  // İnce stüdyo mimari ızgarası + üst spot ışık hüzmesi
  ctx.save();
  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.06)' : 'rgba(15,23,42,0.05)';
  ctx.lineWidth = 1;
  for (let gx = st.x + 28; gx < st.x + st.w; gx += 36) {
    ctx.beginPath(); ctx.moveTo(gx, st.y + 44); ctx.lineTo(gx, st.y + st.h - 14); ctx.stroke();
  }
  for (let gy = st.y + 52; gy < st.y + st.h - 14; gy += 36) {
    ctx.beginPath(); ctx.moveTo(st.x + 12, gy); ctx.lineTo(st.x + st.w - 12, gy); ctx.stroke();
  }
  const spot = ctx.createRadialGradient(st.x + st.w * 0.42, st.y + 24, 10, st.x + st.w * 0.42, st.y + 24, st.w * 0.52);
  spot.addColorStop(0, rgbaFromHex(accent, isDark ? 0.15 : 0.08));
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(st.x, st.y, st.w, st.h * 0.65);
  ctx.restore();
}

function drawInstrumentBezel(ctx, x, y, w, h, accent = '#38bdf8', fill = '#06111e') {
  ctx.save();
  ctx.shadowColor = 'rgba(2, 6, 23, 0.46)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rrect(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  ctx.save();
  rrect(ctx, x, y, w, h, 10);
  ctx.strokeStyle = rgbaFromHex(accent, 0.48);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Inner recessed bevel & top hairline specular edge
  if (w > 18 && h > 18) {
    rrect(ctx, x + 2, y + 2, w - 4, h - 4, 8);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 1.2);
    ctx.lineTo(x + w - 12, y + 1.2);
    ctx.stroke();
  }
  // 4 machined slotted corner screws
  [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]].forEach(([bx, by]) => {
    const sg = ctx.createRadialGradient(bx - 0.8, by - 0.8, 0.3, bx, by, 2.8);
    sg.addColorStop(0, '#cbd5e1');
    sg.addColorStop(0.6, '#475569');
    sg.addColorStop(1, '#1e293b');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(bx, by, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.moveTo(bx - 1.5, by - 0.8); ctx.lineTo(bx + 1.5, by + 0.8); ctx.stroke();
  });
  ctx.restore();
}

function drawBadgePill(ctx, x, y, text, color = '#38bdf8', bg = 'rgba(15,23,42,0.86)') {
  ctx.save();
  ctx.font = '700 10px "JetBrains Mono", monospace';
  const tw = ctx.measureText(text).width;
  const pw = tw + 16;
  // Soft elevation shadow
  rrect(ctx, x - pw * 0.5, y - 8.5, pw, 20, 10);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.32)';
  ctx.fill();
  rrect(ctx, x - pw * 0.5, y - 10, pw, 20, 10);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = rgbaFromHex(color, 0.72);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  if (pw > 24) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - pw * 0.5 + 9, y - 8.9);
    ctx.lineTo(x + pw * 0.5 - 9, y - 8.9);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

// =============================================================================
// 1. 9. SINIF — FİZ.9.4.1-genlesme : Isıl Genleşme ve Suyun +4 °C Anomalisi
// =============================================================================
const METALS_EXP = {
  aluminyum: { name: 'Alüminyum', alpha: 23e-6, color: '#cbd5e1', accent: '#38bdf8' },
  pirinc:    { name: 'Pirinç',    alpha: 19e-6, color: '#eab308', accent: '#f59e0b' },
  celik:     { name: 'Çelik',     alpha: 12e-6, color: '#94a3b8', accent: '#60a5fa' },
  cam:       { name: 'Pyrex Cam', alpha: 3.3e-6, color: '#a5f3fc', accent: '#22d3ee' }
};

const GRAV_RING_MM = 50.00;
const GRAV_BALL0_MM = 49.94;

function waterDensityKgM3(T) {
  // Hexagonal ice Ih contracts when cooled below 0 °C (dρ/dT ≈ -0.14 kg/(m³·°C))
  if (T <= 0) return 916.7 - clamp(T, -20, 0) * 0.14;
  // Liquid water peaks at +4 °C (999.975 kg/m³ at 1 atm)
  const dT = T - 4;
  return clamp(999.975 - 0.0079 * dT * dT + 0.000062 * dT * dT * dT, 958, 999.975);
}

function gravesandeState(mat, T) {
  const dT = T - 20;
  const dBallMm = GRAV_BALL0_MM * (1 + mat.alpha * dT);
  const volFracPct = 3 * mat.alpha * dT * 100;
  const passes = dBallMm < GRAV_RING_MM;
  return { dBallMm, dRingMm: GRAV_RING_MM, clearanceMm: GRAV_RING_MM - dBallMm, volFracPct, passes };
}

function effectiveTargetT(state) {
  return state.mode === 'su'
    ? clamp(Number(state.targetT ?? 8), -6, 20)
    : Number(state.targetT ?? 120);
}

export const G9_EXPANSION_SIMS = [
  {
    code: 'FİZ.9.4.1-genlesme',
    outcomeCode: 'FİZ.9.4.1',
    supplementary: true,
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'Isıl Genleşme ve Suyun Yoğunluk Anomalisi',
    skill: 'FBAB8 • Deney Yapma ve Çıkarım',
    outcome: 'Katıların sıcaklıkla doğrusal/hacimsel genleşmesini ve suyun +4 °C yoğunluk anomalisini deney düzeneğiyle inceler.',
    context: 'Demiryolu rayları, köprü genleşme derzleri, Gravesande küre–halka düzeneği ve kışın göllerin üstten donması ısıl genleşme fiziğine dayanır.',
    steps: [
      'Tahmin Et: Aynı sıcaklık artışında alüminyum mu yoksa çelik çubuk mu daha fazla uzar? Soğuyan su neden hep dibe çökmez?',
      'Gözle: Çubuk dilatometresinde sıcaklığı artırıp ibre sapmasını izle; ardından Gravesande halkasına ve Su Anomalisi göl kesitine geç.',
      'Açıkla: Genleşme katsayısı farkının mühendislik tasarımlarındaki ve suyun +4 °C anomalisinin sucul yaşamdaki rolünü açıkla.'
    ],
    misconception: 'Tüm maddelerin soğudukça sürekli büzülüp yoğunluğunun arttığı sanılır; oysa su +4 °C’den 0 °C’ye soğurken genleşerek buz hâlinde yüzeyde yüzer.',
    boundary: 'Doğrusal genleşme küçük sıcaklık aralıklarında sabit α katsayısıyla modellenir; su yoğunluğu 1 atm basınçtaki deneysel eğriyi izler.',
    legend: [
      { color: PALETTE.orange, label: 'Isıtma / Genleşme' },
      { color: PALETTE.cyan, label: 'Soğutma / +4 °C Yoğun Su' },
      { color: PALETTE.amber, label: 'Mikrometre İbresi' }
    ],
    controls: [
      {
        id: 'mode',
        type: 'select',
        label: 'Deney Düzeneği',
        default: 'cubuk',
        options: [
          { value: 'cubuk', label: 'Çubuk Dilatometre (Doğrusal)' },
          { value: 'gravesande', label: 'Gravesande Küre ve Halka' },
          { value: 'su', label: 'Suyun +4 °C Anomalisi (Göl)' }
        ]
      },
      {
        id: 'material',
        type: 'select',
        label: 'Metal Türü',
        default: 'aluminyum',
        visibleWhen: st => st.mode !== 'su',
        options: Object.entries(METALS_EXP).map(([value, m]) => ({ value, label: m.name }))
      },
      { id: 'targetT', label: 'Hedef Sıcaklık', min: -6, max: 220, maxFor: st => st.mode === 'su' ? 20 : 220, step: 2, default: 120, unit: '°C' },
      { id: 'lengthM', label: 'İlk Uzunluk', min: 0.5, max: 2.0, step: 0.1, default: 1.0, unit: 'm', visibleWhen: st => st.mode === 'cubuk' }
    ],
    presets: [
      { label: 'Alüminyum Isıtma', values: { mode: 'cubuk', material: 'aluminyum', targetT: 180, lengthM: 1.5 } },
      { label: 'Gravesande Sıkışma', values: { mode: 'gravesande', material: 'pirinc', targetT: 160, lengthM: 1.0 } },
      { label: 'Donan Göl', values: { mode: 'su', material: 'aluminyum', targetT: -4, lengthM: 1.0 } }
    ],
    probe: {
      question: 'Kışın hava sıcaklığı −6 °C iken derin bir gölün en dibindeki su sıcaklığı yaklaşık kaç °C olur?',
      options: ['−6 °C', '0 °C', '+4 °C', '+10 °C'],
      correct: 2,
      explanation: 'Su en büyük yoğunluğa +4 °C’de ulaşır; bu yoğun su göl tabanına çökerken 0 °C’deki buz yüzeyde kalarak ısı yalıtımı sağlar.'
    },
    init(state) {
      state.animT = 0;
      state.targetT = effectiveTargetT(state);
      state.curT = state.targetT;
      const mat = METALS_EXP[state.material] || METALS_EXP.aluminyum;
      state.ballY = gravesandeState(mat, state.curT).passes ? 1.0 : 0.0;
    },
    onControlChange(state) {
      state.targetT = effectiveTargetT(state);
      state.curT = state.targetT;
      const mat = METALS_EXP[state.material] || METALS_EXP.aluminyum;
      state.ballY = gravesandeState(mat, state.curT).passes ? 1.0 : 0.0;
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      const target = effectiveTargetT(state);
      if (!Number.isFinite(state.curT)) state.curT = target;
      state.curT += (target - state.curT) * Math.min(1, dts * 3.4);

      const mat = METALS_EXP[state.material] || METALS_EXP.aluminyum;
      const goalY = gravesandeState(mat, state.curT).passes ? 1.0 : 0.0;
      state.ballY = (state.ballY ?? goalY) + (goalY - (state.ballY ?? goalY)) * Math.min(1, dts * 5.2);
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab);
      const t = state.animT || 0;
      const mat = METALS_EXP[state.material] || METALS_EXP.aluminyum;
      const T = Number.isFinite(state.curT)
        ? (state.mode === 'su' ? clamp(state.curT, -6, 20) : state.curT)
        : effectiveTargetT(state);
      const dT = T - 20;
      const L0 = Number(state.lengthM) || 1.0;
      const dLmm = L0 * mat.alpha * dT * 1000;
      const grav = gravesandeState(mat, T);

      ctx.save();
      drawStudioBackdrop(ctx, st, state.mode === 'su' ? '#38bdf8' : '#f97316', lab.isDark);
      drawStageHeader(ctx, st.header,
        state.mode === 'su' ? 'Suyun +4 °C Yoğunluk Anomalisi ve Kış Gölü Kesiti'
          : state.mode === 'gravesande' ? 'Gravesande Küre–Halka Hacimsel Genleşme Düzeneği'
          : 'Hassas Çubuk Dilatometresi (Doğrusal Genleşme)',
        { accent: state.mode === 'su' ? '#38bdf8' : '#f97316', badge: 'FİZ.9.4.1 · Pro Isı Tezgâhı', dark: lab.isDark });

      const benchY = st.y + st.h - 44;
      drawWoodBox(ctx, st.x + 16, benchY, st.w - 32, 30, { radius: 6 });

      if (state.mode === 'cubuk') {
        const clampX = st.x + 62;
        const rodY = benchY - 102;
        const baseW = Math.min(st.w * 0.42, 240);
        const visExtend = clamp(dLmm * 4.5, -14, 28);
        const rodW = baseW + visExtend;
        // Fit the complete assembly, keeping the feet on the bench and the readouts clear.
        ctx.save();
        const fit = clamp(Math.min((st.w - 60) / (baseW + 162), (st.h - 286) / 164), 1, 2.6);
        ctx.translate(fit > 1 ? st.x + st.w / 2 : clampX + baseW / 2 + 49, benchY);
        ctx.scale(fit, fit);
        ctx.translate(-clampX - baseW / 2 - 49, -benchY);

        // Çelik dilatometre taban rayı + kalibre milimetre cetveli
        drawContactShadow(ctx, clampX + baseW * 0.58, benchY, baseW * 0.72, 9);
        drawMetalRect(ctx, clampX - 32, benchY - 16, baseW + 162, 16, { radius: 4, base: '#334155' });
        ctx.strokeStyle = 'rgba(226,232,240,0.45)';
        ctx.lineWidth = 1;
        for (let k = 0; k <= 24; k++) {
          const rx = clampX + (k * baseW) / 24;
          ctx.beginPath();
          ctx.moveTo(rx, benchY - 16);
          ctx.lineTo(rx, benchY - (k % 4 === 0 ? 7 : 11));
          ctx.stroke();
        }

        // Sol sabit dökme demir mengene + pirinç sıkıştırma vidası
        drawMetalRect(ctx, clampX - 28, rodY - 30, 30, benchY - (rodY - 30) - 16, { radius: 4, base: '#475569' });
        drawMetalRect(ctx, clampX - 20, rodY - 42, 14, 14, { radius: 3, base: '#eab308' });
        drawBrassPin(ctx, clampX - 13, rodY + 12, 5.5);

        // Isıtma manifoldu + çok katmanlı mavi çekirdekli Bunsen alevleri veya kriyo soğutucu
        drawMetalRect(ctx, clampX + 18, benchY - 36, baseW - 36, 12, { radius: 4, base: '#1e293b' });
        for(const d of [.14,.86])studioArt.metal(ctx,clampX+baseW*d-5,benchY-25,10,25);
        if (T > 28) {
          const nFl = 7;
          for (let i = 0; i < nFl; i++) {
            const fx = clampX + 34 + (i * (baseW - 68)) / (nFl - 1);
            const flH = (12 + clamp((T - 28) / 7, 3, 28)) * (0.88 + 0.14 * Math.sin(t * 15 + i * 1.4));
            studioArt.burner(ctx,fx,benchY-36,Math.min(flH,benchY-rodY-68),t+i);
          }
        } else if (T < 15) {
          // Kriyo soğutma buharı
          for (let p = 0; p < 10; p++) {
            const prog = (t * 0.5 + p * 0.1) % 1;
            const px = clampX + 24 + ((p * 41) % Math.max(40, baseW - 48));
            const py = rodY + 26 + prog * 28;
            ctx.fillStyle = `rgba(125, 211, 252, ${(1 - prog) * 0.45})`;
            ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Genleşen metal çubuk + kızıl ısıl parıltı + titreşen atomik kafes
        drawMetalRect(ctx, clampX, rodY, rodW, 24, { radius: 4, base: mat.color });
        if (T > 60) {
          const glowA = clamp((T - 60) / 180, 0, 0.55);
          ctx.fillStyle = `rgba(249, 115, 22, ${glowA})`;
          rrect(ctx, clampX, rodY, rodW, 24, 4);
          ctx.fill();
        }
        // Üst yansıma şeridi
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(clampX + 4, rodY + 3, rodW - 8, 3.5);

        const vibAmp = clamp(0.7 + Math.max(0, T) / 46, 0.7, 4.2);
        for (let a = 0; a < 12; a++) {
          const ax = clampX + 14 + (a * (rodW - 28)) / 11 + Math.sin(t * 20 + a * 1.7) * vibAmp;
          const ay = rodY + 12 + Math.cos(t * 18 + a * 2.3) * vibAmp * 0.55;
          ctx.fillStyle = T > 90 ? '#fef08a' : '#e0f2fe';
          ctx.beginPath(); ctx.arc(ax, ay, 2.5, 0, Math.PI * 2); ctx.fill();
        }

        // Sağ hassas pirinç çerçeveli kadranlı mikrometre + itme mili (en az 14 px görünür boşluk)
        const dialX = clampX + baseW + 84;
        const dialY = rodY + 12;
        const dialR = 42;
        drawMetalRect(ctx, dialX - 6, dialY + dialR - 4, 12, benchY - (dialY + dialR - 4) - 16, { radius: 2, base: '#64748b' });
        // Çubuk ucunu kadrana bağlayan piston mili
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(clampX + rodW, dialY);
        ctx.lineTo(dialX - dialR + 4, dialY);
        ctx.stroke();

        // Kadran gövdesi
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#091526';
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(dialX, dialY, dialR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        // Kalibre ölçek: 0 mm üstte (-π/2), her 1 mm = 45° (π/4), -1 mm .. +6 mm
        const dialZeroAng = -Math.PI * 0.5;
        const angPerMm = Math.PI * 0.25;
        for (let step = -8; step <= 24; step++) {
          const mmVal = step * 0.25;
          const a = dialZeroAng + mmVal * angPerMm;
          const isMajor = step % 4 === 0;
          const isHalf = step % 2 === 0 && !isMajor;
          const inner = isMajor ? dialR - 9.5 : (isHalf ? dialR - 7 : dialR - 5);
          ctx.strokeStyle = isMajor ? '#e2e8f0' : '#64748b';
          ctx.lineWidth = isMajor ? 1.5 : 0.8;
          ctx.beginPath();
          ctx.moveTo(dialX + Math.cos(a) * inner, dialY + Math.sin(a) * inner);
          ctx.lineTo(dialX + Math.cos(a) * (dialR - 3), dialY + Math.sin(a) * (dialR - 3));
          ctx.stroke();
        }
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let m = -1; m <= 5; m++) {
          const a = dialZeroAng + m * angPerMm;
          const lr = dialR - 17;
          ctx.fillText(String(m), dialX + Math.cos(a) * lr, dialY + Math.sin(a) * lr);
        }
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 7.5px system-ui, sans-serif';
        ctx.fillText('mm', dialX, dialY + 13);
        const needleAng = dialZeroAng + clamp(dLmm * angPerMm, -Math.PI * 0.48, Math.PI * 1.48);
        ctx.strokeStyle = dLmm >= 0 ? '#f87171' : '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(dialX, dialY);
        ctx.lineTo(dialX + Math.cos(needleAng) * (dialR - 9), dialY + Math.sin(needleAng) * (dialR - 9));
        ctx.stroke();
        drawBrassPin(ctx, dialX, dialY, 4.5);
        // Cam parlama yayı
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(dialX, dialY, dialR - 6, -Math.PI * 0.8, -Math.PI * 0.35); ctx.stroke();
        ctx.restore();
      } else if (state.mode === 'gravesande') {
        const cx = st.x + st.w * 0.39;
        const ringY = benchY - 82;
        const ringR = 34;
        // Görsel eşik, fiziksel D_küre = D_halka (50.00 mm) sınırıyla birebir örtüşür
        const ballR = ringR * clamp(1.0 + (grav.dBallMm - grav.dRingMm) * 0.85, 0.88, 1.15);
        const passed = state.ballY ?? (grav.passes ? 1 : 0);
        const jamY = ringY - Math.sqrt(Math.max(0, ballR * ballR - (ringR * 0.82) ** 2)) - 2;
        const passY = ringY + 46;
        const ballY = jamY + passed * (passY - jamY);

        // Ağır dökme demir retort standı
        drawContactShadow(ctx, cx - 32, benchY, 72, 8);
        drawMetalRect(ctx, cx - 104, benchY - 12, 128, 12, { radius: 4, base: '#334155' });
        drawMetalRect(ctx, cx - 88, st.y + 68, 11, benchY - st.y - 80, { radius: 3, base: '#64748b' });
        drawMetalRect(ctx, cx - 92, ringY - 8, 20, 16, { radius: 3, base: '#1e293b' });
        drawBrassPin(ctx, cx - 82, ringY, 4);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(cx - 72, ringY); ctx.lineTo(cx - ringR, ringY); ctx.stroke();

        // Isıtma veya soğutma görsel kaynağı
        if (T > 40) {
          const flH = 12 + clamp((T - 40) / 10, 4, 24) * (0.9 + 0.12 * Math.sin(t * 14));
          const fg = ctx.createRadialGradient(cx + 58, ringY + 34, 2, cx + 58, ringY + 24, flH);
          fg.addColorStop(0, '#ffffff');
          fg.addColorStop(0.3, '#38bdf8');
          fg.addColorStop(0.7, 'rgba(249,115,22,0.85)');
          fg.addColorStop(1, 'rgba(239,68,68,0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.ellipse(cx + 58, ringY + 28, 8, flH, 0, 0, Math.PI * 2); ctx.fill();
        } else if (T < 10) {
          for (let p = 0; p < 6; p++) {
            const prog = (t * 0.45 + p * 0.16) % 1;
            const px = cx - 20 + ((p * 11) % 40);
            const py = ballY + 12 + prog * 24;
            ctx.fillStyle = `rgba(125, 211, 252, ${(1 - prog) * 0.42})`;
            ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Zincir askı
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(cx, st.y + 72); ctx.lineTo(cx, ballY - ballR); ctx.stroke();
        ctx.setLineDash([]);

        // Pirinç halka (arka yarı)
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.ellipse(cx, ringY, ringR, 11, 0, Math.PI, Math.PI * 2); ctx.stroke();

        // Isıtılmış veya soğuk metal küre
        if (T > 90) {
          const halo = ctx.createRadialGradient(cx, ballY, ballR * 0.4, cx, ballY, ballR * 1.7);
          halo.addColorStop(0, 'rgba(249,115,22,0.45)');
          halo.addColorStop(1, 'rgba(249,115,22,0)');
          ctx.fillStyle = halo;
          ctx.beginPath(); ctx.arc(cx, ballY, ballR * 1.7, 0, Math.PI * 2); ctx.fill();
        }
        drawShadedSphere(ctx, cx, ballY, ballR, T > 90 ? '#f97316' : mat.color);

        // Pirinç halka (ön yarı — 3B derinlik)
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.ellipse(cx, ringY, ringR, 11, 0, 0, Math.PI); ctx.stroke();

        drawBadgePill(ctx, cx, ringY + 62,
          grav.passes
            ? (dT < -0.5 ? 'GEÇİŞ SERBEST (Büzülmüş · D < Dₕ)' : 'GEÇİŞ SERBEST (D < Dₕ)')
            : 'HALKADA SIKIŞTI (Genleşmiş · D ≥ Dₕ)',
          grav.passes ? '#34d399' : '#fb923c');
      } else {
        // Kış Gölü Dioraması — Suyun +4 °C Yoğunluk Anomalisi
        const lakeX = st.x + 26;
        const lakeY = st.y + 60;
        const lakeW = st.w - 224;
        const lakeH = benchY - lakeY - 12;
        const airT = clamp(T, -6, 20);
        const skyH = lakeH * 0.24;
        const iceH = airT <= 0 ? clamp((-airT / 6) * 26 + 8, 8, 30) : 0;

        drawInstrumentBezel(ctx, lakeX, lakeY, lakeW, lakeH, '#38bdf8', '#061526');
        ctx.save();
        rrect(ctx, lakeX + 4, lakeY + 4, lakeW - 8, lakeH - 8, 7);
        ctx.clip();

        // Kış gökyüzü + dağ silüeti
        const skyG = ctx.createLinearGradient(0, lakeY, 0, lakeY + skyH);
        skyG.addColorStop(0, airT <= 0 ? '#0c1d36' : '#1d4ed8');
        skyG.addColorStop(1, airT <= 0 ? '#1e3a5f' : '#38bdf8');
        ctx.fillStyle = skyG;
        ctx.fillRect(lakeX, lakeY, lakeW, skyH);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.beginPath();
        ctx.moveTo(lakeX, lakeY + skyH);
        ctx.lineTo(lakeX + lakeW * 0.22, lakeY + skyH * 0.35);
        ctx.lineTo(lakeX + lakeW * 0.48, lakeY + skyH * 0.72);
        ctx.lineTo(lakeX + lakeW * 0.76, lakeY + skyH * 0.28);
        ctx.lineTo(lakeX + lakeW, lakeY + skyH);
        ctx.closePath(); ctx.fill();

        // Kar yağışı (T <= 0)
        if (airT <= 0) {
          ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
          for (let s = 0; s < 16; s++) {
            const sx = lakeX + ((s * 39 + t * 18) % lakeW);
            const sy = lakeY + ((s * 17 + t * 28) % skyH);
            ctx.beginPath(); ctx.arc(sx, sy, 1.8, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Su kolonu
        const waterTop = lakeY + skyH + iceH;
        const waterH = lakeY + lakeH - waterTop;
        const wg = ctx.createLinearGradient(0, waterTop, 0, lakeY + lakeH);
        wg.addColorStop(0, '#0ea5e9');
        wg.addColorStop(0.5, '#0369a1');
        wg.addColorStop(1, '#082f49');
        ctx.fillStyle = wg;
        ctx.fillRect(lakeX, waterTop, lakeW, waterH);
        studioArt.surface(ctx,'water',lakeX,waterTop,lakeW,waterH,.86);
      studioArt.metal(ctx,lakeX+6,waterTop,7,waterH);
        for(let j=0;j<32;j++)studioArt.metal(ctx,lakeX+13,waterTop+j*waterH/32,j%4?4:9,1);

        // Kristal buz tabakası
        if (iceH > 0) {
          const iceG = ctx.createLinearGradient(0, lakeY + skyH, 0, waterTop);
          iceG.addColorStop(0, '#f0f9ff');
          iceG.addColorStop(1, '#7dd3fc');
          ctx.fillStyle = iceG;
          ctx.fillRect(lakeX, lakeY + skyH, lakeW, iceH);
          ctx.fillStyle = '#0369a1';
          ctx.font = '700 10.5px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`Buz Tabakası (${fmt(airT, 1)} °C — Yalıtkan)`, lakeX + lakeW * 0.5, lakeY + skyH + iceH * 0.58);
        }

        // +4 °C güvenli tabanda yüzen balık silüetleri
        for (let f = 0; f < 3; f++) {
          const fx = lakeX + 24 + ((t * (22 + f * 7) + f * 95) % (lakeW - 48));
          const fy = lakeY + lakeH - 22 - f * 14 + Math.sin(t * 3 + f) * 3;
          studioArt.trout(ctx,fx,fy,t+f);
        }

        // Katman sıcaklık etiketleri
        const layers = airT < 0
          ? ['0 °C (Buz-su sınırı)', '+2 °C (Ara katman)', '+4 °C (En yoğun taban)']
          : Math.abs(airT - 4) < 0.25
            ? ['+4,0 °C (Yüzey — Maks. yoğunluk)', '+4,0 °C (Homojen karışım)', '+4,0 °C (Taban)']
            : airT < 4
              ? [`+${fmt(airT, 1)} °C (Yüzey — Daha seyrek)`, `+${fmt((airT + 4) * 0.5, 1)} °C (Ters katman)`, '+4,0 °C (En yoğun taban)']
              : [`+${fmt(airT, 1)} °C (Yüzey — Daha sıcak)`, `+${fmt((airT + 4) * 0.5, 1)} °C (Ara katman)`, '+4,0 °C (En yoğun taban)'];
        ctx.fillStyle = '#e0f2fe';
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        layers.forEach((lbl, idx) => {
          const ly = waterTop + 20 + idx * ((waterH - 38) / 2);
          ctx.fillText(lbl, lakeX + 12, ly);
        });
        ctx.restore();
      }

      // Sağ Pro Telemetri Kulesi
      const narrowExp = st.w < 430;
      const mW = narrowExp ? 114 : 158;
      const mH = narrowExp ? 38 : 44;
      const mStep = narrowExp ? 44 : 54;
      const mx = st.x + st.w - mW - (narrowExp ? 8 : 20);
      const my = st.y + (narrowExp ? 54 : 62);
      drawDigitalMeter(ctx, mx, my, mW, mH, { title: narrowExp ? 'SICAKLIK' : 'ANLIK SICAKLIK', value: `${fmt(T, 1)} °C`, accent: '#fb923c' });
      if (state.mode === 'su') {
        const rho = waterDensityKgM3(clamp(T, -6, 20));
        drawDigitalMeter(ctx, mx, my + mStep, mW, mH, { title: T <= 0 ? 'BUZ YOĞ.' : 'SU YOĞ.', value: `${fmt(rho, 2)} kg/m³`, accent: '#38bdf8' });
        drawDigitalMeter(ctx, mx, my + mStep * 2, mW, mH, { title: 'TABAN SUYU', value: '+4,0 °C (999,98)', accent: '#34d399' });
      } else if (state.mode === 'gravesande') {
        drawDigitalMeter(ctx, mx, my + mStep, mW, mH, { title: 'KÜRE ÇAPI (D)', value: `${fmt(grav.dBallMm, 3)} mm`, accent: grav.passes ? '#34d399' : '#fb923c' });
        drawDigitalMeter(ctx, mx, my + mStep * 2, mW, mH, { title: 'HACİM ARTIŞI', value: `${grav.volFracPct >= 0 ? '+' : ''}${fmt(grav.volFracPct, 3)} %`, accent: mat.accent });
      } else {
        drawDigitalMeter(ctx, mx, my + mStep, mW, mH, { title: narrowExp ? 'UZAMA ΔL' : 'UZAMA MİKTARI', value: `${fmt(dLmm, 3)} mm`, accent: '#34d399' });
        drawDigitalMeter(ctx, mx, my + mStep * 2, mW, mH, { title: narrowExp ? 'KATSAYI α' : 'GENLEŞME KATSAYISI', value: `${fmt(mat.alpha * 1e6, 1)}×10⁻⁶ /°C`, accent: mat.accent });
      }
      ctx.restore();
    },
    measure(state) {
      const mat = METALS_EXP[state.material] || METALS_EXP.aluminyum;
      const T = Number.isFinite(state.curT)
        ? (state.mode === 'su' ? clamp(state.curT, -6, 20) : state.curT)
        : effectiveTargetT(state);
      const L0 = Number(state.lengthM) || 1.0;
      const dLmm = L0 * mat.alpha * (T - 20) * 1000;
      const rho = waterDensityKgM3(clamp(T, -6, 20));
      const grav = gravesandeState(mat, T);
      if (state.mode === 'gravesande') {
        return {
          metrics: [
            { label: 'Sıcaklık (T)', value: fmt(T, 1), unit: '°C' },
            { label: 'Küre Çapı (D)', value: fmt(grav.dBallMm, 3), unit: 'mm' },
            { label: 'Halka İç Çapı', value: fmt(grav.dRingMm, 2), unit: 'mm' },
            { label: 'Durum', value: grav.passes ? 'Halkadan geçer' : 'Halkada sıkıştı', unit: '' }
          ],
          headers: ['Düzenek', 'T (°C)', 'D_küre (mm)', 'ΔV/V₀ (%)'],
          row: [state.mode, fmt(T, 1), fmt(grav.dBallMm, 3), fmt(grav.volFracPct, 3)],
          plot: {
            title: `Küre Çapı – Sıcaklık (${mat.name})`,
            xLabel: 'T (°C)',
            yLabel: 'D (mm)',
            xMin: -10,
            xMax: 220,
            yMin: 49.85,
            yMax: 50.25,
            color: grav.passes ? PALETTE.emerald : PALETTE.red,
            curveFn: x => GRAV_BALL0_MM * (1 + mat.alpha * (x - 20)),
            point: { x: T, y: grav.dBallMm }
          }
        };
      }
      return {
        metrics: [
          { label: 'Sıcaklık (T)', value: fmt(T, 1), unit: '°C' },
          { label: state.mode === 'su' ? (T <= 0 ? 'Buz Yoğunluğu' : 'Su Yoğunluğu') : 'Uzama (ΔL)', value: state.mode === 'su' ? fmt(rho, 2) : fmt(dLmm, 3), unit: state.mode === 'su' ? 'kg/m³' : 'mm' },
          { label: 'Ortam / Metal', value: state.mode === 'su' ? 'Su (+4 °C tepe)' : mat.name, unit: '' },
          { label: 'Durum', value: state.mode === 'su' ? (T < 0 ? 'Yüzey buzlu' : (T === 0 ? 'Donma sınırı' : 'Sıvı')) : (dLmm >= 0 ? 'Genleşme' : 'Büzülme'), unit: '' }
        ],
        headers: ['Düzenek', 'T (°C)', 'ΔL (mm)', 'ρ_su (kg/m³)'],
        row: [state.mode, fmt(T, 1), fmt(dLmm, 3), fmt(rho, 2)],
        plot: state.mode === 'su'
          ? {
              title: 'Suyun Sıcaklığa Bağlı Yoğunluğu',
              xLabel: 'T (°C)',
              yLabel: 'ρ (kg/m³)',
              xMin: -6,
              xMax: 20,
              yMin: 910,
              yMax: 1005,
              color: PALETTE.cyan,
              curveFn: x => waterDensityKgM3(x),
              point: { x: T, y: rho }
            }
          : {
              title: `Doğrusal Uzama — ${mat.name}`,
              xLabel: 'T (°C)',
              yLabel: 'ΔL (mm)',
              xMin: -10,
              xMax: 220,
              yMin: -2,
              yMax: 10,
              color: PALETTE.orange,
              curveFn: x => L0 * mat.alpha * (x - 20) * 1000,
              point: { x: T, y: dLmm }
            }
      };
    }
  }
];

// =============================================================================
// 2. 10. SINIF — FİZ.10.4.6-doppler : Doppler Olayı (PRO STÜDYO)
// =============================================================================
export const G10_EXPANSION_SIMS = [
  {
    code: 'FİZ.10.4.6-doppler',
    outcomeCode: 'FİZ.10.4.6',
    supplementary: true,
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Doppler Olayı',
    skill: 'FBAB9 • Modelleme ve Veri Yorumlama',
    outcome: 'Hareketli dalga kaynağında dalga cephelerinin sıkışma/seyrelmesini ve algılanan frekans değişimini açıklar.',
    context: 'Yaklaşan ambulans sireninin tizleşmesi, trafik radarının hız ölçümü ve uzak galaksilerin kızıla kayması Doppler olayının sonuçlarıdır.',
    steps: [
      'Tahmin Et: Siren çalan araç gözlemciye yaklaşırken duyulan ses neden tizleşir, uzaklaşırken neden kalınlaşır?',
      'Gözle: Kaynak hızını (v_k) artırarak dalga cephelerinin ön tarafta sıkışmasını ve arka tarafta açılmasını izle.',
      'Açıkla: Kaynak hızı dalga hızına eşitlendiğinde (Mach 1) oluşan şok dalgasını ve gözlemci osiloskobundaki frekans farkını yorumla.'
    ],
    misconception: 'Doppler olayında kaynağın kendi ürettiği frekansın değiştiği sanılır; oysa kaynağın frekansı sabittir, yalnızca gözlemcinin birim zamanda karşıladığı dalga sayısı değişir.',
    boundary: 'Ses hızı varsayılan olarak 340 m/s alınır (sürgüyle 250–400 m/s aralığında değiştirilebilir); ses üstü hızlarda (Mach ≥ 1) konik Mach şok dalgası oluşur.',
    legend: [
      { color: PALETTE.blue, label: 'Yaklaşan (Yüksek Frekans / Maviye Kayma)' },
      { color: PALETTE.red, label: 'Uzaklaşan (Düşük Frekans / Kızıla Kayma)' },
      { color: PALETTE.amber, label: 'Hareketli Kaynak' }
    ],
    controls: [
      {
        id: 'arac',
        label: 'Kaynak Aracı',
        type: 'select',
        default: 'auto',
        options: [
          { value: 'auto', label: 'Otomatik (Hıza Göre)' },
          { value: 'ambulans', label: '112 Ambulans' },
          { value: 'jet', label: 'Süpersonik Jet' }
        ]
      },
      { id: 'vSource', label: 'Kaynak Hızı', min: 0, max: 400, step: 10, default: 120, unit: 'm/s' },
      { id: 'f0', label: 'Kaynak Frekansı', min: 200, max: 1000, step: 20, default: 440, unit: 'Hz' },
      { id: 'vWave', label: 'Dalga Hızı', min: 250, max: 400, step: 10, default: 340, unit: 'm/s' }
    ],
    presets: [
      { label: 'Durgun Kaynak', values: { arac: 'ambulans', vSource: 0, f0: 440, vWave: 340 } },
      { label: '112 Ambulans', values: { arac: 'ambulans', vSource: 120, f0: 600, vWave: 340 } },
      { label: 'Ses Duvarı (Jet)', values: { arac: 'jet', vSource: 340, f0: 500, vWave: 340 } }
    ],
    probe: {
      question: 'Sabit 340 m/s ses hızında 68 m/s hızla durgun gözlemciye yaklaşan 400 Hz’lik kaynağın algılanan frekansı kaç Hz olur?',
      options: ['320 Hz', '400 Hz', '500 Hz', '600 Hz'],
      correct: 2,
      explanation: 'Kaynak gözlemciye yaklaşırken dalga boyu %20 kısalır ve gözlemcinin algıladığı frekans 400 × 340 / (340 − 68) = 500 Hz olur.'
    },
    init(state) {
      state.animT = 0;
      state.srcX = 0.28;
      state.emitTimer = 0;
      state.waves = [];
      const vw = Number(state.vWave) || 340;
      const vs = Number(state.vSource) || 0;
      const f0 = Number(state.f0) || 440;
      const mach = vs / vw;
      const vNorm = 0.22;
      const periodVis = clamp(0.24 * (440 / f0), 0.11, 0.36);
      for (let i = 10; i >= 1; i--) {
        const age = i * periodVis;
        state.waves.push({ x: state.srcX - mach * vNorm * age, r: vNorm * age });
      }
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      const vw = Number(state.vWave) || 340;
      const vs = Number(state.vSource) || 0;
      const f0 = Number(state.f0) || 440;
      const mach = vs / vw;
      const vNorm = 0.22;
      const periodVis = clamp(0.24 * (440 / f0), 0.11, 0.36);
      state.srcX = (state.srcX ?? 0.28) + mach * vNorm * dts;
      if (state.srcX > 0.88) {
        state.srcX = 0.14;
        state.waves = [];
        for (let i = 7; i >= 1; i--) {
          const age = i * periodVis;
          state.waves.push({ x: state.srcX - mach * vNorm * age, r: vNorm * age });
        }
      }
      if (!Array.isArray(state.waves)) state.waves = [];
      state.emitTimer = (state.emitTimer || 0) - dts;
      if (state.emitTimer <= 0) {
        state.waves.push({ x: state.srcX, r: 0 });
        state.emitTimer = periodVis;
        if (state.waves.length > 32) state.waves.shift();
      }
      for (const w of state.waves) w.r += vNorm * dts;
      state.waves = state.waves.filter((w) => w.r < 1.15);
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab);
      const t = state.animT || 0;
      const vw = Number(state.vWave) || 340;
      const vs = Number(state.vSource) || 0;
      const f0 = Number(state.f0) || 440;
      const mach = vs / vw;
      const isSupersonic = mach >= 1.0;
      const fApp = vs < vw ? f0 * vw / (vw - vs) : f0 * 4;
      const fRec = f0 * vw / (vw + vs);
      const lamRec = (vw + vs) / f0;
      const lamApp = vs < vw ? (vw - vs) / f0 : 0;

      ctx.save();
      drawStudioBackdrop(ctx, st, isSupersonic ? '#ef4444' : '#38bdf8', true);
      drawStageHeader(ctx, st.header,
        'Akustik Doppler Dalga Odası',
        { accent: isSupersonic ? '#ef4444' : '#38bdf8', badge: `FİZ.10.4.6 · Mach ${fmt(mach, 2)}`, dark: true });

      const arenaX = st.x + 18;
      const arenaY = st.y + 52;
      const arenaW = st.w - 36;
      const arenaH = st.h - 170;
      drawInstrumentBezel(ctx, arenaX, arenaY, arenaW, arenaH, isSupersonic ? '#f87171' : '#38bdf8', '#040b17');

      ctx.save();
      rrect(ctx, arenaX + 3, arenaY + 3, arenaW - 6, arenaH - 6, 8);
      ctx.clip();

      const cy = arenaY + arenaH * 0.48;
      const sx = arenaX + (state.srcX ?? 0.36) * arenaW;
      const vehicleKind = resolveDopplerVehicle(state.arac, vs);

      // Ultra gerçekçi otoyol (ambulans) veya yüksek irtifa atmosfer (jet) sahnesi
      drawDopplerEnvironment(ctx, arenaX, arenaY, arenaW, arenaH, cy, vehicleKind, isSupersonic, true, t);

      // Yatay akustik eksen
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(arenaX + 12, cy); ctx.lineTo(arenaX + arenaW - 12, cy); ctx.stroke();
      ctx.setLineDash([]);

      // Basınç sıkışma (ön) / seyrelme (arka) ışık halesi
      if (vs > 15) {
        const frontGlow = ctx.createRadialGradient(sx + 20, cy, 4, sx + 26, cy, 74);
        frontGlow.addColorStop(0, isSupersonic ? 'rgba(251,191,36,0.28)' : 'rgba(56,189,248,0.24)');
        frontGlow.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = frontGlow;
        ctx.beginPath(); ctx.arc(sx + 22, cy, 74, 0, Math.PI * 2); ctx.fill();

        const rearGlow = ctx.createRadialGradient(sx - 28, cy, 4, sx - 36, cy, 82);
        rearGlow.addColorStop(0, 'rgba(248,113,113,0.16)');
        rearGlow.addColorStop(1, 'rgba(248,113,113,0)');
        ctx.fillStyle = rearGlow;
        ctx.beginPath(); ctx.arc(sx - 34, cy, 82, 0, Math.PI * 2); ctx.fill();
      }

      const waves = Array.isArray(state.waves) && state.waves.length
        ? state.waves
        : Array.from({ length: 9 }, (_, i) => ({ x: clamp((state.srcX ?? 0.42) - i * 0.045 * mach, 0.06, 0.9), r: (i + 1) * 0.055 }));

      // Çift katmanlı parıltılı Doppler dalga cepheleri (Kızıla → Camgöbeği → Maviye)
      for (const w of waves) {
        const wx = arenaX + w.x * arenaW;
        const wr = Math.max(2, w.r * arenaW);
        const alpha = clamp(1 - w.r * 1.05, 0.08, 0.92);
        const wg = ctx.createLinearGradient(wx - wr, cy, wx + wr, cy);
        wg.addColorStop(0, `rgba(248, 113, 113, ${alpha})`);
        wg.addColorStop(0.46, `rgba(56, 189, 248, ${alpha * 0.78})`);
        wg.addColorStop(1, `rgba(96, 165, 250, ${alpha})`);
        ctx.strokeStyle = wg;
        ctx.lineWidth = 5.0;
        ctx.globalAlpha = 0.22;
        ctx.beginPath(); ctx.arc(wx, cy, wr, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(wx, cy, wr, 0, Math.PI * 2); ctx.stroke();
      }

      // Ses üstü Prandtl-Glauert yoğunlaşma konisi + Mach şok cephesi + açı yayı
      if (isSupersonic) {
        const halfAng = Math.asin(clamp(1 / mach, 0.18, 1));
        const coneLen = arenaW * 0.78;
        const xTip = sx + 16;
        const xEnd = xTip - Math.cos(halfAng) * coneLen;
        const yTop = cy - Math.sin(halfAng) * coneLen;
        const yBot = cy + Math.sin(halfAng) * coneLen;

        const coneGrad = ctx.createLinearGradient(xTip, cy, xEnd, cy);
        coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.26)');
        coneGrad.addColorStop(0.35, 'rgba(248, 113, 113, 0.14)');
        coneGrad.addColorStop(1, 'rgba(239, 68, 68, 0.0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(xEnd, yTop); ctx.lineTo(xTip, cy); ctx.lineTo(xEnd, yBot); ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 14;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(xEnd, yTop); ctx.lineTo(xTip, cy); ctx.lineTo(xEnd, yBot);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();

        const arcR = 46;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(xTip, cy, arcR, Math.PI - halfAng, Math.PI);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`μ = ${fmt((halfAng * 180) / Math.PI, 1)}°`, xTip - arcR - 6, cy - 10);
      }

      // Canlı dalga boyu karşılaştırma ayraçları (λ_arka vs λ_ön)
      const bracketY = arenaY + arenaH - 20;
      const drawWavelengthBracket = (x1, x2, col, lbl) => {
        if (x2 - x1 < 18) return;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x1, bracketY - 5); ctx.lineTo(x1, bracketY + 5);
        ctx.moveTo(x1, bracketY); ctx.lineTo(x2, bracketY);
        ctx.moveTo(x2, bracketY - 5); ctx.lineTo(x2, bracketY + 5);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        const half = ctx.measureText(lbl).width * .5 + 5;
        const center = (x1 + x2) / 2;
        const labelX = center < sx
          ? clamp(center, arenaX + half, sx - half)
          : clamp(center, sx + half, arenaX + arenaW - half);
        ctx.fillText(lbl, labelX, bracketY - 7);
      };
      const visStep = clamp(0.24 * (440 / f0), 0.11, 0.36) * 0.22 * arenaW;
      const rearSpan = clamp(visStep * (1 + mach), 26, Math.max(28, sx - arenaX - 68));
      if (sx - arenaX > 95) {
        drawWavelengthBracket(sx - 24 - rearSpan, sx - 24, '#fca5a5', `λ_arka = ${fmt(lamRec, 2)} m`);
      }
      if (!isSupersonic && arenaX + arenaW - sx > 95) {
        const frontSpan = clamp(visStep * Math.max(0.22, 1 - mach), 20, Math.max(22, arenaX + arenaW - sx - 68));
        drawWavelengthBracket(sx + 24, sx + 24 + frontSpan, '#93c5fd', `λ_ön = ${fmt(lamApp, 2)} m`);
      }

      // Sol ve Sağ Stüdyo Kondenser Mikrofonları + dalga algılama nabzı
      const drawStudioMic = (mx, col, label, sub, side) => {
        const hitPulse = waves.some((w) => Math.abs(Math.abs(arenaX + w.x * arenaW - mx) - w.r * arenaW) < 7);
        if (hitPulse) {
          ctx.strokeStyle = rgbaFromHex(col, 0.55);
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(mx, cy, 18, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = rgbaFromHex(col, 0.22);
          ctx.beginPath(); ctx.arc(mx, cy, 26, 0, Math.PI * 2); ctx.stroke();
        }
        const baseY = arenaY + arenaH - 10;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(mx, cy + 14); ctx.lineTo(mx, baseY - 6); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(mx - 12, baseY); ctx.lineTo(mx, baseY - 8); ctx.lineTo(mx + 12, baseY);
        ctx.stroke();
        studioArt.microphone(ctx,mx,cy,col);
        const bx = side === 'left' ? arenaX + 10 : arenaX + arenaW - 118;
        const by = arenaY + 10;
        rrect(ctx, bx, by, 108, 32, 7);
        ctx.fillStyle = 'rgba(6, 15, 30, 0.84)';
        ctx.fill();
        ctx.strokeStyle = rgbaFromHex(col, 0.55);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = '700 9.5px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(label, bx + 8, by + 13);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(sub, bx + 8, by + 26);
      };
      drawStudioMic(arenaX + 34, '#f87171', 'Arka Gözlemci', `${fmt(fRec, 0)} Hz`, 'left');
      drawStudioMic(arenaX + arenaW - 34, '#60a5fa', 'Ön Gözlemci', isSupersonic ? 'ŞOK!' : `${fmt(fApp, 0)} Hz`, 'right');

      // Ultra gerçekçi 112 Ambulans veya Süpersonik Savaş Uçağı görseli + canlı efektler
      if(vehicleKind==='ambulans')studioArt.pool(ctx,sx,cy+16,47,4,'#061225',.79);
      drawDopplerVehicle(ctx, sx, cy, vehicleKind, mach, vs, t);
      const noseOff = vehicleKind === 'ambulans' ? 58 : 70;
      if (vs > 0) drawArrowPx(ctx, sx + noseOff, cy, sx + noseOff + clamp(vs * 0.11, 16, 48), cy, '#fbbf24', 2.4);
      ctx.restore();

      // Alt ikiz canlı dalga osiloskobu (üst başlık şeridi dalga çizgisiyle çakışmaz)
      const oscY = arenaY + arenaH + 8;
      const oscH = 54;
      const halfW = (arenaW - 10) * 0.5;
      const drawMiniWave = (ox, col, freqScale, title, isShock = false) => {
        rrect(ctx, ox, oscY, halfW, oscH, 8);
        ctx.fillStyle = '#05101f';
        ctx.fill();
        ctx.strokeStyle = rgbaFromHex(col, 0.48);
        ctx.lineWidth = 1.15;
        ctx.stroke();

        ctx.fillStyle = rgbaFromHex(col, 0.12);
        ctx.fillRect(ox + 1, oscY + 1, halfW - 2, 16);
        ctx.fillStyle = col;
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(title, ox + 8, oscY + 12);

        const waveMidY = oscY + 35;
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ox + 6, waveMidY); ctx.lineTo(ox + halfW - 6, waveMidY); ctx.stroke();

        ctx.save();
        ctx.strokeStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 6;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        const padX = 8;
        const wSpan = halfW - padX * 2;
        for (let i = 0; i <= 84; i++) {
          const u = i / 84;
          let y;
          if (isShock) {
            const p = ((u * 3 - t * 1.4) % 1 + 1) % 1;
            const spike = Math.exp(-Math.pow((p - 0.5) * 18, 2)) * 13 * Math.cos((p - 0.5) * 32);
            y = waveMidY - spike;
          } else {
            y = waveMidY + Math.sin(u * Math.PI * 2 * freqScale - t * 9) * 11.5;
          }
          if (i === 0) ctx.moveTo(ox + padX + u * wSpan, y);
          else ctx.lineTo(ox + padX + u * wSpan, y);
        }
        ctx.stroke();
        ctx.restore();
      };
      drawMiniWave(arenaX, '#f87171', clamp(2.6 * (fRec / f0), 1.1, 4.5), `UZAKLAŞAN OSİLOSKOP · ${fmt(fRec, 0)} Hz`, false);
      drawMiniWave(arenaX + halfW + 10, '#60a5fa', clamp(2.6 * (fApp / f0), 2.5, 11), isSupersonic ? 'YAKLAŞAN · ŞOK DARBESİ (MACH ≥ 1)' : `YAKLAŞAN OSİLOSKOP · ${fmt(fApp, 0)} Hz`, isSupersonic);

      // Alt telemetri şeridi
      const my = oscY + oscH + 6;
      const mw = (st.w - 48) / 3;
      drawDigitalMeter(ctx, st.x + 18, my, mw, 40, { title: 'UZAKLAŞAN FREKANS', value: `${fmt(fRec, 1)} Hz`, accent: '#f87171' });
      drawDigitalMeter(ctx, st.x + 24 + mw, my, mw, 40, { title: 'KAYNAK FREKANSI', value: `${fmt(f0, 0)} Hz`, accent: '#fbbf24' });
      drawDigitalMeter(ctx, st.x + 30 + mw * 2, my, mw, 40, { title: 'YAKLAŞAN FREKANS', value: !isSupersonic ? `${fmt(fApp, 1)} Hz` : 'ŞOK DALGASI', accent: '#38bdf8' });
      ctx.restore();
    },
    measure(state) {
      const vw = Number(state.vWave) || 340;
      const vs = Number(state.vSource) || 0;
      const f0 = Number(state.f0) || 440;
      const mach = vs / vw;
      const fApp = vs < vw ? f0 * vw / (vw - vs) : f0 * 4;
      const fRec = f0 * vw / (vw + vs);
      return {
        metrics: [
          { label: 'Yaklaşan Frekans', value: vs < vw ? fmt(fApp, 1) : 'Şok', unit: vs < vw ? 'Hz' : '' },
          { label: 'Uzaklaşan Frekans', value: fmt(fRec, 1), unit: 'Hz' },
          { label: 'Mach Sayısı', value: fmt(mach, 2), unit: '' },
          { label: 'Dalga Boyu (Ön)', value: vs < vw ? fmt((vw - vs) / f0, 3) : '0.000', unit: 'm' }
        ],
        headers: ['v_k (m/s)', 'f₀ (Hz)', 'f_yak (Hz)', 'f_uzak (Hz)'],
        row: [fmt(vs, 0), fmt(f0, 0), vs < vw ? fmt(fApp, 1) : 'Şok', fmt(fRec, 1)],
        plot: {
          title: 'Kaynak Hızına Göre Yaklaşan Frekans',
          xLabel: 'v_k (m/s)',
          yLabel: 'f_gözlem (Hz)',
          xMin: 0,
          xMax: 400,
          yMin: 0,
          yMax: Math.ceil(f0 * 4.2),
          color: PALETTE.blue,
          curveFn: x => (x < vw ? Math.min(f0 * 4, (f0 * vw) / (vw - x)) : f0 * 4),
          point: { x: vs, y: vs < vw ? Math.min(f0 * 4, fApp) : f0 * 4 }
        }
      };
    }
  }
];

// =============================================================================
// 3. 11. SINIF — 4 YENİ SİMÜLASYON (PRO STÜDYO)
// =============================================================================
const LORENTZ_PARTICLES = {
  proton:   { name: 'Proton (p⁺)',       q: +1, m: 1.0,              color: '#ef4444' },
  electron: { name: 'Elektron (e⁻)',     q: -1, m: 1 / 1836.152673,  color: '#38bdf8' },
  alpha:    { name: 'Alfa (He²⁺)',       q: +2, m: 4.0,              color: '#f59e0b' },
  deuteron: { name: 'Döteryum (²H⁺)',    q: +1, m: 2.0,              color: '#34d399' }
};

const DIELECTRICS = {
  hava:    { name: 'Hava',    k: 1.0,  color: 'rgba(148,163,184,0.16)' },
  kagit:   { name: 'Kâğıt',   k: 3.5,  color: 'rgba(253,224,71,0.30)' },
  cam:     { name: 'Cam',     k: 6.0,  color: 'rgba(56,189,248,0.30)' },
  seramik: { name: 'Seramik', k: 12.0, color: 'rgba(167,139,250,0.36)' }
};

export const G11_EXPANSION_SIMS = [
  // 3A. FİZ.11.2.1-elektroskop
  {
    code: 'FİZ.11.2.1-elektroskop',
    outcomeCode: 'FİZ.11.2.1',
    supplementary: true,
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Elektriklenme Çeşitleri ve Elektroskop',
    skill: 'FBAB8 • Deney Yapma ve Çıkarım',
    outcome: 'Sürtünme, dokunma ve etki ile elektriklenmeyi ve elektroskop yapraklarının hareketini yük dağılımıyla açıklar.',
    context: 'Elektroskop, bir cismin yüklü olup olmadığını ve yük işaretini altın yapraklar arasındaki elektriksel itme kuvvetiyle gösterir.',
    steps: [
      'Tahmin Et: Nötr elektroskoba negatif yüklü çubuk dokundurulmadan yaklaştırılırsa yapraklar hangi yükle yüklenir?',
      'Gözle: Çubuk mesafesini azaltıp yaprak açısını ve elektron hareketini izle; ardından dokunma ve topraklama seçeneklerini dene.',
      'Açıkla: Etki ile elektriklenmede topraklama bağlantısı kesildiğinde elektroskobun neden çubuğa zıt işaretli yüklendiğini açıkla.'
    ],
    misconception: 'Etki ile elektriklenmede pozitif yüklerin (protonların) hareket ettiği sanılır; oysa katı iletkenlerde yalnızca serbest elektronlar hareket eder.',
    boundary: 'Yaprak açıklığı küçük–orta açılarda elektrostatik itme ile ağırlık dengesinin sönümlü salınımı olarak modellenir.',
    legend: [
      { color: PALETTE.red, label: 'Pozitif Yük (+)' },
      { color: PALETTE.cyan, label: 'Hareketli Elektron (−)' },
      { color: PALETTE.amber, label: 'Altın Yapraklar' }
    ],
    controls: [
      {
        id: 'chargeMode',
        type: 'select',
        label: 'Elektriklenme Yöntemi',
        default: 'etki',
        options: [
          { value: 'etki', label: 'Etki (İndüksiyon) ile' },
          { value: 'dokunma', label: 'Dokunma (Yük Paylaşımı)' },
          { value: 'toprak', label: 'Etki + Topraklama' }
        ]
      },
      { id: 'rodCharge', label: 'Çubuk Yükü', min: -10, max: 10, step: 1, default: -8, unit: 'nC' },
      { id: 'distance', label: 'Çubuk Uzaklığı', min: 2, max: 20, step: 1, default: 6, unit: 'cm' }
    ],
    presets: [
      { label: 'Negatif Yaklaştırma', values: { chargeMode: 'etki', rodCharge: -8, distance: 5 } },
      { label: 'Pozitif Dokunma', values: { chargeMode: 'dokunma', rodCharge: 8, distance: 2 } },
      { label: 'Topraklı İndüksiyon', values: { chargeMode: 'toprak', rodCharge: -9, distance: 4 } }
    ],
    probe: {
      question: 'Nötr bir elektroskobun topuzuna eksi yüklü ebonit çubuk yaklaştırıldığında yaprakların açılma nedeni nedir?',
      options: [
        'Topuzdaki pozitif protonların yapraklara doğru inmesi',
        'Topuzdaki serbest elektronların yapraklara itilmesi',
        'Havadaki serbest iyonların elektroskop yapraklarını çekmesi',
        'Yüklü topuzun yapraklar çevresinde manyetik alan kurması'
      ],
      correct: 1,
      explanation: 'Eksi yüklü çubuk, topuzdaki serbest elektronları yapraklara doğru iter; aynı işaretli yüklenen yapraklar birbirini iterek açılır.'
    },
    leafState(state) {
      const q = Number(state.rodCharge) || 0;
      const d = Math.max(2, Number(state.distance) || 6);
      const prox = clamp(4.5 / d, 0.12, 1.0);
      if (state.chargeMode === 'dokunma') {
        const qLeaf = q * 0.5;
        return { qKnob: q * 0.5, qLeaf, angleDeg: clamp(Math.abs(qLeaf) * 9.5, 2, 54) };
      }
      if (state.chargeMode === 'toprak') {
        const qKnob = -q * prox * 0.85;
        return { qKnob, qLeaf: 0, angleDeg: 2 };
      }
      const induced = q * prox * 0.78;
      return { qKnob: -induced, qLeaf: induced, angleDeg: clamp(Math.abs(induced) * 8.2, 2, 52) };
    },
    init(state) {
      state.animT = 0;
      state.leafAngle = 10;
      state.leafVel = 0;
    },
    onControlChange(state) {
      state.leafAngle = this.leafState(state).angleDeg;
      state.leafVel = 0;
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      const target = this.leafState(state).angleDeg;
      if (!Number.isFinite(state.leafAngle)) state.leafAngle = target;
      const acc = (target - state.leafAngle) * 32 - (state.leafVel || 0) * 6.5;
      state.leafVel = (state.leafVel || 0) + acc * dts;
      state.leafAngle = clamp(state.leafAngle + state.leafVel * dts, 1, 60);
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab);
      const t = state.animT || 0;
      const ls = this.leafState(state);
      const angRad = ((Number.isFinite(state.leafAngle) ? state.leafAngle : ls.angleDeg) * Math.PI) / 180;
      const q = Number(state.rodCharge) || 0;
      const d = Number(state.distance) || 6;

      ctx.save();
      drawStudioBackdrop(ctx, st, q < 0 ? '#38bdf8' : '#ef4444', lab.isDark);
      drawStageHeader(ctx, st.header,
        'Altın Yapraklı Pirinç Elektroskop Laboratuvarı',
        { accent: q < 0 ? '#38bdf8' : '#ef4444', badge: 'FİZ.11.2.1 · Elektrostatik', dark: lab.isDark });

      const benchY = st.y + st.h - 42;
      drawWoodBox(ctx, st.x + 16, benchY, st.w - 32, 28, { radius: 6 });

      const cx = st.x + st.w * 0.41;
      ctx.save();
      const magnification = clamp(Math.min((st.h - 122) / 258, st.w / 635), 1, 2.1);
      ctx.translate(cx, benchY);
      ctx.scale(magnification, magnification);
      ctx.translate(-cx, -benchY);
      const jarR = Math.min(st.h * 0.27, 86);
      const jarY = benchY - jarR - 18;
      const knobY = jarY - jarR - 34;

      // Kaide + cam borosilikat fanus + arka derece açıölçer yayı
      drawContactShadow(ctx, cx, benchY, jarR * 0.95, 9);
      drawMetalRect(ctx, cx - jarR * 0.80, benchY - 18, jarR * 1.60, 18, { radius: 5, base: '#334155' });
      drawBrassPin(ctx, cx - jarR * 0.62, benchY - 9, 3.5);
      drawBrassPin(ctx, cx + jarR * 0.62, benchY - 9, 3.5);

      const glassG = ctx.createRadialGradient(cx - jarR * 0.3, jarY - jarR * 0.3, 8, cx, jarY, jarR);
      glassG.addColorStop(0, 'rgba(224, 242, 254, 0.20)');
      glassG.addColorStop(0.75, 'rgba(56, 189, 248, 0.08)');
      glassG.addColorStop(1, 'rgba(15, 23, 42, 0.28)');
      ctx.fillStyle = glassG;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(cx, jarY, jarR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Fanus içi kazınmış açıölçer yayı (0°–60°)
      const pivotY = jarY - 14;
      const leafLen = jarR * 0.72;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, pivotY, leafLen + 6, Math.PI * 0.5 - 1.05, Math.PI * 0.5 + 1.05);
      ctx.stroke();
      for (let deg = -60; deg <= 60; deg += 15) {
        const a = Math.PI * 0.5 + (deg * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (leafLen + 2), pivotY + Math.sin(a) * (leafLen + 2));
        ctx.lineTo(cx + Math.cos(a) * (leafLen + 9), pivotY + Math.sin(a) * (leafLen + 9));
        ctx.stroke();
      }

      // Yalıtkan ebonit tıpa + pirinç mil + üst pirinç topuz
      drawMetalRect(ctx, cx - 14, jarY - jarR - 6, 28, 16, { radius: 3, base: '#1e293b' });
      const stemG = ctx.createLinearGradient(cx - 4, 0, cx + 4, 0);
      stemG.addColorStop(0, '#854d0e'); stemG.addColorStop(0.5, '#fef08a'); stemG.addColorStop(1, '#713f12');
      ctx.fillStyle = stemG;
      ctx.fillRect(cx - 3.5, knobY + 12, 7, pivotY - knobY - 12);
      drawShadedSphere(ctx, cx, knobY, 19, '#eab308');

      // Parlak altın yapraklar + menteşe pimi
      ctx.save();
      ctx.shadowColor = 'rgba(250, 204, 21, 0.45)';
      ctx.shadowBlur = 8;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      [-1, 1].forEach(sgn => {
        ctx.beginPath();
        ctx.moveTo(cx, pivotY);
        ctx.lineTo(cx + sgn * Math.sin(angRad) * leafLen, pivotY + Math.cos(angRad) * leafLen);
        ctx.stroke();
      });
      ctx.restore();
      drawBrassPin(ctx, cx, pivotY, 4);

      // Cam üstünde kavisli parlama şeridi
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, jarY, jarR - 7, -Math.PI * 0.78, -Math.PI * 0.42); ctx.stroke();

      // Yük işaretleri + hareketli elektron akışı
      const drawSign = (x, y, val) => {
        if (Math.abs(val) < 0.6) return;
        ctx.save();
        ctx.fillStyle = val > 0 ? '#b91c1c' : '#0369a1';
        ctx.beginPath();
        ctx.arc(x, y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(val > 0 ? '+' : '−', x, y + 0.5);
        ctx.restore();
      };
      drawSign(cx - 8, knobY - 2, ls.qKnob);
      drawSign(cx + 8, knobY - 2, ls.qKnob);
      drawSign(cx - Math.sin(angRad) * leafLen - 11, pivotY + Math.cos(angRad) * leafLen, ls.qLeaf);
      drawSign(cx + Math.sin(angRad) * leafLen + 11, pivotY + Math.cos(angRad) * leafLen, ls.qLeaf);

      // Yüklü çubuk + korona parıltısı + dokunma kıvılcımı
      const rodGap = state.chargeMode === 'dokunma' ? 19 : 26 + d * 4.0;
      const rodEndX = cx - rodGap;
      if (Math.abs(q) > 0) {
        const aura = ctx.createRadialGradient(rodEndX, knobY, 2, rodEndX, knobY, 28);
        aura.addColorStop(0, q < 0 ? 'rgba(56,189,248,0.45)' : 'rgba(248,113,113,0.45)');
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(rodEndX, knobY, 28, 0, Math.PI * 2); ctx.fill();
      }
      const rodDrawn = drawSimSprite(ctx, 'ebonite_rod', rodEndX - 72, knobY, 146, {
        maxH: 22,
        anchorY: 'center',
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 4
      });
      if (!rodDrawn) {
        drawMetalRect(ctx, rodEndX - 102, knobY - 10, 102, 20, { radius: 9, base: q < 0 ? '#0284c7' : (q > 0 ? '#dc2626' : '#64748b') });
      }
      for (let i = 0; i < Math.min(5, Math.abs(q)); i++) drawSign(rodEndX - 14 - i * 17, knobY, q);

      // Topraklama kablosu + akan yeşil elektronlar
      if (state.chargeMode === 'toprak') {
        const gx = cx + jarR + 28;
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(cx + 19, knobY); ctx.lineTo(gx, knobY); ctx.lineTo(gx, benchY - 14); ctx.stroke();
        for (let e = 0; e < 4; e++) {
          const ep = (t * 0.9 + e * 0.25) % 1;
          const ey = knobY + ep * (benchY - 14 - knobY);
          ctx.fillStyle = '#a7f3d0';
          ctx.beginPath(); ctx.arc(gx, ey, 3, 0, Math.PI * 2); ctx.fill();
        }
        for (let g = 0; g < 3; g++) {
          ctx.beginPath();
          ctx.moveTo(gx - 12 + g * 4, benchY - 14 + g * 4);
          ctx.lineTo(gx + 12 - g * 4, benchY - 14 + g * 4);
          ctx.stroke();
        }
      }

      ctx.restore();
      const mx = st.x + st.w - 172;
      drawDigitalMeter(ctx, mx, st.y + 62, 152, 44, { title: 'YAPRAK AÇISI', value: `${fmt(ls.angleDeg, 1)}°`, accent: '#fbbf24' });
      drawDigitalMeter(ctx, mx, st.y + 116, 152, 44, { title: 'TOPUZ YÜKÜ', value: `${ls.qKnob >= 0 ? '+' : ''}${fmt(ls.qKnob, 1)} nC`, accent: '#38bdf8' });
      drawDigitalMeter(ctx, mx, st.y + 170, 152, 44, { title: 'YAPRAK YÜKÜ', value: `${ls.qLeaf >= 0 ? '+' : ''}${fmt(ls.qLeaf, 1)} nC`, accent: '#f87171' });
      ctx.restore();
    },
    measure(state) {
      const ls = this.leafState(state);
      const q = Number(state.rodCharge) || 0;
      const d = Number(state.distance) || 6;
      return {
        metrics: [
          { label: 'Yaprak Açısı', value: fmt(ls.angleDeg, 1), unit: '°' },
          { label: 'Topuz Yükü', value: fmt(ls.qKnob, 1), unit: 'nC' },
          { label: 'Yaprak Yükü', value: fmt(ls.qLeaf, 1), unit: 'nC' },
          { label: 'Yöntem', value: state.chargeMode, unit: '' }
        ],
        headers: ['Yöntem', 'q (nC)', 'd (cm)', 'Yaprak Açısı (°)'],
        row: [state.chargeMode, fmt(q, 0), fmt(d, 0), fmt(ls.angleDeg, 1)],
        plot: {
          title: 'Çubuk Yüküne Göre Yaprak Açısı',
          xLabel: 'q (nC)',
          yLabel: 'θ (°)',
          xMin: -10,
          xMax: 10,
          yMin: 0,
          yMax: 60,
          color: PALETTE.amber,
          curveFn: x => this.leafState({ ...state, rodCharge: x }).angleDeg,
          point: { x: q, y: ls.angleDeg }
        }
      };
    }
  },

  // 3B. FİZ.11.2.8-lorentz : Kütle Spektrometresi & Lorentz Sapması (PRO STÜDYO)
  {
    code: 'FİZ.11.2.8-lorentz',
    outcomeCode: 'FİZ.11.2.8',
    supplementary: true,
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Yüklü Parçacığa Manyetik Kuvvet',
    skill: 'FBAB9 • Modelleme ve Analiz',
    outcome: 'Düzgün manyetik alana dik giren yüklü parçacığın yörünge yarıçapını kütle, hız, yük ve alan şiddetiyle ilişkilendirir.',
    context: 'Kütle spektrometreleri, siklotron hızlandırıcıları ve Dünya manyetosferi yüklü parçacıkları Lorentz kuvvetiyle çembersel yörüngeye saptırır.',
    steps: [
      'Tahmin Et: Aynı hızla manyetik alana giren proton mu yoksa çok daha hafif elektron mu daha dar bir çember çizer?',
      'Gözle: Parçacık türünü, hızını (v) ve manyetik alan şiddetini (B) değiştirerek yörünge yarıçapını ve sapma yönünü ölç.',
      'Açıkla: Pozitif ve negatif yüklerin neden zıt yönlere saptığını ve manyetik kuvvetin parçacığın süratini neden değiştirmediğini açıkla.'
    ],
    misconception: 'Manyetik kuvvetin yüklü parçacığı hızlandırdığı sanılır; oysa manyetik kuvvet hıza daima dik olduğundan iş yapmaz, yalnızca hızın yönünü değiştirir.',
    boundary: 'Kütle spektrometresi vakum odasında göreli olmayan (v ≪ c) düzgün manyetik alan varsayımı kullanılır.',
    legend: [
      { color: PALETTE.red, label: 'Manyetik Kuvvet (F_B)' },
      { color: PALETTE.emerald, label: 'Hız Vektörü (v)' },
      { color: PALETTE.cyan, label: 'Parçacık Yörüngesi' }
    ],
    controls: [
      {
        id: 'particle',
        type: 'select',
        label: 'Parçacık Türü',
        default: 'proton',
        options: Object.entries(LORENTZ_PARTICLES).map(([value, p]) => ({ value, label: p.name }))
      },
      { id: 'speedV', label: 'Giriş Hızı', min: 1, max: 10, step: 0.5, default: 5, unit: '×10⁵ m/s' },
      { id: 'fieldB', label: 'Manyetik Alan', min: 0.2, max: 2.0, step: 0.1, default: 0.8, unit: 'T' }
    ],
    presets: [
      { label: 'Proton Sapması', values: { particle: 'proton', speedV: 5, fieldB: 0.8 } },
      { label: 'Elektron', values: { particle: 'electron', speedV: 6, fieldB: 0.6 } },
      { label: 'Alfa Parçacığı', values: { particle: 'alpha', speedV: 5, fieldB: 1.0 } }
    ],
    probe: {
      question: 'Düzgün manyetik alana dik giren yüklü bir parçacığın hızı iki katına çıkarılırsa çembersel yörünge yarıçapı nasıl değişir?',
      options: ['Yarıya iner', 'Değişmez', 'İki katına çıkar', 'Dört katına çıkar'],
      correct: 2,
      explanation: 'Yörünge yarıçapı hızla doğru orantılı olduğundan (R ∝ m·v / (|q|·B)) hız iki katına çıktığında yarıçap da iki katına çıkar.'
    },
    radiusCm(state) {
      const p = LORENTZ_PARTICLES[state.particle] || LORENTZ_PARTICLES.proton;
      const v = Number(state.speedV) || 5;
      const B = Math.max(0.1, Number(state.fieldB) || 0.8);
      // R = m·v / (|q|·B); for proton, v = 10^5 m/s, B = 1 T => 1.044 mm = 0.1044 cm
      return 0.1044 * (p.m / Math.abs(p.q)) * v / B;
    },
    init(state) {
      state.animT = 0;
      state.arcProg = 0;
      state.finished = false;
    },
    onControlChange(state, id) {
      if (id !== 'scrub') this.init(state);
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      state.arcProg = Math.min(1, state.animT * 0.52);
      state.finished = state.arcProg >= 1;
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab);
      const p = LORENTZ_PARTICLES[state.particle] || LORENTZ_PARTICLES.proton;
      const Rcm = this.radiusCm(state);

      ctx.save();
      drawStudioBackdrop(ctx, st, p.color, true);
      drawStageHeader(ctx, st.header,
        'Vakum Odası — Kütle Spektrometresi ve Lorentz Sapması',
        { accent: p.color, badge: 'FİZ.11.2.8 · Manyetik Kuvvet', dark: true });

      const chX = st.x + 20;
      const chY = st.y + 56;
      const chW = st.w - 208;
      const chH = st.h - 74;
      drawInstrumentBezel(ctx, chX, chY, chW, chH, p.color, '#050d1a');

      // Düzgün ⊗ manyetik alan ızgarası + sol dedektör cetveli
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.lineWidth = 1.2;
      for (let gx = chX + 46; gx < chX + chW - 14; gx += 34) {
        for (let gy = chY + 24; gy < chY + chH - 14; gy += 34) {
          ctx.beginPath();
          ctx.arc(gx, gy, 5, 0, Math.PI * 2);
          ctx.moveTo(gx - 3, gy - 3); ctx.lineTo(gx + 3, gy + 3);
          ctx.moveTo(gx + 3, gy - 3); ctx.lineTo(gx - 3, gy + 3);
          ctx.stroke();
        }
      }

      const entryX = chX + 34;
      const sgn = Math.sign(p.q);
      // Optical zoom keeps microscopic electron paths readable. Recalibrate the scale bar too.
      const maxRpx = Math.max(1, Math.min(chH * .4, chW - 48));
      const Rpx = maxRpx * (.55 + .45 * Rcm / (Rcm + (sgn < 0 ? .00022 : .4)));
      const pxPerCm = Rpx / Rcm;
      const entryY = chY + chH / 2 + sgn * Rpx;
      // Sol duvar fosfor dedektör şeridi + parçacık enjektör nozülü
      drawMetalRect(ctx, chX + 20, chY + 12, 12, chH - 24, { radius: 3, base: '#1e293b' });
      drawMetalRect(ctx, chX + 6, entryY - 12, 28, 24, { radius: 4, base: '#475569' });

      if (chW > 310 && chH > 190) {
        const target = Math.min(110, chW * .21) / pxPerCm;
        const decade = 10 ** Math.floor(Math.log10(target));
        const unitCm = decade * (target >= 5 * decade ? 5 : target >= 2 * decade ? 2 : 1);
        const end = chX + chW - 24;
        const start = end - unitCm * pxPerCm;
        const base = chY + chH - 28;
        ctx.save();
        ctx.strokeStyle = '#a5d9ed';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(start, base - 6); ctx.lineTo(start, base);
        ctx.lineTo(end, base); ctx.lineTo(end, base - 6); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = '600 12px system-ui';
        ctx.fillStyle = '#cdf2ff';
        ctx.fillText(unitCm < .1 ? fmt(unitCm * 10000, 1) + ' µm' : fmt(unitCm, 1) + ' cm', (start + end) / 2, base - 14);
        ctx.restore();
      }
      const cenX = entryX;
      const cenY = entryY - sgn * Rpx;
      const hitY = entryY - sgn * Rpx * 2;

      // Dedektör vuruş noktası parıltısı
      ctx.save();
      ctx.globalAlpha = state.arcProg >= 1 ? 1 : 0;
      const hitGlow = ctx.createRadialGradient(entryX, hitY, 1, entryX, hitY, 16);
      hitGlow.addColorStop(0, '#fef08a');
      hitGlow.addColorStop(0.5, rgbaFromHex(p.color, 0.65));
      hitGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hitGlow;
      ctx.beginPath(); ctx.arc(entryX, hitY, 16, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Tam yörünge kılavuzu
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = rgbaFromHex(p.color, 0.36);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (sgn > 0) ctx.arc(cenX, cenY, Rpx, Math.PI * 0.5, -Math.PI * 0.5, true);
      else ctx.arc(cenX, cenY, Rpx, -Math.PI * 0.5, Math.PI * 0.5, false);
      ctx.stroke();
      ctx.restore();

      const prog = state.arcProg ?? 0.45;
      const ang = sgn > 0 ? Math.PI * 0.5 - prog * Math.PI : -Math.PI * 0.5 + prog * Math.PI;
      ctx.save();
      ctx.strokeStyle = rgbaFromHex(p.color, .45);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cenX, cenY);
      ctx.lineTo(cenX + Math.cos(ang) * Rpx, cenY + Math.sin(ang) * Rpx);
      ctx.stroke();
      ctx.restore();
      const px = cenX + Math.cos(ang) * Rpx;
      const py = cenY + Math.sin(ang) * Rpx;

      // Parlayan fosfor iz yayı
      ctx.save();
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      if (sgn > 0) ctx.arc(cenX, cenY, Rpx, Math.PI * 0.5, ang, true);
      else ctx.arc(cenX, cenY, Rpx, -Math.PI * 0.5, ang, false);
      ctx.stroke();
      ctx.restore();

      const tx = sgn > 0 ? Math.sin(ang) : -Math.sin(ang);
      const ty = sgn > 0 ? -Math.cos(ang) : Math.cos(ang);
      drawArrowPx(ctx, px, py, px + tx * 36, py + ty * 36, '#34d399', 2.5);
      drawArrowPx(ctx, px, py, px - Math.cos(ang) * 34, py - Math.sin(ang) * 34, '#f87171', 2.5);
      drawShadedSphere(ctx, px, py, 8.5, p.color);
      drawBadgePill(ctx, chX + chW - 58, chY + 22, 'B ⊗ (İçeri)', '#38bdf8');

      const useUm = Rcm < 0.05;
      const rDisp = useUm ? Rcm * 10000 : Rcm;
      const rUnit = useUm ? 'µm' : 'cm';
      const mx = st.x + st.w - 174;
      drawDigitalMeter(ctx, mx, st.y + 62, 154, 44, { title: 'YÖRÜNGE YARIÇAPI', value: `${fmt(rDisp, 2)} ${rUnit}`, accent: p.color });
      drawDigitalMeter(ctx, mx, st.y + 116, 154, 44, { title: 'DEDEKTÖR ÇAPI (2R)', value: `${fmt(rDisp * 2, 2)} ${rUnit}`, accent: '#fbbf24' });
      drawDigitalMeter(ctx, mx, st.y + 170, 154, 44, { title: 'SAPMA YÖNÜ', value: sgn > 0 ? 'Yukarı (+q)' : 'Aşağı (−q)', accent: '#38bdf8' });
      ctx.restore();
    },
    measure(state) {
      const p = LORENTZ_PARTICLES[state.particle] || LORENTZ_PARTICLES.proton;
      const v = Number(state.speedV) || 5;
      const B = Number(state.fieldB) || 0.8;
      const Rcm = this.radiusCm(state);
      const useUm = Rcm < 0.05;
      const rScale = useUm ? 10000 : 1;
      const rDisp = Rcm * rScale;
      const rUnit = useUm ? 'µm' : 'cm';
      return {
        metrics: [
          { label: 'Yörünge Yarıçapı (R)', value: fmt(rDisp, 2), unit: rUnit },
          { label: 'Dedektör Çapı (2R)', value: fmt(rDisp * 2, 2), unit: rUnit },
          { label: 'Parçacık', value: p.name, unit: '' },
          { label: 'Sapma', value: p.q > 0 ? 'Saat yönü tersi' : 'Saat yönü', unit: '' }
        ],
        headers: ['Parçacık', 'v (×10⁵ m/s)', 'B (T)', `R (${rUnit})`],
        row: [p.name, fmt(v, 1), fmt(B, 1), fmt(rDisp, 2)],
        plot: {
          title: `Yörünge Yarıçapı — ${p.name}`,
          xLabel: 'B (T)',
          yLabel: `R (${rUnit})`,
          xMin: 0.2,
          xMax: 2.0,
          yMin: 0,
          yMax: Math.max(2, this.radiusCm({ ...state, fieldB: 0.2 }) * rScale * 1.12),
          color: p.color,
          curveFn: x => this.radiusCm({ ...state, fieldB: x }) * rScale,
          point: { x: B, y: rDisp }
        }
      };
    }
  },

  // 3C. FİZ.11.2.2-zengin : ★ Paralel Levhalar, Sığaç ve RC Devresi (PRO STÜDYO)
  {
    code: 'FİZ.11.2.2-zengin',
    outcomeCode: 'FİZ.11.2.2',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: 'TYMM 11.2 Elektrik ve Manyetizma — ★ Fen Lisesi Zenginleştirme: Paralel levhalar, dielektrik ve RC sığaç devresi',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Paralel Levhalar ve Sığaç',
    skill: 'FBAB9 • Modelleme ve Nicel Analiz',
    outcome: 'Paralel levhalı sığacın sığasını geometri ve dielektrik katsayısıyla ilişkilendirir; RC şarj/deşarj sürecini zaman sabitiyle yorumlar.',
    context: 'Kamera flaşları, defibrilatörler ve dokunmatik ekranlar elektrik enerjisini paralel levhalar arasındaki elektrik alanda depolar.',
    steps: [
      'Tahmin Et: Levhalar arasına cam veya seramik dielektrik yerleştirildiğinde sığa ve depolanan enerji nasıl değişir?',
      'Gözle: Anahtarı Şarj konumunda izleyip sığaç geriliminin üstel artışını gözle; ardından Deşarj konumuna al.',
      'Açıkla: Levha aralığı (d) büyütüldüğünde elektrik alan ve sığanın neden ters orantılı azaldığını açıkla.'
    ],
    misconception: 'Sığacın yalnızca pil gerilimine bağlı olarak sığasının arttığı sanılır; oysa sığa (C) yalnızca levha alanı, aralığı ve dielektrik ortama bağlıdır.',
    boundary: 'Kenar saçaklanma etkileri ihmal edilerek levhalar arasında düzgün elektrik alan kabul edilir.',
    legend: [
      { color: PALETTE.blue, label: 'Elektrik Alan (E)' },
      { color: PALETTE.emerald, label: 'Sığaç Gerilimi (V_C)' },
      { color: PALETTE.violet, label: 'Dielektrik Ortam' }
    ],
    controls: [
      {
        id: 'swMode',
        type: 'select',
        label: 'Anahtar Konumu',
        default: 'sarj',
        options: [
          { value: 'sarj', label: 'Şarj (Bataryaya Bağlı)' },
          { value: 'desarj', label: 'Deşarj (Direnç Üzerinden)' }
        ]
      },
      {
        id: 'dielectric',
        type: 'select',
        label: 'Dielektrik Madde',
        default: 'cam',
        options: Object.entries(DIELECTRICS).map(([value, d]) => ({ value, label: `${d.name} (κ=${d.k})` }))
      },
      { id: 'areaCm2', label: 'Levha Alanı', min: 20, max: 200, step: 10, default: 100, unit: 'cm²' },
      { id: 'gapMm', label: 'Levha Aralığı', min: 1, max: 10, step: 0.5, default: 2, unit: 'mm' },
      { id: 'resMOhm', label: 'Seri Direnç (R)', min: 1, max: 20, step: 1, default: 4, unit: 'MΩ' },
      { id: 'voltV', label: 'Kaynak Gerilimi', min: 3, max: 24, step: 1, default: 12, unit: 'V' }
    ],
    presets: [
      { label: 'Hava Aralıklı Şarj', values: { swMode: 'sarj', dielectric: 'hava', areaCm2: 100, gapMm: 2, resMOhm: 4, voltV: 12 } },
      { label: 'Seramik Yüksek Sığa', values: { swMode: 'sarj', dielectric: 'seramik', areaCm2: 180, gapMm: 1, resMOhm: 4, voltV: 12 } },
      { label: 'RC Deşarj', values: { swMode: 'desarj', dielectric: 'cam', areaCm2: 120, gapMm: 2, resMOhm: 8, voltV: 12 } }
    ],
    probe: {
      question: 'Levhalar arası uzaklığı yarıya indirilen ve araya dielektrik katsayısı 3 olan madde konulan bir sığacın sığası kaç katına çıkar?',
      options: ['1,5 kat', '3 kat', '6 kat', '9 kat'],
      correct: 2,
      explanation: 'Sığa dielektrik katsayısı ile doğru, levha aralığı ile ters orantılıdır; 3 / (1/2) = 6 katına çıkar.'
    },
    capInfo(state) {
      const diel = DIELECTRICS[state.dielectric] || DIELECTRICS.hava;
      const A = (Number(state.areaCm2) || 100) * 1e-4;
      const d = Math.max(0.5, Number(state.gapMm) || 2) * 1e-3;
      const eps0 = 8.854e-12;
      const C_pF = (diel.k * eps0 * A / d) * 1e12;
      const R_MOhm = clamp(Number(state.resMOhm) || 4, 1, 20);
      const tauUs = R_MOhm * C_pF * 1e-6 * 1e6; // MΩ × pF = µs
      const tauS = clamp(tauUs / 1000, 0.3, 6.0);
      const V0 = Number(state.voltV) || 12;
      const Q_nC = C_pF * V0 * 1e-3;
      const E_kVm = (V0 / d) / 1000;
      const U_nJ = 0.5 * C_pF * V0 * V0 * 1e-3;
      return { diel, C_pF, Q_nC, E_kVm, U_nJ, V0, V: V0, R_MOhm, tauUs, tauS };
    },
    init(state) {
      state.animT = 0;
      state.vCap = state.swMode === 'desarj' ? (Number(state.voltV) || 12) : 0;
    },
    onControlChange(state, key) {
      if (key === 'swMode') {
        state.animT = 0;
        state.vCap = state.swMode === 'desarj' ? this.capInfo(state).V0 : 0;
      }
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      const info = this.capInfo(state);
      const tau = info.tauS;
      const targetV = state.swMode === 'sarj' ? info.V0 : 0;
      if (!Number.isFinite(state.vCap)) state.vCap = targetV * 0.65;
      state.vCap += (targetV - state.vCap) * (1 - Math.exp(-dts / tau));
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab);
      const t = state.animT || 0;
      const info = this.capInfo(state);
      const vNow = Number.isFinite(state.vCap) ? state.vCap : info.V0 * 0.7;
      const frac = clamp(vNow / Math.max(1, info.V0), 0, 1);

      ctx.save();
      drawStudioBackdrop(ctx, st, '#38bdf8', true);
      drawStageHeader(ctx, st.header,
        'Paralel Levhalı Sığaç ve RC Şarj/Deşarj Devresi',
        { accent: '#38bdf8', badge: 'FİZ.11.2.2 · ★ Fen Lisesi', dark: true });

      // Sol devre şasisi (Batarya + Anahtar + Direnç + Paralel Levhalı Sığaç)
      const chX = st.x + 18;
      const chY = st.y + 56;
      const chW = st.w - 246;
      const chH = st.h - 74;
      drawInstrumentBezel(ctx, chX, chY, chW, chH, '#38bdf8', '#06111f');

      const cx = chX + chW * 0.56;
      const cy = chY + chH * 0.50;
      const plateH = clamp(86 + (Number(state.areaCm2) || 100) * 0.54, 88, Math.min(183, chH - 86));
      const gapPx = clamp(28 + (Number(state.gapMm) || 2) * 9.5, 34, 118);

      studioArt.surface(ctx,'alloy',chX+6,chY+6,chW-12,chH-12,.16);
      for(const side of [-1,1]){
        const x=cx+side*(gapPx*.5+54);
        studioArt.metal(ctx,x-4,cy,8,plateH*.67);
        studioArt.metal(ctx,x-22,cy+plateH*.67,44,9);
        studioArt.collar(ctx,x,cy,12,6,true);
        studioArt.tubeFeedthrough(ctx,x,cy+12,1,10);
      }
      // Kapalı bakır bağlantı telleri
      const leftBus = chX + 34;
      const topWire = chY + 26;
      const botWire = chY + chH - 26;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(leftBus, cy - 22); ctx.lineTo(leftBus, topWire); ctx.lineTo(cx - gapPx * 0.5 - 12, topWire); ctx.lineTo(cx - gapPx * 0.5 - 12, cy - plateH * 0.5);
      ctx.moveTo(leftBus, cy + 22); ctx.lineTo(leftBus, botWire); ctx.lineTo(cx + gapPx * 0.5 + 12, botWire); ctx.lineTo(cx + gapPx * 0.5 + 12, cy + plateH * 0.5);
      ctx.stroke();

      // Direnç (üst tel) — DC Güç Kaynağı plakalar çizildikten sonra çizilir ki 12V kapanmasın
      // Eksenel seramik direnç (üst telde)
      drawMetalRect(ctx, leftBus + 36, topWire - 7, 46, 14, { radius: 6, base: '#d97706' });
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(leftBus + 46, topWire - 7, 4, 14);
      ctx.fillRect(leftBus + 56, topWire - 7, 4, 14);
      ctx.fillRect(leftBus + 68, topWire - 7, 4, 14);

      // Dielektrik blok + kutuplanmış dipol okları
      for(const d of [-1,1]){
        const rim=cx+d*(gapPx/2+17);
        studioArt.metal(ctx,rim-5,cy-plateH*.49,10,plateH*.98,true);
        for(let j=0;j<8;j++)studioArt.metal(ctx,rim+d*(8+j*3)-1,cy-6,3,12);
        studioArt.metal(ctx,rim+d*37-6,cy-16,12,32,true);
      }
      drawGlassSlab(ctx, cx - gapPx * 0.45, cy - plateH * 0.46, gapPx * 0.90, plateH * 0.92, { radius: 4 });
      ctx.fillStyle = info.diel.color;
      rrect(ctx, cx - gapPx * 0.45, cy - plateH * 0.46, gapPx * 0.90, plateH * 0.92, 4);
      ctx.fill();
      // Dielectric polarization dipoles (− → + aligned against external E field)
      if (info.diel.k > 1.05) {
        const cols = gapPx > 66 ? 3 : 2;
        const rows = Math.max(3, Math.floor(plateH / 30));
        const dpAlpha = clamp(0.22 + frac * 0.68, 0.2, 0.9);
        ctx.save();
        ctx.globalAlpha = dpAlpha;
        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let r = 0; r < rows; r++) {
          const dy = cy - plateH * 0.36 + (r * plateH * 0.72) / Math.max(1, rows - 1);
          for (let c = 0; c < cols; c++) {
            const dx = cx - gapPx * 0.28 + (c * gapPx * 0.56) / Math.max(1, cols - 1);
            ctx.fillStyle = 'rgba(15,23,42,0.72)';
            ctx.beginPath(); ctx.ellipse(dx, dy, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(226,232,240,0.45)';
            ctx.lineWidth = 0.8; ctx.stroke();
            ctx.fillStyle = '#60a5fa'; ctx.fillText('−', dx - 3.6, dy + 0.3);
            ctx.fillStyle = '#f87171'; ctx.fillText('+', dx + 3.6, dy + 0.3);
          }
        }
        ctx.restore();
      }

      // Düzgün elektrik alan çizgileri + yüzey yük boncukları
      const nLines = 6;
      for (let i = 0; i < nLines; i++) {
        const ly = cy - plateH * 0.38 + (i * plateH * 0.76) / (nLines - 1);
        drawArrowPx(ctx, cx - gapPx * 0.42, ly, cx + gapPx * 0.42, ly, `rgba(56,189,248,${0.16 + frac * 0.78})`, 1.8);
      }
      drawMetalRect(ctx, cx - gapPx * 0.5 - 12, cy - plateH * 0.5, 12, plateH, { radius: 3, base: '#ef4444' });
      drawMetalRect(ctx, cx + gapPx * 0.5, cy - plateH * 0.5, 12, plateH, { radius: 3, base: '#3b82f6' });

      for(const d of [-1,1]){
        const edge=cx+d*(gapPx*.5+6);
        studioArt.surface(ctx,'alloy',edge-5,cy-plateH*.5,10,plateH,.6);
        for(const y of [cy-plateH*.43,cy+plateH*.43])studioArt.collar(ctx,edge,y,4,4,true);
        studioArt.knurl(ctx,edge+d*38-7,cy-14,14,28);
      }
      // DC Güç Kaynağı (sol) — en üst katmanda çizilir
      drawMetalRect(ctx, leftBus - 16, cy - 24, 32, 48, { radius: 5, base: state.swMode === 'sarj' ? '#1e3a5f' : '#334155' });
      ctx.fillStyle = state.swMode === 'sarj' ? '#34d399' : '#94a3b8';
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.swMode === 'sarj' ? `${info.V0}V` : 'OFF', leftBus, cy + 3);
      // Sağ canlı RC Osiloskop + Telemetri
      const scX = st.x + st.w - 216;
      const scY = st.y + 56;
      const scW = 198;
      const scH = 92;
      drawInstrumentBezel(ctx, scX, scY, scW, scH, '#34d399', '#05111b');
      ctx.strokeStyle = 'rgba(52,211,153,0.16)';
      ctx.lineWidth = 0.8;
      for (let g = 1; g < 6; g++) {
        const gx = scX + (scW * g) / 6;
        ctx.beginPath(); ctx.moveTo(gx, scY + 6); ctx.lineTo(gx, scY + scH - 6); ctx.stroke();
      }
      const tSpan = 6.0;
      const tauS = info.tauS;
      const tauX = scX + 10 + clamp(tauS / tSpan, 0, 1) * (scW - 20);
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(251,191,36,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(tauX, scY + 18); ctx.lineTo(tauX, scY + scH - 10); ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 7;
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const u = i / 50;
        const ts = u * tSpan;
        const val = state.swMode === 'sarj' ? 1 - Math.exp(-ts / tauS) : Math.exp(-ts / tauS);
        const px = scX + 10 + u * (scW - 20);
        const py = scY + scH - 10 - val * (scH - 28);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      const dotU = clamp(t / tSpan, 0, 1);
      const dotVal = clamp(vNow / Math.max(1, info.V0), 0, 1);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(scX + 10 + dotU * (scW - 20), scY + scH - 10 - dotVal * (scH - 28), 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '700 8.8px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `${state.swMode === 'sarj' ? 'ŞARJ' : 'DEŞARJ'} · τ=${fmt(info.tauUs, 0)}µs`,
        scX + 10, scY + 14
      );

      drawDigitalMeter(ctx, scX, scY + 100, scW, 42, { title: 'SIĞA (C)', value: `${fmt(info.C_pF, 1)} pF`, accent: '#a78bfa' });
      drawDigitalMeter(ctx, scX, scY + 148, scW, 42, { title: 'ANLIK GERİLİM', value: `${fmt(vNow, 2)} V`, accent: '#34d399' });
      drawDigitalMeter(ctx, scX, scY + 196, scW, 42, { title: 'ELEKTRİK ALAN', value: `${fmt(info.E_kVm * frac, 2)} kV/m`, accent: '#38bdf8' });
      ctx.restore();
    },
    measure(state) {
      const info = this.capInfo(state);
      const tCur = state.animT ?? 0;
      const vNow = Number.isFinite(state.vCap)
        ? state.vCap
        : (state.swMode === 'desarj' ? info.V0 : info.V0);
      const frac = tCur <= 0 ? 1 : clamp(vNow / Math.max(1, info.V0), 0, 1);
      const qLive = info.Q_nC * frac;
      const eLive = info.E_kVm * frac;
      const uLive = info.U_nJ * frac * frac;
      return {
        metrics: [
          { label: 'Sığa (C)', value: fmt(info.C_pF, 1), unit: 'pF' },
          { label: 'Depolanan Yük', value: fmt(qLive, 2), unit: 'nC' },
          { label: 'Elektrik Alan', value: fmt(eLive, 2), unit: 'kV/m' },
          { label: 'Enerji (U)', value: fmt(uLive, 2), unit: 'nJ' },
          { label: 'Zaman Sabiti (τ)', value: fmt(info.tauUs, 0), unit: 'µs' }
        ],
        headers: ['Dielektrik', 'A (cm²)', 'd (mm)', 'C (pF)', 'U (nJ)'],
        row: [info.diel.name, fmt(state.areaCm2, 0), fmt(state.gapMm, 1), fmt(info.C_pF, 1), fmt(uLive, 2)],
        plot: {
          title: 'Levha Aralığına Göre Sığa',
          xLabel: 'd (mm)',
          yLabel: 'C (pF)',
          xMin: 1,
          xMax: 10,
          yMin: 0,
          yMax: Math.max(100, this.capInfo({ ...state, gapMm: 1 }).C_pF * 1.1),
          color: PALETTE.violet,
          curveFn: x => this.capInfo({ ...state, gapMm: x }).C_pF,
          point: { x: Number(state.gapMm) || 2, y: info.C_pF }
        }
      };
    }
  },

  // 3D. FİZ.11.1.10-kepler : ★ Kütle Çekim ve Kepler Yörüngeleri (PRO STÜDYO)
  {
    code: 'FİZ.11.1.10-kepler',
    outcomeCode: 'FİZ.11.1.10',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: 'TYMM 11.1 Kuvvet ve Hareket — ★ Fen Lisesi Zenginleştirme: Kütle çekim, eliptik yörünge ve Kepler yasaları',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Kütle Çekim ve Kepler Yörüngeleri',
    skill: 'FBAB9 • Modelleme ve Bilimsel Çıkarım',
    outcome: 'Eliptik yörüngede gezegenin günberi ve günöte hız değişimini, eşit zamanlarda taranan eşit alanları ve periyot–yarıçap ilişkisini analiz eder.',
    context: 'Gezegenler ve haberleşme uyduları odaklarından birinde çekim merkezi bulunan eliptik yörüngelerde açısal momentumu koruyarak dolanır.',
    steps: [
      'Tahmin Et: Dışmerkezlik (e) artırıldığında gezegen yıldıza en yakın (günberi) konumda mı yoksa en uzak (günöte) konumda mı daha hızlı hareket eder?',
      'Gözle: Eşit zaman dilimlerinde taranan renkli alan dilimlerini ve hız vektörünün boyundaki değişimi izle.',
      'Açıkla: Yarı büyük eksen (a) büyütüldüğünde yörünge periyodunun neden daha hızlı arttığını Kepler’in üçüncü yasasıyla açıkla.'
    ],
    misconception: 'Gezegenlerin Güneş etrafında her noktada sabit süratle döndüğü sanılır; oysa eliptik yörüngede sürat günberide maksimum, günötede minimumdur.',
    boundary: 'İki cisim problemi merkezi sabit yıldız (M ≫ m) yaklaşımıyla astronomik birim (AU) ve yıl ölçeğinde modellenir.',
    legend: [
      { color: PALETTE.amber, label: 'Yıldız (Odak)' },
      { color: PALETTE.cyan, label: 'Gezegen / Uydu' },
      { color: PALETTE.emerald, label: 'Hız Vektörü (v)' }
    ],
    controls: [
      { id: 'semiMajorAU', label: 'Yarı Büyük Eksen', min: 0.5, max: 4.0, step: 0.1, default: 1.4, unit: 'AU' },
      { id: 'ecc', label: 'Dışmerkezlik', min: 0.0, max: 0.70, step: 0.05, default: 0.45, unit: '' },
      {
        id: 'gokcismi',
        label: 'Gökcismi',
        type: 'select',
        default: 'auto',
        options: [
          { value: 'auto', label: 'Otomatik' },
          { value: 'planet', label: 'Gezegen' },
          { value: 'satellite', label: 'Haberleşme Uydusu' },
          { value: 'comet', label: 'Kuyruklu Yıldız' }
        ]
      }
    ],
    presets: [
      { label: 'Dairesel Yörünge', values: { semiMajorAU: 1.0, ecc: 0.0, gokcismi: 'satellite' } },
      { label: 'Eliptik Gezegen', values: { semiMajorAU: 1.4, ecc: 0.45, gokcismi: 'planet' } },
      { label: 'Kuyruklu Yıldız', values: { semiMajorAU: 2.2, ecc: 0.70, gokcismi: 'comet' } }
    ],
    probe: {
      question: 'Yarı büyük ekseni 4 AU olan bir gezegenin Güneş etrafındaki dolanma periyodu kaç yıldır?',
      options: ['2 yıl', '4 yıl', '8 yıl', '16 yıl'],
      correct: 2,
      explanation: 'Kepler’in 3. yasasına göre T² = a³ (AU ve yıl cinsinden) olduğundan a = 4 AU için T = √(4³) = 8 yıl bulunur.'
    },
    orbitStats(state) {
      const a = Math.max(0.4, Number(state.semiMajorAU) || 1.4);
      const e = clamp(Number(state.ecc) || 0, 0, 0.75);
      const T = Math.pow(a, 1.5);
      const v0 = 29.78 / Math.sqrt(a);
      const vPeri = v0 * Math.sqrt((1 + e) / Math.max(0.1, 1 - e));
      const vAph = v0 * Math.sqrt((1 - e) / (1 + e));
      return { a, e, T, vPeri, vAph };
    },
    init(state) {
      state.animT = 0;
      state.meanAnom = 0;
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      const { T } = this.orbitStats(state);
      const omega = (Math.PI * 2) / Math.max(1.8, T * 2.2);
      state.meanAnom = ((state.meanAnom || 0) + omega * dts) % (Math.PI * 2);
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab, { minWidth: 360 });
      const t = state.animT || 0;
      const { a, e, T, vPeri, vAph } = this.orbitStats(state);
      const M = state.meanAnom || 0;
      let E = M;
      for (let i = 0; i < 6; i++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));

      ctx.save();
      drawStudioBackdrop(ctx, st, '#f59e0b', true);
      drawStageHeader(ctx, st.header,
        'Derin Uzay Gözlemevi — Eliptik Yörünge ve Kepler Yasaları',
        { accent: '#fbbf24', badge: 'FİZ.11.1.10 · ★ Fen Lisesi', dark: true });

      const obsX = st.x + 18;
      const obsY = st.y + 56;
      const obsW = st.w - 206;
      const obsH = st.h - 74;
      drawInstrumentBezel(ctx, obsX, obsY, obsW, obsH, '#f59e0b', '#020612');

      ctx.save();
      rrect(ctx, obsX + 3, obsY + 3, obsW - 6, obsH - 6, 8);
      ctx.clip();

      studioArt.surface(ctx,'stars',obsX,obsY,obsW,obsH,.84);
      // Çok katmanlı parıldayan yıldız alanı
      for (let s = 0; s < 36; s++) {
        const sx = obsX + ((s * 67 + 19) % obsW);
        const sy = obsY + ((s * 43 + 11) % obsH);
        const tw = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.4 + s));
        ctx.fillStyle = `rgba(226, 232, 240, ${tw})`;
        ctx.beginPath(); ctx.arc(sx, sy, (s % 3 === 0 ? 1.5 : 0.9), 0, Math.PI * 2); ctx.fill();
      }

      const cx = obsX + obsW * 0.48;
      const cy = obsY + obsH * 0.52;
      const aPx = Math.min(obsW * 0.38, obsH * 0.40) * (0.58 + 0.105 * a);
      const bPx = aPx * Math.sqrt(1 - e * e);
      const starX = cx + aPx * e;

      // Eşit zamanlı Kepler alan dilimleri (2. Yasa)
      const drawWedge = (mStart, mEnd, fill, stroke) => {
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(starX, cy);
        for (let i = 0; i <= 18; i++) {
          const mm = mStart + ((mEnd - mStart) * i) / 18;
          let ee = mm;
          for (let k = 0; k < 5; k++) ee = ee - (ee - e * Math.sin(ee) - mm) / (1 - e * Math.cos(ee));
          ctx.lineTo(cx + aPx * Math.cos(ee), cy + bPx * Math.sin(ee));
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      };
      drawWedge(0, 0.55, 'rgba(56, 189, 248, 0.24)', 'rgba(56, 189, 248, 0.55)');
      drawWedge(Math.PI, Math.PI + 0.55, 'rgba(167, 139, 250, 0.24)', 'rgba(167, 139, 250, 0.55)');

      // Elips yörünge + yarı büyük eksen çizgisi
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(cx - aPx, cy); ctx.lineTo(cx + aPx, cy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.58)';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(cx, cy, aPx, bPx, 0, 0, Math.PI * 2); ctx.stroke();

      // Taç parıltılı merkezi yıldız
      const sunHalo = ctx.createRadialGradient(starX, cy, 4, starX, cy, 38 + Math.sin(t * 4) * 3);
      sunHalo.addColorStop(0, '#fef08a');
      sunHalo.addColorStop(0.35, 'rgba(245, 158, 11, 0.65)');
      sunHalo.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = sunHalo;
      ctx.beginPath(); ctx.arc(starX, cy, 42, 0, Math.PI * 2); ctx.fill();
      studioArt.pool(ctx,starX,cy,65,65,'#ffa80c',.32);
      for(let j=0;j<24;j++){
        const angle=j*Math.PI/12;
        const r=20+Math.sin(j*5+t)*1.5;
        studioArt.pool(ctx,starX+Math.cos(angle)*r,cy+Math.sin(angle)*r,6,6,'#ff9622',.32);
      }
      studioArt.corona(ctx,starX,cy,21,t);
      if (!drawSimSprite(ctx, 'sun_star', starX, cy, 46, { shadow: false })) {
        drawShadedSphere(ctx, starX, cy, 13, '#fbbf24');
      }

      // Gezegen konumu, parlak yörünge izi, hız ve çekim vektörleri
      const px = cx + aPx * Math.cos(E);
      const py = cy + bPx * Math.sin(E);
      for (let tr = 1; tr <= 12; tr++) {
        const te = E - tr * 0.07;
        ctx.fillStyle = `rgba(56, 189, 248, ${(1 - tr / 13) * 0.55})`;
        ctx.beginPath(); ctx.arc(cx + aPx * Math.cos(te), cy + bPx * Math.sin(te), 3.4 - tr * 0.18, 0, Math.PI * 2); ctx.fill();
      }
      const rNow = a * (1 - e * Math.cos(E));
      const vNow = 29.78 * Math.sqrt(Math.max(0.05, 2 / rNow - 1 / a));
      const dxdE = -aPx * Math.sin(E);
      const dydE = bPx * Math.cos(E);
      const mag = Math.hypot(dxdE, dydE) || 1;
      const vLen = clamp(vNow * 0.9, 18, 56);
      // Çekim kuvveti (yıldıza doğru) & hız vektörü
      const gx = starX - px; const gy = cy - py; const gm = Math.hypot(gx, gy) || 1;
      drawArrowPx(ctx, px, py, px + (gx / gm) * 28, py + (gy / gm) * 28, '#f59e0b', 2.0);
      drawArrowPx(ctx, px, py, px + (dxdE / mag) * vLen, py + (dydE / mag) * vLen, '#34d399', 2.5);
      const bodyKind = resolveKeplerBody(state.gokcismi, e, 'planet');
      drawKeplerOrbiter(ctx, {
        x: px,
        y: py,
        starX,
        starY: cy,
        vx: dxdE,
        vy: dydE,
        kind: bodyKind,
        size: bodyKind === 'satellite' ? 39 : 32,
        t,
        speedRatio: vNow / Math.max(1, vPeri),
        distRatio: rNow / Math.max(0.4, a)
      });
      ctx.restore();

      const mx = st.x + st.w - 174;
      drawDigitalMeter(ctx, mx, st.y + 58, 154, 42, { title: 'PERİYOT (T)', value: `${fmt(T, 2)} yıl`, accent: '#fbbf24' });
      drawDigitalMeter(ctx, mx, st.y + 108, 154, 42, { title: 'ANLIK SÜRAT', value: `${fmt(vNow, 1)} km/s`, accent: '#34d399' });
      drawDigitalMeter(ctx, mx, st.y + 158, 154, 42, { title: 'GÜNBERİ (v_max)', value: `${fmt(vPeri, 1)} km/s`, accent: '#38bdf8' });
      drawDigitalMeter(ctx, mx, st.y + 208, 154, 42, { title: 'GÜNÖTE (v_min)', value: `${fmt(vAph, 1)} km/s`, accent: '#a78bfa' });
      ctx.restore();
    },
    measure(state) {
      const { a, e, T, vPeri, vAph } = this.orbitStats(state);
      return {
        metrics: [
          { label: 'Dolanma Periyodu (T)', value: fmt(T, 2), unit: 'yıl' },
          { label: 'Günberi Hızı', value: fmt(vPeri, 1), unit: 'km/s' },
          { label: 'Günöte Hızı', value: fmt(vAph, 1), unit: 'km/s' },
          { label: 'Dışmerkezlik (e)', value: fmt(e, 2), unit: '' }
        ],
        headers: ['a (AU)', 'e', 'T (yıl)', 'v_max (km/s)', 'v_min (km/s)'],
        row: [fmt(a, 1), fmt(e, 2), fmt(T, 2), fmt(vPeri, 1), fmt(vAph, 1)],
        plot: {
          title: 'Kepler 3. Yasası: Periyot — Yarı Büyük Eksen',
          xLabel: 'a (AU)',
          yLabel: 'T (yıl)',
          xMin: 0.5,
          xMax: 4.0,
          yMin: 0,
          yMax: 8.4,
          color: PALETTE.amber,
          curveFn: x => Math.pow(Math.max(0.2, x), 1.5),
          point: { x: a, y: T }
        }
      };
    }
  }
];
