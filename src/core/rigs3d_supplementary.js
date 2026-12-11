/**
 * Bespoke 3D Apparatus Rigs — 21 Supplementary TYMM Curriculum Experiments
 * Grades 9 (6), 10 (6), 11 (8), 12 (1)
 */
import { conicalPendulum } from './math.js';
import {
  clamp, lerp, deg2rad, pbrMat, customMat, makeCordMat, addBench,
  makeHelixSpring, makeWheel3D, addBeakerWithFluid, addContactAO,
  addRetortStand, orientCylinderSegment, addDialGauge, addCalibratedMass,
  addLabPowerSupply, addJumperCable, addOpticsLens, addBindingPostPair
} from './rigs3d_helpers.js';

function getRootParent(vp) {
  return vp.simRoot || vp.scene;
}

function makeSimpleCar(vp, bodyHex = 0x2563eb, scale = 1) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const chassis = new THREE.Mesh(
    vp.track(new THREE.BoxGeometry(1.12 * scale, 0.22 * scale, 0.56 * scale)),
    customMat(vp, { color: bodyHex, roughness: 0.28, metalness: 0.35 })
  );
  chassis.position.y = 0.22 * scale;
  chassis.castShadow = true;

  const cabin = new THREE.Mesh(
    vp.track(new THREE.BoxGeometry(0.56 * scale, 0.20 * scale, 0.46 * scale)),
    pbrMat(vp, 'glass')
  );
  cabin.position.set(-0.06 * scale, 0.42 * scale, 0);

  const roof = new THREE.Mesh(
    vp.track(new THREE.BoxGeometry(0.50 * scale, 0.04 * scale, 0.44 * scale)),
    customMat(vp, { color: bodyHex, roughness: 0.3, metalness: 0.35 })
  );
  roof.position.set(-0.06 * scale, 0.53 * scale, 0);

  const wheels = [];
  const wr = 0.12 * scale;
  for (const wx of [-0.34 * scale, 0.34 * scale]) {
    for (const wz of [-0.30 * scale, 0.30 * scale]) {
      const w = makeWheel3D(vp, wr, 0.07 * scale, 0xd4a44c);
      w.position.set(wx, wr, wz);
      grp.add(w);
      wheels.push(w);
    }
  }
  grp.add(chassis, cabin, roof);
  return { group: grp, wheels, wheelR: wr };
}

function makeLabBulb(vp, root, x, yBot, z) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const base = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 20)), pbrMat(vp, 'castIron'));
  base.position.y = 0.06;
  const socket = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.12, 0.14, 18)), pbrMat(vp, 'brass'));
  socket.position.y = 0.19;
  const glass = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.22, 20, 16)), pbrMat(vp, 'glass'));
  glass.position.y = 0.44;
  const filMat = customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.2, roughness: 0.25 });
  const filament = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.09, 14, 12)), filMat);
  filament.position.y = 0.43;
  grp.add(base, socket, glass, filament);
  grp.position.set(x, yBot, z);
  root.add(grp);
  return { group: grp, filMat, filament };
}

