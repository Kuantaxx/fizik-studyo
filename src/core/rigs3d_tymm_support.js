import { floatingCup, paperEndGap } from '../sims/grade9/support_tymm.js';
import { cyclistTime, solveSimpleCircuit } from '../sims/grade10/support_tymm.js';
import { springTrial } from '../sims/grade12/support_tymm.js';
import { opticalPosition } from '../sims/grade11/support_tymm.js';
/**
 * Bespoke 3D Apparatus Rigs — 14 Supplementary Support (*-destek) TYMM Experiments
 * Grades 9 (3), 10 (3), 11 (3), 12 (5)
 */
import { solveHorizontalPull, solveOptics, sphericalMirrorSurface } from './math.js';
import {
  clamp,
  lerp,
  pbrMat,
  customMat,
  addBench,
  addBeakerWithFluid,
  orientCylinderSegment,
  makeHelixSpring,
  addContactAO,
  addRetortStand,
  addOpticalPost,
  addDialGauge,
  addCalibratedMass,
  addLabPowerSupply,
  addJumperCable,
  addOpticalLantern,
  addOpticsLens,
  wavelengthToHex,
  addOpticalFringePlate,
  addInstrumentDisplay,
  makeRigCanvasTex,
  addFramedBoard3D,
  addMetricRail3D,
  addCoolingFinStack3D,
  addCollarMount3D,
  addGlowingRing3D
} from './rigs3d_helpers.js';

// The ruler, hook and spring share one world-space centimetre scale.
const SPRING_ZERO_Y = 2.17;
const SPRING_SCALE = 0.58;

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
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dy, dz);
  arrow.visible = len > 0.03;
  if (!arrow.visible) return;
  const headL = Math.min(maxHead, len * 0.34);
  const shaftL = Math.max(0.005, len - headL);
  const { shaft, head } = arrow.userData;
  const dir = new THREE.Vector3(dx / len, dy / len, dz / len);
  const up = new THREE.Vector3(0, 1, 0);
  arrow.position.set(x1, y1, z1);
  arrow.quaternion.setFromUnitVectors(up, dir);
  shaft.scale.set(1, shaftL, 1);
  shaft.position.set(0, shaftL * 0.5, 0);
  head.scale.set(1, headL, 1);
  head.position.set(0, shaftL + headL * 0.5, 0);
}

function makeSeg(vp, parent, colorHex, r = 0.02, opacity = 0.92) {
  const THREE = vp.THREE;
  const mat = customMat(vp, {
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: opacity > 0.6 ? 0.52 : 0.25,
    roughness: 0.25,
    transparent: opacity < 1,
    opacity
  });
  const mesh = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(r, r, 1, 10)), mat);
  if (parent) parent.add(mesh);
  return mesh;
}

function setSeg(THREE, mesh, x1, y1, z1, x2, y2, z2) {
  if (!mesh) return;
  const len = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
  mesh.visible = len > 0.015;
  if (!mesh.visible) return;
  orientCylinderSegment(THREE, mesh, x1, y1, z1, x2, y2, z2, 1);
}

