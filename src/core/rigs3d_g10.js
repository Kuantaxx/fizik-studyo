/**
 * Bespoke, 100% Content-Matched 3D Apparatus Rigs — 10. Sınıf (23 non-native codes)
 */
import {
  clamp, lerp, pbrMat, customMat, makeCordMat, addBench, makeHelixSpring,
  makeWheel3D, addContactAO, 
  addResonanceBuilding, addDialGauge, addLabPowerSupply, addJumperCable,
  addBindingPostPair, addInstrumentDisplay, orientCylinderSegment, makeStandardCar3D
} from './rigs3d_helpers.js';
import { plantModels } from './plant_models.js';
import { fmt, PLANETS, waterWaveRefraction, craneLift, seismicTravel, seismicSignalAt, stringPulse, constantAcceleration, workbenchForces, baseExcitationResponse } from './math.js';
import { SURFACE_AMPLITUDE, surfaceWaveParticle, particleWaveKinematics } from '../sims/grade10/wave_media.js';

/** Machined anodized dynamics track with steel rails, ruler scale & end bumpers */
function makeTrackRail(vp, root, len = 7.2, width = 1.6, lanes = 2) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len, 0.08, width)), pbrMat(vp, 'castIron'));
  base.position.y = 0.04;
  base.castShadow = true;
  base.receiveShadow = true;
  grp.add(base);

  const railGeo = vp.track(new THREE.BoxGeometry(len - 0.1, 0.032, 0.06));
  const railMat = pbrMat(vp, 'steel');
  const offsets = lanes === 2 ? [-0.58, -0.14, 0.14, 0.58] : [-width * 0.32, width * 0.32];
  offsets.forEach((rz) => {
    const r = new THREE.Mesh(railGeo, railMat);
    r.position.set(0, 0.092, rz);
    grp.add(r);
  });

  const ruler = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(len - 0.24, 0.15)), pbrMat(vp, 'ruler'));
  ruler.rotation.x = -Math.PI / 2;
  ruler.position.set(0, 0.083, width * 0.43);
  grp.add(ruler);

  const stopGeo = vp.track(new THREE.BoxGeometry(0.10, 0.18, width * 0.94));
  const bumpGeo = vp.track(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 12));
  bumpGeo.rotateZ(Math.PI / 2);
  [-1, 1].forEach((dir) => {
    const stop = new THREE.Mesh(stopGeo, pbrMat(vp, 'darkSteel'));
    stop.position.set(dir * (len * 0.5 - 0.05), 0.13, 0);
    const bump = new THREE.Mesh(bumpGeo, pbrMat(vp, 'brass'));
    bump.position.set(dir * (len * 0.5 - 0.12), 0.15, 0);
    grp.add(stop, bump);
  });

  addContactAO(vp, grp, 0, 0.004, 0, len * 1.04, width * 1.2);
  root.add(grp);
  return grp;
}

/** Precision wheeled lab cart with 4 spoked wheels, machined steel deck & brass bumpers */
function makeLabCart(vp, bodyHex = 0x3b82f6, len = 0.84, h = 0.24, d = 0.46, wheelR = 0.11) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const bodyMat = customMat(vp, { color: bodyHex, roughness: 0.26, metalness: 0.38 });

  const chassis = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len, h * 0.42, d)), pbrMat(vp, 'darkSteel'));
  chassis.position.y = wheelR + h * 0.18;
  chassis.castShadow = true;

  const upperBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len * 0.88, h * 0.65, d * 0.86)), bodyMat);
  upperBody.position.y = wheelR + h * 0.56;
  upperBody.castShadow = true;

  const deck = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len * 0.72, 0.032, d * 0.72)), pbrMat(vp, 'steel'));
  deck.position.y = wheelR + h * 0.90;

  const bumpGeo = vp.track(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 14));
  bumpGeo.rotateZ(Math.PI / 2);
  [-1, 1].forEach((dir) => {
    const b = new THREE.Mesh(bumpGeo, pbrMat(vp, 'brass'));
    b.position.set(dir * (len * 0.5 + 0.025), wheelR + h * 0.20, 0);
    grp.add(b);
  });

  const wheels = [];
  const wx = len * 0.32;
  const wz = d * 0.5 + 0.022;
  [-wx, wx].forEach((x) => {
    [-wz, wz].forEach((z) => {
      const w = makeWheel3D(vp, wheelR, 0.06, 0xd4a44c);
      w.position.set(x, wheelR, z);
      grp.add(w);
      wheels.push(w);
    });
  });

  addContactAO(vp, grp, 0, 0.005, 0, len * 1.25, d * 1.35);
  grp.add(chassis, upperBody, deck);
  return { group: grp, wheels, wheelR };
}

function makeWaveRig(vp, root, z, y, movingEnd, color) {
  const THREE = vp.THREE;
  const body = pbrMat(vp, 'darkSteel');
  const steel = pbrMat(vp, 'steel');
  const brass = pbrMat(vp, 'brass');
  const box = (parent, w, h, d, mat, x, top, depth) => {
    const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, top, depth);
    parent.add(mesh);
    return mesh;
  };
  box(root, 6.48, 0.13, 0.82, body, 0, 0.065, z);
  box(root, 6.17, 0.024, 0.105, pbrMat(vp, 'ruler'), 0, 0.14, z + 0.25);
  const mount = (x, dir) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    box(group, 0.27, y + 0.10, 0.30, steel, dir * 0.14, (y + 0.10) / 2 + 0.13, 0);
    box(group, 0.36, 0.09, 0.36, brass, dir * 0.08, y, 0);
    root.add(group);
    return group;
  };
  const driver = mount(-3.03, -1);
  box(driver, 0.40, 0.24, 0.38, body, -0.14, 0.31, 0);
  box(driver, 0.25, 0.079, 0.018, pbrMat(vp, 'glow', color), -0.14, 0.31, 0.20);
  const anchor = mount(3.03, 1);
  if (!movingEnd) {
    const rail = vp.track(new THREE.CylinderGeometry(0.014, 0.014, 6.05, 8));
    const guide = new THREE.Mesh(rail, body);
    guide.rotation.z = Math.PI / 2;
    guide.position.set(0, y, z - 0.08);
    root.add(guide);
  }
  return anchor;
}

function makeWaveLinks(vp, root, count, color) {
  const THREE = vp.THREE;
  const geo = vp.track(new THREE.CylinderGeometry(0.018, 0.018, 1, 7));
  const material = vp.track(new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  return Array.from({ length: count - 1 }, () => {
    const mesh = new THREE.Mesh(geo, material);
    root.add(mesh);
    return mesh;
  });
}

function fitWaveLinks(THREE, links, markers, visible = true) {
  links.forEach((mesh, i) => {
    mesh.visible = visible;
    if (visible) {
      const a = markers[i].position;
      const b = markers[i + 1].position;
      orientCylinderSegment(THREE, mesh, a.x, a.y, a.z, b.x, b.y, b.z);
    }
  });
}

function buildDualTimingTrack(vp, root) {
  const { THREE } = vp;
  const deckMat = customMat(vp, { color: 0x253b42, roughness: 0.86, metalness: 0.08 });
  const stripeMat = [
    customMat(vp, { color: 0x83cfe9, roughness: 0.55 }),
    customMat(vp, { color: 0xe6a580, roughness: 0.55 })
  ];
  const dark = pbrMat(vp, 'darkSteel');
  const laneGeo = vp.track(new THREE.BoxGeometry(7.25, 0.09, 0.66));
  const stripeGeo = vp.track(new THREE.BoxGeometry(7.22, 0.005, 0.027));
  const tileGeo = vp.track(new THREE.BoxGeometry(0.066, 0.006, 0.08));
  const poleGeo = vp.track(new THREE.BoxGeometry(0.042, 0.30, 0.042));
  const headGeo = vp.track(new THREE.BoxGeometry(0.105, 0.082, 0.083));
  for (const [index, z] of [-0.35, 0.35].entries()) {
    const lane = new THREE.Mesh(laneGeo, deckMat);
    lane.position.set(0, 0.045, z);
    lane.receiveShadow = true;
    root.add(lane);
    for (const edge of [-0.30, 0.30]) {
      const stripe = new THREE.Mesh(stripeGeo, stripeMat[index]);
      stripe.position.set(0, 0.094, z + edge);
      root.add(stripe);
    }
    for (const x of [-3.40, 3.23]) {
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 3; col++) {
          const tile = new THREE.Mesh(tileGeo, (row + col) % 2 ? dark : stripeMat[index]);
          tile.position.set(x + col * 0.066, 0.096, z + (row - 2.5) * 0.08);
          root.add(tile);
        }
      }
      const pole = new THREE.Mesh(poleGeo, dark);
      pole.position.set(x, 0.24, z - 0.30);
      const head = new THREE.Mesh(headGeo, stripeMat[index]);
      head.position.set(x, 0.41, z - 0.30);
      root.add(pole, head);
    }
  }
}

function buildEncoderBed(vp, root) {
  const { THREE } = vp;
  const aluminum = pbrMat(vp, 'steel');
  const mount = pbrMat(vp, 'darkSteel');
  const bed = new THREE.Mesh(vp.track(new THREE.BoxGeometry(7.2, 0.085, 0.92)), aluminum);
  bed.position.y = 0.0425;
  bed.receiveShadow = true;
  root.add(bed);
  const strip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(7.0, 0.007, 0.13)), mount);
  strip.position.set(0, 0.089, 0.37);
  root.add(strip);
  const tickGeo = vp.track(new THREE.BoxGeometry(0.012, 0.007, 0.10));
  const ink = customMat(vp, { color: 0x72d3c1, roughness: 0.62 });
  for (let i = 0; i <= 72; i++) {
    const tick = new THREE.Mesh(tickGeo, ink);
    tick.position.set(-3.5 + i * 7 / 72, 0.095, 0.37);
    tick.scale.z = i % 6 === 0 ? 1 : 0.5;
    root.add(tick);
  }
}

function paintKinematicsTraces(displays, st, motion) {
  const series = [
    ['x (m)', motion.positionAt, Math.min(0, motion.min), Math.max(0, motion.max), '#8bbcff'],
    ['v (m/s)', motion.velocityAt, Math.min(0, st.v0, motion.velocityAt(st.tMax)),
      Math.max(0, st.v0, motion.velocityAt(st.tMax)), '#8ae6d0'],
    ['a (m/s²)', () => st.a, Math.min(-1, st.a), Math.max(1, st.a), '#ffd096']
  ];
  series.forEach(([label, fn, min, max, color], index) => {
    const value = fn(st.simT);
    displays[index]?.paint([st.v0, st.a, st.simT.toFixed(2)].join('/'), g => {
      const y = number => 201 - (number - min) / Math.max(1, max - min) * 122;
      g.font = '600 26px system-ui';
      g.fillStyle = '#dce9e9';
      g.fillText(label, 30, 48);
      g.fillStyle = color;
      g.textAlign = 'right';
      g.fillText(fmt(value, 2), 480, 48);
      g.textAlign = 'left';
      g.strokeStyle = '#4a666d';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(34, 79); g.lineTo(34, 201); g.lineTo(478, 201);
      g.moveTo(34, y(0)); g.lineTo(478, y(0));
      g.stroke();
      g.strokeStyle = color;
      g.lineWidth = 4;
      g.beginPath();
      for (let sample = 0; sample <= 32; sample++) {
        const t = st.tMax * sample / 32;
        if (sample === 0) g.moveTo(34, y(fn(t)));
        else g.lineTo(34 + 444 * sample / 32, y(fn(t)));
      }
      g.stroke();
      g.fillStyle = color;
      g.beginPath();
      g.arc(34 + 444 * st.simT / st.tMax, y(value), 7, 0, Math.PI * 2);
      g.fill();
      g.font = '17px system-ui';
      g.fillText('0', 32, 229);
      g.textAlign = 'right';
      g.fillText(fmt(st.tMax, 0) + ' s', 480, 229);
      g.textAlign = 'left';
    });
  });
}