export function createSupplementaryRig3D(sim) {
  const code = sim?.code || '';

  // ═══════════════════════════════════════════════════════════════════════════
  // 9. SINIF (6 Ek Deney)
  // ═══════════════════════════════════════════════════════════════════════════

  // 1. FİZ.9.1.1-yontem: Sarkaç + Kronometre
  if (code === 'FİZ.9.1.1-yontem') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.8, 2.7, 5.6], [0, 1.3, 0]);
        addBench(vp, 6.2, 2.8, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        addRetortStand(vp, root, -0.55, 0, 0, 2.85, 1);
        const pivotX = -0.02;
        const pivotY = 2.565;
        const pivot = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.062, 16, 14)), pbrMat(vp, 'brass'));
        pivot.position.set(pivotX, pivotY, 0);

        const cord = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.022, 0.022, 1, 10)),
          makeCordMat(vp, 0x1e293b)
        );
        cord.castShadow = true;
        const bob = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.16, 22, 18)),
          pbrMat(vp, 'brass', 0xd97706)
        );
        const bobRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.042, 0.012, 8, 16)), pbrMat(vp, 'brass'));
        bobRing.position.y = 0.165;
        bob.add(bobRing);
        bob.castShadow = true;

        // Analog Stopwatch on bench
        const swBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.75, 0.14, 0.48)), pbrMat(vp, 'castIron'));
        swBase.position.set(1.55, 0.07, 0.25);
        const stopwatch = addDialGauge(vp, root, 1.55, 0.56, 0.25, 0.42, -0.22);
        const crown = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 12)), pbrMat(vp, 'brass'));
        crown.position.set(1.55, 1.05, 0.25);

        root.add(pivot, cord, bob, swBase, crown);
        return { root, pivotX, pivotY, cord, bob, stopwatch };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const L = clamp(Number(st.length ?? 1.0), 0.4, 2.4);
        const m = clamp(Number(st.mass ?? 1.0), 0.2, 2.0);
        const angDeg = clamp(Number(st.angle ?? 12), 5, 20);
        const res = Number(st.resolution ?? 0.01);
        const t = Number(st.t || 0);

        const omega = Math.sqrt(9.81 / L);
        const theta = deg2rad(angDeg) * Math.cos(omega * t);
        const visLen = lerp(0.75, 2.05, (L - 0.4) / 2.0);

        const bx = ctx.pivotX + Math.sin(theta) * visLen;
        const by = ctx.pivotY - Math.cos(theta) * visLen;
        ctx.bob.position.set(bx, by, 0);
        const bobScale = lerp(0.72, 1.35, (m - 0.2) / 1.8);
        ctx.bob.scale.setScalar(bobScale);
        orientCylinderSegment(vp.THREE, ctx.cord, ctx.pivotX, ctx.pivotY, 0, bx, by, 0, 1);

        const qT = res > 0 ? Math.round(t / res) * res : t;
        ctx.stopwatch.needle.rotation.z = -(qT * Math.PI * 2) / 10;
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 2. FİZ.9.3.2-uboru: U-Borusu + 2 Farklı Sıvı Sütunu
  if (code === 'FİZ.9.3.2-uboru') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.4, 2.1, 5.4], [0, 1.25, 0]);
        addBench(vp, 5.6, 2.6, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        const stand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.8, 0.14, 0.72)), pbrMat(vp, 'castIron'));
        stand.position.y = 0.07;
        const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.5, 2.55, 0.06)), pbrMat(vp, 'ruler'));
        board.position.set(0, 1.42, -0.22);

        const glassMat = pbrMat(vp, 'glass');
        const colH = 2.15;
        const armX = 0.68;
        const leftGlass = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.16, colH, 24, 1, true)), glassMat);
        leftGlass.position.set(-armX, 0.62 + colH * 0.5, 0);
        const rightGlass = leftGlass.clone();
        rightGlass.position.set(armX, 0.62 + colH * 0.5, 0);

        const uBendGlass = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(armX, 0.16, 16, 32, Math.PI)),
          glassMat
        );
        uBendGlass.rotation.z = Math.PI;
        uBendGlass.position.set(0, 0.62, 0);

        const f1Mat = customMat(vp, { color: 0x0ea5e9, transparent: true, opacity: 0.78, roughness: 0.1 });
        const f2Mat = customMat(vp, { color: 0xf59e0b, transparent: true, opacity: 0.82, roughness: 0.12 });

        const uBendFluid = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(armX, 0.135, 14, 32, Math.PI)),
          f1Mat
        );
        uBendFluid.rotation.z = Math.PI;
        uBendFluid.position.set(0, 0.62, 0);

        const leftFluid = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.135, 0.135, 1, 22)), f1Mat);
        const rightBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.135, 0.135, 0.25, 22)), f1Mat);
        rightBase.position.set(armX, 0.62 + 0.125, 0);
        const rightFluid = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.135, 0.135, 1, 22)), f2Mat);

        root.add(stand, board, leftGlass, rightGlass, uBendGlass, uBendFluid, leftFluid, rightBase, rightFluid);
        addContactAO(vp, root, 0, 0.004, 0, 3.1, 1.0);
        return { root, armX, leftFluid, rightFluid };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const h1 = clamp(Number(st.h1 ?? 20), 10, 26);
        const rho1 = clamp(Number(st.rho1 ?? 1000), 1000, 1500);
        const rho2 = clamp(Number(st.rho2 ?? 800), 600, 950);

        const h2 = clamp((h1 * rho1) / rho2, 8, 42);
        const refY = 0.87;
        const visH1 = clamp(h1 * 0.042, 0.35, 1.75);
        const visH2 = clamp(h2 * 0.042, 0.35, 1.85);

        ctx.leftFluid.scale.set(1, visH1 + 0.25, 1);
        ctx.leftFluid.position.set(-ctx.armX, 0.62 + (visH1 + 0.25) * 0.5, 0);

        ctx.rightFluid.scale.set(1, visH2, 1);
        ctx.rightFluid.position.set(ctx.armX, refY + visH2 * 0.5, 0);
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 3. FİZ.9.3.4-manometre: Gaz Balonu + U-Manometre
  if (code === 'FİZ.9.3.4-manometre') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.4, 2.2, 5.8], [0, 1.25, 0]);
        addBench(vp, 6.2, 2.8, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        // Gas bulb on left (clearly visible tinted borosilicate flask with brass collar + stand)
        const bulbPedestal = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.36, 0.46, 0.24, 24)), pbrMat(vp, 'castIron'));
        bulbPedestal.position.set(-1.55, 0.12, 0);
        const bulbStand = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.24, 0.20, 20)), pbrMat(vp, 'brass'));
        bulbStand.position.set(-1.55, 0.30, 0);
        const visibleGlassMat = customMat(vp, {
          color: 0xbae6fd,
          roughness: 0.14,
          metalness: 0.12,
          transparent: true,
          opacity: 0.34,
          depthWrite: false
        });
        const bulbGlass = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.68, 30, 24)), visibleGlassMat);
        bulbGlass.position.set(-1.55, 1.02, 0);
        bulbGlass.renderOrder = 2;
        const bulbRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.685, 0.024, 12, 36)), pbrMat(vp, 'brass'));
        bulbRim.rotation.x = Math.PI / 2;
        bulbRim.position.set(-1.55, 1.02, 0);

        // Solid brass riser stem connecting top of gas bulb to pressure gauge (zero floating gap!)
        const gaugeFlange = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.18, 0.10, 20)), pbrMat(vp, 'brass'));
        gaugeFlange.position.set(-1.55, 1.69, 0);
        const gaugeStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.065, 0.44, 16)), pbrMat(vp, 'brass'));
        gaugeStem.position.set(-1.55, 1.92, 0);
        const gauge = addDialGauge(vp, root, -1.55, 2.26, 0, 0.34, 0);

        // Continuous curved borosilicate/silicone gas manifold linking bulb shoulder to left U-tube arm
        const manifoldPts = [
          new THREE.Vector3(-0.92, 1.24, 0),
          new THREE.Vector3(-0.62, 1.55, 0),
          new THREE.Vector3(-0.42, 2.52, 0),
          new THREE.Vector3(-0.14, 2.68, 0),
          new THREE.Vector3(0.05, 2.56, 0)
        ];
        const manifoldCurve = new THREE.CatmullRomCurve3(manifoldPts);
        const neck = new THREE.Mesh(
          vp.track(new THREE.TubeGeometry(manifoldCurve, 36, 0.072, 14, false)),
          customMat(vp, { color: 0x475569, roughness: 0.36, metalness: 0.35 })
        );
        neck.castShadow = true;
        const ferruleBulb = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.105, 0.115, 0.16, 16)), pbrMat(vp, 'brass'));
        ferruleBulb.rotation.z = -0.82;
        ferruleBulb.position.set(-0.94, 1.22, 0);
        const ferruleTube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.145, 0.145, 0.16, 18)), pbrMat(vp, 'brass'));
        ferruleTube.position.set(0.05, 2.56, 0);

        const particles = [];
        const pGeo = vp.track(new THREE.SphereGeometry(0.048, 10, 8));
        const pMat = customMat(vp, { color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.5 });
        for (let i = 0; i < 16; i++) {
          const p = new THREE.Mesh(pGeo, pMat);
          root.add(p);
          particles.push({ mesh: p, phase: i * 1.37, r: 0.15 + (i % 4) * 0.11 });
        }

        // U-Manometer backing board + clamps + glass U-tube on right
        const armL = 0.05;
        const armR = 1.25;
        const uBoardFoot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.95, 0.12, 0.72)), pbrMat(vp, 'castIron'));
        uBoardFoot.position.set(0.65, 0.06, -0.04);
        const uBoard = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.78, 2.62, 0.08)), pbrMat(vp, 'darkSteel', 0x1e293b));
        uBoard.position.set(0.65, 1.42, -0.19);
        const uRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 2.25, 0.02)), pbrMat(vp, 'ruler'));
        uRuler.position.set(0.65, 1.45, -0.14);
        for (const cy of [1.05, 2.05]) {
          for (const cx of [armL, armR]) {
            const clampRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.142, 0.018, 8, 20)), pbrMat(vp, 'brass'));
            clampRing.rotation.x = Math.PI / 2;
            clampRing.position.set(cx, cy, 0);
            root.add(clampRing);
          }
        }

        const colL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.135, 0.135, 2.05, 22, 1, true)), visibleGlassMat);
        colL.position.set(armL, 1.575, 0);
        colL.renderOrder = 2;
        const colR = colL.clone();
        colR.position.set(armR, 1.575, 0);
        colR.renderOrder = 2;
        const uBend = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.6, 0.135, 14, 28, Math.PI)), visibleGlassMat);
        uBend.rotation.z = Math.PI;
        uBend.position.set(0.65, 0.55, 0);
        uBend.renderOrder = 2;

        const capClosed = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.145, 0.145, 0.14, 20)), pbrMat(vp, 'brass'));
        capClosed.position.set(armR, 2.62, 0);

        const fluidMat = customMat(vp, { color: 0x94a3b8, roughness: 0.18, metalness: 0.78 });
        const bendFluid = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.6, 0.108, 12, 28, Math.PI)), fluidMat);
        bendFluid.rotation.z = Math.PI;
        bendFluid.position.set(0.65, 0.55, 0);
        const liqL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.108, 0.108, 1, 18)), fluidMat);
        const liqR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.108, 0.108, 1, 18)), fluidMat);

        root.add(
          bulbPedestal, bulbStand, bulbGlass, bulbRim, gaugeFlange, gaugeStem,
          neck, ferruleBulb, ferruleTube, uBoardFoot, uBoard, uRuler,
          colL, colR, uBend, capClosed, bendFluid, liqL, liqR
        );
        return { root, particles, gauge, capClosed, fluidMat, liqL, liqR, armL, armR };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const mode = st.mode || 'open';
        const fluid = st.fluid || 'hg';
        const pGas = clamp(Number(st.pGas ?? 120), 40, 160);
        const pAtm = clamp(Number(st.pAtm ?? 101), 60, 105);
        const t = Number(st.t || 0);

        ctx.capClosed.visible = mode === 'closed';
        if (fluid === 'hg') {
          ctx.fluidMat.color.setHex(0xcbd5e1);
          ctx.fluidMat.metalness = 0.82;
          ctx.fluidMat.roughness = 0.14;
        } else {
          ctx.fluidMat.color.setHex(0x0ea5e9);
          ctx.fluidMat.metalness = 0.08;
          ctx.fluidMat.roughness = 0.12;
        }

        const pRef = mode === 'closed' ? 0 : pAtm;
        const diff = (pGas - pRef) / (fluid === 'hg' ? 120 : 65);
        const delta = clamp(diff * 0.55, -0.68, 0.68);
        const hL = clamp(0.95 - delta, 0.22, 1.85);
        const hR = clamp(0.95 + delta, 0.22, 1.85);

        ctx.liqL.scale.set(1, hL, 1);
        ctx.liqL.position.set(ctx.armL, 0.55 + hL * 0.5, 0);
        ctx.liqR.scale.set(1, hR, 1);
        ctx.liqR.position.set(ctx.armR, 0.55 + hR * 0.5, 0);

        ctx.gauge.needle.rotation.z = lerp(1.1, -1.1, (pGas - 40) / 120);

        const speed = 1.2 + (pGas / 160) * 3.0;
        ctx.particles.forEach((p, idx) => {
          const ang = t * speed + p.phase;
          p.mesh.position.set(
            -1.55 + Math.cos(ang) * p.r,
            1.02 + Math.sin(ang * 1.3 + idx) * p.r * 0.85,
            Math.sin(ang * 0.8) * p.r * 0.75
          );
        });
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 4. FİZ.9.3.5-tasirma: Taşırma Kabı + Askılı Cisim + Terazi + Toplama Kabı
  if (code === 'FİZ.9.3.5-tasirma') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.2, 2.5, 5.8], [0.2, 1.25, 0]);
        addBench(vp, 6.6, 2.8, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        // Stand at x=-1.09 places arm tip squarely at x=-0.55, y=2.61 above main beaker
        addRetortStand(vp, root, -1.09, 0, 0, 2.9, 1);
        const hangerRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.055, 0.015, 8, 18)), pbrMat(vp, 'brass'));
        hangerRing.position.set(-0.55, 2.59, 0);
        const mainBeaker = addBeakerWithFluid(vp, root, -0.55, 0, 0, 0.72, 1.55, 0x0ea5e9);

        // High-contrast overflow spout with brass collar + pouring water stream
        const spoutMat = customMat(vp, { color: 0xbae6fd, roughness: 0.16, metalness: 0.15, transparent: true, opacity: 0.58 });
        const spout = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.055, 0.88, 14)), spoutMat);
        spout.rotation.z = -1.12;
        spout.position.set(0.42, 1.12, 0);
        const spoutCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.075, 0.075, 0.10, 16)), pbrMat(vp, 'brass'));
        spoutCollar.rotation.z = -1.12;
        spoutCollar.position.set(0.16, 1.24, 0);
        const pourStream = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.022, 0.028, 0.65, 10)),
          customMat(vp, { color: 0x38bdf8, roughness: 0.15, transparent: true, opacity: 0.72 })
        );
        pourStream.position.set(1.06, 0.82, 0);

        // Catch beaker on digital/dial scale
        const scaleBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.28, 0.95)), pbrMat(vp, 'castIron'));
        scaleBody.position.set(1.32, 0.14, 0);
        const scaleDial = addDialGauge(vp, root, 1.32, 0.16, 0.50, 0.22, 0);
        const catchBeaker = addBeakerWithFluid(vp, root, 1.32, 0.28, 0, 0.44, 0.95, 0x38bdf8);

        // Spring dynamometer & suspended object (dark tempered steel + crisp braided cord)
        const spring = makeHelixSpring(vp, 7, 0.095, 0.020, 0x334155);
        spring.position.set(-0.55, 2.25, 0);
        const cord = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 1, 10)), makeCordMat(vp, 0x1e293b));
        const objMat = customMat(vp, { color: 0xd97706, roughness: 0.3, metalness: 0.45 });
        const obj = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.42, 0.42)), objMat);
        obj.castShadow = true;

        root.add(hangerRing, spout, spoutCollar, pourStream, scaleBody, spring, cord, obj);
        return { root, mainBeaker, catchBeaker, scaleDial, spring, cord, obj, objMat };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const mode = st.mode || 'free';
        const rhoObj = clamp(Number(st.rhoObj ?? 1600), 300, 2600);
        const rhoFluid = clamp(Number(st.rhoFluid ?? 1000), 800, 1400);
        const volL = clamp(Number(st.volL ?? 1.5), 0.5, 3.0);

        const s = lerp(0.68, 1.25, (volL - 0.5) / 2.5);
        ctx.obj.scale.setScalar(s);
        ctx.objMat.color.setHex(rhoObj > rhoFluid ? 0xb45309 : 0x10b981);

        // Main fluid stays at brim level
        ctx.mainBeaker.fluid.scale.set(1, 1.18, 1);
        ctx.mainBeaker.fluid.position.y = 0.06 + 1.18 * 0.5;

        const subFrac = mode === 'tethered' ? 1.0 : clamp(rhoObj / rhoFluid, 0.15, 1.0);
        let objY;
        ctx.spring.visible = false;
        if (mode === 'tethered') {
          if (rhoObj < rhoFluid) {
            // Tabana iple bağlı: yüzen cisim ip gerilmesiyle su altında tutulur
            objY = 0.64;
            ctx.cord.visible = true;
            orientCylinderSegment(vp.THREE, ctx.cord, -0.55, 0.06, 0, -0.55, objY - 0.21 * s, 0, 1);
          } else {
            // Batan cisim tabana oturur, taban ipinde gerilme oluşmaz
            objY = 0.08 + 0.21 * s;
            ctx.cord.visible = false;
          }
        } else {
          ctx.cord.visible = false;
          if (rhoObj > rhoFluid) objY = 0.08 + 0.21 * s;
          else objY = 1.24 + (0.5 - subFrac) * 0.42 * s;
        }
        ctx.obj.position.set(-0.55, objY, 0);

        const overflowVol = volL * subFrac;
        const catchH = clamp(0.08 + (overflowVol / 3.0) * 0.72, 0.06, 0.82);
        ctx.catchBeaker.fluid.scale.set(1, catchH, 1);
        ctx.catchBeaker.fluid.position.y = 0.34 + catchH * 0.5;

        const overflowWeight = (overflowVol * rhoFluid) / 4200;
        ctx.scaleDial.needle.rotation.z = lerp(1.1, -1.1, clamp(overflowWeight, 0, 1));
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 5. FİZ.9.3.7-kanat: Uçak Kanadı / Çatı + Akış Çizgileri
  if (code === 'FİZ.9.3.7-kanat') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.8, 2.1, 5.8], [0, 1.25, 0]);
        addBench(vp, 6.6, 2.8, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        // Airfoil group (high-contrast anodized aerospace slate + blue leading edge + wind-tunnel sting mount)
        const wingGrp = new THREE.Group();
        const wingMat = customMat(vp, { color: 0x334155, roughness: 0.34, metalness: 0.58 });
        const wingLeadMat = customMat(vp, { color: 0x0284c7, roughness: 0.28, metalness: 0.45 });
        const wingCore = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.24, 0.24, 2.2, 24)),
          wingMat
        );
        wingCore.rotation.x = Math.PI / 2;
        wingCore.scale.set(2.8, 1, 0.55);
        wingCore.castShadow = true;
        const leadingEdge = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.11, 0.11, 2.22, 16)),
          wingLeadMat
        );
        leadingEdge.rotation.x = Math.PI / 2;
        leadingEdge.position.set(-0.62, 0.01, 0);
        const wingTail = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(1.1, 0.06, 2.16)),
          wingMat
        );
        wingTail.position.set(0.68, -0.04, 0);
        wingTail.rotation.z = -0.14;
        for (const ez of [-1.11, 1.11]) {
          const endPlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.65, 0.32, 0.03)), pbrMat(vp, 'brass'));
          endPlate.position.set(0.14, 0, ez);
          wingGrp.add(endPlate);
        }
        wingGrp.add(wingCore, leadingEdge, wingTail);
        wingGrp.position.set(0, 1.35, 0);

        // Grounded wind-tunnel sting post supporting the airfoil
        const stingGrp = new THREE.Group();
        const stingBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.38, 0.10, 20)), pbrMat(vp, 'castIron'));
        stingBase.position.set(0, 0.05, 0);
        const stingPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.055, 1.25, 16)), pbrMat(vp, 'darkSteel'));
        stingPost.position.set(0, 0.68, 0);
        const stingPivot = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.08, 14, 12)), pbrMat(vp, 'brass'));
        stingPivot.position.set(0, 1.28, 0);
        stingGrp.add(stingBase, stingPost, stingPivot);
        root.add(stingGrp);

        // House + roof group
        const roofGrp = new THREE.Group();
        const walls = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.75, 1.15, 1.5)), pbrMat(vp, 'ceramic', 0xe2e8f0));
        walls.position.y = 0.58;
        const roofCap = new THREE.Mesh(
          vp.track(new THREE.ConeGeometry(1.38, 0.72, 4)),
          customMat(vp, { color: 0xb91c1c, roughness: 0.55 })
        );
        roofCap.rotation.y = Math.PI / 4;
        roofCap.position.y = 1.52;
        roofGrp.add(walls, roofCap);

        // Airflow streamline particles
        const particles = [];
        const pGeo = vp.track(new THREE.SphereGeometry(0.045, 10, 8));
        const topMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 });
        const botMat = customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45 });
        for (let i = 0; i < 24; i++) {
          const isTop = i < 14;
          const m = new THREE.Mesh(pGeo, isTop ? topMat : botMat);
          root.add(m);
          particles.push({ mesh: m, isTop, u0: (i % 12) / 12, lane: ((i % 3) - 1) * 0.55 });
        }

        // Lift arrow
        const liftShaft = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 12)), pbrMat(vp, 'glow', 0x10b981));
        const liftHead = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.11, 0.24, 14)), pbrMat(vp, 'glow', 0x10b981));
        const liftGrp = new THREE.Group();
        liftShaft.position.y = 0.4;
        liftHead.position.y = 0.9;
        liftGrp.add(liftShaft, liftHead);
        liftGrp.position.set(0, 1.72, 0);

        root.add(wingGrp, roofGrp, liftGrp);
        return { root, wingGrp, stingGrp, roofGrp, roofCap, particles, liftGrp };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const sceneMode = st.scene || 'airfoil';
        const vAir = clamp(Number(st.vAir ?? 42), 10, 70);
        const camber = clamp(Number(st.camber ?? 8), 2, 14);
        const rhoAir = clamp(Number(st.rhoAir ?? 1.2), 0.7, 1.3);
        const t = Number(st.t || 0);

        const isRoof = sceneMode === 'roof';
        ctx.wingGrp.visible = !isRoof;
        if (ctx.stingGrp) ctx.stingGrp.visible = !isRoof;
        ctx.roofGrp.visible = isRoof;

        const liftFactor = clamp((rhoAir * vAir * vAir * camber) / 50000, 0.08, 1.5);
        ctx.wingGrp.rotation.z = -deg2rad(camber * 0.9);
        ctx.wingGrp.position.y = 1.25 + liftFactor * 0.22;

        if (isRoof) {
          const liftRoof = Math.max(0, liftFactor - 0.55) * 0.42;
          ctx.roofCap.position.y = 1.52 + liftRoof;
          ctx.roofCap.rotation.z = liftRoof * 0.35;
        }

        ctx.liftGrp.position.y = isRoof ? 1.92 : ctx.wingGrp.position.y + 0.35;
        ctx.liftGrp.scale.set(1, clamp(0.35 + liftFactor * 0.85, 0.3, 1.6), 1);

        const baseSpeed = 0.25 + (vAir / 70) * 1.1;
        ctx.particles.forEach((p) => {
          const spd = p.isTop ? baseSpeed * (1.25 + camber * 0.03) : baseSpeed * 0.85;
          const u = (p.u0 + t * spd) % 1;
          const x = lerp(-2.7, 2.7, u);
          const bump = Math.exp(-x * x * 0.85);
          const y = p.isTop
            ? (isRoof ? 1.85 + bump * 0.48 : 1.58 + bump * (0.25 + camber * 0.025))
            : (isRoof ? 0.55 : 0.92 - bump * 0.12);
          p.mesh.position.set(x, y, p.lane);
        });
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 6. FİZ.9.4.4-buzsu: Beher + Eriyen Buz Küpleri + Termometre
  if (code === 'FİZ.9.4.4-buzsu') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.8, 2.3, 5.2], [0, 1.05, 0]);
        addBench(vp, 5.8, 2.6, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        const beaker = addBeakerWithFluid(vp, root, -0.25, 0, 0, 0.88, 1.85, 0x0ea5e9);

        const iceMat = customMat(vp, { color: 0xe0f2fe, transparent: true, opacity: 0.86, roughness: 0.12, metalness: 0.08 });
        const iceCubes = [];
        const offsets = [[-0.28, 0.12], [0.22, -0.18], [-0.04, 0.28], [0.18, 0.22], [-0.26, -0.22]];
        for (const [ox, oz] of offsets) {
          const cube = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.24, 0.28)), iceMat);
          cube.castShadow = true;
          root.add(cube);
          iceCubes.push({ mesh: cube, ox, oz });
        }

        // Glass thermometer dipping into beaker
        const thermStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.055, 2.15, 16)), pbrMat(vp, 'glass'));
        thermStem.position.set(0.45, 1.22, 0.15);
        const bulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.09, 14, 12)), customMat(vp, { color: 0xdc2626, roughness: 0.2 }));
        bulb.position.set(0.45, 0.22, 0.15);
        const mercury = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.028, 0.028, 1, 12)),
          customMat(vp, { color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.35 })
        );
        root.add(thermStem, bulb, mercury);
        return { root, beaker, iceCubes, mercury };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const mWater = clamp(Number(st.mWater ?? 0.8), 0.2, 2.0);
        const tWater = clamp(Number(st.tWater ?? 40), 5, 80);
        const mIce = clamp(Number(st.mIce ?? 0.3), 0.1, 1.5);
        const tIce = clamp(Number(st.tIce ?? -10), -40, 0);
        const t = Number(st.simT ?? st.t ?? 0);

        // Exact 4-regime calorimetry matching 2D (full-melt, plateau-melt, plateau-freeze, full-freeze)
        const cW = 4186;
        const cI = 2100;
        const Lf = 334000;
        const qWaterCool = mWater * cW * tWater;
        const qWaterFreeze = mWater * Lf;
        const qIceWarm = mIce * cI * Math.abs(tIce);
        const qIceMelt = mIce * Lf;

        let finalIce = mIce;
        let tFinal = 0;
        if (qWaterCool >= qIceWarm + qIceMelt) {
          finalIce = 0;
          tFinal = (qWaterCool - qIceWarm - qIceMelt) / ((mWater + mIce) * cW);
        } else if (qWaterCool >= qIceWarm) {
          finalIce = Math.max(0, mIce - (qWaterCool - qIceWarm) / Lf);
          tFinal = 0;
        } else if (qIceWarm <= qWaterCool + qWaterFreeze) {
          finalIce = Math.min(mWater + mIce, mIce + (qIceWarm - qWaterCool) / Lf);
          tFinal = 0;
        } else {
          finalIce = mWater + mIce;
          tFinal = -(qIceWarm - qWaterCool - qWaterFreeze) / ((mWater + mIce) * cI);
        }

        const progress = clamp(t / 12, 0, 1);
        const currIce = lerp(mIce, finalIce, progress);
        const mTotal = mWater + mIce;
        const currWater = Math.max(0, mTotal - currIce);
        const currT = lerp(tWater, tFinal, progress);
        const isFullyFrozen = currWater <= 0.04;

        // Archimedes' principle: floating ice displaces its exact melted-water volume,
        // so the free-surface level stays strictly constant at (mWater + mIce)/ρ_water during melting!
        // Only when completely frozen solid does the solid ice expand ~9% (ρ_water / ρ_ice ≈ 1.09).
        const baseVol = clamp(mTotal / 2.8, 0.16, 0.84);
        const fluidH = (isFullyFrozen ? Math.min(0.92, baseVol * 1.09) : baseVol) * 1.55;
        ctx.beaker.fluid.visible = true;
        ctx.beaker.fluid.scale.set(1, fluidH, 1);
        ctx.beaker.fluid.position.y = 0.06 + fluidH * 0.5;

        const warmFrac = clamp(currT / 80, 0, 1);
        if (isFullyFrozen || currT < 0) {
          const coldFrac = clamp(isFullyFrozen ? 1 : -currT / 30, 0, 1);
          ctx.beaker.fluidMat.color.setRGB(lerp(0.20, 0.78, coldFrac), lerp(0.68, 0.92, coldFrac), lerp(0.95, 1.0, coldFrac));
        } else {
          ctx.beaker.fluidMat.color.setRGB(lerp(0.05, 0.92, warmFrac), lerp(0.58, 0.45, warmFrac), lerp(0.92, 0.25, warmFrac));
        }

        const remIceScale = currIce <= 0.005 ? 0.001 : clamp(lerp(0.45, 1.38, (currIce - 0.05) / 2.2), 0.32, 1.42);
        const surfaceY = 0.06 + fluidH;
        ctx.iceCubes.forEach((c, idx) => {
          c.mesh.visible = !isFullyFrozen && currIce > 0.01;
          c.mesh.scale.setScalar(remIceScale);
          // ~90% submerged beneath the constant water surface (ρ_ice / ρ_water ≈ 0.917)
          c.mesh.position.set(-0.25 + c.ox, surfaceY - 0.09 * remIceScale + Math.sin(t * 2 + idx) * 0.010, c.oz);
          c.mesh.rotation.y = idx * 0.6 + t * 0.25;
        });

        const mercH = clamp(0.18 + ((currT + 40) / 120) * 1.67, 0.14, 1.85);
        ctx.mercury.scale.set(1, mercH, 1);
        ctx.mercury.position.set(0.45, 0.24 + mercH * 0.5, 0.15);
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 10. SINIF (6 Ek Deney)
  // ═══════════════════════════════════════════════════════════════════════════

  // 7. FİZ.10.1.3-fren: Yol + Araç + Engel + Fren İzi
  if (code === 'FİZ.10.1.3-fren') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.2, 3.2, 6.8], [0, 0.45, 0]);
        addBench(vp, 12.2, 3.0, -0.14);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        const roadMat = customMat(vp, { color: 0x334155, roughness: 0.75, metalness: 0.08 });
        const road = new THREE.Mesh(vp.track(new THREE.BoxGeometry(11.5, 0.14, 2.2)), roadMat);
        road.position.y = -0.07;
        road.receiveShadow = true;
        // Raised white roadside curbs grounding the asphalt test track
        const curbMat = customMat(vp, { color: 0xe2e8f0, roughness: 0.55 });
        for (const cz of [-1.14, 1.14]) {
          const curb = new THREE.Mesh(vp.track(new THREE.BoxGeometry(11.5, 0.18, 0.12)), curbMat);
          curb.position.set(0, -0.04, cz);
          root.add(curb);
        }

        for (let i = -5; i <= 5; i++) {
          const dash = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.45, 0.01, 0.08)), customMat(vp, { color: 0xf8fafc, roughness: 0.6 }));
          dash.position.set(i * 1.0, 0.008, 0);
          root.add(dash);
        }

        const car = makeSimpleCar(vp, 0x2563eb, 0.92);
        car.group.position.set(-4.6, 0, 0);

        // Obstacle barrier
        const obsGrp = new THREE.Group();
        const obsBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.62, 1.45)), customMat(vp, { color: 0xdc2626, roughness: 0.35 }));
        obsBar.position.y = 0.38;
        const obsBeaconMat = customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.4 });
        const obsBeacon = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.12, 14, 12)), obsBeaconMat);
        obsBeacon.position.y = 0.82;
        obsGrp.add(obsBar, obsBeacon);

        // Skid marks
        const skidMat = customMat(vp, { color: 0x0f172a, roughness: 0.9, transparent: true, opacity: 0.78 });
        const skidL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1, 0.012, 0.11)), skidMat);
        const skidR = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1, 0.012, 0.11)), skidMat);
        skidL.position.set(-4, 0.01, -0.28);
        skidR.position.set(-4, 0.01, 0.28);

        root.add(road, car.group, obsGrp, skidL, skidR);
        return { root, roadMat, car, obsGrp, obsBeaconMat, skidL, skidR };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const surface = st.surface || 'dry';
        const v0 = clamp(Number(st.v0 ?? 20), 10, 35);
        const tReact = clamp(Number(st.tReact ?? 0.6), 0.2, 1.5);
        const obstacleDist = clamp(Number(st.obstacleDist ?? 45), 20, 100);
        const t = Number(st.t || 0);

        // Match 2D exact braking decelerations: dry 7.5, wet 4.2, ice 1.6 m/s²
        const aBrake = surface === 'ice' ? 1.6 : surface === 'wet' ? 4.2 : 7.5;
        if (surface === 'ice') {
          ctx.roadMat.color.setHex(0x93c5fd);
          ctx.roadMat.roughness = 0.12;
        } else if (surface === 'wet') {
          ctx.roadMat.color.setHex(0x1e293b);
          ctx.roadMat.roughness = 0.24;
        } else {
          ctx.roadMat.color.setHex(0x334155);
          ctx.roadMat.roughness = 0.78;
        }

        const dReact = v0 * tReact;
        const tStop = tReact + v0 / aBrake;
        let distM;
        if (Number.isFinite(st.x)) {
          distM = Math.max(0, Number(st.x));
        } else if (t <= tReact) {
          distM = v0 * t;
        } else if (t < tStop) {
          const tb = t - tReact;
          distM = dReact + v0 * tb - 0.5 * aBrake * tb * tb;
        } else {
          distM = dReact + (v0 * v0) / (2 * aBrake);
        }
        const stopCap = Math.max(0, obstacleDist - 1.8);
        const hit = Boolean(st.collided) || distM >= stopCap;
        distM = Math.min(distM, stopCap);

        const scaleX = 9.0 / 110;
        const startX = -4.6;
        const carX = clamp(startX + distM * scaleX, startX, 4.7);
        const obsX = clamp(startX + obstacleDist * scaleX + 0.55, -2.5, 4.9);
        ctx.car.group.position.x = carX;
        ctx.obsGrp.position.x = obsX;

        ctx.car.wheels.forEach((w) => { w.rotation.z = -(distM * scaleX) / ctx.car.wheelR; });

        const brakeStartX = startX + dReact * scaleX;
        const skidLen = Math.max(0, carX - brakeStartX);
        const showSkid = t > tReact && skidLen > 0.04;
        ctx.skidL.visible = showSkid;
        ctx.skidR.visible = showSkid;
        if (showSkid) {
          ctx.skidL.scale.set(skidLen, 1, 1);
          ctx.skidR.scale.set(skidLen, 1, 1);
          ctx.skidL.position.x = brakeStartX + skidLen * 0.5 - 0.25;
          ctx.skidR.position.x = brakeStartX + skidLen * 0.5 - 0.25;
        }

        ctx.obsBeaconMat.color.setHex(hit ? 0xef4444 : 0x10b981);
        ctx.obsBeaconMat.emissive.setHex(hit ? 0xdc2626 : 0x059669);
        ctx.obsBeaconMat.emissiveIntensity = hit ? 1.8 : 0.45;
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 8. FİZ.10.3.3-direnc: Reosta Sürgüsü + Tel + Ampul + Pil
  if (code === 'FİZ.10.3.3-direnc') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.2, 2.6, 5.6], [0, 0.75, 0]);
        addBench(vp, 6.6, 3.0, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        addLabPowerSupply(vp, root, -2.15, 0, -0.35, 0.22);

        // Rheostat board with grounded left/right end-brackets supporting resistance wire & slide rail
        const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.8, 0.14, 0.85)), pbrMat(vp, 'walnut'));
        board.position.set(0.15, 0.07, 0.35);
        for (const bx of [-1.05, 1.35]) {
          const bracket = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.64, 0.52)), pbrMat(vp, 'castIron'));
          bracket.position.set(bx, 0.44, 0.35);
          bracket.castShadow = true;
          root.add(bracket);
        }
        const wireMat = customMat(vp, { color: 0xb45309, roughness: 0.28, metalness: 0.78 });
        const wire = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.042, 0.042, 2.4, 16)), wireMat);
        wire.rotation.z = Math.PI / 2;
        wire.position.set(0.15, 0.38, 0.35);

        const rail = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.030, 0.030, 2.4, 14)), pbrMat(vp, 'darkSteel'));
        rail.rotation.z = Math.PI / 2;
        rail.position.set(0.15, 0.68, 0.35);

        const slider = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.26, 0.46, 0.34)), pbrMat(vp, 'brass'));
        slider.position.set(0.15, 0.54, 0.35);
        slider.castShadow = true;

        const bulb = makeLabBulb(vp, root, 2.15, 0, -0.15);
        // Grounded pedestal stand under the ammeter gauge + wired in series
        const ammBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.62, 0.10, 0.42)), pbrMat(vp, 'castIron'));
        ammBase.position.set(0.15, 0.05, -0.75);
        const ammStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.055, 0.36, 12)), pbrMat(vp, 'darkSteel'));
        ammStem.position.set(0.15, 0.24, -0.75);
        const ammeter = addDialGauge(vp, root, 0.15, 0.58, -0.75, 0.38, 0);
        addBindingPostPair(vp, root, -1.05, 1.35, 0.14, 0.62);
        addJumperCable(vp, root, [-1.7, 0.15, 0.05], [-1.05, 0.22, 0.62], 0.14, 0xef4444);
        addJumperCable(vp, root, [1.35, 0.22, 0.62], [2.05, 0.12, -0.15], 0.16, 0x1e293b);
        addJumperCable(vp, root, [2.05, 0.12, -0.25], [0.40, 0.14, -0.75], 0.14, 0x1e293b);
        addJumperCable(vp, root, [-0.10, 0.14, -0.75], [-1.7, 0.15, -0.45], 0.16, 0xef4444);

        root.add(board, wire, rail, slider, ammBase, ammStem);
        return { root, wire, wireMat, slider, bulb, ammeter };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const material = st.material || 'tungsten';
        const length = clamp(Number(st.length ?? 8), 1, 20);
        const area = clamp(Number(st.area ?? 0.2), 0.05, 1.0);
        const voltage = clamp(Number(st.voltage ?? 12), 3, 24);

        const rhoMap = { copper: 0.0168, aluminum: 0.0282, tungsten: 0.056, nichrome: 1.10 };
        const colMap = { copper: 0xd97706, aluminum: 0xcbd5e1, tungsten: 0x64748b, nichrome: 0x94a3b8 };
        const rho = rhoMap[material] || 0.056;
        ctx.wireMat.color.setHex(colMap[material] || 0xb45309);

        const rScale = lerp(0.55, 2.1, (area - 0.05) / 0.95);
        ctx.wire.scale.set(rScale, 1, rScale);

        const lFrac = (length - 1) / 19;
        ctx.slider.position.x = lerp(-0.98, 1.28, lFrac);

        // Match 2D exact series bulb resistance R_bulb = 2.0 Ω
        const R = Math.max(0.4, (rho * length) / area + 2.0);
        const I = voltage / R;
        const glow = clamp(I / 4.5, 0.05, 2.2);
        ctx.bulb.filMat.emissiveIntensity = glow;
        ctx.ammeter.needle.rotation.z = lerp(1.1, -1.1, clamp(I / 8, 0, 1));
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 9. FİZ.10.3.4-lamba: 3 Ampul + Pil + Devre
  if (code === 'FİZ.10.3.4-lamba') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([1.8, 3.1, 5.4], [0, 0.55, 0]);
        addBench(vp, 6.6, 3.2, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        addLabPowerSupply(vp, root, -2.2, 0, 0, 0.3);

        const b1 = makeLabBulb(vp, root, -0.35, 0, -0.65);
        const b2 = makeLabBulb(vp, root, 0.95, 0, 0);
        const b3 = makeLabBulb(vp, root, 2.15, 0, 0.65);

        // Knife switch
        const swBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.65, 0.1, 0.36)), pbrMat(vp, 'castIron'));
        swBase.position.set(-1.15, 0.05, 0.85);
        const swLever = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.48, 0.05, 0.06)), pbrMat(vp, 'brass'));
        swLever.position.set(-1.15, 0.16, 0.85);

        // Short-circuit bypass wire indicator (across b2 terminals when bypass switch is closed)
        const shortWire = addJumperCable(vp, root, [0.70, 0.24, 0.22], [1.20, 0.24, -0.22], -0.24, 0xef4444);

        const cablesMixed = new THREE.Group();
        const cablesTwo = new THREE.Group();
        // 3-lamp mixed topology cables (b1 -> b2 || b3 -> PSU-)
        addJumperCable(vp, cablesMixed, [-1.75, 0.14, 0.35], [-0.35, 0.12, -0.65], 0.16, 0xef4444);
        addJumperCable(vp, cablesMixed, [-0.35, 0.12, -0.65], [0.95, 0.12, 0], 0.12, 0x3b82f6);
        addJumperCable(vp, cablesMixed, [-0.35, 0.12, -0.65], [-1.35, 0.12, 0.85], 0.14, 0xf59e0b);
        addJumperCable(vp, cablesMixed, [-0.95, 0.12, 0.85], [2.15, 0.12, 0.65], 0.14, 0x10b981);
        addJumperCable(vp, cablesMixed, [0.95, 0.12, 0], [-1.75, 0.14, -0.35], 0.18, 0x1e293b);
        addJumperCable(vp, cablesMixed, [2.15, 0.12, 0.65], [-1.75, 0.14, -0.35], 0.18, 0x1e293b);

        // 2-lamp topology cables (series / parallel / short with b1 & b2)
        addJumperCable(vp, cablesTwo, [-1.75, 0.14, 0.35], [-1.35, 0.12, 0.85], 0.12, 0xef4444);
        addJumperCable(vp, cablesTwo, [-0.95, 0.12, 0.85], [-0.35, 0.12, -0.65], 0.16, 0xf59e0b);
        addJumperCable(vp, cablesTwo, [-0.35, 0.12, -0.65], [0.95, 0.12, 0], 0.12, 0x3b82f6);
        addJumperCable(vp, cablesTwo, [0.95, 0.12, 0], [-1.75, 0.14, -0.35], 0.18, 0x1e293b);

        root.add(swBase, swLever, cablesMixed, cablesTwo);
        return { root, bulbs: [b1, b2, b3], swLever, shortWire, cablesMixed, cablesTwo };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const topo = st.topology || 'mixed';
        const sw = st.switchState || 'closed';
        const V = clamp(Number(st.voltage ?? 12), 6, 24);
        const R = clamp(Number(st.lampR ?? 12), 4, 24);

        const isOpen = sw === 'open';
        const isMixed = topo === 'mixed';
        ctx.swLever.rotation.z = isOpen ? 0.68 : 0;
        ctx.shortWire.visible = topo === 'short' && !isOpen;
        ctx.bulbs[2].group.visible = isMixed;
        if (ctx.cablesMixed) ctx.cablesMixed.visible = isMixed;
        if (ctx.cablesTwo) ctx.cablesTwo.visible = !isMixed;

        // Exact power law matching 2D solveLampCircuit for all 4 topologies & both switch states
        let powers = [0, 0, 0];
        if (topo === 'series') {
          const p = isOpen ? 0 : Math.pow(V / 2, 2) / R;
          powers = [p, p, 0];
        } else if (topo === 'parallel') {
          const pFull = (V * V) / R;
          powers = [pFull, isOpen ? 0 : pFull, 0];
        } else if (topo === 'short') {
          if (isOpen) {
            // Bypass switch open -> both b1 & b2 lit in series
            const p = Math.pow(V / 2, 2) / R;
            powers = [p, p, 0];
          } else {
            // Bypass switch closed -> b2 shorted out, full V across b1!
            powers = [(V * V) / R, 0, 0];
          }
        } else {
          // mixed: b1 in series with (b2 || b3); switch controls b3 branch
          if (isOpen) {
            const p = Math.pow(V / 2, 2) / R;
            powers = [p, p, 0];
          } else {
            const v1 = (2 * V) / 3;
            const v23 = V / 3;
            powers = [(v1 * v1) / R, (v23 * v23) / R, (v23 * v23) / R];
          }
        }

        ctx.bulbs.forEach((b, i) => {
          b.filMat.emissiveIntensity = clamp(powers[i] / 14, 0.04, 2.4);
        });
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 10. FİZ.10.3.4-olcum: Pil + Ampul + A/V Göstergeleri
  if (code === 'FİZ.10.3.4-olcum') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([1.4, 2.7, 5.4], [0, 0.72, 0]);
        addBench(vp, 6.4, 3.0, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        addLabPowerSupply(vp, root, -2.1, 0, 0, 0.25);
        const bulb = makeLabBulb(vp, root, 0, 0, 0.25);

        // Grounded pedestals under ammeter, voltmeter, and status LED (zero floating components!)
        const mkStand = (sx, sz, h) => {
          const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.58, 0.10, 0.40)), pbrMat(vp, 'castIron'));
          base.position.set(sx, 0.05, sz);
          const stem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.055, h, 12)), pbrMat(vp, 'darkSteel'));
          stem.position.set(sx, 0.10 + h * 0.5, sz);
          root.add(base, stem);
        };
        mkStand(-0.55, -0.75, 0.38);
        mkStand(1.35, -0.65, 0.38);
        mkStand(1.85, 0.55, 0.28);

        const ammeter = addDialGauge(vp, root, -0.55, 0.68, -0.75, 0.44, 0.12);
        const voltmeter = addDialGauge(vp, root, 1.35, 0.68, -0.65, 0.44, -0.15);

        const warnMat = customMat(vp, { color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4 });
        const warnLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.11, 14, 12)), warnMat);
        warnLed.position.set(1.85, 0.45, 0.55);

        // Topology-accurate cable groups matching all 3 wiring modes
        const cablesCorrect = new THREE.Group();
        // Correct: PSU+ -> Ammeter (series) -> Bulb left -> Bulb right -> PSU-, plus Voltmeter in PARALLEL across Bulb!
        addJumperCable(vp, cablesCorrect, [-1.55, 0.14, 0.2], [-0.55, 0.16, -0.65], 0.14, 0xef4444);
        addJumperCable(vp, cablesCorrect, [-0.55, 0.16, -0.65], [-0.18, 0.12, 0.25], 0.12, 0xf59e0b);
        addJumperCable(vp, cablesCorrect, [0.18, 0.12, 0.25], [-1.55, 0.14, -0.25], 0.18, 0x1e293b);
        addJumperCable(vp, cablesCorrect, [-0.18, 0.12, 0.25], [1.22, 0.16, -0.55], 0.15, 0x3b82f6);
        addJumperCable(vp, cablesCorrect, [0.18, 0.12, 0.25], [1.48, 0.16, -0.55], 0.15, 0x06b6d4);

        const cablesVoltSeries = new THREE.Group();
        // Voltmeter wrongly in series: PSU+ -> Ammeter -> Voltmeter -> Bulb -> PSU-
        addJumperCable(vp, cablesVoltSeries, [-1.55, 0.14, 0.2], [-0.55, 0.16, -0.65], 0.14, 0xef4444);
        addJumperCable(vp, cablesVoltSeries, [-0.55, 0.16, -0.65], [1.35, 0.16, -0.55], 0.16, 0xf59e0b);
        addJumperCable(vp, cablesVoltSeries, [1.35, 0.16, -0.55], [0.18, 0.12, 0.25], 0.14, 0x3b82f6);
        addJumperCable(vp, cablesVoltSeries, [-0.18, 0.12, 0.25], [-1.55, 0.14, -0.25], 0.18, 0x1e293b);

        const cablesAmmParallel = new THREE.Group();
        // Ammeter wrongly in parallel across bulb (short-circuit path!)
        addJumperCable(vp, cablesAmmParallel, [-1.55, 0.14, 0.2], [-0.18, 0.12, 0.25], 0.14, 0xef4444);
        addJumperCable(vp, cablesAmmParallel, [0.18, 0.12, 0.25], [-1.55, 0.14, -0.25], 0.18, 0x1e293b);
        addJumperCable(vp, cablesAmmParallel, [-0.18, 0.12, 0.25], [-0.68, 0.16, -0.65], 0.14, 0xef4444);
        addJumperCable(vp, cablesAmmParallel, [0.18, 0.12, 0.25], [-0.42, 0.16, -0.65], 0.14, 0xef4444);
        addJumperCable(vp, cablesAmmParallel, [-0.18, 0.12, 0.25], [1.22, 0.16, -0.55], 0.15, 0x3b82f6);
        addJumperCable(vp, cablesAmmParallel, [0.18, 0.12, 0.25], [1.48, 0.16, -0.55], 0.15, 0x06b6d4);

        root.add(warnLed, cablesCorrect, cablesVoltSeries, cablesAmmParallel);
        return { root, bulb, ammeter, voltmeter, warnMat, cablesCorrect, cablesVoltSeries, cablesAmmParallel };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const wiring = st.wiring || 'correct';
        const V = clamp(Number(st.voltage ?? 12), 6, 24);
        const R = clamp(Number(st.resistance ?? 12), 4, 24);

        if (ctx.cablesCorrect) ctx.cablesCorrect.visible = wiring === 'correct';
        if (ctx.cablesVoltSeries) ctx.cablesVoltSeries.visible = wiring === 'voltmeter_series';
        if (ctx.cablesAmmParallel) ctx.cablesAmmParallel.visible = wiring === 'ammeter_parallel';

        // Exact solveMeterCircuit matching 2D (R_A = 0.05 Ω, R_V = 10000 Ω, R_SOURCE = 0.25 Ω)
        const R_A = 0.05;
        const R_V = 10000;
        const R_SOURCE = 0.25;
        let iRead;
        let vRead;
        let bulbP;
        let warnHex = 0x10b981;

        if (wiring === 'ammeter_parallel') {
          const rPar = 1 / (1 / R + 1 / R_A + 1 / R_V);
          const iTot = V / (R_SOURCE + rPar);
          vRead = iTot * rPar;
          iRead = vRead / R_A;
          bulbP = (vRead * vRead) / R;
          warnHex = 0xef4444;
        } else if (wiring === 'voltmeter_series') {
          const iTot = V / (R_SOURCE + R_A + R_V + R);
          iRead = iTot;
          vRead = iTot * R_V;
          bulbP = iTot * iTot * R;
          warnHex = 0xf59e0b;
        } else {
          const rLoad = (R * R_V) / (R + R_V);
          const iTot = V / (R_SOURCE + R_A + rLoad);
          iRead = iTot;
          vRead = iTot * rLoad;
          bulbP = (vRead * vRead) / R;
        }

        const bulbGlow = clamp(bulbP / 18, 0.04, 2.2);
        ctx.ammeter.needle.rotation.z = lerp(1.15, -1.15, clamp(iRead / 6, 0, 1));
        ctx.voltmeter.needle.rotation.z = lerp(1.15, -1.15, clamp(vRead / 24, 0, 1));
        ctx.bulb.filMat.emissiveIntensity = bulbGlow;
        ctx.warnMat.color.setHex(warnHex);
        ctx.warnMat.emissive.setHex(warnHex);
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 11. FİZ.10.4.4-girisim: Yay Boncukları + İki Atma Girişimi
  if (code === 'FİZ.10.4.4-girisim') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 2.2, 6.2], [0, 1.05, 0]);
        addBench(vp, 7.2, 2.4, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        for (const sx of [-3.15, 3.15]) {
          const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.32, 0.10, 0.32)), pbrMat(vp, 'castIron'));
          base.position.set(sx, 0.05, 0);
          const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.065, 0.085, 1.85, 16)), pbrMat(vp, 'darkSteel'));
          post.position.set(sx, 0.92, 0);
          root.add(base, post);
        }

        const axisLine = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.015, 0.015, 6.2, 8)),
          customMat(vp, { color: 0x334155, transparent: true, opacity: 0.72 })
        );
        axisLine.rotation.z = Math.PI / 2;
        axisLine.position.y = 1.05;
        root.add(axisLine);

        const beads = [];
        const bGeo = vp.track(new THREE.SphereGeometry(0.082, 14, 12));
        const count = 48;
        for (let i = 0; i < count; i++) {
          const mat = customMat(vp, { color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.32, roughness: 0.28 });
          const m = new THREE.Mesh(bGeo, mat);
          const x = lerp(-3.0, 3.0, i / (count - 1));
          m.position.set(x, 1.05, 0);
          root.add(m);
          beads.push({ mesh: m, mat, x });
        }

        return { root, beads };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const s1 = (st.dir1 || 'up') === 'up' ? 1 : -1;
        const s2 = (st.dir2 || 'up') === 'up' ? 1 : -1;
        const a1 = clamp(Number(st.amp1 ?? 1.4), 0.4, 2.0) * 0.42;
        const a2 = clamp(Number(st.amp2 ?? 1.2), 0.4, 2.0) * 0.42;
        const w = clamp(Number(st.width ?? 0.9), 0.5, 1.6);
        const t = Number(st.t || 0);

        const cycle = (t * 1.45) % 6.0;
        const c1 = -3.0 + cycle;
        const c2 = 3.0 - cycle;

        ctx.beads.forEach((b) => {
          const y1 = s1 * a1 * Math.exp(-Math.pow((b.x - c1) / (w * 0.65), 2));
          const y2 = s2 * a2 * Math.exp(-Math.pow((b.x - c2) / (w * 0.65), 2));
          const yTot = y1 + y2;
          b.mesh.position.y = 1.05 + yTot;
          const mag = clamp(Math.abs(yTot) / 1.1, 0, 1);
          b.mat.emissiveIntensity = 0.25 + mag * 1.1;
          b.mat.color.setRGB(lerp(0.22, 0.98, mag), lerp(0.74, 0.45, mag), lerp(0.97, 0.25, mag));
        });
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 12. FİZ.10.4.6-ses: Çift Diyapazon + Pinpon Topu + Dalga Halkaları
  if (code === 'FİZ.10.4.6-ses') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([1.8, 2.3, 5.6], [0, 1.0, 0]);
        addBench(vp, 6.6, 2.8, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        const makeFork = (xPos) => {
          const g = new THREE.Group();
          const box = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.42, 0.72)), pbrMat(vp, 'walnut'));
          box.position.y = 0.21;
          const stem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.045, 0.38, 14)), pbrMat(vp, 'steel'));
          stem.position.y = 0.60;
          const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.36, 0.07, 0.08)), pbrMat(vp, 'steel'));
          base.position.y = 0.80;
          const tineL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.95, 0.08)), pbrMat(vp, 'steel'));
          tineL.position.set(-0.15, 1.28, 0);
          const tineR = tineL.clone();
          tineR.position.set(0.15, 1.28, 0);
          g.add(box, stem, base, tineL, tineR);
          g.position.x = xPos;
          root.add(g);
          return { group: g, tineL, tineR };
        };

        const fork1 = makeFork(-1.65);
        const fork2 = makeFork(1.45);

        // Ping-pong ball suspended beside fork2 with high-contrast dark braided thread + brass anchor eyelet
        addRetortStand(vp, root, 2.35, 0, 0, 2.25, -1);
        const anchorEye = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.036, 0.011, 8, 16)), pbrMat(vp, 'brass'));
        anchorEye.position.set(1.85, 2.025, 0);
        const ballCord = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.018, 0.018, 1, 10)), makeCordMat(vp, 0x1e293b));
        const pingPong = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.11, 18, 14)),
          customMat(vp, { color: 0xf97316, roughness: 0.35 })
        );
        root.add(anchorEye, ballCord, pingPong);

        // Propagating sound wave rings
        const rings = [];
        for (let i = 0; i < 6; i++) {
          const rMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65, transparent: true, opacity: 0.6 });
          const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.28, 0.018, 10, 28)), rMat);
          ring.rotation.y = Math.PI / 2;
          root.add(ring);
          rings.push({ mesh: ring, mat: rMat, phase: i / 6 });
        }

        return { root, fork1, fork2, ballCord, pingPong, rings };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const expMode = st.expMode || 'timbre';
        const instrument = st.instrument || 'violin';
        const f1 = clamp(Number(st.freq1 ?? 440), 220, 660);
        const f2 = clamp(Number(st.freq2 ?? 440), 220, 660);
        const amp = clamp(Number(st.amp ?? 0.75), 0.2, 1.0);
        const t = Number(st.t || 0);

        const vib1 = Math.sin(t * (f1 / 22)) * 0.045 * amp;
        ctx.fork1.tineL.position.x = -0.15 - vib1;
        ctx.fork1.tineR.position.x = 0.15 + vib1;

        const detune = Math.abs(f1 - f2);
        const resFactor = expMode === 'resonance'
          ? Math.exp(-Math.pow(detune / 38, 2)) * amp
          : 0.25 * amp;
        const vib2 = Math.sin(t * (f2 / 22)) * 0.045 * resFactor;
        ctx.fork2.tineL.position.x = -0.15 - vib2;
        ctx.fork2.tineR.position.x = 0.15 + vib2;

        const kick = Math.abs(Math.sin(t * 7.5)) * resFactor * 0.42;
        const bx = 1.72 + kick;
        const by = 1.38 + kick * 0.32;
        ctx.pingPong.position.set(bx, by, 0);
        orientCylinderSegment(vp.THREE, ctx.ballCord, 1.85, 2.02, 0, bx, by, 0, 1);

        const col = instrument === 'fork' ? 0x38bdf8 : instrument === 'flute' ? 0x10b981 : 0xf59e0b;
        ctx.rings.forEach((r) => {
          const u = (r.phase + t * 0.75) % 1;
          r.mesh.position.set(lerp(-1.45, 1.35, u), 1.32, 0);
          r.mesh.scale.setScalar(0.55 + u * 1.45);
          r.mat.opacity = clamp((1 - u) * amp * 0.85, 0.05, 0.85);
          r.mat.color.setHex(col);
        });
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 11. SINIF (8 Ek Deney)
  // ═══════════════════════════════════════════════════════════════════════════

  // 13. FİZ.11.1.5-asansor: Asansör Kabini + Dinamometre + Kütle
  if (code === 'FİZ.11.1.5-asansor') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.8, 2.4, 5.9], [0, 1.75, 0]);
        addBench(vp, 6.2, 3.2, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        // Shaft rails grounded with bolted cast-iron baseplates & top hoist beam + sheave wheel
        for (const rx of [-1.25, 1.25]) {
          const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.10, 0.62)), pbrMat(vp, 'castIron'));
          foot.position.set(rx, 0.05, 0);
          const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.11, 4.4, 0.11)), pbrMat(vp, 'darkSteel'));
          rail.position.set(rx, 2.2, 0);
          addContactAO(vp, root, rx, 0.004, 0, 0.65, 0.8);
          root.add(foot, rail);
        }
        const topBeam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.85, 0.18, 0.38)), pbrMat(vp, 'castIron'));
        topBeam.position.set(0, 4.42, 0);
        const hoistWheel = makeWheel3D(vp, 0.24, 0.09, 0xd4a44c);
        hoistWheel.position.set(0, 4.30, 0);
        const cable = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 1, 12)), makeCordMat(vp, 0x1e293b));
        cable.castShadow = true;
        root.add(topBeam, hoistWheel, cable);

        // Elevator cabin group
        const cabin = new THREE.Group();
        const floor = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.1, 0.12, 1.6)), pbrMat(vp, 'castIron'));
        const ceiling = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.1, 0.12, 1.6)), pbrMat(vp, 'castIron'));
        ceiling.position.y = 2.05;
        const roofShackle = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.09, 0.024, 8, 18)), pbrMat(vp, 'brass'));
        roofShackle.position.set(0, 2.16, 0);
        const backWall = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(2.05, 1.98, 0.06)),
          customMat(vp, { color: 0xcbd5e1, transparent: true, opacity: 0.28, roughness: 0.2 })
        );
        backWall.position.set(0, 1.02, -0.76);
        for (const cx of [-0.98, 0.98]) {
          for (const cz of [-0.74, 0.74]) {
            const pillar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 2.0, 0.08)), pbrMat(vp, 'darkSteel'));
            pillar.position.set(cx, 1.02, cz);
            cabin.add(pillar);
          }
        }
        // Ceiling dynamometer mount + high-contrast tempered dark-steel spring + side-mounted dial + link rod
        const dynoBracket = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.12, 0.14, 0.10, 18)), pbrMat(vp, 'brass'));
        dynoBracket.position.set(0, 1.96, 0);
        const dialArm = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.56, 0.045, 0.06)), pbrMat(vp, 'brass'));
        dialArm.position.set(0.28, 1.92, 0.02);
        const dial = addDialGauge(vp, cabin, 0.56, 1.72, 0.06, 0.24, 0);
        const spring = makeHelixSpring(vp, 7, 0.11, 0.022, 0x334155);
        const hookRod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.020, 0.020, 1, 10)), makeCordMat(vp, 0x1e293b));
        const mass = addCalibratedMass(vp, cabin, 0, 0.55, 0, 0.52, 0.42, 0.52, 0xd97706);

        cabin.add(floor, ceiling, roofShackle, backWall, dynoBracket, dialArm, spring, hookRod);
        root.add(cabin);
        return { root, cabin, cable, hoistWheel, spring, hookRod, dial, mass };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const m = clamp(Number(st.m ?? 60), 10, 120);
        const a = clamp(Number(st.a ?? 2.6), -9.81, 6.0);
        const dir = st.motionDir === 'down' ? -1 : 1;
        const t = Number(st.t || 0);

        const cabY = 1.05 + Math.sin(t * 1.15 * dir) * 0.65;
        ctx.cabin.position.y = cabY;
        if (ctx.hoistWheel) ctx.hoistWheel.rotation.z = cabY * 3.5;
        orientCylinderSegment(vp.THREE, ctx.cable, 0, 4.30, 0, 0, cabY + 2.16, 0, 1);

        const apparentW = Math.max(0, m * (9.81 + a));
        const wFrac = clamp(apparentW / 1800, 0, 1);
        const spTop = 1.92;
        const spLen = 0.26 + wFrac * 0.56;
        const spBot = spTop - spLen;
        ctx.spring.scale.set(1, spLen, 1);
        ctx.spring.position.set(0, spTop - spLen * 0.5, 0);

        const mScale = lerp(0.65, 1.25, (m - 10) / 110);
        ctx.mass.group.scale.setScalar(mScale);
        const massY = Math.max(0.08, spBot - 0.14 - 0.58 * mScale);
        ctx.mass.group.position.y = massY;
        const massTopY = massY + 0.56 * mScale;
        orientCylinderSegment(vp.THREE, ctx.hookRod, 0, spBot, 0, 0, massTopY, 0, 1);
        ctx.dial.needle.rotation.z = lerp(1.15, -1.15, wFrac);
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 14. FİZ.11.1.11-yatay: Dairesel Pist + Bordürler + Dönen Araç
  if (code === 'FİZ.11.1.11-yatay') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 4.8, 6.2], [0, 0.2, 0]);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        const ground = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(3.65, 3.78, 0.16, 56)),
          customMat(vp, { color: 0x1e293b, roughness: 0.82 })
        );
        ground.position.y = -0.08;

        // Subtle green infield disk
        const infield = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(1.15, 1.15, 0.02, 40)),
          customMat(vp, { color: 0x15803d, roughness: 0.9 })
        );
        infield.position.y = 0.005;

        // Alternating red & white racing curb segments around outer perimeter
        const curbGrp = new THREE.Group();
        const redCurb = customMat(vp, { color: 0xdc2626, roughness: 0.5 });
        const whiteCurb = customMat(vp, { color: 0xf8fafc, roughness: 0.45 });
        const curbSegs = 28;
        const arcLen = (Math.PI * 2) / curbSegs;
        for (let i = 0; i < curbSegs; i++) {
          const seg = new THREE.Mesh(
            vp.track(new THREE.TorusGeometry(3.46, 0.065, 8, 8, arcLen * 0.88)),
            i % 2 === 0 ? redCurb : whiteCurb
          );
          seg.rotation.x = Math.PI / 2;
          seg.rotation.z = i * arcLen;
          seg.position.y = 0.035;
          curbGrp.add(seg);
        }

        const trackRing = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(2.1, 0.045, 10, 56)),
          customMat(vp, { color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.5 })
        );
        trackRing.rotation.x = Math.PI / 2;
        trackRing.position.y = 0.02;

        const pylonBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.22, 0.28, 0.10, 20)), pbrMat(vp, 'castIron'));
        pylonBase.position.y = 0.05;
        const pylon = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.14, 0.58, 18)), pbrMat(vp, 'brass'));
        pylon.position.y = 0.34;
        const beacon = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.11, 16, 12)),
          customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.9 })
        );
        beacon.position.y = 0.66;

        // Radial friction indicator line (center -> car)
        const radiusLine = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.018, 0.018, 1, 8)),
          customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55 })
        );

        const car = makeSimpleCar(vp, 0xe11d48, 0.76);
        root.add(ground, infield, curbGrp, trackRing, pylonBase, pylon, beacon, radiusLine, car.group);
        return { root, trackRing, infield, radiusLine, car };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const r = clamp(Number(st.r ?? 50), 20, 100);
        const v = clamp(Number(st.v ?? 16), 5, 35);
        const mu = clamp(Number(st.mu ?? 0.7), 0.15, 0.95);
        const t = Number(st.t || 0);

        const visR = lerp(1.25, 2.85, (r - 20) / 80);
        ctx.trackRing.scale.setScalar(visR / 2.1);
        if (ctx.infield) ctx.infield.scale.set((visR * 0.72) / 1.15, 1, (visR * 0.72) / 1.15);

        const vMax = Math.sqrt(mu * 9.81 * r);
        const skidding = v > vMax;
        ctx.trackRing.material.color.setHex(skidding ? 0xef4444 : 0x10b981);
        ctx.trackRing.material.emissive.setHex(skidding ? 0xdc2626 : 0x059669);

        const omegaVis = (v / r) * 3.8;
        const ang = t * omegaVis;
        const drift = skidding ? clamp(((v - vMax) / 15) * 0.55, 0, 0.65) : 0;
        const curR = visR + drift;
        const cx = Math.cos(ang) * curR;
        const cz = Math.sin(ang) * curR;

        ctx.car.group.position.set(cx, 0, cz);
        ctx.car.group.rotation.y = -ang + Math.PI / 2 + (skidding ? 0.35 : 0);
        if (ctx.radiusLine) {
          orientCylinderSegment(vp.THREE, ctx.radiusLine, 0, 0.18, 0, cx, 0.18, cz, 1);
        }
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 15. FİZ.11.1.11-konik: Konik Sarkaç + Şeffaf Koni Zarfi + Yörünge & Açı Göstergesi
  if (code === 'FİZ.11.1.11-konik') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.1, 2.75, 5.2], [0, 1.45, 0]);
        addBench(vp, 5.8, 3.4, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        // Heavy cast-iron pedestal + brass ring + dark brushed-steel vertical mast + rotary swivel turret
        const base = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.46, 0.56, 0.14, 28)), pbrMat(vp, 'castIron'));
        base.position.y = 0.07;
        base.castShadow = true;
        const baseTrim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.47, 0.022, 10, 32)), pbrMat(vp, 'brass'));
        baseTrim.rotation.x = Math.PI / 2;
        baseTrim.position.y = 0.14;
        addContactAO(vp, root, 0, 0.004, 0, 1.4, 1.4);

        const pole = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.052, 0.062, 2.86, 20)), pbrMat(vp, 'darkSteel'));
        pole.position.y = 1.48;
        pole.castShadow = true;
        const turretCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 22)), pbrMat(vp, 'brass'));
        turretCollar.position.y = 2.88;
        const cap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.095, 18, 14)), pbrMat(vp, 'brass'));
        cap.position.y = 2.94;

        // Translucent 3D swept cone surface (unit radius 1, unit height 1, open-ended)
        const coneMat = customMat(vp, {
          color: 0x0ea5e9,
          emissive: 0x0284c7,
          emissiveIntensity: 0.18,
          roughness: 0.25,
          metalness: 0.1,
          transparent: true,
          opacity: 0.17,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        const coneMesh = new THREE.Mesh(vp.track(new THREE.ConeGeometry(1.0, 1.0, 48, 1, true)), coneMat);
        coneMesh.renderOrder = 2;

        // 6 subtle meridian generatrix edges reinforcing the conical silhouette from any camera angle
        const ribGeo = vp.track(new THREE.CylinderGeometry(0.008, 0.008, 1, 6));
        const ribMat = customMat(vp, { color: 0x0284c7, transparent: true, opacity: 0.44, roughness: 0.3 });
        const coneRibs = Array.from({ length: 6 }, (_, i) => {
          const rib = new THREE.Mesh(ribGeo, ribMat);
          root.add(rib);
          return { mesh: rib, angle: (i * Math.PI * 2) / 6 };
        });

        // High-contrast taut braided cord from apex turret to bob
        const cord = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.026, 0.026, 1, 12)),
          makeCordMat(vp, 0x1e293b)
        );
        cord.castShadow = true;

        // Horizontal radius indicator rod r (central mast -> bob) + mast collar
        const radiusRod = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.015, 0.015, 1, 10)),
          customMat(vp, { color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.45, roughness: 0.3 })
        );
        const centerCollar = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.082, 0.020, 8, 20)),
          customMat(vp, { color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.45 })
        );
        centerCollar.rotation.x = Math.PI / 2;

        // Dynamic 3D angle arc θ at apex (14 glowing amber beads tracing angle between mast and cord)
        const angleGrp = new THREE.Group();
        angleGrp.position.set(0, 2.92, 0);
        const arcDotGeo = vp.track(new THREE.SphereGeometry(0.024, 10, 8));
        const arcDotMat = customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.75 });
        const angleDots = Array.from({ length: 14 }, () => {
          const d = new THREE.Mesh(arcDotGeo, arcDotMat);
          angleGrp.add(d);
          return d;
        });

        // Machined brass-orange spherical bob with equatorial trim band & top suspension shackle
        const bob = new THREE.Group();
        const bobSphere = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.19, 26, 20)),
          customMat(vp, { color: 0xea580c, roughness: 0.24, metalness: 0.45 })
        );
        bobSphere.castShadow = true;
        const bobBand = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.192, 0.016, 8, 28)), pbrMat(vp, 'brass'));
        bobBand.rotation.x = Math.PI / 2;
        const bobEye = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.048, 0.014, 8, 16)), pbrMat(vp, 'brass'));
        bobEye.position.y = 0.20;
        bob.add(bobSphere, bobBand, bobEye);

        // Crisp horizontal orbit ring + glowing orbital motion trail arc behind bob
        const orbitRing = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(1.0, 0.022, 10, 64)),
          customMat(vp, { color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.35, transparent: true, opacity: 0.82 })
        );
        orbitRing.rotation.x = Math.PI / 2;

        const trailArc = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(1.0, 0.032, 10, 28, 1.25)),
          customMat(vp, { color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.85, transparent: true, opacity: 0.88 })
        );
        trailArc.rotation.x = Math.PI / 2;

        root.add(base, baseTrim, pole, turretCollar, cap, coneMesh, cord, radiusRod, centerCollar, angleGrp, bob, orbitRing, trailArc);
        return { root, coneMesh, coneRibs, cord, radiusRod, centerCollar, angleGrp, angleDots, bob, orbitRing, trailArc };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const L = clamp(Number(st.L ?? 2.2), 1.0, 3.5);
        const omega = clamp(Number(st.omega ?? 3.0), 1.8, 5.5);
        const m = clamp(Number(st.m ?? 1.5), 0.5, 4.0);
        const { theta, orbiting } = conicalPendulum({ L, omega, m });
        const apexY = 2.92;
        const visL = lerp(1.25, 2.35, (L - 1.0) / 2.5);
        const r = visL * Math.sin(theta);
        const h = Math.max(0.18, visL * Math.cos(theta));
        const y = apexY - h;
        const ang = Number(st.phi ?? 0.5);

        const bx = Math.cos(ang) * r;
        const bz = Math.sin(ang) * r;
        ctx.bob.position.set(bx, y, bz);
        ctx.bob.scale.setScalar(lerp(0.76, 1.32, (m - 0.5) / 3.5));
        orientCylinderSegment(vp.THREE, ctx.cord, 0, apexY, 0, bx, y, bz, 1);

        const showCone = orbiting && r > 0.08;
        ctx.coneMesh.visible = showCone;
        ctx.orbitRing.visible = showCone;
        ctx.trailArc.visible = showCone;
        ctx.radiusRod.visible = showCone;
        ctx.centerCollar.visible = showCone;
        ctx.angleGrp.visible = showCone && theta > 0.06;

        if (showCone) {
          ctx.coneMesh.position.set(0, apexY - h * 0.5, 0);
          ctx.coneMesh.scale.set(r, h, r);

          ctx.orbitRing.position.y = y;
          ctx.orbitRing.scale.setScalar(r);

          // Orient glowing trail arc right behind the orbiting bob
          ctx.trailArc.position.y = y;
          ctx.trailArc.scale.setScalar(r);
          ctx.trailArc.rotation.z = ang - 1.25;

          ctx.centerCollar.position.set(0, y, 0);
          orientCylinderSegment(vp.THREE, ctx.radiusRod, 0, y, 0, bx, y, bz, 1);

          // Rotate angle arc group to lie in the vertical plane containing the cord
          ctx.angleGrp.rotation.y = -ang;
          const arcR = Math.min(0.62, visL * 0.36);
          ctx.angleDots.forEach((dot, i) => {
            const a = (i / Math.max(1, ctx.angleDots.length - 1)) * theta;
            dot.position.set(Math.sin(a) * arcR, -Math.cos(a) * arcR, 0);
          });
        }
        ctx.coneRibs.forEach((rib) => {
          rib.mesh.visible = showCone;
          if (showCone) {
            orientCylinderSegment(vp.THREE, rib.mesh, 0, apexY, 0, Math.cos(rib.angle) * r, y, Math.sin(rib.angle) * r, 1);
          }
        });
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 16. FİZ.11.1.11-silindir: Döner Rotor Silindiri + Kaburgalı Cam Tambur + İç Duvardaki Blok
  if (code === 'FİZ.11.1.11-silindir') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.2, 2.85, 5.4], [0, 1.35, 0]);
        addBench(vp, 5.8, 3.4, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        const motorBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.5, 1.75, 0.26, 36)), pbrMat(vp, 'castIron'));
        motorBase.position.y = 0.13;
        motorBase.castShadow = true;
        addContactAO(vp, root, 0, 0.004, 0, 3.8, 3.8);

        const rotorGrp = new THREE.Group();
        rotorGrp.position.y = 0.26;
        // Central rotating steel drive spindle
        const spindle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.10, 2.35, 18)), pbrMat(vp, 'darkSteel'));
        spindle.position.y = 1.15;
        const spindleCap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.11, 16, 12)), pbrMat(vp, 'brass'));
        spindleCap.position.y = 2.34;
        // Turntable floor plate
        const drumFloor = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.36, 1.36, 0.08, 36)), pbrMat(vp, 'darkSteel', 0x334155));
        drumFloor.position.y = 0.04;
        // Visible tinted acrylic rotor wall + 8 brushed-steel vertical ribs so rotation reads clearly
        const drum = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(1.35, 1.35, 2.15, 40, 1, true)),
          customMat(vp, { color: 0xbae6fd, roughness: 0.16, metalness: 0.1, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
        );
        drum.position.y = 1.10;
        drum.renderOrder = 2;
        const ribGeo = vp.track(new THREE.BoxGeometry(0.045, 2.14, 0.045));
        const ribMat = pbrMat(vp, 'darkSteel');
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI * 2) / 8;
          const rib = new THREE.Mesh(ribGeo, ribMat);
          rib.position.set(Math.cos(a) * 1.35, 1.10, Math.sin(a) * 1.35);
          rib.rotation.y = -a;
          rotorGrp.add(rib);
        }
        const rimTop = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.35, 0.052, 12, 42)), pbrMat(vp, 'brass'));
        rimTop.rotation.x = Math.PI / 2;
        rimTop.position.y = 2.18;
        const rimMid = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.36, 0.022, 8, 42)), pbrMat(vp, 'darkSteel'));
        rimMid.rotation.x = Math.PI / 2;
        rimMid.position.y = 1.10;
        const rimBot = rimTop.clone();
        rimBot.position.y = 0.06;

        const blockMat = customMat(vp, { color: 0xea580c, roughness: 0.28, metalness: 0.35 });
        const block = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.32, 0.44, 0.38)), blockMat);
        block.position.set(1.16, 1.25, 0);
        block.castShadow = true;

        rotorGrp.add(spindle, spindleCap, drumFloor, drum, rimTop, rimMid, rimBot, block);
        root.add(motorBase, rotorGrp);
        return { root, rotorGrp, block, blockMat };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const r = clamp(Number(st.r ?? 3.5), 2.0, 6.0);
        const omega = clamp(Number(st.omega ?? 2.8), 1.0, 4.5);
        const mu = clamp(Number(st.mu ?? 0.45), 0.2, 0.8);
        const m = clamp(Number(st.m ?? 60), 20, 100);
        const t = Number(st.t || 0);

        const rScale = lerp(0.75, 1.32, (r - 2.0) / 4.0);
        ctx.rotorGrp.scale.set(rScale, 1, rScale);
        ctx.rotorGrp.rotation.y = t * omega * 1.4;

        const omegaMin = Math.sqrt(9.81 / (mu * r));
        const sticks = omega >= omegaMin;
        ctx.blockMat.color.setHex(sticks ? 0x10b981 : 0xef4444);

        const mScale = lerp(0.78, 1.22, (m - 20) / 80);
        ctx.block.scale.set(mScale / rScale, mScale, mScale / rScale);
        const targetY = sticks ? 1.35 : Math.max(0.24, 1.35 - (t % 2.2) * 0.72);
        ctx.block.position.set(1.18, targetY, 0);
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 17. FİZ.11.2.8-paralel: İki Paralel Akım Teli + İtme/Çekme Eğilmesi
  if (code === 'FİZ.11.2.8-paralel') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.4, 2.2, 5.4], [0, 1.3, 0]);
        addBench(vp, 5.8, 2.6, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        const botBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.2, 0.16, 0.55)), pbrMat(vp, 'castIron'));
        botBar.position.y = 0.08;
        const topBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.2, 0.14, 0.55)), pbrMat(vp, 'castIron'));
        topBar.position.y = 2.65;
        // Solid vertical gantry columns + top/bottom brackets grounding topBar to botBar
        const gantryColGeo = vp.track(new THREE.CylinderGeometry(0.065, 0.075, 1, 16));
        const colL = new THREE.Mesh(gantryColGeo, pbrMat(vp, 'darkSteel'));
        const colR = new THREE.Mesh(gantryColGeo, pbrMat(vp, 'darkSteel'));
        colL.castShadow = true;
        colR.castShadow = true;
        const collarGeo = vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16));
        const colFootL = new THREE.Mesh(collarGeo, pbrMat(vp, 'brass'));
        colFootL.position.set(-1.42, 0.20, 0);
        const colFootR = new THREE.Mesh(collarGeo, pbrMat(vp, 'brass'));
        colFootR.position.set(1.42, 0.20, 0);
        root.add(botBar, topBar, colL, colR, colFootL, colFootR);

        const mkWire = (col) => {
          const segs = [];
          const mat = customMat(vp, { color: col, roughness: 0.25, metalness: 0.78 });
          const geo = vp.track(new THREE.CylinderGeometry(0.036, 0.036, 1, 12));
          for (let i = 0; i < 12; i++) {
            const m = new THREE.Mesh(geo, mat);
            root.add(m);
            segs.push(m);
          }
          const beads = [];
          const bGeo = vp.track(new THREE.SphereGeometry(0.06, 12, 10));
          const bMat = customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.85 });
          for (let i = 0; i < 5; i++) {
            const b = new THREE.Mesh(bGeo, bMat);
            root.add(b);
            beads.push(b);
          }
          return { segs, beads };
        };

        const w1 = mkWire(0xd97706);
        const w2 = mkWire(0x0284c7);
        return { root, topBar, colL, colR, w1, w2 };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const I1 = clamp(Number(st.I1 ?? 12), -20, 20);
        const I2 = clamp(Number(st.I2 ?? 12), -20, 20);
        const d = clamp(Number(st.d ?? 6), 2, 20);
        const L = clamp(Number(st.L ?? 2), 0.5, 4);
        const t = Number(st.t || 0);

        const halfD = lerp(0.32, 1.15, (d - 2) / 18);
        const hVis = lerp(1.35, 2.55, (L - 0.5) / 3.5);
        ctx.topBar.position.y = 0.16 + hVis;
        if (ctx.colL && ctx.colR) {
          ctx.colL.scale.set(1, hVis, 1);
          ctx.colR.scale.set(1, hVis, 1);
          ctx.colL.position.set(-1.42, 0.16 + hVis * 0.5, 0);
          ctx.colR.position.set(1.42, 0.16 + hVis * 0.5, 0);
        }

        // Same direction -> attract (+1 toward center); opposite -> repel (-1 away)
        const forceDir = I1 * I2 >= 0 ? 1 : -1;
        const bendMag = clamp((Math.abs(I1 * I2) / (d * 22)) * 0.28, 0, halfD * 0.58) * forceDir;

        const updateWire = (w, baseX, signSide, curI) => {
          const n = w.segs.length;
          for (let i = 0; i < n; i++) {
            const u0 = i / n;
            const u1 = (i + 1) / n;
            const y0 = 0.16 + u0 * hVis;
            const y1 = 0.16 + u1 * hVis;
            const x0 = baseX + signSide * bendMag * Math.sin(Math.PI * u0);
            const x1 = baseX + signSide * bendMag * Math.sin(Math.PI * u1);
            orientCylinderSegment(vp.THREE, w.segs[i], x0, y0, 0, x1, y1, 0, 1);
          }
          const dir = curI >= 0 ? 1 : -1;
          const spd = Math.abs(curI) * 0.08;
          w.beads.forEach((b, idx) => {
            b.visible = Math.abs(curI) > 0.2;
            const raw = (idx / w.beads.length + dir * t * spd) % 1;
            const u = raw < 0 ? raw + 1 : raw;
            const x = baseX + signSide * bendMag * Math.sin(Math.PI * u);
            b.position.set(x, 0.16 + u * hVis, 0);
          });
        };

        updateWire(ctx.w1, -halfD, 1, I1);
        updateWire(ctx.w2, halfD, -1, I2);
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 18. FİZ.11.2.11-ray: U-Ray + Kayan Çubuk + B Alanı + Ampul
  if (code === 'FİZ.11.2.11-ray') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.4, 3.2, 5.2], [0, 0.65, 0]);
        addBench(vp, 6.8, 3.2, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        const railMat = customMat(vp, { color: 0xb45309, roughness: 0.25, metalness: 0.82 });
        const railF = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.052, 0.052, 4.6, 14)), railMat);
        railF.rotation.z = Math.PI / 2;
        const railB = railF.clone();
        const endRail = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.052, 0.052, 1.4, 14)), railMat);
        endRail.rotation.x = Math.PI / 2;
        endRail.position.set(-2.3, 0.30, 0);

        // Grounded insulating rail standoffs supporting both parallel copper rails
        const standoffs = [];
        const stGeo = vp.track(new THREE.CylinderGeometry(0.055, 0.085, 0.30, 12));
        for (const sx of [-2.2, 0, 2.2]) {
          for (const side of [-1, 1]) {
            const stf = new THREE.Mesh(stGeo, pbrMat(vp, 'castIron'));
            stf.position.set(sx, 0.15, side * 0.6);
            root.add(stf);
            standoffs.push({ mesh: stf, sx, side });
          }
        }

        const rod = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.072, 0.072, 1.65, 16)),
          pbrMat(vp, 'brass')
        );
        rod.rotation.x = Math.PI / 2;
        rod.castShadow = true;

        const bulb = makeLabBulb(vp, root, -2.3, 0, 0);

        // High-contrast cobalt blue magnetic field arrows
        const bArrows = [];
        const bMat = customMat(vp, { color: 0x1d4ed8, emissive: 0x2563eb, emissiveIntensity: 0.45, transparent: true, opacity: 0.88 });
        for (let ix = -1; ix <= 2; ix++) {
          for (let iz = -1; iz <= 1; iz += 2) {
            const g = new THREE.Group();
            const sh = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 10)), bMat);
            const hd = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.082, 0.22, 12)), bMat);
            hd.position.y = 0.44;
            g.add(sh, hd);
            g.position.set(ix * 0.85, 0.85, iz * 0.35);
            root.add(g);
            bArrows.push(g);
          }
        }

        // Animated 3D induced current beads circulating around closed U-rail + rod loop per Right-Hand Rule / Lenz's Law
        const beadGeo = vp.track(new THREE.SphereGeometry(0.052, 12, 10));
        const beadMat = customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.35 });
        const curBeads = Array.from({ length: 16 }, () => {
          const m = new THREE.Mesh(beadGeo, beadMat);
          root.add(m);
          return m;
        });

        root.add(railF, railB, endRail, rod);
        return { root, railF, railB, endRail, standoffs, rod, bulb, bArrows, bMat, curBeads };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const mode = st.mode || 'const';
        const bDir = st.bDir || 'in';
        const B = clamp(Number(st.B ?? 1.0), 0.2, 2.0);
        const L = clamp(Number(st.L ?? 0.6), 0.2, 1.2);
        const R = clamp(Number(st.R ?? 2.0), 0.5, 10.0);
        const v0 = clamp(Number(st.v0 ?? 6.0), 1.0, 12.0);
        const mRod = Number(st.rodMass ?? 0.35);
        const t = Number(st.t || 0);

        const halfW = lerp(0.36, 0.95, (L - 0.2) / 1.0);
        ctx.railF.position.set(0, 0.30, halfW);
        ctx.railB.position.set(0, 0.30, -halfW);
        if (ctx.standoffs) {
          ctx.standoffs.forEach((s) => { s.mesh.position.z = s.side * halfW; });
        }
        ctx.endRail.scale.set(1, (halfW * 2) / 1.4, 1);
        ctx.rod.scale.set(1, (halfW * 2 + 0.32) / 1.65, 1);

        // Sync directly with 2D state when finite; exact Lenz decay tau = m*R/(B^2*L^2) fallback
        let vCur;
        let xRod;
        if (Number.isFinite(st.v) && Number.isFinite(st.rodX)) {
          vCur = Math.max(0, Number(st.v));
          xRod = lerp(-1.85, 1.85, clamp((Number(st.rodX) + 3.6) / 7.8, 0, 1));
        } else if (mode === 'lenz') {
          const tau = (mRod * Math.max(0.2, R)) / Math.max(1e-6, B * B * L * L);
          const tc = t % 4.5;
          vCur = v0 * Math.exp(-tc / tau);
          xRod = -1.6 + clamp((v0 * tau * (1 - Math.exp(-tc / tau))) * 0.28, 0, 3.4);
        } else {
          vCur = v0;
          xRod = -1.6 + ((t * v0 * 0.24) % 3.4);
        }
        ctx.rod.position.set(xRod, 0.33, 0);

        const emf = B * L * vCur;
        const I = emf / R;
        ctx.bulb.filMat.emissiveIntensity = clamp(I * 0.55, 0.05, 2.4);

        const bScale = lerp(0.55, 1.35, (B - 0.2) / 1.8);
        ctx.bArrows.forEach((a) => {
          a.rotation.z = bDir === 'in' ? Math.PI : 0;
          a.scale.setScalar(bScale);
        });

        // Animate current beads strictly by Right-Hand Rule / Lenz's Law:
        // Rod moves +X; when bDir==='in' (B = -Y), v x B = -Z (front +Z -> back -Z in rod = CCW from above)
        // When bDir==='out' (B = +Y), v x B = +Z (back -Z -> front +Z in rod = CW from above)
        if (ctx.curBeads) {
          const showI = I > 0.04;
          const xLeft = -2.3;
          const loopW = Math.max(0.2, xRod - xLeft);
          const loopD = halfW * 2;
          const perim = 2 * (loopW + loopD);
          const phase = Number.isFinite(st.currentPhase) ? st.currentPhase : t * I * 0.9;
          const ccw = bDir === 'in';
          ctx.curBeads.forEach((bead, idx) => {
            bead.visible = showI;
            if (!showI) return;
            const rawU = (idx / ctx.curBeads.length) + phase * 0.14;
            const u = ((rawU % 1) + 1) % 1;
            let d = (ccw ? u : (1 - u)) * perim;
            let bx;
            let bz;
            let by = 0.33;
            if (d < loopD) {
              // Rod: front (+halfW) -> back (-halfW) for CCW
              bx = xRod;
              bz = lerp(halfW, -halfW, d / loopD);
              by = 0.39;
            } else if ((d -= loopD) < loopW) {
              // Back rail: rod -> left end
              bx = lerp(xRod, xLeft, d / loopW);
              bz = -halfW;
            } else if ((d -= loopW) < loopD) {
              // Left end rail (through bulb): back -> front
              bx = xLeft;
              bz = lerp(-halfW, halfW, d / loopD);
            } else {
              // Front rail: left end -> rod
              d -= loopD;
              bx = lerp(xLeft, xRod, d / loopW);
              bz = halfW;
            }
            bead.position.set(bx, by, bz);
          });
        }
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 19. FİZ.11.2.13-iletim: Trafo + Yüksek Gerilim Direkleri + Ev
  if (code === 'FİZ.11.2.13-iletim') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.5, 2.8, 6.8], [0, 1.1, 0]);
        addBench(vp, 8.2, 2.8, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        // Power plant + Step-up transformer (left)
        const plant = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.95, 1.1)), pbrMat(vp, 'castIron'));
        plant.position.set(-3.1, 0.48, 0);
        const trafo1 = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.62, 0.72, 0.65)), pbrMat(vp, 'brass'));
        trafo1.position.set(-2.05, 0.36, 0);

        // Two HV transmission towers with ceramic insulator bushings
        for (const tx of [-0.95, 0.95]) {
          const mast = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.16, 2.2, 4)), pbrMat(vp, 'darkSteel'));
          mast.position.set(tx, 1.1, 0);
          const arm = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.08, 0.98)), pbrMat(vp, 'darkSteel'));
          arm.position.set(tx, 1.95, 0);
          root.add(mast, arm);
          for (const wz of [-0.36, 0.36]) {
            const ins = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.055, 0.14, 12)), pbrMat(vp, 'ceramic', 0x0ea5e9));
            ins.position.set(tx, 1.92, wz);
            root.add(ins);
          }
        }

        // High-contrast catenary HV transmission lines + sloped transformer feeders + copper busbars
        const lineMat = customMat(vp, { color: 0x1e293b, emissive: 0xef4444, emissiveIntensity: 0.1, roughness: 0.42, metalness: 0.35 });
        const feederGeo = vp.track(new THREE.CylinderGeometry(0.024, 0.024, 1, 10));
        for (const wz of [-0.36, 0.36]) {
          // Catenary span between towers
          const midCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.95, 1.95, wz),
            new THREE.Vector3(0, 1.76, wz),
            new THREE.Vector3(0.95, 1.95, wz)
          ]);
          root.add(new THREE.Mesh(vp.track(new THREE.TubeGeometry(midCurve, 24, 0.026, 10, false)), lineMat));

          // Sloped feeder cables from towers down to step-up & step-down transformer bushings
          const feedL = new THREE.Mesh(feederGeo, lineMat);
          orientCylinderSegment(THREE, feedL, -2.05, 0.72, wz * 0.55, -0.95, 1.95, wz, 1);
          const feedR = new THREE.Mesh(feederGeo, lineMat);
          orientCylinderSegment(THREE, feedR, 0.95, 1.95, wz, 2.05, 0.62, wz * 0.55, 1);
          root.add(feedL, feedR);

          // Low-voltage copper busbars: plant <-> trafo1 and trafo2 <-> house
          const busL = new THREE.Mesh(feederGeo, pbrMat(vp, 'copper'));
          orientCylinderSegment(THREE, busL, -2.55, 0.55, wz * 0.45, -2.05, 0.55, wz * 0.45, 1);
          const busR = new THREE.Mesh(feederGeo, pbrMat(vp, 'copper'));
          orientCylinderSegment(THREE, busR, 2.05, 0.48, wz * 0.45, 2.60, 0.48, wz * 0.45, 1);
          root.add(busL, busR);
        }

        // Energy pulses
        const pulses = [];
        const pGeo = vp.track(new THREE.SphereGeometry(0.065, 10, 8));
        const pMat = customMat(vp, { color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.1 });
        for (let i = 0; i < 6; i++) {
          const p = new THREE.Mesh(pGeo, pMat);
          root.add(p);
          pulses.push({ mesh: p, phase: i / 6 });
        }

        // Step-down transformer + House (right)
        const trafo2 = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.54, 0.62, 0.56)), pbrMat(vp, 'brass'));
        trafo2.position.set(2.05, 0.31, 0);
        const house = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.92, 1.05)), pbrMat(vp, 'ceramic', 0xe2e8f0));
        house.position.set(3.15, 0.46, 0);
        const roof = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.92, 0.55, 4)), customMat(vp, { color: 0xb91c1c, roughness: 0.55 }));
        roof.rotation.y = Math.PI / 4;
        roof.position.set(3.15, 1.19, 0);
        const winMat = customMat(vp, { color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.8 });
        const win = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.38, 0.34, 0.04)), winMat);
        win.position.set(3.15, 0.52, 0.54);

        root.add(plant, trafo1, trafo2, house, roof, win);
        return { root, lineMat, pulses, winMat };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const P = clamp(Number(st.P_plant ?? 50), 10, 100); // MW
        const ratio = clamp(Number(st.ratio ?? 15), 2, 40);
        const R = clamp(Number(st.R_line ?? 10), 2, 40);
        const t = Number(st.t || 0);

        const vLine = 10 * ratio; // kV scale
        const I = (P * 1000) / Math.max(10, vLine);
        const pLoss = (I * I * R) / 1e6;
        const lossFrac = clamp(pLoss / Math.max(1, P), 0, 0.95);

        ctx.lineMat.emissiveIntensity = lossFrac * 2.2;
        ctx.winMat.emissiveIntensity = clamp((1 - lossFrac) * 1.4, 0.1, 1.5);

        ctx.pulses.forEach((p, idx) => {
          const u = (p.phase + t * 0.55) % 1;
          const x = lerp(-2.05, 2.05, u);
          let y = 1.95;
          const wz = idx % 2 === 0 ? -0.36 : 0.36;
          let z = wz;
          if (x < -0.95) {
            const s = (x - (-2.05)) / 1.10;
            y = lerp(0.72, 1.95, s);
            z = lerp(wz * 0.55, wz, s);
          } else if (x > 0.95) {
            const s = (x - 0.95) / 1.10;
            y = lerp(1.95, 0.62, s);
            z = lerp(wz, wz * 0.55, s);
          } else {
            const c = x / 0.95;
            y = 1.76 + 0.19 * c * c;
          }
          p.mesh.position.set(x, y, z);
        });
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 20. FİZ.11.3.10-goz: Göz Küresi + Mercek + Retina + Işınlar
  if (code === 'FİZ.11.3.10-goz') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.4, 2.2, 5.8], [0, 1.15, 0]);
        addBench(vp, 6.8, 2.6, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        // Grounded luminous object arrow on optical rider post (left)
        const objArrow = new THREE.Group();
        const objBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.38, 0.08, 0.40)), pbrMat(vp, 'castIron'));
        objBase.position.y = 0.04;
        const objPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.036, 0.042, 0.72, 14)), pbrMat(vp, 'darkSteel'));
        objPost.position.y = 0.42;
        const objShaft = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.042, 0.042, 0.68, 12)),
          customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.65 })
        );
        objShaft.position.y = 1.08;
        const objTip = new THREE.Mesh(
          vp.track(new THREE.ConeGeometry(0.11, 0.24, 14)),
          customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.75 })
        );
        objTip.position.y = 1.52;
        objArrow.add(objBase, objPost, objShaft, objTip);
        objArrow.position.set(-2.4, 0, 0);

        // Corrective spectacle lenses: biconvex for hyperopia (diopter > 0), biconcave for myopia (diopter < 0)
        const specConvex = addOpticsLens(vp, root, true, 0.52, 1.15);
        specConvex.position.set(-0.25, 1.15, 0);
        const specConcave = addOpticsLens(vp, root, false, 0.52, 1.15);
        specConcave.position.set(-0.25, 1.15, 0);

        // Grounded optical pedestal supporting the eyeball
        const eyeBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.36, 0.44, 0.10, 24)), pbrMat(vp, 'castIron'));
        eyeBase.position.set(1.25, 0.05, 0);
        const eyeStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.065, 0.26, 16)), pbrMat(vp, 'brass'));
        eyeStem.position.set(1.25, 0.20, 0);
        root.add(eyeBase, eyeStem);

        // High-contrast anatomical cutaway eyeball group
        const eyeGrp = new THREE.Group();
        eyeGrp.position.set(1.25, 1.15, 0);
        const sclera = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.95, 32, 24)),
          customMat(vp, {
            color: 0x93c5fd,
            roughness: 0.22,
            metalness: 0.08,
            transparent: true,
            opacity: 0.32,
            depthWrite: false
          })
        );
        sclera.renderOrder = 2;
        const eyeOutline = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.955, 0.028, 12, 48)),
          pbrMat(vp, 'darkSteel', 0x334155)
        );
        const irisRing = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.34, 0.055, 10, 28)),
          customMat(vp, { color: 0x0284c7, roughness: 0.35 })
        );
        irisRing.rotation.y = Math.PI / 2;
        irisRing.position.x = -0.84;
        const opticNerve = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.14, 0.17, 0.42, 16)),
          customMat(vp, { color: 0xd97706, roughness: 0.45 })
        );
        opticNerve.rotation.z = Math.PI / 2;
        opticNerve.position.x = 1.12;
        const eyeLens = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.32, 22, 16)),
          customMat(vp, { color: 0x38bdf8, roughness: 0.12, transparent: true, opacity: 0.62 })
        );
        eyeLens.scale.set(0.38, 1.15, 1.15);
        eyeLens.position.x = -0.76;
        const retina = new THREE.Mesh(
          vp.track(new THREE.CircleGeometry(0.54, 28)),
          customMat(vp, { color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.45, side: THREE.DoubleSide })
        );
        retina.rotation.y = -Math.PI / 2;
        retina.position.x = 0.92;
        eyeGrp.add(sclera, eyeOutline, irisRing, opticNerve, eyeLens, retina);

        // Focus point sphere
        const focusDot = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.085, 16, 12)),
          customMat(vp, { color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.2 })
        );

        // Crisp upper & lower light rays (3 segments each: obj -> spectacle -> eyeLens -> focus)
        const rayMat = customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.85 });
        const rGeo = vp.track(new THREE.CylinderGeometry(0.020, 0.020, 1, 10));
        const rays = [0, 1, 2, 3, 4, 5].map(() => {
          const m = new THREE.Mesh(rGeo, rayMat);
          root.add(m);
          return m;
        });

        root.add(objArrow, eyeGrp, focusDot);
        return { root, objArrow, specConvex, specConcave, eyeGrp, sclera, eyeOutline, opticNerve, retina, focusDot, rays };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const eyeType = st.eyeType || 'myopia';
        const objDist = clamp(Number(st.objDist ?? 4.0), 0.25, 6.0);
        const diopter = clamp(Number(st.diopter ?? 0), -6, 6);

        const objX = lerp(-1.1, -3.0, (objDist - 0.25) / 5.75);
        ctx.objArrow.position.x = objX;
        if (ctx.specConvex) ctx.specConvex.visible = diopter > 0.15;
        if (ctx.specConcave) ctx.specConcave.visible = diopter < -0.15;

        const eyeScaleX = eyeType === 'myopia' ? 1.18 : eyeType === 'hyperopia' ? 0.84 : 1.0;
        ctx.sclera.scale.set(eyeScaleX, 1, 1);
        if (ctx.eyeOutline) ctx.eyeOutline.scale.set(eyeScaleX, 1, 1);
        if (ctx.opticNerve) ctx.opticNerve.position.x = 0.94 * eyeScaleX + 0.18;
        const retinaX = 1.25 + 0.92 * eyeScaleX;
        ctx.retina.position.x = 0.92 * eyeScaleX;

        // Effective focus X: myopia focuses before retina, hyperopia behind; diopter shifts it
        const baseFocusOffset = eyeType === 'myopia' ? -0.42 : eyeType === 'hyperopia' ? 0.36 : 0;
        const focusX = clamp(retinaX + baseFocusOffset - diopter * 0.11, 1.15, 2.75);
        ctx.focusDot.position.set(focusX, 1.15, 0);

        const onRetina = Math.abs(focusX - retinaX) < 0.12;
        ctx.focusDot.material.color.setHex(onRetina ? 0x10b981 : 0xef4444);
        ctx.focusDot.material.emissive.setHex(onRetina ? 0x10b981 : 0xdc2626);

        // Rays refract at spectacle plane (x = -0.25): diverge for diopter < 0, converge for diopter > 0
        const specX = -0.25;
        const lensX = 0.47;
        const yObjTop = 1.48;
        const yObjBot = 0.82;
        const ySpecTop = 1.44;
        const ySpecBot = 0.86;
        const bend = clamp(diopter * 0.022, -0.11, 0.11);
        const yEyeTop = clamp(ySpecTop - bend, 1.26, 1.56);
        const yEyeBot = clamp(ySpecBot + bend, 0.74, 1.04);

        orientCylinderSegment(vp.THREE, ctx.rays[0], objX, yObjTop, 0, specX, ySpecTop, 0, 1);
        orientCylinderSegment(vp.THREE, ctx.rays[1], objX, yObjBot, 0, specX, ySpecBot, 0, 1);
        orientCylinderSegment(vp.THREE, ctx.rays[2], specX, ySpecTop, 0, lensX, yEyeTop, 0, 1);
        orientCylinderSegment(vp.THREE, ctx.rays[3], specX, ySpecBot, 0, lensX, yEyeBot, 0, 1);
        orientCylinderSegment(vp.THREE, ctx.rays[4], lensX, yEyeTop, 0, focusX, 1.15, 0, 1);
        orientCylinderSegment(vp.THREE, ctx.rays[5], lensX, yEyeBot, 0, focusX, 1.15, 0, 1);
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 12. SINIF (1 Ek Deney)
  // ═══════════════════════════════════════════════════════════════════════════

  // 21. FİZ.12.4.8-radyoaktivite: Çekirdek Tanecikleri + Yarı Ömür Bozunma + Işımalar
  if (code === 'FİZ.12.4.8-radyoaktivite') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.4, 2.9, 5.2], [0, 0.65, 0]);
        addBench(vp, 6.2, 3.0, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        // Sample dish
        const dish = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.45, 1.55, 0.14, 32)), pbrMat(vp, 'castIron'));
        dish.position.set(-0.55, 0.07, 0);
        root.add(dish);

        // 36 parent/daughter nuclei on dish
        const nuclei = [];
        const nGeo = vp.track(new THREE.SphereGeometry(0.115, 16, 12));
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 6; c++) {
            const mat = customMat(vp, { color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.45, roughness: 0.25 });
            const m = new THREE.Mesh(nGeo, mat);
            const idx = r * 6 + c;
            m.position.set(-1.35 + c * 0.32, 0.24, -0.80 + r * 0.32);
            root.add(m);
            // Deterministic pseudo-random decay threshold in (0, 1)
            const threshold = ((idx * 17 + 7) % 36) / 36;
            nuclei.push({ mesh: m, mat, threshold });
          }
        }

        // Emitted radiation particles
        const rays = [];
        const rGeo = vp.track(new THREE.SphereGeometry(0.065, 12, 10));
        for (let i = 0; i < 10; i++) {
          const mat = customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.2 });
          const m = new THREE.Mesh(rGeo, mat);
          root.add(m);
          const ang = (i / 10) * Math.PI * 2;
          rays.push({ mesh: m, mat, ang, phase: i * 0.19 });
        }

        // Geiger counter gauge
        const geigerBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.24, 0.65)), pbrMat(vp, 'darkSteel'));
        geigerBase.position.set(1.75, 0.12, 0);
        const geiger = addDialGauge(vp, root, 1.75, 0.65, 0.05, 0.42, -0.25);

        root.add(geigerBase);
        return { root, nuclei, rays, geiger };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const izotop = st.izotop || 'c14';
        const bozunma = st.bozunma || 'beta';
        const halfLife = clamp(Number(st.yariOmur ?? 3.0), 1.5, 10.0);
        const t = Number(st.t || 0);

        const parentColMap = { c14: 0xef4444, i131: 0xa855f7, co60: 0x3b82f6, ozel: 0xf59e0b };
        const parentCol = parentColMap[izotop] || 0xef4444;
        const daughterCol = 0x64748b;

        const remFrac = Math.pow(0.5, t / halfLife);
        ctx.nuclei.forEach((n) => {
          const alive = n.threshold < remFrac;
          n.mat.color.setHex(alive ? parentCol : daughterCol);
          n.mat.emissive.setHex(alive ? parentCol : 0x1e293b);
          n.mat.emissiveIntensity = alive ? 0.55 : 0.05;
        });

        const radCol = bozunma === 'alfa' ? 0xf97316 : bozunma === 'gama' ? 0xfacc15 : 0x38bdf8;
        const radScale = bozunma === 'alfa' ? 1.55 : bozunma === 'gama' ? 0.85 : 1.05;
        ctx.rays.forEach((r) => {
          const u = (r.phase + t * 0.85) % 1;
          r.mesh.visible = remFrac > 0.03;
          r.mesh.scale.setScalar(radScale);
          r.mat.color.setHex(radCol);
          r.mat.emissive.setHex(radCol);
          r.mesh.position.set(
            -0.55 + Math.cos(r.ang) * u * 2.1,
            0.35 + u * 1.65,
            Math.sin(r.ang) * u * 1.4
          );
        });

        ctx.geiger.needle.rotation.z = lerp(1.15, -1.15, clamp(remFrac, 0, 1));
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // GROUP D: 5 SON 2B-ONLY DENEY İÇİN ÖZEL 3B DÜZENEKLER (%100 3B KAPSAMA)
  // ═══════════════════════════════════════════════════════════════════════════

  // 22. FİZ.10.3.1: Basit Devre ve Su Tesisatı Analojisi (Yan Yana 3B Hidrolik & Elektrik Devresi)
  if (code === 'FİZ.10.3.1') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.2, 6.8], [0, 1.05, 0]);
        addBench(vp, 7.6, 3.0, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        // Two angled dark slate apparatus boards (Left: Hydraulic Loop, Right: Electric Loop)
        for (const bx of [-1.85, 1.85]) {
          const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.25, 0.14, 2.25)), pbrMat(vp, 'castIron'));
          board.position.set(bx, 0.07, 0);
          addContactAO(vp, root, bx, 0.004, 0, 3.4, 2.4);
          root.add(board);
        }

        const buildLoopPipe = (cx, rPipe, mat, yMid = 0.72) => {
          const hw = 1.12;
          const hd = 0.68;
          const segs = [
            [[cx - hw, yMid, -hd], [cx + hw, yMid, -hd]],
            [[cx + hw, yMid, -hd], [cx + hw, yMid, hd]],
            [[cx + hw, yMid, hd], [cx - hw, yMid, hd]],
            [[cx - hw, yMid, hd], [cx - hw, yMid, -hd]]
          ];
          const g = new THREE.Group();
          const cylGeo = vp.track(new THREE.CylinderGeometry(rPipe, rPipe, 1, 16));
          const elbowGeo = vp.track(new THREE.SphereGeometry(rPipe * 1.12, 14, 12));
          segs.forEach(([a, b]) => {
            const m = new THREE.Mesh(cylGeo, mat);
            orientCylinderSegment(THREE, m, a[0], a[1], a[2], b[0], b[1], b[2], 1);
            g.add(m);
            const e = new THREE.Mesh(elbowGeo, pbrMat(vp, 'brass'));
            e.position.set(a[0], a[1], a[2]);
            g.add(e);
          });
          root.add(g);
          return g;
        };

        // LEFT: Hydraulic glass water pipe loop + brass rotary impeller pump + adjustable throttle valve
        const glassPipeMat = customMat(vp, { color: 0x38bdf8, roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.45 });
        buildLoopPipe(-1.85, 0.105, glassPipeMat, 0.72);
        const pumpBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.32, 0.34, 24)), pbrMat(vp, 'brass'));
        pumpBody.position.set(-2.97, 0.72, 0);
        const pumpRotor = new THREE.Group();
        pumpRotor.position.set(-2.97, 0.91, 0);
        for (let i = 0; i < 4; i++) {
          const blade = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.04, 0.08)), pbrMat(vp, 'darkSteel'));
          blade.rotation.y = (i * Math.PI) / 4;
          pumpRotor.add(blade);
        }
        const valveCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.52, 20)), pbrMat(vp, 'brass'));
        valveCollar.rotation.z = Math.PI / 2;
        valveCollar.position.set(-1.85, 0.72, -0.68);
        const valveWheel = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.22, 0.032, 10, 22)), customMat(vp, { color: 0xdc2626, roughness: 0.35 }));
        valveWheel.rotation.x = Math.PI / 2;
        valveWheel.position.set(-1.85, 1.06, -0.68);
        const hydroGauge = addDialGauge(vp, root, -1.85, 0.95, 0.02, 0.36, -0.35);

        // Water tracer beads circulating around left hydraulic loop
        const waterBeads = Array.from({ length: 12 }, (_, i) => {
          const b = new THREE.Mesh(
            vp.track(new THREE.SphereGeometry(0.068, 12, 10)),
            customMat(vp, { color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.75 })
          );
          root.add(b);
          return { mesh: b, u0: i / 12 };
        });

        // RIGHT: Electric copper busbar loop + DC Battery + ceramic Resistor + Ammeter
        buildLoopPipe(1.85, 0.042, pbrMat(vp, 'copper'), 0.72);
        const batBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.22, 0.22, 0.76, 22)), customMat(vp, { color: 0x1e293b, roughness: 0.35, metalness: 0.4 }));
        batBody.rotation.x = Math.PI / 2;
        batBody.position.set(0.73, 0.72, 0);
        const batCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.10, 0.12, 16)), pbrMat(vp, 'brass'));
        batCap.rotation.x = Math.PI / 2;
        batCap.position.set(0.73, 0.72, -0.42);
        const batBand = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.225, 0.225, 0.18, 22)), customMat(vp, { color: 0xd97706, roughness: 0.32 }));
        batBand.rotation.x = Math.PI / 2;
        batBand.position.set(0.73, 0.72, -0.24);

        const resBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.16, 0.72, 20)), pbrMat(vp, 'ceramic', 0xd6b88e));
        resBody.rotation.z = Math.PI / 2;
        resBody.position.set(1.85, 0.72, -0.68);
        const elecGauge = addDialGauge(vp, root, 1.85, 0.95, 0.02, 0.36, -0.35);

        const chargeBeads = Array.from({ length: 12 }, (_, i) => {
          const b = new THREE.Mesh(
            vp.track(new THREE.SphereGeometry(0.062, 12, 10)),
            customMat(vp, { color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.85 })
          );
          root.add(b);
          return { mesh: b, u0: i / 12 };
        });

        root.add(pumpBody, pumpRotor, valveCollar, valveWheel, batBody, batCap, batBand, resBody);
        return { root, pumpRotor, valveCollar, valveWheel, resBody, hydroGauge, elecGauge, waterBeads, chargeBeads };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const drive = clamp(Number(st.drive ?? 6), 0, 12);
        const res = clamp(Number(st.resistance ?? 4), 2, 12);
        const flow = drive / res;
        const ph = Number(st.phase ?? 0);

        ctx.pumpRotor.rotation.y = ph * 2.2;
        const pinch = lerp(1.15, 0.55, (res - 2) / 10);
        ctx.valveCollar.scale.set(pinch, 1, pinch);
        ctx.valveWheel.rotation.z = (res - 2) * 0.45;
        ctx.resBody.scale.set(lerp(0.85, 1.45, (res - 2) / 10), 1, lerp(0.85, 1.45, (res - 2) / 10));

        const gaugeAng = lerp(1.15, -1.15, clamp(flow / 3.0, 0, 1));
        ctx.hydroGauge.needle.rotation.z = gaugeAng;
        ctx.elecGauge.needle.rotation.z = gaugeAng;

        const pointOnLoop = (cx, u) => {
          const hw = 1.12;
          const hd = 0.68;
          const p = ((u % 1) + 1) % 1;
          if (p < 0.25) return [lerp(cx - hw, cx + hw, p * 4), 0.72, -hd];
          if (p < 0.50) return [cx + hw, 0.72, lerp(-hd, hd, (p - 0.25) * 4)];
          if (p < 0.75) return [lerp(cx + hw, cx - hw, (p - 0.50) * 4), 0.72, hd];
          return [cx - hw, 0.72, lerp(hd, -hd, (p - 0.75) * 4)];
        };
        ctx.waterBeads.forEach((b) => {
          const [x, y, z] = pointOnLoop(-1.85, b.u0 + ph * 0.12);
          b.mesh.position.set(x, y, z);
        });
        ctx.chargeBeads.forEach((b) => {
          const [x, y, z] = pointOnLoop(1.85, b.u0 + ph * 0.12);
          b.mesh.position.set(x, y, z);
        });
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 23. FİZ.10.3.5: Üreteçleri Seri ve Paralel Bağlama (3B Çift Pil + Yük Direnci + Ampermetre)
  if (code === 'FİZ.10.3.5') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.3, 6.2], [0, 0.9, 0]);
        addBench(vp, 6.8, 3.0, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.8, 0.14, 2.35)), pbrMat(vp, 'castIron'));
        board.position.y = 0.07;
        addContactAO(vp, root, 0, 0.004, 0, 6.0, 2.5);
        root.add(board);

        const makeCell = () => {
          const g = new THREE.Group();
          const body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.24, 0.82, 24)), customMat(vp, { color: 0x1e293b, roughness: 0.35, metalness: 0.42 }));
          body.rotation.x = Math.PI / 2;
          const posBand = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.245, 0.245, 0.20, 24)), customMat(vp, { color: 0xdc2626, roughness: 0.35 }));
          posBand.rotation.x = Math.PI / 2;
          posBand.position.z = -0.26;
          const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.10, 0.12, 18)), pbrMat(vp, 'brass'));
          cap.rotation.x = Math.PI / 2;
          cap.position.z = -0.45;
          const negEnd = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 22)), pbrMat(vp, 'steel'));
          negEnd.rotation.x = Math.PI / 2;
          negEnd.position.z = 0.42;
          g.add(body, posBand, cap, negEnd);
          return g;
        };

        const cell1 = makeCell();
        const cell2 = makeCell();
        const copperMat = pbrMat(vp, 'copper');
        const wireGeo = vp.track(new THREE.CylinderGeometry(0.042, 0.042, 1, 12));
        const addRail = (a, b, parent = root) => {
          const m = new THREE.Mesh(wireGeo, copperMat);
          orientCylinderSegment(THREE, m, a[0], a[1], a[2], b[0], b[1], b[2], 1);
          parent.add(m);
          return m;
        };

        // Main outer rectangular copper busbars
        addRail([-2.15, 0.46, -0.88], [2.15, 0.46, -0.88]);
        addRail([2.15, 0.46, -0.88], [2.15, 0.46, 0.88]);
        addRail([2.15, 0.46, 0.88], [-2.15, 0.46, 0.88]);
        addRail([-2.15, 0.46, 0.88], [-2.15, 0.46, -0.88]);
        const parallelRail = addRail([-0.85, 0.46, 0.88], [-0.85, 0.46, -0.88]);

        // Load resistor + glowing power indicator bulb on right
        const resistor = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.85, 22)), pbrMat(vp, 'ceramic', 0xd6b88e));
        resistor.rotation.z = Math.PI / 2;
        resistor.position.set(0.95, 0.46, -0.88);
        const lampGlowMat = customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.8, transparent: true, opacity: 0.88 });
        const lamp = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.28, 22, 18)), lampGlowMat);
        lamp.position.set(2.15, 0.72, 0);
        const ammeter = addDialGauge(vp, root, 0.95, 0.85, 0.18, 0.44, -0.35);

        const beads = Array.from({ length: 14 }, (_, i) => {
          const m = new THREE.Mesh(
            vp.track(new THREE.SphereGeometry(0.065, 12, 10)),
            customMat(vp, { color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.9 })
          );
          root.add(m);
          return { mesh: m, u0: i / 14 };
        });

        root.add(cell1, cell2, resistor, lamp);
        return { root, cell1, cell2, parallelRail, lampGlowMat, ammeter, beads };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const conn = st.connection || 'series';
        const R = clamp(Number(st.R ?? 6), 2, 20);
        const ph = Number(st.phase ?? 0);

        const isPar = conn === 'parallel';
        const isOpp = conn === 'seriesOpposed';
        const V = isOpp ? 0 : isPar ? 1.5 : 3.0;
        const I = V / R;

        ctx.parallelRail.visible = isPar;
        if (isPar) {
          ctx.cell1.position.set(-2.15, 0.56, 0);
          ctx.cell1.rotation.y = 0;
          ctx.cell2.position.set(-0.85, 0.56, 0);
          ctx.cell2.rotation.y = 0;
        } else {
          ctx.cell1.position.set(-2.15, 0.56, -0.44);
          ctx.cell1.rotation.y = 0;
          ctx.cell2.position.set(-2.15, 0.56, 0.44);
          ctx.cell2.rotation.y = isOpp ? Math.PI : 0;
        }

        ctx.ammeter.needle.rotation.z = lerp(1.15, -1.15, clamp(I / 1.5, 0, 1));
        ctx.lampGlowMat.emissiveIntensity = clamp(I * 1.4, 0.05, 1.8);

        ctx.beads.forEach((b) => {
          b.mesh.visible = I > 0.01;
          const p = ((b.u0 + ph * 0.25) % 1 + 1) % 1;
          let x, z;
          if (p < 0.30) { x = lerp(-2.15, 2.15, p / 0.30); z = -0.88; }
          else if (p < 0.50) { x = 2.15; z = lerp(-0.88, 0.88, (p - 0.30) / 0.20); }
          else if (p < 0.80) { x = lerp(2.15, -2.15, (p - 0.50) / 0.30); z = 0.88; }
          else { x = -2.15; z = lerp(0.88, -0.88, (p - 0.80) / 0.20); }
          b.mesh.position.set(x, 0.46, z);
        });
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 24. FİZ.10.4.4-ortam: Ses ve Işık Farklı Ortamlarda (3B Çift 10m Yayılma Tüneli + Canlı Dalga Cepheleri)
  if (code === 'FİZ.10.4.4-ortam') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.4, 2.9, 6.4], [0, 0.9, 0]);
        addBench(vp, 7.6, 3.0, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        const makeLane = (zPos) => {
          const g = new THREE.Group();
          g.position.set(0, 0.85, zPos);
          // Emitter housing (left)
          const emitter = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.55, 0.72, 0.72)), pbrMat(vp, 'castIron'));
          emitter.position.x = -2.85;
          const emitterNozzle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.26, 0.22, 20)), pbrMat(vp, 'brass'));
          emitterNozzle.rotation.z = Math.PI / 2;
          emitterNozzle.position.x = -2.48;
          // Receiver housing (right) + live status LED
          const receiver = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.55, 0.72, 0.72)), pbrMat(vp, 'castIron'));
          receiver.position.x = 2.85;
          const ledMat = customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.9 });
          const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.13, 16, 12)), ledMat);
          led.position.set(2.85, 0.46, 0);

          // Medium tunnel tube
          const tubeMat = customMat(vp, { color: 0x38bdf8, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.30, depthWrite: false });
          const tube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.32, 4.95, 24)), tubeMat);
          tube.rotation.z = Math.PI / 2;
          tube.renderOrder = 2;

          // Support cradles grounding the tunnel onto the studio bench
          for (const sx of [-1.8, 0, 1.8]) {
            const stand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 0.56, 0.55)), pbrMat(vp, 'darkSteel'));
            stand.position.set(sx, -0.57, 0);
            g.add(stand);
          }

          // Sound rings + Light pulse beam
          const ringMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.85 });
          const rings = [0, 1, 2].map(() => {
            const r = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.24, 0.028, 10, 24)), ringMat);
            r.rotation.y = Math.PI / 2;
            g.add(r);
            return r;
          });
          const beamMat = customMat(vp, { color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.1 });
          const beam = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.055, 1, 12)), beamMat);
          const photon = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.12, 14, 12)), beamMat);

          g.add(emitter, emitterNozzle, receiver, led, tube, beam, photon);
          root.add(g);
          return { g, tubeMat, ledMat, rings, ringMat, beam, photon };
        };

        const laneA = makeLane(-0.72);
        const laneB = makeLane(0.72);
        return { root, laneA, laneB };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const isLight = st.signal === 'light';
        const simT = clamp(Number(st.simT ?? 0), 0, 5);
        const speedMap = {
          sound: { air: 343, water: 1480, glass: 5640, vacuum: 0 },
          light: { air: 299702547, water: 224900000, glass: 203387000, vacuum: 299792458 }
        };
        const medColors = {
          vacuum: { col: 0x1e1b4b, op: 0.55 },
          air: { col: 0xcbd5e1, op: 0.22 },
          water: { col: 0x0ea5e9, op: 0.42 },
          glass: { col: 0x67e8f9, op: 0.52 }
        };
        const mA = st.mediumA || 'air';
        const mB = st.mediumB || 'water';
        const spA = speedMap[isLight ? 'light' : 'sound'][mA] ?? 0;
        const spB = speedMap[isLight ? 'light' : 'sound'][mB] ?? 0;
        const slowest = Math.min(spA || Infinity, spB || Infinity);
        const maxDur = Number.isFinite(slowest) && slowest > 0 ? 10 / slowest : 1;
        const realT = (simT / 5) * maxDur * 1.15;

        const updateLane = (lane, medKey, speed, accentHex) => {
          const mc = medColors[medKey] || medColors.air;
          lane.tubeMat.color.setHex(mc.col);
          lane.tubeMat.opacity = mc.op;
          const frac = speed > 0 ? clamp((speed * realT) / 10, 0, 1) : 0;
          const hit = speed > 0 && frac >= 0.99;
          const xFront = lerp(-2.45, 2.45, frac);

          if (!speed) {
            lane.ledMat.color.setHex(0xef4444);
            lane.ledMat.emissive.setHex(0xdc2626);
          } else if (hit) {
            lane.ledMat.color.setHex(0x10b981);
            lane.ledMat.emissive.setHex(0x059669);
          } else {
            lane.ledMat.color.setHex(0xf59e0b);
            lane.ledMat.emissive.setHex(0xd97706);
          }

          const active = speed > 0 && simT > 0.01;
          lane.beam.visible = isLight && active;
          lane.photon.visible = isLight && active;
          lane.ringMat.color.setHex(accentHex);
          lane.ringMat.emissive.setHex(accentHex);
          lane.rings.forEach((r, idx) => {
            const rx = xFront - idx * 0.38;
            r.visible = !isLight && active && rx >= -2.42;
            r.position.set(rx, 0, 0);
          });
          if (isLight && active) {
            orientCylinderSegment(vp.THREE, lane.beam, -2.45, 0, 0, xFront, 0, 0, 1);
            lane.photon.position.set(xFront, 0, 0);
          }
        };
        updateLane(ctx.laneA, mA, spA, 0x38bdf8);
        updateLane(ctx.laneB, mB, spB, 0xf97316);
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 25. FİZ.11.2.7: Elektromıknatısların Kullanım Alanları (3B Hurda Vinci & Elektromekanik Röle)
  if (code === 'FİZ.11.2.7') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.4, 2.6, 5.8], [0, 1.3, 0]);
        addBench(vp, 7.0, 3.0, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        // MODE A: Industrial Scrap Electromagnet Crane
        const craneGrp = new THREE.Group();
        const craneMat = customMat(vp, { color: 0xeab308, roughness: 0.34, metalness: 0.38 });
        const mastFoot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.16, 1.15)), pbrMat(vp, 'castIron'));
        mastFoot.position.set(-2.1, 0.08, 0);
        const mast = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 3.15, 0.28)), craneMat);
        mast.position.set(-2.1, 1.72, 0);
        const boom = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.85, 0.24, 0.28)), craneMat);
        boom.position.set(-0.32, 3.22, 0);
        const trolley = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.68, 0.22, 0.38)), pbrMat(vp, 'darkSteel'));
        trolley.position.set(0.45, 3.04, 0);

        const cordL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 1, 10)), makeCordMat(vp, 0x1e293b));
        const cordR = cordL.clone();

        const magGrp = new THREE.Group();
        const core = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.32, 0.65, 22)), pbrMat(vp, 'darkSteel'));
        const coil = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.42, 0.42, 0.44, 24)), pbrMat(vp, 'copper'));
        const shoe = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.76, 0.78, 0.16, 26)), pbrMat(vp, 'castIron'));
        shoe.position.y = -0.36;
        const fieldRing = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.88, 0.032, 10, 36)),
          customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.0, transparent: true, opacity: 0.75 })
        );
        fieldRing.rotation.x = Math.PI / 2;
        fieldRing.position.y = -0.34;
        magGrp.add(core, coil, shoe, fieldRing);

        const scrapTray = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.6, 0.12, 1.5)), pbrMat(vp, 'darkSteel'));
        scrapTray.position.set(0.45, 0.06, 0);
        const ironLoad = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.24, 0.75)), pbrMat(vp, 'steel', 0x475569));
        ironLoad.castShadow = true;
        craneGrp.add(mastFoot, mast, boom, trolley, cordL, cordR, magGrp, scrapTray, ironLoad);

        // MODE B: Electromechanical Relay switching a 3D glowing lamp
        const relayGrp = new THREE.Group();
        const rBoard = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.14, 2.2)), pbrMat(vp, 'castIron'));
        rBoard.position.y = 0.07;
        const rCore = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.24, 1.25, 20)), pbrMat(vp, 'darkSteel'));
        rCore.position.set(-1.15, 0.78, 0);
        const rCoil = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.38, 0.38, 0.85, 24)), pbrMat(vp, 'copper'));
        rCoil.position.set(-1.15, 0.75, 0);
        const pivotPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.10, 1.65, 16)), pbrMat(vp, 'brass'));
        pivotPost.position.set(-2.15, 0.90, 0);
        const armPivot = new THREE.Group();
        armPivot.position.set(-2.15, 1.68, 0);
        const armBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.55, 0.11, 0.22)), pbrMat(vp, 'steel', 0x64748b));
        armBar.position.set(1.25, 0, 0);
        armPivot.add(armBar);
        const contactPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.12, 1.48, 16)), pbrMat(vp, 'brass'));
        contactPost.position.set(0.35, 0.82, 0);
        const bulbSocket = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.26, 0.30, 0.35, 20)), pbrMat(vp, 'brass'));
        bulbSocket.position.set(1.85, 0.32, 0);
        const bulbMat = customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.05, transparent: true, opacity: 0.88 });
        const bulbGlass = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.42, 24, 18)), bulbMat);
        bulbGlass.position.set(1.85, 0.88, 0);
        relayGrp.add(rBoard, rCore, rCoil, pivotPost, armPivot, contactPost, bulbSocket, bulbGlass);

        root.add(craneGrp, relayGrp);
        return { root, craneGrp, relayGrp, cordL, cordR, magGrp, fieldRing, ironLoad, armPivot, bulbMat };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const isCrane = (st.device || 'crane') === 'crane';
        const active = Number(st.powered) === 1;
        ctx.craneGrp.visible = isCrane;
        ctx.relayGrp.visible = !isCrane;

        if (isCrane) {
          const magY = active ? 1.85 : 0.92;
          ctx.magGrp.position.set(0.45, magY, 0);
          ctx.fieldRing.visible = active;
          orientCylinderSegment(vp.THREE, ctx.cordL, 0.26, 3.04, 0, 0.26, magY + 0.32, 0, 1);
          orientCylinderSegment(vp.THREE, ctx.cordR, 0.64, 3.04, 0, 0.64, magY + 0.32, 0, 1);
          ctx.ironLoad.position.set(0.45, active ? magY - 0.56 : 0.24, 0);
          ctx.ironLoad.rotation.z = active ? 0 : -0.06;
        } else {
          ctx.armPivot.rotation.z = active ? -0.06 : 0.22;
          ctx.bulbMat.emissiveIntensity = active ? 1.65 : 0.06;
        }
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  // 26. FİZ.11.3.8: Prizmalarda Işın Yolu ve Renk Ayrışması (3B Optik Tezgâh + Üçgen Cam Prizmalar + Tayf)
  if (code === 'FİZ.11.3.8') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.4, 2.8, 6.4], [0.2, 1.15, 0]);
        addBench(vp, 7.6, 3.0, 0);
        const root = new THREE.Group();
        getRootParent(vp).add(root);

        // Optical bench rail
        const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.8, 0.10, 0.42)), pbrMat(vp, 'darkSteel'));
        rail.position.y = 0.05;
        root.add(rail);

        // Pivoting laser / white-light lantern on left
        const srcPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.06, 1.15, 16)), pbrMat(vp, 'darkSteel'));
        srcPost.position.set(-2.9, 0.62, 0);
        const lantern = new THREE.Group();
        lantern.position.set(-2.9, 1.25, 0);
        const body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.18, 0.72, 20)), pbrMat(vp, 'castIron'));
        body.rotation.z = Math.PI / 2;
        const lensCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 18)), pbrMat(vp, 'brass'));
        lensCap.rotation.z = Math.PI / 2;
        lensCap.position.x = 0.38;
        lantern.add(body, lensCap);

        // Precision triangular crystal glass prisms on brass rotary turntables
        const makePrism = (xPos) => {
          const g = new THREE.Group();
          const ped = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.42, 0.48, 0.12, 24)), pbrMat(vp, 'brass'));
          ped.position.y = 0.14;
          const stem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.10, 0.48, 16)), pbrMat(vp, 'darkSteel'));
          stem.position.y = 0.42;
          const tri = new THREE.Mesh(
            vp.track(new THREE.CylinderGeometry(0.68, 0.68, 1.05, 3)),
            customMat(vp, { color: 0xbae6fd, roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.44, depthWrite: false })
          );
          // Orient triangular cross-section in the XY refraction plane (apex +Y, depth along Z) so horizontal rays refract downward toward base
          tri.position.y = 1.18;
          tri.rotation.set(-Math.PI / 2, 0, 0);
          tri.renderOrder = 2;
          // Crisp wireframe edges on glass prism
          const edges = new THREE.LineSegments(
            vp.track(new THREE.EdgesGeometry(tri.geometry)),
            vp.track(new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 }))
          );
          edges.position.copy(tri.position);
          edges.rotation.copy(tri.rotation);
          g.add(ped, stem, tri, edges);
          g.position.x = xPos;
          root.add(g);
          return { g, tri, edges };
        };

        const prism1 = makePrism(-0.65);
        const prism2 = makePrism(0.95);

        // White projection screen on right
        const scrBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.45, 0.10, 1.45)), pbrMat(vp, 'castIron'));
        scrBase.position.set(2.85, 0.10, 0);
        const scrPanel = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 2.05, 1.55)), customMat(vp, { color: 0xf8fafc, roughness: 0.65 }));
        scrPanel.position.set(2.85, 1.15, 0);

        // Incident white/monochromatic beam + 7 spectral dispersion rays + recombined exit beam
        const rayGeo = vp.track(new THREE.CylinderGeometry(0.024, 0.024, 1, 10));
        const inRayMat = customMat(vp, { color: 0xfef9c3, emissive: 0xfacc15, emissiveIntensity: 1.0 });
        const inRay = new THREE.Mesh(rayGeo, inRayMat);
        const midRay = new THREE.Mesh(rayGeo, inRayMat);
        const recombRayMat = customMat(vp, { color: 0xf8fafc, emissive: 0xfef08a, emissiveIntensity: 1.1 });
        const recombRay = new THREE.Mesh(rayGeo, recombRayMat);

        const specColors = [0xef4444, 0xf97316, 0xeab308, 0x22c55e, 0x06b6d4, 0x3b82f6, 0x8b5cf6];
        const specRays = specColors.map((hex) => {
          const mat = customMat(vp, { color: hex, emissive: hex, emissiveIntensity: 1.1 });
          const m = new THREE.Mesh(rayGeo, mat);
          root.add(m);
          return m;
        });

        root.add(srcPost, lantern, scrBase, scrPanel, inRay, midRay, recombRay);
        return { root, lantern, prism1, prism2, inRay, inRayMat, midRay, recombRay, specRays };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.root) return;
        const st = state || {};
        const isDisp = st.activeScreen === 'dispersion';
        const layout = st.layout || 'opposed';
        const recombine = Number(st.recombine) === 1;
        const showSecond = isDisp ? recombine : layout !== 'single';
        const angDeg = isDisp ? clamp((Number(st.theta1 ?? 58) - 55) * 0.5, -15, 15) : clamp(Number(st.angle ?? 0), -18, 18);
        const nVal = isDisp
          ? (st.material === 'diamond' ? 1.85 : st.material === 'crown' ? 1.52 : 1.65)
          : clamp(Number(st.n ?? 1.35), 1.15, 1.75);

        ctx.lantern.rotation.z = deg2rad(angDeg);
        ctx.prism2.g.visible = showSecond;
        const invertSecond = isDisp ? true : layout === 'opposed';
        // Euler XYZ: rotation.x = -PI/2 puts apex at +Y (upright); +PI/2 flips apex to -Y (inverted)
        ctx.prism2.tri.rotation.set(invertSecond ? Math.PI / 2 : -Math.PI / 2, 0, 0);
        ctx.prism2.tri.position.y = invertSecond ? 1.36 : 1.18;
        ctx.prism2.edges.rotation.copy(ctx.prism2.tri.rotation);
        ctx.prism2.edges.position.copy(ctx.prism2.tri.position);

        const y0 = 1.25;
        const yHit1 = clamp(y0 + Math.tan(deg2rad(angDeg)) * 2.1, 0.72, 1.78);
        ctx.inRayMat.color.setHex(isDisp ? 0xf8fafc : 0x10b981);
        ctx.inRayMat.emissive.setHex(isDisp ? 0xfef08a : 0x059669);
        orientCylinderSegment(vp.THREE, ctx.inRay, -2.52, y0, 0, -0.95, yHit1, 0, 1);

        const dev = (nVal - 1.0) * 0.52;
        const yExit1 = clamp(yHit1 - dev * 0.55, 0.55, 1.75);
        orientCylinderSegment(vp.THREE, ctx.midRay, -0.95, yHit1, 0, -0.35, yExit1, 0, 1);

        const yMidRecomb = clamp(yExit1 - dev * 0.65, 0.42, 1.88);
        if (ctx.recombRay) {
          ctx.recombRay.visible = isDisp && showSecond;
          if (ctx.recombRay.visible) {
            orientCylinderSegment(vp.THREE, ctx.recombRay, 1.18, yMidRecomb, 0, 2.80, yMidRecomb, 0, 1);
          }
        }

        ctx.specRays.forEach((ray, i) => {
          if (isDisp) {
            ray.visible = true;
            const spread = (i - 3) * (nVal - 1.2) * 0.14;
            const endX = showSecond ? 0.95 : 2.80;
            const endY = clamp(yExit1 - dev * 0.65 - spread * (showSecond ? 0.65 : 1.25), 0.30, 2.05);
            orientCylinderSegment(vp.THREE, ray, -0.35, yExit1, 0, endX, endY, 0, 1);
          } else {
            ray.visible = i === 3;
            if (i === 3) {
              const targetX = 2.80;
              const targetY = clamp(showSecond && invertSecond ? yHit1 : yExit1 - dev * 0.95, 0.35, 2.05);
              orientCylinderSegment(vp.THREE, ray, -0.35, yExit1, 0, targetX, targetY, 0, 1);
            }
          }
        });
      },
      render3D(vp, ctx, state, dt) { return this.update3D(vp, ctx, state, dt); }
    };
  }

  return null;
}
