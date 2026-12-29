/**
 * TYMM 10. Sınıf Fizik — 2. Tema: Enerji
 * Simülasyonlar: FİZ.10.2.1, FİZ.10.2.4
 */
import { CONST, clamp, deg2rad, fmt, rk4Step, workbenchForces } from '../../core/math.js';
import { PALETTE, drawRichText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { addContactAO, addInstrumentDisplay, pbrMat } from '../../core/rigs3d_helpers.js';

export const GRADE10_ENERGY = [
  /* =========================================================================
   * FİZ.10.2.1 — Kuvvet-Yer Değiştirme Grafiğinden Mekanik İşe
   * ========================================================================= */
  {
    code: 'FİZ.10.2.1',
    photogateX: s => s.x,
    grade: 10,
    theme: 'Enerji',
    mode: '2d',
    title: 'İş ve Kuvvet–Yer Değiştirme Grafiği',
    skill: 'FBAB9 • İş-Enerji Teoremi ve Serbest Cisim Diyagramı',
    outcome: 'Hareket doğrultusundaki kuvvet bileşeni ile yer değiştirme arasındaki ilişkiden mekanik işi ve net işin kinetik enerji değişimiyle ilişkisini deneysel olarak çıkarır.',
    context: 'Yatayla θ açısı yapan bir halatla çekilen endüstriyel bir sandığın üzerindeki tüm kuvvetleri, Coulomb kuru sürtünmesini ve yapılan mekanik işi analiz etmek.',
    steps: [
      'Tahmin Et: Bir bloğu yatay düzlemde açılı bir iple çektiğinde uygulanan kuvvetin tamamı mı iş yapar? Açı 90° olursa ne olur?',
      'Gözle: Çekme kuvveti, açı, kütle ve sürtünme katsayısını değiştirerek uygulanan kuvvetin, sürtünmenin ve net kuvvetin yaptığı işleri karşılaştır.',
      'Açıkla: Kuvvetin yönünü değiştirdiğinde ölçtüğün iş nasıl değişti? Grafikle destekle.'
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
      { id: 'theta', label: 'Çekme Açısı', min: 0, max: 180, step: 1, default: 30, unit: '°' },
      { id: 'm', label: 'Blok Kütlesi', min: 11, max: 30, step: 1, default: 12, unit: 'kg' },
      { id: 'mu', label: 'Sürtünme Katsayısı', min: 0, max: 0.6, step: 0.01, default: 0.25, unit: '' }
    ],
    presets: [
      { label: 'Açılı Çekme', values: { F: 60, theta: 30, m: 12, mu: 0.25 } },
      { label: 'Dik Kuvvet (90°)', values: { F: 60, theta: 90, m: 12, mu: 0.25 } },
      { label: 'Sürtünmesiz', values: { F: 40, theta: 0, m: 12, mu: 0 } },
      { label: 'Durağan Sınır', values: { F: 20, theta: 20, m: 12, mu: 0.4 } }
    ],
    probe: {
      question: 'Yatayla 60° açı yapan 40 N büyüklüğündeki sabit kuvvetle sürtünmesiz yatay düzlemde 5 m çekilen bir blok üzerinde yapılan mekanik iş kaç joule olur?',
      options: ['50 J', '100 J', '173 J', '200 J'],
      correct: 1,
      explanation: 'Hareket doğrultusundaki yatay kuvvet bileşeni 40 · 0,5 = 20 N olduğundan 5 m boyunca yapılan mekanik iş 20 · 5 = 100 J olur.'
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
      // Leave space past 12 m for the full 120 N pull vector and its drag grip.
      lab.setView(7, 1.45, 18.5, 'm', 9.2);
      lab.drawStudioBay({ mode: 'mechanics' });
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
      const benchBottomY = lab.toScreen(0, -0.45).y;
      for (let xm = 0; xm <= 12; xm += 2) {
        const pt = lab.toScreen(xm, 0);
        ctx.strokeStyle = c.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x, pt.y + 7);
        ctx.stroke();
        ctx.fillText(`${xm} m`, pt.x, Math.max(pt.y + 24, benchBottomY + 15));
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

      for (const corner of [-1, 1]) {
        const p = lab.toScreen(bx + corner * 0.69, by);
        ctx.fillStyle = '#344651';
        ctx.fillRect(p.x - 3, p.y - bh * lab.scale * 0.49, 6, bh * lab.scale * 0.98);
        for (const rim of [-1, 1]) {
          const point = lab.toScreen(bx + corner * 0.69, by + rim * 0.42);
          ctx.fillStyle = '#c7a279';
          ctx.beginPath();
          ctx.arc(point.x, point.y, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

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
      // Use one scale for weight, normal, friction and both pull components.
      const fScale = 2.7 / Math.max(120, res.G);

      // Braided steel tow-ring, hook & taut pull cable aligned with applied force F
      if (state.F > 0.5) {
        const hookX = bx + bw * 0.5;
        const cableLen = state.F * fScale;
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
          lab.drawVector(pullX, by, res.Fx * fScale, 0, { color: '#fb7185', width: 2.0, label: 'Fₓ' });
          lab.drawVector(pullX, by, 0, res.Fy * fScale, { color: PALETTE.violet, width: 2.0, label: 'F_y' });
        }
      }

      // Gravity G (bottom face) and Normal N (top face)
      lab.drawVector(bx, by - bh * 0.5, 0, -res.G * fScale, { color: PALETTE.orange, label: 'G' });
      if (res.N > 0.5) {
        lab.drawVector(bx, by + bh * 0.5, 0, res.N * fScale, { color: PALETTE.emerald, label: 'N' });
      }

      // Friction vector at base
      if (Math.abs(res.friction) > 0.5) {
        lab.drawVector(bx, 0.12, res.friction * fScale, 0, {
          color: PALETTE.amber,
          label: res.isSliding ? 'f_k' : 'f_s'
        });
      }

      // At xMax the right wall of the block touches the bumper.
      const pStop = lab.toScreen(state.xMax + bw / 2, 0.55);
      pStop.x += 7;
      const pStopBase = lab.toScreen(state.xMax + bw / 2, 0);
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

      // The rectangles encode the signed area below each force curve.
      const pBarTL = lab.toScreen(0.62, 5.05);
      const pBarBR = lab.toScreen(8.42, 3.30);
      const bwPx = pBarBR.x - pBarTL.x;
      const bhPx = pBarBR.y - pBarTL.y;
      ctx.fillStyle = c.pillBg;
      ctx.strokeStyle = c.pillBorder;
      ctx.lineWidth = 1.4;
      lab._roundRect(ctx, pBarTL.x, pBarTL.y, bwPx, bhPx, 8);
      ctx.fill();
      ctx.stroke();
      const graphX = pBarTL.x + 14;
      const graphW = bwPx * 0.51;
      const centerY = pBarTL.y + bhPx * 0.59;
      const areaW = graphW * state.x / state.xMax;
      const forceScale = bhPx * 0.38 / 120;
      ctx.fillStyle = 'rgba(251, 113, 133, .52)';
      ctx.fillRect(graphX, centerY - res.Fx * forceScale, areaW, res.Fx * forceScale);
      ctx.fillStyle = 'rgba(248, 183, 108, .60)';
      ctx.fillRect(graphX, centerY, areaW, -res.friction * forceScale);
      ctx.strokeStyle = c.axis;
      ctx.beginPath();
      ctx.moveTo(graphX, centerY);
      ctx.lineTo(graphX + graphW, centerY);
      ctx.stroke();
      ctx.fillStyle = c.text;
      ctx.font = '650 10px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText(bwPx < 190 ? 'Fₓ – x' : 'Kuvvet – konum', graphX, pBarTL.y + 13, graphW - 4);
      ctx.fillText(`W₁ ${fmt(res.Fx * state.x, 0)} J`, pBarTL.x + bwPx * 0.60, pBarTL.y + bhPx * 0.32);
      ctx.fillText(`Wₛ ${fmt(res.friction * state.x, 0)} J`, pBarTL.x + bwPx * 0.60, pBarTL.y + bhPx * 0.56);
      ctx.fillText(`Eₖ ${fmt(0.5 * state.m * state.v ** 2, 0)} J`, pBarTL.x + bwPx * 0.60, pBarTL.y + bhPx * 0.81);
      ctx.restore();

      // Live analog dynamometer dial in upper-right clear zone
      lab.drawAnalogGauge(12.2, 4.35, 1.05, Math.abs(res.fNet), 120, 'F_net', 'N', PALETTE.emerald, false);

      if (!lab._activeHandle) state._dragPullX = pullX;
      const anchorX = state._dragPullX ?? pullX;
      const handleLen = state.F * fScale;
      lab.registerHandle(
        'pull_force',
        pullX + Math.cos(rad) * handleLen,
        by + Math.sin(rad) * handleLen,
        (wx, wy) => {
          const dx = wx - anchorX;
          const dy = Math.max(0, wy - by);
          const dist = Math.hypot(dx, dy);
          state.F = clamp(Math.round((dist / fScale) / 2) * 2, 0, 120);
          if (dist > 0.2) {
            state.theta = clamp(Math.round((Math.atan2(dy, dx) * 180) / Math.PI), 0, 180);
          }
          state.x = 0;
          state.v = 0;
          state.pauseT = 0;
          state.finished = false;
          state.syncUI?.();
        },
        { radius: 18, color: PALETTE.red, hint: 'Kuvvet F ve açı θ' }
      );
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
          { label: 'Kinetik Enerji', value: fmt(Ek, 1), unit: 'J', energyKind: 'ek', joules: Ek }
        ],
        headers: ['Δx (m)', 'Fₓ (N)', 'f (N)', 'F_net (N)', 'W_net (J)', 'Eₖ (J)'],
        row: [fmt(state.x, 2), fmt(res.Fx, 1), fmt(Math.abs(res.friction), 1), fmt(res.fNet, 1), fmt(Wnet, 1), fmt(Ek, 1)],
        plot: {
          title: 'Kuvvet - Yer Değiştirme Grafiği',
          xLabel: 'Δx (m)',
          yLabel: 'Kuvvet (N)',
          xMin: 0,
          xMax: state.xMax,
          yMin: Math.min(0, res.Fx - 10),
          yMax: 125,
          color: PALETTE.red,
          primaryLabel: 'Yatay çekme bileşeni',
          fillUnder: true,
          curveFn: () => res.Fx,
          secondaryFn: () => res.fNet,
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
    photogateX: s => s.x,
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
      'Açıkla: Sürtünmeli ve sürtünmesiz denemelerde enerji kayıtlarını karşılaştır. Her bir enerji türü için ne gözledin?'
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
      question: 'Sürtünmesiz eğrisel bir rayda (g = 10 m/s²) 3,2 m yükseklikten serbest bırakılan cismin en alt noktadaki (y = 0) sürati kaç m/s olur?',
      options: ['4,0 m/s', '6,4 m/s', '8,0 m/s', '16,0 m/s'],
      correct: 2,
      explanation: 'Başlangıçtaki yer çekimi potansiyel enerjisi en alt noktada kinetik enerjiye dönüşür. mgh = ½mv² eşitliğinden v = √(2gh) = √(2×10×3,2) = 8,0 m/s bulunur. Kütle sonucu değiştirmez.'
    },
    onControlChange(state) {
      const alpha = 0.25;
      state.t = 0;
      state.x = -Math.sqrt(state.h0 / alpha);
      state.vx = 0;
      state.finished = false;
      state.Etot = state.m * CONST.g * state.h0;
      state.trail = [];
    },
    init(state) {
      state.alpha = 0.25;
      state.x = -Math.sqrt(state.h0 / (state?.alpha ?? 0.25));
      state.vx = 0;
      state.finished = false;
      state.Etot = state.m * CONST.g * state.h0;
      state.trail = [];
    },
    update(state, dt) {
      const alpha = (state?.alpha ?? 0.25);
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
        if (mu > 0 && Math.abs(2 * alpha * next[0]) <= mu &&
            (Math.abs(next[1]) < 1e-3 || yVec[1] * next[1] < 0)) {
          state.finished = true;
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
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const isDark = lab.isDark;
      const traceEllipse = (cx, cy, rx, ry, rot = 0) => {
        ctx.save();
        ctx.translate(cx, cy);
        if (rot) ctx.rotate(rot);
        ctx.scale(Math.max(0.01, rx), Math.max(0.01, ry));
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.restore();
      };

      const alpha = (state?.alpha ?? 0.25);
      const g = CONST.g;
      const x = state.x;
      const y = alpha * x * x;
      const yp = 2 * alpha * x;
      const vy = yp * state.vx;
      const vMag = Math.hypot(state.vx, vy);
      const Ep = state.m * g * y;
      const Ek = 0.5 * state.m * vMag * vMag;
      const Etot = Math.max(1e-3, state.m * g * state.h0);
      const Etherm = Math.max(0, Etot - Ep - Ek);
      const thermRatio = clamp(Etherm / Etot, 0, 1);
      const keRatio = clamp(Ek / Etot, 0, 1);

      // Soft ambient studio spotlight centered behind the parabolic track
      ctx.save();
      const pSpot = lab.toScreen(0, 2.1);
      const spotR = Math.max(60, 5.6 * lab.scale);
      const spotG = ctx.createRadialGradient(pSpot.x, pSpot.y, spotR * 0.06, pSpot.x, pSpot.y, spotR);
      spotG.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.13)' : 'rgba(14, 165, 233, 0.09)');
      spotG.addColorStop(0.55, isDark ? 'rgba(16, 185, 129, 0.05)' : 'rgba(16, 185, 129, 0.04)');
      spotG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spotG;
      ctx.fillRect(pSpot.x - spotR, pSpot.y - spotR, spotR * 2, spotR * 2);
      ctx.restore();

      lab.drawLabBench(0, -5.5, 9.5, { thickness: 0.4, ticks: true });

      ctx.save();
      // Subtle translucent under-track architectural bay fill clipped beneath the parabola
      const pLeftBase = lab.toScreen(-4.2, 0);
      const pRightBase = lab.toScreen(4.2, 0);
      const pApexTop = lab.toScreen(0, alpha * 4.2 * 4.2);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pLeftBase.x, pLeftBase.y);
      for (let i = -42; i <= 42; i++) {
        const wx = i * 0.1;
        const sp = lab.toScreen(wx, alpha * wx * wx);
        ctx.lineTo(sp.x, sp.y);
      }
      ctx.lineTo(pRightBase.x, pRightBase.y);
      ctx.closePath();
      const bayG = ctx.createLinearGradient(0, pApexTop.y, 0, pLeftBase.y);
      bayG.addColorStop(0, isDark ? 'rgba(51, 65, 85, 0.24)' : 'rgba(148, 163, 184, 0.16)');
      bayG.addColorStop(1, isDark ? 'rgba(15, 23, 42, 0.42)' : 'rgba(203, 213, 225, 0.28)');
      ctx.fillStyle = bayG;
      ctx.fill();
      ctx.clip();
      // Subtle horizontal truss chord lines inside cavity
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(71, 85, 105, 0.12)';
      ctx.lineWidth = 1;
      for (let hy = 1; hy <= 4; hy++) {
        const py = lab.toScreen(0, hy).y;
        ctx.beginPath();
        ctx.moveTo(pLeftBase.x, py);
        ctx.lineTo(pRightBase.x, py);
        ctx.stroke();
      }
      ctx.restore();

      // Sleek left vertical altitude ruler gauge (0..4 m)
      const pRulBot = lab.toScreen(-4.62, 0);
      const pRulTop = lab.toScreen(-4.62, 4.15);
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.48)' : 'rgba(71, 85, 105, 0.48)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pRulBot.x, pRulBot.y);
      ctx.lineTo(pRulTop.x, pRulTop.y);
      ctx.stroke();
      ctx.font = '600 8.8px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let hm = 0; hm <= 8; hm++) {
        const hv = hm * 0.5;
        const py = lab.toScreen(-4.62, hv).y;
        const maj = hm % 2 === 0;
        ctx.strokeStyle = maj ? (isDark ? '#cbd5e1' : '#334155') : (isDark ? 'rgba(148,163,184,0.34)' : 'rgba(100,116,139,0.34)');
        ctx.lineWidth = maj ? 1.4 : 0.9;
        ctx.beginPath();
        ctx.moveTo(pRulBot.x, py);
        ctx.lineTo(pRulBot.x - (maj ? 7 : 3.8), py);
        ctx.stroke();
        if (maj && Math.abs(hv - state.h0) > 0.32 && lab.width >= 480) {
          ctx.fillStyle = isDark ? 'rgba(203, 213, 225, 0.72)' : 'rgba(51, 65, 85, 0.72)';
          ctx.fillText(`${hv}m`, pRulBot.x - 10, py);
        }
      }

      // Reference initial height luminous dashed line h_0
      const pH1 = lab.toScreen(-4.62, state.h0);
      const pH2 = lab.toScreen(4.35, state.h0);
      ctx.strokeStyle = isDark ? 'rgba(96, 165, 250, 0.22)' : 'rgba(37, 99, 235, 0.14)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(pH1.x, pH1.y);
      ctx.lineTo(pH2.x, pH2.y);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.blue;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pH1.x, pH1.y);
      ctx.lineTo(pH2.x, pH2.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      lab.queueLabel('h_0', -4.5, state.h0, { color: PALETTE.blue });

      // Direct drag handle at h0 release marker on the left ramp to adjust release height directly on canvas
      const h0X = -Math.sqrt(state.h0 / alpha);
      const pH0Mark = lab.toScreen(h0X, state.h0);
      const h0Glow = ctx.createRadialGradient(pH0Mark.x, pH0Mark.y, 2, pH0Mark.x, pH0Mark.y, 17);
      h0Glow.addColorStop(0, isDark ? 'rgba(96, 165, 250, 0.55)' : 'rgba(37, 99, 235, 0.36)');
      h0Glow.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ctx.fillStyle = h0Glow;
      ctx.beginPath();
      ctx.arc(pH0Mark.x, pH0Mark.y, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isDark ? '#93c5fd' : '#2563eb';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([2.5, 2.5]);
      ctx.beginPath();
      ctx.arc(pH0Mark.x, pH0Mark.y, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      lab.registerHandle('h0_handle', h0X, state.h0, (wx, wy) => {
        state.h0 = clamp(Math.round(wy * 5) / 5, 0.6, 4.0);
        state.x = -Math.sqrt(state.h0 / alpha);
        state.vx = 0;
        state.finished = false;
      state.Etot = state.m * CONST.g * state.h0;
        state.trail = [];
        if (state.syncUI) state.syncUI();
      }, { radius: 15, color: PALETTE.blue, hint: `h₀: ${state.h0}m` });

      // Realistic steel support trusses under curved rollercoaster/skate track
      const stanchions = [-4.0, -3.0, -2.0, -1.0, 1.0, 2.0, 3.0, 4.0];
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.44)' : 'rgba(71, 85, 105, 0.44)';
      ctx.lineWidth = 1.5;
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
        // Gusset crossing rivet pin
        const mx = (pA0.x + pB0.x) * 0.5;
        const my = (pA0.y + pB0.y + pA1.y + pB1.y) * 0.25;
        ctx.fillStyle = isDark ? '#cbd5e1' : '#475569';
        ctx.beginPath();
        ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Vertical steel I-beam stanchions + contact AO + bolted base plates
      for (const sx of stanchions) {
        const sy = alpha * sx * sx;
        if (sy < 0.18) continue;
        const pTop = lab.toScreen(sx, sy - 0.04);
        const pBot = lab.toScreen(sx, 0);

        const aoG = ctx.createRadialGradient(pBot.x, pBot.y + 1, 1, pBot.x, pBot.y + 1, 12);
        aoG.addColorStop(0, isDark ? 'rgba(0, 0, 0, 0.52)' : 'rgba(15, 23, 42, 0.26)');
        aoG.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aoG;
        traceEllipse(pBot.x, pBot.y + 1, 12, 3.2);
        ctx.fill();

        const colG = ctx.createLinearGradient(pTop.x - 2.6, 0, pTop.x + 2.6, 0);
        colG.addColorStop(0, '#334155');
        colG.addColorStop(0.4, '#cbd5e1');
        colG.addColorStop(1, '#1e293b');
        ctx.fillStyle = colG;
        ctx.fillRect(pTop.x - 2.4, pTop.y, 4.8, Math.max(0, pBot.y - pTop.y));

        // Bolted foot plate on lab bench
        ctx.fillStyle = c.metalDark;
        ctx.beginPath();
        ctx.roundRect(pBot.x - 8, pBot.y - 4, 16, 4, 1.5);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(pBot.x - 6, pBot.y - 5.2, 2.2, 1.4);
        ctx.fillRect(pBot.x + 3.8, pBot.y - 5.2, 2.2, 1.4);
      }

      // Parabolic shaded metallic U-track (elevation shadow, steel base, brushed body, luminous rail, top sheen)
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

      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.56)' : 'rgba(15, 23, 42, 0.24)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;
      ctx.strokeStyle = isDark ? '#0f172a' : '#334155';
      ctx.lineWidth = 13.5;
      traceTrack(1.5);
      ctx.stroke();
      ctx.restore();

      const railBodyG = ctx.createLinearGradient(pLeftBase.x, 0, pRightBase.x, 0);
      if (isDark) {
        railBodyG.addColorStop(0, '#475569');
        railBodyG.addColorStop(0.5, '#94a3b8');
        railBodyG.addColorStop(1, '#475569');
      } else {
        railBodyG.addColorStop(0, '#64748b');
        railBodyG.addColorStop(0.5, '#cbd5e1');
        railBodyG.addColorStop(1, '#64748b');
      }
      ctx.strokeStyle = railBodyG;
      ctx.lineWidth = 8.6;
      traceTrack(0);
      ctx.stroke();

      // Luminous running rail surface (cyan when frictionless, amber textured when mu > 0)
      ctx.strokeStyle = state.mu > 0 ? PALETTE.amber : PALETTE.cyan;
      ctx.lineWidth = 3.4;
      traceTrack(-1.2);
      ctx.stroke();

      // Crisp metallic specular highlight sheen
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.25;
      traceTrack(-2.4);
      ctx.stroke();

      // End-cap metallic rail bumpers at x = ±4.2
      for (const ex of [-4.2, 4.2]) {
        const pe = lab.toScreen(ex, alpha * ex * ex);
        const capG = ctx.createRadialGradient(pe.x - 1.5, pe.y - 1.5, 0.8, pe.x, pe.y, 7.5);
        capG.addColorStop(0, '#f8fafc');
        capG.addColorStop(0.55, '#64748b');
        capG.addColorStop(1, '#0f172a');
        ctx.fillStyle = capG;
        ctx.beginPath();
        ctx.arc(pe.x, pe.y, 6.8, 0, Math.PI * 2);
        ctx.fill();
      }

      if (state.mu > 0) {
        ctx.strokeStyle = 'rgba(180, 83, 9, 0.68)';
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
          const heatR = Math.max(8, 14 + thermRatio * 18);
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

      // Luminous motion trail behind rolling sphere (radius scales with cube root of mass m)
      const rBall = clamp(0.17 + Math.cbrt(clamp(state.m || 2, 0.5, 10)) * 0.068, 0.20, 0.34);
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
          ctx.globalAlpha = frac * 0.30;
          ctx.beginPath();
          ctx.arc(pTr.x, pTr.y, rPx * (0.28 + 0.45 * frac), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // Gleaming rolling sphere with rail contact shadow & kinetic energy halo
      const normLen = Math.hypot(-yp, 1);
      const bx = x + (-yp / normLen) * rBall;
      const by = y + (1 / normLen) * rBall;
      const pContact = lab.toScreen(x, y);
      const pBall = lab.toScreen(bx, by);
      const pFloorProj = lab.toScreen(bx, 0);

      ctx.save();
      // Subtle floor drop shadow scaling inversely with height
      const hFade = clamp(1 - y / 5.2, 0.20, 0.90);
      ctx.fillStyle = isDark ? `rgba(0, 0, 0, ${(hFade * 0.34).toFixed(2)})` : `rgba(15, 23, 42, ${(hFade * 0.16).toFixed(2)})`;
      traceEllipse(pFloorProj.x, pFloorProj.y + 1, rPx * (1.2 - hFade * 0.35), 3.4);
      ctx.fill();

      // Rotated rail contact shadow (mock-canvas-safe ellipse)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      traceEllipse(pContact.x, pContact.y, rPx * 0.68, rPx * 0.24, Math.atan(-yp));
      ctx.fill();

      // Kinetic energy radial aura glow around sphere
      const auraR = rPx * (1.65 + keRatio * 0.95);
      const auraG = ctx.createRadialGradient(pBall.x, pBall.y, rPx * 0.4, pBall.x, pBall.y, auraR);
      auraG.addColorStop(0, isDark ? `rgba(52, 211, 153, ${(0.22 + keRatio * 0.34).toFixed(2)})` : `rgba(16, 185, 129, ${(0.14 + keRatio * 0.26).toFixed(2)})`);
      auraG.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = auraG;
      ctx.beginPath();
      ctx.arc(pBall.x, pBall.y, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const skateDrawn = drawSimSprite(ctx, 'skateboarder', pContact.x, pContact.y + 1, clamp(rPx * 2.4, 34, 62), {
        maxH: clamp(rPx * 3.8, 56, 98),
        anchorY: 'bottom',
        angle: Math.atan(-yp),
        flipX: state.vx < -0.15,
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 3
      });
      if (!skateDrawn) {
        lab.drawMechanicsBody(bx, by, rBall, { color: PALETTE.emerald });
      }

      // Velocity vector tangent to track
      if (vMag > 0.25) {
        const vScale = 0.24;
        lab.drawVector(bx, by, state.vx * vScale, vy * vScale, { color: PALETTE.emerald, label: 'v' });
      }

      // Upgraded integrated live energy bar chart console on the right side (E_p, E_k, E_ısı, E_top)
      const bars = [
        { lbl: 'Eₚ', val: Ep, color: '#2563eb', light: '#93c5fd', glow: 'rgba(59, 130, 246, 0.42)' },
        { lbl: 'Eₖ', val: Ek, color: '#059669', light: '#6ee7b7', glow: 'rgba(16, 185, 129, 0.42)' },
        { lbl: 'E_ısı', val: Etherm, color: '#ea580c', light: '#fdba74', glow: 'rgba(249, 115, 22, 0.42)' },
        { lbl: 'E_top', val: Etot, color: '#7c3aed', light: '#c4b5fd', glow: 'rgba(139, 92, 246, 0.42)' }
      ];

      const chartX0 = 4.80;
      const chartY0 = 0.18;
      const chartW = 3.70;
      const chartH = 4.15;
      const pC1 = lab.toScreen(chartX0, chartY0 + chartH);
      const pC2 = lab.toScreen(chartX0 + chartW, chartY0);
      const cwPx = Math.max(40, pC2.x - pC1.x);
      const chPx = Math.max(48, pC2.y - pC1.y);

      ctx.save();
      // Rounded instrument panel with elevation shadow & vertical frosted sheen
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.48)' : 'rgba(15, 23, 42, 0.18)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 5;
      const panelG = ctx.createLinearGradient(pC1.x, pC1.y, pC1.x, pC2.y);
      if (isDark) {
        panelG.addColorStop(0, 'rgba(30, 41, 59, 0.92)');
        panelG.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
      } else {
        panelG.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
        panelG.addColorStop(1, 'rgba(241, 245, 249, 0.94)');
      }
      ctx.fillStyle = panelG;
      ctx.beginPath();
      ctx.roundRect(pC1.x, pC1.y, cwPx, chPx, 12);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Clipped header accent strip & subtle diagonal reflection
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pC1.x, pC1.y, cwPx, chPx, 12);
      ctx.clip();
      const hdrG = ctx.createLinearGradient(pC1.x, pC1.y, pC2.x, pC1.y);
      hdrG.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(14, 165, 233, 0.10)');
      hdrG.addColorStop(1, isDark ? 'rgba(139, 92, 246, 0.16)' : 'rgba(139, 92, 246, 0.10)');
      ctx.fillStyle = hdrG;
      ctx.fillRect(pC1.x, pC1.y, cwPx, 24);
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.moveTo(pC1.x + cwPx * 0.1, pC1.y);
      ctx.lineTo(pC1.x + cwPx * 0.34, pC1.y);
      ctx.lineTo(pC1.x, pC1.y + chPx * 0.55);
      ctx.lineTo(pC1.x, pC1.y + chPx * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(100, 116, 139, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pC1.x, pC1.y, cwPx, chPx, 12);
      ctx.stroke();

      // Header title inside panel
      ctx.fillStyle = c.text;
      ctx.font = '700 10.6px "Outfit", "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Enerji Dağılımı (J)', pC1.x + cwPx * 0.5, pC1.y + 12.5);

      const plotTop = pC1.y + 38;
      const plotBot = pC2.y - 25;
      const maxBarH = Math.max(24, plotBot - plotTop);

      // Subtle 25%, 50%, 75% reference lines + dashed violet 100% E_top ceiling
      for (let gIdx = 0; gIdx <= 4; gIdx++) {
        const gy = plotBot - (maxBarH * gIdx) / 4;
        ctx.strokeStyle = gIdx === 4
          ? (isDark ? 'rgba(167, 139, 250, 0.45)' : 'rgba(124, 58, 237, 0.35)')
          : (isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(100, 116, 139, 0.18)');
        ctx.lineWidth = gIdx === 0 ? 1.4 : 0.9;
        if (gIdx === 4) ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(pC1.x + 10, gy);
        ctx.lineTo(pC2.x - 10, gy);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const barSlot = (cwPx - 20) / bars.length;
      bars.forEach((b, idx) => {
        const frac = clamp(b.val / Etot, 0, 1);
        const bh = frac * maxBarH;
        const rx = pC1.x + 10 + idx * barSlot + 4.5;
        const rw = Math.max(8, barSlot - 9);
        const ry = plotBot - bh;

        // Subtle recessed track groove behind each bar
        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(203, 213, 225, 0.32)';
        ctx.beginPath();
        ctx.roundRect(rx, plotTop, rw, maxBarH, 4);
        ctx.fill();

        if (bh > 1.2) {
          ctx.save();
          ctx.shadowColor = b.glow;
          ctx.shadowBlur = 7;
          const bGrad = ctx.createLinearGradient(rx, ry, rx, plotBot);
          bGrad.addColorStop(0, b.light);
          bGrad.addColorStop(0.32, b.color);
          bGrad.addColorStop(1, b.color);
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.roundRect(rx, ry, rw, bh, Math.min(4, bh * 0.45, rw * 0.45));
          ctx.fill();
          ctx.restore();

          // Left specular gleam + crisp top cap
          ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
          ctx.fillRect(rx + 1.5, ry + 1, Math.max(1.5, rw * 0.24), Math.max(0, bh - 2));
          ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
          ctx.fillRect(rx + 1.5, ry, Math.max(0, rw - 3), 2);
        }

        // Live compact Joule value above bar
        ctx.fillStyle = c.textMuted;
        ctx.font = '700 8.8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(`${Math.round(b.val)}`, rx + rw * 0.5, Math.max(plotTop - 4, ry - 4));

        // Crisp rich-math axis label below bar
        ctx.fillStyle = c.text;
        drawRichText(ctx, b.lbl, rx + rw * 0.5, pC2.y - 11, lab.width < 520 ? 8.2 : 10.4, '700', 'center');
      });
      ctx.restore();
    },
    measure(state) {
      const y = (state?.alpha ?? 0.25) * state.x * state.x;
      const yp = 2 * (state?.alpha ?? 0.25) * state.x;
      const v = Math.hypot(state.vx, yp * state.vx);
      const Ep = state.m * CONST.g * y;
      const Ek = 0.5 * state.m * v * v;
      const Etot = state.m * CONST.g * state.h0;
      const Etherm = Math.max(0, Etot - Ep - Ek);
      const lossPct = Etot > 1e-6 ? (Etherm / Etot) * 100 : 0;
      const trackExtent = Math.sqrt(state.h0 / (state?.alpha ?? 0.25)) + 0.01;
      const frictionless = state.mu === 0;

      return {
        metrics: [
          { label: 'Yükseklik', value: fmt(y, 2), unit: 'm' },
          { label: 'Sürat', value: fmt(v, 2), unit: 'm/s' },
          { label: 'Potansiyel', value: fmt(Ep, 1), unit: 'J', energyKind: 'ep', joules: Ep },
          { label: 'Kinetik', value: fmt(Ek, 1), unit: 'J', energyKind: 'ek', joules: Ek },
          { label: 'Isıl Enerji Artışı', value: fmt(Etherm, 1), unit: 'J', energyKind: 'eHeat', joules: Etherm },
          { label: 'Toplam Enerji', value: fmt(Etot, 1), unit: 'J' },
          { label: 'Sürtünme (μ)', value: fmt(state.mu, 2), unit: '' },
          { label: 'Mekanik Enerji Azalması', value: fmt(lossPct, 1), unit: '%' }
        ],
        headers: ['x (m)', 'y (m)', 'v (m/s)', 'Eₚ (J)', 'Eₖ (J)', 'Isıl enerji artışı (J)', 'μ', 'Mekanik enerji azalması (%)'],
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
          curveFn: (xx) => state.m * CONST.g * (state?.alpha ?? 0.25) * xx * xx,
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
      const ironMat = pbrMat(vp, 'castIron');
      const stMat = pbrMat(vp, 'darkSteel');
      const railMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');
      const copperMat = pbrMat(vp, 'copper');
      const rubberMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x182127, roughness: 0.9, metalness: 0.05 }));
      const addSolid = (geo, mat, x, y, z, parent = vp.simRoot, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      // Slotted cast-iron foundation girder, leveling feet & front graduated scale strip
      addSolid(vp.track(new THREE.BoxGeometry(9.05, 0.08, 1.18)), ironMat, 0, 0.04, 0);
      addSolid(vp.track(new THREE.BoxGeometry(8.56, 0.018, 0.14)), pbrMat(vp, 'ruler'), 0, 0.088, 0.46, vp.simRoot, false);
      addContactAO(vp, vp.simRoot, 0, 0.004, 0, 9.38, 1.50);
      const padGeo = vp.track(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 14));
      for (const fx of [-4.2, -1.4, 1.4, 4.2]) {
        for (const fz of [-0.52, 0.52]) addSolid(padGeo, brassMat, fx, 0.085, fz, vp.simRoot, false);
      }

      // Parabolic 3D twin-tube U-track
      const makeCurve = (alphaVal) => {
        const pts = [];
        for (let i = -40; i <= 40; i++) {
          const x = i * 0.105;
          pts.push(new THREE.Vector3(x, alphaVal * x * x + 0.08, 0));
        }
        return new THREE.CatmullRomCurve3(pts);
      };
      const railGeo = vp.track(new THREE.TubeGeometry(makeCurve((state?.alpha ?? 0.25)), 64, 0.072, 12, false));
      const rail1 = addSolid(railGeo, railMat, 0, 0, -0.22);
      const rail2 = addSolid(railGeo, railMat, 0, 0, 0.22);

      // Dynamic brass cross-ties bridging both rails across the parabola
      const tieGeo = vp.track(new THREE.CylinderGeometry(0.026, 0.026, 0.52, 10));
      const crossTies = [];
      for (let i = -6; i <= 6; i++) {
        const tx = i * 0.70;
        const tie = addSolid(tieGeo, brassMat, tx, (state?.alpha ?? 0.25) * tx * tx + 0.08, 0, vp.simRoot, false);
        tie.rotation.x = Math.PI / 2;
        crossTies.push({ mesh: tie, x: tx });
      }

      // End & intermediate telescoping support stanchions with flanges & top saddle clamps
      const colGeo = vp.track(new THREE.CylinderGeometry(0.048, 0.058, 1, 14));
      const flangeGeo = vp.track(new THREE.CylinderGeometry(0.14, 0.17, 0.06, 16));
      const saddleGeo = vp.track(new THREE.BoxGeometry(0.15, 0.09, 0.56));
      const makeSupport = (sx) => {
        addSolid(flangeGeo, ironMat, sx, 0.10, 0, vp.simRoot, false);
        const post = addSolid(colGeo, stMat, sx, 0.5, 0);
        const saddle = addSolid(saddleGeo, brassMat, sx, 0.5, 0);
        return { x: sx, post, saddle };
      };
      const stLeft = makeSupport(-4.2);
      const stRight = makeSupport(4.2);
      const midSupports = [-3.15, -2.1, -1.05, 1.05, 2.1, 3.15].map(makeSupport);

      // Cushioned end-cap bumper stops crowning both track ends
      const capL = addSolid(vp.track(new THREE.BoxGeometry(0.12, 0.24, 0.58)), rubberMat, -4.24, 1.0, 0);
      const capR = addSolid(vp.track(new THREE.BoxGeometry(0.12, 0.24, 0.58)), rubberMat, 4.24, 1.0, 0);

      // Calibrated cobalt-steel sphere with equatorial brass ring & sliding track AO
      const ball = new THREE.Group();
      const ballMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.18, metalness: 0.45, emissive: 0x1d4ed8, emissiveIntensity: 0.15 }));
      addSolid(vp.track(new THREE.SphereGeometry(0.26, 26, 20)), ballMat, 0, 0, 0, ball);
      const eqRing = addSolid(vp.track(new THREE.TorusGeometry(0.258, 0.018, 10, 32)), brassMat, 0, 0, 0, ball, false);
      eqRing.rotation.x = Math.PI / 2;
      addSolid(vp.track(new THREE.TorusGeometry(0.256, 0.012, 8, 28)), railMat, 0, 0, 0, ball, false);
      vp.simRoot.add(ball);
      const ballAO = addContactAO(vp, vp.simRoot, 0, 0.084, 0, 0.72, 0.72);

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

      // Framed right-rear energy bar console (Ep, Ek, Etherm) with graduated ticks & glass sleeves
      const bxC = 4.10;
      const bzC = -1.05;
      addSolid(vp.track(new THREE.BoxGeometry(1.64, 0.09, 0.62)), ironMat, bxC, 0.045, bzC);
      addContactAO(vp, vp.simRoot, bxC, 0.004, bzC, 1.90, 0.86);
      const boardMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x132634, roughness: 0.78 }));
      addSolid(vp.track(new THREE.BoxGeometry(1.56, 3.38, 0.055)), boardMat, bxC, 1.75, bzC - 0.24);
      for (const sx of [bxC - 0.79, bxC + 0.79]) addSolid(vp.track(new THREE.BoxGeometry(0.06, 3.44, 0.10)), stMat, sx, 1.75, bzC - 0.24);
      addSolid(vp.track(new THREE.BoxGeometry(1.66, 0.08, 0.14)), brassMat, bxC, 3.45, bzC - 0.22);
      const tickGeo = vp.track(new THREE.BoxGeometry(1.48, 0.018, 0.025));
      for (const frac of [0.25, 0.5, 0.75, 1.0]) {
        addSolid(tickGeo, brassMat, bxC, 0.09 + frac * 3.2, bzC - 0.20, vp.simRoot, false);
      }
      const sleeveMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.16, roughness: 0.1, depthWrite: false }));
      const sleeveGeo = vp.track(new THREE.BoxGeometry(0.35, 3.24, 0.35));
      const makeBar = (color, xPos) => {
        addSolid(vp.track(new THREE.BoxGeometry(0.40, 0.06, 0.40)), stMat, xPos, 0.09, bzC);
        const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
        sleeve.position.set(xPos, 1.71, bzC);
        vp.simRoot.add(sleeve);
        const mat = vp.track(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.22, roughness: 0.28 }));
        const mesh = addSolid(vp.track(new THREE.BoxGeometry(0.28, 1, 0.28)), mat, xPos, 0.59, bzC);
        return mesh;
      };
      const barEp = makeBar(0x3b82f6, 3.65);
      const barEk = makeBar(0x10b981, 4.10);
      const barEth = makeBar(0xf97316, 4.55);

      // Rear-left digital energy balance display on stanchion mast
      const dx = -2.55;
      addSolid(vp.track(new THREE.CylinderGeometry(0.18, 0.22, 0.07, 18)), ironMat, dx, 0.035, -1.04);
      addContactAO(vp, vp.simRoot, dx, 0.004, -1.04, 0.54, 0.54);
      addSolid(vp.track(new THREE.CylinderGeometry(0.04, 0.05, 3.06, 14)), railMat, dx, 1.56, -1.04);
      addSolid(vp.track(new THREE.CylinderGeometry(0.075, 0.08, 0.07, 14)), copperMat, dx, 1.80, -1.04);
      const readout = addInstrumentDisplay(vp, vp.simRoot, [dx, 3.38, -0.96], 2.74, 0.62);

      const arrowV = vp.makeArrow3D(0x10b981, 0.032);
      const _simPtLight = new THREE.PointLight(0xfb923c, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { rail1, rail2, stL: stLeft.post, stR: stRight.post, supports: [stLeft, stRight, ...midSupports], crossTies, capL, capR, ball, ballAO, h0Plane, barEp, barEk, barEth, readout, arrowV, baseAlpha: (state?.alpha ?? 0.25) };
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.ball) return;
      if (ctx3D.h0Plane) ctx3D.h0Plane.position.y = state.h0 + 0.08;
      const alphaRatio = clamp((state?.alpha ?? 0.25) / Math.max(0.05, ctx3D.baseAlpha || 0.25), 0.35, 2.2);
      const railY = (x) => (ctx3D.baseAlpha * x * x + 0.08) * alphaRatio;
      if (ctx3D.rail1 && ctx3D.rail2) {
        ctx3D.rail1.scale.y = alphaRatio;
        ctx3D.rail2.scale.y = alphaRatio;
      }
      if (ctx3D.crossTies) {
        for (const t of ctx3D.crossTies) t.mesh.position.y = railY(t.x);
      }
      if (ctx3D.supports) {
        for (const s of ctx3D.supports) {
          const sy = Math.max(0.12, railY(s.x));
          const colH = Math.max(0.04, sy - 0.08);
          s.post.scale.y = colH;
          s.post.position.set(s.x, 0.08 + colH * 0.5, 0);
          s.saddle.position.set(s.x, sy - 0.04, 0);
        }
      } else if (ctx3D.stL && ctx3D.stR) {
        const endY = Math.max(0.2, (state?.alpha ?? 0.25) * 4.2 * 4.2 + 0.08);
        ctx3D.stL.scale.y = endY;
        ctx3D.stL.position.set(-4.2, endY * 0.5, 0);
        ctx3D.stR.scale.y = endY;
        ctx3D.stR.position.set(4.2, endY * 0.5, 0);
      }
      if (ctx3D.capL && ctx3D.capR) {
        const ey = railY(4.2) + 0.06;
        ctx3D.capL.position.y = ey;
        ctx3D.capR.position.y = ey;
      }
      const y = (state?.alpha ?? 0.25) * state.x * state.x + 0.08;
      const yp = 2 * (state?.alpha ?? 0.25) * state.x;
      const v = Math.hypot(state.vx, yp * state.vx);
      const Ep = state.m * CONST.g * ((state?.alpha ?? 0.25) * state.x * state.x);
      const Ek = 0.5 * state.m * v * v;
      const Etot = Math.max(1, state.m * CONST.g * state.h0);
      const Etherm = Math.max(0, Etot - Ep - Ek);

      const scaleM = 0.78 + state.m * 0.04;
      ctx3D.ball.scale.setScalar(scaleM);
      ctx3D.ball.position.set(state.x, y + 0.26 * scaleM, 0);
      if (ctx3D.ballAO) ctx3D.ballAO.position.x = state.x;

      const vScale = 0.2;
      ctx3D.arrowV.set([state.x, y + 0.26 * scaleM, 0], [state.vx * vScale, yp * state.vx * vScale, 0]);

      const maxH = 3.2;
      const setBar = (bar, ratio) => {
        const h = Math.max(0.04, clamp(ratio, 0, 1.05) * maxH);
        bar.scale.y = h;
        bar.position.y = 0.09 + h / 2;
      };
      setBar(ctx3D.barEp, Ep / Etot);
      setBar(ctx3D.barEk, Ek / Etot);
      setBar(ctx3D.barEth, Etherm / Etot);
      ctx3D.readout?.paint(`${Ep.toFixed(1)}|${Ek.toFixed(1)}|${Etherm.toFixed(1)}`, g => {
        g.textAlign = 'left';
        g.font = '650 28px system-ui';
        g.fillStyle = '#93c5fd';
        g.fillText(`Eₚ ${fmt(Ep, 1)} J`, 18, 52);
        g.fillStyle = '#6ee7b7';
        g.fillText(`Eₖ ${fmt(Ek, 1)} J`, 186, 52);
        g.fillStyle = '#fdba74';
        g.fillText(`Eᵢ ${fmt(Etherm, 1)} J`, 352, 52);
        g.font = '500 26px system-ui';
        g.fillStyle = '#cbd5e1';
        g.fillText(`Toplam  E = ${fmt(Etot, 1)} J   ·   v = ${fmt(v, 2)} m/s`, 18, 102, 476);
      });
    },
    render3D(vp, state) {
      if (!vp._ctx3D) vp._ctx3D = this.setup3D(vp, state);
      this.update3D(vp, vp._ctx3D, state);
    }
  }
];
