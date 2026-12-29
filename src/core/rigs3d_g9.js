import { drivingCircuit, cableCabin } from './transport_models.js';
/**
 * Bespoke, 100% Content-Matched 3D Apparatus Rigs — 9. Sınıf (19 non-native codes)
 */
import { CONST, liquidHeating, solveWaterPhase, calorimeter, fmt } from './math.js';
import { drawRichCtxText } from './canvas2d.js';
import { barometerTube } from '../sims/grade9/fluids.js';
import { HEAT_SAMPLES, sampleTemperature, TEMPERATURE_SCALES } from '../sims/grade9/extra_tymm.js';
import {
  clamp, lerp, deg2rad, pbrMat, customMat, makeCordMat, addBench,
  makeWheel3D, addBeakerWithFluid, addContactAO,
  addRetortStand, addOpticalPost, orientCylinderSegment,
  addDialGauge, addCalibratedMass, addLabPowerSupply, addJumperCable,
  addOpticalLantern, addBindingPostPair, makeDragKnob, addInstrumentDisplay, makeTrail3D,
  makeStandardCar3D, makeHelixSpring
} from './rigs3d_helpers.js';
import { addCornerBolts, createKnurledThumbscrew } from './machine_pbr.js';

/** Machined anodized aluminum & steel optical/dynamics track rail with ruler scale and end-stops */
function makeTrackRail(vp, root, len = 6.8, width = 0.96, yBot = 0) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len, 0.08, width)), pbrMat(vp, 'castIron'));
  base.position.y = 0.04;
  base.castShadow = true;
  base.receiveShadow = true;
  grp.add(base);

  const railGeo = vp.track(new THREE.BoxGeometry(len - 0.08, 0.035, 0.07));
  const railMat = pbrMat(vp, 'steel');
  [-width * 0.32, width * 0.32].forEach((rz) => {
    const r = new THREE.Mesh(railGeo, railMat);
    r.position.set(0, 0.095, rz);
    r.castShadow = true;
    grp.add(r);
  });

  const ruler = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(len - 0.24, 0.14)), pbrMat(vp, 'ruler'));
  ruler.rotation.x = -Math.PI / 2;
  ruler.position.set(0, 0.083, width * 0.41);
  grp.add(ruler);

  const stopGeo = vp.track(new THREE.BoxGeometry(0.10, 0.18, width * 0.94));
  const bumpGeo = vp.track(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 12));
  bumpGeo.rotateZ(Math.PI / 2);
  [-1, 1].forEach((dir) => {
    const stop = new THREE.Mesh(stopGeo, pbrMat(vp, 'darkSteel'));
    stop.position.set(dir * (len * 0.5 - 0.05), 0.13, 0);
    stop.castShadow = true;
    const bump = new THREE.Mesh(bumpGeo, pbrMat(vp, 'brass'));
    bump.position.set(dir * (len * 0.5 - 0.12), 0.15, 0);
    grp.add(stop, bump);
  });

  addContactAO(vp, grp, 0, 0.004, 0, len * 1.04, width * 1.25);
  grp.position.y = yBot;
  root.add(grp);
  return grp;
}

/** Precision wheeled laboratory dynamics cart with 4 spoked wheels, machined chassis & brass bumpers */
function makeLabCart(vp, bodyHex = 0x2563eb, len = 1.05, h = 0.26, d = 0.62, wheelR = 0.13) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const bodyMat = customMat(vp, { color: bodyHex, roughness: 0.28, metalness: 0.36 });

  const chassis = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len, h * 0.45, d)), pbrMat(vp, 'darkSteel'));
  chassis.position.y = wheelR + h * 0.18;
  chassis.castShadow = true;

  const upperBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len * 0.88, h * 0.68, d * 0.86)), bodyMat);
  upperBody.position.y = wheelR + h * 0.58;
  upperBody.castShadow = true;
  upperBody.receiveShadow = true;

  const deck = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len * 0.72, 0.035, d * 0.72)), pbrMat(vp, 'steel'));
  deck.position.y = wheelR + h * 0.94;

  const bumpGeo = vp.track(new THREE.CylinderGeometry(0.042, 0.042, 0.07, 14));
  bumpGeo.rotateZ(Math.PI / 2);
  [-1, 1].forEach((dir) => {
    const b = new THREE.Mesh(bumpGeo, pbrMat(vp, 'brass'));
    b.position.set(dir * (len * 0.5 + 0.03), wheelR + h * 0.22, 0);
    grp.add(b);
  });

  const wheels = [];
  const wx = len * 0.32;
  const wz = d * 0.5 + 0.025;
  [-wx, wx].forEach((x) => {
    [-wz, wz].forEach((z) => {
      const w = makeWheel3D(vp, wheelR, 0.07, 0xd4a44c);
      w.position.set(x, wheelR, z);
      grp.add(w);
      wheels.push(w);
    });
  });

  addContactAO(vp, grp, 0, 0.005, 0, len * 1.25, d * 1.35);
  grp.add(chassis, upperBody, deck);
  return { group: grp, bodyMat, wheels, wheelR };
}

/** Graduated laboratory glass thermometer on cast-iron / brass mounting collar */
function makeThermometerStem(vp, root, x, yBot, z, height = 1.65) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const base = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.14, 0.06, 18)), pbrMat(vp, 'castIron'));
  base.position.y = 0.03;
  const bulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.095, 16, 14)), customMat(vp, { color: 0xdc2626, roughness: 0.22 }));
  bulb.position.y = 0.13;
  const scaleBack = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, height, 0.03)), pbrMat(vp, 'ruler'));
  scaleBack.position.set(0, 0.18 + height * 0.5, -0.04);
  const jacket = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.062, 0.062, height, 16)), pbrMat(vp, 'glass'));
  jacket.position.y = 0.18 + height * 0.5;
  const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16)), pbrMat(vp, 'brass'));
  collar.position.y = 0.20;
  const mercury = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 1, 12)), customMat(vp, { color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.25, roughness: 0.2 }));
  mercury.position.y = 0.22;
  grp.add(base, bulb, scaleBack, jacket, collar);
  grp.position.set(x, yBot, z);
  root.add(grp);
  mercury.position.set(x, yBot + 0.5, z);
  root.add(mercury);
  return { group: grp, mercury };
}

