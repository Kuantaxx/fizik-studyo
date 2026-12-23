/**
 * 12. Sınıf TYMM Fizik — Enerji
 * FİZ.12.2.1: Yay Sabitini Tanımlama ve Karşılaştırma Deneyi
 */
import { CONST, clamp, fmt } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { addCornerBolts, createKnurledThumbscrew } from '../../core/machine_pbr.js';

const SPRINGS = {
  a: { name: 'Yay A', label: 'Yay A (Yumuşak)', k: 20, color: PALETTE.cyan, hex: 0x06b6d4, x: -3.55, coils: 11 },
  b: { name: 'Yay B', label: 'Yay B (Orta)', k: 40, color: PALETTE.indigo, hex: 0x6366f1, x: -1.75, coils: 13 },
  c: { name: 'Yay C', label: 'Yay C (Sert)', k: 75, color: PALETTE.amber, hex: 0xf59e0b, x: 0.05, coils: 15 }
};

function calcForce(state) {
  return (state.kutle || 1.0) * CONST.g + (state.cekme || 0);
}

export const GRADE12_SHM = [
  {
    code: 'FİZ.12.2.1',
    grade: 12,
    theme: 'Enerji',
    mode: '2d',
    supports3D: true,
    title: 'Yay Sabiti Deneyi',
    skill: 'FBAB7 • Deney Yapma',
    outcome: 'Farklı yaylar için uygulanan kuvvet ve uzanım ölçümleri yapar; elde ettiği kuvvet-uzanım grafiklerini karşılaştırarak yay sabitini tanımlar.',
    context: 'Laboratuvar askı düzeneğindeki üç farklı yayın ucuna aynı kütleleri asarak veya kütleyi aşağı çekerek uzanım farklarını gözlemleyin ve yayların sertliğini karşılaştırın.',
    steps: [
      'Tahmin Et: Aynı ağırlık asıldığında daha çok uzayan yayın yay sabiti k daha mı büyüktür, daha mı küçüktür?',
      'Gözle: Farklı yayları seç; asılan kütle ve ek kuvveti adım adım artırarak kuvvet–uzama (F–x) grafiğinin eğimini ölç.',
      'Açıkla: F–x grafiğinin eğiminin yay sertliğini (k) nasıl verdiğini ve Hooke yasasının doğrusal ilişkisini açıkla.'
    ],
    misconception: 'Aynı kuvvet altında daha çok uzayan yayın daha sert veya yay sabitinin daha büyük olduğu sanılır; oysa sert yay aynı kuvvette daha az uzar ve grafiği daha diktir.',
    boundary: 'Tüm yaylar esneklik sınırları içinde ve kütlesiz kabul edilmiştir; hava direnci ihmal edilir ve sistem denge konumuna sönümlü salınımla yerleşir.',
    legend: [
      { color: PALETTE.cyan, label: 'Yay A (Yumuşak)' },
      { color: PALETTE.indigo, label: 'Yay B (Orta)' },
      { color: PALETTE.amber, label: 'Yay C (Sert)' },
      { color: PALETTE.red, label: 'Uygulanan ve Yay Kuvveti' }
    ],
    controls: [
      {
        id: 'yay',
        type: 'select',
        label: 'Yay Seçimi',
        default: 'a',
        options: [
          { value: 'a', label: 'Yay A (Yumuşak)' },
          { value: 'b', label: 'Yay B (Orta)' },
          { value: 'c', label: 'Yay C (Sert)' }
        ]
      },
      { id: 'kutle', label: 'Asılan Kütle', min: 0.2, max: 3.0, step: 0.1, default: 1.0, unit: 'kg' },
      { id: 'cekme', label: 'Ek Kuvvet', min: 0, max: 20, step: 1, default: 0, unit: 'N' }
    ],
    presets: [
      { label: 'Yay A', values: { yay: 'a', kutle: 1.0, cekme: 0 } },
      { label: 'Yay B', values: { yay: 'b', kutle: 1.0, cekme: 0 } },
      { label: 'Yay C', values: { yay: 'c', kutle: 2.5, cekme: 10 } }
    ],
    probe: {
      question: 'Aynı kütle asıldığında Yay A, Yay B’den daha fazla uzuyorsa hangi yayın sertliği (yay sabiti) daha büyüktür ve grafiği nasıldır?',
      options: [
        'İki yayın yay sabiti eşittir; yalnızca boyları farklıdır.',
        'Yay sabiti asılan kütleye göre değişir.',
        'Yay A daha serttir; grafiği daha yataydır.',
        'Yay B daha serttir; kuvvet-uzanım grafiği daha diktir.'
      ],
      correct: 3,
      explanation: 'Aynı kuvvette daha az uzayan Yay B şekil değiştirmeye karşı daha dirençlidir; bu nedenle kuvvet-uzanım grafiğinin eğimi daha diktir.'
    },
    init(state) {
      const sp = SPRINGS[state.yay] || SPRINGS.a;
      const eq = calcForce(state) / sp.k;
      state.ext = eq * 0.72;
      state.vel = 0;
      state._lastKey = `${state.yay}|${state.kutle}|${state.cekme}`;
    },
    onControlChange(state) {
      // Trigger natural vertical bounce toward the new equilibrium without losing continuity
      const key = `${state.yay}|${state.kutle}|${state.cekme}`;
      if (state._lastKey && state._lastKey !== key) {
        state._lastKey = key;
      }
    },
    update(state, dt) {
      const sp = SPRINGS[state.yay] || SPRINGS.a;
      const eq = calcForce(state) / sp.k;
      if (!Number.isFinite(state.ext)) state.ext = eq;
      if (!Number.isFinite(state.vel)) state.vel = 0;
      const k = sp.k;
      const m = Math.max(0.2, state.kutle || 1.0);
      const damp = 4.2;
      const totalDt = Math.min(Math.max(0, dt), 0.5);
      const sub = Math.min(80, Math.max(4, Math.ceil(totalDt / 0.004)));
      const h = totalDt / sub;
      for (let i = 0; i < sub; i++) {
        const accel = (-k * (state.ext - eq) - damp * state.vel) / m;
        state.vel += accel * h;
        state.ext += state.vel * h;
      }
      state.ext = clamp(state.ext, 0, 2.8);
    },
    render2D(lab, state) {
      lab.setView(0.25, -0.1, 12.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const activeKey = state.yay in SPRINGS ? state.yay : 'a';
      const activeSpring = SPRINGS[activeKey];
      const force = calcForce(state);
      const eqExt = force / activeSpring.k;
      const curExt = Number.isFinite(state.ext) ? state.ext : eqExt;

      const benchY = -2.95;
      const gantryTopY = 2.68;
      const anchorY = 2.42;
      const naturalLen = 1.25;
      const visScale = 1.15; // meters to world units for crisp visibility

      // Grounded laboratory bench + end-cap leveling feet
      lab.drawLabBench(benchY, -5.6, 5.8, { thickness: 0.36, ticks: false });
      ctx.save();
      for (const fx of [-5.25, 5.45]) {
        const pf = lab.toScreen(fx, benchY - 0.36);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(pf.x - 10, pf.y, 20, 7);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(pf.x, pf.y + 3.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Anodized aluminum vertical gantry frame for the 3 test springs
      const gLeft = -4.65;
      const gRight = 1.15;
      ctx.save();
      const drawPost = (wx) => {
        const pTop = lab.toScreen(wx, gantryTopY + 0.12);
        const pBot = lab.toScreen(wx, benchY);
        const postGrad = ctx.createLinearGradient(pTop.x - 6, 0, pTop.x + 6, 0);
        postGrad.addColorStop(0, '#334155');
        postGrad.addColorStop(0.4, '#cbd5e1');
        postGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = postGrad;
        ctx.fillRect(pTop.x - 5, pTop.y, 10, pBot.y - pTop.y);
        // Base flange
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(pBot.x - 16, pBot.y - 9, 32, 9, [3, 3, 0, 0]);
        ctx.fill();
      };
      drawPost(gLeft);
      drawPost(gRight);

      // Horizontal anodized gantry crossbar
      const barL = lab.toScreen(gLeft - 0.15, gantryTopY);
      const barR = lab.toScreen(gRight + 0.15, anchorY);
      const barGrad = ctx.createLinearGradient(0, barL.y, 0, barR.y);
      barGrad.addColorStop(0, '#64748b');
      barGrad.addColorStop(0.35, '#e2e8f0');
      barGrad.addColorStop(1, '#334155');
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(barL.x, barL.y, barR.x - barL.x, barR.y - barL.y, 4);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Graduated vertical ruler mounted next to active spring bay
      const rulerX = 0.85;
      const rTop = lab.toScreen(rulerX, anchorY - naturalLen);
      const rBot = lab.toScreen(rulerX, benchY + 0.15);
      ctx.fillStyle = lab.isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(241, 245, 249, 0.9)';
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1;
      ctx.fillRect(rTop.x - 10, rTop.y, 20, rBot.y - rTop.y);
      ctx.strokeRect(rTop.x - 10, rTop.y, 20, rBot.y - rTop.y);

      // Centimeter/decimeter tick marks down from unloaded equilibrium line
      ctx.strokeStyle = c.textMuted;
      ctx.fillStyle = c.textMuted;
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      for (let mVal = 0; mVal <= 2.4; mVal += 0.2) {
        const wy = anchorY - naturalLen - mVal * visScale;
        if (wy < benchY + 0.25) break;
        const tp = lab.toScreen(rulerX, wy);
        const major = Math.round(mVal * 10) % 4 === 0;
        ctx.beginPath();
        ctx.moveTo(tp.x - 10, tp.y);
        ctx.lineTo(tp.x - (major ? 1 : 5), tp.y);
        ctx.stroke();
        if (major) {
          ctx.fillText(`${fmt(mVal, 1)}m`, tp.x - 13, tp.y + 3);
        }
      }

      // Dashed unloaded reference line across all three springs
      const unlY = anchorY - naturalLen;
      const uL = lab.toScreen(gLeft + 0.25, unlY);
      const uR = lab.toScreen(rulerX, unlY);
      ctx.strokeStyle = c.textMuted;
      ctx.globalAlpha = 0.45;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(uL.x, uL.y);
      ctx.lineTo(uR.x, uR.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      lab.queueLabel('Yüksüz Konum', rulerX - 1.05, unlY + (lab.width < 520 ? 0.95 : 0.24), { color: c.textMuted });

      // Draw all three calibrated test springs side-by-side
      for (const key of ['a', 'b', 'c']) {
        const sp = SPRINGS[key];
        const isAct = key === activeKey;
        const ext = isAct ? curExt : force / sp.k;
        const endY = clamp(anchorY - naturalLen - ext * visScale, benchY + 0.55, unlY);

        // Brass mounting clamp on gantry
        const clP = lab.toScreen(sp.x, anchorY);
        ctx.save();
        ctx.fillStyle = isAct ? '#f59e0b' : '#64748b';
        ctx.beginPath();
        ctx.roundRect(clP.x - 10, clP.y - 4, 20, 9, 2);
        ctx.fill();
        ctx.restore();

        // Helical spring anchored cleanly to gantry clamp and exact top of mass/ghost block
        const massH = 0.62;
        const massW = 0.84;
        const ghostH = 0.36;
        const ghostW = 0.52;
        const springBottomY = isAct ? endY + massH * 0.5 : endY + ghostH * 0.5;
        ctx.save();
        ctx.globalAlpha = isAct ? 1.0 : 0.42;
        lab.drawSpring(sp.x, anchorY - 0.04, sp.x, springBottomY, sp.coils, isAct ? 0.42 : 0.34, sp.color);
        ctx.restore();

        if (isAct) {
          // Calibrated brass test mass block
          const massY = endY;
          lab.drawBlock(sp.x, massY, massW, massH, {
            color: sp.color,
            label: `${fmt(state.kutle, 1)} kg`
          });

          // Direct drag handle on mass block to pull downward and adjust force
          lab.registerHandle('spring_pull', sp.x, massY, (_wx, wy) => {
            const targetEnd = clamp(wy, benchY + 0.55, unlY);
            const targetExt = (anchorY - naturalLen - targetEnd) / visScale;
            const totalReqForce = targetExt * activeSpring.k;
            const extraForce = clamp(Math.round(totalReqForce - state.kutle * CONST.g), 0, 20);
            state.cekme = extraForce;
            state.ext = clamp((state.kutle * CONST.g + extraForce) / activeSpring.k, 0, 2.8);
            state.vel = 0;
            if (state.syncUI) state.syncUI();
          }, { radius: 22, color: PALETTE.red, hint: 'Aşağı Çek / Ölç' });

          // Force vectors on active mass (clean lateral offset so labels never collide with spring or block)
          const fScale = 0.045;
          const fLen = clamp(force * fScale, 0.28, 1.45);
          lab.drawVector(sp.x - 0.56, massY, 0, -fLen, { color: PALETTE.red, label: 'Çekme' });
          const fSpringLen = clamp(curExt * activeSpring.k * fScale, 0.25, 1.45);
          lab.drawVector(sp.x + 0.56, massY + 0.22, 0, fSpringLen, { color: PALETTE.emerald, label: 'Yay Kuvveti' });

          // Extension callout bracket (placed on left for Spring C so it never collides with ruler ticks)
          const bracketX = key === 'c' ? sp.x - 0.72 : sp.x + 0.72;
          lab.drawCord(bracketX, unlY, bracketX, massY, sp.color);
          lab.queueLabel(`${sp.name} (Seçili)`, sp.x, gantryTopY + 0.34, { color: sp.color });
          lab.queueLabel(`Uzanım ${fmt(eqExt, 2)} m`, sp.x, benchY + 0.34, { color: sp.color });
        } else {
          // Reference ghost weight showing where this spring stretches under the SAME load
          const gTL = lab.toScreen(sp.x - ghostW * 0.5, endY + ghostH * 0.5);
          const gBR = lab.toScreen(sp.x + ghostW * 0.5, endY - ghostH * 0.5);
          ctx.save();
          ctx.globalAlpha = 0.48;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.roundRect(gTL.x, gTL.y, gBR.x - gTL.x, gBR.y - gTL.y, 4);
          ctx.fill();
          ctx.strokeStyle = lab.isDark ? '#ffffff' : '#0f172a';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
          lab.queueLabel(`${sp.name}`, sp.x, gantryTopY + 0.34, { color: c.textMuted });
        }
      }

      // Right Studio Panel: Live Kuvvet - Uzanım Oscilloscope Comparison Plot
      const pTL = lab.toScreen(1.55, 2.65);
      const pBR = lab.toScreen(5.85, -0.35);
      const pw = pBR.x - pTL.x;
      const ph = pBR.y - pTL.y;
      ctx.save();
      const darkPlot = lab.isDark;
      ctx.fillStyle = darkPlot ? 'rgba(0, 0, 0, 0.34)' : 'rgba(15, 23, 42, 0.08)';
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y + 3, pw, ph, 9);
      ctx.fill();
      const plotBg = ctx.createLinearGradient(0, pTL.y, 0, pTL.y + ph);
      if (darkPlot) {
        plotBg.addColorStop(0, 'rgba(15, 23, 42, 0.92)');
        plotBg.addColorStop(1, 'rgba(8, 13, 25, 0.95)');
      } else {
        plotBg.addColorStop(0, '#ffffff');
        plotBg.addColorStop(1, '#f7faf9');
      }
      ctx.fillStyle = plotBg;
      ctx.strokeStyle = darkPlot ? 'rgba(148, 163, 184, 0.32)' : '#b9cbc7';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, pw, ph, 9);
      ctx.fill();
      ctx.stroke();

      const gx0 = pTL.x + 36;
      const gy0 = pBR.y - 26;
      const gw = pw - 52;
      const gh = ph - 48;

      // Grid lines
      ctx.strokeStyle = darkPlot ? 'rgba(148, 163, 184, 0.16)' : 'rgba(100, 116, 139, 0.18)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const y = gy0 - (gh * i) / 4;
        const x = gx0 + (gw * i) / 4;
        ctx.beginPath();
        ctx.moveTo(gx0, y); ctx.lineTo(gx0 + gw, y);
        ctx.moveTo(x, gy0); ctx.lineTo(x, gy0 - gh);
        ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = darkPlot ? '#94a3b8' : '#475569';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx0, gy0 - gh); ctx.lineTo(gx0, gy0); ctx.lineTo(gx0 + gw, gy0);
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = darkPlot ? '#cbd5e1' : '#0f172a';
      ctx.font = '700 10px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Kuvvet – Uzanım Grafiği', pTL.x + pw * 0.5, pTL.y + 14);
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillText('Uzanım (m)', gx0 + gw * 0.5, pBR.y - 7);
      ctx.save();
      ctx.translate(pTL.x + 12, gy0 - gh * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('Kuvvet (N)', 0, 0);
      ctx.restore();

      const maxX = 2.6;
      const maxF = 55;
      for (const key of ['a', 'b', 'c']) {
        const sp = SPRINGS[key];
        const isAct = key === activeKey;
        const endX = Math.min(maxX, maxF / sp.k);
        const endF = endX * sp.k;
        ctx.strokeStyle = sp.color;
        ctx.globalAlpha = isAct ? 1.0 : 0.45;
        ctx.lineWidth = isAct ? 2.8 : 1.5;
        ctx.setLineDash(isAct ? [] : [4, 3]);
        ctx.beginPath();
        ctx.moveTo(gx0, gy0);
        ctx.lineTo(gx0 + (endX / maxX) * gw, gy0 - (endF / maxF) * gh);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Subtle ½kx² elastic potential energy triangle fill under active spring working point
      const dotX = gx0 + clamp(eqExt / maxX, 0, 1) * gw;
      const dotY = gy0 - clamp(force / maxF, 0, 1) * gh;
      ctx.save();
      ctx.globalAlpha = darkPlot ? 0.16 : 0.12;
      ctx.fillStyle = activeSpring.color;
      ctx.beginPath();
      ctx.moveTo(gx0, gy0);
      ctx.lineTo(dotX, dotY);
      ctx.lineTo(dotX, gy0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Live glowing operating dot on active spring curve with guide crosshair
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = activeSpring.color;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(dotX, gy0);
      ctx.lineTo(dotX, dotY);
      ctx.moveTo(gx0, dotY);
      ctx.lineTo(dotX, dotY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = activeSpring.color;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = activeSpring.color;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // Analog Dynamometer Dial below oscilloscope
      lab.drawAnalogGauge(3.7, -1.7, 0.78, force, 50, 'Kuvvet', 'N', PALETTE.red, false);
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0.85, 2.85, 6.7], [-0.4, 1.75, 0]);
      vp.makeStudioBench(7.4, 2.5, 0);

      const ironMat = vp.pbr ? vp.pbr('castIron') : vp.track(new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.55 }));
      const darkSteelMat = vp.pbr ? vp.pbr('darkSteel') : ironMat;
      const postMat = vp.pbr ? vp.pbr('chrome') : ironMat;
      const steelMat = vp.pbr ? vp.pbr('steel') : ironMat;
      const brassMat = vp.pbr ? vp.pbr('brass') : ironMat;
      const knurlMat = vp.pbr ? vp.pbr('knurledBrass') : brassMat;
      const PhysicalMat = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

      // Grounded twin machined gantry posts with bolted cast-iron flanges & turned brass collars
      [-3.3, 2.5].forEach((px) => {
        const postGrp = new THREE.Group();
        const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.62, 0.085, 0.72)), ironMat);
        foot.position.set(0, 0.0425, 0);
        foot.castShadow = true;
        foot.receiveShadow = true;
        const footStep = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.50, 0.03, 0.58)), darkSteelMat);
        footStep.position.set(0, 0.095, 0);
        addCornerBolts(THREE, (o) => vp.track(o), postGrp, 0.23, 0.27, 0.095, 0.022, brassMat);

        const baseCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.115, 0.145, 0.14, 24)), brassMat);
        baseCollar.position.set(0, 0.16, 0);
        const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.064, 0.064, 3.82, 24)), postMat);
        post.position.set(0, 1.98, 0);
        post.castShadow = true;
        const topCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.105, 0.105, 0.12, 24)), knurlMat);
        topCollar.position.set(0, 3.74, 0);
        const finial = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.095, 0.08, 22)), brassMat);
        finial.position.set(0, 3.98, 0);

        postGrp.add(foot, footStep, baseCollar, post, topCollar, finial);
        postGrp.position.set(px, 0, 0);
        vp.simRoot.add(postGrp);
      });

      // Machined anodized I-beam crossbar + brass end caps
      const barGrp = new THREE.Group();
      const topBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.32, 0.19, 0.34)), ironMat);
      topBar.castShadow = true;
      topBar.receiveShadow = true;
      const topRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.18, 0.028, 0.37)), brassMat);
      topRail.position.y = 0.095;
      const botRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.18, 0.024, 0.36)), darkSteelMat);
      botRail.position.y = -0.095;
      barGrp.add(topBar, topRail, botRail);
      barGrp.position.set(-0.4, 3.86, 0);
      vp.simRoot.add(barGrp);

      // Grounded vertical metric scale pillar (fixes floating sideways ruler!)
      const scaleGrp = new THREE.Group();
      const scaleFoot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.36, 0.075, 0.34)), ironMat);
      scaleFoot.position.set(0, 0.0375, 0);
      scaleFoot.castShadow = true;
      addCornerBolts(THREE, (o) => vp.track(o), scaleGrp, 0.12, 0.11, 0.082, 0.016, brassMat);

      let vScaleMat = steelMat;
      if (typeof document !== 'undefined') {
        const scCanvas = document.createElement('canvas');
        scCanvas.width = 128;
        scCanvas.height = 1024;
        const g = scCanvas.getContext('2d');
        if (g) {
          const bg = g.createLinearGradient(0, 0, 128, 0);
          bg.addColorStop(0, '#cbd5e1');
          bg.addColorStop(0.5, '#f1f5f9');
          bg.addColorStop(1, '#94a3b8');
          g.fillStyle = bg;
          g.fillRect(0, 0, 128, 1024);
          g.fillStyle = '#0f172a';
          g.fillRect(0, 0, 5, 1024);
          g.fillRect(123, 0, 5, 1024);
          g.font = 'bold 26px ui-monospace, Menlo, monospace';
          g.textAlign = 'right';
          g.textBaseline = 'middle';
          for (let i = 0; i <= 100; i++) {
            const y = 36 + (i / 100) * 952;
            const maj = i % 10 === 0;
            const mid = i % 5 === 0 && !maj;
            const len = maj ? 44 : mid ? 28 : 16;
            g.fillStyle = maj ? '#0f172a' : '#475569';
            g.fillRect(6, y - (maj ? 2 : 1), len, maj ? 4 : 2);
            if (maj) g.fillText(`${i}`, 114, y);
          }
          const scTex = vp.track(new THREE.CanvasTexture(scCanvas));
          if ('colorSpace' in scTex && THREE.SRGBColorSpace) scTex.colorSpace = THREE.SRGBColorSpace;
          vScaleMat = vp.track(new PhysicalMat({
            color: 0xffffff,
            map: scTex,
            metalness: 0.42,
            roughness: 0.30,
            clearcoat: 0.25,
            envMapIntensity: 1.1
          }));
        }
      }
      const scaleBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 3.68, 0.045)), darkSteelMat);
      scaleBody.position.set(0, 1.90, 0);
      scaleBody.castShadow = true;
      const scaleFace = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.20, 3.60)), vScaleMat);
      scaleFace.position.set(0, 1.90, 0.025);
      const scaleBracket = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.08, 0.22)), brassMat);
      scaleBracket.position.set(0, 3.74, 0.09);
      scaleGrp.add(scaleBody, scaleFace, scaleBracket);
      scaleGrp.position.set(2.12, 0, -0.18);
      vp.simRoot.add(scaleGrp);

      // Build CNC-turned slotted brass weight Lathe geometry once
      const weightPts = [
        new THREE.Vector2(0, -0.28),
        new THREE.Vector2(0.32, -0.28),
        new THREE.Vector2(0.34, -0.23),
        new THREE.Vector2(0.30, -0.18),
        new THREE.Vector2(0.30, 0.16),
        new THREE.Vector2(0.33, 0.21),
        new THREE.Vector2(0.24, 0.26),
        new THREE.Vector2(0.075, 0.26),
        new THREE.Vector2(0.065, 0.34),
        new THREE.Vector2(0.10, 0.38),
        new THREE.Vector2(0, 0.39)
      ];
      const weightGeo = THREE.LatheGeometry
        ? vp.track(new THREE.LatheGeometry(weightPts, 36))
        : vp.track(new THREE.CylinderGeometry(0.30, 0.32, 0.56, 28));

      const springItems = {};
      for (const [key, xPos] of [['a', -2.2], ['b', -0.4], ['c', 1.4]]) {
        const sp = SPRINGS[key];
        const pts = [];
        const segs = sp.coils * 18;
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const a = u * sp.coils * Math.PI * 2;
          const endTaper = u < 0.05 ? u / 0.05 : (u > 0.95 ? (1 - u) / 0.05 : 1);
          const rr = 0.20 * (0.28 + 0.72 * endTaper);
          pts.push(new THREE.Vector3(Math.cos(a) * rr, u - 0.5, Math.sin(a) * rr));
        }
        const geo = vp.track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, 0.025, 12, false));
        // Anodized spring steel: high contrast metallic tone readable on both light and dark backdrops
        const springCol = new THREE.Color(sp.hex).lerp(new THREE.Color(0x334155), 0.22);
        const mat = vp.track(new PhysicalMat({
          color: springCol,
          metalness: 0.72,
          roughness: 0.28,
          clearcoat: 0.25,
          clearcoatRoughness: 0.18,
          envMapIntensity: 1.25,
          transparent: true,
          opacity: 1.0
        }));
        const line = new THREE.Mesh(geo, mat);
        line.position.set(xPos, 3.2, 0);
        line.castShadow = true;
        vp.simRoot.add(line);

        // Machined brass gantry hanger clevis + knurled locking thumbscrew
        const hanger = new THREE.Group();
        const clampBlock = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.115, 0.115, 0.16, 22)), brassMat);
        const clevisRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.055, 0.016, 10, 20)), postMat);
        clevisRing.position.y = -0.10;
        const lockScrew = createKnurledThumbscrew(THREE, (o) => vp.track(o), brassMat, knurlMat, 0.04, 0.08);
        lockScrew.position.set(0, 0.02, 0.10);
        hanger.add(clampBlock, clevisRing, lockScrew);
        hanger.position.set(xPos, 3.74, 0);
        vp.simRoot.add(hanger);

        // CNC-turned brass calibrated mass weight with color-coded anodized band & top steel hook
        const massMesh = new THREE.Group();
        const massBody = new THREE.Mesh(weightGeo, brassMat);
        massBody.castShadow = true;
        massBody.receiveShadow = true;
        const colorBand = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.308, 0.308, 0.11, 32)),
          vp.track(new PhysicalMat({ color: sp.hex, metalness: 0.72, roughness: 0.24, clearcoat: 0.5, envMapIntensity: 1.3 }))
        );
        colorBand.position.y = -0.01;
        const knurlCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.104, 0.104, 0.045, 22)), knurlMat);
        knurlCap.position.y = 0.355;
        const hook = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.055, 0.015, 10, 20)), postMat);
        hook.position.y = 0.42;
        massMesh.add(massBody, colorBand, knurlCap, hook);
        vp.simRoot.add(massMesh);

        springItems[key] = { xPos, line, mat, massMesh };
      }

      const arrowDown = vp.makeArrow3D(0xef4444, 0.032);
      const arrowUp = vp.makeArrow3D(0x10b981, 0.032);
      const ctx3D = { springItems, arrowDown, arrowUp };
      this._ctx3D = ctx3D;
      const _simPtLight = new THREE.PointLight(0xfff7ed, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return ctx3D;
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.springItems) return;
      const activeKey = state.yay in SPRINGS ? state.yay : 'a';
      const force = calcForce(state);
      const topY = 3.74;
      const natLen = 1.05;

      for (const key of ['a', 'b', 'c']) {
        const sp = SPRINGS[key];
        const item = ctx3D.springItems[key];
        const isAct = key === activeKey;
        const ext = isAct ? (Number.isFinite(state.ext) ? state.ext : force / sp.k) : force / sp.k;
        const botY = clamp(topY - natLen - ext * 0.92, 0.55, topY - natLen);
        const sLen = Math.max(0.3, topY - botY);

        item.mat.opacity = isAct ? 1.0 : 0.72;
        item.line.scale.y = sLen;
        item.line.position.set(item.xPos, (topY + botY) * 0.5, 0);
        item.massMesh.visible = isAct;
        if (isAct) {
          const mScale = 0.78 + (state.kutle / 3.0) * 0.42;
          const mScaleY = 0.88 + (state.kutle / 3.0) * 0.28;
          item.massMesh.scale.set(mScale, mScaleY, mScale);
          item.massMesh.position.set(item.xPos, botY - 0.40 * mScaleY, 0);
          const fLen = clamp(force * 0.035, 0.25, 1.3);
          ctx3D.arrowDown.set([item.xPos - 0.36, botY - 0.40 * mScaleY, 0.36], [0, -fLen, 0]);
          ctx3D.arrowUp.set([item.xPos + 0.36, botY - 0.40 * mScaleY, 0.36], [0, fLen, 0]);
        }
      }
    },
    render3D(vp, ctxOrState, maybeState) {
      const hasSecond = maybeState && typeof maybeState === 'object';
      const ctx3D = hasSecond ? (ctxOrState?.springItems ? ctxOrState : (maybeState?.springItems ? maybeState : (this._ctx3D || vp?._ctx3D))) : (this._ctx3D || vp?._ctx3D);
      const state = hasSecond ? (ctxOrState?.springItems ? maybeState : ctxOrState) : ctxOrState;
      if (!ctx3D || !state) return;
      this.update3D(vp, ctx3D, state);
    },
    measure(state) {
      const activeKey = state.yay in SPRINGS ? state.yay : 'a';
      const sp = SPRINGS[activeKey];
      const force = calcForce(state);
      const eqExt = force / sp.k;
      const ratio = eqExt > 1e-6 ? force / eqExt : sp.k;

      return {
        metrics: [
          { label: 'Seçili Yay', value: sp.name, unit: '' },
          { label: 'Toplam Kuvvet', value: fmt(force, 2), unit: 'N' },
          { label: 'Denge Uzanımı', value: fmt(eqExt, 3), unit: 'm' },
          { label: 'Yay Sabiti', value: fmt(ratio, 1), unit: 'N/m' }
        ],
        headers: ['Yay', 'Kütle (kg)', 'Toplam Kuvvet (N)', 'Uzanım (m)', 'Yay Sabiti (N/m)'],
        row: [sp.name, fmt(state.kutle, 1), fmt(force, 2), fmt(eqExt, 3), fmt(sp.k, 0)],
        plot: {
          title: 'Kuvvet – Uzanım Grafiği',
          xLabel: 'Uzanım (m)',
          yLabel: 'F (N)',
          xMin: 0,
          xMax: 2.6,
          yMin: 0,
          yMax: 55,
          color: sp.color,
          seriesKey: activeKey,
          curveFn: (xv) => sp.k * xv,
          primaryLabel: sp.name,
          secondaryLabel: (activeKey === 'b' ? SPRINGS.a : SPRINGS.b).name,
          secondaryFn: (xv) => (activeKey === 'b' ? SPRINGS.a.k : SPRINGS.b.k) * xv,
          secondaryColor: activeKey === 'b' ? SPRINGS.a.color : SPRINGS.b.color,
          point: { x: eqExt, y: force }
        }
      };
    }
  }
];
