import { fieldNumber as fmt, t, registerFieldStrings } from './field_i18n.js';

registerFieldStrings({
  'lens.balance': [
    'Yüzen teknede yukarı yönlü kaldırma kuvveti ve aşağı yönlü ağırlık eşit. Her biri {force}. Batan hacim {v} m³.',
    'Upward buoyancy and downward weight balance the floating boat. Each force is {force}. Submerged volume is {v} m³.'
  ],
  'lens.rangeDescription': [
    'Menzil {r} m, en büyük yükseklik {h} m. Eksenlerin ölçeği eşit. Sabit açıda sürat iki katına çıktığında menzil dört katına çıkar.',
    'Range {r} m, peak height {h} m. The axes use the same scale. Doubling the speed at a fixed angle quadruples the range.'
  ],
  'lens.resistor': ['Dirençte güç · ', 'Resistor power · '],
  'lens.current': ['Akım ', 'Current '],
  'lens.lens': ['İnce mercek · Paralel ışınlar', 'Thin lens · Parallel rays'],
  'lens.volume': ['Batan hacim  ', 'Submerged volume  '],
  'lens.up': ['↑ Kaldırma kuvveti', '↑ Buoyancy'],
  'lens.down': ['↓ Ağırlık', '↓ Weight'],
  'lens.pressure': ['Sıvı basıncı · Derinlikle artar', 'Liquid pressure increases with depth'],
  'lens.profile': ['Dalga profili · Şematik', 'Schematic wave profile'],
  'lens.generator': ['Jeneratör · ', 'Generator · '],
  'lens.low': ['Rüzgâr yetersiz', 'Insufficient wind'],
  'lens.cutout': ['Koruma duruşu', 'Safety shutdown'],
  'lens.stationary': [
    '. Rotor duruyor. Manyetik akı sabit ve indüksiyon gerilimi sıfır.',
    '. The rotor has stopped. Magnetic flux is constant and induced voltage is zero.'
  ],
  'lens.stopped': [' · Rotor duruyor', ' · Rotor stopped'],
  'lens.constant': ['Sabit manyetik akı', 'Constant magnetic flux'],
  'lens.noVoltage': ['İndüksiyon gerilimi  0 V', 'Induced voltage  0 V'],
  'lens.induction': [
    'Bir devirde manyetik akı kosinüs biçiminde değişir. Akının değişim hızı en büyükken indüksiyon geriliminin büyüklüğü de en büyük olur. İki eğri kendi tepe değerlerine göre ölçeklendi.',
    'Magnetic flux follows a cosine curve over one turn. Induced voltage peaks in magnitude when flux changes fastest. Each curve is scaled to its own peak.'
  ],
  'lens.flux': ['Akı', 'Flux'],
  'lens.voltage': ['İndüksiyon gerilimi', 'Induced voltage'],
  'lens.turn': ['1 devir', '1 turn'],
  'lens.braking': ['Frenleme · Kinetik enerjiden ısıya', 'Braking · Kinetic energy to heat'],
  'lens.heat': ['Birim kütlede ısı  ', 'Heat per unit mass  '],
  'lens.trajectory': ['İki boyutta hareket · Eşit eksen ölçeği', 'Projectile motion · Equal axis scales'],
  'lens.range': ['Menzil', 'Range'],
  'lens.height': ['Yükseklik', 'Height'],
  'lens.energy': ['Enerji dönüşümü · Potansiyel → kinetik', 'Energy conversion · Potential → kinetic'],
  'lens.air': ['Kanat profili · Kaldırma ', 'Airfoil · Lift '],
  'lens.bridge': ['Simetrik halatlar · Gerilme ', 'Symmetric cables · Tension '],
  'lens.rocket': ['Kalkış kuvvetleri · Net ivme ', 'Launch forces · Net acceleration '],
  'lens.thrust': ['↑ İtki ', '↑ Thrust '],
  'lens.weight': ['↓ Ağırlık ', '↓ Weight '],
  'lens.quake': ['Doğal salınım · Periyot ', 'Natural oscillation · Period '],
  'lens.model': ['Model eğrisi · ', 'Model curve · '],
  'lens.result': ['Sonuç ', 'Result ']
});

