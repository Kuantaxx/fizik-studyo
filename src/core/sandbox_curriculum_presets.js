/**
 * Curriculum-aligned Serbest Lab experiment presets covering all simulations in ALL_SIMS.
 * Each preset builds a plain, serializable workbench snapshot compatible with sandbox_save.js
 * and both the 2D and 3D Serbest Lab renderers.
 *
 * `mode`:
 *  - 'native': Directly represented with the workbench's physical apparatus and solver.
 *  - 'model':  Conceptual or analog setup adapted onto the closest physics workbench.
 */

export const CURRICULUM_PREFIX = 'cur:';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const degToRad = (d) => (d * Math.PI) / 180;

export function normalizeSearchTr(text) {
  return String(text || '')
    .replaceAll('İ', 'i')
    .replaceAll('I', 'i')
    .replaceAll('ı', 'i')
    .replaceAll('Ğ', 'g')
    .replaceAll('ğ', 'g')
    .replaceAll('Ü', 'u')
    .replaceAll('ü', 'u')
    .replaceAll('Ş', 's')
    .replaceAll('ş', 's')
    .replaceAll('Ö', 'o')
    .replaceAll('ö', 'o')
    .replaceAll('Ç', 'c')
    .replaceAll('ç', 'c')
    .toLowerCase();
}

function mkCircuit(spec) {
  return (w = 900, h = 520) => {
    let nextId = 1;
    const dx = Math.round((w - 900) * 0.5 / 28) * 28;
    const dy = Math.round((h - 520) * 0.5 / 28) * 28;
    const byKey = new Map();
    const components = [];
    for (const def of spec.components) {
      const id = nextId++;
      const comp = {
        id,
        type: def.type,
        x: clamp(Math.round(def.x + dx), 56, Math.max(56, w - 56)),
        y: clamp(Math.round(def.y + dy), 56, Math.max(56, h - 56)),
        rot: def.rot ?? 0,
        voltage: def.voltage ?? 0,
        resistance: def.resistance ?? 0,
        closed: def.closed ?? true,
      };
      if (def.current !== undefined) comp.current = def.current;
      if (def.temp !== undefined) comp.temp = def.temp;
      if (def.light !== undefined) comp.light = def.light;
      if (def.blown !== undefined) comp.blown = def.blown;
      if (def.rating !== undefined) comp.rating = def.rating;
      if (def.capacitance !== undefined) comp.capacitance = def.capacitance;
      if (def.vc !== undefined) comp.vc = def.vc;
      byKey.set(def.k, id);
      components.push(comp);
    }
    const wires = spec.wires.map(([a, ap, b, bp]) => ({
      id: nextId++,
      from: { compId: byKey.get(a), pin: ap },
      to: { compId: byKey.get(b), pin: bp },
    }));
    const selectedCompId = spec.select ? (byKey.get(spec.select) ?? components[0]?.id ?? null) : (components[0]?.id ?? null);
    return { nextId, components, wires, selectedCompId, selectedWireId: null };
  };
}

function mkOptics(elementsSpec, selectIdx = 1) {
  return (w = 900, h = 520) => {
    let nextId = 1;
    const sx = w / 900;
    const sy = h / 520;
    const elements = elementsSpec.map((e) => ({
      id: nextId++,
      type: e.type,
      x: clamp(Math.round(e.x * sx), 36, Math.max(36, w - 36)),
      y: clamp(Math.round(e.y * sy), 36, Math.max(36, h - 36)),
      angle: e.angle ?? 0,
      f: e.f ?? 0,
      halfLen: clamp(e.halfLen ?? 76, 10, 225),
      index: clamp(e.index ?? 1.5, 1, 2.5),
    }));
    const selectedId = elements[clamp(selectIdx, 0, elements.length - 1)]?.id ?? null;
    return { nextId, elements, selectedId };
  };
}

function seatOnRamp(ramp, proj, size) {
  const rad = degToRad(ramp.angle);
  const rampH = ramp.width * Math.tan(rad);
  const topX = ramp.x;
  const topY = ramp.y - rampH;
  const slen = Math.hypot(ramp.width, rampH) || 1;
  const tx = ramp.width / slen;
  const ty = rampH / slen;
  const nx = ty;
  const ny = -tx;
  const half = size * 0.5;
  const s = clamp(proj, half, Math.max(half, slen - half));
  return {
    x: Math.round((topX + s * tx + half * nx) * 10) / 10,
    y: Math.round((topY + s * ty + half * ny) * 10) / 10,
  };
}

function mkMechanics(spec) {
  return (w = 900, h = 520) => {
    let nextId = 1;
    const floorY = h - 42;
    const rampByKey = new Map();
    const blockByKey = new Map();
    const ramps = (spec.ramps || []).map((r) => {
      const id = nextId++;
      const ramp = {
        id,
        x: clamp(r.x, 40, Math.max(40, w - r.width - 40)),
        y: r.y ?? floorY,
        width: clamp(r.width, 40, Math.min(480, w - 80)),
        angle: clamp(r.angle, 6, 48),
        mu: clamp(r.mu ?? 0, 0, 1),
      };
      if (r.k) rampByKey.set(r.k, ramp);
      return ramp;
    });
    const blocks = (spec.blocks || []).map((b) => {
      const id = nextId++;
      const size = clamp(b.size ?? 38, 16, 80);
      let x = b.x ?? 260;
      let y = b.floor ? floorY - size * 0.5 : (b.y ?? floorY - size * 0.5);
      if (b.onRamp && rampByKey.has(b.onRamp)) {
        const pos = seatOnRamp(rampByKey.get(b.onRamp), b.proj ?? 52, size);
        x = pos.x;
        y = pos.y;
      }
      x = clamp(x, size * 0.5 + 16, Math.max(size * 0.5 + 16, w - size * 0.5 - 16));
      y = clamp(y, size * 0.5 + 16, floorY - size * 0.5);
      const vx = clamp(b.vx ?? 0, -28, 28);
      const vy = clamp(b.vy ?? 0, -28, 28);
      const blk = {
        id,
        x, y,
        initX: x, initY: y,
        vx, vy,
        ax: 0, ay: 0,
        initVx: vx, initVy: vy,
        mass: clamp(b.mass ?? 2.0, 0.1, 50),
        size,
        color: b.color || '#38bdf8',
        trail: [],
      };
      if (b.k) blockByKey.set(b.k, blk);
      return blk;
    });
    const springs = (spec.springs || []).map((s) => {
      const id = nextId++;
      const att = s.to ? blockByKey.get(s.to) : null;
      return {
        id,
        x: clamp(s.x, 24, Math.max(24, w - 24)),
        y: s.floor ? floorY - (att ? att.size * 0.5 : 19) : clamp(s.y ?? floorY - 20, 24, floorY - 12),
        k: clamp(s.kVal ?? 65, 5, 1500),
        restLen: clamp(s.restLen ?? 120, 25, 500),
        attachedBlockId: att ? att.id : null,
      };
    });
    const forces = (spec.forces || []).map((f) => {
      const id = nextId++;
      const att = f.to ? blockByKey.get(f.to) : null;
      return {
        id,
        x: att ? att.x : clamp(f.x ?? 300, 30, w - 30),
        y: att ? att.y : clamp(f.y ?? 300, 30, floorY - 15),
        mag: clamp(f.mag ?? 20, 0, 400),
        angle: f.angle ?? 0,
        attachedBlockId: att ? att.id : null,
      };
    });
    const pulleys = (spec.pulleys || []).map((p) => {
      const id = nextId++;
      const a = p.a ? blockByKey.get(p.a) : null;
      const b = p.b ? blockByKey.get(p.b) : null;
      return {
        id,
        x: clamp(p.x, 70, Math.max(70, w - 70)),
        y: clamp(p.y ?? 92, 48, 220),
        radius: clamp(p.radius ?? (b ? 18 : 12), 8, 42),
        ropeLen: clamp(p.ropeLen ?? 220, 50, 390),
        blockAId: a ? a.id : null,
        blockBId: b ? b.id : null,
      };
    });
    const selBlk = spec.select ? blockByKey.get(spec.select) : null;
    const selectedId = selBlk?.id ?? blocks[0]?.id ?? ramps[0]?.id ?? null;
    return {
      nextId,
      blocks,
      ramps,
      springs,
      forces,
      pulleys,
      selectedId,
      muFloor: clamp(spec.muFloor ?? 0, 0, 1),
      restitution: clamp(spec.restitution ?? 0.9, 0, 1),
    };
  };
}

function mkWaves(spec) {
  return (w = 900, h = 520) => {
    let nextId = 1;
    const sx = w / 900;
    const sy = h / 520;
    const sources = spec.sources.map((s) => {
      const item = {
        id: nextId++,
        x: clamp(Math.round(s.x * sx), 36, Math.max(36, w - 36)),
        y: clamp(Math.round(s.y * sy), 36, Math.max(36, h - 36)),
        freq: clamp(s.freq ?? 2.2, 0.2, 12),
        amp: clamp(s.amp ?? 1.0, 0.1, 6),
        phaseDeg: s.phaseDeg ?? 0,
      };
      if (s.vx !== undefined) item.vx = s.vx;
      if (s.vy !== undefined) item.vy = s.vy;
      return item;
    });
    const barriers = (spec.barriers || []).map((b) => ({
      id: nextId++,
      x: clamp(Math.round(b.x * sx), 40, Math.max(40, w - 40)),
      y: clamp(Math.round(b.y * sy), 40, Math.max(40, h - 40)),
      len: clamp(Math.round((b.len ?? 260) * sy), 40, 520),
      angle: b.angle ?? 90,
      slits: clamp(Math.round(b.slits ?? 0), 0, 4),
      slitGap: clamp(b.slitGap ?? 68, 12, 200),
      slitWidth: clamp(b.slitWidth ?? 24, 8, 120),
    }));
    const zones = (spec.zones || []).map((z) => ({
      id: nextId++,
      x: clamp(Math.round(z.x * sx), 24, Math.max(24, w - 80)),
      y: clamp(Math.round(z.y * sy), 24, Math.max(24, h - 80)),
      w: clamp(Math.round(z.w * sx), 40, Math.max(40, w - 48)),
      h: clamp(Math.round(z.h * sy), 40, Math.max(40, h - 48)),
      n: clamp(z.n ?? 1.6, 1.0, 2.4),
    }));
    const px = clamp(Math.round((spec.probe?.[0] ?? 690) * sx), 32, Math.max(32, w - 32));
    const py = clamp(Math.round((spec.probe?.[1] ?? 260) * sy), 32, Math.max(32, h - 32));
    return {
      nextId,
      sources,
      barriers,
      zones,
      selectedId: sources[0]?.id ?? null,
      probe: { x: px, y: py, history: [], lastVal: 0, intensity: 0 },
      waveSpeed: clamp(spec.waveSpeed ?? 78, 25, 200),
    };
  };
}

function mkFields(spec) {
  return (w = 900, h = 520) => {
    let nextId = 1;
    const sx = w / 900;
    const sy = h / 520;
    const items = spec.items.map((it) => ({
      id: nextId++,
      type: it.type,
      x: clamp(Math.round(it.x * sx), 44, Math.max(44, w - 44)),
      y: clamp(Math.round(it.y * sy), 44, Math.max(44, h - 44)),
      q: clamp(it.q ?? 0, -50, 50),
      angle: it.angle ?? 0,
      moment: clamp(it.moment ?? 0, 0, 25),
      current: clamp(it.current ?? 0, -50, 50),
    }));
    const px = clamp(Math.round((spec.probe?.[0] ?? 450) * sx), 36, Math.max(36, w - 36));
    const py = clamp(Math.round((spec.probe?.[1] ?? 260) * sy), 36, Math.max(36, h - 36));
    const showMagnetic = Boolean(spec.magnetic);
    return {
      nextId,
      items,
      selectedId: items[spec.selectIdx ?? 0]?.id ?? null,
      probe: { x: px, y: py, ex: 0, ey: 0, bx: 0, by: 0, emag: 0, bmag: 0, angleDeg: 0 },
      showElectric: !showMagnetic,
      showMagnetic,
    };
  };
}

const FLUID_RHO = { water: 1000, oil: 910, mercury: 13600 };
const MAT_RHO = { wood: 650, ice: 917, aluminum: 2700, iron: 7870, gold: 19300 };

function mkFluids(spec) {
  return (w = 900, h = 520) => {
    let nextId = 1;
    const fluidKey = spec.fluidKey || 'water';
    const maxMass = 0.014 * FLUID_RHO[fluidKey];
    const fluidMass = clamp(spec.fluidMass ?? maxMass, 1, maxMass);
    const tankBottom = h - 44;
    const waterY = tankBottom - (480 * fluidMass) / (0.075 * FLUID_RHO[fluidKey]);
    const blocks = (spec.blocks || []).map((b) => {
      const mass = clamp(b.mass ?? 1.2, 0.2, 18);
      const matKey = b.matKey || 'wood';
      const size = clamp(Math.round(480 * Math.cbrt(mass / MAT_RHO[matKey]) * 10) / 10, 18, 120);
      return {
        id: nextId++,
        matKey,
        x: clamp(Math.round(w * b.xf), 140, Math.max(140, w - 140)),
        y: clamp(Math.round(waterY + (b.dy ?? 0)), 96, tankBottom - size * 0.5 - 2),
        vy: 0,
        mass,
        temp: clamp(b.temp ?? 22, -20, 180),
        size,
        fSub: 0,
        fk: 0,
        weight: 0,
      };
    });
    return {
      nextId,
      blocks,
      selectedId: blocks[spec.selectIdx ?? 0]?.id ?? null,
      fluidKey,
      fluidMass: Math.round(fluidMass * 100) / 100,
      fluidTemp: clamp(spec.fluidTemp ?? 20, 1, 95),
      probeDepth: clamp(spec.probeDepth ?? 0.5, 0, 1),
      thermal: Boolean(spec.thermal),
    };
  };
}

function mkHeat(spec) {
  return () => ({
    mode: spec.mode,
    massA: spec.massA,
    massB: spec.massB,
    tempA: spec.tempA,
    tempB: spec.tempB,
    power: spec.power ?? 1800,
    conductance: spec.conductance ?? 30,
    material: spec.material ?? 'aluminum',
  });
}

function mkGas(spec) {
  return () => ({
    volume: clamp(spec.volume ?? 12, 3, 30),
    temperature: clamp(spec.temperature ?? 300, 150, 1000),
    amount: clamp(spec.amount ?? 0.5, 0.05, 2),
    mode: spec.mode ?? 'volume',
    sensor: spec.sensor ?? true,
    thermometer: spec.thermometer ?? true,
    molecules: spec.molecules ?? true,
  });
}

function mkQuantum(elementsSpec, selectIdx = 0) {
  return (w = 900, h = 520) => {
    let nextId = 1;
    const sx = w / 900;
    const sy = h / 520;
    const elements = elementsSpec.map((e) => ({
      id: nextId++,
      type: e.type,
      x: clamp(Math.round(e.x * sx), 80, Math.max(80, w - 80)),
      y: clamp(Math.round(e.y * sy), 85, Math.max(85, h - 85)),
      wavelength: clamp(e.wavelength ?? 365, 180, 850),
      intensity: clamp(e.intensity ?? 80, 0, 100),
      metal: e.metal ?? 'sodium',
      voltage: clamp(e.voltage ?? (e.type === 'spectrum' ? 14 : 0), -40, 40),
      temperature: clamp(e.temperature ?? 5200, 1500, 8000),
      ...(e.gas ? { gas: e.gas } : {}),
    }));
    const selectedId = elements[clamp(selectIdx, 0, elements.length - 1)]?.id ?? null;
    return { nextId, elements, selectedId };
  };
}

function mkSolidState(spec) {
  return () => ({
    material: spec.material ?? 'ybco',
    temperature: clamp(spec.temperature ?? 77, 4, 600),
    fieldB: clamp(spec.fieldB ?? 0.35, 0, 2.0),
    voltage: clamp(spec.voltage ?? 3.0, 0.5, 12),
    light: clamp(spec.light ?? 0, 0, 100),
  });
}

