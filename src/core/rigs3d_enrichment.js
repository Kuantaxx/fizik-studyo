/**
 * Bespoke 3D Apparatus Rigs — Priority Enrichment (*-zengin) Experiments
 *  - FİZ.9.3.5-zengin  : Hava Kesesi ve Denizaltı Dalış Dengesi
 *  - FİZ.11.1.10-zengin: Sürtünmeli Eğimli Viraj ve ABS Fren Güvenliği
 *  - FİZ.12.1.3-zengin : Balistik Sarkaç ve Momentum–Enerji Korunumu
 *  - FİZ.12.4.4-zengin : NPN Transistör: Anahtarlama ve Akım Yükseltme
 */
import { CONST } from './math.js';
import {
  clamp, deg2rad, pbrMat, customMat, addBench, addContactAO,
  orientCylinderSegment, addDialGauge, addLabPowerSupply,
  addJumperCable, addBindingPostPair, makeStandardCar3D
} from './rigs3d_helpers.js';

function getRootParent(vp) {
  return vp.simRoot || vp.scene;
}

function makeVectorArrow3D(vp, colorHex) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const mat = customMat(vp, { color: colorHex, emissive: colorHex, emissiveIntensity: 0.25, roughness: 0.32 });
  const shaft = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 1, 12)), mat);
  shaft.position.y = 0.5;
  const head = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.088, 0.22, 14)), mat);
  head.position.y = 1.08;
  grp.add(shaft, head);
  grp.userData = { shaft, head, mat };
  return grp;
}

function setArrowLengthY(arrow, signedLen) {
  const mag = Math.abs(signedLen);
  arrow.visible = mag > 0.04;
  if (!arrow.visible) return;
  const s = clamp(mag, 0.14, 1.9);
  arrow.userData.shaft.scale.set(1, s, 1);
  arrow.userData.shaft.position.y = s * 0.5;
  arrow.userData.head.position.y = s + 0.09;
  arrow.rotation.z = signedLen >= 0 ? 0 : Math.PI;
}

