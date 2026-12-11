/**
 * Bespoke, 100% Content-Matched 3D Apparatus Rigs — 11. Sınıf (14 non-native codes)
 */
import {
  clamp, lerp, deg2rad, pbrMat, customMat, makeCordMat, addBench, orientCylinderSegment,
  makeHelixSpring, makeWheel3D, makeBarMagnet, addBeakerWithFluid, addContactAO,
  addOpticalPost, addInsulatedPedestal, addDialGauge, addCalibratedMass,
  addLabPowerSupply, addJumperCable, addOpticalLantern, addOpticsLens,
  addBindingPostPair, makeDragKnob, addInstrumentDisplay
} from './rigs3d_helpers.js';
import { CONST, fmt, solveDryFriction, solveOptics, bankedTurnBalance } from './math.js';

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
    const pole = addInstrumentDisplay(vp, simRoot, [x, fieldY + 0.87, 0.83], 0.47, 0.40);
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

        const deck = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.8, 0.14, 1.4)), pbrMat(vp, 'walnut'));
        deck.position.set(-0.9, 1.6, 0);
        deck.castShadow = true;
        deck.receiveShadow = true;

        const trackRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.6, 0.015, 0.14)), pbrMat(vp, 'ruler'));
        trackRuler.position.set(-0.9, 1.675, 0.56);

        // Cast-iron support legs with flanged bases & brass mounting collars
        const legPositions = [[-2.55, -0.45], [-2.55, 0.45], [0.75, -0.45], [0.75, 0.45]];
        legPositions.forEach(([lx, lz]) => {
          const foot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.17, 0.08, 18)), pbrMat(vp, 'castIron'));
          foot.position.set(lx, 0.04, lz);
          foot.castShadow = true;
          const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.065, 0.075, 1.5, 16)), pbrMat(vp, 'castIron'));
          post.position.set(lx, 0.80, lz);
          post.castShadow = true;
          const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.10, 0.08, 16)), pbrMat(vp, 'brass'));
          collar.position.set(lx, 1.50, lz);
          root.add(foot, post, collar);
          addContactAO(vp, root, lx, 0.004, lz, 0.42, 0.42);
        });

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
        root.add(deck, trackRuler, clevisL, clevisR, axle, pulley, pulleyWrap, m1, m2, hCord, vCord);
        return { root, m1, m2, pulley, hCord, vCord, arrT1, arrT2, arrG2, hud };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.m1) return;
        const s = clamp((st.s || 0) * 0.45, 0, 1.45);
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
        ctx.arrG2.set([1.37, y2 - 0.22 * sc2, 0.18], [0, -clamp((st.m2 || 2) * 9.81 * 0.02, 0.25, 0.95), 0]);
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

        const ruler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.4, 0.015, 0.14)), pbrMat(vp, 'ruler'));
        ruler.position.set(0, 0.008, 0.56);
        const guideBack = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.4, 0.04, 0.05)), pbrMat(vp, 'castIron'));
        guideBack.position.set(0, 0.02, -0.44);
        const specimenTrack = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.52, 0.075, 1.02)),
          pbrMat(vp, 'slate'));
        specimenTrack.position.set(0, 0.038, -0.04);
        ruler.position.y = guideBack.position.y = 0.084;
        root.add(specimenTrack);

        // Beveled oak/walnut & brass friction slider block
        const block = new THREE.Group();
        const core = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.11, 0.55, 0.44)), pbrMat(vp, 'walnut'));
        core.castShadow = true;
        core.receiveShadow = true;
        const brassTop = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.15, 0.05, 0.48)), pbrMat(vp, 'brass'));
        brassTop.position.y = 0.30;
        brassTop.castShadow = true;
        const brassBot = brassTop.clone();
        brassBot.position.y = -0.30;
        const eyeRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.055, 0.014, 8, 16)), pbrMat(vp, 'steel'));
        eyeRing.position.set(0.59, 0, 0);
        block.add(core, brassTop, brassBot, eyeRing);

        const blockAO = addContactAO(vp, root, 0, 0.079, 0, 1.45, 0.85);
        const footprint = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1, 0.014, 1)),
          vp.track(new THREE.MeshBasicMaterial({ color: 0x28aeaa })));
        footprint.visible = true;
        root.add(footprint);
        const spring = makeHelixSpring(vp, 6, 0.1, 0.018, 0x94a3b8);
        spring.rotation.z = Math.PI / 2;

        // Analog dial-gauge force dynamometer attached to pull end of spring
        const dynoGroup = new THREE.Group();
        const dynoBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.20, 0.14)), pbrMat(vp, 'castIron'));
        dynoBody.castShadow = true;
        const gauge = addDialGauge(vp, dynoGroup, 0.04, 0.0, 0.08, 0.24, 0);
        const gripStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 0.24, 12)), pbrMat(vp, 'steel'));
        gripStem.rotation.z = Math.PI / 2;
        gripStem.position.x = 0.30;
        const gripBar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.26, 12)), pbrMat(vp, 'brass'));
        gripBar.rotation.x = Math.PI / 2;
        gripBar.position.x = 0.42;
        dynoGroup.add(dynoBody, gripStem, gripBar);

        root.add(ruler, guideBack, block, spring, dynoGroup);
        const arrF = vp.makeArrow3D(0xb62d43, 0.036, { overlay: true });
        const arrFric = vp.makeArrow3D(0xa8650b, 0.036, { overlay: true });
        const display = addInstrumentDisplay(vp, root, [1.34, 1.47, -0.42], 2.45, 0.52);
        return { root, block, blockAO, spring, dynoGroup, dynoNeedle: gauge.needle, arrF, arrFric, footprint, display };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.block) return;
        const bx = clamp((st.x ?? -1.5) * 0.55, -2.5, 2.0);
        const orient = st.orient || 'wide';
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
        const pull = st.fApp ?? -friction;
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

        // Cast-iron pivot cradle supporting banked deck on bench
        const cradleBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.4, 0.08, 3.6)), pbrMat(vp, 'castIron'));
        cradleBase.position.y = 0.04;
        addContactAO(vp, root, 0, 0.004, 0, 1.8, 4.0);
        root.add(cradleBase);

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

        // Concrete Jersey barrier curbstones on outer/inner shoulders
        const concreteMat = customMat(vp, { color: 0xcbd5e1, roughness: 0.78, metalness: 0.05 });
        [-1.46, 1.46].forEach((bx) => {
          const baseBlock = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.08, 4.18)), concreteMat);
          baseBlock.position.set(bx, 0.10, 0);
          baseBlock.castShadow = true;
          const topWall = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.13, 0.06, 4.18)), concreteMat);
          topWall.position.set(bx + (bx > 0 ? 0.04 : -0.04), 0.16, 0);
          topWall.castShadow = true;
          bankGroup.add(baseBlock, topWall);
        });

        // Sculpted test car with spoked wheels
        const car = new THREE.Group();
        car.position.set(0, 0.22, 0);
        const chassis = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.78, 0.18, 1.24)), customMat(vp, { color: 0x2563eb, roughness: 0.26, metalness: 0.45 }));
        chassis.position.y = 0.08;
        chassis.castShadow = true;
        const cabin = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.66, 0.20, 0.62)), pbrMat(vp, 'glass'));
        cabin.position.set(0, 0.26, -0.05);
        const roof = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.62, 0.04, 0.54)), customMat(vp, { color: 0x1d4ed8, roughness: 0.28, metalness: 0.45 }));
        roof.position.set(0, 0.37, -0.05);
        const headLight = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.60, 0.04, 0.03)), pbrMat(vp, 'glow', 0xfef08a));
        headLight.position.set(0, 0.09, 0.62);
        [[-0.38, 0.38], [0.38, 0.38], [-0.38, -0.38], [0.38, -0.38]].forEach(([wx, wz]) => {
          const w = makeWheel3D(vp, 0.15, 0.09, 0xd97706);
          w.rotation.y = Math.PI / 2;
          w.position.set(wx, 0, wz);
          car.add(w);
        });
        car.add(chassis, cabin, roof, headLight);

        bankGroup.add(road, underFrame, edgeL, edgeR, car);
        root.add(bankGroup);

        const arrG = vp.makeArrow3D(0xf97316, 0.036);
        const arrN = vp.makeArrow3D(0x10b981, 0.036);
        const arrFc = vp.makeArrow3D(0xef4444, 0.036);
        const arrFriction = vp.makeArrow3D(0xf59e0b, 0.03);
        const readout = addInstrumentDisplay(vp, root, [2.15, 1.58, -0.6], 1.55);
        return { root, bankGroup, car, arrG, arrN, arrFc, arrFriction, readout };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.bankGroup) return;
        const balance = bankedTurnBalance(st);
        const { angle, sine, cosine, centripetal, normal, friction, slips } = balance;
        ctx.bankGroup.rotation.z = angle;
        ctx.bankGroup.position.y = 0.25 + sine * 1.6;
        const center = [-0.35 * sine, ctx.bankGroup.position.y + 0.35 * cosine, 0];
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

        const q1Ped = addInsulatedPedestal(vp, root, -1.6, 0, 0, 0.88);
        const q2Ped = addInsulatedPedestal(vp, root, 1.6, 0, 0, 0.88);
        const probePed = addInsulatedPedestal(vp, root, 0, 0, 0.8, 0.88);
        probePed.visible = isField;

        // Brass terminal collars on conductive spheres + HV benchtop supply
        const q1Collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 18)), pbrMat(vp, 'brass'));
        q1Collar.position.y = 0.83;
        q1Ped.add(q1Collar);
        const q2Collar = q1Collar.clone();
        q2Ped.add(q2Collar);

        // High-voltage console on the rear-left of the bench
        addLabPowerSupply(vp, root, -2.95, 0, -1.22, 0.34);

        if (isField) {
          // Direct curved silicone test leads from HV console to stationary field source spheres
          addJumperCable(vp, root, [-3.12, 0.11, -0.82], [-1.6, 0.83, -0.06], 0.24, 0xef4444);
          addJumperCable(vp, root, [-2.96, 0.11, -0.88], [1.6, 0.83, -0.10], 0.32, 0x2563eb);
        } else {
          // HV feed terminal block on track + insulated silicone leads from HV console & local pedestal bus tap
          const feedBox = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.11, 0.34)), pbrMat(vp, 'castIron'));
          feedBox.position.set(-2.65, 0.055, -0.45);
          root.add(feedBox);
          addBindingPostPair(vp, root, -2.76, -2.54, 0.11, -0.45);
          addJumperCable(vp, root, [-3.12, 0.11, -0.82], [-2.76, 0.22, -0.45], 0.12, 0xef4444);
          addJumperCable(vp, root, [-2.96, 0.11, -0.88], [-2.54, 0.22, -0.45], 0.14, 0x2563eb);
          // Local coiled jumper leads inside each sliding pedestal so they move seamlessly with q1Ped & q2Ped
          addJumperCable(vp, q1Ped, [0, 0.83, -0.08], [0, 0.10, -0.22], 0.18, 0xef4444);
          addJumperCable(vp, q2Ped, [0, 0.83, -0.08], [0, 0.10, -0.22], 0.18, 0x2563eb);
        }

        const q1 = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.29, 26, 22)), customMat(vp, { color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.32, roughness: 0.16, metalness: 0.52 }));
        q1.castShadow = true;
        const q2 = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.29, 26, 22)), customMat(vp, { color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.32, roughness: 0.16, metalness: 0.52 }));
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
            onDrag: (pt) => clamp(Math.round((pt.x / 0.72) * 5) / 5, -4.2, 4.2)
          });
        }
        return { root, q1, q2, q1Ped, q2Ped, probe, probePed, arr1, arr2, arrNet };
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
          const fieldAtProbe = (charge, dx) => {
            const dz = -st.py;
            const d = Math.max(0.5, Math.hypot(dx, dz));
            return [charge * dx / d ** 3, charge * dz / d ** 3];
          };
          const [e1x, e1z] = fieldAtProbe(st.q1, st.px + 2.2);
          const [e2x, e2z] = fieldAtProbe(st.q2, st.px - 2.2);
          const netX = e1x + e2x, netZ = e1z + e2z;
          const scale = 1.5 / Math.max(1.5, Math.hypot(e1x,e1z), Math.hypot(e2x,e2z), Math.hypot(netX,netZ));
          ctx.arr1.set([px, 0.98, pz], [scale * e1x, 0, scale * e1z]);
          ctx.arr2.set([px, 0.98, pz], [scale * e2x, 0, scale * e2z]);
          ctx.arrNet.set([px, 1.02, pz], [scale * netX, 0, scale * netZ]);
        } else {
          const halfD = clamp((st.d || 2) * 0.45, 0.45, 2.75);
          ctx.q1.position.set(-halfD, 1.04, 0);
          ctx.q2.position.set(halfD, 1.04, 0);
          if (ctx.q1Ped) ctx.q1Ped.position.x = -halfD;
          if (ctx.q2Ped) ctx.q2Ped.position.x = halfD;
          const attract = ((st.q1 ?? 4) * (st.q2 ?? -4)) < 0;
          const rawF = Math.abs((st.q1 ?? 0) * (st.q2 ?? 0)) / Math.max(0.36, (st.d || 2) ** 2);
          const fLen = rawF > 1e-4 ? clamp(0.28 + 0.34 * Math.log10(1 + rawF * 2.5), 0.25, 1.5) : 0;
          ctx.arr1.set([-halfD, 1.04, 0], [attract ? fLen : -fLen, 0, 0]);
          ctx.arr2.set([halfD, 1.04, 0], [attract ? -fLen : fLen, 0, 0]);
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

        // Insulated ceramic pedestals supporting capacitor plates & central Faraday cage
        addInsulatedPedestal(vp, root, -2.4, 0, 0, 0.45);
        addInsulatedPedestal(vp, root, 2.4, 0, 0, 0.45);
        addInsulatedPedestal(vp, root, 0, 0, 0, 0.42);

        const mkPlate = (x, col) => {
          const grp = new THREE.Group();
          const frame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 2.15, 2.15)), pbrMat(vp, 'castIron'));
          frame.castShadow = true;
          const face = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.20, 1.98, 1.98)), customMat(vp, { color: col, roughness: 0.25, metalness: 0.55 }));
          const lug = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 14)), pbrMat(vp, 'brass'));
          lug.rotation.x = Math.PI / 2;
          lug.position.set(0, -0.82, -1.06);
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

        const cage = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(1.0, 20, 14)),
          customMat(vp, { color: 0xc86e44, wireframe: true, metalness: 0.82, roughness: 0.22 })
        );
        cage.position.set(0, 1.42, 0);
        const innerProbe = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.16, 16, 12)), pbrMat(vp, 'glow', 0x10b981));
        innerProbe.position.set(0, 1.42, 0);
        const probeStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.035, 1.0, 12)), pbrMat(vp, 'glass'));
        probeStem.position.set(0, 0.92, 0);
        root.add(cage, innerProbe, probeStem);

        const extArr = vp.makeArrow3D(0xef4444, 0.032);
        const intArr = vp.makeArrow3D(0xf59e0b, 0.028);
        return { root, cage, extArr, intArr };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.cage) return;
        const intact = Number(st.cageIntact) === 1;
        ctx.cage.visible = intact;
        ctx.cage.scale.setScalar(clamp((st.rCage || 1.2) * 0.85, 0.7, 1.4));
        const eLen = st.E0 * 0.022;
        ctx.extArr.set([-2.0, 2.25, 0], [eLen, 0, 0]);
        ctx.intArr.set([-0.4, 1.42, 0], intact ? [0, 0, 0] : [eLen, 0, 0]);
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
        addBench(vp, 6.6, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.08, 0.48)), pbrMat(vp, 'darkSteel'));
        rail.position.y = 0.04;
        const ruler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.4, 0.015, 0.12)), pbrMat(vp, 'ruler'));
        ruler.position.set(0, 0.085, 0.16);
        root.add(rail, ruler);

        const m1 = makeBarMagnet(vp, 1.35, 0.4, 0.46);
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
          addJumperCable(vp, root, [-0.28, 0.34, 0.36], [1.95, 0.18, -0.45], 0.14, 0xef4444);
          addJumperCable(vp, root, [0.28, 0.34, 0.36], [2.32, 0.18, -0.45], 0.16, 0x1e293b);

          root.add(coilGroup, socketBase, screwShell, bulb, galvoStand);
          const arrInd = vp.makeArrow3D(0x10b981, 0.036);
          return { root, m1, bulb, galvoNeedle: galvo.needle, arrInd };
        }

        m1.rotation.y = Math.PI;
        const m2 = makeBarMagnet(vp, 1.35, 0.4, 0.46);
        const m2Carriage = m1Carriage.clone();
        const m2Stem = m1Stem.clone();
        m2.add(m2Carriage, m2Stem);
        m2.position.set(1.3, 0.85, 0);

        // Rich multi-loop magnetic field family (high-contrast cobalt blue for attract, orange-red for repel)
        const attractGroup = new THREE.Group();
        attractGroup.position.set(0, 0.85, 0);
        const fieldMat = customMat(vp, { color: 0x1d4ed8, emissive: 0x2563eb, emissiveIntensity: 0.48, roughness: 0.25, transparent: true, opacity: 0.86 });
        const centerLine = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 1.9, 12)), fieldMat);
        centerLine.rotation.z = Math.PI / 2;
        attractGroup.add(centerLine);
        const loopSpecs = [
          { r: 0.72, rx: 0, rz: 0 },
          { r: 1.05, rx: 0, rz: 0 },
          { r: 0.88, rx: Math.PI / 2, rz: 0 },
          { r: 0.88, rx: -Math.PI / 2, rz: 0 },
          { r: 0.95, rx: Math.PI, rz: 0 }
        ];
        loopSpecs.forEach(({ r, rx }) => {
          const tMesh = new THREE.Mesh(vp.track(new THREE.TorusGeometry(r, 0.024, 10, 36, Math.PI)), fieldMat);
          tMesh.rotation.x = rx;
          attractGroup.add(tMesh);
        });
        const arrowHead = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.062, 0.16, 14)), fieldMat);
        arrowHead.rotation.z = -Math.PI / 2;
        arrowHead.position.set(0.05, 0, 0);
        attractGroup.add(arrowHead);

        const repelMat = customMat(vp, { color: 0xea580c, emissive: 0xdc2626, emissiveIntensity: 0.45, roughness: 0.25, transparent: true, opacity: 0.88 });
        const repelL = new THREE.Group();
        const repelR = new THREE.Group();
        for (const [ry, sign] of [[0, 1], [Math.PI, -1]]) {
          const arcL = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.50, 0.024, 10, 26, Math.PI * 0.76)), repelMat);
          arcL.rotation.set(ry, 0, Math.PI * 0.62);
          repelL.add(arcL);
          const arcR = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.50, 0.024, 10, 26, Math.PI * 0.76)), repelMat);
          arcR.rotation.set(ry, 0, -Math.PI * 0.38);
          repelR.add(arcR);
        }
        repelL.position.set(-0.22, 0.85, 0);
        repelR.position.set(0.22, 0.85, 0);
        root.add(m2, attractGroup, repelL, repelR);
        return { root, m1, m2, arc: attractGroup, fieldMat, repelL, repelR };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.m1) return;
        if (isFaraday) {
          const x = st.xMag;
          ctx.m1.position.x = clamp(x * 0.52, -2.5, 2.5);
          const w = 1.25;
          const fluxSlope = (-3 * x * st.B0 * 0.01) / (w ** 2 * (1 + (x / w) ** 2) ** 2.5);
          const emf = -st.N * fluxSlope * st.vMag;
          ctx.bulb.material.emissiveIntensity = Math.min(1.8, Math.abs(emf) * 0.45);
          if (ctx.galvoNeedle) ctx.galvoNeedle.rotation.z = clamp(-0.25 * emf, -1.25, 1.25);
          ctx.arrInd.set([0, 0.85, 0.72], [clamp(0.25 * emf, -1.2, 1.2), 0, 0]);
        } else {
          const halfD = clamp((st.dist || 2) * 0.55, 0.85, 2.3);
          const mStr = clamp(Number(st.mStrength || 1), 0.4, 3.0);
          const isRepel = st.config === 'repel';
          ctx.m1.position.x = -halfD;
          ctx.m2.position.x = halfD;
          // N faces +x on m1; for repel (N-N), m2 needs S at +x and N facing left (-x -> rotation 0)
          ctx.m2.rotation.y = isRepel ? 0 : Math.PI;
          ctx.arc.visible = !isRepel;
          if (ctx.repelL) {
            ctx.repelL.visible = isRepel;
            ctx.repelL.position.x = -0.18 - Math.max(0, halfD - 0.85) * 0.35;
          }
          if (ctx.repelR) {
            ctx.repelR.visible = isRepel;
            ctx.repelR.position.x = 0.18 + Math.max(0, halfD - 0.85) * 0.35;
          }
          ctx.arc.scale.set(halfD / 1.15, (halfD / 1.15) * (0.75 + mStr * 0.22), 1);
          if (ctx.fieldMat) ctx.fieldMat.emissiveIntensity = 0.30 + mStr * 0.45;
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
        vp.setCamera([3.6, 3.0, 5.2], [0, 1.0, 0]);
        addBench(vp, 6.4, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.09, 0.42)), pbrMat(vp, 'darkSteel'));
        rail.position.y = 0.045;
        const railRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.4, 0.015, 0.12)), pbrMat(vp, 'ruler'));
        railRuler.position.set(0, 0.098, 0.13);
        addOpticalPost(vp, root, -1.7, 0.09, 0, 0.98);
        addOpticalLantern(vp, root, -1.7, 1.1, 0, 0xfef08a);

        const coneMat = customMat(vp, { color: 0xfef08a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
        const cone = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.85, 1, 24, 1, true)), coneMat);
        cone.rotation.z = Math.PI / 2;
        cone.renderOrder = 2;

        const screenPost = addOpticalPost(vp, root, 1.2, 0.09, 0, 0.45);
        const screen = new THREE.Group();
        const screenFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.12, 1.66, 1.66)), pbrMat(vp, 'castIron'));
        screenFrame.castShadow = true;
        const screenMat = customMat(vp, { color: 0xf8fafc, emissive: 0xfef08a, emissiveIntensity: 0.45, roughness: 0.35 });
        const screenFace = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 1.52, 1.52)), screenMat);
        screen.add(screenFrame, screenFace);
        screen.position.set(1.2, 1.1, 0);

        root.add(rail, railRuler, cone, screen);
        return { root, cone, coneMat, screen, screenPost, screenMat };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.screen) return;
        const d = clamp((st.d || 2) * 0.75, 0.8, 3.1);
        const rad = deg2rad(st.alpha || 0);
        ctx.screen.position.x = -1.6 + d;
        ctx.screen.rotation.y = rad;
        if (ctx.screenPost) ctx.screenPost.position.x = -1.6 + d;
        const coneSpread = clamp(0.65 + (d - 0.8) * 0.22, 0.65, 1.25);
        ctx.cone.scale.set(coneSpread, d, coneSpread);
        ctx.cone.position.set(-1.6 + d * 0.5, 1.1, 0);
        const illum = ((st.I || 100) * Math.cos(rad)) / Math.max(0.5, (st.d || 2) ** 2);
        ctx.screenMat.emissiveIntensity = clamp(illum * 0.015, 0.05, 1.3);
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
        vp.setCamera([-1.5, 3.75, 6.45], [0, 0.86, 0]);
        addBench(vp, 6.8, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.2, 0.09, 0.42)), pbrMat(vp, 'darkSteel'));
        rail.position.y = 0.045;
        const railRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.0, 0.015, 0.12)), pbrMat(vp, 'ruler'));
        railRuler.position.set(0, 0.098, 0.13);
        addOpticalPost(vp, root, 0, 0.09, 0, 0.35);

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
        root.add(frame);
        const sourcePost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.043, 0.076, 1, 14)), pbrMat(vp, 'brass'));
        root.add(sourcePost);
        const { group: source } = addOpticalLantern(vp, root, -1.7, 1.4, 0, 0xffac45);
        source.visible = sourcePost.visible = isPlane;
        const normalGeo = vp.track(new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-2.77, 0.95, 0.015), new THREE.Vector3(2.77, 0.95, 0.015)
        ]));
        const normal = new THREE.Line(normalGeo, vp.track(new THREE.LineDashedMaterial({
          color: 0x355b6c, dashSize: 0.13, gapSize: 0.08
        })));
        normal.computeLineDistances();
        root.add(normal);

        const objPost = addOpticalPost(vp, root, -1.6, 0.09, 0, 0.35);
        const imgPost = addOpticalPost(vp, root, 1.6, 0.09, 0, 0.35);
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
        root.add(rail, railRuler, mirror, obj, img);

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
          root.add(extension);
          return { incoming: diagramRay(color), outgoing: diagramRay(color), extension };
        }) : [];
        const specialRays = isPlane ? [] : [
          ['parallel', 0xc91e44], ['focus', 0x08765b], ['center', 0xb64b0b], ['vertex', 0x145eb3]
        ].map(([id, color]) => {
          const extGeo = vp.track(new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(), new THREE.Vector3(1, 1, 0)
          ]));
          const extMat = vp.track(new THREE.LineDashedMaterial({
            color: 0xa78bfa, dashSize: 0.09, gapSize: 0.06
          }));
          const extension = new THREE.Line(extGeo, extMat);
          extension.visible = false;
          root.add(extension);
          return { id, incoming: diagramRay(color), outgoing: diagramRay(color), extension };
        });
        const focalPin = isPlane ? null : new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.06, 12, 10)),
          pbrMat(vp, 'brass')
        );
        const centerPin = isPlane ? null : new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.06, 12, 10)),
          pbrMat(vp, 'steel')
        );
        if (focalPin) root.add(focalPin, centerPin);
        return { root, mirror, obj, objPost, img, imgPost, rayIn, rayOut, imageRays, specialRays, source, sourcePost, focalPin, centerPin };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.mirror) return;
        if (isPlane) {
          const d = st.dObj * 0.48;
          const h = st.hObj * 0.48;
          const axisY = 0.95;
          const screen = st.activeScreen || 'reflection';
          const showReflection = screen !== 'image';
          const showImage = screen !== 'reflection';
          ctx.source.visible = ctx.sourcePost.visible = showReflection;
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

          for (const [index, ray] of ctx.imageRays.entries()) {
            ray.extension.visible = showImage;
            if (!showImage) {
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
          const f = st.fMag * 0.65 * (concave ? -1 : 1);
          const radius = 2 * Math.abs(f);
          const sign = Math.sign(f);
          const surfaceX = y => sign * (radius - Math.sqrt(radius ** 2 - y ** 2));
          if (ctx.focus !== f) {
            ctx.focus = f;
            const THREE = vp.THREE;
            const profile = Array.from({ length: 17 }, (_, i) => {
              const height = 0.825 * i / 16;
              return new THREE.Vector2(height, surfaceX(height));
            });
            ctx.mirror.geometry.dispose();
            ctx.mirror.geometry = new THREE.LatheGeometry(profile, 48);
            ctx.mirror.rotation.set(0, 0, -Math.PI / 2);
          }
          for (const part of [ctx.obj, ctx.img, ctx.objPost, ctx.imgPost, ctx.rayIn.group, ctx.rayOut.group]) part.visible = false;

          const axisY = 0.95;
          if (ctx.focalPin) ctx.focalPin.position.set(f, axisY, 0);
          if (ctx.centerPin) ctx.centerPin.position.set(2 * f, axisY, 0);
          for (const [index, ray] of ctx.specialRays.entries()) {
            const show = st.rayMode === 'all' || st.rayMode === ray.id;
            ray.incoming.group.visible = show;
            ray.outgoing.group.visible = show;
            if (ray.extension) ray.extension.visible = false;
            if (!show) continue;
            const y = [0.50, -0.44, 0.32, 0][index];
            const hitX = surfaceX(y);
            const length = 1.75;
            const inSlope = [0, y / (hitX - f), y / (hitX - 2 * f), -0.39][index];
            const outSlope = [y / (hitX - f), 0, inSlope, -inSlope][index];
            ray.incoming.set([hitX - length, axisY + y - length * inSlope, 0], [length, length * inSlope, 0]);
            ray.outgoing.set([hitX, axisY + y, 0], [-length, -length * outSlope, 0]);
            // Draw convex virtual dashed extensions behind the mirror to F, C, or reflected symmetry
            if (!concave && ray.extension && index < 3) {
              const targetX = index === 0 ? f : index === 1 ? hitX + 1.4 : 2 * f;
              const targetY = index === 1 ? axisY + y : axisY;
              const pts = ray.extension.geometry.attributes.position;
              pts.setXYZ(0, hitX, axisY + y, 0);
              pts.setXYZ(1, targetX, targetY, 0);
              pts.needsUpdate = true;
              ray.extension.computeLineDistances();
              ray.extension.visible = true;
            }
          }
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
        vp.setCamera([1.45, 2.55, 5.8], [0, 1.28, 0.20]);
        addBench(vp, 5.6, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const b = addBeakerWithFluid(vp, root, -0.44, 0.04, 0, 1.15, 2.10, 0x06b6d4);
        const surface = 1.55;
        b.fluid.scale.y = surface - 0.10;
        b.fluid.position.y = (surface + 0.10) / 2;
        b.fluidMat.opacity = 0.44;
        b.fluidMat.depthWrite = false;
        const depthGauge = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 1.85, 0.03)), pbrMat(vp, 'ruler'));
        depthGauge.position.set(0.91, 0.96, 0.65);
        const gaugeStand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.08, 0.28)), pbrMat(vp, 'castIron'));
        gaugeStand.position.set(0.91, 0.04, 0.65);

        const realCoin = new THREE.Group();
        const coinDisk = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 24)), pbrMat(vp, 'brass'));
        const coinRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.25, 0.02, 8, 24)), pbrMat(vp, 'brass'));
        coinRim.rotation.x = Math.PI / 2;
        coinRim.position.y = 0.035;
        realCoin.add(coinDisk, coinRim);

        const appCoin = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.26, 0.038, 10, 24)),
          vp.track(new THREE.MeshBasicMaterial({ color: 0x803fd0, transparent: true, depthTest: false, depthWrite: false })));
        appCoin.rotation.x = Math.PI / 2;
        appCoin.renderOrder = 101;
        const references = [0xa65013, 0x7237bd].map(color => vp.makeArrow3D(color, 0.025, { overlay: true }));
        const display = addInstrumentDisplay(vp, root, [1.35, 2.08, 0.10], 2.14, 0.60);
        const dispPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.055, 1.78, 12)), pbrMat(vp, 'darkSteel'));
        dispPost.position.set(1.35, 0.89, 0.10);
        const dispFoot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.38, 0.08, 0.34)), pbrMat(vp, 'castIron'));
        dispFoot.position.set(1.35, 0.04, 0.10);
        root.add(depthGauge, gaugeStand, realCoin, appCoin, dispPost, dispFoot);
        return { root, b, realCoin, appCoin, references, display, surface };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.realCoin) return;
        const nMap = { water: 1.33, glass: 1.5, diamond: 2.42 };
        const nMed = nMap[st.medium] || 1.33;
        const hReal = st.hReal;
        const hApp = hReal * st.nObs / nMed;
        const surface = ctx.surface;
        ctx.b.fluidMat.color.setHex(({ water: 0x159fbf, glass: 0x7ab9ab, diamond: 0xa49ee5 })[st.medium] ?? 0x159fbf);
        ctx.realCoin.position.set(-0.44, surface - hReal * 0.38, 0.30);
        ctx.appCoin.position.set(-0.44, surface - hApp * 0.38, 0.30);
        ctx.references[0].set([0.77, surface, 0.62], [0, -hReal * 0.38, 0]);
        ctx.references[1].set([1.01, surface, 0.62], [0, -hApp * 0.38, 0]);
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
      vp.setCamera([0, 3.2, 6.8], [0, 0.95, 0]);
      addBench(vp, 7.8, 2.5, 0);
      const root = new THREE.Group();
      vp.simRoot.add(root);

      const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(7.3, 0.10, 0.42)), pbrMat(vp, 'darkSteel'));
      rail.position.y = 0.05;
      const railRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(7.1, 0.015, 0.12)), pbrMat(vp, 'ruler'));
      railRuler.position.set(0, 0.108, 0.13);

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
      const crossH = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.015, 0.015, 0.88)), pbrMat(vp, 'darkSteel'));
      crossH.position.y = 1.05;
      objPost.add(reticleRing, crossH);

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
      const readout = addInstrumentDisplay(vp, root, [0, 2.48, 0], 2.12, 0.63);
      return { root, obj, objPost, img, imgPost, imgScreen, imgMat, lantern, lanternPost,
        convexLens, concaveLens, r1, r2, centerRay, farFocusIn, farFocusOut, extensions, readout };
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
      const { atFocus, dImg, hImg, isReal } = solveOptics(f, dObj, hObj);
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
      const title = atFocus ? 'Görüntü sonsuzda' : inView ? (isReal ? 'Gerçek görüntü' : 'Sanal görüntü') : 'Görüntü tezgâh dışında';
      const detail = atFocus ? 'Çıkan ışınlar paralel' : `dᵢ = ${fmt(dImg, 2)} m`;
      ctx.readout?.paint(`${title}:${detail}`, g => {
        g.font = '600 36px system-ui';
        g.fillStyle = '#e2e8f0';
        g.fillText(title, 23, 62);
        g.font = '500 34px system-ui';
        g.fillStyle = '#67e8f9';
        g.fillText(detail, 23, 123);
      });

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
      ctx.r1.set([xO, yO, 0], [-xO, 0, 0]);
      ctx.r2.set([0, yO, 0], [end1, end1 * parallelSlope, 0]);
      ctx.centerRay?.set([xO, yO, 0], [end2 - xO, axisY + end2 * centerSlope - yO, 0]);
      const throughAperture = !atFocus && Math.abs(imageHeight) < 0.80;
      ctx.farFocusIn?.set([xO, yO, 0], throughAperture ? [-xO, tipY - yO, 0] : [0, 0, 0]);
      ctx.farFocusOut?.set([0, throughAperture ? tipY : axisY, 0], [throughAperture ? 3.35 : 0, 0, 0]);
      ctx.extensions?.forEach((line, i) => {
        line.visible = !atFocus && !isReal && (i !== 2 || throughAperture);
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
