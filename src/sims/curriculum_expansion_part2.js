/**
 * TYMM Fizik Laboratuvarı — Müfredat Genişletme Paketi (Bölüm 2: 12. Sınıf — PRO STÜDYO)
 *  - FİZ.12.1.1-makineler : Basit Makineler Tezgâhı (Kaldıraç, Makara, Eğik Düzlem, Çıkrık)
 *  - FİZ.12.2.2-bhh       : ★ Basit Harmonik Hareket (BHH) ve Faz Çemberi (Fen Lisesi)
 *  - FİZ.12.4.2-compton   : ★ Compton Saçılması ve de Broglie Madde Dalgaları (Fen Lisesi)
 */
import { clamp, fmt } from '../core/math.js';
import { PALETTE } from '../core/canvas2d.js';
import {
  drawArrowPx,
  drawAtmosphere,
  drawBrassPin,
  drawContactShadow,
  drawDigitalMeter,
  drawMetalRect,
  drawShadedSphere,
  drawWoodBox,
  rgbaFromHex,
  rrect
} from './enrichment_helpers.js';
import { getStageLayout, drawStageHeader } from './grade9/g9_visual_kit.js';

function drawStudioBackdrop(ctx, st, accent, isDark = true) {
  drawAtmosphere(
    ctx, st.x, st.y, st.w, st.h,
    isDark ? '#070e1c' : '#e8eef6',
    isDark ? '#0c1628' : '#dde6f2',
    isDark ? '#111d32' : '#d1ddeb',
    0.52
  );
  ctx.save();
  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.06)' : 'rgba(15,23,42,0.05)';
  ctx.lineWidth = 1;
  for (let gx = st.x + 28; gx < st.x + st.w; gx += 36) {
    ctx.beginPath(); ctx.moveTo(gx, st.y + 44); ctx.lineTo(gx, st.y + st.h - 14); ctx.stroke();
  }
  for (let gy = st.y + 52; gy < st.y + st.h - 14; gy += 36) {
    ctx.beginPath(); ctx.moveTo(st.x + 12, gy); ctx.lineTo(st.x + st.w - 12, gy); ctx.stroke();
  }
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
  [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]].forEach(([bx, by]) => {
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(bx, by, 2.4, 0, Math.PI * 2); ctx.fill();
  });
}

function drawPulleyWheel(ctx, x, y, r, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath(); ctx.moveTo(-Math.cos(a) * (r - 4), -Math.sin(a) * (r - 4));
    ctx.lineTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4)); ctx.stroke();
  }
  drawBrassPin(ctx, 0, 0, 4);
  ctx.restore();
}