export function createEnrichmentRig3D(sim) {
  const code = sim?.code;

  /* -------------------------------------------------------------------------
   * 1. FİZ.9.3.5-zengin — Hava Kesesi ve Denizaltı Dalış Dengesi
   * ------------------------------------------------------------------------- */
  if (code === 'FİZ.9.3.5-zengin') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        const root = getRootParent(vp);
        addBench(vp, 6.2, 3.0, 0);
        addContactAO(vp, root, 0, 0.004, 0, 3.6, 1.9);

        // Acrylic deep-water observation tank
        const tankW = 3.4, tankH = 2.9, tankD = 1.65;
        const basePad = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tankW + 0.16, 0.12, tankD + 0.16)), pbrMat(vp, 'castIron'));
        basePad.position.y = 0.06;
        const gravel = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tankW - 0.08, 0.16, tankD - 0.08)), customMat(vp, { color: 0x475569, roughness: 0.92 }));
        gravel.position.y = 0.18;
        const waterMat = customMat(vp, { color: 0x0284c7, transparent: true, opacity: 0.24, roughness: 0.12, metalness: 0.05, depthWrite: false });
        const water = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tankW - 0.08, tankH - 0.28, tankD - 0.08)), waterMat);
        water.position.y = 0.22 + (tankH - 0.28) * 0.5;
        const surface = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tankW - 0.06, 0.03, tankD - 0.06)), customMat(vp, { color: 0x7dd3fc, transparent: true, opacity: 0.55, roughness: 0.08 }));
        surface.position.y = tankH - 0.06;
        const glassMat = customMat(vp, { color: 0xe0f2fe, transparent: true, opacity: 0.14, roughness: 0.06, depthWrite: false });
        const glass = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tankW, tankH, tankD)), glassMat);
        glass.position.y = 0.12 + tankH * 0.5;

        // Vertical corner aluminum struts
        const strutGeo = vp.track(new THREE.BoxGeometry(0.06, tankH + 0.04, 0.06));
        const strutMat = pbrMat(vp, 'aluminum');
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const st = new THREE.Mesh(strutGeo, strutMat);
            st.position.set(sx * tankW * 0.5, 0.12 + tankH * 0.5, sz * tankD * 0.5);
            root.add(st);
          }
        }
        // Depth tick rails on right front corner
        for (let i = 0; i <= 5; i++) {
          const tick = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.02, 0.02)), customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.35 }));
          tick.position.set(tankW * 0.5 - 0.08, 0.42 + (i / 5) * (tankH - 0.54), tankD * 0.5 + 0.01);
          root.add(tick);
        }
        root.add(basePad, gravel, water, surface, glass);

        // Moving carrier group
        const carrier = new THREE.Group();
        carrier.position.set(0, 1.65, 0);
        root.add(carrier);

        // Submarine assembly
        const subGroup = new THREE.Group();
        const hullMat = customMat(vp, { color: 0xeab308, roughness: 0.28, metalness: 0.42 });
        const hull = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.32, 1.15, 22)), hullMat);
        hull.rotation.z = Math.PI / 2;
        const nose = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.32, 20, 16)), hullMat);
        nose.position.x = 0.575;
        const tail = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.32, 0.46, 20)), pbrMat(vp, 'steel'));
        tail.rotation.z = Math.PI / 2;
        tail.position.x = -0.805;
        const tower = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.38, 0.34, 0.20)), hullMat);
        tower.position.set(0.12, 0.38, 0);
        const periscope = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 10)), pbrMat(vp, 'aluminum'));
        periscope.position.set(0.18, 0.62, 0);
        const fin = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.04, 0.78)), pbrMat(vp, 'steel'));
        fin.position.set(0.12, 0.04, 0);
        // Visible ballast water chamber window on front side
        const winFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.70, 0.28, 0.04)), pbrMat(vp, 'castIron'));
        winFrame.position.set(-0.02, -0.02, 0.31);
        const ballastFill = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.64, 0.22, 0.05)), customMat(vp, { color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.45 }));
        ballastFill.position.set(-0.02, -0.02, 0.32);
        const propeller = new THREE.Group();
        propeller.position.set(-1.05, 0, 0);
        const bladeGeo = vp.track(new THREE.BoxGeometry(0.03, 0.42, 0.09));
        const bladeMat = pbrMat(vp, 'brass');
        const b1 = new THREE.Mesh(bladeGeo, bladeMat);
        const b2 = new THREE.Mesh(bladeGeo, bladeMat);
        b2.rotation.x = Math.PI / 2;
        propeller.add(b1, b2);
        subGroup.add(hull, nose, tail, tower, periscope, fin, winFrame, ballastFill, propeller);
        carrier.add(subGroup);

        // Translucent fish with Boyle-compressible swim bladder
        const fishGroup = new THREE.Group();
        const fishBody = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.42, 22, 16)), customMat(vp, { color: 0x2dd4bf, transparent: true, opacity: 0.46, roughness: 0.22, depthWrite: false }));
        fishBody.scale.set(1.95, 0.85, 0.62);
        const fishTail = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.32, 0.52, 12)), customMat(vp, { color: 0x0d9488, transparent: true, opacity: 0.72 }));
        fishTail.rotation.z = -Math.PI / 2;
        fishTail.scale.set(1, 1, 0.35);
        fishTail.position.x = -0.88;
        const bladder = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.24, 18, 14)), customMat(vp, { color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.55, roughness: 0.14 }));
        bladder.scale.set(1.55, 0.72, 0.62);
        const eye = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.055, 12, 10)), customMat(vp, { color: 0x0f172a }));
        eye.position.set(0.56, 0.08, 0.17);
        fishGroup.add(fishBody, fishTail, bladder, eye);
        fishGroup.visible = false;
        carrier.add(fishGroup);

        // Force arrows (F_k emerald up, G orange down)
        const arrowB = makeVectorArrow3D(vp, 0x10b981);
        arrowB.position.set(-0.22, 0.35, 0);
        const arrowG = makeVectorArrow3D(vp, 0xf97316);
        arrowG.position.set(0.22, -0.35, 0);
        carrier.add(arrowB, arrowG);

        // Side depth pressure dial gauge on pedestal
        const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 12)), pbrMat(vp, 'steel'));
        post.position.set(2.35, 0.75, 0);
        root.add(post);
        const pressureGauge = addDialGauge(vp, root, 2.35, 1.65, 0, 0.42, -0.2);

        if (vp.camera) {
          vp.camera.position.set(0.4, 2.25, 5.7);
          vp.controls?.target?.set(0.2, 1.48, 0);
        }
        return { carrier, subGroup, fishGroup, ballastFill, propeller, bladder, arrowB, arrowG, waterMat, pressureGauge, spin: 0 };
      },
      update3D(vp, ctx, st, dt = 0.016) {
        if (!ctx) return;
        const isFish = st.model === 'fish';
        const fill = clamp((Number(st.ballast ?? 46)) / 100, 0, 1);
        const depth = clamp(Number.isFinite(st._depth) ? st._depth : Number(st.depth ?? 10), 0, 30);
        const rho = clamp(Number(st.waterRho ?? 1025), 1000, 1200);
        const pAtm = CONST.P_atm;
        const pAbs = pAtm + rho * CONST.g * depth;
        const pRatio = pAbs / pAtm;

        ctx.subGroup.visible = !isFish;
        ctx.fishGroup.visible = isFish;
        const yPos = 2.48 - (depth / 30) * 1.82;
        ctx.carrier.position.y = clamp(yPos, 0.62, 2.58);

        // Update ballast window level
        const fVis = Math.max(0.05, fill);
        ctx.ballastFill.scale.y = fVis;
        ctx.ballastFill.position.y = -0.13 + fVis * 0.11;
        ctx.spin += clamp(dt, 0, 0.05) * (isFish ? 3.5 : 5.5);
        ctx.propeller.rotation.x = ctx.spin;

        // Compress swim bladder with pressure ratio (Boyle's law)
        const vAirFrac = Math.max(0.18, (1 - fill * 0.78) / Math.pow(pRatio, 0.65));
        const rScale = Math.cbrt(vAirFrac);
        ctx.bladder.scale.set(1.55 * rScale, 0.72 * rScale, 0.62 * rScale);

        const vDisp = isFish ? 0.58 + (0.42 * (1 - fill)) / pRatio : 1.0;
        const mWater = isFish ? 0.08 * 0.42 * rho : fill * 0.42 * rho;
        const totalMass = 820 + mWater;
        const fB = (rho * vDisp * CONST.g) / 10000;
        const fG = (totalMass * CONST.g) / 10000;
        setArrowLengthY(ctx.arrowB, fB * 0.92);
        setArrowLengthY(ctx.arrowG, -fG * 0.92);

        // Salinity tint shift
        const sal = (rho - 1000) / 200;
        ctx.waterMat.color?.setRGB?.(0.01 + sal * 0.06, 0.52 - sal * 0.08, 0.78 - sal * 0.12);
        if (ctx.pressureGauge?.setFraction) ctx.pressureGauge.setFraction(clamp((pRatio - 1) / 3.6, 0, 1));
      },
      render3D(vp, ctx, st, dt) { return this.update3D(vp, ctx, st, dt); }
    };
  }

  /* -------------------------------------------------------------------------
   * 2. FİZ.11.1.10-zengin — Sürtünmeli Eğimli Viraj ve ABS Fren Güvenliği
   * ------------------------------------------------------------------------- */
  if (code === 'FİZ.11.1.10-zengin') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        const root = getRootParent(vp);
        addBench(vp, 6.8, 3.8, 0);

        const deckPivot = new THREE.Group();
        deckPivot.position.set(-1.6, 0.14, 0);
        root.add(deckPivot);

        const roadMat = customMat(vp, { color: 0x1e293b, roughness: 0.78, metalness: 0.08 });
        const deck = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.8, 0.18, 2.7)), roadMat);
        deck.position.set(1.9, 0, 0);
        deckPivot.add(deck);

        // Racing curb borders & centerline
        const innerCurb = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.21, 2.72)), customMat(vp, { color: 0xdc2626, roughness: 0.6 }));
        innerCurb.position.set(0.09, 0.01, 0);
        const outerCurb = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.21, 2.72)), customMat(vp, { color: 0xf8fafc, roughness: 0.6 }));
        outerCurb.position.set(3.71, 0.01, 0);
        const stripe = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 0.015, 2.55)), customMat(vp, { color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.25 }));
        stripe.position.set(1.9, 0.098, 0);
        deckPivot.add(innerCurb, outerCurb, stripe);

        // Support hydraulic strut beneath high side
        const strut = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.10, 1, 16)), pbrMat(vp, 'steel'));
        root.add(strut);

        // Car oriented along the track tangent (+z), facing viewer for clear banking cross-section
        const carHolder = new THREE.Group();
        carHolder.position.set(1.9, 0.11, 0);
        const car = makeStandardCar3D(vp, 0xea580c, { length: 1.55, forward: '+z', contactAO: true });
        carHolder.add(car);

        // Local normal (N) and static friction (f_s) vectors
        const arrowN = makeVectorArrow3D(vp, 0x38bdf8);
        arrowN.position.set(0, 0.55, 0);
        const arrowF = makeVectorArrow3D(vp, 0xf59e0b);
        arrowF.position.set(0, 0.16, 0.62);
        carHolder.add(arrowN, arrowF);
        deckPivot.add(carHolder);

        // Always-vertical gravity vector attached in world orientation above car
        const arrowG = makeVectorArrow3D(vp, 0xef4444);
        root.add(arrowG);

        // Safety status beacon
        const pole = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 12)), pbrMat(vp, 'castIron'));
        pole.position.set(-2.45, 0.75, -0.9);
        const beaconMat = customMat(vp, { color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.75 });
        const beacon = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.18, 16, 14)), beaconMat);
        beacon.position.set(-2.45, 1.62, -0.9);
        root.add(pole, beacon);

        if (vp.camera) {
          vp.camera.position.set(0.0, 2.35, 5.8);
          vp.controls?.target?.set(0.1, 0.95, 0);
        }
        return { deckPivot, roadMat, strut, carHolder, arrowN, arrowF, arrowG, beaconMat };
      },
      update3D(vp, ctx, st) {
        if (!ctx) return;
        const R = Math.max(20, Number(st.radius ?? 100));
        const angDeg = clamp(Number(st.angle ?? 12), 0, 30);
        const muS = clamp(Number(st.muS ?? 0.5), 0.15, 0.9);
        const vKmh = clamp(Number(st.speedKmh ?? 100), 30, 200);
        const th = deg2rad(angDeg);
        const v = vKmh / 3.6;
        const sT = Math.sin(th), cT = Math.cos(th);
        const minNum = sT - muS * cT;
        const vMin = minNum > 0 ? Math.sqrt((CONST.g * R * minNum) / (cT + muS * sT)) : 0;
        const vMax = Math.sqrt((CONST.g * R * (sT + muS * cT)) / Math.max(0.05, cT - muS * sT));
        const fReq = (v * v / R) * cT - CONST.g * sT;
        const nAcc = CONST.g * cT + (v * v / R) * sT;

        ctx.deckPivot.rotation.z = th;
        const endX = -1.6 + 3.45 * cT;
        const endY = 0.14 + 3.45 * sT;
        orientCylinderSegment(vp.THREE, ctx.strut, endX, 0.02, 0, endX, Math.max(0.08, endY - 0.08), 0, 1);

        // Slide car visually outward or inward when safety range is breached
        const offset = v > vMax
          ? clamp((v - vMax) / 14, 0.25, 1.05)
          : v < vMin
            ? -clamp((vMin - v) / 10, 0.25, 0.95)
            : clamp(fReq / Math.max(1, muS * nAcc), -1, 1) * 0.18;
        const localX = 1.9 + offset;
        ctx.carHolder.position.x = localX;

        // Road surface grip tint (icy blue -> wet slate -> dry asphalt)
        if (muS <= 0.28) ctx.roadMat.color?.setHex?.(0x60a5fa);
        else if (muS <= 0.48) ctx.roadMat.color?.setHex?.(0x334155);
        else ctx.roadMat.color?.setHex?.(0x1e293b);

        setArrowLengthY(ctx.arrowN, clamp(nAcc / CONST.g, 0.6, 1.65) * 0.95);
        const fLen = clamp(Math.abs(fReq) / 8.0, 0, 1.25);
        ctx.arrowF.visible = fLen > 0.05;
        if (ctx.arrowF.visible) {
          ctx.arrowF.userData.shaft.scale.set(1, fLen, 1);
          ctx.arrowF.userData.shaft.position.y = fLen * 0.5;
          ctx.arrowF.userData.head.position.y = fLen + 0.09;
          // fReq > 0 means friction pulls inward (-x on deck)
          ctx.arrowF.rotation.z = fReq >= 0 ? Math.PI / 2 : -Math.PI / 2;
        }

        const wx = -1.6 + localX * cT - 0.45 * sT;
        const wy = 0.14 + localX * sT + 0.45 * cT;
        ctx.arrowG.position.set(wx, wy, 0);
        setArrowLengthY(ctx.arrowG, -0.95);

        const hex = v > vMax ? 0xef4444 : v < vMin ? 0xf59e0b : 0x10b981;
        ctx.beaconMat.color?.setHex?.(hex);
        ctx.beaconMat.emissive?.setHex?.(hex);
      },
      render3D(vp, ctx, st, dt) { return this.update3D(vp, ctx, st, dt); }
    };
  }

  /* -------------------------------------------------------------------------
   * 3. FİZ.12.1.3-zengin — Balistik Sarkaç ve Momentum–Enerji Korunumu
   * ------------------------------------------------------------------------- */
  if (code === 'FİZ.12.1.3-zengin') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        const root = getRootParent(vp);
        addBench(vp, 6.4, 2.8, 0);
        addContactAO(vp, root, 0.2, 0.004, 0, 3.6, 1.4);

        // Portal suspension frame
        const frameMat = pbrMat(vp, 'castIron');
        const postGeo = vp.track(new THREE.CylinderGeometry(0.055, 0.065, 2.95, 14));
        for (const sz of [-0.62, 0.62]) {
          const p = new THREE.Mesh(postGeo, frameMat);
          p.position.set(0.35, 1.475, sz);
          root.add(p);
        }
        const bar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.05, 1.45, 14)), pbrMat(vp, 'steel'));
        bar.rotation.x = Math.PI / 2;
        bar.position.set(0.35, 2.90, 0);
        root.add(bar);

        // Protractor arc & peak-angle witness needle
        const arc = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.72, 0.018, 10, 32, Math.PI * 0.6)), pbrMat(vp, 'brass'));
        arc.position.set(0.35, 2.90, -0.52);
        arc.rotation.z = -Math.PI * 0.5;
        root.add(arc);
        const peakArm = new THREE.Group();
        peakArm.position.set(0.35, 2.90, -0.50);
        const peakRod = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.025, 0.85, 0.025)), customMat(vp, { color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.45 }));
        peakRod.position.y = -0.425;
        peakArm.add(peakRod);
        root.add(peakArm);

        // Pendulum pivot assembly
        const pivot = new THREE.Group();
        pivot.position.set(0.35, 2.90, 0);
        const rodMat = pbrMat(vp, 'aluminum');
        const rod1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.02, 0.02, 1, 10)), rodMat);
        const rod2 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.02, 0.02, 1, 10)), rodMat);
        const block = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.68, 0.44, 0.48)), customMat(vp, { color: 0xb45309, roughness: 0.68 }));
        const cavity = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14)), customMat(vp, { color: 0x1e293b }));
        cavity.rotation.z = Math.PI / 2;
        cavity.position.x = -0.33;
        block.add(cavity);
        pivot.add(rod1, rod2, block);
        root.add(pivot);

        // Brass launcher barrel on left
        const stand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.85, 0.65, 0.48)), frameMat);
        stand.position.set(-2.15, 0.325, 0);
        const barrel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.12, 1.18, 18)), pbrMat(vp, 'brass'));
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(-1.78, 0.82, 0);
        root.add(stand, barrel);

        // Projectile sphere
        const bullet = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.085, 16, 12)), customMat(vp, { color: 0xf59e0b, metalness: 0.78, roughness: 0.22 }));
        root.add(bullet);

        if (vp.camera) {
          vp.camera.position.set(0.1, 2.1, 5.6);
          vp.controls?.target?.set(0.1, 1.35, 0);
        }
        return { pivot, rod1, rod2, block, stand, barrel, bullet, peakArm };
      },
      update3D(vp, ctx, st) {
        if (!ctx) return;
        const m = clamp(Number(st.mGram ?? 20), 5, 50) / 1000;
        const M = clamp(Number(st.mBlock ?? 2), 1, 5);
        const v0 = clamp(Number(st.v0 ?? 260), 80, 450);
        const L = clamp(Number(st.length ?? 1.5), 0.8, 2.5);

        const vCom = (m * v0) / (m + M);
        const hM = (vCom * vCom) / (2 * CONST.g);
        const thMax = Math.acos(clamp(1 - hM / L, -1, 1));
        const visL = 1.15 + ((L - 0.8) / 1.7) * 1.05;

        const blockScale = 0.78 + ((M - 1) / 4) * 0.48;
        ctx.block.scale.set(blockScale, blockScale * 0.92, blockScale);
        ctx.block.position.set(0, -visL, 0);
        orientCylinderSegment(vp.THREE, ctx.rod1, 0, 0, -0.38, 0, -visL + 0.18 * blockScale, -0.18 * blockScale, 1);
        orientCylinderSegment(vp.THREE, ctx.rod2, 0, 0, 0.38, 0, -visL + 0.18 * blockScale, 0.18 * blockScale, 1);

        const launchY = Math.max(0.38, 2.90 - visL);
        ctx.barrel.position.y = launchY;
        ctx.stand.scale.y = Math.max(0.3, (launchY - 0.08) / 0.65);
        ctx.stand.position.y = (launchY - 0.08) * 0.5;

        ctx.peakArm.rotation.z = clamp(thMax, 0, Math.PI * 0.92);

        const bScale = 0.72 + ((m * 1000 - 5) / 45) * 0.58;
        ctx.bullet.scale.setScalar(bScale);
        const tCycle = (Number(st.t ?? 1.2)) % 3.6;
        if (tCycle < 0.45) {
          const u = tCycle / 0.45;
          ctx.bullet.visible = true;
          ctx.bullet.position.set(-1.18 + u * 1.25, launchY, 0);
          ctx.pivot.rotation.z = 0;
        } else {
          const ts = tCycle - 0.45;
          const omega = Math.sqrt(CONST.g / L);
          const theta = thMax * Math.sin(omega * ts) * Math.exp(-ts * 0.32);
          ctx.pivot.rotation.z = clamp(theta, -Math.PI * 0.9, Math.PI * 0.95);
          ctx.bullet.visible = false;
        }
      },
      render3D(vp, ctx, st, dt) { return this.update3D(vp, ctx, st, dt); }
    };
  }

  /* -------------------------------------------------------------------------
   * 4. FİZ.12.4.4-zengin — NPN Transistör: Anahtarlama ve Akım Yükseltme
   * ------------------------------------------------------------------------- */
  if (code === 'FİZ.12.4.4-zengin') {
    return {
      setup3D(vp) {
        const THREE = vp.THREE;
        const root = getRootParent(vp);
        addBench(vp, 6.4, 3.0, 0);

        // Dark studio PCB / breadboard
        const pcb = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.2, 0.14, 2.0)), customMat(vp, { color: 0x0f2922, roughness: 0.58, metalness: 0.15 }));
        pcb.position.set(0, 0.07, 0.1);
        root.add(pcb);
        addContactAO(vp, root, 0, 0.004, 0.1, 3.35, 2.15);

        // Twin power supply units (V_BB left, V_CC right)
        addLabPowerSupply(vp, root, -2.35, 0, -0.35, 0.25);
        addLabPowerSupply(vp, root, 2.35, 0, -0.35, -0.25);
        addBindingPostPair(vp, root, -1.35, -1.35, 0.14, 0.45);
        addBindingPostPair(vp, root, 1.35, 1.35, 0.14, 0.45);

        // Central TO-92 NPN transistor package with 3 metallic leads (E, B, C)
        const body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.26, 0.26, 0.48, 20, 1, false, 0, Math.PI)), customMat(vp, { color: 0x111827, roughness: 0.36 }));
        body.position.set(0, 0.72, 0.1);
        const flatBack = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.52, 0.48, 0.08)), customMat(vp, { color: 0x1f2937, roughness: 0.42 }));
        flatBack.position.set(0, 0.72, 0.1);
        root.add(body, flatBack);
        const legMat = pbrMat(vp, 'aluminum');
        for (const lx of [-0.15, 0, 0.15]) {
          const leg = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 10)), legMat);
          leg.position.set(lx, 0.34, 0.1);
          root.add(leg);
        }

        // Base resistor (R_B) and Collector load resistor (R_C)
        const rbBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.095, 0.095, 0.56, 16)), customMat(vp, { color: 0xd6b07a, roughness: 0.5 }));
        rbBody.rotation.z = Math.PI / 2;
        rbBody.position.set(-0.76, 0.28, 0.1);
        const rcBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.095, 0.095, 0.56, 16)), customMat(vp, { color: 0x60a5fa, roughness: 0.45 }));
        rcBody.rotation.z = Math.PI / 2;
        rcBody.position.set(0.76, 0.28, 0.1);
        root.add(rbBody, rcBody);

        // Collector status LED dome + glow halo
        const ledBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.20, 0.12, 18)), pbrMat(vp, 'castIron'));
        ledBase.position.set(0.78, 0.20, -0.45);
        const ledMat = customMat(vp, { color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.15, transparent: true, opacity: 0.92, roughness: 0.18 });
        const ledDome = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.19, 18, 14)), ledMat);
        ledDome.position.set(0.78, 0.46, -0.45);
        const haloMat = customMat(vp, { color: 0x34d399, emissive: 0x34d399, emissiveIntensity: 0.9, transparent: true, opacity: 0.0, depthWrite: false });
        const halo = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.38, 16, 12)), haloMat);
        halo.position.set(0.78, 0.46, -0.45);
        root.add(ledBase, ledDome, halo);

        // Copper trace jumpers
        addJumperCable(vp, root, [-1.85, 0.42, -0.05], [-1.04, 0.28, 0.1], 0.16, 0x3b82f6);
        addJumperCable(vp, root, [-0.48, 0.28, 0.1], [0, 0.24, 0.1], 0.06, 0x3b82f6);
        addJumperCable(vp, root, [0.15, 0.24, 0.1], [0.48, 0.28, 0.1], 0.06, 0xef4444);
        addJumperCable(vp, root, [1.04, 0.28, 0.1], [0.78, 0.26, -0.45], 0.12, 0xef4444);
        addJumperCable(vp, root, [1.85, 0.42, -0.05], [0.95, 0.26, -0.45], 0.18, 0xef4444);
        addJumperCable(vp, root, [-0.15, 0.24, 0.1], [-0.15, 0.18, 0.78], 0.06, 0x1e293b);

        // Two analog readout dials behind board (I_C and V_CE)
        const icGauge = addDialGauge(vp, root, -0.62, 1.38, -0.82, 0.40, 0);
        const vceGauge = addDialGauge(vp, root, 0.62, 1.38, -0.82, 0.40, 0);

        if (vp.camera) {
          vp.camera.position.set(0, 2.35, 5.2);
          vp.controls?.target?.set(0, 0.75, -0.05);
        }
        return { ledMat, haloMat, halo, rbBody, rcBody, icGauge, vceGauge };
      },
      update3D(vp, ctx, st) {
        if (!ctx) return;
        const vbb = clamp(Number(st.vbb ?? 2.2), 0, 5);
        const vcc = clamp(Number(st.vcc ?? 9), 3, 15);
        const rbK = clamp(Number(st.rbKohm ?? 20), 10, 120);
        const rc = clamp(Number(st.rcOhm ?? 300), 100, 1000);
        const beta = clamp(Number(st.beta ?? 100), 40, 250);

        const icSat = Math.max(1e-4, (vcc - 0.2) / rc);
        let ic = 0;
        let vce = vcc;
        if (vbb > 0.7) {
          const ib = (vbb - 0.7) / (rbK * 1000);
          ic = Math.min(icSat, beta * ib);
          vce = Math.max(0.2, vcc - ic * rc);
        }
        const driveFrac = clamp(ic / icSat, 0, 1);
        ctx.ledMat.emissiveIntensity = 0.08 + driveFrac * 1.45;
        ctx.haloMat.opacity = driveFrac * 0.34;
        const hScale = 0.72 + driveFrac * 0.55;
        ctx.halo.scale.setScalar(hScale);
        const isSat = driveFrac >= 0.98;
        const hex = driveFrac < 0.02 ? 0x334155 : isSat ? 0x22c55e : 0xf59e0b;
        ctx.ledMat.color?.setHex?.(hex);
        ctx.ledMat.emissive?.setHex?.(hex);
        ctx.haloMat.color?.setHex?.(hex);

        ctx.rbBody.scale.x = 0.85 + ((rbK - 10) / 110) * 0.45;
        ctx.rcBody.scale.x = 0.85 + ((rc - 100) / 900) * 0.45;
        if (ctx.icGauge?.setFraction) ctx.icGauge.setFraction(clamp(driveFrac, 0, 1));
        if (ctx.vceGauge?.setFraction) ctx.vceGauge.setFraction(clamp(vce / Math.max(1, vcc), 0, 1));
      },
      render3D(vp, ctx, st, dt) { return this.update3D(vp, ctx, st, dt); }
    };
  }

  return null;
}