function makeHud(vp, parent, pos, w = 2.05, h = 0.72) {
  if (typeof document === 'undefined') return { show() {} };
  const disp = addInstrumentDisplay(vp, parent, pos, w, h);
  if (!disp) return { show() {} };
  return {
    show(title, line1, line2 = '', accent = '#2dd4bf') {
      const key = `${title}|${line1}|${line2}|${accent}`;
      disp.paint(key, (g) => {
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

function addRiserColumn(vp, root, x, yBot, yTop, z, r = 0.052) {
  const h = yTop - yBot;
  if (h <= 0.02) return;
  const col = new vp.THREE.Mesh(vp.track(new vp.THREE.CylinderGeometry(r, r * 1.12, h, 14)), pbrMat(vp, 'steel'));
  col.position.set(x, yBot + h * 0.5, z);
  col.castShadow = true;
  root.add(col);
  addCollarMount3D(vp, root, r * 2.5, 0.055, x, yBot, z, pbrMat(vp, 'castIron'), 4);
}

function addBenchPlaque(vp, root, x, y, z, w, h, title, sub, accent = '#2dd4bf', rotX = -0.58) {
  const tex = makeRigCanvasTex(vp, 384, 128, (g, cw, ch) => {
    g.fillStyle = '#0c1626';
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = accent;
    g.fillRect(0, 0, cw, 10);
    g.strokeStyle = '#334155';
    g.lineWidth = 4;
    g.strokeRect(2, 2, cw - 4, ch - 4);
    g.textAlign = 'center';
    g.fillStyle = '#f8fafc';
    g.font = '700 32px monospace';
    g.fillText(title, cw * 0.5, 64);
    g.fillStyle = accent;
    g.font = '600 22px system-ui, sans-serif';
    g.fillText(sub, cw * 0.5, 102);
  });
  addFramedBoard3D(vp, root, w, h, 0.032, tex, x, y, z, rotX, 0, parseInt(accent.slice(1), 16));
}

function decorateSupportRig3D(vp, root, code) {
  const THREE = vp?.THREE;
  if (!THREE || !root) return;
  const brass = pbrMat(vp, 'brass');
  const darkSteel = pbrMat(vp, 'darkSteel');
  const steel = pbrMat(vp, 'steel');
  const castIron = pbrMat(vp, 'castIron');

  if (code === 'FİZ.9.2.4-destek') {
    const tex = makeRigCanvasTex(vp, 512, 320, (g, w, h) => {
      const cx = w * 0.5, cy = h * 0.5;
      const bg = g.createRadialGradient(cx, cy, 18, cx, cy, w * 0.56);
      bg.addColorStop(0, '#14263f');
      bg.addColorStop(1, '#0a1322');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(56,189,248,0.18)';
      g.setLineDash([5, 5]);
      for (const r of [42, 84, 126, 168]) {
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      }
      g.setLineDash([]);
      g.fillStyle = '#94a3b8';
      g.font = '700 18px monospace';
      g.fillText('+x', w - 34, cy - 10);
      g.fillText('−x', 12, cy - 10);
      g.fillText('+y', cx + 10, 24);
      g.fillText('−y', cx + 10, h - 14);
    });
    if (tex) {
      const ov = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(4.12, 2.62)), customMat(vp, { map: tex, roughness: 0.6 }));
      ov.position.set(0, 1.48, 0.032);
      ov.userData.backingPanel = true;
      root.add(ov);
    }
    const strip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.2, 0.03, 0.03)), customMat(vp, { color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.55 }));
    strip.position.set(0, 2.86, 0.02);
    root.add(strip);
    const bGeo = vp.track(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 6));
    bGeo.rotateX?.(Math.PI / 2);
    for (const sx of [-2.08, 2.08]) for (const sy of [0.15, 2.81]) {
      const b = new THREE.Mesh(bGeo, brass);
      b.position.set(sx, sy, 0.022);
      root.add(b);
    }
    addCollarMount3D(vp, root, 0.14, 0.04, -1.75, 0, 0.24, castIron, 4);
    addCollarMount3D(vp, root, 0.14, 0.04, 1.75, 0, 0.24, castIron, 4);
    addBenchPlaque(vp, root, 0, 0.17, 0.66, 1.48, 0.42, 'Bileşke', 'Uç Uca Ekleme', '#f59e0b');
    return;
  }

  if (code === 'FİZ.9.3.5-destek') {
    const tw = 2.75, th = 2.55, td = 1.65;
    for (const sz of [-td * 0.5, td * 0.5]) {
      const r = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tw + 0.09, 0.055, 0.07)), darkSteel);
      r.position.set(0, 0.12 + th, sz);
      root.add(r);
    }
    for (const sx of [-tw * 0.5, tw * 0.5]) {
      const r = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.07, 0.055, td + 0.09)), darkSteel);
      r.position.set(sx, 0.12 + th, 0);
      root.add(r);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.046, 12, 10)), brass);
      cap.position.set(sx * tw * 0.5, 0.155 + th, sz * td * 0.5);
      root.add(cap);
    }
    const bedTex = makeRigCanvasTex(vp, 384, 256, (g, w, h) => {
      g.fillStyle = '#0c273b';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 42; i++) {
        const px = (i * 73) % w, py = (i * 47) % h;
        g.fillStyle = i % 2 === 0 ? 'rgba(125,211,252,0.14)' : 'rgba(148,163,184,0.16)';
        g.beginPath(); g.ellipse(px, py, 12 + (i % 9), 6 + (i % 4), 0.3, 0, Math.PI * 2); g.fill();
      }
    });
    if (bedTex) {
      const bed = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(tw - 0.12, td - 0.12)), customMat(vp, { map: bedTex, roughness: 0.72 }));
      bed.rotation.x = -Math.PI / 2;
      bed.position.set(0, 0.126, 0);
      root.add(bed);
    }
    const rulerTex = makeRigCanvasTex(vp, 96, 512, (g, w, h) => {
      g.fillStyle = 'rgba(15,23,42,0.82)';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e0f2fe';
      for (let i = 0; i <= 20; i++) {
        const y = h - 18 - (i / 20) * (h - 36);
        const maj = i % 5 === 0;
        g.fillRect(0, y - 1, maj ? 34 : 18, maj ? 3 : 1.5);
        if (maj) { g.font = 'bold 20px monospace'; g.fillText(`${i} cm`, 40, y + 7); }
      }
    });
    if (rulerTex) {
      const strip = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.28, 2.24)), customMat(vp, { map: rulerTex, transparent: true, opacity: 0.92 }));
      strip.position.set(-1.18, 1.38, td * 0.5 + 0.014);
      root.add(strip);
    }
    return;
  }

  if (code === 'FİZ.9.3.7-destek') {
    const plenum = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.19, 0.14, 0.22, 20)), castIron);
    plenum.position.set(0, 3.06, 0);
    root.add(plenum);
    addGlowingRing3D(vp, root, 0.12, 0.016, 0x38bdf8, 0.62, 0, 2.63, 0);
    addRiserColumn(vp, root, 2.05, 0, 0.74, 0.35, 0.048);
    const chartTex = makeRigCanvasTex(vp, 512, 320, (g, w, h) => {
      g.fillStyle = '#0b1626';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(56,189,248,0.28)';
      g.lineWidth = 2.5;
      for (let i = -3; i <= 3; i++) {
        g.beginPath();
        for (let x = 20; x <= w - 20; x += 12) {
          const u = (x - w * 0.5) / (w * 0.22);
          const pinch = 1 - 0.52 * Math.exp(-u * u);
          const y = h * 0.54 + i * 24 * pinch;
          if (x === 20) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
      }
      g.textAlign = 'center';
      g.fillStyle = '#e2e8f0'; g.font = '700 24px monospace';
      g.fillText('Basınç ve sürat', w * 0.5, 42);
      g.fillStyle = '#38bdf8'; g.font = '700 18px system-ui';
      g.fillText('Hız ↑  →  İç Basınç ↓', w * 0.5, h - 22);
    });
    addFramedBoard3D(vp, root, 2.55, 1.58, 0.05, chartTex, 0, 1.08, -0.98, 0, 0, 0x38bdf8);
    addRiserColumn(vp, root, -0.95, 0, 0.29, -0.98, 0.036);
    addRiserColumn(vp, root, 0.95, 0, 0.29, -0.98, 0.036);
    return;
  }

  if (code === 'FİZ.10.1.1-destek') {
    const roadTex = makeRigCanvasTex(vp, 512, 128, (g, w, h) => {
      g.fillStyle = '#1f2937'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i++) {
        g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
        g.fillRect((i * 53) % w, (i * 29) % h, 3, 2);
      }
      g.fillStyle = '#e2e8f0'; g.fillRect(0, 8, w, 4); g.fillRect(0, h - 12, w, 4);
      g.fillStyle = '#facc15';
      for (let x = 10; x < w; x += 38) g.fillRect(x, h * 0.5 - 3, 22, 6);
    }, { repeatX: 2 });
    if (roadTex) {
      const deck = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(5.96, 1.16)), customMat(vp, { map: roadTex, roughness: 0.84 }));
      deck.rotation.x = -Math.PI / 2;
      deck.position.set(0, 0.083, 0.35);
      root.add(deck);
    }
    const kerbTex = makeRigCanvasTex(vp, 256, 32, (g, w, h) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
        g.fillRect(i * 32, 0, 32, h);
      }
    }, { repeatX: 6 });
    for (const kz of [-0.26, 0.96]) {
      const k = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.0, 0.045, 0.075)), customMat(vp, kerbTex ? { map: kerbTex, roughness: 0.55 } : { color: 0xdc2626 }));
      k.position.set(0, 0.088, kz);
      root.add(k);
    }
    const gTex = makeRigCanvasTex(vp, 512, 160, (g, w, h) => {
      g.fillStyle = '#0b1526'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(56,189,248,0.18)'; g.lineWidth = 1;
      for (let i = 1; i < 10; i++) { const x = (i / 10) * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let j = 1; j < 4; j++) { const y = (j / 4) * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.fillStyle = '#94a3b8'; g.font = '700 18px monospace'; g.fillText('x (m) — t (s)', 14, 24);
    });
    if (gTex) {
      const ov = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(5.48, 1.44)), customMat(vp, { map: gTex, roughness: 0.6 }));
      ov.position.set(0, 1.05, -0.777);
      root.add(ov);
    }
    const topTrim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.68, 0.06, 0.12)), darkSteel);
    topTrim.position.set(0, 1.84, -0.82);
    root.add(topTrim);
    addRiserColumn(vp, root, -2.4, 0, 0.28, -0.82, 0.045);
    addRiserColumn(vp, root, 2.4, 0, 0.28, -0.82, 0.045);
    return;
  }

  if (code === 'FİZ.10.3.4-destek') {
    const pcbTex = makeRigCanvasTex(vp, 512, 256, (g, w, h) => {
      g.fillStyle = '#0a2922'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(45,212,191,0.12)';
      for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y < h; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = '#d97706'; g.lineWidth = 4;
      g.strokeRect(44, 34, w - 88, h - 68);
      g.strokeRect(210, 62, 160, h - 124);
      g.fillStyle = '#fbbf24';
      for (const [px, py] of [[44, 34], [w - 44, 34], [44, h - 34], [w - 44, h - 34], [210, 128], [370, 128]]) {
        g.beginPath(); g.arc(px, py, 7, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#ccfbf1'; g.font = '700 18px monospace';
      g.fillText('BATARYA (+)', 24, 24);
      g.fillText('SERİ / PARALEL YÜK MATRİSİ', 180, h - 14);
    });
    if (pcbTex) {
      const top = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(4.98, 2.24)), customMat(vp, { map: pcbTex, roughness: 0.46, metalness: 0.14 }));
      top.rotation.x = -Math.PI / 2;
      top.position.set(0, 0.144, 0);
      root.add(top);
    }
    for (const sx of [-2.42, 2.42]) for (const sz of [-1.04, 1.04]) {
      addCollarMount3D(vp, root, 0.085, 0.055, sx, 0.14, sz, brass, 4);
    }
    const tray = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.76, 0.05, 1.92)), castIron);
    tray.position.set(-1.95, 0.165, 0);
    root.add(tray);
    addRiserColumn(vp, root, 2.02, 0.14, 0.39, -0.65, 0.044);
    return;
  }

  if (code === 'FİZ.10.4.2-destek') {
    const mmTex = makeRigCanvasTex(vp, 512, 256, (g, w, h) => {
      g.fillStyle = '#081a24'; g.fillRect(0, 0, w, h);
      for (let x = 0; x <= w; x += 16) {
        g.strokeStyle = x % 64 === 0 ? 'rgba(56,189,248,0.34)' : 'rgba(56,189,248,0.10)';
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
      }
      for (let y = 0; y <= h; y += 16) {
        g.strokeStyle = y % 64 === 0 ? 'rgba(56,189,248,0.34)' : 'rgba(56,189,248,0.10)';
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      }
      g.fillStyle = '#7dd3fc'; g.font = '700 18px monospace';
      g.fillText('+A', 12, 28); g.fillText('0', 12, h * 0.5 - 6); g.fillText('−A', 12, h - 14);
      g.fillStyle = '#fbbf24'; g.fillText('Dalga', w - 108, 28);
    });
    if (mmTex) {
      const ov = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(5.18, 2.22)), customMat(vp, { map: mmTex, roughness: 0.62 }));
      ov.position.set(0.1, 1.48, -0.096);
      ov.userData.backingPanel = true;
      root.add(ov);
    }
    const topR = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.42, 0.08, 0.14)), darkSteel);
    topR.position.set(0.1, 2.66, -0.14);
    const botR = topR.clone();
    botR.position.y = 0.30;
    root.add(topR, botR);
    addRiserColumn(vp, root, -2.0, 0, 0.30, -0.14, 0.05);
    addRiserColumn(vp, root, 2.2, 0, 0.30, -0.14, 0.05);
    addRiserColumn(vp, root, -2.69, 0, 1.09, 0.02, 0.06);
    addCoolingFinStack3D(vp, root, 6, 0.025, 0.09, 0.38, 0.062, -2.69, 1.915, 0.02, steel);
    return;
  }

  if (code === 'FİZ.12.1.1-destek') {
    addContactAO(vp, root, 0, 0.004, 0, 1.6, 1.25);
    for (const sx of [-0.44, 0.44]) for (const sz of [-0.34, 0.34]) {
      const b = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 6)), brass);
      b.position.set(sx, 0.155, sz);
      root.add(b);
    }
    for (const sz of [-0.20, 0.20]) {
      const yoke = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 16)), brass);
      yoke.rotation.x = Math.PI / 2;
      yoke.position.set(0, 1.18, sz);
      root.add(yoke);
    }
    addCollarMount3D(vp, root, 0.16, 0.07, -2.32, 0, 0, castIron, 4);
    addCollarMount3D(vp, root, 0.16, 0.07, 2.32, 0, 0, castIron, 4);
    const protTex = makeRigCanvasTex(vp, 448, 256, (g, w, h) => {
      const cx = w * 0.5, cy = h * 0.66;
      g.fillStyle = '#0c1828'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(34,197,94,0.35)'; g.setLineDash([6, 4]); g.lineWidth = 2;
      g.beginPath(); g.moveTo(20, cy); g.lineTo(w - 20, cy); g.stroke();
      g.setLineDash([]);
      g.strokeStyle = 'rgba(245,158,11,0.5)';
      g.beginPath(); g.arc(cx, cy, 130, Math.PI, 0); g.stroke();
      for (let d = -30; d <= 30; d += 10) {
        const a = (d * Math.PI) / 180;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(cx + s * Math.cos(a) * 116, cy - Math.sin(a) * 116);
          g.lineTo(cx + s * Math.cos(a) * 134, cy - Math.sin(a) * 134);
          g.stroke();
        }
      }
      g.textAlign = 'center'; g.fillStyle = '#e2e8f0'; g.font = '700 24px monospace';
      g.fillText('Dönme dengesi', cx, 42);
    });
    addFramedBoard3D(vp, root, 2.85, 1.56, 0.05, protTex, 0, 1.04, -0.78, 0, 0, 0x22c55e);
    addRiserColumn(vp, root, -1.05, 0, 0.26, -0.78, 0.038);
    addRiserColumn(vp, root, 1.05, 0, 0.26, -0.78, 0.038);
    return;
  }

  if (code === 'FİZ.12.2.1-destek') {
    const rTex = makeRigCanvasTex(vp, 96, 512, (g, w, h) => {
      g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#0f172a';
      g.font = 'bold 21px monospace';
      g.fillText('cm', 34, 36);
      for (let cm = 0; cm <= 250; cm += 5) {
        const worldY = SPRING_ZERO_Y - cm * SPRING_SCALE / 100;
        const y = h * (0.5 + (1.32 - worldY) / 2.28);
        const maj = cm % 25 === 0;
        g.fillRect(0, y - 1, maj ? 34 : 18, maj ? 3 : 1.5);
        if (maj) g.fillText(String(cm), 40, y + 7);
      }
    });
    if (rTex) {
      const rf = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.30, 2.28)), customMat(vp, { map: rTex, roughness: 0.4 }));
      rf.position.set(0.18, 1.32, -0.068);
      root.add(rf);
    }
    const plinth = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.92, 0.07, 0.68)), castIron);
    plinth.position.set(1.63, 0.035, 0);
    root.add(plinth);
    addCollarMount3D(vp, root, 0.30, 0.04, -0.55, 0, 0, castIron, 6);
    const bTex = makeRigCanvasTex(vp, 320, 320, (g, w, h) => {
      g.fillStyle = '#0b1628'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(56,189,248,0.18)';
      for (let i = 1; i < 6; i++) {
        const p = (i / 6) * h;
        g.beginPath(); g.moveTo(16, p); g.lineTo(w - 16, p); g.stroke();
      }
      g.textAlign = 'center'; g.fillStyle = '#38bdf8'; g.font = '700 26px monospace';
      g.fillText('Yay deneyi', w * 0.5, 42);
      g.fillStyle = '#94a3b8'; g.font = '600 18px system-ui';
      g.fillText('Hazır Veri Çubukları', w * 0.5, 74);
    });
    addFramedBoard3D(vp, root, 1.98, 2.04, 0.05, bTex, 1.63, 1.12, -0.58, 0, 0, 0x38bdf8);
    return;
  }

  if (code === 'FİZ.12.3.3-destek') {
    addMetricRail3D(vp, root, 6.0, 0.04, 0, 0.38, 30);
    addCollarMount3D(vp, root, 0.16, 0.045, -2.55, 0.13, 0, brass, 6);
    addRiserColumn(vp, root, -2.55, 0.17, 1.07, 0, 0.04);
    const trayTex = makeRigCanvasTex(vp, 384, 192, (g, w, h) => {
      g.fillStyle = '#071b2b'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(56,189,248,0.22)'; g.lineWidth = 1.5;
      for (const sy of [h * 0.35, h * 0.65]) {
        for (let r = 20; r < w; r += 26) {
          g.beginPath(); g.arc(8, sy, r, -Math.PI * 0.45, Math.PI * 0.45); g.stroke();
        }
      }
    });
    const tray = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.56, 0.03, 1.68)), customMat(vp, trayTex ? { map: trayTex, roughness: 0.32, transparent: true, opacity: 0.85 } : { color: 0x071b2b }));
    tray.position.set(0.86, 0.02, 0);
    root.add(tray);
    for (const sz of [-0.85, 0.85]) {
      const lip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.60, 0.06, 0.04)), brass);
      lip.position.set(0.86, 0.03, sz);
      root.add(lip);
    }
    return;
  }

  if (code === 'FİZ.12.4.2-destek') {
    for (const sz of [-0.98, 0.98]) {
      addRiserColumn(vp, root, 0, 0.08, 2.38, sz, 0.055);
      const fin = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.068, 12, 10)), brass);
      fin.position.set(0, 2.44, sz);
      root.add(fin);
    }
    const header = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 0.11, 2.12)), darkSteel);
    header.position.set(0, 2.38, 0);
    const emitBox = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.32, 1.35, 1.82)), castIron);
    emitBox.position.set(-2.82, 0.72, 0);
    root.add(header, emitBox);
    addCoolingFinStack3D(vp, root, 5, 0.03, 0.14, 1.65, 0.058, -2.82, 1.46, 0, steel);
    addCollarMount3D(vp, root, 0.14, 0.05, 2.45, 0, -0.72, castIron, 4);
    addCollarMount3D(vp, root, 0.14, 0.05, 2.45, 0, 0.72, castIron, 4);
    const bTex = makeRigCanvasTex(vp, 512, 224, (g, w, h) => {
      g.fillStyle = '#0b1424'; g.fillRect(0, 0, w, h);
      for (let i = 1; i <= 5; i++) {
        const y = h - (i / 6) * h;
        g.strokeStyle = 'rgba(245,158,11,0.18)';
        g.beginPath(); g.moveTo(48, y); g.lineTo(w - 20, y); g.stroke();
        g.fillStyle = '#fde68a'; g.font = '600 15px monospace'; g.fillText(`${i * 100}`, 8, y + 5);
      }
      g.textAlign = 'center'; g.fillStyle = '#f8fafc'; g.font = '700 22px monospace';
      g.fillText('Foton enerjisi', w * 0.5, 28);
    });
    addFramedBoard3D(vp, root, 5.2, 2.12, 0.06, bTex, 0, 1.14, -1.12, 0, 0, 0xf59e0b);
    return;
  }

  if (code === 'FİZ.12.4.4-destek') {
    const pcbTex = makeRigCanvasTex(vp, 512, 224, (g, w, h) => {
      g.fillStyle = '#09241e'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(34,197,94,0.14)';
      for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y < h; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = '#d97706'; g.lineWidth = 4;
      g.strokeRect(48, 36, w - 96, h - 72);
      g.fillStyle = '#dcfce7'; g.font = '700 18px monospace'; g.textAlign = 'center';
      g.fillText('P (ANOT)  ▷|  N (KATOT)  ·  Si 0,7 V', w * 0.5, h - 14);
    });
    if (pcbTex) {
      const top = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(5.06, 1.98)), customMat(vp, { map: pcbTex, roughness: 0.45, metalness: 0.14 }));
      top.rotation.x = -Math.PI / 2;
      top.position.set(0, 0.144, 0);
      root.add(top);
    }
    for (const sx of [-2.46, 2.46]) for (const sz of [-0.92, 0.92]) {
      addCollarMount3D(vp, root, 0.08, 0.05, sx, 0.14, sz, brass, 4);
    }
    for (const sx of [-0.84, 0.94]) {
      addRiserColumn(vp, root, sx, 0.14, 0.72, 0.15, 0.042);
      const cap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.62, 0.64)), pbrMat(vp, 'copper'));
      cap.position.set(sx, 0.76, 0.15);
      root.add(cap);
    }
    addRiserColumn(vp, root, 0.05, 0.14, 1.56, -0.32, 0.036);
    const arm = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.08, 0.56)), darkSteel);
    arm.position.set(0.05, 1.56, -0.06);
    root.add(arm);
    addRiserColumn(vp, root, 2.08, 0.14, 0.54, -0.35, 0.044);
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
      if (!ctx) return;
      updateFn(vp, ctx, st || {}, Math.min(0.05, Math.max(0, dt || 0)));
    },
    render3D(vp, ctx, st, dt = 0) {
      return this.update3D(vp, ctx, st, dt);
    }
  };
}

