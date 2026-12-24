import * as studioArt from '../studio_illustration.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { addBench, addContactAO, addInstrumentDisplay, pbrMat } from '../../core/rigs3d_helpers.js';
import { drawInstrumentPill } from './g9_visual_kit.js';

const forces = {
  strong: { label: 'Güçlü nükleer', example: 'Çekirdeğin bir arada kalması', range: 'Çok kısa', strength: 'Çekirdek ölçeğinde baskın' },
  electric: { label: 'Elektromanyetik', example: 'Zıt elektrik yüklerinin çekimi', range: 'Uzun', strength: 'Kütle çekimine göre çok güçlü' },
  weak: { label: 'Zayıf nükleer', example: 'Nötronun beta bozunması', range: 'Çok kısa', strength: 'Güçlü nükleer etkileşimden zayıf' },
  gravity: { label: 'Kütle çekimi', example: 'Ay’ın Dünya çevresindeki hareketi', range: 'Uzun', strength: 'Parçacık ölçeğinde çok zayıf' }
};
const colors = { orange: '#e88139', blue: '#4996d6', mint: '#30b498', pale: '#a5aec1' };

function relForceAt(mode, sep) {
  const r = Math.max(0.4, Number(sep) || 1);
  if (mode === 'strong') return Math.exp(-2.8 * (r - 1)) / (r * r);
  if (mode === 'weak') return Math.exp(-4.5 * (r - 1)) / (r * r);
  return 1 / (r * r);
}

function scene(state) {
  const t = state.phase % 6;
  const sep = Math.max(0.5, Math.min(3, Number(state.sepScale) || 1));
  switch (state.force) {
    case 'electric': {
      const base = 0.85 + 0.55 * Math.min(sep, 2.5);
      const x = base + 0.22 * Math.cos(t * Math.PI / 3);
      return [[-x, 0, 0.35, colors.orange, '+'], [x, 0, 0.35, colors.blue, '−']];
    }
    case 'weak':
      return t < 3
        ? [[0, 0, 0.46, colors.blue, 'n']]
        : [[0, 0, 0.46, colors.orange, 'p'], [0.45 + (t - 3) * 0.61 * Math.min(sep, 1.5), 0.34, 0.19, colors.mint, 'e−'],
          [-0.45 - (t - 3) * 0.61 * Math.min(sep, 1.5), -0.34, 0.17, colors.pale, 'ν̄']];
    case 'gravity': {
      const orbitScale = 0.72 + 0.28 * Math.min(sep, 2.4);
      const omega = Math.PI / 3 * Math.pow(orbitScale, -1.5);
      const angle = (state.phase || 0) * omega;
      return [[0, 0, 0.73, colors.blue, 'Dünya'], [1.97 * orbitScale * Math.cos(angle), 1.19 * orbitScale * Math.sin(angle), 0.25, colors.pale, 'Ay']];
    }
    default: {
      const spread = 0.8 + 0.42 * (sep - 0.5);
      return [[-0.32 * spread, 0.26 * spread, 0.39, colors.orange, 'p'], [0.30 * spread, 0.30 * spread, 0.39, colors.blue, 'n'],
        [-0.31 * spread, -0.37 * spread, 0.39, colors.blue, 'n'], [0.33 * spread, -0.32 * spread, 0.39, colors.orange, 'p']];
    }
  }
}

