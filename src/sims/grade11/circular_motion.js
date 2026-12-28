import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Düzgün Çembersel Hareket (Ek Uygulamalar)
 * MEB TYMM: FİZ.11.1.9 / FİZ.11.1.10 Ek Deneyler (Yatay Viraj, Konik Sarkaç, Döner Silindir)
 */
import { CONST, clamp, conicalPendulum, fmt, rad2deg } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';

const G = CONST.g || 10;

export const GRADE11_CIRCULAR_EXTRA = [
  /* =========================================================================
   * FİZ.11.1.10-yatay — Yatay Viraj ve Güvenli Dönüş Sürati
   * ========================================================================= */
  {
    code: 'FİZ.11.1.10-yatay',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Yatay Viraj',
    relatedCodes: ['FİZ.11.1.9', 'FİZ.11.1.10'],
    skill: 'FBAB9 • Bilimsel Muhakeme ve Modelleme',
    outcome: 'Yatay bir virajda savrulma sınırını etkileyen değişkenleri deney verileriyle araştırır.',
    context: 'Kuru, ıslak ve buzlu yatay virajda aracın savrulma sınırının belirlenmesi.',
    steps: [
      'Tahmin Et: Yatay virajı güvenle dönebilecek en büyük sürat aracın kütlesi iki katına çıktığında artar mı, azalır mı, aynı mı kalır?',
      'Gözle: Araç kütlesini, ardından viraj yarıçapı ve statik sürtünme katsayısını değiştirip savrulma sınır süratini kaydet.',
      'Açıkla: Hangi denemelerde sınır sürati değişti? İki kaydı karşılaştırarak kuvvet oklarının yönünü yorumla.'
    ],
    misconception: 'Kütleyi karşılaştırdığın iki denemede diğer ayarları nasıl sabit tutarsın?',
    boundary: 'Yol yataydır; yuvarlanma direnci ve hava direnci ihmal edilir, statik sürtünme katsayısı sabittir.',
    legend: [
      { color: PALETTE.emerald, label: 'Çizgisel Hız' },
      { color: PALETTE.red, label: 'Statik Sürtünme' },
      { color: PALETTE.amber, label: 'Savrulma İzi' }
    ],
    controls: [
      { id: 'r', label: 'Viraj Yarıçapı', min: 20, max: 100, step: 5, default: 50, unit: 'm' },
      { id: 'v', label: 'Araç Sürati', min: 5, max: 35, step: 1, default: 16, unit: 'm/s' },
      { id: 'mu', label: 'Sürtünme Katsayısı', min: 0.15, max: 0.95, step: 0.05, default: 0.70, unit: '' },
      { id: 'm', label: 'Araç Kütlesi', min: 800, max: 2400, step: 100, default: 1200, unit: 'kg' }
    ],
    presets: [
      { label: 'Kuru Asfalt', values: { r: 50, v: 16, mu: 0.70, m: 1200 } },
      { label: 'Islak Yol', values: { r: 50, v: 14, mu: 0.40, m: 1200 } },
      { label: 'Buzlu Viraj', values: { r: 50, v: 15, mu: 0.20, m: 1200 } }
    ],
    probe: {
      question: 'Yatay bir virajda aracın savrulmadan dönebileceği en büyük sürat aracın kütlesi iki katına çıkarılırsa nasıl değişir?',
      options: [
        'Değişmez, aynı kalır.',
        'Dört katına çıkar.',
        'İki katına çıkar.',
        'Yarıya düşer.'
      ],
      correct: 0,
      explanation: 'Aynı yol ve virajda iki farklı kütle için savrulmanın başladığı süratleri karşılaştır.'
    },
    init(st) {
      st.angle = -Math.PI * 0.65;
      st.travel = 0;
      st.skidding = false;
      st.carX = st.r * Math.cos(st.angle);
      st.carY = st.r * Math.sin(st.angle);
      st.vx = -st.v * Math.sin(st.angle);
      st.vy = st.v * Math.cos(st.angle);
      st.skidTrail = [];
      st.finished = false;
    },
    onControlChange(st) {
      const vMax = Math.sqrt(st.mu * G * st.r);
      if (!st.skidding || st.v <= vMax) {
        st.skidding = false;
        st.skidTrail = [];
        st.carX = st.r * Math.cos(st.angle);
        st.carY = st.r * Math.sin(st.angle);
        st.vx = -st.v * Math.sin(st.angle);
        st.vy = st.v * Math.cos(st.angle);
        st.finished = false;
      }
    },
    update(st, dt) {
      const vMax = Math.sqrt(st.mu * G * st.r);
      const omega = st.v / Math.max(1, st.r);
      if (st.v <= vMax && !st.skidding) {
        st.angle += omega * dt;
        st.travel += st.v * dt;
        st.carX = st.r * Math.cos(st.angle);
        st.carY = st.r * Math.sin(st.angle);
        st.vx = -st.v * Math.sin(st.angle);
        st.vy = st.v * Math.cos(st.angle);
      } else {
        if (!st.skidding) {
          st.skidding = true;
          st.skidTrail = [{ x: st.carX, y: st.carY }];
        }
        // Kinetic friction opposes the instantaneous velocity vector during skidding
        const muK = Math.max(0.05, st.mu * 0.78);
        const speed = Math.hypot(st.vx, st.vy);
        const decel = muK * G;
        const slideTime = Math.min(dt, speed / decel);
        const distance = slideTime * (speed - 0.5 * decel * slideTime);
        const heading = st.angle + Math.PI / 2;
        const remaining = Math.max(0, speed - decel * dt);
        st.travel += distance;
        st.carX += Math.cos(heading) * distance;
        st.carY += Math.sin(heading) * distance;
        st.vx = Math.cos(heading) * remaining;
        st.vy = Math.sin(heading) * remaining;
        if (!remaining) st.finished = true;
        st.skidTrail.push({ x: st.carX, y: st.carY });
        if (st.skidTrail.length > 90) st.skidTrail.shift();
        if (Math.hypot(st.carX, st.carY) > st.r * 1.55) {
          st.finished = true;
        }
      }
    },
    render2D(lab, st) {
      const span = st.r * 3.55;
      lab.setView(0, 0, span, 'm', span * 0.94);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.toScreen(0, 0);
      const rPx = st.r * lab.scale;
      const roadW = rPx * 0.24;
      const vMax = Math.sqrt(st.mu * G * st.r);
      const isSafe = st.v <= vMax && !st.skidding;

      ctx.save();
      ctx.save();ctx.beginPath();ctx.arc(c.x,c.y,rPx*1.38,0,Math.PI*2);ctx.clip();
      studioArt.surface(ctx,'grass',c.x-1.4*rPx,c.y-1.4*rPx,rPx*2.8,rPx*2.8,.66);ctx.restore();
      const apron = rPx * 1.54;
      const apronGrad = ctx.createRadialGradient(c.x, c.y, rPx * 0.25, c.x, c.y, apron * 1.25);
      if (isSafe) {
        apronGrad.addColorStop(0, lab.isDark ? 'rgba(16, 185, 129, 0.10)' : 'rgba(236, 253, 245, 0.50)');
      } else {
        apronGrad.addColorStop(0, lab.isDark ? 'rgba(239, 68, 68, 0.14)' : 'rgba(254, 226, 226, 0.48)');
      }
      apronGrad.addColorStop(1, lab.isDark ? 'rgba(15, 23, 42, 0.34)' : 'rgba(241, 245, 249, 0.42)');
      ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = apronGrad;
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(15, 107, 99, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(c.x - apron, c.y - apron, apron * 2, apron * 2, 14);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();

      // Marked runoff surrounds a single asphalt lane with surveyed entry and exit lines.
      ctx.lineWidth = roadW;
      ctx.strokeStyle = st.mu <= 0.25 ? '#597792' : st.mu <= 0.45 ? '#465d69' : '#29343c';
      ctx.beginPath();
      ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#dbdfc9';
      ctx.lineWidth = 1.6;
      for (const edge of [0.88, 1.12]) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, rPx * edge, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 24; i++) {
        const angle = i * Math.PI / 12;
        ctx.strokeStyle = i % 6 === 0 ? '#f2d6a3' : (lab.isDark ? '#829c92' : '#75877d');
        ctx.lineWidth = i % 6 === 0 ? 2.4 : 1.2;
        ctx.beginPath();
        ctx.moveTo(c.x + Math.cos(angle) * rPx * 1.14, c.y + Math.sin(angle) * rPx * 1.14);
        ctx.lineTo(c.x + Math.cos(angle) * rPx * 1.43, c.y + Math.sin(angle) * rPx * 1.43);
        ctx.stroke();
      }
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = '#f2d6a3';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Radius reference line + label r
      const pCar = lab.toScreen(st.carX, st.carY);
      ctx.strokeStyle = lab.isDark ? 'rgba(110, 231, 183, 0.55)' : 'rgba(15, 118, 110, 0.50)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(pCar.x, pCar.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = lab.isDark ? '#6ee7b7' : '#064e3b';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Yarıçap ${fmt(st.r, 0)} m`, (c.x + pCar.x) * 0.5, (c.y + pCar.y) * 0.5 - 8);

      // Center telemetry pylon marker
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Dual rubber tire skid tracks when skidding
      if (st.skidTrail.length > 1) {
        const heading0 = -(st.angle + Math.PI / 2);
        const nx = -Math.sin(heading0) * 5;
        const ny = Math.cos(heading0) * 5;
        for (const sign of [-1, 1]) {
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          st.skidTrail.forEach((pt, idx) => {
            const sp = lab.toScreen(pt.x, pt.y);
            if (idx === 0) ctx.moveTo(sp.x + nx * sign, sp.y + ny * sign);
            else ctx.lineTo(sp.x + nx * sign, sp.y + ny * sign);
          });
          ctx.stroke();
        }
      }

      // Unified top-down fastback touring sedan oriented along velocity (scaled with mass m)
      const mNorm = clamp((st.m - 800) / 1600, 0, 1);
      const mScale = 0.78 + mNorm * 0.48;
      const heading = -(st.angle + Math.PI / 2);
      const cw = clamp(roadW * (0.76 + mNorm * 0.34), 28, 56);
      const carAng = heading + (st.skidding ? 0.28 : 0);
      studioArt.overheadCar(ctx,pCar.x,pCar.y,cw*1.26,carAng,isSafe?'#ee5b22':'#c82128');


      // Force & velocity vectors (force vector scales with m while v_max stays independent)
      if (lab.showVectors) {
        const vScale = (st.r * 0.42) / Math.max(10, st.v);
        lab.drawVector(st.carX, st.carY, st.vx * vScale, st.vy * vScale, { color: PALETTE.emerald, label: 'v' });
        // Static friction points inward. Sliding friction opposes motion.
        const speed = Math.hypot(st.vx, st.vy);
        const norm = st.skidding ? speed : Math.hypot(st.carX, st.carY);
        const ratio = st.skidding ? 0.78 : Math.min(1, st.v ** 2 / (st.mu * G * st.r));
        if (norm > 0) {
          const length = st.r * 0.40 * ratio * mScale / norm;
          lab.drawVector(st.carX, st.carY,
            -(st.skidding ? st.vx : st.carX) * length,
            -(st.skidding ? st.vy : st.carY) * length,
            { color: PALETTE.red, label: st.skidding ? 'f_k' : 'f_s' });
        }
      }

      const roadLabel = st.mu <= 0.25 ? 'Buzlu' : st.mu <= 0.45 ? 'Islak' : 'Kuru Asfalt';
      lab.queueLabel(
        `${roadLabel} · ${isSafe ? 'Virajda' : 'Savruluyor'} · ${fmt(Math.hypot(st.vx, st.vy), 1)} m/s`,
        0,
        st.r * 1.24,
        { color: isSafe ? PALETTE.emerald : PALETTE.red }
      );
      ctx.restore();
      lab.registerScrubHandle(
        'turn_v',
        0,
        -span * 0.28,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.v;
          st.v = clamp(Math.round(base + dxPx / 7), 5, 35);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.blue, axis: 'x', hint: '⇄ Hız v (m/s)', getValue: () => st.v }
      );
      lab.registerScrubHandle(
        'turn_r',
        span * 0.25,
        0,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.r;
          st.r = clamp(Math.round((base + dxPx * 0.45) / 5) * 5, 20, 100);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'x', hint: '⇄ Yarıçap r (m)', getValue: () => st.r }
      );
      lab.registerScrubHandle(
        'turn_mu',
        -span * 0.28,
        0,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.mu;
          st.mu = clamp(Number((Math.round((base - dyPx / 180) * 20) / 20).toFixed(2)), 0.15, 0.95);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'y', hint: '↕ Sürtünme μ', getValue: () => st.mu }
      );
    },
    measure(st) {
      const fm = (st.m * st.v * st.v) / Math.max(1, st.r);
      const fsMax = st.mu * st.m * G;
      const vMax = Math.sqrt(st.mu * G * st.r);
      const safe = st.v <= vMax && !st.skidding;
      return {
        skidding: !safe,
        metrics: [
          { label: 'Güvenli Sınır (v_max)', value: fmt(vMax, 2), unit: 'm/s' },
          { label: 'Gerekli Fₘ', value: fmt(fm / 1000, 2), unit: 'kN' },
          { label: 'Maks. Sürtünme', value: fmt(fsMax / 1000, 2), unit: 'kN' },
          { label: 'Durum', value: safe ? 'Güvenli' : 'Savrulma', unit: '' }
        ],
        headers: ['r (m)', 'v (m/s)', 'μₛ', 'v_max (m/s)', 'Fₘ (kN)', 'fₛ,max (kN)', 'Durum'],
        row: [fmt(st.r, 0), fmt(st.v, 1), fmt(st.mu, 2), fmt(vMax, 2), fmt(fm / 1000, 2), fmt(fsMax / 1000, 2), safe ? 'Güvenli' : 'Savrulma'],
        plot: {
          title: 'Güvenli Dönüş Sürati – Sürtünme Katsayısı',
          xLabel: 'Statik Sürtünme Katsayısı μₛ',
          yLabel: 'Maksimum Sürat v_max (m/s)',
          xMin: 0.1,
          xMax: 1.0,
          yMin: 0,
          yMax: Math.ceil(Math.sqrt(1.0 * G * st.r) * 1.15),
          color: PALETTE.emerald,
          curveFn: (mu) => Math.sqrt(Math.max(0, mu) * G * st.r),
          point: { x: st.mu, y: vMax }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.1.9-konik — Konik Sarkaç ve Açı–Açısal Hız İlişkisi
   * ========================================================================= */
  {
    code: 'FİZ.11.1.9-konik',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Konik Sarkaç',
    relatedCodes: ['FİZ.11.1.9', 'FİZ.11.1.10'],
    skill: 'FBAB9 • Matematiksel Modelleme',
    outcome: 'Kütle, ip uzunluğu ve açısal hızın koni açısı ve ip gerilmesiyle ilişkisini ölçüm sonuçlarıyla araştırır.',
    context: 'Bir döner salıncağın koltuğuna farklı yükler yerleştiriyorsun. Hangi ölçümleri karşılaştırırsın?',
    steps: [
      'Tahmin Et: Konik sarkaçta ip uzunluğu ve açısal hız sabit tutulurken asılan cismin kütlesi iki katına çıkarılırsa koni açısı değişir mi?',
      'Gözle: İp uzunluğunu ve açısal hızı sabit tut. İki farklı kütle için koni açısını, yörünge yarıçapını ve ip gerilmesini kaydet.',
      'Açıkla: Hangi ölçümler tahminini destekliyor? Yeni bir kütle için tahminini nasıl sınarsın?'
    ],
    misconception: 'Her denemede tek bir ayarı değiştirdiğinden nasıl emin olursun?',
    boundary: 'İp esnemez ve kütlesizdir. Hava direnci ihmal edilir.',
    legend: [
      { color: PALETTE.amber, label: 'İp Gerilmesi (T)' },
      { color: PALETTE.red, label: 'Merkezcil Kuvvet (Fₘ)' },
      { color: PALETTE.blue, label: 'Ağırlık (G)' }
    ],
    controls: [
      { id: 'L', label: 'İp Uzunluğu', min: 1.0, max: 3.5, step: 0.1, default: 2.2, unit: 'm' },
      { id: 'omega', label: 'Açısal Hız', min: 1.8, max: 5.5, step: 0.1, default: 3.0, unit: 'rad/s' },
      { id: 'm', label: 'Kütle', min: 0.5, max: 4.0, step: 0.5, default: 1.5, unit: 'kg' }
    ],
    presets: [
      { label: '2,2 rad/s', values: { L: 2.2, omega: 2.2, m: 1.5 } },
      { label: '2,5 rad/s', values: { L: 2.2, omega: 2.5, m: 1.5 } },
      { label: '4,6 rad/s', values: { L: 2.2, omega: 4.6, m: 1.5 } }
    ],
    probe: {
      question: 'Konik sarkaçta ip uzunluğu ve açısal hız sabit tutulup cismin kütlesi iki katına çıkarılırsa koni açısı θ nasıl değişir?',
      options: [
        'İki katına çıkar.',
        'Yarıya düşer.',
        'Açı değişmez.',
        'Sıfır olur.'
      ],
      correct: 2,
      explanation: 'İki kütle için koni açısını ve ip gerilmesini ayrı ayrı karşılaştır. Tahminini hangi ölçüme dayandırdın?'
    },
    init(st) {
      st.phi = 0.5;
      st.finished = false;
    },
    update(st, dt) {
      st.phi += st.omega * dt;
    },
    render2D(lab, st) {
      lab.setView(0, -1.25, 8.8, 'm', 6.4);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const { theta, radius: r, orbiting } = conicalPendulum(st);
      const drop = st.L * Math.cos(theta);
      const tilt = 0.28; // 2.5D isometric-like foreshortening of horizontal orbit

      const pivot = { x: 0, y: 1.15 };
      const orbitY = pivot.y - drop;
      const bobX = r * Math.cos(st.phi);
      const depth = Math.sin(st.phi); // -1 (back) .. +1 (front)
      const bobY = orbitY - depth * r * tilt;

      const pPivot = lab.toScreen(pivot.x, pivot.y);
      const pCenter = lab.toScreen(0, orbitY);
      const pBob = lab.toScreen(bobX, bobY);
      const rx = r * lab.scale;
      const ry = rx * tilt;

      ctx.save();

      const isDark = lab.isDark;
      const traceEllipse = (cx, cy, erx, ery, a0 = 0, a1 = Math.PI * 2, ccw = false, newPath = true) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(Math.max(0.01, erx), Math.max(0.01, ery));
        if (newPath) ctx.beginPath();
        ctx.arc(0, 0, 1, a0, a1, ccw);
        ctx.restore();
      };

      const baseY = -3.72;
      const postL = lab.toScreen(-3.55, pivot.y + 0.34);
      const postR = lab.toScreen(3.55, pivot.y + 0.34);
      const standFloor = lab.toScreen(0, baseY);
      ctx.fillStyle = '#315652';
      ctx.beginPath();
      ctx.roundRect(postL.x - 7, postL.y - 4, postR.x - postL.x + 14, 13, 4);
      ctx.roundRect(postL.x - 7, postL.y, 12, standFloor.y - postL.y, 3);
      ctx.roundRect(postR.x - 5, postR.y, 12, standFloor.y - postR.y, 3);
      ctx.fill();
      ctx.fillStyle = '#a1bdbc';
      ctx.fillRect(postL.x + 5, postL.y - 2, postR.x - postL.x - 10, 2);
      for (const post of [postL, postR]) {
        ctx.fillStyle = '#466a66';
        ctx.fillRect(post.x - 15, standFloor.y - 4, 30, 8);
        ctx.fillStyle = '#cead70';
        ctx.beginPath();
        ctx.arc(post.x, post.y + 3, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      const drawMiniPill = (text, tx, ty, color) => {
        ctx.save();
        ctx.font = '700 11.2px "Inter", system-ui, sans-serif';
        const tw = typeof ctx.measureText === 'function' ? ctx.measureText(text).width : text.length * 7;
        const pw = Math.max(18, tw + 10);
        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.80)' : 'rgba(255, 255, 255, 0.88)';
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(100, 116, 139, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(tx - pw * 0.5, ty - 8.5, pw, 17, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, tx, ty + 0.3);
        ctx.restore();
      };

      // Subtle overhead studio cone spotlight wash
      const spotR = Math.max(80, st.L * lab.scale * 1.18);
      const spotG = ctx.createRadialGradient(pPivot.x, (pPivot.y + pCenter.y) * 0.5, spotR * 0.05, pPivot.x, (pPivot.y + pCenter.y) * 0.5, spotR);
      spotG.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(14, 165, 233, 0.09)');
      spotG.addColorStop(0.6, isDark ? 'rgba(20, 184, 166, 0.05)' : 'rgba(20, 184, 166, 0.03)');
      spotG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spotG;
      ctx.fillRect(pPivot.x - spotR, pPivot.y - 24, spotR * 2, spotR * 2.1);

      // Calibration surface and projection share the same coordinate system as the orbit.
      const pFloorC = lab.toScreen(0, baseY);
      const calibrationRadius = 3.5 * lab.scale;
      ctx.fillStyle = isDark ? '#253f3d' : '#c6d9ce';
      traceEllipse(pFloorC.x, pFloorC.y, calibrationRadius, calibrationRadius * tilt);
      ctx.fill();
      ctx.strokeStyle = isDark ? '#719f90' : '#648c79';
      ctx.lineWidth = 1;
      for (const distance of [1, 2, 3, 3.5]) {
        traceEllipse(pFloorC.x, pFloorC.y, distance * lab.scale, distance * lab.scale * tilt);
        ctx.stroke();
      }
      const bobProjY = pFloorC.y + depth * ry;
      if (orbiting) {
        ctx.strokeStyle = isDark ? '#f3c485' : '#865429';
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(pBob.x, pBob.y);
        ctx.lineTo(pBob.x, bobProjY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = '#e1a259';
      traceEllipse(pBob.x, bobProjY, 5, 5 * tilt + 1.5);
      ctx.fill();

      // Machined bronze rotary swivel collar housing
      const swivG = ctx.createLinearGradient(pPivot.x - 15, 0, pPivot.x + 15, 0);
      swivG.addColorStop(0, '#78350f');
      swivG.addColorStop(0.36, '#fde68a');
      swivG.addColorStop(0.66, '#d97706');
      swivG.addColorStop(1, '#451a03');
      ctx.fillStyle = swivG;
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(pPivot.x - 14, pPivot.y - 5, 28, 11, 3.5);
      ctx.fill();
      ctx.stroke();

      // 2. Translucent 3D Swept Cone Volume + Latitude Rings + Generatrix Silhouette Edges
      if (orbiting && rx > 6) {
        const coneGrad = ctx.createLinearGradient(pCenter.x - rx, pPivot.y, pCenter.x + rx, pCenter.y + ry);
        if (isDark) {
          coneGrad.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
          coneGrad.addColorStop(0.35, 'rgba(186, 230, 253, 0.14)');
          coneGrad.addColorStop(0.7, 'rgba(14, 165, 233, 0.10)');
          coneGrad.addColorStop(1, 'rgba(20, 184, 166, 0.05)');
        } else {
          coneGrad.addColorStop(0, 'rgba(2, 132, 199, 0.20)');
          coneGrad.addColorStop(0.35, 'rgba(125, 211, 252, 0.16)');
          coneGrad.addColorStop(0.7, 'rgba(14, 165, 233, 0.09)');
          coneGrad.addColorStop(1, 'rgba(13, 148, 136, 0.05)');
        }
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(pPivot.x, pPivot.y);
        ctx.lineTo(pCenter.x - rx, pCenter.y);
        traceEllipse(pCenter.x, pCenter.y, rx, ry, Math.PI, 0, true, false);
        ctx.closePath();
        ctx.fill();

        // Two horizontal latitude contour rings reinforcing 3D swept cone volume
        ctx.strokeStyle = isDark ? 'rgba(125, 211, 252, 0.22)' : 'rgba(2, 132, 199, 0.22)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        for (const frac of [0.36, 0.68]) {
          traceEllipse(pPivot.x, pPivot.y + (pCenter.y - pPivot.y) * frac, rx * frac, ry * frac);
          ctx.stroke();
        }

        // Cone outer silhouette generatrix edges (left & right walls)
        ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.56)' : 'rgba(2, 132, 199, 0.52)';
        ctx.lineWidth = 1.45;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pPivot.x, pPivot.y);
        ctx.lineTo(pCenter.x - rx, pCenter.y);
        ctx.moveTo(pPivot.x, pPivot.y);
        ctx.lineTo(pCenter.x + rx, pCenter.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Radial-gradient horizontal orbit disk fill
        const diskG = ctx.createRadialGradient(pCenter.x, pCenter.y, 2, pCenter.x, pCenter.y, rx);
        diskG.addColorStop(0, isDark ? 'rgba(20, 184, 166, 0.16)' : 'rgba(13, 148, 136, 0.12)');
        diskG.addColorStop(1, isDark ? 'rgba(20, 184, 166, 0.04)' : 'rgba(13, 148, 136, 0.03)');
        ctx.fillStyle = diskG;
        traceEllipse(pCenter.x, pCenter.y, rx, ry);
        ctx.fill();

        // Back half of horizontal orbit ellipse (behind vertical axis)
        ctx.strokeStyle = isDark ? 'rgba(94, 234, 212, 0.38)' : 'rgba(15, 118, 110, 0.38)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        traceEllipse(pCenter.x, pCenter.y, rx, ry, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 3. Vertical symmetry axis (h) + right-angle square at center
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.48)' : 'rgba(30, 41, 59, 0.45)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pPivot.x, pPivot.y);
      ctx.lineTo(pCenter.x, pCenter.y + (orbiting ? 12 : 24));
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbit center dot, right-angle square & pill-backed dimension labels
      if (orbiting && rx > 12) {
        const ctrG = ctx.createRadialGradient(pCenter.x, pCenter.y, 0.5, pCenter.x, pCenter.y, 8);
        ctrG.addColorStop(0, isDark ? 'rgba(94, 234, 212, 0.72)' : 'rgba(15, 118, 110, 0.45)');
        ctrG.addColorStop(1, 'rgba(20, 184, 166, 0)');
        ctx.fillStyle = ctrG;
        ctx.beginPath();
        ctx.arc(pCenter.x, pCenter.y, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isDark ? '#5eead4' : '#0f766e';
        ctx.beginPath();
        ctx.arc(pCenter.x, pCenter.y, 3.3, 0, Math.PI * 2);
        ctx.fill();

        const dirSign = pBob.x >= pCenter.x ? 1 : -1;
        ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.56)' : 'rgba(30, 41, 59, 0.48)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(pCenter.x + dirSign * 9.5, pCenter.y);
        ctx.lineTo(pCenter.x + dirSign * 9.5, pCenter.y - 9.5);
        ctx.lineTo(pCenter.x, pCenter.y - 9.5);
        ctx.stroke();

        // Horizontal radius line r (center -> bob)
        ctx.strokeStyle = isDark ? '#34d399' : '#059669';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(pCenter.x, pCenter.y);
        ctx.lineTo(pBob.x, pBob.y);
        ctx.stroke();
        ctx.setLineDash([]);

        if (Math.hypot(pBob.x - pCenter.x, pBob.y - pCenter.y) > 28) {
          drawMiniPill('r', (pCenter.x + pBob.x) * 0.5, (pCenter.y + pBob.y) * 0.5 - 11, isDark ? '#6ee7b7' : '#047857');
        }
        drawMiniPill('h', pPivot.x - dirSign * 17, (pPivot.y + pCenter.y) * 0.5, isDark ? '#e2e8f0' : '#1e293b');
      }

      // 4. Dynamic cone apex angle arc θ (tracks actual projected cord angle)
      if (theta > 0.05) {
        const cordAng = Math.atan2(pBob.y - pPivot.y, pBob.x - pPivot.x);
        const vertAng = Math.PI / 2;
        const arcR = clamp(st.L * lab.scale * 0.24, 24, 42);
        const aStart = Math.min(vertAng, cordAng);
        const aEnd = Math.max(vertAng, cordAng);
        if (aEnd - aStart > 0.03) {
          const secG = ctx.createRadialGradient(pPivot.x, pPivot.y, 2, pPivot.x, pPivot.y, arcR);
          secG.addColorStop(0, 'rgba(245, 158, 11, 0.36)');
          secG.addColorStop(1, 'rgba(245, 158, 11, 0.12)');
          ctx.fillStyle = secG;
          ctx.beginPath();
          ctx.moveTo(pPivot.x, pPivot.y);
          ctx.arc(pPivot.x, pPivot.y, arcR, aStart, aEnd);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = PALETTE.amber;
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.arc(pPivot.x, pPivot.y, arcR, aStart, aEnd);
          ctx.stroke();

          const midAng = (aStart + aEnd) * 0.5;
          drawMiniPill('θ', pPivot.x + Math.cos(midAng) * (arcR + 15), pPivot.y + Math.sin(midAng) * (arcR + 15), isDark ? '#fbbf24' : '#b45309');
        }
      }

      // 5. Glowing orbital motion trail behind bob + luminous front ellipse arc
      if (orbiting && rx > 6) {
        const trailSteps = 24;
        for (let i = 0; i < trailSteps; i++) {
          const u0 = i / trailSteps;
          const u1 = (i + 1) / trailSteps;
          const phi0 = st.phi - u0 * 1.55;
          const phi1 = st.phi - u1 * 1.55;
          const t0 = lab.toScreen(r * Math.cos(phi0), orbitY - Math.sin(phi0) * r * tilt);
          const t1 = lab.toScreen(r * Math.cos(phi1), orbitY - Math.sin(phi1) * r * tilt);
          ctx.strokeStyle = `rgba(249, 115, 22, ${((1 - u0) * 0.78).toFixed(2)})`;
          ctx.lineWidth = Math.max(1.2, (1 - u0) * 5.0);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(t0.x, t0.y);
          ctx.lineTo(t1.x, t1.y);
          ctx.stroke();
        }

        ctx.save();
        ctx.shadowColor = isDark ? 'rgba(94, 234, 212, 0.58)' : 'rgba(13, 148, 136, 0.34)';
        ctx.shadowBlur = 7;
        ctx.strokeStyle = isDark ? 'rgba(94, 234, 212, 0.90)' : 'rgba(13, 148, 136, 0.86)';
        ctx.lineWidth = 2.4;
        traceEllipse(pCenter.x, pCenter.y, rx, ry, 0, Math.PI);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Taut braided metallic-amber cord with subtle depth shadow
      ctx.lineCap = 'round';
      ctx.strokeStyle = isDark ? '#020617' : '#1e293b';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(pPivot.x, pPivot.y);
      ctx.lineTo(pBob.x, pBob.y);
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(pPivot.x, pPivot.y);
      ctx.lineTo(pBob.x, pBob.y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(254, 243, 199, 0.52)';
      ctx.lineWidth = 0.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pPivot.x, pPivot.y);
      ctx.lineTo(pBob.x, pBob.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Radially shaded brass swivel pivot pin
      const pivG = ctx.createRadialGradient(pPivot.x - 1.5, pPivot.y - 1.5, 0.6, pPivot.x, pPivot.y, 5.2);
      pivG.addColorStop(0, '#fef9c3');
      pivG.addColorStop(0.5, '#f59e0b');
      pivG.addColorStop(1, '#78350f');
      ctx.fillStyle = pivG;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pPivot.x, pPivot.y, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 7. 3D-shaded spherical brass/copper bob scaled visibly with mass m
      const mNorm = clamp((st.m - 0.5) / 3.5, 0, 1);
      const mScale = 0.76 + mNorm * 0.52;
      const bobR = clamp((13 + depth * 2.8) * (0.80 + mNorm * 0.44), 9, 23);
      const cordDirX = pPivot.x - pBob.x;
      const cordDirY = pPivot.y - pBob.y;
      const cordDist = Math.max(1, Math.hypot(cordDirX, cordDirY));
      const eyeX = pBob.x + (cordDirX / cordDist) * (bobR + 1.5);
      const eyeY = pBob.y + (cordDirY / cordDist) * (bobR + 1.5);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 3.2, 0, Math.PI * 2);
      ctx.stroke();

      const bobAura = ctx.createRadialGradient(pBob.x, pBob.y, bobR * 0.4, pBob.x, pBob.y, bobR * 2.1);
      bobAura.addColorStop(0, isDark ? 'rgba(249, 115, 22, 0.44)' : 'rgba(234, 88, 12, 0.24)');
      bobAura.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = bobAura;
      ctx.beginPath();
      ctx.arc(pBob.x, pBob.y, bobR * 2.1, 0, Math.PI * 2);
      ctx.fill();

      const bobDrawn = drawSimSprite(ctx, 'brass_bob', pBob.x, pBob.y, bobR * 2.18, {
        shadow: true,
        shadowBlur: 10,
        shadowOffsetY: 3
      });
      if (!bobDrawn) {
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.44)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;
        const bobGrad = ctx.createRadialGradient(
          pBob.x - bobR * 0.36,
          pBob.y - bobR * 0.36,
          bobR * 0.08,
          pBob.x,
          pBob.y,
          bobR
        );
        bobGrad.addColorStop(0, '#fef9c3');
        bobGrad.addColorStop(0.28, '#fb923c');
        bobGrad.addColorStop(0.76, '#c2410c');
        bobGrad.addColorStop(1, '#431407');
        ctx.fillStyle = bobGrad;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pBob.x, pBob.y, bobR, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(pBob.x - bobR * 0.34, pBob.y - bobR * 0.34, Math.max(1.8, bobR * 0.16), 0, Math.PI * 2);
        ctx.fill();
      }

      // 8. Force vectors scaled proportionally with mass m (θ and ω_kritik remain independent)
      if (lab.showVectors) {
        const mgLen = 0.96 * mScale;
        lab.drawVector(bobX, bobY, 0, -mgLen, { color: PALETTE.blue, label: 'G' });
        const tDirX = (pivot.x - bobX) / Math.max(0.1, st.L);
        const tDirY = (pivot.y - bobY) / Math.max(0.1, st.L);
        const tLen = Math.min(st.L * 0.72, mgLen / Math.max(0.32, Math.cos(theta)));
        lab.drawVector(bobX, bobY, tDirX * tLen, tDirY * tLen, { color: PALETTE.amber, label: 'T' });
        if (r > 0.05) {
          lab.drawVector(bobX, bobY, -bobX * 0.54 * mScale, 0, { color: PALETTE.red, label: 'Fₘ' });
        }
      }

      ctx.restore();
      lab.registerScrubHandle(
        'cone_len',
        0,
        -1.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.L;
          st.L = clamp(Number((Math.round((base + dyPx / 80) * 10) / 10).toFixed(1)), 1.0, 3.5);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ İp boyu L (m)', getValue: () => st.L }
      );
      lab.registerScrubHandle(
        'cone_omega',
        1.6,
        -2.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.omega;
          st.omega = clamp(Number((Math.round((base + dxPx / 55) * 10) / 10).toFixed(1)), 1.8, 5.5);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Açısal hız ω', getValue: () => st.omega }
      );
    },
    measure(st) {
      const { theta, radius: r, tension: T, centripetalForce: fm, period } = conicalPendulum(st);
      const thetaDeg = rad2deg(theta);
      return {
        metrics: [
          { label: 'Koni Açısı (θ)', value: fmt(thetaDeg, 1), unit: '°' },
          { label: 'Yörünge Yarıçapı', value: fmt(r, 2), unit: 'm' },
          { label: 'İp Gerilmesi (T)', value: fmt(T, 1), unit: 'N' },
          { label: 'Merkezcil Kuvvet', value: fmt(fm, 1), unit: 'N' },
          { label: 'Periyot', value: period === null ? '—' : fmt(period, 2), unit: 's' }
        ],
        headers: ['L (m)', 'ω (rad/s)', 'm (kg)', 'θ (°)', 'r (m)', 'T (N)', 'Fₘ (N)', 'Periyot (s)'],
        row: [fmt(st.L, 1), fmt(st.omega, 1), fmt(st.m, 1), fmt(thetaDeg, 1), fmt(r, 2), fmt(T, 1), fmt(fm, 1), period === null ? '—' : fmt(period, 2)],
        plot: {
          title: 'Koni Açısı – Açısal Hız İlişkisi',
          xLabel: 'Açısal Hız ω (rad/s)',
          yLabel: 'Koni Açısı θ (°)',
          xMin: 1.5,
          xMax: 5.5,
          yMin: 0,
          yMax: 90,
          color: PALETTE.amber,
          curveFn: (w) => rad2deg(conicalPendulum({ ...st, omega: w }).theta),
          point: { x: st.omega, y: thetaDeg }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.1.9-silindir — Döner Silindir (Rotor) ve Düşmeme Şartı
   * ========================================================================= */
  {
    code: 'FİZ.11.1.9-silindir',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Döner Silindir',
    relatedCodes: ['FİZ.11.1.9', 'FİZ.11.1.10', 'FİZ.11.1.10-yatay'],
    skill: 'FBAB9 • Kuvvet Analizi ve Modelleme',
    outcome: 'Döner silindirde cismin hareketini gözlemler ve kuvvet oklarını kullanarak yorumlar.',
    context: 'Tabanı açılan lunapark döner silindirinde (rotor) cismin duvarda kaymadan kalması.',
    steps: [
      'Tahmin Et: Döner silindirde taban çekildiğinde cismin düşmesini engelleyen ve merkezcil ivmeyi sağlayan kuvvetler hangileridir?',
      'Gözle: Silindir yarıçapı, açısal hız, duvar sürtünmesi ve kütleyi değiştirerek kayma sınırını ve normal/sürtünme oklarını incele.',
      'Açıkla: Cismin kaydığı ve kaymadığı iki denemede hangi kuvvetler farklıydı? Kuvvet oklarını kullanarak yorumla.'
    ],
    misconception: 'Cismin hareket yönüyle duvarın uyguladığı kuvvetin yönünü nasıl ayırt edersin?',
    boundary: 'Silindir düşey eksen etrafında sabit açısal hızla döner; hava direnci ihmal edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Normal Kuvvet (N)' },
      { color: PALETTE.emerald, label: 'Statik Sürtünme (fₛ)' },
      { color: PALETTE.blue, label: 'Ağırlık (G)' }
    ],
    controls: [
      { id: 'r', label: 'Silindir Yarıçapı', min: 2.0, max: 6.0, step: 0.5, default: 3.5, unit: 'm' },
      { id: 'omega', label: 'Açısal Hız', min: 1.0, max: 4.5, step: 0.1, default: 2.8, unit: 'rad/s' },
      { id: 'mu', label: 'Duvar Sürtünmesi', min: 0.20, max: 0.80, step: 0.05, default: 0.45, unit: '' },
      { id: 'm', label: 'Kütle', min: 20, max: 100, step: 10, default: 60, unit: 'kg' }
    ],
    presets: [
      { label: '2,8 rad/s', values: { r: 3.5, omega: 2.8, mu: 0.45, m: 60 } },
      { label: '2,5 rad/s', values: { r: 3.5, omega: 2.5, mu: 0.45, m: 60 } },
      { label: '1,6 rad/s', values: { r: 3.5, omega: 1.6, mu: 0.45, m: 60 } }
    ],
    probe: {
      question: 'Döner silindirde cismin düşmemesi için gerekli en küçük açısal hızda merkezcil kuvveti hangi kuvvet sağlar?',
      options: [
        'Hava direnci',
        'Cismin ağırlığı',
        'Yukarı yönlü statik sürtünme kuvveti',
        'Duvarın uyguladığı normal kuvvet (N)'
      ],
      correct: 3,
      explanation: 'Kuvvet oklarından hangisi merkeze doğru? Taban açıldığında hangi koşullarda kayma gözlüyorsun?'
    },
    init(st) {
      st.spin = 0;
      st.yOffset = 0; // 0 = pinned at mid-wall, negative = sliding down
      st.vy = 0;
      st.finished = false;
    },
    onControlChange(st) {
      const wMin = Math.sqrt(G / (st.mu * st.r));
      if (st.omega >= wMin) {
        st.yOffset = 0;
        st.vy = 0;
        st.finished = false;
      }
    },
    update(st, dt) {
      st.spin += st.omega * dt;
      const wMin = Math.sqrt(G / (st.mu * st.r));
      if (st.omega < wMin) {
        const ay = -(G - st.mu * st.omega * st.omega * st.r);
        st.vy += ay * dt;
        st.yOffset += st.vy * dt;
        if (st.yOffset <= -2.1) {
          st.yOffset = -2.1;
          st.vy = 0;
          st.finished = true;
        }
      } else {
        st.yOffset = 0;
        st.vy = 0;
      }
    },
    render2D(lab, st) {
      const halfW = clamp(st.r * 0.68, 1.8, 3.6);
      // Leave room for the scale on the right even at maximum radius.
      const stageHeight = lab.height - lab.insets.top - lab.insets.bottom;
      lab.setView(0.32, 0.12, Math.max(7.55, 2 * halfW + 2.65), 'm', stageHeight < 340 ? 9.35 : 8.2);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const topY = 2.35;
      const botY = -2.15;
      const pTL = lab.toScreen(-halfW, topY);
      const pBR = lab.toScreen(halfW, botY);
      const drumW = pBR.x - pTL.x;
      const drumH = pBR.y - pTL.y;
      const cx = (pTL.x + pBR.x) * 0.5;
      const rimRy = clamp(drumW * 0.13, 14, 28);

      const wMin = Math.sqrt(G / (st.mu * st.r));
      const pinned = st.omega >= wMin;

      ctx.save();

      const isDark = lab.isDark;
      const traceEllipse = (ecx, ecy, erx, ery, a0 = 0, a1 = Math.PI * 2, ccw = false, newPath = true) => {
        ctx.save();
        ctx.translate(ecx, ecy);
        ctx.scale(Math.max(0.01, erx), Math.max(0.01, ery));
        if (newPath) ctx.beginPath();
        ctx.arc(0, 0, 1, a0, a1, ccw);
        ctx.restore();
      };
      const traceDrumPath = () => {
        ctx.beginPath();
        ctx.moveTo(pTL.x, pTL.y);
        ctx.lineTo(pTL.x, pBR.y);
        traceEllipse(cx, pBR.y, drumW * 0.5, rimRy, Math.PI, 0, true, false);
        ctx.lineTo(pBR.x, pTL.y);
        traceEllipse(cx, pTL.y, drumW * 0.5, rimRy, 0, Math.PI, true, false);
        ctx.closePath();
      };
      const drawBadge = (text, bx, by, color, align = 'center', italic = false) => {
        ctx.save();
        ctx.font = `${italic ? 'italic ' : ''}700 11px "Inter", system-ui, sans-serif`;
        const tw = typeof ctx.measureText === 'function' ? ctx.measureText(text).width : text.length * 6.4;
        const pw = Math.max(24, tw + 12);
        const ph = 18;
        const x0 = align === 'left' ? bx : bx - pw * 0.5;
        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.88)';
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(100, 116, 139, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x0, by - ph * 0.5, pw, ph, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x0 + pw * 0.5, by + 0.3);
        ctx.restore();
      };

      // Offset motor module and exposed drive belt below the rotor.
      const driveY = pBR.y + rimRy + 19;
      const motorX = cx - drumW * 0.34;
      const endX = cx + drumW * 0.32;
      ctx.fillStyle = '#263e43';
      ctx.beginPath();
      ctx.roundRect(motorX - 25, driveY - 14, endX - motorX + 50, 40, 5);
      ctx.fill();
      ctx.strokeStyle = '#74908c';
      ctx.strokeRect(motorX - 17, driveY - 10, endX - motorX + 34, 28);
      ctx.strokeStyle = '#d4aa6d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(motorX, driveY - 6);
      ctx.lineTo(cx, driveY - 9);
      ctx.arc(cx, driveY, 9, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(motorX, driveY + 6);
      ctx.arc(motorX, driveY, 6, Math.PI / 2, 3 * Math.PI / 2);
      ctx.stroke();
      for (const [x, radius] of [[motorX, 4], [cx, 7]]) {
        ctx.fillStyle = '#91aca7';
        ctx.beginPath();
        ctx.arc(x, driveY, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#223137';
        ctx.beginPath();
        ctx.arc(x, driveY, radius - 1, st.spin, st.spin + Math.PI);
        ctx.stroke();
      }
      ctx.fillStyle = pinned ? '#7bd7b2' : '#ec957f';
      ctx.beginPath();
      ctx.roundRect(endX + 5, driveY - 2, 8, 5, 2);
      ctx.fill();

      // 2. Cylindrical shaded rotor interior wall with exterior elevation shadow
      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.58)' : 'rgba(15, 23, 42, 0.24)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      const cylGrad = ctx.createLinearGradient(pTL.x, pTL.y, pBR.x, pTL.y);
      if (isDark) {
        cylGrad.addColorStop(0, '#090f1d');
        cylGrad.addColorStop(0.20, '#1e293b');
        cylGrad.addColorStop(0.46, '#3b4c63');
        cylGrad.addColorStop(0.78, '#1e293b');
        cylGrad.addColorStop(1, '#090f1d');
      } else {
        cylGrad.addColorStop(0, '#64748b');
        cylGrad.addColorStop(0.20, '#cbd5e1');
        cylGrad.addColorStop(0.46, '#f8fafc');
        cylGrad.addColorStop(0.78, '#cbd5e1');
        cylGrad.addColorStop(1, '#475569');
      }
      ctx.fillStyle = cylGrad;
      traceDrumPath();
      ctx.fill();
      ctx.restore();

      // 3. Clipped rotating vertical ribs, specular sweep, textured friction liner & rotating inner floor pan
      ctx.save();
      traceDrumPath();
      ctx.clip();

      const ribCount = 12;
      for (let i = 0; i < ribCount; i++) {
        const ang = (st.spin + (i * Math.PI * 2) / ribCount) % (Math.PI * 2);
        const sinA = Math.sin(ang);
        const cosA = Math.cos(ang);
        const rx = cx + cosA * (drumW * 0.5);
        const isFront = sinA >= 0;
        ctx.strokeStyle = isFront
          ? (isDark ? 'rgba(56, 189, 248, 0.26)' : 'rgba(15, 23, 42, 0.20)')
          : (isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(51, 65, 85, 0.11)');
        ctx.lineWidth = isFront ? 2.4 : 1.2;
        ctx.beginPath();
        ctx.moveTo(rx, pTL.y - rimRy);
        ctx.lineTo(rx, pBR.y + rimRy);
        ctx.stroke();
      }

      // Soft vertical cylindrical glass/metal highlight streak
      const streakG = ctx.createLinearGradient(pTL.x + drumW * 0.24, 0, pTL.x + drumW * 0.44, 0);
      streakG.addColorStop(0, 'rgba(255, 255, 255, 0)');
      streakG.addColorStop(0.5, isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.44)');
      streakG.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = streakG;
      ctx.fillRect(pTL.x + drumW * 0.24, pTL.y - rimRy, drumW * 0.20, drumH + rimRy * 2);

      // Tactile cross-hatched grip friction liner strip along inner right contact wall (opacity reflects μ)
      const gripAlpha = clamp(0.12 + st.mu * 0.28, 0.12, 0.38);
      const gripW = Math.min(20, drumW * 0.12);
      ctx.fillStyle = isDark ? `rgba(217, 119, 6, ${(gripAlpha * 0.32).toFixed(2)})` : `rgba(180, 83, 9, ${(gripAlpha * 0.24).toFixed(2)})`;
      ctx.fillRect(pBR.x - gripW, pTL.y, gripW, drumH);
      ctx.strokeStyle = isDark
        ? `rgba(251, 191, 36, ${gripAlpha.toFixed(2)})`
        : `rgba(120, 53, 15, ${gripAlpha.toFixed(2)})`;
      ctx.lineWidth = 0.95;
      for (let gy = pTL.y; gy < pBR.y; gy += 6.5) {
        ctx.beginPath();
        ctx.moveTo(pBR.x - gripW, gy);
        ctx.lineTo(pBR.x - 1, gy + 4.5);
        ctx.moveTo(pBR.x - 1, gy);
        ctx.lineTo(pBR.x - gripW, gy + 4.5);
        ctx.stroke();
      }

      // Recessed inner rotor floor pan with radial shading & spin-synced floor seams
      const flrG = ctx.createRadialGradient(cx, pBR.y, 4, cx, pBR.y, drumW * 0.5);
      flrG.addColorStop(0, isDark ? 'rgba(51, 65, 85, 0.72)' : 'rgba(148, 163, 184, 0.38)');
      flrG.addColorStop(1, isDark ? 'rgba(2, 6, 23, 0.82)' : 'rgba(71, 85, 105, 0.46)');
      ctx.fillStyle = flrG;
      traceEllipse(cx, pBR.y, drumW * 0.5, rimRy);
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(30, 41, 59, 0.22)';
      ctx.lineWidth = 1;
      for (let si = 0; si < 6; si++) {
        const sa = st.spin + (si * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, pBR.y);
        ctx.lineTo(cx + Math.cos(sa) * (drumW * 0.48), pBR.y + Math.sin(sa) * (rimRy * 0.96));
        ctx.stroke();
      }
      ctx.restore();

      // 4. Back half of top ellipse rim
      ctx.strokeStyle = isDark ? '#64748b' : '#475569';
      ctx.lineWidth = 2.8;
      traceEllipse(cx, pTL.y, drumW * 0.5, rimRy, Math.PI, Math.PI * 2);
      ctx.stroke();

      // 5. Central spin axis + glowing curved ω rotation indicator arrow at top
      const pAxisTop = lab.toScreen(0, topY + 0.85);
      const pAxisBot = lab.toScreen(0, botY - 0.5);
      ctx.strokeStyle = PALETTE.amber;
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pAxisTop.x, pAxisTop.y);
      ctx.lineTo(pAxisBot.x, pAxisBot.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const spinArcY = pTL.y - rimRy - 16;
      ctx.save();
      ctx.shadowColor = 'rgba(245, 158, 11, 0.55)';
      ctx.shadowBlur = 7;
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2.4;
      traceEllipse(cx, spinArcY, 26, 9, 0.25, Math.PI * 1.65);
      ctx.stroke();
      const ahX = cx + Math.cos(Math.PI * 1.65) * 26;
      const ahY = spinArcY + Math.sin(Math.PI * 1.65) * 9;
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.moveTo(ahX + 6, ahY - 1);
      ctx.lineTo(ahX - 3, ahY - 5);
      ctx.lineTo(ahX - 1, ahY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawBadge(`ω = ${fmt(st.omega, 1)} rad/s`, cx + 32, spinArcY, isDark ? '#fbbf24' : '#92400e', 'left');

      // Horizontal radius reference line r (axis -> wall)
      const pMidAxis = lab.toScreen(0, 0.25 + st.yOffset);
      const bx = halfW - 0.30;
      const by = 0.25 + st.yOffset;
      const pBlock = lab.toScreen(bx, by);
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.50)' : 'rgba(51, 65, 85, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(pMidAxis.x, pMidAxis.y);
      ctx.lineTo(pBlock.x, pBlock.y);
      ctx.stroke();
      ctx.setLineDash([]);
      if (Math.abs(pBlock.x - pMidAxis.x) > 48) {
        drawBadge(`r = ${fmt(st.r, 1)} m`, (pMidAxis.x + pBlock.x) * 0.5, pMidAxis.y - 12, isDark ? '#e2e8f0' : '#1e293b', 'center', true);
      }

      // 6. Metallic outer walls + double-lip brushed-bronze flange bands & spin-synced rivets
      ctx.strokeStyle = isDark ? '#94a3b8' : '#1e293b';
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.moveTo(pTL.x, pTL.y);
      ctx.lineTo(pTL.x, pBR.y);
      ctx.moveTo(pBR.x, pTL.y);
      ctx.lineTo(pBR.x, pBR.y);
      ctx.stroke();

      const flgG = ctx.createLinearGradient(pTL.x, 0, pBR.x, 0);
      flgG.addColorStop(0, '#78350f');
      flgG.addColorStop(0.32, '#f59e0b');
      flgG.addColorStop(0.55, '#fde68a');
      flgG.addColorStop(0.82, '#b45309');
      flgG.addColorStop(1, '#451a03');
      for (const ryPos of [pTL.y, pBR.y]) {
        ctx.strokeStyle = flgG;
        ctx.lineWidth = 4.2;
        traceEllipse(cx, ryPos, drumW * 0.5, rimRy, 0, Math.PI);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(254, 243, 199, 0.62)';
        ctx.lineWidth = 1.1;
        traceEllipse(cx, ryPos - 1.1, Math.max(2, drumW * 0.5 - 0.5), Math.max(1, rimRy - 0.5), 0.08, Math.PI - 0.08);
        ctx.stroke();
        for (let ri = 0; ri < 8; ri++) {
          const ang = (st.spin + (ri * Math.PI * 2) / 8) % (Math.PI * 2);
          if (ang > 0.12 && ang < Math.PI - 0.12) {
            const rvx = cx + Math.cos(ang) * (drumW * 0.5);
            const rvy = ryPos + Math.sin(ang) * rimRy;
            ctx.fillStyle = '#fef3c7';
            ctx.beginPath();
            ctx.arc(rvx, rvy, 1.65, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      const scaleX = pBR.x + 16;
      ctx.strokeStyle = isDark ? '#9dbcb7' : '#496d68';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(scaleX, pTL.y + 18);
      ctx.lineTo(scaleX, pBR.y - 5);
      for (let i = 0; i <= 8; i++) {
        const y = pTL.y + 18 + (drumH - 23) * i / 8;
        ctx.moveTo(scaleX, y);
        ctx.lineTo(scaleX + (i % 2 === 0 ? 9 : 5), y);
      }
      ctx.stroke();
      ctx.fillStyle = pinned ? '#2b9477' : '#d77d57';
      ctx.beginPath();
      ctx.moveTo(scaleX - 3, pBlock.y);
      ctx.lineTo(scaleX - 13, pBlock.y - 4);
      ctx.lineTo(scaleX - 13, pBlock.y + 4);
      ctx.closePath();
      ctx.fill();

      // 7. 3D-shaded rider block scaled visibly with mass m
      const mNorm = clamp((st.m - 20) / 80, 0, 1);
      const mScale = 0.76 + mNorm * 0.50;
      const bw = Math.max(11, 0.54 * lab.scale * (0.82 + mNorm * 0.36));
      const bh = Math.max(16, 0.82 * lab.scale * (0.80 + mNorm * 0.40));
      const blkX = pBlock.x - bw * 0.5;
      const blkY = pBlock.y - bh * 0.5;

      if (!pinned) {
        // Subtle downward slip motion trails above sliding block
        for (let s = 0; s < 3; s++) {
          const lx = blkX + bw * (0.25 + s * 0.25);
          const sg = ctx.createLinearGradient(0, blkY - 18, 0, blkY - 2);
          sg.addColorStop(0, 'rgba(239, 68, 68, 0)');
          sg.addColorStop(1, 'rgba(239, 68, 68, 0.62)');
          ctx.strokeStyle = sg;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(lx, blkY - 18);
          ctx.lineTo(lx, blkY - 2);
          ctx.stroke();
        }
      }

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.44)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = -3;
      ctx.shadowOffsetY = 3;
      const blkGrad = ctx.createLinearGradient(blkX, blkY, blkX + bw, blkY + bh);
      if (pinned) {
        blkGrad.addColorStop(0, '#fed7aa');
        blkGrad.addColorStop(0.28, '#fb923c');
        blkGrad.addColorStop(0.72, '#ea580c');
        blkGrad.addColorStop(1, '#7c2d12');
      } else {
        blkGrad.addColorStop(0, '#fecaca');
        blkGrad.addColorStop(0.28, '#f87171');
        blkGrad.addColorStop(0.72, '#dc2626');
        blkGrad.addColorStop(1, '#7f1d1d');
      }
      ctx.fillStyle = blkGrad;
      ctx.beginPath();
      ctx.roundRect(blkX, blkY, bw, bh, 5.5);
      ctx.fill();
      ctx.restore();

      // Clipped diagonal specular face highlight + machined bevel edge
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(blkX, blkY, bw, bh, 5.5);
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath();
      ctx.moveTo(blkX, blkY);
      ctx.lineTo(blkX + bw * 0.62, blkY);
      ctx.lineTo(blkX, blkY + bh * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(blkX, blkY, bw, bh, 5.5);
      ctx.stroke();

      // Center-of-mass brass indicator stud
      const comG = ctx.createRadialGradient(pBlock.x - 1, pBlock.y - 1, 0.4, pBlock.x, pBlock.y, 3.6);
      comG.addColorStop(0, '#ffffff');
      comG.addColorStop(1, '#334155');
      ctx.fillStyle = comG;
      ctx.beginPath();
      ctx.arc(pBlock.x, pBlock.y, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Glowing contact grip seam strip between block & drum wall
      ctx.save();
      ctx.shadowColor = pinned ? '#10b981' : '#ef4444';
      ctx.shadowBlur = 9;
      ctx.fillStyle = pinned ? '#34d399' : '#f87171';
      ctx.beginPath();
      ctx.roundRect(pBlock.x + bw * 0.5 - 2.2, pBlock.y - bh * 0.44, 4.4, bh * 0.88, 2);
      ctx.fill();
      ctx.restore();

      // 8. Force vectors on rider scaled proportionally with mass m (ω_min remains independent)
      if (lab.showVectors) {
        const mgLen = 1.15 * mScale;
        const nLen = clamp((st.omega * st.omega * st.r) / G, 0.35, 2.0) * 0.92 * mScale;
        const fsLen = pinned ? mgLen : mgLen * ((st.mu * st.omega * st.omega * st.r) / G);
        lab.drawVector(bx, by, 0, -mgLen, { color: PALETTE.blue, label: 'G' });
        lab.drawVector(bx, by, 0, fsLen, { color: PALETTE.emerald, label: 'f_s' });
        lab.drawVector(bx, by, -nLen, 0, { color: PALETTE.cyan, label: 'N' });
      }

      lab.queueLabel(
        pinned ? 'Duvarda tutunuyor' : 'Aşağı kayıyor',
        0,
        4.22,
        { color: pinned ? PALETTE.emerald : PALETTE.red }
      );
      ctx.restore();
      lab.registerScrubHandle(
        'cyl_omega',
        0,
        -2.1,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.omega;
          st.omega = clamp(Number((Math.round((base + dxPx / 55) * 10) / 10).toFixed(1)), 1.0, 4.5);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.blue, axis: 'x', hint: '⇄ Açısal hız ω', getValue: () => st.omega }
      );
      lab.registerScrubHandle(
        'cyl_mu',
        2.4,
        -0.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.mu;
          st.mu = clamp(Number((Math.round((base - dyPx / 200) * 20) / 20).toFixed(2)), 0.2, 0.8);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'y', hint: '↕ Sürtünme μ', getValue: () => st.mu }
      );
    },
    measure(st) {
      const wMin = Math.sqrt(G / (st.mu * st.r));
      const N = st.m * st.omega * st.omega * st.r;
      const fsMax = st.mu * N;
      const mg = st.m * G;
      const pinned = st.omega >= wMin;
      return {
        slipping: !pinned,
        metrics: [
          { label: 'Normal Kuvvet (N)', value: fmt(N, 0), unit: 'N' },
          { label: 'Maks. Sürtünme', value: fmt(fsMax, 0), unit: 'N' },
          { label: 'Ağırlık (G)', value: fmt(mg, 0), unit: 'N' },
          { label: 'Kritik ω_min', value: fmt(wMin, 2), unit: 'rad/s' },
          { label: 'Durum', value: pinned ? 'Tutunuyor' : 'Kayıyor', unit: '' }
        ],
        headers: ['r (m)', 'ω (rad/s)', 'μₛ', 'N (N)', 'fₛ,max (N)', 'G (N)', 'Durum'],
        row: [fmt(st.r, 1), fmt(st.omega, 1), fmt(st.mu, 2), fmt(N, 0), fmt(fsMax, 0), fmt(mg, 0), pinned ? 'Tutunuyor' : 'Kayıyor'],
        plot: {
          title: 'Maksimum Sürtünme Kuvveti – Açısal Hız',
          xLabel: 'Açısal Hız ω (rad/s)',
          yLabel: 'Kuvvet (N)',
          xMin: 0.5,
          xMax: 4.5,
          yMin: 0,
          yMax: Math.max(mg * 1.8, st.mu * st.m * 20.25 * st.r * 1.05),
          color: PALETTE.emerald,
          curveFn: (w) => st.mu * st.m * w * w * st.r,
          point: { x: st.omega, y: fsMax }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.1.11-dusey — Düşey Düzlemde Çembersel Hareket ve Kritik Hız
   * ========================================================================= */
  {
    code: 'FİZ.11.1.11-dusey',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Düşey Düzlemde Çembersel Hareket',
    relatedCodes: ['FİZ.11.1.9', 'FİZ.11.1.10', 'FİZ.12.2.5'],
    skill: 'Enerji ve Kuvvet Sentezi',
    outcome: 'Düşey çemberde hareketi izleyerek sürat, konum ve ip gerilmesi arasındaki ilişkiyi araştırır.',
    context: 'Düşey düzlemde ip ucunda veya lunapark rayında dönen cismin en alt ve en üst noktalardaki gerilme analizi.',
    steps: [
      'Tahmin Et: Bir tam tur boyunca ip gerilmesinin nasıl değişmesini beklersin?',
      'Gözle: İki farklı başlangıç sürati seç. Her denemede cismin izlediği yolu ve ulaşabildiği yüksekliği kaydet.',
      'Canlı grafikte ip gerilmesinin 0° (en alt) ile 180° (en üst) arasındaki değişimini karşılaştır.'
    ],
    misconception: 'Aynı çemberde iki farklı konum için hız ve gerilme oklarını karşılaştır. Hangi farkları gözlemledin?',
    boundary: 'Sürtünme ve hava direnci ihmal edilir.',
    legend: [
      { color: PALETTE.amber, label: 'İp Gerilmesi / Ray Tepkisi (T)' },
      { color: PALETTE.blue, label: 'Ağırlık (G)' },
      { color: PALETTE.emerald, label: 'Anlık Hız (v)' }
    ],
    controls: [
      { id: 'r', label: 'Yörünge Yarıçapı', min: 1.5, max: 4.5, step: 0.5, default: 2.5, unit: 'm' },
      { id: 'v0', label: 'En Alt Nokta Sürati', min: 6.0, max: 18.0, step: 0.5, default: 12.5, unit: 'm/s' },
      { id: 'm', label: 'Kütle', min: 0.5, max: 4.0, step: 0.5, default: 1.5, unit: 'kg' }
    ],
    presets: [
      { label: '13 m/s', values: { r: 2.5, v0: 13.0, m: 1.5 } },
      { label: '11,5 m/s', values: { r: 2.5, v0: 11.5, m: 1.5 } },
      { label: '8,5 m/s', values: { r: 2.5, v0: 8.5, m: 1.5 } }
    ],
    probe: {
      question: 'Başlangıç süratini değiştirerek tam tur sınırına yaklaştığında tepe noktasındaki ip gerilmesi için ne öngörürsün?',
      options: [
        'Alt noktadaki değerine yaklaşır.',
        'Sıfıra yaklaşır.',
        'Ağırlığın iki katına yaklaşır.',
        'Her süratte aynı kalır.'
      ],
      correct: 1,
      explanation: 'Tam turu tamamlayan iki denemede tepe noktasındaki gerilmeleri karşılaştır. Başlangıç süratini küçük adımlarla değiştirerek tahminini sına.'
    },
    init(st) {
      st.phi = 0; // 0 = bottom, PI = top
      st.dir = 1;
      st.detached = false;
      st.x = 0;
      st.y = -st.r;
      st.vx = st.v0;
      st.vy = 0;
      st.trail = [];
      st.finished = false;
    },
    onControlChange(st) {
      st.phi = 0;
      st.dir = 1;
      st.detached = false;
      st.x = 0;
      st.y = -st.r;
      st.vx = st.v0;
      st.vy = 0;
      st.trail = [];
      st.finished = false;
    },
    update(st, dt) {
      if (!st.detached) {
        const dir = st.dir || 1;
        const vSq = st.v0 * st.v0 - 2 * G * st.r * (1 - Math.cos(st.phi));
        const tensionOverM = vSq / st.r + G * Math.cos(st.phi);
        if (Math.cos(st.phi) < 0 && tensionOverM <= 0) {
          st.detached = true;
          const v = Math.sqrt(Math.max(0, vSq));
          st.vx = dir * v * Math.cos(st.phi);
          st.vy = dir * v * Math.sin(st.phi);
        } else if (vSq <= 0.02 && Math.cos(st.phi) >= 0) {
          // Alt yarıda ip gevşemez; cisim sarkaç gibi geri salınır (dt-bağımlı)
          st.dir = -dir;
          const stepAng = Math.min(0.06, Math.max(0.002, (G * Math.abs(Math.sin(st.phi)) / Math.max(0.2, st.r)) * dt * dt * 0.5 + 0.002));
          st.phi = (st.phi + st.dir * stepAng + Math.PI * 2) % (Math.PI * 2);
          const vNext = Math.sqrt(Math.max(0, st.v0 * st.v0 - 2 * G * st.r * (1 - Math.cos(st.phi))));
          st.x = st.r * Math.sin(st.phi);
          st.y = -st.r * Math.cos(st.phi);
          st.vx = st.dir * vNext * Math.cos(st.phi);
          st.vy = st.dir * vNext * Math.sin(st.phi);
        } else {
          const v = Math.sqrt(Math.max(0, vSq));
          const nextPhi = st.phi + dir * (v / st.r) * dt;
          const nextVSq = st.v0 * st.v0 - 2 * G * st.r * (1 - Math.cos(nextPhi));
          if (nextVSq < 0 && Math.cos(nextPhi) >= 0) {
            st.dir = -dir;
            st.phi = Math.max(0, st.phi + st.dir * Math.min(0.015, (v / st.r) * dt * 0.5));
          } else {
            st.phi = ((nextPhi % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          }
          const vCurr = Math.sqrt(Math.max(0, st.v0 * st.v0 - 2 * G * st.r * (1 - Math.cos(st.phi))));
          st.x = st.r * Math.sin(st.phi);
          st.y = -st.r * Math.cos(st.phi);
          st.vx = (st.dir || 1) * vCurr * Math.cos(st.phi);
          st.vy = (st.dir || 1) * vCurr * Math.sin(st.phi);
        }
      } else {
        // Semi-implicit Euler preserves ballistic arc better
        st.vy -= G * dt;
        st.x += st.vx * dt;
        st.y += (st.vy + 0.5 * G * dt) * dt;
        if (st.y < -st.r * 1.35) {
          st.finished = true;
        }
      }
      st.trail.push({ x: st.x, y: st.y });
      if (st.trail.length > 75) st.trail.shift();
    },
    render2D(lab, st) {
      const span = st.r * 3.1;
      lab.setView(0, -0.1, span, 'm', span * 0.90);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const isDark = lab.isDark;
      const c = lab.toScreen(0, 0);
      const rPx = st.r * lab.scale;
      const pBob = lab.toScreen(st.x, st.y);

      const v0Min = Math.sqrt(5 * G * st.r);
      const completes = st.v0 >= v0Min && !st.detached;

      ctx.save();

      // Grounded laboratory bench/floor beneath the circular gantry stand
      const benchYWorld = -st.r * 1.24;
      lab.drawLabBench(benchYWorld, -st.r * 1.48, st.r * 1.48, { thickness: st.r * 0.10 });
      const pBench = lab.toScreen(0, benchYWorld);

      // Machined steel gantry support frame holding the vertical ring & central pivot axle
      const postHalfW = rPx * 1.02;
      const postW = Math.max(8, rPx * 0.075);
      const beamTopY = c.y - rPx - Math.max(10, rPx * 0.08);
      const standGrad = ctx.createLinearGradient(c.x - postHalfW, 0, c.x + postHalfW, 0);
      standGrad.addColorStop(0, isDark ? '#1e293b' : '#475569');
      standGrad.addColorStop(0.5, isDark ? '#475569' : '#64748b');
      standGrad.addColorStop(1, isDark ? '#0f172a' : '#334155');

      // Subtle floor contact shadow under gantry
      const shG = ctx.createRadialGradient(c.x, pBench.y, 6, c.x, pBench.y, postHalfW * 1.15);
      shG.addColorStop(0, isDark ? 'rgba(0,0,0,0.52)' : 'rgba(15,23,42,0.22)');
      shG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shG;
      ctx.fillRect(c.x - postHalfW * 1.15, pBench.y - 6, postHalfW * 2.3, 12);

      // Left & right support columns anchored to bolted base plates on the bench
      ctx.fillStyle = standGrad;
      ctx.strokeStyle = isDark ? '#64748b' : '#1e293b';
      ctx.lineWidth = 1.2;
      for (const sgn of [-1, 1]) {
        const px = sgn < 0 ? c.x - postHalfW - postW * 0.5 : c.x + postHalfW - postW * 0.5;
        ctx.beginPath();
        ctx.roundRect(px, c.y, postW, pBench.y - c.y, 3);
        ctx.fill();
        ctx.stroke();

        // Diagonal gusset brace tying column to bench base
        ctx.strokeStyle = isDark ? '#334155' : '#475569';
        ctx.lineWidth = Math.max(4, postW * 0.45);
        ctx.beginPath();
        ctx.moveTo(c.x + sgn * postHalfW, pBench.y - (pBench.y - c.y) * 0.34);
        ctx.lineTo(c.x + sgn * (postHalfW * 0.72), pBench.y - 4);
        ctx.stroke();

        // Bolted foot plate
        ctx.fillStyle = isDark ? '#334155' : '#475569';
        ctx.strokeStyle = isDark ? '#94a3b8' : '#1e293b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(c.x + sgn * postHalfW - postW * 1.8, pBench.y - 7, postW * 3.6, 7, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#d97706';
        for (const bx of [-postW * 1.2, postW * 1.2]) {
          ctx.beginPath();
          ctx.arc(c.x + sgn * postHalfW + bx, pBench.y - 3.5, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = standGrad;
      }

      // Horizontal rear axle crossbeam connecting left & right columns through the pivot
      const beamH = Math.max(7, postW * 0.72);
      ctx.fillStyle = standGrad;
      ctx.strokeStyle = isDark ? '#64748b' : '#1e293b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(c.x - postHalfW, c.y - beamH * 0.5, postHalfW * 2, beamH, 3);
      ctx.fill();
      ctx.stroke();

      // Ring mount brackets at left & right joining the steel track ring
      for (const ang of [0, Math.PI]) {
        const bx = c.x + Math.cos(ang) * rPx;
        const by = c.y + Math.sin(ang) * rPx;
        ctx.fillStyle = isDark ? '#64748b' : '#475569';
        ctx.fillRect(bx - 5, by - 5, 10, 10);
      }

      // Multi-layered machined steel circular track ring
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(15, 23, 42, 0.18)';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isDark ? '#334155' : '#64748b';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.45)' : 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(c.x, c.y, rPx - 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Cardinal degree ticks (0° bottom, 90° right, 180° top, 270° left)
      const ticks = [
        { ang: Math.PI / 2, lbl: '0°', dx: 0, dy: 16 },
        { ang: 0, lbl: '90°', dx: 20, dy: 0 },
        { ang: -Math.PI / 2, lbl: '180°', dx: 0, dy: -16 },
        { ang: Math.PI, lbl: '270°', dx: -24, dy: 0 }
      ];
      ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const tk of ticks) {
        const tx = c.x + Math.cos(tk.ang) * rPx;
        const ty = c.y + Math.sin(tk.ang) * rPx;
        ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
        ctx.beginPath();
        ctx.arc(tx, ty, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
        ctx.fillText(tk.lbl, tx + tk.dx, ty + tk.dy);
      }

      // Vertical reference centerline (height axis)
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.30)' : 'rgba(51, 65, 85, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(c.x, beamTopY + 8);
      ctx.lineTo(c.x, c.y + rPx);
      ctx.stroke();
      ctx.restore();

      // Fading luminous comet trail
      if (st.trail.length > 1) {
        ctx.lineCap = 'round';
        for (let i = 1; i < st.trail.length; i++) {
          const a = i / st.trail.length;
          const p0 = lab.toScreen(st.trail[i - 1].x, st.trail[i - 1].y);
          const p1 = lab.toScreen(st.trail[i].x, st.trail[i].y);
          ctx.strokeStyle = st.detached
            ? `rgba(239, 68, 68, ${(a * 0.72).toFixed(2)})`
            : `rgba(45, 212, 191, ${(a * 0.78).toFixed(2)})`;
          ctx.lineWidth = Math.max(1.2, a * 4.4);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // Braided metallic-amber cord (taut solid when attached, slack dashed when detached)
      ctx.save();
      ctx.lineCap = 'round';
      if (st.detached) {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.quadraticCurveTo((c.x + pBob.x) * 0.5, Math.max(c.y, pBob.y) + 22, pBob.x, pBob.y);
        ctx.stroke();
      } else {
        ctx.strokeStyle = isDark ? '#020617' : '#1e293b';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(pBob.x, pBob.y);
        ctx.stroke();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(pBob.x, pBob.y);
        ctx.stroke();
      }
      ctx.restore();

      // Machined brass central bearing pivot hub
      const hubOuter = ctx.createRadialGradient(c.x - 2, c.y - 2, 1, c.x, c.y, 11);
      hubOuter.addColorStop(0, '#fef3c7');
      hubOuter.addColorStop(0.5, '#d97706');
      hubOuter.addColorStop(1, '#78350f');
      ctx.fillStyle = hubOuter;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Photorealistic brass pendulum bob (or chrome sphere on detachment) with procedural fallback
      const mNorm = clamp((st.m - 0.5) / 3.5, 0, 1);
      const bobR = clamp(10.5 + mNorm * 7.5, 10, 19);
      const dxC = c.x - pBob.x;
      const dyC = c.y - pBob.y;
      const dC = Math.max(1, Math.hypot(dxC, dyC));
      const bobAngle = Math.atan2(dyC, dxC) + Math.PI * 0.5;
      const bobSpriteDrawn = drawSimSprite(
        ctx,
        st.detached ? 'chrome_sphere' : 'brass_bob',
        pBob.x,
        pBob.y,
        0,
        {
          targetH: st.detached ? bobR * 2.08 : bobR * 2.45,
          anchorY: 'center',
          angle: st.detached ? 0 : bobAngle,
          shadow: true,
          shadowBlur: 9,
          shadowOffsetY: 3
        }
      );
      if (!bobSpriteDrawn) {
        if (!st.detached) {
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(pBob.x + (dxC / dC) * (bobR + 1.4), pBob.y + (dyC / dC) * (bobR + 1.4), 3.1, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 9;
        ctx.shadowOffsetY = 3;
        const bobGrad = ctx.createRadialGradient(
          pBob.x - bobR * 0.36, pBob.y - bobR * 0.36, bobR * 0.08,
          pBob.x, pBob.y, bobR
        );
        if (st.detached) {
          bobGrad.addColorStop(0, '#fecaca');
          bobGrad.addColorStop(0.32, '#ef4444');
          bobGrad.addColorStop(0.82, '#b91c1c');
          bobGrad.addColorStop(1, '#450a0a');
        } else {
          bobGrad.addColorStop(0, '#fef9c3');
          bobGrad.addColorStop(0.28, '#fb923c');
          bobGrad.addColorStop(0.76, '#ea580c');
          bobGrad.addColorStop(1, '#431407');
        }
        ctx.fillStyle = bobGrad;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pBob.x, pBob.y, bobR, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(pBob.x - bobR * 0.34, pBob.y - bobR * 0.34, Math.max(1.8, bobR * 0.16), 0, Math.PI * 2);
        ctx.fill();
      }

      // Vectors
      if (lab.showVectors) {
        const mgLen = st.r * 0.34;
        lab.drawVector(st.x, st.y, 0, -mgLen, { color: PALETTE.blue, label: 'G' });
        const vScale = (st.r * 0.42) / Math.max(8, st.v0);
        lab.drawVector(st.x, st.y, st.vx * vScale, st.vy * vScale, { color: PALETTE.emerald, label: 'v' });
        if (!st.detached) {
          const vSq = Math.max(0, st.v0 * st.v0 - 2 * G * st.r * (1 - Math.cos(st.phi)));
          const tVal = Math.max(0, st.m * (vSq / st.r + G * Math.cos(st.phi)));
          const tLen = clamp(tVal / (st.m * G * 4), 0.12, 1.0) * st.r * 0.58;
          lab.drawVector(st.x, st.y, -Math.sin(st.phi) * tLen, Math.cos(st.phi) * tLen, { color: PALETTE.amber, label: 'T' });
        }
      }

      const statusMsg = st.detached ? 'Yörüngeden ayrıldı' : `Başlangıç sürati ${fmt(st.v0, 1)} m/s`;
      lab.queueLabel(
        statusMsg,
        0,
        st.r * 1.24,
        { color: completes ? PALETTE.emerald : st.detached ? PALETTE.red : PALETTE.amber }
      );
      ctx.restore();
    },
    measure(st) {
      const vSq = Math.max(0, st.v0 * st.v0 - 2 * G * st.r * (1 - Math.cos(st.phi)));
      const vNow = st.detached ? Math.hypot(st.vx, st.vy) : Math.sqrt(vSq);
      const tNow = st.detached ? 0 : Math.max(0, st.m * (vSq / st.r + G * Math.cos(st.phi)));
      const tBot = st.m * ((st.v0 * st.v0) / st.r + G);
      const vTopSq = st.v0 * st.v0 - 4 * G * st.r;
      const tTop = vTopSq >= G * st.r ? st.m * (vTopSq / st.r - G) : 0;
      const angleDeg = ((st.phi * 180) / Math.PI) % 360;
      return {
        metrics: [
          { label: 'Anlık Gerilme (T)', value: fmt(tNow, 1), unit: 'N' },
          { label: 'Anlık Sürat', value: fmt(vNow, 2), unit: 'm/s' },
          { label: 'En Alt Gerilme', value: fmt(tBot, 1), unit: 'N' },
          { label: 'En Üst Gerilme', value: fmt(tTop, 1), unit: 'N' },
          { label: 'Açı (φ)', value: fmt(angleDeg, 0), unit: '°' }
        ],
        headers: ['r (m)', 'v₀ (m/s)', 'm (kg)', 'φ (°)', 'v (m/s)', 'T (N)', 'T_üst (N)'],
        row: [fmt(st.r, 1), fmt(st.v0, 1), fmt(st.m, 1), fmt(angleDeg, 0), fmt(vNow, 2), fmt(tNow, 1), fmt(tTop, 1)],
        plot: {
          title: 'İp Gerilmesi – Yörünge Açısı',
          xLabel: 'Açı φ (°)',
          yLabel: 'Gerilme Kuvveti T (N)',
          xMin: 0,
          xMax: 360,
          yMin: 0,
          yMax: Math.ceil(tBot * 1.15),
          color: PALETTE.amber,
          curveFn: (deg) => {
            const rad = (deg * Math.PI) / 180;
            const vs = st.v0 * st.v0 - 2 * G * st.r * (1 - Math.cos(rad));
            return Math.max(0, st.m * (vs / st.r + G * Math.cos(rad)));
          },
          point: { x: angleDeg, y: tNow }
        }
      };
    }
  }
];