function mkNuclear(spec) {
  return () => {
    let nextId = 1;
    const shields = (spec.shields || []).map((s) => ({
      id: nextId++,
      type: s.type,
      x: clamp(s.x ?? 450, 220, 700),
      thicknessMm: clamp(s.thicknessMm ?? 4, 0.5, 80),
    }));
    return {
      nextId,
      sourceType: spec.sourceType ?? 'gamma',
      halfLife: clamp(spec.halfLife ?? 16, 2, 60),
      initialNuclei: clamp(spec.initialNuclei ?? 1000, 100, 2000),
      shields,
      detectorX: clamp(spec.detectorX ?? 740, 260, 840),
      selectedId: shields.length ? shields[shields.length - 1].id : null,
    };
  };
}

function mkPlasma(spec) {
  return () => ({
    particles: [...(spec.particles || ['proton', 'deuteron', 'neutron'])],
    accelKv: clamp(spec.accelKv ?? 24, 1, 50),
    fieldB: clamp(spec.fieldB ?? 0.14, -1.5, 1.5),
    fieldE: clamp(spec.fieldE ?? 0, -600, 600),
  });
}

function entry(code, grade, tab, mode, title, guide, build) {
  const id = `${CURRICULUM_PREFIX}${code}`;
  return { id, code, grade, tab, mode, title, label: `${code} · ${title}`, guide, build };
}

const hexagonCharges = () => {
  const cx = 450;
  const cy = 260;
  const r = 135;
  return Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3;
    return { type: 'charge_pos', x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), q: 6 };
  });
};

const solenoidWires = (count, current, gapX = 56, halfY = 74) => {
  const startX = 450 - ((count - 1) * gapX) / 2;
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({ type: 'wire', x: startX + i * gapX, y: 260 - halfY, current });
    list.push({ type: 'wire', x: startX + i * gapX, y: 260 + halfY, current: -current });
  }
  return list;
};

