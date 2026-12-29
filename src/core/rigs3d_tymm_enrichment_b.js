import {echoBench} from './medical_models.js';
import { rocketShell } from './apparatus_detail.js';
import { solveVehicleEff } from '../sims/grade12/enrichment_tymm.js';
import { waterRocketFrame, solveUltrasound } from '../sims/grade12/enrichment_tymm_extra.js';
/**
 * Bespoke 3D Apparatus Rigs — Enrichment (*-zengin) TYMM Experiments (Grades 11–12, 11 Rigs)
 */
import { CONST, solveMovingProjectile, solveRaceCar, solveParallelSlab, solveCompoundOptic, solveMagMaterial, solveMetalDetector } from './math.js';
import {
  clamp, lerp, deg2rad, pbrMat, customMat, addBench, orientCylinderSegment,
  makeHelixSpring, addContactAO, addOpticalPost, addDialGauge, addCalibratedMass,
  addOpticalLantern, addOpticsLens, addInstrumentDisplay, makeStandardCar3D,
  makeRigCanvasTex, addFramedBoard3D, addMetricRail3D, addCoolingFinStack3D,
  addCollarMount3D, addTrussTower3D, addGlowingRing3D
} from './rigs3d_helpers.js';

// 20 cm spans the liquid column. The reflecting surface is the top of the insert.
const interfaceY=depthCm=>2.154-.1*depthCm;

function getRoot(vp) {
  return vp.simRoot || vp.scene;
}

function setCam(vp, x, y, z, tx = 0, ty = 1.1, tz = 0) {
  if (vp?.setCamera) return vp.setCamera([x, y, z], [tx, ty, tz]);
  if (vp?.camera?.position?.set) vp.camera.position.set(x, y, z);
  if (vp?.controls?.target?.set) vp.controls.target.set(tx, ty, tz);
}

function setNeedle(gauge, frac) {
  if (gauge?.needle) gauge.needle.rotation.z = lerp(2.15, -2.15, clamp(frac, 0, 1));
}

function makeArrow(vp, parent, colorHex, shaftR = 0.032, headR = 0.082, opacity = 1) {
  const THREE = vp.THREE;
  const mat = customMat(vp, {
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.30,
    roughness: 0.30,
    metalness: 0.18,
    transparent: opacity < 1,
    opacity
  });
  const grp = new THREE.Group();
  const shaft = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(shaftR, shaftR, 1, 12)), mat);
  const head = new THREE.Mesh(vp.track(new THREE.ConeGeometry(headR, 1, 14)), mat);
  grp.add(shaft, head);
  grp.userData = { shaft, head, mat };
  if (parent) parent.add(grp);
  return grp;
}

function setArrow(THREE, arrow, x1, y1, z1, x2, y2, z2, maxHead = 0.24) {
  if (!arrow) return;
  const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
  const len = Math.hypot(dx, dy, dz);
  arrow.visible = len > 0.03;
  if (!arrow.visible) return;
  const headL = Math.min(maxHead, len * 0.34);
  const shaftL = Math.max(0.005, len - headL);
  const { shaft, head } = arrow.userData;
  arrow.position.set(x1, y1, z1);
  arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
  shaft.scale.set(1, shaftL, 1);
  shaft.position.set(0, shaftL * 0.5, 0);
  head.scale.set(1, headL, 1);
  head.position.set(0, shaftL + headL * 0.5, 0);
}

function makeSeg(vp, parent, colorHex, r = 0.02, opacity = 0.92) {
  const THREE = vp.THREE;
  const mat = customMat(vp, { color: colorHex, emissive: colorHex, emissiveIntensity: 0.52, transparent: opacity < 1, opacity });
  const mesh = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(r, r, 1, 10)), mat);
  if (parent) parent.add(mesh);
  return mesh;
}

function setSeg(THREE, mesh, x1, y1, z1, x2, y2, z2) {
  if (!mesh) return;
  const len = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
  mesh.visible = len > 0.015;
  if (mesh.visible) orientCylinderSegment(THREE, mesh, x1, y1, z1, x2, y2, z2, 1);
}

function makeHud(vp, parent, pos, w = 2.65, h = 0.68) {
  if (typeof document === 'undefined') return { show() {} };
  const disp = addInstrumentDisplay(vp, parent, pos, w, h);
  if (!disp) return { show() {} };
  return {
    show(title, line1, line2 = '', accent = '#2dd4bf') {
      disp.paint(`${title}|${line1}|${line2}|${accent}`, (g) => {
        const cw = g.canvas?.width || 512;
        g.fillStyle = accent;
        g.fillRect(6, 4, cw - 12, 7);
        g.textAlign = 'left';
        g.fillStyle = '#94a3b8';
        g.font = '700 20px system-ui, sans-serif';
        g.fillText(title, 22, 38, cw - 44);
        g.fillStyle = '#f8fafc';
        g.font = '700 30px system-ui, monospace';
        g.fillText(line1, 22, line2 ? 78 : 90, cw - 44);
        if (line2) {
          g.fillStyle = accent;
          g.font = '600 21px system-ui, monospace';
          g.fillText(line2, 22, 112, cw - 44);
        }
      });
    }
  };
}

function fmt(v, d = 1) {
  return Number(v).toFixed(d).replace('.', ',');
}

function addRiserB(vp, root, x, yBot, yTop, z, r = 0.048) {
  const h = yTop - yBot;
  if (h <= 0.02) return;
  const col = new vp.THREE.Mesh(vp.track(new vp.THREE.CylinderGeometry(r, r * 1.12, h, 14)), pbrMat(vp, 'steel'));
  col.position.set(x, yBot + h * 0.5, z);
  col.castShadow = true;
  root.add(col);
  addCollarMount3D(vp, root, r * 2.4, 0.05, x, yBot, z, pbrMat(vp, 'castIron'), 4);
}

function decorateEnrichBRig3D(vp, root, code) {
  const THREE = vp?.THREE;
  if (!THREE || !root) return;
  const brass = pbrMat(vp, 'brass');
  const steel = pbrMat(vp, 'steel');
  const darkSteel = pbrMat(vp, 'darkSteel');
  const castIron = pbrMat(vp, 'castIron');
  const copper = pbrMat(vp, 'copper');

  if (code === 'FİZ.11.2.4-zengin') {
    const yoke = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.12, 0.12, 1.36)), castIron);
    yoke.position.set(0, 0.06, 0);
    root.add(yoke);
    for (const [px, lbl, bg] of [[-2.05, 'N', '#991b1b'], [2.05, 'S', '#1e3a8a']]) {
      const bTex = makeRigCanvasTex(vp, 128, 128, (g, w, h) => {
        g.fillStyle = bg; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#f8fafc'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
        g.fillStyle = '#ffffff'; g.font = '800 76px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(lbl, w * 0.5, h * 0.54);
      });
      if (bTex) {
        const badge = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.46, 0.46)), customMat(vp, { map: bTex, roughness: 0.4 }));
        badge.position.set(px, 1.38, 0.632);
        root.add(badge);
      }
      const coilBand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 1.62, 1.34)), copper);
      coilBand.position.set(px < 0 ? px + 0.36 : px - 0.36, 0.96, 0);
      root.add(coilBand);
    }
    addCoolingFinStack3D(vp, root, 9, 0.03, 0.12, 0.16, 0.26, 0, 0.14, -0.74, steel);
    return;
  }

  if (code === 'FİZ.11.2.11-zengin') {
    const strataTex = makeRigCanvasTex(vp, 512, 192, (g, w, h) => {
      const bands = [['#451a03', 0, 42], ['#78350f', 42, 46], ['#57534e', 88, 52], ['#44403c', 140, 52]];
      for (const [col, y, bh] of bands) { g.fillStyle = col; g.fillRect(0, y, w, bh); }
      for (let i = 0; i < 65; i++) {
        g.fillStyle = 'rgba(254,243,199,0.16)';
        g.fillRect((i * 71) % w, 14 + (i * 37) % (h - 20), 6, 3);
      }
      g.fillStyle = '#fde68a'; g.font = 'bold 16px monospace';
      for (const [d, y] of [['5 cm', 38], ['12 cm', 92], ['20 cm', 148]]) g.fillText(d, 10, y);
    });
    if (strataTex) {
      const bk = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(4.32, 1.32)), customMat(vp, { map: strataTex, roughness: 0.92 }));
      bk.position.set(-0.4, 0.69, -0.71);
      root.add(bk);
    }
    for (const sx of [-2.6, 1.8]) for (const sz of [-0.73, 0.73]) {
      const post = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.055, 1.44, 0.055)), darkSteel);
      post.position.set(sx, 0.72, sz);
      root.add(post);
    }
    addRiserB(vp, root, 2.32, 0, 0.76, 0, 0.05);
    addMetricRail3D(vp, root, 4.42, 0.025, 0.92, 0.22, 16);
    addCollarMount3D(vp, root, 0.14, 0.045, -2.56, 1.43, 0.72, brass, 4);
    addCollarMount3D(vp, root, 0.14, 0.045, 1.76, 1.43, 0.72, brass, 4);
    return;
  }

  if (code === 'FİZ.12.1.4-zengin') {
    addTrussTower3D(vp, root, -1.24, 0.02, -0.40, 0.28, 2.52, steel, 7);
    const arm = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.86, 0.05, 0.07)), darkSteel);
    arm.position.set(-0.82, 1.66, -0.55);
    const beacon = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.062, 12, 10)), customMat(vp, { color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 }));
    beacon.position.set(-1.24, 2.62, -0.40);
    root.add(arm, beacon);
    addGlowingRing3D(vp, root, 0.96, 0.022, 0xf59e0b, 0.58, -0.35, 0.146, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 6)), brass);
      bolt.position.set(-0.35 + Math.cos(a) * 0.84, 0.155, Math.sin(a) * 0.84);
      root.add(bolt);
    }
    addRiserB(vp, root, -1.95, 0, 0.50, 0.15, 0.045);
    const hose = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.026, 0.026, 1.22, 10)), copper);
    hose.rotation.z = Math.PI / 2;
    hose.position.set(-1.26, 0.12, 0.12);
    root.add(hose);
    const altTex = makeRigCanvasTex(vp, 96, 512, (g, w, h) => {
      g.fillStyle = '#0b1626'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#86efac';
      for (let i = 0; i <= 10; i++) {
        const y = h - 22 - (i / 10) * (h - 44);
        g.fillRect(0, y - 1, i % 2 === 0 ? 32 : 16, 2.5);
        if (i % 2 === 0) { g.font = 'bold 18px monospace'; g.fillText(`${i * 10}m`, 36, y + 6); }
      }
    });
    addFramedBoard3D(vp, root, 0.42, 2.56, 0.04, altTex, 1.98, 1.44, -0.18, 0, 0, 0x22c55e);
    return;
  }

  if (code === 'FİZ.12.2.2-zengin') {
    for (const sx of [-1.75, 1.75]) {
      addCollarMount3D(vp, root, 0.18, 0.06, sx, 0, 0, castIron, 6);
      const fin = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.072, 12, 10)), brass);
      fin.position.set(sx, 3.04, 0);
      root.add(fin);
      const brace = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 1, 8)), brass);
      orientCylinderSegment(THREE, brace, sx, 2.56, 0, sx + (sx < 0 ? 0.42 : -0.42), 2.94, 0, 1);
      root.add(brace);
    }
    addCollarMount3D(vp, root, 0.34, 0.04, 0, 0, 0, castIron, 6);
    const gTex = makeRigCanvasTex(vp, 384, 320, (g, w, h) => {
      g.fillStyle = '#0b1628'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(245,158,11,0.20)';
      for (let y = 32; y < h - 32; y += 28) { g.beginPath(); g.moveTo(20, y); g.lineTo(w - 20, y); g.stroke(); }
      g.textAlign = 'center'; g.fillStyle = '#fde68a'; g.font = '700 20px monospace';
      g.fillText('Yay düzenekleri', w * 0.5, h - 18);
    });
    addFramedBoard3D(vp, root, 3.16, 2.32, 0.045, gTex, 0, 1.48, -0.58, 0, 0, 0xf59e0b);
    return;
  }

  if (code === 'FİZ.12.2.6-zengin') {
    for (const [bx, title, accent] of [[-1.58, 'EV · ELEKTRİKLİ', '#0ea5e9'], [1.58, 'ICE · BENZİNLİ', '#ef4444']]) {
      const bayTex = makeRigCanvasTex(vp, 384, 224, (g, w, h) => {
        g.fillStyle = '#182230'; g.fillRect(0, 0, w, h);
        g.strokeStyle = accent; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
        g.fillStyle = '#0b1120';
        g.fillRect(72, 34, 62, h - 68); g.fillRect(w - 134, 34, 62, h - 68);
        g.fillStyle = accent; g.font = '800 22px monospace'; g.textAlign = 'center';
        g.fillText(title, w * 0.5, h - 18);
      });
      if (bayTex) {
        const p = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(2.46, 1.36)), customMat(vp, { map: bayTex, roughness: 0.45 }));
        p.rotation.x = -Math.PI / 2;
        p.position.set(bx, 0.144, 0.35);
        root.add(p);
      }
    }
    const charger = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 1.12, 0.32)), darkSteel);
    charger.position.set(-2.98, 0.56, 0.35);
    const chLed = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.42, 0.16)), customMat(vp, { color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.0 }));
    chLed.position.set(-2.85, 0.72, 0.35);
    root.add(charger, chLed);
    addCoolingFinStack3D(vp, root, 6, 0.025, 0.72, 0.44, 0.052, 2.98, 0.40, 0.35, steel);
    const effTex = makeRigCanvasTex(vp, 512, 224, (g, w, h) => {
      g.fillStyle = '#0b1626'; g.fillRect(0, 0, w, h);
      for (let i = 1; i <= 4; i++) {
        const y = h - (i / 5) * h;
        g.strokeStyle = 'rgba(34,197,94,0.20)';
        g.beginPath(); g.moveTo(52, y); g.lineTo(w - 18, y); g.stroke();
        g.fillStyle = '#94a3b8'; g.font = 'bold 15px monospace'; g.fillText(`${i * 25}%`, 8, y + 5);
      }
      g.fillStyle = '#4ade80'; g.font = '700 18px system-ui'; g.fillText('■ Faydalı Enerji', 72, 26);
      g.fillStyle = '#f87171'; g.fillText('■ Isı / Sürtünme Kaybı', 252, 26);
    });
    addFramedBoard3D(vp, root, 5.25, 2.04, 0.05, effTex, 0, 1.12, -1.18, 0, 0, 0x22c55e);
    return;
  }

  if (code === 'FİZ.12.3.5-zengin') {
    addMetricRail3D(vp, root, 6.1, 0.04, 0, 0.38, 30);
    addRiserB(vp, root, -2.55, 0.13, 1.05, 0, 0.042);
    addRiserB(vp, root, 2.55, 0.13, 0.78, 0, 0.044);
    for (const rx of [-1.72, -0.55, 0.71, 1.88]) {
      const rg = addGlowingRing3D(vp, root, 0.22, 0.012, 0xfde047, 0.45, rx, 1.24, 0, 0);
      rg.mesh.rotation.y = Math.PI / 2;
    }
    const mTex = makeRigCanvasTex(vp, 320, 96, (g, w, h) => {
      g.fillStyle = '#0c1828'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#facc15'; g.fillRect(0, 0, w, 10);
      g.fillStyle = '#fefce8'; g.font = '700 26px monospace'; g.textAlign = 'center';
      g.fillText('Işık şiddeti', w * 0.5, 62);
    });
    addFramedBoard3D(vp, root, 1.56, 0.42, 0.03, mTex, 0, 0.18, 0.78, -0.55, 0, 0xfacc15);
    return;
  }

  if (code === 'FİZ.12.3.7-zengin') {
    const tTex = makeRigCanvasTex(vp, 320, 320, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#3b192b'); gr.addColorStop(0.55, '#2b2450'); gr.addColorStop(1, '#1e293b');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(244,114,182,0.18)';
      for (let y = 18; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.fillStyle = '#bae6fd'; g.font = 'bold 16px monospace';
      for(let d=2;d<=18;d+=2){
        const sy=(2.11-interfaceY(d))*h/2.06;
        g.fillRect(0,sy,11,1.6);
        g.fillText(`${d} cm`,15,sy+5);
      }
    });
    if (tTex) {
      const bk = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(2.26, 2.06)), customMat(vp, { map: tTex, roughness: 0.78 }));
      bk.position.set(-0.45, 1.08, -0.72);
      root.add(bk);
    }
    for (const sx of [-1.62, 0.72]) for (const sz of [-0.74, 0.74]) {
      const p = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.055, 2.18, 0.055)), darkSteel);
      p.position.set(sx, 1.09, sz);
      root.add(p);
    }
    const scTex = makeRigCanvasTex(vp, 256, 384, (g, w, h) => {
      g.fillStyle = '#03140c'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(34,197,94,0.28)'; g.lineWidth = 1.5;
      for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.fillStyle = '#4ade80'; g.font = 'bold 18px monospace'; g.fillText('A-MODU EKRAN', 16, 26);
    });
    if (scTex) {
      const sf = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(1.34, 1.92)), customMat(vp, { map: scTex, roughness: 0.35 }));
      sf.position.set(1.88, 1.12, 0.064);
      root.add(sf);
    }
    addRiserB(vp, root, 1.42, 0, 0.14, 0, 0.04);
    addRiserB(vp, root, 2.34, 0, 0.14, 0, 0.04);
    for (const ry of [0.04, 2.16]) {
      const bar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.38, 0.055, 0.055)), brass);
      bar.position.set(-0.45, ry, 0.74);
      root.add(bar);
    }
    addCollarMount3D(vp, root, 0.16, 0.05, -0.45, 2.71, 0, steel, 6);
    addDialGauge(vp, root, 1.88, 2.48, 0.08, 0.28, 0);
  }
}