// Analytical cross sections for the selected model. Display dimensions are schematic.
export function drawLens(canvas, s, x, y, state) {
  const c = canvas.getContext('2d');
  c.fillStyle = '#112e44';
  c.fillRect(0, 0, 300, 124);
  const mint = '#43e8c4',
    gold = '#ffd06b',
    pink = '#ff786c';
  const line = (a, b, u, v, color) => {
    c.beginPath();
    c.moveTo(a, b);
    c.lineTo(u, v);
    c.strokeStyle = color;
    c.lineWidth = 1.6;
    c.stroke();
  };
  const dot = (a, b, r, color) => {
    c.beginPath();
    c.arc(a, b, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  };
  const text = (str, a = 12, b = 18) => {
    c.fillStyle = 'white';
    c.font = '12px system-ui';
    c.fillText(str, a, b, 278);
  };
  const inputs = [s.parameter + ' ' + fmt(x) + ' ' + s.unit];
  if (s.secondary)
    inputs.push(
      s.secondary.label + ' ' + fmt(state.secondary ?? s.secondary.initial) + ' ' + s.secondary.unit
    );
  let description = '';
  const ratio = (x - s.low) / (s.high - s.low);
  switch (s.id) {
    case 'grid': {
      text(t('lens.resistor') + fmt(y, 1) + ' W');
      line(30, 70, 88, 70, mint);
      line(212, 70, 270, 70, mint);
      for (let i = 0; i < 8; i++) {
        const a = 88 + 15.5 * i;
        line(a, 70, a + 7.75, 49, gold);
        line(a + 7.75, 49, a + 15.5, 70, gold);
      }
      text(t('lens.current') + fmt(x / (state.secondary ?? 20), 2) + ' A', 98, 104);
      break;
    }
    case 'scope':
      text(t('lens.lens'));
      line(104, 27, 104, 115, mint);
      for (let j = -2; j <= 2; j++) {
        line(12, 70 + 17 * j, 104, 70 + 17 * j, gold);
        line(104, 70 + 17 * j, 145 + ratio * 130, 70, gold);
      }
      dot(145 + ratio * 130, 70, 4, pink);
      break;
    case 'port': {
      const force = fmt(x * state.gravity) + ' N';
      description = t('lens.balance', { force, v: fmt(y) });
      text(t('lens.volume') + fmt(y) + ' m³');
      c.fillStyle = '#256ca8';
      c.fillRect(12, 65, 276, 52);
      const draft = 15 * y;
      c.fillStyle = gold;
      c.fillRect(24, 25 + draft, 100, 40);
      c.fillStyle = '#41c7c4';
      c.fillRect(24, 65, 100, draft);
      line(12, 65, 288, 65, mint);
      const centre = 45 + draft;
      for (const dir of [-1, 1]) {
        const tip = centre + dir * 19;
        line(74, centre, 74, tip, '#112e44');
        for (const sign of [-1, 1]) line(74, tip, 74 + sign * 5, tip - dir * 6, '#112e44');
      }
      text(t('lens.up'), 138, 39);
      text(force, 138, 55);
      text(t('lens.down'), 138, 87);
      text(force, 138, 104);
      break;
    }
    case 'dam':
      text(t('lens.pressure'));
      for (let h = 0; h < 80; h++) {
        c.fillStyle = 'hsl(' + (198 - h * 2.4) + ',76%,47%)';
        c.fillRect(20, 30 + h, 140, 1);
        if (h % 10 === 0) line(163, 30 + h, 163 + h * 1.6, 30 + h, gold);
      }
      line(15, 30 + ratio * 80, 160, 30 + ratio * 80, 'white');
      break;
    case 'hospital': {
      text(t('lens.profile') + ' · d = ' + fmt(y, 1) + ' mm');
      line(14, 70, 286, 70, '#7291a5');
      const echoX = 48 + ratio * 204;
      for (let j = 14; j < 286; j++) {
        const p1 = Math.exp(-((j - 34) ** 2) / 42) * Math.sin((j - 34) * 0.9);
        const p2 = 0.72 * Math.exp(-((j - echoX) ** 2) / 56) * Math.sin((j - echoX) * 0.9);
        const n1 = Math.exp(-((j + 1 - 34) ** 2) / 42) * Math.sin((j + 1 - 34) * 0.9);
        const n2 = 0.72 * Math.exp(-((j + 1 - echoX) ** 2) / 56) * Math.sin((j + 1 - echoX) * 0.9);
        line(j, 70 - 30 * (p1 + p2), j + 1, 70 - 30 * (n1 + n2), mint);
      }
      dot(34, 70, 3, gold);
      dot(echoX, 70, 3.5, pink);
      text('t = ' + fmt(x, 0) + ' µs · v = ' + fmt(state.secondary ?? 1540, 0) + ' m/s', 14, 114);
      break;
    }
    case 'sound':
    case 'wave_resonance':
    case 'quantum': {
      text(t('lens.profile'));
      const k =
        s.id === 'quantum'
          ? (0.18 * 400) / x
          : s.id === 'sound'
            ? 0.15 / y
            : (2 * Math.PI) / (16 * y);
      for (let j = 10; j < 288; j++)
        line(j, 70 + 32 * Math.sin(j * k), j + 1, 70 + 32 * Math.sin((j + 1) * k), mint);
      break;
    }
    case 'wind_power': {
      text(t('lens.generator') + fmt(y) + ' kW');
      if (y === 0) {
        const reason = x < 3 ? t('lens.low') : t('lens.cutout');
        description = reason + t('lens.stationary');
        text(reason + t('lens.stopped'), 12, 45);
        text(t('lens.constant'), 12, 69);
        text(t('lens.noVoltage'), 12, 94);
        break;
      }
      description = t('lens.induction');
      // Faraday's law. One ideal coil revolution, each trace normalised independently.
      line(14, 62, 286, 62, '#7291a5');
      const phase = (i) => (2 * Math.PI * i) / 136;
      for (const [fn, ink] of [
        [Math.cos, mint],
        [Math.sin, gold]
      ]) {
        for (let i = 0; i < 136; ++i)
          line(14 + 2 * i, 62 - 31 * fn(phase(i)), 16 + 2 * i, 62 - 31 * fn(phase(i + 1)), ink);
      }
      line(14, 110, 33, 110, mint);
      text(t('lens.flux'), 39, 114);
      line(76, 110, 95, 110, gold);
      text(t('lens.voltage'), 101, 114);
      text(t('lens.turn'), 233, 114);
      break;
    }
    case 'race':
      text(t('lens.braking'));
      for (let j = 0; j < 16; j++) {
        const heat = ((x * x) / 900) * Math.exp(-Math.abs(j - 7.5) / 4);
        c.fillStyle = 'hsl(' + (215 - 210 * heat) + ',82%,54%)';
        c.fillRect(14 + 17 * j, 35, 16, 46);
      }
      text(t('lens.heat') + fmt((x * x) / 2, 1) + ' J/kg', 14, 105);
      break;
    case 'sport': {
      const angle = ((state.secondary ?? 45) * Math.PI) / 180;
      const height = (x ** 2 * Math.sin(angle) ** 2) / (2 * state.gravity);
      // One common metres-to-pixels scale for both axes, fixed across all launch speeds and angles on a planet.
      const maxRange = s.high ** 2 / state.gravity;
      const scale = 176 / maxRange;
      description = t('lens.rangeDescription', { r: fmt(y), h: fmt(height) });
      text(t('lens.trajectory'));
      line(16, 102, 192, 102, '#7291a5');
      line(16, 102, 16, 23, '#7291a5');
      const at = (f) => 102 - 4 * height * scale * f * (1 - f);
      for (let j = 0; j < 60; j++)
        line(16 + (y * scale * j) / 60, at(j / 60), 16 + (y * scale * (j + 1)) / 60, at((j + 1) / 60), mint);
      dot(16 + y * scale, 102, 2.5, gold);
      text('0', 12, 118);
      text(fmt(maxRange) + ' m', 158, 118);
      text(t('lens.range'), 208, 42);
      text(fmt(y) + ' m', 208, 58);
      text(t('lens.height'), 208, 83);
      text(fmt(height) + ' m', 208, 99);
      break;
    }
    case 'park': {
      text(t('lens.energy'));
      const energy = state.gravity * x;
      for (let j = 0; j < 12; j++) {
        const h = (70 * j) / 11;
        c.fillStyle = gold;
        c.fillRect(20 + 22 * j, 30, 17, 70 - h);
        c.fillStyle = mint;
        c.fillRect(20 + 22 * j, 100 - h, 17, h);
      }
      text(fmt(energy, 1) + ' J/kg', 120, 117);
      break;
    }
    case 'air': {
      text(t('lens.air') + fmt(y, 0) + ' N');
      // Airflow streamlines curving faster over the upper camber.
      for (const dy of [-22, -10, 14, 26]) {
        const liftBump = dy < 0 ? -7 : 3;
        line(14, 72 + dy, 92, 72 + dy, '#7291a5');
        line(92, 72 + dy, 152, 72 + dy + liftBump, '#7291a5');
        line(152, 72 + dy + liftBump, 286, 72 + dy, '#7291a5');
      }
      c.fillStyle = gold;
      c.beginPath();
      c.ellipse(144, 72, 54, 11, -0.09, 0, Math.PI * 2);
      c.fill();
      const arrowLen = Math.max(10, Math.min(44, 10 + 34 * ratio));
      line(144, 62, 144, 62 - arrowLen, mint);
      line(144, 62 - arrowLen, 139, 68 - arrowLen, mint);
      line(144, 62 - arrowLen, 149, 68 - arrowLen, mint);
      text('v = ' + fmt(x, 0) + ' m/s · ρ = ' + fmt(state.density, 2) + ' kg/m³', 14, 116);
      break;
    }
    case 'bridge': {
      const angle = (x * Math.PI) / 180;
      const mass = state.secondary ?? 100;
      text(t('lens.bridge') + fmt(y, 1) + ' N');
      const span = 88;
      const dy = Math.max(14, Math.min(58, span * Math.tan(angle) * 0.55));
      const loadY = 92;
      const topY = loadY - dy;
      line(150 - span, topY, 150, loadY, gold);
      line(150 + span, topY, 150, loadY, gold);
      line(150 - span, loadY, 150 + span, loadY, '#7291a5');
      c.fillStyle = mint;
      c.fillRect(136, loadY - 2, 28, 18);
      dot(150 - span, topY, 3, pink);
      dot(150 + span, topY, 3, pink);
      text('θ = ' + fmt(x, 0) + '° · m = ' + fmt(mass, 0) + ' kg · mg = ' + fmt(mass * state.gravity, 0) + ' N', 14, 118);
      break;
    }
    case 'rocket': {
      const mass = state.secondary ?? 1000;
      const weightKN = (mass * state.gravity) / 1000;
      text(t('lens.rocket') + fmt(y, 2) + ' m/s²');
      c.fillStyle = '#e5eef5';
      c.fillRect(54, 48, 20, 44);
      c.fillStyle = pink;
      c.beginPath();
      c.moveTo(54, 48);
      c.lineTo(64, 31);
      c.lineTo(74, 48);
      c.fill();
      const upLen = Math.min(34, 10 + (x / 40) * 24);
      const downLen = Math.min(34, 10 + (weightKN / 40) * 24);
      line(34, 70, 34, 70 - upLen, mint);
      line(34, 70 - upLen, 29, 76 - upLen, mint);
      line(34, 70 - upLen, 39, 76 - upLen, mint);
      line(94, 70, 94, 70 + downLen, gold);
      line(94, 70 + downLen, 89, 64 + downLen, gold);
      line(94, 70 + downLen, 99, 64 + downLen, gold);
      text(t('lens.thrust') + fmt(x, 1) + ' kN', 120, 54);
      text(t('lens.weight') + fmt(weightKN, 2) + ' kN', 120, 76);
      text('m = ' + fmt(mass, 0) + ' kg · g = ' + fmt(state.gravity, 2) + ' m/s²', 120, 102);
      break;
    }
    case 'quake': {
      const mass = state.secondary ?? 1000;
      text(t('lens.quake') + fmt(y, 2) + ' s');
      line(14, 70, 286, 70, '#7291a5');
      const omega = (2 * Math.PI) / Math.max(0.2, y);
      for (let j = 0; j < 136; j++) {
        const t1 = (j / 136) * 3.5;
        const t2 = ((j + 1) / 136) * 3.5;
        const y1 = 70 - 30 * Math.sin(omega * t1) * Math.exp(-t1 * 0.45);
        const y2 = 70 - 30 * Math.sin(omega * t2) * Math.exp(-t2 * 0.45);
        line(14 + 2 * j, y1, 16 + 2 * j, y2, mint);
      }
      text('k = ' + fmt(x, 0) + ' kN/m · m = ' + fmt(mass, 0) + ' kg · f = ' + fmt(1 / y, 2) + ' Hz', 14, 116);
      break;
    }
    default: {
      text(t('lens.model') + fmt(y, 1) + ' ' + s.output);
      const values = Array.from({ length: 51 }, (_, j) =>
        s.solve(s.low + (j * (s.high - s.low)) / 50, state)
      );
      const minV = Math.min(0, ...values);
      const maxV = Math.max(minV + 1e-6, ...values);
      const mapY = (v) => 108 - (74 * (v - minV)) / (maxV - minV);
      values.forEach((v, j) => dot(20 + j * 5, mapY(v), 2, mint));
      dot(20 + ratio * 250, mapY(y), 4, gold);
      text('max ' + fmt(maxV, 1) + ' ' + s.output, 182, 34);
      text(fmt(s.low) + '–' + fmt(s.high) + ' ' + s.unit, 20, 120);
      break;
    }
  }

  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    [s.name, ...inputs, t('lens.result') + fmt(y) + ' ' + s.output, description].filter(Boolean).join('. ')
  );
}
