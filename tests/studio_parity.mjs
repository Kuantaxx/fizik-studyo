// Probe actual geometry after setup/update. Expected values are independent of the rig builders.
const codes = new Set(["9.1.1","9.1.2","9.1.3","9.1.4","9.2.1-kumpas","9.2.6-destek","9.4.3-destek","10.2.1-destek","10.3.2-destek","11.1.2-destek","11.2.11-ozinduksiyon","11.3.1-golge","11.3.5-destek","12.4.7-rutherford"]);
const radians = Math.PI / 180;
const direction = rod => rod.position.clone().set(0, 1, 0).applyQuaternion(rod.quaternion);
function near(value, expected, tolerance = 1e-6) {
  if (!(Math.abs(value - expected) <= tolerance)) throw Error(`3D parity: ${value}, expected ${expected}`);
}
function check(value, message) {
  if (!value) throw Error('3D parity: ' + message);
}

function checkDiscovery(code, model, s, m) {
  const {g} = model.active;
  const part = name => g.getObjectByName(name);
  const buttons = g.children.filter(o => o.userData.isDragHandle3D);
  check(g.visible && [...model.cache.values()].filter(slot => slot.g.visible).length === 1, 'station visibility');
  const secondary = {synthesis:'summary', classify:'cases', compare:'timeline', career:'career'}[s.activeScreen];
  if (secondary) {
    check(g.name === secondary, 'wrong secondary screen');
    if (secondary === 'cases') near(buttons.length, 8);
    if (secondary === 'career') near(buttons.length, 4);
    return;
  }
  const id = Number(g.name);
  if (code === '9.1.1') {
    near(id, s.worldIdx);
    if (id === 0) near((2.4-part('bridge').position.x)/0.06, s.stringLen);
    if (id === 1) near(part('retina').scale.x, 1+0.032*Math.abs(s.lensFocus-82+14*(s.objDist-1)));
    if (id === 2) check(part('out').visible === !!part('out').material.color.getHex(), 'reflected light');
    if (id === 3) near(part('hot').material.emissiveIntensity, (s.tempC-10)/85);
    if (id === 4) near((part('photon').position.x+2)/(part('star').position.x+2), 1-s.photonU);
    if (id === 5) near((part('car').position.x+2.35)/0.47, m.plot.point.y);
  }
  if (code === '9.1.2') {
    near(id, s.deviceIdx);
    check(buttons.length >= 3, 'device hotspots');
    if (s.activeHotspot >= 0) check(buttons[s.activeHotspot].material.color.getHex() === 0xffa326, 'active part');
  }
  if (code === '9.1.3') {
    near(id, s.scientistIdx);
    if (id === 0) near((part('screen').position.x+0.65)/1.8, s.screenCm/30);
    if (id === 2) near(part('wheel').rotation.z, -2*Math.PI*s.phase*(8+0.48*s.flowPct)/60);
    if (id === 3) {
      const a = 5/7*10*Math.sin(s.rampDeg*radians);
      near(m.plot.point.y, a);
      const t = s.phase % (Math.sqrt(16/a)+1.1);
      near(8*(1+part('marble').position.x/3.12), Math.min(8, a*t*t/2));
    }
    if (id === 4) {
      const half = s.prismDeg*radians/2;
      const angles = Array.from({length:7}, (_, i) => {
        const ray = direction(part('spectrum-'+i));
        const angle = Math.atan2(-ray.y,ray.x);
        const n = 1.50 + i/150;
        const exit = Math.asin(Math.sin(angle+half)/n);
        near(n*Math.sin(2*half-exit), 1.52*Math.sin(half));
        return angle;
      });
      near((angles[6]-angles[0])/radians, m.plot.point.y);
    }
    if (id === 5) check(part('electron').visible === (m.plot.point.y > 0), 'photoelectric threshold');
  }
  if (code === '9.1.4') {
    near(id, s.missionIdx);
    if (id === 0) near(part('axis').scale.y/0.014, s.radarKm);
    if (id === 1) near(part('beam').material.emissiveIntensity*60, s.laserPower);
    if (id === 2) near(part('plate').scale.x/0.019, s.shieldMm);
    if (id === 3 || id === 5) {
      const height = id === 3 ? s.orbitKm : s.galileoKm;
      const r = part('orbit').scale.x;
      const omega = Math.sqrt(398600.44/(6371+height))/(6371+height);
      const phase = omega*s.phase*(id === 3 ? 780 : -3600);
      const satellites = g.children.filter(p => p.name === 'satellite');
      near(satellites.length, id === 3 ? 1 : 3);
      for (const sat of satellites) near(sat.position.distanceTo(part('orbit').position),r);
      const pos = satellites[0].position.clone().sub(part('orbit').position)
        .applyQuaternion(part('orbit').quaternion.clone().invert());
      near(pos.x/r,Math.cos(phase));
      near(pos.y/r,Math.sin(phase));
    }
    if (id === 4) near((part('mars').position.x+0.85)/0.008, s.marsDistMkm);
    if (id === 6) near(g.children.filter(x => x.name === 'track' && x.visible).length, Number(m.row[2]));
  }
}

