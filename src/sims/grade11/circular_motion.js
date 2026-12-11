/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Düzgün Çembersel Hareket (Ek Uygulamalar)
 * MEB TYMM 2024: FİZ.11.1.11 (Yatay Viraj, Konik Sarkaç, Döner Silindir, Düşey Çember)
 */
import { CONST, clamp, conicalPendulum, fmt, rad2deg } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';

const G = CONST.g || 9.81;

export const GRADE11_CIRCULAR_EXTRA = [
  /* =========================================================================
   * FİZ.11.1.11-yatay — Yatay Viraj ve Güvenli Dönüş Sürati
   * ========================================================================= */
  {
    code: 'FİZ.11.1.11-yatay',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Yatay Viraj ve Güvenli Dönüş Sürati',
    relatedCodes: ['FİZ.11.1.9', 'FİZ.11.1.10'],
    skill: 'FBAB9 • Bilimsel Muhakeme ve Modelleme',
    outcome: 'Yatay düzlemdeki virajda aracın güvenle dönebilmesi için gerekli merkezcil kuvveti statik sürtünme kuvvetinin sağladığını analiz eder; yol koşulu, yarıçap ve sürat arasındaki ilişkiyi açıklar.',
    context: 'Kuru, ıslak ve buzlu yatay virajda aracın savrulma sınırının belirlenmesi.',
    steps: [
      'Tahmin Et: Yatay virajı güvenle dönebilecek en büyük sürat aracın kütlesi iki katına çıktığında artar mı, azalır mı, aynı mı kalır?',
      'Gözle: Araç kütlesini, ardından viraj yarıçapı ve statik sürtünme katsayısını değiştirip savrulma sınır süratini kaydet.',
      'Açıkla: Yatay virajda merkezcil kuvveti statik sürtünmenin sağladığını ve sınır süratte kütlenin neden sadeleştiğini açıkla.'
    ],
    misconception: 'Virajda aracın dışa doğru savrulmasının sebebinin "merkezkaç kuvveti" olduğu sanılır. Gerçekte dışa iten bir kuvvet yoktur; statik sürtünme gerekli merkezcil kuvveti karşılayamadığında araç eylemsizlik gereği yörüngeye teğet doğrultuda düz gitmek ister.',
    boundary: 'Yol yataydır; yuvarlanma direnci ve hava direnci ihmal edilir, statik sürtünme katsayısı sabittir.',
    legend: [
      { color: PALETTE.emerald, label: 'Çizgisel Hız' },
      { color: PALETTE.red, label: 'Statik Sürtünme (Merkezcil)' },
      { color: PALETTE.amber, label: 'Savrulma İzi' }
    ],
    controls: [
      { id: 'r', label: 'Viraj Yarıçapı', min: 20, max: 100, step: 5, default: 50, unit: 'm' },
      { id: 'v', label: 'Araç Sürati', min: 5, max: 35, step: 1, default: 16, unit: 'm/s' },
      { id: 'mu', label: 'Sürtünme Katsayısı (μ_s)', min: 0.15, max: 0.95, step: 0.05, default: 0.70, unit: '' },
      { id: 'm', label: 'Araç Kütlesi', min: 800, max: 2400, step: 100, default: 1200, unit: 'kg' }
    ],
    presets: [
      { label: 'Kuru Asfalt (Güvenli)', values: { r: 50, v: 16, mu: 0.70, m: 1200 } },
      { label: 'Islak Yol (Sınır)', values: { r: 50, v: 14, mu: 0.40, m: 1200 } },
      { label: 'Buzlu Viraj (Savrulma)', values: { r: 50, v: 15, mu: 0.20, m: 1200 } }
    ],
    probe: {
      question: 'Yatay bir virajda aracın savrulmadan dönebileceği en büyük sürat aracın kütlesi iki katına çıkarılırsa nasıl değişir?',
      options: [
        'İki katına çıkar.',
        'Yarıya düşer.',
        'Değişmez; kütle hem merkezcil kuvvette hem de sürtünme kuvvetinde sadeleşir.',
        'Dört katına çıkar.'
      ],
      correct: 2,
      explanation: 'Gerekli merkezcil kuvvet m·v²/r ve maksimum statik sürtünme μ_s·m·g olduğundan kütle (m) her iki tarafta sadeleşir; güvenli hız yalnızca μ_s, g ve r değerlerine bağlıdır.'
    },
    init(st) {
      st.angle = -Math.PI * 0.65;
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
      if (st.v <= vMax) {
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
        st.carX = st.r * Math.cos(st.angle);
        st.carY = st.r * Math.sin(st.angle);
        st.vx = -st.v * Math.sin(st.angle);
        st.vy = st.v * Math.cos(st.angle);
      } else {
        if (!st.skidding) {
          st.skidding = true;
          st.skidTrail = [{ x: st.carX, y: st.carY }];
        }
        // Partial inward friction curves the skid slightly while drifting outward
        const dist = Math.max(1, Math.hypot(st.carX, st.carY));
        const ax = -(st.mu * G) * (st.carX / dist);
        const ay = -(st.mu * G) * (st.carY / dist);
        st.vx += ax * dt * 0.45;
        st.vy += ay * dt * 0.45;
        st.carX += st.vx * dt;
        st.carY += st.vy * dt;
        st.skidTrail.push({ x: st.carX, y: st.carY });
        if (st.skidTrail.length > 90) st.skidTrail.shift();
        if (Math.hypot(st.carX, st.carY) > st.r * 1.55) {
          st.finished = true;
        }
      }
    },
    render2D(lab, st) {
      const span = st.r * 2.95;
      lab.setView(0, 0, span, 'm', span * 0.85);
      const ctx = lab.ctx;
      const c = lab.toScreen(0, 0);
      const rPx = st.r * lab.scale;
      const roadW = clamp(rPx * 0.25, 22, 48);
      const vMax = Math.sqrt(st.mu * G * st.r);
      const isSafe = st.v <= vMax && !st.skidding;

      ctx.save();
      // Subtle infield lawn / run-off apron
      ctx.fillStyle = lab.isDark ? 'rgba(20, 83, 45, 0.22)' : 'rgba(34, 197, 94, 0.09)';
      ctx.beginPath();
      ctx.arc(c.x, c.y, Math.max(8, rPx - roadW * 0.52), 0, Math.PI * 2);
      ctx.fill();

      // Alternating red/white racing curbs (outer & inner edges)
      const curbSegs = 36;
      const outerCurbR = rPx + roadW * 0.5 + 3.5;
      const innerCurbR = Math.max(6, rPx - roadW * 0.5 - 3.5);
      for (let i = 0; i < curbSegs; i++) {
        const a0 = (i / curbSegs) * Math.PI * 2;
        const a1 = ((i + 1) / curbSegs) * Math.PI * 2;
        const col = i % 2 === 0 ? '#dc2626' : '#f8fafc';
        ctx.strokeStyle = col;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(c.x, c.y, outerCurbR, a0, a1);
        ctx.stroke();
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(c.x, c.y, innerCurbR, a0, a1);
        ctx.stroke();
      }

      // Asphalt track surface (changes tint with grip μ: icy -> wet -> dry)
      ctx.beginPath();
      ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
      ctx.lineWidth = roadW;
      ctx.strokeStyle = st.mu <= 0.25 ? '#60a5fa' : st.mu <= 0.45 ? '#334155' : '#1e293b';
      ctx.stroke();

      // Subtle glossy sheen ring for icy/wet road
      if (st.mu <= 0.45) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
        ctx.lineWidth = roadW * 0.55;
        ctx.strokeStyle = st.mu <= 0.25 ? 'rgba(224, 242, 254, 0.34)' : 'rgba(148, 163, 184, 0.16)';
        ctx.stroke();
      }

      // Center dashed racing lane divider
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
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

      ctx.fillStyle = lab.isDark ? '#6ee7b7' : '#0f766e';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`r = ${fmt(st.r, 0)} m`, (c.x + pCar.x) * 0.5, (c.y + pCar.y) * 0.5 - 8);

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
        const heading0 = Math.atan2(-st.vy, st.vx);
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

      // Detailed top-down sports car oriented along velocity
      const heading = Math.atan2(-st.vy, st.vx);
      ctx.save();
      ctx.translate(pCar.x, pCar.y);
      ctx.rotate(heading + (st.skidding ? 0.28 : 0));
      const cw = clamp(roadW * 0.88, 22, 36);
      const ch = cw * 0.54;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.roundRect(-cw / 2 + 2, -ch / 2 + 3, cw, ch, 5);
      ctx.fill();

      // 4 rubber tires
      ctx.fillStyle = '#090d16';
      for (const tx of [-cw * 0.34, cw * 0.22]) {
        for (const ty of [-ch * 0.56, ch * 0.36]) {
          ctx.fillRect(tx, ty, cw * 0.22, ch * 0.20);
        }
      }

      // Chassis body with gradient
      const carGrad = ctx.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2);
      if (isSafe) {
        carGrad.addColorStop(0, '#fb923c');
        carGrad.addColorStop(0.5, '#ea580c');
        carGrad.addColorStop(1, '#c2410c');
      } else {
        carGrad.addColorStop(0, '#f87171');
        carGrad.addColorStop(1, '#b91c1c');
      }
      ctx.fillStyle = carGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 5);
      ctx.fill();
      ctx.stroke();

      // Windshield & rear glass
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.roundRect(cw * 0.04, -ch * 0.36, cw * 0.24, ch * 0.72, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.beginPath();
      ctx.roundRect(-cw * 0.34, -ch * 0.32, cw * 0.18, ch * 0.64, 2);
      ctx.fill();

      // Headlights & brake lights
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(cw * 0.44, -ch * 0.38, 3, ch * 0.22);
      ctx.fillRect(cw * 0.44, ch * 0.16, 3, ch * 0.22);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-cw * 0.50, -ch * 0.36, 2.5, ch * 0.22);
      ctx.fillRect(-cw * 0.50, ch * 0.14, 2.5, ch * 0.22);
      ctx.restore();

      // Force & velocity vectors
      if (lab.showVectors) {
        const vScale = (st.r * 0.42) / Math.max(10, st.v);
        lab.drawVector(st.carX, st.carY, st.vx * vScale, st.vy * vScale, { color: PALETTE.emerald, label: 'v' });
        const dist = Math.max(1, Math.hypot(st.carX, st.carY));
        const fRatio = clamp((st.v * st.v) / Math.max(1, st.mu * G * st.r), 0.15, 1.0);
        const fLen = st.r * 0.42 * fRatio;
        lab.drawVector(
          st.carX,
          st.carY,
          -(st.carX / dist) * fLen,
          -(st.carY / dist) * fLen,
          { color: PALETTE.red, label: 'f_s' }
        );
      }

      // Status readout
      const roadLabel = st.mu <= 0.25 ? 'Buzlu' : st.mu <= 0.45 ? 'Islak' : 'Kuru Asfalt';
      lab.queueLabel(
        isSafe
          ? `Güvenli Dönüş (${roadLabel}) · Maks. Sürat: ${fmt(vMax, 1)} m/s`
          : `Savrulma! Sürat (${fmt(st.v, 0)} m/s) > v_max (${fmt(vMax, 1)} m/s)`,
        0,
        st.r * 1.24,
        { color: isSafe ? PALETTE.emerald : PALETTE.red }
      );
      ctx.restore();
    },
    measure(st) {
      const fm = (st.m * st.v * st.v) / Math.max(1, st.r);
      const fsMax = st.mu * st.m * G;
      const vMax = Math.sqrt(st.mu * G * st.r);
      const safe = st.v <= vMax && !st.skidding;
      return {
        metrics: [
          { label: 'Güvenli Sınır (v_max)', value: fmt(vMax, 2), unit: 'm/s' },
          { label: 'Gerekli F_m', value: fmt(fm / 1000, 2), unit: 'kN' },
          { label: 'Maks. Sürtünme', value: fmt(fsMax / 1000, 2), unit: 'kN' },
          { label: 'Durum', value: safe ? 'Güvenli' : 'Savrulma', unit: '' }
        ],
        headers: ['r (m)', 'v (m/s)', 'μ_s', 'v_max (m/s)', 'F_m (kN)', 'f_s,max (kN)', 'Durum'],
        row: [fmt(st.r, 0), fmt(st.v, 1), fmt(st.mu, 2), fmt(vMax, 2), fmt(fm / 1000, 2), fmt(fsMax / 1000, 2), safe ? 'Güvenli' : 'Savrulma'],
        plot: {
          title: 'Güvenli Dönüş Sürati – Sürtünme Katsayısı',
          xLabel: 'Statik Sürtünme Katsayısı μ_s',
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
   * FİZ.11.1.11-konik — Konik Sarkaç ve Açı–Açısal Hız İlişkisi
   * ========================================================================= */
  {
    code: 'FİZ.11.1.11-konik',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Konik Sarkaç ve Açı–Açısal Hız İlişkisi',
    relatedCodes: ['FİZ.11.1.9', 'FİZ.11.1.10'],
    skill: 'FBAB9 • Matematiksel Modelleme',
    outcome: 'Konik sarkaçta ip gerilmesinin düşey bileşeninin ağırlığı dengelediğini, yatay bileşeninin ise merkezcil kuvveti sağladığını analiz eder; açısal hız arttıkça koni açısının büyüdüğünü açıklar.',
    context: 'Tavana asılı bir kütlenin yatay düzlemde çembersel yörünge çizerek koni oluşturması.',
    steps: [
      'Tahmin Et: Konik sarkaçta ip uzunluğu ve açısal hız sabit tutulurken asılan cismin kütlesi iki katına çıkarılırsa koni açısı değişir mi?',
      'Gözle: Önce kütleyi değiştirip açıyı ve ip gerilmesini kaydet; ardından ip uzunluğu ve açısal hızı artırarak denge açısını izle.',
      'Açıkla: Koni açısının neden kütleden bağımsız olduğunu, merkezcil kuvvetin ip gerilmesinin hangi bileşeninden sağlandığını açıkla.'
    ],
    misconception: 'Daha ağır bir cisim asıldığında koni açısının küçüleceği düşünülür. Oysa kütle hem ağırlıkta hem de merkezcil kuvvette yer aldığından sadeleşir; koni açısı yalnızca açısal hız, ip uzunluğu ve yerçekimi ivmesine bağlıdır.',
    boundary: 'İp esnemez ve kütlesizdir. Hava direnci ihmal edilir. Kritik açısal hızda veya altında kütle dikeyde asılı durur.',
    legend: [
      { color: PALETTE.amber, label: 'İp Gerilmesi (T)' },
      { color: PALETTE.red, label: 'Merkezcil Bileşen (T·sinθ)' },
      { color: PALETTE.blue, label: 'Ağırlık (mg)' }
    ],
    controls: [
      { id: 'L', label: 'İp Uzunluğu', min: 1.0, max: 3.5, step: 0.1, default: 2.2, unit: 'm' },
      { id: 'omega', label: 'Açısal Hız', min: 1.8, max: 5.5, step: 0.1, default: 3.0, unit: 'rad/s' },
      { id: 'm', label: 'Kütle', min: 0.5, max: 4.0, step: 0.5, default: 1.5, unit: 'kg' }
    ],
    presets: [
      { label: 'Dar Koni (Yavaş)', values: { L: 2.2, omega: 2.2, m: 1.5 } },
      { label: 'Orta Açı (45° civarı)', values: { L: 2.2, omega: 2.5, m: 1.5 } },
      { label: 'Geniş Koni (Hızlı)', values: { L: 2.2, omega: 4.6, m: 2.0 } }
    ],
    probe: {
      question: 'Konik sarkaçta ip uzunluğu ve açısal hız sabit tutulup cismin kütlesi iki katına çıkarılırsa koni açısı θ nasıl değişir?',
      options: [
        'İki katına çıkar.',
        'Yarıya düşer.',
        'Değişmez; cosθ = g / (ω²·L) ifadesinde kütle yoktur.',
        'Sıfır olur.'
      ],
      correct: 2,
      explanation: 'Düşey denge T·cosθ = m·g ve yatay merkezcil denklem T·sinθ = m·ω²·L·sinθ olduğundan cosθ = g / (ω²·L) elde edilir; açı kütleden bağımsızdır.'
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
      const ctx = lab.ctx;
      const { theta, radius: r, orbiting, criticalOmega } = conicalPendulum(st);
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

      // 1. Machined ceiling support beam + rotary swivel bearing housing
      const beamGrad = ctx.createLinearGradient(pPivot.x - 105, pPivot.y - 18, pPivot.x - 105, pPivot.y);
      if (lab.isDark) {
        beamGrad.addColorStop(0, '#475569');
        beamGrad.addColorStop(1, '#1e293b');
      } else {
        beamGrad.addColorStop(0, '#64748b');
        beamGrad.addColorStop(1, '#334155');
      }
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.roundRect(pPivot.x - 105, pPivot.y - 16, 210, 14, 4);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Swivel collar
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(pPivot.x - 12, pPivot.y - 4, 24, 10, 3);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 2. Translucent 3D Swept Cone Volume + Generatrix Silhouette Edges
      if (orbiting && rx > 6) {
        const coneGrad = ctx.createLinearGradient(pPivot.x, pPivot.y, pCenter.x, pCenter.y + ry);
        if (lab.isDark) {
          coneGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
          coneGrad.addColorStop(0.65, 'rgba(14, 165, 233, 0.11)');
          coneGrad.addColorStop(1, 'rgba(14, 165, 233, 0.04)');
        } else {
          coneGrad.addColorStop(0, 'rgba(2, 132, 199, 0.17)');
          coneGrad.addColorStop(0.65, 'rgba(14, 165, 233, 0.09)');
          coneGrad.addColorStop(1, 'rgba(14, 165, 233, 0.03)');
        }
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(pPivot.x, pPivot.y);
        ctx.lineTo(pCenter.x - rx, pCenter.y);
        ctx.ellipse(pCenter.x, pCenter.y, rx, ry, 0, Math.PI, 0, true);
        ctx.closePath();
        ctx.fill();

        // Mid-cone horizontal cross-section ring (reinforces 3D conical volume)
        ctx.strokeStyle = lab.isDark ? 'rgba(125, 211, 252, 0.22)' : 'rgba(2, 132, 199, 0.20)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.ellipse(
          pPivot.x,
          (pPivot.y + pCenter.y) * 0.5,
          rx * 0.5,
          ry * 0.5,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();

        // Cone outer silhouette generatrix edges (left & right walls)
        ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.50)' : 'rgba(2, 132, 199, 0.48)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pPivot.x, pPivot.y);
        ctx.lineTo(pCenter.x - rx, pCenter.y);
        ctx.moveTo(pPivot.x, pPivot.y);
        ctx.lineTo(pCenter.x + rx, pCenter.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Orbit base fill (subtle disk tint)
        ctx.fillStyle = lab.isDark ? 'rgba(20, 184, 166, 0.08)' : 'rgba(15, 118, 110, 0.06)';
        ctx.beginPath();
        ctx.ellipse(pCenter.x, pCenter.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Back half of horizontal orbit ellipse (behind vertical axis)
        ctx.strokeStyle = lab.isDark ? 'rgba(94, 234, 212, 0.35)' : 'rgba(15, 118, 110, 0.35)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.ellipse(pCenter.x, pCenter.y, rx, ry, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 3. Vertical symmetry axis (h) + right-angle square at center
      ctx.strokeStyle = lab.isDark ? 'rgba(226,232,240,0.42)' : 'rgba(30,41,59,0.42)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pPivot.x, pPivot.y);
      ctx.lineTo(pCenter.x, pCenter.y + (orbiting ? 12 : 24));
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbit center dot & right-angle indicator
      if (orbiting && rx > 12) {
        ctx.fillStyle = lab.isDark ? '#5eead4' : '#0f766e';
        ctx.beginPath();
        ctx.arc(pCenter.x, pCenter.y, 3.2, 0, Math.PI * 2);
        ctx.fill();

        const dirSign = pBob.x >= pCenter.x ? 1 : -1;
        ctx.strokeStyle = lab.isDark ? 'rgba(226,232,240,0.5)' : 'rgba(30,41,59,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pCenter.x + dirSign * 9, pCenter.y);
        ctx.lineTo(pCenter.x + dirSign * 9, pCenter.y - 9);
        ctx.lineTo(pCenter.x, pCenter.y - 9);
        ctx.stroke();

        // Horizontal radius line r (center -> bob)
        ctx.strokeStyle = lab.isDark ? '#34d399' : '#059669';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(pCenter.x, pCenter.y);
        ctx.lineTo(pBob.x, pBob.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Label r near midpoint of radius
        ctx.fillStyle = lab.isDark ? '#6ee7b7' : '#047857';
        ctx.font = '700 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('r', (pCenter.x + pBob.x) * 0.5, (pCenter.y + pBob.y) * 0.5 - 6);

        // Label h along vertical axis
        ctx.fillStyle = lab.isDark ? '#cbd5e1' : '#334155';
        ctx.fillText('h', pPivot.x - dirSign * 14, (pPivot.y + pCenter.y) * 0.5 + 4);
      }

      // 4. Dynamic cone apex angle arc θ (tracks actual projected cord angle)
      if (theta > 0.05) {
        const cordAng = Math.atan2(pBob.y - pPivot.y, pBob.x - pPivot.x);
        const vertAng = Math.PI / 2;
        const arcR = clamp(st.L * lab.scale * 0.24, 24, 42);
        const aStart = Math.min(vertAng, cordAng);
        const aEnd = Math.max(vertAng, cordAng);
        if (aEnd - aStart > 0.03) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
          ctx.beginPath();
          ctx.moveTo(pPivot.x, pPivot.y);
          ctx.arc(pPivot.x, pPivot.y, arcR, aStart, aEnd);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = PALETTE.amber;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pPivot.x, pPivot.y, arcR, aStart, aEnd);
          ctx.stroke();

          const midAng = (aStart + aEnd) * 0.5;
          ctx.fillStyle = lab.isDark ? '#fbbf24' : '#b45309';
          ctx.font = '700 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('θ', pPivot.x + Math.cos(midAng) * (arcR + 13), pPivot.y + Math.sin(midAng) * (arcR + 13) + 4);
        }
      }

      // 5. Glowing orbital motion trail behind bob
      if (orbiting && rx > 6) {
        const trailSteps = 22;
        for (let i = 0; i < trailSteps; i++) {
          const u0 = i / trailSteps;
          const u1 = (i + 1) / trailSteps;
          const phi0 = st.phi - u0 * 1.45;
          const phi1 = st.phi - u1 * 1.45;
          const t0 = lab.toScreen(r * Math.cos(phi0), orbitY - Math.sin(phi0) * r * tilt);
          const t1 = lab.toScreen(r * Math.cos(phi1), orbitY - Math.sin(phi1) * r * tilt);
          ctx.strokeStyle = `rgba(249, 115, 22, ${(1 - u0) * 0.72})`;
          ctx.lineWidth = Math.max(1.2, (1 - u0) * 4.2);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(t0.x, t0.y);
          ctx.lineTo(t1.x, t1.y);
          ctx.stroke();
        }

        // Front half of horizontal orbit ellipse (solid crisp teal)
        ctx.strokeStyle = lab.isDark ? 'rgba(94, 234, 212, 0.85)' : 'rgba(13, 148, 136, 0.82)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(pCenter.x, pCenter.y, rx, ry, 0, 0, Math.PI);
        ctx.stroke();
      }

      // 6. Taut braided cord (dual-stroke for razor visibility on light & dark themes)
      ctx.lineCap = 'round';
      ctx.strokeStyle = lab.isDark ? '#0f172a' : '#1e293b';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(pPivot.x, pPivot.y);
      ctx.lineTo(pBob.x, pBob.y);
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pPivot.x, pPivot.y);
      ctx.lineTo(pBob.x, pBob.y);
      ctx.stroke();

      // Swivel pivot pin
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pPivot.x, pPivot.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 7. 3D-shaded spherical brass/copper bob (depth-scaled)
      const bobR = clamp(13 + depth * 3.0, 10, 17);
      const bobGrad = ctx.createRadialGradient(
        pBob.x - bobR * 0.35,
        pBob.y - bobR * 0.35,
        bobR * 0.12,
        pBob.x,
        pBob.y,
        bobR
      );
      bobGrad.addColorStop(0, '#fef08a');
      bobGrad.addColorStop(0.35, '#f97316');
      bobGrad.addColorStop(0.82, '#c2410c');
      bobGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = bobGrad;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pBob.x, pBob.y, bobR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 8. Force vectors
      if (lab.showVectors) {
        const mgLen = 1.05;
        lab.drawVector(bobX, bobY, 0, -mgLen, { color: PALETTE.blue, label: 'mg' });
        const tDirX = (pivot.x - bobX) / Math.max(0.1, st.L);
        const tDirY = (pivot.y - bobY) / Math.max(0.1, st.L);
        const tLen = Math.min(st.L * 0.58, mgLen / Math.max(0.32, Math.cos(theta)));
        lab.drawVector(bobX, bobY, tDirX * tLen, tDirY * tLen, { color: PALETTE.amber, label: 'T' });
        if (r > 0.05) {
          lab.drawVector(bobX, bobY, -bobX * 0.58, 0, { color: PALETTE.red, label: 'F_m' });
        }
      }

      const thetaDeg = rad2deg(theta);
      lab.queueLabel(
        !orbiting
          ? `Dikey denge (ω ≤ ${fmt(criticalOmega, 2)} rad/s)`
          : `Koni Açısı θ = ${fmt(thetaDeg, 1)}° · r = ${fmt(r, 2)} m · h = ${fmt(drop, 2)} m`,
        0,
        1.72,
        { color: orbiting ? PALETTE.emerald : PALETTE.amber }
      );
      ctx.restore();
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
        headers: ['L (m)', 'ω (rad/s)', 'm (kg)', 'θ (°)', 'r (m)', 'T (N)', 'F_m (N)'],
        row: [fmt(st.L, 1), fmt(st.omega, 1), fmt(st.m, 1), fmt(thetaDeg, 1), fmt(r, 2), fmt(T, 1), fmt(fm, 1)],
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
   * FİZ.11.1.11-silindir — Döner Silindir (Rotor) ve Düşmeme Şartı
   * ========================================================================= */
  {
    code: 'FİZ.11.1.11-silindir',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Döner Silindir (Rotor) ve Düşmeme Şartı',
    relatedCodes: ['FİZ.11.1.9', 'FİZ.11.1.10', 'FİZ.11.1.11-yatay'],
    skill: 'FBAB9 • Kuvvet Analizi ve Modelleme',
    outcome: 'Döner silindirin iç duvarındaki cismin düşmemesi için merkeze yönelik normal kuvvetin oluşturduğu statik sürtünmenin ağırlığı dengelemesi gerektiğini açıklar.',
    context: 'Tabanı açılan lunapark döner silindirinde (rotor) cismin duvarda kaymadan kalması.',
    steps: [
      'Tahmin Et: Döner silindirde taban çekildiğinde cismin düşmesini engelleyen ve merkezcil ivmeyi sağlayan kuvvetler hangileridir?',
      'Gözle: Silindir yarıçapı, açısal hız, duvar sürtünmesi ve kütleyi değiştirerek kayma sınırını ve normal/sürtünme oklarını incele.',
      'Açıkla: Eylemsiz çerçevede dışa doğru bir kuvvet olmadığını; normal kuvvetin merkezcil etkiyi, sürtünmenin ağırlığı dengelediğini açıkla.'
    ],
    misconception: 'Cismi duvara yapıştıran şeyin dışarı doğru bir "merkezkaç kuvveti" olduğu düşünülür. Gerçekte silindir duvarı cismi merkeze doğru iter (normal kuvvet N); bu sıkışma yukarı yönlü statik sürtünme kuvvetini doğurarak ağırlığı dengeler.',
    boundary: 'Silindir düşey eksen etrafında sabit açısal hızla döner; hava direnci ihmal edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Normal Kuvvet (N = F_m)' },
      { color: PALETTE.emerald, label: 'Statik Sürtünme (f_s)' },
      { color: PALETTE.blue, label: 'Ağırlık (mg)' }
    ],
    controls: [
      { id: 'r', label: 'Silindir Yarıçapı', min: 2.0, max: 6.0, step: 0.5, default: 3.5, unit: 'm' },
      { id: 'omega', label: 'Açısal Hız', min: 1.0, max: 4.5, step: 0.1, default: 2.8, unit: 'rad/s' },
      { id: 'mu', label: 'Duvar Sürtünmesi (μ_s)', min: 0.20, max: 0.80, step: 0.05, default: 0.45, unit: '' },
      { id: 'm', label: 'Kütle', min: 20, max: 100, step: 10, default: 60, unit: 'kg' }
    ],
    presets: [
      { label: 'Duvarda Sabit (Güvenli)', values: { r: 3.5, omega: 2.8, mu: 0.45, m: 60 } },
      { label: 'Kritik Sınır', values: { r: 3.5, omega: 2.5, mu: 0.45, m: 60 } },
      { label: 'Yavaş Dönüş (Kayma)', values: { r: 3.5, omega: 1.6, mu: 0.45, m: 60 } }
    ],
    probe: {
      question: 'Döner silindirde cismin düşmemesi için gerekli en küçük açısal hızda merkezcil kuvveti hangi kuvvet sağlar?',
      options: [
        'Cismin ağırlığı',
        'Yukarı yönlü statik sürtünme kuvveti',
        'Silindir duvarının cisme uyguladığı merkeze yönelik normal kuvvet (N)',
        'Hava direnci'
      ],
      correct: 2,
      explanation: 'Silindir duvarı cismi merkeze doğru iter; bu normal kuvvet N = m·ω²·r merkezcil kuvvettir ve yukarı yönlü sürtünme f_s ≤ μ_s·N ağırlığı dengeler.'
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
      lab.setView(0, -0.15, 11.6, 'm', 8.2);
      const ctx = lab.ctx;
      const halfW = clamp(st.r * 0.68, 1.8, 3.6);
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

      // 1. Industrial motor drive pedestal & coupling shaft beneath drum
      const pedW = drumW * 0.54;
      const pedH = 26;
      const shaftH = 22;
      const shaftGrad = ctx.createLinearGradient(cx - 12, pBR.y, cx + 12, pBR.y);
      shaftGrad.addColorStop(0, '#334155');
      shaftGrad.addColorStop(0.5, '#cbd5e1');
      shaftGrad.addColorStop(1, '#334155');
      ctx.fillStyle = shaftGrad;
      ctx.fillRect(cx - 10, pBR.y + rimRy * 0.5, 20, shaftH + 12);
      // Machined flanged shaft bearing collar seated beneath drum bottom
      const colY = pBR.y + rimRy * 0.86;
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx - 18, colY, 36, 7, 2.5);
      ctx.fill();
      ctx.stroke();

      const pedTop = pBR.y + rimRy * 0.5 + shaftH;
      const pedGrad = ctx.createLinearGradient(cx - pedW / 2, 0, cx + pedW / 2, 0);
      pedGrad.addColorStop(0, '#1e293b');
      pedGrad.addColorStop(0.5, '#475569');
      pedGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = pedGrad;
      ctx.beginPath();
      ctx.roundRect(cx - pedW / 2, pedTop, pedW, pedH, 5);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      // Subtle motor cooling-fin ribs
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.22)';
      ctx.lineWidth = 1;
      for (const fy of [7, 13, 19]) {
        ctx.beginPath();
        ctx.moveTo(cx - pedW * 0.36, pedTop + fy);
        ctx.lineTo(cx + pedW * 0.36, pedTop + fy);
        ctx.stroke();
      }
      // Slim floor baseplate + mounting anchor bolt heads
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(cx - pedW * 0.60, pedTop + pedH - 1, pedW * 1.20, 5.5, 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      for (const sgn of [-1, 1]) {
        ctx.fillRect(cx + sgn * (pedW * 0.51) - 2, pedTop + pedH - 3.5, 4, 2.6);
      }

      // 2. Cylindrical shaded rotor interior wall (curved 3D metal lighting)
      const cylGrad = ctx.createLinearGradient(pTL.x, pTL.y, pBR.x, pTL.y);
      if (lab.isDark) {
        cylGrad.addColorStop(0, '#0f172a');
        cylGrad.addColorStop(0.22, '#1e293b');
        cylGrad.addColorStop(0.52, '#334155');
        cylGrad.addColorStop(0.84, '#1e293b');
        cylGrad.addColorStop(1, '#0b1120');
      } else {
        cylGrad.addColorStop(0, '#94a3b8');
        cylGrad.addColorStop(0.22, '#cbd5e1');
        cylGrad.addColorStop(0.52, '#f1f5f9');
        cylGrad.addColorStop(0.84, '#cbd5e1');
        cylGrad.addColorStop(1, '#64748b');
      }
      ctx.fillStyle = cylGrad;
      ctx.beginPath();
      ctx.moveTo(pTL.x, pTL.y);
      ctx.lineTo(pTL.x, pBR.y);
      ctx.ellipse(cx, pBR.y, drumW / 2, rimRy, 0, Math.PI, 0, true);
      ctx.lineTo(pBR.x, pTL.y);
      ctx.ellipse(cx, pTL.y, drumW / 2, rimRy, 0, 0, Math.PI, true);
      ctx.closePath();
      ctx.fill();

      // 3. Rotating vertical cylindrical ribs (3D cosine spacing for vivid spin sensation)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pTL.x, pTL.y);
      ctx.lineTo(pTL.x, pBR.y);
      ctx.ellipse(cx, pBR.y, drumW / 2, rimRy, 0, Math.PI, 0, true);
      ctx.lineTo(pBR.x, pTL.y);
      ctx.ellipse(cx, pTL.y, drumW / 2, rimRy, 0, 0, Math.PI, true);
      ctx.closePath();
      ctx.clip();

      const ribCount = 12;
      for (let i = 0; i < ribCount; i++) {
        const ang = (st.spin + (i * Math.PI * 2) / ribCount) % (Math.PI * 2);
        const sinA = Math.sin(ang);
        const cosA = Math.cos(ang);
        const rx = cx + cosA * (drumW * 0.5);
        const isFront = sinA >= 0;
        ctx.strokeStyle = isFront
          ? (lab.isDark ? 'rgba(56, 189, 248, 0.24)' : 'rgba(15, 23, 42, 0.18)')
          : (lab.isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(51, 65, 85, 0.10)');
        ctx.lineWidth = isFront ? 2.2 : 1.2;
        ctx.beginPath();
        ctx.moveTo(rx, pTL.y - rimRy);
        ctx.lineTo(rx, pBR.y + rimRy);
        ctx.stroke();
      }

      // Faint vertical textured grip strip along inner right contact zone (opacity reflects μ)
      const gripAlpha = clamp(0.08 + st.mu * 0.24, 0.08, 0.32);
      const gripW = Math.min(18, drumW * 0.11);
      ctx.strokeStyle = lab.isDark
        ? `rgba(251, 191, 36, ${gripAlpha.toFixed(2)})`
        : `rgba(15, 31, 35, ${gripAlpha.toFixed(2)})`;
      ctx.lineWidth = 0.9;
      for (let gy = pTL.y; gy < pBR.y; gy += 6) {
        ctx.beginPath();
        ctx.moveTo(pBR.x - gripW, gy);
        ctx.lineTo(pBR.x - 1, gy + 4);
        ctx.stroke();
      }
      // Inner horizontal floor ring
      ctx.fillStyle = lab.isDark ? 'rgba(15,23,42,0.52)' : 'rgba(100,116,139,0.22)';
      ctx.beginPath();
      ctx.ellipse(cx, pBR.y, drumW / 2, rimRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 4. Back half of top ellipse rim
      ctx.strokeStyle = lab.isDark ? '#64748b' : '#475569';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(cx, pTL.y, drumW / 2, rimRy, 0, Math.PI, Math.PI * 2);
      ctx.stroke();

      // 5. Central spin axis + curved ω rotation indicator arrow at top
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

      // Curved ω arrow cleanly above top rim
      const spinArcY = pTL.y - rimRy - 16;
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx, spinArcY, 26, 9, 0, 0.25, Math.PI * 1.65);
      ctx.stroke();
      // Arrowhead on ω arc
      const ahX = cx + Math.cos(Math.PI * 1.65) * 26;
      const ahY = spinArcY + Math.sin(Math.PI * 1.65) * 9;
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.moveTo(ahX + 6, ahY - 1);
      ctx.lineTo(ahX - 3, ahY - 5);
      ctx.lineTo(ahX - 1, ahY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = lab.isDark ? '#fbbf24' : '#b45309';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`ω = ${fmt(st.omega, 1)} rad/s`, cx + 32, spinArcY + 4);

      // Horizontal radius reference line r (axis -> wall)
      const pMidAxis = lab.toScreen(0, 0.25 + st.yOffset);
      const bx = halfW - 0.30;
      const by = 0.25 + st.yOffset;
      const pBlock = lab.toScreen(bx, by);
      ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.45)' : 'rgba(51,65,85,0.42)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(pMidAxis.x, pMidAxis.y);
      ctx.lineTo(pBlock.x, pBlock.y);
      ctx.stroke();
      ctx.setLineDash([]);
      if (Math.abs(pBlock.x - pMidAxis.x) > 34) {
        ctx.fillStyle = lab.isDark ? '#cbd5e1' : '#334155';
        ctx.font = 'italic 700 11px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`r = ${fmt(st.r, 1)} m`, (pMidAxis.x + pBlock.x) * 0.5, pMidAxis.y - 6);
      }

      // 6. Metallic outer walls + machined brass flanges
      ctx.strokeStyle = lab.isDark ? '#94a3b8' : '#1e293b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(pTL.x, pTL.y);
      ctx.lineTo(pTL.x, pBR.y);
      ctx.moveTo(pBR.x, pTL.y);
      ctx.lineTo(pBR.x, pBR.y);
      ctx.stroke();

      // Double-lip beveled muted-bronze flange bands + subtle spin-synced rivet dots
      for (const ryPos of [pTL.y, pBR.y]) {
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.ellipse(cx, ryPos, drumW / 2, rimRy, 0, 0, Math.PI);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(254, 243, 199, 0.52)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(cx, ryPos - 1, Math.max(2, drumW / 2 - 0.5), Math.max(1, rimRy - 0.5), 0, 0.08, Math.PI - 0.08);
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        for (let ri = 0; ri < 8; ri++) {
          const ang = (st.spin + (ri * Math.PI * 2) / 8) % (Math.PI * 2);
          if (ang > 0.14 && ang < Math.PI - 0.14) {
            ctx.beginPath();
            ctx.arc(cx + Math.cos(ang) * (drumW * 0.5), ryPos + Math.sin(ang) * rimRy, 1.35, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 7. 3D-shaded rider block pressed flush against right inner wall
      const bw = 0.56 * lab.scale;
      const bh = 0.84 * lab.scale;
      const blkGrad = ctx.createLinearGradient(pBlock.x - bw / 2, pBlock.y - bh / 2, pBlock.x + bw / 2, pBlock.y + bh / 2);
      if (pinned) {
        blkGrad.addColorStop(0, '#fb923c');
        blkGrad.addColorStop(0.55, '#ea580c');
        blkGrad.addColorStop(1, '#9a3412');
      } else {
        blkGrad.addColorStop(0, '#f87171');
        blkGrad.addColorStop(1, '#991b1b');
      }
      ctx.fillStyle = blkGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pBlock.x - bw / 2, pBlock.y - bh / 2, bw, bh, 5);
      ctx.fill();
      ctx.stroke();

      // Contact grip glow strip between block & drum wall
      ctx.fillStyle = pinned ? '#10b981' : '#ef4444';
      ctx.fillRect(pBlock.x + bw / 2 - 2, pBlock.y - bh * 0.42, 4, bh * 0.84);

      // 8. Force vectors on rider
      if (lab.showVectors) {
        const mgLen = 1.25;
        const nLen = clamp((st.omega * st.omega * st.r) / G, 0.35, 2.0) * 1.0;
        const fsLen = pinned ? mgLen : mgLen * ((st.mu * st.omega * st.omega * st.r) / G);
        lab.drawVector(bx, by, 0, -mgLen, { color: PALETTE.blue, label: 'mg' });
        lab.drawVector(bx, by, 0, fsLen, { color: PALETTE.emerald, label: 'f_s' });
        lab.drawVector(bx, by, -nLen, 0, { color: PALETTE.cyan, label: 'N' });
      }

      lab.queueLabel(
        pinned
          ? `Duvarda Güvenle Tutunuyor · ω_min = ${fmt(wMin, 2)} rad/s`
          : `Aşağı Kayıyor! ω (${fmt(st.omega, 1)}) < ω_min (${fmt(wMin, 2)} rad/s)`,
        0,
        4.22,
        { color: pinned ? PALETTE.emerald : PALETTE.red }
      );
      ctx.restore();
    },
    measure(st) {
      const wMin = Math.sqrt(G / (st.mu * st.r));
      const N = st.m * st.omega * st.omega * st.r;
      const fsMax = st.mu * N;
      const mg = st.m * G;
      const pinned = st.omega >= wMin;
      return {
        metrics: [
          { label: 'Normal Kuvvet (N)', value: fmt(N, 0), unit: 'N' },
          { label: 'Maks. Sürtünme', value: fmt(fsMax, 0), unit: 'N' },
          { label: 'Ağırlık (mg)', value: fmt(mg, 0), unit: 'N' },
          { label: 'Kritik ω_min', value: fmt(wMin, 2), unit: 'rad/s' },
          { label: 'Durum', value: pinned ? 'Tutunuyor' : 'Kayıyor', unit: '' }
        ],
        headers: ['r (m)', 'ω (rad/s)', 'μ_s', 'N (N)', 'f_s,max (N)', 'mg (N)', 'Durum'],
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
    outcome: 'Düşey düzlemdeki çembersel yörüngede cismin süratinin ve ip gerilmesinin konuma bağlı olarak değiştiğini, tepe noktasından geçebilmek için kritik bir minimum hız gerektiğini analiz eder.',
    context: 'Düşey düzlemde ip ucunda veya lunapark rayında dönen cismin en alt ve en üst noktalardaki gerilme analizi.',
    steps: [
      'Başlangıç süratini kritik değerin üzerinde seçerek en alt noktada gerilmenin en büyük, en üst noktada en küçük olduğunu gözlemle.',
      'Alt nokta süratini kritik sınırın altına indirip cismin tepeye ulaşamadan yörüngeden ayrıldığını incele.',
      'Canlı grafikte ip gerilmesinin 0° (en alt) ile 180° (en üst) arasındaki değişimini karşılaştır.'
    ],
    misconception: 'Düşey çemberde ip gerilmesinin her noktada eşit olduğu sanılır. Oysa ağırlık en altta merkezcil kuvvete zıt, en üstte ise aynı yöndedir; ayrıca cisim yükseldikçe sürati azaldığından tepe noktasında gerilme belirgin biçimde düşer.',
    boundary: 'Sürtünme ve hava direnci ihmal edilir; mekanik enerji korunur.',
    legend: [
      { color: PALETTE.amber, label: 'İp Gerilmesi / Ray Tepkisi (T)' },
      { color: PALETTE.blue, label: 'Ağırlık (mg)' },
      { color: PALETTE.emerald, label: 'Anlık Hız (v)' }
    ],
    controls: [
      { id: 'r', label: 'Yörünge Yarıçapı', min: 1.5, max: 4.5, step: 0.5, default: 2.5, unit: 'm' },
      { id: 'v0', label: 'En Alt Nokta Sürati', min: 6.0, max: 18.0, step: 0.5, default: 12.5, unit: 'm/s' },
      { id: 'm', label: 'Kütle', min: 0.5, max: 4.0, step: 0.5, default: 1.5, unit: 'kg' }
    ],
    presets: [
      { label: 'Tam Tur (Rahat)', values: { r: 2.5, v0: 13.0, m: 1.5 } },
      { label: 'Tepe Kritik Sınırı', values: { r: 2.5, v0: 11.5, m: 1.5 } },
      { label: 'İp Gevşer / Ayrılır', values: { r: 2.5, v0: 8.5, m: 1.5 } }
    ],
    probe: {
      question: 'Sürtünmesiz düşey çembersel rayda dönen bir cismin yörüngeyi terk etmeden en üst noktadan geçebilmesi için tepe noktasındaki en küçük sürati ne olmalıdır?',
      options: [
        'Sıfır olmalıdır.',
        '√(g·r) olmalıdır; bu anda ray tepkisi (veya ip gerilmesi) sıfıra iner.',
        '√(2·g·r) olmalıdır.',
        'Cismin kütlesine göre değişir.'
      ],
      correct: 1,
      explanation: 'Tepe noktasında merkezcil denklem T + m·g = m·v²/r olur. T = 0 kritik sınırında v_tepe,min = √(g·r) bulunur.'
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
          // Alt yarıda ip gevşemez; cisim sarkaç gibi geri salınır
          st.dir = -dir;
          st.phi = (st.phi + st.dir * 0.02 + Math.PI * 2) % (Math.PI * 2);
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
        st.vy -= G * dt;
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        if (st.y < -st.r * 1.35) {
          st.finished = true;
        }
      }
      st.trail.push({ x: st.x, y: st.y });
      if (st.trail.length > 75) st.trail.shift();
    },
    render2D(lab, st) {
      const span = st.r * 3.1;
      lab.setView(0, 0, span, 'm', span * 0.85);
      const ctx = lab.ctx;
      const c = lab.toScreen(0, 0);
      const rPx = st.r * lab.scale;
      const pBob = lab.toScreen(st.x, st.y);

      const v0Min = Math.sqrt(5 * G * st.r);
      const completes = st.v0 >= v0Min && !st.detached;

      ctx.save();
      // Vertical track ring
      ctx.strokeStyle = lab.isDark ? '#475569' : '#94a3b8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
      ctx.stroke();

      // Top & bottom reference dots
      ctx.fillStyle = lab.isDark ? '#cbd5e1' : '#334155';
      ctx.beginPath();
      ctx.arc(c.x, c.y - rPx, 4, 0, Math.PI * 2);
      ctx.arc(c.x, c.y + rPx, 4, 0, Math.PI * 2);
      ctx.fill();

      // Pivot
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
      ctx.fill();

      // Trail
      if (st.trail.length > 1) {
        ctx.strokeStyle = st.detached ? PALETTE.red : 'rgba(94, 234, 212, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        st.trail.forEach((pt, idx) => {
          const sp = lab.toScreen(pt.x, pt.y);
          if (idx === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.stroke();
      }

      // String (taut when attached, dashed slack when detached)
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2.2;
      if (st.detached) ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(pBob.x, pBob.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Moving mass
      ctx.fillStyle = st.detached ? '#ef4444' : '#ff4d00';
      ctx.strokeStyle = '#15171a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pBob.x, pBob.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Vectors
      if (lab.showVectors) {
        const mgLen = st.r * 0.34;
        lab.drawVector(st.x, st.y, 0, -mgLen, { color: PALETTE.blue, label: 'mg' });
        const vScale = (st.r * 0.42) / Math.max(8, st.v0);
        lab.drawVector(st.x, st.y, st.vx * vScale, st.vy * vScale, { color: PALETTE.emerald, label: 'v' });
        if (!st.detached) {
          const vSq = Math.max(0, st.v0 * st.v0 - 2 * G * st.r * (1 - Math.cos(st.phi)));
          const tVal = Math.max(0, st.m * (vSq / st.r + G * Math.cos(st.phi)));
          const tLen = clamp(tVal / (st.m * G * 4), 0.12, 1.0) * st.r * 0.58;
          lab.drawVector(st.x, st.y, -Math.sin(st.phi) * tLen, Math.cos(st.phi) * tLen, { color: PALETTE.amber, label: 'T' });
        }
      }

      const statusMsg = completes
        ? `Tam Çembersel Tur · Alt Nokta v₀,min = ${fmt(v0Min, 1)} m/s`
        : st.detached
          ? `Yörüngeden Ayrıldı! Tam tur için v₀ ≥ ${fmt(v0Min, 1)} m/s`
          : `Alt Yarıda Salınım · Tam tur için v₀ ≥ ${fmt(v0Min, 1)} m/s`;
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
          title: 'İp Gerilmesi – Yörünge Açısı (0° Alt · 180° Üst)',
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
