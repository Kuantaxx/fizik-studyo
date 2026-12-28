import {fabrication} from './studio_fabrication.js';
import { monochordBody, brickSection } from './apparatus_detail.js';
import { airframe } from './transport_models.js';
import { solveScaledVectors, solveWallThermal } from '../sims/grade9/enrichment_tymm.js';
import { solveLighting } from '../sims/grade10/enrichment_tymm_extra.js';
import { solveGlider, GLIDE_SECONDS, ROUTE_SECONDS } from '../sims/grade9/enrichment_tymm_extra.js';
import { solveWheatstone, solveTempResistance, solveString } from '../sims/grade10/enrichment_tymm.js';
/**
 * Bespoke 3D Apparatus Rigs — Enrichment (*-zengin) TYMM Experiments (Grades 9–10, 14 Rigs)
 */
import { heatPumpState, solveDropFrame, observationTime, solveMultiMotion } from './math.js';
import {
  clamp, lerp, deg2rad, pbrMat, customMat, makeCordMat, addBench,
  orientCylinderSegment, makeHelixSpring, makeWheel3D, addBeakerWithFluid,
  addContactAO, addDialGauge, addCalibratedMass, addLabPowerSupply,
  addJumperCable, addInstrumentDisplay, makeStandardCar3D,
  makeRigCanvasTex, addFramedBoard3D, addCoolingFinStack3D,
  addCollarMount3D, addTrussTower3D, addGlowingRing3D
} from './rigs3d_helpers.js';

function getRoot(vp) {
  return vp.simRoot || vp.scene;
}