export const CURRICULUM_PRESETS = [
  // =========================================================================
  // 9. SINIF (40 deney)
  // =========================================================================
  entry('FİZ.9.1.1', 9, 'mechanics', 'model', 'Fizik Bilimi ve Diğer Disiplinler',
    'Kavramsal model: Basit sarkacı bırakıp süre ve genlik değişimini gözlemleyerek ölçüm al.',
    mkMechanics({
      blocks: [{ k: 'b', x: 558, y: 238, mass: 1.8, size: 32, color: '#38bdf8' }],
      pulleys: [{ x: 450, y: 88, ropeLen: 185, a: 'b' }],
    })),

  entry('FİZ.9.1.1-yontem', 9, 'mechanics', 'model', 'Bilimsel Yöntem ve Kontrollü Deney',
    'Kavramsal model: Yalnızca kütleyi değiştirip aynı yükseklikten serbest bırakarak bağımlı değişkeni test et.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 320, y: 120, mass: 1.0, size: 30, color: '#10b981' },
        { k: 'b', x: 560, y: 120, mass: 4.5, size: 46, color: '#f59e0b' },
      ],
    })),

  entry('FİZ.9.1.2', 9, 'optics', 'model', 'Fiziğin Alt Dalları',
    'Kavramsal model: Beyaz ışığı mercek ve prizmadan geçirerek optik ve elektromanyetizma etkileşimini incele.',
    mkOptics([
      { type: 'white', x: 96, y: 260, halfLen: 26 },
      { type: 'convex', x: 300, y: 260, f: 145, halfLen: 74 },
      { type: 'prism', x: 540, y: 256, angle: 4, halfLen: 56 },
      { type: 'screen', x: 640, y: 422, angle: 82, halfLen: 130 },
    ], 2)),

  entry('FİZ.9.1.3', 9, 'optics', 'model', 'Bilime Yön Verenler',
    'Kavramsal model: Newton’ın prizma deneyini yinele; prizma açısını çevirip tayf ayrışmasını ölç.',
    mkOptics([
      { type: 'white', x: 160, y: 215, angle: 4, halfLen: 26 },
      { type: 'prism', x: 440, y: 255, angle: 6, halfLen: 70 },
      { type: 'screen', x: 520, y: 410, angle: 86, halfLen: 205 },
    ], 1)),

  entry('FİZ.9.1.4', 9, 'quantum', 'model', 'Bilimsel Araştırma Merkezleri ve Kariyer Keşfi',
    'Kavramsal model: Yüksek enerjili morötesi demeti platin katoda düşürerek parçacık/foton eşiğini incele.',
    mkQuantum([
      { type: 'source', x: 175, y: 260, wavelength: 195, intensity: 95 },
      { type: 'tube', x: 675, y: 260, metal: 'platinum', voltage: 0.8 },
    ], 0)),

  entry('FİZ.9.2.1', 9, 'mechanics', 'model', 'Temel ve Türetilmiş Nicelikler',
    'Kavramsal model: Kütle (kg) ve kuvvet (N) değerlerini değiştirerek türetilmiş ivmeyi (m/s²) hesapla.',
    mkMechanics({
      blocks: [{ k: 'a', x: 190, floor: true, mass: 2.5, size: 38, color: '#38bdf8' }],
      forces: [{ to: 'a', mag: 15, angle: 0 }],
      muFloor: 0,
    })),

  entry('FİZ.9.2.2', 9, 'mechanics', 'native', 'Skaler ve Vektörel Nicelikler',
    'Kuvvet vektörünün yön açısını çevir; büyüklük sabit kalsa da hareket yönünün nasıl değiştiğini gör.',
    mkMechanics({
      blocks: [{ k: 'a', x: 380, floor: true, mass: 2.0, size: 38, color: '#a855f7' }],
      forces: [{ to: 'a', mag: 22, angle: 0 }],
      muFloor: 0.05,
    })),

  entry('FİZ.9.2.3', 9, 'mechanics', 'native', 'Aynı Doğrultulu Vektörler',
    'Aynı bloğa zıt yönlü iki yatay kuvvet etkir; büyüklükleri değiştirerek bileşkeyi sıfırla veya tersine çevir.',
    mkMechanics({
      blocks: [{ k: 'a', x: 450, floor: true, mass: 3.0, size: 42, color: '#10b981' }],
      forces: [
        { to: 'a', mag: 36, angle: 0 },
        { to: 'a', mag: 18, angle: 180 },
      ],
      muFloor: 0,
    })),

  entry('FİZ.9.2.4', 9, 'mechanics', 'native', 'Vektörlerin Toplanması ve Bileşenlerine Ayrılması',
    'İki açılı kuvvet vektörünün büyüklük ve açılarını değiştirerek bloğun bileşke ivmesini gözlemle.',
    mkMechanics({
      blocks: [{ k: 'a', x: 280, floor: true, mass: 4.0, size: 42, color: '#38bdf8' }],
      forces: [
        { to: 'a', mag: 32, angle: -25 },
        { to: 'a', mag: 24, angle: 15 },
      ],
      muFloor: 0,
    })),

  entry('FİZ.9.2.4-zengin', 9, 'mechanics', 'native', 'Ölçekli Vektörlerin Bileşkesi (k₁A + k₂B + k₃C)',
    'Üç kuvvet vektörünün katsayılarını değiştirip yatay ve düşey bileşkenin bloğu nasıl ivmelendirdiğini incele.',
    mkMechanics({
      blocks: [{ k: 'a', x: 420, floor: true, mass: 5.0, size: 44, color: '#f97316' }],
      forces: [
        { to: 'a', mag: 40, angle: -30 },
        { to: 'a', mag: 28, angle: 0 },
        { to: 'a', mag: 34, angle: 155 },
      ],
      muFloor: 0,
    })),

  entry('FİZ.9.2.4-destek', 9, 'mechanics', 'native', 'İki Vektörün Adım Adım Toplanması (Kareli Düzlem)',
    '30 N ve 40 N’luk iki kuvveti incele; açılarını 0°, 90° ve 180° yaparak bileşkenin sınır değerlerini ölç.',
    mkMechanics({
      blocks: [{ k: 'a', x: 330, floor: true, mass: 5.0, size: 40, color: '#22c55e' }],
      forces: [
        { to: 'a', mag: 40, angle: 0 },
        { to: 'a', mag: 30, angle: -90 },
      ],
      muFloor: 0,
    })),

  entry('FİZ.9.2.5', 9, 'fields', 'model', 'Doğadaki Dört Temel Kuvvet',
    'Kavramsal model: Elektromanyetik etkileşimi zıt yüklü dipol üzerinde uzaklıkla ters kare yasasıyla ölç.',
    mkFields({
      items: [
        { type: 'charge_pos', x: 300, y: 260, q: 8 },
        { type: 'charge_neg', x: 600, y: 260, q: -8 },
      ],
      probe: [450, 200],
      magnetic: false,
    })),

  entry('FİZ.9.2.6', 9, 'mechanics', 'native', 'Hareketin Temel Kavramları (Konum, Yol, Yer Değiştirme, Sürat, Hız)',
    'Bloğu duvarlar arasında yansıt; toplam aldığı yolun yer değiştirmeden nasıl ayrıldığını izden takip et.',
    mkMechanics({
      blocks: [{ k: 'a', x: 680, floor: true, mass: 1.5, size: 36, vx: 9, color: '#06b6d4' }],
      muFloor: 0,
      restitution: 1,
    })),

  entry('FİZ.9.2.6-zengin', 9, 'mechanics', 'model', 'Sürat Göstergesinden Hız Göstergesine (Pusula + GPS)',
    'Kavramsal model: Eşit başlangıç süratli (7 m/s) fakat zıt yönlü iki bloğun hız işaretlerini karşılaştır.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 390, floor: true, mass: 2.0, size: 34, vx: -7, color: '#38bdf8' },
        { k: 'b', x: 510, floor: true, mass: 2.0, size: 34, vx: 7, color: '#f43f5e' },
      ],
      muFloor: 0,
      restitution: 1,
    })),

  entry('FİZ.9.2.7', 9, 'mechanics', 'native', 'Hareket Türleri (Öteleme, Dönme, Titreşim ve Yuvarlanma)',
    'Öteleme (sol blok), titreşim (orta yay) ve dönme/salınım (sağ sarkaç) hareketlerini aynı anda başlat.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 110, floor: true, mass: 2.0, size: 34, vx: 2.5, color: '#10b981' },
        { k: 'b', x: 430, floor: true, mass: 1.8, size: 36, color: '#38bdf8' },
        { k: 'c', x: 782, y: 215, mass: 1.6, size: 30, color: '#f59e0b' },
      ],
      springs: [{ x: 565, floor: true, kVal: 70, restLen: 95, to: 'b' }],
      pulleys: [{ x: 700, y: 86, ropeLen: 155, a: 'c' }],
      muFloor: 0,
    })),

  entry('FİZ.9.3.1', 9, 'mechanics', 'model', 'Basınç ve Yüzey Alanı (Katı Basıncı)',
    'Kavramsal model: Farklı ağırlık ve boyutlardaki üç bloğu seçip kütle/yüzey oranı (P = G/A) hesabı yap.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 250, floor: true, mass: 2.0, size: 30, color: '#38bdf8' },
        { k: 'b', x: 450, floor: true, mass: 6.0, size: 30, color: '#f97316' },
        { k: 'c', x: 650, floor: true, mass: 6.0, size: 58, color: '#10b981' },
      ],
      muFloor: 0.3,
    })),

  entry('FİZ.9.3.2', 9, 'fluids', 'native', 'Sıvı Basıncı ve Bileşik Kaplar',
    'Basınç probunun derinliğini ve sıvı kütlesini değiştirerek P = h·d·g doğrusallığını ölç.',
    mkFluids({ fluidKey: 'water', fluidMass: 14, probeDepth: 0.65, blocks: [] })),

  entry('FİZ.9.3.2-uboru', 9, 'fluids', 'model', 'U-Borusu ve Sıvı Basıncı',
    'Kavramsal model: Zeytinyağında (910 kg/m³) belirli derinlikteki basıncı kaydedip suyla (1000 kg/m³) kıyasla.',
    mkFluids({ fluidKey: 'oil', fluidMass: 12.6, probeDepth: 0.8, blocks: [] })),

  entry('FİZ.9.3.3', 9, 'fluids', 'model', 'Sıvılarda Basıncın Günlük Hayat Uygulamaları (Pascal İlkesi ve Hidrolik)',
    'Kavramsal model: Ağır bloğu suya daldırınca yükselen seviyenin derinlikteki basıncı nasıl artırdığını ölç.',
    mkFluids({
      fluidKey: 'water', fluidMass: 13.5, probeDepth: 0.9,
      blocks: [{ matKey: 'wood', xf: 0.5, dy: -22, mass: 3.4 }],
    })),

  entry('FİZ.9.3.4', 9, 'fluids', 'model', 'Açık Hava Basıncı ve Barometre',
    'Kavramsal model: Cıvanın (13 600 kg/m³) çok küçük derinlikte dahi ürettiği yüksek hidrostatik basıncı ölç.',
    mkFluids({ fluidKey: 'mercury', fluidMass: 190, probeDepth: 0.75, blocks: [] })),

  entry('FİZ.9.3.4-manometre', 9, 'gas', 'native', 'Açık ve Kapalı Uçlu Manometre',
    'Pistonu sürükleyerek kapalı kaptaki gaz basıncının canlı manometredeki değişimini kaydet.',
    mkGas({ volume: 14, temperature: 300, amount: 0.6, mode: 'volume' })),

  entry('FİZ.9.3.5', 9, 'fluids', 'native', 'Kaldırma Kuvvetini Etkileyen Değişkenler (Arşimet İlkesi)',
    'Ahşap, alüminyum ve demir numunelerini suya bırakıp kaldırma kuvveti ile ağırlığı karşılaştır.',
    mkFluids({
      fluidKey: 'water', fluidMass: 14, probeDepth: 0.5,
      blocks: [
        { matKey: 'wood', xf: 0.30, dy: -16, mass: 1.2 },
        { matKey: 'aluminum', xf: 0.50, dy: -8, mass: 1.6 },
        { matKey: 'iron', xf: 0.70, dy: -8, mass: 2.2 },
      ],
    })),

  entry('FİZ.9.3.5-tasirma', 9, 'fluids', 'native', 'Taşırma Kabı ve Kaldırma Kuvveti',
    'Kütleyi suya daldırıp çıkarmadan önce ve sonraki su seviyesi ile yer değiştiren hacmi karşılaştır.',
    mkFluids({
      fluidKey: 'water', fluidMass: 13.2, probeDepth: 0.7,
      blocks: [{ matKey: 'iron', xf: 0.48, dy: -46, mass: 4.5 }],
    })),

  entry('FİZ.9.3.5-zengin', 9, 'fluids', 'model', 'Hava Kesesi ve Denizaltı Dalış Dengesi',
    'Kavramsal model: Askıya yakın yoğunluktaki buz (917 kg/m³) ile batan alüminyumu ve yağ/su ortamlarını kıyasla.',
    mkFluids({
      fluidKey: 'water', fluidMass: 14, probeDepth: 0.6,
      blocks: [
        { matKey: 'ice', xf: 0.38, dy: -6, mass: 1.8, temp: 0 },
        { matKey: 'aluminum', xf: 0.64, dy: 8, mass: 1.8, temp: 20 },
      ],
    })),

  entry('FİZ.9.3.5-destek', 9, 'fluids', 'native', 'Yüzen Bardağa Madenî Para Ekleme (Kaldırma Kuvveti)',
    'Farklı kütlelerdeki üç ahşap bloğun batan hacimlerini ve dengeye geldiği seviyeleri karşılaştır.',
    mkFluids({
      fluidKey: 'water', fluidMass: 14, probeDepth: 0.4,
      blocks: [
        { matKey: 'wood', xf: 0.28, dy: -14, mass: 0.6 },
        { matKey: 'wood', xf: 0.50, dy: -14, mass: 1.6 },
        { matKey: 'wood', xf: 0.72, dy: -14, mass: 3.0 },
      ],
    })),

  entry('FİZ.9.3.6', 9, 'fluids', 'native', 'Kaldırma Kuvveti ve Sıvı Basınç Kuvveti İlişkisi',
    'Altın bloğu dibe indirip basınç probunu üst ve alt yüzey hizasına sürükleyerek basınç farkını hesapla.',
    mkFluids({
      fluidKey: 'water', fluidMass: 14, probeDepth: 0.85,
      blocks: [{ matKey: 'gold', xf: 0.46, dy: 30, mass: 5.5 }],
    })),

  entry('FİZ.9.3.7', 9, 'gas', 'model', 'Akışkanlarda Sürat–Basınç İlişkisi: Bernoulli İlkesi (Venturi Borusu)',
    'Kavramsal model: Kesit/hacim sıkıştırması ile manometredeki statik basınç farkını karşılaştır.',
    mkGas({ volume: 8, temperature: 310, amount: 0.55, mode: 'volume' })),

  entry('FİZ.9.3.7-kanat', 9, 'gas', 'model', 'Bernoulli İlkesi: Kanat ve Çatı',
    'Kavramsal model: Geniş hacimde düşen basıncı dar hacimdeki yüksek basınçla kıyaslayarak kaldırma farkını tartış.',
    mkGas({ volume: 22, temperature: 295, amount: 0.45, mode: 'volume' })),

  entry('FİZ.9.3.7-zengin', 9, 'mechanics', 'model', 'Motorsuz Model Uçak (Planör) ve Süzülme Menzili',
    'Kavramsal model: Yüksekten güçlü yatay hızla ve hafif yukarı kaldırma kuvvetiyle bırakılan bloğun menzilini ölç.',
    mkMechanics({
      blocks: [{ k: 'g', x: 96, y: 120, mass: 1.0, size: 28, vx: 13, vy: 0, color: '#38bdf8' }],
      forces: [{ to: 'g', mag: 6.5, angle: -90 }],
      muFloor: 0.4,
      restitution: 0.2,
    })),

  entry('FİZ.9.3.7-destek', 9, 'gas', 'model', 'İki Kâğıt Arasına Üfleme (Bernoulli Gösteri Deneyi)',
    'Kavramsal model: Pistonu hızla dışa çekerek düşük basınç bölgesinin manometredeki düşüşünü gözlemle.',
    mkGas({ volume: 18, temperature: 290, amount: 0.35, mode: 'volume' })),

  entry('FİZ.9.4.1', 9, 'heat', 'native', 'İç Enerji, Isı ve Sıcaklık',
    '20 °C suyu 1200 W ısıtıcıyla ısıtarak verilen enerji (kJ) ile sıcaklık artışı arasındaki ilişkiyi izle.',
    mkHeat({ mode: 'heating', massA: 0.40, massB: 0.12, tempA: 20, tempB: 20, power: 1200, conductance: 16 })),

  entry('FİZ.9.4.2', 9, 'heat', 'native', 'Öz Isı ve Isı Sığası',
    'Su kütlesini 0,2 kg ile 0,8 kg arasında değiştirip aynı ısıda sıcaklık artışının nasıl değiştiğini ölç.',
    mkHeat({ mode: 'heating', massA: 0.80, massB: 0.12, tempA: 18, tempB: 20, power: 1600, conductance: 16 })),

  entry('FİZ.9.4.2-zengin', 9, 'gas', 'model', 'Özel Termometre Tasarımı ve Ölçeklendirme (°X – °C – K)',
    'Kavramsal model: Sabit hacimde sıcaklığı (K) değiştirip basınçla doğrusal ölçeklendirme eğrisi oluştur.',
    mkGas({ volume: 12, temperature: 273, amount: 0.50, mode: 'temperature' })),

  entry('FİZ.9.4.3', 9, 'heat', 'native', 'Hâl Değişimi ve Isınma Eğrisi',
    '72 °C suyu 2400 W ile kaynat; 100 °C’de sıcaklığın sabit kalıp buhar kütlesinin arttığını kaydet.',
    mkHeat({ mode: 'heating', massA: 0.25, massB: 0.12, tempA: 72, tempB: 20, power: 2400, conductance: 16 })),

  entry('FİZ.9.4.4', 9, 'heat', 'native', 'Isıl Denge ve Kalorimetre',
    'Sıcak bakırı soğuk suya bırakıp denge sıcaklığını ölç; metali demir ve alüminyumla değiştirip kıyasla.',
    mkHeat({ mode: 'exchange', massA: 0.30, massB: 0.55, tempA: 18, tempB: 92, conductance: 55, material: 'copper' })),

  entry('FİZ.9.4.4-buzsu', 9, 'heat', 'native', 'Buz–Su Karışımında Isıl Denge',
    '0 °C buzu 46 °C suya bırakarak erime ısısının son denge sıcaklığına etkisini ölç.',
    mkHeat({ mode: 'ice', massA: 0.32, massB: 0.18, tempA: 46, tempB: 0, conductance: 65 })),

  entry('FİZ.9.4.5', 9, 'heat', 'native', 'Isı Aktarım Yolları',
    '88 °C sıcak suyun 20 °C ortama ısı aktararak soğuma eğrisini izle ve iletkenlik katsayısını değiştir.',
    mkHeat({ mode: 'cooling', massA: 0.30, massB: 0.12, tempA: 88, tempB: 20, conductance: 24 })),

  entry('FİZ.9.4.5-zengin', 9, 'circuit', 'native', 'Bimetal Termostat ve Isı Pompası (COP) Modeli',
    'NTC termistörün sıcaklığını artırdıkça direncinin düşüp lamba akımının arttığını gözlemle.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 196, y: 252, rot: 270, voltage: 12 },
        { k: 'ntc', type: 'thermistor', x: 420, y: 140, rot: 0, temp: 25 },
        { k: 'amm', type: 'ammeter', x: 644, y: 140, rot: 0 },
        { k: 'bulb', type: 'bulb', x: 644, y: 364, rot: 180, resistance: 15 },
      ],
      wires: [
        ['bat', 'b', 'ntc', 'a'], ['ntc', 'b', 'amm', 'a'],
        ['amm', 'b', 'bulb', 'a'], ['bulb', 'b', 'bat', 'a'],
      ],
      select: 'ntc',
    })),

  entry('FİZ.9.4.6', 9, 'heat', 'model', 'Katı Maddelerde Isı İletim Hızı',
    'Kavramsal model: Yüksek ısıl iletim katsayısıyla (G = 85 W/K) demir–su sıcaklık eşitleme hızını ölç.',
    mkHeat({ mode: 'exchange', massA: 0.25, massB: 0.40, tempA: 22, tempB: 90, conductance: 85, material: 'iron' })),

  entry('FİZ.9.4.6-zengin', 9, 'heat', 'model', 'Çok Katmanlı Bina Isı Yalıtımı ve U-Değeri',
    'Kavramsal model: Düşük ısıl geçirgenlikle (G = 4 W/K) yalıtımlı yapının sıcaklığını ne kadar koruduğunu ölç.',
    mkHeat({ mode: 'cooling', massA: 0.45, massB: 0.12, tempA: 68, tempB: 8, conductance: 4 })),

  // =========================================================================
  // 10. SINIF (39 deney)
  // =========================================================================
  entry('FİZ.10.1.1', 10, 'mechanics', 'native', 'Yatay Doğrultuda Sabit Hızlı Hareket',
    'Sürtünmesiz zeminde net kuvvet sıfırken bloğun sabit 5 m/s hızla eşit sürede eşit yol aldığını ölç.',
    mkMechanics({
      blocks: [{ k: 'a', x: 120, floor: true, mass: 2.0, size: 36, vx: 5, color: '#38bdf8' }],
      muFloor: 0,
      restitution: 1,
    })),

  entry('FİZ.10.1.1-destek', 10, 'mechanics', 'native', 'Günlük Hayattan Adım Adım Hareket Grafiği Okuma',
    'Aynı yönde farklı sabit hızlarla (3 m/s ve 6,5 m/s) hareket eden iki bloğun yakalama anını gözlemle.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 110, floor: true, mass: 2.0, size: 34, vx: 6.5, color: '#10b981' },
        { k: 'b', x: 340, floor: true, mass: 2.0, size: 34, vx: 3.0, color: '#f59e0b' },
      ],
      muFloor: 0,
      restitution: 1,
    })),

  entry('FİZ.10.1.2', 10, 'mechanics', 'native', 'İvme ve Hız Değişimi (Bir Boyutta Sabit İvmeli Hareket)',
    '2 kg bloğa 8 N sabit net kuvvet uygulayarak a = 4 m/s² düzgün hızlanmayı izle ve ölç.',
    mkMechanics({
      blocks: [{ k: 'a', x: 110, floor: true, mass: 2.0, size: 36, vx: 0, color: '#f97316' }],
      forces: [{ to: 'a', mag: 8, angle: 0 }],
      muFloor: 0,
    })),

  entry('FİZ.10.1.3', 10, 'mechanics', 'native', 'Yatay Doğrultuda Sabit İvmeli Hareket Grafikleri',
    '18° sürtünmesiz eğik düzlemde kayan bloğun hız ve ivme verilerini zamanla kaydet.',
    mkMechanics({
      ramps: [{ k: 'r', x: 90, width: 420, angle: 18, mu: 0 }],
      blocks: [{ k: 'a', onRamp: 'r', proj: 36, mass: 2.5, size: 34, color: '#06b6d4' }],
      muFloor: 0,
    })),

  entry('FİZ.10.1.3-fren', 10, 'mechanics', 'native', 'Tepki Süresi ve Durma Mesafesi',
    'İlk hızı 2 katına çıkarıp mu = 0,45 sürtünmeli yolda fren mesafesinin 4 kat arttığını test et.',
    mkMechanics({
      blocks: [{ k: 'a', x: 96, floor: true, mass: 3.0, size: 38, vx: 10, color: '#ef4444' }],
      muFloor: 0.45,
    })),

  entry('FİZ.10.1.3-zengin', 10, 'mechanics', 'native', 'Çoklu Hareketli ve Grafik Dönüşümü (x–t / v–t / a–t)',
    'Öndeki sabit hızlı (4 m/s) araç ile arkadan ivmelenen aracın karşılaşma noktasını karşılaştır.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 100, floor: true, mass: 2.0, size: 34, vx: 0, color: '#10b981' },
        { k: 'b', x: 260, floor: true, mass: 2.0, size: 34, vx: 4, color: '#38bdf8' },
      ],
      forces: [{ to: 'a', mag: 10, angle: 0 }],
      muFloor: 0,
    })),

  entry('FİZ.10.2.1', 10, 'mechanics', 'native', 'İş ve Kuvvet–Yer Değiştirme Grafiği',
    'Sürtünmeli zeminde 35 N kuvvetle çekilen blokta kuvvet açısını değiştirerek net iş değişimini gözlemle.',
    mkMechanics({
      blocks: [{ k: 'a', x: 140, floor: true, mass: 4.0, size: 40, color: '#f59e0b' }],
      forces: [{ to: 'a', mag: 35, angle: -18 }],
      muFloor: 0.2,
    })),

  entry('FİZ.10.2.2', 10, 'mechanics', 'native', 'Kule Vinçte İş ve Güç',
    'Karşı ağırlık (5 kg) ile yükselen yükün (2,5 kg) yükselme süresini değiştirip yapılan işi ve gücü hesapla.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 432, y: 290, mass: 2.5, size: 34, color: '#f59e0b' },
        { k: 'b', x: 468, y: 170, mass: 5.0, size: 42, color: '#64748b' },
      ],
      pulleys: [{ x: 450, y: 84, radius: 18, ropeLen: 292, a: 'a', b: 'b' }],
    })),

  entry('FİZ.10.2.3', 10, 'circuit', 'native', 'Enerji Biçimleri ve Dönüşüm Zinciri',
    'Anahtarı kapatıp pilin kimyasal enerjisinin devrede ısı (direnç) ve ışık (lamba) gücüne dönüşümünü ölç.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 196, y: 252, rot: 270, voltage: 15 },
        { k: 'sw', type: 'switch', x: 392, y: 140, rot: 0, closed: true },
        { k: 'res', type: 'resistor', x: 616, y: 140, rot: 0, resistance: 10 },
        { k: 'bulb', type: 'bulb', x: 476, y: 364, rot: 180, resistance: 20 },
      ],
      wires: [
        ['bat', 'b', 'sw', 'a'], ['sw', 'b', 'res', 'a'],
        ['res', 'b', 'bulb', 'a'], ['bulb', 'b', 'bat', 'a'],
      ],
      select: 'bulb',
    })),

  entry('FİZ.10.2.4', 10, 'mechanics', 'native', 'Mekanik Enerjinin Korunumu',
    'Sürtünmesiz 34° eğik düzlemin tepesinden bırakılan bloğun tabandaki hızını enerji korunumuyla doğrula.',
    mkMechanics({
      ramps: [{ k: 'r', x: 100, width: 320, angle: 34, mu: 0 }],
      blocks: [{ k: 'a', onRamp: 'r', proj: 28, mass: 2.0, size: 36, color: '#10b981' }],
      muFloor: 0,
    })),

  entry('FİZ.10.2.5', 10, 'circuit', 'native', 'Yenilenebilen ve Yenilenemeyen Enerji Kaynakları',
    'Kayıp direncinde (12 Ω) ve yararlı lambada (36 Ω) harcanan güçleri karşılaştırarak sistem verimini hesapla.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 196, y: 252, rot: 270, voltage: 18 },
        { k: 'loss', type: 'resistor', x: 420, y: 140, rot: 0, resistance: 12 },
        { k: 'load', type: 'bulb', x: 644, y: 252, rot: 90, resistance: 36 },
        { k: 'amm', type: 'ammeter', x: 420, y: 364, rot: 180 },
      ],
      wires: [
        ['bat', 'b', 'loss', 'a'], ['loss', 'b', 'load', 'a'],
        ['load', 'b', 'amm', 'a'], ['amm', 'b', 'bat', 'a'],
      ],
      select: 'load',
    })),

  entry('FİZ.10.2.5-zengin', 10, 'circuit', 'native', 'Enerji Tasarruflu Aydınlatma ve Akıllı Bina Modeli',
    'LDR üzerindeki ortam ışığını azaltıp artırarak LED akımının ve enerji tüketiminin değişimini incele.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 196, y: 252, rot: 270, voltage: 9 },
        { k: 'ldr', type: 'ldr', x: 420, y: 140, rot: 0, light: 70 },
        { k: 'led', type: 'led', x: 644, y: 252, rot: 90 },
        { k: 'amm', type: 'ammeter', x: 420, y: 364, rot: 180 },
      ],
      wires: [
        ['bat', 'b', 'ldr', 'a'], ['ldr', 'b', 'led', 'a'],
        ['led', 'b', 'amm', 'a'], ['amm', 'b', 'bat', 'a'],
      ],
      select: 'ldr',
    })),

  entry('FİZ.10.3.1', 10, 'circuit', 'native', 'Basit Devre ve Su Tesisatı',
    'En yalın kapalı devrede pil gerilimini değiştirip anahtarı açarak akım döngüsünü gözlemle.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 224, y: 252, rot: 270, voltage: 9 },
        { k: 'bulb', type: 'bulb', x: 476, y: 154, rot: 0, resistance: 18 },
        { k: 'sw', type: 'switch', x: 476, y: 350, rot: 180, closed: true },
      ],
      wires: [
        ['bat', 'b', 'bulb', 'a'], ['bulb', 'b', 'sw', 'a'], ['sw', 'b', 'bat', 'a'],
      ],
      select: 'bat',
    })),

  entry('FİZ.10.3.2', 10, 'circuit', 'model', 'Elektrik Yükünün Hareketi ve Elektrik Akımı (Katı–Sıvı İletimi)',
    'Kavramsal model: Düşük dirençli metal kol (5 Ω) ile yüksek dirençli çözelti kolunun (120 Ω) akımlarını kıyasla.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 196, y: 252, rot: 270, voltage: 12 },
        { k: 'r1', type: 'resistor', x: 420, y: 140, rot: 0, resistance: 5 },
        { k: 'a1', type: 'ammeter', x: 616, y: 140, rot: 0 },
        { k: 'r2', type: 'resistor', x: 420, y: 364, rot: 0, resistance: 120 },
        { k: 'a2', type: 'ammeter', x: 616, y: 364, rot: 0 },
      ],
      wires: [
        ['bat', 'b', 'r1', 'a'], ['r1', 'b', 'a1', 'a'], ['a1', 'b', 'bat', 'a'],
        ['bat', 'b', 'r2', 'a'], ['r2', 'b', 'a2', 'a'], ['a2', 'b', 'bat', 'a'],
      ],
      select: 'r2',
    })),

  entry('FİZ.10.3.3', 10, 'circuit', 'native', 'Elektrik Akımı ve Ohm Yasası',
    'Pil gerilimini 3 V–24 V aralığında değiştir; ampermetre ve voltmetreden V / I oranını kaydet.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 196, y: 252, rot: 270, voltage: 12 },
        { k: 'amm', type: 'ammeter', x: 364, y: 140, rot: 0 },
        { k: 'res', type: 'resistor', x: 560, y: 140, rot: 0, resistance: 24 },
        { k: 'volt', type: 'voltmeter', x: 560, y: 308, rot: 180 },
      ],
      wires: [
        ['bat', 'b', 'amm', 'a'], ['amm', 'b', 'res', 'a'], ['res', 'b', 'bat', 'a'],
        ['res', 'a', 'volt', 'b'], ['res', 'b', 'volt', 'a'],
      ],
      select: 'bat',
    })),

  entry('FİZ.10.3.3-direnc', 10, 'circuit', 'native', 'İletkenin Direnci ve Reosta',
    'Ayarlı direnci (reosta) 5 Ω–100 Ω aralığında değiştirerek seri bağlı lambanın parlaklığını kontrol et.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 196, y: 252, rot: 270, voltage: 12 },
        { k: 'rheo', type: 'resistor', x: 420, y: 140, rot: 0, resistance: 30 },
        { k: 'bulb', type: 'bulb', x: 644, y: 252, rot: 90, resistance: 15 },
        { k: 'amm', type: 'ammeter', x: 420, y: 364, rot: 180 },
      ],
      wires: [
        ['bat', 'b', 'rheo', 'a'], ['rheo', 'b', 'bulb', 'a'],
        ['bulb', 'b', 'amm', 'a'], ['amm', 'b', 'bat', 'a'],
      ],
      select: 'rheo',
    })),

  entry('FİZ.10.3.3-zengin', 10, 'circuit', 'native', 'Sıcaklığın Dirence Etkisi ve Direnç Renk Kodları',
    'Termistörü seçip sıcaklığı 0 °C’den 80 °C’ye çıkar; akım ve gerilimden direnç eğrisini gözlemle.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 196, y: 252, rot: 270, voltage: 10 },
        { k: 'amm', type: 'ammeter', x: 364, y: 140, rot: 0 },
        { k: 'ntc', type: 'thermistor', x: 560, y: 140, rot: 0, temp: 40 },
        { k: 'volt', type: 'voltmeter', x: 560, y: 308, rot: 180 },
      ],
      wires: [
        ['bat', 'b', 'amm', 'a'], ['amm', 'b', 'ntc', 'a'], ['ntc', 'b', 'bat', 'a'],
        ['ntc', 'a', 'volt', 'b'], ['ntc', 'b', 'volt', 'a'],
      ],
      select: 'ntc',
    })),

  entry('FİZ.10.3.4', 10, 'circuit', 'native', 'Dirençlerin Seri, Paralel ve Birleşik Bağlanması (Karışık Devre)',
    'Seri 15 Ω dirence bağlı paralel 30 Ω ve 60 Ω kollardaki eşdeğer direnci (35 Ω) ve akım paylaşımını ölç.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 168, y: 252, rot: 270, voltage: 14 },
        { k: 'rs', type: 'resistor', x: 364, y: 140, rot: 0, resistance: 15 },
        { k: 'rp1', type: 'resistor', x: 560, y: 252, rot: 90, resistance: 30 },
        { k: 'rp2', type: 'resistor', x: 700, y: 252, rot: 90, resistance: 60 },
        { k: 'amm', type: 'ammeter', x: 364, y: 364, rot: 180 },
      ],
      wires: [
        ['bat', 'b', 'rs', 'a'], ['rs', 'b', 'rp1', 'a'], ['rs', 'b', 'rp2', 'a'],
        ['rp1', 'b', 'amm', 'a'], ['rp2', 'b', 'amm', 'a'], ['amm', 'b', 'bat', 'a'],
      ],
      select: 'rs',
    })),

  entry('FİZ.10.3.4-lamba', 10, 'circuit', 'native', 'Lamba Parlaklığı ve Elektriksel Güç',
    'Ana koldaki lamba ile paralel iki özdeş lambanın parlaklık ve watt değerlerini karşılaştır.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 168, y: 252, rot: 270, voltage: 18 },
        { k: 'b1', type: 'bulb', x: 364, y: 140, rot: 0, resistance: 20 },
        { k: 'b2', type: 'bulb', x: 560, y: 252, rot: 90, resistance: 20 },
        { k: 'b3', type: 'bulb', x: 700, y: 252, rot: 90, resistance: 20 },
      ],
      wires: [
        ['bat', 'b', 'b1', 'a'], ['b1', 'b', 'b2', 'a'], ['b1', 'b', 'b3', 'a'],
        ['b2', 'b', 'bat', 'a'], ['b3', 'b', 'bat', 'a'],
      ],
      select: 'b1',
    })),

  entry('FİZ.10.3.4-olcum', 10, 'circuit', 'native', 'Ampermetre ve Voltmetre Bağlantısı',
    'Ampermetreyi seri, voltmetreyi paralel oku; istersen yerlerini değiştirip ölçüm hatasını güvenle test et.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 196, y: 252, rot: 270, voltage: 12 },
        { k: 'amm', type: 'ammeter', x: 364, y: 140, rot: 0 },
        { k: 'bulb', type: 'bulb', x: 560, y: 140, rot: 0, resistance: 30 },
        { k: 'volt', type: 'voltmeter', x: 560, y: 308, rot: 180 },
      ],
      wires: [
        ['bat', 'b', 'amm', 'a'], ['amm', 'b', 'bulb', 'a'], ['bulb', 'b', 'bat', 'a'],
        ['bulb', 'a', 'volt', 'b'], ['bulb', 'b', 'volt', 'a'],
      ],
      select: 'volt',
    })),

  entry('FİZ.10.3.4-zengin', 10, 'circuit', 'native', 'Wheatstone Köprüsü ve Bilinmeyen Direnç',
    'Sağ alttaki direnci 60 Ω’a ayarlayarak köprü ortasındaki voltmetreyi sıfırlayıp denge koşulunu doğrula.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 196, y: 252, rot: 270, voltage: 12 },
        { k: 'r1', type: 'resistor', x: 392, y: 140, rot: 90, resistance: 20 },
        { k: 'r2', type: 'resistor', x: 392, y: 364, rot: 90, resistance: 40 },
        { k: 'r3', type: 'resistor', x: 672, y: 140, rot: 90, resistance: 30 },
        { k: 'rx', type: 'resistor', x: 672, y: 364, rot: 90, resistance: 45 },
        { k: 'vm', type: 'voltmeter', x: 532, y: 252, rot: 0 },
      ],
      wires: [
        ['bat', 'b', 'r1', 'a'], ['r1', 'b', 'r2', 'a'], ['r2', 'b', 'bat', 'a'],
        ['bat', 'b', 'r3', 'a'], ['r3', 'b', 'rx', 'a'], ['rx', 'b', 'bat', 'a'],
        ['r1', 'b', 'vm', 'a'], ['r3', 'b', 'vm', 'b'],
      ],
      select: 'rx',
    })),

  entry('FİZ.10.3.4-destek', 10, 'circuit', 'native', 'Temel Seri ve Paralel Devre (Rehberli Veri Tablosu)',
    'Paralel 10 Ω ve 20 Ω kollardaki ampermetreleri toplayıp ana kol akımıyla eşit olduğunu doğrula.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 140, y: 252, rot: 270, voltage: 10 },
        { k: 'am', type: 'ammeter', x: 280, y: 252, rot: 270 },
        { k: 'r1', type: 'resistor', x: 476, y: 140, rot: 0, resistance: 10 },
        { k: 'a1', type: 'ammeter', x: 672, y: 140, rot: 0 },
        { k: 'r2', type: 'resistor', x: 476, y: 364, rot: 0, resistance: 20 },
        { k: 'a2', type: 'ammeter', x: 672, y: 364, rot: 0 },
      ],
      wires: [
        ['bat', 'b', 'am', 'a'],
        ['am', 'b', 'r1', 'a'], ['r1', 'b', 'a1', 'a'], ['a1', 'b', 'bat', 'a'],
        ['am', 'b', 'r2', 'a'], ['r2', 'b', 'a2', 'a'], ['a2', 'b', 'bat', 'a'],
      ],
      select: 'r1',
    })),

  entry('FİZ.10.3.5', 10, 'circuit', 'native', 'Üreteçleri Seri ve Paralel Bağlama',
    'İki özdeş 9 V üreteç küçük iç dirençlerle (2 Ω) paralel bağlı; kol akımlarının paylaşıldığını ölç.',
    mkCircuit({
      components: [
        { k: 'b1', type: 'battery', x: 196, y: 168, rot: 0, voltage: 9 },
        { k: 'ri1', type: 'resistor', x: 364, y: 168, rot: 0, resistance: 2 },
        { k: 'b2', type: 'battery', x: 196, y: 336, rot: 0, voltage: 9 },
        { k: 'ri2', type: 'resistor', x: 364, y: 336, rot: 0, resistance: 2 },
        { k: 'load', type: 'bulb', x: 644, y: 252, rot: 90, resistance: 18 },
      ],
      wires: [
        ['b1', 'b', 'ri1', 'a'], ['b2', 'b', 'ri2', 'a'],
        ['ri1', 'b', 'load', 'a'], ['ri2', 'b', 'load', 'a'],
        ['load', 'b', 'b1', 'a'], ['load', 'b', 'b2', 'a'],
      ],
      select: 'b1',
    })),

  entry('FİZ.10.3.5-zengin', 10, 'circuit', 'native', 'EMK (ε), İç Dirençli Üreteç ve Batarya Süresi',
    'Yük direncini düşürdükçe 4 Ω iç direnç üzerindeki gerilim kaybının kutup voltmetresini nasıl düşürdüğünü ölç.',
    mkCircuit({
      components: [
        { k: 'emf', type: 'battery', x: 196, y: 252, rot: 270, voltage: 12 },
        { k: 'rin', type: 'resistor', x: 364, y: 140, rot: 0, resistance: 4 },
        { k: 'vm', type: 'voltmeter', x: 504, y: 252, rot: 90 },
        { k: 'load', type: 'resistor', x: 672, y: 252, rot: 90, resistance: 20 },
      ],
      wires: [
        ['emf', 'b', 'rin', 'a'], ['rin', 'b', 'vm', 'a'], ['rin', 'b', 'load', 'a'],
        ['vm', 'b', 'emf', 'a'], ['load', 'b', 'emf', 'a'],
      ],
      select: 'load',
    })),

  entry('FİZ.10.3.6', 10, 'circuit', 'native', 'Aşırı Yük ve Sigorta Koruması',
    'Anahtarı kapatarak ikinci paralel direnci devreye al; akım 1 A sigorta eşiğini aşınca kesilmesini izle.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 168, y: 252, rot: 270, voltage: 12 },
        { k: 'fuse', type: 'fuse', x: 336, y: 140, rot: 0, rating: 1.0, blown: false },
        { k: 'b1', type: 'bulb', x: 504, y: 252, rot: 90, resistance: 18 },
        { k: 'sw', type: 'switch', x: 644, y: 140, rot: 0, closed: false },
        { k: 'b2', type: 'resistor', x: 700, y: 252, rot: 90, resistance: 10 },
      ],
      wires: [
        ['bat', 'b', 'fuse', 'a'], ['fuse', 'b', 'b1', 'a'], ['fuse', 'b', 'sw', 'a'],
        ['sw', 'b', 'b2', 'a'], ['b1', 'b', 'bat', 'a'], ['b2', 'b', 'bat', 'a'],
      ],
      select: 'sw',
    })),

  entry('FİZ.10.3.7', 10, 'circuit', 'model', 'Topraklama ve Kaçak Akım Rölesi',
    'Kavramsal model: Alt koldaki kaçak anahtarını kapatınca 0,8 A koruma sigortasının devreyi açmasını gözlemle.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 168, y: 252, rot: 270, voltage: 12 },
        { k: 'rcd', type: 'fuse', x: 336, y: 140, rot: 0, rating: 0.8, blown: false },
        { k: 'amm', type: 'ammeter', x: 504, y: 140, rot: 0 },
        { k: 'load', type: 'bulb', x: 560, y: 252, rot: 90, resistance: 24 },
        { k: 'leakSw', type: 'switch', x: 672, y: 140, rot: 0, closed: false },
        { k: 'leakR', type: 'resistor', x: 728, y: 252, rot: 90, resistance: 8 },
      ],
      wires: [
        ['bat', 'b', 'rcd', 'a'], ['rcd', 'b', 'amm', 'a'], ['amm', 'b', 'load', 'a'],
        ['amm', 'b', 'leakSw', 'a'], ['leakSw', 'b', 'leakR', 'a'],
        ['load', 'b', 'bat', 'a'], ['leakR', 'b', 'bat', 'a'],
      ],
      select: 'leakSw',
    })),

  entry('FİZ.10.4.1', 10, 'mechanics', 'native', 'Periyodik Hareketler: Basit Sarkaç ve Yay Sarkacı',
    'Sol taraftaki basit sarkaç ile sağ taraftaki yatay kütle-yay salınıcısının periyotlarını aynı anda kıyasla.',
    mkMechanics({
      blocks: [
        { k: 'p', x: 365, y: 225, mass: 2.0, size: 32, color: '#f59e0b' },
        { k: 's', x: 585, floor: true, mass: 2.0, size: 38, color: '#38bdf8' },
      ],
      pulleys: [{ x: 260, y: 86, ropeLen: 175, a: 'p' }],
      springs: [{ x: 760, floor: true, kVal: 55, restLen: 120, to: 's' }],
      muFloor: 0,
    })),

  entry('FİZ.10.4.1-zengin', 10, 'mechanics', 'native', 'Sarkaç ve Yay Periyodu Matematiksel Modeli (T²–L / T²–m)',
    'Kısa (130 px) ve uzun (230 px) iki sarkacı birlikte bırakıp ip uzunluğu arttıkça periyodun büyümesini ölç.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 345, y: 185, mass: 2.0, size: 30, color: '#10b981' },
        { k: 'b', x: 685, y: 258, mass: 2.0, size: 30, color: '#a855f7' },
      ],
      pulleys: [
        { x: 270, y: 82, ropeLen: 130, a: 'a' },
        { x: 570, y: 82, ropeLen: 230, a: 'b' },
      ],
    })),

  entry('FİZ.10.4.2', 10, 'waves', 'model', 'Enine ve Boyuna Dalgalar',
    'Kavramsal model: Tek dalga kaynağının frekans ve genliğini değiştirerek probun canlı salınım grafiğini oku.',
    mkWaves({
      sources: [{ x: 240, y: 260, freq: 2.0, amp: 1.4, phaseDeg: 0 }],
      probe: [620, 260],
      waveSpeed: 76,
    })),

  entry('FİZ.10.4.2-destek', 10, 'waves', 'native', 'Milimetrik Kâğıtta Dalga Boyu ve Genlik Ölçümü',
    'Cetvel aracını açıp iki ardışık tepe arası dalga boyunu (λ = v / f) düşük frekansta doğrudan ölç.',
    mkWaves({
      sources: [{ x: 210, y: 260, freq: 1.4, amp: 1.8, phaseDeg: 0 }],
      probe: [590, 260],
      waveSpeed: 84,
    })),

  entry('FİZ.10.4.3', 10, 'waves', 'model', 'Dalgaların Sınıflandırılması',
    'Kavramsal model: Dalga hızını ve ortam indisini değiştirerek mekanik yayılım koşullarını incele.',
    mkWaves({
      sources: [
        { x: 185, y: 185, freq: 1.8, amp: 1.1, phaseDeg: 0 },
        { x: 185, y: 335, freq: 3.1, amp: 0.9, phaseDeg: 0 },
      ],
      zones: [{ x: 470, y: 110, w: 220, h: 300, n: 1.55 }],
      probe: [725, 260],
      waveSpeed: 90,
    })),

  entry('FİZ.10.4.4', 10, 'waves', 'model', 'Yay Dalgaları ve Yansıma',
    'Kavramsal model: Yarıksız düz engele gönderilen dalganın arkasındaki gölge ve önündeki yansımayı gözlemle.',
    mkWaves({
      sources: [{ x: 250, y: 260, freq: 2.3, amp: 1.3, phaseDeg: 0 }],
      barriers: [{ x: 520, y: 260, len: 340, angle: 90, slits: 0 }],
      probe: [380, 260],
      waveSpeed: 82,
    })),

  entry('FİZ.10.4.4-ortam', 10, 'waves', 'native', 'Ses ve Işık Farklı Ortamlarda',
    'n = 1,85 yavaş ortam bölgesinde dalga boyunun kısaldığını, prob frekansının sabit kaldığını doğrula.',
    mkWaves({
      sources: [{ x: 180, y: 260, freq: 2.4, amp: 1.3, phaseDeg: 0 }],
      zones: [{ x: 420, y: 90, w: 320, h: 340, n: 1.85 }],
      probe: [580, 260],
      waveSpeed: 96,
    })),

  entry('FİZ.10.4.4-girisim', 10, 'waves', 'native', 'Yay Atmalarının Girişimi',
    'Karşılıklı iki kaynağın faz farkını 0° (yapıcı) ve 180° (yıkıcı) yaparak orta noktadaki genliği ölç.',
    mkWaves({
      sources: [
        { x: 210, y: 260, freq: 2.1, amp: 1.2, phaseDeg: 0 },
        { x: 690, y: 260, freq: 2.1, amp: 1.2, phaseDeg: 0 },
      ],
      probe: [450, 260],
      waveSpeed: 80,
    })),

  entry('FİZ.10.4.5', 10, 'waves', 'native', 'Su Dalgalarında Yansıma ve Kırılma',
    'Açılı yansıtıcı bariyer ve n = 1,65 sığ su bölgesini sürükleyip yön ve dalga boyu değişimini gözlemle.',
    mkWaves({
      sources: [{ x: 180, y: 270, freq: 2.5, amp: 1.2, phaseDeg: 0 }],
      barriers: [{ x: 420, y: 145, len: 180, angle: 128, slits: 0 }],
      zones: [{ x: 450, y: 235, w: 280, h: 205, n: 1.65 }],
      probe: [620, 340],
      waveSpeed: 86,
    })),

  entry('FİZ.10.4.6', 10, 'mechanics', 'model', 'Bina Rezonansı ve İzolatör',
    'Kavramsal model: Sert (k = 160 N/m) ve esnek/izolatörlü (k = 32 N/m) iki kütle-yay sisteminin doğal frekansını kıyasla.',
    mkMechanics({
      blocks: [
        { k: 'stiff', x: 275, floor: true, mass: 2.5, size: 40, color: '#ef4444' },
        { k: 'iso', x: 625, floor: true, mass: 2.5, size: 40, color: '#10b981' },
      ],
      springs: [
        { x: 100, floor: true, kVal: 160, restLen: 125, to: 'stiff' },
        { x: 800, floor: true, kVal: 32, restLen: 125, to: 'iso' },
      ],
      muFloor: 0,
    })),

  entry('FİZ.10.4.6-ses', 10, 'waves', 'native', 'Ses Dalgaları ve Rezonans',
    'İki kaynağın frekansını 3,2 Hz’de eşleştir; faz ve konumu oynatarak probdaki maksimum rezonans şiddetini bul.',
    mkWaves({
      sources: [
        { x: 290, y: 190, freq: 3.2, amp: 1.5, phaseDeg: 0 },
        { x: 290, y: 330, freq: 3.2, amp: 1.5, phaseDeg: 0 },
      ],
      probe: [640, 260],
      waveSpeed: 102,
    })),

  entry('FİZ.10.4.6-zengin', 10, 'waves', 'model', 'Gerilmiş Müzik Teli: Frekans ve Harmonikler',
    'Kavramsal model: Dalga hızını (tel gerginliği) ve frekansı 2 katına çıkararak armonik dalga boylarını kıyasla.',
    mkWaves({
      sources: [
        { x: 200, y: 260, freq: 4.0, amp: 1.1, phaseDeg: 0 },
        { x: 700, y: 260, freq: 4.0, amp: 1.1, phaseDeg: 180 },
      ],
      probe: [510, 260],
      waveSpeed: 140,
    })),

  entry('FİZ.10.4.7', 10, 'waves', 'model', 'Deprem Dalgaları ve Sismograf',
    'Kavramsal model: Merkez üssünden yayılan dalganın yumuşak zemin bölgesinde (n = 1,9) yavaşlayışını uzak probdan oku.',
    mkWaves({
      sources: [{ x: 170, y: 280, freq: 2.8, amp: 2.0, phaseDeg: 0 }],
      zones: [{ x: 390, y: 120, w: 200, h: 290, n: 1.9 }],
      probe: [720, 250],
      waveSpeed: 112,
    })),

  // =========================================================================
  // 11. SINIF (55 deney)
  // =========================================================================
  entry('FİZ.11.1.1', 11, 'mechanics', 'native', 'Serbest Düşme',
    'İlk hızsız (v₀ = 0) bırakılan 2 kg bloğun düşüş süresini ve çarpma hızını g = 9,81 m/s² ile doğrula.',
    mkMechanics({
      blocks: [{ k: 'a', x: 450, y: 92, mass: 2.0, size: 36, vx: 0, vy: 0, color: '#38bdf8' }],
      restitution: 0.25,
    })),

  entry('FİZ.11.1.1-vakum', 11, 'mechanics', 'native', 'Vakumda Serbest Düşme',
    'Hava direncsiz tezgâhta 0,4 kg ve 9 kg kütlelerin zemine aynı anda ulaştığını gözlemle.',
    mkMechanics({
      blocks: [
        { k: 'light', x: 330, y: 92, mass: 0.4, size: 26, color: '#fde047' },
        { k: 'heavy', x: 570, y: 92, mass: 9.0, size: 50, color: '#64748b' },
      ],
      restitution: 0.15,
    })),

  entry('FİZ.11.1.2', 11, 'mechanics', 'native', 'Yer Çekimi İvmesi Ölçümü',
    'Yükseklik cetveliyle serbest düşme mesafesini ve sarkacın periyodunu ölçüp g değerini iki yoldan hesapla.',
    mkMechanics({
      blocks: [
        { k: 'drop', x: 290, y: 88, mass: 1.5, size: 30, color: '#10b981' },
        { k: 'pend', x: 678, y: 245, mass: 1.5, size: 30, color: '#38bdf8' },
      ],
      pulleys: [{ x: 590, y: 80, ropeLen: 188, a: 'pend' }],
    })),

  entry('FİZ.11.1.2-dusey', 11, 'mechanics', 'native', 'İlk Hızlı Serbest Düşme (Düşey Atış)',
    'Zeminden yukarı v₀y = −11 m/s hızla atılan bloğun tepe yüksekliğini ve iniş simetrisini izle.',
    mkMechanics({
      blocks: [{ k: 'a', x: 450, floor: true, mass: 1.6, size: 34, vx: 0, vy: -11, color: '#f97316' }],
      restitution: 0.3,
    })),

  entry('FİZ.11.1.2-zengin', 11, 'mechanics', 'model', 'Gezegenlerde Çekim İvmesi ve Hareketli Referans',
    'Kavramsal model: Farklı yatay hızlarla aynı yükseklikten bırakılan iki cismin düşüş sürelerini karşılaştır.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 150, y: 115, mass: 1.5, size: 30, vx: 2, color: '#38bdf8' },
        { k: 'b', x: 150, y: 115, mass: 1.5, size: 30, vx: 8, color: '#a855f7' },
      ],
      muFloor: 0.1,
    })),

  entry('FİZ.11.1.3', 11, 'mechanics', 'native', 'İki Boyutta Sabit İvmeli Hareket (Yatay Atış)',
    'Aynı yükseklikten serbest bırakılan ve yatay 9 m/s fırlatılan iki cismin yere eşzamanlı düştüğünü gör.',
    mkMechanics({
      blocks: [
        { k: 'free', x: 130, y: 118, mass: 1.5, size: 28, vx: 0, vy: 0, color: '#94a3b8' },
        { k: 'proj', x: 185, y: 118, mass: 1.5, size: 28, vx: 9, vy: 0, color: '#38bdf8' },
      ],
      muFloor: 0.25,
      restitution: 0.2,
    })),

  entry('FİZ.11.1.3-egik', 11, 'mechanics', 'native', 'İki Boyutta Sabit İvmeli Hareket (Eğik Atış)',
    'Başlangıç vx ve vy bileşenlerini değiştirerek 45° civarında maksimum yatay menzili keşfet.',
    mkMechanics({
      blocks: [{ k: 'a', x: 108, floor: true, mass: 1.5, size: 30, vx: 9.2, vy: -9.8, color: '#ec4899' }],
      muFloor: 0.2,
      restitution: 0.25,
    })),

  entry('FİZ.11.1.3-zengin', 11, 'mechanics', 'native', 'İki Boyutta Sabit İvmeli Hareket: Hareketli Referans ve Farklı Yükseklikler',
    'Yüksekten açılı atılan cisimle aynı yatay hızdaki (8 m/s) alt bloğun daima aynı düşeyde kaldığını gözlemle.',
    mkMechanics({
      blocks: [
        { k: 'air', x: 120, y: 185, mass: 1.4, size: 28, vx: 8.0, vy: -6.2, color: '#f59e0b' },
        { k: 'cart', x: 120, floor: true, mass: 3.0, size: 36, vx: 8.0, vy: 0, color: '#10b981' },
      ],
      muFloor: 0,
      restitution: 0.2,
    })),

  entry('FİZ.11.1.3-destek', 11, 'mechanics', 'native', 'Özel Üçgenlerle Tek Vektörü Bileşenlerine Ayırma',
    '−37° açılı 50 N kuvvetin yatay (40 N) ve düşey (30 N) etkisini bloğun ivmesinden kontrol et.',
    mkMechanics({
      blocks: [{ k: 'a', x: 220, floor: true, mass: 5.0, size: 40, color: '#6366f1' }],
      forces: [{ to: 'a', mag: 50, angle: -37 }],
      muFloor: 0,
    })),

  entry('FİZ.11.1.4', 11, 'mechanics', 'native', 'Newton’ın Hareket Yasaları (Atwood Düzeneği)',
    '2,5 kg ve 4,5 kg kütleli Atwood makarasında ivmeyi a = (m₂−m₁)g/(m₁+m₂) bağıntısıyla doğrula.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 432, y: 245, mass: 2.5, size: 34, color: '#10b981' },
        { k: 'b', x: 468, y: 195, mass: 4.5, size: 42, color: '#38bdf8' },
      ],
      pulleys: [{ x: 450, y: 88, radius: 18, ropeLen: 264, a: 'a', b: 'b' }],
    })),

  entry('FİZ.11.1.4-destek', 11, 'mechanics', 'native', 'Tek Cisimde Newton Yasaları ve Yatay Sürtünme',
    '4 kg bloğa 20 N yatay kuvvet uygula; mu = 0,15 sürtünmeyle net kuvvet ve ivmeyi (F_net = m·a) hesapla.',
    mkMechanics({
      blocks: [{ k: 'a', x: 150, floor: true, mass: 4.0, size: 40, color: '#22c55e' }],
      forces: [{ to: 'a', mag: 20, angle: 0 }],
      muFloor: 0.15,
    })),

  entry('FİZ.11.1.5', 11, 'mechanics', 'native', 'Serbest Cisim Diyagramı (Eğik Düzlem)',
    '30° eğik düzlemdeki 3 kg bloğun açısını ve sürtünmesini değiştirip kayma ivmesini izle.',
    mkMechanics({
      ramps: [{ k: 'r', x: 150, width: 340, angle: 30, mu: 0.18 }],
      blocks: [{ k: 'a', onRamp: 'r', proj: 56, mass: 3.0, size: 38, color: '#38bdf8' }],
      forces: [{ to: 'a', mag: 8, angle: -150 }],
      muFloor: 0.15,
    })),

  entry('FİZ.11.1.5-asansor', 11, 'mechanics', 'model', 'Asansörde Dinamometre',
    'Kavramsal model: Düşey yaya asılı bloğu salınıma bırakarak ivmelenme yönüne göre yay gerilmesi değişimini izle.',
    mkMechanics({
      blocks: [{ k: 'a', x: 450, y: 310, mass: 3.0, size: 40, color: '#f59e0b' }],
      springs: [{ x: 450, y: 78, kVal: 120, restLen: 145, to: 'a' }],
    })),

  entry('FİZ.11.1.6', 11, 'mechanics', 'native', 'Statik ve Kinetik Sürtünme',
    'mu = 0,45 zemindeki 4 kg blok 16 N’da durur; kuvveti 18 N üzerine çıkararak harekete geçiş eşiğini bul.',
    mkMechanics({
      blocks: [{ k: 'a', x: 240, floor: true, mass: 4.0, size: 40, color: '#ef4444' }],
      forces: [{ to: 'a', mag: 16, angle: 0 }],
      muFloor: 0.45,
    })),

  entry('FİZ.11.1.7', 11, 'mechanics', 'native', 'Sürtünme Kuvvetinin Matematiksel Modeli (Temas Alanı)',
    'Aynı kütleli (3 kg) fakat farklı temas boyutlu (28 px ve 56 px) iki bloğun eşit sürtünmeyle aynı ivmeyi aldığını gör.',
    mkMechanics({
      blocks: [
        { k: 'small', x: 130, floor: true, mass: 3.0, size: 28, vx: 6, color: '#38bdf8' },
        { k: 'wide', x: 430, floor: true, mass: 3.0, size: 56, vx: 6, color: '#f59e0b' },
      ],
      muFloor: 0.30,
    })),

  entry('FİZ.11.1.8', 11, 'fluids', 'model', 'Limit Hız ve Hava Direnci',
    'Kavramsal model: Akışkan sönümü içinde zeytinyağına bırakılan demir ve alüminyum blokların hız dengelemesini izle.',
    mkFluids({
      fluidKey: 'oil', fluidMass: 12.6, probeDepth: 0.5,
      blocks: [
        { matKey: 'aluminum', xf: 0.38, dy: -55, mass: 1.4 },
        { matKey: 'iron', xf: 0.62, dy: -55, mass: 2.8 },
      ],
    })),

  entry('FİZ.11.1.9', 11, 'mechanics', 'model', 'Düzgün Çembersel Hareket: Yörünge ve Hız Vektörü',
    'Kavramsal model: İp ucunda yüksek hızla salınan bloğun dairesel yay üzerindeki hız değişimini incele.',
    mkMechanics({
      blocks: [{ k: 'a', x: 450, y: 292, mass: 1.5, size: 28, vx: 11, color: '#ec4899' }],
      pulleys: [{ x: 450, y: 122, ropeLen: 170, a: 'a' }],
    })),

  entry('FİZ.11.1.9-konik', 11, 'mechanics', 'model', 'Düzgün Çembersel Hareket: Konik Sarkaç',
    'Kavramsal model: Geniş açıyla bırakılan farklı kütleli iki sarkaçta açının ve periyodun kütleden bağımsızlığını gör.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 378, y: 215, mass: 1.0, size: 26, color: '#10b981' },
        { k: 'b', x: 698, y: 215, mass: 4.5, size: 42, color: '#38bdf8' },
      ],
      pulleys: [
        { x: 265, y: 88, ropeLen: 170, a: 'a' },
        { x: 585, y: 88, ropeLen: 170, a: 'b' },
      ],
    })),

  entry('FİZ.11.1.9-silindir', 11, 'mechanics', 'model', 'Düzgün Çembersel Hareket: Döner Silindir',
    'Kavramsal model: Yüksek sürtünme katsayısında (mu = 0,65) normal kuvvet artışının kaymayı engellemesini incele.',
    mkMechanics({
      blocks: [{ k: 'a', x: 260, floor: true, mass: 2.5, size: 36, color: '#a855f7' }],
      forces: [
        { to: 'a', mag: 24, angle: 90 },
        { to: 'a', mag: 28, angle: 0 },
      ],
      muFloor: 0.65,
    })),

  entry('FİZ.11.1.9-zengin', 11, 'mechanics', 'model', 'Yarış Arabası Aerodinamiği: Bastırma Kuvveti (Downforce) ve Viraj Hızı',
    'Kavramsal model: Aşağı bastırma kuvveti (downforce = 45 N) eklendiğinde frenleme ivmesinin nasıl arttığını kıyasla.',
    mkMechanics({
      blocks: [
        { k: 'car', x: 140, floor: true, mass: 3.0, size: 36, vx: 11, color: '#ef4444' },
        { k: 'ref', x: 460, floor: true, mass: 3.0, size: 36, vx: 11, color: '#94a3b8' },
      ],
      forces: [{ to: 'car', mag: 45, angle: 90 }],
      muFloor: 0.40,
    })),

  entry('FİZ.11.1.10', 11, 'mechanics', 'model', 'Düzgün Çembersel Hareket: Eğimli Viraj ve Merkezcil Kuvvet',
    'Kavramsal model: 22° sürtünmesiz eğimde yatay tutucu kuvveti değiştirerek denge koşulunu test et.',
    mkMechanics({
      ramps: [{ k: 'r', x: 180, width: 380, angle: 22, mu: 0 }],
      blocks: [{ k: 'a', onRamp: 'r', proj: 170, mass: 3.0, size: 36, color: '#06b6d4' }],
      forces: [{ to: 'a', mag: 11.9, angle: 180 }],
      muFloor: 0.1,
    })),

  entry('FİZ.11.1.10-yatay', 11, 'mechanics', 'model', 'Düzgün Çembersel Hareket: Yatay Viraj',
    'Kavramsal model: Farklı kütleli iki bloğun mu = 0,55 zeminde eşit hızla aynı mesafede durduğunu (m sadeleşir) doğrula.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 110, floor: true, mass: 1.5, size: 30, vx: 7.5, color: '#38bdf8' },
        { k: 'b', x: 440, floor: true, mass: 6.0, size: 46, vx: 7.5, color: '#f97316' },
      ],
      muFloor: 0.55,
    })),

  entry('FİZ.11.1.10-zengin', 11, 'mechanics', 'model', 'Sürtünmeli Eğimli Viraj ve ABS Fren Güvenliği',
    'Kavramsal model: 20° ıslak/kuru eğimde sürtünme katsayısını (0,55 → 0,15) düşürerek tutunma sınırını karşılaştır.',
    mkMechanics({
      ramps: [{ k: 'r', x: 150, width: 410, angle: 20, mu: 0.55 }],
      blocks: [{ k: 'a', onRamp: 'r', proj: 70, mass: 3.5, size: 38, color: '#f43f5e' }],
      muFloor: 0.5,
    })),

  entry('FİZ.11.2.1', 11, 'fields', 'native', 'Elektriksel Kuvvet (Coulomb Yasası)',
    'Yük değerlerini (+6 ve −3) ve uzaklığı değiştirip probdaki elektrik alan şiddetinin 1/r² değişimini ölç.',
    mkFields({
      items: [
        { type: 'charge_pos', x: 290, y: 260, q: 6 },
        { type: 'charge_neg', x: 610, y: 260, q: -3 },
      ],
      probe: [450, 260],
      magnetic: false,
    })),

  entry('FİZ.11.2.2', 11, 'fields', 'native', 'Elektriksel Alan (2B Bileşke)',
    'Üçgen yerleşimli üç yük arasında probu gezdirerek bileşke elektrik alan vektörünün yönünü ve sıfır noktasını ara.',
    mkFields({
      items: [
        { type: 'charge_pos', x: 280, y: 330, q: 5 },
        { type: 'charge_neg', x: 620, y: 330, q: -4 },
        { type: 'charge_pos', x: 450, y: 145, q: 3 },
      ],
      probe: [450, 275],
      magnetic: false,
    })),

  entry('FİZ.11.2.3', 11, 'fields', 'model', 'Faraday Kafesi ve Zırhlama',
    'Kavramsal model: Altıgen dizili 6 eş yükün tam merkezinde bileşke elektrik alanın sıfıra yaklaştığını ölç.',
    mkFields({
      items: hexagonCharges(),
      probe: [450, 260],
      magnetic: false,
    })),

  entry('FİZ.11.2.4', 11, 'fields', 'native', 'Mıknatıs ve Manyetik Alan',
    'Probu çubuk mıknatısın ekseni ve dik ekseni boyunca gezdirerek manyetik alan yönünü ve şiddetini kaydet.',
    mkFields({
      items: [{ type: 'magnet', x: 450, y: 260, angle: 0, moment: 10 }],
      probe: [590, 260],
      magnetic: true,
    })),

  entry('FİZ.11.2.4-zengin', 11, 'fields', 'model', 'Diyamanyetik, Paramanyetik ve Ferromanyetik Maddeler',
    'Kavramsal model: Sol (zıt zayıf), orta (aynı zayıf) ve sağ (aynı güçlü) manyetik momentlerin dış alana tepkisini kıyasla.',
    mkFields({
      items: [
        { type: 'magnet', x: 210, y: 260, angle: 180, moment: 2 },
        { type: 'magnet', x: 450, y: 260, angle: 0, moment: 3 },
        { type: 'magnet', x: 690, y: 260, angle: 0, moment: 14 },
      ],
      probe: [690, 170],
      magnetic: true,
    }, 2)),

  entry('FİZ.11.2.5', 11, 'fields', 'native', 'Düz Telin Manyetik Alanı',
    '12 A akım taşıyan düz telden uzaklığı iki katına çıkararak manyetik alanın (B ∝ I/d) yarıya indiğini doğrula.',
    mkFields({
      items: [{ type: 'wire', x: 450, y: 260, current: 12 }],
      probe: [550, 260],
      magnetic: true,
    })),

  entry('FİZ.11.2.6', 11, 'fields', 'native', 'Akım Makarası Manyetik Alanı',
    'Üst (+8 A) ve alt (−8 A) 5 sarımlı solenoid kesitinin içindeki düzgün manyetik alanı dış bölgelerle kıyasla.',
    mkFields({
      items: solenoidWires(5, 8, 58, 72),
      probe: [450, 260],
      magnetic: true,
    })),

  entry('FİZ.11.2.7', 11, 'fields', 'model', 'Elektromıknatısların Kullanım Alanları',
    'Kavramsal model: Akım sarımları içine yerleştirilen çekirdek mıknatısın toplam manyetik alanı güçlendirişini ölç.',
    mkFields({
      items: [
        ...solenoidWires(4, 10, 62, 82),
        { type: 'magnet', x: 450, y: 260, angle: 0, moment: 12 },
      ],
      probe: [625, 260],
      magnetic: true,
    }, 8)),

  entry('FİZ.11.2.8', 11, 'fields', 'native', 'Akım Geçen Tele Manyetik Kuvvet',
    'Karşıt mıknatıs kutupları arasına konan telin akım yönünü ters çevirip bileşke manyetik alan çarpılmasını gör.',
    mkFields({
      items: [
        { type: 'magnet', x: 240, y: 260, angle: 0, moment: 11 },
        { type: 'magnet', x: 660, y: 260, angle: 0, moment: 11 },
        { type: 'wire', x: 450, y: 260, current: 10 },
      ],
      probe: [450, 190],
      magnetic: true,
    }, 2)),

  entry('FİZ.11.2.8-paralel', 11, 'fields', 'native', 'Paralel Teller Arası Manyetik Kuvvet',
    'İki paralel 10 A telin tam ortasındaki alanı ölç; birinin akımını −10 A yapıp aradaki alanın arttığını gör.',
    mkFields({
      items: [
        { type: 'wire', x: 350, y: 260, current: 10 },
        { type: 'wire', x: 550, y: 260, current: 10 },
      ],
      probe: [450, 260],
      magnetic: true,
    })),

  entry('FİZ.11.2.9', 11, 'fields', 'model', 'Elektrik Motorunun Çalışma Prensibi ve Manyetik Kuvvet',
    'Kavramsal model: İki stator mıknatısı arasında zıt yönlü (+10 A / −10 A) bobin kenarlarının oluşturduğu alanı incele.',
    mkFields({
      items: [
        { type: 'magnet', x: 205, y: 260, angle: 0, moment: 12 },
        { type: 'magnet', x: 695, y: 260, angle: 0, moment: 12 },
        { type: 'wire', x: 375, y: 225, current: 10 },
        { type: 'wire', x: 525, y: 295, current: -10 },
      ],
      probe: [450, 260],
      magnetic: true,
    }, 2)),

  entry('FİZ.11.2.10', 11, 'fields', 'model', 'Manyetik Akı ve Yüzey Açısı',
    'Kavramsal model: Düzgün kutuplar arası alanda mıknatısların açısını çevirip probdaki yatay B bileşenini ölç.',
    mkFields({
      items: [
        { type: 'magnet', x: 255, y: 190, angle: 0, moment: 10 },
        { type: 'magnet', x: 255, y: 330, angle: 0, moment: 10 },
        { type: 'magnet', x: 645, y: 190, angle: 0, moment: 10 },
        { type: 'magnet', x: 645, y: 330, angle: 0, moment: 10 },
      ],
      probe: [450, 260],
      magnetic: true,
    })),

  entry('FİZ.11.2.11', 11, 'fields', 'model', 'İndüksiyon Akımı ve İndüksiyon Gerilimi (Faraday–Lenz Yasaları)',
    'Kavramsal model: Mıknatısı bobin kesitine yaklaştırıp uzaklaştırarak prob noktasındaki manyetik akı değişimini ölç.',
    mkFields({
      items: [
        ...solenoidWires(3, 5, 52, 76),
        { type: 'magnet', x: 675, y: 260, angle: 180, moment: 10 },
      ],
      probe: [450, 260],
      magnetic: true,
    }, 6)),

  entry('FİZ.11.2.11-ray', 11, 'fields', 'model', 'Manyetik Alanda Kayan Çubuk',
    'Kavramsal model: Mıknatıs dizisinin ürettiği alan boyunca teli yatay sürükleyip yerel alan şiddetini oku.',
    mkFields({
      items: [
        { type: 'magnet', x: 260, y: 150, angle: 90, moment: 9 },
        { type: 'magnet', x: 450, y: 150, angle: 90, moment: 9 },
        { type: 'magnet', x: 640, y: 150, angle: 90, moment: 9 },
        { type: 'wire', x: 450, y: 295, current: 6 },
      ],
      probe: [515, 295],
      magnetic: true,
    }, 3)),

  entry('FİZ.11.2.11-zengin', 11, 'fields', 'model', 'Metal Dedektörü: Girdap Akımı ve Cevher Tespiti',
    'Kavramsal model: Arama bobini tellerinin altındaki gömülü hedef mıknatısı kaydırıp probdaki alan sapmasını yakala.',
    mkFields({
      items: [
        { type: 'wire', x: 375, y: 185, current: 9 },
        { type: 'wire', x: 525, y: 185, current: -9 },
        { type: 'magnet', x: 450, y: 345, angle: 270, moment: 7 },
      ],
      probe: [450, 225],
      magnetic: true,
    }, 2)),

  entry('FİZ.11.2.12', 11, 'waves', 'model', 'Alternatif (Değişken) Akım (Alternatör)',
    'Kavramsal model: Frekans (dönüş hızı) ve genliği değiştirip probda periyodik sinüs dalga formunu incele.',
    mkWaves({
      sources: [{ x: 220, y: 260, freq: 2.6, amp: 2.2, phaseDeg: 0 }],
      probe: [560, 260],
      waveSpeed: 92,
    })),

  entry('FİZ.11.2.13', 11, 'circuit', 'model', 'İdeal Transformatör',
    'Kavramsal model: Direnç oranlarını değiştirerek giriş (24 V) ve çıkış voltmetresindeki gerilim düşürme oranını incele.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 168, y: 252, rot: 270, voltage: 24 },
        { k: 'vin', type: 'voltmeter', x: 308, y: 252, rot: 90 },
        { k: 'r1', type: 'resistor', x: 476, y: 140, rot: 0, resistance: 60 },
        { k: 'r2', type: 'resistor', x: 588, y: 280, rot: 90, resistance: 20 },
        { k: 'vout', type: 'voltmeter', x: 728, y: 280, rot: 270 },
      ],
      wires: [
        ['bat', 'b', 'vin', 'a'], ['vin', 'b', 'bat', 'a'],
        ['bat', 'b', 'r1', 'a'], ['r1', 'b', 'r2', 'a'], ['r2', 'b', 'bat', 'a'],
        ['r2', 'a', 'vout', 'b'], ['r2', 'b', 'vout', 'a'],
      ],
      select: 'r2',
    })),

  entry('FİZ.11.2.13-iletim', 11, 'circuit', 'native', 'Elektrik İletim Hattı ve Transformatör',
    'Hat direnci (10 Ω) üzerinden iletimde kaynak gerilimini 12 V ↔ 36 V değiştirerek I²R hat kaybını karşılaştır.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 168, y: 252, rot: 270, voltage: 36 },
        { k: 'line', type: 'resistor', x: 420, y: 140, rot: 0, resistance: 10 },
        { k: 'amm', type: 'ammeter', x: 616, y: 140, rot: 0 },
        { k: 'city', type: 'bulb', x: 672, y: 280, rot: 90, resistance: 110 },
      ],
      wires: [
        ['bat', 'b', 'line', 'a'], ['line', 'b', 'amm', 'a'],
        ['amm', 'b', 'city', 'a'], ['city', 'b', 'bat', 'a'],
      ],
      select: 'bat',
    })),

  entry('FİZ.11.3.1', 11, 'optics', 'native', 'Işık Şiddeti, Işık Akısı ve Aydınlanma',
    'Ekranı kaynağa yaklaştırıp uzaklaştırarak düşen ışın yoğunluğunu ve opak engelin gölge genişliğini incele.',
    mkOptics([
      { type: 'laser3', x: 145, y: 260, halfLen: 36 },
      { type: 'blocker', x: 410, y: 315, halfLen: 38, angle: 0 },
      { type: 'screen', x: 735, y: 260, halfLen: 150, angle: 0 },
    ], 2)),

  entry('FİZ.11.3.2', 11, 'optics', 'native', 'Düzlem Aynada Yansıma',
    'Açıölçer aracıyla gelme ve yansıma açılarının eşitliğini lazer veya ayna açısını çevirerek doğrula.',
    mkOptics([
      { type: 'laser', x: 155, y: 320, angle: -24, halfLen: 25 },
      { type: 'mirror_flat', x: 460, y: 184, angle: 90, halfLen: 135 },
      { type: 'screen', x: 765, y: 320, angle: 0, halfLen: 135 },
    ], 1)),

  entry('FİZ.11.3.3', 11, 'optics', 'native', 'Küresel Aynalar: 4 Temel Özel Işın',
    'Paralel üçlü lazerin çukur aynada odak noktasında (f = 130) toplanışını kaynağı yukarı-aşağı kaydırarak incele.',
    mkOptics([
      { type: 'laser3', x: 165, y: 260, halfLen: 34 },
      { type: 'mirror_concave', x: 615, y: 260, f: 130, halfLen: 108 },
    ], 1)),

  entry('FİZ.11.3.4', 11, 'optics', 'native', 'Küresel Aynalar: Odak Keşfi ve Görüntü',
    'Cisim okunu merkez dışından odak içine sürükleyerek gerçek/sanal ve ters/düz görüntü dönüşümünü gözlemle.',
    mkOptics([
      { type: 'object', x: 310, y: 260, halfLen: 52 },
      { type: 'mirror_concave', x: 635, y: 260, f: 115, halfLen: 105 },
    ], 0)),

  entry('FİZ.11.3.4-destek', 11, 'optics', 'native', 'Hazır Modelde Küresel Ayna ve Mercek Görüntüsü',
    'Cisim okunu 2f noktasından odağa doğru yaklaştırıp merceğin arkasındaki görüntünün büyümesini takip et.',
    mkOptics([
      { type: 'object', x: 205, y: 260, halfLen: 48 },
      { type: 'convex', x: 465, y: 260, f: 110, halfLen: 96 },
      { type: 'screen', x: 660, y: 260, halfLen: 120 },
    ], 0)),

  entry('FİZ.11.3.5', 11, 'optics', 'native', 'Snell Yasası ve Tam Yansıma',
    'Lazer açısını ve cam levhanın kırıcılık indisini (n = 1,72) değiştirip kırılma açısındaki sapmayı ölç.',
    mkOptics([
      { type: 'laser', x: 150, y: 135, angle: 31, halfLen: 25 },
      { type: 'slab', x: 455, y: 270, angle: 0, index: 1.72, halfLen: 120 },
      { type: 'screen', x: 765, y: 380, angle: 0, halfLen: 125 },
    ], 1)),

  entry('FİZ.11.3.5-zengin', 11, 'optics', 'native', 'Paralel Yüzlü Ortamda Yanal Kayma ve Refraktometre',
    'Giriş ve çıkış ışınlarının paralel kaldığını gör; indisi (1,33–2,0) değiştirerek yanal kaymayı ölç.',
    mkOptics([
      { type: 'laser', x: 155, y: 158, angle: 24, halfLen: 25 },
      { type: 'slab', x: 450, y: 260, angle: 0, index: 1.55, halfLen: 112 },
      { type: 'screen', x: 755, y: 350, angle: 0, halfLen: 128 },
    ], 1)),

  entry('FİZ.11.3.6', 11, 'optics', 'model', 'Görünür Derinlik ve Kırılma',
    'Kavramsal model: Su indisiyle (n = 1,33) iki farklı açıda çıkan ışınların kırılıp ayrılışını karşılaştır.',
    mkOptics([
      { type: 'laser', x: 185, y: 205, angle: 12, halfLen: 24 },
      { type: 'laser', x: 185, y: 315, angle: -12, halfLen: 24 },
      { type: 'slab', x: 460, y: 260, angle: 0, index: 1.33, halfLen: 128 },
      { type: 'screen', x: 760, y: 260, angle: 0, halfLen: 155 },
    ], 2)),

  entry('FİZ.11.3.7', 11, 'optics', 'model', 'Fiber Optik Kablo ve Tam Yansıma',
    'Kavramsal model: Paralel iki yansıtıcı yüzey arasında ışının ardışık yansımalarla hedef ekrana taşınmasını izle.',
    mkOptics([
      { type: 'laser', x: 112, y: 295, angle: -28, halfLen: 22 },
      { type: 'mirror_flat', x: 455, y: 182, angle: 90, halfLen: 220 },
      { type: 'mirror_flat', x: 455, y: 338, angle: 90, halfLen: 220 },
      { type: 'screen', x: 785, y: 260, angle: 0, halfLen: 110 },
    ], 0)),

  entry('FİZ.11.3.8', 11, 'optics', 'native', 'Prizmalar ve Birleşik Sistemlerde Işın Yolu',
    'Beyaz ışığı prizmada renklere ayır; prizmayı çevirerek minimum sapma açısını ve tayf genişliğini bul.',
    mkOptics([
      { type: 'white', x: 185, y: 220, angle: 0, halfLen: 26 },
      { type: 'prism', x: 448, y: 260, angle: 2, halfLen: 72 },
      { type: 'screen', x: 492, y: 410, angle: 90, halfLen: 220 },
    ], 1)),

  entry('FİZ.11.3.9', 11, 'optics', 'native', 'Mercekler: Odak Keşfi ve Görüntü',
    'Ekranı tam ışınların kesiştiği odak noktasına (f = 140) kaydır; ıraksak mercek ekleyip farkı incele.',
    mkOptics([
      { type: 'laser3', x: 155, y: 260, halfLen: 36 },
      { type: 'convex', x: 430, y: 260, f: 140, halfLen: 98 },
      { type: 'screen', x: 570, y: 260, halfLen: 120 },
    ], 1)),

  entry('FİZ.11.3.10', 11, 'optics', 'native', 'Mercekler: Görüntü Hesabı ve Büyüteç',
    'Cisim oku odağın içinde (dx = 85 < f = 155); büyütülmüş düz sanal görüntünün boyunu mesafeyle test et.',
    mkOptics([
      { type: 'object', x: 395, y: 260, halfLen: 42 },
      { type: 'convex', x: 480, y: 260, f: 155, halfLen: 102 },
    ], 0)),

  entry('FİZ.11.3.10-goz', 11, 'optics', 'native', 'Göz Kusurları ve Mercekler',
    'Miyop düzeltme: Iraksak merceğin (sol) odağını ayarlayarak paralel ışınları retina ekranına (sağ) odakla.',
    mkOptics([
      { type: 'laser3', x: 120, y: 260, halfLen: 30 },
      { type: 'concave', x: 360, y: 260, f: 180, halfLen: 82 },
      { type: 'convex', x: 515, y: 260, f: 115, halfLen: 90 },
      { type: 'screen', x: 705, y: 260, halfLen: 115 },
    ], 1)),

  entry('FİZ.11.3.10-zengin', 11, 'optics', 'native', 'Birleşik Optik Sistem: Teleskop (Kepler) ve Mikroskop',
    'Objektif (f₁ = 155) ve oküler (f₂ = 75) mercekleri f₁+f₂ uzaklıkta; paralel giren demetin daralarak çıkışını izle.',
    mkOptics([
      { type: 'laser3', x: 96, y: 260, halfLen: 36 },
      { type: 'convex', x: 295, y: 260, f: 155, halfLen: 96 },
      { type: 'convex', x: 525, y: 260, f: 75, halfLen: 74 },
      { type: 'screen', x: 775, y: 260, halfLen: 120 },
    ], 2)),

  // =========================================================================
  // 12. SINIF (40 deney)
  // =========================================================================
  entry('FİZ.12.1.1', 12, 'mechanics', 'model', 'Tork ve Dönme Dengesi',
    'Kavramsal model: Makaranın iki yanındaki ağırlıkları değiştirip net döndürme etkisini (tork dengesini) gözlemle.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 422, y: 225, mass: 3.0, size: 36, color: '#38bdf8' },
        { k: 'b', x: 478, y: 225, mass: 4.2, size: 42, color: '#f97316' },
      ],
      pulleys: [{ x: 450, y: 90, radius: 28, ropeLen: 270, a: 'a', b: 'b' }],
    })),

  entry('FİZ.12.1.1-destek', 12, 'mechanics', 'model', 'Dik Kuvvetle Tork (τ = F·d) ve Kütle Merkezi',
    'Kavramsal model: Eşit 3 kg kütlelerle kurulu dengeyi tek bir kütleyi 0,5 kg artırarak boz ve ivmeyi gözlemle.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 426, y: 225, mass: 3.0, size: 36, color: '#10b981' },
        { k: 'b', x: 474, y: 225, mass: 3.0, size: 36, color: '#10b981' },
      ],
      pulleys: [{ x: 450, y: 90, radius: 24, ropeLen: 270, a: 'a', b: 'b' }],
    })),

  entry('FİZ.12.1.2', 12, 'mechanics', 'native', 'Denge, Kütle Merkezi ve Ağırlık Merkezi',
    'Yatay ve düşey bileşenleri toplamı sıfır olan kuvvetler altındaki bloğun dengede kaldığını doğrula.',
    mkMechanics({
      blocks: [{ k: 'a', x: 450, floor: true, mass: 4.0, size: 44, color: '#22c55e' }],
      forces: [
        { to: 'a', mag: 30, angle: 0 },
        { to: 'a', mag: 30, angle: 180 },
        { to: 'a', mag: 12, angle: -90 },
      ],
      muFloor: 0.1,
    })),

  entry('FİZ.12.1.3', 12, 'mechanics', 'native', 'İtme (İmpuls) ve Momentum Değişimi',
    '4 kg ve 2 kg blokların tam esnek (e = 1) çarpışmasından önce ve sonra toplam p = m·v değerini doğrula.',
    mkMechanics({
      blocks: [
        { k: 'a', x: 220, floor: true, mass: 4.0, size: 46, vx: 5.5, color: '#38bdf8' },
        { k: 'b', x: 640, floor: true, mass: 2.0, size: 34, vx: -4.0, color: '#f43f5e' },
      ],
      muFloor: 0,
      restitution: 1,
    })),

  entry('FİZ.12.1.3-zengin', 12, 'mechanics', 'native', 'Balistik Sarkaç ve Momentum–Enerji Korunumu',
    'Hafif bloğu (1 kg) asılı ağır sarkaç kütlesine (4 kg) çarptır; yapışmaya yakın (e = 0,05) savrulmayı izle.',
    mkMechanics({
      blocks: [
        { k: 'bullet', x: 245, y: 374, mass: 1.0, size: 26, vx: 13.5, vy: -1.6, color: '#ef4444' },
        { k: 'bob', x: 520, y: 368, mass: 4.0, size: 44, vx: 0, vy: 0, color: '#f59e0b' },
      ],
      pulleys: [{ x: 520, y: 92, ropeLen: 276, a: 'bob' }],
      restitution: 0.05,
    })),

  entry('FİZ.12.1.4', 12, 'mechanics', 'native', 'Momentumun Korunumu (Çarpışma ve Patlama)',
    'Merkezden zıt momentumlarla saçılan üç parçanın toplam yatay momentumunun sıfır kaldığını kontrol et.',
    mkMechanics({
      blocks: [
        { k: 'p1', x: 390, y: 245, mass: 2.0, size: 30, vx: -6.0, vy: -3.5, color: '#38bdf8' },
        { k: 'p2', x: 450, y: 210, mass: 2.0, size: 30, vx: 0, vy: -6.5, color: '#10b981' },
        { k: 'p3', x: 510, y: 245, mass: 2.0, size: 30, vx: 6.0, vy: -3.5, color: '#f59e0b' },
      ],
      muFloor: 0.15,
      restitution: 0.75,
    })),

  entry('FİZ.12.1.4-zengin', 12, 'gas', 'model', 'Su Roketi Tasarımı (Basınç, Su Oranı ve İrtifa)',
    'Kavramsal model: Küçük hava hacmi (5 L) ve yüksek mol sayısıyla (1,4 mol) fırlatma öncesi basınç artışını ölç.',
    mkGas({ volume: 5.5, temperature: 305, amount: 1.4, mode: 'amount' })),

  entry('FİZ.12.1.5', 12, 'mechanics', 'model', 'Eylemsizlik Momenti ve Yuvarlanma',
    'Kavramsal model: Aynı eğik düzlemde farklı direnç/eylemsizlik etkisini iki ardışık rampa eğimiyle karşılaştır.',
    mkMechanics({
      ramps: [
        { k: 'r1', x: 65, width: 320, angle: 26, mu: 0.02 },
        { k: 'r2', x: 465, width: 320, angle: 26, mu: 0.24 },
      ],
      blocks: [
        { k: 'a', onRamp: 'r1', proj: 36, mass: 2.5, size: 34, color: '#10b981' },
        { k: 'b', onRamp: 'r2', proj: 36, mass: 2.5, size: 34, color: '#f97316' },
      ],
      muFloor: 0.05,
    })),

  entry('FİZ.12.1.6', 12, 'mechanics', 'model', 'Açısal Momentumun Korunumu',
    'Kavramsal model: Kısa yarıçaplı (115 px) ve uzun yarıçaplı (235 px) iki sarkaçta aynı başlangıç hızının açısal hızını kıyasla.',
    mkMechanics({
      blocks: [
        { k: 'short', x: 280, y: 215, mass: 1.8, size: 28, vx: 6.5, color: '#ec4899' },
        { k: 'long', x: 610, y: 335, mass: 1.8, size: 28, vx: 6.5, color: '#38bdf8' },
      ],
      pulleys: [
        { x: 280, y: 100, ropeLen: 115, a: 'short' },
        { x: 610, y: 100, ropeLen: 235, a: 'long' },
      ],
    })),

  entry('FİZ.12.2.1', 12, 'mechanics', 'native', 'Yay Sabiti Deneyi (Hooke Yasası)',
    'Kuvvet büyüklüğünü değiştirip cetvelle uzamayı (x) ölçerek k = F / x = 50 N/m yay sabitini bul.',
    mkMechanics({
      blocks: [{ k: 'a', x: 350, floor: true, mass: 2.5, size: 40, color: '#38bdf8' }],
      springs: [{ x: 140, floor: true, kVal: 50, restLen: 150, to: 'a' }],
      forces: [{ to: 'a', mag: 25, angle: 0 }],
      muFloor: 0.35,
    })),

  entry('FİZ.12.2.1-destek', 12, 'mechanics', 'native', 'Hazır Veri Tablosuyla Hooke Yasası ve Eğim = k',
    'Yumuşak (40 N/m) ve sert (120 N/m) yaylara eşit 30 N kuvvet etkirken uzamaların 3:1 oranını doğrula.',
    mkMechanics({
      blocks: [
        { k: 'soft', x: 280, floor: true, mass: 2.0, size: 36, color: '#10b981' },
        { k: 'hard', x: 620, floor: true, mass: 2.0, size: 36, color: '#f59e0b' },
      ],
      springs: [
        { x: 96, floor: true, kVal: 40, restLen: 140, to: 'soft' },
        { x: 804, floor: true, kVal: 120, restLen: 140, to: 'hard' },
      ],
      forces: [
        { to: 'soft', mag: 30, angle: 0 },
        { to: 'hard', mag: 30, angle: 180 },
      ],
      muFloor: 0.4,
    })),

  entry('FİZ.12.2.2', 12, 'mechanics', 'native', 'Yay Sabitinin Matematiksel Modeli (Hooke Yasası)',
    'Sıkıştırılmış yay (x = 90 px) serbest bırakıldığında bloğun denge noktasındaki maksimum hızını kaydet.',
    mkMechanics({
      blocks: [{ k: 'a', x: 260, floor: true, mass: 2.0, size: 40, color: '#06b6d4' }],
      springs: [{ x: 110, floor: true, kVal: 90, restLen: 240, to: 'a' }],
      muFloor: 0,
    })),

  entry('FİZ.12.2.2-zengin', 12, 'mechanics', 'native', 'Yayların Seri, Paralel ve Karışık Bağlanması',
    'Tek bloğa paralel bağlı 50 N/m ve 70 N/m iki yay eşdeğer k_eş = 120 N/m gibi davranır; salınım periyodunu ölç.',
    mkMechanics({
      blocks: [{ k: 'a', x: 450, floor: true, mass: 3.0, size: 44, color: '#a855f7' }],
      springs: [
        { x: 220, floor: true, kVal: 50, restLen: 165, to: 'a' },
        { x: 680, floor: true, kVal: 70, restLen: 295, to: 'a' },
      ],
      muFloor: 0,
    })),

  entry('FİZ.12.2.3', 12, 'mechanics', 'native', 'Esneklik Potansiyel Enerjisi',
    'Yüksek sertlikli (180 N/m) yayda sıkıştırmayı artırıp ½kx² enerjisinin kinetik enerjiye dönüşümünü ölç.',
    mkMechanics({
      blocks: [{ k: 'a', x: 245, floor: true, mass: 1.5, size: 36, color: '#f97316' }],
      springs: [{ x: 115, floor: true, kVal: 180, restLen: 235, to: 'a' }],
      muFloor: 0,
    })),

  entry('FİZ.12.2.4', 12, 'mechanics', 'native', 'Sürtünme Kuvvetinin Yaptığı İş',
    'Sürtünmeli eğik düzlemden (mu = 0,24) inip sürtünmeli zeminde (mu = 0,32) duran bloğun kaybettiği enerjiyi hesapla.',
    mkMechanics({
      ramps: [{ k: 'r', x: 86, width: 320, angle: 26, mu: 0.24 }],
      blocks: [{ k: 'a', onRamp: 'r', proj: 32, mass: 3.0, size: 36, color: '#ef4444' }],
      muFloor: 0.32,
    })),

  entry('FİZ.12.2.5', 12, 'mechanics', 'native', 'Enerjinin Dönüşümü ve Korunumu (Yay ve Eğik Düzlem)',
    'Sürtünmesiz eğik düzlemden inen bloğun tabandaki yaylı bloğa aktardığı enerjiyi gözlemle.',
    mkMechanics({
      ramps: [{ k: 'r', x: 80, width: 300, angle: 31, mu: 0 }],
      blocks: [
        { k: 'drop', onRamp: 'r', proj: 34, mass: 2.5, size: 36, color: '#10b981' },
        { k: 'buf', x: 560, floor: true, mass: 2.5, size: 38, color: '#38bdf8' },
      ],
      springs: [{ x: 760, floor: true, kVal: 120, restLen: 200, to: 'buf' }],
      muFloor: 0,
      restitution: 0.98,
    })),

  entry('FİZ.12.2.6', 12, 'mechanics', 'native', 'Mekanik Sistemlerin Verimi',
    'Sürtünmeli (mu = 0,25) 24° eğik düzlemde yukarı çekilen 3 kg blok için yararlı/harcanan iş verimini hesapla.',
    mkMechanics({
      ramps: [{ k: 'r', x: 180, width: 380, angle: 24, mu: 0.25 }],
      blocks: [{ k: 'a', onRamp: 'r', proj: 310, mass: 3.0, size: 36, color: '#f59e0b' }],
      forces: [{ to: 'a', mag: 32, angle: -156 }],
      muFloor: 0.2,
    })),

  entry('FİZ.12.2.6-zengin', 12, 'circuit', 'model', 'Elektrikli ve Benzinli Araç Enerji Verimliliği',
    'Kavramsal model: Düşük iç kayıplı elektrik tahriki (4 Ω) ile yüksek kayıplı kolun (45 Ω) faydalı yük oranını kıyasla.',
    mkCircuit({
      components: [
        { k: 'cap', type: 'capacitor', x: 168, y: 252, rot: 270, capacitance: 680, vc: 16 },
        { k: 'evLoss', type: 'resistor', x: 392, y: 140, rot: 0, resistance: 4 },
        { k: 'evMot', type: 'bulb', x: 616, y: 140, rot: 0, resistance: 36 },
        { k: 'iceLoss', type: 'resistor', x: 392, y: 364, rot: 0, resistance: 45 },
        { k: 'iceMot', type: 'bulb', x: 616, y: 364, rot: 0, resistance: 20 },
      ],
      wires: [
        ['cap', 'b', 'evLoss', 'a'], ['evLoss', 'b', 'evMot', 'a'], ['evMot', 'b', 'cap', 'a'],
        ['cap', 'b', 'iceLoss', 'a'], ['iceLoss', 'b', 'iceMot', 'a'], ['iceMot', 'b', 'cap', 'a'],
      ],
      select: 'evMot',
    })),

  entry('FİZ.12.3.1', 12, 'waves', 'native', 'Su Dalgalarında Kırınım',
    'Yarık genişliğini (20 px) ve dalga frekansını değiştirerek λ ≥ w koşulunda daireselleşmeyi incele.',
    mkWaves({
      sources: [{ x: 215, y: 260, freq: 2.0, amp: 1.5, phaseDeg: 0 }],
      barriers: [{ x: 465, y: 260, len: 330, angle: 90, slits: 1, slitWidth: 20 }],
      probe: [680, 195],
      waveSpeed: 84,
    })),

  entry('FİZ.12.3.2', 12, 'waves', 'native', 'Su Dalgalarında Girişim',
    'Eş fazlı iki kaynak arasında probu dikey kaydırıp dalga katarı (maksimum) ve düğüm (sıfır) çizgilerini bul.',
    mkWaves({
      sources: [
        { x: 265, y: 185, freq: 2.5, amp: 1.2, phaseDeg: 0 },
        { x: 265, y: 335, freq: 2.5, amp: 1.2, phaseDeg: 0 },
      ],
      probe: [675, 260],
      waveSpeed: 80,
    })),

  entry('FİZ.12.3.3', 12, 'waves', 'native', 'Işıkta Girişim: Çift Yarık Deneyi (Young)',
    'Yarıklar arası uzaklığı (64 px) ve frekansı değiştirerek karşıdaki saçak aralığı Δx = L·λ/d değişimini gözlemle.',
    mkWaves({
      sources: [{ x: 185, y: 260, freq: 3.1, amp: 1.6, phaseDeg: 0 }],
      barriers: [{ x: 445, y: 260, len: 340, angle: 90, slits: 2, slitGap: 64, slitWidth: 18 }],
      probe: [725, 260],
      waveSpeed: 82,
    })),

  entry('FİZ.12.3.3-destek', 12, 'waves', 'native', 'Su Dalgası Analojisiyle Çift Yarıkta Işık Girişimi',
    'Geniş yarık aralığı (96 px) ve düşük frekansla aydınlık/karanlık saçak analojisini adım adım izle.',
    mkWaves({
      sources: [{ x: 195, y: 260, freq: 1.9, amp: 1.6, phaseDeg: 0 }],
      barriers: [{ x: 455, y: 260, len: 340, angle: 90, slits: 2, slitGap: 96, slitWidth: 28 }],
      probe: [715, 260],
      waveSpeed: 86,
    })),

  entry('FİZ.12.3.4', 12, 'waves', 'native', 'Işıkta Kırınım (Tek Yarık Deneyi)',
    'Tek yarık genişliğini (34 px) daralttıkça merkezî aydınlık saçak genişliğinin büyümesini prob şiddetinden oku.',
    mkWaves({
      sources: [{ x: 190, y: 260, freq: 3.3, amp: 1.7, phaseDeg: 0 }],
      barriers: [{ x: 450, y: 260, len: 340, angle: 90, slits: 1, slitWidth: 34 }],
      probe: [720, 260],
      waveSpeed: 84,
    })),

  entry('FİZ.12.3.5', 12, 'quantum', 'model', 'Elektromanyetik Dalga Spektrumu (Tayfı)',
    'Kavramsal model: Morötesi (260 nm), mavi (450 nm) ve kırmızı (680 nm) foton enerjilerini (eV) yan yana karşılaştır.',
    mkQuantum([
      { type: 'source', x: 240, y: 140, wavelength: 260, intensity: 90 },
      { type: 'source', x: 240, y: 260, wavelength: 450, intensity: 90 },
      { type: 'source', x: 240, y: 380, wavelength: 680, intensity: 90 },
    ], 0)),

  entry('FİZ.12.3.5-zengin', 12, 'optics', 'model', 'Elektromanyetik Dalgaların Polarizasyonu (Malus Yasası)',
    'Kavramsal model: Aradaki süzgeç/engelin açısını çevirerek ekrana ulaşan ışın demeti oranını incele.',
    mkOptics([
      { type: 'laser3', x: 140, y: 260, halfLen: 36 },
      { type: 'blocker', x: 445, y: 260, angle: 58, halfLen: 52 },
      { type: 'screen', x: 750, y: 260, angle: 0, halfLen: 140 },
    ], 1)),

  entry('FİZ.12.3.6', 12, 'optics', 'native', 'Işık Renkleri ve Renk Ayrışması',
    'İlk prizmanın ayırdığı tayfı ikinci prizmanın açısıyla yeniden yönlendirerek renk kırıcılık farklarını gör.',
    mkOptics([
      { type: 'white', x: 120, y: 215, angle: 0, halfLen: 26 },
      { type: 'prism', x: 355, y: 252, angle: 3, halfLen: 64 },
      { type: 'prism', x: 520, y: 315, angle: 183, halfLen: 62 },
      { type: 'screen', x: 745, y: 350, angle: 12, halfLen: 165 },
    ], 2)),

  entry('FİZ.12.3.7', 12, 'waves', 'native', 'Dalga Kullanan Cihazlar',
    'Hareketli Doppler radar kaynağının (vx = 38) önünde dalga boyunun sıkışıp arkasında açıldığını izle.',
    mkWaves({
      sources: [{ x: 220, y: 260, freq: 2.5, amp: 1.3, phaseDeg: 0, vx: 38, vy: 0 }],
      probe: [690, 260],
      waveSpeed: 94,
    })),

  entry('FİZ.12.3.7-zengin', 12, 'waves', 'model', 'Ultrason Transdüseri ve Tıbbi Görüntüleme (Piezoelektrik)',
    'Kavramsal model: Yüksek frekanslı (5,5 Hz) demetin farklı yoğunlukta iki doku tabakasından geçişini incele.',
    mkWaves({
      sources: [{ x: 145, y: 260, freq: 5.5, amp: 1.4, phaseDeg: 0 }],
      zones: [
        { x: 335, y: 115, w: 155, h: 290, n: 1.4 },
        { x: 525, y: 155, w: 155, h: 210, n: 2.05 },
      ],
      probe: [740, 260],
      waveSpeed: 130,
    })),

  entry('FİZ.12.4.1', 12, 'quantum', 'native', 'Siyah Cisim Işıması ve Planck',
    'Soğuk (3200 K) ve Güneş benzeri (5800 K) iki siyah cisim fırınında Wien tepe kaymasını yan yana karşılaştır.',
    mkQuantum([
      { type: 'furnace', x: 248, y: 265, temperature: 3200 },
      { type: 'furnace', x: 652, y: 265, temperature: 5800 },
    ], 1)),

  entry('FİZ.12.4.2', 12, 'quantum', 'native', 'Fotoelektrik Etki ve Foton (Fotoelektrik Olayı)',
    'Sodyum katotta (W₀ = 2,28 eV) dalga boyunu 543 nm eşik değeri çevresinde tarayıp fotoakımın başlangıcını ölç.',
    mkQuantum([
      { type: 'source', x: 180, y: 260, wavelength: 340, intensity: 85 },
      { type: 'tube', x: 660, y: 260, metal: 'sodium', voltage: 0 },
    ], 0)),

  entry('FİZ.12.4.2-destek', 12, 'quantum', 'native', 'Fotoelektrik Analojisi: GSM Faturası ve 1 Kuruş (Planck)',
    'Üstte eşik üstü (420 nm), altta eşik altı (660 nm) ışığı sezyum katotlara düşür; şiddeti %100 yapsan da farkı gör.',
    mkQuantum([
      { type: 'source', x: 185, y: 175, wavelength: 420, intensity: 60 },
      { type: 'tube', x: 665, y: 175, metal: 'cesium', voltage: 0 },
      { type: 'source', x: 185, y: 350, wavelength: 660, intensity: 100 },
      { type: 'tube', x: 665, y: 350, metal: 'cesium', voltage: 0 },
    ], 2)),

  entry('FİZ.12.4.3', 12, 'quantum', 'native', 'Fotoelektrik Etkinin Uygulamaları',
    'Sezyum fotoselde ışık şiddetini ve uygulanan gerilimi (+2 V → −2,5 V) değiştirip doyma ve kesme noktalarını bul.',
    mkQuantum([
      { type: 'source', x: 180, y: 260, wavelength: 290, intensity: 75 },
      { type: 'tube', x: 660, y: 260, metal: 'cesium', voltage: 2.0 },
    ], 1)),

  entry('FİZ.12.4.4', 12, 'circuit', 'native', 'Yarı İletkenler ve Işık Diyodu',
    'Düz bağlı LED devresinde gerilimi 1 V’tan 9 V’a çıkararak ~1,8 V eşik geriliminden sonra iletime geçişini ölç.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 196, y: 252, rot: 270, voltage: 9 },
        { k: 'res', type: 'resistor', x: 420, y: 140, rot: 0, resistance: 100 },
        { k: 'led', type: 'led', x: 644, y: 252, rot: 90 },
        { k: 'amm', type: 'ammeter', x: 420, y: 364, rot: 180 },
      ],
      wires: [
        ['bat', 'b', 'res', 'a'], ['res', 'b', 'led', 'a'],
        ['led', 'b', 'amm', 'a'], ['amm', 'b', 'bat', 'a'],
      ],
      select: 'bat',
    })),

  entry('FİZ.12.4.4-zengin', 12, 'circuit', 'model', 'NPN Transistör: Anahtarlama ve Akım Yükseltme',
    'Kavramsal model: Sabit küçük sürüş akım kaynağını artırıp azaltarak sınırlı LED yük kolunun tepkisini incele.',
    mkCircuit({
      components: [
        { k: 'src', type: 'current', x: 196, y: 252, rot: 270, current: 0.08 },
        { k: 'rc', type: 'resistor', x: 420, y: 140, rot: 0, resistance: 30 },
        { k: 'led', type: 'led', x: 644, y: 252, rot: 90 },
        { k: 'amm', type: 'ammeter', x: 420, y: 364, rot: 180 },
      ],
      wires: [
        ['src', 'b', 'rc', 'a'], ['rc', 'b', 'led', 'a'],
        ['led', 'b', 'amm', 'a'], ['amm', 'b', 'src', 'a'],
      ],
      select: 'src',
    })),

  entry('FİZ.12.4.4-destek', 12, 'circuit', 'native', 'Diyotun Düz ve Ters Bağlanması (Tek Yönlü Valf)',
    'Üst koldaki düz bağlı LED iletimde, alt koldaki ters bağlı LED yalıtkandır; iki kolun ampermetrelerini kıyasla.',
    mkCircuit({
      components: [
        { k: 'bat', type: 'battery', x: 168, y: 252, rot: 270, voltage: 9 },
        { k: 'r1', type: 'resistor', x: 364, y: 140, rot: 0, resistance: 80 },
        { k: 'ledFwd', type: 'led', x: 532, y: 140, rot: 0 },
        { k: 'a1', type: 'ammeter', x: 700, y: 140, rot: 0 },
        { k: 'r2', type: 'resistor', x: 364, y: 364, rot: 0, resistance: 80 },
        { k: 'ledRev', type: 'led', x: 532, y: 364, rot: 180 },
        { k: 'a2', type: 'ammeter', x: 700, y: 364, rot: 0 },
      ],
      wires: [
        ['bat', 'b', 'r1', 'a'], ['r1', 'b', 'ledFwd', 'a'], ['ledFwd', 'b', 'a1', 'a'], ['a1', 'b', 'bat', 'a'],
        ['bat', 'b', 'r2', 'a'], ['r2', 'b', 'ledRev', 'b'], ['ledRev', 'a', 'a2', 'a'], ['a2', 'b', 'bat', 'a'],
      ],
      select: 'ledFwd',
    })),

  entry('FİZ.12.4.5', 12, 'solidstate', 'native', 'Süper İletkenlik ve Manyetik Kaldırma (Meissner Etkisi)',
    'YBCO süper iletkenini 77 K sıvı azot sıcaklığında incele; sıcaklığı 92 K kritik değerinin üzerine çıkararak direncin ve Meissner kaldırmanın değişimini ölç.',
    mkSolidState({ material: 'ybco', temperature: 77, fieldB: 0.35, voltage: 3.0, light: 0 })),

  entry('FİZ.12.4.6', 12, 'plasma', 'native', 'Standart Model ve Parçacıklar',
    'Proton (p⁺), döteron (²H⁺), elektron (e⁻), pozitron (e⁺) ve yüksüz nötronun (n⁰) aynı manyetik alandaki Lorentz sapma yarıçaplarını kıyasla.',
    mkPlasma({ particles: ['proton', 'deuteron', 'electron', 'positron', 'neutron'], accelKv: 24, fieldB: 0.14, fieldE: 0 })),

  entry('FİZ.12.4.7', 12, 'quantum', 'native', 'Modern Atom Teorisi ve Atomun Yapısı',
    'Hidrojen (Balmer serisi) ve Helyum gaz boşalma tüplerinde uyarılma gerilimini değiştirerek kesikli atom çizgi tayflarını gözlemle.',
    mkQuantum([
      { type: 'spectrum', x: 260, y: 260, gas: 'hydrogen', voltage: 14 },
      { type: 'spectrum', x: 640, y: 260, gas: 'helium', voltage: 22 },
    ], 0)),

  entry('FİZ.12.4.8', 12, 'nuclear', 'native', 'Nükleer Enerji: Fisyon, Füzyon ve Radyasyon Zırhlama',
    'Kobalt-60 (γ), Stronsiyum-90 (β⁻) ve Polonyum-210 (α) kaynaklarının kâğıt, alüminyum ve kurşun zırhlardaki geçirgenliğini Geiger sayacıyla ölç.',
    mkNuclear({
      sourceType: 'gamma',
      halfLife: 16,
      initialNuclei: 1000,
      shields: [
        { type: 'paper', x: 330, thicknessMm: 1 },
        { type: 'aluminum', x: 465, thicknessMm: 4 },
        { type: 'lead', x: 600, thicknessMm: 12 },
      ],
    })),

  entry('FİZ.12.4.8-radyoaktivite', 12, 'nuclear', 'native', 'Nükleer Enerji ve Radyasyon (Radyoaktif Bozunma ve Yarı Ömür)',
    'Başlat ile 1000 çekirdekli radyoaktif numunenin her T₁/₂ süresinde yarıya düşüşünü (N(t) = N₀·(1/2)^(t/T₁/₂)) canlı bozunma grafiğinden izle.',
    mkNuclear({
      sourceType: 'alpha',
      halfLife: 8,
      initialNuclei: 1000,
      shields: [],
    })),
];

export const CURRICULUM_PRESET_MAP = new Map(CURRICULUM_PRESETS.map((p) => [p.id, p]));
export const CURRICULUM_BY_CODE = new Map(CURRICULUM_PRESETS.map((p) => [p.code, p]));

export const CURRICULUM_OPTIONS_BY_TAB = CURRICULUM_PRESETS.reduce((acc, item) => {
  (acc[item.tab] ??= []).push([item.id, item.label]);
  return acc;
}, {});

export function isCurriculumPreset(id) {
  return typeof id === 'string' && id.startsWith(CURRICULUM_PREFIX) && CURRICULUM_PRESET_MAP.has(id);
}

export function getCurriculumPreset(idOrCode) {
  if (typeof idOrCode !== 'string' || !idOrCode) return null;
  return CURRICULUM_PRESET_MAP.get(idOrCode) || CURRICULUM_BY_CODE.get(idOrCode) || null;
}

export function buildCurriculumPreset(idOrCode, w = 900, h = 520) {
  const meta = getCurriculumPreset(idOrCode);
  return meta ? meta.build(w, h) : null;
}