export function checkStudioModel(row, rig, s, m) {
  const code = row.code.slice(4);
  if (!codes.has(code)) return;
  const model = rig.model;
  check(rig.readout && !/undefined|NaN|Infinity|null/.test(rig.readout), 'readout ' + rig.readout);
  switch (code) {
    case '9.2.1-kumpas': {
      const gap = Math.max(s.sizeMm, s.smoothJawMm ?? s.jawMm);
      near(m.plot.point.x, gap);
      near(model.samples[s.object].scale.x/0.065, s.sizeMm);
      near((model.slide.position.x+2.12)/0.065, gap);
      near((model.spindle.position.x-model.spindle.scale.y/2+2.12)/0.065, gap);
      near(model.thimble.rotation.x/(2*Math.PI), gap/0.5);
      if (s.tool === 'caliper') check(model.verniers[Number(s.precision) === 0.05 ? 0 : 1].visible, 'vernier');
      break;
    }
    case '9.2.6-destek': {
      const diag = Math.hypot(s.dx,s.dy);
      near(model.pins[2].position.x, (s.dx-40)/20);
      near(model.pins[2].position.z, (30-s.dy)/20);
      near(model.lines[2].visible ? model.lines[2].scale.y*20 : 0, diag);
      near(m.plot.point.y, s.returnStart === 'yes' ? 0 : diag);
      const total=s.dx+s.dy+(s.returnStart==='yes'?diag:0);
      const distance=Math.min(total,22*(s.animT||s.t));
      if (total>1) {
        const back=diag ? Math.max(0,distance-s.dx-s.dy)/diag : 0;
        near(model.runner.position.x*20+40, Math.min(distance,s.dx)-back*s.dx);
        near(30-model.runner.position.z*20, Math.min(s.dy,Math.max(0,distance-s.dx))-back*s.dy);
      }
      break;
    }
    case '9.4.3-destek': {
      const values = [4184, {oil:1970, al:900, iron:450}[s.material]].map(c => 1000*s.heatKj/(c*s.massKg));
      const range = 10*Math.ceil(Math.max(...values)/10);
      near(m.plot.point.y, values[1]);
      model.vessels.forEach((v,i) => near(v.column.scale.y*range/1.8, values[i]*(s.heatProg??1)));
      break;
    }
    case '10.2.1-destek':
      near((model.body.position.x+2.5)*2, s.simX);
      near((model.end.position.x+2.5)*2, s.distM);
      near(s.massKg*s.simV**2/2, s.simX*s.forceN);
      break;
    case '11.1.2-destek': {
      // Measure clearance from the meshes, independent of the chosen mass.
      const {sphere,plate,body}=model;
      sphere.geometry.computeBoundingBox();
      plate.geometry.computeBoundingBox();
      const bottom=body.position.y+(sphere.position.y+sphere.geometry.boundingBox.min.y*sphere.scale.y)*body.scale.y;
      const surface=plate.position.y+plate.geometry.boundingBox.max.y*plate.scale.y;
      near((bottom-surface)/0.028, 80-s.gVal*s.simT**2/2);
      break;
    }
    case '10.3.2-destek':
    case '11.2.11-ozinduksiyon': {
      let fraction;
      if (model.blade) {
        const open = s.switchState === 'open';
        const final = open ? 0 : s.voltage/s.resistance;
        const current = final+(s.iStart-final)*Math.exp(-s.simTime*s.resistance/s.inductance);
        near(m.plot.point.y, current);
        check((direction(model.blade).y > 0.1) === open, 'switch position');
        fraction = Math.abs((current-final)*s.resistance)/Math.max(6,Math.ceil(s.voltage*1.2));
      } else fraction = s.volt/s.res/12;
      const needle = direction(model.needle);
      near(Math.atan2(needle.x,needle.y)/2.52+0.5, Math.min(1,fraction));
      break;
    }
    case '11.3.1-golge': {
      const [a,b,c] = model.mounts.map(o => o.position.x);
      const unit = (b-a)/s.dSrcObj;
      near((c-b)/unit, s.dObjScr);
      const size = s.mode === 'point' ? 0 : s.rSource;
      const ratio = s.dObjScr/s.dSrcObj;
      const inner = s.rObj*(1+ratio)-size*ratio;
      const outer = s.rObj*(1+ratio)+size*ratio;
      near(m.plot.point.y,outer);
      [outer,inner>0.02?inner:0,inner< -0.02?-inner:0].forEach((r,i) => {
        const disc = model.discs[i];
        near(disc.visible ? disc.scale.x/unit : 0, r);
      });
      break;
    }
    case '11.3.5-destek':
      near(direction(model.incoming).x, Math.sin(s.thetaI*radians));
      near(direction(model.outgoing).x*s.n2, Math.sin(s.thetaI*radians));
      break;
    case '12.4.7-rutherford':
      near(model.particles.filter(p => p.visible).length,s.particles.length);
      near(model.flashes.filter(p => p.visible).length,s.flashes.length);
      s.particles.forEach(({theta,s:progress},i) => {
        const p = model.particles[i].position;
        // Impacts remain at the detector until the particle fades out at progress 1.06.
        const r = Math.min(1, Math.max(0,(progress-0.45)/0.55))*1.14;
        near(p.x,progress<0.45 ? -1.83*(1-progress/0.45) : r*Math.cos(theta));
        near(p.y,r*Math.sin(theta));
      });
      break;
    default: checkDiscovery(code, model, s, m);
  }
  row.parity = (row.parity || 0)+1;
}

