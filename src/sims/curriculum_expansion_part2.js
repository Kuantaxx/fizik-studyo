import * as studioArt from './studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı — Müfredat Genişletme Paketi (Bölüm 2: 12. Sınıf — PRO STÜDYO)
 *  - FİZ.12.1.1-makineler : Basit Makineler Tezgâhı (Kaldıraç, Makara, Eğik Düzlem, Çıkrık)
 *  - FİZ.12.2.2-bhh       : ★ Basit Harmonik Hareket (BHH) ve Faz Çemberi (Fen Lisesi)
 *  - FİZ.12.4.2-compton   : ★ Compton Saçılması ve de Broglie Madde Dalgaları (Fen Lisesi)
 */
import { CONST, clamp, fmt } from '../core/math.js';
import { PALETTE } from '../core/canvas2d.js';
import {
  drawArrowPx,
  drawAtmosphere,
  drawBrassPin,
  drawCard,
  drawContactShadow,
  drawDigitalMeter,
  drawDimBracket,
  drawMetalRect,
  drawPill,
  drawShadedSphere,
  drawStudioBoard,
  drawWoodBox,
  rgbaFromHex,
  rrect,
  toneColor
} from './enrichment_helpers.js';
import { getStageLayout, drawStageHeader } from './grade9/g9_visual_kit.js';
import { drawSimSprite } from './realistic_sprites.js';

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

function drawPulleyWheel(ctx, x, y, r, angle = 0) {
  const drawn = drawSimSprite(ctx, 'pulley_wheel', x, y, r * 2.10, {
    angle,
    shadow: true,
    shadowBlur: Math.max(3, r * 0.22),
    shadowOffsetY: 2
  });
  if (drawn) return;

  ctx.save();
  ctx.translate(x, y);
  // Subtle elevation shadow
  ctx.beginPath();
  ctx.arc(0, 2.2, r + 1.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
  ctx.fill();

  // Outer machined brass flange & recessed V-groove
  const rimG = ctx.createRadialGradient(-r * 0.32, -r * 0.34, r * 0.15, 0, 0, r);
  rimG.addColorStop(0, '#fef3c7');
  rimG.addColorStop(0.52, '#d97706');
  rimG.addColorStop(0.84, '#92400e');
  rimG.addColorStop(1, '#451a03');
  ctx.fillStyle = rimG;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Dark anodized inner web
  const innerR = Math.max(4, r * 0.76);
  const webG = ctx.createRadialGradient(-innerR * 0.25, -innerR * 0.25, 1, 0, 0, innerR);
  webG.addColorStop(0, '#475569');
  webG.addColorStop(0.7, '#1e293b');
  webG.addColorStop(1, '#0f172a');
  ctx.fillStyle = webG;
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.fill();

  // Rotating machined steel spokes
  ctx.save();
  ctx.rotate(angle);
  const spokes = r >= 14 ? 6 : 4;
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = r >= 14 ? 2.1 : 1.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < spokes; i++) {
    const a = (i * Math.PI * 2) / spokes;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r * 0.22), Math.sin(a) * (r * 0.22));
    ctx.lineTo(Math.cos(a) * (innerR - 1.5), Math.sin(a) * (innerR - 1.5));
    ctx.stroke();
  }
  ctx.restore();

  // Bearing hub ring + brass axle pin
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3.6, r * 0.30), 0, Math.PI * 2);
  ctx.fill();
  drawBrassPin(ctx, 0, 0, Math.max(2.6, r * 0.20), 'brass');
  ctx.restore();
}

function drawGearWheel(ctx, x, y, pitchR, teeth, angle = 0, tone = 'steel', dark = true) {
  const n = Math.max(8, Math.round(teeth));
  const addendum = clamp(pitchR * 0.14, 3.2, 6.2);
  const dedendum = clamp(pitchR * 0.12, 2.8, 5.2);
  const outerR = pitchR + addendum;
  const rootR = Math.max(8, pitchR - dedendum);
  const step = (Math.PI * 2) / n;

  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 2.6, outerR + 1, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.32)';
  ctx.fill();

  ctx.save();
  ctx.rotate(angle);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.30;
    const a3 = a0 + step * 0.54;
    const a4 = a0 + step * 0.66;
    if (i === 0) ctx.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    else ctx.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    ctx.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    ctx.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  ctx.closePath();

  const bodyG = ctx.createRadialGradient(-pitchR * 0.3, -pitchR * 0.32, pitchR * 0.1, 0, 0, outerR);
  if (tone === 'brass') {
    bodyG.addColorStop(0, '#fef3c7');
    bodyG.addColorStop(0.45, '#f59e0b');
    bodyG.addColorStop(0.85, '#b45309');
    bodyG.addColorStop(1, '#78350f');
  } else {
    bodyG.addColorStop(0, '#f1f5f9');
    bodyG.addColorStop(0.42, '#94a3b8');
    bodyG.addColorStop(0.82, '#475569');
    bodyG.addColorStop(1, '#1e293b');
  }
  ctx.fillStyle = bodyG;
  ctx.fill();
  ctx.strokeStyle = dark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  const webR = rootR * 0.78;
  ctx.fillStyle = tone === 'brass' ? 'rgba(120, 53, 15, 0.34)' : 'rgba(15, 23, 42, 0.42)';
  ctx.beginPath();
  ctx.arc(0, 0, webR, 0, Math.PI * 2);
  ctx.fill();

  if (webR >= 16) {
    const holes = webR >= 28 ? 6 : 4;
    const holeOrbit = webR * 0.58;
    const holeR = clamp(webR * 0.21, 3.2, 8.5);
    ctx.fillStyle = dark ? '#09111f' : '#e2e8f0';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.48)';
    ctx.lineWidth = 1;
    for (let i = 0; i < holes; i++) {
      const ha = (i * Math.PI * 2) / holes;
      ctx.beginPath();
      ctx.arc(Math.cos(ha) * holeOrbit, Math.sin(ha) * holeOrbit, holeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(5.5, pitchR * 0.24), 0, Math.PI * 2);
  ctx.fill();
  drawBrassPin(ctx, 0, 0, Math.max(3.2, pitchR * 0.14), tone === 'brass' ? 'steel' : 'brass');
  ctx.restore();
}

