import { addBench, addInstrumentDisplay, pbrMat } from '../../core/rigs3d_helpers.js';

const forces = {
  strong: { label: 'Güçlü nükleer', example: 'Çekirdeğin bir arada kalması', range: 'Çok kısa', strength: 'Çekirdek ölçeğinde baskın' },
  electric: { label: 'Elektromanyetik', example: 'Zıt elektrik yüklerinin çekimi', range: 'Uzun', strength: 'Kütle çekimine göre çok güçlü' },
  weak: { label: 'Zayıf nükleer', example: 'Nötronun beta bozunması', range: 'Çok kısa', strength: 'Güçlü nükleer etkileşimden zayıf' },
  gravity: { label: 'Kütle çekimi', example: 'Ay’ın Dünya çevresindeki hareketi', range: 'Uzun', strength: 'Parçacık ölçeğinde çok zayıf' }
};
const colors = { orange: '#e88139', blue: '#4996d6', mint: '#30b498', pale: '#a5aec1' };

function scene(state) {
  const t = state.phase % 6;
  switch (state.force) {
    case 'electric': {
      const x = 1.1 + 0.52 * Math.cos(t * Math.PI / 3);
      return [[-x, 0, 0.35, colors.orange, '+'], [x, 0, 0.35, colors.blue, '−']];
    }
    case 'weak':
      return t < 3
        ? [[0, 0, 0.46, colors.blue, 'n']]
        : [[0, 0, 0.46, colors.orange, 'p'], [0.45 + (t - 3) * 0.61, 0.34, 0.19, colors.mint, 'e−'],
          [-0.45 - (t - 3) * 0.61, -0.34, 0.17, colors.pale, 'ν̄']];
    case 'gravity': {
      const angle = t * Math.PI / 3;
      return [[0, 0, 0.73, colors.blue, 'Dünya'], [1.97 * Math.cos(angle), 1.19 * Math.sin(angle), 0.25, colors.pale, 'Ay']];
    }
    default:
      return [[-0.32, 0.26, 0.39, colors.orange, 'p'], [0.30, 0.30, 0.39, colors.blue, 'n'],
        [-0.31, -0.37, 0.39, colors.blue, 'n'], [0.33, -0.32, 0.39, colors.orange, 'p']];
  }
}

