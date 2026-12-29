import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { clamp } from '../../core/math.js';
import { addBench, addContactAO, addInstrumentDisplay, pbrMat } from '../../core/rigs3d_helpers.js';

const atoms = {
  h: { label: 'Hidrojen', isotope: '¹H', protons: 1, neutrons: 0 },
  he: { label: 'Helyum', isotope: '⁴He', protons: 2, neutrons: 2 },
  li: { label: 'Lityum', isotope: '⁷Li', protons: 3, neutrons: 4 }
};
const protonColor = PALETTE.orange;
const neutronColor = PALETTE.blue;
const cloudColor = PALETTE.cyan;
const nucleonSites = [[0, 0], [-0.51, 0.30], [0.51, -0.30], [0.15, 0.57], [0.2, -0.61], [-0.55, -0.36], [0.61, 0.41]];

function readAtom(state) {
  const atom = atoms[state.atom] || atoms.h;
  const charge = state.charge === 'positive' ? 1 : 0;
  return { ...atom, charge, electrons: atom.protons - charge };
}

export const ATOM_STRUCTURE_SIM = {
  code: 'FİZ.12.4.7',
  grade: 12,
  theme: 'Madde ve Doğası',
  mode: '2d',
  supports3D: true,
  title: 'Modern Atom Teorisi',
  skill: 'FBAB9 • Bilgiyi Yapılandırma',
  outcome: 'Kuark, proton, nötron, elektron ve atom arasındaki ilişkileri bir model üzerinde açıklar.',
  context: 'Hidrojen, helyum ve lityum modellerinde çekirdeği ve elektron bölgesini karşılaştırın. Nötr atomdan bir elektron ayrıldığında nelerin değiştiğini inceleyin. Feza Gürsey ve Asım Orhan Barut gibi Türk kuramsal fizikçilerin temel parçacık ve simetri alanlarındaki öncü katkıları da atomaltı fiziğin gelişiminde önemli yer tutar.',
  steps: [
    'Tahmin Et: Nötr bir atom +1 yüklü pozitif iyona dönüştüğünde proton sayısı mı artar, yoksa elektron sayısı mı azalır?',
    'Gözle: Hidrojen, helyum ve lityum için nötr ve +1 iyon durumları arasında geçerek proton, nötron ve elektron sayılarını karşılaştır.',
    'Açıkla: Element kimliğini neden proton sayısının belirlediğini ve iyonlaşmanın çekirdeği değiştirmeden elektron alışverişiyle gerçekleştiğini açıkla.'
  ],
  boundary: 'Çekirdek ve elektron bölgesinin boyutları ve uzaklıkları şematiktir. Elektron bölgesi olası bulunma yerlerini temsil eder.',
  misconception: 'Pozitif iyon oluşurken proton sayısının arttığı sanılabilir. Bu modelde pozitif yük, bir elektronun ayrılmasıyla oluşur.',
  legend: [
    { color: protonColor, label: 'Proton' },
    { color: neutronColor, label: 'Nötron' },
    { color: cloudColor, label: 'Elektron bölgesi' }
  ],
  controls: [
    { id: 'atom', label: 'Element', type: 'select', default: 'he', options: Object.entries(atoms).map(([value, atom]) => ({ value, label: atom.label })) },
    { id: 'charge', label: 'Yük durumu', type: 'select', default: 'neutral', options: [
      { value: 'neutral', label: 'Nötr' }, { value: 'positive', label: '+1 iyon' }
    ] },
    { id: 'energyLevel', integer: true, visibleWhen: st => readAtom(st).electrons > 0, label: 'Uyarılmış Düzey', min: 1, max: 4, step: 1, default: 1, unit: '' }
  ],
  presets: [
    { label: 'Nötr Hidrojen', values: { atom: 'h', charge: 'neutral', energyLevel: 1 } },
    { label: 'Uyarılmış H', values: { atom: 'h', charge: 'neutral', energyLevel: 3 } },
    { label: 'Nötr Helyum', values: { atom: 'he', charge: 'neutral', energyLevel: 1 } },
    { label: 'Nötr Lityum', values: { atom: 'li', charge: 'neutral', energyLevel: 1 } },
    { label: 'Lityum İyonu', values: { atom: 'li', charge: 'positive', energyLevel: 1 } }
  ],
  probe: {
    question: 'Nötr lityum atomu bir elektron kaybederse hangisi değişir?',
    options: ['Proton sayısı artar.', 'Nötron sayısı azalır.', 'Elektron sayısı azalır.', 'Elementin türü değişir.'],
    correct: 2,
    explanation: 'Bir elektron ayrılırken çekirdek aynı kalır. Elektron sayısı proton sayısından bir eksik olur.'
  },
  init() {},
  update(state, dt) { state.phase = (Number(state.phase) || 0) + dt; },
  render2D(lab, state) {
    const atom = readAtom(state);
    const dark = lab.isDark;
    const ph = Number(state.phase || state.t || 0);
    const availableWidth = lab.width - lab.insets.left - lab.insets.right;
    const availableHeight = lab.height - lab.insets.top - lab.insets.bottom;
    const portrait = availableWidth < availableHeight * 1.12;
    lab.setView(0, 0.1, portrait ? 6.9 : 13.6, '', portrait ? 10.6 : 6.9);
    lab.drawStudioBay({ mode: 'heat' });
    const { ctx } = lab;
    const centerX = portrait ? 0 : -3.45;
    const centerY = portrait ? 2.25 : 0.1;
    const cardX = portrait ? 0 : 3.4;
    const cardTop = portrait ? -0.45 : 2.75;
    const cardBot = portrait ? -4.75 : -2.55;
    const cardMidY = (cardTop + cardBot) * 0.5;

    lab.drawScienceFrame(centerX - 2.95, centerY + 2.65, centerX + 2.95, centerY - 2.65, { deep: true, accent: '#06b6d4', accentBar: true });
    lab.drawScienceFrame(cardX - 2.95, cardTop, cardX + 2.95, cardBot, { deep: true, accent: '#f59e0b', accentBar: true });

    const center = lab.toScreen(centerX, centerY);
    const nLevel = clamp(Math.round(Number(state.energyLevel) || 1), 1, 4);
    const levelBoost = 1 + (nLevel - 1) * 0.2;
    const r1s = Math.max(12, lab.scale * 1.24 * levelBoost);
    const r2s = Math.max(18, lab.scale * 1.78 * Math.min(levelBoost, 1.38));
    const has2s = atom.electrons >= 3;
    const totalN = atom.protons + atom.neutrons;

    ctx.save();
    // Subtle concentric radial probability contour guides (1s, and 2s for Li)
    const guideRadii = !atom.electrons ? [] : has2s ? [r1s, r2s] : [r1s];
    for (let gi = 0; gi < guideRadii.length; gi++) {
      ctx.strokeStyle = dark ? `rgba(56, 189, 248, ${gi === 0 ? 0.24 : 0.18})` : `rgba(2, 132, 199, ${gi === 0 ? 0.24 : 0.16})`;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(center.x, center.y, guideRadii[gi], 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Probabilistic electron density cloud + golden-angle quantum stippling
    if (atom.electrons > 0) {
      const outerR = has2s ? r2s * 1.09 : r1s * 1.28;
      const cloudGrad = ctx.createRadialGradient(center.x, center.y, r1s * 0.28, center.x, center.y, outerR);
      cloudGrad.addColorStop(0, 'rgba(6, 182, 212, 0.02)');
      cloudGrad.addColorStop(0.48, `rgba(6, 182, 212, ${(dark ? 0.17 : 0.13) + atom.electrons * 0.035})`);
      if (has2s) {
        cloudGrad.addColorStop(0.68, 'rgba(56, 189, 248, 0.06)');
        cloudGrad.addColorStop(0.84, dark ? 'rgba(56, 189, 248, 0.19)' : 'rgba(2, 132, 199, 0.14)');
      }
      cloudGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = cloudGrad;
      ctx.beginPath();
      ctx.arc(center.x, center.y, outerR, 0, Math.PI * 2);
      ctx.fill();

      const dotCount = 52 * atom.electrons;
      const golden = 2.399963229728653;
      for (let i = 0; i < dotCount; i++) {
        const u = (i + 0.5) / dotCount;
        const inOuter = has2s && i % 3 === 2;
        const spread = inOuter ? (0.78 + 0.27 * Math.sin(i * 1.7)) * r2s : (0.62 + 0.54 * Math.sqrt(u)) * r1s;
        const jitter = Math.sin(ph * 1.6 + i * 0.91) * 2.2;
        const ang = i * golden + ph * (inOuter ? 0.16 : 0.24) * (i % 2 ? 1 : -1);
        const dx = center.x + Math.cos(ang) * (spread + jitter);
        const dy = center.y + Math.sin(ang) * (spread + jitter);
        const peakDist = inOuter ? Math.abs(spread - r2s * 0.92) / (r2s * 0.3) : Math.abs(spread - r1s * 0.92) / (r1s * 0.48);
        const alpha = Math.max(0.08, (dark ? 0.62 : 0.46) * Math.exp(-peakDist * peakDist * 1.8));
        ctx.fillStyle = dark ? `rgba(103, 232, 249, ${alpha.toFixed(3)})` : `rgba(2, 132, 199, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, inOuter ? 1.55 : 1.75, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft wave-like orbital probability markers (representing delocalized electrons)
      for (let e = 0; e < atom.electrons; e++) {
        const is2sE = e >= 2;
        const isOuter = e === atom.electrons - 1;
        const orbR = isOuter ? (is2sE ? 1.76 * Math.min(levelBoost, 1.38) : 1.24 * levelBoost) : (is2sE ? 1.76 : 1.24);
        const baseAng = (is2sE ? 0.65 : e * Math.PI + 0.45) + ph * (is2sE ? 0.58 : 0.92) / (isOuter ? Math.sqrt(nLevel) : 1);
        ctx.strokeStyle = dark ? 'rgba(103, 232, 249, 0.50)' : 'rgba(2, 132, 199, 0.44)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(center.x, center.y, orbR * lab.scale, -baseAng + 0.08, -baseAng + 0.72);
        ctx.stroke();
        lab.drawParticleSphere(
          centerX + Math.cos(baseAng) * orbR,
          centerY + Math.sin(baseAng) * orbR,
          0.145, '#0e7490', { glow: true, glowScale: 2.3, label: 'e⁻', fontSize: 8.5, textColor: '#ffffff', shadow: false }
        );
      }
    }

    // Ionization visual: escaping electron leaving an orbital vacancy ring
    if (atom.charge === 1) {
      const vacAng = atom.protons >= 3 ? 0.62 : 0.52;
      const vacR = atom.protons >= 3 ? 1.76 : 1.24;
      const vx = centerX + Math.cos(vacAng) * vacR;
      const vy = centerY + Math.sin(vacAng) * vacR;
      const ex = centerX + 2.32;
      const ey = centerY + 1.55 + Math.sin(ph * 3) * 0.05;
      const pv = lab.toScreen(vx, vy);
      const pe = lab.toScreen(ex, ey);
      ctx.strokeStyle = dark ? 'rgba(56, 189, 248, 0.72)' : 'rgba(2, 132, 199, 0.72)';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pv.x, pv.y, Math.max(6, lab.scale * 0.16), 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pv.x + 6, pv.y - 4);
      ctx.quadraticCurveTo((pv.x + pe.x) * 0.5, pv.y - 16, pe.x - 9, pe.y + 4);
      ctx.stroke();
      ctx.setLineDash([]);
      lab.drawParticleSphere(ex, ey, 0.14, '#22d3ee', { glow: true, glowScale: 2.1, label: 'e⁻', fontSize: 8, shadow: false });
      ctx.fillStyle = dark ? '#7dd3fc' : '#0369a1';
      ctx.font = '600 9.5px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, '−1 e⁻ ayrıldı', pe.x - 14, pe.y + 18);
    }

    // Warm strong-force binding halo around compact nucleus
    const nucHaloR = Math.max(12, lab.scale * (totalN === 1 ? 0.52 : 0.96));
    const nucHalo = ctx.createRadialGradient(center.x, center.y, 2, center.x, center.y, nucHaloR);
    nucHalo.addColorStop(0, 'rgba(249, 115, 22, 0.34)');
    nucHalo.addColorStop(0.65, 'rgba(245, 158, 11, 0.11)');
    nucHalo.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = nucHalo;
    ctx.beginPath();
    ctx.arc(center.x, center.y, nucHaloR, 0, Math.PI * 2);
    ctx.fill();

    // Scale compact nucleon sites slightly tighter for realism against orbital cloud
    const sites = nucleonSites.slice(0, totalN).map(([x, y], i) => ({
      wx: centerX + x * 0.78,
      wy: centerY + y * 0.78,
      z: i % 2 ? 1 : -1,
      proton: i < atom.protons
    }));
    // Residual strong-force gluon exchange threads connecting neighboring nucleons
    for (let i = 0; i < sites.length; i++) {
      for (let j = i + 1; j < sites.length; j++) {
        if (Math.hypot(sites[i].wx - sites[j].wx, sites[i].wy - sites[j].wy) < 0.78) {
          lab.drawGluonLink(sites[i].wx, sites[i].wy, sites[j].wx, sites[j].wy, {
            loops: 3, ampPx: 2.5, lineWidth: 1.2, alpha: 0.7, color: '#fbbf24', phase: ph * 3 + i + j
          });
        }
      }
    }
    // Depth-sorted 3D shaded nucleons
    [...sites].sort((a, b) => a.z - b.z).forEach((s) => {
      lab.drawParticleSphere(s.wx, s.wy, 0.225, s.proton ? '#c2410c' : '#1d4ed8', {
        glow: true, glowAlpha: 0.22, glowScale: 1.5,
        label: s.proton ? 'p⁺' : 'n⁰', fontSize: clamp(lab.scale * 0.175, 8.5, 12), textColor: '#ffffff'
      });
    });

    // Subtle magnifying projection lines (landscape) linking nucleus to Proton/Nötron hadron cross-sections
    const hadrons = [
      { cy: cardMidY + (portrait ? 0.92 : 1.02), name: 'Proton (p⁺)', sum: '+⅔ + ⅔ − ⅓ = +1e', shell: '#f97316', quarks: ['u', 'u', 'd'], src: sites[0] },
      { cy: cardMidY - (portrait ? 0.98 : 1.05), name: 'Nötron (n⁰)', sum: '+⅔ − ⅓ − ⅓ = 0', shell: '#3b82f6', quarks: ['u', 'd', 'd'], src: sites.find((s) => !s.proton) }
    ];
    const qColors = ['#ef4444', '#22c55e', '#3b82f6']; // QCD RGB color confinement aura
    const shellX = cardX + 0.78;
    const shellR = portrait ? 0.76 : 0.80;

    if (!portrait) {
      for (const h of hadrons) {
        if (!h.src) continue;
        const ps = lab.toScreen(h.src.wx, h.src.wy);
        const phc = lab.toScreen(shellX, h.cy);
        const srPx = shellR * lab.scale;
        ctx.fillStyle = lab._withAlpha(h.shell, dark ? 0.055 : 0.045);
        ctx.beginPath();
        ctx.moveTo(ps.x, ps.y);
        ctx.lineTo(phc.x - srPx * 0.86, phc.y - srPx * 0.5);
        ctx.lineTo(phc.x - srPx * 0.86, phc.y + srPx * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = lab._withAlpha(h.shell, dark ? 0.34 : 0.28);
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(ps.x, ps.y);
        ctx.lineTo(phc.x - srPx * 0.86, phc.y - srPx * 0.5);
        ctx.moveTo(ps.x, ps.y);
        ctx.lineTo(phc.x - srPx * 0.86, phc.y + srPx * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Hadron quark-confinement shells with RGB color charge + animated coiled gluons
    const shellRPx = Math.max(16, shellR * lab.scale);
    hadrons.forEach((h, hi) => {
      const pc = lab.toScreen(shellX, h.cy);
      const sg = ctx.createRadialGradient(pc.x - shellRPx * 0.25, pc.y - shellRPx * 0.25, 2, pc.x, pc.y, shellRPx);
      sg.addColorStop(0, lab._withAlpha(h.shell, dark ? 0.20 : 0.14));
      sg.addColorStop(0.76, lab._withAlpha(h.shell, dark ? 0.09 : 0.06));
      sg.addColorStop(1, lab._withAlpha(h.shell, dark ? 0.30 : 0.24));
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(pc.x, pc.y, shellRPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lab._withAlpha(h.shell, dark ? 0.72 : 0.68);
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const qPos = h.quarks.map((q, qi) => {
        const a = -Math.PI / 2 + qi * (Math.PI * 2) / 3 + Math.sin(ph * 1.4 + hi) * 0.12;
        return { q, wx: shellX + Math.cos(a) * shellR * 0.47, wy: h.cy + Math.sin(a) * shellR * 0.47, qc: qColors[qi] };
      });
      for (let i = 0; i < 3; i++) {
        const a = qPos[i];
        const b = qPos[(i + 1) % 3];
        lab.drawGluonLink(a.wx, a.wy, b.wx, b.wy, {
          loops: 4, ampPx: clamp(lab.scale * 0.065, 2.5, 4.6), lineWidth: 1.5, color: '#fbbf24', phase: ph * 4.2 + i * 2.1
        });
      }
      qPos.forEach((qp) => {
        lab.drawParticleSphere(qp.wx, qp.wy, 0.22, qp.q === 'u' ? '#f59e0b' : '#10b981', {
          glowColor: qp.qc, glowAlpha: dark ? 0.48 : 0.32, glowScale: 1.85,
          ringColor: qp.qc, ringWidth: 2,
          label: qp.q, fontSize: clamp(lab.scale * 0.20, 9.5, 13.5), textColor: '#0f172a'
        });
      });

      // Left-side text block inside right viewport
      const tx = lab.toScreen(cardX - 2.52, h.cy).x;
      const maxTxtW = Math.max(56, lab.toScreen(shellX - shellR * 0.85, h.cy).x - tx - 6);
      const compactQ = lab.width < 440;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = dark ? h.shell : (h.shell === '#f97316' ? '#9a3412' : '#1d4ed8');
      ctx.font = `700 ${clamp(lab.scale * 0.22, 11, 14)}px "Outfit", system-ui, sans-serif`;
      drawRichCtxText(ctx, h.name, tx, pc.y - 16, maxTxtW);
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      ctx.font = `600 ${clamp(lab.scale * 0.165, 9.5, 11.5)}px "JetBrains Mono", monospace`;
      drawRichCtxText(ctx, compactQ ? h.quarks.join(' · ') : `Kuarklar: ${h.quarks.join(' · ')}`, tx, pc.y + 2, maxTxtW);
      ctx.fillStyle = dark ? '#94a3b8' : '#475569';
      ctx.font = `500 ${clamp(lab.scale * 0.15, 8.8, 10.8)}px "JetBrains Mono", monospace`;
      drawRichCtxText(ctx, h.sum, tx, pc.y + 18, maxTxtW);
    });

    // Subtle divider line between Proton and Nötron rows
    const pDivL = lab.toScreen(cardX - 2.55, cardMidY - 0.02);
    const pDivR = lab.toScreen(cardX + 2.55, cardMidY - 0.02);
    ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(100, 116, 139, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pDivL.x, pDivL.y);
    ctx.lineTo(pDivR.x, pDivR.y);
    ctx.stroke();

    // Scale micro-note in bottom-left of orbital viewport
    const pNote = lab.toScreen(centerX, centerY - 2.34);
    ctx.textAlign = 'center';
    ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.fillText('1s / 2s olasılık bulutu (ölçeksiz)', pNote.x, pNote.y);
    ctx.restore();

    const ionTag = atom.charge ? '⁺ İyonu' : ' (Nötr)';
    lab.queueLabel(`${atom.isotope} · ${atom.label}${ionTag}`, centerX, centerY + 2.22, { bold: true });
    lab.queueLabel(`${atom.protons} p⁺ · ${atom.neutrons} n⁰ · ${atom.electrons} e⁻`, centerX, centerY - 1.98);
    lab.queueLabel('Hadron Alt Yapısı ve Renk Hapsi', cardX, cardTop - 0.34, { bold: true, color: '#f59e0b' });
    lab.queueLabel('u: yukarı (+⅔e) · d: aşağı (−⅓e) · yay: gluon', cardX, cardBot + 0.30);
    const atomOrder = ['h', 'he', 'li'];
    const chargeOrder = ['neutral', 'positive'];
    const aIdx = Math.max(0, atomOrder.indexOf(state.atom));
    const qIdx = Math.max(0, chargeOrder.indexOf(state.charge));
    lab.registerScrubHandle(
      'atom_select',
      centerX,
      centerY - 1.25,
      (dxPx, _dyPx, startVal) => {
        const base = Number.isFinite(startVal) ? startVal : aIdx;
        state.atom = atomOrder[clamp(Math.round(base + dxPx / 48), 0, atomOrder.length - 1)];
        state.syncUI?.();
      },
      { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Atom (H/He/Li)', getValue: () => aIdx }
    );
    lab.registerScrubHandle(
      'atom_charge',
      centerX,
      centerY + 1.25,
      (dxPx, _dyPx, startVal) => {
        const base = Number.isFinite(startVal) ? startVal : qIdx;
        state.charge = chargeOrder[clamp(Math.round(base + dxPx / 48), 0, 1)];
        state.syncUI?.();
      },
      { radius: 20, color: PALETTE.amber, axis: 'x', hint: '⇄ Nötr / + İyon', getValue: () => qIdx }
    );
  },
  setup3D(vp) {
    const { THREE } = vp;
    vp.setCamera([1.65, 3.10, 7.20], [0, 1.55, 0], 1.07);
    addBench(vp, 6.2, 3.35, 0);
    const ironMat = pbrMat(vp, 'castIron');
    const darkMat = pbrMat(vp, 'darkSteel');
    const steelMat = pbrMat(vp, 'steel');
    const brassMat = pbrMat(vp, 'brass');
    const copperMat = pbrMat(vp, 'copper');
    const glassMat = pbrMat(vp, 'glass');
    const addSolid = (geo, mat, x, y, z, parent = vp.simRoot, cast = true) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = cast;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    const ax = -1.16;
    const ay = 1.60;
    const shape = vp.track(new THREE.SphereGeometry(0.31, 24, 16));
    const material = color => vp.track(new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.18 }));
    const proton = material(0xf78a40);
    const neutron = material(0x408cea);
    const shell = new THREE.Mesh(
      vp.track(new THREE.SphereGeometry(1.53, 30, 20)),
      vp.track(new THREE.MeshBasicMaterial({ color: 0x39c9de, transparent: true, opacity: 0.16, depthWrite: false }))
    );
    shell.position.set(ax, ay, 0);
    vp.simRoot.add(shell);

    // Tilted quantum orbital guide rings & distinct luminous electron markers (up to 3)
    const orbitGroup = new THREE.Group();
    orbitGroup.position.set(ax, ay, 0);
    const orbMat = vp.track(new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.34, depthWrite: false }));
    const eMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x22d3ee, emissiveIntensity: 1.05, roughness: 0.16 }));
    const eTilts = [
      [0.95, 0.32, 0.0, 1.12, 0.4],
      [-0.88, -0.45, 0.55, 1.12, 3.55],
      [0.28, 1.08, -0.42, 1.44, 1.9]
    ];
    const orbitRings = [];
    const electronBeads = [];
    const eGeo = vp.track(new THREE.SphereGeometry(0.088, 16, 12));
    for (const [rx, ry, rz, rad, ang] of eTilts) {
      const holder = new THREE.Group();
      holder.rotation.set(rx, ry, rz);
      const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(rad, 0.012, 8, 56)), orbMat);
      holder.add(ring);
      const bead = new THREE.Mesh(eGeo, eMat);
      bead.position.set(rad * Math.cos(ang), rad * Math.sin(ang), 0);
      holder.add(bead);
      orbitGroup.add(holder);
      orbitRings.push(ring);
      electronBeads.push({ holder, bead, rad, ang });
    }
    vp.simRoot.add(orbitGroup);

    // Tiered magnetic Penning-trap holographic pedestal with 3 copper containment emitters
    const base = addSolid(vp.track(new THREE.CylinderGeometry(0.96, 1.06, 0.12, 32)), ironMat, ax, 0.06, 0);
    addSolid(vp.track(new THREE.CylinderGeometry(0.74, 0.84, 0.09, 28)), darkMat, ax, 0.165, 0);
    const baseRim = addSolid(vp.track(new THREE.TorusGeometry(0.92, 0.032, 10, 36)), brassMat, ax, 0.125, 0, vp.simRoot, false);
    baseRim.rotation.x = Math.PI / 2;
    const glowMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.85, roughness: 0.2 }));
    const emitRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.56, 0.026, 10, 32)), glowMat);
    emitRing.rotation.x = Math.PI / 2;
    emitRing.position.set(ax, 0.215, 0);
    vp.simRoot.add(emitRing);
    addSolid(vp.track(new THREE.CylinderGeometry(0.24, 0.30, 0.07, 22)), copperMat, ax, 0.235, 0);
    const boltGeo = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.038, 6));
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      addSolid(boltGeo, steelMat, ax + 0.86 * Math.cos(a), 0.135, 0.86 * Math.sin(a), vp.simRoot, false);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
      const ex = ax + 0.96 * Math.cos(a);
      const ez = 0.96 * Math.sin(a);
      addSolid(vp.track(new THREE.BoxGeometry(0.16, 0.18, 0.16)), ironMat, ex, 0.15, ez);
      const arm = addSolid(vp.track(new THREE.CylinderGeometry(0.036, 0.046, 0.68, 12)), copperMat, ax + 1.16 * Math.cos(a), 0.42, 1.16 * Math.sin(a));
      arm.rotation.z = -Math.cos(a) * 0.56;
      arm.rotation.x = Math.sin(a) * 0.56;
      const tip = addSolid(vp.track(new THREE.CylinderGeometry(0.068, 0.052, 0.10, 14)), brassMat, ax + 1.32 * Math.cos(a), 0.68, 1.32 * Math.sin(a));
      tip.rotation.z = -Math.cos(a) * 0.56;
      tip.rotation.x = Math.sin(a) * 0.56;
    }
    addContactAO(vp, vp.simRoot, ax, 0.004, 0, 2.48, 2.48);

    const nucleons = nucleonSites.map(([x, y], i) => {
      const mesh = new THREE.Mesh(shape, proton);
      mesh.position.set(ax + x, ay + y, i % 2 ? 0.23 : -0.19);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      vp.simRoot.add(mesh);
      return mesh;
    });

    // Dual rear steel riser stanchions supporting isotope telemetry display
    for (const rx of [-2.12, -0.08]) {
      addSolid(vp.track(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 16)), ironMat, rx, 0.03, -1.16);
      addSolid(vp.track(new THREE.CylinderGeometry(0.036, 0.044, 3.04, 12)), steelMat, rx, 1.54, -1.16);
      const arm = addSolid(vp.track(new THREE.BoxGeometry(0.055, 0.055, 1.12)), darkMat, rx, 3.04, -0.60);
      arm.castShadow = false;
      addContactAO(vp, vp.simRoot, rx, 0.004, -1.16, 0.38, 0.38);
    }
    const display = addInstrumentDisplay(vp, vp.simRoot, [-1.10, 3.32, 0], 3.25, 0.66);

    // Right hadron/quark reference kiosk with pedestal trim & miniature 3D uud / udd bubbles
    const cx = 1.45;
    addSolid(vp.track(new THREE.BoxGeometry(1.78, 0.12, 0.92)), ironMat, cx, 0.06, 0.02);
    addSolid(vp.track(new THREE.BoxGeometry(1.56, 0.05, 0.74)), darkMat, cx, 0.145, 0.02);
    addSolid(vp.track(new THREE.BoxGeometry(1.60, 0.018, 0.77)), brassMat, cx, 0.175, 0.02, vp.simRoot, false);
    for (const bx of [cx - 0.76, cx + 0.76]) {
      for (const bz of [-0.34, 0.38]) addSolid(boltGeo, steelMat, bx, 0.135, bz, vp.simRoot, false);
    }
    addSolid(vp.track(new THREE.CylinderGeometry(0.14, 0.18, 0.12, 18)), brassMat, cx, 0.22, -0.02);
    addSolid(vp.track(new THREE.CylinderGeometry(0.068, 0.088, 1.38, 18)), darkMat, cx, 0.88, -0.02);
    addSolid(vp.track(new THREE.CylinderGeometry(0.11, 0.115, 0.08, 16)), brassMat, cx, 0.92, -0.02);
    addSolid(vp.track(new THREE.BoxGeometry(2.10, 1.35, 0.06)), darkMat, cx, 1.69, 0.05);
    for (const by of [1.01, 2.37]) addSolid(vp.track(new THREE.BoxGeometry(2.14, 0.042, 0.085)), brassMat, cx, by, 0.05, vp.simRoot, false);
    addContactAO(vp, vp.simRoot, cx, 0.004, 0.02, 2.10, 1.24);

    const uMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.24 }));
    const dMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.35, roughness: 0.24 }));
    const qGeo = vp.track(new THREE.SphereGeometry(0.058, 14, 10));
    const bubbleGeo = vp.track(new THREE.SphereGeometry(0.21, 20, 14));
    const postMiniGeo = vp.track(new THREE.CylinderGeometry(0.028, 0.036, 0.18, 10));
    for (const [hx, types] of [[cx - 0.44, [true, true, false]], [cx + 0.44, [true, false, false]]]) {
      addSolid(postMiniGeo, brassMat, hx, 0.26, 0.24, vp.simRoot, false);
      const hy = 0.51;
      const bubble = new THREE.Mesh(bubbleGeo, glassMat);
      bubble.position.set(hx, hy, 0.24);
      vp.simRoot.add(bubble);
      types.forEach((isUp, qi) => {
        const qa = (qi * Math.PI * 2) / 3 + Math.PI / 6;
        addSolid(qGeo, isUp ? uMat : dMat, hx + 0.095 * Math.cos(qa), hy + 0.095 * Math.sin(qa), 0.24, vp.simRoot, false);
      });
    }

    const chart = addInstrumentDisplay(vp, vp.simRoot, [cx, 1.69, 0.12], 1.99, 1.25);
    chart.paint('quarks', g => {
      g.font = '700 29px system-ui';
      g.fillStyle = '#e7f8ff';
      g.fillText('Hadronların Kuark Yapısı', 24, 46, 464);
      const qRim = ['#ef4444', '#22c55e', '#3b82f6'];
      for (const [i, [label, sum, quarks, shellCol]] of [
        ['Proton (p⁺)', '+1e', 'uud', '#f97316'],
        ['Nötron (n⁰)', '0', 'udd', '#3b82f6']
      ].entries()) {
        const y = 118 + 90 * i;
        g.fillStyle = i ? '#93c5fd' : '#fdba74';
        g.font = '700 27px system-ui';
        g.fillText(label, 24, y + 4);
        g.fillStyle = '#94a3b8';
        g.font = '600 20px monospace';
        g.fillText(`Yük: ${sum}`, 24, y + 32);
        // Gluon connecting bar behind quarks
        g.strokeStyle = 'rgba(251, 191, 36, 0.78)';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(250, y);
        g.lineTo(416, y);
        g.stroke();
        g.strokeStyle = shellCol;
        g.lineWidth = 2;
        g.beginPath();
        g.roundRect(212, y - 34, 242, 68, 34);
        g.stroke();
        for (const [j, quark] of [...quarks].entries()) {
          const x = 250 + j * 83;
          const rg = g.createRadialGradient(x - 8, y - 8, 2, x, y, 27);
          rg.addColorStop(0, quark === 'u' ? '#fef08a' : '#a7f3d0');
          rg.addColorStop(1, quark === 'u' ? '#d97706' : '#059669');
          g.fillStyle = rg;
          g.beginPath();
          g.arc(x, y, 26, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = qRim[j];
          g.lineWidth = 3;
          g.stroke();
          g.fillStyle = '#0f172a';
          g.font = '800 26px system-ui';
          g.fillText(quark, x - 9, y + 9);
        }
      }
      g.fillStyle = '#cbd5e1';
      g.font = '500 22px system-ui';
      g.fillText('u: +⅔e yukarı · d: −⅓e aşağı kuark', 24, 286, 464);
    });
    const _simPtLight = new THREE.PointLight(0xfb923c, 0.9, 10);
    _simPtLight.position.set(1.8, 2.8, 2.4);
    vp.simRoot.add(_simPtLight);
    return { base, nucleons, proton, neutron, shell, orbitRings, electronBeads, display };
  },
  update3D(vp, context, state) {
    if (!context?.nucleons) return;
    const atom = readAtom(state);
    context.nucleons.forEach((nucleon, i) => {
      nucleon.visible = i < atom.protons + atom.neutrons;
      nucleon.material = i < atom.protons ? context.proton : context.neutron;
    });
    const nLevel = clamp(Math.round(Number(state.energyLevel) || 1), 1, 4);
    const boost = Math.min(1 + (nLevel - 1) * 0.2, atom.electrons >= 3 ? 1.38 : 1.6);
    context.shell.scale.setScalar(boost);
    context.shell.visible = atom.electrons > 0;
    context.shell.material.opacity = 0.10 + 0.035 * atom.electrons;
    const t = Number(state?.t || 0);
    context.electronBeads?.forEach((entry, i) => {
      const show = i < atom.electrons;
      entry.holder.visible = show;
      if (context.orbitRings?.[i]) context.orbitRings[i].visible = false;
      if (show) {
        const outer = i === atom.electrons - 1;
        const a = entry.ang + t * (i >= 2 ? 0.58 : 0.92) / (outer ? Math.sqrt(nLevel) : 1);
        const scale = outer ? boost : 1;
        // Kuantum olasılık bulutu içinde zamana bağlı konum dağılımı (klasik dairesel yörünge yerine)
        const radialJitter = 1 + 0.16 * Math.sin(t * 1.9 + i * 2.1);
        const zJitter = 0.22 * entry.rad * scale * Math.cos(t * 1.4 + i * 1.7);
        entry.bead.position.set(
          entry.rad * scale * radialJitter * Math.cos(a),
          entry.rad * scale * radialJitter * Math.sin(a),
          zJitter
        );
      }
    });
    context.display.paint(`${atom.label}:${atom.charge}:${nLevel}`, g => {
      g.fillStyle = '#e7f8ff';
      g.font = '650 34px system-ui';
      g.fillText(`${atom.isotope} · ${atom.label}${atom.electrons ? " · n = " + nLevel : "⁺"}`, 22, 43, 465);
      g.fillStyle = '#a0e2ee';
      g.font = '500 27px system-ui';
      g.fillText(`${atom.protons} proton · ${atom.neutrons} nötron · ${atom.electrons} elektron`, 22, 80, 465);
    });
  },
  measure(state) {
    const { label, protons, neutrons, electrons, charge } = readAtom(state);
    const nLevel = clamp(Math.round(Number(state.energyLevel) || 1), 1, 4);
    // Slater perdelemeli etkin çekirdek yükü ve fiziksel kabuk/iyonlaşma enerjisi (eV)
    let zEff = 1;
    let eGround = -13.6;
    if (protons === 2) {
      zEff = electrons === 1 ? 2.0 : 1.7;
      eGround = electrons === 1 ? -54.4 : -24.59;
    } else if (protons === 3) {
      zEff = electrons <= 2 ? 2.7 : 1.3;
      eGround = electrons <= 2 ? -75.64 : -5.39;
    }
    const eLevel = eGround / (nLevel * nLevel);
    const orbitalName = `${nLevel}s`;
    const nodeCount = nLevel - 1;
    // Gerçek hidrojenik ns radyal olasılık yoğunluğu P_ns(r) = r² |R_n0(r)|² (n−1 düğümlü)
    const rawRadial = (r, z, n) => {
      const rho = (2 * Math.max(0, r) * z) / n;
      let poly = 1;
      if (n === 2) poly = 2 - rho;
      else if (n === 3) poly = 6 - 6 * rho + rho * rho;
      else if (n === 4) poly = 24 - 36 * rho + 12 * rho * rho - rho * rho * rho;
      return rho * rho * poly * poly * Math.exp(-rho);
    };
    const xMaxPlot = Math.max(5.0, (nLevel * nLevel * 2.8) / zEff);
    let maxVal = 1e-9;
    let peakR = 1 / zEff;
    for (let i = 1; i <= 200; i++) {
      const rx = (i / 200) * xMaxPlot;
      const v = rawRadial(rx, zEff, nLevel);
      if (v > maxVal) { maxVal = v; peakR = rx; }
    }
    let maxH1 = 1e-9;
    for (let i = 1; i <= 120; i++) {
      const v = rawRadial((i / 120) * 5, 1, 1);
      if (v > maxH1) maxH1 = v;
    }
    return {
      metrics: [
        { label: 'Proton / Elektron', value: `${protons} / ${electrons}`, unit: '' },
        { label: 'Orbital / Kabuk', value: electrons ? `${orbitalName} (n=${nLevel})` : '—', unit: '' },
        { label: 'Düğüm Sayısı', value: electrons ? nodeCount : '—', unit: '' },
        { label: 'Enerji Düzeyi', value: electrons ? eLevel.toFixed(2) : '—', unit: electrons ? 'eV' : '' }
      ],
      headers: ['Element', 'Proton', 'Nötron', 'Elektron', 'Net yük (e)'],
      row: [label, protons, neutrons, electrons, charge],
      note: electrons ? 'Modern atom modelinde elektron belirli bir yörüngede değil, olasılık bulutu (orbital) içinde bulunur.' : 'H⁺ iyonunun bağlı elektronu yoktur.',
      plot: !electrons ? null : {
        title: `${label} — ${orbitalName} Elektron Bulutu Olasılık Dağılımı`,
        xLabel: 'Çekirdekten Uzaklık (r / a₀)',
        yLabel: 'Göreli Bulunma Olasılığı',
        xMin: 0,
        xMax: xMaxPlot,
        yMin: 0,
        yMax: 1.15,
        color: PALETTE.cyan,
        primaryLabel: `${label} (${orbitalName}, en olası: ${peakR.toFixed(1)} a₀)`,
        secondaryLabel: 'Temel hâl (1s, H)',
        secondaryColor: PALETTE.orange,
        curveFn: (r) => rawRadial(r, zEff, nLevel) / maxVal,
        secondaryFn: (r) => rawRadial(r, 1, 1) / maxH1,
        point: { x: peakR, y: 1 }
      }
    };
  }
};
