// Materials and apparatus for the interactive, top-down sandbox workbenches.

const UNIT = Math.PI * 2;

function linear(ctx, x0, y0, x1, y1, stops) {
  const ramp = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([position, color]) => ramp.addColorStop(position, color));
  return ramp;
}

function plate(ctx, x, y, width, height, radius, fill, edge, lineWidth = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function disk(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, UNIT);
  ctx.fill();
}

function stroke(ctx, color, width, points) {
  ctx.beginPath();
  for (const [index, [x, y]] of points.entries()) ctx[index ? 'lineTo' : 'moveTo'](x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function print(ctx, text, x, y, color, size = 10, align = 'center', font = 'system-ui, sans-serif') {
  ctx.font = `650 ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function hardware(ctx, x, y, radius = 4) {
  disk(ctx, x, y + 1, radius, '#182126');
  const metal = linear(ctx, x - radius, y - radius, x + radius, y + radius,
    [[0, '#d2dde1'], [.55, '#667e88'], [1, '#b0c2cc']]);
  disk(ctx, x, y, radius - .4, metal);
  stroke(ctx, '#233740', 1, [[x - radius * .47, y + 1], [x + radius * .47, y - 1]]);
}

// Local file URLs can share the UI's CSS images, but drawing them into Canvas
// would prevent PNG export. The same renderer supplies the procedural finish.
function loadMaterial(name) {
  if (typeof document === 'undefined' || document.location.protocol === 'file:') return null;
  const image = new Image();
  image.src = new URL(`assets/lab/${name}`, document.baseURI).href;
  return image;
}

function usable(image) {
  return Boolean(image?.complete && image.naturalWidth);
}

let benchTexture;
let benchSurface;

export function drawApparatusBench(ctx, w, h, pal, surface = 'circuit') {
  if (benchTexture === undefined) benchTexture = loadMaterial('graphite.webp');
  const hasTexture = usable(benchTexture);
  const key = `${w}:${h}:${surface}:${hasTexture}`;
  if (benchSurface?.key !== key) {
    const canvas = document.createElement('canvas');
    canvas.width = w * 2;
    canvas.height = h * 2;
    const layer = canvas.getContext('2d');
    layer.scale(2, 2);
    drawBenchSurface(layer, w, h, pal, surface);
    benchSurface = { key, canvas };
  }
  ctx.drawImage(benchSurface.canvas, 0, 0, w, h);
}

const BENCH_FINISH = {
  circuit: ['#4e6363', '#293e42'],
  optics: ['#374350', '#1c2834'],
  mechanics: ['#4b535b', '#333c44'],
  waves: ['#485b64', '#2d444f'],
  fields: ['#465756', '#2a3d3f'],
  fluids: ['#435664', '#253640'],
  heat: ['#4b565e', '#293941'],
  gas: ['#445865', '#2c3f4d'],
  quantum: ['#3e4957', '#25313e'],
};

function drawBenchSurface(ctx, w, h, pal, surface) {
  ctx.save();
  ctx.shadowColor = '#02070cb8';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  plate(ctx, 8, 8, w - 16, h - 18, 13, '#111d25');
  ctx.restore();
  const steel = linear(ctx, 0, 6, w * .25, h, [
    [0, '#99adb6'], [.035, '#50646d'], [.27, '#71868d'], [.54, '#354952'], [.89, '#566872'], [1, '#95a5a8'],
  ]);
  plate(ctx, 8, 6, w - 16, h - 22, 10, steel, '#abb9bc', .65);
  plate(ctx, 13, 11, w - 26, h - 31, 7, '#253940', '#14222b', 1.6);
  plate(ctx, 16, 14, w - 32, h - 36, 5, '#1a2d36', '#d7e8ec55', .8);

  const [lit, dark] = BENCH_FINISH[surface];
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(19, 16, w - 38, h - 41, 4);
  ctx.clip();
  ctx.fillStyle = linear(ctx, 0, 18, w * .42, h, [[0, lit], [1, dark]]);
  ctx.fillRect(19, 16, w - 38, h - 41);
  if (usable(benchTexture)) {
    ctx.globalAlpha = .5;
    ctx.globalCompositeOperation = 'soft-light';
    ctx.drawImage(benchTexture, 19, 16, w - 38, h - 41);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  } else {
    for (let i = 0; i < 2300; i++) {
      const px = (i * 117.497) % w, py = (i * 171.638) % h;
      ctx.fillStyle = i % 4 === 0 ? '#d7eeee21' : '#081b2227';
      ctx.fillRect(px, py, 1.1 + i % 3 * .4, .55);
    }
  }

  const light = ctx.createRadialGradient(w * .32, h * .19, 5, w * .39, h * .28, w * .65);
  light.addColorStop(0, '#f2f1da22');
  light.addColorStop(.53, '#d8e0db05');
  light.addColorStop(1, '#06111e70');
  ctx.fillStyle = light;
  ctx.fillRect(19, 16, w - 38, h - 41);
  if (surface === 'circuit') drawCircuitGrid(ctx, w, h, pal);
  if (surface === 'optics') drawOpticalBreadboard(ctx, w, h);
  if (surface === 'mechanics') drawMeasurementRail(ctx, w, h);
  ctx.restore();

  stroke(ctx, '#e9f4f580', .8, [[18,15],[w-18,15]]);
  stroke(ctx, '#091b23bb', 1.6, [[18,h-24],[w-18,h-24]]);
  for (const x of [14, w - 14]) for (const y of [12, h - 21]) hardware(ctx, x, y, 3.5);
  stroke(ctx, '#152631', 3, [[22,h-14],[w-22,h-14]]);
  stroke(ctx, '#6d7e847f', 1, [[27,h-11],[w-27,h-11]]);
}

function drawCircuitGrid(ctx, w, h, pal) {
  const step = 28;
  ctx.beginPath();
  for (let x = step; x < w - 20; x += step) { ctx.moveTo(x, 19); ctx.lineTo(x, h - 25); }
  for (let y = step; y < h - 25; y += step) { ctx.moveTo(19, y); ctx.lineTo(w - 19, y); }
  ctx.lineWidth = .65;
  ctx.strokeStyle = pal.gridMinor;
  ctx.stroke();
  ctx.fillStyle = '#d6e4d66b';
  for (let x = step; x < w - 20; x += step) for (let y = step; y < h - 25; y += step) {
    ctx.fillRect(x - .6, y - .6, 1.2, 1.2);
  }
}

function drawOpticalBreadboard(ctx, w, h) {
  const step = 25;
  for (let x = step * 2; x < w - step; x += step) for (let y = step * 2; y < h - step; y += step) {
    disk(ctx, x, y + .7, 1.65, '#a4c1d361');
    disk(ctx, x, y, 1.6, '#101f2baa');
    disk(ctx, x - .35, y - .4, .8, '#0a1821bb');
  }
}

function drawMeasurementRail(ctx, w, h) {
  const y = h - 42;
  const finish = linear(ctx, 0, y - 8, 0, y + 19,
    [[0, '#aebbbf'], [.1, '#697e85'], [.48, '#3d515a'], [1, '#223238']]);
  plate(ctx, 20, y, w - 40, 18, 2, finish, '#223d48');
  for (let x = 40; x < w - 30; x += 10) {
    const major = x % 40 === 0;
    stroke(ctx, major ? '#edf3e8' : '#b8c8c48d', .75, [[x, y + 2], [x, y + (major ? 9 : 5)]]);
    if (major && x % 80 === 0) print(ctx, (x / 40).toFixed(0), x, y + 13, '#eff2df', 7);
  }
}

function chassis(ctx, width, height, selected, tint = '#d1d4c9') {
  const x = -width / 2;
  const y = -height / 2;
  const dark = '#152d36';
  ctx.save();
  ctx.shadowColor = '#03101cbb';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetX = 2.8;
  ctx.shadowOffsetY = 5.4;
  plate(ctx, x, y + 3, width, height + 2, 7, dark);
  ctx.restore();
  const bevel = linear(ctx, x, y, x + width * .7, y + height,
    [[0, '#edf6ef'], [.09, tint], [.62, tint], [.87, '#566b73'], [1, '#243c48']]);
  plate(ctx, x, y, width, height, 6, bevel, selected ? '#ffe09a' : '#b3c4c3', selected ? 1.65 : .85);
  plate(ctx, x + 3, y + 3, width - 6, height - 6, 4, 'transparent', '#e3f5fc50', .7);
  for (let i = 0; i < 5; i++) {
    const slotY = y + height - 8 - i * 2.05;
    stroke(ctx, '#101c2480', .75, [[x + 6, slotY], [x + 11, slotY]]);
    stroke(ctx, '#e4eeef4f', .55, [[x + 6, slotY + .7], [x + 11, slotY + .7]]);
  }
}

export const CIRCUIT_INSTRUMENTS = {
  battery: ['DC kaynak', 27, 38], current: ['Akım kaynağı', 26, 36],
  resistor: ['Direnç', 25, 24], thermistor: ['NTC', 25, 26], ldr: ['Fotodirenç', 25, 26],
  switch: ['Anahtar', 25, 26], bulb: ['Ampul', 25, 27],
  ammeter: ['Ampermetre', 27, 34], voltmeter: ['Voltmetre', 27, 34]
};

export const PATCH_FINISHES = {
  red: ['#421814','#be5041','#ffc0a5'],
  navy: ['#0d1218','#2d3e4c','#9babb1'],
  blue: ['#123849','#368baf','#b5deeb'],
  amber: ['#4e2c10','#b7853b','#ffdda2']
};

export function drawPatchCable(ctx, points, finish, selected) {
  const [edge, sleeve, highlight] = PATCH_FINISHES[finish];
  const path = points.map(({x,y})=>[x,y]);
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  stroke(ctx, '#08161980', 11, path.map(([x,y])=>[x+2,y+3.2]));
  if (selected) stroke(ctx, '#ffe2a0aa', 13, path);
  stroke(ctx, edge, 8, path);
  stroke(ctx, sleeve, 5.6, path);
  stroke(ctx, highlight, 1, path.map(([x,y])=>[x-.7,y-1.5]));
  ctx.restore();
}

export function drawBindingPost(ctx, x, y, finish, joined, highlighted) {
  const [edge,sleeve,shine] = PATCH_FINISHES[finish];
  ctx.save();
  if (highlighted) {
    disk(ctx,x,y,11,'#fde1a99a');
    disk(ctx,x,y,9,'#192930');
  }
  disk(ctx,x,y+1.5,7.1,'#0b171b');
  disk(ctx,x,y,6.5,linear(ctx,x-5,y-5,x+5,y+5,[[0,'#d5c098'],[.65,'#705536'],[1,'#dec38a']]));
  disk(ctx, x, y, 5.2, linear(ctx, x-4, y-4, x+4, y+4, [[0,shine],[.38,sleeve],[1,edge]]));
  disk(ctx, x, y, 3, '#111a1d');
  if (joined) {
    disk(ctx, x, y, 2.5, linear(ctx, x-2, y-2, x+2, y+2, [[0,'#fff8d6'],[.4,shine],[1,sleeve]]));
    disk(ctx, x - .8, y - 1, .9, '#faf0d1a6');
  }
  ctx.restore();
}

function valueFor(comp, readout, resistance) {
  if (comp.type==='battery') return `${comp.voltage} V`;
  if (comp.type==='current') return `${(comp.current ?? 0).toFixed(2)} A`;
  if (comp.type==='ammeter') return readout.invalid ? '—' : `${(Math.abs(readout.i) < .005 ? 0 : readout.i).toFixed(2)} A`;
  if (comp.type==='voltmeter') return readout.invalid ? '—' : `${(Math.abs(readout.dv) < .005 ? 0 : readout.dv).toFixed(2)} V`;
  if (comp.type==='switch') return comp.closed ? 'Kapalı' : 'Açık';
  if (comp.type==='bulb') return readout.invalid ? '—' : `${readout.power.toFixed(2)} W`;
  return `${resistance < 10 ? resistance.toFixed(1) : Math.round(resistance)} Ω`;
}

function display(ctx, text, x, y, width, height, color = '#a3f0df') {
  const glass = linear(ctx, x, y - height / 2, x, y + height / 2,
    [[0, '#314f5a'], [.18, '#0b181e'], [.68, '#101f21'], [1, '#243b42']]);
  plate(ctx,x-width/2,y-height/2,width,height,3,glass,'#78939d');
  stroke(ctx, '#a3b7c044', .7, [[x - width / 2 + 3, y - height / 2 + 2], [x + width / 2 - 3, y - height / 2 + 2]]);
  print(ctx,text,x,y+.2,color,Math.min(height * .53, (width-6)/(text.length*.63)),'center','monospace');
}

function knob(ctx, x, y, radius, color) {
  disk(ctx, x + .7, y + 1.4, radius + .5, '#111b21a8');
  const cap = linear(ctx, x - radius, y - radius, x + radius, y + radius,
    [[0, '#e6e9d2'], [.34, color], [1, '#21343d']]);
  disk(ctx, x, y, radius, cap);
  disk(ctx, x, y, radius * .68, color);
  stroke(ctx, '#f3eee1', .85, [[x,y-radius*.73],[x,y-radius*.33]]);
}

function drawBulb(ctx, glow) {
  disk(ctx, 0, 2, 20.8, '#152828');
  const brass = linear(ctx, -15, -15, 15, 15, [[0,'#eee09b'],[.24,'#927144'],[.47,'#d3a76b'],[.72,'#63432d'],[1,'#b68f58']]);
  disk(ctx, 0, 0, 19.4, brass);
  disk(ctx, 0, 0, 17.2, '#253837');
  const glass = ctx.createRadialGradient(-4,-6,1,0,0,17);
  glass.addColorStop(0, glow > .01 ? '#fff8c4' : '#dfeeed');
  glass.addColorStop(.3, glow > .01 ? '#eabf75' : '#879e9b');
  glass.addColorStop(.78, glow > .01 ? '#936b45' : '#4f665f');
  glass.addColorStop(.93, '#cedccebb');
  glass.addColorStop(1, '#385750d0');
  disk(ctx, 0, 0, 16.5, glass);
  stroke(ctx, glow > .01 ? '#fff5c2' : '#444838', 1.1, [[-9,5],[-6,-3],[-3,2],[0,-3],[3,2],[6,-3],[9,5]]);
  for (const side of [-1,1]) disk(ctx, side*8, 5.5, 1.15, '#b7a57c');
  ctx.beginPath();
  ctx.arc(0, 0, 12.6, 3.65, 4.72);
  ctx.strokeStyle = '#fafcf1a3';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  disk(ctx, -4.5, -8, 1.3, '#ffffefc4');
}

let circuitHardware;

const HARDWARE_SPRITE = {
  battery: [0, 0, 127], bulb: [2, 0, 151],
  ammeter: [1, 1, 146], voltmeter: [2, 1, 152],
  current: [0, 2, 126], thermistor: [1, 2, 60], ldr: [2, 2, 87],
};

function getCircuitHardware() {
  if (circuitHardware === undefined) circuitHardware = loadMaterial('circuit-hardware.webp');
  return circuitHardware;
}

function drawHardwareSprite(ctx, type, x, y, width, height) {
  const [column, row, sourceHeight] = HARDWARE_SPRITE[type];
  const sx = column * 160 + 4;
  const sy = row * 160 + Math.floor((160 - sourceHeight) / 2);
  ctx.drawImage(circuitHardware, sx, sy, 152, sourceHeight, x, y, width, height);
}

let opticalHardware;

const OPTICAL_SPRITE = {
  laser: [4,29,152,101], prism: [164,14,152,131], tube: [324,46,152,67], probe: [548,4,23,152],
  magnet: [4,215,152,49], compass: [164,164,151,152], wood: [324,165,152,150], ice: [484,165,152,150],
  aluminum: [4,325,152,150], iron: [164,325,152,150], gold: [324,325,152,150],
};

function getOpticalHardware() {
  if (opticalHardware === undefined) opticalHardware = loadMaterial('optical-hardware.webp');
  return opticalHardware;
}

function drawOpticalSprite(ctx, type, x, y, width, height) {
  const image = getOpticalHardware();
  if (!usable(image)) return false;
  const [sx, sy, sw, sh] = OPTICAL_SPRITE[type];
  ctx.drawImage(image, sx, sy, sw, sh, x, y, width, height);
  return true;
}

const CIRCUIT_HOUSING = {
  battery: '#d0cabb', current: '#b57e4a', ammeter: '#5c7d94', voltmeter: '#abbfc1',
  switch: '#54636a', bulb: '#626c65', resistor: '#6a7e84', thermistor: '#6a7e84', ldr: '#6a7e84',
};

export function drawCircuitInstrument(ctx, comp, readout, resistance, selected, viewScale = 1, showId = false, showLabel = true) {
  const [name,halfX,halfY] = CIRCUIT_INSTRUMENTS[comp.type];
  const angle = (comp.rot || 0) * Math.PI / 180;
  const value = valueFor(comp,readout,resistance);
  const meter = comp.type === 'ammeter' || comp.type === 'voltmeter';
  const source = comp.type === 'battery' || comp.type === 'current';
  ctx.save();
  ctx.translate(comp.x,comp.y);
  ctx.rotate(angle);
  const photo = usable(getCircuitHardware());
  if (photo && (source || meter)) {
    ctx.save();
    ctx.shadowColor = '#091420c4';
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 4;
    ctx.shadowBlur = 8;
    drawHardwareSprite(ctx, comp.type, -halfX, -halfY, halfX * 2, halfY * 2);
    ctx.restore();
    if (selected) plate(ctx,-halfX,-halfY,halfX*2,halfY*2,5,'transparent','#ffe09f',1.6);
    if (comp.type === 'ammeter') {
      // This virtual module connects through the binding posts at the sides.
      plate(ctx, -19, 15, 38, 13, 2, '#142a3d', '#5b7686', .6);
      print(ctx, 'DC', 0, 21.5, '#e8f2ee', 6.7);
    }
  } else {
    chassis(ctx, halfX*2-1, halfY*2, selected, CIRCUIT_HOUSING[comp.type]);
  }
  if (source || meter) {
    if (!photo) {
      for (const x of [-halfX+7,halfX-7]) {
        for (const y of [-halfY+7,halfY-7]) hardware(ctx,x,y,2.7);
      }
      knob(ctx, 10, 12, source ? 5.7 : 4.3, comp.type==='battery'?'#ca7b47':'#849fa4');
      disk(ctx,-12,10,1.8,'#135346');
      disk(ctx,-12.3,9.6,1.1,'#c3f8b9');
    }
    if (photo) {
      const screenCenterY = comp.type === 'battery' ? -11 : comp.type === 'current' ? -8.7 : -9.8;
      print(ctx, value, 0, screenCenterY, '#c6f2ba', Math.min(11, 54 / value.length), 'center', 'monospace');
    } else {
      display(ctx, value, 0, -7, 41, 20);
    }
    if (comp.type==='battery' || meter) {
      const forward = comp.type === 'ammeter';
      const darkInk = comp.type === 'voltmeter' || comp.type === 'battery' ? '#18313a' : '#f0f3ee';
      const plusInk = comp.type === 'ammeter' ? '#ffd4ad' : '#8c3832';
      print(ctx,forward ? '+' : '−',-halfX+4,4,forward ? plusInk : darkInk,7.5);
      print(ctx,forward ? '−' : '+',halfX-4,4,forward ? darkInk : plusInk,7.5);
    }
  } else if (comp.type==='switch') {
    const bed = linear(ctx, 0, -13, 0, 13, [[0,'#2a414c'],[.75,'#17252a'],[1,'#253c43']]);
    plate(ctx,-21,-13,42,26,4,bed,'#849499');
    for (const x of [-17, 17]) hardware(ctx, x, 8, 2.1);
    for (const x of [-13,13]) {
      disk(ctx,x,1,5.2,'#92754d');
      disk(ctx,x,0,2.9,'#d8bb82');
    }
    ctx.lineCap='round';
    const leverY = comp.closed ? 0 : -17;
    stroke(ctx,'#101b20a0',8,[[-14,3],[15,leverY+4]]);
    stroke(ctx,'#826041',6.3,[[-14,0],[14,leverY]]);
    stroke(ctx,'#cc9f63',4,[[-14,-1],[14,leverY - 1]]);
    stroke(ctx,'#ffe7b4',1,[[-14,-2],[14,leverY - 2]]);
    hardware(ctx, -13, 0, 2.5);
    plate(ctx,8,leverY-4,12,8,2,'#813e32','#e19778');
    stroke(ctx,'#f5ad83',1,[[9,leverY-2],[17,leverY-2]]);
  } else if (comp.type==='bulb') {
    const glow = readout.invalid ? 0 : Math.min(1, Math.sqrt(Math.max(0,readout.power) / 3));
    if (glow>0) {
      const halo=ctx.createRadialGradient(0,0,5,0,0,31);
      halo.addColorStop(0,`rgba(255,205,123,${.64*glow})`);
      halo.addColorStop(1,'#f7a75400');
      disk(ctx,0,0,31,halo);
    }
    if (photo) {
      drawHardwareSprite(ctx, 'bulb', -20.5, -20.5, 41, 41);
      if (glow > .01) {
        const lit = ctx.createRadialGradient(0, -1.2, 1, 0, 0, 17);
        lit.addColorStop(0, `rgba(255,241,170,${.84*glow})`);
        lit.addColorStop(.36, `rgba(255,191,112,${.66*glow})`);
        lit.addColorStop(1, '#ffc17000');
        disk(ctx, 0, 0, 17, lit);
        stroke(ctx, '#fff5c9', 1, [[-7,-1.6],[7,-1.6]]);
      }
    } else drawBulb(ctx, glow);
  } else {
    plate(ctx, -23, -12, 46, 24, 4, '#203640', '#829497', .7);
    stroke(ctx,'#111d21',4.6,[[-24,2],[24,2]]);
    stroke(ctx,'#969e96',3.2,[[-24,1],[24,1]]);
    stroke(ctx,'#dce6dd',.8,[[-24,.4],[24,.4]]);
    if (comp.type==='resistor') {
      const ceramic=linear(ctx,0,-8,0,8,[[0,'#f0dcb2'],[.35,'#d3ab70'],[1,'#865c32']]);
      plate(ctx,-15,-7.5,30,15,7,ceramic,'#705337');
      const bands=['#262423','#6d4431','#ae423a','#cc7136','#e3bc49','#48866b','#476caa','#955ea2','#8c9595','#f3ead7'];
      let exponent = Math.floor(Math.log10(resistance)) - 1;
      let digits = Math.round(resistance / 10 ** exponent);
      if (digits === 100) { digits = 10; exponent++; }
      const multiplier = exponent === -1 ? '#bd9a4c' : exponent === -2 ? '#b9c4c5' : bands[exponent];
      ctx.save();
      ctx.clip();
      for (const [i,color] of [bands[Math.floor(digits/10)],bands[digits%10],multiplier,'#c89731'].entries()) {
        ctx.fillStyle = color ?? '#41413d';
        ctx.fillRect(-11+i*6.4,-7.5,2.8,15);
      }
      stroke(ctx, '#fff4db54', 1.25, [[-10,-4.5],[10,-4.5]]);
      ctx.restore();
    } else if (photo) {
      const height = comp.type === 'ldr' ? 24 : 19;
      drawHardwareSprite(ctx, comp.type, -22, 1-height/2, 44, height);
    } else if (comp.type==='thermistor') {
      disk(ctx,0,0,10.5,linear(ctx,-4,-8,6,8,[[0,'#e19977'],[.36,'#9b4437'],[1,'#432222']]));
      print(ctx,'NTC',0,.5,'#fff2dc',6.6);
    } else {
      disk(ctx,0,0,11.2,'#825d36');
      disk(ctx,0,0,9.4,'#e5be80');
      stroke(ctx,'#87463e',1.5,[[-6,-5],[-6,4],[-3,4],[-3,-4],[0,-4],[0,4],[3,4],[3,-4],[6,-4],[6,5]]);
    }
  }
  ctx.restore();

  if (!showLabel) return;
  // An upright tag remains readable when the user rotates the component.
  const halfHeight = Math.abs(Math.sin(angle))*halfX + Math.abs(Math.cos(angle))*halfY;
  ctx.save();
  const fontSize = Math.max(7, Math.min(20, 11 / Math.max(.25, viewScale)));
  const tag=showId?`${name} ${comp.id}`:name;
  const label = (source || meter) && Math.cos(angle) > .9 ? tag : `${tag}  ${value}`;
  ctx.font=`650 ${fontSize}px system-ui, sans-serif`;
  const width=ctx.measureText(label).width+12;
  const height=fontSize+6;
  const y=fontSize>11&&comp.type==='bulb'?comp.y-halfHeight-height-7:comp.y+halfHeight+7;
  plate(ctx,comp.x-width/2,y,width,height,4,'#0e2028',selected?'#d8b575':'#47636c');
  print(ctx,label,comp.x,y+height/2,selected?'#ffe1a4':'#e1eef0',fontSize);
  ctx.restore();
}

function shape(ctx, points, fill, edge, lineWidth = 1) {
  ctx.beginPath();
  points.forEach(([x,y],index)=>ctx[index?'lineTo':'moveTo'](x,y));
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill();
  ctx.strokeStyle=edge;
  ctx.lineWidth=lineWidth;
  ctx.stroke();
}

export function drawOpticalMount(ctx, type, half, selected) {
  const edge=selected?'#f2d294':'#65858f';
  if (['laser','laser3','white'].includes(type)) {
    const height = type==='laser3' ? 56 : 35;
    const indicator = type==='white' ? '#fff2bd' : '#ff8c76';
    if (type !== 'laser3' && drawPhotoEmitter(ctx, -34, -height / 2, 58, height, indicator, selected)) return true;
    chassis(ctx,65,height,selected,type==='white'?'#b4b6a6':'#557e95');
    for (let x=-26;x<-4;x+=5) stroke(ctx,'#152731',2,[[x,-height/2+5],[x,height/2-5]]);
    if (type==='laser3') for (const y of [-20,0,20]) {
      plate(ctx,17,y-5,18,10,3,'#32464d','#c3b189');
      disk(ctx,24,y,2.6,indicator);
    } else {
      plate(ctx,16,-9,20,18,3,'#32464d','#c3b189');
      disk(ctx,22,0,4.2,indicator);
    }
    hardware(ctx,-24,height/2-6,2.6);
    print(ctx,type==='white'?'IŞIK':'LAZER',1,0,'#c6d8db',8);
    return true;
  }
  if(type==='screen'||type==='blocker'||type==='slab') {
    const hx = type==='slab'?19:8;
    const fill=type==='screen'
      ? linear(ctx,-hx,0,hx,0,[[0,'#718a9b'],[.27,'#c2d1d4'],[.70,'#eff6ed'],[1,'#8da0a8']])
      : type==='slab'
        ? linear(ctx,-hx,0,hx,0,[[0,'#b5ebf39c'],[.14,'#397a8c77'],[.63,'#99dce147'],[1,'#99dce1ab']])
        : linear(ctx,-hx,0,hx,0,[[0,'#7a8b90'],[.22,'#2d3e44'],[1,'#111d22']]);
    plate(ctx,-hx,-half,hx*2,half*2,4,fill,edge,1.3);
    for (const y of [-half+2, half-2]) {
      plate(ctx,-hx-4,y-4,hx*2+8,8,3,'#22343b','#69838b');
      hardware(ctx,0,y,2.6);
    }
    return true;
  }
  if(type==='convex'||type==='concave') {
    const convex=type==='convex';
    const glass=linear(ctx,-14,0,14,0,[[0,'#75c3d6af'],[.25,'#57a1bd46'],[.59,'#4878a23e'],[.85,'#c9f9ff9e'],[1,'#51a8bfbb']]);
    ctx.beginPath();
    if(convex) {
      ctx.moveTo(0,-half);ctx.quadraticCurveTo(29,0,0,half);ctx.quadraticCurveTo(-29,0,0,-half);
    } else {
      ctx.moveTo(-14,-half);ctx.lineTo(14,-half);ctx.quadraticCurveTo(1,0,14,half);
      ctx.lineTo(-14,half);ctx.quadraticCurveTo(-1,0,-14,-half);
    }
    ctx.closePath();ctx.fillStyle=glass;ctx.fill();ctx.strokeStyle=selected?edge:'#92d7e4';
    ctx.lineWidth=1.6;ctx.stroke();
    for(const y of [-half,half]) {
      plate(ctx,-22,y-5,44,10,4,'#263c44',edge);
      hardware(ctx,-15,y,2.5);hardware(ctx,15,y,2.5);
    }
    return true;
  }
  if(type==='mirror_flat') {
    const metal=linear(ctx,-7,0,10,0,[[0,'#486775'],[.16,'#e6f4f1'],[.48,'#b9d4dd'],[.81,'#70858a'],[1,'#223b46']]);
    plate(ctx,-5,-half,15,half*2,4,metal,edge);
    for(const y of [-half,half]) {
      plate(ctx,-10,y-5,25,10,4,'#253f48',edge);
      hardware(ctx,3,y,2.8);
    }
    return true;
  }
  if(type==='prism') {
    const corners=Array.from({length:3},(_,i)=>{
      const a=-Math.PI/2+i*UNIT/3;return [Math.cos(a)*half,Math.sin(a)*half];
    });
    const span = Math.sqrt(3) * half;
    if (drawOpticalSprite(ctx, 'prism', -span/2, -half, span, half*1.5)) {
      if (selected) shape(ctx, corners, 'transparent', '#ffe2ab', 1.3);
      return true;
    }
    const glass=linear(ctx,-half,-half,half,half,[[0,'#c0f3fb88'],[.32,'#507eaa6b'],[.62,'#2f859f55'],[1,'#bfecfa99']]);
    shape(ctx,corners,glass,selected?edge:'#b4e2ea',1.6);
    const inner=corners.map(([x,y])=>[x*.91,y*.91]);
    shape(ctx,inner,'#61b3d316','#c0e9f268',1);
    stroke(ctx,'#e5f9f881',1.3,[inner[0],inner[2]]);
    stroke(ctx,'#173d5b9e',2,[inner[1],inner[2]]);
    return true;
  }
  return false;
}

export function drawFieldApparatus(ctx, item, selected) {
  ctx.save();
  ctx.translate(item.x,item.y);
  if(item.type==='magnet') {
    ctx.rotate((item.angle||0)*Math.PI/180);
    ctx.shadowColor = '#091420ba';
    ctx.shadowOffsetY = 4;
    ctx.shadowBlur = 8;
    const photo = drawOpticalSprite(ctx, 'magnet', -42, -15, 84, 30);
    ctx.shadowOffsetY = ctx.shadowBlur = 0;
    if (photo) {
      if (selected) plate(ctx,-42,-15,84,30,4,'transparent','#ffe29f',1.55);
    } else {
      chassis(ctx,84,33,selected,'#374650');
      const blue=linear(ctx,0,-13,0,13,[[0,'#99bfd6'],[.22,'#356a92'],[1,'#214557']]);
      const red=linear(ctx,0,-13,0,13,[[0,'#eba893'],[.22,'#9e4c3f'],[1,'#612e2b']]);
      plate(ctx,-37,-12,37,24,3,blue,'#9ac1d5');
      plate(ctx,0,-12,37,24,3,red,'#d49482');
    }
    print(ctx,'S',-19,0,'#f4fafb',12);
    print(ctx,'N',19,0,'#fff1e5',12);
  } else {
    const positive=item.type==='charge_pos';
    const wire=item.type==='wire';
    chassis(ctx,43,40,selected,'#324850');
    hardware(ctx,-15,-13,2.6);hardware(ctx,15,13,2.6);
    const tint=wire?'#c39158':positive?'#c6745f':'#72abc7';
    disk(ctx,0,0,13.4,'#14242d');
    disk(ctx,0,0,11.9,linear(ctx,-7,-9,9,9,[[0,'#d9e3de'],[.33,tint],[1,'#304652']]));
    print(ctx,wire?item.current===0?'0':item.current>0?'⊙':'⊗':item.q===0?'0':positive?'+':'−',0,0,'#10252b',14);
    plate(ctx,-33,23,66,16,4,'#112631','#708b92');
    print(ctx,wire?`${item.current} A`:`${item.q} µC`,0,31,'#dcebed',12,'center','monospace');
  }
  ctx.restore();
}

export function drawMechanicalBlock(ctx,x,y,size,color,selected) {
  const half=size/2;
  ctx.save();
  ctx.translate(x,y);
  const anodized=linear(ctx,-half,-half,half,half,
    [[0,'#b1c1c6'],[.09,color],[.53,'#314a54'],[1,'#172c35']]);
  ctx.shadowColor='#0009';
  ctx.shadowOffsetY=4;
  ctx.shadowBlur=8;
  plate(ctx,-half,-half,size,size,5,anodized,selected?'#ffe2ad':'#72929b',selected?1.8:1);
  ctx.shadowBlur=0;
  ctx.shadowOffsetY=0;
  plate(ctx,-half+3,-half+3,size-6,size-6,3,'transparent','#d4edf139');
  hardware(ctx,-half+6,-half+6,2.4);
  hardware(ctx,half-6,half-6,2.4);
  ctx.restore();
}

export function drawMechanicalRamp(ctx, x, y, width, rise, selected) {
  const crestY = y - rise;
  const face = [[x,y],[x,crestY],[x+width,y]];
  const steel = linear(ctx, x, crestY, x+width*.39, y,
    [[0,'#d0d9d8'],[.14,'#9eafb3'],[.58,'#647b87'],[.87,'#3d5665'],[1,'#506873']]);
  ctx.save();
  ctx.shadowColor = '#0a1825cc';
  ctx.shadowOffsetY = 5;
  ctx.shadowBlur = 12;
  shape(ctx, face, steel, selected ? '#ffe0a1' : '#b8c9c8', selected ? 2.15 : .9);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.save();
  ctx.clip();
  for (let i=1; i<38; i++) {
    const t = i / 38;
    const py = crestY + rise * t;
    stroke(ctx, i%3 ? '#d1e0de1a' : '#213b4828', .65, [[x,py],[x+width*t,py]]);
  }
  ctx.restore();
  if (rise > 24) {
    shape(ctx, [[x+8,y-21],[x+8,crestY+19],[x+width*.72,y-21]],
      linear(ctx,x,crestY,x+width*.32,y,[[0,'#566b75'],[1,'#304653']]), '#263e49', 1.1);
    hardware(ctx,x+13,y-13,3.2);
    hardware(ctx,x+width*.77,y-9,2.9);
  }
  stroke(ctx,'#263741',3.5,[[x,crestY+2.6],[x+width,y+2.6]]);
  stroke(ctx,'#e4ede9',1.55,[[x,crestY],[x+width,y]]);
  stroke(ctx,'#aac3cb',.9,[[x+2,y-2],[x+width*.93,y-2]]);
  ctx.restore();
}

export function drawTankLiquid(ctx, left, level, right, bottom, tintTop, tintBottom, rimColor) {
  if (bottom <= level) return;
  const width = right - left;
  const depth = bottom - level;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, level, width, depth);
  ctx.clip();
  ctx.fillStyle = linear(ctx, left, level, left, bottom, [[0,tintTop],[.6,tintBottom],[1,tintBottom]]);
  ctx.fillRect(left, level, width, depth);
  const reflection = linear(ctx, left, 0, right, 0, [
    [0,'#c9eff34a'],[.04,'#368ba512'],[.17,'#b9e1e320'],[.44,'#6aafc900'],[.85,'#6aafc910'],[.97,'#b3dce244'],[1,'#193a5d6f'],
  ]);
  ctx.fillStyle = reflection;
  ctx.fillRect(left, level, width, depth);
  const meniscus = linear(ctx, 0, level, 0, level + 14, [[0,'#d6ffff5e'],[.26,'#aaf9ff14'],[1,'#91faff00']]);
  ctx.fillStyle = meniscus;
  ctx.fillRect(left, level, width, Math.min(14, depth));
  ctx.restore();
  stroke(ctx, '#0e3140ac', 3, [[left,level+1],[right,level+1]]);
  stroke(ctx, rimColor, 1.45, [[left,level],[right,level]]);
  stroke(ctx, '#e2f4e6a8', .7, [[left+7,level-.6],[left+width*.62,level-.6]]);
}

export function drawTankFrame(ctx,left,top,right,bottom,closed=false) {
  ctx.save();
  ctx.lineCap = 'round';
  const sides = [[left,top],[left,bottom],[right,bottom],[right,top]];
  if (closed) sides.push([left,top]);
  const offset = sides.map(([x,y]) => [x+2.5,y+4.5]);
  stroke(ctx,'#071723a0',19,offset);
  stroke(ctx,'#142c3c',16,sides);
  stroke(ctx,'#a4c4cb8c',12,sides);
  stroke(ctx,'#315467',8,sides);
  stroke(ctx,'#c2e5e8b5',1.6,[[left+3.5,top],[left+3.5,bottom-3.5],[right-3.5,bottom-3.5],[right-3.5,top]]);
  if (closed) stroke(ctx,'#d8f1f4ac',1,[[left+4,top+2.4],[right-4,top+2.4]]);
  else for (let y = bottom - 10; y > top + 8; y -= 12) {
    const major = Math.round((bottom-y-10)/12) % 5 === 0;
    stroke(ctx, '#dbeef39c', major?1:.6, [[right-5,y],[right-(major?19:11),y]]);
  }
  for (const x of [left,right]) for (const y of [top,bottom]) hardware(ctx,x,y,4.5);
  ctx.restore();
}

export function drawMeter(ctx, x, y, width, height, title, value, unitColor) {
  ctx.save();
  ctx.translate(x + width / 2, y + height / 2);
  chassis(ctx, width, height, false, '#475a64');
  hardware(ctx, -width / 2 + 9, -height / 2 + 9, 3);
  hardware(ctx, width / 2 - 9, -height / 2 + 9, 3);
  print(ctx, title, 0, -height * .24, '#e6eff0', Math.min(14, height * .2));
  display(ctx, value, 0, height * .11, width - 21, height * .42, unitColor);
  disk(ctx, width / 2 - 9, height / 2 - 9, 2.1, unitColor);
  ctx.restore();
}

export function drawSpring(ctx, x, y, endX, endY, selected = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(endY - y, endX - x));
  const length = Math.hypot(endX - x, endY - y);
  plate(ctx, -10, -10, 19, 20, 5, '#243843', selected ? '#f8d69c' : '#839ba6');
  hardware(ctx, 0, 0, 5.8);
  ctx.lineCap = 'round';
  const points = [];
  const coils = 10;
  for (let i = 0; i <= coils * 12; i++) {
    const t = i / (coils * 12);
    const phase = t * coils * UNIT;
    const inset = Math.min(9, length * .15);
    points.push([inset + (length - 2 * inset) * t + Math.sin(phase) * inset * .23, Math.sin(phase) * inset]);
  }
  points.unshift([0, 0]);
  points.push([length, 0]);
  stroke(ctx, '#0d1b25', 5, points.map(([px, py]) => [px + 1, py + 3]));
  stroke(ctx, selected ? '#936d42' : '#415967', 4.4, points);
  stroke(ctx, selected ? '#ffdc9d' : '#bdd3df', 2.5, points);
  stroke(ctx, '#f4faf6ac', .8, points.map(([px, py]) => [px, py - .9]));
  ctx.restore();
}

export function drawWaveActuator(ctx, x, y, selected, label) {
  ctx.save();
  ctx.translate(x, y);
  disk(ctx, 0, 3, 15, '#091921b3');
  const steel = linear(ctx, -10, -10, 10, 11,
    [[0, '#deecf1'], [.3, '#597a8b'], [.54, '#283f50'], [.84, '#98acb9'], [1, '#415866']]);
  disk(ctx, 0, 0, 14.5, selected ? '#ffdb98' : '#708a9b');
  disk(ctx, 0, 0, 13, steel);
  disk(ctx, 0, 0, 9, '#132530');
  disk(ctx, 0, 0, 6.8, selected ? '#ffe0a1' : '#9fe4d4');
  print(ctx, label, 0, 0, '#0e2932', 7.5);
  ctx.restore();
}

export function drawProbeTip(ctx, x, y, color = '#91e6d7') {
  const tip = linear(ctx, x-6, y-6, x+6, y+6,
    [[0, '#f0f4ec'], [.25, color], [.58, '#506c7a'], [1, '#162d3b']]);
  disk(ctx, x + 1, y + 2, 8, '#08131acc');
  disk(ctx, x, y, 7.5, '#182d3b');
  disk(ctx, x, y, 6.1, tip);
  disk(ctx, x - 1, y - 1, 2.1, color);
}

const SAMPLE_FINISH = {
  wood: ['#d2a578', '#8d572f', '#4c2a1e'],
  ice: ['#e7fbf9', '#76a9bcbb', '#44687e9c'],
  aluminum: ['#e0eced', '#9eafb8', '#4c6676'],
  iron: ['#acb6b8', '#5d686e', '#242f36'],
  gold: ['#ffedb5', '#bd8a42', '#755120'],
};

export function drawMaterialSample(ctx, x, y, size, material, selected) {
  const half = size / 2;
  const [light, body, dark] = SAMPLE_FINISH[material];
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = '#050e16a8';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  if (drawOpticalSprite(ctx, material, -half, -half, size, size)) {
    ctx.shadowBlur = ctx.shadowOffsetY = 0;
    if (selected) plate(ctx,-half,-half,size,size,4,'transparent','#ffe0a7',1.65);
    ctx.restore();
    return;
  }
  const face = linear(ctx, -half, -half, half, half, [[0, light], [.22, body], [.75, body], [1, dark]]);
  plate(ctx, -half, -half, size, size, 4, face, selected ? '#ffe0a7' : light, selected ? 2 : 1);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  plate(ctx, -half + 3, -half + 3, size - 6, size - 6, 2, 'transparent', '#f8f7ea62');
  if (material === 'ice') {
    stroke(ctx, '#e1f4fd98', 1, [[-half*.75,-half*.52],[-half*.28,-half*.39],[-half*.38,half*.44],[half*.32,half*.72]]);
    stroke(ctx, '#f9ffff5e', 1, [[half*.67,-half*.69],[half*.27,-half*.23],[half*.47,half*.21]]);
    disk(ctx, -half*.28, half*.37, 2.5, '#e1f4fd50');
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-half+4, -half+4, size-8, size-8, 2);
    ctx.clip();
    const grain = material === 'wood';
    ctx.globalAlpha = grain ? .27 : .14;
    for (let i = 0; i < 15; i++) {
      const py = half * (.12 * i - .84);
      ctx.beginPath();
      ctx.moveTo(-half, py);
      ctx.bezierCurveTo(-half*.38, py + (grain ? Math.sin(i) * half*.42 : 0),
        half*.43, py + (grain ? Math.cos(i) * half*.37 : 0), half, py - half*.13);
      ctx.strokeStyle = i % 3 === 0 ? light : dark;
      ctx.lineWidth = grain ? 1.15 : .65;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawLabToolPreview(ctx, bench, type) {
  const photo = bench === 'circuit' ? getCircuitHardware() : getOpticalHardware();
  if (photo && !photo.complete) photo.addEventListener('load', () => {
    if (!ctx.canvas.isConnected) return;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    drawLabToolPreview(ctx, bench, type);
  }, { once: true });
  ctx.save();
  ctx.translate(52, 42);
  if (bench === 'circuit') {
    ctx.scale(.91, .91);
    drawCircuitInstrument(ctx, { type, x: 0, y: 0, voltage: 12, current: .3, closed: false },
      { i: .6, dv: 12, power: 1.4 }, 20, false, 1, false, false);
  } else if (bench === 'optics') {
    if (type === 'mirror_concave') drawConcaveMirror(ctx, 33, 68, false);
    else drawOpticalMount(ctx, type, 34, false);
  } else if (bench === 'fields' && type !== 'compass') {
    drawFieldApparatus(ctx, { type, x: 0, y: -5, current: 6, q: type === 'charge_pos' ? 5 : -5 }, false);
  } else if (bench === 'fluids') {
    drawMaterialSample(ctx, 0, -1, 49, type, false);
  } else if (type === 'block') {
    drawMechanicalBlock(ctx, 0, 0, 45, '#659ba3', false);
  } else if (type === 'ramp') {
    drawMechanicalRamp(ctx, -35, 21, 71, 45, false);
  } else if (type === 'spring') {
    drawSpring(ctx, -34, 0, 34, 0);
  } else if (type === 'force') {
    stroke(ctx, '#ffc78e', 4, [[-32, 0], [31, 0], [18, -12]]);
    stroke(ctx, '#ffc78e', 4, [[31, 0], [18, 12]]);
  } else if (type === 'actuator') {
    ctx.scale(1.65, 1.65);
    drawWaveActuator(ctx, 0, 0, false, 'S');
  } else if (type === 'barrier') {
    for (const [start, end] of [[-30,-16],[-8,8],[16,30]]) {
      plate(ctx, -6, start, 12, end - start, 2, '#9cbdcc', '#def0f5');
      stroke(ctx, '#426177', 3, [[3,start + 1],[3,end - 1]]);
    }
  } else if (type === 'probe' || type === 'compass') {
    ctx.rotate(type === 'probe' ? .55 : 0);
    if (type === 'probe' && drawOpticalSprite(ctx, 'probe', -5, -33, 10, 66)) {
      ctx.restore();
      return;
    }
    if (type === 'compass') {
      drawFieldCompassFace(ctx, 28);
      shape(ctx, [[19,0],[0,-4],[0,4]], '#b1483a', '#76322b', .35);
      shape(ctx, [[-19,0],[0,-4],[0,4]], '#687e8c', '#394e5f', .35);
      disk(ctx, 0, 0, 2.1, '#ddcb9d');
      ctx.restore();
      return;
    }
    ctx.scale(1.65, 1.65);
    disk(ctx, 0, 0, 17, '#122831');
    disk(ctx, 0, 0, 15, '#3a5665');
    stroke(ctx, '#d4e5e9', 1, [[-13,0],[13,0]]);
    stroke(ctx, '#d4e5e9', 1, [[0,-13],[0,13]]);
    drawProbeTip(ctx, 0, 0);
  } else if (type === 'sensor' || type === 'thermometer') {
    const isPressure = type === 'sensor';
    drawMeter(ctx, -38, -27, 76, 54, isPressure ? 'kPa' : 'K', isPressure ? '83.14' : '300', isPressure ? '#9de8d4' : '#ffce92');
  } else if (type === 'molecules') {
    plate(ctx, -34, -22, 68, 44, 11, '#275160', '#a6cbd4');
    for (const [x,y] of [[-22,5],[-12,-12],[5,0],[13,13],[23,-11]]) disk(ctx, x, y, 3.2, '#90dff0');
  } else if (bench === 'heat') {
    const glass = linear(ctx, -21, 0, 21, 0, [[0, '#c5e4ec'], [.16, '#41697d'], [.72, '#4293ad'], [1, '#c1e9ef']]);
    plate(ctx, -22, -24, 44, 50, [3,3,10,10], glass, '#c9e9eb');
    plate(ctx, -19, -1, 38, 24, [1,1,9,9], '#2582a7b0');
    for (let y = -12; y < 20; y += 8) stroke(ctx, '#d9f6f9', 1.3, [[10, y],[19, y]]);
    stroke(ctx, type === 'cooling' ? '#9ce7e4' : '#e5a370', 4, [[-7,-31],[-7,15],[-2,15]]);
    if (type === 'exchange' || type === 'ice') drawMaterialSample(ctx, -8, 8, 16, type === 'ice' ? 'ice' : 'aluminum', false);
  } else if (type === 'source') {
    ctx.scale(.94, .94);
    drawRadiationSource(ctx, 0, 0, '#caaaff', false);
  } else if (type === 'tube') {
    ctx.scale(.58, .58);
    drawVacuumTube(ctx, 0, -5, false);
  } else if (type === 'furnace') {
    ctx.scale(.78, .78);
    drawFurnaceAperture(ctx, 0, 0, 2500);
  }
  ctx.restore();
}

export function drawConcaveMirror(ctx, half, radius, selected) {
  const aperture = Math.min(Math.asin(Math.max(.1, Math.min(.92, half / radius))), .78);
  ctx.beginPath();
  ctx.arc(-radius, 0, radius + 3, -aperture, aperture);
  ctx.strokeStyle = '#14252e';
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-radius, 0, radius, -aperture, aperture);
  ctx.strokeStyle = linear(ctx, 0, -half, 0, half, [[0,'#516e7c'],[.35,'#ecf6f4'],[.7,'#8eafbc'],[1,'#516e7c']]);
  ctx.lineWidth = 4.2;
  ctx.stroke();
  for (const direction of [-1,1]) {
    hardware(ctx, Math.cos(aperture) * (radius + 4) - radius, Math.sin(aperture) * radius * direction, 3.5);
  }
  if (selected) {
    ctx.strokeStyle = '#ffe0a2';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-radius, 0, radius + 8, -aperture, aperture);
    ctx.stroke();
  }
}

export function drawFieldCompassFace(ctx, radius = 22) {
  ctx.save();
  ctx.shadowColor = '#091420bc';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  if (!drawOpticalSprite(ctx, 'compass', -radius, -radius, radius*2, radius*2)) {
    const dial = linear(ctx, -radius, -radius, radius, radius, [[0,'#fff3d8'],[.56,'#d5c8ac'],[1,'#84745a']]);
    disk(ctx, 0, 0, radius, '#ae8a58');
    disk(ctx, 0, 0, radius * .88, dial);
    ctx.shadowBlur = ctx.shadowOffsetY = 0;
    for (let i=0; i<24; i++) {
      const a = i * UNIT / 24;
      const at = t => [Math.cos(a)*radius*t, Math.sin(a)*radius*t];
      stroke(ctx, '#4d5050', .75, [at(.82),at(i%6 ? .75 : .64)]);
    }
  }
  ctx.restore();
}

function drawPhotoEmitter(ctx, x, y, width, height, led, selected) {
  ctx.save();
  ctx.shadowColor = '#091420d0';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  const drawn = drawOpticalSprite(ctx, 'laser', x, y, width, height);
  ctx.shadowBlur = ctx.shadowOffsetY = 0;
  if (drawn && led) {
    ctx.shadowColor = led;
    ctx.shadowBlur = 6;
    disk(ctx, x+width-2, y+height/2, 2.1, led);
    ctx.shadowBlur = 0;
  }
  if (drawn && selected) plate(ctx,x+4,y+1,width-6,height-2,4,'transparent','#ffe29f',1.6);
  ctx.restore();
  return drawn;
}

export function drawRadiationSource(ctx, x, y, beamColor, selected) {
  ctx.save();
  ctx.translate(x, y);
  if (drawPhotoEmitter(ctx, -41, -26, 83, 52, beamColor, selected)) {
    ctx.restore();
    return;
  }
  chassis(ctx, 76, 54, selected, '#3b4e5a');
  for (let i = -28; i <= 8; i += 6) {
    stroke(ctx, '#13252d', 2.3, [[i,-17],[i,17]]);
    stroke(ctx, '#718c9d', .7, [[i-1.4,-17],[i-1.4,17]]);
  }
  const barrel = linear(ctx, 0, -11, 0, 11, [[0,'#d1dbe0'],[.22,'#6c7e88'],[.57,'#283d49'],[1,'#6c8b9a']]);
  plate(ctx, 15, -13, 27, 26, 5, barrel, '#162c37');
  plate(ctx, 34, -15, 8, 30, 3, '#243746', '#8ba5ad');
  plate(ctx, 37, -9, 4, 18, 2, beamColor ?? '#182934');
  hardware(ctx, -29, -20, 2.8);
  disk(ctx, 8, -20, 2.4, beamColor ? '#8ce4bf' : '#567075');
  ctx.restore();
}

export function drawVacuumTube(ctx, x, y, selected) {
  ctx.save();
  ctx.translate(x, y);
  const edge = selected ? '#ffdc9a' : '#91b6c8';
  if (drawOpticalSprite(ctx, 'tube', -70, -33, 140, 66)) {
    if (selected) plate(ctx,-69,-34,138,68,17,'transparent',edge,1.5);
    ctx.restore();
    return;
  }
  plate(ctx, -70, 23, 140, 28, 6, '#233541', edge);
  const glass = linear(ctx, 0, -38, 0, 38, [[0,'#a6c3d49c'],[.11,'#2f6178'],[.25,'#183e51c2'],[.72,'#203946bb'],[.92,'#527e94'],[1,'#96c1cc8c']]);
  plate(ctx, -65, -36, 130, 72, 24, glass, edge, 1.6);
  const steel = linear(ctx, 0, -28, 0, 28, [[0,'#cddbe0'],[.2,'#758d99'],[.44,'#263e4d'],[.81,'#435b68'],[1,'#9cb5bc']]);
  for (const px of [-70, 57]) {
    plate(ctx, px, -25, 14, 50, 6, steel, '#7896a4');
    stroke(ctx, '#b2cbd2', .8, [[px + 3,-20],[px + 3,20]]);
  }
  plate(ctx, -57, -23, 7, 46, 3, '#b87f4d', '#ffd995');
  plate(ctx, 50, -23, 7, 46, 3, '#4c8297', '#94d5e6');
  stroke(ctx, '#dcf5f87d', 2.8, [[-43,-24],[44,-24]]);
  stroke(ctx, '#c4e5eb45', 1.2, [[-37,-19],[35,-19]]);
  for (const px of [-61,61]) hardware(ctx, px, 41, 3.1);
  ctx.restore();
}

export function drawFurnaceAperture(ctx, x, y, temperature) {
  ctx.save();
  ctx.translate(x, y);
  const steel = linear(ctx, -40, -40, 40, 40, [[0,'#c8d6db'],[.2,'#798790'],[.57,'#293943'],[1,'#78909e']]);
  disk(ctx, 0, 3, 48, '#07131b');
  disk(ctx, 0, 0, 46, steel);
  disk(ctx, 0, 0, 38, '#4d3d3b');
  disk(ctx, 0, 0, 35, '#181a20');
  const t = Math.min(1, Math.max(0, (temperature - 600) / 6400));
  const glow = ctx.createRadialGradient(-3, -4, 1, 1, 1, 32);
  glow.addColorStop(0, `hsl(${14 + 33*t} 96% ${25 + 70*t}%)`);
  glow.addColorStop(.69, `hsl(${4 + 29*t} 89% ${13 + 50*t}%)`);
  glow.addColorStop(1, '#1d171e');
  disk(ctx, 0, 0, 32, glow);
  for (const x of [-28, 28]) for (const y of [-28, 28]) hardware(ctx, x, y, 3.1);
  ctx.restore();
}