function setCam(vp, x, y, z, tx = 0, ty = 1.05, tz = 0) {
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
    emissiveIntensity: 0.28,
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

function makeSeg(vp, parent, colorHex, r = 0.022, opacity = 0.9) {
  const THREE = vp.THREE;
  const mat = customMat(vp, { color: colorHex, emissive: colorHex, emissiveIntensity: 0.4, transparent: opacity < 1, opacity });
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

function makeHud(vp, parent, pos, w = 2.6, h = 0.68) {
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

function addRiserA(vp, root, x, yBot, yTop, z, r = 0.048) {
  const h = yTop - yBot;
  if (h <= 0.02) return;
  const col = new vp.THREE.Mesh(vp.track(new vp.THREE.CylinderGeometry(r, r * 1.12, h, 14)), pbrMat(vp, 'steel'));
  col.position.set(x, yBot + h * 0.5, z);
  col.castShadow = true;
  root.add(col);
  addCollarMount3D(vp, root, r * 2.4, 0.05, x, yBot, z, pbrMat(vp, 'castIron'), 4);
}

function decorateEnrichARig3D(vp, root, code) {
  const THREE = vp?.THREE;
  if (!THREE || !root) return;
  const brass = pbrMat(vp, 'brass');
  const steel = pbrMat(vp, 'steel');
  const darkSteel = pbrMat(vp, 'darkSteel');
  const castIron = pbrMat(vp, 'castIron');

  if (code === 'FİZ.9.2.4-zengin') {
    const tex = makeRigCanvasTex(vp, 512, 512, (g, w, h) => {
      const c = w * 0.5;
      const bg = g.createRadialGradient(c, c, 20, c, c, c);
      bg.addColorStop(0, '#13263d'); bg.addColorStop(1, '#0a1220');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(56,189,248,0.22)'; g.lineWidth = 1.6;
      for (const r of [60, 120, 180, 232]) { g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke(); }
      for (let a = 0; a < 360; a += 15) {
        const rd = (a * Math.PI) / 180;
        const maj = a % 30 === 0;
        g.strokeStyle = maj ? 'rgba(251,191,36,0.58)' : 'rgba(148,163,184,0.25)';
        g.beginPath();
        g.moveTo(c + Math.cos(rd) * (maj ? 196 : 216), c - Math.sin(rd) * (maj ? 196 : 216));
        g.lineTo(c + Math.cos(rd) * 238, c - Math.sin(rd) * 238);
        g.stroke();
        if (maj) {
          g.fillStyle = '#fde68a'; g.font = 'bold 17px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(`${a}°`, c + Math.cos(rd) * 172, c - Math.sin(rd) * 172);
        }
      }
    });
    if (tex) {
      const plate = new THREE.Mesh(vp.track(new THREE.CircleGeometry(1.89, 48)), customMat(vp, { map: tex, roughness: 0.48 }));
      plate.rotation.x = -Math.PI / 2;
      plate.position.y = 0.144;
      root.add(plate);
    }
    addGlowingRing3D(vp, root, 0.22, 0.015, 0xf59e0b, 0.55, 0, 0.16, 0);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * 0.25 + (i * Math.PI) * 0.5;
      addCollarMount3D(vp, root, 0.13, 0.06, Math.cos(a) * 1.98, 0, Math.sin(a) * 1.98, brass, 4);
    }
    return;
  }

  if (code === 'FİZ.9.2.6-zengin') {
    const tex = makeRigCanvasTex(vp, 512, 512, (g, w, h) => {
      const c = w * 0.5;
      const bg = g.createRadialGradient(c, c, 12, c, c, c);
      bg.addColorStop(0, '#0f2c3f'); bg.addColorStop(1, '#091522');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(56,189,248,0.24)'; g.lineWidth = 1.6;
      for (const r of [64, 128, 192, 236]) { g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke(); }
      g.beginPath(); g.moveTo(c, 16); g.lineTo(c, h - 16); g.moveTo(16, c); g.lineTo(w - 16, c); g.stroke();
      const cards = [['K', c, 44, '#ef4444'], ['G', c, h - 44, '#94a3b8'], ['D', w - 44, c, '#38bdf8'], ['B', 44, c, '#38bdf8']];
      g.font = '800 32px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const [lbl, lx, ly, col] of cards) { g.fillStyle = col; g.fillText(lbl, lx, ly); }
    });
    if (tex) {
      const disc = new THREE.Mesh(vp.track(new THREE.CircleGeometry(1.85, 48)), customMat(vp, { map: tex, roughness: 0.48 }));
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(-0.2, 0.124, 0.1);
      root.add(disc);
    }
    addGlowingRing3D(vp, root, 1.92, 0.018, 0x38bdf8, 0.42, -0.2, 0.14, 0.1);
    const consoleBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.68, 0.14, 1.68)), castIron);
    consoleBase.position.set(2.25, 0.07, 0.15);
    root.add(consoleBase);
    addRiserA(vp, root, 2.25, 0.14, 0.70, -0.35, 0.045);
    addRiserA(vp, root, 2.25, 0.14, 0.70, 0.65, 0.045);
    return;
  }

  if (code === 'FİZ.9.3.7-zengin') {
    const rwyTex = makeRigCanvasTex(vp, 512, 128, (g, w, h) => {
      g.fillStyle = '#1e293b'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f8fafc';
      for (let i = 0; i < 4; i++) { g.fillRect(14, 14 + i * 28, 36, 14); g.fillRect(w - 50, 14 + i * 28, 36, 14); }
      for (let x = 80; x < w - 80; x += 48) g.fillRect(x, h * 0.5 - 4, 28, 8);
    });
    if (rwyTex) {
      const rwy = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(6.04, 1.28)), customMat(vp, { map: rwyTex, roughness: 0.85 }));
      rwy.rotation.x = -Math.PI / 2;
      rwy.position.y = 0.064;
      root.add(rwy);
    }
    for (let i = -2; i <= 2; i++) for (const sz of [-0.64, 0.64]) {
      const lamp = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.032, 8, 8)), customMat(vp, { color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9 }));
      lamp.position.set(i * 1.32, 0.08, sz);
      root.add(lamp);
    }
    const aeroTex = makeRigCanvasTex(vp, 512, 224, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#091b33'); sky.addColorStop(1, '#133252');
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(226,232,240,0.16)';
      for (let y = 36; y < h; y += 38) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.fillStyle = '#38bdf8'; g.beginPath();
      g.moveTo(155, 132); g.quadraticCurveTo(235, 76, 365, 126); g.quadraticCurveTo(245, 140, 155, 132); g.fill();
      g.textAlign = 'center'; g.fillStyle = '#e0f2fe'; g.font = '700 22px monospace';
      g.fillText('Süzülme menzili', w * 0.5, 36);
    });
    addFramedBoard3D(vp, root, 4.5, 1.98, 0.05, aeroTex, 0.28, 1.24, -1.08, 0, 0, 0x38bdf8);
    addTrussTower3D(vp, root, 2.74, 0.06, -0.50, 0.14, 1.05, steel, 4);
    const sock = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.065, 0.28, 10)), customMat(vp, { color: 0xf97316, roughness: 0.55 }));
    sock.rotation.z = -Math.PI * 0.42;
    sock.position.set(2.92, 1.08, -0.50);
    root.add(sock);
    return;
  }

  if (code === 'FİZ.9.4.2-zengin') {
    const specs = [
      [-0.82, '°C', '-40', '0', '100', '#ef4444'],
      [0.0, 'K', '233', '273', '373', '#f59e0b'],
      [0.82, '°X', 'D', 'Özel', 'K', '#10b981']
    ];
    for (const [tx, unit, lo, mid, hi, hex] of specs) {
      const tTex = makeRigCanvasTex(vp, 128, 512, (g, w, h) => {
        g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h);
        g.fillStyle = hex; g.fillRect(0, 0, w, 46);
        g.fillStyle = hex === '#f59e0b' ? '#0f172a' : '#ffffff'; g.font = '800 30px monospace'; g.textAlign = 'center'; g.fillText(unit, w * 0.5, 33);
        g.fillStyle = '#1e293b';
        for (let i = 0; i <= 20; i++) {
          const y = h - 42 - (i / 20) * (h - 110);
          const maj = i % 5 === 0;
          g.fillRect(10, y - 1, maj ? 26 : 14, maj ? 3 : 1.5);
          g.fillRect(w - (maj ? 36 : 24), y - 1, maj ? 26 : 14, maj ? 3 : 1.5);
        }
        g.font = '700 18px monospace'; g.fillText(lo, w * 0.5, h - 18); g.fillText(mid, w * 0.5, h * 0.58); g.fillText(hi, w * 0.5, 92);
      });
      if (tTex) {
        const fp = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.43, 2.18)), customMat(vp, { map: tTex, roughness: 0.38 }));
        fp.position.set(tx, 1.72, -0.046);
        root.add(fp);
      }
    }
    addRiserA(vp, root, -1.48, 0, 2.86, -0.10, 0.044);
    addRiserA(vp, root, 1.48, 0, 2.86, -0.10, 0.044);
    const cross = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.16, 0.09, 0.18)), darkSteel);
    cross.position.set(0, 2.86, -0.10);
    root.add(cross);
    addGlowingRing3D(vp, root, 1.44, 0.022, 0xf97316, 0.45, 0, 0.04, 0);
    addCollarMount3D(vp, root, 0.14, 0.05, -1.62, 0.01, 0.52, brass, 4);
    addCollarMount3D(vp, root, 0.14, 0.05, 1.62, 0.01, 0.52, brass, 4);
    addDialGauge(vp, root, -2.25, 0.48, 0.18, 0.28, 0.32);
    return;
  }

  if (code === 'FİZ.9.4.5-zengin') {
    addCoolingFinStack3D(vp, root, 11, 0.025, 0.14, 0.84, 0.11, -2.05, 1.62, -0.15, steel);
    addCoolingFinStack3D(vp, root, 11, 0.025, 0.14, 0.84, 0.11, 2.05, 1.62, -0.15, brass);
    for (const r of [0.50, 0.34, 0.18]) {
      const gRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(r, 0.015, 8, 28)), darkSteel);
      gRing.position.set(-2.05, 0.84, 0.365);
      root.add(gRing);
    }
    const louverTex = makeRigCanvasTex(vp, 256, 256, (g, w, h) => {
      g.fillStyle = '#334155'; g.fillRect(0, 0, w, h);
      for (let y = 30; y < h - 30; y += 22) {
        g.fillStyle = '#0f172a'; g.fillRect(24, y, w - 48, 10);
        g.fillStyle = 'rgba(249,115,22,0.52)'; g.fillRect(28, y + 3, w - 56, 4);
      }
      g.fillStyle = '#fed7aa'; g.font = '700 20px system-ui'; g.textAlign = 'center'; g.fillText('İÇ ÜNİTE', w * 0.5, 22);
    });
    if (louverTex) {
      const fac = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(1.22, 1.38)), customMat(vp, { map: louverTex, roughness: 0.45 }));
      fac.position.set(2.05, 0.80, 0.316);
      root.add(fac);
    }
    addRiserA(vp, root, 0.68, 0, 0.92, 0.58, 0.036);
    const hpTex = makeRigCanvasTex(vp, 384, 192, (g, w, h) => {
      g.fillStyle = '#0b1929'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#22c55e'; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20);
      g.textAlign = 'center'; g.fillStyle = '#86efac'; g.font = '700 26px monospace';
      g.fillText('Isı pompası', w * 0.5, 82);
      g.fillStyle = '#cbd5e1'; g.font = '600 19px system-ui';
      g.fillText('Bimetal Röle · Isı Pompası', w * 0.5, 134);
    });
    addFramedBoard3D(vp, root, 2.28, 1.14, 0.05, hpTex, 0, 1.12, -0.88, 0, 0, 0x22c55e);
    return;
  }

  if (code === 'FİZ.9.4.6-zengin') {
    addContactAO(vp, root, 0, 0.004, 0, 5.1, 2.0);
    const plinth = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.88, 0.08, 1.88)), castIron);
    plinth.position.set(0, 0.02, 0);
    const topRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.82, 0.08, 0.24)), darkSteel);
    topRail.position.set(0, 2.11, -0.78);
    root.add(plinth, topRail);
    addCoolingFinStack3D(vp, root, 7, 0.024, 1.88, 0.14, 0.055, -2.52, 1.03, 0, pbrMat(vp, 'copper'));
    addCoolingFinStack3D(vp, root, 7, 0.024, 1.88, 0.14, 0.055, 2.52, 1.03, 0, steel);
    const scaleTex = makeRigCanvasTex(vp, 512, 64, (g, w, h) => {
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fde68a'; g.font = 'bold 20px monospace'; g.textAlign = 'center';
      g.fillText('İÇ ORTAM  |  DUVAR KESİTİ  |  DIŞ ORTAM', w * 0.5, 40);
    });
    if (scaleTex) {
      const lbl = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(4.62, 0.22)), customMat(vp, { map: scaleTex, roughness: 0.45 }));
      lbl.rotation.x = -Math.PI / 2;
      lbl.position.set(0, 0.064, 0.85);
      root.add(lbl);
    }
    addCollarMount3D(vp, root, 0.11, 0.04, -2.28, 2.05, 0.65, brass, 4);
    addCollarMount3D(vp, root, 0.11, 0.04, 2.28, 2.05, 0.65, brass, 4);
    addCollarMount3D(vp, root, 0.11, 0.04, -2.28, 2.05, -0.65, brass, 4);
    addCollarMount3D(vp, root, 0.11, 0.04, 2.28, 2.05, -0.65, brass, 4);
    return;
  }

  if (code === 'FİZ.10.1.3-zengin') {
    const hwTex = makeRigCanvasTex(vp, 512, 192, (g, w, h) => {
      g.fillStyle = '#1c2432'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) {
        g.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
        g.fillRect(14 + c * 12, r * (h / 6), 12, h / 6);
      }
      g.fillStyle = '#f8fafc'; g.fillRect(0, 8, w, 4); g.fillRect(0, h - 12, w, 4);
      g.fillStyle = '#38bdf8'; g.font = '800 26px monospace'; g.fillText('A', 46, 56);
      g.fillStyle = '#fb923c'; g.fillText('B', 46, h - 36);
    });
    if (hwTex) {
      const deck = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(6.14, 1.88)), customMat(vp, { map: hwTex, roughness: 0.82 }));
      deck.rotation.x = -Math.PI / 2;
      deck.position.y = 0.083;
      root.add(deck);
    }
    const kTex = makeRigCanvasTex(vp, 256, 32, (g, w, h) => {
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc'; g.fillRect(i * 32, 0, 32, h); }
    }, { repeatX: 6 });
    for (const kz of [-0.99, 0.99]) {
      const kb = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.2, 0.05, 0.08)), customMat(vp, kTex ? { map: kTex, roughness: 0.55 } : { color: 0xdc2626 }));
      kb.position.set(0, 0.09, kz);
      root.add(kb);
    }
    addRiserA(vp, root, -2.75, 0.08, 1.44, -1.04, 0.044);
    addRiserA(vp, root, -2.75, 0.08, 1.44, 1.04, 0.044);
    const arch = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 0.14, 2.24)), darkSteel);
    arch.position.set(-2.75, 1.46, 0);
    root.add(arch);
    for (const [lz, hex] of [[-0.45, 0xef4444], [0, 0xf59e0b], [0.45, 0x22c55e]]) {
      const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.05, 10, 8)), customMat(vp, { color: hex, emissive: hex, emissiveIntensity: 1.1 }));
      led.position.set(-2.65, 1.46, lz);
      root.add(led);
    }
    return;
  }

  if (code === 'FİZ.10.2.5-zengin') {
    const fTex = makeRigCanvasTex(vp, 384, 256, (g, w, h) => {
      g.fillStyle = '#334155'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(203,213,225,0.18)'; g.lineWidth = 2;
      for (let x = 0; x <= w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y <= h; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    });
    if (fTex) {
      const fl = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(3.74, 2.12)), customMat(vp, { map: fTex, roughness: 0.65 }));
      fl.rotation.x = -Math.PI / 2;
      fl.position.set(-0.6, 0.124, 0);
      root.add(fl);
    }
    const wTex = makeRigCanvasTex(vp, 448, 224, (g, w, h) => {
      g.fillStyle = '#1e293b'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#0b3b2c'; g.fillRect(92, 34, 264, 130);
      g.strokeStyle = '#cbd5e1'; g.lineWidth = 5; g.strokeRect(92, 34, 264, 130);
      g.fillStyle = '#d1fae5'; g.font = '700 22px monospace'; g.textAlign = 'center';
      g.fillText('Enerji (kWh)', w * 0.5, 94);
      g.font = '600 18px system-ui'; g.fillText('Akıllı Aydınlatma Sınıfı', w * 0.5, 132);
    });
    if (wTex) {
      const bw = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(3.66, 1.78)), customMat(vp, { map: wTex, roughness: 0.72 }));
      bw.position.set(-0.6, 1.06, -0.974);
      bw.userData.backingPanel = true;
      root.add(bw);
    }
    addRiserA(vp, root, -2.44, 0.12, 1.98, 1.02, 0.036);
    addRiserA(vp, root, 1.24, 0.12, 1.98, 1.02, 0.036);
    const {box,pipe,cyl}=fabrication(vp);
    const oak=pbrMat(vp,'walnut'), graphite=0x334852;
    for(const x of [-1.42,.22])for(const z of [-.28,.42]){
      box(root,oak,x,.48,z,.86,.05,.42);
      box(root,graphite,x,.441,z,.756,.032,.374);
      box(root,graphite,x,.37,z-.161,.713,.147,.027);
      for(const d of [-1,1]){
        const dx=x+d*.348;
        pipe(root,graphite,.018,[dx,.444,z-.147],[dx,.187,z-.158],[dx,.149,z-.112],[dx,.149,z+.108],[dx,.187,z+.149],[dx,.444,z+.151]);
        for(const s of [-1,1])cyl(root,0x1d2425,dx,.135,z+s*.081,.026,.031);
        const seat=x+d*.202;
        box(root,0x316571,seat,.311,z+.264,.309,.028,.214);
        box(root,0x356d77,seat,.479,z+.369,.321,.14,.028).rotation.x=.126;
        for(const s of [-1,1]){
          const leg=seat+.126*s;
          pipe(root,darkSteel,.013,[leg,.12,z+.159],[leg,.281,z+.19],[leg,.292,z+.337],[leg,.12,z+.369]);
          pipe(root,darkSteel,.013,[leg,.287,z+.331],[leg,.405,z+.35],[leg,.52,z+.366]);
        }
      }
    }
    addCollarMount3D(vp, root, 0.50, 0.045, 2.15, 0, 0, castIron, 6);
    return;
  }

  if (code === 'FİZ.10.3.3-zengin') {
    addCollarMount3D(vp, root, 0.14, 0.055, -2.05, 0, 0.25, brass, 4);
    addCollarMount3D(vp, root, 0.14, 0.055, 0.75, 0, 0.25, brass, 4);
    addRiserA(vp, root, 2.02, 0, 0.65, 0, 0.048);
    addCoolingFinStack3D(vp, root, 12, 0.026, 0.16, 0.18, 0.21, -0.65, 0.12, -1.10, steel);
    const ccTex = makeRigCanvasTex(vp, 512, 160, (g, w, h) => {
      g.fillStyle = '#0c1626'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e2e8f0'; g.font = '700 20px system-ui'; g.textAlign = 'center';
      g.fillText('IEC DİRENÇ RENK KODLARI (0 – 9)', w * 0.5, 30);
      const cols = ['#1c1917', '#78350f', '#dc2626', '#ea580c', '#eab308', '#16a34a', '#2563eb', '#7c3aed', '#64748b', '#f8fafc'];
      cols.forEach((c, i) => {
        const bx = 22 + i * 47;
        g.fillStyle = c; g.fillRect(bx, 48, 38, 72);
        g.strokeStyle = '#cbd5e1'; g.strokeRect(bx, 48, 38, 72);
        g.fillStyle = i >= 8 || i === 4 ? '#0f172a' : '#ffffff';
        g.font = '800 22px monospace'; g.fillText(String(i), bx + 19, 92);
      });
    });
    addFramedBoard3D(vp, root, 2.75, 0.92, 0.05, ccTex, -0.65, 1.98, -1.12, 0, 0, 0xf59e0b);
    return;
  }

  if (code === 'FİZ.10.3.4-zengin') {
    const pcbTex = makeRigCanvasTex(vp, 512, 288, (g, w, h) => {
      g.fillStyle = '#092420'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(45,212,191,0.14)';
      for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y < h; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = '#f59e0b'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(112, 144); g.lineTo(256, 36); g.lineTo(400, 144); g.lineTo(256, 252); g.closePath(); g.stroke();
      g.fillStyle = '#fef3c7'; g.font = '700 20px monospace'; g.textAlign = 'center';
      g.fillText('R₁', 162, 76); g.fillText('R₂', 350, 76); g.fillText('R₃', 162, 224); g.fillText('Rₓ', 350, 224);
      g.fillStyle = '#5eead4'; g.font = '700 17px monospace'; g.fillText('Dengeyi araştır', 256, 276);
    });
    if (pcbTex) {
      const top = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(4.48, 2.44)), customMat(vp, { map: pcbTex, roughness: 0.44, metalness: 0.14 }));
      top.rotation.x = -Math.PI / 2;
      top.position.set(0.35, 0.144, 0);
      root.add(top);
    }
    for (const sx of [-1.82, 2.52]) for (const sz of [-1.14, 1.14]) {
      addCollarMount3D(vp, root, 0.09, 0.055, sx, 0.14, sz, brass, 4);
    }
    addRiserA(vp, root, 0.35, 0.14, 0.41, 0, 0.045);
    addGlowingRing3D(vp, root, 0.24, 0.016, 0x22c55e, 0.5, 0.35, 0.155, 0);
    return;
  }

  if (code === 'FİZ.10.3.5-zengin') {
    const tray = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.18, 0.08, 1.18)), castIron);
    tray.position.set(-1.35, 0.04, 0);
    const guideRod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.025, 2.02, 12)), steel);
    guideRod.rotation.z = Math.PI / 2;
    guideRod.position.set(1.475, 0.88, 0.22);
    root.add(tray, guideRod);
    addRiserA(vp, root, 0.52, 0, 0.90, 0.22, 0.04);
    addRiserA(vp, root, 2.43, 0, 0.90, 0.22, 0.04);
    addRiserA(vp, root, -0.1, 0, 1.16, -0.65, 0.04);
    addRiserA(vp, root, 0.72, 0, 1.16, -0.65, 0.04);
    addRiserA(vp, root, 1.48, 0, 1.12, -0.35, 0.045);
    const tagTex = makeRigCanvasTex(vp, 256, 96, (g, w, h) => {
      g.fillStyle = '#0c1a24'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#10b981'; g.fillRect(0, 0, w, 10);
      g.fillStyle = '#ecfdf5'; g.font = '700 28px monospace'; g.textAlign = 'center';
      g.fillText('Uç gerilimi', w * 0.5, 62);
    });
    addFramedBoard3D(vp, root, 1.48, 0.42, 0.03, tagTex, -1.35, 0.20, 0.72, -0.52, 0, 0x10b981);
    return;
  }

  if (code === 'FİZ.10.4.1-zengin') {
    for (const lx of [-2.25, 0, 2.25]) {
      addCollarMount3D(vp, root, 0.17, 0.06, lx, 0, -0.15, castIron, 6);
      const fin = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.068, 12, 10)), brass);
      fin.position.set(lx, 2.98, 0);
      root.add(fin);
    }
    const pTex = makeRigCanvasTex(vp, 256, 256, (g, w, h) => {
      g.fillStyle = '#0b1628'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(245,158,11,0.34)'; g.lineWidth = 2;
      for (const r of [70, 130, 190]) { g.beginPath(); g.arc(w * 0.5, 16, r, 0.28 * Math.PI, 0.72 * Math.PI); g.stroke(); }
      g.fillStyle = '#fde68a'; g.font = '700 22px monospace'; g.textAlign = 'center';
      g.fillText('Basit sarkaç', w * 0.5, h - 22);
    });
    const sTex = makeRigCanvasTex(vp, 256, 256, (g, w, h) => {
      g.fillStyle = '#0b1628'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(56,189,248,0.22)';
      for (let y = 24; y < h - 40; y += 22) { g.beginPath(); g.moveTo(22, y); g.lineTo(w - 22, y); g.stroke(); }
      g.fillStyle = '#7dd3fc'; g.font = '700 22px monospace'; g.textAlign = 'center';
      g.fillText('Yaylı sistem', w * 0.5, h - 22);
    });
    addFramedBoard3D(vp, root, 1.88, 1.98, 0.045, pTex, -1.12, 1.56, -0.56, 0, 0, 0xf59e0b);
    addFramedBoard3D(vp, root, 1.88, 1.98, 0.045, sTex, 1.12, 1.56, -0.56, 0, 0, 0x38bdf8);
    return;
  }

  if (code === 'FİZ.10.4.6-zengin') {
    addContactAO(vp, root, -0.35, 0.004, 0, 5.4, 1.55);
    const ros = makeRigCanvasTex(vp, 256, 256, (g, w, h) => {
      const c = w * 0.5;
      g.clearRect(0, 0, w, h);
      g.strokeStyle = '#d6b05c'; g.lineWidth = 10;
      g.beginPath(); g.arc(c, c, 108, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#fef3c7'; g.lineWidth = 4; g.setLineDash([8, 6]);
      g.beginPath(); g.arc(c, c, 94, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      g.strokeStyle = '#b45309'; g.lineWidth = 5;
      g.beginPath(); g.arc(c, c, 82, 0, Math.PI * 2); g.stroke();
    });
    if (ros) {
      const rm = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.98, 0.98)), customMat(vp, { map: ros, transparent: true, roughness: 0.4 }));
      rm.rotation.x = -Math.PI / 2;
      rm.position.set(-0.35, 0.566, 0);
      root.add(rm);
    }
    const ruleTex = makeRigCanvasTex(vp, 512, 48, (g, w, h) => {
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fde68a';
      for (let i = 0; i <= 20; i++) {
        const x = 10 + (i / 20) * (w - 20);
        const maj = i % 5 === 0;
        g.fillRect(x, 0, maj ? 2.5 : 1.2, maj ? 24 : 14);
        if (maj) { g.font = 'bold 14px monospace'; g.textAlign = 'center'; g.fillText(`${i * 5}`, x, 40); }
      }
    });
    if (ruleTex) {
      const rs = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(4.45, 0.16)), customMat(vp, { map: ruleTex, roughness: 0.42 }));
      rs.rotation.x = -Math.PI / 2;
      rs.position.set(-0.35, 0.567, 0.46);
      root.add(rs);
    }
    for (const pz of [-0.36, -0.12, 0.12, 0.36]) {
      const peg = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.032, 0.036, 0.24, 12)), brass);
      peg.position.set(-2.76, 0.68, pz);
      const key = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.06, 0.025)), steel);
      key.position.set(-2.76, 0.80, pz);
      root.add(peg, key);
    }
    const clevis = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.36, 0.12, 0.22)), steel);
    clevis.position.set(2.28, 0.68, 0);
    root.add(clevis);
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

