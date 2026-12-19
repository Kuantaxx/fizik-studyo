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
  ctx.shadowColor = 'rgba(2, 6, 23, 0.5)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rrect(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  rrect(ctx, x, y, w, h, 10);
  ctx.strokeStyle = rgbaFromHex(accent, 0.45);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // 4 köşe vidaları
  [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]].forEach(([bx, by]) => {
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(bx, by, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(226,232,240,0.35)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  });
}

function drawBadgePill(ctx, x, y, text, color = '#38bdf8', bg = 'rgba(15,23,42,0.82)') {
  ctx.save();
  ctx.font = '700 10px "JetBrains Mono", monospace';
  const tw = ctx.measureText(text).width;
  const pw = tw + 16;
  rrect(ctx, x - pw * 0.5, y - 10, pw, 20, 10);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = rgbaFromHex(color, 0.65);
  ctx.lineWidth = 1.1;
  ctx.stroke();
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

function waterDensityKgM3(T) {
  if (T <= 0) return 917 + clamp(T, -10, 0) * 0.12;
  const dT = T - 4;
  return clamp(999.97 - 0.008 * dT * dT + 0.000045 * dT * dT * dT, 958, 999.97);
}

export const G9_EXPANSION_SIMS = [
  {
    code: 'FİZ.9.4.1-genlesme',
    outcomeCode: 'FİZ.9.4.1',
    supplementary: true,
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'Isıl Genleşme ve Suyun +4 °C Anomalisi',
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
      { id: 'targetT', label: 'Hedef Sıcaklık (T)', min: -6, max: 220, step: 2, default: 120, unit: '°C' },
      { id: 'lengthM', label: 'İlk Uzunluk (L₀)', min: 0.5, max: 2.0, step: 0.1, default: 1.0, unit: 'm', visibleWhen: st => st.mode === 'cubuk' }
    ],
    presets: [
      { label: 'Alüminyum Isıtma', values: { mode: 'cubuk', material: 'aluminyum', targetT: 180, lengthM: 1.5 } },
      { label: 'Gravesande Sıkışma', values: { mode: 'gravesande', material: 'pirinc', targetT: 160, lengthM: 1.0 } },
      { label: 'Donan Göl (+4 °C)', values: { mode: 'su', material: 'aluminyum', targetT: -4, lengthM: 1.0 } }
    ],
    probe: {
      question: 'Kışın hava sıcaklığı −6 °C iken derin bir gölün en dibindeki su sıcaklığı yaklaşık kaç °C olur?',
      options: ['−6 °C', '0 °C', '+4 °C', '+10 °C'],
      correct: 2,
      explanation: 'Su en büyük yoğunluğa +4 °C’de ulaşır; bu yoğun su göl tabanına çökerken 0 °C’deki buz yüzeyde kalarak ısı yalıtımı sağlar.'
    },
    init(state) {
      state.animT = 0;
      state.curT = state.mode === 'su' ? 8 : 20;
      state.ballY = 0;
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      const target = state.mode === 'su' ? clamp(Number(state.targetT) || 0, -6, 20) : Number(state.targetT) || 20;
      if (!Number.isFinite(state.curT)) state.curT = state.mode === 'su' ? 8 : 20;
      state.curT += (target - state.curT) * Math.min(1, dts * 3.4);

      const mat = METALS_EXP[state.material] || METALS_EXP.aluminyum;
      const expandRatio = 1 + mat.alpha * (state.curT - 20) * 14;
      const goalY = expandRatio > 1.016 ? 0.0 : 1.0;
      state.ballY = (state.ballY ?? 0) + (goalY - (state.ballY ?? 0)) * Math.min(1, dts * 5.2);
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab);
      const t = state.animT || 0;
      const mat = METALS_EXP[state.material] || METALS_EXP.aluminyum;
      const T = Number.isFinite(state.curT) ? state.curT : Number(state.targetT) || 20;
      const dT = T - 20;
      const L0 = Number(state.lengthM) || 1.0;
      const dLmm = L0 * mat.alpha * dT * 1000;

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
        const baseW = Math.min(st.w * 0.44, 248);
        const visExtend = clamp(dLmm * 7.2, -16, 38);
        const rodW = baseW + visExtend;

        // Çelik dilatometre taban rayı + kalibre milimetre cetveli
        drawContactShadow(ctx, clampX + baseW * 0.55, benchY, baseW * 0.68, 9);
        drawMetalRect(ctx, clampX - 32, benchY - 16, baseW + 144, 16, { radius: 4, base: '#334155' });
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
        if (T > 28) {
          const nFl = 5;
          for (let i = 0; i < nFl; i++) {
            const fx = clampX + 34 + (i * (baseW - 68)) / (nFl - 1);
            const flH = (12 + clamp((T - 28) / 7, 3, 28)) * (0.88 + 0.14 * Math.sin(t * 15 + i * 1.4));
            const fg = ctx.createRadialGradient(fx, rodY + 46, 2, fx, rodY + 36, flH);
            fg.addColorStop(0, '#ffffff');
            fg.addColorStop(0.28, '#38bdf8');
            fg.addColorStop(0.62, 'rgba(249,115,22,0.88)');
            fg.addColorStop(1, 'rgba(239,68,68,0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.ellipse(fx, rodY + 44 - flH * 0.35, 9, flH, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          // Yükselen ısıl hava kıvılcım/parçacıkları
          for (let p = 0; p < 10; p++) {
            const prog = (t * 0.7 + p * 0.1) % 1;
            const px = clampX + 20 + ((p * 37) % Math.max(40, baseW - 40)) + Math.sin(t * 5 + p) * 5;
            const py = rodY - 4 - prog * 48;
            ctx.fillStyle = `rgba(251, 146, 60, ${(1 - prog) * 0.45})`;
            ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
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

        // Sağ hassas pirinç çerçeveli kadranlı mikrometre + itme mili
        const dialX = clampX + baseW + 66;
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
        for (let tk = 0; tk < 36; tk++) {
          const a = (tk * Math.PI * 2) / 36;
          const inner = tk % 3 === 0 ? dialR - 10 : dialR - 6;
          ctx.strokeStyle = tk % 3 === 0 ? '#e2e8f0' : '#64748b';
          ctx.lineWidth = tk % 3 === 0 ? 1.5 : 0.9;
          ctx.beginPath();
          ctx.moveTo(dialX + Math.cos(a) * inner, dialY + Math.sin(a) * inner);
          ctx.lineTo(dialX + Math.cos(a) * (dialR - 3), dialY + Math.sin(a) * (dialR - 3));
          ctx.stroke();
        }
        const needleAng = -Math.PI * 0.5 + clamp(dLmm * 0.52, -1.8, 2.4);
        ctx.strokeStyle = '#f87171';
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
      } else if (state.mode === 'gravesande') {
        const cx = st.x + st.w * 0.39;
        const ringY = benchY - 82;
        const ringR = 34;
        const expandRatio = 1 + mat.alpha * dT * 14;
        const ballR = ringR * 0.985 * clamp(expandRatio, 0.92, 1.18);
        const passed = state.ballY ?? 0;
        const ballY = ringY - 38 + passed * 78;

        // Ağır dökme demir retort standı
        drawContactShadow(ctx, cx - 32, benchY, 72, 8);
        drawMetalRect(ctx, cx - 104, benchY - 12, 128, 12, { radius: 4, base: '#334155' });
        drawMetalRect(ctx, cx - 88, st.y + 68, 11, benchY - st.y - 80, { radius: 3, base: '#64748b' });
        drawMetalRect(ctx, cx - 92, ringY - 8, 20, 16, { radius: 3, base: '#1e293b' });
        drawBrassPin(ctx, cx - 82, ringY, 4);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(cx - 72, ringY); ctx.lineTo(cx - ringR, ringY); ctx.stroke();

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
          passed > 0.65 ? 'GEÇİŞ SERBEST (Büzülmüş)' : 'HALKADA SIKIŞTI (Genleşmiş)',
          passed > 0.65 ? '#34d399' : '#fb923c');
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
          ctx.fillStyle = 'rgba(251, 191, 36, 0.78)';
          ctx.beginPath();
          ctx.ellipse(fx, fy, 9, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(fx - 8, fy); ctx.lineTo(fx - 14, fy - 4); ctx.lineTo(fx - 14, fy + 4); ctx.closePath();
          ctx.fill();
        }

        // Katman sıcaklık etiketleri
        const layers = airT <= 0
          ? ['0 °C (Buz altı)', '+2 °C (Ara katman)', '+4 °C (En yoğun taban)']
          : [`${fmt(airT, 0)} °C (Yüzey)`, `${fmt((airT + 4) * 0.5, 1)} °C (Ara)`, '+4 °C (Taban)'];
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
      const mx = st.x + st.w - 178;
      const my = st.y + 62;
      drawDigitalMeter(ctx, mx, my, 158, 44, { title: 'ANLIK SICAKLIK', value: `${fmt(T, 1)} °C`, accent: '#fb923c' });
      if (state.mode === 'su') {
        const rho = waterDensityKgM3(clamp(T, -6, 20));
        drawDigitalMeter(ctx, mx, my + 54, 158, 44, { title: 'SU YOĞUNLUĞU', value: `${fmt(rho, 2)} kg/m³`, accent: '#38bdf8' });
        drawDigitalMeter(ctx, mx, my + 108, 158, 44, { title: 'TABAN SUYU', value: '+4.0 °C (Korunan)', accent: '#34d399' });
      } else {
        drawDigitalMeter(ctx, mx, my + 54, 158, 44, { title: 'UZAMA MİKTARI', value: `${fmt(dLmm, 3)} mm`, accent: '#34d399' });
        drawDigitalMeter(ctx, mx, my + 108, 158, 44, { title: 'GENLEŞME KATSAYISI', value: `${fmt(mat.alpha * 1e6, 1)}×10⁻⁶ /°C`, accent: mat.accent });
      }
      ctx.restore();
    },
    measure(state) {
      const mat = METALS_EXP[state.material] || METALS_EXP.aluminyum;
      const T = state.mode === 'su' ? clamp(Number(state.targetT) || 0, -6, 20) : Number(state.targetT) || 20;
      const L0 = Number(state.lengthM) || 1.0;
      const dLmm = L0 * mat.alpha * (T - 20) * 1000;
      const rho = waterDensityKgM3(clamp(T, -6, 20));
      return {
        metrics: [
          { label: 'Sıcaklık (T)', value: fmt(T, 1), unit: '°C' },
          { label: state.mode === 'su' ? 'Su Yoğunluğu' : 'Uzama (ΔL)', value: state.mode === 'su' ? fmt(rho, 2) : fmt(dLmm, 3), unit: state.mode === 'su' ? 'kg/m³' : 'mm' },
          { label: 'Ortam / Metal', value: state.mode === 'su' ? 'Su (+4 °C tepe)' : mat.name, unit: '' },
          { label: 'Durum', value: state.mode === 'su' ? (T <= 0 ? 'Yüzey dondu' : 'Sıvı') : (dLmm >= 0 ? 'Genleşme' : 'Büzülme'), unit: '' }
        ],
        headers: ['Düzenek', 'T (°C)', 'ΔL (mm)', 'ρ_su (kg/m³)'],
        row: [state.mode, fmt(T, 1), fmt(dLmm, 3), fmt(rho, 2)],
        plot: state.mode === 'su'
          ? {
              title: 'Suyun Sıcaklığa Bağlı Yoğunluğu (+4 °C Anomalisi)',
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
    title: 'Doppler Olayı: Ses ve Işıkta Frekans Kayması',
    skill: 'FBAB9 • Modelleme ve Veri Yorumlama',
    outcome: 'Hareketli dalga kaynağında dalga cephelerinin sıkışma/seyrelmesini ve algılanan frekans değişimini açıklar.',
    context: 'Yaklaşan ambulans sireninin tizleşmesi, trafik radarının hız ölçümü ve uzak galaksilerin kızıla kayması Doppler olayının sonuçlarıdır.',
    steps: [
      'Tahmin Et: Siren çalan araç gözlemciye yaklaşırken duyulan ses neden tizleşir, uzaklaşırken neden kalınlaşır?',
      'Gözle: Kaynak hızını (v_k) artırarak dalga cephelerinin ön tarafta sıkışmasını ve arka tarafta açılmasını izle.',
      'Açıkla: Kaynak hızı dalga hızına eşitlendiğinde (Mach 1) oluşan şok dalgasını ve gözlemci osiloskobundaki frekans farkını yorumla.'
    ],
    misconception: 'Doppler olayında kaynağın kendi ürettiği frekansın değiştiği sanılır; oysa kaynağın frekansı sabittir, yalnızca gözlemcinin birim zamanda karşıladığı dalga sayısı değişir.',
    boundary: 'Ses hızı 20 °C havada 340 m/s alınır; ışık modu düşük hızlarda göreli olmayan Doppler yaklaşımıyla renksel kaymayı görselleştirir.',
    legend: [
      { color: PALETTE.blue, label: 'Yaklaşan (Yüksek Frekans / Maviye Kayma)' },
      { color: PALETTE.red, label: 'Uzaklaşan (Düşük Frekans / Kızıla Kayma)' },
      { color: PALETTE.amber, label: 'Hareketli Kaynak' }
    ],
    controls: [
      { id: 'vSource', label: 'Kaynak Hızı (v_k)', min: 0, max: 400, step: 10, default: 120, unit: 'm/s' },
      { id: 'f0', label: 'Kaynak Frekansı (f₀)', min: 200, max: 1000, step: 20, default: 440, unit: 'Hz' },
      { id: 'vWave', label: 'Dalga Hızı (v)', min: 250, max: 400, step: 10, default: 340, unit: 'm/s' }
    ],
    presets: [
      { label: 'Durgun Kaynak', values: { vSource: 0, f0: 440, vWave: 340 } },
      { label: 'Ambulans (120 m/s)', values: { vSource: 120, f0: 600, vWave: 340 } },
      { label: 'Ses Duvarı (Mach 1)', values: { vSource: 340, f0: 500, vWave: 340 } }
    ],
    probe: {
      question: 'Sabit 340 m/s ses hızında 68 m/s hızla durgun gözlemciye yaklaşan 400 Hz’lik kaynağın algılanan frekansı kaç Hz olur?',
      options: ['320 Hz', '400 Hz', '500 Hz', '600 Hz'],
      correct: 2,
      explanation: 'Kaynak gözlemciye yaklaşırken dalga boyu %20 kısalır ve gözlemcinin algıladığı frekans 400 × 340 / (340 − 68) = 500 Hz olur.'
    },
    init(state) {
      state.animT = 0;
      state.srcX = 0.16;
      state.emitTimer = 0;
      state.waves = [];
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      const vw = Number(state.vWave) || 340;
      const vs = Number(state.vSource) || 0;
      const mach = vs / vw;
      const vNorm = 0.22;
      state.srcX = (state.srcX ?? 0.16) + mach * vNorm * dts;
      if (state.srcX > 0.90) {
        state.srcX = 0.10;
        state.waves = [];
      }
      if (!Array.isArray(state.waves)) state.waves = [];
      state.emitTimer = (state.emitTimer || 0) - dts;
      const periodVis = clamp(0.28 * (440 / (Number(state.f0) || 440)), 0.12, 0.42);
      if (state.emitTimer <= 0) {
        state.waves.push({ x: state.srcX, r: 0 });
        state.emitTimer = periodVis;
        if (state.waves.length > 26) state.waves.shift();
      }
      for (const w of state.waves) w.r += vNorm * dts;
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab);
      const t = state.animT || 0;
      const vw = Number(state.vWave) || 340;
      const vs = Number(state.vSource) || 0;
      const f0 = Number(state.f0) || 440;
      const mach = vs / vw;
      const fApp = vs < vw ? f0 * vw / (vw - vs) : f0 * 4;
      const fRec = f0 * vw / (vw + vs);

      ctx.save();
      drawStudioBackdrop(ctx, st, mach >= 1 ? '#ef4444' : '#38bdf8', true);
      drawStageHeader(ctx, st.header,
        'Akustik & Elektromanyetik Doppler Dalga Odası',
        { accent: mach >= 1 ? '#ef4444' : '#38bdf8', badge: `FİZ.10.4.6 · Mach ${fmt(mach, 2)}`, dark: true });

      const arenaX = st.x + 18;
      const arenaY = st.y + 54;
      const arenaW = st.w - 36;
      const arenaH = st.h - 148;
      drawInstrumentBezel(ctx, arenaX, arenaY, arenaW, arenaH, mach >= 1 ? '#f87171' : '#38bdf8', '#050d1a');

      ctx.save();
      rrect(ctx, arenaX + 3, arenaY + 3, arenaW - 6, arenaH - 6, 8);
      ctx.clip();

      const cy = arenaY + arenaH * 0.5;
      const sx = arenaX + (state.srcX ?? 0.38) * arenaW;
      // Akustik eksen çizgisi
      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(arenaX, cy); ctx.lineTo(arenaX + arenaW, cy); ctx.stroke();
      ctx.setLineDash([]);

      const waves = Array.isArray(state.waves) && state.waves.length
        ? state.waves
        : Array.from({ length: 8 }, (_, i) => ({ x: clamp((state.srcX ?? 0.45) - i * 0.045 * mach, 0.06, 0.9), r: (i + 1) * 0.06 }));

      // Kızıla / Maviye renk kaymalı dalga cepheleri
      for (const w of waves) {
        const wx = arenaX + w.x * arenaW;
        const wr = w.r * arenaW;
        const alpha = clamp(1 - w.r * 1.15, 0.10, 0.90);
        const wg = ctx.createLinearGradient(wx - wr, cy, wx + wr, cy);
        wg.addColorStop(0, `rgba(248, 113, 113, ${alpha})`);
        wg.addColorStop(0.5, `rgba(56, 189, 248, ${alpha * 0.85})`);
        wg.addColorStop(1, `rgba(96, 165, 250, ${alpha})`);
        ctx.strokeStyle = wg;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(wx, cy, wr, 0, Math.PI * 2); ctx.stroke();
      }

      // Mach konisi + şok parıltısı (v_k >= v)
      if (mach >= 1.0) {
        const halfAng = Math.asin(clamp(1 / mach, 0.15, 1));
        ctx.save();
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 12;
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(sx, cy); ctx.lineTo(sx - 280 * Math.cos(halfAng), cy - 280 * Math.sin(halfAng));
        ctx.moveTo(sx, cy); ctx.lineTo(sx - 280 * Math.cos(halfAng), cy + 280 * Math.sin(halfAng));
        ctx.stroke();
        ctx.restore();
      }

      // Sol ve Sağ Stüdyo Kondenser Mikrofonları
      const drawMic = (mx, col, label, align) => {
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(mx, cy + 10); ctx.lineTo(mx, arenaY + arenaH - 8); ctx.stroke();
        drawShadedSphere(ctx, mx, cy, 10, col);
        ctx.fillStyle = col;
        ctx.font = '700 10px system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.fillText(label, mx + (align === 'left' ? -10 : 10), cy - 18);
      };
      drawMic(arenaX + 26, '#f87171', 'Uzaklaşan (Kızıla)', 'left');
      drawMic(arenaX + arenaW - 26, '#60a5fa', 'Yaklaşan (Maviye)', 'right');

      // Hareketli Siren / Jet aracı gövdesi + yanıp sönen tepe lambası
      ctx.save();
      ctx.translate(sx, cy);
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(16, 0); ctx.lineTo(-12, -10); ctx.lineTo(-8, 0); ctx.lineTo(-12, 10); ctx.closePath();
      ctx.fill(); ctx.stroke();
      const beacon = 0.5 + 0.5 * Math.sin(t * 16);
      ctx.fillStyle = `rgba(251, 191, 36, ${0.5 + beacon * 0.5})`;
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (vs > 0) drawArrowPx(ctx, sx + 18, cy, sx + 18 + clamp(vs * 0.13, 14, 54), cy, '#fbbf24', 2.4);
      ctx.restore();

      // Alt ikiz canlı dalga osiloskobu (Sol: Uzaklaşan seyrek dalga, Sağ: Yaklaşan sık dalga)
      const oscY = arenaY + arenaH + 8;
      const oscH = 34;
      const halfW = (arenaW - 10) * 0.5;
      const drawMiniWave = (ox, col, freqScale, title) => {
        rrect(ctx, ox, oscY, halfW, oscH, 6);
        ctx.fillStyle = '#061322';
        ctx.fill();
        ctx.strokeStyle = rgbaFromHex(col, 0.45);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const u = i / 60;
          const y = oscY + oscH * 0.5 + Math.sin(u * Math.PI * 2 * freqScale - t * 9) * (oscH * 0.30);
          if (i === 0) ctx.moveTo(ox + 6 + u * (halfW - 12), y);
          else ctx.lineTo(ox + 6 + u * (halfW - 12), y);
        }
        ctx.stroke();
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(title, ox + 8, oscY + 11);
      };
      drawMiniWave(arenaX, '#f87171', clamp(2.5 * (fRec / f0), 1.2, 4.5), `UZAKLAŞAN: ${fmt(fRec, 0)} Hz`);
      drawMiniWave(arenaX + halfW + 10, '#60a5fa', clamp(2.5 * (fApp / f0), 2.5, 11), vs < vw ? `YAKLAŞAN: ${fmt(fApp, 0)} Hz` : 'ŞOK DALGASI (MACH ≥ 1)');

      // Alt telemetri şeridi
      const my = oscY + oscH + 6;
      const mw = (st.w - 48) / 3;
      drawDigitalMeter(ctx, st.x + 18, my, mw, 40, { title: 'UZAKLAŞAN FREKANS', value: `${fmt(fRec, 1)} Hz`, accent: '#f87171' });
      drawDigitalMeter(ctx, st.x + 24 + mw, my, mw, 40, { title: 'KAYNAK FREKANSI', value: `${fmt(f0, 0)} Hz`, accent: '#fbbf24' });
      drawDigitalMeter(ctx, st.x + 30 + mw * 2, my, mw, 40, { title: 'YAKLAŞAN FREKANS', value: vs < vw ? `${fmt(fApp, 1)} Hz` : 'ŞOK DALGASI', accent: '#38bdf8' });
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
  proton:   { name: 'Proton (p⁺)',       q: +1, m: 1.0,    color: '#ef4444' },
  electron: { name: 'Elektron (e⁻)',     q: -1, m: 0.18,   color: '#38bdf8' },
  alpha:    { name: 'Alfa (He²⁺)',       q: +2, m: 4.0,    color: '#f59e0b' },
  deuteron: { name: 'Döteryum (²H⁺)',    q: +1, m: 2.0,    color: '#34d399' }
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
      { id: 'rodCharge', label: 'Çubuk Yükü (q)', min: -10, max: 10, step: 1, default: -8, unit: 'nC' },
      { id: 'distance', label: 'Çubuk Uzaklığı (d)', min: 2, max: 20, step: 1, default: 6, unit: 'cm' }
    ],
    presets: [
      { label: 'Negatif Yaklaştırma', values: { chargeMode: 'etki', rodCharge: -8, distance: 5 } },
      { label: 'Pozitif Dokunma', values: { chargeMode: 'dokunma', rodCharge: 8, distance: 2 } },
      { label: 'Topraklı İndüksiyon', values: { chargeMode: 'toprak', rodCharge: -9, distance: 4 } }
    ],
    probe: {
      question: 'Nötr bir elektroskobun topuzuna eksi yüklü ebonit çubuk yaklaştırıldığında yaprakların açılma nedeni nedir?',
      options: [
        'Protonların yapraklara inmesi',
        'Topuzdaki serbest elektronların yapraklara itilmesi',
        'Havadaki iyonların yaprakları çekmesi',
        'Topuzun manyetik alan oluşturması'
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
        ctx.fillStyle = val > 0 ? '#f87171' : '#38bdf8';
        ctx.font = '800 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(val > 0 ? '+' : '−', x, y);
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
      drawMetalRect(ctx, rodEndX - 102, knobY - 10, 102, 20, { radius: 9, base: q < 0 ? '#0284c7' : (q > 0 ? '#dc2626' : '#64748b') });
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
    title: 'Yüklü Parçacığa Manyetik Kuvvet (Lorentz Sapması)',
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
      { id: 'speedV', label: 'Giriş Hızı (v)', min: 1, max: 10, step: 0.5, default: 5, unit: '×10⁵ m/s' },
      { id: 'fieldB', label: 'Manyetik Alan (B)', min: 0.2, max: 2.0, step: 0.1, default: 0.8, unit: 'T' }
    ],
    presets: [
      { label: 'Proton Sapması', values: { particle: 'proton', speedV: 5, fieldB: 0.8 } },
      { label: 'Elektron (Zıt Yön)', values: { particle: 'electron', speedV: 6, fieldB: 0.6 } },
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
      return 1.044 * (p.m / Math.abs(p.q)) * v / B;
    },
    init(state) {
      state.animT = 0;
      state.arcProg = 0;
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      state.arcProg = ((state.arcProg || 0) + dts * 0.52) % 1;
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
      const entryY = chY + chH * 0.5;
      // Sol duvar fosfor dedektör şeridi + parçacık enjektör nozülü
      drawMetalRect(ctx, chX + 20, chY + 12, 12, chH - 24, { radius: 3, base: '#1e293b' });
      drawMetalRect(ctx, chX + 6, entryY - 12, 28, 24, { radius: 4, base: '#475569' });

      const maxRpx = Math.min(chH * 0.43, chW * 0.62);
      const Rpx = clamp(Rcm * 6.5, 20, maxRpx);
      const sgn = Math.sign(p.q);
      const cenX = entryX;
      const cenY = entryY - sgn * Rpx;
      const hitY = entryY - sgn * Rpx * 2;

      // Dedektör vuruş noktası parıltısı
      const hitGlow = ctx.createRadialGradient(entryX, hitY, 1, entryX, hitY, 16);
      hitGlow.addColorStop(0, '#fef08a');
      hitGlow.addColorStop(0.5, rgbaFromHex(p.color, 0.65));
      hitGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hitGlow;
      ctx.beginPath(); ctx.arc(entryX, hitY, 16, 0, Math.PI * 2); ctx.fill();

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

      const mx = st.x + st.w - 174;
      drawDigitalMeter(ctx, mx, st.y + 62, 154, 44, { title: 'YÖRÜNGE YARIÇAPI', value: `${fmt(Rcm, 2)} cm`, accent: p.color });
      drawDigitalMeter(ctx, mx, st.y + 116, 154, 44, { title: 'DEDEKTÖR ÇAPI (2R)', value: `${fmt(Rcm * 2, 2)} cm`, accent: '#fbbf24' });
      drawDigitalMeter(ctx, mx, st.y + 170, 154, 44, { title: 'SAPMA YÖNÜ', value: sgn > 0 ? 'Yukarı (+q)' : 'Aşağı (−q)', accent: '#38bdf8' });
      ctx.restore();
    },
    measure(state) {
      const p = LORENTZ_PARTICLES[state.particle] || LORENTZ_PARTICLES.proton;
      const v = Number(state.speedV) || 5;
      const B = Number(state.fieldB) || 0.8;
      const Rcm = this.radiusCm(state);
      return {
        metrics: [
          { label: 'Yörünge Yarıçapı (R)', value: fmt(Rcm, 2), unit: 'cm' },
          { label: 'Dedektör Çapı (2R)', value: fmt(Rcm * 2, 2), unit: 'cm' },
          { label: 'Parçacık', value: p.name, unit: '' },
          { label: 'Sapma', value: p.q > 0 ? 'Saat yönü tersi' : 'Saat yönü', unit: '' }
        ],
        headers: ['Parçacık', 'v (×10⁵ m/s)', 'B (T)', 'R (cm)'],
        row: [p.name, fmt(v, 1), fmt(B, 1), fmt(Rcm, 2)],
        plot: {
          title: `Yörünge Yarıçapı — ${p.name}`,
          xLabel: 'B (T)',
          yLabel: 'R (cm)',
          xMin: 0.2,
          xMax: 2.0,
          yMin: 0,
          yMax: Math.max(20, Rcm * 1.6),
          color: p.color,
          curveFn: x => this.radiusCm({ ...state, fieldB: x }),
          point: { x: B, y: Rcm }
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
    title: 'Paralel Levhalar, Sığaç ve RC Devresi',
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
      { id: 'areaCm2', label: 'Levha Alanı (A)', min: 20, max: 200, step: 10, default: 100, unit: 'cm²' },
      { id: 'gapMm', label: 'Levha Aralığı (d)', min: 1, max: 10, step: 0.5, default: 2, unit: 'mm' },
      { id: 'voltV', label: 'Kaynak Gerilimi (V₀)', min: 3, max: 24, step: 1, default: 12, unit: 'V' }
    ],
    presets: [
      { label: 'Hava Aralıklı Şarj', values: { swMode: 'sarj', dielectric: 'hava', areaCm2: 100, gapMm: 2, voltV: 12 } },
      { label: 'Seramik Yüksek Sığa', values: { swMode: 'sarj', dielectric: 'seramik', areaCm2: 180, gapMm: 1, voltV: 12 } },
      { label: 'RC Deşarj', values: { swMode: 'desarj', dielectric: 'cam', areaCm2: 120, gapMm: 2, voltV: 12 } }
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
      const V0 = Number(state.voltV) || 12;
      const Q_nC = C_pF * V0 * 1e-3;
      const E_kVm = (V0 / d) / 1000;
      const U_nJ = 0.5 * C_pF * V0 * V0 * 1e-3;
      return { diel, C_pF, Q_nC, E_kVm, U_nJ, V0 };
    },
    init(state) {
      state.animT = 0;
      state.vCap = state.swMode === 'desarj' ? (Number(state.voltV) || 12) : 0;
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      const info = this.capInfo(state);
      const tau = clamp(0.45 + info.C_pF / 900, 0.4, 3.0);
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
      const plateH = clamp(68 + (Number(state.areaCm2) || 100) * 0.42, 74, Math.min(144, chH - 86));
      const gapPx = clamp(28 + (Number(state.gapMm) || 2) * 9.5, 34, 118);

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

      // DC Güç Kaynağı (sol) + Direnç (üst tel)
      drawMetalRect(ctx, leftBus - 16, cy - 24, 32, 48, { radius: 5, base: state.swMode === 'sarj' ? '#1e3a5f' : '#334155' });
      ctx.fillStyle = state.swMode === 'sarj' ? '#34d399' : '#94a3b8';
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.swMode === 'sarj' ? `${info.V0}V` : 'OFF', leftBus, cy + 3);
      // Eksenel seramik direnç (üst telde)
      drawMetalRect(ctx, leftBus + 36, topWire - 7, 46, 14, { radius: 6, base: '#d97706' });
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(leftBus + 46, topWire - 7, 4, 14);
      ctx.fillRect(leftBus + 56, topWire - 7, 4, 14);
      ctx.fillRect(leftBus + 68, topWire - 7, 4, 14);

      // Dielektrik blok + kutuplanmış dipol okları
      drawGlassSlab(ctx, cx - gapPx * 0.45, cy - plateH * 0.46, gapPx * 0.90, plateH * 0.92, { radius: 4 });
      ctx.fillStyle = info.diel.color;
      rrect(ctx, cx - gapPx * 0.45, cy - plateH * 0.46, gapPx * 0.90, plateH * 0.92, 4);
      ctx.fill();

      // Düzgün elektrik alan çizgileri + yüzey yük boncukları
      const nLines = 6;
      for (let i = 0; i < nLines; i++) {
        const ly = cy - plateH * 0.38 + (i * plateH * 0.76) / (nLines - 1);
        drawArrowPx(ctx, cx - gapPx * 0.42, ly, cx + gapPx * 0.42, ly, `rgba(56,189,248,${0.16 + frac * 0.78})`, 1.8);
      }
      drawMetalRect(ctx, cx - gapPx * 0.5 - 12, cy - plateH * 0.5, 12, plateH, { radius: 3, base: '#ef4444' });
      drawMetalRect(ctx, cx + gapPx * 0.5, cy - plateH * 0.5, 12, plateH, { radius: 3, base: '#3b82f6' });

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
      ctx.save();
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 7;
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const u = i / 50;
        const val = state.swMode === 'sarj' ? 1 - Math.exp(-u * 4.2) : Math.exp(-u * 4.2);
        const px = scX + 10 + u * (scW - 20);
        const py = scY + scH - 10 - val * (scH - 24);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      const dotU = (t * 0.35) % 1;
      const dotVal = state.swMode === 'sarj' ? 1 - Math.exp(-dotU * 4.2) : Math.exp(-dotU * 4.2);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(scX + 10 + dotU * (scW - 20), scY + scH - 10 - dotVal * (scH - 24), 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(state.swMode === 'sarj' ? 'ŞARJ EĞRİSİ V_C(t)' : 'DEŞARJ EĞRİSİ V_C(t)', scX + 12, scY + 15);

      drawDigitalMeter(ctx, scX, scY + 100, scW, 42, { title: 'SIĞA (C)', value: `${fmt(info.C_pF, 1)} pF`, accent: '#a78bfa' });
      drawDigitalMeter(ctx, scX, scY + 148, scW, 42, { title: 'ANLIK GERİLİM', value: `${fmt(vNow, 2)} V`, accent: '#34d399' });
      drawDigitalMeter(ctx, scX, scY + 196, scW, 42, { title: 'ELEKTRİK ALAN', value: `${fmt(info.E_kVm * frac, 2)} kV/m`, accent: '#38bdf8' });
      ctx.restore();
    },
    measure(state) {
      const info = this.capInfo(state);
      return {
        metrics: [
          { label: 'Sığa (C)', value: fmt(info.C_pF, 1), unit: 'pF' },
          { label: 'Depolanan Yük', value: fmt(info.Q_nC, 2), unit: 'nC' },
          { label: 'Elektrik Alan', value: fmt(info.E_kVm, 2), unit: 'kV/m' },
          { label: 'Enerji (U)', value: fmt(info.U_nJ, 2), unit: 'nJ' }
        ],
        headers: ['Dielektrik', 'A (cm²)', 'd (mm)', 'C (pF)', 'U (nJ)'],
        row: [info.diel.name, fmt(state.areaCm2, 0), fmt(state.gapMm, 1), fmt(info.C_pF, 1), fmt(info.U_nJ, 2)],
        plot: {
          title: 'Levha Aralığına Göre Sığa (C)',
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
      { id: 'semiMajorAU', label: 'Yarı Büyük Eksen (a)', min: 0.5, max: 3.0, step: 0.1, default: 1.4, unit: 'AU' },
      { id: 'ecc', label: 'Dışmerkezlik (e)', min: 0.0, max: 0.70, step: 0.05, default: 0.45, unit: '' }
    ],
    presets: [
      { label: 'Dairesel Yörünge (e=0)', values: { semiMajorAU: 1.0, ecc: 0.0 } },
      { label: 'Eliptik Gezegen (e=0,45)', values: { semiMajorAU: 1.4, ecc: 0.45 } },
      { label: 'Kuyruklu Yıldız (e=0,70)', values: { semiMajorAU: 2.2, ecc: 0.70 } }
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
      const st = getStageLayout(lab);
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
      const aPx = Math.min(obsW * 0.38, obsH * 0.40) * (0.58 + 0.14 * a);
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
      drawShadedSphere(ctx, starX, cy, 13, '#fbbf24');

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
      drawShadedSphere(ctx, px, py, 8.5, '#38bdf8');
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
          xMax: 3.0,
          yMin: 0,
          yMax: 5.5,
          color: PALETTE.amber,
          curveFn: x => Math.pow(Math.max(0.2, x), 1.5),
          point: { x: a, y: T }
        }
      };
    }
  }
];
