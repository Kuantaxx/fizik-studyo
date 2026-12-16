// Second observation for each branch. Coordinates are local to a 480 × 200 diagram.
export function drawBranchExample(lab, branch, t) {
  const { ctx } = lab;
  const center = lab.toScreen(0, 0.55);
  const scale = lab.scale / 41;
  const ink = lab.isDark ? '#e2e8f0' : '#182840';
  const blue = lab.isDark ? '#60d5ff' : '#0369a1';
  const warm = lab.isDark ? '#ffbe62' : '#b45309';
  const green = lab.isDark ? '#58e2c0' : '#047857';
  const tau = 2 * Math.PI;
  const cycle = (t / 4) % 1;
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.font = '600 13px system-ui';
  ctx.textAlign = 'center';
  function label(text, x, y, color = ink) {
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  function line(x, y, u, v, color, width = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  function arrow(x, y, u, v, color) {
    line(x, y, u, v, color, 3);
    const angle = Math.atan2(v - y, u - x);
    for (const a of [angle - 0.5, angle + 0.5]) line(u, v, u - 9 * Math.cos(a), v - 9 * Math.sin(a), color, 3);
  }
  function dot(x, y, radius, color, outline = false) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    if (outline) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
  }
  switch (branch) {
    case 0: { // Uniform circular orbit, radial force and tangential velocity
      const a = t * 0.75 + 0.3;
      const x = Math.cos(a), y = -Math.sin(a);
      dot(-60, 0, 84, '#8296ab', true);
      dot(-60, 0, 22, '#ffb537');
      dot(-60, 0, 17, '#ffdb76');
      dot(-60 + x * 84, y * 84, 10, blue);
      arrow(-60 + x * 72, y * 72, -60 + x * 32, y * 32, warm);
      arrow(-60 + x * 84, y * 84, -60 + x * 84 + y * 48, y * 84 - x * 48, green);
      label('Gezegenin hızı', 135, -14, green);
      label('Güneş’in çekimi', 135, 14, warm);
      break;
    }
    case 1: { // Heat pump
      box(-176, -76, 118, 148, '#617992');
      box(-170, -70, 106, 136, '#d7f4ff');
      for (const y of [-30, 12, 54]) line(-167, y, -68, y, '#6d98b6', 3);
      label('Soğuk iç hacim', -117, 94);
      dot(40, 0, 36, '#74869a', true);
      arrow(-114, 0, -2, 0, blue);
      arrow(40, 86, 40, 41, green);
      arrow(82, 0, 193, 0, warm);
      for (const x of [-111, 86]) dot(x + cycle * 100, 0, 5, x < 0 ? blue : warm);
      label('Isı', -30, -17, blue);
      label('İş', 62, 67, green);
      label('Odaya ısı', 143, -17, warm);
      label('Soğutma sistemi', 40, -55);
      break;
    }
    case 2: { // Overhead conductor along the north–south axis
      for (const [x, angle] of [[-122, 0], [122, 0.92]]) {
        dot(x, 0, 67, '#617992');
        dot(x, 0, 61, '#0f2436');
        for (let i = 0; i < 32; i++) {
          const a = i * tau / 32;
          line(x + 53 * Math.sin(a), 53 * Math.cos(a), x + 58 * Math.sin(a), 58 * Math.cos(a), '#b6ccdb', 1);
        }
        label('K', x, -76);
        ctx.save();
        ctx.translate(x, 0);
        ctx.rotate(angle);
        arrow(0, 0, 0, -45, '#ff7167');
        line(0, 0, 0, 43, '#cdddea', 4);
        dot(0, 0, 5, '#f2c974');
        ctx.restore();
        label(angle ? 'Telden akım geçerken' : 'Akım yokken', x, 92);
      }
      arrow(-23, 0, 23, 0, green);
      break;
    }
    case 3: { // Parallel rays and a converging lens
      line(-225, 0, 225, 0, '#8296ab', 1);
      ctx.fillStyle = 'rgba(67,187,247,0.32)';
      ctx.beginPath();
      ctx.ellipse(-32, 0, 21, 78, 0, 0, tau);
      ctx.fill();
      for (const y of [-55, -27, 0, 27, 55]) {
        arrow(-210, y, -78, y, warm);
        line(-78, y, -32, y, warm);
        line(-32, y, 186, -y / 4, warm);
      }
      dot(142.4, 0, 5, green);
      label('Odak', 142, 32, green);
      label('İnce kenarlı mercek', -32, 98);
      break;
    }
    case 4: { // A silicon solar cell
      box(-151, -10, 302, 76, '#263e73');
      for (let y = 0; y < 3; y++) for (let x = 0; x < 12; x++) dot(-132 + x * 24, 5 + y * 23, 5, '#a3c3ff');
      for (let x = -115; x < 130; x += 55) arrow(x - 26, -79, x, -17, warm);
      arrow(-113, 28, 113, 28, green);
      dot(-110 + cycle * 220, 28, 6, '#fff');
      label('Silisyum kristalinde yük hareketi', 0, 92);
      break;
    }
    case 5: { // Visible hydrogen lines, red towards the right
      box(-208, -50, 416, 99, '#050b1a');
      for (const [x, color] of [[-169, '#9464ff'], [-138, '#6a83ff'], [-70, '#58eaff'], [151, '#ff4e45']]) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        line(x, -44, x, 43, color, 4);
      }
      ctx.shadowBlur = 0;
      label('Hidrojenin görünür tayfı', 0, -72);
      arrow(-194, 65, 194, 65, ink);
      label('Dalga boyu', 0, 88);
      break;
    }
    case 6: { // Schematic decay of a carbon-14 population
      for (let i = 0; i < 3; i++) {
        const x = -155 + i * 155;
        for (let j = 0; j < 16; j++) {
          const remains = j % (2 ** i) === 0;
          dot(x - 36 + (j % 4) * 24, -45 + Math.floor(j / 4) * 24, 7, remains ? warm : '#778899', !remains);
        }
        label((16 / 2 ** i) + ' karbon-14', x, 60, warm);
        label(['Başlangıç', '1 yarı ömür', '2 yarı ömür'][i], x, 84);
      }
      label('Bir örnekte beklenen değişim', 0, -78);
      break;
    }
    case 7: { // Aurora
      box(-215, -93, 430, 186, '#081631');
      for (let i = 0; i < 84; i++) dot(-205 + (i * 101) % 410, -88 + (i * 47) % 145, 0.9, '#c3dfff');
      for (let x = -205; x < 205; x += 3) {
        const y = Math.sin(0.03 * x + t) * 15 + Math.cos(0.056 * x + 0.4 * t) * 12;
        const glow = ctx.createLinearGradient(x, y - 57, x, y + 37);
        glow.addColorStop(0, 'rgba(168,103,255,0)');
        glow.addColorStop(0.6, 'rgba(61,234,196,0.25)');
        glow.addColorStop(1, 'rgba(85,255,161,0.9)');
        line(x, y - 57, x + 5, y + 37, glow, 3);
      }
      label('Üst atmosfer', 0, 80, '#fff');
      break;
    }
  }
  ctx.restore();
}