const RESISTOR_HEX = [0x1c1917, 0x78350f, 0xdc2626, 0xea580c, 0xeab308, 0x16a34a, 0x2563eb, 0x7c3aed, 0x64748b, 0xf8fafc];

export function createTymmEnrichmentRig3DA(sim) {
  const code = sim?.code;
  const makeRig = (setupFn, updateFn) => makeBaseRig((vp, st) => {
    const ctx = setupFn(vp, st);
    decorateEnrichARig3D(vp, getRoot(vp), code);
    return ctx;
  }, updateFn);

  /* 1. FİZ.9.2.4-zengin — Ölçekli Vektörlerin Bileşkesi (k₁A + k₂B + k₃C) */
  if (code === 'FİZ.9.2.4-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.0, 3.8, 0);
      addContactAO(vp, root, 0, 0.004, 0, 4.1, 4.1);
      const disc = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.92, 1.98, 0.14, 48)), customMat(vp, { color: 0x0f172a, roughness: 0.62, metalness: 0.25 }));
      disc.position.y = 0.07;
      const rim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.92, 0.045, 12, 48)), pbrMat(vp, 'brass'));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.14;
      const hub = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 18)), pbrMat(vp, 'brass'));
      hub.position.y = 0.16;
      root.add(disc, rim, hub);
      for (let a = 0; a < 360; a += 30) {
        const r = deg2rad(a);
        const tk = new THREE.Mesh(vp.track(new THREE.BoxGeometry(a % 90 === 0 ? 0.18 : 0.10, 0.02, 0.025)), pbrMat(vp, 'steel'));
        tk.position.set(Math.cos(r) * 1.76, 0.15, -Math.sin(r) * 1.76);
        tk.rotation.y = r;
        root.add(tk);
      }
      const vA = makeArrow(vp, root, 0x38bdf8, 0.036, 0.088);
      const vB = makeArrow(vp, root, 0x10b981, 0.036, 0.088);
      const vC = makeArrow(vp, root, 0xa78bfa, 0.036, 0.088);
      const vR = makeArrow(vp, root, 0xf59e0b, 0.048, 0.115);
      const hud = makeHud(vp, root, [0, 1.85, -1.65], 2.65, 0.68);
      setCam(vp, 0, 3.65, 4.15, 0, 0.2, 0);
      return { vA, vB, vC, vR, hud };
    }, (vp, c, st) => {
      const { k1, k2, k3 } = st;
      const v = solveScaledVectors(k1, st.angA, k2, st.angB, k3, st.angC);
      // Apply one scale to all four arrows so addition and cancellation survive resizing.
      const scale = 1.82 / Math.max(8, Math.hypot(v.ax, v.ay), Math.hypot(v.ax + v.bx, v.ay + v.by), v.rMag);
      const p1x = v.ax * scale, p1z = -v.ay * scale;
      const p2x = (v.ax + v.bx) * scale, p2z = -(v.ay + v.by) * scale;
      const rx = v.rx * scale, rz = -v.ry * scale;
      setArrow(vp.THREE, c.vA, 0, 0.24, 0, p1x, 0.24, p1z);
      setArrow(vp.THREE, c.vB, p1x, 0.28, p1z, p2x, 0.28, p2z);
      setArrow(vp.THREE, c.vC, p2x, 0.32, p2z, rx, 0.32, rz);
      setArrow(vp.THREE, c.vR, 0, 0.40, 0, rx, 0.40, rz);
      const direction = v.rMag > 0.01 ? `${fmt(v.rDeg, 1)}°` : '—';
      c.hud.show('POLAR KUVVET MASASI', `|R| = ${fmt(v.rMag, 2)} br · θ = ${direction}`, `k₁=${fmt(k1, 2)}  k₂=${fmt(k2, 2)}  k₃=${fmt(k3, 2)}`, '#f59e0b');
    });
  }

  /* 2. FİZ.9.2.6-zengin — Sürat Göstergesinden Hız Göstergesine */
  if (code === 'FİZ.9.2.6-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.2, 3.6, 0);
      const map = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(1.88, 1.94, 0.12, 44)), customMat(vp, { color: 0x132230, roughness: 0.72 }));
      map.position.set(-0.2, 0.06, 0.1);
      const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.88, 0.04, 10, 44)), customMat(vp, { color: 0x38bdf8, roughness: 0.35 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.2, 0.13, 0.1);
      const north = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.11, 0.26, 4)), customMat(vp, { color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35 }));
      north.rotation.x = -Math.PI / 2;
      north.position.set(-0.2, 0.18, -1.78);
      root.add(map, ring, north);
      const leg1 = makeSeg(vp, root, 0x38bdf8, 0.009, 0.92);
      const leg2 = makeSeg(vp, root, 0x10b981, 0.009, 0.92);
      const dispArr = makeArrow(vp, root, 0xf59e0b, 0.042, 0.10);
      const car = makeStandardCar3D(vp, 0xef4444, { length: 0.56, forward: '+x', contactAO: false });
      root.add(car.group);
      const speedo = addDialGauge(vp, root, 2.25, 1.15, -0.35, 0.42, -0.32);
      const compass = addDialGauge(vp, root, 2.25, 1.15, 0.65, 0.42, -0.32);
      const hud = makeHud(vp, root, [-0.2, 1.95, -1.65], 2.65, 0.68);
      setCam(vp, 0.35, 3.35, 4.45, 0.1, 0.35, 0);
      return { leg1, leg2, dispArr, car, speedo, compass, hud, phase: 0 };
    }, (vp, c, st, dt) => {
      const spd = clamp(st.speed ?? 90, 20, 180);
      const hdg = clamp(st.heading ?? 35, 0, 360);
      const turn = clamp(st.turnAngle ?? 90, -180, 180);
      const min = clamp(st.tripMin ?? 20, 10, 60);
      c.phase = clamp((st.t || 0) / ROUTE_SECONDS, 0, 1);
      const distKm = spd * (min / 60);
      const segU = clamp(0.42 + distKm * 0.0045, 0.42, 0.92);
      const a1 = deg2rad(90 - hdg);
      const a2 = deg2rad(90 - (hdg + turn));
      const mx = Math.cos(a1) * segU, mz = -Math.sin(a1) * segU;
      const ex = mx + Math.cos(a2) * segU, ez = mz - Math.sin(a2) * segU;
      const ox = -0.2 - mx * 0.5, oz = 0.1 - mz * 0.5;
      setSeg(vp.THREE, c.leg1, ox, 0.121, oz, ox + mx, 0.121, oz + mz);
      setSeg(vp.THREE, c.leg2, ox + mx, 0.121, oz + mz, ox + ex, 0.121, oz + ez);
      setArrow(vp.THREE, c.dispArr, ox, 0.28, oz, ox + ex, 0.28, oz + ez);
      const firstHalf = c.phase < 0.5;
      const u = firstHalf ? c.phase * 2 : (c.phase - 0.5) * 2;
      c.car.group.position.set(firstHalf ? lerp(ox, ox + mx, u) : lerp(ox + mx, ox + ex, u), 0.12, firstHalf ? lerp(oz, oz + mz, u) : lerp(oz + mz, oz + ez, u));
      c.car.group.rotation.y = firstHalf ? a1 : a2;
      setNeedle(c.speedo, (spd - 20) / 160);
      setNeedle(c.compass, ((firstHalf ? hdg : hdg + turn + 360) % 360) / 360);
      const dxKm = distKm * Math.cos(deg2rad(turn * 0.5));
      const vOrt = Math.abs(dxKm) / (min / 60);
      c.hud.show('SÜRAT VE ORTALAMA HIZ', `Sürat: ${fmt(spd, 0)} km/h · |v_ort|: ${fmt(vOrt, 1)} km/h`, `Yol: ${fmt(distKm, 1)} km · |Δr|: ${fmt(Math.abs(dxKm), 1)} km`, '#f59e0b');
    });
  }

  /* 3. FİZ.9.3.7-zengin — Motorsuz Model Uçak (Planör) */
  if (code === 'FİZ.9.3.7-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.8, 2.8, 0);
      const runway = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.1, 0.06, 1.35)), customMat(vp, { color: 0x1e293b, roughness: 0.88 }));
      runway.position.y = 0.03;
      const hill = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.82, 1, 1.25)), customMat(vp, { color: 0x334155, roughness: 0.82 }));
      hill.position.set(-2.6, 0.5, 0);
      const beacon = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.20, 0.08, 18)), customMat(vp, { color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.7 }));
      beacon.position.y = 0.09;
      const pathLine = makeSeg(vp, root, 0x38bdf8, 0.018, 0.58);
      root.add(runway, hill, beacon);
      const glider = new THREE.Group();
      const wing = airframe(vp,glider);
      root.add(glider);
      const liftA = makeArrow(vp, root, 0x10b981, 0.026, 0.068);
      const dragA = makeArrow(vp, root, 0xef4444, 0.026, 0.068);
      const hud = makeHud(vp, root, [0.2, 2.95, -0.45], 2.65, 0.68);
      setCam(vp, 0.15, 2.15, 5.75, 0, 1.1, 0);
      return { hill, beacon, pathLine, glider, wing, liftA, dragA, hud, phase: 0 };
    }, (vp, c, st, dt) => {
      const h = clamp(st.height ?? 12, 2, 30);
      const aoa = clamp(st.aoa ?? 6, 0, 14);
      const ar = clamp(st.aspectRatio ?? 10, 4, 16);
      const cd0 = clamp(st.cd0 ?? 0.025, 0.015, 0.06);
      c.phase = clamp((st.t || 0) / GLIDE_SECONDS, 0, 1);
      const { cl, cd, ld, rangeM } = solveGlider(h, aoa, ar, cd0);
      const y0 = 0.25 + (h / 30) * 2.15;
      c.hill.scale.y = y0;
      c.hill.position.y = y0 * 0.5;
      const x0 = -2.25;
      const x1 = clamp(x0 + (rangeM / 550) * 5.05, -1.6, 2.85);
      c.beacon.position.x = x1;
      setSeg(vp.THREE, c.pathLine, x0, y0, 0, x1, 0.12, 0);
      const gx = lerp(x0, x1, c.phase);
      const gy = lerp(y0, 0.18, c.phase);
      c.glider.position.set(gx, gy, 0);
      c.glider.rotation.z = Math.atan2(0.18 - y0, x1 - x0) + deg2rad(aoa * 0.55);
      c.wing.scale.z = 0.72 + ((ar - 4) / 12) * 1.15;
      setArrow(vp.THREE, c.liftA, gx, gy + 0.08, 0.18, gx, gy + 0.14 + cl * 0.52, 0.18);
      setArrow(vp.THREE, c.dragA, gx - 0.15, gy, 0.18, gx - 0.22 - cd * 4.5, gy, 0.18);
      c.hud.show('PLANÖR SÜZÜLME MODELİ', `L/D = ${fmt(ld, 1)} · Menzil = ${fmt(rangeM, 0)} m`, `h = ${fmt(h, 0)} m · α = ${fmt(aoa, 0)}° · AR = ${fmt(ar, 0)}`, '#38bdf8');
    });
  }

  /* 4. FİZ.9.4.2-zengin — Özel Termometre Tasarımı (°X – °C – K) */
  if (code === 'FİZ.9.4.2-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 5.8, 2.6, 0);
      const bath = addBeakerWithFluid(vp, root, 0, 0, 0, 1.38, 0.78, 0x0ea5e9);
      const makeTherm = (x, hex, withCollars = false) => {
        const g = new THREE.Group();
        const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 2.25, 0.06)), customMat(vp, { color: 0xf1f5f9, roughness: 0.42 }));
        board.position.set(0, 1.72, -0.08);
        const tube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.068, 0.068, 2.15, 16)), customMat(vp, { color: 0xe0f2fe, transparent: true, opacity: 0.34, depthWrite: false }));
        tube.position.y = 1.66;
        const bulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.14, 18, 14)), customMat(vp, { color: hex, emissive: hex, emissiveIntensity: 0.3 }));
        bulb.position.y = 0.56;
        const col = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.042, 0.042, 1, 14)), customMat(vp, { color: hex, emissive: hex, emissiveIntensity: 0.45 }));
        g.add(board, tube, bulb, col);
        let cLow = null, cHigh = null;
        if (withCollars) {
          cLow = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.50, 0.045, 0.12)), pbrMat(vp, 'brass'));
          cHigh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.50, 0.045, 0.12)), pbrMat(vp, 'copper'));
          g.add(cLow, cHigh);
        }
        g.position.x = x;
        root.add(g);
        return { col, cLow, cHigh };
      };
      const tC = makeTherm(-0.82, 0xef4444);
      const tK = makeTherm(0.0, 0xf59e0b);
      const tX = makeTherm(0.82, 0x10b981, true);
      const hud = makeHud(vp, root, [0, 3.22, 0], 2.7, 0.68);
      setCam(vp, 0.2, 2.0, 5.05, 0, 1.5, 0);
      return { bath, tC, tK, tX, hud };
    }, (vp, c, st) => {
      const tc = clamp(st.tempC ?? 37, -40, 140);
      const xf = clamp(st.xFreeze ?? 20, -50, 50);
      const xs = clamp(st.xSpan ?? 120, 40, 200);
      const area = clamp(st.tubeArea ?? 1, 0.5, 2);
      const tk = tc + 273.15;
      const tx = xf + (tc / 100) * xs;
      const frac = (tc + 40) / 180;
      const hBase = 0.22 + frac * 1.65;
      const setCol = (t, h, rSc = 1) => {
        const ch = clamp(h, 0.15, 2.02);
        t.col.scale.set(rSc, ch, rSc);
        t.col.position.y = 0.62 + ch * 0.5;
      };
      setCol(c.tC, hBase);
      setCol(c.tK, hBase);
      setCol(c.tX, 0.22 + clamp(0.28 + (tc / 100) * (0.95 / area), 0.02, 1.05) * 1.65, Math.sqrt(area));
      c.tX.cLow.position.set(0, 0.96 + (xf / 100) * 0.18, -0.02);
      c.tX.cHigh.position.set(0, clamp(c.tX.cLow.position.y + (xs / 200) * 1.1, 1.25, 2.68), -0.02);
      if (c.bath?.fluidMat?.color) c.bath.fluidMat.color.setRGB(lerp(0.08, 0.94, frac), lerp(0.52, 0.28, Math.abs(frac - 0.4) * 1.4), lerp(0.92, 0.14, frac));
      c.hud.show('ÖLÇEKLİ TERMOMETRELER', `${fmt(tc, 1)} °C · ${fmt(tk, 1)} K`, `${fmt(tx, 1)} °X  (A = ${fmt(area, 2)}×)`, '#10b981');
    });
  }

  /* 5. FİZ.9.4.5-zengin — Bimetal Termostat ve Isı Pompası */
  if (code === 'FİZ.9.4.5-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.4, 2.8, 0);
      // Outdoor unit (left) & indoor chamber (right)
      const outBox = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.35, 1.55, 0.92)), customMat(vp, { color: 0x334155, roughness: 0.52 }));
      outBox.position.set(-2.05, 0.78, -0.15);
      const fan = new THREE.Group();
      fan.position.set(-2.05, 0.84, 0.34);
      for (let i = 0; i < 4; i++) {
        const b = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.88, 0.03)), pbrMat(vp, 'steel'));
        b.rotation.z = (i * Math.PI) / 4;
        fan.add(b);
      }
      const inMat = customMat(vp, { color: 0x475569, emissive: 0xf97316, emissiveIntensity: 0.15, roughness: 0.48 });
      const inBox = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.35, 1.55, 0.92)), inMat);
      inBox.position.set(2.05, 0.78, -0.15);
      root.add(outBox, fan, inBox);
      addJumperCable(vp, root, [-1.38, 1.22, -0.2], [1.38, 1.22, -0.2], -0.22, 0xef4444);
      addJumperCable(vp, root, [1.38, 0.42, -0.2], [-1.38, 0.42, -0.2], 0.12, 0x38bdf8);
      // Foreground bimetallic thermostat
      const anchor = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.78, 0.32)), pbrMat(vp, 'castIron'));
      anchor.position.set(-0.78, 0.39, 0.58);
      const contact = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 14)), pbrMat(vp, 'brass'));
      contact.position.set(0.68, 0.42, 0.58);
      const lampMat = customMat(vp, { color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.6 });
      const lamp = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.14, 16, 12)), lampMat);
      lamp.position.set(0.68, 1.05, 0.58);
      root.add(anchor, contact, lamp);
      const topSegs = [], botSegs = [];
      const brass = pbrMat(vp, 'brass'), steel = pbrMat(vp, 'steel');
      const gSeg = vp.track(new THREE.BoxGeometry(0.18, 0.04, 0.24));
      for (let i = 0; i < 8; i++) {
        const t = new THREE.Mesh(gSeg, brass);
        const b = new THREE.Mesh(gSeg, steel);
        root.add(t, b);
        topSegs.push(t);
        botSegs.push(b);
      }
      const hud = makeHud(vp, root, [0, 2.38, -0.2], 2.7, 0.68);
      setCam(vp, 0, 2.05, 5.45, 0, 0.95, 0);
      return { fan, inMat, lampMat, topSegs, botSegs, hud };
    }, (vp, c, st, dt) => {
      const { roomT: rT, setT: sT, outT: oT, qNeed, r } = heatPumpState(st);
      const { heatingOn: on, copReal: cop } = r;
      const wKw = on ? r.powerEl : 0;
      c.fan.rotation.z = on ? -st.t * (3 + qNeed * 0.7) : 0;
      const bend = clamp((rT - sT) * 0.045, -0.24, 0.42);
      for (let i = 0; i < 8; i++) {
        const u = (i + 0.5) / 8;
        const x = -0.66 + u * 1.38;
        const y = 0.66 + u * u * bend;
        const rot = 2 * u * bend * 0.6;
        c.topSegs[i].position.set(x, y + 0.021, 0.58);
        c.topSegs[i].rotation.z = rot;
        c.botSegs[i].position.set(x, y - 0.021, 0.58);
        c.botSegs[i].rotation.z = rot;
      }
      c.inMat.emissiveIntensity = on ? 0.18 + (qNeed / 8) * 0.55 : 0.04;
      c.lampMat.color.setHex(on ? 0x22c55e : 0x64748b);
      c.lampMat.emissive.setHex(on ? 0x22c55e : 0x334155);
      c.lampMat.emissiveIntensity = on ? 1.15 : 0.08;
      c.hud.show(on ? 'TERMOSTAT KAPALI · ISITMA AÇIK' : 'HEDEF SICAKLIK · BEKLEMEDE', `COP = ${fmt(cop, 2)} · W = ${fmt(wKw, 2)} kW`, `Oda ${fmt(rT, 1)}°C / Hedef ${fmt(sT, 0)}°C / Dış ${fmt(oT, 0)}°C`, on ? '#22c55e' : '#94a3b8');
    });
  }

  /* 6. FİZ.9.4.6-zengin — Çok Katmanlı Bina Isı Yalıtımı ve U-Değeri */
  if (code === 'FİZ.9.4.6-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.2, 2.8, 0);
      const h = 2.05, d = 1.65;
      const inGlow = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, h, d)), customMat(vp, { color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.45 }));
      const outGlow = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, h, d)), customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45 }));
      inGlow.position.set(-2.25, h * 0.5, 0);
      outGlow.position.set(2.25, h * 0.5, 0);
      const plaster = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, h, d)), customMat(vp, { color: 0xf1f5f9, roughness: 0.85 }));
      const brick = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.72, h, d)), customMat(vp, { color: 0xb45309, roughness: 0.82 }));
      const insMat = customMat(vp, { color: 0xfef3c7, roughness: 0.72, transparent: true, opacity: 1 });
      const ins = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1, h, d)), insMat);
      const stucco = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, h, d)), customMat(vp, { color: 0xcbd5e1, roughness: 0.78 }));
      for (const m of [plaster, brick, ins, stucco]) { m.position.y = h * 0.5; root.add(m); }
      brickSection(vp,brick);
      root.add(inGlow, outGlow);
      const arrows = [0.55, 1.05, 1.55].map((y) => {
        const a = makeArrow(vp, root, 0xf97316, 0.04, 0.095);
        a.userData.y = y;
        return a;
      });
      const hud = makeHud(vp, root, [0, 2.68, 0], 2.7, 0.68);
      setCam(vp, 1.16, 3.72, 6.15, 0, 1.12, 0);
      return { inGlow, outGlow, plaster, brick, ins, insMat, stucco, arrows, hud };
    }, (vp, c, st) => {
      const { mat: key, insCm, tOut } = st;
      const tIn = st.t > 0 && Number.isFinite(st.tInDyn) ? st.tInDyn : st.tIn;
      const { mat, uVal: U, flux } = solveWallThermal(key, insCm, tIn, tOut);
      const hex = Number.parseInt(mat.color.slice(1), 16);
      const op = key === 'air' ? 0.28 : 0.98;
      const lbl = mat.name;
      const dT = tIn - tOut;
      const q = Math.abs(flux);
      const insW = key === 'none' ? 0 : 0.14 + (insCm / 16) * 0.92;
      c.ins.visible = insW > 0;
      c.ins.scale.x = Math.max(0.01, insW);
      c.insMat.color.setHex(hex);
      c.insMat.opacity = op;
      const totalW = 0.16 + 0.72 + insW + 0.18;
      let cur = -totalW * 0.5;
      c.plaster.position.x = cur + 0.08; cur += 0.16;
      c.brick.position.x = cur + 0.36; cur += 0.72;
      c.ins.position.x = cur + insW * 0.5; cur += insW;
      c.stucco.position.x = cur + 0.09;
      c.inGlow.material.color.setHex(tIn >= 22 ? 0xef4444 : 0xf59e0b);
      c.outGlow.material.color.setHex(tOut <= 10 ? 0x38bdf8 : tOut >= 28 ? 0xef4444 : 0x22c55e);
      const dir = dT >= 0 ? 1 : -1;
      const len = q < 0.001 ? 0 : clamp(0.32 + q * 0.028, 0.25, 2.4);
      for (const a of c.arrows) {
        setArrow(vp.THREE, a, -dir * len * 0.5, a.userData.y, 0.98, dir * len * 0.5, a.userData.y, 0.98);
      }
      c.hud.show(`DUVAR KESİTİ · ${lbl.toUpperCase()}`, `U = ${fmt(U, 2)} W/(m²·K) · |q| = ${fmt(q, 1)} W/m²`, `ΔT = ${fmt(dT, 0)} °C · d = ${key === 'none' ? '0' : fmt(insCm, 0)} cm`, '#f59e0b');
    });
  }

  /* 7. FİZ.11.1.2-zengin — Gezegenlerde Çekim İvmesi ve Hareketli Referans */
  if (code === 'FİZ.11.1.2-zengin') {
    return makeRig(vp => {
      const { THREE } = vp;
      const root = getRoot(vp);
      addBench(vp, 8.35, 3.15, 0);
      const x0 = -3.12, xScale = 0.069, hScale = 0.088, bottom = 0.52;
      const steel = pbrMat(vp, 'steel'), iron = pbrMat(vp, 'darkSteel'), brass = pbrMat(vp, 'brass');
      const box = (dimensions, mat, position, parent = root) => {
        const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...dimensions)), mat);
        mesh.position.set(...position);
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      };
      const groundMat = customMat(vp, { color: 0x334155, roughness: 0.90 });
      box([5.55, 0.09, 1.48], groundMat, [-0.70, 0.046, 0]);
      for (const z of [-0.30, 0.30]) box([5.55, 0.052, 0.075], steel, [-0.70, 0.114, z]);
      const sleeperGeo = vp.track(new THREE.BoxGeometry(0.075, 0.030, 0.76));
      for (let i = 0; i < 21; i++) {
        const sleeper = new THREE.Mesh(sleeperGeo, iron);
        sleeper.position.set(-3.41 + i * 0.265, 0.10, 0);
        root.add(sleeper);
      }
      for (let i = 0; i <= 13; i++) {
        box([0.012, 0.013, i % 2 ? 0.09 : 0.17], brass, [x0 + i * 5 * xScale, 0.105, 0.58]);
      }
      const rig = new THREE.Group();
      box([0.90, 0.17, 0.76], iron, [0, 0.29, 0], rig);
      box([0.94, 0.06, 0.80], pbrMat(vp, 'copper'), [0, 0.397, 0], rig);
      const wheelGeo = vp.track(new THREE.CylinderGeometry(0.15, 0.15, 0.10, 64));
      for (const x of [-0.28, 0.28]) for (const z of [-0.31, 0.31]) {
        const wheel = new THREE.Mesh(wheelGeo, steel);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(x, 0.29, z);
        wheel.name='rollingWheel';
        rig.add(wheel);
      }
      const mast = box([0.075, 1, 0.084], steel, [0, 0.92, -0.24], rig);
      const arm = box([0.105, 0.063, 0.35], brass, [0, 1.65, -0.14], rig);
      const cup = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.12, 0.104, 20)), brass);
      cup.position.set(0, 0.421, 0);
      rig.add(cup);
      root.add(rig);

      const ballGeo = vp.track(new THREE.SphereGeometry(0.092, 19, 14));
      const ball = new THREE.Mesh(ballGeo, customMat(vp, { color: 0xffc568, emissive: 0xc47229, emissiveIntensity: 0.52 }));
      const refBall = new THREE.Mesh(ballGeo, customMat(vp, { color: 0x7de1ce, emissive: 0x29a8a0, emissiveIntensity: 0.57 }));
      root.add(ball, refBall);
      const refX = 2.73, refZ = 0.44;
      box([0.98, 0.12, 0.78], iron, [refX, 0.064, refZ]);
      box([0.53, 2.52, 0.035], customMat(vp, { color: 0x285965, roughness: 0.45 }), [refX, 1.43, 0.19]);
      for (let i = 0; i <= 25; i++) {
        box([i % 5 === 0 ? 0.22 : 0.095, 0.013, 0.026], steel, [refX - 0.11, bottom + i * hScale, 0.218]);
      }
      const release = box([0.33, 0.075, 0.23], brass, [refX, 1.40, refZ]);
      const pad = box([0.39, 0.07, 0.31], brass, [refX, bottom - 0.126, refZ]);
      const dots = [];
      const dGeo = vp.track(new THREE.SphereGeometry(0.026, 10, 8));
      const dMat = customMat(vp, { color: 0x6ddeb5, emissive: 0x217b65, emissiveIntensity: 0.64 });
      for (let i = 0; i < 24; i++) {
        const dot = new THREE.Mesh(dGeo, dMat);
        root.add(dot);
        dots.push(dot);
      }
      const hud = makeHud(vp, root, [-1.05, 2.98, -0.65], 3.25, 0.94);
      const refHud = makeHud(vp, root, [2.84, 3.02, 0.37], 1.75, 0.61);
      setCam(vp, 0.6, 3.42, 8.35, 0, 1.18, 0);
      return { x0, xScale, hScale, bottom, groundMat, rig, mast, arm, cup, ball, refBall, refX, refZ, release, pad,
        dots, hud, refHud, skipStudioPerimeter: true };
    }, (vp, c, st) => {
      const drop = solveDropFrame(st.planet, st.h, st.vCart);
      const time = clamp(st.dropTime ?? 0, 0, drop.tFall);
      const height = Math.max(0, st.h - 0.5 * drop.p.g * time * time);
      const y = c.bottom + height * c.hScale;
      const top = c.bottom + st.h * c.hScale;
      c.groundMat.color.setStyle(drop.p.ground);
      c.mast.scale.y = top - 0.43;
      c.mast.position.y = 0.43 + c.mast.scale.y / 2;
      c.arm.position.y = top + 0.105;
      c.release.position.y = c.arm.position.y;
      const currentX = c.x0 + st.vCart * time * c.xScale;
      c.rig.position.x = currentX;
      c.ball.position.set(currentX, y, 0);
      c.refBall.position.set(c.refX, y, c.refZ);
      for (let i = 0; i < c.dots.length; i++) {
        const sample = drop.tFall * i / (c.dots.length - 1);
        c.dots[i].visible = sample <= time;
        c.dots[i].position.set(c.x0 + st.vCart * sample * c.xScale,
          c.bottom + (st.h - 0.5 * drop.p.g * sample * sample) * c.hScale, -0.045);
      }
      c.hud.show(`${drop.p.name.toUpperCase()} · YER REFERANSI`, `t  ${fmt(time, 2)} s   ·   x  ${fmt(st.vCart * time, 1)} m`,
        `Düşüş  ${fmt(drop.tFall, 2)} s   ·   g  ${fmt(drop.p.g, 2)} m/s²`, '#73deba');
      c.refHud.show('VAGON REFERANSI', `y  ${fmt(height, 2)} m`, '', '#80dbde');
    });
  }

  /* 8. FİZ.10.1.3-zengin — Çoklu Hareketli ve Grafik Dönüşümü */
  if (code === 'FİZ.10.1.3-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.8, 3.0, 0);
      const road = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.2, 0.08, 1.95)), customMat(vp, { color: 0x1e293b, roughness: 0.85 }));
      road.position.y = 0.04;
      const div = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.0, 0.02, 0.05)), customMat(vp, { color: 0xfacc15 }));
      div.position.y = 0.09;
      root.add(road, div);
      const carA = makeStandardCar3D(vp, 0x0ea5e9, { length: 0.86, forward: '+x', contactAO: true });
      const carB = makeStandardCar3D(vp, 0xf97316, { length: 0.86, forward: '+x', contactAO: true });
      carA.group.position.set(-2.8, 0.08, -0.46);
      carB.group.position.set(-2.8, 0.08, 0.48);
      root.add(carA.group, carB.group);
      const observations = [-0.46, 0.48].map((z, i) => {
        const marker = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.035, 0.014, 0.79)),
          customMat(vp, { color: i ? 0xf6b863 : 0x63cee6, emissive: i ? 0xb47b3e : 0x2d9bb6, emissiveIntensity: 0.6 }));
        marker.position.set(0, 0.105, z);
        root.add(marker);
        return marker;
      });
      const display = [-2.02, 0.0, 2.02].map(x => addInstrumentDisplay(vp, root, [x, 2.18, -0.80], 1.91, 1.35));
      const meetPin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.045, 0.045, 1.35, 14)), customMat(vp, { color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.65 }));
      meetPin.position.y = 0.72;
      root.add(meetPin);
      const vArrA = makeArrow(vp, root, 0x38bdf8, 0.03, 0.075);
      const vArrB = makeArrow(vp, root, 0xf97316, 0.03, 0.075);
      const aArrB = makeArrow(vp, root, 0xef4444, 0.024, 0.064);
      const hud = makeHud(vp, root, [0, 3.40, -0.80], 2.90, 0.84);
      setCam(vp, 0.36, 3.18, 7.32, 0, 1.46, 0);
      return { carA, carB, meetPin, vArrA, vArrB, aArrB, hud, display, observations, skipStudioPerimeter: true };
    }, (vp, c, st) => {
      const xA0 = clamp(st.xA0 ?? 20, 0, 60);
      const vA = clamp(st.vA ?? 10, 2, 20);
      const vB0 = clamp(st.vB0 ?? 2, 0, 16);
      const aB = clamp(st.aB ?? 2.5, 0, 4);
      const t = observationTime(st);
      const r = solveMultiMotion(xA0, vA, vB0, aB, t);
      const end = solveMultiMotion(xA0, vA, vB0, aB, 10);
      const maxM = Math.max(120, end.xA, end.xB);
      const toX = m => -2.75 + m / maxM * 5.4;
      const pxA = toX(r.xA), pxB = toX(r.xB);
      c.carA.group.position.x = c.observations[0].position.x = pxA;
      c.carB.group.position.x = c.observations[1].position.x = pxB;
      setArrow(vp.THREE, c.vArrA, pxA + 0.46, 0.42, -0.46, pxA + 0.46 + vA * 0.045, 0.42, -0.46);
      setArrow(vp.THREE, c.vArrB, pxB + 0.46, 0.42, 0.48, pxB + 0.46 + r.vB * 0.035, 0.42, 0.48);
      setArrow(vp.THREE, c.aArrB, pxB, 0.72, 0.48, pxB + aB * 0.24, 0.72, 0.48);
      c.meetPin.visible = r.meetT !== null && r.meetT > 0.05 && r.meetT <= 10;
      if (c.meetPin.visible) c.meetPin.position.x = toX(xA0 + vA * r.meetT);

      const units = [
        ['x–t', 'm', maxM, seconds => xA0 + vA * seconds, seconds => vB0 * seconds + 0.5 * aB * seconds ** 2],
        ['v–t', 'm/s', Math.max(vA, end.vB, 4), () => vA, seconds => vB0 + aB * seconds],
        ['a–t', 'm/s²', Math.max(2, aB), () => 0, () => aB]
      ];
      c.display.forEach((display, i) => {
        const [title, dimension, ceiling, fnA, fnB] = units[i];
        display.paint([xA0, vA, vB0, aB, t].join('/'), g => {
          const gx = seconds => 71 + 409 * seconds / 10;
          const gy = value => 274 - 190 * value / ceiling;
          g.font = '700 38px system-ui';
          g.fillStyle = '#c2e2dc';
          g.fillText(title, 25, 59);
          g.font = '600 21px system-ui';
          g.fillText(dimension, 400, 58);
          g.strokeStyle = '#6c938d';
          g.lineWidth = 1;
          g.beginPath();
          for (let j = 0; j <= 4; j++) {
            g.moveTo(gx(0), gy(j * ceiling / 4));
            g.lineTo(gx(10), gy(j * ceiling / 4));
            g.moveTo(gx(j * 2.5), gy(0));
            g.lineTo(gx(j * 2.5), gy(ceiling));
          }
          g.stroke();
          g.strokeStyle = '#d6d9ad';
          g.setLineDash([6, 5]);
          g.beginPath();
          g.moveTo(gx(t), gy(0));
          g.lineTo(gx(t), gy(ceiling));
          g.stroke();
          g.setLineDash([]);
          for (const [fn, color] of [[fnA, '#8cdef3'], [fnB, '#fac383']]) {
            g.strokeStyle = color;
            g.lineWidth = 3.5;
            g.beginPath();
            for (let j = 0; j <= 24; j++) {
              const seconds = j * 10 / 24;
              if (j === 0) g.moveTo(gx(seconds), gy(fn(seconds)));
              else g.lineTo(gx(seconds), gy(fn(seconds)));
            }
            g.stroke();
            g.fillStyle = color;
            g.beginPath();
            g.arc(gx(t), gy(fn(t)), 7.2, 0, 2 * Math.PI);
            g.fill();
          }
          g.fillStyle = '#bdcdc8';
          g.fillText('0', gx(0), 310);
          g.fillText('10 s', 426, 310);
        });
      });
      c.hud.show(`t = ${fmt(t, 1)} s · ÇİFT HAREKETLİ`, `A: ${fmt(r.xA, 1)} m · B: ${fmt(r.xB, 1)} m`, `v_A = ${fmt(vA, 0)} · v_B = ${fmt(r.vB, 1)} m/s`, '#38bdf8');
    });
  }

  /* 9. FİZ.10.2.5-zengin — Enerji Tasarruflu Aydınlatma ve Akıllı Bina */
  if (code === 'FİZ.10.2.5-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.2, 2.8, 0);
      const floor = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.8, 0.12, 2.2)), customMat(vp, { color: 0x334155, roughness: 0.75 }));
      floor.position.set(-0.6, 0.06, 0);
      const back = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.8, 1.95, 0.12)), customMat(vp, { color: 0x1e293b, roughness: 0.8 }));
      back.position.set(-0.6, 1.04, -1.04);
      back.userData.backingPanel = true;
      // Open luminaire rack: leave the room visible from above. The four
      // narrow supply rails align with the lamp rows and meet the side frames.
      root.add(floor, back);
      const railMat = pbrMat(vp, 'steel');
      const frameMat = pbrMat(vp, 'darkSteel');
      const sideGeo = vp.track(new THREE.BoxGeometry(0.08, 0.12, 2.30));
      const rimGeo = vp.track(new THREE.BoxGeometry(3.80, 0.12, 0.08));
      const rowGeo = vp.track(new THREE.BoxGeometry(3.80, 0.05, 0.045));
      for (const sign of [-1, 1]) {
        const side = new THREE.Mesh(sideGeo, frameMat);
        const rim = new THREE.Mesh(rimGeo, frameMat);
        side.position.set(-0.6 + sign * 1.94, 2.02, 0);
        rim.position.set(-0.6, 2.02, sign * 1.11);
        root.add(side, rim);
      }
      for (let row = 0; row < 4; row++) {
        const rail = new THREE.Mesh(rowGeo, railMat);
        rail.position.set(-0.6, 2.005, -0.68 + row * 0.45);
        root.add(rail);
      }
      const pods = [];
      const pGeo = vp.track(new THREE.SphereGeometry(0.11, 14, 12));
      for (let i = 0; i < 20; i++) {
        const mat = customMat(vp, { color: 0xfef3c7, emissive: 0xfef08a, emissiveIntensity: 0.8 });
        const m = new THREE.Mesh(pGeo, mat);
        const col = i % 5, row = Math.floor(i / 5);
        m.position.set(-2.05 + col * 0.72, 1.88, -0.68 + row * 0.45);
        m.userData.mat = mat;
        root.add(m);
        pods.push(m);
      }
      const cone = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.65, 1.75, 20, 1, true)), customMat(vp, { color: 0x22c55e, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }));
      cone.position.set(-0.6, 1.04, 0);
      root.add(cone);
      const barMat = customMat(vp, { color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.45 });
      const bar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.62, 1, 0.62)), barMat);
      bar.position.set(2.15, 0.5, 0);
      root.add(bar);
      const hud = makeHud(vp, root, [-0.15, 2.68, 0], 2.75, 0.68);
      setCam(vp, 0.45, 2.15, 5.45, -0.1, 1.05, 0);
      return { pods, cone, bar, barMat, hud };
    }, (vp, c, st) => {
      const eff = clamp(st.efficacy ?? 96, 12, 120);
      const lum = clamp(st.lumens ?? 800, 400, 1600);
      const cnt = Math.round(clamp(st.lampCount ?? 10, 2, 20));
      const hrs = clamp(st.hoursDay ?? 6, 1, 14);
      const sens = clamp(st.sensorPct ?? 25, 0, 50);
      const { totalW, kwhYear, refKwhYear } = solveLighting(lum, cnt, hrs, eff, sens);
      const tCool = (eff - 12) / 108;
      const dimCount = Math.floor((cnt * sens) / 100);
      for (let i = 0; i < 20; i++) {
        const p = c.pods[i];
        p.visible = i < cnt;
        const dimmed = i >= cnt - dimCount;
        p.userData.mat.color.setRGB(1, lerp(0.68, 0.96, tCool), lerp(0.28, 1.0, tCool));
        p.userData.mat.emissive.setRGB(1, lerp(0.55, 0.92, tCool), lerp(0.16, 1.0, tCool));
        p.userData.mat.emissiveIntensity = dimmed ? 0.14 : 0.45 + (lum / 1600) * 1.15;
      }
      c.cone.visible = sens > 0;
      c.cone.scale.set(0.4 + sens / 50, 1, 0.4 + sens / 50);
      // Full scale is the incandescent reference for this installation.
      const bh = 2.15 * kwhYear / refKwhYear;
      c.bar.scale.y = bh;
      c.bar.position.y = bh * 0.5;
      const colHex = totalW < 180 ? 0x22c55e : totalW < 550 ? 0xf59e0b : 0xef4444;
      c.barMat.color.setHex(colHex);
      c.barMat.emissive.setHex(colHex);
      c.hud.show('AYDINLATMA · ÇUBUK AKKORA ORANLI', `P = ${fmt(totalW, 0)} W · ${fmt(kwhYear, 0)} kWh/yıl`, `${cnt} lamba · ${fmt(eff, 0)} lm/W · sensör %${fmt(sens, 0)}`, totalW < 180 ? '#22c55e' : '#f59e0b');
    });
  }

  /* 10. FİZ.10.3.3-zengin — Sıcaklığın Dirence Etkisi ve Renk Kodları */
  if (code === 'FİZ.10.3.3-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.2, 2.8, 0);
      // Hero IEC axial resistor (front)
      const lead = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.036, 0.036, 3.0, 12)), pbrMat(vp, 'chrome'));
      lead.rotation.z = Math.PI / 2;
      lead.position.set(-0.65, 1.52, 0.25);
      const body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.28, 0.28, 1.68, 24)), customMat(vp, { color: 0xe5d3b3, roughness: 0.46 }));
      body.rotation.z = Math.PI / 2;
      body.position.set(-0.65, 1.52, 0.25);
      root.add(lead, body);
      for (const sx of [-2.05, 0.75]) {
        const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.06, 0.07, 1.52, 14)), pbrMat(vp, 'brass'));
        post.position.set(sx, 0.76, 0.25);
        root.add(post);
      }
      const bands = [-1.18, -0.84, -0.50, -0.02].map((bx, i) => {
        const mat = customMat(vp, { color: i === 3 ? 0xd97706 : 0x000000, roughness: 0.35 });
        const b = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.292, 0.292, 0.14, 24)), mat);
        b.rotation.z = Math.PI / 2;
        b.position.set(bx, 1.52, 0.25);
        b.userData.mat = mat;
        root.add(b);
        return b;
      });
      // Thermal plate + vibrating wire coil
      const plateMat = customMat(vp, { color: 0x334155, emissive: 0xef4444, emissiveIntensity: 0.2, roughness: 0.42 });
      const plate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.6, 0.18, 0.95)), plateMat);
      plate.position.set(-0.65, 0.09, -0.55);
      const coil = makeHelixSpring(vp, 12, 0.16, 0.024, 0xd97706);
      coil.rotation.z = -Math.PI / 2;
      coil.position.set(-0.65, 0.56, -0.55);
      coil.scale.y = 2.15;
      root.add(plate, coil);
      const atoms = [];
      const aGeo = vp.track(new THREE.SphereGeometry(0.055, 12, 10));
      const aMat = customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.5 });
      for (let i = 0; i < 8; i++) {
        const a = new THREE.Mesh(aGeo, aMat);
        root.add(a);
        atoms.push(a);
      }
      const ohm = addDialGauge(vp, root, 2.02, 1.12, 0, 0.44, -0.25);
      const hud = makeHud(vp, root, [-0.25, 2.52, -0.2], 2.75, 0.68);
      setCam(vp, 0.15, 1.95, 5.15, -0.1, 1.1, 0);
      return { bands, plateMat, coil, atoms, ohm, hud, phase: 0 };
    }, (vp, c, st, dt) => {
      const r0 = Number(st.r0 ?? 100);
      const T = Number(st.tempC ?? 80);
      const { mat, rT: R } = solveTempResistance(st.mat, r0, T);
      const { alpha, name } = mat;
      const hex = Number.parseInt(mat.color.slice(1), 16);
      const exp = Math.floor(Math.log10(r0)) - 1;
      const two = Math.round(r0 / (10 ** exp));
      c.bands[0].userData.mat.color.setHex(RESISTOR_HEX[Math.floor(two / 10) % 10]);
      c.bands[1].userData.mat.color.setHex(RESISTOR_HEX[two % 10]);
      c.bands[2].userData.mat.color.setHex(RESISTOR_HEX[clamp(exp, 0, 9)]);
      if (c.coil.material?.color) c.coil.material.color.setHex(hex);
      const tf = (T + 20) / 320;
      c.plateMat.emissive.setHex(T < 20 ? 0x0ea5e9 : 0xef4444);
      c.plateMat.emissiveIntensity = T < 20 ? (20 - T) / 50 : tf * 0.85;
      c.phase = (st.t || 0) * (4 + tf * 18);
      for (let i = 0; i < c.atoms.length; i++) {
        const jit = (0.015 + tf * 0.085) * Math.sin(c.phase + i * 1.7);
        c.atoms[i].position.set(-1.52 + i * 0.25, 0.56 + jit, -0.55 + Math.cos(c.phase + i) * jit * 0.5);
      }
      setNeedle(c.ohm, R / 900);
      c.hud.show(`${name.toUpperCase()} · Tel direnci`, `R₀ = ${r0} Ω → R = ${fmt(R, 1)} Ω`, `T = ${fmt(T, 0)} °C · α = ${fmt(alpha * 1000, 2)}×10⁻³`, alpha < 0 ? '#38bdf8' : '#f59e0b');
    });
  }

  /* 11. FİZ.10.3.4-zengin — Wheatstone (Vitston) Köprüsü */
  if (code === 'FİZ.10.3.4-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.4, 3.2, 0);
      const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.6, 0.14, 2.55)), customMat(vp, { color: 0x0f172a, roughness: 0.72 }));
      board.position.set(0.35, 0.07, 0);
      root.add(board);
      addLabPowerSupply(vp, root, -2.35, 0, 0, 0.18);
      const pts = { N: [-0.95, 0.24, 0], E: [0.35, 0.24, -0.98], W: [0.35, 0.24, 0.98], S: [1.65, 0.24, 0] };
      for (const p of Object.values(pts)) {
        const post = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 16)), pbrMat(vp, 'brass'));
        post.position.set(p[0], 0.22, p[2]);
        root.add(post);
      }
      const makeArm = (p1, p2, hex) => {
        const seg = makeSeg(vp, root, hex, 0.095, 0.98);
        setSeg(THREE, seg, p1[0], 0.28, p1[2], p2[0], 0.28, p2[2]);
        return seg;
      };
      const a1 = makeArm(pts.N, pts.E, 0x38bdf8);
      const a2 = makeArm(pts.E, pts.S, 0x10b981);
      const a3 = makeArm(pts.N, pts.W, 0xa78bfa);
      const ax = makeArm(pts.W, pts.S, 0xf59e0b);
      const bridgeWire = makeSeg(vp, root, 0xcbd5e1, 0.022, 0.9);
      setSeg(THREE, bridgeWire, 0.35, 0.26, -0.95, 0.35, 0.26, 0.95);
      addJumperCable(vp, root, [-1.78, 0.42, -0.18], [-0.95, 0.28, 0], 0.14, 0xef4444);
      addJumperCable(vp, root, [-1.78, 0.42, 0.18], [1.65, 0.28, 0], 0.22, 0x3b82f6);
      const galv = addDialGauge(vp, root, 0.35, 0.88, 0, 0.44, 0);
      const ledMat = customMat(vp, { color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.6 });
      const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.11, 16, 12)), ledMat);
      led.position.set(0.35, 1.48, 0);
      root.add(led);
      const hud = makeHud(vp, root, [0.35, 2.28, -0.75], 2.75, 0.68);
      setCam(vp, 0.25, 2.95, 4.95, 0.1, 0.55, 0);
      return { a1, a2, a3, ax, galv, ledMat, hud };
    }, (vp, c, st) => {
      const r1 = clamp(st.r1 ?? 10, 5, 50);
      const r2 = clamp(st.r2 ?? 20, 5, 50);
      const r3 = clamp(st.r3 ?? 15, 2, 60);
      const rx = clamp(st.rx ?? 30, 5, 60);
      const V = clamp(st.V ?? 12, 4, 24);
      const { vDiff: vb, iG, balanced: bal, rxBalanced: rxBal } = solveWheatstone(V, r1, r2, r3, rx);
      const scR = (mesh, val) => { const s = 0.65 + (val / 60) * 0.95; mesh.scale.x = s; mesh.scale.z = s; };
      scR(c.a1, r1); scR(c.a2, r2); scR(c.a3, r3); scR(c.ax, rx);
      const maxMa = Math.max(40, Math.ceil(Math.abs(iG) * 1000 / 20) * 25);
      setNeedle(c.galv, 0.5 + 0.5 * iG * 1000 / maxMa);
      c.ledMat.color.setHex(bal ? 0x22c55e : 0xef4444);
      c.ledMat.emissive.setHex(bal ? 0x22c55e : 0xef4444);
      c.ledMat.emissiveIntensity = bal ? 1.4 : 0.35;
      c.hud.show(bal ? 'KÖPRÜ DENGEDE (ΔV = 0)' : 'KÖPRÜ DENGESİZ', `ΔV_G = ${fmt(vb, 2)} V · I_G = ${fmt(iG * 1000, 1)} mA`, `Denge değeri: Rₓ* = ${fmt(rxBal, 1)} Ω`, bal ? '#22c55e' : '#f59e0b');
    });
  }

  /* 12. FİZ.10.3.5-zengin — EMK (ε), İç Dirençli Üreteç ve Batarya Süresi */
  if (code === 'FİZ.10.3.5-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.4, 2.8, 0);
      const shell = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.05, 1.18, 1.05)), customMat(vp, { color: 0xe2e8f0, transparent: true, opacity: 0.2, roughness: 0.12, depthWrite: false }));
      shell.position.set(-1.35, 0.62, 0);
      const cellCore = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.92, 0.78)), customMat(vp, { color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.32 }));
      cellCore.position.set(-1.72, 0.58, 0);
      // 3D ceramic axial internal resistor (r) with bulged end-caps, color bands & metallic leads
      const rIntGroup = new THREE.Group();
      rIntGroup.position.set(-0.78, 0.62, 0);
      const rIntMat = customMat(vp, { color: 0xe7d5b5, emissive: 0xea580c, emissiveIntensity: 0.12, roughness: 0.45 });
      const rIntBarrel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.10, 0.56, 18)), rIntMat);
      rIntBarrel.rotation.z = Math.PI / 2;
      const rIntCapL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.125, 0.125, 0.12, 18)), rIntMat);
      rIntCapL.rotation.z = Math.PI / 2;
      rIntCapL.position.x = -0.26;
      const rIntCapR = rIntCapL.clone();
      rIntCapR.position.x = 0.26;
      const rIntLead = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 0.96, 10)), pbrMat(vp, 'steel'));
      rIntLead.rotation.z = Math.PI / 2;
      rIntGroup.add(rIntLead, rIntBarrel, rIntCapL, rIntCapR);
      for (const [bx, bcol] of [[-0.14, 0xdc2626], [-0.04, 0x1e293b], [0.06, 0x7c2d12], [0.16, 0xd97706]]) {
        const band = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.104, 0.104, 0.045, 18)), customMat(vp, { color: bcol, roughness: 0.35 }));
        band.rotation.z = Math.PI / 2;
        band.position.x = bx;
        rIntGroup.add(band);
      }
      root.add(shell, cellCore, rIntGroup);
      // Laboratory slide-wire ceramic rheostat (R_load) with solid ceramic core + resistance winding
      const rheoCore = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.155, 0.155, 1.82, 20)), customMat(vp, { color: 0x334155, roughness: 0.55 }));
      rheoCore.rotation.z = Math.PI / 2;
      rheoCore.position.set(1.475, 0.56, 0.22);
      const rheo = makeHelixSpring(vp, 16, 0.175, 0.018, 0xb45309);
      rheo.rotation.z = -Math.PI / 2;
      rheo.position.set(1.475, 0.56, 0.22);
      rheo.scale.y = 1.82;
      const wiper = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.46, 0.42)), pbrMat(vp, 'brass'));
      wiper.position.set(1.2, 0.68, 0.22);
      // Incandescent lamp mounted on an E27 brass socket with left/right binding posts wired in series
      const bulbSocket = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.19, 0.22, 18)), pbrMat(vp, 'brass'));
      bulbSocket.position.set(1.48, 1.12, -0.35);
      const bulbTermL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 12)), pbrMat(vp, 'brass'));
      bulbTermL.position.set(1.26, 1.10, -0.35);
      const bulbTermR = bulbTermL.clone();
      bulbTermR.position.set(1.70, 1.10, -0.35);
      const bulbMat = customMat(vp, { color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 });
      const bulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.26, 20, 14)), bulbMat);
      bulb.position.set(1.48, 1.44, -0.35);
      root.add(rheoCore, rheo, wiper, bulbSocket, bulbTermL, bulbTermR, bulb);
      // Series circuit cables: Battery(+) -> Rheostat -> Lamp Socket(+) -> Lamp Socket(-) -> Battery(-)
      addJumperCable(vp, root, [-0.32, 0.62, 0.22], [0.55, 0.56, 0.22], 0.12, 0xef4444);
      addJumperCable(vp, root, [2.40, 0.56, 0.22], [1.70, 1.10, -0.35], 0.16, 0xf97316);
      addJumperCable(vp, root, [1.26, 1.10, -0.35], [-2.35, 0.56, -0.22], 0.22, 0x3b82f6);
      const vGauge = addDialGauge(vp, root, -0.1, 1.55, -0.65, 0.36, 0);
      const aGauge = addDialGauge(vp, root, 0.72, 1.55, -0.65, 0.36, 0);
      const hud = makeHud(vp, root, [-0.1, 2.48, -0.55], 2.75, 0.68);
      setCam(vp, 0.15, 2.25, 5.35, 0, 0.9, 0);
      return { cellCore, rIntMat, wiper, bulbMat, vGauge, aGauge, hud };
    }, (vp, c, st) => {
      const emf = clamp(st.emf ?? 12, 3, 24);
      const rInt = clamp(st.rInt ?? 2, 0.5, 6);
      const rLoad = clamp(st.rLoad ?? 2, 0.5, 16);
      const cap = clamp(st.capAh ?? 6, 1, 20);
      const I = emf / (rInt + rLoad);
      const vTerm = emf - I * rInt;
      const pLoad = I * I * rLoad;
      const pLoss = I * I * rInt;
      const hrs = cap / Math.max(0.01, I);
      c.cellCore.scale.y = 0.42 + (cap / 20) * 0.68;
      if (c.rIntMat) c.rIntMat.emissiveIntensity = clamp(pLoss / 28, 0.08, 1.6);
      c.wiper.position.x = 0.65 + ((rLoad - 0.5) / 15.5) * 1.65;
      c.bulbMat.emissiveIntensity = clamp(pLoad / 24, 0.1, 2.2);
      setNeedle(c.vGauge, vTerm / 24);
      setNeedle(c.aGauge, I / 10);
      c.hud.show('EMK VE İÇ DİRENÇ MODELİ', `V_uç = ${fmt(vTerm, 2)} V · I = ${fmt(I, 2)} A`, `P_yük = ${fmt(pLoad, 1)} W · Süre = ${fmt(hrs, 1)} sa`, '#10b981');
    });
  }

  /* 13. FİZ.10.4.1-zengin — Sarkaç ve Yay Periyodu Modeli */
  if (code === 'FİZ.10.4.1-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.2, 2.6, 0);
      const topY = 2.88;
      for (const x of [-2.25, 0, 2.25]) {
        const leg = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.055, topY, 14)), pbrMat(vp, 'steel'));
        leg.position.set(x, topY * 0.5, -0.15);
        root.add(leg);
      }
      const beam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.75, 0.11, 0.24)), pbrMat(vp, 'darkSteel'));
      beam.position.set(0, topY, 0);
      root.add(beam);
      // Left: Pendulum
      const pendPivot = new THREE.Group();
      pendPivot.position.set(-1.12, topY - 0.04, 0.06);
      const cord = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.018, 0.018, 1, 10)), makeCordMat(vp, 0xe2e8f0));
      const bob = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.20, 20, 16)), pbrMat(vp, 'brass'));
      pendPivot.add(cord, bob);
      root.add(pendPivot);
      // Right: Spring-mass
      const spr = makeHelixSpring(vp, 11, 0.18, 0.022, 0x38bdf8);
      spr.position.set(1.12, topY - 0.04, 0.06);
      const weight = addCalibratedMass(vp, root, 1.12, 1.2, 0.06, 0.46, 0.42, 0.42, 0x10b981);
      root.add(spr);
      const hud = makeHud(vp, root, [0, 3.42, 0], 2.75, 0.68);
      setCam(vp, 0, 1.9, 5.65, 0, 1.45, 0);
      return { topY, pendPivot, cord, bob, spr, weight, hud, t: 0 };
    }, (vp, c, st, dt) => {
      const L = clamp(st.length ?? 1, 0.2, 2.4);
      const g = clamp(st.gravity ?? 10, 1.6, 15);
      const m = clamp(st.mass ?? 1, 0.2, 3);
      const k = clamp(st.springK ?? 40, 10, 100);
      c.t = st.t || 0;
      const wp = Math.sqrt(g / L), ws = Math.sqrt(k / m);
      const Tp = (2 * Math.PI) / wp, Ts = (2 * Math.PI) / ws;
      const lenU = 0.48 + ((L - 0.2) / 2.2) * 1.72;
      c.cord.scale.y = lenU;
      c.cord.position.y = -lenU * 0.5;
      c.bob.position.y = -lenU;
      c.pendPivot.rotation.z = 0.42 * Math.cos(wp * c.t);
      const sprBase = clamp(0.85 + (m * g) / (k * 1.8), 0.65, 1.75);
      const sprLen = clamp(sprBase + 0.24 * Math.cos(ws * c.t), 0.45, 2.15);
      const th = 0.72 + (k / 100) * 0.56;
      c.spr.position.set(1.12, c.topY - 0.04 - sprLen * 0.5, 0.06);
      c.spr.scale.set(th, sprLen, th);
      const mSc = 0.72 + (m / 3) * 0.56;
      c.weight.group.scale.setScalar(mSc);
      c.weight.group.position.y = c.topY - 0.04 - sprLen - 0.42 * mSc;
      c.hud.show('SARKAÇ VE YAY PERİYODU', `T_sarkaç = ${fmt(Tp, 2)} s · T_yay = ${fmt(Ts, 2)} s`, `L = ${fmt(L, 2)} m · m = ${fmt(m, 1)} kg · k = ${fmt(k, 0)} N/m`, '#38bdf8');
    });
  }

  /* 14. FİZ.10.4.6-zengin — Gerilmiş Müzik Teli: Frekans ve Harmonikler */
  if (code === 'FİZ.10.4.6-zengin') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.8, 2.6, 0);
      const box = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.1, 0.56, 1.25)), pbrMat(vp, 'walnut'));
      box.position.set(-0.35, 0.28, 0);
      const hole = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 28)), customMat(vp, { color: 0x0f172a }));
      hole.position.set(-0.35, 0.57, 0);
      const nutL = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 0.36, 0.96)), pbrMat(vp, 'brass'));
      nutL.position.set(-2.55, 0.74, 0);
      const bridge = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.12, 0.38, 0.98)), pbrMat(vp, 'brass'));
      bridge.position.set(1.75, 0.75, 0);
      const pulley = makeWheel3D(vp, 0.22, 0.08, 0xd6b05c);
      pulley.position.set(2.38, 0.78, 0);
      const tailCord = makeSeg(vp, root, 0xe2e8f0, 0.018, 0.9);
      const dropCord = makeSeg(vp, root, 0xe2e8f0, 0.018, 0.9);
      setSeg(THREE, dropCord, 2.60, 0.78, 0, 2.60, 0.16, 0);
      const weight = addCalibratedMass(vp, root, 2.60, 0.0, 0, 0.38, 0.34, 0.34, 0xd6b05c);
      root.add(box, hole, nutL, bridge, pulley);
      monochordBody(vp,root);
      const segs = [];
      const sGeo = vp.track(new THREE.SphereGeometry(0.036, 10, 8));
      const sMat = customMat(vp, { color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.45 });
      for (let i = 0; i < 42; i++) {
        const s = new THREE.Mesh(sGeo, sMat);
        root.add(s);
        segs.push(s);
      }
      const nodes = [];
      const nGeo = vp.track(new THREE.SphereGeometry(0.068, 14, 10));
      const nMat = customMat(vp, { color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.75 });
      for (let i = 0; i < 6; i++) {
        const nd = new THREE.Mesh(nGeo, nMat);
        root.add(nd);
        nodes.push(nd);
      }
      const hud = makeHud(vp, root, [-0.15, 2.15, -0.35], 2.75, 0.68);
      setCam(vp, .6, 3.42, 5.7, 0, .91, 0);
      return { bridge, tailCord, weight, segs, sMat, nodes, hud, phase: 0 };
    }, (vp, c, st, dt) => {
      const { length: L, tension: T } = st;
      const { n, v, f, mat } = solveString(st.mat, L, T, st.harmonic);
      const hex = Number.parseInt(mat.color.slice(1), 16);
      const name = mat.name;
      c.phase = (st.t || 0) * clamp(4 + f * 0.03, 5, 22);
      const xL = -2.55;
      const spanU = 4.5 * L;
      const xR = xL + spanU;
      c.bridge.position.x = xR;
      setSeg(vp.THREE, c.tailCord, xR, 0.94, 0, 2.38, 0.99, 0);
      c.weight.group.scale.set(0.85, 0.45 + (T / 160) * 1.15, 0.85);
      c.sMat.color.setHex(hex);
      const amp = 0.26 / Math.sqrt(n);
      const osc = Math.sin(c.phase);
      for (let i = 0; i < c.segs.length; i++) {
        const u = i / (c.segs.length - 1);
        c.segs[i].position.set(xL + u * spanU, 0.95 + amp * Math.sin(n * Math.PI * u) * osc, 0);
      }
      for (let i = 0; i < c.nodes.length; i++) {
        c.nodes[i].visible = i <= n;
        if (i <= n) c.nodes[i].position.set(xL + (i / n) * spanU, 0.95, 0);
      }
      c.hud.show(`SONOMETRE · ${name.toUpperCase()} (n = ${n})`, `f = ${fmt(f, 1)} Hz · v = ${fmt(v, 0)} m/s`, `L = ${fmt(L, 2)} m · T = ${fmt(T, 0)} N`, '#f59e0b');
    });
  }

  return null;
}
