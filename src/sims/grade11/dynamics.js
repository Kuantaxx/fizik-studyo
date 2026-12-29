/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Dinamik ve Hareket Simülasyonları
 * FİZ.11.1.4, FİZ.11.1.5, FİZ.11.1.9
 */
import { CONST, clamp, deg2rad, rad2deg, fmt, solveDryFriction } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import * as studioArt from '../studio_illustration.js';
import { addContactAO, addInstrumentDisplay, pbrMat, makeCordMat, orientCylinderSegment } from '../../core/rigs3d_helpers.js';

/* ============================================================================
 * PhET-Grade Laboratory Apparatus Helpers (Grade 11 Dynamics)
 * ============================================================================ */

function drawProtractorArc(lab, wx, wy, rWorld, startRad, endRad, label, color = PALETTE.amber) {
  lab.drawProtractorArc(wx, wy, rWorld, startRad, endRad, label, color);
}

function drawTargetBullseye(lab, wx, wy, hitPulse = 0) {
  lab.drawTargetBullseye(wx, wy, hitPulse);
}

function drawBrassPulley(lab, wx, wy, rWorld, spinRad) {
  lab.drawPulley(wx, wy, rWorld, spinRad);
}

function drawBraidedString(lab, wx1, wy1, wx2, wy2) {
  lab.drawCord(wx1, wy1, wx2, wy2, lab.isDark ? '#d6c3a5' : '#927858');
}

function drawSlottedBrassMass(lab, wx, wy, wWorld, hWorld, massKg, label) {
  lab.drawSlottedMass(wx, wy, wWorld, hWorld, massKg, { label, tone: 'brass' });
}