function drawBraidedRope(ctx, pts, thickness = 3.2) {
  if (!pts || pts.length < 2) return;
  const trace = (ox = 0, oy = 0) => {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const [px, py] = pts[i];
      if (i === 0) ctx.moveTo(px + ox, py + oy);
      else ctx.lineTo(px + ox, py + oy);
    }
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  trace(1, 2);
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.34)';
  ctx.lineWidth = thickness + 1.4;
  ctx.stroke();
  trace(0, 0);
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = thickness + 1.1;
  ctx.stroke();
  trace(0, 0);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = thickness;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.72)';
  ctx.lineWidth = Math.max(0.9, thickness * 0.34);
  ctx.setLineDash([3.5, 4.5]);
  trace(-0.3, -0.3);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawCalibratedMass(ctx, cx, topY, w, h, label, dark = true) {
  ctx.save();
  const spriteDrawn = drawSimSprite(ctx, 'brass_weight', cx, topY - 8, w * 1.12, {
    maxH: h + 18,
    anchorY: 'top',
    shadow: true,
    shadowBlur: 7,
    shadowOffsetY: 3
  });
  if (!spriteDrawn) {
    // Steel lifting eye / shackle loop at top
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, topY - 4, 5.5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
    drawBrassPin(ctx, cx, topY, 3.0, 'steel');

    // Stepped top machined collar
    drawMetalRect(ctx, cx - w * 0.34, topY, w * 0.68, 5.5, { tone: 'brass', dir: 'h', radius: 2, sheen: true });
    // Main cylindrical brass weight body
    drawMetalRect(ctx, cx - w * 0.5, topY + 4.5, w, h, {
      tone: 'brass',
      dir: 'h',
      radius: 5,
      rivets: w >= 38 && h >= 28,
      rivetInset: 5,
      shadow: 4
    });
  }

  // Recessed dark engraved mass nameplate
  const plateW = Math.min(w - 4, Math.max(30, w * 0.78));
  const plateH = Math.min(18, h * 0.52);
  const py = topY + 6 + (h - plateH) * 0.5;
  rrect(ctx, cx - plateW * 0.5, py, plateW, plateH, 3.5);
  ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(15, 23, 42, 0.84)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.62)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.font = `800 ${clamp(plateH * 0.62, 9.2, 11.2)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, py + plateH * 0.54, plateW - 4);
  ctx.restore();
}

function drawSpringDynamometer(ctx, x, y, bodyLen, angle, forceFrac, dark = true) {
  const frac = clamp(forceFrac, 0.08, 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Top clevis eyelet
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 4, 4.2, 0, Math.PI * 2);
  ctx.stroke();

  const tubeW = 16;
  const tubeY = 9;
  const tubeH = Math.max(34, bodyLen);

  // Anodized top & bottom end caps
  drawMetalRect(ctx, -tubeW * 0.5 - 1, tubeY, tubeW + 2, 6, { tone: 'anodized', dir: 'h', radius: 2 });
  drawMetalRect(ctx, -tubeW * 0.5 - 1, tubeY + tubeH - 6, tubeW + 2, 6, { tone: 'anodized', dir: 'h', radius: 2 });

  // Transparent glass graduated barrel
  const barY = tubeY + 5;
  const barH = tubeH - 10;
  rrect(ctx, -tubeW * 0.5, barY, tubeW, barH, 3);
  ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(248, 250, 252, 0.88)';
  ctx.fill();
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.58)' : 'rgba(51, 65, 85, 0.45)';
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Internal stretched helical spring
  const plungerY = barY + 5 + frac * (barH - 12);
  ctx.strokeStyle = dark ? '#94a3b8' : '#475569';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, barY + 1);
  const coils = 7;
  for (let i = 1; i <= coils; i++) {
    const sy = barY + 2 + ((plungerY - barY - 3) * i) / (coils + 1);
    ctx.lineTo(i % 2 === 0 ? -4.2 : 4.2, sy);
  }
  ctx.lineTo(0, plungerY);
  ctx.stroke();

  // Luminous emerald plunger indicator disk + rod
  ctx.fillStyle = '#34d399';
  ctx.fillRect(-tubeW * 0.36, plungerY - 2, tubeW * 0.72, 4);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, plungerY + 2);
  ctx.lineTo(0, tubeY + tubeH + 8);
  ctx.stroke();

  // Etched scale graduations on right edge of glass barrel
  ctx.strokeStyle = dark ? 'rgba(226, 232, 240, 0.48)' : 'rgba(15, 23, 42, 0.42)';
  ctx.lineWidth = 0.85;
  for (let i = 1; i <= 5; i++) {
    const gy = barY + (barH * i) / 6;
    ctx.beginPath();
    ctx.moveTo(tubeW * 0.14, gy);
    ctx.lineTo(tubeW * 0.46, gy);
    ctx.stroke();
  }

  // Specular glass highlight streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(-tubeW * 0.38, barY + 1, 2.6, barH - 2);

  // Bottom pull hook
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(0, tubeY + tubeH + 11.5, 4, -Math.PI * 0.5, Math.PI * 1.15);
  ctx.stroke();

  ctx.restore();
  return {
    endX: x - Math.sin(angle) * (tubeY + tubeH + 16),
    endY: y + Math.cos(angle) * (tubeY + tubeH + 16)
  };
}

function drawStudioWorkbench(ctx, x, y, w, h, dark = true) {
  // Heavy oak skirt base
  drawWoodBox(ctx, x + 6, y + 10, w - 12, Math.max(14, h - 10), {
    tone: 'oak',
    radius: 5,
    grains: 6,
    cleats: true,
    shadow: 4
  });
  // Precision machined anodized steel T-slot top plate
  drawMetalRect(ctx, x, y, w, 12, {
    tone: dark ? 'anodized' : 'steel',
    radius: 3,
    rivets: false,
    shadow: 2
  });
  // T-slot groove + etched metric ticks
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  ctx.fillRect(x + 8, y + 5, w - 16, 2.5);
  ctx.strokeStyle = dark ? 'rgba(226, 232, 240, 0.36)' : 'rgba(15, 23, 42, 0.34)';
  ctx.lineWidth = 0.9;
  const ticks = Math.max(12, Math.floor(w / 18));
  for (let i = 1; i < ticks; i++) {
    const tx = x + 10 + ((w - 20) * i) / ticks;
    ctx.beginPath();
    ctx.moveTo(tx, y + 1);
    ctx.lineTo(tx, y + (i % 5 === 0 ? 5 : 3.2));
    ctx.stroke();
  }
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
    title: 'Basit Makineler',
    skill: 'FBAB8 • Deney Yapma ve Çıkarım',
    outcome: 'Sabit makara, hareketli makara, palanga, kaldıraç, eğik düzlem, çıkrık, vida, dişli çark, kama ve kasnak düzeneklerinde kuvvet kazancı, yoldan kayıp ve mekanik verim ilişkisini analiz eder.',
    context: 'İnşaat vinçleri, sabit ve hareketli makaralar, krikolar, dişli kutuları, kamalar, kasnaklar ve yük rampaları kuvvetin yönünü değiştirir veya kuvvetten kazanç sağlarken aynı oranda yoldan kaybettirerek iş ilkesine uyar.',
    steps: [
      'Tahmin Et: Sabit makara ile hareketli makara arasındaki kuvvet kazancı ve ip çekme yolu farkı nedir? Kuvvetten kazanç sağlayan bir sistemde işten de kazanç sağlanır mı?',
      'Gözle: 10 farklı basit makine arasında geçiş yapıp mekanik oranı ve verimi değiştirerek uygulanan kuvvet (F) ile çekilen yolu karşılaştır.',
      'Açıkla: Sürtünme arttığında kuvvet kazancı ile mekanik verimin neden düştüğünü enerji korunumuyla açıkla.'
    ],
    misconception: 'Basit makinelerin işten veya enerjiden kazanç sağladığı sanılır; oysa hiçbir basit makine işten kazanç sağlamaz, yalnızca kuvvetin büyüklüğünü veya yönünü değiştirir.',
    boundary: 'Kaldıraç çubuğu, makara, dişli/kasnak ve iplerin ağırlığı ihmal edilir; sürtünme kaybı tekil mekanik verim (η) parametresiyle modellenir.',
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
          { value: 'sabit_makara', label: 'Sabit Makara (Yön Değiştirici)' },
          { value: 'hareketli_makara', label: 'Hareketli Makara (2× Kazanç)' },
          { value: 'palanga', label: 'Palanga Sistemi (Çoklu Makara)' },
          { value: 'egik', label: 'Eğik Düzlem Rampası' },
          { value: 'cikrik', label: 'Çıkrık (Kuyu Silindiri)' },
          { value: 'vida', label: 'Vida (Helisel Kriko)' },
          { value: 'disli', label: 'Dişli Çark Sistemi' },
          { value: 'kama', label: 'Kama (Çift Eğik Düzlem)' },
          { value: 'kasnak', label: 'Kayışlı Kasnak Sistemi' }
        ]
      },
      { id: 'loadN', label: 'Yük Ağırlığı', min: 20, max: 200, step: 10, default: 120, unit: 'N' },
      { id: 'ratio', label: 'Mekanik Oran', min: 1.5, max: 5.0, step: 0.5, default: 3.0, unit: '×' },
      { id: 'effPct', label: 'Mekanik Verim', min: 60, max: 100, step: 5, default: 90, unit: '%' }
    ],
    presets: [
      { label: 'Kaldıraç', values: { machine: 'kaldirac', loadN: 120, ratio: 3.0, effPct: 95 } },
      { label: 'Sabit Makara', values: { machine: 'sabit_makara', loadN: 100, ratio: 1.5, effPct: 95 } },
      { label: 'Hareketli Makara', values: { machine: 'hareketli_makara', loadN: 120, ratio: 2.0, effPct: 90 } },
      { label: 'Palanga', values: { machine: 'palanga', loadN: 160, ratio: 4.0, effPct: 85 } },
      { label: 'Eğik Düzlem', values: { machine: 'egik', loadN: 100, ratio: 2.5, effPct: 80 } },
      { label: 'Çıkrık', values: { machine: 'cikrik', loadN: 140, ratio: 3.5, effPct: 90 } },
      { label: 'Vida Krikosu', values: { machine: 'vida', loadN: 180, ratio: 4.5, effPct: 75 } },
      { label: 'Dişli Çark', values: { machine: 'disli', loadN: 150, ratio: 3.0, effPct: 90 } },
      { label: 'Kama', values: { machine: 'kama', loadN: 120, ratio: 2.5, effPct: 80 } },
      { label: 'Kayışlı Kasnak', values: { machine: 'kasnak', loadN: 120, ratio: 3.0, effPct: 90 } }
    ],
    probe: {
      question: 'İdeal kuvvet kazancı 4 olan sürtünmesiz bir palangada 120 N’luk yükü 1 m yukarı kaldırmak için ip kaç metre çekilmelidir?',
      options: ['0,25 m', '1 m', '2 m', '4 m'],
      correct: 3,
      explanation: 'Kuvvetten 4 kat kazanç sağlandığında yoldan 4 kat kayıp olur; yükün 1 m yükselmesi için ip 4 m çekilir.'
    },
    mechCalc(state) {
      const P = Number(state.loadN) || 120;
      let idealMA = Math.max(1, Number(state.ratio) || 3);
      if (state.machine === 'sabit_makara') idealMA = 1.0;
      else if (state.machine === 'hareketli_makara') idealMA = 2.0;
      const eta = clamp((Number(state.effPct) || 90) / 100, 0.5, 1);
      const realMA = idealMA * eta;
      const F = P / realMA;
      const pullDist = idealMA;
      return { P, idealMA, eta, realMA, F, pullDist };
    },
    init(state) {
      state.animT = 0;
      state.liftPhase = 0;
      state._lastMachine = state.machine;
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      if (state._lastMachine !== state.machine) {
        state._lastMachine = state.machine;
        state.animT = 0;
        state.liftPhase = 0;
      }
      if ((state.liftPhase || 0) < 1) {
        state.animT = (state.animT || 0) + dts;
        // Quasi-static constant-speed lift from h = 0 to h = 1.0 m, then stops at top
        state.liftPhase = clamp((state.liftPhase || 0) + dts / 2.6, 0, 1);
      }
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab);
      const dark = lab.isDark;
      const t = state.animT || 0;
      const mc = this.mechCalc(state);
      const lift = state.liftPhase ?? 0.5;
      const idealF = mc.P / mc.idealMA;

      ctx.save();
      drawStudioBackdrop(ctx, st, '#f59e0b', dark);
      drawStageHeader(ctx, st.header,
        'Endüstriyel Basit Makineler ve Kuvvet Kazancı Tezgâhı',
        { accent: '#f59e0b', badge: 'FİZ.12.1.1 · Mekanik Sistemler', dark });

      // Responsive layout: Left illuminated studio apparatus bay + Right telemetry console
      const rightW = clamp(st.w * 0.28, 168, 212);
      const bayX = st.x + 14;
      const bayY = st.y + 52;
      const bayW = Math.max(220, st.w - rightW - 36);
      const bayH = Math.max(180, st.h - 64);

      drawStudioBoard(ctx, bayX, bayY, bayW, bayH, dark, {
        radius: 12,
        accent: '#f59e0b',
        gridStep: 24,
        bolts: true
      });

      const benchY = bayY + bayH - 36;
      drawStudioWorkbench(ctx, bayX + 10, benchY, bayW - 20, 26, dark);

      const usableH = Math.max(120, benchY - (bayY + 18));

      if (state.machine === 'kaldirac') {
        const fulcrumX = bayX + bayW * 0.34;
        const fulcrumH = clamp(usableH * 0.49, 64, 270);
        const pivotY = benchY - fulcrumH;
        const tilt = (lift - 0.5) * 0.22;
        const maxLeft = Math.max(46, fulcrumX - (bayX + 46));
        const maxRight = Math.max(82, (bayX + bayW - 44) - fulcrumX);
        const armL = clamp(bayW * 0.22, 48, Math.min(160, maxLeft, maxRight / mc.idealMA));
        const armR = Math.min(armL * mc.idealMA, maxRight);

        // Bolted fulcrum baseplate & contact shadow
        drawContactShadow(ctx, fulcrumX, benchY + 1, 38, 6, 0.36);
        drawMetalRect(ctx, fulcrumX - 34, benchY - 7, 68, 8, { tone: 'dark', radius: 2 });
        drawBrassPin(ctx, fulcrumX - 26, benchY - 3, 2.8, 'brass');
        drawBrassPin(ctx, fulcrumX + 26, benchY - 3, 2.8, 'brass');

        // Machined triangular steel A-frame fulcrum pedestal with recessed gusset
        const triG = ctx.createLinearGradient(fulcrumX - 26, pivotY, fulcrumX + 26, benchY - 6);
        triG.addColorStop(0, '#94a3b8');
        triG.addColorStop(0.45, '#475569');
        triG.addColorStop(1, '#1e293b');
        ctx.fillStyle = triG;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(fulcrumX - 7, pivotY + 4);
        ctx.lineTo(fulcrumX + 7, pivotY + 4);
        ctx.lineTo(fulcrumX + 26, benchY - 7);
        ctx.lineTo(fulcrumX - 26, benchY - 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Recessed gusset window
        ctx.fillStyle = dark ? '#0b1220' : '#334155';
        ctx.beginPath();
        ctx.moveTo(fulcrumX, pivotY + 20);
        ctx.lineTo(fulcrumX + 13, benchY - 14);
        ctx.lineTo(fulcrumX - 13, benchY - 14);
        ctx.closePath();
        ctx.fill();

        // Precision graduated aluminum lever beam
        ctx.save();
        ctx.translate(fulcrumX, pivotY);
        ctx.rotate(tilt);
        drawMetalRect(ctx, -armL - 18, -9, armL + armR + 36, 18, {
          tone: 'aluminum',
          radius: 4,
          shadow: 3
        });
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.fillRect(-armL - 12, -2, armL + armR + 24, 4);
        ctx.strokeStyle = '#1e293b';
        for (let tx = -armL; tx <= armR; tx += 12) {
          const major = Math.abs(Math.round(tx)) % 24 === 0;
          ctx.lineWidth = major ? 1.25 : 0.75;
          ctx.beginPath();
          ctx.moveTo(tx, -9);
          ctx.lineTo(tx, major ? -2.5 : -5);
          ctx.stroke();
        }
        drawMetalRect(ctx, -armL - 20, -10, 5, 20, { tone: 'brass', dir: 'h', radius: 1.5 });
        drawMetalRect(ctx, armR + 15, -10, 5, 20, { tone: 'brass', dir: 'h', radius: 1.5 });
        drawMetalRect(ctx, -armL - 4, -11, 8, 22, { tone: 'dark', dir: 'h', radius: 2 });
        drawMetalRect(ctx, armR - 4, -11, 8, 22, { tone: 'dark', dir: 'h', radius: 2 });
        drawBrassPin(ctx, 0, 0, 6.5, 'brass');
        ctx.restore();

        // Load side (always hangs vertically from left stirrup)
        const lx = fulcrumX - Math.cos(tilt) * armL;
        const ly = pivotY - Math.sin(tilt) * armL;
        const loadTopY = Math.min(benchY - 46, ly + 22);
        drawBraidedRope(ctx, [[lx, ly + 8], [lx, loadTopY - 4]], 2.6);
        const massW = clamp(34 + mc.P * 0.08, 36, 50);
        const massH = clamp(26 + mc.P * 0.06, 28, 38);
        drawCalibratedMass(ctx, lx, loadTopY, massW, massH, `${mc.P} N`, dark);
        drawArrowPx(ctx, lx, loadTopY + massH + 7, lx, Math.min(benchY - 3, loadTopY + massH + 26), '#f59e0b', 2.8, 7.5);
        drawPill(ctx, lx, Math.max(bayY + 24, ly - 24), `P = ${mc.P} N`, '#f59e0b', dark, { fontSize: 9.8, height: 19, padX: 7, mono: true });

        // Effort side (vertical spring dynamometer + emerald F vector)
        const fx = fulcrumX + Math.cos(tilt) * armR;
        const fy = pivotY + Math.sin(tilt) * armR;
        const dynoLen = clamp(benchY - fy - 42, 36, 54);
        const dEnd = drawSpringDynamometer(ctx, fx, fy + 8, dynoLen, 0, mc.F / 120, dark);
        const fArrowEnd = Math.min(benchY - 4, dEnd.endY + clamp(mc.F * 0.22, 16, 30));
        drawArrowPx(ctx, fx, dEnd.endY - 2, fx, fArrowEnd, '#34d399', 2.9, 8);
        drawPill(ctx, fx, Math.max(bayY + 24, fy - 24), `F = ${fmt(mc.F, 1)} N`, '#34d399', dark, { fontSize: 9.8, height: 19, padX: 7, mono: true });

        // Lever-arm dimension brackets (d1 vs d2)
        const dimY = Math.max(bayY + 26, pivotY - 82);
        drawDimBracket(ctx, fulcrumX - armL, dimY, fulcrumX - 4, dimY, 'd₁ = 1 br', '#fbbf24', dark, 0);
        drawDimBracket(ctx, fulcrumX + 4, dimY, fulcrumX + armR, dimY, `d₂ = ${fmt(mc.idealMA, 1)} br`, '#38bdf8', dark, 0);
      } else if (state.machine === 'sabit_makara') {
        // Sabit Makara — Tavan Konsoluna Sabitlenmiş Tek Makara (1× Kuvvet, Yön Değiştirici, s = h)
        const gantryW = clamp(bayW * 0.58, 176, 252);
        const gx0 = bayX + bayW * 0.48 - gantryW * 0.5;
        const gx1 = gx0 + gantryW;
        const topY = bayY + 28;
        const pulCX = gx0 + gantryW * 0.50;
        const rPul = clamp(usableH * 0.135, 24, 32);
        const pulY = topY + 18 + rPul;
        const travel = clamp(usableH * 0.17, 22, 42);
        const leftX = pulCX - rPul;
        const rightX = pulCX + rPul;

        // Overhead bolted steel gantry frame
        drawContactShadow(ctx, gx0 + 7, benchY + 1, 18, 4.5, 0.34);
        drawContactShadow(ctx, gx1 - 7, benchY + 1, 18, 4.5, 0.34);
        drawMetalRect(ctx, gx0 - 6, benchY - 6, 26, 7, { tone: 'dark', radius: 2 });
        drawMetalRect(ctx, gx1 - 20, benchY - 6, 26, 7, { tone: 'dark', radius: 2 });
        drawMetalRect(ctx, gx0, topY + 12, 13, benchY - topY - 18, { tone: 'anodized', dir: 'h', radius: 2 });
        drawMetalRect(ctx, gx1 - 13, topY + 12, 13, benchY - topY - 18, { tone: 'anodized', dir: 'h', radius: 2 });
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(gx0 + 12, topY + 34); ctx.lineTo(gx0 + 34, topY + 12);
        ctx.moveTo(gx1 - 12, topY + 34); ctx.lineTo(gx1 - 34, topY + 12);
        ctx.stroke();
        drawMetalRect(ctx, gx0 - 10, topY - 2, gantryW + 20, 15, { tone: 'steel', radius: 3, rivets: true, shadow: 3 });

        // Left load rises by lift*travel; right effort descends by exact same lift*travel (s = h)
        const loadTopY = clamp(pulY + rPul + 44 - lift * travel, pulY + rPul + 12, benchY - 46);
        const pullTopY = clamp(pulY + rPul + 14 + lift * travel, pulY + rPul + 10, benchY - 82);
        drawBraidedRope(ctx, [[leftX, loadTopY - 4], [leftX, pulY]], 3.0);
        drawBraidedRope(ctx, [[rightX, pulY], [rightX, pullTopY]], 3.0);

        // Fixed ceiling clevis mount & single large brass/steel pulley wheel
        drawMetalRect(ctx, pulCX - 10, topY + 11, 20, rPul + 9, { tone: 'dark', dir: 'h', radius: 3 });
        drawBrassPin(ctx, pulCX, topY + 16, 3.0, 'brass');
        drawPulleyWheel(ctx, pulCX, pulY, rPul, lift * 3.8);

        // Calibrated brass load P on left strand
        const massW = clamp(40 + mc.P * 0.08, 42, 56);
        const massH = clamp(28 + mc.P * 0.05, 30, 38);
        drawCalibratedMass(ctx, leftX, loadTopY, massW, massH, `${mc.P} N`, dark);
        drawArrowPx(ctx, leftX, loadTopY + massH + 6, leftX, Math.min(benchY - 3, loadTopY + massH + 24), '#f59e0b', 2.8, 7.5);

        // Vertical spring dynamometer & downward effort vector F on right strand
        const dynoLen = clamp(benchY - pullTopY - 40, 34, 48);
        const dEnd = drawSpringDynamometer(ctx, rightX, pullTopY, dynoLen, 0, mc.F / 160, dark);
        drawArrowPx(ctx, rightX, dEnd.endY - 2, rightX, Math.min(benchY - 4, dEnd.endY + 24), '#34d399', 2.9, 8);

        // Equal displacement brackets: h = 1 m (left) vs s = 1 m (right)
        drawDimBracket(ctx, leftX - 36, loadTopY, leftX - 36, Math.min(benchY - 14, loadTopY + travel), 'h = 1 m', '#fbbf24', dark, -6);
        drawDimBracket(ctx, rightX + 30, pullTopY - travel * 0.5, rightX + 30, Math.min(benchY - 14, pullTopY + travel * 0.5), 's = 1 m', '#38bdf8', dark, 6);

        drawPill(ctx, pulCX - 46, topY - 12, 'Sabit Eksen · 1× (Yön Değiştirir)', '#fbbf24', dark, { fontSize: 9.4, height: 19, padX: 7, mono: true });
        drawPill(ctx, rightX + 18, topY - 12, `F = ${fmt(mc.F, 1)} N`, '#34d399', dark, { fontSize: 9.4, height: 19, padX: 7, mono: true });
      } else if (state.machine === 'hareketli_makara') {
        // Hareketli Makara — Tek Konsol Ankrajlı Sabit Uç + Yükselen Makara + Yukarı Çeken Dinamometre (2× Kazanç)
        const colX = bayX + Math.max(26, bayW * 0.14);
        const topY = bayY + 28;
        const pulCX = bayX + bayW * 0.50;
        const rPul = clamp(usableH * 0.135, 24, 32);
        const leftX = pulCX - rPul;
        const rightX = pulCX + rPul;
        const beamEndX = pulCX + 4;
        const travel = clamp(usableH * 0.16, 22, 38);
        const movY = clamp(topY + usableH * 0.48 - lift * travel, topY + rPul + 48, benchY - rPul - 54);
        const loadTopY = movY + rPul + 14;

        // Left bolted cantilever jib column + overhead anchor arm
        drawContactShadow(ctx, colX + 7, benchY + 1, 22, 5, 0.35);
        drawMetalRect(ctx, colX - 10, benchY - 7, 34, 8, { tone: 'dark', radius: 2 });
        drawBrassPin(ctx, colX - 4, benchY - 3, 2.6, 'brass');
        drawBrassPin(ctx, colX + 18, benchY - 3, 2.6, 'brass');
        drawMetalRect(ctx, colX, topY + 12, 14, benchY - topY - 19, { tone: 'anodized', dir: 'h', radius: 2 });
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(colX + 13, topY + 46); ctx.lineTo(colX + 54, topY + 12);
        ctx.stroke();
        drawMetalRect(ctx, colX - 8, topY - 2, (beamEndX - colX) + 12, 15, { tone: 'steel', radius: 3, rivets: true, shadow: 3 });

        // Fixed rope anchor shackle under cantilever beam at leftX
        drawMetalRect(ctx, leftX - 8, topY + 12, 16, 10, { tone: 'brass', dir: 'h', radius: 2 });
        drawBrassPin(ctx, leftX, topY + 17, 3.0, 'steel');

        // Two supporting vertical braided rope strands (T = P/2 each, s = 2h)
        const pullAttachY = clamp(movY - rPul - 20 - lift * travel, bayY + 56, movY - rPul - 10);
        drawBraidedRope(ctx, [[leftX, topY + 21], [leftX, movY]], 3.0);
        drawBraidedRope(ctx, [[rightX, movY], [rightX, pullAttachY]], 3.0);

        // Lower movable pulley yoke + rotating wheel + calibrated brass load P
        drawMetalRect(ctx, pulCX - 9, movY, 18, rPul + 14, { tone: 'dark', dir: 'h', radius: 3 });
        drawPulleyWheel(ctx, pulCX, movY, rPul, -lift * 4.2);
        const massW = clamp(42 + mc.P * 0.08, 44, 58);
        const massH = clamp(28 + mc.P * 0.05, 30, 38);
        drawCalibratedMass(ctx, pulCX, loadTopY, massW, massH, `${mc.P} N`, dark);
        drawArrowPx(ctx, pulCX, loadTopY + massH + 6, pulCX, Math.min(benchY - 3, loadTopY + massH + 24), '#f59e0b', 2.8, 7.5);

        // Upward-pulling spring dynamometer (angle = Math.PI) on right free strand
        const dynoLen = clamp(pullAttachY - (bayY + 46), 30, 44);
        const dEnd = drawSpringDynamometer(ctx, rightX, pullAttachY, dynoLen, Math.PI, mc.F / 120, dark);
        drawArrowPx(ctx, rightX, dEnd.endY + 2, rightX, Math.max(bayY + 18, dEnd.endY - 24), '#34d399', 2.9, 8);

        // Equal tension pills on both strands + displacement brackets (h = 1 m vs s = 2 m)
        drawPill(ctx, leftX - 34, (topY + 24 + movY) * 0.5, `T = ${fmt(mc.F, 0)} N`, '#fbbf24', dark, { fontSize: 8.8, height: 17, padX: 5, mono: true });
        drawDimBracket(ctx, pulCX - massW * 0.5 - 22, loadTopY, pulCX - massW * 0.5 - 22, Math.min(benchY - 12, loadTopY + travel), 'h = 1 m', '#fbbf24', dark, -6);
        drawDimBracket(ctx, rightX + 26, Math.max(bayY + 34, pullAttachY - travel * 1.4), rightX + 26, Math.min(benchY - 20, movY), 's = 2 m', '#38bdf8', dark, 6);

        drawPill(ctx, colX + 68, topY - 12, '2 Taşıyıcı İp · 2× Kazanç', '#38bdf8', dark, { fontSize: 9.4, height: 19, padX: 7, mono: true });
        drawPill(ctx, rightX + 46, bayY + 22, `F = ${fmt(mc.F, 1)} N`, '#34d399', dark, { fontSize: 9.4, height: 19, padX: 7, mono: true });
      } else if (state.machine === 'palanga') {
        const gantryW = clamp(bayW * 0.62, 186, 268);
        const gx0 = bayX + bayW * 0.47 - gantryW * 0.5;
        const gx1 = gx0 + gantryW;
        const topY = bayY + 28;
        const rigX = gx0 + gantryW * 0.40;
        const rPulley = clamp(usableH * 0.088, 16, 22);
        const upperY = topY + 14 + rPulley;
        const travel = clamp(usableH * 0.085, 13, 22);
        const lowerY = upperY + clamp(usableH * 0.42, 74, 118) - lift * travel;
        const loadTopY = lowerY + rPulley + 14;
        const ropes = Math.max(2, Math.round(mc.idealMA));

        // Overhead bolted steel gantry frame with diagonal gusset braces
        drawContactShadow(ctx, gx0 + 7, benchY + 1, 18, 4.5, 0.34);
        drawContactShadow(ctx, gx1 - 7, benchY + 1, 18, 4.5, 0.34);
        drawMetalRect(ctx, gx0 - 6, benchY - 6, 26, 7, { tone: 'dark', radius: 2 });
        drawMetalRect(ctx, gx1 - 20, benchY - 6, 26, 7, { tone: 'dark', radius: 2 });
        drawMetalRect(ctx, gx0, topY + 12, 13, benchY - topY - 18, { tone: 'anodized', dir: 'h', radius: 2 });
        drawMetalRect(ctx, gx1 - 13, topY + 12, 13, benchY - topY - 18, { tone: 'anodized', dir: 'h', radius: 2 });
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(gx0 + 12, topY + 34); ctx.lineTo(gx0 + 34, topY + 12);
        ctx.moveTo(gx1 - 12, topY + 34); ctx.lineTo(gx1 - 34, topY + 12);
        ctx.stroke();
        drawMetalRect(ctx, gx0 - 10, topY - 2, gantryW + 20, 15, { tone: 'steel', radius: 3, rivets: true, shadow: 3 });

        // Left vertical lift height ruler
        const rulerX = gx0 + 24;
        const rulerBot = lowerY + travel * 0.5;
        drawDimBracket(ctx, rulerX, lowerY, rulerX, Math.min(benchY - 16, rulerBot + 24), 'h = 1 m', '#38bdf8', dark, -6);

        // Multi-strand braided rope routing between upper fixed and lower movable blocks
        const strandSpan = rPulley * 1.56;
        for (let r = 0; r < ropes; r++) {
          const rx = rigX - strandSpan * 0.5 + (r * strandSpan) / Math.max(1, ropes - 1);
          drawBraidedRope(ctx, [[rx, upperY], [rx, lowerY]], 2.6);
        }

        // Upper clevis hanger & fixed sheave
        drawMetalRect(ctx, rigX - 9, topY + 11, 18, rPulley + 2, { tone: 'dark', dir: 'h', radius: 3 });
        drawPulleyWheel(ctx, rigX, upperY, rPulley, lift * 4.5);

        // Guide sheave to route pulling strand neatly to right
        const guideX = rigX + rPulley * 2.55;
        drawMetalRect(ctx, guideX - 7, topY + 11, 14, rPulley * 0.85, { tone: 'dark', dir: 'h', radius: 2.5 });
        drawBraidedRope(ctx, [[rigX, upperY - rPulley + 1], [guideX, upperY - rPulley * 0.72 + 1]], 2.7);
        const maxPull = Math.max(travel * 1.6, benchY - upperY - 96);
        const pullTravel = Math.min(maxPull, travel * mc.idealMA);
        const pullTopY = upperY + 14 + lift * pullTravel;
        drawBraidedRope(ctx, [[guideX + rPulley * 0.72, upperY], [guideX + rPulley * 0.72, pullTopY]], 2.8);
        drawPulleyWheel(ctx, guideX, upperY, rPulley * 0.72, lift * 6.2);

        // Live spring dynamometer pulling the free end downward
        const pullX = guideX + rPulley * 0.72;
        const dEnd = drawSpringDynamometer(ctx, pullX, pullTopY, 44, 0, mc.F / 120, dark);
        drawArrowPx(ctx, pullX, dEnd.endY - 2, pullX, Math.min(benchY - 6, dEnd.endY + 26), '#34d399', 2.9, 8);
        drawPill(ctx, pullX + 2, Math.max(bayY + 20, topY - 12), `F = ${fmt(mc.F, 1)} N`, '#34d399', dark, { fontSize: 9.6, height: 19, padX: 7, mono: true });

        // Lower movable pulley yoke + calibrated brass mass
        drawMetalRect(ctx, rigX - 8, lowerY, 16, rPulley + 14, { tone: 'dark', dir: 'h', radius: 3 });
        drawPulleyWheel(ctx, rigX, lowerY, rPulley, -lift * 4.5);
        const massW = clamp(42 + mc.P * 0.08, 44, 58);
        const massH = clamp(28 + mc.P * 0.05, 30, 38);
        drawCalibratedMass(ctx, rigX, loadTopY, massW, massH, `${mc.P} N`, dark);
        drawArrowPx(ctx, rigX, loadTopY + massH + 6, rigX, Math.min(benchY - 3, loadTopY + massH + 24), '#f59e0b', 2.8, 7.5);

        // Strand count & pull distance badges
        drawPill(ctx, rigX, topY - 12, `${ropes} Taşıyıcı İp · s = ${fmt(mc.pullDist, 1)} m`, '#fbbf24', dark, { fontSize: 9.6, height: 19, padX: 8, mono: true });
      } else if (state.machine === 'egik') {
        const baseW = clamp(bayW * 0.62, 186, 290);
        const rampH = clamp(baseW / mc.idealMA, 50, Math.min(150, usableH * 0.68));
        const rx0 = bayX + bayW * 0.44 - baseW * 0.5;
        const rx1 = rx0 + baseW;
        const ryTop = benchY - rampH;
        const ang = Math.atan2(rampH, baseW);
        const angDeg = (ang * 180) / Math.PI;
        const rampLen = Math.hypot(baseW, rampH);

        // Contact shadow beneath ramp & elevation jack
        drawContactShadow(ctx, rx0 + baseW * 0.5, benchY + 2, baseW * 0.52, 5.5, 0.34);

        // Machined aluminum triangular truss ramp body
        const trussG = ctx.createLinearGradient(rx0, ryTop, rx1, benchY);
        trussG.addColorStop(0, dark ? '#334155' : '#cbd5e1');
        trussG.addColorStop(0.5, dark ? '#1e293b' : '#94a3b8');
        trussG.addColorStop(1, dark ? '#0f172a' : '#64748b');
        ctx.fillStyle = trussG;
        ctx.beginPath();
        ctx.moveTo(rx0, benchY);
        ctx.lineTo(rx1, benchY);
        ctx.lineTo(rx1, ryTop);
        ctx.closePath();
        ctx.fill();

        // Recessed truss interior & diagonal structural cross-bracing
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(rx0 + 26, benchY - 7);
        ctx.lineTo(rx1 - 8, benchY - 7);
        ctx.lineTo(rx1 - 8, ryTop + 14);
        ctx.closePath();
        ctx.fillStyle = dark ? 'rgba(6, 12, 24, 0.72)' : 'rgba(15, 23, 42, 0.14)';
        ctx.fill();
        ctx.clip();
        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.42)' : 'rgba(51, 65, 85, 0.42)';
        ctx.lineWidth = 3;
        const bays = 4;
        for (let i = 1; i < bays; i++) {
          const sx = rx0 + (baseW * i) / bays;
          const sy = benchY - (rampH * i) / bays;
          ctx.beginPath();
          ctx.moveTo(sx, benchY); ctx.lineTo(sx, sy);
          const nx = rx0 + (baseW * (i + 1)) / bays;
          const ny = benchY - (rampH * (i + 1)) / bays;
          ctx.moveTo(sx, benchY); ctx.lineTo(nx, ny);
          ctx.stroke();
        }
        ctx.restore();

        // Perimeter frame & anodized top rolling rail
        ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(rx0, benchY); ctx.lineTo(rx1, benchY); ctx.lineTo(rx1, ryTop); ctx.closePath();
        ctx.stroke();

        ctx.save();
        ctx.translate(rx0, benchY);
        ctx.rotate(-ang);
        drawMetalRect(ctx, 0, -7, rampLen + 4, 8, { tone: 'steel', radius: 2 });
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 0.85;
        for (let d = 16; d < rampLen - 10; d += 16) {
          ctx.beginPath(); ctx.moveTo(d, -7); ctx.lineTo(d, -2); ctx.stroke();
        }
        ctx.restore();

        // Threaded steel elevation jack column at right + brass nut collar
        drawMetalRect(ctx, rx1 - 6, ryTop + 4, 12, rampH - 4, { tone: 'steel', dir: 'h', radius: 2 });
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.lineWidth = 1;
        for (let ty = ryTop + 8; ty < benchY - 6; ty += 5) {
          ctx.beginPath(); ctx.moveTo(rx1 - 5, ty); ctx.lineTo(rx1 + 5, ty + 2); ctx.stroke();
        }
        drawMetalRect(ctx, rx1 - 10, benchY - 12, 20, 12, { tone: 'brass', dir: 'h', radius: 2 });
        drawBrassPin(ctx, rx0 + 8, benchY - 4, 3, 'brass');
        drawBrassPin(ctx, rx1 - 6, ryTop + 10, 3, 'brass');

        // Precision protractor angle arc (θ)
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(rx0, benchY, 38, -ang, 0);
        ctx.stroke();
        drawPill(ctx, rx0 + 52, benchY - 16, `θ = ${fmt(angDeg, 1)}°`, '#38bdf8', dark, { fontSize: 9.2, height: 17, padX: 6, mono: true });

        // Apex guide pulley + pulling cable + vertical dynamometer on right
        const pulX = rx1 + 10;
        const pulY = ryTop - 12;
        drawMetalRect(ctx, rx1 - 4, ryTop - 14, 16, 16, { tone: 'dark', radius: 3 });
        const uPos = 0.22 + lift * 0.48;
        const bx = rx0 + baseW * uPos;
        const by = benchY - rampH * uPos;
        const towX = bx + Math.cos(ang) * 24 - Math.sin(ang) * 21;
        const towY = by - Math.sin(ang) * 24 - Math.cos(ang) * 21;
        drawBraidedRope(ctx, [[towX, towY], [pulX, pulY - 9], [pulX + 10, pulY], [pulX + 10, pulY + 14 + lift * 24]], 2.7);
        drawPulleyWheel(ctx, pulX, pulY, 11, lift * 6);

        const dynoTopY = pulY + 14 + lift * 24;
        const dEnd = drawSpringDynamometer(ctx, pulX + 10, dynoTopY, Math.min(44, Math.max(30, benchY - dynoTopY - 30)), 0, mc.F / 120, dark);
        drawArrowPx(ctx, pulX + 10, dEnd.endY - 2, pulX + 10, Math.min(benchY - 4, dEnd.endY + 20), '#34d399', 2.8, 7.5);

        // Wheeled anodized/brass carriage on ramp
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-ang);
        const crateDrawn = drawSimSprite(ctx, 'wooden_crate', 0, -24, 50, {
          maxH: 30,
          shadow: true,
          shadowBlur: 5,
          shadowOffsetY: 2
        });
        if (!crateDrawn) {
          drawMetalRect(ctx, -26, -34, 52, 24, { tone: 'brass', dir: 'h', radius: 5, rivets: true, shadow: 3 });
        }
        rrect(ctx, -18, -29, 36, 14, 3);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.font = '800 9.8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${mc.P} N`, 0, -21.5);
        drawPulleyWheel(ctx, -15, -8, 6.8, lift * 10);
        drawPulleyWheel(ctx, 15, -8, 6.8, lift * 10);
        drawArrowPx(ctx, 26, -22, 66, -22, '#34d399', 2.9, 8);
        drawArrowPx(ctx, 0, -34, 0, -64, '#38bdf8', 2.1, 6.5);
        if (mc.eta < 0.995) {
          drawArrowPx(ctx, -26, -12, -52, -12, '#f87171', 2.1, 6.5);
        }
        ctx.restore();

        // Vertical weight vector P from carriage center of mass
        const cmX = bx - Math.sin(ang) * 20;
        const cmY = by - Math.cos(ang) * 20;
        drawArrowPx(ctx, cmX, cmY, cmX, Math.min(benchY - 4, cmY + 46), '#f59e0b', 2.8, 7.5);
        drawPill(ctx, cmX - 36, cmY - 38, `F = ${fmt(mc.F, 1)} N`, '#34d399', dark, { fontSize: 9.6, height: 19, padX: 7, mono: true });
        drawPill(ctx, rx0 + baseW * 0.5, bayY + 22, `L / h = ${fmt(mc.idealMA, 1)}× · P = ${mc.P} N`, '#fbbf24', dark, { fontSize: 9.6, height: 19, padX: 8, mono: true });
      } else if (state.machine === 'cikrik') {
        // Çıkrık — Ağır A-Şasi + Yivli Ahşap/Çelik Tambur + Eşmerkezli Kol (R vs r)
        const drumCX = bayX + bayW * 0.47;
        const rCrank = Math.min(80, usableH * 0.32);
        const rDrum = rCrank / mc.idealMA;
        const axleY = clamp(bayY + 26 + rCrank, bayY + 72, benchY - 76);
        const spin = lift * 32 / rDrum;

        drawContactShadow(ctx, drumCX, benchY + 1, 52, 6, 0.36);
        drawMetalRect(ctx, drumCX - 46, benchY - 7, 92, 8, { tone: 'dark', radius: 2 });
        drawBrassPin(ctx, drumCX - 36, benchY - 3, 2.8, 'brass');
        drawBrassPin(ctx, drumCX + 36, benchY - 3, 2.8, 'brass');

        ctx.strokeStyle = dark ? '#475569' : '#334155';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(drumCX - 34, benchY - 7); ctx.lineTo(drumCX - 6, axleY);
        ctx.moveTo(drumCX + 34, benchY - 7); ctx.lineTo(drumCX + 6, axleY);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(drumCX - 33, benchY - 9); ctx.lineTo(drumCX - 7, axleY + 2);
        ctx.stroke();

        ctx.save();
        ctx.strokeStyle = rgbaFromHex('#38bdf8', dark ? 0.52 : 0.62);
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(drumCX, axleY, rCrank, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        const ropeX = drumCX - rDrum;
        const loadTopY = clamp(axleY + rDrum + 38 - lift * 32, axleY + rDrum + 10, benchY - 46);
        drawBraidedRope(ctx, [[ropeX, axleY], [ropeX, loadTopY - 4]], 3.0);
        drawDimBracket(ctx, ropeX - 34, loadTopY, ropeX - 34, Math.min(benchY - 12, loadTopY + 34), 'h', '#fbbf24', dark, -4);

        const massW = clamp(38 + mc.P * 0.08, 40, 52);
        const massH = clamp(26 + mc.P * 0.05, 28, 36);
        drawCalibratedMass(ctx, ropeX, loadTopY, massW, massH, `${mc.P} N`, dark);
        drawArrowPx(ctx, ropeX, loadTopY + massH + 6, ropeX, Math.min(benchY - 3, loadTopY + massH + 22), '#f59e0b', 2.8, 7.5);

        drawPulleyWheel(ctx, drumCX, axleY, rDrum, spin);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(drumCX, axleY);
        ctx.lineTo(ropeX, axleY);
        ctx.stroke();

        const hx = drumCX + Math.cos(spin) * rCrank;
        const hy = axleY + Math.sin(spin) * rCrank;
        ctx.save();
        ctx.translate(drumCX, axleY);
        ctx.rotate(spin);
        drawMetalRect(ctx, -4, -5, rCrank + 8, 10, { tone: 'steel', radius: 4, shadow: 2 });
        drawBrassPin(ctx, 0, 0, 5.5, 'brass');
        ctx.restore();
        drawShadedSphere(ctx, hx, hy, 9.5, '#10b981', { glow: 0.45 });
        drawBrassPin(ctx, hx, hy, 3.2, 'brass');

        const tx = -Math.sin(spin);
        const ty = Math.cos(spin);
        const fLen = clamp(24 + mc.F * 0.16, 26, 44);
        drawArrowPx(ctx, hx, hy, hx + tx * fLen, hy + ty * fLen, '#34d399', 2.9, 8);

        drawPill(ctx, drumCX + rCrank * 0.72, bayY + 22, `R / r = ${fmt(mc.idealMA, 1)}×`, '#38bdf8', dark, { fontSize: 9.6, height: 19, padX: 7, mono: true });
        drawPill(ctx, drumCX - rCrank * 0.65, bayY + 22, `F = ${fmt(mc.F, 1)} N`, '#34d399', dark, { fontSize: 9.6, height: 19, padX: 7, mono: true });
      } else if (state.machine === 'vida') {
        // Vida (Helisel Kriko) — Dökme Somun Gövdesi + Dişli Çelik Mil + Dönen Tork Kolu
        const scX = bayX + bayW * 0.48;
        const baseH = clamp(usableH * 0.32, 48, 72);
        const nutTopY = benchY - baseH;
        const screwW = 26;
        const liftPx = lift * clamp(usableH * 0.16, 18, 34);
        const capstanY = nutTopY - 34 - liftPx;
        const leverR = clamp(54 + mc.idealMA * 14, 68, Math.min(126, bayW * 0.34));
        const pitchPx = clamp(15 - mc.idealMA * 1.5, 7, 13);
        const spin = lift * Math.PI * 4;

        drawContactShadow(ctx, scX, benchY + 1, 56, 6, 0.36);
        drawMetalRect(ctx, scX - 50, benchY - 9, 100, 10, { tone: 'dark', radius: 3 });
        drawBrassPin(ctx, scX - 40, benchY - 4, 3, 'brass');
        drawBrassPin(ctx, scX + 40, benchY - 4, 3, 'brass');

        const bodyG = ctx.createLinearGradient(scX - 36, nutTopY, scX + 36, benchY - 8);
        bodyG.addColorStop(0, '#475569');
        bodyG.addColorStop(0.42, '#94a3b8');
        bodyG.addColorStop(0.76, '#334155');
        bodyG.addColorStop(1, '#1e293b');
        ctx.fillStyle = bodyG;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(scX - 24, nutTopY + 10);
        ctx.lineTo(scX + 24, nutTopY + 10);
        ctx.lineTo(scX + 38, benchY - 9);
        ctx.lineTo(scX - 38, benchY - 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        drawMetalRect(ctx, scX - 28, nutTopY, 56, 12, { tone: 'brass', dir: 'h', radius: 3, shadow: 2 });

        const shaftTop = capstanY + 8;
        const shaftH = Math.max(24, nutTopY - shaftTop + 2);
        drawMetalRect(ctx, scX - screwW * 0.5, shaftTop, screwW, shaftH, { tone: 'steel', dir: 'h', radius: 2 });
        ctx.save();
        ctx.beginPath();
        ctx.rect(scX - screwW * 0.5, shaftTop, screwW, shaftH);
        ctx.clip();
        const phaseOff = ((lift * 28) % pitchPx);
        for (let ty = shaftTop - pitchPx; ty < nutTopY + pitchPx; ty += pitchPx) {
          const yLine = ty + phaseOff;
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(scX - screwW * 0.52, yLine);
          ctx.lineTo(scX + screwW * 0.52, yLine + pitchPx * 0.45);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.58)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(scX - screwW * 0.52, yLine - 1.4);
          ctx.lineTo(scX + screwW * 0.52, yLine + pitchPx * 0.45 - 1.4);
          ctx.stroke();
        }
        ctx.restore();

        drawDimBracket(ctx, scX + screwW * 0.5 + 14, nutTopY - pitchPx * 2.2, scX + screwW * 0.5 + 14, nutTopY - pitchPx * 1.2, 'a (adım)', '#38bdf8', dark, 6);

        const orbitRY = 14;
        ctx.save();
        ctx.strokeStyle = rgbaFromHex('#38bdf8', dark ? 0.55 : 0.65);
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(scX, capstanY, leverR, orbitRY, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        drawMetalRect(ctx, scX - 18, capstanY - 9, 36, 18, { tone: 'anodized', dir: 'h', radius: 4, shadow: 2 });
        const hx = scX + Math.cos(spin) * leverR;
        const hy = capstanY + Math.sin(spin) * orbitRY;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(scX, capstanY);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        drawBrassPin(ctx, scX, capstanY, 4.5, 'brass');
        drawShadedSphere(ctx, hx, hy, 8.5, '#10b981', { glow: 0.45 });

        const tx = -Math.sin(spin);
        const ty = Math.cos(spin) * 0.35;
        const tNorm = Math.hypot(tx, ty) || 1;
        drawArrowPx(ctx, hx, hy, hx + (tx / tNorm) * 34, hy + (ty / tNorm) * 34, '#34d399', 2.9, 8);

        drawMetalRect(ctx, scX - 30, capstanY - 17, 60, 8, { tone: 'brass', dir: 'h', radius: 2 });
        const massW = clamp(48 + mc.P * 0.08, 50, 66);
        const massH = clamp(28 + mc.P * 0.04, 28, 36);
        drawCalibratedMass(ctx, scX, capstanY - 21 - massH, massW, massH, `${mc.P} N`, dark);
        drawArrowPx(ctx, scX, Math.max(bayY + 26, capstanY - 46 - massH), scX, capstanY - 23 - massH, '#f59e0b', 2.8, 7.5);

        drawPill(ctx, scX - 66, bayY + 22, `2πb / a = ${fmt(mc.idealMA, 1)}×`, '#38bdf8', dark, { fontSize: 9.6, height: 19, padX: 7, mono: true });
        drawPill(ctx, scX + 66, bayY + 22, `F = ${fmt(mc.F, 1)} N`, '#34d399', dark, { fontSize: 9.6, height: 19, padX: 7, mono: true });
      } else if (state.machine === 'disli') {
        // Dişli Çark Sistemi — Birbirine Geçen Pirinç Pinyon (z₁) ve Büyük Çelik Çark (z₂)
        const z1 = 10;
        const z2 = Math.max(15, Math.round(z1 * mc.idealMA));
        const r2 = Math.min(64, usableH * 0.32);
        const r1 = r2 / mc.idealMA;
        const dist = r1 + r2;
        const g1X = bayX + bayW * 0.44 - dist * 0.46;
        const g2X = g1X + dist;
        const gearY = clamp(bayY + 46 + r2 * 0.72, bayY + 76, benchY - 76);
        const drumR = clamp(r2 * 0.42, 14, 22);
        const rotation = lift * 26 / drumR;
        // drawGearWheel centres the tooth at 0.42 of the pitch.
        const spin1 = rotation * mc.idealMA - 0.42 * 2 * Math.PI / z1;
        const spin2 = -rotation + ((z2 % 2 ? 0 : 0.5) - 0.42) * 2 * Math.PI / z2;

        drawContactShadow(ctx, g1X, benchY + 1, 24, 5, 0.34);
        drawContactShadow(ctx, g2X, benchY + 1, 30, 5, 0.34);
        drawMetalRect(ctx, g1X - 18, benchY - 6, 36, 7, { tone: 'dark', radius: 2 });
        drawMetalRect(ctx, g2X - 24, benchY - 6, 48, 7, { tone: 'dark', radius: 2 });
        drawMetalRect(ctx, g1X - 6, gearY, 12, benchY - gearY - 6, { tone: 'anodized', dir: 'h', radius: 2 });
        drawMetalRect(ctx, g2X - 7, gearY, 14, benchY - gearY - 6, { tone: 'anodized', dir: 'h', radius: 2 });

        const ropeX = g2X + drumR;
        const loadTopY = clamp(gearY + r2 * 0.62 + 26 - lift * 26, gearY + 26, benchY - 46);
        drawBraidedRope(ctx, [[ropeX, gearY], [ropeX, loadTopY - 4]], 2.8);

        drawGearWheel(ctx, g1X, gearY, r1, z1, spin1, 'brass', dark);
        drawGearWheel(ctx, g2X, gearY, r2, z2, spin2, 'steel', dark);
        drawPulleyWheel(ctx, g2X, gearY, drumR, spin2);

        const massW = clamp(36 + mc.P * 0.07, 38, 50);
        const massH = clamp(24 + mc.P * 0.05, 26, 34);
        drawCalibratedMass(ctx, ropeX, loadTopY, massW, massH, `${mc.P} N`, dark);
        drawArrowPx(ctx, ropeX, loadTopY + massH + 6, ropeX, Math.min(benchY - 3, loadTopY + massH + 22), '#f59e0b', 2.8, 7.5);

        const inX = g1X - r1 - 5;
        drawArrowPx(ctx, inX, gearY + 18, inX, gearY - 22, '#34d399', 2.9, 8);

        drawPill(ctx, (g1X + g2X) * 0.5, bayY + 22, `z₂ / z₁ = ${z2} / ${z1} (${fmt(mc.idealMA, 1)}×)`, '#38bdf8', dark, { fontSize: 9.6, height: 19, padX: 8, mono: true });
        drawPill(ctx, g1X - 10, gearY - r1 - 20, `F = ${fmt(mc.F, 1)} N`, '#34d399', dark, { fontSize: 9.4, height: 18, padX: 6, mono: true });
      } else if (state.machine === 'kama') {
        // Kama (Çift Eğik Düzlem) — Çelik Kama + İki Yana Açılan Sürgülü Çeneler
        const wCX = bayX + bayW * 0.50;
        const wedgeH = clamp(usableH * 0.42, 64, 96);
        const wedgeHalfW = clamp(wedgeH / (mc.idealMA * 1.15), 14, 34);
        const plunge = lift * clamp(usableH * 0.14, 16, 28);
        const tipY = benchY - 16 - (28 - plunge);
        const headY = tipY - wedgeH;
        const jawW = clamp(bayW * 0.19, 54, 78);
        const jawH = clamp(usableH * 0.30, 46, 66);
        const jawY = benchY - 14 - jawH;
        const split = (wedgeHalfW * (plunge / Math.max(1, wedgeH))) + 6;

        drawMetalRect(ctx, bayX + 26, benchY - 14, bayW - 52, 10, { tone: 'anodized', radius: 3 });

        const leftJawX = wCX - split - jawW;
        const rightJawX = wCX + split;
        drawContactShadow(ctx, leftJawX + jawW * 0.5, benchY - 12, jawW * 0.5, 4, 0.30);
        drawContactShadow(ctx, rightJawX + jawW * 0.5, benchY - 12, jawW * 0.5, 4, 0.30);
        drawWoodBox(ctx, leftJawX, jawY, jawW, jawH, { tone: 'walnut', radius: 5, grains: 6, cleats: true, shadow: 3 });
        drawWoodBox(ctx, rightJawX, jawY, jawW, jawH, { tone: 'walnut', radius: 5, grains: 6, cleats: true, shadow: 3 });
        drawMetalRect(ctx, leftJawX + jawW - 5, jawY + 2, 5, jawH - 4, { tone: 'steel', dir: 'h', radius: 1 });
        drawMetalRect(ctx, rightJawX, jawY + 2, 5, jawH - 4, { tone: 'steel', dir: 'h', radius: 1 });

        const midJawY = jawY + jawH * 0.5;
        drawArrowPx(ctx, leftJawX + 6, midJawY, Math.max(bayX + 24, leftJawX - 32), midJawY, '#f59e0b', 2.9, 8);
        drawArrowPx(ctx, rightJawX + jawW - 6, midJawY, Math.min(bayX + bayW - 24, rightJawX + jawW + 32), midJawY, '#f59e0b', 2.9, 8);
        drawPill(ctx, leftJawX + jawW * 0.5, jawY - 14, `P/2 = ${fmt(mc.P / 2, 0)} N`, '#f59e0b', dark, { fontSize: 9.2, height: 18, padX: 6, mono: true });
        drawPill(ctx, rightJawX + jawW * 0.5, jawY - 14, `P/2 = ${fmt(mc.P / 2, 0)} N`, '#f59e0b', dark, { fontSize: 9.2, height: 18, padX: 6, mono: true });

        const wGrad = ctx.createLinearGradient(wCX - wedgeHalfW, headY, wCX + wedgeHalfW, tipY);
        wGrad.addColorStop(0, '#f8fafc');
        wGrad.addColorStop(0.45, '#94a3b8');
        wGrad.addColorStop(0.52, '#cbd5e1');
        wGrad.addColorStop(1, '#334155');
        ctx.fillStyle = wGrad;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(wCX - wedgeHalfW, headY);
        ctx.lineTo(wCX + wedgeHalfW, headY);
        ctx.lineTo(wCX, tipY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(wCX, headY + 4);
        ctx.lineTo(wCX, tipY - 4);
        ctx.stroke();
        drawMetalRect(ctx, wCX - wedgeHalfW - 3, headY - 6, wedgeHalfW * 2 + 6, 7, { tone: 'brass', dir: 'h', radius: 2 });

        const fStart = Math.max(bayY + 26, headY - 44);
        drawArrowPx(ctx, wCX, fStart, wCX, headY - 8, '#34d399', 3.0, 8.5);
        drawPill(ctx, wCX - 64, bayY + 22, `L / d = ${fmt(mc.idealMA, 1)}×`, '#38bdf8', dark, { fontSize: 9.6, height: 19, padX: 7, mono: true });
        drawPill(ctx, wCX + 64, bayY + 22, `F = ${fmt(mc.F, 1)} N`, '#34d399', dark, { fontSize: 9.6, height: 19, padX: 7, mono: true });
      } else {
        // Kayışlı Kasnak Sistemi — Küçük Tahrik Kasnağı (r₁) + V-Kayışı + Büyük Kasnak (r₂)
        const r2 = Math.min(58, usableH * 0.29);
        const r1 = r2 / mc.idealMA;
        const span = clamp(bayW * 0.44, r1 + r2 + 34, bayW - 140);
        const p1X = bayX + bayW * 0.46 - span * 0.48;
        const p2X = p1X + span;
        const pY = clamp(bayY + 44 + r2 * 0.72, bayY + 74, benchY - 76);
        const drumR = clamp(r2 * 0.42, 14, 21);
        const spin2 = -lift * 26 / drumR;
        const spin1 = spin2 * mc.idealMA;

        drawContactShadow(ctx, p1X, benchY + 1, 22, 5, 0.34);
        drawContactShadow(ctx, p2X, benchY + 1, 28, 5, 0.34);
        drawMetalRect(ctx, p1X - 16, benchY - 6, 32, 7, { tone: 'dark', radius: 2 });
        drawMetalRect(ctx, p2X - 22, benchY - 6, 44, 7, { tone: 'dark', radius: 2 });
        drawMetalRect(ctx, p1X - 5, pY, 10, benchY - pY - 6, { tone: 'anodized', dir: 'h', radius: 2 });
        drawMetalRect(ctx, p2X - 6, pY, 12, benchY - pY - 6, { tone: 'anodized', dir: 'h', radius: 2 });

        const sinA = clamp((r2 - r1) / Math.max(1, span), -0.85, 0.85);
        const alpha = Math.asin(sinA);
        const topA = -Math.PI * 0.5 - alpha;
        const botA = Math.PI * 0.5 + alpha;
        const t1x = p1X + Math.cos(topA) * r1; const t1y = pY + Math.sin(topA) * r1;
        const t2x = p2X + Math.cos(topA) * r2; const t2y = pY + Math.sin(topA) * r2;
        const b1x = p1X + Math.cos(botA) * r1; const b1y = pY + Math.sin(botA) * r1;
        const b2x = p2X + Math.cos(botA) * r2; const b2y = pY + Math.sin(botA) * r2;

        ctx.save();
        ctx.strokeStyle = dark ? '#0f172a' : '#1e293b';
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.moveTo(t1x, t1y); ctx.lineTo(t2x, t2y);
        ctx.moveTo(b1x, b1y); ctx.lineTo(b2x, b2y);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = lift * 96;
        ctx.beginPath();
        ctx.moveTo(t1x, t1y); ctx.lineTo(t2x, t2y);
        ctx.stroke();
        ctx.lineDashOffset = -(lift * 96);
        ctx.beginPath();
        ctx.moveTo(b1x, b1y); ctx.lineTo(b2x, b2y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        const ropeX = p2X + drumR;
        const loadTopY = clamp(pY + r2 * 0.58 + 26 - lift * 26, pY + 26, benchY - 46);
        drawBraidedRope(ctx, [[ropeX, pY], [ropeX, loadTopY - 4]], 2.8);

        drawPulleyWheel(ctx, p1X, pY, r1, spin1);
        drawPulleyWheel(ctx, p2X, pY, r2, spin2);
        drawPulleyWheel(ctx, p2X, pY, drumR, spin2);

        const massW = clamp(36 + mc.P * 0.07, 38, 50);
        const massH = clamp(24 + mc.P * 0.05, 26, 34);
        drawCalibratedMass(ctx, ropeX, loadTopY, massW, massH, `${mc.P} N`, dark);
        drawArrowPx(ctx, ropeX, loadTopY + massH + 6, ropeX, Math.min(benchY - 3, loadTopY + massH + 22), '#f59e0b', 2.8, 7.5);

        drawArrowPx(ctx, p1X - r1 - 6, pY + 18, p1X - r1 - 6, pY - 22, '#34d399', 2.9, 8);

        drawPill(ctx, (p1X + p2X) * 0.5, bayY + 22, `r₂ / r₁ = ${fmt(mc.idealMA, 1)}×`, '#38bdf8', dark, { fontSize: 9.6, height: 19, padX: 8, mono: true });
        drawPill(ctx, p1X - 4, pY - r1 - 20, `F = ${fmt(mc.F, 1)} N`, '#34d399', dark, { fontSize: 9.4, height: 18, padX: 6, mono: true });
      }

      // Right-Side Pro Studio Telemetry Console
      const _ins = lab.insets || { left: 4, right: 4 };
      const maxEdge = (lab.width || 360) - (_ins.right || 4) - 6;
      const mx = Math.min(bayX + bayW + 12, Math.max(_ins.left || 4, maxEdge - 104));
      const mw = Math.max(96, Math.min(rightW, maxEdge - mx));
      const meterH = 48;
      drawDigitalMeter(ctx, mx, bayY, mw, meterH, {
        title: 'GEREKLİ KUVVET (F)',
        value: `${fmt(mc.F, 1)}`,
        unit: 'N',
        sub: `İdeal: ${fmt(idealF, 1)} N`,
        accent: '#34d399',
        dark
      });
      drawDigitalMeter(ctx, mx, bayY + meterH + 8, mw, meterH, {
        title: 'GERÇEK KAZANÇ',
        value: `${fmt(mc.realMA, 2)}×`,
        sub: `İdeal Oran: ${fmt(mc.idealMA, 1)}×`,
        accent: '#38bdf8',
        dark
      });
      drawDigitalMeter(ctx, mx, bayY + (meterH + 8) * 2, mw, meterH, {
        title: 'ÇEKİLEN YOL (h=1 m)',
        value: `${fmt(mc.pullDist, 1)}`,
        unit: 'm',
        sub: `Verim η = %${fmt(mc.eta * 100, 0)}`,
        accent: '#fbbf24',
        dark
      });

      // Lower Force & Efficiency Visual Comparison Card
      const cardY = bayY + (meterH + 8) * 3 + 2;
      const cardH = Math.max(76, bayY + bayH - cardY);
      if (cardH >= 64) {
        drawCard(ctx, mx, cardY, mw, cardH, dark, {
          title: 'KUVVET & VERİM DENGESİ',
          accent: '#f59e0b',
          radius: 10
        });
        const padX = 10;
        const barW = mw - padX * 2;
        const rows = [
          { label: 'Yük (P)', val: `${mc.P} N`, frac: 1, col: '#f59e0b' },
          { label: 'Kuvvet (F)', val: `${fmt(mc.F, 1)} N`, frac: clamp(mc.F / Math.max(1, mc.P), 0.04, 1), col: '#34d399' },
          { label: 'Verim (η)', val: `%${fmt(mc.eta * 100, 0)}`, frac: mc.eta, col: '#38bdf8', loss: 1 - mc.eta }
        ];
        const startY = cardY + 26;
        const rowStep = Math.min(24, (cardH - 32) / rows.length);
        rows.forEach((row, idx) => {
          const ry = startY + idx * rowStep;
          ctx.font = '700 9.4px "Outfit", system-ui, sans-serif';
          ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(row.label, mx + padX, ry);
          ctx.font = '700 9.4px "JetBrains Mono", monospace';
          ctx.fillStyle = toneColor(row.col, dark);
          ctx.textAlign = 'right';
          ctx.fillText(String(row.val).replace(/(\d)\.(\d)/g, '$1,$2'), mx + mw - padX, ry);

          const trackY = ry + 12;
          rrect(ctx, mx + padX, trackY, barW, 5.5, 2.5);
          ctx.fillStyle = dark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.10)';
          ctx.fill();
          rrect(ctx, mx + padX, trackY, Math.max(4, barW * row.frac), 5.5, 2.5);
          ctx.fillStyle = row.col;
          ctx.fill();
          if (row.loss && row.loss > 0.01) {
            rrect(ctx, mx + padX + barW * row.frac + 1, trackY, Math.max(2, barW * row.loss - 1), 5.5, 2.5);
            ctx.fillStyle = 'rgba(248, 113, 113, 0.72)';
            ctx.fill();
          }
        });
      }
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
          title: 'Mekanik Orana Göre Uygulanan Kuvvet',
          xLabel: 'İdeal Kazanç',
          yLabel: 'F (N)',
          xMin: 1.0,
          xMax: 5.0,
          yMin: 0,
          yMax: Math.ceil(Math.max(mc.P, mc.F * 1.12)),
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
    title: 'Basit Harmonik Hareket ve Faz Çemberi',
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
      { id: 'ampCm', label: 'Genlik', min: 4, max: 20, step: 1, default: 12, unit: 'cm' },
      { id: 'kSpring', label: 'Yay Sabiti', min: 10, max: 100, step: 5, default: 40, unit: 'N/m' },
      { id: 'massKg', label: 'Kütle', min: 0.5, max: 5.0, step: 0.5, default: 1.0, unit: 'kg' }
    ],
    presets: [
      { label: 'Standart Salınım', values: { ampCm: 12, kSpring: 40, massKg: 1.0 } },
      { label: 'Sert Yay', values: { ampCm: 10, kSpring: 90, massKg: 1.0 } },
      { label: 'Ağır Kütle', values: { ampCm: 16, kSpring: 20, massKg: 4.0 } }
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
      state.phase = ((state.phase || 0) + omega * dts) % (Math.PI * 2);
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
          title: 'Kütleye Göre Salınım Periyodu',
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
      { id: 'thetaDeg', label: 'Saçılma Açısı', min: 15, max: 180, step: 5, default: 90, unit: '°', visibleWhen: st => st.qMode === 'compton' },
      { id: 'lambda0Pm', label: 'Gelen Dalga Boyu', min: 20, max: 120, step: 5, default: 50, unit: 'pm', visibleWhen: st => st.qMode === 'compton' },
      { id: 'accVolt', label: 'Hızlandırıcı Gerilim', min: 50, max: 1000, step: 50, default: 250, unit: 'V', visibleWhen: st => st.qMode === 'debroglie' }
    ],
    presets: [
      { label: '90° Compton Saçılması', values: { qMode: 'compton', thetaDeg: 90, lambda0Pm: 50, accVolt: 250 } },
      { label: '180° Geri Saçılma', values: { qMode: 'compton', thetaDeg: 180, lambda0Pm: 50, accVolt: 250 } },
      { label: 'de Broglie', values: { qMode: 'debroglie', thetaDeg: 90, lambda0Pm: 50, accVolt: 250 } }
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
      const E0keV = CONST.hc_eVnm / lam0;
      const E1keV = CONST.hc_eVnm / lamPrime;
      const KeKeV = Math.max(0, E0keV - E1keV);
      const V = Math.max(10, Number(state.accVolt) || 250);
      const lamDB_pm = 1226.4 / Math.sqrt(V);
      // K = (gamma - 1) m c². Both views use the same recoil speed relative to light.
      const recoilBeta = Math.sqrt(1 - (1 + KeKeV / 511) ** -2);
      return { lam0, dLam, lamPrime, E0keV, E1keV, KeKeV, recoilBeta, V, lamDB_pm };
    },
    init(state) {
      state.animT = 0;
      state.cycle = 0;
      state.finished = false;
    },
    onControlChange(state, id) {
      if (id !== 'scrub') this.init(state);
    },
    update(state, dt) {
      const dts = clamp(dt, 0, 0.05);
      state.animT += dts;
      if (state.qMode === 'compton') {
        state.cycle = Math.min(1, state.animT * 0.45);
        state.finished = state.cycle >= 1;
      }
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const st = getStageLayout(lab, { minWidth: 360 });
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

      studioArt.surface(ctx,'alloy',chX+6,chY+6,chW-12,chH-12,.15);
      studioArt.fasten(ctx,chX+8,chY+8,chW-16,chH-16);
      if (state.qMode === 'compton') {
        const thRad = ((Number(state.thetaDeg) || 90) * Math.PI) / 180;
        // The detector moves on a graduated goniometer concentric with the target.
        const detR = Math.min(chW, chH) * 0.38;
        ctx.save();
        ctx.translate(cx, cy);
        const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, detR * 1.2);
        wash.addColorStop(0, '#2873ac42');
        wash.addColorStop(.72, '#243f792e');
        wash.addColorStop(1, '#13274a00');
        ctx.fillStyle = wash;
        ctx.fillRect(-detR * 1.2, -detR * 1.2, detR * 2.4, detR * 2.4);
        for (const [r, ink, width] of [[1, '#142743', 15], [1, '#547694', 1.2], [.94,'#7c9fbb52',1], [.5,'#689cbc38',1]]) {
          ctx.strokeStyle = ink;
          ctx.lineWidth = width;
          ctx.beginPath(); ctx.arc(0, 0, detR * r, 0, Math.PI * 2); ctx.stroke();
        }
        for (let deg = 0; deg < 360; deg += 5) {
          const major = deg % 30 === 0;
          ctx.rotate(deg ? -Math.PI / 36 : 0);
          ctx.fillStyle = major ? '#9abedc' : '#6686aa';
          ctx.fillRect(detR - 6, -0.65, major ? 12 : 4, 1.3);
        }
        ctx.restore();
        studioArt.collar(ctx,cx,cy,detR*1.055,24,true);
      studioArt.turbineRing(ctx,cx,cy,detR*1.055,36,8);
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
        ctx.strokeStyle = 'rgba(251,191,36,0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx, cy, 34, -thRad, 0); ctx.stroke();
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-thRad);
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = '#ffce7473';
        ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(detR, 0); ctx.stroke();
        ctx.setLineDash([]);
        ctx.translate(detR, 0);
        const fit = clamp(detR / 142, .48, 1);
        ctx.scale(fit, fit);
        drawMetalRect(ctx, -4, -17, 28, 34, { radius: 5, base: '#475569' });
        drawMetalRect(ctx, -10, -12, 12, 24, { radius: 2, base: '#ca8a04' });
        for (let j = 0; j < 4; j++) ctx.fillRect(6 + j * 4, -10, 2, 20);
        ctx.fillStyle = '#ffe299';
        ctx.fillRect(-11, -9, 3, 18);
        ctx.restore();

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
            cx + Math.cos(thRad) * rF, cy - Math.sin(thRad) * rF, '#fbbf24', 7 * Math.min(1, rF / 56) * q.lam0 / q.lamPrime);
          // Exact Compton electron recoil angle tan(phi) = cot(theta/2) / (1 + alpha)
          const alphaC = q.E0keV / 511;
          const halfTh = thRad * 0.5;
          const phi = Math.atan2(1, (1 + alphaC) * Math.tan(halfTh));
          const ex = cx + Math.cos(phi) * (rF * q.recoilBeta);
          const ey = cy + Math.sin(phi) * (rF * q.recoilBeta);
          drawArrowPx(ctx, cx, cy, ex, ey, '#38bdf8', 2.2);
          drawShadedSphere(ctx, ex, ey, 7.5, '#38bdf8');
        }
      } else {
        // Vakum Elektron Kırınım Tüpü + Fosfor Yeşil Kırınım Ekranı
        const gunX = chX + 26;
        const foilX = chX + chW * 0.36;
        const scrX = chX + chW * 0.72;

        const shellH=Math.min(chH*.33,79);
        const glass=ctx.createLinearGradient(0,cy-shellH,0,cy+shellH);
        ['#619fc880','#b9f3ff1c','#66aecc0a','#528cc42d','#9be6fb66'].forEach((col,i)=>glass.addColorStop(i/4,col));
        ctx.fillStyle=glass;
        ctx.beginPath();ctx.roundRect(gunX+17,cy-shellH,scrX-gunX-17,2*shellH,21);ctx.fill();
        for(let j=0;j<5;j++)studioArt.metal(ctx,gunX+37+j*6,cy-shellH*.51,4,shellH*1.02,true);
        for(const y of [cy-shellH,cy+shellH])studioArt.metal(ctx,gunX+45,y,scrX-gunX-45,4);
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

        studioArt.collar(ctx,scrX,cy,scrR*1.06,16);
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
              title: 'Compton Dalga Boyu Kayması',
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