function makeBaseRig(setupFn, updateFn) {
  return {
    setup3D(vp, st) {
      const ctx = setupFn(vp, st || {});
      updateFn(vp, ctx, st || {}, 0);
      return ctx;
    },
    update3D(vp, ctx, st, dt = 0) {
      if (ctx) updateFn(vp, ctx, st || {}, Math.min(0.05, Math.max(0, dt || 0)));
    },
    render3D(vp, ctx, st, dt = 0) {
      return this.update3D(vp, ctx, st, dt);
    }
  };
}

export function createTymmEnrichmentRig3DB(sim) {
  const code = sim?.code;
  const makeRig = (setupFn, updateFn) => makeBaseRig((vp, st) => {
    const ctx = setupFn(vp, st);
    decorateEnrichBRig3D(vp, getRoot(vp), code);
    return ctx;
  }, updateFn);

  /* 15. FİZ.11.1.3-zengin — Hareketli Referanstan ve Yüksekten Açılı Atış */
  if (code === 'FİZ.11.1.3-zengin') {
    return makeBaseRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.8, 2.8, 0);
      const frameMat = pbrMat(vp, 'darkSteel', 0x365b55);
      const part = (dimensions, position, material = frameMat) => {
        const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...dimensions)), material);
        mesh.position.fromArray(position);
        mesh.castShadow = mesh.receiveShadow = true;
        root.add(mesh);
        return mesh;
      };
      part([6.31, 0.10, 1.68], [0, 0.05, 0]);
      const calibration = part([6.24, 2.72, 0.055], [0, 1.48, -0.74]);
      calibration.userData.backingPanel = true;
      calibration.material = customMat(vp, { color: 0x273f41, roughness: 0.78 });
      const gridPoints = [];
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.47;
        gridPoints.push(new THREE.Vector3(x, 0.12, -0.709), new THREE.Vector3(x, 2.76, -0.709));
      }
      for (let i = 0; i <= 6; i++) {
        const y = 0.12 + i * 0.44;
        gridPoints.push(new THREE.Vector3(-3.06, y, -0.709), new THREE.Vector3(3.06, y, -0.709));
      }
      const grid = new THREE.LineSegments(vp.track(new THREE.BufferGeometry().setFromPoints(gridPoints)),
        vp.track(new THREE.LineBasicMaterial({color: 0x658984, transparent: true, opacity: 0.57})));
      root.add(grid);
      const rail = part([1, 0.045, 0.69], [0, 0.12, 0], pbrMat(vp, 'steel'));
      const stands = [0.12, 0.50, 0.88].map(fraction => ({
        fraction, post: part([0.079, 1, 0.16], [0, 0, 0])
      }));
      const datum = part([6.15, 0.017, 0.17], [0, 0.108, 0.65], pbrMat(vp, 'ruler'));
      datum.receiveShadow = true;
      const launcher = new THREE.Group();
      const cart = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.68, 0.15, 0.46)), customMat(vp, { color: 0x0ea5e9, roughness: 0.35 }));
      cart.position.y = 0.145;
      const barrel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.065, 0.08, 0.62, 16)), pbrMat(vp, 'brass'));
      barrel.rotation.z = -Math.PI / 2;
      const pivot = new THREE.Group();
      pivot.position.y = 0.26;
      barrel.position.x = 0.26;
      pivot.add(barrel);
      launcher.add(cart, pivot);
      root.add(launcher);
      const cartArr = makeArrow(vp, root, 0x38bdf8, 0.026, 0.068);
      const proj = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.10, 16, 14)), customMat(vp, { color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.65 }));
      const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.18, 0.032, 10, 22)), customMat(vp, { color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.6 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.10;
      root.add(proj, ring);
      const makeTrace = color => {
        const geometry = vp.track(new THREE.BufferGeometry());
        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(41 * 3), 3));
        const line = new THREE.Line(geometry, vp.track(new THREE.LineBasicMaterial({ color })));
        line.frustumCulled = false;
        root.add(line);
        return line;
      };
      const groundTrace = makeTrace(0xf2ab61);
      const cartTrace = makeTrace(0x73cfe1);
      const relativeMarker = part([0.045, 0.026, 0.14], [0, 0.12, 0.73],
        customMat(vp, { color: 0x73cfe1, emissive: 0x4a9fb2 }));
      const hud = makeHud(vp, root, [0.25, 3.08, -0.35], 2.75, 0.68);
      setCam(vp, 0, 2.05, 5.9, 0, 1.25, 0);
      return { rail, stands, launcher, pivot, cartArr, proj, ring, groundTrace, cartTrace, relativeMarker, hud, skipStudioPerimeter: true };
    }, (vp, c, st, dt) => {
      const h0 = clamp(st.h0 ?? 16, 0, 40);
      const vRel = clamp(st.vRel ?? 18, 8, 32);
      const angle = clamp(st.angle ?? 40, 0, 90);
      const vCart = clamp(st.vCart ?? 8, -12, 18);
      const { vxRel, vxGround, vy0, tFlight, xGround, xRel, hMax } = solveMovingProjectile(h0, vRel, angle, vCart);
      const cartEnd = vCart * tFlight;
      const minX = Math.min(-18, xGround - 14, cartEnd - 14);
      const maxX = Math.max(58, xGround + 16, xRel + 16, cartEnd + 16);
      const xSc = 5.62 / (maxX - minX);
      const ySc = 2.38 / Math.max(26, hMax * 1.24);
      const xPos = x => -2.81 + (x - minX) * xSc;
      const baseY = 0.142;
      const time = Math.min(st.t || 0, tFlight);
      const height = t => baseY + ySc * Math.max(0, h0 + vy0 * t - 0.5 * CONST.g * t * t);
      const left = Math.min(xPos(Math.min(-8, cartEnd - 8)),xPos(Math.min(0,cartEnd))-.36);
      const right = Math.max(xPos(Math.max(8, cartEnd + 8)),xPos(Math.max(0,cartEnd))+.36);
      c.rail.scale.x = right - left;
      c.rail.position.set((left + right) / 2, baseY + h0 * ySc - 0.0225, 0.26);
      for (const {fraction, post} of c.stands) {
        post.visible = h0 > 0.2;
        post.scale.y = Math.max(0.02, h0 * ySc);
        post.position.set(lerp(left, right, fraction), baseY + post.scale.y / 2 - 0.04, 0.27);
      }
      const cartX = xPos(vCart * time);
      c.launcher.position.set(cartX, baseY + h0 * ySc, 0.26);
      c.pivot.rotation.z = deg2rad(angle);
      setArrow(vp.THREE, c.cartArr, cartX, c.launcher.position.y + 0.48, 0.28,
        cartX + vCart * 0.045, c.launcher.position.y + 0.48, 0.28);
      for (const [line, vx, z] of [[c.groundTrace, vxGround, 0], [c.cartTrace, vxRel, -0.08]]) {
        const p = line.geometry.attributes.position;
        for (let index = 0; index < p.count; index++) {
          const t = index * tFlight / (p.count - 1);
          p.setXYZ(index, xPos(vx * t), height(t), z);
        }
        p.needsUpdate = true;
      }
      c.cartTrace.visible = Math.abs(vCart) > 0.2;
      c.proj.position.set(xPos(vxGround * time), height(time), 0);
      c.ring.position.x = xPos(xGround);
      c.relativeMarker.position.x = xPos(xRel);
      c.hud.show('HAREKETLİ REFERANS SİSTEMİ',
        `Yer: ${fmt(xGround, 1)} m · Araç: ${fmt(xRel, 1)} m`,
        `Uçuş ${fmt(tFlight, 2)} s · Tepe ${fmt(hMax, 1)} m`, '#f3ad66');
    });
  }

  /* 16. FİZ.11.1.9-zengin — Yarış Arabası Aerodinamiği: Bastırma Kuvveti (Downforce) */
  if (code === 'FİZ.11.1.9-zengin') {
    return makeBaseRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.4, 3.4, 0);

      // Rectangular rolling road with four instrumented wheel pads and an inlet grid.
      const stand = pbrMat(vp, 'darkSteel', 0x435f59);
      const box = (size, position, material) => {
        const part = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...size)), material);
        part.position.fromArray(position);
        part.castShadow = part.receiveShadow = true;
        root.add(part);
        return part;
      };
      box([4.82, 0.12, 2.15], [0, -0.08, 0.08], stand);
      const trackMat = customMat(vp, { color: 0x465958, roughness: 0.84, metalness: 0.05 });
      box([4.54, 0.04, 1.76], [0, -0.012, 0.08], trackMat);
      const loadMat = customMat(vp, { color: 0x428b7a, emissive: 0x2e715c, emissiveIntensity: 0.20, roughness: 0.44 });
      for (const x of [-0.82, 0.86]) {
        for (const z of [-0.51, 0.67]) box([0.43, 0.016, 0.38], [x, 0.015, z], loadMat);
      }
      const beltFiducial = vp.track(new THREE.BoxGeometry(0.020, 0.006, 0.098));
      const beltMarks = Array.from({ length: 14 }, () => {
        const tick = new THREE.Mesh(beltFiducial, stand);
        tick.position.y = 0.012;
        tick.position.z = 0.84;
        root.add(tick);
        return tick;
      });
      for (const x of [-2.27, 2.27]) box([0.092, 1.44, 0.13], [x, 0.72, -0.94], stand);
      box([4.65, 0.077, 0.12], [0, 1.47, -0.94], stand);
      const glassMat = customMat(vp, { color: 0x9ec8bb, transparent: true, opacity: 0.15, roughness: 0.17, depthWrite: false });
      box([4.49, 1.37, 0.017], [0, 0.74, -0.94], glassMat).castShadow = false;
      box([0.075, 1.44, 0.10], [2.27, 0.72, 0.93], stand);
      const grille = pbrMat(vp, 'steel');
      for (let i = 0; i < 12; i++) box([0.028, 0.027, 1.82], [2.27, 0.095 + i * 0.117, -0.003], grille);

      // Woven carbon-fiber & livery decal CanvasTextures
      const carbonTex = makeRigCanvasTex(vp, 64, 64, (g, w, h) => {
        g.fillStyle = '#0b1120';
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 8) {
          for (let x = 0; x < w; x += 8) {
            g.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1e293b' : '#111827';
            g.fillRect(x, y, 6, 4);
            g.fillStyle = '#090d16';
            g.fillRect(x + 2, y + 4, 6, 4);
          }
        }
      }, { repeatX: 5, repeatY: 3 });
      const finTex = makeRigCanvasTex(vp, 256, 96, (g, w, h) => {
        const bg = g.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#dc2626');
        bg.addColorStop(0.62, '#991b1b');
        bg.addColorStop(1, '#111827');
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#f8fafc';
        g.fillRect(0, 12, w * 0.85, 6);
        g.fillStyle = '#ffffff';
        g.font = 'italic 800 50px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('11', w * 0.44, h * 0.60);
      });
      const noseTex = makeRigCanvasTex(vp, 256, 96, (g, w, h) => {
        g.fillStyle = '#dc2626';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#f8fafc';
        g.fillRect(0, h * 0.39, w, h * 0.22);
        g.fillStyle = '#0f172a';
        g.fillRect(0, h * 0.34, w, h * 0.04);
        g.fillRect(0, h * 0.62, w, h * 0.04);
      });

      // Shared automotive materials
      const paintMat = customMat(vp, { color: 0xdc2626, roughness: 0.16, metalness: 0.56 });
      const darkRedMat = customMat(vp, { color: 0x991b1b, roughness: 0.22, metalness: 0.50 });
      const whiteTrimMat = customMat(vp, { color: 0xf8fafc, roughness: 0.24, metalness: 0.18 });
      const carbonMat = customMat(vp, carbonTex
        ? { map: carbonTex, roughness: 0.34, metalness: 0.42 }
        : { color: 0x0f172a, roughness: 0.36, metalness: 0.42 });
      const aeroCyanMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.28, roughness: 0.22, metalness: 0.48 });
      const rubberMat = customMat(vp, { color: 0x11161f, roughness: 0.86, metalness: 0.05 });
      const rimMat = customMat(vp, { color: 0x94a3b8, roughness: 0.24, metalness: 0.86 });
      const rotorMat = customMat(vp, { color: 0x64748b, roughness: 0.38, metalness: 0.78 });
      const compoundMat = customMat(vp, { color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.25, roughness: 0.35 });
      const rainLightMat = customMat(vp, { color: 0xef4444, emissive: 0xff1f1f, emissiveIntensity: 1.5, roughness: 0.15 });
      const groundGlowMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.85, transparent: true, opacity: 0.34, roughness: 0.2, depthWrite: false });

      // Sculpted open-wheel Formula 1 race car (facing +x, grounded at y = 0)
      const carRoot = new THREE.Group();
      carRoot.position.set(0, 0.024, 0.08);
      addContactAO(vp, carRoot, 0, 0.004, 0, 2.72, 1.48);

      const bodyGrp = new THREE.Group();
      carRoot.add(bodyGrp);

      // Underfloor ground-effect Venturi glow strip (sized between open wheels)
      const groundGlow = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(1.16, 0.94)), groundGlowMat);
      groundGlow.rotation.x = -Math.PI / 2;
      groundGlow.position.set(0.02, 0.016, 0);
      carRoot.add(groundGlow);

      // Carbon-fiber stepped undertray floor (clears front/rear tires), edge fences, bargeboards & Venturi diffuser
      const floorMid = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.12, 0.028, 1.02)), carbonMat);
      floorMid.position.set(0.02, 0.092, 0);
      const floorRear = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.68, 0.028, 0.78)), carbonMat);
      floorRear.position.set(-0.82, 0.092, 0);
      bodyGrp.add(floorMid, floorRear);
      for (const sz of [-1, 1]) {
        const edgeRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.12, 0.036, 0.024)), aeroCyanMat);
        edgeRail.position.set(0.02, 0.105, sz * 0.51);
        const barge = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.14, 0.022)), carbonMat);
        barge.position.set(0.42, 0.16, sz * 0.44);
        barge.rotation.y = sz * 0.26;
        bodyGrp.add(edgeRail, barge);
      }
      const diffRamp = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.026, 0.78)), carbonMat);
      diffRamp.position.set(-1.14, 0.155, 0);
      diffRamp.rotation.z = -0.32;
      bodyGrp.add(diffRamp);
      for (const dz of [-0.36, -0.14, 0.14, 0.36]) {
        const strake = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.44, 0.13, 0.018)), carbonMat);
        strake.position.set(-1.14, 0.14, dz);
        bodyGrp.add(strake);
      }

      // Rear crash structure, brushed-titanium exhaust & FIA red LED rain light
      const crashBox = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.13, 0.16)), carbonMat);
      crashBox.position.set(-1.18, 0.215, 0);
      const exhaust = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.036, 0.042, 0.20, 14)), rimMat);
      exhaust.rotation.z = Math.PI / 2;
      exhaust.position.set(-1.18, 0.315, 0);
      const rainLight = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.028, 0.088, 0.042)), rainLightMat);
      rainLight.position.set(-1.325, 0.215, 0);
      bodyGrp.add(crashBox, exhaust, rainLight);

      // Extruded monocoque, sloped nose cone & muscular engine cover spine
      const monoShape = new THREE.Shape();
      monoShape.moveTo(1.30, 0.135);
      monoShape.bezierCurveTo(1.04, 0.19, 0.72, 0.28, 0.40, 0.355);
      monoShape.lineTo(0.16, 0.38);
      monoShape.lineTo(-0.22, 0.385);
      monoShape.bezierCurveTo(-0.26, 0.56, -0.30, 0.675, -0.40, 0.68);
      monoShape.bezierCurveTo(-0.62, 0.645, -0.84, 0.525, -1.16, 0.345);
      monoShape.lineTo(-1.18, 0.18);
      monoShape.lineTo(-0.82, 0.11);
      monoShape.lineTo(0.68, 0.105);
      monoShape.quadraticCurveTo(1.12, 0.102, 1.30, 0.115);
      monoShape.closePath();
      const monoDepth = 0.34;
      const monoGeo = vp.track(new THREE.ExtrudeGeometry(monoShape, {
        depth: monoDepth,
        bevelEnabled: true,
        bevelThickness: 0.034,
        bevelSize: 0.024,
        bevelSegments: 2
      }));
      const monoMesh = new THREE.Mesh(monoGeo, paintMat);
      monoMesh.position.z = -monoDepth * 0.5;
      bodyGrp.add(monoMesh);

      // Nose white racing livery stripe plate (aligned flush with sloped nose deck)
      const noseStripe = new THREE.Mesh(
        vp.track(new THREE.PlaneGeometry(0.84, 0.19)),
        customMat(vp, noseTex ? { map: noseTex, roughness: 0.20, metalness: 0.35 } : { color: 0xf8fafc })
      );
      noseStripe.rotation.x = -Math.PI / 2;
      noseStripe.rotation.z = -0.24;
      noseStripe.position.set(0.85, 0.278, 0);
      bodyGrp.add(noseStripe);

      // Dorsal shark fin with livery "#11" decal panels
      const finShape = new THREE.Shape();
      finShape.moveTo(-0.40, 0.665);
      finShape.lineTo(-1.02, 0.50);
      finShape.lineTo(-1.08, 0.34);
      finShape.lineTo(-0.46, 0.45);
      finShape.closePath();
      const finMesh = new THREE.Mesh(vp.track(new THREE.ExtrudeGeometry(finShape, { depth: 0.022, bevelEnabled: false })), darkRedMat);
      finMesh.position.z = -0.011;
      bodyGrp.add(finMesh);
      if (finTex) {
        const finDecalMat = customMat(vp, { map: finTex, roughness: 0.25, metalness: 0.3 });
        for (const sz of [-1, 1]) {
          const dec = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.46, 0.14)), finDecalMat);
          dec.position.set(-0.68, 0.501, sz * 0.014);
          dec.rotation.y = sz === 1 ? 0 : Math.PI;
          dec.rotation.z = 0.26;
          bodyGrp.add(dec);
        }
      }

      // Airbox intake cavity + broadcast T-cam mast with fluorescent yellow tip bar
      const airboxHole = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.058, 0.048, 0.06, 14)), carbonMat);
      airboxHole.rotation.z = Math.PI / 2;
      airboxHole.position.set(-0.275, 0.585, 0);
      const tMast = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.055, 0.11, 0.028)), carbonMat);
      tMast.position.set(-0.34, 0.74, 0);
      const tBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.055, 0.028, 0.26)), customMat(vp, { color: 0xfacc15, roughness: 0.3 }));
      tBar.position.set(-0.34, 0.795, 0);
      bodyGrp.add(airboxHole, tMast, tBar);

      // Sculpted hourglass coke-bottle sidepods with beveled dark radiator intakes, cooling louvers & mirrors
      const podShape = new THREE.Shape();
      podShape.moveTo(0.36, 0.345);
      podShape.bezierCurveTo(0.08, 0.375, -0.26, 0.36, -0.58, 0.295);
      podShape.quadraticCurveTo(-0.78, 0.25, -0.90, 0.17);
      podShape.lineTo(-0.84, 0.12);
      podShape.lineTo(0.24, 0.135);
      podShape.quadraticCurveTo(0.22, 0.25, 0.36, 0.345);
      podShape.closePath();
      const podDepth = 0.25;
      const podGeo = vp.track(new THREE.ExtrudeGeometry(podShape, {
        depth: podDepth,
        bevelEnabled: true,
        bevelThickness: 0.028,
        bevelSize: 0.02,
        bevelSegments: 2
      }));
      for (const sz of [-1, 1]) {
        const podGrp = new THREE.Group();
        podGrp.position.set(0, 0, sz * 0.33);
        podGrp.rotation.y = -sz * 0.10;
        const pod = new THREE.Mesh(podGeo, paintMat);
        pod.position.z = -podDepth * 0.5;
        const stripe = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.88, 0.02, 0.015)), whiteTrimMat);
        stripe.position.set(-0.22, 0.245, sz * (podDepth * 0.5 + 0.026));
        stripe.rotation.z = 0.06;
        const inletFrame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.05, 0.165, 0.245)), carbonMat);
        inletFrame.position.set(0.32, 0.248, 0);
        inletFrame.rotation.z = -0.22;
        const louver = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.012, 0.16)), carbonMat);
        louver.position.set(-0.10, 0.362, 0);
        louver.rotation.z = 0.07;
        podGrp.add(pod, stripe, inletFrame, louver);
        bodyGrp.add(podGrp);

        // Aero rearview mirror
        const mStalk = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.022, 0.08, 0.018)), carbonMat);
        mStalk.position.set(0.18, 0.405, sz * 0.27);
        mStalk.rotation.x = sz * 0.35;
        const mPod = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.095, 0.036, 0.088)), paintMat);
        mPod.position.set(0.18, 0.445, sz * 0.30);
        bodyGrp.add(mStalk, mPod);
      }

      // Recessed cockpit tub, driver shoulders, glossy helmet with curved iridescent visor & Halo hoop
      const tub = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.50, 0.06, 0.27)), carbonMat);
      tub.position.set(-0.02, 0.382, 0);
      const headrest = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 0.09, 0.26)), customMat(vp, { color: 0x1e293b, roughness: 0.72 }));
      headrest.position.set(-0.20, 0.425, 0);
      const helmet = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.122, 20, 16)), customMat(vp, { color: 0xf8fafc, roughness: 0.14, metalness: 0.25 }));
      helmet.position.set(-0.04, 0.468, 0);
      helmet.scale.set(1.08, 0.96, 0.94);
      const visor = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.127, 0.123, 0.062, 18, 1, true, Math.PI * 0.16, Math.PI * 0.68)),
        customMat(vp, { color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 0.38, roughness: 0.08, metalness: 0.92, side: THREE.DoubleSide })
      );
      visor.position.set(-0.035, 0.474, 0);
      bodyGrp.add(tub, headrest, helmet, visor);

      // Halo 3-point cockpit protection hoop (centered on +x apex, pitched gently downward to headrest stays)
      const haloPillar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.017, 0.021, 1, 10)), carbonMat);
      orientCylinderSegment(THREE, haloPillar, 0.25, 0.375, 0, 0.122, 0.564, 0);
      const haloRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.20, 0.019, 10, 24, Math.PI * 1.24)), carbonMat);
      haloRing.rotation.x = Math.PI / 2;
      haloRing.rotation.y = Math.PI * 0.62;
      haloRing.rotation.z = 0.36;
      haloRing.position.set(-0.068, 0.494, 0);
      bodyGrp.add(haloPillar, haloRing);
      const haloStayGeo = vp.track(new THREE.CylinderGeometry(0.016, 0.018, 1, 8));
      for (const sz of [-1, 1]) {
        const stay = new THREE.Mesh(haloStayGeo, carbonMat);
        orientCylinderSegment(THREE, stay, -0.134, 0.469, sz * 0.186, -0.25, 0.405, sz * 0.152);
        bodyGrp.add(stay);
      }

      // Multi-element front wing assembly (shifted slightly forward for clean front-tire gap)
      const frontWingGrp = new THREE.Group();
      frontWingGrp.position.x = 0.08;
      for (const sz of [-0.075, 0.075]) {
        const fPylon = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.09, 0.02)), carbonMat);
        fPylon.position.set(1.18, 0.115, sz);
        frontWingGrp.add(fPylon);
      }
      const fMain = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.022, 1.42)), carbonMat);
      fMain.position.set(1.28, 0.075, 0);
      frontWingGrp.add(fMain);
      const frontAeroGrp = new THREE.Group();
      const fFlap1 = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 0.016, 1.38)), aeroCyanMat);
      fFlap1.position.set(1.19, 0.105, 0);
      fFlap1.rotation.z = -0.24;
      const fFlap2 = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.12, 0.015, 1.34)), aeroCyanMat);
      fFlap2.position.set(1.11, 0.135, 0);
      fFlap2.rotation.z = -0.40;
      frontAeroGrp.add(fFlap1, fFlap2);
      const fEpShape = new THREE.Shape();
      fEpShape.moveTo(0.16, 0);
      fEpShape.lineTo(-0.18, 0);
      fEpShape.lineTo(-0.15, 0.18);
      fEpShape.quadraticCurveTo(0.05, 0.15, 0.16, 0);
      fEpShape.closePath();
      const fEpGeo = vp.track(new THREE.ExtrudeGeometry(fEpShape, { depth: 0.02, bevelEnabled: false }));
      for (const sz of [-1, 1]) {
        const fEp = new THREE.Mesh(fEpGeo, carbonMat);
        fEp.position.set(1.26, 0.068, sz * 0.71 - 0.01);
        const fDive = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.20, 0.016, 0.045)), paintMat);
        fDive.position.set(1.22, 0.14, sz * 0.735);
        fDive.rotation.z = -0.22;
        frontAeroGrp.add(fEp, fDive);
      }
      frontWingGrp.add(frontAeroGrp);
      bodyGrp.add(frontWingGrp);

      // Multi-element inverted-airfoil rear wing assembly (toggles cleanly with clA)
      const rearWingGrp = new THREE.Group();
      rearWingGrp.position.set(-1.14, 0.70, 0);
      for (const sz of [-0.095, 0.095]) {
        const strut = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.015, 0.020, 1, 10)), carbonMat);
        orientCylinderSegment(THREE, strut, 0.06, -0.39, sz, -0.02, 0.04, sz);
        rearWingGrp.add(strut);
      }
      const beamWing = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.022, 0.88)), aeroCyanMat);
      beamWing.position.set(-0.08, -0.34, 0);
      beamWing.rotation.z = -0.26;
      rearWingGrp.add(beamWing);
      // Inverted-camber airfoil mainplane (belly bows downward)
      const foilShape = new THREE.Shape();
      foilShape.moveTo(0.15, 0.015);
      foilShape.quadraticCurveTo(0.01, 0.008, -0.14, 0.065);
      foilShape.quadraticCurveTo(0.0, -0.058, 0.15, 0.015);
      foilShape.closePath();
      const foilSpan = 1.04;
      const mainPlane = new THREE.Mesh(vp.track(new THREE.ExtrudeGeometry(foilShape, { depth: foilSpan, bevelEnabled: false })), carbonMat);
      mainPlane.position.set(0.02, -0.03, -foilSpan * 0.5);
      rearWingGrp.add(mainPlane);
      // Hinged upper DRS airfoil flap (rotates live with clA)
      const flap = new THREE.Group();
      flap.position.set(-0.07, 0.045, 0);
      const flapMesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.026, 1.02)), aeroCyanMat);
      flapMesh.position.set(-0.09, 0.025, 0);
      flap.add(flapMesh);
      rearWingGrp.add(flap);
      // Sculpted carbon rear endplates with red trailing edge trim
      const rEpShape = new THREE.Shape();
      rEpShape.moveTo(0.18, 0.14);
      rEpShape.lineTo(-0.24, 0.18);
      rEpShape.quadraticCurveTo(-0.29, -0.06, -0.19, -0.46);
      rEpShape.lineTo(-0.02, -0.46);
      rEpShape.quadraticCurveTo(0.02, -0.12, 0.14, -0.02);
      rEpShape.closePath();
      const rEpGeo = vp.track(new THREE.ExtrudeGeometry(rEpShape, { depth: 0.024, bevelEnabled: false }));
      for (const sz of [-1, 1]) {
        const rEp = new THREE.Mesh(rEpGeo, carbonMat);
        rEp.position.set(0, 0, sz * 0.53 - 0.012);
        const trim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.024, 0.56, 0.03)), paintMat);
        trim.position.set(-0.225, -0.13, sz * 0.53);
        trim.rotation.z = 0.11;
        rearWingGrp.add(rEp, trim);
      }
      bodyGrp.add(rearWingGrp);

      // 4 wide unsprung low-profile open-wheel racing tires + double-wishbone suspension
      const wheels = [];
      const wheelDefs = [
        { x: 0.86, z: 0.56, r: 0.23, w: 0.245, isRear: false },
        { x: 0.86, z: -0.56, r: 0.23, w: 0.245, isRear: false },
        { x: -0.82, z: 0.59, r: 0.255, w: 0.34, isRear: true },
        { x: -0.82, z: -0.59, r: 0.255, w: 0.34, isRear: true }
      ];
      for (const wd of wheelDefs) {
        const side = Math.sign(wd.z);
        const wGrp = new THREE.Group();
        wGrp.position.set(wd.x, wd.r, wd.z);

        const tire = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(wd.r, wd.r, wd.w, 26)), rubberMat);
        tire.rotation.x = Math.PI / 2;
        wGrp.add(tire);
        for (const tz of [-1, 1]) {
          const shoulder = new THREE.Mesh(vp.track(new THREE.TorusGeometry(wd.r - 0.024, 0.026, 8, 26)), rubberMat);
          shoulder.position.z = tz * (wd.w * 0.5 - 0.024);
          const band = new THREE.Mesh(vp.track(new THREE.TorusGeometry(wd.r * 0.77, 0.009, 6, 26)), compoundMat);
          band.position.z = tz * (wd.w * 0.5 + 0.004);
          wGrp.add(shoulder, band);
        }
        const rimBarrel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(wd.r * 0.58, wd.r * 0.58, wd.w * 0.90, 18)), carbonMat);
        rimBarrel.rotation.x = Math.PI / 2;
        const rimLip = new THREE.Mesh(vp.track(new THREE.TorusGeometry(wd.r * 0.60, 0.015, 8, 22)), rimMat);
        rimLip.position.z = side * (wd.w * 0.45);
        wGrp.add(rimBarrel, rimLip);
        for (let k = 0; k < 5; k++) {
          const spoke = new THREE.Mesh(vp.track(new THREE.BoxGeometry(wd.r * 1.12, 0.018, 0.016)), rimMat);
          spoke.rotation.z = (k * Math.PI) / 5;
          spoke.position.z = side * (wd.w * 0.42);
          wGrp.add(spoke);
        }
        const nut = new THREE.Mesh(
          vp.track(new THREE.CylinderGeometry(0.032, 0.042, 0.045, 6)),
          customMat(vp, { color: side > 0 ? 0xd97706 : 0xb91c1c, roughness: 0.25, metalness: 0.8 })
        );
        nut.rotation.x = Math.PI / 2;
        nut.position.z = side * (wd.w * 0.46);
        wGrp.add(nut);
        carRoot.add(wGrp);
        wheels.push(wGrp);

        // Stationary inboard brake rotor & crimson caliper
        const rotor = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(wd.r * 0.46, wd.r * 0.46, 0.032, 18)), rotorMat);
        rotor.rotation.x = Math.PI / 2;
        rotor.position.set(wd.x, wd.r, wd.z - side * (wd.w * 0.24));
        const caliper = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.075, 0.13, 0.055)), paintMat);
        caliper.position.set(wd.x + (wd.isRear ? 0.06 : -0.06), wd.r - 0.02, wd.z - side * (wd.w * 0.22));
        carRoot.add(rotor, caliper);

        // Double-wishbone carbon suspension arms + diagonal pushrod/pullrod
        const innerZ = side * 0.16;
        const outerZ = wd.z - side * (wd.w * 0.34);
        const armGeo = vp.track(new THREE.CylinderGeometry(0.011, 0.011, 1, 8));
        const segments = [
          [wd.x + 0.14, wd.r + 0.07, innerZ, wd.x, wd.r + 0.06, outerZ],
          [wd.x - 0.14, wd.r + 0.07, innerZ, wd.x, wd.r + 0.06, outerZ],
          [wd.x + 0.12, wd.r - 0.08, innerZ, wd.x, wd.r - 0.07, outerZ],
          [wd.x - 0.12, wd.r - 0.08, innerZ, wd.x, wd.r - 0.07, outerZ],
          [wd.x + (wd.isRear ? 0.18 : -0.18), wd.r + 0.11, innerZ, wd.x, wd.r - 0.05, outerZ]
        ];
        for (const [x1, y1, z1, x2, y2, z2] of segments) {
          const arm = new THREE.Mesh(armGeo, carbonMat);
          orientCylinderSegment(THREE, arm, x1, y1, z1, x2, y2, z2);
          carRoot.add(arm);
        }
      }

      root.add(carRoot);

      const downArr = makeArrow(vp, root, 0x38bdf8, 0.048, 0.115);
      const gripArr = makeArrow(vp, root, 0x10b981, 0.042, 0.10);

      // Contoured Bernoulli airflow stream ribbons across 4 lateral lanes
      const streams = [];
      const sGeo = vp.track(new THREE.BoxGeometry(0.38, 0.018, 0.026));
      const sMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.78, transparent: true, opacity: 0.82 });
      for (let i = 0; i < 20; i++) {
        const s = new THREE.Mesh(sGeo, sMat);
        root.add(s);
        streams.push(s);
      }
      const hud = makeHud(vp, root, [0, 2.34, -0.45], 2.75, 0.68);
      vp.setCamera([1.7, 2.85, 6.2], [0, 0.85, 0.06]);
      return { loadMat, beltMarks, trackMat, bodyGrp, skipStudioPerimeter: true, wheels, rearWingGrp, frontAeroGrp, flap, compoundMat, rainLightMat, groundGlowMat, downArr, gripArr, streams, hud, phase: 0 };
    }, (vp, c, st, dt) => {
      const clA = clamp(st.clA ?? 2.25, 0, 3);
      const R = clamp(st.radius ?? 65, 25, 100);
      const mu = clamp(st.mu ?? 1, 0.4, 1.3);
      const m = clamp(st.mass ?? 800, 700, 1400);
      const isWet = mu < 0.65;
      const { vMax, downforceN: fDown, normalN } = solveRaceCar(R, mu, clA, m);
      const vVis = Number.isFinite(vMax) ? vMax : 140;
      const fDownVis = Number.isFinite(fDown) ? fDown : 160000;
      const normVis = Number.isFinite(normalN) ? normalN : 200000;
      c.loadMat.emissiveIntensity = clamp(normVis / 20000, 0.2, 1.4);
      c.phase = ((st.t || 0) * (1.2 + vVis * 0.032)) % 1;

      for (const w of c.wheels) w.rotation.z = -(st.t || 0) * vVis * 0.30;
      const hasAero = clA > 0.05;
      c.rearWingGrp.visible = hasAero;
      c.frontAeroGrp.visible = hasAero;
      c.flap.rotation.z = -(0.08 + (clA / 3) * 0.58);
      // Compress only the sprung chassis while all 4 tires stay grounded on the asphalt
      const squat = clamp(fDownVis / 160000, 0, 0.062);
      c.bodyGrp.position.y = -squat;
      c.groundGlowMat.opacity = hasAero ? clamp(0.10 + (fDownVis / 26000) * 0.44, 0.10, 0.54) : 0;

      // Wet vs. dry tire compound sidewall color, track gloss & pulsing FIA rain light
      const compHex = isWet ? 0x38bdf8 : 0xef4444;
      c.compoundMat.color?.setHex?.(compHex);
      c.compoundMat.emissive?.setHex?.(compHex);
      c.trackMat.roughness = isWet ? 0.28 : 0.84;
      c.rainLightMat.emissiveIntensity = isWet ? (Math.sin(c.phase * Math.PI * 12) > 0 ? 2.2 : 0.35) : 1.1;

      c.beltMarks.forEach((tick, index) => {
        tick.position.x = -2.22 + ((index * 0.32 + 4.44 * c.phase) % 4.44);
      });
      const dLen = clamp(fDown / 13300, 0, 1.22);
      setArrow(vp.THREE, c.downArr, -1.14, 0.86 - squat + dLen, 0.08, -1.14, 0.86 - squat, 0.08);
      setArrow(vp.THREE, c.gripArr, 0, 0.32, 0.08, 0, 0.32, -0.28 - mu * 0.95);

      for (let i = 0; i < c.streams.length; i++) {
        const lane = ((i % 4) - 1.5) * 0.27;
        const u = (c.phase + Math.floor(i / 4) * 0.20) % 1;
        const sx = lerp(2.15, -2.25, u);
        const centerBoost = Math.abs(lane) < 0.22 ? 0.58 : 0.34;
        const arch = Math.exp(-Math.pow(sx + 0.22, 2) * 0.95) * centerBoost;
        const kick = hasAero && sx < -0.96 ? (-0.96 - sx) * (0.16 + clA * 0.20) : 0;
        c.streams[i].position.set(sx, 0.26 + arch + kick, 0.08 + lane);
        c.streams[i].rotation.z = hasAero && sx < -0.96
          ? -(0.18 + clA * 0.18)
          : sx > -0.22 ? -0.26 * (centerBoost / 0.58) : 0.22 * (centerBoost / 0.58);
      }
      c.hud.show('YARIŞ ARACI BASTIRMA KUVVETİ', `v_max = ${fmt(vMax * 3.6, 0)} km/h (${fmt(vMax, 1)} m/s)`, `F_d = ${fmt(fDown / 1000, 1)} kN · Kanat ayarı ${fmt(clA, 2)}`, '#38bdf8');
    });
  }

  /* 17. FİZ.11.2.4-zengin — Diyamanyetik, Paramanyetik, Ferromanyetik */
  if (code === 'FİZ.11.2.4-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.2, 2.8, 0);
      const nPole = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.88, 1.55, 1.25)), customMat(vp, { color: 0xdc2626, roughness: 0.42, metalness: 0.35 }));
      const sPole = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.88, 1.55, 1.25)), customMat(vp, { color: 0x2563eb, roughness: 0.42, metalness: 0.35 }));
      nPole.position.set(-2.05, 0.96, 0);
      sPole.position.set(2.05, 0.96, 0);
      const cell = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.35, 1.48, 1.15)), customMat(vp, { color: 0xe0f2fe, transparent: true, opacity: 0.16, roughness: 0.08, depthWrite: false }));
      cell.position.set(0, 0.98, 0);
      const heaterMat = customMat(vp, { color: 0x334155, emissive: 0xef4444, emissiveIntensity: 0.05 });
      const heater = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.45, 0.16, 1.22)), heaterMat);
      heater.position.set(0, 0.10, 0);
      root.add(nPole, sPole, cell, heater);
      const dipoles = [];
      const rCone = vp.track(new THREE.ConeGeometry(0.068, 0.19, 10));
      const bCone = vp.track(new THREE.ConeGeometry(0.068, 0.19, 10));
      const rMat = customMat(vp, { color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.3 });
      const bMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.3 });
      let idx = 0;
      for (let ix = -1; ix <= 1; ix++) for (let iy = -1; iy <= 1; iy++) for (const iz of [-0.28, 0.28]) {
        const g = new THREE.Group();
        const rn = new THREE.Mesh(rCone, rMat);
        rn.rotation.z = -Math.PI / 2;
        rn.position.x = 0.095;
        const bs = new THREE.Mesh(bCone, bMat);
        bs.rotation.z = Math.PI / 2;
        bs.position.x = -0.095;
        g.add(rn, bs);
        g.position.set(ix * 0.66, 0.98 + iy * 0.42, iz);
        g.userData.seed = idx++ * 2.17;
        root.add(g);
        dipoles.push(g);
      }
      const bands = [-0.93, 0.93].map(x => {
        const strap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.086, 1.48, 1.17)), pbrMat(vp, 'steel'));
        strap.position.set(x, 0.98, 0);
        root.add(strap);
        return strap;
      });
      const fieldMaterial = vp.track(new THREE.LineBasicMaterial({ color: 0x81e0cc, transparent: true, opacity: 0.7 }));
      const fields = Array.from({ length: 7 }, (_, i) => {
        const position = new THREE.Float32BufferAttribute(new Float32Array(27 * 3), 3);
        const geometry = vp.track(new THREE.BufferGeometry());
        geometry.setAttribute('position', position);
        const wire = new THREE.Line(geometry, fieldMaterial);
        wire.frustumCulled = false;
        root.add(wire);
        return { wire, position, lane: (i - 3) / 3 };
      });
      const temperatureBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.42, 0.036, 0.042)),
        pbrMat(vp, 'darkSteel'));
      temperatureBar.position.set(0, 0.247, 0.68);
      const pointer = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.038, 0.09, 16)), pbrMat(vp, 'brass'));
      pointer.rotation.z = Math.PI;
      pointer.position.set(0, 0.313, 0.69);
      root.add(temperatureBar, pointer);
      const hud = makeHud(vp, root, [0, 2.60, 0], 3.58, 1.05);
      setCam(vp, 0.75, 2.75, 6.10, 0, 1.27, 0);
      return { cell, heaterMat, fields, fieldMaterial, bands, pointer, dipoles, hud, skipStudioPerimeter: true };
    }, (vp, c, st) => {
      const data = solveMagMaterial(st.mat, st.bExt, st.tempC);
      const { mat, mRel, muR, order, jitter, deflect } = data;
      const T = st.tempC;
      const warm = (T - 20) / 880;
      const phase = st.phase || 0;
      const field = st.bExt / 100;
      c.response = data;
      c.cell.material.color.setStyle(mat.tint);
      c.pointer.position.x = -0.67 + warm * 1.34;
      c.heaterMat.emissiveIntensity = warm * 0.95;
      c.fieldMaterial.opacity = 0.25 + 0.63 * field;
      c.fieldMaterial.color.setStyle(mat.accent);
      for (const { wire, position, lane } of c.fields) {
        wire.visible = field > 0;
        if (!wire.visible) continue;
        for (let i = 0; i < position.count; i++) {
          const t = i / (position.count - 1);
          const convergence = 1 - deflect * Math.sin(Math.PI * t) ** 2;
          position.setXYZ(i, -1.57 + t * 3.14, 0.99 + lane * 0.53 * convergence, 0.648);
        }
        position.needsUpdate = true;
      }
      for (const d of c.dipoles) {
        const seed = d.userData.seed;
        const random = Math.sin(seed * 3.7) * Math.PI + Math.sin(phase * (2.6 + 10 * jitter) + seed) * (0.2 + 1.15 * jitter);
        const align = Math.abs(order);
        d.rotation.z = lerp(random, order < 0 ? Math.PI : 0, align);
        d.rotation.y = Math.cos(seed * 1.9 + phase * 0.5) * (1 - align) * 0.45;
      }
      const muText = fmt(muR, muR > 5 ? 0 : 5);
      c.hud.show(mat.name, `M/M₀  ${fmt(mRel, 3)} · μᵣ  ${muText}`,
        `B₀ ${st.bExt} mT · T ${T} °C${mat.curieC ? ` · T_C ${mat.curieC} °C` : ''}`, mat.accent);
    });
  }

  /* 18. FİZ.11.2.11-zengin — Metal Dedektörü: Girdap Akımı */
  if (code === 'FİZ.11.2.11-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.8, 2.85, 0);
      const soil = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.4, 1.38, 1.45)), customMat(vp, { color: 0x78350f, transparent: true, opacity: 0.42, roughness: 0.92, depthWrite: false }));
      soil.position.set(-0.4, 0.69, 0);
      const topGrass = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.46, 0.06, 1.5)), customMat(vp, { color: 0x15803d, roughness: 0.85 }));
      topGrass.position.set(-0.4, 1.40, 0);
      // Cross-section of the deposit beneath the search coil.
      const strata = new Uint8Array(256*128*4);
      let seed=39;
      for(let y=0;y<128;y++)for(let x=0;x<256;x++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const s=y+4*Math.sin(x*.072+y*.062)+1.6*Math.cos(x*.16);
        const grain=seed/4294967296;
        const q=.69+.23*grain+.08*Math.sin(s*.57);
        strata.set([q*255,q*228,q*199,255],(y*256+x)*4);
      }
      const layer=vp.track(new THREE.DataTexture(strata,256,128));
      layer.needsUpdate=true;
      soil.material.map=layer;
      topGrass.material.map=layer;
      topGrass.material.bumpMap=layer;
      topGrass.material.bumpScale=.016;
      const targetMat = customMat(vp, { color: 0xeab308, metalness: 0.88, roughness: 0.22 });
      const target = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.32, 0.11, 24)), targetMat);
      target.position.set(-0.4, 0.72, 0);
      const eddyMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.9, transparent: true, opacity: 0.7 });
      const eddy = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.42, 0.032, 10, 28)), eddyMat);
      eddy.rotation.x = Math.PI / 2;
      root.add(soil, topGrass, target, eddy);
      const head = new THREE.Group();
      const coil = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.36, 0.048, 12, 28)), pbrMat(vp, 'copper'));
      coil.rotation.x = Math.PI / 2;
      const shaft = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 1.15, 12)), pbrMat(vp, 'steel'));
      shaft.position.set(0.18, 0.56, 0);
      shaft.rotation.z = -0.3;
      const pulseMat = customMat(vp, { color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.8, transparent: true, opacity: 0.55 });
      const pulse = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.34, 0.02, 8, 24)), pulseMat);
      pulse.rotation.x = Math.PI / 2;
      const receiverMat = customMat(vp, { color: 0x4ab2ac, emissive: 0x18a279, emissiveIntensity: 0.08 });
      const receiveCoil = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.245, 0.027, 10, 32)), receiverMat);
      receiveCoil.rotation.x = Math.PI / 2;
      receiveCoil.position.y = 0.04;
      const bridge = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.30, 0.08, 0.105)), pbrMat(vp, 'darkSteel'));
      bridge.position.y = 0.028;
      head.add(coil, shaft, pulse, receiveCoil, bridge);
      head.position.set(-0.4, 1.56, 0);
      root.add(head);
      const depthScale = 0.047, surfaceY = 1.42, centerX = -0.40;
      const markerMat = pbrMat(vp, 'brass');
      const ruler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.085, 1.21, 0.028)), pbrMat(vp, 'darkSteel'));
      ruler.position.set(-2.28, surfaceY - 0.61, 0.76);
      root.add(ruler);
      for (let depth = 0; depth <= 25; depth += 5) {
        const tick = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.014, 0.022)), markerMat);
        tick.position.set(-2.24, surfaceY - depth * depthScale, 0.78);
        root.add(tick);
      }
      const depthPointer = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.042, 0.096, 12)), markerMat);
      depthPointer.rotation.z = -Math.PI / 2;
      depthPointer.position.set(-2.21, 0.83, 0.80);
      root.add(depthPointer);
      const signalMeter = addDialGauge(vp, root, 2.43, 1.32, 0.27, 0.43, -0.14);
      const phaseMeter = addDialGauge(vp, root, 2.43, 0.63, 0.27, 0.32, -0.14);
      const hud = makeHud(vp, root, [-0.05, 2.96, 0], 3.18, 0.94);
      const sampleLink = makeSeg(vp, root, 0x89dbd4, 0.011, 0.47);
      setCam(vp, 0.80, 2.73, 6.53, 0, 1.20, 0);
      return { target, targetMat, eddy, eddyMat, head, pulse, pulseMat, receiverMat, signalMeter, phaseMeter,
        hud, sampleLink, depthScale, surfaceY, centerX, depthPointer, skipStudioPerimeter: true };
    }, (vp, c, st) => {
      const scanX = st.scanX, depth = st.depth, freq = st.freqKHz, cond = st.condIdx;
      const response = solveMetalDetector(scanX, depth, freq, cond);
      const ratio = response.signalMv / 260;
      const detected = response.signalMv > 10;
      const phase = ((st.t || 0) * (1.2 + 0.14 * freq)) % 1;
      const hx = c.centerX + scanX * c.depthScale;
      const ty = c.surfaceY - depth * c.depthScale;
      c.response = response;
      c.detected = detected;
      c.head.position.x = hx;
      c.target.position.y = ty;
      c.depthPointer.position.y = ty;
      c.eddy.position.set(c.centerX, ty + 0.055, 0);
      setSeg(vp.THREE, c.sampleLink, hx, c.head.position.y, 0, c.centerX, ty, 0);
      const cf = (cond - 1) / 9;
      c.targetMat.color.setRGB(lerp(0.45, 0.95, cf), lerp(0.48, 0.72, cf), lerp(0.54, 0.15, cf));
      c.eddyMat.opacity = 0.08 + ratio * 0.88;
      c.receiverMat.emissiveIntensity = detected ? 0.38 + ratio * 1.27 : 0.04;
      const eSc = 0.82 + ratio * 0.45 * (0.9 + 0.12 * Math.sin(phase * Math.PI * 2));
      c.eddy.scale.set(eSc, eSc, 1);
      c.pulse.position.y = -phase * 0.47;
      c.pulse.scale.setScalar(1 + phase * 0.36);
      c.pulseMat.opacity = (1 - phase) * 0.62;
      setNeedle(c.signalMeter, ratio);
      setNeedle(c.phaseMeter, response.phaseDeg / 90);
      c.hud.show(detected ? 'ALICI · TESPİT' : 'ALICI · ZAYIF SİNYAL',
        `Sinyal ${fmt(response.signalMv, 1)} mV  ·  Faz ${fmt(response.phaseDeg, 1)}°`,
        `x ${scanX} cm · d ${depth} cm · f ${freq} kHz`, detected ? '#6ee7bc' : '#8dd5e6');
    });
  }

  /* 19. FİZ.11.3.5-zengin — Paralel Yüzlü Ortamda Yanal Kayma */
  if (code === 'FİZ.11.3.5-zengin') {
    const scale = 0.13;
    const cellX = 0.05, beamY = 0.57;
    return makeRig(vp => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 7.7, 4.6, 0);
      const box = (dimensions, mat, position) => {
        const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...dimensions)), mat);
        mesh.position.set(...position);
        mesh.castShadow = mesh.receiveShadow = true;
        root.add(mesh);
        return mesh;
      };
      const steel = pbrMat(vp, 'steel');
      const dark = pbrMat(vp, 'darkSteel');
      const brass = pbrMat(vp, 'brass');
      const copper = pbrMat(vp, 'copper');
      const castIron = pbrMat(vp, 'castIron');
      const glassMat = pbrMat(vp, 'glass');
      const glowAmber = pbrMat(vp, 'glow', 0xf59e0b);
      const glowRed = pbrMat(vp, 'glow', 0xf43f5e);

      // Precision optical breadboard base with corner hex bolts & twin rails
      box([6.62, 0.16, 3.72], dark, [-0.1, 0.10, 0]);
      for (const x of [-1.9, 1.9]) box([0.14, 0.09, 3.05], steel, [x, 0.21, 0]);
      for (const z of [-1.69, 1.69]) box([6.45, 0.025, 0.10], brass, [-0.1, 0.19, z]);
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 6));
      for (const bx of [-3.2, 3.0]) {
        for (const bz of [-1.68, 1.68]) {
          const bolt = new THREE.Mesh(boltGeo, brass);
          bolt.position.set(bx, 0.20, bz);
          root.add(bolt);
        }
      }

      // Machined goniometer rotary stage & brass degree ring under glass slab
      const stageDisk = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.55, 1.62, 0.045, 48)), castIron);
      stageDisk.position.set(cellX, 0.20, 0);
      stageDisk.receiveShadow = true;
      const gonioRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.52, 0.026, 12, 48)), brass);
      gonioRing.rotation.x = Math.PI / 2;
      gonioRing.position.set(cellX, 0.228, 0);
      root.add(stageDisk, gonioRing);
      const tickGeo = vp.track(new THREE.BoxGeometry(0.02, 0.012, 0.12));
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2;
        const tick = new THREE.Mesh(tickGeo, i % 6 === 0 ? brass : steel);
        tick.position.set(cellX + Math.sin(ang) * 1.40, 0.226, Math.cos(ang) * 1.40);
        tick.rotation.y = ang;
        root.add(tick);
      }

      // Optical glass slab with chamfered brass clamps & side retainer brackets
      const slabMat = customMat(vp, { color: 0xbae6fd, transparent: true, opacity: 0.46, roughness: 0.08, depthWrite: false });
      const slab = box([3.6, 0.65, 1], slabMat, [cellX, 0.54, 0]);
      const faceRims = [-1, 1].map(() => box([3.64, 0.055, 0.045], brass, [cellX, 0.88, 0]));
      const sideClampGeo = vp.track(new THREE.BoxGeometry(0.14, 0.72, 0.18));
      const knobGeo = vp.track(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 16));
      for (const sx of [cellX - 1.84, cellX + 1.84]) {
        const clampPost = new THREE.Mesh(sideClampGeo, castIron);
        clampPost.position.set(sx, 0.54, 0);
        clampPost.castShadow = true;
        const knob = new THREE.Mesh(knobGeo, brass);
        knob.position.set(sx, 0.94, 0);
        root.add(clampPost, knob);
      }

      // CNC Laser Emitter Assembly (body + cooling fins + brass collimator collar + aperture glow)
      const laser = new THREE.Group();
      const laserBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.095, 0.125, 1, 20)), dark);
      laser.add(laserBody);
      const finGeo = vp.track(new THREE.TorusGeometry(0.118, 0.015, 8, 20));
      finGeo.rotateX(Math.PI / 2);
      for (const fy of [-0.28, -0.14, 0.0, 0.14]) {
        const fin = new THREE.Mesh(finGeo, steel);
        fin.position.y = fy;
        laser.add(fin);
      }
      const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 20)), brass);
      collar.position.y = 0.44;
      const tipGlow = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 14)), glowRed);
      tipGlow.position.y = 0.505;
      laser.add(collar, tipGlow);
      root.add(laser);

      const rIn = makeSeg(vp, root, 0xfb7185, 0.023, 0.96);
      const rMid = makeSeg(vp, root, 0xfb7185, 0.023, 0.96);
      const rOut = makeSeg(vp, root, 0xfb7185, 0.023, 0.96);
      const rGhost = makeSeg(vp, root, 0xc5aaab, 0.012, 0.52);
      const shiftArr = makeSeg(vp, root, 0x7ff5c3, 0.019, 0.96);

      // Caliper witness jaws with brass micrometer screws
      const witness = [0, 1].map(() => {
        const g = new THREE.Group();
        const jaw = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.095, 0.22, 0.095)), steel);
        const cap = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.05, 0.09, 12)), brass);
        cap.position.y = 0.15;
        g.add(jaw, cap);
        root.add(g);
        return g;
      });

      // Optical Photodetector Receiver Assembly (housing + lens hood + glass optic + BNC terminal)
      const receiver = new THREE.Group();
      const recBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 0.36, 0.42)), castIron);
      const recBezel = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.11, 0.022, 10, 20)), brass);
      recBezel.rotation.y = Math.PI / 2;
      recBezel.position.x = -0.115;
      const recLens = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.095, 16, 12)), glassMat);
      recLens.scale.set(0.35, 1, 1);
      recLens.position.x = -0.11;
      const recLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.028, 10, 8)), glowAmber);
      recLed.position.set(0.05, 0.19, 0.12);
      const recBnc = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 12)), copper);
      recBnc.rotation.z = Math.PI / 2;
      recBnc.position.x = 0.16;
      const recStand = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.07, 0.36, 14)), steel);
      recStand.position.y = -0.34;
      receiver.add(recBody, recBezel, recLens, recLed, recBnc, recStand);
      root.add(receiver);

      const hud = makeHud(vp, root, [1.88, 1.82, -1.18], 2.64, 0.79);
      setCam(vp, 1.2, 6.35, 5.5, 0, 0.48, 0);
      return { slab, slabMat, faceRims, laser, rIn, rMid, rOut, rGhost, shiftArr, witness, receiver, hud, skipStudioPerimeter: true };
    }, (vp, c, st) => {
      const optics = solveParallelSlab(st.medium, st.incDeg, st.thickCm);
      const thickness = st.thickCm * scale;
      const hz = thickness * 0.5;
      c.slab.scale.z = thickness;
      c.faceRims.forEach((rim, i) => { rim.position.z = (i ? 1 : -1) * hz; });
      c.slabMat.color.setStyle(optics.med.edge);
      const dx = Math.sin(optics.iRad), dz = Math.cos(optics.iRad);
      const entryX = -0.83, entryZ = -hz;
      const ex = entryX + thickness * Math.tan(optics.rRad);
      const ez = hz;
      const sx = entryX - dx * 1.12, sz = entryZ - dz * 1.12;
      const ox = ex + dx * 1.26, oz = ez + dz * 1.26;
      const offsetDistance = (ex - entryX) * dx + (ez - entryZ) * dz;
      const px = entryX + offsetDistance * dx, pz = entryZ + offsetDistance * dz;
      setSeg(vp.THREE, c.rIn, sx, beamY, sz, entryX, beamY, entryZ);
      setSeg(vp.THREE, c.rMid, entryX, beamY, entryZ, ex, beamY, ez);
      setSeg(vp.THREE, c.rOut, ex, beamY, ez, ox, beamY, oz);
      const ghostLen = offsetDistance + 1.26;
      setSeg(vp.THREE, c.rGhost, entryX, beamY, entryZ, entryX + dx * ghostLen, beamY, entryZ + dz * ghostLen);
      setSeg(vp.THREE, c.laser, sx - dx * 0.47, beamY, sz - dz * 0.47, sx, beamY, sz);
      c.receiver.position.set(ox, beamY, oz);
      c.receiver.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
      c.witness[0].position.set(ex, 0.93, ez);
      c.witness[1].position.set(px, 0.93, pz);
      setSeg(vp.THREE, c.shiftArr, ex, 0.93, ez, px, 0.93, pz);
      c.witness[0].visible = c.witness[1].visible = c.shiftArr.visible;
      c.hud.show(optics.med.name, `n₂ = ${fmt(optics.med.n, 2)} · Geliş ${fmt(st.incDeg, 0)}°`,
        `Yanal kayma  ${fmt(optics.dCm, 2)} cm`, '#5fdfa8');
    });
  }

  /* 20. FİZ.11.3.10-zengin — Kepler Teleskobu ve Mikroskop */
  if (code === 'FİZ.11.3.10-zengin') {
    return makeRig(vp => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 7.45, 2.85, 0);
      const axY = 1.36;
      const brass = pbrMat(vp, 'brass'), steel = pbrMat(vp, 'steel'), frame = pbrMat(vp, 'darkSteel');
      const box = (dimensions, material, position, parent = root) => {
        const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...dimensions)), material);
        mesh.position.set(...position);
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      };
      box([6.68, 0.10, 0.75], frame, [0, 0.057, 0]);
      for (const z of [-0.24, 0.24]) box([6.64, 0.035, 0.06], steel, [0, 0.127, z]);
      const tube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.55, 0.44, 1, 40, 1, true,
        Math.PI * 0.30, Math.PI * 1.27)),
        customMat(vp, { color: 0xb79059, metalness: 0.48, roughness: 0.27, transparent: true,
          opacity: 0.52, side: THREE.DoubleSide, depthWrite: false }));
      tube.rotation.z = Math.PI / 2;
      tube.position.y = axY;
      tube.renderOrder = 2;
      root.add(tube);
      const l1 = addOpticsLens(vp, root, true, 0.60, axY);
      const l2 = addOpticsLens(vp, root, true, 0.36, axY);
      const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.56, 0.56, 0.46, 38, 1, true)),
        pbrMat(vp, 'darkSteel'));
      collar.rotation.z = Math.PI / 2;
      collar.position.y = axY;
      root.add(collar);
      const carriers = [-1, 1].map(() => {
        const rider = new THREE.Group();
        box([0.67, 0.085, 0.81], frame, [0, 0.16, 0], rider);
        box([0.077, 0.77, 0.12], steel, [0, 0.58, 0], rider);
        box([0.19, 0.085, 0.17], brass, [0, 0.97, 0], rider);
        root.add(rider);
        return rider;
      });
      const slide = new THREE.Group();
      box([0.66, 0.075, 0.67], frame, [0, 0.16, 0], slide);
      box([0.055, 0.69, 0.10], steel, [0, 0.56, -0.21], slide);
      box([0.06, 0.69, 0.10], steel, [0, 0.56, 0.21], slide);
      box([0.060, 0.61, 0.51], customMat(vp, { color: 0x97e6d1, transparent: true, opacity: 0.47, depthWrite: false }),
        [0, axY, 0], slide);
      const specimen = box([0.055, 0.11, 0.11], customMat(vp, { color: 0x6bce87, emissive: 0x258757, emissiveIntensity: 0.86 }),
        [0, axY, 0], slide);
      root.add(slide);
      const focusRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.078, 0.016, 10, 28)),
        customMat(vp, { color: 0xffc16c, emissive: 0xffac52, emissiveIntensity: 0.79 }));
      focusRing.rotation.y = Math.PI / 2;
      root.add(focusRing);
      const rays = [0x61cde4, 0xffbb68, 0x58e1ad].map(color =>
        Array.from({ length: 4 }, () => makeSeg(vp, root, color, 0.015, 0.94))
      );
      const hud = makeHud(vp, root, [0.12, 2.52, -0.13], 3.28, 1.00);
      setCam(vp, -1.25, 2.81, 6.50, 0, 1.02, 0);
      return { axY, tube, l1, l2, slide, specimen, collar, carriers, focusRing, rays, hud, skipStudioPerimeter: true };
    }, (vp, c, st) => {
      const model = solveCompoundOptic(st.inst, st.f1, st.f2, st.tube);
      const sep = model.isScope ? 1.65 + (model.totalLenCm - 22) * 0.034 : 2.01 + (st.tube - 10) * 0.105;
      const x1 = -sep / 2, x2 = sep / 2;
      const sceneScale = sep / model.totalLenCm;
      const fEye = st.f2 * sceneScale;
      const xf = x2 - fEye;
      const objectX = model.isScope ? -3.12 : x1 - model.objDistCm * sceneScale;
      const ay = c.axY;
      const hImg = -Math.min(0.24, fEye * 0.55);
      const yObject = model.isScope ? ay : ay - hImg / model.magObj;
      c.opticalModel = model;
      c.l1.position.x = c.carriers[0].position.x = x1;
      c.l2.position.x = c.carriers[1].position.x = x2;
      const lensR = model.isScope ? 1 : 0.60;
      c.l1.scale.set(1, lensR, lensR);
      c.tube.scale.set(lensR, sep, lensR);
      c.tube.material.color.setHex(model.isScope ? 0x997553 : 0x5b8190);
      c.collar.visible = model.isScope;
      c.collar.position.x = x1 - 0.25;
      c.slide.visible = !model.isScope;
      c.slide.position.x = objectX;
      c.specimen.position.y = yObject;
      c.focusRing.position.set(xf, ay + hImg, 0);
      const outSlope = -hImg / fEye;
      for (const [i, [input, first, second, output]] of c.rays.entries()) {
        const hit1Y = ay + (i - 1) * (model.isScope ? 0.29 : 0.16);
        const firstSlope = (ay + hImg - hit1Y) / (xf - x1);
        const eyeY = ay + hImg + (x2 - xf) * firstSlope;
        const inputY = model.isScope ? hit1Y - hImg * (x1 - objectX) / (xf - x1) : yObject;
        setSeg(vp.THREE, input, objectX, inputY, 0, x1, hit1Y, 0);
        setSeg(vp.THREE, first, x1, hit1Y, 0, xf, ay + hImg, 0);
        setSeg(vp.THREE, second, xf, ay + hImg, 0, x2, eyeY, 0);
        const exitX = Math.min(3.08, x2 + 0.92);
        setSeg(vp.THREE, output, x2, eyeY, 0, exitX, eyeY + (exitX - x2) * outSlope, 0);
      }
      c.hud.show(model.isScope ? 'KEPLER TELESKOBU' : 'BİLEŞİK MİKROSKOP', `Büyütme ${fmt(model.magAbs, 1)}×`,
        `f₁ ${fmt(model.fObjCm, 1)} · f₂ ${fmt(st.f2, 1)} · L ${fmt(model.totalLenCm, 1)} cm`, '#7dcfc4');
    });
  }

  /* 21. FİZ.12.1.4-zengin — Su Roketi Tasarımı */
  if (code === 'FİZ.12.1.4-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.0, 2.8, 0);
      const pad = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.92, 1.05, 0.14, 24)), pbrMat(vp, 'castIron'));
      pad.position.set(-0.35, 0.07, 0);
      const mast = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.035, 2.85, 12)), pbrMat(vp, 'steel'));
      mast.position.set(1.55, 1.42, -0.15);
      const apex = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.20, 0.036, 10, 22)), customMat(vp, { color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.75 }));
      apex.rotation.x = Math.PI / 2;
      apex.position.set(1.55, 1.5, -0.15);
      root.add(pad, mast, apex);
      const rocket = new THREE.Group();
      const body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.28, 0.28, 1.12, 24)), customMat(vp, { color: 0xe0f2fe, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false }));
      body.position.y = 0.72;
      const water = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.255, 0.255, 1, 20)), customMat(vp, { color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.35, transparent: true, opacity: 0.76 }));
      const airMat = customMat(vp, { color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.25, transparent: true, opacity: 0.32 });
      const air = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.25, 0.25, 1, 20)), airMat);
      const nose = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.28, 0.48, 22)), customMat(vp, { color: 0xef4444, roughness: 0.32 }));
      nose.position.y = 1.52;
      const nozzle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.14, 0.18, 16)), pbrMat(vp, 'darkSteel'));
      nozzle.position.y = 0.10;
      rocketShell(vp,rocket);
      const plume = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.16, 0.72, 16)), customMat(vp, { color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.85, transparent: true, opacity: 0.72 }));
      // Cone tip meets the nozzle. Its broad end faces the pad.
      plume.position.y = -0.34;
      rocket.add(body, water, air, nose, nozzle, plume);
      rocket.position.set(-0.35, 0.25, 0);
      root.add(rocket);
      const gauge = addDialGauge(vp, root, -1.95, 0.95, 0.15, 0.42, 0.22);
      const hud = makeHud(vp, root, [-0.1, 3.66, 0], 2.75, 0.68);
      setCam(vp, 0.15, 2.05, 5.45, 0, 1.35, 0);
      return { rocket, water, air, airMat, nose, nozzle, plume, apex, gauge, hud };
    }, (vp, c, st, dt) => {
      const wf = clamp(st.waterFrac ?? 0.35, 0.1, 0.75);
      const bar = clamp(st.pressureBar ?? 3.5, 1.5, 6);
      const noz = clamp(st.nozzleMm ?? 12, 8, 22);
      const dry = clamp(st.dryMassG ?? 110, 60, 220);
      const {result, height, water, burning} = waterRocketFrame(bar, wf, noz, dry, st.t || 0);
      const apogeeM = result.hMax;
      const wh = wf * 1.04 * water / result.mWater;
      c.water.visible = wh > 1e-6;
      c.water.scale.y = wh;
      c.water.position.y = 0.19 + wh * 0.5;
      const ah = Math.max(0.05, 1.04 - wh);
      c.air.scale.y = ah;
      c.air.position.y = 0.19 + wh + ah * 0.5;
      c.airMat.emissiveIntensity = 0.15 + ((bar - 1.5) / 4.5) * 0.75;
      const nSc = 0.65 + ((noz - 8) / 14) * 0.85;
      c.nozzle.scale.set(nSc, 1, nSc);
      c.nose.scale.y=0.86+((dry-60)/160)*.28;
      c.nose.position.y=1.28+.24*c.nose.scale.y;
      // The ruler face excludes the frame and has 22 px margins at both ends.
      const scale = (2.56 - 0.032 * 0.6) * (468 / 512) / 100;
      c.rocket.position.y = 0.25 + height * scale;
      const jet = Math.min(0.72 * (0.45 + bar / 6 * 0.85), c.rocket.position.y + 0.01 - 0.14);
      c.plume.visible = burning && jet > 0;
      c.plume.position.y = 0.01 - jet / 2;
      c.plume.scale.set(nSc, jet / 0.72, nSc);
      c.apex.position.y = 1.44 + (apogeeM - 50) * scale;
      setNeedle(c.gauge, (bar - 1.5) / 4.5);
      c.hud.show('SU ROKETİ İTKİ MODELİ', `Tahmini irtifa ≈ ${fmt(apogeeM, 1)} m`, `P = ${fmt(bar, 1)} bar · Su = %${fmt(wf * 100, 0)} · m = ${fmt(dry, 0)} g`, '#38bdf8');
    });
  }

  /* 22. FİZ.12.2.2-zengin — Yayların Seri, Paralel ve Karışık Bağlanması */
  if (code === 'FİZ.12.2.2-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.0, 2.6, 0);
      const topY = 2.95;
      for (const sx of [-1.75, 1.75]) {
        const leg = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.06, topY, 14)), pbrMat(vp, 'steel'));
        leg.position.set(sx, topY * 0.5, 0);
        root.add(leg);
      }
      const topBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.8, 0.12, 0.24)), pbrMat(vp, 'darkSteel'));
      topBar.position.set(0, topY, 0);
      const midBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.5, 0.08, 0.18)), pbrMat(vp, 'brass'));
      const lowBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.1, 0.09, 0.20)), pbrMat(vp, 'steel'));
      const s1 = makeHelixSpring(vp, 9, 0.15, 0.022, 0x38bdf8);
      const s2 = makeHelixSpring(vp, 9, 0.15, 0.022, 0x10b981);
      const s3 = makeHelixSpring(vp, 9, 0.15, 0.022, 0xf59e0b);
      const massBlk = addCalibratedMass(vp, root, 0, 0.8, 0, 0.62, 0.44, 0.48, 0xd6b05c);
      root.add(topBar, midBar, lowBar, s1, s2, s3);
      const hud = makeHud(vp, root, [0, 3.45, 0], 2.75, 0.68);
      setCam(vp, 0, 1.95, 5.55, 0, 1.48, 0);
      return { topY, midBar, lowBar, s1, s2, s3, massBlk, hud, t: 0 };
    }, (vp, c, st, dt) => {
      const cfg = st.config || 'series';
      const k1 = clamp(st.k1 ?? 120, 50, 400);
      const k2 = clamp(st.k2 ?? 240, 50, 400);
      const k3 = clamp(st.k3 ?? 180, 50, 400);
      const m = clamp(st.mass ?? 3, 0.5, 8);
      const keq = cfg === 'parallel' ? k1 + k2 + k3 : cfg === 'mixed' ? ((k1 + k2) * k3) / (k1 + k2 + k3) : 1 / (1 / k1 + 1 / k2 + 1 / k3);
      const xM = (m * 10) / keq;
      const omega = Math.sqrt(keq / m);
      c.t = st.t || 0;
      const bob = 0.07 * Math.cos(omega * c.t * 0.7);
      const totalDrop = clamp(0.95 + xM * 1.15 + bob, 0.72, 2.22);
      const th = (k) => 0.72 + (k / 400) * 0.68;
      if (cfg === 'parallel') {
        c.midBar.visible = false;
        c.lowBar.visible = true;
        c.lowBar.scale.x = 1.05;
        for (const [sp, x, k] of [[c.s1, -0.78, k1], [c.s2, 0, k2], [c.s3, 0.78, k3]]) {
          sp.position.set(x, c.topY - totalDrop * 0.5, 0);
          sp.scale.set(th(k), totalDrop, th(k));
        }
      } else if (cfg === 'mixed') {
        const lTop = Math.max(0.22, totalDrop * (k3 / (k1 + k2 + k3)));
        const lBot = Math.max(0.22, totalDrop - lTop);
        c.midBar.visible = true;
        c.lowBar.visible = false;
        c.midBar.position.set(0, c.topY - lTop, 0);
        c.s1.position.set(-0.48, c.topY - lTop * 0.5, 0); c.s1.scale.set(th(k1), lTop, th(k1));
        c.s2.position.set(0.48, c.topY - lTop * 0.5, 0); c.s2.scale.set(th(k2), lTop, th(k2));
        c.s3.position.set(0, c.topY - lTop - lBot * 0.5, 0); c.s3.scale.set(th(k3), lBot, th(k3));
      } else {
        const inv = 1 / k1 + 1 / k2 + 1 / k3;
        const l1 = Math.max(0.2, totalDrop * (1 / k1) / inv);
        const l2 = Math.max(0.2, totalDrop * (1 / k2) / inv);
        const l3 = Math.max(0.2, totalDrop - l1 - l2);
        c.midBar.visible = false;
        c.lowBar.visible = false;
        c.s1.position.set(0, c.topY - l1 * 0.5, 0); c.s1.scale.set(th(k1), l1, th(k1));
        c.s2.position.set(0, c.topY - l1 - l2 * 0.5, 0); c.s2.scale.set(th(k2), l2, th(k2));
        c.s3.position.set(0, c.topY - l1 - l2 - l3 * 0.5, 0); c.s3.scale.set(th(k3), l3, th(k3));
      }
      const mSc = 0.7 + (m / 8) * 0.55;
      c.lowBar.position.set(0, c.topY - totalDrop, 0);
      c.massBlk.group.scale.setScalar(mSc);
      c.massBlk.group.position.set(0, c.topY - totalDrop - 0.44 * mSc, 0);
      const lbl = cfg === 'parallel' ? 'PARALEL BAĞLAMA' : cfg === 'mixed' ? 'KARIŞIK (k₁∥k₂)+k₃' : 'SERİ BAĞLAMA';
      c.hud.show(lbl, `k_eş = ${fmt(keq, 1)} N/m · Δx = ${fmt(xM * 100, 1)} cm`, `m = ${fmt(m, 1)} kg · T = ${fmt((2 * Math.PI) / omega, 2)} s`, '#f59e0b');
    });
  }

  /* 23. FİZ.12.2.6-zengin — Elektrikli ve Benzinli Araç Verimliliği */
  if (code === 'FİZ.12.2.6-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.6, 3.0, 0);
      const makeBay = (x, hex) => {
        const pad = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.55, 0.14, 1.45)), pbrMat(vp, 'castIron'));
        pad.position.set(x, 0.07, 0.35);
        const car = makeStandardCar3D(vp, hex, { length: 1.55, forward: '+x', contactAO: true });
        car.group.position.set(x, 0.14, 0.35);
        const useful = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.68, 1, 0.42)), customMat(vp, { color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.48 }));
        const waste = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.68, 1, 0.42)), customMat(vp, { color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.38 }));
        useful.position.set(x - 0.42, 0.5, -0.78);
        waste.position.set(x + 0.42, 0.5, -0.78);
        root.add(pad, car.group, useful, waste);
        return { car, useful, waste };
      };
      const ev = makeBay(-1.58, 0x0ea5e9);
      const ice = makeBay(1.58, 0xdc2626);
      const hud = makeHud(vp, root, [0, 2.75, -0.7], 2.85, 0.68);
      setCam(vp, 0, 2.25, 5.65, 0, 0.95, 0);
      return { ev, ice, hud };
    }, (vp, c, st, dt) => {
      const mode = st.driveMode || 'mixed';
      const eIn = clamp(st.energyIn ?? 50, 10, 100);
      const regen = clamp(st.regenPct ?? 18, 0, 30) / 100;
      const { p, evNetPct, iceNetPct, evUseful: evUse, iceUseful: iceUse } = solveVehicleEff(mode, eIn, regen * 100);
      const spin = mode === 'city' ? 4 : mode === 'highway' ? 11 : 7;
      const evLoss = eIn - evUse, iceLoss = eIn - iceUse;
      const setBar = (mesh, val) => { const h = Math.max(0.06, (val / 100) * 2.15); mesh.scale.y = h; mesh.position.y = h * 0.5; };
      setBar(c.ev.useful, evUse); setBar(c.ev.waste, evLoss);
      setBar(c.ice.useful, iceUse); setBar(c.ice.waste, iceLoss);
      for (const w of c.ev.car.wheels || []) w.rotation.z = -(st.phase || 0) * spin;
      for (const w of c.ice.car.wheels || []) w.rotation.z = -(st.icePhase || 0) * spin;
      c.hud.show(`ENERJİ VERİMLİLİĞİ · ${p.name.toLocaleUpperCase('tr')}`, `EV: %${fmt(evNetPct, 0)} (${fmt(evUse, 1)} kWh) · İçten Y.: %${fmt(iceNetPct, 0)}`, `Girdi = ${fmt(eIn, 0)} kWh · Rejen = %${fmt(regen * 100, 0)}`, '#22c55e');
    });
  }

  /* 24. FİZ.12.3.5-zengin — Işık Polarizasyonu ve Malus Yasası */
  if (code === 'FİZ.12.3.5-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.8, 2.6, 0);
      const axY = 1.24;
      const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.1, 0.12, 0.34)), pbrMat(vp, 'steel'));
      rail.position.y = 0.06;
      root.add(rail);
      addOpticalLantern(vp, root, -2.55, axY, 0, 0xfef08a);
      const makePol = (x, ringHex) => {
        const holder = new THREE.Group();
        addOpticalPost(vp, holder, 0, 0.12, 0, axY - 0.62);
        const wheel = new THREE.Group();
        wheel.position.y = axY;
        const rim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.58, 0.048, 12, 32)), customMat(vp, { color: ringHex, metalness: 0.6, roughness: 0.3 }));
        rim.rotation.y = Math.PI / 2;
        const pane = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.55, 0.55, 0.025, 28)), customMat(vp, { color: 0x0f172a, transparent: true, opacity: 0.34, depthWrite: false }));
        pane.rotation.z = Math.PI / 2;
        wheel.add(rim, pane);
        for (let i = -3; i <= 3; i++) {
          const z = i * 0.14;
          const h = 2 * Math.sqrt(Math.max(0.02, 0.53 * 0.53 - z * z));
          const wire = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.032, h, 0.015)), pbrMat(vp, 'chrome'));
          wire.position.z = z;
          wheel.add(wire);
        }
        holder.add(wheel);
        holder.position.x = x;
        root.add(holder);
        return { holder, wheel };
      };
      const p1 = makePol(-1.18, 0x38bdf8);
      const p2 = makePol(0.08, 0x10b981);
      const p3 = makePol(1.34, 0xf59e0b);
      const b0 = makeSeg(vp, root, 0xfef08a, 0.075, 0.92);
      const b1 = makeSeg(vp, root, 0xfde047, 0.065, 0.85);
      const b2 = makeSeg(vp, root, 0xfde047, 0.065, 0.85);
      const b3 = makeSeg(vp, root, 0xfde047, 0.065, 0.85);
      setSeg(THREE, b0, -2.2, axY, 0, -1.18, axY, 0);
      setSeg(THREE, b1, -1.18, axY, 0, 0.08, axY, 0);
      setSeg(THREE, b2, 0.08, axY, 0, 1.34, axY, 0);
      setSeg(THREE, b3, 1.34, axY, 0, 2.38, axY, 0);
      const det = addDialGauge(vp, root, 2.55, axY, 0, 0.44, -Math.PI * 0.32);
      const hud = makeHud(vp, root, [0, 2.62, -0.35], 2.75, 0.68);
      setCam(vp, 0.2, 2.15, 5.45, 0.05, 1.15, 0);
      return { p1, p2, p3, b0, b1, b2, b3, det, hud };
    }, (vp, c, st) => {
      const i0 = clamp(st.i0 ?? 100, 20, 200);
      const mid = st.useMid === 'on';
      const a2 = clamp(st.ang2 ?? 45, 0, 180);
      const a3 = clamp(st.ang3 ?? 90, 0, 180);
      c.p2.holder.visible = mid;
      c.p2.wheel.rotation.x = deg2rad(a2);
      c.p3.wheel.rotation.x = deg2rad(a3);
      const i1 = i0 * 0.5;
      const i2 = mid ? i1 * Math.cos(deg2rad(a2)) ** 2 : i1;
      const i3 = i2 * Math.cos(deg2rad(mid ? a3 - a2 : a3)) ** 2;
      const styleB = (beam, val) => {
        const f = clamp(val / 200, 0, 1);
        beam.visible = val > 0.15;
        const r = 0.25 + Math.sqrt(f) * 0.95;
        beam.scale.x = r; beam.scale.z = r;
        beam.material.opacity = 0.14 + f * 0.84;
        beam.material.emissiveIntensity = 0.2 + f * 1.15;
      };
      styleB(c.b0, i0); styleB(c.b1, i1); styleB(c.b2, i2); styleB(c.b3, i3);
      setNeedle(c.det, i3 / i0);
      c.hud.show(mid ? 'MALUS YASASI · 3 POLARİZÖR' : 'MALUS YASASI · 2 POLARİZÖR', `I₀ = ${fmt(i0, 0)} → I_çıkış = ${fmt(i3, 1)} W/m²`, `θ₂ = ${mid ? fmt(a2, 0) + '°' : 'Yok'} · θ₃ = ${fmt(a3, 0)}°`, '#facc15');
    });
  }

  /* 25. FİZ.12.3.7-zengin — Ultrason Transdüseri ve Tıbbi Görüntüleme */
  if (code === 'FİZ.12.3.7-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.0, 2.8, 0);
      addContactAO(vp, root, -0.45, 0.004, 0, 2.4, 1.6);
      const phMat = customMat(vp, { color: 0x38bdf8, transparent: true, opacity: 0.22, roughness: 0.14, depthWrite: false });
      const phantom = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.35, 2.15, 1.48)), phMat);
      phantom.position.set(-0.45, 1.08, 0);
      const targetMat = customMat(vp, { color: 0xf472b6, roughness: 0.32, metalness: 0.12 });
      const target = echoBench(vp,root,targetMat);
      target.position.set(-.45,1.05,0);
      root.add(phantom,target);
      const rings = [];
      for (let i = 0; i < 3; i++) {
        const rm = customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.9, transparent: true, opacity: 0.8 });
        const r = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.36, 0.024, 8, 24)), rm);
        r.rotation.x = Math.PI / 2;
        r.userData.mat = rm;
        root.add(r);
        rings.push(r);
      }
      const echoMat = customMat(vp, { color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.95, transparent: true, opacity: 0.8 });
      const echoRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.42, 0.026, 8, 24)), echoMat);
      echoRing.rotation.x = Math.PI / 2;
      root.add(echoRing);
      // Side A-mode echo amplitude spike column
      const scope = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.45, 2.05, 0.12)), customMat(vp, { color: 0x0f172a, roughness: 0.6 }));
      scope.position.set(1.88, 1.12, 0);
      const baseSpike = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.12, 0.055, 0.04)), customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.8 }));
      baseSpike.position.set(1.88, 1.98, 0.08);
      const echoSpike = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1, 0.065, 0.04)), customMat(vp, { color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.9 }));
      root.add(scope, baseSpike, echoSpike);
      const hud = makeHud(vp, root, [0.35, 3.12, 0], 2.75, 0.68);
      setCam(vp, 0.25, 2.05, 5.45, 0.2, 1.2, 0);
      return { phMat, target, targetMat, rings, echoRing, echoMat, echoSpike, hud, phase: 0 };
    }, (vp, c, st, dt) => {
      const fMHz = clamp(st.freqMHz ?? 5, 2, 12);
      const dCm = clamp(st.depthCm ?? 8, 2, 18);
      const z1 = clamp(st.zTissue ?? 1.6, 1.3, 2.0);
      const z2 = clamp(st.zTarget ?? 3.2, 1.4, 7.8);
      const {rp,reflPct,tofUs,echoAmpPct}=solveUltrasound(fMHz,dCm,z1,z2);
      c.phase=((st.t||0)*.85)%1;
      c.phMat.opacity=.16+((z1-1.3)/.7)*.18;
      const ty=interfaceY(dCm);
      c.target.position.y=ty-.06;
      const zf = (z2 - 1.4) / 6.4;
      c.targetMat.color.setRGB(lerp(0.95, 0.96, zf), lerp(0.45, 0.94, zf), lerp(0.68, 0.86, zf));
      const spacing = 0.055 + (1 - (fMHz - 2) / 10) * 0.10;
      const downPhase = c.phase < 0.5 ? c.phase * 2 : 1;
      for (let i = 0; i < 3; i++) {
        const y = lerp(2.12, ty, downPhase) + (i - 1) * spacing;
        c.rings[i].visible = c.phase < 0.5 && y <= 2.12 && y >= ty;
        c.rings[i].position.set(-0.45, y, 0);
        c.rings[i].scale.setScalar(0.8 + downPhase * 0.75);
      }
      c.echoRing.visible = rp>=1e-4 && c.phase>=.5;
      if (c.echoRing.visible) {
        const up = (c.phase - 0.5) * 2;
        c.echoRing.position.set(-0.45, lerp(ty,2.12,up), 0);
        c.echoRing.scale.setScalar(1.3 - up * 0.45);
        c.echoMat.opacity = .16+.84*rp;
      }
      // A-mode indicates the returning pressure after two-way attenuation.
      const spW=1.12*echoAmpPct/100;
      c.echoSpike.visible=rp>=1e-4;
      c.echoSpike.scale.x = spW;
      c.echoSpike.position.set(1.32+spW*.5,1.98-.1*dCm,.08);
      c.hud.show(`ULTRASON · f = ${fmt(fMHz, 1)} MHz`, `Yankı R = %${fmt(reflPct, 1)} · t = ${fmt(tofUs, 1)} µs`, `Derinlik = ${fmt(dCm, 1)} cm · Z₂ = ${fmt(z2, 1)} MRayl`, '#14b8a6');
    });
  }

  return null;
}
