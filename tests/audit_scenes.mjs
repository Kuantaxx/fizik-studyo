// Run in a browser against the locally served app. The page supplies the active catalogue.
import { checkCatalogueModel, checkFrame } from './catalogue_parity.mjs';
import { checkStudioModel, checkStudioInteractions } from './studio_parity.mjs';
import { LabViewport3D } from '../src/core/engine3d.js';
import { LabCanvas2D } from '../src/core/canvas2d.js';
import { visibleOnScreen } from '../src/core/screen_visibility.js';

// Keep a few independent reference readings. A valid mesh can still show the wrong model.
const referenceReadings = {
  'FİZ.9.2.4-zengin': ['9,62 br', '41,5°'],
  'FİZ.9.4.6-zengin': ['0,43 W/', '9,5 W/m²'],
  'FİZ.10.3.4-destek': ['12,0 V', '1,20 A'],
  'FİZ.10.4.6-zengin': ['236,0 Hz'],
  'FİZ.12.2.1-destek': ['15 N', '30,0 cm', '50 N/m'],
  'FİZ.12.2.6-zengin': ['%70', '%14']
};

function snapshot3D(vp) {
  const values = [];
  vp.simRoot.updateMatrixWorld(true);
  vp.simRoot.traverseVisible(obj => {
    if (!obj.geometry) return;
    const p = obj.geometry.attributes.position;
    if (!obj.matrixWorld.elements.every(Number.isFinite)) throw Error('non-finite world transform ' + obj.name);
    values.push(...obj.matrixWorld.elements, obj.geometry.drawRange.count, p?.count);
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (mat?.map?.isCanvasTexture) values.push(obj.name, obj.userData.reading);
    values.push(mat?.color?.getHex(), mat?.emissive?.getHex(), mat?.opacity, mat?.emissiveIntensity);
    if (p) {
      for (let i = 0; i < p.array.length; i++) {
        const val = p.array[i];
        if (!Number.isFinite(val)) throw Error('non-finite 3D vertex');
        // Inactive buffer capacity can retain a longer trail from a previous run.
        // Check all floats for finiteness, but compare only vertices submitted for drawing.
        const {start,count} = obj.geometry.drawRange;
        if (!obj.geometry.index && (i < start*p.itemSize || i >= (start+count)*p.itemSize)) continue;
        if (i < 3 || ((p.version || obj.isLine || obj.isPoints) && i % 51 === 0)) values.push(val);
      }
    }
  });
  if (!values.length) throw Error('empty scene');
  return values.join(',');
}

