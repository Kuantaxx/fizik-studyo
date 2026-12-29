/**
 * Bespoke, 100% Content-Matched 3D Apparatus Rigs — 11. Sınıf (14 non-native codes)
 */
import {
  clamp,
  deg2rad,
  pbrMat,
  customMat,
  makeCordMat,
  addBench,
  orientCylinderSegment,
  makeHelixSpring,
  makeBarMagnet,
  addBeakerWithFluid,
  addContactAO,
  addOpticalPost,
  addInsulatedPedestal,
  addDialGauge,
  addCalibratedMass,
  addLabPowerSupply,
  addJumperCable,
  addOpticalLantern,
  addOpticsLens,
  addBindingPostPair,
  addInstrumentDisplay,
  makeStandardCar3D
} from './rigs3d_helpers.js';
import { CONST, fmt, solveDryFriction, solveOptics, bankedTurnBalance, inductionCoilState, periscopeRay, sphericalMirrorSurface, sphericalMirrorRays, apparentDepthState } from './math.js';

function addPeriscopeCutaway(vp, parent) {
  const { THREE } = vp;
  const root = new THREE.Group();
  parent.add(root);
  const box = (w, h, d, mat, x, y, z, group = root) => {
    const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const metal = pbrMat(vp, 'darkSteel');
  const lip = pbrMat(vp, 'brass');
  const steel = pbrMat(vp, 'steel');
  const mirrorMat = customMat(vp, { color: 0xbbf3ff, metalness: 0.76, roughness: 0.24 });
  const upperHood = new THREE.Group();
  const lowerHood = new THREE.Group();
  root.add(upperHood, lowerHood);
  for (const [hood, sign] of [[upperHood, -1], [lowerHood, 1]]) {
    box(1.46, 0.97, 0.10, metal, sign * 0.26, 0, -0.39, hood);
    box(1.46, 0.075, 0.77, steel, sign * 0.26, -sign * 0.45, -0.03, hood);
    box(0.085, 0.91, 0.75, metal, -sign * 0.45, 0, -0.05, hood);
    box(0.08, 0.92, 0.11, lip, sign * 0.97, 0, 0.34, hood);
  }
  const mirroredPlate = hood => {
    const rotor = new THREE.Group();
    hood.add(rotor);
    box(1.20, 0.055, 0.66, steel, 0, 0, 0, rotor);
    box(1.15, 0.025, 0.61, mirrorMat, 0, hood === upperHood ? -0.037 : 0.037, 0, rotor);
    const pin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 22)), lip);
    pin.rotation.x = Math.PI / 2;
    pin.position.z = 0.34;
    hood.add(pin);
    return rotor;
  };
  const upperMirror = mirroredPlate(upperHood);
  const lowerMirror = mirroredPlate(lowerHood);
  lowerMirror.rotation.z = -Math.PI / 4;
  const back = box(0.91, 1, 0.085, metal, 0, 1.92, -0.39);
  const guides = [-0.46, 0.46].map(x => box(0.075, 1, 0.72, steel, x, 1.92, -0.04));
  box(0.92, 0.10, 0.72, metal, 0, 0.05, -0.12);
  const support = box(0.10, 1, 0.10, steel, 0, 0.6, -0.40);
  const barrier = box(0.68, 1, 0.63, pbrMat(vp, 'castIron'), -1.25, 0.5, -0.06);
  const target = box(0.24, 0.44, 0.16, pbrMat(vp, 'glow', 0xfbbf24), -2.82, 2.75, 0.10);
  const targetPost = box(0.08, 1, 0.08, steel, -2.82, 1.0, 0.08);
  const observer = new THREE.Group();
  const eyeRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.20, 0.035, 10, 28)), lip);
  eyeRing.rotation.y = Math.PI / 2;
  observer.add(eyeRing);
  root.add(observer);
  const readout = addInstrumentDisplay(vp, root, [2.25, 2.82, 0.02], 1.94, 0.79);
  const beams = [0xf2605d, 0x37cce1].map(color =>
    Array.from({ length: 3 }, () => vp.makeArrow3D(color, 0.023, { overlay: true }))
  );
  return { root, upperHood, lowerHood, upperMirror, back, guides, support, barrier, target, targetPost, observer, beams, readout };
}

function renderPeriscopeCutaway(rig, state, visible) {
  rig.root.visible = visible;
  if (!visible) {
    rig.beams.flat().forEach(ray => { ray.group.visible = false; });
    return;
  }
  const tilt = Math.max(30, Math.min(60, state.mirrorTilt ?? 45));
  const angle = deg2rad(tilt);
  const height = Math.max(1.8, Math.min(3.4, state.tubeHeight ?? 2.6));
  const scale = 0.68, center = 1.81;
  const top = center + height * scale / 2, bottom = center - height * scale / 2;
  rig.upperHood.position.y = top;
  rig.lowerHood.position.y = bottom;
  rig.upperMirror.rotation.z = -angle;
  rig.target.position.y = top;
  rig.targetPost.position.y = (top - 0.20) / 2;
  rig.targetPost.scale.y = top - 0.20;
  rig.observer.position.set(2.6, bottom, 0.10);
  rig.support.scale.y = bottom - 0.39;
  rig.support.position.y = rig.support.scale.y / 2;
  rig.barrier.scale.y = top - 0.42;
  rig.barrier.position.y = rig.barrier.scale.y / 2;
  for (const panel of [rig.back, ...rig.guides]) {
    panel.scale.y = height * scale - 0.86;
    panel.position.y = center;
  }

  rig.beams.forEach(([incoming, inner, outgoing], index) => {
    const { first, second, down, exit, hitsLower } = periscopeRay(angle, height, index === 0 ? 0.20 : -0.20);
    const shoot = (ray, a, b) => ray.set([a[0] * scale, center + a[1] * scale, 0.10],
      [(b[0] - a[0]) * scale, (b[1] - a[1]) * scale, 0]);
    shoot(incoming, [-4.15, first[1]], first);
    if (hitsLower) {
      shoot(inner, first, second);
      const toEye = (3.82 - second[0]) / exit[0];
      shoot(outgoing, second, [3.82, second[1] + toEye * exit[1]]);
    } else {
      const wallX = Math.sign(down[0]) * 0.68;
      const toWall = (wallX - first[0]) / down[0];
      const toFloor = (-height / 2 - 0.68 - first[1]) / down[1];
      const limit = Math.max(0, Math.min(toWall, toFloor));
      shoot(inner, first, [first[0] + limit * down[0], first[1] + limit * down[1]]);
      outgoing.group.visible = false;
    }
  });

  const deviation = Math.abs(90 - 2 * tilt);
  const { hitsLower } = periscopeRay(angle, height);
  rig.readout.paint([tilt, height].join('/'), g => {
    g.fillStyle = '#96ded4';
    g.font = '650 28px system-ui';
    g.fillText(`AYNALAR  ${tilt}° / 45°`, 24, 50);
    g.fillStyle = '#e7f1eb';
    g.font = '650 37px system-ui';
    g.fillText(`Sapma  ${deviation}°`, 22, 104);
    g.fillStyle = hitsLower ? '#a1efba' : '#ffc496';
    g.font = '550 26px system-ui';
    g.fillText(hitsLower ? 'Alt aynaya ulaşıyor' : 'Işın gövdeye çarpıyor', 23, 157);
  });
}

/** U-shaped magnet assembly with a clear working gap and bolted pole shoes. */
export function addFieldBench3D(vp, xPole, fieldY, floorY = -1.34) {
  const { THREE, simRoot } = vp;
  const frame = pbrMat(vp, 'darkSteel');
  const steel = pbrMat(vp, 'steel');
  const brass = pbrMat(vp, 'brass');
  const poleHeight = 2.08;
  const poleBottom = fieldY - poleHeight / 2;
  addBench(vp, xPole * 2 + 1.96, 3.45, floorY);
  const box = (dimensions, position, material) => {
    const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...dimensions)), material);
    mesh.position.fromArray(position);
    mesh.castShadow = mesh.receiveShadow = true;
    simRoot.add(mesh);
    return mesh;
  };
  box([xPole * 2 + 1.04, 0.18, 1.82], [0, floorY + 0.09, 0], frame);
  box([xPole * 2 + 0.94, 0.025, 0.08], [0, floorY + 0.193, 0.78], steel);
  box([xPole * 2, 0.31, 0.25], [0, poleBottom + 0.22, -1.15], frame);
  for (const side of [-1, 1]) {
    const x = side * xPole;
    const material = customMat(vp, {
      color: side < 0 ? 0xb32f38 : 0x245ca4, roughness: 0.46, metalness: 0.23
    });
    const standHeight = poleBottom - floorY - 0.18;
    box([0.64, standHeight, 1.30], [x, floorY + 0.18 + standHeight / 2, 0], frame);
    box([0.84, poleHeight, 1.60], [x, fieldY, 0], material);
    box([0.12, poleHeight - 0.18, 1.48], [x - side * 0.43, fieldY, 0], steel);
    box([0.90, 0.08, 1.64], [x, poleBottom + 0.04, 0], frame);
    for (const z of [-0.66, 0.66]) {
      const bolt = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.042, 0.047, 0.035, 6)), brass);
      bolt.position.set(x, floorY + 0.20, z);
      simRoot.add(bolt);
    }
    const pole = addInstrumentDisplay(vp, simRoot, [x, fieldY + 0.87, 0.83], 0.47, 0.40, {attached: true});
    pole.paint(side, ctx => {
      ctx.textAlign = 'center';
      ctx.font = '700 252px system-ui';
      ctx.fillStyle = side < 0 ? '#ffafb5' : '#b1d7ff';
      ctx.fillText(side < 0 ? 'N' : 'S', 256, 297);
    });
  }
}

/** Insulated bearing and column for a vertically rotating experimental frame. */
export function addFieldRotorStand3D(vp, axisHeight) {
  const { THREE, simRoot } = vp;
  const bottom = -1.16;
  const disk = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.46, 0.51, 0.12, 28)), pbrMat(vp, 'castIron'));
  disk.position.y = bottom + 0.06;
  const columnHeight = axisHeight - bottom - 0.14;
  const column = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.06, columnHeight, 16)), pbrMat(vp, 'ceramic'));
  column.position.y = (axisHeight + bottom + 0.14) / 2;
  const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.13, 20)), pbrMat(vp, 'steel'));
  collar.position.y = bottom + 0.18;
  simRoot.add(disk, column, collar);
}