export const G12_EXPANSION_SIMS = [
  // ===========================================================================
  // 1. FİZ.12.1.1-makineler : Basit Makineler Tezgâhı (PRO STÜDYO)
  // ===========================================================================
  {
    code: 'FİZ.12.1.1-makineler',
    outcomeCode: 'FİZ.12.1.1',
    supplementary: true,
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Basit Makineler Tezgâhı (Kaldıraç, Makara, Eğik Düzlem, Çıkrık)',
    skill: 'FBAB8 • Deney Yapma ve Çıkarım',
    outcome: 'Kaldıraç, makara/palanga, eğik düzlem ve çıkrık düzeneklerinde kuvvet kazancı, yoldan kayıp ve mekanik verim ilişkisini analiz eder.',
    context: 'İnşaat vinçleri, el arabaları, kuyu çıkrıkları ve yük rampaları kuvvetten kazanç sağlarken aynı oranda yoldan kaybettirerek iş ilkesine uyar.',
    steps: [
      'Tahmin Et: Kuvvetten 3 kat kazanç sağlayan bir kaldıraç veya palangada işten de kazanç sağlanır mı?',
      'Gözle: Düzenek türünü, kuvvet kolunu/ip sayısını ve sürtünme verimini değiştirip uygulanan kuvvet ile çekme yolunu karşılaştır.',
      'Açıkla: Sürtünme arttığında kuvvet kazancı ile mekanik verimin neden düştüğünü enerji korunumuyla açıkla.'
    ],
    misconception: 'Basit makinelerin işten veya enerjiden kazanç sağladığı sanılır; oysa hiçbir basit makine işten kazanç sağlamaz, yalnızca kuvvetin büyüklüğünü veya yönünü değiştirir.',
    boundary: 'Kaldıraç çubuğu ve iplerin ağırlığı ihmal edilir; sürtünme kaybı tekil mekanik verim (η) parametresiyle modellenir.',
    legend: [
      { color: PALETTE.emerald, label: 'Uygulanan Kuvvet (F)' },
      { color: PALETTE.amber, label: 'Yük Ağırlığı (P)' },
      { color: PALETTE.cyan, label: 'Kuvvet Kazancı' }
    ],
    controls: [
      {
        id: 'machine',
        type: 'select',
        label: 'Basit Makine Türü',
        default: 'kaldirac',
        options: [
          { value: 'kaldirac', label: 'Çift Taraflı Kaldıraç' },
          { value: 'palanga', label: 'Hareketli Makara / Palanga' },
          { value: 'egik', label: 'Eğik Düzlem Rampası' },
          { value: 'cikrik', label: 'Çıkrık (Kuyu Silindiri)' }
        ]
      },
      { id: 'loadN', label: 'Yük Ağırlığı (P)', min: 20, max: 200, step: 10, default: 120, unit: 'N' },
      { id: 'ratio', label: 'Mekanik Oran (İdeal Kazanç)', min: 1.5, max: 5.0, step: 0.5, default: 3.0, unit: '×' },
      { id: 'effPct', label: 'Mekanik Verim (η)', min: 60, max: 100, step: 5, default: 90, unit: '%' }
    ],
    presets: [
      { label: 'Kaldıraç (3×)', values: { machine: 'kaldirac', loadN: 120, ratio: 3.0, effPct: 95 } },
      { label: 'Palanga (4 İp)', values: { machine: 'palanga', loadN: 160, ratio: 4.0, effPct: 85 } },
      { label: 'Eğik Düzlem', values: { machine: 'egik', loadN: 100, ratio: 2.5, effPct: 80 } },
      { label: 'Çıkrık (3,5×)', values: { machine: 'cikrik', loadN: 140, ratio: 3.5, effPct: 90 } }
    ],
    probe: {
      question: 'İdeal kuvvet kazancı 4 olan sürtünmesiz bir palangada 120 N’luk yükü 1 m yukarı kaldırmak için ip kaç metre çekilmelidir?',
      options: ['0,25 m', '1 m', '2 m', '4 m'],
      correct: 3,
      explanation: 'Kuvvetten 4 kat kazanç sağlandığında yoldan 4 kat kayıp olur; yükün 1 m yükselmesi için ip 4 m çekilir.'
    },
    mechCalc(state) {
      const P = Number(state.loadN) || 120;
      const idealMA = Math.max(1, Number(state.ratio) || 3);
      const eta = clamp((Number(state.effPct) || 90) / 100, 0.5, 1);
      const realMA = idealMA * eta;
      const F = P / realMA;
      const pullDist = idealMA;
      return { P, idealMA, eta, realMA, F, pullDist };
    },
    init(state) {
      state.animT = 0;
      state.liftPhase = 0;
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      state.liftPhase = 0.5 + 0.46 * Math.sin(state.animT * 1.4);
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab);
      const t = state.animT || 0;
      const mc = this.mechCalc(state);
      const lift = state.liftPhase ?? 0.5;

      ctx.save();
      drawStudioBackdrop(ctx, st, '#f59e0b', lab.isDark);
      drawStageHeader(ctx, st.header,
        'Endüstriyel Basit Makineler ve Kuvvet Kazancı Tezgâhı',
        { accent: '#f59e0b', badge: 'FİZ.12.1.1 · Mekanik Sistemler', dark: lab.isDark });

      const benchY = st.y + st.h - 42;
      drawWoodBox(ctx, st.x + 16, benchY, st.w - 32, 28, { radius: 6 });

      const cx = st.x + st.w * 0.35;
      const cy = benchY - 82;

      if (state.machine === 'kaldirac') {
        const tilt = (lift - 0.5) * 0.26;
        const armL = 58;
        const armR = clamp(armL * (mc.idealMA * 0.62), 76, 168);
        drawContactShadow(ctx, cx, benchY, 44, 7);
        // Çelik destek prizması
        const triG = ctx.createLinearGradient(cx - 24, cy, cx + 24, benchY);
        triG.addColorStop(0, '#94a3b8'); triG.addColorStop(1, '#334155');
        ctx.fillStyle = triG;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 24, benchY); ctx.lineTo(cx + 24, benchY); ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        drawMetalRect(ctx, -armL - 14, -8, armL + armR + 28, 16, { radius: 4, base: '#cbd5e1' });
        // Cetvel bölmeleri
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.1;
        for (let tx = -armL; tx <= armR; tx += 18) {
          ctx.beginPath(); ctx.moveTo(tx, -8); ctx.lineTo(tx, -1); ctx.stroke();
        }
        drawBrassPin(ctx, 0, 0, 6);
        // Dökme pirinç yük bloğu (P)
        drawMetalRect(ctx, -armL - 18, -46, 38, 38, { radius: 5, base: '#d97706' });
        ctx.fillStyle = '#fef3c7';
        ctx.font = '800 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${mc.P}N`, -armL + 1, -24);
        ctx.restore();

        // Sağ uçta yaylı dinamometre çekişi (F)
        const fx = cx + Math.cos(tilt) * armR;
        const fy = cy + Math.sin(tilt) * armR;
        drawMetalRect(ctx, fx - 9, fy + 8, 18, 34, { radius: 6, base: '#1e293b' });
        ctx.fillStyle = '#34d399';
        ctx.fillRect(fx - 3, fy + 14, 6, clamp((mc.F / 120) * 20, 6, 22));
        drawArrowPx(ctx, fx, fy + 44, fx, fy + 68, '#34d399', 2.8);
      } else if (state.machine === 'palanga') {
        const topY = st.y + 70;
        const loadY = topY + 124 - lift * 44;
        // Perçinli çelik portal kiriş
        drawMetalRect(ctx, cx - 92, topY - 12, 184, 14, { radius: 3, base: '#475569' });
        drawMetalRect(ctx, cx - 88, topY + 2, 12, benchY - topY - 2, { radius: 2, base: '#334155' });
        drawMetalRect(ctx, cx + 76, topY + 2, 12, benchY - topY - 2, { radius: 2, base: '#334155' });
        drawPulleyWheel(ctx, cx, topY + 20, 19, t * 2.4);
        drawPulleyWheel(ctx, cx, loadY - 28, 19, -t * 2.4);

        const ropes = Math.max(2, Math.round(mc.idealMA));
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.4;
        for (let r = 0; r < ropes; r++) {
          const rx = cx - 15 + (r * 30) / Math.max(1, ropes - 1);
          ctx.beginPath(); ctx.moveTo(rx, topY + 20); ctx.lineTo(rx, loadY - 28); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(cx + 19, topY + 20); ctx.lineTo(cx + 58, topY + 94 + lift * 22); ctx.stroke();
        drawArrowPx(ctx, cx + 58, topY + 94 + lift * 22, cx + 58, topY + 132 + lift * 22, '#34d399', 2.8);

        drawMetalRect(ctx, cx - 24, loadY - 8, 48, 38, { radius: 5, base: '#d97706' });
        ctx.fillStyle = '#fef3c7';
        ctx.font = '800 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${mc.P}N`, cx, loadY + 15);
      } else if (state.machine === 'egik') {
        const baseW = 224;
        const rampH = clamp(baseW / mc.idealMA, 42, 134);
        const rx0 = cx - 102;
        const rampG = ctx.createLinearGradient(rx0, benchY - rampH, rx0 + baseW, benchY);
        rampG.addColorStop(0, '#475569'); rampG.addColorStop(1, '#1e293b');
        ctx.fillStyle = rampG;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(rx0, benchY); ctx.lineTo(rx0 + baseW, benchY); ctx.lineTo(rx0 + baseW, benchY - rampH); ctx.closePath();
        ctx.fill(); ctx.stroke();
        const ang = Math.atan2(rampH, baseW);
        // Açı yayı
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(rx0, benchY, 34, -ang, 0); ctx.stroke();

        // Tekerlekli deney arabası + çekme kablosu
        const bx = rx0 + baseW * (0.18 + lift * 0.56);
        const by = benchY - rampH * (0.18 + lift * 0.56);
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-ang);
        drawMetalRect(ctx, -22, -32, 44, 24, { radius: 5, base: '#d97706' });
        drawPulleyWheel(ctx, -13, -6, 6, lift * 8);
        drawPulleyWheel(ctx, 13, -6, 6, lift * 8);
        drawArrowPx(ctx, 22, -20, 66, -20, '#34d399', 2.8);
        ctx.restore();
      } else {
        // Çıkrık — Ahşap/çelik A-şasi + sarılı halatlı tambur + dönen kol
        const rDrum = 24;
        const rCrank = clamp(rDrum * (mc.idealMA * 0.66), 38, 84);
        const spin = t * 2.1;
        drawMetalRect(ctx, cx - 8, cy - 16, 16, benchY - (cy - 16), { radius: 3, base: '#475569' });
        ctx.strokeStyle = 'rgba(56,189,248,0.45)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx, cy - 16, rCrank, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        drawPulleyWheel(ctx, cx, cy - 16, rDrum, spin);

        const hx = cx + Math.cos(spin) * rCrank;
        const hy = cy - 16 + Math.sin(spin) * rCrank;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.lineTo(hx, hy); ctx.stroke();
        drawShadedSphere(ctx, hx, hy, 8, '#34d399');

        const loadY = cy + 36 - lift * 32;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(cx - rDrum, cy - 16); ctx.lineTo(cx - rDrum, loadY); ctx.stroke();
        drawMetalRect(ctx, cx - rDrum - 18, loadY, 36, 30, { radius: 5, base: '#d97706' });
      }

      const mx = st.x + st.w - 178;
      drawDigitalMeter(ctx, mx, st.y + 62, 158, 42, { title: 'GEREKLİ KUVVET (F)', value: `${fmt(mc.F, 1)} N`, accent: '#34d399' });
      drawDigitalMeter(ctx, mx, st.y + 112, 158, 42, { title: 'GERÇEK KAZANÇ', value: `${fmt(mc.realMA, 2)}×`, accent: '#38bdf8' });
      drawDigitalMeter(ctx, mx, st.y + 162, 158, 42, { title: 'ÇEKİLEN YOL (1 m)', value: `${fmt(mc.pullDist, 1)} m`, accent: '#fbbf24' });
      ctx.restore();
    },
    measure(state) {
      const mc = this.mechCalc(state);
      return {
        metrics: [
          { label: 'Uygulanan Kuvvet (F)', value: fmt(mc.F, 1), unit: 'N' },
          { label: 'Gerçek Kazanç', value: fmt(mc.realMA, 2), unit: '×' },
          { label: 'Çekilen Yol (h=1 m)', value: fmt(mc.pullDist, 1), unit: 'm' },
          { label: 'Verim (η)', value: fmt(mc.eta * 100, 0), unit: '%' }
        ],
        headers: ['Makine', 'P (N)', 'İdeal Oran', 'F (N)', 'Verim (%)'],
        row: [state.machine, fmt(mc.P, 0), fmt(mc.idealMA, 1), fmt(mc.F, 1), fmt(mc.eta * 100, 0)],
        plot: {
          title: 'Mekanik Orana Göre Uygulanan Kuvvet (F)',
          xLabel: 'İdeal Kazanç',
          yLabel: 'F (N)',
          xMin: 1.5,
          xMax: 5.0,
          yMin: 0,
          yMax: mc.P,
          color: PALETTE.emerald,
          curveFn: x => mc.P / (Math.max(1, x) * mc.eta),
          point: { x: mc.idealMA, y: mc.F }
        }
      };
    }
  },

  // ===========================================================================
  // 2. FİZ.12.2.2-bhh : ★ Basit Harmonik Hareket ve Faz Çemberi (PRO STÜDYO)
  // ===========================================================================
  {
    code: 'FİZ.12.2.2-bhh',
    outcomeCode: 'FİZ.12.2.2',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: 'TYMM 12.2 Enerji — ★ Fen Lisesi Zenginleştirme: Basit harmonik hareket, faz çemberi ve vektör ilişkileri',
    grade: 12,
    theme: 'Enerji',
    mode: '2d',
    title: 'Basit Harmonik Hareket (BHH) ve Faz Çemberi',
    skill: 'FBAB9 • Modelleme ve Grafik Yorumlama',
    outcome: 'Basit harmonik hareketi düzgün çembersel hareketin izdüşümüyle ilişkilendirerek uzanım, hız ve geri çağırıcı ivme vektörlerini analiz eder.',
    context: 'Yay–kütle salınıcıları, atomik titreşimler ve sismometreler geri çağırıcı kuvvetin uzanımla orantılı olduğu basit harmonik hareket yapar.',
    steps: [
      'Tahmin Et: Salınıcı denge konumundan (x = 0) geçerken hız ve ivme büyüklükleri ne olur? Genlik uçlarında durum nasıldır?',
      'Gözle: Soldaki faz çemberindeki dönen noktanın izdüşümüyle sağdaki yay–kütle bloğunun eşzamanlı hareketini ve vektörleri izle.',
      'Açıkla: Yay sabiti (k) artırıldığında veya kütle (m) büyütüldüğünde periyot ve maksimum hızın nasıl değiştiğini açıkla.'
    ],
    misconception: 'Uç noktalarda hız sıfır olduğu için ivmenin de sıfır olduğu sanılır; oysa uç noktalarda geri çağırıcı kuvvet ve ivme maksimumdur.',
    boundary: 'Sürtünmesiz yatay düzlemde ideal Hooke yayı varsayılır.',
    legend: [
      { color: PALETTE.cyan, label: 'Uzanım (x)' },
      { color: PALETTE.emerald, label: 'Hız (v)' },
      { color: PALETTE.red, label: 'Geri Çağırıcı İvme (a)' }
    ],
    controls: [
      { id: 'ampCm', label: 'Genlik (A)', min: 4, max: 20, step: 1, default: 12, unit: 'cm' },
      { id: 'kSpring', label: 'Yay Sabiti (k)', min: 10, max: 100, step: 5, default: 40, unit: 'N/m' },
      { id: 'massKg', label: 'Kütle (m)', min: 0.5, max: 5.0, step: 0.5, default: 1.0, unit: 'kg' }
    ],
    presets: [
      { label: 'Standart Salınım', values: { ampCm: 12, kSpring: 40, massKg: 1.0 } },
      { label: 'Sert Yay (Yüksek ω)', values: { ampCm: 10, kSpring: 90, massKg: 1.0 } },
      { label: 'Ağır Kütle (Yavaş)', values: { ampCm: 16, kSpring: 20, massKg: 4.0 } }
    ],
    probe: {
      question: 'Basit harmonik hareket yapan bir cisim denge konumundan geçerken hangi nicelik sıfırdır?',
      options: ['Sürat', 'Kinetik enerji', 'Geri çağırıcı ivme', 'Momentum'],
      correct: 2,
      explanation: 'Denge konumunda uzanım x = 0 olduğundan geri çağırıcı kuvvet ve ivme sıfır, hız ve kinetik enerji ise maksimumdur.'
    },
    shmParams(state) {
      const A = (Number(state.ampCm) || 12) / 100;
      const k = Number(state.kSpring) || 40;
      const m = Math.max(0.2, Number(state.massKg) || 1.0);
      const omega = Math.sqrt(k / m);
      const T = (2 * Math.PI) / omega;
      const vMax = omega * A;
      const aMax = omega * omega * A;
      return { A, k, m, omega, T, vMax, aMax };
    },
    init(state) {
      state.animT = 0;
      state.phase = 0;
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      const { omega } = this.shmParams(state);
      state.phase = ((state.phase || 0) + omega * 0.45 * dts) % (Math.PI * 2);
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab);
      const p = this.shmParams(state);
      const ph = state.phase || 0;
      const x = p.A * Math.cos(ph);
      const v = -p.vMax * Math.sin(ph);
      const a = -p.aMax * Math.cos(ph);

      ctx.save();
      drawStudioBackdrop(ctx, st, '#38bdf8', true);
      drawStageHeader(ctx, st.header,
        'Senkronize Faz Çemberi, Hava Rayı ve 3 Kanallı BHH Osiloskobu',
        { accent: '#38bdf8', badge: 'FİZ.12.2.2 · ★ Fen Lisesi', dark: true });

      // Sol: Anodize Aydınlatmalı Faz Çemberi Paneli
      const leftW = Math.min(182, st.w * 0.30);
      const topH = st.h - 134;
      drawInstrumentBezel(ctx, st.x + 16, st.y + 54, leftW, topH, '#fbbf24', '#06111f');
      const fcX = st.x + 16 + leftW * 0.5;
      const fcY = st.y + 54 + topH * 0.5;
      const rPx = clamp((Number(state.ampCm) || 12) * 2.8, 22, Math.min(leftW, topH) * 0.36);

      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(fcX - rPx - 12, fcY); ctx.lineTo(fcX + rPx + 12, fcY);
      ctx.moveTo(fcX, fcY - rPx - 12); ctx.lineTo(fcX, fcY + rPx + 12); ctx.stroke();
      ctx.strokeStyle = 'rgba(251,191,36,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(fcX, fcY, rPx, 0, Math.PI * 2); ctx.stroke();

      const pegX = fcX + Math.cos(ph) * rPx;
      const pegY = fcY - Math.sin(ph) * rPx;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(fcX, fcY); ctx.lineTo(pegX, pegY); ctx.stroke();
      // Yatay izdüşüm lazer çizgisi
      ctx.strokeStyle = 'rgba(251,191,36,0.55)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(pegX, pegY); ctx.lineTo(pegX, fcY); ctx.stroke();
      ctx.setLineDash([]);
      drawShadedSphere(ctx, pegX, pegY, 7, '#fbbf24');
      drawShadedSphere(ctx, pegX, fcY, 4.5, '#38bdf8');

      // Sağ Üst: Sürtünmesiz Hava Rayı + 3B Sarmal Yay + Kütle Bloğu
      const rightX = st.x + 24 + leftW;
      const rightW = st.w - leftW - 40;
      const railH = topH * 0.56;
      drawInstrumentBezel(ctx, rightX, st.y + 54, rightW, railH, '#38bdf8', '#061322');
      const railY = st.y + 54 + railH * 0.52;
      const wallX = rightX + 26;
      const eqX = rightX + rightW * 0.55;
      const maxAmpPx = Math.min(rightW * 0.30, 82);
      const blockX = eqX + (x / Math.max(0.01, p.A)) * maxAmpPx;

      // Hava rayı + denge çizgisi (x=0)
      drawMetalRect(ctx, rightX + 16, railY + 22, rightW - 32, 8, { radius: 3, base: '#475569' });
      ctx.strokeStyle = 'rgba(251,191,36,0.45)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(eqX, railY - 34); ctx.lineTo(eqX, railY + 24); ctx.stroke();
      ctx.setLineDash([]);
      drawMetalRect(ctx, wallX - 12, railY - 30, 12, 54, { radius: 2, base: '#64748b' });

      // Çift katmanlı metalik sarmal yay
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(wallX, railY);
      const coils = 12;
      const span = Math.max(24, blockX - 20 - wallX);
      for (let i = 1; i < coils; i++) {
        ctx.lineTo(wallX + (span * i) / coils, railY + (i % 2 === 0 ? -11 : 11));
      }
      ctx.lineTo(blockX - 20, railY);
      ctx.stroke();

      drawMetalRect(ctx, blockX - 20, railY - 20, 40, 40, { radius: 6, base: '#0284c7' });
      const vArrow = clamp((v / Math.max(0.01, p.vMax)) * 46, -46, 46);
      const aArrow = clamp((a / Math.max(0.01, p.aMax)) * 46, -46, 46);
      if (Math.abs(vArrow) > 3) drawArrowPx(ctx, blockX, railY - 27, blockX + vArrow, railY - 27, '#34d399', 2.6);
      if (Math.abs(aArrow) > 3) drawArrowPx(ctx, blockX, railY + 34, blockX + aArrow, railY + 34, '#f87171', 2.6);

      // Sağ Alt: 3 Kanallı Canlı BHH Osiloskobu (x, v, a)
      const oscY = st.y + 62 + railH;
      const oscH = topH - railH - 8;
      drawInstrumentBezel(ctx, rightX, oscY, rightW, oscH, '#34d399', '#040e19');
      const plotTrace = (fn, col) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        for (let i = 0; i <= 70; i++) {
          const u = i / 70;
          const val = fn(ph - (1 - u) * Math.PI * 2.5);
          const px = rightX + 10 + u * (rightW - 20);
          const py = oscY + oscH * 0.5 - val * (oscH * 0.34);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };
      plotTrace(th => Math.cos(th), '#38bdf8');
      plotTrace(th => -Math.sin(th), '#34d399');
      plotTrace(th => -Math.cos(th), '#f87171');

      const my = st.y + st.h - 56;
      const mw = (st.w - 52) / 4;
      drawDigitalMeter(ctx, st.x + 16, my, mw, 42, { title: 'PERİYOT (T)', value: `${fmt(p.T, 2)} s`, accent: '#fbbf24' });
      drawDigitalMeter(ctx, st.x + 22 + mw, my, mw, 42, { title: 'UZANIM (x)', value: `${fmt(x * 100, 1)} cm`, accent: '#38bdf8' });
      drawDigitalMeter(ctx, st.x + 28 + mw * 2, my, mw, 42, { title: 'HIZ (v)', value: `${fmt(v, 2)} m/s`, accent: '#34d399' });
      drawDigitalMeter(ctx, st.x + 34 + mw * 3, my, mw, 42, { title: 'İVME (a)', value: `${fmt(a, 1)} m/s²`, accent: '#f87171' });
      ctx.restore();
    },
    measure(state) {
      const p = this.shmParams(state);
      return {
        metrics: [
          { label: 'Periyot (T)', value: fmt(p.T, 2), unit: 's' },
          { label: 'Açısal Frekans (ω)', value: fmt(p.omega, 2), unit: 'rad/s' },
          { label: 'Maksimum Hız', value: fmt(p.vMax, 2), unit: 'm/s' },
          { label: 'Maksimum İvme', value: fmt(p.aMax, 1), unit: 'm/s²' }
        ],
        headers: ['A (cm)', 'k (N/m)', 'm (kg)', 'T (s)', 'v_max (m/s)'],
        row: [fmt(state.ampCm, 0), fmt(p.k, 0), fmt(p.m, 1), fmt(p.T, 2), fmt(p.vMax, 2)],
        plot: {
          title: 'Kütleye Göre Salınım Periyodu (T)',
          xLabel: 'm (kg)',
          yLabel: 'T (s)',
          xMin: 0.5,
          xMax: 5.0,
          yMin: 0,
          yMax: Math.max(3, 2 * Math.PI * Math.sqrt(5 / p.k) * 1.15),
          color: PALETTE.cyan,
          curveFn: x => 2 * Math.PI * Math.sqrt(Math.max(0.1, x) / p.k),
          point: { x: p.m, y: p.T }
        }
      };
    }
  },

  // ===========================================================================
  // 3. FİZ.12.4.2-compton : ★ Compton Saçılması & de Broglie (PRO STÜDYO)
  // ===========================================================================
  {
    code: 'FİZ.12.4.2-compton',
    outcomeCode: 'FİZ.12.4.2',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: 'TYMM 12.4 Madde ve Doğası — ★ Fen Lisesi Zenginleştirme: Compton saçılması ve de Broglie madde dalgaları',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    title: 'Compton Saçılması ve de Broglie Madde Dalgaları',
    skill: 'FBAB9 • Modelleme ve Kanıt Değerlendirme',
    outcome: 'Compton saçılmasında fotonun dalga boyu kaymasını momentum korunumuyla açıklar ve hızlandırılmış elektronların de Broglie dalga boyunu inceler.',
    context: 'Compton olayı ışığın tanecik gibi momentum taşıdığını, elektron kırınımı ise madde parçacıklarının dalga özelliği gösterdiğini kanıtlar.',
    steps: [
      'Tahmin Et: X ışını fotonu durgun elektrona çarpıp 90° veya 180° saçıldığında dalga boyu kısalır mı yoksa uzar mı?',
      'Gözle: Saçılma açısını (θ) artırarak saçılan fotonun dalga boyundaki artışı ve geri tepen elektronu izle; ardından de Broglie moduna geç.',
      'Açıkla: Hızlandırıcı gerilim (V) artırıldığında elektronların de Broglie dalga boyunun neden küçüldüğünü ve kırınım halkalarının nasıl daraldığını açıkla.'
    ],
    misconception: 'Compton saçılmasında fotonun süratinin azaldığı sanılır; oysa saçılan foton hâlâ ışık hızıyla (c) gider, yalnızca enerjisi azaldığı için dalga boyu uzar.',
    boundary: 'Compton dalga boyu λ_C = 0,00243 nm alınır; de Broglie modunda göreli olmayan elektron hızlandırıcısı modellenir.',
    legend: [
      { color: PALETTE.violet, label: 'Gelen X-Işını Fotonu (λ₀)' },
      { color: PALETTE.amber, label: 'Saçılan Foton (λ′ > λ₀)' },
      { color: PALETTE.cyan, label: 'Geri Tepen / Kırınan Elektron' }
    ],
    controls: [
      {
        id: 'qMode',
        type: 'select',
        label: 'Kuantum Deneyi',
        default: 'compton',
        options: [
          { value: 'compton', label: 'Compton Foton–Elektron Saçılması' },
          { value: 'debroglie', label: 'de Broglie Elektron Kırınımı' }
        ]
      },
      { id: 'thetaDeg', label: 'Saçılma Açısı (θ)', min: 15, max: 180, step: 5, default: 90, unit: '°', visibleWhen: st => st.qMode === 'compton' },
      { id: 'lambda0Pm', label: 'Gelen Dalga Boyu (λ₀)', min: 20, max: 120, step: 5, default: 50, unit: 'pm', visibleWhen: st => st.qMode === 'compton' },
      { id: 'accVolt', label: 'Hızlandırıcı Gerilim (V)', min: 50, max: 1000, step: 50, default: 250, unit: 'V', visibleWhen: st => st.qMode === 'debroglie' }
    ],
    presets: [
      { label: '90° Compton Saçılması', values: { qMode: 'compton', thetaDeg: 90, lambda0Pm: 50, accVolt: 250 } },
      { label: '180° Geri Saçılma', values: { qMode: 'compton', thetaDeg: 180, lambda0Pm: 50, accVolt: 250 } },
      { label: 'de Broglie (250 V)', values: { qMode: 'debroglie', thetaDeg: 90, lambda0Pm: 50, accVolt: 250 } }
    ],
    probe: {
      question: 'Compton saçılmasında fotonun dalga boyundaki artış (Δλ) hangi saçılma açısında en büyük olur?',
      options: ['0°', '45°', '90°', '180°'],
      correct: 3,
      explanation: 'Δλ = λ_C (1 − cos θ) ifadesi θ = 180° (tam geri saçılma) açısında cos 180° = −1 olduğundan maksimum değerine (2λ_C ≈ 4,86 pm) ulaşır.'
    },
    quantumCalc(state) {
      const lamC = 2.426;
      const thRad = ((Number(state.thetaDeg) || 90) * Math.PI) / 180;
      const lam0 = Number(state.lambda0Pm) || 50;
      const dLam = lamC * (1 - Math.cos(thRad));
      const lamPrime = lam0 + dLam;
      const E0keV = 1239.84 / lam0;
      const E1keV = 1239.84 / lamPrime;
      const KeKeV = Math.max(0, E0keV - E1keV);
      const V = Math.max(10, Number(state.accVolt) || 250);
      const lamDB_pm = 1226.4 / Math.sqrt(V);
      return { lam0, dLam, lamPrime, E0keV, E1keV, KeKeV, V, lamDB_pm };
    },
    init(state) {
      state.animT = 0;
      state.cycle = 0;
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT = (state.animT || 0) + dts;
      state.cycle = ((state.cycle || 0) + dts * 0.45) % 1;
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab);
      const q = this.quantumCalc(state);
      const cyc = state.cycle ?? 0.5;

      ctx.save();
      drawStudioBackdrop(ctx, st, state.qMode === 'compton' ? '#a78bfa' : '#38bdf8', true);
      drawStageHeader(ctx, st.header,
        state.qMode === 'compton' ? 'Compton X-Işını Foton–Elektron Saçılma Odası' : 'de Broglie Elektron Kırınım Tüpü (Vakum)',
        { accent: state.qMode === 'compton' ? '#38bdf8' : '#22c55e', badge: 'FİZ.12.4.2 · ★ Fen Lisesi', dark: true });

      const chX = st.x + 18;
      const chY = st.y + 56;
      const chW = st.w - 210;
      const chH = st.h - 74;
      drawInstrumentBezel(ctx, chX, chY, chW, chH, state.qMode === 'compton' ? '#a78bfa' : '#34d399', '#050b18');

      const cx = chX + chW * 0.48;
      const cy = chY + chH * 0.52;

      if (state.qMode === 'compton') {
        const thRad = ((Number(state.thetaDeg) || 90) * Math.PI) / 180;
        const drawWavePacket = (x1, y1, x2, y2, col, cycles) => {
          const dx = x2 - x1; const dy = y2 - y1;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len; const ny = dx / len;
          ctx.save();
          ctx.shadowColor = col;
          ctx.shadowBlur = 9;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let i = 0; i <= 44; i++) {
            const u = i / 44;
            const env = Math.sin(u * Math.PI);
            const off = Math.sin(u * Math.PI * 2 * cycles) * 9 * env;
            const px = x1 + dx * u + nx * off;
            const py = y1 + dy * u + ny * off;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        };

        // Sol X-ışını kolimatör tüpü + merkezi grafit hedef halkası
        drawMetalRect(ctx, chX + 12, cy - 14, 34, 28, { radius: 4, base: '#475569' });
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(chX + 46, cy); ctx.lineTo(chX + chW - 22, cy); ctx.stroke();
        ctx.setLineDash([]);

        // Saçılma açısı θ yayı + dönen spektrometre dedektör başlığı
        const detR = Math.min(chW, chH) * 0.38;
        ctx.strokeStyle = 'rgba(251,191,36,0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx, cy, 34, -thRad, 0); ctx.stroke();
        const detX = cx + Math.cos(thRad) * detR;
        const detY = cy - Math.sin(thRad) * detR;
        drawShadedSphere(ctx, detX, detY, 10, '#f59e0b');

        if (cyc < 0.45) {
          const p = cyc / 0.45;
          const xStart = chX + 46 + p * (cx - chX - 102);
          drawWavePacket(xStart, cy, xStart + 56, cy, '#c4b5fd', 7.0);
          drawShadedSphere(ctx, cx, cy, 8.5, '#38bdf8');
        } else {
          const p = (cyc - 0.45) / 0.55;
          // Çarpışma anı kıvılcım parıltısı
          if (p < 0.28) {
            const sp = ctx.createRadialGradient(cx, cy, 1, cx, cy, 24 * (1 - p / 0.28));
            sp.addColorStop(0, '#ffffff'); sp.addColorStop(0.5, '#fbbf24'); sp.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = sp;
            ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
          }
          const rF = p * detR;
          drawWavePacket(cx + Math.cos(thRad) * Math.max(0, rF - 56), cy - Math.sin(thRad) * Math.max(0, rF - 56),
            cx + Math.cos(thRad) * rF, cy - Math.sin(thRad) * rF, '#fbbf24', 4.4);
          const phi = Math.atan2(Math.sin(thRad), 1.05 - Math.cos(thRad));
          const ex = cx + Math.cos(phi) * (p * detR * 0.85);
          const ey = cy + Math.sin(phi) * (p * detR * 0.85);
          drawArrowPx(ctx, cx, cy, ex, ey, '#38bdf8', 2.2);
          drawShadedSphere(ctx, ex, ey, 7.5, '#38bdf8');
        }
      } else {
        // Vakum Elektron Kırınım Tüpü + Fosfor Yeşil Kırınım Ekranı
        const gunX = chX + 26;
        const foilX = chX + chW * 0.36;
        const scrX = chX + chW * 0.72;

        // Isıtılmış katot filamanı + hızlandırıcı anot halkaları
        drawMetalRect(ctx, gunX, cy - 18, 34, 36, { radius: 5, base: '#475569' });
        ctx.fillStyle = '#fb923c';
        ctx.beginPath(); ctx.arc(gunX + 12, cy, 5, 0, Math.PI * 2); ctx.fill();
        drawArrowPx(ctx, gunX + 38, cy, foilX - 8, cy, '#38bdf8', 2.6);
        // Polikristal grafit ince folyo
        drawMetalRect(ctx, foilX - 4, cy - 36, 8, 72, { radius: 2, base: '#64748b' });

        // Kırınan elektron konisi
        const coneG = ctx.createLinearGradient(foilX, cy, scrX - 66, cy);
        coneG.addColorStop(0, 'rgba(52, 211, 153, 0.35)');
        coneG.addColorStop(1, 'rgba(52, 211, 153, 0.08)');
        ctx.fillStyle = coneG;
        ctx.beginPath();
        ctx.moveTo(foilX + 4, cy); ctx.lineTo(scrX - 58, cy - 58); ctx.lineTo(scrX - 58, cy + 58); ctx.closePath();
        ctx.fill();

        // Fosfor yeşil ekran + eşmerkezli Bragg/de Broglie kırınım halkaları
        const rBase = clamp(q.lamDB_pm * 0.42, 16, 56);
        const scrR = Math.min(72, chH * 0.38);
        ctx.fillStyle = '#03120e';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(scrX, cy, scrR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Merkez parlak nokta + 3 kırınım halkası
        const centerG = ctx.createRadialGradient(scrX, cy, 1, scrX, cy, 10);
        centerG.addColorStop(0, '#ecfdf5'); centerG.addColorStop(1, 'rgba(52,211,153,0)');
        ctx.fillStyle = centerG;
        ctx.beginPath(); ctx.arc(scrX, cy, 10, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 10;
        [0.46, 0.84, 1.12].forEach((m, idx) => {
          const rr = Math.min(scrR - 6, rBase * m);
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.90 - idx * 0.24})`;
          ctx.lineWidth = 4.2 - idx;
          ctx.beginPath(); ctx.arc(scrX, cy, rr, 0, Math.PI * 2); ctx.stroke();
        });
        ctx.restore();
      }

      const mx = st.x + st.w - 180;
      if (state.qMode === 'compton') {
        drawDigitalMeter(ctx, mx, st.y + 62, 160, 42, { title: 'DALGA BOYU KAYMASI', value: `+${fmt(q.dLam, 2)} pm`, accent: '#fbbf24' });
        drawDigitalMeter(ctx, mx, st.y + 112, 160, 42, { title: 'SAÇILAN λ′', value: `${fmt(q.lamPrime, 2)} pm`, accent: '#a78bfa' });
        drawDigitalMeter(ctx, mx, st.y + 162, 160, 42, { title: 'ELEKTRON K_e', value: `${fmt(q.KeKeV, 2)} keV`, accent: '#38bdf8' });
      } else {
        drawDigitalMeter(ctx, mx, st.y + 62, 160, 42, { title: 'DE BROGLIE λ', value: `${fmt(q.lamDB_pm, 1)} pm`, accent: '#34d399' });
        drawDigitalMeter(ctx, mx, st.y + 112, 160, 42, { title: 'GERİLİM (V)', value: `${fmt(q.V, 0)} V`, accent: '#38bdf8' });
        drawDigitalMeter(ctx, mx, st.y + 162, 160, 42, { title: 'ELEKTRON ENERJİSİ', value: `${fmt(q.V, 0)} eV`, accent: '#fbbf24' });
      }
      ctx.restore();
    },
    measure(state) {
      const q = this.quantumCalc(state);
      return {
        metrics: state.qMode === 'compton'
          ? [
              { label: 'Dalga Boyu Kayması', value: fmt(q.dLam, 2), unit: 'pm' },
              { label: 'Saçılan Dalga Boyu', value: fmt(q.lamPrime, 2), unit: 'pm' },
              { label: 'Elektron Kinetik Enerjisi', value: fmt(q.KeKeV, 2), unit: 'keV' },
              { label: 'Saçılma Açısı', value: fmt(state.thetaDeg, 0), unit: '°' }
            ]
          : [
              { label: 'de Broglie Dalga Boyu', value: fmt(q.lamDB_pm, 1), unit: 'pm' },
              { label: 'Hızlandırıcı Gerilim', value: fmt(q.V, 0), unit: 'V' },
              { label: 'Kinetik Enerji', value: fmt(q.V, 0), unit: 'eV' },
              { label: 'Kırınım', value: 'Elektron halkaları', unit: '' }
            ],
        headers: ['Deney', 'θ (°)', 'Δλ (pm)', 'λ_dB (pm)'],
        row: [state.qMode, fmt(state.thetaDeg, 0), fmt(q.dLam, 2), fmt(q.lamDB_pm, 1)],
        plot: state.qMode === 'compton'
          ? {
              title: 'Compton Dalga Boyu Kayması (Δλ — θ)',
              xLabel: 'θ (°)',
              yLabel: 'Δλ (pm)',
              xMin: 0,
              xMax: 180,
              yMin: 0,
              yMax: 5.5,
              color: PALETTE.violet,
              curveFn: x => 2.426 * (1 - Math.cos((x * Math.PI) / 180)),
              point: { x: Number(state.thetaDeg) || 90, y: q.dLam }
            }
          : {
              title: 'Gerilime Göre de Broglie Dalga Boyu',
              xLabel: 'V (V)',
              yLabel: 'λ (pm)',
              xMin: 50,
              xMax: 1000,
              yMin: 0,
              yMax: 200,
              color: PALETTE.emerald,
              curveFn: x => 1226.4 / Math.sqrt(Math.max(10, x)),
              point: { x: q.V, y: q.lamDB_pm }
            }
      };
    }
  }
];