export async function audit({ start = 0, end = Infinity, render = true } = {}) {
  const vp = new LabViewport3D(document.createElement('div'));
  if (!await vp.ensureReady()) throw Error('WebGL unavailable');
  const lab = new LabCanvas2D(document.createElement('canvas'));
  lab.resize(960, 600);
  const ctx = lab.ctx;
  const trace = [];
  for (const key of ['arc', 'ellipse', 'moveTo', 'lineTo', 'fillRect', 'strokeRect', 'translate', 'rotate', 'scale', 'bezierCurveTo', 'quadraticCurveTo', 'roundRect', 'rect']) {
    const fn = ctx[key].bind(ctx);
    ctx[key] = (...args) => {
      if (args.some(v => typeof v === 'number' && !Number.isFinite(v))) throw Error('invalid canvas geometry ' + key);
      trace.push(key, ...args);
      return fn(...args);
    };
  }
  const results = [];
  const fillText = CanvasRenderingContext2D.prototype.fillText;
  let texts;
  // A readout sprite may fit in the viewport even when its texture clips text.
  const overflow = new WeakMap();
  CanvasRenderingContext2D.prototype.fillText = function(...args) {
    if (this!==ctx && this.canvas.width===512) {
      const [text,x,y,maxWidth]=args;
      const t=this.getTransform(), box=this.measureText(text);
      const f=Math.min(1,(maxWidth??Infinity)/Math.max(.01,box.width));
      if (t.b===0 && t.c===0 && t.a>0 && t.d>0 &&
          (t.a*(x-box.actualBoundingBoxLeft*f)+t.e < -1 ||
           t.a*(x+box.actualBoundingBoxRight*f)+t.e > this.canvas.width+1 ||
           t.d*(y-box.actualBoundingBoxAscent)+t.f < -1 ||
           t.d*(y+box.actualBoundingBoxDescent)+t.f > this.canvas.height+1))
        overflow.set(this.canvas,String(text));
    }
    if (this === ctx) trace.push('text', String(args[0]), ...args.slice(1));
    if (texts && this !== ctx) texts.push(String(args[0]));
    return fillText.apply(this, args);
  };
  try {
    for (const sim of window.__ALL_SIMS__.slice(start, end)) {
      const defs = Object.fromEntries(sim.controls.map(c => [c.id, c.default]));
      for (const {id: activeScreen} of sim.screens || [{}]) {
        const row = { code: sim.code, activeScreen, three: !!sim.setup3D, cases: 0, errors: [], unchanged: [], drift: [], writes: [] };
        results.push(row);
        let rig;
        const initial = overrides => {
          const st = { t: 0, activeScreen, ...defs, ...overrides, syncUI() {} };
          sim.init?.(st);
          return st;
        };
        const base = initial({});
        try {
          lab.zoom = 1;
          lab.insets = { top: 102, right: 344, bottom: 78, left: 20 };
          lab.resize(960, 600);
          vp.clear();
          texts = [];
          if (sim.setup3D) {
            rig = sim.setup3D(vp, base);
            vp.resize(480, 300);
          }
          function draw(st, dt, show) {
            const m = sim.measure(st);
            const metrics = JSON.stringify([m.row, m.metrics, m.plot?.point]);
            const before = JSON.stringify(st);
            if (sim.setup3D) {
              const tracked = new Proxy(st, { get(target, key) {
                if (typeof key === 'string' && !(key in target) && key !== 'toJSON') {
                  row.missing ??= [];
                  if (!row.missing.includes(key)) row.missing.push(key);
                }
                return target[key];
              } });
              sim.update3D(vp, rig, tracked, dt);
              vp.simRoot.traverseVisible(o=>{
                const image=o.userData.instrumentDisplay && o.material.map.image;
                if (image && overflow.has(image)) throw Error('Clipped readout: '+overflow.get(image));
              });
              checkStudioModel(row, rig, st, m);
              if (!row.parity) checkCatalogueModel(row, vp, rig, st, m);
              if (render && show) {
                vp.render();
                checkFrame(vp, row);
                const gl = vp.renderer.getContext();
                const err = gl.getError();
                if (err) throw Error('WebGL ' + err);
              }
            }
            const three = sim.setup3D ? snapshot3D(vp) : '';
            trace.length = 0;
            lab.beginFrame();
            sim.render2D(lab, st);
            lab.endFrame();
            if (JSON.stringify(st) !== before) {
              const after = sim.measure(st);
              if (metrics !== JSON.stringify([after.row, after.metrics, after.plot?.point])) throw Error('Rendering altered measurements');
            }
            if (JSON.stringify(st) !== before && row.writes.length === 0) {
              const old = JSON.parse(before);
              row.writes = Object.keys(st).filter(key => JSON.stringify(st[key]) !== JSON.stringify(old[key]));
            }
            return { two: trace.join(','), three, metrics };
          }
          draw(base, 0, true);
          row.hud = texts.slice(-12);
          row.metrics = sim.measure(base).metrics.map(x => x.value);
          for (const reading of referenceReadings[sim.code] || []) {
            if (!row.hud.some(line => line.includes(reading))) throw Error('Incorrect 3D reading, expected ' + reading);
          }
          texts = null;
          const paused = draw(base, 0);
          const again = draw(base, 0);
          for (const key of ['two','three','metrics']) if (paused[key] !== again[key]) row.drift.push(key);
          const run = (overrides, steps = 37, show = false) => {
            const st = initial(overrides);
            for (let i = 0; i < steps && !st.finished; i++) {
              st.t += 1/60;
              const time = st.t;
              sim.update?.(st, 1/60);
              if (time !== st.t) throw Error('clock collision');
            }
            row.cases++;
            const sample = draw(st, steps ? 1 / 60 : 0, show);
            if (show) {
              const freeze = draw(st, 0);
              const repeat = draw(st, 0);
              for (const k of ['two', 'three', 'metrics']) if (freeze[k] !== repeat[k]) row.drift.push('running→paused:' + k);
            }
            return sample;
          };
          const modes = [...(sim.presets || []).map(p => p.values),
            ...sim.controls.flatMap(c => (c.options || []).map(o => ({ [c.id]: o.value })))];
          for (const c of sim.controls) {
            if (!visibleOnScreen(activeScreen, c.screen)) continue;
            const mode = !c.visibleWhen || c.visibleWhen(base) ? {} : modes.find(m => c.visibleWhen(initial(m)));
            if (!mode) continue;
            const options = c.options?.map(o => o.value) ?? [c.min,c.default,c.max];
            const first = run({...mode, [c.id]: options[0]});
            const same = new Set(['two', 'metrics', ...(sim.setup3D ? ['three'] : [])]);
            for (const value of new Set(options.slice(1))) {
              const next = run({...mode, [c.id]: value});
              for (const k of same) if (first[k] !== next[k]) same.delete(k);
            }
            // Advisory only. Graph-only controls, textures, conditional effects and labels can leave geometry unchanged.
            if (same.size) row.unchanged.push(c.id + ':' + [...same].join('/'));
          }
          for (const preset of sim.presets || []) {
            if (visibleOnScreen(activeScreen, preset.screen)) run(preset.values);
          }
          for (const key of ['min', 'max']) {
            const extremes = Object.fromEntries(sim.controls.filter(c => c[key] != null).map(c => [c.id, c[key]]));
            run(extremes, 0);
            run(extremes, 93);
          }
          if (sim.code === 'FİZ.9.3.2-uboru') run({ h1: 26, rho1: 1500, rho2: 600 });
          for (const i of [1, 97, 300]) run({}, i);
          lab.insets = { top: 32, right: 8, bottom: 8, left: 8 };
          lab.resize(375, 610);
          if (sim.setup3D) vp.resize(300, 480);
          run({}, 73, true);
          // A previously viewed preset must not leak transforms into a restored state.
          lab.zoom = 1;
          lab.insets = { top: 102, right: 344, bottom: 78, left: 20 };
          lab.resize(960, 600);
          if (sim.setup3D) vp.resize(480, 300);
          const restored = draw(base, 0, true);
          row.restoration = ['two','three','metrics'].filter(k => restored[k] !== paused[k]);
          for (const k of row.restoration) {
            const a=paused[k], b=restored[k];
            let i=0;
            while (i<a.length && a[i]===b[i]) i++;
            row.diff = [a,b].map(s => s.slice(Math.max(0,i-66),i+84));
          }
          // Shrinking a split pane at minimum zoom must not produce negative radii.
          lab.resize(96, 96);
          lab.zoom = 0.6;
          run({}, 37);
          checkStudioInteractions(sim, vp, rig, initial, draw);
          if (row.modelChecks) {
            // A late switch to 3D must reach the same physical pose as keeping
            // both views open from the first frame. Rebuild both rigs from scratch.
            lab.zoom = 1;
            lab.resize(736, 480);
            // Preserve the actual particle sample for stochastic experiments.
            const st = initial({});
            vp.clear();
            rig = sim.setup3D(vp, st);
            vp.resize(736, 480);
            for (let i = 0; i < 43 && !st.finished; i++) {
              st.t += 1/60;
              sim.update?.(st, 1/60);
              sim.update3D(vp, rig, st, 1/60);
            }
            const live = draw(st, 0);
            vp.clear();
            rig = sim.setup3D(vp, st);
            vp.resize(736, 480);
            const late = draw(st, 0);
            row.replay = ['two','three','metrics'].filter(k => live[k] !== late[k]);
            for (const k of row.replay) {
              const a=live[k], b=late[k];
              let i=0;
              while (i<a.length && a[i]===b[i]) i++;
              row.replayDiff = [a,b].map(s => s.slice(Math.max(0,i-24),i+45));
            }
          }
        } catch (e) {
          row.errors.push(String(e.stack || e).slice(0, 450));
        }
      }
    }
  } finally { CanvasRenderingContext2D.prototype.fillText = fillText; vp.dispose(); }
  return results;
}