// Keep one live state through a switch operation or a 3D selection, as the app does.
export function checkStudioInteractions(sim, vp, rig, initial, draw) {
  const code = sim.code.slice(4);
  if (code === '11.2.11-ozinduksiyon') {
    const s = initial({switchState:'closed'});
    for (const next of ['open','closed']) {
      s.t += 0.12;
      sim.update(s,0.12);
      draw(s,0);
      const current = sim.measure(s).plot.point.y;
      s.switchState = next;
      sim.onControlChange(s,'switchState');
      near(sim.measure(s).plot.point.y,current);
      draw(s,0);
    }
  } else if (code === '9.2.1-kumpas') {
    for (const tool of ['caliper','micrometer']) {
      const s = initial({tool, jawMm:20, sizeMm:9.65});
      draw(s,0);
      const handle = vp._dragHandles.find(h => h.mesh === (tool === 'caliper' ? rig.model.slide : rig.model.thimble));
      s.jawMm = handle.onDrag(null,vp,-1,20);
      sim.onControlChange(s,'jawMm');
      near(s.jawMm,s.sizeMm);
      draw(s,0);
    }
  } else if (code === '9.1.2' || code === '9.1.4') {
    const s = initial({});
    const key = {teardown:'activeHotspot', classify:'guessBranch', career:'pickedOpt'}[s.activeScreen];
    if (!key) return;
    draw(s,0);
    const handles = vp._dragHandles.filter(h => h.clickOnly && h.mesh.parent === rig.model.active.g);
    check(handles.length > 1, 'missing clickable targets');
    handles.forEach((handle,index) => {
      handle.onRelease();
      near(s[key],index);
      draw(s,0);
    });
  }
}
