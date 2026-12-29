/**
 * TYMM Fizik Laboratuvarı v2 — 9. Sınıf Müfredat Tamamlayıcı Simülasyon
 * MEB TYMM 2024:
 *  - FİZ.9.2.1-kumpas : Kumpas ve Mikrometre ile Hassas Ölçüm
 */
import { clamp, fmt } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { drawInstrumentPill } from './g9_visual_kit.js';
import {
  drawBrassPin,
  drawContactShadow,
  drawDigitalMeter,
  drawMetalRect,
  drawPill,
  drawStatusLED,
  drawStudioBoard,
  rgbaFromHex,
  rrect
} from '../enrichment_helpers.js';

const FONT_UI = '"Outfit", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

const OBJECTS = {
  sphere: { name: 'Çelik Bilye', short: 'Bilye', defaultMm: 12.35, c1: '#f8fafc', c2: '#94a3b8', c3: '#334155', stroke: '#1e293b', kind: 'sphere' },
  cylinder: { name: 'Bakır Silindir', short: 'Silindir', defaultMm: 8.64, c1: '#fed7aa', c2: '#ea580c', c3: '#7c2d12', stroke: '#431407', kind: 'cylinder' },
  plate: { name: 'Alüminyum Levha', short: 'Levha', defaultMm: 6.28, c1: '#e2e8f0', c2: '#94a3b8', c3: '#475569', stroke: '#334155', kind: 'plate' },
  wire: { name: 'İnce Bakır Tel', short: 'Tel', defaultMm: 2.73, c1: '#ffedd5', c2: '#f97316', c3: '#9a3412', stroke: '#7c2d12', kind: 'wire' }
};

export function solveReading(tool, jawMm, objSizeMm, precisionStr) {
  const trueObjMm = clamp(Number(objSizeMm) || 12.35, 0.5, 24.0);
  const rawJawMm = clamp(Number(jawMm) || trueObjMm, 0.5, 25.0);
  // Physical stop: solid sample cannot be crushed by the jaws
  const effectiveJawMm = Math.max(rawJawMm, trueObjMm);
  const gapMm = Math.max(0, effectiveJawMm - trueObjMm);
  const isContact = gapMm < 1e-9;

  if (tool === 'micrometer') {
    const res = 0.01;
    const measuredMm = Math.round(effectiveJawMm / res) * res;
    let halfStepCount = Math.floor((measuredMm + 1e-9) / 0.5);
    let mainMm = halfStepCount * 0.5;
    let subIdx = Math.round((measuredMm - mainMm) / res);
    if (subIdx >= 50) {
      halfStepCount += 1;
      mainMm = halfStepCount * 0.5;
      subIdx = 0;
    }
    const fullMm = Math.floor(mainMm + 1e-9);
    const hasHalf = mainMm - fullMm >= 0.49;
    return {
      tool: 'micrometer',
      res,
      divisions: 50,
      trueMm: trueObjMm,
      effectiveJawMm,
      gapMm,
      isContact,
      measuredMm,
      mainMm,
      fullMm,
      hasHalf,
      subIdx,
      errorMm: measuredMm - trueObjMm,
      formulaText: `${fmt(mainMm, 2)} + (${subIdx} × 0.01) = ${fmt(measuredMm, 2)} mm`
    };
  }
  const res = Number(precisionStr) === 0.02 ? 0.02 : 0.05;
  const divisions = res === 0.02 ? 50 : 20;
  const measuredMm = Math.round(effectiveJawMm / res) * res;
  let mainMm = Math.floor(measuredMm + 1e-9);
  let subIdx = Math.round((measuredMm - mainMm) / res);
  if (subIdx >= divisions) {
    mainMm += 1;
    subIdx = 0;
  }
  return {
    tool: 'caliper',
    res,
    divisions,
    trueMm: trueObjMm,
    effectiveJawMm,
    gapMm,
    isContact,
    measuredMm,
    mainMm,
    fullMm: mainMm,
    hasHalf: false,
    subIdx,
    errorMm: measuredMm - trueObjMm,
    formulaText: `${fmt(mainMm, 0)} + (${subIdx} × ${fmt(res, 2)}) = ${fmt(measuredMm, 2)} mm`
  };
}

/**
 * Draws the physical sample object resting flush against the left fixed jaw / anvil (leftX)
 * with exact width = objWidthPx (independent of how wide open the moving jaw is!).
 */