export function createGrade11Rig3D(sim) {
  const code = sim?.code || '';

  // ── FİZ.11.1.4: Değiştirilmiş Atwood Düzeneği ──
  if (code === 'FİZ.11.1.4') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.2, 3.6, 5.8], [0, 1.1, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const pulleyStation = new THREE.Group();
        const straightStation = new THREE.Group();
        root.add(pulleyStation, straightStation);

        const frameMat = customMat(vp, { color: 0x315b59, roughness: 0.43, metalness: 0.42 });
        const steel = pbrMat(vp, 'steel');
        const box = (parent, dimensions, position, material) => {
          const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...dimensions)), material);
          mesh.position.fromArray(position);
          mesh.castShadow = mesh.receiveShadow = true;
          parent.add(mesh);
          return mesh;
        };
        box(pulleyStation, [3.8, 0.14, 1.25], [-0.9, 1.60, 0], frameMat);
        box(pulleyStation, [3.65, 0.014, 0.14], [-0.9, 1.677, 0.49], pbrMat(vp, 'ruler'));
        for (const x of [-2.36, 0.44]) {
          box(pulleyStation, [0.34, 0.14, 1.47], [x, 0.07, 0], frameMat);
          box(pulleyStation, [0.21, 1.49, 0.94], [x, 0.86, 0], frameMat);
          box(pulleyStation, [0.02, 1.29, 0.18], [x + 0.116, 0.85, 0.35], steel);
          addContactAO(vp, pulleyStation, x, 0.004, 0, 0.50, 1.56);
        }
        const gaugePost = box(pulleyStation, [1.44, 0.12, 0.13], [1.71, 0.81, -0.24], pbrMat(vp, 'ruler'));
        gaugePost.rotation.z = Math.PI / 2;

        box(straightStation, [5.75, 0.14, 1.1], [0, 1.60, 0], frameMat);
        box(straightStation, [5.55, 0.012, 0.11], [0, 1.677, 0.43], pbrMat(vp, 'ruler'));
        for (const x of [-2.12, 2.12]) {
          box(straightStation, [0.43, 0.16, 1.38], [x, 0.98, 0], frameMat);
          box(straightStation, [0.25, 0.55, 0.94], [x, 1.285, 0], frameMat);
        }
        const roughStrip = box(straightStation, [5.42, 0.013, 0.41], [0, 1.67, 0], pbrMat(vp, 'darkSteel'));
        const sledA = new THREE.Group();
        const sledB = new THREE.Group();
        for (const sled of [sledA, sledB]) {
          box(sled, [0.66, 0.11, 0.57], [0, 0.055, 0], steel);
          addCalibratedMass(vp, sled, 0, 0.10, 0, 0.44, 0.32, 0.44, sled === sledA ? 0x2575b0 : 0xc06c35);
          straightStation.add(sled);
        }
        const coupler = makeHelixSpring(vp, 8, 0.055, 0.012, 0xb57c46);
        straightStation.add(coupler);
        // Static cast-iron pulley clevis bracket mounted to deck edge
        const clevisL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.10, 0.04)), pbrMat(vp, 'castIron'));
        clevisL.position.set(1.06, 1.69, -0.09);
        const clevisR = clevisL.clone();
        clevisR.position.z = 0.09;
        const axle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 14)), pbrMat(vp, 'steel'));
        axle.rotation.x = Math.PI / 2;
        axle.position.set(1.15, 1.72, 0);

        // Grooved brass pulley wheel (rotated so local Y is world -Z; rotation.y spins in XY plane)
        const pulley = new THREE.Group();
        pulley.rotation.x = Math.PI / 2;
        pulley.position.set(1.15, 1.72, 0);
        const flangeMat = pbrMat(vp, 'brass');
        const fl1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.24, 0.025, 28)), flangeMat);
        fl1.position.y = -0.045;
        const fl2 = fl1.clone();
        fl2.position.y = 0.045;
        const groove = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.075, 24)), pbrMat(vp, 'darkSteel'));
        const spoke = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.40, 0.10, 0.035)), pbrMat(vp, 'brass'));
        const spoke2 = spoke.clone();
        spoke2.rotation.y = Math.PI / 2;
        pulley.add(fl1, fl2, groove, spoke, spoke2);

        // Glider cart + turned calibrated mass m1
        const m1 = new THREE.Group();
        const sled = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.76, 0.12, 0.68)), pbrMat(vp, 'castIron'));
        sled.position.y = -0.19;
        sled.castShadow = true;
        const sledTrim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.78, 0.04, 0.70)), customMat(vp, { color: 0x3b82f6, roughness: 0.32, metalness: 0.35 }));
        sledTrim.position.y = -0.12;
        m1.add(sled, sledTrim);
        addCalibratedMass(vp, m1, 0, -0.10, 0, 0.54, 0.36, 0.54, 0xd97706);

        // Hanging turned calibrated mass m2 with brass hook eye
        const m2 = new THREE.Group();
        addCalibratedMass(vp, m2, 0, -0.26, 0, 0.54, 0.40, 0.54, 0xd97706);
        const hookRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.055, 0.015, 8, 18)), pbrMat(vp, 'brass'));
        hookRing.position.y = 0.22;
        m2.add(hookRing);

        const cordMat = makeCordMat(vp, 0x1e293b);
        const hCord = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 1, 10)), cordMat);
        const vCord = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 1, 10)), cordMat);
        // Quarter-arc braided cord wrapping continuously over the pulley groove (0..PI/2 from +X to +Y)
        const pulleyWrap = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.205, 0.024, 10, 20, Math.PI * 0.5)),
          cordMat
        );
        pulleyWrap.position.set(1.15, 1.72, 0);
        const arrT1 = vp.makeArrow3D(0x10b981, 0.032, { overlay: true });
        const arrT2 = vp.makeArrow3D(0x10b981, 0.032, { overlay: true });
        const arrG2 = vp.makeArrow3D(0xef4444, 0.032, { overlay: true });
        const hud = addInstrumentDisplay(vp, root, [-2.15, 2.38, -0.45], 1.62, 0.68);
        const benchLight = new THREE.PointLight(0xf59e0b, 0.55, 4.5);
        benchLight.position.set(0, 2.2, 1.1);
        pulleyStation.add(clevisL, clevisR, axle, pulley, pulleyWrap, m1, m2, hCord, vCord);
        root.add(benchLight);
        return { root, pulleyStation, straightStation, sledA, sledB, roughStrip, coupler, m1, m2,
          pulley, hCord, vCord, arrT1, arrT2, arrG2, hud };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.m1) return;
        const mode = st.lawMode || 'second';
        ctx.pulleyStation.visible = mode === 'second';
        ctx.straightStation.visible = mode !== 'second';
        if (mode !== 'second') {
          const third = mode === 'third';
          const xA = third ? 0.52 * st.x1 : -2.34 + 4.68 * (st.s % 9) / 9;
          const xB = 0.52 * st.x2;
          const scaleA = 0.75 + 0.05 * st.m1;
          const scaleB = 0.75 + 0.05 * st.m2;
          ctx.sledA.position.set(xA, 1.67, 0);
          ctx.sledA.scale.setScalar(scaleA);
          ctx.sledB.position.set(xB, 1.67, 0);
          ctx.sledB.scale.setScalar(scaleB);
          ctx.sledB.visible = third;
          ctx.roughStrip.visible = !third && st.muK > 0;
          const tipA = xA + 0.33 * scaleA;
          const tipB = xB - 0.33 * scaleB;
          ctx.coupler.visible = third;
          ctx.coupler.position.set((tipA + tipB) / 2, 1.83, 0);
          ctx.coupler.scale.y = Math.max(0.04, tipB - tipA);
          ctx.coupler.rotation.z = Math.PI / 2;
          const force = (st.fPush ?? 25) * 0.020;
          ctx.arrT1.set([xA, 2.07, 0.2], [third ? -force : st.v * 0.14, 0, 0]);
          ctx.arrT2.set([xB, 2.07, 0.2], [third ? force : 0, 0, 0]);
          ctx.arrG2.set([xA, 1.81, 0.2], [third ? 0 : -st.fric * 0.026, 0, 0]);
          const data = third
            ? ['Etki ve tepki', fmt(st.fPush ?? 25, 1) + ' N']
            : ['Hız ve net kuvvet', fmt(st.v, 2) + ' m/s   ·   ' + fmt(st.fric, 2) + ' N'];
          ctx.hud.paint(data.join('/'), display => {
            display.font = '650 39px system-ui';
            display.fillStyle = '#e5f4f8';
            display.fillText(data[0], 26, 79, 462);
            display.fillStyle = '#95e2d7';
            display.fillText(data[1], 26, 145, 462);
          });
          return;
        }
        const s = clamp((st.s || 0) * 0.38, 0, 1.13);
        const sc1 = clamp(0.7 + (st.m1 || 4) * 0.06, 0.7, 1.3);
        const sc2 = clamp(0.7 + (st.m2 || 2) * 0.07, 0.7, 1.35);
        const x1 = -1.6 + s;
        const y2 = 1.5 - s;
        // Keep sled bottom flush on deck top (y = 1.67 + 0.25*sc1) so m1 never sinks into wood
        const m1Y = 1.67 + 0.25 * sc1;
        ctx.m1.position.set(x1, m1Y, 0);
        ctx.m1.scale.setScalar(sc1);
        ctx.m2.position.set(1.355, y2, 0);
        ctx.m2.scale.setScalar(sc2);
        ctx.pulley.rotation.y = -s * 4;
        orientCylinderSegment(vp.THREE, ctx.hCord, x1 + 0.3 * sc1, m1Y - 0.02 * sc1, 0, 1.15, 1.925, 0, 1);
        orientCylinderSegment(vp.THREE, ctx.vCord, 1.355, 1.72, 0, 1.355, y2 + 0.20 * sc2, 0, 1);
        const T = Number(st.T) || 0;
        const tLen = T > 0.05 ? clamp(T * 0.025, 0.22, 0.95) : 0;
        ctx.arrT1.set([x1 + 0.32 * sc1, m1Y, 0.18], [tLen, 0, 0]);
        ctx.arrT2.set([1.37, y2 + 0.22 * sc2, 0.18], [0, tLen, 0]);
        ctx.arrG2.set([1.37, y2 - 0.22 * sc2, 0.18], [0, -clamp((st.m2 || 2) * 10 * 0.02, 0.25, 0.95), 0]);
        const acceleration = fmt(st.a || 0, 2);
        const tension = fmt(T, 1);
        ctx.hud?.paint(`${acceleration}:${tension}`, display => {
          display.fillStyle = '#e5f4f8';
          display.font = '650 39px system-ui';
          display.fillText(`İvme   ${acceleration} m/s²`, 26, 79, 462);
          display.fillStyle = '#95e2d7';
          display.fillText(`Gerilme   ${tension} N`, 26, 145, 462);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.11.1.6 / 11.1.4: Statik-Kinetik Sürtünme ve Temas Alanı ──
  if (code === 'FİZ.11.1.6' || code === 'FİZ.11.1.7') {
    const comparesArea = code === 'FİZ.11.1.7';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.65, 5.50], [0, 0.76, 0], 1.10);
        addBench(vp, 7.2, 2.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const castMat = pbrMat(vp, 'castIron');
        const darkMat = pbrMat(vp, 'darkSteel');
        const steelMat = pbrMat(vp, 'steel');
        const brassMat = pbrMat(vp, 'brass');
        const copperMat = pbrMat(vp, 'copper');
        const rubberMat = customMat(vp, { color: 0x1e293b, roughness: 0.88, metalness: 0.08 });
        const box = (w, h, d, mat, x, y, z, parent = root) => {
          const m = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w, h, d)), mat);
          m.position.set(x, y, z);
          m.castShadow = m.receiveShadow = true;
          parent.add(m);
          return m;
        };
        const cyl = (rt, rb, h, seg, mat, x, y, z, parent = root, rx = 0, rz = 0) => {
          const m = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
          m.position.set(x, y, z);
          if (rx) m.rotation.x = rx;
          if (rz) m.rotation.z = rz;
          m.castShadow = m.receiveShadow = true;
          parent.add(m);
          return m;
        };

        let ruler;
        let guideBack;
        let thresholdReadout = null;
        if (comparesArea) {
          // Open load-cell frame and etched glass measurement surface.
          const clearSurface = customMat(vp, {
            color: 0x74cbda, metalness: 0.18, roughness: 0.36,
            transparent: true, opacity: 0.46, depthWrite: false
          });
          box(6.52, 0.035, 1.02, clearSurface, 0, 0.055, -0.04);
          for (const z of [-0.54, 0.51]) box(6.7, 0.095, 0.055, steelMat, 0, 0.047, z);
          const sensors = customMat(vp, { color: 0x327074, roughness: 0.5 });
          for (const x of [-2.8, -1.4, 0, 1.4, 2.8]) {
            for (const z of [-0.33, 0.32]) {
              box(0.31, 0.042, 0.21, sensors, x, 0.027, z);
              box(0.38, 0.018, 0.27, darkMat, x, 0.012, z);
            }
          }
          ruler = box(6.4, 0.010, 0.118, pbrMat(vp, 'ruler'), 0, 0.087, 0.56);
          guideBack = box(6.4, 0.03, 0.045, castMat, 0, 0.081, -0.49);
        } else {
          // Dark abrasive coupon held by clamps on a solid pull-test bed.
          addContactAO(vp, root, 0, 0.004, -0.02, 6.96, 1.48);
          box(6.74, 0.036, 1.24, castMat, 0, 0.018, -0.02);
          box(6.52, 0.075, 1.02, rubberMat, 0, 0.038, -0.04);
          ruler = box(6.4, 0.015, 0.14, pbrMat(vp, 'ruler'), 0, 0.084, 0.56);
          guideBack = box(6.4, 0.04, 0.05, castMat, 0, 0.084, -0.44);
          for (const x of [-2.98, -1.52, 0, 1.52, 2.98]) {
            box(0.16, 0.039, 0.16, brassMat, x, 0.087, -0.51);
            cyl(0.023, 0.023, 0.024, 6, steelMat, x, 0.116, -0.51);
          }
          thresholdReadout = addInstrumentDisplay(vp, root, [-1.68, 1.46, -0.40], 2.15, 0.58);
        }

        // Left cushioned start bumper stop tower (clear of bx = -2.5)
        box(0.11, 0.26, 0.84, castMat, -3.32, 0.15, -0.04);
        box(0.04, 0.18, 0.68, rubberMat, -3.25, 0.15, -0.04);
        cyl(0.022, 0.022, 0.045, 8, brassMat, -3.39, 0.19, -0.28, root, 0, Math.PI / 2);
        cyl(0.022, 0.022, 0.045, 8, brassMat, -3.39, 0.19, 0.20, root, 0, Math.PI / 2);

        // Right rear-offset calibration pulley & tensioning handwheel module
        box(0.32, 0.28, 0.24, darkMat, 3.30, 0.17, -0.40);
        cyl(0.11, 0.11, 0.06, 20, brassMat, 3.30, 0.24, -0.25, root, Math.PI / 2, 0);
        cyl(0.032, 0.032, 0.34, 12, steelMat, 3.30, 0.24, -0.40, root, Math.PI / 2, 0);
        const handwheel = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.13, 0.018, 10, 20)), copperMat);
        handwheel.position.set(3.30, 0.24, -0.57);
        handwheel.castShadow = handwheel.receiveShadow = true;
        root.add(handwheel);

        if (comparesArea) {
          // 4:2:1 proportional anodized contact-area reference gauge tray on rear-left bench
          box(1.52, 0.045, 0.48, castMat, -1.72, 0.0225, -0.90);
          addContactAO(vp, root, -1.72, 0.004, -0.90, 1.66, 0.62);
          const tealMat = customMat(vp, { color: 0x0d9488, roughness: 0.32, metalness: 0.35 });
          box(0.56, 0.022, 0.30, tealMat, -2.14, 0.056, -0.90);
          box(0.38, 0.022, 0.22, brassMat, -1.58, 0.056, -0.90);
          box(0.24, 0.022, 0.18, copperMat, -1.16, 0.056, -0.90);
        } else {
          // Rear-mounted optical velocity & breakaway motion sensor station for static/kinetic mode
          box(0.46, 0.055, 0.28, castMat, -1.35, 0.0275, -0.78);
          addContactAO(vp, root, -1.35, 0.004, -0.78, 0.60, 0.42);
          cyl(0.026, 0.03, 0.56, 12, steelMat, -1.35, 0.32, -0.78);
          box(0.28, 0.14, 0.16, darkMat, -1.35, 0.62, -0.72);
          cyl(0.038, 0.038, 0.035, 14, brassMat, -1.35, 0.62, -0.63, root, Math.PI / 2, 0);
          const sensLed = new THREE.Mesh(
            vp.track(new THREE.SphereGeometry(0.018, 10, 8)),
            customMat(vp, { color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.05 })
          );
          sensLed.position.set(-1.26, 0.70, -0.72);
          root.add(sensLed);
        }

        // Beveled oak/walnut & brass friction slider block with steel binding straps
        const block = new THREE.Group();
        const core = box(1.11, 0.55, 0.44, comparesArea
          ? customMat(vp, { color: 0x2e7770, roughness: 0.37, metalness: 0.32 })
          : pbrMat(vp, 'walnut'), 0, 0, 0, block);
        void core;
        box(1.15, 0.05, 0.48, brassMat, 0, 0.30, 0, block);
        box(1.15, 0.05, 0.48, brassMat, 0, -0.30, 0, block);
        box(0.075, 0.57, 0.465, steelMat, -0.34, 0, 0, block);
        box(0.075, 0.57, 0.465, steelMat, 0.34, 0, 0, block);
        box(1.13, 0.035, 0.462, copperMat, 0, 0, 0, block);
        cyl(0.026, 0.026, 0.045, 10, brassMat, 0.565, 0, 0, block, 0, Math.PI / 2);
        const eyeRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.055, 0.014, 8, 16)), steelMat);
        eyeRing.position.set(0.59, 0, 0);
        eyeRing.castShadow = eyeRing.receiveShadow = true;
        block.add(eyeRing);

        const blockAO = addContactAO(vp, root, 0, 0.079, 0, 1.45, 0.85);
        const footprint = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1, 0.014, 1)),
          vp.track(new THREE.MeshBasicMaterial({ color: 0x28aeaa })));
        footprint.visible = true;
        root.add(footprint);
        const spring = makeHelixSpring(vp, 6, 0.1, 0.018, 0x94a3b8);
        spring.rotation.z = Math.PI / 2;
        spring.castShadow = spring.receiveShadow = true;

        // Analog dial-gauge force dynamometer attached to pull end of spring
        const dynoGroup = new THREE.Group();
        box(0.42, 0.20, 0.14, castMat, 0, 0, 0, dynoGroup);
        box(0.44, 0.032, 0.16, brassMat, 0, 0.105, 0, dynoGroup);
        box(0.44, 0.032, 0.16, brassMat, 0, -0.105, 0, dynoGroup);
        cyl(0.038, 0.038, 0.06, 12, brassMat, -0.22, 0, 0, dynoGroup, 0, Math.PI / 2);
        const gauge = addDialGauge(vp, dynoGroup, 0.04, 0.0, 0.08, 0.24, 0);
        cyl(0.024, 0.024, 0.24, 12, steelMat, 0.30, 0, 0, dynoGroup, 0, Math.PI / 2);
        cyl(0.028, 0.028, 0.26, 12, brassMat, 0.42, 0, 0, dynoGroup, Math.PI / 2, 0);

        root.add(ruler, guideBack, block, spring, dynoGroup);
        const arrF = vp.makeArrow3D(0xb62d43, 0.036, { overlay: true });
        const arrFric = vp.makeArrow3D(0xa8650b, 0.036, { overlay: true });
        const display = addInstrumentDisplay(vp, root, [1.34, 1.47, -0.42], 2.45, 0.52);

        // Dual grounded rear stanchions supporting the overhead telemetry readout
        for (const dx of [0.56, 2.12]) {
          box(0.28, 0.05, 0.24, castMat, dx, 0.025, -0.76);
          addContactAO(vp, root, dx, 0.004, -0.76, 0.42, 0.36);
          cyl(0.024, 0.028, 1.24, 12, steelMat, dx, 0.65, -0.76);
          box(0.06, 0.05, 0.34, brassMat, dx, 1.24, -0.60);
        }
        cyl(0.016, 0.016, 1.54, 10, darkMat, 1.34, 0.68, -0.76, root, 0, Math.PI / 2);
        const benchLight = new THREE.PointLight(0xf59e0b, 0.55, 4.5);
        benchLight.position.set(0, 2.0, 1.1);
        root.add(benchLight);

        return { root, block, blockAO, spring, dynoGroup, dynoNeedle: gauge.needle, arrF, arrFric, footprint, display, thresholdReadout };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.block) return;
        const bx = clamp((st.x ?? -1.5) * 0.55, -2.5, 2.0);
        const orient = comparesArea ? st.orient : st.contactFace;
        let w = 1.15, h = 0.65, d = 0.48;
        if (comparesArea) {
          // One fixed 4:2:1 block supplies contact areas in the same 4:2:1 ratio.
          const edge = Math.sqrt(0.24 / 8) * 2;
          [w, h, d] = ({
            wide: [4 * edge, edge, 2 * edge],
            medium: [4 * edge, 2 * edge, edge],
            narrow: [2 * edge, 4 * edge, edge]
          })[orient];
        } else if (st.contactFace === 'narrow') {
          w = 0.65;
          h = 1.15;
          d = 0.48;
        }
        ctx.footprint.visible = comparesArea || Boolean(st.contactFace);
        const blockY = 0.084 + h * 0.5;
        ctx.block.scale.set(w / 1.15, h / 0.65, d / 0.48);
        ctx.block.position.set(bx, blockY, 0);
        ctx.footprint.position.set(bx, 0.082, 0);
        ctx.footprint.scale.set(w + 0.12, 1, d + 0.10);
        if (ctx.blockAO) {
          ctx.blockAO.position.x = bx;
          ctx.blockAO.scale.set(w / 1.15, d / 0.48, 1);
        }
        const normal = st.m * CONST.g;
        const friction = code === 'FİZ.11.1.6'
          ? solveDryFriction(st.fApp, normal, st.muS, Math.min(st.muK, st.muS), st.v).friction
          : -st.muK * normal;
        if (ctx.thresholdReadout) {
          const limit = st.muS * normal;
          const ratio = clamp(st.fApp / Math.max(1, limit), 0, 1.5);
          ctx.thresholdReadout.paint([st.fApp, limit].join('/'), g => {
            g.font = '600 27px system-ui';
            g.fillStyle = '#e0f1f0';
            g.fillText('Kuvvet / statik sınır', 20, 43);
            g.fillStyle = '#405c61';
            g.fillRect(22, 72, 466, 12);
            g.fillStyle = ratio > 1 ? '#edab7b' : '#76d3bd';
            g.fillRect(22, 72, 466 * ratio / 1.5, 12);
            g.fillStyle = '#fcf1de';
            g.fillRect(22 + 466 / 1.5, 64, 3, 28);
          });
        }
        const pull = comparesArea ? -friction : st.fApp;
        const pullLen = clamp(0.45 + (pull / 80) * 0.75, 0.4, 1.3);
        ctx.spring.scale.set(1, pullLen, 1);
        ctx.spring.position.set(bx + w * 0.5 + pullLen * 0.5, blockY, 0);
        if (ctx.dynoGroup) {
          ctx.dynoGroup.position.set(bx + w * 0.5 + pullLen + 0.18, blockY, 0);
        }
        if (ctx.dynoNeedle) {
          ctx.dynoNeedle.rotation.z = clamp(1.1 - (pull / 80) * 2.2, -1.3, 1.3);
        }
        ctx.arrF.set([bx + w * 0.5 + pullLen + 0.62, blockY, 0.13], [pull * 0.015, 0, 0]);
        ctx.arrFric.set([bx - w * 0.5, 0.15, 0.16], [friction * 0.015, 0, 0]);
        const face = ({ wide: 'Geniş yüz · 0,24 m²', medium: 'Orta yüz · 0,12 m²', narrow: 'Dar yüz · 0,06 m²' })[orient];
        const mode = comparesArea ? face : st.v > 0.001 ? 'Kinetik sürtünme' : 'Statik sürtünme';
        const force = fmt(Math.abs(friction), 1);
        ctx.display.paint(mode + force, g => {
          g.fillStyle = '#eefbff';
          g.font = '650 31px system-ui';
          g.fillText(mode, 23, 42);
          g.fillStyle = '#8fe2cf';
          g.font = '550 28px system-ui';
          g.fillText(`Sürtünme  ${force} N`, 23, 81);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.11.1.10: Eğimli Viraj ve Merkezcil Kuvvet ──
  if (code === 'FİZ.11.1.10') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.3, 4.1, 5.6], [0, 0.9, 0]);
        addBench(vp, 6.4, 3.0, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const bankRig = new THREE.Group();
        root.add(bankRig);

        // Adjustable load platform with separate polished height pistons.
        const frameMat = customMat(vp, { color: 0x365c57, roughness: 0.47, metalness: 0.39 });
        const box = (parent, size, position, material) => {
          const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...size)), material);
          mesh.position.fromArray(position);
          mesh.castShadow = mesh.receiveShadow = true;
          parent.add(mesh);
          return mesh;
        };
        box(bankRig, [3.80, 0.085, 4.32], [0, 0.045, 0], frameMat);
        addContactAO(vp, bankRig, 0, 0.004, 0, 3.94, 4.48);
        const shaftGeo = vp.track(new THREE.CylinderGeometry(0.047, 0.047, 1, 16));
        const steel = pbrMat(vp, 'steel');
        const jacks = [-0.85, 1.12].flatMap(x => [-1.45, 1.45].map(z => {
          box(bankRig, [0.30, 0.12, 0.32], [x, 0.146, z], frameMat);
          const ram = new THREE.Mesh(shaftGeo, steel);
          ram.castShadow = true;
          bankRig.add(ram);
          return { x, z, ram };
        }));

        const bankGroup = new THREE.Group();
        bankGroup.position.set(0, 0.4, 0);

        // Asphalt surface + structural steel under-ribs
        const road = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(3.2, 0.14, 4.2)),
          customMat(vp, { color: 0x1e2430, roughness: 0.86, metalness: 0.08 })
        );
        road.receiveShadow = true;
        road.castShadow = true;
        const underFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.0, 0.06, 4.0)), pbrMat(vp, 'castIron'));
        underFrame.position.y = -0.10;

        // Road edge trim & dashed lane stripe
        const edgeMat = customMat(vp, { color: 0xf8fafc, roughness: 0.5 });
        const edgeL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.01, 4.1)), edgeMat);
        edgeL.position.set(-1.18, 0.075, 0);
        const edgeR = edgeL.clone();
        edgeR.position.x = 1.18;
        const dashMat = customMat(vp, { color: 0xfbbf24, roughness: 0.45 });
        for (let i = -3; i <= 3; i++) {
          const dash = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.07, 0.01, 0.34)), dashMat);
          dash.position.set(0, 0.075, i * 0.58);
          bankGroup.add(dash);
        }

        // Barrier on the high shoulder and a transverse calibration strip under the car.
        for (const z of [-1.68, -0.56, 0.56, 1.68]) {
          box(bankGroup, [0.08, 0.27, 0.08], [1.45, 0.19, z], frameMat);
        }
        box(bankGroup, [0.075, 0.095, 4.12], [1.45, 0.29, 0], pbrMat(vp, 'steel'));
        box(bankGroup, [2.78, 0.012, 0.09], [0, 0.076, -0.92], edgeMat);
        for (const x of [-1.05, -0.70, -0.35, 0, 0.35, 0.70, 1.05]) {
          box(bankGroup, [0.016, 0.013, 0.16], [x, 0.078, -0.90], dashMat);
        }

        // Standard TYMM fastback touring sedan flush on banked road deck (top y = +0.07)
        const builtCar = makeStandardCar3D(vp, 0x2563eb, { length: 1.32, forward: '+z', contactAO: true });
        const car = builtCar.group;
        car.position.set(0, 0.07, 0);

        bankGroup.add(road, underFrame, edgeL, edgeR, car);
        bankRig.add(bankGroup);

        // Screen 1 ('model'): Circular-motion variable modeling turntable (rModel, period, mass)
        const modelRig = new THREE.Group();
        root.add(modelRig);
        const turntable = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(2.35, 2.42, 0.12, 48)),
          pbrMat(vp, 'darkSteel')
        );
        turntable.position.set(0, 0.06, 0);
        turntable.receiveShadow = true;
        const spindle = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.12, 0.16, 0.34, 20)),
          pbrMat(vp, 'brass')
        );
        spindle.position.set(0, 0.22, 0);
        const orbitRing = new THREE.Mesh(
          vp.track(new THREE.RingGeometry(0.97, 1.03, 64)),
          vp.track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }))
        );
        orbitRing.rotation.x = -Math.PI / 2;
        orbitRing.position.set(0, 0.128, 0);
        const modelCord = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.022, 0.022, 1, 10)),
          makeCordMat(vp, 0xf59e0b)
        );
        const modelPuck = new THREE.Group();
        const puckBody = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.24, 0.26, 0.22, 24)),
          customMat(vp, { color: 0x2563eb, roughness: 0.26, metalness: 0.38 })
        );
        puckBody.castShadow = true;
        const puckRim = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.21, 0.024, 10, 24)),
          pbrMat(vp, 'brass')
        );
        puckRim.rotation.x = Math.PI / 2;
        puckRim.position.y = 0.11;
        modelPuck.add(puckBody, puckRim);
        modelRig.add(turntable, spindle, orbitRing, modelCord, modelPuck);

        const arrG = vp.makeArrow3D(0xf97316, 0.036);
        const arrN = vp.makeArrow3D(0x10b981, 0.036);
        const arrFc = vp.makeArrow3D(0xef4444, 0.036);
        const arrFriction = vp.makeArrow3D(0xf59e0b, 0.03);
        const readout = addInstrumentDisplay(vp, root, [2.15, 1.58, -0.6], 1.55);
        const benchLight = new THREE.PointLight(0x38bdf8, 0.55, 4.5);
        benchLight.position.set(0, 2.2, 1.2);
        root.add(benchLight);
        return {
          root, bankRig, modelRig, bankGroup, car, jacks,
          orbitRing, modelCord, modelPuck,
          arrG, arrN, arrFc, arrFriction, readout
        };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.bankGroup) return;
        const isBanked = st.activeScreen === 'banked';
        ctx.bankRig.visible = isBanked;
        ctx.modelRig.visible = !isBanked;

        if (!isBanked) {
          const r = clamp(Number(st.rModel) || 1.5, 0.5, 3.0);
          const T = clamp(Number(st.period) || 2.0, 0.5, 6.0);
          const m = clamp(Number(st.mass) || 2.0, 0.5, 5.0);
          const omega = (2 * Math.PI) / T;
          const v = omega * r;
          const ac = omega * omega * r;
          const fm = m * ac;
          const ang = st.modelAngle || 0.45;
          const r3D = r * 0.72;
          const px = r3D * Math.cos(ang);
          const pz = -r3D * Math.sin(ang);
          const mScale = clamp(0.74 + m * 0.11, 0.78, 1.30);

          ctx.orbitRing.scale.set(r3D, r3D, 1);
          ctx.modelPuck.scale.setScalar(mScale);
          ctx.modelPuck.position.set(px, 0.12 + 0.11 * mScale, pz);
          orientCylinderSegment(vp.THREE, ctx.modelCord, 0, 0.24, 0, px, 0.24, pz, 1);

          const ux = Math.cos(ang);
          const uz = -Math.sin(ang);
          const tx = -Math.sin(ang);
          const tz = -Math.cos(ang);
          const vLen = clamp(0.42 + v * 0.08, 0.45, 1.45);
          const fcLen = clamp(0.38 + fm * 0.014, 0.40, 1.45);
          const acLen = clamp(0.30 + ac * 0.025, 0.32, 1.15);
          const center = [px, 0.26 + 0.11 * mScale, pz];

          ctx.arrN.set(center, [tx * vLen, 0, tz * vLen]);
          ctx.arrFc.set(center, [-ux * fcLen, 0, -uz * fcLen]);
          ctx.arrFriction.set([px, 0.34 + 0.11 * mScale, pz], [-ux * acLen, 0, -uz * acLen]);
          ctx.arrG.set(center, [0, 0, 0]);

          const line1 = `v = ${fmt(v, 2)} m/s · T = ${fmt(T, 1)} s`;
          const line2 = `aₘ = ${fmt(ac, 2)} · Fₘ = ${fmt(fm, 1)} N`;
          ctx.readout?.paint(`model:${r}:${T}:${m}`, canvas => {
            canvas.fillStyle = '#7dd3fc';
            canvas.font = '600 32px system-ui';
            canvas.fillText(line1, 22, 76);
            canvas.fillStyle = '#f8fafc';
            canvas.font = '600 34px system-ui';
            canvas.fillText(line2, 22, 152);
          });
          return;
        }

        const balance = bankedTurnBalance(st);
        const { angle, sine, cosine, centripetal, normal, friction, slips } = balance;
        ctx.bankGroup.rotation.z = angle;
        ctx.bankGroup.position.y = 0.25 + sine * 1.6;
        for (const { x, z, ram } of ctx.jacks) {
          const bottom = 0.20;
          const top = ctx.bankGroup.position.y + x * Math.tan(angle) - 0.10 / cosine;
          ram.scale.y = Math.max(0.02, top - bottom);
          ram.position.set(x, bottom + ram.scale.y / 2, z);
        }
        const offset = clamp(st.slipOff ?? 0, -1.6, 1.6) * 0.55;
        ctx.car.position.x = offset;
        const center = [offset * cosine - 0.35 * sine, ctx.bankGroup.position.y + offset * sine + 0.35 * cosine, 0];
        const scale = Math.min(0.095, 1.75 / Math.max(CONST.g, normal, centripetal, Math.abs(friction)));
        ctx.arrG.set(center, [0, -CONST.g * scale, 0]);
        ctx.arrN.set(center, [-normal * sine * scale, normal * cosine * scale, 0]);
        ctx.arrFc.set(center, [-centripetal * scale, 0, 0]);
        ctx.arrFriction.set(center, [-friction * cosine * scale, -friction * sine * scale, 0]);
        const status = slips ? (st.v > balance.idealSpeed ? 'Dışa kayma sınırı aşıldı' : 'İçe kayma sınırı aşıldı') : 'Statik sürtünme yeterli';
        const detail = `Gerekli aₘ ${fmt(centripetal, 2)} m/s²`;
        ctx.readout?.paint(`${status}:${detail}`, canvas => {
          canvas.fillStyle = slips ? '#fda4af' : '#86efac';
          canvas.font = '600 32px system-ui';
          canvas.fillText(status, 22, 76);
          canvas.fillStyle = '#f8fafc';
          canvas.font = '600 36px system-ui';
          canvas.fillText(detail, 22, 152);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.11.2.1 / 11.2.2: Coulomb Yasası & 2B Bileşke Elektrik Alanı ──
  if (code === 'FİZ.11.2.1' || code === 'FİZ.11.2.2') {
    const isField = code === 'FİZ.11.2.2';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 4.2, 6.0], [0, 0.8, 0]);
        addBench(vp, 7.4, 3.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const track = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.09, 0.55)), pbrMat(vp, 'darkSteel'));
        track.position.y = 0.045;
        track.visible = !isField;
        const trackRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.4, 0.015, 0.14)), pbrMat(vp, 'ruler'));
        trackRuler.position.set(0, 0.095, 0.18);
        trackRuler.visible = !isField;

        const electrode = x => {
          if (isField) return addInsulatedPedestal(vp, root, x, 0, 0, 0.88);
          const carriage = new THREE.Group();
          const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.255, 0.092, 0.44)), pbrMat(vp, 'darkSteel', 0x41625d));
          foot.position.y = 0.13;
          const stem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.042, 0.045, 0.67, 16)), pbrMat(vp, 'ceramic'));
          stem.position.y = 0.505;
          const rings = vp.track(new THREE.CylinderGeometry(0.067, 0.081, 0.043, 18));
          for (const y of [0.45, 0.57, 0.69]) {
            const shed = new THREE.Mesh(rings, pbrMat(vp, 'glass'));
            shed.position.y = y;
            carriage.add(shed);
          }
          const pointer = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.015, 0.014, 0.26)), pbrMat(vp, 'brass'));
          pointer.position.set(0, 0.105, 0.24);
          carriage.add(foot, stem, pointer);
          carriage.position.x = x;
          root.add(carriage);
          return carriage;
        };
        const q1Ped = electrode(-1.6);
        const q2Ped = electrode(1.6);
        let probePed = null;
        let scanBridge = null;

        // Brass terminal collars on conductive spheres + HV benchtop supply
        const q1Collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 18)), pbrMat(vp, 'brass'));
        q1Collar.position.y = 0.83;
        q1Ped.add(q1Collar);
        const q2Collar = q1Collar.clone();
        q2Ped.add(q2Collar);

        // High-voltage console on the rear-left of the bench
        addLabPowerSupply(vp, root, -2.95, 0, -1.22, 0.34);

        const reading = addInstrumentDisplay(vp, root, isField ? [2.13, 1.62, -1.20] : [0.82, 1.90, -0.42], 1.55, 0.72);
        if (isField) {
          const baseMat = customMat(vp, { color: 0x294c46, roughness: 0.74, metalness: 0.18 });
          const box = (size, position, material, parent = root) => {
            const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...size)), material);
            mesh.position.fromArray(position);
            mesh.castShadow = mesh.receiveShadow = true;
            parent.add(mesh);
            return mesh;
          };
          box([6.42, 0.10, 3.78], [0, 0.05, 0], baseMat);
          const points = [];
          const scale = 1.6 / 2.2;
          for (let i = -4; i <= 4; i++) {
            const x = i * scale;
            points.push(new THREE.Vector3(x, 0.102, -1.76), new THREE.Vector3(x, 0.102, 1.76));
          }
          for (let i = -2; i <= 2; i++) {
            const z = i * scale;
            points.push(new THREE.Vector3(-3.07, 0.102, z), new THREE.Vector3(3.07, 0.102, z));
          }
          root.add(new THREE.LineSegments(vp.track(new THREE.BufferGeometry().setFromPoints(points)),
            vp.track(new THREE.LineBasicMaterial({ color: 0x7daba1 }))));
          const steel = pbrMat(vp, 'steel');
          for (const x of [-3.12, 3.12]) box([0.046, 0.051, 3.65], [x, 0.125, 0], steel);
          scanBridge = new THREE.Group();
          box([6.31, 0.027, 0.035], [0, 0.16, 0], steel, scanBridge);
          for (const x of [-3.12, 3.12]) box([0.13, 0.088, 0.17], [x, 0.16, 0], baseMat, scanBridge);
          root.add(scanBridge);
          probePed = new THREE.Group();
          const ceramic = pbrMat(vp, 'ceramic');
          box([0.17, 0.105, 0.14], [0, 0.17, 0], baseMat, probePed);
          box([0.031, 0.67, 0.031], [0, 0.55, 0], ceramic, probePed);
          box([0.064, 0.11, 0.064], [0, 0.91, 0], pbrMat(vp, 'brass'), probePed);
          root.add(probePed);
          for (const x of [-1.60, 1.60]) {
            const clearance = new THREE.Mesh(vp.track(new THREE.RingGeometry(0.35, 0.368, 40)),
              vp.track(new THREE.MeshBasicMaterial({ color: 0xb9a078, transparent: true, opacity: 0.72, side: THREE.DoubleSide })));
            clearance.rotation.x = -Math.PI / 2;
            clearance.position.set(x, 0.106, 0);
            root.add(clearance);
          }
        } else {
          // HV feed terminal block on track + insulated silicone leads from HV console & local pedestal bus tap
          addContactAO(vp, root, -2.95, 0.004, -1.22, 1.05, 0.85);
          addContactAO(vp, root, -2.65, 0.004, -0.45, 0.62, 0.48);
          addContactAO(vp, root, 0, 0.004, 0, 5.8, 0.78);
          const feedBox = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.11, 0.34)), pbrMat(vp, 'castIron'));
          feedBox.position.set(-2.65, 0.055, -0.45);
          const stopGeo = vp.track(new THREE.BoxGeometry(0.08, 0.09, 0.56));
          const boltGeo = vp.track(new THREE.CylinderGeometry(0.026, 0.026, 0.025, 6));
          for (const ex of [-2.76, 2.76]) {
            const stop = new THREE.Mesh(stopGeo, pbrMat(vp, 'brass'));
            stop.position.set(ex, 0.09, 0);
            root.add(stop);
            for (const ez of [-0.20, 0.20]) {
              const bolt = new THREE.Mesh(boltGeo, pbrMat(vp, 'steel'));
              bolt.position.set(ex, 0.145, ez);
              root.add(bolt);
            }
          }
          const trackLight = new THREE.PointLight(0xf8fafc, 0.65, 4.8);
          trackLight.position.set(0, 1.85, 0.75);
          root.add(feedBox, trackLight);
          addBindingPostPair(vp, root, -2.76, -2.54, 0.11, -0.45);
          addJumperCable(vp, root, [-3.12, 0.11, -0.82], [-2.76, 0.22, -0.45], 0.12, 0xef4444);
          addJumperCable(vp, root, [-2.96, 0.11, -0.88], [-2.54, 0.22, -0.45], 0.14, 0x2563eb);
          // Local coiled jumper leads inside each sliding pedestal so they move seamlessly with q1Ped & q2Ped
          addJumperCable(vp, q1Ped, [0, 0.83, -0.08], [0, 0.10, -0.22], 0.18, 0xef4444);
          addJumperCable(vp, q2Ped, [0, 0.83, -0.08], [0, 0.10, -0.22], 0.18, 0x2563eb);
        }

        const sphereGeometry = vp.track(new THREE.SphereGeometry(isField ? 0.29 : 0.22, 26, 22));
        const q1 = new THREE.Mesh(sphereGeometry, customMat(vp, { color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.32, roughness: 0.16, metalness: 0.52 }));
        q1.castShadow = true;
        const q2 = new THREE.Mesh(sphereGeometry, customMat(vp, { color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.32, roughness: 0.16, metalness: 0.52 }));
        q2.castShadow = true;
        const probe = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.16, 18, 14)), pbrMat(vp, 'glow', 0xfbbf24));
        probe.visible = isField;
        root.add(track, trackRuler, q1, q2, probe);

        const arr1 = vp.makeArrow3D(0xef4444, 0.036);
        const arr2 = vp.makeArrow3D(0x3b82f6, 0.036);
        const arrNet = vp.makeArrow3D(0x10b981, 0.044);
        if (!isField) arrNet.group.visible = false;

        if (!isField) {
          vp.registerDragHandle3D?.(q2, {
            id: 'coulombD_sphere', controlId: 'd', label: 'Yükler Arası Mesafe (d)', unit: 'm', axis: 'x',
            min: 0.6, max: 6.0, step: 0.2,
            onDrag: (pt) => clamp(Math.round((Math.abs(pt.x) / 0.45) * 5) / 5, 0.6, 6.0)
          });
          vp.registerDragHandle3D?.(q1, {
            id: 'coulombQ1_sphere', controlId: 'q1', label: 'Yük q₁', unit: 'μC', axis: 'y',
            min: -10, max: 10, step: 1
          });
        } else {
          vp.registerDragHandle3D?.(probe, {
            id: 'fieldProbe', controlId: 'px', label: 'Test Yükü Konumu (x)', unit: 'm', axis: 'x',
            min: -4.2, max: 4.2, step: 0.2,
            onDrag: (pt) => clamp(Math.round((pt.x * 2.2 / 1.6) * 5) / 5, -4.2, 4.2)
          });
        }
        return { root, q1, q2, q1Ped, q2Ped, probe, probePed, scanBridge, arr1, arr2, arrNet, reading, skipStudioPerimeter: true };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.q1) return;
        const q1Col = st.q1 === 0 ? 0x94a3b8 : st.q1 > 0 ? 0xef4444 : 0x3b82f6;
        const q2Col = st.q2 === 0 ? 0x94a3b8 : st.q2 > 0 ? 0xef4444 : 0x3b82f6;
        ctx.q1.material.color.setHex(q1Col);
        ctx.q1.material.emissive.setHex(q1Col);
        ctx.q2.material.color.setHex(q2Col);
        ctx.q2.material.emissive.setHex(q2Col);

        if (isField) {
          ctx.q1.position.set(-1.6, 1.04, 0);
          ctx.q2.position.set(1.6, 1.04, 0);
          if (ctx.q1Ped) ctx.q1Ped.position.x = -1.6;
          if (ctx.q2Ped) ctx.q2Ped.position.x = 1.6;
          const spatialScale = 1.6 / 2.2;
          const px = st.px * spatialScale;
          const pz = -st.py * spatialScale;
          ctx.probe.position.set(px, 0.98, pz);
          if (ctx.probePed) ctx.probePed.position.set(px, 0, pz);
          ctx.scanBridge.position.z = pz;
          const field = sim.fieldAt(st);
          const magnitude = field ? Math.hypot(field.ex, field.ey) : 0;
          const scale = field ? 1.55 / Math.max(1, magnitude,
            Math.hypot(field.first.x, field.first.y), Math.hypot(field.second.x, field.second.y)) : 0;
          ctx.arr1.set([px, 0.98, pz], [(field?.first.x ?? 0) * scale, 0, -(field?.first.y ?? 0) * scale]);
          ctx.arr2.set([px, 0.98, pz], [(field?.second.x ?? 0) * scale, 0, -(field?.second.y ?? 0) * scale]);
          ctx.arrNet.set([px, 1.02, pz], [(field?.ex ?? 0) * scale, 0, -(field?.ey ?? 0) * scale]);
          ctx.probe.material.color.setHex(field ? 0xfbbf24 : 0xef846b);
          ctx.probe.material.emissive.setHex(field ? 0xf59e0b : 0xcf5c43);
          const strength = field ? `${fmt(magnitude / 1000, 2)} kN/C` : 'Ölçüm dışı';
          ctx.reading.paint([st.px, st.py, strength].join('/'), g => {
            g.fillStyle = '#aee6cd';
            g.font = '650 31px system-ui';
            g.fillText('P noktasında alan', 23, 54);
            g.fillStyle = '#faf2d9';
            g.font = '700 43px system-ui';
            g.fillText(strength, 23, 114);
            g.fillStyle = '#d5e4de';
            g.font = '550 27px system-ui';
            g.fillText(`x ${fmt(st.px, 2)} m   y ${fmt(st.py, 2)} m`, 23, 175);
          });
        } else {
          const halfD = st.d * 0.45;
          ctx.q1.position.set(-halfD, 1.04, 0);
          ctx.q2.position.set(halfD, 1.04, 0);
          ctx.q1Ped.position.x = -halfD;
          ctx.q2Ped.position.x = halfD;
          const product = st.q1 * st.q2;
          const attract = product < 0;
          const rawF = Math.abs(product) / st.d ** 2;
          const fullLength = rawF > 1e-4 ? clamp(0.28 + 0.34 * Math.log10(1 + rawF * 2.5), 0.25, 1.5) : 0;
          const length = attract ? Math.min(halfD * 0.91, fullLength) : fullLength;
          ctx.arr1.set([-halfD, 1.31, 0], [attract ? length : -length, 0, 0]);
          ctx.arr2.set([halfD, 1.31, 0], [attract ? -length : length, 0, 0]);
          const strength = fmt(rawF * CONST.k_e * 1e-9, 2);
          const caption = product === 0 ? 'Etkileşim yok' : attract ? 'Çekim' : 'İtme';
          ctx.reading.paint(`${caption}/${strength}/${st.d}`, g => {
            g.font = '650 32px system-ui';
            g.fillStyle = '#d2f0e7';
            g.fillText(caption, 21, 53);
            g.fillStyle = '#f3e3b5';
            g.fillText(`F = ${strength} mN`, 21, 107);
            g.fillStyle = '#e4f0ea';
            g.fillText(`d = ${fmt(st.d, 2)} m`, 21, 157);
          });
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.11.2.3: Faraday Kafesi ve Zırhlama ──
  if (code === 'FİZ.11.2.3') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.8, 2.9, 5.8], [0, 1.2, 0]);
        addBench(vp, 7.2, 3.2, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const dock = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.24, 0.10, 2.78)),
          customMat(vp, { color: 0x385451, roughness: 0.71, metalness: 0.25 }));
        dock.position.y = 0.055;
        dock.receiveShadow = true;
        root.add(dock);
        for (const x of [-2.4, 2.4]) {
          for (const z of [-0.67, 0.67]) addInsulatedPedestal(vp, root, x, 0.10, z, 0.44);
        }
        addContactAO(vp, root, 0, 0.004, 0, 5.44, 2.98);

        const mkPlate = (x, col) => {
          const grp = new THREE.Group();
          const frame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 2.15, 2.15)), pbrMat(vp, 'castIron'));
          frame.castShadow = true;
          const face = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.20, 1.98, 1.98)), customMat(vp, { color: col, roughness: 0.25, metalness: 0.55 }));
          const lug = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 14)), pbrMat(vp, 'brass'));
          lug.rotation.x = Math.PI / 2;
          lug.position.set(0, -0.82, -1.06);
          const boltGeo = vp.track(new THREE.CylinderGeometry(0.026, 0.026, 0.22, 6));
          for (const bz of [-0.95, 0.95]) {
            const bolt = new THREE.Mesh(boltGeo, pbrMat(vp, 'brass'));
            bolt.rotation.z = Math.PI / 2;
            bolt.position.set(0, 0.95, bz);
            grp.add(bolt);
          }
          grp.add(frame, face, lug);
          grp.position.set(x, 1.48, 0);
          root.add(grp);
        };
        mkPlate(-2.4, 0xef4444);
        mkPlate(2.4, 0x3b82f6);

        // High-voltage supply console & red/blue jumper leads to capacitor plates
        addLabPowerSupply(vp, root, -2.55, 0, -1.22, 0.22);
        addJumperCable(vp, root, [-2.78, 0.11, -0.84], [-2.4, 0.66, -1.08], 0.15, 0xef4444);
        addJumperCable(vp, root, [-2.62, 0.11, -0.88], [2.4, 0.66, -1.08], 0.34, 0x2563eb);

        const cage = new THREE.Group();
        cage.position.set(0, 1.42, 0);
        const wire = pbrMat(vp, 'brass', 0xb98d62);
        for (let i = 0; i < 12; i++) {
          const longitude = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1, 0.010, 6, 48)), wire);
          longitude.rotation.y = i * Math.PI / 12;
          cage.add(longitude);
        }
        for (let i = -4; i <= 4; i++) {
          const y = i * 0.19;
          const latitude = new THREE.Mesh(vp.track(new THREE.TorusGeometry(Math.sqrt(1 - y * y), i ? 0.010 : 0.023, 6, 48)), wire);
          latitude.rotation.x = Math.PI / 2;
          latitude.position.y = y;
          cage.add(latitude);
        }
        const groundBus = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.62, 0.035, 0.14)), pbrMat(vp, 'copper'));
        groundBus.position.set(0, 0.02, 0.38);
        const innerProbe = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.16, 16, 12)), pbrMat(vp, 'glow', 0x10b981));
        innerProbe.position.set(0, 1.42, 0);
        const probeStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.035, 1.0, 12)), pbrMat(vp, 'glass'));
        probeStem.position.set(0, 0.92, 0);
        const probeLight = new THREE.PointLight(0x10b981, 0.7, 3.8);
        probeLight.position.set(0, 1.42, 0);
        root.add(cage, groundBus, innerProbe, probeStem, probeLight);

        const externalProbe = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.082, 16, 12)),
          customMat(vp, {color: 0xa0d3cd, emissive: 0x307971, emissiveIntensity: 0.3 }));
        externalProbe.position.set(-1.69, 1.42, 0.48);
        const externalStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.026, 0.035, 1.24, 12)), pbrMat(vp, 'ceramic'));
        externalStem.position.set(-1.69, 0.72, 0.48);
        root.add(externalProbe, externalStem);
        const fieldReadout = addInstrumentDisplay(vp, root, [1.15, 2.47, -0.31], 1.60, 0.74);
        const extArr = vp.makeArrow3D(0xef4444, 0.032);
        const intArr = vp.makeArrow3D(0xf59e0b, 0.028);
        return { root, cage, innerProbe, probeLight, extArr, intArr, fieldReadout, skipStudioPerimeter: true };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.cage) return;
        const intact = Number(st.cageIntact) === 1;
        ctx.cage.visible = intact;
        ctx.cage.scale.setScalar(0.55 * st.rCage);
        if (ctx.probeLight) {
          ctx.probeLight.color.setHex(intact ? 0x10b981 : 0xf59e0b);
          ctx.probeLight.intensity = intact ? 0.55 : 0.95;
        }
        const outside = st.E0;
        const inside = intact ? 0 : outside;
        ctx.extArr.set([-1.80, 1.70, 0.48], [outside * 0.018, 0, 0]);
        ctx.intArr.set([-0.40, 1.42, 0], [inside * 0.018, 0, 0]);
        ctx.fieldReadout.paint(`${intact}/${outside}`, g => {
          g.fillStyle = '#d8ede5';
          g.font = '650 38px system-ui';
          g.fillText(`Dış alan  ${fmt(outside, 0)} kV/m`, 23, 74);
          g.fillStyle = intact ? '#9be7c4' : '#f6ba8a';
          g.fillText(`İç alan   ${fmt(inside, 0)} kV/m`, 23, 147);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.11.2.4 / 11.2.11: Mıknatıs Çifti ve Faraday-Lenz İndüksiyonu ──
  if (code === 'FİZ.11.2.4' || code === 'FİZ.11.2.11') {
    const isFaraday = code === 'FİZ.11.2.11';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.8, 3.0, 5.8], [0, 0.9, 0]);
        addBench(vp, 6.6, isFaraday ? 2.8 : 3.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.08, 0.48)), pbrMat(vp, 'darkSteel'));
        rail.position.y = 0.04;
        const ruler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.4, 0.015, 0.12)), pbrMat(vp, 'ruler'));
        ruler.position.set(0, 0.085, 0.16);
        root.add(rail, ruler);

        const m1 = makeBarMagnet(vp, isFaraday ? 1.35 : 1.24, 0.4, 0.46);
        // Flip m1 around Y so N-pole faces right (+x) toward the coil/m2 (matches 2D & Lenz probe)
        if (isFaraday) m1.rotation.y = Math.PI;
        // Brass/cast-iron slider carriage under m1 so magnet rides smoothly on optical rail
        const m1Carriage = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.12, 0.56)), pbrMat(vp, 'castIron'));
        m1Carriage.position.y = -0.68;
        const m1Stem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.075, 0.54, 16)), pbrMat(vp, 'brass'));
        m1Stem.position.y = -0.40;
        m1.add(m1Carriage, m1Stem);
        m1.position.set(-1.3, 0.85, 0);
        root.add(m1);

        if (isFaraday) {
          const coilGroup = new THREE.Group();
          // Center coil at x = 0 matching Faraday fluxSlope model (was 1.01)
          const bobbin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.49, 0.49, 1.32, 24, 1, true)), pbrMat(vp, 'glass'));
          bobbin.rotation.z = Math.PI / 2;
          bobbin.position.set(0, 0.85, 0);
          const flL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 24)), pbrMat(vp, 'castIron'));
          flL.rotation.z = Math.PI / 2;
          flL.position.set(-0.65, 0.85, 0);
          const flR = flL.clone();
          flR.position.x = 0.65;
          const coilStand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.45, 0.16, 0.82)), pbrMat(vp, 'castIron'));
          coilStand.position.set(0, 0.16, 0);
          coilGroup.add(bobbin, flL, flR, coilStand);
          const rGeo = vp.track(new THREE.TorusGeometry(0.55, 0.04, 10, 26));
          const rMat = pbrMat(vp, 'copper');
          for (let i = 0; i < 8; i++) {
            const ring = new THREE.Mesh(rGeo, rMat);
            ring.rotation.y = Math.PI / 2;
            ring.position.set(-0.56 + i * 0.16, 0.85, 0);
            coilGroup.add(ring);
          }

          const guideMat = pbrMat(vp, 'darkSteel', 0x416c62);
          const railPlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.42, 0.052, 0.54)), guideMat);
          railPlate.position.set(0, 0.12, 0.15);
          const ruler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.25, 0.012, 0.12)), pbrMat(vp, 'ruler'));
          ruler.position.set(0, 0.151, 0.37);
          const coilDatum = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.035, 0.02, 0.19)), pbrMat(vp, 'brass'));
          coilDatum.position.set(0, 0.158, 0.36);
          root.add(railPlate, ruler, coilDatum);

          // Lamp socket + brass screw base + glowing globe + galvanometer dial gauge
          const socketBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.28, 0.10, 20)), pbrMat(vp, 'castIron'));
          socketBase.position.set(0, 1.54, 0);
          const screwShell = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 18)), pbrMat(vp, 'brass'));
          screwShell.position.set(0, 1.64, 0);
          const bulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.22, 18, 16)), pbrMat(vp, 'glow', 0xfef08a));
          bulb.position.set(0, 1.84, 0);

          const galvoStand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.75, 0.14, 0.50)), pbrMat(vp, 'castIron'));
          galvoStand.position.set(2.15, 0.07, -0.55);
          const galvo = addDialGauge(vp, root, 2.15, 0.50, -0.55, 0.36, -0.35);
          addBindingPostPair(vp, root, -0.28, 0.28, 0.24, 0.36);
          addJumperCable(vp, root, [-0.57, 0.56, 0.29], [1.95, 0.18, -0.45], 0.18, 0xb78356);
          addJumperCable(vp, root, [2.32, 0.18, -0.45], [0.14, 1.62, -0.20], 0.19, 0x394b54);
          addJumperCable(vp, root, [-0.14, 1.62, -0.20], [0.57, 0.56, 0.29], 0.16, 0x68858e);
          const poleLights = [-0.70, 0.70].map(x => {
            const collar = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.57, 0.013, 8, 34)),
              customMat(vp, { color: 0xe28c78, emissive: 0xe28c78, emissiveIntensity: 0.45 }));
            collar.position.set(x, 0.85, 0);
            collar.rotation.y = Math.PI / 2;
            root.add(collar);
            return collar;
          });
          const readout = addInstrumentDisplay(vp, root, [0.2, 2.39, -0.59], 1.74, 0.60);

          const coilLight = new THREE.PointLight(0xfbbf24, 0.55, 4.2);
          coilLight.position.set(0, 2.0, 1.1);
          root.add(coilGroup, socketBase, screwShell, bulb, galvoStand, coilLight);
          const arrInd = vp.makeArrow3D(0x10b981, 0.036);
          return { root, m1, bulb, galvoNeedle: galvo.needle, arrInd, poleLights, readout, skipStudioPerimeter: true };
        }

        m1.rotation.y = Math.PI;
        const m2 = makeBarMagnet(vp, 1.24, 0.4, 0.46);
        const m2Carriage = m1Carriage.clone();
        const m2Stem = m1Stem.clone();
        m2.add(m2Carriage, m2Stem);
        m2.position.set(1.3, 0.85, 0);

        const scale = 0.62;
        const platform = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.80, 0.056, 3.07)),
          customMat(vp, { color: 0x3a5651, roughness: 0.82, metalness: 0.20 }));
        platform.position.y = 0.031;
        platform.receiveShadow = true;
        root.add(platform, m2);
        const samplePositions = [[0, 0]];
        for (const y of [-1.7, -0.90, 0.90, 1.7]) {
          for (const x of [-4.6, -3.35, -2.1, -0.95, 0, 0.95, 2.1, 3.35, 4.6]) samplePositions.push([x, y]);
        }
        const rimGeo = vp.track(new THREE.TorusGeometry(0.118, 0.012, 8, 18));
        const stemGeo = vp.track(new THREE.CylinderGeometry(0.018, 0.026, 0.73, 10));
        const pivotGeo = vp.track(new THREE.SphereGeometry(0.026, 10, 8));
        const needleGeo = vp.track(new THREE.ConeGeometry(0.034, 0.125, 10));
        const brass = pbrMat(vp, 'brass');
        const steel = pbrMat(vp, 'steel');
        const north = customMat(vp, { color: 0xe96d61, roughness: 0.39, metalness: 0.26 });
        const south = customMat(vp, { color: 0x5d9fcd, roughness: 0.39, metalness: 0.26 });
        const sensors = samplePositions.map(([x, y]) => {
          const sensor = new THREE.Group();
          const rim = new THREE.Mesh(rimGeo, brass);
          rim.rotation.x = Math.PI / 2;
          rim.position.y = 0.811;
          const stem = new THREE.Mesh(stemGeo, steel);
          stem.position.y = 0.43;
          const axis = new THREE.Mesh(pivotGeo, brass);
          axis.position.y = 0.850;
          const needle = new THREE.Group();
          needle.position.y = 0.85;
          const nTip = new THREE.Mesh(needleGeo, north);
          nTip.rotation.z = -Math.PI / 2;
          nTip.position.x = 0.065;
          const sTip = new THREE.Mesh(needleGeo, south);
          sTip.rotation.z = Math.PI / 2;
          sTip.position.x = -0.065;
          needle.add(nTip, sTip);
          sensor.position.set(x * scale, 0, -y * scale);
          sensor.add(rim, stem, axis, needle);
          root.add(sensor);
          return { x, y, needle };
        });
        const meter = addInstrumentDisplay(vp, root, [0.06, 1.72, -1.22], 1.48, 0.60);
        return { root, m1, m2, sensors, meter, scale, skipStudioPerimeter: true };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.m1) return;
        if (isFaraday) {
          const x = st.xMag;
          ctx.m1.position.x = clamp(x * 0.52, -2.5, 2.5);
          const { emf, current, phi } = inductionCoilState(st);
          ctx.bulb.material.emissiveIntensity = Math.min(1.8, Math.abs(emf) * 0.45);
          ctx.galvoNeedle.rotation.z = clamp(-0.25 * current * 5, -1.25, 1.25);
          ctx.arrInd.set([0, 0.85, 0.72], [clamp(0.25 * emf, -1.2, 1.2), 0, 0]);
          for (const [index, pole] of ctx.poleLights.entries()) {
            const north = index === (emf < 0 ? 0 : 1);
            const color = north ? 0xe46f60 : 0x649bce;
            pole.visible = Math.abs(emf) > 0.04;
            pole.material.color.setHex(color);
            pole.material.emissive.setHex(color);
          }
          ctx.readout.paint([fmt(emf, 2), fmt(phi * 1000, 2)].join('/'), g => {
            g.font = '650 35px system-ui';
            g.fillStyle = '#e4f4ec';
            g.fillText(`EMK   ${fmt(emf, 2)} V`, 22, 64);
            g.fillStyle = '#f3d2a6';
            g.fillText(`Akı    ${fmt(phi * 1000, 2)} mWb`, 22, 125);
          });
        } else {
          const { c1, c2, fieldAt } = sim.fieldMap(st);
          const isRepel = st.config === 'repel';
          ctx.m1.position.x = c1 * ctx.scale;
          ctx.m2.position.x = c2 * ctx.scale;
          ctx.m2.rotation.y = isRepel ? 0 : Math.PI;
          for (const { x, y, needle } of ctx.sensors) {
            const { bx, by } = fieldAt(x, y);
            needle.visible = Math.hypot(bx, by) > 1e-4;
            if (needle.visible) needle.rotation.y = Math.atan2(by, bx);
          }
          const result = sim.measure(st);
          const strength = result.row[3];
          ctx.meter.paint(`${strength}/${isRepel}`, g => {
            g.fillStyle = '#cfebe3';
            g.font = '650 34px system-ui';
            g.fillText('Orta noktada alan', 22, 55);
            g.fillStyle = '#f2d49d';
            g.font = '700 44px system-ui';
            g.fillText(`${strength} μT`, 22, 129);
          });
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.11.3.1: Aydınlanma Şiddeti ve Fotometre ──
  if (code === 'FİZ.11.3.1') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([-2.8, 3.19, 6.86], [0, 0.94, 0], 1.10);
        addBench(vp, 6.4, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const sourceX = -2.36, beamY = 1.06, metersToScene = 1.08;
        const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.09, 0.42)), pbrMat(vp, 'darkSteel'));
        rail.position.y = 0.045;
        const railRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.4, 0.015, 0.12)), pbrMat(vp, 'ruler'));
        railRuler.position.set(0, 0.098, 0.13);
        const stopGeo = vp.track(new THREE.BoxGeometry(0.09, 0.13, 0.46));
        [-2.82, 2.82].forEach((sx) => {
          const stop = new THREE.Mesh(stopGeo, pbrMat(vp, 'brass'));
          stop.position.set(sx, 0.065, 0);
          root.add(stop);
        });
        addContactAO(vp, root, 0, 0.004, 0, 5.8, 0.72);
        addContactAO(vp, root, sourceX, 0.004, 0, 0.75, 0.75);
        addOpticalPost(vp, root, sourceX, 0.09, 0, 0.92);
        addOpticalLantern(vp, root, sourceX - 0.29, beamY, 0, 0xfef08a);
        const emitter = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.061, 16, 12)),
          customMat(vp, { color: 0xfff5c2, emissive: 0xffd66b, emissiveIntensity: 0.8 }));
        emitter.position.set(sourceX, beamY, 0);
        const lampLight = new THREE.PointLight(0xfef08a, 0.85, 4.8);
        lampLight.position.copy(emitter.position);
        const raySamples = [-0.56, -0.28, 0, 0.28, 0.56];
        const rays = raySamples.map(() => vp.makeArrow3D(0xe7a73e, 0.023));
        const normal = vp.makeArrow3D(0x31d7a8, 0.027);
        for (let i = 0; i <= 40; i++) {
          const height = i % 10 === 0 ? 0.084 : 0.038;
          const tick = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.013, 0.012, height)), pbrMat(vp, 'brass'));
          tick.position.set(sourceX + i * metersToScene / 10, 0.112, 0.15);
          root.add(tick);
        }
        const readout = addInstrumentDisplay(vp, root, [0, 2.53, -0.28], 3.12, 0.98);

        const screenPost = addOpticalPost(vp, root, 1.2, 0.09, 0, 0.45);
        addContactAO(vp, screenPost, 0, -0.086, 0, 0.68, 0.68);
        const gonioCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 20)), pbrMat(vp, 'brass'));
        gonioCollar.position.set(0, 0.43, 0);
        const gonioScrew = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 10)), pbrMat(vp, 'copper'));
        gonioScrew.rotation.x = Math.PI / 2;
        gonioScrew.position.set(0, 0.43, 0.15);
        screenPost.add(gonioCollar, gonioScrew);

        const screen = new THREE.Group();
        const screenFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.12, 1.66, 1.66)), pbrMat(vp, 'castIron'));
        screenFrame.castShadow = true;
        const screenMat = customMat(vp, { color: 0xf8fafc, emissive: 0xfef08a, emissiveIntensity: 0.45, roughness: 0.35 });
        const screenFace = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 1.52, 1.52)), screenMat);
        screen.add(screenFrame, screenFace);
        screen.position.set(1.2, beamY, 0);
        const detector = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.10, 0.025, 20)),
          customMat(vp, { color: 0x72dbbd, roughness: 0.3, metalness: 0.4 }));
        detector.rotation.z = Math.PI / 2;
        detector.position.x = -0.081;
        screen.add(detector);

        root.add(rail, railRuler, emitter, lampLight, screen);
        return { root, sourceX, beamY, metersToScene, emitter, rays, raySamples, normal, readout,
          screen, screenPost, screenMat, lampLight, skipStudioPerimeter: true };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.screen) return;
        const rad = deg2rad(st.alpha);
        const cosine = Math.cos(rad);
        const sine = Math.sin(rad);
        const x = ctx.sourceX + ctx.metersToScene * st.d;
        const illum = st.I * cosine / st.d ** 2;
        ctx.screen.position.x = ctx.screenPost.position.x = x;
        ctx.screen.rotation.y = rad;
        ctx.rays.forEach((ray, i) => {
          const lateral = ctx.raySamples[i];
          ray.set([ctx.sourceX, ctx.beamY, 0],
            [x - 0.071 * cosine + lateral * sine - ctx.sourceX, 0, 0.071 * sine + lateral * cosine]);
        });
        ctx.normal.set([x - 0.075 * cosine, ctx.beamY, 0.075 * sine], [-cosine * 0.94, 0, sine * 0.94]);
        ctx.screenMat.emissiveIntensity = 1.16 * Math.tanh(illum / 110);
        ctx.lampLight.intensity = st.I / 190;
        ctx.emitter.material.emissiveIntensity = st.I / 280;
        ctx.readout.paint([st.I, st.d, st.alpha].join('/'), g => {
          g.fillStyle = '#a7dcd3';
          g.font = '650 23px system-ui';
          g.fillText('FOTOMETRE', 23, 43);
          g.fillStyle = '#fff0c4';
          g.font = '750 46px system-ui';
          g.fillText(`${fmt(illum, 2)} lx`, 22, 96);
          g.fillStyle = '#dceae7';
          g.font = '550 23px system-ui';
          g.fillText(`${fmt(st.d, 2)} m  ·  ${st.alpha}°  ·  ${fmt(4 * Math.PI * st.I, 0)} lm`, 22, 138);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.11.3.2 / 11.3.3: Düzlem Ayna & Küresel Aynalar ──
  if (code === 'FİZ.11.3.2' || code === 'FİZ.11.3.3') {
    const isPlane = code === 'FİZ.11.3.2';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        if (isPlane) vp.setCamera([-1.5, 3.75, 6.45], [0, 0.86, 0]);
        else vp.setCamera([-3.2, 3.42, 6.85], [0, 1.02, 0], 1.12);
        addBench(vp, 6.8, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const periscope = isPlane ? addPeriscopeCutaway(vp, root) : null;
        const mirrorBench = new THREE.Group();
        root.add(mirrorBench);

        const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.2, 0.09, 0.42)), pbrMat(vp, 'darkSteel'));
        rail.position.y = 0.045;
        const railRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.0, 0.015, 0.12)), pbrMat(vp, 'ruler'));
        railRuler.position.set(0, 0.098, 0.13);
        addOpticalPost(vp, mirrorBench, 0, 0.09, 0, 0.35);

        const mirrorGeo = isPlane
          ? vp.track(new THREE.BoxGeometry(0.08, 1.65, 1.85))
          : new THREE.BufferGeometry();
        const mirror = new THREE.Mesh(mirrorGeo, customMat(vp, { color: 0xbae6fd, metalness: 0.92, roughness: 0.08, side: THREE.DoubleSide }));
        mirror.position.set(0, 0.95, 0);
        if (isPlane) {
          mirror.position.x = 0.04;
          const backing = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.05, 1.74, 1.94)), pbrMat(vp, 'castIron'));
          backing.position.x = 0.065;
          mirror.add(backing);
        }
        const frame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.11, 1.90)), pbrMat(vp, 'darkSteel'));
        frame.position.set(0, 0.12, 0);
        mirrorBench.add(frame);
        const sourcePost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.043, 0.076, 1, 14)), pbrMat(vp, 'brass'));
        mirrorBench.add(sourcePost);
        const { group: source } = addOpticalLantern(vp, mirrorBench, -1.7, 1.4, 0, 0xffac45);
        source.visible = sourcePost.visible = isPlane;
        const normalGeo = vp.track(new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-2.77, 0.95, 0.015), new THREE.Vector3(2.77, 0.95, 0.015)
        ]));
        const normal = new THREE.Line(normalGeo, vp.track(new THREE.LineDashedMaterial({
          color: 0x355b6c, dashSize: 0.13, gapSize: 0.08
        })));
        normal.computeLineDistances();
        mirrorBench.add(normal);

        const objPost = addOpticalPost(vp, mirrorBench, -1.6, 0.09, 0, 0.35);
        const imgPost = addOpticalPost(vp, mirrorBench, 1.6, 0.09, 0, 0.35);
        if (!isPlane) imgPost.visible = false;

        const obj = new THREE.Group();
        const shaftGeo = vp.track(new THREE.CylinderGeometry(0.04, 0.04, 0.76, 14));
        const headGeo = vp.track(new THREE.ConeGeometry(0.12, 0.24, 16));
        const objectMat = pbrMat(vp, 'glow', 0xf59e0b);
        const imageMat = customMat(vp, {
          color: 0xa78bfa, transparent: true, opacity: 0.7, emissive: 0x7c3aed, emissiveIntensity: 0.3
        });
        const img = new THREE.Group();
        for (const [target, material] of [[obj, objectMat], [img, imageMat]]) {
          const shaft = new THREE.Mesh(shaftGeo, material);
          const head = new THREE.Mesh(headGeo, material);
          shaft.position.y = 0.38;
          head.position.y = 0.88;
          target.add(shaft, head);
        }
        mirrorBench.add(rail, railRuler, mirror, obj, img);

        const diagramRay = color => vp.makeArrow3D(color, 0.024, { overlay: true });
        const rayIn = diagramRay(0xb64b0b);
        const rayOut = diagramRay(0xc71f49);
        const imageRays = isPlane ? [0x22d3ee, 0xf59e0b].map(color => {
          const extensionGeo = vp.track(new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(), new THREE.Vector3(1, 1, 0)
          ]));
          const extensionMat = vp.track(new THREE.LineDashedMaterial({
            color: 0xa78bfa, dashSize: 0.10, gapSize: 0.065
          }));
          const extension = new THREE.Line(extensionGeo, extensionMat);
          extension.frustumCulled = false;
          extension.computeLineDistances();
          mirrorBench.add(extension);
          return { incoming: diagramRay(color), outgoing: diagramRay(color), extension };
        }) : [];
        const specialRays = isPlane ? [] : [
          ['parallel', 0xf34f59], ['focus', 0x28bb89], ['center', 0xf0a340], ['vertex', 0xa783eb]
        ].map(([id, color]) => {
          const extGeo = vp.track(new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(), new THREE.Vector3(1, 1, 0)
          ]));
          const extMat = vp.track(new THREE.LineDashedMaterial({
            color: 0xa78bfa, dashSize: 0.09, gapSize: 0.06
          }));
          const extension = new THREE.Line(extGeo, extMat);
          extension.visible = false;
          mirrorBench.add(extension);
          const { group: emitter } = addOpticalLantern(vp, mirrorBench, -2.25, 1.1, 0, color);
          emitter.scale.setScalar(0.47);
          return { id, emitter, incoming: diagramRay(color), outgoing: diagramRay(color), extension };
        });
        const focalPin = isPlane ? null : new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.06, 12, 10)),
          pbrMat(vp, 'brass')
        );
        const centerPin = isPlane ? null : new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.06, 12, 10)),
          pbrMat(vp, 'steel')
        );
        let curvatureReadout;
        let focalPost = null;
        let centerPost = null;
        if (!isPlane) {
          addContactAO(vp, root, 0, 0.004, 0, 0.85, 2.2);
          const railBoltGeo = vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 6));
          for (const rx of [-2.85, -1.4, 1.4, 2.85]) {
            const rb = new THREE.Mesh(railBoltGeo, pbrMat(vp, 'brass'));
            rb.position.set(rx, 0.10, -0.14);
            root.add(rb);
          }
          const mirrorCollar = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.84, 0.025, 10, 32)), pbrMat(vp, 'brass'));
          mirrorCollar.rotation.y = Math.PI / 2;
          mirrorCollar.position.set(0, 0.95, 0);
          focalPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.016, 0.024, 0.82, 10)), pbrMat(vp, 'brass'));
          centerPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.016, 0.024, 0.82, 10)), pbrMat(vp, 'steel'));
          const mirrorLight = new THREE.PointLight(0xf59e0b, 0.65, 4.2);
          mirrorLight.position.set(-1.1, 1.35, 0.9);
          curvatureReadout = addInstrumentDisplay(vp, root, [0.68, 2.40, -0.27], 2.72, 0.91);
          const rimGeo = vp.track(new THREE.BoxGeometry(0.21, 0.17, 0.28));
          for (const y of [0.29, 1.64]) {
            const jaw = new THREE.Mesh(rimGeo, pbrMat(vp, 'darkSteel'));
            jaw.position.set(0.16, y, 0);
            root.add(jaw);
          }
          root.add(mirrorCollar, focalPost, centerPost, mirrorLight);
        }
        let scaleDeck, protractor;
        if (isPlane) {
          scaleDeck = new THREE.Group();
          const tickMat = pbrMat(vp, 'brass');
          const smallTick = vp.track(new THREE.BoxGeometry(0.015, 0.014, 0.07));
          const largeTick = vp.track(new THREE.BoxGeometry(0.021, 0.018, 0.15));
          for (let i = -9; i <= 9; i++) {
            const tick = new THREE.Mesh(i % 2 === 0 ? largeTick : smallTick, tickMat);
            tick.position.set(i * 0.24, 0.13, 0.23);
            scaleDeck.add(tick);
          }
          mirrorBench.add(scaleDeck);
          protractor = new THREE.Group();
          const graduations = [];
          for (let angle = -75; angle <= 75; angle += 5) {
            const rad = deg2rad(angle);
            const from = angle % 15 === 0 ? 0.49 : 0.56;
            graduations.push(
              -from * Math.cos(rad), from * Math.sin(rad), 0.10,
              -0.63 * Math.cos(rad), 0.63 * Math.sin(rad), 0.10
            );
          }
          const arcGeometry = vp.track(new THREE.BufferGeometry());
          arcGeometry.setAttribute('position', new THREE.Float32BufferAttribute(graduations, 3));
          const arc = new THREE.LineSegments(arcGeometry, vp.track(new THREE.LineBasicMaterial({ color: 0xc29b60 })));
          protractor.add(arc);
          protractor.position.set(0, 0.95, 0);
          mirrorBench.add(protractor);
          const planeLight = new THREE.PointLight(0xfbbf24, 0.65, 4.2);
          planeLight.position.set(-1.1, 1.4, 0.9);
          root.add(planeLight);
        }
        if (focalPin) root.add(focalPin, centerPin);
        if (periscope) periscope.root.visible = false;
        return { root, mirrorBench, periscope, scaleDeck, protractor, curvatureReadout, mirror, obj, objPost, img, imgPost, rayIn, rayOut, imageRays, specialRays, source, sourcePost, focalPin, centerPin, focalPost, centerPost };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.mirror) return;
        if (isPlane) {
          const d = st.dObj * 0.48;
          const h = st.hObj * 0.48;
          const axisY = 0.95;
          const screen = st.activeScreen || 'reflection';
          const usingPeriscope = screen === 'periscope';
          renderPeriscopeCutaway(ctx.periscope, st, usingPeriscope);
          ctx.mirrorBench.visible = !usingPeriscope;
          if (usingPeriscope) {
            ctx.rayIn.group.visible = ctx.rayOut.group.visible = false;
            for (const ray of ctx.imageRays) {
              ray.incoming.group.visible = ray.outgoing.group.visible = false;
              ray.extension.visible = false;
            }
            return;
          }
          const showReflection = screen !== 'image';
          const showImage = screen !== 'reflection';
          ctx.source.visible = ctx.sourcePost.visible = ctx.protractor.visible = showReflection;
          ctx.scaleDeck.visible = showImage;
          for (const part of [ctx.obj, ctx.img, ctx.objPost, ctx.imgPost]) part.visible = showImage;

          ctx.obj.scale.y = ctx.img.scale.y = h;
          ctx.obj.position.set(-d, axisY, 0);
          ctx.img.position.set(d, axisY, 0);
          ctx.objPost.position.x = -d;
          ctx.imgPost.position.x = d;

          if (showReflection) {
            ctx.rayIn.group.visible = ctx.rayOut.group.visible = true;
            const theta = deg2rad(st.thetaI);
            const length = Math.min(1.85, 0.80 / Math.sin(theta));
            const dx = length * Math.cos(theta);
            const dy = length * Math.sin(theta);
            const baseX = -dx - 0.25 * Math.cos(theta);
            const sourceY = axisY + dy + 0.25 * Math.sin(theta);
            ctx.source.position.set(baseX, sourceY, 0);
            ctx.source.rotation.z = -theta;
            ctx.sourcePost.scale.y = sourceY - 0.09;
            ctx.sourcePost.position.set(baseX, 0.09 + ctx.sourcePost.scale.y / 2, 0);
            ctx.rayIn.set([-dx, axisY + dy, 0], [dx, -dy, 0]);
            ctx.rayOut.set([0, axisY, 0], [-dx, -dy, 0]);
          } else {
            ctx.rayIn.group.visible = ctx.rayOut.group.visible = false;
          }

          const imgRayMode = screen === 'combined' ? 'none' : (st.imageRays || 'two');
          for (const [index, ray] of ctx.imageRays.entries()) {
            const rayActive = showImage && (imgRayMode === 'two' || (imgRayMode === 'one' && index === 0));
            ray.extension.visible = rayActive;
            if (!rayActive) {
              ray.incoming.group.visible = ray.outgoing.group.visible = false;
              continue;
            }
            ray.incoming.group.visible = ray.outgoing.group.visible = true;
            const hitY = axisY + index * h * 0.5;
            const tipY = axisY + h;
            const dy = hitY - tipY;
            const run = Math.min(0.95, (hitY - 0.09) / -dy);
            ray.incoming.set([-d, tipY, 0], [d, dy, 0]);
            ray.outgoing.set([0, hitY, 0], [-d * run, dy * run, 0]);
            const points = ray.extension.geometry.attributes.position;
            points.setXYZ(0, 0.08, hitY - dy * 0.08 / d, 0);
            points.setXYZ(1, d, tipY, 0);
            points.needsUpdate = true;
            const distance = ray.extension.geometry.attributes.lineDistance;
            distance.setX(1, Math.hypot(d - 0.08, dy * (1 - 0.08 / d)));
            distance.needsUpdate = true;
          }
        } else {
          const concave = st.mirrorType !== 'convex';
          const focus = st.fMag * (concave ? -1 : 1);
          const scale = 0.50;
          const f = focus * scale;
          if (ctx.focus !== f) {
            ctx.focus = f;
            const THREE = vp.THREE;
            const profile = Array.from({ length: 25 }, (_, i) => {
              const height = 0.80 * i / 24;
              return new THREE.Vector2(height, sphericalMirrorSurface(f, height));
            });
            // Renderer owns the current geometry through the mirror mesh.
            ctx.mirror.geometry.dispose();
            ctx.mirror.geometry = new THREE.LatheGeometry(profile, 48);
            ctx.mirror.rotation.set(0, 0, -Math.PI / 2);
          }
          for (const part of [ctx.obj, ctx.img, ctx.objPost, ctx.imgPost, ctx.rayIn.group, ctx.rayOut.group]) part.visible = false;

          const axisY = 0.95;
          ctx.focalPin.position.set(f, axisY, 0);
          ctx.centerPin.position.set(2 * f, axisY, 0);
          ctx.focalPost.position.set(f, 0.50, 0);
          ctx.centerPost.position.set(2 * f, 0.50, 0);
          const clipEnd = ([x, y], [tx, ty]) => {
            const fraction = ty < -1.72 ? (-1.72 - y) / (ty - y) : ty > 2.96 ? (2.96 - y) / (ty - y) : 1;
            return [x + (tx - x) * fraction, y + (ty - y) * fraction];
          };
          const shoot = (ray, [x, y], [tx, ty]) => ray.set([x * scale, axisY + y * scale, 0],
            [(tx - x) * scale, (ty - y) * scale, 0]);
          const activeRay = st.rayMode || 'parallel';
          for (const [index, path] of sphericalMirrorRays(focus).entries()) {
            const ray = ctx.specialRays[index];
            const show = activeRay === 'all' || activeRay === path.id;
            ray.emitter.visible = ray.incoming.group.visible = ray.outgoing.group.visible = show;
            ray.extension.visible = Boolean(show && path.extension);
            if (!show) continue;
            const start = clipEnd(path.hit, path.start);
            shoot(ray.incoming, start, path.hit);
            shoot(ray.outgoing, path.hit, clipEnd(path.hit, path.end));
            const [hx, hy] = path.hit;
            const heading = Math.atan2(hy - start[1], hx - start[0]);
            ray.emitter.rotation.z = heading;
            ray.emitter.position.set(start[0] * scale - 0.14 * Math.cos(heading),
              axisY + start[1] * scale - 0.14 * Math.sin(heading), 0);
            if (path.extension) {
              const pts = ray.extension.geometry.attributes.position;
              pts.setXYZ(0, hx * scale, axisY + hy * scale, 0);
              pts.setXYZ(1, path.extension[0] * scale, axisY, 0);
              pts.needsUpdate = true;
              ray.extension.computeLineDistances();
            }
          }
          const rayLabel = { parallel: '1. Paralel', focus: '2. Odak', center: '3. Merkez', vertex: '4. Tepe', all: 'Tümü (4)' }[activeRay] || '1. Paralel';
          ctx.curvatureReadout.paint([focus, activeRay].join('/'), g => {
            g.fillStyle = '#9cd8cc';
            g.font = '650 26px system-ui';
            g.fillText(`${concave ? 'ÇUKUR AYNA' : 'TÜMSEK AYNA'} · ${rayLabel}`, 23, 46);
            g.fillStyle = '#e6f3ee';
            g.font = '700 34px system-ui';
            g.fillText(`|f| = ${fmt(st.fMag, 1)} m`, 23, 101);
            g.fillStyle = '#f2ce99';
            g.font = '550 25px system-ui';
            g.fillText(`R = ${fmt(2 * st.fMag, 1)} m`, 23, 145);
          });
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.11.3.6: Görünür Derinlik ──
  if (code === 'FİZ.11.3.6') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([1.09, 2.63, 6.10], [0, 1.28, 0.20], 1.09);
        addBench(vp, 5.6, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);
        const ironMat = pbrMat(vp, 'castIron');
        const darkMat = pbrMat(vp, 'darkSteel');
        const steelMat = pbrMat(vp, 'steel');
        const brassMat = pbrMat(vp, 'brass');
        const copperMat = pbrMat(vp, 'copper');
        const bx = -0.44;
        const addSolid = (geo, mat, x, y, z, parent = root, cast = true) => {
          const m = new THREE.Mesh(geo, mat);
          m.position.set(x, y, z);
          m.castShadow = cast;
          m.receiveShadow = true;
          parent.add(m);
          return m;
        };

        // Flanged circular leveling pedestal & retention clips cradling the refraction vessel
        addSolid(vp.track(new THREE.CylinderGeometry(1.28, 1.35, 0.055, 36)), ironMat, bx, 0.028, 0);
        const pedRim = addSolid(vp.track(new THREE.TorusGeometry(1.27, 0.026, 10, 40)), brassMat, bx, 0.056, 0, root, false);
        pedRim.rotation.x = Math.PI / 2;
        addSolid(vp.track(new THREE.CylinderGeometry(1.07, 1.07, 0.018, 32)), customMat(vp, { color: 0x0b2230, roughness: 0.78 }), bx, 0.068, 0, root, false);
        const clipGeo = vp.track(new THREE.BoxGeometry(0.10, 0.14, 0.08));
        const footGeo = vp.track(new THREE.CylinderGeometry(0.085, 0.10, 0.03, 12));
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const cl = addSolid(clipGeo, steelMat, bx + 1.19 * Math.cos(a), 0.11, 1.19 * Math.sin(a));
          cl.rotation.y = -a;
          if (i % 2 === 0 || i === 1) addSolid(footGeo, brassMat, bx + 1.24 * Math.cos(a), 0.014, 1.24 * Math.sin(a), root, false);
        }
        addContactAO(vp, root, bx, 0.004, 0, 2.98, 2.98);

        const b = addBeakerWithFluid(vp, root, bx, 0.04, 0, 1.15, 2.10, 0x06b6d4);
        const surface = 1.76, depthScale = 0.36;
        b.fluid.scale.y = surface - 0.10;
        b.fluid.position.y = (surface + 0.10) / 2;
        b.fluidMat.opacity = 0.44;
        b.fluidMat.depthWrite = false;
        const rimCollar = addSolid(vp.track(new THREE.TorusGeometry(1.16, 0.024, 10, 40)), darkMat, bx, 2.12, 0, root, false);
        rimCollar.rotation.x = Math.PI / 2;
        const menMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, transparent: true, opacity: 0.68, depthWrite: false });
        const menRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.11, 0.018, 8, 40)), menMat);
        menRing.rotation.x = Math.PI / 2;
        menRing.position.set(bx, surface, 0);
        root.add(menRing);

        // Overhead cantilever sighting microscope / observer eyepiece mast on left
        const mx = -2.02;
        const mz = -0.28;
        addSolid(vp.track(new THREE.CylinderGeometry(0.28, 0.33, 0.08, 22)), ironMat, mx, 0.04, mz);
        addContactAO(vp, root, mx, 0.004, mz, 0.84, 0.84);
        const boltGeo = vp.track(new THREE.CylinderGeometry(0.026, 0.026, 0.032, 6));
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + Math.PI / 4;
          addSolid(boltGeo, brassMat, mx + 0.21 * Math.cos(a), 0.092, mz + 0.21 * Math.sin(a), root, false);
        }
        addSolid(vp.track(new THREE.CylinderGeometry(0.046, 0.058, 2.66, 16)), darkMat, mx, 1.38, mz);
        addSolid(vp.track(new THREE.CylinderGeometry(0.082, 0.086, 0.08, 16)), brassMat, mx, 1.96, mz);
        addSolid(vp.track(new THREE.BoxGeometry(0.18, 0.16, 0.18)), ironMat, mx, 2.66, mz);
        const boom = addSolid(vp.track(new THREE.CylinderGeometry(0.034, 0.034, 1.72, 12)), steelMat, -1.23, 2.66, 0.01);
        orientCylinderSegment(THREE, boom, mx, 2.66, mz, bx, 2.66, 0.30, 1);
        // Brass vertical sighting tube positioned directly above the refraction column
        addSolid(vp.track(new THREE.CylinderGeometry(0.095, 0.115, 0.12, 18)), ironMat, bx, 2.66, 0.30);
        addSolid(vp.track(new THREE.CylinderGeometry(0.085, 0.125, 0.38, 20)), brassMat, bx, 2.52, 0.30);
        addSolid(vp.track(new THREE.TorusGeometry(0.125, 0.02, 8, 22)), darkMat, bx, 2.34, 0.30, root, false).rotation.x = Math.PI / 2;
        addSolid(vp.track(new THREE.CylinderGeometry(0.068, 0.068, 0.10, 16)), darkMat, bx, 2.75, 0.30);
        const eyeLens = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.105, 0.105, 0.018, 18)),
          customMat(vp, { color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.12 })
        );
        eyeLens.position.set(bx, 2.33, 0.30);
        root.add(eyeLens);
        const beams = [-1, 1].map(() => {
          const ghostGeo = vp.track(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]));
          const ghost = new THREE.Line(ghostGeo, vp.track(new THREE.LineDashedMaterial({
            color: 0xbe91f3, dashSize: 0.052, gapSize: 0.040, depthTest: false, transparent: true, opacity: 0.86
          })));
          ghost.frustumCulled = false;
          ghost.renderOrder = 101;
          root.add(ghost);
          return {
            incident: vp.makeArrow3D(0xf18357, 0.020, { overlay: true }),
            emergent: vp.makeArrow3D(0x51d3af, 0.020, { overlay: true }),
            ghost
          };
        });
        // Framed vertical depth scale post with sliding real/apparent Vernier indicator jaws
        const gx = 0.91;
        const gz = 0.65;
        addSolid(vp.track(new THREE.BoxGeometry(0.36, 0.08, 0.34)), ironMat, gx, 0.04, gz);
        addContactAO(vp, root, gx, 0.004, gz, 0.58, 0.54);
        addSolid(vp.track(new THREE.BoxGeometry(0.11, 1.88, 0.025)), darkMat, gx, 0.96, gz - 0.02);
        const depthGauge = addSolid(vp.track(new THREE.BoxGeometry(0.087, 1.85, 0.028)), darkMat, gx, 0.96, gz + 0.005, root, false);
        const minorTick = vp.track(new THREE.BoxGeometry(0.043, 0.008, 0.011));
        const majorTick = vp.track(new THREE.BoxGeometry(0.078, 0.012, 0.011));
        for (let i = 0; i <= 20; i++) {
          addSolid(i % 5 === 0 ? majorTick : minorTick, brassMat, gx, surface - i * depthScale / 5, gz + 0.035, root, false);
        }
        addSolid(vp.track(new THREE.BoxGeometry(0.14, 0.05, 0.08)), brassMat, gx, 1.91, gz);
        const ptrReal = addSolid(vp.track(new THREE.BoxGeometry(0.19, 0.036, 0.065)), customMat(vp, { color: 0xd97706, roughness: 0.3, metalness: 0.35 }), gx - 0.06, surface - 0.6, gz, root, false);
        const ptrApp = addSolid(vp.track(new THREE.BoxGeometry(0.19, 0.036, 0.065)), customMat(vp, { color: 0x8b5cf6, roughness: 0.3, metalness: 0.35 }), gx + 0.06, surface - 0.4, gz, root, false);

        // Detailed milled brass target coin
        const realCoin = new THREE.Group();
        addSolid(vp.track(new THREE.CylinderGeometry(0.26, 0.265, 0.07, 28)), brassMat, 0, 0, 0, realCoin);
        addSolid(vp.track(new THREE.CylinderGeometry(0.17, 0.17, 0.082, 22)), copperMat, 0, 0, 0, realCoin, false);
        for (const ry of [-0.034, 0.035]) {
          const cr = addSolid(vp.track(new THREE.TorusGeometry(0.252, 0.02, 8, 28)), brassMat, 0, ry, 0, realCoin, false);
          cr.rotation.x = Math.PI / 2;
        }

        const appCoin = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(0.26, 0.038, 10, 24)),
          vp.track(new THREE.MeshBasicMaterial({ color: 0x803fd0, transparent: true, depthTest: false, depthWrite: false }))
        );
        appCoin.rotation.x = Math.PI / 2;
        appCoin.renderOrder = 101;
        const references = [0xa65013, 0x7237bd].map(color => vp.makeArrow3D(color, 0.025, { overlay: true }));
        const display = addInstrumentDisplay(vp, root, [1.40, 2.30, 0.14], 2.14, 0.70);
        addSolid(vp.track(new THREE.CylinderGeometry(0.044, 0.058, 1.78, 14)), darkMat, 1.35, 0.89, 0.05);
        addSolid(vp.track(new THREE.CylinderGeometry(0.082, 0.086, 0.08, 14)), brassMat, 1.35, 0.94, 0.05);
        addSolid(vp.track(new THREE.BoxGeometry(0.48, 0.085, 0.40)), ironMat, 1.35, 0.042, 0.05);
        addSolid(vp.track(new THREE.BoxGeometry(2.22, 0.76, 0.05)), darkMat, 1.40, 2.30, 0.05);
        addContactAO(vp, root, 1.35, 0.004, 0.05, 0.72, 0.64);
        for (const fx of [1.18, 1.52]) {
          for (const fz of [-0.09, 0.19]) addSolid(boltGeo, steelMat, fx, 0.096, fz, root, false);
        }
        const bathLight = new THREE.PointLight(0x38bdf8, 0.55, 4.5);
        bathLight.position.set(0, 2.2, 1.1);
        root.add(realCoin, appCoin, bathLight);
        return { root, depthGauge, b, menMat, beams, ptrReal, ptrApp, realCoin, appCoin, references, display, surface, depthScale, skipStudioPerimeter: true };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.realCoin) return;
        const nMap = { water: 1.33, glass: 1.5, diamond: 2.42 };
        const nMed = nMap[st.medium] || 1.33;
        const hReal = st.hReal;
        const { apparent: hApp, surfaceOffset, emergentSlope } = apparentDepthState(hReal, st.nObs, nMed);
        const { surface, depthScale } = ctx;
        const medHex = ({ water: 0x159fbf, glass: 0x7ab9ab, diamond: 0xa49ee5 })[st.medium] ?? 0x159fbf;
        ctx.b.fluidMat.color.setHex(medHex);
        ctx.menMat.color.setHex(medHex);
        const center = -0.44, z = 0.30;
        const yReal = surface - hReal * depthScale;
        const yApp = surface - hApp * depthScale;
        ctx.realCoin.position.set(center, yReal, z);
        ctx.appCoin.position.set(center, yApp, z);
        ctx.appCoin.visible = Math.abs(hApp - hReal) > 0.01;
        ctx.ptrReal.position.y = yReal;
        ctx.ptrApp.position.y = yApp;
        ctx.references[0].set([0.77, surface, 0.62], [0, yReal - surface, 0]);
        ctx.references[1].set([1.01, surface, 0.62], [0, yApp - surface, 0]);
        ctx.beams.forEach(({ incident, emergent, ghost }, i) => {
          const sign = i ? 1 : -1;
          const offset = sign * surfaceOffset * depthScale;
          const rise = 0.54;
          incident.set([center, yReal, z], [offset, surface - yReal, 0]);
          emergent.set([center + offset, surface, z], [sign * emergentSlope * rise, rise, 0]);
          const position = ghost.geometry.attributes.position;
          position.setXYZ(0, center + offset, surface, z);
          position.setXYZ(1, center, yApp, z);
          position.needsUpdate = true;
          ghost.computeLineDistances();
          ghost.visible = ctx.appCoin.visible;
        });
        ctx.display.paint(`${hReal}/${hApp}`, g => {
          g.font = '650 31px system-ui';
          g.fillStyle = '#ffd398';
          g.fillText(`Gerçek   ${fmt(hReal, 2)} m`, 20, 53);
          g.fillStyle = '#e2bdff';
          g.fillText(`Görünür   ${fmt(hApp, 2)} m`, 20, 104);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.11.3.10: Merceklerde Görüntü ve Büyüteç ──
  if (code !== 'FİZ.11.3.10') return null;
  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([-1.45, 3.08, 6.88], [0, 1.03, 0], 1.07);
      addBench(vp, 7.8, 2.5, 0);
      const root = new THREE.Group();
      vp.simRoot.add(root);

      const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(7.3, 0.10, 0.42)), pbrMat(vp, 'darkSteel'));
      rail.position.y = 0.05;
      const railRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(7.1, 0.015, 0.12)), pbrMat(vp, 'ruler'));
      railRuler.position.set(0, 0.108, 0.13);

      const trimMat = pbrMat(vp, 'brass');
      const tickGeo = [0.043, 0.10].map(length => vp.track(new THREE.BoxGeometry(0.014, 0.011, length)));
      for (let i = -12; i <= 12; i++) {
        const tick = new THREE.Mesh(tickGeo[i % 2 === 0 ? 1 : 0], trimMat);
        tick.position.set(i * 0.26, 0.115, 0.25);
        root.add(tick);
      }
      const zero = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.027, 0.018, 0.15)), pbrMat(vp, 'copper'));
      zero.position.set(0, 0.125, 0.27);
      root.add(zero);
      const focusIndicators = [-2, -1, 1, 2].map(multiplier => {
        const pick = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.085, 0.065, 0.22)),
          customMat(vp, { color: Math.abs(multiplier) === 1 ? 0x39c9bd : 0x69a3de, metalness: 0.36 }));
        root.add(pick);
        return { multiplier, pick };
      });

      // Central lens pedestal & true LatheGeometry biconvex / biconcave lenses
      addOpticalPost(vp, root, 0, 0.1, 0, 0.35);
      const convexLens = addOpticsLens(vp, root, true, 0.86, 1.15);
      const concaveLens = addOpticsLens(vp, root, false, 0.86, 1.15);
      concaveLens.visible = false;

      // Finned collimator illuminator lantern behind object target
      const lanternPost = addOpticalPost(vp, root, -2.6, 0.1, 0, 1.02);
      const lantern = addOpticalLantern(vp, root, -2.6, 1.15, 0, 0xfbbf24);

      // Object rider post with brass reticle ring
      const objPost = addOpticalPost(vp, root, -2.0, 0.1, 0, 0.62);
      const reticleRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.46, 0.025, 10, 28)), pbrMat(vp, 'brass'));
      reticleRing.rotation.y = Math.PI / 2;
      reticleRing.position.y = 1.05;
      const crossV = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.015, 0.88, 0.015)), pbrMat(vp, 'darkSteel'));
      crossV.position.y = 1.05;
      const crossH = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.015, 0.015, 0.88)), pbrMat(vp, 'darkSteel'));
      crossH.position.y = 1.05;
      objPost.add(reticleRing, crossH, crossV);

      // Image rider post with frosted glass/ceramic translucent projection screen
      const imgPost = addOpticalPost(vp, root, 2.0, 0.1, 0, 0.45);
      const imgScreen = new THREE.Group();
      imgScreen.position.y = 1.05;
      const screenFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 1.48, 1.28)), pbrMat(vp, 'castIron'));
      screenFrame.castShadow = true;
      const frostedMat = customMat(vp, {
        color: 0xf8fafc,
        roughness: 0.28,
        metalness: 0.04,
        transparent: true,
        opacity: 0.72
      });
      const frostedPlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.025, 1.36, 1.16)), frostedMat);
      imgScreen.add(screenFrame, frostedPlate);
      imgPost.add(imgScreen);

      const axis = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.012, 0.012, 7.0, 8)), pbrMat(vp, 'steel'));
      axis.rotation.z = Math.PI / 2;
      axis.position.y = 1.15;

      // Sleek etched illuminated optical arrow specimen (obj) & projected arrow (img)
      const obj = new THREE.Group();
      const objMat = pbrMat(vp, 'glow', 0xf59e0b);
      const objShaft = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.014, 0.014, 0.64, 14)), objMat);
      objShaft.position.y = -0.10;
      const objTip = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.044, 0.14, 16)), objMat);
      objTip.position.y = 0.28;
      obj.add(objShaft, objTip);

      const imgMat = customMat(vp, { color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.45, transparent: true, opacity: 0.90 });
      const img = new THREE.Group();
      img.material = imgMat;
      const imgShaft = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.014, 0.014, 0.64, 14)), imgMat);
      imgShaft.position.y = -0.10;
      const imgTip = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.044, 0.14, 16)), imgMat);
      imgTip.position.y = 0.28;
      img.add(imgShaft, imgTip);

      vp.registerDragHandle3D?.(objPost, {
        id: 'lensObjDist', controlId: 'dObj', label: 'Cisim Uzaklığı (d₀)', unit: 'm', axis: 'x',
        min: 0.6, max: 5.2, step: 0.1,
        onDrag: (pt) => clamp(Math.round((-pt.x / 0.52) * 10) / 10, 0.6, 5.2)
      });

      root.add(rail, railRuler, axis, obj, img);
      const r1 = vp.makeArrow3D(0xf59e0b, 0.022);
      const r2 = vp.makeArrow3D(0xf59e0b, 0.022);
      const centerRay = vp.makeArrow3D(0x34d399, 0.021);
      const farFocusIn = vp.makeArrow3D(0x38bdf8, 0.021);
      const farFocusOut = vp.makeArrow3D(0x38bdf8, 0.021);
      const extensions = Array.from({ length: 3 }, () => {
        const geometry = vp.track(new THREE.BufferGeometry().setAttribute('position',
          new THREE.Float32BufferAttribute(new Float32Array(6), 3)));
        const material = vp.track(new THREE.LineDashedMaterial({ color: 0xa78bfa, dashSize: 0.10, gapSize: 0.07 }));
        const line = new THREE.Line(geometry, material);
        line.frustumCulled = false;
        root.add(line);
        return line;
      });
      const readout = addInstrumentDisplay(vp, root, [0.75, 2.53, 0], 2.80, 0.99);
      const benchLight = new THREE.PointLight(0xfbbf24, 0.55, 4.8);
      benchLight.position.set(0, 2.2, 1.1);
      root.add(benchLight);
      return { root, obj, objPost, img, imgPost, imgScreen, imgMat, lantern, lanternPost,
        convexLens, concaveLens, r1, r2, centerRay, farFocusIn, farFocusOut, extensions, readout, focusIndicators, skipStudioPerimeter: true };
    },
    update3D(vp, ctx, st) {
      if (!ctx?.obj) return;
      const axisY = 1.15;
      const isConv = st.lensType !== 'concave';
      if (ctx.convexLens) ctx.convexLens.visible = isConv;
      if (ctx.concaveLens) ctx.concaveLens.visible = !isConv;
      const f = isConv ? (st.fMag || 2) : -(st.fMag || 2);
      const dObj = st.dObj ?? 3.5;
      const hObj = st.hObj ?? 1.2;
      const { atFocus, dImg, hImg, isReal, magnification } = solveOptics(f, dObj, hObj);
      ctx.focusIndicators.forEach(({ multiplier, pick }) => pick.position.set(multiplier * Math.abs(f) * 0.52, 0.153, 0.28));
      const xO = -dObj * 0.52;
      const heightScale = 0.48;
      const yO = axisY + hObj * heightScale;
      ctx.obj.scale.y = (yO - axisY) / 0.77;
      ctx.obj.position.set(xO, axisY + 0.42 * ctx.obj.scale.y, 0);
      if (ctx.objPost) ctx.objPost.position.x = xO;
      const lx = clamp(xO - 0.52, -3.55, -0.85);
      if (ctx.lanternPost) ctx.lanternPost.position.x = lx;
      if (ctx.lantern?.group) ctx.lantern.group.position.x = lx;

      const xI = dImg * 0.52;
      const imageHeight = hImg * heightScale;
      const tipY = axisY + imageHeight;
      const inView = !atFocus && Math.abs(xI) <= 3.2 && tipY >= 0.16 && tipY <= 2.28;
      ctx.img.visible = inView;
      if (ctx.imgPost) ctx.imgPost.visible = inView && isReal;
      if (ctx.imgScreen) ctx.imgScreen.visible = inView && isReal;
      if (inView) {
        ctx.img.scale.y = Math.abs(imageHeight) / 0.77;
        ctx.img.rotation.z = imageHeight < 0 ? Math.PI : 0;
        ctx.img.position.set(xI, axisY + 0.42 * imageHeight / 0.77, 0);
        if (ctx.imgPost) ctx.imgPost.position.x = xI;
        if (ctx.imgScreen?.position) ctx.imgScreen.position.y = axisY + imageHeight / 2;
        const imgHex = isReal ? 0x10b981 : 0x8b5cf6;
        ctx.img.material.color.setHex(imgHex);
        ctx.imgMat?.emissive.setHex(imgHex);
      }
      const title = atFocus ? 'Görüntü sonsuzda' : isConv && !isReal ? 'Büyüteç · Sanal ve düz' :
        isReal ? 'Gerçek ve ters görüntü' : 'Sanal ve düz görüntü';
      const detail = atFocus ? 'Çıkan ışınlar paralel' :
        `dᵢ = ${fmt(dImg, 2)} m  ·  M = ${fmt(magnification, 2)}×`;
      ctx.readout?.paint(`${title}:${detail}:${inView}`, g => {
        g.font = '650 31px system-ui';
        g.fillStyle = '#e2e8f0';
        g.fillText(title, 23, 53, 460);
        g.font = '600 27px system-ui';
        g.fillStyle = '#92ded6';
        g.fillText(detail, 23, 112, 462);
        if (!atFocus && !inView) {
          g.font = '550 21px system-ui';
          g.fillStyle = '#ffd8a5';
          g.fillText('Görüntü tezgâh dışında', 23, 157);
        }
      });

      const rayStep = st.rayStep || 'ray1';
      const showR1 = rayStep === 'ray1' || rayStep === 'two' || rayStep === 'three';
      const showR2 = rayStep === 'ray2' || rayStep === 'two' || rayStep === 'three';
      const showR3 = rayStep === 'three';
      const clippedX = (y, slope, limitX) => {
        const endY = y + limitX * slope;
        if (endY < 0.16) return (0.16 - y) / slope;
        if (endY > 2.32) return (2.32 - y) / slope;
        return limitX;
      };
      const parallelSlope = -(yO - axisY) / (f * 0.52);
      const centerSlope = (yO - axisY) / xO;
      const end1 = clippedX(yO, parallelSlope, 3.35);
      const end2 = clippedX(axisY, centerSlope, 3.35);
      ctx.r1.group.visible = ctx.r2.group.visible = showR1;
      if (showR1) {
        ctx.r1.set([xO, yO, 0], [-xO, 0, 0]);
        ctx.r2.set([0, yO, 0], [end1, end1 * parallelSlope, 0]);
      }
      if (ctx.centerRay) {
        ctx.centerRay.group.visible = showR2;
        if (showR2) ctx.centerRay.set([xO, yO, 0], [end2 - xO, axisY + end2 * centerSlope - yO, 0]);
      }
      const throughAperture = showR3 && !atFocus && Math.abs(imageHeight) < 0.80;
      if (ctx.farFocusIn) ctx.farFocusIn.group.visible = throughAperture;
      if (ctx.farFocusOut) ctx.farFocusOut.group.visible = throughAperture;
      if (throughAperture) {
        ctx.farFocusIn?.set([xO, yO, 0], [-xO, tipY - yO, 0]);
        ctx.farFocusOut?.set([0, tipY, 0], [3.35, 0, 0]);
      }
      const extActive = [showR1, showR2, throughAperture];
      ctx.extensions?.forEach((line, i) => {
        line.visible = extActive[i] && !atFocus && !isReal;
        if (!line.visible) return;
        const y = [yO, axisY, tipY][i];
        const slope = [parallelSlope, centerSlope, 0][i];
        const end = clippedX(y, slope, Math.max(-3.35, xI));
        line.geometry.attributes.position.setXYZ(0, 0, y, 0);
        line.geometry.attributes.position.setXYZ(1, end, y + end * slope, 0);
        line.geometry.attributes.position.needsUpdate = true;
        line.computeLineDistances();
      });
    },
    render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
  };
}
