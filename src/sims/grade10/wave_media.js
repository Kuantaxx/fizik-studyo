import { CONST, clamp, fmt } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';

// OpenStax University Physics, Table 17.1 and College Physics, section 25.3.
// The glass properties are representative of borosilicate glass.
const MEDIA = {
  air: { name: 'Hava', sound: 343, index: 1.000293 },
  water: { name: 'Tatlı su', sound: 1480, index: 1.333 },
  glass: { name: 'Cam', sound: 5640, index: 1.474 },
  vacuum: { name: 'Vakum', sound: null, index: 1 }
};
const C = CONST.c;
const DISTANCE = 10;
const RUN_DURATION = 5;
export const SURFACE_AMPLITUDE = 0.22;
const SURFACE_K = 2 * Math.PI / 6;
const SURFACE_OMEGA = Math.sqrt(CONST.g * SURFACE_K);

export function particleWaveKinematics({ v, f, lambda: legacyWavelength, A, simT }) {
  const speed = Number.isFinite(v) ? v : (legacyWavelength || 5) * f;
  const lambda = speed / Math.max(1e-4, f);
  const k = 2 * Math.PI / lambda;
  const omega = 2 * Math.PI * f;
  const phase = omega * simT;
  // Keep the longitudinal displacement map monotonic so adjacent particles never cross.
  const longitudinalAmplitude = Math.min(0.35 * A, 0.8 / k);
  return { speed, lambda, k, omega, phase, longitudinalAmplitude };
}

// First-order orbital displacement of a deep-water gravity wave.
export function surfaceWaveParticle(x0, t) {
  const phase = SURFACE_K * x0 - SURFACE_OMEGA * t;
  return {
    dx: -SURFACE_AMPLITUDE * Math.sin(phase),
    dy: SURFACE_AMPLITUDE * Math.cos(phase)
  };
}

export function compareMedia(state) {
  const optical = state.signal === 'light';
  const distance = Math.max(5, Math.min(50, Number(state.distance) || DISTANCE));
  const tempC = Number.isFinite(Number(state.tempC)) ? Number(state.tempC) : 20;
  const airSoundSpeed = 331.3 + 0.606 * tempC;
  const laneDef = (key, color, id) => {
    const m = MEDIA[key] || MEDIA.air;
    const sound = key === 'air' ? airSoundSpeed : m.sound;
    return { ...m, sound, color, id, speed: optical ? C / m.index : sound };
  };
  const lanes = [
    laneDef(state.mediumA, PALETTE.cyan, 'A'),
    laneDef(state.mediumB, PALETTE.orange, 'B')
  ];
  const timeLimit = Math.max(...lanes.filter(lane => lane.speed).map(lane => distance / lane.speed), 0)
    || distance / airSoundSpeed;
  const t = timeLimit * (state.simT ?? 0) / RUN_DURATION;
  const timeScale = optical ? 1e9 : 1e3;
  return {
    lanes, t, distance, tempC, timeLimit, timeScale, timeUnit: optical ? 'ns' : 'ms',
    speedScale: optical ? 1e6 : 1, speedUnit: optical ? '10⁶ m/s' : 'm/s'
  };
}