function drawSampleObject(ctx, objKey, leftX, cy, objWidthPx, maxHeightPx, isContact) {
  const obj = OBJECTS[objKey] || OBJECTS.sphere;
  const w = Math.max(4, objWidthPx);
  const cx = leftX + w * 0.5;
  ctx.save();

  if (obj.kind === 'sphere') {
    const r = w * 0.5;
    const g = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.34, r * 0.06, cx, cy, r);
    g.addColorStop(0, obj.c1);
    g.addColorStop(0.52, obj.c2);
    g.addColorStop(1, obj.c3);
    ctx.fillStyle = g;
    ctx.strokeStyle = obj.stroke;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.28, cy - r * 0.30, Math.max(1.2, r * 0.24), Math.max(0.8, r * 0.13), -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (obj.kind === 'cylinder') {
    const h = clamp(maxHeightPx * 0.72, 26, 48);
    const g = ctx.createLinearGradient(leftX, cy, leftX + w, cy);
    g.addColorStop(0, obj.c3);
    g.addColorStop(0.28, obj.c1);
    g.addColorStop(0.62, obj.c2);
    g.addColorStop(1, obj.c3);
    ctx.fillStyle = g;
    ctx.strokeStyle = obj.stroke;
    ctx.lineWidth = 1.4;
    rrect(ctx, leftX, cy - h * 0.5, w, h, 3);
    ctx.fill();
    ctx.stroke();
    // Top & bottom metallic rim bevels
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(leftX + w * 0.22, cy - h * 0.5 + 2, Math.max(2, w * 0.15), h - 4);
  } else if (obj.kind === 'plate') {
    const h = clamp(maxHeightPx * 0.86, 32, 54);
    const g = ctx.createLinearGradient(leftX, cy - h * 0.5, leftX + w, cy + h * 0.5);
    g.addColorStop(0, obj.c1);
    g.addColorStop(0.55, obj.c2);
    g.addColorStop(1, obj.c3);
    ctx.fillStyle = g;
    ctx.strokeStyle = obj.stroke;
    ctx.lineWidth = 1.4;
    ctx.fillRect(leftX, cy - h * 0.5, w, h);
    ctx.strokeRect(leftX, cy - h * 0.5, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftX + 1.5, cy - h * 0.5 + 1.5);
    ctx.lineTo(leftX + w - 1.5, cy - h * 0.5 + 1.5);
    ctx.stroke();
  } else {
    // Copper wire rod extending vertically across the jaws with exact diameter = w
    const h = clamp(maxHeightPx * 0.94, 34, 62);
    const g = ctx.createLinearGradient(leftX, cy, leftX + w, cy);
    g.addColorStop(0, obj.c3);
    g.addColorStop(0.35, obj.c1);
    g.addColorStop(0.7, obj.c2);
    g.addColorStop(1, obj.c3);
    ctx.fillStyle = g;
    ctx.strokeStyle = obj.stroke;
    ctx.lineWidth = 1.2;
    rrect(ctx, leftX, cy - h * 0.5, w, h, Math.min(3, w * 0.4));
    ctx.fill();
    ctx.stroke();
  }

  // Contact flash highlight on left & right measuring faces when clamped
  if (isContact) {
    ctx.strokeStyle = PALETTE.emerald;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(leftX, cy - 12);
    ctx.lineTo(leftX, cy + 12);
    ctx.moveTo(leftX + w, cy - 12);
    ctx.lineTo(leftX + w, cy + 12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawKnurling(ctx, x, y, w, h, step = 5, alpha = 0.28) {
  ctx.save();
  rrect(ctx, x, y, w, h, 2);
  ctx.clip();
  ctx.strokeStyle = `rgba(15, 23, 42, ${alpha})`;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  for (let d = -h; d < w + h; d += step) {
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + d + h, y + h);
    ctx.moveTo(x + d + h, y);
    ctx.lineTo(x + d, y + h);
  }
  ctx.stroke();
  ctx.restore();
}

export const GRADE9_CALIPER_MICROMETER = [
  {
    code: 'FİZ.9.2.1-kumpas',
    outcomeCode: 'FİZ.9.2.1',
    supplementary: true,
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Kumpas ve Mikrometre ile Hassas Ölçüm',
    formula: 'L_kumpas = Ana Skala + n·Duyarlılık  |  L_mikrometre = Kovan + n·0.01 mm',
    skill: 'FBAB2 • Hassas Ölçüm Aletlerini Okuma ve Belirsizlik Analizi',
    outcome: 'Verniyer kumpas ve mikrometre gibi hassas ölçüm araçlarının çalışma ilkesini açıklar; ana skala ile yardımcı skala (verniyer/tambur) çizgilerini çakıştırarak uzunluk ve çap ölçümlerini doğru duyarlılıkla okur.',
    context: 'Bir çelik bilye, bakır silindir veya ince telin çapını cetvelin 1 mm sınırının ötesinde kumpas (0.05 mm / 0.02 mm) ve mikrometre (0.01 mm) ile ölçmek.',
    guide: [
      'Kumpas modunda 0.05 mm duyarlılığı seç ve Büyüteç Penceresinde verniyer sıfır çizgisinin solunda kalan ana skala tam sayısını oku.',
      'Alt verniyer ölçeğinde ana skala çizgisiyle tam hizalanan (yeşil okla gösterilen) çakışan çizgiyi say ve 0.05 mm ile çarp.',
      'Aynı nesneyi 0,02 mm duyarlılıkla tekrar ölç. İki ölçümün gerçek boyuttan mutlak farklarını karşılaştır. Daha küçük bölme her örnekte daha küçük hata verir mi?',
      'Mikrometre moduna geç: sabit kovan üzerindeki 0.5 mm yarım bölmeleri ve tamburdaki 0.01 mm çizgilerini toplayarak yüksek hassasiyetli okumayı doğrula.'
    ],
    steps: [
      'Tahmin Et: Aynı cismin uzunluğunu 0,05 mm kumpas, 0,02 mm kumpas ve 0,01 mm mikrometre ile ölçtüğünde ölçüm duyarlılığı ve hata payı nasıl değişir?',
      'Gözle: Kumpas modunda ana skala tam sayısını ve yeşil okla çakışan verniyer çizgisini oku; ardından mikrometre moduna geçip 0,5 mm kovan çizgisi ile 0,01 mm tambur değerini topla.',
      'Açıkla: Daha küçük bölme aralığının ölçüm hassasiyetini nasıl artırdığını ve her iki alette sıfır/çakışma okuma kuralını açıkla.'
    ],
    misconception: 'Kumpas okurken yalnızca verniyer sıfırının karşısındaki yaklaşık yerin yeterli olduğu veya mikrometrede sabit kovanın altındaki 0.5 mm çizgilerinin toplanmayacağı sanılır. Oysa verniyerde tam çakışan çizgi ondalık kısmı, mikrometrede ise 0.5 mm alt çizgisi yarım milimetre katkısını verir.',
    boundary: 'Sıcaklık genleşmesi, çene sıkma basıncı kaynaklı esneme ve sıfır hatası ihmal edilmiştir; okuma aletin teorik çözünürlüğüne yuvarlanır.',
    legend: [
      { color: PALETTE.cyan, label: 'Ana Skala / Sabit Kovan' },
      { color: PALETTE.emerald, label: 'Çakışan Çizgi / Temas Kilidi' },
      { color: PALETTE.amber, label: 'Ölçülen Nesne (Sabit Numune)' }
    ],
    controls: [
      {
        id: 'tool',
        label: 'Ölçüm Aleti',
        type: 'select',
        default: 'caliper',
        options: [
          { value: 'caliper', label: 'Verniyer Kumpas' },
          { value: 'micrometer', label: 'Mikrometre' }
        ]
      },
      {
        id: 'object',
        label: 'Numune Nesne',
        type: 'select',
        default: 'sphere',
        options: [
          { value: 'sphere', label: 'Çelik Bilye (12.35 mm)' },
          { value: 'cylinder', label: 'Bakır Silindir (8.64 mm)' },
          { value: 'plate', label: 'Alüminyum Levha (6.28 mm)' },
          { value: 'wire', label: 'İnce Bakır Tel (2.73 mm)' }
        ]
      },
      {
        id: 'precision',
        label: 'Kumpas Duyarlılığı',
        type: 'select',
        default: '0.05',
        options: [
          { value: '0.05', label: '0.05 mm (20 Bölmeli)' },
          { value: '0.02', label: '0.02 mm (50 Bölmeli)' }
        ]
      },
      { id: 'jawMm', label: 'Çene / Mil Açıklığı', min: 1.0, max: 25.0, step: 0.01, default: 16.0, unit: 'mm' },
      { id: 'sizeMm', label: 'Numune Gerçek Boyutu', min: 1.0, max: 24.0, step: 0.01, default: 12.35, unit: 'mm' }
    ],
    presets: [
      { label: 'Kumpas 0.05 mm', values: { tool: 'caliper', object: 'sphere', precision: '0.05', sizeMm: 12.35, jawMm: 12.35 } },
      { label: 'Kumpas 0.02 mm', values: { tool: 'caliper', object: 'cylinder', precision: '0.02', sizeMm: 8.64, jawMm: 8.64 } },
      { label: 'Mikrometre · Tel', values: { tool: 'micrometer', object: 'wire', precision: '0.05', sizeMm: 2.73, jawMm: 2.73 } },
      { label: 'Mikrometre · Levha', values: { tool: 'micrometer', object: 'plate', precision: '0.05', sizeMm: 6.28, jawMm: 6.28 } }
    ],
    probe: {
      question: '0,05 mm duyarlılıklı bir kumpasta verniyer ölçeğinin sıfır çizgisi ana skalada 14 mm ile 15 mm arasındadır ve verniyerin 7. çizgisi ana skala çizgisiyle tam çakışmaktadır. Ölçülen uzunluk kaç mm’dir?',
      options: [
        '14,07 mm',
        '14,35 mm',
        '14,70 mm',
        '15,35 mm'
      ],
      correct: 1,
      explanation: 'Kumpas okuması L = Ana Skala + (Çakışan Çizgi × Duyarlılık) formülüyle hesaplanır: 14 + (7 × 0,05) = 14,35 mm.'
    },
    init(st) {
      const obj = OBJECTS[st.object] || OBJECTS.sphere;
      st.sizeMm = st.sizeMm ?? obj.defaultMm;
      st.jawMm = Math.max(st.jawMm ?? (st.sizeMm + 3.65), st.sizeMm);
      st.smoothJawMm = st.jawMm;
    },
    onControlChange(st, changedId) {
      if (changedId === 'object') {
        const obj = OBJECTS[st.object] || OBJECTS.sphere;
        st.sizeMm = obj.defaultMm;
        // Open jaws wider than the newly placed sample so the student can close them to measure!
        st.jawMm = clamp(Math.round((obj.defaultMm + 3.5) * 100) / 100, obj.defaultMm, 25.0);
      } else if (changedId === 'sizeMm') {
        if (st.jawMm < st.sizeMm) st.jawMm = st.sizeMm;
      } else if (changedId === 'jawMm') {
        if (st.jawMm < st.sizeMm) st.jawMm = st.sizeMm;
      }
      st.smoothJawMm = st.jawMm;
    },
    update(st, dt) {
      const targetJaw = Math.max(Number(st.jawMm) || 12.35, Number(st.sizeMm) || 12.35);
      const k = clamp((dt ?? 0) * 14, 0, 1);
      st.smoothJawMm = (st.smoothJawMm ?? targetJaw) + (targetJaw - (st.smoothJawMm ?? targetJaw)) * k;
    },
    measure(st) {
      const r = solveReading(st.tool, st.jawMm, st.sizeMm, st.precision);
      const xMin = Math.max(0.5, Math.floor(r.effectiveJawMm * 2) / 2 - 0.5);
      const xMax = xMin + 1.5;
      const yMin = Math.min(xMin, r.measuredMm) - r.res;
      const yMax = Math.max(xMax, r.measuredMm) + r.res;
      return {
        metrics: [
          { label: r.isContact ? 'Ölçülen Değer (Temas ✓)' : 'Çene Açıklığı (Açık)', value: fmt(r.measuredMm, 2), unit: 'mm' },
          { label: 'Ana Skala', value: fmt(r.mainMm, r.tool === 'micrometer' ? 2 : 0), unit: 'mm' },
          { label: 'Çakışan Çizgi (n)', value: `${r.subIdx}`, unit: `× ${fmt(r.res, 2)}` },
          { label: 'Temas Durumu', value: r.isContact ? 'Sıkıştırıldı' : `+${fmt(r.gapMm, 2)}`, unit: r.isContact ? '✓' : 'mm boşluk' }
        ],
        headers: ['Alet', 'Numune', 'Ana Skala (mm)', 'Çakışan (n)', 'Okunan (mm)', 'Durum'],
        row: [
          r.tool === 'micrometer' ? 'Mikrometre' : `Kumpas (${fmt(r.res, 2)})`,
          (OBJECTS[st.object] || OBJECTS.sphere).short,
          fmt(r.mainMm, r.tool === 'micrometer' ? 2 : 0),
          String(r.subIdx),
          fmt(r.measuredMm, 2),
          r.isContact ? 'Temas ✓' : `Açık (+${fmt(r.gapMm, 2)} mm)`
        ],
        plot: {
          title: 'Çözünürlük Basamağı: Okunan – Açıklık',
          xLabel: 'Açıklık (mm)',
          yLabel: 'Alet Okuması (mm)',
          xMin,
          xMax,
          yMin,
          yMax,
          color: r.isContact ? PALETTE.emerald : PALETTE.amber,
          curveFn: (x) => Math.round(x / r.res) * r.res,
          point: { x: r.effectiveJawMm, y: r.measuredMm }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 14.4, '', 8.4);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = Boolean(lab.isDark);
      const objSizeMm = clamp(Number(st.sizeMm) || 12.35, 0.5, 24.0);
      const targetJawMm = Math.max(clamp(Number(st.jawMm) || objSizeMm, 0.5, 25.0), objSizeMm);
      const smoothJawMm = Math.max(clamp(Number(st.smoothJawMm ?? targetJawMm) || targetJawMm, 0.5, 25.0), objSizeMm);
      const r = solveReading(st.tool, smoothJawMm, objSizeMm, st.precision);
      const rExact = solveReading(st.tool, targetJawMm, objSizeMm, st.precision);
      const objMeta = OBJECTS[st.object] || OBJECTS.sphere;

      // Preserve the readable instrument layout in narrow split panes. Scale the entire
      // panel, including fixed-size text and the loupe, with extra vertical room for the jaws.
      const center = lab.toScreen(0, 0);
      const ins = lab.insets || {};
      const availableH = Math.max(24, (lab.height || 600) - (ins.top || 0) - (ins.bottom || 0) - 12);
      const fit = Math.max(0.76, Math.min(1, lab.scale / 55, availableH * (lab.zoom || 1) / 590));
      const sx = lab.scale / fit, sy = Math.max(72, sx);
      const minFs = (sz) => Math.max(sz, Number((8.35 / fit).toFixed(1)));
      const project = (x, y) => ({ x: center.x + x * sx, y: center.y - y * sy });
      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.scale(fit, fit);
      ctx.translate(-center.x, -center.y);
      // Framed precision metrology workspace backdrop
      const bTL = project(-6.75, 3.85);
      const bBR = project(6.75, -3.75);
      drawStudioBoard(ctx, bTL.x, bTL.y, bBR.x - bTL.x, bBR.y - bTL.y, dark, {
        radius: 13, accent: rExact.isContact ? PALETTE.emerald : PALETTE.amber, gridStep: 24, bolts: true, bezel: 4
      });

      // Top header: active tool pill (left) + contact status LED (center) + digital meter (right)
      const boardW = bBR.x - bTL.x;
      const compactHdr = boardW < 600;
      drawInstrumentPill(
        ctx,
        bTL.x + 12,
        bTL.y + 24,
        st.tool === 'micrometer' ? 'Mikrometre' : (compactHdr ? 'Kumpas' : 'Verniyer Kumpas'),
        compactHdr ? `${fmt(rExact.res, 2)} mm` : `${objMeta.name} · ${fmt(rExact.res, 2)} mm`,
        { accent: PALETTE.cyan, dark, align: 'left' }
      );

      // Contact status badge in top center
      const statusCx = (bTL.x + bBR.x) * 0.5 + (compactHdr ? 12 : -12);
      const statusY = bTL.y + 24;
      const statusLabel = rExact.isContact
        ? (compactHdr ? 'TEMAS ✓' : 'TEMAS ✓ · Ölçüm Hazır')
        : (compactHdr ? `Boşluk ${fmt(rExact.gapMm, 2)} mm` : `Çeneyi Kapat · Boşluk ${fmt(rExact.gapMm, 2)} mm`);
      drawPill(
        ctx,
        statusCx,
        statusY,
        statusLabel,
        rExact.isContact ? PALETTE.emerald : PALETTE.amber,
        dark,
        { fontSize: minFs(9.6), height: 22, padX: 10, mono: false }
      );
      if (!compactHdr) {
        drawStatusLED(ctx, statusCx - 96, statusY, 4.5, rExact.isContact ? PALETTE.emerald : PALETTE.amber, true, dark);
      }

      const dW = Math.min(148, Math.max(112, (bBR.x - bTL.x) * 0.24)), dH = 52;
      drawDigitalMeter(ctx, bBR.x - dW - 14, bTL.y + 12, dW, dH, {
        title: rExact.isContact ? 'ÖLÇÜLEN DEĞER' : 'ÇENE AÇIKLIĞI',
        value: fmt(rExact.measuredMm, 2),
        unit: 'mm',
        accent: rExact.isContact ? PALETTE.emerald : PALETTE.amber,
        dark,
        radius: 9
      });

      ctx.save();
      if (st.tool === 'caliper') {
        // =====================================================================
        // VERNIER CALIPER (ISO 13385 METRIC GEOMETRY)
        // =====================================================================
        const pxPerMm = sx * 0.12;
        const beamLeft = -5.55;
        const beamRight = 5.45;
        const beamTop = 2.15;
        const beamBot = 1.36;
        const jawBotY = -0.86;
        const upperJawTopY = 2.75;

        const pBL = project(beamLeft, beamTop);
        const pBR = project(beamRight, beamBot);
        const beamPxH = pBR.y - pBL.y;

        const xZeroWorld = -4.25;
        const pZero = project(xZeroWorld, beamBot);
        const pJawBot = project(xZeroWorld, jawBotY);
        const pUpperTop = project(xZeroWorld, upperJawTopY);

        // FIXED object width (does NOT stretch with jaw!) vs MOVING jaw position
        const objPx = objSizeMm * pxPerMm;
        const jawGapPx = smoothJawMm * pxPerMm;
        const pJawSlideX = pZero.x + jawGapPx;

        drawContactShadow(ctx, (pBL.x + pBR.x) * 0.5, pJawBot.y + 8, (pBR.x - pBL.x) * 0.44, 7, dark ? 0.38 : 0.16);

        // Sliding depth rod extending from right end of beam by exact jawGapPx
        const pRodY = (pBL.y + pBR.y) * 0.5;
        const rodLen = clamp(jawGapPx, 4, bBR.x - pBR.x - 14);
        drawMetalRect(ctx, pBR.x - 2, pRodY - 3.5, rodLen + 2, 7, { tone: 'steel', radius: 1.5 });

        // Fixed Jaw (left): lower outside jaw + upper inside-measurement jaw
        const steelGrad = ctx.createLinearGradient(0, pUpperTop.y, 0, pJawBot.y);
        steelGrad.addColorStop(0, dark ? '#e2e8f0' : '#f8fafc');
        steelGrad.addColorStop(0.42, dark ? '#cbd5e1' : '#e2e8f0');
        steelGrad.addColorStop(0.78, dark ? '#94a3b8' : '#cbd5e1');
        steelGrad.addColorStop(1, dark ? '#64748b' : '#94a3b8');

        ctx.fillStyle = steelGrad;
        ctx.strokeStyle = dark ? '#f1f5f9' : '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pZero.x, pUpperTop.y);
        ctx.lineTo(pZero.x - 5, pUpperTop.y);
        ctx.lineTo(pZero.x - 24, pBL.y);
        ctx.lineTo(pZero.x - 34, pBL.y);
        ctx.lineTo(pZero.x - 34, pJawBot.y - 34);
        ctx.lineTo(pZero.x - 9, pJawBot.y);
        ctx.lineTo(pZero.x, pJawBot.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Main graduated stainless-steel beam
        const beamGrad = ctx.createLinearGradient(0, pBL.y, 0, pBR.y);
        beamGrad.addColorStop(0, dark ? '#f1f5f9' : '#ffffff');
        beamGrad.addColorStop(0.45, dark ? '#cbd5e1' : '#e2e8f0');
        beamGrad.addColorStop(1, dark ? '#94a3b8' : '#cbd5e1');
        ctx.fillStyle = beamGrad;
        ctx.strokeStyle = dark ? '#e2e8f0' : '#334155';
        ctx.lineWidth = 1.5;
        rrect(ctx, pBL.x, pBL.y, pBR.x - pBL.x, beamPxH, 2.5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.08)' : 'rgba(15, 23, 42, 0.05)';
        ctx.fillRect(pZero.x - 2, pBR.y - 18, pBR.x - pZero.x - 4, 17);

        const vPitchMm = r.divisions === 50 ? 0.98 : 0.95;
        const vernierLenMm = r.divisions * vPitchMm;
        const carW = Math.max(128, vernierLenMm * pxPerMm + 22);

        // Main scale laser-etched millimeter ticks starting at EXACT pZero.x
        ctx.strokeStyle = '#0f172a';
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 ${minFs(8.8)}px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        for (let mm = 0; mm <= 77; mm++) {
          const tx = pZero.x + mm * pxPerMm;
          if (tx > pBR.x - 10) break;
          const isTen = mm % 10 === 0;
          const isFive = mm % 5 === 0;
          const tickH = isTen ? 15 : (isFive ? 10.5 : 6.5);
          ctx.lineWidth = isTen ? 1.45 : (isFive ? 1.15 : 0.8);
          ctx.beginPath();
          ctx.moveTo(tx, pBR.y);
          ctx.lineTo(tx, pBR.y - tickH);
          ctx.stroke();
          if (isTen && mm <= 70 && (tx < pJawSlideX - 10 || tx > pJawSlideX + carW + 8)) ctx.fillText(`${mm}`, tx, pBR.y - 16);
        }
        ctx.textAlign = 'right';
        ctx.font = `700 ${minFs(8.5)}px ${FONT_UI}`;
        ctx.fillText('mm', pBR.x - 8, pBR.y - 16);

        // FIXED-SIZE sample object resting flush against the fixed left jaw (pZero.x)
        const objCy = pBR.y + Math.max(0.95 * sy, objPx / 2 + 3);
        drawSampleObject(ctx, st.object, pZero.x, objCy, objPx, pJawBot.y - pBR.y - 10, rExact.isContact);

        // If jaws are still open, highlight the air gap between sample right edge and moving jaw
        if (!rExact.isContact && pJawSlideX > pZero.x + objPx + 3) {
          ctx.save();
          ctx.strokeStyle = rgbaFromHex(PALETTE.amber, 0.85);
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(pZero.x + objPx + 1, objCy);
          ctx.lineTo(pJawSlideX - 1, objCy);
          ctx.stroke();
          ctx.restore();
        }

        // Sliding Carriage + Vernier Scale + Upper Inside Jaw
        const slideGrad = ctx.createLinearGradient(0, pUpperTop.y, 0, pJawBot.y);
        slideGrad.addColorStop(0, dark ? '#f8fafc' : '#ffffff');
        slideGrad.addColorStop(0.45, dark ? '#cbd5e1' : '#e2e8f0');
        slideGrad.addColorStop(1, dark ? '#64748b' : '#94a3b8');

        ctx.fillStyle = slideGrad;
        ctx.strokeStyle = dark ? '#f1f5f9' : '#1e293b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pJawSlideX, pUpperTop.y);
        ctx.lineTo(pJawSlideX + 5, pUpperTop.y);
        ctx.lineTo(pJawSlideX + 24, pBL.y - 8);
        ctx.lineTo(pJawSlideX + carW, pBL.y - 8);
        ctx.lineTo(pJawSlideX + carW, pBR.y + 30);
        ctx.lineTo(pJawSlideX + 32, pBR.y + 30);
        ctx.lineTo(pJawSlideX + 10, pJawBot.y);
        ctx.lineTo(pJawSlideX, pJawBot.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Main scale visible inside carriage window
        ctx.save();
        ctx.beginPath();
        ctx.rect(pJawSlideX + 1, pBL.y, carW - 4, beamPxH);
        ctx.clip();
        ctx.fillStyle = beamGrad;
        ctx.fillRect(pJawSlideX + 1, pBL.y + 1, carW - 4, beamPxH - 2);
        ctx.strokeStyle = '#0f172a';
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 ${minFs(8.8)}px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        for (let mm = Math.max(0, Math.floor(smoothJawMm - 1)); mm <= 77; mm++) {
          const tx = pZero.x + mm * pxPerMm;
          if (tx > pJawSlideX + carW - 3) break;
          const isTen = mm % 10 === 0;
          const isFive = mm % 5 === 0;
          const tickH = isTen ? 15 : (isFive ? 10.5 : 6.5);
          ctx.lineWidth = isTen ? 1.45 : (isFive ? 1.15 : 0.8);
          ctx.beginPath();
          ctx.moveTo(tx, pBR.y);
          ctx.lineTo(tx, pBR.y - tickH);
          ctx.stroke();
          if (isTen && mm <= 70 && tx > pJawSlideX + 10 && tx < pJawSlideX + carW - 12) ctx.fillText(`${mm}`, tx, pBR.y - 16);
        }
        ctx.restore();

        // Knurled brass locking thumb screw + thumb roller
        drawMetalRect(ctx, pJawSlideX + carW * 0.44 - 8, pBL.y - 23, 16, 15, { tone: 'brass', radius: 3 });
        drawKnurling(ctx, pJawSlideX + carW * 0.44 - 7, pBL.y - 22, 14, 9, 3.5, 0.35);
        drawMetalRect(ctx, pJawSlideX + carW - 18, pBR.y + 24, 16, 11, { tone: 'steel', radius: 3 });
        drawKnurling(ctx, pJawSlideX + carW - 17, pBR.y + 25, 14, 9, 3.2, 0.4);

        // Vernier beveled scale strip — Vernier 0 sits at EXACT pJawSlideX
        ctx.fillStyle = dark ? '#e2e8f0' : '#ffffff';
        ctx.fillRect(pJawSlideX, pBR.y + 1, carW - 3, 26);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.0;
        ctx.strokeRect(pJawSlideX, pBR.y + 1, carW - 3, 26);

        const majorDiv = r.divisions === 50 ? 5 : 2;
        for (let k = 0; k <= r.divisions; k++) {
          const vx = pJawSlideX + k * vPitchMm * pxPerMm;
          if (vx > pJawSlideX + carW - 5) break;
          const isZero = k === 0;
          const isMajor = k % majorDiv === 0;
          const isMatch = k === rExact.subIdx;
          ctx.strokeStyle = isMatch ? PALETTE.emerald : (isZero ? PALETTE.cyan : '#0f172a');
          ctx.lineWidth = isMatch ? 1.8 : (isZero ? 1.7 : (isMajor ? 1.15 : 0.7));
          ctx.beginPath();
          ctx.moveTo(vx, pBR.y + 1);
          ctx.lineTo(vx, pBR.y + (isZero || isMatch ? 15 : (isMajor ? 12 : 8)));
          ctx.stroke();
        }
        ctx.font = `700 ${minFs(8)}px ${FONT_UI}`;
        ctx.fillStyle = '#334155';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`Verniyer (${fmt(r.res, 2)} mm)`, pJawSlideX + 4, pBR.y + 25, carW - 10);

        // =====================================================================
        // WIDE OPTICAL LOUPE (BOTTOM CENTER — ZERO OVERLAP)
        // =====================================================================
        const pLoupe = project(0, -2.62);
        const lw = clamp((bBR.x - bTL.x) * 0.88, 280, 620);
        const lh = 136;
        const lx = pLoupe.x;
        const ly = pLoupe.y;

        const matchBodyX = clamp(pJawSlideX + rExact.subIdx * vPitchMm * pxPerMm, pJawSlideX, pJawSlideX + carW - 6);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = rgbaFromHex(rExact.isContact ? PALETTE.emerald : PALETTE.amber, 0.72);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(matchBodyX, pBR.y + 28);
        ctx.lineTo(lx, ly - lh * 0.5);
        ctx.stroke();
        ctx.restore();
        drawBrassPin(ctx, matchBodyX, pBR.y + 28, 3.2, rExact.isContact ? 'emerald' : 'amber');

        drawContactShadow(ctx, lx, ly + lh * 0.5 + 4, lw * 0.48, 6, dark ? 0.45 : 0.20);
        drawMetalRect(ctx, lx - lw * 0.5 - 4, ly - lh * 0.5 - 4, lw + 8, lh + 8, { tone: 'anodized', radius: 14 });
        rrect(ctx, lx - lw * 0.5, ly - lh * 0.5, lw, lh, 11);
        ctx.fillStyle = dark ? '#0b1526' : '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = rExact.isContact ? PALETTE.emerald : PALETTE.amber;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        ctx.save();
        rrect(ctx, lx - lw * 0.5 + 1.5, ly - lh * 0.5 + 1.5, lw - 3, lh - 3, 10);
        ctx.clip();

        ctx.font = `700 ${minFs(10)}px ${FONT_UI}`;
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(
          `Optik Büyüteç · Ana Skala: ${rExact.mainMm} mm (0'ın solu) · Çakışan: ${rExact.subIdx}. çizgi (×${fmt(rExact.res, 2)} mm)`,
          lx - lw * 0.5 + 12,
          ly - lh * 0.5 + 7,
          lw - 24
        );

        const scaleSplitY = ly + 4;
        const vPitchExact = rExact.divisions === 50 ? 0.98 : 0.95;
        let zPxPerMm;
        let centerMm;
        if (rExact.divisions === 20) {
          zPxPerMm = clamp((lw - 44) / 22.5, 16, 26);
          centerMm = rExact.measuredMm + 9.2;
        } else {
          zPxPerMm = clamp((lw - 44) / 17.5, 20, 31);
          const alignedMmVal = rExact.measuredMm + rExact.subIdx * vPitchExact;
          centerMm = rExact.subIdx <= 12 ? (rExact.measuredMm + 6.5) : (alignedMmVal - 1.5);
        }
        const mmToLoupeX = (mmVal) => lx + (mmVal - centerMm) * zPxPerMm;

        const bandTop = scaleSplitY - 34;
        const gTopBand = ctx.createLinearGradient(0, bandTop, 0, scaleSplitY);
        gTopBand.addColorStop(0, '#f8fafc');
        gTopBand.addColorStop(1, '#dbe4ee');
        ctx.fillStyle = gTopBand;
        ctx.fillRect(lx - lw * 0.5, bandTop, lw, 34);

        const gBotBand = ctx.createLinearGradient(0, scaleSplitY, 0, scaleSplitY + 38);
        gBotBand.addColorStop(0, '#e2e8f0');
        gBotBand.addColorStop(1, '#cbd5e1');
        ctx.fillStyle = gBotBand;
        ctx.fillRect(lx - lw * 0.5, scaleSplitY, lw, 38);

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(lx - lw * 0.5, scaleSplitY);
        ctx.lineTo(lx + lw * 0.5, scaleSplitY);
        ctx.stroke();

        const halfSpanMm = (lw * 0.5) / zPxPerMm + 2;
        ctx.font = `700 12px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        for (let m = Math.max(0, Math.floor(centerMm - halfSpanMm)); m <= Math.ceil(centerMm + halfSpanMm); m++) {
          const x = mmToLoupeX(m);
          if (x < lx - lw * 0.5 + 8 || x > lx + lw * 0.5 - 8) continue;
          const isTen = m % 10 === 0;
          const isFive = m % 5 === 0;
          const isMainRead = m === rExact.mainMm;
          ctx.strokeStyle = isMainRead ? PALETTE.cyan : '#0f172a';
          ctx.lineWidth = isMainRead ? 2.4 : (isTen ? 1.8 : (isFive ? 1.4 : 1.0));
          ctx.beginPath();
          ctx.moveTo(x, scaleSplitY);
          ctx.lineTo(x, scaleSplitY - (isTen ? 19 : (isFive ? 15 : 11)));
          ctx.stroke();
          if (isMainRead || isFive || m % 2 === 0) {
            ctx.fillStyle = isMainRead ? '#0369a1' : '#0f172a';
            ctx.fillText(`${m}`, x, scaleSplitY - 20);
          }
        }

        const vMajor = rExact.divisions === 50 ? 5 : 2;
        for (let k = 0; k <= rExact.divisions; k++) {
          const x = mmToLoupeX(rExact.measuredMm + k * vPitchExact);
          if (x < lx - lw * 0.5 - 8 || x > lx + lw * 0.5 + 8) continue;
          const isZero = k === 0;
          const isAligned = k === rExact.subIdx;
          const isMajor = k % vMajor === 0;

          ctx.strokeStyle = isAligned ? PALETTE.emerald : (isZero ? PALETTE.cyan : '#0f172a');
          ctx.lineWidth = isAligned ? 2.6 : (isZero ? 2.2 : (isMajor ? 1.4 : 0.95));
          ctx.beginPath();
          ctx.moveTo(x, scaleSplitY);
          ctx.lineTo(x, scaleSplitY + (isAligned ? 24 : (isZero || isMajor ? 17 : 11)));
          ctx.stroke();

          if (isAligned) {
            ctx.strokeStyle = PALETTE.emerald;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(x, scaleSplitY);
            ctx.lineTo(x, scaleSplitY - 20);
            ctx.stroke();

            ctx.fillStyle = PALETTE.emerald;
            ctx.beginPath();
            ctx.moveTo(x, scaleSplitY + 25);
            ctx.lineTo(x - 5, scaleSplitY + 34);
            ctx.lineTo(x + 5, scaleSplitY + 34);
            ctx.closePath();
            ctx.fill();
          }

          if (isMajor) {
            const tenthDigit = Math.round((k * rExact.res) * 10);
            ctx.font = (isZero || isAligned) ? `800 12px ${FONT_MONO}` : `600 11px ${FONT_MONO}`;
            ctx.fillStyle = isAligned ? '#047857' : (isZero ? '#0369a1' : '#0f172a');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText(tenthDigit === 10 ? '10' : `${tenthDigit}`, x, scaleSplitY + 18);
          }
        }

        if (mmToLoupeX(rExact.measuredMm) < lx - lw * 0.5 + 10) {
          drawPill(ctx, lx - lw * 0.5 + 58, scaleSplitY + 19, `← 0: ${rExact.mainMm} mm`, PALETTE.cyan, dark, {
            fontSize: 8.6, height: 17, padX: 6, mono: true
          });
        }

        ctx.font = `700 14px ${FONT_MONO}`;
        ctx.fillStyle = dark ? '#6ee7b7' : '#047857';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(rExact.formulaText, lx, ly + lh * 0.5 - 6);
        ctx.restore();

      } else {
        // =====================================================================
        // MICROMETER SCREW GAUGE (ISO 3611: 0–25 mm, 0.5 mm pitch, 0.01 mm)
        // =====================================================================
        const pMid = project(-0.35, 1.32);
        const anvilX = pMid.x - 195;
        const pxPerMm = 4.6;
        const maxGapPx = 25 * pxPerMm;
        const objPx = objSizeMm * pxPerMm;
        const jawGapPx = smoothJawMm * pxPerMm;
        const spindleTipX = anvilX + jawGapPx;
        const sleeveStartX = anvilX + maxGapPx + 36;

        drawContactShadow(ctx, anvilX + 68, pMid.y + 82, 115, 7, dark ? 0.42 : 0.18);

        const frameCx = anvilX + 62;
        const frameCy = pMid.y + 8;
        const frameR = 68;
        ctx.save();
        const frameG = ctx.createLinearGradient(frameCx - frameR, frameCy - 20, frameCx + frameR, frameCy + frameR);
        frameG.addColorStop(0, '#475569');
        frameG.addColorStop(0.45, '#1e293b');
        frameG.addColorStop(1, '#0f172a');
        ctx.strokeStyle = frameG;
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(frameCx, frameCy, frameR, Math.PI * 0.96, Math.PI * 0.04, true);
        ctx.stroke();

        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(255, 255, 255, 0.34)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(frameCx, frameCy, frameR + 9, Math.PI * 0.90, Math.PI * 0.10, true);
        ctx.stroke();

        ctx.font = `700 8.2px ${FONT_MONO}`;
        ctx.fillStyle = '#cbd5e1';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('0–25 mm · 0.01', frameCx, frameCy + frameR + 1);
        ctx.restore();

        // Left carbide Anvil (Örs) — measuring face at EXACT anvilX
        drawMetalRect(ctx, anvilX - 24, pMid.y - 9, 24, 18, { tone: 'steel', radius: 2 });
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(anvilX - 2, pMid.y - 9, 2.5, 18);

        // FIXED-SIZE sample object resting flush against the Anvil (anvilX)
        drawSampleObject(ctx, st.object, anvilX, pMid.y, objPx, 44, rExact.isContact);

        // Air gap dashed indicator when spindle has not yet touched sample
        if (!rExact.isContact && spindleTipX > anvilX + objPx + 3) {
          ctx.save();
          ctx.strokeStyle = rgbaFromHex(PALETTE.amber, 0.85);
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(anvilX + objPx + 1, pMid.y);
          ctx.lineTo(spindleTipX - 1, pMid.y);
          ctx.stroke();
          ctx.restore();
        }

        // Hardened chrome Spindle (Ölçüm Mili) from spindleTipX into barrel
        const spG = ctx.createLinearGradient(0, pMid.y - 7.5, 0, pMid.y + 7.5);
        spG.addColorStop(0, '#94a3b8');
        spG.addColorStop(0.35, '#f8fafc');
        spG.addColorStop(0.75, '#cbd5e1');
        spG.addColorStop(1, '#475569');
        ctx.fillStyle = spG;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.fillRect(spindleTipX, pMid.y - 7.5, sleeveStartX - spindleTipX, 15);
        ctx.strokeRect(spindleTipX, pMid.y - 7.5, sleeveStartX - spindleTipX, 15);

        // Brass locking collar
        drawMetalRect(ctx, sleeveStartX - 18, pMid.y - 14, 18, 28, { tone: 'brass', radius: 3 });
        drawKnurling(ctx, sleeveStartX - 16, pMid.y - 12, 14, 24, 4, 0.35);

        // Fixed Sleeve (Sabit Kovan)
        const sPxPerMm = 4.6;
        const sleeveZeroX = sleeveStartX + 10;
        const sleeveW = 136;
        const slG = ctx.createLinearGradient(0, pMid.y - 19, 0, pMid.y + 19);
        slG.addColorStop(0, '#64748b');
        slG.addColorStop(0.32, '#f8fafc');
        slG.addColorStop(0.68, '#e2e8f0');
        slG.addColorStop(1, '#475569');
        ctx.fillStyle = slG;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.4;
        ctx.fillRect(sleeveStartX, pMid.y - 19, sleeveW, 38);
        ctx.strokeRect(sleeveStartX, pMid.y - 19, sleeveW, 38);

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(sleeveStartX + 4, pMid.y);
        ctx.lineTo(sleeveStartX + sleeveW, pMid.y);
        ctx.stroke();

        const thimbleX = sleeveZeroX + smoothJawMm * sPxPerMm;

        ctx.font = `700 8.4px ${FONT_MONO}`;
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        for (let mm = 0; mm <= 25; mm++) {
          const tx = sleeveZeroX + mm * sPxPerMm;
          if (tx < thimbleX - 0.5) {
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = mm % 5 === 0 ? 1.35 : 0.9;
            ctx.beginPath();
            ctx.moveTo(tx, pMid.y);
            ctx.lineTo(tx, pMid.y - (mm % 5 === 0 ? 10 : 6));
            ctx.stroke();
            if (mm % 5 === 0) ctx.fillText(`${mm}`, tx, pMid.y - 10.5);
          }
          const hx = tx + sPxPerMm * 0.5;
          if (mm < 25 && hx < thimbleX - 0.5) {
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(hx, pMid.y);
            ctx.lineTo(hx, pMid.y + 7);
            ctx.stroke();
          }
        }

        // Rotating Thimble (Tambur)
        const thimbleW = 102;
        const thG = ctx.createLinearGradient(0, pMid.y - 28, 0, pMid.y + 28);
        thG.addColorStop(0, '#334155');
        thG.addColorStop(0.28, '#e2e8f0');
        thG.addColorStop(0.55, '#f8fafc');
        thG.addColorStop(0.82, '#94a3b8');
        thG.addColorStop(1, '#1e293b');

        ctx.fillStyle = thG;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(thimbleX, pMid.y - 19);
        ctx.lineTo(thimbleX + 18, pMid.y - 28);
        ctx.lineTo(thimbleX + thimbleW, pMid.y - 28);
        ctx.lineTo(thimbleX + thimbleW, pMid.y + 28);
        ctx.lineTo(thimbleX + 18, pMid.y + 28);
        ctx.lineTo(thimbleX, pMid.y + 19);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const subCont = (((smoothJawMm % 0.5) + 0.5) % 0.5) / 0.01;
        for (let d = -4; d <= 4; d++) {
          const ty = pMid.y - d * 4.2;
          const idx = ((Math.round(subCont) + d) % 50 + 50) % 50;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = idx % 5 === 0 ? 1.2 : 0.75;
          ctx.beginPath();
          ctx.moveTo(thimbleX + 1, ty);
          ctx.lineTo(thimbleX + (idx % 5 === 0 ? 14 : 9), ty);
          ctx.stroke();
        }
        drawKnurling(ctx, thimbleX + 34, pMid.y - 24, thimbleW - 40, 48, 5, 0.25);

        drawMetalRect(ctx, thimbleX + thimbleW, pMid.y - 12, 32, 24, { tone: 'steel', radius: 4 });
        drawKnurling(ctx, thimbleX + thimbleW + 4, pMid.y - 10, 24, 20, 4, 0.35);

        // =====================================================================
        // WIDE OPTICAL MICROMETER LOUPE (BOTTOM CENTER — ZERO OVERLAP)
        // =====================================================================
        const pLoupe = project(0, -2.36);
        const lw = clamp((bBR.x - bTL.x) * 0.76, 330, 500);
        const lh = 152;
        const lx = pLoupe.x;
        const ly = pLoupe.y;

        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = rgbaFromHex(rExact.isContact ? PALETTE.emerald : PALETTE.amber, 0.72);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(thimbleX, pMid.y + 20);
        ctx.lineTo(lx + 40, ly - lh * 0.5);
        ctx.stroke();
        ctx.restore();
        drawBrassPin(ctx, thimbleX, pMid.y + 20, 3.2, rExact.isContact ? 'emerald' : 'amber');

        drawContactShadow(ctx, lx, ly + lh * 0.5 + 4, lw * 0.46, 6, dark ? 0.45 : 0.20);
        drawMetalRect(ctx, lx - lw * 0.5 - 4, ly - lh * 0.5 - 4, lw + 8, lh + 8, { tone: 'anodized', radius: 14 });
        rrect(ctx, lx - lw * 0.5, ly - lh * 0.5, lw, lh, 11);
        ctx.fillStyle = dark ? '#0b1526' : '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = rExact.isContact ? PALETTE.emerald : PALETTE.amber;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        ctx.save();
        rrect(ctx, lx - lw * 0.5 + 1.5, ly - lh * 0.5 + 1.5, lw - 3, lh - 3, 10);
        ctx.clip();

        ctx.font = `700 10px ${FONT_UI}`;
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(
          `Mikrometre Büyüteci · Kovan: ${fmt(rExact.mainMm, 2)} mm (${rExact.hasHalf ? '+0.5 mm görünür' : 'yarım çizgi kapalı'}) · Tambur: ${rExact.subIdx}`,
          lx - lw * 0.5 + 12,
          ly - lh * 0.5 + 7
        );

        const splitX = lx + 42;
        const datumY = ly + 2;

        const slLoupeG = ctx.createLinearGradient(0, datumY - 42, 0, datumY + 42);
        slLoupeG.addColorStop(0, '#94a3b8');
        slLoupeG.addColorStop(0.30, '#f8fafc');
        slLoupeG.addColorStop(0.70, '#e2e8f0');
        slLoupeG.addColorStop(1, '#64748b');
        ctx.fillStyle = slLoupeG;
        ctx.fillRect(lx - lw * 0.5, datumY - 40, splitX - (lx - lw * 0.5), 80);

        const thLoupeG = ctx.createLinearGradient(0, datumY - 52, 0, datumY + 52);
        thLoupeG.addColorStop(0, '#475569');
        thLoupeG.addColorStop(0.28, '#f1f5f9');
        thLoupeG.addColorStop(0.68, '#e2e8f0');
        thLoupeG.addColorStop(1, '#334155');
        ctx.fillStyle = thLoupeG;
        ctx.fillRect(splitX, datumY - 50, (lx + lw * 0.5) - splitX, 100);

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(splitX, datumY - 50);
        ctx.lineTo(splitX, datumY + 50);
        ctx.stroke();

        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(lx - lw * 0.5, datumY);
        ctx.lineTo(splitX, datumY);
        ctx.stroke();

        const zPx = 30;
        ctx.font = `700 9.5px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        const minVisibleM = Math.max(0, Math.floor(rExact.measuredMm - 8));
        const maxVisibleM = Math.min(25, Math.ceil(rExact.measuredMm) + 1);
        for (let m = minVisibleM; m <= maxVisibleM; m++) {
          const mx = splitX - (rExact.measuredMm - m) * zPx;
          if (mx >= lx - lw * 0.5 + 4 && mx <= splitX - 0.5) {
            const isFive = m % 5 === 0;
            const isLastWhole = m === rExact.fullMm;
            ctx.strokeStyle = isLastWhole ? PALETTE.cyan : '#0f172a';
            ctx.lineWidth = isLastWhole ? 2.2 : (isFive ? 1.8 : 1.2);
            ctx.beginPath();
            ctx.moveTo(mx, datumY);
            ctx.lineTo(mx, datumY - (isFive ? 21 : 15));
            ctx.stroke();
            ctx.fillStyle = isLastWhole ? '#0369a1' : '#0f172a';
            ctx.textBaseline = 'bottom';
            ctx.fillText(`${m}`, mx, datumY - 22);
          }

          const hx = splitX - (rExact.measuredMm - (m + 0.5)) * zPx;
          if (m < 25 && hx >= lx - lw * 0.5 + 4 && hx <= splitX - 0.5) {
            const isActiveHalf = (m === rExact.fullMm && rExact.hasHalf);
            ctx.strokeStyle = isActiveHalf ? PALETTE.cyan : '#0f172a';
            ctx.lineWidth = isActiveHalf ? 2.3 : 1.2;
            ctx.beginPath();
            ctx.moveTo(hx, datumY);
            ctx.lineTo(hx, datumY + 18);
            ctx.stroke();
            if (isActiveHalf) {
              ctx.fillStyle = '#0369a1';
              ctx.textBaseline = 'top';
              ctx.fillText('+0.5', hx, datumY + 20);
            }
          }
        }

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        for (let d = -5; d <= 5; d++) {
          const tickVal = ((rExact.subIdx + d) % 50 + 50) % 50;
          const ty = datumY - d * 9.0;
          if (ty < datumY - 46 || ty > datumY + 46) continue;
          const isMatch = d === 0;
          const isFive = tickVal % 5 === 0;
          ctx.strokeStyle = isMatch ? PALETTE.emerald : '#0f172a';
          ctx.lineWidth = isMatch ? 2.5 : (isFive ? 1.5 : 1.0);
          ctx.beginPath();
          ctx.moveTo(splitX, ty);
          ctx.lineTo(splitX + (isMatch ? 30 : (isFive ? 22 : 13)), ty);
          ctx.stroke();
          if (isMatch || isFive) {
            ctx.font = isMatch ? `800 10.5px ${FONT_MONO}` : `600 9.5px ${FONT_MONO}`;
            ctx.fillStyle = isMatch ? '#047857' : '#0f172a';
            ctx.fillText(`${tickVal}`, splitX + 34, ty);
          }
        }

        ctx.font = `700 14px ${FONT_MONO}`;
        ctx.fillStyle = dark ? '#6ee7b7' : '#047857';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(rExact.formulaText, lx, ly + lh * 0.5 - 6);
        ctx.restore();
      }
      ctx.restore();

      ctx.restore();
      // Interactive drag handle moves ONLY the sliding jaw / thimble (jawMm) and stops on the object!
      const handleX = st.tool === 'caliper'
        ? -4.25 + smoothJawMm * 0.12 + 0.55
        : -0.35 + (-195 + 25 * 4.6 + 36 + 10 + smoothJawMm * 4.6 + 51) / sx;
      const handleY = (st.tool === 'caliper' ? 1.75 : 1.32) * sy / sx;
      const mmPixels = fit * (st.tool === 'caliper' ? sx * 0.12 : 4.6);
      lab.registerScrubHandle(
        'caliper_jaw',
        handleX,
        handleY,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : targetJawMm;
          const next = clamp(Math.round((base + dxPx / mmPixels) * 100) / 100, objSizeMm, 25.0);
          st.jawMm = next;
          this?.onControlChange?.(st, 'jawMm');
          st.syncUI?.();
        },
        {
          radius: 26,
          color: rExact.isContact ? PALETTE.emerald : PALETTE.amber,
          axis: 'x',
          hint: st.tool === 'caliper' ? '⇄ Çeneyi Nesneye Kapat / Aç (mm)' : '⇄ Tamburu Çevirip Nesneye Kapat (mm)',
          getValue: () => targetJawMm
        }
      );
    }
  }
];