export function createGrade9Rig3D(sim) {
  const code = sim?.code || '';

  // ── FİZ.9.1.1: Fizik Biliminin Doğası (0: Güneşten Harekete, 1: Yıldırım & Gök Gürültüsü, 2: Sıcak Hava Balonu) ──
  if (code === 'FİZ.9.1.1') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.4, 3.2, 6.2], [0, 1.35, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // Scene 0: Solar Panel -> Copper Cable -> Electric Motor Turbine (matches 2D Scene 0)
        const g0 = new THREE.Group();
        const mastBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 24)), pbrMat(vp, 'castIron'));
        mastBase.position.set(1.25, 0.06, 0);
        mastBase.castShadow = true;
        addContactAO(vp, g0, 1.25, 0.004, 0, 0.85, 0.85);
        const mast = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.075, 0.12, 1.95, 20)), pbrMat(vp, 'steel'));
        mast.position.set(1.25, 1.05, 0);
        mast.castShadow = true;
        const mastCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.10, 18)), pbrMat(vp, 'brass'));
        mastCollar.position.set(1.25, 1.88, 0);
        const nacelle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 18)), pbrMat(vp, 'darkSteel'));
        nacelle.rotation.x = Math.PI / 2;
        nacelle.position.set(1.25, 2.02, -0.05);
        [-0.08, 0.08].forEach((fz) => {
          const fin = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.32, 0.28, 0.025)), pbrMat(vp, 'steel'));
          fin.position.set(1.25, 2.02, -0.08 + fz);
          g0.add(fin);
        });
        const hub = new THREE.Group();
        hub.position.set(1.25, 2.02, 0.19);
        const noseCone = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.12, 0.22, 18)), pbrMat(vp, 'brass'));
        noseCone.rotation.x = Math.PI / 2;
        noseCone.position.z = 0.09;
        hub.add(noseCone);
        const bladeGeo = vp.track(new THREE.BoxGeometry(0.12, 0.95, 0.028));
        const bladeMat = pbrMat(vp, 'steel', 0xf8fafc);
        for (let i = 0; i < 3; i++) {
          const b = new THREE.Mesh(bladeGeo, bladeMat);
          b.rotation.z = (i * Math.PI * 2) / 3;
          b.position.set(-Math.sin(b.rotation.z) * 0.48, Math.cos(b.rotation.z) * 0.48, 0);
          b.castShadow = true;
          hub.add(b);
        }

        const solarBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.30, 0.10, 20)), pbrMat(vp, 'castIron'));
        solarBase.position.set(-1.35, 0.05, 0);
        const solarPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.07, 0.32, 16)), pbrMat(vp, 'brass'));
        solarPost.position.set(-1.35, 0.24, 0);
        addContactAO(vp, g0, -1.35, 0.004, 0, 1.35, 1.15);
        const solarMount = new THREE.Group();
        solarMount.position.set(-1.35, 0.42, 0);
        solarMount.rotation.z = -0.32;
        const solarFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.66, 0.07, 1.16)), pbrMat(vp, 'darkSteel'));
        const solarMat = customMat(vp, { color: 0x1d4ed8, emissive: 0x2563eb, emissiveIntensity: 0.4, roughness: 0.18, metalness: 0.55 });
        const solar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.56, 0.04, 1.06)), solarMat);
        solar.position.y = 0.025;
        const solarGlass = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.58, 0.015, 1.08)), pbrMat(vp, 'glass'));
        solarGlass.position.y = 0.05;
        solarMount.add(solarFrame, solar, solarGlass);
        [-0.38, 0, 0.38].forEach((gx) => {
          const gridBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.024, 0.015, 1.06)), pbrMat(vp, 'steel'));
          gridBar.position.set(gx, 0.06, 0);
          solarMount.add(gridBar);
        });
        [[-0.78, -0.52], [0.78, -0.52], [-0.78, 0.52], [0.78, 0.52]].forEach(([cx, cz]) => {
          const clampM = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 0.09, 0.08)), pbrMat(vp, 'brass'));
          clampM.position.set(cx, 0.02, cz);
          solarMount.add(clampM);
        });
        addJumperCable(vp, g0, [-0.75, 0.12, 0.18], [1.05, 0.12, 0.18], 0.16, 0xf59e0b);
        g0.add(mastBase, mast, mastCollar, nacelle, hub, solarBase, solarPost, solarMount);
        root.add(g0);

        // Scene 1: Lightning & Thunder Sound Wave Propagation (matches 2D Scene 1!)
        const g1 = new THREE.Group();
        const cloudGrp = new THREE.Group();
        cloudGrp.position.set(-2.0, 2.55, 0);
        const cloudMat = customMat(vp, { color: 0x334155, roughness: 0.85, metalness: 0.05 });
        [[-0.45, 0, 0, 0.42], [0, 0.14, 0, 0.52], [0.48, -0.02, 0, 0.40], [0.15, 0.05, 0.25, 0.36]].forEach(([cx, cy, cz, cr]) => {
          const puff = new THREE.Mesh(vp.track(new THREE.SphereGeometry(cr, 18, 14)), cloudMat);
          puff.position.set(cx, cy, cz);
          cloudGrp.add(puff);
        });
        const boltMat = customMat(vp, { color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 2.2 });
        const boltSeg1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.055, 1.25, 8)), boltMat);
        boltSeg1.position.set(-2.05, 1.78, 0);
        boltSeg1.rotation.z = 0.22;
        const boltSeg2 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.05, 1.25, 8)), boltMat);
        boltSeg2.position.set(-1.95, 0.68, 0);
        boltSeg2.rotation.z = -0.18;
        const boltGrp = new THREE.Group();
        boltGrp.add(boltSeg1, boltSeg2);
        const boltLight = new THREE.PointLight(0xfef08a, 0.75, 4.2);
        boltLight.position.set(-1.8, 1.5, 0.4);

        const soundMat = customMat(vp, { color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9, transparent: true, opacity: 0.78 });
        const soundRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.5, 0.032, 10, 48)), soundMat);
        soundRing.rotation.x = Math.PI / 2;
        soundRing.position.set(-2.0, 0.45, 0);

        const obsGrp = new THREE.Group();
        const obsBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.22, 0.28, 0.10, 18)), pbrMat(vp, 'castIron'));
        obsBase.position.y = 0.05;
        const obsPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.07, 0.78, 14)), pbrMat(vp, 'brass'));
        obsPost.position.y = 0.46;
        const obsCollar = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.15, 0.02, 8, 20)), pbrMat(vp, 'copper'));
        obsCollar.rotation.x = Math.PI / 2;
        obsCollar.position.y = 0.80;
        const obsSensor = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.14, 16, 14)), pbrMat(vp, 'glow', 0x10b981));
        obsSensor.position.y = 0.92;
        addContactAO(vp, obsGrp, 0, 0.004, 0, 0.65, 0.65);
        obsGrp.add(obsBase, obsPost, obsCollar, obsSensor);
        obsGrp.position.set(1.8, 0, 0);
        g1.add(cloudGrp, boltGrp, boltLight, soundRing, obsGrp);
        root.add(g1);

        // Scene 2: Hot Air Balloon + Burner (matches 2D Scene 2!)
        const g2 = new THREE.Group();
        const burnerBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.52, 0.62, 0.14, 24)), pbrMat(vp, 'castIron'));
        burnerBase.position.set(0, 0.07, 0);
        const burner = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.38, 0.22, 20)), pbrMat(vp, 'brass'));
        burner.position.set(0, 0.22, 0);
        addContactAO(vp, g2, 0, 0.004, 0, 1.4, 1.4);
        const flameMat = customMat(vp, { color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 1.0 });
        const flame = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.20, 0.46, 16)), flameMat);
        flame.position.set(0, 0.52, 0);
        const flameLight = new THREE.PointLight(0xf97316, 0.7, 3.6);
        flameLight.position.set(0, 0.72, 0.3);
        const balloonGrp = new THREE.Group();
        const envMat = customMat(vp, { color: 0xdc2626, roughness: 0.38, metalness: 0.08 });
        const env = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.75, 28, 22)), envMat);
        env.scale.set(0.95, 1.25, 0.95);
        env.position.y = 0.92;
        env.castShadow = true;
        const eqBand = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.71, 0.022, 8, 32)), pbrMat(vp, 'brass'));
        eqBand.rotation.x = Math.PI / 2;
        eqBand.position.y = 0.92;
        const crownRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.42, 0.025, 8, 28)), pbrMat(vp, 'brass'));
        crownRing.rotation.x = Math.PI / 2;
        crownRing.position.y = 0.28;
        const basket = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.34, 0.46)), pbrMat(vp, 'walnut'));
        basket.position.y = -0.05;
        const basketRim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.50, 0.05, 0.50)), pbrMat(vp, 'brass'));
        basketRim.position.y = 0.12;
        const ropeGeo = vp.track(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 8));
        const ropeMat = makeCordMat(vp, 0x1e293b);
        [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([rx, rz]) => {
          const r = new THREE.Mesh(ropeGeo, ropeMat);
          r.position.set(rx, 0.24, rz);
          balloonGrp.add(r);
        });
        balloonGrp.add(env, eqBand, crownRing, basket, basketRim);
        g2.add(burnerBase, burner, flame, flameLight, balloonGrp);
        root.add(g2);

        return { root, g0, g1, g2, hub, solarMat, boltGrp, boltMat, boltLight, soundRing, soundMat, obsGrp, flame, flameLight, balloonGrp };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.g0) return;
        const sIdx = clamp(Math.round(Number(st.sceneIdx) || 0), 0, 2);
        const t = Number(st.t || 0);
        ctx.g0.visible = sIdx === 0;
        ctx.g1.visible = sIdx === 1;
        ctx.g2.visible = sIdx === 2;
        if (ctx.boltLight) ctx.boltLight.intensity = sIdx === 1 && (t < 0.38 || t === 0) ? 0.85 : 0;
        if (ctx.flameLight) ctx.flameLight.intensity = sIdx === 2 ? clamp((st.intensity || 75) / 100, 0.25, 1.0) : 0;
        if (sIdx === 0) {
          ctx.hub.rotation.z = -(st.rotorAng || t * 3);
          ctx.solarMat.emissiveIntensity = clamp((st.intensity || 75) / 100, 0.15, 1.2);
        } else if (sIdx === 1) {
          const distKm = clamp(Number(st.distance || 3.0), 1.0, 6.0);
          const obsX = -2 + distKm * (4.4 / 6);
          ctx.obsGrp.position.x = obsX;
          const tSound = distKm * 1000 / CONST.c_sound_air;
          const u = clamp(t / Math.max(0.1, tSound), 0, 1);
          const span = obsX - (-2.0);
          ctx.boltGrp.visible = t < 0.38 || t === 0;
          ctx.boltMat.emissiveIntensity = t < 0.38 ? 2.4 * (1 - t / 0.42) : 0.2;
          const rad = Math.max(0.18, u * span);
          ctx.soundRing.scale.setScalar(rad / 0.5);
          ctx.soundMat.opacity = clamp(0.9 - u * 0.55, 0.25, 0.9);
        } else {
          const pFrac = clamp((st.intensity || 75) / 100, 0.2, 1);
          ctx.flame.scale.setScalar(0.6 + pFrac * 0.8);
          const targetBalloonY = lerp(-1.5, 2.0, clamp((pFrac - 0.25) / 0.75, 0, 1));
          const by = lerp(0.55, 2.35, clamp(((st.balloonY ?? targetBalloonY) + 1.5) / 3.5, 0, 1));
          ctx.balloonGrp.position.set(0, by, 0);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.1.2: Fiziğin Alt Dalları (8 Alt Dal — Her Alt Dala Özgü 3B Düzenek) ──
  if (code === 'FİZ.9.1.2') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.6, 3.1, 5.9], [0, 1.05, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // 0: Mekanik — Asma Köprü + Araç
        const g0 = new THREE.Group();
        const bridgeDeck = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.0, 0.14, 0.92)), pbrMat(vp, 'darkSteel'));
        bridgeDeck.position.set(0, 0.42, 0);
        bridgeDeck.castShadow = true;
        g0.add(bridgeDeck);
        [-1.55, 1.55].forEach((tx) => {
          [-0.44, 0.44].forEach((tz) => {
            const tower = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.075, 1.65, 14)), pbrMat(vp, 'steel'));
            tower.position.set(tx, 0.85, tz);
            tower.castShadow = true;
            g0.add(tower);
          });
          const crossBeam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 0.12, 1.02)), pbrMat(vp, 'brass'));
          crossBeam.position.set(tx, 1.62, 0);
          g0.add(crossBeam);
          addContactAO(vp, g0, tx, 0.004, 0, 0.55, 1.15);
        });
        // Main parabolic suspension cables + grounded vertical hangers on front & back
        [-0.42, 0.42].forEach((cz) => {
          const curvePts = [];
          for (let k = -10; k <= 10; k++) {
            const u = k / 10;
            const px = u * 1.55;
            const py = 0.94 + u * u * 0.68;
            curvePts.push(new THREE.Vector3(px, py, cz));
          }
          const mainCable = new THREE.Mesh(
            vp.track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 28, 0.022, 8, false)),
            pbrMat(vp, 'steel')
          );
          g0.add(mainCable);
          // Anchor backstays from tower tops (y=1.62) to ground anchors (x=±2.45, y=0.06)
          [-1, 1].forEach((dir) => {
            const stayCurve = new THREE.CatmullRomCurve3([
              new THREE.Vector3(dir * 1.55, 1.62, cz),
              new THREE.Vector3(dir * 2.45, 0.08, cz)
            ]);
            const stay = new THREE.Mesh(
              vp.track(new THREE.TubeGeometry(stayCurve, 8, 0.018, 6, false)),
              pbrMat(vp, 'steel')
            );
            g0.add(stay);
          });
        });
        for (let i = -3; i <= 3; i++) {
          const hx = i * 0.44;
          const u = hx / 1.55;
          const cableTop = 0.94 + u * u * 0.68;
          const deckTop = 0.49;
          const cableH = Math.max(0.18, cableTop - deckTop);
          [-0.42, 0.42].forEach((cz) => {
            const hanger = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.014, 0.014, cableH, 8)), pbrMat(vp, 'steel', 0x10b981));
            hanger.position.set(hx, deckTop + cableH * 0.5, cz);
            g0.add(hanger);
          });
        }
        const bridgeCart = makeStandardCar3D(vp, 0x10b981, { length: 0.78, forward: '+x' });
        g0.add(bridgeCart.group);

        // 1: Termodinamik — Vakumlu Termos + Isıl Parçacıklar
        const g1 = new THREE.Group();
        const thermosOuter = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.76, 0.76, 2.05, 28, 1, false)),
          customMat(vp, { color: 0x94a3b8, metalness: 0.55, roughness: 0.25, transparent: true, opacity: 0.36 })
        );
        thermosOuter.position.set(0, 1.05, 0);
        const thermosCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.56, 0.62, 0.28, 24)), pbrMat(vp, 'castIron'));
        thermosCap.position.set(0, 2.18, 0);
        const thermosCoreMat = customMat(vp, { color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.55, roughness: 0.25 });
        const thermosCore = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.54, 0.54, 1.56, 24)), thermosCoreMat);
        thermosCore.position.set(0, 0.88, 0);
        const heatParticles = [];
        for (let i = 0; i < 10; i++) {
          const hp = new THREE.Mesh(
            vp.track(new THREE.SphereGeometry(0.065, 10, 10)),
            customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
          );
          g1.add(hp);
          heatParticles.push(hp);
        }
        addContactAO(vp, g1, 0, 0.004, 0, 1.65, 1.65);
        g1.add(thermosOuter, thermosCap, thermosCore);

        // 2: Elektromanyetizma — Manyetik Tren (Maglev)
        const g2 = new THREE.Group();
        const magTrack = makeTrackRail(vp, g2, 5.2, 0.96, 0.32);
        void magTrack;
        for (let i = -5; i <= 5; i++) {
          const coil = new THREE.Mesh(
            vp.track(new THREE.BoxGeometry(0.28, 0.08, 0.52)),
            customMat(vp, { color: i % 2 === 0 ? 0x3b82f6 : 0x06b6d4, emissive: i % 2 === 0 ? 0x1d4ed8 : 0x0891b2, emissiveIntensity: 0.45 })
          );
          coil.position.set(i * 0.45, 0.36, 0);
          g2.add(coil);
        }
        const magTrain = new THREE.Group();
        const trainBody = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(1.45, 0.36, 0.54)),
          customMat(vp, { color: 0x38bdf8, metalness: 0.45, roughness: 0.22 })
        );
        const trainNose = new THREE.Mesh(
          vp.track(new THREE.ConeGeometry(0.26, 0.48, 16)),
          customMat(vp, { color: 0xe2e8f0, metalness: 0.35, roughness: 0.2 })
        );
        trainNose.rotation.z = -Math.PI / 2;
        trainNose.position.set(0.96, 0, 0);
        const levGlowMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9, transparent: true, opacity: 0.65 });
        const levGlow = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.38, 0.05, 0.44)), levGlowMat);
        levGlow.position.set(0, -0.22, 0);
        magTrain.add(trainBody, trainNose, levGlow);
        g2.add(magTrain);

        // 3: Optik — Fiber Optik Hat + Işık Paketleri
        const g3 = new THREE.Group();
        const fiberPts = [
          new THREE.Vector3(-2.3, 0.95, 0),
          new THREE.Vector3(-1.0, 1.55, 0.35),
          new THREE.Vector3(0.0, 0.85, -0.35),
          new THREE.Vector3(1.1, 1.52, 0.30),
          new THREE.Vector3(2.3, 0.95, 0)
        ];
        const fiberCurve = new THREE.CatmullRomCurve3(fiberPts);
        const fiberTube = new THREE.Mesh(
          vp.track(new THREE.TubeGeometry(fiberCurve, 44, 0.16, 14, false)),
          customMat(vp, { color: 0x06b6d4, transparent: true, opacity: 0.34, roughness: 0.12 })
        );
        const fiberSrc = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.26, 0.26, 0.45, 16)), pbrMat(vp, 'castIron'));
        fiberSrc.rotation.z = Math.PI / 2;
        fiberSrc.position.set(-2.45, 0.95, 0);
        const fiberDst = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.26, 0.26, 0.45, 16)), pbrMat(vp, 'castIron'));
        fiberDst.rotation.z = Math.PI / 2;
        fiberDst.position.set(2.45, 0.95, 0);
        const fiberPulses = [];
        for (let i = 0; i < 6; i++) {
          const pulse = new THREE.Mesh(
            vp.track(new THREE.SphereGeometry(0.10, 12, 12)),
            customMat(vp, { color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 1.2 })
          );
          g3.add(pulse);
          fiberPulses.push(pulse);
        }
        const fiberBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.75, 0.12, 1.42)), pbrMat(vp, 'darkSteel'));
        fiberBase.position.y = 0.06;
        g3.add(fiberBase);
        for (const x of [-2.45, 2.45]) {
          const support = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.23, 0.64, 0.48)), pbrMat(vp, 'steel'));
          support.position.set(x, 0.44, 0);
          const flange = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.20, 0.045, 10, 24)), pbrMat(vp, 'brass'));
          flange.rotation.y = Math.PI / 2;
          flange.position.set(x * 0.92, 0.95, 0);
          g3.add(support, flange);
        }
        g3.add(fiberTube, fiberSrc, fiberDst);

        // 4: Katıhal Fiziği — Işık Diyodu (LED) ve Mikroçip
        const g4 = new THREE.Group();
        const pcb = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.8, 0.14, 1.8)), customMat(vp, { color: 0x065f46, roughness: 0.55 }));
        pcb.position.set(0, 0.08, 0);
        const chip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.18, 0.95)), pbrMat(vp, 'castIron'));
        chip.position.set(-0.7, 0.22, 0);
        const ledDomeMat = customMat(vp, { color: 0x818cf8, emissive: 0x6366f1, emissiveIntensity: 0.85, roughness: 0.15, transparent: true, opacity: 0.88 });
        const ledDome = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.46, 22, 18)), ledDomeMat);
        ledDome.position.set(0.65, 0.82, 0);
        const ledBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.46, 0.48, 0.45, 22)), pbrMat(vp, 'steel'));
        ledBase.position.set(0.65, 0.40, 0);
        g4.add(pcb, chip, ledBase, ledDome);

        // 5: Atom Fiziği — Lazer Işın Kaynağı
        const g5 = new THREE.Group();
        const laserHousing = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.34, 1.55, 20)), pbrMat(vp, 'darkSteel'));
        laserHousing.rotation.z = Math.PI / 2;
        laserHousing.position.set(-1.65, 1.05, 0);
        const laserStand = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.16, 1.02, 14)), pbrMat(vp, 'castIron'));
        laserStand.position.set(-1.65, 0.51, 0);
        const laserBeamMat = customMat(vp, { color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 1.35, transparent: true, opacity: 0.9 });
        const laserBeam = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.055, 3.1, 14)), laserBeamMat);
        laserBeam.rotation.z = Math.PI / 2;
        laserBeam.position.set(0.62, 1.05, 0);
        const laserTarget = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 1.05, 1.05)), pbrMat(vp, 'darkSteel'));
        laserTarget.position.set(2.25, 1.05, 0);
        const screenStand = laserStand.clone();
        screenStand.position.x = 2.25;
        const laserSpot = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.12, 14, 14)), laserBeamMat);
        laserSpot.position.set(2.12, 1.05, 0);
        g5.add(laserHousing, laserStand, laserBeam, laserTarget, screenStand, laserSpot);

        // 6: Nükleer Fizik — Tıbbi Tarama Halkası (PET)
        const g6 = new THREE.Group();
        const petGantry = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.12, 0.24, 16, 40)), pbrMat(vp, 'ceramic'));
        petGantry.position.set(0, 1.24, 0);
        const petDetectorRing = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.86, 0.055, 12, 36)),
          customMat(vp, { color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.8 })
        );
        petDetectorRing.position.set(0, 1.24, 0);
        const petBed = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.75, 0.16, 2.6)), pbrMat(vp, 'steel'));
        petBed.position.set(0, 0.72, 0.35);
        const petCoreMat = customMat(vp, { color: 0xf87171, emissive: 0xef4444, emissiveIntensity: 1.0 });
        const petCore = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.18, 16, 16)), petCoreMat);
        petCore.position.set(0, 1.24, 0);
        const bedSupport = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.53, 0.66, 1.42)), pbrMat(vp, 'darkSteel'));
        bedSupport.position.set(0, 0.33, 0.70);
        g6.add(petGantry, petDetectorRing, petBed, bedSupport, petCore);

        // 7: Yüksek Enerji ve Plazma — Uzay İyon Motoru
        const g7 = new THREE.Group();
        const thrusterBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.58, 0.66, 1.45, 24)), pbrMat(vp, 'darkSteel'));
        thrusterBody.rotation.z = Math.PI / 2;
        thrusterBody.position.set(-1.35, 1.15, 0);
        const thrusterNozzle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.68, 0.48, 0.55, 24, 1, true)), pbrMat(vp, 'brass'));
        thrusterNozzle.rotation.z = Math.PI / 2;
        thrusterNozzle.position.set(-0.42, 1.15, 0);
        const plasmaMat = customMat(vp, { color: 0x38bdf8, emissive: 0xf59e0b, emissiveIntensity: 1.1, transparent: true, opacity: 0.72 });
        const plasmaPlume = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.52, 2.2, 22, 1, true)), plasmaMat);
        plasmaPlume.rotation.z = -Math.PI / 2;
        plasmaPlume.position.set(0.95, 1.15, 0);
        const motorBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.06, 0.10, 1.20)), pbrMat(vp, 'darkSteel'));
        motorBase.position.set(-1.40, 0.06, 0);
        const motorSaddle = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.83, 0.58, 0.55)), pbrMat(vp, 'steel'));
        motorSaddle.position.set(-1.45, 0.40, 0);
        g7.add(thrusterBody, thrusterNozzle, motorBase, motorSaddle, plasmaPlume);

        const groups = [g0, g1, g2, g3, g4, g5, g6, g7];
        groups.forEach((g) => root.add(g));
        const studioLight = new THREE.PointLight(0x38bdf8, 0.65, 5.2);
        studioLight.position.set(0, 2.35, 1.45);
        root.add(studioLight);

        return {
          root, groups, studioLight,
          bridgeDeck, bridgeCart,
          thermosCoreMat, heatParticles,
          magTrain, levGlowMat,
          fiberCurve, fiberPulses,
          ledDome, ledDomeMat,
          laserBeam, laserBeamMat, laserSpot,
          petDetectorRing, petCoreMat,
          plasmaPlume, plasmaMat
        };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.groups) return;
        const b = clamp(Math.round(Number(st.branch) || 0), 0, 7);
        const p = clamp((st.powerPct || 65) / 100, 0.15, 1.0);
        const t = Number(st.t || 0);
        ctx.groups.forEach((g, idx) => { g.visible = idx === b; });
        if (ctx.studioLight) {
          const branchHex = [0x10b981, 0xf97316, 0x38bdf8, 0xfde047, 0x818cf8, 0xc084fc, 0xf87171, 0xf59e0b][b] || 0x38bdf8;
          ctx.studioLight.color.setHex(branchHex);
          ctx.studioLight.intensity = 0.4 + p * 0.65;
        }

        if (b === 0) {
          const sway = Math.sin(t * (2.0 + p * 3.0)) * (0.04 + p * 0.12);
          ctx.bridgeDeck.position.y = 0.42 + sway;
          const uCar = (t * 0.25) % 1;
          const cx = -2.0 + uCar * 4.0;
          ctx.bridgeCart.group.position.set(cx, ctx.bridgeDeck.position.y + ctx.bridgeDeck.geometry.parameters.height / 2, 0);
          ctx.bridgeCart.wheels.forEach((w) => { w.rotation.z = -cx / (ctx.bridgeCart.wheelR || 0.10); });
        } else if (b === 1) {
          ctx.thermosCoreMat.emissiveIntensity = 0.22 + p * 0.95;
          ctx.heatParticles.forEach((hp, i) => {
            const spd = 1.6 + p * 4.0;
            const ang = t * spd + i * 1.3;
            const rad = 0.18 + (i % 3) * 0.11;
            hp.position.set(Math.cos(ang) * rad, 0.35 + ((Math.sin(t * spd * 0.7 + i * 1.9) + 1) * 0.5) * 1.05, Math.sin(ang) * rad);
          });
        } else if (b === 2) {
          const levH = 0.56 + p * 0.28 + Math.sin(t * 5) * 0.03;
          const tx = -1.9 + ((t * (0.9 + p * 2.6)) % 3.8);
          ctx.magTrain.position.set(tx, levH, 0);
          ctx.levGlowMat.emissiveIntensity = 0.4 + p * 1.1;
        } else if (b === 3) {
          ctx.fiberPulses.forEach((pulse, i) => {
            const u = (t * (0.45 + p * 1.1) + i / ctx.fiberPulses.length) % 1;
            pulse.position.copy(ctx.fiberCurve.getPoint(u));
          });
        } else if (b === 4) {
          ctx.ledDomeMat.emissiveIntensity = 0.25 + p * 1.65;
          const s = 0.95 + p * 0.18;
          ctx.ledDome.scale.set(s, s, s);
        } else if (b === 5) {
          ctx.laserBeamMat.emissiveIntensity = 0.45 + p * 1.55;
          const rScale = 0.7 + p * 0.8;
          ctx.laserBeam.scale.set(rScale, 1, rScale);
          ctx.laserSpot.scale.setScalar(0.75 + p * 0.65);
        } else if (b === 6) {
          ctx.petDetectorRing.rotation.z = t * (0.8 + p * 2.2);
          ctx.petCoreMat.emissiveIntensity = 0.35 + p * 1.25;
        } else {
          ctx.plasmaPlume.scale.set(0.7 + p * 0.55, 0.55 + p * 0.95, 0.7 + p * 0.55);
          ctx.plasmaPlume.position.x = -0.15 + (0.55 + p * 0.95) * 1.1;
          ctx.plasmaMat.emissiveIntensity = 0.45 + p * 1.35;
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.1.3: Bilime Yön Verenler (0: Galileo / 1: El-Cezerî / 2: Newton / 3: İbnülheysem / 4: Hâzinî / 5: Einstein) ──
  if (code === 'FİZ.9.1.3') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.6, 3.2, 6.2], [0, 1.1, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // 0: Galileo Ramp + 4 Tuned Brass Bells + Brass Ball + Cast-Iron Pivot Stand
        const g0 = new THREE.Group();
        const fulcrum = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.45, 0.14, 0.96)), pbrMat(vp, 'castIron'));
        fulcrum.position.set(2.2, 0.07, 0);
        addContactAO(vp, g0, 2.2, 0.004, 0, 0.7, 1.2);
        const plankPivot = new THREE.Group();
        plankPivot.position.set(2.2, 0.16, 0);
        const plank = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.6, 0.1, 0.84)), pbrMat(vp, 'walnut'));
        plank.position.set(-2.3, 0, 0);
        plank.castShadow = true;
        plank.receiveShadow = true;
        const rampRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.5, 0.04, 0.05)), pbrMat(vp, 'steel'));
        rampRail.position.set(-2.3, 0.07, -0.36);
        const rampRuler = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(4.4, 0.12)), pbrMat(vp, 'ruler'));
        rampRuler.rotation.x = -Math.PI / 2;
        rampRuler.position.set(-2.3, 0.052, 0.34);
        const ball = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.17, 22, 18)), pbrMat(vp, 'brass'));
        ball.castShadow = true;
        const bellGeo = vp.track(new THREE.ConeGeometry(0.10, 0.18, 14));
        const bellPostGeo = vp.track(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 8));
        const bellMat = pbrMat(vp, 'brass', 0xfbbf24);
        [1 / 16, 4 / 16, 9 / 16, 16 / 16].forEach((u) => {
          const bx = -4.4 + u * 4.2;
          const post = new THREE.Mesh(bellPostGeo, pbrMat(vp, 'steel'));
          post.position.set(bx, 0.22, 0.30);
          const bell = new THREE.Mesh(bellGeo, bellMat);
          bell.position.set(bx, 0.27, 0.25);
          plankPivot.add(post, bell);
        });
        plankPivot.add(plank, rampRail, rampRuler, ball);
        // Telescopic support column + cast-iron foot grounding the elevated left end of Galileo's ramp
        const rampSupportFoot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.10, 0.92)), pbrMat(vp, 'castIron'));
        rampSupportFoot.position.set(-1.55, 0.05, 0);
        const rampSupportCol = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.065, 0.085, 1, 16)), pbrMat(vp, 'darkSteel'));
        rampSupportCol.castShadow = true;
        const rampSupportCap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.08, 0.80)), pbrMat(vp, 'brass'));
        g0.add(fulcrum, plankPivot, rampSupportFoot, rampSupportCol, rampSupportCap);
        root.add(g0);

        // 1: El-Cezeri (1206) Mechanical Water Wheel + Water Trough + Crank-Rod (matches 2D Scientist 1!)
        const g1 = new THREE.Group();
        const troughBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.8, 0.28, 1.45)), pbrMat(vp, 'castIron'));
        troughBase.position.set(0, 0.14, 0);
        const waterBed = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.55, 0.14, 1.22)), customMat(vp, { color: 0x0ea5e9, transparent: true, opacity: 0.78, roughness: 0.15 }));
        waterBed.position.set(0, 0.28, 0);
        const wheelStandL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 1.28, 0.14)), pbrMat(vp, 'walnut'));
        wheelStandL.position.set(0, 0.88, -0.58);
        const wheelStandR = wheelStandL.clone();
        wheelStandR.position.z = 0.58;
        const wheelHub = new THREE.Group();
        wheelHub.position.set(0, 1.22, 0);
        const wheelAxle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.06, 1.32, 14)), pbrMat(vp, 'brass'));
        wheelAxle.rotation.x = Math.PI / 2;
        const wheelRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.86, 0.055, 10, 32)), pbrMat(vp, 'walnut'));
        wheelHub.add(wheelAxle, wheelRim);
        for (let i = 0; i < 8; i++) {
          const pa = (i * Math.PI * 2) / 8;
          const paddle = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.92, 0.52)), pbrMat(vp, 'brass'));
          paddle.rotation.z = pa;
          paddle.position.set(Math.cos(pa) * 0.46, Math.sin(pa) * 0.46, 0);
          wheelHub.add(paddle);
        }
        const waterJet = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.09, 0.14, 1.35, 12)), customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, transparent: true, opacity: 0.82 }));
        waterJet.rotation.z = -0.35;
        waterJet.position.set(-1.15, 1.85, 0);
        g1.add(troughBase, waterBed, wheelStandL, wheelStandR, wheelHub, waterJet);
        root.add(g1);

        // 2: Newton Prism on Optical Post + Optical Collimator Lantern + Projection Screen
        const g2 = new THREE.Group();
        addOpticalPost(vp, g2, -2.35, 0, 0, 0.85);
        addContactAO(vp, g2, -2.35, 0.004, 0, 0.65, 0.65);
        addOpticalLantern(vp, g2, -2.35, 0.88, 0, 0xfef08a);

        addOpticalPost(vp, g2, 0, 0, 0, 0.48);
        addContactAO(vp, g2, 0, 0.004, 0, 0.72, 0.72);
        const prismTable = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.42, 0.44, 0.06, 24)), pbrMat(vp, 'brass'));
        prismTable.position.set(0, 0.48, 0);
        const prism = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.62, 0.62, 0.95, 3)), pbrMat(vp, 'glass'));
        prism.position.set(0, 0.98, 0);
        const prismCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 18)), pbrMat(vp, 'brass'));
        prismCap.position.set(0, 1.48, 0);

        addOpticalPost(vp, g2, 2.25, 0, 0, 0.48);
        addContactAO(vp, g2, 2.25, 0.004, 0, 0.72, 0.72);
        const projScreen = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 1.45, 1.15)), pbrMat(vp, 'ceramic'));
        projScreen.position.set(2.25, 1.05, 0);
        projScreen.castShadow = true;

        const inRay = vp.makeArrow3D(0xffffff, 0.024);
        inRay.set([-2.10, 0.88, 0], [1.75, 0, 0]);
        const specColors = [0xef4444, 0xf97316, 0x22c55e, 0x3b82f6, 0x8b5cf6];
        const outRays = specColors.map((c, idx) => {
          const a = vp.makeArrow3D(c, 0.02);
          a.set([0.38, 0.88, 0], [1.8, -0.15 - idx * 0.14, 0]);
          return a;
        });
        g2.add(prismTable, prism, prismCap, projScreen);
        root.add(g2);

        // 3: İbnülheysem (1021) — Camera Obscura (Karanlık Oda)
        const g3 = new THREE.Group();
        const candleBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 16)), pbrMat(vp, 'brass'));
        candleBase.position.set(-2.35, 0.06, 0);
        const candleBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.09, 0.09, 0.92, 14)), pbrMat(vp, 'ceramic', 0xfef3c7));
        candleBody.position.set(-2.35, 0.58, 0);
        const candleFlame = new THREE.Mesh(
          vp.track(new THREE.ConeGeometry(0.11, 0.28, 12)),
          customMat(vp, { color: 0xf59e0b, emissive: 0xf97316, emissiveIntensity: 0.95 })
        );
        candleFlame.position.set(-2.35, 1.18, 0);
        const camFloor = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.2, 0.10, 1.6)), pbrMat(vp, 'walnut'));
        camFloor.position.set(0.95, 0.05, 0);
        const camFront = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.12, 1.75, 1.56)), pbrMat(vp, 'darkSteel'));
        camFront.position.set(-0.55, 0.96, 0);
        const pinholeRim = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.08, 0.025, 8, 16)),
          pbrMat(vp, 'brass', 0xfbbf24)
        );
        pinholeRim.rotation.y = Math.PI / 2;
        pinholeRim.position.set(-0.62, 0.96, 0);
        const camSideBack = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(3.1, 1.75, 0.08)),
          customMat(vp, { color: 0x0f172a, roughness: 0.85 })
        );
        camSideBack.position.set(0.95, 0.96, -0.76);
        const camTop = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(3.1, 0.08, 1.56)),
          customMat(vp, { color: 0x1e293b, transparent: true, opacity: 0.35 })
        );
        camTop.position.set(0.95, 1.84, 0);
        const camScreenGroup = new THREE.Group();
        camScreenGroup.position.set(1.35, 0.96, 0);
        const camScreen = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(0.06, 1.48, 1.32)),
          customMat(vp, { color: 0xe2e8f0, transparent: true, opacity: 0.84, roughness: 0.6 })
        );
        const invCandle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 12)), customMat(vp, { color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.35 }));
        invCandle.position.set(-0.05, 0.14, 0);
        const invFlame = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.075, 0.22, 10)), customMat(vp, { color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 0.9 }));
        invFlame.rotation.z = Math.PI;
        invFlame.position.set(-0.05, -0.24, 0);
        camScreenGroup.add(camScreen, invCandle, invFlame);
        const pinRayTop = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.014, 0.014, 1, 8)), customMat(vp, { color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.8 }));
        const pinRayBot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.014, 0.014, 1, 8)), customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 }));
        g3.add(candleBase, candleBody, candleFlame, camFloor, camFront, pinholeRim, camSideBack, camTop, camScreenGroup, pinRayTop, pinRayBot);
        root.add(g3);

        // 4: Hâzinî (1121) — Mîzânü'l-Hikme (Hidrostatik Terazi)
        const g4 = new THREE.Group();
        const balBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.2, 0.16, 1.35)), pbrMat(vp, 'walnut'));
        balBase.position.set(0, 0.08, 0);
        const balPillar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.075, 0.10, 2.35, 16)), pbrMat(vp, 'brass'));
        balPillar.position.set(0, 1.28, 0);
        const balCap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.11, 14, 12)), pbrMat(vp, 'brass', 0xfbbf24));
        balCap.position.set(0, 2.48, 0);
        const hazBeam = new THREE.Group();
        hazBeam.position.set(0, 2.34, 0);
        const beamBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.05, 0.08, 0.10)), pbrMat(vp, 'brass', 0xf59e0b));
        const leftCord = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.012, 0.012, 1.38, 8)), pbrMat(vp, 'steel'));
        leftCord.position.set(-1.35, -0.69, 0);
        const alloyMat = customMat(vp, { color: 0xf59e0b, metalness: 0.86, roughness: 0.22 });
        const alloyIngot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.34, 0.32)), alloyMat);
        alloyIngot.position.set(-1.35, -1.42, 0);
        const rightCord = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.012, 0.012, 1.26, 8)), pbrMat(vp, 'steel'));
        rightCord.position.set(1.35, -0.63, 0);
        const rightPan = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.42, 0.36, 0.06, 20)), pbrMat(vp, 'brass'));
        rightPan.position.set(1.35, -1.28, 0);
        const counterWeight = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.21, 0.32, 16)), pbrMat(vp, 'castIron'));
        counterWeight.position.set(1.35, -1.09, 0);
        hazBeam.add(beamBar, leftCord, alloyIngot, rightCord, rightPan, counterWeight);
        const waterBeaker = addBeakerWithFluid(vp, g4, -1.35, 0.16, 0, 0.56, 1.24, 0x38bdf8);
        const waterH = 1.24 * 0.82;
        waterBeaker.fluid.scale.y = waterH;
        waterBeaker.fluid.position.y = 0.22 + waterH * 0.5;
        g4.add(balBase, balPillar, balCap, hazBeam);
        root.add(g4);

        // 5: Albert Einstein (1905) — Fotoelektrik Vakum Tüpü
        const g5 = new THREE.Group();
        const peStandL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.88, 0.72)), pbrMat(vp, 'castIron'));
        peStandL.position.set(-1.55, 0.44, 0);
        const peStandR = peStandL.clone();
        peStandR.position.x = 1.55;
        const vacTube = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.68, 0.68, 3.25, 24)),
          customMat(vp, { color: 0xe0f2fe, transparent: true, opacity: 0.26, roughness: 0.08, metalness: 0.05 })
        );
        vacTube.rotation.z = Math.PI / 2;
        vacTube.position.set(0, 1.28, 0);
        const cathode = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.12, 0.96, 0.64)), pbrMat(vp, 'brass', 0x94a3b8));
        cathode.position.set(-1.28, 1.28, 0);
        const anode = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 0.92, 0.58)), pbrMat(vp, 'steel'));
        anode.position.set(1.28, 1.28, 0);
        const peLamp = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.24, 0.45, 16)), pbrMat(vp, 'darkSteel'));
        peLamp.position.set(-0.22, 2.52, 0);
        peLamp.rotation.z = 0.68;
        const peBeamMat = customMat(vp, { color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.85, transparent: true, opacity: 0.55 });
        const peBeam = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.26, 1.55, 14)), peBeamMat);
        peBeam.position.set(-0.76, 1.92, 0);
        peBeam.rotation.z = 0.68;
        const peElectronGeo = vp.track(new THREE.SphereGeometry(0.065, 12, 10));
        const peElectronMat = customMat(vp, { color: 0x38bdf8, emissive: 0x06b6d4, emissiveIntensity: 0.95 });
        const peElectrons = Array.from({ length: 8 }, () => {
          const m = new THREE.Mesh(peElectronGeo, peElectronMat);
          g5.add(m);
          return m;
        });
        g5.add(peStandL, peStandR, vacTube, cathode, anode, peLamp, peBeam);
        root.add(g5);

        const angleKnob = makeDragKnob(vp, root, {
          id: 'angleKnob', controlId: 'angleDeg', label: 'Düzenek Açısı', axis: 'y',
          x: -2.2, y: 1.5, z: 0.6,
          onDrag: (pt) => clamp(Math.round(10 + (pt.y - 0.3) * 18), 10, 55)
        });
        const studioLight = new THREE.PointLight(0xfef3c7, 0.65, 5.2);
        studioLight.position.set(0, 2.45, 1.4);
        root.add(studioLight);

        return {
          root, g0, g1, g2, g3, g4, g5,
          plankPivot, ball, rampSupportCol, rampSupportFoot, rampSupportCap,
          wheelHub, waterJet, inRay, outRays,
          camScreenGroup, invCandle, invFlame, pinRayTop, pinRayBot,
          hazBeam, alloyMat,
          peBeamMat, peElectrons,
          angleKnob
        };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.g0) return;
        const sc = clamp(Math.round(Number(st.scientist ?? 0)), 0, 5);
        const ang = deg2rad(clamp(Number(st.angleDeg ?? 25), 10, 55));
        const t = Number(st.t || 0);
        ctx.g0.visible = sc === 0;
        ctx.g1.visible = sc === 1;
        ctx.g2.visible = sc === 2;
        if (ctx.g3) ctx.g3.visible = sc === 3;
        if (ctx.g4) ctx.g4.visible = sc === 4;
        if (ctx.g5) ctx.g5.visible = sc === 5;
        if (ctx.angleKnob) ctx.angleKnob.visible = sc === 0 || sc === 2;
        ctx.inRay.group.visible = sc === 2;
        ctx.outRays.forEach((r) => { r.group.visible = sc === 2; });
        if (sc === 0) {
          ctx.plankPivot.rotation.z = -ang;
          if (ctx.rampSupportCol && ctx.rampSupportFoot && ctx.rampSupportCap) {
            const span = 4.15;
            const supX = 2.2 - span * Math.cos(ang);
            const supTopY = 0.16 + span * Math.sin(ang) - 0.05;
            const colH = Math.max(0.18, supTopY - 0.08);
            ctx.rampSupportFoot.position.set(supX, 0.05, 0);
            ctx.rampSupportCol.scale.set(1, colH, 1);
            ctx.rampSupportCol.position.set(supX, 0.08 + colH * 0.5, 0);
            ctx.rampSupportCap.position.set(supX, supTopY, 0);
          }
          const aRamp = (5 / 7) * 10 * Math.sin(ang);
          const L = 10.2;
          const tMax = Math.sqrt((2 * L) / Math.max(0.5, aRamp));
          const tLoc = Math.min(tMax, t);
          const frac = clamp((0.5 * aRamp * tLoc * tLoc) / L, 0, 1);
          ctx.ball.position.set(lerp(-4.4, -0.2, frac), 0.22, 0);
          ctx.ball.rotation.z = -frac * 18;
        } else if (sc === 1) {
          const flow = clamp(Number(st.driveLevel ?? 70) / 100, 0, 1);
          const rpm = flow * 30.0;
          if (ctx.wheelHub) ctx.wheelHub.rotation.z = -t * (rpm * Math.PI * 2) / 60;
          if (ctx.waterJet) ctx.waterJet.scale.set(0.4 + flow * 0.9, 1, 0.4 + flow * 0.9);
        } else if (sc === 2) {
          const sp = clamp((Number(st.angleDeg ?? 25) - 10) / 45, 0.08, 1);
          ctx.outRays.forEach((a, idx) => a.set([0.38, 0.88, 0], [1.8, -0.06 - idx * (0.07 + sp * 0.13), 0]));
        } else if (sc === 3 && ctx.camScreenGroup) {
          const dImgCm = clamp(Number(st.pinholeDist ?? 30), 10, 50);
          const mag = dImgCm / 30;
          const scrX = lerp(0.15, 2.28, (dImgCm - 10) / 40);
          ctx.camScreenGroup.position.x = scrX;
          const imgScale = clamp(mag * 0.82, 0.28, 1.25);
          ctx.invCandle.scale.set(1, imgScale, 1);
          ctx.invCandle.position.y = 0.20 * imgScale;
          ctx.invFlame.scale.set(1, imgScale, 1);
          ctx.invFlame.position.y = -0.32 * imgScale;
          orientCylinderSegment(vp.THREE, ctx.pinRayTop, -2.35, 1.28, 0, scrX - 0.04, 0.96 - 0.34 * imgScale, 0);
          orientCylinderSegment(vp.THREE, ctx.pinRayBot, -2.35, 0.22, 0, scrX - 0.04, 0.96 + 0.46 * imgScale, 0);
        } else if (sc === 4 && ctx.hazBeam) {
          const w = clamp(Number(st.alloyPct ?? 70) / 100, 0, 1);
          const rho = 1 / (w / 19.32 + (1 - w) / 10.49);
          const norm = (rho - 10.49) / (19.32 - 10.49);
          ctx.hazBeam.rotation.z = lerp(-0.18, 0.20, norm);
          const rC = Math.round(lerp(0xcb, 0xf5, w));
          const gC = Math.round(lerp(0xd5, 0x9e, w));
          const bC = Math.round(lerp(0xe1, 0x0b, w));
          ctx.alloyMat.color.setHex((rC << 16) | (gC << 8) | bC);
        } else if (sc === 5 && ctx.peElectrons) {
          const freq14 = clamp(Number(st.freq14 ?? 7.4), 4.0, 12.0);
          const kMax = Math.max(0, 4.1356677e-15 * freq14 * 1e14 - 2.30);
          const beamHex = freq14 < 4.9 ? 0xef4444
            : freq14 < 5.4 ? 0xf97316
            : freq14 < 6.0 ? 0x22c55e
            : freq14 < 6.9 ? 0x3b82f6
            : freq14 < 7.8 ? 0x8b5cf6
            : 0xa855f7;
          ctx.peBeamMat.color.setHex(beamHex);
          ctx.peBeamMat.emissive.setHex(beamHex);
          const emitted = kMax > 0.001;
          const speed = 0.55 + Math.sqrt(kMax) * 0.95;
          ctx.peElectrons.forEach((el, idx) => {
            el.visible = emitted;
            if (emitted) {
              const u = (t * speed + idx / ctx.peElectrons.length) % 1;
              el.position.set(lerp(-1.18, 1.18, u), 1.28 + Math.sin(idx * 1.7) * 0.28, Math.cos(idx * 2.1) * 0.20);
            }
          });
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.2.1: Temel ve Türetilmiş Nicelikler (7 Temel SI Alet Sütunu + Dinamik Ray / Piston / Vinç + Kadran) ──
  if (code === 'FİZ.9.2.1') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.4, 3.2, 6.2], [0, 1.05, 0]);
        addBench(vp, 7.2, 3.0, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // Left: 7 Calibrated Fundamental SI Sensor Modules (K-I-S-A-M-U-Z)
        const siRack = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 2.25, 0.42)), pbrMat(vp, 'castIron'));
        siRack.position.set(-2.65, 1.14, 0);
        siRack.castShadow = true;
        addContactAO(vp, root, -2.65, 0.004, 0, 1.35, 0.65);
        root.add(siRack);

        const siLeds = [];
        for (let i = 0; i < 7; i++) {
          const ly = 2.08 - i * 0.29;
          const slot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.96, 0.20, 0.08)), pbrMat(vp, 'darkSteel'));
          slot.position.set(-2.65, ly, 0.22);
          const ledMat = customMat(vp, { color: 0x475569, emissive: 0x10b981, emissiveIntensity: 0.0, roughness: 0.25 });
          const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.055, 12, 10)), ledMat);
          led.position.set(-3.02, ly, 0.27);
          root.add(slot, led);
          siLeds.push(ledMat);
        }

        // Right Dial Gauge on pedestal
        const gaugePost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.09, 1.35, 14)), pbrMat(vp, 'darkSteel'));
        gaugePost.position.set(2.75, 0.68, 0);
        const gaugeObj = addDialGauge(vp, root, 2.75, 1.52, 0.08, 0.42, 0);
        root.add(gaugePost);

        // Group A (dIdx === 0 Kuvvet [N] & dIdx === 4 Sürat [m/s]): Optical Track + Cart + Mass Load
        const trackGrp = new THREE.Group();
        makeTrackRail(vp, trackGrp, 3.6, 0.82, 0);
        trackGrp.position.set(0.35, 0, 0);
        const cartObj = makeStandardCar3D(vp, 0xef4444, { length: 0.88, forward: '+x', contactAO: true });
        const cartMass = addCalibratedMass(vp, cartObj.group, -0.055, 0.33, 0, 0.30, 0.22, 0.30, 0xd97706);
        trackGrp.add(cartObj.group);
        root.add(trackGrp);

        // Group B (dIdx === 1 Basınç [Pa]): Hydraulic Compression Cylinder + Piston
        const pressGrp = new THREE.Group();
        pressGrp.position.set(0.35, 0, 0);
        const cylBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.78, 0.84, 0.12, 28)), pbrMat(vp, 'castIron'));
        cylBase.position.y = 0.06;
        const cylFluid = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.66, 0.66, 1.0, 26)),
          customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.2, transparent: true, opacity: 0.55 })
        );
        const cylWall = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.70, 0.70, 1.75, 28, 1, true)),
          pbrMat(vp, 'glass')
        );
        cylWall.position.y = 0.96;
        const pistonHead = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.65, 0.65, 0.14, 26)), pbrMat(vp, 'steel'));
        const pistonRod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.08, 0.85, 14)), pbrMat(vp, 'darkSteel'));
        pistonRod.position.y = 0.48;
        const pistonGrp = new THREE.Group();
        pistonGrp.add(pistonHead, pistonRod);
        pressGrp.add(cylBase, cylFluid, cylWall, pistonGrp);
        root.add(pressGrp);

        // Group C (dIdx === 2 Enerji [J] & dIdx === 3 Güç [W]): Overhead Motorized Winch Pulley + Lifting Mass
        const winchGrp = new THREE.Group();
        winchGrp.position.set(0.35, 0, 0);
        addRetortStand(vp, winchGrp, -0.85, 0, 0, 2.55, 1);
        const winchBeam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.08, 0.12)), pbrMat(vp, 'darkSteel'));
        winchBeam.position.set(-0.32, 2.45, 0);
        const winchPulley = makeWheel3D(vp, 0.24, 0.08, 0xd4a44c);
        winchPulley.position.set(0.15, 2.38, 0);
        const cable = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 1.0, 10)), makeCordMat(vp, 0x1e293b));
        const liftMass = addCalibratedMass(vp, winchGrp, 0.15, 0.65, 0, 0.62, 0.52, 0.62, 0x10b981);
        winchGrp.add(winchBeam, winchPulley, cable);
        root.add(winchGrp);

        const benchLight = new THREE.PointLight(0xf59e0b, 0.60, 4.8);
        benchLight.position.set(0.35, 2.35, 1.25);
        root.add(benchLight);
        const fArrow = vp.makeArrow3D(0xef4444, 0.036);
        return {
          root, siLeds, gaugeNeedle: gaugeObj.needle,
          trackGrp, cartObj, cartMass: cartMass.group,
          pressGrp, cylFluid, pistonGrp,
          winchGrp, winchPulley, cable, liftBlock: liftMass.group,
          fArrow
        };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.siLeds) return;
        const dIdx = clamp(Math.round(Number(st.derived) || 0), 0, 4);
        const exps = [
          [1, 1, -2], // 0: Kuvvet (N)
          [1, -1, -2], // 1: Basınç (Pa)
          [1, 2, -2], // 2: Enerji (J)
          [1, 2, -3], // 3: Güç (W)
          [0, 1, -1]  // 4: Sürat (m/s)
        ][dIdx];
        const mVal = Number(st.mVal || 5);
        const lVal = Number(st.lVal || 4);
        const tVal = Math.max(0.4, Number(st.tVal || 2.0));
        const val = Math.pow(mVal, exps[0]) * Math.pow(lVal, exps[1]) * Math.pow(tVal, exps[2]);
        const maxGauge = Math.max(20, Math.ceil(val * 1.25));
        const t = Number(st.t || 0);

        // Highlight active fundamental SI sensors (0: Kütle, 5: Uzunluk, 6: Zaman)
        const activeSet = new Set();
        if (exps[0] !== 0) activeSet.add(0);
        if (exps[1] !== 0) activeSet.add(5);
        if (exps[2] !== 0) activeSet.add(6);
        ctx.siLeds.forEach((mat, i) => {
          const on = activeSet.has(i);
          mat.color.setHex(on ? 0x10b981 : 0x475569);
          mat.emissiveIntensity = on ? 1.15 : 0.0;
        });

        if (ctx.gaugeNeedle) {
          const frac = clamp(val / maxGauge, 0, 1);
          ctx.gaugeNeedle.rotation.z = 1.15 - frac * 2.3;
        }

        ctx.trackGrp.visible = dIdx === 0 || dIdx === 4;
        ctx.pressGrp.visible = dIdx === 1;
        ctx.winchGrp.visible = dIdx === 2 || dIdx === 3;

        if (dIdx === 0 || dIdx === 4) {
          (ctx.cartObj.paintMat || ctx.cartObj.bodyMat)?.color.setHex(dIdx === 0 ? 0xef4444 : 0x06b6d4);
          ctx.cartMass.visible = dIdx === 0;
          const mScale = 0.72 + clamp(mVal / 20, 0.05, 1) * 0.62;
          ctx.cartMass.scale.setScalar(mScale);
          const span = 0.7 + clamp(lVal / 10, 0.1, 1) * 1.75;
          const u = clamp(t / tVal, 0, 1);
          const prog = dIdx === 0 ? u * u : u;
          const cx = -1.25 + prog * span;
          ctx.cartObj.group.position.set(cx, 0.08, 0);
          ctx.cartObj.wheels.forEach((w) => { w.rotation.z = -cx / (ctx.cartObj.wheelR || 0.10); });
          const arrLen = clamp(dIdx === 0 ? val * 0.045 : val * 0.18, 0.35, 1.35);
          ctx.fArrow.set([0.35 + cx + 0.42, 0.36, 0], [arrLen, 0, 0]);
        } else if (dIdx === 1) {
          const pComp = clamp(val / 25, 0.12, 0.76);
          const fluidH = clamp(1.38 - pComp * 0.85, 0.38, 1.38);
          ctx.cylFluid.scale.set(0.85 + clamp(lVal / 10, 0.1, 1) * 0.22, fluidH, 0.85 + clamp(lVal / 10, 0.1, 1) * 0.22);
          ctx.cylFluid.position.y = 0.12 + fluidH * 0.5;
          ctx.pistonGrp.position.y = 0.12 + fluidH + 0.07;
          const fLen = clamp(0.45 + pComp * 0.85, 0.45, 1.25);
          ctx.fArrow.set([0.35, ctx.pistonGrp.position.y + 0.88 + fLen, 0], [0, -fLen, 0]);
        } else {
          const mScale = 0.72 + clamp(mVal / 20, 0.05, 1) * 0.55;
          ctx.liftBlock.scale.setScalar(mScale);
          const liftSpan = 0.45 + clamp(lVal / 10, 0.1, 1) * 1.1;
          const liftU = clamp(t / tVal, 0, 1);
          const blockY = 0.15 + liftU * liftSpan;
          ctx.liftBlock.position.set(0.15, blockY, 0);
          ctx.winchPulley.rotation.z = -liftU * Math.PI * 2;
          const topY = 2.38;
          const blockTop = blockY + 0.52 * mScale;
          const cabLen = Math.max(0.22, topY - blockTop);
          ctx.cable.scale.set(1, cabLen, 1);
          ctx.cable.position.set(0.15, topY - cabLen * 0.5, 0);
          const fLen = clamp(0.38 + (val / maxGauge) * 0.9, 0.38, 1.25);
          ctx.fArrow.set([0.35 + 0.62, blockY + 0.25, 0], [0, fLen, 0]);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.2.2: Skaler ve Vektörel Büyüklükler (Dijital Üst Kefeli Kütle Terazisi + Kuvvet Vektör Masası) ──
  if (code === 'FİZ.9.2.2') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.8, 4.3, 6.5], [0, 0.7, 0]);
        addBench(vp, 7.0, 3.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // Left: Top-Loading Digital Scalar Mass Balance (m_top = m1 + m2 on single pan!)
        const sx = -1.85;
        const scaleBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.15, 0.42, 1.55)), pbrMat(vp, 'darkSteel'));
        scaleBody.position.set(sx, 0.22, 0);
        scaleBody.castShadow = true;
        // 4 brass leveling feet + tactile front control buttons
        for (const [fx, fz] of [[-0.92, -0.64], [0.92, -0.64], [-0.92, 0.64], [0.92, 0.64]]) {
          const foot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.07, 0.08, 0.05, 14)), pbrMat(vp, 'brass'));
          foot.position.set(sx + fx, 0.025, fz);
          root.add(foot);
        }
        [-0.86, 0.86].forEach((bx) => {
          const btn = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 14)), pbrMat(vp, 'brass'));
          btn.rotation.x = Math.PI / 2;
          btn.position.set(sx + bx, 0.22, 0.78);
          root.add(btn);
        });
        addContactAO(vp, root, sx, 0.004, 0, 2.35, 1.75);
        const lcdPanel = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(1.35, 0.18, 0.06)),
          customMat(vp, { color: 0x064e3b, emissive: 0x10b981, emissiveIntensity: 0.45, roughness: 0.25 })
        );
        lcdPanel.position.set(sx, 0.22, 0.78);
        const lcdBar = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(1.2, 0.07, 0.08)),
          customMat(vp, { color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.95 })
        );
        lcdBar.position.set(sx, 0.22, 0.79);

        const panGroup = new THREE.Group();
        panGroup.position.set(sx, 0.56, 0);
        const stem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 18)), pbrMat(vp, 'steel'));
        stem.position.y = -0.08;
        const panPlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.95, 0.06, 1.25)), pbrMat(vp, 'steel'));
        panPlate.castShadow = true;
        const panRim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.01, 0.03, 1.31)), pbrMat(vp, 'brass'));
        panRim.position.y = -0.02;
        panGroup.add(stem, panPlate, panRim);
        const w1Obj = addCalibratedMass(vp, panGroup, -0.46, 0.03, 0, 0.62, 0.52, 0.62, 0xf59e0b);
        const w2Obj = addCalibratedMass(vp, panGroup, 0.46, 0.03, 0, 0.62, 0.52, 0.62, 0xf97316);
        root.add(scaleBody, lcdPanel, lcdBar, panGroup);

        // Right: Precision Force Vector Table + Rim Pulleys + Cords + Parallelogram Guides
        const ox = 1.55;
        const tblFoot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.45, 0.55, 0.10, 24)), pbrMat(vp, 'castIron'));
        tblFoot.position.set(ox, 0.05, 0);
        addContactAO(vp, root, ox, 0.004, 0, 3.1, 3.1);
        const table = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.48, 1.48, 0.10, 40)), pbrMat(vp, 'darkSteel'));
        table.position.set(ox, 0.14, 0);
        table.receiveShadow = true;
        const brassRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.49, 0.035, 12, 48)), pbrMat(vp, 'brass'));
        brassRim.rotation.x = Math.PI / 2;
        brassRim.position.set(ox, 0.18, 0);
        // 12 radial 30-degree protractor tick pins around force table rim
        for (let t = 0; t < 12; t++) {
          const ang = (t * Math.PI) / 6;
          const tick = new THREE.Mesh(
            vp.track(new THREE.BoxGeometry(t % 3 === 0 ? 0.14 : 0.08, 0.016, 0.024)),
            pbrMat(vp, t % 3 === 0 ? 'brass' : 'steel')
          );
          tick.position.set(ox + Math.cos(ang) * 1.36, 0.198, Math.sin(ang) * 1.36);
          tick.rotation.y = -ang;
          root.add(tick);
        }
        const centerPin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 0.18, 12)), pbrMat(vp, 'steel'));
        centerPin.position.set(ox, 0.24, 0);
        const forceRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.11, 0.022, 10, 24)), pbrMat(vp, 'brass'));
        forceRing.rotation.x = Math.PI / 2;
        forceRing.position.set(ox, 0.22, 0);

        const pul1 = makeWheel3D(vp, 0.12, 0.05, 0xd4a44c);
        const pul2 = makeWheel3D(vp, 0.12, 0.05, 0xd4a44c);
        root.add(tblFoot, table, brassRim, centerPin, forceRing, pul1, pul2);

        const guidePos = new Float32Array(8 * 3);
        const guideGeo = vp.track(new THREE.BufferGeometry());
        guideGeo.setAttribute('position', new THREE.BufferAttribute(guidePos, 3));
        const guideLines = new THREE.LineSegments(
          guideGeo,
          vp.track(new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.72 }))
        );
        root.add(guideLines);

        const arrF1 = vp.makeArrow3D(0xef4444, 0.036);
        const arrF2 = vp.makeArrow3D(0x3b82f6, 0.036);
        const arrR = vp.makeArrow3D(0x10b981, 0.045);
        const scalarDisplay = addInstrumentDisplay(vp, root, [sx, 1.38, -0.95], 1.75, 0.56);
        const benchLight = new THREE.PointLight(0x38bdf8, 0.58, 5.0);
        benchLight.position.set(0, 2.45, 1.2);
        root.add(benchLight);

        return { root, sx, ox, panGroup, lcdBar, w1: w1Obj.group, w2: w2Obj.group, pul1, pul2, guideGeo, guidePos, arrF1, arrF2, arrR, scalarDisplay };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.panGroup) return;
        const m1 = Number(st.m1 || 4);
        const m2 = Number(st.m2 || 3);
        const mTot = m1 + m2;
        ctx.w1.scale.set(0.85, clamp(0.65 + m1 * 0.11, 0.65, 1.85), 0.85);
        ctx.w2.scale.set(0.85, clamp(0.65 + m2 * 0.11, 0.65, 1.85), 0.85);
        // Pan settles slightly under total scalar load m1 + m2
        ctx.panGroup.position.y = 0.58 - clamp(mTot / 20, 0.05, 1) * 0.07;
        ctx.lcdBar.scale.x = clamp(mTot / 20, 0.1, 1.0);

        const ox = ctx.ox, oy = 0.24;
        const sc = 0.115;
        const th = deg2rad(st.theta ?? 90);
        const f1N = Number(st.F1 ?? 6);
        const f2N = Number(st.F2 ?? 8);
        const f1x = f1N * sc;
        const f2x = f2N * Math.cos(th) * sc;
        const f2z = -f2N * Math.sin(th) * sc;
        const rx = f1x + f2x;
        const rz = f2z;
        const rMag = Math.hypot(f1N + f2N * Math.cos(th), f2N * Math.sin(th));
        ctx.scalarDisplay?.paint(`${mTot}/${rMag.toFixed(1)}`, (g) => {
          g.font = '600 32px system-ui';
          g.fillStyle = '#fbbf24';
          g.fillText(`Skaler  ${fmt(mTot, 1)} kg`, 22, 52, 465);
          g.fillStyle = '#34d399';
          g.fillText(`Bileşke  ${fmt(rMag, 1)} N`, 22, 108, 465);
        });

        // Rim pulleys at 0° and theta
        const rimR = 1.56;
        ctx.pul1.position.set(ox + rimR, 0.24, 0);
        ctx.pul1.rotation.y = Math.PI / 2;
        const p2x = ox + rimR * Math.cos(th);
        const p2z = -rimR * Math.sin(th);
        ctx.pul2.position.set(p2x, 0.24, p2z);
        ctx.pul2.rotation.y = th + Math.PI / 2;

        ctx.arrF1.set([ox, oy, 0], [f1x, 0, 0]);
        ctx.arrF2.set([ox, oy, 0], [f2x, 0, f2z]);
        ctx.arrR.set([ox, oy + 0.03, 0], Math.hypot(rx, rz) > 0.02 ? [rx, 0, rz] : [0, 0, 0]);

        // Cords + Parallelogram construction lines
        const p = ctx.guidePos;
        // Cord 1 & Cord 2
        p[0] = ox; p[1] = 0.22; p[2] = 0; p[3] = ox + rimR; p[4] = 0.22; p[5] = 0;
        p[6] = ox; p[7] = 0.22; p[8] = 0; p[9] = p2x; p[10] = 0.22; p[11] = p2z;
        // Parallelogram dashed guides
        p[12] = ox + f1x; p[13] = oy; p[14] = 0; p[15] = ox + rx; p[16] = oy; p[17] = rz;
        p[18] = ox + f2x; p[19] = oy; p[20] = f2z; p[21] = ox + rx; p[22] = oy; p[23] = rz;
        ctx.guideGeo.attributes.position.needsUpdate = true;
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.2.3: Aynı Doğrultulu Vektörler (Dinamik Rayı, Kütle Yükü & Net Kuvvet/Dengeleyici) ──
  if (code === 'FİZ.9.2.3') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.4, 6.8], [0, 0.65, 0]);
        addBench(vp, 7.6, 2.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        makeTrackRail(vp, root, 6.8, 0.96, 0);
        const cartObj = makeStandardCar3D(vp, 0x2563eb, { length: 1.18, forward: '+x', contactAO: true });
        const massLoad = addCalibratedMass(vp, cartObj.group, -0.075, 0.44, 0, 0.40, 0.24, 0.36, 0xd97706);
        root.add(cartObj.group);

        const arrRef = vp.makeArrow3D(0x94a3b8, 0.024);
        const arrKF1 = vp.makeArrow3D(0xef4444, 0.032);
        const arrF2 = vp.makeArrow3D(0x3b82f6, 0.032);
        const arrR = vp.makeArrow3D(0x10b981, 0.04);
        const trackLight = new THREE.PointLight(0x60a5fa, 0.58, 5.2);
        trackLight.position.set(0, 2.15, 1.25);
        root.add(trackLight);
        const arrEq = vp.makeArrow3D(0x8b5cf6, 0.04);
        return {
          root, cart: cartObj.group, cartWheels: cartObj.wheels, wheelR: cartObj.wheelR,
          massLoad: massLoad.group, arrRef, arrKF1, arrF2, arrR, arrEq
        };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.cart) return;
        // Exact mapping: 2D bumper limit ±7.2 m maps to 3D bumper contact ±2.64
        const x3 = clamp((st.x || 0) * (2.64 / 7.2), -2.64, 2.64);
        ctx.cart.position.set(x3, 0.08, 0);
        if (ctx.cartWheels) {
          ctx.cartWheels.forEach((w) => { w.rotation.z = -x3 / (ctx.wheelR || 0.14); });
        }
        const mScale = clamp(0.65 + (Number(st.mass || 2) / 10) * 0.75, 0.65, 1.4);
        ctx.massLoad.scale.set(1, mScale, 1);

        const f1 = Number(st.F1 ?? 6);
        const kf1 = Number(st.k ?? 1.5) * f1;
        const f2 = Number(st.F2 ?? -4);
        const R = kf1 + f2;
        const maxF = Math.max(15, Math.abs(f1), Math.abs(kf1), Math.abs(f2), Math.abs(R));
        const sc = Math.min(0.095, 2.3 / maxF);
        ctx.arrRef.set([-2.8, 1.35, -0.55], [f1 * sc, 0, 0]);
        ctx.arrKF1.set([x3, 0.86, 0.18], Math.abs(kf1) > 0.05 ? [kf1 * sc, 0, 0] : [0, 0, 0]);
        ctx.arrF2.set([x3, 0.86, -0.18], Math.abs(f2) > 0.05 ? [f2 * sc, 0, 0] : [0, 0, 0]);
        ctx.arrR.set([x3, 1.20, 0], Math.abs(R) > 0.05 ? [R * sc, 0, 0] : [0, 0, 0]);
        ctx.arrEq.set([x3, 1.20, 0], (st.equilibrant === 'on' && Math.abs(R) > 0.05) ? [-R * sc, 0, 0] : [0, 0, 0]);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.2.6: Alınan yol ve yer değiştirme ──
  if (code === 'FİZ.9.2.6') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 6.5, 5.5], [0, 0.15, 0]);
        addBench(vp, 7.15, 6.35, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const track = new THREE.Group();
        root.add(track);
        drivingCircuit(vp,track);
        const arc = vp.track(new THREE.BufferGeometry());
        arc.setAttribute('position', new THREE.BufferAttribute(new Float32Array(81 * 2 * 3), 3));
        const indices = [];
        for (let i = 0; i < 160; i += 2) indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
        arc.setIndex(indices);
        const highlight = new THREE.Mesh(arc, vp.track(new THREE.MeshBasicMaterial({
          color: 0x32cbe8, side: THREE.DoubleSide, toneMapped: false
        })));
        highlight.frustumCulled = false;
        track.add(highlight);
        const start = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.085, 0.085, 0.035, 20)), pbrMat(vp, 'brass'));
        // Machined center telemetry hub + cardinal angle pylons
        const centerHub = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.20, 0.26, 0.10, 24)), pbrMat(vp, 'castIron'));
        centerHub.position.y = 0.05;
        const centerCollar = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.22, 0.022, 10, 24)), pbrMat(vp, 'brass'));
        centerCollar.rotation.x = Math.PI / 2;
        centerCollar.position.y = 0.10;
        const centerPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.045, 0.36, 16)), pbrMat(vp, 'steel'));
        centerPost.position.y = 0.24;
        const centerCap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.055, 14, 12)), pbrMat(vp, 'darkSteel'));
        centerCap.position.y = 0.44;
        root.add(start, centerHub, centerCollar, centerPost, centerCap);
        const {group: cart, wheels, wheelR} = makeStandardCar3D(vp, 0xef4444, { length: 0.58, forward: '+x', contactAO: true });
        root.add(cart);
        vp.registerDragHandle3D?.(cart, {
          controlId: 'angleDeg', label: 'Pistteki konum', unit: '°', axis: 'xz',
          onDrag: (point, _vp, _projection, startValue) => {
            const degrees = (Math.atan2(-point.z, point.x) * 180 / Math.PI + 360) % 360;
            const snapped = Math.round(degrees / 5) * 5;
            return snapped === 0 && startValue > 180 ? 360 : snapped;
          }
        });
        const displacement = vp.makeArrow3D(0x10b981, 0.034);
        const tangent = vp.makeArrow3D(0xf59e0b, 0.032);
        const display = addInstrumentDisplay(vp, root, [0, 0.98, -2.32], 2.7, 0.73);
        const trackLight = new THREE.PointLight(0x38bdf8, 0.62, 5.4);
        trackLight.position.set(0, 2.65, 1.2);
        root.add(trackLight);
        return { track, highlight, start, cart, wheels, wheelR, displacement, tangent, display };
      },
      update3D(vp, ctx, state) {
        if (!ctx?.track) return;
        const r = state.radius * 0.43;
        const angle = deg2rad(state.angleDeg);
        const x = r * Math.cos(angle);
        const z = -r * Math.sin(angle);
        ctx.track.scale.set(r, 1, r);
        ctx.start.position.set(r, 0.14, 0);
        // Keep both axles within the inner and outer kerbs on small circuits.
        const size = Math.min(1, r / 1.39);
        ctx.cart.scale.setScalar(size);
        ctx.cart.position.set(x, 0.115, z);
        ctx.cart.rotation.y = angle + Math.PI / 2;
        for (const wheel of ctx.wheels) wheel.rotation.z = -r * angle / (ctx.wheelR * size);
        const points = ctx.highlight.geometry.attributes.position;
        for (let i = 0; i < points.count; i += 2) {
          const a = angle * i / (points.count - 2);
          const x = Math.cos(a), z = -Math.sin(a);
          points.setXYZ(i, 0.973 * x, 0.155, 0.973 * z);
          points.setXYZ(i + 1, 1.027 * x, 0.155, 1.027 * z);
        }
        points.needsUpdate = true;
        ctx.displacement.set([r, 0.22, 0], [x - r, 0, z]);
        ctx.tangent.set([x, 0.46, z], state.motionMode === 'auto'
          ? [-0.58 * Math.sin(angle), 0, -0.58 * Math.cos(angle)]
          : [0, 0, 0]);
        const distance = fmt(state.radius * angle, 2);
        const displacement = fmt(2 * state.radius * Math.sin(angle / 2), 2);
        ctx.display.paint(`${distance}/${displacement}`, g => {
          g.font = '600 34px system-ui';
          g.fillStyle = '#7de7f8';
          g.fillText(`Alınan yol  ${distance} m`, 22, 48, 465);
          g.fillStyle = '#78e6bc';
          g.fillText(`Yer değiştirme  ${displacement} m`, 22, 100, 465);
        });
      },
      render3D(vp, ctx, state) { return this.update3D(vp, ctx, state); }
    };
  }

  // ── FİZ.9.2.7: Lunapark Hareket Haritası (Öteleme, Dönme ve Titreşim) ──
  if (code === 'FİZ.9.2.7') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 2.75, 6.4], [0, 1.25, 0]);
        addBench(vp, 7.2, 3.0, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const steelMat = pbrMat(vp, 'steel');
        const darkMat = pbrMat(vp, 'darkSteel');
        const ironMat = pbrMat(vp, 'castIron');
        const brassMat = pbrMat(vp, 'brass');
        const glassMat = pbrMat(vp, 'glass');

        // ── 1) Teleferik Kabini (Öteleme) — Centered Hero ──
        const gCable = new THREE.Group();
        [[-2.55, 2.25], [2.55, 2.75]].forEach(([tx, ty]) => {
          const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.56, 0.16, 0.56)), ironMat);
          foot.position.set(tx, 0.08, 0);
          addContactAO(vp, gCable, tx, 0.004, 0, 0.85, 0.85);
          const mast = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.07, 0.11, ty, 14)), darkMat);
          mast.position.set(tx, 0.12 + ty * 0.5, 0);
          mast.castShadow = true;
          const cap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.36, 0.10, 0.36)), brassMat);
          cap.position.set(tx, ty + 0.08, 0);
          const pulley = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 18)), brassMat);
          pulley.rotation.x = Math.PI / 2;
          pulley.position.set(tx, ty + 0.08, 0);
          gCable.add(foot, mast, cap, pulley);
        });
        const cableTop = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 1, 10)), steelMat);
        orientCylinderSegment(THREE, cableTop, -2.55, 2.33, 0, 2.55, 2.83, 0);
        const cableLow = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.013, 0.013, 1, 8)), steelMat);
        orientCylinderSegment(THREE, cableLow, -2.55, 2.21, 0, 2.55, 2.71, 0);
        const cabin = new THREE.Group();
        cableCabin(vp,cabin);
        gCable.add(cableTop, cableLow, cabin);
        root.add(gCable);

        // ── 2) Dönme Dolap (Dönme) — Centered Hero ──
        const gFerris = new THREE.Group();
        const fCenterY = 1.68;
        const fBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.15, 0.14, 1.15)), ironMat);
        fBase.position.set(0, 0.07, 0);
        addContactAO(vp, gFerris, 0, 0.004, 0, 2.5, 1.5);
        const fLegGeo = vp.track(new THREE.CylinderGeometry(0.055, 0.075, 1.98, 12));
        for (const zOff of [-0.26, 0.26]) {
          const legL = new THREE.Mesh(fLegGeo, darkMat);
          legL.position.set(-0.48, 0.90, zOff);
          legL.rotation.z = -0.32;
          legL.castShadow = true;
          const legR = new THREE.Mesh(fLegGeo, darkMat);
          legR.position.set(0.48, 0.90, zOff);
          legR.rotation.z = 0.32;
          legR.castShadow = true;
          gFerris.add(legL, legR);
        }
        const fHub = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.66, 20)), brassMat);
        fHub.rotation.x = Math.PI / 2;
        fHub.position.set(0, fCenterY, 0);
        const ferris = new THREE.Group();
        ferris.position.set(0, fCenterY, 0);
        const rimOuter = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.18, 0.044, 12, 48)), steelMat);
        const rimInner = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.86, 0.026, 10, 40)), brassMat);
        ferris.add(rimOuter, rimInner);
        const bulbMat = customMat(vp, { color: 0xfef9c3, emissive: 0xfbbf24, emissiveIntensity: 1.2 });
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI * 2) / 16;
          const b = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.036, 8, 8)), bulbMat);
          b.position.set(Math.cos(a) * 1.21, Math.sin(a) * 1.21, 0.05);
          ferris.add(b);
        }
        const podColors = [0xf43f5e, 0x38bdf8, 0x22c55e, 0xf59e0b, 0xa855f7, 0x06b6d4, 0xfb7185, 0x84cc16];
        const ferrisPods = [];
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI * 2) / 8;
          const spoke = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.018, 0.018, 2.36, 8)), steelMat);
          spoke.rotation.z = a - Math.PI / 2;
          const podGrp = new THREE.Group();
          podGrp.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0);
          const pod = new THREE.Mesh(
            vp.track(new THREE.BoxGeometry(0.28, 0.22, 0.26)),
            customMat(vp, { color: podColors[i], roughness: 0.26, metalness: 0.22 })
          );
          pod.position.y = -0.14;
          pod.castShadow = true;
          const topCap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.30, 0.05, 0.28)), darkMat);
          topCap.position.y = -0.02;
          podGrp.add(pod, topCap);
          if (i === 0) {
            const bcn = new THREE.Mesh(
              vp.track(new THREE.SphereGeometry(0.07, 14, 12)),
              customMat(vp, { color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.2 })
            );
            bcn.position.set(0, 0, 0.14);
            podGrp.add(bcn);
          }
          ferris.add(spoke, podGrp);
          ferrisPods.push(podGrp);
        }
        gFerris.add(fBase, fHub, ferris);
        root.add(gFerris);

        // ── 3) Yel Değirmeni (Dönme) — Centered Hero ──
        const gMill = new THREE.Group();
        const mBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.56, 0.64, 0.14, 24)), ironMat);
        mBase.position.set(0, 0.07, 0);
        addContactAO(vp, gMill, 0, 0.004, 0, 1.5, 1.5);
        const mTower = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.28, 0.48, 2.05, 22)), pbrMat(vp, 'ceramic', 0xe2e8f0));
        mTower.position.set(0, 1.12, 0);
        mTower.castShadow = true;
        const mRoof = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.42, 0.62, 22)), customMat(vp, { color: 0xb91c1c, roughness: 0.62 }));
        mRoof.position.set(0, 2.44, 0);
        mRoof.castShadow = true;
        const mDoor = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.44, 0.08)), customMat(vp, { color: 0x451a03, roughness: 0.78 }));
        mDoor.position.set(0, 0.34, 0.44);
        const mHub = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 16)), brassMat);
        mHub.rotation.x = Math.PI / 2;
        mHub.position.set(0, 1.88, 0.32);
        const millRotor = new THREE.Group();
        millRotor.position.set(0, 1.88, 0.38);
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          const spar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.055, 1.24, 0.04)), pbrMat(vp, 'walnut'));
          spar.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
          spar.rotation.z = a - Math.PI / 2;
          const sail = new THREE.Mesh(
            vp.track(new THREE.BoxGeometry(0.20, 0.96, 0.022)),
            customMat(vp, { color: i === 0 ? 0xf59e0b : 0xfef3c7, roughness: 0.52 })
          );
          sail.position.set(Math.cos(a) * 0.68 - Math.sin(a) * 0.09, Math.sin(a) * 0.68 + Math.cos(a) * 0.09, 0.01);
          sail.rotation.z = a - Math.PI / 2;
          millRotor.add(spar, sail);
        }
        gMill.add(mBase, mTower, mRoof, mDoor, mHub, millRotor);
        root.add(gMill);

        // ── 4) Korsan Gondol (Titreşim) — Centered Hero ──
        const gGondola = new THREE.Group();
        const gBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.35, 0.14, 1.15)), ironMat);
        gBase.position.set(0, 0.07, 0);
        addContactAO(vp, gGondola, 0, 0.004, 0, 2.6, 1.45);
        for (const xDir of [-1, 1]) {
          for (const zOff of [-0.32, 0.32]) {
            const leg = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.042, 0.058, 2.28, 10)), darkMat);
            leg.position.set(xDir * 0.44, 1.15, zOff);
            leg.rotation.z = xDir * 0.38;
            leg.castShadow = true;
            gGondola.add(leg);
          }
        }
        const gAxle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.075, 0.075, 0.82, 16)), brassMat);
        gAxle.rotation.x = Math.PI / 2;
        gAxle.position.set(0, 2.18, 0);
        const gPiv = new THREE.Group();
        gPiv.position.set(0, 2.18, 0);
        for (const dx of [-0.34, 0.34]) {
          const arm = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 1.42, 10)), steelMat);
          arm.position.set(dx * 0.55, -0.71, 0);
          arm.rotation.z = dx * -0.24;
          gPiv.add(arm);
        }
        const gBoat = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(1.38, 0.34, 0.46)),
          customMat(vp, { color: 0x6d28d9, roughness: 0.28, metalness: 0.24 })
        );
        gBoat.position.y = -1.42;
        gBoat.castShadow = true;
        const gTrim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.44, 0.055, 0.50)), brassMat);
        gTrim.position.y = -1.26;
        const gBow = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.22, 0.42, 10)), customMat(vp, { color: 0x4c1d95, roughness: 0.34 }));
        gBow.rotation.z = -Math.PI / 2;
        gBow.position.set(0.82, -1.36, 0);
        const gStern = gBow.clone();
        gStern.rotation.z = Math.PI / 2;
        gStern.position.set(-0.82, -1.36, 0);
        gPiv.add(gBoat, gTrim, gBow, gStern);
        gGondola.add(gBase, gAxle, gPiv);
        root.add(gGondola);

        // ── 5) Yaylı Zıplama Kulesi (Titreşim) — Centered Hero ──
        const gBungee = new THREE.Group();
        const bBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.74, 0.84, 0.14, 28)), ironMat);
        bBase.position.set(0, 0.07, 0);
        const bShockPad = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.42, 0.46, 0.07, 24)),
          customMat(vp, { color: 0x334155, roughness: 0.78, metalness: 0.12 })
        );
        bShockPad.position.set(0, 0.17, 0);
        addContactAO(vp, gBungee, 0, 0.004, 0, 1.85, 1.85);
        for (const dx of [-0.46, 0.46]) {
          const col = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.050, 0.054, 2.55, 16)), steelMat);
          col.position.set(dx, 1.35, 0);
          col.castShadow = true;
          const strut = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.028, 1.15, 10)), darkMat);
          strut.position.set(dx * 1.48, 0.62, 0);
          strut.rotation.z = dx > 0 ? 0.34 : -0.34;
          const eqCollar = new THREE.Mesh(
            vp.track(new THREE.TorusGeometry(0.068, 0.016, 8, 20)),
            customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.7 })
          );
          eqCollar.rotation.x = Math.PI / 2;
          eqCollar.position.set(dx, 1.25, 0);
          gBungee.add(col, strut, eqCollar);
        }
        const bCrown = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.26, 0.15, 0.44)), darkMat);
        bCrown.position.set(0, 2.62, 0);
        const bCrownTrim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.10, 0.05, 0.46)), brassMat);
        bCrownTrim.position.set(0, 2.62, 0);
        const bAnchorCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 18)), brassMat);
        bAnchorCollar.position.set(0, 2.51, 0);
        const springMesh = makeHelixSpring(vp, 11, 0.17, 0.030, 0xe2e8f0);
        springMesh.position.set(0, 1.85, 0);
        const bouncePod = new THREE.Group();
        const podCore = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.29, 0.29, 0.40, 24)),
          customMat(vp, { color: 0x7c3aed, emissive: 0x4f46e5, emissiveIntensity: 0.32, roughness: 0.22, metalness: 0.38 })
        );
        podCore.castShadow = true;
        const podRingTop = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.30, 0.028, 10, 28)), brassMat);
        podRingTop.rotation.x = Math.PI / 2;
        podRingTop.position.y = 0.15;
        const podRingBot = podRingTop.clone();
        podRingBot.position.y = -0.15;
        const podGlass = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 20)), glassMat);
        podGlass.position.y = 0.02;
        const podHook = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 14)), brassMat);
        podHook.position.y = 0.23;
        bouncePod.add(podCore, podRingTop, podRingBot, podGlass, podHook);
        for (const dx of [-0.46, 0.46]) {
          const arm = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 0.075, 0.12)), darkMat);
          arm.position.set(dx * 0.72, 0, 0);
          const sleeve = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.078, 0.078, 0.22, 16)), brassMat);
          sleeve.position.set(dx, 0, 0);
          bouncePod.add(arm, sleeve);
        }
        gBungee.add(bBase, bShockPad, bCrown, bCrownTrim, bAnchorCollar, springMesh, bouncePod);
        root.add(gBungee);

        // ── 6) Raylı Tren Tekerleği (Öteleme + Dönme) — Centered Hero ──
        const gWheel = new THREE.Group();
        makeTrackRail(vp, gWheel, 6.4, 0.86, 0);
        const wheel = makeWheel3D(vp, 0.56, 0.18, 0xd4a44c);
        const counterWeight = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(0.32, 0.14, 0.12)),
          customMat(vp, { color: 0xe11d48, roughness: 0.34, metalness: 0.42 })
        );
        counterWeight.position.set(0, 0.34, 0.03);
        wheel.add(counterWeight);
        const wheelAO = addContactAO(vp, gWheel, -2.5, 0.112, 0, 1.0, 0.52);

        // Horizontal locomotive bogie axle-box gliding purely linearly above the hub
        const wheelBogie = new THREE.Group();
        const bogieBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.18, 0.10, 0.30)), darkMat);
        bogieBar.position.set(0, 0.68, 0);
        const bogieTrim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.06, 0.035, 0.32)), brassMat);
        bogieTrim.position.set(0, 0.74, 0);
        const bogieFork = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.68, 0.26)), steelMat);
        bogieFork.position.set(0, 0.34, -0.02);
        const centerDot = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.082, 16, 14)),
          customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.25 })
        );
        centerDot.position.set(0, 0, 0.14);
        wheelBogie.add(bogieBar, bogieTrim, bogieFork, centerDot);

        const rimDot = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.088, 16, 14)),
          customMat(vp, { color: 0xfb7185, emissive: 0xf43f5e, emissiveIntensity: 1.25 })
        );
        const cycloidTrail = makeTrail3D(vp, 220, 0xfb7185);
        const centerTrail = makeTrail3D(vp, 220, 0x38bdf8);
        gWheel.add(wheel, wheelBogie, rimDot);
        root.add(gWheel);

        // Studio warm key & cool rim lighting
        const warmKey = new THREE.PointLight(0xfbbf24, 0.72, 7.5);
        warmKey.position.set(1.8, 3.2, 2.8);
        const coolRim = new THREE.PointLight(0x38bdf8, 0.45, 7.2);
        coolRim.position.set(-2.4, 2.6, -2.2);
        root.add(warmKey, coolRim);

        return {
          root,
          groups: { cable: gCable, ferris: gFerris, windmill: gMill, gondola: gGondola, bungee: gBungee, wheel: gWheel },
          cabin, ferris, ferrisPods, millRotor, gPiv, springMesh, bouncePod,
          wheel, wheelBogie, wheelAO, rimDot, cycloidTrail, centerTrail, prevPhi: -1
        };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.groups) return;
        const sel = st.selected || 'cable';
        Object.entries(ctx.groups).forEach(([id, grp]) => { grp.visible = id === sel; });
        const showWheelTrails = sel === 'wheel' && st.trailMode !== 'off';
        if (ctx.cycloidTrail?.line) ctx.cycloidTrail.line.visible = showWheelTrails;
        if (ctx.centerTrail?.line) ctx.centerTrail.line.visible = showWheelTrails;

        const t = Number(st.sceneT ?? st.t ?? 0);
        if (sel === 'cable') {
          const u = 0.5 - 0.5 * Math.cos(t * 0.78);
          const cxCab = lerp(-2.0, 2.0, u);
          const cyCab = lerp(2.33, 2.83, (cxCab + 2.55) / 5.1) - 0.42;
          ctx.cabin.position.set(cxCab, cyCab, 0);
        } else if (sel === 'ferris') {
          const fAng = t * 0.72;
          ctx.ferris.rotation.z = fAng;
          for (const p of ctx.ferrisPods) p.rotation.z = -fAng;
        } else if (sel === 'windmill') {
          ctx.millRotor.rotation.z = -t * 1.25;
        } else if (sel === 'gondola') {
          ctx.gPiv.rotation.z = 0.64 * Math.sin(t * 1.9);
        } else if (sel === 'bungee') {
          const podY = 1.25 + 0.52 * Math.cos(t * 2.75);
          ctx.bouncePod.position.set(0, podY, 0);
          const topY = 2.48;
          const sLen = Math.max(0.32, topY - (podY + 0.24));
          ctx.springMesh.scale.y = sLen;
          ctx.springMesh.position.set(0, topY - sLen * 0.5, 0);
        } else if (sel === 'wheel') {
          const R = 0.56;
          const xStart = -2.6;
          const phi = (t * 1.1) % (5.2 / R);
          const wx = xStart + R * phi;
          const wy = 0.11 + R;
          ctx.wheel.position.set(wx, wy, 0);
          ctx.wheel.rotation.z = -phi;
          if (ctx.wheelBogie) ctx.wheelBogie.position.set(wx, wy, 0);
          if (ctx.wheelAO) ctx.wheelAO.position.x = wx;
          const px = xStart + R * (phi - Math.sin(phi));
          const py = 0.11 + R * (1 - Math.cos(phi));
          ctx.rimDot.position.set(px, py, 0.14);
          if (phi < ctx.prevPhi || ctx.prevPhi < 0) {
            ctx.cycloidTrail?.reset();
            ctx.cycloidTrail?.push(xStart, 0.11, 0.14);
            ctx.centerTrail?.reset();
            ctx.centerTrail?.push(xStart, wy, 0.14);
          } else if (phi !== ctx.prevPhi) {
            ctx.cycloidTrail?.push(px, py, 0.14);
            ctx.centerTrail?.push(wx, wy, 0.14);
          }
          ctx.prevPhi = phi;
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.3.1: Katı Basıncı ve Zemin Çökmesi ──
  if (code === 'FİZ.9.3.1') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.2, 3.0, 5.6], [0, 0.9, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const ramp = new THREE.Group();
        const plank = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.8, 0.12, 1.85)), pbrMat(vp, 'walnut'));
        plank.castShadow = true;
        plank.receiveShadow = true;
        const pFootGeo = vp.track(new THREE.CylinderGeometry(0.08, 0.095, 0.045, 14));
        [[-2.2, -0.78], [2.2, -0.78], [-2.2, 0.78], [2.2, 0.78]].forEach(([fx, fz]) => {
          const pf = new THREE.Mesh(pFootGeo, pbrMat(vp, 'brass'));
          pf.position.set(fx, -0.075, fz);
          ramp.add(pf);
        });
        const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.6, 0.06, 0.14)), pbrMat(vp, 'ruler'));
        rail.position.set(0, 0.09, 0.84);
        const railCapGeo = vp.track(new THREE.BoxGeometry(0.08, 0.08, 0.18));
        [-2.32, 2.32].forEach((rx) => {
          const rCap = new THREE.Mesh(railCapGeo, pbrMat(vp, 'brass'));
          rCap.position.set(rx, 0.09, 0.84);
          ramp.add(rCap);
        });

        const cradle = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.48, 0.14, 1.52)), pbrMat(vp, 'castIron'));
        cradle.position.set(0, 0.08, 0);
        cradle.castShadow = true;
        cradle.receiveShadow = true;
        addContactAO(vp, ramp, 0, 0.065, 0, 3.85, 1.75);

        [-1.65, 1.65].forEach((ax) => {
          const anvil = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.34, 1.52)), pbrMat(vp, 'castIron'));
          anvil.position.set(ax, 0.25, 0);
          anvil.castShadow = true;
          ramp.add(anvil);
        });
        addCornerBolts(THREE, (o) => vp.track(o), ramp, 1.65, 0.62, 0.43, 0.024, pbrMat(vp, 'brass'));

        // 4 vertical steel guide pins framing the compressible foam block
        const pinGeo = vp.track(new THREE.CylinderGeometry(0.020, 0.020, 0.68, 12));
        [[-1.45, -0.56], [1.45, -0.56], [-1.45, 0.56], [1.45, 0.56]].forEach(([px, pz]) => {
          const pin = new THREE.Mesh(pinGeo, pbrMat(vp, 'steel'));
          pin.position.set(px, 0.40, pz);
          pin.castShadow = true;
          ramp.add(pin);
        });

        const foam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.2, 0.56, 1.38)), pbrMat(vp, 'foam'));
        foam.position.set(0, 0.34, 0);
        foam.castShadow = true;
        foam.receiveShadow = true;

        // Machined brushed-steel load-spreader contact platen (visually encodes contact area A!)
        const platen = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.0, 0.065, 1.12)), pbrMat(vp, 'steel'));
        platen.position.set(0, 0.65, 0);
        platen.castShadow = true;
        platen.receiveShadow = true;
        [-0.36, 0.36].forEach((bx) => {
          const pBolt = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 0.025, 8)), pbrMat(vp, 'brass'));
          pBolt.position.set(bx, 0.04, 0.46);
          platen.add(pBolt);
        });
        const depthPointer = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.032, 0.11, 10)), pbrMat(vp, 'brass'));
        depthPointer.rotation.x = Math.PI / 2;
        depthPointer.position.set(0, 0.65, 0.72);
        ramp.add(depthPointer);

        const massObj = addCalibratedMass(vp, ramp, 0, 0.68, 0, 1.0, 0.72, 1.0, 0xd6b05c);

        // Dial gauge firmly mounted on cast-iron pedestal stem with knurled brass lock screw
        const gaugeStand = new THREE.Group();
        const gFoot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.22, 0.26, 0.08, 24)), pbrMat(vp, 'castIron'));
        gFoot.position.set(-1.95, 0.10, 0.48);
        gFoot.castShadow = true;
        const gStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.036, 0.040, 0.42, 18)), pbrMat(vp, 'chrome'));
        gStem.position.set(-1.95, 0.32, 0.48);
        gStem.castShadow = true;
        const gCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.072, 0.072, 0.08, 20)), pbrMat(vp, 'knurledBrass'));
        gCollar.position.set(-1.95, 0.36, 0.48);
        const gThumb = createKnurledThumbscrew(THREE, (o) => vp.track(o), pbrMat(vp, 'brass'), pbrMat(vp, 'knurledBrass'), 0.036, 0.065);
        gThumb.position.set(-1.95, 0.36, 0.54);
        // Capillary brass pressure sensor tube connecting dial gauge stand into foam cradle
        const sensorTube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 12)), pbrMat(vp, 'copper'));
        sensorTube.rotation.z = Math.PI / 2;
        sensorTube.position.set(-1.80, 0.22, 0.48);
        addContactAO(vp, ramp, -1.95, 0.065, 0.48, 0.58, 0.58);
        gaugeStand.add(gFoot, gStem, gCollar, gThumb, sensorTube);
        const gauge = addDialGauge(vp, gaugeStand, -1.95, 0.84, 0.48, 0.34, 0);

        const benchLight = new THREE.PointLight(0xf59e0b, 0.55, 3.2);
        benchLight.position.set(0, 1.85, 0.7);
        ramp.add(plank, rail, cradle, foam, platen, gaugeStand, benchLight);
        root.add(ramp);

        vp.registerDragHandle3D?.(massObj.group, {
          id: 'massDrag', controlId: 'mass', label: 'Blok Kütlesi', unit: 'kg', axis: 'y',
          min: 1, max: 20, step: 1,
          onDrag: (_pt, _vp, proj, startVal) => clamp(Math.round(startVal + proj * 14), 1, 20)
        });

        const arrG = vp.makeArrow3D(0xf59e0b, 0.032);
        const arrN = vp.makeArrow3D(0x10b981, 0.032);
        const readout = addInstrumentDisplay(vp, root, [2.15, 0.95, -0.85], 1.75, 0.56);
        return { root, ramp, foam, platen, depthPointer, block: massObj.group, gaugeNeedle: gauge.needle, arrG, arrN, readout };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.block) return;
        const rad = deg2rad(st.inclineDeg || 0);
        ctx.ramp.rotation.z = rad;
        ctx.ramp.position.set(0, 0.08 + Math.sin(rad) * 2.45, 0);
        const G = (st.mass || 8) * 10;
        const area = Math.max(0.05, st.area || 0.2);
        const N = G * Math.cos(rad);
        const P = N / area;
        const pNorm = Math.pow(clamp(P / 1200, 0, 1), 0.58);
        const sink = 0.03 + pNorm * 0.37;
        const foamH = Math.max(0.15, 0.56 - sink);
        ctx.foam.scale.y = foamH / 0.56;
        ctx.foam.position.y = 0.08 + foamH * 0.5;
        const wB = clamp(0.65 + area * 3.8, 0.72, 2.5);
        const hB = clamp(0.46 + (st.mass || 8) * 0.028, 0.46, 1.05);
        const rScale = clamp(0.84 + (st.mass || 8) * 0.016, 0.84, 1.18);
        if (ctx.platen) {
          ctx.platen.scale.set(wB, 1, 1);
          ctx.platen.position.set(0, 0.08 + foamH + 0.0325, 0);
        }
        if (ctx.depthPointer) {
          ctx.depthPointer.position.y = 0.08 + foamH + 0.0325;
        }
        ctx.block.scale.set(rScale, hB / 0.72, rScale);
        ctx.block.position.set(0, 0.08 + foamH + 0.065, 0);
        const pGaugeFrac = clamp(P / Math.max(500, (G / area) * 1.15), 0, 1);
        if (ctx.gaugeNeedle) ctx.gaugeNeedle.rotation.z = clamp(1.18 - pGaugeFrac * 2.36, -1.25, 1.25);
        const yMid = 0.08 + foamH + 0.065 + hB * 0.5;
        const by = ctx.ramp.position.y + yMid * Math.cos(rad);
        const bx = -yMid * Math.sin(rad);
        ctx.arrG.set([bx - Math.max(rScale * 0.65, wB * 0.48), Math.max(0.55, by + hB * 0.35), 0], [0, -clamp(G * 0.0085, 0.16, 1.15), 0]);
        ctx.arrN.set([bx + Math.max(rScale * 0.65, wB * 0.48), by - hB * 0.35, 0], [-Math.sin(rad) * clamp(N * 0.0085, 0.16, 1.15), Math.cos(rad) * clamp(N * 0.0085, 0.16, 1.15), 0]);
        ctx.readout?.paint(`${fmt(P, 0)}|${fmt(N, 1)}|${st.inclineDeg || 0}`, g => {
          g.textAlign = 'center';
          g.fillStyle = '#fde68a';
          g.font = '700 34px system-ui';
          g.fillText(`P: ${fmt(P, 0)} Pa`, 256, 48, 480);
          g.fillStyle = '#6ee7b7';
          g.font = '600 24px system-ui';
          g.fillText(`N: ${fmt(N, 1)} N  ·  α: ${fmt(st.inclineDeg || 0, 0)}°`, 256, 86, 480);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.3.2: Sıvı Basıncı ve Bileşik Kaplar (4 Farklı Şekilli Birleşik Kol + Sonda) ──
  if (code === 'FİZ.9.3.2') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 2.8, 6.2], [0, 1.1, 0]);
        addBench(vp, 6.2, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const cradle = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.65, 0.08, 0.75)), pbrMat(vp, 'castIron'));
        cradle.position.set(0, 0.04, 0);
        addContactAO(vp, root, 0, 0.004, 0, 4.9, 1.0);
        const footGeo = vp.track(new THREE.CylinderGeometry(0.08, 0.095, 0.04, 14));
        const boltGeo = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 6));
        for (const fx of [-2.18, 2.18]) {
          for (const fz of [-0.28, 0.28]) {
            const foot = new THREE.Mesh(footGeo, pbrMat(vp, 'brass'));
            foot.position.set(fx, 0.02, fz);
            const bolt = new THREE.Mesh(boltGeo, pbrMat(vp, 'brass'));
            bolt.position.set(fx, 0.095, fz);
            root.add(foot, bolt);
          }
        }
        const manifold = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.4, 0.24, 0.45)), pbrMat(vp, 'glass'));
        manifold.position.set(0, 0.18, 0);
        const drainBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 14)), pbrMat(vp, 'brass'));
        drainBody.rotation.z = Math.PI / 2;
        drainBody.position.set(2.28, 0.18, 0);
        const drainSpout = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.024, 0.018, 0.14, 12)), pbrMat(vp, 'brass'));
        drainSpout.position.set(2.35, 0.11, 0);
        const drainHandle = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.03, 0.03, 0.16)), pbrMat(vp, 'copper'));
        drainHandle.position.set(2.28, 0.26, 0);
        const manLiquid = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.32, 0.18, 0.38)), customMat(vp, { color: 0x06b6d4, transparent: true, opacity: 0.72, roughness: 0.08 }));
        manLiquid.position.set(0, 0.18, 0);
        root.add(cradle, manifold, drainBody, drainSpout, drainHandle, manLiquid);

        const specs = [
          { x: -1.65, rTop: 0.36, rBot: 0.36, tilt: 0 },
          { x: -0.55, rTop: 0.52, rBot: 0.22, tilt: 0 },
          { x: 0.55, rTop: 0.2, rBot: 0.2, tilt: 0.28 },
          { x: 1.65, rTop: 0.14, rBot: 0.14, tilt: 0 }
        ];
        const liqs = [];
        specs.forEach((sp) => {
          const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(sp.rBot * 1.12, sp.rBot * 1.18, 0.10, 20)), pbrMat(vp, 'brass'));
          collar.position.set(sp.x, 0.28, 0);
          const glass = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(sp.rTop, sp.rBot, 2.1, 20, 1, true)), pbrMat(vp, 'glass'));
          glass.position.set(sp.x, 1.30, 0);
          glass.rotation.z = sp.tilt;
          const liq = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(sp.rTop * 0.9, sp.rBot * 0.9, 1.7, 18)), manLiquid.material);
          liq.position.set(sp.x, 1.10, 0);
          liq.rotation.z = sp.tilt;
          root.add(collar, glass, liq);
          liqs.push(liq);
        });

        addRetortStand(vp, root, -2.55, 0, -0.35, 2.4, 1);
        const manGauge = addDialGauge(vp, root, -2.55, 2.15, -0.22, 0.26, 0);
        const ruler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 2.05, 0.02)), pbrMat(vp, 'ruler'));
        ruler.position.set(-2.18, 1.25, -0.28);

        const probe = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.12, 16, 14)), pbrMat(vp, 'glow', 0xef4444));
        const probeCollar = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.135, 0.016, 8, 20)), pbrMat(vp, 'brass'));
        probeCollar.rotation.x = Math.PI / 2;
        const probeStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 10)), pbrMat(vp, 'steel'));
        const probeLight = new THREE.PointLight(0x0ea5e9, 0.65, 3.6);
        root.add(ruler, probe, probeCollar, probeStem, probeLight);
        makeDragKnob(vp, root, {
          id: 'depthKnob', controlId: 'depth', label: 'Sonda Derinliği (h)', axis: 'y',
          x: -1.65, y: 1.0, z: 0.45,
          onDrag: (pt) => {
            const val = clamp(Math.round(((1.9 - pt.y) / 1.55) * 1.9 * 20 + 0.1) / 20, 0.1, 2.0);
            return val;
          }
        });
        return { root, manLiquid, liqs, specs, probe, probeCollar, probeStem, probeLight, gaugeNeedle: manGauge.needle };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.probe) return;
        const d = st.density || 1000;
        const g = Number(st.gravity || 10);
        const hex = d >= 10000 ? 0x94a3b8 : d >= 1200 ? 0xf59e0b : d <= 850 ? 0xfacc15 : 0x0ea5e9;
        ctx.manLiquid.material.color.setHex(hex);
        const P = (st.depth ?? 1.2) * d * g;
        const pNorm = Math.pow(clamp(P / 200000, 0, 1), 0.45);
        if (ctx.gaugeNeedle) ctx.gaugeNeedle.rotation.z = clamp(1.15 - pNorm * 2.3, -1.2, 1.2);
        const yProbe = 1.9 - clamp(((st.depth || 1.2) - 0.1) / 1.9, 0, 1) * 1.55;
        const xProbe = clamp((st.probeX ?? -4.2) * 0.35, -1.7, 1.7);
        ctx.probe.position.set(xProbe, yProbe, 0);
        if (ctx.probeCollar) ctx.probeCollar.position.set(xProbe, yProbe, 0);
        if (ctx.probeStem) ctx.probeStem.position.set(xProbe, yProbe + 0.24, 0);
        if (ctx.probeLight) {
          ctx.probeLight.position.set(xProbe, yProbe, 0.28);
          ctx.probeLight.color.setHex(hex);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.3.3: Pascal İlkesi ve Hidrolik Pres ──
  if (code === 'FİZ.9.3.3') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.70, 3.34, 6.64], [0, 1.39, 0]);
        addBench(vp, 6.4, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const pressFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.2, 0.10, 1.35)), pbrMat(vp, 'castIron'));
        pressFrame.position.y = 0.05;
        addContactAO(vp, root, 0, 0.004, 0, 4.5, 1.6);

        const pipeGlass = customMat(vp, {
          color: 0x90c1d9, transparent: true, opacity: 0.21, roughness: 0.16, depthWrite: false, side: THREE.DoubleSide
        });
        const basePipe = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.168, 0.168, 2.65, 24)), pipeGlass);
        basePipe.rotation.z = Math.PI / 2;
        basePipe.position.set(-0.05, 0.25, 0);
        basePipe.renderOrder = 4;
        const liqMat = customMat(vp, { color: 0x06b6d4, transparent: true, opacity: 0.72, roughness: 0.08 });
        const baseLiq = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 2.60, 24)), liqMat);
        baseLiq.rotation.z = Math.PI / 2;
        baseLiq.position.copy(basePipe.position);
        baseLiq.renderOrder = 3;

        const flangeL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.52, 0.54, 0.08, 24)), pbrMat(vp, 'brass'));
        flangeL.position.set(-1.3, 0.28, 0);
        const flangeR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.04, 1.06, 0.08, 28)), pbrMat(vp, 'brass'));
        flangeR.position.set(1.2, 0.28, 0);

        const cL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.45, 0.45, 1.9, 24, 1, true)), pipeGlass);
        cL.position.set(-1.3, 1.18, 0);
        const cR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.95, 0.95, 1.9, 28, 1, true)), pipeGlass);
        cR.position.set(1.2, 1.18, 0);
        cL.renderOrder = cR.renderOrder = 4;
        const machined = pbrMat(vp, 'steel');
        const brass = pbrMat(vp, 'brass');
        const wheelMat = pbrMat(vp, 'darkSteel');
        const caps = [
          { x: -1.3, radius: 0.45, tank: cL, base: flangeL },
          { x: 1.2, radius: 0.95, tank: cR, base: flangeR }
        ].map(({ x, radius, tank, base }) => {
          const rim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(radius, 0.037, 10, 36)), brass);
          rim.rotation.x = Math.PI / 2;
          rim.position.set(x, 2.13, 0);
          const foot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 1.1, radius * 1.16, 0.16, 24)), wheelMat);
          foot.position.set(x, 0.17, 0);
          const marks = [];
          for (let i = 0; i < 5; i++) {
            const mark = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.012, 0.026)), machined);
            mark.position.set(x, 0.54 + i * 0.30, radius);
            root.add(mark);
            marks.push(mark);
          }
          root.add(rim, foot);
          return { rim, foot, x, radius, marks, tank, base };
        });
        const plunger = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.058, 0.058, 0.68, 16)), machined);
        const lever = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.12, 0.12, 0.29, 18)), brass);
        lever.rotation.x = Math.PI / 2;
        root.add(plunger, lever);
        const liqL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.41, 0.41, 1, 20)), liqMat);
        const liqR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.91, 0.91, 1, 24)), liqMat);
        const pistL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 20)), pbrMat(vp, 'steel'));
        const pistR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.92, 0.92, 0.16, 24)), pbrMat(vp, 'steel'));
        const loadCartObj = makeStandardCar3D(vp, 0x2563eb, { length: 1.12, forward: '+x', contactAO: true });
        const meter = addDialGauge(vp, root, -0.05, 0.68, 0.42, 0.26, 0);
        const display = addInstrumentDisplay(vp, root, [-0.36, 2.60, -0.59], 3.26, 0.73);

        root.add(pressFrame, basePipe, baseLiq, flangeL, flangeR, cL, cR, liqL, liqR, pistL, pistR, loadCartObj.group);

        if (typeof vp.registerDragHandle3D === 'function') {
          vp.registerDragHandle3D(pistL, {
            id: 'pascalH1',
            controlId: 'h1',
            label: 'Küçük Piston İnişi (h₁)',
            unit: 'm',
            axis: 'y',
            min: 0.05,
            max: 0.5,
            step: 0.05,
            onDrag: (pt) => clamp(Math.round((1.75 - pt.y) / 1.55 * 20) / 20, 0.05, 0.5)
          });
        }

        const arrF1 = vp.makeArrow3D(0xef4444, 0.036);
        const pressLight = new THREE.PointLight(0x38bdf8, 0.60, 4.8);
        pressLight.position.set(0, 2.55, 1.25);
        root.add(pressLight);
        const arrF2 = vp.makeArrow3D(0x10b981, 0.044);
        return { root, caps, meter, display, plunger, lever, liqL, liqR, pistL, pistR, loadCar: loadCartObj.group, arrF1, arrF2 };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.pistL) return;
        const gain = st.a2 / st.a1;
        const yL = 1.75 - st.h1 * 1.55;
        const rise = st.h1 / gain;
        const yR = 0.82 + rise * 1.55;
        const pressure = st.f1 / st.a1;
        const output = pressure * st.a2;
        const side = [[st.a1, yL, ctx.liqL, ctx.pistL], [st.a2, yR, ctx.liqR, ctx.pistR]];
        ctx.caps.forEach(({ rim, foot, x, radius, marks, tank, base }, i) => {
          const [area, y, liquid, piston] = side[i];
          const scale = 1.23 * Math.sqrt(area) / radius;
          for (const part of [rim, foot, tank, base, piston, liquid]) {
            part.scale.x = scale;
            part.scale.z = scale;
          }
          liquid.scale.y = y - 0.32;
          liquid.position.set(x, (0.32 + y) * 0.5, 0);
          piston.position.set(x, y, 0);
          marks.forEach(mark => { mark.position.z = radius * scale + 0.013; });
        });
        const smallX = ctx.caps[0].x;
        const largeX = ctx.caps[1].x;
        ctx.plunger.position.set(smallX, yL + 0.4, 0);
        ctx.lever.position.set(smallX, yL + 0.76, 0);
        ctx.loadCar.position.set(largeX, yR + 0.08, 0);
        const pNorm = Math.pow(clamp(pressure / 100000, 0, 1), 0.55);
        ctx.meter.needle.rotation.z = lerp(Math.PI * 0.64, -Math.PI * 0.64, pNorm);
        const fScale = clamp((st.f1 || 200) / 500, 0.14, 1.4);
        const vectors = vp.showVectors !== false;
        ctx.arrF1.set([smallX, yL + 1.22, 0], [0, vectors ? -Math.min(0.69, 0.40 * fScale) : 0, 0]);
        ctx.arrF2.set([largeX, yR + 0.60, 0], [0, vectors ? clamp(Math.log10(1 + output) * 0.25, 0.28, 1.03) : 0, 0]);
        const reading = `P = ${fmt(pressure / 1000, 1)} kPa   ·   F₂ = ${fmt(output, 0)} N`;
        const travel = `h₂ = ${fmt(rise * 100, 2)} cm   ·   A₂/A₁ = ${fmt(gain, 1)}`;
        ctx.display.paint(`${reading}|${travel}`, g => {
          g.textAlign = 'center';
          g.fillStyle = '#e9fbff';
          g.font = '600 32px system-ui';
          g.fillText(reading, 256, 41, 484);
          g.fillStyle = '#acd9e9';
          g.font = '500 27px system-ui';
          g.fillText(travel, 256, 83, 484);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.3.4: Açık Hava Basıncı ve Torricelli Barometresi ──
  if (code === 'FİZ.9.3.4') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 2.65, 6.25], [0, 1.42, 0]);
        addBench(vp, 5.4, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const tray = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.42, 1.48, 0.08, 32)), pbrMat(vp, 'castIron'));
        tray.position.set(0, 0.04, 0);
        addContactAO(vp, root, 0, 0.004, 0, 3.1, 3.1);
        const poolMat = customMat(vp, { color: 0x94a3b8, metalness: 0.78, roughness: 0.18 });
        const basin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.3, 1.3, 0.45, 28, 1, true)), pbrMat(vp, 'glass'));
        basin.position.set(0, 0.29, 0);
        const basinRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.3, 0.028, 10, 36)), pbrMat(vp, 'brass'));
        basinRim.rotation.x = Math.PI / 2;
        basinRim.position.set(0, 0.51, 0);
        const pool = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.24, 1.24, 0.32, 26)), poolMat);
        pool.position.set(0, 0.22, 0);

        const clampHeight = 1.575;
        addRetortStand(vp, root, -1.65, 0, -0.3, 1.75, 1);
        const supportArm = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.025, 1, 14)), pbrMat(vp, 'steel'));
        root.add(supportArm);

        const pivot = new THREE.Group();
        pivot.position.set(0, 0.38, 0);
        const tube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 2.5, 22, 1, true)), pbrMat(vp, 'glass'));
        tube.position.y = 1.25;
        const tubeCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 20)), pbrMat(vp, 'brass'));
        tubeCap.position.y = 2.51;
        const scaleStrip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 2.35, 0.02)), pbrMat(vp, 'ruler'));
        scaleStrip.position.set(-0.24, 1.22, 0);
        const col = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 1, 18)), poolMat);
        const columnVert = Float32Array.from(col.geometry.attributes.position.array);
        const collar = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.153, 0.027, 10, 24)), pbrMat(vp, 'brass'));
        collar.rotation.x = Math.PI / 2;
        // Brass leveling feet under tray, bosshead clamp, Vernier meniscus ring, meniscus dome & bench aneroid barometer
        for (let f = 0; f < 4; f++) {
          const ang = (f * Math.PI) / 2 + Math.PI / 4;
          const foot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.10, 0.06, 12)), pbrMat(vp, 'brass'));
          foot.position.set(Math.cos(ang) * 1.25, 0.03, Math.sin(ang) * 1.25);
          root.add(foot);
        }
        const bossHead = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.14, 0.14)), pbrMat(vp, 'brass'));
        bossHead.position.set(-1.13, clampHeight, -0.3);
        const thumbScrew = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.035, 0.10, 10)), pbrMat(vp, 'steel'));
        thumbScrew.rotation.z = Math.PI / 2;
        thumbScrew.position.set(-1.22, clampHeight, -0.3);
        const vernierRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.165, 0.02, 8, 24)), pbrMat(vp, 'brass'));
        vernierRing.rotation.x = Math.PI / 2;
        const meniscusCap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.11, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), poolMat);
        const aneroidStand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.56, 0.10, 0.42)), pbrMat(vp, 'castIron'));
        aneroidStand.position.set(1.75, 0.05, -0.55);
        const aneroid = addDialGauge(vp, root, 1.75, 0.42, -0.55, 0.30, -0.32);

        pivot.add(tube, tubeCap, scaleStrip, col, collar, vernierRing, meniscusCap);
        root.add(tray, basin, basinRim, pool, pivot, bossHead, thumbScrew, aneroidStand);
        const readout = addInstrumentDisplay(vp, root, [1.58, 2.67, 0.18], 1.85, 0.55);
        const labLight = new THREE.PointLight(0xe2e8f0, 0.58, 4.8);
        labLight.position.set(0, 2.65, 1.25);
        root.add(labLight);
        return { root, poolMat, pivot, col, columnVert, readout, clampHeight, supportArm, collar, vernierRing, meniscusCap, aneroidNeedle: aneroid.needle, lastColumn: null };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.pivot) return;
        const isWater = Number(st.fluidRho) === 1000;
        ctx.poolMat.color.setHex(isWater ? 0x06b6d4 : 0xcbd5e1);
        ctx.poolMat.metalness = isWater ? 0.15 : 0.85;
        const { pressure, height, length, tubeLength } = barometerTube(st);
        const tilt = deg2rad(st.tiltDeg);
        ctx.pivot.rotation.z = -tilt;
        const clampOffset = ctx.clampHeight - ctx.pivot.position.y;
        ctx.collar.position.y = clampOffset / Math.cos(tilt);
        orientCylinderSegment(vp.THREE, ctx.supportArm, -1.13, ctx.clampHeight, -0.3,
          clampOffset * Math.tan(tilt), ctx.clampHeight, 0);
        const columnLength = 2.5 * length / tubeLength;
        const key = `${columnLength}/${tilt}`;
        if (ctx.lastColumn !== key) {
          const vertices = ctx.col.geometry.attributes.position;
          for (let i = 0; i < vertices.count; i++) {
            const x = ctx.columnVert[3 * i];
            const z = ctx.columnVert[3 * i + 2];
            const top = ctx.columnVert[3 * i + 1] > 0;
            const y = (top ? columnLength : 0) + x * Math.tan(tilt);
            vertices.setXYZ(i, x, y, z);
          }
          vertices.needsUpdate = true;
          ctx.col.geometry.computeVertexNormals();
          ctx.col.geometry.computeBoundingSphere();
          ctx.lastColumn = key;
        }
        if (ctx.vernierRing) ctx.vernierRing.position.y = columnLength;
        if (ctx.meniscusCap) ctx.meniscusCap.position.y = columnLength - 0.01;
        if (ctx.aneroidNeedle) ctx.aneroidNeedle.rotation.z = clamp(1.1 - ((pressure - 60000) / 60000) * 2.2, -1.25, 1.25);
        const unit = isWater ? 'm' : 'cm';
        const displayLength = value => isWater ? fmt(value, 2) : fmt(value * 100, 1);
        const heightLine = `h (dikey) · ${displayLength(height)} ${unit}`;
        const lengthLine = `L (boru boyunca) · ${displayLength(length)} ${unit}`;
        ctx.readout?.paint(`${heightLine}/${lengthLine}/${pressure}`, canvas => {
          canvas.textAlign = 'center';
          canvas.fillStyle = '#b6c7df';
          canvas.font = '600 27px system-ui';
          canvas.fillText(`${isWater ? 'Su' : 'Cıva'} · ${fmt(pressure / 1000, 1)} kPa`, 256, 31, 490);
          canvas.fillStyle = '#f8fafc';
          canvas.font = '600 25px system-ui';
          canvas.fillText(heightLine, 256, 63, 490);
          canvas.fillText(lengthLine, 256, 94, 490);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.3.6: Kaldırma Kuvvetinin Kökeni (Üst/Alt Hidrostatik Basınç Farkı) ──
  if (code === 'FİZ.9.3.6') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([4.2, 3.0, 5.4], [0, 1.2, 0]);
        addBench(vp, 5.6, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);
        const ironMat = pbrMat(vp, 'castIron');
        const darkMat = pbrMat(vp, 'darkSteel');
        const steelMat = pbrMat(vp, 'steel');
        const brassMat = pbrMat(vp, 'brass');
        const copperMat = pbrMat(vp, 'copper');
        const floorMat = customMat(vp, { color: 0x0b2538, roughness: 0.68, metalness: 0.15 });
        const addSolid = (geo, mat, x, y, z, parent = root, cast = true) => {
          const m = new THREE.Mesh(geo, mat);
          m.position.set(x, y, z);
          m.castShadow = cast;
          m.receiveShadow = true;
          parent.add(m);
          return m;
        };

        // Flanged cast-iron tank base tray, brass leveling feet, corner bolts & dark inner floor
        const tankBase = addSolid(vp.track(new THREE.BoxGeometry(3.64, 0.10, 2.44)), ironMat, 0, 0.05, 0);
        addSolid(vp.track(new THREE.BoxGeometry(3.34, 0.025, 2.14)), floorMat, 0, 0.105, 0, root, false);
        addContactAO(vp, root, 0, 0.004, 0, 3.94, 2.70);
        const footGeo = vp.track(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 14));
        const boltGeo = vp.track(new THREE.CylinderGeometry(0.03, 0.03, 0.035, 6));
        const postGeo = vp.track(new THREE.BoxGeometry(0.09, 2.62, 0.09));
        const finialGeo = vp.track(new THREE.CylinderGeometry(0.058, 0.065, 0.06, 6));
        for (const [px, pz] of [[-1.72, -1.12], [1.72, -1.12], [-1.72, 1.12], [1.72, 1.12]]) {
          addSolid(footGeo, brassMat, px * 0.99, 0.015, pz * 0.99, root, false);
          addSolid(postGeo, darkMat, px, 1.38, pz);
          addSolid(finialGeo, brassMat, px, 2.72, pz);
          addSolid(boltGeo, steelMat, px * 0.90, 0.112, pz * 1.04, root, false);
        }
        // Lower & upper perimeter tank framing rails + sleek brass rim molding
        for (const ry of [0.13, 2.66]) {
          for (const rz of [-1.12, 1.12]) addSolid(vp.track(new THREE.BoxGeometry(3.52, 0.065, 0.075)), darkMat, 0, ry, rz);
          for (const rx of [-1.72, 1.72]) addSolid(vp.track(new THREE.BoxGeometry(0.075, 0.065, 2.32)), darkMat, rx, ry, 0);
        }
        for (const rz of [-1.12, 1.12]) addSolid(vp.track(new THREE.BoxGeometry(3.38, 0.024, 0.09)), brassMat, 0, 2.70, rz, root, false);
        for (const rx of [-1.72, 1.72]) addSolid(vp.track(new THREE.BoxGeometry(0.09, 0.024, 2.18)), brassMat, rx, 2.70, 0, root, false);

        // Front-right lower brass drain spigot (offset z = 0.82 to keep arrFk clear at z = 0)
        const drainPipe = addSolid(vp.track(new THREE.CylinderGeometry(0.036, 0.036, 0.24, 12)), copperMat, 1.84, 0.24, 0.82);
        drainPipe.rotation.z = Math.PI / 2;
        addSolid(vp.track(new THREE.CylinderGeometry(0.052, 0.052, 0.11, 12)), brassMat, 1.94, 0.24, 0.82);
        const drainWheel = addSolid(vp.track(new THREE.TorusGeometry(0.082, 0.016, 8, 18)), copperMat, 1.94, 0.34, 0.82);
        drainWheel.rotation.x = Math.PI / 2;

        // Vertical graduated depth gauge bar beside front-left column
        addSolid(vp.track(new THREE.BoxGeometry(0.13, 2.26, 0.028)), pbrMat(vp, 'ruler'), -1.72, 1.24, 1.19, root, false);
        for (const by of [0.16, 2.35]) addSolid(vp.track(new THREE.BoxGeometry(0.16, 0.05, 0.08)), brassMat, -1.72, by, 1.16);
        const tickGeo = vp.track(new THREE.BoxGeometry(0.09, 0.016, 0.03));
        for (let i = 0; i <= 5; i++) {
          addSolid(tickGeo, brassMat, -1.62, 2.35 - i * 0.36, 1.19, root, false);
        }

        // Overhead arched suspension gantry & braided tether cord (z = -0.05 behind arrTop)
        for (const gx of [-1.72, 1.72]) {
          addSolid(vp.track(new THREE.CylinderGeometry(0.042, 0.048, 0.22, 12)), steelMat, gx, 2.81, -0.05);
        }
        addSolid(vp.track(new THREE.BoxGeometry(3.56, 0.075, 0.095)), darkMat, 0, 2.91, -0.05);
        addSolid(vp.track(new THREE.CylinderGeometry(0.088, 0.098, 0.16, 18)), brassMat, 0, 2.83, -0.05);
        const tetherCord = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.014, 0.014, 1, 8)),
          makeCordMat(vp, 0xcbd5e1)
        );
        tetherCord.position.set(0, 2.2, -0.05);
        root.add(tetherCord);

        // Twin hydrostatic pressure manometer dial gauges mounted on left stanchion
        const mx = -2.28;
        addSolid(vp.track(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 22)), ironMat, mx, 0.04, 0);
        addContactAO(vp, root, mx, 0.004, 0, 0.80, 0.80);
        addSolid(vp.track(new THREE.CylinderGeometry(0.042, 0.052, 2.18, 14)), steelMat, mx, 1.15, -0.10);
        addSolid(vp.track(new THREE.CylinderGeometry(0.068, 0.072, 0.06, 14)), brassMat, mx, 2.25, -0.10);
        for (const [gy, ringHex] of [[1.88, 0xef4444], [1.14, 0x10b981]]) {
          addSolid(vp.track(new THREE.BoxGeometry(0.12, 0.12, 0.18)), darkMat, mx, gy, -0.02);
          const badge = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.265, 0.022, 10, 28)), customMat(vp, { color: ringHex, roughness: 0.3, metalness: 0.35 }));
          badge.position.set(mx, gy, 0.06);
          root.add(badge);
          const cap = addSolid(vp.track(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 8)), copperMat, mx + 0.28, gy + 0.22, -0.10, root, false);
          cap.rotation.z = -0.92;
        }
        const pTopGauge = addDialGauge(vp, root, mx, 1.88, 0.06, 0.25, 0);
        const pBotGauge = addDialGauge(vp, root, mx, 1.14, 0.06, 0.25, 0);

        const tank = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.4, 2.6, 2.2)), pbrMat(vp, 'glass'));
        tank.position.y = 1.35;
        const liqMat = customMat(vp, { color: 0x0ea5e9, transparent: true, opacity: 0.32, depthWrite: false });
        const liq = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.32, 2.25, 2.12)), liqMat);
        liq.position.y = 1.225; // bottom 0.10, surface 2.35
        const menMat = customMat(vp, { color: 0x38bdf8, transparent: true, opacity: 0.62, depthWrite: false });
        for (const mz of [-1.06, 1.06]) {
          const ms = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.33, 0.028, 0.024)), menMat);
          ms.position.set(0, 2.35, mz);
          root.add(ms);
        }
        for (const mxr of [-1.66, 1.66]) {
          const ms = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.024, 0.028, 2.13)), menMat);
          ms.position.set(mxr, 2.35, 0);
          root.add(ms);
        }

        // Machined brass submersible test block with recessed waist & chamfer rim plates
        const block = new THREE.Group();
        addSolid(vp.track(new THREE.BoxGeometry(1.1, 1, 1.1)), pbrMat(vp, 'brass', 0xf59e0b), 0, 0, 0, block);
        addSolid(vp.track(new THREE.BoxGeometry(1.14, 0.14, 1.14)), darkMat, 0, 0, 0, block);
        addSolid(vp.track(new THREE.BoxGeometry(1.14, 0.09, 1.14)), darkMat, 0, 0.455, 0, block);
        addSolid(vp.track(new THREE.BoxGeometry(1.14, 0.09, 1.14)), darkMat, 0, -0.455, 0, block);
        const ribGeo = vp.track(new THREE.BoxGeometry(0.09, 0.96, 0.09));
        for (const [rx, rz] of [[-0.53, -0.53], [0.53, -0.53], [-0.53, 0.53], [0.53, 0.53]]) {
          addSolid(ribGeo, copperMat, rx, 0, rz, block, false);
        }
        const eyeRing = addSolid(vp.track(new THREE.TorusGeometry(0.095, 0.020, 8, 20)), steelMat, 0, 0.56, 0, block);

        root.add(tank, liq, block);
        const stateRef = { hBlock: 0.8 * 0.36 };
        if (typeof vp.registerDragHandle3D === 'function') {
          vp.registerDragHandle3D(block, {
            id: 'buoyancyDepth',
            controlId: 'depth',
            label: 'Üst Yüzey Derinliği (h₁)',
            unit: 'm',
            axis: 'y',
            min: 0.2,
            max: 2.2,
            step: 0.1,
            onDrag: (pt) => clamp(Math.round(((2.35 - (pt.y + stateRef.hBlock * 0.5)) / 0.36) * 10) / 10, 0.2, 2.2)
          });
        }
        const arrTop = vp.makeArrow3D(0xef4444, 0.036);
        const arrBot = vp.makeArrow3D(0x10b981, 0.042);
        const arrFk = vp.makeArrow3D(0xf59e0b, 0.044);
        const arrLT = vp.makeArrow3D(0x38bdf8, 0.020);
        const arrRT = vp.makeArrow3D(0x38bdf8, 0.020);
        const arrL = vp.makeArrow3D(0x38bdf8, 0.024);
        const arrR = vp.makeArrow3D(0x38bdf8, 0.024);
        const arrLB = vp.makeArrow3D(0x38bdf8, 0.020);
        const tankLight = new THREE.PointLight(0x38bdf8, 0.62, 4.8);
        tankLight.position.set(0, 2.65, 1.35);
        root.add(tankLight);
        const arrRB = vp.makeArrow3D(0x38bdf8, 0.020);
        return { root, tankBase, block, eyeRing, liqMat, menMat, tetherCord, pTopNeedle: pTopGauge?.needle, pBotNeedle: pBotGauge?.needle, stateRef, arrTop, arrBot, arrFk, arrLT, arrRT, arrL, arrR, arrLB, arrRB };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.block) return;
        const rhoL = clamp(Number(st.rhoL ?? 1000), 700, 1600);
        const depth = clamp(Number(st.depth ?? 0.8), 0.2, 2.2);
        const H = clamp(Number(st.blockH ?? 0.8), 0.4, 1.5);
        const area = clamp(Number(st.area ?? 0.5), 0.2, 1.0);

        const liqHex = rhoL >= 1200 ? 0x8b5cf6 : rhoL <= 850 ? 0xeab308 : 0x0ea5e9;
        ctx.liqMat.color.setHex(liqHex);
        if (ctx.menMat) ctx.menMat.color.setHex(liqHex);

        const surfY = 2.35;
        const visY = 0.36;
        const hBlock = H * visY;
        const wBlock = 0.95 * Math.sqrt(area);
        const halfW = 0.55 * wBlock;
        ctx.stateRef.hBlock = hBlock;
        ctx.block.scale.set(wBlock, hBlock, wBlock);
        ctx.eyeRing.scale.set(1 / wBlock, 1 / hBlock, 1 / wBlock);
        const cy = surfY - (depth + H * 0.5) * visY;
        ctx.block.position.set(0, cy, 0);

        if (ctx.tetherCord) {
          const yStart = cy + hBlock * 0.5 + 0.06;
          const yEnd = 2.75;
          const len = Math.max(0.04, yEnd - yStart);
          ctx.tetherCord.scale.set(1, len, 1);
          ctx.tetherCord.position.set(0, (yStart + yEnd) * 0.5, -0.05);
        }
        const pMax = 3.7 * 1600;
        if (ctx.pTopNeedle) ctx.pTopNeedle.rotation.z = 2.0 - clamp((depth * rhoL) / pMax, 0, 1) * 4.0;
        if (ctx.pBotNeedle) ctx.pBotNeedle.rotation.z = 2.0 - clamp(((depth + H) * rhoL) / pMax, 0, 1) * 4.0;

        // Unified head scale: fBotLen - fTopLen === fKLen at every depth, never exiting liquid or tank floor
        const unitH = 0.24 * Math.pow((rhoL * area) / 1600, 0.32);
        const show = vp.showVectors !== false ? 1 : 0;
        const fTopLen = depth * unitH * show;
        const fBotLen = (depth + H) * unitH * show;
        const fKLen = H * unitH * show;

        ctx.arrTop.set([0, cy + hBlock * 0.5 + fTopLen, 0], [0, -fTopLen, 0]);
        ctx.arrBot.set([0, cy - hBlock * 0.5 - fBotLen, 0], [0, fBotLen, 0]);
        ctx.arrFk.set([2.15, cy - fKLen * 0.5, 0], [0, fKLen, 0]);

        const pairs = [
          [0.2, ctx.arrLT, ctx.arrRT],
          [0.5, ctx.arrL, ctx.arrR],
          [0.8, ctx.arrLB, ctx.arrRB]
        ];
        for (const [frac, leftArr, rightArr] of pairs) {
          const yHere = surfY - (depth + H * frac) * visY;
          const lat = (depth + H * frac) * unitH * 0.55 * show;
          leftArr.set([-halfW - lat, yHere, 0], [lat, 0, 0]);
          rightArr.set([halfW + lat, yHere, 0], [-lat, 0, 0]);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.4.1 / 9.4.2 / 9.4.3 / 9.4.4 / 9.4.5: Isı ve Sıcaklık Deney Setleri ──
  if (code === 'FİZ.9.4.1' || code === 'FİZ.9.4.4') {
    const isDual = code === 'FİZ.9.4.1';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.8, 3.0, 5.4], [0, 1.0, 0]);
        addBench(vp, 6.2, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);
        const heatLight = new THREE.PointLight(0xf97316, 0.62, 4.8);
        heatLight.position.set(0, 2.45, 1.25);
        root.add(heatLight);

        if (isDual) {
          [-1.35, 1.35].forEach((bx) => {
            const plate = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.84, 0.90, 0.14, 24)), pbrMat(vp, 'castIron'));
            plate.position.set(bx, 0.07, 0);
            const trim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.82, 0.025, 10, 30)), pbrMat(vp, 'brass'));
            trim.rotation.x = Math.PI / 2;
            trim.position.set(bx, 0.14, 0);
            addContactAO(vp, root, bx, 0.004, 0, 2.0, 2.0);
            root.add(plate, trim);
          });
          const bA = addBeakerWithFluid(vp, root, -1.35, 0.16, 0, 0.72, 1.5, 0x0ea5e9);
          const bB = addBeakerWithFluid(vp, root, 1.35, 0.16, 0, 0.72, 1.5, 0x0ea5e9);
          addRetortStand(vp, root, -2.55, 0, 0, 2.15, 1);
          addRetortStand(vp, root, 2.55, 0, 0, 2.15, -1);
          const thA = makeThermometerStem(vp, root, -2.28, 0.06, 0.18, 1.55);
          const thB = makeThermometerStem(vp, root, 2.28, 0.06, 0.18, 1.55);
          return { root, bA, bB, mercA: thA.mercury, mercB: thB.mercury };
        }
        const calBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.24, 1.32, 0.12, 28)), pbrMat(vp, 'castIron'));
        calBase.position.set(0, 0.06, 0);
        addContactAO(vp, root, 0, 0.004, 0, 2.8, 2.8);
        const outer = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(1.15, 1.15, 1.7, 28, 1, true)),
          customMat(vp, { color: 0x94a3b8, transparent: true, opacity: 0.35, roughness: 0.25 })
        );
        outer.position.set(0, 0.95, 0);
        const lidRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.15, 0.045, 10, 36)), pbrMat(vp, 'brass'));
        lidRing.rotation.x = Math.PI / 2;
        lidRing.position.set(0, 1.80, 0);
        const b = addBeakerWithFluid(vp, root, 0, 0.12, 0, 0.98, 1.65, 0x3b82f6);
        const hotBlkMat = customMat(vp, { color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.4, roughness: 0.28, metalness: 0.35 });
        const hotBlk = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.65, 0.55, 0.65)), hotBlkMat);
        hotBlk.position.set(0, 0.5, 0);
        addRetortStand(vp, root, -1.75, 0, 0, 2.2, 1);
        const calGauge = addDialGauge(vp, root, -1.75, 1.98, 0.12, 0.26, 0);
        const calDisplay = addInstrumentDisplay(vp, root, [1.73, 2.56, -.47], 1.96, .79);
        root.add(calBase, outer, lidRing, hotBlk);
        return { root, b, hotBlk, hotBlkMat, calNeedle: calGauge.needle, calDisplay };
      },
      update3D(vp, ctx, st) {
        if (isDual) {
          const { tA, tB } = liquidHeating(st);
          const mA = clamp(Number(st.mA || 1.0), 0.3, 3.0);
          const mB = clamp(Number(st.mB || 1.0), 0.3, 3.0);
          const fHA = lerp(0.55, 1.28, (mA - 0.3) / 2.7);
          const fHB = lerp(0.55, 1.28, (mB - 0.3) / 2.7);
          ctx.bA.fluid.scale.y = fHA;
          ctx.bA.fluid.position.y = 0.22 + fHA * 0.5;
          ctx.bB.fluid.scale.y = fHB;
          ctx.bB.fluid.position.y = 0.22 + fHB * 0.5;
          const hA = clamp((tA - 10) / 150, 0.08, 1.0) * 1.44;
          const hB = clamp((tB - 10) / 150, 0.08, 1.0) * 1.44;
          ctx.mercA.scale.y = hA;
          ctx.mercA.position.y = 0.28 + hA * 0.5;
          ctx.mercB.scale.y = hB;
          ctx.mercB.position.y = 0.28 + hB * 0.5;
          ctx.bA.fluidMat.color.setHSL(lerp(0.55, 0.04, clamp((tA - 20) / 100, 0, 1)), 0.85, 0.52);
          ctx.bB.fluidMat.color.setHSL(lerp(0.55, 0.04, clamp((tB - 20) / 100, 0, 1)), 0.85, 0.52);
        } else {
          const { Td, curT1, curT2 } = calorimeter(st);
          const fH = lerp(0.55, 1.38, clamp(((Number(st.m2 || 2.0)) - 0.5) / 2.5, 0, 1));
          ctx.b.fluid.scale.y = fH;
          ctx.b.fluid.position.y = 0.18 + fH * 0.5;
          const blkS = lerp(0.72, 1.28, clamp(((Number(st.m1 || 1.0)) - 0.5) / 2.5, 0, 1));
          if (ctx.hotBlk) ctx.hotBlk.scale.setScalar(blkS);
          if (ctx.calNeedle) ctx.calNeedle.rotation.z = clamp(1.15 - ((curT2 - 5) / 95) * 2.3, -1.25, 1.25);
          ctx.hotBlkMat.color.setHSL(lerp(0.6, 0.02, clamp((curT1 - 15) / 80, 0, 1)), 0.85, 0.52);
          ctx.hotBlkMat.emissive.setHSL(lerp(0.6, 0.02, clamp((curT1 - 15) / 80, 0, 1)), 0.85, 0.35);
          ctx.b.fluidMat.color.setHSL(lerp(0.6, 0.06, clamp((curT2 - 15) / 80, 0, 1)), 0.82, 0.52);
          ctx.calDisplay?.paint(`${curT1.toFixed(1)}/${curT2.toFixed(1)}/${Td.toFixed(1)}`, (g) => {
            g.font = '600 30px system-ui';
            g.fillStyle = '#f87171';
            g.fillText(`Sıcak: ${fmt(curT1, 1)} °C`, 22, 46, 465);
            g.fillStyle = '#38bdf8';
            g.fillText(`Soğuk: ${fmt(curT2, 1)} °C`, 22, 92, 465);
            g.fillStyle = '#34d399';
            drawRichCtxText(g, `Denge T_d: ${fmt(Td, 1)} °C`, 22, 138, 465);
          });
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  if (code === 'FİZ.9.4.2') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.2, 3.2, 6.4], [0, 1.0, 0]);
        addBench(vp, 7.6, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        addLabPowerSupply(vp, root, -3.1, 0, 0.52, 0.32);
        addRetortStand(vp, root, -2.75, 0, -0.52, 2.25, 1);
        const railBar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 5.2, 12)), pbrMat(vp, 'steel'));
        railBar.rotation.z = Math.PI / 2;
        railBar.position.set(0.1, 1.98, -0.45);
        root.add(railBar);

        const items = HEAT_SAMPLES.map((sample, i) => {
          const x = -1.65 + i * 1.2;
          const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.98, 0.12, 0.98)), pbrMat(vp, 'castIron'));
          base.position.set(x, 0.06, 0);
          addContactAO(vp, root, x, 0.004, 0, 1.2, 1.2);
          const ceramicPad = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.38, 0.40, 0.05, 22)), pbrMat(vp, 'ceramic'));
          ceramicPad.position.set(x, 0.14, 0);
          const coilRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.28, 0.025, 8, 24)), pbrMat(vp, 'glow', 0xf97316));
          coilRing.rotation.x = Math.PI / 2;
          coilRing.position.set(x, 0.17, 0);
          root.add(base, ceramicPad, coilRing);
          if (i === 0) {
            addBeakerWithFluid(vp, root, x, 0.17, 0, 0.35, 0.72, 0x06b6d4);
          } else {
            const block = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.34, 0.36, 0.65, 22)),
              customMat(vp, { color: sample.color, roughness: 0.30, metalness: 0.35 }));
            block.position.set(x, 0.50, 0);
            block.castShadow = true;
            root.add(block);
          }
          const therm = makeThermometerStem(vp, root, x, 0.12, -0.45, 1.75);
          const clampRing = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.09, 0.14)), pbrMat(vp, 'brass'));
          clampRing.position.set(x, 1.98, -0.45);
          root.add(clampRing);
          const display = addInstrumentDisplay(vp, root, [x, 0.32, 0.66], 0.99, 0.35);
          return { bar: therm.mercury, sample, display };
        });

        addBindingPostPair(vp, root, -2.0, -1.75, 0.12, 0.42);
        addJumperCable(vp, root, [-3.35, 0.14, 0.85], [-2.0, 0.24, 0.42], 0.18, 0xef4444);
        addJumperCable(vp, root, [-3.18, 0.14, 0.85], [-1.75, 0.24, 0.42], 0.22, 0x1e293b);
        const heatLight = new THREE.PointLight(0xf97316, 0.65, 5.4);
        heatLight.position.set(0.1, 2.45, 1.35);
        root.add(heatLight);
        return { root, items };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.items) return;
        const power = st.power ?? 400;
        const mass = st.mass || 1;
        const Q = power * (st.timeS ?? 0);
        const maxTemp = Math.max(100, Math.ceil(sampleTemperature(HEAT_SAMPLES[3], mass, power * 150) / 100) * 100);
        const scale = TEMPERATURE_SCALES[st.tempScale] ?? TEMPERATURE_SCALES['°C'];
        ctx.items.forEach((it, index) => {
          const sample = it.sample ?? HEAT_SAMPLES[index];
          const temperature = sampleTemperature(sample, mass, Q);
          const h = lerp(0.12, 1.56, clamp((temperature - 20) / (maxTemp - 20), 0, 1));
          it.bar.scale.y = h;
          it.bar.position.y = 0.28 + h * 0.5;
          const reading = `${fmt(scale.convert(temperature), 1)} ${scale.unit}`;
          it.display?.paint(reading, g => {
            g.textAlign = 'center';
            g.fillStyle = sample.color;
            g.font = '600 37px system-ui';
            g.fillText(sample.name, 256, 58, 420);
            g.fillStyle = '#f6fbff';
            g.font = '700 51px system-ui';
            g.fillText(reading, 256, 126, 435);
          });
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  if (code === 'FİZ.9.4.3') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.6, 2.8, 5.2], [0, 1.0, 0]);
        addBench(vp, 5.4, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const burnerBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.45, 0.55, 0.14, 24)), pbrMat(vp, 'castIron'));
        burnerBase.position.y = 0.07;
        addContactAO(vp, root, 0, 0.004, 0, 1.4, 1.4);
        const nozzle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.12, 0.15, 0.32, 18)), pbrMat(vp, 'brass'));
        nozzle.position.y = 0.24;
        const flame = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.22, 0.36, 16)), pbrMat(vp, 'glow', 0xf97316));
        flame.position.y = 0.52;
        const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.92, 0.04, 10, 28)), pbrMat(vp, 'darkSteel'));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.62;
        const gauze = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.90, 0.90, 0.02, 24)), pbrMat(vp, 'steel'));
        gauze.position.y = 0.62;
        addRetortStand(vp, root, -1.65, 0, 0, 2.55, 1);
        const b = addBeakerWithFluid(vp, root, 0, 0.64, 0, 0.85, 1.75, 0x06b6d4);
        const ice = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.75, 0.65, 0.75)), pbrMat(vp, 'glass', 0xe0f2fe));
        ice.position.y = 1.25;
        const steamDots = Array.from({ length: 10 }, () => {
          const s = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.06, 10, 8)), customMat(vp, { color: 0xe2e8f0, transparent: true, opacity: 0.7 }));
          root.add(s);
          return s;
        });
        const burnerLight = new THREE.PointLight(0xf97316, 0.72, 4.2);
        burnerLight.position.set(0, 0.85, 0.85);
        root.add(burnerBase, nozzle, flame, ring, gauze, ice, burnerLight);
        const phaseDisplay = addInstrumentDisplay(vp, root, [1.56, 2.68, -.5], 1.96, .79);
        return { root, b, ice, steamDots, flame, burnerLight, phaseDisplay };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.ice) return;
        const { T, phase, fIce, fWater, fSteam } = solveWaterPhase(st.mass, st.qKJ);
        const iceS = Math.cbrt(Math.max(0.02, fIce));
        ctx.ice.visible = fIce > 0.02;
        ctx.ice.scale.setScalar(iceS);
        const fluidH = 1.25 * fWater;
        ctx.b.fluid.visible = fWater > 0.01;
        ctx.b.fluid.scale.y = Math.max(0.02, fluidH);
        ctx.b.fluid.position.y = 0.70 + fluidH * 0.5;
        // Ground ice at beaker bottom when solid, float on water surface during melting
        const iceBottomY = fWater > 0.04 ? Math.max(0.70, 0.70 + fluidH - 0.45 * iceS) : 0.70;
        ctx.ice.position.y = iceBottomY + 0.325 * iceS;
        const t = Number(st.t || 0);
        if (ctx.flame) ctx.flame.scale.set(1, 0.9 + Math.sin(t * 14) * 0.14, 1);
        if (ctx.burnerLight) ctx.burnerLight.intensity = 0.58 + Math.sin(t * 14) * 0.14;
        ctx.steamDots.forEach((d, idx) => {
          d.visible = fSteam > 0.01;
          const u = (t * 0.65 + idx * 0.1) % 1;
          d.position.set(Math.sin(idx * 2.1 + u * 4) * 0.45, 1.45 + u * 1.4, Math.cos(idx * 1.7) * 0.35);
        });
        ctx.phaseDisplay?.paint(`${T.toFixed(1)}/${phase}`, (g) => {
          g.font = '600 32px system-ui';
          g.fillStyle = T <= 0 ? '#7dd3fc' : T >= 100 ? '#fbbf24' : '#60a5fa';
          g.fillText(`Sıcaklık: ${fmt(T, 1)} °C`, 22, 54, 465);
          g.fillStyle = '#e2e8f0';
          g.fillText(`${phase.split(' (')[0]}`, 22, 112, 465);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.9.4.5: Isı Aktarım Yolları (0: İletim Çubuğu, 1: Konveksiyon Tankı, 2: Işıma Fanusu) ──
  if (code !== 'FİZ.9.4.5') return null;
  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0, 3.0, 5.8], [0, 1.0, 0]);
      addBench(vp, 6.4, 2.8, 0);
      const root = new THREE.Group();
      vp.simRoot.add(root);

      const g0 = new THREE.Group();
      addLabPowerSupply(vp, g0, -2.55, 0, 0.78, 0.42);
      const hotGroup = new THREE.Group();
      const hotStand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.05, 0.10, 1.05)), pbrMat(vp, 'castIron'));
      hotStand.position.set(0, 0.05, -0.15);
      const hotBlk = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.86, 1.15, 0.86)), pbrMat(vp, 'glow', 0xef4444));
      hotBlk.position.set(0, 0.68, -0.15);
      hotGroup.add(hotStand, hotBlk);
      hotGroup.position.x = -1.95;

      const coldGroup = new THREE.Group();
      const coldStand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.05, 0.10, 1.05)), pbrMat(vp, 'castIron'));
      coldStand.position.set(0, 0.05, -0.15);
      const coldBlk = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.86, 1.15, 0.86)), customMat(vp, { color: 0x3b82f6, roughness: 0.28, metalness: 0.25 }));
      coldBlk.position.set(0, 0.68, -0.15);
      coldGroup.add(coldStand, coldBlk);
      // Insulated enclosures with a recessed heat indicator and removable vented panels.
      const housing=pbrMat(vp,'darkSteel'), trim=pbrMat(vp,'steel');
      const panel=vp.track(new THREE.BoxGeometry(.91,.075,.93));
      const vent=vp.track(new THREE.BoxGeometry(.55,.048,.04));
      const spine=vp.track(new THREE.BoxGeometry(.075,1.14,.93));
      const fastener=vp.track(new THREE.CylinderGeometry(.026,.026,.03,12));
      for(const unit of [hotGroup,coldGroup]){
        for(const h of [.146,1.235]){
          const lid=new THREE.Mesh(panel,housing);
          lid.position.set(0,h,-.15); unit.add(lid);
        }
        for(const x of [-.39,.39]){
          const edge=new THREE.Mesh(spine,trim);
          edge.position.set(x,.68,-.15); unit.add(edge);
          for(const y of [.25,1.11]){
            const pin=new THREE.Mesh(fastener,housing);
            pin.position.set(x,y,.318); pin.rotation.x=Math.PI/2;unit.add(pin);
          }
        }
        for(let j=0;j<8;j++){
          const slat=new THREE.Mesh(vent,housing);
          slat.position.set(0,.31+j*.107,.292);unit.add(slat);
        }
      }
      coldGroup.position.x = 2.05;

      const rod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.15, 0.15, 1.0, 20)), pbrMat(vp, 'copper'));
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0.05, 0.68, -0.15);
      const condSensors = [-0.6, 0, 0.6].map((frac) => {
        const sGrp = new THREE.Group();
        const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.20, 0.20, 0.08, 18)), pbrMat(vp, 'brass'));
        collar.rotation.z = Math.PI / 2;
        collar.position.set(0, 0.68, -0.15);
        const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.03, 0.04, 0.62, 12)), pbrMat(vp, 'castIron'));
        post.position.set(0, 0.34, -0.15);
        const miniGauge = addDialGauge(vp, sGrp, 0, 1.08, -0.15, 0.17, 0);
        sGrp.add(collar, post);
        g0.add(sGrp);
        return { grp: sGrp, needle: miniGauge.needle, frac };
      });
      addJumperCable(vp, g0, [-2.75, 0.14, 1.15], [-2.15, 0.22, 0.28], 0.16, 0xef4444);
      addJumperCable(vp, g0, [-2.55, 0.14, 1.15], [-1.75, 0.22, 0.28], 0.20, 0x1e293b);
      g0.add(hotGroup, coldGroup, rod);

      const g1 = new THREE.Group();
      const convPad = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.32, 1.38, 0.12, 28)), pbrMat(vp, 'castIron'));
      convPad.position.set(0, 0.06, 0);
      addContactAO(vp, g1, 0, 0.004, 0, 2.9, 2.9);
      const tank = addBeakerWithFluid(vp, g1, 0, 0.14, 0, 1.2, 1.75, 0x06b6d4);
      addRetortStand(vp, g1, -1.85, 0, 0, 2.25, 1);
      const convBeads = Array.from({ length: 12 }, (_, idx) => {
        const s = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.08, 10, 8)), pbrMat(vp, 'glow', idx % 2 === 0 ? 0xef4444 : 0x38bdf8));
        g1.add(s);
        return s;
      });
      g1.add(convPad);
      void tank;

      const g2 = new THREE.Group();
      const domePlate = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.56, 1.62, 0.10, 32)), pbrMat(vp, 'castIron'));
      domePlate.position.y = 0.05;
      const sealRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.45, 0.032, 10, 42)), pbrMat(vp, 'brass'));
      sealRing.rotation.x = Math.PI / 2;
      sealRing.position.y = 0.10;
      addContactAO(vp, g2, 0, 0.004, 0, 3.4, 3.4);
      const dome = new THREE.Mesh(vp.track(new THREE.SphereGeometry(1.45, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.5)), pbrMat(vp, 'glass'));
      dome.position.y = 0.10;
      addOpticalPost(vp, g2, -0.7, 0.10, 0, 0.55);
      const irBulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.26, 20, 16)), pbrMat(vp, 'glow', 0xf97316));
      irBulb.position.set(-0.7, 0.68, 0);
      const irWaves = Array.from({ length: 3 }, () => {
        const r = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.22, 0.012, 8, 24)),
          customMat(vp, { color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.0, transparent: true, opacity: 0.75 })
        );
        r.rotation.y = Math.PI / 2;
        g2.add(r);
        return r;
      });
      addOpticalPost(vp, g2, 0.75, 0.10, 0, 0.52);
      const targetPl = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.75, 0.75)), pbrMat(vp, 'darkSteel'));
      targetPl.position.set(0.75, 0.68, 0);
      const radGauge = addDialGauge(vp, g2, 0.92, 0.68, 0, 0.22, Math.PI / 2);
      g2.add(domePlate, sealRing, dome, irBulb, targetPl);

      const heatLight = new THREE.PointLight(0xf97316, 0.68, 4.8);
      heatLight.position.set(0, 2.15, 1.25);
      root.add(g0, g1, g2, heatLight);
      return { root, g0, g1, g2, heatLight, hotGroup, coldGroup, hotBlk, rod, condSensors, convBeads, irBulb, irWaves, radNeedle: radGauge.needle };
    },
    update3D(vp, ctx, st) {
      if (!ctx?.g0) return;
      const mode = clamp(Math.round(Number(st.modeIdx) || 0), 0, 2);
      const t = Number(st.t || 0);
      const hotFrac = clamp(((Number(st.tHot || 600)) - 340) / 760, 0, 1);
      if (ctx.heatLight) ctx.heatLight.intensity = 0.45 + hotFrac * 0.65;
      ctx.g0.visible = mode === 0;
      ctx.g1.visible = mode === 1;
      ctx.g2.visible = mode === 2;
      if (mode === 0) {
        const halfSpan = clamp(1.15 + (st.length || 0.5) * 0.95, 1.30, 2.05);
        ctx.hotGroup.position.x = -halfSpan;
        ctx.coldGroup.position.x = halfSpan;
        const rodLen = Math.max(1.2, halfSpan * 2 - 0.75);
        ctx.rod.scale.y = rodLen;
        ctx.rod.position.x = 0;
        ctx.rod.material.color.setHex((st.kMat || 401) > 300 ? 0xc86e44 : (st.kMat || 401) > 100 ? 0xd8dfe8 : 0x64748b);
        if (ctx.hotBlk?.material) ctx.hotBlk.material.emissiveIntensity = 0.25 + hotFrac * 1.55;
        const kBoost = clamp((st.kMat || 401) / 401, 0.2, 1.0);
        ctx.condSensors?.forEach((s, idx) => {
          s.grp.position.x = s.frac * (rodLen * 0.6);
          const localHeat = clamp(hotFrac * (0.88 - idx * 0.26) * (0.45 + 0.55 * kBoost), 0.05, 1.0);
          s.needle.rotation.z = clamp(1.1 - localHeat * 2.2, -1.2, 1.2);
        });
      } else if (mode === 1) {
        const cSpd = 0.8 + hotFrac * 2.4;
        ctx.convBeads.forEach((b, i) => {
          const side = i < 6 ? -1 : 1;
          const ang = (t * cSpd + i * 0.9) % (Math.PI * 2);
          b.position.set(side * (0.48 - 0.34 * Math.cos(ang)), 0.92 + 0.55 * Math.sin(ang), 0);
        });
      } else {
        ctx.irBulb.material.emissiveIntensity = 0.4 + hotFrac * 1.4;
        ctx.irWaves?.forEach((w, idx) => {
          const u = (t * (0.9 + hotFrac * 1.4) + idx / 3) % 1;
          w.position.set(lerp(-0.52, 0.65, u), 0.68, 0);
          w.scale.setScalar(0.55 + u * 0.95);
          w.material.opacity = (1 - u) * 0.78;
        });
        if (ctx.radNeedle) ctx.radNeedle.rotation.z = clamp(1.1 - hotFrac * 2.2, -1.2, 1.2);
      }
    },
    render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
  };
}