export const FUNDAMENTAL_FORCES_SIM = {
  code: 'FİZ.9.2.5',
  grade: 9,
  theme: 'Kuvvet ve Hareket',
  mode: '2d',
  supports3D: true,
  title: 'Doğadaki Dört Temel Kuvvet',
  skill: 'FBAB2 • Temel Kuvvetleri Karşılaştırma (KB2.7)',
  outcome: 'Dört temel etkileşimi etkili oldukları ölçeklere ve gözlenen olaylara göre karşılaştırır.',
  context: 'Çekirdek, elektrik yükleri, beta bozunması ve Dünya–Ay örneklerini sırayla inceleyin.',
  steps: [
    'Tahmin Et: Atom çekirdeğini bir arada tutan kuvvetle gezegenleri yörüngede tutan kuvvet aynı mıdır, menzilleri nasıl karşılaştırılır?',
    'Gözle: Etkileşim seçiciden dört temel kuvveti (güçlü, elektromanyetik, zayıf, kütle çekim) sırayla açıp etki alanını, bağıl şiddetini ve menzilini incele.',
    'Açıkla: Kütle çekim en zayıf etkileşim olmasına rağmen gök cisimlerinde neden baskın olduğunu menzil ve yük özellikleriyle açıkla.'
  ],
  misconception: 'Kütle çekimi büyük cisimler arasındaki olaylarda öne çıkar. Atom çekirdeğinin bir arada kalmasını güçlü nükleer etkileşim açıklar.',
  boundary: 'Hareketler ve parçacık boyutları temsilidir. Oklar karşılıklı çekimin yönünü gösterir. Göreli güç karşılaştırması parçacık ölçeğine bağlıdır.',
  legend: [
    { color: PALETTE.red, label: 'Güçlü Nükleer' },
    { color: PALETTE.blue, label: 'Elektromanyetik' },
    { color: PALETTE.violet, label: 'Zayıf Nükleer' },
    { color: PALETTE.amber, label: 'Kütle Çekim' }
  ],
  controls: [
    { id: 'force', label: 'Etkileşim', type: 'select', default: 'strong',
      options: Object.entries(forces).map(([value, item]) => ({ value, label: item.label })) },
    { id: 'sepScale', label: 'Mesafe Katsayısı', min: 0.5, max: 3, step: 0.25, default: 1, unit: '×' }
  ],
  presets: [
    { label: 'Güçlü Nükleer', values: { force: 'strong', sepScale: 1 } },
    { label: 'Elektromanyetik', values: { force: 'electric', sepScale: 1 } },
    { label: 'Zayıf Nükleer', values: { force: 'weak', sepScale: 1 } },
    { label: 'Kütle Çekim', values: { force: 'gravity', sepScale: 1 } }
  ],
  probe: {
    question: 'Hangi olay zayıf nükleer etkileşime örnektir?',
    options: ['Mıknatısın demiri çekmesi', 'Ay’ın Dünya çevresinde dolanması', 'Nötronun beta bozunması', 'Çekirdeğin bir arada kalması'],
    correct: 2,
    explanation: 'Beta bozunmasında zayıf nükleer etkileşim rol oynar.'
  },
  init(state) { state.phase = 0; },
  onControlChange(state) { state.phase = 0; },
  update(state, dt) { state.phase += dt; },
  render2D(lab, state) {
    lab.setView(0, 0, 8.6, '', 5.5);
    lab.drawStudioBay({ mode: 'modern' });
    const { ctx } = lab;
    const dark = lab.isDark;
    const mode = state.force || 'strong';
    const item = forces[mode] || forces.strong;
    const accents = { strong: '#f97316', electric: '#38bdf8', weak: '#a855f7', gravity: '#60a5fa' };
    const frame = lab.drawScienceFrame(-3.8, 2.35, 3.8, -2.2, { deep: true, accent: accents[mode], accentBar: true });
    const axis = lab.toScreen(0, 0);
    const bodies = scene(state);
    for(const [x,y,r] of bodies){
      const p=lab.toScreen(x,y);
      studioArt.pool(ctx,p.x,p.y,r*lab.scale*2.4,r*lab.scale*2.4,accents[mode],.24);


    }
    const ph = Number(state.phase || 0);
    const tMod = ph % 6;

    const drawArrowhead = (x, y, ang, size, col) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.lineTo(-size * 0.75, -size * 0.52);
      ctx.lineTo(-size * 0.45, 0);
      ctx.lineTo(-size * 0.75, size * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // Clip scenic field geometry neatly inside viewport frame
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(frame.x + 3, frame.y + 3, Math.max(4, frame.w - 6), Math.max(4, frame.h - 6), 12);
    ctx.clip();

    // Precision chamber aperture ticks & recessed viewport corner fasteners
    const dialR = Math.max(28, Math.min(frame.w, frame.h) * 0.44);
    ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(71, 85, 105, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(axis.x, axis.y, dialR, 0, Math.PI * 2);
    ctx.stroke();
    for (let ti = 0; ti < 24; ti++) {
      const ta = (ti * Math.PI) / 12;
      const major = ti % 6 === 0;
      const r0 = dialR - (major ? 7 : 3.5);
      ctx.beginPath();
      ctx.moveTo(axis.x + Math.cos(ta) * r0, axis.y + Math.sin(ta) * r0);
      ctx.lineTo(axis.x + Math.cos(ta) * dialR, axis.y + Math.sin(ta) * dialR);
      ctx.stroke();
    }
    for (const [fx, fy] of [
      [frame.x + 12, frame.y + 12],
      [frame.x + frame.w - 12, frame.y + 12],
      [frame.x + 12, frame.y + frame.h - 12],
      [frame.x + frame.w - 12, frame.y + frame.h - 12]
    ]) {
      ctx.fillStyle = dark ? '#334155' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(fx, fy, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(203, 213, 225, 0.45)' : 'rgba(30, 41, 59, 0.42)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    const sheenG = ctx.createLinearGradient(frame.x, frame.y, frame.x, frame.y + 22);
    sheenG.addColorStop(0, dark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.32)');
    sheenG.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheenG;
    ctx.fillRect(frame.x + 3, frame.y + 3, Math.max(4, frame.w - 6), 22);

    if (mode === 'strong') {
      // Deep nuclear potential well rings & femtometre scale bar
      const wellR = Math.max(20, lab.scale * 1.48);
      const well = ctx.createRadialGradient(axis.x, axis.y, 4, axis.x, axis.y, wellR);
      well.addColorStop(0, dark ? 'rgba(249, 115, 22, 0.34)' : 'rgba(234, 88, 12, 0.22)');
      well.addColorStop(0.52, dark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(245, 158, 11, 0.10)');
      well.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = well;
      ctx.beginPath();
      ctx.arc(axis.x, axis.y, wellR, 0, Math.PI * 2);
      ctx.fill();

      for (const [rf, al] of [[0.92, 0.36], [1.22, 0.22]]) {
        ctx.strokeStyle = dark ? `rgba(251, 146, 60, ${al})` : `rgba(194, 65, 12, ${al})`;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(axis.x, axis.y, Math.max(8, lab.scale * rf), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // QCD cycloid gluon exchange bonds linking all 4 nucleons
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          lab.drawGluonLink(bodies[i][0], bodies[i][1], bodies[j][0], bodies[j][1], {
            loops: 5, ampPx: 4.4, lineWidth: 1.85, color: '#fbbf24', phase: ph * 4.5 + i * 1.4 + j
          });
        }
      }

      // Shaded nucleons with ghost internal RGB quark triads
      const qRgb = ['#ef4444', '#22c55e', '#3b82f6'];
      bodies.forEach(([x, y, r, color, label], bi) => {
        const isP = label === 'p';
        lab.drawParticleSphere(x, y, r, isP ? '#ea580c' : '#2563eb', {
          glow: true, glowAlpha: 0.28, glowScale: 1.55
        });
        const p = lab.toScreen(x, y);
        const rp = Math.max(8, r * lab.scale);
        studioArt.shellReflection(ctx,p.x,p.y,rp);
        for (let q = 0; q < 3; q++) {
          const qa = ph * 1.6 * (bi % 2 ? 1 : -1) + q * (Math.PI * 2) / 3 + bi;
          const qx = p.x + Math.cos(qa) * rp * 0.44;
          const qy = p.y + Math.sin(qa) * rp * 0.44;
          ctx.fillStyle = qRgb[q];
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.arc(qx, qy, Math.max(2.2, rp * 0.16), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (isP) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.beginPath();
          ctx.arc(p.x, p.y + 0.5, Math.max(7, rp * 0.48), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 ${Math.max(10, rp * 0.56)}px "Outfit", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawRichCtxText(ctx, isP ? 'p⁺' : 'n⁰', p.x, p.y + 0.5);
      });

      // Femtometre scale bracket beneath nucleus
      const sL = lab.toScreen(-1.05, -1.24);
      const sR = lab.toScreen(1.05, -1.24);
      ctx.strokeStyle = dark ? 'rgba(226, 232, 240, 0.55)' : 'rgba(51, 65, 85, 0.58)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(sL.x, sL.y - 4); ctx.lineTo(sL.x, sL.y + 4);
      ctx.moveTo(sL.x, sL.y); ctx.lineTo(sR.x, sR.y);
      ctx.moveTo(sR.x, sR.y - 4); ctx.lineTo(sR.x, sR.y + 4);
      ctx.stroke();
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, '≈ 10⁻¹⁵ m (Taşıyıcı: Gluon)', (sL.x + sR.x) * 0.5, sL.y + 13);
    } else if (mode === 'electric' && bodies.length >= 2) {
      const p0 = lab.toScreen(bodies[0][0], bodies[0][1]);
      const p1 = lab.toScreen(bodies[1][0], bodies[1][1]);
      const midX = (p0.x + p1.x) * 0.5;
      const midY = (p0.y + p1.y) * 0.5;
      const sep = Math.max(24, p1.x - p0.x);
      const fieldCol = dark ? 'rgba(56, 189, 248, 0.42)' : 'rgba(2, 132, 199, 0.36)';

      // Outer diverging radial field arcs on both poles
      ctx.strokeStyle = dark ? 'rgba(56, 189, 248, 0.24)' : 'rgba(2, 132, 199, 0.20)';
      ctx.lineWidth = 1.2;
      for (const aDeg of [-148, -118, 118, 148]) {
        const a = (aDeg * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(p0.x + Math.cos(a) * 90, p0.y + Math.sin(a) * 62, p0.x + Math.cos(a) * 185, p0.y + Math.sin(a) * 145);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(p1.x - Math.cos(a) * 90, p1.y + Math.sin(a) * 62, p1.x - Math.cos(a) * 185, p1.y + Math.sin(a) * 145);
        ctx.stroke();
      }

      // Symmetric curved electric dipole field lines with + -> - directional arrows
      ctx.strokeStyle = fieldCol;
      ctx.lineWidth = 1.45;
      for (const f of [-0.95, -0.58, -0.28, 0.28, 0.58, 0.95]) {
        const cy = midY + sep * f;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(midX, cy, p1.x, p1.y);
        ctx.stroke();
        const apexY = 0.25 * p0.y + 0.5 * cy + 0.25 * p1.y;
        drawArrowhead(midX, apexY, 0, 5.2, dark ? '#7dd3fc' : '#0284c7');
      }

      // Dual-pass glowing virtual photon (γ) propagator wave
      const tracePhoton = () => {
        ctx.beginPath();
        for (let s = 0; s <= 32; s++) {
          const u = s / 32;
          const sx = p0.x + (p1.x - p0.x) * u;
          const sy = p0.y + Math.sin(u * Math.PI * 10 - ph * 8) * 6 * Math.sin(u * Math.PI);
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
      };
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
      ctx.lineWidth = 5.5;
      tracePhoton();
      ctx.stroke();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.1;
      tracePhoton();
      ctx.stroke();
      ctx.fillStyle = dark ? '#fde68a' : '#b45309';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('sanal foton (γ)', midX, midY - 13);

      for (const [x, y, r, col, label] of bodies) {
        const isPos = label === '+';
        lab.drawParticleSphere(x, y, r, isPos ? '#ea580c' : '#2563eb', {
          glow: true, glowScale: 2.1, glowAlpha: 0.34,
          label, fontSize: Math.max(13, r * lab.scale * 0.85), textColor: '#ffffff'
        });
      }
    } else if (mode === 'weak') {
      const p0 = lab.toScreen(0, 0);
      const decaying = tMod >= 3 && bodies.length >= 3;
      const pulse = 0.5 + 0.5 * Math.sin(ph * 6);
      const auraR = Math.max(18, lab.scale * (decaying ? 1.55 : 0.95 + pulse * 0.16));
      const burst = ctx.createRadialGradient(p0.x, p0.y, 4, p0.x, p0.y, auraR);
      burst.addColorStop(0, `rgba(168, 85, 247, ${decaying ? 0.38 : 0.24})`);
      burst.addColorStop(0.6, 'rgba(168, 85, 247, 0.09)');
      burst.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = burst;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, auraR, 0, Math.PI * 2);
      ctx.fill();

      if (decaying) {
        const pe = lab.toScreen(bodies[1][0], bodies[1][1]);
        const pv = lab.toScreen(bodies[2][0], bodies[2][1]);
        const frac = Math.min(1, (tMod - 3) / 1.1);
        const wx = p0.x + (pe.x - p0.x) * 0.42 * frac;
        const wy = p0.y + (pe.y - p0.y) * 0.42 * frac;

        // Momentum trail arcs
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.48)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(pe.x, pe.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.44)';
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(pv.x, pv.y); ctx.stroke();
        ctx.setLineDash([]);

        // Animated pulsing violet W⁻ boson propagator leg
        const dx = wx - p0.x;
        const dy = wy - p0.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        const traceW = () => {
          ctx.beginPath();
          for (let s = 0; s <= 20; s++) {
            const u = s / 20;
            const wave = Math.sin(u * Math.PI * 7 - ph * 10) * 5 * Math.sin(u * Math.PI);
            const sx = p0.x + dx * u + nx * wave;
            const sy = p0.y + dy * u + ny * wave;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
        };
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.36)';
        ctx.lineWidth = 6;
        traceW();
        ctx.stroke();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.2;
        traceW();
        ctx.stroke();

        ctx.fillStyle = dark ? '#e9d5ff' : '#7e22ce';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        drawRichCtxText(ctx, 'W⁻ bozonu', (p0.x + wx) * 0.5 - 6, (p0.y + wy) * 0.5 - 15);
      }

      for (const [x, y, r, col, label] of bodies) {
        const mappedCol = label === 'n' ? '#2563eb' : label === 'p' ? '#ea580c' : label === 'e−' ? '#10b981' : '#94a3b8';
        const disp = label === 'n' ? 'n⁰' : label === 'p' ? 'p⁺' : label === 'e−' ? 'e⁻' : 'ν̄ₑ';
        const rPx = r * lab.scale;
        if (label === 'n' && rPx >= 18) {
          const pn = lab.toScreen(x, y);
          ctx.save();
          const shellG = ctx.createRadialGradient(pn.x - rPx * 0.25, pn.y - rPx * 0.25, 2, pn.x, pn.y, rPx);
          shellG.addColorStop(0, dark ? 'rgba(96, 165, 250, 0.28)' : 'rgba(59, 130, 246, 0.16)');
          shellG.addColorStop(1, dark ? 'rgba(37, 99, 235, 0.44)' : 'rgba(37, 99, 235, 0.28)');
          ctx.fillStyle = shellG;
          ctx.strokeStyle = dark ? '#60a5fa' : '#2563eb';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(pn.x, pn.y, rPx, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          const qDefs = [['u', '#ef4444', -Math.PI / 2], ['d', '#22c55e', Math.PI / 6], ['d', '#3b82f6', (5 * Math.PI) / 6]];
          const qr = Math.max(4.5, rPx * 0.27);
          const qPts = qDefs.map(([ql, qc, qa], qi) => {
            const ang = qa + Math.sin(ph * 2.2 + qi * 2.1) * 0.08;
            return [pn.x + Math.cos(ang) * rPx * 0.45, pn.y + Math.sin(ang) * rPx * 0.45, ql, qc];
          });
          ctx.strokeStyle = dark ? 'rgba(226, 232, 240, 0.36)' : 'rgba(30, 64, 175, 0.30)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([2.5, 2]);
          ctx.beginPath();
          ctx.moveTo(qPts[0][0], qPts[0][1]);
          ctx.lineTo(qPts[1][0], qPts[1][1]);
          ctx.lineTo(qPts[2][0], qPts[2][1]);
          ctx.closePath();
          ctx.stroke();
          ctx.setLineDash([]);
          for (const [qx, qy, ql, qc] of qPts) {
            lab.drawParticleSphere(qx, qy, qr, qc, {
              screenCoords: true, shadow: false, label: ql, fontSize: Math.max(7.5, qr * 1.15), textColor: '#ffffff'
            });
          }
          ctx.fillStyle = dark ? '#bfdbfe' : '#1d4ed8';
          ctx.font = '700 11px "Outfit", system-ui, sans-serif';
          ctx.textAlign = 'center';
          drawRichCtxText(ctx, 'n⁰ (udd)', pn.x, pn.y + rPx + 14);
          ctx.restore();
        } else {
          lab.drawParticleSphere(x, y, r, mappedCol, {
            glow: true, glowScale: 1.72,
            label: disp, fontSize: Math.max(9.5, rPx * 0.56), textColor: label === 'ν̄' ? '#0f172a' : '#ffffff'
          });
        }
      }

      // Quark flavor-flip reaction strip at bottom of frame
      const pEq = lab.toScreen(0, -1.24);
      ctx.fillStyle = dark ? '#d8b4fe' : '#6b21a8';
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, decaying ? 'udd (n⁰) → uud (p⁺) + e⁻ + ν̄ₑ   [d → u + W⁻]' : 'Kararsız nötron: udd   (bozunma bekleniyor…)', pEq.x, pEq.y + 4);
    } else if (mode === 'gravity') {
      // Deterministic faint background starfield inside deep space frame
      if (dark) {
        for (let i = 0; i < 42; i++) {
          const sx = frame.x + ((i * 97 + 23) % Math.max(10, Math.round(frame.w - 16))) + 8;
          const sy = frame.y + ((i * 53 + 17) % Math.max(10, Math.round(frame.h - 16))) + 8;
          const tw = 0.24 + 0.36 * Math.abs(Math.sin(ph * 0.9 + i * 1.7));
          ctx.fillStyle = `rgba(226, 232, 240, ${tw.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, i % 5 === 0 ? 1.5 : 0.95, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Warped 2D geodesic spacetime grid depressed smoothly toward Earth's center
      const warpPt = (wx, wy) => {
        const d2 = wx * wx + (wy * 1.35) * (wy * 1.35);
        const dip = 0.62 * Math.exp(-d2 / 2.25);
        const pull = 1 - 0.14 * Math.exp(-d2 / 2.6);
        return lab.toScreen(wx * pull, wy * pull - dip);
      };
      ctx.strokeStyle = dark ? 'rgba(96, 165, 250, 0.22)' : 'rgba(37, 99, 235, 0.18)';
      ctx.lineWidth = 1;
      for (let gx = -3.4; gx <= 3.41; gx += 0.68) {
        ctx.beginPath();
        for (let s = 0; s <= 24; s++) {
          const wy = -1.9 + (3.8 * s) / 24;
          const pt = warpPt(gx, wy);
          if (s === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }
      for (let gy = -1.7; gy <= 1.71; gy += 0.56) {
        ctx.beginPath();
        for (let s = 0; s <= 28; s++) {
          const wx = -3.6 + (7.2 * s) / 28;
          const pt = warpPt(wx, gy);
          if (s === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }

      // Dashed Keplerian orbital track
      ctx.strokeStyle = dark ? 'rgba(147, 197, 253, 0.70)' : 'rgba(37, 99, 235, 0.56)';
      ctx.lineWidth = 1.65;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(axis.x, axis.y, Math.max(8, lab.scale * 1.97), Math.max(6, lab.scale * 1.19), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Earth with ocean gradient, stylized continents, atmospheric limb halo & night terminator
      const er = Math.max(14, bodies[0][2] * lab.scale);
      const atmo = ctx.createRadialGradient(axis.x, axis.y, er * 0.85, axis.x, axis.y, er * 1.38);
      atmo.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
      atmo.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = atmo;
      ctx.beginPath();
      ctx.arc(axis.x, axis.y, er * 1.38, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(axis.x, axis.y, er, 0, Math.PI * 2);
      ctx.clip();
      const ocean = ctx.createRadialGradient(axis.x - er * 0.32, axis.y - er * 0.32, 2, axis.x, axis.y, er);
      ocean.addColorStop(0, '#60a5fa');
      ocean.addColorStop(0.55, '#1d4ed8');
      ocean.addColorStop(1, '#0f172a');
      ctx.fillStyle = ocean;
      ctx.fillRect(axis.x - er, axis.y - er, er * 2, er * 2);
      // Stylized green-olive continents
      ctx.fillStyle = 'rgba(34, 197, 94, 0.62)';
      ctx.beginPath(); ctx.ellipse(axis.x - er * 0.26, axis.y - er * 0.16, er * 0.30, er * 0.22, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(axis.x + er * 0.28, axis.y - er * 0.22, er * 0.26, er * 0.17, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(axis.x + er * 0.16, axis.y + er * 0.26, er * 0.18, er * 0.24, 0.2, 0, Math.PI * 2); ctx.fill();
      // Subtle translucent cloud streak & shadow crescent
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath(); ctx.ellipse(axis.x - er * 0.05, axis.y + er * 0.08, er * 0.45, er * 0.09, -0.22, 0, Math.PI * 2); ctx.fill();
      const term = ctx.createRadialGradient(axis.x - er * 0.4, axis.y - er * 0.25, er * 0.45, axis.x, axis.y, er * 1.05);
      term.addColorStop(0, 'rgba(2, 6, 23, 0)');
      term.addColorStop(1, 'rgba(2, 6, 23, 0.46)');
      ctx.fillStyle = term;
      ctx.fillRect(axis.x - er, axis.y - er, er * 2, er * 2);
      ctx.restore();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.68)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(axis.x, axis.y, er, 0, Math.PI * 2); ctx.stroke();

      // Cratered Moon & orbital velocity tangent arrow
      const [mx, my, mrW] = bodies[1];
      const pm = lab.toScreen(mx, my);
      const mr = Math.max(7, mrW * lab.scale);
      const ang = tMod * Math.PI / 3;
      const tx = -1.97 * Math.sin(ang);
      const ty = 1.19 * Math.cos(ang);
      const tLen = Math.hypot(tx, ty) || 1;
      const tangEndX = pm.x + (tx / tLen) * (mr + 18);
      const tangEndY = pm.y - (ty / tLen) * (mr + 18);
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.72)' : 'rgba(71, 85, 105, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(pm.x, pm.y); ctx.lineTo(tangEndX, tangEndY); ctx.stroke();
      drawArrowhead(tangEndX, tangEndY, Math.atan2(tangEndY - pm.y, tangEndX - pm.x), 4.6, dark ? '#cbd5e1' : '#334155');

      lab.drawParticleSphere(mx, my, mrW, '#cbd5e1', { glow: true, glowColor: '#e2e8f0', glowAlpha: 0.20 });
      ctx.fillStyle = 'rgba(71, 85, 105, 0.42)';
      ctx.beginPath(); ctx.arc(pm.x - mr * 0.26, pm.y + mr * 0.14, mr * 0.19, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(pm.x + mr * 0.24, pm.y - mr * 0.20, mr * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(pm.x + mr * 0.12, pm.y + mr * 0.30, mr * 0.10, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = dark ? '#e2e8f0' : '#0f1f23';
      ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Dünya', axis.x, axis.y + er + 13);
      ctx.fillStyle = dark ? '#e2e8f0' : '#1e293b';
      ctx.fillText('Ay', pm.x, pm.y - mr - 9);
    }
    ctx.restore();

    if (mode === 'electric' || mode === 'gravity') {
      const [[x0, y0], [x1, y1]] = bodies;
      const distance = Math.max(1e-4, Math.hypot(x1 - x0, y1 - y0));
      const vecLen = Math.min(0.68, distance * 0.44);
      const dx = vecLen * (x1 - x0) / distance;
      const dy = vecLen * (y1 - y0) / distance;
      const vecColor = dark ? '#fbbf24' : '#b45309';
      lab.drawVector(x0, y0, dx, dy, { color: vecColor, width: 2.5 });
      lab.drawVector(x1, y1, -dx, -dy, { color: vecColor, width: 2.5 });
    }
    lab.queueLabel(`${item.label} · Menzil: ${item.range}`, 0, 1.92, { bold: true, color: accents[mode] });
    lab.queueLabel(item.example, 0, -1.78);
    // Logaritmik menzil & göreceli şiddet kıyaslama cetveli
    {
      const scales = [
        { k: 'strong', lbl: 'Güçlü', exp: '1', rng: '10⁻¹⁵ m' },
        { k: 'electric', lbl: 'EM', exp: '10⁻²', rng: '∞' },
        { k: 'weak', lbl: 'Zayıf', exp: '10⁻⁶', rng: '10⁻¹⁸ m' },
        { k: 'gravity', lbl: 'Kütle', exp: '10⁻³⁹', rng: '∞' }
      ];
      const pBarL = lab.toScreen(-3.6, -2.28);
      const pBarR = lab.toScreen(3.6, -2.28);
      const stepW = (pBarR.x - pBarL.x) / scales.length;
      ctx.save();
      scales.forEach((sc, idx) => {
        const on = sc.k === mode;
        const bx = pBarL.x + idx * stepW + 3;
        const bw = stepW - 6;
        ctx.fillStyle = on ? (dark ? 'rgba(30, 41, 59, 0.92)' : 'rgba(255, 255, 255, 0.94)') : (dark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(241, 245, 249, 0.72)');
        ctx.strokeStyle = on ? accents[sc.k] : (dark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(100, 116, 139, 0.25)');
        ctx.lineWidth = on ? 1.6 : 0.8;
        ctx.beginPath();
        ctx.roundRect(bx, pBarL.y - 11, bw, 22, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = on ? accents[sc.k] : (dark ? '#94a3b8' : '#475569');
        ctx.font = `${on ? 700 : 500} 9.2px "JetBrains Mono", ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${sc.lbl} ${sc.exp} (${sc.rng})`, bx + bw * 0.5, pBarL.y, bw - 8);
      });
      ctx.restore();
    }
    const forceOrder = ['strong', 'electric', 'weak', 'gravity'];
    const fIdx = Math.max(0, forceOrder.indexOf(mode));
    lab.registerScrubHandle(
      'force_select',
      0,
      -1.15,
      (dxPx, _dyPx, startVal) => {
        const base = Number.isFinite(startVal) ? startVal : fIdx;
        const next = Math.max(0, Math.min(forceOrder.length - 1, Math.round(base + dxPx / 48)));
        state.force = forceOrder[next];
        state.syncUI?.();
      },
      { radius: 22, color: accents[mode], axis: 'x', hint: '⇄ Temel kuvvet', getValue: () => fIdx }
    );
  },
  setup3D(vp) {
    const { THREE } = vp;
    vp.setCamera([1.25, 3.0, 7.65], [0, 1.40, 0]);
    addBench(vp, 6.0, 3.1, 0);
    const root = new THREE.Group();
    vp.simRoot.add(root);

    const darkMat = pbrMat(vp, 'darkSteel');
    const ironMat = pbrMat(vp, 'castIron');
    const steelMat = pbrMat(vp, 'steel');
    const brassMat = pbrMat(vp, 'brass');
    const accentMat = vp.track(new THREE.MeshStandardMaterial({
      color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.3
    }));

    // Stepped precision demonstration plinth with leveling pads, bolts and contact AO
    addContactAO(vp, root, 0, 0.004, 0, 5.75, 1.55);
    const subBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.58, 0.05, 1.24)), ironMat);
    subBase.position.y = 0.035;
    subBase.castShadow = true;
    subBase.receiveShadow = true;
    const stand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.38, 0.065, 1.06)), darkMat);
    stand.position.y = 0.09;
    stand.castShadow = true;
    stand.receiveShadow = true;
    const frontTrim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.40, 0.018, 0.025)), brassMat);
    frontTrim.position.set(0, 0.118, 0.535);
    const accentStrip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.65, 0.012, 0.022)), accentMat);
    accentStrip.position.set(0, 0.09, 0.536);
    const gaugeStrip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.4, 0.008, 0.11)), pbrMat(vp, 'ruler'));
    gaugeStrip.position.set(0, 0.125, 0.38);
    gaugeStrip.receiveShadow = true;
    root.add(subBase, stand, frontTrim, accentStrip, gaugeStrip);

    const footGeo = vp.track(new THREE.CylinderGeometry(0.085, 0.10, 0.02, 16));
    const boltGeo = vp.track(new THREE.CylinderGeometry(0.03, 0.03, 0.024, 6));
    for (const sx of [-2.55, 2.55]) {
      for (const sz of [-0.46, 0.46]) {
        const foot = new THREE.Mesh(footGeo, brassMat);
        foot.position.set(sx, 0.01, sz);
        const bolt = new THREE.Mesh(boltGeo, brassMat);
        bolt.position.set(sx * 0.96, 0.128, sz * 0.9);
        root.add(foot, bolt);
      }
    }
    for (const sx of [-1.2, 0, 1.2]) {
      for (const sz of [-0.42, 0.42]) {
        const midBolt = new THREE.Mesh(boltGeo, steelMat);
        midBolt.position.set(sx, 0.126, sz);
        root.add(midBolt);
      }
    }

    // Twin brushed-steel portal stanchions supporting upper telemetry header
    const collarGeo = vp.track(new THREE.CylinderGeometry(0.11, 0.145, 0.12, 20));
    const postGeo = vp.track(new THREE.CylinderGeometry(0.048, 0.052, 2.86, 18));
    const capGeo = vp.track(new THREE.CylinderGeometry(0.072, 0.064, 0.09, 18));
    const ringGeo = vp.track(new THREE.TorusGeometry(0.068, 0.014, 10, 22));
    for (const sx of [-2.46, 2.46]) {
      const collar = new THREE.Mesh(collarGeo, ironMat);
      collar.position.set(sx, 0.18, -0.24);
      collar.castShadow = true;
      collar.receiveShadow = true;
      const post = new THREE.Mesh(postGeo, steelMat);
      post.position.set(sx, 1.61, -0.24);
      post.castShadow = true;
      post.receiveShadow = true;
      const brassCollar = new THREE.Mesh(ringGeo, brassMat);
      brassCollar.rotation.x = Math.PI / 2;
      brassCollar.position.set(sx, 0.25, -0.24);
      const topCap = new THREE.Mesh(capGeo, brassMat);
      topCap.position.set(sx, 3.04, -0.24);
      topCap.castShadow = true;
      root.add(collar, post, brassCollar, topCap);
    }
    const topBar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.036, 0.036, 4.96, 16)), steelMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, 3.01, -0.24);
    topBar.castShadow = true;
    const lowerRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.84, 0.045, 0.06)), steelMat);
    lowerRail.position.set(0, 0.145, -0.24);
    root.add(topBar, lowerRail);
    for (const sx of [-1.22, 1.22]) {
      const strut = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 12)), brassMat);
      strut.rotation.x = Math.PI / 2;
      strut.position.set(sx, 3.01, -0.12);
      root.add(strut);
    }

    // Central recessed field emitter pad + concentric halo ring on plinth
    const padDisk = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.68, 0.74, 0.024, 36)), ironMat);
    padDisk.position.set(0, 0.132, 0);
    padDisk.receiveShadow = true;
    const padRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.66, 0.015, 10, 48)), accentMat);
    padRing.rotation.x = Math.PI / 2;
    padRing.position.set(0, 0.146, 0);
    const padInner = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.36, 0.01, 8, 36)), brassMat);
    padInner.rotation.x = Math.PI / 2;
    padInner.position.set(0, 0.145, 0);
    root.add(padDisk, padRing, padInner);

    // Interactive bodies, equatorial accent halos, and altitude-responsive deck drop shadows
    const geometry = vp.track(new THREE.SphereGeometry(1, 30, 22));
    const eqGeo = vp.track(new THREE.TorusGeometry(1.16, 0.032, 10, 40));
    const shGeo = vp.track(new THREE.PlaneGeometry(1.6, 0.72));
    const parts = [];
    const partHalos = [];
    const partShadows = [];
    for (let i = 0; i < 4; i++) {
      const sphere = new THREE.Mesh(geometry, vp.track(new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.24 })));
      sphere.castShadow = true;
      sphere.receiveShadow = true;
      const halo = new THREE.Mesh(eqGeo, vp.track(new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.26, depthWrite: false
      })));
      halo.rotation.x = Math.PI * 0.42;
      const shMat = vp.track(pbrMat(vp, 'contactAO').clone());
      shMat.userData = { isContactAO: true };
      const sh = new THREE.Mesh(shGeo, shMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.149;
      sh.renderOrder = 2;
      sh.userData.isContactAO = true;
      root.add(sphere, halo, sh);
      parts.push(sphere);
      partHalos.push(halo);
      partShadows.push(sh);
    }

    // Mediator exchange beads shown between close interacting bodies in nuclear modes
    const medGeo = vp.track(new THREE.SphereGeometry(0.068, 14, 12));
    const mediators = Array.from({ length: 3 }, () => {
      const m = new THREE.Mesh(medGeo, accentMat);
      m.visible = false;
      root.add(m);
      return m;
    });

    const orbitRing = new THREE.Mesh(
      vp.track(new THREE.TorusGeometry(1, 0.015, 12, 72)),
      vp.track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.62, toneMapped: false }))
    );
    orbitRing.position.set(0, 1.42, 0);
    orbitRing.scale.set(1.97, 1.19, 1);
    root.add(orbitRing);
    const arr1 = vp.makeArrow3D(0xf59e0b, 0.028);
    const arr2 = vp.makeArrow3D(0x38bdf8, 0.028);
    const display = addInstrumentDisplay(vp, root, [0, 3.01, 0], 3.4, 0.67);
    const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
    _simPtLight.position.set(1.8, 2.8, 2.4);
    root.add(_simPtLight);
    return { parts, partHalos, partShadows, mediators, accentMat, orbitRing, arr1, arr2, display };
  },
  update3D(vp, context, state) {
    if (!context?.parts) return;
    const bodies = scene(state);
    const item = forces[state.force] || forces.strong;
    const themeTint = { strong: 0xe88139, electric: 0x38bdf8, weak: 0x30b498, gravity: 0x94a3b8 }[state.force] || 0xf59e0b;
    if (context.accentMat) {
      context.accentMat.color.setHex(themeTint);
      context.accentMat.emissive.setHex(themeTint);
    }
    context.parts.forEach((mesh, i) => {
      const body = bodies[i];
      const halo = context.partHalos?.[i];
      const sh = context.partShadows?.[i];
      mesh.visible = Boolean(body);
      if (halo) halo.visible = Boolean(body);
      if (sh) sh.visible = Boolean(body);
      if (!body) return;
      const [x, y, radius, color] = body;
      const wy = 1.42 + y;
      mesh.position.set(x, wy, 0);
      mesh.scale.setScalar(radius);
      mesh.material.color.set(color);
      if (halo) {
        halo.position.set(x, wy, 0);
        halo.scale.setScalar(radius);
        halo.rotation.y = (state.t || 0) * 0.9 + i;
        halo.material.color.set(color);
      }
      if (sh) {
        const fade = 1 / (1 + Math.max(0, wy - 0.15) * 0.62);
        const spread = Math.max(0.32, radius * (1.15 + wy * 0.25));
        sh.position.set(x, 0.149, 0);
        sh.scale.set(spread, spread * 0.65, 1);
        sh.material.opacity = 0.62 * fade;
      }
    });
    if (context.mediators) {
      const showMed = (state.force === 'strong' || state.force === 'weak') && bodies.length >= 2;
      const [x0, y0] = bodies[0] || [0, 0];
      const [x1, y1] = bodies[1] || [0, 0];
      const phase = ((state.t || 0) * 1.4) % 1;
      context.mediators.forEach((m, i) => {
        m.visible = showMed;
        if (!showMed) return;
        const u = (phase + i / 3) % 1;
        const arc = Math.sin(u * Math.PI) * 0.18 * (i % 2 === 0 ? 1 : -1);
        m.position.set(x0 + (x1 - x0) * u, 1.42 + y0 + (y1 - y0) * u + arc, 0.08 * Math.cos(u * Math.PI * 2));
      });
    }
    if (context.orbitRing) {
      context.orbitRing.visible = state.force === 'gravity';
    }
    const showVec = vp?.showVectors !== false;
    if (context.arr1 && context.arr2) {
      if (showVec && state.force === 'electric' && bodies.length >= 2) {
        const [x0, y0] = bodies[0];
        const [x1, y1] = bodies[1];
        const dir = Math.sign(x1 - x0) || 1;
        context.arr1.set([x0, 1.42 + y0, 0.38], [dir * 0.62, 0, 0]);
        context.arr2.set([x1, 1.42 + y1, 0.38], [-dir * 0.62, 0, 0]);
      } else if (showVec && state.force === 'gravity' && bodies.length >= 2) {
        const [mx, my] = bodies[1];
        const len = Math.hypot(mx, my) || 1;
        const ux = mx / len;
        const uy = my / len;
        context.arr1.set([0, 1.42, 0.38], [ux * 0.65, uy * 0.65, 0]);
        context.arr2.set([mx, 1.42 + my, 0.38], [-ux * 0.65, -uy * 0.65, 0]);
      } else {
        context.arr1.set([0, 1.42, 0], [0, 0, 0]);
        context.arr2.set([0, 1.42, 0], [0, 0, 0]);
      }
    }
    context.display.paint(state.force, g => {
      g.fillStyle = '#f5fbff';
      g.font = '650 34px system-ui';
      g.fillText(item.label, 22, 43, 465);
      g.fillStyle = '#b5dce7';
      g.font = '500 26px system-ui';
      g.fillText(item.example, 22, 82, 465);
    });
  },
  measure(state) {
    const key = forces[state.force] ? state.force : 'strong';
    const { label, example, range, strength } = forces[key];
    const sep = Math.max(0.5, Math.min(3, Number(state.sepScale) || 1));
    const ratio = relForceAt(key, sep) / Math.max(1e-9, relForceAt(key, 1));
    return {
      metrics: [
        { label: 'Etkileşim', value: label, unit: '' },
        { label: 'Mesafe Katsayısı', value: sep.toFixed(2), unit: '×' },
        { label: 'Bağıl Kuvvet (F/F₀)', value: ratio < 0.01 ? ratio.toExponential(2) : ratio.toFixed(2), unit: '' },
        { label: 'Etki uzaklığı', value: range, unit: '' }
      ],
      headers: ['Etkileşim', 'Örnek olay', 'Etki uzaklığı', 'Mesafe (×)', 'F / F₀'],
      row: [label, example, range, sep.toFixed(2), ratio < 0.01 ? ratio.toExponential(2) : ratio.toFixed(2)],
      plot: {
        title: `${label} — Mesafeye Bağlı Kuvvet Sönümü`,
        xLabel: 'Mesafe Katsayısı (r / r₀)',
        yLabel: 'Bağıl Kuvvet (F / F₀)',
        xMin: 0.5,
        xMax: 3.0,
        yMin: 0,
        yMax: Math.max(4.5, Math.min(20, ratio) * 1.15),
        color: key === 'strong' ? PALETTE.orange : key === 'electric' ? PALETTE.cyan : key === 'weak' ? PALETTE.violet : PALETTE.blue,
        primaryLabel: `${label} (${strength})`,
        curveFn: (r) => Math.min(20, relForceAt(key, r) / Math.max(1e-9, relForceAt(key, 1))),
        point: { x: sep, y: Math.min(20, ratio) }
      }
    };
  }
};
