/**
 * TYMM 10. Sınıf Fizik — 4. Tema: Dalgalar
 * Simülasyonlar: FİZ.10.4.1, FİZ.10.4.2, FİZ.10.4.6
 */
import { CONST, clamp, deg2rad, fmt, baseExcitationResponse } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { addBench, addInstrumentDisplay, orientCylinderSegment, pbrMat } from '../../core/rigs3d_helpers.js';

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
    title: 'Basit Sarkaç ve Yaylı Sistem',
    skill: 'FBAB8 • Periyot, Frekans ve Eşzamanlılık',
    outcome: 'Titreşim, periyot (T), frekans (f) ve genlik (A) kavramlarını basit sarkaç ve yay-kütle osilatörü üzerinde karşılaştırarak açıklar.',
    context: 'Mekanik saat sarkacı ile süspansiyon yaylı kütlesinin periyodik hareketlerini yan yana eşzamanlı gözlemleyip aynı periyoda ayarlamak.',
    steps: [
      'Tahmin Et: Basit sarkaç ile yay–kütle sisteminde kütleyi iki katına çıkarırsan hangisinin periyodu değişir, hangisininki sabit kalır?',
      'Gözle: İp uzunluğu, sarkaç kütlesi, yay kütlesi, yay sertliği ve genlikleri ayrı ayrı değiştirerek iki sistemin periyotlarını karşılaştır.',
      'Açıkla: Her iki salınım sisteminin periyodunu belirleyen ve etkilemeyen değişkenleri gözlem verilerinle özetle.'
    ],
    misconception: 'Basit sarkacın periyodu ucuna asılan kütleye bağlıdır yanılgısı; küçük açılarda sarkaç periyodu kütleden bağımsızdır, oysa yaylı osilatörde periyot kütle ve yay sabitine bağlıdır.',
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
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(pPostLT.x, pPostLT.y);
      ctx.lineTo(pPostLB.x, pPostLB.y);
      ctx.moveTo(pPostRT.x, pPostRT.y);
      ctx.lineTo(pPostRB.x, pPostRB.y);
      ctx.stroke();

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
      // Subtle translucent protractor degree arc behind pivot
      ctx.fillStyle = lab.isDark ? 'rgba(30, 41, 59, 0.72)' : 'rgba(226, 232, 240, 0.85)';
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(pPiv.x, pPiv.y, 26, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Anodized top clamp block
      ctx.fillStyle = '#334155';
      lab._roundRect(ctx, pPiv.x - 14, pPiv.y - 9, 28, 12, 3);
      ctx.fill();
      ctx.strokeStyle = c.metalLight;
      ctx.stroke();

      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(pPiv.x, pPiv.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.restore();
      const pendulumMass = state.pendulumMass ?? 1.5;
      lab.drawMechanicsBody(bobX, bobY, 0, { color: PALETTE.amber, minPx: 12 + 3 * Math.cbrt(pendulumMass) });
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
      lab.drawBlock(sx0, blockY, 1.1, 0.9, { color: PALETTE.cyan, label: `${state.m} kg` });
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

      // Grounded lab gantry frame + brass collars + vertical millimeter post
      [-2.8, 2.8].forEach((px) => {
        const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.65, 0.09, 0.72)), frameMat);
        foot.position.set(px, 0.045, 0);
        const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.06, 3.88, 16)), steelMat);
        post.position.set(px, 1.94, 0);
        post.castShadow = true;
        vp.simRoot.add(foot, post);
      });
      const beam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.2, 0.18, 0.36)), frameMat);
      beam.position.set(0, 3.9, 0);
      beam.castShadow = true;
      vp.simRoot.add(beam);

      // Pendulum (left) with machined brass pivot chuck & lathe-style weight bob
      const pendPivot = new THREE.Group();
      pendPivot.position.set(-1.5, 3.82, 0);
      const chuck = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 16)), brassMat);
      chuck.rotation.x = Math.PI / 2;
      pendPivot.add(chuck);
      vp.simRoot.add(pendPivot);

      const cordMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.56, metalness: 0.24 }));
      const rod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 1, 12)), cordMat);
      rod.position.y = -0.5;
      rod.castShadow = true;
      pendPivot.add(rod);

      const bob = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.26, 24, 20)), brassMat);
      bob.position.y = -1;
      bob.castShadow = true;
      pendPivot.add(bob);

      // True 3D helical wire spring-mass oscillator (right)
      const hPts = [];
      for (let i = 0; i <= 140; i++) {
        const u = i / 140;
        const a = u * 9 * Math.PI * 2;
        hPts.push(new THREE.Vector3(Math.cos(a) * 0.18, u - 0.5, Math.sin(a) * 0.18));
      }
      const springGeo = vp.track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hPts), 140, 0.022, 8, false));
      const springCyl = new THREE.Mesh(springGeo, vp.track(new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.24, metalness: 0.72 })));
      springCyl.position.set(1.5, 3.0, 0);
      springCyl.castShadow = true;
      vp.simRoot.add(springCyl);
      const springClamp = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.095, 0.11, 0.12, 16)), brassMat);
      springClamp.position.set(1.5, 3.77, 0);
      vp.simRoot.add(springClamp);

      const rulerScale = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 2.8, 0.04)), vp.pbr ? vp.pbr('ruler') : steelMat);
      rulerScale.position.set(2.25, 1.65, -0.15);
      vp.simRoot.add(rulerScale);

      const massMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.24, metalness: 0.45 }));
      const massBox = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.28, 0.28, 0.48, 22)), massMat);
      massBox.position.set(1.5, 2.0, 0);
      massBox.castShadow = true;
      vp.simRoot.add(massBox);
      const massCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.083, 0.109, 0.077, 16)), brassMat);
      vp.simRoot.add(massCollar);
      const leftScreen = addInstrumentDisplay(vp, vp.simRoot, [-1.55, 0.83, -0.29], 1.62, 0.47);
      const rightScreen = addInstrumentDisplay(vp, vp.simRoot, [1.55, 0.79, -0.29], 1.62, 0.47);

      // Slender bench stands grounding leftScreen & rightScreen onto bench top (y = 0)
      const addScreenStand = (sx, sy) => {
        const bottomY = Math.max(0.06, sy - 0.235);
        const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.04, 0.24)), frameMat);
        foot.position.set(sx, 0.02, -0.29);
        const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.026, bottomY, 12)), steelMat);
        post.position.set(sx, bottomY * 0.5, -0.29);
        const yoke = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.03, 0.05)), brassMat);
        yoke.position.set(sx, bottomY, -0.29);
        vp.simRoot.add(foot, post, yoke);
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
      const ctx = lab.ctx;
      const c = lab.colors;

      const t = state.simT;
      const lambda = state.v / state.f;
      const k = (2 * Math.PI) / lambda;
      const omega = 2 * Math.PI * state.f;
      const xRef = 4.0;

      // Graduated laboratory wave tank reference rail at bottom
      lab.drawLabBench(-2.55, -0.8, 12.6, { thickness: 0.34, ticks: true });

      // Translucent acrylic wave tank / test channel backdrop
      const pTankTL = lab.toScreen(0, 1.65);
      const pTankBR = lab.toScreen(12, -1.65);
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(6, 182, 212, 0.05)' : 'rgba(14, 165, 233, 0.06)';
      ctx.fillRect(pTankTL.x, pTankTL.y, pTankBR.x - pTankTL.x, pTankBR.y - pTankTL.y);
      ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.24)' : 'rgba(2, 132, 199, 0.26)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(pTankTL.x, pTankTL.y, pTankBR.x - pTankTL.x, pTankBR.y - pTankTL.y);

      // Motorized mechanical wave oscillator driver on left (x = -0.85..0) & absorber clamp on right (x = 12)
      const pDrvTL = lab.toScreen(-0.85, 0.75);
      const pDrvBR = lab.toScreen(0.0, -2.55);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.5;
      lab._roundRect(ctx, pDrvTL.x, pDrvTL.y, pDrvBR.x - pDrvTL.x, pDrvBR.y - pDrvTL.y, 4);
      ctx.fill();
      ctx.stroke();

      // Right-hand damped wall clamp
      const pEndTL = lab.toScreen(12.0, 1.4);
      const pEndBR = lab.toScreen(12.45, -2.55);
      ctx.fillStyle = '#334155';
      ctx.fillRect(pEndTL.x, pEndTL.y, pEndBR.x - pEndTL.x, pEndBR.y - pEndTL.y);
      ctx.strokeRect(pEndTL.x, pEndTL.y, pEndBR.x - pEndTL.x, pEndBR.y - pEndTL.y);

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

      if (state.waveType === 'transverse') {
        // Reciprocating vertical oscillator piston head flush with rope start at x = 0
        const yDrv = state.A * Math.sin(-omega * t);
        const pPist = lab.toScreen(0, yDrv);
        const pDrvMid = lab.toScreen(-0.42, 0);
        ctx.save();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(pDrvMid.x, pDrvMid.y);
        ctx.lineTo(pPist.x, pPist.y);
        ctx.stroke();
        ctx.fillStyle = PALETTE.amber;
        ctx.beginPath();
        ctx.arc(pPist.x, pPist.y, 5, 0, Math.PI * 2);
        ctx.fill();

        // Luminous wave bloom halo under string
        ctx.strokeStyle = PALETTE.cyan;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = 11;
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const wx = (12 * i) / 120;
          const wy = state.A * Math.sin(k * wx - omega * t);
          const sp = lab.toScreen(wx, wy);
          if (i === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }
        ctx.stroke();

        // Crisp core glowing string
        ctx.globalAlpha = 1;
        ctx.strokeStyle = lab.isDark ? '#67e8f9' : '#0284c7';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Luminous crest highlights & zero-crossing node markers
        const firstCrest = (((omega * t + Math.PI * 0.5) / k) % lambda + lambda) % lambda;
        for (let xc = firstCrest; xc <= 12; xc += lambda) {
          const pCr = lab.toScreen(xc, state.A);
          ctx.fillStyle = PALETTE.amber;
          ctx.globalAlpha = 0.35;
          ctx.beginPath();
          ctx.arc(pCr.x, pCr.y, 9.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(pCr.x, pCr.y, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        const halfLam = lambda * 0.5;
        const firstNode = (((omega * t) / k) % halfLam + halfLam) % halfLam;
        for (let xn = firstNode; xn <= 12; xn += halfLam) {
          const pNd = lab.toScreen(xn, 0);
          ctx.fillStyle = lab.isDark ? 'rgba(248, 250, 252, 0.78)' : 'rgba(15, 23, 42, 0.58)';
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(pNd.x, pNd.y, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Discrete beads along rope
        for (let i = 0; i <= 24; i++) {
          const wx = i * 0.5;
          const wy = state.A * Math.sin(k * wx - omega * t);
          const sp = lab.toScreen(wx, wy);
          const isRef = Math.abs(wx - xRef) < 0.01;
          ctx.fillStyle = isRef ? PALETTE.red : PALETTE.blue;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, isRef ? 7.2 : 3.6, 0, Math.PI * 2);
          ctx.fill();
          if (isRef) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
        }
        ctx.restore();

        // Highlighted particle vertical oscillation velocity v_t = -A·ω·cos(kx - ωt)
        const yRef = state.A * Math.sin(k * xRef - omega * t);
        const vt = -state.A * omega * Math.cos(k * xRef - omega * t);
        if (Math.abs(vt) > 0.2) {
          lab.drawVector(xRef, yRef, 0, clamp(vt * 0.18, -2.0, 2.0), { color: PALETTE.red, label: 'v_t' });
        }

        // Wavelength λ bracket between two crests if λ <= 11
        if (lambda <= 11) {
          const crest1 = (((omega * t + Math.PI * 0.5) / k) % lambda + lambda) % lambda;
          const crest2 = crest1 + lambda;
          if (crest2 <= 12) {
            const p1 = lab.toScreen(crest1, state.A + 0.45);
            const p2 = lab.toScreen(crest2, state.A + 0.45);
            ctx.save();
            ctx.strokeStyle = PALETTE.amber;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y + 8);
            ctx.lineTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.lineTo(p2.x, p2.y + 8);
            ctx.stroke();
            ctx.restore();
            lab.queueLabel('λ', (crest1 + crest2) * 0.5, state.A + 0.72, { color: PALETTE.amber });
          }
        }
      } else {
        // LONGITUDINAL SLINKY WAVE with volumetric compression/rarefaction pressure shading & 3D metallic coils
        const nCoils = 48;
        const dxMax = displacementAmplitude(state, k);
        const coilH = 0.85;
        ctx.save();
        // Volumetric compression glow bands where cos(kx - wt) < 0 (maximum compression)
        for (let i = 0; i < 60; i++) {
          const xA = (12 * i) / 60;
          const xB = (12 * (i + 1)) / 60;
          const xMid = (xA + xB) * 0.5;
          const comp = -Math.cos(k * xMid - omega * t); // +1 at compression center, -1 at rarefaction
          if (comp > 0.05) {
            const pA = lab.toScreen(xA, coilH * 0.95);
            const pB = lab.toScreen(xB, -coilH * 0.95);
            ctx.fillStyle = PALETTE.cyan;
            ctx.globalAlpha = comp * 0.22;
            ctx.fillRect(pA.x, pA.y, pB.x - pA.x + 1, pB.y - pA.y);
          }
        }
        ctx.globalAlpha = 1;

        for (let i = 0; i <= nCoils; i++) {
          const x0 = (12 * i) / nCoils;
          const taper = Math.sin((Math.PI * x0) / 12);
          const disp = dxMax * taper * Math.sin(k * x0 - omega * t);
          const wx = x0 + disp;
          const isRef = i === 16; // x0 = 4.0 m
          const pTop = lab.toScreen(wx, coilH);
          const pBot = lab.toScreen(wx, -coilH);
          const cy = (pTop.y + pBot.y) * 0.5;
          const ry = (pBot.y - pTop.y) * 0.5;

          if (isRef) {
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
            ctx.lineWidth = 9;
            ctx.beginPath();
            ctx.ellipse(pTop.x, cy, 7.5, ry, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.strokeStyle = isRef ? PALETTE.red : '#38bdf8';
          ctx.lineWidth = isRef ? 4.0 : 2.3;
          ctx.beginPath();
          ctx.ellipse(pTop.x, cy, 6.5, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Specular highlight arc on top half of coil
          ctx.strokeStyle = isRef ? '#fecaca' : 'rgba(255, 255, 255, 0.55)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.ellipse(pTop.x, cy, 6.5, ry, 0, -Math.PI * 0.85, -Math.PI * 0.15);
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
      const lambda = state.v / state.f;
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
      return { beads, count, links, longitudinalGuide, screen };
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.beads) return;
      const lambda = state.v / state.f;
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
    title: 'Bina Rezonansı ve İzolatör',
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
      question: 'Doğal frekansı f_0 = 1.8 Hz olan 5 katlı bir bina, aşağıdaki hangi zemin deprem dalgası frekansında en büyük genlikle (rezonans) sallanır?',
      options: ['0.5 Hz', '1.8 Hz', '3.6 Hz', '5.0 Hz'],
      correct: 1,
      explanation: 'Zorlayıcı zemin deprem dalgasının frekansı, binanın kendi doğal salınım frekansı (1.8 Hz) ile tam çakıştığında enerji aktarımı en üst düzeye çıkar ve bina rezonansa girerek en büyük genlikle sallanır.'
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
      const ctx = lab.ctx;
      const c = lab.colors;

      const t = state.simT;
      const omega = 2 * Math.PI * state.fGround;
      const isolated = Number(state.isolator) === 1;

      // Ground shake table horizontal displacement (amplified slightly visually for clarity)
      const tableX = state.A0 * 2.2 * Math.sin(omega * t);

      // Fixed laboratory shake-table guide rail & reinforced concrete bedrock foundation
      lab.drawLabBench(-0.7, -7.4, 7.4, { thickness: 0.36, ticks: true });

      ctx.save();
      // Reinforced concrete bedrock foundation below bench
      const pConcTL = lab.toScreen(-7.4, -1.06);
      const pConcBR = lab.toScreen(7.4, -1.85);
      const concGrad = ctx.createLinearGradient(0, pConcTL.y, 0, pConcBR.y);
      concGrad.addColorStop(0, lab.isDark ? '#334155' : '#94a3b8');
      concGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#64748b');
      ctx.fillStyle = concGrad;
      ctx.fillRect(pConcTL.x, pConcTL.y, pConcBR.x - pConcTL.x, pConcBR.y - pConcTL.y);
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(pConcTL.x, pConcTL.y, pConcBR.x - pConcTL.x, pConcBR.y - pConcTL.y);
      // Diagonal concrete structural hatching
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let hx = pConcTL.x + 8; hx < pConcBR.x; hx += 16) {
        ctx.moveTo(hx, pConcTL.y);
        ctx.lineTo(hx - 14, pConcBR.y);
      }
      ctx.stroke();

      // Bolted hydraulic actuator cylinder housing on left (clear of max shake table stroke)
      const pCylTL = lab.toScreen(-7.4, -0.02);
      const pCylBR = lab.toScreen(-6.25, -0.68);
      const cylGrad = ctx.createLinearGradient(0, pCylTL.y, 0, pCylBR.y);
      cylGrad.addColorStop(0, '#475569');
      cylGrad.addColorStop(0.45, '#1e293b');
      cylGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = cylGrad;
      lab._roundRect(ctx, pCylTL.x, pCylTL.y, pCylBR.x - pCylTL.x, pCylBR.y - pCylTL.y, 4);
      ctx.fill();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Hydraulic cylinder end flange & status indicator
      ctx.fillStyle = PALETTE.amber;
      ctx.fillRect(pCylBR.x - 4, pCylTL.y - 2, 5, pCylBR.y - pCylTL.y + 4);

      // Gleaming chrome hydraulic piston rod extending to shake table
      const pRodL = lab.toScreen(-6.25, -0.35);
      const pRodR = lab.toScreen(-5.4 + tableX, -0.35);
      const rodGrad = ctx.createLinearGradient(0, pRodL.y - 4.5, 0, pRodL.y + 4.5);
      rodGrad.addColorStop(0, '#f8fafc');
      rodGrad.addColorStop(0.4, '#94a3b8');
      rodGrad.addColorStop(1, '#334155');
      ctx.fillStyle = rodGrad;
      ctx.fillRect(pRodL.x, pRodL.y - 4.5, Math.max(4, pRodR.x - pRodL.x), 9);

      // Clevis pin joint connecting piston rod to steel shake table
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pRodR.x, pRodR.y, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Shake table steel platform riding on linear rail bearings
      const pTL = lab.toScreen(-5.5 + tableX, 0);
      const pBR = lab.toScreen(5.5 + tableX, -0.58);
      const tblGrad = ctx.createLinearGradient(0, pTL.y, 0, pBR.y);
      tblGrad.addColorStop(0, '#64748b');
      tblGrad.addColorStop(0.25, '#334155');
      tblGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = tblGrad;
      ctx.fillRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);

      // Precision linear bearing rollers between platform and bench rail
      for (const rx of [-4.4, -1.6, 1.6, 4.4]) {
        const pr = lab.toScreen(rx + tableX, -0.64);
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Render 3 realistic multi-story structural buildings
      for (const b of state.buildings) {
        const { amplitude: Aeff, phase: phi } = baseExcitationResponse(state.A0, state.fGround, b.f0, isolated);
        const ratio = Aeff / Math.max(1e-4, state.A0);
        const swayAmp = clamp(Aeff * 2.0, 0, 1.55);
        const topDisp = swayAmp * Math.sin(omega * t - phi);
        const inResonance = ratio > 2.6;

        const baseOffsetY = isolated ? 0.34 : 0;
        const bx = b.xBase + tableX;

        // Draw laminated steel-rubber elastomeric seismic base isolator pads if enabled
        if (isolated) {
          const padShift = -tableX * 0.45;
          [-b.w * 0.36, b.w * 0.36].forEach((off) => {
            const p1 = lab.toScreen(bx + off, 0);
            const p2 = lab.toScreen(bx + off + padShift, baseOffsetY);
            ctx.save();
            // Outer rubber bearing shear block
            ctx.strokeStyle = '#065f46';
            ctx.lineWidth = 13;
            ctx.lineCap = 'butt';
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
            // Emerald elastomeric core & internal horizontal steel shims
            ctx.strokeStyle = PALETTE.emerald;
            ctx.lineWidth = 9;
            ctx.stroke();
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1.3;
            for (const fShim of [0.25, 0.5, 0.75]) {
              const sx = p1.x + (p2.x - p1.x) * fShim;
              const sy = p1.y + (p2.y - p1.y) * fShim;
              ctx.beginPath();
              ctx.moveTo(sx - 5.5, sy);
              ctx.lineTo(sx + 5.5, sy);
              ctx.stroke();
            }
            ctx.restore();
          });
        }

        // Draw flexible cantilever building frame floor-by-floor with structural cross-bracing & windows
        const strokeCol = inResonance ? PALETTE.red : isolated ? PALETTE.emerald : PALETTE.blue;
        const fillCol = inResonance
          ? 'rgba(239, 68, 68, 0.24)'
          : isolated
            ? 'rgba(16, 185, 129, 0.16)'
            : 'rgba(59, 130, 246, 0.16)';

        const baseShift = isolated ? -tableX * 0.45 : 0;
        const getXAt = (u) => bx + baseShift + topDisp * Math.sin((Math.PI * 0.5) * u);

        ctx.save();
        // Filled deformed building silhouette
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.6;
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
        ctx.fill();
        ctx.stroke();

        // Structural cross-bracing (X-bracing), floor slabs & illuminated architectural windows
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

          // Subtle diagonal steel cross-bracing inside each floor bay
          const bBL = lab.toScreen(cx0 - b.w * 0.48, y0);
          const bBR = lab.toScreen(cx0 + b.w * 0.48, y0);
          const bTL = lab.toScreen(cx1 - b.w * 0.48, y1);
          const bTR = lab.toScreen(cx1 + b.w * 0.48, y1);
          ctx.strokeStyle = inResonance ? 'rgba(248, 113, 113, 0.34)' : 'rgba(148, 163, 184, 0.28)';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(bBL.x, bBL.y); ctx.lineTo(bTR.x, bTR.y);
          ctx.moveTo(bBR.x, bBR.y); ctx.lineTo(bTL.x, bTL.y);
          ctx.stroke();

          // Illuminated multi-pane windows across each floor
          const floorHWorld = b.h / b.floors;
          const winW = b.w * 0.20;
          const winH = floorHWorld * 0.48;
          for (let wc = 0; wc < winCols; wc++) {
            const wxOff = (wc - 1) * (b.w * 0.29);
            const pWTL = lab.toScreen(cxM + wxOff - winW * 0.5, y0 + floorHWorld * 0.74);
            const pWBR = lab.toScreen(cxM + wxOff + winW * 0.5, y0 + floorHWorld * 0.74 - winH);
            ctx.fillStyle = inResonance
              ? 'rgba(254, 202, 202, 0.65)'
              : isolated
                ? 'rgba(167, 243, 208, 0.58)'
                : 'rgba(186, 230, 253, 0.58)';
            ctx.fillRect(pWTL.x, pWTL.y, pWBR.x - pWTL.x, pWBR.y - pWTL.y);
            ctx.strokeStyle = strokeCol;
            ctx.lineWidth = 0.8;
            ctx.strokeRect(pWTL.x, pWTL.y, pWBR.x - pWTL.x, pWBR.y - pWTL.y);
          }

          // Floor concrete/steel slab beam
          const pL = lab.toScreen(cx1 - b.w * 0.5, y1);
          const pR = lab.toScreen(cx1 + b.w * 0.5, y1);
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(pL.x, pL.y);
          ctx.lineTo(pR.x, pR.y);
          ctx.stroke();
        }

        // Rooftop seismic accelerometer beacon
        const pRoof = lab.toScreen(getXAt(1), baseOffsetY + b.h + 0.1);
        ctx.fillStyle = inResonance ? PALETTE.red : PALETTE.emerald;
        if (inResonance) {
          ctx.shadowColor = PALETTE.red;
          ctx.shadowBlur = 10;
        }
        ctx.beginPath();
        ctx.arc(pRoof.x, pRoof.y, inResonance ? 4.4 : 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.restore();

        lab.queueLabel(`f₀=${b.f0}Hz`, getXAt(1), baseOffsetY + b.h + 0.52, { color: strokeCol });
      }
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
        headers: ['f_zemin (Hz)', 'İzolatör', 'A_kısa (m)', 'A_orta (m)', 'A_yüksek (m)', 'Maks A/A_0'],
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