export const WAVE_MEDIA_SIM = {
  code: 'FİZ.10.4.4-ortam',
  outcomeCode: 'FİZ.10.4.4',
  grade: 10,
  theme: 'Dalgalar',
  mode: '2d',
  supports3D: true,
  title: 'Ses ve Işık Dalgalarının Farklı Ortamlarda Yayılması',
  skill: 'FBAB3 • Bilimsel Gözleme Dayalı Tahmin',
  outcome: 'Ses ve ışığın yayılma süratinin ortama göre nasıl değiştiğini eşit uzaklıktaki iki alıcı yardımıyla karşılaştırır.',
  context: 'Aynı sinyali eşzamanlı olarak iki farklı ortamdan gönderip 10 m uzaklıktaki alıcılara geliş zamanlarını karşılaştırın.',
  steps: [
    'Tahmin Et: Ses ve ışık aynı ortam geçişinde (örneğin havadan suya veya cama) aynı yönde mi hızlanır, yoksa ters mi davranır?',
    'Gözle: Sinyal türünü ses ve ışık olarak değiştir; A ve B ortamlarını eşleştirip boşluk, gaz, sıvı ve katıdaki süratleri karşılaştır.',
    'Açıkla: Sesin neden yoğun/elastik maddesel ortamda daha hızlı yayıldığını, ışığın ise boşlukta en yüksek hıza ulaştığını açıkla.'
  ],
  misconception: 'Bütün dalgaların aynı ortamda aynı süratle yayıldığı düşünülür. Ses maddesel ortamda yayılır. Işık vakumda da yayılır ve bu deneydeki saydam malzemelerde vakumdakinden daha yavaştır.',
  boundary: 'İki yol eşit uzunluktadır ve her ortam homojendir. Hava yaklaşık 20 °C, su tatlı sudur. Cam borosilikat örneğidir. Dalga türü sabitken iki yol aynı zaman ölçeğiyle yavaşlatılır. Çizilen darbe genişliği şematiktir.',
  legend: [
    { color: PALETTE.blue, label: 'A Ortamı Darbesi' },
    { color: PALETTE.amber, label: 'B Ortamı Darbesi' },
    { color: PALETTE.emerald, label: 'Bitiş Çizgisi' }
  ],
  controls: [
    { id: 'signal', label: 'Sinyal', type: 'select', default: 'sound', options: [
      { value: 'sound', label: 'Ses darbesi' }, { value: 'light', label: 'Işık darbesi' }
    ] },
    ...[['mediumA', 'A Ortamı', 'air'], ['mediumB', 'B Ortamı', 'water']].map(([id, label, initial]) => ({
      id, label, type: 'select', default: initial,
      options: Object.entries(MEDIA).map(([value, medium]) => ({ value, label: medium.name }))
    })),
    { id: 'distance', label: 'Yol Uzunluğu', min: 5, max: 50, step: 5, default: 10, unit: 'm' },
    { id: 'tempC', label: 'Hava Sıcaklığı', visibleWhen: (st) => st.signal === 'sound' && (st.mediumA === 'air' || st.mediumB === 'air'), min: -20, max: 60, step: 10, default: 20, unit: '°C' }
  ],
  presets: [
    { label: 'Ses · Hava ve Su', values: { signal: 'sound', mediumA: 'air', mediumB: 'water', distance: 10, tempC: 20 } },
    { label: 'Ses · Su ve Cam', values: { signal: 'sound', mediumA: 'water', mediumB: 'glass', distance: 20, tempC: 20 } },
    { label: 'Işık · Vakum ve Cam', values: { signal: 'light', mediumA: 'vacuum', mediumB: 'glass', distance: 10, tempC: 20 } }
  ],
  probe: {
    question: 'Aynı anda gönderilen ses ve ışık darbelerinden hangisi vakumdaki alıcıya ulaşabilir?',
    options: ['Yalnız ışık', 'Yalnız ses', 'Ses ve ışık', 'İkisi de ulaşamaz'],
    correct: 0,
    explanation: 'Sesin yayılması için maddesel ortam gerekir. Elektromanyetik bir dalga olan ışık vakumda yayılabilir.'
  },
  init(state) {
    state.simT = 0;
    state.finished = false;
  },
  onControlChange(state) {
    this.init(state);
  },
  update(state, dt) {
    state.simT = Math.min(RUN_DURATION, state.simT + dt);
    state.finished = state.simT >= RUN_DURATION;
  },
  render2D(lab, state) {
    lab.setView(0, 0, 13.8, '', 7.7);
    lab.drawStudioBay({ mode: 'wave' });
    const { lanes, t, distance, tempC, timeScale, timeUnit } = compareMedia(state);
    const { ctx, colors } = lab;
    const left = -4.9;
    const right = 4.9;
    const isLight = state.signal === 'light';

    lab.drawCircuitPanel(-6.3, 3.25, 6.3, -3.25);
    const tempNote = (!isLight && (state.mediumA === 'air' || state.mediumB === 'air')) ? ` · Hava ${tempC} °C` : '';
    lab.queueLabel(`${isLight ? 'Işık Darbesi' : 'Ses Darbesi'} · Eşit Uzaklık (${distance} m)${tempNote}`, 0, 2.82, { color: colors.text, bold: true });

    const chamberStyle = (name) => {
      const n = (name || '').toLocaleLowerCase('tr-TR');
      if (n.includes('vakum') || n.includes('boşluk')) return { kind: 'vacuum', bg0: '#090d16', bg1: '#1e1b4b', border: '#6366f1' };
      if (n.includes('su')) return { kind: 'water', bg0: 'rgba(14,165,233,0.22)', bg1: 'rgba(2,132,199,0.34)', border: '#0284c7' };
      if (n.includes('cam')) return { kind: 'glass', bg0: 'rgba(165,243,252,0.28)', bg1: 'rgba(56,189,248,0.18)', border: '#06b6d4' };
      if (n.includes('çelik') || n.includes('demir') || n.includes('metal')) return { kind: 'metal', bg0: 'rgba(100,116,139,0.32)', bg1: 'rgba(51,65,85,0.42)', border: '#64748b' };
      return { kind: 'air', bg0: lab.isDark ? 'rgba(148,163,184,0.10)' : 'rgba(226,232,240,0.55)', bg1: lab.isDark ? 'rgba(100,116,139,0.14)' : 'rgba(203,213,225,0.45)', border: '#94a3b8' };
    };

    for (const [index, lane] of lanes.entries()) {
      const y = 1.24 - index * 2.52;
      const hit = lane.speed ? t >= distance / lane.speed : false;
      const frac = lane.speed ? Math.min(1, (lane.speed * t) / distance) : 0;
      const x = left + (right - left) * frac;
      const a = lab.toScreen(left, y);
      const b = lab.toScreen(right, y);
      const chHalfH = 0.44 * lab.scale;
      const chW = b.x - a.x;
      const style = chamberStyle(lane.name);

      ctx.save();
      // 1. Medium propagation chamber with material-specific texture
      const chGrad = ctx.createLinearGradient(a.x, a.y - chHalfH, a.x, a.y + chHalfH);
      chGrad.addColorStop(0, style.bg0);
      chGrad.addColorStop(1, style.bg1);
      ctx.fillStyle = chGrad;
      ctx.beginPath();
      ctx.roundRect(a.x, a.y - chHalfH, chW, chHalfH * 2, 8);
      ctx.fill();
      ctx.strokeStyle = style.border;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Subtle internal medium texture clipped inside chamber
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(a.x + 1, a.y - chHalfH + 1, chW - 2, chHalfH * 2 - 2, 7);
      ctx.clip();
      if (style.kind === 'vacuum') {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        for (let s = 0; s < 22; s++) {
          const sx = a.x + ((s * 67 + 19) % Math.max(10, Math.floor(chW)));
          const sy = a.y - chHalfH + ((s * 29 + 11) % Math.max(10, Math.floor(chHalfH * 2)));
          ctx.beginPath();
          ctx.arc(sx, sy, s % 3 === 0 ? 1.5 : 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (style.kind === 'water') {
        ctx.strokeStyle = 'rgba(224,242,254,0.38)';
        ctx.lineWidth = 1.2;
        for (let r = -1; r <= 1; r++) {
          ctx.beginPath();
          for (let px = 0; px <= chW; px += 12) {
            const wy = a.y + r * chHalfH * 0.48 + Math.sin(px * 0.06 + t * 5 + r) * 2.5;
            if (px === 0) ctx.moveTo(a.x + px, wy);
            else ctx.lineTo(a.x + px, wy);
          }
          ctx.stroke();
        }
      } else if (style.kind === 'glass') {
        ctx.strokeStyle = 'rgba(255,255,255,0.42)';
        ctx.lineWidth = 10;
        for (let d = 0; d < 6; d++) {
          const dx = a.x + d * (chW / 5) - 20;
          ctx.beginPath();
          ctx.moveTo(dx, a.y + chHalfH + 4);
          ctx.lineTo(dx + 34, a.y - chHalfH - 4);
          ctx.stroke();
        }
      } else if (style.kind === 'air') {
        ctx.fillStyle = lab.isDark ? 'rgba(203,213,225,0.28)' : 'rgba(71,85,105,0.22)';
        for (let p = 0; p < 24; p++) {
          const px = a.x + ((p * 47 + 14) % Math.max(10, Math.floor(chW)));
          const py = a.y - chHalfH * 0.72 + ((p * 23) % Math.max(8, Math.floor(chHalfH * 1.44)));
          ctx.beginPath();
          ctx.arc(px, py, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Distance scale ticks along bottom of chamber (2m, 4m, 6m, 8m)
      ctx.strokeStyle = style.kind === 'vacuum' ? 'rgba(148,163,184,0.38)' : 'rgba(15,23,42,0.24)';
      ctx.lineWidth = 1.2;
      for (let tick = 1; tick < 5; tick++) {
        const mx = a.x + (chW * tick) / 5;
        ctx.beginPath();
        ctx.moveTo(mx, a.y + chHalfH - 7);
        ctx.lineTo(mx, a.y + chHalfH);
        ctx.stroke();
      }

      // 2. Propagating signal wavefront (acoustic arcs for sound, glowing laser wavepacket for light)
      if (lane.speed && t > 0) {
        const front = lab.toScreen(x, y);
        if (isLight) {
          const beamGrad = ctx.createLinearGradient(a.x, a.y, front.x, front.y);
          beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0.15)');
          beamGrad.addColorStop(1, lane.color);
          ctx.strokeStyle = beamGrad;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(front.x, front.y);
          ctx.stroke();
          // Glowing photon head
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(front.x, front.y, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = lane.color;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else {
          // Acoustic compression wavefront arcs behind leading front
          ctx.strokeStyle = lane.color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(front.x, front.y);
          ctx.stroke();
          for (let w = 0; w < 4; w++) {
            const wx = front.x - w * 14;
            if (wx < a.x + 4) continue;
            ctx.strokeStyle = lane.color;
            ctx.globalAlpha = Math.max(0.18, 0.92 - w * 0.22);
            ctx.lineWidth = 3 - w * 0.45;
            ctx.beginPath();
            ctx.arc(wx - 10, a.y, chHalfH * 0.68, -0.58, 0.58);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      } else if (!lane.speed) {
        // Blocked badge for sound in vacuum
        ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✕ Maddesel ortam yok — Ses vakumda yayılmaz', (a.x + b.x) * 0.5, a.y + 4);
      }
      ctx.restore();

      // 3. Emitter (left) & Receiver with live status LED (right)
      const pEmit = lab.toScreen(left - 0.30, y);
      const pRecv = lab.toScreen(right + 0.30, y);
      const emitDrawn = drawSimSprite(ctx, isLight ? 'laser_emitter' : 'studio_speaker', pEmit.x, pEmit.y, isLight ? 54 : 42, {
        maxH: chHalfH * 1.9,
        shadow: true,
        shadowBlur: 6,
        shadowOffsetY: 2
      });
      if (!emitDrawn) lab.drawBlock(left - 0.18, y, 0.52, 0.72, { color: lane.color });
      const recvDrawn = drawSimSprite(ctx, isLight ? 'optical_receiver' : 'condenser_mic', pRecv.x, pRecv.y, isLight ? 44 : 38, {
        maxH: chHalfH * 1.9,
        flipX: !isLight,
        shadow: true,
        shadowBlur: 6,
        shadowOffsetY: 2
      });
      if (!recvDrawn) lab.drawBlock(right + 0.18, y, 0.52, 0.72, { color: hit ? '#10b981' : '#475569' });
      // Receiver LED indicator dot
      const ledP = lab.toScreen(right + 0.18, y);
      ctx.fillStyle = !lane.speed ? '#ef4444' : hit ? '#34d399' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(ledP.x, ledP.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      lab.queueLabel(`${lane.id} · ${lane.name}`, left + 0.95, y + 0.72, { color: colors.text, bold: true });
      lab.queueLabel(!lane.speed ? 'Yayılmaz' : hit ? `Ulaştı · ${fmt(distance / lane.speed * timeScale, 2)} ${timeUnit}` : 'Alıcı bekliyor',
        right - 0.95, y - 0.70, { color: hit ? PALETTE.emerald : colors.text });
    }
    const mediaList = ['air', 'water', 'glass', 'vacuum'];
    const sigList = ['sound', 'light'];
    const aIdx = Math.max(0, mediaList.indexOf(state.mediumA));
    const bIdx = Math.max(0, mediaList.indexOf(state.mediumB));
    const sIdx = Math.max(0, sigList.indexOf(state.signal));
    lab.registerScrubHandle(
      'media_a',
      -3.2,
      1.4,
      (dxPx, _dyPx, startVal) => {
        const base = Number.isFinite(startVal) ? startVal : aIdx;
        state.mediumA = mediaList[Math.max(0, Math.min(mediaList.length - 1, Math.round(base + dxPx / 48)))];
        this?.onControlChange?.(state);
        state.syncUI?.();
      },
      { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ A ortamı', getValue: () => aIdx }
    );
    lab.registerScrubHandle(
      'media_b',
      -3.2,
      -1.4,
      (dxPx, _dyPx, startVal) => {
        const base = Number.isFinite(startVal) ? startVal : bIdx;
        state.mediumB = mediaList[Math.max(0, Math.min(mediaList.length - 1, Math.round(base + dxPx / 48)))];
        this?.onControlChange?.(state);
        state.syncUI?.();
      },
      { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ B ortamı', getValue: () => bIdx }
    );
    lab.registerScrubHandle(
      'media_sig',
      0,
      2.75,
      (dxPx, _dyPx, startVal) => {
        const base = Number.isFinite(startVal) ? startVal : sIdx;
        state.signal = sigList[Math.max(0, Math.min(1, Math.round(base + dxPx / 48)))];
        this?.onControlChange?.(state);
        state.syncUI?.();
      },
      { radius: 20, color: PALETTE.emerald, axis: 'x', hint: '⇄ Ses / Işık', getValue: () => sIdx }
    );
  },
  measure(state) {
    const { lanes, t, distance, timeLimit, timeScale, timeUnit, speedScale, speedUnit } = compareMedia(state);
    const arrival = lane => lane.speed && t >= distance / lane.speed ? fmt(distance / lane.speed * timeScale, 3) : '—';
    const speed = lane => lane.speed ? fmt(lane.speed / speedScale, 2) : '—';
    const distanceAt = (lane, time) => Math.min(distance, lane.speed * time / timeScale);
    const [a, b] = lanes;
    const x = t * timeScale;
    const primary = a.speed ? a : b;
    return {
      metrics: [
        { label: 'Geçen süre', value: fmt(x, 3), unit: timeUnit },
        ...lanes.map(lane => ({ label: `${lane.id} · Varış süresi`,
          value: lane.speed ? arrival(lane) : 'Yayılmaz', unit: arrival(lane) === '—' ? '' : timeUnit }))
      ],
      headers: ['Sinyal', 'A ortamı', 'B ortamı', 'Yol (m)', `A süre (${timeUnit})`, `B süre (${timeUnit})`, `A sürat (${speedUnit})`, `B sürat (${speedUnit})`],
      row: [state.signal === 'light' ? 'Işık' : 'Ses', a.name, b.name, distance, arrival(a), arrival(b), speed(a), speed(b)],
      plot: a.speed || b.speed ? {
        title: 'Dalga Önünün Konumu',
        xLabel: `Zaman (${timeUnit})`, yLabel: 'Kaynağa uzaklık (m)',
        xMin: 0, xMax: timeLimit * timeScale, yMin: 0, yMax: distance + Math.max(0.75, distance * 0.08),
        color: primary.color,
        primaryLabel: `${primary.id} · ${primary.name}`,
        curveFn: time => distanceAt(primary, time),
        point: { x, y: distanceAt(primary, x) },
        secondaryColor: b.color,
        secondaryLabel: `${b.id} · ${b.name}`,
        secondaryFn: a.speed && b.speed ? time => distanceAt(b, time) : null,
        secondaryPoint: a.speed && b.speed ? { x, y: distanceAt(b, x) } : null
      } : null
    };
  }
};

// Gaussian pulses travel on a common metre axis. Sampling density is a renderer detail.
export function pulsePair(st) {
  const speed = 2.6, start = 2.35, cycleT = (2 * start + 2.4) / speed;
  const tMod = clamp(st.t, 0, cycleT);
  const a1 = st.amp1 * (st.dir1 === 'up' ? 1 : -1);
  const a2 = st.amp2 * (st.dir2 === 'up' ? 1 : -1);
  const w = Math.max(0.35, st.width);
  const c1 = speed * tMod - start, c2 = -c1;
  const envelope = x => Math.exp(-((x / w) ** 2));
  const evalP1 = x => a1 * envelope(x - c1);
  const evalP2 = x => a2 * envelope(x - c2);
  return {
    speed, cycleT, tMod, c1, c2, a1, a2, w, evalP1, evalP2,
    constructive: a1 * a2 >= 0,
    evalSum: x => evalP1(x) + evalP2(x),
    yMidAt: t => (a1 + a2) * envelope(speed * t - start)
  };
}
