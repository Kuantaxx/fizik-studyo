import {scanner,transducer,radarDish} from './medical_models.js';
import { inclinedRail, photoGate } from './apparatus_detail.js';
/**
 * Bespoke, 100% Content-Matched 3D Apparatus Rigs — 12. Sınıf (18 non-native codes)
 */
import { drawRichCtxText } from './canvas2d.js';
import { signalModels } from './signal_models.js';
import { CONST, gliderLength, rippleWavelength, fmt, ledCircuit, wavelengthToColor, screenSinTheta } from './math.js';
import {
  clamp, lerp, deg2rad, pbrMat, customMat, makeCordMat, addBench, orientCylinderSegment,
  makeHelixSpring, wavelengthToHex, addNucleonCluster, addDialGauge,
  addContactAO, addOpticalPost, addInsulatedPedestal, addCalibratedMass,
  addLabPowerSupply, addJumperCable, addOpticalLantern, addBindingPostPair, addInstrumentDisplay, addOpticalFringePlate
} from './rigs3d_helpers.js';

function showEnergyReadout(display, leftLabel, left, rightLabel, right) {
  const leftValue = `${fmt(left, 1)} J`;
  const rightValue = `${fmt(right, 1)} J`;
  display?.paint(`${leftValue}|${rightValue}`, canvas => {
    canvas.font = '600 39px system-ui';
    canvas.fillStyle = '#dbeafe';
    canvas.fillText(`${leftLabel}  ${leftValue}`, 27, 64);
    canvas.fillStyle = '#fdba74';
    canvas.fillText(`${rightLabel}  ${rightValue}`, 27, 132);
  });
}

