/**
 * TYMM 10. Sınıf Fizik — 2. Tema: Enerji
 * Simülasyonlar: FİZ.10.2.1, FİZ.10.2.4
 */
import { CONST, clamp, deg2rad, fmt, rk4Step, workbenchForces } from '../../core/math.js';
import { PALETTE, drawRichText } from '../../core/canvas2d.js';

export const GRADE10_ENERGY = [
  /* =========================================================================
   * FİZ.10.2.1 — Kuvvet-Yer Değiştirme Grafiğinden Mekanik İşe
   * ========================================================================= */
  {
    code: 'FİZ.10.2.1',
    grade: 10,
    theme: 'Enerji',
    mode: '2d',
    title: 'Mekanik İş ve Net Kuvvet',
    skill: 'FBAB9 • İş-Enerji Teoremi ve Serbest Cisim Diyagramı',
    outcome: 'Hareket doğrultusundaki kuvvet bileşeni ile yer değiştirme arasındaki ilişkiden mekanik işi ve net işin kinetik enerji değişimiyle ilişkisini deneysel olarak çıkarır.',
    context: 'Yatayla θ açısı yapan bir halatla çekilen endüstriyel bir sandığın üzerindeki tüm kuvvetleri, Coulomb kuru sürtünmesini ve yapılan mekanik işi analiz etmek.',
    steps: [
      'Tahmin Et: Bir bloğu yatay düzlemde açılı bir iple çektiğinde uygulanan kuvvetin tamamı mı iş yapar? Açı 90° olursa ne olur?',
      'Gözle: Çekme kuvveti, açı, kütle ve sürtünme katsayısını değiştirerek uygulanan kuvvetin, sürtünmenin ve net kuvvetin yaptığı işleri karşılaştır.',
      'Açıkla: İşin neden yalnızca hareket doğrultusundaki kuvvet bileşenine bağlı olduğunu ve net işin kinetik enerjiyle ilişkisini açıkla.'
    ],
    misconception: 'Uygulanan kuvvetin tamamı iş yapar yanılgısı; yalnızca yer değiştirme doğrultusundaki kuvvet bileşeni mekanik iş yapar, yola dik kuvvet bileşenleri iş yapmaz.',
    boundary: 'F_y < G olduğu sürece blok yatay yüzeyle temasını korur; hava direnci ve halat kütlesi ihmal edilmiştir.',
    legend: [
      { color: PALETTE.red, label: 'Çekme Kuvveti' },
      { color: PALETTE.violet, label: 'Düşey Bileşen' },
      { color: PALETTE.emerald, label: 'Normal Kuvvet' },
      { color: PALETTE.orange, label: 'Ağırlık' },
      { color: PALETTE.amber, label: 'Sürtünme' }
    ],
    controls: [
      { id: 'F', label: 'Çekme Kuvveti', min: 0, max: 120, step: 2, default: 60, unit: 'N' },
      { id: 'theta', label: 'Çekme Açısı', min: 0, max: 60, step: 1, default: 30, unit: '°' },
      { id: 'm', label: 'Blok Kütlesi', min: 11, max: 30, step: 1, default: 12, unit: 'kg' },
      { id: 'mu', label: 'Sürtünme Katsayısı', min: 0, max: 0.6, step: 0.02, default: 0.25, unit: '' }
    ],
    presets: [
      { label: 'Açılı Çekme', values: { F: 60, theta: 30, m: 12, mu: 0.25 } },
      { label: 'Sürtünmesiz', values: { F: 40, theta: 0, m: 12, mu: 0 } },
      { label: 'Durağan Sınır', values: { F: 20, theta: 20, m: 12, mu: 0.4 } }
    ],
    probe: {
      question: 'Yatayla 60° açı yapan 40 N büyüklüğündeki sabit kuvvetle sürtünmesiz yatay düzlemde 5 m çekilen bir blok üzerinde yapılan mekanik iş kaç Joule olur? (cos60° = 0.5)',
      options: ['50 J', '100 J', '173 J', '200 J'],
      correct: 1,
      explanation: 'Hareket doğrultusundaki yatay kuvvet bileşeni 40 · 0.5 = 20 N olduğundan 5 m boyunca yapılan mekanik iş 20 · 5 = 100 J olur.'
    },
    onControlChange(state) {
      state.x = 0;
      state.v = 0;
      state.pauseT = 0;
      state.finished = false;
    },
    init(state) {
      state.x = 0;
      state.v = 0;
      state.xMax = 12;
      state.pauseT = 0;
      state.finished = false;
    },
    update(state, dt) {
      if (state.x >= state.xMax) {
        state.x = state.xMax;
        state.finished = true;
        return;
      }

      const { fNet, isSliding } = workbenchForces(state);
      if (!isSliding) return;
      const acceleration = fNet / state.m;
      const step = acceleration < 0 ? Math.min(dt, -state.v / acceleration) : dt;
      const next = state.x + state.v * step + 0.5 * acceleration * step ** 2;
      if (next >= state.xMax) {
        const distance = state.xMax - state.x;
        state.v = Math.sqrt(Math.max(0, state.v ** 2 + 2 * acceleration * distance));
        state.x = state.xMax;
      } else {
        state.x = next;
        state.v = Math.max(0, state.v + acceleration * step);
      }
    },
    render2D(lab, state) {
      lab.setView(6, 2.2, 16.5);
      const ctx = lab.ctx;
      const c = lab.colors;

      const res = workbenchForces(state);
      const rad = deg2rad(state.theta);

      lab.drawLabBench(0, -2, 14.5, { thickness: 0.45, ticks: true });

      // Displacement ruler ticks (0..12 m)
      ctx.save();
      ctx.fillStyle = c.textMuted;
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (let xm = 0; xm <= 12; xm += 2) {
        const pt = lab.toScreen(xm, 0);
        ctx.strokeStyle = c.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x, pt.y + 7);
        ctx.stroke();
        ctx.fillText(`${xm} m`, pt.x, pt.y + 24);
      }

      // Highlighted displacement ribbon Δx
      if (state.x > 0.05) {
        const p0 = lab.toScreen(0, 0.14);
        const p1 = lab.toScreen(state.x, 0.14);
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 5;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      const bx = state.x;
      const bw = 1.7;
      const bh = 1.15;
      const by = bh * 0.5;

      lab.drawBlock(bx, by, bw, bh, { color: PALETTE.blue, label: `${state.m} kg` });

      // Subtle thermal friction glow at base when sliding with friction
      if (res.isSliding && state.mu > 0.01 && state.v > 0.05) {
        const pF1 = lab.toScreen(bx - bw * 0.48, 0.04);
        const pF2 = lab.toScreen(bx + bw * 0.48, 0.04);
        ctx.save();
        ctx.strokeStyle = PALETTE.orange;
        ctx.globalAlpha = clamp(state.mu * 1.4, 0.25, 0.75);
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pF1.x, pF1.y);
        ctx.lineTo(pF2.x, pF2.y);
        ctx.stroke();
        ctx.restore();
      }

      // Force scaling (world units per Newton)
      const fScale = 0.036;

      // Braided steel tow-ring, hook & taut pull cable aligned with applied force F
      if (state.F > 0.5) {
        const hookX = bx + bw * 0.5;
        const cableLen = clamp(res.Fx * fScale / Math.max(0.25, Math.cos(rad)), 1.35, 3.6);
        const cableEndX = hookX + Math.cos(rad) * cableLen;
        const cableEndY = by + Math.sin(rad) * cableLen;
        lab.drawCord(hookX, by, cableEndX, cableEndY, c.metalLight);

        const pHook = lab.toScreen(hookX, by);
        const pGrip = lab.toScreen(cableEndX, cableEndY);
        ctx.save();
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(pHook.x + 3, pHook.y, 4.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = PALETTE.red;
        ctx.beginPath();
        ctx.arc(pGrip.x, pGrip.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Dashed horizontal reference line for angle θ (originating from right tow-ring so block mass label stays crisp)
      const pullX = bx + bw * 0.5;
      if (state.F > 1 && state.theta > 1) {
        const pRef1 = lab.toScreen(pullX, by);
        const pRef2 = lab.toScreen(pullX + res.Fx * fScale + 0.5, by);
        ctx.save();
        ctx.strokeStyle = c.axis;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pRef1.x, pRef1.y);
        ctx.lineTo(pRef2.x, pRef2.y);
        ctx.stroke();
        ctx.restore();

        lab.drawAngleArc(pullX, by, 1.05, 0, rad, 'θ', PALETTE.amber);
      }

      // Force vectors anchored cleanly on block faces so "12 kg" label stays 100% unobstructed
      if (state.F > 0.5) {
        lab.drawVector(pullX, by, res.Fx * fScale, res.Fy * fScale, { color: PALETTE.red, label: 'F' });
        if (state.theta > 2) {
          lab.drawVector(pullX, by, res.Fx * fScale, 0, { color: '#fb7185', width: 2.0, label: 'F_x' });
          lab.drawVector(pullX, by, 0, res.Fy * fScale, { color: PALETTE.violet, width: 2.0, label: 'F_y' });
        }
      }

      // Gravity G (bottom face) and Normal N (top face)
      lab.drawVector(bx, by - bh * 0.5, 0, -clamp(res.G * fScale, 0.4, 3.6), { color: PALETTE.orange, label: 'G' });
      if (res.N > 0.5) {
        lab.drawVector(bx, by + bh * 0.5, 0, clamp(res.N * fScale, 0.4, 3.6), { color: PALETTE.emerald, label: 'N' });
      }

      // Friction vector at base
      if (Math.abs(res.friction) > 0.5) {
        lab.drawVector(bx, 0.12, clamp(res.friction * fScale, -3.5, 3.5), 0, {
          color: PALETTE.amber,
          label: res.isSliding ? 'f_k' : 'f_s'
        });
      }

      // Track end-stop bumper at x = 12.95 (just past xMax = 12 m)
      const pStop = lab.toScreen(13.0, 0.55);
      const pStopBase = lab.toScreen(13.0, 0);
      ctx.save();
      const stopGrad = ctx.createLinearGradient(pStop.x - 8, pStop.y, pStop.x + 8, pStopBase.y);
      stopGrad.addColorStop(0, '#475569');
      stopGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = stopGrad;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.4;
      lab._roundRect(ctx, pStop.x - 7, pStop.y, 14, pStopBase.y - pStop.y, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.amber;
      ctx.fillRect(pStop.x - 9, pStop.y + 4, 4, Math.max(6, (pStopBase.y - pStop.y) - 8));

      // Glowing work-energy status bar above crate showing W_net = E_k
      const WF = res.Fx * state.x;
      const Wnet = Math.max(0, res.fNet * state.x);
      const pBarTL = lab.toScreen(1.2, 4.75);
      const pBarBR = lab.toScreen(8.8, 3.85);
      const bwPx = pBarBR.x - pBarTL.x;
      const bhPx = pBarBR.y - pBarTL.y;
      ctx.fillStyle = c.pillBg;
      ctx.strokeStyle = c.pillBorder;
      ctx.lineWidth = 1.4;
      lab._roundRect(ctx, pBarTL.x, pBarTL.y, bwPx, bhPx, 8);
      ctx.fill();
      ctx.stroke();

      const maxJ = Math.max(100, state.F * state.xMax);
      const wFrac = clamp(WF / maxJ, 0, 1);
      const ekFrac = clamp(Wnet / maxJ, 0, 1);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.fillRect(pBarTL.x + 76, pBarTL.y + 10, bwPx - 90, 9);
      ctx.fillRect(pBarTL.x + 76, pBarTL.y + 25, bwPx - 90, 9);

      ctx.fillStyle = PALETTE.red;
      ctx.fillRect(pBarTL.x + 76, pBarTL.y + 10, (bwPx - 90) * wFrac, 9);
      ctx.fillStyle = PALETTE.emerald;
      ctx.fillRect(pBarTL.x + 76, pBarTL.y + 25, (bwPx - 90) * ekFrac, 9);

      ctx.fillStyle = c.text;
      drawRichText(ctx, `W_F: ${fmt(WF, 0)} J`, pBarTL.x + 10, pBarTL.y + 14, 9.5, '700', 'left');
      drawRichText(ctx, `E_k: ${fmt(Wnet, 0)} J`, pBarTL.x + 10, pBarTL.y + 29, 9.5, '700', 'left');
      ctx.restore();

      // Live analog dynamometer dial in upper-right clear zone
      lab.drawAnalogGauge(12.2, 4.35, 1.05, Math.abs(res.fNet), 120, 'F_net', 'N', PALETTE.emerald, false);
    },
    measure(state) {
      const res = workbenchForces(state);
      const WF = res.Fx * state.x;
      const Wf = res.friction * state.x;
      const Wnet = res.fNet * state.x;
      const Ek = 0.5 * state.m * state.v * state.v;

      return {
        metrics: [
          { label: 'Yer Değiştirme', value: fmt(state.x, 2), unit: 'm' },
          { label: 'Yatay / Sürtünme', value: `${fmt(res.Fx, 1)} / ${fmt(Math.abs(res.friction), 1)}`, unit: 'N' },
          { label: 'Net Kuvvet', value: fmt(res.fNet, 1), unit: 'N' },
          { label: 'Kuvvet İşi', value: fmt(WF, 1), unit: 'J' },
          { label: 'Net İş', value: fmt(Wnet, 1), unit: 'J' },
          { label: 'Kinetik Enerji', value: fmt(Ek, 1), unit: 'J' }
        ],
        headers: ['Δx (m)', 'F_x (N)', 'f (N)', 'F_net (N)', 'W_net (J)', 'E_k (J)'],
        row: [fmt(state.x, 2), fmt(res.Fx, 1), fmt(Math.abs(res.friction), 1), fmt(res.fNet, 1), fmt(Wnet, 1), fmt(Ek, 1)],
        plot: {
          title: 'Kuvvet - Yer Değiştirme Grafiği',
          xLabel: 'Δx (m)',
          yLabel: 'Kuvvet (N)',
          xMin: 0,
          xMax: state.xMax,
          yMin: 0,
          yMax: 125,
          color: PALETTE.red,
          primaryLabel: 'Yatay çekme bileşeni',
          curveFn: () => res.Fx,
          secondaryFn: () => Math.max(0, res.fNet),
          secondaryColor: PALETTE.emerald,
          secondaryLabel: 'Net kuvvet',
          point: { x: state.x, y: res.Fx }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.10.2.4 — Eğrisel Rayda Mekanik Enerjinin Korunumu ve Sürtünme
   * ========================================================================= */
  {
    code: 'FİZ.10.2.4',
    grade: 10,
    theme: 'Enerji',
    mode: '2d',
    supports3D: true,
    title: 'Mekanik Enerjinin Korunumu',
    skill: 'FBAB9 • Enerji Dönüşümü ve Korunum Yasaları',
    outcome: 'Eğrisel rayda potansiyel ve kinetik enerji dönüşümünü, sürtünme varken de cisim ve rayın ısıl enerji artışını toplam enerjiyle ilişkilendirir.',
    context: 'Parabolik bir kaykay/bilye rayında farklı sürtünme koşullarında mekanik enerjinin potansiyel, kinetik ve ısı enerjisi arasındaki anlık dağılımını gözlemlemek.',
    steps: [
      'Tahmin Et: Eğrisel rayda kayan bloğun kütlesini iki katına çıkarırsan alt noktadaki hızı değişir mi? Sürtünme eklenirse toplam enerjiye ne olur?',
      'Gözle: Sürtünmesiz ortamda bırakma yüksekliğini ve kütleyi değiştir; sonra ray sürtünmesini açıp potansiyel, kinetik ve ısıl enerji çubuklarını izle.',
      'Açıkla: Sürtünme varken mekanik enerjinin neden azaldığını ama toplam enerjinin neden korunduğunu gözlemlerinle açıkla.'
    ],
    misconception: 'Sürtünmeli ortamda toplam enerji yok olur yanılgısı; mekanik enerji azalır ancak sürtünme yoluyla ısı enerjisine dönüşerek toplam enerji daima korunur.',
    boundary: 'Parabolik raydaki cisim noktasal kütle olarak kayar. Dönme ve hava direnci ihmal edilir. Sürtünmeyle azalan mekanik enerji, cisim ve rayın toplam ısıl enerji artışı olarak gösterilir.',
    legend: [
      { color: PALETTE.blue, label: 'Potansiyel Enerji' },
      { color: PALETTE.emerald, label: 'Kinetik Enerji' },
      { color: PALETTE.orange, label: 'Isıl Enerji Artışı' },
      { color: PALETTE.violet, label: 'Toplam Enerji' }
    ],
    controls: [
      { id: 'h0', label: 'Bırakma Yüksekliği', min: 0.6, max: 4.0, step: 0.2, default: 3.2, unit: 'm' },
      { id: 'm', label: 'Kütle', min: 1, max: 10, step: 0.5, default: 4, unit: 'kg' },
      { id: 'mu', label: 'Ray Sürtünmesi', min: 0, max: 0.25, step: 0.01, default: 0, unit: '' }
    ],
    presets: [
      { label: 'Sürtünmesiz', values: { h0: 3.2, m: 4, mu: 0 } },
      { label: 'Hafif Sürtünme', values: { h0: 3.6, m: 4, mu: 0.05 } },
      { label: 'Yüksek Sürtünme', values: { h0: 3.6, m: 4, mu: 0.16 } }
    ],
    probe: {
      question: 'Sürtünmesiz eğrisel bir rayda 3,2 m yükseklikten serbest bırakılan cismin en alt noktadaki (y = 0) sürati kaç m/s olur? (g = 9,81 m/s²)',
      options: ['3,96 m/s', '6,34 m/s', '7,92 m/s', '15,85 m/s'],
      correct: 2,
      explanation: 'Başlangıçtaki yer çekimi potansiyel enerjisi en alt noktada kinetik enerjiye dönüşür. mgh = ½mv² eşitliğinden v = √(2gh) ≈ 7,92 m/s bulunur. Kütle sonucu değiştirmez.'
    },
    onControlChange(state) {
      const alpha = 0.25;
      state.t = 0;
      state.x = -Math.sqrt(state.h0 / alpha);
      state.vx = 0;
      state.Etot = state.m * CONST.g * state.h0;
      state.trail = [];
    },
    init(state) {
      state.alpha = 0.25;
      state.x = -Math.sqrt(state.h0 / state.alpha);
      state.vx = 0;
      state.Etot = state.m * CONST.g * state.h0;
      state.trail = [];
    },
    update(state, dt) {
      const alpha = state.alpha;
      const g = CONST.g;
      const mu = state.mu;

      const deriv = (y) => {
        const [x, vx] = y;
        const yp = 2 * alpha * x;
        const ypp = 2 * alpha;
        const denom = 1 + yp * yp;

        // Static sticking near bottom if friction exceeds gravity slope
        if (Math.abs(vx) < 1e-3 && Math.abs(yp) <= mu) {
          return [0, 0];
        }
        const sgn = Math.abs(vx) > 1e-4 ? Math.sign(vx) : -Math.sign(yp);
        const ax = (-g * yp - yp * ypp * vx * vx - sgn * mu * (g + vx * vx * ypp)) / denom;
        return [vx, ax];
      };

      const sub = 6;
      const h = dt / sub;
      let yVec = [state.x, state.vx];
      for (let i = 0; i < sub; i++) {
        const next = rk4Step(yVec, 0, h, deriv);
        // Stop cleanly at rest if friction stops motion at bottom
        if (mu > 0 && Math.abs(next[1]) < 1e-3 && Math.abs(2 * alpha * next[0]) <= mu) {
          yVec = [next[0], 0];
          break;
        }
        yVec = next;
      }
      state.x = clamp(yVec[0], -4.2, 4.2);
      state.vx = yVec[1];

      // Clamp energy slightly for numerical perfection when mu === 0
      const yp = 2 * alpha * state.x;
      const yPos = alpha * state.x * state.x;
      const Ep = state.m * g * yPos;
      if (mu === 0 && Ep < state.Etot) {
        const vSpeedTarget = Math.sqrt(Math.max(0, (2 * (state.Etot - Ep)) / state.m));
        const vxMag = vSpeedTarget / Math.sqrt(1 + yp * yp);
        state.vx = Math.sign(state.vx || -state.x) * vxMag;
      }

      // Record smooth motion trail along track
      if (!Array.isArray(state.trail)) state.trail = [];
      const last = state.trail[state.trail.length - 1];
      if (!last || Math.hypot(state.x - last.x, yPos - last.y) > 0.08) {
        state.trail.push({ x: state.x, y: yPos });
        if (state.trail.length > 26) state.trail.shift();
      }
    },
    render2D(lab, state) {
      lab.setView(1.6, 2.3, 14.5);
      const ctx = lab.ctx;
      const c = lab.colors;

      const alpha = state.alpha;
      const g = CONST.g;
      const x = state.x;
      const y = alpha * x * x;
      const yp = 2 * alpha * x;
      const vy = yp * state.vx;

      lab.drawLabBench(0, -5.5, 9.5, { thickness: 0.4, ticks: true });

      // Reference initial height line h_0
      const pH1 = lab.toScreen(-4.3, state.h0);
      const pH2 = lab.toScreen(4.3, state.h0);
      ctx.save();
      ctx.strokeStyle = PALETTE.blue;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(pH1.x, pH1.y);
      ctx.lineTo(pH2.x, pH2.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      lab.queueLabel('h_0', -4.5, state.h0, { color: PALETTE.blue });

      // Direct drag handle at h0 release marker on the left ramp to adjust release height directly on canvas
      const h0X = -Math.sqrt(state.h0 / alpha);
      lab.registerHandle('h0_handle', h0X, state.h0, (wx, wy) => {
        state.h0 = clamp(Math.round(wy * 5) / 5, 0.6, 4.0);
        state.x = -Math.sqrt(state.h0 / alpha);
        state.vx = 0;
        state.Etot = state.m * CONST.g * state.h0;
        state.trail = [];
        if (state.syncUI) state.syncUI();
      }, { radius: 15, color: PALETTE.blue, hint: `h₀: ${state.h0}m` });

      // Realistic steel support trusses under curved rollercoaster/skate track
      const stanchions = [-4.0, -3.0, -2.0, -1.0, 1.0, 2.0, 3.0, 4.0];
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.42)' : 'rgba(71, 85, 105, 0.42)';
      ctx.lineWidth = 1.6;
      // Diagonal X-bracing between adjacent stanchions on left & right wings
      const pairs = [[-4.0, -3.0], [-3.0, -2.0], [-2.0, -1.0], [1.0, 2.0], [2.0, 3.0], [3.0, 4.0]];
      for (const [xa, xb] of pairs) {
        const ya = alpha * xa * xa;
        const yb = alpha * xb * xb;
        const pA0 = lab.toScreen(xa, 0.05);
        const pB0 = lab.toScreen(xb, 0.05);
        const pA1 = lab.toScreen(xa, Math.max(0.15, ya - 0.1));
        const pB1 = lab.toScreen(xb, Math.max(0.15, yb - 0.1));
        ctx.beginPath();
        ctx.moveTo(pA0.x, pA0.y); ctx.lineTo(pB1.x, pB1.y);
        ctx.moveTo(pB0.x, pB0.y); ctx.lineTo(pA1.x, pA1.y);
        ctx.stroke();
      }
      // Vertical steel I-beam stanchions + bolted base plates
      for (const sx of stanchions) {
        const sy = alpha * sx * sx;
        if (sy < 0.18) continue;
        const pTop = lab.toScreen(sx, sy - 0.04);
        const pBot = lab.toScreen(sx, 0);
        ctx.strokeStyle = lab.isDark ? '#64748b' : '#475569';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pBot.x, pBot.y);
        ctx.stroke();

        // Highlight edge on I-beam
        ctx.strokeStyle = lab.isDark ? '#94a3b8' : '#94a3b8';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(pTop.x - 1, pTop.y);
        ctx.lineTo(pBot.x - 1, pBot.y);
        ctx.stroke();

        // Bolted foot plate on lab bench
        ctx.fillStyle = c.metalDark;
        ctx.fillRect(pBot.x - 7, pBot.y - 3.5, 14, 3.5);
      }

      // Parabolic shaded metallic U-track (multi-pass rail: dark steel base, brushed inner track, specular top highlight)
      const traceTrack = (dyPx = 0) => {
        ctx.beginPath();
        for (let i = -42; i <= 42; i++) {
          const wx = i * 0.1;
          const wy = alpha * wx * wx;
          const sp = lab.toScreen(wx, wy);
          if (i === -42) ctx.moveTo(sp.x, sp.y + dyPx);
          else ctx.lineTo(sp.x, sp.y + dyPx);
        }
      };

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Outer structural steel flange
      ctx.strokeStyle = lab.isDark ? '#1e293b' : '#334155';
      ctx.lineWidth = 13;
      traceTrack(1.5);
      ctx.stroke();

      // Brushed steel body
      ctx.strokeStyle = lab.isDark ? '#64748b' : '#94a3b8';
      ctx.lineWidth = 8.5;
      traceTrack(0);
      ctx.stroke();

      // Luminous running rail surface (cyan when frictionless, amber textured when mu > 0)
      ctx.strokeStyle = state.mu > 0 ? PALETTE.amber : PALETTE.cyan;
      ctx.lineWidth = 3.2;
      traceTrack(-1.2);
      ctx.stroke();

      // Crisp metallic specular highlight sheen
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.2;
      traceTrack(-2.4);
      ctx.stroke();

      // Subtle grip texture dashes along rail if friction is enabled
      const vMag = Math.hypot(state.vx, vy);
      const Ep = state.m * g * y;
      const Ek = 0.5 * state.m * vMag * vMag;
      const Etot = Math.max(1e-3, state.m * g * state.h0);
      const Etherm = Math.max(0, Etot - Ep - Ek);
      const thermRatio = clamp(Etherm / Etot, 0, 1);

      if (state.mu > 0) {
        ctx.strokeStyle = 'rgba(180, 83, 9, 0.65)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([3, 5]);
        traceTrack(-1.0);
        ctx.stroke();
        ctx.setLineDash([]);

        // Infrared thermal wake along traversed rail proportional to Etherm
        if (thermRatio > 0.005) {
          const glowAlpha = clamp(0.16 + thermRatio * 0.68, 0, 0.82);
          if (Array.isArray(state.trail) && state.trail.length > 1) {
            ctx.beginPath();
            state.trail.forEach((pt, idx) => {
              const sp = lab.toScreen(pt.x, pt.y);
              if (idx === 0) ctx.moveTo(sp.x, sp.y);
              else ctx.lineTo(sp.x, sp.y);
            });
            ctx.strokeStyle = thermRatio > 0.35 ? PALETTE.red : PALETTE.orange;
            ctx.globalAlpha = glowAlpha * 0.48;
            ctx.lineWidth = 8 + thermRatio * 10;
            ctx.stroke();

            ctx.strokeStyle = '#fb923c';
            ctx.globalAlpha = glowAlpha * 0.78;
            ctx.lineWidth = 3 + thermRatio * 3.5;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          const pHeat = lab.toScreen(x, y);
          const heatR = Math.max(8, (14 + thermRatio * 18));
          const irGrad = ctx.createRadialGradient(pHeat.x, pHeat.y, 1, pHeat.x, pHeat.y, heatR);
          irGrad.addColorStop(0, `rgba(239, 68, 68, ${(glowAlpha * 0.85).toFixed(2)})`);
          irGrad.addColorStop(0.55, `rgba(249, 115, 22, ${(glowAlpha * 0.45).toFixed(2)})`);
          irGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = irGrad;
          ctx.beginPath();
          ctx.arc(pHeat.x, pHeat.y, heatR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle luminous motion trail behind rolling sphere
      const rBall = 0.24;
      const rPx = Math.max(8, rBall * lab.scale);
      if (Array.isArray(state.trail) && state.trail.length > 1) {
        const nT = state.trail.length;
        for (let i = 0; i < nT; i++) {
          const pt = state.trail[i];
          const tYp = 2 * alpha * pt.x;
          const tNorm = Math.hypot(-tYp, 1);
          const pTr = lab.toScreen(pt.x + (-tYp / tNorm) * rBall, pt.y + (1 / tNorm) * rBall);
          const frac = (i + 1) / nT;
          ctx.fillStyle = PALETTE.emerald;
          ctx.globalAlpha = frac * 0.28;
          ctx.beginPath();
          ctx.arc(pTr.x, pTr.y, rPx * (0.28 + 0.45 * frac), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // Gleaming rolling sphere with rail contact shadow
      const normLen = Math.hypot(-yp, 1);
      const bx = x + (-yp / normLen) * rBall;
      const by = y + (1 / normLen) * rBall;
      const pContact = lab.toScreen(x, y);

      ctx.save();
      // Subtle contact shadow on rail
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.ellipse(pContact.x, pContact.y, rPx * 0.65, rPx * 0.22, Math.atan(-yp), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      lab.drawMechanicsBody(bx, by, rBall, { color: PALETTE.emerald });

      // Velocity vector tangent to track
      if (vMag > 0.25) {
        const vScale = 0.24;
        lab.drawVector(bx, by, state.vx * vScale, vy * vScale, { color: PALETTE.emerald, label: 'v' });
      }

      // Crisp integrated PhET-style live energy bar chart on the right side (E_p, E_k, E_ısı, E_top)
      const bars = [
        { lbl: 'E_p', val: Ep, color: PALETTE.blue, light: '#60a5fa' },
        { lbl: 'E_k', val: Ek, color: PALETTE.emerald, light: '#34d399' },
        { lbl: 'E_ısı', val: Etherm, color: PALETTE.orange, light: '#fb923c' },
        { lbl: 'E_top', val: Etot, color: PALETTE.violet, light: '#a78bfa' }
      ];

      const chartX0 = 4.80;
      const chartY0 = 0.18;
      const chartW = 3.70;
      const chartH = 4.15;
      const pC1 = lab.toScreen(chartX0, chartY0 + chartH);
      const pC2 = lab.toScreen(chartX0 + chartW, chartY0);
      const cwPx = pC2.x - pC1.x;
      const chPx = pC2.y - pC1.y;

      ctx.save();
      // Rounded instrument panel with subtle drop shadow
      ctx.shadowColor = 'rgba(0, 0, 0, 0.26)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = c.pillBg;
      lab._roundRect(ctx, pC1.x, pC1.y, cwPx, chPx, 10);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      ctx.strokeStyle = c.pillBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Header strip inside panel
      ctx.fillStyle = c.text;
      ctx.font = '700 11px "Outfit", "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Enerji Dağılımı (J)', pC1.x + cwPx * 0.5, pC1.y + 16);

      const plotTop = pC1.y + 30;
      const plotBot = pC2.y - 24;
      const maxBarH = Math.max(24, plotBot - plotTop);

      // Subtle 25%, 50%, 75%, 100% horizontal reference lines
      ctx.strokeStyle = c.gridMajor;
      ctx.lineWidth = 1;
      for (let gIdx = 0; gIdx <= 4; gIdx++) {
        const gy = plotBot - (maxBarH * gIdx) / 4;
        ctx.beginPath();
        ctx.moveTo(pC1.x + 10, gy);
        ctx.lineTo(pC2.x - 10, gy);
        ctx.stroke();
      }

      const barSlot = (cwPx - 20) / bars.length;
      bars.forEach((b, idx) => {
        const frac = clamp(b.val / Etot, 0, 1);
        const bh = frac * maxBarH;
        const rx = pC1.x + 10 + idx * barSlot + 5;
        const rw = Math.max(8, barSlot - 10);
        const ry = plotBot - bh;

        if (bh > 1) {
          const bGrad = ctx.createLinearGradient(rx, ry, rx + rw, ry);
          bGrad.addColorStop(0, b.light);
          bGrad.addColorStop(0.55, b.color);
          bGrad.addColorStop(1, b.color);
          ctx.fillStyle = bGrad;
          lab._roundRect(ctx, rx, ry, rw, bh, 3);
          ctx.fill();

          // Crisp top specular cap
          ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.fillRect(rx + 1, ry, rw - 2, 2);
        }

        // Live compact Joule value above bar
        ctx.fillStyle = c.textMuted;
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.round(b.val)}`, rx + rw * 0.5, Math.max(plotTop - 3, ry - 4));

        // Crisp rich-math axis label below bar
        ctx.fillStyle = c.text;
        drawRichText(ctx, b.lbl, rx + rw * 0.5, pC2.y - 10, 10.5, '700', 'center');
      });
      ctx.restore();
    },
    measure(state) {
      const y = state.alpha * state.x * state.x;
      const yp = 2 * state.alpha * state.x;
      const v = Math.hypot(state.vx, yp * state.vx);
      const Ep = state.m * CONST.g * y;
      const Ek = 0.5 * state.m * v * v;
      const Etot = state.m * CONST.g * state.h0;
      const Etherm = Math.max(0, Etot - Ep - Ek);
      const lossPct = Etot > 1e-6 ? (Etherm / Etot) * 100 : 0;
      const trackExtent = Math.sqrt(state.h0 / state.alpha) + 0.01;
      const frictionless = state.mu === 0;

      return {
        metrics: [
          { label: 'Yükseklik', value: fmt(y, 2), unit: 'm' },
          { label: 'Sürat', value: fmt(v, 2), unit: 'm/s' },
          { label: 'Potansiyel', value: fmt(Ep, 1), unit: 'J' },
          { label: 'Kinetik', value: fmt(Ek, 1), unit: 'J' },
          { label: 'Isıl Enerji Artışı', value: fmt(Etherm, 1), unit: 'J' },
          { label: 'Toplam Enerji', value: fmt(Etot, 1), unit: 'J' },
          { label: 'Sürtünme (μ)', value: fmt(state.mu, 2), unit: '' },
          { label: 'Mekanik Enerji Azalması', value: fmt(lossPct, 1), unit: '%' }
        ],
        headers: ['x (m)', 'y (m)', 'v (m/s)', 'E_p (J)', 'E_k (J)', 'Isıl enerji artışı (J)', 'μ', 'Mekanik enerji azalması (%)'],
        row: [fmt(state.x, 2), fmt(y, 2), fmt(v, 2), fmt(Ep, 1), fmt(Ek, 1), fmt(Etherm, 1), fmt(state.mu, 2), fmt(lossPct, 1)],
        plot: {
          title: frictionless ? 'Enerji - Konum Grafiği' : 'Potansiyel Enerji - Konum Grafiği',
          xLabel: 'x (m)',
          yLabel: 'Enerji (J)',
          xMin: -trackExtent,
          xMax: trackExtent,
          yMin: 0,
          yMax: Math.ceil((Etot * 1.15) / 10) * 10,
          color: PALETTE.blue,
          curveFn: (xx) => state.m * CONST.g * state.alpha * xx * xx,
          primaryLabel: 'Potansiyel enerji',
          secondaryFn: frictionless ? () => Etot : null,
          secondaryColor: PALETTE.emerald,
          secondaryLabel: 'Mekanik enerji',
          point: { x: state.x, y: Ep }
        }
      };
    },
    setup3D(vp, state) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0.8, 4.2, 8.8], [0, 1.45, 0]);
      vp.makeStudioBench(10.0, 2.9, 0);

      // Parabolic 3D U-track using tube geometry + cross ties + support stanchions
      const makeCurve = (alphaVal) => {
        const pts = [];
        for (let i = -40; i <= 40; i++) {
          const x = i * 0.105;
          pts.push(new THREE.Vector3(x, alphaVal * x * x + 0.08, 0));
        }
        return new THREE.CatmullRomCurve3(pts);
      };
      const railGeo = vp.track(new THREE.TubeGeometry(makeCurve(state.alpha), 64, 0.072, 12, false));
      const railMat = vp.pbr ? vp.pbr('steel') : vp.track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.8 }));
      const rail1 = new THREE.Mesh(railGeo, railMat);
      rail1.position.z = -0.22;
      rail1.castShadow = true;
      const rail2 = new THREE.Mesh(railGeo, railMat);
      rail2.position.z = 0.22;
      rail2.castShadow = true;
      vp.simRoot.add(rail1, rail2);

      // Left and right support stanchions holding track ends
      const stMat = vp.pbr ? vp.pbr('darkSteel') : railMat;
      const stL = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.06, 1, 14)), stMat);
      const stR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.05, 0.06, 1, 14)), stMat);
      vp.simRoot.add(stL, stR);

      // Sliding chrome-blue steel sphere
      const ballMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.18, metalness: 0.45, emissive: 0x1d4ed8, emissiveIntensity: 0.15 }));
      const ball = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.26, 24, 18)), ballMat);
      ball.castShadow = true;
      vp.simRoot.add(ball);

      // Translucent h_0 reference plane across the parabolic track
      const h0Plane = new THREE.Group();
      const h0Sheet = new THREE.Mesh(
        vp.track(new THREE.PlaneGeometry(8.5, 0.86)),
        vp.track(new THREE.MeshBasicMaterial({
          color: 0x3b82f6,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false
        }))
      );
      h0Sheet.rotation.x = -Math.PI / 2;
      h0Sheet.renderOrder = 2;
      const h0BoxGeo = new THREE.BoxGeometry(8.5, 0.008, 0.86);
      const h0Edges = new THREE.LineSegments(
        vp.track(new THREE.EdgesGeometry(h0BoxGeo)),
        vp.track(new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.65 }))
      );
      h0BoxGeo.dispose();
      h0Plane.add(h0Sheet, h0Edges);
      h0Plane.position.set(0, state.h0 + 0.08, 0);
      vp.simRoot.add(h0Plane);

      // Energy bar pillars tucked cleanly on right rear bench (Ep, Ek, Etherm) with steel base collars
      const makeBar = (color, xPos) => {
        const collar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.38, 0.06, 0.38)), stMat);
        collar.position.set(xPos, 0.03, -1.05);
        vp.simRoot.add(collar);
        const mat = vp.track(new THREE.MeshStandardMaterial({ color, roughness: 0.3 }));
        const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.30, 1, 0.30)), mat);
        mesh.position.set(xPos, 0.56, -1.05);
        mesh.castShadow = true;
        vp.simRoot.add(mesh);
        return mesh;
      };
      const barEp = makeBar(0x3b82f6, 3.65);
      const barEk = makeBar(0x10b981, 4.10);
      const barEth = makeBar(0xf97316, 4.55);

      const arrowV = vp.makeArrow3D(0x10b981, 0.032);
      return { rail1, rail2, stL, stR, ball, h0Plane, barEp, barEk, barEth, arrowV, baseAlpha: state.alpha };
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.ball) return;
      if (ctx3D.h0Plane) ctx3D.h0Plane.position.y = state.h0 + 0.08;
      const alphaRatio = clamp(state.alpha / Math.max(0.05, ctx3D.baseAlpha || 0.25), 0.35, 2.2);
      if (ctx3D.rail1 && ctx3D.rail2) {
        ctx3D.rail1.scale.y = alphaRatio;
        ctx3D.rail2.scale.y = alphaRatio;
      }
      const endY = Math.max(0.2, state.alpha * 4.2 * 4.2 + 0.08);
      if (ctx3D.stL && ctx3D.stR) {
        ctx3D.stL.scale.y = endY;
        ctx3D.stL.position.set(-4.2, endY * 0.5, 0);
        ctx3D.stR.scale.y = endY;
        ctx3D.stR.position.set(4.2, endY * 0.5, 0);
      }
      const y = state.alpha * state.x * state.x + 0.08;
      const yp = 2 * state.alpha * state.x;
      const v = Math.hypot(state.vx, yp * state.vx);
      const Ep = state.m * CONST.g * (state.alpha * state.x * state.x);
      const Ek = 0.5 * state.m * v * v;
      const Etot = Math.max(1, state.m * CONST.g * state.h0);
      const Etherm = Math.max(0, Etot - Ep - Ek);

      const scaleM = 0.78 + state.m * 0.04;
      ctx3D.ball.scale.setScalar(scaleM);
      ctx3D.ball.position.set(state.x, y + 0.26 * scaleM, 0);

      const vScale = 0.2;
      ctx3D.arrowV.set([state.x, y + 0.26 * scaleM, 0], [state.vx * vScale, yp * state.vx * vScale, 0]);

      const maxH = 3.2;
      const setBar = (bar, ratio) => {
        const h = Math.max(0.04, ratio * maxH);
        bar.scale.y = h;
        bar.position.y = 0.06 + h / 2;
      };
      setBar(ctx3D.barEp, Ep / Etot);
      setBar(ctx3D.barEk, Ek / Etot);
      setBar(ctx3D.barEth, Etherm / Etot);
    },
    render3D(vp, state) {
      if (!vp._ctx3D) vp._ctx3D = this.setup3D(vp, state);
      this.update3D(vp, vp._ctx3D, state);
    }
  }
];
