import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı — 11. Sınıf Ek Zenginleştirme / Derinleşme Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Zenginleştirme):
 *  - FİZ.11.1.3-zengin  : ★ Hareketli Referanstan ve Yüksekten Açılı Atış
 *  - FİZ.11.1.9-zengin  : ★ Yarış Arabası Aerodinamiği: Downforce ve Viraj Hızı
 *  - FİZ.11.2.11-zengin : ★ Metal Dedektörü: Girdap Akımı ve Cevher Tespiti
 */
import { CONST, clamp, fmt, solveMovingProjectile, solveRaceCar, solveMetalDetector } from '../../core/math.js';
import { drawRichCtxText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import {
  DEG,
  drawArrowPx,
  drawBrassPin,
  drawContactShadow,
  drawDimBracket,
  drawMetalRect,
  drawPill,
  drawStagePill,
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

/* ---------- 3. Metal detector quasi-static dipole-dipole eddy-current induction ---------- */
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
    title: 'Hareketli Referansta İki Boyutta Hareket',
    formula: 'v_x = v_araç + v₀cosα ,  t = (v₀y + √(v₀y² + 2gh₀))/g',
    skill: 'FBAB12 • İki Boyutlu Hareketi Göreli Referans Çerçevelerinde Çözümleme',
    outcome: 'Belirli bir yükseklikte sabit hızla ilerleyen araçtan eğik ilk hızla fırlatılan cismin yere ve araca göre yörüngesini, uçuş süresini ve menzilini hesaplar.',
    context: 'Hareketli bir araçta dikey olarak yukarı atılan topu düşün. Araçtaki bir yolcu ve yol kenarında bekleyen biri topun hareketini nasıl görür?',
    guide: [
      'Aracın yatay hızı (v_araç) cismin uçuş süresini (t) ve tepe yüksekliğini (H_max) değiştirmez; yalnızca yere göre yatay hızı ve menzili değiştirir.',
      'α = 90° seçildiğinde v₀cos90° = 0 olur; yeşil düşey araç referans ekseni hareket boyunca topun tam merkezinden geçer (Galilei göreliliği).',
      'v_araç negatif seçilip v₀cosα değerini tam iptal ettiğinde top yerdeki gözlemciye göre doğrudan düşey hareket yapar.'
    ],
    steps: [
      'Tahmin Et: Sabit hızla giden bir araçtan top tam dikey yukarı fırlatıldığında top araca göre nereye düşer?',
      'Gözle: Önce Dikey Yukarı, ardından Düşey İptal ayarını seçerek topun izlediği yolu araçtaki ve yerdeki gözlemci için karşılaştır.',
      'Açıkla: Atış yüksekliğini sıfırdan 36 metreye çıkarıp en uzun menzili veren açıyı incele; bu değişimi yatay ve düşey hız bileşenleriyle açıkla.'
    ],
    misconception: 'Hareketli araçtan dikey yukarı atılan cismin aracın gerisine düşeceğini veya uçuş süresinin aracın hızına bağlı olarak uzadığını sanmak.',
    boundary: 'Hava direnci ihmal edilir; hesaplama kolaylığı için yer çekimi ivmesi g = 10 m/s² sabit alınır (gerçek Dünya ortalaması ≈ 9,81 m/s²).',
    legend: [
      { color: '#f59e0b', label: 'Yere göre yörünge (X_yer)' },
      { color: '#38bdf8', label: 'Durgun araç referansı (v_araç = 0)' },
      { color: '#22c55e', label: 'Hareketli araç düşey ekseni' }
    ],
    controls: [
      { id: 'h0', label: 'Platform yüksekliği', min: 0, max: 40, step: 2, default: 16, unit: 'm' },
      { id: 'vRel', label: 'Araca göre hız', min: 8, max: 32, step: 1, default: 18, unit: 'm/s' },
      { id: 'angle', label: 'Atış açısı', min: 0, max: 90, step: 5, default: 40, unit: '°' },
      { id: 'vCart', label: 'Araç yatay hızı', min: -12, max: 18, step: 1, default: 8, unit: 'm/s' }
    ],
    presets: [
      { label: 'İleri Hareketli Platform', values: { h0: 16, vRel: 18, angle: 40, vCart: 8 } },
      { label: 'Dikey Yukarı', values: { h0: 0, vRel: 20, angle: 90, vCart: 10 } },
      { label: 'Yer Düzeyi', values: { h0: 0, vRel: 20, angle: 45, vCart: 0 } },
      { label: 'Düşey İptal', values: { h0: 20, vRel: 24, angle: 60, vCart: -12 } },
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
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id !== 'scrub') this.init(st);
    },
    update(st) {
      const { tFlight } = solveMovingProjectile(st.h0, st.vRel, st.angle, st.vCart);
      st.finished = st.t >= tFlight;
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
          title: 'Atış Açısına Göre Menzil',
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
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const h0 = clamp(st.h0 ?? 16, 0, 40);
      const vRel = clamp(st.vRel ?? 18, 8, 32);
      const angle = clamp(st.angle ?? 40, 0, 90);
      const vCart = clamp(st.vCart ?? 8, -12, 18);
      const r = solveMovingProjectile(h0, vRel, angle, vCart);

      const pGnd = lab.toScreen(0, -2.65);
      const pTop = lab.toScreen(0, 3.25);
      const pL = lab.toScreen(-6.9, -2.65);
      const pR = lab.toScreen(6.9, -2.65);
      const groundY = pGnd.y;
      const topY = pTop.y;
      const panelW = pR.x - pL.x;
      ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.34)';
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(15, 107, 99, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(pL.x - 10, topY - 15, panelW + 20, groundY - topY + 17, 9);
      ctx.fill();
      ctx.save();
      ctx.clip();
      studioArt.landscape(ctx, pL.x - 10, topY - 15, panelW + 20, groundY - topY + 17, dark, 0.36);
      ctx.restore();
      ctx.stroke();
      lab.drawGround(-2.65, -7.4, 7.4);

      const cartEndX = vCart * r.tFlight;
      const minWorldX = Math.min(-18, r.xGround - 14, cartEndX - 14);
      const maxWorldX = Math.max(58, r.xGround + 16, r.xRel + 16, cartEndX + 16);
      const maxWorldY = Math.max(26, r.hMax * 1.24);
      const sx = (wx) => pL.x + ((wx - minWorldX) / (maxWorldX - minWorldX)) * (pR.x - pL.x);
      const sy = (wy) => groundY - (wy / maxWorldY) * (groundY - topY);

      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.12)' : 'rgba(51,65,85,0.10)';
      ctx.lineWidth = 0.8;
      const yStep = maxWorldY > 55 ? 20 : 10;
      for (let wy = yStep; wy < maxWorldY; wy += yStep) {
        const py = sy(wy);
        ctx.beginPath(); ctx.moveTo(pL.x, py); ctx.lineTo(pR.x, py); ctx.stroke();
        richText(ctx, `${wy}m`, pL.x - 4, py, `600 7.6px ${FONT_MONO}`, dark ? '#64748b' : '#475569', 'right');
      }

      const spanW = maxWorldX - minWorldX;
      const xStep = spanW > 180 ? 40 : spanW > 95 ? 20 : 10;
      const firstTick = Math.ceil(minWorldX / xStep) * xStep;
      for (let wx = firstTick; wx <= maxWorldX; wx += xStep) {
        const px = sx(wx);
        if (px < pL.x || px > pR.x) continue;
        ctx.strokeStyle = dark ? 'rgba(241,245,249,0.45)' : 'rgba(51,65,85,0.45)';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(px, groundY); ctx.lineTo(px, groundY + 6); ctx.stroke();
        richText(ctx, `${wx}`, px, groundY + 14, `600 8px ${FONT_MONO}`, dark ? '#cbd5e1' : '#334155');
      }

      const railY = sy(h0);
      if (h0 > 0) {
        const deckTop = railY + 9;
        const railL = sx(Math.min(-8, cartEndX - 8));
        const railR = sx(Math.max(8, cartEndX + 8));
        drawMetalRect(ctx, railL, deckTop, railR - railL, 7, { tone: 'anodized', radius: 2 });
        for (const frac of [0.14, 0.50, 0.86]) {
          const px = railL + (railR - railL) * frac;
          const foot = Math.max(2, groundY - deckTop - 7);
          drawMetalRect(ctx, px - 3, deckTop + 7, 6, foot, { tone: 'steel', radius: 1, sheen: false });
        }
        drawDimBracket(ctx, clamp(sx(0) - 26, pL.x + 12, pR.x - 40), railY, clamp(sx(0) - 26, pL.x + 12, pR.x - 40), groundY, `h₀=${fmt(h0, 0)}m`, toneColor('#38bdf8', dark), dark);
      } else {
        ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(lab.width, groundY); ctx.stroke();
      }

      // Separate reference lines share the grid origin and landing ruler.
      const groundLand = sx(r.xGround);
      const cartLand = sx(r.xRel);
      ctx.fillStyle = '#d89045';
      ctx.fillRect(groundLand - 2, groundY - 6, 4, 9);
      ctx.fillStyle = '#519eab';
      ctx.fillRect(cartLand - 2, groundY + 3, 4, 7);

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
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.9;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const tv = (r.tFlight * i) / 48;
        const px = sx(r.vxGround * tv);
        const py = sy(Math.max(0, h0 + r.vy0 * tv - 0.5 * G * tv * tv));
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      const curT = Math.min(st.t || 0, r.tFlight);
      const cartWorldX = vCart * curT;
      const cartX = sx(cartWorldX);
      const ballWorldX = r.vxGround * curT;
      const ballWorldY = Math.max(0, h0 + r.vy0 * curT - 0.5 * G * curT * curT);
      const bx = sx(ballWorldX);
      const by = sy(ballWorldY);
      const vyCur = r.vy0 - G * curT;

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = rgbaFromHex('#22c55e', 0.78);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cartX, topY); ctx.lineTo(cartX, groundY); ctx.stroke();
      ctx.restore();

      if (Math.abs(bx - cartX) > 26 && curT > 0.12) {
        const relDist = r.vxRel * curT;
        ctx.save();
        ctx.setLineDash([2, 2]);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(cartX, by); ctx.lineTo(bx, by); ctx.stroke();
        ctx.restore();
        richText(ctx, `Δx_göreli=${fmt(relDist, 0)}m`, (cartX + bx) * 0.5, by - 10, `700 7.6px ${FONT_MONO}`, toneColor('#38bdf8', dark));
      }

      const wheelY = h0 > 0 ? railY + 4 : groundY - 5;
      studioArt.metal(ctx,cartX-34,wheelY-8,68,6);
      const deckY = wheelY - 12;
      drawContactShadow(ctx, cartX, wheelY + 4.5, 22, 2.8, 0.28);
      const launcherDrawn = drawSimSprite(ctx, 'ballistic_launcher', cartX, deckY + 1, 38, {
        anchorY: 'center',
        angle: -angle * DEG,
        shadow: true,
        shadowBlur: 5,
        shadowOffsetY: 2
      });
      if (!launcherDrawn) {
        ctx.save();
        ctx.translate(cartX, deckY + 2);
        ctx.rotate(-angle * DEG);
        drawMetalRect(ctx, -3, -4, 21, 8, { tone: 'steel', radius: 2 });
        ctx.restore();
      }
      const cartSpriteDrawn = drawSimSprite(ctx, 'lab_cart', cartX, wheelY + 5, 74, {
        anchorY: 'bottom',
        shadow: true,
        shadowBlur: 6,
        shadowOffsetY: 3
      });
      if (!cartSpriteDrawn) {
        drawMetalRect(ctx, cartX - 21, deckY, 42, 11, { tone: 'anodized', radius: 3.5 });
        const wRot = cartWorldX * 0.55;
        for (const wx of [cartX - 13, cartX + 13]) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.arc(wx, wheelY, 5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(wx - Math.cos(wRot) * 3.5, wheelY - Math.sin(wRot) * 3.5);
          ctx.lineTo(wx + Math.cos(wRot) * 3.5, wheelY + Math.sin(wRot) * 3.5);
          ctx.stroke();
        }
      }
      if (Math.abs(vCart) > 0.2) {
        drawArrowPx(ctx, cartX, deckY - 10, cartX + clamp(vCart * 2.1, -38, 38), deckY - 10, '#38bdf8', 2.2, 5.8);
      }

      const vxPx = clamp(r.vxGround * 1.25, -42, 42);
      const vyPx = clamp(-vyCur * 1.25, -42, 42);
      if (Math.abs(vxPx) > 3) drawArrowPx(ctx, bx, by, bx + vxPx, by, '#f59e0b', 1.8, 5);
      if (Math.abs(vyPx) > 3) drawArrowPx(ctx, bx, by, bx, by + vyPx, '#22c55e', 1.8, 5);
      if (Math.hypot(vxPx, vyPx) > 6) {
        drawArrowPx(ctx, bx, by, bx + vxPx, by + vyPx, dark ? '#f8fafc' : '#0f172a', 2.1, 5.5);
      }
      studioArt.dome(ctx,bx,by,7.5,'#d69036');
      drawBrassPin(ctx, sx(0), groundY, 3.8, 'cyan');
      drawBrassPin(ctx, sx(r.xGround), groundY, 4.6, 'red');

      // Interactive handle on launcher barrel tip
      const barrelTipX = cartX + Math.cos(angle * DEG) * 20;
      const barrelTipY = deckY + 2 - Math.sin(angle * DEG) * 20;
      const tipW = lab.toWorld(barrelTipX, barrelTipY);
      const pivotW = lab.toWorld(cartX, deckY + 2);
      ctx.save();ctx.translate(cartX,deckY+2);ctx.rotate(-angle*DEG);
      studioArt.metal(ctx,-6,-4,25,8);
      for(let j=0;j<4;j++)studioArt.metal(ctx,2+j*2,-5,1.8,10,true);
      studioArt.metal(ctx,19,-3,6,6);
      studioArt.knurl(ctx,12,-5,7,10,true);
      studioArt.collar(ctx,0,0,5,5);
      ctx.restore();
      lab.registerHandle('angle', tipW.x, tipW.y, (wx, wy) => {
        const deg = Math.atan2(wy - pivotW.y, wx - pivotW.x) / DEG;
        st.angle = clamp(Math.round(deg / 5) * 5, 0, 90);
      }, { color: '#f59e0b', radius: 8.5, hint: `Atış açısı α = ${fmt(angle, 0)}°` });

      drawStagePill(lab, 'top',
        angle === 90
          ? (h0 === 0 ? 'Galilei Göreliliği: Top araca geri düşer (X_araç = 0 m)' : 'α = 90°: Top her an aracın tam düşey üstünde kalır')
          : `v_x = ${fmt(vCart, 0)} + ${fmt(r.vxRel, 1)} = ${fmt(r.vxGround, 1)} m/s · H_max = ${fmt(r.hMax, 1)} m`,
        angle === 90 ? '#22c55e' : '#f59e0b',
        dark,
        { fontSize: 9.6, height: 21, dot: angle === 90 }
      );
      drawStagePill(lab, 'bottom', `X_yer = ${fmt(r.xGround, 1)} m  ·  X_araç = ${fmt(r.xRel, 1)} m  ·  t = ${fmt(r.tFlight, 2)} s`, '#f59e0b', true, { fontSize: 9.4, height: 20, mono: true });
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
    title: 'Yarış Arabası Aerodinamiği',
    formula: 'F_d = ½ρ(C_L A)v² ,  μ_s(mg + F_d) = mv²/r',
    skill: 'FBAB12 • Bernoulli Bastırma Kuvvetini Çembersel Hareketle Birleştirme',
    outcome: 'Yarış aracının kütlesi, kanat ayarı ve viraj sürati arasındaki ilişkiyi araştırır.',
    context: 'Bir yarış takımında farklı kanat ayarlarının aynı virajdaki etkisini sınayacaksın.',
    guide: [
      'Kanat etkisini sıfırla. İki farklı kütleyle virajı dene.',
      'Kütleyi sabit tutarak bu kez kanat ayarını değiştir.',
      'Hangi denemelerde sınır sürati değişti? Ölçümlerini kullanarak açıkla.'
    ],
    steps: [
      'Tahmin Et: Ters kanat ayarını sıfırla. Farklı kütlelerde viraj sürati için tahminin ne olur?',
      'Gözle: Ters kanat ayarını 2,5 m² yap. İki farklı kütlede bastırma kuvvetini ve sınır süratini kaydet.',
      'Açıkla: Aynı karşılaştırmayı ıslak pistte tekrarla. Hangi değişkenlerin etkisini gözledin?'
    ],
    misconception: 'Aracı yola daha iyi bastırmak için içine ağır kurşun blok koymanın ters kanatla aynı viraj hızını sağlayacağını düşünmek.',
    boundary: 'Yatay (eğimsiz) kuru/ıslak pistte ρ = 1,225 kg/m³ ve payda (m/r − ½μρC_LA) > 0 bölgesindeki kararlı dönüş modellenir.',
    legend: [
      { color: '#38bdf8', label: 'Aerodinamik bastırma (F_d)' },
      { color: '#22c55e', label: 'Zemin tepkisi (N)' },
      { color: '#ef4444', label: 'Merkezcil sürtünme (F_s)' }
    ],
    controls: [
      { id: 'clA', label: 'Ters kanat ayarı', min: 0, max: 3.0, step: 0.25, default: 2.25, unit: 'm²' },
      { id: 'radius', label: 'Viraj yarıçapı', min: 25, max: 100, step: 5, default: 65, unit: 'm' },
      { id: 'mu', label: 'Sürtünme katsayısı', min: 0.4, max: 1.3, step: 0.05, default: 1.0, unit: '' },
      { id: 'mass', label: 'Araç kütlesi', min: 700, max: 1400, step: 50, default: 800, unit: 'kg' },
      {
        id: 'arac',
        label: 'Araç Tipi',
        type: 'select',
        default: 'auto',
        options: [
          { value: 'auto', label: 'Otomatik' },
          { value: 'sedan', label: 'Binek Otomobil' },
          { value: 'gt_racecar', label: 'GT Yarış Aracı' },
          { value: 'formula_car', label: 'Formula 1 Aracı' }
        ]
      }
    ],
    presets: [
      { label: 'Binek Otomobil', values: { clA: 0, radius: 65, mu: 0.85, mass: 1300, arac: 'sedan' } },
      { label: 'GT Yarış Aracı', values: { clA: 1.5, radius: 65, mu: 1.05, mass: 1100, arac: 'gt_racecar' } },
      { label: 'Formula Paketi', values: { clA: 3.0, radius: 85, mu: 1.25, mass: 800, arac: 'formula_car' } },
      { label: 'Islak Pist', values: { clA: 2.25, radius: 65, mu: 0.45, mass: 800, arac: 'formula_car' } }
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
    update() {},
    measure(st) {
      const clA = clamp(st.clA ?? 2.25, 0, 3.0);
      const radius = clamp(st.radius ?? 65, 25, 100);
      const mu = clamp(st.mu ?? 1.0, 0.4, 1.3);
      const mass = clamp(st.mass ?? 800, 700, 1400);
      const r = solveRaceCar(radius, mu, clA, mass);
      const capKmh = 600;
      const safeKmh = (v) => (Number.isFinite(v) ? Math.min(v, capKmh) : capKmh);
      const curveFn = (c) => safeKmh(solveRaceCar(radius, mu, c, mass).vMaxKmh);
      const secondaryFn = () => r.vNoAeroKmh;
      const b = sampleBounds(curveFn, 0, 3.0, [0, r.vNoAeroKmh, safeKmh(r.vMaxKmh)]);
      const fin = Number.isFinite(r.vMaxKmh);
      return {
        metrics: [
          { label: 'Maks. Viraj Hızı', value: fin ? fmt(r.vMaxKmh, 1) : 'Sınırsız', unit: fin ? 'km/h' : '' },
          { label: 'Aero Kazancı', value: fin ? `+${fmt(r.gainKmh, 1)}` : 'Sınırsız', unit: fin ? 'km/h' : '' },
          { label: 'Bastırma (F_d)', value: fin ? fmt(r.downforceN / 1000, 2) : 'Sınırsız', unit: fin ? 'kN' : '' },
          { label: 'Yanal İvme', value: fin ? fmt(r.latG, 2) : 'Sınırsız', unit: fin ? 'g' : '' }
        ],
        headers: ['Kanat ayarı (m²)', 'Kanatsız (km/h)', 'Kanatlı (km/h)', 'F_d (kN)', 'N (kN)', 'Yanal (g)'],
        row: [
          fmt(clA, 2),
          fmt(r.vNoAeroKmh, 1),
          fin ? fmt(r.vMaxKmh, 1) : 'Sınırsız',
          fin ? fmt(r.downforceN / 1000, 2) : '—',
          fin ? fmt(r.normalN / 1000, 2) : '—',
          fin ? fmt(r.latG, 2) : '—'
        ],
        note: fin
          ? `Araç ağırlığı ${fmt((mass * G) / 1000, 2)} kN · Ek yük %${fmt((r.downforceN / (mass * G)) * 100, 0)}`
          : 'Bastırma kuvveti merkezcil gereksinimden hızlı büyüdüğünden teorik kayma sınırı aşılmaz.',
        plot: {
          title: 'Bastırma Ayarı ve Viraj Sürati',
          xLabel: 'Kanat ayarı (m²)',
          yLabel: 'Güvenli hız (km/h)',
          xMin: 0,
          xMax: 3.0,
          yMin: 0,
          yMax: Math.max(b.yMax, 60),
          curveFn,
          secondaryFn,
          seriesLabel: 'Aerodinamikli v_max',
          secondaryLabel: 'Kanatsız √(μgr)',
          point: { x: clA, y: curveFn(clA), label: fin ? `${fmt(r.vMaxKmh, 0)} km/h` : 'Sınırsız' }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const clA = clamp(st.clA ?? 2.25, 0, 3.0);
      const radius = clamp(st.radius ?? 65, 25, 100);
      const mu = clamp(st.mu ?? 1.0, 0.4, 1.3);
      const mass = clamp(st.mass ?? 800, 700, 1400);
      const r = solveRaceCar(radius, mu, clA, mass);
      const t = st.t || 0;
      const isWet = mu < 0.65;
      const compact = lab.height < 300 || lab.width < 540;

      // ---------- LEFT: Open-Stage Wind-Tunnel Side-View F1 & Bernoulli Airflow ----------
      const pRoadL = lab.toScreen(-6.95, -1.48);
      const pRoadR = lab.toScreen(1.48, -1.48);
      const roadL = pRoadL.x;
      const roadW = pRoadR.x - pRoadL.x;
      const roadY = pRoadL.y;
      const carCx = roadL + roadW * 0.50;
      const carLen = clamp(roadW * 0.70, 178, 304);
      const s = carLen / 300;
      const hasAero = clA > 0.05;
      const aeroFrac = clamp(clA / 3.0, 0, 1);
      const squat = clamp(r.downforceN / 22000, 0, 1) * 4.4 * s;
      const rWheelX = carCx - 90 * s;
      const rWheelR = 22.5 * s;
      const fWheelX = carCx + 94 * s;
      const fWheelR = 21.5 * s;

      // Section through the test chamber with an airflow-straightening inlet.
      const windowTop = roadY - Math.min(164, 1.70 * lab.scale);
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(47,86,80,0.29)' : 'rgba(131,168,154,0.26)';
      ctx.beginPath();
      ctx.roundRect(roadL + 2, windowTop, roadW - 4, roadY - windowTop, 8);
      ctx.fill();
      ctx.fillStyle = dark ? '#456f65' : '#769d8d';
      ctx.fillRect(roadL + 7, windowTop + 1, roadW - 14, 3);
      ctx.fillRect(roadL + 7, windowTop + 4, 4, roadY - windowTop - 4);
      const inletX = roadL + roadW - 15;
      ctx.fillRect(inletX, windowTop + 4, 6, roadY - windowTop - 4);
      ctx.strokeStyle = dark ? '#8eafa5' : '#547f75';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let y = windowTop + 12; y < roadY - 3; y += 7) {
        ctx.moveTo(inletX - 3, y);
        ctx.lineTo(inletX + 8, y);
      }
      ctx.stroke();
      ctx.restore();

      // Rolling-road asphalt runway with recessed force-plate roller belts
      const roadH = 16;
      const roadGrad = ctx.createLinearGradient(0, roadY, 0, roadY + roadH);
      if (isWet) {
        roadGrad.addColorStop(0, '#0f3d5e');
        roadGrad.addColorStop(0.35, '#0c2d48');
        roadGrad.addColorStop(1, '#091524');
      } else {
        roadGrad.addColorStop(0, dark ? '#334155' : '#475569');
        roadGrad.addColorStop(0.32, dark ? '#1e293b' : '#334155');
        roadGrad.addColorStop(1, '#0b1120');
      }
      ctx.fillStyle = roadGrad;
      rrect(ctx, roadL, roadY, roadW, roadH, 4);
      ctx.fill();
      ctx.strokeStyle = isWet ? 'rgba(125,211,252,0.48)' : (dark ? 'rgba(148,163,184,0.34)' : 'rgba(15,23,42,0.35)');
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(roadL + 4, roadY + 0.5);
      ctx.lineTo(roadL + roadW - 4, roadY + 0.5);
      ctx.stroke();

      // Subtle glossy wet reflection band under the car
      if (isWet) {
        const reflGrad = ctx.createLinearGradient(0, roadY + 1, 0, roadY + 13);
        reflGrad.addColorStop(0, 'rgba(220,38,38,0.22)');
        reflGrad.addColorStop(0.5, 'rgba(56,189,248,0.16)');
        reflGrad.addColorStop(1, 'rgba(12,74,110,0)');
        ctx.fillStyle = reflGrad;
        rrect(ctx, carCx - 118 * s, roadY + 1, 238 * s, 11, 3);
        ctx.fill();
      }

      // Rolling-road speed streaks
      const roadShift = (t * r.vMax * 3.8) % 30;
      ctx.strokeStyle = isWet ? 'rgba(186,230,253,0.46)' : 'rgba(226,232,240,0.24)';
      ctx.lineWidth = isWet ? 1.5 : 1.05;
      for (let rx = roadL + roadW - roadShift; rx > roadL + 8; rx -= 30) {
        ctx.beginPath();
        ctx.moveTo(rx, roadY + 7.5);
        ctx.lineTo(Math.max(roadL + 5, rx - (isWet ? 16 : 7)), roadY + 7.5);
        ctx.stroke();
      }

      // Flush brushed-steel load-cell pads beneath contact patches
      const loadGlow = clamp(r.normalN / 28000, 0.25, 1);
      for (const padX of [rWheelX, fWheelX]) {
        const pw = 34 * s;
        ctx.fillStyle = '#475569';
        rrect(ctx, padX - pw * 0.5, roadY + 0.5, pw, 4.2, 1.5);
        ctx.fill();
        ctx.fillStyle = rgbaFromHex('#22c55e', 0.35 + loadGlow * 0.55);
        ctx.fillRect(padX - pw * 0.36, roadY + 1.8, pw * 0.72, 1.6);
      }

      // Underfloor ground-effect Venturi low-pressure cyan ribbon
      if (hasAero) {
        const ventAlpha = clamp(0.14 + (r.downforceN / 26000) * 0.42, 0.14, 0.56);
        const ventGrad = ctx.createLinearGradient(carCx + 128 * s, 0, carCx - 156 * s, 0);
        ventGrad.addColorStop(0, rgbaFromHex('#38bdf8', 0));
        ventGrad.addColorStop(0.20, rgbaFromHex('#38bdf8', ventAlpha * 0.65));
        ventGrad.addColorStop(0.55, rgbaFromHex('#0ea5e9', ventAlpha));
        ventGrad.addColorStop(0.84, rgbaFromHex('#38bdf8', ventAlpha * 0.72));
        ventGrad.addColorStop(1, rgbaFromHex('#38bdf8', 0));
        ctx.fillStyle = ventGrad;
        ctx.beginPath();
        ctx.moveTo(carCx + 132 * s, roadY - 0.5);
        ctx.lineTo(carCx + 132 * s, roadY - 7.5 * s + squat * 0.5);
        ctx.lineTo(carCx - 86 * s, roadY - 8.2 * s + squat);
        ctx.lineTo(carCx - 134 * s, roadY - 22 * s + squat);
        ctx.lineTo(carCx - 160 * s, roadY - (28 + aeroFrac * 14) * s);
        ctx.lineTo(carCx - 154 * s, roadY - 0.5);
        ctx.closePath();
        ctx.fill();
      }

      // Oncoming laminar -> contoured over-body -> upwash Bernoulli streamlines (right -> left)
      const dashOff = (t * clamp(r.vMax * 3.6, 52, 240)) % 26;
      const upDeflect = hasAero ? (18 + clA * 11.5) * s : 3.5 * s;
      const wingLift = hasAero ? (8 + clA * 4.8) * s : 0;
      const upperOffsets = [15, 29, 44, 60];
      for (let i = 0; i < upperOffsets.length; i++) {
        const wy = roadY - upperOffsets[i] * s;
        const crestY = wy - (i === 0 ? 15 : i === 1 ? 24 : i === 2 ? 23 : 17) * s;
        ctx.save();
        ctx.setLineDash([16, 10]);
        ctx.lineDashOffset = -dashOff - i * 4;
        const lg = ctx.createLinearGradient(roadL + roadW, wy, roadL, wy - upDeflect);
        lg.addColorStop(0, rgbaFromHex('#7dd3fc', 0.16));
        lg.addColorStop(0.32, rgbaFromHex('#38bdf8', 0.34 + i * 0.08));
        lg.addColorStop(0.76, rgbaFromHex(hasAero ? '#0ea5e9' : '#7dd3fc', 0.50 + i * 0.07));
        lg.addColorStop(1, rgbaFromHex('#38bdf8', 0.08));
        ctx.strokeStyle = lg;
        ctx.lineWidth = i < 2 ? 1.55 : 1.25;
        ctx.beginPath();
        ctx.moveTo(roadL + roadW - 4, wy);
        ctx.bezierCurveTo(
          carCx + 115 * s, wy - 3 * s,
          carCx + 14 * s, crestY,
          carCx - 98 * s, crestY + (i === 0 ? 4 : 9) * s - wingLift * 0.25
        );
        ctx.quadraticCurveTo(
          carCx - 148 * s, wy - upDeflect * 0.65,
          roadL + 4, wy - upDeflect * (1.08 - i * 0.08)
        );
        ctx.stroke();
        ctx.restore();
      }
      // Fast underfloor suction streamline
      ctx.save();
      ctx.setLineDash([14, 8]);
      ctx.lineDashOffset = -dashOff * 1.45;
      ctx.strokeStyle = rgbaFromHex('#38bdf8', hasAero ? 0.62 : 0.26);
      ctx.lineWidth = hasAero ? 1.5 : 1.05;
      ctx.beginPath();
      ctx.moveTo(roadL + roadW - 10, roadY - 5.5 * s);
      ctx.lineTo(carCx + 116 * s, roadY - 4.4 * s);
      ctx.lineTo(carCx - 86 * s, roadY - 3.6 * s + squat * 0.35);
      ctx.quadraticCurveTo(
        carCx - 134 * s, roadY - 14 * s,
        roadL + 10, roadY - (hasAero ? 16 + clA * 6.5 : 6) * s
      );
      ctx.stroke();
      ctx.restore();

      // Miniature inverted-wing Bernoulli inset
      if (!compact && hasAero) {
        const pInset = lab.toScreen(-0.25, 2.78);
        const iw = 104;
        const ih = 54;
        const ix = pInset.x - iw * 0.5;
        const iy = pInset.y;
        ctx.fillStyle = dark ? 'rgba(7,15,28,0.84)' : 'rgba(255,255,255,0.90)';
        ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.48);
        ctx.lineWidth = 1;
        rrect(ctx, ix, iy, iw, ih, 7);
        ctx.fill();
        ctx.stroke();
        richText(ctx, 'P_üst > P_alt', ix + iw * 0.5, iy + 9.5, `700 7.4px ${FONT_UI}`, toneColor('#38bdf8', dark));
        // Tiny airflow streaks around inverted airfoil (right -> left)
        ctx.strokeStyle = rgbaFromHex('#7dd3fc', 0.55);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(ix + 88, iy + 22);
        ctx.quadraticCurveTo(ix + 52, iy + 20, ix + 16, iy + 13);
        ctx.moveTo(ix + 88, iy + 27);
        ctx.quadraticCurveTo(ix + 50, iy + 39, ix + 16, iy + 20);
        ctx.stroke();
        // Inverted cambered airfoil profile
        const foilGrad = ctx.createLinearGradient(0, iy + 16, 0, iy + 34);
        foilGrad.addColorStop(0, '#7dd3fc');
        foilGrad.addColorStop(0.55, '#0ea5e9');
        foilGrad.addColorStop(1, '#0369a1');
        ctx.fillStyle = foilGrad;
        ctx.beginPath();
        ctx.moveTo(ix + 78, iy + 24.5);
        ctx.bezierCurveTo(ix + 58, iy + 23.5, ix + 39, iy + 21.5, ix + 24, iy + 16.5);
        ctx.bezierCurveTo(ix + 38, iy + 34.5, ix + 64, iy + 33.5, ix + 78, iy + 24.5);
        ctx.closePath();
        ctx.fill();
        drawArrowPx(ctx, ix + 52, iy + 31, ix + 52, iy + 48.5, '#38bdf8', 2.0, 4.5);
        richText(ctx, 'F_d', ix + 66, iy + 42, `700 7.4px ${FONT_MONO}`, toneColor('#38bdf8', dark));
      }

      // Multi-layer soft ambient-occlusion contact shadow
      drawContactShadow(ctx, carCx + 2 * s, roadY + 1.5, 134 * s, 4.4 * s, 0.52 + aeroFrac * 0.14);
      drawContactShadow(ctx, carCx, roadY + 0.5, 102 * s, 2.4 * s, 0.65);

      // Titanium skid-block sparks at high dry downforce speeds
      if (!isWet && clA >= 1.75 && r.vMax > 52) {
        const sparkInt = clamp((r.vMax - 52) / 36, 0.25, 1);
        ctx.save();
        for (let k = 0; k < 6; k++) {
          const ph = (t * 4.4 + k * 0.173) % 1;
          const sx0 = carCx - (52 + ph * 112 + (k % 3) * 14) * s;
          const sy0 = roadY - (1.8 + ph * ph * (12 + (k % 2) * 8) * s);
          const len = (8 + (1 - ph) * 11) * s;
          ctx.strokeStyle = rgbaFromHex(k % 2 === 0 ? '#fde047' : '#fb923c', (1 - ph) * 0.85 * sparkInt);
          ctx.lineWidth = (1.5 - ph * 0.8) * s;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx0, sy0);
          ctx.lineTo(sx0 - len, sy0 - ph * 3.8 * s);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Helper for spinning realistic open-wheel F1 tire (grounded at roadY)
      const spin = t * r.vMax * 0.95;
      const drawF1Wheel = (wx, wr, isRear) => {
        const wy = roadY - wr;
        ctx.save();
        ctx.translate(wx, wy);

        // Tire contact-patch flattening rim shadow
        ctx.fillStyle = 'rgba(2,6,23,0.72)';
        ctx.beginPath();
        ctx.ellipse(0, wr - 0.5 * s, wr * 0.58, 2.2 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        // Matte sculpted rubber sidewall radial volume
        const tireGrad = ctx.createRadialGradient(-wr * 0.22, -wr * 0.30, wr * 0.28, 0, 0, wr);
        tireGrad.addColorStop(0, '#334155');
        tireGrad.addColorStop(0.58, '#141a24');
        tireGrad.addColorStop(0.86, '#090d16');
        tireGrad.addColorStop(1, '#030712');
        ctx.fillStyle = tireGrad;
        ctx.beginPath();
        ctx.arc(0, 0, wr, 0, Math.PI * 2);
        ctx.fill();

        // Subtle curved upper rubber shoulder highlight
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.lineWidth = Math.max(0.9, 1.35 * s);
        ctx.beginPath();
        ctx.arc(0, 0, wr - 0.8 * s, -Math.PI * 0.82, -Math.PI * 0.18);
        ctx.stroke();

        // Wet tread shoulder blocks rotating along outer edge
        if (isWet) {
          ctx.save();
          ctx.rotate(spin);
          ctx.strokeStyle = 'rgba(56,189,248,0.28)';
          ctx.lineWidth = Math.max(0.8, 1.2 * s);
          for (let g = 0; g < 12; g++) {
            const ga = (g * Math.PI) / 6;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ga) * wr * 0.86, Math.sin(ga) * wr * 0.86);
            ctx.lineTo(Math.cos(ga + 0.08) * wr * 0.98, Math.sin(ga + 0.08) * wr * 0.98);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Pirelli-style twin compound sidewall stripe (broken arcs show spin cleanly)
        const bandColor = isWet ? '#38bdf8' : '#ef4444';
        ctx.save();
        ctx.rotate(spin);
        ctx.strokeStyle = bandColor;
        ctx.lineWidth = Math.max(1.2, 1.85 * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, wr * 0.77, 0.24, Math.PI - 0.24);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, wr * 0.77, Math.PI + 0.24, Math.PI * 2 - 0.24);
        ctx.stroke();
        ctx.strokeStyle = rgbaFromHex('#f8fafc', 0.45);
        ctx.lineWidth = Math.max(0.6, 0.85 * s);
        ctx.beginPath();
        ctx.arc(0, 0, wr * 0.77, -0.10, 0.10);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, wr * 0.77, Math.PI - 0.10, Math.PI + 0.10);
        ctx.stroke();
        ctx.restore();

        // Recessed 18-inch forged rim barrel
        const rimR = wr * 0.62;
        const rimGrad = ctx.createLinearGradient(-rimR, -rimR, rimR, rimR);
        rimGrad.addColorStop(0, '#64748b');
        rimGrad.addColorStop(0.5, '#1e293b');
        rimGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.arc(0, 0, rimR, 0, Math.PI * 2);
        ctx.fill();

        // Inner cavity + ventilated steel brake rotor disc (stationary)
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.arc(0, 0, rimR * 0.86, 0, Math.PI * 2);
        ctx.fill();
        const rotorR = rimR * 0.74;
        const heatAlpha = clamp((r.vMax - 40) / 80, 0, 0.32);
        const rotorGrad = ctx.createRadialGradient(0, 0, rotorR * 0.35, 0, 0, rotorR);
        rotorGrad.addColorStop(0, '#334155');
        rotorGrad.addColorStop(0.7, heatAlpha > 0.14 ? '#78716c' : '#64748b');
        rotorGrad.addColorStop(1, heatAlpha > 0.14 ? '#9a3412' : '#475569');
        ctx.fillStyle = rotorGrad;
        ctx.beginPath();
        ctx.arc(0, 0, rotorR, 0, Math.PI * 2);
        ctx.fill();

        // Fixed multi-piston brake caliper (stationary on inboard lower-rear quadrant)
        const calA0 = isRear ? -0.45 : Math.PI - 0.55;
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = Math.max(1.8, 3.1 * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, rotorR * 0.90, calA0, calA0 + 0.95);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(254,202,202,0.55)';
        ctx.lineWidth = Math.max(0.6, 0.85 * s);
        ctx.beginPath();
        ctx.arc(0, 0, rotorR * 0.95, calA0 + 0.15, calA0 + 0.80);
        ctx.stroke();

        // Spinning 5-twin (Y-spoke) forged alloy spokes + subtle velocity blur ring
        ctx.save();
        ctx.rotate(spin);
        for (let k = 0; k < 5; k++) {
          const baseA = (k * Math.PI * 2) / 5;
          for (const dA of [-0.14, 0.14]) {
            const aIn = baseA + dA * 0.55;
            const aOut = baseA + dA * 1.45;
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = Math.max(0.95, 1.55 * s);
            ctx.beginPath();
            ctx.moveTo(Math.cos(aIn) * rimR * 0.28, Math.sin(aIn) * rimR * 0.28);
            ctx.lineTo(Math.cos(aOut) * rimR * 0.88, Math.sin(aOut) * rimR * 0.88);
            ctx.stroke();
          }
        }
        ctx.restore();
        ctx.strokeStyle = 'rgba(226,232,240,0.38)';
        ctx.lineWidth = Math.max(0.8, 1.2 * s);
        ctx.beginPath();
        ctx.arc(0, 0, rimR * 0.91, 0, Math.PI * 2);
        ctx.stroke();

        // Anodized center-lock nut
        ctx.fillStyle = isRear ? '#b91c1c' : '#d97706';
        ctx.beginPath();
        ctx.arc(0, 0, rimR * 0.27, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, rimR * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(-rimR * 0.08, -rimR * 0.09, Math.max(0.7, 1.0 * s), 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      };

      // Wet-track rooster-tail water spray plume behind rear tire
      if (isWet) {
        ctx.save();
        for (let k = 0; k < 5; k++) {
          const ph = (t * 2.8 + k * 0.2) % 1;
          const mx = rWheelX - (18 + ph * 62) * s;
          const my = roadY - (9 + ph * (28 + aeroFrac * 18)) * s;
          const mr = (6 + ph * 14) * s;
          const mg = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
          mg.addColorStop(0, `rgba(186,230,253,${((1 - ph) * 0.34).toFixed(3)})`);
          mg.addColorStop(1, 'rgba(186,230,253,0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(mx, my, mr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // ---------- PHOTOREALISTIC AERODYNAMIC VEHICLE (sedan / GT3 / Formula 1) ----------
      const wingX = carCx - 127 * s;
      const wingBaseTop = roadY - (55 + clA * 4.6) * s;
      const carSpriteKey = (st.arac === 'sedan' || st.arac === 'gt_racecar' || st.arac === 'formula_car')
        ? st.arac
        : (clA <= 0.4 ? 'sedan' : clA <= 1.85 ? 'gt_racecar' : 'formula_car');
      const carSpriteW = carSpriteKey === 'formula_car' ? 302 * s : carSpriteKey === 'gt_racecar' ? 284 * s : 268 * s;
      const carSpriteDrawn = drawSimSprite(ctx, carSpriteKey, carCx + 5 * s, roadY + .5, carSpriteW, {
        maxH: 132 * s,
        anchorY: 'bottom',
        shadow: true,
        shadowBlur: 12,
        shadowOffsetY: 3
      });
      if (!carSpriteDrawn) {
      ctx.save();
      ctx.translate(carCx, roadY + squat);

      // Rear lower crash box, titanium central exhaust & FIA pulsing red LED rain light
      ctx.fillStyle = '#0f172a';
      rrect(ctx, -135 * s, -22 * s, 22 * s, 10.5 * s, 2.2 * s);
      ctx.fill();
      const exhGrad = ctx.createLinearGradient(0, -29 * s, 0, -23 * s);
      exhGrad.addColorStop(0, '#e2e8f0');
      exhGrad.addColorStop(0.5, '#64748b');
      exhGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = exhGrad;
      rrect(ctx, -130 * s, -27.5 * s, 14 * s, 5.2 * s, 1.5 * s);
      ctx.fill();
      const blink = isWet ? (Math.sin(t * 14) > -0.1 ? 1 : 0.32) : 0.78;
      ctx.fillStyle = rgbaFromHex('#ef4444', blink);
      rrect(ctx, -136.5 * s, -20.5 * s, 3.2 * s, 7.2 * s, 1 * s);
      ctx.fill();
      if (blink > 0.6) {
        const glowR = ctx.createRadialGradient(-136 * s, -17 * s, 0, -136 * s, -17 * s, 12 * s);
        glowR.addColorStop(0, rgbaFromHex('#ef4444', isWet ? 0.65 : 0.34));
        glowR.addColorStop(1, 'rgba(239,68,68,0)');
        ctx.fillStyle = glowR;
        ctx.beginPath();
        ctx.arc(-136 * s, -17 * s, 12 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rear dual-element inverted-airfoil wing (when clA > 0.05)
      const wyTop = -(55 + clA * 4.6) * s;
      if (hasAero) {
        // Far-side endplate depth silhouette
        ctx.fillStyle = '#070b14';
        ctx.beginPath();
        ctx.moveTo(-108 * s, wyTop + 2 * s);
        ctx.lineTo(-140 * s, wyTop - 4 * s);
        ctx.quadraticCurveTo(-144 * s, wyTop + 14 * s, -136 * s, -18 * s);
        ctx.lineTo(-118 * s, -18 * s);
        ctx.quadraticCurveTo(-117 * s, wyTop + 24 * s, -108 * s, wyTop + 2 * s);
        ctx.closePath();
        ctx.fill();

        // Curved swan-neck mounting pylon rising from rear spine
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = Math.max(2.0, 3.4 * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-103 * s, -30 * s);
        ctx.bezierCurveTo(-106 * s, wyTop + 8 * s, -110 * s, wyTop - 5 * s, -120 * s, wyTop + 1.5 * s);
        ctx.stroke();

        // Lower beam wing airfoil
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.moveTo(-116 * s, -27.5 * s);
        ctx.quadraticCurveTo(-125 * s, -29.5 * s, -134 * s, -34 * s);
        ctx.quadraticCurveTo(-125 * s, -24.5 * s, -116 * s, -27.5 * s);
        ctx.closePath();
        ctx.fill();

        // Near-side sculpted carbon rear endplate with scalloped lower edge & aero louvres
        const epGrad = ctx.createLinearGradient(-114 * s, wyTop, -142 * s, -19 * s);
        epGrad.addColorStop(0, '#1e293b');
        epGrad.addColorStop(0.55, '#0f172a');
        epGrad.addColorStop(1, '#090d16');
        ctx.fillStyle = epGrad;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = Math.max(0.7, 0.95 * s);
        ctx.beginPath();
        ctx.moveTo(-112 * s, wyTop + 4 * s);
        ctx.quadraticCurveTo(-114 * s, wyTop - 2 * s, -124 * s, wyTop - 3 * s);
        ctx.lineTo(-142 * s, wyTop - 4 * s);
        ctx.quadraticCurveTo(-146 * s, wyTop + 12 * s, -138 * s, -17 * s);
        ctx.lineTo(-126 * s, -17 * s);
        ctx.quadraticCurveTo(-125 * s, wyTop + 26 * s, -115 * s, wyTop + 18 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crimson livery trim along endplate rear edge + 3 vortex cutout louvres
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = Math.max(1.0, 1.65 * s);
        ctx.beginPath();
        ctx.moveTo(-141.5 * s, wyTop - 2 * s);
        ctx.quadraticCurveTo(-144.8 * s, wyTop + 11 * s, -137.8 * s, -19 * s);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(148,163,184,0.52)';
        ctx.lineWidth = Math.max(0.7, 0.95 * s);
        for (let lv = 0; lv < 3; lv++) {
          const ly = -23 * s - lv * 4.2 * s;
          ctx.beginPath();
          ctx.moveTo(-136 * s, ly);
          ctx.lineTo(-129 * s, ly + 2.2 * s);
          ctx.stroke();
        }

        // Inverted-airfoil mainplane & hinged DRS upper flap clearly highlighted in cyan
        ctx.save();
        ctx.translate(-117 * s, wyTop + 9.5 * s);
        const flapGrad = ctx.createLinearGradient(0, -14 * s, -26 * s, 5 * s);
        flapGrad.addColorStop(0, '#bae6fd');
        flapGrad.addColorStop(0.45, '#38bdf8');
        flapGrad.addColorStop(1, '#0284c7');
        // Fixed inverted lower mainplane
        ctx.fillStyle = flapGrad;
        ctx.beginPath();
        ctx.moveTo(4 * s, 1 * s);
        ctx.quadraticCurveTo(-6 * s, 0.5 * s, -16 * s, -3.2 * s);
        ctx.quadraticCurveTo(-6 * s, 6.2 * s, 4 * s, 1 * s);
        ctx.closePath();
        ctx.fill();
        // Pivoting upper DRS flap rotating upward at trailing edge with clA
        ctx.save();
        ctx.translate(-11 * s, -4.5 * s);
        ctx.rotate(0.14 + aeroFrac * 0.42);
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = Math.max(0.55, 0.7 * s);
        ctx.beginPath();
        ctx.moveTo(4 * s, 0.5 * s);
        ctx.quadraticCurveTo(-7 * s, -1.2 * s, -(15 + aeroFrac * 5.5) * s, -5.2 * s);
        ctx.quadraticCurveTo(-6 * s, 3.8 * s, 4 * s, 0.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.restore();
      }

      // Vertical dorsal shark fin
      const finGrad = ctx.createLinearGradient(-34 * s, -60 * s, -108 * s, -29 * s);
      finGrad.addColorStop(0, '#b91c1c');
      finGrad.addColorStop(0.58, '#450a0a');
      finGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = finGrad;
      ctx.beginPath();
      ctx.moveTo(-29 * s, -59.5 * s);
      ctx.lineTo(-101 * s, -45.5 * s);
      ctx.quadraticCurveTo(-106 * s, -44 * s, -108 * s, -31 * s);
      ctx.lineTo(-42 * s, -44 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(248,250,252,0.42)';
      ctx.lineWidth = Math.max(0.7, 1.0 * s);
      ctx.beginPath();
      ctx.moveTo(-30 * s, -59 * s);
      ctx.lineTo(-100.5 * s, -45.2 * s);
      ctx.stroke();

      // Broadcast T-cam mast & twin-lens pod atop airbox
      ctx.fillStyle = '#0f172a';
      rrect(ctx, -25.5 * s, -68 * s, 4.4 * s, 9 * s, 1.2 * s);
      ctx.fill();
      rrect(ctx, -31.5 * s, -69.5 * s, 15.5 * s, 3.6 * s, 1.3 * s);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      rrect(ctx, -29.5 * s, -68.9 * s, 11.5 * s, 1.6 * s, 0.6 * s);
      ctx.fill();

      // Open cockpit dark recess, padded headrest bolster & driver helmet + visor
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.moveTo(-20 * s, -44 * s);
      ctx.lineTo(24 * s, -31 * s);
      ctx.lineTo(18 * s, -26 * s);
      ctx.lineTo(-24 * s, -28 * s);
      ctx.closePath();
      ctx.fill();
      // Padded Nomex headrest collar
      ctx.fillStyle = '#1e293b';
      rrect(ctx, -24 * s, -45.5 * s, 13 * s, 7.2 * s, 3 * s);
      ctx.fill();

      // Driver full-face racing helmet
      const hx = 1.5 * s;
      const hy = -41.5 * s;
      const hr = 8.9 * s;
      const helmGrad = ctx.createRadialGradient(hx - 2.6 * s, hy - 3.4 * s, 1.2 * s, hx, hy, hr);
      helmGrad.addColorStop(0, '#ffffff');
      helmGrad.addColorStop(0.58, '#e2e8f0');
      helmGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = helmGrad;
      ctx.beginPath();
      ctx.ellipse(hx, hy, hr * 1.07, hr * 0.96, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = Math.max(1.1, 1.8 * s);
      ctx.beginPath();
      ctx.moveTo(hx - hr * 0.92, hy - 0.8 * s);
      ctx.quadraticCurveTo(hx - 1 * s, hy - 6.2 * s, hx + hr * 0.55, hy - 5.2 * s);
      ctx.stroke();
      // Iridescent dark tinted visor
      const visGrad = ctx.createLinearGradient(hx + 0.5 * s, hy - 4 * s, hx + hr, hy + 2.5 * s);
      visGrad.addColorStop(0, '#020617');
      visGrad.addColorStop(0.52, '#0369a1');
      visGrad.addColorStop(0.78, '#38bdf8');
      visGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = visGrad;
      ctx.beginPath();
      ctx.moveTo(hx + 1.2 * s, hy - 3.6 * s);
      ctx.quadraticCurveTo(hx + hr * 0.96, hy - 4.2 * s, hx + hr * 1.04, hy + 0.4 * s);
      ctx.lineTo(hx + hr * 0.72, hy + 3.0 * s);
      ctx.quadraticCurveTo(hx + 2.8 * s, hy + 1.8 * s, hx + 1.2 * s, hy - 3.6 * s);
      ctx.closePath();
      ctx.fill();
      // Visor specular glint
      ctx.strokeStyle = 'rgba(255,255,255,0.78)';
      ctx.lineWidth = Math.max(0.65, 0.95 * s);
      ctx.beginPath();
      ctx.moveTo(hx + 3.2 * s, hy - 2.3 * s);
      ctx.lineTo(hx + hr * 0.78, hy - 1.5 * s);
      ctx.stroke();

      // Main metallic crimson monocoque, tapered nose cone & muscular engine cover
      const bodyGrad = ctx.createLinearGradient(0, -60 * s, 0, -10 * s);
      bodyGrad.addColorStop(0, '#f87171');
      bodyGrad.addColorStop(0.24, '#ef4444');
      bodyGrad.addColorStop(0.58, '#dc2626');
      bodyGrad.addColorStop(0.86, '#991b1b');
      bodyGrad.addColorStop(1, '#450a0a');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = Math.max(0.8, 1.05 * s);
      ctx.beginPath();
      ctx.moveTo(143 * s, -12.8 * s);
      ctx.bezierCurveTo(124 * s, -17.5 * s, 88 * s, -24.5 * s, 54 * s, -29.2 * s);
      ctx.bezierCurveTo(38 * s, -31.2 * s, 26 * s, -32.2 * s, 17 * s, -31.8 * s);
      ctx.quadraticCurveTo(10 * s, -30.5 * s, 4 * s, -33.2 * s);
      ctx.lineTo(-10 * s, -33.5 * s);
      ctx.lineTo(-16 * s, -44.5 * s);
      ctx.bezierCurveTo(-18 * s, -54.5 * s, -21 * s, -60 * s, -29 * s, -60 * s);
      ctx.bezierCurveTo(-48 * s, -57.5 * s, -72 * s, -48.5 * s, -102 * s, -34.5 * s);
      ctx.quadraticCurveTo(-117 * s, -28 * s, -125 * s, -22.5 * s);
      ctx.lineTo(-124 * s, -13.5 * s);
      ctx.lineTo(-88 * s, -9.5 * s);
      ctx.lineTo(66 * s, -10.5 * s);
      ctx.quadraticCurveTo(112 * s, -11.2 * s, 140 * s, -9.8 * s);
      ctx.quadraticCurveTo(145 * s, -10.4 * s, 143 * s, -12.8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Recessed triangular/oval airbox roll-hoop intake
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.ellipse(-18.2 * s, -53.2 * s, 4.4 * s, 5.4 * s, 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248,250,252,0.45)';
      ctx.lineWidth = Math.max(0.65, 0.85 * s);
      ctx.stroke();

      // Flowing white & obsidian racing livery accent stripe
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = Math.max(1.2, 2.0 * s);
      ctx.beginPath();
      ctx.moveTo(132 * s, -12.4 * s);
      ctx.bezierCurveTo(96 * s, -18.5 * s, 58 * s, -24.5 * s, 28 * s, -27.5 * s);
      ctx.moveTo(-26 * s, -54.2 * s);
      ctx.bezierCurveTo(-50 * s, -49.5 * s, -78 * s, -39.5 * s, -114 * s, -24.5 * s);
      ctx.stroke();

      // Glossy top clearcoat specular highlight ribbon
      ctx.strokeStyle = 'rgba(255,255,255,0.48)';
      ctx.lineWidth = Math.max(1.0, 1.55 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(135 * s, -14.2 * s);
      ctx.bezierCurveTo(108 * s, -20.2 * s, 72 * s, -26.8 * s, 34 * s, -30.2 * s);
      ctx.moveTo(-27 * s, -58.2 * s);
      ctx.bezierCurveTo(-48 * s, -55.4 * s, -72 * s, -46.5 * s, -98 * s, -34.2 * s);
      ctx.stroke();

      // Deeply sculpted undercut sidepod body
      const podGrad = ctx.createLinearGradient(0, -35.5 * s, 0, -10 * s);
      podGrad.addColorStop(0, '#fca5a5');
      podGrad.addColorStop(0.20, '#ef4444');
      podGrad.addColorStop(0.56, '#b91c1c');
      podGrad.addColorStop(0.84, '#5c0c0c');
      podGrad.addColorStop(1, '#1e0808');
      ctx.fillStyle = podGrad;
      ctx.beginPath();
      ctx.moveTo(35 * s, -33.2 * s);
      ctx.bezierCurveTo(12 * s, -36 * s, -26 * s, -35.5 * s, -58 * s, -29.2 * s);
      ctx.quadraticCurveTo(-78 * s, -25.2 * s, -91 * s, -18.5 * s);
      ctx.lineTo(-86 * s, -11.5 * s);
      ctx.bezierCurveTo(-56 * s, -11.8 * s, -12 * s, -12.2 * s, 26 * s, -14.2 * s);
      ctx.bezierCurveTo(22 * s, -21.5 * s, 26 * s, -29.2 * s, 35 * s, -33.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.65)';
      ctx.lineWidth = Math.max(0.65, 0.85 * s);
      ctx.stroke();

      // Lower sidepod aerodynamic undercut shadow cave
      const ucGrad = ctx.createLinearGradient(0, -16 * s, 0, -9.5 * s);
      ucGrad.addColorStop(0, 'rgba(9,13,22,0.86)');
      ucGrad.addColorStop(1, 'rgba(9,13,22,0.22)');
      ctx.fillStyle = ucGrad;
      ctx.beginPath();
      ctx.moveTo(30 * s, -14.8 * s);
      ctx.bezierCurveTo(4 * s, -16.8 * s, -34 * s, -16.2 * s, -66 * s, -12.5 * s);
      ctx.lineTo(-68 * s, -9.8 * s);
      ctx.lineTo(38 * s, -9.8 * s);
      ctx.closePath();
      ctx.fill();

      // Forward-facing beveled carbon radiator intake mouth + internal cooling louvers
      ctx.fillStyle = '#070b14';
      ctx.beginPath();
      ctx.moveTo(35.5 * s, -33 * s);
      ctx.quadraticCurveTo(41.5 * s, -31.5 * s, 40 * s, -22.2 * s);
      ctx.quadraticCurveTo(37.5 * s, -18.5 * s, 28.5 * s, -18.2 * s);
      ctx.quadraticCurveTo(25.5 * s, -25.8 * s, 35.5 * s, -33 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(203,213,225,0.36)';
      ctx.lineWidth = Math.max(0.65, 0.85 * s);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(100,116,139,0.5)';
      ctx.lineWidth = Math.max(0.55, 0.7 * s);
      for (let rb = 0; rb < 3; rb++) {
        const rby = -29 * s + rb * 3.4 * s;
        ctx.beginPath();
        ctx.moveTo(29.8 * s, rby);
        ctx.lineTo(39.0 * s, rby);
        ctx.stroke();
      }

      // Upper sidepod engine cooling gill vents
      ctx.strokeStyle = 'rgba(15,23,42,0.78)';
      ctx.lineWidth = Math.max(0.9, 1.35 * s);
      for (let g = 0; g < 6; g++) {
        const gx = 6 * s - g * 6.8 * s;
        const gy = -32.6 * s + g * 0.45 * s;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 3.6 * s, gy + 3.0 * s);
        ctx.stroke();
      }

      // Sidepod crisp longitudinal racing accent & class number "11"
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = Math.max(0.85, 1.25 * s);
      ctx.beginPath();
      ctx.moveTo(22 * s, -22.2 * s);
      ctx.quadraticCurveTo(-22 * s, -23.5 * s, -66 * s, -18.0 * s);
      ctx.stroke();
      if (!compact) {
        ctx.save();
        ctx.fillStyle = 'rgba(248,250,252,0.92)';
        ctx.font = `italic 800 ${Math.round(10.5 * s)}px ${FONT_UI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('11', -52 * s, -41.5 * s);
        ctx.restore();
      }

      // Sculpted carbon-fiber floor plank, bargeboard vane & upward-swept Venturi diffuser
      const floorGrad = ctx.createLinearGradient(0, -13 * s, 0, -6.5 * s);
      floorGrad.addColorStop(0, '#334155');
      floorGrad.addColorStop(0.45, '#0f172a');
      floorGrad.addColorStop(1, '#020617');
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.moveTo(58 * s, -10.8 * s);
      ctx.lineTo(-86 * s, -10.2 * s);
      ctx.quadraticCurveTo(-108 * s, -12.4 * s, -129 * s, -20.2 * s);
      ctx.lineTo(-129 * s, -15.4 * s);
      ctx.quadraticCurveTo(-108 * s, -8.2 * s, -86 * s, -6.6 * s);
      ctx.lineTo(52 * s, -7.0 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      rrect(ctx, -86 * s, -10.2 * s, 140 * s, 3.6 * s, 1.2 * s);
      ctx.fill();
      // Floor edge cyan aero highlight strip
      if (hasAero) {
        ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.65);
        ctx.lineWidth = Math.max(0.7, 1.0 * s);
        ctx.beginPath();
        ctx.moveTo(46 * s, -7.1 * s);
        ctx.lineTo(-85 * s, -7.1 * s);
        ctx.stroke();
      }
      // Vertical bargeboard vortex fence ahead of sidepod
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(41 * s, -10 * s);
      ctx.lineTo(49 * s, -10 * s);
      ctx.lineTo(45 * s, -22.5 * s);
      ctx.lineTo(39 * s, -20.5 * s);
      ctx.closePath();
      ctx.fill();

      // Rearview aero mirror
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = Math.max(0.8, 1.2 * s);
      ctx.beginPath();
      ctx.moveTo(23 * s, -32 * s);
      ctx.lineTo(26 * s, -37.8 * s);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      rrect(ctx, 21.5 * s, -40.2 * s, 9.2 * s, 3.4 * s, 1.4 * s);
      ctx.fill();

      // Titanium/carbon Halo cockpit safety hoop (two-pass metallic stroke)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = Math.max(2.4, 3.7 * s);
      ctx.beginPath();
      ctx.moveTo(27.5 * s, -31.5 * s);
      ctx.bezierCurveTo(21 * s, -46.5 * s, 10 * s, -53.2 * s, -16.5 * s, -46.2 * s);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(148,163,184,0.68)';
      ctx.lineWidth = Math.max(0.75, 1.05 * s);
      ctx.beginPath();
      ctx.moveTo(26.5 * s, -32.6 * s);
      ctx.bezierCurveTo(20.5 * s, -46.2 * s, 10 * s, -52.5 * s, -15.5 * s, -46.0 * s);
      ctx.stroke();

      // Exposed carbon double-wishbone front & rear suspension (pivots cleanly against squat)
      const fHubY = -fWheelR - squat;
      const rHubY = -rWheelR - squat;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = Math.max(1.2, 2.0 * s);
      ctx.beginPath();
      // Front upper/lower wishbone + pushrod
      ctx.moveTo(64 * s, -24.5 * s); ctx.lineTo(94 * s, fHubY - 4.5 * s);
      ctx.moveTo(68 * s, -12.5 * s); ctx.lineTo(94 * s, fHubY + 5.0 * s);
      ctx.moveTo(58 * s, -26.5 * s); ctx.lineTo(94 * s, fHubY + 2.0 * s);
      // Rear upper/lower wishbone + pullrod
      ctx.moveTo(-68 * s, -25.5 * s); ctx.lineTo(-90 * s, rHubY - 5.0 * s);
      ctx.moveTo(-72 * s, -12.0 * s); ctx.lineTo(-90 * s, rHubY + 5.5 * s);
      ctx.moveTo(-114 * s, -22.5 * s); ctx.lineTo(-90 * s, rHubY - 3.0 * s);
      ctx.stroke();

      // Multi-element front aero wing assembly
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(128 * s, -12.8 * s, 3.6 * s, 6.2 * s);
      ctx.fillRect(137 * s, -12.2 * s, 3.2 * s, 5.6 * s);
      // Low flat ground-effect carbon mainplane
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(152 * s, -6.2 * s);
      ctx.lineTo(118 * s, -7.2 * s);
      ctx.lineTo(120 * s, -10.2 * s);
      ctx.lineTo(150 * s, -8.5 * s);
      ctx.closePath();
      ctx.fill();
      if (hasAero) {
        const fwLift = (3.4 + aeroFrac * 3.8) * s;
        // Twin stacked cyan-accented front aero cascade flaps
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.moveTo(146 * s, -8.4 * s);
        ctx.quadraticCurveTo(133 * s, -10.4 * s, 121 * s, -12.0 * s - fwLift * 0.55);
        ctx.lineTo(123 * s, -9.2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(142 * s, -9.8 * s);
        ctx.quadraticCurveTo(130 * s, -12.2 * s - fwLift * 0.4, 118.5 * s, -13.6 * s - fwLift);
        ctx.lineTo(121 * s, -11.4 * s - fwLift * 0.45);
        ctx.closePath();
        ctx.fill();
        // Curved carbon front wing endplate with crimson diveplane accent
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.moveTo(147 * s, -5.8 * s);
        ctx.lineTo(122 * s, -6.2 * s);
        ctx.lineTo(124 * s, -16.2 * s - fwLift * 0.72);
        ctx.quadraticCurveTo(139 * s, -14.8 * s, 147 * s, -5.8 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = Math.max(0.85, 1.3 * s);
        ctx.beginPath();
        ctx.moveTo(146.2 * s, -6.5 * s);
        ctx.quadraticCurveTo(138.5 * s, -14.2 * s, 124.2 * s, -15.8 * s - fwLift * 0.72);
        ctx.stroke();
      }

      ctx.restore(); // End sprung chassis

      // Grounded front & rear open-wheel slicks (fallback)
      drawF1Wheel(rWheelX, rWheelR, true);
      drawF1Wheel(fWheelX, fWheelR, false);
      }

      // Free-body force vectors (mg, F_d, N)
      const fScale = 2.5;
      const mgPx = clamp((mass * G / 1000) * fScale, 20, 56);
      const fdPx = clamp((r.downforceN / 1000) * fScale, 0, 75);
      const nPx = clamp((r.normalN / 1000) * fScale, 24, 98);
      drawArrowPx(ctx, carCx - 8 * s, roadY - 19 * s, carCx - 8 * s, roadY - 19 * s + mgPx, '#f59e0b', 3.0, 6.8);
      if (fdPx > 4) {
        const fx = carCx - 122 * s;
        const fTipY = wingBaseTop + squat - 4 * s;
        drawArrowPx(ctx, fx, Math.max(46, fTipY - fdPx), fx, fTipY, '#38bdf8', 3.0, 6.8);
        const fdW = lab.toWorld(fx, Math.max(46, fTipY - fdPx - 12));
        lab.queueLabel(`F_d = ${fmt(r.downforceN / 1000, 1)} kN`, fdW.x, fdW.y, { color: toneColor('#38bdf8', dark), size: 10, bold: true });
      }
      const nxArr = carCx + 18 * s;
      drawArrowPx(ctx, nxArr, roadY, nxArr, Math.max(48, roadY - nPx), '#22c55e', 3.0, 6.8);
      const nW = lab.toWorld(nxArr + 6, Math.max(54, roadY - nPx + 6));
      lab.queueLabel(`N = ${fmt(r.normalN / 1000, 1)} kN`, nW.x + 0.85, nW.y, { color: toneColor('#22c55e', dark), size: 10, bold: true });
      const mgW = lab.toWorld(carCx - 8 * s, roadY + mgPx);
      lab.queueLabel(`Ağırlık ${fmt((mass * G) / 1000, 1)} kN`, mgW.x, mgW.y - 0.35, { color: toneColor('#f59e0b', dark), size: 10, bold: true });

      const wingHandleW = lab.toWorld(wingX, wingBaseTop);
      lab.registerHandle('clA', wingHandleW.x, wingHandleW.y, (_wx, wy) => {
        const newClA = (wy + 0.25) * 1.1;
        st.clA = clamp(Math.round(newClA * 4) / 4, 0, 3.0);
      }, { color: '#38bdf8', radius: 9, hint: `Kanat ayarı ${fmt(clA, 2)} m²` });

      // ---------- RIGHT: Top-down Circular Racetrack + Analog Speed Gauge ----------
      const pTrackC = lab.toScreen(4.35, 1.35);
      const tcx = pTrackC.x;
      const tcy = pTrackC.y;
      const maxR = lab.scale * 1.45;
      const tR = clamp(maxR * (0.58 + (radius / 100) * 0.42), 30, maxR);
      const trackW = clamp(tR * 0.30, 14, 22);

      ctx.fillStyle = dark ? 'rgba(20,83,45,0.28)' : 'rgba(74,222,128,0.22)';
      ctx.beginPath(); ctx.arc(tcx, tcy, tR + trackW * 0.9, 0, Math.PI * 2); ctx.fill();

      const segs = 24;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        ctx.strokeStyle = i % 2 === 0 ? '#ef4444' : '#f8fafc';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(tcx, tcy, tR - trackW * 0.55, a0, a1); ctx.stroke();
        ctx.beginPath(); ctx.arc(tcx, tcy, tR + trackW * 0.55, a0, a1); ctx.stroke();
      }

      ctx.strokeStyle = isWet ? '#1e3a5f' : (dark ? '#334155' : '#475569');
      ctx.lineWidth = trackW;
      ctx.beginPath(); ctx.arc(tcx, tcy, tR, 0, Math.PI * 2); ctx.stroke();

      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(248,250,252,0.36)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(tcx, tcy, tR, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      const omega = r.vMax / (radius * 0.55);
      const ang = t * omega;
      const px = tcx + Math.cos(ang) * tR;
      const py = tcy + Math.sin(ang) * tR;

      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.42)' : 'rgba(51,65,85,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(tcx, tcy); ctx.lineTo(px, py); ctx.stroke();
      ctx.restore();
      drawBrassPin(ctx, tcx, tcy, 3.2, 'steel');

      ctx.strokeStyle = rgbaFromHex('#f59e0b', 0.45);
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(tcx, tcy, tR, ang - 0.85, ang); ctx.stroke();

      const txDir = -Math.sin(ang);
      const tyDir = Math.cos(ang);
      const vArrow = clamp(22 + r.vMax * 0.34, 22, 42);
      const fcArrow = clamp(14 + r.latG * 16, 16, Math.max(18, tR - 8));
      drawArrowPx(ctx, px, py, px + txDir * vArrow, py + tyDir * vArrow, '#f59e0b', 2.4, 5.8);
      drawArrowPx(ctx, px, py, px - Math.cos(ang) * fcArrow, py - Math.sin(ang) * fcArrow, '#ef4444', 2.7, 6.4);

      // Detailed top-down Formula 1 car icon aligned along tangent
      const ts = clamp(trackW / 15.5, 0.92, 1.38);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang + Math.PI * 0.5);
      ctx.scale(ts, ts);
      // Soft drop shadow
      ctx.fillStyle = 'rgba(2,6,23,0.42)';
      ctx.beginPath(); ctx.ellipse(0, 1.2, 14.5, 6.2, 0, 0, Math.PI * 2); ctx.fill();
      // Suspension axles
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(8.2, -5.6); ctx.lineTo(8.2, 5.6);
      ctx.moveTo(-7.6, -5.8); ctx.lineTo(-7.6, 5.8);
      ctx.stroke();
      // Four wide open wheels
      const wheelSpecs = [[8.2, -5.7, 4.4, 2.3], [8.2, 3.4, 4.4, 2.3], [-7.6, -6.1, 4.9, 2.8], [-7.6, 3.3, 4.9, 2.8]];
      for (const [wx0, wy0, ww, wh] of wheelSpecs) {
        ctx.fillStyle = '#090d16';
        rrect(ctx, wx0 - ww * 0.5, wy0, ww, wh, 0.9);
        ctx.fill();
        ctx.fillStyle = isWet ? '#38bdf8' : '#ef4444';
        ctx.fillRect(wx0 - ww * 0.28, wy0 < 0 ? wy0 + 0.35 : wy0 + wh - 0.85, ww * 0.56, 0.5);
      }
      // Carbon floor edge
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(4.2, -4.3); ctx.lineTo(-9.5, -4.0); ctx.lineTo(-10.8, -2.1);
      ctx.lineTo(-10.8, 2.1); ctx.lineTo(-9.5, 4.0); ctx.lineTo(4.2, 4.3);
      ctx.closePath();
      ctx.fill();
      // Swept sculpted crimson hourglass body + tapered nose cone
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = 'rgba(255,255,255,0.62)';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(13.8, 0);
      ctx.quadraticCurveTo(9.5, -1.6, 4.8, -2.0);
      ctx.quadraticCurveTo(2.4, -4.3, -1.5, -4.0);
      ctx.quadraticCurveTo(-5.8, -3.5, -10.8, -1.3);
      ctx.lineTo(-10.8, 1.3);
      ctx.quadraticCurveTo(-5.8, 3.5, -1.5, 4.0);
      ctx.quadraticCurveTo(2.4, 4.3, 4.8, 2.0);
      ctx.quadraticCurveTo(9.5, 1.6, 13.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crisp centerline white livery stripe
      ctx.strokeStyle = 'rgba(248,250,252,0.82)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(11.8, 0); ctx.lineTo(3.4, 0);
      ctx.moveTo(-3.4, 0); ctx.lineTo(-9.8, 0);
      ctx.stroke();
      // Cockpit tub, white helmet & dark Y-Halo
      ctx.fillStyle = '#090d16';
      ctx.beginPath(); ctx.ellipse(0.4, 0, 3.2, 1.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(-0.2, 0, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(3.1, 0); ctx.lineTo(1.2, 0);
      ctx.moveTo(1.2, 0); ctx.quadraticCurveTo(0.2, -1.4, -1.3, -1.2);
      ctx.moveTo(1.2, 0); ctx.quadraticCurveTo(0.2, 1.4, -1.3, 1.2);
      ctx.stroke();
      // Front wing
      ctx.fillStyle = hasAero ? '#38bdf8' : '#1e293b';
      ctx.beginPath();
      ctx.moveTo(14.6, -0.8); ctx.lineTo(12.0, -5.8); ctx.lineTo(10.6, -5.5);
      ctx.lineTo(11.8, 0); ctx.lineTo(10.6, 5.5); ctx.lineTo(12.0, 5.8); ctx.lineTo(14.6, 0.8);
      ctx.closePath();
      ctx.fill();
      // Rear wing + endplates
      if (hasAero) {
        ctx.fillStyle = '#0ea5e9';
        rrect(ctx, -14.2, -5.1, 3.1, 10.2, 0.7);
        ctx.fill();
        ctx.fillStyle = '#090d16';
        ctx.fillRect(-14.5, -5.5, 3.7, 0.9);
        ctx.fillRect(-14.5, 4.6, 3.7, 0.9);
      }
      ctx.restore();

      richText(ctx, 'F_s', px - Math.cos(ang) * (fcArrow + 10), py - Math.sin(ang) * (fcArrow + 10), `700 8px ${FONT_MONO}`, toneColor('#ef4444', dark));
      richText(ctx, 'v⃗', px + txDir * (vArrow + 9), py + tyDir * (vArrow + 9), `700 8.2px ${FONT_MONO}`, toneColor('#f59e0b', dark));

      lab.drawAnalogGauge(4.35, -1.95, 1.25, r.vMaxKmh, 340, 'Güvenli Viraj Hızı', 'km/h', '#ef4444', false);

      drawStagePill(lab, 'top', `${isWet ? 'Islak Pist' : 'Kuru Pist'} · r = ${fmt(radius, 0)} m · μ_s = ${fmt(mu, 2)} · Yanal İvme: ${fmt(r.latG, 2)} g`, '#ef4444', dark, { fontSize: 9.8, height: 21, mono: true });
      drawStagePill(lab, 'bottom', `Aero Kazancı: +${fmt(r.gainKmh, 1)} km/h  ·  F_d = ${fmt(r.downforceN / 1000, 2)} kN`, '#38bdf8', dark, { fontSize: 9.4, height: 20, mono: true });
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
    title: 'Metal Dedektörü ve Girdap Akımı',
    formula: 'ε = −ΔΦ/Δt  |  Sinyal ∝ f·σ / r⁶ (uzak alanda)',
    skill: 'FBAB12 • Faraday İndüksiyonu ve Girdap Akımıyla Metal Ayrımı Yapma',
    outcome: 'Metal dedektörlerinin değişken manyetik alanla gömülü iletkende girdap akımları oluşturarak ikincil indüksiyon sinyali algılamasını modeller.',
    context: 'Arama başlığındaki verici bobin alternatif akımla toprağa değişken manyetik alan gönderir. İletken cevherde oluşan girdap akımları Lenz yasası gereği zıt bir alan üreterek alıcı bobinde gerilim indükler.',
    guide: [
      'Hedefe tam dik konumda (x = 0 cm) akı değişimi en büyük olduğu için alıcı bobin sinyali keskin bir tepe (pik) verir.',
      'Yarı-statik dipol–dipol etkileşiminde hem giden birincil alan (B₁) hem dönen ikincil alan (B₂) uzak alanda r⁻³ ile zayıfladığından toplam sinyal (a²/(r² + a²))³ ≈ r⁻⁶ hızıyla çok keskin düşer (bobin yarıçapı a = 11 cm).',
      'İletkendeki girdap akımı RL devresi gibi davranır; faz kayması φ = arctan(ωL/R) yüksek iletkenlikli metallerde (bakır, gümüş) büyüyerek hedef ayrımı sağlar.'
    ],
    steps: [
      'Tahmin Et: Dedektör başlığını gömülü metalin üzerinden soldan sağa kaydırırken sinyal hangi konumda en güçlü olur ve derinlik arttıkça sinyal nasıl değişir?',
      'Gözle: Derinliği 8 santimetreden 18 santimetreye çıkarıp aynı konumda aldığın iki sinyali karşılaştır.',
      'Açıkla: İletkenliği 1,5 (mineral) ile 9,0 (bakır/gümüş) arasında değiştirerek faz ayrım kadranındaki geçişin metal ayrımını nasıl sağladığını açıkla.'
    ],
    misconception: 'Metal dedektörlerinin yalnızca mıknatısın çektiği demir gibi ferromanyetik metalleri algılayabildiğini veya sinyalin derinlikle 1/r gibi yavaş azaldığını sanmak.',
    boundary: 'Homojen, manyetik olmayan kuru toprakta küçük küresel iletken hedef ve a = 11 cm arama bobini için düzenlileştirilmiş dipol–dipol indüksiyon yasası (uzakta ~ r⁻⁶) ve RL faz kayması φ = arctan(ωL/R) kullanılır.',
    legend: [
      { color: '#38bdf8', label: 'Birincil manyetik alan (B₁)' },
      { color: '#f59e0b', label: 'Girdap akımı (Foucault)' },
      { color: '#22c55e', label: 'Geri dönen ikincil alan (B₂)' }
    ],
    controls: [
      { id: 'scanX', label: 'Başlık konumu', min: -30, max: 30, step: 1, default: 0, unit: 'cm' },
      { id: 'depth', label: 'Hedef derinliği', min: 4, max: 25, step: 1, default: 10, unit: 'cm' },
      { id: 'freqKHz', label: 'Bobin frekansı', min: 4, max: 24, step: 1, default: 12, unit: 'kHz' },
      { id: 'condIdx', label: 'İletkenlik indeksi', min: 1, max: 10, step: 0.5, default: 8, unit: '' }
    ],
    presets: [
      { label: 'Sığ Bakır Cevheri', values: { scanX: 0, depth: 8, freqKHz: 14, condIdx: 9 } },
      { label: 'Derin Çelik Parça', values: { scanX: 0, depth: 18, freqKHz: 10, condIdx: 4.5 } },
      { label: 'Mineral Zemin', values: { scanX: 0, depth: 9, freqKHz: 12, condIdx: 1.5 } },
      { label: 'Kenar Taraması', values: { scanX: 14, depth: 10, freqKHz: 12, condIdx: 8 } }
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
    update() {},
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
        note: `Faz açısı ${r.targetName}. Uzaklığı değiştirip sinyali karşılaştır.`,
        plot: {
          title: 'Yatay Tarama Boyunca İndüksiyon Sinyali',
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
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'electricity' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const scanX = clamp(st.scanX ?? 0, -30, 30);
      const depth = clamp(st.depth ?? 10, 4, 25);
      const freqKHz = clamp(st.freqKHz ?? 12, 4, 24);
      const condIdx = clamp(st.condIdx ?? 8, 1, 10);
      const r = solveMetalDetector(scanX, depth, freqKHz, condIdx);
      const t = st.t || 0;
      const detected = r.signalMv > 10;

      // Open-stage soil cutaway below y = 0.25 world
      const pSoil = lab.toScreen(0, 0.25);
      const soilY = pSoil.y;
      const soilH = lab.height - soilY;

      // Yüzey tarama referans kazıkları
      ctx.save();
      for (const mx of [-5.5, 5.5]) {
        const pm = lab.toScreen(mx, 0.25);
        ctx.fillStyle = '#475569';
        ctx.fillRect(pm.x - 3, pm.y - 22, 6, 22);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(pm.x - 5, pm.y - 24, 10, 5);
      }
      ctx.restore();

      const soilGrad = ctx.createLinearGradient(0, soilY, 0, lab.height);
      soilGrad.addColorStop(0, dark ? '#5b3c22' : '#b48358');
      soilGrad.addColorStop(0.5, dark ? '#3c2514' : '#8a5e39');
      soilGrad.addColorStop(1, dark ? '#22140a' : '#5c3c20');
      ctx.fillStyle = soilGrad;
      ctx.fillRect(0, soilY, lab.width, soilH);
      studioArt.surface(ctx,'rock',0,soilY,lab.width,soilH,.84);
      studioArt.surface(ctx,'grass',0,soilY-4,lab.width,9,.79);

      // Clay stratum band
      ctx.fillStyle = dark ? 'rgba(30,17,8,0.34)' : 'rgba(92,60,32,0.18)';
      ctx.beginPath();
      ctx.moveTo(0, soilY + soilH * 0.42);
      ctx.quadraticCurveTo(lab.width * 0.35, soilY + soilH * 0.36, lab.width * 0.70, soilY + soilH * 0.46);
      ctx.lineTo(lab.width, soilY + soilH * 0.41);
      ctx.lineTo(lab.width, lab.height);
      ctx.lineTo(0, lab.height);
      ctx.closePath();
      ctx.fill();

      // Subtle pebbles
      for (let i = 0; i < 26; i++) {
        const px = ((i * 73.7 + 19) % Math.max(10, lab.width - 16)) + 8;
        const py = soilY + 18 + ((i * 41.3 + 11) % Math.max(10, soilH - 28));
        const rxP = 2 + (i % 4) * 1.4;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,237,213,0.14)' : 'rgba(15,10,5,0.28)';
        ctx.beginPath();
        ctx.ellipse(px, py, rxP, rxP * 0.6, (i % 5) * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Grass turf ribbon
      const turfGrad = ctx.createLinearGradient(0, soilY - 4, 0, soilY + 6);
      turfGrad.addColorStop(0, dark ? '#16a34a' : '#22c55e');
      turfGrad.addColorStop(1, dark ? '#14532d' : '#15803d');
      ctx.fillStyle = turfGrad;
      ctx.fillRect(0, soilY - 3, lab.width, 8);

      const cmToWorldX = (cm) => (cm / 30) * 5.2;
      const depthToWorldY = (d) => -0.35 - ((d - 4) / 21) * 2.75;
      const coilWX = cmToWorldX(scanX);
      const coilWY = 0.62;
      const targetWY = depthToWorldY(depth);

      const pCoil = lab.toScreen(coilWX, coilWY);
      const pTarget = lab.toScreen(0, targetWY);
      const coilX = pCoil.x;
      const coilY = pCoil.y;
      const targetX = pTarget.x;
      const targetY = pTarget.y;

      // A buried-depth scale uses the same coordinate mapping as the specimen.
      const depthScaleX = Math.max(lab.insets.left + 43, lab.toScreen(-6.35, 0).x);
      ctx.save();
      ctx.strokeStyle = '#fde68a';
      ctx.fillStyle = '#fef3c7';
      ctx.font = '650 10px system-ui';
      ctx.textAlign = 'right';
      ctx.beginPath();
      ctx.moveTo(depthScaleX, soilY);
      ctx.lineTo(depthScaleX, lab.toScreen(0, depthToWorldY(25)).y);
      for (let d = 5; d <= 25; d += 5) {
        const p = lab.toScreen(0, depthToWorldY(d));
        ctx.moveTo(depthScaleX, p.y);
        ctx.lineTo(depthScaleX - 7, p.y);
        ctx.fillText(`${d} cm`, depthScaleX - 9, p.y + 3);
      }
      ctx.stroke();
      ctx.restore();

      // Slant-range line
      if (Math.abs(scanX) >= 3) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(254,240,138,0.56)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(coilX, coilY + 6);
        ctx.lineTo(targetX, targetY);
        ctx.stroke();
        ctx.restore();
        richText(ctx, `r=${fmt(r.rCm, 1)} cm`, (coilX + targetX) * 0.5, (coilY + targetY) * 0.5 - 8, `700 8.2px ${FONT_MONO}`, '#fef08a');
      }

      // Primary dipole field lobes B₁
      const pulse = (t * (1.1 + freqKHz * 0.075)) % 1;
      for (let i = 0; i < 3; i++) {
        const p = (pulse + i / 3) % 1;
        ctx.strokeStyle = rgbaFromHex('#38bdf8', (1 - p) * 0.72);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(coilX, coilY + 6 + p * 74, 24 + p * 76, 11 + p * 42, 0, 0, Math.PI);
        ctx.stroke();
      }

      // Secondary induction arcs B₂
      const strength = clamp(r.signalMv / 85, 0.04, 1);
      for (let i = 0; i < 2; i++) {
        const p = (pulse + i * 0.5) % 1;
        ctx.strokeStyle = rgbaFromHex('#22c55e', (1 - p) * (0.14 + strength * 0.86));
        ctx.lineWidth = 1.6 + strength * 1.4;
        ctx.beginPath();
        ctx.arc(targetX, targetY, 14 + p * 84, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
      }

      // Telescopic shaft + double-D coil head
      drawContactShadow(ctx, coilX, soilY + 1, 50, 3.5, 0.30);
      const detDrawn = drawSimSprite(ctx, 'metal_detector_head', coilX + 22, coilY + 8, {
        targetW: 168,
        maxH: 132,
        anchorY: 'bottom',
      });
      if (!detDrawn) {
        ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(coilX, coilY - 6);
        ctx.lineTo(coilX + 46, Math.max(26, coilY - 96));
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(coilX - 1, coilY - 7);
        ctx.lineTo(coilX + 45, Math.max(25, coilY - 97));
        ctx.stroke();

        drawMetalRect(ctx, coilX - 52, coilY - 7, 104, 14, { tone: 'dark', radius: 7 });
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.9;
        rrect(ctx, coilX - 45, coilY - 4, 42, 8, 4); ctx.stroke();
        rrect(ctx, coilX + 3, coilY - 4, 42, 8, 4); ctx.stroke();
      }
      drawBrassPin(ctx, coilX, coilY - 5, 3.4, 'cyan');
      studioArt.detectorShoe(ctx,coilX,coilY);

      // Buried metallic ore nugget
      const oreDrawn = drawSimSprite(ctx, 'ore_nugget', targetX, targetY, {
        targetW: 58,
        maxH: 34,
      });
      if (!oreDrawn) {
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
      }

      // Eddy current loops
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
        const px = lab.toScreen(cmToWorldX(cm), 0).x;
        ctx.strokeStyle = 'rgba(254,243,199,0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, soilY + 2);
        ctx.lineTo(px, soilY + 7);
        ctx.stroke();
        richText(ctx, `${cm}`, px, soilY + 15, `600 8.5px ${FONT_MONO}`, '#fef3c7');
      }

      // Interactive handles for scanX and depth
      lab.registerHandle('scanX', coilWX, coilWY, (wx) => {
        st.scanX = clamp(Math.round((wx / 5.2) * 30), -30, 30);
      }, { color: '#38bdf8', radius: 9, hint: `Başlık konumu x = ${fmt(scanX, 0)} cm` });
      lab.registerHandle('depth', 0, targetWY, (_wx, wy) => {
        const dNew = 4 + ((-0.35 - wy) / 2.75) * 21;
        st.depth = clamp(Math.round(dNew), 4, 25);
      }, { color: '#f59e0b', radius: 9, hint: `Hedef derinliği d = ${fmt(depth, 0)} cm` });

      // Top-right: Analog Induction Signal Gauge
      lab.drawAnalogGauge(4.85, 2.25, 1.32, r.signalMv, 260, 'İndüksiyon Sinyali', 'mV', detected ? '#22c55e' : '#38bdf8', false);

      // Top-left: Open-Stage Phase Discriminator Arc Dial
      const pDial = lab.toScreen(-4.85, 1.65);
      const dR = clamp(lab.scale * 1.15, 26, 48);
      richText(ctx, `FAZ AYRIMI · φ = ${fmt(r.phaseDeg, 0)}°`, pDial.x, pDial.y - dR - 12, `700 9px ${FONT_UI}`, toneColor('#f59e0b', dark));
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
        ctx.arc(pDial.x, pDial.y, dR, Math.PI + z.a0 * Math.PI, Math.PI + z.a1 * Math.PI);
        ctx.stroke();
        const midA = Math.PI + ((z.a0 + z.a1) * 0.5) * Math.PI;
        if (dR > 28) {
          richText(ctx, z.lbl, pDial.x + Math.cos(midA) * (dR - 13), pDial.y + Math.sin(midA) * (dR - 13), `700 7.2px ${FONT_UI}`, dark ? '#cbd5e1' : '#334155');
        }
      }
      const pAng = Math.PI + clamp(r.phaseDeg / 90, 0, 1) * Math.PI;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pDial.x, pDial.y);
      ctx.lineTo(pDial.x + Math.cos(pAng) * (dR + 3), pDial.y + Math.sin(pAng) * (dR + 3));
      ctx.stroke();
      drawBrassPin(ctx, pDial.x, pDial.y, 3.2, 'brass');

      drawStagePill(lab, 'top', `${detected ? '✓ TESPİT EDİLDİ' : 'Zayıf Sinyal (~r⁻⁶)'} · f = ${fmt(freqKHz, 0)} kHz`, detected ? '#22c55e' : '#38bdf8', dark, { fontSize: 9.8, height: 21, dot: detected });
      drawStagePill(lab, 'bottom', `Hedef: ${r.targetName} · x = ${fmt(scanX, 0)} cm · a = 11 cm`, '#f59e0b', true, { fontSize: 9.4, height: 20 });
    }
  }
];