export function createGrade12Rig3D(sim) {
  const code = sim?.code || '';

  // ── FİZ.12.1.1 / 12.1.2: Tork Kaldıracı & Kütle Merkezi ──
  if (code === 'FİZ.12.1.1' || code === 'FİZ.12.1.2') {
    const isTorque = code === 'FİZ.12.1.1';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.4, 6.4], [0, 1.25, 0]);
        addBench(vp, 6.6, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        // Machined brass fulcrum knife-edge pillar on cast-iron pedestal
        const pivot = new THREE.Group();
        const pFoot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.38, 0.44, 0.10, 24)), pbrMat(vp, 'castIron'));
        pFoot.position.y = 0.05;
        pFoot.castShadow = true;
        const pCol = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.15, 0.96, 20)), pbrMat(vp, 'brass'));
        pCol.position.y = 0.58;
        pCol.castShadow = true;
        const pCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 20)), pbrMat(vp, 'darkSteel'));
        pCollar.position.y = 1.04;
        const knifeEdge = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.24, 0.28, 3)), pbrMat(vp, 'brass'));
        knifeEdge.rotation.y = Math.PI / 6;
        knifeEdge.position.y = 1.20;
        // 4 hex mounting bolts around fulcrum pedestal
        for (let b = 0; b < 4; b++) {
          const ang = (b * Math.PI) / 2 + Math.PI / 4;
          const bolt = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 6)), pbrMat(vp, 'brass'));
          bolt.position.set(Math.cos(ang) * 0.34, 0.11, Math.sin(ang) * 0.34);
          pivot.add(bolt);
        }
        // Graduated brass angle arc behind fulcrum
        const angleArc = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.46, 0.016, 10, 28, Math.PI * 0.55)), pbrMat(vp, 'brass'));
        angleArc.position.set(0, 1.38, -0.22);
        angleArc.rotation.z = Math.PI * 0.225;
        pivot.add(angleArc);
        addContactAO(vp, pivot, 0, 0.004, 0, 1.05, 1.05);
        pivot.add(pFoot, pCol, pCollar, knifeEdge);

        // Graduated lever bar with ruler scales, brass end caps & zero-pointer
        const beamGroup = new THREE.Group();
        beamGroup.position.set(0, 1.38, 0);
        const beam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.8, 0.12, 0.34)), pbrMat(vp, 'darkSteel'));
        beam.castShadow = true;
        const topScale = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.72, 0.015, 0.30)), pbrMat(vp, 'ruler'));
        topScale.position.y = 0.068;
        const frontScale = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.72, 0.09, 0.015)), pbrMat(vp, 'ruler'));
        frontScale.position.z = 0.175;
        const centerHub = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.26, 0.16, 0.40)), pbrMat(vp, 'brass'));
        const pointerRod = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.025, 0.38, 12)), pbrMat(vp, 'steel'));
        pointerRod.position.set(0, 0.26, -0.18);
        [-2.42, 2.42].forEach((ex) => {
          const endCap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.14, 0.36)), pbrMat(vp, 'brass'));
          endCap.position.set(ex, 0, 0);
          const trimScrew = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.10, 14)), pbrMat(vp, 'steel'));
          trimScrew.rotation.z = Math.PI / 2;
          trimScrew.position.set(ex + Math.sign(ex) * 0.06, 0, 0);
          beamGroup.add(endCap, trimScrew);
        });
        beamGroup.add(beam, topScale, frontScale, centerHub, pointerRod);

        // Mechanical +/-22 deg safety stop bumpers on the bench (torque mode only)
        const stopGroup = new THREE.Group();
        const stopAngle = deg2rad(22);
        const stopHeight = 1.38 - 2.1 * Math.tan(stopAngle) - .06 / Math.cos(stopAngle);
        [-2.1, 2.1].forEach((sx) => {
          const stopPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.075, stopHeight - .06, 16)), pbrMat(vp, 'castIron'));
          stopPost.position.set(sx, (stopHeight - .06) / 2, -.13);
          stopPost.castShadow = true;
          const pad = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 16)), pbrMat(vp, 'darkSteel'));
          pad.position.set(sx, stopHeight - .03, -.13);
          pad.rotation.z = -Math.sign(sx) * stopAngle;
          stopGroup.add(stopPost, pad);
        });
        stopGroup.visible = isTorque;
        pivot.visible = isTorque;
        root.add(stopGroup);

        // Dual outer load-cell support pedestals at 0 m (-2.16) & 6 m (+2.16) for static equilibrium (FİZ.12.1.2)
        const dualSupports = new THREE.Group();
        [-2.16, 2.16].forEach((sx) => {
          const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.10, 0.52)), pbrMat(vp, 'castIron'));
          base.position.set(sx, 0.05, 0);
          const col = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.09, 0.14, 1.14, 18)), pbrMat(vp, 'steel'));
          col.position.set(sx, 0.67, 0);
          col.castShadow = true;
          const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16)), pbrMat(vp, 'brass'));
          cap.position.set(sx, 1.28, 0);
          addContactAO(vp, dualSupports, sx, 0.004, 0, 0.65, 0.65);
          dualSupports.add(base, col, cap);
        });
        dualSupports.visible = !isTorque;
        root.add(dualSupports);

        // Sliding brass force collar + pull clevis ring on right arm (+r1)
        const forceCollar = new THREE.Group();
        const collarBox = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.20, 0.17, 0.42)), pbrMat(vp, 'brass'));
        const pullRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.065, 0.016, 10, 20)), pbrMat(vp, 'steel'));
        pullRing.position.set(0, -0.14, 0);
        forceCollar.add(collarBox, pullRing);
        forceCollar.visible = isTorque;

        // Hooked slotted calibrated mass hangers
        const makeMassHanger = (colHex) => {
          const grp = new THREE.Group();
          const stirrup = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.18, 0.40)), pbrMat(vp, 'brass'));
          grp.userData.stirrup = stirrup;
          const rod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.020, 0.020, 0.46, 12)), pbrMat(vp, 'steel'));
          rod.position.y = -0.32;
          addCalibratedMass(vp, grp, 0, -0.82, 0, 0.46, 0.36, 0.46, colHex);
          grp.add(stirrup, rod);
          return grp;
        };

        const m1 = makeMassHanger(0x3b82f6);
        const m2 = makeMassHanger(0xd97706);
        const comMarker = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.12, 16, 14)), pbrMat(vp, 'glow', 0xf59e0b));
        comMarker.visible = !isTorque;
        beamGroup.add(m1, m2, forceCollar, comMarker);
        root.add(pivot, beamGroup);

        const arrF = vp.makeArrow3D(0xef4444, 0.032);
        const arrFPerp = vp.makeArrow3D(0x10b981, 0.028);
        const arrG = vp.makeArrow3D(0xf59e0b, 0.030);
        const arrN1 = vp.makeArrow3D(0x10b981, 0.030);
        const arrN2 = vp.makeArrow3D(0x10b981, 0.030);
        arrF.group.visible = isTorque;
        arrFPerp.group.visible = isTorque;
        arrG.group.visible = isTorque;
        arrN1.group.visible = !isTorque;
        arrN2.group.visible = !isTorque;

        if (isTorque) {
          vp.registerDragHandle3D?.(forceCollar, {
            id: 'torqueR1', controlId: 'r1', label: 'Kuvvet Kolu (r₁)', unit: 'm', axis: 'x',
            min: 0.4, max: 3.0, step: 0.1,
            onDrag: (pt) => clamp(Math.round((pt.x / 0.72) * 10) / 10, 0.4, 3.0)
          });
          vp.registerDragHandle3D?.(m2, {
            id: 'torqueR2', controlId: 'r2', label: 'Karşı Kol (r₂)', unit: 'm', axis: 'x',
            min: 0.5, max: 3.0, step: 0.1,
            onDrag: (pt) => clamp(Math.round((-pt.x / 0.72) * 10) / 10, 0.5, 3.0)
          });
        }
        const benchLight = new THREE.PointLight(0xf59e0b, 0.55, 4.5);
        benchLight.position.set(0, 2.1, 1.1);
        root.add(benchLight);
        return { root, pivot, beamGroup, m1, m2, forceCollar, comMarker, arrF, arrFPerp, arrG, arrN1, arrN2, benchLight };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.beamGroup) return;
        if (isTorque) {
          const armScale = 0.72;
          const r1 = clamp((st.r1 || 2.0) * armScale, 0.28, 2.22);
          const r2 = clamp((st.r2 || 2.0) * armScale, 0.36, 2.22);
          const rad = deg2rad(st.theta ?? 90);
          const phi = st.phi ?? 0;
          const hangerClearance = 1.38 - r2 * Math.sin(deg2rad(22)) - .13;
          ctx.beamGroup.rotation.z = phi;
          ctx.m1.visible = false;
          ctx.m2.position.set(-r2, 0, 0);
          ctx.m2.rotation.z = -phi; // hanger swings plumb downward under gravity
          const mScale = clamp(0.75 + (st.m2 || 3) * 0.06, 0.75, 1.35);
          const hangerScale = Math.min(mScale, hangerClearance / 1.06);
          ctx.m2.scale.set(mScale, hangerScale, mScale);

          if (ctx.forceCollar) ctx.forceCollar.position.set(r1, 0, 0);

          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);
          // Exact world anchor on bottom eye of forceCollar (+r1 right arm)
          const ax = r1 * cosP + 0.14 * sinP;
          const ay = 1.38 + r1 * sinP - 0.14 * cosP;
          const fLen = clamp((st.F || 30) * 0.024, 0.38, 1.25);
          const worldForceAng = phi - rad; // theta=90 => pulls straight down (-Y) clockwise!
          ctx.arrF.set([ax, ay, 0.06], [Math.cos(worldForceAng) * fLen, Math.sin(worldForceAng) * fLen, 0]);

          const perpLen = fLen * Math.sin(rad);
          const perpAng = phi - Math.PI * 0.5;
          if (perpLen > 0.14 && Math.abs(Math.cos(rad)) > 0.06) {
            ctx.arrFPerp.set([ax, ay, -0.04], [Math.cos(perpAng) * perpLen, Math.sin(perpAng) * perpLen, 0]);
          } else {
            ctx.arrFPerp.group.visible = false;
          }

          // Weight vector G under left m2 counterweight
          const gx = -r2 * cosP;
          const gy = 1.38 - r2 * sinP - 0.82 * hangerScale;
          const gLen = clamp((st.m2 || 3) * 10 * 0.024, 0.35, 1.15);
          ctx.arrG.set([gx, gy, 0.06], [0, -gLen, 0]);
        } else {
          const px1 = clamp(Number(st.x1 ?? 1.5), 0.5, 5.5);
          const px2 = clamp(Number(st.x2 ?? 4.5), 0.5, 5.5);
          const bx1 = (px1 - 3.0) * 0.72;
          const bx2 = (px2 - 3.0) * 0.72;
          const m1 = Number(st.m1 || 6);
          const m2 = Number(st.m2 || 10);
          const mBeam = Number(st.mBeam || 8);
          const M = Math.max(0.1, m1 + m2 + mBeam);
          const xcmPhys = (mBeam * 3.0 + m1 * px1 + m2 * px2) / M;
          const xcm3D = (xcmPhys - 3.0) * 0.72;
          const N2 = (M * CONST.g * xcmPhys) / 6.0;
          const N1 = M * CONST.g - N2;

          ctx.m1.visible = true;
          ctx.m2.rotation.z = 0;
          ctx.m1.scale.setScalar(clamp(0.76 + m1 * 0.025, 0.76, 1.28));
          ctx.m2.scale.setScalar(clamp(0.76 + m2 * 0.025, 0.76, 1.28));
          // Separate nearby hangers in depth without moving the load along the beam.
          const clearance = 0.23 * (ctx.m1.scale.x + ctx.m2.scale.x) + 0.02;
          const dz = Math.abs(bx2 - bx1) < clearance ? clearance / 2 : 0;
          ctx.m1.position.set(bx1, 0, dz);
          ctx.m2.position.set(bx2, 0, -dz);
          for (const hanger of [ctx.m1, ctx.m2]) {
            const offset = hanger.position.z / hanger.scale.z;
            const bracket = hanger.userData.stirrup;
            bracket.position.z = -offset / 2;
            bracket.scale.z = 1 + Math.abs(offset) / 0.40;
          }
          ctx.comMarker.position.set(xcm3D, 0.0, 0.24);
          ctx.beamGroup.rotation.z = 0;
          if (ctx.arrN1 && ctx.arrN2) {
            const totalW = M * CONST.g;
            const n1Len = clamp((N1 / totalW) * 1.35, 0.22, 1.25);
            const n2Len = clamp((N2 / totalW) * 1.35, 0.22, 1.25);
            ctx.arrN1.set([-2.16, 0.12, 0.34], [0, n1Len, 0]);
            ctx.arrN2.set([2.16, 0.12, 0.34], [0, n2Len, 0]);
          }
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.12.1.3 / 12.1.4: 1B ve 2B Momentum Çarpışmaları ──
  if (code === 'FİZ.12.1.3' || code === 'FİZ.12.1.4') {
    const is2D = code === 'FİZ.12.1.4';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera(is2D ? [0, 5.2, 5.0] : [0, 3.0, 6.2], [0, 0.62, 0], is2D ? 1.04 : 1.10);
        addBench(vp, 6.8, is2D ? 4.4 : 2.2, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        if (is2D) {
          const ironMat = pbrMat(vp, 'castIron');
          const darkMat = pbrMat(vp, 'darkSteel');
          const steelMat = pbrMat(vp, 'steel');
          const brassMat = pbrMat(vp, 'brass');
          const copperMat = pbrMat(vp, 'copper');
          const add2D = (geo, mat, x, y, z, cast = true) => {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(x, y, z);
            m.castShadow = cast;
            m.receiveShadow = true;
            root.add(m);
            return m;
          };

          add2D(vp.track(new THREE.BoxGeometry(6.54, 0.045, 4.14)), darkMat, 0, 0.0225, 0);
          addContactAO(vp, root, 0, 0.004, 0, 6.75, 4.36);
          const tableBase = add2D(vp.track(new THREE.BoxGeometry(6.3, 0.06, 3.9)), customMat(vp, { color: 0x507281, roughness: 0.7 }), 0, 0.04, 0, false);
          const railMat = ironMat;
          const rN = add2D(vp.track(new THREE.BoxGeometry(6.4, 0.14, 0.12)), railMat, 0, 0.08, -1.96);
          const rS = add2D(vp.track(new THREE.BoxGeometry(6.4, 0.14, 0.12)), railMat, 0, 0.08, 1.96);
          const rW = add2D(vp.track(new THREE.BoxGeometry(0.12, 0.14, 4.04)), railMat, -3.2, 0.08, 0);
          const rE = add2D(vp.track(new THREE.BoxGeometry(0.12, 0.14, 4.04)), railMat, 3.2, 0.08, 0);
          // 4 brass corner gussets, hex bolts & leveling feet
          const gussetGeo = vp.track(new THREE.BoxGeometry(0.24, 0.16, 0.24));
          const footGeo = vp.track(new THREE.CylinderGeometry(0.085, 0.10, 0.04, 12));
          for (const gx of [-3.20, 3.20]) {
            for (const gz of [-1.96, 1.96]) {
              add2D(gussetGeo, brassMat, gx, 0.085, gz);
              add2D(footGeo, steelMat, gx * 0.96, 0.02, gz * 0.96, false);
            }
          }
          // X and Z ruler scales along inner air-table perimeter
          add2D(vp.track(new THREE.BoxGeometry(6.0, 0.014, 0.10)), pbrMat(vp, 'ruler'), 0, 0.075, 1.84, false);
          const zRuler = add2D(vp.track(new THREE.BoxGeometry(3.6, 0.014, 0.10)), pbrMat(vp, 'ruler'), -3.08, 0.075, 0, false);
          zRuler.rotation.y = Math.PI / 2;
          // 8 brass hex rail bolts along north/south air-table rails
          const railBoltGeo = vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 6));
          for (const bx of [-2.1, -0.7, 0.7, 2.1]) {
            for (const bz of [-1.96, 1.96]) {
              add2D(railBoltGeo, brassMat, bx, 0.16, bz, false);
            }
          }
          // Left-rear air blower manifold, pressure bezel, supply hose & dual north-rail display support arms
          add2D(vp.track(new THREE.CylinderGeometry(0.24, 0.28, 0.34, 18)), darkMat, -3.48, 0.17, -1.24);
          addContactAO(vp, root, -3.48, 0.004, -1.24, 0.72, 0.72);
          const blowerGauge = add2D(vp.track(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16)), brassMat, -3.48, 0.355, -1.24);
          const intake = add2D(vp.track(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 12)), copperMat, -3.28, 0.14, -1.24);
          intake.rotation.z = Math.PI / 2;
          const hoseCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-3.48, 0.26, -1.04),
            new THREE.Vector3(-3.36, 0.34, -0.72),
            new THREE.Vector3(-3.24, 0.18, -0.45)
          ]);
          const hoseMesh = new THREE.Mesh(vp.track(new THREE.TubeGeometry(hoseCurve, 18, 0.028, 10, false)), darkMat);
          root.add(hoseMesh);
          const reticle = add2D(vp.track(new THREE.TorusGeometry(0.14, 0.012, 8, 28)), customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45 }), 0, 0.078, 0, false);
          reticle.rotation.x = Math.PI / 2;
          const tableLight = new THREE.PointLight(0x38bdf8, 0.65, 5.5);
          tableLight.position.set(0, 2.2, 0);
          root.add(tableLight);
          for (const sx of [-0.72, 0.72]) {
            add2D(vp.track(new THREE.CylinderGeometry(0.032, 0.038, 1.24, 12)), steelMat, sx, 0.72, -1.96);
            const arm = add2D(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.80, 10)), darkMat, sx, 1.34, -1.58);
            arm.rotation.x = Math.PI / 2;
          }

          const holes=new THREE.InstancedMesh(vp.track(new THREE.CircleGeometry(0.014,7).rotateX(-Math.PI/2)),pbrMat(vp,'darkSteel'),225);
          const position=new THREE.Matrix4();
          for(let j=0;j<15;j++) {
            for(let i=0;i<15;i++) {
              position.makeTranslation((i-7)*0.40,0.072,(j-7)*0.25);
              holes.setMatrixAt(j*15+i,position);
            }
          }
          root.add(holes);
          const ref=[-3.11,0.074,0,3.11,0.074,0,0,0.074,-1.88,0,0.074,1.88];
          const reference=vp.track(new THREE.BufferGeometry());
          reference.setAttribute('position',new THREE.Float32BufferAttribute(ref,3));
          root.add(new THREE.LineSegments(reference,vp.track(new THREE.LineBasicMaterial({color:0x91b5bf,toneMapped:false}))));
        } else {
          // Dedicated linear air-track bench hardware isolated to FİZ.12.1.3 (FİZ.12.1.4 untouched)
          const ironMat = pbrMat(vp, 'castIron');
          const darkMat = pbrMat(vp, 'darkSteel');
          const steelMat = pbrMat(vp, 'steel');
          const brassMat = pbrMat(vp, 'brass');
          const copperMat = pbrMat(vp, 'copper');
          const rubberMat = customMat(vp, { color: 0x182127, roughness: 0.9, metalness: 0.05 });
          const addSolid = (geo, mat, x, y, z, cast = true) => {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(x, y, z);
            m.castShadow = cast;
            m.receiveShadow = true;
            root.add(m);
            return m;
          };
          addSolid(vp.track(new THREE.BoxGeometry(6.54, 0.055, 0.92)), ironMat, 0, 0.0275, 0);
          addContactAO(vp, root, 0, 0.004, 0, 6.84, 1.22);
          const airTrack = addSolid(vp.track(new THREE.BoxGeometry(6.4, 0.075, 0.66)), darkMat, 0, 0.068, 0);
          airTrack.receiveShadow = true;
          for (const rz of [-0.22, 0.22]) {
            const gRail = addSolid(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 6.32, 12)), steelMat, 0, 0.112, rz);
            gRail.rotation.z = Math.PI / 2;
          }
          const footGeo = vp.track(new THREE.BoxGeometry(0.28, 0.04, 1.12));
          const padGeo = vp.track(new THREE.CylinderGeometry(0.06, 0.072, 0.036, 12));
          for (const fx of [-2.72, 0, 2.72]) {
            addSolid(footGeo, darkMat, fx, 0.02, 0);
            for (const fz of [-0.48, 0.48]) addSolid(padGeo, brassMat, fx, 0.048, fz, false);
          }
          const portGeo = vp.track(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 8));
          for (let i = -7; i <= 7; i++) {
            addSolid(portGeo, brassMat, i * 0.40, 0.109, 0, false);
          }
          addSolid(vp.track(new THREE.BoxGeometry(6.2, 0.015, 0.12)), pbrMat(vp, 'ruler'), 0, 0.112, 0.28, false);
          // Elastic buffered end-stop towers
          const pinGeo = vp.track(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 10));
          for (const sign of [-1, 1]) {
            addSolid(vp.track(new THREE.BoxGeometry(0.14, 0.40, 0.74)), ironMat, sign * 3.21, 0.21, 0);
            addSolid(vp.track(new THREE.BoxGeometry(0.055, 0.28, 0.58)), brassMat, sign * 3.09, 0.22, 0);
            addSolid(vp.track(new THREE.BoxGeometry(0.045, 0.24, 0.50)), rubberMat, sign * 3.04, 0.22, 0);
            for (const pz of [-0.20, 0.20]) {
              const p = addSolid(pinGeo, steelMat, sign * 3.14, 0.22, pz, false);
              p.rotation.z = Math.PI / 2;
            }
          }
          // Twin overhead optical photogate timing arches
          for (const [gx, ledHex] of [[-1.65, 0x10b981], [1.65, 0x38bdf8]]) {
            const ledMat = customMat(vp, { color: ledHex, emissive: ledHex, emissiveIntensity: 0.85, roughness: 0.2 });
            for (const gz of [-0.40, 0.40]) {
              addSolid(vp.track(new THREE.BoxGeometry(0.085, 0.78, 0.085)), darkMat, gx, 0.42, gz);
              const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.026, 10, 8)), ledMat);
              led.position.set(gx, 0.36, gz * 0.84);
              root.add(led);
            }
            addSolid(vp.track(new THREE.BoxGeometry(0.10, 0.068, 0.92)), brassMat, gx, 0.83, 0);
          }
          // Rear-left compressed-air supply blower housing & intake manifold pipe
          addSolid(vp.track(new THREE.CylinderGeometry(0.24, 0.26, 0.38, 22)), ironMat, -2.85, 0.20, -0.76);
          const grill = addSolid(vp.track(new THREE.TorusGeometry(0.18, 0.026, 8, 22)), brassMat, -2.85, 0.40, -0.76, false);
          grill.rotation.x = Math.PI / 2;
          const hose = addSolid(vp.track(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 12)), copperMat, -2.85, 0.14, -0.48);
          hose.rotation.x = Math.PI / 2;
          addContactAO(vp, root, -2.85, 0.004, -0.76, 0.68, 0.68);
          // Dual rear riser stanchions carrying the digital momentum readout
          for (const sx of [-0.72, 0.72]) {
            addSolid(vp.track(new THREE.CylinderGeometry(0.10, 0.12, 0.055, 14)), ironMat, sx, 0.028, -1.22);
            addSolid(vp.track(new THREE.CylinderGeometry(0.032, 0.04, 1.28, 12)), steelMat, sx, 0.68, -1.22);
          }
        }

        const makeGlider = (colHex) => {
          const grp = new THREE.Group();
          if (is2D) {
            const skirt = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.355, 0.37, 0.045, 24)), pbrMat(vp, 'darkSteel'));
            skirt.position.y = -0.068;
            skirt.castShadow = true;
            skirt.receiveShadow = true;
            const body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.34, 0.16, 24)), customMat(vp, { color: colHex, roughness: 0.26, metalness: 0.42 }));
            body.position.y = 0.02;
            body.castShadow = true;
            body.receiveShadow = true;
            const rim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.32, 0.025, 8, 24)), pbrMat(vp, 'brass'));
            rim.rotation.x = Math.PI / 2;
            rim.position.y = 0.09;
            const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.19, 0.04, 18)), pbrMat(vp, 'copper'));
            collar.position.y = 0.115;
            collar.castShadow = true;
            const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.12, 0.06, 16)), pbrMat(vp, 'steel'));
            cap.position.y = 0.145;
            cap.castShadow = true;
            const led = new THREE.Mesh(
              vp.track(new THREE.SphereGeometry(0.038, 10, 8)),
              customMat(vp, { color: 0xfef08a, emissive: colHex, emissiveIntensity: 0.85, roughness: 0.2 })
            );
            led.position.y = 0.185;
            addContactAO(vp, grp, 0, -0.095, 0, 0.82, 0.82);
            grp.add(skirt, body, rim, collar, cap, led);
          } else {
            const darkMat = pbrMat(vp, 'darkSteel');
            const steelMat = pbrMat(vp, 'steel');
            const brassMat = pbrMat(vp, 'brass');
            const copperMat = pbrMat(vp, 'copper');
            const addG = (geo, mat, x, y, z, cast = true) => {
              const m = new THREE.Mesh(geo, mat);
              m.position.set(x, y, z);
              m.castShadow = cast;
              m.receiveShadow = true;
              grp.add(m);
              return m;
            };
            addG(vp.track(new THREE.BoxGeometry(0.74, 0.29, 0.52)), customMat(vp, { color: colHex, roughness: 0.26, metalness: 0.40 }), 0, 0.02, 0);
            addG(vp.track(new THREE.BoxGeometry(0.78, 0.09, 0.59)), darkMat, 0, -0.115, 0);
            for (const sz of [-0.275, 0.275]) addG(vp.track(new THREE.BoxGeometry(0.72, 0.04, 0.026)), brassMat, 0, 0.04, sz, false);
            addG(vp.track(new THREE.CylinderGeometry(0.13, 0.14, 0.055, 18)), brassMat, 0, 0.19, 0);
            addG(vp.track(new THREE.CylinderGeometry(0.048, 0.052, 0.16, 14)), steelMat, 0, 0.25, 0);
            addG(vp.track(new THREE.BoxGeometry(0.32, 0.16, 0.022)), darkMat, 0, 0.24, -0.22);
            const bumper = addG(vp.track(new THREE.CylinderGeometry(0.058, 0.058, 0.84, 14)), steelMat, 0, 0, 0);
            bumper.rotation.z = Math.PI / 2;
            const discGeo = vp.track(new THREE.CylinderGeometry(0.115, 0.115, 0.035, 18));
            for (const side of [-0.425, 0.425]) {
              const d = addG(discGeo, copperMat, side, 0, 0);
              d.rotation.z = Math.PI / 2;
            }
            addContactAO(vp, grp, 0, -0.155, 0, 0.96, 0.72);
          }
          return grp;
        };

        const p1 = makeGlider(0x3b82f6);
        const p2 = makeGlider(0xef4444);
        const p3 = makeGlider(0x10b981);
        p3.visible = false;
        root.add(p1, p2, p3);
        const colors=[0x2581ef,0xe64e3d,0x00af7f];
        const vectors=colors.map(color=>vp.makeArrow3D(color,0.025,{overlay:true}));
        const trails=is2D ? colors.map(color=>vp.makeTrail3D(144,color)) : null;
        const meter=addInstrumentDisplay(vp,root,[0,1.58,-1.18],2.54,0.72);
        if (!is2D) {
          const trackLight = new THREE.PointLight(0x38bdf8, 0.55, 4.5);
          trackLight.position.set(0, 2.2, 1.2);
          root.add(trackLight);
        }
        return { root, p1, p2, p3, vectors, meter, trails };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.p1) return;
        const s1 = clamp(0.75 + Number(st.m1 || 2) * 0.11, 0.75, 1.35);
        const s2 = clamp(0.75 + Number(st.m2 || 2) * 0.11, 0.75, 1.35);
        const meshes = [ctx.p1, ctx.p2, ctx.p3];
        const bodies = is2D ? [st.p1, st.p2, st.p3] : null;
        // Air table inner dimensions are 6.28 × 3.80 for a 9.2 m × 5.6 m field.
        // Contact radii come from the outer skirt, not the coloured top plate.
        if (is2D) {
          // Rebuild from the shared history, not from the number of rendered frames.
          ctx.trails.forEach((trail,i)=>{
            trail.reset();
            for (const pt of st.trails[i]) trail.push(pt.x*.66,.079,-pt.y*.66);
          });
          const visibleCount = st.mode !== 'explosion' ? 2 : st.exploded ? 3 : 1;
          meshes.forEach((mesh,i) => {
            mesh.visible = i < visibleCount;
            const p = bodies[i];
            if (!p) return;
            const size = 0.66 * [st.r1,st.r2,st.r3][i] / 0.37;
            const height = [s1,s2,1][i];
            mesh.scale.set(size, height, size);
            mesh.position.set(0.66*p.x, 0.075 + 0.0905*height, -0.66*p.y);
          });
        } else {
          // ±6.2 m plus half the longest glider must clear the rubber stops at ±3.0175.
          ctx.p3.visible = false;
          for (const [mesh,m,x,height] of [[ctx.p1,st.m1,st.x1,s1],[ctx.p2,st.m2,st.x2,s2]]) {
            mesh.scale.set(0.43*gliderLength(m)/0.885, height, 1);
            mesh.position.set(0.43*x, 0.136 + 0.16*height, 0);
          }
        }
        if (ctx.vectors) {
          // Match the 2D lesson: disc velocities, but linear momenta on the air track.
          // Use one factor for the entire set so directions and relative lengths survive.
          const arrows = is2D ? bodies.map(p=>p && [p.vx,-p.vy]) :
            [[st.m1*st.v1,0],[st.m2*st.v2,0]];
          const peak = Math.max(0,...arrows.map(a=>a ? Math.hypot(...a) : 0));
          const factor = Math.min(is2D ? 0.18 : 0.10, 1.35 / (peak || 1));
          meshes.forEach((mesh,i)=>{
            const a = arrows[i];
            const {x,y,z} = mesh.position;
            const above = y + (is2D ? 0.24 : 0.36) * mesh.scale.y;
            ctx.vectors[i].set([x,above,z],a && mesh.visible
              ? [a[0]*factor,0,a[1]*factor] : [0,0,0]);
          });
          const [m1,m2,m3]=[st.m1,st.m2,"m3" in st ? st.m3 : 0];
          const px=is2D ? m1*st.p1.vx+m2*st.p2.vx+m3*(st.p3?.vx||0) : m1*st.v1+m2*st.v2;
          const py=is2D ? m1*st.p1.vy+m2*st.p2.vy+m3*(st.p3?.vy||0) : 0;
          const values=[fmt(Math.abs(px)<1e-8?0:px,2),fmt(Math.abs(py)<1e-8?0:py,2)];
          const advanced = !is2D && st.activeScreen==='advanced';
          const title = advanced ? `e = ${fmt(st.e,1)}   ·   Δt = ${st.contactMs} ms` :
            is2D ? 'Toplam momentum bileşenleri' : 'Toplam çizgisel momentum';
          const reading = is2D ? `pₓ = ${values[0]} · pᵧ = ${values[1]} kg·m/s` :
            advanced && st.plotMode==='impulse' ?
              `|J| = ${fmt(st.impulseJ,2)} N·s  ·  Fₒᵣₜ = ${fmt(1000*st.impulseJ/st.contactMs,0)} N` :
              advanced ? `p = ${values[0]} kg·m/s  ·  Eₖ = ${sim.measure(st).metrics[4].value} J` :
              `${values[0]} kg·m/s`;
          ctx.meter.paint(title+reading,g=>{
            g.fillStyle='#d3f5ee';
            g.font='600 35px system-ui';
            g.fillText(title,24,56,464);
            g.fillStyle='#8be8e4';
            g.font='600 37px system-ui';
            g.fillText(reading,24,111,464);
          });
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.12.2.2 / 12.2.3 / 12.2.4: Hooke Yayı, Esneklik Enerjisi & Sürtünme Isısı ──
  if (code === 'FİZ.12.2.2' || code === 'FİZ.12.2.3' || code === 'FİZ.12.2.4') {
    const isFric = code === 'FİZ.12.2.4';
    const isLaunch = code === 'FİZ.12.2.3';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([0, 3.0, 6.0], [0, 0.6, 0]);
        addBench(vp, 7.2, 2.6, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const wall = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 1.45, 1.45)), pbrMat(vp, 'castIron'));
        wall.position.set(-2.9, 0.725, 0);
        wall.castShadow = true;
        wall.receiveShadow = true;
        wall.visible = !isFric;
        const wallAnchor = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.10, 0.14, 16)), pbrMat(vp, 'brass'));
        wallAnchor.rotation.z = Math.PI / 2;
        wallAnchor.position.set(-2.74, 0.5, 0);
        wallAnchor.castShadow = true;
        wallAnchor.visible = !isFric;

        const ruler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.8, 0.015, 0.14)), pbrMat(vp, 'ruler'));
        ruler.position.set(0.1, isFric ? 0.088 : 0.056, isFric ? 0.56 : 0.58);

        let gauge = null;
        let tempGauge = null;
        let heatWake = null;
        let heatWakeMat = null;
        let skidGlowMat = null;
        if (!isFric) {
          const ironMat = pbrMat(vp, 'castIron');
          const darkMat = pbrMat(vp, 'darkSteel');
          const steelMat = pbrMat(vp, 'steel');
          const brassMat = pbrMat(vp, 'brass');
          const rubberMat = customMat(vp, { color: 0x182127, roughness: 0.9, metalness: 0.05 });
          const addSP = (geo, mat, x, y, z, cast = true) => {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(x, y, z);
            m.castShadow = cast;
            m.receiveShadow = true;
            root.add(m);
            return m;
          };
          // Linear spring test-bed baseplate, twin guide rails, leveling pads & end-stop bumper
          addSP(vp.track(new THREE.BoxGeometry(6.32, 0.05, 1.44)), ironMat, 0.12, 0.025, 0);
          addContactAO(vp, root, 0.12, 0.004, 0, 6.56, 1.68);
          for (const rz of [-0.44, 0.44]) {
            const rail = addSP(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 5.90, 12)), steelMat, 0.18, 0.068, rz);
            rail.rotation.z = Math.PI / 2;
          }
          const footGeo = vp.track(new THREE.CylinderGeometry(0.075, 0.09, 0.04, 12));
          for (const fx of [-2.85, 0.15, 3.05]) {
            for (const fz of [-0.62, 0.62]) addSP(footGeo, brassMat, fx, 0.02, fz, false);
          }
          // Anchor wall gussets, flange bolts, dial gauge bracket & right end-stop bumper
          for (const gz of [-0.52, 0.52]) {
            addSP(vp.track(new THREE.BoxGeometry(0.24, 0.48, 0.10)), darkMat, -2.68, 0.28, gz);
          }
          const boltGeo = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 6));
          for (const bz of [-0.56, 0.56]) {
            addSP(boltGeo, steelMat, -2.90, 1.46, bz, false);
          }
          addSP(vp.track(new THREE.BoxGeometry(0.14, 0.44, 1.18)), ironMat, 3.16, 0.27, 0);
          addSP(vp.track(new THREE.BoxGeometry(0.06, 0.34, 0.96)), rubberMat, 3.06, 0.27, 0);
          if (isLaunch) {
            // Equilibrium optical gate arch at x = 0 & dual rear riser stanchions for digital readout
            const ledMat = customMat(vp, { color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.85, roughness: 0.2 });
            for (const gz of [-0.58, 0.58]) {
              addSP(vp.track(new THREE.BoxGeometry(0.08, 0.88, 0.08)), darkMat, 0, 0.48, gz);
              addSP(vp.track(new THREE.SphereGeometry(0.028, 10, 8)), ledMat, 0, 0.42, gz * 0.84, false);
              addSP(vp.track(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12)), brassMat, 0, 0.94, gz, false);
              const lensRing = addSP(vp.track(new THREE.TorusGeometry(0.038, 0.01, 8, 16)), brassMat, 0, 0.42, gz * 0.84, false);
              lensRing.rotation.x = Math.PI / 2;
            }
            addSP(vp.track(new THREE.BoxGeometry(0.10, 0.07, 1.28)), brassMat, 0, 0.94, 0);
            addSP(vp.track(new THREE.BoxGeometry(0.04, 0.02, 1.12)), brassMat, 0, 0.056, 0, false);
            for (const sx of [0.42, 1.62]) {
              addSP(vp.track(new THREE.CylinderGeometry(0.085, 0.10, 0.05, 14)), ironMat, sx, 0.025, -0.78);
              addContactAO(vp, root, sx, 0.004, -0.78, 0.28, 0.28);
              addSP(vp.track(new THREE.CylinderGeometry(0.032, 0.038, 0.96, 12)), steelMat, sx, 0.52, -0.78);
            }
            const crossBar = addSP(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 1.32, 12)), steelMat, 1.02, 0.98, -0.78);
            crossBar.rotation.z = Math.PI / 2;
            const gateLight = new THREE.PointLight(0x10b981, 0.65, 3.6);
            gateLight.position.set(0, 1.05, 0.45);
            root.add(gateLight);
          }
          addContactAO(vp, root, -2.9, 0.054, 0, 0.6, 1.6);
          gauge = addDialGauge(vp, root, -2.9, 1.15, 0.76, 0.30, 0);
          if (!isLaunch) {
            // Wall flange plate, 4 corner bolts, dial gauge bracket & equilibrium zero marker
            const wallPlate = addSP(vp.track(new THREE.BoxGeometry(0.04, 0.38, 0.38)), brassMat, -2.75, 0.50, 0);
            wallPlate.castShadow = false;
            const plateBoltGeo = vp.track(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6));
            for (const [py, pz] of [[0.36, -0.12], [0.64, -0.12], [0.36, 0.12], [0.64, 0.12]]) {
              const pb = addSP(plateBoltGeo, steelMat, -2.73, py, pz, false);
              pb.rotation.z = Math.PI / 2;
            }
            addSP(vp.track(new THREE.BoxGeometry(0.14, 0.10, 0.36)), darkMat, -2.90, 1.15, 0.58);
            addSP(vp.track(new THREE.TorusGeometry(0.31, 0.022, 8, 24)), brassMat, -2.90, 1.15, 0.77, false);
            addSP(vp.track(new THREE.BoxGeometry(0.05, 0.03, 1.18)), brassMat, 0, 0.06, 0, false);
            for (const mz of [-0.54, 0.54]) {
              addSP(vp.track(new THREE.CylinderGeometry(0.028, 0.036, 0.11, 12)), brassMat, 0, 0.10, mz);
            }
          }
        }

        const spring = makeHelixSpring(vp, 8, 0.22, 0.025, 0x94a3b8);
        spring.rotation.z = Math.PI / 2;
        spring.visible = !isFric;

        const heatPadMat = customMat(vp, { color: 0x334155, emissive: 0xf97316, emissiveIntensity: 0, roughness: 0.42, metalness: 0.35 });
        const heatPad = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.08, 1.2)), heatPadMat);
        heatPad.position.y = 0.04;
        heatPad.receiveShadow = true;
        heatPad.visible = isFric;

        const blk = new THREE.Group();
        const blkBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.74, 0.54, 0.74)), customMat(vp, { color: 0x2563eb, roughness: 0.28, metalness: 0.35 }));
        blkBody.castShadow = true;
        blkBody.receiveShadow = true;
        const blkSkid = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.78, 0.08, 0.78)), pbrMat(vp, 'brass'));
        blkSkid.position.y = -0.26;
        blkSkid.castShadow = true;
        blkSkid.receiveShadow = true;
        const blkCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.16, 0.10, 18)), pbrMat(vp, 'brass'));
        blkCap.position.y = 0.32;
        blkCap.castShadow = true;
        blk.add(blkBody, blkSkid, blkCap);
        if (!isFric) {
          const waist = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.765, 0.075, 0.765)), pbrMat(vp, 'darkSteel'));
          waist.castShadow = true;
          const hook = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.085, 0.02, 8, 18)), pbrMat(vp, 'steel'));
          hook.position.set(-0.40, 0.14, 0);
          hook.rotation.y = Math.PI / 2;
          const rivetGeo = vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 6));
          for (const [rx, rz] of [[-0.27, -0.27], [0.27, -0.27], [-0.27, 0.27], [0.27, 0.27]]) {
            const rv = new THREE.Mesh(rivetGeo, pbrMat(vp, 'brass'));
            rv.position.set(rx, 0.28, rz);
            blk.add(rv);
          }
          blk.add(waist, hook);
        }
        const blkAO = addContactAO(vp, root, 0, isFric ? 0.084 : 0.054, 0, 1.05, 1.05);

        if (isFric) {
          // Dedicated tribometer bench hardware isolated to FİZ.12.2.4
          const fricRig = new THREE.Group();
          const ironMat = pbrMat(vp, 'castIron');
          const darkMat = pbrMat(vp, 'darkSteel');
          const steelMat = pbrMat(vp, 'steel');
          const brassMat = pbrMat(vp, 'brass');
          const copperMat = pbrMat(vp, 'copper');
          const rubberMat = customMat(vp, { color: 0x182127, roughness: 0.9, metalness: 0.05 });
          const addSolid = (geo, mat, x, y, z, parent = fricRig, cast = true) => {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(x, y, z);
            m.castShadow = cast;
            m.receiveShadow = true;
            parent.add(m);
            return m;
          };
          // Cast-iron bedplate, guide curb rails, bevel runner strips, bolts & copper cooling fins
          addSolid(vp.track(new THREE.BoxGeometry(5.98, 0.06, 1.62)), ironMat, 0.02, 0.03, 0);
          addContactAO(vp, fricRig, 0.02, 0.004, 0, 6.28, 1.88);
          const boltGeo = vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 6));
          for (const rz of [-0.67, 0.67]) {
            addSolid(vp.track(new THREE.BoxGeometry(5.68, 0.10, 0.09)), steelMat, 0.02, 0.09, rz);
            addSolid(vp.track(new THREE.BoxGeometry(5.62, 0.025, 0.032)), brassMat, 0.02, 0.148, rz * 0.93, fricRig, false);
            for (const bx of [-2.45, -1.45, -0.45, 0.55, 1.55, 2.55]) {
              addSolid(boltGeo, darkMat, bx, 0.15, rz, fricRig, false);
            }
          }
          const finGeo = vp.track(new THREE.BoxGeometry(0.06, 0.095, 0.13));
          for (const fx of [-2.4, -1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8, 2.4]) {
            addSolid(finGeo, copperMat, fx, 0.055, 0.82, fricRig, false);
            addSolid(finGeo, copperMat, fx, 0.055, -0.82, fricRig, false);
          }
          // Glowing thermal friction wake trailing behind sliding block
          heatWakeMat = customMat(vp, {
            color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0,
            transparent: true, opacity: 0.72, roughness: 0.25, depthWrite: false
          });
          heatWake = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1, 0.012, 0.72)), heatWakeMat);
          heatWake.position.set(-2.4, 0.083, 0);
          fricRig.add(heatWake);
          // Left optical photogate launch arch & solenoid release shoe
          const ledMat = customMat(vp, { color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.85, roughness: 0.2 });
          for (const gz of [-0.66, 0.66]) {
            addSolid(vp.track(new THREE.BoxGeometry(0.11, 0.78, 0.11)), darkMat, -2.48, 0.51, gz);
            const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.03, 10, 8)), ledMat);
            led.position.set(-2.48, 0.42, gz * 0.88);
            fricRig.add(led);
          }
          addSolid(vp.track(new THREE.BoxGeometry(0.13, 0.09, 1.48)), brassMat, -2.48, 0.92, 0);
          addSolid(vp.track(new THREE.BoxGeometry(0.16, 0.34, 0.62)), ironMat, -2.89, 0.22, 0);
          // Right elastomeric shock bumper stop with twin recoil guide rods
          addSolid(vp.track(new THREE.BoxGeometry(0.16, 0.52, 1.26)), ironMat, 2.91, 0.31, 0);
          addSolid(vp.track(new THREE.BoxGeometry(0.07, 0.38, 1.02)), brassMat, 2.74, 0.31, 0);
          addSolid(vp.track(new THREE.BoxGeometry(0.06, 0.34, 0.94)), rubberMat, 2.68, 0.31, 0);
          const rodGeo = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 12));
          for (const rz of [-0.36, 0.36]) {
            const rod = addSolid(rodGeo, steelMat, 2.81, 0.31, rz);
            rod.rotation.z = Math.PI / 2;
          }
          // Rear IR pyrometer sensor mast & analog temperature dial gauge
          const px = -0.35;
          const pz = -1.04;
          addSolid(vp.track(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 20)), ironMat, px, 0.035, pz);
          addContactAO(vp, fricRig, px, 0.004, pz, 0.70, 0.70);
          addSolid(vp.track(new THREE.CylinderGeometry(0.042, 0.052, 1.26, 14)), steelMat, px, 0.68, pz - 0.04);
          const irBody = addSolid(vp.track(new THREE.BoxGeometry(0.20, 0.18, 0.28)), darkMat, px, 0.86, pz + 0.12);
          irBody.rotation.x = 0.58;
          const irLens = addSolid(vp.track(new THREE.TorusGeometry(0.068, 0.018, 8, 20)), copperMat, px, 0.77, pz + 0.24, fricRig, false);
          irLens.rotation.x = 0.58;
          tempGauge = addDialGauge(vp, fricRig, px, 1.24, pz + 0.06, 0.26, 0);
          // Dual steel stanchion legs behind digital energy readout
          for (const sx of [0.42, 1.62]) {
            addSolid(vp.track(new THREE.CylinderGeometry(0.032, 0.038, 0.94, 12)), steelMat, sx, 0.52, -0.78);
            addSolid(vp.track(new THREE.CylinderGeometry(0.085, 0.10, 0.05, 14)), ironMat, sx, 0.025, -0.78);
          }
          // Extra detail fasteners, waist trim & glowing brass skid indicator on sliding block
          addSolid(vp.track(new THREE.BoxGeometry(0.765, 0.085, 0.765)), darkMat, 0, 0, 0, blk);
          const clevis = addSolid(vp.track(new THREE.TorusGeometry(0.095, 0.022, 8, 20)), steelMat, 0, 0.42, 0, blk);
          clevis.rotation.y = Math.PI / 2;
          for (const [bx, bz] of [[-0.27, -0.27], [0.27, -0.27], [-0.27, 0.27], [0.27, 0.27]]) {
            addSolid(boltGeo, steelMat, bx, 0.282, bz, blk, false);
          }
          skidGlowMat = customMat(vp, { color: 0xf59e0b, emissive: 0xea580c, emissiveIntensity: 0, roughness: 0.28, metalness: 0.45 });
          const skidRim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.80, 0.032, 0.80)), skidGlowMat);
          skidRim.position.y = -0.285;
          blk.add(skidRim);
          root.add(fricRig);
        }

        root.add(wall, wallAnchor, ruler, spring, heatPad, blk);
        if (!isFric && typeof vp.registerDragHandle3D === 'function') {
          if (code === 'FİZ.12.2.2') {
            vp.registerDragHandle3D(blk, {
              id: 'hookeDispX',
              controlId: 'x',
              label: 'Uzanım (x)',
              unit: 'm',
              axis: 'x',
              min: -0.6,
              max: 0.6,
              step: 0.02,
              onDrag: (pt) => clamp(Math.round((pt.x / 1.4) * 50) / 50, -0.6, 0.6)
            });
          } else {
            vp.registerDragHandle3D(blk, {
              id: 'springCompX0',
              controlId: 'x0',
              label: 'Sıkışma (x₀)',
              unit: 'm',
              axis: 'x',
              min: 0.1,
              max: 0.7,
              step: 0.05,
              onDrag: (pt) => clamp(Math.round((-pt.x / 1.02) * 20) / 20, 0.1, 0.7)
            });
          }
        }
        const arr = vp.makeArrow3D(0xef4444, 0.036);
        const speed = isFric ? vp.makeArrow3D(0x3b82f6, 0.032) : null;
        const readout = isFric || isLaunch
          ? addInstrumentDisplay(vp, root, [1.02, 1.32, -0.72], 2.12, 0.72)
          : null;
        const forceLight = (!isFric && !isLaunch) ? new THREE.PointLight(0x38bdf8, 0.45, 3.4) : null;
        if (forceLight) {
          forceLight.position.set(0, 1.25, 0.85);
          root.add(forceLight);
        }
        if (isFric) {
          const fricLight = new THREE.PointLight(0xf97316, 0.55, 4.5);
          fricLight.position.set(0, 2.0, 1.0);
          root.add(fricLight);
        }
        return { root, spring, blk, blkAO, heatPadMat, heatWake, heatWakeMat, skidGlowMat, gaugeNeedle: gauge?.needle, tempNeedle: tempGauge?.needle, arr, speed, readout, forceLight };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.blk) return;
        if (isFric) {
          const { fk, dStop, xPhys, vCurr, ek0, ek, eHeat } = sim._frictionSlide(st);
          const dScale = 4.8 / Math.max(12, dStop * 1.18);
          const bx = -2.4 + xPhys * dScale;
          const mSc = clamp(0.8 + st.m * 0.07, 0.8, 1.35);
          ctx.blk.scale.setScalar(mSc);
          ctx.blk.position.set(bx, 0.38 * mSc, 0);
          if (ctx.blkAO) ctx.blkAO.position.x = bx;
          const heatFrac = ek0 > 1e-6 ? clamp(eHeat / ek0, 0, 1) : 0;
          ctx.heatPadMat.emissiveIntensity = heatFrac * 0.82;
          if (ctx.heatWake && ctx.heatWakeMat) {
            const wakeLen = Math.max(0.02, bx + 2.4);
            ctx.heatWake.scale.set(wakeLen, 1, mSc);
            ctx.heatWake.position.x = -2.4 + wakeLen * 0.5;
            ctx.heatWakeMat.emissiveIntensity = heatFrac * 1.25;
            ctx.heatWakeMat.opacity = clamp(0.12 + heatFrac * 0.68, 0, 0.82);
          }
          if (ctx.skidGlowMat) ctx.skidGlowMat.emissiveIntensity = heatFrac * 1.05;
          if (ctx.tempNeedle) ctx.tempNeedle.rotation.z = 2.0 - heatFrac * 4.0;
          ctx.arr.set([bx - 0.4 * mSc, 0.38 * mSc, 0], [vCurr > 0 ? -Math.min(fk * 0.045, 1.4) : 0, 0, 0]);
          ctx.speed?.set([bx, 0.88 * mSc, 0], [vCurr * 0.095, 0, 0]);
          showEnergyReadout(ctx.readout, 'Kinetik', ek, 'Isıl', eHeat);
        } else {
          const { xPhys, springEnd, ep, ek } = isLaunch ? sim._springLaunch(st) : { xPhys: st.x, springEnd: st.x };
          if (isLaunch) showEnergyReadout(ctx.readout, 'Esneklik', ep, 'Kinetik', ek);
          const sceneScale = isLaunch ? 1.02 : 1.4;
          const bx = xPhys * sceneScale;
          const kNorm = clamp(st.k / 100, 0.4, 2.5);
          const spLen = springEnd * sceneScale + 2.78 - 0.38;
          ctx.spring.scale.set(0.75 + kNorm * 0.22, spLen, 0.75 + kNorm * 0.22);
          ctx.spring.position.set(-2.78 + spLen * 0.5, 0.5, 0);
          const mSc = isLaunch ? clamp(0.8 + (Number(st.m) || 2) * 0.07, 0.8, 1.35) : 1;
          ctx.blk.scale.setScalar(mSc);
          ctx.blk.position.set(bx, 0.36 * mSc, 0);
          if (ctx.blkAO) ctx.blkAO.position.x = bx;
          const force = -st.k * springEnd;
          if (ctx.gaugeNeedle) ctx.gaugeNeedle.rotation.z = clamp(-force * 0.009, -1.35, 1.35);
          if (ctx.forceLight) {
            ctx.forceLight.position.x = bx;
            ctx.forceLight.intensity = clamp(0.28 + Math.abs(force) * 0.008, 0.25, 1.15);
            ctx.forceLight.color.setHex(force >= 0 ? 0x38bdf8 : 0xf97316);
          }
          ctx.arr.set([bx, 0.82, 0], [clamp(force * 0.01, -1.5, 1.5), 0, 0]);
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.12.2.6: Mekanik Sistemlerin Verimi (Eğik Düzlem / Palanga) ──
  if (code === 'FİZ.12.2.6') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.6, 3.0, 5.6], [0, 1.1, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        const ramp = new THREE.Group();
        const plank = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.2, 0.14, 1.4)), pbrMat(vp, 'walnut'));
        plank.castShadow = true;
        plank.receiveShadow = true;
        const rampScale = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.0, 0.015, 0.14)), pbrMat(vp, 'ruler'));
        rampScale.position.set(0, 0.078, 0.58);
        const blkR = new THREE.Group();
        const blkRBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.65, 0.42, 0.65)), customMat(vp, { color: 0x3b82f6, roughness: 0.3 }));
        blkRBody.castShadow = true;
        const blkRTrim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.68, 0.06, 0.68)), pbrMat(vp, 'brass'));
        blkRTrim.position.y = -0.20;
        blkR.add(blkRBody, blkRTrim);
        blkR.position.set(0, 0.30, 0);
        const friction = vp.makeArrow3D(0xef4444, 0.036);
        ramp.add(plank, rampScale, blkR, friction.group);
        inclinedRail(vp,ramp,blkR);
        const rampFeet = new THREE.Group();
        const legGeometry = vp.track(new THREE.BoxGeometry(0.12, 1, 0.12));
        const legMaterial = pbrMat(vp, 'darkSteel');
        const rampLegs = [-1.64, 1.64].flatMap(x => [-0.53, 0.53].map(z => {
          const leg = new THREE.Mesh(legGeometry, legMaterial);
          const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.38, 0.06, 0.32)), legMaterial);
          foot.position.y = 0.03;
          foot.position.z = z;
          leg.castShadow = true;
          rampFeet.add(foot, leg);
          return { x, z, leg, foot };
        }));

        // Gantry frame & grooved brass pulley for pulley mode
        const pulleyGrp = new THREE.Group();
        const gBaseL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.52, 0.10, 0.72)), pbrMat(vp, 'castIron'));
        gBaseL.position.set(-1.1, 0.05, 0);
        const gBaseR = gBaseL.clone();
        gBaseR.position.x = 1.1;
        const gColL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.065, 2.55, 16)), pbrMat(vp, 'steel'));
        gColL.position.set(-1.1, 1.32, 0);
        const gColR = gColL.clone();
        gColR.position.x = 1.1;
        const gBeam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.45, 0.12, 0.24)), pbrMat(vp, 'castIron'));
        gBeam.position.set(0, 2.58, 0);
        addContactAO(vp, pulleyGrp, -1.1, 0.004, 0, 0.75, 0.9);
        addContactAO(vp, pulleyGrp, 1.1, 0.004, 0, 0.75, 0.9);

        const pulleyTop = new THREE.Group();
        pulleyTop.rotation.x = Math.PI / 2;
        pulleyTop.position.set(0, 2.28, 0);
        const pFl1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24)), pbrMat(vp, 'brass'));
        pFl1.position.y = -0.20;
        const pFl2 = pFl1.clone();
        pFl2.position.y = 0.20;
        const pCore = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 22)), pbrMat(vp, 'darkSteel'));
        pulleyTop.add(pFl1, pFl2, pCore);

        const pulleyBot = new THREE.Group();
        pulleyBot.rotation.x = Math.PI / 2;
        pulleyBot.position.set(0, 1.0, 0);
        const pbFl1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.25, 0.25, 0.035, 22)), pbrMat(vp, 'brass'));
        pbFl1.position.y = -0.17;
        const pbFl2 = pbFl1.clone();
        pbFl2.position.y = 0.17;
        const pbCore = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.19, 0.19, 0.30, 20)), pbrMat(vp, 'darkSteel'));
        pulleyBot.add(pbFl1, pbFl2, pbCore);

        const blkP = new THREE.Group();
        addCalibratedMass(vp, blkP, 0, -0.25, 0, 0.66, 0.50, 0.66, 0x10b981);
        blkP.position.set(0, 0.9, 0);
        const ropeGeo = vp.track(new THREE.CylinderGeometry(0.024, 0.024, 1, 10));
        const ropeMat = makeCordMat(vp, 0x1e293b);
        const strands = Array.from({ length: 6 }, () => {
          const s = new THREE.Mesh(ropeGeo, ropeMat);
          pulleyGrp.add(s);
          return s;
        });
        const effortCord = new THREE.Mesh(ropeGeo, customMat(vp, { color: 0xef4444, roughness: 0.45 }));
        pulleyGrp.add(gBaseL, gBaseR, gColL, gColR, gBeam, pulleyTop, pulleyBot, blkP, effortCord);

        const rigLight = new THREE.PointLight(0xf59e0b, 0.55, 4.5);
        rigLight.position.set(0, 2.1, 1.1);
        root.add(ramp, rampFeet, pulleyGrp, rigLight);
        return { root, ramp, rampFeet, rampLegs, friction, blkR, pulleyGrp, pulleyTop, pulleyBot, blkP, strands, effortCord, rigLight };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.ramp) return;
        const isInc = st.system !== 'pulley';
        const mSc = clamp(0.76 + Number(st.m || 10) * 0.028, 0.76, 1.32);
        const ph = clamp(Number(st.phase ?? 0), 0, 1);
        ctx.ramp.visible = isInc;
        ctx.rampFeet.visible = isInc;
        if (ctx.pulleyGrp) ctx.pulleyGrp.visible = !isInc;
        if (isInc) {
          const rad = deg2rad(st.theta || 30);
          ctx.ramp.rotation.z = rad;
          ctx.ramp.position.set(0, 0.1 + Math.sin(rad) * 2.1, 0);
          for (const { x, z, leg, foot } of ctx.rampLegs) {
            const worldX = Math.cos(rad) * x;
            const height = ctx.ramp.position.y + x * Math.sin(rad) - 0.07 * Math.cos(rad);
            leg.scale.y = Math.max(0.03, height - 0.05);
            leg.position.set(worldX, (height + 0.05) / 2, z);
            foot.position.x = worldX;
          }
          if (ctx.blkR) {
            ctx.blkR.scale.setScalar(mSc);
            ctx.blkR.position.set(-1.35 + ph * 2.7, 0.07 + 0.23 * mSc, 0);
            const frictionN = st.mu * st.m * CONST.g * Math.cos(rad);
            ctx.friction.set([ctx.blkR.position.x, 0.12, 0.50], [-frictionN * 0.015, 0, 0]);
          }
        } else {
          const n = clamp(Math.round(Number(st.nRopes ?? 4)), 2, 6);
          const py = 0.55 + ph * 0.92;
          ctx.blkP.scale.setScalar(mSc);
          ctx.blkP.position.y = py;
          const topY = 2.28;
          const botPulleyY = py + 0.24 * mSc + 0.20;
          if (ctx.pulleyBot) {
            ctx.pulleyBot.position.set(0, botPulleyY, 0);
            ctx.pulleyBot.rotation.y = -ph * 4.2;
          }
          ctx.pulleyTop.rotation.y = ph * 4.2;
          if (ctx.strands) {
            ctx.strands.forEach((strand, i) => {
              const vis = i < n;
              strand.visible = vis;
              if (!vis) return;
              const rx = -0.22 + (i / Math.max(1, n - 1)) * 0.44;
              orientCylinderSegment(vp.THREE, strand, rx, topY, 0, rx * 0.88, botPulleyY, 0, 1);
            });
          }
          if (ctx.effortCord) {
            orientCylinderSegment(vp.THREE, ctx.effortCord, 0.26, topY, 0, 0.96, 1.38 - ph * 0.52, 0, 1);
          }
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.12.3.2 / 12.3.3: Su Girişimi (Çift Kaynak + Şamandıra) & Çift Yarık (Young) ──
  if (code === 'FİZ.12.3.2' || code === 'FİZ.12.3.3') {
    const isYoung = code === 'FİZ.12.3.3';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera(isYoung ? [-3.35, 3.3, 5.9] : [3.8, 3.8, 5.2], [0, 0.65, 0]);
        addBench(vp, 6.8, 3.0, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        if (isYoung) {
          const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.0, 0.09, 0.42)), pbrMat(vp, 'darkSteel'));
          rail.position.y = 0.045;
          const railRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.8, 0.015, 0.12)), pbrMat(vp, 'ruler'));
          railRuler.position.set(0, 0.098, 0.13);

          // Optical lantern laser source on post
          addOpticalPost(vp, root, -2.4, 0.09, 0, 0.90);
          const lantern = addOpticalLantern(vp, root, -2.4, 1.0, 0, 0x22c55e);

          const beam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.5, 0.05, 0.28)), pbrMat(vp, 'glow', 0x22c55e));
          beam.position.set(-1.35, 1.0, 0);

          // Brass double-slit aperture mask mounted on optical post
          addOpticalPost(vp, root, -0.5, 0.09, 0, 0.35);
          const slits = new THREE.Group();
          slits.position.set(-0.5, 1.0, 0);
          const rim = pbrMat(vp, 'brass');
          for (const y of [-0.62,0.62]) {
            const bar=new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10,0.085,1.57)),rim);
            bar.position.y=y;
            slits.add(bar);
          }
          for (const z of [-0.75,0.75]) {
            const bar=new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10,1.23,0.07)),rim);
            bar.position.z=z;
            slits.add(bar);
          }
          const apertureGeo=vp.track(new THREE.BoxGeometry(0.08,1.16,1));
          const apertureMat=pbrMat(vp,'darkSteel');
          const jaws=Array.from({length:3},()=>{
            const jaw=new THREE.Mesh(apertureGeo,apertureMat);
            slits.add(jaw);
            return jaw;
          });

          // Frosted ceramic viewing screen mounted on sliding optical post
          const screenPost = addOpticalPost(vp, root, 2.1, 0.09, 0, 0.35);
          const screen = new THREE.Group();
          screen.position.set(2.1, 1.0, 0);
          const scFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 1.56, 1.88)), pbrMat(vp, 'castIron'));
          scFrame.castShadow = true;
          const scPlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 1.42, 1.74)), pbrMat(vp, 'ceramic'));
          screen.add(scFrame, scPlate);

          const fringePlate=addOpticalFringePlate(vp,screen,1.69,1.35);
          fringePlate.front.position.x=-0.057;
          const readout=addInstrumentDisplay(vp,root,[1.78,2.03,-0.28],1.62,0.44);
          addContactAO(vp, root, -2.4, 0.004, 0, 0.65, 0.65);
          addContactAO(vp, root, -0.5, 0.004, 0, 0.65, 0.65);
          addContactAO(vp, root, 2.1, 0.004, 0, 0.72, 1.95);
          const railBoltGeo = vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 6));
          for (const bx of [-2.85, -1.45, 0.85, 2.85]) {
            const rb = new THREE.Mesh(railBoltGeo, pbrMat(vp, 'brass'));
            rb.position.set(bx, 0.10, -0.14);
            root.add(rb);
          }
          const microBarrel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 14)), pbrMat(vp, 'brass'));
          microBarrel.rotation.x = Math.PI / 2;
          microBarrel.position.set(-0.5, 1.0, 0.90);
          const microKnob = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.068, 0.068, 0.07, 16)), pbrMat(vp, 'steel'));
          microKnob.rotation.x = Math.PI / 2;
          microKnob.position.set(-0.5, 1.0, 1.04);
          const screenBrace = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.08, 0.65)), pbrMat(vp, 'brass'));
          screenBrace.position.set(0.10, -0.72, 0);
          screen.add(screenBrace);
          const laserLight = new THREE.PointLight(0x22c55e, 0.75, 4.2);
          laserLight.position.set(-1.2, 1.15, 0.45);
          root.add(rail, railRuler, beam, slits, screen, microBarrel, microKnob, laserLight);
          return { root, lantern, beam, screen, screenPost, fringePlate, jaws, readout, laserLight };
        }

        // Framed glass ripple tank with flanged cast-iron tray, rim rails & dual-rod vibrator gantry
        const ironMat = pbrMat(vp, 'castIron');
        const darkMat = pbrMat(vp, 'darkSteel');
        const steelMat = pbrMat(vp, 'steel');
        const brassMat = pbrMat(vp, 'brass');
        const copperMat = pbrMat(vp, 'copper');
        const bedMat = customMat(vp, { color: 0x071e2e, roughness: 0.72, metalness: 0.12 });
        const beachMat = customMat(vp, { color: 0x1e293b, roughness: 0.92, metalness: 0.05 });
        const addSolid = (geo, mat, x, y, z, parent = root, cast = true) => {
          const m = new THREE.Mesh(geo, mat);
          m.position.set(x, y, z);
          m.castShadow = cast;
          m.receiveShadow = true;
          parent.add(m);
          return m;
        };

        const tankFloor = addSolid(vp.track(new THREE.BoxGeometry(5.32, 0.12, 2.92)), ironMat, 0, 0.08, 0);
        addSolid(vp.track(new THREE.BoxGeometry(4.92, 0.03, 2.52)), bedMat, 0, 0.145, 0, root, false);
        addContactAO(vp, root, 0, 0.004, 0, 5.64, 3.22);
        const footGeo = vp.track(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 14));
        const postGeo = vp.track(new THREE.BoxGeometry(0.085, 0.66, 0.085));
        const capGeo = vp.track(new THREE.CylinderGeometry(0.052, 0.06, 0.045, 6));
        for (const [cx, cz] of [[-2.50, -1.30], [2.50, -1.30], [-2.50, 1.30], [2.50, 1.30]]) {
          addSolid(footGeo, brassMat, cx * 0.99, 0.015, cz * 0.99, root, false);
          addSolid(postGeo, darkMat, cx, 0.44, cz);
          addSolid(capGeo, brassMat, cx, 0.79, cz);
        }
        // Lower & upper steel perimeter framing rails + front graduated wavelength ruler
        for (const ry of [0.15, 0.73]) {
          for (const rz of [-1.30, 1.30]) addSolid(vp.track(new THREE.BoxGeometry(5.06, 0.052, 0.068)), darkMat, 0, ry, rz);
          for (const rx of [-2.50, 2.50]) addSolid(vp.track(new THREE.BoxGeometry(0.068, 0.052, 2.66)), darkMat, rx, ry, 0);
        }
        addSolid(vp.track(new THREE.BoxGeometry(4.76, 0.018, 0.11)), pbrMat(vp, 'ruler'), 0, 0.152, 1.39, root, false);
        const flangeGeo = vp.track(new THREE.BoxGeometry(0.18, 0.04, 0.18));
        for (const [fx, fz] of [[-2.50, -1.30], [2.50, -1.30], [-2.50, 1.30], [2.50, 1.30]]) {
          addSolid(flangeGeo, brassMat, fx, 0.16, fz, root, false);
        }
        const genSocket = addSolid(vp.track(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 14)), brassMat, -1.78, 1.07, 0);
        genSocket.rotation.z = Math.PI / 2;
        const rippleLight = new THREE.PointLight(0x38bdf8, 0.7, 4.8);
        rippleLight.position.set(-0.4, 1.65, 0.4);
        root.add(rippleLight);
        // Angled foam damping beaches along inner perimeter walls
        const beachR = addSolid(vp.track(new THREE.BoxGeometry(0.14, 0.08, 2.44)), beachMat, 2.38, 0.34, 0, root, false);
        beachR.rotation.z = 0.55;
        for (const bz of [-1.20, 1.20]) {
          const bSide = addSolid(vp.track(new THREE.BoxGeometry(4.78, 0.07, 0.11)), beachMat, 0, 0.34, bz, root, false);
          bSide.rotation.x = Math.sign(bz) * -0.52;
        }

        const wallMat = pbrMat(vp, 'glass');
        const wF = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.98, 0.58, 0.05)), wallMat);
        wF.position.set(0, 0.44, 1.29);
        const wB = wF.clone();
        wB.position.z = -1.29;
        const wL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.05, 0.58, 2.58)), wallMat);
        wL.position.set(-2.49, 0.44, 0);
        const wR = wL.clone();
        wR.position.x = 2.49;

        // Dual-rod overhead electromagnetic wave generator gantry at x = -1.6
        const gx = -1.6;
        const thumbGeo = vp.track(new THREE.CylinderGeometry(0.048, 0.048, 0.10, 14));
        for (const gz of [-1.30, 1.30]) {
          addSolid(vp.track(new THREE.BoxGeometry(0.28, 0.12, 0.16)), ironMat, gx, 0.77, gz);
          addSolid(vp.track(new THREE.BoxGeometry(0.12, 0.24, 0.11)), darkMat, gx, 0.90, gz);
          const tk = addSolid(thumbGeo, brassMat, gx, 0.80, gz + Math.sign(gz) * 0.11, root, false);
          tk.rotation.x = Math.PI / 2;
        }
        const bridgeBar = addSolid(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 2.66, 14)), steelMat, gx - 0.075, 0.97, 0);
        bridgeBar.rotation.x = Math.PI / 2;
        const bridgeBar2 = addSolid(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 2.66, 14)), steelMat, gx + 0.075, 0.97, 0);
        bridgeBar2.rotation.x = Math.PI / 2;
        addSolid(vp.track(new THREE.BoxGeometry(0.32, 0.20, 0.34)), ironMat, gx, 1.07, 0);
        const coilBand = addSolid(vp.track(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 18)), copperMat, gx, 1.07, 0);
        coilBand.rotation.x = Math.PI / 2;
        const oscLed = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.032, 10, 8)),
          customMat(vp, { color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.2 })
        );
        oscLed.position.set(gx + 0.168, 1.08, 0);
        root.add(oscLed);

        // Twin sliding brass carriage saddles & vertically oscillating dipper needles + contact ripples
        const makeDipper = (zInit) => {
          const car = new THREE.Group();
          car.position.set(gx, 0.97, zInit);
          addSolid(vp.track(new THREE.BoxGeometry(0.24, 0.10, 0.15)), brassMat, 0, 0, 0, car);
          addSolid(vp.track(new THREE.CylinderGeometry(0.042, 0.046, 0.09, 12)), darkMat, 0, -0.07, 0, car);
          const needle = addSolid(vp.track(new THREE.CylinderGeometry(0.028, 0.016, 0.50, 12)), steelMat, 0, -0.32, 0, car);
          addSolid(vp.track(new THREE.SphereGeometry(0.044, 14, 10)), brassMat, 0, -0.25, 0, needle);
          root.add(car);
          const ringMat = customMat(vp, { color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.65, transparent: true, opacity: 0.68, depthWrite: false });
          const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.11, 0.012, 8, 24)), ringMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(gx, 0.44, zInit);
          root.add(ring);
          return { car, needle, ring, ringMat };
        };
        const dA = makeDipper(-0.64);
        const dB = makeDipper(0.64);

        // Vertex-colored smooth interference surface
        const geo = vp.track(new THREE.PlaneGeometry(4.8, 2.4, 72, 42));
        geo.rotateX(-Math.PI / 2);
        const colBuf = new Float32Array(geo.attributes.position.count * 3);
        geo.setAttribute('color', new THREE.BufferAttribute(colBuf, 3));
        const wave = new THREE.Mesh(geo, customMat(vp, { vertexColors: true, transparent: true, opacity: 0.88, roughness: 0.12, metalness: 0.08 }));
        wave.position.y = 0.42;

        // Multi-part floating probe buoy with brass stabilizer collar & glowing telemetry beacon
        const buoy = new THREE.Group();
        addSolid(vp.track(new THREE.CylinderGeometry(0.11, 0.09, 0.09, 18)), darkMat, 0, -0.02, 0, buoy);
        const buoyRing = addSolid(vp.track(new THREE.TorusGeometry(0.135, 0.024, 10, 24)), brassMat, 0, 0.01, 0, buoy);
        buoyRing.rotation.x = Math.PI / 2;
        addSolid(vp.track(new THREE.CylinderGeometry(0.014, 0.016, 0.18, 10)), steelMat, 0, 0.10, 0, buoy);
        const beacon = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.075, 16, 12)), pbrMat(vp, 'glow', 0xf59e0b));
        beacon.position.y = 0.20;
        buoy.add(beacon);

        root.add(wF, wB, wL, wR, wave, buoy);
        return { root, tankFloor, geo, buoy, dip1: dA.car, dip2: dB.car, dipPin1: dA.needle, dipPin2: dB.needle, ring1: dA.ring, ring2: dB.ring, ringMat1: dA.ringMat, ringMat2: dB.ringMat };
      },
      update3D(vp, ctx, st) {
        const t = Number(st.t || 0);
        if (isYoung && ctx?.fringePlate) {
          const hex = wavelengthToHex(st.lambda || 550);
          ctx.beam.material.color.setHex(hex);
          ctx.beam.material.emissive.setHex(hex);
          if (ctx.laserLight) ctx.laserLight.color.setHex(hex);
          if (ctx.lantern?.emitter?.material) {
            ctx.lantern.emitter.material.color.setHex(hex);
            ctx.lantern.emitter.material.emissive.setHex(hex);
          }
          const sx = clamp(0.8 + (st.L || 2) * 0.48, 0.8, 2.5);
          ctx.screen.position.x = sx;
          if (ctx.screenPost) ctx.screenPost.position.x = sx;
          const sep=0.08+0.55*st.d;
          const gap=0.021;
          [[-0.72,-sep-gap],[-sep+gap,sep-gap],[sep+gap,0.72]].forEach(([lo,hi],i)=>{
            const jaw=ctx.jaws[i];
            jaw.position.z=(hi+lo)/2;
            jaw.scale.z=hi-lo;
          });
          const lambdaMm=st.lambda*1e-6;
          const first=1000*st.L*Math.tan(Math.asin(lambdaMm/st.d));
          ctx.fringePlate.paint([st.lambda,st.d,st.L].join('/'), {
            extentMm:Math.max(18,1.35*first), markerMm:first, color:wavelengthToColor(st.lambda),
            intensityAt:mm=>Math.cos(Math.PI*st.d*screenSinTheta(mm,st.L)/lambdaMm)**2
          });
          ctx.readout.sprite.position.x=sx;
          const value=fmt(first,2);
          ctx.readout.paint(value,g=>{
            g.fillStyle='#dcfce7';
            g.font='600 39px system-ui';
            g.fillText(`Saçak aralığı  ${value} mm`,22,80);
          });
          return;
        }
        if (!ctx?.geo) return;
        const scale = 0.31;
        const sourceX = -1.6;
        const effLambda = rippleWavelength(st);
        const k = 2 * Math.PI / (Math.max(0.08, effLambda) * scale);
        const d = clamp(st.d * scale / 2, 0.12, 1.08);
        const phase = (st.phase ?? 0) * 2 * Math.PI;
        const stroke = -Math.sin(phase) * 0.06;
        if (ctx.dip1) ctx.dip1.position.z = -d;
        if (ctx.dip2) ctx.dip2.position.z = d;
        if (ctx.dipPin1) ctx.dipPin1.position.y = -0.32 + stroke;
        if (ctx.dipPin2) ctx.dipPin2.position.y = -0.32 + stroke;
        const pulse = Math.sin(phase) * 0.5 + 0.5;
        for (const [rg, rm, rz] of [[ctx.ring1, ctx.ringMat1, -d], [ctx.ring2, ctx.ringMat2, d]]) {
          if (rg) {
            rg.position.z = rz;
            rg.scale.setScalar(0.85 + pulse * 0.75);
          }
          if (rm) rm.opacity = 0.72 - pulse * 0.45;
        }
        const pos = ctx.geo.attributes.position;
        const col = ctx.geo.attributes.color;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), z = pos.getZ(i);
          const r1 = Math.hypot(x - sourceX, z - d), r2 = Math.hypot(x - sourceX, z + d);
          const h = 0.09 * (Math.sin(k * r1 - phase) + Math.sin(k * r2 - phase));
          pos.setY(i, h);
          if (col) {
            const u = clamp(h / 0.18 * 0.5 + 0.5, 0, 1);
            col.setXYZ(i, lerp(0.02, 0.54, u * u), lerp(0.20, 0.87, u), lerp(0.46, 0.99, u));
          }
        }
        pos.needsUpdate = true;
        if (col) col.needsUpdate = true;
        ctx.geo.computeVertexNormals();
        const xProbe = sourceX + (st.py + 1.1) * scale;
        const zProbe = st.px * scale;
        const r1 = Math.hypot(xProbe - sourceX, zProbe - d);
        const r2 = Math.hypot(xProbe - sourceX, zProbe + d);
        const elevation = 0.09 * (Math.sin(k * r1 - phase) + Math.sin(k * r2 - phase));
        ctx.buoy.position.set(xProbe, 0.52 + elevation, zProbe);
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.12.3.6 / 12.3.7: RGB Renk & Prizma / Görüntüleme Cihazları ──
  if (code === 'FİZ.12.3.6' || code === 'FİZ.12.3.7') {
    const isImg = code === 'FİZ.12.3.7';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.8, 2.8, 5.4], [0, 0.95, 0]);
        addBench(vp, 6.4, 2.8, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        if (isImg) {
          const ringRig = new THREE.Group();
          const ultrasound = new THREE.Group();
          const radar = new THREE.Group();
          const thermal = new THREE.Group();
          root.add(ringRig, ultrasound, radar, thermal);
          const iron = pbrMat(vp, 'darkSteel');
          const brass = pbrMat(vp, 'brass');
          const box = (group, size, x, y, z, mat) => {
            const part = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...size)), mat);
            part.position.set(x, y, z);
            group.add(part);
            return part;
          };
          addContactAO(vp,ringRig,0,.004,.2,2.3,3.2);
          const gantryMat=customMat(vp,{color:0xdcecf2,roughness:.29});
          const detectorMat=customMat(vp,{color:0x377d93,emissive:0x38bdf8,emissiveIntensity:.67});
          const extension=scanner(vp,ringRig,gantryMat,detectorMat);
          const scanPlane = new THREE.Group();
          const scanMat = vp.track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 }));
          const scanGeometry = vp.track(new THREE.CylinderGeometry(0.016, 0.016, 1, 8));
          const ringRays = Array.from({length:7}, () => {
            const ray = new THREE.Mesh(scanGeometry, scanMat);
            scanPlane.add(ray);
            return ray;
          });
          ringRig.add(scanPlane);
          box(ultrasound, [2.16, 0.14, 1.25], 0, 0.09, 0.12, iron);
          box(ultrasound, [1.58, 0.64, 0.92], 0, 0.48, 0.12, customMat(vp, {
            color: 0x88cedc, transparent: true, opacity: 0.36, depthWrite: false, roughness: 0.48
          }));
          transducer(vp,ultrasound,0,.8,.12,.73);
          addJumperCable(vp,ultrasound,[0,1.41,.12],[-1.84,.24,.49],.50,0x536c77);
          const pulses = Array.from({length:4}, () => {
            const material = vp.track(new THREE.MeshBasicMaterial({color:0x40dbff,transparent:true,opacity:0.65,depthWrite:false}));
            const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1,0.024,8,28)), material);
            ring.rotation.x = -Math.PI / 2;
            ultrasound.add(ring);
            return ring;
          });

          addOpticalPost(vp, radar, -0.77, 0, 0.32, 0.73);
          const dish = new THREE.Group();
          dish.position.set(-0.77, 0.84, 0.32);
          radarDish(vp,dish);
          radar.add(dish);
          const radarTarget = box(radar,[0.15,0.65,0.68],1.16,0.59,0.32,brass);
          radarTarget.rotation.y = -0.17;
          const radarBase=box(radar,[0.62,0.1,0.77],1.16,0.05,0.32,iron);
          const radarStand=box(radar,[0.075,0.27,0.075],1.16,0.19,0.32,iron);
          const radarBeam = new THREE.Mesh(scanGeometry, vp.track(new THREE.MeshBasicMaterial({color:0x24e393,transparent:true,opacity:0.9})));
          radar.add(radarBeam);

          addOpticalPost(vp, thermal, -1.12, 0, 0.36, 0.72);
          box(thermal,[0.62,0.36,0.41],-1.12,0.92,0.36,iron);
          box(thermal,[0.14,0.23,0.26],-0.76,0.92,0.36,brass);
          box(thermal,[0.95,0.12,0.78],1.13,0.06,0.36,iron);
          for (const [i, color] of [0xba2f25,0xef6b22,0xffcc57].entries()) {
            box(thermal,[0.27,0.61,0.50],0.85+0.28*i,0.42,0.36,pbrMat(vp,'glow',color));
          }
          const irBeam = new THREE.Mesh(scanGeometry, vp.track(new THREE.MeshBasicMaterial({color:0xff994c,transparent:true,opacity:0.68})));
          orientCylinderSegment(THREE,irBeam,-0.70,0.92,0.36,0.94,0.51,0.36);
          thermal.add(irBeam);
          addLabPowerSupply(vp, root, -2.23, 0, 0.55, 0.42);
          const meter=addInstrumentDisplay(vp,root,[1.98,1.88,-0.33],1.75,0.68);
          const instruments = signalModels(vp,root);
          const scanLight = new THREE.PointLight(0x38bdf8, 0.55, 4.5);
          scanLight.position.set(0, 2.2, 1.2);
          root.add(scanLight);
          const target = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.052, 16, 10)),
            customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, depthTest: false }));
          target.renderOrder = 12;
          root.add(target);
          return {root,target,extension,ringRig,ultrasound,radar,thermal,scanPlane,scanMat,ringRays,gantryMat,detectorMat,dish,radarBeam,radarTarget,radarBase,radarStand,irBeam,pulses,meter,instruments,scanLight};
        }

        const rotaryTable = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.03, 1.08, 0.12, 34)), pbrMat(vp, 'castIron'));
        rotaryTable.position.set(-0.28, 0.18, 0);
        const tableCol = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.24, 0.14, 20)), pbrMat(vp, 'brass'));
        tableCol.position.set(-0.28, 0.07, 0);
        const prism = new THREE.Group();
        addContactAO(vp, root, 0, 0.004, 0, 1.85, 1.85);
        const toPrismWorld = ([x, y]) => [x * 0.49, 0.92, -y * 0.49];
        const beam = sim.spectrumRay({ nBase: 1.52, lambda: 550 });
        const [sourceX, sourceY, sourceZ] = toPrismWorld(beam.source);
        addOpticalPost(vp, prism, sourceX, 0, sourceZ, 0.82);
        const lamp = addOpticalLantern(vp, prism, sourceX, sourceY, sourceZ, 0xfef08a);
        lamp.group.rotation.y = Math.PI / 4;

        const section = new THREE.Shape();
        section.moveTo(-2.20 * 0.49, -0.95 * 0.49);
        section.lineTo(1.00 * 0.49, -0.95 * 0.49);
        section.lineTo(-0.60 * 0.49, 1.85 * 0.49);
        section.closePath();
        const glassGeometry = vp.track(new THREE.ExtrudeGeometry(section, { depth: 0.78, bevelEnabled: false }));
        glassGeometry.rotateX(-Math.PI / 2);
        glassGeometry.translate(0, 0.25, 0);
        const glass = new THREE.Mesh(glassGeometry, customMat(vp, {
          color: 0x38bdf8, transparent: true, opacity: 0.44, depthWrite: false, roughness: 0.22
        }));
        const edges = new THREE.LineSegments(vp.track(new THREE.EdgesGeometry(glassGeometry)),
          vp.track(new THREE.LineBasicMaterial({ color: 0x0369a1 })));
        prism.add(glass, edges);
        const screenBezel = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 1.36, 2.06)), pbrMat(vp, 'darkSteel'));
        screenBezel.position.set(4.40 * 0.49 + 0.065, 0.64, 0.51);
        const screen = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 1.24, 1.92)), customMat(vp, { color: 0x1e293b, roughness: 0.65 }));
        screen.position.set(4.40 * 0.49 + 0.03, 0.64, 0.51);
        prism.add(screenBezel, screen);

        const incident = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.026, 0.026, 1, 12)),
          vp.track(new THREE.MeshBasicMaterial({ color: 0xf59e0b })));
        orientCylinderSegment(THREE, incident, ...toPrismWorld(beam.source), ...toPrismWorld(beam.entry));
        prism.add(incident);
        const rayPairs = [700, 620, 580, 530, 470, 430, 400, null].map(wavelength => {
          const material = vp.track(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
          const width = wavelength === null ? 0.032 : 0.022;
          const geometry = vp.track(new THREE.CylinderGeometry(width, width, 1, 10));
          const inside = new THREE.Mesh(geometry, material);
          const outside = new THREE.Mesh(geometry, material);
          prism.add(inside, outside);
          return { inside, outside, material, wavelength };
        });
        const rgb = new THREE.Group();
        const projection = document.createElement('canvas');
        projection.width = 448;
        projection.height = 320;
        const texture = vp.track(new THREE.CanvasTexture(projection));
        texture.colorSpace = THREE.SRGBColorSpace;
        const frame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.9, 2.12, 0.12)), pbrMat(vp, 'darkSteel'));
        frame.position.set(0.72, 1.29, -0.72);
        const surface = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(2.70, 1.94)),
          vp.track(new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })));
        surface.position.set(0.72, 1.29, -0.65);
        rgb.add(frame, surface);
        for (const x of [-0.53, 1.98]) {
          addOpticalPost(vp, rgb, x, 0, -0.72, 0.48);
        }
        const channels = [0xf23238, 0x23e675, 0x4096ff].map((color, i) => {
          const y = 0.51 + i * 0.54;
          const mount = addOpticalPost(vp, rgb, -2.13, 0, 0.73, y - 0.09);
          if (i > 0) mount.rotation.y = i * 0.15;
          const source = addOpticalLantern(vp, rgb, -2.13, y, 0.73, color);
          const target = [[0.33, 1.10], [0.98, 1.10], [0.65, 1.60]][i];
          const [x, aimY] = [target[0] + 2.13, target[1] - y];
          source.group.rotation.y = Math.atan2(1.38, x);
          source.group.rotation.z = Math.atan2(aimY, Math.hypot(x, 1.38));
          const rayMat = vp.track(new THREE.MeshBasicMaterial({ color, depthWrite: false, transparent: true }));
          const ray = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.018, 0.018, 1, 10)), rayMat);
          orientCylinderSegment(THREE, ray, -1.89, y, 0.60, target[0], target[1], -0.64);
          rgb.add(ray);
          return rayMat;
        });
        prism.add(rotaryTable, tableCol);
        const optLight = new THREE.PointLight(0x38bdf8, 0.55, 4.5);
        optLight.position.set(0, 2.1, 1.1);
        root.add(prism, rgb, optLight);
        return { root, prism, rayPairs, rgb, channels, texture, projection, toPrismWorld, rgbKey: '', optLight };
      },
      update3D(vp, ctx, st) {
        const t = Number(st.t || 0);
        if (isImg && ctx?.scanPlane) {
          const colMap = { xray: 0x94a3b8, mri: 0x38bdf8, ultrasound: 0x10b981, pet: 0xf59e0b, radar: 0x22c55e, thermal: 0xef4444 };
          const hex = colMap[st.device] || 0x38bdf8;
          const phase = Number(st.tScan ?? t);
          const device = sim.deviceInfo(st);
          const ringMode = ['xray','mri','pet'].includes(st.device);
          ctx.ringRig.visible = ringMode;
          ctx.extension.visible=st.device==='mri';
          const depth = clamp(((st.targetDepthCm ?? 30) - 5) / 145, 0, 1);
          ctx.target.visible = ringMode || st.device === 'ultrasound' || st.device === 'radar';
          if (ringMode) ctx.target.position.set(0, 1.25 + 0.21 - depth * 0.42, 0.22);
          if (st.device === 'ultrasound') ctx.target.position.set(0, 0.78 - depth * 0.45, 0.12);
          if (st.device === 'radar') {
            ctx.target.position.set(.08 + depth * 1.08, 0.72, 0.32);
            ctx.radarTarget.position.x = ctx.radarBase.position.x = ctx.target.position.x+.08;
            ctx.radarStand.position.x=ctx.radarTarget.position.x;
          }
          ctx.instruments.update(st,depth);
          // Clear the moving coil and its indicator before fitting the camera.
          ctx.meter.sprite.position.y=st.device==='metal' ? 2.62 : 1.88;
          for (const kind of ['ultrasound','radar','thermal']) ctx[kind].visible = st.device === kind;
          if (ringMode) {
            ctx.gantryMat.color.setHex(({xray:0xeaf2f6,mri:0xe0f5f5,pet:0xf1eadf})[st.device]);
            ctx.detectorMat.emissive.setHex(hex);
            ctx.scanMat.color.setHex(st.device==='xray' ? 0x8b5cf6 : hex);
            ctx.scanPlane.rotation.z = st.device === 'mri' ? 0 : phase * (st.device==='pet' ? 1.5 : 1.1);
            ctx.scanPlane.position.set(0,1.25,0.12*Math.sin(phase));
            ctx.ringRays.forEach((ray,i)=>{
              const mri=st.device==='mri', pet=st.device==='pet';
              ray.visible=!pet || i<2;
              if (!ray.visible) return;
              if (pet) {
                orientCylinderSegment(vp.THREE,ray,0,0,0,(i===0?-1:1)*0.82,0,0);
              } else if (mri) {
                const y=(i-3)*0.17;
                orientCylinderSegment(vp.THREE,ray,-0.64,y,0,0.64,y,0);
              } else {
                orientCylinderSegment(vp.THREE,ray,-0.82,0,0,0.72,(i-3)*0.14,0);
              }
            });
          } else if (st.device === 'ultrasound') {
            ctx.pulses.forEach((ring,i) => {
              const age=(phase*1.3+i/4)%1;
              ring.position.set(0,0.84-age*(0.84-ctx.target.position.y),0.12);
              ring.scale.setScalar(0.07+age*0.28);
              ring.material.opacity=0.82*(1-age);
            });
          } else if (st.device === 'radar') {
            const yaw=0.42*Math.sin(phase*2);
            ctx.dish.rotation.y=yaw;
            orientCylinderSegment(vp.THREE,ctx.radarBeam,-.77+.41*Math.cos(yaw),.84,.32-.41*Math.sin(yaw),
              ctx.target.position.x,0.72,0.32-(ctx.target.position.x+.77)*Math.tan(yaw));
            ctx.radarBeam.material.opacity=0.45+0.45*(1-Math.abs(Math.sin(phase*2)));
          } else if (st.device === 'thermal') {
            ctx.irBeam.material.opacity=0.38+0.3*Math.abs(Math.sin(phase*1.2));
          }
          const {metrics}=sim.measure(st);
          ctx.meter.paint([st.device,st.targetDepthCm].join('/'),g=>{
            g.fillStyle='#e2e8f0';
            g.font='650 42px system-ui';
            g.fillText(device.name, 25, 60, 462);
            g.fillStyle='#8ee8e8';
            g.font='500 31px system-ui';
            drawRichCtxText(g,metrics[1].value+' Hz',25,119,462);
            const echo = metrics[3].value;
            const detail = echo !== '—' ? `${st.targetDepthCm} cm · Yankı ${echo}` :
              ringMode || st.device==='metal' ? `Hedef ${st.targetDepthCm} cm` : metrics[2].unit ? metrics[2].value + ' m' : 'Manyetik yakın alan';
            g.fillText(detail, 25, 159, 462);
          });
        } else if (ctx?.prism) {
          const isRgb = st.viewMode === 'rgb';
          ctx.prism.visible = !isRgb;
          ctx.rgb.visible = isRgb;
          if (!isRgb) {
            for (const { inside, outside, material, wavelength } of ctx.rayPairs) {
              const wl = wavelength ?? st.lambda;
              const { entry, exit, screen } = sim.spectrumRay(st, wl);
              material.color.setHex(wavelengthToHex(wl));
              const map = ctx.toPrismWorld;
              orientCylinderSegment(vp.THREE, inside, ...map(entry), ...map(exit));
              orientCylinderSegment(vp.THREE, outside, ...map(exit), ...map(screen));
            }
          }
          const levels = [st.rPct ?? 100, st.gPct ?? 100, st.bPct ?? 100];
          const key = levels.join('/');
          if (isRgb && key !== ctx.rgbKey) {
            ctx.rgbKey = key;
            const g = ctx.projection.getContext('2d');
            g.globalCompositeOperation = 'source-over';
            g.fillStyle = '#06151b';
            g.fillRect(0, 0, 448, 320);
            g.globalCompositeOperation = 'lighter';
            [[155, 181], [265, 181], [210, 102]].forEach(([x, y], i) => {
              const rgb = [0, 0, 0];
              rgb[i] = Math.round(levels[i] * 2.55);
              g.fillStyle = `rgb(${rgb.join(',')})`;
              g.beginPath();
              g.arc(x, y, 87, 0, Math.PI * 2);
              g.fill();
              ctx.channels[i].opacity = levels[i] * 0.008;
            });
            ctx.texture.needsUpdate = true;
          }
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.12.4.2 / 12.4.3 / 12.4.4: Fotoelektrik Tüp, Uygulamaları & LED/Yarı İletken ──
  if (code === 'FİZ.12.4.2' || code === 'FİZ.12.4.3' || code === 'FİZ.12.4.4') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([2.6, 2.65, 6.55], [0, 1.24, 0], 1.18);
        addBench(vp, 6.8, 3.0, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        if (code === 'FİZ.12.4.2') {
          // Two ribbed ceramic pedestals supporting sealed flanged glass phototube
          addInsulatedPedestal(vp, root, -1.25, 0, 0, 0.56);
          addInsulatedPedestal(vp, root, 1.25, 0, 0, 0.56);

          const tube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.75, 0.75, 3.1, 28, 1, true)), pbrMat(vp, 'glass'));
          tube.rotation.z = Math.PI / 2;
          tube.position.y = 1.15;

          // Sealed brass end-flanges & O-ring gaskets
          const flL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.79, 0.79, 0.14, 28)), pbrMat(vp, 'brass'));
          flL.rotation.z = Math.PI / 2;
          flL.position.set(-1.58, 1.15, 0);
          const flR = flL.clone();
          flR.position.x = 1.58;
          const gasketL = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.76, 0.035, 10, 28)), pbrMat(vp, 'darkSteel'));
          gasketL.rotation.y = Math.PI / 2;
          gasketL.position.set(-1.50, 1.15, 0);
          const gasketR = gasketL.clone();
          gasketR.position.x = 1.50;

          // Angled curved photocathode plate & collector anode ring
          const cathode = new THREE.Mesh(
            vp.track(new THREE.CylinderGeometry(0.42, 0.42, 0.88, 22, 1, true, -Math.PI / 2 - 0.75, 1.5)),
            customMat(vp, { color: 0xc86e44, roughness: 0.2, metalness: 0.85, side: THREE.DoubleSide })
          );
          cathode.position.set(-0.76, 1.15, 0);
          const cathodeStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 12)), pbrMat(vp, 'brass'));
          cathodeStem.rotation.z = Math.PI / 2;
          cathodeStem.position.set(-1.38, 1.15, 0);

          const anode = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.32, 0.032, 10, 22)), pbrMat(vp, 'steel'));
          anode.rotation.y = Math.PI / 2;
          anode.position.set(1.20, 1.15, 0);
          const anodeStem = cathodeStem.clone();
          anodeStem.position.x = 1.38;

          // Finned UV/visible optical lantern angled onto cathode
          const lanternTower = addOpticalPost(vp, root, -0.15, 0, -0.85, 2.22);
          const lantern = addOpticalLantern(vp, root, -0.25, 2.22, 0, 0x8b5cf6);
          lantern.group.rotation.z = Math.atan2(1.15 - 2.22, -1.18 + 0.25);

          const ray = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.04, 1, 18)),
            vp.track(new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.25, depthWrite: false })));
          orientCylinderSegment(THREE, ray, -0.41, 2.03, 0, -1.18, 1.15, 0);
          const meter = addInstrumentDisplay(vp, root, [1.67, 2.30, 0], 1.40, 0.52);

          // Benchtop power supply & silicone jumper leads feeding phototube flanges
          addLabPowerSupply(vp, root, -2.55, 0, -1.05, 0.30);
          addJumperCable(vp, root, [-2.78, 0.11, -0.68], [-1.58, 0.56, -0.12], 0.16, 0xef4444);
          addJumperCable(vp, root, [-2.62, 0.11, -0.74], [1.58, 0.56, -0.18], 0.28, 0x2563eb);

          const electrons = Array.from({ length: 96 }, () => {
            const e = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.065, 10, 8)), pbrMat(vp, 'glow', 0x38bdf8));
            root.add(e);
            return e;
          });
          const eFieldArrow = vp.makeArrow3D(0xfbbf24, 0.024);
          eFieldArrow.group.visible = false;
          const tubeLight = new THREE.PointLight(0x38bdf8, 0.55, 4.5);
          tubeLight.position.set(0, 2.0, 1.1);
          root.add(tube, flL, flR, gasketL, gasketR, cathode, cathodeStem, anode, anodeStem, lanternTower, ray, tubeLight);
          return { root, cathode, lantern, ray, electrons, eFieldArrow, meter, tubeLight };
        }

        if (code === 'FİZ.12.4.3') {
          const door = new THREE.Group();
          const solar = new THREE.Group();
          const street = new THREE.Group();
          root.add(door, solar, street);
          const box = (group, dimensions, x, y, z, material) => {
            const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...dimensions)), material);
            mesh.position.set(x, y, z);
            group.add(mesh);
            return mesh;
          };
          const steel = pbrMat(vp, 'darkSteel');
          const amber = pbrMat(vp, 'brass');
          const sensor = pbrMat(vp, 'glow', 0xfb923c);
          box(door, [3.65, 0.08, 1.15], 0, 0.04, 0, steel);
          for (const x of [-1.65, 1.65]) {
            box(door, [0.17, 1.96, 0.28], x, 1.02, 0, steel);
            box(door, [0.21, 0.17, 0.25], x * 0.92, 0.67, 0.23, sensor);
          }
          box(door, [3.45, 0.19, 0.33], 0, 1.96, 0, steel);
          const doorL = box(door, [0.95, 1.75, 0.10], -0.49, 0.94, 0, pbrMat(vp, 'glass'));
          const doorR = doorL.clone();
          door.add(doorR);
          const obstacle = box(door, [0.40, 1.08, 0.40], 0, 0.54, 0.23, amber);
          photoGate(vp,doorL,doorR,obstacle);
          vp.registerDragHandle3D(obstacle, {
            id: 'photo_obstacle', controlId: 'engelKonum', label: 'Engel Konumu', unit: 'm', axis: 'bench-x',
            min: -2.6, max: 2.6, step: 0.1,
            onDrag: (_hit, _vp, dx, start) => clamp(Math.round((start + dx / 0.54) * 10) / 10, -2.6, 2.6)
          });
          const beamMaterial = vp.track(new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, depthWrite: false }));
          const beam = box(door, [1, 0.028, 0.028], 0, 0.67, 0.24, beamMaterial);

          box(solar, [1.82, 0.14, 1.02], -0.42, 0.10, 0, steel);
          box(solar, [0.20, 0.74, 0.24], -0.42, 0.43, 0, steel);
          const panel = new THREE.Group();
          panel.position.set(-0.42, 0.98, 0);
          panel.rotation.x = -0.42;
          solar.add(panel);
          box(panel, [2.7, 1.46, 0.09], 0, 0, 0, pbrMat(vp, 'steel'));
          const cellMat = customMat(vp, { color: 0x1e4297, emissive: 0x2563eb, roughness: 0.24, metalness: 0.42 });
          for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 6; col++) {
              box(panel, [0.39, 0.42, 0.02], (col - 2.5) * 0.42, (row - 1) * 0.45, 0.057, cellMat);
            }
          }
          const load = box(solar, [0.46, 0.31, 0.48], 1.35, 0.17, 0, steel);
          const loadLight = box(solar, [0.28, 0.13, 0.025], load.position.x, 0.22, 0.25, sensor.clone());
          vp.track(loadLight.material);
          addJumperCable(vp, solar, [0.6, 0.48, 0.12], [1.27, 0.20, 0.23], 0.11, 0xef4444);

          box(street, [0.8, 0.10, 0.7], -0.78, 0.06, 0, steel);
          box(street, [0.12, 2.15, 0.12], -0.78, 1.12, 0, pbrMat(vp, 'steel'));
          box(street, [0.99, 0.10, 0.58], -0.39, 2.14, 0, steel);
          const lamp = box(street, [0.68, 0.055, 0.40], -0.27, 2.07, 0, pbrMat(vp, 'glow', 0xfacc15));
          const lightCone = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.26, 0.82, 1.96, 32, 1, true)),
            vp.track(new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide })));
          lightCone.position.set(-0.27, 1.06, 0);
          street.add(lightCone);
          const lampSensor = box(street, [0.24, 0.18, 0.15], -0.78, 1.27, 0.10, sensor.clone());
          vp.track(lampSensor.material);
          addDialGauge(vp, root, -2.35, 0.46, 0.36, 0.30, 0.32);
          addBindingPostPair(vp, root, -2.52, -2.18, 0.04, 0.72);
          const meter = addInstrumentDisplay(vp, root, [1.35, 2.21, 0], 1.78, 0.87);
          const sensorLight = new THREE.PointLight(0xfbbf24, 0.55, 4.5);
          sensorLight.position.set(0, 2.1, 1.1);
          root.add(sensorLight);
          return { root, door, solar, street, doorL, doorR, obstacle, beam, cellMat, loadLight, lamp, lampSensor, lightCone, meter, sensorLight };
        }

        // FİZ.12.4.4: Machined PCB carrier and P/N semiconductor regions, copper tabs & clear glass LED dome
        const pcb = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(2.85, 0.10, 1.75)),
          customMat(vp, { color: 0x0f3d2e, roughness: 0.42, metalness: 0.18 })
        );
        pcb.position.set(0, 0.11, 0);
        pcb.castShadow = true;
        pcb.receiveShadow = true;
        addContactAO(vp, root, 0, 0.004, 0, 3.1, 2.0);
        const screwGeo = vp.track(new THREE.CylinderGeometry(0.036, 0.036, 0.022, 10));
        [[-1.3, -0.75], [1.3, -0.75], [-1.3, 0.75], [1.3, 0.75]].forEach(([sx, sz]) => {
          const standoff = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 12)), pbrMat(vp, 'brass'));
          standoff.position.set(sx, 0.035, sz);
          const screw = new THREE.Mesh(screwGeo, pbrMat(vp, 'steel'));
          screw.position.set(sx, 0.17, sz);
          root.add(standoff, screw);
        });

        const pBlk = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.06, 0.48, 0.92)), customMat(vp, { color: 0xef4444, roughness: 0.25, metalness: 0.35 }));
        pBlk.position.set(-0.56, 0.40, 0);
        pBlk.castShadow = true;
        const nBlk = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.06, 0.48, 0.92)), customMat(vp, { color: 0x3b82f6, roughness: 0.25, metalness: 0.35 }));
        nBlk.position.set(0.56, 0.40, 0);
        nBlk.castShadow = true;
        const depletionBand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.49, 0.93)), pbrMat(vp, 'ceramic'));
        depletionBand.position.set(0, 0.40, 0);

        // Copper contact tabs & anode/cathode lead pins
        const tabL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.32, 0.04, 0.56)), pbrMat(vp, 'copper'));
        tabL.position.set(-0.65, 0.66, 0);
        const tabR = tabL.clone();
        tabR.position.x = 0.65;
        const pinL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 12)), pbrMat(vp, 'steel'));
        pinL.position.set(-0.22, 0.92, 0);
        const pinR = pinL.clone();
        pinR.position.x = 0.22;

        // Clear glass LatheGeometry domed LED lens enclosing inner glowing emitter die
        let ledLens;
        if (THREE.LatheGeometry) {
          const pts = [
            new THREE.Vector2(0.56, 0),
            new THREE.Vector2(0.56, 0.08),
            new THREE.Vector2(0.46, 0.10),
            new THREE.Vector2(0.46, 0.55)
          ];
          for (let i = 1; i <= 10; i++) {
            const ang = (i / 10) * (Math.PI / 2);
            pts.push(new THREE.Vector2(Math.cos(ang) * 0.46, 0.55 + Math.sin(ang) * 0.46));
          }
          ledLens = new THREE.Mesh(vp.track(new THREE.LatheGeometry(pts, 28)), pbrMat(vp, 'glass'));
        } else {
          ledLens = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.46, 22, 18)), pbrMat(vp, 'glass'));
        }
        ledLens.position.set(0, 0.85, 0);

        const dome = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.26, 22, 18)), pbrMat(vp, 'glow', 0x10b981));
        dome.position.set(0, 1.32, 0);

        const photonGeo = vp.track(new THREE.SphereGeometry(0.048, 10, 8));
        const photonMat = vp.track(new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.85 }));
        const photons = Array.from({ length: 12 }, () => {
          const p = new THREE.Mesh(photonGeo, photonMat);
          p.visible = false;
          root.add(p);
          return p;
        });

        addBindingPostPair(vp, root, -1.25, 1.25, 0.16, 0.65);
        addLabPowerSupply(vp, root, -2.55, 0, -0.82, 0.34);
        addJumperCable(vp, root, [-2.78, 0.11, -0.46], [-1.25, 0.28, 0.65], 0.18, 0xef4444);
        addJumperCable(vp, root, [-2.62, 0.11, -0.52], [1.25, 0.28, 0.65], 0.25, 0x1e293b);

        const traceMat = pbrMat(vp, 'copper');
        const traceL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.55, 0.012, 0.06)), traceMat);
        traceL.position.set(-0.98, 0.165, 0.65);
        const traceR = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.55, 0.012, 0.06)), traceMat);
        traceR.position.set(0.98, 0.165, 0.65);
        const resBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 14)), pbrMat(vp, 'ceramic'));
        resBody.rotation.z = Math.PI / 2;
        resBody.position.set(-0.92, 0.21, 0.65);
        for (const [bx, bHex] of [[-1.0, 0x991b1b], [-0.92, 0x1e293b], [-0.84, 0xf59e0b]]) {
          const band = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.058, 0.058, 0.025, 14)), customMat(vp, { color: bHex, roughness: 0.4 }));
          band.rotation.z = Math.PI / 2;
          band.position.set(bx, 0.21, 0.65);
          root.add(band);
        }
        const reflectorCup = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.49, 0.51, 0.08, 28)), pbrMat(vp, 'steel'));
        reflectorCup.position.set(0, 0.87, 0);
        const meterPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.045, 1.36, 12)), pbrMat(vp, 'darkSteel'));
        meterPost.position.set(1.43, 0.68, 0);
        const ledLight = new THREE.PointLight(0x10b981, 0.1, 4.0);
        ledLight.position.set(0, 1.45, 0);

        root.add(pcb, pBlk, nBlk, depletionBand, tabL, tabR, pinL, pinR, ledLens, dome, traceL, traceR, resBody, reflectorCup, meterPost, ledLight);
        const meter = addInstrumentDisplay(vp, root, [1.43, 1.72, 0], 1.55, 0.78);
        const junctionLabels = [vp.addSceneLabel('P', [-0.77, 0.6, 0.5], '#fda4af'),
          vp.addSceneLabel('N', [0.77, 0.6, 0.5], '#93c5fd')];
        const packageBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.23, 0.50, 0.99)), pbrMat(vp, 'darkSteel'));
        packageBody.position.set(0, 0.40, 0);
        root.add(packageBody);
        return { root, dome, photons, photonMat, depletionBand, pBlk, nBlk, meter, junctionLabels, packageBody, ledLight };
      },
      update3D(vp, ctx, st) {
        if (code === 'FİZ.12.4.2' && ctx?.ray) {
          const model = sim._photoelectricScene(st);
          ctx.cathode.material.color.set(model.metal.color);
          ctx.ray.visible = model.beamLevel > 0;
          ctx.ray.material.color.set(model.beamColor);
          ctx.ray.material.opacity = 0.32 * model.beamLevel;
          ctx.lantern.emitter.material.color.set(model.beamColor);
          ctx.lantern.emitter.material.emissive.set(model.beamColor);
          ctx.lantern.emitter.material.emissiveIntensity = model.beamLevel;
          ctx.electrons.forEach((e, i) => {
            const electron = st.electrons[i];
            e.visible = Boolean(electron);
            if (!electron) return;
            const fraction = (electron.x - model.cathodeX) / (model.anodeX - model.cathodeX);
            e.position.set(lerp(-1.18, 1.20, fraction), 1.15 + electron.y * 0.41, 0);
          });
          if (ctx.eFieldArrow) {
            const v = Number(st.voltage || 0);
            if (Math.abs(v) >= 0.05) {
              const eLen = clamp(Math.abs(v) * 0.24, 0.25, 1.1);
              // V > 0: anode (+) -> cathode (-), so E points left (-X); V < 0: E points right (+X)
              const dir = v > 0 ? -1 : 1;
              ctx.eFieldArrow.set([-dir * eLen * 0.5, 1.62, 0.35], [dir * eLen, 0, 0]);
              ctx.eFieldArrow.group.visible = vp.showVectors !== false;
            } else {
              ctx.eFieldArrow.group.visible = false;
            }
          }
          ctx.meter.paint(fmt(model.currentMA, 2), g => {
            g.fillStyle = '#67e8f9';
            g.font = '600 51px system-ui';
            g.fillText(fmt(model.currentMA, 2) + ' mA', 28, 113);
          });
        } else if (code === 'FİZ.12.4.3' && ctx?.doorL) {
          const model = sim._computeApp(st);
          ctx.door.visible = model.mode === 'kapi';
          ctx.solar.visible = model.mode === 'gunes';
          ctx.street.visible = model.mode === 'lamba';
          const openOffset = 0.63 * st.doorOpen;
          ctx.doorL.position.x = -0.49 - openOffset;
          ctx.doorR.position.x = 0.49 + openOffset;
          const posVal = Number(st.engelKonum ?? 0);
          ctx.obstacle.position.x = posVal * 0.54;
          ctx.obstacle.position.z = Math.abs(posVal) >= 0.72 ? 0.56 : 0.23;
          const beamStart = -1.48;
          const beamEnd = model.blocked ? clamp(ctx.obstacle.position.x - 0.20, beamStart, 1.48) : 1.48;
          ctx.beam.position.x = (beamStart + beamEnd) / 2;
          ctx.beam.scale.x = beamEnd - beamStart;
          ctx.beam.material.color.set(model.rayColor);
          ctx.beam.material.opacity = 0.85 * st.isikSiddeti / 100;
          ctx.cellMat.emissiveIntensity = model.mode === 'gunes' ? model.currentMA / 42 * 0.8 : 0;
          ctx.loadLight.material.emissiveIntensity = model.mode === 'gunes' ? model.powerMW / 218.4 * 1.7 : 0;
          ctx.lamp.material.color.setHex(model.lampOn ? 0xfacc15 : 0x4b5563);
          ctx.lamp.material.emissiveIntensity = model.lampOn ? 1.5 : 0;
          ctx.lightCone.visible = Boolean(model.lampOn);
          ctx.lampSensor.material.emissiveIntensity = model.currentMA / 15;
          ctx.meter.paint([model.mode, model.currentMA, model.powerMW].join(':'), g => {
            g.fillStyle = '#a8bfd7';
            g.font = '500 33px system-ui';
            g.fillText(({ kapi: 'Kapı algılayıcısı', gunes: 'Güneş paneli', lamba: 'Sokak lambası' })[model.mode], 28, 63);
            g.fillStyle = '#67e8f9';
            g.font = '600 42px system-ui';
            g.fillText(fmt(model.currentMA, 2) + ' mA', 28, 130);
            g.fillStyle = '#fcd34d';
            g.fillText(fmt(model.powerMW, 1) + ' mW', 28, 196);
          });
        } else if (ctx?.dome) {
          const nm = CONST.hc_eVnm / st.Eg;
          const hex = wavelengthToHex(nm);
          const model = ledCircuit(st.voltage, st.Eg);
          const detail = st.lesson === 'junction';
          const { lit } = model;
          for (const part of [ctx.pBlk, ctx.nBlk, ctx.depletionBand, ...ctx.junctionLabels]) part.visible = detail;
          ctx.packageBody.visible = !detail;
          ctx.dome.material.color.setHex(hex).multiplyScalar(clamp(model.currentMA / 15, 0.06, 1));
          ctx.dome.material.emissive.setHex(hex);
          ctx.dome.material.emissiveIntensity = clamp(model.currentMA / 10, 0, 1.25);
          if (ctx.ledLight) {
            ctx.ledLight.color.setHex(hex);
            ctx.ledLight.intensity = lit ? clamp(model.currentMA / 8, 0.15, 1.6) : 0.04;
          }
          if (ctx.photons && ctx.photonMat) {
            const active = lit;
            ctx.photonMat.color.setHex(hex);
            const flow = Number(st.tFlow ?? (st.t || 0));
            ctx.photons.forEach((p, i) => {
              p.visible = active;
              if (!active) return;
              const u = (flow + i / ctx.photons.length) % 1;
              const ang = i * 2.39996;
              const spread = 0.08 + u * 0.42;
              p.position.set(Math.cos(ang) * spread, 1.48 + u * 1.25, Math.sin(ang) * spread);
              const sc = clamp(0.65 + model.currentMA / 30, 0.65, 1.25) * (1 - u * 0.45);
              p.scale.setScalar(sc);
            });
          }
          const gap = 0.24 * model.depletionRatio;
          const span = 1.09;
          const width = span - gap / 2;
          ctx.depletionBand.scale.x = gap / 0.06;
          ctx.pBlk.scale.x = ctx.nBlk.scale.x = width / 1.06;
          ctx.pBlk.position.x = -(span + gap / 2) / 2;
          ctx.nBlk.position.x = -ctx.pBlk.position.x;
          ctx.meter.paint([st.lesson, st.voltage, st.Eg].join(':'), g => {
            g.fillStyle = '#67e8f9';
            g.font = '600 47px system-ui';
            g.fillText(fmt(model.currentMA, 2) + ' mA', 28, 91);
            g.fillStyle = '#dbeafe';
            g.font = '500 37px system-ui';
            g.fillText(detail ? fmt(model.junctionVoltage, 2) + ' V  ·  ' + (lit ? fmt(nm, 0) + ' nm' : 'Işık yok')
              : lit ? 'LED yanıyor' : 'LED sönük', 28, 163, 470);
          });
        }
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  // ── FİZ.12.4.6 / 12.4.8: Standart Model & Fisyon-Füzyon ──
  if (code === 'FİZ.12.4.6' || code === 'FİZ.12.4.8') {
    const isNuc = code === 'FİZ.12.4.8';
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        if (!THREE) return {};
        vp.setCamera([3.8, 3.0, 5.6], [0, 1.25, 0], 1.16);
        addBench(vp, 6.8, 3.2, 0);
        const root = new THREE.Group();
        vp.simRoot.add(root);

        if (isNuc) {
          const vesselBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.45, 1.55, 0.14, 32)), pbrMat(vp, 'castIron'));
          vesselBase.position.y = 0.07;
          addContactAO(vp, root, 0, 0.004, 0, 3.2, 3.2);

          // 12 stainless hex flange bolts around the reactor base collar
          const boltGeo = vp.track(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 6));
          const boltMat = pbrMat(vp, 'steel');
          for (let i = 0; i < 12; i++) {
            const ang = (i * Math.PI * 2) / 12;
            const b = new THREE.Mesh(boltGeo, boltMat);
            b.position.set(Math.cos(ang) * 1.35, 0.16, Math.sin(ang) * 1.35);
            root.add(b);
          }

          // Cooling pipe TubeGeometry leading to benchtop reactor control console
          addLabPowerSupply(vp, root, -2.55, 0, 0.55, 0.42);
          const pipeCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-1.38, 0.34, 0.15),
            new THREE.Vector3(-1.72, 0.24, 0.28),
            new THREE.Vector3(-1.95, 0.18, 0.42),
            new THREE.Vector3(-2.15, 0.28, 0.48)
          ]);
          const coolingPipe = new THREE.Mesh(vp.track(new THREE.TubeGeometry(pipeCurve, 22, 0.048, 12, false)), pbrMat(vp, 'steel'));
          coolingPipe.castShadow = true;
          root.add(vesselBase, coolingPipe);

          const chamber = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.15, 1.15, 2.0, 28, 1, true)), pbrMat(vp, 'glass'));
          chamber.position.y = 1.14;
          const topCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.24, 1.24, 0.10, 32)), pbrMat(vp, 'darkSteel'));
          topCollar.position.y = 2.16;
          for (let i = 0; i < 12; i++) {
            const ang = (i * Math.PI * 2) / 12;
            const tb = new THREE.Mesh(boltGeo, boltMat);
            tb.position.set(Math.cos(ang) * 1.16, 2.23, Math.sin(ang) * 1.16);
            root.add(tb);
          }

          // Fusion Tokamak plasma torus + 8 copper D-coils
          const tokamakGrp = new THREE.Group();
          const plasma = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.05, 0.24, 18, 42)), customMat(vp, { color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.9, roughness: 0.15 }));
          plasma.rotation.x = Math.PI / 2;
          plasma.position.y = 1.08;
          const cradle = vesselBase.clone();
          tokamakGrp.add(plasma, cradle);
          const fusionDisplay = addInstrumentDisplay(vp, tokamakGrp, [1.67, 2.10, 0], 1.95, 0.78);
          // Show the individual reaction above the plasma as a schematic.
          const fusionParticles = new THREE.Group();
          fusionParticles.position.set(-0.28, 1.78, 0.1);
          tokamakGrp.add(fusionParticles);
          const deuterium = addNucleonCluster(vp, fusionParticles, 2, 0.20);
          const tritium = addNucleonCluster(vp, fusionParticles, 3, 0.21, 0, 0, 0, 1);
          const helium = addNucleonCluster(vp, fusionParticles, 4, 0.23);
          const fusionNeutron = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.08, 14, 12)), pbrMat(vp, 'glow', 0xfef08a));
          fusionParticles.add(fusionNeutron);
          for (const [particle, text] of [[deuterium, '²H'], [tritium, '³H'], [helium, '⁴He'], [fusionNeutron, 'n']]) {
            const label = vp.addSceneLabel(text, [0, 0.29, 0], '#fde68a');
            label.scale.set(0.49, 0.49, 1);
            particle.add(label);
          }
          const coilGeo = vp.track(new THREE.TorusGeometry(0.42, 0.045, 10, 24));
          const coilMat = pbrMat(vp, 'copper');
          for (let i = 0; i < 8; i++) {
            const ang = (i * Math.PI * 2) / 8;
            const c = new THREE.Mesh(coilGeo, coilMat);
            c.position.set(Math.cos(ang) * 1.05, 1.08, Math.sin(ang) * 1.05);
            c.rotation.y = -ang;
            tokamakGrp.add(c);
          }

          // Fission Uranium nucleon cluster + Cherenkov cyan core halo + cadmium rods + gantry + gauge
          const fissionGrp = new THREE.Group();
          const nucCore = addNucleonCluster(vp, fissionGrp, 24, 0.44, 0, 1.08, 0);
          const fragments = [
            addNucleonCluster(vp, fissionGrp, 13, 0.28, 0, 1.08, 0),
            addNucleonCluster(vp, fissionGrp, 9, 0.23, 0, 1.08, 0)
          ];
          const cherenkovMat = customMat(vp, {
            color: 0x06b6d4,
            emissive: 0x0ea5e9,
            emissiveIntensity: 0.55,
            transparent: true,
            opacity: 0.22,
            depthWrite: false
          });
          const cherenkovHalo = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.76, 24, 20)), cherenkovMat);
          cherenkovHalo.position.set(0, 1.08, 0);

          const rodRack = new THREE.Group();
          [-0.36, 0, 0.36].forEach((rx) => {
            const rod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.055, 1.25, 14)), pbrMat(vp, 'darkSteel'));
            rod.position.set(rx, 0, 0);
            rodRack.add(rod);
          });
          const header = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.05, 0.12, 0.28)), pbrMat(vp, 'brass'));
          header.position.y = 0.65;
          rodRack.add(header);
          const gantryL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.04, 2.35, 12)), pbrMat(vp, 'steel'));
          gantryL.position.set(-1.32, 1.2, 0);
          const gantryR = gantryL.clone();
          gantryR.position.x = 1.32;
          const beam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.8, 0.1, 0.24)), pbrMat(vp, 'steel'));
          beam.position.y = 2.35;
          const gauge = addDialGauge(vp, fissionGrp, 1.85, 1.05, 0.2, 0.36, -0.25);
          const fissionDisplay = addInstrumentDisplay(vp, fissionGrp, [1.88, 1.78, 0.2], 1.55, 0.61);
          const gaugeStem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.14, 0.72, 14)), pbrMat(vp, 'darkSteel'));
          gaugeStem.position.set(1.85, 0.36, 0.2);
          const neutron = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.09, 14, 12)), pbrMat(vp, 'glow', 0xfef08a));
          const emitted = [neutron, neutron.clone(), neutron.clone()];
          fissionGrp.add(emitted[1], emitted[2]);
          fissionGrp.add(chamber, topCollar, cherenkovHalo, rodRack, gantryL, gantryR, beam, gaugeStem, neutron);
          vp.registerDragHandle3D?.(rodRack, {
            id: 'rodDrag', controlId: 'controlRod', label: 'Kontrol Çubuğu', unit: '%', axis: 'y',
            min: 0, max: 100, step: 0.1,
            onDrag: (_hit, _vp, dy, start) => clamp(Math.round((start - dy * 100 / 0.85) * 10) / 10, 0, 100)
          });
          const nucLight = new THREE.PointLight(0x38bdf8, 0.55, 4.5);
          nucLight.position.set(0, 2.2, 1.2);
          root.add(tokamakGrp, fissionGrp, nucLight);
          return { root, tokamakGrp, tokamak: plasma, fissionGrp, nucCore, cherenkovMat, rod: rodRack, neutron, emitted, gaugeNeedle: gauge.needle, fusionDisplay, fissionDisplay,
            deuterium, tritium, helium, fusionNeutron, fragments };
        }

        const ironMat = pbrMat(vp, 'castIron');
        const darkMat = pbrMat(vp, 'darkSteel');
        const steelMat = pbrMat(vp, 'steel');
        const brassMat = pbrMat(vp, 'brass');
        const copperMat = pbrMat(vp, 'copper');
        const addSM = (geo, mat, x, y, z, parent = root, cast = true) => {
          const m = new THREE.Mesh(geo, mat);
          m.position.set(x, y, z);
          m.castShadow = cast;
          m.receiveShadow = true;
          parent.add(m);
          return m;
        };

        // Tiered particle-trap pedestal, brass bezel, containment glow ring & 8 hex flange bolts
        addSM(vp.track(new THREE.CylinderGeometry(1.66, 1.78, 0.08, 48)), ironMat, 0, 0.04, 0);
        addContactAO(vp, root, 0, 0.004, 0, 3.76, 3.76);
        addSM(vp.track(new THREE.CylinderGeometry(1.45, 1.52, 0.14, 48)), darkMat, 0, 0.14, 0);
        const bezel = addSM(vp.track(new THREE.TorusGeometry(1.48, 0.036, 10, 48)), brassMat, 0, 0.21, 0, root, false);
        bezel.rotation.x = Math.PI / 2;
        const trapGlow = addSM(
          vp.track(new THREE.TorusGeometry(1.12, 0.025, 8, 42)),
          customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.75, roughness: 0.2 }),
          0, 0.22, 0, root, false
        );
        trapGlow.rotation.x = Math.PI / 2;
        const boltGeo = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.045, 6));
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          addSM(boltGeo, steelMat, Math.cos(a) * 1.56, 0.095, Math.sin(a) * 1.56, root, false);
        }

        // 4 superconducting detector pillars, benchtop power unit & dual rear readout stanchions
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + Math.PI / 4;
          const px = Math.cos(a) * 1.24;
          const pz = Math.sin(a) * 1.24;
          addSM(vp.track(new THREE.CylinderGeometry(0.055, 0.075, 0.86, 14)), copperMat, px, 0.62, pz);
          addSM(vp.track(new THREE.SphereGeometry(0.068, 12, 10)), brassMat, px, 1.08, pz);
        }
        addLabPowerSupply(vp, root, -2.55, 0, 0.58, 0.45);
        addJumperCable(vp, root, [-2.18, 0.28, 0.68], [-1.38, 0.14, 0.24], 0.16, 0xef4444);
        addJumperCable(vp, root, [-2.12, 0.20, 0.78], [-1.34, 0.12, 0.42], 0.18, 0x38bdf8);
        for (const sx of [-0.66, 0.90]) {
          addSM(vp.track(new THREE.CylinderGeometry(0.085, 0.10, 0.05, 14)), ironMat, sx, 0.025, -1.32);
          addContactAO(vp, root, sx, 0.004, -1.32, 0.28, 0.28);
          addSM(vp.track(new THREE.CylinderGeometry(0.030, 0.036, 2.38, 12)), steelMat, sx, 1.22, -1.32);
          const arm = addSM(vp.track(new THREE.CylinderGeometry(0.026, 0.026, 1.22, 10)), darkMat, sx, 2.40, -0.72);
          arm.rotation.x = Math.PI / 2;
        }

        const capture = new THREE.Group();
        capture.position.y = 1.17;
        root.add(capture);
        const gimbal = addSM(vp.track(new THREE.TorusGeometry(0.96, 0.028, 10, 48)), steelMat, 0, 0, 0, capture);
        const second = addSM(vp.track(new THREE.TorusGeometry(0.96, 0.028, 10, 48)), steelMat, 0, 0, 0, capture);
        second.rotation.y = Math.PI / 2;
        const eqRing = addSM(vp.track(new THREE.TorusGeometry(0.98, 0.022, 8, 48)), brassMat, 0, 0, 0, capture, false);
        eqRing.rotation.x = Math.PI / 2;
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          addSM(vp.track(new THREE.CylinderGeometry(0.048, 0.048, 0.07, 12)), copperMat, Math.cos(a) * 0.98, 0, Math.sin(a) * 0.98, capture, false);
        }
        const quarks = Array.from({ length: 3 }, () => {
          const bead = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.23, 20, 16)),
            customMat(vp, { color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.38, roughness: 0.32 }));
          bead.castShadow = true;
          capture.add(bead);
          return bead;
        });
        const links = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => {
          const mesh = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.023, 0.023, 1, 10)), pbrMat(vp, 'glow', 0xa855f7));
          capture.add(mesh);
          return { a, b, mesh };
        });
        const electron = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.34, 30, 24)), pbrMat(vp, 'glow', 0xc4b5fd));
        electron.castShadow = true;
        capture.add(electron);
        const bosons = new THREE.Group();
        root.add(bosons);
        for (const [i, [symbol, color]] of [['γ', '#fcd34d'], ['g', '#5eead4'], ['W±', '#fda4af'], ['Z⁰', '#93c5fd'], ['H⁰', '#d8b4fe']].entries()) {
          const x = (i - 2) * 0.70;
          const y = 0.78 + 0.23 * (2 - Math.abs(i - 2));
          const colHex = parseInt(color.slice(1), 16);
          const bead = new THREE.Mesh(vp.track(new THREE.IcosahedronGeometry(0.245, 1)), pbrMat(vp, 'glow', colHex));
          bead.position.set(x, y, 0);
          bead.castShadow = true;
          const pedH = Math.max(0.20, y - 0.44);
          addSM(vp.track(new THREE.CylinderGeometry(0.032, 0.044, pedH, 12)), brassMat, x, 0.21 + pedH * 0.5, 0, bosons);
          addSM(vp.track(new THREE.CylinderGeometry(0.14, 0.16, 0.045, 16)), darkMat, x, 0.22, 0, bosons);
          const label = vp.addSceneLabel(symbol, [x, y + 0.43, 0], color);
          label.scale.set(0.62, 0.62, 1);
          bosons.add(bead, label);
        }
        const display = addInstrumentDisplay(vp, root, [0.12, 2.60, 0], 2.10, 0.75);
        const particleLight = new THREE.PointLight(0xa855f7, 0.55, 4.5);
        particleLight.position.set(0, 2.1, 1.1);
        root.add(particleLight);
        return { root, capture, quarks, links, electron, bosons, display, particleLight };
      },
      update3D(vp, ctx, st) {
        if (isNuc && ctx?.tokamakGrp) {
          const phase = st.tNuc;
          const isFusion = st.reaction === 'fusion';
          ctx.tokamakGrp.visible = isFusion;
          ctx.fissionGrp.visible = !isFusion;
          const rodDepth = st.controlRod / 100;
          const reading = sim.measure(st).plot.point;
          ctx.rod.position.set(0, 1.78 - rodDepth * 0.85, 0.32);
          ctx.nucCore.rotation.y = phase * Math.PI * 2;
          if (isFusion) {
            ctx.tokamak.material.emissiveIntensity = 0.45 + st.tempMK / 200;
            const incoming = phase < 0.5;
            const separation = Math.abs(phase - 0.5);
            ctx.deuterium.visible = ctx.tritium.visible = incoming;
            ctx.helium.visible = ctx.fusionNeutron.visible = !incoming;
            ctx.deuterium.position.x = -separation * 1.6;
            ctx.tritium.position.x = separation * 1.6;
            ctx.helium.position.set(-separation * 0.55, separation * 0.15, 0);
            ctx.fusionNeutron.position.set(separation * 2.2, -separation * 0.60, 0);
            ctx.fusionDisplay.paint(st.tempMK, g => {
              g.fillStyle = '#fde68a';
              g.font = '600 37px system-ui';
              g.fillText('D–T   ' + fmt(reading.y, 1) + ' MeV / olay', 28, 79, 458);
              g.fillStyle = '#dbeafe';
              g.font = '500 32px system-ui';
              g.fillText(fmt(st.tempMK, 0) + ' MK  ·  Tek olay gösterimi', 28, 151, 458);
            });
          } else {
            const intensity = clamp(reading.y / 1.6, 0.14, 0.92);
            ctx.cherenkovMat.emissiveIntensity = intensity;
            ctx.cherenkovMat.opacity = 0.35 * intensity;
            const splitting = phase >= 0.45;
            ctx.nucCore.visible = !splitting;
            ctx.fragments.forEach((fragment, i) => {
              fragment.visible = splitting;
              fragment.position.x = (i ? 1 : -1) * (0.14 + (phase - 0.45) * 2.4);
            });
            ctx.emitted.forEach((n, i) => {
              n.visible = splitting || i === 0;
              const angle = splitting ? i * 2.05 - 0.7 : 0;
              const d = splitting ? (phase - 0.45) * 2.6 : lerp(-1.25, 0, phase / 0.45);
              n.position.set(d * Math.cos(angle), 1.08 + d * Math.sin(angle) * 0.6, 0.15);
            });
            ctx.gaugeNeedle.rotation.z = lerp(1.05, -1.05, reading.y / 2);
            ctx.fissionDisplay.paint(reading.y, g => {
              g.fillStyle = '#67e8f9';
              g.font = '600 41px system-ui';
              g.fillText('k = ' + fmt(reading.y, 3), 28, 82);
              g.fillStyle = '#dbeafe';
              g.font = '500 32px system-ui';
              g.fillText('≈ 200 MeV / fisyon', 28, 152);
            });
          }
          return;
        }
        if (!ctx?.quarks) return;
        const model = sim._particle(st);
        ctx.bosons.visible = st.particle === 'bosons';
        ctx.capture.visible = !ctx.bosons.visible;
        ctx.electron.visible = st.particle === 'electron';
        ctx.quarks.forEach((bead, i) => {
          const quark = model.quarks[i];
          bead.visible = Boolean(quark);
          if (!quark) return;
          const a = st.ang + i * Math.PI * 2 / model.quarks.length;
          bead.position.set(Math.cos(a) * 0.67, Math.sin(a) * 0.34, Math.sin(a) * 0.48);
          bead.material.color.set(quark.colorCharge);
          bead.material.emissive.set(quark.colorCharge);
        });
        for (const { mesh, a, b } of ctx.links) {
          mesh.visible = b < model.quarks.length;
          if (mesh.visible) {
            const pa = ctx.quarks[a].position;
            const pb = ctx.quarks[b].position;
            orientCylinderSegment(vp.THREE, mesh, pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
          }
        }
        const ratio = sim.measure(st).metrics[3].value;
        ctx.display.paint(st.particle+'/'+ratio, g => {
          g.fillStyle = '#e2e8f0';
          g.font = '600 35px system-ui';
          const name = ({ proton: 'Proton', neutron: 'Nötron', pion: 'Pozitif piyon', electron: 'Elektron', bosons: 'Ayar bozonları ve Higgs' })[st.particle];
          g.fillText(name, 28, 52, 456);
          g.fillStyle = '#c4b5fd';
          g.font = '500 33px system-ui';
          const structure = model.quarks.map(q => q.sym).join(' ');
          g.fillText(structure ? structure + '    ·    ' + model.chargeStr : model.chargeStr, 28, 101, 456);
          if (ratio !== '—') g.fillText('v/c = ' + ratio, 28, 152, 456);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  return null;
}
