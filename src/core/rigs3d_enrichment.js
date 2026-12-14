/**
 * Bespoke 3D Apparatus Rigs — Priority Enrichment (*-zengin) Experiments
 *  - FİZ.9.3.5-zengin  : Hava Kesesi ve Denizaltı Dalış Dengesi
 *  - FİZ.11.1.10-zengin: Sürtünmeli Eğimli Viraj ve ABS Fren Güvenliği
 *  - FİZ.12.1.3-zengin : Balistik Sarkaç ve Momentum–Enerji Korunumu
 *  - FİZ.12.4.4-zengin : NPN Transistör: Anahtarlama ve Akım Yükseltme
 */
import { CONST, solveBankedTurn } from './math.js';
import {
  clamp, deg2rad, pbrMat, customMat, addBench, addContactAO,
  orientCylinderSegment, addDialGauge, addLabPowerSupply,
  addJumperCable, addBindingPostPair, makeStandardCar3D,
  addInstrumentDisplay, makeRigCanvasTex, addFramedBoard3D,
  addCollarMount3D, makeHelixSpring
} from './rigs3d_helpers.js';

function getRootParent(vp) {
  return vp.simRoot || vp.scene;
}

function paintHudLines(disp, key, title, accent, lines) {
  if (!disp) return;
  disp.paint(key, (g) => {
    g.font = '700 24px "Outfit", system-ui, sans-serif';
    g.fillStyle = accent;
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText(title, 28, 22);
    lines.forEach((ln, i) => {
      g.font = i === 0 ? '800 30px "JetBrains Mono", monospace' : '600 23px "JetBrains Mono", monospace';
      g.fillStyle = i === 0 ? '#f8fafc' : '#cbd5e1';
      g.fillText(ln, 28, 62 + i * 38);
    });
  });
}