export function createGrade10Rig3D(sim) {
  const code = sim?.code || '';

  // ── FİZ.10.1.1 / 10.1.2 / 10.1.3: Doğrusal Hareket Pistleri ──
  if (code === 'FİZ.10.1.1' || code === 'FİZ.10.1.2' || code === 'FİZ.10.1.3') {
    const isDual = code === 'FİZ.10.1.1';
    const isAnalyzer = code === 'FİZ.10.1.3';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera(isDual ? [1.3, 3.1, 7.85] : [0.7, 2.9, 7.9], [0, 0.88, 0]);
        addBench(vp, 7.8, isAnalyzer ? 2.75 : 2.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        let originGate = null;
        if (isDual) buildDualTimingTrack(vp, root);
        else if (isAnalyzer) buildEncoderBed(vp, root);
        else {
          makeTrackRail(vp, root, 7.2, 1.15, 1);
          originGate = new THREE.Group();
          root.add(originGate);
          const yoke = pbrMat(vp, 'steel');
          const postGeo = vp.track(new THREE.BoxGeometry(0.075, 0.56, 0.075));
          for (const z of [-0.52, 0.52]) {
            const post = new THREE.Mesh(postGeo, yoke);
            post.position.set(0, 0.35, z);
            originGate.add(post);
          }
          const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.075, 0.07, 1.11)), yoke);
          rail.position.set(0, 0.64, 0);
          originGate.add(rail);
        }

        const cA = isDual
          ? makeStandardCar3D(vp, 0x3b82f6, { length: 0.96, forward: '+x', contactAO: true })
          : makeLabCart(vp, isAnalyzer ? 0x138981 : 0x5944ac);
        const cB = isDual ? makeStandardCar3D(vp, 0xef4444, { length: 0.96, forward: '+x', contactAO: true }) : null;
        root.add(cA.group);
        if (cB) root.add(cB.group);
        const display = isAnalyzer ? null : addInstrumentDisplay(vp, root, [0.14, 1.46, -0.78], 2.65, 0.90);
        const displays = isAnalyzer
          ? [-2.28, 0, 2.28].map(x => addInstrumentDisplay(vp, root, [x, 1.46, -0.80], 2.10, 0.99))
          : [];
        const frameGeo = vp.track(new THREE.BoxGeometry(isAnalyzer ? 6.86 : 2.72, 0.10, 0.11));
        const frame = new THREE.Mesh(frameGeo, pbrMat(vp, 'darkSteel'));
        frame.position.set(0, 0.94, -0.89);
        root.add(frame);
        const arrV = vp.makeArrow3D(0x10b981, 0.032);
        const arrA = vp.makeArrow3D(isDual ? 0xe56b4b : 0xf59e0b, 0.028);
        const benchLight = new THREE.PointLight(0xfbbf24, 0.55, 4.5);
        benchLight.position.set(0, 2.0, 1.1);
        root.add(benchLight);
        return { root, carA: cA.group, carB: cB?.group, wheelsA: cA.wheels, wheelsB: cB?.wheels, wheelR: cA.wheelR, arrV, arrA, display, displays, originGate };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.carA) return;
        const t = st.simT || 0;
        const wR = ctx.wheelR || 0.11;
        const screen = (heading, first, second) => ctx.display?.paint([heading, first, second].join('/'), g => {
          g.fillStyle = '#ebf8f7'; g.font = '600 34px system-ui'; g.fillText(heading, 23, 47);
          g.fillStyle = '#7de8d7'; g.font = '500 29px system-ui'; g.fillText(first, 23, 103);
          g.fillStyle = '#ffbf8b'; g.fillText(second, 23, 151);
        });
        if (isDual) {
          const endA = st.vA * st.tMax;
          const endB = st.xB0 + st.vB * st.tMax;
          const min = Math.min(0, endB);
          const max = Math.max(120, endA, st.xB0, endB);
          const project = x => -3.2 + 6.4 * (x - min) / (max - min);
          const xA = project(st.vA * t);
          const xB = project(st.xB0 + st.vB * t);
          const dirA = (st.vA || 0) < 0 ? -1 : 1;
          const dirB = (st.vB || 0) < 0 ? -1 : 1;
          ctx.carA.position.set(xA, 0.09, -0.35);
          ctx.carB.position.set(xB, 0.09, 0.35);
          ctx.carA.rotation.y = dirA < 0 ? Math.PI : 0;
          ctx.carB.rotation.y = dirB < 0 ? Math.PI : 0;
          if (ctx.wheelsA) ctx.wheelsA.forEach((w) => { w.rotation.z = -((xA - project(0)) * dirA) / wR; });
          if (ctx.wheelsB) ctx.wheelsB.forEach((w) => { w.rotation.z = -((xB - project(st.xB0)) * dirB) / wR; });
          ctx.arrV.set([xA, 0.55, -0.35], [clamp(st.vA * 0.07, -1.6, 1.6), 0, 0]);
          ctx.arrA.set([xB, 0.55, 0.35], [clamp(st.vB * 0.07, -1.6, 1.6), 0, 0]);
          screen('İki araç', `Mavi · ${fmt(st.vA, 1)} m/s`, `Kırmızı · ${fmt(st.vB, 1)} m/s`);
        } else {
          const motion = constantAcceleration(st);
          const { x, v, min, max } = motion;
          const range = Math.max(12, max - min);
          const scale = 6.4 / range;
          const center = (min + max) / 2;
          const px = (x - center) * scale;
          if (ctx.originGate) ctx.originGate.position.x = -center * scale;
          const dir = Math.abs(v) > 0.05 ? (v < 0 ? -1 : 1) : ((st.v0 ?? 1) < 0 ? -1 : 1);
          ctx.carA.position.set(px, 0.09, 0);
          ctx.carA.rotation.y = dir < 0 ? Math.PI : 0;
          if (ctx.wheelsA) ctx.wheelsA.forEach((w) => { w.rotation.z = -(x * scale * dir) / wR; });
          ctx.arrV.set([px, 0.55, 0], [clamp(v * 0.05, -1.8, 1.8), 0, 0]);
          ctx.arrA.set([px, 0.85, 0], [clamp((st.a || 0) * 0.18, -1.5, 1.5), 0, 0]);
          if (isAnalyzer) paintKinematicsTraces(ctx.displays, st, motion);
          else screen(`Konum ${fmt(x, 1)} m`, `Hız ${fmt(v, 1)} m/s`, `İvme ${fmt(st.a, 1)} m/s²`);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // Dikey düşme kuleleri, fotokapı ve vakum tüpü
  if (code === 'FİZ.11.1.1' || code === 'FİZ.11.1.2' || code === 'FİZ.11.1.2-dusey' || code === 'FİZ.11.1.1-vakum') {
    const pairedGates = code === 'FİZ.11.1.1';
    const sampledGates = code === 'FİZ.11.1.2';
    const isLaunch = code === 'FİZ.11.1.2-dusey';
    const isVac = code === 'FİZ.11.1.1-vakum';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.85, 2.75, 6.1], [0, 1.55, 0], 1.03);
        addBench(vp, 4.8, 2.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const steel = pbrMat(vp, 'steel');
        const dark = pbrMat(vp, 'darkSteel');
        const metrology = customMat(vp, { color: 0x285959, roughness: 0.53, metalness: 0.34 });
        const stand = new THREE.Group();
        const part = (shape, material, x, y, z, parent = stand) => {
          const mesh = new THREE.Mesh(vp.track(shape), material);
          mesh.position.set(x, y, z);
          mesh.castShadow = mesh.receiveShadow = true;
          parent.add(mesh);
          return mesh;
        };
        const box = (w, h, d, m, x, y, z, parent) =>
          part(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent);
        const cylinder = (r, h, m, x, y, z, parent) =>
          part(new THREE.CylinderGeometry(r, r, h, 24), m, x, y, z, parent);
        let carriage;
        let pointer;
        if (pairedGates) {
          // Open gantry with two optical arms. The test body stays between the uprights.
          box(2.3, 0.11, 1.38, dark, 0, 0.055, 0);
          for (const x of [-0.96, 0.96]) {
            box(0.11, 3.22, 0.14, steel, x, 1.66, -0.27);
            box(0.30, 0.10, 0.53, dark, x, 0.16, -0.27);
            box(0.035, 3.0, 0.027, metrology, x, 1.68, -0.186);
          }
          box(2.04, 0.12, 0.21, dark, 0, 3.24, -0.27);
          box(1.92, 0.035, 0.13, steel, 0, 0.30, -0.46);
        } else if (sampledGates) {
          // Metrology rack with sliding release and four separate optical head mounts.
          box(1.70, 0.12, 1.28, dark, -0.44, 0.06, 0);
          box(0.44, 3.25, 0.38, metrology, -0.99, 1.68, -0.21);
          for (const z of [-0.02, 0.04]) box(0.035, 3.07, 0.025, steel, -0.89, 1.68, z);
          box(0.54, 0.10, 0.48, dark, -0.99, 3.29, -0.21);
          box(0.57, 0.14, 0.52, dark, -0.99, 0.18, -0.21);
        } else if (isLaunch) {
          // Adjustable vertical launcher on a lead screw with a separate height rail.
          box(2.36, 0.10, 1.34, dark, 0, 0.05, 0);
          box(0.22, 3.16, 0.16, steel, -0.93, 1.65, -0.15);
          cylinder(0.034, 3.03, pbrMat(vp, 'brass'), -0.72, 1.67, -0.09);
          const screwPitch = vp.track(new THREE.TorusGeometry(0.044, 0.007, 6, 16));
          for (let tier = 0; tier < 28; tier++) {
            const coil = new THREE.Mesh(screwPitch, dark);
            coil.rotation.x = Math.PI / 2;
            coil.position.set(-0.72, 0.25 + tier * 0.106, -0.09);
            stand.add(coil);
          }
          box(0.07, 2.92, 0.09, metrology, 0.85, 1.6, -0.13);
          carriage = new THREE.Group();
          box(0.34, 0.16, 0.25, dark, -0.74, 0, -0.08, carriage);
          box(0.62, 0.07, 0.18, steel, -0.34, 0, -0.04, carriage);
          cylinder(0.22, 0.16, dark, 0, 0, 0, carriage);
          cylinder(0.13, 0.18, pbrMat(vp, 'brass'), 0, 0.01, 0, carriage);
          stand.add(carriage);
          pointer = box(0.19, 0.024, 0.092, pbrMat(vp, 'brass'), 0.77, 0, -0.065);
        }
        root.add(stand);

        const release = new THREE.Group();
        const topArm = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.09, 0.14)), pbrMat(vp, 'darkSteel'));
        topArm.position.set(-0.42, 0.14, 0);
        const magnetCoil = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 18)), pbrMat(vp, 'brass'));
        magnetCoil.position.set(0, 0.05, 0);
        const coilRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.13, 0.018, 8, 22)), pbrMat(vp, 'copper'));
        coilRing.rotation.x = Math.PI / 2;
        coilRing.position.set(0, 0.05, 0);
        release.add(topArm, magnetCoil, coilRing);
        const catcher = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.49, 0.55, 0.072, 28)), pbrMat(vp, 'darkSteel'));
        catcher.position.y = 0.154;
        catcher.receiveShadow = true;
        const catcherRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.52, 0.018, 8, 28)), pbrMat(vp, 'brass'));
        catcherRing.rotation.x = Math.PI / 2;
        catcherRing.position.y = 0.19;

        const ball = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.17, 22, 18)), pbrMat(vp, 'brass'));
        ball.castShadow = true;

        // Sculpted feather (central quill + layered vanes)
        const feather = new THREE.Group();
        const quill = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.014, 0.008, 0.34, 8)), customMat(vp, { color: 0xfef9c3, roughness: 0.45 }));
        quill.rotation.z = Math.PI / 2;
        const vaneL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.02, 0.10)), customMat(vp, { color: 0xfef08a, roughness: 0.55 }));
        vaneL.position.set(0.02, 0.01, 0.045);
        vaneL.rotation.y = 0.15;
        const vaneR = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.02, 0.10)), customMat(vp, { color: 0xfde047, roughness: 0.55 }));
        vaneR.position.set(0.02, 0.01, -0.045);
        vaneR.rotation.y = -0.15;
        feather.add(quill, vaneL, vaneR);
        feather.visible = isVac;

        // Vacuum tube: brass-capped flanged glass cylinder on cast-iron pedestal + vacuum gauge
        const tubeGrp = new THREE.Group();
        const vacBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.86, 0.92, 0.12, 28)), pbrMat(vp, 'castIron'));
        vacBase.position.y = 0.06;
        const botFlange = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.82, 0.84, 0.09, 28)), pbrMat(vp, 'brass'));
        botFlange.position.y = 0.16;
        const tube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.75, 0.75, 2.92, 28, 1, true)), pbrMat(vp, 'glass'));
        tube.position.y = 1.66;
        const topFlange = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.82, 0.82, 0.10, 28)), pbrMat(vp, 'brass'));
        topFlange.position.y = 3.16;
        const topCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 18)), pbrMat(vp, 'copper'));
        topCap.position.y = 3.25;
        const vacValve = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 14)), pbrMat(vp, 'brass'));
        vacValve.rotation.z = Math.PI / 2;
        vacValve.position.set(0.88, 0.16, 0);
        const pumpPipe = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 12)), pbrMat(vp, 'copper'));
        pumpPipe.rotation.z = Math.PI / 2;
        pumpPipe.position.set(1.0, 0.24, 0.08);
        const boltGeo = vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 8));
        [[-0.58, -0.58], [0.58, -0.58], [-0.58, 0.58], [0.58, 0.58]].forEach(([bx, bz]) => {
          const b = new THREE.Mesh(boltGeo, pbrMat(vp, 'brass'));
          b.position.set(bx, 0.19, bz);
          tubeGrp.add(b);
        });
        const gauge = addDialGauge(vp, tubeGrp, 1.05, 0.42, 0.15, 0.22, -0.35);
        addContactAO(vp, tubeGrp, 0, 0.004, 0, 2.0, 2.0);
        tubeGrp.add(vacBase, botFlange, tube, topFlange, topCap, vacValve, pumpPipe);
        const ringMaterial = customMat(vp, { color: 0x5f7e88, roughness: 0.34, metalness: 0.32 });
        const pump = new THREE.Group();
        const housing = customMat(vp, { color: 0x274f5c, metalness: 0.25, roughness: 0.5 });
        box(0.88, 0.33, 0.52, housing, 1.24, 0.22, -0.33, pump);
        box(1.02, 0.066, 0.62, dark, 1.24, 0.06, -0.33, pump);
        for (let fin = 0; fin < 7; fin++) box(0.018, 0.16, 0.35, steel, 0.91 + fin * 0.067, 0.27, -0.29, pump);
        const hoseCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.79, 0.22, 0),
          new THREE.Vector3(1.18, 0.56, 0.03),
          new THREE.Vector3(1.48, 0.52, -0.16),
          new THREE.Vector3(1.49, 0.37, -0.34)
        ]);
        const hose = new THREE.Mesh(vp.track(new THREE.TubeGeometry(hoseCurve, 20, 0.034, 8, false)), dark);
        pump.add(hose);
        tubeGrp.add(pump);
        const railGeo = vp.track(new THREE.CylinderGeometry(0.035, 0.035, 3.0, 12));
        for (const [x,z] of [[-0.62,-0.54],[0.62,-0.54]]) {
          const rail = new THREE.Mesh(railGeo, ringMaterial);
          rail.position.set(x, 1.65, z);
          tubeGrp.add(rail);
        }
        const tubeRelease = new THREE.Group();
        const link = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.78, 0.06, 0.10)), ringMaterial);
        link.position.y = 0.13;
        tubeRelease.add(link);
        for (const x of [-0.28, 0.28]) {
          const chuck = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.085, 0.085, 0.11, 16)), pbrMat(vp, 'brass'));
          chuck.position.set(x, 0.05, 0);
          tubeRelease.add(chuck);
        }
        tubeGrp.add(tubeRelease);
        tubeGrp.visible = isVac;
        for (const item of [catcher, catcherRing]) item.visible = !isVac;
        release.visible = !isVac && !isLaunch;

        const mkGate = (colHex) => {
          const g = new THREE.Group();
          const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.42, 0.035, 10, 28)), pbrMat(vp, 'darkSteel'));
          ring.rotation.x = Math.PI / 2;
          const bracket = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.60, 0.072, 0.12)), pbrMat(vp, 'steel'));
          bracket.position.x = pairedGates ? -0.56 : -0.69;
          const rayMat = vp.track(new THREE.MeshBasicMaterial({ color: colHex, toneMapped: false }));
          const ray = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.82, 0.017, 0.017)), rayMat);
          g.add(ring, bracket, ray);
          root.add(g);
          return { group: g, rayMat, color: colHex };
        };
        const gates = Array.from({ length: sampledGates ? 4 : pairedGates ? 2 : 0 }, (_, i) => mkGate(i % 2 ? 0x6eabfb : 0xf4655d));
        const display = addInstrumentDisplay(vp, root, [1.18, 2.78, 0.34], 1.7, 0.73);
        const towerLight = new THREE.PointLight(0x38bdf8, 0.55, 4.2);
        towerLight.position.set(0.8, 2.4, 1.0);

        root.add(catcher, catcherRing, release, ball, feather, tubeGrp, towerLight);
        const arrV = vp.makeArrow3D(0x10b981, 0.03);
        return { root, ball, feather, release, tubeRelease, gates, gauge, display, arrV, carriage, pointer, stand, pump };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.ball) return;
        const H = code === 'FİZ.11.1.2-dusey' ? st.h0 : st.H;
        const scY = 2.56 / (isVac ? 10 : sampledGates ? 80 : 60);
        const ballRadius = 0.17 * (sampledGates ? clamp(0.78 + Number(st.mass) * 0.055, 0.78, 1.35) : 1);
        const floor = isVac ? 0.206 : 0.19;
        const display = (mode, first, second) => ctx.display.paint([mode, first, second].join('/'), g => {
          g.font = '600 43px system-ui'; g.fillStyle = '#e2f1f2'; g.fillText(mode, 28, 58);
          g.font = '500 35px system-ui'; g.fillStyle = '#7fdae7'; g.fillText(first, 28, 125);
          g.fillStyle = '#fbd18a'; g.fillText(second, 28, 180);
        });
        if (code === 'FİZ.11.1.2-dusey') {
          const g = st.g || 9.81;
          const t = st.tLocal || 0;
          const y = Math.max(0, st.h0 + st.v0 * t - 0.5 * g * t * t);
          const v = st.v0 - g * t;
          const peak = st.h0 + Math.max(0, st.v0) ** 2 / (2 * g);
          const heightScale = 2.65 / Math.max(1, peak);
          ctx.ball.position.set(0, floor + ballRadius + y * heightScale, 0);
          ctx.carriage.position.y = floor + 0.09 + st.h0 * heightScale;
          ctx.pointer.position.y = ctx.ball.position.y;
          ctx.arrV.set([0.35, ctx.ball.position.y, 0], [0, clamp(v * 0.04, -1.2, 1.2), 0]);
          display('Düşey hareket', `Yükseklik ${fmt(y, 1)} m`, `Hız ${fmt(v, 1)} m/s`);
          return;
        }
        const g = !isVac ? st.g : (PLANETS[st.planet] || PLANETS.earth).g;
        const t = isVac ? (st.tLocal || 0) : (st.simT || 0);
        const yBall = Math.max(0, H - 0.5 * g * t * t);
        if (code === 'FİZ.11.1.2' && st.mass != null) {
          ctx.ball.scale.setScalar(clamp(0.78 + Number(st.mass) * 0.055, 0.78, 1.35));
        }
        ctx.ball.position.set(isVac ? -0.28 : 0, floor + ballRadius + yBall * scY, 0);
        ctx.release.position.y = floor + ballRadius * 2 + H * scY;
        ctx.arrV.set([0.35, ctx.ball.position.y, 0], [0, -clamp(g * t * 0.04, 0, 1.2), 0]);
        const sampleHeights = pairedGates ? [st.h1, st.h2] : [0.75 * H, 0.5 * H, 0.25 * H, 0];
        ctx.gates.forEach(({ group, rayMat, color }, i) => {
          group.position.y = floor + ballRadius + sampleHeights[i] * scY;
          rayMat.color.setHex(yBall <= sampleHeights[i] && t > 0 ? 0x45dfa9 : color);
        });
        if (isVac) {
          const isVacOn = Number(st.vacuum) === 1;
          const terminal = Math.sqrt(g / 2.2);
          const dragDrop = terminal ** 2 / g * Math.log(Math.cosh(g * t / terminal));
          const yF = isVacOn ? yBall : Math.max(0, H - dragDrop);
          ctx.feather.position.set(0.28, floor + ballRadius + yF * scY, 0);
          ctx.tubeRelease.position.y = floor + ballRadius * 2 + H * scY;
          ctx.gauge.needle.rotation.z = isVacOn ? 1.2 : -1.2;
          display(isVacOn ? 'Vakum tüpü' : 'Hava dolu tüp', `Bilye ${fmt(yBall, 1)} m`, `Tüy  ${fmt(yF, 1)} m`);
        } else {
          display(sampledGates ? 'Yer çekimi ölçümü' : 'İki fotokapı', `${fmt(t, 2)} s   •   g ${fmt(g, 2)} m/s²`, `Yükseklik ${fmt(yBall, 1)} m`);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.11.1.8: Düşey Rüzgar Tüneli ve Limit Hız ──
  if (code === 'FİZ.11.1.8') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.8, 2.8, 5.4], [0, 1.35, 0]);
        addBench(vp, 5.4, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const ductMat = pbrMat(vp, 'darkSteel', 0x43645e);
        const duct = (dims, coords, material = ductMat) => {
          const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...dims)), material);
          mesh.position.fromArray(coords);
          mesh.castShadow = mesh.receiveShadow = true;
          root.add(mesh);
          return mesh;
        };
        duct([2.60, 0.25, 2.49], [0, 0.125, 0]);
        addContactAO(vp, root, 0, 0.004, 0, 3.04, 2.86);
        duct([0.41, 2.89, 0.40], [-1.55, 1.58, -0.84]);
        for (const y of [0.28, 2.94]) {
          duct([1.02, 0.41, 0.40], [-1.22, y, -0.84]);
          duct([0.43, 0.43, 0.44], [-1.56, y, -0.84]);
        }
        const fan = new THREE.Group();
        const rotorHub = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.17, 0.11, 18)), pbrMat(vp, 'brass'));
        fan.add(rotorHub);
        const bladeGeo = vp.track(new THREE.BoxGeometry(0.66, 0.041, 0.22));
        const bladeMat = customMat(vp, { color: 0x649dad, roughness: 0.27, metalness: 0.48 });
        for (let i = 0; i < 6; i++) {
          const mount = new THREE.Group();
          mount.rotation.y = i * Math.PI / 3;
          const blade = new THREE.Mesh(bladeGeo, bladeMat);
          blade.position.set(0.49, 0, 0);
          blade.rotation.x = 0.38;
          mount.add(blade);
          fan.add(mount);
        }
        fan.position.y = 0.29;
        const glazing = customMat(vp, {color: 0xa8dacf, opacity: 0.18, transparent: true,
          depthWrite: false, roughness: 0.16, side: THREE.DoubleSide});
        for (const side of [-1, 1]) {
          duct([0.019, 2.68, 2.08], [side * 1.10, 1.62, 0], glazing).castShadow = false;
          duct([2.20, 2.68, 0.019], [0, 1.62, side * 1.08], glazing).castShadow = false;
        }
        const frameMat = pbrMat(vp, 'steel');
        for (const x of [-1.12, 1.12]) {
          for (const z of [-1.08, 1.08]) {
            duct([0.050, 2.72, 0.052], [x, 1.62, z], frameMat);
          }
          for (const y of [0.28, 2.96]) duct([0.11, 0.075, 2.24], [x, y, 0], frameMat);
          for (const y of [1.14, 2.15]) {
            duct([0.121, 0.061, 0.089], [x * 0.96, y, -0.68], pbrMat(vp, 'brass'));
          }
        }
        for (const y of [0.28, 2.96]) {
          for (const z of [-1.10, 1.10]) duct([2.26, 0.067, 0.08], [0, y, z], frameMat);
        }
        const vents = pbrMat(vp, 'darkSteel', 0x1c3136);
        for (let i = -6; i <= 6; i++) duct([0.098, 0.095, 0.02], [i * 0.18, 0.128, 1.252], vents);

        addLabPowerSupply(vp, root, -1.95, 0, 0.35, 0.35);
        addJumperCable(vp, root, [-1.7, 0.15, 0.65], [-1.15, 0.14, 0.25], 0.12, 0xef4444);

        const canopy = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.65, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)), customMat(vp, { color: 0x2563eb, side: THREE.DoubleSide, roughness: 0.42 }));
        const payload = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.20, 0.28, 18)), pbrMat(vp, 'brass'));
        const rig = new THREE.Group();
        payload.position.y = -0.45;
        const cordGeo = vp.track(new THREE.CylinderGeometry(0.018, 0.018, 1, 8));
        const shroudMat = makeCordMat(vp, 0x1e293b);
        const cords = Array.from({ length: 8 }, (_, idx) => (idx * Math.PI * 2) / 8 + 0.35).map(a => {
          const c = new THREE.Mesh(cordGeo, shroudMat);
          rig.add(c);
          return { mesh: c, a };
        });
        rig.add(canopy, payload);
        rig.position.y = 1.55;

        const streamPts = Array.from({ length: 12 }, () => {
          const p = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.045, 8, 8)), pbrMat(vp, 'glow', 0x38bdf8));
          root.add(p);
          return p;
        });
        root.add(fan, rig);
        const display = addInstrumentDisplay(vp, root, [1.84, 2.15, 0.56], 1.68, 0.78);
        const screenPost = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.067, 1.77, 0.08)), frameMat);
        screenPost.position.set(1.84, 0.885, 0.51);
        const screenFoot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.09, 0.50)), pbrMat(vp, 'darkSteel'));
        screenFoot.position.set(1.84, 0.045, 0.51);
        root.add(screenPost, screenFoot);
        const arrG = vp.makeArrow3D(0xf97316, 0.032);
        const arrFd = vp.makeArrow3D(0x06b6d4, 0.032);
        const benchLight = new THREE.PointLight(0x38bdf8, 0.55, 4.5);
        benchLight.position.set(0, 2.1, 1.1);
        root.add(benchLight);
        return { root, rig, canopy, fan, cords, streamPts, arrG, arrFd, display, skipStudioPerimeter: true };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.rig) return;
        const G = (st.m || 60) * 9.81;
        const k = 0.5 * 1.225 * (st.A || 1.2) * (st.Cd || 1.1);
        const vLim = Math.sqrt(G / Math.max(0.01, k));
        const Fd = k * (st.v || 0) * (st.v || 0);
        const scale = 0.52 + 0.38 * Math.sqrt(st.A);
        ctx.canopy.scale.setScalar(scale);
        for (const {mesh, a} of ctx.cords) {
          const x = Math.cos(a);
          const z = Math.sin(a);
          orientCylinderSegment(vp.THREE, mesh, 0.65 * scale * x, 0, 0.65 * scale * z, 0.12 * x, -0.31, 0.12 * z);
        }
        ctx.rig.position.y = 1.55 + Math.sin(Number(st.t || 0) * 2.5) * 0.05;
        ctx.fan.rotation.y = st.flowOffset * Math.PI * 2;
        ctx.arrG.set([0, 1.05, 0], [0, -clamp(G * 0.0012, 0.35, 1.1), 0]);
        ctx.arrFd.set([0, 1.9, 0], [0, clamp(Fd / Math.max(1, G) * clamp(G * 0.0012, 0.35, 1.1), 0, 1.1), 0]);
        ctx.streamPts.forEach((particle, index) => {
          const u = (st.flowOffset + index / ctx.streamPts.length) % 1;
          particle.visible = st.v > 0.01;
          particle.position.set(Math.cos(index * 2.3) * 0.8, 0.34 + u * 2.53, Math.sin(index * 2.3) * 0.8);
        });
        const speed = fmt(st.v, 1);
        const limit = fmt(vLim, 1);
        ctx.display.paint(`${speed}/${limit}`, g => {
          g.fillStyle = '#e3f2f5'; g.font = '600 36px system-ui'; g.fillText('Rüzgâr tüneli', 24, 60);
          g.fillStyle = '#69e6d9'; g.font = '500 36px system-ui'; g.fillText(`Hız ${speed} m/s`, 24, 129);
          g.fillStyle = '#ffd695'; g.fillText(`Limit ${limit} m/s`, 24, 192);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.2.1: Mekanik İş ve Net Kuvvet ──
  if (code === 'FİZ.10.2.1') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([1.30, 3.44, 7.26], [0, 1.03, 0], 1.10);
        addBench(vp, 7.6, 2.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);
        const ironMat = pbrMat(vp, 'castIron');
        const darkMat = pbrMat(vp, 'darkSteel');
        const steelMat = pbrMat(vp, 'steel');
        const brassMat = pbrMat(vp, 'brass');
        const copperMat = pbrMat(vp, 'copper');
        const addSolid = (geo, mat, x, y, z, parent = root, cast = true) => {
          const m = new THREE.Mesh(geo, mat);
          m.position.set(x, y, z);
          m.castShadow = cast;
          m.receiveShadow = true;
          parent.add(m);
          return m;
        };

        makeTrackRail(vp, root, 6.8, 1.15, 1);
        addContactAO(vp, root, 0, 0.004, 0, 7.12, 1.48);

        // Reinforced cast-iron saddle feet, leveling knobs & meter index pins along track edge
        const footGeo = vp.track(new THREE.BoxGeometry(0.32, 0.055, 1.44));
        const knobGeo = vp.track(new THREE.CylinderGeometry(0.055, 0.068, 0.04, 12));
        for (const fx of [-2.95, -0.98, 0.98, 2.95]) {
          addSolid(footGeo, ironMat, fx, 0.025, 0);
          for (const fz of [-0.63, 0.63]) addSolid(knobGeo, brassMat, fx, 0.06, fz, root, false);
        }
        const pinGeo = vp.track(new THREE.BoxGeometry(0.028, 0.055, 0.06));
        for (let i = 0; i <= 6; i++) {
          const px = -2.6 + (i * 5.2) / 6;
          addSolid(pinGeo, i === 0 || i === 6 ? copperMat : brassMat, px, 0.11, 0.56, root, false);
        }

        // Start & finish optical displacement photogate bridges
        const gateColGeo = vp.track(new THREE.BoxGeometry(0.095, 0.96, 0.095));
        const gateTopGeo = vp.track(new THREE.BoxGeometry(0.11, 0.075, 1.38));
        for (const [gx, ledHex] of [[-2.6, 0x10b981], [2.6, 0xf59e0b]]) {
          const ledMat = customMat(vp, { color: ledHex, emissive: ledHex, emissiveIntensity: 0.85, roughness: 0.2 });
          for (const gz of [-0.63, 0.63]) {
            addSolid(gateColGeo, darkMat, gx, 0.50, gz);
            const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.028, 10, 8)), ledMat);
            led.position.set(gx, 0.42, gz * 0.88);
            root.add(led);
          }
          addSolid(gateTopGeo, brassMat, gx, 1.01, 0);
        }

        // Right-end grooved brass calibration guide pulley block
        addSolid(vp.track(new THREE.BoxGeometry(0.16, 0.46, 0.42)), ironMat, 3.38, 0.26, 0);
        const sheave = addSolid(vp.track(new THREE.TorusGeometry(0.14, 0.032, 10, 24)), brassMat, 3.38, 0.44, 0);
        const axle = addSolid(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 12)), steelMat, 3.38, 0.44, 0);
        axle.rotation.x = Math.PI / 2;
        sheave.castShadow = true;

        // Rear analog pull-force dial gauge & digital work/net-force instrument console
        const gxPos = -2.05;
        addSolid(vp.track(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 20)), ironMat, gxPos, 0.035, -0.96);
        addContactAO(vp, root, gxPos, 0.004, -0.96, 0.68, 0.68);
        addSolid(vp.track(new THREE.CylinderGeometry(0.04, 0.048, 1.18, 14)), steelMat, gxPos, 0.64, -1.00);
        const forceGauge = addDialGauge(vp, root, gxPos, 1.24, -0.92, 0.28, 0);

        for (const rx of [-0.82, 0.82]) {
          addSolid(vp.track(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 16)), ironMat, rx, 0.03, -1.00);
          addSolid(vp.track(new THREE.CylinderGeometry(0.036, 0.044, 1.56, 12)), steelMat, rx, 0.81, -1.00);
          addContactAO(vp, root, rx, 0.004, -1.00, 0.36, 0.36);
        }
        const readout = addInstrumentDisplay(vp, root, [0.38, 2.25, -0.78], 3.62, 1.51);

        const travel = addSolid(vp.track(new THREE.BoxGeometry(1, 0.015, 0.095)),
          customMat(vp, { color: 0x5acdb0, emissive: 0x308b78, emissiveIntensity: 0.44 }), -2.6, 0.103, 0.47, root, false);
        const projectionX = vp.makeArrow3D(0xf794a1, 0.023, { overlay: true });
        const projectionY = vp.makeArrow3D(0xc0a1f3, 0.023, { overlay: true });

        // Reinforced industrial walnut lab crate with steel corner irons, straps, rivets & brass skids
        const crate = new THREE.Group();
        addSolid(vp.track(new THREE.BoxGeometry(0.86, 0.54, 0.68)), pbrMat(vp, 'walnut', 0xd97706), 0, 0, 0, crate);
        const strap = addSolid(vp.track(new THREE.BoxGeometry(0.90, 0.10, 0.72)), darkMat, 0, 0, 0, crate);
        strap.receiveShadow = true;
        for (const sx of [-0.26, 0.26]) {
          addSolid(vp.track(new THREE.BoxGeometry(0.08, 0.57, 0.715)), darkMat, sx, 0, 0, crate);
        }
        const cornerGeo = vp.track(new THREE.BoxGeometry(0.07, 0.58, 0.07));
        const rivetGeo = vp.track(new THREE.CylinderGeometry(0.018, 0.018, 0.025, 8));
        for (const cx of [-0.42, 0.42]) {
          for (const cz of [-0.33, 0.33]) {
            addSolid(cornerGeo, steelMat, cx, 0, cz, crate);
            addSolid(rivetGeo, brassMat, cx * 0.84, 0.295, cz * 0.78, crate, false);
          }
        }
        for (const rz of [-0.24, 0.24]) {
          addSolid(vp.track(new THREE.BoxGeometry(0.92, 0.055, 0.12)), brassMat, 0, -0.282, rz, crate);
        }
        addSolid(vp.track(new THREE.BoxGeometry(0.08, 0.18, 0.18)), ironMat, 0.44, 0.04, 0, crate);
        const towRing = addSolid(vp.track(new THREE.TorusGeometry(0.08, 0.018, 8, 18)), brassMat, 0.47, 0.04, 0, crate);
        const dynPivot = new THREE.Group();
        dynPivot.position.set(0.47, 0.04, 0);
        const dynBody = addSolid(vp.track(new THREE.CylinderGeometry(0.042, 0.046, 0.26, 14)), steelMat, 0.18, 0, 0, dynPivot, false);
        dynBody.rotation.z = Math.PI / 2;
        const dynBand = addSolid(vp.track(new THREE.CylinderGeometry(0.047, 0.047, 0.06, 14)), copperMat, 0.12, 0, 0, dynPivot, false);
        dynBand.rotation.z = Math.PI / 2;
        crate.add(dynPivot);

        const pullGrip = addSolid(
          vp.track(new THREE.SphereGeometry(0.085, 14, 12)),
          customMat(vp, { color: 0xef4444, roughness: 0.28, metalness: 0.25 }),
          0.55, 0.04, 0, crate
        );
        addContactAO(vp, crate, 0, -0.295, 0, 1.18, 0.96);
        root.add(crate);

        if (typeof vp.registerDragHandle3D === 'function') {
          vp.registerDragHandle3D(pullGrip, {
            id: 'workPullForce',
            controlId: 'F',
            label: 'Çekme Kuvveti (F)',
            unit: 'N',
            axis: 'x',
            min: 0,
            max: 120,
            step: 2
          });
        }

        const arrF = vp.makeArrow3D(0xef4444, 0.036);
        const arrN = vp.makeArrow3D(0x10b981, 0.03);
        const arrG = vp.makeArrow3D(0xf97316, 0.03);
        const arrFric = vp.makeArrow3D(0xf59e0b, 0.03);
        const benchLight = new THREE.PointLight(0xf59e0b, 0.55, 4.5);
        benchLight.position.set(0, 2.0, 1.1);
        root.add(benchLight);
        return { root, crate, travel, projectionX, projectionY, dynPivot, skipStudioPerimeter: true, forceNeedle: forceGauge?.needle, readout, arrF, arrN, arrG, arrFric };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.crate) return;
        const xVal = Number(st.x || 0);
        const bx = clamp(-2.6 + (xVal / 12) * 5.2, -2.8, 2.8);
        ctx.crate.position.set(bx, 0.37, 0);
        const { Fx, Fy, G, N, friction } = workbenchForces(st);
        const fMag = Math.hypot(Fx, Fy);
        if (ctx.dynPivot) {
          ctx.dynPivot.visible = fMag > 0.5;
          ctx.dynPivot.rotation.z = fMag > 0.5 ? Math.atan2(Fy, Fx) : 0;
        }
        if (ctx.forceNeedle) {
          ctx.forceNeedle.rotation.z = 2.0 - clamp(Number(st.F || 0) / 120, 0, 1) * 4.0;
        }
        const workJ = Fx * xVal;
        const frictionJ = friction * xVal;
        const kinetic = 0.5 * st.m * st.v ** 2;
        const progress = clamp(xVal / 12, 0, 1);
        ctx.travel.visible = progress > 0;
        ctx.travel.scale.x = 5.2 * progress;
        ctx.travel.position.x = -2.6 + 2.6 * progress;
        ctx.readout?.paint([workJ, frictionJ, kinetic, Fx, friction, progress].map(v => v.toFixed(2)).join('/'), g => {
          g.textAlign = 'left';
          g.font = '650 24px system-ui';
          g.fillStyle = '#a6dacf';
          g.fillText('KUVVET – YOL', 20, 42);
          const x = 23, w = 236, y = 115;
          g.fillStyle = '#db788a';
          g.fillRect(x, y - Fx * 0.56, w * progress, Fx * 0.56);
          g.fillStyle = '#daab71';
          g.fillRect(x, y, w * progress, -friction * 0.56);
          g.strokeStyle = '#88aba8';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + w, y);
          g.stroke();
          g.font = '600 20px system-ui';
          g.fillStyle = '#cce4dc';
          g.fillText(`Δx  ${fmt(xVal, 2)} m`, x, 192);
          g.font = '650 24px system-ui';
          g.fillStyle = '#f6a5b0';
          g.fillText(`W₁  ${fmt(workJ, 1)} J`, 284, 64, 200);
          g.fillStyle = '#f4cca1';
          g.fillText(`Wₛ  ${fmt(frictionJ, 1)} J`, 284, 115, 200);
          g.fillStyle = '#a0ead1';
          g.fillText(`Eₖ  ${fmt(kinetic, 1)} J`, 284, 168, 200);
        });
        const scale = 0.015;
        const gLen = clamp(G * scale, 0.24, 0.64);
        ctx.arrF.set([bx + 0.45, 0.41, 0], [Fx * scale, Fy * scale, 0]);
        ctx.projectionX.set([bx + 0.45, 0.41, 0], [Fx * scale, 0, 0]);
        ctx.projectionY.set([bx + 0.45 + Fx * scale, 0.41, 0], [0, Fy * scale, 0]);
        ctx.arrG.set([bx, 0.68, 0.38], [0, -gLen, 0]);
        ctx.arrN.set([bx, 0.65, 0], [0, N * scale, 0]);
        ctx.arrFric.set([bx - 0.45, 0.14, 0], [friction * scale, 0, 0]);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.2.2: Kule Vinçte İş ve Güç ──
  if (code === 'FİZ.10.2.2') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.80, 3.85, 6.5], [0, 1.69, 0], 1.10);
        addBench(vp, 6.0, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const ballast = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.16, 1.15)), pbrMat(vp, 'castIron'));
        ballast.position.set(-1.3, 0.08, 0);
        addContactAO(vp, root, -1.3, 0.004, 0, 1.5, 1.5);
        const craneMat = customMat(vp, { color: 0xfacc15, roughness: 0.32, metalness: 0.42 });
        const structure = new THREE.Group();
        const brace = vp.track(new THREE.CylinderGeometry(0.025, 0.025, 1, 7));
        const bar = (a, b) => {
          const part = new THREE.Mesh(brace, craneMat);
          orientCylinderSegment(THREE, part, ...a, ...b);
          structure.add(part);
        };
        for (const z of [-0.15, 0.15]) {
          bar([-1.47, 0.16, z], [-1.47, 3.26, z]);
          bar([-1.13, 0.16, z], [-1.13, 3.26, z]);
          for (let i = 0; i < 7; i++) {
            const y = 0.16 + i * 0.44;
            bar([-1.47, y, z], [-1.13, y, z]);
            bar([-1.47, y, z], [-1.13, y + 0.44, z]);
            bar([-1.47, y + 0.44, z], [-1.13, y, z]);
          }
          bar([-1.87, 3.39, z], [2.03, 3.39, z]);
          for (let i = 0; i < 8; i++) {
            const x = -1.87 + i * 0.4875;
            bar([x, 3.13, z], [x, 3.39, z]);
            bar([x, 3.39, z], [x + 0.4875, 3.13, z]);
          }
        }
        const cab = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.38, 0.34, 0.36)), pbrMat(vp, 'glass'));
        cab.position.set(-1.02, 2.88, 0.16);
        const jib = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.9, 0.18, 0.24)), craneMat);
        jib.position.set(0.08, 3.12, 0);
        const counterWeight = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.55, 0.38, 0.42)), pbrMat(vp, 'castIron'));
        counterWeight.position.set(-1.72, 2.98, 0);
        const trolley = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.12, 0.30)), pbrMat(vp, 'brass'));
        trolley.position.set(1.25, 3.00, 0);
        const cable = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 1, 10)), makeCordMat(vp, 0x1e293b));
        cable.castShadow = true;
        const load = new THREE.Group();
        const block = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.72, 0.50, 0.65)), pbrMat(vp, 'castIron', 0x475569));
        block.castShadow = true;
        const strap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.75, 0.08, 0.68)), pbrMat(vp, 'brass'));
        const hook = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.08, 0.02, 8, 18)), pbrMat(vp, 'brass'));
        hook.position.y = 0.30;
        load.add(block, strap, hook);
        root.add(ballast, structure, cab, jib, counterWeight, trolley, cable, load);
        const targetMark = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.45, 0.05, 0.45)), pbrMat(vp, 'glow', 0x10b981));
        targetMark.position.set(1.25, 1.2, 0);
        const craneLight = new THREE.PointLight(0xfbbf24, 0.55, 4.8);
        craneLight.position.set(0.5, 2.2, 1.2);
        root.add(targetMark, craneLight);
        return { root, cable, load, targetMark };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.load) return;
        const { yNow } = craneLift(st);
        const loadScale = clamp(0.75 + st.m / 2500, 0.75, 1.35);
        const yLoad = 0.25 * loadScale + yNow * (2.1 / 40);
        ctx.load.position.set(1.25, yLoad, 0);
        ctx.load.scale.setScalar(loadScale);
        if (ctx.targetMark) {
          ctx.targetMark.position.set(1.25, 0.25 * loadScale + (st.h || 20) * (2.1 / 40), 0);
        }
        const len = 2.94 - yLoad - 0.30 * loadScale;
        ctx.cable.scale.y = len;
        ctx.cable.position.set(1.25, 2.94 - len * 0.5, 0);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.2.3 / 10.2.5: Enerji Dönüşüm Zinciri ve Santraller ──
  if (code === 'FİZ.10.2.3' || code === 'FİZ.10.2.5') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.3, 3.4, 6.7], [0, 1.2, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const ped = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 22)), pbrMat(vp, 'castIron'));
        ped.position.set(-1.6, 0.06, 0);
        addContactAO(vp, root, -1.6, 0.004, 0, 0.9, 0.9);
        const mast = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.065, 0.10, 1.65, 16)), pbrMat(vp, 'steel'));
        mast.position.set(-1.6, 0.88, 0);
        mast.castShadow = true;

        // Turbine nacelle housing, cooling fins & brass collar (hidden in solar mode)
        const nacelle = new THREE.Group();
        nacelle.position.set(-1.6, 1.72, -0.18);
        const nacBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.32, 0.30, 0.44)), pbrMat(vp, 'castIron'));
        const nacCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.10, 16)), pbrMat(vp, 'brass'));
        nacCollar.rotation.x = Math.PI / 2;
        nacCollar.position.z = 0.22;
        nacelle.add(nacBody, nacCollar);
        [-0.08, 0.08].forEach((fz) => {
          const fin = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.35, 0.32, 0.025)), pbrMat(vp, 'steel'));
          fin.position.z = fz;
          nacelle.add(fin);
        });

        const hub = new THREE.Group();
        hub.position.set(-1.6, 1.72, 0);
        const nose = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.11, 0.22, 16)), pbrMat(vp, 'brass'));
        nose.rotation.x = Math.PI / 2;
        nose.position.z = 0.12;
        hub.add(nose);
        const bGeo = vp.track(new THREE.BoxGeometry(0.12, 0.85, 0.03));
        for (let i = 0; i < 3; i++) {
          const bl = new THREE.Mesh(bGeo, pbrMat(vp, 'steel'));
          bl.rotation.z = (i * Math.PI * 2) / 3;
          bl.position.set(-Math.sin(bl.rotation.z) * 0.42, Math.cos(bl.rotation.z) * 0.42, 0.08);
          hub.add(bl);
        }

        const solarPost = new THREE.Group();
        const sStanchion = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.075, 0.52, 16)), pbrMat(vp, 'steel'));
        sStanchion.position.set(-1.6, 0.38, 0);
        sStanchion.castShadow = true;
        const sKnuckle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 16)), pbrMat(vp, 'brass'));
        sKnuckle.rotation.x = Math.PI / 2;
        sKnuckle.position.set(-1.6, 0.63, 0);
        solarPost.add(sStanchion, sKnuckle);

        const solar = new THREE.Group();
        solar.position.set(-1.6, 0.65, 0);
        solar.rotation.z = 0.42;
        const sFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.74, 0.08, 1.24)), pbrMat(vp, 'darkSteel'));
        const sCell = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.64, 0.04, 1.14)), customMat(vp, { color: 0x1d4ed8, emissive: 0x1e40af, emissiveIntensity: 0.4 }));
        sCell.position.y = 0.025;
        solar.add(sFrame, sCell);
        [-0.42, 0, 0.42].forEach((gx) => {
          const gridBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.025, 0.015, 1.14)), pbrMat(vp, 'steel'));
          gridBar.position.set(gx, 0.05, 0);
          solar.add(gridBar);
        });
        const clampGeo = vp.track(new THREE.BoxGeometry(0.09, 0.09, 0.09));
        [[-0.84, -0.58], [0.84, -0.58], [-0.84, 0.58], [0.84, 0.58]].forEach(([cx, cz]) => {
          const cl = new THREE.Mesh(clampGeo, pbrMat(vp, 'brass'));
          cl.position.set(cx, 0.02, cz);
          solar.add(cl);
        });

        addLabPowerSupply(vp, root, 0, 0, 0, 0);
        const effLeds = [0x10b981, 0x38bdf8, 0xf59e0b].map((col, idx) => {
          const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.032, 10, 8)), customMat(vp, { color: col, emissive: col, emissiveIntensity: 0.7 }));
          led.position.set(-0.22 + idx * 0.22, 0.56, 0.28);
          root.add(led);
          return led;
        });

        const loadBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.46, 0.52, 0.14, 24)), pbrMat(vp, 'castIron'));
        loadBase.position.set(1.65, 0.07, 0);
        const loadIns = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.36, 0.24, 20)), pbrMat(vp, 'ceramic'));
        loadIns.position.set(1.65, 0.26, 0);
        const loadCollar = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.35, 0.026, 10, 26)), pbrMat(vp, 'copper'));
        loadCollar.rotation.x = Math.PI / 2;
        loadCollar.position.set(1.65, 0.38, 0);
        [-0.22, 0.22].forEach((tz) => {
          const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10)), pbrMat(vp, 'brass'));
          post.position.set(1.30, 0.18, tz);
          root.add(post);
        });
        addContactAO(vp, root, 1.65, 0.004, 0, 1.25, 1.25);

        const outMat = customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.7 });
        const outObj = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.40, 22, 18)), outMat);
        outObj.position.set(1.65, 0.80, 0);
        const glassDome = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.56, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.68)), pbrMat(vp, 'glass'));
        glassDome.position.set(1.65, 0.74, 0);
        const outLight = new THREE.PointLight(0xfbbf24, 0.7, 3.5);
        outLight.position.set(1.65, 0.92, 0);

        addJumperCable(vp, root, [-1.45, 0.14, 0.15], [-0.45, 0.14, 0.38], 0.14, 0xef4444);
        addJumperCable(vp, root, [0.45, 0.14, 0.38], [1.35, 0.18, 0.15], 0.14, 0xf59e0b);

        root.add(ped, mast, nacelle, hub, solarPost, solar, loadBase, loadIns, loadCollar, outObj, glassDome, outLight);
        // Separate water turbine and thermal station. The rotor, casing and pipes
        // must be switched together with the energy source.
        const hydro = new THREE.Group(), thermal = new THREE.Group();
        root.add(hydro, thermal);
        const rotor = new THREE.Group();
        rotor.position.set(-1.62, 0.81, 0.29);
        hydro.add(rotor);
        const part = (group, geometry, material, x, y, z) => {
          const obj = new THREE.Mesh(vp.track(geometry), material);
          obj.position.set(x,y,z);
          obj.castShadow = true;
          group.add(obj);
          return obj;
        };
        const iron = pbrMat(vp,'darkSteel'), brass = pbrMat(vp,'brass');
        const slab = (g, mat, x,y,z,w,h,d) => part(g,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
        const cylinder = (g, mat, x,y,z,r,h) => part(g,new THREE.CylinderGeometry(r,r,h,32),mat,x,y,z);
        slab(hydro,iron,-1.62,0.8,-0.24,1.7,1.6,0.42);
        const water = customMat(vp,{color:0x138dbf,transparent:true,opacity:0.78,roughness:0.2});
        slab(hydro,water,-2.27,1.09,0.22,0.19,1.66,0.37);
        slab(hydro,water,-1.61,0.10,0.16,1.89,0.2,0.81);
        part(rotor,new THREE.TorusGeometry(0.57,0.045,10,48),brass,0,0,0.21);
        cylinder(rotor,brass,0,0,0,0.14,0.55).rotation.x = Math.PI/2;
        for (let i=0; i<12; i++) {
          const a=i*Math.PI/6;
          slab(rotor,iron,0.39*Math.cos(a),0.39*Math.sin(a),0,0.58,0.063,0.37).rotation.z=a+0.14;
        }
        const fire = customMat(vp,{color:0xf77f22,emissive:0xff6513});
        slab(thermal,iron,-1.61,0.19,0,1.86,0.38,1.03);
        for (const x of [-2.01,-1.29]) {
          cylinder(thermal,pbrMat(vp,'steel'),x,0.85,0,0.32,1.04);
          cylinder(thermal,brass,x,1.35,0,0.33,0.09);
          cylinder(thermal,iron,x,1.76,0,0.11,0.79);
          cylinder(thermal,fire,x,1.99,0,0.116,0.12);
          slab(thermal,fire,x,0.23,0.52,0.45,0.11,0.02);
        }
        const heater = makeHelixSpring(vp,8,0.28,0.034,0xf46431);
        heater.position.set(1.65,0.81,0);
        heater.scale.y=0.79;
        heater.material.emissive.setHex(0xf46431);
        root.add(heater);
        const display = addInstrumentDisplay(vp,root,[0.65,2.28,-0.38],3.04,0.85);
        const plants = code === 'FİZ.10.2.5' ? plantModels(vp,root) : null;
        return {root,plants,ped,mast,nacelle,hub,solarPost,solar,hydro,rotor,thermal,fire,heater,glassDome,
          display,outObj,outMat,effLeds,outLight};
      },
      update3D(vp, ctx, st) {
        if (!ctx?.hub) return;
        const conversion = code === 'FİZ.10.2.3';
        const src = conversion ? st.source : st.plant;
        const load = conversion ? st.loadType : 'incandescent';
        const m = sim.measure(st);
        const output = m.plot.point.y;
        const rate = Math.sqrt(output / (conversion ? 1000 : 10000));
        ctx.solar.visible = ctx.solarPost.visible = src === 'solar';
        ctx.hub.visible = ctx.mast.visible = ctx.nacelle.visible = src === 'wind';
        ctx.hydro.visible = src === 'hydro';
        ctx.thermal.visible = src === 'thermal';
        ctx.ped.visible = src === 'wind' || src === 'solar';
        ctx.plants?.update(st);
        const fraction = conversion ? (st.P_in - 100) / 900 : 0;
        ctx.hub.rotation.z = conversion ? -st.phase*(1.8+fraction*3) : -st.angle;
        ctx.rotor.rotation.z = conversion ? -st.phase*(1.6+fraction*2.6) : -st.angle*1.7;
        ctx.fire.emissiveIntensity = rate;
        ctx.heater.visible = load === 'heater';
        ctx.heater.material.emissiveIntensity = rate;
        ctx.outObj.visible = ctx.glassDome.visible = !ctx.heater.visible;
        const detail = conversion
          ? m.row[1] + '  ·  ' + st.runHours + ' sa  ·  ' + m.metrics[5].value + ' kWh'
          : st.units + ' ünite  ·  ' + m.metrics[3].value + ' MWh/gün';
        const line = m.row[0] + '  ·  ' + (conversion ? m.row[4] + ' W' : m.metrics[0].value + ' kW');
        ctx.display.paint(line+detail,g=>{
          g.font='600 34px system-ui'; g.fillStyle='#77e7fa'; g.fillText(line,25,54,462);
          g.font='600 29px system-ui'; g.fillStyle='#fff'; g.fillText(detail,25,106,462);
        });
        const loadHex = load === 'led' ? 0x50efca : load === 'heater' ? 0xef4422 : 0xfbbf24;
        ctx.outMat.color.setHex(loadHex);
        ctx.outMat.emissive.setHex(loadHex);
        ctx.outMat.emissiveIntensity = 0.28 + rate * 0.95;
        if (ctx.outLight) {
          ctx.outLight.color.setHex(loadHex);
          ctx.outLight.intensity = 0.3 + rate * 0.65;
        }
        if (ctx.effLeds) {
          ctx.effLeds.forEach((led, idx) => {
            led.material.emissiveIntensity = rate > 0.35 * (idx + 1) ? 1.1 : 0.2;
          });
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.3.6 / 10.3.7: Sigorta / Kaçak Akım Rölesi (Elektrik Dağıtım Panosu) ──
  if (code === 'FİZ.10.3.6' || code === 'FİZ.10.3.7') {
    const isRCD = code === 'FİZ.10.3.7';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera(isRCD ? [0.2, 3.1, 6.2] : [0, 3.2, 5.8], [0, 0.95, 0]);
        addBench(vp, 6.6, 2.9, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // Full electrical distribution enclosure
        const box = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.65, 1.52, 0.58)), pbrMat(vp, 'castIron'));
        box.position.set(-1.5, 0.78, 0);
        box.castShadow = true;
        addContactAO(vp, root, -1.5, 0.004, 0, 1.95, 0.88);
        const backPlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.42, 1.28, 0.04)), pbrMat(vp, 'steel'));
        backPlate.position.set(-1.5, 0.78, 0.28);
        const busbar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.24, 0.07, 0.04)), pbrMat(vp, 'copper'));
        busbar.position.set(-1.5, 1.24, 0.32);
        const dinRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.24, 0.14, 0.04)), pbrMat(vp, 'steel'));
        dinRail.position.set(-1.5, 0.85, 0.31);
        const breakerBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.62, 0.22)), pbrMat(vp, 'ceramic'));
        breakerBody.position.set(-1.5, 0.85, 0.38);
        const fuseCartridge = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.085, 0.085, 0.42, 16)), pbrMat(vp, 'glass'));
        fuseCartridge.position.set(-1.05, 0.85, 0.36);
        const fuseWire = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 8)), pbrMat(vp, 'copper'));
        fuseWire.position.set(-1.05, 0.85, 0.36);
        const coverDoor = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.46, 1.32, 0.03)), pbrMat(vp, 'glass'));
        coverDoor.position.set(-1.5, 0.78, 0.50);

        const lever = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.42, 0.16)), pbrMat(vp, 'brass'));
        lever.position.set(-1.5, 0.88, 0.56);
        const statusLight = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.15, 16, 14)), pbrMat(vp, 'glow', 0x10b981));
        statusLight.position.set(-1.5, 1.72, 0);
        const ammeter = addDialGauge(vp, root, -2.02, 0.85, 0.32, 0.20, 0);
        addBindingPostPair(vp, root, -1.72, -1.28, 0.04, 0.34);

        // Grounded steel appliance chassis + earthing rod
        const chassisMat = isRCD
          ? customMat(vp, { color: 0xe2e8f0, roughness: 0.28, metalness: 0.35 })
          : pbrMat(vp, 'steel');
        const chassis = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.45, 1.36, 1.15)), chassisMat);
        chassis.position.set(1.05, 0.71, 0);
        chassis.castShadow = true;
        addContactAO(vp, root, 1.05, 0.004, 0, 1.8, 1.5);
        const chassisScreen = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.75, 0.42)), pbrMat(vp, 'labScreen'));
        chassisScreen.position.set(1.05, 0.92, 0.58);
        chassisScreen.visible = !isRCD;

        const gStake = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.042, 0.36, 14)), pbrMat(vp, 'copper'));
        gStake.position.set(2.55, 0.18, 0);
        const gWire = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.036, 0.036, 1.25, 10)), customMat(vp, { color: 0x22c55e, roughness: 0.38 }));
        gWire.rotation.z = Math.PI / 2.6;
        gWire.position.set(2.12, 0.28, 0);

        addJumperCable(vp, root, [-1.72, 0.14, 0.34], [0.38, 0.32, 0.35], 0.20, 0xef4444);
        addJumperCable(vp, root, [-1.28, 0.14, 0.34], [0.38, 0.32, -0.35], 0.24, 0x1e293b);

        root.add(box, backPlate, busbar, dinRail, breakerBody, fuseCartridge, fuseWire, coverDoor, lever, chassis, chassisScreen, gStake, gWire, statusLight);

        // Extra ultra-realistic 3D details exclusively for FİZ.10.3.7 (RCD + Front-Load Washing Machine + Earth Soil Block)
        let drumRotor = null;
        let faultSpark = null;
        let rcdDisplay = null;
        if (isRCD) {
          fuseCartridge.visible = false;
          fuseWire.visible = false;

          // 3D Toroidal Core + Phase/Neutral Windings inside RCD enclosure
          const toroid = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.16, 0.042, 12, 24)), pbrMat(vp, 'darkSteel'));
          toroid.position.set(-1.05, 0.85, 0.36);
          const coilL = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.16, 0.048, 8, 12, Math.PI * 0.65)), customMat(vp, { color: 0xef4444, roughness: 0.35, metalness: 0.45 }));
          coilL.position.set(-1.05, 0.85, 0.36);
          coilL.rotation.z = 0.55;
          const coilN = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.16, 0.048, 8, 12, Math.PI * 0.65)), customMat(vp, { color: 0x3b82f6, roughness: 0.35, metalness: 0.45 }));
          coilN.position.set(-1.05, 0.85, 0.36);
          coilN.rotation.z = Math.PI + 0.55;
          root.add(toroid, coilL, coilN);

          // Washing Machine Control Fascia, Rotary Dial, Chrome Porthole & Spinning Drum
          const fascia = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.42, 0.26, 0.04)), pbrMat(vp, 'darkSteel'));
          fascia.position.set(1.05, 1.24, 0.575);
          const dial = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.075, 0.082, 0.06, 18)), pbrMat(vp, 'steel'));
          dial.rotation.x = Math.PI / 2;
          dial.position.set(1.05, 1.24, 0.61);
          const chromeRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.38, 0.055, 14, 32)), pbrMat(vp, 'steel'));
          chromeRing.position.set(1.05, 0.62, 0.59);
          const glassDoor = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.35, 0.35, 0.03, 28)), pbrMat(vp, 'glass'));
          glassDoor.rotation.x = Math.PI / 2;
          glassDoor.position.set(1.05, 0.62, 0.59);
          drumRotor = new THREE.Group();
          drumRotor.position.set(1.05, 0.62, 0.56);
          const drumBack = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 24)), pbrMat(vp, 'darkSteel'));
          drumBack.rotation.x = Math.PI / 2;
          drumRotor.add(drumBack);
          for (let i = 0; i < 3; i++) {
            const paddle = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.04, 0.04)), pbrMat(vp, 'steel'));
            const a = (i * Math.PI * 2) / 3;
            paddle.position.set(Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.015);
            paddle.rotation.z = a;
            drumRotor.add(paddle);
          }

          // Insulation fault glowing spark indicator at upper-left of appliance
          faultSpark = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.095, 14, 12)), pbrMat(vp, 'glow', 0xef4444));
          faultSpark.position.set(0.36, 1.18, 0.58);

          // Earth / Soil Cross-Section Block around copper earthing stake + brass clamp
          const soilBlock = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.76, 0.20, 0.76)), customMat(vp, { color: 0x6b4730, roughness: 0.92 }));
          soilBlock.position.set(2.55, 0.10, 0);
          const brassClamp = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 14)), pbrMat(vp, 'brass'));
          brassClamp.position.set(2.55, 0.34, 0);

          // Live telemetry screen above setup
          rcdDisplay = addInstrumentDisplay(vp, root, [0.95, 2.02, -0.35], 2.45, 0.86);

          const rcdLight = new THREE.PointLight(0xf87171, 0.85, 6.5);
          rcdLight.position.set(0.36, 1.35, 0.9);
          root.add(fascia, dial, chromeRing, glassDoor, drumRotor, faultSpark, soilBlock, brassClamp, rcdLight);
        }

        // Extra 3D hardware & load indicators exclusively for FİZ.10.3.6 (Fuse & Overload Panel)
        let fuseDisplay = null;
        let loadLeds = null;
        let statusLight3D = null;
        if (!isRCD) {
          for (const bx of [-2.12, -0.88]) {
            for (const by of [0.22, 1.34]) {
              const bolt = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8)), pbrMat(vp, 'brass'));
              bolt.rotation.x = Math.PI / 2;
              bolt.position.set(bx, by, 0.31);
              root.add(bolt);
            }
          }
          for (const cy of [0.63, 1.07]) {
            const clip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.04, 0.14)), pbrMat(vp, 'brass'));
            clip.position.set(-1.05, cy, 0.36);
            root.add(clip);
          }
          // 3-outlet load manifold bar on front of appliance with per-appliance status LEDs (Fırın, Ütü, Su Isıtıcı)
          const strip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.18, 0.22, 0.16)), pbrMat(vp, 'darkSteel'));
          strip.position.set(1.05, 0.34, 0.62);
          root.add(strip);
          loadLeds = [-0.36, 0, 0.36].map((ox) => {
            const plug = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 0.14, 0.08)), pbrMat(vp, 'castIron'));
            plug.position.set(1.05 + ox, 0.34, 0.72);
            const lMat = customMat(vp, { color: 0x334155, emissive: 0x000000, emissiveIntensity: 0.8 });
            const lMesh = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.042, 10, 8)), lMat);
            lMesh.position.set(1.05 + ox, 0.42, 0.72);
            root.add(plug, lMesh);
            return lMesh;
          });
          for (let lv = 0; lv < 3; lv++) {
            const louver = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.72, 0.025, 0.03)), pbrMat(vp, 'darkSteel'));
            louver.position.set(1.05, 0.56 + lv * 0.07, 0.58);
            root.add(louver);
          }
          statusLight3D = new THREE.PointLight(0x10b981, 0.85, 4.2);
          statusLight3D.position.set(-1.5, 1.78, 0.2);
          root.add(statusLight3D);
          fuseDisplay = addInstrumentDisplay(vp, root, [0.95, 2.02, -0.35], 2.40, 0.82);
        }

        return { root, lever, gWire, statusLight, chassis, ammeterNeedle: ammeter.needle, drumRotor, faultSpark, rcdDisplay, fuseDisplay, loadLeds, statusLight3D };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.lever) return;
        if (isRCD) {
          const fault = Number(st.fault) === 1;
          const ground = Number(st.ground) === 1;
          const rcd = Number(st.rcd) === 1;
          const rBody = Math.max(200, Number(st.R_body || 1500));
          const groundConductance = ground ? 1 / 4 : 0;
          const conductance = groundConductance + 1 / rBody;
          const prospectiveVoltage = fault ? 220 / (1 + 10 * conductance) : 0;
          const leak = prospectiveVoltage * conductance;
          const tripped = rcd && leak >= 0.03;
          const actualVoltage = tripped ? 0 : prospectiveVoltage;
          const bodyMa = (actualVoltage / rBody) * 1000;
          const leakMa = (tripped ? 0 : leak) * 1000;

          ctx.gWire.visible = ground;
          ctx.lever.rotation.x = tripped ? 0.65 : -0.35;
          ctx.statusLight.material.color.setHex(tripped ? 0x10b981 : fault ? 0xef4444 : 0x10b981);
          ctx.statusLight.material.emissive.setHex(tripped ? 0x10b981 : fault ? 0xef4444 : 0x10b981);
          if (ctx.ammeterNeedle) {
            const actualLeak = tripped ? 0 : leak;
            ctx.ammeterNeedle.rotation.z = clamp(1.1 - actualLeak * 12, -1.2, 1.1);
          }
          if (ctx.drumRotor) ctx.drumRotor.rotation.z = tripped ? 0 : -(st.phase || 0) * 1.2;
          if (ctx.faultSpark) {
            ctx.faultSpark.visible = fault && !tripped;
            const pulse = 0.85 + 0.35 * Math.sin((st.phase || 0) * 8);
            ctx.faultSpark.scale.setScalar(pulse);
          }
          if (ctx.rcdDisplay) {
            const statusTxt = !rcd ? 'Röle: YOK' : (tripped ? 'Röle: AÇTI (GÜVENLİ)' : 'Röle: DEVREDE');
            const key = [actualVoltage, bodyMa, leakMa, statusTxt, leak].join("/");
            ctx.rcdDisplay.paint(key, g => {
              g.fillStyle = tripped ? '#6ee7b7' : (bodyMa > 0 ? '#fca5a5' : '#e2f1f2');
              g.font = '700 32px system-ui';
              g.fillText(statusTxt, 22, 46);
              g.fillStyle = '#7de8d7';
              g.font = '600 28px system-ui';
              g.fillText(`Gövde ${fmt(actualVoltage, 1)} V  ·  Fark ${fmt(leakMa, 1)} mA`, 22, 102, 468);
              g.fillStyle = bodyMa >= 30 ? '#f87171' : '#fde047';
              g.fillText(tripped ? `Açma öncesi fark ${fmt(leak * 1000, 1)} mA` : `Vücut akımı ${fmt(bodyMa, 1)} mA`, 22, 152, 468);
            });
          }
        } else {
          const Itot = (Number(st.oven || 0) + Number(st.iron || 0) + Number(st.kettle || 0)) / 220 + (Number(st.shortCircuit) === 1 ? 120 : 0);
          const fuseLimit = Math.max(6, Number(st.I_fuse || 16));
          const tripped = Itot > fuseLimit;
          ctx.lever.rotation.x = tripped ? 0.7 : -0.35;
          ctx.statusLight.material.color.setHex(tripped ? 0xef4444 : 0x10b981);
          ctx.statusLight.material.emissive.setHex(tripped ? 0xef4444 : 0x10b981);
          if (ctx.ammeterNeedle) {
            const actualCurrent = tripped ? 0 : Itot;
            ctx.ammeterNeedle.rotation.z = clamp(1.1 - (actualCurrent / fuseLimit) * 1.4, -1.25, 1.1);
          }
          if (ctx.statusLight3D) {
            ctx.statusLight3D.color.setHex(tripped ? 0xef4444 : 0x10b981);
            ctx.statusLight3D.intensity = tripped ? 1.2 : 0.75;
          }
          if (ctx.loadLeds) {
            const activeFlags = [Number(st.oven || 0) > 0, Number(st.iron || 0) > 0, Number(st.kettle || 0) > 0];
            ctx.loadLeds.forEach((led, idx) => {
              const on = !tripped && activeFlags[idx];
              led.material.color.setHex(on ? 0xf59e0b : 0x334155);
              led.material.emissive.setHex(on ? 0xf59e0b : 0x000000);
            });
          }
          if (ctx.fuseDisplay) {
            const statusTxt = tripped ? 'SİGORTA ATTI!' : 'DEVREDE';
            const key = `${fmt(Itot, 1)}/${fuseLimit}/${statusTxt}`;
            ctx.fuseDisplay.paint(key, g => {
              g.fillStyle = tripped ? '#fca5a5' : '#6ee7b7';
              g.font = '700 32px system-ui';
              g.fillText(statusTxt, 22, 48);
              g.fillStyle = '#e2f1f2';
              g.font = '600 28px system-ui';
              g.fillText(`Toplam Akım: ${fmt(Itot, 1)} A`, 22, 102);
              g.fillStyle = '#fde047';
              g.fillText(`Sigorta Sınırı: ${fmt(fuseLimit, 0)} A`, 22, 152);
            });
          }
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.3.3 / 10.3.2 / 10.3.4: Elektrik Devresi, Dirençler & Elektrolit ──
  if (code === 'FİZ.10.3.3' || code === 'FİZ.10.3.2' || code === 'FİZ.10.3.4') {
    const isOhm = code === 'FİZ.10.3.3';
    const isConductivity = code === 'FİZ.10.3.2';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0.2, 5.2, 4.7], [0.0, 0.38, 0.1]);
        addBench(vp, 6.6, 3.4, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const yW = 0.30;
        const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.94, 0.10, 2.88)),
          customMat(vp, { color: 0x203b46, roughness: 0.84 }));
        board.position.set(0, 0.05, 0.05);
        board.receiveShadow = true;
        root.add(board);
        const readout = addInstrumentDisplay(vp, root, [1.50, 1.24, -1.25], 2.54, 0.48);
        // Güç kaynağı (sol tarafta, ön yüzünde + kırmızı ve - siyah klemensler)
        addLabPowerSupply(vp, root, -2.32, 0, 0.0, 0.38);

        const wireMat = customMat(vp, { color: 0xeeb367, roughness: 0.48, metalness: 0.26, emissive: 0x673614, emissiveIntensity: 0.20 });
        const jointMat = pbrMat(vp, 'brass');
        const redPostMat = customMat(vp, { color: 0xdc2626, roughness: 0.35, metalness: 0.25 });
        const blkPostMat = customMat(vp, { color: 0x1e293b, roughness: 0.4, metalness: 0.25 });

        const addPost = (x, z, mat = jointMat, h = yW) => {
          const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.068, h, 14)), mat);
          post.position.set(x, h * 0.5, z);
          const cap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.062, 12, 10)), jointMat);
          cap.position.set(x, h, z);
          root.add(post, cap);
        };
        // Kaynak çıkış terminalleri (+ üst/arka, - alt/ön)
        addPost(-1.85, -0.55, redPostMat, yW);
        addPost(-1.85, 0.55, blkPostMat, yW);
        // Kaynak gövdesinden terminallere bağlantı kabloları
        const addWireSeg = (parent, a, b, radius = 0.040, mat = wireMat) => {
          const vA = new THREE.Vector3(a[0], a[1], a[2]);
          const vB = new THREE.Vector3(b[0], b[1], b[2]);
          const dir = new THREE.Vector3().subVectors(vB, vA);
          const len = dir.length();
          if (len < 1e-4) return;
          const cyl = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius, radius, len, 10)), mat);
          cyl.position.copy(vA).add(vB).multiplyScalar(0.5);
          cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
          parent.add(cyl);
        };
        const addNode = (parent, x, z, r = 0.048) => {
          const s = new THREE.Mesh(vp.track(new THREE.SphereGeometry(r, 12, 10)), jointMat);
          s.position.set(x, yW, z);
          parent.add(s);
        };
        const buildWirePath = (parent, pts, mat = wireMat) => {
          for (let i = 0; i < pts.length - 1; i++) {
            addWireSeg(parent, [pts[i][0], yW, pts[i][1]], [pts[i + 1][0], yW, pts[i + 1][1]], 0.040, mat);
            if (i > 0) addNode(parent, pts[i][0], pts[i][1], 0.042);
          }
        };

        // Güç kaynağı kutusundan + ve - klemenslere sabit köprü
        addWireSeg(root, [-2.02, yW, -0.32], [-1.85, yW, -0.55], 0.03, redPostMat);
        addWireSeg(root, [-2.02, yW, 0.32], [-1.85, yW, 0.55], 0.03, blkPostMat);

        // 3 Direnç gövdesi (her biri tel ekseni y = yW üzerinde hizalı)
        const rColors = [0xef4444, 0x10b981, 0x06b6d4];
        const rMats = rColors.map((col) => {
          const g = new THREE.Group();
          // Yalıtkan destek ayakları (masa üstüne basan)
          const footL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.045, yW - 0.04, 10)), pbrMat(vp, 'darkSteel', 0x1e293b));
          footL.position.set(-0.34, -(yW * 0.5) + 0.02, 0);
          const footR = footL.clone();
          footR.position.x = 0.34;
          const bodyMat = customMat(vp, { color: 0xede5d0, roughness: 0.48, metalness: 0.05, emissive: 0xf97316, emissiveIntensity: 0 });
          const body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.13, 0.13, 0.64, 18)), bodyMat);
          body.rotation.z = Math.PI / 2;
          const capL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.148, 0.148, 0.09, 18)), jointMat);
          capL.rotation.z = Math.PI / 2;
          capL.position.x = -0.32;
          const capR = capL.clone();
          capR.position.x = 0.32;
          const band = new THREE.Mesh(
            vp.track(new THREE.CylinderGeometry(0.136, 0.136, 0.15, 18)),
            customMat(vp, { color: col, emissive: col, emissiveIntensity: 0.28, roughness: 0.3 })
          );
          band.rotation.z = Math.PI / 2;
          g.add(footL, footR, body, capL, capR, band);
          g.userData.bodyMat = bodyMat;
          g.position.set(0, yW, 0);
          root.add(g);
          return g;
        });

        // Elektrolit cam haznesi (yalnızca FİZ.10.3.2 elektrolit modunda görünür)
        const elecCell = new THREE.Group();
        const bath = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.56, 0.24, 0.58)),
          customMat(vp, { color: 0x39bccc, transparent: true, opacity: 0.35, depthWrite: false, roughness: 0.28 }));
        bath.position.set(0.15, 0.28, -0.55);
        const tray = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.67, 0.07, 0.69)), pbrMat(vp, 'ceramic'));
        tray.position.set(0.15, 0.14, -0.55);
        elecCell.add(bath, tray);
        for (const [x, mat] of [[-0.57, redPostMat], [0.87, blkPostMat]]) {
          const electrode = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 0.45, 0.47)), mat);
          electrode.position.set(x, yW + 0.09, -0.55);
          elecCell.add(electrode);
        }
        buildWirePath(elecCell, [[-1.85, -0.55], [-0.57, -0.55]]);
        buildWirePath(elecCell, [[0.87, -0.55], [2.05, -0.55], [2.05, 0.55], [-1.85, 0.55]]);
        elecCell.visible = false;
        root.add(elecCell);

        // Topoloji kablo grupları — her bağlantı türünde tam kapalı ve dirençlere doğrudan bağlı yollar
        const paths = {
          series: [
            [[-1.85, -0.55], [2.05, -0.55], [2.05, 0.55], [-1.85, 0.55]]
          ],
          parallel: [
            [[-1.85, -0.55], [-0.95, -0.55], [-0.95, -0.82], [1.45, -0.82], [1.45, 0.82], [1.45, 1.12], [-1.85, 1.12], [-1.85, 0.55]],
            [[-1.85, -0.55], [-0.95, -0.55], [-0.95, 0.0], [1.45, 0.0], [1.45, 0.82], [1.45, 1.12], [-1.85, 1.12], [-1.85, 0.55]],
            [[-1.85, -0.55], [-0.95, -0.55], [-0.95, 0.82], [1.45, 0.82], [1.45, 1.12], [-1.85, 1.12], [-1.85, 0.55]]
          ],
          mixed: [
            [[-1.85, -0.55], [-1.52, -0.55], [-1.52, 0.0], [-0.05, 0.0], [-0.05, -0.62], [1.85, -0.62], [1.85, 0.62], [1.85, 1.02], [-1.85, 1.02], [-1.85, 0.55]],
            [[-1.85, -0.55], [-1.52, -0.55], [-1.52, 0.0], [-0.05, 0.0], [-0.05, 0.62], [1.85, 0.62], [1.85, 1.02], [-1.85, 1.02], [-1.85, 0.55]]
          ]
        };

        const wireGroups = {
          series: new THREE.Group(),
          parallel: new THREE.Group(),
          mixed: new THREE.Group()
        };

        // Seri kablo ağı (tek temiz dikdörtgen döngü)
        buildWirePath(wireGroups.series, paths.series[0]);
        if (isOhm) {
          const meter = (x, z, label, color) => {
            const enamel = customMat(vp, { color, roughness: 0.56 });
            const body = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.57, 0.35, 0.49)), enamel);
            body.position.set(x, 0.27, z);
            root.add(body);
            const display = addInstrumentDisplay(vp, root, [x, 0.605, z], 0.38, 0.29);
            display.paint(label, g => {
              g.fillStyle = '#e9fbff';
              g.font = '700 275px system-ui';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.fillText(label, 256, 199);
              g.textAlign = 'left';
              g.textBaseline = 'alphabetic';
            });
          };
          buildWirePath(root, [[-0.41, -0.55], [-0.41, -1.14], [0.63, -1.14], [0.63, -0.55]]);
          meter(0.11, -1.14, 'V', 0x286ca6);
          meter(1.00, 0.55, 'A', 0x317657);
        }

        // Paralel kablo ağı (sol dağıtım barası + 3 paralel kol + sağ toplayıcı bara + alt dönüş)
        buildWirePath(wireGroups.parallel, [[-1.85, -0.55], [-0.95, -0.55]]);
        buildWirePath(wireGroups.parallel, [[-0.95, -0.82], [-0.95, 0.82]]);
        buildWirePath(wireGroups.parallel, [[-0.95, -0.82], [1.45, -0.82]]);
        buildWirePath(wireGroups.parallel, [[-0.95, 0.0], [1.45, 0.0]]);
        buildWirePath(wireGroups.parallel, [[-0.95, 0.82], [1.45, 0.82]]);
        buildWirePath(wireGroups.parallel, [[1.45, -0.82], [1.45, 1.12], [-1.85, 1.12], [-1.85, 0.55]]);
        [[-0.95, -0.55], [-0.95, -0.82], [-0.95, 0.0], [-0.95, 0.82], [1.45, -0.82], [1.45, 0.0], [1.45, 0.82]].forEach(([nx, nz]) => addNode(wireGroups.parallel, nx, nz, 0.052));

        // Karışık kablo ağı (R1 seri + R2 || R3 paralel + alt dönüş)
        buildWirePath(wireGroups.mixed, [[-1.85, -0.55], [-1.52, -0.55], [-1.52, 0.0], [-0.05, 0.0]]);
        buildWirePath(wireGroups.mixed, [[-0.05, -0.62], [-0.05, 0.62]]);
        buildWirePath(wireGroups.mixed, [[-0.05, -0.62], [1.85, -0.62]]);
        buildWirePath(wireGroups.mixed, [[-0.05, 0.62], [1.85, 0.62]]);
        buildWirePath(wireGroups.mixed, [[1.85, -0.62], [1.85, 1.02], [-1.85, 1.02], [-1.85, 0.55]]);
        [[-0.05, 0.0], [-0.05, -0.62], [-0.05, 0.62], [1.85, -0.62], [1.85, 0.62]].forEach(([nx, nz]) => addNode(wireGroups.mixed, nx, nz, 0.052));

        root.add(wireGroups.series, wireGroups.parallel, wireGroups.mixed);

        // Yük taşıyıcı küreleri (18 adet — paralel ve karışık kollara dengeli dağılır, daima tel ekseni üstünde)
        const carriers = Array.from({ length: 18 }, (_, idx) => {
          const sp = new THREE.Mesh(
            vp.track(new THREE.SphereGeometry(0.061, 10, 8)),
            pbrMat(vp, 'glow', idx % 2 === 0 ? 0x38bdf8 : 0xfef08a)
          );
          root.add(sp);
          return sp;
        });

        // Çoklu doğru boyunca [0,1] parametresinden kesin tel noktası örnekleme
        const samplePath = (pts, u) => {
          let total = 0;
          const segs = [];
          for (let i = 0; i < pts.length - 1; i++) {
            const dx = pts[i + 1][0] - pts[i][0];
            const dz = pts[i + 1][1] - pts[i][1];
            const len = Math.hypot(dx, dz);
            segs.push(len);
            total += len;
          }
          let d = (((u % 1) + 1) % 1) * total;
          for (let i = 0; i < segs.length; i++) {
            if (d <= segs[i] || i === segs.length - 1) {
              const frac = segs[i] > 1e-6 ? clamp(d / segs[i], 0, 1) : 0;
              return [
                lerp(pts[i][0], pts[i + 1][0], frac),
                lerp(pts[i][1], pts[i + 1][1], frac)
              ];
            }
            d -= segs[i];
          }
          return pts[0];
        };

        const kirchhoffPaths = {
          parallel: {
            trunks: [
              [[-1.85, -0.55], [-0.95, -0.55]],
              [[1.45, 0.0], [1.45, 1.12], [-1.85, 1.12], [-1.85, 0.55]]
            ],
            branches: [
              [[-0.95, -0.55], [-0.95, -0.82], [1.45, -0.82], [1.45, 0.0]],
              [[-0.95, 0.0], [1.45, 0.0]],
              [[-0.95, -0.55], [-0.95, 0.82], [1.45, 0.82], [1.45, 0.0]]
            ]
          },
          mixed: {
            trunks: [
              [[-1.85, -0.55], [-1.52, -0.55], [-1.52, 0.0], [-0.05, 0.0]],
              [[1.85, 0.0], [1.85, 1.02], [-1.85, 1.02], [-1.85, 0.55]]
            ],
            branches: [
              [[-0.05, 0.0], [-0.05, -0.62], [1.85, -0.62], [1.85, 0.0]],
              [[-0.05, 0.0], [-0.05, 0.62], [1.85, 0.62], [1.85, 0.0]]
            ]
          }
        };

        const circuitLight = new THREE.PointLight(0xfbbf24, 0.55, 4.5);
        circuitLight.position.set(0, 2.0, 1.1);
        root.add(circuitLight);
        return { root, rMats, carriers, wireGroups, paths, kirchhoffPaths, samplePath, elecCell, yW, readout };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.rMats) return;
        const t = Number(st.t || 0);
        const conn = code === 'FİZ.10.3.4' ? (st.conn || 'mixed') : 'series';
        const showsChargeCarriers = isConductivity;
        const isElec = showsChargeCarriers && st.medium === 'electrolyte';
        const yW = ctx.yW || 0.30;

        ctx.wireGroups.series.visible = conn === 'series' && !isElec;
        ctx.wireGroups.parallel.visible = conn === 'parallel';
        ctx.wireGroups.mixed.visible = conn === 'mixed';
        if (ctx.elecCell) ctx.elecCell.visible = isElec;

        // Dirençleri aktif topolojideki kendi kablo eksenine birebir oturt
        ctx.rMats.forEach((m, i) => {
          if (code !== 'FİZ.10.3.4') {
            m.visible = i === 0 && !isElec;
            m.position.set(0.10, yW, -0.55);
          } else {
            m.visible = true;
            if (conn === 'parallel') {
              const zPos = [-0.82, 0.0, 0.82][i];
              m.position.set(0.25, yW, zPos);
            } else if (conn === 'mixed') {
              if (i === 0) m.position.set(-0.78, yW, 0.0);
              else if (i === 1) m.position.set(0.90, yW, -0.62);
              else m.position.set(0.90, yW, 0.62);
            } else {
              m.position.set(-0.85 + i * 0.98, yW, -0.55);
            }
          }
        });

        // Eşdeğer dirence göre gerçekçi sürüklenme hızı
        const V = Number(st.V || 12);
        const network = code === 'FİZ.10.3.4';
        const R1 = Math.max(1, Number(network ? st.R1 : st.R));
        const R2 = network ? st.R2 : R1;
        const R3 = network ? st.R3 : R1;
        let Req = R1;
        if (code === 'FİZ.10.3.4') {
          if (conn === 'series') Req = R1 + R2 + R3;
          else if (conn === 'parallel') Req = 1 / (1 / R1 + 1 / R2 + 1 / R3);
          else Req = R1 + (R2 * R3) / (R2 + R3);
        }
        const I = V / Math.max(0.5, Req);
        const branchCurrents = code === 'FİZ.10.3.4'
          ? (conn === 'parallel'
            ? [V / R1, V / R2, V / R3]
            : conn === 'mixed'
              ? [I, I * (R3 / (R2 + R3)), I * (R2 / (R2 + R3))]
              : [I, I, I])
          : [I, I, I];
        const resistors = [R1, R2, R3];
        ctx.rMats.forEach((m, i) => {
          const mat = m?.userData?.bodyMat;
          if (!mat) return;
          const pJoule = branchCurrents[i] * branchCurrents[i] * resistors[i];
          mat.emissiveIntensity = m.visible ? clamp(pJoule / (pJoule + 24), 0, 1) * 0.72 : 0;
        });

        const activePaths = ctx.paths[conn] || ctx.paths.series;
        const kTopology = code === 'FİZ.10.3.4' ? ctx.kirchhoffPaths?.[conn] : null;
        const designation = isElec ? 'Tuzlu su' : isConductivity ? 'Bakır iletken' : isOhm ? 'Ohm devresi' :
          ({ series: 'Seri', parallel: 'Paralel', mixed: 'Karışık' })[conn];
        ctx.readout.paint(`${designation}/${V}/${I}`, g => {
          g.fillStyle = '#e8f7ff';
          g.font = '650 31px system-ui';
          g.fillText(designation, 19, 39);
          g.fillStyle = '#93e5db';
          g.font = '600 29px system-ui';
          g.fillText(`${fmt(V, 1)} V   ·   ${fmt(I, 2)} A`, 19, 75);
        });

        const dir = showsChargeCarriers ? -1 : 1;
        const trunkCount = kTopology ? Math.min(6, Math.floor(ctx.carriers.length / 3)) : 0;
        ctx.carriers.forEach((c, idx) => {
          if (isElec) {
            const cation = idx % 2 === 0;
            const travel = (t * clamp(I * 0.18, 0.1, 1.35) + Math.floor(idx / 2) / 9) % 1;
            c.position.set(-0.48 + 1.25 * (cation ? travel : 1 - travel), 0.41, -0.55 + (idx % 6 - 2.5) * 0.064);
            const color = cation ? 0xf07170 : 0x55c7ff;
            c.material.color.setHex(color);
            c.material.emissive.setHex(color);
            return;
          }
          if (kTopology) {
            let pathPts;
            let segCurrent;
            let slot;
            let countInSeg;
            let hex;
            if (idx < trunkCount) {
              const tIdx = idx % kTopology.trunks.length;
              pathPts = kTopology.trunks[tIdx];
              segCurrent = I;
              slot = Math.floor(idx / kTopology.trunks.length);
              countInSeg = Math.max(1, Math.ceil(trunkCount / kTopology.trunks.length));
              hex = 0x38bdf8;
            } else {
              const bGlobal = idx - trunkCount;
              const bLen = kTopology.branches.length;
              const bIdx = bGlobal % bLen;
              pathPts = kTopology.branches[bIdx];
              segCurrent = conn === 'parallel' ? branchCurrents[bIdx] : branchCurrents[bIdx + 1];
              slot = Math.floor(bGlobal / bLen);
              countInSeg = Math.max(1, Math.ceil((ctx.carriers.length - trunkCount) / bLen));
              hex = bIdx === 0 ? 0x34d399 : (bIdx === 1 ? 0x22d3ee : 0xa78bfa);
            }
            const spd = clamp(segCurrent * 0.14, 0.08, 1.05);
            const u = ((t * spd * dir + slot / countInSeg) % 1 + 1) % 1;
            const [x, z] = ctx.samplePath(pathPts, u);
            c.position.set(x, yW, z);
            c.material.color.setHex(hex);
            if (c.material.emissive) c.material.emissive.setHex(hex);
            return;
          }
          const branchIdx = idx % activePaths.length;
          const slotInBranch = Math.floor(idx / activePaths.length);
          const countInBranch = Math.ceil(ctx.carriers.length / activePaths.length);
          const spd = clamp(I * 0.09, 0.08, 0.85);
          const u = ((t * spd * dir + slotInBranch / countInBranch) % 1 + 1) % 1;
          const [x, z] = ctx.samplePath(activePaths[branchIdx], u);
          c.position.set(x, yW, z);
          const hex = 0x38bdf8;
          c.material.color.setHex(hex);
          if (c.material.emissive) c.material.emissive.setHex(hex);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.4.3 / 10.4.4 / 10.4.5: Dalgalar, Yay Atması & Su Kırılması ──
  if (code === 'FİZ.10.4.3' || code === 'FİZ.10.4.4' || code === 'FİZ.10.4.5') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        if (code === 'FİZ.10.4.5') vp.setCamera([0, 5.5, 4.3], [0, 0.45, 0]);
        else vp.setCamera([0, 3.8, 5.6], [0, 0.6, 0]);
        addBench(vp, 6.8, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        if (code === 'FİZ.10.4.5') {
          const ironMat = pbrMat(vp, 'castIron');
          const darkMat = pbrMat(vp, 'darkSteel');
          const steelMat = pbrMat(vp, 'steel');
          const brassMat = pbrMat(vp, 'brass');
          const glassMat = pbrMat(vp, 'glass');

          // Grounded cast-iron ripple tank tray + corner brass leveling feet
          addContactAO(vp, root, 0, 0.004, 0, 5.75, 2.74);
          const tankBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.42, 0.085, 2.60)), ironMat);
          tankBase.position.y = 0.068;
          tankBase.castShadow = true;
          tankBase.receiveShadow = true;
          const bedMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x0b1f33, roughness: 0.65, metalness: 0.15 }));
          const tankBed = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.12, 0.02, 2.30)), bedMat);
          tankBed.position.y = 0.115;
          tankBed.receiveShadow = true;
          const interfaceLine = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.028, 0.012, 2.30)), brassMat);
          interfaceLine.position.set(0, 0.128, 0);
          const frontRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.10, 0.014, 0.095)), pbrMat(vp, 'ruler'));
          frontRuler.position.set(0, 0.116, 1.255);
          root.add(tankBase, tankBed, interfaceLine, frontRuler);

          // 4 individual clear glass walls + framed corner posts, brass finial nuts & rim rails
          const wallFBGeo = vp.track(new THREE.BoxGeometry(5.18, 0.58, 0.045));
          const wallLRGeo = vp.track(new THREE.BoxGeometry(0.045, 0.58, 2.38));
          const wallF = new THREE.Mesh(wallFBGeo, glassMat); wallF.position.set(0, 0.40, 1.19);
          const wallB = new THREE.Mesh(wallFBGeo, glassMat); wallB.position.set(0, 0.40, -1.19);
          const wallL = new THREE.Mesh(wallLRGeo, glassMat); wallL.position.set(-2.59, 0.40, 0);
          const wallR = new THREE.Mesh(wallLRGeo, glassMat); wallR.position.set(2.59, 0.40, 0);
          const postGeo = vp.track(new THREE.BoxGeometry(0.095, 0.64, 0.095));
          const nutGeo = vp.track(new THREE.CylinderGeometry(0.036, 0.036, 0.035, 6));
          const footGeo = vp.track(new THREE.CylinderGeometry(0.08, 0.095, 0.026, 16));
          for (const sx of [-2.61, 2.61]) {
            for (const sz of [-1.21, 1.21]) {
              const post = new THREE.Mesh(postGeo, darkMat);
              post.position.set(sx, 0.41, sz);
              post.castShadow = true;
              post.receiveShadow = true;
              const nut = new THREE.Mesh(nutGeo, brassMat);
              nut.position.set(sx, 0.745, sz);
              const foot = new THREE.Mesh(footGeo, brassMat);
              foot.position.set(sx * 0.94, 0.013, sz * 0.92);
              root.add(post, nut, foot);
            }
          }
          const rimFBGeo = vp.track(new THREE.BoxGeometry(5.28, 0.036, 0.072));
          const rimLRGeo = vp.track(new THREE.BoxGeometry(0.072, 0.036, 2.48));
          for (const ry of [0.125, 0.705]) {
            const rF = new THREE.Mesh(rimFBGeo, steelMat); rF.position.set(0, ry, 1.20);
            const rB = new THREE.Mesh(rimFBGeo, steelMat); rB.position.set(0, ry, -1.20);
            const rL = new THREE.Mesh(rimLRGeo, steelMat); rL.position.set(-2.60, ry, 0);
            const rR = new THREE.Mesh(rimLRGeo, steelMat); rR.position.set(2.60, ry, 0);
            rF.castShadow = true; rB.castShadow = true;
            root.add(rF, rB, rL, rR);
          }
          // Side wave-damping foam bead strip on far right edge
          const dampBeach = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.11, 0.34, 2.26)), darkMat);
          dampBeach.position.set(2.51, 0.29, 0);
          root.add(wallF, wallB, wallL, wallR, dampBeach);

          // Overhead rear stroboscope gooseneck masts framing tank without obstructing view
          for (const sx of [-1.45, 1.45]) {
            const mast = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.026, 0.032, 0.88, 12)), steelMat);
            mast.position.set(sx, 1.14, -1.22);
            mast.castShadow = true;
            const clampBlk = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.11, 0.11, 0.11)), darkMat);
            clampBlk.position.set(sx, 0.73, -1.22);
            const arm = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 10)), brassMat);
            arm.rotation.x = Math.PI / 2;
            arm.position.set(sx, 1.56, -0.98);
            const hood = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.105, 0.12, 16)), darkMat);
            hood.position.set(sx, 1.50, -0.74);
            const bulb = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.072, 0.072, 0.02, 16)), pbrMat(vp, 'glow', 0xfef3c7));
            bulb.position.set(sx, 1.435, -0.74);
            root.add(mast, clampBlk, arm, hood, bulb);
          }
          const tankLight = new THREE.PointLight(0xfef3c7, 0.75, 5.2);
          tankLight.position.set(0, 1.45, -0.55);
          root.add(tankLight);

          // Adjustable shallow-depth refraction glass/slate plate + highlight step edge
          const shallowStep = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.5, 1, 2.28)), pbrMat(vp, 'steel', 0x64748b));
          shallowStep.position.set(1.25, 0.20, 0);
          shallowStep.receiveShadow = true;
          const stepEdge = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.04, 0.025, 2.28)), brassMat);
          stepEdge.position.set(0.02, 0.28, 0);
          for (const pz of [-0.95, 0.95]) {
            const stepPin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 10)), brassMat);
            stepPin.position.set(0.02, 0.30, pz);
            const rimClamp = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.06, 0.10)), brassMat);
            rimClamp.position.set(0, 0.72, pz * 1.26);
            root.add(stepPin, rimClamp);
          }

          // Reflective baffle assembly with top brass locking clamp handles
          const barrier = new THREE.Group();
          const barrierPlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.075, 0.63, 2.25)), steelMat);
          barrierPlate.castShadow = true;
          barrierPlate.receiveShadow = true;
          const barrierCap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.115, 0.045, 2.46)), darkMat);
          barrierCap.position.y = 0.325;
          const knobGeo = vp.track(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 16));
          for (const sz of [-1.14, 1.14]) {
            const knob = new THREE.Mesh(knobGeo, brassMat);
            knob.position.set(0, 0.375, sz);
            barrier.add(knob);
          }
          barrier.add(barrierPlate, barrierCap);
          barrier.position.y = 0.39;

          // Machined brass wave dipper bar with dual top vibrator motor pods
          const paddleBar = new THREE.Group();
          const paddleBlade = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 0.14, 1.38)), brassMat);
          paddleBlade.castShadow = true;
          const paddleSpine = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.13, 0.045, 1.46)), darkMat);
          paddleSpine.position.y = 0.088;
          const motorGeo = vp.track(new THREE.CylinderGeometry(0.068, 0.068, 0.16, 16));
          const rotorGeo = vp.track(new THREE.CylinderGeometry(0.056, 0.056, 0.028, 12));
          const rotors = [];
          for (const sz of [-0.46, 0.46]) {
            const stalk = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 10)), steelMat);
            stalk.position.set(0, 0.15, sz);
            const motor = new THREE.Mesh(motorGeo, darkMat);
            motor.rotation.z = Math.PI / 2;
            motor.position.set(0, 0.24, sz);
            motor.castShadow = true;
            const rotor = new THREE.Mesh(rotorGeo, brassMat);
            rotor.rotation.z = Math.PI / 2;
            rotor.position.set(0.095, 0.24, sz);
            paddleBar.add(stalk, motor, rotor);
            rotors.push(rotor);
          }
          const pLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.024, 10, 10)), pbrMat(vp, 'glow', 0xf59e0b));
          pLed.position.set(0, 0.13, 0);
          paddleBar.add(paddleBlade, paddleSpine, pLed);
          paddleBar.position.set(-2.15, 0.53, 0);

          const geo = vp.track(new THREE.PlaneGeometry(5.0, 2.2, 150, 60));
          geo.rotateX(-Math.PI / 2);
          geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
          const wave = new THREE.Mesh(geo, vp.track(new THREE.MeshBasicMaterial({
            vertexColors: true, toneMapped: false, transparent: true, opacity: 0.94, side: THREE.DoubleSide
          })));
          const colors = [0x093c68, 0x08777b, 0xd1fcff].map(hex => new THREE.Color(hex));
          wave.position.y = 0.51;
          root.add(shallowStep, stepEdge, barrier, paddleBar, wave);
          return { root, geo, shallowStep, stepEdge, barrier, paddleBar, rotors, colors };
        }

        const beadGeo = vp.track(new THREE.SphereGeometry(0.058, 12, 10));
        const makeBeads = (count, color, trackCenter = false) => {
          const material = pbrMat(vp, 'glow', color);
          const tracked = trackCenter ? pbrMat(vp, 'glow', 0xef4444) : material;
          return Array.from({ length: count }, (_, i) => {
            const bead = new THREE.Mesh(beadGeo, i === Math.floor(count / 2) ? tracked : material);
            root.add(bead);
            return bead;
          });
        };
        if (code === 'FİZ.10.4.4') {
          const end = makeWaveRig(vp, root, 0, 0.80, true, 0x22d3ee);
          const freeGuide = new THREE.Group();
          const guideFoot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.32, 0.05, 0.32)), pbrMat(vp, 'darkSteel'));
          guideFoot.position.set(0, 0.155, 0);
          const guideRod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 2.02, 14)), pbrMat(vp, 'steel'));
          guideRod.position.set(0, 1.14, 0);
          const guideCap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.042, 12, 10)), pbrMat(vp, 'brass'));
          guideCap.position.set(0, 2.16, 0);
          freeGuide.add(guideFoot, guideRod, guideCap);
          freeGuide.visible = false;
          root.add(freeGuide);

          const freeRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.088, 0.022, 10, 20)), pbrMat(vp, 'brass'));
          freeRing.rotation.x = Math.PI / 2;
          freeRing.visible = false;
          root.add(freeRing);

          const leftBeads = makeBeads(31, 0x22d3ee);
          const rightBeads = makeBeads(30, 0xfb923c);
          const leftLinks = makeWaveLinks(vp, root, leftBeads.length, 0x16798f);
          const rightLinks = makeWaveLinks(vp, root, rightBeads.length, 0xa14b23);
          const junctionLink = makeWaveLinks(vp, root, 2, 0xa14b23);
          const waveLight = new THREE.PointLight(0x38bdf8, 0.55, 4.5);
          waveLight.position.set(0, 2.0, 1.1);
          root.add(waveLight);
          return { root, end, freeGuide, freeRing, leftBeads, rightBeads, leftLinks, rightLinks, junctionLink };
        }
        makeWaveRig(vp, root, -0.55, 0.84, false, 0x22d3ee);
        makeWaveRig(vp, root, 0.62, 0.67, false, 0x34d399);
        const transverse = makeBeads(31, 0x22d3ee, true);
        const longitudinal = makeBeads(37, 0x34d399, true);
        const mediumRig = new THREE.Group();
        vp.simRoot.add(mediumRig);
        const mediumColors = [0x37c6df, 0xf1ba4f];
        const channels = mediumColors.map((hex, i) => {
          const z = i === 0 ? -0.50 : 0.50;
          const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.9, 0.07, 0.50)), pbrMat(vp, 'darkSteel'));
          base.position.set(0, 0.08, z);
          const source = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.38, 0.52, 0.52)), pbrMat(vp, 'steel'));
          source.position.set(-2.20, 0.36, z);
          const receiver = source.clone();
          receiver.position.x = 2.20;
          const light = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.105, 12, 10)),
            vp.track(new THREE.MeshBasicMaterial({ color: hex, toneMapped: false })));
          light.position.set(0, 0.43, z);
          mediumRig.add(base, source, receiver, light);
          return { light };
        });
        const status = addInstrumentDisplay(vp, mediumRig, [0, 1.68, -0.56], 3.6, 0.91);
        const surfaceRig = new THREE.Group();
        vp.simRoot.add(surfaceRig);
        const surfaceScale = 0.48;
        const surfaceLevel = 0.92;
        const surfaceZoom = 2;
        const surfaceGeo = vp.track(new THREE.PlaneGeometry(4.80, 1.76, 96, 8));
        surfaceGeo.rotateX(-Math.PI / 2);
        const surface = new THREE.Mesh(surfaceGeo, vp.track(new THREE.MeshStandardMaterial({
          color: 0x35a9c0, roughness: 0.32, transparent: true, opacity: 0.73, side: THREE.DoubleSide
        })));
        surface.position.y = surfaceLevel;
        const tankBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.38, 0.10, 2.18)), pbrMat(vp, 'darkSteel'));
        tankBase.position.y = 0.06;
        const frontRails = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.24, 0.07, 0.09)), pbrMat(vp, 'steel'));
        frontRails.position.set(0, 0.30, 1.02);
        const backRail = frontRails.clone();
        backRail.position.z = -1.02;
        const tracked = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.067, 16, 12)),
          vp.track(new THREE.MeshBasicMaterial({ color: 0xfbb454, toneMapped: false })));
        const radius = SURFACE_AMPLITUDE * surfaceScale * surfaceZoom;
        const orbitPts = Array.from({ length: 48 }, (_, i) => {
          const theta = 2 * Math.PI * i / 48;
          return new THREE.Vector3(radius * Math.cos(theta), radius * Math.sin(theta), 0);
        });
        const orbit = new THREE.LineLoop(vp.track(new THREE.BufferGeometry().setFromPoints(orbitPts)),
          vp.track(new THREE.LineBasicMaterial({ color: 0xf8d693, transparent: true, opacity: 0.82, depthTest: false })));
        orbit.position.set(0, surfaceLevel, 0.91);
        orbit.renderOrder = 2;
        tracked.renderOrder = 3;
        const surfaceStatus = addInstrumentDisplay(vp, surfaceRig, [0, 1.69, -0.61], 3.24, 0.71);
        surfaceStatus.paint('waterSurface', g => {
          g.fillStyle = '#f1fbff';
          g.font = '650 34px system-ui';
          g.fillText('Derin su yüzeyi', 22, 46);
          g.fillStyle = '#afe5ed';
          g.font = '500 28px system-ui';
          g.fillText('Yatay ve düşey titreşim', 22, 91);
        });
        surfaceRig.add(tankBase, frontRails, backRail, surface, orbit, tracked);
        surfaceRig.visible = false;
        const waveLight = new THREE.PointLight(0x38bdf8, 0.55, 4.5);
        waveLight.position.set(0, 2.0, 1.1);
        root.add(waveLight);
        return {
          mediumRig, channels, status,
          surfaceRig, surfaceGeo, surfaceLevel, surfaceScale, surfaceZoom, tracked,
          surfaceXs: Float32Array.from(surfaceGeo.attributes.position.array.filter((_, i) => i % 3 === 0)),
          root,
          transverse,
          longitudinal,
          transverseLinks: makeWaveLinks(vp, root, transverse.length, 0x146781)
        };
      },
      update3D(vp, ctx, st) {
        if (ctx?.mediumRig) {
          const showMedium = st.medium === 'air' || st.medium === 'vacuum';
          const showSurface = st.medium === 'waterSurface';
          ctx.root.visible = !showMedium && !showSurface;
          ctx.mediumRig.visible = showMedium;
          ctx.surfaceRig.visible = showSurface;
          if (showSurface) {
            const pos = ctx.surfaceGeo.attributes.position;
            const scale = ctx.surfaceScale;
            const zoom = ctx.surfaceZoom;
            for (let i = 0; i < pos.count; i++) {
              const x = ctx.surfaceXs[i];
              const { dx, dy } = surfaceWaveParticle(x / scale, st.simT);
              pos.setX(i, x + dx * scale * zoom);
              pos.setY(i, dy * scale * zoom);
            }
            pos.needsUpdate = true;
            ctx.surfaceGeo.computeVertexNormals();
            const { dx, dy } = surfaceWaveParticle(0, st.simT);
            ctx.tracked.position.set(dx * scale * zoom, ctx.surfaceLevel + dy * scale * zoom, 0.91);
            return;
          }
          if (showMedium) {
            const vacuum = st.medium === 'vacuum';
            ctx.channels.forEach(({ light }, i) => {
              light.visible = !vacuum || i === 1;
              light.position.x = -1.95 + ((st.simT * 0.75) % 1) * 3.9;
            });
            ctx.status.paint(st.medium, g => {
              g.font = '650 35px system-ui';
              g.fillStyle = '#f1fbff';
              g.fillText(vacuum ? 'Vakum' : 'Hava', 22, 46);
              g.font = '500 28px system-ui';
              g.fillStyle = '#a8e1ee';
              g.fillText(vacuum ? 'Ses yayılmaz · Işık yayılır' : 'Ses ve ışık yayılır', 22, 92, 460);
            });
            return;
          }
        }
        if (code === 'FİZ.10.4.5' && ctx?.geo) {
          const { position: pos, color } = ctx.geo.attributes;
          const [deep, shallow, crest] = ctx.colors;
          const hasBarrier = st.scenario === 'reflection';
          const key = [st.scenario, st.f, st.h1, st.h2, st.theta1].join('|');
          if (ctx.waterKey !== key) {
            ctx.waterKey = key;
            const { lam1, lam2, th1: theta, isTIR, radR } = waterWaveRefraction(st);
            const physicalK1 = 2 * Math.PI / lam1;
            const physicalK2 = 2 * Math.PI / lam2;
            // The 2D tank spans 19.2 drawing units at 2.4 units per metre.
            const visualScale = (19.2 / 2.4) / 5;
            const k1 = physicalK1 * visualScale;
            const k2 = physicalK2 * visualScale;
            const lateral = k1 * Math.sin(theta);
            const t1 = clamp((st.h1 - 0.05) / 0.45, 0, 1);
            const t2 = hasBarrier ? t1 : clamp((st.h2 - 0.05) / 0.45, 0, 1);
            ctx.surface = {
              incidentX: k1 * Math.cos(theta), lateral,
              transmittedX: isTIR ? 0 : k2 * Math.cos(radR),
              decay: isTIR ? Math.sqrt(Math.max(0, lateral ** 2 - k2 ** 2)) : 0,
              reflected: hasBarrier || isTIR,
              theta,
              base1: { r: lerp(shallow.r, deep.r, t1), g: lerp(shallow.g, deep.g, t1), b: lerp(shallow.b, deep.b, t1) },
              base2: { r: lerp(shallow.r, deep.r, t2), g: lerp(shallow.g, deep.g, t2), b: lerp(shallow.b, deep.b, t2) }
            };
            const height = 0.28 * Math.abs(st.h1 - st.h2) / Math.max(st.h1, st.h2);
            ctx.barrier.visible = hasBarrier;
            ctx.shallowStep.visible = !hasBarrier && height > 0.001;
            ctx.shallowStep.scale.y = Math.max(0.001, height);
            ctx.shallowStep.position.set(st.h1 > st.h2 ? 1.25 : -1.25, 0.12 + height / 2, 0);
            if (ctx.stepEdge) {
              ctx.stepEdge.visible = ctx.shallowStep.visible;
              ctx.stepEdge.position.set(st.h1 > st.h2 ? 0.02 : -0.02, 0.12 + height, 0);
            }
          }
          const { incidentX, lateral, transmittedX, decay, reflected, theta, base1, base2 } = ctx.surface;
          // Match the crest lines in the top-down pane at the interface.
          const phase = 2 * Math.PI * (st.phase % 1);
          if (ctx.paddleBar) {
            ctx.paddleBar.rotation.y = -theta;
            ctx.paddleBar.position.set(-2.15 + 0.4 * Math.sin(theta), 0.53 + 0.03 * Math.cos(phase), -0.42 * Math.sin(theta));
          }
          if (ctx.rotors) {
            for (const r of ctx.rotors) r.rotation.x = phase;
          }
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const alongEdge = lateral * pos.getZ(i) - phase;
            let y;
            if (x < 0) {
              y = 0.055 * Math.cos(incidentX * x + alongEdge);
              if (reflected) y += 0.055 * Math.cos(-incidentX * x + alongEdge);
            } else if (hasBarrier) {
              y = 0;
            } else {
              y = reflected
                ? 0.11 * Math.exp(-decay * x) * Math.cos(alongEdge)
                : 0.055 * Math.cos(transmittedX * x + alongEdge);
            }
            pos.setY(i, y);
            const base = x < 0 ? base1 : base2;
            const span = (x < 0 && reflected) ? 0.22 : 0.12;
            const light = clamp(0.025 + 0.92 * (0.5 + y / span) ** 3, 0, 0.95);
            color.setXYZ(i, lerp(base.r, crest.r, light), lerp(base.g, crest.g, light), lerp(base.b, crest.b, light));
          }
          pos.needsUpdate = true;
          color.needsUpdate = true;
          return;
        }
        if (code === 'FİZ.10.4.4' && ctx?.leftBeads) {
          const { xBnd, isJunction, evalY } = stringPulse(st);
          const scale = 3 / 9.4;
          const isFree = st.scenario === 'free';
          const endX = xBnd * scale;
          ctx.end.position.x = isJunction ? 3.05 : endX;
          ctx.end.visible = !isFree;
          const bedHeight = 0.80;
          if (ctx.freeGuide) {
            ctx.freeGuide.visible = isFree;
            ctx.freeGuide.position.x = endX;
          }
          if (ctx.freeRing) {
            ctx.freeRing.visible = isFree;
            ctx.freeRing.position.set(endX, bedHeight + 0.30 * evalY(xBnd), 0);
          }
          const arrange = (beads, from, to, visible) => {
            beads.forEach((bead, index) => {
              const x = lerp(from, to, index / (beads.length - 1));
              bead.position.set(x * scale, bedHeight + 0.30 * evalY(x), 0);
              bead.visible = visible;
            });
          };
          arrange(ctx.leftBeads, -9.4, xBnd, true);
          arrange(ctx.rightBeads, xBnd + 9.4 / ctx.rightBeads.length, 9.4, isJunction);
          fitWaveLinks(vp.THREE, ctx.leftLinks, ctx.leftBeads);
          fitWaveLinks(vp.THREE, ctx.rightLinks, ctx.rightBeads, isJunction);
          fitWaveLinks(vp.THREE, ctx.junctionLink, [ctx.leftBeads.at(-1), ctx.rightBeads[0]], isJunction);
          return;
        }
        if (!ctx?.transverse) return;
        const { k, phase, longitudinalAmplitude } = particleWaveKinematics({v:st.v, f:st.f, A:st.A, simT:st.simT});
        const scale = 3 / 9.4;
        const oscillation = (x) => Math.sin(k * x - phase);
        ctx.transverse.forEach((bead, i, beads) => {
          const x = lerp(-9, 9.4, i / (beads.length - 1));
          bead.position.set(x * scale, 0.84 + 1.35 * st.A * oscillation(x) * scale, -0.55);
        });
        ctx.longitudinal.forEach((bead, i, beads) => {
          const x = lerp(-9, 9.4, i / (beads.length - 1));
          bead.position.set((x + longitudinalAmplitude * oscillation(x)) * scale, 0.67, 0.62);
        });
        fitWaveLinks(vp.THREE, ctx.transverseLinks, ctx.transverse);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.4.6: Bina Rezonansı ve Taban İzolatörü (3 Farklı Yükseklikte Bina + Sarsma Tablası) ──
  if (code === 'FİZ.10.4.6') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.2, 3.4, 6.2], [0, 1.3, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const shakeTable = new THREE.Group();
        const motorBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.42, 0.95)), pbrMat(vp, 'castIron'));
        motorBase.position.set(-3.15, 0.21, 0);
        [-0.24, 0, 0.24].forEach((fx) => {
          const mFin = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.05, 0.46, 0.98)), pbrMat(vp, 'steel'));
          mFin.position.set(-3.15 + fx, 0.21, 0);
          root.add(mFin);
        });
        const motorFlange = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 18)), pbrMat(vp, 'brass'));
        motorFlange.rotation.x = Math.PI / 2;
        motorFlange.position.set(-3.15, 0.26, 0.46);
        addContactAO(vp, root, -3.15, 0.004, 0, 1.25, 1.25);
        const camWheel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 24)), pbrMat(vp, 'brass'));
        camWheel.rotation.x = Math.PI / 2;
        camWheel.position.set(-3.15, 0.26, 0.52);
        const pushRod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.040, 0.040, 1, 12)), pbrMat(vp, 'steel'));
        const jointGeometry = vp.track(new THREE.SphereGeometry(0.068, 14, 12));
        const jointMaterial = pbrMat(vp, 'brass');
        const pin = new THREE.Mesh(jointGeometry, jointMaterial);
        const fork = new THREE.Mesh(jointGeometry, jointMaterial);
        const plate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.2, 0.16, 1.9)), pbrMat(vp, 'darkSteel'));
        plate.position.y = 0.12;
        plate.castShadow = true;
        plate.receiveShadow = true;
        const pillowGeo = vp.track(new THREE.BoxGeometry(0.24, 0.09, 0.18));
        [[-2.1, -0.65], [2.1, -0.65], [-2.1, 0.65], [2.1, 0.65]].forEach(([px, pz]) => {
          const pb = new THREE.Mesh(pillowGeo, pbrMat(vp, 'brass'));
          pb.position.set(px, 0.055, pz);
          shakeTable.add(pb);
        });
        const plateRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.0, 0.02, 0.12)), pbrMat(vp, 'ruler'));
        plateRail.position.set(0, 0.21, 0.82);
        const guideGeometry = vp.track(new THREE.BoxGeometry(5.55, 0.050, 0.13));
        for (const z of [-0.65, 0.65]) {
          const guide = new THREE.Mesh(guideGeometry, pbrMat(vp, 'steel'));
          guide.position.set(0, 0.025, z);
          root.add(guide);
        }
        addContactAO(vp, shakeTable, 0, 0.004, 0, 5.5, 2.1);
        shakeTable.add(plate, plateRail);

        const buildings = [
          { x: -1.65, h: 0.95, col: 0x38bdf8, f0: 3.2 },
          { x: 0, h: 1.75, col: 0x10b981, f0: 1.8 },
          { x: 1.65, h: 2.55, col: 0xf59e0b, f0: 0.95 }
        ].map((b) => {
          const bGrp = addResonanceBuilding(vp, shakeTable, b.x, 0.22, 0, b.h, 0.78, 0.78, b.col);
          const roofFinial = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.045, 0.22, 10)), pbrMat(vp, 'brass'));
          roofFinial.position.set(0, b.h + 0.11, 0);
          bGrp.add(roofFinial);
          const springMounts = [-0.24, 0.24].flatMap(x => [-0.23, 0.23].map(z => {
            const spring = makeHelixSpring(vp, 4, 0.095, 0.018, 0x218c73);
            spring.position.set(b.x + x, 0.29, z);
            shakeTable.add(spring);
            return { spring, x, z };
          }));
          return { bGrp, f0: b.f0, height: b.h, x: b.x, springMounts };
        });
        const tableLight = new THREE.PointLight(0x38bdf8, 0.55, 3.4);
        tableLight.position.set(0, 2.8, 1.1);

        root.add(motorBase, motorFlange, camWheel, pin, fork, pushRod, shakeTable, tableLight);
        return { root, shakeTable, camWheel, pin, fork, pushRod, buildings };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.shakeTable) return;
        const omega = 2 * Math.PI * st.fGround;
        const phase = omega * st.simT;
        const isolated = Number(st.isolator) === 1;
        const groundOffset = 1.1 * st.A0 * Math.sin(phase);
        ctx.shakeTable.position.x = groundOffset;
        ctx.camWheel.rotation.y = phase;
        const pinX = -3.15 + 0.22 * Math.sin(phase);
        const pinY = 0.26 + 0.22 * Math.cos(phase);
        ctx.pin.position.set(pinX, pinY, 0.61);
        ctx.fork.position.set(-2.56 + groundOffset, 0.13, 0.61);
        orientCylinderSegment(vp.THREE, ctx.pushRod, pinX, pinY, 0.61, ctx.fork.position.x, 0.13, 0.61);
        ctx.buildings.forEach(building => {
          const lag = isolated ? -groundOffset * 0.45 : 0;
          building.bGrp.position.set(building.x + lag, isolated ? 0.40 : 0.21, 0);
          for (const {spring, x, z} of building.springMounts) {
            spring.visible = isolated;
            if (isolated) orientCylinderSegment(vp.THREE, spring, building.x + x, 0.20, z, building.x + x + lag, 0.40, z);
          }
          const response = baseExcitationResponse(st.A0, st.fGround, building.f0, isolated);
          const topDisplacement = Math.min(0.775, response.amplitude) * Math.sin(phase - response.phase);
          building.bGrp.rotation.z = -Math.asin(clamp(topDisplacement / building.height, -0.85, 0.85));
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.10.4.7: Deprem Dalgaları ve Sismograf ──
  if (code !== 'FİZ.10.4.7') return null;
  const sourceX = -2.22;
  const surfaceY = 1.10;
  const kmScale = 0.024;
  const sectionZ = 1.32;
  const waveSegments = 96;

  function drawWavefront(wave, radius, sourceY) {
    const { geometry } = wave;
    const pos = geometry.attributes.position;
    let count = 0;
    const insideSection = (x, y) => x >= -2.8 && x <= 2.8 && y >= 0.11 && y <= surfaceY;
    for (let i = 0; radius > 0 && i < waveSegments; i++) {
      const a = i * 2 * Math.PI / waveSegments;
      const b = (i + 1) * 2 * Math.PI / waveSegments;
      const x1 = sourceX + radius * Math.cos(a);
      const y1 = sourceY + radius * Math.sin(a);
      const x2 = sourceX + radius * Math.cos(b);
      const y2 = sourceY + radius * Math.sin(b);
      if (!insideSection(x1, y1) || !insideSection(x2, y2)) continue;
      pos.setXYZ(count++, x1, y1, sectionZ + 0.02);
      pos.setXYZ(count++, x2, y2, sectionZ + 0.02);
    }
    geometry.setDrawRange(0, count);
    pos.needsUpdate = true;
  }

  return {
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0.9, 2.42, 6.15], [0, 1.16, 0.8], 1.08);
      addBench(vp, 6.4, 3.2, 0);
      const root = new THREE.Group();
      vp.simRoot.add(root);

      const bedrock = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.72, 0.12, 2.72)), pbrMat(vp, 'castIron'));
      bedrock.position.y = 0.06;
      addContactAO(vp, root, 0, 0.004, 0, 6.0, 2.9);
      const crust = new THREE.Group();
      const boundary = (x, index) => {
        if (index === 0) return 0.12;
        if (index === 4) return surfaceY;
        return 0.12 + index * 0.245 + Math.sin((x + 2.8) * (1.8 + index * 0.2) + index) * 0.055;
      };
      [0x574742, 0x805746, 0xae7957, 0xba9d6a].forEach((color, index) => {
        const stratum = new THREE.Shape();
        for (let i = 0; i <= 40; i++) {
          const x = -2.8 + i * 5.6 / 40;
          if (i === 0) stratum.moveTo(x, boundary(x, index));
          else stratum.lineTo(x, boundary(x, index));
        }
        for (let i = 40; i >= 0; i--) {
          const x = -2.8 + i * 5.6 / 40;
          stratum.lineTo(x, boundary(x, index + 1));
        }
        stratum.closePath();
        const geo = vp.track(new THREE.ExtrudeGeometry(stratum, { depth: 2.6, bevelEnabled: false, curveSegments: 1 }));
        const slab = new THREE.Mesh(geo, customMat(vp, { color, roughness: 0.88 }));
        slab.position.z = -1.3;
        slab.castShadow = true;
        slab.receiveShadow = true;
        crust.add(slab);
      });
      const groundPlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.60, 0.025, 2.6)), customMat(vp, { color: 0x967b4c, roughness: 0.88 }));
      groundPlate.position.y = surfaceY - 0.0125;
      groundPlate.receiveShadow = true;
      crust.add(groundPlate);
      const cut = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(5.6, 0.98)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x1b2634, transparent: true, opacity: 0.27, depthWrite: false })));
      cut.position.set(0, (surfaceY + 0.12) / 2, sectionZ);
      cut.renderOrder = 1;
      root.add(cut);

      const hypo = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.064, 16, 12)), pbrMat(vp, 'glow', 0xf59e0b));
      const makeWavefront = (color) => {
        const geo = vp.track(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(waveSegments * 6), 3));
        const wave = new THREE.LineSegments(geo, vp.track(new THREE.LineBasicMaterial({
          color, transparent: true, depthWrite: false, toneMapped: false
        })));
        wave.renderOrder = 2;
        wave.frustumCulled = false;
        return wave;
      };
      const waveP = makeWavefront(0x72f2ff);
      const waveS = makeWavefront(0xffa397);
      const depthGuide = makeWavefront(0xffd18a);
      const epicenter = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.078, 0.078, 0.025, 18)), pbrMat(vp, 'brass'));
      epicenter.position.set(sourceX, surfaceY + 0.015, 1.27);
      const monitor = addInstrumentDisplay(vp, root, [0.82, 2.12, 1.24], 3.40, 0.99);

      // Mechanical drum seismograph station
      const station = new THREE.Group();
      const sBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.76, 0.08, 0.64)), pbrMat(vp, 'castIron'));
      const drum = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 22)), pbrMat(vp, 'ceramic'));
      drum.rotation.z = Math.PI / 2;
      drum.position.set(0.08, 0.22, 0.10);
      const pillar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.05, 0.52, 14)), pbrMat(vp, 'brass'));
      pillar.position.set(-0.24, 0.30, -0.14);
      const pendMass = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.10, 0.14, 16)), pbrMat(vp, 'brass'));
      pendMass.position.set(0.02, 0.36, -0.12);
      const stylus = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.02, 0.02, 0.28)), pbrMat(vp, 'steel'));
      stylus.position.set(0.02, 0.36, 0);
      const frame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.40, 0.055, 0.10)), pbrMat(vp, 'darkSteel'));
      frame.position.set(-0.05, 0.54, -0.14);
      const wire = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 8)), pbrMat(vp, 'steel'));
      wire.position.set(0.02, 0.465, -0.12);
      addDialGauge(vp, station, -0.24, 0.48, 0.14, 0.15, 0);
      for (const fx of [-0.32, 0.32]) {
        for (const fz of [-0.26, 0.26]) {
          const foot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.038, 0.04, 10)), pbrMat(vp, 'brass'));
          foot.position.set(fx, -0.02, fz);
          station.add(foot);
        }
      }
      const paperRoll = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.045, 0.40, 12)), pbrMat(vp, 'ceramic'));
      paperRoll.rotation.z = Math.PI / 2;
      paperRoll.position.set(0.08, 0.09, 0.30);
      const collarMass = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.105, 0.018, 8, 20)), pbrMat(vp, 'steel'));
      collarMass.rotation.x = Math.PI / 2;
      collarMass.position.set(0.02, 0.36, -0.12);
      station.add(sBase, drum, pillar, pendMass, collarMass, stylus, frame, wire, paperRoll);

      // Cutaway border trim & depth ruler bar + miniature surface reference buildings + hypocenter glow light
      for (const tx of [-2.82, 2.82]) {
        const trim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.05, 1.02, 0.06)), pbrMat(vp, 'steel'));
        trim.position.set(tx, (surfaceY + 0.12) / 2, sectionZ);
        root.add(trim);
      }
      const depthBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.07, 0.98, 0.04)), pbrMat(vp, 'ruler'));
      depthBar.position.set(-2.90, (surfaceY + 0.12) / 2, sectionZ);
      const hypoHalo = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.14, 0.018, 8, 24)), pbrMat(vp, 'glow', 0xf59e0b));
      hypoHalo.position.set(sourceX, surfaceY - 0.5, sectionZ + 0.01);
      const hypoLight = new THREE.PointLight(0xf59e0b, 0.9, 3.6);
      hypoLight.position.set(sourceX, surfaceY - 0.5, sectionZ + 0.25);

      const cityGroup = new THREE.Group();
      const bSpecs = [
        { x: 0.45, h: 0.36, w: 0.28, col: 0x38bdf8 },
        { x: 0.85, h: 0.62, w: 0.26, col: 0x818cf8 },
        { x: 1.25, h: 0.46, w: 0.30, col: 0x34d399 }
      ];
      bSpecs.forEach((b) => addResonanceBuilding(vp, cityGroup, b.x, surfaceY, -0.58, b.h, b.w, b.w, b.col));

      root.add(bedrock, crust, hypo, hypoHalo, hypoLight, epicenter, depthGuide, depthBar, waveP, waveS, station, cityGroup);
      return { root, hypo, hypoHalo, hypoLight, depthGuide, waveP, waveS, station, drum, stylus, monitor, cityGroup };
    },
    update3D(vp, ctx, st) {
      if (!ctx?.waveP) return;
      const { tP, tS } = seismicTravel(st);
      const shaking = seismicSignalAt(st.simT, tP, tS);
      const sourceY = surfaceY - st.depth * kmScale;
      ctx.hypo.position.set(sourceX, sourceY, sectionZ);
      if (ctx.hypoHalo) ctx.hypoHalo.position.set(sourceX, sourceY, sectionZ + 0.01);
      if (ctx.hypoLight) {
        ctx.hypoLight.position.set(sourceX, sourceY, sectionZ + 0.25);
        ctx.hypoLight.intensity = 0.6 + 0.45 * Math.abs(shaking);
      }
      if (ctx.cityGroup) ctx.cityGroup.position.x = 0.025 * shaking;
      const path = ctx.depthGuide.geometry.attributes.position;
      let vertices = 0;
      for (let y = sourceY + 0.08; y < surfaceY; y += 0.09) {
        path.setXYZ(vertices++, sourceX, y, sectionZ + 0.021);
        path.setXYZ(vertices++, sourceX, Math.min(y + 0.043, surfaceY), sectionZ + 0.021);
      }
      ctx.depthGuide.geometry.setDrawRange(0, vertices);
      path.needsUpdate = true;
      drawWavefront(ctx.waveP, st.vP * st.simT * kmScale, sourceY);
      drawWavefront(ctx.waveS, st.vS * st.simT * kmScale, sourceY);
      ctx.station.position.set(sourceX + st.dist * kmScale + 0.035 * shaking, surfaceY, 1.03);
      ctx.drum.rotation.x = st.simT * 0.55;
      ctx.stylus.position.y = 0.36 - 0.036 * shaking;
      const shown = Math.floor(st.simT * 7) / 7;
      ctx.monitor.paint([shown, st.dist, st.depth, tP, tS].join('/'), g => {
        g.fillStyle = '#e2e8f0';
        g.font = '600 24px system-ui';
        g.fillText(`Sismograf · ${fmt(st.dist, 0)} km`, 23, 34);
        const window = Math.max(tS + 9, 20);
        const toX = t => 22 + 466 * t / window;
        g.strokeStyle = '#526777';
        g.beginPath();
        g.moveTo(22, 103);
        g.lineTo(488, 103);
        g.stroke();
        for (const [text, arrival, color] of [['P', tP, '#67e8f9'], ['S', tS, '#fb8a84']]) {
          if (shown < arrival) continue;
          g.fillStyle = color;
          g.font = '700 17px system-ui';
          g.fillText(text, toX(arrival) - 4, 60);
          g.fillRect(toX(arrival), 67, 2, 61);
        }
        g.strokeStyle = '#e2f5ea';
        g.lineWidth = 2.5;
        g.beginPath();
        const end = Math.min(shown, window);
        for (let i = 0; i <= 150; i++) {
          const t = end * i / 150;
          const y = 103 - 37 * seismicSignalAt(t, tP, tS);
          if (i === 0) g.moveTo(toX(t), y);
          else g.lineTo(toX(t), y);
        }
        g.stroke();
      });
    },
    render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
  };
}
