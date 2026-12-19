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
  const ratio = (x - s.low) / (s.high - s.low);
  switch (s.id) {
    case 'grid': {
      text('Elektrik alanı · Paralel levhalar');
      for (const a of [45, 255]) line(a, 30, a, 112, a < 100 ? pink : mint);
      for (let j = 0; j < 3 + Math.round(6 * ratio); j++) {
        const h = 38 + (j * 65) / (2 + Math.round(6 * ratio));
        line(45, h, 255, h, gold);
        line(153, h, 146, h - 4, gold);
        line(153, h, 146, h + 4, gold);
      }
      text('+', 22, 76);
      text('−', 266, 76);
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
    case 'dam':
    case 'port':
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
              ? 0.12 * x
              : 0.09;
      for (let j = 10; j < 288; j++)
        line(j, 70 + 32 * Math.sin(j * k), j + 1, 70 + 32 * Math.sin((j + 1) * k), mint);
      break;
    }
    case 'wind_power':
      text('Jeneratör · Tel çevresindeki manyetik alan');
      for (let j = 1; j <= 4; j++) {
        c.beginPath();
        c.ellipse(150, 70, 24 * j, 10 * j, 0, 0, Math.PI * 2);
        c.strokeStyle = mint;
        c.stroke();
        line(150, 70 - 10 * j, 157, 74 - 10 * j, mint);
      }
      dot(150, 70, 6, gold);
      break;
    case 'race':
      text('Frenleme · Kinetik enerjiden ısıya');
      for (let j = 0; j < 16; j++) {
        const heat = ((x * x) / 900) * Math.exp(-Math.abs(j - 7.5) / 4);
        c.fillStyle = 'hsl(' + (215 - 210 * heat) + ',82%,54%)';
        c.fillRect(14 + 17 * j, 35, 16, 46);
      }
      text('Birim kütlede ısı  ' + ((x * x) / 2).toFixed(1) + ' J/kg', 14, 105);
      break;
    case 'sport':
    case 'park': {
      text(s.id === 'sport' ? 'Eğik atış · Eşit eksen ölçeği' : 'Enerji dönüşümü · Potansiyel → kinetik');
      if (s.id === 'sport') {
        for (let j = 0; j <= 50; j++) dot(20 + j * 5, 107 - ((250 * j) / 50) * (1 - j / 50), 2, mint);
      } else {
        const energy = state.gravity * x;
        for (let j = 0; j < 12; j++) {
          const h = (70 * j) / 11;
          c.fillStyle = gold;
          c.fillRect(20 + 22 * j, 30, 17, 70 - h);
          c.fillStyle = mint;
          c.fillRect(20 + 22 * j, 100 - h, 17, h);
        }
        text(energy.toFixed(1) + ' J/kg', 120, 117);
      }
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
}