export const FUNDAMENTAL_FORCES_SIM = {
  code: 'FİZ.9.2.5',
  grade: 9,
  theme: 'Kuvvet ve Hareket',
  mode: '2d',
  supports3D: true,
  title: 'Doğadaki Dört Temel Kuvvet',
  skill: 'KB2.7 • Karşılaştırma',
  outcome: 'Dört temel etkileşimi etkili oldukları ölçeklere ve gözlenen olaylara göre karşılaştırır.',
  context: 'Çekirdek, elektrik yükleri, beta bozunması ve Dünya–Ay örneklerini sırayla inceleyin.',
  steps: [
    'Tahmin Et: Atom çekirdeğini bir arada tutan kuvvetle gezegenleri yörüngede tutan kuvvet aynı mıdır, menzilleri nasıl karşılaştırılır?',
    'Gözle: Etkileşim seçiciden dört temel kuvveti (güçlü, elektromanyetik, zayıf, kütle çekim) sırayla açıp etki alanını, bağıl şiddetini ve menzilini incele.',
    'Açıkla: Kütle çekim en zayıf etkileşim olmasına rağmen gök cisimlerinde neden baskın olduğunu menzil ve yük özellikleriyle açıkla.'
  ],
  misconception: 'Kütle çekimi büyük cisimler arasındaki olaylarda öne çıkar. Atom çekirdeğinin bir arada kalmasını güçlü nükleer etkileşim açıklar.',
  boundary: 'Hareketler ve parçacık boyutları temsilidir. Oklar karşılıklı çekimin yönünü gösterir. Göreli güç karşılaştırması parçacık ölçeğine bağlıdır.',
  controls: [{ id: 'force', label: 'Etkileşim', type: 'select', default: 'strong',
    options: Object.entries(forces).map(([value, item]) => ({ value, label: item.label })) }],
  presets: [
    { label: 'Güçlü Nükleer', values: { force: 'strong' } },
    { label: 'Elektromanyetik', values: { force: 'electric' } },
    { label: 'Zayıf Nükleer', values: { force: 'weak' } },
    { label: 'Kütle Çekim', values: { force: 'gravity' } }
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
    const { ctx } = lab;
    const dark = lab.isDark;
    const mode = state.force || 'strong';
    const item = forces[mode] || forces.strong;
    const accents = { strong: '#f97316', electric: '#38bdf8', weak: '#a855f7', gravity: '#60a5fa' };
    const frame = lab.drawScienceFrame(-3.8, 2.35, 3.8, -2.2, { deep: true, accent: accents[mode], accentBar: true });
    const axis = lab.toScreen(0, 0);
    const bodies = scene(state);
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
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 ${Math.max(10, rp * 0.56)}px "Outfit", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isP ? 'p⁺' : 'n⁰', p.x, p.y + 0.5);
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
      ctx.fillText('≈ 10⁻¹⁵ m (Taşıyıcı: Gluon)', (sL.x + sR.x) * 0.5, sL.y + 13);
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
        ctx.fillText('W⁻ bozonu', (p0.x + wx) * 0.5 - 6, (p0.y + wy) * 0.5 - 15);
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
          ctx.fillText('n⁰ (udd)', pn.x, pn.y + rPx + 14);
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
      ctx.fillText(decaying ? 'udd (n⁰) → uud (p⁺) + e⁻ + ν̄ₑ   [d → u + W⁻]' : 'Kararsız nötron: udd   (bozunma bekleniyor…)', pEq.x, pEq.y + 4);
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
  },
  setup3D(vp) {
    const { THREE } = vp;
    vp.setCamera([1.25, 3.0, 7.65], [0, 1.40, 0]);
    addBench(vp, 6.0, 3.1, 0);
    const geometry = vp.track(new THREE.SphereGeometry(1, 26, 18));
    const parts = Array.from({ length: 4 }, () => {
      const sphere = new THREE.Mesh(geometry, vp.track(new THREE.MeshStandardMaterial({ roughness: 0.46 })));
      vp.simRoot.add(sphere);
      return sphere;
    });
    const stand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.45, 0.07, 0.90)), pbrMat(vp, 'darkSteel'));
    stand.position.y = 0.04;
    vp.simRoot.add(stand);
    const orbitRing = new THREE.Mesh(
      vp.track(new THREE.TorusGeometry(1, 0.014, 10, 72)),
      vp.track(new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.65, toneMapped: false }))
    );
    orbitRing.position.set(0, 1.42, 0);
    orbitRing.scale.set(1.97, 1.19, 1);
    vp.simRoot.add(orbitRing);
    const arr1 = vp.makeArrow3D(0xf59e0b, 0.028);
    const arr2 = vp.makeArrow3D(0x38bdf8, 0.028);
    const display = addInstrumentDisplay(vp, vp.simRoot, [0, 3.01, 0], 3.4, 0.67);
    return { parts, orbitRing, arr1, arr2, display };
  },
  update3D(vp, context, state) {
    if (!context?.parts) return;
    const bodies = scene(state);
    const item = forces[state.force] || forces.strong;
    context.parts.forEach((mesh, i) => {
      const body = bodies[i];
      mesh.visible = Boolean(body);
      if (!body) return;
      const [x, y, radius, color] = body;
      mesh.position.set(x, 1.42 + y, 0);
      mesh.scale.setScalar(radius);
      mesh.material.color.set(color);
    });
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
    const { label, example, range, strength } = forces[state.force] || forces.strong;
    return {
      metrics: [
        { label: 'Etkileşim', value: label, unit: '' },
        { label: 'Örnek olay', value: example, unit: '' },
        { label: 'Etki uzaklığı', value: range, unit: '' },
        { label: 'Göreli şiddet', value: strength, unit: '' }
      ],
      headers: ['Etkileşim', 'Örnek olay', 'Etki uzaklığı', 'Göreli şiddet'],
      row: [label, example, range, strength]
    };
  }
};