export const GRADE11_DYNAMICS = [

  /* =========================================================================
   * FİZ.11.1.4 — Değiştirilmiş Atwood Düzeneği ve Newton'ın II. Yasası
   * ========================================================================= */
  {
    code: 'FİZ.11.1.4',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Newton’ın Hareket Yasaları',
    skill: 'FBAB7 • Deney Tasarlama',
    outcome: 'Newton’ın I. (eylemsizlik), II. (kuvvet–ivme–kütle) ve III. (etki–tepki) hareket yasalarını yatay ray, değiştirilmiş Atwood ve karşılıklı etkileşim düzenekleriyle analiz eder.',
    context: 'Yatay laboratuvar masası üzerindeki dinamik blok, sürtünmesiz makara ve asılı ağırlık düzeneği ile eylemsizlik ve etki–tepki deneyleri.',
    steps: [
      'Tahmin Et: Net kuvvet sıfırken hareketli cisim durur mu? Atwood düzeneğinde ip gerilmesi ağırlığa eşit midir? Etki–tepki kuvvetleri farklı kütlelerde farklı mıdır?',
      'Gözle: Newton Yasası seçicisinden I., II. ve III. yasaları sırayla açarak sürtünme, kütle, ilk hız ve etkileşim kuvvetinin etkilerini ölç.',
      'Açıkla: Eylemsizlikteki sabit hızı, Atwood düzeneğinde ip gerilmesinin ağırlıktan küçük kalmasını ve eşit etki–tepkinin farklı ivmeler üretmesini serbest cisim diyagramıyla açıkla.'
    ],
    misconception: 'İp gerilmesi her zaman asılı cismin ağırlığına eşittir veya etki–tepki kuvvetleri aynı cisme etkileyip birbirini yok eder sanılır. Oysa sistem ivmelenirken ip gerilmesi ağırlıktan küçüktür; etki–tepki ise daima farklı cisimlere etkir.',
    boundary: 'İp esnemez ve kütlesiz, makara sürtünmesiz ve kütlesiz kabul edilir; III. yasa rayı sürtünmesizdir.',
    legend: [
      { color: PALETTE.emerald, label: 'İp Gerilmesi / Hız' },
      { color: PALETTE.orange, label: 'Ağırlık / Tepki' },
      { color: PALETTE.blue, label: 'Normal / Etki' },
      { color: PALETTE.red, label: 'Sürtünme / Kuvvet' }
    ],
    screens: [
      { id: 'basic', label: '1. Temel Keşif' },
      { id: 'advanced', label: '2. Gelişmiş / Sürtünme' }
    ],
    controls: [
      {
        id: 'lawMode',
        label: 'Newton Yasası',
        type: 'select',
        default: 'second',
        options: [
          { value: 'second', label: 'II. Yasa · Atwood Düzeneği' },
          { value: 'first', label: 'I. Yasa · Eylemsizlik' },
          { value: 'third', label: 'III. Yasa · Etki–Tepki' }
        ]
      },
      { id: 'm1', label: 'Masa Kütlesi', min: 1, max: 10, step: 0.5, default: 4, unit: 'kg' },
      { id: 'm2', label: 'Asılı / 2. Kütle', min: 0.5, max: 8, step: 0.5, default: 2.5, unit: 'kg', visibleWhen: (st) => (st.lawMode || 'second') !== 'first' },
      { id: 'muS', label: 'Statik Sürtünme', screen: 'advanced', min: 0, max: 0.8, step: 0.05, default: 0.35, unit: '', visibleWhen: (st) => (st.lawMode || 'second') === 'second' },
      { id: 'muK', label: 'Kinetik Sürtünme', screen: 'advanced', min: 0, max: 0.7, step: 0.05, default: 0.25, unit: '', visibleWhen: (st) => (st.lawMode || 'second') !== 'third' },
      { id: 'v0', label: 'İlk Hız', screen: 'basic', min: 1, max: 8, step: 0.5, default: 4, unit: 'm/s', visibleWhen: (st) => st.lawMode === 'first' },
      { id: 'fPush', label: 'Etkileşim Kuvveti', screen: 'basic', min: 5, max: 60, step: 5, default: 25, unit: 'N', visibleWhen: (st) => st.lawMode === 'third' }
    ],
    presets: [
      { label: 'Sürtünmesiz', targetScreen: 'advanced', values: { lawMode: 'second', m1: 4, m2: 2, muS: 0, muK: 0 } },
      { label: 'Statik Denge', targetScreen: 'advanced', values: { lawMode: 'second', m1: 6, m2: 1.5, muS: 0.4, muK: 0.3 } },
      { label: 'Kinetik Hızlanma', targetScreen: 'advanced', values: { lawMode: 'second', m1: 4, m2: 3, muS: 0.35, muK: 0.25 } },
      { label: 'I. Yasa: Eylemsizlik', targetScreen: 'basic', values: { lawMode: 'first', m1: 4, muK: 0, v0: 4.5 } },
      { label: 'I. Yasa: Sürtünmeli Fren', targetScreen: 'basic', values: { lawMode: 'first', m1: 4, muK: 0.25, v0: 6.0 } },
      { label: 'III. Yasa: Etki–Tepki', targetScreen: 'basic', values: { lawMode: 'third', m1: 6, m2: 2, fPush: 25 } }
    ],
    probe: {
      question: 'Sürtünmesiz yatay masadaki m₁ kütlesi, makaradan geçen iple asılı m₂ kütlesine bağlıdır. Sistem serbest bırakıldığında ip gerilmesi T için hangisi doğrudur?',
      options: [
        'Sıfırdan büyük, asılı cismin ağırlığından küçüktür.',
        'Toplam kütlelerin ağırlığına eşittir.',
        'Asılı cismin ağırlığına eşittir.',
        'Asılı cismin ağırlığından büyüktür.'
      ],
      correct: 0,
      explanation: 'Asılı kütle aşağı doğru ivmelendiği için aşağı yönlü ağırlık yukarı yönlü ip gerilmesinden büyük olmalıdır; dolayısıyla ip gerilmesi ağırlıktan küçüktür.'
    },
    init(st) {
      st.s = 0;
      st.v = 0;
      st.simT = 0;
      st.x1 = -0.95;
      st.x2 = 0.95;
      st.finished = false;
      this.update(st, 0);
    },
    onControlChange(st) {
      if ((st.lawMode || 'second') === 'second' && st.muK > st.muS) st.muK = st.muS;
      this.init(st);
    },
    update(st, dt) {
      const mode = st.lawMode || 'second';
      const g = CONST.g;

      if (mode === 'first') {
        const v0 = st.v0 ?? 4;
        const muK = Math.max(0, st.muK ?? 0.25);
        const dec = muK * g;
        st.simT = clamp((st.simT || 0) + dt, 0, 4);
        const tStop = dec > 1e-6 ? v0 / dec : Infinity;
        const tEff = Math.min(st.simT, tStop);
        st.v = dec > 1e-6 ? Math.max(0, v0 - dec * st.simT) : v0;
        const moving = st.v > 1e-6;
        st.a = dec > 1e-6 && moving ? -dec : 0;
        st.fric = dec > 1e-6 && moving ? muK * st.m1 * g : 0;
        st.s = v0 * tEff - 0.5 * dec * tEff * tEff;
        st.T = 0;
        st.isSliding = moving;
        st.finished = st.simT >= 4;
        return;
      }

      if (mode === 'third') {
        const fPush = st.fPush ?? 25;
        const a1 = fPush / st.m1;
        const a2 = fPush / st.m2;
        st.simT = clamp((st.simT || 0) + dt, 0, 2.2);
        const sepScale = 0.08;
        st.x1 = clamp(-0.95 - 0.5 * a1 * st.simT * st.simT * sepScale, -4.65, -0.95);
        st.x2 = clamp(0.95 + 0.5 * a2 * st.simT * st.simT * sepScale, 0.95, 4.65);
        st.a = a1;
        st.v = a1 * st.simT;
        st.T = fPush;
        st.fric = 0;
        st.isSliding = true;
        st.finished = st.simT >= 2.2;
        return;
      }

      if (st.finished) return;
      const muK = Math.min(st.muK, st.muS);
      const N = st.m1 * g;
      const fDrive = st.m2 * g;
      const res = solveDryFriction(fDrive, N, st.muS, muK, st.v);

      st.isSliding = res.isSliding;
      st.fric = Math.abs(res.friction);

      if (!res.isSliding) {
        st.a = 0;
        st.v = 0;
        st.T = fDrive;
      } else {
        st.a = res.fNet / (st.m1 + st.m2);
        const nextV = st.v + st.a * dt;
        if (nextV <= 0 && st.v > 0) {
          st.v = 0;
          st.a = 0;
          st.isSliding = false;
          st.T = fDrive;
        } else {
          st.v = Math.max(0, nextV);
          st.s += st.v * dt;
          st.T = st.m2 * (g - st.a);
        }
      }

      if (st.s >= 2.95) {
        st.s = 2.95;
        st.v = 0;
        st.a = 0;
        st.T = 0;
        st.fric = 0;
        st.isSliding = false;
        st.finished = true;
      }
    },
    render2D(lab, st) {
      const mode = st.lawMode || 'second';
      const ctx = lab.ctx;
      const c = lab.colors;

      const drawDynamicsRail = (y, x0, x1) => {
        const left = lab.toScreen(x0, y);
        const right = lab.toScreen(x1, y);
        const width = right.x - left.x;
        ctx.save();
        ctx.fillStyle = '#314c50';
        ctx.beginPath();
        ctx.roundRect(left.x, left.y, width, 12, 4);
        ctx.fill();
        ctx.fillStyle = '#9db8b6';
        ctx.fillRect(left.x + 3, left.y + 1, width - 6, 2);
        ctx.strokeStyle = '#d7e6dc';
        ctx.beginPath();
        for (let i = 1; i < 24; i++) {
          const x = left.x + width * i / 24;
          ctx.moveTo(x, left.y + 4);
          ctx.lineTo(x, left.y + (i % 4 === 0 ? 10 : 7));
        }
        ctx.stroke();
        ctx.fillStyle = '#567674';
        for (const fraction of [0.13, 0.87]) {
          const x = left.x + width * fraction;
          ctx.fillRect(x - 5, left.y + 12, 10, 8);
          ctx.fillRect(x - 12, left.y + 20, 24, 4);
        }
        ctx.restore();
      };

      if (mode === 'first') {
        lab.setView(0, 0.25, 13.0);
        lab.drawStudioBay({ mode: 'mechanics' });
        const trackY = 0.45;
        const v0 = st.v0 ?? 4;
        const muK = Math.max(0, st.muK ?? 0.25);
        const g = CONST.g;
        const dec = muK * g;
        const trackSpan = 9.0;

        drawDynamicsRail(trackY, -5.8, 5.8);

        // Surface visual cue: icy cyan air cushion when μ_k = 0, abrasive amber strip when rough
        const pL = lab.toScreen(-5.6, trackY + 0.02);
        const pR = lab.toScreen(5.6, trackY + 0.02);
        ctx.save();
        if (muK < 0.005) {
          ctx.strokeStyle = PALETTE.cyan;
          ctx.lineWidth = 3.2;
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.moveTo(pL.x, pL.y);
          ctx.lineTo(pR.x, pR.y);
          ctx.stroke();
        } else {
          ctx.strokeStyle = PALETTE.amber;
          ctx.lineWidth = 3.2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(pL.x, pL.y);
          ctx.lineTo(pR.x, pR.y);
          ctx.stroke();
        }
        ctx.restore();

        // Strobe snapshot dots every 0.4 s showing uniform spacing (μ_k = 0) vs shrinking spacing (μ_k > 0)
        const tNow = st.simT || 0;
        const tStop = dec > 1e-6 ? v0 / dec : Infinity;
        ctx.save();
        for (let ts = 0; ts <= Math.min(tNow, tStop) + 1e-6; ts += 0.4) {
          const sMark = v0 * ts - 0.5 * dec * ts * ts;
          if (sMark > trackSpan) break;
          const mp = lab.toScreen(-4.5 + sMark, trackY + 0.42);
          ctx.fillStyle = muK < 0.005 ? 'rgba(16, 185, 129, 0.35)' : 'rgba(245, 158, 11, 0.35)';
          ctx.beginPath();
          ctx.arc(mp.x, mp.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        const bW = 1.25;
        const bH = 0.78;
        const visS = st.s <= trackSpan ? st.s : (st.s % trackSpan);
        const bx = -4.5 + visS;
        const by = trackY + bH * 0.5;
        const pCart1 = lab.toScreen(bx, trackY);
        const cart1Drawn = drawSimSprite(ctx, 'lab_cart', pCart1.x, pCart1.y + 2, clamp(bW * lab.scale * 1.28, 66, 118), {
          anchorY: 'bottom',
          shadow: true,
          shadowBlur: 8,
          shadowOffsetY: 3
        });
        if (!cart1Drawn) {
          lab.drawBlock(bx, by, bW, bH, { color: '#2563eb', label: lab.scale * bW < 62 ? `${fmt(st.m1, 1)}kg` : `m₁=${fmt(st.m1, 1)}kg` });
        } else {
          lab.queueLabel(`m₁=${fmt(st.m1, 1)} kg`, bx, by + bH * 0.25, { color: PALETTE.cyan });
        }

        const fScale = 0.028;
        const clampLen = (v) => clamp(v * fScale, 0.4, 2.2);
        const G1 = st.m1 * g;
        lab.drawVector(bx, by + bH * 0.5, 0, clampLen(G1), { color: PALETTE.blue, label: 'N' });
        lab.drawVector(bx, by - bH * 0.5, 0, -clampLen(G1), { color: PALETTE.orange, label: 'G₁' });
        if (st.v > 0.05) {
          lab.drawVector(bx + bW * 0.5, by + 0.14, clamp(st.v * 0.34, 0.45, 2.5), 0, { color: PALETTE.emerald, label: 'v' });
        }
        if (st.fric > 0.05) {
          lab.drawVector(bx - bW * 0.5, by - 0.12, -clampLen(st.fric), 0, { color: PALETTE.red, label: 'f_k' });
        }

        const status = muK < 0.005
          ? 'F_net = 0 · Sabit Hızla Eylemsizlik'
          : (st.v > 0.05 ? 'Sürtünme Ters Yönlü · Yavaşlıyor' : 'Sürtünmeyle Durdu');
        lab.queueLabel(status, 0, 2.95, { color: muK < 0.005 ? PALETTE.cyan : PALETTE.amber });
        lab.drawAnalogGauge(-2.1, -1.6, 0.88, st.v, 8, 'v', 'm/s', PALETTE.emerald, false);
        lab.drawAnalogGauge(2.1, -1.6, 0.88, st.fric, 70, '|F_net|', 'N', st.fric > 0.05 ? PALETTE.red : PALETTE.cyan, false);
        return;
      }

      if (mode === 'third') {
        lab.setView(0, 0.25, 13.0);
        lab.drawStudioBay({ mode: 'mechanics' });
        const trackY = 0.45;
        const fPush = st.fPush ?? 25;
        const a1 = fPush / st.m1;
        const a2 = fPush / st.m2;
        const x1 = st.x1 ?? -0.95;
        const x2 = st.x2 ?? 0.95;
        const b1W = clamp(0.95 + st.m1 * 0.075, 1.0, 1.7);
        const b2W = clamp(0.95 + st.m2 * 0.075, 1.0, 1.55);
        const bH = 0.82;
        const by = trackY + bH * 0.5;

        drawDynamicsRail(trackY, -5.8, 5.8);

        // Central spring coupler linking the two inner faces
        const leftFace = lab.toScreen(x1 + b1W * 0.5, by);
        const rightFace = lab.toScreen(x2 - b2W * 0.5, by);
        const span = Math.max(8, rightFace.x - leftFace.x);
        ctx.save();
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2.6;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(leftFace.x, leftFace.y);
        const coils = 10;
        for (let i = 1; i < coils; i++) {
          const sx = leftFace.x + (span * i) / coils;
          const sy = leftFace.y + (i % 2 === 0 ? -9 : 9);
          ctx.lineTo(sx, sy);
        }
        ctx.lineTo(rightFace.x, rightFace.y);
        ctx.stroke();
        ctx.restore();

        // Twin frictionless dynamics carts (opposing plungers facing center)
        const pC1 = lab.toScreen(x1, trackY);
        const pC2 = lab.toScreen(x2, trackY);
        const c1Drawn = drawSimSprite(ctx, 'lab_cart', pC1.x, pC1.y + 2, clamp(b1W * lab.scale * 1.18, 60, 112), {
          anchorY: 'bottom',
          shadow: true,
          shadowBlur: 7,
          shadowOffsetY: 3
        });
        if (!c1Drawn) {
          lab.drawBlock(x1, by, b1W, bH, { color: '#2563eb', label: lab.scale * b1W < 50 ? `${fmt(st.m1, 1)}` : `m₁=${fmt(st.m1, 1)}` });
        } else {
          lab.queueLabel(`m₁=${fmt(st.m1, 1)} kg`, x1, by + 0.15, { color: PALETTE.cyan });
        }
        const c2Drawn = drawSimSprite(ctx, 'lab_cart', pC2.x, pC2.y + 2, clamp(b2W * lab.scale * 1.18, 60, 112), {
          anchorY: 'bottom',
          flipX: true,
          shadow: true,
          shadowBlur: 7,
          shadowOffsetY: 3
        });
        if (!c2Drawn) {
          lab.drawBlock(x2, by, b2W, bH, { color: '#ea580c', label: lab.scale * b2W < 50 ? `${fmt(st.m2, 1)}` : `m₂=${fmt(st.m2, 1)}` });
        } else {
          lab.queueLabel(`m₂=${fmt(st.m2, 1)} kg`, x2, by + 0.15, { color: PALETTE.amber });
        }

        // Strictly equal-length opposite action-reaction force vectors on DIFFERENT bodies
        const vecLen = clamp(0.65 + (fPush / 60) * 1.55, 0.65, 2.2);
        lab.drawVector(x1 - b1W * 0.5, by + 0.14, -vecLen, 0, { color: PALETTE.red, label: 'F₂→₁', width: 3.2 });
        lab.drawVector(x2 + b2W * 0.5, by + 0.14, vecLen, 0, { color: PALETTE.red, label: 'F₁→₂', width: 3.2 });

        // Distinct recoil acceleration vectors (inversely proportional to mass)
        const a1Len = clamp(0.35 + a1 * 0.055, 0.35, 1.85);
        const a2Len = clamp(0.35 + a2 * 0.055, 0.35, 1.85);
        lab.drawVector(x1, by + bH * 0.5 + 0.25, -a1Len, 0, { color: PALETTE.cyan, label: `a₁=${fmt(a1, 1)}` });
        lab.drawVector(x2, by + bH * 0.5 + 0.25, a2Len, 0, { color: PALETTE.emerald, label: `a₂=${fmt(a2, 1)}` });

        // Center dashed symmetry line
        const zTop = lab.toScreen(0, 2.35);
        const zBot = lab.toScreen(0, trackY);
        ctx.save();
        ctx.strokeStyle = c.axis;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(zTop.x, zTop.y);
        ctx.lineTo(zBot.x, zBot.y);
        ctx.stroke();
        ctx.restore();

        const pairLbl = lab.width < 460
          ? `Kuvvet büyüklüğü ${fmt(fPush, 0)} N`
          : `Kuvvet büyüklüğü ${fmt(fPush, 0)} N`;
        lab.queueLabel(pairLbl, 0, 2.95, { color: PALETTE.emerald });
        lab.drawAnalogGauge(-2.2, -1.6, 0.88, fPush, 60, 'F₂→₁', 'N', PALETTE.blue, false);
        lab.drawAnalogGauge(2.2, -1.6, 0.88, fPush, 60, 'F₁→₂', 'N', PALETTE.orange, false);
        return;
      }

      lab.setView(0.5, 0.2, 13.5);
      lab.drawStudioBay({ mode: 'mechanics' });

      const tableY = 1.2;
      const tableRightX = 3.2;
      const tableLeftX = -5.4;
      const floorY = -3.0;

      // Floor bench
      lab.drawLabBench(floorY, -8, 8, { thickness: 0.36, ticks: false });

      const tl = lab.toScreen(tableLeftX, tableY);
      const tr = lab.toScreen(tableRightX, tableY);
      const floor = lab.toScreen(tableLeftX, floorY);
      const topH = 0.32 * lab.scale;
      drawDynamicsRail(tableY, tableLeftX, tableRightX);
      ctx.save();
      for (const x of [tl.x + 20, tr.x - 78]) {
        const mastGradient = ctx.createLinearGradient(x, 0, x + 22, 0);
        mastGradient.addColorStop(0, '#28464b');
        mastGradient.addColorStop(0.45, '#7a9b9a');
        mastGradient.addColorStop(1, '#34555b');
        ctx.fillStyle = mastGradient;
        ctx.fillRect(x, tl.y + 11, 22, floor.y - tl.y - 11);
        ctx.fillStyle = '#273e42';
        ctx.fillRect(x - 8, floor.y - 6, 38, 6);
      }
      ctx.fillStyle = lab.isDark ? '#91b0ac' : '#567471';
      const rulerX = tr.x + 46;
      ctx.fillRect(rulerX, tr.y + 15, 2, floor.y - tr.y - 23);
      for (let i = 0; i <= 10; i++) {
        const y = tr.y + 17 + i * (floor.y - tr.y - 30) / 10;
        ctx.fillRect(rulerX - (i % 2 === 0 ? 9 : 5), y, i % 2 === 0 ? 9 : 5, 1);
      }
      ctx.restore();

      // Pulley at table edge with heavy steel C-clamp bracket
      const pulleyR = 0.38;
      const pulleyX = tableRightX + 0.34;
      const pulleyY = tableY + 0.30;
      const pEdge = lab.toScreen(tableRightX, tableY);
      const pPul = lab.toScreen(pulleyX, pulleyY);
      ctx.save();
      // C-clamp jaw gripping bench edge
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(pEdge.x - 16, pEdge.y - 4, 20, topH + 10, 3);
      ctx.fill();
      ctx.stroke();
      // Angled steel pulley yoke arm
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pEdge.x - 2, pEdge.y + 3);
      ctx.lineTo(pPul.x, pPul.y);
      ctx.stroke();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pEdge.x - 2, pEdge.y + 2);
      ctx.lineTo(pPul.x, pPul.y - 1);
      ctx.stroke();
      ctx.restore();

      // Block 1 on table
      const b1W = 1.25;
      const b1H = 0.78;
      const b1X = -3.2 + st.s;
      const b1Y = tableY + b1H * 0.5;

      // Block 2 hanging (exact inextensible string kinematics: Δy₂ = -Δx₁ = -s)
      const b2W = 0.92;
      const b2H = 0.88;
      const b2X = pulleyX + pulleyR;
      const b2Y = 0.45 - st.s;

      // Braided taut string segments + curved wrap over brass pulley groove (exact horizontal & vertical tangents)
      drawBraidedString(lab, b1X + b1W * 0.5, pulleyY + pulleyR, pulleyX, pulleyY + pulleyR);
      drawBraidedString(lab, pulleyX + pulleyR, pulleyY, b2X, b2Y + b2H * 0.5 + 0.06);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? '#d6c3a5' : '#927858';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(pPul.x, pPul.y, pulleyR * lab.scale, -Math.PI * 0.5, 0, false);
      ctx.stroke();
      ctx.restore();

      // Grooved rotating brass pulley wheel (positive angle = clockwise in Canvas 2D as m₁ moves right & m₂ descends)
      drawBrassPulley(lab, pulleyX, pulleyY, pulleyR, st.s / pulleyR);

      // Friction pad texture strip under m₁ when μ_s > 0
      if (st.muS > 0.01) {
        const pPadL = lab.toScreen(b1X - b1W * 0.48, tableY + 0.02);
        const pPadR = lab.toScreen(b1X + b1W * 0.48, tableY + 0.02);
        ctx.save();
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 3;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(pPadL.x, pPadL.y);
        ctx.lineTo(pPadR.x, pPadR.y);
        ctx.stroke();
        ctx.restore();
      }

      // Photorealistic dynamics cart m₁ on rail (with block fallback)
      const pM1 = lab.toScreen(b1X, tableY);
      const m1Drawn = drawSimSprite(ctx, 'lab_cart', pM1.x, pM1.y + 2, clamp(b1W * lab.scale * 1.24, 62, 112), {
        anchorY: 'bottom',
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 3
      });
      if (!m1Drawn) {
        lab.drawBlock(b1X, b1Y, b1W, b1H, { color: '#2563eb', label: `m₁` });
      } else {
        lab.queueLabel(`m₁ = ${fmt(st.m1, 1)} kg`, b1X, b1Y + b1H * 0.52, { color: PALETTE.cyan });
      }
      const pEye = lab.toScreen(b1X + b1W * 0.5 + 0.03, pulleyY + pulleyR);
      ctx.save();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(pEye.x, pEye.y, 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Photorealistic hanging brass calibration mass m₂ (with slotted fallback)
      const pM2Top = lab.toScreen(b2X, b2Y + b2H * 0.5);
      const m2H = clamp(b2H * lab.scale * 1.25, 42, 86);
      const m2Drawn = drawSimSprite(ctx, 'brass_weight', pM2Top.x, pM2Top.y - 6, 0, {
        targetH: m2H,
        anchorY: 'top',
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 4
      });
      if (!m2Drawn) {
        drawSlottedBrassMass(lab, b2X, b2Y, b2W, b2H, st.m2, 'm₂');
      } else {
        lab.queueLabel(`m₂ = ${fmt(st.m2, 1)} kg`, b2X + 0.72, b2Y, { color: PALETTE.amber });
      }

      // Force vectors (scaled proportionally)
      const fScale = 0.032;
      const clampLen = (v) => clamp(v * fScale, 0.35, 2.4);
      const G1 = st.m1 * CONST.g;
      const G2 = st.m2 * CONST.g;

      if (st.T > 0.05) {
        lab.drawVector(b1X + b1W * 0.5, b1Y, clampLen(st.T), 0, { color: PALETTE.emerald, label: 'T' });
      }
      if (st.fric > 0.05) {
        lab.drawVector(b1X - b1W * 0.5, b1Y - 0.12, -clampLen(st.fric), 0, {
          color: PALETTE.red,
          label: st.isSliding ? 'f_k' : 'f_s'
        });
      }
      lab.drawVector(b1X, b1Y + b1H * 0.5, 0, clampLen(G1), { color: PALETTE.blue, label: 'N' });
      lab.drawVector(b1X, b1Y - b1H * 0.5, 0, -clampLen(G1), { color: PALETTE.orange, label: 'G₁' });

      if (st.T > 0.05) {
        lab.drawVector(b2X, b2Y + b2H * 0.5, 0, clampLen(st.T), { color: PALETTE.emerald, label: 'T' });
      }
      lab.drawVector(b2X, b2Y - b2H * 0.5, 0, -clampLen(G2), { color: PALETTE.orange, label: 'G₂' });

      // Analog tension dynamometer tucked neatly under the bench
      lab.drawAnalogGauge(-1.1, -1.1, 0.9, st.T, 80, 'T', 'N', PALETTE.emerald, false);

      // Direct drag/scrub handles on masses m1 and m2 directly on canvas
      lab.registerScrubHandle('m2_weight', b2X, b2Y, (dx, dy) => {
        st.m2 = clamp(Math.round((st.m2 - dy * 0.04) * 2) / 2, 0.5, 8);
        if (st.syncUI) st.syncUI();
      }, { radius: 20, color: PALETTE.orange, hint: `m₂: ${st.m2}kg` });

      lab.registerScrubHandle('m1_block', b1X, b1Y, (dx) => {
        st.m1 = clamp(Math.round((st.m1 + dx * 0.04) * 2) / 2, 1, 10);
        if (st.syncUI) st.syncUI();
      }, { radius: 22, color: PALETTE.blue, hint: `m₁: ${st.m1}kg` });
    },
    measure(st) {
      const mode = st.lawMode || 'second';
      const g = CONST.g;

      if (mode === 'first') {
        const v0 = st.v0 ?? 4;
        const muK = Math.max(0, st.muK ?? 0.25);
        const tNow = clamp(st.simT || 0, 0, 4);
        const vNow = Math.max(0, v0 - muK * g * tNow);
        const moving = vNow > 1e-6;
        const aNow = muK > 1e-6 && moving ? -muK * g : 0;
        const fNet = Math.abs(st.m1 * aNow);
        return {
          metrics: [
            { label: 'İlk Hız', value: fmt(v0, 2), unit: 'm/s' },
            { label: 'Anlık Hız', value: fmt(vNow, 2), unit: 'm/s' },
            { label: 'İvme', value: fmt(aNow, 2), unit: 'm/s²' },
            { label: 'Net Kuvvet', value: fmt(fNet, 2), unit: 'N' },
            { label: 'Durum', value: muK < 0.005 ? 'Sabit Hız (Eylemsizlik)' : (moving ? 'Yavaşlıyor' : 'Durdu'), unit: '' }
          ],
          headers: ['m₁ (kg)', 'v₀ (m/s)', 'μₖ', 'v (m/s)', 'a (m/s²)', '|F_net| (N)'],
          row: [fmt(st.m1, 1), fmt(v0, 2), fmt(muK, 2), fmt(vNow, 2), fmt(aNow, 2), fmt(fNet, 2)],
          plot: {
            title: 'Hız – Zaman Grafiği',
            xLabel: 't (s)',
            yLabel: 'Hız (m/s)',
            xMin: 0,
            xMax: 4,
            yMin: 0,
            yMax: 9,
            color: PALETTE.emerald,
            curveFn: (t) => Math.max(0, v0 - muK * g * t),
            point: { x: tNow, y: vNow }
          }
        };
      }

      if (mode === 'third') {
        const fPush = st.fPush ?? 25;
        const a1 = fPush / st.m1;
        const a2 = fPush / st.m2;
        const yMax = Math.max(15, Math.ceil((fPush / 0.5) * 1.1 / 10) * 10);
        return {
          metrics: [
            { label: 'Etki |F₁→₂|', value: fmt(fPush, 1), unit: 'N' },
            { label: 'Tepki |F₂→₁|', value: fmt(fPush, 1), unit: 'N' },
            { label: 'İvme |a₁|', value: fmt(a1, 2), unit: 'm/s²' },
            { label: 'İvme |a₂|', value: fmt(a2, 2), unit: 'm/s²' },
            { label: 'Oran (a₂ / a₁)', value: fmt(a2 / a1, 2), unit: '×' }
          ],
          headers: ['m₁ (kg)', 'm₂ (kg)', '|F₁→₂| (N)', '|F₂→₁| (N)', '|a₁| (m/s²)', '|a₂| (m/s²)'],
          row: [fmt(st.m1, 1), fmt(st.m2, 1), fmt(fPush, 1), fmt(fPush, 1), fmt(a1, 2), fmt(a2, 2)],
          plot: {
            title: 'Geri Tepme İvmesi – Kütle',
            xLabel: 'm (kg)',
            yLabel: 'İvme (m/s²)',
            xMin: 0.5,
            xMax: 10,
            yMin: 0,
            yMax,
            color: PALETTE.blue,
            curveFn: (m) => fPush / Math.max(0.5, m),
            point: { x: st.m1, y: a1 }
          }
        };
      }

      const muK = Math.min(st.muK, st.muS);
      const N = st.m1 * g;
      const fsMax = st.muS * N;

      const calcA = (m2Val) => {
        const res = solveDryFriction(m2Val * g, N, st.muS, muK, 0);
        return res.isSliding ? Math.max(0, res.fNet / (st.m1 + m2Val)) : 0;
      };

      return {
        metrics: [
          { label: 'İvme', value: fmt(st.a, 2), unit: 'm/s²' },
          { label: 'İp Gerilmesi', value: fmt(st.T, 2), unit: 'N' },
          { label: 'Sürtünme', value: fmt(st.fric, 2), unit: 'N' },
          { label: 'Statik Eşik', value: fmt(fsMax, 2), unit: 'N' },
          { label: 'Durum', value: st.finished ? 'Duruş sınırına ulaştı' : st.isSliding ? 'Hızlanıyor' : 'Statik Denge', unit: '' }
        ],
        headers: ['m₁ (kg)', 'm₂ (kg)', 'μₛ', 'μₖ', 'a (m/s²)', 'T (N)'],
        row: [fmt(st.m1, 1), fmt(st.m2, 1), fmt(st.muS, 2), fmt(muK, 2), fmt(st.a, 2), fmt(st.T, 2)],
        plot: {
          title: 'İvme – Asılı Kütle',
          xLabel: 'm₂ (kg)',
          yLabel: 'İvme (m/s²)',
          xMin: 0,
          xMax: 8,
          yMin: 0,
          yMax: 10,
          color: PALETTE.emerald,
          curveFn: calcA,
          point: st.finished ? null : { x: st.m2, y: st.a }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.1.5 — Eğik Düzlemde Dinamik ve Serbest Cisim Diyagramı
   * ========================================================================= */
  {
    code: 'FİZ.11.1.5',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: true,
    title: 'Serbest Cisim Diyagramı',
    skill: 'FBAB9 • Vektörel Analiz',
    outcome: 'Eğik düzlem üzerindeki cismin ağırlığını bileşenlerine ayırarak normal kuvvet, sürtünme ve ivmeyi analiz eder.',
    context: 'Rampa üzerindeki yük kasasının kayma eşiği ve serbest cisim diyagramı analizi.',
    steps: [
      'Tahmin Et: Eğik düzlem üzerindeki bloğa etkiyen yüzey normal kuvveti eğim açısı arttıkça sabit mi kalır, yoksa azalır mı?',
      'Gözle: Eğim açısı, kütle ve sürtünme katsayılarını değiştirerek ağırlık bileşenlerini, normal kuvveti ve kayma eşiğini izle.',
      'Açıkla: Ağırlığın paralel ve dik bileşenlerinin eğim açısıyla nasıl değiştiğini ve kaymanın hangi koşulda başladığını açıkla.'
    ],
    misconception: 'Eğik düzlemde tepki kuvveti her zaman ağırlığa eşit sanılır. Oysa normal kuvvet yüzeye dik bileşeni dengelediğinden eğim açısı arttıkça küçülür.',
    boundary: 'Hava direnci ihmal edilir; cisim dönmeden öteleme hareketi yapar.',
    legend: [
      { color: PALETTE.orange, label: 'Ağırlık' },
      { color: PALETTE.red, label: 'Paralel Bileşen ve f' },
      { color: PALETTE.blue, label: 'Normal ve Dik Bileşen' }
    ],
    controls: [
      { id: 'alpha', label: 'Eğim Açısı', min: 10, max: 60, step: 1, default: 30, unit: '°' },
      { id: 'm', label: 'Kütle', min: 1, max: 10, step: 0.5, default: 4, unit: 'kg' },
      { id: 'muS', label: 'Statik Sürtünme', min: 0, max: 0.9, step: 0.05, default: 0.45, unit: '' },
      { id: 'muK', label: 'Kinetik Sürtünme', min: 0, max: 0.8, step: 0.05, default: 0.30, unit: '' }
    ],
    presets: [
      { label: 'Sürtünmesiz Kayma', values: { alpha: 30, m: 4, muS: 0, muK: 0 } },
      { label: 'Statik Denge', values: { alpha: 20, m: 4, muS: 0.55, muK: 0.4 } },
      { label: 'Kayma Eşiği Üstü', values: { alpha: 35, m: 5, muS: 0.5, muK: 0.35 } }
    ],
    probe: {
      question: 'Sürtünmesiz bir eğik düzlemden serbest bırakılan cismin ivmesi aşağıdakilerden hangisine bağlı DEĞİLDİR?',
      options: [
        'Yüzeyin eğimine',
        'Eğik düzlemin eğim açısına',
        'Yer çekimi ivmesine',
        'Cismin kütlesine'
      ],
      correct: 3,
      explanation: 'Diğer ayarları sabit tutup yalnızca kütleyi değiştir. İvme ölçümlerini karşılaştır.'
    },
    init(st) {
      st.s = 0;
      st.v = 0;
      st.finished = false;
      this.update(st, 0);
    },
    onControlChange(st) {
      if (st.muK > st.muS) st.muK = st.muS;
      this.init(st);
    },
    update(st, dt) {
      if (st.finished) return;
      const g = CONST.g;
      const rad = deg2rad(st.alpha);
      const muK = Math.min(st.muK, st.muS);
      const gPar = st.m * g * Math.sin(rad);
      const N = st.m * g * Math.cos(rad);
      const res = solveDryFriction(gPar, N, st.muS, muK, st.v);

      st.isSliding = res.isSliding;
      st.fric = Math.abs(res.friction);

      if (!res.isSliding) {
        st.a = 0;
        st.v = 0;
      } else {
        st.a = res.fNet / st.m;
        st.v = Math.max(0, st.v + st.a * dt);
        st.s += st.v * dt;
      }

      if (st.s >= 4.2) {
        st.s = 4.2;
        st.v = 0;
        st.a = 0;
        st.fric = 0;
        st.isSliding = false;
        st.finished = true;
      }
    },
    render2D(lab, st) {
      // Balanced framing with generous bottom headroom so G vector never clips off-screen
      lab.setView(0, 1.35, 11.4, '', 7.4);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const rad = deg2rad(st.alpha);
      const rampLen = 7.4;
      const baseX = -3.5;
      const baseY = -0.6;
      const topX = baseX + rampLen * Math.cos(rad);
      const topY = baseY + rampLen * Math.sin(rad);

      // Photorealistic laboratory bench below ramp
      lab.drawLabBench(baseY, -8, 8, { thickness: 0.36, ticks: true });

      const pBase = lab.toScreen(baseX, baseY);
      const pTop = lab.toScreen(topX, topY);
      const liftX = baseX + (rampLen - 0.65) * Math.cos(rad);
      const liftTop = lab.toScreen(liftX, baseY + (rampLen - 0.65) * Math.sin(rad));
      const liftFoot = lab.toScreen(liftX, baseY);
      const baseEnd = lab.toScreen(baseX + rampLen + 0.18, baseY);

      ctx.save();
      const beamY = pBase.y + 4;
      ctx.fillStyle = '#27393e';
      ctx.beginPath();
      ctx.roundRect(pBase.x - 12, beamY - 1, baseEnd.x - pBase.x + 24, 12, 4);
      ctx.fill();
      ctx.strokeStyle = '#81a3a7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pBase.x - 4, beamY + 2);
      ctx.lineTo(baseEnd.x + 4, beamY + 2);
      ctx.stroke();

      // A rail-mounted screw jack leaves the force diagram unobstructed.
      const shaft = ctx.createLinearGradient(liftFoot.x - 5, 0, liftFoot.x + 5, 0);
      shaft.addColorStop(0, '#33484d');
      shaft.addColorStop(0.45, '#b4cbd0');
      shaft.addColorStop(1, '#597279');
      ctx.fillStyle = shaft;
      ctx.fillRect(liftFoot.x - 5, liftTop.y + 3, 10, beamY - liftTop.y - 3);
      ctx.strokeStyle = '#23363a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let y = liftTop.y + 10; y < beamY - 10; y += 5) {
        ctx.moveTo(liftFoot.x - 4, y + 2);
        ctx.lineTo(liftFoot.x + 4, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#4d8881';
      ctx.beginPath();
      ctx.roundRect(liftFoot.x - 12, beamY - 9, 24, 14, 3);
      ctx.roundRect(liftFoot.x - 9, liftTop.y - 4, 18, 10, 3);
      ctx.fill();
      ctx.strokeStyle = '#b87d43';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(liftFoot.x + 7, beamY - 3);
      ctx.lineTo(liftFoot.x + 19, beamY - 3);
      ctx.lineTo(liftFoot.x + 19, beamY - 10);
      ctx.stroke();
      ctx.fillStyle = '#e6b079';
      ctx.beginPath();
      ctx.arc(liftFoot.x + 19, beamY - 11, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Extruded brushed aluminum inclined track rail
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pBase.x, pBase.y);
      ctx.lineTo(pTop.x, pTop.y);
      ctx.stroke();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pBase.x, pBase.y - 1.5);
      ctx.lineTo(pTop.x, pTop.y - 1.5);
      ctx.stroke();

      // Friction surface indicator texture when μ_s > 0
      if (st.muS > 0.01) {
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(pBase.x, pBase.y - 3);
        ctx.lineTo(pTop.x, pTop.y - 3);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Brass hinge pivot joint at bottom-left corner
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(pBase.x, pBase.y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(pBase.x - 1.5, pBase.y - 1.5, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Crisp graduated brass protractor angle arc alpha at bottom-left corner
      drawProtractorArc(lab, baseX, baseY, 1.55, 0, rad, 'α', PALETTE.amber);

      // Block position along ramp (starts near top, slides down toward base)
      const distFromTop = 1.5 + st.s;
      const uX = Math.cos(rad); // along ramp upward
      const uY = Math.sin(rad);
      const nX = -Math.sin(rad); // perpendicular outward
      const nY = Math.cos(rad);

      const blockW = 1.15;
      const blockH = 0.72;
      const cx = topX - distFromTop * uX + nX * (blockH * 0.5);
      const cy = topY - distFromTop * uY + nY * (blockH * 0.5);
      const stopFromBase = rampLen - 1.5 - 4.2 - blockW * 0.5 - 0.12;
      lab.drawBlock(baseX + stopFromBase * uX + nX * 0.26, baseY + stopFromBase * uY + nY * 0.26, 0.24, 0.52, {
        angleRad: rad,
        color: '#64748b'
      });

      lab.drawBlock(cx, cy, blockW, blockH, {
        angleRad: rad,
        color: '#2563eb',
        label: 'm'
      });

      // Force vectors with clean scale so downward G is fully visible
      const g = CONST.g;
      const G = st.m * g;
      const Gpar = G * Math.sin(rad);
      const Gperp = G * Math.cos(rad);
      const vecLenG = clamp(1.3 + st.m * 0.12, 1.4, 2.35);
      const scale = vecLenG / G;

      // Dashed decomposition lines from G tip to G_par and G_perp tips
      const gTip = lab.toScreen(cx, cy - G * scale);
      const parTip = lab.toScreen(cx - Gpar * scale * uX, cy - Gpar * scale * uY);
      const perpTip = lab.toScreen(cx - Gperp * scale * nX, cy - Gperp * scale * nY);
      ctx.save();
      ctx.strokeStyle = c.textMuted;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(parTip.x, parTip.y);
      ctx.lineTo(gTip.x, gTip.y);
      ctx.lineTo(perpTip.x, perpTip.y);
      ctx.stroke();
      ctx.restore();

      // G (downward), G_par (down slope), G_perp (into slope), N (out of slope), f (up slope)
      lab.drawVector(cx, cy, 0, -G * scale, { color: PALETTE.orange, label: 'G' });
      lab.drawVector(cx, cy, -Gpar * scale * uX, -Gpar * scale * uY, { color: PALETTE.red, label: 'G_∥' });
      lab.drawVector(cx, cy, -Gperp * scale * nX, -Gperp * scale * nY, { color: PALETTE.cyan, label: 'G_⊥' });
      lab.drawVector(cx, cy, Gperp * scale * nX, Gperp * scale * nY, { color: PALETTE.blue, label: 'N' });

      if (st.fric > 0.05) {
        // Place friction vector directly along block-ramp contact face for physical accuracy & zero label crowding
        const fx0 = cx - nX * (blockH * 0.46);
        const fy0 = cy - nY * (blockH * 0.46);
        lab.drawVector(fx0, fy0, st.fric * scale * uX, st.fric * scale * uY, {
          color: PALETTE.violet,
          label: st.isSliding ? 'f_k' : 'f_s'
        });
      }
      if (st.finished) {
        lab.drawVector(cx, cy, Gpar * scale * uX, Gpar * scale * uY, { color: PALETTE.emerald, label: 'F_durdurucu' });
      }

      // Compact analog accelerometer dial in upper-left open area
      lab.drawAnalogGauge(-4.7, 3.2, 0.85, st.a, 10, 'a', 'm/s²', PALETTE.orange, false);

      // Direct drag handle near top of ramp to adjust incline angle alpha
      lab.registerHandle('ramp_angle', topX, topY, (wx, wy) => {
        const ang = rad2deg(Math.atan2(wy - baseY, Math.max(1.0, wx - baseX)));
        st.alpha = Math.round(clamp(ang, 10, 60));
        this.onControlChange(st);
        if (st.syncUI) st.syncUI();
      }, { radius: 16, color: PALETTE.amber, hint: 'Eğim Açısı (α)' });
    },
    measure(st) {
      const g = CONST.g;
      const rad = deg2rad(st.alpha);
      const muK = Math.min(st.muK, st.muS);
      const G = st.m * g;
      const Gpar = G * Math.sin(rad);
      const N = G * Math.cos(rad);
      const critDeg = rad2deg(Math.atan(st.muS));

      const calcA = (degVal) => {
        const r = deg2rad(degVal);
        const res = solveDryFriction(st.m * g * Math.sin(r), st.m * g * Math.cos(r), st.muS, muK, 0);
        return res.isSliding ? Math.max(0, res.fNet / st.m) : 0;
      };

      return {
        metrics: [
          { label: 'Paralel Bileşen', value: fmt(Gpar, 2), unit: 'N' },
          { label: 'Normal Kuvvet', value: fmt(N, 2), unit: 'N' },
          { label: 'Sürtünme', value: fmt(st.fric, 2), unit: 'N' },
          { label: 'İvme', value: fmt(st.a, 2), unit: 'm/s²' },
          { label: 'Kayma Açısı', value: fmt(critDeg, 1), unit: '°' },
          { label: 'Durum', value: st.finished ? 'Durdurucuya ulaştı' : st.isSliding ? 'Kayıyor' : 'Statik denge', unit: '' },
          { label: 'Durdurucu Kuvveti', value: fmt(st.finished ? Gpar : 0, 2), unit: 'N' }
        ],
        headers: ['α (°)', 'm (kg)', 'G_∥ (N)', 'N (N)', 'f (N)', 'a (m/s²)'],
        row: [fmt(st.alpha, 0), fmt(st.m, 1), fmt(Gpar, 2), fmt(N, 2), fmt(st.fric, 2), fmt(st.a, 2)],
        plot: {
          title: 'İvme – Eğim Açısı',
          xLabel: 'α (°)',
          yLabel: 'İvme (m/s²)',
          xMin: 0,
          xMax: 60,
          yMin: 0,
          yMax: 9,
          color: PALETTE.orange,
          curveFn: calcA,
          point: st.finished ? null : { x: st.alpha, y: st.a }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([-4.25, 5.6, 8.6], [-0.25, 2.1, 0]);
      vp.makeStudioBench(7.6, 3.0, 0);
      const ironMat = pbrMat(vp, 'castIron');
      const darkMat = pbrMat(vp, 'darkSteel');
      const steelMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');
      const walnutMat = pbrMat(vp, 'walnut');
      const root = new THREE.Group();
      vp.simRoot.add(root);

      // Twin T-slot rails form a low, open base for the hinge and jack.
      addContactAO(vp, root, 0, 0.004, 0, 7.05, 2.78);
      const beamGeo = vp.track(new THREE.BoxGeometry(6.66, 0.095, 0.24));
      const stripGeo = vp.track(new THREE.BoxGeometry(6.52, 0.012, 0.032));
      const footGeo = vp.track(new THREE.CylinderGeometry(0.105, 0.13, 0.023, 18));
      for (const z of [-0.64, 0.64]) {
        const beam = new THREE.Mesh(beamGeo, ironMat);
        beam.position.set(0, 0.061, z);
        beam.castShadow = true;
        beam.receiveShadow = true;
        const strip = new THREE.Mesh(stripGeo, steelMat);
        strip.position.set(0, 0.109, z);
        root.add(beam, strip);
        for (const x of [-3.08, 3.08]) {
          const foot = new THREE.Mesh(footGeo, brassMat);
          foot.position.set(x, 0.014, z);
          root.add(foot);
        }
      }
      const braceGeo = vp.track(new THREE.BoxGeometry(0.38, 0.066, 2.17));
      for (const x of [-2.95, 2.98]) {
        const brace = new THREE.Mesh(braceGeo, darkMat);
        brace.position.set(x, 0.047, 0);
        brace.castShadow = true;
        root.add(brace);
      }

      // Pillow-block hinge knuckles + heavy brass axle + vertical brass elevation protractor arc
      const knuckleGeo = vp.track(new THREE.BoxGeometry(0.28, 0.24, 0.18));
      for (const kz of [-1.02, 0, 1.02]) {
        const kn = new THREE.Mesh(knuckleGeo, ironMat);
        kn.position.set(-2.95, 0.17, kz);
        kn.castShadow = true;
        kn.receiveShadow = true;
        root.add(kn);
      }
      const hinge = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.095, 0.095, 2.38, 22)), brassMat);
      hinge.rotation.x = Math.PI / 2;
      hinge.position.set(-2.95, 0.17, 0);
      hinge.castShadow = true;
      root.add(hinge);

      const arcR = 1.48;
      const protArc = new THREE.Mesh(vp.track(new THREE.TorusGeometry(arcR, 0.026, 10, 36, deg2rad(65))), brassMat);
      protArc.position.set(-2.95, 0.14, 1.17);
      protArc.castShadow = true;
      root.add(protArc);
      const tickGeo = vp.track(new THREE.BoxGeometry(0.11, 0.024, 0.038));
      for (const deg of [15, 30, 45, 60]) {
        const r = deg2rad(deg);
        const tk = new THREE.Mesh(tickGeo, steelMat);
        tk.position.set(-2.95 + Math.cos(r) * arcR, 0.14 + Math.sin(r) * arcR, 1.17);
        tk.rotation.z = r;
        root.add(tk);
      }

      // Sliding screw jack carriage riding the base rails
      const jackSaddle = new THREE.Group();
      addContactAO(vp, jackSaddle, 0, 0.006, 0, 0.72, 1.92);
      const saddleBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.11, 1.66)), ironMat);
      saddleBody.position.y = 0.06;
      saddleBody.castShadow = true;
      saddleBody.receiveShadow = true;
      const crankKnob = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 16)), brassMat);
      crankKnob.rotation.x = Math.PI / 2;
      crankKnob.position.set(0, 0.07, 0.89);
      jackSaddle.add(saddleBody, crankKnob);
      jackSaddle.position.set(1.5, 0.098, 0);
      root.add(jackSaddle);

      const jackPillar = new THREE.Group();
      const spindle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.092, 0.092, 1, 24)), steelMat);
      spindle.castShadow = true;
      jackPillar.add(spindle);
      const threadCurve = new THREE.CatmullRomCurve3(Array.from({ length: 121 }, (_, index) => {
        const fraction = index / 120;
        const turn = 12 * Math.PI * fraction;
        return new THREE.Vector3(0.093 * Math.cos(turn), fraction - 0.5, 0.093 * Math.sin(turn));
      }));
      const thread = new THREE.Mesh(vp.track(new THREE.TubeGeometry(threadCurve, 120, 0.011, 6)), darkMat);
      jackPillar.add(thread);
      const jackYoke = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.056, 0.056, 1.72, 16)), brassMat);
      jackYoke.rotation.x = Math.PI / 2;
      jackYoke.castShadow = true;
      root.add(jackPillar, jackYoke);

      // Walnut incline deck with aluminum side edge rails, meter inlay strip & angle needle
      const rampGroup = new THREE.Group();
      const rampDeck = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.2, 0.16, 2.2)), walnutMat);
      rampDeck.position.x = 3.1;
      rampDeck.castShadow = true;
      rampDeck.receiveShadow = true;
      const edgeGeo = vp.track(new THREE.BoxGeometry(6.24, 0.18, 0.055));
      const edgeF = new THREE.Mesh(edgeGeo, steelMat); edgeF.position.set(3.1, 0.005, 1.11);
      const edgeB = new THREE.Mesh(edgeGeo, steelMat); edgeB.position.set(3.1, 0.005, -1.11);
      edgeF.castShadow = true; edgeB.castShadow = true;
      const rampRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.01, 0.13)), pbrMat(vp, 'ruler'));
      rampRuler.position.set(3.1, 0.086, 0.90);
      rampRuler.receiveShadow = true;
      const frictionMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88, metalness: 0.05 }));
      const frictionPad = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.5, 0.008, 1.16)), frictionMat);
      frictionPad.position.set(3.15, 0.084, 0);
      frictionPad.receiveShadow = true;
      const pointerClamp = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.09, 0.11)), brassMat);
      pointerClamp.position.set(arcR, 0, 1.17);
      rampGroup.add(rampDeck, edgeF, edgeB, rampRuler, frictionPad, pointerClamp);
      rampGroup.position.set(-2.95, 0.14, 0);

      // Calibrated anodized sapphire sliding block with wear skid plate, top brass eyelet & contact shadow
      const box = new THREE.Group();
      const blkMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.24, metalness: 0.30 }));
      const blkAO = addContactAO(vp, box, 0, -0.268, 0, 1.18, 1.16);
      if (blkAO) blkAO.material = vp.track(blkAO.material.clone());
      const skid = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.89, 0.055, 0.89)), steelMat);
      skid.position.y = -0.245;
      skid.castShadow = true;
      skid.receiveShadow = true;
      const blkBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.85, 0.46, 0.85)), blkMat);
      blkBody.position.y = 0.01;
      blkBody.castShadow = true;
      blkBody.receiveShadow = true;
      const blkCap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.79, 0.045, 0.79)), darkMat);
      blkCap.position.y = 0.258;
      const eyeRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.085, 0.022, 10, 22)), brassMat);
      eyeRing.position.y = 0.34;
      eyeRing.castShadow = true;
      const badge = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.18, 0.025)), brassMat);
      badge.position.set(0, 0.02, 0.43);
      box.add(skid, blkBody, blkCap, eyeRing, badge);
      const screwGeo = vp.track(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 6));
      for (const bx of [-0.31, 0.31]) {
        for (const bz of [-0.31, 0.31]) {
          const scw = new THREE.Mesh(screwGeo, brassMat);
          scw.position.set(bx, 0.286, bz);
          box.add(scw);
        }
      }

      // Dual-damper cushioned end bumper stop with brass strike plate & mounting bolts
      const stop = new THREE.Group();
      const stopBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 0.44, 1.32)), darkMat);
      stopBody.castShadow = true;
      stopBody.receiveShadow = true;
      const stopFoot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.44, 0.055, 1.44)), ironMat);
      stopFoot.position.set(-0.08, -0.195, 0);
      const stopFace = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.032, 0.37, 0.96)), brassMat);
      stopFace.position.set(0.145, 0.01, 0);
      stopFace.castShadow = true;
      for (const dz of [-0.32, 0.32]) {
        const rod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 12)), steelMat);
        rod.rotation.z = Math.PI / 2;
        rod.position.set(0.11, 0.01, dz);
        stop.add(rod);
      }
      stop.add(stopBody, stopFoot, stopFace);
      stop.position.set(5.2 - 4.2 * 0.6 - 0.85 / 2 - 0.22 / 2, 0.30, 0);
      rampGroup.add(box, stop);

      const gArrow = vp.makeArrow3D(0xc3530c, 0.041, { overlay: true });
      const nArrow = vp.makeArrow3D(0x144bd0, 0.041, { overlay: true });
      const fArrow = vp.makeArrow3D(0x9427ae, 0.037, { overlay: true });
      const stopArrow = vp.makeArrow3D(0x057758, 0.037, { overlay: true });
      root.add(rampGroup);
      const _simPtLight = new THREE.PointLight(0xfff7ed, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      root.add(_simPtLight);
      return { rampGroup, jackPillar, jackSaddle, jackYoke, box, gArrow, nArrow, fArrow, stopArrow };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.rampGroup) return;
      const rad = (st.alpha * Math.PI) / 180;
      ctx.rampGroup.rotation.z = rad;
      const jackX = -2.95 + 5.65 * Math.cos(rad);
      const jackTop = 0.14 + 5.65 * Math.sin(rad);
      if (ctx.jackSaddle) {
        ctx.jackSaddle.position.set(jackX, 0.098, 0);
      }
      if (ctx.jackPillar) {
        const jH = Math.max(0.08, jackTop - 0.16);
        ctx.jackPillar.scale.y = jH;
        ctx.jackPillar.position.set(jackX, 0.16 + jH * 0.5, 0);
      }
      if (ctx.jackYoke) {
        ctx.jackYoke.position.set(jackX, Math.max(0.20, jackTop - 0.08), 0);
      }
      const localX = clamp(5.2 - (st.s || 0) * 0.6, 0.8, 5.4);
      ctx.box.position.set(localX, 0.36, 0);
      const bx = -2.95 + localX * Math.cos(rad) - 0.36 * Math.sin(rad);
      const by = 0.14 + localX * Math.sin(rad) + 0.36 * Math.cos(rad);
      const G = st.m * CONST.g;
      const N = G * Math.cos(rad);
      const fScale = 0.025;
      const origin = [bx, by, 0.48];
      ctx.gArrow.set(origin, [0, -G * fScale, 0]);
      ctx.nArrow.set(origin, [-N * fScale * Math.sin(rad), N * fScale * Math.cos(rad), 0]);
      if ((st.fric || 0) > 0.05) {
        ctx.fArrow.set(origin, [st.fric * fScale * Math.cos(rad), st.fric * fScale * Math.sin(rad), 0]);
      } else {
        ctx.fArrow.set(origin, [0, 0, 0]);
      }
      const stopForce = st.finished ? G * Math.sin(rad) * fScale : 0;
      if (ctx.stopArrow) ctx.stopArrow.set(origin, [stopForce * Math.cos(rad), stopForce * Math.sin(rad), 0]);
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.1.9 — Düzgün Çembersel Hareket, Merkezcil İvme ve İp Kopması
   * ========================================================================= */
  {
    code: 'FİZ.11.1.9',
    photogateX: s => s.x,
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: true,
    title: 'Düzgün Çembersel Hareket ve Analoji',
    relatedCodes: ['FİZ.11.1.10'],
    skill: 'KB2.16.3 • Analojik Akıl Yürütme',
    outcome: 'Düzgün çembersel hareket yapan farklı cisimlerin yörüngeleri ve hız vektörleri arasındaki ortak özellikleri gözlemleyerek analojik çıkarım yapar.',
    context: 'Dönme dolap kabini, saat yelkovanı, rüzgâr türbini kanadı ve Dünya çevresindeki uydu örneklerinin karşılaştırılması ile yatay döner tabla ip kopması deneyi.',
    steps: [
      'Tahmin Et: Dönme dolap, saat yelkovanı ve uydu gibi çembersel hareket eden cisimlerin hız vektörü sabit mi kalır? İp koptuğunda cisim merkezden dışa mı yoksa teğet mi gider?',
      'Gözle: 1. ekranda 4 örneğin yörünge ve eşit zamanlı izlerini incele; yarıçap ile hız vektörü arasındaki açıyı ve 2. ekranda ipi kopararak çıkış doğrultusunu kaydet.',
      'Açıkla: Sürat sabit kalsa bile hız vektörünün neden sürekli değiştiğini ve ip koptuğunda cismin neden teğet doğrultuda düz gittiğini Newton’ın eylemsizlik ilkesiyle açıkla.'
    ],
    misconception: 'Düzgün çembersel harekette sürat sabit olduğu için hızın da sabit olduğu ve ip koptuğunda cismin merkezden dışa (radyal) fırlayacağı sanılır. Oysa hız vektörünün yönü sürekli değişir ve ip koptuğunda cisim koptuğu noktadan teğet doğrultuda düz gider.',
    boundary: 'Analoji ekranında tüm örnekler ideal düzgün çembersel yörüngede modellenir; ip kopması ekranında yatay düzlem sürtünmesiz kabul edilir.',
    legend: [
      { color: PALETTE.emerald, label: 'Çizgisel Hız' },
      { color: PALETTE.cyan, label: 'Çembersel Yörünge' },
      { color: PALETTE.red, label: 'Merkezcil Kuvvet' },
      { color: PALETTE.orange, label: 'Merkezcil İvme' }
    ],
    screens: [
      { id: 'analogy', label: '1. Analoji ve Yörünge' },
      { id: 'cut', label: '2. İp Kopması · Teğet Kanıtı' }
    ],
    controls: [
      {
        id: 'example',
        label: 'Günlük Yaşam Örneği',
        screen: 'analogy',
        type: 'select',
        default: 'compare',
        options: [
          { value: 'compare', label: '4 Örneği Karşılaştır' },
          { value: 'ferris', label: 'Dönme Dolap Kabini' },
          { value: 'clock', label: 'Saat Yelkovanı Ucu' },
          { value: 'turbine', label: 'Rüzgâr Türbini Kanadı' },
          { value: 'satellite', label: 'Dünya Çevresinde Uydu' }
        ]
      },
      {
        id: 'showStrobe',
        label: 'Stroboskop İzleri',
        screen: 'analogy',
        type: 'select',
        default: 1,
        options: [
          { value: 1, label: 'Açık (Eşit Zaman)' },
          { value: 0, label: 'Kapalı' }
        ]
      },
      { id: 'r', label: 'Yarıçap', min: 1.0, max: 3.6, step: 0.1, default: 2.4, unit: 'm' },
      { id: 'omega', label: 'Açısal Hız', min: 0.5, max: 4.5, step: 0.25, default: 2.0, unit: 'rad/s' },
      { id: 'm', label: 'Kütle', screen: 'cut', min: 0.5, max: 5.0, step: 0.5, default: 1.5, unit: 'kg' },
      {
        id: 'cut',
        label: 'İp Durumu',
        screen: 'cut',
        type: 'select',
        default: 0,
        options: [
          { value: 0, label: 'İp Sağlam' },
          { value: 1, label: 'İpi Kes (Teğet)' }
        ]
      }
    ],
    presets: [
      { label: '4 Örnek Analoji', targetScreen: 'analogy', values: { example: 'compare', showStrobe: 1, r: 2.4, omega: 1.5, cut: 0 } },
      { label: 'Dönme Dolap', targetScreen: 'analogy', values: { example: 'ferris', showStrobe: 1, r: 2.6, omega: 1.25, cut: 0 } },
      { label: 'Rüzgâr Türbini', targetScreen: 'analogy', values: { example: 'turbine', showStrobe: 1, r: 2.8, omega: 2.25, cut: 0 } },
      { label: 'Uydu Yörüngesi', targetScreen: 'analogy', values: { example: 'satellite', showStrobe: 1, r: 2.4, omega: 2.0, cut: 0 } },
      { label: 'İpi Kes (Teğet)', targetScreen: 'cut', values: { r: 2.4, omega: 2.25, m: 1.5, cut: 1 } }
    ],
    probe: {
      question: 'Yatay sürtünmesiz düzlemde ipin ucunda düzgün çembersel hareket yapan cismin ipi bir anda koparsa, cisim nasıl bir yörünge izler?',
      options: [
        'Spiral çizerek yavaşça durur.',
        'Çembersel hareketine daha büyük yarıçapla devam eder.',
        'Merkezden dışarıya doğru radyal doğrultuda fırlar.',
        'Koptuğu noktadaki hız vektörü yönünde (çembere teğet) sabit hızla düz gider.'
      ],
      correct: 3,
      explanation: 'İp koptuğunda cisim üzerindeki yatay net kuvvet sıfır olur. Newton\'un I. Yasası gereği cisim o andaki teğetsel hızıyla doğrusal hareketine devam eder.'
    },
    init(st) {
      st.angle = 0.6;
      st.x = st.r * Math.cos(st.angle);
      st.y = st.r * Math.sin(st.angle);
      st.vx = -st.r * st.omega * Math.sin(st.angle);
      st.vy = st.r * st.omega * Math.cos(st.angle);
      st.trail = [];
      st.strobeDots = [];
      st.strobeAcc = 0;
      st.wasCut = false;
      st.finished = false;
    },
    onControlChange(st, id) {
      st.finished = false;
      if (id === 'activeScreen') {
        if (st.activeScreen === 'analogy') {
          st.cut = 0;
          st.wasCut = false;
          st.trail = [];
        }
        st.strobeDots = [];
        st.strobeAcc = 0;
      }
      if (id === 'example' || id === 'showStrobe') {
        st.strobeDots = [];
        st.strobeAcc = 0;
      }
      if (id === 'cut' || id === 'preset') {
        if (Number(st.cut) === 1 && !st.wasCut) {
          st.wasCut = true;
          st.x = st.r * Math.cos(st.angle);
          st.y = st.r * Math.sin(st.angle);
          st.vx = -st.r * st.omega * Math.sin(st.angle);
          st.vy = st.r * st.omega * Math.cos(st.angle);
          st.trail = [{ x: st.x, y: st.y }];
        } else if (Number(st.cut) === 0) {
          st.wasCut = false;
          st.trail = [];
        }
      }
      if (Number(st.cut) === 0) {
        st.x = st.r * Math.cos(st.angle);
        st.y = st.r * Math.sin(st.angle);
        st.vx = -st.r * st.omega * Math.sin(st.angle);
        st.vy = st.r * st.omega * Math.cos(st.angle);
      }
    },
    update(st, dt) {
      const isCutMode = st.activeScreen === 'cut' || Number(st.cut) === 1;
      if (!isCutMode || Number(st.cut) === 0) {
        st.wasCut = false;
        st.angle += st.omega * dt;
        st.x = st.r * Math.cos(st.angle);
        st.y = st.r * Math.sin(st.angle);
        st.vx = -st.r * st.omega * Math.sin(st.angle);
        st.vy = st.r * st.omega * Math.cos(st.angle);
        if (!isCutMode && Number(st.showStrobe ?? 1) === 1) {
          if (!Array.isArray(st.strobeDots)) st.strobeDots = [];
          const interval = clamp((2 * Math.PI / Math.max(0.5, st.omega)) / 12, 0.14, 0.45);
          st.strobeAcc = (st.strobeAcc || 0) + dt;
          if (st.strobeAcc >= interval) {
            st.strobeAcc -= interval;
            st.strobeDots.push(st.angle);
            if (st.strobeDots.length > 12) st.strobeDots.shift();
          }
        }
      } else {
        if (!st.wasCut) {
          st.wasCut = true;
          st.trail = [{ x: st.x, y: st.y }];
        }
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        st.trail.push({ x: st.x, y: st.y });
        if (st.trail.length > 90) st.trail.shift();

        // Stop cleanly once puck exits arena
        if (Math.hypot(st.x, st.y) > 7.5) {
          st.finished = true;
        }
      }
    },
    render2D(lab, st) {
      const portrait = lab.width - lab.insets.left - lab.insets.right < 560;
      const isCutMode = st.activeScreen === 'cut' || Number(st.cut) === 1;

      if (!isCutMode) {
        // Screen 1: MEB TYMM FİZ.11.1.9 — Stüdyo Kalitesinde Analojik Akıl Yürütme (4 Günlük Yaşam Örneği)
        const ctx = lab.ctx;
        const example = st.example || 'compare';
        const showStrobe = Number(st.showStrobe ?? 1) === 1;

        const drawSceneBackdrop = (kind, bx, by, bw, bh) => {
          ctx.save();
          if (kind === 'satellite') {
            const sp = ctx.createRadialGradient(bx + bw * 0.5, by + bh * 0.5, bw * 0.08, bx + bw * 0.5, by + bh * 0.5, Math.max(bw, bh) * 0.78);
            sp.addColorStop(0, '#0f2342');
            sp.addColorStop(0.55, '#071124');
            sp.addColorStop(1, '#030712');
            ctx.fillStyle = sp;
            ctx.fillRect(bx, by, bw, bh);
            for (let i = 0; i < 42; i++) {
              const sx = bx + (((i * 73.13 + 19.7) % 100) / 100) * bw;
              const sy = by + (((i * 41.87 + 11.3) % 100) / 100) * bh;
              const sr = i % 7 === 0 ? 1.55 : (i % 3 === 0 ? 1.05 : 0.7);
              const al = i % 5 === 0 ? 0.85 : 0.45;
              ctx.fillStyle = i % 9 === 0 ? `rgba(186,230,253,${al})` : `rgba(248,250,252,${al})`;
              ctx.beginPath();
              ctx.arc(sx, sy, sr, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (kind === 'clock') {
            const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
            if (lab.isDark) {
              bg.addColorStop(0, '#1e2430');
              bg.addColorStop(1, '#11161f');
            } else {
              bg.addColorStop(0, '#ece8df');
              bg.addColorStop(1, '#d6cfc2');
            }
            ctx.fillStyle = bg;
            ctx.fillRect(bx, by, bw, bh);
            ctx.strokeStyle = lab.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(bx, by + bh * 0.78);
            ctx.lineTo(bx + bw, by + bh * 0.78);
            ctx.stroke();
          } else if (kind === 'ferris') {
            studioArt.landscape(ctx, bx, by, bw, bh * 0.88, true, 0.34);
            const gnd = ctx.createLinearGradient(bx, by + bh * 0.84, bx, by + bh);
            gnd.addColorStop(0, '#1e293b');
            gnd.addColorStop(1, '#0f172a');
            ctx.fillStyle = gnd;
            ctx.fillRect(bx, by + bh * 0.84, bw, bh * 0.16);
          } else {
            studioArt.landscape(ctx, bx, by, bw, bh * 0.86, lab.isDark, 0.48);
            studioArt.surface(ctx, 'grass', bx, by + bh * 0.84, bw, bh * 0.16, 0.72);
          }
          ctx.restore();
        };

        const drawExampleScene = (kind, cx, cy, radPx, ang, dirSign, vLenPx, compact) => {
          const rx = Math.cos(ang);
          const ry = Math.sin(ang);
          const px = cx + rx * radPx;
          const py = cy - ry * radPx;
          const tx = -dirSign * ry;
          const ty = -dirSign * rx;

          ctx.save();

          if (kind === 'ferris') {
            const legSpan = radPx * 0.62;
            const baseY = cy + radPx * 1.24;
            ctx.save();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = compact ? 5.2 : 8.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx - legSpan, baseY);
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + legSpan, baseY);
            ctx.stroke();
            const legGrad = ctx.createLinearGradient(cx - legSpan, cy, cx + legSpan, baseY);
            legGrad.addColorStop(0, '#94a3b8');
            legGrad.addColorStop(0.5, '#e2e8f0');
            legGrad.addColorStop(1, '#64748b');
            ctx.strokeStyle = legGrad;
            ctx.lineWidth = compact ? 3.0 : 4.8;
            ctx.stroke();
            studioArt.metal(ctx, cx - legSpan * 0.56, cy + radPx * 0.68, legSpan * 1.12, compact ? 3.5 : 5.5);
            studioArt.metal(ctx, cx - legSpan * 1.18, baseY - (compact ? 4 : 6), legSpan * 2.36, compact ? 7 : 11);
            ctx.restore();

            ctx.save();
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = compact ? 2.2 : 3.2;
            ctx.beginPath();
            ctx.arc(cx, cy, radPx, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
            ctx.lineWidth = compact ? 1.3 : 1.9;
            ctx.beginPath();
            ctx.arc(cx, cy, radPx * 0.84, 0, Math.PI * 2);
            ctx.stroke();

            for (let i = 0; i < 16; i++) {
              const a = ang + (i * Math.PI) / 8;
              const ox = cx + Math.cos(a) * radPx;
              const oy = cy - Math.sin(a) * radPx;
              ctx.strokeStyle = i % 2 === 0 ? 'rgba(226,232,240,0.68)' : 'rgba(148,163,184,0.34)';
              ctx.lineWidth = i % 2 === 0 ? (compact ? 1.3 : 1.9) : 0.9;
              ctx.beginPath();
              ctx.moveTo(cx, cy);
              ctx.lineTo(ox, oy);
              ctx.stroke();
              ctx.fillStyle = '#fde68a';
              ctx.beginPath();
              ctx.arc(cx + Math.cos(a) * radPx * 0.92, cy - Math.sin(a) * radPx * 0.92, compact ? 1.3 : 2.0, 0, Math.PI * 2);
              ctx.fill();
            }

            const cabW = compact ? 14 : 24;
            const cabH = compact ? 11 : 18;
            for (let i = 0; i < 8; i++) {
              const a = ang + (i * Math.PI) / 4;
              const gx = cx + Math.cos(a) * radPx;
              const gy = cy - Math.sin(a) * radPx;
              ctx.strokeStyle = '#cbd5e1';
              ctx.lineWidth = compact ? 1.2 : 1.8;
              ctx.beginPath();
              ctx.moveTo(gx, gy);
              ctx.lineTo(gx, gy + (compact ? 3.5 : 6));
              ctx.stroke();
              if (i === 0) {
                const halo = ctx.createRadialGradient(gx, gy + cabH * 0.55, 2, gx, gy + cabH * 0.55, cabW * 1.15);
                halo.addColorStop(0, 'rgba(16, 185, 129, 0.55)');
                halo.addColorStop(1, 'rgba(16, 185, 129, 0)');
                ctx.fillStyle = halo;
                ctx.beginPath();
                ctx.arc(gx, gy + cabH * 0.55, cabW * 1.15, 0, Math.PI * 2);
                ctx.fill();
              }
              studioArt.cabin(ctx, gx, gy + (compact ? 2.5 : 4), cabW, cabH);
            }
            studioArt.collar(ctx, cx, cy, compact ? 8 : 13, 12, true);
            studioArt.dome(ctx, cx, cy, compact ? 4.8 : 8, '#d99b38');
            ctx.restore();
          } else if (kind === 'clock') {
            const dialR = radPx * 1.14;
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.42)';
            ctx.shadowBlur = compact ? 10 : 20;
            ctx.shadowOffsetY = compact ? 4 : 8;
            ctx.fillStyle = lab.isDark ? '#0f172a' : '#f8f6f0';
            ctx.beginPath();
            ctx.arc(cx, cy, dialR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            const dGrad = ctx.createRadialGradient(cx - dialR * 0.3, cy - dialR * 0.35, dialR * 0.08, cx, cy, dialR);
            if (lab.isDark) {
              dGrad.addColorStop(0, '#273549');
              dGrad.addColorStop(0.75, '#131d2e');
              dGrad.addColorStop(1, '#090e17');
            } else {
              dGrad.addColorStop(0, '#ffffff');
              dGrad.addColorStop(0.72, '#f3efe6');
              dGrad.addColorStop(1, '#ddd4c4');
            }
            ctx.fillStyle = dGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, dialR, 0, Math.PI * 2);
            ctx.fill();

            studioArt.collar(ctx, cx, cy, dialR * 1.03, 24, true);

            for (let i = 0; i < 60; i++) {
              const a = (i * Math.PI) / 30;
              const isHr = i % 5 === 0;
              const isQtr = i % 15 === 0;
              const rIn = dialR * (isQtr ? 0.80 : (isHr ? 0.84 : 0.90));
              const rOut = dialR * 0.94;
              ctx.strokeStyle = isHr
                ? (lab.isDark ? '#e2e8f0' : '#1e293b')
                : (lab.isDark ? 'rgba(148,163,184,0.45)' : 'rgba(51,65,85,0.42)');
              ctx.lineWidth = isQtr ? (compact ? 2.2 : 3.4) : (isHr ? (compact ? 1.5 : 2.3) : 0.8);
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(a) * rIn, cy - Math.sin(a) * rIn);
              ctx.lineTo(cx + Math.cos(a) * rOut, cy - Math.sin(a) * rOut);
              ctx.stroke();
            }
            ctx.fillStyle = lab.isDark ? '#cbd5e1' : '#334155';
            ctx.font = compact ? '700 9px Georgia, serif' : '700 14px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const numR = dialR * 0.69;
            ctx.fillText('12', cx, cy - numR);
            ctx.fillText('3', cx + numR, cy);
            ctx.fillText('6', cx, cy + numR);
            ctx.fillText('9', cx - numR, cy);
            ctx.textBaseline = 'alphabetic';

            const hAng = ang * 0.083 + 1.1;
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.35)';
            ctx.shadowBlur = 4;
            ctx.shadowOffsetY = 2;
            ctx.strokeStyle = lab.isDark ? '#94a3b8' : '#334155';
            ctx.lineWidth = compact ? 3.4 : 5.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx - Math.cos(hAng) * radPx * 0.14, cy + Math.sin(hAng) * radPx * 0.14);
            ctx.lineTo(cx + Math.cos(hAng) * radPx * 0.56, cy - Math.sin(hAng) * radPx * 0.56);
            ctx.stroke();

            ctx.strokeStyle = lab.isDark ? '#f8fafc' : '#0f172a';
            ctx.lineWidth = compact ? 2.3 : 3.8;
            ctx.beginPath();
            ctx.moveTo(cx - rx * radPx * 0.18, cy + ry * radPx * 0.18);
            ctx.lineTo(px, py);
            ctx.stroke();
            ctx.restore();

            studioArt.dome(ctx, px, py, compact ? 4.8 : 7.2, PALETTE.emerald);
            studioArt.dome(ctx, cx, cy, compact ? 5.2 : 8.2, '#d99b38');

            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, dialR * 0.94, 0, Math.PI * 2);
            ctx.clip();
            const sheen = ctx.createLinearGradient(cx - dialR, cy - dialR, cx + dialR * 0.4, cy + dialR * 0.4);
            sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
            sheen.addColorStop(0.45, 'rgba(255,255,255,0.03)');
            sheen.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = sheen;
            ctx.beginPath();
            ctx.ellipse(cx - dialR * 0.2, cy - dialR * 0.45, dialR * 0.95, dialR * 0.55, -0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (kind === 'turbine') {
            const topW = compact ? 4.2 : 7.5;
            const botW = compact ? 8.5 : 15;
            const footY = cy + radPx * 1.24;
            const mastGrad = ctx.createLinearGradient(cx - botW, cy, cx + botW, cy);
            mastGrad.addColorStop(0, '#64748b');
            mastGrad.addColorStop(0.32, '#f8fafc');
            mastGrad.addColorStop(0.65, '#cbd5e1');
            mastGrad.addColorStop(1, '#475569');
            ctx.fillStyle = mastGrad;
            ctx.strokeStyle = 'rgba(30,41,59,0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx - topW, cy);
            ctx.lineTo(cx + topW, cy);
            ctx.lineTo(cx + botW, footY);
            ctx.lineTo(cx - botW, footY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            studioArt.metal(ctx, cx - botW * 1.55, footY - (compact ? 4 : 6), botW * 3.1, compact ? 6 : 9);

            const nacR = compact ? 7.5 : 13;
            const nacGrad = ctx.createRadialGradient(cx - nacR * 0.3, cy - nacR * 0.3, 1, cx, cy, nacR);
            nacGrad.addColorStop(0, '#ffffff');
            nacGrad.addColorStop(0.65, '#cbd5e1');
            nacGrad.addColorStop(1, '#475569');
            ctx.fillStyle = nacGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, nacR, 0, Math.PI * 2);
            ctx.fill();

            for (let i = 0; i < 3; i++) {
              const a = ang + (i * Math.PI * 2) / 3;
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(Math.PI / 2 - a);
              studioArt.rotorBlade(ctx, radPx);
              ctx.restore();
            }

            studioArt.dome(ctx, px, py, compact ? 4.8 : 7.2, PALETTE.emerald);
            studioArt.collar(ctx, cx, cy, compact ? 6.5 : 11, 10, false);
            studioArt.dome(ctx, cx, cy, compact ? 5.2 : 8.5, '#e2e8f0');
          } else {
            const earthR = radPx * 0.38;
            const atmo = ctx.createRadialGradient(cx, cy, earthR * 0.88, cx, cy, earthR * 1.38);
            atmo.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
            atmo.addColorStop(0.55, 'rgba(14, 165, 233, 0.16)');
            atmo.addColorStop(1, 'rgba(14, 165, 233, 0)');
            ctx.fillStyle = atmo;
            ctx.beginPath();
            ctx.arc(cx, cy, earthR * 1.38, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, earthR, 0, Math.PI * 2);
            ctx.clip();
            const ocean = ctx.createRadialGradient(cx - earthR * 0.35, cy - earthR * 0.35, earthR * 0.08, cx, cy, earthR * 1.05);
            ocean.addColorStop(0, '#38bdf8');
            ocean.addColorStop(0.45, '#0369a1');
            ocean.addColorStop(0.85, '#1e3a8a');
            ocean.addColorStop(1, '#0b1530');
            ctx.fillStyle = ocean;
            ctx.fillRect(cx - earthR, cy - earthR, earthR * 2, earthR * 2);
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.ellipse(cx - earthR * 0.28, cy - earthR * 0.18, earthR * 0.36, earthR * 0.22, -0.35, 0, Math.PI * 2);
            ctx.ellipse(cx + earthR * 0.26, cy + earthR * 0.14, earthR * 0.32, earthR * 0.26, 0.45, 0, Math.PI * 2);
            ctx.ellipse(cx + earthR * 0.14, cy - earthR * 0.48, earthR * 0.26, earthR * 0.14, 0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(217, 179, 108, 0.55)';
            ctx.beginPath();
            ctx.ellipse(cx + earthR * 0.22, cy + earthR * 0.06, earthR * 0.18, earthR * 0.11, 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.lineWidth = Math.max(1.5, earthR * 0.11);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(cx - earthR * 0.1, cy - earthR * 0.1, earthR * 0.65, -0.8, 0.5);
            ctx.moveTo(cx - earthR * 0.55, cy + earthR * 0.34);
            ctx.quadraticCurveTo(cx, cy + earthR * 0.46, cx + earthR * 0.48, cy + earthR * 0.24);
            ctx.stroke();
            const night = ctx.createRadialGradient(cx - earthR * 0.45, cy - earthR * 0.35, earthR * 0.55, cx, cy, earthR * 1.15);
            night.addColorStop(0, 'rgba(0,0,0,0)');
            night.addColorStop(0.68, 'rgba(2,6,23,0.12)');
            night.addColorStop(1, 'rgba(2,6,23,0.72)');
            ctx.fillStyle = night;
            ctx.fillRect(cx - earthR, cy - earthR, earthR * 2, earthR * 2);
            ctx.restore();

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(-ang);
            const wingL = compact ? 15 : 24;
            const wingH = compact ? 6.5 : 10;
            const busW = compact ? 9 : 14;
            const busH = compact ? 11 : 17;
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = compact ? 1.4 : 2.0;
            ctx.beginPath();
            ctx.moveTo(-wingL - 2, 0);
            ctx.lineTo(wingL + 2, 0);
            ctx.stroke();
            for (const side of [-1, 1]) {
              const wx = side < 0 ? -wingL - 1 : busW * 0.5 + 1;
              const ww = wingL - busW * 0.5;
              const pGrad = ctx.createLinearGradient(wx, -wingH * 0.5, wx, wingH * 0.5);
              pGrad.addColorStop(0, '#0284c7');
              pGrad.addColorStop(0.5, '#1d4ed8');
              pGrad.addColorStop(1, '#1e3a8a');
              ctx.fillStyle = pGrad;
              ctx.strokeStyle = '#93c5fd';
              ctx.lineWidth = 0.9;
              ctx.fillRect(wx, -wingH * 0.5, ww, wingH);
              ctx.strokeRect(wx, -wingH * 0.5, ww, wingH);
              ctx.strokeStyle = 'rgba(186,230,253,0.45)';
              ctx.lineWidth = 0.6;
              ctx.beginPath();
              ctx.moveTo(wx + ww * 0.5, -wingH * 0.5);
              ctx.lineTo(wx + ww * 0.5, wingH * 0.5);
              ctx.moveTo(wx, 0);
              ctx.lineTo(wx + ww, 0);
              ctx.stroke();
            }
            studioArt.knurl(ctx, -busW * 0.5, -busH * 0.5, busW, busH, true);
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 0.9;
            ctx.strokeRect(-busW * 0.5, -busH * 0.5, busW, busH);
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(-busW * 0.5 - (compact ? 2 : 3.5), 0, compact ? 3 : 4.8, -1.1, 1.1);
            ctx.stroke();
            ctx.restore();
          }

          // Glowing dashed circular trajectory
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
          ctx.lineWidth = compact ? 4.2 : 6.0;
          ctx.beginPath();
          ctx.arc(cx, cy, radPx, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = kind === 'clock' && !lab.isDark ? '#0284c7' : '#38bdf8';
          ctx.lineWidth = compact ? 1.5 : 2.1;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(cx, cy, radPx, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // Equal-time stroboscopic photographic flashes along orbit
          if (showStrobe) {
            const count = 12;
            for (let k = 1; k < count; k++) {
              const aDot = ang - dirSign * (k * (Math.PI * 2 / count));
              const dx = cx + Math.cos(aDot) * radPx;
              const dy = cy - Math.sin(aDot) * radPx;
              const fade = clamp(0.95 - k * 0.068, 0.18, 0.95);
              const gr = compact ? 5.5 : 8.5;
              const gDot = ctx.createRadialGradient(dx, dy, 0.5, dx, dy, gr);
              gDot.addColorStop(0, `rgba(254, 240, 138, ${fade})`);
              gDot.addColorStop(0.45, `rgba(245, 158, 11, ${fade * 0.65})`);
              gDot.addColorStop(1, 'rgba(245, 158, 11, 0)');
              ctx.fillStyle = gDot;
              ctx.beginPath();
              ctx.arc(dx, dy, gr, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = `rgba(255, 251, 235, ${fade})`;
              ctx.beginPath();
              ctx.arc(dx, dy, compact ? 1.7 : 2.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Radius vector r from center to tracked point
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
          ctx.lineWidth = compact ? 3.2 : 4.2;
          ctx.setLineDash([5, 3]);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.strokeStyle = PALETTE.amber;
          ctx.lineWidth = compact ? 1.7 : 2.4;
          ctx.stroke();
          ctx.setLineDash([]);

          // 90° right-angle precision marker between radius and tangent velocity vector
          const sq = compact ? 8 : 12;
          const inX = -rx;
          const inY = ry;
          ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + inX * sq, py + inY * sq);
          ctx.lineTo(px + (inX + tx) * sq, py + (inY + ty) * sq);
          ctx.lineTo(px + tx * sq, py + ty * sq);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = PALETTE.amber;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px + inX * sq, py + inY * sq);
          ctx.lineTo(px + (inX + tx) * sq, py + (inY + ty) * sq);
          ctx.lineTo(px + tx * sq, py + ty * sq);
          ctx.stroke();

          // High-contrast studio tangent velocity vector v
          const ex = px + tx * vLenPx;
          const ey = py + ty * vLenPx;
          const head = compact ? 8.5 : 12;
          const vAng = Math.atan2(ey - py, ex - px);
          ctx.strokeStyle = 'rgba(2, 6, 23, 0.65)';
          ctx.lineWidth = compact ? 4.8 : 6.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(ex - tx * (head * 0.55), ey - ty * (head * 0.55));
          ctx.stroke();
          ctx.strokeStyle = '#34d399';
          ctx.fillStyle = '#34d399';
          ctx.lineWidth = compact ? 2.6 : 3.6;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(ex - head * Math.cos(vAng - 0.42), ey - head * Math.sin(vAng - 0.42));
          ctx.lineTo(ex - head * Math.cos(vAng + 0.42), ey - head * Math.sin(vAng + 0.42));
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(2, 6, 23, 0.65)';
          ctx.lineWidth = 1;
          ctx.stroke();

          const drawMiniPill = (txt, lx, ly, col) => {
            ctx.font = compact ? '700 10.5px system-ui, sans-serif' : '700 12.5px system-ui, sans-serif';
            const tw = ctx.measureText(txt).width + 10;
            const th = compact ? 15 : 18;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
            ctx.beginPath();
            ctx.roundRect(lx - tw * 0.5, ly - th * 0.5, tw, th, 5);
            ctx.fill();
            ctx.fillStyle = col;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(txt, lx, ly + 0.5);
            ctx.textBaseline = 'alphabetic';
          };
          drawMiniPill('v', ex + tx * (compact ? 11 : 14), ey + ty * (compact ? 11 : 14), '#6ee7b7');
          if (!compact) {
            drawMiniPill('r', (cx + px) * 0.5 - ty * 15, (cy + py) * 0.5 + tx * 15, '#fcd34d');
            drawMiniPill('90°', px + (inX + tx) * (sq + 14), py + (inY + ty) * (sq + 14), '#fde68a');
          }
          ctx.restore();
        };

        if (example === 'compare') {
          lab.setView(0, 0, 12.6, '', 8.8);
          lab.drawStudioBay({ mode: 'mechanics' });
          const padL = lab.insets.left + 12;
          const padR = lab.insets.right + 12;
          const padT = lab.insets.top + 12;
          const padB = lab.insets.bottom + 38;
          const availW = Math.max(240, lab.width - padL - padR);
          const availH = Math.max(220, lab.height - padT - padB);
          const gap = 12;
          const cellW = (availW - gap) / 2;
          const cellH = (availH - gap) / 2;
          const items = [
            { kind: 'ferris', label: 'Dönme Dolap Kabini', dir: 1, phase: 0.45 },
            { kind: 'clock', label: 'Saat Yelkovanı Ucu', dir: -1, phase: 1.25 },
            { kind: 'turbine', label: 'Rüzgâr Türbini Kanadı', dir: 1, phase: 2.1 },
            { kind: 'satellite', label: 'Dünya Çevresinde Uydu', dir: 1, phase: 0.85 }
          ];
          const rScale = clamp(0.68 + (st.r - 1.0) * 0.11, 0.68, 0.95);
          const vLen = clamp(24 + st.omega * st.r * 2.4, 26, 46);
          items.forEach((item, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const x = padL + col * (cellW + gap);
            const y = padT + row * (cellH + gap);
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.28)';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetY = 3;
            ctx.beginPath();
            ctx.roundRect(x, y, cellW, cellH, 12);
            ctx.fillStyle = '#0f172a';
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.roundRect(x, y, cellW, cellH, 12);
            ctx.clip();
            drawSceneBackdrop(item.kind, x, y, cellW, cellH);

            const cx = x + cellW * 0.5;
            const tightCell = cellH < 175 || cellW < 185;
            const cy = y + cellH * (tightCell ? 0.60 : 0.54);
            const radPx = Math.min(cellW * (tightCell ? 0.22 : 0.27), cellH * (tightCell ? 0.24 : 0.29)) * rScale;
            const ang = item.dir * st.angle + item.phase;
            drawExampleScene(item.kind, cx, cy, radPx, ang, item.dir, Math.min(vLen, radPx * 0.90), true);

            ctx.font = '700 11.5px system-ui, sans-serif';
            const tw = ctx.measureText(item.label).width + 18;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(x + 9, y + 8, tw, 22, 7);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.textAlign = 'left';
            ctx.fillText(item.label, x + 18, y + 23);
            ctx.restore();

            ctx.save();
            ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.38)' : 'rgba(15, 107, 99, 0.34)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(x, y, cellW, cellH, 12);
            ctx.stroke();
            ctx.restore();
          });

          ctx.save();
          const barY = lab.height - lab.insets.bottom - 28;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(padL, barY, availW, 25, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#e0f2fe';
          ctx.font = '600 11.5px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            'Ortak özellik: Sabit yarıçap · Eşit sürede eşit yay · Yarıçapa dik (90°) ve yönü sürekli değişen hız vektörü',
            padL + availW * 0.5,
            barY + 16.5,
            Math.max(120, availW - 18)
          );
          ctx.restore();
        } else {
          lab.setView(0, 0, portrait ? 9.6 : 12.2, 'm', 9.2);
          lab.drawStudioBay({ mode: 'mechanics' });
          drawSceneBackdrop(example, 0, 0, lab.width, lab.height);

          const p0 = lab.toScreen(0, 0);
          const radPx = st.r * lab.scale * 0.92;
          const dirSign = example === 'clock' ? -1 : 1;
          const ang = dirSign * st.angle;
          const vLenPx = clamp((st.omega * st.r) * lab.scale * 0.24, 38, 96);
          drawExampleScene(example, p0.x, p0.y, radPx, ang, dirSign, vLenPx, false);

          const titles = {
            ferris: 'Dönme Dolap Kabini · Sabit sürat, değişen yön',
            clock: 'Saat Yelkovanı Ucu · Sabit yarıçap, teğet hız',
            turbine: 'Rüzgâr Türbini Kanadı · Eşit zamanda eşit yay',
            satellite: 'Dünya Çevresinde Uydu · Çembersel yörünge'
          };
          lab.queueLabel(titles[example] || titles.ferris, 0, 4.15, { color: PALETTE.cyan });

          if (!portrait) {
            const cmpX = lab.width - lab.insets.right - 74;
            const cmpY = lab.insets.top + 78;
            const cmpR = 40;
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.35)';
            ctx.shadowBlur = 12;
            ctx.shadowOffsetY = 4;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
            ctx.beginPath();
            ctx.roundRect(cmpX - 58, cmpY - 58, 116, 122, 12);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(cmpX - 58, cmpY - 58, 116, 122, 12);
            ctx.stroke();

            ctx.fillStyle = '#0b1320';
            ctx.beginPath();
            ctx.arc(cmpX, cmpY + 5, cmpR * 0.88, 0, Math.PI * 2);
            ctx.fill();
            studioArt.collar(ctx, cmpX, cmpY + 5, cmpR * 0.90, 16, true);
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(cmpX, cmpY + 5, cmpR * 0.70, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            const tx = -dirSign * Math.sin(ang);
            const ty = -dirSign * Math.cos(ang);
            const vxEnd = cmpX + tx * cmpR * 0.70;
            const vyEnd = cmpY + 5 + ty * cmpR * 0.70;
            ctx.strokeStyle = '#34d399';
            ctx.fillStyle = '#34d399';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(cmpX, cmpY + 5);
            ctx.lineTo(vxEnd, vyEnd);
            ctx.stroke();
            const hAng = Math.atan2(vyEnd - (cmpY + 5), vxEnd - cmpX);
            ctx.beginPath();
            ctx.moveTo(vxEnd, vyEnd);
            ctx.lineTo(vxEnd - 7.5 * Math.cos(hAng - 0.45), vyEnd - 7.5 * Math.sin(hAng - 0.45));
            ctx.lineTo(vxEnd - 7.5 * Math.cos(hAng + 0.45), vyEnd - 7.5 * Math.sin(hAng + 0.45));
            ctx.closePath();
            ctx.fill();
            studioArt.dome(ctx, cmpX, cmpY + 5, 3.8, '#d99b38');

            ctx.fillStyle = '#e2e8f0';
            ctx.font = '600 10.5px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Hız Yönü Pusulası', cmpX, cmpY - 40);
            ctx.fillStyle = '#6ee7b7';
            ctx.font = '700 11.5px system-ui, sans-serif';
            ctx.fillText(`${fmt(st.omega * st.r, 1)} m/s`, cmpX, cmpY + 54);
            ctx.restore();
          }

          const hx = st.r * 0.92 * Math.cos(ang);
          const hy = st.r * 0.92 * Math.sin(ang);
          lab.registerHandle('orbit_r', hx, hy, (wx, wy) => {
            st.r = Number(clamp(Math.hypot(wx, wy) / 0.92, 1.0, 3.6).toFixed(1));
            this.onControlChange?.(st, 'r');
            if (st.syncUI) st.syncUI();
          }, { radius: 16, color: PALETTE.blue, hint: 'Yarıçap (r)' });
        }
        return;
      }

      // Screen 2: İp Kopması · Teğet Kanıtı (existing horizontal turntable + tangent release)
      // Fit the full tangent segment, including the velocity tip, through the last frame.
      const vMag = Math.hypot(st.vx, st.vy);
      const vDisp = clamp(vMag * 0.28, 0.7, 2.3);
      const reach = vMag ? vDisp / vMag : 0;
      const left = Math.min(-4.6, st.x - .8, st.x + st.vx * reach - .8);
      const right = Math.max(4.6, st.x + .8, st.x + st.vx * reach + .8);
      const bottom = Math.min(-4.6, st.y - .8, st.y + st.vy * reach - .8);
      const top = Math.max(5.15, st.y + .8, st.y + st.vy * reach + .8);
      lab.setView((left + right) / 2, (bottom + top) / 2,
        Math.max(portrait ? 9.7 : 12.5, right - left), 'm', top - bottom);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;

      const p0 = lab.toScreen(0, 0);
      const rPx = st.r * lab.scale;

      const diskR = 4.0 * lab.scale;
      ctx.save();

      // Translucent calibrated tracking deck harmonized with the checkered grid
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.24)' : 'rgba(255, 255, 255, 0.36)';
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 107, 99, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = ((i + 0.5) / 4) * Math.PI;
        ctx.lineTo(p0.x + Math.cos(angle) * 7.85 * lab.scale, p0.y + Math.sin(angle) * 7.85 * lab.scale);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = lab.isDark ? '#3e5554' : '#b4c7be';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = -7; i <= 7; i++) {
        const p = i * lab.scale;
        ctx.moveTo(p0.x + p, p0.y - 8 * lab.scale);
        ctx.lineTo(p0.x + p, p0.y + 8 * lab.scale);
        ctx.moveTo(p0.x - 8 * lab.scale, p0.y + p);
        ctx.lineTo(p0.x + 8 * lab.scale, p0.y + p);
      }
      ctx.stroke();
      ctx.restore();

      const platen = ctx.createRadialGradient(p0.x - diskR * 0.20, p0.y - diskR * 0.25, 0, p0.x, p0.y, diskR);
      platen.addColorStop(0, lab.isDark ? '#366266' : '#f3f8ef');
      platen.addColorStop(1, lab.isDark ? '#17353b' : '#acbdb5');
      ctx.fillStyle = platen;
      ctx.strokeStyle = lab.isDark ? '#88b9b1' : '#547d78';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, diskR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Etched sector markings make the last angular position readable.
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 36; i++) {
        const angle = i * Math.PI / 18;
        const inner = diskR * (i % 3 === 0 ? 0.89 : 0.94);
        ctx.moveTo(p0.x + Math.cos(angle) * inner, p0.y + Math.sin(angle) * inner);
        ctx.lineTo(p0.x + Math.cos(angle) * diskR * 0.98, p0.y + Math.sin(angle) * diskR * 0.98);
      }
      for (const metres of [1, 2, 3]) {
        ctx.moveTo(p0.x + metres * lab.scale, p0.y);
        ctx.arc(p0.x, p0.y, metres * lab.scale, 0, Math.PI * 2);
      }
      ctx.stroke();

      // Reference circular orbit
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Tangent escape trail when cut
      if (st.trail && st.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        st.trail.forEach((pt, idx) => {
          const sp = lab.toScreen(pt.x, pt.y);
          if (idx === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.stroke();
        ctx.restore();
      }

      const isCut = Number(st.cut) === 1;
      if (!isCut) {
        drawBraidedString(lab, 0, 0, st.x, st.y);
      } else {
        // Short broken cord stub from center
        lab.drawCord(0, 0, Math.cos(st.angle) * 0.45, Math.sin(st.angle) * 0.45, PALETTE.red);
        lab.queueLabel('İp koptu · Teğet hareket', 0, portrait ? 4.67 : 4.37, { color: PALETTE.red });
      }

      // Machined brass central spindle & bearing collar
      ctx.save();
      const spGrad = ctx.createRadialGradient(p0.x - 3, p0.y - 3, 1, p0.x, p0.y, 11);
      spGrad.addColorStop(0, '#fef08a');
      spGrad.addColorStop(0.55, '#d97706');
      spGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = spGrad;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      lab.drawMechanicsBody(st.x, st.y, 0, { disk: true, label: 'm', minPx: 13 });

      // Velocity vector (always tangent!)
      if (vMag > 1e-4) {
        lab.drawVector(st.x, st.y, (st.vx / vMag) * vDisp, (st.vy / vMag) * vDisp, {
          color: PALETTE.emerald,
          label: 'v'
        });
      }

      // Centripetal force & acceleration ONLY when string is intact
      if (!isCut) {
        const rx = -Math.cos(st.angle);
        const ry = -Math.sin(st.angle);
        const tx = -Math.sin(st.angle);
        const ty = Math.cos(st.angle);
        const am = st.omega * st.omega * st.r;
        const fm = st.m * am;
        const fmDisp = clamp(0.6 + fm * 0.04, 0.7, Math.min(st.r * 0.88, 2.2));
        const amDisp = clamp(0.45 + am * 0.035, 0.5, Math.min(st.r * 0.72, 1.75));
        lab.drawVector(st.x + tx * 0.14, st.y + ty * 0.14, rx * fmDisp, ry * fmDisp, {
          color: PALETTE.red,
          label: 'Fₘ'
        });
        lab.drawVector(st.x - tx * 0.34, st.y - ty * 0.34, rx * amDisp, ry * amDisp, {
          color: PALETTE.orange,
          label: 'a_m'
        });
      }

      // Live centripetal force analog dynamometer outside turntable
      const fmNow = isCut ? 0 : st.m * st.omega * st.omega * st.r;
      if (portrait) {
        lab.queueLabel(`Merkezcil kuvvet ${fmt(fmNow, 1)} N`, 0, -4.82, { color: PALETTE.red });
      } else {
        lab.drawAnalogGauge(5.20, 2.35, 0.74, fmNow, 150, 'Fₘ', 'N', PALETTE.red, false);
      }

      if (!isCut) {
        lab.registerHandle('orbit_r', st.x, st.y, (wx, wy) => {
          st.r = Number(clamp(Math.hypot(wx, wy), 1.0, 3.6).toFixed(1));
          this.onControlChange?.(st, 'r');
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: PALETTE.blue, hint: 'Yarıçap (r)' });
      }
    },
    measure(st) {
      const isCutMode = st.activeScreen === 'cut' || Number(st.cut) === 1;
      const isCut = isCutMode && Number(st.cut) === 1;
      const v = isCut ? Math.hypot(st.vx, st.vy) : st.omega * st.r;
      const T = isCut ? null : (2 * Math.PI) / st.omega;

      if (!isCutMode) {
        const exampleNames = {
          compare: '4 Örnek',
          ferris: 'Dönme Dolap',
          clock: 'Saat Yelkovanı',
          turbine: 'Rüzgâr Türbini',
          satellite: 'Uydu'
        };
        const exName = exampleNames[st.example || 'compare'] || '4 Örnek';
        return {
          metrics: [
            { label: 'Çizgisel Hız', value: fmt(v, 2), unit: 'm/s' },
            { label: 'Yörünge Yarıçapı', value: fmt(st.r, 1), unit: 'm' },
            { label: 'Periyot', value: fmt(T, 2), unit: 's' },
            { label: 'Yarıçap–Hız Açısı', value: '90', unit: '°' },
            { label: 'Hız Özelliği', value: 'Sabit Sürat · Değişen Yön', unit: '' }
          ],
          headers: ['Örnek', 'r (m)', 'ω (rad/s)', 'v (m/s)', 'Periyot (s)', 'Yarıçap–Hız Açısı'],
          row: [exName, fmt(st.r, 1), fmt(st.omega, 2), fmt(v, 2), fmt(T, 2), '90°'],
          plot: {
            title: 'Çizgisel Sürat – Yarıçap',
            xLabel: 'Yarıçap r (m)',
            yLabel: 'Sürat (m/s)',
            xMin: 1.0,
            xMax: 3.6,
            yMin: 0,
            yMax: Math.max(8, Math.ceil(st.omega * 3.6 * 1.15)),
            color: PALETTE.emerald,
            curveFn: (rad) => st.omega * rad,
            point: { x: st.r, y: v }
          }
        };
      }

      const am = isCut ? 0 : st.omega * st.omega * st.r;
      const fm = isCut ? 0 : st.m * am;

      return {
        metrics: [
          { label: 'Çizgisel Hız', value: fmt(v, 2), unit: 'm/s' },
          { label: 'Merkezcil İvme', value: fmt(am, 2), unit: 'm/s²' },
          { label: 'Merkezcil Kuvvet', value: fmt(fm, 2), unit: 'N' },
          { label: 'Periyot', value: T === null ? '—' : fmt(T, 2), unit: T === null ? '' : 's' },
          { label: 'Durum', value: isCut ? 'Teğet Doğrusal' : 'Çembersel', unit: '' }
        ],
        headers: ['r (m)', 'Ayarlanan ω (rad/s)', 'm (kg)', 'v (m/s)', 'aₘ (m/s²)', 'Fₘ (N)', 'İp durumu'],
        row: [fmt(st.r, 1), fmt(st.omega, 2), fmt(st.m, 1), fmt(v, 2), fmt(am, 2), fmt(fm, 2),
          isCut ? 'Kesik' : 'Sağlam'],
        plot: {
          title: 'Merkezcil Kuvvet – Açısal Hız',
          xLabel: 'Ayarlanan ω (rad/s)',
          yLabel: 'Kuvvet (N)',
          xMin: 0,
          xMax: 5,
          yMin: 0,
          yMax: Math.max(40, Math.ceil(st.m * 25 * st.r * 1.1)),
          color: PALETTE.red,
          curveFn: (w) => isCut ? 0 : st.m * w * w * st.r,
          point: { x: st.omega, y: fm }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0, 11.8, 7.7], [0, 0.05, 0], 1.08);
      const darkMat = pbrMat(vp, 'darkSteel', 0x284756);
      const ironMat = pbrMat(vp, 'castIron', 0x1d313c);
      const steelMat = pbrMat(vp, 'steel', 0x3e6574);
      const chromeMat = pbrMat(vp, 'steel', 0xb8cad4);
      const brassMat = pbrMat(vp, 'brass');
      const rubberMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x182127, roughness: 0.88, metalness: 0.06 }));
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.055, 0.055, 0.045, 6));
      const addSolid = (geo, mat, x, y, z, parent = vp.simRoot, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      const gridMat = vp.track(new THREE.LineBasicMaterial({ color: 0x527c73, transparent: true, opacity: 0.55 }));
      const deckMaterial = vp.track(new THREE.MeshStandardMaterial({ color: 0x294940, metalness: 0.15, roughness: 0.76 }));
      const deck = addSolid(vp.track(new THREE.CylinderGeometry(7.85, 7.85, 0.22, 8)), deckMaterial, 0, -0.125, 0, vp.simRoot, false);
      deck.rotation.y = Math.PI / 8;
      const plinth = addSolid(vp.track(new THREE.CylinderGeometry(7.38, 7.1, 0.32, 8)), ironMat, 0, -0.38, 0, vp.simRoot, false);
      plinth.rotation.y = Math.PI / 8;
      const apothem = 7.85 * Math.cos(Math.PI / 8);
      const bevel = apothem * Math.SQRT2;
      const gridPoints = [];
      for (let i = -7; i <= 7; i++) {
        const span = Math.min(apothem, bevel - Math.abs(i));
        gridPoints.push(new THREE.Vector3(i, -0.011, -span), new THREE.Vector3(i, -0.011, span),
          new THREE.Vector3(-span, -0.011, i), new THREE.Vector3(span, -0.011, i));
      }
      const trackingGrid = new THREE.LineSegments(vp.track(new THREE.BufferGeometry().setFromPoints(gridPoints)), gridMat);
      vp.simRoot.add(trackingGrid);
      const edgeGeo = vp.track(new THREE.BoxGeometry(6.0, 0.034, 0.052));
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const rim = addSolid(edgeGeo, i % 2 === 0 ? chromeMat : brassMat,
          apothem * Math.sin(angle), -0.013, apothem * Math.cos(angle));
        rim.rotation.y = angle;
      }
      const footGeo = vp.track(new THREE.CylinderGeometry(0.35, 0.40, 0.17, 20));
      for (const x of [-3.8, 3.8]) {
        for (const z of [-3.8, 3.8]) {
          addSolid(footGeo, rubberMat, x, -0.56, z);
        }
      }

      // Precision recessed turntable platen, machined bezel collar & 12 brass perimeter lugs
      const turntable = addSolid(vp.track(new THREE.CylinderGeometry(4.14, 4.14, 0.024, 72)), steelMat, 0, -0.012, 0, vp.simRoot, false);
      const bezel = addSolid(vp.track(new THREE.TorusGeometry(4.21, 0.055, 12, 72)), ironMat, 0, 0.008, 0, vp.simRoot, true);
      bezel.rotation.x = Math.PI / 2;
      const lugGeo = vp.track(new THREE.CylinderGeometry(0.075, 0.085, 0.04, 12));
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        addSolid(lugGeo, i % 3 === 0 ? brassMat : chromeMat, 4.42 * Math.cos(a), 0.015, 4.42 * Math.sin(a));
      }
      const guideRingMat = vp.track(new THREE.MeshBasicMaterial({ color: 0x62909e, side: THREE.DoubleSide, transparent: true, opacity: 0.32 }));
      for (const rad of [1, 2, 3]) {
        const gr = new THREE.Mesh(vp.track(new THREE.RingGeometry(rad - 0.012, rad + 0.012, 64)), guideRingMat);
        gr.rotation.x = -Math.PI / 2;
        gr.position.y = 0.009;
        vp.simRoot.add(gr);
      }
      const graduationMat = vp.track(new THREE.LineBasicMaterial({ color: 0x8ea8b5, transparent: true, opacity: 0.78 }));
      const tickPoints = [];
      for (let i = 0; i < 72; i++) {
        const angle = i * Math.PI / 36;
        const inner = i % 6 === 0 ? 3.74 : 3.92;
        tickPoints.push(new THREE.Vector3(inner * Math.cos(angle), 0.012, inner * Math.sin(angle)),
          new THREE.Vector3(4.10 * Math.cos(angle), 0.012, 4.10 * Math.sin(angle)));
      }
      const ticks = new THREE.LineSegments(vp.track(new THREE.BufferGeometry().setFromPoints(tickPoints)), graduationMat);
      const ref = new THREE.Mesh(vp.track(new THREE.RingGeometry(4.11, 4.16, 72)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x83b2bf, side: THREE.DoubleSide })));
      ref.rotation.x = -Math.PI / 2;
      ref.position.y = 0.014;
      const orbit = new THREE.Mesh(vp.track(new THREE.RingGeometry(0.985, 1.015, 72)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x7cdeea, side: THREE.DoubleSide, transparent: true, opacity: 0.68 })));
      orbit.rotation.x = -Math.PI / 2;
      orbit.position.y = 0.018;
      const trailPositions = new Float32Array(90 * 3);
      const trailGeo = vp.track(new THREE.BufferGeometry());
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
      const trail = new THREE.Line(trailGeo, vp.track(new THREE.LineBasicMaterial({ color: 0xffbf66 })));
      trail.frustumCulled = false;
      trailGeo.setDrawRange(0, 0);

      // Dual-stanchion cradle supporting readout console
      const readout = addInstrumentDisplay(vp, vp.simRoot, [0, 0.34, -4.92], 3.7, 1.05);
      const footPlateGeo = vp.track(new THREE.BoxGeometry(0.46, 0.06, 0.42));
      const riserGeo = vp.track(new THREE.CylinderGeometry(0.055, 0.065, 0.30, 12));
      for (const sx of [-1.35, 1.35]) {
        addSolid(footPlateGeo, ironMat, sx, 0.025, -4.98);
        addSolid(riserGeo, brassMat, sx, 0.19, -5.02);
        addContactAO(vp, vp.simRoot, sx, 0.005, -4.98, 0.68, 0.62);
      }
      addSolid(vp.track(new THREE.BoxGeometry(3.25, 0.08, 0.08)), ironMat, 0, 0.24, -5.06);
      vp.simRoot.add(ticks, ref, orbit, trail);

      // Tiered cast-iron & brass center pivot spindle housing with status halo and rotating swivel head
      const spindle = new THREE.Group();
      addSolid(vp.track(new THREE.CylinderGeometry(0.44, 0.48, 0.07, 28)), ironMat, 0, 0.035, 0, spindle);
      addSolid(vp.track(new THREE.CylinderGeometry(0.30, 0.36, 0.09, 24)), darkMat, 0, 0.11, 0, spindle);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        addSolid(boltGeo, chromeMat, 0.37 * Math.cos(a), 0.078, 0.37 * Math.sin(a), spindle);
      }
      addSolid(vp.track(new THREE.CylinderGeometry(0.15, 0.19, 0.34, 22)), brassMat, 0, 0.31, 0, spindle);
      const capCollar = addSolid(vp.track(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 22)), chromeMat, 0, 0.49, 0, spindle);
      capCollar.castShadow = true;
      addSolid(vp.track(new THREE.CylinderGeometry(0.10, 0.13, 0.05, 18)), brassMat, 0, 0.54, 0, spindle);
      const statusMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.72, roughness: 0.22, metalness: 0.2
      }));
      const statusRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.24, 0.022, 10, 32)), statusMat);
      statusRing.rotation.x = Math.PI / 2;
      statusRing.position.y = 0.162;
      spindle.add(statusRing);
      const swivelHead = new THREE.Group();
      swivelHead.position.y = 0.18;
      const swivelCollar = addSolid(vp.track(new THREE.TorusGeometry(0.195, 0.034, 10, 24)), chromeMat, 0, 0, 0, swivelHead);
      swivelCollar.rotation.x = Math.PI / 2;
      addSolid(vp.track(new THREE.BoxGeometry(0.12, 0.06, 0.07)), brassMat, 0.22, 0, 0, swivelHead);
      const cordStub = addSolid(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 0.26, 8)), makeCordMat(vp, 0xef4444), 0.37, 0, 0, swivelHead);
      cordStub.rotation.z = Math.PI / 2;
      cordStub.visible = false;
      spindle.add(swivelHead);
      addContactAO(vp, vp.simRoot, 0, 0.005, 0, 1.18, 1.18);

      // Multi-part air-bearing sapphire aluminum puck with rubber bumper, bolts, eyelet & moving contact AO
      const puck = new THREE.Group();
      const puckBodyMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.26, metalness: 0.38 }));
      const puckSkirt = addSolid(vp.track(new THREE.TorusGeometry(0.295, 0.042, 12, 32)), rubberMat, 0, -0.055, 0, puck);
      puckSkirt.rotation.x = Math.PI / 2;
      addSolid(vp.track(new THREE.CylinderGeometry(0.295, 0.305, 0.07, 28)), chromeMat, 0, -0.065, 0, puck);
      addSolid(vp.track(new THREE.CylinderGeometry(0.275, 0.295, 0.16, 28)), puckBodyMat, 0, 0.035, 0, puck);
      const puckRing = addSolid(vp.track(new THREE.TorusGeometry(0.225, 0.024, 10, 32)), brassMat, 0, 0.118, 0, puck);
      puckRing.rotation.x = Math.PI / 2;
      addSolid(vp.track(new THREE.CylinderGeometry(0.095, 0.115, 0.055, 18)), chromeMat, 0, 0.14, 0, puck);
      const puckEye = addSolid(vp.track(new THREE.TorusGeometry(0.055, 0.015, 8, 18)), brassMat, 0, 0.185, 0, puck);
      puckEye.rotation.y = Math.PI / 2;
      const smallBoltGeo = vp.track(new THREE.CylinderGeometry(0.022, 0.022, 0.025, 6));
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        addSolid(smallBoltGeo, chromeMat, 0.165 * Math.cos(a), 0.124, 0.165 * Math.sin(a), puck, false);
      }
      addContactAO(vp, puck, 0, -0.105, 0, 0.94, 0.94);

      const cord = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.026, 0.026, 1, 10)),
        makeCordMat(vp, 0xf59e0b)
      );
      cord.castShadow = true;
      const vArrow = vp.makeArrow3D(0x10b981, 0.032);
      const fArrow = vp.makeArrow3D(0xef4444, 0.032);
      const aArrow = vp.makeArrow3D(0xf97316, 0.028);
      const strobeGeo = vp.track(new THREE.SphereGeometry(0.085, 12, 10));
      const strobeMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.7, roughness: 0.25
      }));
      const strobePool = Array.from({ length: 12 }, () => {
        const dot = new THREE.Mesh(strobeGeo, strobeMat);
        dot.visible = false;
        vp.simRoot.add(dot);
        return dot;
      });
      vp.simRoot.add(spindle, puck, cord);
      const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { deck, trackingGrid, turntable, skipStudioPerimeter: true, puck, cord, vArrow, fArrow, aArrow, orbit, trailGeo, readout, statusMat, cordStub, swivelHead, strobePool };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.puck) return;
      const isCutMode = st.activeScreen === 'cut' || Number(st.cut) === 1;
      const isCut = isCutMode && Number(st.cut) === 1;
      const showVec = vp?.showVectors !== false;
      const px = st.x;
      const pz = -st.y;
      ctx.puck.position.set(px, 0.12, pz);
      ctx.cord.visible = !isCut;
      ctx.orbit.scale.set(st.r, st.r, 1);
      ctx.orbit.visible = !isCut;
      if (ctx.strobePool) {
        const showStrobe = !isCutMode && Number(st.showStrobe ?? 1) === 1;
        const dots = Array.isArray(st.strobeDots) ? st.strobeDots : [];
        ctx.strobePool.forEach((dot, i) => {
          if (showStrobe && i < dots.length) {
            const ang = dots[i];
            dot.visible = true;
            dot.position.set(st.r * Math.cos(ang), 0.045, -st.r * Math.sin(ang));
          } else {
            dot.visible = false;
          }
        });
      }
      if (ctx.statusMat) {
        const hex = isCut ? 0xef4444 : 0x10b981;
        ctx.statusMat.color.setHex(hex);
        ctx.statusMat.emissive.setHex(hex);
      }
      if (ctx.swivelHead && !isCut) {
        ctx.swivelHead.rotation.y = Math.atan2(-pz, px);
      }
      if (ctx.cordStub) ctx.cordStub.visible = isCut;
      const trace = st.trail || [];
      const positions = ctx.trailGeo.attributes.position;
      trace.forEach((point, i) => positions.setXYZ(i, point.x, 0.030, -point.y));
      positions.needsUpdate = true;
      ctx.trailGeo.setDrawRange(0, isCut ? trace.length : 0);
      const speed = fmt(Math.hypot(st.vx, st.vy), 2);
      const force = fmt(isCut ? 0 : st.m * st.r * st.omega ** 2, 2);
      const exampleNames = {
        compare: '4 Örnek Analoji',
        ferris: 'Dönme Dolap',
        clock: 'Saat Yelkovanı',
        turbine: 'Rüzgâr Türbini',
        satellite: 'Uydu Yörüngesi'
      };
      const exTitle = exampleNames[st.example] || 'Analoji · Teğet hız';
      const strobeTag = Number(st.showStrobe ?? 1) === 1 ? 'İz: Açık' : 'İz: Kapalı';
      ctx.readout.paint([isCutMode, isCut, speed, force, st.example, st.showStrobe].join('|'), g => {
        g.textAlign = 'left';
        g.font = '700 35px system-ui';
        g.fillStyle = '#e3f9fb';
        g.fillText(isCut ? 'Teğet hareket' : (isCutMode ? 'Düzgün çembersel hareket' : exTitle), 21, 49);
        g.font = '650 33px system-ui';
        g.fillStyle = '#a5e7f4';
        g.fillText('Sürat  ' + speed + ' m/s', 21, 102);
        g.textAlign = 'right';
        g.fillText(isCutMode ? ('Kuvvet  ' + force + ' N') : strobeTag, 490, 102);
      });
      const vMag = Math.hypot(st.vx, st.vy) || 1;
      const vxU = st.vx / vMag;
      const vzU = -st.vy / vMag;
      if (!isCut) {
        orientCylinderSegment(vp.THREE, ctx.cord, 0, 0.18, 0, px, 0.18, pz, 1);
        if (isCutMode) {
          const r = Math.hypot(px, pz) || 1;
          const rx = -px / r;
          const rz = -pz / r;
          const am = st.omega * st.omega * st.r;
          const fm = st.m * am;
          const fLen = clamp(0.65 + fm * 0.025, 0.75, Math.min(st.r * 0.85, 1.8));
          const aLen = clamp(0.45 + am * 0.02, 0.55, Math.min(st.r * 0.68, 1.4));
          ctx.fArrow.set([px, 0.22, pz], showVec ? [rx * fLen, 0, rz * fLen] : [0, 0, 0]);
          ctx.aArrow?.set([px - vxU * 0.16, 0.26, pz - vzU * 0.16], showVec ? [rx * aLen, 0, rz * aLen] : [0, 0, 0]);
        } else {
          ctx.fArrow.set([px, 0.22, pz], [0, 0, 0]);
          ctx.aArrow?.set([px, 0.26, pz], [0, 0, 0]);
        }
      } else {
        ctx.fArrow.set([px, 0.22, pz], [0, 0, 0]);
        ctx.aArrow?.set([px, 0.26, pz], [0, 0, 0]);
      }
      ctx.vArrow.set([px, 0.22, pz], showVec ? [vxU * 1.2, 0, vzU * 1.2] : [0, 0, 0]);
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  }
];
