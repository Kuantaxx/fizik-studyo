/**
 * TYMM Fizik Laboratuvarı — 11. Sınıf Ek Zenginleştirme / Derinleşme Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Zenginleştirme):
 *  - FİZ.11.1.3-zengin  : ★ Hareketli Referanstan ve Yüksekten Açılı Atış
 *  - FİZ.11.1.9-zengin  : ★ Yarış Arabası Aerodinamiği: Downforce ve Viraj Hızı
 *  - FİZ.11.2.11-zengin : ★ Metal Dedektörü: Girdap Akımı ve Cevher Tespiti
 */
import { CONST, clamp, fmt } from '../../core/math.js';
import { drawRichCtxText } from '../../core/canvas2d.js';
import {
  DEG,
  drawArrowPx,
  drawAtmosphere,
  drawBrassPin,
  drawCard,
  drawContactShadow,
  drawDigitalMeter,
  drawDimBracket,
  drawMetalRect,
  drawPill,
  drawShadedSphere,
  rgbaFromHex,
  rrect,
  sampleBounds,
  toneColor
} from '../enrichment_helpers.js';

const G = CONST.g;
const FONT_UI = '"Outfit", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

function richText(ctx, text, x, y, font, color, align = 'center', baseline = 'middle', maxW = Infinity) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  drawRichCtxText(ctx, String(text), x, y, maxW);
  ctx.restore();
}

function drawCornerRivets(ctx, f, inset = 8) {
  drawBrassPin(ctx, f.x + inset, f.y + inset, 2.6, 'steel');
  drawBrassPin(ctx, f.x + f.w - inset, f.y + inset, 2.6, 'steel');
  drawBrassPin(ctx, f.x + inset, f.y + f.h - inset, 2.6, 'steel');
  drawBrassPin(ctx, f.x + f.w - inset, f.y + f.h - inset, 2.6, 'steel');
}

function beginLabFrame(lab, opts = {}) {
  lab.setView(0, 0, 15.2, '', 8.6);
  const f = lab.drawScienceFrame(-7.26, 3.94, 7.26, -3.76, { radius: 14, ...opts });
  const ctx = lab.ctx;
  ctx.save();
  rrect(ctx, f.x, f.y, f.w, f.h, 14);
  ctx.clip();
  return f;
}

/* ---------- 1. Elevated projectile from a moving cart ---------- */
function solveMovingProjectile(h0, vRel, angleDeg, vCart) {
  const rawCos = Math.cos(angleDeg * DEG);
  const vxRel = Math.abs(rawCos) < 1e-10 ? 0 : vRel * rawCos;
  const vy0 = vRel * Math.sin(angleDeg * DEG);
  const vxRaw = vCart + vxRel;
  const vxGround = Math.abs(vxRaw) < 1e-10 ? 0 : vxRaw;
  const tFlight = (vy0 + Math.sqrt(vy0 * vy0 + 2 * G * h0)) / G;
  const xGround = vxGround * tFlight;
  const xRel = vxRel * tFlight;
  const hMax = h0 + (vy0 * vy0) / (2 * G);
  const vyImpact = vy0 - G * tFlight;
  const vImpact = Math.hypot(vxGround, vyImpact);
  return { vxRel, vxGround, vy0, tFlight, xGround, xRel, hMax, vImpact };
}

/* ---------- 2. Race car aerodynamics (Downforce + Cornering) ---------- */
function solveRaceCar(radiusM, mu, clA, massKg) {
  const rho = 1.225;
  const denom = massKg / radiusM - 0.5 * mu * rho * clA;
  const vMax = Math.sqrt((mu * massKg * G) / Math.max(denom, 0.5));
  const vNoAero = Math.sqrt(mu * G * radiusM);
  const downforceN = 0.5 * rho * clA * vMax * vMax;
  const normalN = massKg * G + downforceN;
  const latG = (vMax * vMax) / (radiusM * G);
  return {
    vMax,
    vMaxKmh: vMax * 3.6,
    vNoAero,
    vNoAeroKmh: vNoAero * 3.6,
    downforceN,
    normalN,
    latG,
    gainKmh: (vMax - vNoAero) * 3.6
  };
}

/* ---------- 3. Metal detector quasi-static dipole-dipole eddy-current induction ---------- */
const COIL_RADIUS_M = 0.11;
function solveMetalDetector(scanCm, depthCm, freqKHz, condIdx) {
  const rM = Math.hypot(scanCm / 100, depthCm / 100);
  // Regularized quasi-static dipole-dipole coupling: (a² / (r² + a²))³ -> r⁻⁶ far-field decay (tx r⁻³ × rx r⁻³)
  const ratio = rM / COIL_RADIUS_M;
  const coupling = 1 / Math.pow(1 + ratio * ratio, 3);
  const signalMv = clamp(280 * (condIdx / 10) * (freqKHz / 12) * coupling, 0, 260);
  // Inductive RL eddy-current phase shift φ = atan(ωL / R)
  const phaseDeg = Math.atan(0.22 * freqKHz * condIdx) / DEG;
  const targetName = condIdx < 2.5
    ? 'Mineral / Demir Oksit'
    : condIdx < 5.5
      ? 'Demir / Çelik'
      : condIdx < 8.0
        ? 'Alüminyum / Pirinç'
        : 'Bakır / Gümüş Cevheri';
  return { rCm: rM * 100, coupling, signalMv, phaseDeg, targetName };
}

