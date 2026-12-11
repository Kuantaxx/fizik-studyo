/**
 * FİZİK STÜDYO — Gelişmiş Keşif & Öğretmen Stüdyosu Özellikleri
 * Sürüklenebilir sanal ölçüm sensörü (Virtual Sensor Probe)
 */
import { clamp, fmt } from './math.js';
import { drawRichText } from './canvas2d.js';

/**
 * Draw draggable studio Virtual Sensor Probe directly on LabCanvas2D
 */
export function drawVirtualSensorProbe(lab, probeState, probeReading) {
  if (!lab || !probeState || !probeState.active) return;
  const ctx = lab.ctx;
  const p = lab.toScreen(probeState.wx, probeState.wy);
  const color = '#10b981';
  const reading = probeReading?.detail
    ? String(probeReading.value ?? '—')
    : (probeReading ? [probeReading.value, probeReading.unit].filter(Boolean).join(' ') : '—');
  const subText = probeReading?.detail
    || `Sahne konumu (${fmt(probeState.wx, 1)}, ${fmt(probeState.wy, 1)})`;

  ctx.save();
  // Outer translucent radar ring
  const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 28);
  glow.addColorStop(0, `${color}44`);
  glow.addColorStop(1, `${color}00`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 28, 0, Math.PI * 2);
  ctx.fill();

  // Precision crosshair reticle
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
  ctx.moveTo(p.x - 20, p.y);
  ctx.lineTo(p.x - 7, p.y);
  ctx.moveTo(p.x + 7, p.y);
  ctx.lineTo(p.x + 20, p.y);
  ctx.moveTo(p.x, p.y - 20);
  ctx.lineTo(p.x, p.y - 7);
  ctx.moveTo(p.x, p.y + 7);
  ctx.lineTo(p.x, p.y + 20);
  ctx.stroke();

  // Center luminous tip dot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Floating glass readout card attached cleanly above-right of crosshair
  const cardW = Math.min(Math.max(120, lab.width - 16), 248, Math.max(190, subText.length * 6.2 + 22));
  const cardH = 62;
  const cx = clamp(p.x + 18, 8, Math.max(8, lab.width - cardW - 8));
  const cy = clamp(p.y - cardH - 12, 8, Math.max(8, lab.height - cardH - 8));

  ctx.fillStyle = lab.isDark ? 'rgba(9, 13, 22, 0.92)' : 'rgba(255, 255, 255, 0.95)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(cx, cy, cardW, cardH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  drawRichText(ctx, probeReading?.label || 'Ölçüm Probu', cx + 9, cy + 14, 9.5, '700', 'left');
  ctx.fillStyle = lab.isDark ? '#f8fafc' : '#0f172a';
  drawRichText(ctx, reading, cx + 9, cy + 32, 12.5, '800', 'left');
  ctx.fillStyle = lab.isDark ? '#94a3b8' : '#475569';
  drawRichText(ctx, subText, cx + 9, cy + 49, 9.5, '600', 'left');
  ctx.restore();

  // Register tactile drag handle right on the reticle
  lab.registerHandle('studio_sensor_probe', probeState.wx, probeState.wy, (nwx, nwy) => {
    probeState.wx = nwx;
    probeState.wy = nwy;
  }, { color: color, radius: 18, hint: 'Prob ✥' });
}