export function createTymmSupportRig3D(sim) {
  const code = sim?.code;
  const makeRig = (setupFn, updateFn) => makeBaseRig((vp, st) => {
    const ctx = setupFn(vp, st);
    decorateSupportRig3D(vp, getRoot(vp), code);
    return ctx;
  }, updateFn);

  /* 1. FİZ.9.2.4-destek — İki Vektörün Adım Adım Toplanması */
  if (code === 'FİZ.9.2.4-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.2, 2.8, 0);
      addContactAO(vp, root, 0, 0.004, 0, 4.4, 0.8);
      const bw = 4.2, bh = 2.7, cy = 1.48, cell = 0.155;
      const frame = new THREE.Mesh(vp.track(new THREE.BoxGeometry(bw + 0.16, bh + 0.16, 0.14)), pbrMat(vp, 'steel'));
      frame.position.set(0, cy, -0.06);
      const face = new THREE.Mesh(vp.track(new THREE.BoxGeometry(bw, bh, 0.08)), customMat(vp, { color: 0x0f172a, roughness: 0.72 }));
      face.position.set(0, cy, -0.01);
      const footGeo = vp.track(new THREE.BoxGeometry(0.18, 0.14, 0.72));
      for (const sx of [-1.75, 1.75]) {
        const f = new THREE.Mesh(footGeo, pbrMat(vp, 'castIron'));
        f.position.set(sx, 0.07, 0);
        root.add(f);
      }
      frame.userData.backingPanel = face.userData.backingPanel = true;
      root.add(frame, face);
      const gridMat = customMat(vp, { color: 0x334155, roughness: 0.8 });
      const axisMat = customMat(vp, { color: 0x94a3b8, roughness: 0.45 });
      for (let i = -13; i <= 13; i++) {
        const v = new THREE.Mesh(vp.track(new THREE.BoxGeometry(i === 0 ? 0.022 : 0.009, bh - 0.14, 0.01)), i === 0 ? axisMat : gridMat);
        v.position.set(i * cell, cy, 0.036);
        root.add(v);
      }
      for (let j = -8; j <= 8; j++) {
        const h = new THREE.Mesh(vp.track(new THREE.BoxGeometry(bw - 0.14, j === 0 ? 0.022 : 0.009, 0.01)), j === 0 ? axisMat : gridMat);
        h.position.set(0, cy + j * cell, 0.036);
        root.add(h);
      }
      const origin = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.055, 16, 12)), pbrMat(vp, 'brass'));
      origin.position.set(0, cy, 0.07);
      root.add(origin);
      const vecA = makeArrow(vp, root, 0x38bdf8, 0.036, 0.088);
      const vecB = makeArrow(vp, root, 0x10b981, 0.036, 0.088);
      const vecBGhost = makeArrow(vp, root, 0x10b981, 0.018, 0.05, 0.35);
      const vecR = makeArrow(vp, root, 0xf59e0b, 0.044, 0.105);
      const hud = makeHud(vp, root, [0, 3.22, 0], 2.5, 0.68);
      setCam(vp, 0.25, 1.85, 5.1, 0, 1.5, 0);
      return { cy, cell, vecA, vecB, vecBGhost, vecR, hud };
    }, (vp, c, st) => {
      const THREE = vp.THREE;
      const step = Math.round(clamp(st.stepNo ?? 3, 1, 3));
      const ax = clamp(st.ax ?? 3, -5, 5);
      const ay = clamp(st.ay ?? 1, -4, 4);
      const bx = clamp(st.bx ?? 1, -5, 5);
      const by = clamp(st.by ?? 2, -4, 4);
      const rx = ax + bx, ry = ay + by;
      const s = c.cell, cy = c.cy;
      const toX = (v) => v * s;
      const toY = (v) => cy + v * s;
      setArrow(THREE, c.vecA, 0, cy, 0.10, toX(ax), toY(ay), 0.10);
      if (step === 1) {
        setArrow(THREE, c.vecB, 0, cy, 0.13, toX(bx), toY(by), 0.13);
        c.vecBGhost.visible = false;
        c.vecR.visible = false;
      } else {
        setArrow(THREE, c.vecBGhost, 0, cy, 0.075, toX(bx), toY(by), 0.075);
        setArrow(THREE, c.vecB, toX(ax), toY(ay), 0.13, toX(rx), toY(ry), 0.13);
        c.vecR.visible = step >= 3;
        if (step >= 3) setArrow(THREE, c.vecR, 0, cy, 0.17, toX(rx), toY(ry), 0.17);
      }
      c.hud.show(`ADIM ${step}/3 · UÇ UCA EKLEME`, `R = (${fmt(rx, 0)}, ${fmt(ry, 0)}) br`, `|R| = ${fmt(Math.hypot(rx, ry), 2)} br`, '#f59e0b');
    });
  }

  /* 2. FİZ.9.3.5-destek — Yüzen Bardağa Madenî Para Ekleme */
  if (code === 'FİZ.9.3.5-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 5.8, 2.8, 0);
      addContactAO(vp, root, 0, 0.004, 0, 3.0, 1.8);
      const tw = 2.75, th = 2.55, td = 1.65;
      const pad = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tw + 0.16, 0.12, td + 0.16)), pbrMat(vp, 'castIron'));
      pad.position.y = 0.06;
      const waterMat = customMat(vp, { color: 0x0ea5e9, transparent: true, opacity: 0.26, roughness: 0.12, depthWrite: false });
      const water = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tw - 0.08, 1, td - 0.08)), waterMat);
      const surf = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tw - 0.06, 0.03, td - 0.06)), customMat(vp, { color: 0x7dd3fc, transparent: true, opacity: 0.58, roughness: 0.08 }));
      const glass = new THREE.Mesh(vp.track(new THREE.BoxGeometry(tw, th, td)), customMat(vp, { color: 0xe0f2fe, transparent: true, opacity: 0.14, roughness: 0.06, depthWrite: false }));
      glass.position.y = 0.12 + th * 0.5;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.055, th + 0.04, 0.055)), pbrMat(vp, 'steel'));
        post.position.set(sx * tw * 0.5, 0.12 + th * 0.5, sz * td * 0.5);
        root.add(post);
      }
      root.add(pad, water, surf, glass);
      const cup = new THREE.Group();
      const cupH = 1.05;
      const cupWall = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.40, 0.40, cupH, 28, 1, true)), customMat(vp, { color: 0xf8fafc, transparent: true, opacity: 0.42, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
      cupWall.position.y = cupH * 0.5;
      const cupBot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.40, 0.40, 0.05, 28)), customMat(vp, { color: 0xcbd5e1, transparent: true, opacity: 0.72, roughness: 0.15 }));
      cupBot.position.y = 0.025;
      const cupRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.40, 0.02, 10, 28)), pbrMat(vp, 'steel'));
      cupRim.rotation.x = Math.PI / 2;
      cupRim.position.y = cupH;
      cup.add(cupWall, cupBot, cupRim);
      const coins = [];
      const rimMat = pbrMat(vp, 'brass');
      const coreMat = pbrMat(vp, 'chrome');
      const coinGeo = vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.032, 18));
      const coreGeo = vp.track(new THREE.CylinderGeometry(0.085, 0.085, 0.035, 16));
      for (let i = 0; i < 20; i++) {
        const cg = new THREE.Group();
        cg.add(new THREE.Mesh(coinGeo, rimMat), new THREE.Mesh(coreGeo, coreMat));
        const col = i % 2 === 0 ? -0.15 : 0.15;
        const row = Math.floor(i / 2);
        cg.position.set(col, 0.068 + row * 0.035, (row % 2 === 0 ? 1 : -1) * 0.025);
        cup.add(cg);
        coins.push(cg);
      }
      root.add(cup);
      const arrG = makeArrow(vp, root, 0xef4444, 0.034, 0.082);
      const arrFk = makeArrow(vp, root, 0x14b8a6, 0.034, 0.082);
      const catchX = 2.08;
      const beaker = addBeakerWithFluid(vp, root, catchX, 0, 0, 0.43, 1.08);
      const outletY = 1.74;
      const spout = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.047, 0.047, 1, 18, 1, true)), pbrMat(vp, 'steel'));
      orientCylinderSegment(THREE, spout, tw / 2, outletY, 0, catchX, outletY - 0.2, 0);
      root.add(spout);
      const dropGeo = vp.track(new THREE.SphereGeometry(0.043, 16, 10));
      const dropMat = customMat(vp, {color: 0x0284c7, roughness: 0.12});
      const droplets = Array.from({length: 5}, () => {
        const drop = new THREE.Mesh(dropGeo, dropMat);
        drop.visible = false;
        root.add(drop);
        return drop;
      });
      const hud = makeHud(vp, root, [0, 3.08, 0], 2.75, 0.70);
      setCam(vp, 0.35, 1.95, 5.05, 0, 1.35, 0);
      return { cup, cupH, coins, water, surf, arrG, arrFk, hud, beaker, catchX, outletY, droplets };
    }, (vp, c, st) => {
      const { coins: n, mTotalG: totalG, area, hSubCm: draftCm, fkN: gN, collected, deficit, drops } = floatingCup(st);
      const catchH = collected / 360 * 0.94;
      c.beaker.fluid.scale.y = catchH;
      c.beaker.fluid.position.y = 0.06 + catchH * 0.5;
      c.droplets.forEach((drop, i) => {
        drop.visible = i < drops.length;
        if (drop.visible) drop.position.set(c.catchX, lerp(c.outletY - 0.2, 0.06 + catchH, drops[i]), 0);
      });
      const rScale = Math.sqrt(area / 25);
      const heightScale = 25 / area;
      c.cup.scale.set(rScale, heightScale, rScale);
      for (let i = 0; i < c.coins.length; i++) c.coins[i].visible = i < n;
      const immersed = totalG / 360;
      const waterH = c.outletY - 0.12 - deficit * 0.0012;
      c.water.scale.y = waterH;
      c.water.position.y = 0.12 + waterH * 0.5;
      const surfY = 0.12 + waterH;
      c.surf.position.y = surfY;
      c.cup.position.y = surfY - immersed * c.cupH * heightScale;
      const midY = c.cup.position.y + c.cupH * heightScale * 0.5;
      const size = gN * 0.31;
      setArrow(vp.THREE, c.arrG, -0.78, midY, 0.35, -0.78, midY - size, 0.35);
      setArrow(vp.THREE, c.arrFk, 0.78, midY, 0.35, 0.78, midY + size, 0.35);
      c.hud.show('YÜZME DENGESİ', `m = ${fmt(totalG, 0)} g · h = ${fmt(draftCm, 1)} cm`, `G = ${fmt(gN, 2)} N · Toplanan ${fmt(collected, 0)} mL`, '#14b8a6');
    });
  }

  /* 3. FİZ.9.3.7-destek — İki Kâğıt Arasına Üfleme (Bernoulli) */
  if (code === 'FİZ.9.3.7-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 5.6, 2.8, 0);
      addContactAO(vp, root, 0, 0.004, 0, 2.6, 1.3);
      addRetortStand(vp, root, -1.6, 0, -0.25, 2.75, 1);
      addRetortStand(vp, root, 1.6, 0, -0.25, 2.75, -1);
      const bar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.03, 0.03, 3.3, 12)), pbrMat(vp, 'steel'));
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 2.52, 0);
      const nozzle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.065, 0.42, 18)), pbrMat(vp, 'brass'));
      nozzle.position.set(0, 2.86, 0);
      root.add(bar, nozzle);
      const makeSheet = () => {
        const holder = new THREE.Group();
        const segs = [];
        const mat = customMat(vp, { color: 0xf8fafc, roughness: 0.78, side: THREE.DoubleSide });
        const segGeo = vp.track(new THREE.BoxGeometry(0.025, 0.24, 1.15));
        for (let i = 0; i < 8; i++) {
          const m = new THREE.Mesh(segGeo, mat);
          holder.add(m);
          segs.push(m);
        }
        const clampBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.09, 1.22)), pbrMat(vp, 'darkSteel'));
        holder.add(clampBar);
        holder.position.y = 2.52;
        root.add(holder);
        return { holder, segs };
      };
      const left = makeSheet();
      const right = makeSheet();
      const streams = [];
      const sGeo = vp.track(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8));
      const sMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.75, transparent: true, opacity: 0.8 });
      for (let i = 0; i < 9; i++) {
        const s = new THREE.Mesh(sGeo, sMat);
        root.add(s);
        streams.push(s);
      }
      const pLeft = makeArrow(vp, root, 0xf59e0b, 0.032, 0.078);
      const pRight = makeArrow(vp, root, 0xf59e0b, 0.032, 0.078);
      const gauge = addDialGauge(vp, root, 2.05, 1.15, 0.35, 0.38, -0.2);
      const hud = makeHud(vp, root, [0, 3.42, 0], 2.45, 0.68);
      setCam(vp, 0.2, 1.75, 4.9, 0, 1.45, 0);
      return { left, right, streams, sMat, pLeft, pRight, gauge, hud, phase: 0 };
    }, (vp, c, st, dt) => {
      const v = clamp(st.blowSpeed ?? 10, 0, 18);
      const gapCm = clamp(st.gapCm ?? 6, 2, 10);
      c.phase = (st.t || 0) * (1.2 + v * 0.45);
      const halfGap = 0.22 + (gapCm - 2) * 0.072;
      c.left.holder.position.x = -halfGap;
      c.right.holder.position.x = halfGap;
      const dp = 0.5 * 1.225 * v * v;
      const pullFrac = 1 - paperEndGap(gapCm, v) / gapCm;
      const maxPull = halfGap * pullFrac;
      const flutter = v > 0.5 ? Math.sin(c.phase * 4.5) * 0.018 * (v / 18) : 0;
      for (let i = 0; i < 8; i++) {
        const u = (i + 0.5) / 8;
        const bend = u * u * maxPull + flutter * u;
        const slope = Math.atan(2 * u * maxPull / 1.88);
        c.left.segs[i].position.set(bend, -u * 1.88, 0);
        c.left.segs[i].rotation.z = slope;
        c.right.segs[i].position.set(-bend, -u * 1.88, 0);
        c.right.segs[i].rotation.z = -slope;
      }
      c.sMat.opacity = v > 0.2 ? clamp(0.25 + (v / 18) * 0.68, 0.25, 0.92) : 0;
      for (let i = 0; i < c.streams.length; i++) {
        const s = c.streams[i];
        s.visible = v > 0.2;
        const t = ((i / c.streams.length) + c.phase * 0.25) % 1;
        const lane = ((i % 3) - 1) * Math.max(0.03, (halfGap - maxPull) * 0.45);
        s.position.set(lane, 2.62 - t * 2.25, ((i % 2) - 0.5) * 0.35);
      }
      const arrowLen = 0.18 + pullFrac * 0.65;
      setArrow(vp.THREE, c.pLeft, -halfGap - 0.18 - arrowLen, 1.45, 0.2, -halfGap - 0.1, 1.45, 0.2);
      setArrow(vp.THREE, c.pRight, halfGap + 0.18 + arrowLen, 1.45, 0.2, halfGap + 0.1, 1.45, 0.2);
      c.pLeft.visible = c.pRight.visible = dp > 0 && vp.showVectors !== false;
      setNeedle(c.gauge, dp / 200);
      c.hud.show(dp > 0 ? 'BERNOULLİ ETKİSİ (P_dış > P_iç)' : 'DENGE (P_dış = P_iç)', `v = ${fmt(v, 1)} m/s · ΔP = ${fmt(dp, 1)} Pa`, `Başlangıç aralık: ${fmt(gapCm, 1)} cm`, '#38bdf8');
    });
  }

  /* 4. FİZ.10.1.1-destek — Günlük Hayattan Hareket Grafiği Okuma */
  if (code === 'FİZ.10.1.1-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.8, 2.8, 0);
      const trackLen = 6.0;
      const road = new THREE.Mesh(vp.track(new THREE.BoxGeometry(trackLen, 0.08, 1.2)), customMat(vp, { color: 0x1e293b, roughness: 0.85 }));
      road.position.set(0, 0.04, 0.35);
      root.add(road);
      for (let m = 0; m <= 140; m += 20) {
        const px = -2.75 + (m / 140) * 5.5;
        const tick = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.035, 0.18, 0.06)), pbrMat(vp, 'steel'));
        tick.position.set(px, 0.13, 0.96);
        root.add(tick);
      }
      const flag = new THREE.Group();
      const pole = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 10)), pbrMat(vp, 'brass'));
      pole.position.y = 0.48;
      const banner = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.18, 0.02)), customMat(vp, { color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.35 }));
      banner.position.set(0.14, 0.84, 0);
      flag.add(pole, banner);
      flag.position.set(-2.75, 0.08, -0.15);
      root.add(flag);
      const bike = new THREE.Group();
      const tube = (a, b, width, material) => {
        const m = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(width, width, 1, 10)), material);
        orientCylinderSegment(THREE, m, ...a, ...b, 1);
        bike.add(m);
        return m;
      };
      const rubber = pbrMat(vp, 'rubber'), steel = pbrMat(vp, 'steel');
      const frame = customMat(vp, { color: 0x37a99b, metalness: 0.44, roughness: 0.34 });
      const wheelRadius = 0.19;
      const wheels = [-0.37, 0.37].map(x => {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(vp.track(new THREE.TorusGeometry(wheelRadius, 0.023, 9, 36)), rubber));
        g.add(new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.162, 0.010, 8, 32)), steel));
        for (let i = 0; i < 8; i++) {
          const spoke = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.315, 0.006, 0.008)), steel);
          spoke.rotation.z = i * Math.PI / 8;
          g.add(spoke);
        }
        g.position.set(x, 0.215, 0);
        bike.add(g);
        return g;
      });
      const rear = [-0.37, 0.215, 0], front = [0.37, 0.215, 0];
      const crank = [-0.05, 0.24, 0], saddle = [-0.19, 0.54, 0], bar = [0.24, 0.54, 0];
      for (const [p, q] of [[rear, saddle], [rear, crank], [crank, saddle], [crank, bar], [saddle, bar], [bar, front]]) {
        tube(p, q, 0.025, frame);
      }
      tube(bar, [0.24, 0.63, 0], 0.015, steel);
      tube([0.24, 0.63, -0.13], [0.24, 0.63, 0.13], 0.017, steel);
      tube(saddle, [-0.21, 0.63, 0], 0.015, steel);
      tube([-0.28, 0.63, 0], [-0.14, 0.63, 0], 0.027, rubber);
      bike.position.set(-2.75, 0.08, 0.38);
      root.add(bike);
      const swept = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1, 0.02, 0.24)), customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, transparent: true, opacity: 0.7 }));
      swept.position.set(0, 0.095, 0.38);
      root.add(swept);
      const velArrow = makeArrow(vp, root, 0xf59e0b, 0.032, 0.082);
      const graph = addInstrumentDisplay(vp, root, [0, 1.93, -0.76], 4.67, 2.1);
      const gates = Array.from({ length: 6 }, (_, i) => {
        const bulb = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.039, 0.039, 0.095, 12)),
          customMat(vp, { color: 0x55dbc4, emissive: 0x259381, emissiveIntensity: 0.6 }));
        bulb.position.set(0, 0.16, 0.74);
        root.add(bulb);
        return { t: i * 2, bulb };
      });
      const hud = makeHud(vp, root, [0, 3.50, -0.76], 2.38, 0.69);
      setCam(vp, 0.10, 2.74, 6.73, 0, 1.63, 0);
      return { flag, bike, wheels, wheelRadius, swept, velArrow, graph, gates, hud, skipStudioPerimeter: true };
    }, (vp, c, st) => {
      const v = clamp(st.speed ?? 6, 2, 12);
      const x0 = clamp(st.x0 ?? 10, 0, 20);
      const t = cyclistTime(st);
      const x = x0 + v * t;
      const toX = (m) => -2.75 + (clamp(m, 0, 140) / 140) * 5.5;
      const px0 = toX(x0), px = toX(x);
      c.flag.position.x = px0;
      c.bike.position.x = px;
      for (const wheel of c.wheels) wheel.rotation.z = -(px - px0) / c.wheelRadius;
      const span = px - px0;
      c.swept.visible = span > 0;
      c.swept.scale.x = span;
      c.swept.position.x = (px0 + px) * 0.5;
      setArrow(vp.THREE, c.velArrow, px + 0.33, 0.82, 0.38, px + 0.33 + v * 0.055, 0.82, 0.38);
      for (const { t: gateTime, bulb } of c.gates) {
        bulb.position.x = toX(x0 + v * gateTime);
        bulb.material.emissiveIntensity = Math.abs(gateTime - t) < .35 ? 1.52 : 0.47;
      }
      c.graph.paint([x0, v, t].join('/'), g => {
        const xAxis = 55, yAxis = 179, width = 430, height = 126;
        const gx = seconds => xAxis + seconds * width / 10;
        const gy = meters => yAxis - meters * height / 140;
        g.font = '650 18px system-ui';
        g.fillStyle = '#a6d3cf';
        g.fillText('KONUM – ZAMAN', 20, 34);
        g.strokeStyle = '#698b89';
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i <= 10; i += 2) {
          g.moveTo(gx(i), yAxis);
          g.lineTo(gx(i), yAxis - height);
          g.fillText(String(i), gx(i) - 7, yAxis + 21);
        }
        for (let i = 0; i <= 140; i += 35) {
          g.moveTo(xAxis, gy(i));
          g.lineTo(xAxis + width, gy(i));
          g.fillText(String(i), 17, gy(i) + 4);
        }
        g.stroke();
        g.strokeStyle = '#85deca';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(gx(0), gy(x0));
        g.lineTo(gx(10), gy(x0 + 10 * v));
        g.stroke();
        g.strokeStyle = '#f1c992';
        g.setLineDash([6, 5]);
        g.beginPath();
        g.moveTo(gx(t), yAxis);
        g.lineTo(gx(t), gy(x));
        g.lineTo(xAxis, gy(x));
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = '#ffcc86';
        g.beginPath();
        g.arc(gx(t), gy(x), 5, 0, Math.PI * 2);
        g.fill();
      });
      c.hud.show('DÜZGÜN DOĞRUSAL HAREKET', `x(${fmt(t, 1)} s) = ${fmt(x, 1)} m`, `x₀ = ${fmt(x0, 0)} m · v = ${fmt(v, 1)} m/s`, '#38bdf8');
    });
  }

  /* 5. FİZ.10.3.4-destek — Temel Seri ve Paralel Devre */
  if (code === 'FİZ.10.3.4-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.2, 3.0, 0);
      const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.1, 0.14, 2.35)), customMat(vp, { color: 0x1e293b, roughness: 0.72 }));
      board.position.y = 0.07;
      root.add(board);
      const cells = [];
      for (let i = 0; i < 4; i++) {
        const cg = new THREE.Group();
        const body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.48, 18)), customMat(vp, { color: 0x0f766e, roughness: 0.35, metalness: 0.45 }));
        body.rotation.z = Math.PI / 2;
        const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 18)), pbrMat(vp, 'copper'));
        cap.rotation.z = Math.PI / 2;
        cap.position.x = 0.24;
        cg.add(body, cap);
        cg.position.set(-1.95 + i * 0.0, 0.32, -0.66 + i * 0.44);
        root.add(cg);
        cells.push(cg);
      }
      const makeLoad = (colorHex) => {
        const g = new THREE.Group();
        const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.92, 0.16, 0.56)), pbrMat(vp, 'darkSteel'));
        base.position.y = 0.08;
        const res = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 16)), customMat(vp, { color: colorHex, roughness: 0.42 }));
        res.rotation.z = Math.PI / 2;
        res.position.set(0, 0.28, 0.14);
        const sock = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.12, 0.14, 0.16, 16)), pbrMat(vp, 'brass'));
        sock.position.set(0, 0.24, -0.11);
        const bulbMat = customMat(vp, { color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.1, transparent: true, opacity: 0.88, roughness: 0.16 });
        const bulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.22, 18, 14)), bulbMat);
        bulb.position.set(0, 0.50, -0.11);
        g.add(base, res, sock, bulb);
        root.add(g);
        return { g, res, bulbMat };
      };
      const load1 = makeLoad(0x38bdf8);
      const load2 = makeLoad(0xa78bfa);
      const seriesWires = new THREE.Group();
      addJumperCable(vp, seriesWires, [-1.6, 0.28, 0.4], [-0.7, 0.24, 0.2], 0.12, 0xef4444);
      addJumperCable(vp, seriesWires, [0.2, 0.24, 0.2], [0.75, 0.24, 0.2], 0.10, 0xf59e0b);
      addJumperCable(vp, seriesWires, [1.65, 0.24, 0.2], [-1.6, 0.28, -0.55], 0.16, 0x3b82f6);
      const parallelWires = new THREE.Group();
      addJumperCable(vp, parallelWires, [-1.6, 0.28, 0.48], [0.05, 0.24, 0.55], 0.12, 0xef4444);
      addJumperCable(vp, parallelWires, [-1.6, 0.28, 0.22], [0.05, 0.24, -0.50], 0.12, 0xef4444);
      addJumperCable(vp, parallelWires, [0.95, 0.24, 0.55], [1.85, 0.28, 0.0], 0.12, 0x3b82f6);
      addJumperCable(vp, parallelWires, [0.95, 0.24, -0.50], [1.85, 0.28, 0.0], 0.12, 0x3b82f6);
      addJumperCable(vp, parallelWires, [1.85, 0.28, 0.0], [-1.6, 0.28, -0.62], 0.14, 0x3b82f6);
      root.add(seriesWires, parallelWires);
      const ammeter = addDialGauge(vp, root, 2.02, 0.78, -0.65, 0.36, -0.25);
      const hud = makeHud(vp, root, [0, 2.05, -0.95], 2.65, 0.70);
      setCam(vp, 0.25, 2.95, 4.95, 0, 0.45, 0);
      return { cells, load1, load2, seriesWires, parallelWires, ammeter, hud };
    }, (vp, c, st) => {
      const parallel = st.conn === 'parallel';
      const nCells = Math.round(clamp(st.cells ?? 2, 1, 4));
      const r1 = clamp(st.r1 ?? 4, 2, 12);
      const r2 = clamp(st.r2 ?? 6, 2, 12);
      const { v: V, rEq: req, iTot, i1, i2 } = solveSimpleCircuit(st.conn, nCells, r1, r2);
      const p1 = i1 * i1 * r1;
      const p2 = i2 * i2 * r2;
      for (let i = 0; i < 4; i++) c.cells[i].visible = i < nCells;
      c.seriesWires.visible = !parallel;
      c.parallelWires.visible = parallel;
      if (parallel) {
        c.load1.g.position.set(0.50, 0.14, 0.52);
        c.load2.g.position.set(0.50, 0.14, -0.52);
      } else {
        c.load1.g.position.set(-0.25, 0.14, 0.18);
        c.load2.g.position.set(1.20, 0.14, 0.18);
      }
      c.load1.res.scale.set(0.75 + r1 * 0.05, 1, 0.75 + r1 * 0.05);
      c.load2.res.scale.set(0.75 + r2 * 0.05, 1, 0.75 + r2 * 0.05);
      c.load1.bulbMat.emissiveIntensity = clamp(p1 * 0.24, 0.08, 2.2);
      c.load2.bulbMat.emissiveIntensity = clamp(p2 * 0.24, 0.08, 2.2);
      setNeedle(c.ammeter, iTot / 24);
      c.hud.show(parallel ? 'PARALEL BAĞLI DEVRE' : 'SERİ BAĞLI DEVRE', `V = ${fmt(V, 1)} V · R_eş = ${fmt(req, 2)} Ω`, `I_top = ${fmt(iTot, 2)} A`, parallel ? '#22c55e' : '#38bdf8');
    });
  }

  /* 6. FİZ.10.4.2-destek — Milimetrik Kâğıtta Dalga Boyu ve Genlik */
  if (code === 'FİZ.10.4.2-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.4, 2.6, 0);
      const cy = 1.48, xStart = -2.35, span = 4.9;
      const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.3, 2.35, 0.08)), customMat(vp, { color: 0x0f172a, roughness: 0.75 }));
      board.position.set(0.1, cy, -0.14);
      board.userData.backingPanel = true;
      const eq = new THREE.Mesh(vp.track(new THREE.BoxGeometry(span, 0.018, 0.015)), customMat(vp, { color: 0x64748b }));
      eq.position.set(0.1, cy, -0.07);
      root.add(board, eq);
      const gridMat = customMat(vp, { color: 0x1e3a4c });
      for (let i = 0; i <= 12; i++) {
        const g = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.01, 2.15, 0.01)), gridMat);
        g.position.set(xStart + (i / 12) * span, cy, -0.09);
        root.add(g);
      }
      const motor = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.78, 0.42)), pbrMat(vp, 'castIron'));
      motor.position.set(xStart - 0.34, cy, 0.02);
      const piston = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.085, 16, 12)), pbrMat(vp, 'brass'));
      root.add(motor, piston);
      const beads = [];
      const bGeo = vp.track(new THREE.SphereGeometry(0.052, 12, 10));
      const bMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.55, roughness: 0.25 });
      for (let i = 0; i < 48; i++) {
        const b = new THREE.Mesh(bGeo, bMat);
        root.add(b);
        beads.push(b);
      }
      const lamArr = makeArrow(vp, root, 0xf59e0b, 0.024, 0.065);
      const ampArr = makeArrow(vp, root, 0x10b981, 0.024, 0.065);
      const pinGeo = vp.track(new THREE.CylinderGeometry(0.014, 0.014, 1.95, 8));
      const pinMat = customMat(vp, { color: 0xf59e0b, transparent: true, opacity: 0.6 });
      const pin1 = new THREE.Mesh(pinGeo, pinMat);
      const pin2 = new THREE.Mesh(pinGeo, pinMat);
      root.add(pin1, pin2);
      // The thin zero-phase reference matches the fixed trace on the 2D grid.
      const reference = vp.track(new THREE.BufferGeometry());
      reference.setAttribute('position', new THREE.BufferAttribute(new Float32Array(193 * 3), 3));
      const trace = new THREE.Line(reference, vp.track(new THREE.LineBasicMaterial({
        color: 0x8acbe7, transparent: true, opacity: .58, toneMapped: false
      })));
      trace.frustumCulled = false;
      root.add(trace);
      const hud = makeHud(vp, root, [0.1, 3.05, 0], 2.65, 0.68);
      setCam(vp, 0.1, 1.75, 5.2, 0.1, 1.45, 0);
      return { cy, xStart, span, piston, beads, reference, lamArr, ampArr, pin1, pin2, hud, phase: 0 };
    }, (vp, c, st, dt) => {
      const lam = clamp(st.lambdaCm ?? 4, 2, 8);
      const amp = clamp(st.ampCm ?? 2, 0.5, 3);
      const freq = clamp(st.freqHz ?? 2, 0.5, 4);
      c.phase = (st.t || 0) * freq * 2 * Math.PI;
      const lamU = lam * c.span / 12;
      const ampU = amp * 0.27;
      if (c.lastLam !== lam || c.lastAmp !== amp) {
        const points = c.reference.attributes.position;
        for (let i=0; i<points.count; i++) {
          const x = i * c.span / (points.count-1);
          points.setXYZ(i, c.xStart + x, c.cy + ampU * Math.cos(2*Math.PI*x/lamU), .01);
        }
        points.needsUpdate = true;
        c.lastLam = lam;
        c.lastAmp = amp;
      }
      for (let i = 0; i < c.beads.length; i++) {
        const x = (i / (c.beads.length - 1)) * c.span;
        const y = c.cy + ampU * Math.cos((2 * Math.PI * x) / lamU - c.phase);
        c.beads[i].position.set(c.xStart + x, y, 0.06);
      }
      c.piston.position.set(c.xStart, c.cy + ampU * Math.cos(c.phase), 0.06);
      const c1 = c.xStart;
      const c2 = Math.min(c.xStart + c.span, c1 + lamU);
      c.pin1.position.set(c1, c.cy, 0.0);
      c.pin2.position.set(c2, c.cy, 0.0);
      const topY = c.cy + ampU + 0.18;
      setArrow(vp.THREE, c.lamArr, c1, topY, 0.12, c2, topY, 0.12);
      setArrow(vp.THREE, c.ampArr, c1, c.cy, 0.14, c1, c.cy + ampU, 0.14);
      c.hud.show('ENİNE DALGA ÖLÇÜMÜ', `λ = ${fmt(lam, 1)} cm · A = ${fmt(amp, 1)} cm`, `f = ${fmt(freq, 1)} Hz · v = ${fmt(lam * freq, 1)} cm/s`, '#38bdf8');
    });
  }

  /* 7. FİZ.11.1.3-destek — Özel Üçgenlerle Vektör Bileşenleri */
  if (code === 'FİZ.11.1.3-destek') {
    return makeBaseRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 5.8, 2.6, 0);
      const ox = -1.35, oy = 0.45;
      const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.1, 2.75, 0.1)), pbrMat(vp, 'darkSteel', 0x264546));
      board.position.set(0, 1.48, -0.06);
      board.userData.backingPanel = true;
      const brassMat = pbrMat(vp, 'brass');
      const steelMat = pbrMat(vp, 'steel');
      const castIronMat = pbrMat(vp, 'castIron');
      // Machined perimeter bezel & 4 corner hex bolts
      const frameHGeo = vp.track(new THREE.BoxGeometry(4.18, 0.055, 0.13));
      const frameVGeo = vp.track(new THREE.BoxGeometry(0.055, 2.82, 0.13));
      for (const fy of [0.10, 2.86]) {
        const fh = new THREE.Mesh(frameHGeo, castIronMat);
        fh.position.set(0, fy, -0.06);
        root.add(fh);
      }
      for (const fx of [-2.06, 2.06]) {
        const fv = new THREE.Mesh(frameVGeo, castIronMat);
        fv.position.set(fx, 1.48, -0.06);
        root.add(fv);
      }
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 6));
      boltGeo.rotateX(Math.PI / 2);
      for (const bx of [-1.96, 1.96]) {
        for (const by of [0.22, 2.74]) {
          const bt = new THREE.Mesh(boltGeo, brassMat);
          bt.position.set(bx, by, 0.01);
          root.add(bt);
        }
      }
      const lengths = 0.044;
      const etched = new THREE.Group();
      const ruleGeo = vp.track(new THREE.BoxGeometry(2.2, 0.006, 0.006));
      const etchMat = customMat(vp, { color: 0x708e86, transparent: true, opacity: 0.60 });
      for (let i = 1; i <= 5; i++) {
        const y = oy + i * 10 * lengths;
        const x = ox + i * 10 * lengths;
        const horizontal = new THREE.Mesh(ruleGeo, etchMat);
        horizontal.position.set(ox + 1.1, y, 0.006);
        const vertical = new THREE.Mesh(ruleGeo, etchMat);
        vertical.rotation.z = Math.PI / 2;
        vertical.position.set(x, oy + 1.1, 0.006);
        etched.add(horizontal, vertical);
      }
      for (const x of [-1.58, 1.58]) {
        addCollarMount3D(vp, root, 0.14, 0.055, x, 0.026, -0.06, castIronMat, 4);
      }
      root.add(etched);
      const xAx = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.5, 0.028, 0.024)), steelMat);
      xAx.position.set(0.25, oy, 0.01);
      const yAx = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.028, 2.3, 0.024)), steelMat);
      yAx.position.set(ox, oy + 1.1, 0.01);
      // Axis arrow tips & brass bearing pivot hub at origin
      const coneGeo = vp.track(new THREE.ConeGeometry(0.052, 0.14, 14));
      const xTip = new THREE.Mesh(coneGeo, steelMat);
      xTip.rotation.z = -Math.PI / 2;
      xTip.position.set(2.04, oy, 0.01);
      const yTip = new THREE.Mesh(coneGeo, steelMat);
      yTip.position.set(ox, oy + 2.28, 0.01);
      const pivotHub = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.095, 0.105, 0.07, 20)), brassMat);
      pivotHub.rotation.x = Math.PI / 2;
      pivotHub.position.set(ox, oy, 0.035);
      const pivotCap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.048, 14, 12)), steelMat);
      pivotCap.position.set(ox, oy, 0.075);
      const arc = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.68, 0.024, 10, 32, Math.PI / 2)), brassMat);
      arc.position.set(ox, oy, 0.03);
      // Degree tick pins along the brass protractor arc (15°, 30°, 45°, 60°, 75°)
      const tickGeo = vp.track(new THREE.BoxGeometry(0.014, 0.08, 0.02));
      for (const deg of [15, 30, 45, 60, 75]) {
        const rad = (deg * Math.PI) / 180;
        const tk = new THREE.Mesh(tickGeo, deg % 30 === 0 ? brassMat : steelMat);
        tk.position.set(ox + Math.cos(rad) * 0.68, oy + Math.sin(rad) * 0.68, 0.035);
        tk.rotation.z = rad - Math.PI / 2;
        root.add(tk);
      }
      root.add(board, xAx, yAx, xTip, yTip, pivotHub, pivotCap, arc);
      const vecF = makeArrow(vp, root, 0xf59e0b, 0.045, 0.105);
      const vecFx = makeArrow(vp, root, 0x38bdf8, 0.038, 0.088);
      const vecFy = makeArrow(vp, root, 0x10b981, 0.038, 0.088);
      const dropV = makeSeg(vp, root, 0x10b981, 0.016, 0.48);
      const dropH = makeSeg(vp, root, 0x38bdf8, 0.016, 0.48);
      const sq = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 0.16, 0.02)), customMat(vp, { color: 0xfef08a, transparent: true, opacity: 0.42 }));
      root.add(sq);
      const cursorGeo = vp.track(new THREE.BoxGeometry(0.08, 0.14, 0.07));
      const xCursor = new THREE.Mesh(cursorGeo, customMat(vp, { color: 0x83cddb, roughness: 0.38 }));
      const yCursor = new THREE.Mesh(cursorGeo, customMat(vp, { color: 0x80d6b1, roughness: 0.38 }));
      yCursor.rotation.z = Math.PI / 2;
      root.add(xCursor, yCursor);
      const hud = makeHud(vp, root, [0, 3.22, 0], 2.55, 0.68);
      setCam(vp, 0.2, 1.75, 5.0, 0, 1.45, 0);
      return { ox, oy, scale: lengths, vecF, vecFx, vecFy, dropV, dropH, sq, hud, xCursor, yCursor, skipStudioPerimeter: true };
    }, (vp, c, st) => {
      const { angle: { deg: ang }, mag, fx, fy } = sim.vectorComponents(st);
      const sc = c.scale;
      const ex = c.ox + fx * sc;
      const ey = c.oy + fy * sc;
      setArrow(vp.THREE, c.vecF, c.ox, c.oy, 0.12, ex, ey, 0.12);
      setArrow(vp.THREE, c.vecFx, c.ox, c.oy, 0.08, ex, c.oy, 0.08);
      setArrow(vp.THREE, c.vecFy, c.ox, c.oy, 0.08, c.ox, ey, 0.08);
      setSeg(vp.THREE, c.dropV, ex, c.oy, 0.05, ex, ey, 0.05);
      setSeg(vp.THREE, c.dropH, c.ox, ey, 0.05, ex, ey, 0.05);
      const squareScale = Math.min(1, fx * sc * 2.8, fy * sc * 2.8);
      c.sq.scale.set(squareScale, squareScale, 1);
      c.sq.position.set(ex - 0.08 * squareScale, c.oy + 0.08 * squareScale, 0.03);
      c.xCursor.position.set(ex, c.oy - 0.08, 0.05);
      c.yCursor.position.set(c.ox - 0.08, ey, 0.05);
      c.hud.show(`ÖZEL ÜÇGEN · θ = ${fmt(ang, 0)}°`, `Fₓ = ${fmt(fx, 1)} N · Fᵧ = ${fmt(fy, 1)} N`, `|F| = ${fmt(mag, 0)} N`, '#f59e0b');
    });
  }

  /* 8. FİZ.11.1.4-destek — Tek Cisimde Newton Yasaları ve Sürtünme */
  if (code === 'FİZ.11.1.4-destek') {
    return makeBaseRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.4, 2.8, 0);
      const surfMat = customMat(vp, { color: 0x64748b, roughness: 0.6 });
      const surf = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.10, 1.55)), surfMat);
      surf.position.y = 0.05;
      root.add(surf);
      const crate = addCalibratedMass(vp, root, 0, 0.10, 0, 0.85, 0.62, 0.72, 0x3b82f6);
      crate.group.position.x = -1.05;
      const mountMat = pbrMat(vp, 'darkSteel', 0x3c6460);
      const support = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.72, 0.20, 1.68)), mountMat);
      support.position.set(0, -0.10, 0);
      root.add(support);
      const rollGeo = vp.track(new THREE.CylinderGeometry(0.065, 0.065, 0.28, 18));
      const rolls = [-2.28, -1.14, 0, 1.14, 2.28].map(x => {
        const roll = new THREE.Group();
        const cylinder = new THREE.Mesh(rollGeo, pbrMat(vp, 'steel'));
        cylinder.rotation.x = Math.PI / 2;
        const spoke = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.014, 0.006)), mountMat);
        spoke.position.z = 0.144;
        roll.add(cylinder, spoke);
        roll.position.set(x, -0.085, 0.80);
        root.add(roll);
        return roll;
      });
      const fiducialGeo = vp.track(new THREE.BoxGeometry(0.024, 0.005, 0.22));
      const fiducials = Array.from({ length: 15 }, () => {
        const marker = new THREE.Mesh(fiducialGeo, pbrMat(vp, 'steel'));
        root.add(marker);
        return marker;
      });
      const thresholdScale = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.60, 0.034, 0.15)), pbrMat(vp, 'ruler'));
      thresholdScale.position.set(1.2, 0.14, 0.65);
      const pointerGeo = vp.track(new THREE.BoxGeometry(0.026, 0.043, 0.10));
      const threshold = new THREE.Mesh(pointerGeo, pbrMat(vp, 'brass'));
      const forceNeedle = new THREE.Mesh(pointerGeo, customMat(vp, { color: 0x89ceb9 }));
      root.add(thresholdScale, threshold, forceNeedle);
      const spring = makeHelixSpring(vp, 8, 0.095, 0.018, 0xe2e8f0);
      spring.rotation.z = -Math.PI / 2;
      root.add(spring);
      const fPullA = makeArrow(vp, root, 0x10b981, 0.038, 0.09);
      const fFricA = makeArrow(vp, root, 0xef4444, 0.038, 0.09);
      const fNormA = makeArrow(vp, root, 0x38bdf8, 0.032, 0.078);
      const fGravA = makeArrow(vp, root, 0x94a3b8, 0.032, 0.078);
      const accA = makeArrow(vp, root, 0xf59e0b, 0.034, 0.082);
      const hud = makeHud(vp, root, [0, 2.45, -0.45], 2.65, 0.70);
      setCam(vp, 0.15, 2.05, 5.2, 0, 0.9, 0);
      return { surfMat, crate, spring, fPullA, fFricA, fNormA, fGravA, accA, hud, rolls, fiducials,
        threshold, forceNeedle, skipStudioPerimeter: true };
    }, (vp, c, st) => {
      const { m, fp: fPull, mu, nForce: N, fMax, moving: moves, fs: fFric, acc } = solveHorizontalPull(st);
      const tMu = mu / 0.6;
      c.surfMat.color.setRGB(lerp(0.56, 0.58, tMu), lerp(0.79, 0.36, tMu), lerp(0.92, 0.25, tMu));
      const sc = 0.72 + (m / 10) * 0.58;
      c.crate.group.scale.setScalar(sc);
      const t = moves ? (st.t || 0) * (0.55 + 0.15 * acc) : 0;
      c.rolls.forEach(roll => { roll.rotation.z = -t * 12; });
      c.fiducials.forEach((mark, i) => mark.position.set(-2.68 + ((i * 0.36 + t) % 5.4), 0.103, 0.51));
      c.threshold.position.set(0.45 + fMax * 0.01875, 0.181, 0.70);
      c.forceNeedle.position.set(0.45 + fPull * 0.01875, 0.183, 0.60);
      const cx = c.crate.group.position.x;
      const midY = 0.10 + 0.32 * sc;
      const halfW = 0.44 * sc;
      const forceScale = 0.014;
      const pullLen = fPull * forceScale;
      const sprLen = 0.35 + (fPull / 80) * 0.75;
      c.spring.position.set(cx + halfW + sprLen * 0.5, midY, 0);
      c.spring.scale.set(1, sprLen, 1);
      setArrow(vp.THREE, c.fPullA, cx + halfW, midY, 0.24, cx + halfW + pullLen, midY, 0.24);
      setArrow(vp.THREE, c.fFricA, cx - halfW, 0.22, 0.24, cx - halfW - fFric * forceScale, 0.22, 0.24);
      const nLen = N * forceScale;
      // Equal and opposite vertical forces, offset laterally for legibility.
      setArrow(vp.THREE, c.fNormA, cx-0.16, 0.12, 0.52, cx-0.16, 0.12+nLen, 0.52);
      setArrow(vp.THREE, c.fGravA, cx+0.16, 0.12+nLen, 0.52, cx+0.16, 0.12, 0.52);
      c.accA.visible = moves;
      if (moves) setArrow(vp.THREE, c.accA, cx - 0.3, 0.10 + 0.86 * sc, 0.26, cx - 0.3 + clamp(acc * 0.12, 0.3, 1.3), 0.10 + 0.86 * sc, 0.26);
      c.hud.show(moves ? 'İVMELİ HAREKET' : 'STATİK DENGE (DURGUN)', `Çekme ${fmt(fPull, 0)} N · Sürtünme ${fmt(fFric, 1)} N`, `a = ${fmt(acc, 2)} m/s² · μ = ${fmt(mu, 2)}`, moves ? '#10b981' : '#f59e0b');
    });
  }

  /* 9. FİZ.11.3.4-destek — Hazır Modelde Küresel Ayna ve Mercek */
  if (code === 'FİZ.11.3.4-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.6, 2.6, 0);
      const axY = 1.25;
      const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.0, 0.12, 0.32)), pbrMat(vp, 'steel'));
      rail.position.y = 0.06;
      const railSlot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.96, 0.02, 0.08)), pbrMat(vp, 'darkSteel'));
      railSlot.position.y = 0.125;
      [-2.82, 2.82].forEach((rx) => {
        const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.34, 0.08, 0.56)), pbrMat(vp, 'castIron'));
        foot.position.set(rx, 0.04, 0);
        const knob = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12)), pbrMat(vp, 'brass'));
        knob.position.set(rx, 0.14, 0.20);
        root.add(foot, knob);
      });
      for (let i = -5; i <= 5; i++) {
        const tick = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.014, 0.012, 0.12)), pbrMat(vp, i % 2 === 0 ? 'brass' : 'darkSteel'));
        tick.position.set(i * 0.52, 0.126, 0.10);
        root.add(tick);
      }
      const axis = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.8, 0.016, 0.016)), customMat(vp, { color: 0x64748b }));
      axis.position.y = axY;
      root.add(rail, railSlot, axis);
      const lensGrp = addOpticsLens(vp, root, true, 0.82, axY);
      const mirrorGrp = new THREE.Group();
      addOpticalPost(vp, mirrorGrp, 0, 0.12, 0, axY - 0.82);
      const profile = Array.from({ length: 19 }, (_, i) => {
        const y = 0.79 * i / 18;
        return new THREE.Vector2(y, sphericalMirrorSurface(-0.85, y));
      });
      const mArc = new THREE.Mesh(vp.track(new THREE.LatheGeometry(profile, 40)),
        customMat(vp, { color: 0xc3e3ee, roughness: 0.13, metalness: 0.71, side: THREE.DoubleSide }));
      mArc.rotation.z = -Math.PI / 2;
      mArc.position.set(0, axY, 0);
      const mRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.80, 0.026, 12, 36)), pbrMat(vp, 'brass'));
      mRim.rotation.y = Math.PI / 2;
      mRim.position.set(-0.20, axY, 0);
      mirrorGrp.add(mArc, mRim);
      root.add(mirrorGrp);
      const pinGeo = vp.track(new THREE.SphereGeometry(0.055, 14, 12));
      const fPinL = new THREE.Mesh(pinGeo, pbrMat(vp, 'brass'));
      const fPinR = new THREE.Mesh(pinGeo, pbrMat(vp, 'brass'));
      const mPinL = new THREE.Mesh(pinGeo, customMat(vp, { color: 0x38bdf8 }));
      root.add(fPinL, fPinR, mPinL);
      const objArr = makeArrow(vp, root, 0xfb923c, 0.038, 0.09);
      const imgReal = makeArrow(vp, root, 0x14b8a6, 0.038, 0.09, 0.96);
      const imgVirt = makeArrow(vp, root, 0xf59e0b, 0.038, 0.09, 0.55);
      const ray1a = makeSeg(vp, root, 0xfbbf24, 0.017, 0.85);
      const ray1b = makeSeg(vp, root, 0xfbbf24, 0.017, 0.78);
      const ray2a = makeSeg(vp, root, 0x39c4db, 0.017, 0.85);
      const ray2b = makeSeg(vp, root, 0x39c4db, 0.017, 0.78);
      const displayMat = customMat(vp, { color: 0x8ec9bf, transparent: true, opacity: 0.39, depthWrite: false });
      const screen = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.037, 1.05, 0.79)), displayMat);
      const screenFoot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.26, 0.11, 0.76)), pbrMat(vp, 'darkSteel'));
      const column = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.031, 0.036, 0.57, 14)), pbrMat(vp, 'brass'));
      const dashed = [0, 1].map(() => {
        const geometry = vp.track(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)]));
        const line = new THREE.Line(geometry, vp.track(new THREE.LineDashedMaterial({
          color: 0xc6a0e9, dashSize: 0.09, gapSize: 0.055, depthWrite: false
        })));
        line.frustumCulled = false;
        root.add(line);
        return line;
      });
      root.add(screen, screenFoot, column);

      const hud = makeHud(vp, root, [0, 2.55, -0.35], 2.65, 0.68);
      setCam(vp, -1.4, 2.93, 5.8, 0, 1.05, 0);
      return { axY, lensGrp, mirrorGrp, fPinL, fPinR, mPinL, objArr, imgReal, imgVirt, ray1a, ray1b, ray2a, ray2b, screen, screenFoot, column, dashed, hud, skipStudioPerimeter: true };
    }, (vp, c, st) => {
      const isLens = st.optic === 'lens';
      const { k, focal: f } = opticalPosition(st);
      const dO = k * f;
      const { dImg: dI, magnification: mag, isReal } = solveOptics(f, dO);
      const sc = Math.min(0.037, 2.8 / Math.max(dO, Math.abs(dI)));
      const fU = f * sc;
      const objX = -dO * sc;
      const imgX = (isLens ? dI : -dI) * sc;
      const hO = Math.min(0.33, 0.92 / Math.abs(mag));
      const hI = hO * mag;
      c.lensGrp.visible = isLens;
      c.mirrorGrp.visible = !isLens;
      c.fPinL.position.set(-fU, c.axY, 0);
      c.fPinR.position.set(fU, c.axY, 0);
      c.fPinR.visible = isLens;
      c.mPinL.position.set(-2 * fU, c.axY, 0);
      setArrow(vp.THREE, c.objArr, objX, c.axY, 0, objX, c.axY + hO, 0);
      c.imgReal.visible = isReal;
      c.imgVirt.visible = !isReal;
      setArrow(vp.THREE, isReal ? c.imgReal : c.imgVirt, imgX, c.axY, 0, imgX, c.axY + hI, 0);
      const yO = c.axY + hO, yI = c.axY + hI;
      setSeg(vp.THREE, c.ray1a, objX, yO, 0, 0, yO, 0);
      setSeg(vp.THREE, c.ray2a, objX, yO, 0, 0, c.axY, 0);
      const emergingSide = isLens ? 1 : -1;
      const outgoingX = isReal ? imgX : emergingSide * Math.min(2.55, Math.abs(imgX) * 1.24);
      const firstY = yO + outgoingX * (yI - yO) / imgX;
      const secondY = c.axY + outgoingX * (yI - c.axY) / imgX;
      setSeg(vp.THREE, c.ray1b, 0, yO, 0, outgoingX, firstY, 0);
      setSeg(vp.THREE, c.ray2b, 0, c.axY, 0, outgoingX, secondY, 0);
      c.dashed.forEach((line, i) => {
        line.visible = !isReal;
        if (isReal) return;
        const position = line.geometry.attributes.position;
        position.setXYZ(0, 0, i === 0 ? yO : c.axY, 0);
        position.setXYZ(1, imgX, yI, 0);
        position.needsUpdate = true;
        line.computeLineDistances();
      });
      c.screen.visible = c.screenFoot.visible = c.column.visible = isReal;
      if (isReal) {
        c.screen.position.set(imgX, c.axY - 0.12, 0);
        c.screenFoot.position.set(imgX, 0.15, 0);
        c.column.position.set(imgX, 0.46, 0);
      }
      c.hud.show(isLens ? 'İNCE KENARLI MERCEK' : 'ÇUKUR AYNA GÖRÜNTÜSÜ', `d_c = ${fmt(dO, 1)} cm · d_g = ${fmt(dI, 1)} cm`, `m = ${fmt(mag, 2)}× (${isReal ? 'Gerçek, Ters' : 'Sanal, Düz'})`, isReal ? '#14b8a6' : '#f59e0b');
    });
  }

  /* 10. FİZ.12.1.1-destek — Dik Kuvvetle Tork ve Kütle Merkezi */
  if (code === 'FİZ.12.1.1-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.2, 2.6, 0);
      const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.1, 0.14, 0.9)), pbrMat(vp, 'castIron'));
      base.position.y = 0.07;
      const wedge = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.42, 1.05, 3)), pbrMat(vp, 'steel'));
      wedge.rotation.y = Math.PI / 6;
      wedge.position.y = 0.66;
      const jewelMat = customMat(vp, { color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.4 });
      const jewel = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.095, 16, 12)), jewelMat);
      jewel.position.set(0, 1.18, 0.24);
      root.add(base, wedge, jewel);
      const pivot = new THREE.Group();
      pivot.position.y = 1.22;
      const beam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.8, 0.14, 0.34)), pbrMat(vp, 'walnut'));
      pivot.add(beam);
      for (let i = -5; i <= 5; i++) {
        if (i === 0) continue;
        const peg = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 10)), pbrMat(vp, 'brass'));
        peg.position.set(i * 0.44, 0.03, 0);
        pivot.add(peg);
      }
      const leftM = addCalibratedMass(vp, pivot, -1.32, 0.07, 0, 0.38, 0.42, 0.34, 0x3b82f6);
      const rightM = addCalibratedMass(vp, pivot, 0.88, 0.07, 0, 0.38, 0.42, 0.34, 0xef4444);
      const arrL = makeArrow(vp, pivot, 0x3b82f6, 0.032, 0.078);
      const arrR = makeArrow(vp, pivot, 0xef4444, 0.032, 0.078);
      root.add(pivot);
      const hud = makeHud(vp, root, [0, 2.75, -0.35], 2.65, 0.68);
      setCam(vp, 0, 1.85, 5.4, 0, 1.2, 0);
      return { pivot, leftM, rightM, arrL, arrR, jewelMat, hud };
    }, (vp, c, st) => {
      const fL = clamp(st.fLeft ?? 20, 5, 40);
      const dL = clamp(st.dLeft ?? 3, 1, 5);
      const fR = clamp(st.fRight ?? 30, 5, 40);
      const dR = clamp(st.dRight ?? 2, 1, 5);
      const tL = fL * dL;
      const tR = fR * dR;
      const net = tR - tL;
      const balanced = Math.abs(net) < 0.25;
      c.pivot.rotation.z = clamp(-net / 160, -0.32, 0.32);
      const xL = -dL * 0.44, xR = dR * 0.44;
      c.leftM.group.position.x = xL;
      c.rightM.group.position.x = xR;
      c.leftM.group.scale.set(0.8 + fL * 0.01, 0.55 + fL * 0.025, 0.8 + fL * 0.01);
      c.rightM.group.scale.set(0.8 + fR * 0.01, 0.55 + fR * 0.025, 0.8 + fR * 0.01);
      setArrow(vp.THREE, c.arrL, xL, -0.07, 0.22, xL, -0.15 - fL * 0.02, 0.22);
      setArrow(vp.THREE, c.arrR, xR, -0.07, 0.22, xR, -0.15 - fR * 0.02, 0.22);
      c.jewelMat.color.setHex(balanced ? 0x22c55e : 0xf59e0b);
      c.jewelMat.emissive.setHex(balanced ? 0x22c55e : 0xf59e0b);
      c.hud.show(balanced ? 'TORK DENGESİ SAĞLANDI' : (net > 0 ? 'SAAT YÖNÜNDE DÖNER' : 'SAAT YÖNÜ TERSİNE DÖNER'), `τ_sol = ${fmt(tL, 0)} N·m · τ_sağ = ${fmt(tR, 0)} N·m`, `τ_net = ${fmt(Math.abs(net), 0)} N·m`, balanced ? '#22c55e' : '#f59e0b');
    });
  }

  /* 11. FİZ.12.2.1-destek — Hazır Veri Tablosuyla Hooke Yasası */
  if (code === 'FİZ.12.2.1-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 5.8, 2.6, 0);
      addRetortStand(vp, root, -1.45, 0, 0, 2.95, 1);
      const ruler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.32, 2.35, 0.06)), customMat(vp, { color: 0xe2e8f0, roughness: 0.5 }));
      ruler.position.set(0.18, 1.32, -0.1);
      root.add(ruler);
      const spring = makeHelixSpring(vp, 11, 0.18, 0.022, 0x38bdf8);
      spring.position.set(-0.55, 2.75, 0);
      root.add(spring);
      const hook = new THREE.Group();
      const pointer = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.72, 0.028, 0.028)), customMat(vp, { color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.4 }));
      pointer.position.set(0.36, 0, 0);
      hook.add(pointer);
      const discs = [];
      for (let i = 0; i < 5; i++) {
        const d = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.24, 0.085, 22)), pbrMat(vp, 'brass'));
        d.position.y = -0.08 - i * 0.092;
        hook.add(d);
        discs.push(d);
      }
      root.add(hook);
      const bars = [];
      for (let i = 0; i < 5; i++) {
        const mat = customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.2 });
        const b = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 1, 0.22)), mat);
        b.position.set(0.95 + i * 0.34, 0.5, 0);
        b.userData.mat = mat;
        root.add(b);
        bars.push(b);
      }
      const hud = makeHud(vp, root, [0.45, 3.05, 0], 2.5, 0.68);
      setCam(vp, 0.3, 1.9, 5.15, 0.2, 1.35, 0);
      return { spring, hook, discs, bars, hud };
    }, (vp, c, st) => {
      const { sp, idx: row, fVal: F, xM, extension } = springTrial(st);
      const { k, label: lbl } = sp;
      const hex = Number.parseInt(sp.color.slice(1), 16);
      const thick = k === 20 ? 0.85 : k === 100 ? 1.24 : 1;
      const xCm = xM * 100;
      const lenU = 2.75 - SPRING_ZERO_Y + extension * SPRING_SCALE;
      c.spring.position.set(-0.55, 2.75 - lenU * 0.5, 0);
      c.spring.scale.set(thick, lenU, thick);
      if (c.spring.material?.color) c.spring.material.color.setHex(hex);
      c.hook.position.set(-0.55, 2.75 - lenU, 0);
      for (let i = 0; i < 5; i++) {
        c.discs[i].visible = i < row;
        const bh = (i + 1 === row ? F : (i + 1) * 5) / k;
        c.bars[i].scale.y = bh;
        c.bars[i].position.y = c.bars[i].scale.y * 0.5;
        c.bars[i].userData.mat.color.setHex(i + 1 === row ? 0xf59e0b : i < row ? hex : 0x334155);
      }
      c.hud.show(`HOOKE YASASI · ${lbl.toLocaleUpperCase('tr')}`, `F = ${fmt(F, 0)} N · Δx = ${fmt(xCm, 1)} cm`, `Eğim ${k} N/m`, '#38bdf8');
    });
  }

  /* 12. FİZ.12.3.3-destek — Çift Yarıkta Işık Girişimi */
  if (code === 'FİZ.12.3.3-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.6, 2.8, 0);
      const axY = 1.25;
      const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.0, 0.12, 0.34)), pbrMat(vp, 'steel'));
      rail.position.y = 0.06;
      root.add(rail);
      const lantern = addOpticalLantern(vp, root, -2.55, axY, 0, 0x10b981);
      const inBeam = makeSeg(vp, root, 0x10b981, 0.042, 0.85);
      setSeg(THREE, inBeam, -2.2, axY, 0, -0.95, axY, 0);
      const mask = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 1.48, 1.28)), customMat(vp, { color: 0x0f172a, roughness: 0.88 }));
      mask.position.set(-0.95, axY, 0);
      addOpticalPost(vp, root, -0.95, 0.12, 0, axY - 0.74);
      const slitMat = customMat(vp, { color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.4 });
      const slit1 = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 0.86, 0.035)), slitMat);
      const slit2 = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 0.86, 0.035)), slitMat);
      root.add(mask, slit1, slit2);
      const arcs = [];
      const arcMat = customMat(vp, { color: 0x38bdf8, transparent: true, opacity: 0.35, depthWrite: false });
      for (let s = 0; s < 2; s++) {
        for (let r = 1; r <= 5; r++) {
          const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(r * 0.42, 0.012, 6, 28, Math.PI)), arcMat);
          ring.rotation.x = Math.PI / 2;
          ring.rotation.z = -Math.PI / 2;
          ring.position.set(-0.95, 0.14, s === 0 ? -0.2 : 0.2);
          ring.userData = { s, r };
          root.add(ring);
          arcs.push(ring);
        }
      }
      const scrGrp = new THREE.Group();
      const scrBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 1.56, 1.88)), pbrMat(vp, 'darkSteel'));
      scrBody.position.y = axY;
      addOpticalPost(vp, scrGrp, 0, 0.12, 0, axY - 0.78);
      scrGrp.add(scrBody);
      const plate = typeof document !== 'undefined' ? addOpticalFringePlate(vp, scrGrp, 1.76, 1.42) : null;
      if (plate?.front) plate.front.position.set(-0.06, axY, 0);
      root.add(scrGrp);
      const hud = makeHud(vp, root, [0.1, 2.65, -0.45], 2.65, 0.68);
      setCam(vp, -0.1, 2.25, 5.4, 0.2, 1.15, 0);
      return { axY, lantern, inBeam, slit1, slit2, slitMat, arcs, arcMat, scrGrp, plate, hud, phase: 0 };
    }, (vp, c, st, dt) => {
      const lamNm = clamp(st.lambdaNm ?? 560, 400, 700);
      const dMm = clamp(st.slitMm ?? 0.3, 0.15, 0.6);
      const Lm = clamp(st.screenM ?? 1.6, 0.8, 2.4);
      const hex = wavelengthToHex(lamNm);
      const css = `#${hex.toString(16).padStart(6, '0')}`;
      c.phase = ((st.t || 0) * 0.9) % 1;
      c.inBeam.material.color.setHex(hex);
      c.inBeam.material.emissive.setHex(hex);
      c.slitMat.color.setHex(hex);
      c.slitMat.emissive.setHex(hex);
      c.arcMat.color.setHex(hex);
      if (c.lantern?.emitter?.material?.color) c.lantern.emitter.material.color.setHex(hex);
      const halfZ = 0.08 + (dMm - 0.15) * 0.62;
      c.slit1.position.set(-0.95, c.axY, -halfZ);
      c.slit2.position.set(-0.95, c.axY, halfZ);
      const scrX = 0.55 + ((Lm - 0.8) / 1.6) * 2.15;
      c.scrGrp.position.x = scrX;
      const stepR = 0.24 + ((lamNm - 400) / 300) * 0.18;
      for (const ring of c.arcs) {
        const rad = (ring.userData.r - 1 + c.phase) * stepR + 0.12;
        const sc = rad / (ring.userData.r * 0.42);
        ring.scale.set(sc, sc, 1);
        ring.position.z = ring.userData.s === 0 ? -halfZ : halfZ;
        ring.visible = -0.95 + rad < scrX;
      }
      const dxMm = (lamNm * 1e-6 * Lm * 1000) / dMm;
      c.plate?.paint(`${lamNm}|${dMm}|${Lm}`, {
        extentMm: 14,
        markerMm: dxMm,
        color: css,
        intensityAt: (y) => {
          const beta = (Math.PI * dMm * y) / (lamNm * 1e-3 * Lm);
          const env = Math.exp(-(y * y) / 95);
          return Math.cos(beta) ** 2 * env;
        }
      });
      c.hud.show('YOUNG ÇİFT YARIK GİRİŞİMİ', `λ = ${fmt(lamNm, 0)} nm · d = ${fmt(dMm, 2)} mm`, `L = ${fmt(Lm, 1)} m · Δx = ${fmt(dxMm, 2)} mm`, css);
    });
  }

  /* 13. FİZ.12.4.2-destek — Fotoelektrik Analojisi (GSM Faturası / Planck) */
  if (code === 'FİZ.12.4.2-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.4, 2.6, 0);
      const gateBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.12, 1.95)), pbrMat(vp, 'castIron'));
      gateBase.position.set(0, 0.06, 0);
      const gateMat = customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.38, transparent: true, opacity: 0.48 });
      const gate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.16, 1, 1.82)), gateMat);
      const gateCap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.06, 1.88)), pbrMat(vp, 'brass'));
      root.add(gateBase, gate, gateCap);
      const packets = [];
      for (let i = 0; i < 5; i++) {
        const mat = customMat(vp, { color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.5 });
        const m = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 1, 18)), mat);
        root.add(m);
        packets.push(m);
      }
      const electrons = [];
      const eMat = customMat(vp, { color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.9 });
      for (let i = 0; i < 5; i++) {
        const e = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.095, 16, 12)), eMat);
        root.add(e);
        electrons.push(e);
      }
      const collector = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 1.9, 1.8)), pbrMat(vp, 'steel'));
      collector.position.set(2.45, 0.95, 0);
      const lampMat = customMat(vp, { color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.5 });
      const lamp = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.16, 16, 12)), lampMat);
      lamp.position.set(2.45, 2.08, 0);
      root.add(collector, lamp);
      const hud = makeHud(vp, root, [0, 2.75, 0], 2.7, 0.68);
      setCam(vp, 0.15, 2.15, 5.45, 0, 1.1, 0);
      return { gate, gateCap, packets, electrons, lampMat, hud, phase: 0 };
    }, (vp, c, st, dt) => {
      const coins = clamp(st.coins ?? 375, 50, 600);
      const bill = clamp(st.billKurus ?? 250, 150, 400);
      const count = Math.round(clamp(st.photonCount ?? 3, 1, 5));
      const ek = Math.max(0, coins - bill);
      const emits = coins >= bill;
      c.phase = (st.t || 0) * (0.55 + (ek / 450) * 0.9);
      const gateH = (bill / 600) * 2.1;
      c.gate.scale.y = gateH;
      c.gate.position.y = 0.12 + gateH * 0.5;
      c.gateCap.position.y = 0.12 + gateH;
      const pktH = (coins / 600) * 2.1;
      for (let i = 0; i < 5; i++) {
        const vis = i < count;
        const zOff = (i - (count - 1) * 0.5) * 0.38;
        const p = c.packets[i];
        p.visible = vis;
        const u = (c.phase + i * 0.18) % 1;
        p.scale.y = pktH;
        p.position.set(lerp(-2.55, -0.32, u), 0.12 + pktH * 0.5, zOff);
        const e = c.electrons[i];
        e.visible = vis && emits;
        if (e.visible) {
          const eu = (c.phase * 1.15 + i * 0.18) % 1;
          e.position.set(lerp(0.28, 2.30, eu), 0.45 + (ek / 450) * 1.35 * Math.sin(eu * Math.PI * 0.85), zOff);
        }
      }
      c.lampMat.color.setHex(emits ? 0x22c55e : 0xef4444);
      c.lampMat.emissive.setHex(emits ? 0x22c55e : 0xef4444);
      c.lampMat.emissiveIntensity = emits ? 0.45 + (count / 5) * 0.9 : 0.3;
      c.hud.show(emits ? 'ELEKTRON SÖKÜLÜR (E ≥ E₀)' : 'EŞİK AŞILAMADI (E < E₀)', `Foton = ${fmt(coins, 0)} kr · Eşik = ${fmt(bill, 0)} kr`, `E_k = ${fmt(ek, 0)} kr · ${count} paket`, emits ? '#22c55e' : '#ef4444');
    });
  }

  /* 14. FİZ.12.4.4-destek — Diyotun Düz ve Ters Bağlanması */
  if (code === 'FİZ.12.4.4-destek') {
    return makeRig((vp) => {
      const THREE = vp.THREE;
      const root = getRoot(vp);
      addBench(vp, 6.2, 2.8, 0);
      const board = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.2, 0.14, 2.1)), customMat(vp, { color: 0x1e293b, roughness: 0.7 }));
      board.position.y = 0.07;
      root.add(board);
      addLabPowerSupply(vp, root, -1.95, 0.14, 0.1, 0.2);
      // Cutaway PN diode glass housing
      const shell = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.75, 0.72, 0.76)), customMat(vp, { color: 0xe0f2fe, transparent: true, opacity: 0.18, roughness: 0.1, depthWrite: false }));
      shell.position.set(0.05, 0.76, 0.15);
      const pZone = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.72, 0.56, 0.58)), customMat(vp, { color: 0xef4444, transparent: true, opacity: 0.62, roughness: 0.35 }));
      const nZone = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.72, 0.56, 0.58)), customMat(vp, { color: 0x3b82f6, transparent: true, opacity: 0.62, roughness: 0.35 }));
      const depZone = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1, 0.59, 0.61)), customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.35, transparent: true, opacity: 0.78 }));
      pZone.position.set(-0.38, 0.76, 0.15);
      nZone.position.set(0.48, 0.76, 0.15);
      depZone.position.set(0.05, 0.76, 0.15);
      root.add(shell, pZone, nZone, depZone);
      // One-way mechanical flap valve above junction
      const flapPivot = new THREE.Group();
      flapPivot.position.set(0.05, 1.56, 0.15);
      const flap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.06, 0.38, 0.36)), pbrMat(vp, 'brass'));
      flap.position.y = -0.19;
      flapPivot.add(flap);
      root.add(flapPivot);
      const ledMat = customMat(vp, { color: 0xef4444, emissive: 0x22c55e, emissiveIntensity: 0.05, roughness: 0.2 });
      const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.22, 18, 14)), ledMat);
      led.position.set(1.52, 0.68, 0.45);
      const resBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 16)), customMat(vp, { color: 0xd6b05c, roughness: 0.45 }));
      resBody.rotation.z = Math.PI / 2;
      resBody.position.set(1.52, 0.34, -0.35);
      root.add(led, resBody);
      addJumperCable(vp, root, [-1.35, 0.52, 0.25], [-0.82, 0.76, 0.15], 0.14, 0xef4444);
      addJumperCable(vp, root, [0.92, 0.76, 0.15], [1.52, 0.54, 0.45], 0.12, 0xf59e0b);
      addJumperCable(vp, root, [1.22, 0.34, -0.35], [-1.35, 0.42, -0.15], 0.14, 0x3b82f6);
      const gauge = addDialGauge(vp, root, 2.08, 0.92, -0.35, 0.36, -0.25);
      const dots = [];
      const dMat = customMat(vp, { color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.9 });
      for (let i = 0; i < 6; i++) {
        const d = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.052, 12, 10)), dMat);
        root.add(d);
        dots.push(d);
      }
      const hud = makeHud(vp, root, [0.05, 2.28, -0.55], 2.65, 0.68);
      setCam(vp, 0.2, 2.35, 5.1, 0.05, 0.85, 0);
      return { depZone, flapPivot, ledMat, resBody, gauge, dots, hud, phase: 0 };
    }, (vp, c, st, dt) => {
      const fwd = st.bias !== 'reverse';
      const V = clamp(st.voltage ?? 3, 0, 6);
      const R = clamp(st.resistor ?? 100, 50, 300);
      const conducting = fwd && V > 0.7;
      const iMa = conducting ? ((V - 0.7) / R) * 1000 : 0;
      c.phase = ((st.t || 0) * (0.4 + iMa * 0.025)) % 1;
      const depW = fwd ? lerp(0.28, 0.05, clamp(V / 1.2, 0, 1)) : lerp(0.32, 0.82, V / 6);
      c.depZone.scale.x = depW;
      c.flapPivot.rotation.z = conducting ? lerp(0.18, 1.08, clamp(iMa / 40, 0, 1)) : -0.04;
      c.ledMat.color.setHex(conducting ? 0x4ade80 : 0x475569);
      c.ledMat.emissiveIntensity = conducting ? clamp(0.4 + iMa * 0.04, 0.4, 2.2) : 0.02;
      const rSc = 0.75 + (R / 300) * 0.65;
      c.resBody.scale.set(rSc, 1, rSc);
      setNeedle(c.gauge, iMa / 110);
      for (let i = 0; i < c.dots.length; i++) {
        const d = c.dots[i];
        d.visible = conducting;
        if (conducting) d.position.set(lerp(-0.78, 0.88, (c.phase + i / c.dots.length) % 1), 0.76, 0.50);
      }
      c.hud.show(fwd ? (conducting ? 'DÜZ POLARMA · İLETİMDE' : 'EŞİK ALTI (< 0,7 V)') : 'TERS POLARMA · KESİMDE', `V = ${fmt(V, 1)} V · R = ${fmt(R, 0)} Ω`, `I = ${fmt(iMa, 1)} mA`, conducting ? '#22c55e' : '#ef4444');
    });
  }

  return null;
}
