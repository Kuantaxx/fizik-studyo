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
  const fmt = (value) => value.toLocaleString('tr', { maximumFractionDigits: 3 });
  const inputs = [s.parameter + ' ' + fmt(x) + ' ' + s.unit];
  if (s.secondary)
    inputs.push(
      s.secondary.label + ' ' + fmt(state.secondary ?? s.secondary.initial) + ' ' + s.secondary.unit
    );
  let description = '';
  const ratio = (x - s.low) / (s.high - s.low);
  switch (s.id) {
    case 'grid': {
      text('Dirençte güç · ' + y.toFixed(1) + ' W');
      line(30, 70, 88, 70, mint);
      line(212, 70, 270, 70, mint);
      for (let i = 0; i < 8; i++) {
        const a = 88 + 15.5 * i;
        line(a, 70, a + 7.75, 49, gold);
        line(a + 7.75, 49, a + 15.5, 70, gold);
      }
      text('Akım ' + (x / (state.secondary ?? 20)).toFixed(2) + ' A', 98, 104);
      break;
    }
    case 'scope':
      text('İnce mercek · Paralel ışınlar');
      line(104, 27, 104, 115, mint);
      for (let j = -2; j <= 2; j++) {
        line(12, 70 + 17 * j, 104, 70 + 17 * j, gold);
        line(104, 70 + 17 * j, 145 + ratio * 130, 70, gold);
      }
      dot(145 + ratio * 130, 70, 4, pink);
      break;
    case 'port': {
      const force = fmt(x * state.gravity) + ' N';
      description =
        'Yüzen teknede yukarı yönlü kaldırma kuvveti ve aşağı yönlü ağırlık eşit. Her biri ' +
        force +
        '. Batan hacim ' +
        fmt(y) +
        ' m³.';
      text('Batan hacim  ' + fmt(y) + ' m³');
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
      text('↑ Kaldırma kuvveti', 138, 39);
      text(force, 138, 55);
      text('↓ Ağırlık', 138, 87);
      text(force, 138, 104);
      break;
    }
    case 'dam':
      text('Sıvı basıncı · Derinlikle artar');
      for (let h = 0; h < 80; h++) {
        c.fillStyle = 'hsl(' + (198 - h * 2.4) + ',76%,47%)';
        c.fillRect(20, 30 + h, 140, 1);
        if (h % 10 === 0) line(163, 30 + h, 163 + h * 1.6, 30 + h, gold);
      }
      line(15, 30 + ratio * 80, 160, 30 + ratio * 80, 'white');
      break;
    case 'sound':
    case 'wave_resonance':
    case 'hospital':
    case 'quantum': {
      text('Dalga profili · Şematik');
      const k =
        s.id === 'quantum'
          ? (0.18 * 400) / x
          : s.id === 'sound'
            ? 0.15 / y
            : s.id === 'wave_resonance'
              ? (2 * Math.PI) / (16 * y)
              : 0.09;
      for (let j = 10; j < 288; j++)
        line(j, 70 + 32 * Math.sin(j * k), j + 1, 70 + 32 * Math.sin((j + 1) * k), mint);
      break;
    }
    case 'wind_power': {
      text('Jeneratör · ' + fmt(y) + ' kW');
      if (y === 0) {
        const reason = x < 3 ? 'Rüzgâr yetersiz' : 'Koruma duruşu';
        description = reason + '. Rotor duruyor. Manyetik akı sabit ve indüksiyon gerilimi sıfır.';
        text(reason + ' · Rotor duruyor', 12, 45);
        text('Sabit manyetik akı', 12, 69);
        text('İndüksiyon gerilimi  0 V', 12, 94);
        break;
      }
      description =
        'Bir devirde manyetik akı kosinüs biçiminde değişir. Akının değişim hızı en büyükken indüksiyon geriliminin büyüklüğü de en büyük olur. İki eğri kendi tepe değerlerine göre ölçeklendi.';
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
      text('Akı', 39, 114);
      line(76, 110, 95, 110, gold);
      text('İndüksiyon gerilimi', 101, 114);
      text('1 devir', 233, 114);
      break;
    }
    case 'race':
      text('Frenleme · Kinetik enerjiden ısıya');
      for (let j = 0; j < 16; j++) {
        const heat = ((x * x) / 900) * Math.exp(-Math.abs(j - 7.5) / 4);
        c.fillStyle = 'hsl(' + (215 - 210 * heat) + ',82%,54%)';
        c.fillRect(14 + 17 * j, 35, 16, 46);
      }
      text('Birim kütlede ısı  ' + ((x * x) / 2).toFixed(1) + ' J/kg', 14, 105);
      break;
    case 'sport': {
      const angle = ((state.secondary ?? 45) * Math.PI) / 180;
      const height = (x ** 2 * Math.sin(angle) ** 2) / (2 * state.gravity);
      // One common metres-to-pixels scale for both axes, fixed across all launch speeds and angles on a planet.
      const maxRange = s.high ** 2 / state.gravity;
      const scale = 176 / maxRange;
      description =
        'Menzil ' +
        fmt(y) +
        ' m, en büyük yükseklik ' +
        fmt(height) +
        ' m. Eksenlerin ölçeği eşit. Sabit açıda sürat iki katına çıktığında menzil dört katına çıkar.';
      text('Eğik atış · Eşit eksen ölçeği');
      line(16, 102, 192, 102, '#7291a5');
      line(16, 102, 16, 23, '#7291a5');
      const at = (f) => 102 - 4 * height * scale * f * (1 - f);
      for (let j = 0; j < 60; j++)
        line(16 + (y * scale * j) / 60, at(j / 60), 16 + (y * scale * (j + 1)) / 60, at((j + 1) / 60), mint);
      dot(16 + y * scale, 102, 2.5, gold);
      text('0', 12, 118);
      text(fmt(maxRange) + ' m', 158, 118);
      text('Menzil', 208, 42);
      text(fmt(y) + ' m', 208, 58);
      text('Yükseklik', 208, 83);
      text(fmt(height) + ' m', 208, 99);
      break;
    }
    case 'park': {
      text('Enerji dönüşümü · Potansiyel → kinetik');
      const energy = state.gravity * x;
      for (let j = 0; j < 12; j++) {
        const h = (70 * j) / 11;
        c.fillStyle = gold;
        c.fillRect(20 + 22 * j, 30, 17, 70 - h);
        c.fillStyle = mint;
        c.fillRect(20 + 22 * j, 100 - h, 17, h);
      }
      text(energy.toFixed(1) + ' J/kg', 120, 117);
      break;
    }
    default:
      text('Model eğrisi · ' + s.parameter + ' → ' + s.output);
      const values = Array.from({ length: 51 }, (_, j) =>
        s.solve(s.low + (j * (s.high - s.low)) / 50, state)
      );
      const max = Math.max(...values);
      values.forEach((v, j) => dot(20 + j * 5, 110 - (80 * v) / max, 2, mint));
      dot(20 + ratio * 250, 110 - (80 * y) / max, 4, gold);
  }

  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    [s.name, ...inputs, 'Sonuç ' + fmt(y) + ' ' + s.output, description].filter(Boolean).join('. ')
  );
}
