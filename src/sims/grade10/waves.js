/**
 * TYMM 10. Sınıf Fizik — 4. Tema: Dalgalar
 * Simülasyonlar: FİZ.10.4.1, FİZ.10.4.2, FİZ.10.4.6
 */
import { CONST, clamp, deg2rad, fmt, baseExcitationResponse, wavelength } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { addBench, addContactAO, addInstrumentDisplay, customMat, orientCylinderSegment, pbrMat } from '../../core/rigs3d_helpers.js';

// Limit longitudinal strain so the displacement map preserves particle order.
function displacementAmplitude(state, k) {
  return state.waveType === 'longitudinal' ? Math.min(state.A, 0.8 / k) : state.A;
}

function oscillationReading(time, angularFrequency) {
  const period = 2 * Math.PI / angularFrequency;
  const cycles = Math.floor(time / period + 1e-9);
  return { cycles, period: cycles > 0 ? fmt(period, 2) : '—' };
}

export const GRADE10_WAVES = [
  /* =========================================================================
   * FİZ.10.4.1 — Periyodik Hareket: Basit Sarkaç ve Yaylı Osilatör
   * ========================================================================= */
  {
    code: 'FİZ.10.4.1',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: true,
    title: 'Basit Sarkaç ve Yay Sarkacı',
    skill: 'FBAB8 • Periyot, Frekans ve Eşzamanlılık',
    outcome: 'Titreşim, periyot (T), frekans (f) ve genlik (A) kavramlarını basit sarkaç ve yay-kütle osilatörü üzerinde karşılaştırarak açıklar.',
    context: 'Mekanik saat sarkacı ile süspansiyon yaylı kütlesinin periyodik hareketlerini yan yana eşzamanlı gözlemleyip aynı periyoda ayarlamak.',
    steps: [
      'Tahmin Et: Kütleyi iki katına çıkardığında basit sarkacın ve yaylı sistemin periyotları için ne beklersin?',
      'Gözle: İp uzunluğu, sarkaç kütlesi, yay kütlesi, yay sertliği ve genlikleri ayrı ayrı değiştirerek iki sistemin periyotlarını karşılaştır.',
      'Açıkla: Her iki salınım sisteminin periyodunu belirleyen ve etkilemeyen değişkenleri gözlem verilerinle özetle.'
    ],
    misconception: 'İki sistemde aynı süre boyunca saydığın salınımları nasıl karşılaştırırsın?',
    boundary: 'Sarkaç küçük açılarla salınır, yay idealdir ve sönüm ihmal edilir. Sarkaç uzanımı denge noktasından salınım yayı boyunca ölçülen işaretli mesafedir. Kütle boyutları şematiktir.',
    legend: [
      { color: PALETTE.amber, label: 'Basit Sarkaç' },
      { color: PALETTE.cyan, label: 'Yaylı Sistem' },
      { color: PALETTE.emerald, label: 'Denge Konumu' }
    ],
    controls: [
      { id: 'L', label: 'İp Uzunluğu', min: 0.4, max: 3.0, step: 0.1, default: 1.5, unit: 'm' },
      { id: 'pendulumMass', label: 'Sarkaç Kütlesi', min: 0.5, max: 5, step: 0.25, default: 1.5, unit: 'kg' },
      { id: 'm', label: 'Yay Kütlesi', min: 0.5, max: 5.0, step: 0.25, default: 1.5, unit: 'kg' },
      { id: 'k', label: 'Yay Sertliği', min: 5, max: 60, step: 1, default: 15, unit: 'N/m' },
      { id: 'A', label: 'Yay Genliği', min: 0.3, max: 1.1, step: 0.1, default: 0.7, unit: 'm' },
      { id: 'theta0', label: 'Sarkaç Açısal Genliği', min: 3, max: 15, step: 1, default: 11, unit: '°' }
    ],
    presets: [
      { label: 'Eşzamanlı', values: { L: 0.9, m: 2.75, k: 30, A: 0.7 } },
      { label: 'Hızlı Yay', values: { L: 2.6, m: 0.75, k: 45, A: 0.7 } },
      { label: 'Hızlı Sarkaç', values: { L: 0.5, m: 4.0, k: 12, A: 0.8 } }
    ],
    probe: {
      question: 'Basit sarkacın ipi uzatıldığında bir tam salınımın süresi nasıl değişir?',
      options: ['Kısalır.', 'Uzar.', 'Aynı kalır.', 'Sarkaç durur.'],
      correct: 1,
      explanation: 'Daha uzun ipli sarkaç bir tam salınımı daha uzun sürede tamamlar.'
    },
    onControlChange(state) {
      state.simT = 0;
    },
    init(state) {
      state.simT = 0;
    },
    update(state, dt) {
      state.simT += dt;
    },
    render2D(lab, state) {
      lab.setView(0, 0.2, 12.5);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const t = state.simT;
      const wP = Math.sqrt(CONST.g / state.L);
      const wS = Math.sqrt(state.k / state.m);
      const theta0 = deg2rad(state.theta0);
      const theta = theta0 * Math.cos(wP * t);
      const yDisp = state.A * Math.cos(wS * t);

      // Photorealistic lab mounting rail (top) & bench base (bottom) with frame posts
      lab.drawLabBench(3.15, -5.4, 5.4, { thickness: 0.35, ticks: true });
      lab.drawLabBench(-2.9, -5.6, 5.6, { thickness: 0.36 });

      const pPostLT = lab.toScreen(-5.1, 2.8);
      const pPostLB = lab.toScreen(-5.1, -2.9);
      const pPostRT = lab.toScreen(5.1, 2.8);
      const pPostRB = lab.toScreen(5.1, -2.9);
      ctx.save();
      // Brushed cylindrical steel gantry columns with mounting flanges
      for (const [ptT, ptB] of [[pPostLT, pPostLB], [pPostRT, pPostRB]]) {
        const colW = 7;
        const colH = Math.max(8, ptB.y - ptT.y);
        const colG = ctx.createLinearGradient(ptT.x - colW * 0.5, 0, ptT.x + colW * 0.5, 0);
        colG.addColorStop(0, '#334155');
        colG.addColorStop(0.35, '#cbd5e1');
        colG.addColorStop(0.65, '#64748b');
        colG.addColorStop(1, '#1e293b');
        ctx.fillStyle = colG;
        ctx.fillRect(ptT.x - colW * 0.5, ptT.y, colW, colH);
        // Top & bottom collar flanges
        ctx.fillStyle = '#334155';
        ctx.fillRect(ptT.x - 8, ptT.y - 2, 16, 6);
        ctx.fillRect(ptB.x - 9, ptB.y - 5, 18, 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(ptT.x - 7, ptT.y - 1, 14, 1);
      }

      // --- LEFT: Simple Pendulum (pivot at x = -2.8, y = 2.8) ---
      const px0 = -2.8;
      const py0 = 2.8;
      const visL = state.L * 1.45;
      const bobX = px0 + visL * Math.sin(theta);
      const bobY = py0 - visL * Math.cos(theta);

      // Equilibrium vertical dashed line O
      const pO1 = lab.toScreen(px0, py0);
      const pO2 = lab.toScreen(px0, py0 - visL - 0.5);
      ctx.strokeStyle = PALETTE.emerald;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pO1.x, pO1.y);
      ctx.lineTo(pO2.x, pO2.y);
      ctx.stroke();

      // -A and +A arc limits
      ctx.strokeStyle = PALETTE.amber;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(pO1.x, pO1.y, visL * lab.scale, Math.PI * 0.5 - theta0, Math.PI * 0.5 + theta0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.restore();

      lab.drawCord(px0, py0, bobX, bobY, c.metal);
      // Brass pivot bearing housing and angular protractor scale at top
      const pPiv = lab.toScreen(px0, py0);
      ctx.save();
      // Subtle translucent protractor degree arc with engraved degree ticks
      ctx.fillStyle = lab.isDark ? 'rgba(30, 41, 59, 0.72)' : 'rgba(226, 232, 240, 0.85)';
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(pPiv.x, pPiv.y, 26, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.42)' : 'rgba(30, 41, 59, 0.38)';
      for (let d = -75; d <= 75; d += 15) {
        const a = Math.PI * 0.5 + (d * Math.PI) / 180;
        const inner = d % 30 === 0 ? 19 : 22;
        ctx.lineWidth = d % 30 === 0 ? 1.1 : 0.7;
        ctx.beginPath();
        ctx.moveTo(pPiv.x + Math.cos(a) * inner, pPiv.y + Math.sin(a) * inner);
        ctx.lineTo(pPiv.x + Math.cos(a) * 25.5, pPiv.y + Math.sin(a) * 25.5);
        ctx.stroke();
      }

      // Anodized top clamp block with metallic bevel
      const clG = ctx.createLinearGradient(0, pPiv.y - 9, 0, pPiv.y + 3);
      clG.addColorStop(0, '#475569');
      clG.addColorStop(1, '#1e293b');
      ctx.fillStyle = clG;
      lab._roundRect(ctx, pPiv.x - 14, pPiv.y - 9, 28, 12, 3);
      ctx.fill();
      ctx.strokeStyle = c.metalLight;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(pPiv.x - 11, pPiv.y - 8);
      ctx.lineTo(pPiv.x + 11, pPiv.y - 8);
      ctx.stroke();

      // Radial-shaded turned brass pivot pin
      const pvG = ctx.createRadialGradient(pPiv.x - 1.5, pPiv.y - 1.5, 0.5, pPiv.x, pPiv.y, 5.2);
      pvG.addColorStop(0, '#fef3c7');
      pvG.addColorStop(0.55, '#d97706');
      pvG.addColorStop(1, '#78350f');
      ctx.fillStyle = pvG;
      ctx.beginPath();
      ctx.arc(pPiv.x, pPiv.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.restore();
      const pendulumMass = state.pendulumMass ?? 1.5;
      const bobPx = 12 + 3 * Math.cbrt(pendulumMass);
      const pBobSc = lab.toScreen(bobX, bobY);
      const bobSpriteDrawn = drawSimSprite(ctx, 'brass_bob', pBobSc.x, pBobSc.y - bobPx * 0.14, 0, {
        targetH: bobPx * 2.35,
        anchorY: 'center',
        angle: -theta,
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 4
      });
      if (!bobSpriteDrawn) {
        lab.drawMechanicsBody(bobX, bobY, 0, { color: PALETTE.amber, minPx: bobPx });
      }
      lab.registerHandle('L_drag', bobX, bobY, (wx, wy) => {
        const dx = wx - px0;
        const dy = py0 - wy;
        const dist = Math.hypot(dx, dy);
        state.L = clamp(Math.round((dist / 1.45) * 10) / 10, 0.4, 3.0);
        const angDeg = Math.abs((Math.atan2(dx, Math.max(0.1, dy)) * 180) / Math.PI);
        if (angDeg >= 3) state.theta0 = clamp(Math.round(angDeg), 3, 15);
        state.simT = 0;
        state.syncUI?.();
      }, { color: PALETTE.amber, hint: 'L / θ₀' });

      lab.queueLabel('O', px0, py0 - visL - 0.7, { color: PALETTE.emerald });
      lab.queueLabel('−θ₀', px0 - visL * Math.sin(theta0) - 0.35, py0 - visL * Math.cos(theta0), { color: PALETTE.amber });
      lab.queueLabel('+θ₀', px0 + visL * Math.sin(theta0) + 0.35, py0 - visL * Math.cos(theta0), { color: PALETTE.amber });

      // Tangential velocity vector on pendulum
      const vTan = -state.L * theta0 * wP * Math.sin(wP * t);
      if (Math.abs(vTan) > 0.15) {
        const sc = 0.45;
        lab.drawVector(bobX, bobY, vTan * Math.cos(theta) * sc, vTan * Math.sin(theta) * sc, {
          color: PALETTE.amber,
          label: 'v_s'
        });
      }

      // --- RIGHT: Spring-Mass Oscillator (anchor at x = 2.8, y = 2.8) ---
      const sx0 = 2.8;
      const syEq = 0.2;
      const blockY = syEq + yDisp;

      // O, +A, -A horizontal guide lines
      ctx.save();
      [
        { y: syEq, color: PALETTE.emerald, lbl: 'O' },
        { y: syEq + state.A, color: PALETTE.cyan, lbl: '+A' },
        { y: syEq - state.A, color: PALETTE.cyan, lbl: '-A' }
      ].forEach((ln) => {
        const p1 = lab.toScreen(sx0 - 1.5, ln.y);
        const p2 = lab.toScreen(sx0 + 1.5, ln.y);
        ctx.strokeStyle = ln.color;
        ctx.globalAlpha = ln.lbl === 'O' ? 0.6 : 0.35;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        lab.queueLabel(ln.lbl, sx0 + 1.8, ln.y, { color: ln.color });
      });
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.restore();

      lab.drawSpring(sx0, 2.8, sx0, blockY + 0.45, 11, 0.48, PALETTE.cyan);
      const pMassTop = lab.toScreen(sx0, blockY + 0.45);
      const massH = clamp(0.98 * lab.scale, 44, 78);
      const springMassDrawn = drawSimSprite(ctx, 'brass_weight', pMassTop.x, pMassTop.y - 4, 0, {
        targetH: massH,
        anchorY: 'top',
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 4
      });
      if (!springMassDrawn) {
        lab.drawBlock(sx0, blockY, 1.1, 0.9, { color: PALETTE.cyan, label: `${state.m} kg` });
      } else {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.roundRect(pMassTop.x - 22, pMassTop.y + massH * 0.52 - 9, 44, 18, 4);
        ctx.fill();
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${state.m} kg`, pMassTop.x, pMassTop.y + massH * 0.52 + 0.5);
        ctx.restore();
      }
      lab.registerHandle('A_drag', sx0, blockY, (_wx, wy) => {
        state.A = clamp(Math.round(Math.max(0.3, Math.abs(wy - syEq)) * 10) / 10, 0.3, 1.1);
        state.simT = 0;
        state.syncUI?.();
      }, { color: PALETTE.cyan, hint: 'A' });

      // Restoring force vector F = -k·y
      const fRest = -state.k * yDisp;
      if (Math.abs(fRest) > 0.5) {
        lab.drawVector(sx0 - 0.85, blockY, 0, clamp(fRest * 0.045, -1.8, 1.8), {
          color: PALETTE.red,
          label: 'F'
        });
      }
    },
    measure(state) {
      const t = state.simT;
      const wP = Math.sqrt(CONST.g / state.L);
      const wS = Math.sqrt(state.k / state.m);
      const pendulum = oscillationReading(t, wP);
      const spring = oscillationReading(t, wS);
      const yNow = state.A * Math.cos(wS * t);
      const pendulumArc = (tt) => state.L * deg2rad(state.theta0) * Math.cos(wP * tt);
      const tWindow = 6;
      const t0 = Math.floor(t / tWindow) * tWindow;

      return {
        metrics: [
          { label: 'Geçen süre', value: fmt(t, 2), unit: 's' },
          { label: 'Sarkaç salınım sayısı', value: pendulum.cycles, unit: '' },
          { label: 'Sarkaç periyodu', value: pendulum.period, unit: pendulum.cycles ? 's' : '' },
          { label: 'Yay salınım sayısı', value: spring.cycles, unit: '' },
          { label: 'Yay periyodu', value: spring.period, unit: spring.cycles ? 's' : '' }
        ],
        headers: ['t (s)', 'Yay uzanımı (m)', 'Sarkaç uzanımı (m)', 'İp (m)', 'Sarkaç kütlesi (kg)', 'Sarkaç periyodu (s)', 'Yay kütlesi (kg)', 'Yay sertliği (N/m)', 'Yay periyodu (s)'],
        row: [fmt(t, 2), fmt(yNow, 3), fmt(pendulumArc(t), 3),
          fmt(state.L, 1), fmt(state.pendulumMass ?? 1.5, 2), pendulum.period, fmt(state.m, 2), fmt(state.k, 0), spring.period],
        plot: {
          title: 'Uzanım - Zaman Grafiği',
          xLabel: 't (s)',
          yLabel: 'Uzanım (m)',
          xMin: t0,
          xMax: t0 + tWindow,
          yMin: -1.3,
          yMax: 1.3,
          color: PALETTE.cyan,
          primaryLabel: 'Yaylı sistem',
          curveFn: (tt) => state.A * Math.cos(wS * tt),
          secondaryFn: pendulumArc,
          secondaryColor: PALETTE.amber,
          secondaryLabel: 'Basit sarkaç',
          point: { x: t, y: yNow },
          secondaryPoint: { x: t, y: pendulumArc(t) }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0, 3.0, 7.6], [0, 1.85, 0]);
      vp.makeStudioBench(6.8, 2.4, 0);

      const frameMat = vp.pbr ? vp.pbr('darkSteel') : vp.track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.6 }));
      const steelMat = vp.pbr ? vp.pbr('steel') : frameMat;
      const brassMat = vp.pbr ? vp.pbr('brass') : frameMat;
      const castMat = pbrMat(vp, 'castIron');
      const copperMat = pbrMat(vp, 'copper');
      const rubberMat = customMat(vp, { color: 0x1e293b, roughness: 0.88, metalness: 0.08 });
      const greenLed = customMat(vp, { color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.05 });
      const addBox = (w, h, d, mat, x, y, z, parent = vp.simRoot) => {
        const m = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w, h, d)), mat);
        m.position.set(x, y, z);
        m.castShadow = m.receiveShadow = true;
        parent.add(m);
        return m;
      };
      const addCyl = (rt, rb, h, seg, mat, x, y, z, parent = vp.simRoot, rx = 0, rz = 0) => {
        const m = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        if (rz) m.rotation.z = rz;
        m.castShadow = m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      // Grounded lab gantry frame, bolted flanges, corner gussets and stabilizer rails
      addBox(5.6, 0.05, 0.18, castMat, 0, 0.025, -0.34);
      addContactAO(vp, vp.simRoot, 0, 0.004, -0.34, 5.75, 0.30);
      const footBoltGeo = vp.track(new THREE.CylinderGeometry(0.028, 0.032, 0.03, 6));
      const braceGeo = vp.track(new THREE.CylinderGeometry(0.024, 0.024, 1, 10));
      [-2.8, 2.8].forEach((px) => {
        const dir = px < 0 ? 1 : -1;
        addBox(0.65, 0.09, 0.72, frameMat, px, 0.045, 0);
        addContactAO(vp, vp.simRoot, px, 0.004, 0, 0.92, 0.96);
        for (const bx of [-0.23, 0.23]) {
          for (const bz of [-0.26, 0.26]) {
            const bolt = new THREE.Mesh(footBoltGeo, brassMat);
            bolt.position.set(px + bx, 0.105, bz);
            bolt.castShadow = bolt.receiveShadow = true;
            vp.simRoot.add(bolt);
          }
        }
        addCyl(0.095, 0.115, 0.11, 16, castMat, px, 0.145, 0);
        addCyl(0.06, 0.06, 3.88, 16, steelMat, px, 1.94, 0);
        addCyl(0.082, 0.082, 0.075, 16, brassMat, px, 1.94, 0);
        addCyl(0.095, 0.095, 0.10, 16, castMat, px, 3.74, 0);
        addCyl(0.058, 0.064, 0.06, 12, brassMat, px, 4.02, 0);
        addBox(0.06, 0.21, 0.39, brassMat, px - dir * 0.33, 3.9, 0);
        const gusset = new THREE.Mesh(braceGeo, steelMat);
        gusset.castShadow = gusset.receiveShadow = true;
        orientCylinderSegment(THREE, gusset, px, 3.28, 0, px + dir * 0.58, 3.84, 0);
        vp.simRoot.add(gusset);
        addBox(0.11, 0.09, 0.26, castMat, px, 3.32, -0.11);
      });
      addCyl(0.022, 0.022, 5.62, 12, steelMat, 0, 3.32, -0.22, vp.simRoot, 0, Math.PI / 2);
      const beam = addBox(6.2, 0.18, 0.36, frameMat, 0, 3.9, 0);
      addBox(0.92, 0.095, 0.022, brassMat, 0, 3.9, 0.19);
      addCyl(0.016, 0.016, 0.03, 8, castMat, -0.39, 3.9, 0.196, vp.simRoot, Math.PI / 2, 0);
      addCyl(0.016, 0.016, 0.03, 8, castMat, 0.39, 3.9, 0.196, vp.simRoot, Math.PI / 2, 0);
      void beam;

      // Pendulum (left): clamped pivot yoke, protractor arc with ticks, lathe bob & bench photogate
      addBox(0.28, 0.23, 0.42, castMat, -1.5, 3.9, 0);
      addCyl(0.048, 0.048, 0.08, 14, brassMat, -1.5, 3.9, 0.23, vp.simRoot, Math.PI / 2, 0);
      const protArc = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.56, 0.018, 10, 32, Math.PI)), steelMat);
      protArc.position.set(-1.5, 3.82, -0.09);
      protArc.rotation.z = Math.PI;
      protArc.castShadow = protArc.receiveShadow = true;
      vp.simRoot.add(protArc);
      for (const deg of [-60, -40, -20, 0, 20, 40, 60]) {
        const a = deg2rad(deg);
        const tick = addBox(0.018, 0.075, 0.022, brassMat, -1.5 + Math.sin(a) * 0.56, 3.82 - Math.cos(a) * 0.56, -0.09);
        tick.rotation.z = a;
      }
      const pendPivot = new THREE.Group();
      pendPivot.position.set(-1.5, 3.82, 0);
      addCyl(0.11, 0.11, 0.24, 16, brassMat, 0, 0, 0, pendPivot, Math.PI / 2, 0);
      vp.simRoot.add(pendPivot);

      const cordMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.56, metalness: 0.24 }));
      const rod = addCyl(0.028, 0.028, 1, 12, cordMat, 0, -0.5, 0, pendPivot);

      const bob = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.26, 24, 20)), brassMat);
      bob.position.y = -1;
      bob.castShadow = bob.receiveShadow = true;
      const bobBand = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.258, 0.018, 10, 24)), copperMat);
      bobBand.rotation.x = Math.PI / 2;
      bobBand.castShadow = bobBand.receiveShadow = true;
      bob.add(bobBand);
      addCyl(0.045, 0.06, 0.06, 12, steelMat, 0, 0.26, 0, bob);
      pendPivot.add(bob);

      addBox(0.46, 0.055, 0.58, castMat, -1.5, 0.0275, 0);
      addBox(0.06, 0.24, 0.055, frameMat, -1.5, 0.165, -0.24);
      addBox(0.06, 0.24, 0.055, frameMat, -1.5, 0.165, 0.24);
      const gateLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.022, 10, 8)), greenLed);
      gateLed.position.set(-1.5, 0.298, 0.24);
      vp.simRoot.add(gateLed);
      addContactAO(vp, vp.simRoot, -1.5, 0.004, 0, 0.64, 0.74);

      // True 3D helical wire spring-mass oscillator (right) with grounded ruler mast & ultrasonic puck
      addBox(0.28, 0.23, 0.42, castMat, 1.5, 3.9, 0);
      addCyl(0.062, 0.062, 0.07, 16, brassMat, 1.5, 4.045, 0);
      const hPts = [];
      for (let i = 0; i <= 140; i++) {
        const u = i / 140;
        const a = u * 9 * Math.PI * 2;
        hPts.push(new THREE.Vector3(Math.cos(a) * 0.18, u - 0.5, Math.sin(a) * 0.18));
      }
      const springGeo = vp.track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hPts), 140, 0.022, 8, false));
      const springCyl = new THREE.Mesh(springGeo, vp.track(new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.24, metalness: 0.72 })));
      springCyl.position.set(1.5, 3.0, 0);
      springCyl.castShadow = springCyl.receiveShadow = true;
      vp.simRoot.add(springCyl);
      addCyl(0.095, 0.11, 0.12, 16, brassMat, 1.5, 3.77, 0);

      const rulerScale = addBox(0.16, 2.8, 0.04, vp.pbr ? vp.pbr('ruler') : steelMat, 2.25, 1.65, -0.15);
      void rulerScale;
      addBox(0.32, 0.06, 0.28, castMat, 2.25, 0.03, -0.20);
      addCyl(0.024, 0.028, 3.12, 12, steelMat, 2.25, 1.62, -0.20);
      addBox(0.21, 0.045, 0.11, brassMat, 2.25, 0.58, -0.17);
      addBox(0.21, 0.045, 0.11, brassMat, 2.25, 2.72, -0.17);
      addBox(0.30, 0.028, 0.04, copperMat, 2.04, 1.90, -0.14);
      addContactAO(vp, vp.simRoot, 2.25, 0.004, -0.20, 0.44, 0.40);

      const massMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.24, metalness: 0.45 }));
      const massBox = addCyl(0.28, 0.28, 0.48, 22, massMat, 1.5, 2.0, 0);
      addCyl(0.292, 0.292, 0.045, 22, brassMat, 0, 0.21, 0, massBox);
      addCyl(0.292, 0.292, 0.045, 22, brassMat, 0, -0.21, 0, massBox);
      addCyl(0.04, 0.055, 0.055, 12, steelMat, 0, -0.265, 0, massBox);
      const massCollar = addCyl(0.083, 0.109, 0.077, 16, brassMat, 1.5, 2.28, 0);

      addCyl(0.27, 0.30, 0.085, 24, castMat, 1.5, 0.0425, 0);
      addCyl(0.20, 0.20, 0.02, 22, brassMat, 1.5, 0.092, 0);
      addCyl(0.14, 0.14, 0.015, 20, copperMat, 1.5, 0.105, 0);
      const sensorLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.02, 10, 8)), greenLed);
      sensorLed.position.set(1.5, 0.092, 0.23);
      vp.simRoot.add(sensorLed);
      addContactAO(vp, vp.simRoot, 1.5, 0.004, 0, 0.72, 0.72);

      // Center benchtop dual-channel timing console
      addBox(0.84, 0.12, 0.46, castMat, 0, 0.068, -0.02);
      addBox(0.76, 0.025, 0.38, rubberMat, 0, 0.132, -0.02);
      const btnColors = [0x16a34a, 0xd97706, 0xdc2626];
      btnColors.forEach((hex, idx) => {
        const bm = customMat(vp, { color: hex, roughness: 0.35, metalness: 0.15 });
        addCyl(0.042, 0.046, 0.032, 14, bm, -0.22 + idx * 0.22, 0.156, 0.05);
      });
      addCyl(0.026, 0.03, 0.04, 12, brassMat, -0.20, 0.158, -0.12);
      addCyl(0.026, 0.03, 0.04, 12, brassMat, 0.20, 0.158, -0.12);
      addContactAO(vp, vp.simRoot, 0, 0.004, -0.02, 1.02, 0.64);

      const leftScreen = addInstrumentDisplay(vp, vp.simRoot, [-1.55, 0.83, -0.29], 1.62, 0.47);
      const rightScreen = addInstrumentDisplay(vp, vp.simRoot, [1.55, 0.79, -0.29], 1.62, 0.47);

      // Slender bench stands grounding leftScreen & rightScreen onto bench top (y = 0)
      const addScreenStand = (sx, sy) => {
        const bottomY = Math.max(0.06, sy - 0.235);
        addBox(0.42, 0.04, 0.24, frameMat, sx, 0.02, -0.29);
        addCyl(0.022, 0.026, bottomY, 12, steelMat, sx, bottomY * 0.5, -0.29);
        addBox(0.24, 0.03, 0.05, brassMat, sx, bottomY, -0.29);
        addContactAO(vp, vp.simRoot, sx, 0.004, -0.29, 0.56, 0.38);
      };
      addScreenStand(-1.55, 0.83);
      addScreenStand(1.55, 0.79);

      // Translucent equilibrium reference planes (vertical O plane for pendulum, horizontal O plane for spring)
      const eqMat = vp.track(new THREE.MeshBasicMaterial({
        color: 0x10b981, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false
      }));
      const eqEdgeMat = vp.track(new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.65 }));

      const springEqPlane = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(1.30, 0.88)), eqMat);
      springEqPlane.rotation.x = -Math.PI / 2;
      springEqPlane.position.set(1.5, 1.9, 0);
      springEqPlane.renderOrder = 1;
      const springBoxGeo = new THREE.BoxGeometry(1.30, 0.008, 0.88);
      const springEqEdges = new THREE.LineSegments(vp.track(new THREE.EdgesGeometry(springBoxGeo)), eqEdgeMat);
      springBoxGeo.dispose();
      springEqEdges.position.set(1.5, 1.9, 0);

      const pendEqPlane = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.84, 2.55)), eqMat);
      pendEqPlane.rotation.y = Math.PI / 2;
      pendEqPlane.position.set(-1.5, 2.48, 0);
      pendEqPlane.renderOrder = 1;
      const pendBoxGeo = new THREE.BoxGeometry(0.008, 2.55, 0.84);
      const pendEqEdges = new THREE.LineSegments(vp.track(new THREE.EdgesGeometry(pendBoxGeo)), eqEdgeMat);
      pendBoxGeo.dispose();
      pendEqEdges.position.set(-1.5, 2.48, 0);

      vp.simRoot.add(springEqPlane, springEqEdges, pendEqPlane, pendEqEdges);

      const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { pendPivot, rod, bob, springCyl, massBox, massCollar, leftScreen, rightScreen };
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.pendPivot) return;
      const wP = Math.sqrt(CONST.g / state.L);
      const wS = Math.sqrt(state.k / state.m);
      const theta0 = deg2rad(state.theta0);
      const theta = theta0 * Math.cos(wP * state.simT);
      const visL = state.L * 0.90;

      ctx3D.pendPivot.rotation.z = theta;
      ctx3D.rod.scale.y = visL;
      ctx3D.rod.position.y = -visL * 0.5;
      ctx3D.bob.position.y = -visL;
      ctx3D.bob.scale.setScalar(0.72 + 0.23 * Math.cbrt(state.pendulumMass ?? 1.5));

      const yDisp = 0.72 * state.A * Math.cos(wS * state.simT);
      const eqY = 1.9;
      const massY = eqY + yDisp;
      const massScale = 0.75 + state.m * 0.12;
      const hookTop = massY + 0.24 * massScale + 0.072;
      const springTop = 3.72;
      const springLen = springTop - hookTop;
      ctx3D.springCyl.scale.y = springLen;
      ctx3D.springCyl.position.y = springTop - springLen * 0.5;
      ctx3D.massBox.position.y = massY;
      ctx3D.massBox.scale.setScalar(massScale);
      ctx3D.massCollar.position.set(1.5, hookTop - 0.034, 0);
      const periodLabel = (screen, label, { cycles, period }) => {
        screen.paint(`${cycles}|${period}`, g => {
          g.fillStyle = '#e0edf5'; g.font = '600 32px system-ui'; g.fillText(label, 24, 50);
          g.fillStyle = '#81e6ec'; g.font = '600 33px system-ui';
          g.fillText(cycles ? `${cycles} tur · T ${period} s` : 'İlk tam salınım bekleniyor', 24, 105, 464);
        });
      };
      periodLabel(ctx3D.leftScreen, 'Basit sarkaç', oscillationReading(state.simT, wP));
      periodLabel(ctx3D.rightScreen, 'Yaylı sistem', oscillationReading(state.simT, wS));
    },
    render3D(vp, state) {
      if (!vp._ctx3D) vp._ctx3D = this.setup3D(vp, state);
      this.update3D(vp, vp._ctx3D, state);
    }
  },

  /* =========================================================================
   * FİZ.10.4.2 — Enine ve Boyuna Dalgalar, Dalga Hızı (v = λ·f)
   * ========================================================================= */
  {
    code: 'FİZ.10.4.2',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: true,
    title: 'Enine ve Boyuna Dalgalar',
    skill: 'FBAB9 • Dalga Mekaniği ve Titreşim Doğrultusu',
    outcome: 'Enine ve boyuna dalgalarda ortam taneciklerinin titreşim doğrultusu ile dalganın yayılma doğrultusunu ve dalga boyu-frekans-sürat ilişkisini açıklar.',
    context: 'Bir ip dalgası (enine) ile sarmal yayda ilerleyen sıkışma-seyrelme dalgasını (boyuna) kıyaslayarak dalga boyu, frekans ve yayılma hızını ölçmek.',
    steps: [
      'Tahmin Et: Bir dalga sağa doğru ilerlerken ortam üzerindeki işaretli bir tanecik de dalgayla birlikte sağa mı taşınır?',
      'Gözle: Enine ve boyuna dalga türlerini seç; frekans, hız ve genliği değiştirip işaretli taneciğin hareket doğrultusunu takip et.',
      'Açıkla: Dalganın madde değil enerji taşıdığını, enine ve boyuna dalgaları titreşim–yayılma doğrultusu ilişkisiyle ayırt ederek açıkla.'
    ],
    misconception: 'Dalga ilerlerken ortam tanecikleri de dalga ile birlikte taşınır yanılgısı; dalga enerji taşır, ortam tanecikleri yalnızca denge konumları etrafında titreşir.',
    boundary: 'Homojen ve dağılımsız ideal ortam varsayılır. Boyuna dalganın etkin genliği, sarımların birbirini geçmesini önleyecek şekilde sınırlanır.',
    legend: [
      { color: PALETTE.cyan, label: 'Dalga Profili' },
      { color: PALETTE.red, label: 'Titreşim Hızı' },
      { color: PALETTE.emerald, label: 'Yayılma Hızı' },
      { color: PALETTE.amber, label: 'Dalga Boyu' }
    ],
    controls: [
      {
        id: 'waveType',
        label: 'Dalga Türü',
        type: 'select',
        default: 'transverse',
        options: [
          { value: 'transverse', label: 'Enine İp Dalgası' },
          { value: 'longitudinal', label: 'Boyuna Sarmal Yay' }
        ]
      },
      { id: 'f', label: 'Frekans', min: 0.5, max: 3.5, step: 0.1, default: 1.5, unit: 'Hz' },
      { id: 'v', label: 'Dalga Hızı', min: 2.0, max: 12.0, step: 0.5, default: 6.0, unit: 'm/s' },
      { id: 'A', label: 'Genlik', min: 0.2, max: 1.1, step: 0.1, default: 0.7, unit: 'm' }
    ],
    presets: [
      { label: 'Enine Dalga', values: { waveType: 'transverse', f: 1.5, v: 6.0, A: 0.7 } },
      { label: 'Yüksek Frekans', values: { waveType: 'transverse', f: 3.0, v: 6.0, A: 0.6 } },
      { label: 'Boyuna Yay', values: { waveType: 'longitudinal', f: 1.5, v: 6.0, A: 0.8 } }
    ],
    probe: {
      question: 'Sabit derinlikli bir ortamda 8 m/s hızla yayılan periyodik bir dalganın frekansı 2 Hz ise ardışık iki tepe arası uzaklık (dalga boyu λ) kaç metredir?',
      options: ['2 m', '4 m', '6 m', '16 m'],
      correct: 1,
      explanation: 'Kaynak saniyede 2 tam dalga ürettiğine ve dalga saniyede 8 m ilerlediğine göre, 1 saniyelik 8 m mesafeye 2 tam dalga sığar ve her bir dalganın boyu 8 / 2 = 4 m olur.'
    },
    init(state) {
      state.simT = 0;
    },
    update(state, dt) {
      state.simT += dt;
    },
    render2D(lab, state) {
      lab.setView(6, 0, 14.5);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const t = state.simT;
      const lambda = wavelength(state.v, state.f);
      const k = (2 * Math.PI) / lambda;
      const omega = 2 * Math.PI * state.f;
      const xRef = 4.0;

      const isDark = lab.isDark;

      // Graduated laboratory wave tank reference rail at bottom
      lab.drawLabBench(-2.55, -1.05, 12.75, { thickness: 0.34, ticks: true });

      // Translucent acrylic wave test channel with layered studio gradient, guide grid & aluminum trim rails
      const pTankTL = lab.toScreen(0, 1.68);
      const pTankBR = lab.toScreen(12, -1.68);
      const tankW = pTankBR.x - pTankTL.x;
      const tankH = pTankBR.y - pTankTL.y;

      ctx.save();
      // Subtle vertical chamber backing glow
      const chGrad = ctx.createLinearGradient(0, pTankTL.y, 0, pTankBR.y);
      if (isDark) {
        chGrad.addColorStop(0, 'rgba(14, 116, 144, 0.16)');
        chGrad.addColorStop(0.5, 'rgba(15, 23, 42, 0.42)');
        chGrad.addColorStop(1, 'rgba(6, 78, 59, 0.14)');
      } else {
        chGrad.addColorStop(0, 'rgba(186, 230, 253, 0.32)');
        chGrad.addColorStop(0.5, 'rgba(248, 250, 252, 0.72)');
        chGrad.addColorStop(1, 'rgba(207, 250, 254, 0.34)');
      }
      ctx.fillStyle = chGrad;
      ctx.beginPath();
      ctx.roundRect(pTankTL.x, pTankTL.y, tankW, tankH, 6);
      ctx.fill();

      // Faint amplitude reference lines & etched vertical meter graduations
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pTankTL.x, pTankTL.y, tankW, tankH, 6);
      ctx.clip();
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.10)' : 'rgba(15, 23, 42, 0.08)';
      ctx.lineWidth = 1;
      for (const ay of [-1.0, -0.5, 0.5, 1.0]) {
        const py = lab.toScreen(0, ay).y;
        ctx.beginPath();
        ctx.moveTo(pTankTL.x, py);
        ctx.lineTo(pTankBR.x, py);
        ctx.stroke();
      }
      for (let xm = 1; xm < 12; xm++) {
        const px = lab.toScreen(xm, 0).x;
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.06)';
        ctx.beginPath();
        ctx.moveTo(px, pTankTL.y);
        ctx.lineTo(px, pTankBR.y);
        ctx.stroke();
        // Bottom flange etched tick
        ctx.strokeStyle = isDark ? 'rgba(125, 211, 252, 0.35)' : 'rgba(2, 132, 199, 0.35)';
        ctx.beginPath();
        ctx.moveTo(px, pTankBR.y);
        ctx.lineTo(px, pTankBR.y - (xm % 2 === 0 ? 7 : 4));
        ctx.stroke();
      }
      // Subtle diagonal glass specular reflection streak
      const glassSheen = ctx.createLinearGradient(pTankTL.x, pTankTL.y, pTankTL.x + tankW * 0.45, pTankBR.y);
      glassSheen.addColorStop(0, isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.48)');
      glassSheen.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glassSheen;
      ctx.fillRect(pTankTL.x, pTankTL.y, tankW, tankH);

      // Anechoic dark acoustic foam absorber wedges along inner right edge (prevents reflection visually)
      const wBaseX = pTankBR.x;
      const wTipX = lab.toScreen(11.68, 0).x;
      const nWedges = 11;
      const wedgeH = tankH / nWedges;
      const wedgeGrad = ctx.createLinearGradient(wTipX, 0, wBaseX, 0);
      wedgeGrad.addColorStop(0, isDark ? '#334155' : '#475569');
      wedgeGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = wedgeGrad;
      ctx.beginPath();
      ctx.moveTo(wBaseX, pTankTL.y);
      for (let i = 0; i < nWedges; i++) {
        const y0 = pTankTL.y + i * wedgeH;
        ctx.lineTo(wTipX, y0 + wedgeH * 0.5);
        ctx.lineTo(wBaseX, y0 + wedgeH);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Anodized aluminum top & bottom channel trim rails
      for (const railY of [pTankTL.y - 3, pTankBR.y - 2]) {
        const rG = ctx.createLinearGradient(0, railY, 0, railY + 5);
        rG.addColorStop(0, isDark ? '#64748b' : '#cbd5e1');
        rG.addColorStop(0.5, isDark ? '#94a3b8' : '#f1f5f9');
        rG.addColorStop(1, isDark ? '#1e293b' : '#64748b');
        ctx.fillStyle = rG;
        ctx.fillRect(pTankTL.x, railY, tankW, 5);
      }

      // Motorized mechanical wave oscillator housing on left (x = -1.02..0)
      const pDrvTL = lab.toScreen(-1.02, 1.15);
      const pDrvBR = lab.toScreen(0.0, -2.55);
      const drvW = pDrvBR.x - pDrvTL.x;
      const drvH = pDrvBR.y - pDrvTL.y;
      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.50)' : 'rgba(15, 23, 42, 0.24)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      const drvGrad = ctx.createLinearGradient(pDrvTL.x, 0, pDrvBR.x, 0);
      drvGrad.addColorStop(0, '#0f172a');
      drvGrad.addColorStop(0.28, '#334155');
      drvGrad.addColorStop(0.68, '#1e293b');
      drvGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = drvGrad;
      ctx.beginPath();
      ctx.roundRect(pDrvTL.x, pDrvTL.y, drvW, drvH, 6);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.48)' : 'rgba(71, 85, 105, 0.58)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pDrvTL.x, pDrvTL.y, drvW, drvH, 6);
      ctx.stroke();

      // Recessed faceplate, power LED, miniature frequency readout & cooling louvers on oscillator
      ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
      ctx.beginPath();
      ctx.roundRect(pDrvTL.x + 5, pDrvTL.y + 7, Math.max(8, drvW - 10), 22, 3);
      ctx.fill();
      const ledX = pDrvTL.x + 11;
      const ledY = pDrvTL.y + 13;
      const ledGlow = ctx.createRadialGradient(ledX, ledY, 0.6, ledX, ledY, 6);
      ledGlow.addColorStop(0, '#86efac');
      ledGlow.addColorStop(0.45, '#22c55e');
      ledGlow.addColorStop(1, 'rgba(34, 197, 94, 0)');
      ctx.fillStyle = ledGlow;
      ctx.beginPath();
      ctx.arc(ledX, ledY, 6, 0, Math.PI * 2);
      ctx.fill();
      if (drvW >= 36) {
        ctx.font = '700 8.5px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = '#38bdf8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${fmt(state.f, 1)}Hz`, pDrvTL.x + drvW * 0.5, pDrvTL.y + 22, drvW - 12);
      }
      // Cooling louver vents near oscillator foot
      ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
      for (let v = 0; v < 5; v++) {
        ctx.fillRect(pDrvTL.x + 7, pDrvBR.y - 34 + v * 5.2, Math.max(4, drvW - 14), 2.5);
      }

      // Rotating brushed-brass eccentric flywheel cam synced to omega * t
      const pCam = lab.toScreen(-0.51, 0);
      const camR = clamp(drvW * 0.34, 8, 20);
      const camGrad = ctx.createRadialGradient(pCam.x - camR * 0.25, pCam.y - camR * 0.25, 1, pCam.x, pCam.y, camR);
      camGrad.addColorStop(0, '#fef08a');
      camGrad.addColorStop(0.55, '#d97706');
      camGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = camGrad;
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(pCam.x, pCam.y, camR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const crankAng = -omega * t;
      const pCrank = { x: pCam.x + Math.cos(crankAng) * camR * 0.62, y: pCam.y - Math.sin(crankAng) * camR * 0.62 };
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(pCam.x, pCam.y, 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Right-hand damped anchor tower with brushed aluminum sheen & bolts
      const pEndTL = lab.toScreen(12.0, 1.72);
      const pEndBR = lab.toScreen(12.56, -2.55);
      const endGrad = ctx.createLinearGradient(pEndTL.x, 0, pEndBR.x, 0);
      endGrad.addColorStop(0, '#334155');
      endGrad.addColorStop(0.45, '#64748b');
      endGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = endGrad;
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(51, 65, 85, 0.52)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(pEndTL.x, pEndTL.y, pEndBR.x - pEndTL.x, pEndBR.y - pEndTL.y, 4);
      ctx.fill();
      ctx.stroke();
      for (const by of [pEndTL.y + 12, pEndBR.y - 12]) {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc((pEndTL.x + pEndBR.x) * 0.5, by, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Equilibrium center line
      const pL = lab.toScreen(0, 0);
      const pR = lab.toScreen(12, 0);
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const drawShadedSphere = (cx, cy, r, cLight, cMid, cDark) => {
        const sg = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.34, Math.max(0.5, r * 0.14), cx, cy, r);
        sg.addColorStop(0, cLight);
        sg.addColorStop(0.55, cMid);
        sg.addColorStop(1, cDark);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      };

      if (state.waveType === 'transverse') {
        // Chrome vertical guide slot on left wall + crank connecting rod + amber-brass reciprocating collar
        const yDrv = state.A * Math.sin(-omega * t);
        const pPist = lab.toScreen(0, yDrv);
        const pSlotT = lab.toScreen(0, 1.35);
        const pSlotB = lab.toScreen(0, -1.35);
        ctx.save();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pSlotT.x, pSlotT.y);
        ctx.lineTo(pSlotB.x, pSlotB.y);
        ctx.stroke();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pCrank.x, pCrank.y);
        ctx.lineTo(pPist.x, pPist.y);
        ctx.stroke();
        drawShadedSphere(pCrank.x, pCrank.y, 3.2, '#ffffff', '#cbd5e1', '#334155');
        drawShadedSphere(pPist.x, pPist.y, 6.2, '#fef08a', '#f59e0b', '#92400e');

        // Soft vertical translucent wave displacement ribbon relative to equilibrium axis
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        for (let i = 0; i <= 140; i++) {
          const wx = (12 * i) / 140;
          const wy = state.A * Math.sin(k * wx - omega * t);
          const sp = lab.toScreen(wx, wy);
          ctx.lineTo(sp.x, sp.y);
        }
        ctx.lineTo(pR.x, pR.y);
        ctx.closePath();
        const ribGrad = ctx.createLinearGradient(0, lab.toScreen(0, state.A).y, 0, lab.toScreen(0, -state.A).y);
        ribGrad.addColorStop(0, isDark ? 'rgba(34, 211, 238, 0.24)' : 'rgba(2, 132, 199, 0.20)');
        ribGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.02)');
        ribGrad.addColorStop(1, isDark ? 'rgba(56, 189, 248, 0.24)' : 'rgba(14, 165, 233, 0.20)');
        ctx.fillStyle = ribGrad;
        ctx.fill();

        // Vertical dashed oscillation track bar at tracked reference bead xRef = 4.0 m
        const pTrT = lab.toScreen(xRef, state.A);
        const pTrB = lab.toScreen(xRef, -state.A);
        ctx.strokeStyle = isDark ? 'rgba(248, 113, 113, 0.45)' : 'rgba(220, 38, 38, 0.40)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(pTrT.x, pTrT.y);
        ctx.lineTo(pTrB.x, pTrB.y);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const ey of [pTrT.y, pTrB.y]) {
          ctx.beginPath();
          ctx.moveTo(pTrT.x - 5, ey);
          ctx.lineTo(pTrT.x + 5, ey);
          ctx.stroke();
        }

        // Luminous 3-layer glowing elastic string curve
        const traceWave = () => {
          ctx.beginPath();
          for (let i = 0; i <= 140; i++) {
            const wx = (12 * i) / 140;
            const wy = state.A * Math.sin(k * wx - omega * t);
            const sp = lab.toScreen(wx, wy);
            if (i === 0) ctx.moveTo(sp.x, sp.y);
            else ctx.lineTo(sp.x, sp.y);
          }
        };
        ctx.save();
        ctx.shadowColor = isDark ? 'rgba(34, 211, 238, 0.65)' : 'rgba(2, 132, 199, 0.36)';
        ctx.shadowBlur = 12;
        ctx.strokeStyle = isDark ? '#22d3ee' : '#0284c7';
        ctx.lineWidth = 4.0;
        traceWave();
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = isDark ? '#cffafe' : '#bae6fd';
        ctx.lineWidth = 1.3;
        traceWave();
        ctx.stroke();

        // Radial glowing crest highlights & subtle equilibrium crossing nodes
        const firstCrest = (((omega * t + Math.PI * 0.5) / k) % lambda + lambda) % lambda;
        for (let xc = firstCrest; xc <= 11.7; xc += lambda) {
          const pCr = lab.toScreen(xc, state.A);
          const cg = ctx.createRadialGradient(pCr.x, pCr.y, 1.5, pCr.x, pCr.y, 12);
          cg.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
          cg.addColorStop(0.38, 'rgba(245, 158, 11, 0.45)');
          cg.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(pCr.x, pCr.y, 12, 0, Math.PI * 2);
          ctx.fill();
        }
        const halfLam = lambda * 0.5;
        const firstNode = (((omega * t) / k) % halfLam + halfLam) % halfLam;
        for (let xn = firstNode; xn <= 11.7; xn += halfLam) {
          const pNd = lab.toScreen(xn, 0);
          ctx.fillStyle = isDark ? 'rgba(248, 250, 252, 0.72)' : 'rgba(15, 23, 42, 0.52)';
          ctx.beginPath();
          ctx.arc(pNd.x, pNd.y, 2.7, 0, Math.PI * 2);
          ctx.fill();
        }

        // 3D radially shaded beads along rope
        for (let i = 0; i <= 24; i++) {
          const wx = i * 0.5;
          const wy = state.A * Math.sin(k * wx - omega * t);
          const sp = lab.toScreen(wx, wy);
          const isRef = Math.abs(wx - xRef) < 0.01;
          if (isRef) {
            const rg = ctx.createRadialGradient(sp.x, sp.y, 3, sp.x, sp.y, 15);
            rg.addColorStop(0, 'rgba(239, 68, 68, 0.48)');
            rg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, 15, 0, Math.PI * 2);
            ctx.fill();
            drawShadedSphere(sp.x, sp.y, 7.6, '#fecaca', '#ef4444', '#991b1b');
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, 7.6, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            drawShadedSphere(sp.x, sp.y, 4.1, '#dbeafe', '#0ea5e9', '#1e3a8a');
          }
        }
        ctx.restore();

        // Highlighted particle vertical oscillation velocity v_t = -A·ω·cos(kx - ωt)
        const yRef = state.A * Math.sin(k * xRef - omega * t);
        const vt = -state.A * omega * Math.cos(k * xRef - omega * t);
        if (Math.abs(vt) > 0.2) {
          lab.drawVector(xRef, yRef, 0, clamp(vt * 0.18, -2.0, 2.0), { color: PALETTE.red, label: 'v_t' });
        }

        // Wavelength λ dimension bracket with crisp arrowheads between two visible crests
        if (lambda <= 11) {
          const crest1 = (((omega * t + Math.PI * 0.5) / k) % lambda + lambda) % lambda;
          const crest2 = crest1 + lambda;
          if (crest2 <= 11.7) {
            const p1 = lab.toScreen(crest1, state.A + 0.48);
            const p2 = lab.toScreen(crest2, state.A + 0.48);
            ctx.save();
            ctx.strokeStyle = PALETTE.amber;
            ctx.fillStyle = PALETTE.amber;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y + 9);
            ctx.lineTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.lineTo(p2.x, p2.y + 9);
            ctx.stroke();
            for (const [axP, dir] of [[p1.x, 1], [p2.x, -1]]) {
              ctx.beginPath();
              ctx.moveTo(axP, p1.y);
              ctx.lineTo(axP + dir * 6, p1.y - 3.2);
              ctx.lineTo(axP + dir * 6, p1.y + 3.2);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
            lab.queueLabel('λ', (crest1 + crest2) * 0.5, state.A + 0.76, { color: PALETTE.amber });
          }
        }
      } else {
        // LONGITUDINAL SLINKY WAVE with reciprocating pusher plate, ground shadow & depth-shaded 3D coils
        const nCoils = 48;
        const dxMax = displacementAmplitude(state, k);
        const coilH = 0.85;
        ctx.save();
        // Volumetric compression (cyan) & rarefaction (faint amber) vertical-faded pressure bands
        const pBandT = lab.toScreen(0, coilH * 1.18).y;
        const pBandB = lab.toScreen(0, -coilH * 1.18).y;
        for (let i = 0; i < 64; i++) {
          const xA = (12 * i) / 64;
          const xB = (12 * (i + 1)) / 64;
          const xMid = (xA + xB) * 0.5;
          const comp = -Math.cos(k * xMid - omega * t);
          if (Math.abs(comp) > 0.08) {
            const pA = lab.toScreen(xA, 0);
            const pB = lab.toScreen(xB, 0);
            const bg = ctx.createLinearGradient(0, pBandT, 0, pBandB);
            const rgb = comp > 0 ? '34, 211, 238' : '245, 158, 11';
            const alpha = Math.abs(comp) * (comp > 0 ? 0.28 : 0.09);
            bg.addColorStop(0, `rgba(${rgb}, 0)`);
            bg.addColorStop(0.5, `rgba(${rgb}, ${alpha.toFixed(3)})`);
            bg.addColorStop(1, `rgba(${rgb}, 0)`);
            ctx.fillStyle = bg;
            ctx.fillRect(pA.x, pBandT, pB.x - pA.x + 1.2, pBandB - pBandT);
          }
        }

        // Reciprocating chrome push-rod & brass plunger plate synced with crank
        const pPlug = lab.toScreen(0.08 + Math.cos(crankAng) * 0.14, 0);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(pCrank.x, pCrank.y);
        ctx.lineTo(pPlug.x, pPlug.y);
        ctx.stroke();
        drawShadedSphere(pCrank.x, pCrank.y, 3.2, '#ffffff', '#cbd5e1', '#334155');
        const plTop = lab.toScreen(0, coilH + 0.08).y;
        const plBot = lab.toScreen(0, -coilH - 0.08).y;
        const plGrad = ctx.createLinearGradient(pPlug.x - 4, 0, pPlug.x + 4, 0);
        plGrad.addColorStop(0, '#92400e');
        plGrad.addColorStop(0.5, '#fde047');
        plGrad.addColorStop(1, '#78350f');
        ctx.fillStyle = plGrad;
        ctx.beginPath();
        ctx.roundRect(pPlug.x - 4, plTop, 8, plBot - plTop, 3);
        ctx.fill();

        // Soft cast shadow ellipse floor strip under coils
        const shFloorY = lab.toScreen(0, -coilH - 0.44).y;
        for (let i = 0; i <= nCoils; i++) {
          const x0 = (12 * i) / nCoils;
          const taper = Math.sin((Math.PI * x0) / 12);
          const wx = x0 + dxMax * taper * Math.sin(k * x0 - omega * t);
          const sx = lab.toScreen(wx, 0).x;
          ctx.fillStyle = isDark ? 'rgba(0, 0, 0, 0.34)' : 'rgba(15, 23, 42, 0.14)';
          ctx.save();
          ctx.translate(sx, shFloorY);
          ctx.scale(6.5, 2.2);
          ctx.beginPath();
          ctx.arc(0, 0, 1, 0, Math.PI * 2);
          ctx.restore();
          ctx.fill();
        }

        const traceEllipseArc = (cx, cy, rx, ry, a0, a1) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(Math.max(0.01, rx), Math.max(0.01, ry));
          ctx.beginPath();
          ctx.arc(0, 0, 1, a0, a1);
          ctx.restore();
        };

        // Depth-layered metallic helical coils (darker back half first, specular front half second)
        for (let i = 0; i <= nCoils; i++) {
          const x0 = (12 * i) / nCoils;
          const taper = Math.sin((Math.PI * x0) / 12);
          const disp = dxMax * taper * Math.sin(k * x0 - omega * t);
          const wx = x0 + disp;
          const isRef = i === 16;
          const pTop = lab.toScreen(wx, coilH);
          const pBot = lab.toScreen(wx, -coilH);
          const cy = (pTop.y + pBot.y) * 0.5;
          const ry = Math.max(4, (pBot.y - pTop.y) * 0.5);

          ctx.strokeStyle = isRef ? 'rgba(153, 27, 27, 0.72)' : (isDark ? 'rgba(14, 116, 144, 0.62)' : 'rgba(3, 105, 161, 0.45)');
          ctx.lineWidth = isRef ? 3.4 : 1.9;
          traceEllipseArc(pTop.x, cy, 6.6, ry, Math.PI * 0.5, Math.PI * 1.5);
          ctx.stroke();

          if (isRef) {
            ctx.save();
            ctx.shadowColor = 'rgba(239, 68, 68, 0.72)';
            ctx.shadowBlur = 10;
            ctx.strokeStyle = PALETTE.red;
            ctx.lineWidth = 4.2;
            traceEllipseArc(pTop.x, cy, 6.6, ry, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          } else {
            ctx.strokeStyle = isDark ? '#38bdf8' : '#0284c7';
            ctx.lineWidth = 2.4;
            traceEllipseArc(pTop.x, cy, 6.6, ry, -Math.PI * 0.5, Math.PI * 0.5);
            ctx.stroke();
          }

          ctx.strokeStyle = isRef ? '#fee2e2' : 'rgba(255, 255, 255, 0.66)';
          ctx.lineWidth = 1.05;
          traceEllipseArc(pTop.x, cy, 6.6, ry, -Math.PI * 0.65, -Math.PI * 0.08);
          ctx.stroke();
        }
        ctx.restore();

        // Highlighted coil horizontal oscillation velocity v_t (parallel to propagation!)
        const taperRef = Math.sin((Math.PI * xRef) / 12);
        const dispRef = dxMax * taperRef * Math.sin(k * xRef - omega * t);
        const vtLong = -dxMax * taperRef * omega * Math.cos(k * xRef - omega * t);
        if (Math.abs(vtLong) > 0.15) {
          lab.drawVector(xRef + dispRef, coilH + 0.35, clamp(vtLong * 0.35, -2.2, 2.2), 0, {
            color: PALETTE.red,
            label: 'v_t'
          });
        }
      }

      const yHandle = state.waveType === 'transverse' ? state.A * Math.sin(k * xRef - omega * t) : 0;
      lab.registerHandle('A_drag', xRef, yHandle, (_wx, wy) => {
        state.A = clamp(Math.round(Math.max(0.2, Math.abs(wy)) * 10) / 10, 0.2, 1.1);
        state.syncUI?.();
      }, { color: PALETTE.cyan, hint: 'A' });

      // Propagation velocity vector v at bottom right
      lab.drawVector(8.5, -2.0, clamp(state.v * 0.25, 0.8, 3.0), 0, { color: PALETTE.emerald, label: 'v' });
    },
    measure(state) {
      const lambda = wavelength(state.v, state.f);
      const T = 1 / state.f;
      const k = (2 * Math.PI) / lambda;
      const omega = 2 * Math.PI * state.f;
      const xRef = 4.0;
      const amplitude = displacementAmplitude(state, k);
      const yRef = amplitude * Math.sin(k * xRef - omega * state.simT);

      return {
        metrics: [
          { label: 'Dalga Hızı', value: fmt(state.v, 1), unit: 'm/s' },
          { label: 'Frekans', value: fmt(state.f, 2), unit: 'Hz' },
          { label: 'Periyot', value: fmt(T, 2), unit: 's' },
          { label: 'Dalga Boyu', value: fmt(lambda, 2), unit: 'm' },
          { label: 'Etkin Genlik', value: fmt(amplitude, 2), unit: 'm' }
        ],
        headers: ['Tür', 'v (m/s)', 'f (Hz)', 'T (s)', 'λ (m)', 'A (m)'],
        row: [state.waveType === 'transverse' ? 'Enine' : 'Boyuna', fmt(state.v, 1), fmt(state.f, 2), fmt(T, 2), fmt(lambda, 2), fmt(amplitude, 2)],
        plot: {
          title: 'Dalga Profili',
          xLabel: 'x (m)',
          yLabel: 'Uzanım (m)',
          xMin: 0,
          xMax: 12,
          yMin: -1.3,
          yMax: 1.3,
          color: PALETTE.cyan,
          curveFn: (xx) => amplitude * Math.sin(k * xx - omega * state.simT),
          point: { x: xRef, y: yRef }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0.1, 3.0, 9.8], [0, 1.05, 0]);
      addBench(vp, 10.9, 2.48, 0);
      const root = new THREE.Group();
      vp.simRoot.add(root);

      const box = (w, h, d, mat, x, y, z) => {
        const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w, h, d)), mat);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        root.add(mesh);
        return mesh;
      };
      const frame = pbrMat(vp, 'darkSteel');
      const steel = pbrMat(vp, 'steel');
      box(10.4, 0.13, 1.1, frame, 0, 0.065, 0);
      box(10.0, 0.018, 0.21, pbrMat(vp, 'ruler'), 0, 0.14, 0.38);
      for (const x of [-5.04, 5.04]) {
        box(0.30, 1.02, 0.24, steel, x, 0.64, -0.14);
        box(0.38, 0.20, 0.41, frame, x, 1.19, -0.14);
        box(0.21, 0.08, 0.02, pbrMat(vp, 'glow', x < 0 ? 0x22d3ee : 0xfbbf24), x, 1.18, 0.08);
      }
      const longitudinalGuide = box(10.23, 0.053, 0.036, steel, 0, 1.2, -0.15);
      const screen = addInstrumentDisplay(vp, root, [1.18, 2.29, 0], 3.15, 0.76);

      const count = 42;
      const beads = [];
      const sphereGeo = vp.track(new THREE.SphereGeometry(0.104, 16, 14));
      const markerMaterial = pbrMat(vp, 'glow', 0xf59e0b);
      const beadMaterial = pbrMat(vp, 'ceramic', 0x32aabe);
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(sphereGeo, i === 14 ? markerMaterial : beadMaterial);
        root.add(mesh);
        beads.push(mesh);
      }
      const linkGeometry = vp.track(new THREE.CylinderGeometry(0.023, 0.023, 1, 7));
      const linkMaterial = vp.track(new THREE.MeshBasicMaterial({ color: 0x15738d }));
      const links = Array.from({ length: count - 1 }, () => {
        const link = new THREE.Mesh(linkGeometry, linkMaterial);
        root.add(link);
        return link;
      });
      const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      root.add(_simPtLight);
      return { beads, count, links, longitudinalGuide, screen };
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.beads) return;
      const lambda = wavelength(state.v, state.f);
      const k = (2 * Math.PI) / lambda;
      const omega = 2 * Math.PI * state.f;
      const isTrans = state.waveType === 'transverse';
      const amplitude = displacementAmplitude(state, k);
      const n = ctx3D.count;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const x0 = u * 10 - 5;
        const xPhys = u * 12;
        const disp = amplitude * Math.sin(k * xPhys - omega * state.simT);
        if (isTrans) {
          ctx3D.beads[i].position.set(x0, 1.2 + disp * 0.9, 0);
        } else {
          const taper = Math.sin(Math.PI * u);
          ctx3D.beads[i].position.set(x0 + disp * taper * (10 / 12), 1.2, 0);
        }
      }
      ctx3D.longitudinalGuide.visible = !isTrans;
      ctx3D.links.forEach((link, i) => {
        link.visible = isTrans;
        if (!isTrans) return;
        const a = ctx3D.beads[i].position;
        const b = ctx3D.beads[i + 1].position;
        orientCylinderSegment(vp.THREE, link, a.x, a.y, a.z, b.x, b.y, b.z);
      });
      ctx3D.screen.paint([state.waveType, state.v, state.f].join('/'), g => {
        g.font = '650 31px system-ui';
        g.fillStyle = '#bdeef2';
        g.fillText(isTrans ? 'Enine dalga' : 'Boyuna dalga', 23, 50);
        g.font = '600 27px system-ui';
        g.fillStyle = '#f4f7fa';
        g.fillText(`λ ${fmt(lambda, 2)} m     f ${fmt(state.f, 1)} Hz`, 23, 95);
      });
    },
    render3D(vp, state) {
      if (!vp._ctx3D) vp._ctx3D = this.setup3D(vp, state);
      this.update3D(vp, vp._ctx3D, state);
    }
  },

  /* =========================================================================
   * FİZ.10.4.6 — Sismik Sarsma Tablası, Rezonans ve Taban İzolatörü
   * ========================================================================= */
  {
    code: 'FİZ.10.4.6',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Rezonans ve Sismik İzolatör',
    skill: 'FBAB9 • Deprem Dalgaları, Rezonans ve Mühendislik',
    outcome: 'Deprem dalgalarının frekansı ile yapıların doğal salınım frekansı çakıştığında oluşan rezonansı ve sismik taban izolatörlerinin sönümleyici etkisini analiz eder.',
    context: 'Sismik sarsma tablası üzerine yerleştirilmiş kısa (2 kat), orta (5 kat) ve yüksek (9 kat) üç binanın zemin frekansına verdiği rezonans tepkisini ve taban izolatörünün koruyucu etkisini test etmek.',
    steps: [
      'Tahmin Et: Bir depremde her zaman en yüksek bina mı en çok sallanır, yoksa zemin frekansı ile bina doğal frekansının uyumu mu belirleyicidir?',
      'Gözle: Zemin frekansını tarayarak farklı yükseklikteki binaların salınım genliğini izle; ardından taban izolatörünü açıp farkı karşılaştır.',
      'Açıkla: Rezonans olayının yapı güvenliği açısından yarattığı riski ve taban izolatörünün salınımı nasıl azalttığını açıkla.'
    ],
    misconception: 'Depremlerde her zaman en yüksek bina en çok sallanır yanılgısı; hasarı belirleyen temel etkenlerden biri zemin dalga frekansının binanın doğal frekansıyla çakışmasıdır (rezonans).',
    boundary: 'Her bina birinci eğilme modu (tek serbestlik dereceli sönümlü osilatör) ile modellenmiştir; doğrusal olmayan yapısal kırılma/plastik mafsal ihmal edilmiştir.',
    legend: [
      { color: PALETTE.blue, label: 'Normal Salınım' },
      { color: PALETTE.red, label: 'Rezonans Riski' },
      { color: PALETTE.emerald, label: 'Taban İzolatörü' }
    ],
    controls: [
      { id: 'fGround', label: 'Zemin Frekansı', min: 0.4, max: 4.2, step: 0.05, default: 1.8, unit: 'Hz' },
      { id: 'A0', label: 'Zemin Genliği', min: 0.05, max: 0.25, step: 0.01, default: 0.12, unit: 'm' },
      {
        id: 'isolator',
        label: 'Taban İzolatörü',
        type: 'select',
        default: 0,
        options: [
          { value: 0, label: 'Kapalı (Sabit Temel)' },
          { value: 1, label: 'Aktif (Taban İzolatörü)' }
        ]
      }
    ],
    presets: [
      { label: 'Yüksek Bina', values: { fGround: 0.95, A0: 0.14, isolator: 0 } },
      { label: 'Orta Bina', values: { fGround: 1.8, A0: 0.14, isolator: 0 } },
      { label: 'Kısa Bina', values: { fGround: 3.2, A0: 0.14, isolator: 0 } },
      { label: 'İzolatör Aktif', values: { fGround: 1.8, A0: 0.14, isolator: 1 } }
    ],
    probe: {
      question: 'Doğal frekansı f₀ = 1,8 Hz olan 5 katlı bir bina, aşağıdaki hangi zemin deprem dalgası frekansında en büyük genlikle (rezonans) sallanır?',
      options: ['0,5 Hz', '1,8 Hz', '3,6 Hz', '5,0 Hz'],
      correct: 1,
      explanation: 'Zorlayıcı zemin deprem dalgasının frekansı, binanın kendi doğal salınım frekansı (1,8 Hz) ile tam çakıştığında enerji aktarımı en üst düzeye çıkar ve bina rezonansa girerek en büyük genlikle sallanır.'
    },
    init(state) {
      state.simT = 0;
      state.buildings = [
        { name: 'Kısa (2 Kat)', xBase: -3.8, w: 1.5, h: 1.8, floors: 2, f0: 3.2 },
        { name: 'Orta (5 Kat)', xBase: 0.0, w: 1.6, h: 3.4, floors: 5, f0: 1.8 },
        { name: 'Yüksek (9 Kat)', xBase: 3.8, w: 1.7, h: 5.0, floors: 9, f0: 0.95 }
      ];
    },
    update(state, dt) {
      state.simT += dt;
    },
    render2D(lab, state) {
      lab.setView(0, 2.3, 14.5);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const t = state.simT;
      const omega = 2 * Math.PI * state.fGround;
      const isolated = Number(state.isolator) === 1;

      // Ground shake table horizontal displacement (amplified slightly visually for clarity)
      const tableX = state.A0 * 2.2 * Math.sin(omega * t);

      // Fixed laboratory shake-table guide rail & reinforced concrete bedrock foundation
      lab.drawLabBench(-0.7, -7.4, 7.4, { thickness: 0.36, ticks: true });

      const isDark = lab.isDark;
      const anyResonance = state.buildings.some((b) => {
        const { amplitude: ae } = baseExcitationResponse(state.A0, state.fGround, b.f0, isolated);
        return ae / Math.max(1e-4, state.A0) > 2.6;
      });

      // Ambient studio radial wash shifting warm amber-red when a building enters resonance
      ctx.save();
      const pBgC = lab.toScreen(0, 2.5);
      const bgR = Math.max(90, 7.8 * lab.scale);
      const bgWash = ctx.createRadialGradient(pBgC.x, pBgC.y, bgR * 0.06, pBgC.x, pBgC.y, bgR);
      if (anyResonance) {
        bgWash.addColorStop(0, isDark ? 'rgba(239, 68, 68, 0.16)' : 'rgba(239, 68, 68, 0.10)');
      } else if (isolated) {
        bgWash.addColorStop(0, isDark ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.09)');
      } else {
        bgWash.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.13)' : 'rgba(14, 165, 233, 0.08)');
      }
      bgWash.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bgWash;
      ctx.fillRect(pBgC.x - bgR, pBgC.y - bgR * 0.72, bgR * 2, bgR * 1.44);

      // Clipped reinforced concrete bedrock foundation below bench with hatch & aggregate speckles
      const pConcTL = lab.toScreen(-7.4, -1.06);
      const pConcBR = lab.toScreen(7.4, -1.85);
      const concW = Math.max(20, pConcBR.x - pConcTL.x);
      const concH = Math.max(10, pConcBR.y - pConcTL.y);
      const concGrad = ctx.createLinearGradient(0, pConcTL.y, 0, pConcBR.y);
      concGrad.addColorStop(0, isDark ? '#334155' : '#94a3b8');
      concGrad.addColorStop(0.5, isDark ? '#1e293b' : '#7a8ba0');
      concGrad.addColorStop(1, isDark ? '#0f172a' : '#64748b');
      ctx.fillStyle = concGrad;
      ctx.fillRect(pConcTL.x, pConcTL.y, concW, concH);
      ctx.save();
      ctx.beginPath();
      ctx.rect(pConcTL.x, pConcTL.y, concW, concH);
      ctx.clip();
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let hx = pConcTL.x + 6; hx < pConcBR.x + 18; hx += 15) {
        ctx.moveTo(hx, pConcTL.y);
        ctx.lineTo(hx - 14, pConcBR.y);
      }
      ctx.stroke();
      for (let ag = 0; ag < 28; ag++) {
        const ax = pConcTL.x + ((ag * 0.317 + 0.03) % 0.96) * concW;
        const ay = pConcTL.y + ((ag * 0.619 + 0.12) % 0.78) * concH;
        ctx.fillStyle = ag % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.22)';
        ctx.fillRect(ax, ay, 2.2, 2.2);
      }
      // Upper ambient shadow lip beneath bench underside
      const lipSh = ctx.createLinearGradient(0, pConcTL.y, 0, pConcTL.y + 7);
      lipSh.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
      lipSh.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = lipSh;
      ctx.fillRect(pConcTL.x, pConcTL.y, concW, 7);
      ctx.restore();
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(pConcTL.x, pConcTL.y, concW, concH);

      // Shadowed hydraulic servo-actuator cylinder housing on left with inlet hose & glowing LED
      const pCylTL = lab.toScreen(-7.4, -0.02);
      const pCylBR = lab.toScreen(-6.25, -0.68);
      const cylW = Math.max(12, pCylBR.x - pCylTL.x);
      const cylH = Math.max(10, pCylBR.y - pCylTL.y);
      ctx.strokeStyle = isDark ? 'rgba(245, 158, 11, 0.58)' : 'rgba(180, 83, 9, 0.58)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(pCylTL.x + cylW * 0.25, pCylBR.y);
      ctx.bezierCurveTo(pCylTL.x + cylW * 0.25, pCylBR.y + 12, pCylTL.x - 6, pCylBR.y + 10, pCylTL.x - 4, pCylTL.y + cylH * 0.5);
      ctx.stroke();

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
      ctx.shadowBlur = 9;
      ctx.shadowOffsetY = 3;
      const cylGrad = ctx.createLinearGradient(0, pCylTL.y, 0, pCylBR.y);
      cylGrad.addColorStop(0, '#64748b');
      cylGrad.addColorStop(0.28, '#334155');
      cylGrad.addColorStop(0.75, '#1e293b');
      cylGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = cylGrad;
      ctx.beginPath();
      ctx.roundRect(pCylTL.x, pCylTL.y, cylW, cylH, 4.5);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pCylTL.x, pCylTL.y, cylW, cylH, 4.5);
      ctx.stroke();

      // Actuator amber end flange & glowing servo LED
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.roundRect(pCylBR.x - 5, pCylTL.y - 2, 6, cylH + 4, 2);
      ctx.fill();
      const sLedX = pCylTL.x + 8;
      const sLedY = pCylTL.y + 7;
      const sLedG = ctx.createRadialGradient(sLedX, sLedY, 0.4, sLedX, sLedY, 5.5);
      sLedG.addColorStop(0, anyResonance ? '#ef4444' : '#34d399');
      sLedG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sLedG;
      ctx.beginPath();
      ctx.arc(sLedX, sLedY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sLedX, sLedY, 1.6, 0, Math.PI * 2);
      ctx.fill();

      // Gleaming chrome hydraulic piston rod extending to shake table
      const pRodL = lab.toScreen(-6.25, -0.35);
      const pRodR = lab.toScreen(-5.4 + tableX, -0.35);
      const rodGrad = ctx.createLinearGradient(0, pRodL.y - 4.8, 0, pRodL.y + 4.8);
      rodGrad.addColorStop(0, '#475569');
      rodGrad.addColorStop(0.28, '#f8fafc');
      rodGrad.addColorStop(0.65, '#94a3b8');
      rodGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = rodGrad;
      ctx.fillRect(pRodL.x, pRodL.y - 4.5, Math.max(4, pRodR.x - pRodL.x), 9);

      // Radially shaded clevis pin joint connecting piston rod to steel shake table
      const clevG = ctx.createRadialGradient(pRodR.x - 1.4, pRodR.y - 1.4, 0.6, pRodR.x, pRodR.y, 5.4);
      clevG.addColorStop(0, '#ffffff');
      clevG.addColorStop(0.55, '#94a3b8');
      clevG.addColorStop(1, '#0f172a');
      ctx.fillStyle = clevG;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(pRodR.x, pRodR.y, 5.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Shadowed heavy steel shake-table chassis riding on precision linear bearing rollers
      const pTL = lab.toScreen(-5.5 + tableX, 0);
      const pBR = lab.toScreen(5.5 + tableX, -0.58);
      const tblW = Math.max(20, pBR.x - pTL.x);
      const tblH = Math.max(8, pBR.y - pTL.y);
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 11;
      ctx.shadowOffsetY = 4;
      const tblGrad = ctx.createLinearGradient(0, pTL.y, 0, pBR.y);
      tblGrad.addColorStop(0, '#94a3b8');
      tblGrad.addColorStop(0.22, '#475569');
      tblGrad.addColorStop(0.76, '#1e293b');
      tblGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = tblGrad;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, tblW, tblH, 3.5);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = isDark ? 'rgba(203, 213, 225, 0.56)' : '#334155';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, tblW, tblH, 3.5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(pTL.x + 6, pTL.y + 1.5, Math.max(0, tblW - 12), 1.8);

      // Precision 3D shaded linear bearing rollers between platform and bench rail
      for (const rx of [-4.4, -1.6, 1.6, 4.4]) {
        const pr = lab.toScreen(rx + tableX, -0.64);
        const rg = ctx.createRadialGradient(pr.x - 1.2, pr.y - 1.2, 0.5, pr.x, pr.y, 4.8);
        rg.addColorStop(0, '#f8fafc');
        rg.addColorStop(0.6, '#94a3b8');
        rg.addColorStop(1, '#1e293b');
        ctx.fillStyle = rg;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Render 3 realistic multi-story architectural structural buildings
      for (const b of state.buildings) {
        const { amplitude: Aeff, phase: phi } = baseExcitationResponse(state.A0, state.fGround, b.f0, isolated);
        const ratio = Aeff / Math.max(1e-4, state.A0);
        const swayAmp = clamp(Aeff * 2.0, 0, 1.55);
        const topDisp = swayAmp * Math.sin(omega * t - phi);
        const inResonance = ratio > 2.6;

        const baseOffsetY = isolated ? 0.34 : 0;
        const bx = b.xBase + tableX;
        const baseShift = isolated ? -tableX * 0.45 : 0;
        const getXAt = (u) => bx + baseShift + topDisp * Math.sin((Math.PI * 0.5) * u);

        // Laminated steel-rubber elastomeric seismic base isolator pads with curved lateral shear flex
        if (isolated) {
          [-b.w * 0.36, b.w * 0.36].forEach((off) => {
            const p1 = lab.toScreen(bx + off, 0);
            const p2 = lab.toScreen(bx + off + baseShift, baseOffsetY);
            const midY = (p1.y + p2.y) * 0.5;
            ctx.save();
            ctx.lineCap = 'butt';
            ctx.strokeStyle = '#064e3b';
            ctx.lineWidth = 14;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.bezierCurveTo(p1.x, midY, p2.x, midY, p2.x, p2.y);
            ctx.stroke();
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 9.5;
            ctx.stroke();
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1.4;
            for (const fShim of [0.25, 0.5, 0.75]) {
              const sx = p1.x + (p2.x - p1.x) * (fShim * fShim * (3 - 2 * fShim));
              const sy = p1.y + (p2.y - p1.y) * fShim;
              ctx.beginPath();
              ctx.moveTo(sx - 6, sy);
              ctx.lineTo(sx + 6, sy);
              ctx.stroke();
            }
            // Top & bottom bolted steel anchor plates on isolator bearing
            ctx.fillStyle = '#334155';
            ctx.fillRect(p1.x - 8, p1.y - 2.5, 16, 2.8);
            ctx.fillRect(p2.x - 8, p2.y - 0.5, 16, 2.8);
            ctx.restore();
          });
        }

        const strokeCol = inResonance ? PALETTE.red : isolated ? PALETTE.emerald : PALETTE.blue;
        const pBldTop = lab.toScreen(getXAt(1), baseOffsetY + b.h);
        const pBldBot = lab.toScreen(getXAt(0), baseOffsetY);
        const facG = ctx.createLinearGradient(pBldBot.x - b.w * 0.5 * lab.scale, pBldTop.y, pBldBot.x + b.w * 0.5 * lab.scale, pBldBot.y);
        if (inResonance) {
          facG.addColorStop(0, isDark ? 'rgba(239, 68, 68, 0.42)' : 'rgba(254, 202, 202, 0.72)');
          facG.addColorStop(1, isDark ? 'rgba(127, 29, 29, 0.52)' : 'rgba(248, 113, 113, 0.48)');
        } else if (isolated) {
          facG.addColorStop(0, isDark ? 'rgba(16, 185, 129, 0.34)' : 'rgba(209, 250, 229, 0.74)');
          facG.addColorStop(1, isDark ? 'rgba(6, 78, 59, 0.44)' : 'rgba(110, 231, 183, 0.42)');
        } else {
          facG.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.32)' : 'rgba(224, 242, 254, 0.78)');
          facG.addColorStop(1, isDark ? 'rgba(30, 58, 138, 0.46)' : 'rgba(147, 197, 253, 0.44)');
        }

        ctx.save();
        const traceBuilding = () => {
          ctx.beginPath();
          const segs = 16;
          for (let i = 0; i <= segs; i++) {
            const u = i / segs;
            const sp = lab.toScreen(getXAt(u) - b.w * 0.5, baseOffsetY + u * b.h);
            if (i === 0) ctx.moveTo(sp.x, sp.y);
            else ctx.lineTo(sp.x, sp.y);
          }
          for (let i = segs; i >= 0; i--) {
            const u = i / segs;
            const sp = lab.toScreen(getXAt(u) + b.w * 0.5, baseOffsetY + u * b.h);
            ctx.lineTo(sp.x, sp.y);
          }
          ctx.closePath();
        };

        // Elevation shadow (or vivid crimson resonance danger halo) behind deformed silhouette
        ctx.save();
        ctx.shadowColor = inResonance
          ? 'rgba(239, 68, 68, 0.62)'
          : (isDark ? 'rgba(0, 0, 0, 0.46)' : 'rgba(15, 23, 42, 0.18)');
        ctx.shadowBlur = inResonance ? 18 : 11;
        ctx.shadowOffsetY = inResonance ? 0 : 3;
        ctx.fillStyle = facG;
        traceBuilding();
        ctx.fill();
        ctx.restore();

        // Clipped architectural cross-bracing, glass-sheen windows & floor slabs
        ctx.save();
        traceBuilding();
        ctx.clip();
        const winCols = 3;
        for (let fl = 0; fl < b.floors; fl++) {
          const u0 = fl / b.floors;
          const u1 = (fl + 1) / b.floors;
          const uMid = (u0 + u1) * 0.5;
          const cx0 = getXAt(u0);
          const cx1 = getXAt(u1);
          const cxM = getXAt(uMid);
          const y0 = baseOffsetY + u0 * b.h;
          const y1 = baseOffsetY + u1 * b.h;

          const bBL = lab.toScreen(cx0 - b.w * 0.48, y0);
          const bBR = lab.toScreen(cx0 + b.w * 0.48, y0);
          const bTL = lab.toScreen(cx1 - b.w * 0.48, y1);
          const bTR = lab.toScreen(cx1 + b.w * 0.48, y1);
          ctx.strokeStyle = inResonance ? 'rgba(248, 113, 113, 0.38)' : 'rgba(148, 163, 184, 0.32)';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(bBL.x, bBL.y); ctx.lineTo(bTR.x, bTR.y);
          ctx.moveTo(bBR.x, bBR.y); ctx.lineTo(bTL.x, bTL.y);
          ctx.stroke();

          // Illuminated rounded architectural curtain-wall windows with subtle specular diagonal glint
          const floorHWorld = b.h / b.floors;
          const winW = b.w * 0.21;
          const winH = floorHWorld * 0.50;
          for (let wc = 0; wc < winCols; wc++) {
            const wxOff = (wc - 1) * (b.w * 0.29);
            const pWTL = lab.toScreen(cxM + wxOff - winW * 0.5, y0 + floorHWorld * 0.75);
            const pWBR = lab.toScreen(cxM + wxOff + winW * 0.5, y0 + floorHWorld * 0.75 - winH);
            const ww = Math.max(2, pWBR.x - pWTL.x);
            const wh = Math.max(2, pWBR.y - pWTL.y);
            ctx.fillStyle = inResonance
              ? (isDark ? 'rgba(254, 202, 202, 0.72)' : 'rgba(254, 226, 226, 0.88)')
              : isolated
                ? (isDark ? 'rgba(167, 243, 208, 0.64)' : 'rgba(236, 253, 245, 0.90)')
                : (isDark ? 'rgba(186, 230, 253, 0.64)' : 'rgba(240, 249, 255, 0.90)');
            ctx.beginPath();
            ctx.roundRect(pWTL.x, pWTL.y, ww, wh, Math.min(2.2, ww * 0.25, wh * 0.25));
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
            ctx.fillRect(pWTL.x + 1, pWTL.y + 1, Math.max(1, ww - 2), Math.max(1, wh * 0.26));
            ctx.strokeStyle = strokeCol;
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }

          // Floor concrete/steel slab beam
          const pL = lab.toScreen(cx1 - b.w * 0.5, y1);
          const pR = lab.toScreen(cx1 + b.w * 0.5, y1);
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(pL.x, pL.y);
          ctx.lineTo(pR.x, pR.y);
          ctx.stroke();
        }
        ctx.restore();

        // Outer structural steel column silhouette outline + rooftop cornice coping
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.6;
        traceBuilding();
        ctx.stroke();
        const pRoofL = lab.toScreen(getXAt(1) - b.w * 0.54, baseOffsetY + b.h);
        const pRoofR = lab.toScreen(getXAt(1) + b.w * 0.54, baseOffsetY + b.h);
        ctx.strokeStyle = isDark ? '#e2e8f0' : '#334155';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pRoofL.x, pRoofL.y);
        ctx.lineTo(pRoofR.x, pRoofR.y);
        ctx.stroke();

        // Rooftop steel mast + glowing radial seismic accelerometer beacon (with alarm ring in resonance)
        const pMastBase = lab.toScreen(getXAt(1), baseOffsetY + b.h);
        const pRoof = lab.toScreen(getXAt(1), baseOffsetY + b.h + 0.18);
        ctx.strokeStyle = isDark ? '#cbd5e1' : '#475569';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pMastBase.x, pMastBase.y);
        ctx.lineTo(pRoof.x, pRoof.y);
        ctx.stroke();

        const bGlowR = inResonance ? 16 : 9;
        const bGlow = ctx.createRadialGradient(pRoof.x, pRoof.y, 1, pRoof.x, pRoof.y, bGlowR);
        bGlow.addColorStop(0, inResonance ? 'rgba(239, 68, 68, 0.86)' : 'rgba(16, 185, 129, 0.65)');
        bGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(pRoof.x, pRoof.y, bGlowR, 0, Math.PI * 2);
        ctx.fill();
        if (inResonance) {
          const pulse = (t * 2.2) % 1;
          ctx.strokeStyle = `rgba(248, 113, 113, ${((1 - pulse) * 0.72).toFixed(2)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(pRoof.x, pRoof.y, 5 + pulse * 14, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = inResonance ? '#fca5a5' : '#6ee7b7';
        ctx.beginPath();
        ctx.arc(pRoof.x, pRoof.y, inResonance ? 4.2 : 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.restore();

        lab.queueLabel(`f₀=${b.f0}Hz`, getXAt(1), baseOffsetY + b.h + 0.52, { color: strokeCol });
      }

      lab.registerScrubHandle(
        'ground_freq',
        0,
        -0.35,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.fGround;
          state.fGround = clamp(Math.round((base + dxPx / 65) * 20) / 20, 0.4, 4.2);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Zemin frekansı f', getValue: () => state.fGround }
      );
    },
    measure(state) {
      const isolated = Number(state.isolator) === 1;
      const amplitudeAt = (f, f0) => baseExcitationResponse(state.A0, f, f0, isolated).amplitude;

      const Ashort = amplitudeAt(state.fGround, 3.2);
      const Amid = amplitudeAt(state.fGround, 1.8);
      const Atall = amplitudeAt(state.fGround, 0.95);
      const maxGain = Math.max(Ashort, Amid, Atall) / Math.max(1e-4, state.A0);

      return {
        metrics: [
          { label: 'Zemin Frekansı', value: fmt(state.fGround, 2), unit: 'Hz' },
          { label: 'Kısa Bina', value: fmt(Ashort, 2), unit: 'm' },
          { label: 'Orta Bina', value: fmt(Amid, 2), unit: 'm' },
          { label: 'Yüksek Bina', value: fmt(Atall, 2), unit: 'm' },
          { label: 'En Çok Büyütme', value: fmt(maxGain, 2), unit: '×' },
          { label: 'İzolatör', value: isolated ? 'Aktif' : 'Kapalı', unit: '' }
        ],
        headers: ['f_zemin (Hz)', 'İzolatör', 'A_kısa (m)', 'A_orta (m)', 'A_yüksek (m)', 'Maks A/A₀'],
        row: [fmt(state.fGround, 2), isolated ? 'Aktif' : 'Kapalı', fmt(Ashort, 2), fmt(Amid, 2), fmt(Atall, 2), fmt(maxGain, 2)],
        plot: {
          title: 'Rezonans Genlik Eğrisi',
          xLabel: 'f (Hz)',
          yLabel: 'Genlik (m)',
          xMin: 0.4,
          xMax: 4.2,
          yMin: 0,
          yMax: Math.max(0.8, state.A0 * 7.5),
          color: PALETTE.blue,
          primaryLabel: 'Orta bina',
          curveFn: (ff) => amplitudeAt(ff, 1.8),
          secondaryFn: (ff) => amplitudeAt(ff, 0.95),
          secondaryColor: PALETTE.red,
          secondaryLabel: 'Yüksek bina',
          point: { x: state.fGround, y: Amid }
        }
      };
    }
  }
];