export const GRADE11_ENRICHMENT_EXTRA_SIMS = [
  /* =========================================================================
     FİZ.11.1.3-zengin : ★ Hareketli Referanstan ve Yüksekten Açılı Atış
     ========================================================================= */
  {
    code: 'FİZ.11.1.3-zengin',
    outcomeCode: 'FİZ.11.1.3',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: '★ TYMM 11.1 Kuvvet ve Hareket — Zenginleştirme (Fen Lisesi): Yüksekten ve hareketli referanstan açılı atış',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Hareketli Referanstan ve Yüksekten Açılı Atış',
    formula: 'v_x = v_araç + v₀cosα ,  t = (v₀y + √(v₀y² + 2gh₀))/g',
    skill: 'FBAB12 • İki Boyutlu Hareketi Göreli Referans Çerçevelerinde Çözümleme',
    outcome: 'Belirli bir yükseklikte sabit hızla ilerleyen araçtan eğik atılan cismin yere ve araca göre yörüngesini, uçuş süresini ve menzilini hesaplar.',
    context: 'Hareketli bir araçtan dikey yukarı (α = 90°) atılan top, hava direnci yoksa araçla aynı yatay hızı paylaştığından her an aracın tam üstünde kalır ve tekrar araca düşer; yerdeki gözlemci ise bir parabol görür.',
    guide: [
      'Aracın yatay hızı (v_araç) cismin uçuş süresini (t) ve tepe yüksekliğini (H_max) değiştirmez; yalnızca yere göre yatay hızı ve menzili değiştirir.',
      'α = 90° seçildiğinde v₀cos90° = 0 olur; yeşil düşey araç referans ekseni hareket boyunca topun tam merkezinden geçer (Galilei göreliliği).',
      'v_araç negatif seçilip v₀cosα değerini tam iptal ettiğinde top yerdeki gözlemciye göre doğrudan düşey hareket yapar.'
    ],
    steps: [
      '“Dikey Yukarı (α=90° · Galilei)” ön ayarını seçin ve topun hareketli aracın tam düşey ekseninde yükselip tekrar namluya düştüğünü izleyin.',
      '“Düşey İptal” ön ayarını seçip geriye doğru fırlatılan topun yerdeki gözlemciye göre nasıl dümdüz düştüğünü gözlemleyin.',
      'Atış yüksekliğini h₀ = 0 m’den 36 m’ye çıkarın; grafikte yere göre maksimum menzil açısının 45°’nin altına kaydığını görün.'
    ],
    misconception: 'Hareketli araçtan dikey yukarı atılan cismin aracın gerisine düşeceğini veya uçuş süresinin aracın hızına bağlı olarak uzadığını sanmak.',
    boundary: 'Hava direnci ihmal edilir; yer çekimi ivmesi g = 9,81 m/s² sabit alınır.',
    legend: [
      { color: '#f59e0b', label: 'Yere göre yörünge (X_yer)' },
      { color: '#38bdf8', label: 'Durgun araç referansı (v_araç = 0)' },
      { color: '#22c55e', label: 'Hareketli araç düşey ekseni' }
    ],
    controls: [
      { id: 'h0', label: 'Platform yüksekliği (h₀)', min: 0, max: 40, step: 2, default: 16, unit: 'm' },
      { id: 'vRel', label: 'Araca göre hız (v₀)', min: 8, max: 32, step: 1, default: 18, unit: 'm/s' },
      { id: 'angle', label: 'Atış açısı (α)', min: 0, max: 90, step: 5, default: 40, unit: '°' },
      { id: 'vCart', label: 'Araç yatay hızı (v_araç)', min: -12, max: 18, step: 1, default: 8, unit: 'm/s' }
    ],
    presets: [
      { label: 'İleri Hareketli Platform', values: { h0: 16, vRel: 18, angle: 40, vCart: 8 } },
      { label: 'Dikey Yukarı (α=90° · Galilei)', values: { h0: 0, vRel: 20, angle: 90, vCart: 10 } },
      { label: 'Yer Düzeyi (h₀=0)', values: { h0: 0, vRel: 20, angle: 45, vCart: 0 } },
      { label: 'Düşey İptal (v_x=0)', values: { h0: 20, vRel: 24, angle: 60, vCart: -12 } },
      { label: 'Yüksek Uçurumdan Yatay', values: { h0: 36, vRel: 16, angle: 0, vCart: 10 } }
    ],
    probe: {
      question: 'Sabit 10 m/s hızla doğuya giden platformdan, araca göre yatay 12 m/s hızla doğuya atılan cisim 3 s’de yere düşüyorsa yere göre yatay menzili kaç metredir?',
      options: ['6 m', '30 m', '36 m', '66 m'],
      correct: 3,
      explanation: 'Yere göre yatay hız v_x = v_araç + v_0x = 10 + 12 = 22 m/s’dir. Menzil X_yer = 22 × 3 = 66 m olur.'
    },
    init(st) {
      st.h0 = st.h0 ?? 16;
      st.vRel = st.vRel ?? 18;
      st.angle = st.angle ?? 40;
      st.vCart = st.vCart ?? 8;
      st.t = 0;
    },
    onControlChange(st) {
      st.t = 0;
    },
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const h0 = clamp(st.h0 ?? 16, 0, 40);
      const vRel = clamp(st.vRel ?? 18, 8, 32);
      const angle = clamp(st.angle ?? 40, 0, 90);
      const vCart = clamp(st.vCart ?? 8, -12, 18);
      const r = solveMovingProjectile(h0, vRel, angle, vCart);
      const curveFn = (a) => solveMovingProjectile(h0, vRel, a, vCart).xGround;
      const secondaryFn = (a) => solveMovingProjectile(h0, vRel, a, vCart).xRel;
      const b1 = sampleBounds(curveFn, 0, 90, [0, r.xGround]);
      const b2 = sampleBounds(secondaryFn, 0, 90, [0, r.xRel]);
      const isGalileo = angle === 90 && h0 === 0;
      return {
        metrics: [
          { label: 'Yere Göre Menzil', value: fmt(r.xGround, 1), unit: 'm' },
          { label: 'Araca Göre Menzil', value: fmt(r.xRel, 1), unit: 'm' },
          { label: 'Uçuş Süresi', value: fmt(r.tFlight, 2), unit: 's' },
          { label: 'Tepe Yüksekliği', value: fmt(r.hMax, 1), unit: 'm' }
        ],
        headers: ['v_x yer (m/s)', 'v_0y (m/s)', 't_uçuş (s)', 'H_max (m)', 'X_araç (m)', 'X_yer (m)'],
        row: [fmt(r.vxGround, 1), fmt(r.vy0, 1), fmt(r.tFlight, 2), fmt(r.hMax, 1), fmt(r.xRel, 1), fmt(r.xGround, 1)],
        note: isGalileo
          ? `Galilei göreliliği: top tüm uçuş (${fmt(r.tFlight, 2)} s) boyunca aracın tam düşey üstünde kalır ve X_yer = ${fmt(r.xGround, 1)} m’de tekrar araca düşer (X_araç = 0 m).`
          : `Çarpma sürati ${fmt(r.vImpact, 1)} m/s. Araç hızı değiştirilse de uçuş süresi (${fmt(r.tFlight, 2)} s) değişmez.`,
        plot: {
          title: 'Atış Açısına Göre Menzil (Yere ve Araca Göre)',
          xLabel: 'Atış açısı α (°)',
          yLabel: 'Menzil X (m)',
          xMin: 0,
          xMax: 90,
          yMin: Math.min(0, b1.yMin, b2.yMin),
          yMax: Math.max(b1.yMax, b2.yMax, 20),
          curveFn,
          secondaryFn,
          seriesLabel: 'Yere göre X_yer',
          secondaryLabel: 'Araca göre X_araç',
          point: { x: angle, y: curveFn(angle), label: `${fmt(r.xGround, 1)} m` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const h0 = clamp(st.h0 ?? 16, 0, 40);
      const vRel = clamp(st.vRel ?? 18, 8, 32);
      const angle = clamp(st.angle ?? 40, 0, 90);
      const vCart = clamp(st.vCart ?? 8, -12, 18);
      const r = solveMovingProjectile(h0, vRel, angle, vCart);

      const f = beginLabFrame(lab, { accent: '#f59e0b' });
      const groundY = f.y + f.h * 0.81;
      drawAtmosphere(ctx, f.x, f.y, f.w, groundY - f.y, dark ? '#081326' : '#bae6fd', dark ? '#12243f' : '#e4f2fe', dark ? '#1d2d44' : '#f8fafc');
      drawAtmosphere(ctx, f.x, groundY, f.w, f.y + f.h - groundY, dark ? '#334155' : '#94a3b8', dark ? '#1e293b' : '#64748b', dark ? '#0f172a' : '#475569');

      // Subtle atmospheric altitude grid lines
      const cartEndX = vCart * r.tFlight;
      const minWorldX = Math.min(-18, r.xGround - 14, cartEndX - 14);
      const maxWorldX = Math.max(58, r.xGround + 16, r.xRel + 16, cartEndX + 16);
      const maxWorldY = Math.max(26, r.hMax * 1.24);
      const padX = 44;
      const sx = (wx) => f.x + padX + ((wx - minWorldX) / (maxWorldX - minWorldX)) * (f.w - padX * 2);
      const sy = (wy) => groundY - (wy / maxWorldY) * (groundY - f.y - 46);

      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.10)' : 'rgba(51,65,85,0.09)';
      ctx.lineWidth = 0.8;
      const yStep = maxWorldY > 55 ? 20 : 10;
      for (let wy = yStep; wy < maxWorldY; wy += yStep) {
        const py = sy(wy);
        ctx.beginPath();
        ctx.moveTo(f.x + 12, py);
        ctx.lineTo(f.x + f.w - 12, py);
        ctx.stroke();
        richText(ctx, `${wy}m`, f.x + 15, py - 5, `600 7.6px ${FONT_MONO}`, dark ? '#64748b' : '#475569', 'left');
      }

      // Ground metric ruler ticks
      const spanW = maxWorldX - minWorldX;
      const xStep = spanW > 180 ? 40 : spanW > 95 ? 20 : 10;
      const firstTick = Math.ceil(minWorldX / xStep) * xStep;
      for (let wx = firstTick; wx <= maxWorldX; wx += xStep) {
        const px = sx(wx);
        if (px < f.x + 18 || px > f.x + f.w - 18) continue;
        ctx.strokeStyle = 'rgba(241,245,249,0.5)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(px, groundY);
        ctx.lineTo(px, groundY + 6);
        ctx.stroke();
        richText(ctx, `${wx}`, px, groundY + 14, `600 8px ${FONT_MONO}`, dark ? '#cbd5e1' : '#f8fafc');
      }

      // Elevated steel truss viaduct bridge when h₀ > 0
      const railY = sy(h0);
      if (h0 > 0) {
        const deckTop = railY + 9;
        const trussH = Math.min(18, Math.max(8, (groundY - deckTop) * 0.28));
        ctx.fillStyle = dark ? '#334155' : '#64748b';
        ctx.fillRect(f.x, deckTop, f.w, 4);
        ctx.fillRect(f.x, deckTop + trussH, f.w, 3);
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.55)' : 'rgba(51,65,85,0.55)';
        ctx.lineWidth = 1.15;
        for (let gx = f.x; gx < f.x + f.w; gx += 22) {
          ctx.beginPath();
          ctx.moveTo(gx, deckTop + 3);
          ctx.lineTo(gx + 11, deckTop + trussH);
          ctx.lineTo(gx + 22, deckTop + 3);
          ctx.stroke();
        }
        // Concrete viaduct pillars
        for (const frac of [0.16, 0.50, 0.84]) {
          const px = f.x + f.w * frac;
          drawMetalRect(ctx, px - 6, deckTop + trussH + 2, 12, Math.max(4, groundY - deckTop - trussH - 2), { tone: dark ? 'dark' : 'light', radius: 1, sheen: false });
        }
        drawDimBracket(ctx, clamp(sx(0) - 26, f.x + 28, f.x + f.w - 40), railY, clamp(sx(0) - 26, f.x + 28, f.x + f.w - 40), groundY, `h₀=${fmt(h0, 0)}m`, toneColor('#38bdf8', dark), dark);
      } else {
        // Flush track rails on ground
        ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(f.x, groundY);
        ctx.lineTo(f.x + f.w, groundY);
        ctx.stroke();
      }

      // Stationary-cart (v_araç = 0) reference parabola (dashed cyan)
      if (Math.abs(vCart) > 0.2) {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.65);
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const tv = (r.tFlight * i) / 40;
          const px = sx(r.vxRel * tv);
          const py = sy(Math.max(0, h0 + r.vy0 * tv - 0.5 * G * tv * tv));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Ground-frame true trajectory (solid amber)
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.9;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const tv = (r.tFlight * i) / 48;
        const px = sx(r.vxGround * tv);
        const py = sy(Math.max(0, h0 + r.vy0 * tv - 0.5 * G * tv * tv));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Animated motion state
      const cycle = r.tFlight + 0.85;
      const curT = Math.min((st.t || 0) % cycle, r.tFlight);
      const cartWorldX = vCart * curT;
      const cartX = sx(cartWorldX);
      const ballWorldX = r.vxGround * curT;
      const ballWorldY = Math.max(0, h0 + r.vy0 * curT - 0.5 * G * curT * curT);
      const bx = sx(ballWorldX);
      const by = sy(ballWorldY);
      const vyCur = r.vy0 - G * curT;

      // Live moving-cart vertical reference axis (proves Galilei alignment when α = 90°!)
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = rgbaFromHex('#22c55e', 0.78);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cartX, f.y + 30);
      ctx.lineTo(cartX, groundY);
      ctx.stroke();
      ctx.restore();

      // Live Galilean horizontal separation bracket Δx_göreli = v₀cosα · t between cart mast and ball
      if (Math.abs(bx - cartX) > 26 && curT > 0.12) {
        const relDist = r.vxRel * curT;
        ctx.save();
        ctx.setLineDash([2, 2]);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cartX, by);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.restore();
        richText(ctx, `Δx_göreli=${fmt(relDist, 0)}m`, (cartX + bx) * 0.5, by - 10, `700 7.6px ${FONT_MONO}`, toneColor('#38bdf8', dark));
      }

      // Machined rail cart with tilted launcher barrel & rotating spoked wheels
      const wheelY = h0 > 0 ? railY + 7 : groundY - 4.5;
      const deckY = wheelY - 12;
      drawContactShadow(ctx, cartX, wheelY + 4.5, 22, 2.8, 0.28);
      // Angled cannon barrel
      ctx.save();
      ctx.translate(cartX, deckY + 2);
      ctx.rotate(-angle * DEG);
      drawMetalRect(ctx, -3, -4, 21, 8, { tone: 'steel', radius: 2 });
      ctx.restore();
      drawMetalRect(ctx, cartX - 21, deckY, 42, 11, { tone: 'anodized', radius: 3.5 });
      const wRot = cartWorldX * 0.55;
      for (const wx of [cartX - 13, cartX + 13]) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(wx, wheelY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(wx - Math.cos(wRot) * 3.5, wheelY - Math.sin(wRot) * 3.5);
        ctx.lineTo(wx + Math.cos(wRot) * 3.5, wheelY + Math.sin(wRot) * 3.5);
        ctx.stroke();
      }
      if (Math.abs(vCart) > 0.2) {
        drawArrowPx(ctx, cartX, deckY - 10, cartX + clamp(vCart * 2.1, -38, 38), deckY - 10, '#38bdf8', 2.2, 5.8);
      }

      // Velocity component triangle (v_x, v_y, resultant v⃗) on flying projectile
      const vxPx = clamp(r.vxGround * 1.25, -42, 42);
      const vyPx = clamp(-vyCur * 1.25, -42, 42);
      if (Math.abs(vxPx) > 3) drawArrowPx(ctx, bx, by, bx + vxPx, by, '#f59e0b', 1.8, 5);
      if (Math.abs(vyPx) > 3) drawArrowPx(ctx, bx, by, bx, by + vyPx, '#22c55e', 1.8, 5);
      if (Math.hypot(vxPx, vyPx) > 6) {
        drawArrowPx(ctx, bx, by, bx + vxPx, by + vyPx, dark ? '#f8fafc' : '#0f172a', 2.1, 5.5);
      }
      drawShadedSphere(ctx, bx, by, 7.2, '#f59e0b');

      // Impact & launch pins
      drawBrassPin(ctx, sx(0), groundY, 3.8, 'cyan');
      drawBrassPin(ctx, sx(r.xGround), groundY, 4.6, 'red');

      // Top status badge for Galileo case or angle readout
      if (angle === 90) {
        drawPill(ctx, f.x + f.w * 0.5, f.y + 19, h0 === 0 ? 'Galilei Göreliliği: Top araca geri düşer (X_araç = 0 m)' : 'α = 90°: Top her an aracın tam düşey üstünde kalır', '#22c55e', dark, { fontSize: 9.3, height: 21, dot: true });
      } else {
        drawPill(ctx, f.x + f.w * 0.5, f.y + 19, `v_x = ${fmt(vCart, 0)} + ${fmt(r.vxRel, 1)} = ${fmt(r.vxGround, 1)} m/s · H_max = ${fmt(r.hMax, 1)} m`, '#f59e0b', dark, { fontSize: 9.2, height: 21, mono: true });
      }

      // Clean non-overlapping footer pills
      const compact = f.w < 540;
      const footY = groundY + (f.y + f.h - groundY) * 0.68;
      drawPill(ctx, f.x + f.w * 0.25, footY, `X_yer = ${fmt(r.xGround, 1)} m`, '#f59e0b', true, { fontSize: compact ? 8.6 : 9.8, height: 20, mono: true });
      drawPill(ctx, f.x + f.w * 0.53, footY, `X_araç = ${fmt(r.xRel, 1)} m`, '#38bdf8', true, { fontSize: compact ? 8.6 : 9.8, height: 20, mono: true });
      drawPill(ctx, f.x + f.w * 0.80, footY, `t = ${fmt(r.tFlight, 2)} s`, '#22c55e', true, { fontSize: compact ? 8.6 : 9.8, height: 20, mono: true });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.11.1.9-zengin : ★ Yarış Arabası Aerodinamiği (Downforce + Viraj)
     ========================================================================= */
  {
    code: 'FİZ.11.1.9-zengin',
    outcomeCode: 'FİZ.11.1.9',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: '★ TYMM 11.1 Kuvvet ve Hareket — Zenginleştirme (Fen Lisesi): Newton, Bernoulli, sürtünme ve çembersel hareket yarış arabası',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Yarış Arabası Aerodinamiği: Downforce ve Viraj Hızı',
    formula: 'F_d = ½ρ(C_L A)v² ,  μ_s(mg + F_d) = mv²/r',
    skill: 'FBAB12 • Bernoulli Bastırma Kuvvetini Çembersel Hareketle Birleştirme',
    outcome: 'Yarış araçlarındaki ters kanatların (downforce) normal kuvveti ve maksimum güvenli viraj süratini nasıl artırdığını analiz eder.',
    context: 'Uçak kanadının tersine yerleştirilen arka ve ön kanatlar, havayı alttan hızlandırarak Bernoulli ilkesiyle aracı asfalta bastırır ve havayı yukarı saptırır (etki–tepki).',
    guide: [
      'Ağırlık eklemek sürtünmeyi artırsa da gereken merkezcil kuvveti (mv²/r) aynı oranda büyüttüğü için kanatsız viraj hızı v = √(μgr) kütleden bağımsızdır.',
      'Aerodinamik bastırma kuvveti (F_d) kütleyi artırmadan yalnızca normal kuvveti N = mg + F_d büyütür; bu sayede çok yüksek yanal ivmelere (2–3 g) ulaşılır.',
      'Bastırma kuvveti hızın karesiyle (v²) arttığından özellikle hızlı ve geniş virajlarda fark belirginleşir.'
    ],
    steps: [
      'Bastırma parametresini C_L·A = 0 m² yapıp kanatsız araçta kütleyi değiştirerek viraj hızının değişmediğini doğrulayın.',
      'C_L·A değerini 2,5 m²’ye çıkarıp arka ters kanadın havayı yukarı saptırmasını ve downforce (kN) artışını gözlemleyin.',
      'Lastik sürtünmesini ıslak pist (μ = 0,45) değerine çekerek aerodinamik + lastik etkileşimini inceleyin.'
    ],
    misconception: 'Aracı yola daha iyi bastırmak için içine ağır kurşun blok koymanın ters kanatla aynı viraj hızını sağlayacağını düşünmek.',
    boundary: 'Yatay (eğimsiz) kuru/ıslak pistte ρ = 1,225 kg/m³ ve payda (m/r − ½μρC_LA) > 0 bölgesindeki kararlı dönüş modellenir.',
    legend: [
      { color: '#38bdf8', label: 'Aerodinamik bastırma (F_d)' },
      { color: '#22c55e', label: 'Zemin tepkisi (N)' },
      { color: '#ef4444', label: 'Merkezcil sürtünme (F_s)' }
    ],
    controls: [
      { id: 'clA', label: 'Ters kanat (C_L·A)', min: 0, max: 3.0, step: 0.25, default: 2.25, unit: 'm²' },
      { id: 'radius', label: 'Viraj yarıçapı (r)', min: 25, max: 100, step: 5, default: 65, unit: 'm' },
      { id: 'mu', label: 'Sürtünme katsayısı (μ_s)', min: 0.4, max: 1.3, step: 0.05, default: 1.0, unit: '' },
      { id: 'mass', label: 'Araç kütlesi (m)', min: 700, max: 1400, step: 50, default: 800, unit: 'kg' }
    ],
    presets: [
      { label: 'Binek Otomobil (Kanatsız)', values: { clA: 0, radius: 65, mu: 0.85, mass: 1300 } },
      { label: 'GT Yarış Aracı', values: { clA: 1.5, radius: 65, mu: 1.05, mass: 1100 } },
      { label: 'Formula Paketi (Yüksek DF)', values: { clA: 3.0, radius: 85, mu: 1.25, mass: 800 } },
      { label: 'Islak Pist (μ=0,45)', values: { clA: 2.25, radius: 65, mu: 0.45, mass: 800 } }
    ],
    probe: {
      question: 'Ters kanat (downforce) kullanan bir yarış arabası, kütlesini artırarak aynı normal kuvvete ulaşan kanatsız bir araca göre virajı neden daha hızlı döner?',
      options: ['Çekim ivmesi küçüldüğü için', 'Atalet kütlesi artmadan sürtünme arttığı için', 'Yarıçap büyüdüğü için', 'Hava direnci sıfırlandığı için'],
      correct: 1,
      explanation: 'Downforce normal kuvveti ve sürtünmeyi artırırken mv²/r terimindeki kütleyi (ataleti) büyütmez; dolayısıyla güvenli viraj sürati yükselir.'
    },
    init(st) {
      st.clA = st.clA ?? 2.25;
      st.radius = st.radius ?? 65;
      st.mu = st.mu ?? 1.0;
      st.mass = st.mass ?? 800;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const clA = clamp(st.clA ?? 2.25, 0, 3.0);
      const radius = clamp(st.radius ?? 65, 25, 100);
      const mu = clamp(st.mu ?? 1.0, 0.4, 1.3);
      const mass = clamp(st.mass ?? 800, 700, 1400);
      const r = solveRaceCar(radius, mu, clA, mass);
      const curveFn = (c) => solveRaceCar(radius, mu, c, mass).vMaxKmh;
      const secondaryFn = () => r.vNoAeroKmh;
      const b = sampleBounds(curveFn, 0, 3.0, [0, r.vNoAeroKmh, r.vMaxKmh]);
      return {
        metrics: [
          { label: 'Maks. Viraj Hızı', value: fmt(r.vMaxKmh, 1), unit: 'km/h' },
          { label: 'Aero Kazancı', value: `+${fmt(r.gainKmh, 1)}`, unit: 'km/h' },
          { label: 'Bastırma (F_d)', value: fmt(r.downforceN / 1000, 2), unit: 'kN' },
          { label: 'Yanal İvme', value: fmt(r.latG, 2), unit: 'g' }
        ],
        headers: ['C_L·A (m²)', 'Kanatsız (km/h)', 'Kanatlı (km/h)', 'F_d (kN)', 'N (kN)', 'Yanal (g)'],
        row: [fmt(clA, 2), fmt(r.vNoAeroKmh, 1), fmt(r.vMaxKmh, 1), fmt(r.downforceN / 1000, 2), fmt(r.normalN / 1000, 2), fmt(r.latG, 2)],
        note: `Araç ağırlığı mg = ${fmt((mass * G) / 1000, 2)} kN iken maksimum hızda aerodinamik bastırma buna %${fmt((r.downforceN / (mass * G)) * 100, 0)} ek yük bindirir.`,
        plot: {
          title: 'Bastırma Katsayısına (C_L·A) Göre Viraj Hızı',
          xLabel: 'Ters kanat C_L·A (m²)',
          yLabel: 'Güvenli hız (km/h)',
          xMin: 0,
          xMax: 3.0,
          yMin: 0,
          yMax: Math.max(b.yMax, 60),
          curveFn,
          secondaryFn,
          seriesLabel: 'Aerodinamikli v_max',
          secondaryLabel: 'Kanatsız √(μgr)',
          point: { x: clA, y: curveFn(clA), label: `${fmt(r.vMaxKmh, 0)} km/h` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const clA = clamp(st.clA ?? 2.25, 0, 3.0);
      const radius = clamp(st.radius ?? 65, 25, 100);
      const mu = clamp(st.mu ?? 1.0, 0.4, 1.3);
      const mass = clamp(st.mass ?? 800, 700, 1400);
      const r = solveRaceCar(radius, mu, clA, mass);
      const t = st.t || 0;
      const isWet = mu < 0.65;

      const f = beginLabFrame(lab, { accent: '#ef4444' });
      drawAtmosphere(ctx, f.x, f.y, f.w, f.h, dark ? '#080e1b' : '#eef3f8', dark ? '#101b2e' : '#e2ebf4', dark ? '#0a111f' : '#d5e2f0');

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.018, 8, 14);
      const leftW = (f.w - pad * 3) * 0.56;
      const rightW = f.w - pad * 3 - leftW;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;
      const mH = compact ? 42 : 48;

      // ---------- LEFT: Wind-tunnel side-view FBD & Bernoulli airflow ----------
      drawCard(ctx, f.x + pad, topY, leftW, hBox, dark, {
        radius: 12,
        title: `YANDAN SERBEST CİSİM VE BERNOULLİ AKIŞI (${isWet ? 'ISLAK' : 'KURU'} PİST)`,
        accent: '#ef4444'
      });

      const roadY = topY + hBox * 0.64;
      const roadL = f.x + pad + 12;
      const roadW = leftW - 24;
      const carCx = f.x + pad + leftW * 0.50;
      const carLen = clamp(leftW * 0.54, 128, 224);

      // Asphalt surface reflecting dry vs wet grip μ
      const roadGrad = ctx.createLinearGradient(0, roadY, 0, roadY + 14);
      if (isWet) {
        roadGrad.addColorStop(0, '#0c4a6e');
        roadGrad.addColorStop(1, '#1e293b');
      } else {
        roadGrad.addColorStop(0, dark ? '#334155' : '#475569');
        roadGrad.addColorStop(1, dark ? '#0f172a' : '#1e293b');
      }
      ctx.fillStyle = roadGrad;
      rrect(ctx, roadL, roadY, roadW, 13, 4);
      ctx.fill();
      // Wet reflections or moving dry asphalt texture dashes (moving RIGHT -> LEFT under forward-moving car)
      const roadShift = (t * r.vMax * 3.2) % 28;
      ctx.strokeStyle = isWet ? 'rgba(125,211,252,0.52)' : 'rgba(203,213,225,0.28)';
      ctx.lineWidth = isWet ? 1.5 : 1.1;
      for (let rx = roadL + roadW - roadShift; rx > roadL + 8; rx -= 28) {
        ctx.beginPath();
        ctx.moveTo(rx, roadY + 6.5);
        ctx.lineTo(Math.max(roadL + 4, rx - (isWet ? 14 : 5)), roadY + 6.5);
        ctx.stroke();
      }

      // Oncoming airflow streamlines: car nose points RIGHT => air moves RIGHT -> LEFT (-dashOff along right->left path)
      // Rear inverted wing deflects airflow UPWARD (Newton's 3rd law reaction to downward F_d)
      const dashOff = (t * clamp(r.vMax * 3.1, 45, 220)) % 24;
      const upDeflect = clA > 0.05 ? 16 + clA * 8 : 3;
      for (let i = 0; i < 4; i++) {
        const wy = roadY - 24 - i * 14;
        ctx.save();
        ctx.setLineDash([14, 10]);
        ctx.lineDashOffset = -dashOff; // Negative shifts dash strictly along path direction (right -> left)
        ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.34 + i * 0.12);
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(roadL + roadW - 6, wy);
        ctx.bezierCurveTo(
          carCx + carLen * 0.32, wy - 4,
          carCx - carLen * 0.25, wy - (i === 0 ? 2 : 11),
          roadL + 6, wy - upDeflect
        );
        ctx.stroke();
        ctx.restore();
      }

      // Miniature inverted-wing Bernoulli inset in top-right of left panel
      if (!compact && clA > 0.05) {
        const iw = 96;
        const ih = 50;
        const ix = f.x + pad + leftW - iw - 14;
        const iy = topY + 32;
        ctx.fillStyle = dark ? 'rgba(7,15,28,0.82)' : 'rgba(255,255,255,0.88)';
        ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.48);
        ctx.lineWidth = 1;
        rrect(ctx, ix, iy, iw, ih, 6);
        ctx.fill();
        ctx.stroke();
        richText(ctx, 'P_üst > P_alt', ix + iw * 0.5, iy + 9, `700 7.4px ${FONT_UI}`, toneColor('#38bdf8', dark));
        // Inverted cambered aerofoil
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(ix + 72, iy + 23);
        ctx.quadraticCurveTo(ix + 44, iy + 22, ix + 24, iy + 18);
        ctx.quadraticCurveTo(ix + 46, iy + 36, ix + 72, iy + 23);
        ctx.closePath();
        ctx.fill();
        drawArrowPx(ctx, ix + 48, iy + 28, ix + 48, iy + 45, '#38bdf8', 2, 4.5);
        richText(ctx, 'F_d', ix + 60, iy + 39, `700 7.4px ${FONT_MONO}`, toneColor('#38bdf8', dark));
      }

      drawContactShadow(ctx, carCx, roadY + 1, carLen * 0.48, 3.8, 0.42);

      // Sculpted Formula/GT side silhouette facing RIGHT
      const bodyGrad = ctx.createLinearGradient(0, roadY - 40, 0, roadY - 10);
      bodyGrad.addColorStop(0, '#f87171');
      bodyGrad.addColorStop(0.55, '#dc2626');
      bodyGrad.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(carCx + carLen * 0.50, roadY - 10); // front nose tip
      ctx.quadraticCurveTo(carCx + carLen * 0.30, roadY - 21, carCx + carLen * 0.14, roadY - 23);
      ctx.lineTo(carCx + carLen * 0.04, roadY - 23); // cockpit front
      ctx.lineTo(carCx - carLen * 0.08, roadY - 37); // airbox intake peak
      ctx.quadraticCurveTo(carCx - carLen * 0.28, roadY - 31, carCx - carLen * 0.42, roadY - 22);
      ctx.lineTo(carCx - carLen * 0.46, roadY - 13);
      ctx.lineTo(carCx - carLen * 0.38, roadY - 9); // rear Venturi diffuser edge
      ctx.lineTo(carCx + carLen * 0.44, roadY - 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sidepod intake scoop & stripe highlight
      ctx.fillStyle = '#0f172a';
      rrect(ctx, carCx - carLen * 0.22, roadY - 20, carLen * 0.26, 6.5, 2.5);
      ctx.fill();
      // Driver helmet + cockpit halo bar
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(carCx + carLen * 0.02, roadY - 27, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(carCx + carLen * 0.13, roadY - 23);
      ctx.quadraticCurveTo(carCx + carLen * 0.04, roadY - 34, carCx - carLen * 0.04, roadY - 30);
      ctx.stroke();

      // Front wing blade
      ctx.fillStyle = clA > 0.05 ? '#38bdf8' : '#334155';
      rrect(ctx, carCx + carLen * 0.40, roadY - 11, 20, 4.5, 2);
      ctx.fill();

      // Rear inverted dual-element wing visibly scaled & pitched with C_L·A
      if (clA > 0.05) {
        const wingH = 12 + clA * 4.2;
        const wingX = carCx - carLen * 0.44;
        const wingTop = roadY - 22 - wingH;
        // Strut & dark endplate
        ctx.fillStyle = dark ? '#cbd5e1' : '#1e293b';
        ctx.fillRect(wingX, wingTop, 3.8, wingH);
        ctx.save();
        ctx.translate(wingX + 1, wingTop + 1);
        ctx.rotate((0.12 + clA * 0.07));
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0369a1';
        ctx.lineWidth = 0.9;
        rrect(ctx, -17 - clA * 2, -4, 28 + clA * 3, 6.8, 2.6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Spinning spoked Pirelli-style racing wheels
      const spin = t * r.vMax * 0.9;
      for (const [wx, wr] of [[carCx - carLen * 0.30, 12.5], [carCx + carLen * 0.31, 11.8]]) {
        const wy = roadY - wr;
        ctx.fillStyle = '#0b0f19';
        ctx.beginPath();
        ctx.arc(wx, wy, wr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isWet ? '#38bdf8' : '#ef4444';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(wx, wy, wr * 0.78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(wx, wy, wr * 0.56, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.1;
        for (let s = 0; s < 3; s++) {
          const a = spin + (s * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(wx - Math.cos(a) * wr * 0.52, wy - Math.sin(a) * wr * 0.52);
          ctx.lineTo(wx + Math.cos(a) * wr * 0.52, wy + Math.sin(a) * wr * 0.52);
          ctx.stroke();
        }
      }

      // Proportional FBD arrows (mg downward, F_d downward on wing, N upward)
      const fScale = 2.5;
      const mgPx = clamp((mass * G / 1000) * fScale, 20, Math.max(26, topY + hBox - mH - roadY - 12));
      const fdPx = clamp((r.downforceN / 1000) * fScale, 0, Math.max(24, roadY - topY - 96));
      const nPx = clamp((r.normalN / 1000) * fScale, 22, Math.max(30, roadY - topY - 46));
      drawArrowPx(ctx, carCx - 8, roadY - 16, carCx - 8, roadY - 16 + mgPx, '#f59e0b', 3.0, 6.8);
      if (fdPx > 4) {
        const fx = carCx - carLen * 0.42;
        const fTipY = roadY - 38 - clA * 4;
        drawArrowPx(ctx, fx, Math.max(topY + 42, fTipY - fdPx), fx, fTipY, '#38bdf8', 3.0, 6.8);
        drawPill(ctx, clamp(fx + 4, f.x + pad + 44, f.x + pad + leftW - 44), Math.max(topY + 34, fTipY - fdPx - 11), `F_d=${fmt(r.downforceN / 1000, 1)} kN`, '#38bdf8', dark, { fontSize: 8.3, height: 17, mono: true });
      }
      drawArrowPx(ctx, carCx + 10, roadY, carCx + 10, roadY - nPx, '#22c55e', 3.0, 6.8);
      richText(ctx, `N = ${fmt(r.normalN / 1000, 1)} kN`, carCx + 17, roadY - nPx + 7, `700 8.8px ${FONT_MONO}`, toneColor('#22c55e', dark), 'left');
      richText(ctx, `mg = ${fmt((mass * G) / 1000, 1)} kN`, carCx, Math.min(topY + hBox - mH - 18, roadY + mgPx - 12), `700 8.6px ${FONT_MONO}`, toneColor('#f59e0b', dark), 'left');

      drawDigitalMeter(ctx, f.x + pad + 12, topY + hBox - mH - 10, leftW - 24, mH, {
        title: 'YANAL TUTUNMA İVMESİ',
        value: `${fmt(r.latG, 2)} g`,
        unit: `(${fmt(r.vMax, 1)} m/s)`,
        accent: '#22c55e',
        dark
      });

      // ---------- RIGHT: Top-down Circular Racetrack with FIA Kerbs ----------
      const rx = f.x + pad * 2 + leftW;
      drawCard(ctx, rx, topY, rightW, hBox, dark, {
        radius: 12,
        title: `ÜSTTEN VİRAJ (r = ${fmt(radius, 0)} m · μ_s = ${fmt(mu, 2)})`,
        accent: '#38bdf8'
      });

      const tcx = rx + rightW * 0.5;
      const tcy = topY + 28 + (hBox - mH - 38) * 0.5;
      const maxR = Math.min(rightW, hBox - mH - 42) * 0.37;
      const tR = clamp(maxR * (0.58 + (radius / 100) * 0.42), 30, maxR);
      const trackW = clamp(tR * 0.30, 14, 22);

      // Soft turf infield surround
      ctx.fillStyle = dark ? 'rgba(20,83,45,0.28)' : 'rgba(74,222,128,0.22)';
      ctx.beginPath();
      ctx.arc(tcx, tcy, tR + trackW * 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Alternating red-and-white inner/outer apex kerbs
      const segs = 24;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        ctx.strokeStyle = i % 2 === 0 ? '#ef4444' : '#f8fafc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(tcx, tcy, tR - trackW * 0.55, a0, a1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(tcx, tcy, tR + trackW * 0.55, a0, a1);
        ctx.stroke();
      }

      // Asphalt corner band
      ctx.strokeStyle = isWet ? '#1e3a5f' : (dark ? '#334155' : '#475569');
      ctx.lineWidth = trackW;
      ctx.beginPath();
      ctx.arc(tcx, tcy, tR, 0, Math.PI * 2);
      ctx.stroke();

      // Center racing line
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(248,250,252,0.36)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(tcx, tcy, tR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const omega = r.vMax / (radius * 0.55);
      const ang = t * omega;
      const px = tcx + Math.cos(ang) * tR;
      const py = tcy + Math.sin(ang) * tR;

      // Radius dashed guide
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.42)' : 'rgba(51,65,85,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tcx, tcy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.restore();
      drawBrassPin(ctx, tcx, tcy, 3.2, 'steel');

      // Glowing trailing motion arc behind car
      ctx.strokeStyle = rgbaFromHex('#f59e0b', 0.45);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tcx, tcy, tR, ang - 0.85, ang);
      ctx.stroke();

      // Tangential velocity vector v⃗ and inward centripetal friction vector F_s = mv²/r
      const txDir = -Math.sin(ang);
      const tyDir = Math.cos(ang);
      const vArrow = clamp(22 + r.vMax * 0.34, 22, 42);
      const fcArrow = clamp(14 + r.latG * 16, 16, Math.max(18, tR - 8));
      drawArrowPx(ctx, px, py, px + txDir * vArrow, py + tyDir * vArrow, '#f59e0b', 2.4, 5.8);
      drawArrowPx(ctx, px, py, px - Math.cos(ang) * fcArrow, py - Math.sin(ang) * fcArrow, '#ef4444', 2.7, 6.4);

      // Rotated stylized top-down mini car
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang + Math.PI * 0.5);
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      rrect(ctx, -8.5, -4.4, 17, 8.8, 3);
      ctx.fill();
      ctx.stroke();
      if (clA > 0.05) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-9.5, -5.2, 3, 10.4);
      }
      ctx.restore();

      richText(ctx, 'F_s', px - Math.cos(ang) * (fcArrow + 10), py - Math.sin(ang) * (fcArrow + 10), `700 8px ${FONT_MONO}`, toneColor('#ef4444', dark));
      richText(ctx, 'v⃗', px + txDir * (vArrow + 9), py + tyDir * (vArrow + 9), `700 8.2px ${FONT_MONO}`, toneColor('#f59e0b', dark));

      drawDigitalMeter(ctx, rx + 12, topY + hBox - mH - 10, rightW - 24, mH, {
        title: 'GÜVENLİ VİRAJ HIZI',
        value: fmt(r.vMaxKmh, 1),
        unit: `km/h (+${fmt(r.gainKmh, 0)})`,
        accent: '#ef4444',
        dark
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.11.2.11-zengin : ★ Metal Dedektörü (Girdap Akımı ve Cevher Tespiti)
     ========================================================================= */
  {
    code: 'FİZ.11.2.11-zengin',
    outcomeCode: 'FİZ.11.2.11',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: '★ TYMM 11.2 Elektrik ve Manyetizma — Zenginleştirme (Fen Lisesi): Cevher tespitinde metal dedektörlerinin indüksiyon ilkesi',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: false,
    title: 'Metal Dedektörü: Girdap Akımı ve Cevher Tespiti',
    formula: 'ε = −dΦ/dt ,  S ∝ f·σ / (1 + (r/a)²)³  ,  φ = arctan(ωL/R)',
    skill: 'FBAB12 • Faraday İndüksiyonu ve Girdap Akımıyla Metal Ayrımı Yapma',
    outcome: 'Metal dedektörlerinin değişken manyetik alanla gömülü iletkende girdap akımları oluşturarak ikincil indüksiyon sinyali algılamasını modeller.',
    context: 'Arama başlığındaki verici bobin alternatif akımla toprağa değişken manyetik alan gönderir. İletken cevherde oluşan girdap akımları Lenz yasası gereği zıt bir alan üreterek alıcı bobinde gerilim indükler.',
    guide: [
      'Hedefe tam dik konumda (x = 0 cm) akı değişimi en büyük olduğu için alıcı bobin sinyali keskin bir tepe (pik) verir.',
      'Yarı-statik dipol–dipol etkileşiminde hem giden birincil alan (B₁) hem dönen ikincil alan (B₂) uzak alanda r⁻³ ile zayıfladığından toplam sinyal (a²/(r² + a²))³ ≈ r⁻⁶ hızıyla çok keskin düşer (bobin yarıçapı a = 11 cm).',
      'İletkendeki girdap akımı RL devresi gibi davranır; faz kayması φ = arctan(ωL/R) yüksek iletkenlikli metallerde (bakır, gümüş) büyüyerek hedef ayrımı sağlar.'
    ],
    steps: [
      'Başlığı x = −30 cm’den +30 cm’ye kaydırarak gömülü cevherin tam üstündeki sinyal pikini ve LED çubuk göstergesini izleyin.',
      'Derinliği 8 cm’den 18 cm’ye çıkarıp dipol–dipol (1 + (r/a)²)⁻³ yasasının sinyali ne kadar dramatik zayıflattığını ölçün.',
      'İletkenliği 1,5 (mineral) ile 9,0 (bakır/gümüş) arasında değiştirerek sağ üstteki faz ayrım kadranında (φ) ibrenin geçişini inceleyin.'
    ],
    misconception: 'Metal dedektörlerinin yalnızca mıknatısın çektiği demir gibi ferromanyetik metalleri algılayabildiğini veya sinyalin derinlikle 1/r gibi yavaş azaldığını sanmak.',
    boundary: 'Homojen, manyetik olmayan kuru toprakta küçük küresel iletken hedef ve a = 11 cm arama bobini için düzenlileştirilmiş dipol–dipol indüksiyon yasası (uzakta ~ r⁻⁶) ve RL faz kayması φ = arctan(ωL/R) kullanılır.',
    legend: [
      { color: '#38bdf8', label: 'Birincil manyetik alan (B₁)' },
      { color: '#f59e0b', label: 'Girdap akımı (Foucault)' },
      { color: '#22c55e', label: 'Geri dönen ikincil alan (B₂)' }
    ],
    controls: [
      { id: 'scanX', label: 'Başlık konumu (x)', min: -30, max: 30, step: 1, default: 0, unit: 'cm' },
      { id: 'depth', label: 'Hedef derinliği (d)', min: 4, max: 25, step: 1, default: 10, unit: 'cm' },
      { id: 'freqKHz', label: 'Bobin frekansı (f)', min: 4, max: 24, step: 1, default: 12, unit: 'kHz' },
      { id: 'condIdx', label: 'İletkenlik indeksi (σ)', min: 1, max: 10, step: 0.5, default: 8, unit: '' }
    ],
    presets: [
      { label: 'Sığ Bakır Cevheri', values: { scanX: 0, depth: 8, freqKHz: 14, condIdx: 9 } },
      { label: 'Derin Çelik Parça', values: { scanX: 0, depth: 18, freqKHz: 10, condIdx: 4.5 } },
      { label: 'Mineral Zemin (Düşük σ)', values: { scanX: 0, depth: 9, freqKHz: 12, condIdx: 1.5 } },
      { label: 'Kenar Taraması (x=14 cm)', values: { scanX: 14, depth: 10, freqKHz: 12, condIdx: 8 } }
    ],
    probe: {
      question: 'Metal dedektörü mıknatısın çekmediği bir bakır parayı hangi fiziksel ilke sayesinde tespit eder?',
      options: ['Elektrostatik sürtünme', 'Değişken alanın indüklediği girdap akımları', 'Arşimet kaldırma kuvveti', 'Fotoelektrik etki'],
      correct: 1,
      explanation: 'Verici bobinin ürettiği değişken manyetik alan, bakırda Faraday yasasına göre girdap akımları indükler; bu akımların oluşturduğu ikincil alan alıcı bobin tarafından algılanır.'
    },
    init(st) {
      st.scanX = st.scanX ?? 0;
      st.depth = st.depth ?? 10;
      st.freqKHz = st.freqKHz ?? 12;
      st.condIdx = st.condIdx ?? 8;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const scanX = clamp(st.scanX ?? 0, -30, 30);
      const depth = clamp(st.depth ?? 10, 4, 25);
      const freqKHz = clamp(st.freqKHz ?? 12, 4, 24);
      const condIdx = clamp(st.condIdx ?? 8, 1, 10);
      const r = solveMetalDetector(scanX, depth, freqKHz, condIdx);
      const curveFn = (x) => solveMetalDetector(x, depth, freqKHz, condIdx).signalMv;
      const b = sampleBounds(curveFn, -30, 30, [0, r.signalMv]);
      return {
        metrics: [
          { label: 'Alıcı Sinyali', value: fmt(r.signalMv, 1), unit: 'mV' },
          { label: 'Faz Kayması (φ)', value: fmt(r.phaseDeg, 1), unit: '°' },
          { label: 'Eğik Mesafe (r)', value: fmt(r.rCm, 1), unit: 'cm' },
          { label: 'Sinyal Durumu', value: r.signalMv > 10 ? 'TESPİT' : 'ZAYIF', unit: '' }
        ],
        headers: ['x (cm)', 'd (cm)', 'r (cm)', 'f (kHz)', 'Sinyal (mV)', 'Faz (°)', 'Olası Hedef'],
        row: [fmt(scanX, 0), fmt(depth, 0), fmt(r.rCm, 1), fmt(freqKHz, 0), fmt(r.signalMv, 1), fmt(r.phaseDeg, 1), r.targetName],
        note: `Faz açısı φ = arctan(ωL/R) → ${r.targetName}. Dipol–dipol etkileşimde sinyal uzak alanda r⁻⁶ hızıyla zayıflar (a = 11 cm).`,
        plot: {
          title: 'Yatay Tarama Boyunca İndüksiyon Sinyali (Dipol–Dipol)',
          xLabel: 'Başlık konumu x (cm)',
          yLabel: 'Alıcı gerilimi S (mV)',
          xMin: -30,
          xMax: 30,
          yMin: 0,
          yMax: Math.max(b.yMax, 20),
          curveFn,
          seriesLabel: 'Bobin sinyali S(x)',
          point: { x: scanX, y: curveFn(scanX), label: `${fmt(r.signalMv, 1)} mV` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const scanX = clamp(st.scanX ?? 0, -30, 30);
      const depth = clamp(st.depth ?? 10, 4, 25);
      const freqKHz = clamp(st.freqKHz ?? 12, 4, 24);
      const condIdx = clamp(st.condIdx ?? 8, 1, 10);
      const r = solveMetalDetector(scanX, depth, freqKHz, condIdx);
      const t = st.t || 0;
      const detected = r.signalMv > 10;

      const f = beginLabFrame(lab, { accent: detected ? '#22c55e' : '#38bdf8' });
      const soilY = f.y + f.h * 0.45;
      drawAtmosphere(ctx, f.x, f.y, f.w, soilY - f.y, dark ? '#091426' : '#bae6fd', dark ? '#13243e' : '#e6f3fe', dark ? '#1d2d44' : '#f8fafc');

      // Multi-layer sedimentary soil cutaway strata
      const soilH = f.y + f.h - soilY;
      drawAtmosphere(ctx, f.x, soilY, f.w, soilH, dark ? '#5b3c22' : '#b48358', dark ? '#3c2514' : '#8a5e39', dark ? '#22140a' : '#5c3c20');
      // Middle darker clay band
      ctx.fillStyle = dark ? 'rgba(30,17,8,0.34)' : 'rgba(92,60,32,0.18)';
      ctx.beginPath();
      ctx.moveTo(f.x, soilY + soilH * 0.42);
      ctx.quadraticCurveTo(f.x + f.w * 0.35, soilY + soilH * 0.36, f.x + f.w * 0.70, soilY + soilH * 0.46);
      ctx.lineTo(f.x + f.w, soilY + soilH * 0.41);
      ctx.lineTo(f.x + f.w, soilY + soilH);
      ctx.lineTo(f.x, soilY + soilH);
      ctx.closePath();
      ctx.fill();

      // Deterministic subtle pebbles across strata
      for (let i = 0; i < 26; i++) {
        const px = f.x + ((i * 73.7 + 19) % Math.max(10, f.w - 16)) + 8;
        const py = soilY + 18 + ((i * 41.3 + 11) % Math.max(10, soilH - 28));
        const rxP = 2 + (i % 4) * 1.4;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,237,213,0.14)' : 'rgba(15,10,5,0.28)';
        ctx.beginPath();
        ctx.ellipse(px, py, rxP, rxP * 0.6, (i % 5) * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lush grass turf edge ribbon
      const turfGrad = ctx.createLinearGradient(0, soilY - 4, 0, soilY + 6);
      turfGrad.addColorStop(0, dark ? '#16a34a' : '#22c55e');
      turfGrad.addColorStop(1, dark ? '#14532d' : '#15803d');
      ctx.fillStyle = turfGrad;
      ctx.fillRect(f.x, soilY - 3, f.w, 8);

      const sx = (cm) => f.x + f.w * 0.5 + (cm / 34) * (f.w * 0.43);
      const coilX = sx(scanX);
      const coilY = soilY - 17;
      const targetX = sx(0);
      const targetY = soilY + 22 + ((depth - 4) / 21) * (soilH - 68);

      // Slant-range right triangle (x, d, r = √(x²+d²))
      if (Math.abs(scanX) >= 3) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(254,240,138,0.52)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(coilX, coilY + 6);
        ctx.lineTo(targetX, targetY);
        ctx.stroke();
        ctx.restore();
        richText(ctx, `r=${fmt(r.rCm, 1)} cm`, (coilX + targetX) * 0.5, (coilY + targetY) * 0.5 - 8, `700 8px ${FONT_MONO}`, '#fef08a');
      }

      // Pulsing primary dipole field lobes B₁ radiating downward from search coil
      const pulse = (t * (1.1 + freqKHz * 0.075)) % 1;
      for (let i = 0; i < 3; i++) {
        const p = (pulse + i / 3) % 1;
        ctx.strokeStyle = rgbaFromHex('#38bdf8', (1 - p) * 0.72);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(coilX, coilY + 6 + p * 74, 24 + p * 76, 11 + p * 42, 0, 0, Math.PI);
        ctx.stroke();
      }

      // Rising secondary induction arcs B₂ proportional to signal strength (log-boosted visibility floor when tiny)
      const strength = clamp(r.signalMv / 85, 0.04, 1);
      for (let i = 0; i < 2; i++) {
        const p = (pulse + i * 0.5) % 1;
        ctx.strokeStyle = rgbaFromHex('#22c55e', (1 - p) * (0.14 + strength * 0.86));
        ctx.lineWidth = 1.6 + strength * 1.4;
        ctx.beginPath();
        ctx.arc(targetX, targetY, 14 + p * 84, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
      }

      // Telescopic detector shaft + concentric double-D coil head
      ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(coilX, coilY - 6);
      ctx.lineTo(coilX + 46, f.y + 38);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(coilX - 1, coilY - 7);
      ctx.lineTo(coilX + 45, f.y + 37);
      ctx.stroke();

      drawContactShadow(ctx, coilX, soilY + 1, 50, 3.5, 0.30);
      drawMetalRect(ctx, coilX - 52, coilY - 7, 104, 14, { tone: 'dark', radius: 7 });
      // Copper transmit/receive double-D winding highlight strips
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.9;
      rrect(ctx, coilX - 45, coilY - 4, 42, 8, 4);
      ctx.stroke();
      rrect(ctx, coilX + 3, coilY - 4, 42, 8, 4);
      ctx.stroke();
      drawBrassPin(ctx, coilX, coilY - 5, 3.4, 'cyan');

      // Shaded buried metallic ore/coin nugget reflecting material class
      const pal = condIdx < 2.5
        ? ['#a8a29e', '#57534e']
        : condIdx < 5.5
          ? ['#cbd5e1', '#475569']
          : condIdx < 8.0
            ? ['#e2e8f0', '#64748b']
            : ['#fb923c', '#9a3412'];
      const oreGrad = ctx.createRadialGradient(targetX - 8, targetY - 4, 2, targetX, targetY, 27);
      oreGrad.addColorStop(0, '#fef9c3');
      oreGrad.addColorStop(0.28, pal[0]);
      oreGrad.addColorStop(1, pal[1]);
      ctx.fillStyle = oreGrad;
      ctx.strokeStyle = 'rgba(254,240,138,0.85)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(targetX, targetY, 26, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Swirling dashed amber Foucault eddy-current loops
      ctx.save();
      ctx.setLineDash([5, 3.5]);
      ctx.lineDashOffset = -t * (16 + strength * 58);
      ctx.strokeStyle = rgbaFromHex('#f59e0b', 0.28 + strength * 0.72);
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(targetX, targetY, 17, 6.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      drawDimBracket(ctx, targetX + 36, soilY + 2, targetX + 36, targetY, `d=${fmt(depth, 0)} cm`, '#fde68a', true);

      // Surface ruler markings
      for (let cm = -30; cm <= 30; cm += 10) {
        const px = sx(cm);
        ctx.strokeStyle = 'rgba(254,243,199,0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, soilY + 2);
        ctx.lineTo(px, soilY + 7);
        ctx.stroke();
        richText(ctx, `${cm}`, px, soilY + 14, `600 8.5px ${FONT_MONO}`, '#fef3c7');
      }

      // Top-left: Digital signal meter + 10-LED segmented VU bar graph
      const compact = f.h < 300 || f.w < 540;
      const mW = clamp(f.w * 0.29, 152, 224);
      const mH = compact ? 52 : 60;
      drawDigitalMeter(ctx, f.x + 12, f.y + 10, mW, mH, {
        title: 'İNDÜKSİYON SİNYALİ',
        value: fmt(r.signalMv, 1),
        unit: 'mV',
        sub: detected ? 'Durum: TESPİT EDİLDİ' : 'Zayıf sinyal (~r⁻⁶)',
        accent: detected ? '#22c55e' : '#38bdf8',
        dark
      });
      const vuY = f.y + 14 + mH;
      const leds = 10;
      const lit = Math.round(clamp(Math.log10(1 + r.signalMv) / Math.log10(180), 0, 1) * leds);
      const ledGap = 3;
      const ledW = (mW - ledGap * (leds - 1)) / leds;
      for (let i = 0; i < leds; i++) {
        const col = i < 4 ? '#22c55e' : i < 7 ? '#f59e0b' : '#ef4444';
        ctx.fillStyle = i < lit ? col : (dark ? 'rgba(30,41,59,0.72)' : 'rgba(148,163,184,0.42)');
        rrect(ctx, f.x + 12 + i * (ledW + ledGap), vuY, ledW, 7, 2);
        ctx.fill();
      }

      // Top-right: Arc Phase Discriminator Dial (0°..90°: Mineral / Fe / Al / Cu)
      const dialW = clamp(f.w * 0.29, 156, 226);
      const dialH = mH + 14;
      const dx = f.x + f.w - dialW - 12;
      const dy = f.y + 10;
      drawCard(ctx, dx, dy, dialW, dialH, dark, { radius: 10, title: `FAZ AYRIMI · φ = ${fmt(r.phaseDeg, 0)}°`, accent: '#f59e0b' });
      const dcx = dx + dialW * 0.5;
      const dcy = dy + dialH - 12;
      const dR = clamp(Math.min(dialW * 0.36, dialH - 36), 24, 48);
      const zones = [
        { a0: 0, a1: 0.42, c: '#78716c', lbl: 'Min' },
        { a0: 0.42, a1: 0.68, c: '#94a3b8', lbl: 'Fe' },
        { a0: 0.68, a1: 0.85, c: '#38bdf8', lbl: 'Al' },
        { a0: 0.85, a1: 1.0, c: '#ea580c', lbl: 'Cu' }
      ];
      ctx.lineWidth = 6.5;
      for (const z of zones) {
        ctx.strokeStyle = z.c;
        ctx.beginPath();
        ctx.arc(dcx, dcy, dR, Math.PI + z.a0 * Math.PI, Math.PI + z.a1 * Math.PI);
        ctx.stroke();
        const midA = Math.PI + ((z.a0 + z.a1) * 0.5) * Math.PI;
        if (dR > 28) {
          richText(ctx, z.lbl, dcx + Math.cos(midA) * (dR - 12), dcy + Math.sin(midA) * (dR - 12), `700 6.8px ${FONT_UI}`, dark ? '#cbd5e1' : '#334155');
        }
      }
      const pAng = Math.PI + clamp(r.phaseDeg / 90, 0, 1) * Math.PI;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(dcx, dcy);
      ctx.lineTo(dcx + Math.cos(pAng) * (dR + 2), dcy + Math.sin(pAng) * (dR + 2));
      ctx.stroke();
      drawBrassPin(ctx, dcx, dcy, 3.2, 'brass');

      drawPill(ctx, f.x + f.w * 0.5, f.y + f.h - 19, `Hedef: ${r.targetName} · x = ${fmt(scanX, 0)} cm · a = 11 cm`, '#f59e0b', true, { fontSize: compact ? 8.6 : 9.8, height: 21 });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  }
];
