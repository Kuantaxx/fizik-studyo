/**
 * Bespoke, 100% Content-Matched 3D Apparatus Rigs — 12. Sınıf (18 non-native codes)
 */
import { CONST, fmt, ledCircuit, wavelengthToColor, screenSinTheta } from './math.js';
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
        addContactAO(vp, pivot, 0, 0.004, 0, 1.05, 1.05);
        pivot.add(pFoot, pCol, pCollar, knifeEdge);

        // Graduated lever bar with ruler scales & saddle collar
        const beamGroup = new THREE.Group();
        beamGroup.position.set(0, 1.38, 0);
        const beam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.8, 0.12, 0.34)), pbrMat(vp, 'darkSteel'));
        beam.castShadow = true;
        const topScale = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.72, 0.015, 0.30)), pbrMat(vp, 'ruler'));
        topScale.position.y = 0.068;
        const frontScale = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.72, 0.09, 0.015)), pbrMat(vp, 'ruler'));
        frontScale.position.z = 0.175;
        const centerHub = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.26, 0.16, 0.40)), pbrMat(vp, 'brass'));
        beamGroup.add(beam, topScale, frontScale, centerHub);

        // Mechanical +/-22 deg safety stop bumpers on the bench (torque mode only)
        const stopGroup = new THREE.Group();
        [-2.1, 2.1].forEach((sx) => {
          const stopPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.075, 0.42, 16)), pbrMat(vp, 'castIron'));
          stopPost.position.set(sx, 0.21, 0);
          stopPost.castShadow = true;
          const pad = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 16)), pbrMat(vp, 'darkSteel'));
          pad.position.set(sx, 0.44, 0);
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
          stirrup.position.y = 0;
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
        return { root, pivot, beamGroup, m1, m2, forceCollar, comMarker, arrF, arrFPerp, arrG, arrN1, arrN2 };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.beamGroup) return;
        if (isTorque) {
          const armScale = 0.72;
          const r1 = clamp((st.r1 || 2.0) * armScale, 0.28, 2.22);
          const r2 = clamp((st.r2 || 2.0) * armScale, 0.36, 2.22);
          const rad = deg2rad(st.theta ?? 90);
          const tauNet = (st.r2 || 2.0) * (st.m2 || 3.0) * 9.81 - (st.r1 || 2.0) * (st.F || 30) * Math.sin(rad);
          const phi = Number.isFinite(st.phi) ? st.phi : clamp(tauNet * 0.008, -0.38, 0.38);

          ctx.beamGroup.rotation.z = phi;
          ctx.m1.visible = false;
          ctx.m2.position.set(-r2, 0, 0);
          ctx.m2.rotation.z = -phi; // hanger swings plumb downward under gravity
          const mScale = clamp(0.75 + (st.m2 || 3) * 0.06, 0.75, 1.35);
          ctx.m2.scale.set(mScale, mScale, mScale);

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
          const gy = 1.38 - r2 * sinP - 0.85 * mScale;
          const gLen = clamp((st.m2 || 3) * 9.81 * 0.024, 0.35, 1.15);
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
          ctx.m1.position.set(bx1, 0, 0);
          ctx.m2.position.set(bx2, 0, 0);
          ctx.m2.rotation.z = 0;
          ctx.m1.scale.setScalar(clamp(0.76 + m1 * 0.025, 0.76, 1.28));
          ctx.m2.scale.setScalar(clamp(0.76 + m2 * 0.025, 0.76, 1.28));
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
          const tableBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.3, 0.06, 3.9)), customMat(vp,{color:0x507281,roughness:0.7}));
          tableBase.position.y = 0.03;
          tableBase.receiveShadow = true;
          const railMat = pbrMat(vp, 'castIron');
          const rN = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.4, 0.14, 0.12)), railMat);
          rN.position.set(0, 0.07, -1.96);
          const rS = rN.clone();
          rS.position.z = 1.96;
          const rW = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.12, 0.14, 4.04)), railMat);
          rW.position.set(-3.2, 0.07, 0);
          const rE = rW.clone();
          rE.position.x = 3.2;
          root.add(tableBase, rN, rS, rW, rE);
          const holes=new THREE.InstancedMesh(vp.track(new THREE.CircleGeometry(0.014,7).rotateX(-Math.PI/2)),pbrMat(vp,'darkSteel'),225);
          const position=new THREE.Matrix4();
          for(let j=0;j<15;j++) {
            for(let i=0;i<15;i++) {
              position.makeTranslation((i-7)*0.40,0.062,(j-7)*0.25);
              holes.setMatrixAt(j*15+i,position);
            }
          }
          root.add(holes);
          const ref=[-3.11,0.064,0,3.11,0.064,0,0,0.064,-1.88,0,0.064,1.88];
          const reference=vp.track(new THREE.BufferGeometry());
          reference.setAttribute('position',new THREE.Float32BufferAttribute(ref,3));
          root.add(new THREE.LineSegments(reference,vp.track(new THREE.LineBasicMaterial({color:0x91b5bf,toneMapped:false}))));
        } else {
          const airTrack = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.4, 0.08, 0.65)), pbrMat(vp, 'darkSteel'));
          airTrack.position.y = 0.04;
          const ruler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.2, 0.015, 0.12)), pbrMat(vp, 'ruler'));
          ruler.position.set(0, 0.086, 0.24);
          const stopL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 0.22, 0.68)), pbrMat(vp, 'brass'));
          stopL.position.set(-3.18, 0.11, 0);
          const stopR = stopL.clone();
          stopR.position.x = 3.18;
          root.add(airTrack, ruler, stopL, stopR);
        }

        const makeGlider = (colHex) => {
          const grp = new THREE.Group();
          if (is2D) {
            const body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.34, 0.18, 24)), customMat(vp, { color: colHex, roughness: 0.26, metalness: 0.42 }));
            body.castShadow = true;
            const rim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.32, 0.025, 8, 24)), pbrMat(vp, 'brass'));
            rim.rotation.x = Math.PI / 2;
            rim.position.y = 0.08;
            const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.12, 0.06, 16)), pbrMat(vp, 'steel'));
            cap.position.y = 0.11;
            addContactAO(vp, grp, 0, -0.10, 0, 0.78, 0.78);
            grp.add(body, rim, cap);
          } else {
            const body = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.74, 0.34, 0.54)), customMat(vp, { color: colHex, roughness: 0.28, metalness: 0.38 }));
            body.castShadow = true;
            const pin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14)), pbrMat(vp, 'brass'));
            pin.position.y = 0.22;
            const bumper = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.09, 0.09, 0.78, 12)), pbrMat(vp, 'steel'));
            bumper.rotation.z = Math.PI / 2;
            grp.add(body, pin, bumper);
          }
          return grp;
        };

        const p1 = makeGlider(0x3b82f6);
        const p2 = makeGlider(0xef4444);
        const p3 = makeGlider(0x10b981);
        p3.visible = false;
        root.add(p1, p2, p3);
        const vectors=[0x62b7ff,0xff7765,0x66f3b4].map(color=>vp.makeArrow3D(color,0.028));
        const meter=addInstrumentDisplay(vp,root,[0,1.58,-1.18],2.17,0.52);
        return { root, p1, p2, p3, vectors, meter };
      },
      update3D(vp, ctx, st) {
        if (!ctx?.p1) return;
        const s1 = clamp(0.75 + Number(st.m1 || 2) * 0.11, 0.75, 1.35);
        const s2 = clamp(0.75 + Number(st.m2 || 2) * 0.11, 0.75, 1.35);
        ctx.p1.scale.setScalar(s1);
        ctx.p2.scale.setScalar(s2);
        if (is2D && st.p1 && st.p2) {
          const third = st.mode === 'explosion' && st.exploded;
          ctx.p2.visible = st.mode !== 'explosion' || third;
          ctx.p1.scale.set(0.48*st.r1/0.32,s1,0.48*st.r1/0.32);
          ctx.p2.scale.set(0.48*st.r2/0.32,s2,0.48*st.r2/0.32);
          ctx.p1.position.set(clamp(st.p1.x * 0.48, -3.0, 3.0), 0.15 * s1, clamp(-st.p1.y * 0.48, -1.8, 1.8));
          ctx.p2.position.set(clamp(st.p2.x * 0.48, -3.0, 3.0), 0.15 * s2, clamp(-st.p2.y * 0.48, -1.8, 1.8));
          if (ctx.p3) {
            ctx.p3.visible = third;
            if (third && st.p3) {
              const size=0.48*st.r3/0.32;
              ctx.p3.scale.set(size,1,size);
              ctx.p3.position.set(clamp(st.p3.x * 0.48, -3.0, 3.0), 0.15, clamp(-st.p3.y * 0.48, -1.8, 1.8));
            }
          }
        } else {
          if (ctx.p3) ctx.p3.visible = false;
          ctx.p1.position.set(clamp((st.x1 ?? -1) * 0.65, -2.9, 2.9), 0.26 * s1, 0);
          ctx.p2.position.set(clamp((st.x2 ?? 1.6) * 0.65, -2.9, 2.9), 0.26 * s2, 0);
          ctx.p1.rotation.y = (1 - Number(st.e ?? 1)) * 0.06;
        }
        if (ctx.vectors) {
          const velocities=is2D ? [st.p1,st.p2,st.p3] : [{vx:st.v1,vy:0},{vx:st.v2,vy:0}];
          [ctx.p1,ctx.p2,ctx.p3].forEach((mesh,i)=>{
            const v=velocities[i];
            const axes=mesh.position;
            const visible=v && mesh.visible;
            ctx.vectors[i].set([axes.x,axes.y+0.25,axes.z],visible
              ? [clamp(v.vx*0.13,-1.2,1.2),0,clamp(-v.vy*0.13,-0.85,0.85)] : [0,0,0]);
          });
          const [m1,m2,m3]=[st.m1,st.m2,st.m3||0];
          const px=is2D ? m1*st.p1.vx+m2*st.p2.vx+m3*(st.p3?.vx||0) : m1*st.v1+m2*st.v2;
          const py=is2D ? m1*st.p1.vy+m2*st.p2.vy+m3*(st.p3?.vy||0) : 0;
          const values=[fmt(Math.abs(px)<1e-8?0:px,2),fmt(Math.abs(py)<1e-8?0:py,2)];
          ctx.meter.paint(values.join('/'),g=>{
            g.fillStyle='#d3f5ee';
            g.font='600 38px system-ui';
            g.fillText(is2D ? 'Toplam momentum bileşenleri' : 'Toplam çizgisel momentum',24,52);
            g.font='500 34px system-ui';
            g.fillText(is2D ? `pₓ = ${values[0]} · pᵧ = ${values[1]} kg·m/s` : `${values[0]} kg·m/s`,24,103);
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
        wall.visible = !isFric;
        const wallAnchor = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.10, 0.14, 16)), pbrMat(vp, 'brass'));
        wallAnchor.rotation.z = Math.PI / 2;
        wallAnchor.position.set(-2.74, 0.5, 0);
        wallAnchor.visible = !isFric;

        const ruler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.8, 0.015, 0.14)), pbrMat(vp, 'ruler'));
        ruler.position.set(0.1, 0.01, 0.58);

        let gauge = null;
        if (!isFric) {
          addContactAO(vp, root, -2.9, 0.004, 0, 0.6, 1.6);
          gauge = addDialGauge(vp, root, -2.9, 1.15, 0.76, 0.30, 0);
        }

        const spring = makeHelixSpring(vp, 8, 0.22, 0.025, 0x94a3b8);
        spring.rotation.z = Math.PI / 2;
        spring.visible = !isFric;

        const heatPadMat = customMat(vp, { color: 0x334155, emissive: 0xf97316, emissiveIntensity: 0, roughness: 0.42, metalness: 0.35 });
        const heatPad = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.08, 1.2)), heatPadMat);
        heatPad.position.y = 0.04;
        heatPad.visible = isFric;

        const blk = new THREE.Group();
        const blkBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.74, 0.54, 0.74)), customMat(vp, { color: 0x2563eb, roughness: 0.28, metalness: 0.35 }));
        blkBody.castShadow = true;
        const blkSkid = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.78, 0.08, 0.78)), pbrMat(vp, 'brass'));
        blkSkid.position.y = -0.26;
        const blkCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.16, 0.10, 18)), pbrMat(vp, 'brass'));
        blkCap.position.y = 0.32;
        blk.add(blkBody, blkSkid, blkCap);
        const blkAO = addContactAO(vp, root, 0, 0.004, 0, 1.05, 1.05);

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
        return { root, spring, blk, blkAO, heatPadMat, gaugeNeedle: gauge?.needle, arr, speed, readout };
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
          ctx.heatPadMat.emissiveIntensity = clamp(eHeat / ek0, 0, 1) * 0.85;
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
          ctx.blk.position.set(bx, 0.36, 0);
          if (ctx.blkAO) ctx.blkAO.position.x = bx;
          const force = -st.k * springEnd;
          if (ctx.gaugeNeedle) ctx.gaugeNeedle.rotation.z = clamp(force * 0.009, -1.35, 1.35);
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
        ramp.add(plank, rampScale, blkR);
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

        root.add(ramp, rampFeet, pulleyGrp);
        return { root, ramp, rampFeet, rampLegs, blkR, pulleyGrp, pulleyTop, pulleyBot, blkP, strands, effortCord };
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
          ctx.ramp.position.set(0, 0.1 + Math.sin(rad) * 1.9, 0);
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
          root.add(rail, railRuler, beam, slits, screen);
          return { root, lantern, beam, screen, screenPost, fringePlate, jaws, readout };
        }

        // Framed glass ripple tank with twin brass wave dippers
        const tankFloor = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.0, 0.08, 2.6)), pbrMat(vp, 'darkSteel'));
        tankFloor.position.y = 0.04;
        const wallMat = pbrMat(vp, 'glass');
        const wF = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.0, 0.65, 0.06)), wallMat);
        wF.position.set(0, 0.38, 1.28);
        const wB = wF.clone();
        wB.position.z = -1.28;
        const wL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.65, 2.6)), wallMat);
        wL.position.set(-2.48, 0.38, 0);
        const wR = wL.clone();
        wR.position.x = 2.48;

        const bridgeBar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 14)), pbrMat(vp, 'steel'));
        bridgeBar.rotation.x = Math.PI / 2;
        bridgeBar.position.set(-1.6, 0.88, 0);
        const dip1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.02, 0.42, 12)), pbrMat(vp, 'brass'));
        dip1.position.set(-1.6, 0.65, -0.64);
        const dip2 = dip1.clone();
        dip2.position.z = 0.64;

        const geo = vp.track(new THREE.PlaneGeometry(4.8, 2.4, 72, 42));
        geo.rotateX(-Math.PI / 2);
        const wave = new THREE.Mesh(geo, customMat(vp, { color: 0x0ea5e9, transparent: true, opacity: 0.84, roughness: 0.12 }));
        wave.position.y = 0.42;
        const buoy = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.12, 14, 12)), pbrMat(vp, 'glow', 0xf59e0b));
        root.add(tankFloor, wF, wB, wL, wR, bridgeBar, dip1, dip2, wave, buoy);
        return { root, geo, buoy, dip1, dip2 };
      },
      update3D(vp, ctx, st) {
        const t = Number(st.t || 0);
        if (isYoung && ctx?.fringePlate) {
          const hex = wavelengthToHex(st.lambda || 550);
          ctx.beam.material.color.setHex(hex);
          ctx.beam.material.emissive.setHex(hex);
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
        const effLambda = Number.isFinite(st.lambda)
          ? st.lambda
          : (Number(st.v || 2.2) / Math.max(1e-4, Number(st.freq || 2.2)));
        const k = 2 * Math.PI / (effLambda * scale);
        const d = st.d * scale / 2;
        const phase = (st.phase ?? 0) * 2 * Math.PI;
        if (ctx.dip1) ctx.dip1.position.set(-1.6, 0.65 - Math.sin(phase) * 0.06, -d);
        if (ctx.dip2) ctx.dip2.position.set(-1.6, 0.65 - Math.sin(phase) * 0.06, d);
        const pos = ctx.geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), z = pos.getZ(i);
          const r1 = Math.hypot(x - sourceX, z - d), r2 = Math.hypot(x - sourceX, z + d);
          pos.setY(i, 0.09 * (Math.sin(k * r1 - phase) + Math.sin(k * r2 - phase)));
        }
        pos.needsUpdate = true;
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
          const basePlinth = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.6, 0.18, 1.1)), pbrMat(vp, 'castIron'));
          basePlinth.position.set(0, 0.09, 0);
          addContactAO(vp, ringRig, 0, 0.004, 0, 2.0, 2.8);
          const gantryMat = customMat(vp, { color: 0xdcecf2, roughness: 0.44 });
          const gantry = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.05, 0.24, 18, 36)), gantryMat);
          gantry.position.set(0, 1.25, 0);
          const brassTrim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.84, 0.035, 10, 36)), pbrMat(vp, 'brass'));
          brassTrim.position.set(0, 1.25, 0.20);
          const detectorGeo = vp.track(new THREE.BoxGeometry(0.10, 0.085, 0.19));
          const detectorMat = pbrMat(vp, 'glow', 0x38bdf8);
          for (let i = 0; i < 28; i++) {
            const angle = i * Math.PI / 14;
            const detector = new THREE.Mesh(detectorGeo, detectorMat);
            detector.position.set(0.87 * Math.cos(angle), 1.25 + 0.87 * Math.sin(angle), 0.05);
            detector.rotation.z = angle + Math.PI / 2;
            ringRig.add(detector);
          }
          const scanPlane = new THREE.Group();
          const scanMat = vp.track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 }));
          const scanGeometry = vp.track(new THREE.CylinderGeometry(0.016, 0.016, 1, 8));
          const ringRays = Array.from({length:7}, () => {
            const ray = new THREE.Mesh(scanGeometry, scanMat);
            scanPlane.add(ray);
            return ray;
          });
          const bed = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.75, 0.14, 2.6)), pbrMat(vp, 'darkSteel'));
          bed.position.set(0, 0.65, 0);
          const bedStand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.45, 0.58, 0.9)), pbrMat(vp, 'castIron'));
          bedStand.position.set(0, 0.29, 0.65);
          const sample = customMat(vp, { color: 0x93c6cc, roughness: 0.48 });
          box(ringRig, [0.56, 0.40, 1.40], 0, 0.91, 0.08, sample);
          ringRig.add(basePlinth, gantry, brassTrim, scanPlane, bed, bedStand);

          box(ultrasound, [2.16, 0.14, 1.25], 0, 0.09, 0.12, iron);
          box(ultrasound, [1.58, 0.64, 0.92], 0, 0.48, 0.12, customMat(vp, {
            color: 0x88cedc, transparent: true, opacity: 0.36, depthWrite: false, roughness: 0.48
          }));
          box(ultrasound, [0.32, 0.48, 0.36], 0, 1.11, 0.12, iron);
          addJumperCable(vp, ultrasound, [0,1.33,0], [-1.84,0.24,0.49], 0.50, 0x536c77);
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
          const surface = vp.track(new THREE.SphereGeometry(0.52, 30, 14, 0, Math.PI * 2, 0, Math.PI / 3.2));
          surface.rotateZ(Math.PI / 2);
          dish.add(new THREE.Mesh(surface, customMat(vp, {color:0x6e8b97,roughness:0.4,side:THREE.DoubleSide})));
          box(dish,[0.40,0.075,0.075],0.20,0,0,brass);
          box(dish,[0.13,0.11,0.11],0.42,0,0,iron);
          radar.add(dish);
          const radarTarget = box(radar,[0.15,0.65,0.68],1.16,0.59,0.32,brass);
          radarTarget.rotation.y = -0.17;
          box(radar,[0.62,0.1,0.77],1.16,0.05,0.32,iron);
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
          const diagram = addInstrumentDisplay(vp, root, [-0.45, 1.42, 0], 3.42, 1.80);
          return {root,ringRig,ultrasound,radar,thermal,scanPlane,scanMat,ringRays,gantryMat,detectorMat,dish,radarBeam,irBeam,pulses,meter,diagram};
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
        root.add(prism, rgb);
        return { root, prism, rayPairs, rgb, channels, texture, projection, toPrismWorld, rgbKey: '' };
      },
      update3D(vp, ctx, st) {
        const t = Number(st.t || 0);
        if (isImg && ctx?.scanPlane) {
          const colMap = { xray: 0x94a3b8, mri: 0x38bdf8, ultrasound: 0x10b981, pet: 0xf59e0b, radar: 0x22c55e, thermal: 0xef4444 };
          const hex = colMap[st.device] || 0x38bdf8;
          const phase = Number(st.tScan ?? t);
          const device = sim.deviceInfo(st);
          ctx.diagram.sprite.visible = Boolean(device.diagram);
          const ringMode = ['xray','mri','pet'].includes(st.device);
          ctx.ringRig.visible = ringMode;
          if (device.diagram) {
            ctx.diagram.paint(st.device, g => sim.drawSignalDiagram(g, device.diagram, device.color, 12, 7, 488, 254));
          }
          for (const kind of ['ultrasound','radar','thermal']) ctx[kind].visible = st.device === kind;
          if (ringMode) {
            ctx.gantryMat.color.setHex(({xray:0xeaf2f6,mri:0xe0f5f5,pet:0xf1eadf})[st.device]);
            ctx.detectorMat.emissive.setHex(hex);
            ctx.scanMat.color.setHex(st.device==='xray' ? 0x8b5cf6 : hex);
            ctx.scanPlane.rotation.z = st.device === 'mri' ? 0 : phase * 1.1;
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
              const age=(phase*0.8+i/4)%1;
              ring.position.set(0,0.84-age*0.52,0.12);
              ring.scale.setScalar(0.07+age*0.28);
              ring.material.opacity=0.82*(1-age);
            });
          } else if (st.device === 'radar') {
            const yaw=0.42*Math.sin(phase*2);
            ctx.dish.rotation.y=yaw;
            orientCylinderSegment(vp.THREE,ctx.radarBeam,-0.36,0.84,0.32,
              1.11,0.68,0.32-1.34*Math.sin(yaw));
            ctx.radarBeam.material.opacity=0.45+0.45*(1-Math.abs(Math.sin(phase*2)));
          } else if (st.device === 'thermal') {
            ctx.irBeam.material.opacity=0.38+0.3*Math.abs(Math.sin(phase*1.2));
          }
          const {metrics}=sim.measure(st);
          ctx.meter.paint(st.device,g=>{
            g.fillStyle='#e2e8f0';
            g.font='650 42px system-ui';
            g.fillText(device.name, 25, 60, 462);
            g.fillStyle='#8ee8e8';
            g.font='500 31px system-ui';
            g.fillText(metrics[1].value+' Hz',25,119);
            g.fillText(metrics[2].unit ? metrics[2].value + ' m' : 'Manyetik yakın alan', 25, 159, 462);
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
          root.add(tube, flL, flR, gasketL, gasketR, cathode, cathodeStem, anode, anodeStem, lanternTower, ray);
          return { root, cathode, lantern, ray, electrons, eFieldArrow, meter };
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
          const meter = addInstrumentDisplay(vp, root, [1.35, 2.21, 0], 1.78, 0.87);
          return { root, door, solar, street, doorL, doorR, obstacle, beam, cellMat, loadLight, lamp, lampSensor, lightCone, meter };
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
        [[-1.3, -0.75], [1.3, -0.75], [-1.3, 0.75], [1.3, 0.75]].forEach(([sx, sz]) => {
          const standoff = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 12)), pbrMat(vp, 'brass'));
          standoff.position.set(sx, 0.035, sz);
          root.add(standoff);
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

        root.add(pcb, pBlk, nBlk, depletionBand, tabL, tabR, pinL, pinR, ledLens, dome);
        const meter = addInstrumentDisplay(vp, root, [1.43, 1.72, 0], 1.55, 0.78);
        const junctionLabels = [vp.addSceneLabel('P', [-0.77, 0.6, 0.5], '#fda4af'),
          vp.addSceneLabel('N', [0.77, 0.6, 0.5], '#93c5fd')];
        const packageBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.23, 0.50, 0.99)), pbrMat(vp, 'darkSteel'));
        packageBody.position.set(0, 0.40, 0);
        root.add(packageBody);
        return { root, dome, photons, photonMat, depletionBand, pBlk, nBlk, meter, junctionLabels, packageBody };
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
          fissionGrp.add(chamber, topCollar, cherenkovHalo, rodRack, gantryL, gantryR, beam, gaugeStem, neutron);
          vp.registerDragHandle3D?.(rodRack, {
            id: 'rodDrag', controlId: 'controlRod', label: 'Kontrol Çubuğu', unit: '%', axis: 'y',
            min: 0, max: 100, step: 0.1,
            onDrag: (_hit, _vp, dy, start) => clamp(Math.round((start - dy * 100 / 0.85) * 10) / 10, 0, 100)
          });
          root.add(tokamakGrp, fissionGrp);
          return { root, tokamakGrp, tokamak: plasma, fissionGrp, nucCore, cherenkovMat, rod: rodRack, neutron, gaugeNeedle: gauge.needle, fusionDisplay, fissionDisplay,
            deuterium, tritium, helium, fusionNeutron, fragments };
        }

        const base = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.45, 1.52, 0.15, 48)), pbrMat(vp, 'darkSteel'));
        base.position.y = 0.08;
        root.add(base);
        const capture = new THREE.Group();
        capture.position.y = 1.17;
        root.add(capture);
        const gimbal = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.96, 0.026, 10, 48)), pbrMat(vp, 'steel'));
        const second = gimbal.clone();
        second.rotation.y = Math.PI / 2;
        capture.add(gimbal, second);
        const quarks = Array.from({ length: 3 }, () => {
          const bead = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.23, 20, 16)),
            customMat(vp, { color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.38, roughness: 0.32 }));
          capture.add(bead);
          return bead;
        });
        const links = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => {
          const mesh = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.023, 0.023, 1, 10)), pbrMat(vp, 'glow', 0xa855f7));
          capture.add(mesh);
          return { a, b, mesh };
        });
        const electron = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.34, 30, 24)), pbrMat(vp, 'glow', 0xc4b5fd));
        capture.add(electron);
        const bosons = new THREE.Group();
        root.add(bosons);
        for (const [i, [symbol, color]] of [['γ', '#fcd34d'], ['g', '#5eead4'], ['W±', '#fda4af'], ['Z⁰', '#93c5fd'], ['H⁰', '#d8b4fe']].entries()) {
          const x = (i - 2) * 0.70;
          const y = 0.78 + 0.23 * (2 - Math.abs(i - 2));
          const bead = new THREE.Mesh(vp.track(new THREE.IcosahedronGeometry(0.245, 1)), pbrMat(vp, 'glow', parseInt(color.slice(1), 16)));
          bead.position.set(x, y, 0);
          const label = vp.addSceneLabel(symbol, [x, y + 0.43, 0], color);
          label.scale.set(0.62, 0.62, 1);
          bosons.add(bead, label);
        }
        const display = addInstrumentDisplay(vp, root, [0.12, 2.60, 0], 2.10, 0.75);
        return { root, capture, quarks, links, electron, bosons, display };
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
            const splitting = phase > 0.45 && phase < 0.72;
            ctx.nucCore.visible = !splitting;
            ctx.fragments.forEach((fragment, i) => {
              fragment.visible = splitting;
              fragment.position.x = (i ? 1 : -1) * (0.14 + (phase - 0.45) * 2.4);
            });
            ctx.neutron.position.set(phase < 0.45 ? lerp(-1.25, 0, phase / 0.45) : (phase - 0.45) * 2.6, 1.08, 0.15);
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
          if (mesh.visible) orientCylinderSegment(vp.THREE, mesh, ...ctx.quarks[a].position, ...ctx.quarks[b].position);
        }
        ctx.display.paint(st.particle, g => {
          g.fillStyle = '#e2e8f0';
          g.font = '600 35px system-ui';
          const name = ({ proton: 'Proton', neutron: 'Nötron', pion: 'Pozitif piyon', electron: 'Elektron', bosons: 'Ayar bozonları ve Higgs' })[st.particle];
          g.fillText(name, 28, 71);
          g.fillStyle = '#c4b5fd';
          g.font = '500 33px system-ui';
          const structure = model.quarks.map(q => q.sym).join(' ');
          g.fillText(structure ? structure + '    ·    ' + model.chargeStr : model.chargeStr, 28, 139);
        });
      },
      render3D(vp, ctx, st) { return this.update3D(vp, ctx, st); }
    };
  }

  return null;
}