function makeVectorArrow3D(vp, colorHex) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const mat = customMat(vp, { color: colorHex, emissive: colorHex, emissiveIntensity: 0.28, roughness: 0.28, metalness: 0.15 });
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

        // Procedural pebble & underwater caustic floor texture
        const bedTex = makeRigCanvasTex(vp, 512, 256, (g, w, h) => {
          g.fillStyle = '#334155';
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 160; i++) {
            const px = (i * 73) % w;
            const py = (i * 41) % h;
            const pr = 3 + (i % 7);
            g.fillStyle = i % 3 === 0 ? '#475569' : i % 3 === 1 ? '#1e293b' : '#64748b';
            g.beginPath();
            g.ellipse(px, py, pr * 1.3, pr * 0.85, (i % 5) * 0.4, 0, Math.PI * 2);
            g.fill();
          }
          g.strokeStyle = 'rgba(125, 211, 252, 0.26)';
          g.lineWidth = 2.6;
          for (let i = 0; i < 18; i++) {
            g.beginPath();
            g.ellipse((i * 89 + 20) % w, (i * 53 + 18) % h, 26 + (i % 3) * 14, 14 + (i % 2) * 8, 0.35, 0, Math.PI * 2);
            g.stroke();
          }
        });
        const gravel = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(tankW - 0.08, 0.16, tankD - 0.08)),
          customMat(vp, bedTex ? { map: bedTex, roughness: 0.88 } : { color: 0x475569, roughness: 0.92 })
        );
        gravel.position.y = 0.18;
        const waterMat = customMat(vp, { color: 0x0284c7, transparent: true, opacity: 0.24, roughness: 0.12, metalness: 0.05, depthWrite: false });
        const water = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tankW - 0.08, tankH - 0.28, tankD - 0.08)), waterMat);
        water.position.y = 0.22 + (tankH - 0.28) * 0.5;
        const surface = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(tankW - 0.06, 0.036, tankD - 0.06)),
          customMat(vp, { color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 0.24, transparent: true, opacity: 0.58, roughness: 0.08 })
        );
        surface.position.y = tankH - 0.06;
        const glassMat = customMat(vp, { color: 0xe0f2fe, transparent: true, opacity: 0.13, roughness: 0.06, depthWrite: false });
        const glass = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tankW, tankH, tankD)), glassMat);
        glass.position.y = 0.12 + tankH * 0.5;

        // Vertical corner struts + anodized top rim collar
        const strutGeo = vp.track(new THREE.BoxGeometry(0.065, tankH + 0.04, 0.065));
        const strutMat = pbrMat(vp, 'steel');
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const st = new THREE.Mesh(strutGeo, strutMat);
            st.position.set(sx * tankW * 0.5, 0.12 + tankH * 0.5, sz * tankD * 0.5);
            root.add(st);
            const bolt = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.03, 0.03, 0.035, 6)), pbrMat(vp, 'brass'));
            bolt.position.set(sx * tankW * 0.5, tankH + 0.155, sz * tankD * 0.5);
            root.add(bolt);
          }
        }
        for (const sz of [-1, 1]) {
          const hRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tankW + 0.08, 0.055, 0.075)), pbrMat(vp, 'darkSteel'));
          hRail.position.set(0, tankH + 0.12, sz * tankD * 0.5);
          root.add(hRail);
        }
        for (const sx of [-1, 1]) {
          const sRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.075, 0.055, tankD + 0.08)), pbrMat(vp, 'darkSteel'));
          sRail.position.set(sx * tankW * 0.5, tankH + 0.12, 0);
          root.add(sRail);
        }

        // Graduated depth ruler strip on back-right wall
        const rulerTex = makeRigCanvasTex(vp, 96, 512, (g, w, h) => {
          g.fillStyle = '#0c192c';
          g.fillRect(0, 0, w, h);
          for (let i = 0; i <= 30; i++) {
            const y = 20 + (i / 30) * (h - 40);
            const maj = i % 5 === 0;
            g.fillStyle = maj ? '#7dd3fc' : '#0284c7';
            g.fillRect(0, y - 1, maj ? 34 : 18, maj ? 2.6 : 1.4);
            if (maj) {
              g.font = 'bold 20px monospace';
              g.fillStyle = '#e0f2fe';
              g.textBaseline = 'middle';
              g.fillText(`${i}m`, 40, y);
            }
          }
        });
        const rulerStrip = new THREE.Mesh(
          vp.track(new THREE.PlaneGeometry(0.28, tankH - 0.36)),
          customMat(vp, rulerTex ? { map: rulerTex, roughness: 0.42 } : { color: 0x0f172a })
        );
        rulerStrip.position.set(tankW * 0.5 - 0.21, 0.24 + (tankH - 0.36) * 0.5, -tankD * 0.5 + 0.045);
        root.add(rulerStrip);

        // Rising oxygen / ballast air bubbles
        const bubbles = [];
        const bubMat = customMat(vp, { color: 0xe0f2fe, emissive: 0x7dd3fc, emissiveIntensity: 0.45, transparent: true, opacity: 0.62, roughness: 0.06 });
        for (let i = 0; i < 12; i++) {
          const r = 0.022 + (i % 3) * 0.012;
          const bm = new THREE.Mesh(vp.track(new THREE.SphereGeometry(r, 10, 8)), bubMat);
          bm.userData = { phase: i * 0.57, bx: -1.15 + ((i * 0.53) % 2.3), bz: -0.4 + ((i * 0.37) % 0.8), spd: 0.38 + (i % 4) * 0.14 };
          root.add(bm);
          bubbles.push(bm);
        }

        // Front depth index markers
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

        // Detailed research submarine assembly
        const subGroup = new THREE.Group();
        const hullMat = customMat(vp, { color: 0xeab308, roughness: 0.26, metalness: 0.44 });
        const hull = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.32, 1.15, 24)), hullMat);
        hull.rotation.z = Math.PI / 2;
        const nose = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.32, 20, 16)), hullMat);
        nose.position.x = 0.575;
        const tail = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.32, 0.46, 20)), pbrMat(vp, 'steel'));
        tail.rotation.z = Math.PI / 2;
        tail.position.x = -0.805;
        const tower = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.38, 0.34, 0.20)), hullMat);
        tower.position.set(0.12, 0.38, 0);
        const hatch = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.11, 0.05, 14)), pbrMat(vp, 'brass'));
        hatch.position.set(0.06, 0.57, 0);
        const periscope = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 10)), pbrMat(vp, 'steel'));
        periscope.position.set(0.18, 0.62, 0);
        const periHead = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.05, 0.05)), pbrMat(vp, 'brass'));
        periHead.position.set(0.21, 0.74, 0);
        const fin = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.04, 0.78)), pbrMat(vp, 'steel'));
        fin.position.set(0.12, 0.04, 0);
        const rudder = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.52, 0.036)), pbrMat(vp, 'darkSteel'));
        rudder.position.set(-0.90, 0, 0);
        const nozzle = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.24, 0.028, 10, 24)), pbrMat(vp, 'darkSteel'));
        nozzle.rotation.y = Math.PI / 2;
        nozzle.position.x = -1.03;
        const bowLamp = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.075, 12, 10)), customMat(vp, { color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 1.35 }));
        bowLamp.position.set(0.88, 0.04, 0);
        for (const px of [0.46, -0.48]) {
          const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.072, 0.015, 8, 18)), pbrMat(vp, 'brass'));
          ring.position.set(px, 0.06, 0.315);
          const pane = new THREE.Mesh(vp.track(new THREE.CircleGeometry(0.062, 14)), customMat(vp, { color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.65 }));
          pane.position.set(px, 0.06, 0.318);
          subGroup.add(ring, pane);
        }
        for (const bx of [-0.36, 0.36]) {
          const rib = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.324, 0.014, 8, 24)), pbrMat(vp, 'darkSteel'));
          rib.rotation.y = Math.PI / 2;
          rib.position.x = bx;
          subGroup.add(rib);
        }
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
        const propHub = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.065, 12, 10)), bladeMat);
        propeller.add(b1, b2, propHub);
        subGroup.add(hull, nose, tail, tower, hatch, periscope, periHead, fin, rudder, nozzle, bowLamp, winFrame, ballastFill, propeller);
        carrier.add(subGroup);

        // Translucent fish with Boyle-compressible swim bladder
        const fishGroup = new THREE.Group();
        const fishBody = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.42, 22, 16)), customMat(vp, { color: 0x2dd4bf, transparent: true, opacity: 0.46, roughness: 0.22, depthWrite: false }));
        fishBody.scale.set(1.95, 0.85, 0.62);
        const fishTail = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.32, 0.52, 12)), customMat(vp, { color: 0x0d9488, transparent: true, opacity: 0.72 }));
        fishTail.rotation.z = -Math.PI / 2;
        fishTail.scale.set(1, 1, 0.35);
        fishTail.position.x = -0.88;
        const dorsalFin = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.22, 0.36, 10)), customMat(vp, { color: 0x14b8a6, transparent: true, opacity: 0.72 }));
        dorsalFin.scale.set(1.4, 1, 0.22);
        dorsalFin.position.set(-0.08, 0.42, 0);
        const bladder = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.24, 18, 14)), customMat(vp, { color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.55, roughness: 0.14 }));
        bladder.scale.set(1.55, 0.72, 0.62);
        const eye = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.055, 12, 10)), customMat(vp, { color: 0x0f172a }));
        eye.position.set(0.56, 0.08, 0.17);
        fishGroup.add(fishBody, fishTail, dorsalFin, bladder, eye);
        fishGroup.visible = false;
        carrier.add(fishGroup);

        // Force arrows (F_k emerald up, G orange down)
        const arrowB = makeVectorArrow3D(vp, 0x10b981);
        arrowB.position.set(-0.22, 0.35, 0);
        const arrowG = makeVectorArrow3D(vp, 0xf97316);
        arrowG.position.set(0.22, -0.35, 0);
        carrier.add(arrowB, arrowG);

        // Flanged pressure dial gauge + live telemetry sprite
        addCollarMount3D(vp, root, 0.19, 0.06, 2.35, 0, 0, pbrMat(vp, 'castIron'), 6);
        addContactAO(vp, root, 2.35, 0.004, 0, 0.56, 0.56);
        const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 12)), pbrMat(vp, 'steel'));
        post.position.set(2.35, 0.75, 0);
        root.add(post);
        const pressureGauge = addDialGauge(vp, root, 2.35, 1.65, 0, 0.42, -0.2);
        const hud = addInstrumentDisplay(vp, root, [2.35, 2.62, 0], 1.72, 0.90);

        if (vp.camera) {
          vp.camera.position.set(0.4, 2.25, 5.7);
          vp.controls?.target?.set(0.2, 1.48, 0);
        }
        return { carrier, subGroup, fishGroup, ballastFill, propeller, bladder, arrowB, arrowG, waterMat, pressureGauge, bubbles, hud, tankH, spin: 0 };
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

        const fVis = Math.max(0.05, fill);
        ctx.ballastFill.scale.y = fVis;
        ctx.ballastFill.position.y = -0.13 + fVis * 0.11;
        ctx.spin += clamp(dt, 0, 0.05) * (isFish ? 3.5 : 5.5);
        ctx.propeller.rotation.x = ctx.spin;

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

        const minY = 0.34, spanY = (ctx.tankH || 2.9) - 0.52;
        for (const b of ctx.bubbles || []) {
          const u = (ctx.spin * 0.08 * b.userData.spd + b.userData.phase) % 1;
          b.position.set(
            b.userData.bx + Math.sin(u * Math.PI * 4 + b.userData.phase) * 0.06,
            minY + u * spanY,
            b.userData.bz
          );
        }

        const sal = (rho - 1000) / 200;
        ctx.waterMat.color?.setRGB?.(0.01 + sal * 0.06, 0.52 - sal * 0.08, 0.78 - sal * 0.12);
        if (ctx.pressureGauge?.setFraction) ctx.pressureGauge.setFraction(clamp((pRatio - 1) / 3.6, 0, 1));
        const stateTag = Math.abs(fB - fG) < 0.04 ? 'Askıda Denge' : fB > fG ? 'Yükseliyor ▲' : 'Dalıyor ▼';
        paintHudLines(
          ctx.hud,
          `${isFish ? 'F' : 'S'}|${depth.toFixed(1)}|${pRatio.toFixed(2)}|${Math.round(fill * 100)}|${stateTag}`,
          isFish ? 'HAVA KESESİ (BOYLE)' : 'DENİZALTI BALASTI',
          '#38bdf8',
          [`h = ${depth.toFixed(1)} m · ${pRatio.toFixed(2)} atm`, `Balast: %${Math.round(fill * 100)} · ρ=${Math.round(rho)}`, stateTag]
        );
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

        // Textured asphalt lane surface
        const roadTex = makeRigCanvasTex(vp, 512, 512, (g, w, h) => {
          g.fillStyle = '#334155';
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 650; i++) {
            const px = (i * 97) % w, py = (i * 53) % h;
            g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(2,6,23,0.16)';
            g.fillRect(px, py, 3, 3);
          }
          g.fillStyle = '#f8fafc';
          g.fillRect(28, 0, 10, h);
          g.fillRect(w - 38, 0, 10, h);
          g.fillStyle = '#facc15';
          for (let y = 16; y < h; y += 72) g.fillRect(w * 0.5 - 6, y, 12, 42);
        });
        const roadMat = customMat(vp, roadTex
          ? { map: roadTex, color: 0xe2e8f0, roughness: 0.78, metalness: 0.08 }
          : { color: 0x1e293b, roughness: 0.78, metalness: 0.08 });
        const deck = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.8, 0.18, 2.7)), roadMat);
        deck.position.set(1.9, 0, 0);
        deck.receiveShadow = true;
        deckPivot.add(deck);

        // Alternating red-white racing rumble kerbs
        const kerbTex = makeRigCanvasTex(vp, 64, 512, (g, w, h) => {
          for (let i = 0; i < 10; i++) {
            g.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
            g.fillRect(0, i * (h / 10), w, h / 10 + 1);
          }
        });
        const kerbMat = customMat(vp, kerbTex ? { map: kerbTex, roughness: 0.55 } : { color: 0xdc2626, roughness: 0.6 });
        const innerCurb = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.20, 0.22, 2.72)), kerbMat);
        innerCurb.position.set(0.10, 0.015, 0);
        const outerCurb = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.20, 0.22, 2.72)), kerbMat);
        outerCurb.position.set(3.70, 0.015, 0);
        deckPivot.add(innerCurb, outerCurb);

        // Outer guardrail & yellow chevron turn board
        const chevTex = makeRigCanvasTex(vp, 256, 96, (g, w, h) => {
          g.fillStyle = '#0f172a';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#facc15';
          for (let cx = 20; cx < w; cx += 62) {
            g.beginPath();
            g.moveTo(cx, 12); g.lineTo(cx + 28, 12); g.lineTo(cx + 48, h * 0.5);
            g.lineTo(cx + 28, h - 12); g.lineTo(cx, h - 12); g.lineTo(cx + 20, h * 0.5);
            g.closePath();
            g.fill();
          }
        });
        const railBeam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.05, 0.14, 2.66)), pbrMat(vp, 'steel'));
        railBeam.position.set(3.78, 0.38, 0);
        deckPivot.add(railBeam);
        for (const pz of [-1.15, 0, 1.15]) {
          const gp = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.42, 0.06)), pbrMat(vp, 'darkSteel'));
          gp.position.set(3.81, 0.26, pz);
          deckPivot.add(gp);
        }
        const chevBoard = new THREE.Mesh(
          vp.track(new THREE.PlaneGeometry(1.15, 0.38)),
          customMat(vp, chevTex ? { map: chevTex, roughness: 0.4 } : { color: 0xfacc15 })
        );
        chevBoard.position.set(3.74, 0.64, -0.35);
        chevBoard.rotation.y = -Math.PI / 2;
        deckPivot.add(chevBoard);

        // Hinge trunnions & twin hydraulic support struts
        for (const hz of [-1.05, 1.05]) {
          addCollarMount3D(vp, root, 0.14, 0.06, -1.6, 0, hz, pbrMat(vp, 'castIron'), 4);
          const pin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 12)), pbrMat(vp, 'brass'));
          pin.rotation.x = Math.PI / 2;
          pin.position.set(-1.6, 0.14, hz);
          root.add(pin);
        }
        const strut = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.10, 1, 16)), pbrMat(vp, 'steel'));
        const strutRear = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.10, 1, 16)), pbrMat(vp, 'steel'));
        root.add(strut, strutRear);

        const angArc = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.92, 0.016, 8, 28, Math.PI * 0.22)), pbrMat(vp, 'brass'));
        angArc.position.set(-1.6, 0.14, 1.38);
        root.add(angArc);

        // Flagship car properly unwrapped from makeStandardCar3D().group
        const carHolder = new THREE.Group();
        carHolder.position.set(1.9, 0.11, 0);
        const carObj = makeStandardCar3D(vp, 0xea580c, { length: 1.55, forward: '+z', contactAO: true });
        carHolder.add(carObj.group || carObj);

        // Local normal (N) and static friction (f_s) vectors
        const arrowN = makeVectorArrow3D(vp, 0x38bdf8);
        arrowN.position.set(0, 0.55, 0);
        const arrowF = makeVectorArrow3D(vp, 0xf59e0b);
        arrowF.position.set(0, 0.16, 0.62);
        carHolder.add(arrowN, arrowF);
        deckPivot.add(carHolder);

        const arrowG = makeVectorArrow3D(vp, 0xef4444);
        root.add(arrowG);

        // Flanged safety beacon tower + halo + live HUD
        addCollarMount3D(vp, root, 0.16, 0.05, -2.45, 0, -0.9, pbrMat(vp, 'castIron'), 4);
        const pole = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 12)), pbrMat(vp, 'castIron'));
        pole.position.set(-2.45, 0.75, -0.9);
        const beaconCap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.19, 0.08, 16)), pbrMat(vp, 'darkSteel'));
        beaconCap.position.set(-2.45, 1.46, -0.9);
        const beaconMat = customMat(vp, { color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.85 });
        const beacon = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.18, 16, 14)), beaconMat);
        beacon.position.set(-2.45, 1.62, -0.9);
        const beaconHaloMat = customMat(vp, { color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.9, transparent: true, opacity: 0.25, depthWrite: false });
        const beaconHalo = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.32, 14, 12)), beaconHaloMat);
        beaconHalo.position.set(-2.45, 1.62, -0.9);
        root.add(pole, beaconCap, beacon, beaconHalo);
        const hud = addInstrumentDisplay(vp, root, [-2.12, 2.52, -0.85], 1.88, 0.94);

        const brakingBoard = new THREE.Group();
        brakingBoard.position.set(0.15, 0.025, 1.97);
        root.add(brakingBoard);
        const laneGeometry = vp.track(new THREE.BoxGeometry(4.94, 0.075, 0.36));
        const trackMat = pbrMat(vp, 'darkSteel', 0x436068);
        const tickGeometry = vp.track(new THREE.BoxGeometry(0.018, 0.008, 0.30));
        const markerGeometry = vp.track(new THREE.BoxGeometry(0.075, 0.10, 0.29));
        const lineGeometry = vp.track(new THREE.BoxGeometry(1, 0.008, 0.025));
        const brakingLanes = [0x74d3b1, 0xed967a].map((color, index) => {
          const z = 0.44 * index;
          const lane = new THREE.Mesh(laneGeometry, trackMat);
          lane.position.set(0, 0.04, z);
          lane.receiveShadow = true;
          brakingBoard.add(lane);
          const material = customMat(vp, { color, roughness: 0.48, metalness: 0.23 });
          for (let tick = 0; tick <= 4; tick++) {
            const mark = new THREE.Mesh(tickGeometry, pbrMat(vp, 'steel'));
            mark.position.set(-2.28 + 4.56 * tick / 4, 0.083, z);
            brakingBoard.add(mark);
          }
          const stop = new THREE.Mesh(markerGeometry, material);
          stop.position.set(-2.28, 0.115, z);
          const tread = [-0.073, 0.073].map(offset => {
            const line = new THREE.Mesh(lineGeometry, material);
            line.position.set(-2.28, 0.089, z + offset);
            brakingBoard.add(line);
            return line;
          });
          brakingBoard.add(stop);
          return { stop, tread };
        });
        const brakingReadout = addInstrumentDisplay(vp, root, [-2.10, 0.59, 1.96], 1.43, 0.56);
        vp.setCamera([0.3, 4.2, 7.0], [0.15, 1.08, 0.5]);
        return { deckPivot, roadMat, strut, strutRear, carHolder, carWheels: carObj.wheels || [],
          arrowN, arrowF, arrowG, beaconMat, beaconHaloMat, hud, brakingLanes, brakingReadout, wheelAng: 0, skipStudioPerimeter: true };
      },
      update3D(vp, ctx, st, dt = 0.016) {
        if (!ctx) return;
        const R = Math.max(20, Number(st.radius ?? 100));
        const angDeg = clamp(Number(st.angle ?? 12), 0, 30);
        const muS = clamp(Number(st.muS ?? 0.5), 0.15, 0.9);
        const vKmh = clamp(Number(st.speedKmh ?? 100), 30, 200);
        const values = solveBankedTurn(R, angDeg, muS, vKmh);
        const v = values.v;
        const vMin = values.vMinKmh / 3.6;
        const vMax = values.vMaxKmh / 3.6;
        const fReq = values.fReq / values.mass;
        const nAcc = values.nForce / values.mass;
        const th = deg2rad(angDeg);
        const sT = Math.sin(th), cT = Math.cos(th);
        const distances = [values.dAbs, values.dLocked];
        ctx.brakingLanes.forEach(({ stop, tread }, index) => {
          const length = 4.56 * distances[index] / values.brakingScaleM;
          stop.position.x = -2.28 + length;
          for (const line of tread) {
            line.scale.x = length;
            line.position.x = -2.28 + length / 2;
          }
        });
        paintHudLines(ctx.brakingReadout, distances.join('/') + '/' + values.brakingScaleM, 'FREN DENEYİ', '#bbd9cf', [
          'ABS ' + distances[0].toFixed(1) + ' m',
          'Kilitli ' + distances[1].toFixed(1) + ' m',
          'Ölçek 0–' + values.brakingScaleM + ' m'
        ]);

        ctx.deckPivot.rotation.z = th;
        const endX = -1.6 + 3.45 * cT;
        const endY = 0.14 + 3.45 * sT;
        orientCylinderSegment(vp.THREE, ctx.strut, endX, 0.02, 0.85, endX, Math.max(0.08, endY - 0.08), 0.85, 1);
        orientCylinderSegment(vp.THREE, ctx.strutRear, endX, 0.02, -0.85, endX, Math.max(0.08, endY - 0.08), -0.85, 1);
        ctx.wheelAng = (ctx.wheelAng || 0) + v * clamp(dt, 0, 0.05) * 1.4;
        for (const w of ctx.carWheels || []) w.rotation.x = ctx.wheelAng;

        const offset = v > vMax
          ? clamp((v - vMax) / 14, 0.25, 1.05)
          : v < vMin
            ? -clamp((vMin - v) / 10, 0.25, 0.95)
            : clamp(fReq / Math.max(1, muS * nAcc), -1, 1) * 0.18;
        const localX = 1.9 + offset;
        ctx.carHolder.position.x = localX;

        if (muS <= 0.28) ctx.roadMat.color?.setHex?.(0x93c5fd);
        else if (muS <= 0.48) ctx.roadMat.color?.setHex?.(0x94a3b8);
        else ctx.roadMat.color?.setHex?.(0xe2e8f0);

        setArrowLengthY(ctx.arrowN, clamp(nAcc / CONST.g, 0.6, 1.65) * 0.95);
        const fLen = clamp(Math.abs(fReq) / 8.0, 0, 1.25);
        ctx.arrowF.visible = fLen > 0.05;
        if (ctx.arrowF.visible) {
          ctx.arrowF.userData.shaft.scale.set(1, fLen, 1);
          ctx.arrowF.userData.shaft.position.y = fLen * 0.5;
          ctx.arrowF.userData.head.position.y = fLen + 0.09;
          ctx.arrowF.rotation.z = fReq >= 0 ? Math.PI / 2 : -Math.PI / 2;
        }

        const wx = -1.6 + localX * cT - 0.45 * sT;
        const wy = 0.14 + localX * sT + 0.45 * cT;
        ctx.arrowG.position.set(wx, wy, 0);
        setArrowLengthY(ctx.arrowG, -0.95);

        const hex = v > vMax ? 0xef4444 : v < vMin ? 0xf59e0b : 0x10b981;
        ctx.beaconMat.color?.setHex?.(hex);
        ctx.beaconMat.emissive?.setHex?.(hex);
        ctx.beaconHaloMat?.color?.setHex?.(hex);
        ctx.beaconHaloMat?.emissive?.setHex?.(hex);
        const status = v > vMax ? 'DIŞA SAVRULMA!' : v < vMin ? 'İÇE KAYMA!' : 'GÜVENLİ VİRAJ';
        paintHudLines(
          ctx.hud,
          `${angDeg.toFixed(0)}|${vKmh.toFixed(0)}|${muS.toFixed(2)}|${status}`,
          'EĞİMLİ VİRAJ DİNAMİĞİ',
          v > vMax ? '#f87171' : v < vMin ? '#fbbf24' : '#34d399',
          [`v = ${Math.round(vKmh)} km/h · θ = ${angDeg.toFixed(0)}°`, `Aralık: ${Math.round(vMin * 3.6)}–${Math.round(vMax * 3.6)} km/h`, `${status} (μs=${muS.toFixed(2)})`]
        );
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

        // Portal suspension frame with bolted base flanges & brass bearing caps
        const frameMat = pbrMat(vp, 'castIron');
        const postGeo = vp.track(new THREE.CylinderGeometry(0.055, 0.065, 2.95, 14));
        for (const sz of [-0.62, 0.62]) {
          addCollarMount3D(vp, root, 0.18, 0.06, 0.35, 0, sz, frameMat, 6);
          const p = new THREE.Mesh(postGeo, frameMat);
          p.position.set(0.35, 1.475, sz);
          root.add(p);
          const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.085, 0.085, 0.10, 14)), pbrMat(vp, 'brass'));
          cap.position.set(0.35, 2.92, sz);
          root.add(cap);
        }
        const bar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.05, 1.45, 14)), pbrMat(vp, 'steel'));
        bar.rotation.x = Math.PI / 2;
        bar.position.set(0.35, 2.90, 0);
        root.add(bar);

        // Engraved quadrant protractor board behind witness needle
        const protTex = makeRigCanvasTex(vp, 256, 256, (g, w, h) => {
          g.fillStyle = '#0f172a';
          g.fillRect(0, 0, w, h);
          g.strokeStyle = '#fbbf24';
          g.lineWidth = 3;
          g.beginPath();
          g.arc(36, 36, 184, 0, Math.PI * 0.5);
          g.stroke();
          for (let deg = 0; deg <= 90; deg += 5) {
            const a = Math.PI * 0.5 - (deg * Math.PI) / 180;
            const maj = deg % 15 === 0;
            const r0 = maj ? 160 : 172;
            g.strokeStyle = maj ? '#f8fafc' : '#64748b';
            g.lineWidth = maj ? 2.4 : 1.2;
            g.beginPath();
            g.moveTo(36 + Math.cos(a) * r0, 36 + Math.sin(a) * r0);
            g.lineTo(36 + Math.cos(a) * 184, 36 + Math.sin(a) * 184);
            g.stroke();
            if (deg % 30 === 0) {
              g.fillStyle = '#fde68a';
              g.font = 'bold 20px monospace';
              g.fillText(`${deg}°`, 24 + Math.cos(a) * 134, 42 + Math.sin(a) * 134);
            }
          }
        });
        addFramedBoard3D(vp, root, 1.06, 1.06, 0.04, protTex, 0.78, 2.46, -0.58, 0, 0, 0xf59e0b);
        const arc = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.72, 0.018, 10, 32, Math.PI * 0.6)), pbrMat(vp, 'brass'));
        arc.position.set(0.35, 2.90, -0.52);
        arc.rotation.z = -Math.PI * 0.5;
        root.add(arc);
        const peakArm = new THREE.Group();
        peakArm.position.set(0.35, 2.90, -0.50);
        const peakRod = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.025, 0.85, 0.025)), customMat(vp, { color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.55 }));
        peakRod.position.y = -0.425;
        peakArm.add(peakRod);
        root.add(peakArm);

        // Wood-grain catcher block with steel clamping straps & brass muzzle bore rim
        const woodTex = makeRigCanvasTex(vp, 256, 128, (g, w, h) => {
          g.fillStyle = '#b45309';
          g.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 6) {
            g.fillStyle = y % 12 === 0 ? 'rgba(69, 26, 3, 0.28)' : 'rgba(254, 243, 199, 0.08)';
            g.fillRect(0, y, w, 3);
          }
          g.fillStyle = '#334155';
          g.fillRect(28, 0, 14, h);
          g.fillRect(w - 42, 0, 14, h);
        });
        const pivot = new THREE.Group();
        pivot.position.set(0.35, 2.90, 0);
        const rodMat = pbrMat(vp, 'steel');
        const rod1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.02, 0.02, 1, 10)), rodMat);
        const rod2 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.02, 0.02, 1, 10)), rodMat);
        const block = new THREE.Mesh(
          vp.track(new THREE.BoxGeometry(0.68, 0.44, 0.48)),
          customMat(vp, woodTex ? { map: woodTex, roughness: 0.62 } : { color: 0xb45309, roughness: 0.68 })
        );
        const cavity = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14)), customMat(vp, { color: 0x0f172a }));
        cavity.rotation.z = Math.PI / 2;
        cavity.position.x = -0.33;
        const cavityRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.125, 0.02, 10, 20)), pbrMat(vp, 'brass'));
        cavityRim.rotation.y = Math.PI / 2;
        cavityRim.position.x = -0.345;
        block.add(cavity, cavityRim);
        pivot.add(rod1, rod2, block);
        root.add(pivot);

        // Brass spring-launcher assembly with recoil spring & muzzle flash orb
        const basePlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.38, 0.08, 0.78)), pbrMat(vp, 'darkSteel'));
        basePlate.position.set(-2.02, 0.04, 0);
        const stand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.85, 0.65, 0.48)), frameMat);
        stand.position.set(-2.15, 0.325, 0);
        const barrel = new THREE.Group();
        barrel.position.set(-1.78, 0.82, 0);
        const tube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.12, 1.18, 20)), pbrMat(vp, 'brass'));
        tube.rotation.z = Math.PI / 2;
        const muzzleRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.115, 0.024, 10, 22)), pbrMat(vp, 'knurledBrass'));
        muzzleRing.rotation.y = Math.PI / 2;
        muzzleRing.position.x = 0.58;
        const breech = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.135, 0.135, 0.18, 16)), pbrMat(vp, 'darkSteel'));
        breech.rotation.z = Math.PI / 2;
        breech.position.x = -0.60;
        const recoilSpring = makeHelixSpring(vp, 7, 0.075, 0.015, 0xe2e8f0);
        recoilSpring.rotation.z = Math.PI / 2;
        recoilSpring.position.x = -0.78;
        const flashMat = customMat(vp, { color: 0xfef08a, emissive: 0xf97316, emissiveIntensity: 1.5, transparent: true, opacity: 0, depthWrite: false });
        const flash = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.22, 12, 10)), flashMat);
        flash.position.x = 0.68;
        barrel.add(tube, muzzleRing, breech, recoilSpring, flash);
        root.add(basePlate, stand, barrel);

        const bullet = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.085, 16, 12)), customMat(vp, { color: 0xf59e0b, metalness: 0.82, roughness: 0.20 }));
        root.add(bullet);
        const hud = addInstrumentDisplay(vp, root, [-2.05, 2.38, -0.35], 1.80, 0.92);

        if (vp.camera) {
          vp.camera.position.set(0.1, 2.1, 5.6);
          vp.controls?.target?.set(0.1, 1.35, 0);
        }
        return { pivot, rod1, rod2, block, stand, barrel, bullet, peakArm, flashMat, flash, hud };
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
          const fi = u < 0.28 ? 1 - u / 0.28 : 0;
          ctx.flashMat.opacity = fi * 0.72;
          ctx.flash.scale.setScalar(0.6 + fi * 1.1);
        } else {
          const ts = tCycle - 0.45;
          const omega = Math.sqrt(CONST.g / L);
          const theta = thMax * Math.sin(omega * ts) * Math.exp(-ts * 0.32);
          ctx.pivot.rotation.z = clamp(theta, -Math.PI * 0.9, Math.PI * 0.95);
          ctx.bullet.visible = false;
          ctx.flashMat.opacity = 0;
        }
        paintHudLines(
          ctx.hud,
          `${Math.round(v0)}|${Math.round(m * 1000)}|${M.toFixed(1)}|${hM.toFixed(2)}`,
          'BALİSTİK SARKAÇ',
          '#fbbf24',
          [`v0 = ${Math.round(v0)} m/s -> vo = ${vCom.toFixed(2)}`, `hmax = ${hM.toFixed(2)} m · θ = ${(thMax * 180 / Math.PI).toFixed(1)}°`, `m=${Math.round(m * 1000)} g · M=${M.toFixed(1)} kg`]
        );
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

        // Etched dark-emerald PCB with copper traces, gold solder pads & silkscreen
        const pcbTex = makeRigCanvasTex(vp, 512, 320, (g, w, h) => {
          g.fillStyle = '#0c2920';
          g.fillRect(0, 0, w, h);
          g.strokeStyle = 'rgba(52, 211, 153, 0.11)';
          g.lineWidth = 1;
          for (let x = 20; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
          for (let y = 20; y < h; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
          g.strokeStyle = '#d97706';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(46, 160); g.lineTo(256, 160); g.lineTo(256, 118);
          g.moveTo(280, 160); g.lineTo(440, 160); g.lineTo(440, 74); g.lineTo(380, 74);
          g.moveTo(232, 160); g.lineTo(232, 268); g.lineTo(46, 268);
          g.stroke();
          g.fillStyle = '#fbbf24';
          const pads = [[46, 160], [135, 160], [190, 160], [232, 160], [256, 160], [280, 160], [330, 160], [380, 160], [380, 74], [232, 268]];
          for (const [px, py] of pads) {
            g.beginPath();
            g.arc(px, py, 7, 0, Math.PI * 2);
            g.fill();
          }
          g.strokeStyle = 'rgba(226, 232, 240, 0.45)';
          g.lineWidth = 2;
          g.strokeRect(12, 12, w - 24, h - 24);
          g.fillStyle = '#e2e8f0';
          g.font = 'bold 18px monospace';
          g.fillText('V_BB', 26, 140);
          g.fillText('R_B', 118, 134);
          g.fillText('E  B  C', 220, 196);
          g.fillText('NPN 2N2222', 198, 102);
          g.fillText('R_C', 360, 134);
          g.fillText('LED', 360, 52);
          g.fillText('GND', 208, 294);
        });
        const pcb = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.2, 0.14, 2.0)), customMat(vp, { color: 0x0f2922, roughness: 0.58, metalness: 0.15 }));
        pcb.position.set(0, 0.07, 0.1);
        const pcbTop = new THREE.Mesh(
          vp.track(new THREE.PlaneGeometry(3.14, 1.94)),
          customMat(vp, pcbTex ? { map: pcbTex, roughness: 0.42, metalness: 0.14 } : { color: 0x0f2922 })
        );
        pcbTop.rotation.x = -Math.PI / 2;
        pcbTop.position.set(0, 0.143, 0.1);
        root.add(pcb, pcbTop);
        for (const sx of [-1.45, 1.45]) {
          for (const sz of [-0.75, 0.95]) {
            const standoff = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 6)), pbrMat(vp, 'brass'));
            standoff.position.set(sx, 0.16, sz);
            root.add(standoff);
          }
        }
        addContactAO(vp, root, 0, 0.004, 0.1, 3.35, 2.15);

        // Twin power supplies
        addLabPowerSupply(vp, root, -2.35, 0, -0.35, 0.25);
        addLabPowerSupply(vp, root, 2.35, 0, -0.35, -0.25);
        addBindingPostPair(vp, root, -1.35, -1.35, 0.14, 0.45);
        addBindingPostPair(vp, root, 1.35, 1.35, 0.14, 0.45);

        // Central TO-92 transistor package with steel thermal tab & 3 leads
        const body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.26, 0.26, 0.48, 20, 1, false, 0, Math.PI)), customMat(vp, { color: 0x111827, roughness: 0.36 }));
        body.position.set(0, 0.72, 0.1);
        const flatBack = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.52, 0.48, 0.08)), customMat(vp, { color: 0x1f2937, roughness: 0.42 }));
        flatBack.position.set(0, 0.72, 0.1);
        const heatsink = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.56, 0.72, 0.05)), pbrMat(vp, 'steel'));
        heatsink.position.set(0, 0.84, 0.02);
        root.add(body, flatBack, heatsink);
        const legMat = pbrMat(vp, 'steel');
        for (const lx of [-0.15, 0, 0.15]) {
          const leg = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 10)), legMat);
          leg.position.set(lx, 0.34, 0.1);
          root.add(leg);
        }

        // Axial resistors with metallic color-code stripes
        const rbBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.095, 0.095, 0.56, 16)), customMat(vp, { color: 0xd6b07a, roughness: 0.5 }));
        rbBody.rotation.z = Math.PI / 2;
        rbBody.position.set(-0.76, 0.28, 0.1);
        const rcBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.095, 0.095, 0.56, 16)), customMat(vp, { color: 0x60a5fa, roughness: 0.45 }));
        rcBody.rotation.z = Math.PI / 2;
        rcBody.position.set(0.76, 0.28, 0.1);
        const bandGeo = vp.track(new THREE.CylinderGeometry(0.099, 0.099, 0.04, 16));
        bandGeo.rotateZ?.(Math.PI / 2);
        [0xdc2626, 0x0f172a, 0xf97316, 0xfbbf24].forEach((c, i) => {
          const b = new THREE.Mesh(bandGeo, customMat(vp, { color: c, roughness: 0.3 }));
          b.position.set(-0.92 + i * 0.105, 0.28, 0.1);
          root.add(b);
        });
        [0xf97316, 0x0f172a, 0x92400e, 0xfbbf24].forEach((c, i) => {
          const b = new THREE.Mesh(bandGeo, customMat(vp, { color: c, roughness: 0.3 }));
          b.position.set(0.60 + i * 0.105, 0.28, 0.1);
          root.add(b);
        });
        root.add(rbBody, rcBody);

        // Animated current carrier dots
        const carrierDots = [];
        const ibMat = customMat(vp, { color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.3 });
        const icMat = customMat(vp, { color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 1.4 });
        for (let i = 0; i < 4; i++) {
          const db = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.032, 10, 8)), ibMat);
          db.userData = { branch: 'b', phase: i * 0.25 };
          const dc = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.044, 10, 8)), icMat);
          dc.userData = { branch: 'c', phase: i * 0.25 };
          root.add(db, dc);
          carrierDots.push(db, dc);
        }

        // Collector status LED dome + halo
        const ledBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.20, 0.12, 18)), pbrMat(vp, 'castIron'));
        ledBase.position.set(0.78, 0.20, -0.45);
        const ledMat = customMat(vp, { color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.15, transparent: true, opacity: 0.92, roughness: 0.18 });
        const ledDome = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.19, 18, 14)), ledMat);
        ledDome.position.set(0.78, 0.46, -0.45);
        const haloMat = customMat(vp, { color: 0x34d399, emissive: 0x34d399, emissiveIntensity: 0.9, transparent: true, opacity: 0.0, depthWrite: false });
        const halo = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.38, 16, 12)), haloMat);
        halo.position.set(0.78, 0.46, -0.45);
        root.add(ledBase, ledDome, halo);

        // Jumper cables
        addJumperCable(vp, root, [-1.85, 0.42, -0.05], [-1.04, 0.28, 0.1], 0.16, 0x3b82f6);
        addJumperCable(vp, root, [-0.48, 0.28, 0.1], [0, 0.24, 0.1], 0.06, 0x3b82f6);
        addJumperCable(vp, root, [0.15, 0.24, 0.1], [0.48, 0.28, 0.1], 0.06, 0xef4444);
        addJumperCable(vp, root, [1.04, 0.28, 0.1], [0.78, 0.26, -0.45], 0.12, 0xef4444);
        addJumperCable(vp, root, [1.85, 0.42, -0.05], [0.95, 0.26, -0.45], 0.18, 0xef4444);
        addJumperCable(vp, root, [-0.15, 0.24, 0.1], [-0.15, 0.18, 0.78], 0.06, 0x1e293b);

        // Mounted riser columns + twin analog dial gauges + telemetry HUD
        for (const gx of [-0.62, 0.62]) {
          addCollarMount3D(vp, root, 0.13, 0.045, gx, 0.14, -0.82, pbrMat(vp, 'castIron'), 4);
          const gp = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.036, 0.90, 12)), pbrMat(vp, 'steel'));
          gp.position.set(gx, 0.59, -0.82);
          root.add(gp);
        }
        const icGauge = addDialGauge(vp, root, -0.62, 1.38, -0.82, 0.40, 0);
        const vceGauge = addDialGauge(vp, root, 0.62, 1.38, -0.82, 0.40, 0);
        const hud = addInstrumentDisplay(vp, root, [0, 2.28, -0.82], 2.08, 0.96);

        if (vp.camera) {
          vp.camera.position.set(0, 2.35, 5.2);
          vp.controls?.target?.set(0, 0.75, -0.05);
        }
        return { ledMat, haloMat, halo, rbBody, rcBody, icGauge, vceGauge, carrierDots, hud, phaseT: 0 };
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
        ctx.halo.scale.setScalar(0.72 + driveFrac * 0.55);
        const isSat = driveFrac >= 0.98;
        const hex = driveFrac < 0.02 ? 0x334155 : isSat ? 0x22c55e : 0xf59e0b;
        ctx.ledMat.color?.setHex?.(hex);
        ctx.ledMat.emissive?.setHex?.(hex);
        ctx.haloMat.color?.setHex?.(hex);

        ctx.rbBody.scale.x = 0.85 + ((rbK - 10) / 110) * 0.45;
        ctx.rcBody.scale.x = 0.85 + ((rc - 100) / 900) * 0.45;
        if (ctx.icGauge?.setFraction) ctx.icGauge.setFraction(clamp(driveFrac, 0, 1));
        if (ctx.vceGauge?.setFraction) ctx.vceGauge.setFraction(clamp(vce / Math.max(1, vcc), 0, 1));

        ctx.phaseT = (ctx.phaseT || 0) + 0.025 * (0.25 + driveFrac * 2.2);
        for (const d of ctx.carrierDots || []) {
          d.visible = driveFrac > 0.02;
          const u = (ctx.phaseT + d.userData.phase) % 1;
          d.position.set(d.userData.branch === 'b' ? -1.32 + u * 1.24 : 1.32 - u * 1.16, 0.18, 0.1);
        }
        const ibUa = vbb > 0.7 ? ((vbb - 0.7) / (rbK * 1000)) * 1e6 : 0;
        const region = driveFrac < 0.02 ? 'KESİM (OFF)' : isSat ? 'DOYUM (ON)' : 'AKTİF YÜKSELTME';
        paintHudLines(
          ctx.hud,
          `${ibUa.toFixed(0)}|${(ic * 1000).toFixed(1)}|${vce.toFixed(2)}|${region}`,
          'NPN TRANSİSTÖR (2N2222)',
          driveFrac < 0.02 ? '#94a3b8' : isSat ? '#4ade80' : '#fbbf24',
          [`I_C = ${(ic * 1000).toFixed(1)} mA · I_B = ${ibUa.toFixed(0)} μA`, `V_CE = ${vce.toFixed(2)} V · β = ${Math.round(beta)}`, region]
        );
      },
      render3D(vp, ctx, st, dt) { return this.update3D(vp, ctx, st, dt); }
    };
  }

  return null;
}
